// Scene "cache": dynamic programming is recursion plus one cache; compare calls with distinct inputs; the 10 by 10 grid.
// Numbers are the lesson's tested values: fib(5) makes 15 calls over 6 distinct inputs; paths_naive(10, 10) makes 369,511 calls;
// paths_memo stores 120 entries (the 11 x 11 grid of sub-inputs without (0, 0)).
Scenes.cache = function (tl, ctx) {
  var el = ctx.el;
  var RED = '#ff6b81', GRN = '#3ddc97', ACC = '#f77e35';
  function group() { return Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 }); }

  /* ================= beat 1: recursion + one cache = dynamic programming ================= */
  var g1 = group();
  var row = Kit.el(g1, 'abs', '', { left: 100, top: 250, width: 1720, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 26 });
  function chip(text, color) {
    var c = Kit.el(row, 'card', text, { padding: '22px 34px', fontSize: 56, fontWeight: 800 });
    c.style.fontFamily = 'var(--sans)'; c.style.color = color; c.style.letterSpacing = '-0.01em';
    return c;
  }
  function sign(t) { var s = Kit.el(row, 'h2 mute', t, {}); return s; }
  var cRec = chip('recursion', '#f5f8fb'), s1 = sign('+'), cCache = chip('one cache', ACC), s2 = sign('='), cDp = chip('dynamic programming', GRN);
  var tStart = ctx.t0;   // the narrator's first word starts a hair before the scene, so anchor on the scene start
  Kit.show(tl, cRec, tStart + 0.05, { y: 26 });
  Kit.show(tl, [s1, cCache], tStart + 0.7, { y: 26, stagger: 0.12 });
  Kit.show(tl, [s2, cDp], tStart + 1.5, { y: 26, stagger: 0.12 });

  // the sentence, then six inputs each computed exactly once
  var sentence = Kit.el(g1, 'h2', 'each <span class="grn">distinct input</span> is computed <span class="acc">once</span>', { position: 'absolute', left: 100, top: 440, width: 1720, textAlign: 'center' });
  Kit.show(tl, sentence, ctx.at('where each distinct'), { y: 20 });
  var svg1 = Kit.svg(g1);
  var tOnce = ctx.at('computed once');
  var boxes = [];
  for (var i = 0; i < 6; i++) {
    var bx = 420 + i * 216, by = 690;
    var b = Kit.node(g1, { x: bx + 65, y: by, d: 84, w: 130, cls: 'sq', label: 'fib(' + i + ')', fs: 32 });
    gsap.set(b, { opacity: 0 });
    boxes.push(b);
    // a green tick drawn beside each box
    var tx = bx + 65, ty = by + 70;
    var l1 = Kit.edge(svg1, tx - 16, ty, tx - 5, ty + 12, GRN, 7), l2 = Kit.edge(svg1, tx - 5, ty + 12, tx + 18, ty - 14, GRN, 7);
    var t0 = ctx.at('each distinct') + 0.35 + i * ((tOnce - ctx.at('each distinct')) / 6.5);
    Kit.pop(tl, b, t0, { from: 0.75, d: 0.4 });
    Kit.draw(tl, l1, t0 + 0.3, 0.18); Kit.draw(tl, l2, t0 + 0.45, 0.22);
    tl.to(b, { borderColor: GRN, duration: 0.25 }, t0 + 0.45);
  }
  var computedOnce = Kit.el(g1, 'body mute', 'six distinct inputs, six computations', { position: 'absolute', left: 100, top: 790, width: 1720, textAlign: 'center' });
  Kit.show(tl, computedOnce, tOnce + 0.2, { y: 14 });
  tl.to(g1, { opacity: 0, duration: 0.45, ease: 'power2.in' }, ctx.at('Count the distinct') - 0.3);

  /* ================= beat 2: calls versus distinct inputs ================= */
  var g2 = group();
  var UNIT = 520 / 15; // pixels per call: 15 calls fill 520 px
  function card(x, title, sub, calls, distinct, notes, caption, capColor) {
    var c = Kit.el(g2, 'card abs', '', { left: x, top: 205, width: 790, height: 660 });
    Kit.el(c, 'h3', title, { position: 'absolute', left: 36, top: 26 });
    Kit.el(c, 'mono mute', sub, { position: 'absolute', left: 36, top: 80, fontSize: 28 });
    var numEls = [], bars = [];
    [['calls', calls, RED, 215], ['distinct inputs', distinct, GRN, 345]].forEach(function (r, k) {
      var y = r[3];
      Kit.el(c, 'body mute', r[0], { position: 'absolute', left: 36, top: y - 44, fontSize: 32 });
      var track = Kit.el(c, 'abs', '', { left: 36, top: y, width: 540, height: 58 });
      track.style.background = '#1a212b'; track.style.borderRadius = '14px';
      var fill = Kit.el(track, 'abs', '', { left: 0, top: 0, width: r[1] * UNIT, height: 58 });
      fill.style.background = r[2]; fill.style.borderRadius = '14px';
      var num = Kit.el(c, 'mono num', '0', { position: 'absolute', left: 600, top: y - 6, width: 150, textAlign: 'right', fontSize: 66, fontWeight: 800 });
      num.style.color = r[2];
      numEls.push(num); bars.push({ fill: fill, w: r[1] * UNIT, track: track });
    });
    Kit.el(c, 'mono mute', notes, { position: 'absolute', left: 36, top: 428, fontSize: 28 });
    var cap = Kit.el(c, 'h3', caption, { position: 'absolute', left: 36, top: 500, width: 718, lineHeight: 1.25 });
    cap.style.color = capColor;
    return { el: c, nums: numEls, bars: bars, cap: cap, calls: calls, distinct: distinct };
  }
  var L = card(110, 'fib(5)', 'the tree from before', 15, 6, 'distinct inputs: 0, 1, 2, 3, 4, 5', 'far apart: a cache helps enormously', GRN);
  var R = card(1020, 'walking a tree', '7 nodes, each visited once', 7, 7, 'every node is its own input', 'every input appears once: a cache buys nothing', ACC);

  var tCount = ctx.at('Count the distinct');
  Kit.show(tl, L.el, tCount + 0.05, { y: 40, d: 0.6 });
  // distinct bar when the narrator says "distinct inputs", calls bar at "number of calls"
  function bars(card, tDistinct, tCalls) {
    tl.fromTo(card.bars[1].fill, { width: 0 }, { width: card.bars[1].w, duration: 0.8, ease: 'power3.out' }, tDistinct);
    Kit.counter(tl, card.nums[1], 0, card.distinct, tDistinct, 0.8);
    tl.fromTo(card.bars[0].fill, { width: 0 }, { width: card.bars[0].w, duration: 0.9, ease: 'power3.out' }, tCalls);
    Kit.counter(tl, card.nums[0], 0, card.calls, tCalls, 0.9);
  }
  // the first fromTo already sets width 0 at build time; the explicit start widths keep the bars hidden until their beat
  bars(L, ctx.at('distinct inputs'), ctx.at('number of calls'));
  Kit.show(tl, L.cap, ctx.at('far apart'), { y: 16 });

  var tTree = ctx.at('every input appears');
  Kit.show(tl, R.el, tTree - 0.1, { y: 40, d: 0.6 });
  bars(R, ctx.at('every input appears') + 0.3, ctx.at('like walking') + 0.1);
  Kit.show(tl, R.cap, ctx.at('like walking') + 0.4, { y: 16 });   // on screen about 3 s so it can be read
  tl.to(g2, { opacity: 0, duration: 0.45, ease: 'power2.in' }, ctx.at('The same trick') + 0.1);

  /* ================= beat 3: the 10 by 10 grid, 369,511 calls into 201 ================= */
  var g3 = group();
  var CELL = 48, STEP = 52, GX = 150, GY = 290;
  var gridLabel = Kit.el(g3, 'h3', 'paths across a 10 by 10 grid', { position: 'absolute', left: GX, top: 205 });
  var gridNote = Kit.el(g3, 'mono mute', '11 x 11 sub-inputs (r, c)', { position: 'absolute', left: GX, top: 252, fontSize: 26 });
  var cells = [];
  for (var r = 0; r <= 10; r++) {
    for (var c = 0; c <= 10; c++) {
      var cell = Kit.el(g3, 'abs', '', { left: GX + c * STEP, top: GY + r * STEP, width: CELL, height: CELL });
      cell.style.background = '#1a212b'; cell.style.border = '1px solid #2d333c'; cell.style.borderRadius = '8px';
      cell.__rc = [r, c];
      cells.push(cell);
    }
  }
  var cellAt = function (r, c) { return cells[r * 11 + c]; };
  var tGrid = ctx.at('counting paths');
  Kit.show(tl, [gridLabel, gridNote], tGrid, { y: 14 });
  tl.fromTo(cells, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out', stagger: 0.008 }, tGrid + 0.15);
  // a staircase path lights up in orange: one example of a walk
  var path = [];
  for (var s = 0; s <= 10; s++) { path.push(cellAt(s, s)); if (s < 10) path.push(cellAt(s, s + 1)); }
  var tPath = ctx.at('ten by ten') - 0.3;
  path.forEach(function (p, k) { tl.to(p, { backgroundColor: ACC, borderColor: ACC, duration: 0.15 }, tPath + k * 0.085); });

  // red counter: 369,511 calls
  var redNum = Kit.el(g3, 'big red num', '0', { position: 'absolute', left: 840, top: 290, width: 960, textAlign: 'center', fontSize: 150 });
  var redLab = Kit.el(g3, 'h3 mute', 'calls with the naive recursion', { position: 'absolute', left: 840, top: 468, width: 960, textAlign: 'center' });
  var tRed = ctx.at('from over three');
  var tInto = ctx.at('into two hundred');
  Kit.show(tl, [redLab], tRed - 0.1, { y: 14 });
  Kit.counter(tl, redNum, 0, 369511, tRed, Math.max(1.5, ctx.after('sixty-nine thousand') - tRed), { ease: 'power1.in' });
  gsap.set(redNum, { opacity: 0 });
  tl.to(redNum, { opacity: 1, duration: 0.2 }, tRed - 0.05);

  // green counter: 201 calls, and the 120 distinct entries light up across the grid
  var grnNum = Kit.el(g3, 'big grn num', '0', { position: 'absolute', left: 840, top: 590, width: 960, textAlign: 'center', fontSize: 150 });
  var grnLab = Kit.el(g3, 'h3 grn', 'calls with the cache: 120 distinct inputs', { position: 'absolute', left: 840, top: 768, width: 960, textAlign: 'center' });
  gsap.set([grnNum, grnLab], { opacity: 0 });
  tl.to(redNum, { opacity: 0.3, duration: 0.5 }, tInto);
  tl.to(redLab, { opacity: 0.3, duration: 0.5 }, tInto);
  tl.to(grnNum, { opacity: 1, duration: 0.2 }, tInto + 0.05);
  Kit.counter(tl, grnNum, 0, 201, tInto + 0.1, 1.3, { ease: 'power2.out' });
  Kit.show(tl, grnLab, tInto + 0.85, { y: 14 });
  // sweep: every sub-input except (0, 0) turns green, diagonal by diagonal
  cells.forEach(function (cell) {
    var rc = cell.__rc;
    if (rc[0] === 0 && rc[1] === 0) { tl.to(cell, { backgroundColor: '#1a212b', borderColor: '#2d333c', opacity: 0.45, duration: 0.3 }, tInto); return; }  // (0, 0) is never reached by any call
    tl.to(cell, { backgroundColor: GRN, borderColor: GRN, duration: 0.2 }, tInto + (rc[0] + rc[1]) * 0.065);
  });
};
