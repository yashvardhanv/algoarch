#!/usr/bin/env node
'use strict';
// Builds the HyperFrames project for one lesson video.
//   node video/tools/build-lesson.js ds28
// Inputs  (video/lessons/<id>/): scenes.json, timings.json (from narrate.py), words.json (optional, from `hyperframes transcribe`),
//         scenes/<scene>.js (one file per scene, written against video/components/lesson-kit.js), audio/narration.wav
// Outputs (video/lessons/<id>/): index.html, hyperframes.json, package.json, meta.json and _kit/ (a copy of the shared kit, fonts and gsap;
//         _kit is regenerated every build and is git-ignored)
const fs = require('fs');
const path = require('path');

const id = process.argv[2];
const onlyIdx = process.argv.indexOf('--only');
const only = onlyIdx >= 0 ? process.argv[onlyIdx + 1] : null;   // --only <scene>: a private work copy with just that scene (for parallel authors)
if (!id) { console.error('usage: build-lesson.js <lesson id> [--only <scene id>]'); process.exit(2); }
const VIDEO = path.join(__dirname, '..');
const srcDir = path.join(VIDEO, 'lessons', id);
const dir = only ? path.join(VIDEO, 'lessons', '_work', `${id}-${only}`) : srcDir;
fs.mkdirSync(dir, { recursive: true });
const read = (f, fallback) => { const p = path.join(srcDir, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : fallback; };

const cfg = read('scenes.json');
const timing = read('timings.json');
const words = read('words.json', []);
if (!cfg || !timing) { console.error('missing scenes.json or timings.json (run narrate.py first)'); process.exit(1); }

// copy the shared kit
const kit = path.join(dir, '_kit');
fs.mkdirSync(path.join(kit, 'fonts'), { recursive: true });
fs.copyFileSync(path.join(VIDEO, 'components', 'lesson-kit.css'), path.join(kit, 'lesson-kit.css'));
fs.copyFileSync(path.join(VIDEO, 'components', 'lesson-kit.js'), path.join(kit, 'lesson-kit.js'));
const gsapSrc = path.join(VIDEO, 'intro', 'assets', 'vendor', 'gsap.min.js');
fs.copyFileSync(gsapSrc, path.join(kit, 'gsap.min.js'));
for (const f of ['SchibstedGrotesk-latin.woff2', 'JetBrainsMono-latin.woff2']) fs.copyFileSync(path.join(VIDEO, 'intro', 'assets', 'fonts', f), path.join(kit, 'fonts', f));

// project files HyperFrames wants
const proj = (f, body) => { const p = path.join(dir, f); if (!fs.existsSync(p)) fs.writeFileSync(p, body); };
proj('hyperframes.json', fs.readFileSync(path.join(VIDEO, 'intro', 'hyperframes.json'), 'utf8'));
proj('package.json', JSON.stringify({ name: `lesson-${id}`, private: true, type: 'module', scripts: { check: 'npx --yes hyperframes@0.9.89 check', render: 'npx --yes hyperframes@0.9.89 render' } }, null, 2));
proj('meta.json', JSON.stringify({ id: `lesson-${id}`, name: `lesson-${id}`, createdAt: '2026-12-11T00:00:00.000Z' }, null, 2));

// chapter numbers: every scene except the hook and the recap
let chapter = 0;
const scenes = cfg.scenes.map((s) => {
  const t = timing.scenes.find((x) => x.id === s.id);
  if (!t) throw new Error(`no timing for scene ${s.id}`);
  const nochapter = s.nochapter === true || s.id === 'hook' || s.id === 'recap';
  if (!nochapter) chapter += 1;
  return { id: s.id, title: s.title, start: t.start, duration: t.duration, nochapter, chapter: nochapter ? 0 : chapter, template: s.template, data: s.data };
});
const total = timing.total;

// ---- align the SCRIPT words to the transcript timings ----
// The speech recogniser writes numbers as digits and merges them ("242000", "49"), so it cannot be matched to the spoken-form script
// directly. Match the two word lists with a longest-common-subsequence diff; words in a gap (numbers, mis-hearings) share the time span
// of the transcript words in the same gap, in proportion to their length.
const nrm = (w) => String(w).toLowerCase().replace(/[^a-z0-9']/g, '');
function scriptTokens() {
  const out = [];
  cfg.scenes.forEach((sc) => sc.text.trim().split(/\s+/).forEach((tok) => out.push({ text: tok, scene: sc.id, units: tok.split('-').map(nrm).filter(Boolean) })));
  return out.filter((t) => t.units.length);
}
function alignWords(tokens, transcript) {
  const A = []; tokens.forEach((t, ti) => t.units.forEach((u) => A.push({ u, ti })));
  const B = transcript.map((w) => ({ u: nrm(w.text), s: w.start, e: w.end })).filter((w) => w.u);
  const n = A.length, m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i].u === B[j].u ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const match = [];  // [i, j]
  for (let i = 0, j = 0; i < n && j < m;) { if (A[i].u === B[j].u) { match.push([i, j]); i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
  const t = new Array(n);  // per script unit: [start, end]
  let pi = -1, pj = -1;
  const fill = (i0, i1, j0, j1) => {  // script units i0..i1-1 lie between transcript words j0-1 and j1
    if (i1 <= i0) return;
    const before = j0 > 0 ? B[j0 - 1].e : 0, after = j1 < m ? B[j1].s : total;
    const s0 = j1 > j0 ? B[j0].s : before, e0 = j1 > j0 ? B[j1 - 1].e : Math.max(before, after);
    const lens = []; let sum = 0; for (let i = i0; i < i1; i++) { lens.push(A[i].u.length + 1); sum += A[i].u.length + 1; }
    let c = s0; for (let i = i0; i < i1; i++) { const d = (e0 - s0) * lens[i - i0] / sum; t[i] = [c, c + d]; c += d; }
  };
  for (const [i, j] of match.concat([[n, m]])) { fill(pi + 1, i, pj + 1, j); if (i < n) t[i] = [B[j].s, B[j].e]; pi = i; pj = j; }
  const words = tokens.map((tk) => ({ text: tk.text, scene: tk.scene, start: +t[A.findIndex((x) => x.ti === tokens.indexOf(tk))][0].toFixed(3), end: 0 }));
  tokens.forEach((tk, k) => { const idx = A.map((x, i) => (x.ti === k ? i : -1)).filter((i) => i >= 0); words[k].start = +t[idx[0]][0].toFixed(3); words[k].end = +t[idx[idx.length - 1]][1].toFixed(3); });
  return { words, matched: match.length, units: n };
}
let aligned = [], capWords = [];
if (words.length) {
  const tk = scriptTokens(); const r = alignWords(tk, words); aligned = r.words;
  console.log(`aligned ${r.units} script units to ${words.length} transcript words (${(100 * r.matched / r.units).toFixed(1)}% matched exactly, the rest are numbers and mis-hearings)`);
  // captions show digits for long spoken numbers: cfg.captionFix = { "spoken phrase": "display" }
  const fix = Object.entries(cfg.captionFix || {}).map(([p, d]) => ({ p: p.split(/\s+/).map((w) => w.split('-').map(nrm).join(' ')).join(' '), d, n: p.split(/\s+/).length }));
  for (let i = 0; i < aligned.length;) {
    const hit = fix.find((f) => aligned.slice(i, i + f.n).map((w) => w.text.split('-').map(nrm).join(' ')).join(' ') === f.p);
    if (hit) { const g = aligned.slice(i, i + hit.n); capWords.push({ text: hit.d + (/[.,!?:;]$/.test(g[g.length - 1].text) ? g[g.length - 1].text.slice(-1) : ''), start: g[0].start, end: g[g.length - 1].end }); i += hit.n; }
    else { capWords.push(aligned[i]); i++; }
  }
}
const data = { lesson: id, title: cfg.title, total, scenes, words: aligned, capWords, course: cfg.course || [] };

const sceneFiles = [...new Set(scenes.filter((s) => !only || s.id === only).map((s) => path.join('scenes', (s.template || s.id) + '.js')))].filter((f) => fs.existsSync(path.join(srcDir, f)));
if (only) { fs.mkdirSync(path.join(dir, 'scenes'), { recursive: true }); for (const f of sceneFiles) fs.copyFileSync(path.join(srcDir, f), path.join(dir, f)); }
const logo = '<svg viewBox="0 0 40 40" fill="none" stroke="#f77e35" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M20 4 36 12 20 20 4 12Z"/><path d="M4 20 20 28 36 20"/><path d="M4 28 20 36 36 28"/></svg>';

const html = `<!doctype html>
<html lang="en" data-resolution="landscape">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1920, height=1080" />
<title>${cfg.title} (${id})</title>
<script src="_kit/gsap.min.js"></script>
<link rel="stylesheet" href="_kit/lesson-kit.css" />
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="1920" data-height="1080">
${scenes.map((s, i) => `  <section id="scene-${s.id}" class="scene clip" data-start="${s.start}" data-duration="${s.duration}" data-track-index="${i + 1}"></section>`).join('\n')}
  <div id="wordmark" class="clip" data-start="0" data-duration="${total}" data-track-index="40">${logo}<span>AlgoArch</span></div>
  <div id="caps" class="clip" data-start="0" data-duration="${total}" data-track-index="41"></div>
${only ? '' : `  <audio id="narration" src="audio/narration.wav" data-start="0" data-duration="${total}" data-track-index="60" data-volume="1"></audio>`}
</div>
<script>window.LESSON = ${JSON.stringify(data)}; window.Scenes = {};</script>
<script src="_kit/lesson-kit.js"></script>
${sceneFiles.map((f) => `<script src="${f.replace(/\\/g, '/')}"></script>`).join('\n')}
<script>Kit.run(window.LESSON, window.Scenes);</script>
</body>
</html>
`;
fs.writeFileSync(path.join(dir, 'index.html'), html);
console.log(`built ${path.relative(VIDEO, dir).replace(/\\/g, '/')}/index.html: ${scenes.length} scenes, ${total.toFixed(1)} s, ${aligned.length} words, ${sceneFiles.length}/${scenes.length} scene files`);
