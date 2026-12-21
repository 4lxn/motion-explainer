// Change grafica to 'básico', 'medio' or 'rico', or use MOTION_GRAPHICS for one shot.
// The tooth counts describe THIS model. The sources give the rule, not those counts.
const vertical = Motion.portrait, chico = 18, grande = 54, modulo = vertical ? 11 : 12;
const ax = vertical ? 159 : 690, y = vertical ? 759 : 446;
const contacto = ax + chico * modulo / 2, bx = contacto + grande * modulo / 2;
const entrada = '#ffae54', salida = '#56dfce';
const medidas = {
  cita: 'Modelo de esta escena · engranajes rectos exteriores',
  ubicacion: 'Elementos A y B, parámetros teeth y module. Ambos usan el mismo módulo.',
  primaria: true,
};
const ucsd = {
  url: 'https://mae3.eng.ucsd.edu/machine-design/gear-ratios',
  titulo: 'UC San Diego · MAE 3, Gear Ratios',
  ubicacion: 'Deducción por dientes en contacto y ecuación final de velocidad, ω salida / ω entrada = n entrada / n salida.',
  primaria: true,
};
const lego = {
  url: 'https://education.lego.com/en-us/lessons/sm/gears/',
  titulo: 'LEGO Education · Simple Machines, Gears',
  ubicacion: 'Modelo A4, Contemplate. Prueba con dos ruedas de 8 y 40 dientes, conteo de vueltas y sentido de giro.',
  primaria: true,
};
const regla = { texto: 'Cuando una rueda avanza un diente, la otra avanza un diente en sentido contrario.',
  estado: 'verificado', fuente: [ucsd, lego] };
const caso = { texto: 'Aquí la entrada tiene 18 dientes y la salida 54. La rueda de salida tiene el triple de dientes.',
  estado: 'inferido', fuente: [medidas, ucsd, lego], motivo: 'El ejemplo fija los dos conteos. Su cociente es 54 ÷ 18 = 3.' };
const vuelta = { texto: 'Una vuelta de la pequeña mueve un tercio de vuelta a la grande.',
  estado: 'inferido', fuente: [medidas, ucsd, lego], motivo: 'Sin saltos entre dientes, 18 ÷ 54 = ⅓. Un tercio de 360° son 120°.' };
const resultado = { texto: 'La entrada da tres vueltas mientras la salida da una en sentido contrario.',
  estado: 'inferido', fuente: [medidas, ucsd, lego], motivo: 'En tres vueltas pasan 3 × 18 = 54 dientes. Son los 54 de una vuelta de la salida.' };

// The pitch circles meet at contacto. Both angles share one clock and one easing curve.
const girar = (vueltas, dur) => [
  { set: 'A', angle: 360 * vueltas, dur, ease: 'smooth' },
  { set: 'B', angle: -360 * vueltas * chico / grande, dur, ease: 'smooth', with: true },
];
const texto = (id, text, x, y, size, tone, weight = 600, align = 'start') =>
  ({ type: 'text', id, text, x, y, size, tone, weight, align });
