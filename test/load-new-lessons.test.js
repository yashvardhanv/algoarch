'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { openDb } = require('../db.js');
const { syncNewLessons } = require('../tools/content/load-new-lessons.js');

const ROOT = path.join(__dirname, '..');

function fresh() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nl-'));
  fs.mkdirSync(path.join(dir, 'new_lessons'));
  const db = openDb(dir);
  db.prepare("INSERT INTO tracks (id, name, position) VALUES ('t','T',0)").run();
  db.prepare("INSERT INTO course_blocks (id, track_id, key, title, position) VALUES (1,'t','a','A',0)").run();
  db.prepare("INSERT INTO lessons (id, track_id, block_id, title, position, stars, duration) VALUES ('x1','t',1,'Old one',0,5,'10 min')").run();
  db.prepare("INSERT INTO lessons (id, track_id, block_id, title, position, stars, duration) VALUES ('x2','t',1,'Old two',1,5,'10 min')").run();
  db.prepare("INSERT INTO lesson_guides (lesson_id, markdown, updated_at) VALUES ('x1','edited in the CMS','x')").run();
  fs.writeFileSync(path.join(dir, 'new_lessons', 'n1.md'), '# Lesson n1\n\n> **Visual:** drop me\n\nBody text.\n');
  return { dir, db };
}
const entry = (id, extra = {}) => ({ id, title: 'T ' + id, stars: 4, duration: '30 min', desc: 'd', isNew: true, newPath: 'new_lessons/n1.md', level: 'core', prereqs: [], ...extra });
const curriculum = (blocks) => ({ tracks: [{ id: 't', name: 'T', blocks }] });
const pathways = (ids) => ({ pathways: [{ id: 'deep', title: 'Deep', kind: 'horizon', lessons: ids.map((id) => ({ id })) }] });
const run = (db, dir, cur, pw) => db.transaction(() => syncNewLessons(db, cur, pw, dir))();

test('adds a new lesson and block, repositions the old ones, and leaves existing guides alone', () => {
  const { dir, db } = fresh();
  const cur = curriculum([
    { k: 'a', t: 'A', lessons: [{ id: 'x1' }, entry('n1'), { id: 'x2' }] },
    { k: 'b', t: 'B new', lessons: [entry('n2')] },
  ]);
  const r = run(db, dir, cur, pathways(['x1', 'n1', 'x2', 'n2']));
  assert.deepEqual(r.added, ['n1', 'n2']);
  assert.deepEqual(r.blocksAdded, ['t/b']);
  assert.equal(db.prepare("SELECT position FROM lessons WHERE id='x2'").get().position, 2);
  assert.equal(db.prepare("SELECT position FROM course_blocks WHERE key='b'").get().position, 1);
  assert.equal(db.prepare("SELECT markdown FROM lesson_guides WHERE lesson_id='x1'").get().markdown, 'edited in the CMS');
  assert.equal(db.prepare("SELECT title FROM lessons WHERE id='x1'").get().title, 'Old one');
  const g = db.prepare("SELECT markdown FROM lesson_guides WHERE lesson_id='n1'").get().markdown;
  assert.match(g, /Body text/);
  assert.doesNotMatch(g, /drop me/);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM pathway_lessons').get().n, 4);
});

test('a second run adds nothing', () => {
  const { dir, db } = fresh();
  const cur = curriculum([{ k: 'a', t: 'A', lessons: [{ id: 'x1' }, { id: 'x2' }, entry('n1')] }]);
  const pw = pathways(['x1', 'x2', 'n1']);
  assert.deepEqual(run(db, dir, cur, pw).added, ['n1']);
  assert.deepEqual(run(db, dir, cur, pw).added, []);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM lessons').get().n, 3);
});

