# STATUS — koneqti-ai-gateway

**Stage 0 — built, not yet deployed.** Nov 2026: MesgAI handover Part 1 contract built
(subtenants, `x-kq-*` headers, realtime pool, per-business usage/privacy, new audio formats) —
see `GATEWAY_AUDIT.md` §7 for the handover review and the master-spec gap table.
19 Nov 2026: **target server is now VPS2** (24 GB, shared with all product backends; products call
`127.0.0.1:8787`). Added the per-business answer cache (`x-kq-cache: hit|miss|off`) and a realistic
benchmark (~900-token MesgAI prompt, prompt reading vs reply writing, new vs returning business). Code, tests, compose file and deploy runbook are ready;
deployment to the CloudPanel VPS and the on-server acceptance checks are the next step (`DEPLOY.md`).

## What is built (spec §12 build order)
| Step | State |
|---|---|
| 1. Repo, docker compose with limits, `/health`, key check, usage log (SQLite) | ✅ |
| 2. Ollama Qwen3-4B, `/v1/chat/completions` (streaming, JSON schema), `tasks.yaml`, priority queue, 503 handling | ✅ |
| 3. Speech service (faster-whisper small int8) + `/v1/audio/transcriptions` | ✅ |
| 4. Piper + `/v1/audio/speech` (Urdu → Devanagari → Hindi voice); voice-clone folder (disabled) with arabic/turkish map | ✅ — Chatterbox code itself still to be copied from `mesgai-brain/voice-engine/` (not in this repo) |
| 5. `/v1/safety/classify` | ✅ |
| 6. Metrics (`/metrics`, `/health` alerts), Uptime Kuma checklist, benchmark script | ✅ |
| 7. SDK `@koneqti/ai` (`sdk/`), evals (`evals/`), load test (`bench/run.js --load`) | ✅ — MesgAI brain switch happens in the brain repo |
| 8. Other products | ⏳ after MesgAI cutover |

## Components
- `gateway/` — Node 22 / TypeScript strict / Fastify 5 / zod / better-sqlite3 / prom-client.
  Product keys (sha256 in env), IP allowlist (CIDR), per-product + per-tenant rate limits
  (rpm + concurrent), priority pools `llm` (2 slots = `OLLAMA_NUM_PARALLEL`), `speech` (1), `tts` (1).
  Priorities `realtime | normal | batch`: realtime is never queued (reserved slot, else a free one,
  else 503 at once); `fast` tasks (classify) jump the normal queue; batch yields to normal and at
  peak runs ≤ 1 at a time.
  Deadline = task `timeout_ms` (or shorter `X-Max-Latency-Ms`) → `503 busy` + `Retry-After`,
  also recorded in usage. Every response sets `X-Model-Used`, `X-Queue-Ms`, `X-Usage`, `X-Request-Id`.
  Logs: one metadata line per request (product, tenant, task, model, tokens, queue ms, latency, status).
- `services/speech/` — FastAPI + faster-whisper `small` int8, 2 threads, VAD filter, beam 1.
  Returns `text, language, language_probability, confidence, duration`.
- `services/tts/` — FastAPI + Piper (`piper-tts==1.2.0`, last MIT release), ffmpeg for mp3/ogg-opus.
- `docker-compose.yml` — limits total **3.5 CPU / 6064 MB RAM / 6950 MB RAM+swap**,
  `oom_score_adj: 800`, `cpu_shares: 256`, `nice -n 10`, `restart: unless-stopped`;
  model services on an `internal` network (no internet). Optional `docker-compose.slice.yml`
  + `ops/systemd/koneqti-ai.slice` for a shared 3.5 CPU / 6 GB cap with bursting.

