import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it } from 'vitest';
import { authHeaders, FakeBackend, harness, json, KEY, KEY2, WORKER_TOKEN, type Harness } from './helpers.js';
import { Supervisor } from '../src/jobs/supervisor.js';
import type { MachineProvider, StartContext } from '../src/jobs/providers.js';
import { sha256Hex } from '../src/auth.js';

let h: Harness;
afterEach(async () => {
  await h?.close();
});

class FakeProvider implements MachineProvider {
  starts: StartContext[] = [];
  stops: Array<string | null> = [];
  failStop = false;
  async start(c: StartContext): Promise<string> {
    this.starts.push(c);
    return `pod-${this.starts.length}`;
  }
  async stop(ref: string | null): Promise<void> {
    if (this.failStop) throw new Error('provider API down');
    this.stops.push(ref);
  }
}

/** Gateway + supervisor with a fake rental provider and a controllable clock. */
async function setup(): Promise<{ provider: FakeProvider; sup: Supervisor; advance: (ms: number) => void }> {
  h = await harness();
  const provider = new FakeProvider();
  let offset = 0;
  const sup = new Supervisor(h.deps.files.jobs, h.deps.jobs, { 'gpu-rental': provider, manual: provider }, h.app.log, 'http://gw.test', () => Date.now() + offset);
  h.deps.supervisor = sup;
  return { provider, sup, advance: (ms) => (offset += ms) };
}

const worker = { authorization: `Bearer ${WORKER_TOKEN}`, 'content-type': 'application/json' };

const submit = (input: Record<string, unknown> = { prompt: 'SECRET-PROMPT a red sofa, studio light' }, extra: Record<string, unknown> = {}) =>
  h.app.inject({ method: 'POST', url: '/v1/jobs', headers: authHeaders(), payload: { type: 'image.generate', input, ...extra } });

