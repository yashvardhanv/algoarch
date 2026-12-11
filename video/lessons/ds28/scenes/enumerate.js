// Scene "enumerate": recursion lists things. Subsets of [a, b, c] as a tree (8 leaves), 2^7 = 128, orderings (3 x 2 x 1 = 6), 7! = 5,040,
// the answers are the leaves, and the lead-in to backtracking. The data comes from the lesson's own recursion (subsets_rec, permutations_rec),
// run here in JS so the picture is exact.
Scenes.enumerate = function (tl, ctx) {
  var el = ctx.el;
  var RED = '#ff6b81', GRN = '#3ddc97', ACC = '#f77e35', AMB = '#f7b955', GREY = '#4b5563';
  function group() { var g = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 }); gsap.set(g, { opacity: 0 }); return g; }
  function showGroup(g, t, d) { tl.to(g, { opacity: 1, duration: d || 0.45, ease: 'power2.out' }, t); }
  function hideGroup(g, t, d) { tl.to(g, { opacity: 0, duration: d || 0.4, ease: 'power2.in' }, t); }

  // ---- the lesson's recursions, run for real
  function subsetsRec(items) { if (!items.length) return [[]]; var rest = subsetsRec(items.slice(1)); return rest.concat(rest.map(function (s) { return [items[0]].concat(s); })); }
  function permsRec(items) { var out = []; if (!items.length) return [[]]; items.forEach(function (x, i) { permsRec(items.slice(0, i).concat(items.slice(i + 1))).forEach(function (p) { out.push([x].concat(p)); }); }); return out; }
  var SUBS = subsetsRec(['a', 'b', 'c']);
  var PERMS = permsRec(['a', 'b', 'c']);
  if (SUBS.length !== 8 || PERMS.length !== 6) console.warn('[enumerate] unexpected counts');
  function setLabel(s) { return s.length ? '{' + s.join(', ') + '}' : '{ }'; }

  // anchors (the narrator's words)
  var tTitle = ctx.t0 + 0.35;
  var tEach = ctx.at('each item is either in or out');
  var tTwo = ctx.at('Two choices per item');
  var tLeavesN = ctx.at('so two to the n leaves');
  var tSeven = ctx.at('seven items');                 // first occurrence: the subsets
  var tOrder = ctx.at('For every ordering');
  var tFirst = ctx.at('n choices for the first place');
  var tNext = ctx.at('n minus one for the next');
  var tAndSo = ctx.at('and so on');
  var tFact = ctx.at('n factorial');
  var tSeven2 = ctx.at('Seven items');                // case-insensitive: the n-th occurrence, so ask for the second
  var tSeven2b = ctx.at('seven items', 1);
  var tLeaves = ctx.at('at its leaves');
  var tRecTree = ctx.at('Each recursion tree');
  var tNextLesson = ctx.at('The next lesson');
  var tSame = ctx.at('this same tree');
  var tShared = ctx.at('one shared list');
  var tGiveUp = ctx.at('give up a branch');

  /* ======================= beat 1: the subsets tree of [a, b, c] ======================= */
  var g1 = group(); showGroup(g1, ctx.t0 + 0.2, 0.3);
  var title1 = Kit.el(g1, 'h2', 'Every subset of <span class="acc mono">[a, b, c]</span>', { position: 'absolute', left: 100, top: 128, width: 1720, textAlign: 'center' });
  Kit.show(tl, title1, tTitle, { y: 20 });
  // the list itself: three items shown first, then they turn into the tree
  var listRow = Kit.el(g1, 'abs', '', { left: 0, top: 330, width: 1920, display: 'flex', justifyContent: 'center', gap: 36 });
  var listChips = ['a', 'b', 'c'].map(function (it) {
    var c = Kit.el(listRow, 'card mono', it, { width: 150, height: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 84, fontWeight: 800 });
    c.style.color = '#f77e35'; return c;
  });
  Kit.pop(tl, listChips, ctx.at('For every subset') + 0.1, { from: 0.6, d: 0.45, stagger: 0.18 });
  Kit.hide(tl, listChips, ctx.at('each item is either in or out') + 0.1, 0.35);

  var svg1 = Kit.svg(g1);
  var LEAF_X = function (i) { return 285 + i * 193.5; };
  var LY = [320, 465, 610, 765];
  function spanCenter(level, j) { var n = Math.pow(2, 3 - level); return (LEAF_X(j * n) + LEAF_X((j + 1) * n - 1)) / 2; }
  var levels = [];  // levels[k][j] = {x, y, node}
  var edgeSets = [[], [], []];
  var leafEls = [];
  var D = 44;
  for (var k = 0; k <= 3; k++) {
    levels[k] = [];
    for (var j = 0; j < Math.pow(2, k); j++) {
      var x = spanCenter(k, j), y = LY[k];
      var nd;
      if (k < 3) nd = Kit.node(g1, { x: x, y: y, d: D, color: k === 0 ? ACC : '#6b7280' });
      else nd = Kit.node(g1, { x: x, y: y, d: 62, w: 178, cls: 'sq', label: setLabel(SUBS[j]), fs: 28, color: GRN });
      levels[k][j] = { x: x, y: y, node: nd };
      if (k < 3) gsap.set(nd, { opacity: 0 }); else { gsap.set(nd, { opacity: 0 }); leafEls.push(nd); }
    }
  }
  // edges and their out / in labels, level by level (an in-edge goes to the right child)
  var edgeLabels = [[], [], []];
  for (var k2 = 1; k2 <= 3; k2++) {
    for (var j2 = 0; j2 < levels[k2].length; j2++) {
      var par = levels[k2 - 1][j2 >> 1], ch = levels[k2][j2], isIn = (j2 % 2) === 1;
      var r1 = (k2 === 1 ? D : D) / 2 - 2, r2 = (k2 === 3 ? 62 : D) / 2 - 2;
      var ed = Kit.edge(svg1, par.x, par.y + r1, ch.x, ch.y - r2, isIn ? GRN : GREY, 5);
      edgeSets[k2 - 1].push(ed);
      var mx = (par.x + ch.x) / 2 + (isIn ? 42 : -42), my = (par.y + ch.y) / 2 - 6;
      var lab = Kit.el(g1, 'mono ' + (isIn ? 'grn' : 'mute'), isIn ? 'in' : 'out', { position: 'absolute', left: mx - 30, top: my - 18, width: 60, textAlign: 'center', fontSize: 28, fontWeight: 600 });
      gsap.set(lab, { opacity: 0 }); edgeLabels[k2 - 1].push(lab);
    }
  }
  // which item is decided at each level
  var itemLabels = ['a', 'b', 'c'].map(function (it, i) {
    var yy = (LY[i] + LY[i + 1]) / 2 - 18;
    var e = Kit.el(g1, 'mono acc', 'item ' + it, { position: 'absolute', left: 100, top: yy, width: 150, fontSize: 28, fontWeight: 700 });
    gsap.set(e, { opacity: 0 }); return e;
  });
  Kit.pop(tl, levels[0][0].node, tEach + 0.05, { d: 0.45 });
  var lvlStart = [tEach + 0.1, tEach + 1.2, tEach + 2.3];
  [0, 1, 2].forEach(function (kk) {
    var t = lvlStart[kk];
    Kit.show(tl, itemLabels[kk], t, { y: 0, d: 0.4 });
    edgeSets[kk].forEach(function (ed, i) { Kit.draw(tl, ed, t + 0.05 + i * 0.08, 0.5); });
    Kit.show(tl, edgeLabels[kk], t + 0.4, { y: 0, d: 0.4, stagger: 0.05 });
    if (kk < 2) Kit.pop(tl, levels[kk + 1].map(function (o) { return o.node; }), t + 0.35, { from: 0.4, d: 0.4, stagger: 0.06 });
  });
  Kit.pop(tl, leafEls, tTwo + 0.1, { from: 0.8, d: 0.45, stagger: 0.1 });
  // the two-choices badge
  var badge1 = Kit.el(g1, 'badge', '<span class="dot"></span> two choices per item, so <span class="acc">2<sup style="font-size:.9em">n</sup></span> leaves', { position: 'absolute', left: 540, top: 205, fontSize: 32 });
  Kit.pop(tl, badge1, tLeavesN, { from: 0.8, d: 0.5 });
  // leaves tick through in the order subsets_rec returns them
  var subsetsNote = Kit.el(g1, 'mono mute', 'leaves read left to right: the order subsets_rec returns', { position: 'absolute', left: 100, top: 830, width: 1720, textAlign: 'center', fontSize: 28 });
  Kit.show(tl, subsetsNote, tLeavesN + 1.0, { y: 10 });
  hideGroup(g1, tSeven - 0.35, 0.4);

  /* ======================= beat 2: 2^7 = 128 ======================= */
  var g2 = group(); showGroup(g2, tSeven - 0.05, 0.4);
  var lab2 = Kit.el(g2, 'eyebrow', 'seven items', { position: 'absolute', left: 0, width: 1920, top: 250, textAlign: 'center', fontSize: 34 });
  var big2 = Kit.el(g2, 'big num', '2<sup style="font-size:.5em; vertical-align: 0.55em">7</sup> = <span id="en-128" class="grn">1</span>', { position: 'absolute', left: 0, width: 1920, top: 350, textAlign: 'center', fontSize: 200 });
  var cap2 = Kit.el(g2, 'h3 mute', 'subsets', { position: 'absolute', left: 0, width: 1920, top: 610, textAlign: 'center' });
  Kit.show(tl, lab2, tSeven + 0.05, { y: 20 });
  Kit.show(tl, [big2, cap2], tSeven + 0.3, { y: 30 });
  Kit.counter(tl, big2.querySelector('#en-128'), 1, 128, ctx.at('one hundred and twenty-eight') - 0.5, 1.3, { ease: 'power2.out' });
  tl.to(big2, { scale: 1.05, duration: 0.4, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ctx.after('subsets') - 0.2);
  hideGroup(g2, tOrder - 0.3, 0.35);

  /* ======================= beat 3: orderings, 3 x 2 x 1 = 6 ======================= */
  var g3 = group(); showGroup(g3, tOrder - 0.05, 0.4);
  var title3 = Kit.el(g3, 'h2', 'Every ordering of <span class="acc mono">[a, b, c]</span>', { position: 'absolute', left: 100, top: 168, width: 1720, textAlign: 'center' });
  Kit.show(tl, title3, tOrder + 0.05, { y: 20 });
  var slots = [
    { x: 150, title: 'first place', n: '3', sub: 'a, b or c', t: tFirst },
    { x: 590, title: 'second place', n: '2', sub: 'two items left', t: tNext },
    { x: 1030, title: 'third place', n: '1', sub: 'one item left', t: tAndSo }
  ];
  slots.forEach(function (s, i) {
    var c = Kit.el(g3, 'card abs', '', { left: s.x, top: 270, width: 380, height: 200 });
    Kit.el(c, 'h3 mute', s.title, { position: 'absolute', left: 0, width: 380, top: 18, textAlign: 'center', fontSize: 32 });
    Kit.el(c, 'big num acc', s.n, { position: 'absolute', left: 0, width: 380, top: 52, textAlign: 'center', fontSize: 100 });
    Kit.el(c, 'body mute', s.sub, { position: 'absolute', left: 0, width: 380, top: 156, textAlign: 'center', fontSize: 28 });
    Kit.pop(tl, c, s.t, { from: 0.75, d: 0.5 });
    if (i < 2) { var op = Kit.el(g3, 'h1 mute', '×', { position: 'absolute', left: s.x + 380, top: 318, width: 60, textAlign: 'center', fontSize: 80 }); Kit.show(tl, op, s.t + 0.5, { y: 10 }); }
  });
  var eq = Kit.el(g3, 'big num grn', '= 6', { position: 'absolute', left: 1440, top: 322, width: 380, fontSize: 110 });
  Kit.pop(tl, eq, tFact, { from: 0.6, d: 0.55 });
  // the six orderings, appearing while the choices are counted
  var chipEls = PERMS.map(function (p, i) {
    var c = Kit.el(g3, 'card abs mono', p.join(''), { left: 160 + i * 265, top: 565, width: 240, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 58, fontWeight: 700 });
    c.style.color = AMB; return c;
  });
  chipEls.forEach(function (c, i) { Kit.pop(tl, c, tNext - 0.2 + i * 0.5, { from: 0.7, d: 0.4 }); });
  var badge3 = Kit.el(g3, 'badge', '<span class="dot"></span> n choices, then n − 1, then … : <span class="acc">n factorial</span>', { position: 'absolute', left: 430, top: 730 });
  Kit.pop(tl, badge3, tFact + 0.3, { from: 0.8, d: 0.5 });
  hideGroup(g3, tSeven2b - 0.3, 0.35);

  /* ======================= beat 4: 7! = 5,040 ======================= */
  var g4 = group(); showGroup(g4, tSeven2b - 0.05, 0.4);
  var lab4 = Kit.el(g4, 'eyebrow', 'seven items', { position: 'absolute', left: 0, width: 1920, top: 250, textAlign: 'center', fontSize: 34 });
  var big4 = Kit.el(g4, 'big num', '7! = <span id="en-5040" class="amb">1</span>', { position: 'absolute', left: 0, width: 1920, top: 350, textAlign: 'center', fontSize: 200 });
  var cap4 = Kit.el(g4, 'h3 mute', 'orderings', { position: 'absolute', left: 0, width: 1920, top: 610, textAlign: 'center' });
  Kit.show(tl, lab4, tSeven2b + 0.05, { y: 20 });
  Kit.show(tl, [big4, cap4], tSeven2b + 0.3, { y: 30 });
  Kit.counter(tl, big4.querySelector('#en-5040'), 1, 5040, ctx.at('five thousand') - 0.3, 1.6, { ease: 'power2.out' });
  tl.to(big4, { scale: 1.05, duration: 0.4, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ctx.after('and forty') - 0.2);
  hideGroup(g4, tRecTree - 0.3, 0.35);

  /* ======================= beat 5: the answers are the leaves ======================= */
  function drawTree(g, svg, cx, top, w, nLevels, dy, d) {
    var nodes = [], edges = [];
    for (var L = 0; L < nLevels; L++) {
      nodes[L] = []; var cnt = Math.pow(2, L);
      for (var q = 0; q < cnt; q++) {
        var x = cx - w / 2 + w * (q + 0.5) / cnt, y = top + L * dy;
        var n = Kit.node(g, { x: x, y: y, d: d, color: '#6b7280' }); gsap.set(n, { opacity: 0 });
        nodes[L][q] = { x: x, y: y, el: n, edge: null };
        if (L > 0) { var p = nodes[L - 1][q >> 1]; nodes[L][q].edge = Kit.edge(svg, p.x, p.y + d / 2 - 2, x, y - d / 2 + 2, '#4b5563', 4); edges.push(nodes[L][q].edge); }
      }
    }
    return { nodes: nodes, edges: edges };
  }
  function revealTree(tr, t, gap) {
    tr.nodes.forEach(function (lv, L) {
      lv.forEach(function (o, q) {
        Kit.pop(tl, o.el, t + L * gap, { from: 0.4, d: 0.35 });
        if (o.edge) Kit.draw(tl, o.edge, t + L * gap - 0.1, 0.4);
      });
    });
  }
  var g5 = group(); showGroup(g5, tRecTree - 0.05, 0.4);
  var svg5 = Kit.svg(g5);
  var tr5 = drawTree(g5, svg5, 960, 270, 1000, 4, 135, 50);
  revealTree(tr5, tRecTree + 0.1, 0.35);
  var leaves5 = tr5.nodes[3];
  leaves5.forEach(function (o, i) {
    tl.to(o.el, { backgroundColor: 'rgba(247,126,53,.35)', borderColor: ACC, scale: 1.18, duration: 0.35, ease: 'back.out(2)' }, tLeaves + i * 0.07);
  });
  var cap5 = Kit.el(g5, 'h2', 'every answer is a <span class="acc">leaf</span>', { position: 'absolute', left: 100, top: 780, width: 1720, textAlign: 'center' });
  Kit.show(tl, cap5, tLeaves - 0.2, { y: 18 });
  hideGroup(g5, tNextLesson - 0.3, 0.35);

  /* ======================= beat 6: the lead-in to backtracking ======================= */
  var g6 = group(); showGroup(g6, tNextLesson - 0.05, 0.4);
  var nextCard = Kit.el(g6, 'card abs', '<div class="eyebrow" style="font-size:28px">Next lesson</div><div class="h1" style="font-size:78px; margin-top:6px">Backtracking</div>', { left: 120, top: 250, width: 820, height: 190, padding: '28px 40px' });
  Kit.pop(tl, nextCard, tNextLesson + 0.15, { from: 0.8, d: 0.55 });
  var b1 = Kit.el(g6, 'card abs', '<span class="grn mono" style="font-weight:700">&#9679;</span> the same tree, walked with <span class="acc">one shared list</span>', { left: 120, top: 480, width: 820, height: 130, padding: '28px 40px', fontSize: 36, fontWeight: 600 });
  Kit.show(tl, b1, tShared - 0.2, { y: 24 });
  var b2 = Kit.el(g6, 'card abs', '<span class="red mono" style="font-weight:700">&#9679;</span> <span class="acc">give up a branch early</span>, the moment it cannot work', { left: 120, top: 640, width: 820, height: 150, padding: '28px 40px', fontSize: 36, fontWeight: 600 });
  Kit.show(tl, b2, tGiveUp - 0.1, { y: 24 });
  // the same tree on the right, with the shared list and then a pruned branch
  var svg6 = Kit.svg(g6);
  var tr6 = drawTree(g6, svg6, 1430, 270, 640, 4, 130, 46);
  revealTree(tr6, tSame - 0.2, 0.3);
  var pathIdx = [0, 1, 2, 5];   // root -> left -> ... -> a leaf: the one shared list as it grows
  var pathChip = Kit.el(g6, 'badge mono', 'path = [ ]', { position: 'absolute', left: 1180, top: 810 });
  gsap.set(pathChip, { opacity: 0 });
  Kit.show(tl, pathChip, tShared - 0.2, { y: 10 });
  var pathSteps = ['path = [ ]', 'path = [a]', 'path = [a, b]', 'path = [a, b, c]'];
  var cur = [[0, 0], [1, 0], [2, 1], [3, 2]];
  cur.forEach(function (cc, i) {
    var o = tr6.nodes[cc[0]][cc[1]], t = tShared + i * 0.55;
    tl.to(o.el, { borderColor: ACC, backgroundColor: 'rgba(247,126,53,.28)', duration: 0.3 }, t);
    if (o.edge) tl.to(o.edge, { attr: { stroke: ACC }, duration: 0.3 }, t);
    tl.call(function (s) { pathChip.textContent = s; }, [pathSteps[i]], t + 0.05);
  });
  // pruned branch: the right subtree of the root dims and a cross lands on it
  var pr = tr6.nodes[1][1];
  var kids = [tr6.nodes[2][2], tr6.nodes[2][3], tr6.nodes[3][4], tr6.nodes[3][5], tr6.nodes[3][6], tr6.nodes[3][7]];
  var cross1 = Kit.edge(svg6, pr.x - 26, pr.y - 26, pr.x + 26, pr.y + 26, RED, 9);
  var cross2 = Kit.edge(svg6, pr.x + 26, pr.y - 26, pr.x - 26, pr.y + 26, RED, 9);
  tl.to([pr.el].concat(kids.map(function (o) { return o.el; })).concat([pr.edge]).concat(kids.map(function (o) { return o.edge; })), { opacity: 0.18, duration: 0.5 }, tGiveUp + 0.3);
  Kit.draw(tl, cross1, tGiveUp + 0.5, 0.25); Kit.draw(tl, cross2, tGiveUp + 0.7, 0.25);
  tl.to([cross1, cross2], { opacity: 1, duration: 0.01 }, tGiveUp + 0.5);
  var pruneTag = Kit.el(g6, 'mono red', 'pruned', { position: 'absolute', left: pr.x + 40, top: pr.y - 18, fontSize: 30, fontWeight: 700 });
  Kit.show(tl, pruneTag, tGiveUp + 0.9, { y: 6 });
};
