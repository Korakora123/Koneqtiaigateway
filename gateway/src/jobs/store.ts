import { randomUUID } from 'node:crypto';
import type Database from 'better-sqlite3';

export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';
export type MachineStatus = 'starting' | 'ready' | 'stopping' | 'stopped' | 'failed';

export interface OutputFile {
  name: string;
  mime: string;
  bytes: number;
}

export interface Job {
  id: string;
  product: string;
  subtenant: string;
  type: string;
  model: string;
  pack: string;
  status: JobStatus;
  /** Job input (prompt, image refs…). Deleted as soon as the job finishes. */
  payload: string | null;
  webhook_url: string | null;
  request_id: string;
  attempts: number;
  machine_id: string | null;
  created_at: number;
  started_at: number | null;
  finished_at: number | null;
  error_code: string | null;
  error_message: string | null;
  outputs: string; // JSON OutputFile[]
  result: string; // JSON metadata from the worker (seed, size…)
  gpu_seconds: number;
  cost_usd: number;
}

export interface Machine {
  id: string;
  pack: string;
  provider: string;
  provider_ref: string | null;
  status: MachineStatus;
  current_job: string | null;
  created_at: number;
  ready_at: number | null;
  last_heartbeat: number | null;
  last_activity: number;
  stopped_at: number | null;
  price_per_hour_usd: number;
  note: string | null;
}

const TERMINAL: JobStatus[] = ['succeeded', 'failed', 'cancelled'];