## API summary
| Endpoint | Notes |
|---|---|
| `POST /v1/chat/completions` | `X-Task` required; OpenAI body (`model` ignored); `stream`; `response_format` json_object/json_schema (validated with ajv → 502 `schema_validation_failed`); prompt > `MAX_CONTEXT_TOKENS` → 400 |
| `POST /v1/audio/transcriptions` | multipart `file` ≤ 25 MB (ogg/opus, wav 8/16 kHz, m4a, mp3, webm), optional `language` → `{text, language, language_probability, confidence, duration_sec}` |
| `POST /v1/audio/speech` | `{input, language (BCP-47), voice?, format: ogg_opus·mp3·mulaw_8k·pcm_16k·wav, speed?}`; unknown language (incl. `ur-Latn`) → 422 `tts_language_unavailable`; `stream:true` → 501 (Part 4) |
| `POST /v1/translate` | `{texts[] (≤ 20, ≤ 4000 chars), from: auto\|bcp47, to, context: chat\|call}` → `{texts, from_detected, confidence, model}`. Languages in `config/translate.yaml` (incl. `ur-Latn`, `hi-Latn`, `ar-EG/SA/AE`); others → 422. Per-text cache per business (7 days). `call` = realtime (503 at once when busy) |
| `POST /v1/safety/classify` | `{text ≤ 1000, language?}` → `{category, score, model}`; 1.5 s budget → 503 so the product uses its keyword filter |
| `GET /v1/usage?subtenant=&from=&to=` | `by_task` totals for one business, or the whole tenant |
| `GET/PUT /v1/subtenants/:id/settings`, `DELETE /v1/subtenants/:id/data` | `{retention_days, allow_cache}`; delete removes the business's ledger rows + settings |
| `PUT/GET/DELETE /v1/voices/:id` | 501 (cloning not built) |
| `POST /v1/embeddings` | 501 |
| `GET /v1/models` | models + tasks + stock TTS voices |
| `GET /health`, `GET /metrics` | IP allowlist only (no key). `/health` 503 if Ollama down / model not pulled |

