# reanimate (niazmorshed2007/reanimate)

Read: GitHub repo page (README, file tree) and GitHub API metadata. Not read: individual SKILL.md / scripts source, the examples site, commit history beyond metadata. Not installed or run.

## What it is
NOT the Haskell `reanimate` library (that is an unrelated Haskell SVG-animation framework, reanimate.readthedocs.io). This is a **Claude Code skill** ("reverse-engineers any animation frame by frame, then proves the copy moves the same"). Created 2026-10-29, last push 2026-10-31 (very young), ~3.7k stars, 369 forks, 20 commits, 6 issues / 8 PRs open.

## Runtime and authoring
- Language: JavaScript/TypeScript scripts (GitHub API: language JavaScript), run on **Bun >= 1.1**, with Playwright headless Chromium and a downloaded static ffmpeg (first run ~250 MB).
- Skill layout: `skills/reanimate/SKILL.md`, `references/`, `scripts/{capture,gl,frames,compare,easing,sheet}.ts`, in-page virtual clock and GPU tracer.
- Workflow: record a reference (live site, mp4, gif, Lottie) -> write a spec (element x property: start, duration, from/to, easing, stagger) -> build the copy in CSS / Framer Motion / GSAP / three.js -> compare pixel diff (<= 2% mean mismatch for "exact") -> repeat 2 to 5 rounds.
- Usage: `npx skills add NiazMorshed2007/reanimate -g`, then `/reanimate the hero entrance on https://example.com, into components/Hero.tsx`.

## Output formats
It does not render video. Outputs are specs, code (CSS/GSAP/three.js), diff images, contact sheets, captured frames/video of the reference.

## Reusable for us
- Little for lesson production. It is for cloning web UI animations into a website, not for producing a video.
- Borrowable idea: the "capture -> spec -> build -> pixel-compare loop" and the easing-fitting scripts could help if we ever want to copy a specific reference motion (e.g. a nice code-typing effect) into a HyperFrames block. Marginal.

## Windows install and cost
README says macOS/Linux; Windows "untested". Needs Bun (installable on Windows), Chromium download. Free, no API keys.

## Licence
MIT (confirmed by API and README). README notes examples are studies of named sites, not affiliated.

## Maturity and risks
Two days of commits at time of reading, 3.7k stars (hype-driven), Windows untested, reverse-engineering third-party site animations raises copyright/brand concerns if we ship cloned effects.

## Verdict
**Ignore** for the video pipeline (possibly borrow the compare-loop idea later). Not a motion-graphics renderer, not the Haskell library.
