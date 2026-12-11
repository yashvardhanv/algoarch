// Scene "power": power(2, 10) halves its way down to the base case (left half); the towers of Hanoi are solved in 7 moves (right half).
// Everything is timed from the narrator with ctx.at / ctx.after; the 7 Hanoi moves are the real solution of the 3-disc puzzle.
Scenes.power = function (tl, ctx) {
  var el = ctx.el, at = ctx.at;

  /* ================= LEFT HALF: power(2, 10) ================= */
  var LX = 110;                                              // left edge of the left half
  var formula = Kit.el(el, 'mono', 'x<sup style="font-size:.62em">n</sup> = <span class="amb">half</span> × <span class="amb">half</span>',
    { position: 'absolute', left: LX, top: 160, fontSize: 48, fontWeight: 700, lineHeight: 1.1 });
  var formula2 = Kit.el(el, 'mono mute', '<span class="amb">half</span> = x<sup style="font-size:.62em">n/2</sup>',
    { position: 'absolute', left: LX, top: 222, fontSize: 36, fontWeight: 500, lineHeight: 1.1 });

  // the function, in 5 lines (simplified only in that the product has a name)
  var code = Kit.codeCard(el, {
    x: LX, y: 290, w: 810, title: 'power.py',
    lines: [
      '<span class="k">def</span> <span class="f">power</span>(x, n):',
      '    <span class="k">if</span> n <span class="o">==</span> <span class="n">0</span>: <span class="k">return</span> <span class="n">1</span>',
      '    half <span class="o">=</span> <span class="f">power</span>(x, n <span class="o">//</span> <span class="n">2</span>)',
      '    r <span class="o">=</span> half <span class="o">*</span> half',
      '    <span class="k">return</span> r <span class="k">if</span> n <span class="o">%</span> <span class="n">2</span> <span class="o">==</span> <span class="n">0</span> <span class="k">else</span> r <span class="o">*</span> x'
    ]
  });

  Kit.show(tl, code.el, at('To compute'), { y: 24 });
  code.reveal(tl, at('To compute') + 0.3, 0.35);
  Kit.show(tl, formula, at('half times half'), { y: 14 });
  Kit.show(tl, formula2, at('where half is'), { y: 14 });
  code.hl(tl, 2, at('So the function calls itself'), 2.4);   // the recursive line
  Kit.hide(tl, [code.el, formula2], at('Ten becomes') - 0.5, 0.45);

  // the chain of calls, each one deeper (and a little to the right)
  var VALUES = [10, 5, 2, 1, 0];
  var RESULT = ['1024', '32', '4', '2', '1'];
  var STEP_X = 34, CARD_W = 640, CARD_H = 80, GAP = 22, TOP0 = 290;
  var starts = [at('Ten becomes'), at('five'), at('then two'), at('then one'), at('then zero')];
  var cards = VALUES.map(function (n, i) {
    var c = Kit.el(el, 'card abs', '', { left: LX + i * STEP_X, top: TOP0 + i * (CARD_H + GAP), width: CARD_W, height: CARD_H });
    Kit.el(c, 'mono', '<span class="acc">power</span>(2, <b>' + n + '</b>)',
      { position: 'absolute', left: 28, top: 0, height: CARD_H, display: 'flex', alignItems: 'center', fontSize: 38, fontWeight: 600 });
    // the right-hand slot holds first a tag (base case), later the returned value
    var tag = Kit.el(c, 'mono grn', 'base case', { position: 'absolute', right: 28, top: 0, height: CARD_H, display: 'flex', alignItems: 'center', fontSize: 30, fontWeight: 700 });
    var val = Kit.el(c, 'mono grn', '→ ' + RESULT[i], { position: 'absolute', right: 28, top: 0, height: CARD_H, display: 'flex', alignItems: 'center', fontSize: 42, fontWeight: 800 });
    var halfNote = Kit.el(c, 'mono mute', VALUES[i] % 2 ? 'odd: × x' : 'even',
      { position: 'absolute', left: 290, top: 0, height: CARD_H, display: 'flex', alignItems: 'center', fontSize: 26 });
    gsap.set([tag, val, halfNote], { opacity: 0 });
    return { el: c, tag: tag, val: val, note: halfNote, n: n };
  });
  cards.forEach(function (c, i) { Kit.show(tl, c.el, starts[i], { y: -18, d: 0.45 }); });
  // thin arrows between cards, drawn as the next call happens
  var svg = Kit.svg(el);
  for (var i = 0; i < cards.length - 1; i++) {
    var x = LX + (i + 1) * STEP_X + 44, y1 = TOP0 + i * (CARD_H + GAP) + CARD_H + 1, y2 = TOP0 + (i + 1) * (CARD_H + GAP) - 1;
    var a = Kit.arrow(svg, x, y1, x, y2, '#9fa5ac', 4);
    Kit.draw(tl, a, starts[i + 1] - 0.05, 0.25);
  }

  // base case: the last card turns green
  var base = cards[4];
  var baseT = at('base case');
  tl.to(base.el, { borderColor: '#3ddc97', backgroundColor: '#12261f', duration: 0.4 }, baseT);
  Kit.pop(tl, base.tag, baseT, { from: 0.8, d: 0.4 });

  // the values come back up: 1, 2, 4, 32, 1024
  var back = at('the answer is one');
  [4, 3, 2, 1, 0].forEach(function (idx, k) {
    var t = back + k * 0.42;
    if (idx === 4) tl.to(cards[4].tag, { opacity: 0, duration: 0.2 }, t);
    Kit.pop(tl, cards[idx].val, t, { from: 0.7, d: 0.35 });
    if (idx < 4) {
      tl.to(cards[idx].el, { borderColor: '#3ddc97', duration: 0.25 }, t);
    }
  });
  // odd / even note appears on the way up
  [3, 2, 1, 0].forEach(function (idx, k) { Kit.show(tl, cards[idx].note, back + (k + 1) * 0.42 - 0.1, { y: 0, d: 0.3 }); });
  tl.to(cards[0].val, { scale: 1.12, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, back + 1.75);

  var five = Kit.el(el, 'badge', '<span class="dot"></span> Five calls instead of ten', { position: 'absolute', left: LX, top: 812, fontSize: 32 });
  Kit.pop(tl, five, at('Five calls'), { d: 0.45 });
  // later: the base case must be exactly 1
  var notZero = Kit.el(el, 'badge', '<span class="dot" style="background:#ff6b81"></span> power(x, 0) is 1, not 0', { position: 'absolute', left: LX, top: 812, fontSize: 32 });
  gsap.set(notZero, { opacity: 0 });
  tl.to(five, { opacity: 0, duration: 0.35 }, at('Forget it') - 0.3);
  Kit.pop(tl, notZero, at('return the wrong value'), { d: 0.45 });
  tl.to(base.el, { borderColor: '#ff6b81', duration: 0.3, yoyo: true, repeat: 1 }, at('return the wrong value'));

  /* ================= RIGHT HALF: towers of Hanoi ================= */
  var PEG_X = [1160, 1405, 1650], PLAT_Y = 500, DISC_H = 40, PEG_TOP = 290, LIFT_TOP = 238;
  var DISCS = [  // index 0 is the smallest disc (1), index 2 the biggest (3)
    { w: 110, color: '#f7b955', label: '1' },
    { w: 170, color: '#3ddc97', label: '2' },
    { w: 230, color: '#6366f1', label: '3' }
  ];
  var hanoi = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 });
  var hsvg = Kit.svg(hanoi);
  Kit.sv(hsvg, 'rect', { x: 1000, y: PLAT_Y, width: 810, height: 14, rx: 7, fill: '#2d333c' });
  PEG_X.forEach(function (px, i) {
    Kit.sv(hsvg, 'rect', { x: px - 7, y: PEG_TOP, width: 14, height: PLAT_Y - PEG_TOP, rx: 7, fill: '#4b5563' });
    Kit.el(hanoi, 'mono mute', 'ABC'[i], { position: 'absolute', left: px - 20, top: PLAT_Y + 22, width: 40, textAlign: 'center', fontSize: 30, fontWeight: 700 });
  });
  var title = Kit.el(el, 'eyebrow', 'Towers of Hanoi', { position: 'absolute', left: 1000, top: 165, fontSize: 28 });
  var discEls = DISCS.map(function (d, k) {
    var level = 2 - k;   // the biggest sits at the bottom of peg A
    var e = Kit.el(hanoi, '', d.label, { position: 'absolute', left: PEG_X[0] - d.w / 2, top: PLAT_Y - DISC_H * (level + 1), width: d.w, height: DISC_H - 4,
      borderRadius: 20, background: d.color, color: '#0b0f14', font: '800 26px "JetBrains Mono", monospace', textAlign: 'center', lineHeight: (DISC_H - 4) + 'px' });
    e.__left = PEG_X[0] - d.w / 2; e.__top = PLAT_Y - DISC_H * (level + 1);
    return e;
  });
  var startH = at('Now the towers');
  Kit.show(tl, [title, hanoi], startH, { y: 20, d: 0.6 });

  // the real solution, move by move. state[p] = discs on peg p, bottom first.
  var state = [[2, 1, 0], [], []];
  var MOVES = [];   // [disc, from, to]
  (function solve(n, a, b, c) { if (n === 0) return; solve(n - 1, a, c, b); MOVES.push([n - 1, a, c]); solve(n - 1, b, a, c); })(3, 0, 1, 2);
  var T4 = at('move the big disc');
  var MV = 0.78;
  var mvStart = [T4 - 2.7, T4 - 1.9, T4 - 1.1, T4, T4 + 1.35, T4 + 2.15, T4 + 2.95];
  // counters "move k of 7" stacked in one place
  var counters = MOVES.map(function (m, k) {
    var c = Kit.el(el, 'mono', 'move <span class="acc">' + (k + 1) + '</span> of 7', { position: 'absolute', left: 1500, top: 165, width: 320, textAlign: 'right', fontSize: 30, fontWeight: 700 });
    gsap.set(c, { opacity: 0 });
    return c;
  });
  MOVES.forEach(function (m, k) {
    var d = m[0], from = m[1], to = m[2], e = discEls[d];
    var s = state[from]; s.pop();
    var level = state[to].length; state[to].push(d);
    var tx = PEG_X[to] - DISCS[d].w / 2, ty = PLAT_Y - DISC_H * (level + 1);
    var t = mvStart[k];
    // counter
    tl.set(counters[k], { opacity: 1 }, t);
    tl.set(counters[k], { opacity: 0 }, k < 6 ? mvStart[k + 1] : t + MV + 0.6);
    // lift, slide, drop (x and y are offsets from the disc's starting left and top)
    tl.to(e, { y: LIFT_TOP - e.__top, duration: MV * 0.28, ease: 'power2.out' }, t);
    tl.to(e, { x: tx - e.__left, duration: MV * 0.42, ease: 'power2.inOut' }, t + MV * 0.28);
    tl.to(e, { y: ty - e.__top, duration: MV * 0.30, ease: 'bounce.out' }, t + MV * 0.70);
  });

  // three code lines, in step with the three phases of the solution
  var hcode = Kit.codeCard(el, {
    x: 1000, y: 612, w: 810, title: 'hanoi',
    lines: [
      'hanoi(n <span class="o">-</span> <span class="n">1</span>, src, via, dst)  <span class="c"># trust</span>',
      '<span class="f">move</span> the big disc',
      'hanoi(n <span class="o">-</span> <span class="n">1</span>, via, dst, src)  <span class="c"># trust</span>'
    ]
  });
  Kit.show(tl, hcode.el, mvStart[0] - 0.3, { y: 24 });
  gsap.set(hcode.lines, { opacity: 0 });
  hcode.lines.forEach(function (l, i) { Kit.show(tl, l, [mvStart[0], mvStart[3], mvStart[4]][i], { y: 0, x: -20, d: 0.4 }); });
  hcode.hl(tl, 0, mvStart[0], 2.3);
  hcode.hl(tl, 1, mvStart[3], 0.9);
  hcode.hl(tl, 2, mvStart[4], 2.4);
  tl.to(hcode.el, { scale: 1.03, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut', transformOrigin: '50% 50%' }, at('Three lines of code'));

  // the end: base case, then the warning, then the habit. The puzzle fades back to make room.
  var rt = at('base case', 1);
  tl.to([hanoi, title], { opacity: 0.12, duration: 0.6 }, rt - 0.2);
  function msg(top, color, head, sub, border) {
    var st = { left: 1000, top: top, width: 810, height: 100, padding: '12px 30px', boxSizing: 'border-box' };
    if (border) st.borderColor = border;
    return Kit.el(el, 'card abs', '<div style="font:800 32px/1.2 var(--sans)" class="' + color + '">' + head + '</div><div style="font:500 28px/1.3 var(--sans);color:var(--mute);margin-top:4px">' + sub + '</div>', st);
  }
  var b1 = msg(232, 'grn', 'base case', 'zero discs: do nothing');
  var b2 = msg(342, 'red', 'forget it', 'it never stops, or it answers wrong', '#ff6b81');
  var b3 = msg(452, 'amb', 'always test', 'the smallest input first', '#f7b955');
  Kit.show(tl, b1, rt + 0.1, { y: 20, d: 0.5 });
  Kit.show(tl, b2, at('Forget it'), { y: 20, d: 0.5 });
  Kit.show(tl, b3, at('test the smallest'), { y: 20, d: 0.5 });
};
