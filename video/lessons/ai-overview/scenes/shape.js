// Scene "shape": every lesson is the same four steps (say it, build it, measure it, see it break); frameworks come later.
Scenes.shape = function (tl, ctx) {
  var el = ctx.el, t0 = ctx.t0, at = ctx.at;
  var ACC = '#f77e35', GREEN = '#3ddc97', AMBER = '#f7b955', RED = '#ff6b81', BLUE = '#6366f1', LINE = '#2d333c';
  var g = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 });
  var svg = Kit.svg(g);
  var title = Kit.el(g, 'h2', 'Every lesson, the same four steps', { position: 'absolute', left: 0, width: 1920, top: 170, textAlign: 'center', fontSize: 58 });

  var ICON = {
    say: '<svg viewBox="0 0 120 120" width="120" height="120" fill="none"><path d="M14 22h92a8 8 0 0 1 8 8v44a8 8 0 0 1-8 8H58L36 102V82H14a8 8 0 0 1-8-8V30a8 8 0 0 1 8-8Z" fill="' + BLUE + '" fill-opacity=".22" stroke="' + BLUE + '" stroke-width="4" stroke-linejoin="round"/><path d="M28 44h64M28 60h40" stroke="#f5f8fb" stroke-width="5" stroke-linecap="round"/></svg>',
    build: '<svg viewBox="0 0 120 120" width="120" height="120" fill="none"><path d="M42 30 14 60l28 30M78 30l28 30-28 30" stroke="' + GREEN + '" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M68 22 52 98" stroke="#f5f8fb" stroke-width="6" stroke-linecap="round"/></svg>',
    measure: '<svg viewBox="0 0 120 120" width="120" height="120" fill="none"><rect x="14" y="62" width="22" height="46" rx="5" fill="' + AMBER + '" fill-opacity=".5"/><rect x="48" y="38" width="22" height="70" rx="5" fill="' + AMBER + '" fill-opacity=".75"/><rect x="82" y="14" width="22" height="94" rx="5" fill="' + AMBER + '"/></svg>',
    brk: '<svg viewBox="0 0 120 120" width="120" height="120" fill="none"><path d="M60 14 108 98H12Z" fill="' + RED + '" fill-opacity=".18" stroke="' + RED + '" stroke-width="5" stroke-linejoin="round"/><path d="M60 48v26" stroke="' + RED + '" stroke-width="8" stroke-linecap="round"/><circle cx="60" cy="86" r="5" fill="' + RED + '"/></svg>'
  };
  var defs = [
    { icon: 'say', t: 'Say it', s: 'the idea, in one sentence', ph: 'the idea' },
    { icon: 'build', t: 'Build it', s: 'by hand, in plain code', ph: 'build it by hand' },
    { icon: 'measure', t: 'Measure it', s: 'a number, not an opinion', ph: 'you measure it' },
    { icon: 'brk', t: 'See it break', s: 'where it fails, and why', ph: 'see where it breaks' }
  ];
  var CW = 390, CH = 380, CG = 50, CX0 = 105, CY = 270;
  var cards = defs.map(function (d, i) {
    var x = CX0 + i * (CW + CG);
    var c = Kit.el(g, 'card abs', '', { left: x, top: CY, width: CW, height: CH, opacity: 0 });
    Kit.el(c, 'abs', ICON[d.icon], { left: (CW - 120) / 2, top: 48, width: 120, height: 120 });
    Kit.el(c, 'h3', d.t, { position: 'absolute', left: 0, width: CW, top: 200, textAlign: 'center', fontSize: 50 });
    Kit.el(c, 'body mute', d.s, { position: 'absolute', left: 24, width: CW - 48, top: 270, textAlign: 'center', fontSize: 30, lineHeight: 1.3 });
    Kit.el(c, 'step', String(i + 1), { position: 'absolute', left: -18, top: -18, width: 54, height: 54, fontSize: 30 });
    d.el = c; return c;
  });
  var arrows = [];
  for (var i = 0; i < 3; i++) arrows.push(Kit.arrow(svg, CX0 + i * (CW + CG) + CW + 6, CY + CH / 2, CX0 + (i + 1) * (CW + CG) - 6, CY + CH / 2, '#6b7686', 4));

  var band = Kit.el(g, 'card abs', '<span class="h3 mute" style="font-size:38px">Then the frameworks, once you know what they do for you</span>',
    { left: 105, top: 700, width: 1710, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px dashed #4b5563', background: 'rgba(18,23,30,.6)', opacity: 0 });

  tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.3 }, t0 + 0.2);
  Kit.show(tl, title, t0 + 0.4, { y: 16 });
  defs.forEach(function (d, k) {
    var t = at(d.ph) - 0.1;
    Kit.pop(tl, d.el, t, { from: 0.82, d: 0.5 });
    if (arrows[k - 1]) Kit.draw(tl, arrows[k - 1], t - 0.1, 0.3);
    tl.to(d.el, { borderColor: ACC, boxShadow: '0 0 0 3px rgba(247,126,53,.35), 0 20px 50px rgba(0,0,0,.4)', duration: 0.3 }, t + 0.1);
    var next = defs[k + 1] ? at(defs[k + 1].ph) : at('Frameworks come later');
    tl.to(d.el, { borderColor: LINE, boxShadow: '0 20px 50px rgba(0,0,0,.4)', duration: 0.5 }, next - 0.2);
  });
  Kit.show(tl, band, at('Frameworks come later') - 0.1, { y: 24 });
};
