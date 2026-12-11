// Scene "stack": the call stack is a pile of plates; the interpreter limit; a loop has no pile; a line versus a tree; 17 versus 100,000.
Scenes.stack = function (tl, ctx) {
  var el = ctx.el, t0 = ctx.t0, at = ctx.at, after = ctx.after;
  var GREEN = '#3ddc97', RED = '#ff6b81', AMBER = '#f7b955', ACC = '#f77e35', LINE = '#2d333c', MUTE = '#9fa5ac';

  function group() { return Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080, opacity: 0 }); }
  function fadeIn(g, t) { tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out' }, t); }
  function fadeOut(g, t) { tl.to(g, { opacity: 0, duration: 0.4, ease: 'power1.in' }, t); }
  function plate(parent, x, y, label, hue, w) {
    var p = Kit.el(parent, 'abs', '<span class="mono" style="font-size:30px">' + label + '</span><span class="res mono" style="font-size:30px;opacity:0;font-weight:700"></span>',
      { left: x, top: y, width: w || 440, height: 56, borderRadius: 14, background: 'linear-gradient(180deg,#222c3a,#161c26)', border: '2px solid ' + hue,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 22px', boxShadow: '0 8px 18px rgba(0,0,0,.4)' });
    return p;
  }
  function chip(parent, html, style) { return Kit.el(parent, 'badge', html, style); }

  /* ================= beat 1 (to 'Python typically'): the pile of plates ================= */
  var g1 = group();
  var BASE_X = 330, FLOOR = 786, STEP = 62, N = 6;
  function plateTop(i) { return FLOOR - 8 - (i + 1) * STEP; }   // i = 0 is the bottom plate
  var title = Kit.el(g1, 'h2', 'The cost nobody mentions', { position: 'absolute', left: 0, width: 1920, top: 190, textAlign: 'center' });
  var floor = Kit.el(g1, 'abs', '', { left: BASE_X - 50, top: FLOOR, width: 540, height: 6, borderRadius: 3, background: '#3a424d' });
  var floorLabel = Kit.el(g1, 'mono mute', 'call stack', { position: 'absolute', left: BASE_X - 50, top: FLOOR + 14, width: 540, textAlign: 'center', fontSize: 28 });
  var frameNote = Kit.el(g1, 'card pad abs', '<div class="eyebrow" style="font-size:24px">one unfinished call</div><div class="h3" style="margin-top:8px">= one frame on the stack</div>', { left: 1000, top: 250, width: 780 });
  var ghosts = [], plates = [], depthTxt = [];
  for (var i = 0; i < N; i++) {
    ghosts.push(Kit.el(g1, 'abs', '', { left: BASE_X, top: plateTop(i), width: 440, height: 56, borderRadius: 14, border: '2px dashed #3a424d', opacity: 0 }));
    plates.push(plate(g1, BASE_X, plateTop(i), 'sum_to(' + (5 - i) + ')', i === N - 1 ? ACC : '#4b5563'));
    gsap.set(plates[i], { opacity: 0 });
  }
  for (var d = 0; d <= N; d++) {
    depthTxt.push(Kit.el(g1, 'badge mono', '<span class="dot"></span> depth ' + d, { position: 'absolute', left: BASE_X + 120, top: 318, opacity: 0 }));
  }
  var cc = Kit.codeCard(g1, { x: 1000, y: 340, w: 780, title: 'sum_to.py', lines: [
    '<span class="k">def</span> <span class="f">sum_to</span>(n):',
    '    <span class="k">return</span> (<span class="n">0</span> <span class="k">if</span> n <span class="o">==</span> <span class="n">0</span>',
    '            <span class="k">else</span> n <span class="o">+</span> <span class="f">sum_to</span>(n <span class="o">-</span> <span class="n">1</span>))'] });
  gsap.set(cc.el, { opacity: 0 });
  var result = chip(g1, '<span class="mono grn">sum_to(5) = 15</span>', { position: 'absolute', left: 1000, top: 650, fontSize: 38, opacity: 0 });
  var onlyNow = Kit.el(g1, 'body mute', 'it can add only now', { position: 'absolute', left: 1000, top: 730, fontSize: 34, opacity: 0 });

  fadeIn(g1, t0 + 0.3);
  Kit.show(tl, title, t0 + 0.7, { y: 20 });
  tl.to(title, { opacity: 0, duration: 0.4 }, at('Every call') - 0.4);
  Kit.show(tl, [floor, floorLabel], at('Every call') - 0.2, { y: 10 });
  Kit.show(tl, frameNote, at('Every call') + 0.1, { y: 24 });
  tl.to(frameNote, { opacity: 0, y: -16, duration: 0.4 }, at('like a pile of plates') - 0.5);
  // the ghost pile appears as the narrator says "pile of plates"
  tl.fromTo(ghosts, { opacity: 0 }, { opacity: 0.55, duration: 0.3, stagger: 0.08 }, at('like a pile of plates'));
  // the code arrives with the sentence about sum_to
  tl.fromTo(cc.el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, at('Sum to n') - 0.6);
  cc.reveal(tl, at('Sum to n') - 0.2, 0.3);
  cc.hl(tl, 2, at('Sum to n') + 0.4, 3.2);

  tl.set(depthTxt[0], { opacity: 1 }, at('like a pile of plates') + 0.4);
  // plates drop one by one (n = 5 gives 6 plates), the depth badge counts up
  var tDrop = at('Sum to n');
  for (i = 0; i < N; i++) {
    var td = tDrop + i * 0.66;
    tl.set(plates[i], { opacity: 1 }, td);
    tl.fromTo(plates[i], { y: -430 }, { y: 0, duration: 0.55, ease: 'bounce.out' }, td);
    tl.set(depthTxt[i], { opacity: 0 }, td + 0.18);       // previous depth badge off
    tl.set(depthTxt[i + 1], { opacity: 1 }, td + 0.18);   // this depth on
  }
  // the values come back: the top plate answers first (0, 1, 3, 6, 10, 15), each plate leaves as it answers
  var vals = [0, 1, 3, 6, 10, 15];
  var tRet = at('before it can add') + 0.1;
  for (i = N - 1; i >= 0; i--) {
    var k = N - 1 - i, tr = tRet + k * 0.3;
    var res = plates[i].querySelector('.res');
    res.textContent = '= ' + vals[k];
    res.style.color = GREEN;
    tl.to(res, { opacity: 1, duration: 0.12 }, tr);
    tl.to(plates[i], { borderColor: GREEN, duration: 0.12 }, tr);
    tl.to(plates[i], { x: 90, opacity: 0, duration: 0.26, ease: 'power2.in' }, tr + 0.22);
    tl.set(depthTxt[i + 1], { opacity: 0 }, tr + 0.2);
    tl.set(depthTxt[i], { opacity: 1 }, tr + 0.2);
  }
  Kit.pop(tl, result, tRet + 1.6, { from: 0.7, d: 0.4 });
  Kit.show(tl, onlyNow, tRet + 1.8, { y: 12 });
  fadeOut(g1, at('Python typically') + 1.1);

  /* ================= beat 2: the limit and the error ================= */
  var g2 = group();
  var GX = 600, GW = 120, GTOP = 222, GH = 580, LIM = 470;   // gauge frame; the limit line sits LIM px above the floor
  var gFrame = Kit.el(g2, 'abs', '', { left: GX, top: GTOP, width: GW, height: GH, borderRadius: 16, border: '3px solid #3a424d', background: '#0f141b', overflow: 'hidden' });
  var fillA = Kit.el(gFrame, 'abs', '', { left: 0, bottom: 0, width: GW, height: 0, background: 'repeating-linear-gradient(0deg,#f7b955 0 9px,#7a5a1e 9px 13px)' });
  var fillB = Kit.el(gFrame, 'abs', '', { left: 0, bottom: LIM, width: GW, height: 0, background: 'repeating-linear-gradient(0deg,#ff6b81 0 9px,#7d2b3a 9px 13px)' });
  var limY = GTOP + GH - LIM - 3;
  var limLine = Kit.el(g2, 'abs', '', { left: GX - 40, top: limY, width: GW + 80, height: 0, borderTop: '4px dashed ' + ACC });
  var limLabel = Kit.el(g2, 'mono acc', 'about 1000', { position: 'absolute', left: GX - 330, top: limY - 20, width: 270, textAlign: 'right', fontSize: 38, fontWeight: 700 });
  var gTitle = Kit.el(g2, 'eyebrow', 'frames on the stack', { position: 'absolute', left: GX - 150, top: GTOP - 52, width: GW + 300, textAlign: 'center', fontSize: 26 });
  var cnt = Kit.el(g2, 'big amb num', '0', { position: 'absolute', left: 130, top: 600, width: 400, textAlign: 'right', fontSize: 110 });
  var cntLab = Kit.el(g2, 'h3 mute', 'frames', { position: 'absolute', left: 130, top: 720, width: 400, textAlign: 'right' });
  var over = Kit.el(g2, 'h3 red', 'over the limit', { position: 'absolute', left: 130, top: 600, width: 400, textAlign: 'right', opacity: 0 });
  var errCard = Kit.el(g2, 'card pad abs', '<div class="eyebrow red" style="font-size:26px;color:#ff6b81">Python raises</div><div class="mono red" style="font-size:78px;font-weight:800;margin:14px 0 10px">RecursionError</div><div class="mono mute" style="font-size:32px">maximum recursion depth exceeded</div>',
    { left: 860, top: 330, width: 880, border: '3px solid ' + RED, opacity: 0 });

  var limCode = Kit.codeCard(g2, { x: 860, y: 390, w: 880, title: 'check your own', lines: [
    '<span class="k">import</span> sys',
    'sys.<span class="f">getrecursionlimit</span>()',
    '<span class="c"># 1000 on the CPython 3.13 the lesson tested</span>'] });
  gsap.set(limCode.el, { opacity: 0 });
  var tG = at('Python typically') + 0.9;
  fadeIn(g2, at('Python typically') + 1.3);
  tl.to(fillA, { height: LIM, duration: 1.5, ease: 'power2.in' }, tG + 0.4);
  Kit.counter(tl, cnt, 0, 1000, tG + 0.4, 1.5, { ease: 'power2.in' });
  Kit.show(tl, [limLine, limLabel, gTitle], tG, { y: 10 });
  tl.to(fillB, { height: GH - LIM, duration: 1.1, ease: 'power1.in' }, at('Go past that'));
  tl.to(cnt, { opacity: 0, duration: 0.25 }, at('Go past that'));
  Kit.show(tl, over, at('Go past that') + 0.2, { y: 10 });
  tl.to(gFrame, { borderColor: RED, duration: 0.3 }, at('Go past that') + 0.9);
  Kit.pop(tl, errCard, at('recursion error') - 0.4, { from: 0.8, d: 0.45 });
  tl.to(errCard, { scale: 1.035, duration: 0.2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, at('recursion error') + 0.1);
  tl.fromTo(limCode.el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, at('about a thousand') - 0.3);
  limCode.reveal(tl, at('about a thousand') - 0.1, 0.3);
  tl.to(limCode.el, { opacity: 0, duration: 0.3 }, at('and you get') - 0.1);
  fadeOut(g2, at('A loop') - 0.2);

  /* ================= beat 3: a loop has no pile ================= */
  var g3 = group();
  var lc = Kit.codeCard(g3, { x: 170, y: 300, w: 900, title: 'sum_to_loop.py', lines: [
    '<span class="k">def</span> <span class="f">sum_to_loop</span>(n):',
    '    total <span class="o">=</span> <span class="n">0</span>',
    '    <span class="k">for</span> i <span class="k">in</span> <span class="f">range</span>(<span class="n">1</span>, n <span class="o">+</span> <span class="n">1</span>):',
    '        total <span class="o">+=</span> i',
    '    <span class="k">return</span> total'] });
  var lPlate = plate(g3, 1250, 470, 'sum_to_loop(n)', GREEN, 460);
  var lFloor = Kit.el(g3, 'abs', '', { left: 1200, top: 536, width: 560, height: 6, borderRadius: 3, background: '#3a424d' });
  var lBadge = chip(g3, '<span class="grn">no pile: depth 1</span>', { position: 'absolute', left: 1250, top: 580, fontSize: 38 });
  var lNote = Kit.el(g3, 'mono mute', 'n = 1,000,000 works', { position: 'absolute', left: 1250, top: 660, fontSize: 32 });
  fadeIn(g3, at('A loop') - 0.1);
  Kit.show(tl, lc.el, at('A loop'), { y: 24 });
  lc.reveal(tl, at('A loop') + 0.3, 0.22);
  lc.hl(tl, 3, at('A loop') + 1.3, 1.6);
  Kit.show(tl, [lPlate, lFloor], at('with no pile') - 0.3, { y: 24 });
  Kit.pop(tl, lBadge, at('with no pile') + 0.2, { from: 0.8 });
  Kit.show(tl, lNote, at('with no pile') + 0.5, { y: 10 });
  fadeOut(g3, at('So when your calls') - 0.2);

  /* ================= beat 4: a line versus a tree; depth is the longest chain ================= */
  var g4 = group();
  var svg4 = Kit.svg(g4);
  var lineXs = [170, 300, 430, 560, 690, 820], LY = 480;
  var lineNodes = lineXs.map(function (x, k) { return Kit.node(g4, { x: x, y: LY, d: 76, label: 'f' + (5 - k), fs: 26, color: '#6b7686' }); });
  var lineEdges = [];
  for (var e = 0; e < lineXs.length - 1; e++) lineEdges.push(Kit.arrow(svg4, lineXs[e] + 42, LY, lineXs[e + 1] - 42, LY, '#6b7686', 4));
  var lineLabel = chip(g4, '<span class="grn">a line: write a loop</span>', { position: 'absolute', left: 150, top: 590, fontSize: 36 });
  var TN = [[1410, 330], [1230, 450], [1590, 450], [1140, 570], [1320, 570], [1500, 570], [1680, 570]];
  var TE = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
  var treeEdges = TE.map(function (p) { return Kit.edge(svg4, TN[p[0]][0], TN[p[0]][1] + 30, TN[p[1]][0], TN[p[1]][1] - 30, '#4b5563', 4); });
  var treeNodes = TN.map(function (p, k) { return Kit.node(g4, { x: p[0], y: p[1], d: 64, label: '', fs: 24, color: '#6b7686' }); });
  var treeLabel = chip(g4, '<span class="acc">a tree: recursion fits</span>', { position: 'absolute', left: 1090, top: 650, fontSize: 36 });
  var vs = Kit.el(g4, 'h2 mute', 'or', { position: 'absolute', left: 930, top: 440 });
  var deepLine = Kit.el(g4, 'mono amb', '6 calls deep', { position: 'absolute', left: 150, top: 700, fontSize: 36, opacity: 0 });
  var deepTree = Kit.el(g4, 'mono amb', '3 calls deep', { position: 'absolute', left: 1090, top: 730, fontSize: 36, opacity: 0 });
  var depthHead = Kit.el(g4, 'h3', 'Depth = the longest chain of calls', { position: 'absolute', left: 0, width: 1920, top: 200, textAlign: 'center', opacity: 0 });

  fadeIn(g4, at('So when your calls') - 0.1);
  tl.fromTo(lineNodes, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.6)', stagger: 0.12 }, at('So when your calls'));
  lineEdges.forEach(function (l, k) { Kit.draw(tl, l, at('So when your calls') + 0.3 + k * 0.12, 0.3); });
  Kit.show(tl, lineLabel, at('write a loop') - 0.4, { y: 12 });
  Kit.show(tl, vs, at('not a tree') - 0.3, { y: 0 });
  tl.fromTo(treeNodes, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.6)', stagger: 0.1 }, at('not a tree'));
  treeEdges.forEach(function (l, k) { Kit.draw(tl, l, at('not a tree') + 0.25 + k * 0.1, 0.3); });
  Kit.show(tl, treeLabel, at('write a loop') + 0.2, { y: 12 });
  // depth: highlight the longest chain in each picture
  Kit.show(tl, depthHead, at('Depth is the length') - 0.2, { y: 10 });
  tl.to(lineNodes, { borderColor: AMBER, duration: 0.2, stagger: 0.12 }, at('longest chain'));
  tl.to([treeNodes[0], treeNodes[1], treeNodes[3]], { borderColor: AMBER, duration: 0.25, stagger: 0.25 }, at('longest chain') + 0.2);
  tl.to([treeEdges[0], treeEdges[2]], { attr: { stroke: AMBER }, duration: 0.3 }, at('longest chain') + 0.4);
  Kit.show(tl, deepLine, at('chain of calls') + 0.1, { y: 10 });
  Kit.show(tl, deepTree, at('chain of calls') + 0.3, { y: 10 });
  fadeOut(g4, at('A balanced tree') - 0.3);

  /* ================= beat 5: 17 levels versus 100,000 deep ================= */
  var g5 = group();
  var svg5 = Kit.svg(g5);
  var LV = [[[550, 300]], [[400, 390], [700, 390]], [[325, 480], [475, 480], [625, 480], [775, 480]],
    [[287, 570], [362, 570], [437, 570], [512, 570], [587, 570], [662, 570], [737, 570], [812, 570]]];
  var bNodes = [], bEdges = [];
  LV.forEach(function (row, li) {
    var lay = [];
    row.forEach(function (p, pi) {
      lay.push(Kit.node(g5, { x: p[0], y: p[1], d: li === 3 ? 38 : 46, label: '', fs: 20, color: '#6b7686' }));
      if (li > 0) { var par = LV[li - 1][Math.floor(pi / 2)]; bEdges.push(Kit.edge(svg5, par[0], par[1] + 22, p[0], p[1] - 20, '#4b5563', 3)); }
    });
    bNodes.push(lay);
  });
  var big17 = Kit.el(g5, 'big grn num', '0', { position: 'absolute', left: 200, top: 630, width: 700, textAlign: 'center', fontSize: 130 });
  var lab17 = Kit.el(g5, 'h3', '100,000 nodes: about 17 levels deep', { position: 'absolute', left: 200, top: 780, width: 700, textAlign: 'center', fontSize: 34 });
  var chainBox = Kit.el(g5, 'abs', '', { left: 980, top: 380, width: 940, height: 100, overflow: 'hidden' });
  chainBox.style.webkitMaskImage = 'linear-gradient(90deg,#000 62%,transparent 100%)'; chainBox.style.maskImage = 'linear-gradient(90deg,#000 62%,transparent 100%)';
  var svgC = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svgC.setAttribute('width', 940); svgC.setAttribute('height', 100); svgC.setAttribute('viewBox', '0 0 940 100'); chainBox.appendChild(svgC);
  var chainDots = [];
  for (var c = 0; c < 14; c++) {
    if (c > 0) Kit.sv(svgC, 'line', { x1: 40 + (c - 1) * 72 + 22, y1: 50, x2: 40 + c * 72 - 22, y2: 50, stroke: '#6b7686', 'stroke-width': 4 });
    chainDots.push(Kit.sv(svgC, 'circle', { cx: 40 + c * 72, cy: 50, r: 22, fill: '#1a212b', stroke: RED, 'stroke-width': 3 }));
  }
  var big100k = Kit.el(g5, 'big red num', '0', { position: 'absolute', left: 1000, top: 630, width: 780, textAlign: 'center', fontSize: 130 });
  var lab100k = Kit.el(g5, 'h3', 'same nodes in a line: 100,000 deep', { position: 'absolute', left: 1000, top: 780, width: 780, textAlign: 'center', fontSize: 34 });
  var bal = Kit.el(g5, 'eyebrow', 'balanced', { position: 'absolute', left: 200, top: 215, width: 700, textAlign: 'center', fontSize: 26 });
  var lin = Kit.el(g5, 'eyebrow', 'a straight line', { position: 'absolute', left: 1000, top: 305, width: 780, textAlign: 'center', fontSize: 26 });

  fadeIn(g5, at('A balanced tree') - 0.15);
  Kit.show(tl, bal, at('A balanced tree'), { y: 10 });
  bNodes.forEach(function (row, li) { tl.fromTo(row, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.5)', stagger: 0.05 }, at('A balanced tree') + 0.2 + li * 0.35); });
  bEdges.forEach(function (l, k) { Kit.draw(tl, l, at('A balanced tree') + 0.3 + Math.floor(Math.log2(k + 2)) * 0.3, 0.3); });
  Kit.show(tl, lab17, at('hundred thousand nodes') + 0.2, { y: 10 });
  Kit.counter(tl, big17, 0, 17, at('seventeen levels'), 0.9, { ease: 'power1.out' });
  Kit.show(tl, [lin], at('The same nodes') - 0.2, { y: 10 });
  tl.fromTo(chainBox, { opacity: 0 }, { opacity: 1, duration: 0.3 }, at('The same nodes'));
  tl.fromTo(chainDots, { attr: { r: 0 } }, { attr: { r: 22 }, duration: 0.3, ease: 'back.out(1.6)', stagger: 0.09 }, at('The same nodes') + 0.1);
  Kit.show(tl, lab100k, at('straight line') + 0.3, { y: 10 });
  Kit.counter(tl, big100k, 0, 100000, at('are a hundred') - 0.1, 1.25, { ease: 'power2.out' });
};
