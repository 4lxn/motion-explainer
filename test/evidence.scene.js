// The quiet element changes the evidence badge only while it is on screen.
// Run on a phone-sized viewport with reduced motion to exercise both paths.
const doc = { url: 'https://example.org/reference#part', titulo: 'Paper | <i>proof</i>', primaria: true, ubicacion: '§1' };
const file = { archivo: 'demo.md', ubicacion: 'L8' };
const verified = { estado: 'verificado', fuente: [doc, file] };
Motion.scene({
  title: 'Evidencia', lang: 'es', detalle: 'breve', investigacion: 3, grafica: 'rico', permitirNoVerificado: true,
  elements: [
    { id: 'a', type: 'box', x: 350, y: 420, label: 'Hecho', on: true },
    { id: 'b', type: 'box', x: 880, y: 420, label: 'Conjetura', estado: 'no verificado', motivo: 'Falta la medición.' },
    { id: 'c', type: 'particles', x: 840, y: 400, n: 12, on: true },
  ],
  steps: [
    { title: 'Uno', say: 'Una **caja**.', ...verified },
    { title: 'Dos', say: 'Una posibilidad.', datos: [{ texto: 'Hay otra caja.', ...verified }], do: [{ show: 'b' }] },
    { title: 'Tres', say: 'Una queda.', ...verified, estado: 'inferido', motivo: '2 − 1 = 1', do: [{ hide: 'b', dur: 1 }] },
  ],
});

