/* Plays the lesson animations (HyperFrames compositions: Three.js + GSAP, see video/lessons/) inside a lesson guide.
 * The same page is rendered to MP4 by HyperFrames, so the site and the videos share one source.
 * A composition registers a paused GSAP timeline on window.__timelines.main; this player drives it with
 * play, pause, scrub and speed. Each figure is mounted before the first code block under its section heading
 * and its page loads only when it scrolls near the viewport. */
(function () {
  'use strict';

  // heading text -> composition folder in /visuals
  var VISUALS = [
    { heading: /gradient descent on a bowl/i, name: 'gradient-descent', title: 'Gradient descent on the bowl: SGD, Momentum and Adam', duration: 30, poster: 11 }
  ];
  var W = 1920, H = 1080;

  var css = [
    '.lv{margin:1.4rem 0;border:1px solid var(--line,rgba(128,128,128,.3));border-radius:14px;overflow:hidden;background:#0b0f14;color:#f5f8fb}',
    '.lv-stage{position:relative;width:100%;aspect-ratio:16/9;background:#0b0f14;overflow:hidden}',
    '.lv-stage iframe{position:absolute;left:0;top:0;width:' + W + 'px!important;height:' + H + 'px!important;max-width:none!important;max-height:none!important;border:0;margin:0;transform-origin:0 0;background:#0b0f14}',
    '.lv-stage .lv-load{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:500 14px system-ui,sans-serif;color:#9fa5ac}',
    '.lv-bar{display:flex;align-items:center;gap:10px;padding:10px 12px;border-top:1px solid #2d333c;background:#12171e;font:500 13px system-ui,sans-serif}',
    '.lv-bar button{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;min-width:36px;height:36px;padding:0 10px;border-radius:8px;border:1px solid #2d333c;color:#f5f8fb;box-sizing:border-box}',
    '.lv-bar button:hover{background:#1b222b}',
    '.lv-bar button:focus-visible{outline:2px solid #f77e35;outline-offset:2px}',
    '.lv-bar button[aria-pressed="true"]{background:#f77e35;border-color:#f77e35;color:#0b0f14}',
    '.lv-bar input[type=range]{flex:1;min-width:60px;accent-color:#f77e35;height:36px}',
    '.lv-bar .lv-time{font-variant-numeric:tabular-nums;color:#9fa5ac;min-width:74px;text-align:right}',
    '.lv-cap{padding:8px 14px 12px;font:400 13px system-ui,sans-serif;color:#9fa5ac;background:#12171e}',
    '@media (max-width:640px){.lv-speed{display:none}.lv-bar{gap:6px;padding:8px}}'
  ].join('\n');
  var styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  function icon(kind) {
    var p = kind === 'play' ? '<path d="M7 4.5v11l9-5.5z" fill="currentColor"/>'
      : kind === 'pause' ? '<path d="M6 4.5h3v11H6zM11 4.5h3v11h-3z" fill="currentColor"/>'
      : kind === 'replay' ? '<path d="M10 4a6 6 0 1 1-5.7 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M4 3v5h5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
      : '<path d="M4 8V4h4M16 8V4h-4M4 12v4h4M16 12v4h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>';
    return '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">' + p + '</svg>';
  }

  function fmt(t) {
    var s = Math.max(0, t), m = Math.floor(s / 60), r = s - m * 60;
    return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
  }

  function mount(v, anchor) {
    var fig = document.createElement('figure');
    fig.className = 'lv';
    fig.setAttribute('aria-label', v.title);
    fig.innerHTML =
      '<div class="lv-stage"><div class="lv-load">Loading animation…</div></div>' +
      '<div class="lv-bar" role="group" aria-label="Animation controls">' +
      '<button type="button" class="lv-play" aria-label="Play">' + icon('play') + '</button>' +
      '<button type="button" class="lv-replay" aria-label="Replay from the start">' + icon('replay') + '</button>' +
      '<input class="lv-scrub" type="range" min="0" max="' + v.duration + '" step="0.05" value="' + v.poster + '" aria-label="Position in the animation">' +
      '<span class="lv-time" aria-live="off">' + fmt(v.poster) + '</span>' +
      '<span class="lv-speed"><button type="button" data-speed="1" aria-pressed="true" aria-label="Speed 1x">1×</button> <button type="button" data-speed="2" aria-pressed="false" aria-label="Speed 2x">2×</button></span>' +
      '<button type="button" class="lv-full" aria-label="Full screen">' + icon('full') + '</button>' +
      '</div>' +
      '<figcaption class="lv-cap">' + v.title + '. Drag the slider to scrub; the same scene is rendered to video.</figcaption>';
    anchor.parentNode.insertBefore(fig, anchor);

    var stage = fig.querySelector('.lv-stage');
    var play = fig.querySelector('.lv-play');
    var replay = fig.querySelector('.lv-replay');
    var scrub = fig.querySelector('.lv-scrub');
    var timeEl = fig.querySelector('.lv-time');
    var iframe = null, tl = null, raf = 0;

    function fit() {
      if (!iframe) return;
      iframe.style.transform = 'scale(' + (stage.clientWidth / W) + ')';
    }
    new ResizeObserver(fit).observe(stage);

    function setPlayIcon(on) {
      play.innerHTML = icon(on ? 'pause' : 'play');
      play.setAttribute('aria-label', on ? 'Pause' : 'Play');
    }
    function tick() {
      if (!tl) return;
      var t = tl.time();
      scrub.value = t;
      timeEl.textContent = fmt(t);
      if (tl.paused() || tl.progress() >= 1) { setPlayIcon(false); raf = 0; return; }
      raf = requestAnimationFrame(tick);
    }
    function start() { if (!raf) raf = requestAnimationFrame(tick); }

    play.addEventListener('click', function () {
      if (!tl) return;
      if (tl.paused() || tl.progress() >= 1) {
        if (tl.progress() >= 1) tl.time(0);
        tl.play(); setPlayIcon(true); start();
      } else { tl.pause(); setPlayIcon(false); }
    });
    replay.addEventListener('click', function () { if (!tl) return; tl.time(0); tl.play(); setPlayIcon(true); start(); });
    scrub.addEventListener('input', function () {
      if (!tl) return;
      tl.pause(); setPlayIcon(false);
      tl.time(parseFloat(scrub.value));
      timeEl.textContent = fmt(tl.time());
    });
    fig.querySelectorAll('[data-speed]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!tl) return;
        tl.timeScale(parseFloat(b.dataset.speed));
        fig.querySelectorAll('[data-speed]').forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
      });
    });
    fig.querySelector('.lv-full').addEventListener('click', function () {
      var el = stage.requestFullscreen ? stage : null;
      if (el) el.requestFullscreen().catch(function () {});
    });
    document.addEventListener('fullscreenchange', fit);
    fig.addEventListener('keydown', function (e) {
      if (e.target === scrub) return;
      if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); play.click(); }
    });

    function load() {
      iframe = document.createElement('iframe');
      iframe.title = v.title;
      iframe.setAttribute('loading', 'lazy');
      iframe.src = 'visuals/' + v.name + '/index.html';
      iframe.addEventListener('load', function () {
        var tries = 0;
        (function wait() {
          var w = iframe.contentWindow;
          if (w && w.__timelines && w.__timelines.main && w.__gdRender) {
            tl = w.__timelines.main;
            tl.pause();
            tl.time(v.poster);
            scrub.value = v.poster;
            var l = stage.querySelector('.lv-load'); if (l) l.remove();
            fit();
          } else if (tries++ < 100) setTimeout(wait, 100);
          else { var l2 = stage.querySelector('.lv-load'); if (l2) l2.textContent = 'The animation could not load.'; }
        })();
      });
      stage.appendChild(iframe);
      fit();
    }

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); load(); }
      }, { rootMargin: '400px' });
      io.observe(fig);
    } else load();
  }

  function scan() {
    var root = document.querySelector('.markdown-content');
    if (!root) return;
    VISUALS.forEach(function (v) {
      if (root.querySelector('.lv[data-visual="' + v.name + '"]')) return;
      var h = [].slice.call(root.querySelectorAll('h2, h3')).filter(function (x) { return v.heading.test(x.textContent); })[0];
      if (!h) return;
      // insert before the first code block of this section, else before the next heading
      var anchor = null, n = h.nextElementSibling;
      while (n && !/^H[1-3]$/.test(n.tagName)) {
        if (n.matches('pre, .guide-monaco')) { anchor = n; break; }
        n = n.nextElementSibling;
      }
      anchor = anchor || n;
      if (!anchor) return;
      mount(v, anchor);
      var fig = anchor.previousElementSibling;
      if (fig && fig.classList.contains('lv')) fig.dataset.visual = v.name;
    });
  }

  function start() {
    scan();
    new MutationObserver(function (m) {
      for (var i = 0; i < m.length; i++) if (m[i].addedNodes.length) { scan(); return; }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
