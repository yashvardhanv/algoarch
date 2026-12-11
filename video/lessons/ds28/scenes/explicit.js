// Scene "explicit": make the call stack yourself. A call frame is three things; a list is the stack; the two-phase (node, ready) trick,
// stepped through for 10 - (4 - 1) using the lesson's real eval_iter logic (the trace is computed by running it, not hand-typed).
Scenes.explicit = function (tl, ctx) {
  var el = ctx.el, t0 = ctx.t0;
  var at = function (p, n) { return ctx.at(p, n); };
  var MINUS = '−';
  var fmt = function (v) { return (v < 0 ? MINUS : '') + Math.abs(v); };

  /* ---------- the real algorithm, run for both push orders ---------- */
  var n10 = { id: 'n10', v: 10 }, n4 = { id: 'n4', v: 4 }, n1 = { id: 'n1', v: 1 };
  var R = { id: 'R', op: '-', l: n4, r: n1 };
  var E = { id: 'E', op: '-', l: n10, r: R };
  function evalIter(root, swap) {                 // same logic as eval_iter in the lesson
    var work = [[root, false]], vals = [], trace = [];
    while (work.length) {
      var it = work.pop(), node = it[0], ready = it[1];
      if (node.v !== undefined) { vals.push(node.v); trace.push({ k: 'leaf', id: node.id }); }
      else if (ready) { var b = vals.pop(), a = vals.pop(), r = a - b; vals.push(r); trace.push({ k: 'combine', id: node.id, a: a, b: b, r: r }); }
      else {
        work.push([node, true]);
        if (swap) { work.push([node.l, false]); work.push([node.r, false]); } else { work.push([node.r, false]); work.push([node.l, false]); }
        trace.push({ k: 'expand', id: node.id });
      }
    }
    return { result: vals[0], trace: trace };
  }
  var good = evalIter(E, false), bad = evalIter(E, true);
  if (good.result !== 7) console.warn('[explicit] expected 7, got ' + good.result);
  var badCombines = bad.trace.filter(function (s) { return s.k === 'combine'; });   // R first, then E

  /* ---------- layout ---------- */
  var WX = 680, VX = 1070, CW_W = 360, CW_V = 300, CT = 300, CH = 530, Y0 = 815;   // containers: top, height, bottom of the stacks
  var slotTop = function (i) { return Y0 - (i + 1) * 84 + 10; };
  var RX = 1400;                                                                 // right panel

  /* ---------- banner (one line at the top, text swaps) ---------- */
  function banner(html, tStart, tEnd, cls) {
    var b = Kit.el(el, cls || 'h3', html, { position: 'absolute', left: 100, width: 1720, top: 160, textAlign: 'center', fontSize: 40 });
    Kit.show(tl, b, tStart, { y: 14, d: 0.45 });
    if (tEnd) Kit.hide(tl, b, tEnd, 0.35);
    return b;
  }

  /* ================= beat 1: a call frame is three things ================= */
  var tFrame = at('call frame');
  var title = banner('Make the call stack yourself', t0 + 0.5, tFrame - 0.2, 'h2');
  title.style.fontSize = '58px';

  // the book with a bookmark (where to resume)
  var svg = Kit.svg(el);
  var book = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 });
  var bookParts = [];
  var cover = Kit.sv(svg, 'rect', { x: 200, y: 370, width: 380, height: 290, rx: 20, fill: '#1a212b', stroke: '#3a424d', 'stroke-width': 4 });
  var spine = Kit.sv(svg, 'line', { x1: 390, y1: 380, x2: 390, y2: 650, stroke: '#3a424d', 'stroke-width': 4 });
  bookParts.push(cover, spine);
  for (var i = 0; i < 5; i++) {
    bookParts.push(Kit.sv(svg, 'line', { x1: 230, y1: 430 + i * 42, x2: 365, y2: 430 + i * 42, stroke: '#4b5563', 'stroke-width': 7, 'stroke-linecap': 'round' }));
    bookParts.push(Kit.sv(svg, 'line', { x1: 415, y1: 430 + i * 42, x2: i === 2 ? 470 : 550, y2: 430 + i * 42, stroke: '#4b5563', 'stroke-width': 7, 'stroke-linecap': 'round' }));
  }
  var ribbon = Kit.sv(svg, 'path', { d: 'M500 356 L548 356 L548 520 L524 498 L500 520 Z', fill: '#f77e35' });
  bookParts.push(ribbon);
  var bookCap = Kit.el(el, 'h3 acc', 'where to resume', { position: 'absolute', left: 200, width: 380, top: 690, textAlign: 'center', fontSize: 38 });
  gsap.set(bookParts, { opacity: 0, transformOrigin: '50% 50%' });
  gsap.set(ribbon, { opacity: 0, y: -26 });
  tl.fromTo(bookParts.slice(0, -1), { opacity: 0 }, { opacity: 1, duration: 0.6, stagger: 0.03 }, tFrame);
  tl.fromTo(ribbon, { opacity: 0, y: -26 }, { opacity: 1, y: 0, duration: 0.5, ease: 'bounce.out' }, at('where to resume') - 0.1);
  Kit.show(tl, bookCap, at('where to resume'), { y: 14 });
  tl.to(ribbon, { y: -10, duration: 0.25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, at('where to resume') + 0.5);

  // the three chips
  var chips = [
    { t: 'arguments', sub: 'the inputs of this call', at: 'arguments', c: 'var(--blue)' },
    { t: 'local variables', sub: 'what it has worked out so far', at: 'local variables', c: 'var(--green)' },
    { t: 'where to resume', sub: 'the line to return to after a child', at: 'where to resume', c: 'var(--accent)' }
  ].map(function (o, i) {
    var c = Kit.el(el, 'card abs', '<div class="h3" style="color:' + o.c + '">' + o.t + '</div><div class="body mute" style="font-size:30px;margin-top:6px">' + o.sub + '</div>', { left: 760, top: 340 + i * 150, width: 860, height: 124, padding: '20px 34px' });
    Kit.show(tl, c, at(o.at) - 0.1, { x: 40, y: 0, d: 0.5 });
    return c;
  });
  var frameLabel = Kit.el(el, 'eyebrow', 'one call frame', { position: 'absolute', left: 760, top: 290, fontSize: 28 });
  Kit.show(tl, frameLabel, tFrame + 0.2, { y: 10 });
  var tListStart = at('Use a list');
  tl.to(chips.concat([frameLabel]), { opacity: 0, duration: 0.4, ease: 'power2.in' }, tListStart - 0.45);
  tl.set(chips.concat([frameLabel]), { visibility: 'hidden' }, tListStart);
  // the book stays on the left: the ready flag is the bookmark
  var bookCap2 = Kit.el(el, 'h3 acc', 'ready = the bookmark', { position: 'absolute', left: 170, width: 440, top: 690, textAlign: 'center', fontSize: 38 });
  tl.to(bookCap, { opacity: 0, duration: 0.3 }, at('If it happens after') - 0.1);
  Kit.show(tl, bookCap2, at('If it happens after'), { y: 14 });
  tl.to(ribbon, { y: -12, duration: 0.25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, at('push the node back'));

  /* ================= beat 2: a list is the stack ================= */
  var b2 = banner('Use a list as the stack', tListStart, at('If the work happens before') - 0.15);
  var cWork = Kit.el(el, 'card abs', '<div class="eyebrow" style="font-size:26px;padding:16px 24px 0">work stack</div>', { left: WX, top: CT, width: CW_W, height: CH });
  var cVals = Kit.el(el, 'card abs', '<div class="eyebrow" style="font-size:26px;padding:16px 24px 0">vals</div>', { left: VX, top: CT, width: CW_V, height: CH });
  var base1 = Kit.el(el, 'abs', '', { left: WX + 20, top: Y0 + 2, width: CW_W - 40, height: 4, background: '#3a424d', borderRadius: 2 });
  var base2 = Kit.el(el, 'abs', '', { left: VX + 20, top: Y0 + 2, width: CW_V - 40, height: 4, background: '#3a424d', borderRadius: 2 });
  Kit.pop(tl, [cWork, cVals, base1, base2], tListStart + 0.2, { from: 0.9, d: 0.5, stagger: 0.12 });

  var legend = Kit.el(el, 'card abs', '', { left: RX, top: CT, width: 420, height: 260, padding: '22px 28px' });
  legend.innerHTML = '<div class="h3" style="font-size:32px;margin-bottom:14px">each entry is <span class="mono acc">(node, ready)</span></div>' +
    '<div class="body" style="font-size:28px;margin-bottom:12px"><span class="badge" style="font-size:24px;padding:4px 12px;color:#9fa5ac">expand</span> open its children</div>' +
    '<div class="body" style="font-size:28px"><span class="badge" style="font-size:24px;padding:4px 12px;color:#f77e35;border-color:#f77e35">ready</span> children done: combine</div>';
  Kit.show(tl, legend, tListStart + 0.7, { y: 20 });

  // entries on the stack: a card with a label and two chips (expand / ready)
  function entry(label, kind, idx) {      // kind: 'expand' | 'leaf'
    var c = Kit.el(el, 'card abs', '', { left: WX + 20, top: slotTop(idx), width: CW_W - 40, height: 74, borderRadius: 16, boxShadow: 'none' });
    Kit.el(c, 'mono', label, { position: 'absolute', left: 20, top: 14, fontSize: 34 });
    var cA = Kit.el(c, 'mono', kind === 'leaf' ? 'leaf' : 'expand', { position: 'absolute', left: 196, top: 16, fontSize: 24, color: '#9fa5ac' });
    var cB = Kit.el(c, 'mono', 'ready', { position: 'absolute', left: 196, top: 16, fontSize: 24, color: '#f77e35', opacity: 0 });
    return { el: c, a: cA, b: cB };
  }
  function flip(en, t) {                  // (node, False) is popped, (node, True) is pushed back
    tl.to(en.a, { opacity: 0, duration: 0.2 }, t);
    tl.to(en.b, { opacity: 1, duration: 0.2 }, t + 0.1);
    tl.to(en.el, { borderColor: '#f77e35', duration: 0.2 }, t);
  }
  function valChip(v, idx, color) {
    return Kit.el(el, 'card abs mono', fmt(v), { left: VX + 25, top: slotTop(idx), width: CW_V - 50, height: 74, borderRadius: 16, boxShadow: 'none', textAlign: 'center', fontSize: 40, lineHeight: '70px', color: color || '#f5f8fb' });
  }

  // short demo while the narrator explains when you need the ready flag
  var demo = entry('node', 'expand', 0);
  Kit.show(tl, demo.el, at('If the work happens before') + 0.3, { y: -20, d: 0.45 });
  var b3 = banner('work before the children: nothing more to remember', at('If the work happens before'), at('If it happens after') - 0.1, 'h3');
  var b4 = banner('work after the children: push the node back, marked ready', at('If it happens after'), at('Take ten') - 0.15, 'h3');
  flip(demo, at('marked ready to combine') - 0.2);
  Kit.hide(tl, demo.el, at('Take ten') - 0.1, 0.35);

  /* ================= beat 3: 10 - (4 - 1) ================= */
  var tTake = at('Take ten');
  tl.to(bookParts.concat([bookCap2]), { opacity: 0, duration: 0.35, ease: 'power2.in' }, tTake - 0.25);
  var nodes = {
    E: Kit.node(el, { x: 330, y: 400, d: 84, label: MINUS, fs: 40 }),
    n10: Kit.node(el, { x: 180, y: 570, d: 84, label: '10', fs: 32 }),
    R: Kit.node(el, { x: 480, y: 570, d: 84, label: MINUS, fs: 40 }),
    n4: Kit.node(el, { x: 400, y: 730, d: 84, label: '4', fs: 32 }),
    n1: Kit.node(el, { x: 560, y: 730, d: 84, label: '1', fs: 32 })
  };
  var tsvg = Kit.svg(el);
  var edges = [
    Kit.edge(tsvg, 305, 438, 205, 535, '#4b5563', 5), Kit.edge(tsvg, 355, 438, 455, 535, '#4b5563', 5),
    Kit.edge(tsvg, 455, 608, 425, 695, '#4b5563', 5), Kit.edge(tsvg, 505, 608, 535, 695, '#4b5563', 5)
  ];
  var exprLabel = Kit.el(el, 'mono', '10 ' + MINUS + ' (4 ' + MINUS + ' 1) = <span class="grn">7</span>', { position: 'absolute', left: 100, top: 232, fontSize: 40 });
  var ownLabel = {};   // little "= value" labels beside finished operator nodes
  ownLabel.R = Kit.el(el, 'mono grn', '= 3', { position: 'absolute', left: 530, top: 540, fontSize: 30 });
  ownLabel.E = Kit.el(el, 'mono grn', '= 7', { position: 'absolute', left: 385, top: 372, fontSize: 30 });
  gsap.set([ownLabel.R, ownLabel.E], { opacity: 0 });
  Kit.show(tl, exprLabel, tTake, { y: 14 });
  Kit.pop(tl, nodes.n10, at('ten', 0) - 0.05, { from: 0.5, d: 0.45 });
  Kit.pop(tl, nodes.E, at('minus', 0) - 0.05, { from: 0.5, d: 0.45 });
  Kit.draw(tl, edges[0], at('minus', 0) + 0.1, 0.4);
  Kit.draw(tl, edges[1], at('open bracket') - 0.1, 0.4);
  Kit.pop(tl, nodes.R, at('open bracket') + 0.15, { from: 0.5, d: 0.45 });
  Kit.pop(tl, nodes.n4, at('four minus one') - 0.15, { from: 0.5, d: 0.4 });
  Kit.draw(tl, edges[2], at('four minus one') - 0.1, 0.35);
  Kit.pop(tl, nodes.n1, at('four minus one') + 0.35, { from: 0.5, d: 0.4 });
  Kit.draw(tl, edges[3], at('four minus one') + 0.35, 0.35);
  var b5 = banner('start: the whole expression sits on the stack', tTake + 0.2, at('Push the node as ready') - 0.15, 'h3');

  // the whole expression is the first entry
  var eE = entry('10' + MINUS + '(4' + MINUS + '1)', 'expand', 0);
  Kit.pop(tl, eE.el, tTake + 0.9, { from: 0.8, d: 0.45 });

  /* ================= beat 4: push as ready, right then left; step through ================= */
  var ring = function (id, t, color) { tl.to(nodes[id], { borderColor: color || '#f7b955', duration: 0.2 }, t); };
  var done = function (id, t) { tl.to(nodes[id], { borderColor: '#3ddc97', color: '#3ddc97', duration: 0.25 }, t); };

  var tPushReady = at('Push the node as ready');
  var b6 = banner('push the right child first, then the left: the left comes off first', tPushReady - 0.1, at('Swap them') - 0.1, 'h3');
  // step 1: expand E  -> (E, ready), push R, push 10
  ring('E', tPushReady, '#f7b955');
  flip(eE, tPushReady);
  var tRight = at('push the right child'), tLeft = at('then the left');
  var eR = entry('4' + MINUS + '1', 'expand', 1);
  Kit.show(tl, eR.el, tRight, { y: -44, d: 0.45 });
  ring('R', tRight, '#f7b955');
  var e10 = entry('10', 'leaf', 2);
  Kit.show(tl, e10.el, tLeft, { y: -44, d: 0.45 });
  ring('n10', tLeft, '#f7b955');
  tl.to(nodes.E, { borderColor: '#4b5563', duration: 0.2 }, tLeft + 0.4);
  tl.to(nodes.R, { borderColor: '#4b5563', duration: 0.2 }, tLeft + 0.4);

  // step 2: pop 10 -> vals [10]
  var t2 = at('so the left comes off first');
  tl.to(e10.el, { x: VX - WX, duration: 0.5, ease: 'power2.inOut' }, t2);
  tl.to(e10.el, { opacity: 0, duration: 0.15 }, t2 + 0.45);
  var v10 = valChip(10, 0);
  Kit.pop(tl, v10, t2 + 0.4, { from: 0.6, d: 0.35 });
  done('n10', t2 + 0.3);

  // steps 3 to 7 at a steady pace so they finish with the narration
  var step = 0.72, t3 = t2 + 0.9, t4 = t3 + step, t5 = t4 + step, t6 = t5 + step, t7 = t6 + step + 0.1;
  // step 3: pop (R, expand): push (R, ready), push 1, push 4
  ring('R', t3, '#f7b955');
  flip(eR, t3);
  var e1 = entry('1', 'leaf', 2), e4 = entry('4', 'leaf', 3);
  Kit.show(tl, e1.el, t3 + 0.15, { y: -44, d: 0.4 });
  Kit.show(tl, e4.el, t3 + 0.3, { y: -44, d: 0.4 });
  // step 4: pop 4 -> vals [10, 4]
  tl.to(e4.el, { x: VX - WX, duration: 0.45, ease: 'power2.inOut' }, t4);
  tl.to(e4.el, { opacity: 0, duration: 0.15 }, t4 + 0.4);
  var v4 = valChip(4, 1);
  Kit.pop(tl, v4, t4 + 0.35, { from: 0.6, d: 0.3 });
  done('n4', t4 + 0.25);
  // step 5: pop 1 -> vals [10, 4, 1]
  tl.to(e1.el, { x: VX - WX, duration: 0.45, ease: 'power2.inOut' }, t5);
  tl.to(e1.el, { opacity: 0, duration: 0.15 }, t5 + 0.4);
  var v1 = valChip(1, 2);
  Kit.pop(tl, v1, t5 + 0.35, { from: 0.6, d: 0.3 });
  done('n1', t5 + 0.25);
  // step 6: pop (R, ready): b = 1, a = 4 -> 4 - 1 = 3
  var c6 = good.trace.filter(function (s) { return s.k === 'combine'; })[0];   // R
  var c7 = good.trace.filter(function (s) { return s.k === 'combine'; })[1];   // E
  tl.to(eR.el, { borderColor: '#3ddc97', duration: 0.2 }, t6);
  tl.to([v4, v1], { opacity: 0, y: -16, duration: 0.3 }, t6 + 0.15);
  var v3 = valChip(c6.r, 1, '#3ddc97');
  Kit.pop(tl, v3, t6 + 0.4, { from: 0.6, d: 0.3 });
  tl.to(eR.el, { opacity: 0, duration: 0.25 }, t6 + 0.55);
  done('R', t6 + 0.3);
  tl.to(ownLabel.R, { opacity: 1, duration: 0.3 }, t6 + 0.4);
  // step 7: pop (E, ready): b = 3, a = 10 -> 10 - 3 = 7
  tl.to(eE.el, { borderColor: '#3ddc97', duration: 0.2 }, t7);
  tl.to([v10, v3], { opacity: 0, y: -16, duration: 0.3 }, t7 + 0.15);
  var v7 = valChip(c7.r, 0, '#3ddc97');
  Kit.pop(tl, v7, t7 + 0.4, { from: 0.6, d: 0.3 });
  tl.to(eE.el, { opacity: 0, duration: 0.25 }, t7 + 0.55);
  done('E', t7 + 0.3);
  tl.to(ownLabel.E, { opacity: 1, duration: 0.3 }, t7 + 0.4);

  /* ================= beat 5: swap them and the answer is wrong ================= */
  var tSwap = at('Swap them');
  var panel = Kit.el(el, 'card abs', '', { left: RX, top: 580, width: 420, height: 250, padding: '18px 26px', borderColor: '#ff6b81', borderWidth: '3px' });
  var r1 = badCombines[0], r2 = badCombines[1];
  panel.innerHTML = '<div class="h3 red" style="font-size:32px;margin-bottom:8px">swap the two pushes</div>' +
    '<div class="body mute" style="font-size:26px;margin-bottom:8px">the operands come off in the wrong order</div>' +
    '<div class="mono" style="font-size:30px;line-height:1.55">' + r1.a + ' ' + MINUS + ' ' + r1.b + ' = ' + fmt(r1.r) + '<span class="mute" style="font-size:24px">  (not ' + r1.b + ' ' + MINUS + ' ' + r1.a + ')</span><br>' + fmt(r2.a) + ' ' + MINUS + ' ' + r2.b + ' = <span class="red">' + fmt(r2.r) + '</span> &#10007;</div>';
  Kit.show(tl, panel, tSwap, { y: 24, d: 0.5 });
  tl.fromTo(panel, { boxShadow: '0 0 0 rgba(255,107,129,0)' }, { boxShadow: '0 0 34px rgba(255,107,129,.5)', duration: 0.5, yoyo: true, repeat: 1 }, tSwap + 0.3);

  /* ================= beat 6: the result and the two-phase trick ================= */
  var tTwo = at('This two-phase');
  var result = Kit.el(el, 'card abs', '<div class="eyebrow" style="font-size:26px;padding:0 0 4px">right order</div><div class="big grn num" style="font-size:150px;line-height:1.1">' + good.result + '</div>', { left: RX, top: CT, width: 420, height: 260, padding: '22px 28px', textAlign: 'center', borderColor: '#3ddc97' });
  tl.to(legend, { opacity: 0, duration: 0.3 }, t7 + 0.5);
  Kit.pop(tl, result, t7 + 0.6, { from: 0.8, d: 0.5 });
  tl.to(result, { scale: 1.04, duration: 0.4, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t7 + 1.3);

  var bFinal1 = banner('<span class="badge" style="font-size:36px;color:#f77e35;border-color:#f77e35">two-phase: (node, ready)</span>', tTwo, at('now do it without') - 0.1);
  var bFinal2 = banner('now do it without recursion', at('now do it without'), null, 'h2');
  bFinal2.style.color = '#f77e35'; bFinal2.style.fontSize = '58px';
  // the panels step aside so the closing line reads clearly
  tl.to([panel, cWork, cVals, base1, base2, result, v7].concat(Object.keys(nodes).map(function (k) { return nodes[k]; }), edges, [exprLabel, ownLabel.R, ownLabel.E]), { opacity: 0.18, duration: 0.6 }, at('now do it without'));
};
