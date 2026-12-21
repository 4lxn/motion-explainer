// Appended to the two public templates. Inspect the in-between frames, too.
document.addEventListener('DOMContentLoaded', () => {
  const C = Motion.player.C, out = document.getElementById('lint');
  const check = (ok, label) => { if (!ok) out.textContent += 'error test: ' + label + '\n'; };
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  const rest = k => Motion.stateAt(C, C.steps[k - 1].rest);
  const during = (k, fn) => {
    const { t0, rest } = C.steps[k - 1];
    for (let i = 0; i <= 96; i++) if (!fn(Motion.stateAt(C, t0 + (rest - t0) * i / 96))) return false;
    return true;
  };
  check(Motion.version === 2 && C.steps.length === 5, 'expected the five-step v2 template');
  check((C.H > C.W) === Motion.portrait, 'canvas orientation must match the viewport');
  if (C.by.driver) {
    const { driver, driven } = C.by;
    check(driver.teeth === 18 && driven.teeth === 36, 'same end gears in both runs');
    for (const [k, id, z, start] of [[2, 'first', 20, 0], [4, 'second', 32, 720]]) {
      const gear = C.by[id], pitch = gear.module / 2;
      const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      check(gear.teeth === z && near((gear.phase - driver.phase) * z, 180), id + ' has the correct tooth phase');
      check(during(k, s => s[id].op === 1 && s.driver.op === 1 && s.driven.op === 1 &&
        near(dist(s.driver, s[id]), (18 + z) * pitch) && near(dist(s.driven, s[id]), (36 + z) * pitch) &&
        near(s.driver.angle, 2 * s.driven.angle) && near(18 * (s.driver.angle - start), -z * s[id].angle)),
        id + ' maintains both pitch distances and speed ratios');
      check(near(rest(k).driver.angle, start + 720), id + ' completes two input turns');
    }
    check(during(3, s => !(s.first.op && s.second.op) && near(s.driver.angle, 720) && near(s.driven.angle, 360)),
      'idler exchange happens with stationary end gears');
  } else {
    const ids = C.els.filter(e => e.type === 'box').map(e => e.id);
    const separate = s => ids.every((id, i) => ids.slice(0, i).every(other => {
      const a = s[id], b = s[other];
      return Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
    }));
    check(ids.length === 25 && ids.every(id => rest(1)[id].op === 1), '25 original tiles');
    for (const k of [2, 3, 4, 5]) {
      check(during(k, s => ids.every(id => s[id].op === 1) && separate(s)), 'all tiles stay distinct in step ' + k);
    }
    const end = rest(5);
    check(['x', 'y'].every(axis => new Set(ids.map(id => end[id][axis])).size === 5), 'a five-by-five square');
  }
  out.textContent += 'lesson-tested ' + (Motion.portrait ? 'portrait' : 'landscape') + '\n';
});
