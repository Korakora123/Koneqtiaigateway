import base64
import io
import json

import pytest
from PIL import Image

from app.agent import Agent
from app.handlers import JobError
from app.handlers.image import edit_image, generate_image
from app.models import ModelManager


# ---------------------------------------------------------------- fakes

class FakePipe:
    def __init__(self):
        self.calls = []

    def __call__(self, **kw):
        self.calls.append(kw)
        n = kw.get("num_images_per_prompt", 1)
        w, h = kw.get("width", 64), kw.get("height", 64)
        return type("R", (), {"images": [Image.new("RGB", (w // 16, h // 16), "red") for _ in range(n)]})()


class FakeClient:
    """Scripted gateway: `nexts` is what /next returns, one item per call."""

    def __init__(self, nexts, register=None):
        self.nexts = list(nexts)
        self.calls = []
        self.machine_id = ""
        self.register = register or {"machine_id": "m_1", "poll_interval_s": 0, "heartbeat_s": 0.01, "idle_exit_s": 5,
                                     "models": {"flux-schnell": {"repo": "black-forest-labs/FLUX.1-schnell"}}}

    def post(self, path, json_body=None, files=None, data=None, timeout=30):
        self.calls.append((path, json_body, files, data))
        if path.endswith("/register"):
            return 200, self.register
        if path.endswith("/next"):
            return self.nexts.pop(0) if self.nexts else (200, {"action": "exit"})
        if path.endswith("/heartbeat"):
            return 200, {"cancel": False}
        return 200, {"ok": True}


def manager(pipes=None, **kw):
    pipes = pipes if pipes is not None else {}

    def loader(model_id, path):
        pipes[model_id] = FakePipe()
        return pipes[model_id]

    cat = {"flux-schnell": {"repo": "bfl/schnell"}, "qwen-image": {"repo": "Qwen/Qwen-Image"},
           "qwen-image-edit": {"repo": "Qwen/Qwen-Image-Edit"}, "flux-kontext-dev": {"repo": "bfl/kontext"}}
    return ModelManager(cat, "/tmp/models", {m: loader for m in cat}, download=lambda repo, d: f"{d}/{repo}", **kw), pipes


class Ctx:
    def check_cancel(self):
        pass


def png_b64():
    buf = io.BytesIO()
    Image.new("RGB", (32, 32), "blue").save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode()


# ---------------------------------------------------------------- model manager

def test_models_download_on_first_use_and_only_one_on_gpu():
    m, _ = manager()
    m.get("flux-schnell")
    m.get("flux-schnell")
    assert m.downloads == ["flux-schnell"] and m.loads == ["flux-schnell"]
    m.get("qwen-image")  # swaps out flux
    assert m.current_id == "qwen-image" and m.loads == ["flux-schnell", "qwen-image"]
    with pytest.raises(KeyError):
        m.get("wan2.2-a14b")


def test_models_unload_when_idle():
    t = [0.0]
    m, _ = manager(idle_unload_s=600, now=lambda: t[0])
    m.get("flux-schnell")
    assert not m.unload_if_idle()
    t[0] = 601
    assert m.unload_if_idle() and m.current_id is None


# ---------------------------------------------------------------- image handlers

def test_generate_presets_sizes_and_outputs():
    m, pipes = manager()
    files, result = generate_image({"model": "flux-schnell", "input": {"prompt": "a red sofa", "aspect_ratio": "2:3", "count": 2, "seed": 7}}, m, Ctx())
    call = pipes["flux-schnell"].calls[0]
    assert (call["width"], call["height"]) == (832, 1248)  # Pinterest pin
    assert call["num_inference_steps"] == 4 and call["guidance_scale"] == 0.0
    assert [f[0] for f in files] == ["image_0.png", "image_1.png"] and files[0][1] == "image/png"
    assert result == {"seed": 7, "width": 832, "height": 1248, "steps": 4, "count": 2}
    assert "prompt" not in result


def test_qwen_image_uses_true_cfg_and_jpg():
    m, pipes = manager()
    files, _ = generate_image({"model": "qwen-image", "input": {"prompt": "poster with the words SALE 50%", "format": "jpg"}}, m, Ctx())
    call = pipes["qwen-image"].calls[0]
    assert call["true_cfg_scale"] == 4.0 and call["num_inference_steps"] == 50
    assert files[0][0] == "image_0.jpg" and files[0][1] == "image/jpeg"


def test_edit_takes_base64_image_and_rejects_wrong_model():
    m, pipes = manager()
    files, _ = edit_image({"model": "qwen-image-edit", "input": {"prompt": "white background", "image": png_b64()}}, m, Ctx())
    assert pipes["qwen-image-edit"].calls[0]["image"].size == (32, 32)
    assert len(files) == 1
    with pytest.raises(JobError) as e:
        edit_image({"model": "flux-schnell", "input": {"prompt": "x", "image": png_b64()}}, m, Ctx())
    assert e.value.code == "wrong_job_type"


@pytest.mark.parametrize("inp,code", [
    ({}, "prompt_required"),
    ({"prompt": "x", "aspect_ratio": "7:3"}, "invalid_aspect_ratio"),
    ({"prompt": "x", "count": 9}, "invalid_count"),
    ({"prompt": "x", "format": "gif"}, "invalid_format"),
    ({"prompt": "x", "width": 99999}, "invalid_size"),
])
def test_generate_validation(inp, code):
    m, _ = manager()
    with pytest.raises(JobError) as e:
        generate_image({"model": "flux-schnell", "input": inp}, m, Ctx())
    assert e.value.code == code


# ---------------------------------------------------------------- agent loop

def agent(client, **kw):
    m, _ = manager()
    from app.handlers import registry

    return Agent(client, "image", registry(), lambda cat: m, sleep=lambda s: None, **kw)


def test_agent_runs_job_uploads_result_then_exits_when_told():
    job = {"id": "job_1", "type": "image.generate", "model": "flux-schnell", "input": {"prompt": "SECRET a sofa", "seed": 1}}
    c = FakeClient([(200, {"action": "run", "job": job}), (200, {"action": "exit"})])
    a = agent(c, machine_id="m_1")
    assert a.run() == "gateway asked to exit"
    paths = [p for p, *_ in c.calls]
    assert paths[0] == "/internal/workers/register" and "/internal/jobs/job_1/result" in paths
    _, _, files, data = next(x for x in c.calls if x[0].endswith("/result"))
    assert files[0][1][0] == "image_0.png" and json.loads(data["result"])["seed"] == 1
    assert c.calls[0][1] == {"pack": "image", "machine_id": "m_1"}


def test_agent_reports_bad_input_as_failed_not_crash(caplog):
    job = {"id": "job_2", "type": "image.generate", "model": "flux-schnell", "input": {"prompt": ""}}
    c = FakeClient([(200, {"action": "run", "job": job})])
    with caplog.at_level("INFO", logger="worker"):
        agent(c).run()
    fail = next(x for x in c.calls if x[0].endswith("/fail"))
    assert fail[1]["code"] == "prompt_required" and fail[1]["retryable"] is False


def test_agent_unknown_job_type_fails_cleanly():
    c = FakeClient([(200, {"action": "run", "job": {"id": "j", "type": "video.generate", "model": "x", "input": {}}})])
    agent(c).run()
    assert next(x for x in c.calls if x[0].endswith("/fail"))[1]["code"] == "job_type_not_supported"


def test_agent_exits_and_shuts_machine_down_when_idle(tmp_path):
    t = [0.0]
    c = FakeClient([(204, None)] * 100)
    flag = tmp_path / "off"
    a = agent(c, shutdown_cmd=f"touch {flag}", now=lambda: t[0])
    a._sleep = lambda s: t.__setitem__(0, t[0] + 1)
    assert a.run().startswith("idle")
    assert flag.exists()  # SHUTDOWN_CMD ran → the rented machine stops billing


def test_no_prompt_in_logs(caplog):
    job = {"id": "job_3", "type": "image.generate", "model": "flux-schnell", "input": {"prompt": "SECRET-PROMPT sofa"}}
    with caplog.at_level("INFO", logger="worker"):
        agent(FakeClient([(200, {"action": "run", "job": job})])).run()
    assert "SECRET-PROMPT" not in caplog.text and "job_done" in caplog.text
