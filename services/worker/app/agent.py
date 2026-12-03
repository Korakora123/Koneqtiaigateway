"""Koneqti GPU/CPU worker.

Runs on a rented GPU machine started by the gateway's supervisor (or by hand). It:
1. registers with the gateway for its pack (image, video, ugc, audio …),
2. pulls jobs one at a time, heartbeats while working, uploads results,
3. downloads model weights on first use into MODELS_DIR (keep that on a persistent volume),
4. exits — and runs SHUTDOWN_CMD so the machine stops billing — when the gateway says so or
   after `idle_exit_s` without work (safety net if the supervisor can't reach the provider).

Logs metadata only (job id, type, model, seconds) — never prompts or outputs.
"""
from __future__ import annotations

import json
import logging
import os
import subprocess
import threading
import time
from dataclasses import dataclass, field
from typing import Any, Callable, Optional

from app.handlers import Handler, JobError
from app.lazy import Reaper
from app.models import ModelManager

log = logging.getLogger("worker")
logging.basicConfig(level=os.getenv("LOG_LEVEL", "INFO").upper(), format='{"ts":"%(asctime)s","level":"%(levelname)s","msg":%(message)s}')


def jlog(**kv: Any) -> None:
    log.info(json.dumps(kv))


class Cancelled(Exception):
    pass


class HttpClient:
    """Thin wrapper over requests so tests can swap it."""

    def __init__(self, base: str, token: str, machine_id: str = ""):
        import requests

        self._s = requests.Session()
        self._s.headers["authorization"] = f"Bearer {token}"
        self.base = base.rstrip("/")
        self.machine_id = machine_id

    def post(self, path: str, json_body: Optional[dict] = None, files: Optional[list] = None, data: Optional[dict] = None,
             timeout: float = 30) -> tuple[int, Any]:
        headers = {"x-kq-machine": self.machine_id} if self.machine_id else {}
        r = self._s.post(self.base + path, json=json_body if files is None else None, files=files, data=data,
                         headers=headers, timeout=timeout)
        body = r.json() if r.content and r.headers.get("content-type", "").startswith("application/json") else None
        return r.status_code, body


@dataclass
class JobContext:
    job_id: str
    cancel: threading.Event = field(default_factory=threading.Event)

    def check_cancel(self) -> None:
        if self.cancel.is_set():
            raise Cancelled()


