# GPU worker image — runs on the rented GPU machine, not on VPS2.
# Build once and push to a registry the GPU provider can pull from, or let the provider build it.
FROM pytorch/pytorch:2.9.1-cuda12.8-cudnn9-runtime

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 \
    MODELS_DIR=/models HF_HOME=/models/hf MODEL_IDLE_UNLOAD_S=600

WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app

# /models must be the machine's PERSISTENT volume so weights are downloaded only once.
# Required env: GATEWAY_URL, WORKER_TOKEN, PACK (image|video|video-xl|ugc|audio)
# Optional: MACHINE_ID, HF_TOKEN (gated models: FLUX.1 dev / Kontext dev),
#           SHUTDOWN_CMD (e.g. the provider's "stop this machine" command — runs when idle)
CMD ["python", "-m", "app.agent"]
