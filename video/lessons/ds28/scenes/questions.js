// Scene "questions": say what f returns, two jobs, three questions, and the two calls (f(n-1) closes in, f(n) never stops).
Scenes.questions = function (tl, ctx) {
  var el = ctx.el, t0 = ctx.t0;
  var CHECK = '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#3ddc97" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><circle cx="24" cy="24" r="21" stroke-width="3"/><path d="M14 25 21 32 34 17"/></svg>';
  var CROSS = '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="#ff6b81" stroke-width="6" stroke-linecap="round"><circle cx="24" cy="24" r="21" stroke-width="3"/><path d="M16 16 32 32M32 16 16 32"/></svg>';
  var LOOP = '<svg viewBox="0 0 64 64" width="64" height="64" fill="none" stroke="#ff6b81" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M50 22A22 22 0 1 0 54 36"/><path d="M52 8 50 22 36 20"/></svg>';

  /* ---- beat 1: do not start with code; say what it returns ---- */
  var stub = Kit.el(el, 'card code abs', '', { left: 560, top: 250, width: 800 });
  Kit.el(stub, 'bar', '<i></i><i></i><i></i><span style="margin-left:8px">not yet</span>');
  var stubPre = Kit.el(stub, '', '<span class="k">def</span> <span class="f">f</span>(n):<br><span class="c">    ...</span>', { padding: '22px 30px', font: '500 32px/1.55 var(--mono)', color: '#d8dee6' });
  var nope = Kit.el(el, 'badge', '<span class="red">no code yet</span>', { position: 'absolute', left: 1080, top: 440 });
  Kit.show(tl, [stub, nope], t0 + 0.6, { y: 24 });
  tl.to(stub, { opacity: 0.55, duration: 0.4 }, ctx.at('do not start with code'));
  Kit.hide(tl, [stub, nope], ctx.at('Say'), 0.4);

  var sentence = Kit.el(el, 'card pad abs', '', { left: 300, top: 300, width: 1320, padding: '44px 56px' });
  var lead = Kit.el(sentence, 'mute mono', '# one sentence', { fontSize: 30, marginBottom: '20px' });
  var txt = Kit.el(sentence, 'h2 mono', 'f(n) returns the sum of 1 to n, and 0 when n is 0.', { fontSize: 50, lineHeight: '66px' });
  var assume = Kit.el(el, 'badge', '<span class="grn">assume this is true for every smaller input</span>', { position: 'absolute', left: 440, top: 640 });
  var smalls = Kit.el(el, 'mono mute', 'f(n - 1)   f(n - 2)   f(n - 3)   ...', { position: 'absolute', left: 440, top: 750, fontSize: 36 });
  Kit.show(tl, sentence, ctx.at('Say,'), { y: 26 });
  Kit.typeText(tl, txt, ctx.at('what the function returns') - 0.4, 2.8);
  Kit.show(tl, assume, ctx.at('Then assume'), { y: 20 });
  Kit.show(tl, smalls, ctx.at('every smaller input') + 0.2, { y: 16 });
  // each smaller call lights up green, as the narrator says "true for every smaller input"
  tl.fromTo(smalls, { color: '#9fa5ac' }, { color: '#3ddc97', duration: 0.6 }, ctx.at('every smaller input') + 0.5);
  Kit.hide(tl, [sentence, assume, smalls], ctx.at('You only have') - 0.2, 0.45);

  /* ---- beat 2: two jobs ---- */
  var jobs = Kit.el(el, 'h2', 'Only two jobs', { position: 'absolute', left: 0, width: 1920, top: 200, textAlign: 'center' });
  var j1 = Kit.el(el, 'card pad abs', '<div class="eyebrow">job 1</div><div class="h3" style="margin:10px 0 12px">Base case</div><div class="body mute" style="font-size:34px">Answer the smallest case directly.</div><div class="mono acc" style="font-size:40px;margin-top:22px">n == 0  &rarr;  0</div>', { left: 200, top: 330, width: 740 });
  var j2 = Kit.el(el, 'card pad abs', '<div class="eyebrow">job 2</div><div class="h3" style="margin:10px 0 12px">Combine</div><div class="body mute" style="font-size:34px">Combine the smaller answers correctly.</div><div class="mono acc" style="font-size:40px;margin-top:22px">n + f(n - 1)</div>', { left: 980, top: 330, width: 740 });
  Kit.show(tl, jobs, ctx.at('You only have') - 0.1, { y: 20 });
  Kit.pop(tl, j1, ctx.at('answer the smallest case'), { from: 0.85 });
  Kit.pop(tl, j2, ctx.at('combine the smaller'), { from: 0.85 });
  Kit.hide(tl, [jobs, j1, j2], ctx.at('So before you type') - 0.1, 0.45);

  /* ---- beat 3: three questions ---- */
  var head = Kit.el(el, 'h2', 'Before you type, ask three questions', { position: 'absolute', left: 0, width: 1920, top: 190, textAlign: 'center' });
  Kit.show(tl, head, ctx.at('So before you type') + 0.1, { y: 20 });
  var Q = [
    { n: 1, q: 'What does the function return, including the edge case?', s: 'Say it in words, edge input too.', at: 'What does the function return' },
    { n: 2, q: 'What are the base cases?', s: 'Inputs you answer without calling yourself.', at: 'What are the base cases' },
    { n: 3, q: 'Does every call move strictly closer to a base case?', s: 'Smaller input each time, or it never ends.', at: 'And does every call' }
  ];
  var cards = Q.map(function (o, i) {
    var c = Kit.el(el, 'card abs', '', { left: 220, top: 300 + i * 190, width: 1480, height: 160 });
    Kit.el(c, 'step', String(o.n), { position: 'absolute', left: 34, top: 48 });
    Kit.el(c, 'h3', o.q, { position: 'absolute', left: 130, top: 26, width: 1320, fontSize: 40 });
    Kit.el(c, 'body mute', o.s, { position: 'absolute', left: 130, top: 90, fontSize: 32, width: 1320 });
    Kit.show(tl, c, ctx.at(o.at) - 0.15, { y: 30, d: 0.6 });
    return c;
  });
  // the cards leave as the code card arrives
  var t93 = ctx.at('A call to f of n minus one');
  tl.to([head].concat(cards), { opacity: 0, y: -24, duration: 0.4, ease: 'power2.in' }, t93 - 1.0);

  /* ---- beat 4: f(n-1) closes in, f(n) never stops ---- */
  var cc = Kit.codeCard(el, {
    x: 420, y: 300, w: 1080, title: 'which call is allowed?',
    lines: [
      '<span class="c"># moves toward the base case</span>',
      '<span class="k">return</span> n <span class="o">+</span> <span class="f">f</span>(n <span class="o">-</span> <span class="n">1</span>)',
      '',
      '<span class="c"># same input: never closer</span>',
      '<span class="k">return</span> n <span class="o">+</span> <span class="f">f</span>(n)'
    ]
  });
  var top = 56 + 22;
  var ok = Kit.el(cc.el, 'abs', CHECK, { right: 34, top: top + 1 * Kit.LINE_H - 2 });
  var bad = Kit.el(cc.el, 'abs', CROSS, { right: 34, top: top + 4 * Kit.LINE_H - 2 });
  var spin = Kit.el(cc.el, 'abs', LOOP, { right: 110, top: top + 4 * Kit.LINE_H - 6 });
  var okTag = Kit.el(el, 'badge grn', 'closer to 0 each time', { position: 'absolute', left: 520, top: 710 });
  var badTag = Kit.el(el, 'badge red', 'never stops', { position: 'absolute', left: 1030, top: 710 });
  var ring = Kit.el(cc.el, 'abs', '', { left: 12, right: 12, top: top + 3 * Kit.LINE_H - 2, height: Kit.LINE_H * 2 + 4, border: '3px solid #ff6b81', borderRadius: '10px', opacity: 0 });
  gsap.set([ok, bad, spin, okTag, badTag], { opacity: 0 });

  Kit.show(tl, cc.el, t93 - 0.55, { y: 30 });
  cc.lines.forEach(function (l, i) { if (i < 3) tl.fromTo(l, { opacity: 0 }, { opacity: 1, duration: 0.4 }, t93 - 0.3); });
  tl.fromTo([cc.lines[3], cc.lines[4]], { opacity: 0 }, { opacity: 1, duration: 0.4 }, ctx.at('A call to f of n never stops') - 0.2);
  // line 1 is lit and approved at "minus one does"
  cc.hl(tl, 1, ctx.at('minus one'), 2.3);
  Kit.pop(tl, ok, ctx.after('minus one'), { from: 0.4 });
  Kit.show(tl, okTag, ctx.after('minus one') + 0.3, { y: 12 });
  // line 4 is lit, crossed and keeps spinning at "never stops"
  cc.hl(tl, 4, ctx.at('never stops'), 2.4);
  Kit.pop(tl, bad, ctx.at('never stops'), { from: 0.4 });
  Kit.show(tl, badTag, ctx.at('never stops') + 0.2, { y: 12 });
  tl.fromTo(spin, { opacity: 0 }, { opacity: 1, duration: 0.3 }, ctx.at('never stops') + 0.1);
  tl.fromTo(spin, { rotation: 0 }, { rotation: -720, duration: 2.6, ease: 'none' }, ctx.at('never stops') + 0.1);
  tl.fromTo(ring, { opacity: 0 }, { opacity: 1, duration: 0.35, yoyo: true, repeat: 5, ease: 'sine.inOut' }, ctx.at('never stops'));
};
