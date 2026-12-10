# Chatterbox (resemble-ai/chatterbox) - tool notes

Researched 2026-12-10. READ: GitHub README, PyPI page, HF cards (ResembleAI/chatterbox, chatterbox-nano), pyproject.toml, issues list page 1 (91 results), Kokoro README + HF card, Piper (piper1-gpl) README.
NOT READ / NOT VERIFIED: any actual run on this machine; model file sizes (cards do not state them); max text length (not documented); real CPU speed for Turbo/Multilingual; the Perth repo; demo page audio; Podonos reports.

## What it is
Open-source TTS family from Resemble AI with zero-shot voice cloning from a reference clip. Models listed in the README:
- Chatterbox-Turbo: 350M params, English only, paralinguistic tags ([laugh], [chuckle]), decoder distilled 10 steps -> 1.
- Chatterbox-Nano: 110M, English only, "aimed at CPU and on-device"; card claims "3x faster than realtime on 8 cores".
- Chatterbox-Multilingual V3: 500M, 23 languages (en, hi, es, fr, de, ja, ko, zh, ar, ...), V2 still available.
- Original Chatterbox 500M English, has exaggeration and cfg_weight tuning.
- Six single-language 500M finetunes (zh, es-LatAm, pt-BR, es-ES, pt-PT, hi).
Training data per card: about 0.5 million hours of cleaned audio.

## CRITICAL status finding
README top notice: "As of August 2026, Chatterbox is retired research and is no longer maintained." Code stays public, MIT, no support or updates. Resemble no longer sells TTS/voice cloning and now focuses on deepfake detection. Stars 28.6k, forks 3.9k, 295 open issues, 98 open PRs. Last PyPI release 0.1.7 on 2026-03-26. (Earlier history: 0.1.1 May 2025 ... 0.1.6 Dec 2025.) So: frozen, bugs will not be fixed upstream.

## Install on Windows
- `pip install chatterbox-tts`. PyPI requires Python >=3.10; README says developed/tested on 3.11 (Debian 11). Not tested on Windows by the authors.
- pyproject pins (read): torch==2.6.0, torchaudio==2.6.0 (py<3.14), numpy>=1.24,<2 (py<3.13), librosa==0.11.0, transformers==5.2.0, diffusers==0.29.0, safetensors==0.5.3, gradio==6.8.0, conformer==0.3.2, pykakasi==2.3.0, s3tokenizer, spacy-pkuseg, pyloudnorm, omegaconf, and resemble-perth installed from git @master (unpinned, needs git on PATH and network).
- Implications: use a dedicated venv, Python 3.11 recommended (3.10-3.12 plausible; 3.13+ changes numpy/torch pins). The git-sourced perth dependency and unpinned s3tokenizer/spacy-pkuseg (may need C++ build tools on Windows) are fragile. Issues seen: #588 Perth init fails with missing pkg_resources on newer setuptools (workaround: pin setuptools<81 - my inference, not verified), #428 build-backend error, #427 numpy install failure, #533/#472 CPU loading failures (device=torch.device("cpu") / multilingual on CPU; usual workaround is map_location, not verified).
- Model download: from Hugging Face on first call. Sizes not stated on cards; 500M params in fp32 is roughly 2 GB T3 plus s3gen/vc/tokenizers, so expect several GB total (estimate). Nano ~110M so under 1 GB (estimate).
- torch 2.6.0 CPU wheel is fine on Windows; CUDA wheels not needed.

## CPU feasibility and speed
- Only published CPU figure: Nano 3x realtime on 8 cores (vendor claim, English, short sample). Turbo/original/Multilingual: no CPU numbers published. Community experience (not read here) is that 500M models are well below realtime on CPU (autoregressive Llama backbone); treat a 8-minute script as potentially 30-90+ minutes on CPU. Needs a measured benchmark before committing.
- Issues: #543 "Turbo generation becomes unstable after ~25-30 seconds", #519 repetition before forced EOS, #508 random very slow generation, #408 skipped words. So long single calls are unreliable.

