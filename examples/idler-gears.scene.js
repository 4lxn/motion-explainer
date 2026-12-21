// Compare two single idlers. Pitch distances, tooth phase and rotation follow
// the same 18-tooth input and 36-tooth output in both trials.
const tall = Motion.portrait, m = tall ? 11 : 14;
const input = 18, small = 20, large = 32, output = 36;
const amber = '#ffaf58', violet = '#b294ff', mint = '#54e0c3';
const point = offset => tall ? { x: 281, y: 663 + offset * m } : { x: 674 + offset * m, y: 432 };
const left = z => -(input + z) / 2, right = z => (output + z) / 2;
const gear = (id, teeth, offset, tone, direction) => ({
  id, type: 'gear', ...point(offset), teeth, module: m, tone, direction, fx: 'fade',
  // A tooth faces the line of centers. The middle gear starts half a tooth out of phase.
  phase: (tall ? 90 : 0) + (direction < 0 ? 180 / teeth : 0),
});
const caption = (id, text, offset, tone, secondary = false) => ({
  id, type: 'text', text, tone, align: tall ? 'start' : 'middle',
  x: tall ? 540 : point(offset).x, y: tall ? point(offset).y + (secondary ? -35 : 24) : (secondary ? 743 : 809),
  size: secondary ? 26 : (tall ? 48 : 39), weight: secondary ? 600 : 720, mono: secondary,
});
const labels = (name, role, teeth, d, color) => [
  caption(name + 'Role', role, d, color, true), caption(name + 'Count', teeth + ' teeth', d, 'fg'),
];
// Move both the shaft and its two captions when fitting the larger gear.
const relocate = (name, d) => {
  const shift = tall ? { dy: d * m } : { dx: d * m };
  return Object.fromEntries([name, name + 'Role', name + 'Count'].map(id => [id, shift]));
};
const head = (top, bottom) => [
  { hide: ['line1', 'line2'], dur: .19 },
  { set: 'line1', text: tall ? top : top + ' ' + bottom, dur: 0 },
  { set: 'line2', text: tall ? bottom : '', dur: 0 },
  { show: ['line1', 'line2'], stagger: 0, dur: .3 },
];
function trial(id, teeth, previousTurns) {
  // Both shots run for the same duration, with the same input motion.
  const turn = (set, turns) => ({ set, angle: 360 * turns, dur: 4.6, ease: 'smooth', with: set !== 'driver' });
  return [turn('driver', previousTurns + 2), turn(id, -2 * input / teeth),
    turn('driven', (previousTurns + 2) * input / output)];
}

const scene = { archivo: 'idler-gears.scene.js', titulo: 'Two simulated runs', primaria: true,
  ubicacion: 'input, small, large and output give tooth counts. trial() rotates both end gears for 4.6 seconds.' };
const rev = { url: 'https://docs.revrobotics.com/duo-build/motion/gears/gears-advanced',
  titulo: 'REV Robotics · Advanced Gears', primaria: true, ubicacion: 'Gear Train, sections Gear Ratio and Idlers. Compare the two arrangements before Compound Gearing.' };
const lab = { url: 'https://mae3.eng.ucsd.edu/machine-design/gear-ratios',
  titulo: 'UC San Diego · Gear Ratios', primaria: true, ubicacion: 'Speed-ratio derivation from equal tooth travel at the mesh, and the no-skipping assumption.' };
const source = [scene, rev, lab];
const result = z => ({
  texto: 'With a ' + z + '-tooth idler, two clockwise input turns give one clockwise output turn.',
  estado: 'inferido', fuente: source,
  motivo: 'Each external mesh reverses rotation. In turns, 2 × (−18/' + z + ') × (−' + z + '/36) = 1.',
});

Motion.scene({
  title: 'Does a bigger middle gear slow the output?', lang: 'en', eyebrow: 'Mechanics · A controlled experiment',
  subtitle: 'Follow the two outer white dots. Then swap just the middle gear.',
  detalle: 'medio', investigacion: 3, grafica: 'extra rico', permitirNoVerificado: false,
  size: tall ? [900, 1340] : [1600, 900], backdrop: 'glow',
  elements: [
    gear('driver', input, left(small), amber, 1), gear('driven', output, right(small), mint, 1),
    gear('first', small, 0, violet, -1), gear('second', large, 0, violet, -1),
    ...labels('driver', 'INPUT', input, left(small), amber),
    ...labels('middle', 'IDLER', small, 0, violet),
    ...labels('driven', 'OUTPUT', output, right(small), mint),
    ...['line1', 'line2'].map((id, i) => ({
      id, type: 'text', text: '', x: tall ? 450 : 800, y: tall ? 91 + i * 81 : 84,
      size: tall ? 64 : 61, weight: 740, tone: 'fg', align: 'middle',
    })),
  ],
  steps: [
    { title: 'Follow the white dots',
      say: 'The orange input has **18 teeth**. The green output has **36**. What happens to the output speed if we swap the purple gear in between?',
      datos: [{ texto: 'The first model has 18, 20 and 36 teeth, in that order.', estado: 'verificado', fuente: source }],
      do: [
        ...head('Does the middle', 'gear matter?'),
        { show: ['driver', 'first', 'driven'], stagger: .14, dur: .5 },
        { show: ['driverRole', 'middleRole', 'drivenRole', 'driverCount', 'middleCount', 'drivenCount'], stagger: .065 },
      ] },
    { title: 'Run 1 · 20 teeth in the middle',
      say: 'Watch the white dots return to the top. Orange turns twice. Green turns **once**, in the same direction. The purple idler turns the other way.',
      datos: [result(small)], do: [...head('Two turns in.', 'One turn out.'), ...trial('first', small, 0)] },
    { title: 'Change one gear',
      say: 'Stop the gears. Fit a larger idler with **32 teeth** and move the outer shafts apart to make room. Keep the same input motion.',
      datos: [{ texto: 'The second model keeps both end gears and increases the middle count from 20 to 32.', estado: 'verificado', fuente: source }],
      do: [
        ...head('A bigger idler.', 'Slower output?'),
        { hide: ['first', 'middleCount'], dur: .4 },
        { move: { ...relocate('driver', left(large) - left(small)), ...relocate('driven', right(large) - right(small)) }, dur: .85 },
        { set: 'middleCount', text: large + ' teeth', dur: 0 },
        { show: ['second', 'middleCount'], stagger: .13, dur: .55, fx: 'fade' },
      ] },
    { title: 'Run 2 · 32 teeth in the middle',
      say: 'The larger idler turns more slowly. The green dot still reaches the top once while orange goes around **twice**.',
      datos: [result(large), { texto: 'The larger idler turns more slowly in this run.', estado: 'inferido', fuente: source,
        motivo: 'In equal time the idler makes 36/20 = 1.8 turns in run 1 and 36/32 = 1.125 turns in run 2.' }],
      do: [...trial('second', large, 2), ...head('Still two in.', 'Still one out.')] },
    { title: 'The middle count cancels',
      say: 'The first pair divides by 32. The second multiplies by 32. Those factors cancel. In this simple train, **the two end gears set the speed ratio**.',
      datos: [{ texto: 'The output turns at half the input speed with either single idler.', estado: 'inferido', fuente: source,
        motivo: 'For a single idler with N teeth, the two speed ratios multiply to (18/N) × (N/36) = 18/36 = ½. Each pair reverses direction.' }],
      do: [...head('18/32 × 32/36', '= ½ input speed'), { pulse: 'second', tone: violet }, { pulse: 'driver', tone: amber }, { pulse: 'driven', tone: mint, with: true }] },
  ],
});
