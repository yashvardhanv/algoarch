# Free TTS options for AlgoArch narration (researched 2026-12-11)

Method: web search plus page fetches of model cards, GitHub READMEs and leaderboard pages. Nothing was installed or listened to. Elo numbers come from different arenas and cannot be compared across them. Many speed figures are vendor claims on Apple/Intel hardware; NO number below was measured on a Ryzen 5 3500U.

## Leaderboards read
- Artificial Analysis TTS leaderboard (open-weights filter), fetched live. Elo anchor: Zonos v0.1 = 1000. Top open models: Fish Audio Drama 3 1280, Breeze TTS 2 1230, Ming-3.0-tts 1175, **Phonon 31M 1105**, Fish S2 Pro 1102, Step Audio EditX 1098, Voxtral TTS 1095, Magpie 1059, **Kokoro 82M v1.0 1059**, Maya1 1047, OpenAudio S1 Mini 1043, Higgs Audio V3 1031, **Chatterbox 1021**, Zonos 1000, VibeVoice 1.5B 955, XTTS v2 914, StyleTTS2 884.
- TTS Arena V2 (HF Space) page did not render a table via fetch. Secondhand (yaps.ai, 2026-10-10): Chatterbox #28 = 1481 +-19, Kokoro #29 = 1478 +-22, "within error margins". Kokoro is marked "Retired" there.
- Could not verify: current live TTS Arena V2 table, any open-TTS leaderboard other than Artificial Analysis.

