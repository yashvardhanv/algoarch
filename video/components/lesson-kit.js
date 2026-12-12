/* AlgoArch lesson-video kit. Every lesson video uses it; scenes are small functions that call these helpers.
 *
 *   Scenes.myScene = function (tl, ctx) { ... }          registered by lessons/<id>/scenes/<scene>.js
 *     tl   the master GSAP timeline (paused). Add tweens at ABSOLUTE seconds: ctx.t0 + local offset, or ctx.at('phrase').
 *     ctx  { id, el, t0, dur, end, words, at(phrase, n), after(phrase, n), W, H }
 *            el     the full-frame scene element; build your elements inside it (Kit.el(ctx.el, ...))
 *            at()   time (seconds) when the narrator starts saying `phrase` (n-th occurrence, 0 based); warns and falls back to t0
 *            after() time when the narrator finishes saying `phrase`
 *   Everything must be a pure function of time: no Date.now, no Math.random, no network.
 *   Safe area for content: x 100..1820, y 150..880 (chapter label above, captions below).
 */
(function () {
  'use strict';
  var Kit = (window.Kit = {});
  var PX = { left: 1, top: 1, right: 1, bottom: 1, width: 1, height: 1, fontSize: 1, lineHeight: 1, gap: 1, padding: 1, margin: 1, borderRadius: 1 };
  Kit.W = 1920; Kit.H = 1080;
  Kit.SAFE = { x: 100, y: 150, w: 1720, h: 730 };
  Kit.LINE_H = 49.6; // height of one line in a code card (32 px font, line-height 1.55)
  /* ---- sound cues: the animation helpers below record when something appears; tools/finish-lesson.js turns them into quiet
     sounds (tick, pop, chapter blip, chime) under the narration. Nothing plays in the page; it is only a list of {t, k, v}. ---- */
  Kit.sfxList = [];
  /** record a cue at absolute second t; kind: 'tick' | 'pop' | 'chapter' | 'chime'; v is the relative volume (default 1) */
  Kit.sfx = function (t, kind, v) { if (typeof t === 'number' && isFinite(t)) Kit.sfxList.push({ t: Math.round(t * 1000) / 1000, k: kind, v: v == null ? 1 : v }); };

  function css(e, o) { for (var k in o) { var v = o[k]; if (typeof v === 'number' && PX[k] && !(k === 'lineHeight' && v < 10)) v += 'px'; e.style[k] = v; } }   // a lineHeight below 10 is unitless (1.25)
  /** create a div inside parent: Kit.el(parent, 'card pad abs', '<b>html</b>', {left: 100, top: 200}) */
  Kit.el = function (parent, cls, html, style) {
    var e = document.createElement('div');
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (style) css(e, style);
    parent.appendChild(e);
    return e;
  };
  /** a full-frame svg for lines and arrows (coordinates are screen pixels) */
  Kit.svg = function (parent) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 1920 1080'); s.setAttribute('width', 1920); s.setAttribute('height', 1080);
    css(s, { position: 'absolute', left: 0, top: 0 }); s.style.pointerEvents = 'none'; s.style.overflow = 'visible';
    parent.appendChild(s);
    return s;
  };
  /** create an svg element with attributes: Kit.sv(svg, 'line', {x1:0,y1:0,x2:10,y2:10,stroke:'#fff','stroke-width':4}) */
  Kit.sv = function (parent, tag, attrs) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    parent.appendChild(e);
    return e;
  };
  /** a circle or rounded node centred at (x, y): Kit.node(el, {x, y, d: 90, label: 'f(3)', cls: 'node', color}) */
  Kit.node = function (parent, o) {
    var d = o.d || 90, w = o.w || d;
    var e = Kit.el(parent, 'node ' + (o.cls || ''), o.label == null ? '' : o.label, { left: o.x - w / 2, top: o.y - d / 2, width: w, height: d });
    if (o.color) { e.style.borderColor = o.color; }
    if (o.fs) e.style.fontSize = o.fs + 'px';
    return e;
  };
  /** a line from (x1,y1) to (x2,y2) that can be drawn with Kit.draw */
  Kit.edge = function (svg, x1, y1, x2, y2, color, width) {
    var l = Kit.sv(svg, 'line', { x1: x1, y1: y1, x2: x2, y2: y2, stroke: color || '#4b5563', 'stroke-width': width || 4, 'stroke-linecap': 'round' });
    var len = Math.hypot(x2 - x1, y2 - y1);
    l.setAttribute('stroke-dasharray', len); l.setAttribute('stroke-dashoffset', len);
    l.__len = len;
    return l;
  };
  /** arrow head path ending at (x2,y2); returns the line (drawable) */
  Kit.arrow = function (svg, x1, y1, x2, y2, color, width) {
    var l = Kit.edge(svg, x1, y1, x2, y2, color, width);
    var a = Math.atan2(y2 - y1, x2 - x1), s = 16, c = color || '#9fa5ac';
    var head = Kit.sv(svg, 'path', { d: 'M' + x2 + ' ' + y2 + ' L' + (x2 - s * Math.cos(a - 0.45)) + ' ' + (y2 - s * Math.sin(a - 0.45)) + ' L' + (x2 - s * Math.cos(a + 0.45)) + ' ' + (y2 - s * Math.sin(a + 0.45)) + ' Z', fill: c });
    head.style.opacity = 0; l.__head = head;
    return l;
  };

  /* ---- animation helpers (all take the master timeline first) ---- */
  /** fade and rise in */
  Kit.show = function (tl, target, t, o) {
    o = o || {};
    tl.fromTo(target, { opacity: 0, y: o.y == null ? 26 : o.y, x: o.x || 0, scale: o.scale || 1 },
      { opacity: 1, y: 0, x: 0, scale: 1, duration: o.d || 0.55, ease: o.ease || 'power3.out', stagger: o.stagger || 0 }, t);
  };
  /** spring pop in */
  Kit.pop = function (tl, target, t, o) {
    o = o || {};
    Kit.sfx(t, 'pop', 0.7);
    tl.fromTo(target, { opacity: 0, scale: o.from || 0.6 }, { opacity: 1, scale: 1, duration: o.d || 0.5, ease: 'back.out(1.7)', stagger: o.stagger || 0 }, t);
  };
  Kit.hide = function (tl, target, t, d) { tl.to(target, { opacity: 0, duration: d || 0.4, ease: 'power2.in' }, t); };
  /** move by dx, dy (relative) */
  Kit.move = function (tl, target, t, dx, dy, d, ease) { tl.to(target, { x: '+=' + dx, y: '+=' + dy, duration: d || 0.6, ease: ease || 'power2.inOut' }, t); };
  /** draw a line made by Kit.edge or Kit.arrow */
  Kit.draw = function (tl, line, t, d) {
    tl.to(line, { attr: { 'stroke-dashoffset': 0 }, duration: d || 0.5, ease: 'power2.out' }, t);
    if (line.__head) tl.to(line.__head, { opacity: 1, duration: 0.15 }, t + (d || 0.5) * 0.85);
  };
  Kit.fmt = function (v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
  /** number that counts from a to b: Kit.counter(tl, el, 0, 242785, t, 2.5) */
  Kit.counter = function (tl, el, from, to, t, d, o) {
    o = o || {}; var f = o.fmt || Kit.fmt, obj = { v: from };
    var nt = Math.max(3, Math.min(16, Math.round((d || 1.5) / 0.17)));   // a tick sound while the number rolls
    for (var q = 0; q < nt; q++) Kit.sfx(t + (d || 1.5) * q / nt, 'tick', 0.45);
    el.textContent = f(from);
    tl.to(obj, { v: to, duration: d || 1.5, ease: o.ease || 'power2.out', onUpdate: function () { el.textContent = f(obj.v); } }, t);
  };
  /** type plain text one letter at a time (plain text only, no html) */
  Kit.typeText = function (tl, el, t, d) {
    var s = el.textContent; el.textContent = '';
    var spans = [];
    for (var i = 0; i < s.length; i++) { var sp = document.createElement('span'); sp.textContent = s[i]; sp.style.opacity = 0; el.appendChild(sp); spans.push(sp); }
    tl.to(spans, { opacity: 1, duration: 0.01, stagger: (d || 1) / Math.max(1, s.length) }, t);
  };
  /** a code card. lines are html strings (use the .k .n .o .f .c .s spans). Returns {el, lines, hl} */
  Kit.codeCard = function (parent, o) {
    var card = Kit.el(parent, 'card code abs', '', { left: o.x, top: o.y, width: o.w || 1000 });
    Kit.el(card, 'bar', '<i></i><i></i><i></i><span style="margin-left:8px">' + (o.title || 'code') + '</span>');
    var p = document.createElement('pre'); card.appendChild(p);
    var bar = Kit.el(p, 'hlbar', '', { height: Kit.LINE_H, top: 22 });
    var lines = o.lines.map(function (h) { var l = document.createElement('span'); l.className = 'ln'; l.innerHTML = h || '&nbsp;'; p.appendChild(l); return l; });
    return {
      el: card, lines: lines, bar: bar,
      /** highlight line i from t for `hold` seconds */
      hl: function (tl, i, t, hold) {
        Kit.sfx(t, 'tick', 0.6);
        tl.set(bar, { top: 22 + i * Kit.LINE_H }, t);
        tl.fromTo(bar, { opacity: 0 }, { opacity: 1, duration: 0.25 }, t);
        tl.to(bar, { opacity: 0, duration: 0.3 }, t + (hold || 1.5));
      },
      /** reveal the lines one after another */
      reveal: function (tl, t, gap) { for (var q = 0; q < lines.length; q++) Kit.sfx(t + q * (gap || 0.5), 'tick', 0.5); tl.fromTo(lines, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.4, ease: 'power2.out', stagger: gap || 0.5 }, t); }
    };
  };

  /* ---- runtime: builds the master timeline from the lesson data (called by the generated index.html) ---- */
  function norm(w) { return String(w).toLowerCase().replace(/[^a-z0-9']/g, ''); }

  Kit.run = function (lesson, Scenes) {
    var tl = gsap.timeline({ paused: true });
    var words = lesson.words || [];
    var root = document.getElementById('root');

    lesson.scenes.forEach(function (sc, idx) {
      var el = document.getElementById('scene-' + sc.id);
      var t0 = sc.start, dur = sc.duration;
      var sw = words.filter(function (w) { return w.scene ? w.scene === sc.id : (w.start >= t0 - 0.02 && w.start < t0 + dur); });
      var nw = sw.map(function (w) { return norm(w.text); });
      function find(phrase, n) {
        var p = String(phrase).split(/\s+/).map(norm).filter(Boolean), hit = -1, seen = 0;
        for (var i = 0; i + p.length <= nw.length; i++) {
          var ok = true; for (var j = 0; j < p.length; j++) if (nw[i + j] !== p[j]) { ok = false; break; }
          if (ok) { if (seen === (n || 0)) { hit = i; break; } seen++; }
        }
        return hit < 0 ? null : { i: hit, len: p.length };
      }
      var ctx = {
        id: sc.id, data: sc.data || {}, course: lesson.course || [], el: el, t0: t0, dur: dur, end: t0 + dur, words: sw, W: 1920, H: 1080,
        at: function (phrase, n) { var h = find(phrase, n); if (!h) { console.warn('[kit] phrase not found in scene ' + sc.id + ': ' + phrase); return t0; } return sw[h.i].start; },
        after: function (phrase, n) { var h = find(phrase, n); if (!h) { console.warn('[kit] phrase not found in scene ' + sc.id + ': ' + phrase); return t0 + dur; } return sw[h.i + h.len - 1].end; }
      };
      // the scene fades in and out over 0.35 s
      tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power1.out' }, t0);
      tl.to(el, { opacity: 0, duration: 0.35, ease: 'power1.in' }, t0 + dur - 0.35);
      if (!sc.nochapter) {
        var ch = Kit.el(el, 'eyebrow', 'Chapter ' + sc.chapter + ' · ' + sc.title, { position: 'absolute', left: 100, top: 62, fontSize: 28 });
        Kit.show(tl, ch, t0 + 0.3, { y: 12, d: 0.5 });
        if (idx > 0) Kit.sfx(t0 + 0.3, 'chapter', 0.8);
        tl.to(ch, { opacity: 0, duration: 0.5 }, t0 + 4.3);
      }
      if (idx === lesson.scenes.length - 1) Kit.sfx(t0 + dur - 3.2, 'chime', 0.9);   // closing chime on the last card
      var fn = Scenes[sc.template || sc.id];
      if (fn) fn(tl, ctx);
      else console.warn('[kit] no scene function for ' + sc.id);
    });

    // captions: lines of a few words, current word lit
    var caps = document.getElementById('caps');
    var cw = lesson.capWords && lesson.capWords.length ? lesson.capWords : words;
    var line = [], lines = [];
    cw.forEach(function (w, i) {
      line.push(w);
      var last = i === cw.length - 1, brk = /[.!?:;]$/.test(w.text) || line.length >= 8 || (/,$/.test(w.text) && line.length >= 4);
      if (last || brk) { lines.push(line); line = []; }
    });
    lines.forEach(function (ln, li) {
      var d = Kit.el(caps, 'capline', '');
      var spans = ln.map(function (w) { var s = document.createElement('span'); s.className = 'capw'; s.textContent = w.text; d.appendChild(s); return s; });
      var next = lines[li + 1];
      var s0 = ln[0].start - 0.05, e0 = ln[ln.length - 1].end + 0.2;
      if (next) e0 = Math.min(e0, next[0].start - 0.06);   // never overlap the next line
      tl.set(d, { opacity: 1 }, s0); tl.set(d, { opacity: 0 }, e0);
      ln.forEach(function (w, i) {
        tl.fromTo(spans[i], { color: 'rgba(245,248,251,.62)' }, { color: '#ffffff', duration: 0.08, immediateRender: false }, w.start);
      });
    });

    // publish the sound cues for tools/finish-lesson.js (read from the page with a headless browser)
    var sd = document.createElement('script'); sd.type = 'application/json'; sd.id = 'sfx-data'; sd.textContent = JSON.stringify(Kit.sfxList);
    document.body.appendChild(sd);
    window.__timelines = window.__timelines || {};
    window.__timelines['main'] = tl;
    tl.seek(0);
    return tl;
  };
})();
