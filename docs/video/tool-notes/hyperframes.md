# HyperFrames (heygen-com/hyperframes) - notes for 6-10 min narrated lesson videos

What was read (via WebFetch summaries; the fetcher paraphrases, it is not raw HTML): GitHub README; llms.txt and the docs index (135 pages) and catalog index (449 pages); pages: concepts/compositions, concepts/variables, concepts/data-attributes, concepts/determinism, reference/html-schema, guides/gsap-animation, guides/rendering, guides/performance, guides/voice-and-audio, guides/captions-and-recuts, guides/skills, guides/with-claude-code, guides/faceless-explainer, faq, help, packages/cli (first ~200k of 217k chars), catalog index plus catalog pages logo-brand-close and code-typing.
NOT read / gaps: the skill files themselves (SKILL.md of hyperframes, media-use, style-sampling, in the repo), prompting/captions-catalog, prompting/design-systems, studio pages, guides/frame-sources, guides/4k-rendering, motion-blur, the "Scenes & demos" catalog (93 pages), the last ~17k chars of the CLI page (lambda/cloud). Transcript JSON schema is not documented in any page I read. No hands-on run.

## 1. What it is
HeyGen open-source (Apache 2.0) "Write HTML. Render video. Built for agents." A composition is an HTML file; timed elements use `data-*`; GSAP (or other seekable runtime) animates; headless Chrome seeks and captures every frame, ffmpeg encodes. ~98k stars, 8.9k commits, very active (docs state Node 22.19+ and FFmpeg required). Packages: `hyperframes` CLI, core, engine (Puppeteer+FFmpeg), producer, studio, player, shader-transitions, aws-lambda, gcp-cloud-run.
Cost: framework, CLI, skills, local renders free, no account. HeyGen-hosted extras (voices, 10k-track music, cloud render) need key/plan; Studio Free plan; Pro $25/mo. Local export unlimited on all plans.

## 2. Composition contract (key lines)
- Root: `data-composition-id` (unique, must equal timeline registry key), `data-start="0"`, `data-width`, `data-height`, usually `data-duration` (compiler reads it before scripts; scripts/variables cannot override). Default 30 fps; `data-fps` exists.
- Timed elements: `class="clip"`, `data-start` (seconds, or a clip id: `data-start="intro"` = after intro ends; `"intro + 0.5"`, `"intro - 0.5"`), `data-duration`, `data-track-index` (editor lane only; render ignores it; use CSS z-index).
- Timeline: `gsap.timeline({ paused: true })`, then `window.__timelines["<composition-id>"] = tl`. Use explicit positions, prefer `fromTo()`, animate transforms/opacity, never `Math.random()`, `Date.now()`, rAF, or mid-render fetches (determinism page). Never call play/pause/currentTime on media; never script clip visibility.
- Do NOT add a nested composition's timeline to the parent's timeline: "HyperFrames maps the parent playhead into the nested scene."
- Compositions with no timeline need `data-no-timeline`, else 45 s player-ready wait on every render (lint code `missing_data_no_timeline`).
- Fonts: for script-created text call `document.fonts.load(...)` before building tweens; register timeline only after async build finishes.
- Limits: composition HTML over 16 MB, >64 MB of mounts, >10,000 mounts, >100,000 copied elements => `COMPOSITION_TOO_LARGE`; compile timeout 10 min (env `HYPERFRAMES_COMPILE_TIMEOUT_MS`). Move assets to files, not data URIs. No documented nesting-depth limit.

