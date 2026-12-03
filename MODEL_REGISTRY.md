# MODEL_REGISTRY.md — licence & hardware check for Reelora / KoneqtiStudio models

Checked **3 Dec 2026** from each model's official GitHub repo / Hugging Face card / licence file
(URLs below). This is a licence reading, not legal advice. Licences change: re-check before
shipping (spec rule: "licences re-checked from licence files before shipping"), and set
`licence_ok: true` in the gateway registry only after a person has read the licence.

**Status in the gateway today: none of these are installed** (gateway Stage 0 has Qwen3-4B,
faster-whisper small, Piper). Image / video / 3D are planned for later (owner, Nov 2026); almost all
of these models need a GPU (master spec §8.5–§9 GPU lane).

Legend: ✅ commercial use OK · ⚠️ conditional / check first · ❌ not for commercial use (Reelora is a business)

## 1. Verdict per model

### Images and edits
| Model | Licence | Commercial | Hardware | Notes |
|---|---|---|---|---|
| Qwen-Image | Apache-2.0 | ✅ | GPU (20B params; no official VRAM figure) | Newer Qwen-Image-2512 exists — licence not checked |
| Qwen-Image-Edit | Apache-2.0 | ✅ | GPU (20B) | Newer Qwen-Image-Edit-2511 exists — not checked |
| FLUX.1 [schnell] | Apache-2.0 | ✅ | GPU; CPU possible but minutes per image | Card: "can be used for personal, scientific, and commercial purposes" |
| FLUX.1 [dev] | FLUX.1 [dev] Non-Commercial License v1.1.1 | ❌ | GPU | Commercial use needs a paid licence from Black Forest Labs. Output use is contradictory in the licence (§2(d) vs §4(a)) |
| FLUX.1 Kontext [dev] | same FLUX.1 [dev] Non-Commercial License | ❌ | GPU | Same as FLUX.1 [dev]. Use Qwen-Image-Edit for edits instead |

### Video
| Model | Licence | Commercial | Hardware | Notes |
|---|---|---|---|---|
| Wan 2.2 | Apache-2.0 | ✅ | TI2V-5B: ≥ 24 GB VRAM (RTX 4090); A14B: ~80 GB | "We claim no rights over your generated contents" |
| LTX-Video v0.9.x | per-version open-weights licence files | ⚠️ not verified | GPU | Repo is no longer developed; **LTX-2.5** (Aug 2026) replaces it |
| LTX-2.x / LTX-2.5 | LTX-2.x Community License | ⚠️ free while company revenue < US$10M/yr; above that a paid licence | GPU (no official figure read) | Must keep AI-disclosure / watermark features; export restrictions |
| HunyuanVideo | Tencent Hunyuan Community License | ⚠️ **not licensed in the EU, UK and South Korea**; > 100M monthly users needs Tencent licence | 45–60 GB VRAM min, 80 GB recommended | Outputs may not be used to train other AI models |

### Talking heads and lip-sync
| Model | Licence | Commercial | Hardware | Notes |
|---|---|---|---|---|
| InfiniteTalk | Apache-2.0 (code + weights) | ✅ | GPU (built on Wan2.1-I2V-14B; fp8 option) | Base Wan2.1 and chinese-wav2vec2 licences not yet checked |
| MuseTalk | MIT (code + weights) | ⚠️ | GPU, works on 4 GB VRAM (slow) | Authors: weights trained on HDTF — "communicate with the HDTF owner about commercialization"; dependencies (whisper, VAE, dwpose, S3FD) own licences |
| LatentSync 1.6 | code Apache-2.0, weights OpenRAIL++ | ⚠️ OpenRAIL++ use restrictions not yet read | 18 GB VRAM (1.6), 8 GB (1.5) | Read the OpenRAIL++ text before use |
| Wav2Lip | no licence file; README: personal/research/non-commercial only | ❌ | GPU | Commercial version is the paid sync.so API. Use InfiniteTalk / LatentSync / MuseTalk instead |
| CodeFormer (face restore) | NTU S-Lab License 1.0 | ❌ | GPU | Non-commercial; commercial needs the authors' permission. Look for an alternative (e.g. GFPGAN — licence not yet checked) |