function multipart(files: Array<{ name: string; mime: string; data: Buffer }>, result: unknown) {
  const b = '----kqjob';
  const parts: Buffer[] = [Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="result"\r\n\r\n${JSON.stringify(result)}\r\n`)];
  for (const f of files) {
    parts.push(Buffer.from(`--${b}\r\nContent-Disposition: form-data; name="file"; filename="${f.name}"\r\nContent-Type: ${f.mime}\r\n\r\n`), f.data, Buffer.from('\r\n'));
  }
  parts.push(Buffer.from(`--${b}--\r\n`));
  return { payload: Buffer.concat(parts), contentType: `multipart/form-data; boundary=${b}` };
}

describe('GPU job lane: supervisor keeps machines off unless there is work', () => {
  it('no jobs → no machine is ever started', async () => {
    const { provider, sup } = await setup();
    await sup.tick();
    await sup.tick();
    expect(provider.starts).toHaveLength(0);
  });

  it('full flow: queue → start machine → worker runs → result → idle → machine stopped', async () => {
    const { provider, sup } = await setup();

    const created = await submit();
    expect(created.statusCode).toBe(202);
    const job = created.json();
    expect(job).toMatchObject({ type: 'image.generate', model: 'flux-schnell', status: 'queued', queue_position: 1 });

    await sup.tick();
    expect(provider.starts).toHaveLength(1);
    expect(provider.starts[0]).toMatchObject({ pack: 'image', gatewayUrl: 'http://gw.test' });
    expect(provider.starts[0]!.models).toContain('qwen-image');
    await sup.tick(); // still starting → never a second machine
    expect(provider.starts).toHaveLength(1);

    const machineId = provider.starts[0]!.machineId;
    const reg = await h.app.inject({ method: 'POST', url: '/internal/workers/register', headers: worker, payload: { machine_id: machineId, pack: 'image' } });
    expect(reg.json()).toMatchObject({ machine_id: machineId });
    expect(reg.json().models['flux-schnell'].repo).toBe('black-forest-labs/FLUX.1-schnell');

    const next = await h.app.inject({ method: 'POST', url: `/internal/workers/${machineId}/next`, headers: worker, payload: {} });
    expect(next.json()).toMatchObject({ action: 'run', job: { id: job.id, type: 'image.generate', model: 'flux-schnell', input: { prompt: expect.stringContaining('red sofa') } } });
    expect((await h.app.inject({ method: 'GET', url: `/v1/jobs/${job.id}`, headers: authHeaders() })).json().status).toBe('running');

    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    const mp = multipart([{ name: 'image_0.png', mime: 'image/png', data: png }], { seed: 42, width: 1024, height: 1024 });
    const res = await h.app.inject({
      method: 'POST',
      url: `/internal/jobs/${job.id}/result`,
      headers: { authorization: worker.authorization, 'x-kq-machine': machineId, 'content-type': mp.contentType },
      payload: mp.payload,
    });
    expect(res.json()).toEqual({ ok: true });

    const done = (await h.app.inject({ method: 'GET', url: `/v1/jobs/${job.id}`, headers: authHeaders() })).json();
    expect(done).toMatchObject({ status: 'succeeded', result: { seed: 42 }, outputs: [{ name: 'image_0.png', mime: 'image/png', bytes: 7 }] });
    const file = await h.app.inject({ method: 'GET', url: done.outputs[0].url, headers: authHeaders() });
    expect(file.rawPayload.equals(png)).toBe(true);

    // prompt is not kept after the job, and never logged
    expect(h.deps.jobs.job(job.id)!.payload).toBeNull();
    expect(h.logs.text).not.toContain('SECRET-PROMPT');
    // ledger row with GPU time
    expect(h.deps.usage.byTask('mesgai', 0, Date.now() + 1, 'biz-001')['job.image.generate']).toMatchObject({ calls: 1 });

    // idle: not yet stopped before idle_stop_s, stopped after
    await sup.tick();
    expect(provider.stops).toHaveLength(0);
    // worker still alive (heartbeats) but no job for 10+ minutes
    h.deps.jobs.updateMachine(machineId, { last_activity: Date.now() - 601_000 });
    await h.app.inject({ method: 'POST', url: `/internal/workers/${machineId}/heartbeat`, headers: worker, payload: {} });
    await sup.tick();
    expect(provider.stops).toEqual(['pod-1']);
    expect(h.deps.jobs.machine(machineId)!.status).toBe('stopped');
    // the worker is told to exit
    expect((await h.app.inject({ method: 'POST', url: `/internal/workers/${machineId}/next`, headers: worker, payload: {} })).json()).toEqual({ action: 'exit' });
  });

  it('lost worker → job re-queued once, machine stopped; second loss → job failed', async () => {
    const { provider, sup, advance } = await setup();
    const job = (await submit()).json();
    for (let round = 1; round <= 2; round++) {
      await sup.tick();
      const mid = provider.starts.at(-1)!.machineId;
      await h.app.inject({ method: 'POST', url: '/internal/workers/register', headers: worker, payload: { machine_id: mid, pack: 'image' } });
      await h.app.inject({ method: 'POST', url: `/internal/workers/${mid}/next`, headers: worker, payload: {} });
      advance(61_000); // heartbeat timeout
      await sup.tick();
      expect(h.deps.jobs.machine(mid)!.status).toBe('failed');
    }
    expect(provider.starts).toHaveLength(2);
    expect(provider.stops).toHaveLength(2);
    const j = (await h.app.inject({ method: 'GET', url: `/v1/jobs/${job.id}`, headers: authHeaders() })).json();
    expect(j).toMatchObject({ status: 'failed', error: { code: 'worker_lost' } });
  });

  it('machine that never registers is stopped after start_timeout', async () => {
    const { provider, sup, advance } = await setup();
    await submit();
    await sup.tick();
    advance(901_000);
    await sup.tick(); // stops the dead start and, in the same tick, tries a fresh machine for the waiting job
    expect(provider.stops).toEqual(['pod-1']);
    expect(provider.starts).toHaveLength(2);
  });

  it('a worker without machine id attaches to the machine being started for its pack', async () => {
    const { provider, sup } = await setup();
    await submit();
    await sup.tick();
    const reg = (await h.app.inject({ method: 'POST', url: '/internal/workers/register', headers: worker, payload: { pack: 'image' } })).json();
    expect(reg.machine_id).toBe(provider.starts[0]!.machineId);
    expect(h.deps.jobs.machine(reg.machine_id)!.status).toBe('ready');
  });

  it('a failed stop is retried every tick and shows on /health', async () => {
    const { provider, sup } = await setup();
    await submit();
    await sup.tick();
    const mid = provider.starts[0]!.machineId;
    await h.app.inject({ method: 'POST', url: '/internal/workers/register', headers: worker, payload: { machine_id: mid, pack: 'image' } });
    const j = (await h.app.inject({ method: 'POST', url: `/internal/workers/${mid}/next`, headers: worker, payload: {} })).json().job;
    await h.app.inject({ method: 'POST', url: `/internal/jobs/${j.id}/fail`, headers: { ...worker, 'x-kq-machine': mid }, payload: { code: 'oom', message: 'CUDA OOM' } });
    provider.failStop = true;
    h.deps.jobs.updateMachine(mid, { last_activity: Date.now() - 601_000 });
    await h.app.inject({ method: 'POST', url: `/internal/workers/${mid}/heartbeat`, headers: worker, payload: {} });
    await sup.tick();
    h.ollama.handler = (_r, _b, res) => json(res, 200, { models: [{ name: 'qwen3:4b' }] });
    const health = (await h.app.inject({ method: 'GET', url: '/health' })).json();
    expect(health.alerts).toContain('gpu_machine_stop_failed');
    provider.failStop = false;
    await sup.tick();
    expect(provider.stops).toEqual(['pod-1']);
    expect(h.deps.jobs.machine(mid)!.status).toBe('stopped');
  });
});

describe('jobs API', () => {
  it('validation: unknown type 400, not-ready type 501, model not allowed 400', async () => {
    await setup();
    const send = (payload: Record<string, unknown>) => h.app.inject({ method: 'POST', url: '/v1/jobs', headers: authHeaders(), payload });
    expect((await send({ type: 'nope', input: {} })).statusCode).toBe(400);
    expect((await send({ type: 'video.generate', input: {} })).json().error.code).toBe('job_type_not_ready');
    expect((await send({ type: 'image.generate', model: 'wan2.2-a14b', input: {} })).json().error.code).toBe('model_not_allowed');
    expect((await send({ type: 'image.edit', input: { prompt: 'x' } })).json().model).toBe('qwen-image-edit');
  });

  it('jobs are private to their business and product', async () => {
    await setup();
    const job = (await submit()).json();
    expect((await h.app.inject({ method: 'GET', url: `/v1/jobs/${job.id}`, headers: authHeaders(undefined, { 'x-kq-subtenant': 'other' }) })).statusCode).toBe(404);
    const tok = { authorization: `Bearer ${KEY2}`, 'x-kq-subtenant': 'biz-001' };
    expect((await h.app.inject({ method: 'GET', url: `/v1/jobs/${job.id}`, headers: tok })).statusCode).toBe(404);
    expect((await h.app.inject({ method: 'GET', url: '/v1/jobs', headers: authHeaders() })).json().data).toHaveLength(1);
  });

  it('worker routes need the worker token (a product key is refused)', async () => {
    await setup();
    const r = await h.app.inject({ method: 'POST', url: '/internal/workers/register', headers: { authorization: `Bearer ${KEY}` }, payload: { pack: 'image' } });
    expect(r.statusCode).toBe(401);
    expect(r.json().error.code).toBe('invalid_worker_token');
  });

  it('cancel: worker is told to stop, late result is refused, webhook signed', async () => {
    const { sup } = await setup();
    const hook = await new FakeBackend().start();
    const hits: Array<{ body: string; sig: string }> = [];
    hook.handler = (req, body, res) => {
      hits.push({ body: body.toString(), sig: String(req.headers['x-kq-signature']) });
      json(res, 200, {});
    };
    const job = (await submit({ prompt: 'x' }, { webhook_url: `${hook.url}/hook` })).json();
    await sup.tick();
    // manual worker (no machine id) can register too
    const reg = (await h.app.inject({ method: 'POST', url: '/internal/workers/register', headers: worker, payload: { pack: 'image' } })).json();
    await h.app.inject({ method: 'POST', url: `/internal/workers/${reg.machine_id}/next`, headers: worker, payload: {} });
    const c = await h.app.inject({ method: 'POST', url: `/v1/jobs/${job.id}/cancel`, headers: authHeaders() });
    expect(c.json().status).toBe('cancelled');
    const hb = await h.app.inject({ method: 'POST', url: `/internal/workers/${reg.machine_id}/heartbeat`, headers: worker, payload: { job_id: job.id } });
    expect(hb.json().cancel).toBe(true);
    const mp = multipart([{ name: 'a.png', mime: 'image/png', data: Buffer.from('x') }], {});
    const late = await h.app.inject({
      method: 'POST',
      url: `/internal/jobs/${job.id}/result`,
      headers: { authorization: worker.authorization, 'x-kq-machine': reg.machine_id, 'content-type': mp.contentType },
      payload: mp.payload,
    });
    expect(late.statusCode).toBe(409);
    await new Promise((r) => setTimeout(r, 50));
    expect(hits).toHaveLength(1);
    expect(JSON.parse(hits[0]!.body)).toMatchObject({ id: job.id, status: 'cancelled' });
    expect(hits[0]!.sig).toBe(createHmac('sha256', sha256Hex(KEY)).update(hits[0]!.body).digest('hex'));
    await hook.stop();
  });

  it('deleting a business removes its jobs and files', async () => {
    await setup();
    await submit();
    const del = await h.app.inject({ method: 'DELETE', url: '/v1/subtenants/biz-001/data', headers: { authorization: `Bearer ${KEY}` } });
    expect(del.json().removed.jobs).toBe(1);
    expect((await h.app.inject({ method: 'GET', url: '/v1/jobs', headers: authHeaders() })).json().data).toHaveLength(0);
  });
});
