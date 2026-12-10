# remocn (Remocn/remocn) - research notes

Date: 2026-12-10. Verdict: BORROW IDEAS (plus use as a design/idea catalogue); do not adopt as the runtime.

## What I read / could not read
Read (WebFetch summaries): GitHub README, remocn.dev/docs, remocn.dev/llms.txt, /docs/captions page, GitHub API metadata, Remotion licence pages.
Not read: individual component source files, the plugin's SKILL.md under plugins/remocn, CLAUDE.md, the MCP server, the templates' sources, remocn.dev/llms-components.txt (full list, linked but not fetched), the demo MP4, Remocn Studio. Counts below are as stated on the docs pages.

## What it is
A shadcn-style registry of 935 MIT Remotion components, shipped three ways: Claude Code plugin (also Codex/Cursor/Copilot), agent skill, and a hosted read-only MCP server (`https://remocn.dev/mcp`; tools search_components, get_component, plan_video, preview_component; no auth, does not render). Components are copied into your project via the shadcn CLI (no runtime dependency). Companion macOS-only Remocn Studio (free, open source). Aimed at product demos, launch/changelog/feature videos, not teaching.

## Runtime and authoring
Remotion only. Workflow via `/remocn:video <brief>`: brief -> storyboard (pauses for approval) -> install components -> compose -> visual check -> hand-off, output `src/videos/<slug>/index.tsx`.
```bash
npx shadcn@latest add @remocn/caption-karaoke
npx remotion add @remotion/captions
```
```tsx
import { CaptionKaraoke } from "@/components/remocn/caption-karaoke";
export const Subtitles = () => <CaptionKaraoke captions={captions} />;
```
Scenes joined with standard `TransitionSeries` + `fade()`/`linearTiming`. Render: `npx remotion render <slug>`.

## What it provides (counts from docs)
Typography 256; Numbers/stats/charts/maps 124 (bar, bar race, line, donut, sankey, counters, countdowns); Product Scenes 66; Logo Stings 45; Transitions 59 (41 TransitionSeries presentations + 18 self-contained: Zoom Blur, Whip Pan, Push Through, Glitch Cut, Light Leak, Iris Wipe, Page Turn, Pixel Sort); Shaders 59 (WebGL); Captions 31 (word highlight, karaoke fill, blur-in, bounce, drop, handwriting, knockout; read `Caption[]`; props captions, combineTokensWithinMilliseconds, holdMs, fontSize, color); Ui 42; Ui Blocks 33 (code editors, layouts, charts, workflow visuals); Motion Graphics 21; Graphic Looks 13; Social 18; Media & Collage 10; Camera & Physics 9; Effects 11; Filters 10; AI 6 (chat composers, CLI screens); Layout 4; Compositions 3; Templates 5 (Release Teaser, Brand Guidelines, Workflow Console, Product Showcase, Order Flow; guides for 35 s launch, 25 s changelog, etc.); animated icons gallery.
Audio: weak. Docs say recipes produce silent videos and recommend a music bed; caption timing syncs via a transcript array (Whisper, ElevenLabs or SRT). No intro/outro system beyond logo stings and templates. No algorithm/data-structure visualisation components.
Craft rules in skill: bans glow halos, gradient text, decorative caps, more than one accent colour, simultaneous entrances, `Math.random()`, invented props.

## Relation to HyperFrames
Remotion-only; components are React/TSX using `useCurrentFrame`, so not directly usable in HTML+GSAP. Ideas port well (caption styles, transitions, number/chart behaviours), code does not. Using it means switching or running a parallel Remotion pipeline, which breaks reuse of the existing gradient-descent HyperFrames project. Shaders (WebGL) and camera/physics could be recreated with Three.js in HyperFrames.

## Remotion licence conditions
Same as in claude-remotion-skill.md: free for individuals, for-profit companies up to 3 people, non-profits, evaluation; otherwise $25/seat/month (Creators) or $0.01/render with $100/month minimum (Automators); Enterprise from $500/month. Remocn's own MIT licence does not override Remotion's; README says "Remotion keeps its own license". Remotion appears among Remocn's sponsors.

## Windows install and cost
Claude Code: `/plugin install remocn --marketplace Remocn/remocn`; or `npx skills add Remocn/remocn`; or MCP add. Needs Node and a Remotion project (`npx create-video@latest`). Free. Remocn Studio is macOS only (not usable on this machine).

## Licence and maturity
MIT (components). 2.2k stars (API: 2151), created 2026-04-07, last push 2026-12-06, 917 commits, 134 forks. Active, large, sponsored.

## Risks
Registry size (935) invites agents to over-assemble flashy marketing visuals unfit for teaching; quality of individual components unverified by me; hosted MCP is a third-party dependency; Remotion lock-in and headcount licence; macOS-only Studio; no audio.

## Reusable ideas (source)
1. Caption component contract: input `Caption[]` (text, startMs, endMs), props for page size and hold; 31 styles (karaoke fill best for narration) [docs/captions].
2. Registry-as-copy-in-source pattern (shadcn model) and a machine-readable component index (llms.txt, per-section llms-full) so agents can look up components: replicate as a local `video/components/INDEX.md` with props and natural frame lengths [README, llms.txt].
3. Storyboard-first workflow with human pause after the storyboard, then install, compose, visual check [README].
4. Transition taxonomy: presentation (A+B blend) vs self-contained scene; reusable set: zoom blur, whip pan, push, iris wipe, light leak [docs transitions].
5. Number/chart family worth recreating in GSAP/SVG: bar race, line draw, donut, sankey, counters [docs Numbers].
6. Safe-zone positioning guide for landscape vs vertical captions (needed for later 1-minute reels) [docs captions Positioning].
7. Templates = complete video with swappable name/copy/accent colour: model for AlgoArch lesson template with title/topic/accent props [Templates].
8. Craft bans list (no simultaneous entrances, one accent colour, no placeholder copy) [skill, README].
9. Determinism rule: no `Math.random()`, use seeded values [README].

## Verdict: borrow ideas
Do not adopt: wrong runtime for the existing stack, marketing-oriented, licence caveat if the team grows, no audio or educational scenes. Mine docs pages (captions, transitions, numbers) as a reference spec for HyperFrames equivalents; optionally attach the MCP only for browsing, not for generation.