## Per-model table
| Model | Naturalness evidence | Licence / YouTube commercial | Size, CPU, speed | Windows route | Notes |
|---|---|---|---|---|---|
| Kokoro-82M v1.0 (no newer version; card lists none) | AA 1059; Arena V2 1478 | Apache-2.0, YES | 82M, CPU ok; ~2x slower than real time on your machine (owner test) | pip kokoro, hyperframes tts | Voice grades (VOICES.md): af_heart A, af_bella A-, bf_emma B-, af_nicole B-; most others C or below. Hindi voices exist (hf_alpha/beta, hm_omega/psi, grade C). No cloning. Sentence-level, no emotion control. Make sure the owner auditioned af_heart. |
| Phonon 31M (Gradium, Oct 2026) | AA 1105, above Kokoro (vendor: 1.70% WER vs Kokoro 3.50% on hard set). Author on HN admits "audio quality isn't the best" | Weights Apache-2.0 "allows commercial use". The 40M variants are CC BY-NC 4.0: AVOID | 31M, 64.5 MB q8 GGUF. Vendor: 29.9x real time on MacBook Air M5 4 threads (Kokoro ~7x one core on same page) | Windows x64 binary on GitHub Releases; pip install ptts; uvx ptts | ~100 voices, English only for 31M (no Hindi). Long text split into sentences, no cross-sentence prosody. Cloning only in hosted studio. No emotion tags. |
| Qwen3-TTS 0.6B / 1.7B (Alibaba, Jan 2026) | Not on AA/Arena open list read here; Cekura: weak on codes/addresses, so normalise numbers | Apache-2.0, YES | 0.6B (card says 0.9B), 1.7B. Only CPU figure found: RTF 0.86 (about 1.2x real time) on an i9-12900K via LunaVox on Windows; Apple M1 C engine RTF 0.52 int4. Your 3500U will be several times slower: UNKNOWN, my guess 30-90 min per 8 min | pip install -U qwen-tts (examples use CUDA; CPU needs device change); GGUF/llama.cpp ports (HaujetZhao/Qwen3-TTS-GGUF, qwen3-tts.cpp), LunaVox | 10 languages, no Hindi. Natural-language instruction control (style/emotion), cloning from ~3 s clip (ethics: consent). RAM: 0.6B fine, 1.7B tight in 5.9 GB. |
| Chatterbox (Turbo 350M, Nano 110M, original 500M, Multilingual V3 500M, 23+ langs incl Hindi) | AA 1021; Arena V2 1481 (top open model there) | MIT, YES. README (Aug 2026): "retired research and is no longer maintained". Perth watermark in every output (inaudible, harmless to YouTube) | Nano: claim "3x faster than realtime on 8 CPU cores", unverified. Turbo has official ONNX repo (ResembleAI/chatterbox-turbo-ONNX); Nano has only community ONNX/GGUF | pip install chatterbox-tts (tested on Py 3.11 only; Windows not documented, Python 3.13 risk: use a 3.11 venv); Nano via `nano=True, device="cpu"` | Turbo tags [laugh] [cough] [chuckle]; original has exaggeration/cfg_weight knobs. Needs reference clip for Turbo. Long-form not documented: chunk by sentence/paragraph. PyTorch heavy but fits. |
| ZONOS3-Mini (Zyphra, 2026-11-09) | No arena score found; vendor-only Capability Index | Apache-2.0 weights, YES | 800M MoE, ~100M active. "Real time on phones and laptops" (no CPU numbers); ggml CPU path may miss real time per one article | WebGPU in browser, ggml/llama.cpp, python package; Windows CPU route not verified | 43 languages incl Hindi, emotion/pace/whisper and word-level edits, cloning up to 60 s ref, up to 10 min per generation. Very new, untested by anyone I could find. WATCH. |
| Supertonic 3 (Apr 2026) | Community: faster but Kokoro more natural | OpenRAIL-M (use restrictions, commercial allowed); sample code MIT. Repo archived Sep 2026 | ~99M, ONNX, 4.2x real time CPU (M4) | pip install supertonic | 31 languages incl Hindi, preset voices only. Not more natural than Kokoro. |
| Pocket TTS (Kyutai, 100M) | Not on boards | Conflicting: MIT claimed by repo, CC BY 4.0 per mirror; check per-voice licences | ~6x RT on M4 CPU | pip install pocket-tts / uvx pocket-tts | English; reviewer: "impressive for a 100M CPU model". No pause/emotion control. |
| NeuTTS Nano/Air (Neuphonic) | No benchmark, marketing only | Nano "license: other" (NeuTTS Open License, text not read); Air reported Apache-2.0. Treat as UNVERIFIED for commercial | ~117M active/229M total GGUF Q4/Q8; 221 tok/s on Ryzen 9 HX 370 | pip install neutts + espeak-ng | Watermarked, English, cloning 3-15 s. |
| Piper | Older-sounding | Engine GPL-3.0, voices individual, "personal/research" per yaps.ai; repo archived Oct 2025 | Fastest (33x) | binaries | AVOID for naturalness. |
| Orpheus 3B | Not on lists read | Apache-2.0 card, gated, Llama 3.2 terms also apply | 3B, GPU-oriented, CPU unknown | llama.cpp GGUF community | Emotion tags (<laugh>); too heavy for 5.9 GB RAM / this CPU. Not verified further. |
| Dia / Dia2 | Not on boards | Apache-2.0 | 1.6B, 4.4 GB VRAM, CPU "to be added" | - | English, dialogue; skip. |
| F5-TTS | - | Code MIT, weights CC BY-NC: NOT allowed | 0.1x or less | - | AVOID. |
| XTTS-v2 | AA 914 | Coqui Public Model License, non-commercial | - | - | AVOID. |
| StyleTTS2 | AA 884 | Code MIT, pretrained terms require disclosure; no licence tag | - | - | Dated; skip. |
| Fish Speech S2 Pro / OpenAudio S1 | S2 Pro AA 1102, S1 Mini 1043 | Fish Audio Research License: "Commercial use requires a separate license" | 5B, H200 benchmarks, 24 GB+ VRAM | - | AVOID. Drama 3 (AA 1280, 35B MoE, 48 GB+, Community Licence with revenue cap and "Built with Fish Audio") impossible on this machine. |
| VibeVoice | AA 955 | MIT tag but card says research only; Microsoft removed weights | 1.5B-7B | - | AVOID. |
| Higgs Audio V3 (4B) | AA 1031 | Research/non-commercial, creator grant reported only secondhand | GPU | - | AVOID. |
| Step Audio EditX | AA 1098 | Apache-2.0 | 3-4B, "NVIDIA GPU with CUDA is required" | - | Best licence-clean quality but no CPU path. SKIP. |
| Voxtral TTS (Mistral) | AA 1095 | CC BY-NC 4.0 | 4B | - | AVOID. Breeze TTS 2 (AA 1230) is also non-commercial per one search summary (not confirmed on card). |
| IndexTTS-2/2.5 | - | bilibili licence: commercial needs contact | GPU, 0.1x | - | AVOID. |
| CosyVoice 2/3 | Arena V2 1380 (rank 40/44) | Apache-2.0 but repo says "academic purposes only" disclaimer | 0.5B | - | Ambiguous; skip. |
| Sesame CSM-1B | - | Apache-2.0, gated | 1B, English | - | Not verified on CPU; skip. |
| Kyutai TTS 1.6B | - | CC BY 4.0 | 1.6B en/fr | - | Not verified on CPU. Skip. |
| Magpie-Multilingual 357M (NVIDIA) | AA 1059 | Not read | - | - | Licence unverified. |
| Ming-3.0-tts (AA 1175) | - | Not read | - | - | Size/licence unverified. |

