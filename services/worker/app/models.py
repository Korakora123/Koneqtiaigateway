"""Model weights on the worker: downloaded on first use, loaded on demand, unloaded when idle.

Only ONE big model sits in GPU memory at a time (a 24 GB card can't hold FLUX and Qwen-Image
together): loading another one unloads the current one first.
"""
from __future__ import annotations

import os
import threading
import time
from typing import Any, Callable, Optional

from app.lazy import release_memory


def hf_download(repo: str, cache_dir: str) -> str:
    """Downloads (or reuses) a Hugging Face repo into the model cache; returns the local path."""
    from huggingface_hub import snapshot_download

    return snapshot_download(repo_id=repo, cache_dir=cache_dir, token=os.getenv("HF_TOKEN") or None)


def free_gpu() -> None:
    release_memory()
    try:
        import torch

        if torch.cuda.is_available():
            torch.cuda.empty_cache()
    except ImportError:
        pass


class ModelManager:
    def __init__(
        self,
        catalogue: dict[str, dict[str, Any]],
        cache_dir: str,
        loaders: dict[str, Callable[[str, str], Any]],
        idle_unload_s: float = 600,
        download: Callable[[str, str], str] = hf_download,
        now: Callable[[], float] = time.monotonic,
    ):
        self.catalogue = catalogue
        self.cache_dir = cache_dir
        self.loaders = loaders  # model id → loader(model_id, local_path)
        self.idle_unload_s = idle_unload_s
        self._download = download
        self._now = now
        self._lock = threading.Lock()
        self.current_id: Optional[str] = None
        self._current: Any = None
        self._last_used = 0.0
        self.downloads: list[str] = []
        self.loads: list[str] = []

    def get(self, model_id: str) -> Any:
        """Returns the loaded model, swapping out whatever else is on the GPU."""
        with self._lock:
            if self.current_id == model_id and self._current is not None:
                self._last_used = self._now()
                return self._current
            info = self.catalogue.get(model_id)
            if not info:
                raise KeyError(f"model {model_id} is not in this worker's pack")
            loader = self.loaders.get(model_id)
            if not loader:
                raise KeyError(f"no loader for model {model_id}")
            if self._current is not None:
                self._drop()
            path = self._download(info["repo"], self.cache_dir)
            self.downloads.append(model_id)
            self._current = loader(model_id, path)
            self.current_id = model_id
            self.loads.append(model_id)
            self._last_used = self._now()
            return self._current

    def _drop(self) -> None:
        self._current = None
        self.current_id = None
        free_gpu()

    def unload_if_idle(self) -> bool:
        if self.idle_unload_s <= 0 or not self._lock.acquire(blocking=False):
            return False
        try:
            if self._current is None or self._now() - self._last_used < self.idle_unload_s:
                return False
            self._drop()
            return True
        finally:
            self._lock.release()
