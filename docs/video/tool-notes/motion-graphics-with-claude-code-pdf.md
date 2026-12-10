# Motion-Graphics-with-Claude-Code.pdf (Damiano Caudullo, @damianodesu)

Read: ALL 26 pages, via `pdftotext -layout` (the Read tool's page rendering failed because pdftoppm is missing). Page images, style frames and embedded screenshots were NOT viewed; only text. Included kit files (prompts.md, fonts/, sfx/, clip.mp4) are not in the PDF and were not available.

## Method in one paragraph
Claude Code writes each animation as a small web page (index.html + GSAP timeline); HyperFrames has headless Chrome screenshot every frame and ffmpeg stitch them into MP4. No keyframe dragging: you talk to it ("slower", "move it up"), it edits the file and re-renders. 15 prompts, each tested.

## Tools
Claude Code (paid plan), Node 22+, FFmpeg, whisper-cpp (speech -> word timings), HyperFrames skills (`npx hyperframes skills`), `npx hyperframes doctor`. Optional: ElevenLabs (voice, sfx), Blender + blender-mcp (3D, "10 s of 3D ~20 min render"), Openverse and kenney.nl CC0 sounds, Three.js. Author tested setup on Mac; "Windows should work the same way, but I haven't run it there yet" (p3).

## Prompts (summary)
1. P01 Setup: one prompt checks Node/FFmpeg/whisper-cpp, installs skills, runs doctor; restart Claude Code afterwards so skills load. On Windows whisper-cpp comes from ggml-org/whisper.cpp releases + PATH.
2. P02 First render: 6 s 1920x1080 30 fps card + count-up, render to `renders/first.mp4`.
3. "Knobs" (p6): one-line edits for Surface, Colour, Type, Motion, Timing, Layout, each ended with "Keep everything else the same and render again to ...".
4. Move vocabulary (p7), P03 demo: Rise, Pop, Count-up, Checklist tick, Typewriter, Slide-in, Blur-in, Punch-in, Reframe, Bar fill. Naming the move is enough.
5. P04-P07 four reusable STYLE blocks (Kinetic Type, Liquid Glass, Editorial Grain, Pop Bold): font files, hex colours, easings (e.g. power4.out 0.25-0.4 s; back.out(2.5)), motion rules. Same base prompt, only the style block changes.
6. P08 Text-only video (one sentence per screen, "use my exact words", keep text in middle 80% width).
7. P09 Product launch (structured by seconds), P10 SaaS promo from screenshots ("look at every screenshot first", "use screenshots as they are, don't redraw", zoom into the number/chart/button).
8. P11 Graphics on your own video: transcribe with `npx hyperframes transcribe`, check word timings against audio, add graphics starting on the exact word, nothing in first 3 s, keep off face / bottom third / left-right 10%.
9. P12 Fix one spot: describe the moment in words ("when I say 40 a week"), not seconds; Claude finds it in the audio.
10. P13 Sound: tick on list items, counter while number rolls, chime on last card; no whooshes; ~20 dB under voice.
11. P14 Transparent export (ProRes 4444 alpha .mov, PNG sequence); frosted blur cards lose blur on transparency, use solid cards for overlays.
12. P15 Spec ad any brand: very long master prompt (facts file FACTS.md, match the brand's medium, "acts never slides", contact shadows, voice via `npx hyperframes tts` or ElevenLabs, music with a drop, CC0 sfx, mix with voice >= 12 LU over music, master -14 LUFS / TP < -1 dB, check a frame every 0.25 s, `npx hyperframes snapshot --angle side` for 3D, 9:16 built "with a switch, not a crop").
13. Seven "looks cheap" fixes (clear liquid glass via SVG feTurbulence+feDisplacementMap backdrop-filter; 3D talking head; Blender clay-preview-then-render; real reference for effects; numbers as 3D objects; rebuild real UI from screenshots; Instagram safe area: top 10%, bottom 20%, right 15%, and render a frame with Reels buttons overlaid to prove it).

## CLI commands quoted
`npx hyperframes render . --fps 60 | --resolution 4k | --fps 24 | --format mov | --format png-sequence`; `--crf 23` shrinks grainy output (124 MB -> 69 MB for 15 s). "My 90-second reel renders in under 2 minutes on my Mac" (that is 2D, GPU-less DOM content, fast hardware; our WebGL case is ~30x slower).

## Workflow we should adopt
- **Base first, then one spot:** get a base cut, polish globally, then fix single moments by describing the spoken words. Fits "one lesson first, owner review before the rest".
- **Style blocks as reusable prompt modules** (font files, hex palette, easing recipes, motion rules). Our brand kit should be exactly such a block, stored in repo, pasted/referenced by every agent.
- **Name moves**, keep a move vocabulary (our component library: rise, pop, count-up, checklist-tick, typewriter, etc.).
- **"Use my exact words"** and "keep everything else the same" on every edit prompt; ask for snapshot checks of frames before full render.
- **Fonts in a local `fonts/` folder** (woff2) to avoid fallback fonts; copy into each project.
- **Safe-area rules** (middle 80%, bottom 20%, right 15% for reels) feed directly into the later 1-minute reels.
- **Sound rules:** quiet ticks/counters/chime, no whooshes, ~20 dB under voice; master -14 LUFS.
- **Transcribe -> anchor graphics to exact words** is the sync method for our narration.
- **Verify by sampling frames** (every 0.25 s or key moments) before long renders.
- Caveats: the PDF is a funnel for the author's paid "Motion Graphics MAX" (gumroad); prompts are short-form (6-60 s), not 6-10 min lessons; Windows untested by the author; grain/glass styles are expensive to render (large backdrop blurs and noise are exactly what HyperFrames' performance guide flags as slow).

## Verdict
**Adopt the method and prompt patterns** (style blocks, named moves, base-then-spot, word-anchored edits, safe areas); do not buy the paid add-on; adapt prompts to long-form structure.
