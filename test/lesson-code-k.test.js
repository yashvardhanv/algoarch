'use strict';
// Wave 4 (letter k): sy47 lesson code. Skips when python is absent.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

function findPython() {
  for (const cmd of ['python', 'python3']) {
    const r = spawnSync(cmd, ['--version']);
    if (r.status === 0) return cmd;
  }
  return null;
}

const py = findPython();
const lesson = (f) => path.join(__dirname, '..', 'data', 'new_lessons', f);
const check = (f) => path.join(__dirname, 'lesson_code', f);

function codeTest(id, file, title) {
  test(`${id} lesson code matches ${title}`, { skip: py ? false : 'python not installed' }, () => {
    const r = spawnSync(py, [check(`${id}_check.py`), lesson(file)], { encoding: 'utf8', timeout: 300000 });
    assert.equal(r.status, 0, r.stderr || r.stdout);
    assert.match(r.stdout, new RegExp(`${id} code checks passed`));
  });
}

codeTest('sy47', 'sy47-data-modeling-schema-design.md', 'enumerated dependency definitions, a lossless BCNF split, the page model and the SQL behaviour in SQLite');
codeTest('sy53', 'sy53-workflow-orchestration.md', 'crash points, determinism rules and replay cost of the durable-execution model');