// Portrait uses the same elements, tooth counts and timeline, with more space for the drawing.
const verticalText = {
  icon: [75, 65, 44], tema: [120, 65, 28], titulo: [52, 170, 74], titulo2: [405, 170, 74],
  motor: [56, 291, 30], rueda: [484, 291, 30], a: [54, 358, 54], b: [482, 358, 54],
  parcial: [ax, 936, 32], tercio: [bx, 1123, 34], totalA: [ax, 936, 36], totalB: [bx, 1123, 38],
  division: [55, 1226, 50], contador: [54, 170, 58],
};
function place(e) {
  // Clear labels before zooming past the canvas edges, including on tall phones.
  if (!['A', 'B'].includes(e.id)) e = { ...e, maxZoom: 1.04 };
  if (!vertical || !verticalText[e.id]) return e;
  const [x, y, size] = verticalText[e.id];
  return { ...e, x, y, size };
}
Motion.scene({
  title: '¿Cuántas vueltas da la rueda grande?', eyebrow: 'Mecánica · Engranajes',
  subtitle: 'Sigue los dos puntos blancos. Primero gira la rueda pequeña.',
  detalle: 'breve', investigacion: 3, grafica: 'extra rico', permitirNoVerificado: false,
  lang: 'es', size: vertical ? [900, 1320] : [1600, 900], theme: 'dark', backdrop: 'glow',
  elements: [
    { id: 'A', type: 'gear', teeth: chico, module: modulo, x: ax, y, direction: 1, tone: entrada },
    { id: 'B', type: 'gear', teeth: grande, module: modulo, x: bx, y, direction: -1, phase: 180 / grande, tone: salida },
    { id: 'icon', type: 'icon', name: 'rotate', x: 101, y: 111, size: 38, tone: salida },
    { ...texto('tema', 'ENGRANAJES', 137, 111, 22, salida, 600), mono: true },
    texto('titulo', '¿Cuántas', 78, 234, 78, 'fg', 800),
    texto('titulo2', 'vueltas?', 78, 335, 78, 'fg', 800),
    texto('a', '18 dientes', 81, 492, 49, entrada, 700),
    texto('b', '54 dientes', 81, 635, 49, salida, 700),
    texto('motor', 'ENTRADA', 83, 440, 20, 'dim', 600),
    texto('rueda', 'SALIDA', 83, 583, 20, 'dim', 600),
    texto('parcial', 'Una vuelta', 690, 615, 29, entrada, 650, 'middle'),
    texto('tercio', '⅓ de vuelta', 1122, 840, 32, salida, 650, 'middle'),
    texto('totalA', '3 vueltas', 690, 615, 29, entrada, 650, 'middle'),
    texto('totalB', '1 vuelta', 1122, 840, 32, salida, 650, 'middle'),
    texto('division', '54 ÷ 18 = 3', 82, 785, 39, 'fg', 650),
    { ...texto('contador', '', 78, 268, 48, 'fg', 700), value: 18, fmt: '{} de 54 dientes' },
  ].map(place),
  steps: [
    { title: 'Cuenta los dientes', say: 'La rueda pequeña tiene **18 dientes** y la grande tiene **54**. Si la pequeña da una vuelta, ¿la grande también?',
      datos: [caso], do: [
        { show: ['icon', 'tema', 'titulo', 'titulo2'] },
        { show: ['A', 'motor', 'a'] }, { show: ['B', 'rueda', 'b'] },
      ] },
    { title: 'Mira el punto de contacto', say: 'Fíjate donde se tocan. Por cada diente que avanza la pequeña, la grande avanza uno en sentido contrario.',
      datos: [regla], do: [
        { camera: { x: contacto - (vertical ? 6 : 0), y, zoom: vertical ? 2.04 : 2.35 }, dur: 1.1 }, ...girar(.25, 1.6),
      ] },
    { title: 'Una vuelta a la entrada', say: 'Al volver el punto blanco de la pequeña a su sitio, han pasado 18 dientes de la grande. Apenas **un tercio** de los 54.',
      datos: [vuelta], do: [
        { camera: 'canvas', dur: 1.15 }, ...girar(1, 2.2), { show: ['parcial', 'tercio'] },
      ] },
    { title: 'La relación es de 3 a 1', say: 'Dos vueltas más de la pequeña y el punto de la grande regresa arriba. **Tres vueltas de entrada por una de salida.**',
      datos: [resultado], do: [
        { hide: ['parcial', 'tercio', 'titulo', 'titulo2'], dur: .32 },
        { set: 'titulo', text: 'Tres por', dur: 0 }, { set: 'titulo2', text: 'una.', x: vertical ? 360 : 78, dur: 0 },
        { show: 'contador', dur: .2 }, ...girar(3, 4.8), { set: 'contador', value: 54, with: true, dur: 4.8, ease: 'smooth' },
        { hide: 'contador', dur: .2 }, { show: ['titulo', 'titulo2', 'totalA', 'totalB', 'division'] },
      ] },
  ],
});
