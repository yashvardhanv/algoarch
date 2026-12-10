# video-shotcraft (Vincentwei1021)

Read: repo front page, SKILL.md (summary), references/ folder listing. Not read: individual shot cards, demos source, template, references/pipeline.md and final-review.md in full, issues. Fetch returns summaries, so details are second-hand. Last-commit date not visible.

## What it is
An agent skill (Claude Code and Codex) that builds product-promo films. Says it "is not a video generator": code draws every frame from your real screenshots and copy. Aimed at people promoting web/desktop products.
## Stack and authoring
Remotion (React) + Node/npm; ffmpeg/ffprobe for frame QA; puppeteer for page capture; uv + Python only for BGM beat analysis. Each shot is a React component. 124 shot recipe cards (150 shots) in references/shots/, tested implementations in demos/, runnable template (Ink Press promo) in template/, reusable components in assets/, a Motion Workbench browser editor, optional JianYing (CapCut CN) export, optional Upload-Post publishing.
Workflow: choose mode (template / autonomous / co-creation) -> product understanding -> visual direction + styleframe -> shot mapping -> storyboard -> capture and build -> sound design and review.
## Outputs
MP4 1920x1080, 30 fps, h264 with music and SFX; project source. No 9:16 mentioned.
## Reusable
- Process rules worth copying: shot cards as a shared motion vocabulary; storyboard skeleton then cards per beat with timing, captions, transitions, sound cues; one effect per shot; pacing favours holds; deterministic rendering (no Date.now/Math.random, seeded random); stills per shot then full-render frame checks; review by a fresh-context subagent, not the maker.
- Sound: Freesound SFX scripts (no key), beat-sync doc, sound-design doc.
- aesthetic-rules.md, final-review.md are good templates for our own checklists.
- Shot code is Remotion/React, so not directly portable to HyperFrames; port the ideas, and only the GSAP/CSS logic if any.
## Windows / cost
Tested on macOS; Windows not covered (JianYing installers "win untested"). Free; Remotion is free for individuals/small teams, paid licence for larger companies. No narration/TTS, no explainer/educational focus (product promos).
## Licence
Apache-2.0 code; Freesound clips under their own licences (CC BY credits); BGM separate attribution files.
## Maturity
26.3k stars, 2.4k forks, 8 issues, 4 PRs, 156 commits.
## Risks
Wrong genre (promo, not narrated teaching); Remotion not our stack; no voice; sponsor/reseller ads in README; Remotion licence if AlgoArch becomes a company.
## Verdict: BORROW IDEAS
Not adoptable (Remotion, promo-oriented), but its shot-card library, storyboard format, determinism rule, QA loop and independent-reviewer step map neatly onto an AlgoArch HyperFrames skill; copy the structure, rewrite the content for algorithm lessons.
