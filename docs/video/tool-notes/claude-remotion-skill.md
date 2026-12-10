# claude-remotion-skill (haidrrrry) - research notes

Date: 2026-12-10. Verdict: BORROW IDEAS (do not adopt as a runtime).

## What I read / could not read
Read (via WebFetch summaries, not raw clone): repo landing page/README, SKILL.md, references/motion-patterns.md, references/design-rules.md, GitHub API metadata, Remotion licence/pricing/FAQ pages.
Not read: assets/theme.ts, examples/ sources, scripts/, CONTRIBUTING, the .skill zip, the demo videos. Fetch tool returns model-summarised text, so quotes below are short and exact only where shown in code.

## What it is
A Claude agent skill (folder `remotion-motion-graphics/`) that teaches Claude how to write Remotion (React/TS) motion graphics with "craft": springs, stagger, five-layer scenes, grain, captions, SFX. It is guidance + snippets, not a component library or package. Tagline idea: "Remotion is never the bottleneck - motion-design craft is."

## Runtime and authoring
Remotion (React, headless Chromium, ffmpeg). Authoring sample (pattern 1, spring entrance):
```tsx
const p = spring({ frame: frame - delay, fps, config: theme.spring.smooth });
<div style={{ opacity: p, transform: `translateY(${(1 - p) * 40}px)` }}>
```
Render: `npx remotion render src/index.ts <CompId> out/video.mp4 --codec h264 --crf 17`; frame check: `npx remotion still ... --frame N --overwrite` or ffmpeg `-ss` extraction.

## What it provides
Files: SKILL.md (workflow + 10 rules), references/motion-patterns.md (17 snippets), references/design-rules.md, assets/theme.ts, examples/ (4 compositions: profile promo, Focus Cat promo, self-fix demo, beat-synced code edit), scripts (SFX synth via Node).
The 17 patterns: premium entrance, staggered children, word-by-word reveal, background mesh, colour grade overlay, procedural SVG grain, vignette, Ken Burns, animated counter, spark/radial logo mark, exits, idle breathing, parallax, transitions, motion blur, audio+SFX sync, word-synced captions (uses `@remotion/captions` `createTikTokStyleCaptions`).
Not provided: charts, code-highlight scenes, intro/outro templates as reusable components, algorithm visualisers. Audio: SFX synth + placement rules only; no TTS/VO pipeline.

## Relation to HyperFrames
Remotion-only in code, but the value is mostly runtime-agnostic craft rules. Does not conflict (it is a skill file, nothing to install into a HyperFrames project). Snippets would need re-expressing as GSAP (spring -> `ease: "back.out"`/custom spring ease, stagger -> `stagger`, counter -> tweened object). Skill as-is would steer an agent toward Remotion, so do not load it in the HyperFrames project unmodified.

## Remotion licence (relevant if Remotion were ever used)
Sources: remotion.dev/docs/license, /license/pricing.md, /license/faq.md, LICENSE.md.
- Free: individuals; for-profit companies up to 3 employees; non-profits; evaluation. Eligibility is by "total headcount".
- Company licence ("Remotion for Creators"): $25/month per seat, for each person who makes videos with Remotion, once the company has 4+ people. FAQ: AI agents and reviewers need no seat; the people using the agents do.
- "Remotion for Automators": $0.01/render, minimum $100/month, for code that calls render APIs/CLI programmatically (prompt-to-video pipelines, `npx remotion render` automation). Note: the FAQ lists `npx remotion render` as an automation example, which is ambiguous for a solo creator; a solo individual is covered by the Free licence anyway.
- Enterprise from $500/month.
For AlgoArch as one individual/up-to-3-person company: free. Becomes paid if the team reaches 4 people. Not legal advice; confirm with the quiz.

## Windows install and cost
Copy skill folder to `%USERPROFILE%\.claude\skills\` (git clone + copy). Free (MIT). Examples need `npm install`; works on Windows via Node. Remotion itself needs Node plus Chrome Headless Shell (auto-download).

## Licence and maturity
MIT. 1.7k stars, created 2026-06-13, last push 2026-12-08, only 13 commits on main, 1 open issue, single author, social-media-oriented (Instagram link). Maintained recently but shallow history.

## Risks
Short-form/promo bias (30 s reels, hook-heavy), not long-form explainers; trusts Remotion; small commit history; "no silent video" SFX advice good but VO ducking is only prose.

## Reusable ideas (source file in brackets)
1. Mandatory render-extract-frames-inspect-fix loop before delivery, always with overwrite on stills [SKILL.md].
2. Rule set: no linear easing, entrances animate 2-3 props, stagger 3-6 frames, exits ~half the entrance time, idle breathing after 2 s, all timing derived from fps, one theme object [SKILL.md].
3. Pacing rule: something moves within 15 frames, a new visual element at least every 90 frames, hit-hold-build rhythm, at least 3 stillness moments [SKILL.md, design-rules.md].
4. Five-layer scene stack (bg mesh, assets, graphics, grade, grain+vignette); procedural SVG grain, vignette, drifting mesh as CSS-only layers, directly portable to HTML [motion-patterns.md 4-7].
5. Palette/typography rules: one hero colour, glow only the hero element, display weight 600+, tight tracking, hero size ranges, 60/30/10 [design-rules.md].
6. Audio: music bed 0.2-0.3, VO 10-15 dB above bed, SFX 2-3 frames before the visual hit, -14 LUFS / -1 dBTP target, two-pass ffmpeg loudnorm, verify with ebur128 [design-rules.md]. Highly relevant for narrated lessons.
7. Beat grid: framesPerBeat = fps*60/BPM [motion-patterns.md 16].
8. Word-synced caption pages (2-4 words, active word highlighted, 65% top for 9:16 safe zone) [motion-patterns.md 17]. Portable to HTML if given word timestamps from Whisper.
9. Animated counter with tabular-nums [motion-patterns.md 9].
10. Theme file with colours/easings/spring presets [assets/theme.ts, not read].
11. Common failure list (emoji icons, mismatched durations, system fonts) [SKILL.md].

## Verdict: borrow ideas
Do not adopt: it is Remotion-specific, promo/reel focused, and has no diagram, code or chart components. Fold items 1-9 into the project's own HyperFrames lesson skill/checklist; cheap and licence-free.
