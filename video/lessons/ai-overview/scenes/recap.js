// Scene "recap": the eight stations of the course, two suggested paths, the habit, and the hand-over to lesson one.
Scenes.recap = function (tl, ctx) {
  var el = ctx.el, t0 = ctx.t0, at = ctx.at, course = ctx.course;
  var ACC = '#f77e35', GREEN = '#3ddc97', AMBER = '#f7b955', CYAN = '#38bdf8', LINE = '#2d333c', PANEL = '#1a212b';
  var g = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 });
  var svg = Kit.svg(g);
  var N = course.length, X0 = 207.5, STEP = 215, Y = 400;

  var eyebrow = Kit.el(g, 'eyebrow', 'The course map', { position: 'absolute', left: 0, width: 1920, top: 210, textAlign: 'center', fontSize: 30, opacity: 0 });
  var track = Kit.edge(svg, X0, Y, X0 + (N - 1) * STEP, Y, '#3a424d', 6);
  var nodes = [], labels = [];
  course.forEach(function (c, i) {
    var nd = Kit.el(g, 'node mono', String(c.n), { left: X0 + i * STEP - 55, top: Y - 55, width: 110, height: 110, fontSize: 46, fontWeight: 800, borderWidth: 4, borderColor: '#6b7686', opacity: 0 });
    var lb = Kit.el(g, 'body', c.short, { position: 'absolute', left: X0 + i * STEP - 100, top: Y + 78, width: 200, textAlign: 'center', fontSize: 28, lineHeight: 1.2, fontWeight: 600, opacity: 0 });
    nodes.push(nd); labels.push(lb);
  });
  var tag1 = Kit.el(g, 'badge mono', '<span style="color:#f7b955">interview path</span>', { position: 'absolute', left: 150, top: 610, fontSize: 32, borderColor: AMBER, opacity: 0 });
  var tag2 = Kit.el(g, 'badge mono', '<span style="color:#38bdf8">deep path</span>', { position: 'absolute', left: 1320, top: 610, fontSize: 32, borderColor: CYAN, opacity: 0 });

  // the habit row
  var habit = ['Build it', 'Measure it', 'Know where it breaks'], hphs = ['build it', 'measure it', 'know where it breaks'];
  var hs = habit.map(function (h, i) {
    var w = [380, 440, 640][i], x = [230, 640, 1110][i];
    return Kit.el(g, 'card abs', '<span class="h3" style="font-size:44px">' + h + '</span>', { left: x, top: 720, width: w, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', borderColor: ACC, opacity: 0 });
  });

  tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.3 }, t0 + 0.2);
  Kit.show(tl, eyebrow, at('That is the map') + 0.1, { y: 12 });
  Kit.draw(tl, track, at('That is the map') + 0.3, 1.2);
  var te = at('Eight parts');
  tl.fromTo(nodes, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.7)', stagger: 0.16 }, te);
  tl.fromTo(labels, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.16 }, te + 0.1);
  for (var q = 0; q < N; q++) Kit.sfx(te + q * 0.16, 'tick', 0.45);

  // interview path: 1, 3, 5
  var ti = at('start with retrieval') - 0.1;
  [0, 2, 4].forEach(function (i, k) { tl.to(nodes[i], { borderColor: AMBER, backgroundColor: 'rgba(247,185,85,.18)', duration: 0.3 }, ti + 0.1 + k * 0.7); });
  Kit.show(tl, tag1, ti, { y: 10 });
  var td = at('under the hood part') - 0.2;
  tl.to([nodes[0], nodes[2], nodes[4]], { borderColor: '#6b7686', backgroundColor: PANEL, duration: 0.4 }, td - 0.2);
  tl.to(tag1, { opacity: 0, duration: 0.3 }, td - 0.2);
  tl.to(nodes[6], { borderColor: CYAN, backgroundColor: 'rgba(56,189,248,.18)', duration: 0.3 }, td + 0.4);
  Kit.show(tl, tag2, td + 0.3, { y: 10 });

  // the habit
  var th = at('the habit is the same');
  tl.to(tag2, { opacity: 0, duration: 0.3 }, th - 0.1);
  tl.to(nodes[6], { borderColor: '#6b7686', backgroundColor: PANEL, duration: 0.4 }, th - 0.1);
  hs.forEach(function (h, i) { Kit.pop(tl, h, at(hphs[i]) - 0.1, { from: 0.8, d: 0.5 }); });

  // hand-over to lesson one
  var tn = at('Next') - 0.1;
  tl.to([g], { opacity: 0, y: -40, duration: 0.5, ease: 'power2.in' }, tn);
  var closing = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 });
  var eb = Kit.el(closing, 'eyebrow', 'Next lesson', { position: 'absolute', left: 0, width: 1920, top: 330, textAlign: 'center', fontSize: 36 });
  var title = Kit.el(closing, 'h1', 'RAG, from scratch', { position: 'absolute', left: 0, width: 1920, top: 400, textAlign: 'center', fontSize: 120 });
  var rule = Kit.el(closing, 'abs', '', { left: 810, top: 566, width: 300, height: 8, borderRadius: 4, background: ACC });
  var sub = Kit.el(closing, 'h3 mute', 'a complete retrieval system, in one short file', { position: 'absolute', left: 0, width: 1920, top: 606, textAlign: 'center', fontSize: 42 });
  gsap.set([eb, title, sub], { opacity: 0 });
  gsap.set(rule, { scaleX: 0, opacity: 0 });
  Kit.show(tl, eb, tn + 0.3, { y: 16 });
  Kit.show(tl, title, tn + 0.4, { y: 30, d: 0.7 });
  tl.to(rule, { scaleX: 1, opacity: 1, duration: 0.6, ease: 'expo.out' }, tn + 0.75);
  Kit.show(tl, sub, tn + 0.85, { y: 16 });
  tl.to([title, sub], { y: -8, duration: 2.6, ease: 'sine.inOut' }, tn + 0.9);
};
