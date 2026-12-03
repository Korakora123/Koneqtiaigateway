# GPU rental start/stop scripts

The gateway's supervisor calls these to start a GPU machine when jobs are waiting and to stop it
when idle (`config/jobs.yaml` → `providers.gpu-rental`). They run inside the gateway container
(Node 22 available), so write them in Node (`#!/usr/bin/env node`) or POSIX sh.

Copy the examples, fill in your provider, make them executable:
```
cp config/providers/start-gpu.example.mjs config/providers/start-gpu.sh
cp config/providers/stop-gpu.example.mjs  config/providers/stop-gpu.sh
chmod +x config/providers/*.sh
```
Environment the scripts receive:
| Var | Meaning |
|---|---|
| `PACK` | image, video, video-xl, ugc, audio |
| `MACHINE_ID` | gateway's id for this machine (pass it to the worker if your provider allows per-start env) |
| `GATEWAY_URL` | where the worker must connect (`GATEWAY_PUBLIC_URL`) |
| `MODELS`, `GPU_TYPE` | from the pack |
| `PROVIDER_REF` | (stop only) what `start` printed on its last line |
| `GPU_PROVIDER_*`, `WORKER_TOKEN`, `HF_TOKEN` | passed through from the gateway's `.env` |

Recommended pattern (cheapest): create **one machine per pack once**, with a persistent volume
mounted at `/models` and the worker image (`services/worker`) as its start command. The scripts then
only **start** and **stop** that machine — the volume keeps the downloaded models, so a restart
doesn't download 20–50 GB again. Stopped machines cost only the small volume fee.
Also set `SHUTDOWN_CMD` in the machine's env to the provider's "stop myself" command: the worker
runs it when idle, as a second safety net.
