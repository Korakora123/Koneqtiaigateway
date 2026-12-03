import { createHmac } from 'node:crypto';
import { createReadStream, mkdirSync, rmSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join, basename } from 'node:path';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Deps } from '../deps.js';
import { GatewayError } from '../errors.js';
import type { Job, OutputFile } from '../jobs/store.js';

const SAFE_NAME = /^[A-Za-z0-9._-]{1,100}$/;
const MAX_JOB_BODY = 30 * 1024 * 1024; // inputs may carry base64 images / audio

const CreateJob = z.object({
  type: z.string().min(1).max(64),
  /** Optional: one of the job type's models; default from config/jobs.yaml. */
  model: z.string().max(64).optional(),
  /** Job input, passed to the worker as-is (prompt, size, image as URL or base64 …). */
  input: z.record(z.string(), z.unknown()),
  webhook_url: z.string().url().max(500).optional(),
});

/** What a product sees about its job. Never includes the input. */
export function publicJob(j: Job, deps: Deps): Record<string, unknown> {
  const outputs = JSON.parse(j.outputs) as OutputFile[];
  return {
    id: j.id,
    type: j.type,
    model: j.model,
    status: j.status,
    created_at: new Date(j.created_at).toISOString(),
    started_at: j.started_at ? new Date(j.started_at).toISOString() : null,
    finished_at: j.finished_at ? new Date(j.finished_at).toISOString() : null,
    ...(j.status === 'queued' ? { queue_position: deps.jobs.queuePosition(j) } : {}),
    outputs: outputs.map((o) => ({ ...o, url: `/v1/jobs/${j.id}/outputs/${o.name}` })),
    result: JSON.parse(j.result) as unknown,
    error: j.error_code ? { code: j.error_code, message: j.error_message } : null,
    gpu_seconds: j.gpu_seconds,
    cost_usd: j.cost_usd,
  };
}

/** Records the job in the usage ledger and fires the product's webhook (signed). */
export function jobEnded(deps: Deps, jobId: string, log: FastifyInstance['log']): void {
  const j = deps.jobs.job(jobId);
  if (!j || !j.finished_at) return;
  deps.usage.record({
    ts: j.created_at,
    request_id: j.request_id,
    product: j.product,
    subtenant: j.subtenant,
    task: `job.${j.type}`,
    model: j.model,
    priority: 'batch',
    status: j.status === 'succeeded' ? 200 : j.status === 'cancelled' ? 499 : 500,
    error_code: j.error_code,
    queue_ms: j.started_at ? j.started_at - j.created_at : 0,
    latency_ms: j.finished_at - j.created_at,
    tokens_in: 0,
    tokens_out: 0,
    audio_seconds: 0,
    chars: 0,
    stream: 0,
    cache: '',
    gpu_seconds: j.gpu_seconds,
    cost_usd: j.cost_usd,
  });
  log.info({ job: j.id, product: j.product, subtenant: j.subtenant, type: j.type, model: j.model, status: j.status, gpu_s: j.gpu_seconds, cost_usd: j.cost_usd }, 'job finished');
  if (!j.webhook_url) return;
  const body = JSON.stringify({ id: j.id, type: j.type, status: j.status });
  // Signature: HMAC-SHA256(body) keyed with sha256(product key) — the product can recompute it.
  const keyHash = deps.env.PRODUCT_KEYS[j.product] ?? '';
  const sig = createHmac('sha256', keyHash).update(body).digest('hex');
  void fetch(j.webhook_url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-kq-signature': sig },
    body,
    signal: AbortSignal.timeout(5000),
  }).catch(() => log.warn({ job: j.id }, 'job webhook failed'));
}

function workerMachine(req: FastifyRequest, deps: Deps): string {
  const id = (req.params as { mid?: string }).mid ?? '';
  const m = deps.jobs.machine(id);
  if (!m) throw new GatewayError(404, 'unknown_machine', 'machine not registered');
  return id;
}