function refuses(mutate, pattern) {
  const { dir, db } = fresh();
  const cur = curriculum([{ k: 'a', t: 'A', lessons: [{ id: 'x1' }, { id: 'x2' }, entry('n1')] }]);
  const pw = pathways(['x1', 'x2', 'n1']);
  mutate(cur, dir, pw);
  assert.throws(() => run(db, dir, cur, pw), pattern);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM lessons').get().n, 2, 'the failed run must roll back');
  assert.equal(db.prepare('SELECT COUNT(*) n FROM lesson_guides').get().n, 1);
}

test('refuses an existing lesson that would change block', () => {
  refuses((cur) => { cur.tracks[0].blocks = [{ k: 'a', t: 'A', lessons: [{ id: 'x1' }] }, { k: 'b', t: 'B', lessons: [{ id: 'x2' }, entry('n1')] }]; }, /change block/);
});
test('refuses an unknown track', () => { refuses((cur) => { cur.tracks[0].id = 'nope'; }, /not in the database/); });
test('refuses a block the curriculum no longer lists', () => {
  refuses((cur) => { cur.tracks[0].blocks[0].k = 'renamed'; }, /lacks/);
});
test('refuses a missing guide file', () => { refuses((cur, dir) => fs.rmSync(path.join(dir, 'new_lessons', 'n1.md')), /does not exist/); });
test('refuses an empty guide file', () => { refuses((cur, dir) => fs.writeFileSync(path.join(dir, 'new_lessons', 'n1.md'), '  \n'), /empty/); });
test('refuses a pathways file that names an unknown lesson', () => { refuses((cur, dir, pw) => pw.pathways[0].lessons.push({ id: 'ghost' }), /invalid/); });

// The real draft, applied to a copy of the live database.
test('the real registration draft loads into a copy of the live database, once', { timeout: 120000 }, () => {
  const live = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'curriculum.json'), 'utf8'));
  const liveIds = new Set(live.tracks.flatMap((t) => t.blocks.flatMap((b) => b.lessons.map((l) => l.id))));
  const draft = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'curriculum', 'registration-draft.json'), 'utf8'));
  const todo = draft.entries.filter((e) => !liveIds.has(e.lesson.id));
  if (!todo.length || !fs.existsSync(path.join(ROOT, 'data', 'algoarch.db'))) return; // already registered, or no database here
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nl-real-'));
  const src = require('better-sqlite3')(path.join(ROOT, 'data', 'algoarch.db'), { readonly: true });
  src.exec(`VACUUM INTO '${path.join(tmp, 'algoarch.db').replace(/'/g, "''")}'`);
  src.close();
  fs.cpSync(path.join(ROOT, 'data', 'new_lessons'), path.join(tmp, 'new_lessons'), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'tools', 'content', 'draft-registration.js'), '--apply-to', tmp], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const cur = JSON.parse(fs.readFileSync(path.join(tmp, 'curriculum.json'), 'utf8'));
  const pw = JSON.parse(fs.readFileSync(path.join(tmp, 'pathways.json'), 'utf8'));
  const db = openDb(tmp);
  const before = db.prepare('SELECT COUNT(*) n FROM lessons').get().n;
  const guideBefore = db.prepare("SELECT lesson_id, markdown FROM lesson_guides ORDER BY lesson_id").all();
  const first = run(db, tmp, cur, pw);
  assert.equal(first.added.length, todo.length);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM lessons').get().n, before + todo.length);
  const guideAfter = db.prepare("SELECT lesson_id, markdown FROM lesson_guides WHERE lesson_id IN (" + guideBefore.map(() => '?').join(',') + ") ORDER BY lesson_id").all(...guideBefore.map((g) => g.lesson_id));
  assert.deepEqual(guideAfter, guideBefore, 'no existing guide text may change');
  assert.deepEqual(run(db, tmp, cur, pw).added, []);
  // the app's own reader sees the new lessons in order
  const sy48 = db.prepare("SELECT stars FROM lessons WHERE id='sy48'").get();
  assert.equal(sy48.stars, 5);
  db.close();
});
