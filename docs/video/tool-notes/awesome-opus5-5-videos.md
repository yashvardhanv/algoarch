# awesome-opus5-5-videos (yihui-dev)

Read: repo front page (README summary via fetch tool), prompts/ folder listing. Not read: individual prompt files, data/videos.json, Skillry site, git history (last-commit date not visible; README says latest update 2026-10-12). Fetch tool returns summaries, not raw text, so details are second-hand.

## What it is
A curated list of viral videos made by asking Claude Opus 5.5 to write the animation as code (HTML, Canvas, SVG, Three.js, GSAP), with the prompt behind each. Not software. For people who want prompt inspiration.
Key line: "Every video here was made by asking Claude Opus 5.5 to write the animation as code."
## Contents
703 prompts in prompts/ (one md per prompt, named handle-number.md) plus data/videos.json; 418 have a live remake on Skillry; ~100 highlighted remakes. Sections: Motion graphics (58), Explainers (16), 3D scenes (14), Games and interactive (12), Latest prompts (30). Tree: data/, prompts/, LICENSE, README.md.
## Authoring / outputs
Copy prompt, ask for a single HTML file, then screen-record the page. No renderer, no defined formats, no 16:9/9:16 handling, no TTS, captions, music or batch tooling.
## Reusable for us
Prompt wording for explainer and 3D scenes (algorithm visualisations, data-structure animations); proof that single-file HTML+Canvas/Three.js works, which matches HyperFrames. Some prompts are partial (README admits it).
## Setup / cost / licence
Nothing to install; free. Licence MIT for the list, but videos and prompts belong to their creators (credit and takedown via issues) so do not copy prompts verbatim into a commercial channel without care.
## Maturity
17.5k stars, 1.9k forks, 11 open issues, 3 PRs, only 10 commits (a data dump, not an engineered project).
## Risks
No pipeline; prompt quality uneven; screen-recording is not deterministic (HyperFrames is better); creator copyright.
## Verdict: IGNORE as a tool, mine lightly for ideas
Browse the Explainers and 3D scenes prompts for visual styles to prompt our own HyperFrames scenes; nothing to adopt.
