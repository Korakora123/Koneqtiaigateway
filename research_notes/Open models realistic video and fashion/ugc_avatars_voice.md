# Open models for realistic UGC talking videos and voice (state: December 2026)

Research note: arxiv.org, artificialanalysis.ai and bitdoze.com could not be fetched from this session (network allowlist). Claims drawn from those sites come from search-result snippets, not full-page reads. GitHub and Hugging Face pages were fetched directly.

## 1. Talking avatar / audio-driven human video (photo or reference clip → speaking video)

### Takeaway
For realistic UGC talking video with head and body motion, the strongest open-weight options in December 2026 are **LongCat-Video-Avatar 1.6** (Meituan, MIT, Nov 2026, 10+ min videos, single- and multi-person) and **Kandinsky S2V 1.0 Pro** (21B, Oct 2026, full-body motion, wins on lip sync in human side-by-side tests vs HeyGen Avatar IV and Kling Avatar 2). **InfiniteTalk** (Apache-2.0) is now a previous-generation but proven choice, good up to about 1 minute. Wan2.2-S2V (16 fps, needs 80 GB on one GPU) and lighter models (EchoMimicV3, StableAvatar) lag on hands and lip sync. Hand artefacts are still the main tell across all models.

### Cited Findings
**LongCat-Video-Avatar (Meituan, same group as InfiniteTalk/MultiTalk)**
- v1.0 released Dec 16, 2025. It supports audio-text-to-video, audio-text-image-to-video and video continuation, with single- and multi-stream audio (multi-person, using dual-audio merge or concatenation modes). — [GitHub LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)
- v1.5 released May 21, 2026. It replaces Wav2Vec2 with Whisper-Large for lip sync, adds 8-step distilled inference and generalises to stylised domains (anime, animals). — [GitHub LongCat-Video](https://github.com/meituan-longcat/LongCat-Video); [InfiniteTalk README](https://github.com/MeiGen-AI/InfiniteTalk)
- v1.6 released Nov 15, 2026. It adds "more expressive facial, head, and body motion" and more natural lips, claims videos over 10 minutes with less error accumulation, and offers an INT8 weight-only DiT or FP8 option. — [GitHub LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)
- Output is 480P or 720P. It supports multi-GPU context parallelism and recommends FlashAttention 3 on Hopper GPUs. Weights are MIT-licensed. The README gives no fps, VRAM or timing figures. — [GitHub LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)

**Kandinsky S2V 1.0 (Oct 2026)**
- An open family: Lite (2B) and Pro (21B). It takes a reference image plus speech and "extends motion control beyond the face to adaptive full-body animation." — [arXiv 2610.19290 (search snippet)](https://arxiv.org/html/2610.19290v1)
- In human side-by-side evaluation, Pro was compared with LongCat 1.5, HeyGen Avatar IV and Kling Avatar 2. Pro won lip sync in 54–62% of judgments across all three. Judges leaned toward Pro on motion naturalness and hand generation. Pro lost on visual quality to LongCat 1.5 at standard definition. It was not compared with InfiniteTalk or Wan-S2V. — [arXiv 2610.19290 (search snippet)](https://arxiv.org/pdf/2610.19290); [wikidocs write-up](https://wikidocs.net/blog/@daje0601/36539/)

**InfiniteTalk (MeiGen-AI, Aug 19, 2025, Apache-2.0)**
- Audio-driven video-to-video dubbing and image-to-video. It re-syncs lips and also adjusts head, body posture and expression. It claims better lip sync than MultiTalk and fewer hand/body distortions. — [GitHub](https://github.com/MeiGen-AI/InfiniteTalk)
- Claims "unlimited length". The default is 1000 frames (about 40 s, which implies about 25 fps). For image-to-video, quality is good up to about 1 minute, and colour shift grows beyond that. Output is 480P or 720P. — [GitHub](https://github.com/MeiGen-AI/InfiniteTalk)
- Low-VRAM options: `--num_persistent_param_in_dit 0`, an FP8 quantised model and the Wan2GP integration. Fast runs use TeaCache plus the lightx2v (4-step) or FusionX (8-step) LoRAs. FusionX worsens colour shift and identity preservation. — [GitHub](https://github.com/MeiGen-AI/InfiniteTalk)
- Built on the Wan 2.1 I2V backbone. — [InfiniteTalk docs via search](https://docsearch.algolia.com/mcp/docs/repo/meigen-ai/infinitetalk)
- **Status:** superseded within the same lab by LongCat-Video-Avatar 1.5/1.6. — [GitHub](https://github.com/MeiGen-AI/InfiniteTalk)

**MultiTalk** (predecessor of InfiniteTalk)
- One community RTX 4090 run produced 1365 frames at 25 fps (about 55 s) in 12 min, roughly 13 s of compute per 1 s of video. — [Civitai/civarchive test](https://civarchive.com/articles/18873/testing-wan2-s2v-on-rtx4090-render-times-quality-and-multitalk-comparison)
- **Status:** superseded by InfiniteTalk. — [GitHub InfiniteTalk](https://github.com/MeiGen-AI/InfiniteTalk)

**Wan2.2-S2V-14B (Alibaba, Apache-2.0)**
- Takes an image plus audio (speech or singing) and an optional text prompt. It aims at "film-level character animation", supports optional pose-video control, and makes output as long as the audio. — [HF card](https://huggingface.co/Wan-AI/Wan2.2-S2V-14B)
- Output is 480P or 720P. A single GPU "can run on a GPU with at least 80GB VRAM" with offload; otherwise use 8-GPU FSDP. — [HF card](https://huggingface.co/Wan-AI/Wan2.2-S2V-14B)
- A community test says S2V is locked at 16 fps, compared with 25 fps for MultiTalk. — [Civitai/civarchive](https://civarchive.com/articles/18873/testing-wan2-s2v-on-rtx4090-render-times-quality-and-multitalk-comparison)
- The authors report beating Hunyuan-Avatar and OmniHuman (self-reported). The TalkVerse paper says its 5B baseline matches the 14B Wan-S2V at more than 10× lower cost. — [Wan-S2V paper](https://arxiv.org/html/2508.18621v1); [TalkVerse](https://arxiv.org/html/2512.14938v1)

**Lighter and older models (third-party comparisons, mainly the StreamAvatar paper, CVPR 2026)**
- **OmniAvatar** (14B, 480p): stable with fewer distortions but the least motion. It mostly keeps the reference pose. One table lists about 36 min per run. — [StreamAvatar](https://arxiv.org/html/2512.22065v1)
- **StableAvatar** (Wan2.1-1.3B): claims about 50% of the memory and 10× the speed of OmniAvatar, with livelier gestures, but has jitter or artefacts at sliding-window boundaries. — [StableAvatar paper](https://arxiv.org/html/2508.08248v1); [StreamAvatar](https://arxiv.org/html/2512.22065v1)
- **EchoMimicV3** (1.3B): fastest (about 7 min vs 12 min for StableAvatar in one comparison) but "significantly degraded quality and lip-sync" and noticeable hand distortions. — [StreamAvatar](https://arxiv.org/html/2512.22065v1); [EchoMimicV3 paper](https://arxiv.org/html/2507.03905v3)
- **HunyuanVideo-Avatar** (13B, 720p): more dynamic motion but over-relies on the reference frame, which causes artefacts such as a "third hand". — [StreamAvatar / ActAvatar via search](https://arxiv.org/html/2512.19546v1)
- **Hallo3**: worst hand distortion in one comparison table. — [StreamAvatar via search](https://arxiv.org/pdf/2512.22065)
- **Wan-Animate**: a body- and face-motion *transfer* model that drives a character from a reference video, not from audio. — [WanGP listing](https://huggingface.co/spaces/USF00/Text_to_Video_Demo/blame/main/README.md)
- Other 2026 entries seen but not verified: NanoAvatar (on-device), AudioAvatar (CVPR 2026, whole-body 3D, code status unknown), StreamAvatar and InteractiveAvatar (real-time streaming). — [Awesome-Talking-Head-Synthesis](https://github.com/Kedreamix/Awesome-Talking-Head-Synthesis); [AudioAvatar CVPR 2026](https://openaccess.thecvf.com/content/CVPR2026/papers/Lee_AudioAvatar_Personalized_Audio-driven_Whole-body_Talking_Avatars_CVPR_2026_paper.pdf); [InteractiveAvatar](https://arxiv.org/html/2606.22905v1)

### Inferences
- Half-body or full-body with gestures: LongCat-Video-Avatar 1.6, Kandinsky S2V Pro, InfiniteTalk, Wan2.2-S2V, HunyuanVideo-Avatar and StableAvatar all move the body. OmniAvatar barely moves. EchoMimicV3 and Hallo3 have weak hands. Face-only tools (LivePortrait, Sonic, MuseTalk) are better treated as portrait or lip-sync tools than as UGC generators.
- For UGC (selfie-style, one person, 15–90 s), the practical ranking is: (1) LongCat-Video-Avatar 1.6, which has the longest clips, a permissive licence and multi-person support; (2) Kandinsky S2V Pro as an A/B candidate for lip sync and hands; (3) InfiniteTalk as a fallback with the largest ComfyUI/community tooling.
- All the top models are 14B–21B Wan-class DiTs. Plan on an 80 GB GPU (A100 or H100) for 720p at reasonable speed. A 24 GB GPU (4090 or L4-class) works at 480p with FP8/INT8 plus offload and distilled 4–8-step LoRAs, much more slowly. Expect roughly 10–15 s of compute per 1 s of video on a 4090 with acceleration, based on the single MultiTalk data point; this is an estimate.

### Gaps
- Not verified in this session: FantasyTalking, Hallo4, Sonic, LivePortrait, OmniHuman (closed), and EchoMimic V2 details (fps, VRAM, licence). Background knowledge says LivePortrait and Sonic are face/portrait only, but this was not re-checked.
- No independent benchmark covers LongCat 1.6, Kandinsky S2V and InfiniteTalk on the same test set. No official VRAM or seconds-per-second table could be read: the Wan2.2 efficiency table is an image, and the LongCat README has no numbers.
- Kandinsky S2V licence and weight availability were not confirmed on Hugging Face.

## 2. Lip-sync on existing real footage (dubbing)

### Takeaway
**LatentSync 1.6** (512×512, about 18 GB+ VRAM) is the usual open pick for sync accuracy on real footage. **MuseTalk 1.5** (256×256 face region, real-time, 4–8 GB) is the pick for speed. **InfiniteTalk and LongCat-Video-Avatar in video-to-video mode** are a third route: they re-animate head and body as well as lips, which looks more natural but changes more of the original. All of these fail most in complex scenes such as occlusion, side profiles and fast motion.

### Cited Findings
- LatentSync 1.6 is trained at 512×512 and needs about 18 GB+ VRAM; LatentSync 1.5 needs about 8 GB minimum. MuseTalk runs on 4–8 GB at 256×256. — [ForgePC 2026 guide](https://forgepc.co.uk/picks/best-local-ai-lip-sync-tools-2026)
- LatentSync leads on LSE-D and LSE-C (Sync-D and Sync-C) in a third-party paper, and keeps an FVD/LPIPS advantage on one benchmark. — [JOLT3D](https://arxiv.org/pdf/2507.20452); [LatentSync paper](https://arxiv.org/pdf/2412.09262)
- MuseTalk's authors call it "the most balanced", with good metrics and real-time speed (self-reported). — [MuseTalk paper](https://arxiv.org/pdf/2410.10122)
- LatentSync and OmniSync "often fail to achieve accurate lip shapes in complex scenes." — [ComplexSync 2026](https://arxiv.org/pdf/2609.29225)
- New 2026 research on lip sync: VidDub (two-step dubbing), LiveSync (iterative self-training) and ComplexSync (real-time, complex scenes). Code availability is unverified. — [VidDub](https://arxiv.org/pdf/2611.03404); [LiveSync](https://arxiv.org/pdf/2610.23558); [ComplexSync](https://arxiv.org/pdf/2609.29225)
- InfiniteTalk's video-to-video mode re-syncs lips *and* head, posture and expression to new audio. — [GitHub](https://github.com/MeiGen-AI/InfiniteTalk)
- Commercial lip sync (HeyGen) works on the same principle: upload footage plus audio or script, and the mouth is re-synced. Vendors also re-sync licensed creator clips or founder selfies to new scripts and languages. — [HeyGen lip-sync tool](https://www.heygen.com/en-ca/tool/create-ai-lip-sync-videos); [sync.so AI UGC](https://sync.so/blog/ai-ugc)

### Inferences
- Known artefacts, from the papers and the background of the 256-px design: MuseTalk's 256 px mouth crop blurs teeth on 1080p close-ups. LatentSync can jitter between frames and blur teeth. Running a face restorer (CodeFormer or GFPGAN) at low strength on the mouth region afterwards is common practice; this was not verified here.
- For MesgAI-style "business owner's own video in a new language": use real footage, LatentSync 1.6 or InfiniteTalk/LongCat video-to-video, then a restorer. This route looks more real than full generation because the background, lighting and body are genuine.

### Gaps
- No 2026 head-to-head of LatentSync 1.6 vs MuseTalk 1.5 vs LongCat video-to-video with human preference scores was found. Licences differ between sources and should be checked in each repo.

## 3. Voice: most human-sounding open TTS and voice cloning, with language coverage

### Takeaway
**Higgs Audio v3 / Higgs TTS 3 (Boson AI, about June 2026, 4B)** is the top-ranked open-weights model on the Artificial Analysis Speech Arena (about 1031–1042 Elo). It covers **all of Urdu, Arabic, Hindi, Spanish, Portuguese, Turkish and English at under 5% WER**, with 21 emotion tags and zero-shot cloning. Its licence is research/non-commercial unless a commercial licence is bought or the Creator grant applies. Permissive alternatives cover fewer target languages: CosyVoice 3 and Qwen3-TTS have no Urdu, Arabic or Hindi, and IndexTTS 2.5 has ZH/EN/JA/ES only. Chatterbox Multilingual (MIT) covers 23–25 languages but was commercially retired in August 2026.

### Cited Findings
**Higgs Audio v3 TTS 4B** — [HF card](https://huggingface.co/bosonai/higgs-audio-v3-tts-4b)
- 102 languages. The under-5 WER/CER tier (85 languages) includes Arabic, English, Hindi, Portuguese, Spanish, Turkish and Urdu. Pashto and Sindhi are in the 5–10 tier.
- Zero-shot cloning from reference audio, which works across languages. Supplying the reference transcript "materially improves" fidelity.
- 21 emotion tags, 3 style tags (singing, shouting, whispering), 9 sound-effect tags (laugh, cough, sigh…) and prosody tags (speed, pitch, pauses).
- Speed on 1× H100 bf16: RTF 0.147 at concurrency 1 (617 ms latency) and 14.74 requests/s at concurrency 16.
- Highest EmergentTTS overall win-rate (53.65%) among the models listed.
- Licence: Research and Non-Commercial. Production use needs a commercial licence. A "Creator Use Grant" allows monetised content with credit.
- Top open-weights model on the Artificial Analysis arena, with snapshot Elos of 1031, 1042 and 1038 (Nov 2026). — [AA open-weights leaderboard (search snippet)](https://artificialanalysis.ai/text-to-speech/leaderboard/provider-voice/open-weights); [The Open Weights TTS leaderboard](https://theopenweights.com/leaderboards/text-to-speech)
- Served through SGLang-Omni or vLLM. — [LMSYS blog](https://www.lmsys.org/blog/2026-06-04-higgs-audio-v3-tts); [vLLM recipe](https://recipes.vllm.ai/bosonai/higgs-audio-v3-tts-4b)

**VibeVoice (Microsoft, Aug 2025, 1.5B/7B)**
- Around 955–970 Elo on the AA arena, well below Higgs. The card says "research and development purposes only". — [AA leaderboard snippet](https://artificialanalysis.ai/text-to-speech/leaderboard/provider-voice?open-weights=true); [The Open Weights](https://theopenweights.com/leaderboards/text-to-speech)

**IndexTTS-2 / 2.5 (bilibili)**
- Zero-shot cloning with emotion that is separate from timbre: emotion comes from a separate reference audio or from natural language via a Qwen3-1.7B text-to-emotion module. It also has an exact-duration mode, useful for dubbing to fixed video timing. — [IndexTTS2 paper](https://arxiv.org/html/2506.21619v2)
- Version 2.5 extends languages to Chinese, English, Japanese and Spanish. — [IndexTTS 2.5 report](https://arxiv.org/html/2601.03888)
- Not yet rated on AA. Scores 3.91/5 (rank 11) on the separate tts.ai arena. — [The Open Weights](https://theopenweights.com/leaderboards/text-to-speech); [tts.ai arena](https://tts.ai/tts-arena/)

**Fun-CosyVoice 3 (0.5B, Dec 2025, Apache-2.0)**
- Languages: ZH, EN, JA, KO, DE, ES, FR, IT, RU, plus 18+ Chinese dialects. No Urdu, Arabic, Hindi, Portuguese or Turkish.
- Cross-lingual cloning. Instruct control over emotion, speed and volume. About 150 ms streaming latency.
- test-en WER 2.24% (1.68% for the RL variant). Speaker similarity 71.8 on English.
- [GitHub CosyVoice](https://github.com/FunAudioLLM/CosyVoice)

**Qwen3-TTS (Apache-2.0)**
- 3-second voice cloning. 10 languages: ZH, EN, JA, KO, DE, FR, RU, PT, ES, IT. No Arabic, Hindi or Urdu. — [Qwen3-TTS paper](https://arxiv.org/abs/2601.15621); [HF card](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-Base)

**Chatterbox (Resemble AI)**
- Retired commercially in August 2026 but still open source as "retired research". Resemble has since released Chatterbox Nano, Flash and Multilingual V3 (25 languages, PerTh watermark embedded by default in self-hosted output). — [Resemble deprecation changelog](https://www.resemble.ai/changelogs/upgraded-voice-flow-and-deprecation-of-legacy-voices-2026); [Multilingual V3](https://www.resemble.ai/resources/chatterbox-multilingual-v3-tts-with-embedded-watermarking-for-25-languages); [Nano/Flash](https://www.resemble.ai/resources/chatterbox-nano-and-flash-speed-at-the-edge-throughput-at-scale)
- Chatterbox Turbo clones from 5 s of audio. — [The Decoder](https://the-decoder.com/resemble-ai-drops-chatterbox-turbo-an-open-source-text-to-speech-model-that-clones-voices-in-five-seconds/)
- A blog claims a 65.3% preference win over ElevenLabs; this is vendor-derived and weak evidence. — [findskill.ai](https://findskill.ai/blog/best-open-source-tts-2026/)

**Fish-Speech / OpenAudio S1-mini**
- Strong quality, but sources disagree on licence; most say the weights are CC-BY-NC-SA. Coverage is about 13 languages. — [search summary of terryl.in / localaiaudio](https://terryl.in/en/blog/open-source-tts-voice-cloning)

**NVIDIA Magpie TTS Multilingual**
- 12 languages including Arabic and Hindi, under the NVIDIA Open Model License. Cloning not confirmed. — [Awesome TTS list](https://tts.mahimai.ca/open-source-and-open-weight-models/)

### Inferences
- **Most human-sounding plus all target languages:** Higgs TTS 3 is the only open model found that covers Urdu, Arabic, Hindi and Turkish at production WER, with emotion tags and cloning. It also has the strongest arena evidence. Its licence is the blocker for production use (one line, as requested).
- **Per-language routing, if Higgs is not licensed:** English, Spanish and Portuguese → CosyVoice 3, Qwen3-TTS or IndexTTS-2.5 (ES only). Arabic, Hindi, Urdu and Turkish → Chatterbox Multilingual V3 (its 25 languages likely include ar, hi and tr; Urdu unconfirmed). Test with native speakers.
- **For dubbing to fixed video length:** IndexTTS-2's duration control is uniquely useful.
- Kokoro is a small, fast preset-voice TTS with no cloning, so it does not fit the "business owner's voice" need. This is background knowledge, not re-verified.

### Gaps
- Could not open the AA arena page to read the full open-weights ranking and the multilingual (Arabic, Hindi) sub-leaderboards. AA announced multilingual arenas for 9 languages including Hindi and Arabic. — [AA on X](https://x.com/ArtificialAnlys/status/2102490340678856997)
- Not verified this session: F5-TTS, Spark-TTS, Orpheus, Dia, Zonos, MegaTTS3, Kokoro and XTTS-v2 language lists and 2026 status. Minimum reference length for Higgs cloning is not stated.
- Urdu support in Chatterbox Multilingual V3 is unconfirmed.

## 4. VRAM and speed (24 GB vs 80 GB), compute seconds per output second

### Takeaway
Hard numbers are scarce. Wan2.2-S2V officially needs 80 GB on a single GPU. InfiniteTalk and LongCat have FP8/INT8 and offload paths for smaller cards. The only measured community figure is about 13 s of compute per 1 s of video (MultiTalk, RTX 4090, 25 fps). Higgs TTS runs about 7× faster than real time on an H100.

### Cited Findings
- Wan2.2-S2V on a single GPU needs at least 80 GB with offload. The official efficiency table exists but is an image. — [HF card](https://huggingface.co/Wan-AI/Wan2.2-S2V-14B)
- MultiTalk on an RTX 4090: 55 s of 25 fps video in 12 min (about 13 s per second of video). — [civarchive](https://civarchive.com/articles/18873/testing-wan2-s2v-on-rtx4090-render-times-quality-and-multitalk-comparison)
- OmniAvatar takes about 36 min per run, StableAvatar about 12 min and EchoMimicV3 about 7 min in one paper's comparison (clip length not captured). — [StreamAvatar](https://arxiv.org/html/2512.22065v1)
- InfiniteTalk: FP8 and persistent-param offload for low VRAM; 4- or 8-step LoRAs. — [GitHub](https://github.com/MeiGen-AI/InfiniteTalk)
- LongCat-Video-Avatar 1.6: 8-step distilled inference plus INT8 or FP8. — [GitHub](https://github.com/meituan-longcat/LongCat-Video)
- AMD has published a ROCm acceleration write-up for Wan2.2-S2V. — [AMD ROCm blog](https://rocm.blogs.amd.com/artificial-intelligence/audio-driven-videogen/README.html)
- Higgs TTS 3: RTF 0.147 on an H100. — [HF card](https://huggingface.co/bosonai/higgs-audio-v3-tts-4b)
- LatentSync 1.6 needs about 18 GB+; MuseTalk needs 4–8 GB. — [ForgePC](https://forgepc.co.uk/picks/best-local-ai-lip-sync-tools-2026)

### Inferences
- On an 80 GB H100 or A100 with distilled 8-step inference, expect roughly 2–5 s of compute per 1 s of 480p video, and more for 720p. This estimate extrapolates from the 4090 figure and the step reduction from 40 to 8 steps; it is unmeasured.
- On a 24 GB card: run 480p with FP8/INT8 plus offload and expect about 10–20 s per 1 s of video. Higgs (5B bf16, about 10+ GB) and LatentSync 1.6 (18 GB) each fit on a 24 GB card, but should not share it with a 14B video DiT at the same time. A supervisor should load models one after another (on demand, then idle-unload).

### Gaps
- No measured benchmarks of LongCat 1.6, Kandinsky S2V or InfiniteTalk on an H100 or 4090.

## 5. How commercial AI-UGC tools achieve realism and which open models come closest

### Takeaway
Commercial tools get their realism mostly from **real recorded actor footage plus lip-sync** (Arcads-style "AI actors"; HeyGen's footage plus lip-sync) and from **phone-camera UGC aesthetics**, with photo-to-video generation (HeyGen Avatar IV) as the newer path. The closest open equivalents are LongCat-Video-Avatar 1.6 and Kandinsky S2V Pro for photo-to-video. Kandinsky Pro beat HeyGen Avatar IV on lip sync in human tests. For the footage route, LatentSync or InfiniteTalk video-to-video on real or licensed clips is closest.

### Cited Findings
- Arcads offers up to 1,000 "AI actors" and "Avatar Reactions" for hook testing. Arcads and Creatify imitate a customer's phone-camera look, which is why the output reads as UGC. — [HeyGen blog](https://www.heygen.com/en-gb/blog/ai-ugc-video-generator); [aivideosensei](https://aivideosensei.com/guides/best-ai-ugc-avatar-tools)
- HeyGen Avatar IV makes video from a single photo plus a script, handles tilted or profile poses, and costs 20 credits/min vs 3 for Avatar III. — [HeyGen Avatar IV](https://www.heygen.com/en-au/avatars/avatar-iv); [Coda review](https://coda.io/@rohan-mac/heygen-avatar-iv-review)
- Lip-sync vendors re-sync existing creator, founder or AI-actor clips to new scripts or languages. — [sync.so](https://sync.so/blog/ai-ugc)
- Kandinsky S2V Pro won lip sync against HeyGen Avatar IV and Kling Avatar 2 in human side-by-side tests (54–62%). — [arXiv 2610.19290 (snippet)](https://arxiv.org/pdf/2610.19290)
- No source explained the internal architecture of these commercial tools. — [search summary](https://programminginsider.com/ai-ugc-video-generators-for-ads/)

### Inferences
- To avoid the "AI look", copy what commercial tools do. Start from realistic phone-style source frames: handheld framing, natural room lighting and imperfect backgrounds. Keep clips short (5–30 s cuts, as UGC does). Use emotive TTS with breaths and laughs (Higgs tags). Add slight camera shake, grain and phone-like compression in post. Hide model drift with B-roll cuts instead of single long takes.

### Gaps
- No independent human-preference study compares open models with Arcads or Creatify.

## 6. Recommended open pipeline (script → voice → avatar → lip-sync refine → enhancement)

### Takeaway
Script (local LLM) → **voice**: Higgs TTS 3 if licensed, otherwise CosyVoice 3 or Qwen3-TTS (EN/ES/PT) plus Chatterbox Multilingual V3 (AR/HI/TR/UR); IndexTTS-2 when exact duration matters → **avatar video**: LongCat-Video-Avatar 1.6 (A/B with Kandinsky S2V Pro, InfiniteTalk as fallback) from a realistic photo or, better, a short real reference clip → **optional lip-sync refine**: LatentSync 1.6 on the face → **enhancement**: face restore at low strength, upscale (Real-ESRGAN) and frame interpolation (RIFE) when the model output is 16 fps → captions and UGC post-processing.

### Cited Findings
- Each component's capabilities are cited in sections 1–4 above: [LongCat](https://github.com/meituan-longcat/LongCat-Video), [InfiniteTalk](https://github.com/MeiGen-AI/InfiniteTalk), [Wan2.2-S2V](https://huggingface.co/Wan-AI/Wan2.2-S2V-14B), [Higgs TTS 3](https://huggingface.co/bosonai/higgs-audio-v3-tts-4b), [CosyVoice](https://github.com/FunAudioLLM/CosyVoice), [IndexTTS2](https://arxiv.org/html/2506.21619v2), [LatentSync/MuseTalk guide](https://forgepc.co.uk/picks/best-local-ai-lip-sync-tools-2026).
- Wan2.2-S2V outputs 16 fps, so interpolation to 24/30 fps is needed for social platforms. — [civarchive](https://civarchive.com/articles/18873/testing-wan2-s2v-on-rtx4090-render-times-quality-and-multitalk-comparison)
- InfiniteTalk image-to-video shows colour shift beyond about 1 minute, so generate in segments or use LongCat 1.6 for long takes. — [GitHub](https://github.com/MeiGen-AI/InfiniteTalk)

### Inferences
- MesgAI "business owner's voice": clone from 10–30 s of clean owner audio with a transcript (Higgs) or 3–5 s (Qwen3-TTS, Chatterbox). Get explicit consent, and keep the PerTh or other watermark where the model provides it.
- GPU plan: one 80 GB GPU rented on demand runs the steps one after another (TTS about 10 GB → unload → video DiT about 40–70 GB → unload → LatentSync about 18 GB → restorer/upscaler). A 24 GB GPU can run the whole chain at 480p with FP8/INT8, but slowly.

### Gaps
- End-to-end quality and timing of this exact chain has not been measured. Run a pilot (e.g. 20 scripts × 3 languages, blind-rated) before committing.