## Long-form caveats common to all
Every small model above works sentence by sentence, so split script into short paragraphs yourself, insert explicit silences (200-400 ms between sentences, ~700 ms between sections) with ffmpeg, and keep a fixed voice/seed per video. Expect to normalise numbers, code identifiers and acronyms (Cekura found this a weakness). Free hosted fallbacks: none found with clear YouTube-safe terms; Artificial Analysis shows only paid per-million-char APIs for open models. Not investigated in detail: ElevenLabs/Google free tiers (their free plans typically bar commercial use or require attribution; unverified here).

## Ranked shortlist to audition on this machine
Reality check: no open model that is both commercially clean and CPU-feasible clearly beats Kokoro by a wide margin in the evidence I found. Phonon is the only one with a measurably higher blind-vote Elo (1105 vs 1059) that fits.

1. **Phonon 31M English** (fast, tiny, Apache-2.0, ~100 voices)
   - `uvx ptts --lang en --quant q8 "Welcome to AlgoArch. Today we look at binary search." -o phonon-test.wav`
   - or `pip install ptts`, or Windows archive from github.com/gradium-ai/xn-ptts releases. Try several of the ~100 voices (gradium/phonon-voices). Do NOT use the 40M models.
2. **Qwen3-TTS 0.6B** (best control via instructions, Apache-2.0, cloning optional); test speed first on a 30-second paragraph.
   - `py -3.13 -m venv qwen && qwen\Scripts\activate && pip install torch --index-url https://download.pytorch.org/whl/cpu && pip install -U qwen-tts`, then load Qwen/Qwen3-TTS-12Hz-0.6B-Base (or a CustomVoice/VoiceDesign sibling) with device_map="cpu". Alternative: GGUF build github.com/HaujetZhao/Qwen3-TTS-GGUF. CPU run not verified by me.
3. **Chatterbox Turbo or Nano** (MIT, retired but archived; Arena V2 top open model)
   - `py -3.11 -m venv cb && cb\Scripts\activate && pip install chatterbox-tts` then `ChatterboxTurboTTS.from_pretrained(device="cpu")` (Nano: `nano=True`). Needs a short clean reference WAV (record your own or use consented clip). Python 3.11 venv recommended since 3.13 untested.
Also try, as a free control: Kokoro `af_heart` (grade A) at speed 0.95 with punctuation tuning. Watch: ZONOS3-Mini (Apache-2.0, Hindi, emotion) once a verified Windows CPU build exists.

## Avoid
F5-TTS, XTTS-v2, Fish S2 Pro/Drama 3, Voxtral, Higgs V3, VibeVoice, IndexTTS, Phonon 40M, Piper voices (non-commercial or licence-unclear); Step Audio EditX, Orpheus, Dia (need GPU/too heavy).

## Not verified
Live TTS Arena V2 table; every CPU speed on the Ryzen 3500U; Chatterbox Nano actual CPU speed and Windows install; Magpie/Ming/Breeze licences; NeuTTS Nano licence text; Pocket TTS weight licence; hosted free tiers.

## Gemini text-to-speech (checked 2026-12-11, owner's question)

Read through a summarising fetcher from the live Google pages (the docs moved from ai.google.dev to aistudio.google.com/docs). Treat details as to be re-checked before relying on them.

