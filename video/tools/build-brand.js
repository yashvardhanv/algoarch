#!/usr/bin/env node
'use strict';
// Builds the two brand clips every lesson video shares: video/brand/intro (4 s) and video/brand/outro (6 s).
//   node video/tools/build-brand.js
// Then render each once (see video/README.md); the lesson videos reuse the rendered mp4 files.
// The brand is the name AlgoArch and its mark only: no web address, no figures, nothing specific to one country.
const fs = require('fs');
const path = require('path');
const VIDEO = path.join(__dirname, '..');
const BRAND = { name: 'AlgoArch', tagline: 'Interview prep that makes sense', thanks: 'Thanks for watching', cta: 'Try the drills in the lesson, then take the next one.' };

const mark = (stroke) => `<svg class="mark" viewBox="0 0 40 40" fill="none" stroke="#f77e35" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round"><path class="p1" d="M20 4 36 12 20 20 4 12Z"/><path class="p2" d="M4 20 20 28 36 20"/><path class="p3" d="M4 28 20 36 36 28"/></svg>`;

function page(title, total, bodyHtml, script) {
  return `<!doctype html>
<html lang="en" data-resolution="landscape"><head><meta charset="UTF-8" /><meta name="viewport" content="width=1920, height=1080" />
<title>${title}</title>
<script src="_kit/gsap.min.js"></script>
<link rel="stylesheet" href="_kit/lesson-kit.css" />
<style>
.stage { position:absolute; left:0; top:0; width:1920px; height:1080px; display:flex; flex-direction:column; align-items:center; justify-content:center; opacity:0; }
.lockup { display:flex; align-items:center; gap:34px; }
.mark { width:170px; height:170px; overflow:visible; }
.word { font:800 150px/1 var(--sans); letter-spacing:-0.035em; display:flex; }
.word span { display:inline-block; }
.rule { width:300px; height:8px; border-radius:4px; background:var(--accent); margin:44px 0 36px; transform-origin:center; }
.tag { font:500 46px var(--sans); color:var(--mute); }
.thanks { font:800 84px var(--sans); letter-spacing:-0.02em; margin-top:60px; }
.cta { font:500 40px var(--sans); color:var(--mute); margin-top:22px; }
</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="1920" data-height="1080">
${bodyHtml}
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
function split(sel){ document.querySelectorAll(sel).forEach(function(el){ var t=el.textContent; el.textContent=''; for (var i=0;i<t.length;i++){ var s=document.createElement('span'); s.textContent=t[i]; el.appendChild(s);} }); }
split('.word');
${script}
window.__timelines['main'] = tl; tl.seek(0);
</script></body></html>
`;
}

const lockup = `<div class="lockup">${mark(2.6)}<div class="word">${BRAND.name}</div></div>`;
const common = `
tl.set('.stage', { opacity: 1 }, 0);
document.querySelectorAll('.mark path').forEach(function (p) { var l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
tl.to('.mark .p1', { strokeDashoffset: 0, duration: 0.55, ease: 'power2.inOut' }, 0.15);
tl.to('.mark .p2', { strokeDashoffset: 0, duration: 0.45, ease: 'power2.inOut' }, 0.45);
tl.to('.mark .p3', { strokeDashoffset: 0, duration: 0.45, ease: 'power2.inOut' }, 0.7);
tl.fromTo('.word span', { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'expo.out', stagger: 0.045 }, 0.7);
`;

const intro = page('AlgoArch intro', 4,
  `<div class="stage">${lockup}<div class="rule"></div><div class="tag">${BRAND.tagline}</div></div>`,
  common + `
tl.fromTo('.rule', { scaleX: 0 }, { scaleX: 1, duration: 0.6, ease: 'expo.out' }, 1.3);
tl.fromTo('.tag', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, 1.5);
tl.to('.stage', { opacity: 0, duration: 0.5, ease: 'power2.in' }, 3.5);`);

const outro = page('AlgoArch outro', 6,
  `<div class="stage">${lockup}<div class="thanks" id="thanks">${BRAND.thanks}</div><div class="cta" id="cta">${BRAND.cta}</div></div>`,
  common + `
tl.fromTo('#thanks', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 1.4);
tl.fromTo('#cta', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' }, 2.2);
tl.to('.stage', { opacity: 0, duration: 0.8, ease: 'power2.in' }, 5.2);`);

for (const [name, html] of [['intro', intro], ['outro', outro]]) {
  const dir = path.join(VIDEO, 'brand', name);
  fs.mkdirSync(path.join(dir, '_kit', 'fonts'), { recursive: true });
  fs.copyFileSync(path.join(VIDEO, 'components', 'lesson-kit.css'), path.join(dir, '_kit', 'lesson-kit.css'));
  fs.copyFileSync(path.join(VIDEO, 'intro', 'assets', 'vendor', 'gsap.min.js'), path.join(dir, '_kit', 'gsap.min.js'));
  for (const f of ['SchibstedGrotesk-latin.woff2', 'JetBrainsMono-latin.woff2']) fs.copyFileSync(path.join(VIDEO, 'intro', 'assets', 'fonts', f), path.join(dir, '_kit', 'fonts', f));
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  fs.writeFileSync(path.join(dir, 'hyperframes.json'), fs.readFileSync(path.join(VIDEO, 'intro', 'hyperframes.json'), 'utf8'));
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: `brand-${name}`, private: true, type: 'module' }, null, 2));
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ id: `brand-${name}`, name: `brand-${name}`, createdAt: '2026-12-11T00:00:00.000Z' }, null, 2));
}
console.log('built video/brand/intro and video/brand/outro');
