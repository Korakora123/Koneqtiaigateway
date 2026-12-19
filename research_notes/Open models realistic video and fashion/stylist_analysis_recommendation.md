# AI Stylist: Person Analysis and Outfit Recommendation (open, self-hostable, as of Dec 2026)

> Research method note: arxiv.org and openaccess.thecvf.com could not be fetched from this session (network allowlist), so arXiv/CVPR figures below come from search-result snippets of those pages, not full-text reads. Numbers marked "snippet" should be checked against the paper tables before use. 17 tool calls were used.

## 1. Body shape / measurement estimation from one or two photos

### Takeaway
Open single-image human mesh recovery (HMR) gives good overall body shape but is not tape-measure accurate: expect roughly 5–10% circumference error from one casual photo. Use it to sort people into coarse body-shape classes and to suggest fit tendencies, not exact sizes. The strongest open options in late 2026 are Meta's SAM 3D Body, CameraHMR and PromptHMR (trained on BEDLAM2.0). A two-photo, tight-clothing, front+side capture is the industry pattern (Zalando).

### Cited Findings
- **SAM 3D Body (Meta, CVPR 2026 oral)**: promptable single-image full-body mesh recovery. It is open source and uses a new Momentum Human Rig (MHR) mesh that separates skeleton pose from body shape. Meta claims better shape recovery and better handling of occlusion and hard viewpoints than earlier methods. I found no shape-error numbers in the snippets. Licence: SAM License. — [Meta publication](https://ai.meta.com/research/publications/sam-3d-body-robust-full-body-human-mesh-recovery/); [CVPR 2026 oral](https://cvpr.thecvf.com/virtual/2026/oral/40311); [GitHub](https://github.com/facebookresearch/sam-3d); [HF card](https://huggingface.co/facebook/sam-3d-body-dinov3/blob/main/README.md)
- **CameraHMR (3DV 2025)**: argues that fitting SMPL to sparse 2D joints produces "average-looking" bodies. It adds a perspective camera model to the pseudo ground truth and a dense surface-keypoint detector, which improves shape estimation, especially for heavier people. — [MPI publication](https://is.mpg.de/publications/camerahmr-2025); [arXiv 2411.08128](https://arxiv.org/abs/2411.08128)
- **PromptHMR**: accepts text descriptions of body shape as an extra prompt (trained with SHAPY-generated shape descriptions), outputs SMPL-X, and claims state-of-the-art accuracy for both image and video. — [arXiv 2504.06397](https://arxiv.org/html/2504.06397v2)
- **BEDLAM2.0 (NeurIPS 2025 Datasets & Benchmarks)**: standard human-mesh benchmarks have little shape variety, so it adds a shape test set. Training CameraHMR on BEDLAM2.0 cut the PVE-T-SC shape error by about 20% (snippet). PromptHMR-video checkpoints trained on BEDLAM1 and BEDLAM2 were released. — [arXiv 2511.14394](https://arxiv.org/pdf/2511.14394); [BEDLAM2 site](https://bedlam2.is.tue.mpg.de/)
- **BLADE (CVPR 2025)**: improves single-view SMPL-X meshes through more accurate depth estimation. It reports state-of-the-art results on mesh benchmarks, which is not the same as a tape-measure test. — [CVF PDF](https://openaccess.thecvf.com/content/CVPR2025/papers/Wang_BLADE_Single-view_Body_Mesh_Estimation_through_Accurate_Depth_Estimation_CVPR_2025_paper.pdf)
- **Measurement accuracy against a tape measure (small study)**: SMPLify-X fitted to one photo, checked against tape on 6 people, gave mean errors of 8.3% (shoulder), 7.0% (chest), 7.6% (waist) and 6.7% (hip). Reported causes were wrong overall scale, missing depth and loose clothing. It is a master's thesis, not peer-reviewed. — [GitHub smplx-llm-diagnosis](https://github.com/aneehashabbir/smplx-llm-diagnosis)
- **CVPR 2025 "Focused Human Body Model"**: says SMPL/SMPL-X are tuned for overall shape, which can cause large errors on specific circumferences such as waist and chest, and proposes a measurement-focused body model (snippet). — [CVF PDF](https://openaccess.thecvf.com/content/CVPR2025/papers/Chen_A_Focused_Human_Body_Model_for_Accurate_Anthropometric_Measurements_Extraction_CVPR_2025_paper.pdf)
- A 2026 empirical study of monocular body measurement under weak calibration exists (arXiv 2601.01639), but I could not read its numbers. — [arXiv 2601.01639](https://arxiv.org/pdf/2601.01639)
- A 2026 mmWave paper found its RGB (STAR-model) baseline less accurate than mmWave against tape, especially for hip and height. — [arXiv 2605.23064](https://arxiv.org/html/2605.23064v1)
- **Body-shape classification**: Trotter et al. (2023) classify body shape from one image using segmentation and keypoints, with no 3D reconstruction, as input to size/fit recommendation or virtual try-on. — [arXiv 2305.18480](https://arxiv.org/abs/2305.18480v1). DL-EWF (2024) uses Grounded-SAM segmentation with classes Hourglass, Apple, Inverted Triangle and Triangle; the Style4BodyShape dataset uses Rectangle, Triangle, Inverted Triangle, Hourglass and Apple. — [arXiv 2404.04891](https://arxiv.org/abs/2404.04891)
- **Size recommendation in industry**: Zalando (July 2023) predicts body measurements from two photos taken in tight clothing, processed on the phone so no photo leaves the device. It reports 10% fewer size-related returns than items without size advice, and says over 1.5M customers have tried it. Size-related returns are about one third of Zalando's returns. — [Zalando launch](https://corporate.zalando.com/en/node/10477); [Zalando size tech](https://corporate.zalando.com/en/node/11013); [just-style](https://www.just-style.com/news/zalando-reduces-size-related-returns-with-new-tool/). These are company claims; I found no independent evaluation.

### Inferences
- **Pipeline**: capture front and side photos in fitted clothing, plus the user's height. Run SAM 3D Body or CameraHMR to get a mesh, scale it to the stated height, compute ratios (shoulder:waist:hip, bust:hip), then apply rule-based class thresholds. The ratios are much more robust than absolute centimetres.
- Ask for a self-reported height (and optionally weight or usual size) to fix the scale error, which is the main error source found in the tape study.
- Show sizes as "likely M/L, check the size chart", never as definitive. Loose garments, such as an abaya or loose kameez, will badly hide shape, so let the user enter or correct measurements.

### Gaps
- No independent, large tape-measure benchmark for SAM 3D Body, CameraHMR or PromptHMR was found. arXiv 2601.01639 and the CVPR 2025 focused-model paper likely have tables but could not be fetched.
- No paper found reporting end-to-end photo-to-size recommendation accuracy.

## 2. Skin tone, undertone and colour-season analysis

### Takeaway
Skin-tone measurement from consumer photos is fragile. Pixel-based ITA values disagree across methods and depend on lighting, and the Monk Skin Tone (MST) scale is a better 10-step reporting scale than Fitzpatrick. Four-season colour classification can be fairly reliable (around 90% in a hobby model), but 12–16 sub-seasons are not (around 60%). Treat colour advice as a suggestion with a confidence level, and use white-balance correction plus skin-only segmentation.

### Cited Findings
- **MST scale**: 10 tones, open, created to replace Fitzpatrick in computer vision after an IEEE study found Fitzpatrick "poorly predictive of skin tone" and under-representing darker shades. — [Wikipedia: Monk Skin Tone Scale](https://en.wikipedia.org/wiki/Monk_Skin_Tone_Scale)
- **Annotation is subjective**: Google studied agreement between photographers and trained crowd annotators and released MST-E (1,515 images and 31 videos of 19 subjects) for annotator training. MST-E images may **not** be used to train ML models. — [Google Research blog](https://research.google/blog/consensus-and-subjectivity-of-skin-tone-annotation-for-ml-fairness/); [arXiv 2305.09073](https://arxiv.org/html/2305.09073v3)
- **ITA (Individual Typology Angle, from CIE L\*a\*b\*)**: four published ITA estimation methods showed "high disagreement" on ISIC18, and there is no consensus on ITA bin thresholds. — [arXiv 2308.09640](https://arxiv.org/pdf/2308.09640)
- Pixel values relate to physical skin tone in a complex, nonlinear way. A network trained on colorimeter ground truth "substantially outperforms" picking representative pixels (dermoscopy context). — [arXiv 2602.10265](https://arxiv.org/html/2602.10265v1)
- **SkinToneNet (2026 preprint)**: a fine-tuned ViT for in-the-wild 10-class MST recognition, with a dataset of 42,313 images of 3,564 people. Not independently validated. — [arXiv 2603.02475](https://arxiv.org/html/2603.02475v1)
- **Colour season**: the Deep Armocromia dataset has 4,920 celebrity faces labelled with 4 seasons and 12 subtypes. — [Deep Armocromia poster](https://lorenzo-stacchio.github.io/Deep-Armocromia/static/pdfs/POSTER_ECCV_Armocromia.pdf); [arXiv 2505.14931](https://arxiv.org/html/2505.14931v1). A hobby RandomForest on LAB features reports about 93% for 4 seasons but about 61% for 16 sub-seasons, because adjacent sub-seasons are hard to separate. — [HF mr4/personal-color-ai](https://huggingface.co/mr4/personal-color-ai). A 2026 LIACS thesis found LAB/HSV features far better than RGB. — [LIACS thesis](https://theses.liacs.nl/pdf/2025-2026-DinhNNatascha.pdf)
- **Skin and hair segmentation**: Meta Sapiens body-part segmentation (28 classes including hair, lips and torso; 1B model is 1.169B parameters at 1024×768) is CC BY-NC 4.0, so non-commercial. Sapiens2 reportedly uses a more restrictive proprietary licence (from a mirror, not verified). — [HF facebook/sapiens-seg-1b](https://huggingface.co/facebook/sapiens-seg-1b/blob/96fdb8a0a1829b88bff0315dac1b1652fd4ea67e/README.md); [arXiv 2408.12569](https://arxiv.org/abs/2408.12569); [Sapiens2 mirror](https://huggingface.co/AEmotionStudio/sapiens2-seg)

### Inferences
- **Practical method**: detect the face, then segment skin only (cheek and forehead, excluding lips, eyes, hair, beard and makeup highlights). Apply grey-world or white-balance correction using the eye sclera or a white reference card, convert to CIELAB, and report the MST bucket, ITA and a warm/neutral/cool undertone from b\*/a\* hue angle. Give a 4-season result only when confidence is high.
- Ask for daylight, no filters, no heavy makeup. Reject images with strong colour casts or blown highlights, and ask the user to retake.
- Report palettes as "colours that usually suit you", never as tone labels attached to identity, and audit accuracy across MST groups using your own consented test set.

### Gaps
- No open, validated MST classifier with published per-group accuracy was found. MST-E cannot be used for training.
- No standard benchmark for warm/cool undertone accuracy from face photos was found.

## 3. Face shape, hair, age range, current outfit / style recognition

### Takeaway
Fashion-specific CLIP/SigLIP embeddings (Marqo-FashionSigLIP) are the best small open models for recognising garments and style zero-shot and for catalogue search. Face-shape classifiers report 82–96%, but on one small celebrity dataset, so expect lower accuracy in the wild. A VLM (Qwen3-VL) fine-tuned for JSON attribute output is the flexible option.

### Cited Findings
- **Marqo-FashionSigLIP** (0.2B parameters, Apache-2.0):
  - Text-to-image average recall 0.231 (R@1 0.121, R@10 0.340), against FashionCLIP2.0 at 0.163, OpenFashionCLIP at 0.132 and generic SigLIP at 0.212.
  - Category-to-product AvgP 0.737 against FashionCLIP2.0 at 0.684.
  - Sub-category-to-product AvgP 0.725 against 0.657.
  - These are Marqo's own evaluations. — [HF Marqo/marqo-fashionSigLIP](https://huggingface.co/Marqo/marqo-fashionSigLIP); [GitHub marqo-FashionCLIP](https://github.com/marqo-ai/marqo-FashionCLIP)
- LookBench (2026) is a live, independent fashion image retrieval benchmark that includes Marqo models; I could not read its scores. — [arXiv 2601.14706](https://arxiv.org/pdf/2601.14706)
- **Zero-shot VLM attribute labelling**: 64.0% macro-F1, about 3× logistic regression on Fashion-CLIP embeddings. The snippet did not name the VLMs. — [arXiv 2601.15711](https://arxiv.org/html/2601.15711)
- Community fine-tunes: a Qwen3-VL-4B "Wardrobe Assistant" outputs garment attributes as JSON — [HF](https://huggingface.co/HelloWorld0204/Classification-StyleWell-model). A self-reported Qwen3-VL-2B SFT+GRPO model scores 89.5% weighted on an attribute benchmark — [HF Denali-AI README](https://huggingface.co/datasets/Denali-AI/README/blob/main/README.md). The MODA General Attribute Suite (2026) is a four-track fashion attribute benchmark — [arXiv 2609.13279](https://arxiv.org/pdf/2609.13279)
- **Face shape** (classes round, oval, square, oblong, heart, on a 2019 celebrity dataset of 500 female faces):
  - EfficientNetV2S reports 96.32%. — [DOAJ / J.UCS 2024](https://doaj.org/article/4551610e97604f9bb25e4e5c34a132d2)
  - IdentiFace reports 88.03%, with heart (83% F1) and oval (85% F1) as the weakest classes. — [arXiv 2401.01227](https://arxiv.org/pdf/2401.01227)
  - An HF EfficientNetB4 model reports 85% validation accuracy. — [HF fahd9999/face_shape_classification](https://huggingface.co/fahd9999/face_shape_classification)
- MMFashion is an open toolbox (attribute prediction, landmark detection, retrieval, compatibility) trained on DeepFashion. — [arXiv 2005.08847](https://arxiv.org/pdf/2005.08847). ModaNet has about 55k street-fashion images with polygon labels. — [arXiv 1807.01394](https://arxiv.org/pdf/1807.01394)

### Inferences
- A geometric face-shape rule using MediaPipe/face-mesh landmark ratios (face length:width, jaw:cheekbone) is more explainable than the celebrity-trained CNNs, and is cheap on CPU. Allow "between oval and oblong" outputs.
- Avoid estimating age unless needed. If it is needed, show a broad range only, and never infer gender, religion or ethnicity. Let the user state preferences, such as modest or not, instead.

### Gaps
- No independent in-the-wild accuracy numbers for face shape, hair-type or age-range models were found.
- No published Qwen3-VL score on a fashion attribute benchmark was confirmed (the Qwen3-VL tech report, arXiv 2511.21631, was not checked).

## 4. Outfit compatibility and recommendation (research models, embeddings, VLM stylists)

### Takeaway
Dedicated compatibility models (OutfitTransformer and successors) reach about 67–72% fill-in-the-blank (FITB) accuracy on Polyvore. General VLMs used as is give weak style/season/occasion judgements, though fine-tuning improves them a lot. The robust design is a hybrid: a style-rule layer (body shape, colour season, occasion, modesty preference), fashion-embedding catalogue retrieval, a compatibility scorer, and a VLM that writes the explanation in constrained JSON.

### Cited Findings
- **OutfitTransformer (WACV 2023)**: 67.10% FITB on Polyvore Outfits and 59.48% on the disjoint split, against a previous best of 63.73%. Compatibility AUC about 0.93. — [CVF WACV paper](https://openaccess.thecvf.com/content/WACV2023/papers/Sarkar_OutfitTransformer_Learning_Outfit_Representations_for_Fashion_Recommendation_WACV_2023_paper.pdf); [arXiv 2204.04812](https://arxiv.org/html/2204.04812v2)
- A 2025 hybrid multimodal framework reports 69.24% FITB on Polyvore. — [arXiv 2511.07573](https://arxiv.org/pdf/2511.07573). DFCNet (IEEE Access 2026) is reported at 72.1% / 68.6% FITB only in a GitHub table, unverified. — [GitHub fitcheck](https://github.com/erenalptunay/fitcheck)
- Marqo hosts Polyvore as an HF dataset. — [HF Marqo/polyvore](https://huggingface.co/datasets/Marqo/polyvore)
- **DiFashion (SIGIR 2024)**: diffusion model that generates a personalised compatible outfit as images, evaluated on iFashion and Polyvore-U. Authors report it beats baselines in quantitative and human evaluation. Code is public. — [arXiv 2402.17279](https://arxiv.org/html/2402.17279v3)
- **CFALR (2026)**: uses Qwen2.5-VL-7B, Qwen3-VL and Qwen3.5-VL as baselines and concludes that general multimodal reasoning alone is insufficient for personalised outfit generation, so compatibility modelling is still needed. — [arXiv 2606.13001](https://arxiv.org/html/2606.13001)
- **FashionStylist (2026)**: expert-annotated benchmark covering outfit grounding, completion and evaluation. Base Qwen2.5-VL-7B-Instruct scores Style 0.160, rising to 0.285 after fine-tuning (+78%). — [arXiv 2604.09249](https://arxiv.org/html/2604.09249v2)
- **StyleTailor (AAAI 2026)**: an agentic styling system with VLM feedback for garment selection and try-on, evaluated on style consistency, visual quality and face similarity. — [AAAI PDF](https://ojs.aaai.org/index.php/AAAI/article/download/40202/44163); [arXiv 2508.06555](https://arxiv.org/pdf/2508.06555)
- **Fashion130K (2026)**: an e-commerce outfit-generation dataset with multimodal conditions. — [arXiv 2605.10127](https://arxiv.org/pdf/2605.10127)
- **Morph-VTON (Dec 2026)**: morphology-aware virtual try-on that adapts garments to individual body shape. Relevant to the try-on stage; not read. — [arXiv 2612.14561](https://arxiv.org/pdf/2612.14561)

### Inferences
**Recommended pipeline (all open):**
1. Use the person profile from sections 1–3 (shape class, proportions, MST/undertone/season, face shape, hair, current-outfit attributes, plus the user's stated occasion, budget, modesty, climate and region).
2. Turn a written style guide (e.g. "pear: A-line skirts, structured shoulders"; "warm autumn: olive, rust, camel") into a versioned YAML rule table that gives per-slot constraints and boosts. The product owns this table, which fits the gateway's rule that the gateway holds no business logic.
3. Retrieve candidates from the catalogue with Marqo-FashionSigLIP: index image and text embeddings, filter by slot, size and stock, and use text queries built from the rules.
4. Score combinations (top+bottom+shoes+outerwear+accessory) with a Polyvore-trained compatibility model fine-tuned on your own catalogue's outfits.
5. Have a Qwen3-VL (4B/8B) or Qwen3-4B text model write the final JSON (`{slot, product_id, reason}`) using schema-constrained decoding, then send it to virtual try-on.

The VLM should explain and choose among retrieved items, not invent products. Run evaluations with stylist-graded rubrics, because no public benchmark for advice quality exists.

### Gaps
- No public benchmark grades the quality of a VLM's free-text style advice. You would need your own rubric set.
- DiFashion metric values were not retrieved.

## 5. Culture / region (modest, South Asian, Middle Eastern clothing)

### Takeaway
Mainstream fashion datasets (DeepFashion, ModaNet, Polyvore) are Western-centric. I found no academic benchmark for shalwar kameez, kurta, dupatta or abaya, only small community Roboflow sets. Expect zero-shot models to be weaker on these garments, and plan to build or label your own catalogue data.

### Cited Findings
- Community Roboflow datasets:
  - "Pakistani clothes": 354 images, CC BY 4.0. — [Roboflow](https://universe.roboflow.com/cooking-pot/pakistani-clothes)
  - "dupatta": classes dupatta, kameez, shalwar. — [Roboflow](https://universe.roboflow.com/cooking-pot/dupatta)
  - "visual appearance": classes include abaya and galabi. — [Roboflow](https://universe.roboflow.com/uxe-ed1ad/visual-appearance)
- ModaNet is general street fashion, not modest- or South-Asia-specific. — [arXiv 1807.01394](https://arxiv.org/pdf/1807.01394)
- Academic analysis of modest-fashion e-commerce best-sellers exists (market research, not ML). — [UAL research](https://ualresearchonline.arts.ac.uk/id/eprint/27296/1/Journal.docx)

### Inferences
- Fine-tune FashionSigLIP and the Qwen3-VL attribute head on a few thousand labelled product images from the product's own regional catalogues (kameez length, neckline, dupatta, abaya cut, hijab style).
- Add region and modesty rules: full-length, loose silhouettes, and "body-shape advice" phrased as drape and proportion rather than exposure.
- Body-shape estimation under loose garments is unreliable (section 1), so let modest-dressing users skip photo body analysis and enter sizes instead.

### Gaps
- No large, high-quality open dataset or model was found for South Asian or Gulf clothing.

## 6. GPU/CPU cost: what runs on CPU (VPS2) vs GPU

### Takeaway
The light parts (face landmarks, skin colour science, rule engine, and FashionSigLIP embeddings at 0.2B parameters) are CPU-feasible on VPS2. Mesh recovery (ViT-based HMR, SAM 3D Body), Sapiens-1B segmentation, Qwen3-VL and try-on belong on the rented GPU and should be loaded only on demand.

### Cited Findings
- Marqo-FashionSigLIP has 0.2B parameters. — [HF](https://huggingface.co/Marqo/marqo-fashionSigLIP)
- Sapiens segmentation scales from 0.3B to 2B parameters, with a 1024×768 input for the 1B model. — [arXiv 2408.12569](https://arxiv.org/abs/2408.12569); [HF](https://huggingface.co/facebook/sapiens-seg-1b/blob/96fdb8a0a1829b88bff0315dac1b1652fd4ea67e/README.md)

### Inferences
- **CPU tier**: MediaPipe face mesh and selfie segmentation, CIELAB/ITA/MST maths, rules, FashionSigLIP image embedding (likely under 1 s per image on a few cores; not benchmarked), and catalogue nearest-neighbour search (FAISS).
- **GPU tier**: SAM 3D Body / CameraHMR (ViT-H-class backbones), Qwen3-VL-8B, compatibility model training, and try-on and diffusion.
- Batch catalogue embedding off-peak. This matches the gateway's existing priority-queue design.

### Gaps
- No measured latency or VRAM figures were collected for SAM 3D Body, CameraHMR or Qwen3-VL on specific GPUs. Benchmark them in `bench/` once the GPU is rented.

## 7. Privacy and consent (brief)

### Takeaway
Face and body photos are personal data everywhere. They become "biometric / special-category" data under GDPR when processed to uniquely identify someone. A stylist that does not identify people may fall outside Article 9, but the safe design is explicit opt-in consent, on-device or ephemeral processing, no retention of raw images, and storing only derived style attributes.

### Cited Findings
- **GDPR**: biometric data used to uniquely identify a person is special-category data (Art. 9(1)), which is prohibited unless an Art. 9(2) exception such as explicit consent applies. — [GDPR Art. 9 (legislation.gov.uk)](https://www.legislation.gov.uk/eur/2016/679/article/9/adopted?view=plain); [Art. 4(14) explainer](https://www.thomashelbing.com/en/wissen/dsgvo-hub/begriffe-und-definitionen/1.2.14-biometrische-daten)
- The UK ICO says explicit consent must be stated, not inferred from behaviour. — [ICO biometric guidance](https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/biometric-data-guidance-biometric-recognition/how-do-we-process-biometric-data-lawfully/)
- **Pakistan**: no enacted data-protection law yet. The draft Personal Data Protection Bill 2023 lists biometric data as sensitive. — [Chambers 2026 Pakistan](https://chambers.com/practice-guides/guides/data-protection-privacy-2026/pakistan/law-and-practice); [MoITT draft May 2023](https://moitt.gov.pk/SiteImage/Misc/files/Final%20Draft%20Personal%20Data%20Protection%20Bill%20May%202023.pdf)
- **UAE**: Federal Decree-Law 45/2021 (PDPL) treats biometric data as sensitive, but enforcement is limited so far. DIFC and ADGM have their own regimes. — [Chambers 2026 UAE](https://chambers.com/practice-guides/guides/data-protection-privacy-2026/uae/law-and-practice); [DLA Piper UAE](https://www.dlapiperdataprotection.com/?t=law&c=AE)
- Zalando processes its two body photos on the phone, so no photo leaves the device. — [Zalando](https://corporate.zalando.com/en/node/10477)

### Inferences
- Use a separate consent screen for body and face analysis. Delete raw photos after analysis (or keep them only if the user saves them for try-on). Store derived attributes per tenant and subtenant, and log no images, in line with CLAUDE.md rule 4.
- Never use the analysis to identify or match people across accounts.

### Gaps
- Saudi PDPL specifics were not researched in this pass.
