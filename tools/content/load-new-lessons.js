#!/usr/bin/env node
'use strict';

// Adds lessons that are in data/curriculum.json but not yet in the database, without touching any existing lesson.
//   node tools/content/load-new-lessons.js [--data <dir>]            dry run: does everything, then rolls back
//   node tools/content/load-new-lessons.js [--data <dir>] --apply    backs up the database, then commits
//
// What it does:  inserts missing course blocks and lessons (with their guide text from newPath), updates only the
//                position of existing blocks and lessons so the order matches curriculum.json, and replaces the
//                pathway tables from pathways.json (they are generated data, with no user rows).
// What it never does: delete or rewrite an existing lesson, guide, document, lab, video, progress or user row.
//                It stops without writing if an existing lesson would change block, or a block or track is unknown.
const fs = require('fs');
const path = require('path');
const { validatePathwaysFile } = require('../../curriculum');

const ROOT = path.join(__dirname, '..', '..');

// Same cleaning import.js applies to markdown guides.
function sanitizeMarkdown(raw) {
  if (!raw) return '';
  return raw
    .replace(/^>\s*\*\*Prereq:\*\*.*$/gim, '').replace(/^>\s*\*\*Visual:\*\*.*$/gim, '')
    .replace(/^>\s*\*\*Repairs:\*\*.*$/gim, '').replace(/^>\s*\*\*Standing companion:\*\*.*$/gim, '')
    .replace(/\[([^\]]+)\]\(\.\.\/visuals\/[^)]+\)/gi, '$1').replace(/\[([^\]]+)\]\(visuals\/[^)]+\)/gi, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\.md\)/gi, '$1').replace(/^>\s*\n/gm, '').replace(/\n{3,}/g, '\n\n').trim();
}

