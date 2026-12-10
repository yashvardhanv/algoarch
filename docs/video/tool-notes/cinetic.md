# cinetic (Leonxlnx/cinetic) - research notes

Date: 2026-12-10. Verdict: BORROW IDEAS (strongest source of process ideas of the three); do not adopt as runtime.

## What I read / could not read
Read (WebFetch summaries): GitHub README, skills/cinetic/SKILL.md, references/library.md, kit/src/kit file listing, GitHub API metadata, Remotion licence pages.
Not read: references/ other files (sound-design, rendering, formats, taste), kit source code, frames.mjs/sfx.mjs scripts, docs/setup.md, the demo MP4, the five worked examples, evals. The `library/` folder contents were listed only through library.md.

## What it is
An agent skill ("cinema + kinetic") that has a coding agent direct short Remotion films (launch films, teasers, UI walkthroughs, 30-60 s) with a "director's method", plus a ready Remotion kit and a 192-piece motion library, measurement scripts, and licensed sound/music catalogues. cinetic 2 is a rework.

## Runtime and authoring
Remotion (React) project scaffolded by `new-film.mjs`. Agent writes BRIEF.md and BEATS.md, then one timeline object `T` and one component per section, adapting library pieces. Library pieces are deterministic React components with common props (at, dur/speed, seed, color, ink, ground, x, y, size), sized from `useVideoConfig()`. Requirements: Node 22+, ffmpeg 6+ with ffprobe, Chromium (Remotion downloads headless shell). `CINETIC_GL=swangle` forces CPU GL rendering.

## What it provides
- Kit modules (src/kit): motion.ts, type.tsx (kinetic type), camera.tsx (3D camera), world.tsx, ui.tsx (product UI), turns.tsx (screen transitions that carry an object through a cut), imagery.tsx, gl.tsx, sound.tsx, icons.tsx, fonts.ts, plus library/.
- Library categories: type, turn, fx, camera, ui, host (rebuilt third-party screens, e.g. GitHub PR, VS Code), object, ground (backgrounds), design (typed look-preset tokens). Code-related: `TokenBlocks`, `VSCodeWindow`. Data: `StatCount`, `StepScan` (grid read row by row), `DotWave`, `BoardDrag`. No dedicated charts or diagram/algorithm pieces.
- Tools (`frames.mjs`): `sheet` (36-frame contact sheet, `--safe` margins), `still --full`, `render` (half-size preview), `strip`, `joins`, `motion` (detects pops, dead stops, hard starts, stepping), `check` (pace, holds, empty frames, crowding, ending), `library` search, `final`. `sfx.mjs` fetches sounds/music, fits music timing, writes CREDITS.md.
- Sound: Mixkit SFX (free licence), Mixkit and Kevin MacLeod (CC BY 4.0, attribution required) music, aligned to exact frames. Logos from Simple Icons (CC0), icons Lucide (ISC), fonts Inter/Geist/Newsreader/Caveat (OFL).
- Intro/outro: not as templates, but explicit rules for opening image/ending lockup (lockup at most 2.5 s, claim+lockup at most a fifth of film).
- Captions and narration: not a focus. It is a music-and-SFX film method, not a voice-over/explainer one.

## Relation to HyperFrames
Remotion-only code. The method, scripts and rubric are runtime-agnostic and could drive a HyperFrames project: contact sheets, join frames and motion measurement operate on rendered MP4/frames (ffmpeg), so the measurement scripts may be reusable on HyperFrames output with little change (unverified). Components (React) cannot be dropped into HTML; patterns can be re-expressed in GSAP/Three.js. Does not conflict if only used as a reference.

## Remotion licence conditions
README: Remotion "has a separate licence, free for individuals and companies of up to 3 people." Full terms as in the other notes: free for individuals/for-profit up to 3 people/non-profits/evaluation; $25/seat/month Creators for 4+ people; $0.01/render (min $100/month) Automators; Enterprise from $500/month; AI agents need no seat.

## Windows install and cost
`npx skills add Leonxlnx/cinetic -g -a claude-code -y` or `/plugin marketplace add Leonxlnx/cinetic` then `/plugin install cinetic@cinetic`; kit needs `npm ci`. Free. Scripts are .mjs so Windows-compatible in principle; GPU rendering has an unstable-GPU switch. Network needed to fetch audio. CC BY music needs credit.

## Licence and maturity
MIT, copyright 2026 Leonxlnx. 1.8k stars (API: 1762), created 2026-09-28, last push 2026-11-29, 1,182 commits (very fast pace for 2.5 months), 129 forks, 4 open PRs. Single author; young.

## Risks
Opinionated cinematic launch-film aesthetic (no cross-fades, always-moving, no dead holds, statement type no smaller than 64 px) that conflicts with teaching content needing held diagrams and small code text; many rules would need inverting. Sounds/music require network and attribution tracking. Fast churn (cinetic 2 rework). Remotion lock-in.

## Reusable ideas (source)
1. Document-driven pipeline: BRIEF.md then BEATS.md (story lines, one row per beat) before code; adapt to lesson: LESSON.md (concepts, misconception, analogy) then BEATS.md with narration line, visual, duration [SKILL.md].
2. Beat pacing 0.8-2.2 s for hook sections; for teaching use longer but still "new visual every N seconds" [SKILL.md].
3. Single timeline object `T` per film, one component per section, so audio alignment is one edit [SKILL.md].
4. Join/turn concept: exit of scene carries subject into next scene; tested by dumping join frames at full size [SKILL.md, turns.tsx].
5. Measurement tooling: contact sheet, strip, joins, motion analysis, check (empty frames, holds, crowding) run on the rendered file; build equivalents with ffmpeg for HyperFrames [SKILL.md, frames.mjs].
6. 20-point scoring rubric with a gate (open bug caps score at 14, 17+ needed to polish) and a required polish loop with logged fixes [SKILL.md].
7. Frame 0 is never empty; focal area kept 8% from edges; vertical re-layout not crop with type out of top 12% / bottom 20% (useful for reels) [SKILL.md].
8. Deterministic components: seed prop, no `Math.random`, sized from video config [library.md].
9. Look presets as typed token files (palette, type, radius, shadow) separate from components: design tokens for AlgoArch brand [library.md].
10. Searchable component catalogue (`frames.mjs library` by purpose/mood, `--strip` previews) so agents reuse rather than rebuild [README, library.md].
11. Sound catalogue with role names, music fitted to the main hit, CREDITS.md generated per film; use only CC0/Mixkit/own sources to avoid attribution drift [README, sfx.mjs not read].
12. Host-screen rebuilds (VS Code window, GitHub PR) as reusable "real UI" scenes; analogue for AlgoArch: code editor scene with typing, token highlighting [library.md].
13. Hard-ban list (no purple-blue gradients, no stock imagery, no invented logos/numbers) as a taste guardrail [SKILL.md].

## Verdict: borrow ideas
Do not adopt: aesthetic and runtime mismatch, Remotion licence dependency. Take the process (brief/beats files, rubric, measurement scripts, join test, catalogue of reusable components) and port to HyperFrames. Highest-value idea set of the three for building a scalable 158-lesson pipeline.