## Use in our pipeline
- API (README): ChatterboxTTS / ChatterboxTurboTTS / ChatterboxMultilingualTTS `.from_pretrained(device="cpu"|"cuda"|"mps")`, `generate(text, audio_prompt_path=...)`, save with torchaudio at `model.sr` (24 kHz).
- Turbo and Nano REQUIRE a reference clip (README: "Requires a reference clip"). Original/Multilingual can use a built-in default voice (my recollection; README snippet did not show it - verify).
- Emotion controls: exaggeration (default 0.5) and cfg_weight (default 0.5). Tips verbatim-ish: expressive = cfg ~0.3 and exaggeration ~0.7+; fast-speaking reference = cfg ~0.3; mismatched reference language -> set cfg 0. Higher exaggeration speeds speech up. Turbo/Nano do not expose these (README says CFG/exaggeration is on the original model). For a teaching narrator keep exaggeration 0.4-0.5.
- Max text per call: NOT documented. Chunk at sentence level (1-3 sentences, ~150-300 chars, < ~20 s audio) given #543. Pipeline: split lesson script by paragraph then sentence; generate each chunk with fixed seed and same reference clip; trim leading/trailing silence; insert 250-400 ms pauses between sentences, 600-800 ms between paragraphs; concatenate; loudness normalise (pyloudnorm is already a dependency, or ffmpeg loudnorm to -16 LUFS); then run WhisperX alignment for captions. Keep a per-chunk cache keyed by hash(text+params) so re-renders are cheap. Technical terms (O(n log n), "two-sum", code) need a spoken-form text pass before TTS.
- Voice cloning risks: a clone needs a ~10 s clean reference. Only use a voice we own (owner's own recording) or the built-in one; cloning anyone else is a legal and YouTube-policy risk. Do not ship a celebrity-like voice.
- Watermark: every output carries the Perth imperceptible watermark (survives MP3 and edits per vendor). Harmless for us; it is a disclosure plus. Do not try to remove it. YouTube also asks for "altered or synthetic content" disclosure for realistic synthetic voices; check current policy.
- Licence: code MIT; HF card MIT. Commercial/YouTube monetisation allowed by MIT. Base training data licensing not described.
- Languages: English fine for us (Turbo/Nano English only; Multilingual V3 has Hindi if ever wanted).

## Maturity and risks
- Retired August 2026; pins (torch 2.6, transformers 5.2, git-master perth) will rot; 295 open issues. Freeze versions in a requirements lock and cache model weights locally.
- Windows untested by vendor; CPU speed unproven for 8-10 min scripts x 158 lessons (~20+ hours of audio). Even at 1x realtime that is 20+ machine-hours; at 0.2x it is 100+.
- Quality artifacts on long input (repetition, skipped words, instability).

## Verdict: BORROW / use only as optional high-expressiveness tier (not the default).
Good voice quality and MIT licence, but retired, heavy, fragile on Windows CPU and with unstable long generations. Make it a pluggable backend; benchmark Nano and Turbo on the target machine on one real lesson before any commitment. Default stack should favour Kokoro (see below).

## Comparison table (only claims I read on their own pages)
| | Chatterbox (Turbo/Multi) | Kokoro-82M | Piper (piper1-gpl) |
|---|---|---|---|
| Quality claim | Podonos reports vs ElevenLabs etc. cited (not read); cloning, emotion control | "comparable quality to larger models while being significantly faster"; listed in TTS Arena; no scores on card | "fast and local neural TTS"; no quality claims |
| Size | 110M / 350M / 500M | 82M | not stated on page |
| Licence | MIT | Apache-2.0 weights and library | GPL-3.0 (engine); voice licences vary (not read) |
| CPU speed | Nano 3x RT on 8 cores (claim); others unpublished | No numbers on README/card (widely reported as faster than realtime on CPU - unverified here) | "fast", no numbers |
| Windows install | pip, but torch 2.6 pins, git dep, known setuptools/numpy issues | `pip install kokoro` + espeak-ng MSI from its releases page (README); misaki G2P | `pip install piper-tts` (embeds espeak-ng) |
| Voices | cloning from ref clip | 54 voices, 8 languages (v1.0, 2025-01-27) | many voices via VOICES.md (not read) |
| Status | retired Aug 2026 | 10.7k stars, 188 open issues, no GitHub releases shown; model v1.0 Jan 2025 | seeking maintainers; 6.6k stars |
| Emotion control | exaggeration, cfg, tags (Turbo) | none documented; speed parameter | none |
