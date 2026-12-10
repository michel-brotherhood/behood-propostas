/* Behood Contratos · Feito por Michel Brotherhood */
const fieldKey = (l) => l.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
const SLOT = /\{\{\s*([^{}\n]{1,60}?)\s*\}\}/g;
async function api(path, method = 'GET', body) {
  const r = await fetch(path, { method, headers: { 'x-requested-with': 'bh', ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin' });
  let j = {}; try { j = await r.json(); } catch { /* sem corpo */ }
  if (!r.ok) { const e = new Error(j.error || 'erro ' + r.status); e.status = r.status; throw e; }
  return j;
}
async function apiRaw(path, method, bytes, type = 'application/pdf') {
  const r = await fetch(path, { method, headers: { 'x-requested-with': 'bh', 'content-type': type }, body: bytes, credentials: 'same-origin' });
  let j = {}; try { j = await r.json(); } catch { /* sem corpo */ }
  if (!r.ok) { const e = new Error(j.error || 'erro ' + r.status); e.status = r.status; throw e; }
  return j;
}
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v); } for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(String(k))); return e; };
/** troca o conteúdo da página, ignorando null/false (replaceChildren escreveria "null") */
const show = (...n) => document.getElementById('app').replaceChildren(...n.flat().filter(Boolean));
function toast(msg) { const t = el('div', { class: 'toast', role: 'status' }, msg); document.body.append(t); setTimeout(() => t.remove(), 3200); }
/** monta o documento: "# " título, "## " subtítulo, demais linhas parágrafos; {{campo}} vira entrada (modo 'fill') ou marcação (modo 'preview') */
function renderPaper(text, mode, values = {}, onInput = () => {}) {
  const paper = el('article', { class: 'paper' }); const inputs = {};
  const inline = (line, parent) => {
    let last = 0; SLOT.lastIndex = 0; let m;
    while ((m = SLOT.exec(line))) {
      parent.append(line.slice(last, m.index)); last = m.index + m[0].length; const key = fieldKey(m[1]);
      if (mode === 'fill') {
        const i = el('input', { class: 'slot slot--empty', type: 'text', 'aria-label': m[1], placeholder: m[1], maxlength: 500, autocomplete: 'off', 'data-key': key });
        i.value = values[key] || ''; i.style.width = Math.max(10, (i.value || m[1]).length + 2) + 'ch';
        i.addEventListener('input', () => { (inputs[key] || []).forEach((o) => { if (o !== i) o.value = i.value; }); (inputs[key] || []).forEach((o) => { o.style.width = Math.max(10, (o.value || m[1]).length + 2) + 'ch'; o.classList.toggle('slot--empty', !o.value); }); onInput(key, i.value); });
        i.classList.toggle('slot--empty', !i.value); (inputs[key] = inputs[key] || []).push(i); parent.append(i);
      } else parent.append(el('span', { class: 'ph' }, values[key] || m[1]));
    }
    parent.append(line.slice(last));
  };
  for (const line of text.split('\n')) {
    if (line.startsWith('# ')) paper.append(el('h3', {}, line.slice(2)));
    else if (line.startsWith('## ')) paper.append(el('h4', {}, line.slice(3)));
    else if (!line.trim()) continue;
    else { const p = el('p'); inline(line, p); paper.append(p); }
  }
  return { paper, inputs };
}
