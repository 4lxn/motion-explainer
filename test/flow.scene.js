// Flow hand-off tests: a packet passes through a component instead of vanishing at it.
// test/run.sh builds this file; results land in the lint block.
Motion.scene({ title: 'Flow hand-off', elements: [
  { id: 'a', type: 'box', x: 300, y: 450, label: 'Browser' },
  { id: 'b', type: 'box', x: 800, y: 450, label: 'API' },
  { id: 'c', type: 'box', x: 1300, y: 450, label: 'Database' },
  { id: 'a1', type: 'arrow', from: 'a', to: 'b', label: 'HTTP' },
  { id: 'a2', type: 'arrow', from: 'b', to: 'c' },
  // Two identical labelled arrows drawn at the same moment; only the first carries a packet (step 4).
  { id: 'd', type: 'box', x: 500, y: 650, label: 'Client' },
  { id: 'e', type: 'box', x: 1000, y: 650, label: 'Server' },
  { id: 'a3', type: 'arrow', from: 'd', to: 'e', label: 'TCP' },
  { id: 'f', type: 'box', x: 500, y: 810, label: 'Client' },
  { id: 'g', type: 'box', x: 1000, y: 810, label: 'Server' },
  { id: 'a4', type: 'arrow', from: 'f', to: 'g', label: 'TCP' },
  // A short labelled arrow: the packet lands right next to the label (step 5).
  { id: 'h', type: 'box', x: 400, y: 120, w: 160, label: 'App' },
  { id: 'i', type: 'box', x: 640, y: 120, w: 160, label: 'Cache' },
  { id: 'a5', type: 'arrow', from: 'h', to: 'i', label: 'GET' },
  // A box whose label and icon hand over to insides when the camera zooms in (step 6).
  { id: 'z', type: 'box', x: 1250, y: 120, w: 220, label: 'Auth', icon: 'lock', labelMaxZoom: 1.5 },
], steps: [
  { title: 'chained', say: 'Two flows through b.', do: [{ show: ['a', 'b', 'c', 'a1', 'a2'] }, { flow: 'a1' }, { pulse: 'c', dur: .8 }, { flow: 'a2' }] },
  { title: 'one flow', say: 'One flow over both arrows.', do: [{ flow: ['a1', 'a2'], dur: 2.4 }] },
  { title: 'far apart', say: 'A long gap: no hand-off.', do: [{ flow: 'a1' }, { wait: 4 }, { flow: 'a2' }] },
  { title: 'drawn while flowing', say: 'A packet sets off while its arrow is still drawing.',
    do: [{ show: ['d', 'e', 'f', 'g'] }, { show: 'a3' }, { show: 'a4', with: true }, { flow: 'a3', with: true }] },
  { title: 'short arrow', say: 'The packet lands next to the label.', do: [{ show: ['h', 'i', 'a5'] }, { flow: 'a5', label: 'req' }] },
  { title: 'zoom in', say: 'Zoom into the auth box.', do: [{ show: 'z' }, { camera: 'z', pad: 10 }] },
] });
document.addEventListener('DOMContentLoaded', () => {
  const out = document.getElementById('lint'), p = Motion.player, C = p.C;
  let pass = 0;
  const ok = (name, cond, info) => {
    if (cond) pass++;
    else out.textContent += `error test: ${name}${info === undefined ? '' : ` (got ${JSON.stringify(info)})`}\n`;
  };
  // The packet's white core, and whether it sits inside box b.
  const core = t => {
    p.seek(t); p.render();
    return [...p.stage.gfx.querySelectorAll('circle')].filter(c => c.getAttribute('fill') === '#fff').map(c => ({ x: +c.getAttribute('cx'), y: +c.getAttribute('cy') }));
  };
  const inB = q => q.x > 700 && q.x < 900 && q.y > 405 && q.y < 495;
  const holds = C.fx.filter(f => f.k === 'hold'), flows = C.fx.filter(f => f.k === 'flow');
  ok('chained flows through the same box share one packet', holds.length === 1 && holds[0].node === 'b', holds.map(h => h.node));
  ok('flows far apart are not chained', !flows[3].prev && !flows[2].next, [!!flows[2].next, !!flows[3].prev]);
  const h = holds[0];
  const mid = core((h.t0 + h.t1) / 2);
  ok('mid hand-off the packet rests inside the box', mid.length === 1 && inB(mid[0]), mid);
  ok('the box shows a progress ring while it holds the packet', !!p.stage.gfx.querySelector('path[pathLength="1"]'));
  const gaps = [h.t0 - .01, h.t0 + .01, h.t1 - .01, h.t1 + .01].map(t => core(t).length);
  ok('the packet never vanishes at the hand-off', gaps.every(n => n === 1), gaps);
  const m = flows[2], inside = core(m.t0 + (m.t1 - m.t0) / 2);
  ok('a multi-arrow flow passes through the shared box', inside.length === 1 && inB(inside[0]), inside);
  const chip = () => +p.stage.nodes.a1.lg.getAttribute('opacity');
  core(m.t0 + .2 * (m.t1 - m.t0));
  ok('an arrow label fades while a packet passes over it', chip() < .3, chip());
  core(m.t0 + .02 * (m.t1 - m.t0));
  ok('the label is back once the packet has moved on', chip() > .9, chip());
  const land = flows[3];
  core(land.t1 + .2);
  ok('a landing leaves a ripple after the flow ends', p.stage.gfx.querySelectorAll('circle').length > 0);
  // Value: protects=a passing packet only fades an arrow's label chip, never shows one its arrow has not drawn yet;
  //   fails_when=clearLabel treats a hidden chip (opacity 0) as fully visible (`|| 1`) or skips the arrow's own fade-in;
  //   why_new=the checks above flow over arrows that finished drawing, so the chip starts at full opacity; seam=none
  const seen = id => {
    const n = p.stage.nodes[id];
    return n.g.getAttribute('display') === 'none' ? 0 : +(n.g.getAttribute('opacity') ?? 1) * +(n.lg.getAttribute('opacity') ?? 1);
  };
  const drawn = flows.find(f => f.edges[0] === 'a3');
  let worst = { by: 0 };
  for (let i = 0; i <= 60; i++) {
    const t = drawn.t0 + (drawn.t1 - drawn.t0) * i / 60;
    core(t);
    if (seen('a3') - seen('a4') > worst.by) worst = { by: +(seen('a3') - seen('a4')).toFixed(3), t: +t.toFixed(2), withPacket: seen('a3'), without: seen('a4') };
  }
  ok('a packet never reveals the label of an arrow that is still being drawn', worst.by < .02, worst);
  // Found by a rich-mode eval: at a step's rest the packet sits at the end of a short arrow; its label must show.
  // Value: protects=an arrow label is fully visible at a step's rest after a packet lands on a short arrow; fails_when=clearLabel ignores packet visibility again; why_new=existing checks only test mid-flight fades; seam=none
  core(C.steps[4].rest);
  ok('a short arrow label is fully visible once the packet has landed', +p.stage.nodes.a5.lg.getAttribute('opacity') >= .95, p.stage.nodes.a5.lg.getAttribute('opacity'));
  // Found by the same eval: zooming past labelMaxZoom faded the label but left a named icon on top of the insides.
  // Value: protects=labelMaxZoom fades a box's named icon together with its label; fails_when=n.iconp drops out of the fade list; why_new=no test zoomed into a box with an icon; seam=none
  core(C.steps[5].rest);
  const zn = p.stage.nodes.z;
  ok('zooming past labelMaxZoom fades the icon with the label', +(zn.iconp.getAttribute('opacity') ?? 1) < .1 && +(zn.lab.getAttribute('opacity') ?? 1) < .1, [zn.iconp.getAttribute('opacity'), zn.lab.getAttribute('opacity')]);
  out.textContent += `test-pass ${pass}\n`;
});
