# marketingskills (coreyhaines31) - tool notes

Researched 2026-12-10. Read: README, skills/social/SKILL.md, social/references/short-form-video.md, skills/video/SKILL.md, video/references/edit-anatomy.md, skills/content-strategy/SKILL.md, skills/seo-audit/SKILL.md (summary only), GitHub API metadata, skills directory list. NOT read: the other ~48 skills, references/platforms.md, post-templates.md, carousel-frameworks.md, ai-video-prompting.md, product-demo-recording.md, code-rendered-product-films.md, evals/ and tools/ folders, LICENCE text itself (API reports MIT).

## What it is
53 markdown skills (agent-skills spec) for marketing: CRO, copy, SEO, ads, email, social, video, content-strategy, pricing, launches, etc. `product-marketing` is the shared context file other skills read first (`.agents/product-marketing.md`). Aimed at SaaS/B2B marketers; no YouTube skill, no thumbnail skill (directory list confirms nothing for youtube/thumbnail/title/script).

## Install (Windows)
- `npx skills add coreyhaines31/marketingskills` (add `-a claude-code` to land in `.claude/skills/`; `--list` / `--skill name` to pick). Needs Node (machine has Node 22).
- Or `/plugin marketplace add coreyhaines31/marketingskills` then `/plugin install marketing-skills`.
- Or clone and copy only the folders wanted: `social`, `video`, `content-strategy`, `copywriting`, `marketing-psychology`, `product-marketing`. Install only these to avoid 53 skill descriptions polluting context.

## Costs / keys / licence / maturity
- Skills themselves free, MIT. Some referenced services paid (HeyGen, Runway, Veo, Opus Clip); none required.
- 65.6k stars, created 2026-01-15, last push 2026-12-09 (very active, ~1,750 commits). Has partner listings (README says they do not sway advice; treat vendor mentions as such).

## Posting risk
`social` section 11: drafts first, never auto-publish without approval; may use scheduler MCPs (Typefully, Buffer, etc.) only if you configure them. `short-form-video.md` includes multi-account warm-up and "add accounts" scaling advice (says no purchased accounts, no automated engagement). Do not follow account-multiplication tactics; irrelevant to AlgoArch. Risk of auto-posting: low unless a scheduler MCP is added.

## Useful for AlgoArch
- Hooks / reels / captions: good. YouTube SEO: weak (seo-audit is website SEO; says nothing on YouTube search). Title/thumbnail: only "write 10 title options" (content-strategy). ffmpeg: nothing (video skill contains no ffmpeg commands). Calendar: some. Retention structure: decent for short form.
- Notable: the `video` skill lists Hyperframes (same family as the owner's chosen HyperFrames) with exact commands: `npx hyperframes init my-video`, `npx hyperframes preview`, `npx hyperframes render -o output.mp4`; root attrs `data-composition-id`, `data-duration`, `data-width`, `data-height`; clips `class="clip"` + `data-start`, `data-duration`, `data-track-index`; timeline in `window.__timelines`. Cross-check against owner's HyperFrames docs before trusting.

### Reusable items
1. Hook families (social/SKILL.md, short-form-video.md): Curiosity (->engagement), Value (->saves), Story (->watch time), Controversial (->comments), Contrast (two real options, video picks one; ->decision content). Rule: a formula is a shape, fill with a specific fact.
2. 3-second rule: visual hook + spoken hook + text overlay all within the first second.
3. Short-form structures: Problem-solution 15-30s (hook 0-3, agitate 3-10, solution 10-25, CTA 25-30); List 30-60s (hook 0-3, one item per 5-8s, CTA); Tutorial 30-60s (show result first, overview 3-8s, steps, result+CTA); Story arc 45-60s (hook 0-3, setup 3-15, journey 15-45, resolution 45-55, lesson/CTA 55-60).
4. Script template header: working title, platform, length, format; Hook (visual, audio, on-screen text); timestamped body beats; CTA last 3-5s (spoken, on-screen, action); production notes (B-roll, graphics). Good schema for per-lesson script files.
5. Captions: max 2 lines, 3-5 words/line, bold sans with outline, highlight keywords, synced to speech. (The "+25-40% watch time" and "85% muted" figures are unsourced; do not quote.)
6. Visual pacing: slideshow 2-4s per slide; b-roll 1-3s shots matched to voiceover beats; voiceover slightly faster than conversation, pause on key points; music under voice.
7. "No AI tells" list (social): avoid "it's not X, it's Y" contrast reveals, negation lists, self-answered questions ("The result? 3x faster."), em dashes, stock phrases, engagement bait ("Thoughts?"), emoji bullets, broetry. Matches the owner's own rules; paste into the script-review checklist.
8. Repurposing: from one long video extract 5-10 "content atoms" (quotable moments, story arcs, tips, takes, data callouts); transcript -> timestamps -> clips -> standalone captions -> subtitles -> spread across 1-2 weeks; target 3-5 short clips per episode; repost evergreen every 3-6 months.
9. Content calendar (content-strategy): 3-5 pillars; topic clusters; 60% searchable / 30% shareable / 10% experimental; idea score = 40% impact + 30% fit + 20% search potential + 10% effort (1-10 each). "Information gain" gate: state in one sentence what this adds over current top results, else don't make it. For video: script the hook first, front-load payoff, plan short clips from the start. 10 title options per piece.
10. Batch cadence (short-form-video.md): ideate 30m (10-20), script 1h (5-10), film 2h, edit 2-3h, schedule 30m. Cadence: warm up -> 1/day -> up to 3/day; maintain 3/week to 1/day (flagged by author as practical default, not platform rule).
11. Format testing log columns: date, format, hook, 48h views, watch time, comments, link clicks, signups. Pivot rules: 5+ videos under 1% completion -> change hooks; high views low follows -> fix CTA; high saves low shares -> useful but not shareable. Test order: hooks, length, format, time, CTA.
12. Edit-anatomy method (video/references/edit-anatomy.md): decompose a reference edit per beat (shot, cut rhythm, on-screen text, caption style, motion, b-roll, sound, hook, pacing curve), reduce to 3-5 "signature moves" (e.g. small punch-in per sentence, whoosh per scene change, music dips ~0.5s before CTA); copy editing grammar only, never footage/script/music. Useful to define one house style for all 158 videos.
13. Metrics formulas: saves per 1,000 impressions; sum counts then divide, don't average rates.
14. Posting windows (author's defaults, test them): Reels 9am, 12pm, 7-9pm; Shorts 12-3pm, 7-9pm. Audience is Indian/US interview-preppers: validate with analytics.

## Risks
- Generic and SaaS-centric; advice is breadth over depth. Some numbers unsourced.
- Model/tool tables in `video` dated (checked 2026-11-19) and will age fast; vendor-leaning (HeyGen etc.).
- 53 skills installed together bloat the skill list.

## Verdict: BORROW IDEAS (install a small subset at most)
Take the structures, script template, calendar scoring, testing log and pivot rules, and the no-AI-tells list. Skip everything SaaS. For YouTube SEO/titles/thumbnails and ffmpeg it gives nothing; look elsewhere. Optional: install `social`, `video`, `content-strategy` into a throwaway project to read, not into the main repo.
