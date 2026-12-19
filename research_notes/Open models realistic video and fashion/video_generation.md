# Open-weight video generation models for realistic short-form social video (Dec 2026)

> Method note: page fetching was blocked in this session (artificialanalysis.ai and aiwiki.ai fail DNS in the sandbox, so those hosts would have to be allowed in the session's network settings). Every finding below comes from **web-search result snippets and summaries**, not from reading the full pages. Leaderboard numbers change weekly. Check the live Artificial Analysis pages and the official model cards before relying on them. Snippets from SEO/aggregator blogs are marked as low-confidence.

## 1. Which open-weight video models are state of the art in Dec 2026?

### Takeaway
The open-weight frontier changed in **Aug–Oct 2026**. The 33B **MiniMax H3** (Aug 2026) and models built on it (**Pika H3 Flex**, **Hyperflow H3** LoRA) are now the top open-weight models by a wide margin, and they generate native audio. **LTX-2.5** (Lightricks, 22B, audio+video, up to 4K) is the strong second tier. **Wan 2.2** (Jul 2025) is still Alibaba's latest open flagship and remains the ecosystem workhorse, but its quality is clearly superseded. Wan 2.5/2.6/2.7/3.0 are **not** open-weight.

### Cited Findings
**Tier 1: MiniMax H3 family (current open SOTA)**
- MiniMax H3: 33B open-weight multimodal video model. Takes text, image, video and audio as input and outputs video with **native stereo audio**. Clips are 5–15 s at 24 fps. The open model targets **768p**; 2K is a hosted-service output that needs a separate upscale pass in ComfyUI. Weights are on HF as `MiniMaxAI/MiniMax-H3` and `Comfy-Org/MiniMax-H3`. Released early Aug 2026 (sources give Jul 17 WAIC unveil, Jul 31 API, Aug 3 weights) — [fal.ai](https://fal.ai/minimax-h3), [ComfyUI docs](https://docs.comfy.org/tutorials/video/minimax/minimax-h3), [Comfy blog day-0 support](https://blog.comfy.org/p/minimax-h3-day-0-support-in-comfyui), [atoms.dev](https://atoms.dev/blog/minimax-h3-open-weights-multimodal-video-model), [explainx.ai](https://explainx.ai/blog/minimax-h3-open-video-model-hailuo-july-2026)
- Pika H3 Flex (~Oct 29, 2026) is a post-trained MiniMax H3 with six-step, "faster-than-real-time" generation. The open release covers **480p and 768p**; 4K upscaling and audio stem separation stay on Pika's API. Weights are on HF `Pika-Labs/Pika-H3-Flex`. Pika claims it is #1 among open-weight models on DesignArena T2V (self-reported) — [pika.art](https://pika.art/pika-h3-flex), [HF](https://huggingface.co/Pika-Labs/Pika-H3-Flex), [alphasignal](https://alphasignal.ai/news/pika-drops-h3-flex-an-open-video-model-generating-audio-1-8x-faster), [VP Land](https://www.vp-land.com/stories/pika-h3-flex-is-a-new-open-weight-video-model-built-for-fast-iteration-with-output-up-to-4)
- Hyperflow H3 is described by one aggregator as an **8-step LoRA adapter (rank 256)** for MiniMax H3, not an official MiniMax product. I found no primary launch page (low confidence) — [aiwiki.ai (search snippet only)](https://aiwiki.ai/wiki/best_open_weight_video_models)

**Tier 2**
- LTX-2.5 (Lightricks): 22B open-weights audio-video model. Generates synchronized audio at up to **4K / 50 fps**, supports multishot, and ships a raw checkpoint for fine-tuning. Release date reported as Aug 11, 2026 (this conflicts with other metadata) — [fal.ai](https://fal.ai/ltx-2.5), [innfactory.ai](https://innfactory.ai/en/ai-models/lightricks-ltx/), [ComfyUI docs](https://docs.comfy.org/tutorials/video/ltx/ltx-2-5)
- HunyuanVideo 1.5 (Tencent, Nov 2025): 8.3B "lightweight" model with a technical report on arXiv. Very efficient (14 GB with offload) — [GitHub](https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5), [HF](https://huggingface.co/tencent/HunyuanVideo-1.5), [arXiv 2511.18870](https://arxiv.org/pdf/2511.18870)
- SkyReels V3 (Skywork, weights released Jan 29, 2026): multimodal model covering reference-image-to-video, audio-guided generation and video-to-video. Recommended output is 5 s at 720p, 24 fps. Its self-reported visual-quality score of 0.8119 beats Vidu Q2 (0.7877) — [GitHub](https://github.com/SkyworkAI/SkyReels-V3), [arXiv 2601.17323](https://arxiv.org/abs/2601.17323), [HF R2V-14B](https://huggingface.co/Skywork/SkyReels-V3-R2V-14B)
- Kandinsky 5.0 Video Pro (Nov 2025): in the authors' human side-by-side tests it scores higher than Veo 3 on video quality and motion dynamics, while Veo 3 is much better at prompt following — [arXiv 2511.14993](https://arxiv.org/html/2511.14993v1). A "Kandinsky 6.0 Video" (MIT, with sound) appears in one roundup but I could not verify it — [videodubber.ai](https://videodubber.ai/blogs/best-opensource-ai-video-generator-2026/)
- LongCat-Video (Meituan, Oct 2025, 13.6B): T2V, I2V and video continuation. Its authors claim it is comparable to leading open and commercial models. LongCat-Video-Avatar-1.5 (audio-driven) was released May 21, 2026 — [arXiv 2510.22200](https://arxiv.org/html/2510.22200v2)

**Tier 3: Wan 2.2, the ecosystem workhorse with superseded quality**
- Wan 2.2 (Jul 2025): Apache-2.0, native ComfyUI support. A14B is a two-expert MoE; TI2V-5B makes 720p/24 fps on consumer cards — [vdf.ai](https://vdf.ai/blog/best-local-video-generation-models/), [GitHub issue (A14B MoE + Lightning)](https://github.com/utensils/mold/issues/747)
- Wan 2.2 "remains Alibaba's last open video flagship", and Wan 3.0 is closed — [MarkTechPost, Nov 13 2026](https://www.marktechpost.com/2026/11/13/best-ai-video-generation-models-2026/). Wan 2.5 and 2.6 (Dec 16, 2025) were API-only. A check of the Wan-AI HF organization on Aug 20, 2026 found no 2.5/2.6/2.7/3.0 weights — [Atlas Cloud](https://www.atlascloud.ai/blog/tips/is-wan-3.0-open-source), [Digital Applied](https://www.digitalapplied.com/blog/wan-3-0-reality-check-rumor-vs-shipped). One low-quality source claims Wan 3.0 weights shipped in Apr 2026 under Apache, which these sources contradict — [wan27.org](https://wan27.org/blog/latest-wan-model)
- Wan-Animate-2 (character animation) was reportedly released open under Apache 2.0 on Aug 7, 2026 (single aggregator; unverified) — [Atlas Cloud](https://www.atlascloud.ai/blog/tips/is-wan-3.0-open-source)

**Older or superseded models (do not pick for new work)**
- Open-Sora 2.0 (Mar 2025, 11B, 256px/768px, Apache 2.0) — [arXiv 2503.09642](https://arxiv.org/pdf/2503.09642)
- MAGI-1 (Apr 2025, 24B, autoregressive 24-frame chunks). A MAGI-2 Preview (114B total) was reported in Aug 2026 (secondary source) — [aiwiki raw (snippet)](https://aiwiki.ai/wiki/best_open_weight_video_models/raw)
- Step-Video is cited only as an older baseline in the LongCat report — [arXiv 2510.22200](https://arxiv.org/html/2510.22200v2)
- Mochi, CogVideoX and HunyuanVideo (v1, 13B) are 2024-era models, all beaten on VBench by Open-Sora 2.0 and later models — [arXiv 2503.09642](https://arxiv.org/pdf/2503.09642)

### Inferences
- For "doesn't look AI-made", the only open models currently in the same league as closed leaders are the **MiniMax H3 family**. LTX-2.5 is usable for audio-plus-video drafts and high-res B-roll. Wan 2.2, HunyuanVideo 1.5 and SkyReels V3 are mid-tier but very well tooled.
- Watch whether Alibaba open-sources a newer Wan. As of these sources, it has not.

### Gaps
- I could not open the official model cards to confirm parameter counts, licences or dates (fetch was blocked).
- I could not find an official or primary source for Hyperflow H3.

## 2. Quality evidence: leaderboards and the gap to closed models (T2V vs I2V)

### Takeaway
On the official Artificial Analysis (AA) v2.1 open-weights boards (per search snippets), **MiniMax H3 (768p) leads T2V at ~1159–1161 Elo**, ahead of Hyperflow H3 (1156) and Pika H3 Flex (1119). LTX-2.5 Fast is far behind at ~950. For I2V the same H3 family leads both boards (H3 first with audio, Hyperflow H3 first silent). The gap to the overall leader on AA (Meta Muse Video 2, ~1260) is roughly 100 Elo. Some secondary analyses claim the gap is only 4–5 Elo, which conflicts with the AA figures.

### Cited Findings
- AA T2V v2.1, open weights: MiniMax H3 (768p) 1159 ±15, Hyperflow H3 1156, Pika H3 Flex 1119; LTX-2.5 Fast ~950 (CI 932–968) — [AA T2V open-weights](https://artificialanalysis.ai/video/leaderboard/text-to-video/open-weights), [AA T2V](https://artificialanalysis.ai/video/leaderboard/text-to-video) (search summary; page not fetched)
- AA I2V, open weights, **with audio**: MiniMax H3 1133, Hyperflow H3 1119, Pika H3 Flex 1112. **Silent I2V**: Hyperflow H3 1122, MiniMax H3 1110, Pika H3 Flex 1097 — [AA I2V open-weights](https://artificialanalysis.ai/video/leaderboard/image-to-video/open-weights), [AA I2V filter](https://artificialanalysis.ai/video/leaderboard/image-to-video?audio-output=false&amp=&open-weights=true)
- AA overall T2V, Dec 17–19, 2026 snapshots: Muse Video 2 (720p) 1260, PixVerse V7 1209, HappyWan 1197; Kling 4.0 at rank 15 (1143); Gemini Omni Flash 1.2 at rank 13 (1148). Veo and Sora were not in the top rows of these snapshots — [SandBase Dec 2026](https://www.sandbase.ai/blog/december-2026-video-model-leaderboard-2026/), [benchmarklist](https://benchmarklist.com/arenas/artificial_analysis_text_to_video/). Agnes Video 3.0 Preview claimed #1 at 1178 on Dec 9 — [PR Newswire](https://www.prnewswire.com/apac/news-releases/agnes-video-3-0-preview-ranks-1-on-the-artificial-analysis-text-to-video-leaderboard-302964476.html)
- Conflicting gap claims: CFLabs says H3's T2V Elo is 1240, "within 4 Elo of the top"; Multimodal Society says the best-closed-to-best-open gap is 5 Elo; Ngram/another ranking says only two open models (H3 and LTX-2.5 Fast at rank 12) are in the top 15 — [CFLabs](https://cflabs.ai/research/video/where-open-video-models-fall-short/), [Multimodal Society](https://multimodalsociety.com/blog/video-went-open-weight), [Ngram](https://www.ngram.com/blog/state-of-generative-ai-video-models-2026). These use different arenas and snapshots.
- Before H3, the gap was about 250 Elo: Seedance 2.0 at 1222 vs LTX-2.3 at ~961–976 — [CFLabs](https://cflabs.ai/research/video/where-open-video-models-fall-short/)
- Wan 2.2 A14B: 1130 Elo, rank #30 on Codesota's aggregate. Codesota lists Veo 3.1 Audio 1080p at 1381 as the proprietary leader — [Codesota](https://www.codesota.com/arena/open-weight)
- VBench (original 16-dimension suite): Wan2.2-T2V-A14B 85.42 vs HunyuanVideo-13B 85.09 (per a third-party report) — [Motif-Video 2B report, arXiv 2604.16503](https://arxiv.org/pdf/2604.16503). VBench-2.0 measures Human Fidelity, Controllability, Creativity, Physics and Commonsense — [arXiv 2503.21755](https://arxiv.org/html/2503.21755v2). I found no VBench-2.0 numbers for current open models.

### Inferences
- On AA, the best open T2V (~1160) sits around where the closed models ranked 13–15 sit (Kling 4.0 1143, Gemini Omni Flash 1.2 1148). That is a "good commercial tier", not frontier. The "within 4 Elo" claim probably reflects an earlier snapshot (August), before Muse Video 2 and PixVerse V7 arrived.
- For Reelora, I2V matters more than T2V: product shots and brand assets start from a real or generated still. The H3 family also leads I2V.

### Gaps
- I could not read the live AA pages, so exact Elo values and confidence intervals are unverified, and I have no AA rank for HunyuanVideo 1.5, SkyReels V3, Kandinsky 5 or LongCat.
- No VBench-2.0 leaderboard data was found for current models.

## 3. Specs: resolution, length, fps, audio, 9:16, realism

### Takeaway
Native synchronized audio is now available in open models (**MiniMax H3 family, LTX-2.5**). H3 is 768p, 5–15 s, 24 fps. LTX-2.5 goes up to 4K/50 fps with multishot. Wan 2.2, HunyuanVideo 1.5 and SkyReels V3 are 720p, ~5 s, 24 fps and silent, so they need separate TTS/music/foley. Vertical output (e.g. 544×960) has been run on H3. I found no dedicated benchmarks on face/hand realism or text rendering.

### Cited Findings
- MiniMax H3: 5–15 s, 24 fps, native stereo audio, 768p open / 2K hosted — [fal.ai](https://fal.ai/minimax-h3), [Comfy blog](https://blog.comfy.org/p/minimax-h3-day-0-support-in-comfyui)
- H3 FP8 run at **544×960** (portrait), 20 steps, 16.36 GB peak — [HF minimax-h3-fp8](https://huggingface.co/abhishekchohan/minimax-h3-fp8)
- Pika H3 Flex: 480p/768p open, six-step, accepts up to 12 references (per article title) — [artrealmai](https://artrealmai.com/article/pika-h3-flex-open-weights-six-step-video-audio-12-references), [pika.art](https://pika.art/pika-h3-flex)
- LTX-2.5: synchronized audio, up to 4K/50 fps, multiple connected shots — [fal.ai](https://fal.ai/ltx-2.5)
- SkyReels V3: 720p, 24 fps, 5 s recommended; extension to 5–30 s per a third-party guide; also audio-guided (talking) generation — [GitHub](https://github.com/SkyworkAI/SkyReels-V3), [clore.ai docs](https://docs.clore.ai/guides/video-generation/skyreels)
- Wan 2.2 TI2V-5B: 720p at 24 fps — [vdf.ai](https://vdf.ai/blog/best-local-video-generation-models/)
- CFLabs analysis of where open video models still fall short (title implies remaining weaknesses vs closed models) — [CFLabs](https://cflabs.ai/research/video/where-open-video-models-fall-short/)

### Inferences
- 768p (H3) is below typical 1080×1920 delivery, so plan an upscale step (Real-ESRGAN/SeedVR-class) and optionally RIFE frame interpolation for final output.
- For ads with on-screen text, render the text as an overlay in editing; don't rely on the model to render it.

### Gaps
- No quantitative human/face/hand realism or text-rendering comparison across open models was found (VBench-2.0 Human Fidelity scores not located).
- Native 9:16 training support per model was not confirmed from model cards.

## 4. VRAM and speed on 24 / 48 / 80 GB; quantized and distilled variants

### Takeaway
- **24 GB (4090/L4):** Wan 2.2 A14B with GGUF Q6 + Lightning 4-step (~4 min per 720p 81-frame clip), HunyuanVideo 1.5 (14 GB with offload; ~75 s for 480p I2V distilled), H3 FP8 at 544×960 (16 GB peak on a 32 GB card).
- **48 GB:** Wan 14B fp8 at 720p.
- **80 GB (A100/H100):** LTX-2.5 (vendor minimum 32 GB+, A100/H100 recommended), H3 in BF16.
- Very fast H3 inference uses multiple GPUs (8×H100: ~19 s per 768p clip).

### Cited Findings
- Wan 2.2 14B: 24 GB for fp8 at 480p; 48 GB for fp8 720p; 80 GB for 720p without offload. Another source reports a 59.8 GB peak at 720p — [lyceum.technology](https://lyceum.technology/magazine/running-wan-2-2-on-cloud-gpu-vram/), [runpod](https://www.runpod.io/articles/guides/comfyui-wan-2-2)
- Wan 2.2 A14B, RTX 4090, Q6_K GGUF + Lightning LoRA, 1280×720, 81 frames, 4 steps: 18.6 GiB, ~3.8 min. On H100, default steps take ~17.4 min at 720p — [GitHub utensils/mold #747](https://github.com/utensils/mold/issues/747), [lowcostgpu](https://lowcostgpu.com/guides/wan-video-generation-gpu)
- The Lightning 4-step setup is a pair of distilled LoRAs (one per expert) and drops CFG — [GitHub #747](https://github.com/utensils/mold/issues/747), [earngenix](https://www.earngenix.com/workflows/wan-2-2-fast-comfyui)
- HunyuanVideo 1.5: official minimum 14 GB with offloading. The step-distilled 480p I2V model (8–12 steps) cuts time by 75% and runs under 75 s on a 4090. Community reports put 720p distilled at ~60–120 s on a 4090 (unverified). Sparse attention gives a 1.87× speedup for 10 s 720p clips vs FA3 — [GitHub](https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5), [arXiv](https://arxiv.org/pdf/2511.18870), [localaimaster](https://localaimaster.com/blog/hunyuan-video-guide)
- LTX-2.5: vendor minimum 32 GB+, A100 80GB/H100 recommended; 12–24 GB cards are below the minimum (FP8/offload help, but no published floor). A third-party claim of 16 GB is unverified — [ltx.io](https://ltx.io/model/capabilities/ai-video-generator), [ltx.io hardware guide](https://ltx.io/blog/hardware-for-ai-video-models), [pexo.ai](https://pexo.ai/blog/what-is-ltx-2-5-7878)
- MiniMax H3: no official VRAM minimum. 4×H100 BF16 (TP2+Ulysses2) peaks at 66 GB per GPU with 13.25 s pipeline latency. 8×H100 FP8 with SGLang takes 8.02 s at 480p and 19.04 s at 768p. Another report gives 200 s at 1344×768 on 4×H100 BF16 with 50 steps — timings are not comparable across these setups — [spheron](https://www.spheron.network/blog/deploy-minimax-h3-gpu-cloud/), [GitHub whn09/minimax_h3_h100](https://github.com/whn09/minimax_h3_h100), [awesome-minimax-H3 perf guide](https://github.com/wildminder/awesome-minimax-H3/blob/main/guides/minimax-h3-performance.md), [nuvalab](https://nuvalab.ai/blog/run-minimax-h3-locally-gpu-vram-requirements/)
- H3 on a 12 GB GPU at 480p has been reported in a lab run (community) — [localrigcheck](https://localrigcheck.com/minimax-h3/)
- SkyReels V3: under 24 GB with low-VRAM mode (third-party) — [clore.ai](https://docs.clore.ai/guides/video-generation/skyreels)

### Inferences
- The cheapest high-quality final tier is probably **1× H100 80GB running H3 (FP8)** for 768p clips; single-GPU latency is unknown (likely minutes). Pika H3 Flex (6 steps) or the Hyperflow H3 LoRA (8 steps) should cut that sharply.
- A good draft tier is an L4/4090 running Wan 2.2 + Lightning or HunyuanVideo 1.5 distilled.

### Gaps
- No single-H100 FP8 seconds-per-clip benchmark for H3 at 9:16. No LTX-2.5 seconds-per-clip figures found.

## 5. Ecosystems (ComfyUI, LoRAs, control, first/last frame, V2V, character consistency)

### Takeaway
**Wan 2.2** has by far the richest ecosystem: native ComfyUI support, GGUF/fp8 builds, Lightning LoRAs, many community LoRAs and control tools, plus Wan-Animate. **MiniMax H3** had day-0 ComfyUI support, community FP8 builds and guides, and accepts multimodal references (image/video/audio). **LTX-2.5** has official ComfyUI video, audio and multishot workflows plus a raw checkpoint for fine-tuning. **SkyReels V3** offers reference-to-video (character consistency), V2V and audio-guided modes.

### Cited Findings
- Wan 2.2: native ComfyUI support, GGUF/fp8, Lightning 4-step tier; Invoke also supports it — [vdf.ai](https://vdf.ai/blog/best-local-video-generation-models/), [invoke.ai](https://invoke.ai/users-guide/video-generation/wan-22/), [runpod](https://www.runpod.io/articles/guides/comfyui-wan-2-2)
- MiniMax H3: day-0 ComfyUI support; unified text/image/video/audio input; Civitai usage guide; community awesome-list — [Comfy blog](https://blog.comfy.org/p/minimax-h3-day-0-support-in-comfyui), [civitai](https://civitai.com/articles/40487/darksidewalkers-minimax-h3-usage-guide-open-weights-native-audio), [awesome-minimax-H3](https://github.com/wildminder/awesome-minimax-H3/blob/main/guides/minimax-h3-performance.md)
- LTX-2.5: ComfyUI video, audio and multishot workflows; raw checkpoint for fine-tuning — [ComfyUI docs](https://docs.comfy.org/tutorials/video/ltx/ltx-2-5), [fal.ai](https://fal.ai/ltx-2.5)
- SkyReels V3: reference-image-to-video (R2V-14B), audio-guided and video-to-video — [GitHub](https://github.com/SkyworkAI/SkyReels-V3), [HF](https://huggingface.co/Skywork/SkyReels-V3-R2V-14B)
- HunyuanVideo 1.5 has a ComfyUI setup guide — [techiehub](https://techiehub.blog/hunyuanvideo-1-5-local-setup/)

### Inferences
- The H3 LoRA ecosystem is young (Aug 2026). Fine-tuning brand or character LoRAs is most mature on Wan 2.2 and also supported on LTX-2.5 (raw checkpoint).

### Gaps
- I did not confirm camera-control or first/last-frame support for H3 or LTX-2.5 from primary docs.

## 6. Recommended draft vs final choices (for Reelora, rented GPUs)

### Takeaway
Use cheap, fast drafts on 24 GB GPUs and spin up an H100 only for approved finals, which fits the user's "idle and load on demand" supervisor model.

### Cited Findings
- (Synthesis of the findings in sections 1–5 above; no new sources.)

### Inferences
| Use case | Draft (L4/4090, 24 GB) | Final (H100 80GB, on demand) | Post |
|---|---|---|---|
| Product B-roll (I2V from product photo) | Wan 2.2 A14B I2V + Lightning 4-step (GGUF Q6), or HunyuanVideo 1.5 distilled | MiniMax H3 I2V (or Hyperflow H3 8-step / Pika H3 Flex 6-step for speed); LTX-2.5 when 4K/50 fps detail matters | Upscale to 1080×1920, RIFE |
| People / lifestyle / UGC look | HunyuanVideo 1.5 or Wan 2.2 (silent), SkyReels V3 R2V for a consistent character | MiniMax H3 (best open human-preference scores, native audio); Pika H3 Flex for fast iteration | Upscale; for lip-synced talking heads use dedicated tools (InfiniteTalk/LatentSync, covered by other researchers) |
| Cinematic ads with sound | LTX-2.5 Fast (audio+video, multishot) — needs 32 GB+, so use a 48 GB card | MiniMax H3 with native stereo audio; LTX-2.5 full for 4K | Text and logos as editor overlays |
- Licence one-liners: Wan 2.2 Apache-2.0; HunyuanVideo 1.5 Tencent Hunyuan Community Licence (reportedly excludes EU/UK/South Korea); LTX-2.5 LTX-2.x Community Licence (free under $10M revenue, per a third-party source); MiniMax H3 and Pika H3 Flex use the MiniMax H3 Community Licence. Sources conflict on whether it geo-excludes the US/EU/UK/South Korea or requires a commercial licence for outputs — **verify before production**; SkyReels V3 Skywork Community Licence — [explainx](https://explainx.ai/blog/minimax-h3-open-video-model-hailuo-july-2026), [ComfyUI docs](https://docs.comfy.org/tutorials/video/minimax/minimax-h3), [creativeaishow](https://creativeaishow.com/ltx-2-5-the-free-open-weights-ai-video-model-with-native-audio-and-the-real-vram-bill/), [HunyuanVideo-1.5 GitHub](https://github.com/Tencent-Hunyuan/HunyuanVideo-1.5)
- The H3 licence question matters for operations: if the US/EU exclusion is real, renting GPUs in an excluded region for local deployment may not be allowed. LTX-2.5 and Wan 2.2 are the safe fallbacks.

### Gaps
- No measured cost-per-clip for H3 or LTX-2.5 on a single rented H100. A one-hour benchmark on a rented H100 (H3 FP8, Pika H3 Flex, LTX-2.5 at 544×960 / 5 s) is recommended before committing.