- **Models:** `gemini-3.8-flash-tts` and `gemini-3.8-flash-lite-tts` are the current ones (the pages do not label them preview or GA); older ones are labelled preview (`gemini-3.1-flash-tts-preview`, `gemini-2.5-flash-preview-tts`, `gemini-2.5-pro-preview-tts`).
- **Voices:** 30 prebuilt voices plus a library of "hundreds" more, custom voice design, over 100 languages including Hindi. Style is set in plain language (for example "cheerful and friendly") and with inline tags such as a short pause. Up to 2 speakers per request.
- **Output:** WAV, 24 kHz, mono, 16-bit. No per-request length limit is stated for the 3.8 models (older figures: about 16k output tokens, around 11 minutes); chunk by scene anyway.
- **Free tier:** TTS is listed as free of charge for the Flash, Flash-Lite and some preview models, but no free rate limits are published. **Free-tier content is used to improve Google's products** (human reviewers may read it); paid keys are not.
- **Price per 1M tokens (text in / audio out):** 3.8 Flash $0.50 / $9 until 31 Dec 2026, then $1 / $18; 3.8 Flash-Lite $0.50 / $6, then $1 / $12. With about 25 audio tokens per second (unconfirmed for 3.8) an 8-minute video costs roughly $0.07 to $0.22, so all 158 videos about $11 to $38.
- **Terms:** Google claims no ownership of the output; business use is allowed; no watermark or disclosure requirement is stated in the API terms. YouTube's own disclosure rules for synthetic voice were not checked.
- **Calling it:** `POST https://generativelanguage.googleapis.com/v1beta/interactions` with header `x-goog-api-key`, or the Python SDK `client.interactions.create(...)`, a different route from the older `generateContent`. An AI Studio key should work; TTS access on a given key is not verified.
- **Cloud Text-to-Speech** (Chirp 3 HD, Studio voices): 5,000 bytes per request, 4M free characters a month for standard voices; Chirp 3 HD price and free allowance are conflicting or unverified.
- **Not verified:** GA status, 3.8 limits and token rate, free rate limits, Cloud TTS prices, YouTube disclosure policy.

### Gemini TTS test result (2026-12-11, owner's own API key from the `GEMINI_API_KEY` user environment variable)

- `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent` worked on the first try with `generationConfig.responseModalities = ["AUDIO"]` and `speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName`. The older `generateContent` route is therefore accepted by the 3.8 model (the newer `interactions` route was not needed). The style instruction was simply placed before the text.
- The response audio is **already a complete WAV file** (`audio/wav`, 24 kHz, mono, 16-bit) inside `candidates[0].content.parts[0].inlineData.data` (base64): write the bytes as they are; do not wrap them again.
- 72 words became about 35 s of speech with the style "calm, warm teacher, natural pace, clear pauses" (about 122 words per minute; the style prompt sets the pace). Generation took about 10 s per sample, roughly 3.5 times faster than real time, against about 2 times slower than real time for Kokoro on this CPU.
- Tokens: about 875 audio tokens per 35 s, so about **25 audio tokens per second** (confirmed), and 116 text tokens. At the published price an 8-minute video is about 12,000 audio tokens: about $0.11 in 2026 and $0.22 from 2027 (all 158: about $17 to $35).
- Not known: whether this key is on the free or a paid tier (the response says `serviceTier: standard`); check billing in Google AI Studio. On the free tier the content is used to improve Google's products.
- Voices tried: Sulafat (warm), Charon (informative), Achird (friendly). The owner judges the quality by listening.

### Gemini TTS free-tier limits, measured (2026-12-11, owner's key is on the Free Tier)

Read from the 429 error bodies of `gemini-3.8-flash-tts` (quota ids `GenerateRequestsPerMinutePerProjectPerModel-FreeTier` and `GenerateRequestsPerDayPerProjectPerModel-FreeTier`):

- **3 requests per minute** and **10 requests per day**, per project and per model. The daily limit was reached after about 11 requests (3 voice samples and some probes) and the error said to retry in about 3 hours 24 minutes (a rolling reset).
- Token limits were not reached (the errors only named the request counts). Each request produced up to about 36 s of speech in the tests; the largest single request that works was not tested.
- Quotas are per model, so other TTS models (`gemini-3.8-flash-lite-tts`, `gemini-3.1-flash-tts-preview`, `gemini-2.5-flash-preview-tts`) have their own counters (not tested).
- **Consequence:** the free key cannot narrate the lesson videos at scale. At 10 requests a day, even 5 requests per video would be two videos a day at most, and about 1,500 requests are needed for all 158. Options: enable billing on the Google project (about $17 to $35 in total at published prices, and paid content is not used to improve Google products), use Gemini only for short high-impact pieces (hooks, intros, reels), or use Kokoro for the bulk.
- A quick way to re-check the limits: the page https://aistudio.google.com/docs/rate-limits and the usage page https://ai.dev/rate-limit (sign-in needed).
