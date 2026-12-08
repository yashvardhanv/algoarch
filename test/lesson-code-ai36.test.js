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

test('ai36 mini-framework reproduces the agent-SDK primitives under scripted-model checks', { skip: py ? false : 'python not installed', timeout: 120000 }, () => {
  const r = spawnSync(py, [
    path.join(__dirname, 'lesson_code', 'ai36_check.py'),
    path.join(__dirname, '..', 'data', 'new_lessons', 'ai36-agent-sdks.md'),
  ], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
  assert.match(r.stdout, /ai36 code checks passed/);
});
