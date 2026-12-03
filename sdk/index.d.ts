export type Priority = 'realtime' | 'normal' | 'batch';

export interface CallOptions {
  /** Business id (x-kq-subtenant) or 'system'. */
  subtenant?: string;
  /** @deprecated v0 alias for `subtenant`. */
  tenant?: string;
  requestId?: string;
  priority?: Priority;
  maxLatencyMs?: number;
  busyRetries?: number;
  signal?: AbortSignal;
}

export interface Meta {
  requestId: string | null;
  modelUsed: string | null;
  queueMs: number;
  usageTokens?: number;
  usageAudioSec?: number;
  usage: string | null;
}

export declare class GatewayError extends Error {
  status: number;
  code: string;
  retryAfterSec?: number;
  requestId?: string;
}
export declare class BusyError extends GatewayError {}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}
export interface ChatBody {
  messages: ChatMessage[];
  max_tokens?: number;
  temperature?: number;
  response_format?: { type: 'text' } | { type: 'json_object' } | { type: 'json_schema'; json_schema: { name?: string; schema: object } };
}

export interface Job {
  id: string;
  type: string;
  model: string;
  status: 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';
  queue_position?: number;
  outputs: Array<{ name: string; mime: string; bytes: number; url: string }>;
  result: Record<string, unknown>;
  error: { code: string; message: string } | null;
  gpu_seconds: number;
  cost_usd: number;
}

export declare class KoneqtiAI {
  constructor(o?: { url?: string; key?: string; busyRetries?: number; maxRetryWaitMs?: number; fetch?: typeof fetch });
  chat(task: string, body: ChatBody, opts: CallOptions): Promise<{ text: string; json?: unknown; response: unknown; meta: Meta }>;
  chatStream(task: string, body: ChatBody, opts: CallOptions): AsyncGenerator<string>;
  classifySafety(text: string, opts: CallOptions & { language?: string }): Promise<{ category: string; score: number; model: string; meta: Meta }>;
  transcribe(
    audio: Uint8Array | Blob,
    opts: CallOptions & { language?: string; filename?: string },
  ): Promise<{ text: string; language: string; language_probability: number; confidence: number; duration_sec: number; meta: Meta }>;
  translate(
    texts: string[],
    opts: CallOptions & { to: string; from?: string; context?: 'chat' | 'call' },
  ): Promise<{ texts: string[]; from_detected: string | null; confidence: number; model: string; meta: Meta }>;
  createJob(
    type: 'image.generate' | 'image.edit' | string,
    input: Record<string, unknown>,
    opts: CallOptions & { model?: string; webhookUrl?: string },
  ): Promise<Job>;
  getJob(id: string, opts: CallOptions): Promise<Job>;
  waitJob(id: string, opts: CallOptions & { timeoutMs?: number; pollMs?: number }): Promise<Job>;
  jobOutput(job: Job, name: string | undefined, opts: CallOptions): Promise<Buffer>;
  speech(text: string, opts: CallOptions & { language: string; voice?: string; speed?: number; format?: 'ogg_opus' | 'mp3' | 'mulaw_8k' | 'pcm_16k' | 'wav' }): Promise<{ audio: Buffer; contentType: string | null; meta: Meta }>;
}