## 3. Structuring a 6 to 10 minute lesson (recommended; partly inference)
Recommended: **one root `index.html` + one sub-composition file per scene, one GSAP timeline per scene (local time), no global mega-timeline.**
- Root holds only: scene hosts, narration `<audio>`, music `<audio>`, persistent brand layer (progress bar, watermark), captions host.
- Each scene is `compositions/scenes/NN-slug.html` (`<template id="NN-slug-template">` + `data-composition-id="NN-slug"` + own script registering `window.__timelines["NN-slug"]`). Host: `<div data-composition-id="NN-slug" data-composition-src="compositions/scenes/NN-slug.html" data-start="..." data-duration="..." data-track-index="1">`.
- Timing inside a scene is local (host at 10 s, inner element at 2 s => 12 s global). `data-playback-start` trims into a scene.
- Chain scenes with clip-id start refs (`data-start="scene-03"`; `"scene-03 - 0.4"` for crossfade overlap) so changing one scene's duration shifts the rest automatically. Durations must be known (explicit `data-duration`).
- Paths resolve from the PROJECT ROOT, not the referencing file. Script-built asset URLs need `window.__hyperframes.assetUrl("path")` (path relative to the composition file) unless they are project-root paths.
- Render/preview one scene alone: `npx hyperframes render -c compositions/scenes/03-x.html --draft` (docs: "reuses the mount from index.html"). This is the key to fast iteration: 30-60 s scenes, not 8 min.
- Whole-film HTML must stay under 16 MB / mount limits: 40 scenes x small templates is fine; keep Shiki token blobs and images in separate files.
- Keep ids unique across the assembled project (audio rule), so prefix element ids with the scene slug.

## 4. Syncing scenes to narration and word timestamps
Documented pieces:
- TTS: `npx hyperframes tts --text-file script.txt --voice <id> --speed 1.0 --output speech.wav` (local Kokoro, free; `--list` shows voices). HeyGen voices need a key. Alternatively our own narration file.
- Transcribe: `npx hyperframes transcribe narration.wav [--engine parakeet|whisper] [--model small.en] [--language en] [--to srt|vtt] [--json]` gives timed words (free, local; needs whisper-cpp for whisper engine; on Windows from github.com/ggml-org/whisper.cpp releases per the PDF). Accepts existing .srt/.vtt. Format of the word JSON not documented in pages read; inspect the file produced (expected per-word start/end).
- Audio: `<audio src="narration.wav" data-start="0" data-volume="1">`; `data-media-start` trims; `data-fade-in/out`; music `loop` attr; music auto-ducks under narration.
Recommended pipeline (inference, build ourselves):
1. Script per scene -> TTS per scene (or per lesson) -> `transcribe` -> `words.json`.
2. A small Node script maps scene boundaries (from script markers) to word times and writes `scenes.json` (`start`, `duration` per scene, plus cue words with timestamps).
3. A generator (or the agent) writes host divs with those `data-start`/`data-duration`, and scene templates read cues via `data-variable-values` / `getVariables()` (e.g. `{"cues":{"pivot":12.4}}` as scene-local seconds) so animations fire on spoken words ("when I say 'pivot'"). Keep animations as GSAP tween positions computed from the cue values, built before registration.
4. Render narration as ONE continuous audio track at root; scene durations derive from it, so audio never drifts. Add 0.3 to 0.5 s tails between scenes.
- Captions: after cutting/finalising audio, transcribe then render a catalog caption component (e.g. Pill Karaoke, Highlight, Clip Wipe, Word-Sweep Highlight "driven by one scalar for voiceover sync"). Caption before cutting drifts (docs warning).

