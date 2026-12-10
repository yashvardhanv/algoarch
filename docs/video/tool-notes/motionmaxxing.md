# motionmaxxing (Tejashmakwana/motionmaxxing)

Read: GitHub repo page (README, tree summary) and GitHub API metadata. Not read: SKILL.md body, references/*.md, runtime/motion.js source, library/moments.jsonl, docs/limits. Not installed or run. Claims below are the README author's, unverified.

## What it is
An agent skill (Claude Code or any agent that reads SKILL.md) that pushes AI-made motion videos from "slop" toward "motion-designer" quality: ~150 designer rules distilled from 53 analysed professional films, 12 measured eases, 25 "slop patterns" to avoid, a 716-row precedent library. Topics include `gsap` and `hyperframes`. Created 2026-10-06, 2 commits, ~2.1k stars, "Early release". Author is also behind FinalMotion (finalmotion.video).

## Runtime and authoring
- Output `film/index.html` built on its own `runtime/motion.js` (a thin layer over GSAP, seek-safe, 12 named eases such as `softLand`, `snapSettle`; `hero3d` Three.js objects vendored; `native-ui` iOS-style components).
- Own renderer `scripts/render.mjs`: deterministic frame-by-frame Chrome + ffmpeg (same idea as HyperFrames, separate implementation).
- 10-step protocol: toolbox check; capture brand; define "one true thing"; find the idea; storyboard/timing; script+voice (optional ElevenLabs); build hardest beat first; render and inspect with scripts; sound to picture; deliver.
- Quality gates: G0 render valid, G1 text readable (by eye), G2 max 3 consecutive flat frames, G3 end hold <= 1.4 s and final shot <= 25%, G4 one hero per frame (by eye), G5 no page-chrome/deck layouts (lint.mjs).
- Tools: `sync.mjs` (word timings -> frames), `mix.py` (-14 LUFS / -1 dBTP), `look.py` (contact sheet), `lint.mjs`, `blind_review.py`.
- Code sample style: HTML + GSAP timeline via Motion runtime (no sample read in detail).

## Output formats
`final.mp4`, editable `index.html`, `STORYBOARD.md`, `NOTE.md` (provenance and gate numbers).

## Reusable for us
- Mostly marketing/brand-film oriented (launch films, kinetic type stings), not 6-10 min educational explainers.
- Borrow: (a) the quality-gate idea (flat-frame check, end-hold limit, one hero per frame, lint for deck-like layouts) as a checklist for our own agents; (b) "slop" anti-pattern list; (c) `sync.mjs` / `mix.py` loudness targets (-14 LUFS, -1 dBTP) which match YouTube; (d) hardest-beat-first rule; (e) named eases (softLand etc.) as GSAP custom eases in our brand kit.
- Its own renderer duplicates HyperFrames, so adopting it would fork the stack. Its README itself says WebGL renders run ~7 to 11 fps (matches our slow WebGL experience).

## Windows install and cost
Needs Node 22+, Python 3, ffmpeg, Google Chrome; `install.sh` is bash (use Git Bash). Free; ElevenLabs key optional (paid). Windows not mentioned as tested.

## Licence
Apache-2.0 for the skill. Bundled GSAP is GreenSock Standard (free but not open source; fine for our use, note terms), Three.js MIT, opentype.js MIT, Inter OFL. See NOTICE.

## Maturity and risks
Very new (2 commits), self-reported metrics, single-rater A/B ("a signal, not a benchmark"), possible overlap and conflict with HyperFrames skills in one agent context, large skill text eats context.

## Verdict
**Borrow ideas** (gates, slop list, eases, loudness targets, hardest-beat-first). Do not adopt as the pipeline.