class Agent:
    def __init__(
        self,
        client: Any,
        pack: str,
        handlers: dict[str, Handler],
        make_models: Callable[[dict[str, Any]], ModelManager],
        machine_id: str = "",
        shutdown_cmd: str = "",
        sleep: Callable[[float], None] = time.sleep,
        now: Callable[[], float] = time.monotonic,
    ):
        self.client = client
        self.pack = pack
        self.handlers = handlers
        self.make_models = make_models
        self.machine_id = machine_id
        self.shutdown_cmd = shutdown_cmd
        self._sleep = sleep
        self._now = now
        self.models: Optional[ModelManager] = None
        self.stop_reason = ""

    def register(self) -> dict[str, Any]:
        body = {"pack": self.pack, **({"machine_id": self.machine_id} if self.machine_id else {})}
        status, reg = self.client.post("/internal/workers/register", body)
        if status != 200:
            raise RuntimeError(f"register failed: {status} {reg}")
        self.machine_id = reg["machine_id"]
        self.client.machine_id = self.machine_id
        self.models = self.make_models(reg.get("models") or {})
        jlog(event="registered", machine=self.machine_id, pack=self.pack)
        return reg

    def run(self, max_loops: Optional[int] = None) -> str:
        reg = self.register()
        poll = float(reg.get("poll_interval_s", 2))
        hb_every = float(reg.get("heartbeat_s", 10))
        idle_exit = float(reg.get("idle_exit_s", 900))
        last_work = self._now()
        reaper = Reaper(lambda: self.models and self.models.unload_if_idle(), 30).start()
        loops = 0
        try:
            while max_loops is None or loops < max_loops:
                loops += 1
                try:
                    status, body = self.client.post(f"/internal/workers/{self.machine_id}/next", {})
                except Exception as exc:  # gateway unreachable: keep trying, but respect idle exit
                    jlog(event="gateway_unreachable", error=type(exc).__name__)
                    status, body = 0, None
                if status == 200 and body and body.get("action") == "exit":
                    self.stop_reason = "gateway asked to exit"
                    break
                if status == 200 and body and body.get("action") == "run":
                    self.handle(body["job"], hb_every)
                    last_work = self._now()
                    continue
                if self._now() - last_work >= idle_exit:
                    self.stop_reason = f"idle {idle_exit:.0f}s"
                    break
                self._sleep(poll)
        finally:
            reaper.stop()
        jlog(event="worker_exit", machine=self.machine_id, reason=self.stop_reason)
        if self.shutdown_cmd:
            subprocess.run(self.shutdown_cmd, shell=True, check=False)  # noqa: S602 — owner-configured
        return self.stop_reason

    def handle(self, job: dict[str, Any], hb_every: float) -> None:
        ctx = JobContext(job["id"])
        done = threading.Event()

        def beat() -> None:
            while not done.wait(hb_every):
                try:
                    st, b = self.client.post(f"/internal/workers/{self.machine_id}/heartbeat", {"job_id": job["id"]})
                    if st == 200 and b and b.get("cancel"):
                        ctx.cancel.set()
                except Exception:
                    pass

        hb = threading.Thread(target=beat, daemon=True)
        hb.start()
        started = time.monotonic()
        try:
            handler = self.handlers.get(job["type"])
            if not handler:
                raise JobError("job_type_not_supported", f"this worker has no handler for {job['type']}")
            files, result = handler(job, self.models, ctx)
            ctx.check_cancel()
            upload = [("file", (name, data, mime)) for name, mime, data in files]
            st, _ = self.client.post(f"/internal/jobs/{job['id']}/result", files=upload, data={"result": json.dumps(result)}, timeout=300)
            jlog(event="job_done", job=job["id"], type=job["type"], model=job.get("model"), status=st,
                 seconds=round(time.monotonic() - started, 1), files=len(files))
        except Cancelled:
            jlog(event="job_cancelled", job=job["id"])
        except JobError as e:
            self._fail(job, e.code, str(e), e.retryable)
        except Exception as e:  # model crash, CUDA OOM …
            oom = "out of memory" in str(e).lower()
            self._fail(job, "gpu_out_of_memory" if oom else "worker_error", type(e).__name__, retryable=not oom)
        finally:
            done.set()

    def _fail(self, job: dict[str, Any], code: str, message: str, retryable: bool) -> None:
        jlog(event="job_failed", job=job["id"], type=job["type"], code=code)
        try:
            self.client.post(f"/internal/jobs/{job['id']}/fail", {"code": code, "message": message[:500], "retryable": retryable})
        except Exception:
            pass


def main() -> None:
    from app.handlers import registry
    from app.handlers.image import LOADERS

    gateway = os.environ["GATEWAY_URL"]
    token = os.environ["WORKER_TOKEN"]
    pack = os.environ["PACK"]
    models_dir = os.getenv("MODELS_DIR", "/models")
    idle_unload = float(os.getenv("MODEL_IDLE_UNLOAD_S", "600"))
    agent = Agent(
        HttpClient(gateway, token),
        pack,
        registry(),
        lambda catalogue: ModelManager(catalogue, models_dir, LOADERS, idle_unload),
        machine_id=os.getenv("MACHINE_ID", ""),
        shutdown_cmd=os.getenv("SHUTDOWN_CMD", ""),
    )
    give_up = time.monotonic() + float(os.getenv("REGISTER_TIMEOUT_S", "900"))
    while True:  # register can fail while the gateway restarts
        try:
            agent.run()
            return
        except Exception as exc:
            jlog(event="register_failed", error=type(exc).__name__)
            if time.monotonic() > give_up:  # never sit on a billed GPU without a gateway
                if agent.shutdown_cmd:
                    subprocess.run(agent.shutdown_cmd, shell=True, check=False)  # noqa: S602
                return
            time.sleep(10)


if __name__ == "__main__":
    main()
