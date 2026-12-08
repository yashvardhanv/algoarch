#!/usr/bin/env node
'use strict';
// The lesson animations are HyperFrames compositions in video/lessons/<name>/ (one source for the site AND the videos).
// This copies the files a browser needs (page, vendored three/gsap, fonts) to public/visuals/<name>/.
//   node tools/content/sync-visuals.js          copy
//   node tools/content/sync-visuals.js --check  exit 1 if public/visuals is out of date
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'video', 'lessons');
const DEST = path.join(ROOT, 'public', 'visuals');
const KEEP = ['index.html', path.join('assets', 'vendor'), path.join('assets', 'fonts')];

function files(dir) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      e.isDirectory() ? walk(p) : out.push(p);
    }
  })(dir);
  return out;
}

function plan() {
  const items = [];
  for (const name of fs.readdirSync(SRC, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)) {
    for (const k of KEEP) {
      const from = path.join(SRC, name, k);
      if (!fs.existsSync(from)) continue;
      const list = fs.statSync(from).isDirectory() ? files(from) : [from];
      for (const f of list) items.push({ from: f, to: path.join(DEST, name, path.relative(path.join(SRC, name), f)) });
    }
  }
  return items;
}

const same = (a, b) => fs.existsSync(b) && Buffer.compare(fs.readFileSync(a), fs.readFileSync(b)) === 0;

if (require.main === module) {
  const items = plan();
  if (process.argv.includes('--check')) {
    const stale = items.filter((i) => !same(i.from, i.to));
    if (stale.length) { console.error('public/visuals is out of date; run: node tools/content/sync-visuals.js\n  ' + stale.map((i) => path.relative(ROOT, i.to)).join('\n  ')); process.exit(1); }
    console.log(`public/visuals is up to date (${items.length} files)`);
  } else {
    for (const i of items) { fs.mkdirSync(path.dirname(i.to), { recursive: true }); fs.copyFileSync(i.from, i.to); }
    console.log(`copied ${items.length} files to public/visuals`);
  }
}
module.exports = { plan, same };
