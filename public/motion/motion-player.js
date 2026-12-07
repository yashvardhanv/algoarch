/* Lesson Motion Kit, player. Wraps a scene in a figure with play/pause, step, scrub, speed and a caption.
 *   MotionPlayer.mount(container, {
 *     title,                       figure label (also the accessible name)
 *     frames,                      number of steps after the first (positions 0..frames)
 *     fps,                         playback rate at 1x (default 12)
 *     build(stageEl) -> { update(pos) }   draws the scene once, then repaints for a position
 *     caption(pos) -> string       one plain sentence for the current position
 *     unit                         word for a position in the readout (default "Step")
 *   }) -> { timeline, destroy() }
 * Keyboard: Space or K play/pause, Left/Right step (Shift: 10), Home/End. Reduced motion: no autoplay, step and scrub only.
 * Needs motion-core.js loaded first. Colours and sizes come from the app's CSS tokens (see motion.css). */
(function (root) {
  'use strict';
  var Core = root.MotionCore;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in (attrs || {})) { if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  // Authored icons: one 16px grid, 1.75 stroke, round caps.
  var ICONS = {
    play: '<path d="M5 3.5v9l7.5-4.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M5 3.5v9M11 3.5v9" />',
    back: '<path d="M10 3.5L5.5 8 10 12.5M3 3.5v9" />',
    forward: '<path d="M6 3.5L10.5 8 6 12.5M13 3.5v9" />'
  };
  function icon(name) {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', '0 0 16 16'); s.setAttribute('width', '16'); s.setAttribute('height', '16');
    s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'mo-icon');
    s.innerHTML = ICONS[name];
    return s;
  }

  var uid = 0;
  function mount(container, cfg) {
    uid += 1;
    var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var tl = Core.createTimeline(cfg.frames, { fps: cfg.fps, reducedMotion: !!(mq && mq.matches) });
    var unit = cfg.unit || 'Step';

    var figure = el('figure', { class: 'mo-figure', 'aria-label': cfg.title });
    var head = el('figcaption', { class: 'mo-title', text: cfg.title });
    var stage = el('div', { class: 'mo-stage', tabindex: '0', role: 'group',
      'aria-label': cfg.title + ' animation. Space plays or pauses, arrow keys step, Home and End jump to the ends.' });
    var caption = el('p', { class: 'mo-caption', 'aria-live': 'polite' });

    var bPlay = el('button', { type: 'button', class: 'mo-btn mo-play', 'aria-label': 'Play' });
    var bBack = el('button', { type: 'button', class: 'mo-btn', 'aria-label': 'Previous step' }, [icon('back')]);
    var bFwd = el('button', { type: 'button', class: 'mo-btn', 'aria-label': 'Next step' }, [icon('forward')]);
    var rangeId = 'mo-range-' + uid;
    var range = el('input', { type: 'range', class: 'mo-range', id: rangeId, min: '0', max: String(cfg.frames), step: '1', value: '0', 'aria-label': unit + ' position' });
    var readout = el('output', { class: 'mo-readout', for: rangeId });
    var speed = el('select', { class: 'mo-speed', 'aria-label': 'Playback speed' });
    Core.SPEEDS.forEach(function (s) { var o = el('option', { value: String(s), text: s + 'x' }); if (s === 1) o.selected = true; speed.appendChild(o); });
    var note = el('p', { class: 'mo-note', hidden: '' });
    var controls = el('div', { class: 'mo-controls' }, [bPlay, bBack, bFwd, range, readout, speed]);
    figure.appendChild(head); figure.appendChild(stage); figure.appendChild(controls); figure.appendChild(note); figure.appendChild(caption);
    container.appendChild(figure);

    var scene = cfg.build(stage);

    function paint(snap) {
      scene.update(snap.pos);
      range.value = String(snap.pos);
      range.style.setProperty('--mo-fill', (snap.last ? (100 * snap.pos / snap.last) : 0) + '%');
      readout.textContent = unit + ' ' + snap.pos + ' of ' + snap.last;
      caption.textContent = cfg.caption ? cfg.caption(snap.pos) : '';
      // Announce while paused; stay quiet while the scene is running.
      caption.setAttribute('aria-live', snap.status === 'playing' ? 'off' : 'polite');
      var playing = snap.status === 'playing';
      bPlay.replaceChildren(icon(playing ? 'pause' : 'play'));
      bPlay.setAttribute('aria-label', playing ? 'Pause' : (snap.status === 'ended' || snap.atEnd ? 'Replay' : 'Play'));
      bPlay.disabled = snap.reducedMotion;
      bBack.disabled = snap.atStart; bFwd.disabled = snap.atEnd;
      speed.disabled = snap.reducedMotion;
      note.hidden = !snap.reducedMotion;
      if (snap.reducedMotion) note.textContent = 'Your system asks for reduced motion, so this does not play on its own. Use the step buttons or the slider.';
      figure.classList.toggle('is-playing', playing);
      if (playing) loop(); // idempotent
    }

    var raf = 0, lastT = 0;
    function frame(t) {
      raf = 0;
      var s = tl.get();
      if (s.status !== 'playing') return;
      tl.tick(lastT ? t - lastT : 0);
      lastT = t;
      if (tl.get().status === 'playing') raf = root.requestAnimationFrame(frame);
    }
    function loop() { if (!raf) { lastT = 0; raf = root.requestAnimationFrame(frame); } }

    tl.onChange(paint);
    bPlay.addEventListener('click', function () { tl.toggle(); });
    bBack.addEventListener('click', function () { tl.step(-1); });
    bFwd.addEventListener('click', function () { tl.step(1); });
    range.addEventListener('input', function () { tl.seek(Number(range.value)); });
    speed.addEventListener('change', function () { tl.setSpeed(Number(speed.value)); });
    stage.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var a = Core.keyAction(e.key, e.shiftKey);
      if (a && Core.applyAction(tl, a)) e.preventDefault();
    });

    function onMotionPref() { tl.setReducedMotion(!!(mq && mq.matches)); }
    if (mq && mq.addEventListener) mq.addEventListener('change', onMotionPref);
    function onVis() { if (document.hidden) tl.pause(); }
    document.addEventListener('visibilitychange', onVis);
    var io = null;
    if (root.IntersectionObserver) {
      io = new IntersectionObserver(function (entries) { if (!entries[0].isIntersecting) tl.pause(); }, { threshold: 0.1 });
      io.observe(figure);
    }

    paint(tl.get());
    return {
      timeline: tl,
      destroy: function () {
        tl.pause();
        if (raf) root.cancelAnimationFrame(raf);
        if (mq && mq.removeEventListener) mq.removeEventListener('change', onMotionPref);
        document.removeEventListener('visibilitychange', onVis);
        if (io) io.disconnect();
        figure.remove();
      }
    };
  }

  root.MotionPlayer = { mount: mount, el: el, SVGNS: SVGNS };
})(typeof self !== 'undefined' ? self : this);
