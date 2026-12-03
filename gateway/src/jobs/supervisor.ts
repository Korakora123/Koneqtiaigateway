import type { FastifyBaseLogger } from 'fastify';
import type { JobsFile } from '../config/files.js';
import type { JobStore, Machine } from './store.js';
import type { MachineProvider } from './providers.js';

export interface SupervisorEvents {
  /** A job ended without a worker result (lost worker after retries, timeout). */
  onJobEnded?: (jobId: string) => void;
}

/**
 * Keeps rented machines OFF unless there is work (owner rule: per-hour GPUs only run when needed).
 * Every tick, per pack:
 * - jobs waiting and no machine (or all busy, below max_machines) → start one;
 * - machine idle for `idle_stop_s` with an empty queue → stop it;
 * - machine silent past `heartbeat_timeout_s` → stop it, re-queue its job (or fail after max attempts);
 * - machine started but no worker registered within `start_timeout_s` → stop it;
 * - running job past its type's timeout → fail it (the machine stays for the next job).
 */
export class Supervisor {
  private timer: NodeJS.Timeout | null = null;
  private busy = false;
  /** Packs whose start call is in flight (never start twice for the same queue). */
  private readonly starting = new Set<string>();

  constructor(
    private readonly cfg: JobsFile,
    private readonly store: JobStore,
    private readonly providers: Record<string, MachineProvider>,
    private readonly log: FastifyBaseLogger,
    private readonly gatewayUrl: string,
    private readonly now: () => number = Date.now,
    private readonly events: SupervisorEvents = {},
  ) {}

  start(): void {
    this.timer = setInterval(() => void this.tick(), this.cfg.supervisor.tick_s * 1000);
    this.timer.unref();
  }

  async stopAll(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    for (const m of this.store.liveMachines()) await this.stopMachine(m, 'gateway shutting down');
  }

  async tick(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const t = this.now();
      const s = this.cfg.supervisor;
      for (const job of this.store.runningJobs()) {
        const type = this.cfg.job_types[job.type];
        if (type && job.started_at && t - job.started_at > type.timeout_s * 1000) {
          this.store.finishJob(job.id, { status: 'failed', error_code: 'timeout', error_message: `no result within ${type.timeout_s}s` });
          this.events.onJobEnded?.(job.id);
        }
      }
      for (const m of this.store.liveMachines()) {
        const pack = this.cfg.packs[m.pack];
        if (m.status === 'starting' && t - m.created_at > s.start_timeout_s * 1000) {
          await this.stopMachine(m, 'worker did not register in time', 'failed');
          continue;
        }
        if (m.status === 'ready' && m.last_heartbeat && t - m.last_heartbeat > s.heartbeat_timeout_s * 1000) {
          if (m.current_job) {
            const j = this.store.requeueOrFail(m.current_job, s.max_attempts, 'worker stopped responding');
            if (j && j.status === 'failed') this.events.onJobEnded?.(j.id);
          }
          await this.stopMachine(m, 'heartbeat lost', 'failed');
          continue;
        }
        if (m.status === 'ready' && !m.current_job && pack && this.store.queuedCount(m.pack) === 0 && t - m.last_activity >= pack.idle_stop_s * 1000) {
          await this.stopMachine(m, `idle ${pack.idle_stop_s}s`);
        }
      }
      for (const m of this.store.stuckStopping()) await this.stopMachine(m, 'retry stop');
      for (const [name, pack] of Object.entries(this.cfg.packs)) {
        const queued = this.store.queuedCount(name);
        if (queued === 0 || this.starting.has(name)) continue;
        const live = this.store.liveMachines(name);
        const free = live.filter((m) => m.status === 'starting' || !m.current_job).length;
        if (free === 0 && live.length < pack.max_machines) await this.startMachine(name);
      }
    } catch (err) {
      this.log.error({ err: { message: (err as Error).message } }, 'supervisor tick failed');
    } finally {
      this.busy = false;
    }
  }

  private async startMachine(packName: string): Promise<void> {
    const pack = this.cfg.packs[packName]!;
    const provider = this.providers[pack.provider];
    if (!provider) return;
    this.starting.add(packName);
    const m = this.store.createMachine({ pack: packName, provider: pack.provider, price_per_hour_usd: pack.price_per_hour_usd });
    this.log.info({ machine: m.id, pack: packName, provider: pack.provider }, 'starting GPU machine (jobs waiting)');
    try {
      const ref = await provider.start({ machineId: m.id, pack: packName, models: pack.models, gpu: pack.gpu ?? '', gatewayUrl: this.gatewayUrl });
      this.store.updateMachine(m.id, { provider_ref: ref });
    } catch (err) {
      this.store.updateMachine(m.id, { status: 'failed', stopped_at: this.now(), note: (err as Error).message.slice(0, 300) });
      this.log.error({ machine: m.id, pack: packName, err: { message: (err as Error).message } }, 'GPU machine start failed');
    } finally {
      this.starting.delete(packName);
    }
  }

  async stopMachine(m: Machine, why: string, status: 'stopped' | 'failed' = 'stopped'): Promise<void> {
    this.store.updateMachine(m.id, { status: 'stopping', note: why });
    const provider = this.providers[m.provider];
    try {
      await provider?.stop(m.provider_ref, { machineId: m.id, pack: m.pack });
      this.store.updateMachine(m.id, { status, stopped_at: this.now() });
      const after = this.store.machine(m.id)!;
      this.log.info({ machine: m.id, pack: m.pack, why, cost_usd: Math.round(this.store.machineCost(after) * 100) / 100 }, 'GPU machine stopped');
    } catch (err) {
      // Keep it in "stopping": next tick sees it as not live; the owner is alerted via /health.
      this.store.updateMachine(m.id, { note: `stop failed: ${(err as Error).message.slice(0, 250)}` });
      this.log.error({ machine: m.id, err: { message: (err as Error).message } }, 'GPU machine STOP FAILED — check the provider (still billing?)');
    }
  }
}
