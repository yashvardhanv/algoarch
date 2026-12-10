# librosa - tool notes

Researched 2026-12-10. READ: GitHub README, PyPI page, docs install page. FAILED to fetch: the beat_track docs page (404 for the URL tried) and no dependency list was reachable. Anything about specific functions below (onset_detect, rms, beat_track, effects.trim, loudness) is from my general knowledge of librosa, NOT verified from the pages I read.

## What it is
"A Python library for audio and music signal processing" - foundational MIR algorithms (STFT, MFCC, onset/beat tracking, tempo, spectral features, effects, time-stretch). ISC licence (permissive). 9.9k stars, 1.3k forks, 37 open issues, 2 open PRs, 3,696 commits. Versioning EffVer.

## Install and versions
- `pip install librosa` (or conda-forge). PyPI: 1.0.1 released 2026-11-12 and requires Python >=3.12 (!); 1.0.0 2026-08-11; 0.11.0 2025-03-11; 1.1.0rc0 2026-12-08. Our Node 22/Python 3 box: confirm Python >=3.12 for librosa 1.x, otherwise `librosa==0.11.0`.
- Chatterbox pins librosa==0.11.0, so share nothing: separate venvs.
- Dependencies (not read; from memory): numpy, scipy, numba, soundfile, soxr, audioread, scikit-learn, pooch, lazy_loader, msgpack. numba brings llvmlite (Windows wheels exist). MP3 decode goes via soundfile (libsndfile>=1.1) or ffmpeg/audioread; we should convert to wav with ffmpeg first anyway.
- CPU only; no models, no downloads except optional example data.

## What is useful for AlgoArch vs overkill
Useful, small:
- Loudness/envelope: `librosa.feature.rms` gives a frame-level RMS envelope of the narration - drives voice-activity gating for ducking (music gain = low where RMS above threshold, with attack/release smoothing). But ffmpeg does the same in one line with `sidechaincompress` (or `volume` with an envelope) and is more robust; ducking in ffmpeg is the better choice.
- Silence trimming: `librosa.effects.trim` / `effects.split` to strip silence at TTS chunk edges and find pauses. Replaceable with ffmpeg `silenceremove`/`silencedetect`, or numpy.
- Onset detection (`onset.onset_detect`) on a music bed: find transient times to snap scene cuts to, if we want cut-on-beat. Beat tracking (`beat.beat_track`) returns tempo and beat frames; usable to align intro/outro stings or reel cuts to the music. Educational explainer videos rarely need this; narration pacing matters more than beats. Pick a royalty-free loop with known BPM and compute cut grid arithmetically instead.
Not needed: MFCC, chroma, pitch tracking, time-stretch (maybe to fit music to length, but ffmpeg `atempo` or just loop/fade), key detection.
Loudness normalisation: librosa does NOT do LUFS. Use pyloudnorm (comes with Chatterbox) or ffmpeg `loudnorm` to -14/-16 LUFS.

## Risks
Heavy-ish dependency chain (numba/llvmlite, scipy, sklearn) for little gain; the Python >=3.12 floor in 1.x; JIT warm-up delay. Maintenance healthy (releases Aug, Nov, Dec 2026).

## Verdict: BORROW IDEAS (skip as a dependency by default).
Use ffmpeg (sidechaincompress, silencedetect, loudnorm) for ducking, trimming and normalising. Add librosa only in an optional script if we decide on beat-synced cuts or want an RMS envelope to drive animations (e.g. audio-reactive waveform visuals), in which case install in its own venv.
