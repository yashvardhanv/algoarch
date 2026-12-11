# Render benchmark (2026-12-11)

Machine: AMD Ryzen 5 3500U (4 cores, 8 threads), 5.9 GB RAM, integrated Radeon Vega graphics, Windows 11. HyperFrames 0.9.89, Node 22.23.5, ffmpeg 9.1.
Test scene: `video/lessons/_bench-dom/index.html`, a 30 s 1920x1080 30 fps DOM-and-SVG scene built like a real lesson scene (array trace with pointers and swaps, a code card with typed lines and highlights, a growing bar chart, word-by-word captions). No WebGL, no video, no audio. Re-run it with `npx hyperframes@0.9.89 render --quality draft` inside that folder.

## Results

| run | video seconds | frames | time | seconds per frame |
|---|---|---|---|---|
| whole scene, draft, one render (twice) | 30 | 900 | 14 min 0 s, 13 min 47 s | 0.93 |
| clip 0 to 3 s, draft | 3 | 90 | 25.5 s | 0.28 |
| clip 0 to 10 s, draft | 10 | 300 | 76 s | 0.25 |
| clip 0 to 15 s, draft | 15 | 450 | 123 s | 0.27 |
| 6 s clips from scenes A, B, C, draft | 6 each | 180 | 49 to 54 s | 0.27 to 0.30 |
| two 15 s halves, default quality (CRF 16), then ffmpeg join | 30 | 900 | 2 min 34 s + 2 min 27 s, about 5 min in total | 0.33 |

- **One long render slows down; short ones do not.** Rendering the whole 30 s in one go costs 3.4 times more per frame than rendering the same frames in 15 s pieces. The cause is not measured (memory growth on a 5.9 GB machine is the likely one).
- **Joining is clean.** The two halves joined with `ffmpeg -f concat -c copy` give exactly 900 frames and 30.000 s, and the frame-to-frame similarity across the seam (PSNR 51.6) matches the frames around it (51 to 56), so there is no visible jump.
- **Workers did not help.** `--workers 4` and `--workers 6` took the same time as the default; the docs say rendering falls back to one worker on a machine with 8 GB of RAM or less. Not tested: overriding that mode.
- **24 fps saved about 7%** for 20% fewer frames, so there is a fixed cost per clip. Keep 30 fps.
- The earlier WebGL scene (`video/lessons/gradient-descent`) took 16 minutes for 30 s in one render, which is the same slow-long-render effect plus the 3D cost.

## What it means

- Render each video in clips of 15 s or less and join them. At default quality that is about 10 seconds of machine time for every second of video: an 8-minute video is about 80 minutes, and the 158 lessons are roughly 210 hours. Run renders unattended in batches.
- Scenes with long static holds could be rendered as one still plus an ffmpeg hold; that is untested and could cut the cost a lot.
- The intro and outro are rendered once. Every reused component scene can also be rendered once and cached.
- Start with the highest-value lessons (waves in `docs/curriculum/animation-plan.md`) rather than all 158.

## Narration and timestamps (2026-12-11)

Test text: a 72-word paragraph about recursion, written in spoken form (`video/out/bench-audio/script.txt`, git-ignored). All commands ran through HyperFrames 0.9.89.

| step | result |
|---|---|
| Install | `python -m venv video/.venv-tts` and `pip install kokoro-onnx soundfile` took 47 s (numpy, onnxruntime, phonemizer; no PyTorch). HyperFrames finds that Python through the environment variable `HYPERFRAMES_PYTHON`. |
| Model | Kokoro-82M `kokoro-v1.0.onnx`, 310 MB, plus `voices-v1.0.bin`, 27 MB, cached in `~/.cache/hyperframes/tts`. |
| Narration speed | 72 words became 23.3 s (voice af_heart, 21.6 s for am_adam) of speech in 46.6 s total wall time after the first run (70 s including the model download): about 2 times slower than real time, so an 8-minute narration is roughly 17 minutes of machine time. |
| Speaking rate | 185 words per minute at the default speed 1.0. Teaching narration is usually slower; try `--speed 0.9`. |
| Timestamps with whisper.cpp, built by HyperFrames | **Failed**: HyperFrames tried to compile whisper.cpp and the build broke on the space in the Windows user path. |
| Timestamps with whisper.cpp, prebuilt | **Works.** Download the prebuilt `whisper-bin-x64.zip` from the whisper.cpp v1.9.2 release (7.8 MB), unzip it to `C:\whisper-cpp` (no space in the path), and set `HYPERFRAMES_WHISPER_PATH` to `C:\whisper-cpp\Release\whisper-cli.exe`. Docker is not needed (Docker Desktop is installed but its engine was not running). The `small.en` model is 465 MB. `hyperframes transcribe kokoro-af_heart.wav --engine whisper --model small.en`: 39 s for 23.3 s of audio with the model cached (about 1.7 times real time; 81 s the first time, with the download). |
| Timestamps with Parakeet | `hyperframes models install parakeet` took 73 s and a 622 MB model. `hyperframes transcribe file.wav --engine parakeet` took 18.7 s for 23.3 s of audio (about 0.8 times real time, so an 8-minute narration is about 6.5 minutes). |
| Accuracy | Both engines: 72 of 72 words identical to the script (similarity 1.0), start times monotonic. Their word start times differ from each other by 0.13 s on average and 0.34 s at most (which is more exact was not measured). Output is `transcript.json`, a list of `{id, text, start, end}`. |
| Verdict | **Parakeet first** (about twice as fast, 622 MB), **whisper.cpp as the fallback** (and the route to other languages and the larger models). |

Voice quality could not be judged by the agent; the owner listens to the two samples (Heart and Adam) and decides.
The tools are set up per session with `video/env.ps1` (`. .\video\env.ps1`). Not tested: Chatterbox and whisperx (both need multi-GB PyTorch; only if Kokoro is not good enough), narration of a full 8-minute script, `--speed` values, and the other Kokoro voices (including Hindi, French, Spanish, Japanese, Chinese ones).

## Still to measure

The cost of heavy shadows and blur in scenes, a second machine or the cloud-render options, and the render time of a real lesson video.
