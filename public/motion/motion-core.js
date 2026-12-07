/* Lesson Motion Kit, core logic. No DOM, no timers: the player drives it with tick(dtMs).
 * A "timeline" is a position over N+1 frames (0..N). It is a small state machine:
 *   paused -> playing -> (ended when the last frame is reached) -> paused/playing again from the start via replay.
 * Reduced motion: play() refuses, so nothing advances on its own; the reader steps or scrubs by hand.
 * Works in the browser (window.MotionCore) and in Node (require) so the tests run the exact same code. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MotionCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var SPEEDS = [0.5, 1, 2, 4];

  function clampInt(n, lo, hi) {
    n = Math.round(Number(n));
    if (!isFinite(n)) return lo;
    return n < lo ? lo : n > hi ? hi : n;
  }

  // frames: number of steps after the first frame (positions are 0..frames). opts: { fps, reducedMotion, onChange }
  function createTimeline(frames, opts) {
    opts = opts || {};
    var last = Math.max(0, clampInt(frames, 0, 1e6));
    var fps = opts.fps > 0 ? opts.fps : 12;
    var reduced = !!opts.reducedMotion;
    var state = { pos: 0, status: 'paused', speed: 1 }; // status: paused | playing | ended
    var acc = 0; // milliseconds carried between frames
    var listeners = opts.onChange ? [opts.onChange] : [];

    function emit() { var snap = snapshot(); for (var i = 0; i < listeners.length; i++) listeners[i](snap); }
    function snapshot() {
      return { pos: state.pos, last: last, status: state.status, speed: state.speed, reducedMotion: reduced, atStart: state.pos === 0, atEnd: state.pos === last };
    }
    function setPos(p) {
      var np = clampInt(p, 0, last);
      var moved = np !== state.pos;
      state.pos = np;
      if (np === last && state.status === 'playing') state.status = 'ended';
      if (moved) emit();
      return moved;
    }

    return {
      get: snapshot,
      onChange: function (fn) { listeners.push(fn); },
      // A manual move always stops playback: the reader took over.
      seek: function (p) {
        var wasActive = state.status !== 'paused';
        state.status = 'paused'; acc = 0;
        var m = setPos(p);
        if (wasActive && !m) emit();
        else if (wasActive && m) { /* setPos already emitted with the new status */ }
        return state.pos;
      },
      step: function (d) { return this.seek(state.pos + (d === undefined ? 1 : d)); },
      play: function () {
        if (reduced || last === 0) return false;
        if (state.pos === last) { state.pos = 0; } // play at the end replays
        state.status = 'playing'; acc = 0; emit(); return true;
      },
      pause: function () { if (state.status === 'playing') { state.status = 'paused'; acc = 0; emit(); } },
      toggle: function () { return state.status === 'playing' ? (this.pause(), false) : this.play(); },
      setSpeed: function (s) { if (SPEEDS.indexOf(s) < 0) return state.speed; state.speed = s; emit(); return s; },
      setReducedMotion: function (v) { reduced = !!v; if (reduced && state.status === 'playing') { state.status = 'paused'; acc = 0; } emit(); },
      // Advance by elapsed wall time. Big gaps (a hidden tab) are capped so the scene does not leap.
      tick: function (dtMs) {
        if (state.status !== 'playing') return false;
        if (!(dtMs > 0)) return false;
        acc += Math.min(dtMs, 250) * state.speed;
        var per = 1000 / fps, n = Math.floor(acc / per);
        if (n < 1) return false;
        acc -= n * per;
        return setPos(state.pos + n);
      }
    };
  }

  // Keyboard map shared by every player. Returns an action name or null.
  function keyAction(key, shift) {
    switch (key) {
      case ' ': case 'k': case 'K': return 'toggle';
      case 'ArrowRight': return shift ? 'forward10' : 'forward';
      case 'ArrowLeft': return shift ? 'back10' : 'back';
      case 'Home': return 'start';
      case 'End': return 'end';
      default: return null;
    }
  }

  function applyAction(tl, action) {
    switch (action) {
      case 'toggle': tl.toggle(); break;
      case 'forward': tl.step(1); break;
      case 'back': tl.step(-1); break;
      case 'forward10': tl.step(10); break;
      case 'back10': tl.step(-10); break;
      case 'start': tl.seek(0); break;
      case 'end': tl.seek(tl.get().last); break;
      default: return false;
    }
    return true;
  }

  return { createTimeline: createTimeline, keyAction: keyAction, applyAction: applyAction, SPEEDS: SPEEDS, clampInt: clampInt };
});