export function registerJobs(app: FastifyInstance, deps: Deps): void {
  const cfg = deps.files.jobs;
  const outRoot = deps.env.OUTPUTS_DIR;
  mkdirSync(outRoot, { recursive: true });

  // ---------------------------------------------------------------- products (/v1, product key)

  app.post('/v1/jobs', { bodyLimit: MAX_JOB_BODY }, async (req, reply) => {
    const body = CreateJob.parse(req.body);
    const type = cfg.job_types[body.type];
    if (!type) throw new GatewayError(400, 'unknown_job_type', `unknown job type: ${body.type}`);
    if (!type.ready) throw new GatewayError(501, 'job_type_not_ready', `job type ${body.type} is registered but its worker is not built yet`);
    const model = body.model ?? type.default_model;
    if (!type.models.includes(model)) {
      throw new GatewayError(400, 'model_not_allowed', `model must be one of: ${type.models.join(', ')}`);
    }
    const ctx = req.ctx;
    // No ledger row for the submission itself: the finished job writes one (with GPU time and cost).
    ctx.model = model;
    const job = deps.jobs.createJob({
      product: ctx.product!,
      subtenant: ctx.subtenant!,
      type: body.type,
      model,
      pack: type.pack,
      payload: body.input,
      ...(body.webhook_url ? { webhook_url: body.webhook_url } : {}),
      request_id: ctx.requestId,
    });
    void deps.supervisor?.tick(); // start a machine now instead of waiting for the next tick
    return reply.code(202).send(publicJob(job, deps));
  });

  app.get('/v1/jobs', async (req) => {
    const q = z.object({ status: z.enum(['queued', 'running', 'succeeded', 'failed', 'cancelled']).optional(), limit: z.coerce.number().int().min(1).max(100).default(20) }).parse(req.query);
    return { data: deps.jobs.listOwn(req.ctx.product!, req.ctx.subtenant!, q.limit, q.status).map((j) => publicJob(j, deps)) };
  });

  const own = (req: FastifyRequest): Job => {
    const id = (req.params as { id: string }).id;
    const j = deps.jobs.ownJob(id, req.ctx.product!, req.ctx.subtenant!);
    if (!j) throw new GatewayError(404, 'job_not_found', 'job not found');
    return j;
  };

  app.get('/v1/jobs/:id', async (req) => publicJob(own(req), deps));

  app.get('/v1/jobs/:id/outputs/:name', async (req, reply) => {
    const j = own(req);
    const name = (req.params as { name: string }).name;
    const file = (JSON.parse(j.outputs) as OutputFile[]).find((o) => o.name === name);
    if (!file || !SAFE_NAME.test(name)) throw new GatewayError(404, 'output_not_found', 'output not found (or past retention)');
    return reply.type(file.mime).header('content-length', String(file.bytes)).send(createReadStream(join(outRoot, j.id, name)));
  });

  app.post('/v1/jobs/:id/cancel', async (req) => {
    const j = own(req);
    const done = deps.jobs.finishJob(j.id, { status: 'cancelled', error_code: 'cancelled', error_message: 'cancelled by caller' });
    if (done) jobEnded(deps, done.id, app.log);
    return publicJob(deps.jobs.job(j.id)!, deps);
  });

  // ---------------------------------------------------------------- workers (/internal, worker token)

  const Register = z.object({ machine_id: z.string().max(64).optional(), pack: z.string(), models: z.array(z.string()).default([]) });

  app.post('/internal/workers/register', async (req) => {
    const b = Register.parse(req.body);
    const pack = cfg.packs[b.pack];
    if (!pack) throw new GatewayError(400, 'unknown_pack', `unknown pack: ${b.pack}`);
    let m = b.machine_id ? deps.jobs.machine(b.machine_id) : undefined;
    // No machine id (a re-started rented machine keeps its old env): attach to the machine the
    // supervisor is starting for this pack; otherwise it was started by hand.
    if (!m) m = deps.jobs.liveMachines(b.pack).find((x) => x.status === 'starting');
    if (!m) m = deps.jobs.createMachine({ pack: b.pack, provider: 'manual', price_per_hour_usd: pack.price_per_hour_usd, status: 'ready' });
    const t = Date.now();
    deps.jobs.updateMachine(m.id, { status: 'ready', ready_at: t, last_heartbeat: t, last_activity: t });
    app.log.info({ machine: m.id, pack: b.pack }, 'worker registered');
    return {
      machine_id: m.id,
      poll_interval_s: 2,
      heartbeat_s: 10,
      idle_exit_s: pack.idle_stop_s + 120, // the worker exits on its own if the supervisor never stops it
      models: Object.fromEntries(pack.models.map((id) => [id, cfg.models[id]])),
    };
  });

  app.post('/internal/workers/:mid/next', async (req, reply) => {
    const mid = workerMachine(req, deps);
    const m = deps.jobs.machine(mid)!;
    const t = Date.now();
    if (m.status === 'stopping' || m.status === 'stopped' || m.status === 'failed') return { action: 'exit' };
    deps.jobs.updateMachine(mid, { last_heartbeat: t });
    if (m.current_job) {
      const cur = deps.jobs.job(m.current_job);
      if (cur?.status === 'running') return { action: 'continue', job_id: cur.id };
    }
    const job = deps.jobs.claimNext(m.pack, mid);
    if (!job) return reply.code(204).send();
    return { action: 'run', job: { id: job.id, type: job.type, model: job.model, input: JSON.parse(job.payload ?? '{}') as unknown } };
  });

  app.post('/internal/workers/:mid/heartbeat', async (req) => {
    const mid = workerMachine(req, deps);
    deps.jobs.updateMachine(mid, { last_heartbeat: Date.now() });
    const b = z.object({ job_id: z.string().optional() }).parse(req.body ?? {});
    const j = b.job_id ? deps.jobs.job(b.job_id) : undefined;
    const m = deps.jobs.machine(mid)!;
    return { cancel: Boolean(j && j.status !== 'running'), exit: m.status !== 'ready' };
  });

  const ownedRunning = (req: FastifyRequest): Job => {
    const id = (req.params as { id: string }).id;
    const mid = String((req.headers['x-kq-machine'] as string | undefined) ?? '');
    const j = deps.jobs.job(id);
    if (!j || j.machine_id !== mid) throw new GatewayError(404, 'job_not_found', 'job not assigned to this machine');
    if (j.status !== 'running') throw new GatewayError(409, 'job_not_running', `job is ${j.status}`);
    return j;
  };

  app.post('/internal/jobs/:id/result', { bodyLimit: cfg.outputs.max_upload_mb * 1024 * 1024 }, async (req) => {
    const j = ownedRunning(req);
    if (!req.isMultipart()) throw new GatewayError(400, 'multipart_required', 'send files as multipart/form-data');
    const dir = join(outRoot, j.id);
    mkdirSync(dir, { recursive: true });
    const outputs: OutputFile[] = [];
    let result: unknown = {};
    for await (const part of req.parts({ limits: { fileSize: cfg.outputs.max_upload_mb * 1024 * 1024, files: 20 } })) {
      if (part.type === 'file') {
        const name = basename(part.filename || part.fieldname);
        if (!SAFE_NAME.test(name)) throw new GatewayError(400, 'bad_output_name', 'output file names: [A-Za-z0-9._-]');
        const data = await part.toBuffer();
        await writeFile(join(dir, name), data);
        outputs.push({ name, mime: part.mimetype || 'application/octet-stream', bytes: data.length });
      } else if (part.fieldname === 'result' && typeof part.value === 'string') {
        result = JSON.parse(part.value) as unknown;
      }
    }
    const done = deps.jobs.finishJob(j.id, { status: 'succeeded', outputs, result });
    if (done) jobEnded(deps, done.id, app.log);
    return { ok: true };
  });

  app.post('/internal/jobs/:id/fail', async (req) => {
    const j = ownedRunning(req);
    const b = z.object({ code: z.string().max(64), message: z.string().max(500).default(''), retryable: z.boolean().default(false) }).parse(req.body);
    if (b.retryable) {
      const r = deps.jobs.requeueOrFail(j.id, cfg.supervisor.max_attempts, b.message);
      if (r?.status === 'failed') jobEnded(deps, r.id, app.log);
    } else {
      const done = deps.jobs.finishJob(j.id, { status: 'failed', error_code: b.code, error_message: b.message });
      if (done) jobEnded(deps, done.id, app.log);
    }
    return { ok: true };
  });

  // Result files are kept `outputs.retention_hours`, then deleted.
  const prune = setInterval(() => {
    for (const j of deps.jobs.expiredOutputs(Date.now() - cfg.outputs.retention_hours * 3_600_000)) {
      rmSync(join(outRoot, j.id), { recursive: true, force: true });
      deps.jobs.clearOutputs(j.id);
    }
  }, 3_600_000);
  prune.unref();
  app.addHook('onClose', async () => clearInterval(prune));
}

/** Removes a business's jobs and their files (DELETE /v1/subtenants/:id/data). */
export function deleteSubtenantJobs(deps: Deps, product: string, subtenant: string): number {
  const ids = deps.jobs.deleteSubtenantJobs(product, subtenant);
  for (const id of ids) rmSync(join(deps.env.OUTPUTS_DIR, id), { recursive: true, force: true });
  return ids.length;
}
