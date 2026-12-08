#!/usr/bin/env node
'use strict';

// Drafts curriculum entries for the lessons in data/new_lessons that are not yet in data/curriculum.json.
// Read-only: it never writes data/curriculum.json, the database or pathways.json.
// Usage: node tools/content/draft-registration.js            (prints a summary)
//        node tools/content/draft-registration.js --write    (writes docs/curriculum/registration-draft.{json,md})
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const NEW_DIR = path.join(ROOT, 'data', 'new_lessons');
const curriculum = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'curriculum.json'), 'utf8'));

// Where each new lesson goes. "block" is an existing block key (k) or a new block; "after" is the id it follows
// ('' means first in the block). Existing lessons are never moved or renumbered.
const NEW_BLOCKS = {
  'reliability': { k: 'reliability', t: 'Reliability Engineering', track: 'system-design', after: 'week 3' },
  'scaling': { k: 'scaling', t: 'Scaling Patterns', track: 'system-design', after: 'reliability' },
  'case-studies-2': { k: 'case-studies-2', t: 'Case Study Library: Core and Real-Product Designs', track: 'system-design', after: 'creator-hld' },
  'case-studies-3': { k: 'case-studies-3', t: 'Case Study Library: Lower-Frequency Designs', track: 'system-design', after: 'case-studies-2' },
  'staff': { k: 'staff', t: 'Staff Scope', track: 'behavioral', after: 'block 4' },
};
const PLACE = {
  ds26: { track: 'dsa', block: 'block i', after: 'ds05', level: 'core' },
  ds27: { track: 'dsa', block: 'block ii', after: 'ds11', level: 'core' },
  ds28: { track: 'dsa', block: 'block iii', after: '', level: 'core' },
  ai28: { track: 'ai-engineering', block: 'block 0', after: 'ai00', level: 'core' },
  ai29: { track: 'ai-engineering', block: 'block 0', after: 'ai28', level: 'core' },
  ai30: { track: 'ai-engineering', block: 'block 0', after: 'ai29', level: 'core' },
  ai31: { track: 'ai-engineering', block: 'block 0', after: 'ai30', level: 'extended' },
  be09: { track: 'behavioral', block: 'staff', after: '', level: 'advanced' },
  be10: { track: 'behavioral', block: 'staff', after: 'be09', level: 'advanced' },
  be11: { track: 'behavioral', block: 'staff', after: 'be10', level: 'advanced' },
  be12: { track: 'behavioral', block: 'staff', after: 'be11', level: 'advanced' },
  sy45: { track: 'system-design', block: 'week 1', after: 'sy06', level: 'core' },
  sy46: { track: 'system-design', block: 'week 2', after: 'sy08', level: 'core' },
  sy48: { track: 'system-design', block: 'reliability', after: '', level: 'core' },
  sy49: { track: 'system-design', block: 'reliability', after: 'sy48', level: 'core' },
  sy50: { track: 'system-design', block: 'reliability', after: 'sy49', level: 'extended' },
  sy51: { track: 'system-design', block: 'scaling', after: '', level: 'core' },
  sy52: { track: 'system-design', block: 'scaling', after: 'sy51', level: 'core' },
  sy54: { track: 'system-design', block: 'case-studies-2', after: '', level: 'core' },
  sy55: { track: 'system-design', block: 'case-studies-2', after: 'sy54', level: 'core' },
  sy56: { track: 'system-design', block: 'case-studies-2', after: 'sy55', level: 'core' },
};
Object.assign(PLACE, {
  ds30: { track: 'dsa', block: 'block iii', after: 'ds28', level: 'core' },
  ai33: { track: 'ai-engineering', block: 'block v', after: 'ai26', level: 'advanced' },
  sy47: { track: 'system-design', block: 'week 1', after: 'sy45', level: 'core' },
  sy53: { track: 'system-design', block: 'scaling', after: 'sy52', level: 'extended' },
  be13: { track: 'behavioral', block: 'block 2', after: 'be03', level: 'core' },
  ai32: { track: 'ai-engineering', block: 'block v', after: 'ai26', level: 'advanced' },
  ai34: { track: 'ai-engineering', block: 'block ii', after: 'ai13', level: 'advanced' },
  ai35: { track: 'ai-engineering', block: 'block ii', after: 'ai34', level: 'advanced' },
  ai36: { track: 'ai-engineering', block: 'block ii', after: 'ai35', level: 'extended' },
  ai37: { track: 'ai-engineering', block: 'block iii', after: 'ai16', level: 'extended' },
});
for (let n = 57; n <= 69; n++) PLACE['sy' + n] = { track: 'system-design', block: 'case-studies-2', after: 'sy' + (n - 1), level: 'extended' };
for (let n = 70; n <= 77; n++) PLACE['sy' + n] = { track: 'system-design', block: 'case-studies-3', after: n === 70 ? '' : 'sy' + (n - 1), level: 'extended' };

