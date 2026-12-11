// Scene "queue": a question travels to the front of a queue, the answer comes back adding one at each person.
Scenes.queue = function (tl, ctx) {
  var el = ctx.el;
  var N = 6, X0 = 300, DX = 255, BASE = 640;           // person i stands at x = X0 + i * DX; i = 0 is "me", i = 5 is the front
  var colors = ['#f77e35', '#6366f1', '#38bdf8', '#3ddc97', '#f7b955', '#ff6b81'];
  var px = function (i) { return X0 + i * DX; };

  // ---- people: head + body + (for me) a label ----
  var people = [];
  for (var i = 0; i < N; i++) {
    var g = Kit.el(el, 'abs', '', { left: px(i) - 60, top: BASE - 190, width: 120, height: 190 });
    var head = Kit.el(g, 'abs', '', { left: 30, top: 0, width: 60, height: 60 });
    head.style.borderRadius = '50%'; head.style.background = colors[i];
    var body = Kit.el(g, 'abs', '', { left: 10, top: 70, width: 100, height: 120 });
    body.style.borderRadius = '50px 50px 18px 18px'; body.style.background = colors[i]; body.style.opacity = 0.9;
    // two little eyes so they feel alive
    Kit.el(head, 'abs', '', { left: 14, top: 22, width: 9, height: 9 }).style.cssText += ';border-radius:50%;background:#0b0f14';
    Kit.el(head, 'abs', '', { left: 37, top: 22, width: 9, height: 9 }).style.cssText += ';border-radius:50%;background:#0b0f14';
    people.push(g);
  }
  var meLabel = Kit.el(el, 'h3 acc', 'me', { position: 'absolute', left: px(0) - 60, top: BASE + 18, width: 120, textAlign: 'center' });
  var frontLabel = Kit.el(el, 'badge mono', 'base case', { position: 'absolute', left: px(5) - 85, top: BASE + 18, fontSize: 28 });
  gsap.set(people, { opacity: 0 });
  gsap.set([meLabel, frontLabel], { opacity: 0 });

  // people appear one by one, front of the queue last
  people.forEach(function (p, i) { Kit.show(tl, p, ctx.at('Imagine you are') + 0.15 + i * 0.28, { y: 30, d: 0.5 }); });
  Kit.show(tl, meLabel, ctx.at('Imagine you are') + 0.6, { y: 12 });
  // a little queue floor line
  var floor = Kit.el(el, 'abs', '', { left: 140, top: BASE + 2, width: 1640, height: 4 });
  floor.style.background = '#2d333c'; floor.style.borderRadius = '2px';
  Kit.show(tl, floor, ctx.t0 + 0.4, { y: 0 });

  // ---- "you cannot see the front": a dashed sight line from me that fades out before the front ----
  var svg = Kit.svg(el);
  var sight = Kit.sv(svg, 'line', { x1: px(0) + 40, y1: BASE - 160, x2: px(0) + 40, y2: BASE - 160, stroke: '#9fa5ac', 'stroke-width': 4, 'stroke-dasharray': '14 12', 'stroke-linecap': 'round' });
  var qmark = Kit.el(el, 'h2 mute', '?', { position: 'absolute', left: px(2) + 40, top: BASE - 210 });
  gsap.set(qmark, { opacity: 0 });
  var tSee = ctx.at('You cannot see');
  tl.to(sight, { attr: { x2: px(2) + 20 }, duration: 0.9, ease: 'power1.out' }, tSee);
  Kit.pop(tl, qmark, tSee + 0.8, { d: 0.4 });
  tl.to([sight, qmark], { opacity: 0, duration: 0.5 }, ctx.at('So you ask') - 0.15);

  // ---- speech bubbles ----
  function bubble(text, i, cls, w) {
    var b = Kit.el(el, 'bubble ' + (cls || ''), text, { left: px(i) - (w || 150), top: BASE - 340, width: (w || 150) * 2, textAlign: 'center' });
    b.style.fontSize = '30px'; b.style.padding = '12px 16px';
    var tip = Kit.el(b, 'abs', '', { left: (w || 150) - 12, top: 'auto', bottom: -10, width: 24, height: 24 });
    tip.style.background = 'inherit'; tip.style.transform = 'rotate(45deg)'; tip.style.borderRadius = '4px'; tip.style.zIndex = -1;
    gsap.set(b, { opacity: 0 });
    return b;
  }
  function bob(i, t) { tl.to(people[i], { y: -16, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' }, t); }

  // the question hops from person to person, one per person, in step with the narration
  var q = [];
  for (var k = 0; k < N - 1; k++) q.push(bubble('How many are ahead of you?', k, 'qb', 190));
  var hop = [ctx.at('So you ask'), ctx.at('the person ahead of you'), ctx.at('They cannot see') + 0.4, ctx.at('so they ask') + 0.2, ctx.at('And so on') + 0.2];
  hop.forEach(function (t, k) {
    Kit.pop(tl, q[k], t, { from: 0.7, d: 0.35 });
    bob(k, t);
    Kit.hide(tl, q[k], (hop[k + 1] || ctx.at('until someone')) - 0.05, 0.25);
  });
  // an arrow of dashes forward under the heads while the question travels
  var qArrow = Kit.arrow(svg, px(0) + 60, BASE - 215, px(5) - 60, BASE - 215, '#6366f1', 5);
  Kit.draw(tl, qArrow, ctx.at('So you ask'), ctx.at('until someone') - ctx.at('So you ask'));
  tl.to([qArrow, qArrow.__head], { opacity: 0, duration: 0.4 }, ctx.at('nobody is ahead'));

  // the front says zero
  var zero = bubble('Nobody is ahead of me. Zero.', 5, 'zb', 200);
  Kit.pop(tl, zero, ctx.at('nobody is ahead of me'), { from: 0.7, d: 0.4 });
  bob(5, ctx.at('nobody is ahead of me'));
  Kit.pop(tl, frontLabel, ctx.at('Zero'), { d: 0.4 });
  tl.to(zero, { opacity: 0, duration: 0.3 }, ctx.at('That answer travels back') - 0.1);

  // ---- the answer comes back: 0, 1, 2, 3, 4, 5 with "+1" at every hop ----
  var tBack = ctx.at('That answer travels back');
  var gap = (ctx.at('That is recursion') - 0.5 - tBack) / 5;
  var ans = [];
  for (var j = 4; j >= 0; j--) {
    var value = 5 - j;                                   // person 4 says 1, person 3 says 2, ... me (0) says 5
    var a = bubble(j === 0 ? '5 people ahead of me' : String(value), j, 'ab', j === 0 ? 190 : 70);
    a.style.background = j === 0 ? '#f77e35' : '#f5f8fb'; a.style.color = '#0b0f14';
    var plus = Kit.el(el, 'badge mono grn', '+1', { position: 'absolute', left: px(j) + 92, top: BASE - 400, fontSize: 28 });
    gsap.set(plus, { opacity: 0 });
    var tj = tBack + (4 - j) * gap + 0.05;
    Kit.pop(tl, a, tj, { from: 0.7, d: 0.35 });
    Kit.pop(tl, plus, tj + 0.1, { d: 0.3 });
    tl.to(plus, { opacity: 0, y: -20, duration: 0.4 }, tj + 0.7);
    bob(j, tj);
    if (j > 0) Kit.hide(tl, a, tj + gap - 0.05, 0.25);
    ans.push(a);
  }
  // a '0' bubble over the front person so the first answer is visible before the +1s start
  var z0 = bubble('0', 5, 'ab', 70); z0.style.background = '#f5f8fb'; z0.style.color = '#0b0f14';
  Kit.pop(tl, z0, tBack - 0.1, { from: 0.7, d: 0.3 });
  Kit.hide(tl, z0, tBack + gap - 0.05, 0.25);

  // ---- what this is: two ideas ----
  var tRec = ctx.at('That is recursion');
  var card = Kit.el(el, 'card pad abs', '', { left: 300, top: 745, width: 1320 });
  var c1 = Kit.el(card, 'body', '<span class="acc">A question</span> that asks a smaller version of itself', {});
  var c2 = Kit.el(card, 'body', '<span class="grn">One place</span> where it simply stops', { marginTop: 14 });
  gsap.set(card, { opacity: 0 });
  Kit.show(tl, card, tRec, { y: 24 });
  c1.style.opacity = 0; c2.style.opacity = 0;
  Kit.show(tl, c1, ctx.at('A question that asks'), { y: 16, d: 0.5 });
  Kit.show(tl, c2, ctx.at('one place where'), { y: 16, d: 0.5 });
};
