/* Behood Contratos · editor visual de campos sobre o PDF · Feito por Michel Brotherhood */
export const TYPES = {
  signature: { name: 'Assinatura', w: 0.3, h: 0.055 },
  initials: { name: 'Rubrica', w: 0.09, h: 0.04 },
  date: { name: 'Data', w: 0.18, h: 0.024 },
  name: { name: 'Nome', w: 0.3, h: 0.024 },
  text: { name: 'Texto', w: 0.3, h: 0.024 },
  note: { name: 'Observações', w: 0.45, h: 0.08 },
  witness: { name: 'Testemunha', w: 0.3, h: 0.055 },
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = () => Math.random().toString(36).slice(2, 10);

/** fields: array compartilhado (mutado aqui). onChange(fields) a cada alteração; onSelect(id|null). */
export function mountEditor({ pages, fields, onChange, onSelect, onHist = () => {} }) {
  let sel = null, tool = null;
  // histórico (desfazer/refazer): cada alteração guarda uma cópia da lista de campos
  const hist = [JSON.stringify(fields)]; let hp = 0;
  const record = () => { hist.length = hp + 1; hist.push(JSON.stringify(fields)); if (hist.length > 100) hist.shift(); hp = hist.length - 1; onHist({ undo: hp > 0, redo: false }); };
  const travel = (d) => { const t = hp + d; if (t < 0 || t >= hist.length) return; hp = t; fields.splice(0, fields.length, ...JSON.parse(hist[hp])); sel = null; paint(); onChange(fields); onSelect(null); onHist({ undo: hp > 0, redo: hp < hist.length - 1 }); };
  const byId = (id) => fields.find((f) => f.id === id);
  const change = () => { record(); onChange(fields); };
  const pick = (id) => { sel = id; paint(); onSelect(id); };
  const uniqueLabel = (base) => { let n = 1, l = base; while (fields.some((f) => f.label === l && (f.type === 'text' || f.type === 'note'))) l = `${base} ${++n}`; return l; };

  function paint() {
    for (const p of pages) {
      p.layer.replaceChildren();
      for (const f of fields.filter((x) => x.page === p.index)) {
        const d = document.createElement('div');
        d.className = `fld fld--${f.type}${f.id === sel ? ' on' : ''}${f.auto ? ' auto' : ''}`; d.dataset.id = f.id; d.tabIndex = 0;
        d.style.cssText = `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%;font-size:max(8px,min(${f.type === 'note' ? 1.5 : 2.2}cqw,${(f.h * p.aspect * 55).toFixed(2)}cqw))`;
        d.setAttribute('aria-label', `${TYPES[f.type].name}: ${f.label}`);
        const t = document.createElement('span'); t.className = 'fld__t'; t.textContent = f.type === 'text' || f.type === 'note' || f.type === 'signature' || f.type === 'witness' ? f.label : TYPES[f.type].name; d.append(t);
        if (f.id === sel) { const r = document.createElement('i'); r.className = 'fld__r'; r.dataset.h = '1'; d.append(r); }
        p.layer.append(d);
      }
    }
  }
  function begin(e, p) {
    const d = e.target.closest?.('.fld');
    if (!d) {
      if (tool) {
        const r = p.layer.getBoundingClientRect(); const wm = /^witness(\d)$/.exec(tool); const type = wm ? 'witness' : tool, T = TYPES[type];
        const f = { id: uid(), type, ...(wm ? { n: Number(wm[1]) } : {}), label: wm ? `Testemunha ${wm[1]}` : type === 'text' || type === 'note' ? uniqueLabel(T.name === 'Texto' ? 'Campo' : T.name) : T.name, page: p.index, w: T.w, h: T.h, req: true,
          x: clamp((e.clientX - r.left) / r.width - T.w / 2, 0, 1 - T.w), y: clamp((e.clientY - r.top) / r.height - T.h / 2, 0, 1 - T.h) };
        fields.push(f); tool = null; document.body.classList.remove('placing'); change(); pick(f.id); toolCb(null);
      } else if (sel) pick(null);
      return;
    }
    e.preventDefault(); const f = byId(d.dataset.id); if (!f) return;
    if (sel !== f.id) pick(f.id);
    const el = p.layer.querySelector(`[data-id="${f.id}"]`) || d; const r = p.layer.getBoundingClientRect(); const resize = !!e.target.dataset?.h;
    const sx = e.clientX, sy = e.clientY, o = { x: f.x, y: f.y, w: f.w, h: f.h }; el.setPointerCapture?.(e.pointerId);
    const move = (m) => {
      const dx = (m.clientX - sx) / r.width, dy = (m.clientY - sy) / r.height;
      if (resize) { f.w = clamp(o.w + dx, 0.03, 1 - f.x); f.h = clamp(o.h + dy, 0.014, 1 - f.y); }
      else { f.x = clamp(o.x + dx, 0, 1 - f.w); f.y = clamp(o.y + dy, 0, 1 - f.h); }
      el.style.left = f.x * 100 + '%'; el.style.top = f.y * 100 + '%'; el.style.width = f.w * 100 + '%'; el.style.height = f.h * 100 + '%';
    };
    const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); delete f.auto; change(); paint(); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }
  let toolCb = () => {};
  for (const p of pages) p.layer.addEventListener('pointerdown', (e) => begin(e, p));
  const key = (e) => {
    if ((e.ctrlKey || e.metaKey) && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) {
      const k = e.key.toLowerCase();
      if (k === 'z') { e.preventDefault(); travel(e.shiftKey ? 1 : -1); return; }
      if (k === 'y') { e.preventDefault(); travel(1); return; }
      if (k === 'd' && sel) { e.preventDefault(); api.duplicate(sel); return; }
    }
    if (!sel || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; const f = byId(sel); if (!f) return;
    const st = e.shiftKey ? 0.01 : 0.002; let hit = true;
    if (e.key === 'Delete' || e.key === 'Backspace') { api.remove(sel); }
    else if (e.key === 'ArrowLeft') f.x = clamp(f.x - st, 0, 1 - f.w); else if (e.key === 'ArrowRight') f.x = clamp(f.x + st, 0, 1 - f.w);
    else if (e.key === 'ArrowUp') f.y = clamp(f.y - st, 0, 1 - f.h); else if (e.key === 'ArrowDown') f.y = clamp(f.y + st, 0, 1 - f.h); else hit = false;
    if (hit) { e.preventDefault(); if (byId(sel)) { delete f.auto; change(); paint(); } }
  };
  document.addEventListener('keydown', key);
  paint();
  const api = {
    paint, select: pick, undo: () => travel(-1), redo: () => travel(1),
    duplicate(id) {
      const f = byId(id); if (!f) return; const c = { ...f, id: uid(), x: clamp(f.x + 0.02, 0, 1 - f.w), y: clamp(f.y + 0.03, 0, 1 - f.h) }; delete c.auto;
      if (c.type === 'text' || c.type === 'note') c.label = uniqueLabel(f.label.replace(/ \d+$/, '')); fields.push(c); change(); pick(c.id);
    },
    /** repete o campo (mesma posição) em todas as páginas que ainda não têm um igual, ex.: rubrica */
    repeatAll(id) {
      const f = byId(id); if (!f) return 0; let n = 0;
      for (const p of pages) { if (p.index === f.page || fields.some((o) => o.page === p.index && o.type === f.type && Math.abs(o.y - f.y) < 0.02)) continue; const c = { ...f, id: uid(), page: p.index }; delete c.auto; fields.push(c); n++; }
      if (n) change(); return n;
    }, get selected() { return sel; },
    setTool(t, cb) { tool = t; if (cb) toolCb = cb; document.body.classList.toggle('placing', !!t); },
    update(id, patch) { const f = byId(id); if (!f) return; Object.assign(f, patch); delete f.auto; change(); paint(); },
    remove(id) { const i = fields.findIndex((f) => f.id === id); if (i < 0) return; fields.splice(i, 1); sel = null; change(); paint(); onSelect(null); },
    reveal(id) { const f = byId(id); if (!f) return; const p = pages[f.page]; p?.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); pick(id); },
    destroy() { document.removeEventListener('keydown', key); },
  };
  return api;
}
