"""image.generate / image.edit with diffusers: FLUX.1 schnell/dev, Qwen-Image, Qwen-Image-Edit,
FLUX.1 Kontext dev. Per-model defaults favour quality; callers can override steps/guidance.
"""
from __future__ import annotations

import base64
import io
import random
import urllib.request
from typing import Any

from app.handlers import JobError

# Defaults per model (from each model card / diffusers docs).
PRESETS: dict[str, dict[str, Any]] = {
    "flux-schnell": {"steps": 4, "guidance": 0.0, "kind": "flux", "max_seq": 256},
    "flux-dev": {"steps": 28, "guidance": 3.5, "kind": "flux", "max_seq": 512},
    "qwen-image": {"steps": 50, "true_cfg": 4.0, "kind": "qwen"},
    "qwen-image-edit": {"steps": 50, "true_cfg": 4.0, "kind": "qwen_edit"},
    "flux-kontext-dev": {"steps": 28, "guidance": 2.5, "kind": "kontext"},
}

# Social / blog / pin sizes (multiples of 16, ~1 MP like the models were trained on).
ASPECTS: dict[str, tuple[int, int]] = {
    "1:1": (1024, 1024),
    "4:5": (896, 1120),  # Instagram portrait
    "9:16": (768, 1344),  # reels, stories, TikTok
    "2:3": (832, 1248),  # Pinterest pin
    "16:9": (1344, 768),  # blog header, YouTube thumbnail
    "3:2": (1216, 832),
}

FORMATS = {"png": ("PNG", "image/png"), "jpg": ("JPEG", "image/jpeg"), "webp": ("WEBP", "image/webp")}


def _size(inp: dict[str, Any]) -> tuple[int, int]:
    if "width" in inp or "height" in inp:
        w, h = int(inp.get("width", 1024)), int(inp.get("height", 1024))
        if not (256 <= w <= 2048 and 256 <= h <= 2048):
            raise JobError("invalid_size", "width/height must be 256–2048")
        return w - w % 16, h - h % 16
    ar = inp.get("aspect_ratio", "1:1")
    if ar not in ASPECTS:
        raise JobError("invalid_aspect_ratio", f"aspect_ratio must be one of {', '.join(ASPECTS)}")
    return ASPECTS[ar]


def _prompt(inp: dict[str, Any]) -> str:
    p = inp.get("prompt")
    if not isinstance(p, str) or not p.strip():
        raise JobError("prompt_required", "input.prompt is required")
    if len(p) > 4000:
        raise JobError("prompt_too_long", "prompt longer than 4000 characters")
    return p


def load_input_image(ref: Any, max_bytes: int = 25 * 1024 * 1024):
    """input.image = https URL or base64 (optionally a data: URI)."""
    from PIL import Image

    if not isinstance(ref, str) or not ref:
        raise JobError("image_required", "input.image (URL or base64) is required")
    if ref.startswith(("http://", "https://")):
        with urllib.request.urlopen(ref, timeout=60) as r:  # noqa: S310 — caller-provided image URL
            data = r.read(max_bytes + 1)
    else:
        data = base64.b64decode(ref.split(",", 1)[-1], validate=False)
    if len(data) > max_bytes:
        raise JobError("image_too_large", "input image larger than 25 MB")
    try:
        img = Image.open(io.BytesIO(data))
        img.load()
    except Exception:
        raise JobError("invalid_image", "could not read input image")
    return img.convert("RGB")


def _encode(images: list[Any], fmt: str) -> list[tuple[str, str, bytes]]:
    pil_fmt, mime = FORMATS[fmt]
    out = []
    for i, img in enumerate(images):
        buf = io.BytesIO()
        img.save(buf, format=pil_fmt, **({"quality": 92} if pil_fmt != "PNG" else {}))
        out.append((f"image_{i}.{fmt}", mime, buf.getvalue()))
    return out