### Voice (text-to-speech / cloning)
| Model | Licence | Commercial | Languages (ur / ar / hi / es / pt / tr) | Hardware | Notes |
|---|---|---|---|---|---|
| Kokoro-82M | Apache-2.0 | ✅ | – / – / ✅ / ✅ / ✅ (Brazilian) / – | tiny (82M), CPU-friendly | Good Piper upgrade for en/hi/es/pt |
| CosyVoice 2 (and CosyVoice 3) | Apache-2.0 | ✅ | – / – / – / ✅ / – / – | GPU examples | zh, en, ja, ko, de, es, fr, it, ru only |
| GPT-SoVITS | MIT (own code + weights) | ⚠️ bundled parts (BigVGAN, G2PW, UVR5, FunASR, RoBERTa) not checked | none of the six (zh, ja, en, ko, yue) | CPU works (slow), GPU fast | |
| Chatterbox (Multilingual) | MIT | ✅ but **retired Aug 2026, no longer maintained** | – / ✅ / ✅ / ✅ / ✅ / ✅ | GPU (Nano = CPU, English only) | Built-in watermark on every output. Planned voice-clone engine: needs a maintained alternative or we maintain it |
| F5-TTS | code MIT, **weights CC BY-NC 4.0** | ❌ (official weights) | base zh/en only | GPU | Already on the spec's "never use commercially" list. Community ar (Apache-2.0) / hi (CC BY 4.0) / es (CC0) checkpoints exist — unverified quality |
| XTTS-v2 | Coqui Public Model License (non-commercial) | ❌ | – / ✅ / ✅ / ✅ / ✅ / ✅ | GPU | Coqui has shut down (site no longer resolves) → no commercial licence can be bought. On the spec's "never use" list |

**Urdu speech:** none of these voices speak Urdu. Today's route stays: Hindi voice + Urdu→Devanagari, or text.

### Speech-to-text
| Model | Licence | Commercial | Notes |
|---|---|---|---|
| Whisper (OpenAI) | MIT (code + weights) | ✅ | 99 languages incl. ur, ar, hi, es, pt, tr. Already in the gateway via faster-whisper (MIT, CPU int8) |

### Upscaling and smooth motion
| Model | Licence | Commercial | Hardware | Notes |
|---|---|---|---|---|
| Real-ESRGAN | BSD-3-Clause | ✅ | GPU fast; CPU possible (slow, tile mode) | `--face_enhance` uses GFPGAN — check its licence separately |
| RIFE (Practical-RIFE) | MIT | ✅ | GPU (CPU slow) | Frame interpolation |

### Music
| Model | Licence | Commercial | Hardware | Notes |
|---|---|---|---|---|
| ACE-Step 1.5 | MIT (code + weights) | ✅ incl. generated music | < 4 GB VRAM (2B turbo); XL ≥ 12–20 GB; CPU supported (slow) | Card: "You can strictly use the generated music for commercial purposes" |
| HeartMuLa (heartlib, oss-3B, HeartCodec) | Apache-2.0 (code + weights since 20 Jan 2026) | ✅ | GPU (~4B params) | Per-model HF cards not each checked |
| HeartMuLa **MuLaCover** (cover songs) | weights CC BY-NC 4.0 + MODEL_LICENSE | ❌ (weights and outputs) | GPU | As you noted — exclude |
| YuE2 (YuE2-3B) | code Apache-2.0, weights CC BY-NC 4.0 + individual-creator permission | ❌ for a company without a licence | 24 GB VRAM | "does not authorize commercial use of the model weights by companies" → Reelora needs a commercial licence from the authors |

## 2. Summary

**Cleared (✅):** Qwen-Image, Qwen-Image-Edit, FLUX.1 schnell, Wan 2.2, InfiniteTalk, Kokoro,
CosyVoice 2/3, Chatterbox (MIT, but unmaintained), Whisper, Real-ESRGAN, RIFE, ACE-Step 1.5,
HeartMuLa (not MuLaCover).

**Conditional (⚠️) — decide before use:** LTX-2.x (fine under US$10M revenue), HunyuanVideo (not in
EU/UK/South Korea), MuseTalk (HDTF data question), LatentSync (read OpenRAIL++), GPT-SoVITS
(bundled parts).

**Do not use commercially (❌):** FLUX.1 dev, FLUX.1 Kontext dev, F5-TTS (official weights), XTTS-v2,
Wav2Lip, CodeFormer, HeartMuLa MuLaCover, YuE2 (company use, unless licensed).

**Replacements:** FLUX dev → FLUX schnell / Qwen-Image · Kontext dev → Qwen-Image-Edit ·
Wav2Lip → InfiniteTalk / LatentSync / MuseTalk · F5-TTS / XTTS-v2 → Kokoro, CosyVoice, Chatterbox ·
YuE2 → ACE-Step 1.5 / HeartMuLa · CodeFormer → to find (GFPGAN to check).

