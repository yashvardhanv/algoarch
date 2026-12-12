// Scene "hook": a confident wrong answer, then the pipeline behind it, and a red marker that jumps to every place it can break.
Scenes.hook = function (tl, ctx) {
  var el = ctx.el, t0 = ctx.t0, at = ctx.at;
  var RED = '#ff6b81', ACC = '#f77e35', LINE = '#2d333c', MUTE = '#9fa5ac';

  var g = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 });
  var svg = Kit.svg(g);

  /* the question and the confident, wrong answer */
  var q = Kit.el(g, 'card abs', '<div class="eyebrow" style="font-size:28px;color:#9fa5ac">user</div><div class="h3" style="margin-top:6px">What is our refund policy?</div>', { left: 150, top: 230, width: 660, height: 140, padding: '18px 30px', opacity: 0 });
  var a = Kit.el(g, 'card abs', '<div class="eyebrow" style="font-size:28px;color:#9fa5ac">assistant</div><div class="h3" style="margin-top:6px">Refunds are always allowed.</div>', { left: 1110, top: 230, width: 660, height: 140, padding: '18px 30px', opacity: 0 });
  var wrong = Kit.el(g, 'badge mono', '<span style="color:#ff6b81">✕ wrong</span>', { position: 'absolute', left: 1500, top: 190, fontSize: 34, borderColor: RED, opacity: 0 });

  /* the pipeline */
  var names = ['Documents', 'Chunks', 'Retrieval', 'Prompt', 'Model', 'Tools'];
  var subs = ['your files', 'the pieces', 'top results', 'the context', 'the answer', 'the actions'];
  var X0 = 150, BW = 230, GAP = 48, BY = 480, BH = 130;
  var boxes = names.map(function (n, i) {
    return Kit.el(g, 'card abs', '<div class="h3" style="font-size:38px">' + n + '</div><div class="mono mute" style="font-size:28px;margin-top:8px">' + subs[i] + '</div>',
      { left: X0 + i * (BW + GAP), top: BY, width: BW, height: BH, padding: '26px 0', textAlign: 'center', opacity: 0 });
  });
  var arrows = [];
  for (var i = 0; i < 5; i++) arrows.push(Kit.arrow(svg, X0 + i * (BW + GAP) + BW + 6, BY + BH / 2, X0 + (i + 1) * (BW + GAP) - 6, BY + BH / 2, '#6b7686', 4));
  var ring = Kit.el(g, 'abs', '', { left: X0 - 12, top: BY - 12, width: BW + 24, height: BH + 24, borderRadius: 28, border: '4px solid ' + RED, boxShadow: '0 0 30px rgba(255,107,129,.45)', opacity: 0 });
  function failLabel(idx, text) {
    return Kit.el(g, 'mono red', text, { position: 'absolute', left: X0 + idx * (BW + GAP) - 10, top: BY + BH + 38, width: BW + 20, textAlign: 'center', fontSize: 28, lineHeight: 1.2, opacity: 0 });
  }
  var fails = [
    { ph: 'never found', idx: 2, label: 'never found' },
    { ph: 'cut in the wrong place', idx: 1, label: 'cut in the wrong place' },
    { ph: 'prompt buried', idx: 3, label: 'buried' },
    { ph: 'made something up', idx: 4, label: 'made something up' },
    { ph: 'tool call', idx: 5, label: 'wrong call' },
    { ph: 'slipped an instruction', idx: 0, label: 'instruction slipped in' }
  ];

  tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.3 }, t0 + 0.2);
  Kit.show(tl, q, t0 + 0.4, { y: 20 });
  Kit.pop(tl, a, at('complete confidence') - 0.3, { from: 0.85, d: 0.5 });
  Kit.pop(tl, wrong, at('it is wrong'), { from: 0.7, d: 0.4 });
  // the pipeline arrives with the question "where did it go wrong"
  var tp = at('Where did it go wrong');
  tl.fromTo(boxes, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out', stagger: 0.12 }, tp);
  arrows.forEach(function (l, k) { Kit.draw(tl, l, tp + 0.35 + k * 0.12, 0.3); });

  fails.forEach(function (f, k) {
    var t = at(f.ph) - 0.15, x = X0 + f.idx * (BW + GAP) - 12;
    var lab = failLabel(f.idx, f.label);
    if (k === 0) tl.fromTo(ring, { opacity: 0, left: x }, { opacity: 1, left: x, duration: 0.3 }, t);
    else tl.to(ring, { left: x, duration: 0.35, ease: 'power2.inOut' }, t);
    tl.to(boxes[f.idx], { borderColor: RED, duration: 0.2 }, t + 0.15);
    Kit.show(tl, lab, t + 0.2, { y: 10, d: 0.4 });
    Kit.sfx(t + 0.1, 'tick', 0.6);
  });

  // the course is the map of all of it
  var tm = at('This course is a map');
  tl.to(ring, { opacity: 0, duration: 0.4 }, tm - 0.1);
  tl.to(boxes, { borderColor: ACC, duration: 0.35, stagger: 0.1 }, tm);
  tl.to(arrows, { attr: { stroke: ACC }, duration: 0.35, stagger: 0.1 }, tm);
};
