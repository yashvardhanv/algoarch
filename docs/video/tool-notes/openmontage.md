# OpenMontage (openmontageinc)

Read: repo front page (README summary), pipeline_defs/animated-explainer.yaml (summary), skills/pipelines folder listing. Not read: docs/PROVIDERS.md, ARCHITECTURE.md, individual skill files, tools code, issues. Fetch returns summaries; last-commit date not visible. Quoted text is short.

## What it is
Open-source "agentic video production system" that turns an AI coding assistant (Claude Code, Cursor, Copilot, Windsurf, Codex) into a studio: research -> proposal -> script -> scene_plan -> assets -> edit -> compose (-> publish). For creators/devs already using coding agents.
## Stack and authoring
Python 3.10+ (tools, pipeline, persistence), Node 22.x patched (.node-version 22.23.4) for rendering, Remotion (React) AND HyperFrames (HTML/CSS/GSAP) for composition, FFmpeg. Pipelines are YAML manifests (pipeline_defs/); each stage has a Markdown "director" skill (skills/pipelines/*: animation, avatar-spokesperson, character-animation, cinematic, clip-factory, documentary-montage, explainer, hybrid, localization-dub, podcast-repurpose, screen-demo, talking-head). Also skills/creative, core, meta (reviewer/checkpoint protocol), .agents/skills knowledge packs, 20+ JSON schemas, styles/ YAML style playbooks (Clean Professional, Flat Motion Graphics, Minimalist Diagram), Backlot live board (stages, scenes, costs).
Animated-explainer rules (from the YAML): research needs >=3 data points and 5 cited sources; proposal gives >=3 concepts with cost estimate; script word count within +-10% of target with an enhancement cue every 8-10 s and a hook-to-landing arc; scene plan max 2 consecutive same-type scenes, >=3 types; compose duration within +-5%, HyperFrames lint+validate must pass; publish stage produces SEO metadata, chapter markers, thumbnail concept. Approval gates at each stage; budget caps (default $10 total, $0.50 per-action approval; explainer default $2); 3 revisions per stage.
## Outputs
Profiles: YouTube 1920x1080 (16:9), 4K, Shorts/Reels/TikTok 1080x1920 (9:16), Instagram 1080x1080, LinkedIn, 21:9 cinematic. Burned-in or SRT/VTT captions, word-level via WhisperX; TikTok-style word captions.
## Voice, music
TTS: Piper (free, offline, zero-key default); paid optional ElevenLabs, Google, OpenAI, Azure etc. Music: Suno, ElevenLabs (paid keys) or auto royalty-free search. Free sources: Archive.org, NASA, Wikimedia, Pexels/Pixabay need free keys.
## Setup (Windows)
PowerShell recipe in README (py venv, pip install -r requirements.txt, npm install in remotion-composer, pip install piper-tts, copy .env.example). README warns of pip/certifi upgrade and a possible npm ERR_INVALID_ARG_TYPE workaround. Heavy: Python + Node + FFmpeg. Cost: "You don't need paid API keys"; paid providers about $0.15-$3 per video.
## Licence
GNU AGPLv3. Copyleft over network use: fine for internal use producing videos (output is not the code), but copying its code into our open or closed site repo would impose AGPL terms. Borrowing ideas/prompt structure is safe; copy code only into a separate tooling repo.
## Maturity
86.8k stars, 11.9k forks, 108 open issues, 277 PRs, 728 commits. Very active but large and fast-changing.
## Reusable for us
Pipeline stage design and gate checks (script length vs duration, scene-type variety, cue frequency); director-skill split; Piper as the free TTS candidate (also check it integrates with HyperFrames timing); WhisperX word captions; export bundle (chapters, metadata, thumbnail); style playbooks; batch-friendly YAML manifests; Shorts/Reels profiles for 9:16 reels; explicit supports HyperFrames as a renderer, so aligns with our stack.
## Risks
Python+Node+Remotion footprint; AGPL; many features irrelevant (avatars, cinematic, GPU video models); agent costs if it routes to paid image/video APIs; large issue backlog; Windows path is documented but untested by me.
## Verdict: BORROW IDEAS (optionally trial its explainer pipeline)
Closest match to our goal and the only one with TTS, captions, 9:16 profiles and HyperFrames support. But adopting the whole system would duplicate our working HyperFrames setup and bring AGPL and heavy dependencies. Take its stage list, gate thresholds, director-skill layout, Piper + WhisperX approach and publish bundle into our own skill set; do a throwaway trial of the explainer pipeline in a separate folder to compare quality before deciding on deeper use.
