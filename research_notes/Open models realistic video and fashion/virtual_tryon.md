# Open-weight virtual try-on (VTON) and supporting vision models: state as of December 2026

> Research method note: in this session, direct page fetches were blocked (arxiv.org and github.io would not resolve). Every finding below comes from web-search result snippets and summaries of the linked primary pages (arXiv, Hugging Face, GitHub, CVF, Meta, Google). Benchmark numbers are copied from those snippets. Check them against the papers' tables before quoting them externally. Licences get one line each, as the brief asked; the focus is quality.

## 1. Image try-on SOTA (Dec 2026): which models, metrics, garment coverage, in-the-wild vs studio

### Takeaway
No single leaderboard exists, and papers use different resolutions and paired/unpaired protocols. The field has moved from SD-UNet try-on models (IDM-VTON, OOTDiffusion, StableVITON, CatVTON; 2024) to DiT/FLUX-based, often mask-free, multi-reference models (Leffa, FitDiT, Any2AnyTryon, OmniTry, Voost, JCo-MVTON, TAMF-VTON; 2025–2026). The two strongest open-weight candidates for an "any item, full outfit, in-the-wild selfie" product are **Oxygen-TryOn (JD, July 2026)**, which reports SOTA on single- and multi-item try-on and leads on multi-item, and **OmniTry (FLUX.1-Fill LoRA)**, which is mask-free and covers any wearable including shoes, jewellery and accessories. **FitDiT and Leffa** remain the best-documented choices for high-detail single-garment work at 1024×768.

### Cited findings

**Benchmark numbers (not directly comparable across papers)**
- Head-to-head numbers on VITON-HD from DS-VTON:
  - Unpaired: IDM-VTON FID 9.10 / KID 1.06; FitDiT FID 9.33 / KID 0.89.
  - Paired: IDM-VTON 5.84 / 0.77; CatVTON 5.70 / 0.50; Leffa 5.76 / 0.55; FitDiT 7.27 / 0.73.
  - So in DS-VTON's paired test, FitDiT is weakest on FID even though it is known for detail. — [DS-VTON arXiv 2506.00908](https://arxiv.org/html/2506.00908.pdf)
