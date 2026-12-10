# instagram-agent-skill (Jakeschincariol) - tool notes

Researched 2026-12-10. Read: README, skills/ig-reel/SKILL.md, hooks.json, hookscore.py (summary), beats.py (summary), ig-caption/SKILL.md, ig-repurpose/SKILL.md, ig-plan/SKILL.md, GitHub API metadata. NOT read: ig-viral, ig-comment, ig-reply, ig-dm, ig-story, ig-profile, ig-audit, ig-human, ig-carousel skill files, caption.py, humanize.py, detect.py, swipe.py, templates/voice.md.

## What it is
13 Claude skills (`/ig-reel`, `/ig-caption`, `/ig-plan`, `/ig-repurpose`, `/ig-human`, ...) plus 5 stdlib-only Python helpers (hookscore, beats, caption, humanize/detect, swipe). Writes content for Instagram; the user posts it manually.

## Install (Windows)
- Claude Code plugin: `/plugin marketplace add Jakeschincariol/instagram-agent-skill` then `/plugin install instagram-agent`.
- Or clone and copy `skills/ig-*` into `%USERPROFILE%\.claude\skills\` (or project `.claude\skills\`).
- Helpers need Python 3 (no pip packages). README shows `python3`; on Windows use `python` or `py -3`. Skills reference `~/.claude/instagram/voice.md` (create it, or fill `templates/voice.md`).

## Costs / keys / licence / maturity
- No API key, no signup. Free. MIT.
- 12.9k stars, but created and last pushed 2026-09-13 with ~2 commits: a single-drop repo, no history, 64 open issues, 27 open PRs. Star count is high; maintenance evidence is nil.

## Posting risk
Does NOT post. README says nothing posts without approval and explicitly declines the Meta publishing API and any posting/DM automation as against Instagram ToS. Only side effect: writes local logs in `~/.claude/instagram/`. Low risk. (ig-viral reads posts through your own browser; avoid it, not needed.)

## Useful for AlgoArch
Reels: strong. YouTube long-form, SEO, thumbnails: none (Instagram-only, character limits etc. are IG-specific).

### Reusable items
1. Reel skeleton (ig-reel/SKILL.md): 0-2s hook (spoken and on-screen written separately, motion in frame 1); 2-7s stake in one line; body one idea per beat, visual change each beat; last 3s payoff then ONE ask; final line echoes a hook word so replay loops. Working length 15-45s.
2. On-screen text rules: <=6 words per card; hook card visible frame 1; safe zone on 1080x1920: nothing above y=230 or below y=1440, right 230px clear; burn captions (muted viewing).
3. Hook workflow: write 3 hooks from different formulas, score, pick best; top score under 50 means rework.
4. 26 hook formulas (hooks.json). Names worth adapting to coding lessons: Cost Confession, Negative Command ("stop doing X, do Y"), Nobody Tells You, Time Collapse, The Receipt, Wrong Way/Right Way, The Objection, Before/After on screen, The Callout (to one narrow audience, e.g. "if you have an interview Friday"), The Flop Record, The Verbatim Question, Head To Head, Cold Open Demo, The Deadline, Permission ("you don't need X"), Mid-Sentence Start, Contrarian Flip, The Statistic, The Superlative. For AlgoArch: "Callout", "Wrong Way/Right Way", "Head To Head" (e.g. BFS vs DFS), "Permission" are the best fits.
4b. Never invent metrics: use `{{placeholder}}` and flag it. Good guardrail for "X% of candidates fail this".
5. hookscore.py heuristic (5 dims, 0-100): length 5-12 words ideal; specificity (numbers/names); stakes words (loss, cost, secret); frontload payload word in positions 1-3; address "you"/imperative. Final = 0.6*mean + 0.4*lowest, minus 15 per dealbreaker (greeting, "stop scrolling", preamble, hashtag, emoji). STRONG >=70. Author admits it barely predicts hits (AUC 0.56 vs 0.83 for catching bad hooks): use as a lint, not an oracle.
6. beats.py lint: default 165 wpm; hook beat <=3s (~8 words); no beat >4s without a visual change; flag 3+ beats in a row with nothing concrete; last beat shares a word with first (loop); total within 10% of target. Plain Python stdlib, easy to run on Windows, or re-implement in a Node check.
7. Caption rules (ig-caption): first 125 visible chars carry the hook/ask; <=2200 chars; 2-6 short paragraphs; exactly one ask; <=5 hashtags (claimed IG cut from 30 on 2025-12-18, verify yourself); no links in caption; keyword ask is one word; drop #fyp/#viral; search terms as plain sentences.
8. Repurpose method (ig-repurpose): READ whole source first; EXTRACT (not summarise) six atom types: claims, numbers, stories, mechanisms, mistakes, quotable lines; count them, warn if <4; claims/mistakes/stories -> Reels, mechanisms/lists -> carousels, quotables -> story frames; vary hook shapes; each clip must stand alone (no "as I said earlier"); cut on sentence boundary not breath; order the week: strongest claim, story midweek, mechanism last. Directly applicable to cutting a lesson video into reels.
9. Weekly plan (ig-plan): 4-5 posts/week, >=3 Reels; mix Proof 1/wk, Teach 1-2/wk, Opinion 1/wk, Story 1/fortnight, Offer 1/fortnight; never same type twice in a row; timing matters less than hook; 20-min daily engagement with a 10-account list (5 reach, 3 peers, 2 buyers). For AlgoArch map: Teach = lesson clip, Proof = "solved in N lines", Opinion = hot take, Offer = site CTA.

## Risks
- Instagram-only claims (hashtag cap, 125 chars) may be stale or wrong; verify.
- Scores are heuristic; hook formulas are business-creator oriented (dollars, clients) - need rewording for dev education.
- Repo age: no track record.

## Verdict: BORROW IDEAS (optionally adopt ig-reel/ig-repurpose as reference)
Do not install wholesale: it is Instagram/creator-business flavoured and the owner already has hook skills. Lift the reel skeleton, safe-zone numbers, beats.py thresholds, hook formula list, the extract-six-atoms repurpose method and the weekly mix into AlgoArch's own reel skill. Optionally run beats.py/hookscore.py as a lint. Nothing auto-posts.
