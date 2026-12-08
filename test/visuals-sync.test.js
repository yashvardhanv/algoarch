'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { plan, same } = require('../tools/content/sync-visuals.js');

test('public/visuals matches the HyperFrames compositions it is copied from', () => {
  const items = plan();
  assert.ok(items.length > 0, 'no lesson visuals found under video/lessons');
  const stale = items.filter((i) => !same(i.from, i.to)).map((i) => path.relative(path.join(__dirname, '..'), i.to));
  assert.deepEqual(stale, [], 'run: node tools/content/sync-visuals.js');
});

test('every lesson visual registers a paused timeline and a time-driven render function', () => {
  const root = path.join(__dirname, '..', 'video', 'lessons');
  for (const d of fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory())) {
    const html = fs.readFileSync(path.join(root, d.name, 'index.html'), 'utf8');
    assert.match(html, /window\.__timelines\["main"\]\s*=/, `${d.name}: no main timeline`);
    assert.match(html, /paused:\s*true/, `${d.name}: timeline must start paused`);
    assert.match(html, /window\.__gdRender\s*=\s*function\s*\(t\)/, `${d.name}: no time-driven render function`);
    assert.doesNotMatch(html, /Date\.now\(|Math\.random\(/, `${d.name}: renders must be deterministic`);
  }
});

test('the lesson player maps each visual heading to an existing composition', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'public', 'lesson-visuals.js'), 'utf8');
  const names = [...src.matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(names.length > 0);
  for (const n of names) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'visuals', n, 'index.html')), `${n} is missing from public/visuals`);
});