Request headers: `Authorization: Bearer <key>` (tenant = the key's product), `X-Tenant-Id`
(optional; must equal the key's tenant, else 403), `x-kq-subtenant` (business id or `system`;
required on work endpoints), `X-Task`, `x-kq-priority` (`realtime|normal|batch`; legacy `X-Priority`,
`interactive` = `normal`), `X-Max-Latency-Ms` (may only shorten), `X-Request-Id` (echoed back).
Response headers: `X-Model-Used` + `x-kq-model`, `x-kq-usage-tokens`, `x-kq-usage-audio-sec`,
`X-Queue-Ms`, `X-Usage` (`tokens_in=…;tokens_out=…;eval_ms=…` / `audio_seconds=…` / `chars=…`),
`X-Request-Id`, `Retry-After` with 503/429. Errors: `429 subtenant_limit` (one business over its
limit) / `tenant_limit`, `403 tenant_mismatch`, `400 subtenant_required`.

## Environment variables
`GATEWAY_PORT` (8787), `GATEWAY_BIND` (127.0.0.1), `PRODUCT_KEYS`, `ALLOWED_IPS`, `TRUST_PROXY`,
`OLLAMA_URL`, `SPEECH_URL`, `TTS_URL`, `OFFPEAK_WINDOW`, `TZ`, `MAX_CONTEXT_TOKENS` (4096),
`LOG_LEVEL`, `USAGE_RETENTION_DAYS` (180), `VOICE_CLONE_ENABLED` (false), `OLLAMA_NUM_PARALLEL` (2),
`OLLAMA_KEEP_ALIVE` (10m), `OLLAMA_MODEL`, `OLLAMA_IMAGE`, `AI_EDGE_SUBNET`, `SERVICE_LOG_LEVEL`.
Compose also sets `OLLAMA_MAX_LOADED_MODELS=1`, `OLLAMA_MAX_QUEUE=64`, `OLLAMA_CONTEXT_LENGTH`.
See `.env.example`.

## Tests (run in the build environment)
| Suite | Result |
|---|---|
| `npm --prefix gateway run typecheck` | ✅ clean (strict) |
| `npm --prefix gateway test` (vitest) | ✅ 66 passed — GPU job lane (supervisor start/idle-stop/dead-worker/start-timeout/stop-retry, worker auth, cancel, webhook signature, privacy), translate (auto-detect, per-text cache, same-language shortcut, validation, realtime call), answer cache (hit/miss/off, per business, deleted with the business), queue priorities (realtime instant 503, fast jobs, batch gating), deadlines, auth, tenant/subtenant contract, subtenant limits, usage per business, settings/delete, chat + streaming, JSON schema, 503 + Retry-After, no text in logs, audio routes + formats, 422/501, health, DB migration |
| `pytest services/speech` | ✅ 18 passed (incl. lazy load / idle unload) (fake model + real decoding of wav 8/16/44.1 kHz, ogg/opus, mp3, m4a, webm) |
| `pytest services/tts` | ✅ 17 passed (incl. idle voice unload) (fake voice; real ffmpeg for ogg_opus/mp3/mulaw_8k/pcm_16k; Urdu→Devanagari) |
| `pytest services/worker` | ✅ 15 passed (job loop, model download/swap/idle unload, image presets & validation, idle shutdown) |
| `npm --prefix sdk test`, `npm --prefix evals test` | ✅ 5 + 4 passed |
| `docker compose config` (base + slice override) | ✅ valid; limits sum checked |
| End-to-end: built gateway + fake Ollama → `bench/run.js` + `evals/run.js` | ✅ scripts run, headers/usage/logs correct |
| `docker compose build` / real models | ⚠️ not run: the build sandbox could not reach Debian/GitHub/Hugging Face. Do it on the VPS (DEPLOY.md §5–7). |

## Benchmarks
<!-- BENCH:START -->
Not run yet — needs the real server. `node bench/run.js` fills this in.
<!-- BENCH:END -->

<!-- BENCH:HISTORY (newest first) -->
| date (UTC) | model | eval rate tok/s | est. replies/min | est. businesses | realistic reply new / returning | load p95 |
|---|---|---|---|---|---|---|

Estimate before measuring (spec §5): 8–15 tok/s → 3–6 replies/min → ~20–30 active businesses.

## Memory (estimates — confirm with `docker stats` on VPS2)
Limits are ceilings, not reservations. Every model loads on first use and unloads when idle
(`OLLAMA_KEEP_ALIVE=10m`, `WHISPER_IDLE_UNLOAD_S=900`, `TTS_IDLE_UNLOAD_S=900`).
| Part | idle | busy | limit |
|---|---|---|---|
| Ollama + Qwen3-4B (2 slots × 4096 ctx) | ~0.1 GB | ~4 GB | 4.3 GB |
| Speech (Whisper small int8) | ~0.15 GB | ~0.8 GB | 1 GB |
| TTS (Piper, ≤ 2 voices) | ~0.1 GB | ~0.35 GB | 384 MB |
| Gateway | ~0.1 GB | ~0.15 GB | 256 MB |
| **Total** | **~0.3–0.5 GB** | **~5.5–6 GB** | **~6 GB** |
First request after an unload waits for the load (Qwen3-4B ~3–10 s, Whisper ~2–5 s).
Adding Qwen3-1.7B for safety would add ~1.5–2 GB busy.

## Answer cache (master spec §5, exact match only)
Tasks with `cache_ttl_s` in `config/tasks.yaml` and temperature ≤ 0.3: `classify.safety`,
`classify.intent` (7 days), `extract.order`, `extract.invoice` (1 day — shorter than the master
spec's 30 days because orders contain names/addresses). Replies are never cached.
Per business (`x-kq-subtenant`), off with `x-kq-cache: off` or the business's `allow_cache: false`.
Only a sha256 of the request is stored, never the prompt; answers expire and are removed by
`DELETE /v1/subtenants/:id/data`. Response header `x-kq-cache`; hits cost 0 tokens and show as
`cache_hits` in `/v1/usage`.

## GPU jobs (rented GPUs, on only when there is work)
- `POST /v1/jobs {type, input, model?, webhook_url?}` → 202 `{id, status: queued}` · `GET /v1/jobs/:id`
  · `GET /v1/jobs/:id/outputs/:name` · `POST /v1/jobs/:id/cancel` · `GET /v1/jobs` — scoped per business.
- **Supervisor** (in the gateway): jobs waiting and no machine → starts the pack's GPU machine via
  `config/providers/start-gpu.sh`; idle `idle_stop_s` (10 min; 5 min for 80 GB) → stops it; dead
  worker → stop + re-queue job once; machine never registers in 15 min → stop + retry; failed stop
  → retried every tick and `/health` alert `gpu_machine_stop_failed`.
- **Worker** (`services/worker`, runs on the GPU): downloads models on first use into a persistent
  `/models` volume, keeps one big model on the GPU, unloads after 10 min idle, heartbeats, uploads
  results, and when idle exits and runs `SHUTDOWN_CMD` (second safety net against billing).
- Packs (`config/jobs.yaml`): `image` (FLUX schnell/dev, Qwen-Image, Qwen-Image-Edit, FLUX Kontext,
  Real-ESRGAN) · `video` · `video-xl` (80 GB) · `ugc` · `audio`.
- **Ready now:** `image.generate`, `image.edit` (aspect ratios 1:1, 4:5, 9:16, 2:3 pin, 16:9, 3:2;
  1–4 images; png/jpg/webp). Registered, worker handler next: upscale, video, UGC talking/lip-sync,
  voice cloning, music → `501 job_type_not_ready` until built.
- Ledger: one row per finished job (`job.<type>`) with GPU seconds and cost (`price_per_hour_usd`).
  Prompts are dropped when the job ends; result files deleted after 72 h.
- Not yet run on a real GPU (no GPU here): diffusers pipelines are unit-tested with fakes only.
- Creative model choices per job: `MODEL_REGISTRY.md`.

## Build plan — ON HOLD (owner, 19 Dec 2026)

Nothing below is started until the owner says go; then it is built **one step at a time**, each
step tested and confirmed before the next. Owner decision (19 Dec 2026): models are chosen by
**quality only** — licence (commercial / non-commercial) is not a selection criterion for open
models. Model picks per job: `MODEL_REGISTRY.md` §A; evidence: `reports/Open models realistic video and fashion.md`.

**Step 0 — Deploy and measure (VPS2 + one rented GPU; nothing has run on real hardware yet)**
- 0.1 Deploy the stack on VPS2 (DEPLOY.md); confirm limits, `/health`, other backends unaffected.
- 0.2 `node bench/run.js` (realistic ~900-token MesgAI prompts) → decide next speed steps.
- 0.3 `npm --prefix evals run eval` incl. `--only translate` (Roman Urdu, Arabic quality).
- 0.4 `docker stats` idle vs busy → RAM estimates; decide the 6 GB cap (owner, written).
- 0.5 GPU provider; create the `image` machine; `config/providers/*`; real `price_per_hour_usd`;
  first real `image.generate` / `image.edit`; confirm the machine stops when idle.
- 0.6 8 kHz phone-audio WER test set.

**Step 1 — Model bake-off on a rented GPU (before building each pack)**
- H3 / Pika H3 Flex / LTX-2.5 seconds per clip on one H100; Wan 2.2 / HunyuanVideo 1.5 drafts on 24 GB.
- Blind test LongCat-Video-Avatar 1.6 vs Kandinsky S2V Pro vs InfiniteTalk.
- Voices rated by native speakers: Higgs TTS 3, CosyVoice 3, Qwen3-TTS, Chatterbox Multilingual V3,
  IndexTTS-2 (Urdu, Roman Urdu, Arabic, Hindi, English, Spanish, Portuguese, Turkish).
- Try-on on the owner's own photos incl. shalwar kameez / abaya and skirt → pants swaps:
  Oxygen-TryOn, OmniTry, Leffa, FitDiT.
- SeedVR2 vs Real-ESRGAN; grain / colour settings; cold-start time per pack.

**Step 2 — Images (pack `image`)**: `image.generate` / `image.edit` are built → add realism model
  (FLUX.1 Krea dev) and skin-detail LoRAs, `image.upscale` (SeedVR2 / Real-ESRGAN).

**Step 3 — Finishing ("not AI-looking")**: video upscale (SeedVR2 / FlashVSR), RIFE / GIMM-VFI,
  moderate face restore (CodeFormer w 0.7–0.9, only damaged faces), then CPU finishing on VPS2
  (colour grade → film grain last → captions), C2PA / platform AI-label metadata.

**Step 4 — Video (packs `video`, `video-xl`)**: `video.generate` drafts (Wan 2.2 5B + Lightning,
  HunyuanVideo 1.5), `video.final` (MiniMax H3 / Pika H3 Flex / LTX-2.5), `video.interpolate`.

**Step 5 — Voice (pack `audio` / `ugc`)**: `voice.clone_tts` (Higgs TTS 3 first; CosyVoice 3 /
  Qwen3-TTS / Chatterbox V3 / IndexTTS-2 per language and timing), with consent flow (handover Part 2).

**Step 6 — UGC (pack `ugc`)**: `ugc.talking` (LongCat-Video-Avatar 1.6 or Kandinsky S2V Pro, InfiniteTalk
  fallback), `ugc.lipsync` (LatentSync 1.6, MuseTalk for speed), then the full UGC job:
  script → voice → avatar → B-roll → finishing → captions → music → 9:16 reel.

**Step 7 — Music (pack `audio`)**: `music.generate` (ACE-Step 1.5, HeartMuLa, YuE2 for songs).

**Step 8 — Fashion (new pack `fashion`)**: photo checks → analysis (SAM 3D Body / CameraHMR body
  shape, Monk skin tone + 4 colour seasons, Marqo-FashionSigLIP garment recognition — CPU parts on
  VPS2) → recommendations (style rules + compatibility + Qwen3 JSON reasons, catalogue search) →
  try-on per garment (SAM 3 masks, hem-aware masks, inner → outer layers, paste-back of face/hands/
  background; Oxygen-TryOn / OmniTry / Leffa / FitDiT) → try-off for worn product photos → upscale →
  optional short video (Wan 2.2 I2V or MagicTryOn). Needs our own labelled regional-clothing data.

**Step 8b — AI influencer (original persona, pack `ugc` + `image`)**: create the persona once
  (FLUX.1 Krea dev / FLUX.1 dev / Qwen-Image candidates; check it does not resemble a real person) →
  character sheet of 30–50 images (Qwen-Image-Edit / FLUX Kontext) → train a character LoRA for
  FLUX or Qwen-Image (~1–2 h on 24 GB; ai-toolkit / FluxGym) and a Wan 2.2 video LoRA → fixed
  original voice (Higgs TTS 3 / Qwen3-TTS voice design, or a consenting voice actor) → content jobs
  with the locked persona: photos, outfits via the Step 8 try-on, reels (H3 / LTX-2.5 / Wan 2.2 +
  LoRA), talking videos (LongCat-Video-Avatar 1.6 / Kandinsky S2V Pro + persona voice) → finishing.
  Gateway work: `persona.create`, `persona.train_lora` job types, a persona store (LoRA files, voice
  reference, style settings per business). Content labelled as AI per platform rules.
  Identity tools (LoRA training, PuLID-FLUX, InfiniteYou, InstantID) were not in the Dec 2026
  research — check them in the Step 1 bake-off.

**Step 9 — MesgAI next parts**: live calls (handover Part 4: streaming ASR WebSocket, streaming
  TTS, per-turn timings); MesgAI cutover.

**Step 10 — Master spec remaining**: profiles (`x-kq-profile`), registry with prices + circuit
  breaker, budgets, semantic cache, quality check & escalation, `/v1/savings`, embeddings, document
  pack (OCR), OpenTelemetry. Optional: Qwen3-1.7B safety model (only if 4B misses 1.5 s), Kokoro,
  time-of-day `OLLAMA_KEEP_ALIVE`. Cloud providers: optional, later.

**Owner decisions pending**: GPU provider; VPS2 vCPU count (`nproc`); 6 GB cap after benchmark;
safety category list (MesgAI vs gateway); MesgAI cutover date; go-ahead for Step 0.

## Owner manual steps (see DEPLOY.md)
1. Approve/do: Docker (if missing), 4 GB swap file.
2. Create product keys (MesgAI's as product `mesgai`); fill `.env` (`PRODUCT_KEYS`, `ALLOWED_IPS`, `TZ`).
3. Run the `setup` profile once (downloads Qwen3-4B, Whisper small, Piper voices).
4. **Read each Piper voice MODEL_CARD** and set `licence_checked: true` (or disable the language).
5. Choose exposure: new nginx file (`nginx -t` then reload) **or** Cloudflare Tunnel + Access.
6. Run the acceptance checks + benchmark and paste results here.
7. Pin `OLLAMA_IMAGE` to the tested version.
8. Copy `mesgai-brain/voice-engine/` into `services/voice-clone/` (stays disabled).

## Known gaps / decisions
- **Voice names** in `config/tts_languages.yaml` (hi_IN-pratham, ar_JO-kareem, …) are from the
  Piper catalogue as remembered; `tts-setup` checks them against the live `voices.json` and
  lists alternatives if one is missing. Urdu has no Piper voice → Hindi voice + rule-based
  Urdu→Devanagari transliteration (approximate; common words from a table). Roman Urdu has no TTS.
- CPU split: Ollama gets 2.6 CPU with `num_thread: 3` (spec), so it is lightly throttled at full
  load. The slice override removes that by letting services share the 3.5 CPU cap. Decide after
  the benchmark.
- Safety classifier instruction lives in `config/safety.yaml` (a generic classifier definition,
  not a decision — products still decide what to do with the score).
- Context check is an estimate (~3 chars/token); Ollama's real count comes back in `X-Usage`.
- Rate limits and queues are in-memory (single gateway process, Stage 0). Restarting the gateway
  answers queued requests with 503.
- Tool calling, images and `n > 1` are rejected in Stage 0.
- Not built from the handover yet: voice cloning (needs licence-checked models), live-call
  streaming (Part 4), the 8 kHz WER report.
- `/v1/translate` quality per language is unmeasured: run `npm --prefix evals run eval -- --only translate`
  on VPS2 (Roman Urdu and Arabic dialects first). `confidence` is not a model probability: it says
  whether the model's language answer and a script/word check agree (agree ≈ 0.85–0.98, disagree 0.55–0.6).
- `context: "call"` translation is realtime with a 2 s budget; on the shared CPU expect 503s until
  live calls get their own workers (Part 4). Master-spec router/ledger costs/cache: see `GATEWAY_AUDIT.md`.
- Safety in 1.5 s on the Stage 0 CPU is unproven — expect 503s (keyword filter) until benchmarked.
- Limits are still 3.5 CPU / 6 GB from the first server. VPS2 has 24 GB but shares it with every
  backend; raising them needs the owner's written OK after the benchmark (see GATEWAY_AUDIT §8.4).
- Tests need Node 22 (vitest 5); the gateway itself runs on Node 20+ (the image uses Node 22).