// Returns { added: [ids], blocksAdded: [keys], repositioned, pathways } or throws Error with a plain reason.
// Runs inside one transaction; the caller decides whether to commit.
function syncNewLessons(db, curriculum, pathwaysJson, dataDir) {
  const lessons = curriculum.tracks.flatMap((t) => t.blocks.flatMap((b) => b.lessons));
  const problems = validatePathwaysFile(pathwaysJson, lessons);
  if (problems.length) throw new Error('pathways.json is invalid: ' + problems.slice(0, 5).join('; '));

  const insBlock = db.prepare('INSERT INTO course_blocks (track_id, key, title, position) VALUES (?,?,?,?)');
  const insLesson = db.prepare(`INSERT INTO lessons (id, track_id, block_id, position, num, title, stars, description, duration, is_new, tags, companies, lab_file, prereqs, objectives, sources, level, reviewed_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insGuide = db.prepare('INSERT INTO lesson_guides (lesson_id, markdown, updated_at) VALUES (?,?,?)');
  const now = new Date().toISOString();
  const report = { added: [], blocksAdded: [], repositioned: 0, pathways: 0 };

  const before = {
    lessons: db.prepare('SELECT COUNT(*) n FROM lessons').get().n,
    guides: db.prepare('SELECT COUNT(*) n FROM lesson_guides').get().n,
    docs: db.prepare('SELECT COUNT(*) n FROM lesson_documents').get().n,
  };
  const existing = new Map(db.prepare('SELECT id, block_id FROM lessons').all().map((r) => [r.id, r.block_id]));

  curriculum.tracks.forEach((t) => {
    if (!db.prepare('SELECT 1 FROM tracks WHERE id = ?').get(t.id)) throw new Error(`track ${t.id} is not in the database`);
    const dbBlocks = db.prepare('SELECT id, key FROM course_blocks WHERE track_id = ?').all(t.id);
    const wanted = new Set(t.blocks.map((b) => b.k));
    const stray = dbBlocks.filter((b) => !wanted.has(b.key));
    if (stray.length) throw new Error(`database has blocks that curriculum.json lacks in ${t.id}: ${stray.map((b) => b.key).join(', ')}`);
    const blockId = new Map(dbBlocks.map((b) => [b.key, b.id]));

    t.blocks.forEach((b, bi) => {
      if (!blockId.has(b.k)) {
        blockId.set(b.k, insBlock.run(t.id, b.k, b.t, bi).lastInsertRowid);
        report.blocksAdded.push(`${t.id}/${b.k}`);
      } else {
        const r = db.prepare('UPDATE course_blocks SET position = ? WHERE id = ? AND position != ?').run(bi, blockId.get(b.k), bi);
        report.repositioned += r.changes;
      }
      b.lessons.forEach((l, li) => {
        const bid = blockId.get(b.k);
        if (existing.has(l.id)) {
          if (existing.get(l.id) !== bid) throw new Error(`existing lesson ${l.id} would change block; refusing`);
          const r = db.prepare('UPDATE lessons SET position = ? WHERE id = ? AND position != ?').run(li, l.id, li);
          report.repositioned += r.changes;
          return;
        }
        if (!l.newPath) throw new Error(`new lesson ${l.id} has no newPath`);
        const file = path.join(dataDir, l.newPath);
        if (!fs.existsSync(file)) throw new Error(`new lesson ${l.id}: ${file} does not exist`);
        const md = sanitizeMarkdown(fs.readFileSync(file, 'utf8'));
        if (!md) throw new Error(`new lesson ${l.id}: guide text is empty`);
        insLesson.run(l.id, t.id, bid, li, l.n || null, l.title, l.stars ?? 5, l.desc || null, l.duration || null, l.isNew ? 1 : 0,
          JSON.stringify(l.tags || []), JSON.stringify(l.companies || []), l.lab || null,
          JSON.stringify(l.prereqs || []), JSON.stringify(l.objectives || []), JSON.stringify(l.sources || []), l.level || null, l.reviewedAt || null);
        insGuide.run(l.id, md, now);
        report.added.push(l.id);
      });
    });
  });

  // Pathways are generated from curriculum.json; replace them as import.js does.
  db.exec('DELETE FROM pathways; DELETE FROM pathway_lessons;');
  const insPathway = db.prepare('INSERT INTO pathways (id, title, description, kind, position) VALUES (?,?,?,?,?)');
  const insPL = db.prepare('INSERT INTO pathway_lessons (pathway_id, lesson_id, position, note) VALUES (?,?,?,?)');
  pathwaysJson.pathways.forEach((p, i) => {
    insPathway.run(p.id, p.title, p.description || null, p.kind, i);
    (p.lessons || []).forEach((l, j) => insPL.run(p.id, l.id, j, l.note || null));
    report.pathways++;
  });

  // Self-check before the caller commits: nothing existing was lost, every new lesson has a guide.
  const after = {
    lessons: db.prepare('SELECT COUNT(*) n FROM lessons').get().n,
    guides: db.prepare('SELECT COUNT(*) n FROM lesson_guides').get().n,
    docs: db.prepare('SELECT COUNT(*) n FROM lesson_documents').get().n,
  };
  if (after.lessons !== before.lessons + report.added.length) throw new Error('lesson count is not before + added');
  if (after.guides !== before.guides + report.added.length) throw new Error('guide count is not before + added');
  if (after.docs !== before.docs) throw new Error('lesson documents changed');
  report.before = before;
  report.after = after;
  return report;
}

function main() {
  const args = process.argv.slice(2);
  const i = args.indexOf('--data');
  const dataDir = path.resolve(i >= 0 ? args[i + 1] : path.join(ROOT, 'data'));
  const apply = args.includes('--apply');
  const { openDb } = require('../../db.js');
  const curriculum = JSON.parse(fs.readFileSync(path.join(dataDir, 'curriculum.json'), 'utf8'));
  const pathwaysJson = JSON.parse(fs.readFileSync(path.join(dataDir, 'pathways.json'), 'utf8'));
  const db = openDb(dataDir);
  let report;
  if (apply) {
    const dbFile = path.join(dataDir, 'algoarch.db');
    const backup = `${dbFile}.bak-new-lessons-${Date.now()}`;
    db.exec(`VACUUM INTO '${backup.replace(/'/g, "''")}'`);
    console.log('backup written to ' + backup);
    report = db.transaction(() => syncNewLessons(db, curriculum, pathwaysJson, dataDir))();
  } else {
    class Rollback extends Error {}
    try {
      db.transaction(() => { report = syncNewLessons(db, curriculum, pathwaysJson, dataDir); throw new Rollback('dry run'); })();
    } catch (e) { if (!(e instanceof Rollback)) { console.error('stopped, nothing was written: ' + e.message); process.exit(1); } }
  }
  console.log(JSON.stringify({ mode: apply ? 'applied' : 'dry run, rolled back', ...report }, null, 2));
}

if (require.main === module) {
  try { main(); } catch (e) { console.error('stopped, nothing was written: ' + e.message); process.exit(1); }
}

module.exports = { syncNewLessons, sanitizeMarkdown };