/** Jobs + rented machines, in the gateway's SQLite file. */
export class JobStore {
  constructor(
    private readonly db: Database.Database,
    private readonly now: () => number = Date.now,
  ) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY, product TEXT NOT NULL, subtenant TEXT NOT NULL, type TEXT NOT NULL,
        model TEXT NOT NULL, pack TEXT NOT NULL, status TEXT NOT NULL, payload TEXT, webhook_url TEXT,
        request_id TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, machine_id TEXT,
        created_at INTEGER NOT NULL, started_at INTEGER, finished_at INTEGER,
        error_code TEXT, error_message TEXT, outputs TEXT NOT NULL DEFAULT '[]', result TEXT NOT NULL DEFAULT '{}',
        gpu_seconds REAL NOT NULL DEFAULT 0, cost_usd REAL NOT NULL DEFAULT 0
      );
      CREATE INDEX IF NOT EXISTS jobs_queue ON jobs (pack, status, created_at);
      CREATE INDEX IF NOT EXISTS jobs_owner ON jobs (product, subtenant, created_at);
      CREATE TABLE IF NOT EXISTS machines (
        id TEXT PRIMARY KEY, pack TEXT NOT NULL, provider TEXT NOT NULL, provider_ref TEXT,
        status TEXT NOT NULL, current_job TEXT, created_at INTEGER NOT NULL, ready_at INTEGER,
        last_heartbeat INTEGER, last_activity INTEGER NOT NULL, stopped_at INTEGER,
        price_per_hour_usd REAL NOT NULL DEFAULT 0, note TEXT
      );
      CREATE INDEX IF NOT EXISTS machines_pack ON machines (pack, status);
    `);
  }

  // ---- jobs ---------------------------------------------------------------------------------

  createJob(j: { product: string; subtenant: string; type: string; model: string; pack: string; payload: unknown; webhook_url?: string; request_id: string }): Job {
    const id = `job_${randomUUID()}`;
    this.db
      .prepare(
        `INSERT INTO jobs (id, product, subtenant, type, model, pack, status, payload, webhook_url, request_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'queued', ?, ?, ?, ?)`,
      )
      .run(id, j.product, j.subtenant, j.type, j.model, j.pack, JSON.stringify(j.payload), j.webhook_url ?? null, j.request_id, this.now());
    return this.job(id)!;
  }

  job(id: string): Job | undefined {
    return this.db.prepare(`SELECT * FROM jobs WHERE id = ?`).get(id) as Job | undefined;
  }

  /** A job as its owner sees it (scoped to product + subtenant). */
  ownJob(id: string, product: string, subtenant: string): Job | undefined {
    return this.db.prepare(`SELECT * FROM jobs WHERE id = ? AND product = ? AND subtenant = ?`).get(id, product, subtenant) as Job | undefined;
  }

  listOwn(product: string, subtenant: string, limit: number, status?: string): Job[] {
    const where = status ? 'AND status = ?' : '';
    const args: Array<string | number> = status ? [product, subtenant, status, limit] : [product, subtenant, limit];
    return this.db.prepare(`SELECT * FROM jobs WHERE product = ? AND subtenant = ? ${where} ORDER BY created_at DESC LIMIT ?`).all(...args) as Job[];
  }

  queuedCount(pack: string): number {
    return (this.db.prepare(`SELECT COUNT(*) AS n FROM jobs WHERE pack = ? AND status = 'queued'`).get(pack) as { n: number }).n;
  }

  queuePosition(job: Job): number {
    return (
      this.db.prepare(`SELECT COUNT(*) AS n FROM jobs WHERE pack = ? AND status = 'queued' AND created_at <= ?`).get(job.pack, job.created_at) as {
        n: number;
      }
    ).n;
  }

  /** Atomically gives the oldest queued job of the pack to a machine. */
  claimNext(pack: string, machineId: string): Job | undefined {
    const tx = this.db.transaction(() => {
      const j = this.db.prepare(`SELECT id FROM jobs WHERE pack = ? AND status = 'queued' ORDER BY created_at LIMIT 1`).get(pack) as { id: string } | undefined;
      if (!j) return undefined;
      const t = this.now();
      this.db.prepare(`UPDATE jobs SET status = 'running', machine_id = ?, started_at = ?, attempts = attempts + 1 WHERE id = ?`).run(machineId, t, j.id);
      this.db.prepare(`UPDATE machines SET current_job = ?, last_activity = ?, last_heartbeat = ? WHERE id = ?`).run(j.id, t, t, machineId);
      return this.job(j.id);
    });
    return tx();
  }

  /** Finishes a job: stores the outcome, drops the input payload, frees the machine. */
  finishJob(
    id: string,
    outcome: { status: 'succeeded' | 'failed' | 'cancelled'; outputs?: OutputFile[]; result?: unknown; error_code?: string; error_message?: string },
  ): Job | undefined {
    const tx = this.db.transaction(() => {
      const j = this.job(id);
      if (!j || TERMINAL.includes(j.status)) return undefined;
      const t = this.now();
      let gpu = 0;
      let cost = 0;
      if (j.started_at && j.machine_id) {
        const m = this.machine(j.machine_id);
        gpu = (t - j.started_at) / 1000;
        cost = m ? (gpu / 3600) * m.price_per_hour_usd : 0;
      }
      this.db
        .prepare(
          `UPDATE jobs SET status = ?, finished_at = ?, payload = NULL, outputs = ?, result = ?, error_code = ?, error_message = ?,
                           gpu_seconds = ?, cost_usd = ? WHERE id = ?`,
        )
        .run(
          outcome.status,
          t,
          JSON.stringify(outcome.outputs ?? []),
          JSON.stringify(outcome.result ?? {}),
          outcome.error_code ?? null,
          outcome.error_message ?? null,
          Math.round(gpu * 10) / 10,
          Math.round(cost * 1e6) / 1e6,
          id,
        );
      if (j.machine_id) this.db.prepare(`UPDATE machines SET current_job = NULL, last_activity = ? WHERE id = ? AND current_job = ?`).run(t, j.machine_id, id);
      return this.job(id);
    });
    return tx();
  }

  /** Puts a running job back in the queue (its machine died), or fails it after max attempts. */
  requeueOrFail(id: string, maxAttempts: number, reason: string): Job | undefined {
    const j = this.job(id);
    if (!j || j.status !== 'running') return undefined;
    if (j.attempts >= maxAttempts) return this.finishJob(id, { status: 'failed', error_code: 'worker_lost', error_message: reason });
    this.db.prepare(`UPDATE jobs SET status = 'queued', machine_id = NULL, started_at = NULL WHERE id = ?`).run(id);
    return this.job(id);
  }

  /** Machines whose stop call failed — retried every tick so nothing keeps billing. */
  stuckStopping(): Machine[] {
    return this.db.prepare(`SELECT * FROM machines WHERE status = 'stopping' AND note LIKE 'stop failed%'`).all() as Machine[];
  }

  runningJobs(): Job[] {
    return this.db.prepare(`SELECT * FROM jobs WHERE status = 'running'`).all() as Job[];
  }

  /** Jobs whose result files are past retention; their output list is cleared. */
  expiredOutputs(olderThan: number): Job[] {
    return this.db.prepare(`SELECT * FROM jobs WHERE finished_at < ? AND outputs != '[]'`).all(olderThan) as Job[];
  }

  clearOutputs(id: string): void {
    this.db.prepare(`UPDATE jobs SET outputs = '[]' WHERE id = ?`).run(id);
  }

  deleteSubtenantJobs(product: string, subtenant: string): string[] {
    const ids = (
      this.db.prepare(`SELECT id FROM jobs WHERE product = ? AND subtenant = ? AND status != 'running'`).all(product, subtenant) as Array<{ id: string }>
    ).map((r) => r.id);
    this.db.prepare(`DELETE FROM jobs WHERE product = ? AND subtenant = ? AND status != 'running'`).run(product, subtenant);
    return ids;
  }

  // ---- machines -----------------------------------------------------------------------------

  createMachine(m: { pack: string; provider: string; price_per_hour_usd: number; status?: MachineStatus; provider_ref?: string | null }): Machine {
    const id = `m_${randomUUID().slice(0, 12)}`;
    const t = this.now();
    this.db
      .prepare(
        `INSERT INTO machines (id, pack, provider, provider_ref, status, created_at, last_activity, price_per_hour_usd)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, m.pack, m.provider, m.provider_ref ?? null, m.status ?? 'starting', t, t, m.price_per_hour_usd);
    return this.machine(id)!;
  }

  machine(id: string): Machine | undefined {
    return this.db.prepare(`SELECT * FROM machines WHERE id = ?`).get(id) as Machine | undefined;
  }

  liveMachines(pack?: string): Machine[] {
    const where = pack ? `AND pack = ?` : '';
    return this.db
      .prepare(`SELECT * FROM machines WHERE status IN ('starting', 'ready') ${where} ORDER BY created_at`)
      .all(...(pack ? [pack] : [])) as Machine[];
  }

  allMachines(limit = 50): Machine[] {
    return this.db.prepare(`SELECT * FROM machines ORDER BY created_at DESC LIMIT ?`).all(limit) as Machine[];
  }

  updateMachine(id: string, fields: Partial<Pick<Machine, 'status' | 'provider_ref' | 'ready_at' | 'last_heartbeat' | 'last_activity' | 'stopped_at' | 'note'>>): void {
    const keys = Object.keys(fields);
    if (!keys.length) return;
    this.db.prepare(`UPDATE machines SET ${keys.map((k) => `${k} = @${k}`).join(', ')} WHERE id = @id`).run({ ...fields, id });
  }

  /** Total rental cost of stopped machines (uptime × hourly price). */
  machineCost(m: Machine): number {
    const end = m.stopped_at ?? this.now();
    return ((end - m.created_at) / 3_600_000) * m.price_per_hour_usd;
  }
}