- Leffa's own paper (self-reported) gives Leffa paired FID 4.54 / KID 0.05 against IDM-VTON 5.76 / 0.73 on VITON-HD. — [Leffa arXiv 2412.08486](https://arxiv.org/pdf/2412.08486)
- An independent IEEE e-commerce evaluation concludes that Leffa and FitDiT give the best visual fidelity (FID), and that CatVTON leads on throughput and cost. — [IEEE 11439171](https://ieeexplore.ieee.org/abstract/document/11439171/)
- TAMF-VTON (mask-free, July 2026) reports the best scores on most paired and unpaired metrics among its baselines. In its ablation, adaptive masks cut unpaired FID from 6.812 to 6.268 on VITON-HD and from 3.967 to 3.321 on DressCode. — [TAMF-VTON arXiv 2607.14807](https://arxiv.org/pdf/2607.14807)
- JCo-MVTON, a mask-free multi-modal DiT, reports its largest gains in the unpaired setting (FID/KID on VITON-HD). — [JCo-MVTON arXiv 2508.17614](https://arxiv.org/pdf/2508.17614)
- ReliMV-TON (multi-view try-on) stays competitive on single-view VITON-HD/DressCode and reports the best unpaired KID and LPIPS on DressCode. — [arXiv 2612.23853](https://arxiv.org/pdf/2612.23853)
- VITON-HD has 13,679 image pairs at 1024×768. Unpaired FID is the usual headline metric; paired FID/SSIM/LPIPS measure reconstruction. — [DS-VTON](https://arxiv.org/html/2506.00908.pdf); [ITA-MDT arXiv 2503.20418](https://arxiv.org/pdf/2503.20418)

**Newest open-weight models (2025–2026)**
- **Oxygen-TryOn (JD Retail, July 2026)**
  - Describes itself as a "unified, open-source foundation model for any-item virtual try-on".
  - Reframes try-on as multi-reference, understanding-driven generation instead of mask-based inpainting, trained in three stages.
  - Covers garments, outerwear, accessories, shoes and bags, and handles layering and occlusion for full outfits.
  - Claims SOTA consistency and realism on single-item and leads on multi-item try-on, compared against Nano Banana Pro, GPT-Image-2, Seedream5 Lite and FLUX.2.
  - Third-party summary of its TStars-bench scores: single-item overall 9.36 vs GPT-Image-2 8.34; multi-item 8.41 vs Seedream5 Lite 8.19. Self-reported.
  - Sources: [HF paper page](https://huggingface.co/papers/2607.21694); [GitHub OxygenVision/Oxygen-TryOn](https://github.com/oxygenVision/Oxygen-TryOn); [HF weights](https://huggingface.co/LYAWWH/Oxygen-TryOn); [aiweekly summary](https://aiweekly.co/alerts/oxygen-tryon-claims-sota-virtual-try-on-over-gpt-image-2-flux2)
- **OmniTry (NeurIPS 2025, Kunbyte)**
  - Mask-free try-on of "any wearable": clothes, shoes, jewellery, accessories.
  - Two training stages: unpaired in-the-wild portraits teach mask-free placement, then paired data teaches appearance consistency. Ships OmniTry-Bench (360 pairs, 12 object types).
  - Sources: [arXiv 2508.13632](https://arxiv.org/html/2508.13632v1); [NeurIPS poster](https://neurips.cc/virtual/2025/poster/116675)
  - The weights are a LoRA (`omnitry_v1_unified.safetensors`) on **FLUX.1-Fill-dev**, run in bf16 on cuda:0. — [Kunbyte/OmniTry HF Space app.py](https://huggingface.co/spaces/Kunbyte/OmniTry/blob/main/app.py)
- **Voost (NXN Labs, SIGGRAPH Asia 2025)**: a unified DiT for both try-on and try-off. Repo is public, with a demo on HF Spaces. — [github.com/nxnai/voost](https://github.com/nxnai/voost); [arXiv 2508.04825](https://arxiv.org/html/2508.04825v2)
- **Any2AnyTryon (ICCV 2025)**: adaptive position embeddings; one model covers try-on, try-off and model-free garment generation. The project page links code, demo and models. — [project page](https://logn-2024.github.io/Any2anyTryon); [ICCV](https://openaccess.thecvf.com/content/ICCV2025/html/Guo_Any2AnyTryon_Leveraging_Adaptive_Position_Embeddings_for_Versatile_Virtual_Clothing_Tasks_ICCV_2025_paper.html)
- **FitDiT** (successor to FluxFit, which is no longer maintained): DiT focused on authentic garment detail. — [HF BoyuanJiang/FitDiT](https://huggingface.co/BoyuanJiang/FitDiT); [FluxFit repo](https://github.com/BoyuanJiang/FluxFit)
- **Leffa**: "learning flow fields in attention", a unified try-on plus pose-transfer framework with VITON-HD and DressCode checkpoints. — [HF franciszzj/Leffa](https://huggingface.co/franciszzj/Leffa/raw/main/README.md)

**Papers with no confirmed open weights**
- Tstars-Tryon 1.0 claims to beat top open and proprietary models on multi-garment try-on; weight release not confirmed. — [arXiv 2604.19748](https://arxiv.org/pdf/2604.19748)
- OmniDiT (Omni-TryOn dataset, 380k triples): no code or weights found. — [HF papers 2603.19643](https://huggingface.co/papers/2603.19643)

**General editing models used for try-on**
- **FLUX Kontext [dev] try-on LoRAs** exist from the community:
  - [ovi054/virtual-tryon-kontext-lora](https://friendli.ai/models/ovi054/virtual-tryon-kontext-lora)
  - [sean96t/Flux-Kontext-TryOn](https://huggingface.co/sean96t/Flux-Kontext-TryOn): runs on one RTX 4090 at 1184×864.
  - [Alissonerdx/TryAnything](https://huggingface.co/Alissonerdx/TryAnything/blob/main/README.md): works best with garment images that have no person in them.
  - fal released a try-on LoRA for **FLUX.2 Klein 9B Edit**: [fal/flux-klein-9b-virtual-tryon-lora](https://huggingface.co/fal/flux-klein-9b-virtual-tryon-lora).
- **Qwen-Image-Edit-2509**
  - Its model card says it supports multi-image input (best with 1–3 images), including "person + product", and preserves facial identity. It does not claim garment fidelity. — [HF Qwen-Image-Edit-2509](https://huggingface.co/Qwen/Qwen-Image-Edit-2509)
  - Garments2Look (CVPR 2026) found that general editing models (QIE-2509, Nano Banana) handle variable-length outfit lists better than dedicated try-on models. They work best when the outfit is given as **one composed reference image** rather than separate garments. Layer control degrades as the item count rises, and "item fusion" (garments merging) is a failure mode. — [Garments2Look arXiv 2603.14153](https://arxiv.org/pdf/2603.14153); [CVPR paper](https://openaccess.thecvf.com/content/CVPR2026/papers/Hu_Garments2Look_A_Multi-Reference_Dataset_for_High-Fidelity_Outfit-Level_Virtual_Try-On_with_CVPR_2026_paper.pdf)
  - I found no dedicated open Qwen-Image-Edit try-on LoRA; one would have to be trained, e.g. with the FlyMy.AI trainer. — [flymyai lora trainer mirror](https://gitee.com/mirrors_spullara/flymyai-lora-trainer)

**Outfit-level try-on is still unsolved**
- Garments2Look (3–12 reference items per look) reports that current methods struggle to try on complete outfits seamlessly and to infer correct layering and styling. — [arXiv 2603.14153](https://arxiv.org/pdf/2603.14153)

**Superseded or legacy models**
- OOTDiffusion, StableVITON, IDM-VTON and CatVTON (2024, SD-based) are now mostly used as baselines in 2025–2026 papers. — [TAMF-VTON](https://arxiv.org/pdf/2607.14807); [DS-VTON](https://arxiv.org/html/2506.00908.pdf)
- The FluxFit author says FluxFit is superseded by FitDiT. — [FluxFit](https://github.com/BoyuanJiang/FluxFit)

**Licences (one line each)**
- CatVTON and IDM-VTON: CC BY-NC-SA 4.0. — [CatVTON arXiv](https://arxiv.org/html/2407.15886v2); [IDM-VTON](https://github.com/yisol/IDM-VTON)
- FitDiT: listed as CC BY-NC-SA 4.0 / non-commercial. — [FitDiT space](https://huggingface.co/spaces/tejani/FitTon/blob/main/gradio_sd3.py)
- Leffa: MIT on its HF card. — [HF Leffa](https://huggingface.co/franciszzj/Leffa/raw/main/README.md)
- OmniTry: inherits the FLUX.1-Fill-dev licence. — [FLUX.1 Fill dev](https://huggingface.co/weights/flux-fill-dev/tree/main)

### Inferences
- For quality on in-the-wild user photos, the frontier is DiT/FLUX-class, mask-free, multi-reference models (Oxygen-TryOn, OmniTry, Voost). The 2024 UNet models trained mainly on studio VITON-HD/DressCode are a step behind.
- Oxygen-TryOn is the most directly relevant model for "full outfit plus shoes plus bags with layering". It needs a hands-on bake-off, because every result so far is self-reported.
- A practical stack: Oxygen-TryOn or OmniTry for any-item and mask-free work, FitDiT or Leffa for maximum garment-texture fidelity on a single upper/lower/dress, and Qwen-Image-Edit-2509 / FLUX Kontext as a general fallback and for outfit-as-one-image.

### Gaps
- I could not get Oxygen-TryOn's base model, resolution or VRAM (arXiv fetch blocked).
- No single study compares FID/KID/SSIM/LPIPS for all candidates under one protocol, and none compares them by human preference.
- Weight availability is unconfirmed for Tstars-Tryon, OmniDiT, TAMF-VTON and JCo-MVTON.
- Any2AnyTryon's numbers and licence were not retrieved (the Gitee mirror lists the licence as unspecified).

## 2. Garment-level editing: one part at a time, length changes, shoes and accessories, keeping identity

### Takeaway
Mask-based models edit exactly the masked region, which helps preservation, but they fail when the new garment is a different length or shape from the old one: leftover fabric shows through, skin fills the hidden region, or the length is wrong. Mask-free models (OmniTry, Oxygen-TryOn, JCo-MVTON, TAMF-VTON) avoid this but can drift on unedited areas. The robust approach is a per-part mask built from the *union* of the old garment and the new garment's expected region (hem-aware), plus pasting back face, hands, tattoos and background after generation.

### Cited findings
- If a mask does not fully cover the original garment, the model uses the exposed parts as inpainting cues and the old garment continues. Residual shadows can also distort the target garment even with a correct mask. — [Voost arXiv 2508.04825](https://arxiv.org/pdf/2508.04825)
- LiveMirror (Nov 2026): with a long mask, the base model treated the hidden region as a dress and filled the lower part with skin, and trousers failed to appear. A **hem-aware mask** fixed this, but the first keyframe after a garment change still needs the full mask. — [LiveMirror arXiv 2611.30461](https://arxiv.org/pdf/2611.30461)
- Segmentation-driven pipelines break when the target sleeve length differs from the original, e.g. arm labels for long sleeves. — [Brunel paper](https://bura.brunel.ac.uk/bitstream/2438/29613/1/FullText.pdf)
- Most methods render the garment at the size of the reference person's current clothes, so size and fit are not controllable. Newer work estimates the mask from physical garment size, and FitVTON adds body-garment size control, which made its FID slightly worse. — [Size-Variable VTON arXiv 2412.06201](https://arxiv.org/html/2412.06201v1); [FitVTON arXiv 2606.12012](https://arxiv.org/html/2606.12012v1); [FIT dataset arXiv 2604.08526](https://arxiv.org/pdf/2604.08526)
- Mask-free approaches: OmniTry repurposes an inpainting model with a zero mask so it learns placement itself. — [Liner review](https://liner.com/review/omnitry-virtual-tryon-anything-without-masks); [arXiv 2508.13632](https://arxiv.org/html/2508.13632v1). CURVTON-205K offers a mask-free synthetic dataset stratified by difficulty. — [arXiv 2611.24042](https://arxiv.org/pdf/2611.24042)
- Shoes, jewellery, bags and accessories are covered by OmniTry (12 wearable types) and Oxygen-TryOn (shoes, bags, accessories). — [OmniTry](https://arxiv.org/html/2508.13632v1); [Oxygen-TryOn](https://huggingface.co/papers/2607.21694)
- Precise garment masks keep identity details visible. Sapiens' 28-class body-part segmentation is used to refine garment masks (binarize, dilate slightly, threshold). — [MuGa-VTON arXiv 2508.08488](https://arxiv.org/pdf/2508.08488)
- Informal evidence (weak; two tries per garment): one tester said a flat-lay reference fixed clutter but not length drift. — [Hashnode comment](https://hashnode.com/posts/i-ran-8-ai-virtual-try-on-tests-here-is-which-photos-failed/6afd412f667544029ec3fcf7/comment/6afef3259cfecfa6e93ca288.md)

### Inferences
- **Skirt↔pants and long↔short changes**: build the mask as (old garment region) ∪ (category template for the new garment, e.g. full legs for trousers, down to the hem for midi skirts), or use a mask-free model for that one step.
- **Unedited regions**: after each step, alpha-composite the original pixels back onto everything outside the dilated edit mask (face, hands, tattoos, background) so they stay exactly unchanged over many layered edits.

### Gaps
- I found no benchmark that measures skin-tone, tattoo or hand preservation across models.
- I found no direct cross-method comparison of skirt↔pants length changes.

## 3. Video try-on: CatV2TON, ViViD, MagicTryOn, Wan-based and newer

### Takeaway
The best open-weight video try-on is **MagicTryOn**, built on Wan2.1-I2V-14B with weights on Hugging Face (non-commercial). The others: CatV2TON, a single DiT for image and video; ViViD, an older baseline; and 2025–2026 research (DreamVVT, Virtual Fitting Room, iTryOn, TripVVT, Vanast), mostly without confirmed weights. For longer or higher-quality clips, the field is converging on **keyframe-first**: try on a few frames with the image model, then animate with a video model (Wan-class) under pose guidance.

### Cited findings
- **MagicTryOn**
  - Garment-preserving video try-on on a Wan2.1 DiT, using **Wan2.1-I2V-14B** as the base. Weights at `LuckyLiGY/MagicTryOn` (14B V1). The roadmap lists 1.3B and "Turbo" variants plus V2 weights; their release is unconfirmed.
  - Single-GPU inference script. Licence: non-commercial.
  - Sources: [arXiv 2505.21325](https://arxiv.org/html/2505.21325v3); [HF weights](https://huggingface.co/LuckyLiGY/MagicTryOn/tree/main); [repo mirror](https://gh.r-mj.com/vivoCameraResearch/Magic-TryOn); [sourcepulse](https://www.sourcepulse.org/projects/11061426)
- **CatV2TON**: one diffusion transformer for image and video try-on, using temporal concatenation of garment and person, trained on mixed image and video data. — [arXiv 2501.11325](https://arxiv.org/html/2501.11325v1)
- **Lightweight Wan + LoRA** (one-time garment injection): compared against ViViD, CatV2TON and MagicTryOn, which all use dual-branch designs. — [arXiv 2510.07654](https://arxiv.org/html/2510.07654v1)
- **DreamVVT**: two stages. A multi-frame DiT first makes keyframe try-on images, then a pretrained video model with LoRA generates the video from keyframes, pose and motion text. The authors claim this enables long, temporally consistent videos. Evaluated on ViViD and Wild-TryOn. No confirmed weight release. — [arXiv 2508.02807](https://arxiv.org/html/2508.02807v1)
- **Keyframe-driven detail injection** for video try-on — [arXiv 2512.20340](https://arxiv.org/html/2512.20340v1)
- **"Virtual Fitting Room"** generates arbitrarily long try-on videos from one image. — [arXiv 2509.04450](https://arxiv.org/html/2509.04450v1)
- **2026 research**:
  - TripVVT: in-the-wild triplet dataset and benchmark, built with a Wan-Animate data pipeline. — [arXiv 2604.27958](https://arxiv.org/html/2604.27958v1)
  - iTryOn: interactive video try-on, claims SOTA. — [arXiv 2605.21431](https://arxiv.org/pdf/2605.21431)
  - Vanast (CVPR 2026): project page only; no weights confirmed. — [arXiv 2604.04934](https://arxiv.org/html/2604.04934v2)
- **RealVVT**: photorealism through spatio-temporal consistency — [arXiv 2501.08682](https://arxiv.org/html/2501.08682v2)

### Inferences
- For a "see yourself walk or turn in the outfit" clip, there are two routes:
  1. **(a)** MagicTryOn on a source video.
  2. **(b)** Do the image try-on at high quality, then animate it with the Wan 2.2 I2V / Wan-Animate the owner already plans to use, with pose guidance.
- Route (b) reuses the image pipeline's garment fidelity and the existing video stack. It is likely the more practical route on one rented GPU.

### Gaps
- No VRAM, length or fps figures found for MagicTryOn; the 14B base suggests a 24 GB card needs offloading or quantization (unverified).
- No head-to-head video metrics (VFID etc.) retrieved.

## 4. Supporting models: parsing, segmentation, pose, DensePose, garment extraction (try-off)

### Takeaway
Use **Sapiens** (28-class body-part segmentation) or **SCHP** for semantic labels. Refine the masks with **SAM 3**, which takes text prompts such as "jacket" or "shoes", has open weights and 848M parameters, and has a 3.1 checkpoint. Use DWPose/OpenPose/DensePose for pose. To get a clean flat garment from a product or street photo, use **try-off** models: TryOffDiff, TryOffAnyone, the try-off modes of Voost and Any2AnyTryon, or newer 2026 try-off work.

### Cited findings
- Sapiens is a ViT masked autoencoder pretrained on large-scale human images, used for 28-region body-part segmentation that holds up under hard poses and occlusion. It has been used to make precise try-on garment masks. — [MuGa-VTON](https://arxiv.org/pdf/2508.08488); [AAAI paper](https://ojs.aaai.org/index.php/AAAI/article/view/37330/41292)
- SCHP gives semantic labels but rough masks; SAM gives precise masks without labels. Combining them by keeping SAM masks above an IoU threshold with SCHP masks improves localization. — [US patent 12026843](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12026843)
- **SAM 3** (Meta, 19 Nov 2025): open weights, segments from short noun-phrase text and from image exemplars, 848M parameters, with the SA-Co benchmark. A SAM 3.1 checkpoint is also available. — [Meta blog](https://ai.meta.com/blog/segment-anything-model-3/); [arXiv 2511.16719](https://arxiv.org/html/2511.16719v2); [Meta research](https://ai.meta.com/research/sam3/)
- **Try-off (garment reconstruction)**:
  - TryOffDiff: SD with SigLIP conditioning; `tryoffdiff.pth` on HF; a multi-garment variant exists. — [HF rizavelioglu/tryoffdiff](https://huggingface.co/rizavelioglu/tryoffdiff); [MGT arXiv 2504.13078](https://arxiv.org/html/2504.13078v2)
  - TryOffAnyone: SD1.5 fine-tune; SSPL licence. — [HF](https://huggingface.co/ixarchakos/tryOffAnyone/tree/main); [arXiv 2412.08573](https://arxiv.org/html/2412.08573v2)
  - 2026 dual-UNet try-off reports SOTA FID on VITON-HD/DressCode. — [arXiv 2604.08716](https://arxiv.org/html/2604.08716)
  - AlignVTOFF — [arXiv 2601.02038](https://arxiv.org/pdf/2601.02038)

### Inferences
- **Try-off matters for this product**: recommended outfits will often come from model-worn product photos or social images. Try-off them to flat garments first, because several LoRAs (e.g. TryAnything) work best with person-free garment images.

### Gaps
- No search hits on DWPose or DensePose specifics, or on SegFormer clothes models (e.g. mattmdjaga/segformer_b2_clothes), in try-on pipelines. Standard practice (IDM-VTON uses OpenPose + DensePose) is from background knowledge and is not cited here.

## 5. VRAM and speed per image on 24 GB GPUs; resolution

### Takeaway
At 1024×768, everything image-side fits on a 24 GB card:
- CatVTON is about 5.5–6.6 GB; Leffa about 8 GB.
- FitDiT about 16 GB; IDM-VTON about 16–19 GB.
- FLUX-Fill/Kontext LoRA methods (OmniTry, Kontext try-on) run on one RTX 4090 at about 1184×864.
- Per-image times are about 2–9 s on A100-class hardware.

### Cited findings
- FASTFIT cost table:

  | Model | Params | Time per image | Memory |
  |---|---|---|---|
  | FitDiT | 5.87B | 2.00 s | 15,992 MB |
  | Leffa | 1.80B | 3.32 s | 7,996 MB |
  | IDM-VTON | 7.09B | 2.76 s | 19,072 MB |
  | CatVTON | 0.90B | 2.10 s | 5,500 MB |

  — [FASTFIT arXiv 2508.20586](https://arxiv.org/pdf/2508.20586)
- On an A100 40G at 1024×768: CatVTON about 6.6 GB, IDM-VTON about 16.3 GB, both about 8.5 s per image. — [LPH-VTON arXiv 2605.14874](https://arxiv.org/pdf/2605.14874)
- IDM-VTON's maintainer: more than 18 GB for one image, less with offloading; it ran out of memory on a 16 GB T4. — [IDM-VTON issue #43](https://github.com/yisol/IDM-VTON/issues/43)
- The CatVTON paper reports about 4 GB at 512×384. — [CatVTON arXiv](https://arxiv.org/html/2407.15886v2)
- FluxFit needs about 8 GB in its slowest offload mode. — [FluxFit](https://github.com/BoyuanJiang/FluxFit)
- Flux-Kontext-TryOn runs on one RTX 4090 at 1184×864. — [HF sean96t](https://huggingface.co/sean96t/Flux-Kontext-TryOn)
- LiveMirror claims real-time diffusion try-on on a consumer GPU. — [arXiv 2611.30461](https://arxiv.org/pdf/2611.30461)

### Inferences
- **FLUX-based models on a 24 GB card**: OmniTry and Kontext LoRAs on FLUX (~12B) likely need fp8 weights or CPU offload, as is standard for FLUX-dev class (unverified for OmniTry specifically).
- **One rented GPU**: a single 24 GB GPU (4090/L4/A10-class) can serve every image try-on model; load one at a time under the supervisor's idle/unload policy.
- **Video on one GPU**: MagicTryOn-14B probably needs a 48–80 GB card, or heavy offload on 24 GB.

### Gaps
- No measured VRAM or speed for Oxygen-TryOn, OmniTry, Voost or MagicTryOn.

## 6. How commercial apps do it, and the closest open approach

### Takeaway
Google's shopping try-on and Doppl use a **two-input diffusion model**: person image plus garment image, no text prompt, trained on same-person pose pairs. Doppl covers tops, bottoms and dresses only (no shoes or accessories), and asks for a forward-facing full-body photo. The closest open equivalents are reference-conditioned DiT try-on models: Oxygen-TryOn, Voost, FitDiT and Leffa. Oxygen-TryOn and OmniTry already go beyond Doppl's scope by covering shoes and accessories.

### Cited findings
- Google's model takes two images (garment and person), each through its own U-Net ("parallel UNet"), replacing text prompts. It was trained on pairs of the same person in the same garment in two poses, then on random pairs for robustness. It replaced older geometric warping, which caused fitting errors. — [Google blog](https://blog.google/products/shopping/virtual-try-on-google-generative-ai/); [VentureBeat](https://venturebeat.com/ai/how-google-is-using-generative-ai-for-virtual-try-ons)
- Doppl (Google Labs, June 2025):
  - Takes a full-body photo or an AI model, and screenshots of outfits.
  - Supports tops, bottoms and dresses only; no shoes, lingerie, swimwear or accessories.
  - Asks for a forward-facing full-body photo.
  - Sources: [Google Doppl blog](https://blog.google/technology/google-labs/doppl/); [labs.google/doppl](https://labs.google/doppl)
- Oxygen-TryOn benchmarks itself against closed systems (Nano Banana Pro, GPT-Image-2, Seedream5 Lite) and claims to lead. — [HF paper page](https://huggingface.co/papers/2607.21694)

### Inferences
- **Matching the commercial input rule**: commercial apps constrain the input (frontal, full body, whole outfit visible). Copying that as an input gate is the cheapest single way to raise output quality.

### Gaps
- I found nothing reliable on the Zalando or Amazon try-on architectures, or on Doji.

## 7. Recommended production pipeline: photo checks → parsing + pose → per-garment try-on → refinement → optional video

### Takeaway
Build a staged, per-garment pipeline:
1. **Gate** the input photo.
2. **Parse and pose** it with Sapiens/SCHP + SAM 3 + DWPose.
3. **Try off** recommended items into flat garment images.
4. **Try on sequentially**, inner to outer layer.
5. **Paste back** identity regions, then **refine and upscale**.
6. **Optionally animate**, keyframe-first, with Wan-class video.

Use model routing per step: any-item/outfit work goes to Oxygen-TryOn or OmniTry; single upper, lower or dress needing maximum detail goes to FitDiT or Leffa; general fallback is Qwen-Image-Edit-2509 / FLUX Kontext try-on LoRAs.

### Cited findings (basis for each step)
- **Input gate** — Doppl's guidance: forward-facing, full-body, whole outfit visible. — [Google Doppl](https://blog.google/technology/google-labs/doppl/)
- **Parsing** — Sapiens 28-class masks; SCHP+SAM IoU fusion; SAM 3 text-prompted segmentation per item. — [MuGa-VTON](https://arxiv.org/pdf/2508.08488); [patent](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/12026843); [SAM 3](https://ai.meta.com/blog/segment-anything-model-3/)
- **Masks for length changes** — hem-aware masks, and covering the full old garment, to avoid bleed-through and skin fill. — [LiveMirror](https://arxiv.org/pdf/2611.30461); [Voost](https://arxiv.org/pdf/2508.04825)
- **Garment prep (try-off)** — TryOffDiff, Voost or Any2AnyTryon in try-off mode. — [TryOffDiff](https://huggingface.co/rizavelioglu/tryoffdiff); [Voost](https://github.com/nxnai/voost)
- **Outfit-level** — giving one composed outfit reference beats feeding separate items to editing models, and layering control degrades with more items. So apply items one at a time, or use Oxygen-TryOn's native multi-item mode. — [Garments2Look](https://arxiv.org/pdf/2603.14153); [Oxygen-TryOn](https://huggingface.co/papers/2607.21694)
- **Video** — keyframe-first (DreamVVT-style), or MagicTryOn on Wan2.1-14B. — [DreamVVT](https://arxiv.org/html/2508.02807v1); [MagicTryOn](https://arxiv.org/html/2505.21325v3)

### Inferences (proposed concrete pipeline)
1. **Input checks (CPU)**
   - Reject the photo if any of these fail:
     - exactly one person is detected;
     - the person is full body and frontal or near-frontal;
     - the face is visible;
     - resolution is at least 768 px on the short side.
   - Normalise to 1024×768 (portrait).
   - Reuse the planned small Qwen3 or a VLM for an "is this a valid try-on photo" check only if needed.
2. **Parse and pose**
   - Sapiens-seg (or SCHP) for labels.
   - SAM 3 with text prompts ("shirt", "jeans", "sneakers", "necklace") for crisp per-item masks.
   - DWPose / DensePose maps where the try-on model needs them.
   - Save face, hair, hands and tattoo masks as a "protect" layer.
3. **Garment prep**
   - Product flat-lay images are used as-is.
   - Worn or street images go through try-off (TryOffDiff / Voost / Any2AnyTryon) to get flat garments.
4. **Per-garment try-on**, in layering order: bottoms or dress → top (tucked or untucked) → outerwear → shoes → accessories.
   - Each step edits only that category's mask: the union of the old item and the new item's category extent, hem-aware.
   - Route by job:
     - FitDiT or Leffa for upper, lower or dress where texture and logo fidelity is key;
     - OmniTry or Oxygen-TryOn for shoes, jewellery, bags and mask-free length changes;
     - Oxygen-TryOn's multi-item mode for one-shot "full look" previews.
5. **Identity lock**
   - After each step, composite back the original pixels outside the dilated edit mask.
   - Optional face-consistency check (ArcFace similarity) to reject drifted results.
   - CodeFormer only if the face was regenerated.
6. **Refine and upscale**: Real-ESRGAN (already in the owner's stack) to 2× for display.
7. **Optional video (GPU, on demand)**
   - Animate the final image with Wan 2.2 I2V / Wan-Animate under a stock pose sequence (turn, walk), 3–5 s.
   - Or run MagicTryOn on a user video.
   - RIFE for smooth motion.
8. **Ops**
   - Image models: one 24 GB GPU, loaded per request under the supervisor's idle/unload rule.
   - Video: rent a 48–80 GB GPU on demand.

### Gaps
- No public A/B data proves that sequential layering beats one-shot multi-item for Oxygen-TryOn.
- Licence fitness for commercial use was intentionally not evaluated. Most top try-on weights (CatVTON, IDM-VTON, FitDiT, MagicTryOn) are non-commercial; Leffa is MIT.
- A hands-on bake-off on the owner's own photos (Indian/ethnic wear included; LiveMirror notes domain adaptation was needed for Indian ethnic wear — [arXiv 2611.30461](https://arxiv.org/pdf/2611.30461)) is the necessary next step.
