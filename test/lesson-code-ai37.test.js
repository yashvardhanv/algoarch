'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');

function findPython() {
  for (const cmd of ['python', 'python3']) if (spawnSync(cmd, ['--version']).status === 0) return cmd;
  return null;
}
const py = findPython();

test('ai37 lesson code matches hand-computed values and brute-force properties', { skip: py ? false : 'python not installed', timeout: 120000 }, () => {
  const r = spawnSync(py, [
    path.join(__dirname, 'lesson_code', 'ai37_check.py'),
    path.join(__dirname, '..', 'data', 'new_lessons', 'ai37-evals-observability-tooling.md'),
  ], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.match(r.stdout, /ai37 code checks passed/);
});
