// Hook: the two numbers that open the video.
Scenes.hook = function (tl, ctx) {
  var el = ctx.el;
  var label = Kit.el(el, 'eyebrow', 'fib(25), counting every call', { position: 'absolute', left: 0, width: 1920, top: 200, textAlign: 'center', fontSize: 34 });
  var n1 = Kit.el(el, 'big red num', '0', { position: 'absolute', left: 0, width: 1920, top: 330, textAlign: 'center', fontSize: 210 });
  var cap1 = Kit.el(el, 'h3 mute', 'calls with plain recursion', { position: 'absolute', left: 0, width: 1920, top: 570, textAlign: 'center' });
  var n2 = Kit.el(el, 'big grn num', '49', { position: 'absolute', left: 0, width: 1920, top: 330, textAlign: 'center', fontSize: 210 });
  var cap2 = Kit.el(el, 'h3 mute', 'calls with one added line', { position: 'absolute', left: 0, width: 1920, top: 570, textAlign: 'center' });
  var codeNote = Kit.el(el, 'badge mono', '<span class="dot"></span> if n not in memo:', { position: 'absolute', left: 710, top: 700 });
  gsap.set([n2, cap2, codeNote], { opacity: 0 });

  Kit.show(tl, label, ctx.t0 + 0.4);
  Kit.show(tl, [n1, cap1], ctx.at('Here is a number'), { y: 30 });
  Kit.counter(tl, n1, 0, 242785, ctx.at('makes two hundred'), 3.4, { ease: 'power1.in' });
  // the big number gives way to the small one
  tl.to([n1, cap1], { opacity: 0, y: -30, duration: 0.5, ease: 'power2.in' }, ctx.at('Add a single line'));
  Kit.pop(tl, n2, ctx.at('forty-nine'), { from: 0.4, d: 0.6 });
  Kit.show(tl, [cap2, codeNote], ctx.at('forty-nine') + 0.2, { y: 20 });
  tl.to(n2, { scale: 1.06, duration: 0.5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, ctx.at('Same answer'));
};