// Hand overrides for "Do this after" phrases the title matcher cannot resolve.
const PREREQ_FIX = {
  ds26: ['ds05'], ds27: ['ds11', 'ds05'], ds28: ['ds10'],
  ai29: ['ai28'], ai30: ['ai29'], ai31: ['ai29', 'ai30'], ai28: [],
  sy54: ['sy45', 'sy36'], sy55: ['sy35', 'sy52'], sy56: ['sy39', 'sy27', 'sy51'],
  sy74: ['sy54', 'sy56'], // MinHash is taught in ai31, which is in another track and sorts later; the lesson links to it
  ai33: ['ai26', 'ai31'], ai32: ['ai26', 'ai09', 'ai08'], ai34: ['ai10', 'ai11', 'ai13'], ai35: ['ai07', 'ai10', 'ai11', 'ai34'], ai36: ['ai10', 'ai11', 'ai13', 'ai35'], ai37: ['ai05', 'ai08', 'ai16', 'ai36'], ds30: ['ds07', 'ds09', 'ds10'], be13: ['be01', 'be02', 'be03'],
  be09: ['be07', 'be02'], be10: ['be09', 'be07'], be11: ['be09', 'be10'], be12: ['be09', 'be10', 'be11'],
};

// Course titles the lessons use that differ from the title stored in curriculum.json.
const ALIAS = { 'flash sale and ticket reservation': 'sy42', 'real time collaborative docs and whiteboard': 'sy38' };
// Rating changes agreed with the owner at the registration review (the lesson headers hold the proposals).
const STARS_OVERRIDE = { sy48: 5 }; // sy49 is 5 stars and needs sy48, so Crash must include it
const norm = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/\([^)]*\)/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

const existing = curriculum.tracks.flatMap((t) => t.blocks.flatMap((b) => b.lessons));
const existingIds = new Set(existing.map((l) => l.id));

