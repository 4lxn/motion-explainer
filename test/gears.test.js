// Appended to the teaching example, so changes to the actual timeline are exercised.
document.addEventListener('DOMContentLoaded', () => {
  const out = document.getElementById('lint'), p = Motion.player, C = p.C, s = C.steps;
  const near = (x, y) => Math.abs(x - y) < 1e-6;
  let pass = 0;
  const check = (label, result) => {
    if (result) pass++;
    else out.textContent += 'error test: ' + label + '\n';
  };
  const stage = c => new p.stage.constructor(document.createElementNS('http://www.w3.org/2000/svg', 'svg'), c, p.stage.th);
  const compile = (actions, elements = [], grafica = 'medio') =>
    Motion.compile({ elements, grafica, steps: [{ title: 'Test', do: actions }] });
  const error = c => c.issues.some(i => i.lvl === 'error');
  const zoom = { camera: { zoom: 4 }, dur: 2 };
  const lens = actions => Motion.stateAt(compile(actions), 1).$cam;
  const mid = lens([zoom]), cut = lens([zoom, { camera: 'canvas', dur: 1, at: 1 }]);
  check('geometric midpoint and fixed focus', near(mid.w, 800) && near(mid.x + mid.w / 2, 800) && near(mid.y + mid.h / 2, 450));
  check('no jump on interrupted zoom', Object.keys(mid).every(k => near(cut[k], mid[k])));
  check('explicit linear ease wins', near(lens([{ ...zoom, ease: 'linear' }]).w, 1000));
  check('bad zoom refused', error(compile([{ camera: { zoom: 0 } }])));
  const gear = { id: 'g', type: 'gear', teeth: 18, module: 8 };
  for (const bad of [{ teeth: 17 }, { teeth: 18.5 }, { teeth: 181 }, { module: 0 }, { phase: Infinity }, { direction: 2 }]) {
    check('invalid gear ' + JSON.stringify(bad), error(compile([], [{ ...gear, ...bad }])));
  }
  check('size and angular units guarded', error(compile([{ set: 'g', w: 42 }], [gear])) && error(compile([{ set: 'g', angle: '30' }], [gear])));
  const names = 'citation verified inference question notebook bookmark checklist formula ruler target flask prism truck wheel axle gauge wrench piston motor rotate battery magnet heat droplet'.split(' ');
  const icons = stage(compile([], names.map(name => ({ id: name, type: 'icon', name, on: true }))));
  icons.paint(0);
  check('24 native SVG paths', names.every(n => icons.nodes[n].g.querySelector('path')?.getTotalLength() > 0));
  const cascade = stagger => compile([{ show: ['u', 'v', 'w'], stagger }], ['u', 'v', 'w'].map(id => ({ type: 'box', id })), 'rico')
    .tweens.filter(t => t.p === 'op').map(t => t.t0);
  const natural = cascade(), fixed = cascade(.1);
  check('cascade keeps endpoints and respects explicit timing', natural[0] === 0 && natural[1] > .08 && near(natural[2], .16) &&
    fixed.every((n, i) => near(n, .1 * i)));
  const a = C.by.A, b = C.by.B;
  check('pitch circles and phase match', near(a.y, b.y) && near(b.x - a.x, (a.teeth + b.teeth) * a.module / 2) &&
    a.module === b.module && near(b.phase * b.teeth, 180));
  const sample = (c, i) => Motion.stateAt(c, c.total * i / 240);
  const match = (c, i) => {
    const { A, B, contador } = sample(c, i);
    return near(A.angle * a.teeth + B.angle * b.teeth, 0) &&
      (contador.op === 0 || near(contador.value, A.angle * a.teeth / 360));
  };
  const frames = Array.from({ length: 241 }, (_, i) => i);
  const counts = [];
  for (const [i, grafica] of ['básico', 'medio', 'rico', 'extra rico'].entries()) {
    const c = Motion.compile({ ...p.spec, grafica }), view = stage(c);
    check(grafica + ' preserves lesson, contact and count', c.graphics === i && !error(c) && near(c.total, C.total) &&
      MotionEvidence.table(c) === MotionEvidence.table(C) && frames.every(k => match(c, k)));
    view.paint(s[3].rest);
    counts.push(view.nodes.B.rotor.querySelectorAll('path,circle').length);
    const target = view.nodes.B.body.parentNode.getAttribute('clip-path');
    check(grafica + ' keeps the stroke within the teeth', target && view.nodes.B.rotor.querySelector('clipPath path').getAttribute('d') === view.nodes.B.body.getAttribute('d'));
    for (const [name, z] of [['A', 18], ['B', 54]]) {
      check(grafica + ' teeth ' + name, view.nodes[name].body.getAttribute('d').split('A').length - 1 === 2 * z);
    }
    const drift = stage(compile([], [{ id: 'd', type: 'particles', n: 12, on: true }], grafica));
    drift.paint(.6);
    check(grafica + ' particle budget, no frozen drift', drift.nodes.d.pts.length === [0, 0, 6, 12][i] && !!drift.restFrame === (i < 2));
  }
  check('each preset changes the drawing', counts.every((n, i) => !i || n > counts[i - 1]));
  const closeup = stage(C);
  closeup.paint(s[1].rest);
  check('close-up shows only the moving pair', Object.entries(closeup.nodes).every(([id, n]) => n.vis === ['A', 'B'].includes(id)));
  closeup.paint(s[2].rest);
  check('labels return with the wide shot', closeup.nodes.a.vis && closeup.nodes.b.vis && closeup.nodes.tercio.vis);
  const third = Motion.stateAt(C, s[2].rest), end = Motion.stateAt(C, s[3].rest);
  check('1 turn to a third, 3 turns to one', near(third.A.angle, 360) && near(third.B.angle, -120) &&
    near(end.A.angle, 1080) && near(end.B.angle, -360) && near(end.contador.value, 54));
  const blink = stage(compile([], [{ type: 'frame', id: 'term', kind: 'terminal', on: true }]));
  blink.paint(.6);
  check('terminal cursor never cached', !blink.restFrame);

  // Count actual calls, independent of hardware speed. Same SVG and 120 timestamps in both runs.
  const view = stage(C), shape = view.shape, start = s[0].rest + .5;
  let calls = 0;
  view.shape = function (...args) { calls++; return shape.apply(this, args); };
  const count = reuse => {
    view.restFrame = null; calls = 0;
    for (let i = 0; i < 120; i++) {
      if (!reuse) view.restFrame = null;
      view.paint(start + (s[0].t1 - start) * i / 120);
    }
    return calls;
  };
  const full = count(false), reused = count(true);
  out.textContent += 'static-hold 120 frames, shape calls ' + full + ' -> ' + reused + '\n';
  check('only one paint of an unchanged hold', full > 0 && full === 120 * reused);
  view.paint(start, { x: 20, y: 30, w: 1200, h: 640 });
  check('free camera cancels reuse', view.svg.getAttribute('viewBox') === '20 30 1200 640' && !view.restFrame);
  view.paint(start); view.setTheme(view.th);
  check('theme invalidates cache', !view.restFrame && view.paint(start).A.op === 1);
  check('rewind and forward seek repaint', view.paint(0).A.op === 0 && near(view.paint(s[3].rest).A.angle, 1080));
  out.textContent += 'test-pass ' + pass + '\n';
});