## 5. Reusable intro/outro and brand kit
- Variables: declare on root `<html data-composition-variables='[{"id":"accent","type":"color","label":"Accent","default":"#..."}, ...]'>`; types string, number, color, boolean, enum, font, image. Bind with `data-var-text`, `data-var-src`, CSS `var(--accent)`, or `window.__hyperframes.getVariables()`. Sub-composition instances take `data-variable-values='{...}'`. CLI: `render --variables '{...}' | --variables-file f.json | --batch rows.json --output "renders/{name}.mp4" --strict-variables`. Variables change content only, not size/fps/duration/codec.
- Catalog `logo-brand-close` (component): `npx hyperframes add logo-brand-close` -> `compositions/components/logo-brand-close.html`; variables `wordmark, tagline, url, accent(green|blue|violet), exit(none|fade|up)`; takes duration from host; ~2.6 s intro then still hold. Also blocks `logo-outro` (piece-by-piece logo assembly) and `yt-logo-intro` (logo stamp + title). Our outro should be a copy of one of these, re-skinned via `--brand`, `--accent`, `--fg`, `--bg`, `--font-*` CSS variables.
- Recommended layout: `brand/` (tokens.css with CSS vars, fonts/*.woff2, logo.svg, sfx/), `compositions/brand/intro.html`, `outro.html`, `lower-third.html`, `chapter-title.html`, `concept-card.html`, `code-block.html`, `complexity-chart.html`, each variable-driven; scenes mount them with per-instance `data-variable-values`. Same intro/outro files in every lesson (copy or git submodule/shared folder) => identical brand; per-lesson only `title`, `lesson number`, `topic accent`.
- Fixed intro/outro could be rendered ONCE to MP4 and included as `<video>` clips in every lesson to save render time (intro/outro pixels never change). Recommended since our renders are slow; trade-off: loses per-lesson variables unless pre-rendered variants.

## 6. Catalog (installed via `npx hyperframes add <name>`, `npx hyperframes catalog --type block|component --tag --query`)
- Code (12): code-typing (Shiki token JSON, 5 s 1080p, JS sample, other languages need pre-tokenised data, speed `PER`=0.028 s/char), code-diff, code-highlight (highlight sweep one line), code-morph, code-scroll, code-3d-extrude, code-particle-assemble, code-shader-dissolve, terminal-simulator, VS Code-style code-snippet-dark-2026 / dark-modern, apple-terminal-pro. Very relevant (algorithm steps: highlight, diff, morph).
- Captions (17): pill-karaoke, highlight, clip-wipe, kinetic-slam, editorial-emphasis, weight-shift, glitch-rgb, neon-glow, particle-burst, etc. plus mk-callout-highlight.
- Lower thirds (11): lt-clean-bar, lt-dark-card, lt-accent-underline, lt-soft-pill, lt-stack-bars, lt-kicker-name, lt-side-rule, lt-mask-reveal, etc.
- Titles/typography (~60): headline-slam, per-word-rise, line-by-line-slide, kinetic-center-build, hw-write-title, logo-brand-close, morph-text, scramble-reveal, matrix-decode...
- Transitions: 14 shader (cinematic-zoom, whip-pan, flash-through-white, glitch, light-leak, sdf-iris, cross-warp-morph...) via `@hyperframes/shader-transitions` (WebGL; slow on our CPU); 17 CSS families (push, cover, blur, dissolve, grid, scale, radial...) cheap.
- Blocks (47): flowchart / flowchart-vertical (animated decision tree), count-up stat card (mk-progress-stat), specs checklist, waveform, hand-drawn pipeline/speech bubble/sketched frame, backgrounds (mesh gradient, aurora, starfield). Also Data (charts), Cursors, Carousels, Camera, 3D, "Scenes & demos" (93, not read).
- Rule: prefer CSS/SVG/GSAP blocks; avoid shader/WebGL/3D/particle ones for bulk lessons (render cost).

## 7. Skills
Core set (`npx skills add heygen-com/hyperframes` -> Core Skills, or `npx hyperframes skills update`; Claude Code plugin: `claude plugin marketplace add heygen-com/hyperframes` then `claude plugin install hyperframes@hyperframes`; restart session). Core: `/hyperframes` (read-first: render contract + work loop), `/hyperframes-cli`, `/hyperframes-registry` (the ~450 catalog), `/media-use` (music, sfx, images, icons, logos, voiceover, transcripts, cutouts; HeyGen or free local tools; mixes audio), `/reverse-any-video`, `/style-sampling` (Pro: five styles - Collage Explainer, Finance Explainer, Animated Science Explainer, 3D Brand Explainer, 3D True Crime; needs HyperFrames Pro, not free). On demand: figma, slideshow, remotion-to-hyperframes. Docs say for a longer story film Claude first offers three storylines.

## 8. Studio / CLI
- `npx hyperframes init|preview|lint|check|snapshot|render|add|catalog|compositions|doctor|transcribe|tts|benchmark|skills|auth|share|info`. `lint` (structure), `check` (browser audit: layout overflow, contrast, motion, media; `--safe-zone tiktok|reels|shorts|standard`, `--caption-zone`), `snapshot --at 0,0.6,2.9` PNG frames (`.hyperframes/artifacts/snapshots/`), `preview` port 3002, `benchmark` to tune workers.
- Studio: browser editor (via `preview`) and desktop app (Windows 64-bit installer, free); canvas/timeline editing, captions, variables panel, brand kits, share review links. Optional for us; agents mostly use CLI.
- Prompting guidance (explainer page): "One idea per scene" is the biggest quality lever; say "~60 seconds" because narration decides runtime; name colours; state whether script must be word-for-word.

## 9. Rendering on a CPU-only Windows machine
Facts (docs): render = Chrome seek + screenshot per frame + ffmpeg. Flags: `--quality draft|looks(default, CRF16)|high`, `--fps` (1-240, default 30 or data-fps), `--resolution`, `--workers/-w` (auto 1-24, each worker is a separate Chrome ~256 MB), `--low-memory-mode` (auto <= 8 GB RAM; 1 worker), `--max-concurrent-renders` (2), `--gpu` (off), `--browser-gpu` auto, `--docker`, `--crf`, `--video-bitrate`, `--max-bitrate`, `--keyframe-interval`, `--format mp4|mov|webm|gif|png-sequence|hls`, `--frames-cache-dir`, `--protocol-timeout` (300000 ms), `--batch --batch-concurrency`, `--variables`. Raw frames on disk ~25 GB per minute at 1080p30 (need free disk; doctor fails under 2 GB cache). `HF_SEGMENT_FRAMES` (default 3000) for segmented capture; there is NO local chunk-render flag (chunking exists only in `lambda render --chunk-size`). Windows: BeginFrame capture opt-in `PRODUCER_WINDOWS_BEGINFRAME=true`; WSL2 usually falls back to slow software WebGL, so run from PowerShell on a Windows drive. FAQ benchmark: 300-frame 1080p comp = 9.8 s, 25 s with one expensive CSS declaration. Docs themselves say 4K ~4x slower, 60 fps doubles time.
Tips (docs + inference):
1. Author with DOM/SVG/CSS + GSAP transforms/opacity; avoid large `backdrop-filter`, `filter: blur`, many shadows, grain overlays, WebGL/Three.js (our measured ~16 min per 30 s of WebGL; motionmaxxing README says WebGL 7 to 11 fps). Reserve 3D for few short scenes, or pre-render them once to clips/PNG sequences and reuse.
2. Iterate with `--quality draft` and `snapshot`/`check` at key frames; full render once per scene.
3. Render per scene (`-c compositions/scenes/N.html`), cache each scene's MP4, concatenate with ffmpeg (concat demuxer for same-codec, `-c copy`) and mix narration/music in the final step. This turns a 10 min film into resumable chunks and enables local parallelism manually (2 concurrent renders) - recommended workaround since no local chunk flag. Caveat: cross-scene transitions then need handles or be rendered in a thin "bridge" composition.
4. Pre-size images to delivery dimensions (3840x2160 sources are plenty for 1080p). Use woff2 local fonts.
5. Run `npx hyperframes benchmark` once to choose workers; keep workers <= physical cores and RAM/0.4 GB. Close other Chrome instances. Set `--frames-cache-dir` on a fast disk with 30+ GB free.
6. Lower fps to 24 or 30 (never 60). Whiteboard/explainer motion looks fine at 30.
7. Render intro/outro once and reuse as video clips.
8. Cloud: Lambda/Cloud Run distributed rendering exists (multi-minute videos) but costs money and is SDR only; not recommended initially.
9. Fail fast: `lint`, `check` before every render; add `data-no-timeline` where no GSAP to avoid the 45 s wait per render.

## 10. Known limits / risks
- Local rendering is serial-ish and CPU heavy; no documented local chunking; long WebGL renders are slow.
- Docs cover few Windows specifics; transcript schema undocumented in pages read; Remotion-style per-frame React is not supported (HTML only).
- Determinism: render differs from preview if fonts/remote media vary; remote fetches mid-render are forbidden. Motion blur is the non-deterministic exception across workers.
- Pro-gated: `/style-sampling`, HeyGen voices/music catalog, cloud exports. Free alternatives: Kokoro TTS, Parakeet/Whisper, Openverse/own music, local rendering.
- Fast-moving project (98k stars, daily changes): pin the CLI version (`npx hyperframes@<ver>`) and re-run `skills check` deliberately.
- Plugin names: docs use `/hyperframes:hyperframes` with the plugin and `/hyperframes` with standalone skills.

## Verdict
**Adopt** as the sole renderer, with an architecture of per-scene sub-compositions, variable-driven brand components, local TTS/transcribe, DOM/SVG-first (no WebGL for routine scenes), per-scene rendering plus ffmpeg concat.