function parse(file) {
  const id = file.match(/^([a-z]{2}\d{2})/)[1];
  const src = fs.readFileSync(path.join(NEW_DIR, file), 'utf8');
  const lines = src.split(/\r?\n/);
  const h1 = lines.find((l) => /^# /.test(l)) || '';
  const title = h1.replace(/^#\s*/, '').replace(/^Lesson\s*\d*\s*[—-]\s*/i, '').trim();
  const pri = (src.match(/\*\*Priority:\*\*\s*([★☆]+)/) || [])[1] || '';
  const stars = (pri.match(/★/g) || []).length;
  const why = (src.match(/\*\*Priority:\*\*[^—\n]*—\s*([^\n]*)/) || [])[1] || (src.match(/\*\*Priority:\*\*\s*[★☆]+\.?\s*([^\n]*)/) || [])[1] || '';
  const mins = (src.match(/\*\*Study time:\*\*\s*(\d+)\s*minutes/) || [])[1];
  const after = ((src.match(/\*\*Do this after:\*\*\s*([^\n]*)/) || [])[1] || '').trim();
  return { id, file, title, stars, why: why.trim(), duration: mins ? `${mins} min` : '', after };
}

function shorten(text, max = 220) {
  const t = text.replace(/\s+/g, ' ').replace(/\*\*?/g, '').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '), cut.lastIndexOf(', '));
  return (stop > 80 ? cut.slice(0, stop) : cut.replace(/\s+\S*$/, '')).replace(/[,;.]$/, '') + '.';
}

const parsed = fs.readdirSync(NEW_DIR).filter((f) => /^[a-z]{2}\d{2}.*\.md$/.test(f)).map(parse).filter((p) => PLACE[p.id]);
const registered = parsed.filter((p) => existingIds.has(p.id)).map((p) => p.id);
const todo = parsed.filter((p) => !existingIds.has(p.id));

// Title index for resolving prerequisites: existing curriculum titles plus the new lessons' titles.
const titleIndex = [...existing.map((l) => ({ id: l.id, t: norm(l.title) })), ...todo.map((p) => ({ id: p.id, t: norm(p.title) }))];
function resolveAfter(p) {
  if (PREREQ_FIX[p.id]) return { ids: PREREQ_FIX[p.id], unresolved: [] };
  const firstSentence = p.after.split(/\.\s/)[0];
  const ids = [];
  const unresolved = [];
  for (const seg of firstSentence.split(/;|,\s+and\s+|\s+and\s+(?=[A-Z])/)) {
    const idInParens = seg.match(/\((?:[^)]*\b)?([a-z]{2}\d{2})\)/);
    const key = norm(seg.replace(/\s+\(for [^)]*\)/, ''));
    if (key.length < 6) continue;
    let hit = idInParens && idInParens[1];
    if (!hit) hit = ALIAS[key];
    if (!hit) {
      const found = titleIndex.filter((x) => x.t.includes(key) || key.includes(x.t));
      const best = found.sort((a, b) => Math.abs(a.t.length - key.length) - Math.abs(b.t.length - key.length))[0];
      hit = best && best.id;
    }
    if (hit && hit !== p.id) { if (!ids.includes(hit)) ids.push(hit); } else unresolved.push(seg.trim());
  }
  return { ids, unresolved };
}

const entries = [];
for (const p of todo) {
  const place = PLACE[p.id];
  const r = resolveAfter(p);
  entries.push({
    lesson: {
      n: p.id.slice(2),
      id: p.id,
      title: p.title,
      stars: STARS_OVERRIDE[p.id] || p.stars,
      desc: shorten(p.why),
      duration: p.duration,
      tags: [],
      companies: [],
      isNew: true,
      newPath: `new_lessons/${p.file}`,
      level: place.level,
      prereqs: r.ids,
    },
    track: place.track,
    block: place.block,
    after: place.after,
    unresolvedPrereqs: r.unresolved,
  });
}

// ---- checks ----
const problems = [];
const seen = new Set();
const allIds = new Set([...existingIds, ...entries.map((e) => e.lesson.id)]);
for (const e of entries) {
  const l = e.lesson;
  if (seen.has(l.id)) problems.push(`duplicate id ${l.id}`);
  seen.add(l.id);
  if (!l.stars) problems.push(`${l.id}: no star rating found`);
  if (!l.duration) problems.push(`${l.id}: no study time found`);
  if (!l.desc) problems.push(`${l.id}: no description`);
  for (const q of l.prereqs) if (!allIds.has(q)) problems.push(`${l.id}: unknown prereq ${q}`);
  if (e.unresolvedPrereqs.length) problems.push(`${l.id}: unresolved prereq text: ${e.unresolvedPrereqs.join(' | ')}`);
  const blockKnown = curriculum.tracks.find((t) => t.id === e.track).blocks.some((b) => b.k === e.block) || NEW_BLOCKS[e.block];
  if (!blockKnown) problems.push(`${l.id}: unknown block ${e.block}`);
  if (e.after && !allIds.has(e.after)) problems.push(`${l.id}: unknown anchor ${e.after}`);
}

const out = { generated: 'draft, not applied', alreadyRegistered: registered, newBlocks: Object.values(NEW_BLOCKS), entries, problems };
const byTrack = {};
for (const e of entries) byTrack[e.track] = (byTrack[e.track] || 0) + 1;

