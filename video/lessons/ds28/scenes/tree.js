// Scene "tree": the recursion tree of fib(5), its repeated subtrees, the memo cache, and the 242,785 to 49 finale.
// The tree is computed here (15 calls plain, 9 calls memoised); nothing is hand-placed except the layout constants.
Scenes.tree = function (tl, ctx) {
  var el = ctx.el;
  var LX0 = 214, STEP = 118, TOPY = 222, DY = 138, NW = 108, NH = 60;     // tree layout (x 160..1090, y 190..800)
  var PANEL_X = 1190, PANEL_W = 630;                                        // side panel

  // ---------- data: the call tree of fib(5) in call order (depth first, left child first) ----------
  var all = [], seq = 0;
  function build(n, depth, parent) {
    var nd = { n: n, depth: depth, parent: parent, kids: [], order: seq++ };
    all.push(nd);
    if (n >= 2) { nd.kids.push(build(n - 1, depth + 1, nd)); nd.kids.push(build(n - 2, depth + 1, nd)); }
    return nd;
  }
  var root = build(5, 0, null);
  if (all.length !== 15) console.warn('[tree] expected 15 calls, got ' + all.length);
  var leaf = 0;
  (function place(nd) {
    if (!nd.kids.length) nd.x = LX0 + (leaf++) * STEP;
    else { nd.kids.forEach(place); nd.x = (nd.kids[0].x + nd.kids[nd.kids.length - 1].x) / 2; }
    nd.y = TOPY + nd.depth * DY;
  })(root);
  // memoised version: the first time a value n >= 2 is finished it is cached; a later call with the same n is a hit and makes no children
  var seen = {}, memoKeep = [];
  (function walk(nd) {
    memoKeep.push(nd);
    if (nd.n >= 2 && seen[nd.n]) { nd.hit = true; return; }
    nd.kids.forEach(walk);
    if (nd.n >= 2) { seen[nd.n] = true; nd.firstDone = true; }
  })(root);
  if (memoKeep.length !== 9) console.warn('[tree] expected 9 memoised calls, got ' + memoKeep.length);
  all.forEach(function (nd) { nd.kept = memoKeep.indexOf(nd) >= 0; });
  var gone = all.filter(function (nd) { return !nd.kept; });
  var hits = all.filter(function (nd) { return nd.hit; });
  function subtree(nd) { var o = [nd]; nd.kids.forEach(function (k) { o = o.concat(subtree(k)); }); return o; }

  // ---------- elements ----------
  var svg = Kit.svg(el);
  all.forEach(function (nd) {
    if (nd.parent) nd.edge = Kit.edge(svg, nd.parent.x, nd.parent.y + NH / 2, nd.x, nd.y - NH / 2, '#475569', 4);
  });
  all.forEach(function (nd) {
    nd.el = Kit.node(el, { x: nd.x, y: nd.y, w: NW, d: NH, label: 'fib(' + nd.n + ')', cls: 'sq', fs: 26 });
    nd.el.style.borderColor = nd.kids.length ? '#4f5bd5' : '#2f9e72';
    nd.el.style.color = nd.kids.length ? '#f5f8fb' : '#bff2dc';
    nd.base = nd.kids.length ? { b: '#4f5bd5', bg: '#1a212b' } : { b: '#2f9e72', bg: '#1a212b' };
  });
  gsap.set(all.map(function (n) { return n.el; }), { opacity: 0 });

  // side panel: live counter
  var counterCard = Kit.el(el, 'card pad abs', '<div class="mute" style="font:600 30px var(--mono);letter-spacing:.1em;text-transform:uppercase">calls</div><div class="big num" id="tc" style="font-size:130px">0</div>', { left: PANEL_X, top: 180, width: PANEL_W, height: 230 });
  var cnum = counterCard.querySelector('#tc');
  gsap.set(counterCard, { opacity: 0 });
  var cobj = { v: 0 };
  function setCount(t, v, d) {
    tl.to(cobj, { v: v, duration: d == null ? 0.05 : d, ease: d ? 'power2.inOut' : 'none', onUpdate: function () { cnum.textContent = Math.round(cobj.v); } }, t);
  }

  // helper: tint a set of nodes
  function tint(nodes, border, bg, t, d) {
    tl.to(nodes.map(function (n) { return n.el; }), { borderColor: border, backgroundColor: bg, duration: d || 0.3 }, t);
  }
  function restore(nodes, t, d) {
    nodes.forEach(function (n) { tl.to(n.el, { borderColor: n.base.b, backgroundColor: n.base.bg, duration: d || 0.4 }, t); });
  }

  // ---------- 1. a call is a node, its calls are children (0.0 to 4.5 s) ----------
  var t1 = ctx.t0;   // the scene starts with 'Every call is a node' (ctx.at cannot find the very first words, see the report)
  var t2 = ctx.at('and every call it makes');
  Kit.pop(tl, root.el, t1 + 0.1, { from: 0.5 });
  var rootNote = Kit.el(el, 'h3 mute', 'a call', { position: 'absolute', left: root.x - 70, top: root.y - 100, width: 140, textAlign: 'center' });
  gsap.set(rootNote, { opacity: 0 });
  Kit.show(tl, rootNote, t1 + 0.4, { y: 10 });
  Kit.hide(tl, rootNote, t2 - 0.2);
  var kids0 = root.kids;
  kids0.forEach(function (k, i) {
    Kit.draw(tl, k.edge, t2 + 0.2 + i * 0.35, 0.45);
    Kit.pop(tl, k.el, t2 + 0.5 + i * 0.35, { from: 0.5 });
  });
  var childNote = Kit.el(el, 'h3 acc', 'its calls are its children', { position: 'absolute', left: root.x - 230, top: root.y - 110, width: 460, textAlign: 'center' });
  gsap.set(childNote, { opacity: 0 });
  Kit.show(tl, childNote, t2 + 0.8, { y: 10 });

  // ---------- 2. the whole tree, built in call order while the counter climbs ----------
  var tb = ctx.at('That picture');
  Kit.hide(tl, childNote, tb - 0.1);
  Kit.show(tl, counterCard, tb - 0.2, { y: 20 });
  setCount(t1 + 0.1, 1); setCount(t2 + 0.5, 2); setCount(t2 + 0.85, 3);
  var shown0 = [root, root.kids[0], root.kids[1]];               // already drawn in step 1
  var rest = all.filter(function (nd) { return shown0.indexOf(nd) < 0; });   // everything else, in call order
  var revealT = new Map();
  revealT.set(root, t1 + 0.1); revealT.set(root.kids[0], t2 + 0.5); revealT.set(root.kids[1], t2 + 0.85);
  var tEnd = ctx.at('How big is it') - 0.3;
  var gap = (tEnd - tb) / rest.length;
  rest.forEach(function (nd, i) {
    var t = tb + i * gap;
    Kit.draw(tl, nd.edge, t, Math.min(0.4, gap * 0.9));
    Kit.pop(tl, nd.el, t + 0.12, { from: 0.5, d: 0.35 });
    setCount(t + 0.12, 4 + i);
    revealT.set(nd, t + 0.12);
  });
  // a short "this is the call that is running" pulse follows the call order (a ring that hops from node to node)
  // (kept simple: each node flashes amber for a moment when it appears)
  all.forEach(function (nd) {
    tl.fromTo(nd.el, { borderColor: '#f7b955' }, { borderColor: nd.base.b, duration: 0.5, immediateRender: false }, revealT.get(nd) + 0.1);
  });

  // ---------- 3. size = running time, height = memory ----------
  var tSize = ctx.at('Its size'), tHeight = ctx.at('Its height');
  var outline = Kit.el(el, 'abs', '', { left: 132, top: 172, width: 978, height: 640 });
  outline.style.border = '3px dashed #f77e35'; outline.style.borderRadius = '26px';
  gsap.set(outline, { opacity: 0 });
  var sizeCard = Kit.el(el, 'card pad abs', '<div class="h3 acc">size</div><div class="body">number of calls = <b>running time</b></div>', { left: PANEL_X, top: 440, width: PANEL_W, height: 150 });
  var heightCard = Kit.el(el, 'card pad abs', '<div class="h3 cya">height</div><div class="body">longest chain of calls = <b>memory</b></div>', { left: PANEL_X, top: 620, width: PANEL_W, height: 150 });
  gsap.set([sizeCard, heightCard], { opacity: 0 });
  var harrow = Kit.arrow(svg, 128, root.y - 30, 128, root.y + 4 * DY + 30, '#38bdf8', 6);
  var harrow2 = Kit.arrow(svg, 128, root.y + 4 * DY + 30, 128, root.y - 30, '#38bdf8', 6);
  var tag = Kit.el(el, 'badge mono', 'depth 4', { position: 'absolute', left: 150, top: root.y + 4 * DY - 8, fontSize: 26 });
  gsap.set(tag, { opacity: 0 });
  Kit.show(tl, outline, tSize, { y: 0, d: 0.5 }); Kit.show(tl, sizeCard, tSize + 0.1, { y: 20 });
  tl.to(outline, { opacity: 0, duration: 0.5 }, tHeight - 0.1);
  Kit.draw(tl, harrow, tHeight, 0.7); Kit.draw(tl, harrow2, tHeight, 0.7);
  Kit.show(tl, heightCard, tHeight + 0.1, { y: 20 });
  Kit.show(tl, tag, tHeight + 0.6, { y: 8 });
  // a ring pulse down the left-most chain shows the stack growing
  var chain = [root, root.kids[0], root.kids[0].kids[0], root.kids[0].kids[0].kids[0], root.kids[0].kids[0].kids[0].kids[0]];
  chain.forEach(function (nd, i) { tl.to(nd.el, { borderColor: '#38bdf8', duration: 0.2 }, tHeight + 0.2 + i * 0.22); tl.to(nd.el, { borderColor: nd.base.b, duration: 0.4 }, tHeight + 1.9 + i * 0.1); });

  // ---------- "It has fifteen calls": hand over ----------
  var tLook = ctx.at('Look at the');
  Kit.hide(tl, [sizeCard, heightCard, harrow, harrow.__head, harrow2, harrow2.__head, tag], tLook - 0.1, 0.4);
  tl.to(harrow, { opacity: 0, duration: 0.3 }, tLook - 0.1); tl.to(harrow2, { opacity: 0, duration: 0.3 }, tLook - 0.1);
  var t15 = ctx.at('It has fifteen');
  tl.to(counterCard, { scale: 1.06, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, t15);

  // ---------- 4. the repeats ----------
  var f3 = all.filter(function (n) { return n.n === 3; }), f2 = all.filter(function (n) { return n.n === 2; });
  var f3nodes = []; f3.forEach(function (n) { f3nodes = f3nodes.concat(subtree(n)); });
  var tF3 = ctx.at('Fibonacci of three appears'), tF2 = ctx.at('Fibonacci of two appears');
  tint(f3nodes, '#f7b955', '#3a2f12', tF3, 0.35);
  var f3edges = []; f3.forEach(function (n) { subtree(n).forEach(function (m) { if (m !== n && m.edge) f3edges.push(m.edge); }); });
  tl.to(f3edges, { attr: { stroke: '#f7b955' }, duration: 0.35 }, tF3);
  var lbl3 = Kit.el(el, 'card pad abs', '<div class="h3 amb">fib(3) is called twice</div>', { left: PANEL_X, top: 440, width: PANEL_W, height: 100 });
  var lbl2 = Kit.el(el, 'card pad abs', '<div class="h3 red">fib(2) is called three times</div>', { left: PANEL_X, top: 560, width: PANEL_W, height: 100 });
  gsap.set([lbl3, lbl2], { opacity: 0 });
  Kit.show(tl, lbl3, tF3 + 0.1, { y: 16 });
  tint(f2, '#ff6b81', '#3d1620', tF2, 0.35);
  Kit.show(tl, lbl2, tF2 + 0.1, { y: 16 });
  [f3nodes, f2].forEach(function (g) { g.forEach(function (n, i) { tl.to(n.el, { scale: 1.12, duration: 0.18, yoyo: true, repeat: 1, ease: 'sine.inOut' }, (g === f2 ? tF2 : tF3) + 0.25 + i * 0.12); }); });
  var tSame = ctx.at('The same question');
  var same = Kit.el(el, 'card pad abs', '<div class="h2">the same question,<br><span class="acc">asked again and again</span></div>', { left: PANEL_X, top: 690, width: PANEL_W, height: 170 });
  gsap.set(same, { opacity: 0 });
  Kit.show(tl, same, tSame, { y: 16 });

  // ---------- 5. real life: a sticky note, then look at the note ----------
  var tNow = ctx.at('Now do what');
  restore(all, tNow, 0.5);
  tl.to(f3edges, { attr: { stroke: '#475569' }, duration: 0.5 }, tNow);
  Kit.hide(tl, [lbl3, lbl2, same], tNow, 0.4);
  var tWrite = ctx.at('Write the answer');
  var memoTitle = Kit.el(el, 'eyebrow', 'memo (sticky notes)', { position: 'absolute', left: PANEL_X, top: 440, fontSize: 28 });
  gsap.set(memoTitle, { opacity: 0 });
  Kit.show(tl, memoTitle, tWrite, { y: 10 });
  var firsts = all.filter(function (n) { return n.firstDone; });            // fib(2), fib(3), fib(4), fib(5): first time each is finished
  firsts.sort(function (a, b) { return a.n - b.n; });
  var fibv = { 2: 1, 3: 2, 4: 3, 5: 5 };
  var notes = firsts.map(function (nd, i) {
    var col = i % 2, row = Math.floor(i / 2);
    var note = Kit.el(el, 'note', 'fib(' + nd.n + ') = ' + fibv[nd.n], { left: PANEL_X + col * 300, top: 500 + row * 120, fontSize: 34, padding: '16px 22px' });
    note.style.transform = 'rotate(' + (i % 2 ? 3 : -4) + 'deg)';
    gsap.set(note, { opacity: 0 });
    Kit.pop(tl, note, tWrite + 0.6 + i * 0.55, { from: 0.4, d: 0.4 });
    // the node that computed it first gets a ring
    var ring = Kit.el(el, 'abs', '', { left: nd.x - NW / 2 - 8, top: nd.y - NH / 2 - 8, width: NW + 16, height: NH + 16 });
    ring.style.border = '4px solid #f7e08a'; ring.style.borderRadius = '22px'; gsap.set(ring, { opacity: 0 });
    Kit.show(tl, ring, tWrite + 0.7 + i * 0.55, { y: 0, d: 0.35 });
    note.__ring = ring; note.__nd = nd;
    return note;
  });
  var tNote = ctx.at('look at the note');
  hits.forEach(function (nd, i) {
    var b = Kit.el(el, 'badge mono', 'hit', { position: 'absolute', left: nd.x + NW / 2 + 14, top: nd.y - 22, fontSize: 26, borderColor: '#3ddc97', color: '#3ddc97' });
    gsap.set(b, { opacity: 0 });
    Kit.pop(tl, b, tNote + 0.2 + i * 0.4, { from: 0.4, d: 0.35 });
    nd.badge = b;
    tint([nd], '#3ddc97', '#133a2b', tNote + 0.2 + i * 0.4, 0.3);
  });
  notes.forEach(function (nt) { if (nt.__nd.n === 2 || nt.__nd.n === 3) tl.to(nt, { scale: 1.12, duration: 0.22, yoyo: true, repeat: 1 }, tNote + 0.3); });

  var tCache = ctx.at('That is a cache'), tDict = ctx.at('dictionary check');
  var cacheLbl = Kit.el(el, 'badge mono', '<span class="dot"></span> cache', { position: 'absolute', left: PANEL_X, top: 190, fontSize: 30 });
  // (the counter card keeps the top slot; the code badge sits under the notes)
  cacheLbl.style.top = '740px'; gsap.set(cacheLbl, { opacity: 0 });
  Kit.show(tl, cacheLbl, tCache, { y: 10 });
  var codeBadge = Kit.el(el, 'badge mono', '<span class="dot"></span> if n not in memo:', { position: 'absolute', left: PANEL_X + 150, top: 740, fontSize: 30 });
  gsap.set(codeBadge, { opacity: 0 });
  tl.to(cacheLbl, { opacity: 0, duration: 0.3 }, tDict - 0.1);
  codeBadge.style.left = PANEL_X + 'px';
  Kit.show(tl, codeBadge, tDict, { y: 10 });

  // ---------- 6. the tree collapses: 15 calls to 9 ----------
  var tCol = ctx.at('collapses');
  gone.forEach(function (nd, i) {
    tl.to(nd.el, { scale: 0.3, opacity: 0, duration: 0.5, ease: 'power2.in' }, tCol + 0.1 + (i % 3) * 0.12);
    if (nd.edge) tl.to(nd.edge, { opacity: 0, duration: 0.4 }, tCol + 0.1);
    if (nd.edge && nd.edge.__head) tl.to(nd.edge.__head, { opacity: 0, duration: 0.2 }, tCol);
  });
  setCount(tCol + 0.3, 9, 1.6);
  tl.to(counterCard, { scale: 1.06, duration: 0.3, yoyo: true, repeat: 1, ease: 'sine.inOut' }, tCol + 1.9);
  var nine = Kit.el(el, 'badge mono grn', '9 calls, same answer', { position: 'absolute', left: 560, top: 800, fontSize: 30, borderColor: '#3ddc97' });
  gsap.set(nine, { opacity: 0 });
  Kit.show(tl, nine, tCol + 1.9, { y: 10 });

  // ---------- 7. finale: fib(25) ----------
  var tFin = ctx.at('For Fibonacci', 1);       // the second 'for Fibonacci' (the first is 'the tree for Fibonacci of five')
  var treeStuff = all.map(function (n) { return n.el; }).concat(notes, notes.map(function (n) { return n.__ring; }), hits.map(function (n) { return n.badge; }), [counterCard, memoTitle, codeBadge, nine, svg]);
  tl.to(treeStuff, { opacity: 0, duration: 0.6, ease: 'power2.in' }, tFin - 0.15);
  var fl = Kit.el(el, 'eyebrow', 'fib(25), counting every call', { position: 'absolute', left: 0, width: 1920, top: 230, textAlign: 'center', fontSize: 34 });
  var red = Kit.el(el, 'big red num', '0', { position: 'absolute', left: 0, width: 1000, top: 330, textAlign: 'center', fontSize: 150 });
  var redCap = Kit.el(el, 'h3 mute', 'calls, plain recursion', { position: 'absolute', left: 0, width: 1000, top: 520, textAlign: 'center' });
  var grn = Kit.el(el, 'big grn num', '49', { position: 'absolute', left: 1000, width: 920, top: 330, textAlign: 'center', fontSize: 150 });
  var grnCap = Kit.el(el, 'h3 mute', 'calls, with the memo', { position: 'absolute', left: 1000, width: 920, top: 520, textAlign: 'center' });
  var strike = Kit.el(el, 'abs', '', { left: 150, top: 410, width: 700, height: 10 });
  strike.style.background = '#ff6b81'; strike.style.borderRadius = '5px'; strike.style.transformOrigin = 'left center';
  gsap.set([fl, red, redCap, grn, grnCap, strike], { opacity: 0 });
  gsap.set(strike, { scaleX: 0 });
  Kit.show(tl, fl, tFin + 0.3, { y: 10 });
  var tTo = ctx.at('to forty-nine') - 0.1;
  Kit.show(tl, [red, redCap], tFin + 0.6, { y: 20 });
  Kit.counter(tl, red, 0, 242785, tFin + 0.8, Math.max(2, tTo - tFin - 1.1), { ease: 'power1.in' });   // runs through the whole sentence
  tl.to(strike, { opacity: 1, scaleX: 1, duration: 0.35, ease: 'power2.out' }, tTo - 0.1);
  tl.to([red, redCap], { opacity: 0.35, duration: 0.4 }, tTo);
  Kit.pop(tl, grn, tTo + 0.35, { from: 0.4, d: 0.6 });
  Kit.show(tl, grnCap, tTo + 0.55, { y: 14 });
  tl.to(grn, { scale: 1.08, duration: 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, tTo + 1.0);

  // ---------- 8. closing line ----------
  var tRec = ctx.at('The recurrence');
  var close1 = Kit.el(el, 'h2', 'The recurrence did not change.', { position: 'absolute', left: 0, width: 1920, top: 650, textAlign: 'center' });
  var close2 = Kit.el(el, 'h2 acc', 'We only stopped repeating ourselves.', { position: 'absolute', left: 0, width: 1920, top: 730, textAlign: 'center' });
  gsap.set([close1, close2], { opacity: 0 });
  Kit.show(tl, close1, tRec, { y: 16 });
  Kit.show(tl, close2, ctx.at('We only'), { y: 16 });
};