document.addEventListener('DOMContentLoaded', () => {
  if (!Motion.player) return; // motion sources and the sheet have no player
  const $ = id => document.getElementById(id), p = Motion.player, C = p.C, s = C.steps;
  const key = k => dispatchEvent(new KeyboardEvent('keydown', { key: k }));
  const at = t => { p.seek(t); p.render(); };
  let pass = 0;
  const check = (label, result) => {
    if (result) pass++;
    else $('lint').textContent += 'error test: ' + label + '\n';
  };
  const valid = scene => !Motion.compile(scene).issues.some(i => i.lvl === 'error');
  const scene = (step, opts = {}) => ({ steps: [{ title: 'Test', say: 'Una caja.', ...step }], ...opts });
  const v = (step, opts) => valid(scene(step, opts));
  const single = { estado: 'verificado', fuente: 'Capítulo 1' };
  const unchecked = { estado: 'no verificado', motivo: 'Falta la muestra.' };
  check('old scenes stay readable, without verified status', v({}) && Motion.compile(scene({})).evidence.level === null);
  check('claims are required for every narrated step', !v({}, { investigacion: 0 }) && !valid({ steps: [...scene(single).steps, ...scene({}).steps] }));
  check('an element cannot silently certify a narration', !v({}, { elements: [{ id: 'e', type: 'box', on: true, label: 'x', ...single }] }));
  check('no empty or ambiguous claims', !v({ datos: [] }) && !v({ datos: [single] }) && !v({ datos: [{ ...single, texto: 'X' }], ...single }));
  check('no fake statuses or source-free verified facts', !v({ estado: 'verified', fuente: 'D' }) && !v({ estado: 'verificado' }));
  check('level 0 allows local evidence', v(single, { investigacion: 0 }));
  check('level 1 accepts a URL', v({ ...single, fuente: doc.url }, { investigacion: 1 }));
  check('level 2 requires distinct sources and a primary', v(verified, { investigacion: 2 }) &&
    !v({ ...single, fuente: [doc, doc.url.split('#')[0]] }, { investigacion: 2 }) &&
    !v({ ...single, fuente: [file, doc.url] }, { investigacion: 2 }));
  check('campaign tracking does not make a source independent',
    !v({ ...single, fuente: [doc, 'https://example.org/reference?utm_source=ref#other'] }, { investigacion: 2 }));
  check('evidence on an action cannot disappear', !v({ ...single, do: [{ wait: 1, ...unchecked }] }));
  check('level 3 requires precise locations', v(verified, { investigacion: 3 }) &&
    !v({ ...single, fuente: [doc, { archivo: file.archivo }] }, { investigacion: 3 }));
  check('inferences need inputs and reasoning', !v({ ...single, estado: 'inferido' }) &&
    !v({ estado: 'inferido', motivo: 'sum' }) && v({ ...single, estado: 'inferido', motivo: 'sum' }));
  check('unverified requires boolean consent and a reason', !v(unchecked) &&
    !v(unchecked, { permitirNoVerificado: 'true' }) && !v({ estado: 'no verificado' }, { permitirNoVerificado: true }) &&
    v(unchecked, { permitirNoVerificado: true }));
  for (const fuente of ['   ', 'javaScript:alert(1)', 'data:text/plain,1', 'file:///test', '//invalid', { url: 'https:bad' },
    { url: 'https://name@example.org/' }, { url: 'https://example.org/', archivo: 'two' }, { cita: '' }, { ...doc, primaria: 'true' }, { titulo: 9, archivo: 'r' }, 7]) {
    check('reject invalid source ' + JSON.stringify(fuente), !v({ ...single, fuente }));
  }
  for (const opts of [{ investigacion: -1 }, { investigacion: 4 }, { investigacion: '2' }, { grafica: '5' }, { detalle: '3' }]) {
    check('reject ' + JSON.stringify(opts), !v(verified, opts));
  }
  check('mobile viewport pinned', Motion.portrait && $('app').clientWidth === 390 && $('bSources').getBoundingClientRect().right <= 390);
  check('reduced motion leaves no drift', matchMedia('(prefers-reduced-motion: reduce)').matches && !p.stage.nodes.c.pts.length);
  check('starts closed', $('sources').hidden && $('bSources').dataset.state === '0' && $('sourceCount').textContent === 'Fuentes · 2');
  $('bSources').focus(); p.play(); key('R');
  check('R opens and pauses', !p.playing && !$('sources').hidden && $('bSources').getAttribute('aria-expanded') === 'true');
  check('close button gets focus', document.activeElement === $('closeSources'));
  const link = $('sourceList').querySelector('a');
  check('only web links are active', $('sourceList').querySelectorAll('a').length === 1 &&
    link.href === doc.url && link.relList.contains('noreferrer') && link.relList.contains('noopener') &&
    $('sourceList').textContent.includes('demo.md'));
  check('text stays inert and emphasis is clean', !$('sourceList').querySelector('i') &&
    $('sourceList').textContent.includes(doc.titulo) && $('sourceList').textContent.includes('Una caja.'));
  check('citations fit on phone', $('sourceList').scrollWidth <= $('sourceList').clientWidth && $('sources').getBoundingClientRect().right <= 390);
  key('Escape');
  check('escape closes and restores focus', $('sources').hidden && document.activeElement === $('bSources'));
  $('bSources').click();
  at(s[1].t0);
  check('no warning before first visible frame', $('bSources').dataset.state === '0');
  at(s[1].rest);
  const visible = () => document.querySelector('[data-unverified="b"]').getAttribute('display') !== 'none';
  check('unverified stays visible', $('sourceStatus').textContent.includes('no verificado') &&
    $('sourceList').textContent.includes('Falta la medición.') && visible() && getComputedStyle($('bSources')).borderStyle === 'dashed');
  key('c');
  check('turning captions off keeps the warning', $('cap').hidden && $('bSources').offsetWidth > 0);
  key('t'); p.render();
  check('theme rebuild preserves warning', visible() && $('bSources').dataset.state === '2');
  at(s[2].t0 + .1);
  check('transition keeps warning and updates step', visible() && $('sourceList').textContent.includes('PASO 3') && $('bSources').dataset.state === '2');
  at(s[2].rest);
  check('inference after hide', !visible() && $('bSources').dataset.state === '1' && $('sourceList').textContent.includes('2 − 1 = 1'));
  at(s[0].rest);
  check('scrub back also restores evidence', $('bSources').dataset.state === '0' && !$('sourceList').textContent.includes('Falta la medición.'));
  const table = MotionEvidence.table(C);
  check('ledger includes transitions and escapes cell boundaries', table.split('\n').length === 7 &&
    table.includes('Paper \\| &lt;i&gt;proof&lt;/i&gt;') && table.includes('| 3 | Conjetura | no verificado |'));
  check('download offers the same offline ledger', $('saveSources')?.download === 'afirmaciones.md' &&
    decodeURIComponent($('saveSources').href.split(',').slice(1).join(',')) === table);
  $('sourceList').focus();
  $('sourceList').dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }));
  check('read references without skipping steps', !p.playing && p.t === s[0].rest);
  key('?');
  check('help and sources do not hide each other', $('sources').hidden && !$('help').hidden);
  key('r'); key('o');
  check('chapters are accessible from the panel', $('sources').hidden && !$('chap').hidden && $('help').hidden);
  $('lint').textContent += 'test-pass ' + pass + '\n';
});
