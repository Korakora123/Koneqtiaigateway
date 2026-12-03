import { execFile } from 'node:child_process';
import type { JobsFile } from '../config/files.js';

/** Starts and stops rented machines. One implementation per rental style. */
export interface MachineProvider {
  /** Returns the provider's id for the machine (used to stop it later). */
  start(ctx: StartContext): Promise<string | null>;
  stop(providerRef: string | null, ctx: { machineId: string; pack: string }): Promise<void>;
}

export interface StartContext {
  machineId: string;
  pack: string;
  models: string[];
  gpu: string;
  gatewayUrl: string;
}

function run(file: string, env: Record<string, string>, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(file, [], { env: { PATH: process.env.PATH ?? '/usr/bin:/bin', ...env }, timeout: timeoutMs, maxBuffer: 1 << 20 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`${file} failed: ${err.message} ${String(stderr).slice(0, 300)}`));
      else resolve(String(stdout));
    });
  });
}

/**
 * Owner-provided start/stop commands for the GPU rental (e.g. a small script calling the
 * provider's API to start/stop a pre-made machine that keeps its model volume).
 * Gets PACK, MACHINE_ID, GATEWAY_URL, MODELS, GPU_TYPE and the GPU_PROVIDER_* / WORKER_TOKEN env.
 * `start` prints the provider's machine id on its last line; `stop` receives it as PROVIDER_REF.
 */
export class ScriptProvider implements MachineProvider {
  constructor(
    private readonly startCmd: string,
    private readonly stopCmd: string,
    private readonly passEnv: Record<string, string>,
  ) {}

  async start(c: StartContext): Promise<string | null> {
    const out = await run(
      this.startCmd,
      { ...this.passEnv, PACK: c.pack, MACHINE_ID: c.machineId, GATEWAY_URL: c.gatewayUrl, MODELS: c.models.join(','), GPU_TYPE: c.gpu },
      120_000,
    );
    const last = out.trim().split('\n').pop()?.trim();
    return last ? last.slice(0, 200) : null;
  }

  async stop(ref: string | null, c: { machineId: string; pack: string }): Promise<void> {
    await run(this.stopCmd, { ...this.passEnv, PACK: c.pack, MACHINE_ID: c.machineId, PROVIDER_REF: ref ?? '' }, 120_000);
  }
}

/** No automation: the supervisor only records that a machine is needed (a person or test starts the worker). */
export class ManualProvider implements MachineProvider {
  async start(): Promise<string | null> {
    return null;
  }
  async stop(): Promise<void> {}
}

/** Env passed to scripts: rental credentials + the worker token the machine must use. */
function scriptEnv(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (v !== undefined && (k.startsWith('GPU_PROVIDER_') || k === 'WORKER_TOKEN' || k === 'HF_TOKEN')) out[k] = v;
  }
  return out;
}

export function buildProviders(cfg: JobsFile['providers']): Record<string, MachineProvider> {
  const env = scriptEnv();
  return Object.fromEntries(
    Object.entries(cfg).map(([name, p]) => [name, p.type === 'script' ? new ScriptProvider(p.start, p.stop, env) : new ManualProvider()]),
  );
}
