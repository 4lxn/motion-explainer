// Visual proof. Give every tile a permanent ID so a viewer can follow it from
// its starting row into an L. A vertical lift followed by a slide keeps tiles apart.
const phone = Motion.portrait, pitch = phone ? 87 : 103, edge = pitch - 12;
const origin = phone ? [102, 576] : [650, 236];
const palette = ['#ffd167', '#ff8962', '#ed82be', '#b597ff', '#55dfce'];
const range = n => Array.from({ length: n }, (_, i) => i);
const pos = (x, y) => ({ x: origin[0] + x * pitch, y: origin[1] + y * pitch });
const rows = palette.map((tone, k) => range(2 * k + 1).map(i => ({
  id: 'r' + k + 'c' + i, type: 'box', tone, ...pos(i, k), w: edge, h: edge, radius: 12,
  label: String(i + 1), size: phone ? 32 : 31,
})));
const text = (id, value, x, y, size, tone = 'fg', align = 'start') =>
  ({ id, type: 'text', text: value, x, y, size, tone, align, weight: 720 });
const sum = range(9).map(i => text('term' + i, i % 2 ? '+' : String(i + 1),
  (phone ? 106 : 103) + (phone ? 86 : 55) * i, phone ? 340 : 555, i % 2 ? 34 : 52,
  i % 2 ? 'dim' : palette[i / 2], 'middle'));

function fold(k) {
  const tail = rows[k].slice(k + 1);
  const move = target => ({
    move: Object.fromEntries(tail.map((tile, i) => [tile.id, target(i)])), dur: .55,
  });
  return [move(i => pos(k + 1 + i, k - 1 - i)), move(i => pos(k, k - 1 - i))];
}
function heading(one, two, equation) {
  return [
    { hide: ['one', 'two', 'answer'], dur: .2 },
    { set: 'one', text: one, dur: 0 }, { set: 'two', text: two, dur: 0 },
    { set: 'answer', text: equation, dur: 0 },
    { show: ['one', 'two', 'answer'], stagger: .04, dur: .35 },
  ];
}
// The final square uses the same 25 elements. Only the spacing and scale change.
const expand = rows.flatMap((row, k) => row.map(({ id }, i) => ({
  set: id, x: (phone ? 450 : 1068) + (Math.min(i, k) - 2) * 125,
  y: (phone ? 822 : 448) + (k - Math.max(0, i - k) - 2) * 125,
  w: 112, h: 112, dur: 1.05, with: true,
})));
const model = { archivo: 'odd-squares.scene.js', titulo: 'Tile construction', primaria: true,
  ubicacion: 'rows creates 2k + 1 tiles for each zero-based row k. fold(k) lifts its last k tiles and slides them left.' };
const inferred = (texto, motivo) => ({ texto, motivo, estado: 'inferido', fuente: model });

Motion.scene({
  title: 'Why do the first five odd numbers add up to a square?', lang: 'en', eyebrow: 'Mathematics · Visual proof',
  subtitle: 'Rearrange the first five odd numbers without adding or removing a single tile.',
  detalle: 'medio', investigacion: 0, grafica: 'rico', permitirNoVerificado: false,
  size: phone ? [900, 1240] : [1600, 900], backdrop: 'none',
  elements: [
    ...rows.flat(), ...sum,
    { ...text('tag', 'VISUAL PROOF', phone ? 450 : 84, phone ? 58 : 126, phone ? 25 : 23, palette[4], phone ? 'middle' : 'start'), mono: true },
    text('one', 'Why a', phone ? 450 : 79, phone ? 136 : 268, phone ? 68 : 81, 'fg', phone ? 'middle' : 'start'),
    text('two', 'square?', phone ? 450 : 79, phone ? 228 : 380, phone ? 68 : 81, 'fg', phone ? 'middle' : 'start'),
    text('answer', 'Five odd rows', phone ? 450 : 82, phone ? 430 : 704, phone ? 41 : 43, palette[4], phone ? 'middle' : 'start'),
  ],
  steps: [
    { title: 'An odd pattern', say: 'Start with **1, 3, 5, 7 and 9** tiles. Each row has two more than the row above it. Can these five rows make a square?',
      datos: [{ texto: 'The five rows contain 1, 3, 5, 7 and 9 tiles.', estado: 'verificado', fuente: model }],
      do: [{ show: ['tag', 'one', 'two', 'answer'] },
        ...rows.flatMap((row, k) => [
          { show: row.map(e => e.id), stagger: .035, dur: .34, fx: 'fade' },
          { show: k ? ['term' + (2 * k - 1), 'term' + 2 * k] : 'term0', with: true },
        ])] },
    { title: 'Make a corner', say: 'Lift the last orange tile, then slide it left. The three orange tiles wrap around the first tile to make a **two-by-two square**.',
      datos: [inferred('The top two rows form a square of four tiles.', 'One starting tile plus two along the bottom and one on the right gives 1 + 3 = 4.')],
      do: [...heading('Make a', 'corner.', '1 + 3 = 2²'), ...fold(1)] },
    { title: 'Grow the square', say: 'The five pink tiles give us three across the bottom and two up the right side. That makes **three rows of three**.',
      datos: [inferred('The next corner increases the area from four to nine tiles.', 'The new corner adds 3 + 2 tiles, so 4 + 5 = 9.')],
      do: [...heading('Five more', 'fit here.', '4 + 5 = 3²'), ...fold(2)] },
    { title: 'Seven more, then nine', say: 'Repeat with the purple row, then the green one. Count both sides. **Five across and five down** means twenty-five tiles.',
      datos: [inferred('The first five positive odd numbers sum to 25.', '9 + (4 + 3) = 16, then 16 + (5 + 4) = 25. Every original tile appears exactly once.')],
      do: [...heading('Layer by', 'layer.', '9 + 7 = 4²'), ...fold(3), { wait: .6 },
        ...fold(4), { set: 'answer', text: '16 + 9 = 5²' }, ...expand] },
    { title: 'Why it always works', say: 'To grow any square from side n to side n plus one, add **n tiles on the right**, **n along the bottom** and one corner. That is always the next odd number.',
      datos: [inferred('For every positive integer n, the first n positive odd numbers sum to n².',
        'The first square has one tile. The border adds n + n + 1 distinct tiles. For n = 4 that is 4 + 4 + 1 = 9. In general, n² + 2n + 1 = (n + 1)².')],
      do: [...heading('The next', 'border.', '4 + 4 + 1 = 9'),
        { set: rows[4].map(e => e.id), alpha: .16, dur: .5 },
        { set: rows[4].slice(5).map(e => e.id), alpha: 1, dur: .62 },
        { set: rows[4].slice(0, 4).map(e => e.id), alpha: 1, dur: .62 },
        { set: 'r4c4', alpha: 1, dur: .62 }, { wait: .7 },
        ...heading('Five rows.', 'One square.', '5 × 5 = 25')] },
  ],
});
