# Realism & finishing pipeline for open-model images, reels, B-roll and UGC (as of Dec 2026)

Scope note: research done 2026-12-19. Network limits in this session blocked direct fetches of krea.ai, comfyui-wiki.com and wccftech.com (those hosts would need to be allowed to verify the pages); claims from them below come from search-result snippets only and are flagged. GPU-time figures are sparse in primary sources. Where nothing citable was found, the item is in Gaps, not stated as fact.

## 1. What makes output look AI-generated?

### Takeaway
The recurring tells are: waxy/shiny, too-perfect skin; oversaturated colour and blown highlights; blurry backgrounds; symmetry bias and bland composition; broken hands and garbled text; face and background lit differently; and in video, morphing, flicker, identity or colour drift and motion that breaks physics. Northwestern/Kellogg research gives the most credible taxonomy. Model makers (Krea/BFL) describe the same traits from the training side.

### Cited Findings
- In the Kellogg study, people told real from fake in about 5 of every 6 images. Accuracy rose on complex scenes such as group photos, because the generator has more chances to make mistakes — [Kellogg Insight](https://insight.kellogg.northwestern.edu/article/are-we-any-good-at-spotting-ai-fakes)
- Their taxonomy has five artifact categories (anatomical, stylistic, functional, and others). Stylistic tells: "waxy and shiny skin, oversaturated color, or the face just a little too gorgeous". Hands: merged or extra fingers, impossible poses. Lighting: face lit differently from the background. Text: misspelled words and letters that change shape mid-word — [Kellogg "5 telltale signs"](https://insight.kellogg.northwestern.edu/article/ai-photos-identification); [Kamali et al. 2025, arXiv 2502.11989](https://arxiv.org/html/2502.11989v1)
- The researchers say some images now look indistinguishable from photos, but many diffusion outputs still leave artifacts humans can spot — [Kamali et al.](https://arxiv.org/html/2502.11989v1)
- BFL markets FLUX.1 Krea [dev] as overcoming "the oversaturated 'AI look'". Krea names "overly-blurry backgrounds, waxy skin textures, boring composition" as the typical AI look. It also says public preference datasets bring in "symmetry bias, texture softness, and composition blandness" (per search snippets; the krea.ai page could not be fetched) — [BFL blog](https://bfl.ai/blog/flux-1-krea-dev); [Krea blog](https://www.krea.ai/blog/flux-krea-open-source-release)
- ComfyUI frames the Krea model's aim as "no blown-out highlights, just natural detail" — [ComfyUI docs](https://docs.comfy.org/tutorials/flux/flux1-krea-dev)
- Video tells: objects appear or vanish for no reason; identity, colour or texture shifts between frames; motion is unnatural (e.g. walking into walls). This is the ArtiFix taxonomy, seen in a snippet only — [arXiv 2611.40165](https://arxiv.org/pdf/2611.40165)
- Generated clips can look plausible over a few frames but break physically consistent motion across a whole action (optical-flow trajectory analysis) — [MotionPhys, arXiv 2608.20770](https://arxiv.org/pdf/2608.20770)
- Generated videos still struggle with colour consistency across appearance, motion and geometry — [arXiv 2406.19568](https://www.arxiv.org/pdf/2406.19568)
- The GenVideoLens checklist includes flicker and morphing geometry — [arXiv 2603.18625](https://arxiv.org/pdf/2603.18625)
- Natural videos trace "straighter" paths in neural representation space than generated ones (ReStraV) — [arXiv 2507.00583](https://arxiv.org/html/2507.00583v1)

### Inferences
- The fixes line up with the tells. Use a realism-tuned base model against wax and gloss. Use lower guidance and grain-friendly samplers against over-smoothness. Use grading in place of the model's saturated look. Use a real overlay or edit step for on-screen text. Generate in short shots and cut, rather than one long shot that morphs. Add camera motion that real phones produce.
- Group shots and complex scenes are riskier. For UGC, single-subject framing plays to model strengths.

### Gaps
- I found no credible quantitative study of tells specific to static camera, floaty motion or uncanny lip-sync. These come from practitioner knowledge, not citable sources here.

## 2. Image realism: models, LoRAs, prompting, sampler settings

### Takeaway
FLUX.1 Krea [dev] is the best-documented open model trained specifically against the AI look. Independent testers still call it "soft/washed out" at times. The Qwen-Image and Wan 2.2 realism/skin LoRAs are community work of mixed quality. Grain-friendly samplers plus prompt terms ("film grain", "visible pores") are a cheap first fix.

### Cited Findings
- FLUX.1 Krea [dev] is an open-weights model aimed at photorealism. Krea hand-curated a supervised fine-tune dataset of high-quality images to match its aesthetic. Replicate says it is on par with FLUX1.1 [pro] in human preference tests, but that is a vendor claim — [BFL](https://bfl.ai/blog/flux-1-krea-dev); [Replicate](https://replicate.com/black-forest-labs/flux-krea-dev/readme); [ComfyUI tutorial](https://docs.comfy.org/tutorials/flux/flux1-krea-dev)
- Independent (anecdotal) Hacker News feedback: "less 'ai-like' in some ways and the details were way better, but very soft and bit washed out". Another commenter said the AI hallmarks were only "toned down a little bit" — [HN thread](https://hn.svelte.dev/item/44791923)
- A Qwen skin-realism LoRA exists for Qwen-Image-Edit-2509, not base Qwen-Image. Its training pairs used Photoshop-blurred and smoothed skin as the input, so it learns to put skin detail back — [HF tlennon-ie/qwen-edit-skin](https://huggingface.co/tlennon-ie/qwen-edit-skin)
- A Wan 2.2 T2I high/low-noise LoRA targets skin and hands, with trigger words like "detailed skin" and "skin imperfections". The author says it is meant mainly for single images, not video — [Civitai 1947995](https://civitai.com/models/1947995); [comfy.icu mirror](https://comfy.icu/models/1947995/WAN2-2-T2I-HIGH-LOW-Noise-Polyhedron_all-Perfect-skin-Perfect-hands-Perfect-eyes-m-f)
- A community guide says the `bong_tangent` scheduler keeps high-frequency detail such as pores and film grain. It suggests prompting "film grain" and "visible pores" to offset Euler's smoothing. This is SEO-style content of mixed reliability — [Apatero guide](https://www.apatero.com/blog/qwen-wan-2-2-low-noise-upscale-comfyui-guide-2025)
- A "Qwen-Image 2.1 Restore LoRA" was reported 2026-10-07 for upscaling that preserves identity. Only the headline was seen; the page could not be fetched — [comfyui-wiki news](https://comfyui-wiki.com/en/news/2026-10-07-qwen-image-2-1-restore-lora)
- A public Qwen-Image-2512 ComfyUI workflow exists, which suggests a 2025-12 Qwen-Image revision — [HF workflow](https://huggingface.co/datasets/stablediffusiontutorials/Qwen_Image_Workflows/blob/main/Qwen_Image_2512.json)

### Inferences
- Practical stack for blog and Pinterest images: generate with FLUX.1 Krea dev or a Qwen-Image realism variant, then run a low-denoise detail or skin pass, then grade and grain (section 5). FLUX dev, Krea dev and Kontext dev use the FLUX.1 [dev] non-commercial licence; the user said not to filter on licence, but the report writer should know.
- Many "realism" LoRAs on Civitai over-sharpen or add fake pores. Test them on your own eval set before use.

### Gaps
- I could not verify specific CFG or guidance values that reduce gloss (e.g. FLUX guidance about 2–3 vs default 3.5) from a primary source. SRPO, HiDream realism and newer 2026 realism models were not reached within the tool budget. "Shot on iPhone / UGC" prompt efficacy is unverified.

## 3. Video upscaling, restoration and frame interpolation

### Takeaway
SeedVR2 (ByteDance, one-step diffusion restoration, native in ComfyUI since v0.28.0) is the main open "Topaz-like" option. It runs from 8 GB (GGUF + BlockSwap) up to 24 GB+ (FP16), and has built-in colour correction and noise controls that tone down plastic detail. FlashVSR v1.1 is the speed option: about 17 FPS at 768×1408 on an A100, roughly 24 GB minimum. For interpolation, RIFE is fast and fine for calm footage; GIMM-VFI holds up on complex motion but is several times slower.

### Cited Findings
- SeedVR2 is one-step video restoration that upscales in a single forward pass. It comes in 3B and 7B sizes with FP16, FP8 and INT8 checkpoints, and ComfyUI has supported it natively since v0.28.0 — [arXiv 2506.05301](https://arxiv.org/abs/2506.05301); [ComfyUI docs](https://docs.comfy.org/tutorials/utility/seedvr2); [numz node README](https://github.com/numz/ComfyUI-SeedVR2_VideoUpscaler)
- SeedVR2 VRAM tiers: ≤8 GB uses GGUF Q4_K_M with BlockSwap and VAE tiling; 12–16 GB uses FP8; 24 GB+ uses FP16 with no optimisations. 7B "sharp" variants add detail, and 7B FP8 keeps its last block in FP16 to reduce artifacts — [numz README](https://github.com/numz/ComfyUI-SeedVR2_VideoUpscaler)
- SeedVR2 batch size must be 4n+1 (default 5). Use ≥5 for temporal consistency, or ideally match the shot length (e.g. 21 for a 20-frame shot). Raise BlockSwap or use GGUF before shrinking the batch — [numz README](https://github.com/numz/ComfyUI-SeedVR2_VideoUpscaler)
- SeedVR2 has colour correction modes `lab` (recommended for fidelity) and `wavelet`. `input_noise_scale` 0.1–0.3 fixes artifacts at high resolutions. `latent_noise_scale` 0.05–0.15 "can soften excessive detail". A torch.compile bug that made 7B output "overly plastic or specular" was fixed in v2.5.6. torch.compile gives roughly 20–40% faster DiT — [numz README](https://github.com/numz/ComfyUI-SeedVR2_VideoUpscaler)
- FlashVSR runs at about 17 FPS for 768×1408 on one A100 and is up to 12× faster than prior one-step diffusion VSR. v1.1 (Nov 2025) is recommended, at 4× SR. It needs Block-Sparse Attention, and early ComfyUI ports fall back to dense attention. One model card lists about 24 GB VRAM minimum. CVPR 2026 poster — [arXiv 2510.12747](https://arxiv.org/html/2510.12747v1); [GitHub](https://github.com/OpenImagingLab/FlashVSR); [HF v1.1](https://huggingface.co/Minxw/FlashVSR-v1.1); [CVPR](https://cvpr.thecvf.com/virtual/2026/poster/38690)
- GIMM-VFI models motion as a continuous function of time and beats the prior state of the art on standard VFI benchmarks — [arXiv 2407.08680](https://arxiv.org/html/2407.08680v4)
- A community ComfyUI write-up says GIMM-VFI holds together on motion where RIFE ghosts and smears, but is several times slower. It suggests RIFE or FILM for calm footage (anecdotal) — [comfy.icu GIMM node](https://comfy.icu/node/GIMMVFI_interpolate)
- Cross-paper VFI comparisons are unreliable because test sets and metrics differ — [arXiv 2403.17128](https://arxiv.org/html/2403.17128v1)

### Inferences
- Wan 2.2 renders at 16 fps natively (not verified here). Interpolating to 24, 30 or 60 fps is usually needed for reels. RIFE is the default on cost; switch to GIMM-VFI for fast hand or body motion.
- Real-ESRGAN is cheap but frame-independent and tends to give a painterly, over-sharp look on faces. SeedVR2 is the better final pass when the GPU allows.

### Gaps
- No primary per-second GPU timings for SeedVR2 3B/7B on an L4, A10 or 4090 class card. No STAR timings. No head-to-head SeedVR2 vs FlashVSR quality study. Motion-blur synthesis tools were not researched.

## 4. Face restoration and avoiding over-restoration

### Takeaway
CodeFormer's fidelity weight `w` trades restoration quality (low w: generative, more "beautified") against identity (high w). Over-restoration, meaning a low w applied to faces that were already clean, produces the smooth "too gorgeous" face that Kellogg lists as a tell.

### Cited Findings
- CodeFormer uses a scalar w in [0,1]. Smaller w gives a higher-quality but more generative result; larger w gives higher fidelity to the input. The repo examples use w=0.7 for whole images and 0.5 for aligned faces — [CodeFormer paper](https://arxiv.org/pdf/2206.11253.pdf); [repo docs](https://docsearch.algolia.com/mcp/docs/repo/sczhou/codeformer)
- With w=1, identity is preserved better but visual quality drops — [CodeFormer++ arXiv 2510.04410](https://arxiv.org/html/2510.04410v1)
- Prior face restoration methods "typically yield over-smoothed results with limited texture diversity" — [CodeFormer++](https://arxiv.org/html/2510.04410v1)
- "Face just a little too gorgeous" and "waxy skin" are recognised AI tells — [Kellogg](https://insight.kellogg.northwestern.edu/article/ai-photos-identification)

### Inferences
- Run face restoration only when a face is actually degraded (lip-sync outputs such as Wav2Lip or MuseTalk mouth regions, small background faces). Use w around 0.7–0.9 for identity, blend at partial opacity, then re-add grain so the restored face matches the rest of the frame's noise.

### Gaps
- No citable study on GFPGAN vs CodeFormer vs newer diffusion face restorers in video, or on temporal flicker from per-frame face restoration.

## 5. Finishing: grain, lens, grading, camera, edit, audio

### Takeaway
FFmpeg ships the needed CPU filters (`noise` for grain, `lut3d` for LUT grading, `vignette`; stabilisation and deshake filters exist too). ComfyUI has grain nodes. Finishing is cheap (CPU) and gives large perceived-realism gains, but primary "best practice" sources are thin.

### Cited Findings
- FFmpeg's filter reference documents `noise`, `lut3d` and `vignette`; options are shown with `ffmpeg -h filter=noise` — [FFmpeg filters docs](https://ffmpeg.org/ffmpeg-filters.html)
- Prompting "film grain" and using grain-preserving schedulers is one approach. A post-process grain node (e.g. ComfyUI film grain) is another — [Apatero](https://www.apatero.com/blog/qwen-wan-2-2-low-noise-upscale-comfyui-guide-2025)
- Stitched short clips can be a giveaway in consumer guides, since most generators produce only short segments — [via search snippet, Mashable/Yahoo](https://tech.yahoo.com/ai/articles/spot-ai-generated-video-133921867.html)

### Inferences
- Suggested CPU finishing chain: a mild LUT grade (`lut3d`) that pulls saturation and highlights back from the model's default, then a subtle vignette, then temporal grain (`noise=alls≈6–10:allf=t`), then optional light handheld shake (applied as a crop-and-translate expression). Then edit with real-creator pacing: 1–3 s cuts, jump cuts in UGC, bold word-by-word captions from Whisper timestamps. Mix room tone or ambience under TTS so voices don't sound studio-dry.
- Order matters: add grain last, after upscaling and face restoration, otherwise the upscaler "cleans" it away or turns it into artifacts.

### Gaps
- No primary source found for grain strength values, camera-shake parameters, caption style data, or room-tone practice. The values above are practitioner guidance and need A/B testing against the owner's quality bar.

## 6. Order of operations and GPU/CPU cost

### Takeaway
Order: generate → select/QC → targeted fixes (inpaint hands and text, lip-sync, face restore at moderate w) → upscale/restore (SeedVR2 or FlashVSR; Real-ESRGAN for cheap tier) → interpolate (RIFE, or GIMM-VFI for hard motion) → grade → grain/lens → edit, captions, audio → provenance metadata and platform disclosure. Only generation, restoration and interpolation need GPU; finishing is CPU.

### Cited Findings
- SeedVR2: 8 GB minimum (GGUF + BlockSwap, slower) up to 24 GB+ (FP16, fastest). Larger batches are faster per frame. The VAE can bottleneck at high resolutions — [numz README](https://github.com/numz/ComfyUI-SeedVR2_VideoUpscaler)
- FlashVSR: about 17 FPS at 768×1408 on an A100; about 24 GB VRAM — [arXiv 2510.12747](https://arxiv.org/html/2510.12747v1); [HF card](https://huggingface.co/Minxw/FlashVSR-v1.1)
- GIMM-VFI is several times slower than RIFE (community report) — [comfy.icu](https://comfy.icu/node/GIMMVFI_interpolate)

### Inferences
- For the supervisor and idle-GPU design: batch the GPU stages per job (generate, then restore, then interpolate in one GPU session), then release the GPU and do grading, grain, edit and captions on CPU with FFmpeg.

### Gaps
- No reliable sourced seconds-per-clip for Wan 2.2, SeedVR2 or RIFE on rentable GPUs. These must be benchmarked in `bench/` on the chosen GPU.

## 7. Responsible use: platform labelling, C2PA and legal disclosure

### Takeaway
All four platforms expect realistic AI content to be labelled. YouTube and Meta require creator disclosure for realistic synthetic people, events or audio. TikTok requires creators to label realistic AI content and auto-labels from C2PA Content Credentials. Pinterest auto-labels "AI modified" from IPTC metadata plus classifiers. The EU AI Act Art. 50(4) deepfake-labelling duty for deployers has applied since 2 Aug 2026. Koneqti should keep C2PA/IPTC metadata intact and use each platform's disclosure toggle for realistic UGC, talking avatars and voice clones.

### Cited Findings
- YouTube: disclosure is required when content is meaningfully altered or synthetic and "seems realistic", i.e. a viewer could easily mistake it for a real person, place or event. Minor edits and clearly unrealistic content are exempt. Disclosing doesn't limit reach or monetisation. YouTube may apply a label itself, and people can request removal of AI content that simulates an identifiable individual's face or voice — [YouTube Help](https://support.google.com/youtube/answer/14328491); [YouTube blog](https://blog.youtube/news-and-events/disclosing-ai-generated-content)
- Meta (FB/IG/Threads): a label may be required for photorealistic video or realistic-sounding audio created or altered with AI, e.g. a realistic AI person talking. There may be penalties for not labelling. The label was renamed "AI info" in 2024 — [Meta Help](https://www.meta.com/help/artificial-intelligence/1783222608822690/); [Instagram Help](https://help.instagram.com/761121959519495); [Meta newsroom](https://about.fb.com/news/2024/04/metas-approach-to-labeling-ai-generated-content-and-manipulated-media/)
- Reported Dec 2026, single secondary source, not verified: Instagram is extending required disclosure to photorealistic AI images, and undisclosed realistic AI posts lose recommendation eligibility — [Wccftech](https://wccftech.com/instagram-declares-war-on-undisclosed-ai-generated-content-will-restrict-the-reach-of-posts-and-repeat-offenders/)
- TikTok requires creators to label realistic AIGC, auto-labels content from its own AI effects, and reads C2PA Content Credentials to auto-label AI content made elsewhere (joined C2PA/CAI in May 2024) — [TikTok newsroom](https://newsroom.tiktok.com/partnering-with-our-industry-to-advance-ai-transparency-and-literacy?lang=en); [TikTok transparency](https://www.tiktok.com/transparency/en/supporting-responsible-transparent-ai-generated-content/); [CAI blog](https://contentauthenticity.org/blog/tiktok-joins-content-authenticity-efforts)
- Pinterest has rolled out "AI modified" labels globally since Apr 2025, detected via IPTC metadata and classifiers and sometimes from owner disclosure. For ads, the disclosure appears in "Why am I seeing this ad?" Labels can be appealed — [Pinterest Help](https://help.pinterest.com/en/article/gen-ai-labels); [Pinterest newsroom](https://newsroom.pinterest.com/news/introducing-gen-ai-labels)
- EU AI Act Art. 50 applies from 2 Aug 2026, with a transition to 2 Dec 2026 for generative systems already on the market. The Code of Practice on AI-generated content covers provider marking under Art. 50(2), with at least two layers of machine-readable marking, and deployer labelling under Art. 50(4). The code is voluntary but recognised as a way to show compliance. About 190 signatories by end of July 2026 — [EC Code of Practice](https://digital-strategy.ec.europa.eu/en/policies/code-practice-ai-generated-content); [DLA Piper, Jul 2026](https://www.dlapiper.com/en-us/insights/publications/2026/07/what-the-eus-new-code-of-practice-means)

### Inferences
- If Koneqti runs its own generation stack for EU customers, it may count as a "provider" under Art. 50(2), with machine-readable marking duties. The products' end customers who post deepfake-like UGC are "deployers" under Art. 50(4) and must label. Get legal confirmation.
- The pipeline should write C2PA/IPTC "trainedAlgorithmicMedia" metadata at export and expose a "disclose as AI" flag to each product. Labels can trigger automatically, and Meta says disclosure does not hurt reach (YouTube says the same).

### Gaps
- I could not confirm the final Commission Art. 50 guidelines publication date. Dates for the watermark-detection obligation differ between sources (one says 2 Feb 2027). No verified current (Dec 2026) TikTok policy text beyond the 2024 announcements.
