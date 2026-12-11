# AI course videos: plan to get all 37 with the least Claude usage

Written 2026-12-11, after the ds28 pilot. Quality rule from the owner: do not trade quality for cost; a complex lesson gets a longer video, however long it needs to be.

## Where the usage went (measured on the whole session)

About 236M effective tokens in total. Helper agents 68%, running commands 16%, chat 5%, instructions re-read 4%, files 3%, browser 2%. The pilot's 10 scene files are about 129 KB of hand-written JavaScript, which is the biggest single thing Claude wrote. Long-lived conversations are expensive because every turn re-reads the whole context (563M cached reads).

## The lessons (37 with text; ai00 has none)

About 108,000 words of guide text. A video narrates roughly 1,000 to 3,000 words (ds28: 1,008 words = 6.5 minutes at Bella 0.88). Planned video length follows the lesson: simple 6 to 9 minutes, standard 10 to 14, complex (ai23, ai30, ai31, ai34 to ai37, ai01) 15 to 25 with YouTube chapters. Estimated total narration about 8 hours.

## Where we save usage (without touching quality)

1. **Scenes become data, not code.** Build a library of about 15 scene templates once; every lesson then writes a small JSON storyboard instead of ten JavaScript files. Templates: chapter card, bullet cards with icons, flow or pipeline with moving packets, sequence diagram, tree or graph, stack or queue, array or cell row, comparison table, animated bar or line chart, code card with highlight (exists), prompt or token strip, heat-map grid (attention, similarity), layered architecture, timeline, formula build, counter, before and after. Only one or two signature scenes per lesson may need custom code, and those are reused across the same family (attention, KV cache, RAG pipeline, agent loop).
2. **A draft generator does the mechanical part for free.** A tool reads the lesson and proposes the storyboard: each section becomes a scene, each code block a code card, each table a table scene, each number is pulled out for checking. Claude then writes only the spoken narration and tunes the storyboard. No Claude tokens go to layout.
3. **Automated checks replace review agents.** Schema check of the storyboard, every number in the narration must exist in the lesson or its tested code, HyperFrames check and contrast check, minimum font size, text overflow check, one contact-sheet image per video, audio and video length match. The 145 helper agents of the lesson work are not needed here because the facts come from lessons that were already reviewed.
4. **Draft render first.** A 480p, 15 fps draft takes about a quarter of the time; the final 1080p render runs only once the storyboard is right. Clips are cached, so a fix re-renders only the changed scene.
5. **Machine work never costs tokens.** One queue command narrates, aligns words, renders and joins a list of lessons overnight and resumes after a stop. Claude does not watch it; it reads one short result file when it ends.
6. **Small fresh contexts.** One lesson per fresh session or one cheaper-model helper, started from a short brief file, so each turn re-reads little. Mid-size model for storyboards; the most capable model only for the library design and the hardest scenes.
7. **Fixed outputs.** Same intro, outro, voice, kit and caption style, so nothing about the look is re-decided per video.

## Order (reuse first, by family)

| wave | lessons | what it proves or reuses |
|---|---|---|
| 0 | owner reviews ds28 | decide voice, pacing, look before anything else |
| 1 | ai02 Tokens and Embeddings (second pilot) | builds the first templates (token strip, embedding space, table) |
| 2 | ai01, ai03, ai04, ai05, ai06 (RAG) | pipeline and chart templates |
| 3 | ai07, ai08, ai09, ai10, ai11, ai12, ai13, ai34, ai35, ai36 (context, agents, memory, SDKs) | loop, sequence and state templates |
| 4 | ai14, ai15, ai16, ai37, ai17, ai18 (safety, tracing, judgment) | layered and timeline templates |
| 5 | ai30, ai29, ai28, ai31, ai32, ai33, ai25, ai26 (transformers and training) | heat-map and 3D signature scenes |
| 6 | ai23, ai24, ai22, ai27, ai19 to ai21 (serving, systems, case studies) | architecture reuse |

## Estimates (rough, to be replaced by measurements after waves 1 and 2)

| item | Claude usage | machine time |
|---|---|---|
| template library and draft generator, once | about 15 to 25M effective | none |
| per video after that | about 1.5 to 3M | 1.5 to 3 hours (about 10 seconds per video second) |
| whole AI course | about 80 to 100M, roughly one week of the Pro limit instead of a month | about 3 days of continuous rendering, in practice 1 to 2 weeks |

## Rules that stay

- One reviewed pilot before the batch; no more lesson videos until the owner reviews ds28.
- Brand is the name AlgoArch only; no domain, URL, price, salary or country-specific figure.
- Numbers come only from the lesson text or its tested code.
- Free Kokoro voice (af_bella, speed 0.88) unless the owner pays for Gemini.
- Reels are cut later from finished videos; the lesson-page embed comes after the video exists.
