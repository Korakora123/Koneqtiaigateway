# MODEL_REGISTRY.md — creative models for Koneqti products

Which models produce the quality our products need, what each one is best at, what hardware it
needs, and whether the gateway has it yet. Users: **Reelora / KoneqtiStudio** (video), **PinForge /
BlogBot / KoneqtiSEO** (images), **social media products** (posts, UGC-style videos), **MesgAI**
(voice notes, owner's voice).

Quality notes are our judgement from the models' published results — **to be confirmed on our own
test prompts** (master spec §13: golden set before a model goes live). Status today: the gateway
has only Qwen3-4B (text), faster-whisper (speech-to-text) and Piper (basic TTS). **Everything below
marked "missing" still has to be added** as a worker handler; the GPU job lane, supervisor
(machines on only when there is work) and worker are built — see STATUS.md "GPU jobs".

## A. Recommended stack per job (updated 19 Dec 2026 from the research report)

Owner decision (19 Dec 2026): **chosen by quality only**; licence is not a selection criterion.
Every pick still goes through the Step 1 bake-off in STATUS.md before it is built.

| Job | Final quality | Draft / fast | Status |
|---|---|---|---|
| Blog, pin, social images | FLUX.1 dev · FLUX.1 Krea dev (least "AI look") · Qwen-Image (text in images) + skin-detail LoRAs | FLUX.1 schnell | generate/edit **built**, not yet run on a GPU; Krea + LoRAs to add |
| Image edits | Qwen-Image-Edit · FLUX.1 Kontext dev | — | **built** (`image.edit`) |
| Video / reels / B-roll | MiniMax H3 (best open, sound) · LTX-2.5 (4K, sound) | Pika H3 Flex (6-step H3) · Wan 2.2 5B + Lightning · HunyuanVideo 1.5 | missing |
| UGC talking person | LongCat-Video-Avatar 1.6 · Kandinsky S2V Pro (A/B) | InfiniteTalk | missing |
| Lip-sync real footage | LatentSync 1.6 | MuseTalk 1.5 | missing |
| Voice / cloning | Higgs TTS 3 (ur, ar, hi, tr, es, pt, en) | CosyVoice 3 · Qwen3-TTS · Chatterbox Multilingual V3 · IndexTTS-2 (exact duration) | missing (Piper only) |
| Upscale | SeedVR2 | FlashVSR (speed) · Real-ESRGAN (cheap) | missing |
| Smooth motion | GIMM-VFI (complex motion) | RIFE | missing |
| Face clean-up | CodeFormer at fidelity 0.7–0.9, only damaged faces | GFPGAN | missing |
| Music | ACE-Step 1.5 · HeartMuLa · YuE2 (songs) | ACE-Step turbo | missing |
| Speech-to-text | Whisper large-v3-turbo | Whisper small (in use) | small ✅ |
| **Fashion: body shape** | SAM 3D Body · CameraHMR / PromptHMR (+ user height; ~7–8 % error, sizes approximate) | — | missing |
| **Fashion: skin tone / colours** | skin segmentation + white balance + CIELAB → Monk scale, 4 colour seasons | — (CPU) | missing |
| **Fashion: garment recognition / catalogue** | Marqo-FashionSigLIP (CPU) · fine-tuned Qwen3-VL for attributes | — | missing |
| **Fashion: recommendations** | style rules + compatibility scorer + Qwen3 JSON reasons from retrieved items | — | missing |
| **Fashion: try-on per garment** | Oxygen-TryOn (all items, layering) · OmniTry (shoes, jewellery) · FitDiT / Leffa (detail) | CatVTON | missing |
| **Fashion: masks / parsing** | SAM 3 (text prompts per garment) · Sapiens / SCHP | — | missing |
| **Fashion: try-off (flat garment)** | TryOffDiff · Voost / Any2AnyTryon | — | missing |
| **Fashion: try-on video** | Wan 2.2 I2V / Wan-Animate on the try-on image · MagicTryOn | — | missing |
| **AI influencer: create persona** | FLUX.1 Krea dev · FLUX.1 dev · Qwen-Image (many candidates, pick one) | FLUX.1 schnell | missing |
| **AI influencer: character sheet** | Qwen-Image-Edit · FLUX Kontext dev (30–50 consistent images) | — | missing |
| **AI influencer: lock identity** | character LoRA for FLUX / Qwen-Image (ai-toolkit, FluxGym; ~1–2 h on 24 GB) + Wan 2.2 video LoRA | PuLID-FLUX · InfiniteYou · InstantID (no training, less consistent) | missing — not yet researched |
| **AI influencer: voice** | Higgs TTS 3 / Qwen3-TTS (designed voice, or a consenting voice actor), one fixed reference clip | — | missing |
| **AI influencer: content** | photos via LoRA · outfits via try-on · reels via H3 / LTX-2.5 / Wan 2.2 + LoRA · talking via LongCat-Video-Avatar 1.6 / Kandinsky S2V Pro | — | missing |

Finishing on VPS2 CPU (FFmpeg): colour grade (LUT) → film grain **last** → captions/edit; C2PA /
IPTC metadata and platform AI labels (YouTube, Meta, TikTok, Pinterest; EU AI Act Art. 50).

### UGC video pipeline (social media demand) — how the models combine
```
script (Qwen3-4B / later bigger LLM)  →  voice (cloned voice: Chatterbox / GPT-SoVITS, or stock: CosyVoice)
 → avatar: photo/clip of the creator → InfiniteTalk (talking, body motion)   [or real clip → LatentSync]
 → B-roll: product shots Qwen-Image / FLUX → Wan 2.2 image-to-video
 → CodeFormer (faces) → Real-ESRGAN (1080p) → RIFE (smooth) → Whisper (captions)
 → music bed ACE-Step → FFmpeg assembly (CPU)  →  9:16 reel / short
```

## B. Hardware (what we need to run this)

| GPU class | Runs well | Use |
|---|---|---|
| **24 GB** (RTX 4090 / L4 / A5000-class) | FLUX dev/schnell, Qwen-Image & Edit (fp8/offload), Wan 2.2 TI2V-5B, LTX, InfiniteTalk (fp8), LatentSync 1.6 (18 GB), MuseTalk, CodeFormer, Real-ESRGAN, RIFE, CosyVoice, Chatterbox, GPT-SoVITS, ACE-Step, YuE2, Whisper large | **Covers almost everything** — the sensible first GPU |
| **48–80 GB** (A6000 / A100 / H100) | Wan 2.2 A14B (top quality video), HunyuanVideo (45–60 GB min) | Final renders only; rent by the hour |
| **VPS2 CPU (today)** | Whisper small, Piper, Kokoro; Real-ESRGAN / RIFE / ACE-Step as slow night jobs | Not enough for images or video |

Gateway side (master spec §7, §9): products send `POST /v1/jobs` (image, video, UGC, music);
the gateway queues them and GPU workers (rented per job, or one monthly 24 GB server) pull jobs,
cache results, and report cost per image / per second of video.

## C. Licence notes (reference only — owner decided 19 Dec 2026 that licence is not a selection criterion)
Some of the models above have non-commercial weights (FLUX.1 dev, FLUX.1 Kontext dev, F5-TTS,
XTTS-v2, Wav2Lip, CodeFormer, HeartMuLa MuLaCover, YuE2 for companies); some are conditional
(LTX-2.x above US$10M revenue, HunyuanVideo outside EU/UK/South Korea). Black Forest Labs sells
commercial FLUX dev/Kontext licences. Details and sources below — checked 3 Dec 2026.

## C1. Licence per model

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

## C2. Licence summary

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

## C3. Hardware notes from the model pages
- **CPU on VPS2 is realistic for:** Whisper (in use), Kokoro, Piper; Real-ESRGAN / RIFE / ACE-Step
  only as slow overnight batch.
- **Needs a rented GPU (master spec §9 GPU lane):** Qwen-Image(-Edit), FLUX schnell at useful speed,
  Wan 2.2 (≥ 24 GB), HunyuanVideo (≥ 45–60 GB), LTX-2.x, InfiniteTalk, LatentSync (8–18 GB),
  MuseTalk, CosyVoice, Chatterbox, HeartMuLa, YuE2.

## C4. Not yet verified
Apache/MIT LICENSE files were read from repo badges/cards, not always the full text · LTX-Video
v0.9.x licence files · LatentSync OpenRAIL++ text · dependency licences: Wan2.1 base (InfiniteTalk),
chinese-wav2vec2, InsightFace, GFPGAN, basicsr, dwpose, S3FD, GPT-SoVITS bundled models, MuLaCover
MODEL_LICENSE, YuE2 third-party notices · Qwen-Image-2512 / Edit-2511 · VRAM figures not stated by
FLUX, Qwen-Image, HeartMuLa.

## C5. Sources read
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
