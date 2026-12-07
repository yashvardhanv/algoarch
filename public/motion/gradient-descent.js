/* Flagship scene: gradient descent on the bowl in lesson ai28, section 5.
 * Top: the bowl's contour lines with SGD, Momentum and Adam rolling from (1, 1). Bottom: loss on a log scale.
 * Needs gd-sim.js, motion-core.js and motion-player.js. Registers itself as MotionScenes['gradient-descent']. */
(function (root) {
  'use strict';
  var Sim = root.GdSim, P = root.MotionPlayer;
  var NS = P.SVGNS;

  // Geometry (viewBox units). The bowl is stretched on purpose: the plot is wider than tall, curvature 1 vs 25.
  var W = 640, H = 516;
  var A = { x0: 52, x1: 624, y0: 14, y1: 250 };            // contour plot
  var B = { x0: 52, x1: 624, y0: 356, y1: 470 };            // loss chart
  var DX = [-0.4, 1.15], DY = [-1.7, 1.15];                 // covers every path: momentum's first step lands at y = -1.5
  var LOG_TOP = 2, LOG_FLOOR = -12;                         // chart range in log10(loss); below the floor is drawn on the floor
  var LEVELS = [0.005, 0.03, 0.15, 0.6, 2.4, 13];           // 13 is the contour through the start (1, 1)
  var MARK = { sgd: 'circle', momentum: 'square', adam: 'triangle' };

  function sx(x) { return A.x0 + (x - DX[0]) / (DX[1] - DX[0]) * (A.x1 - A.x0); }
  function sy(y) { return A.y1 - (y - DY[0]) / (DY[1] - DY[0]) * (A.y1 - A.y0); }
  function lg(l) { var v = Math.log10(Math.max(l, 1e-300)); return Math.min(LOG_TOP, Math.max(LOG_FLOOR, v)); }
  function cx(i, n) { return B.x0 + i / n * (B.x1 - B.x0); }
  function cy(l) { return B.y1 - (lg(l) - LOG_FLOOR) / (LOG_TOP - LOG_FLOOR) * (B.y1 - B.y0); }

  function svg(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    for (var k in (attrs || {})) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function fmt(v) {
    if (v === 0) return '0';
    var a = Math.abs(v);
    if (a >= 0.01 && a < 1000) return String(Number(v.toPrecision(3)));
    var e = v.toExponential(2).split('e');
    return e[0] + 'e' + (Number(e[1]) < 0 ? '-' : '+') + Math.abs(Number(e[1]));
  }
  function marker(kind, id) {
    var cls = 'mo-s mo-' + id;
    if (kind === 'square') return svg('rect', { class: cls, x: -4.5, y: -4.5, width: 9, height: 9, rx: 1.5 });
    if (kind === 'triangle') return svg('path', { class: cls, d: 'M0 -6 L5.5 4 L-5.5 4 Z' });
    return svg('circle', { class: cls, r: 5 });
  }

  function build(stage) {
    var runs = Sim.simulate(100);
    var n = runs[0].path.length - 1;
    var root_ = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'mo-svg', role: 'img',
      'aria-label': 'Three optimizers rolling down a bowl that is 25 times steeper in y than in x, with their loss on a log scale below.' });
    var defs = svg('defs'), clip = svg('clipPath', { id: 'mo-gd-clip' });
    clip.appendChild(svg('rect', { x: A.x0, y: A.y0, width: A.x1 - A.x0, height: A.y1 - A.y0 }));
    defs.appendChild(clip); root_.appendChild(defs);

    // plot frame, axes and contours
    var gA = svg('g', { class: 'mo-grid' });
    gA.appendChild(svg('rect', { class: 'mo-frame', x: A.x0, y: A.y0, width: A.x1 - A.x0, height: A.y1 - A.y0 }));
    var gc = svg('g', { 'clip-path': 'url(#mo-gd-clip)' });
    LEVELS.forEach(function (c) {
      gc.appendChild(svg('ellipse', { class: 'mo-contour', cx: sx(0), cy: sy(0), rx: Math.sqrt(2 * c) * (sx(1) - sx(0)), ry: Math.sqrt(c / 12.5) * (sy(0) - sy(1)) }));
    });
    gA.appendChild(gc);
    gA.appendChild(svg('line', { class: 'mo-axis', x1: sx(0), x2: sx(0), y1: A.y0, y2: A.y1 }));
    gA.appendChild(svg('line', { class: 'mo-axis', x1: A.x0, x2: A.x1, y1: sy(0), y2: sy(0) }));
    gA.appendChild(svg('text', { class: 'mo-tick', x: A.x1 - 4, y: sy(0) - 6, 'text-anchor': 'end' }, 'x'));
    gA.appendChild(svg('text', { class: 'mo-tick', x: sx(0) + 6, y: A.y0 + 13 }, 'y'));
    gA.appendChild(svg('text', { class: 'mo-tick', x: sx(1) - 9, y: sy(1) + 4, 'text-anchor': 'end' }, 'start (1, 1)'));
    var minimum = svg('circle', { class: 'mo-min', cx: sx(0), cy: sy(0), r: 3 });
    gA.appendChild(minimum);
    root_.appendChild(gA);

    // loss chart frame and log ticks
    var gB = svg('g', { class: 'mo-grid' });
    gB.appendChild(svg('rect', { class: 'mo-frame', x: B.x0, y: B.y0, width: B.x1 - B.x0, height: B.y1 - B.y0 }));
    [0, -4, -8, -12].forEach(function (e) {
      var y = B.y1 - (e - LOG_FLOOR) / (LOG_TOP - LOG_FLOOR) * (B.y1 - B.y0);
      gB.appendChild(svg('line', { class: 'mo-gridline', x1: B.x0, x2: B.x1, y1: y, y2: y }));
      gB.appendChild(svg('text', { class: 'mo-tick', x: B.x0 - 6, y: y + 4, 'text-anchor': 'end' }, e === 0 ? '1' : '1e' + e));
    });
    [0, 25, 50, 75, 100].forEach(function (i) {
      gB.appendChild(svg('text', { class: 'mo-tick', x: cx(i, n), y: B.y1 + 16, 'text-anchor': 'middle' }, String(i)));
    });
    gB.appendChild(svg('text', { class: 'mo-tick', x: B.x1, y: B.y0 - 8, 'text-anchor': 'end' }, 'loss, log scale (floor 1e-12)'));
    gB.appendChild(svg('text', { class: 'mo-tick', x: (B.x0 + B.x1) / 2, y: B.y1 + 33, 'text-anchor': 'middle' }, 'step'));
    root_.appendChild(gB);

    var cursor = svg('line', { class: 'mo-cursor', y1: B.y0, y2: B.y1 });
    root_.appendChild(cursor);

    // legend: shape plus name, so colour is never the only cue
    var parts = runs.map(function (r, i) {
      var g = svg('g', { transform: 'translate(' + (A.x0 + i * 190) + ' 284)' });
      var m = marker(MARK[r.id], r.id); m.setAttribute('transform', 'translate(6 0)');
      g.appendChild(m);
      g.appendChild(svg('text', { class: 'mo-leg', x: 20, y: 4 }, r.label));
      g.appendChild(svg('text', { class: 'mo-leg-d', x: 20, y: 20 }, r.detail));
      var val = svg('text', { class: 'mo-leg-v', x: 20, y: 36 });
      g.appendChild(val);
      root_.appendChild(g);
      return val;
    });

    var series = runs.map(function (r) {
      var trail = svg('polyline', { class: 'mo-trail mo-' + r.id, 'clip-path': 'url(#mo-gd-clip)', fill: 'none' });
      var line = svg('polyline', { class: 'mo-line mo-' + r.id, fill: 'none' });
      var head = marker(MARK[r.id], r.id); head.setAttribute('class', head.getAttribute('class') + ' mo-head');
      var tip = marker(MARK[r.id], r.id); tip.setAttribute('class', tip.getAttribute('class') + ' mo-head');
      root_.appendChild(trail); root_.appendChild(line); root_.appendChild(head); root_.appendChild(tip);
      return { r: r, trail: trail, line: line, head: head, tip: tip };
    });
    stage.appendChild(root_);

    function update(pos) {
      series.forEach(function (s, i) {
        var pts = s.r.path.slice(0, pos + 1);
        s.trail.setAttribute('points', pts.map(function (p) { return sx(p.x).toFixed(1) + ',' + sy(p.y).toFixed(1); }).join(' '));
        s.line.setAttribute('points', pts.map(function (p, k) { return cx(k, n).toFixed(1) + ',' + cy(p.loss).toFixed(1); }).join(' '));
        var cur = s.r.path[pos];
        // the head follows the path inside the plot; clamp so a point never leaves the frame
        var hx = Math.min(A.x1, Math.max(A.x0, sx(cur.x))), hy = Math.min(A.y1, Math.max(A.y0, sy(cur.y)));
        s.head.setAttribute('transform', 'translate(' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ')');
        s.tip.setAttribute('transform', 'translate(' + cx(pos, n).toFixed(1) + ' ' + cy(cur.loss).toFixed(1) + ')');
        parts[i].textContent = fmt(cur.loss);
      });
      cursor.setAttribute('x1', cx(pos, n)); cursor.setAttribute('x2', cx(pos, n));
    }
    return { update: update, runs: runs };
  }

  var cache = null;
  function captionCached(pos) {
    if (!cache) { cache = Sim.simulate(100); }
    var vals = cache.map(function (r) { return r.label + ' ' + fmt(r.path[pos].loss); });
    if (pos === 0) return 'All three start at (1, 1), where the loss is 13. The bowl is 25 times steeper in y than in x, so one step size has to suit both directions.';
    if (pos === 100) return 'After 100 steps the losses are ' + vals.join(', ') + '. Plain SGD at lr 0.07 is stable but slow along the flat x direction.';
    return 'Step ' + pos + '. Loss: ' + vals.join(', ') + '.';
  }

  var scenes = root.MotionScenes = root.MotionScenes || {};
  scenes['gradient-descent'] = {
    title: 'Three optimizers on the same bowl',
    frames: 100, fps: 10,
    build: build, caption: captionCached
  };
})(typeof self !== 'undefined' ? self : this);