## 3. Hardware reality (VPS2 has no GPU)
- **CPU on VPS2 is realistic for:** Whisper (in use), Kokoro, Piper; Real-ESRGAN / RIFE / ACE-Step
  only as slow overnight batch.
- **Needs a rented GPU (master spec §9 GPU lane):** Qwen-Image(-Edit), FLUX schnell at useful speed,
  Wan 2.2 (≥ 24 GB), HunyuanVideo (≥ 45–60 GB), LTX-2.x, InfiniteTalk, LatentSync (8–18 GB),
  MuseTalk, CosyVoice, Chatterbox, HeartMuLa, YuE2.

## 4. Not yet verified (do before shipping)
Apache/MIT LICENSE files were read from repo badges/cards, not always the full text · LTX-Video
v0.9.x licence files · LatentSync OpenRAIL++ text · dependency licences: Wan2.1 base (InfiniteTalk),
chinese-wav2vec2, InsightFace, GFPGAN, basicsr, dwpose, S3FD, GPT-SoVITS bundled models, MuLaCover
MODEL_LICENSE, YuE2 third-party notices · Qwen-Image-2512 / Edit-2511 · VRAM figures not stated by
FLUX, Qwen-Image, HeartMuLa.

## 5. Sources read
Qwen: huggingface.co/Qwen/Qwen-Image, github.com/QwenLM/Qwen-Image, huggingface.co/Qwen/Qwen-Image-Edit ·
FLUX: huggingface.co/black-forest-labs/FLUX.1-schnell, …/FLUX.1-dev (+ LICENSE.md), …/FLUX.1-Kontext-dev ·
Wan: github.com/Wan-Video/Wan2.2, huggingface.co/Wan-AI/Wan2.2-T2V-A14B ·
LTX: github.com/Lightricks/LTX-Video, huggingface.co/Lightricks/LTX-Video, github.com/Lightricks/LTX-2/blob/main/LICENSE-2_x ·
Hunyuan: github.com/Tencent-Hunyuan/HunyuanVideo (+ LICENSE.txt) ·
InfiniteTalk: github.com/MeiGen-AI/InfiniteTalk (+ LICENSE.txt), huggingface.co/MeiGen-AI/InfiniteTalk ·
MuseTalk: github.com/TMElyralab/MuseTalk, huggingface.co/TMElyralab/MuseTalk ·
LatentSync: github.com/bytedance/LatentSync, huggingface.co/ByteDance/LatentSync-1.6 ·
Wav2Lip: github.com/Rudrabha/Wav2Lip · CodeFormer: github.com/sczhou/CodeFormer (+ LICENSE) ·
Real-ESRGAN: github.com/xinntao/Real-ESRGAN · RIFE: github.com/hzwer/ECCV2022-RIFE, github.com/hzwer/Practical-RIFE ·
Kokoro: huggingface.co/hexgrad/Kokoro-82M, github.com/hexgrad/kokoro ·
CosyVoice: github.com/FunAudioLLM/CosyVoice, huggingface.co/FunAudioLLM/CosyVoice2-0.5B, …/Fun-CosyVoice3-0.5B-2512 ·
GPT-SoVITS: github.com/RVC-Boss/GPT-SoVITS, huggingface.co/lj1995/GPT-SoVITS ·
Chatterbox: github.com/resemble-ai/chatterbox, huggingface.co/ResembleAI/chatterbox ·
F5-TTS: github.com/SWivid/F5-TTS (+ SHARED.md), huggingface.co/SWivid/F5-TTS ·
XTTS-v2: huggingface.co/coqui/XTTS-v2, github.com/coqui-ai/TTS (coqui.ai/cpml unreachable) ·
Whisper: github.com/openai/whisper (+ tokenizer.py), github.com/SYSTRAN/faster-whisper ·
ACE-Step: github.com/ace-step/ACE-Step-1.5, huggingface.co/ACE-Step/Ace-Step1.5 ·
HeartMuLa: github.com/HeartMuLa, github.com/HeartMuLa/heartlib, github.com/HeartMuLa/MuLaCover, huggingface.co/HeartMuLa ·
YuE2: github.com/multimodal-art-projection/YuE (+ MODEL_LICENSE), huggingface.co/m-a-p/YuE2-3B
