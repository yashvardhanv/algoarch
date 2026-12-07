'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Core = require('../public/motion/motion-core.js');
const Sim = require('../public/motion/gd-sim.js');
const Hook = require('../public/motion/motion-hook.js');

// ---- timeline state machine -------------------------------------------------------------------------------------------
test('starts paused at position 0', () => {
  const t = Core.createTimeline(10);
  assert.deepEqual(t.get(), { pos: 0, last: 10, status: 'paused', speed: 1, reducedMotion: false, atStart: true, atEnd: false });
});

test('seek and step never leave 0..last, and bad input is handled', () => {
  const t = Core.createTimeline(10);
  assert.equal(t.seek(-5), 0);
  assert.equal(t.seek(99), 10);
  assert.equal(t.step(-1000), 0);
  assert.equal(t.seek(NaN), 0);
  assert.equal(t.seek(3.6), 4);
  assert.equal(t.seek('7'), 7);
  assert.equal(t.step(), 8);
});

test('a timeline with zero frames cannot play', () => {
  const t = Core.createTimeline(0);
  assert.equal(t.play(), false);
  assert.equal(t.get().status, 'paused');
});

test('tick advances by fps, carries the remainder, and honours speed', () => {
  const t = Core.createTimeline(100, { fps: 10 });        // one frame per 100 ms
  t.play();
  assert.equal(t.tick(60), false);                         // not yet a whole frame
  assert.equal(t.get().pos, 0);
  assert.equal(t.tick(60), true);                          // 120 ms carried: one frame, 20 ms left over
  assert.equal(t.get().pos, 1);
  t.setSpeed(4);
  t.tick(100);                                             // 20 + 400 = 420 ms: four frames
  assert.equal(t.get().pos, 5);
});

test('tick does nothing unless playing, and ignores non-positive time', () => {
  const t = Core.createTimeline(10, { fps: 10 });
  assert.equal(t.tick(1000), false);
  t.play();
  assert.equal(t.tick(0), false);
  assert.equal(t.tick(-50), false);
  assert.equal(t.get().pos, 0);
});

test('a long gap (hidden tab) is capped so the scene does not leap', () => {
  const t = Core.createTimeline(1000, { fps: 10 });
  t.play();
  t.tick(60000);
  assert.equal(t.get().pos, 2);                            // 250 ms cap at 10 fps = 2 frames, remainder 50 ms
});

test('playing to the end stops at last and reports ended; play again replays from 0', () => {
  const t = Core.createTimeline(3, { fps: 10 });
  t.play();
  t.tick(250); t.tick(250);
  assert.equal(t.get().pos, 3);
  assert.equal(t.get().status, 'ended');
  assert.equal(t.tick(500), false);                        // does not run past the end
  assert.equal(t.get().pos, 3);
  assert.equal(t.play(), true);
  assert.deepEqual([t.get().pos, t.get().status], [0, 'playing']);
});

test('any manual seek or step pauses playback', () => {
  const t = Core.createTimeline(10, { fps: 10 });
  t.play(); t.tick(200);
  t.step(1);
  assert.equal(t.get().status, 'paused');
  t.play(); t.seek(2);
  assert.equal(t.get().status, 'paused');
  t.play(); t.seek(t.get().pos);                           // seeking to the same place still pauses
  assert.equal(t.get().status, 'paused');
});

test('seeking back from the ended state returns to paused', () => {
  const t = Core.createTimeline(2, { fps: 10 });
  t.play(); t.tick(250); t.tick(250);
  assert.equal(t.get().status, 'ended');
  t.step(-1);
  assert.deepEqual([t.get().pos, t.get().status], [1, 'paused']);
});

test('toggle plays and pauses; pause when not playing is a no-op', () => {
  const t = Core.createTimeline(10);
  assert.equal(t.toggle(), true);
  assert.equal(t.get().status, 'playing');
  assert.equal(t.toggle(), false);
  assert.equal(t.get().status, 'paused');
  t.pause();
  assert.equal(t.get().status, 'paused');
});

test('only the listed speeds are accepted', () => {
  const t = Core.createTimeline(10);
  assert.equal(t.setSpeed(2), 2);
  assert.equal(t.setSpeed(3), 2);
  assert.equal(t.setSpeed('x'), 2);
  assert.equal(t.get().speed, 2);
});

test('onChange fires on position and status changes, not on no-ops', () => {
  const seen = [];
  const t = Core.createTimeline(5, { fps: 10, onChange: (s) => seen.push(s.pos + ':' + s.status) });
  t.step(1);                                               // 1:paused
  t.step(-100);                                            // 0:paused
  t.step(-1);                                              // already at 0 and paused: no event
  t.play();                                                // 0:playing
  t.pause();                                               // 0:paused
  t.pause();                                               // no event
  assert.deepEqual(seen, ['1:paused', '0:paused', '0:playing', '0:paused']);
});

// ---- reduced motion ---------------------------------------------------------------------------------------------------
test('reduced motion: play is refused, nothing advances by itself, stepping and scrubbing still work', () => {
  const t = Core.createTimeline(10, { fps: 10, reducedMotion: true });
  assert.equal(t.play(), false);
  assert.equal(t.get().status, 'paused');
  assert.equal(t.tick(10000), false);
  assert.equal(t.get().pos, 0);
  t.step(1); t.seek(7);
  assert.equal(t.get().pos, 7);
  assert.equal(t.get().reducedMotion, true);
});

