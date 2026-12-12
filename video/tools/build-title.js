#!/usr/bin/env node
'use strict';
// Builds the 3 s lesson title card that opens every lesson video (so the narration never starts cold):
//   node video/tools/build-title.js ds28        -> video/lessons/ds28/_title/index.html (rendered by finish-lesson.js)
// The card shows the track name, the lesson title and the AlgoArch name. No web address, no figures.
const fs = require('fs');
const path = require('path');
const VIDEO = path.join(__dirname, '..');
const id = process.argv[2];
if (!id) { console.error('usage: build-title.js <lesson id>'); process.exit(2); }
const TRACK = { ds: 'Data structures and algorithms', sy: 'System design', ai: 'AI engineering', be: 'Behavioral interviews' };
const cfg = JSON.parse(fs.readFileSync(path.join(VIDEO, 'lessons', id, 'scenes.json'), 'utf8'));
const track = TRACK[id.slice(0, 2)] || 'Interview prep';
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const html = `<!doctype html>
<html lang="en" data-resolution="landscape"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1920, height=1080" />
<title>${esc(cfg.title)} title card</title>
<script src="_kit/gsap.min.js"></script>
<link rel="stylesheet" href="_kit/lesson-kit.css" />
<style>
.stage { position:absolute; left:0; top:0; width:1920px; height:1080px; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:0 180px; box-sizing:border-box; opacity:0; }
.eyebrow2 { font:600 38px var(--sans); letter-spacing:0.22em; text-transform:uppercase; color:var(--accent); }
.title { font:800 118px/1.08 var(--sans); letter-spacing:-0.03em; margin-top:44px; display:flex; flex-wrap:wrap; justify-content:center; gap:0 30px; }
.title span { display:inline-block; }
.rule { width:220px; height:8px; border-radius:4px; background:var(--accent); margin:54px 0 38px; transform-origin:center; }
.by { font:700 46px var(--sans); color:var(--mute); letter-spacing:-0.01em; }
</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="3" data-width="1920" data-height="1080">
<div class="stage"><div class="eyebrow2" id="eb">${esc(track)}</div><div class="title" id="ti">${esc(cfg.title)}</div><div class="rule" id="ru"></div><div class="by" id="by">AlgoArch</div></div>
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
var ti = document.getElementById('ti'), words = ti.textContent.split(' ');
ti.textContent = ''; words.forEach(function (w) { var s = document.createElement('span'); s.textContent = w; ti.appendChild(s); });
tl.set('.stage', { opacity: 1 }, 0);
tl.fromTo('#eb', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 0.2);
tl.fromTo('#ti span', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out', stagger: 0.12 }, 0.5);
tl.fromTo('#ru', { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'expo.out' }, 1.2);
tl.fromTo('#by', { opacity: 0 }, { opacity: 1, duration: 0.6, ease: 'power2.out' }, 1.4);
tl.to('.stage', { opacity: 0, duration: 0.45, ease: 'power2.in' }, 2.55);
window.__timelines['main'] = tl; tl.seek(0);
</script></body></html>
`;
const dir = path.join(VIDEO, 'lessons', id, '_title');
fs.mkdirSync(path.join(dir, '_kit', 'fonts'), { recursive: true });
fs.copyFileSync(path.join(VIDEO, 'components', 'lesson-kit.css'), path.join(dir, '_kit', 'lesson-kit.css'));
fs.copyFileSync(path.join(VIDEO, 'intro', 'assets', 'vendor', 'gsap.min.js'), path.join(dir, '_kit', 'gsap.min.js'));
for (const f of ['SchibstedGrotesk-latin.woff2', 'JetBrainsMono-latin.woff2']) fs.copyFileSync(path.join(VIDEO, 'intro', 'assets', 'fonts', f), path.join(dir, '_kit', 'fonts', f));
fs.writeFileSync(path.join(dir, 'index.html'), html);
fs.writeFileSync(path.join(dir, 'hyperframes.json'), fs.readFileSync(path.join(VIDEO, 'intro', 'hyperframes.json'), 'utf8'));
fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: `title-${id}`, private: true, type: 'module' }, null, 2));
fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ id: `title-${id}`, name: `title-${id}`, createdAt: '2026-12-12T00:00:00.000Z' }, null, 2));
console.log('built lessons/' + id + '/_title');