function markdown() {
  const L = [];
  L.push('# Registration draft for the new lessons (not applied)', '');
  L.push(`${entries.length} lessons would be added to data/curriculum.json. Nothing here has been written to curriculum.json, pathways.json or the database.`, '');
  L.push('Per track: ' + Object.entries(byTrack).map(([k, v]) => `${k} ${v}`).join(', ') + '.', '');
  L.push('Stars come from each lesson\'s own "Priority" line (the lesson marks them as proposed). The stars decide the pathways: Crash is 5 stars, Standard is 4 or more, Deep is everything.', '');
  L.push('Tags and companies are left empty on purpose: nothing in the lessons says which companies ask them, and I will not invent that.', '');
  L.push('## Entries', '', '| Id | Title | Stars | Time | Level | Block (after) | Prereqs |', '|---|---|---|---|---|---|---|');
  for (const e of entries) {
    const l = e.lesson;
    L.push(`| ${l.id} | ${l.title} | ${'★'.repeat(l.stars)} | ${l.duration} | ${l.level} | ${e.block}${e.after ? ' (after ' + e.after + ')' : ' (first)'} | ${l.prereqs.join(', ') || '-'} |`);
  }
  L.push('', '## New blocks', '');
  for (const b of Object.values(NEW_BLOCKS)) L.push(`- ${b.t} (${b.track}), placed after block "${b.after}"`);
  L.push('', '## Checks', '', problems.length ? problems.map((p) => `- ${p}`).join('\n') : 'No problems found.');
  return L.join('\n') + '\n';
}

if (process.argv.includes('--write')) {
  const dir = path.join(ROOT, 'docs', 'curriculum');
  fs.writeFileSync(path.join(dir, 'registration-draft.json'), JSON.stringify(out, null, 2) + '\n');
  fs.writeFileSync(path.join(dir, 'registration-draft.md'), markdown());
  console.log(`wrote docs/curriculum/registration-draft.{json,md}`);
}

// --apply-to <dir>: write curriculum.json and pathways.json with the drafted entries into a COPY of the data folder.
// Refuses the live data folder. Used to run validate-curriculum against the draft.
const applyIdx = process.argv.indexOf('--apply-to');
if (applyIdx >= 0) {
  const target = path.resolve(process.argv[applyIdx + 1]);
  if (target === path.join(ROOT, 'data')) { console.error('refusing to write the live data folder'); process.exit(2); }
  fs.mkdirSync(path.join(target, 'migrations'), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'data', 'migrations'))) fs.copyFileSync(path.join(ROOT, 'data', 'migrations', f), path.join(target, 'migrations', f));
  const copy = JSON.parse(JSON.stringify(curriculum));
  for (const nb of Object.values(NEW_BLOCKS)) {
    const t = copy.tracks.find((x) => x.id === nb.track);
    if (t.blocks.some((b) => b.k === nb.k)) continue; // already registered
    const at = t.blocks.findIndex((b) => b.k === nb.after);
    if (at < 0) throw new Error('no anchor block ' + nb.after);
    t.blocks.splice(at + 1, 0, { k: nb.k, t: nb.t, lessons: [] });
  }
  for (const e of entries) {
    const t = copy.tracks.find((x) => x.id === e.track);
    const b = t.blocks.find((x) => x.k === e.block);
    const at = e.after ? b.lessons.findIndex((l) => l.id === e.after) : -1;
    if (e.after && at < 0) throw new Error(`${e.lesson.id}: anchor ${e.after} not in block ${e.block}`);
    b.lessons.splice(at + 1, 0, e.lesson);
  }
  for (const t of copy.tracks) t.totalLessons = t.blocks.reduce((n, b) => n + b.lessons.length, 0);
  fs.writeFileSync(path.join(target, 'curriculum.json'), JSON.stringify(copy, null, 2) + '\n');
  const { buildPathways } = require('./build-pathways');
  fs.writeFileSync(path.join(target, 'pathways.json'), JSON.stringify(buildPathways(copy), null, 2) + '\n');
  console.log('applied to a copy at ' + target);
}

console.log(`to register: ${entries.length}; already registered: ${registered.length}; per track: ${JSON.stringify(byTrack)}`);
console.log(problems.length ? 'problems:\n  ' + problems.join('\n  ') : 'no problems');
process.exit(problems.length ? 1 : 0);
