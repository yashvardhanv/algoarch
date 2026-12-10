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

## Not yet measured

Narration speed (Kokoro and Chatterbox), word-timestamp speed (`transcribe`, whisperx), the cost of heavy shadows and blur, and a second machine or the cloud-render options.
