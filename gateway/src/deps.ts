import type { Env } from './config/env.js';
import type { FileConfig } from './config/files.js';
import type { KeyStore, IpAllowList } from './auth.js';
import type { RateLimiter } from './ratelimit.js';
import type { PriorityPool } from './queue/pool.js';
import type { UsageStore } from './usage.js';
import type { AnswerCache } from './cache.js';
import type { JobStore } from './jobs/store.js';
import type { Supervisor } from './jobs/supervisor.js';
import type { Metrics } from './metrics.js';
import type { OllamaClient } from './backends/ollama.js';
import type { SpeechClient, TtsClient } from './backends/audio.js';

export interface Deps {
  env: Env;
  files: FileConfig;
  keys: KeyStore;
  allowList: IpAllowList;
  rateLimiter: RateLimiter;
  pools: { llm: PriorityPool; speech: PriorityPool; tts: PriorityPool };
  usage: UsageStore;
  cache: AnswerCache;
  jobs: JobStore;
  /** null in tests / when SUPERVISOR_ENABLED=false */
  supervisor: Supervisor | null;
  workerTokens: KeyStore;
  workerAllowList: IpAllowList;
  metrics: Metrics;
  ollama: OllamaClient;
  speech: SpeechClient;
  tts: TtsClient;
}
