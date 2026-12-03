"""Job handlers. Each takes (job, models, ctx) and returns (files, result).

files  = list of (name, mime, bytes) uploaded as job outputs
result = small JSON-able dict (seed, size, …) — never the prompt
"""
from __future__ import annotations

from typing import Any, Callable

Handler = Callable[[dict[str, Any], Any, Any], tuple[list[tuple[str, str, bytes]], dict[str, Any]]]


class JobError(Exception):
    """Expected failure with a stable code (bad input, model refused …)."""

    def __init__(self, code: str, message: str, retryable: bool = False):
        super().__init__(message)
        self.code = code
        self.retryable = retryable


def registry() -> dict[str, Handler]:
    from app.handlers.image import edit_image, generate_image

    return {"image.generate": generate_image, "image.edit": edit_image}
