// Template "chapter": one part of the course. Data (scenes.json): { name, sub, motif, chips: [{ n, label, ph }] }.
// Left: part number, name, one line, and a flat motif. Right: the lessons of the part, each popping in as the narrator names it.
// Top: a station strip showing where this part sits among all of them (ctx.course).
Scenes.chapter = function (tl, ctx) {
  var el = ctx.el, t0 = ctx.t0, at = ctx.at, d = ctx.data, course = ctx.course;
  var ACC = '#f77e35', GREEN = '#3ddc97', AMBER = '#f7b955', RED = '#ff6b81', BLUE = '#6366f1', CYAN = '#38bdf8', LINE = '#2d333c', PANEL = '#1a212b', GRID = '#4b5563';
  var n = parseInt(ctx.id.replace(/\D/g, ''), 10);
  var g = Kit.el(el, 'abs', '', { left: 0, top: 0, width: 1920, height: 1080 });

  /* ---- station strip: where we are in the course ---- */
  var SX = 800, SS = 100, SY = 100;
  var ssvg = Kit.svg(g);
  Kit.sv(ssvg, 'line', { x1: SX, y1: SY, x2: SX + (course.length - 1) * SS, y2: SY, stroke: LINE, 'stroke-width': 4 });
  course.forEach(function (c, i) {
    var cur = (i + 1) === n, past = (i + 1) < n;
    Kit.sv(ssvg, 'circle', { cx: SX + i * SS, cy: SY, r: cur ? 15 : 9, fill: cur ? ACC : (past ? '#6b7686' : PANEL), stroke: cur ? ACC : '#6b7686', 'stroke-width': 3 });
  });

  /* ---- left column ---- */
  var eyebrow = Kit.el(g, 'eyebrow', 'Part ' + n + ' of ' + course.length, { position: 'absolute', left: 110, top: 190, fontSize: 28, opacity: 0 });
  var name = Kit.el(g, 'h1', d.name, { position: 'absolute', left: 110, top: 236, width: 740, fontSize: 74, lineHeight: 1.06, opacity: 0 });
  var sub = Kit.el(g, 'body mute', d.sub, { position: 'absolute', left: 110, top: 410, width: 700, fontSize: 32, lineHeight: 1.3, opacity: 0 });
  var mcard = Kit.el(g, 'card abs', '', { left: 110, top: 540, width: 700, height: 320, opacity: 0, overflow: 'hidden' });

  var T = 'font-family="JetBrains Mono, monospace"';
  function docs(x, y, w, h, col) { return '<rect class="s" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="' + PANEL + '" stroke="' + col + '" stroke-width="3"/><path class="s" d="M' + (x + 14) + ' ' + (y + 22) + 'h' + (w - 28) + 'M' + (x + 14) + ' ' + (y + 40) + 'h' + (w - 44) + '" stroke="' + col + '" stroke-width="4" stroke-linecap="round" opacity=".7"/>'; }
  var MOTIF = {
    funnel: function () {
      var s = '';
      [60, 160, 260, 360, 460].forEach(function (x, i) { s += docs(x + 20, 14, 64, 78, i === 2 ? ACC : GRID); });
      s += '<path class="s" d="M70 112H630L420 214H280Z" fill="' + PANEL + '" stroke="' + GRID + '" stroke-width="4" stroke-linejoin="round"/>';
      s += '<g class="p">' + docs(285, 234, 130, 70, ACC) + '</g>';
      return s;
    },
    gauge: function () {
      var s = '<path class="s" d="M150 260A200 200 0 0 1 550 260" stroke="' + LINE + '" stroke-width="26" fill="none" stroke-linecap="round"/>';
      s += '<path class="s" d="M150 260A200 200 0 0 1 550 260" stroke="' + GREEN + '" stroke-width="26" fill="none" stroke-linecap="round" pathLength="100" stroke-dasharray="72 100"/>';
      s += '<line class="needle" x1="350" y1="260" x2="350" y2="96" stroke="#f5f8fb" stroke-width="8" stroke-linecap="round"/><circle class="s" cx="350" cy="260" r="16" fill="' + ACC + '"/>';
      s += '<text class="s" x="350" y="304" text-anchor="middle" ' + T + ' font-size="28" font-weight="700" fill="' + GREEN + '">score</text>';
      return s;
    },
    loop: function () {
      var cx = 350, cy = 170, r = 95, s = '';
      s += '<circle class="s" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + GRID + '" stroke-width="4" stroke-dasharray="10 12"/>';
      [['think', -90], ['act', 30], ['observe', 150]].forEach(function (p) {
        var a = p[1] * Math.PI / 180, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        s += '<circle class="s" cx="' + x + '" cy="' + y + '" r="64" fill="' + PANEL + '" stroke="' + ACC + '" stroke-width="4"/><text class="s" x="' + x + '" y="' + (y + 10) + '" text-anchor="middle" ' + T + ' font-size="28" font-weight="700" fill="#f5f8fb">' + p[0] + '</text>';
      });
      s += '<g class="orbit"><circle cx="' + cx + '" cy="' + (cy - r) + '" r="10" fill="' + GREEN + '"/></g>';
      return s;
    },
    shield: function () {
      var s = '<path class="s" d="M350 18 456 56V150C456 222 410 268 350 288 290 268 244 222 244 150V56Z" fill="' + PANEL + '" stroke="' + ACC + '" stroke-width="5" stroke-linejoin="round"/>';
      s += '<path class="s" d="M306 150l32 34 60-70" stroke="' + GREEN + '" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      [100, 180].forEach(function (y) { s += '<path class="s" d="M70 ' + y + 'H210M196 ' + (y - 12) + 'L212 ' + y + 'L196 ' + (y + 12) + '" stroke="' + RED + '" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'; });
      return s;
    },
    chat: function () {
      var s = '<path class="s" d="M60 36h300a14 14 0 0 1 14 14v70a14 14 0 0 1-14 14H120l-40 32v-32H60a14 14 0 0 1-14-14V50a14 14 0 0 1 14-14Z" fill="' + PANEL + '" stroke="' + BLUE + '" stroke-width="4"/>';
      s += '<path class="s" d="M80 66h200M80 94h140" stroke="' + BLUE + '" stroke-width="7" stroke-linecap="round" opacity=".8"/>';
      s += '<g class="p"><path class="s" d="M340 160h300a14 14 0 0 1 14 14v70a14 14 0 0 1-14 14h-20v32l-40-32H340a14 14 0 0 1-14-14v-70a14 14 0 0 1 14-14Z" fill="' + PANEL + '" stroke="' + ACC + '" stroke-width="4"/></g>';
      s += '<path class="s" d="M360 190h220M360 218h150" stroke="' + ACC + '" stroke-width="7" stroke-linecap="round" opacity=".8"/>';
      return s;
    },
    chip: function () {
      var s = '', i;
      for (i = 0; i < 5; i++) { var o = 270 + i * 40; s += '<path class="s" d="M' + o + ' 40V70M' + o + ' 230V260M120 ' + (60 + i * 40) + 'H250M450 ' + (60 + i * 40) + 'H540" stroke="' + GRID + '" stroke-width="6" stroke-linecap="round"/>'; }
      s += '<rect class="s" x="250" y="70" width="200" height="160" rx="18" fill="' + PANEL + '" stroke="' + ACC + '" stroke-width="5"/>';
      s += '<rect class="p" x="300" y="110" width="100" height="80" rx="10" fill="' + ACC + '" fill-opacity=".35" stroke="' + ACC + '" stroke-width="3"/>';
      s += '<text class="s" x="350" y="160" text-anchor="middle" ' + T + ' font-size="28" font-weight="700" fill="#f5f8fb">GPU</text>';
      return s;
    },
    layers: function () {
      var s = '', labels = ['attention', 'feed-forward'];
      labels.forEach(function (t, i) {
        var y = 40 + i * 110;
        s += '<rect class="s" x="190" y="' + y + '" width="320" height="82" rx="14" fill="' + PANEL + '" stroke="' + (i === 0 ? ACC : CYAN) + '" stroke-width="4"/><text class="s" x="350" y="' + (y + 50) + '" text-anchor="middle" ' + T + ' font-size="28" font-weight="700" fill="#f5f8fb">' + t + '</text>';
      });
      s += '<path class="s" d="M350 262V232M350 152V122" stroke="' + GRID + '" stroke-width="5" stroke-linecap="round"/>';
      s += '<path class="p" d="M550 262V160a30 30 0 0 0-30-30M550 122V70a30 30 0 0 0-30-30" stroke="' + GREEN + '" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 12"/>';
      s += '<text class="s" x="350" y="292" text-anchor="middle" ' + T + ' font-size="28" fill="#9fa5ac">tokens in, tokens out</text>';
      return s;
    },
    steps: function () {
      var s = '', root = [110, 150], kids = [[330, 60], [330, 150], [330, 240]], end = [560, 150];
      kids.forEach(function (k, i) { s += '<path class="s" d="M' + root[0] + ' ' + root[1] + 'L' + k[0] + ' ' + k[1] + '" stroke="' + GRID + '" stroke-width="4"/>'; });
      s += '<path class="s" d="M330 150L' + end[0] + ' ' + end[1] + '" stroke="' + ACC + '" stroke-width="5"/>';
      s += '<circle class="s" cx="' + root[0] + '" cy="' + root[1] + '" r="34" fill="' + PANEL + '" stroke="' + BLUE + '" stroke-width="4"/>';
      kids.forEach(function (k, i) { s += '<circle class="s" cx="' + k[0] + '" cy="' + k[1] + '" r="28" fill="' + PANEL + '" stroke="' + (i === 1 ? ACC : GRID) + '" stroke-width="4"/>'; });
      s += '<circle class="p" cx="' + end[0] + '" cy="' + end[1] + '" r="34" fill="' + GREEN + '" fill-opacity=".25" stroke="' + GREEN + '" stroke-width="4"/>';
      s += '<path class="s" d="M530 126C470 70 400 90 372 130" stroke="' + AMBER + '" stroke-width="4" fill="none" stroke-dasharray="3 10" stroke-linecap="round"/>';
      s += '<text class="s" x="460" y="64" text-anchor="middle" ' + T + ' font-size="28" fill="' + AMBER + '">reflect</text>';
      return s;
    }
  };
  var svgHtml = '<svg viewBox="0 0 700 320" width="700" height="320" style="position:absolute;left:0;top:0">' + (MOTIF[d.motif] || MOTIF.funnel)() + '</svg>';
  mcard.innerHTML = svgHtml;
  var ss = mcard.querySelectorAll('.s'), pp = mcard.querySelectorAll('.p'), needle = mcard.querySelector('.needle'), orbit = mcard.querySelector('.orbit');

  /* ---- right column: the lessons ---- */
  var N = d.chips.length, CH = N > 4 ? 94 : 104, GAPC = N > 4 ? 14 : 22, total = N * (CH + GAPC) - GAPC, top0 = 520 - total / 2;
  var chips = d.chips.map(function (c, i) {
    var e = Kit.el(g, 'card abs', '<span class="mono acc" style="font-size:34px;font-weight:700;width:70px;display:inline-block">' + c.n + '</span><span class="h3" style="font-size:38px">' + c.label + '</span>',
      { left: 900, top: top0 + i * (CH + GAPC), width: 920, height: CH, display: 'flex', alignItems: 'center', padding: '0 32px', opacity: 0 });
    return e;
  });

  /* ---- timeline ---- */
  tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.3 }, t0 + 0.2);
  Kit.show(tl, eyebrow, t0 + 0.4, { y: 12 });
  Kit.show(tl, name, t0 + 0.5, { y: 24, d: 0.65 });
  Kit.show(tl, sub, t0 + 0.9, { y: 14 });
  Kit.show(tl, mcard, t0 + 1.1, { y: 24 });
  if (ss.length) tl.fromTo(ss, { opacity: 0 }, { opacity: 1, duration: 0.4, stagger: 0.07 }, t0 + 1.5);
  if (pp.length) { tl.fromTo(pp, { opacity: 0 }, { opacity: 1, duration: 0.4 }, t0 + 2.6); tl.to(pp, { opacity: 0.45, duration: 0.9, yoyo: true, repeat: Math.max(1, Math.floor((ctx.dur - 4) / 0.9)), ease: 'sine.inOut' }, t0 + 3.0); }
  if (needle) { tl.fromTo(needle, { rotation: -85, svgOrigin: '350 260' }, { rotation: 38, svgOrigin: '350 260', duration: 3.2, ease: 'power2.out' }, t0 + 1.8); }
  if (orbit) { tl.fromTo(orbit, { rotation: 0, svgOrigin: '350 170' }, { rotation: 360 * Math.max(1, Math.round((ctx.dur - 3) / 4)), svgOrigin: '350 170', duration: ctx.dur - 3, ease: 'none' }, t0 + 2.5); }

  d.chips.forEach(function (c, i) {
    var t = at(c.ph) - 0.12;
    Kit.pop(tl, chips[i], t, { from: 0.85, d: 0.5 });
    tl.to(chips[i], { borderColor: ACC, boxShadow: '0 0 0 3px rgba(247,126,53,.35), 0 20px 50px rgba(0,0,0,.4)', duration: 0.3 }, t + 0.1);
    var next = d.chips[i + 1] ? at(d.chips[i + 1].ph) - 0.12 : ctx.end - 0.9;
    tl.to(chips[i], { borderColor: LINE, boxShadow: '0 20px 50px rgba(0,0,0,.4)', duration: 0.5 }, Math.max(t + 0.8, next));
  });
};

