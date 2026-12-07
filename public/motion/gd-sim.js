/* Gradient descent on the ill-conditioned bowl from lesson ai28, section 5:
 *   f(x, y) = 0.5 x^2 + 12.5 y^2   (curvature 1 along x, 25 along y), start (1, 1), 100 steps.
 * The update rules are the lesson's: plain SGD, Momentum in the velocity form (v <- mu v + g; p <- p - lr v),
 * and Adam (Kingma and Ba, Algorithm 1, bias-corrected). The numbers match the lesson's printed output
 * (see test/motion-gd.test.js). Pure functions, no DOM. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GdSim = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CX = 1, CY = 25; // curvatures
  function loss(p) { return 0.5 * CX * p[0] * p[0] + 0.5 * CY * p[1] * p[1]; }
  function grad(p) { return [CX * p[0], CY * p[1]]; }

  function sgd(lr) {
    return { step: function (p, g) { return [p[0] - lr * g[0], p[1] - lr * g[1]]; } };
  }
  function momentum(lr, mu) {
    var v = null;
    return { step: function (p, g) {
      if (!v) v = [0, 0];
      v = [mu * v[0] + g[0], mu * v[1] + g[1]];
      return [p[0] - lr * v[0], p[1] - lr * v[1]];
    } };
  }
  function adam(lr, b1, b2, eps) {
    b1 = b1 === undefined ? 0.9 : b1; b2 = b2 === undefined ? 0.999 : b2; eps = eps === undefined ? 1e-8 : eps;
    var m = [0, 0], s = [0, 0], t = 0;
    return { step: function (p, g) {
      t += 1;
      var out = [0, 0];
      for (var i = 0; i < 2; i++) {
        m[i] = b1 * m[i] + (1 - b1) * g[i];
        s[i] = b2 * s[i] + (1 - b2) * g[i] * g[i];
        var mh = m[i] / (1 - Math.pow(b1, t)), sh = s[i] / (1 - Math.pow(b2, t));
        out[i] = p[i] - lr * mh / (Math.sqrt(sh) + eps);
      }
      return out;
    } };
  }

  // Returns the path [{x, y, loss}] with steps+1 points, the start included.
  function run(optimizer, steps, start) {
    var p = (start || [1, 1]).slice(), path = [{ x: p[0], y: p[1], loss: loss(p) }];
    for (var i = 0; i < steps; i++) { p = optimizer.step(p, grad(p)); path.push({ x: p[0], y: p[1], loss: loss(p) }); }
    return path;
  }

  // The three runs shown in the scene; the settings are the lesson's.
  var RUNS = [
    { id: 'sgd', label: 'SGD', detail: 'lr 0.07', make: function () { return sgd(0.07); } },
    { id: 'momentum', label: 'Momentum', detail: 'lr 0.1, mu 0.5', make: function () { return momentum(0.1, 0.5); } },
    { id: 'adam', label: 'Adam', detail: 'lr 0.1', make: function () { return adam(0.1); } }
  ];

  function simulate(steps) {
    steps = steps === undefined ? 100 : steps;
    return RUNS.map(function (r) { return { id: r.id, label: r.label, detail: r.detail, path: run(r.make(), steps) }; });
  }

  return { loss: loss, grad: grad, sgd: sgd, momentum: momentum, adam: adam, run: run, simulate: simulate, RUNS: RUNS, CX: CX, CY: CY };
});