def _common(job: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any], int, int, str]:
    inp = job.get("input") or {}
    preset = PRESETS.get(job["model"])
    if not preset:
        raise JobError("model_not_supported", f"no image preset for {job['model']}")
    count = int(inp.get("count", 1))
    if not 1 <= count <= 4:
        raise JobError("invalid_count", "count must be 1–4")
    seed = int(inp["seed"]) if "seed" in inp else random.randint(0, 2**31 - 1)
    fmt = str(inp.get("format", "png")).lower()
    if fmt not in FORMATS:
        raise JobError("invalid_format", "format must be png, jpg or webp")
    return inp, preset, count, seed, fmt


def _generator(seed: int):
    try:
        import torch

        return torch.Generator(device="cuda" if torch.cuda.is_available() else "cpu").manual_seed(seed)
    except ImportError:  # tests
        return seed


def generate_image(job: dict[str, Any], models: Any, ctx: Any) -> tuple[list[tuple[str, str, bytes]], dict[str, Any]]:
    inp, preset, count, seed, fmt = _common(job)
    if preset["kind"] not in ("flux", "qwen"):
        raise JobError("wrong_job_type", f"{job['model']} is an edit model — use image.edit")
    prompt = _prompt(inp)
    w, h = _size(inp)
    steps = int(inp.get("steps", preset["steps"]))
    pipe = models.get(job["model"])
    ctx.check_cancel()
    kwargs: dict[str, Any] = dict(prompt=prompt, width=w, height=h, num_inference_steps=steps,
                                  num_images_per_prompt=count, generator=_generator(seed))
    if preset["kind"] == "flux":
        kwargs.update(guidance_scale=float(inp.get("guidance", preset["guidance"])), max_sequence_length=preset["max_seq"])
    else:
        kwargs.update(true_cfg_scale=float(inp.get("guidance", preset["true_cfg"])),
                      negative_prompt=inp.get("negative_prompt") or " ")
    images = pipe(**kwargs).images
    return _encode(images, fmt), {"seed": seed, "width": w, "height": h, "steps": steps, "count": len(images)}


def edit_image(job: dict[str, Any], models: Any, ctx: Any) -> tuple[list[tuple[str, str, bytes]], dict[str, Any]]:
    inp, preset, count, seed, fmt = _common(job)
    if preset["kind"] not in ("qwen_edit", "kontext"):
        raise JobError("wrong_job_type", f"{job['model']} is not an edit model — use image.generate")
    prompt = _prompt(inp)
    image = load_input_image(inp.get("image"))
    steps = int(inp.get("steps", preset["steps"]))
    pipe = models.get(job["model"])
    ctx.check_cancel()
    kwargs: dict[str, Any] = dict(image=image, prompt=prompt, num_inference_steps=steps,
                                  num_images_per_prompt=count, generator=_generator(seed))
    if preset["kind"] == "kontext":
        kwargs.update(guidance_scale=float(inp.get("guidance", preset["guidance"])))
    else:
        kwargs.update(true_cfg_scale=float(inp.get("guidance", preset["true_cfg"])),
                      negative_prompt=inp.get("negative_prompt") or " ")
    images = pipe(**kwargs).images
    w, h = images[0].size if images else (0, 0)
    return _encode(images, fmt), {"seed": seed, "width": w, "height": h, "steps": steps, "count": len(images)}


def diffusers_loader(model_id: str, path: str) -> Any:
    """Loads a diffusers pipeline in bf16. On cards under 40 GB, large models use CPU offload
    (same quality, slower) so 20B Qwen-Image fits a 24 GB GPU."""
    import torch
    from diffusers import DiffusionPipeline

    pipe = DiffusionPipeline.from_pretrained(path, torch_dtype=torch.bfloat16)
    vram_gb = torch.cuda.get_device_properties(0).total_memory / 2**30 if torch.cuda.is_available() else 0
    big = model_id.startswith("qwen-image") or model_id in ("flux-dev", "flux-kontext-dev")
    if not torch.cuda.is_available():
        return pipe
    if big and vram_gb < 40:
        pipe.enable_model_cpu_offload()
    else:
        pipe.to("cuda")
    return pipe


LOADERS = {m: diffusers_loader for m in PRESETS}
