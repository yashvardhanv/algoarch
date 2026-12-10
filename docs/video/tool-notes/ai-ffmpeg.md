# ai-ffmpeg (woniu9524) - tool notes

Researched 2026-12-10. Read: README, src/app/api/generate/route.ts (summary), src/lib/ffmpeg/index.ts (summary), GitHub API metadata, file tree. NOT read: UI components, doc/ translations, CHANGELOG, tests.

## What it is
A Next.js 14 web app: upload a video in the browser, describe the edit in plain language, an LLM returns a single ffmpeg command + description, ffmpeg.wasm runs it locally (no upload). Aimed at non-experts doing small jobs (compress, trim, convert, speed, extract audio).

## Use / install (Windows)
`git clone`, `pnpm install`, copy `.env.example` to `.env.local` (`copy` in cmd), `pnpm dev`. Needs Node + pnpm. Env: `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `AI_MODEL` (default gpt-3.5-turbo; README says a small Qwen coder model suffices). Any OpenAI-compatible endpoint works, including a local one.

## Costs / licence / maturity
- Paid LLM key unless you point at a free/local endpoint; wasm core fetched from unpkg at runtime.
- Licence: NONE declared (API license=null; README badge has a placeholder link). Default copyright: do not copy code into AlgoArch. Reading ideas is fine.
- 81 stars, 41 commits, created 2024-11-30, last push 2024-12-14: abandoned for ~2 years, one-person hobby project. No Claude Code skill, no CLI.

## Risks
- Generated commands are only soft-constrained by the prompt; no validation. Prompt injection possible via user text. Runs in-browser wasm so blast radius is small.
- ffmpeg.wasm: single-threaded and slow, in-memory, one input only (rewrites first `-i`), output must be last token. Unusable for 10-20 minute 1080p lessons or concat of intro/main/outro with multiple inputs.
- Nothing posts anywhere. No auto-posting risk.

## Useful for AlgoArch
Almost nothing as a tool. Claude Code already writes ffmpeg commands and the native Windows ffmpeg (FFmpeg 9.1 on machine) is far faster than wasm. Only transferable idea: prompt shape "return only JSON {command, description}, input filename given, output last" and have the agent dry-run/validate before running; and the lesson that LLM-written ffmpeg needs checking with ffprobe.

## ffmpeg recipes (NOT from this repo; written from general ffmpeg knowledge for AlgoArch, verify on a sample before batch use)
Use `ffmpeg -hide_banner`; quote paths with spaces; on Windows `subtitles=` filter paths need `C\\:/dir/file.srt` escaping, so run from the file's folder with relative names.
1. Cut a reel by timestamps (re-encode, frame accurate): `ffmpeg -ss 00:03:12 -to 00:04:05 -i lesson.mp4 -c:v libx264 -crf 18 -preset medium -c:a aac -b:a 192k -movflags +faststart clip.mp4`
2. 16:9 to 9:16 centre crop: `-vf "crop=ih*9/16:ih,scale=1080:1920"`. Slides/code usually need more than a crop (text is cut off). Better: blurred-background fit: `-filter_complex "[0:v]split[a][b];[a]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=30:5[bg];[b]scale=1080:-2[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2"`. Alternatively re-render each reel natively in 9:16 via HyperFrames (recommended for code text legibility).
3. Burn captions: `-vf "subtitles=clip.srt:force_style='FontName=Arial,FontSize=14,Bold=1,Outline=3,Alignment=2,MarginV=300'"` (FontSize is relative to a 288px-tall script by default; tune on a test clip; Alignment=2 bottom centre; MarginV keeps above the platform UI). Word-by-word karaoke needs an .ass file (generate from Whisper word timestamps).
4. Loudness normalise to about -14 LUFS (YouTube/social): two-pass `loudnorm`: pass 1 `-af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null -`, pass 2 feed measured_I/LRA/TP/thresh/offset with `linear=true`. One-pass `-af loudnorm=I=-14:TP=-1.5:LRA=11` is acceptable for speech.
5. Concat intro + main + outro: if all share codec/resolution/fps/audio rate, use the demuxer: list file `file 'intro.mp4'` / `file 'main.mp4'` / `file 'outro.mp4'`, then `ffmpeg -f concat -safe 0 -i list.txt -c copy out.mp4`. If not identical (usual case), normalise each first (`scale=1920:1080,fps=30,format=yuv420p`, `-ar 48000 -ac 2`) or use the concat filter: `-filter_complex "[0:v][0:a][1:v][1:a][2:v][2:a]concat=n=3:v=1:a=1[v][a]" -map "[v]" -map "[a]"`.
6. Check results: `ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of default=nw=1 file.mp4`. Fade audio at cut ends: `-af "afade=t=in:d=0.05,afade=t=out:st=<dur-0.1>:d=0.1"` to avoid clicks.
7. Platform export: H.264 High, yuv420p, AAC 48k, `+faststart`, 1080x1920 30fps for Shorts/Reels (Shorts up to 3 min as of recent policy: verify).

## Verdict: IGNORE
Unlicensed, stale since Dec 2024, browser wasm cannot handle our batch/long files, and Claude Code with native ffmpeg does this better. Keep the recipes above (our own) in the pipeline docs instead.