test('turning reduced motion on while playing pauses at once; turning it off allows play again', () => {
  const t = Core.createTimeline(10, { fps: 10 });
  t.play(); t.tick(200);
  t.setReducedMotion(true);
  assert.equal(t.get().status, 'paused');
  const at = t.get().pos;
  assert.equal(t.tick(1000), false);
  assert.equal(t.get().pos, at);
  t.setReducedMotion(false);
  assert.equal(t.play(), true);
});

// ---- keyboard ---------------------------------------------------------------------------------------------------------
test('key map and actions', () => {
  assert.equal(Core.keyAction(' ', false), 'toggle');
  assert.equal(Core.keyAction('k', false), 'toggle');
  assert.equal(Core.keyAction('ArrowRight', false), 'forward');
  assert.equal(Core.keyAction('ArrowRight', true), 'forward10');
  assert.equal(Core.keyAction('ArrowLeft', true), 'back10');
  assert.equal(Core.keyAction('Home', false), 'start');
  assert.equal(Core.keyAction('End', false), 'end');
  assert.equal(Core.keyAction('Enter', false), null);
  assert.equal(Core.keyAction('a', false), null);
  const t = Core.createTimeline(30);
  assert.equal(Core.applyAction(t, 'forward10'), true);
  assert.equal(t.get().pos, 10);
  Core.applyAction(t, 'end');
  assert.equal(t.get().pos, 30);
  Core.applyAction(t, 'back');
  assert.equal(t.get().pos, 29);
  Core.applyAction(t, 'start');
  assert.equal(t.get().pos, 0);
  assert.equal(Core.applyAction(t, 'nope'), false);
});

// ---- gradient descent simulation: must equal the numbers printed in lesson ai28 -----------------------------------------
const byId = Object.fromEntries(Sim.simulate(100).map((r) => [r.id, r]));
const last = (id) => byId[id].path[100].loss;
const near = (got, want, rel = 0.01) => assert.ok(Math.abs(got - want) <= rel * Math.abs(want), `${got} vs ${want}`);

test('final losses equal the lesson output (SGD lr 0.07, Momentum lr 0.1 mu 0.5, Adam lr 0.1)', () => {
  near(last('sgd'), 2.49e-7);
  near(last('momentum'), 1.14e-29, 0.02);
  near(last('adam'), 0.000112, 0.01);
});

test('every path has 101 points, starts at (1, 1) with loss 13, and loss matches the bowl formula', () => {
  for (const r of Object.values(byId)) {
    assert.equal(r.path.length, 101);
    assert.deepEqual([r.path[0].x, r.path[0].y, r.path[0].loss], [1, 1, 13]);
    for (const p of r.path) assert.ok(Math.abs(p.loss - (0.5 * p.x * p.x + 12.5 * p.y * p.y)) < 1e-12 * Math.max(1, p.loss));
  }
});

test('plain SGD follows the lesson law: x shrinks by 0.93 and y by 1 - 25 lr = -0.75 each step', () => {
  const p = byId.sgd.path;
  for (let i = 0; i < 30; i++) {
    near(p[i + 1].x, p[i].x * 0.93, 1e-9);
    near(p[i + 1].y, p[i].y * -0.75, 1e-9);
  }
});

test('SGD at lr 0.09 diverges (above the 2/25 limit) and the hand-checked first Momentum step is right', () => {
  const bad = Sim.run(Sim.sgd(0.09), 100);
  assert.ok(bad[100].loss > 1e19);
  const m = byId.momentum.path;
  assert.deepEqual([m[1].x, m[1].y], [1 - 0.1 * 1, 1 - 0.1 * 25]);   // v = g on the first step: (0.9, -1.5)
});

test('Adam first step moves each coordinate by exactly lr (bias-corrected m/sqrt(s) is 1)', () => {
  const a = byId.adam.path;
  near(a[1].x, 0.9, 1e-6);
  near(a[1].y, 0.9, 1e-6);
});

test('every point stays inside the plot domain the scene draws (x in [-0.4, 1.15], y in [-1.7, 1.15])', () => {
  for (const r of Object.values(byId)) for (const p of r.path) {
    assert.ok(p.x >= -0.4 && p.x <= 1.15, r.id + ' x ' + p.x);
    assert.ok(p.y >= -1.7 && p.y <= 1.15, r.id + ' y ' + p.y);
  }
});

// ---- hook registry ----------------------------------------------------------------------------------------------------
test('placements: ai28 has the gradient descent scene, other lessons have none, and the figure goes before the first code block', () => {
  assert.equal(Hook.placementsFor('ai28')[0].scene, 'gradient-descent');
  assert.ok(Hook.placementsFor('ai28')[0].heading.test('5. Gradient Descent on a Bowl'));
  assert.deepEqual(Hook.placementsFor('sy01'), []);
  assert.deepEqual(Hook.placementsFor(null), []);
  assert.deepEqual(Hook.placementsFor('__proto__'), []);
  assert.equal(Hook.insertIndex(['P', 'UL', 'P', 'PRE', 'PRE']), 3);
  assert.equal(Hook.insertIndex(['P', 'UL']), 2);
  assert.equal(Hook.insertIndex([]), 0);
});
