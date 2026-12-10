# WhisperX (m-bain/whisperx) - tool notes

Researched 2026-12-10. READ: GitHub README, PyPI page (versions, python range). NOT READ: the paper, faster-whisper docs, wav2vec2 model cards, any issues, any actual run. CPU speed numbers below are not published by the README; marked as estimates.

## What it is
ASR pipeline on top of faster-whisper: VAD-based segmenting, batched transcription ("70x realtime with large-v2" on GPU, claim), then forced alignment with a language-specific wav2vec2 phoneme model to give word-level timestamps; optional pyannote speaker diarization (needs Hugging Face token; not needed by us).

## Install on Windows
- `pip install whisperx` (or `uvx whisperx`). PyPI: 3.8.6 released 2026-05-25, requires Python >=3.10,<3.14; 3.8.7rc1 pre-release 2026-06-26. Yanked: 3.8.2 and 3.8.3 (broken word timestamps for digits/symbols; use >=3.8.4). Pin `whisperx>=3.8.4`.
- Needs ffmpeg on PATH. GPU users install CUDA 12.8 toolkit; README: skip for CPU. README does not state a torch version (it pulls torch via dependencies; can be large, ~200 MB CPU wheel on Windows plus deps).
- Optional `pip install "whisperx[fast]"` (numba) claims 30-100x faster alignment; numba on Windows works but adds weight; fallback is PyTorch.
- Models download on first use: faster-whisper model (tiny ~75 MB, base ~140 MB, small ~460 MB, medium ~1.5 GB, large-v2 ~3 GB - from my general knowledge, not the README) plus English alignment model (wav2vec2 base 960h via torchaudio, ~360 MB).
- Use separate venv from Chatterbox (torch pin conflict possible).

## CPU feasibility
README gives the CPU flags: `--compute_type int8 --device cpu`. No CPU speed published. Estimate: small/int8 on a modern 8-core CPU transcribes at several times realtime; the alignment step with wav2vec2 on CPU is roughly realtime-or-faster. A 8-minute narration should take a few minutes. Verify with a benchmark.

## Use in our pipeline
Key insight: we already KNOW the text (the script), so we do not need transcription accuracy. Two options:
1. Run full whisperx (transcribe + align) on the narration wav with a `small` or `base.en` model; clean TTS audio transcribes nearly perfectly. Then match the recognised words to script words (difflib) to carry over script casing/punctuation. Output: word list [{word,start,end,score}].
2. Alignment only with known text: use `whisperx.align(segments, model_a, metadata, audio, device)` where segments = [{"text": script_sentence, "start": s, "end": e}] built from our per-sentence TTS chunk boundaries (we know each chunk's start offset in the final wav). This skips ASR entirely; it is the cheapest and most exact route (README documents align() with transcript segments; the "known text" use is inferred from the API, verify). Because we generate per sentence, even chunk-level times are free; word-level only needs alignment.
- Limitations from README: tokens with characters outside the alignment dictionary (e.g. "2014.", "GBP13.60") cannot be aligned and get no timing. Our scripts contain O(n), n^2, array indexes, code identifiers: feed a spoken-form text ("O of n log n") for alignment, then map back. Also numbers, symbols. Fill missing times by interpolation from neighbours.
- Accuracy: wav2vec2 forced alignment is typically within ~20-50 ms; fine for captions and animation cues (inference).
- Outputs: JSON/SRT/VTT; `--highlight_words True` gives karaoke-style SRT/VTT. Good for burning captions in HyperFrames/ffmpeg.
- Reels: word timestamps let us cut at sentence boundaries cleanly.

## Alternatives worth noting (not researched in depth)
stable-ts, faster-whisper `word_timestamps=True` (lighter, no wav2vec2, less accurate), or Montreal Forced Aligner. For own-TTS audio, faster-whisper alone may suffice; whisperx wins on timing precision.

## Maturity and risks
26.6k stars, 181 open issues, 55 open PRs, active (releases Feb-Jun 2026). Licence BSD-2-Clause (permissive). Risks: yanked releases show regression churn (pin versions); diarization needs HF token + terms (skip); Windows CPU not specifically documented; README mentions the Whisper/pyannote model licences separately (check if ever enabling diarization).

## Verdict: ADOPT (as the caption/word-timing step).
Free, permissive, CPU-capable. Use alignment against our own script segments; pin >=3.8.4; spoken-form text for symbols.
