/* Evidence travels with the scene. Nothing here opens a file or requests a URL.
   This checks the author's declarations, not the truth of a proposition. */
const MotionEvidence = (() => {
  'use strict';
  const states = ['verificado', 'inferido', 'no verificado'];
  const english = ['verified', 'inferred', 'unverified'];
  const label = (state, es) => es ? states[state] || 'sin fuentes' : english[state] || 'no sources';
  const clean = v => typeof v === 'string' ? v.trim() : '';
  const tagged = o => o && typeof o === 'object' && ['datos', 'fuente', 'estado'].some(k => k in o);
  const list = x => Array.isArray(x) ? x : x == null ? [] : [x];

  function source(raw, fail) {
    const s = typeof raw === 'string' ? (/^https?:/i.test(raw.trim()) ? { url: raw } : { cita: raw }) : raw;
    if (!s || typeof s !== 'object' || ['url', 'archivo', 'cita'].filter(k => k in s).length !== 1) {
      fail('fuente needs one of url, archivo or cita');
      return;
    }
    if ('primaria' in s && typeof s.primaria !== 'boolean') fail('primaria must be true or false');
    for (const key of ['titulo', 'ubicacion']) {
      if (key in s && !clean(s[key])) fail('give nonempty text for ' + key + ' or omit it');
    }
    const ref = clean(s.url ?? s.archivo ?? s.cita);
    if (!ref || /[\u0000-\u001f\u007f]/.test(ref)) { fail('give a nonempty, single-line fuente'); return; }
    let id = ref, url = '';
    if ('url' in s) {
      try {
        if (!/^https?:\/\/[^\s\\]+$/i.test(ref)) throw Error();
        const u = new URL(ref);
        if (!u.hostname || u.username || u.password) throw Error();
        url = u.href;
        u.hash = '';
        // A tracking tag or section anchor does not make a second source.
        for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$)/i.test(k)) u.searchParams.delete(k);
        u.searchParams.sort();
        id = u.href;
      } catch (_) { fail('use an http(s) URL without credentials in fuente'); return; }
    } else if (/^(?:\/\/|[a-z][a-z0-9+.-]*:(?:\/\/|$)|(?:data|javascript|file|vbscript|mailto|https?):)/i.test(ref)) {
      fail('use an http(s) URL or a plain file name or citation in fuente');
      return;
    }
    return { id, url, ref, title: clean(s.titulo), where: clean(s.ubicacion), primary: s.primaria === true };
  }

  function prepare(spec, say) {
    const level = 'investigacion' in spec ? spec.investigacion : 0;
    const error = s => say('error', 0, s);
    if (!Number.isInteger(level) || level < 0 || level > 3) error('investigacion must be 0, 1, 2 or 3');
    if ('permitirNoVerificado' in spec && typeof spec.permitirNoVerificado !== 'boolean') error('permitirNoVerificado must be true or false');
    if ('detalle' in spec && !['breve', 'medio', 'profundo'].includes(spec.detalle)) error('detalle must be breve, medio or profundo');
    if (tagged(spec)) error('put datos or fuente and estado on the step or element they describe');
    const steps = spec.steps || [], elements = (spec.elements || []).filter(Boolean);
    const strict = 'investigacion' in spec || 'permitirNoVerificado' in spec || steps.some(tagged) || elements.some(tagged);
    function read(owner, step, label, fallback) {
      if (!tagged(owner)) return [];
      const err = msg => say('error', step, label + ' ' + msg);
      if ('datos' in owner && ('fuente' in owner || 'estado' in owner)) err('use datos or shorthand fuente + estado, not both');
      const claims = 'datos' in owner ? list(owner.datos) : [{ ...owner, texto: owner.texto || fallback }];
      if (!claims.length) err('datos is empty. Add a claim with texto, estado and fuente');
      return claims.map((c, i) => {
        const fail = msg => err('dato ' + (i + 1) + ' — ' + msg);
        const text = clean(c?.texto).replace(/\*\*([^*]+)\*\*|`([^`]+)`/g, (_, bold, code) => bold || code), reason = clean(c?.motivo);
        if (!text) fail('give the exact assertion in texto');
        const state = states.indexOf(c?.estado);
        if (state < 0) fail('estado must be verificado, inferido or no verificado');
        const refs = list(c?.fuente).map(f => source(f, fail)).filter(Boolean);
        if (state === 2) {
          if (spec.permitirNoVerificado !== true) fail('no verificado requires explicit permission. Remove the claim or set permitirNoVerificado: true with consent');
          if (!reason) fail('give motivo explaining what is missing');
        } else {
          if (!refs.length) fail('add fuente for the claim');
          if (state === 1 && !reason) fail('add motivo with the inference or calculation');
          if (level >= 2 && (new Set(refs.map(r => r.id)).size < 2 || !refs.some(r => r.primary))) {
            fail('level 2+ needs two distinct sources including one marked primaria: true');
          }
          if (level === 3 && refs.some(r => !r.where)) fail('level 3 needs ubicacion on each source');
        }
        return { text, state: state < 0 ? 2 : state, refs, reason, element: step ? '' : owner.id };
      });
    }
    const attached = new Map();
    for (const e of elements) if (tagged(e)) {
      attached.set(e.id, read(e, 0, 'element ' + e.id, e.text || e.label));
    }
    const spoken = steps.map((s, i) => {
      if (list(s.do).some(tagged)) say('error', i + 1, 'move evidence out of do. Tag the step or its visible element');
      const rows = read(s, i + 1, 'step', s.say || s.title);
      if (strict && !rows.length && (clean(s.say) || !attached.size)) {
        say('error', i + 1, 'add datos for this step, or fuente and estado covering its narration');
      }
      return rows;
    });
    return { level: strict ? level : null, attached, spoken };
  }

  function summary(rows, es) {
    const state = rows.reduce((worst, r) => Math.max(worst, r.state), -1);
    const count = new Set(rows.flatMap(r => r.refs.map(f => f.id))).size;
    return { state, label: label(state, es), count };
  }

  // Render on demand. Source text is never interpreted as markup or a local link.
  function panel(root, step, index, level, rows, es) {
    root.replaceChildren();
    const add = (p, tag, text, cls) => {
      const e = document.createElement(tag);
      e.textContent = text;
      if (cls) e.className = cls;
      p.appendChild(e);
      return e;
    };
    add(root, 'p', (es ? 'PASO ' : 'STEP ') + (index + 1) +
      (level == null ? '' : (es ? '  ·  INVESTIGACIÓN ' : '  ·  RESEARCH ') + level), 'ref-meta');
    add(root, 'h3', step.title);
    if (!rows.length) add(root, 'p', es ? 'Este paso no tiene fuentes visibles. Sus afirmaciones están sin verificar.' : 'No sources are visible for this step. Its claims are unverified.');
    for (const row of rows) {
      const box = add(root, 'article', '');
      box.dataset.state = row.state;
      add(box, 'strong', label(row.state, es), 'ref-state');
      add(box, 'p', row.text);
      if (row.reason) add(box, 'p', row.reason, 'ref-reason');
      if (!row.refs.length) add(box, 'small', es ? 'Sin fuente disponible' : 'No source available');
      for (const f of row.refs) {
        const item = add(box, 'div', '', 'ref-item');
        const label = f.title || f.ref;
        const name = add(item, f.url ? 'a' : 'span', label);
        if (f.url) Object.assign(name, { href: f.url, rel: 'noopener noreferrer', target: '_blank' });
        if (f.title) add(item, 'small', f.ref);
        if (f.where || f.primary) add(item, 'small', [f.primary && (es ? 'Primaria' : 'Primary'), f.where].filter(Boolean).join(' · '));
      }
    }
    add(root, 'small', es ? 'El estado lo declara el autor. Los enlaces solo se abren si los eliges.' : 'The author assigns these labels. Only links you select will open.');
    root.scrollTop = 0;
  }

  function table(C) {
    const cell = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/[\\|\x60*_[\]]/g, '\\$&').replace(/\s+/g, ' ').trim();
    const out = [C.es ? '| Paso | Afirmación | Estado | Fuente y ubicación | Motivo |' :
      '| Step | Claim | Status | Source and location | Reason |', '| --- | --- | --- | --- | --- |'];
    C.steps.forEach((step, k) => {
      const rows = step.claims.length ? step.claims : [{ text: step.say || step.title, refs: [] }];
      for (const r of rows) {
        const refs = r.refs.map(f => [f.title, f.ref, f.where, f.primary && (C.es ? '(primaria)' : '(primary)')].filter(Boolean).join(' · ')).join(' / ');
        out.push('| ' + [k + 1, r.text, label(r.state, C.es), refs || '—', r.reason || '—'].map(cell).join(' | ') + ' |');
      }
    });
    return out.join('\n');
  }
  return { prepare, summary, panel, table };
})();
