// Scene "recap": four reminders (2 x 2 cards with flat icons), the tree-or-line rule, and the hand-over to the next lesson.
Scenes.recap = function (tl, ctx) {
  var el = ctx.el, t0 = ctx.t0, at = ctx.at, after = ctx.after;
  var BLUE = '#6366f1', GREEN = '#3ddc97', AMBER = '#f7b955', ACC = '#f77e35', RED = '#ff6b81', LINE = '#2d333c', MUTE = '#9fa5ac';

  /* ---- flat icons (140 x 140 svg strings) ---- */
  var ICON = {
    bubble:
      '<svg viewBox="0 0 140 140" width="140" height="140" fill="none">' +
      '<path d="M18 22h104a10 10 0 0 1 10 10v56a10 10 0 0 1-10 10H70l-26 24v-24H18a10 10 0 0 1-10-10V32a10 10 0 0 1 10-10Z" fill="' + BLUE + '" fill-opacity="0.22" stroke="' + BLUE + '" stroke-width="4" stroke-linejoin="round"/>' +
      '<text x="70" y="72" text-anchor="middle" font-family="JetBrains Mono, monospace" font-weight="700" font-size="24" fill="#f5f8fb">f(x) = …</text></svg>',
    base:
      '<svg viewBox="0 0 140 140" width="140" height="140" fill="none">' +
      '<rect x="14" y="96" width="112" height="32" rx="6" fill="' + GREEN + '" fill-opacity="0.9"/>' +
      '<rect x="14" y="58" width="54" height="32" rx="6" fill="#3a424d"/><rect x="72" y="58" width="54" height="32" rx="6" fill="#3a424d"/>' +
      '<rect x="40" y="20" width="60" height="32" rx="6" fill="#4b5563"/>' +
      '<path d="M56 112l10 10 20-22" stroke="#0b0f14" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    tree:
      '<svg viewBox="0 0 140 140" width="140" height="140" fill="none">' +
      '<path d="M70 28 38 70M70 28l32 42M38 70 22 108M38 70l16 38M102 70 86 108M102 70l16 38" stroke="#4b5563" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="70" cy="28" r="14" fill="#1a212b" stroke="' + ACC + '" stroke-width="4"/>' +
      '<circle cx="38" cy="70" r="13" fill="#1a212b" stroke="' + AMBER + '" stroke-width="4"/><circle cx="102" cy="70" r="13" fill="#1a212b" stroke="' + AMBER + '" stroke-width="4"/>' +
      '<circle cx="22" cy="108" r="11" fill="#1a212b" stroke="#6b7686" stroke-width="3"/><circle cx="54" cy="108" r="11" fill="#1a212b" stroke="#6b7686" stroke-width="3"/>' +
      '<circle cx="86" cy="108" r="11" fill="#1a212b" stroke="#6b7686" stroke-width="3"/><circle cx="118" cy="108" r="11" fill="#1a212b" stroke="#6b7686" stroke-width="3"/>' +
      '<g transform="rotate(-8 112 30)"><rect x="92" y="10" width="40" height="34" rx="4" fill="#fcd34d"/><path d="M99 22h26M99 31h18" stroke="#3b2f05" stroke-width="4" stroke-linecap="round"/></g></svg>',
    depth:
      '<svg viewBox="0 0 140 140" width="140" height="140" fill="none">' +
      '<rect x="10" y="98" width="86" height="22" rx="8" fill="#4b5563"/><rect x="10" y="70" width="86" height="22" rx="8" fill="#4b5563"/>' +
      '<rect x="10" y="42" width="86" height="22" rx="8" fill="#4b5563"/><rect x="10" y="14" width="86" height="22" rx="8" fill="' + ACC + '"/>' +
      '<rect x="112" y="14" width="14" height="106" rx="7" fill="#1a212b" stroke="' + LINE + '" stroke-width="3"/>' +
      '<rect x="116" y="50" width="6" height="66" rx="3" fill="' + AMBER + '"/><path d="M104 30h30" stroke="' + RED + '" stroke-width="4" stroke-linecap="round"/></svg>'
  };

  /* ---- the 2 x 2 grid ---- */
  var grid = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 });
  var CARD_W = 810, CARD_H = 218;
  var cards = [], defs = [
    { x: 150, y: 168, n: 1, icon: 'bubble', t: 'Say what the function returns', s: 'one sentence, edge case included', ph: 'Say what the function returns' },
    { x: 960, y: 168, n: 2, icon: 'base', t: 'Make the base case solid', s: 'the smallest input, no call', ph: 'Make the base case solid' },
    { x: 150, y: 414, n: 3, icon: 'tree', t: 'Count the tree, cache the repeats', s: 'same input twice? note it once', ph: 'Count the tree' },
    { x: 960, y: 414, n: 4, icon: 'depth', t: 'Watch the depth', s: 'the longest chain of calls', ph: 'And watch the depth' }
  ];
  defs.forEach(function (d) {
    var c = Kit.el(grid, 'card abs', '', { left: d.x, top: d.y, width: CARD_W, height: CARD_H, opacity: 0 });
    var ic = Kit.el(c, 'abs', ICON[d.icon], { left: 28, top: 39, width: 140, height: 140 });
    // the title sits centred in a fixed box, so one-line and two-line titles both clear the subtitle
    Kit.el(c, 'h3', d.t, { position: 'absolute', left: 196, top: 30, width: 590, height: 104, display: 'flex', alignItems: 'center', fontSize: 40, lineHeight: 1.15 });
    Kit.el(c, 'body mute', d.s, { position: 'absolute', left: 196, top: 148, width: 590, fontSize: 30 });
    Kit.el(c, 'step', String(d.n), { position: 'absolute', left: -18, top: -18, width: 54, height: 54, fontSize: 30 });
    d.el = c; d.icon_el = ic; cards.push(d);
  });

  // each card pops as the narrator says it, glows orange while it is being said, then settles
  cards.forEach(function (d, i) {
    var t = at(d.ph);
    Kit.pop(tl, d.el, t - 0.05, { from: 0.8, d: 0.55 });
    tl.fromTo(d.icon_el, { scale: 0.7, rotation: -6 }, { scale: 1, rotation: 0, duration: 0.6, ease: 'back.out(2)' }, t + 0.05);
    tl.to(d.el, { borderColor: ACC, boxShadow: '0 0 0 3px rgba(247,126,53,.35), 0 20px 50px rgba(0,0,0,.4)', duration: 0.3 }, t + 0.1);
    var next = cards[i + 1] ? at(cards[i + 1].ph) : at('If the data is a tree');
    tl.to(d.el, { borderColor: LINE, boxShadow: '0 20px 50px rgba(0,0,0,.4)', duration: 0.5 }, next - 0.15);
  });

  /* ---- the rule bar: tree -> recursion, line -> loop ---- */
  var bar = Kit.el(el, 'abs', '', { left: 150, top: 690, width: 1620, height: 170, opacity: 0 });
  var left = Kit.el(bar, 'card abs', '', { left: 0, top: 0, width: 800, height: 170, borderColor: GREEN, background: 'rgba(61,220,151,.08)' });
  Kit.el(left, 'eyebrow', 'tree', { position: 'absolute', left: 30, top: 22, fontSize: 24, color: GREEN });
  Kit.el(left, 'h3', 'data is a tree, or the choices form a tree: <span class="grn">use recursion</span>', { position: 'absolute', left: 30, top: 62, width: 740, fontSize: 36, lineHeight: 1.2 });
  var right = Kit.el(bar, 'card abs', '', { left: 820, top: 0, width: 800, height: 170, borderColor: AMBER, background: 'rgba(247,185,85,.08)', opacity: 0 });
  Kit.el(right, 'eyebrow', 'line', { position: 'absolute', left: 30, top: 22, fontSize: 24, color: AMBER });
  Kit.el(right, 'h3', 'calls form a line: <span class="amb">use a loop</span>', { position: 'absolute', left: 30, top: 62, width: 740, fontSize: 36, lineHeight: 1.2 });
  tl.fromTo(bar, { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power3.out' }, at('If the data is a tree') - 0.1);
  tl.fromTo(right, { opacity: 0, x: 40 }, { opacity: 1, x: 0, duration: 0.55, ease: 'power3.out' }, at('If the calls form a line') - 0.1);

  /* ---- hand-over: the grid slides away, the next lesson card arrives ---- */
  var tNext = at('Next up: backtracking') - 0.1;
  tl.to([grid, bar], { opacity: 0, y: -40, duration: 0.5, ease: 'power2.in' }, tNext);
  var closing = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080, opacity: 0 });
  var eyebrow = Kit.el(closing, 'eyebrow', 'Next lesson', { position: 'absolute', left: 0, width: 1920, top: 330, textAlign: 'center', fontSize: 36 });
  var title = Kit.el(closing, 'h1', 'Backtracking', { position: 'absolute', left: 0, width: 1920, top: 400, textAlign: 'center', fontSize: 128 });
  var rule = Kit.el(closing, 'abs', '', { left: 810, top: 566, width: 300, height: 8, borderRadius: 4, background: ACC });
  var sub = Kit.el(closing, 'h3 mute', 'the same recursion tree, with pruning', { position: 'absolute', left: 0, width: 1920, top: 606, textAlign: 'center', fontSize: 42 });
  gsap.set(closing, { opacity: 1 });
  gsap.set([eyebrow, title, sub], { opacity: 0 });
  gsap.set(rule, { scaleX: 0, opacity: 0 });
  Kit.show(tl, eyebrow, tNext + 0.3, { y: 16 });
  Kit.show(tl, title, tNext + 0.4, { y: 30, d: 0.7 });
  tl.to(rule, { scaleX: 1, opacity: 1, duration: 0.6, ease: 'expo.out' }, tNext + 0.75);
  Kit.show(tl, sub, tNext + 0.85, { y: 16 });
  // gentle drift so the closing card is never static
  tl.to([title, sub], { y: -8, duration: 2.6, ease: 'sine.inOut' }, tNext + 0.9);
};
