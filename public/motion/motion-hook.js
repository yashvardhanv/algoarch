/* Lesson Motion Kit, hook. Puts a registered scene into a lesson page without touching the lesson text.
 * To add an animation to a lesson: write a scene in public/motion/<name>.js (it registers in MotionScenes), then add one row to
 * PLACEMENTS below: the lesson id, the scene, and the section heading it belongs under. The figure is inserted inside that section,
 * before its first code block (or at the end of the section if it has none).
 * The reader is a React bundle that renders the guide HTML; this file watches #reader-root and mounts once the guide is there. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(null);
  else root.MotionHook = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  var PLACEMENTS = {
    ai28: [{ scene: 'gradient-descent', heading: /gradient descent on a bowl/i }]
  };

  function placementsFor(lessonId) { return Object.prototype.hasOwnProperty.call(PLACEMENTS, lessonId) ? PLACEMENTS[lessonId] : []; }

  // Pure helper: given the section's child tag names after the heading (up to the next h2), where does the figure go?
  // Returns the index of the sibling to insert before, or tags.length for "at the end".
  function insertIndex(tags) {
    for (var i = 0; i < tags.length; i++) if (tags[i] === 'PRE') return i;
    return tags.length;
  }

  if (!root) return { PLACEMENTS: PLACEMENTS, placementsFor: placementsFor, insertIndex: insertIndex };

  var currentLesson = null;
  var player = {};

  function tryMount() {
    var host = document.getElementById('reader-root');
    if (!host || !currentLesson) return;
    var article = host.querySelector('article.markdown-content');
    if (!article) return;
    placementsFor(currentLesson).forEach(function (pl) {
      if (article.querySelector('.mo-figure[data-scene="' + pl.scene + '"]')) return;
      var scene = root.MotionScenes && root.MotionScenes[pl.scene];
      if (!scene) return;
      var heads = article.querySelectorAll('h2');
      var h = null;
      for (var i = 0; i < heads.length; i++) if (pl.heading.test(heads[i].textContent)) { h = heads[i]; break; }
      if (!h) return;
      var sibs = [], n = h.nextElementSibling;
      while (n && n.tagName !== 'H2' && n.tagName !== 'HR') { sibs.push(n); n = n.nextElementSibling; }
      var idx = insertIndex(sibs.map(function (s) { return s.tagName; }));
      var slot = document.createElement('div');
      slot.className = 'mo-slot';
      if (idx < sibs.length) sibs[idx].parentNode.insertBefore(slot, sibs[idx]);
      else if (sibs.length) sibs[sibs.length - 1].after(slot);
      else h.after(slot);
      var p = root.MotionPlayer.mount(slot, { title: scene.title, frames: scene.frames, fps: scene.fps, build: scene.build, caption: scene.caption });
      slot.querySelector('.mo-figure').setAttribute('data-scene', pl.scene);
      player[pl.scene] = p;
    });
  }

  function start() {
    var host = document.getElementById('reader-root');
    if (!host) return;
    var timer = 0;
    new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(tryMount, 60); }).observe(host, { childList: true, subtree: true });
    var orig = root.openLesson;
    if (typeof orig === 'function') {
      root.openLesson = function (id) { currentLesson = id; Object.keys(player).forEach(function (k) { try { player[k].destroy(); } catch (e) { /* already gone */ } }); player = {}; return orig.apply(this, arguments); };
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  return { PLACEMENTS: PLACEMENTS, placementsFor: placementsFor, insertIndex: insertIndex, tryMount: tryMount };
});
