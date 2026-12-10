/* Behood Contratos · página de assinatura · Feito por Michel Brotherhood */
const app = document.getElementById('app'); const token = location.pathname.split('/')[2] || '';
let C, values = {};

async function load() {
  try { C = await api('/api/sign/' + token); } catch (e) { show(el('h1', {}, 'Contrato não encontrado'), el('p', { class: 'dim' }, 'Confira o link ou peça um novo a quem enviou.')); return; }
  if (C.done) { show(el('h1', {}, C.title), el('p', { class: 'ok' }, 'Este contrato já foi assinado. A cópia foi enviada por e-mail às partes.')); return; }
  values = { ...C.values };
  if (C.kind === 'pdf') await renderPdf(); else render();
}

/** bloco de assinatura (nome, documento, digitar/desenhar, aceite), igual nos dois tipos de contrato */
function signPanel(onUpdate, o = {}) {
  let mode = 'typed', drawn = false, down = false;
  const name = el('input', { class: 'field', value: o.name ?? C.clientName ?? '', maxlength: 120, autocomplete: o.title ? 'off' : 'name' }), doc = el('input', { class: 'field', maxlength: 40, placeholder: 'CPF ou CNPJ (opcional)' });
  const typed = el('div', { class: 'typed', 'aria-live': 'polite' }, name.value);
  const pad = el('canvas', { class: 'pad', width: 640, height: 220, 'aria-label': 'Desenhe a assinatura' }); const ctx = pad.getContext('2d');
  ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#0b2a6b';
  const pos = (e) => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
  pad.addEventListener('pointerdown', (e) => { down = true; pad.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + .1, y); ctx.stroke(); drawn = true; });
  pad.addEventListener('pointermove', (e) => { if (!down) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); });
  pad.addEventListener('pointerup', () => { down = false; onUpdate(); });
  const tabTyped = el('button', { class: 'btn on', type: 'button' }, 'Digitar'), tabDraw = el('button', { class: 'btn', type: 'button' }, 'Desenhar');
  const area = el('div', {}, typed);
  const setMode = (m) => { mode = m; tabTyped.classList.toggle('on', m === 'typed'); tabDraw.classList.toggle('on', m === 'drawn'); area.replaceChildren(m === 'typed' ? typed : el('div', {}, pad, el('button', { class: 'btn btn--sm', type: 'button', onclick: () => { ctx.clearRect(0, 0, pad.width, pad.height); drawn = false; onUpdate(); } }, 'Limpar'))); onUpdate(); };
  tabTyped.onclick = () => setMode('typed'); tabDraw.onclick = () => setMode('drawn');
  name.addEventListener('input', () => { typed.textContent = name.value; onUpdate(); });
  const consent = o.noConsent ? null : el('input', { type: 'checkbox', id: 'cs' });
  const node = el('div', { class: 'box sig', id: o.nodeId || 'sigpanel' }, o.title ? el('p', { class: 'brand' }, o.title) : null, el('label', { class: 'lbl' }, 'Nome completo', name), el('label', { class: 'lbl' }, 'Documento', doc), el('div', { class: 'tabs' }, tabTyped, tabDraw), area,
    consent ? el('label', { class: 'check', for: 'cs' }, consent, 'Li o contrato, preenchi os dados com informações verdadeiras e concordo em assiná-lo eletronicamente.') : null);
  return { node, name, doc, consent, get mode() { return mode; }, get drawn() { return drawn; }, image: () => (mode === 'drawn' && drawn ? pad.toDataURL('image/png') : '') };
}

/** valida e envia a assinatura; `vals` são os campos preenchidos */
async function submit(sp, vals, btn, msg, wps = []) {
  msg.textContent = '';
  if (sp.name.value.trim().length < 3) { msg.textContent = 'Informe seu nome completo.'; sp.name.focus(); return; }
  if (sp.mode === 'drawn' && !sp.drawn) { msg.textContent = 'Desenhe a assinatura ou escolha "Digitar".'; return; }
  for (const [i, w] of wps.entries()) {
    if (w.name.value.trim().length < 3) { msg.textContent = `Informe o nome da testemunha ${i + 1}.`; w.name.focus(); return; }
    if (w.mode === 'drawn' && !w.drawn) { msg.textContent = `A testemunha ${i + 1} precisa desenhar a assinatura ou escolher "Digitar".`; return; }
  }
  if (!sp.consent.checked) { msg.textContent = 'Confirme que leu e concorda com o contrato.'; return; }
  btn.disabled = true; btn.textContent = 'Assinando…';
  try {
    const r = await api(`/api/sign/${token}/sign`, 'POST', { version: C.version, name: sp.name.value, doc: sp.doc.value, values: vals, method: sp.mode, image: sp.mode === 'drawn' ? sp.image() : undefined, consent: true, witnesses: wps.map((w) => ({ name: w.name.value, doc: w.doc.value, method: w.mode, image: w.mode === 'drawn' ? w.image() : undefined })) });
    show(el('h1', {}, 'Contrato assinado'), el('div', { class: 'box' }, el('p', { class: 'ok' }, 'Assinatura registrada com sucesso.'), el('p', {}, r.delivered ? 'Enviamos uma cópia em PDF para o seu e-mail. Guarde-a: é o seu comprovante.' : 'Estamos finalizando o envio da sua cópia em PDF por e-mail. Se não chegar em algumas horas, fale com quem enviou o contrato.'), el('p', { class: 'dim', style: 'overflow-wrap:anywhere' }, 'Impressão digital: ' + r.hash)));
  } catch (e) { msg.textContent = e.message; btn.disabled = false; btn.textContent = 'Assinar contrato'; if (e.status === 409) setTimeout(load, 1800); }
}
/** pedido de alteração (comum aos dois tipos) */
function changeBox(getName) {
  const chg = el('textarea', { class: 'field', style: 'min-height:90px', maxlength: 2000, placeholder: 'Descreva o que gostaria de mudar' }); const chgMsg = el('p', { class: 'dim', role: 'status' });
  const chgBtn = el('button', { class: 'btn', type: 'button' }, 'Pedir alteração');
  chgBtn.onclick = async () => { chgMsg.textContent = ''; try { await api(`/api/sign/${token}/change`, 'POST', { message: chg.value, name: getName() }); chg.value = ''; C.status = 'changes'; C.kind === 'pdf' ? renderPdf() : render(); } catch (e) { chgMsg.textContent = e.message; } };
  return [el('h2', {}, 'Precisa de uma alteração?'), el('div', { class: 'box' }, chg, el('div', { class: 'bar' }, chgBtn), chgMsg)];
}
const head = (waiting) => [C.preview ? el('p', { class: 'box err' }, 'Visualização do administrador: a assinatura está desativada nesta tela.') : null, el('p', { class: 'brand' }, 'Behood · ', el('b', {}, 'Contratos'), ' · ', C.number), el('h1', {}, C.title),
  waiting ? el('p', { class: 'box' }, 'Seu pedido de alteração foi enviado. Assim que o contrato for revisado, esta página será atualizada com a nova versão (atualize para ver).') : null];
const foot = () => el('footer', { class: 'f' }, 'Behood Contratos · Feito por Michel Brotherhood');

/* ---------- contrato em texto ---------- */
function render() {
  const { paper, inputs } = renderPaper(C.body, 'fill', values, (k, v) => { values[k] = v; });
  const waiting = C.status === 'changes' || !!C.preview; const sp = signPanel(() => {}); const msg = el('p', { class: 'err', role: 'alert' });
  const btn = el('button', { class: 'btn btn--go', type: 'button', disabled: waiting }, 'Assinar contrato');
  btn.onclick = () => {
    const empty = Object.values(inputs).flat().find((i) => !i.value.trim()); if (empty) { empty.scrollIntoView({ block: 'center' }); empty.focus(); msg.textContent = 'Preencha todos os campos destacados.'; return; }
    submit(sp, values, btn, msg);
  };
  show(...head(waiting), el('p', { class: 'dim' }, 'Leia, preencha os campos destacados e assine ao final.'), paper, el('h2', {}, 'Assinatura'), el('div', {}, sp.node, msg, btn), ...changeBox(() => sp.name.value), foot());
}

/* ---------- contrato em PDF: campos sobre o documento ---------- */
async function renderPdf() {
  const waiting = C.status === 'changes' || !!C.preview; const opts = C.layout.opts || { signOnly: false, witnesses: 0 }; const fields = C.layout.fields.filter((f) => !opts.signOnly || (f.type !== 'text' && f.type !== 'note'));
  const host = el('div', { class: 'pages' }); const count = el('span', { class: 'cnt', role: 'status' }); const msg = el('p', { class: 'err', role: 'alert' });
  const btn = el('button', { class: 'btn btn--go', type: 'button', disabled: waiting }, 'Assinar contrato');
  const today = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const initials = (n) => { const p = n.trim().split(/\s+/).filter((w) => !/^(d[aeo]s?|e)$/i.test(w)); return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
  const live = []; const inputs = {};
  const sp = signPanel(() => refresh());
  const wps = Array.from({ length: opts.witnesses }, (_, i) => signPanel(() => refresh(), { title: `Testemunha ${i + 1}`, name: '', noConsent: true, nodeId: 'wit' + (i + 1) }));
  const need = () => {
    const out = []; const seen = new Set();
    for (const f of fields) if ((f.type === 'text' || f.type === 'note') && f.req && !seen.has(f.key) && !(values[f.key] || '').trim()) { seen.add(f.key); out.push(f.key); }
    return out;
  };
  const ready = (p) => p.name.value.trim().length >= 3 && (p.mode === 'typed' || p.drawn);
  const sigReady = () => ready(sp);
  function refresh() {
    const n = need().length + (sigReady() ? 0 : 1) + wps.filter((w) => !ready(w)).length;
    count.textContent = n ? `Faltam ${n} item(ns)` : 'Tudo pronto: revise e assine';
    count.classList.toggle('done', !n);
    for (const l of live) l();
  }
  const goto = () => {
    const k = need()[0];
    if (k) { const i = inputs[k]?.[0]; if (i) { i.scrollIntoView({ block: 'center', behavior: 'smooth' }); i.focus({ preventScroll: true }); } return; }
    const t = !sigReady() ? sp : wps.find((w) => !ready(w)) || sp; t.node.scrollIntoView({ block: 'center', behavior: 'smooth' }); if (t.name.value.trim().length < 3) t.name.focus({ preventScroll: true });
  };
  show(...head(waiting), el('p', { class: 'dim' }, 'Preencha os campos destacados no documento, escolha como assinar e confirme no final.'),
    el('div', { class: 'tools' }, count, el('span', { class: 'sp' }), el('button', { class: 'btn btn--sm', type: 'button', onclick: goto }, 'Próximo item')),
    host, el('h2', {}, 'Assinatura'), el('div', {}, sp.node, wps.map((w) => w.node), msg, btn), ...changeBox(() => sp.name.value), foot());
  try {
    const { openPdf, mountPages } = await import('/contratos/pdfview.js');
    const pdf = await openPdf({ url: `/api/sign/${token}/pdf` }); const view = await mountPages(pdf, host);
    for (const f of fields) {
      const pg = view.pages[f.page]; if (!pg) continue;
      const css = `left:${f.x * 100}%;top:${f.y * 100}%;width:${f.w * 100}%;height:${f.h * 100}%;font-size:max(9px,min(${f.type === 'note' ? 1.5 : 2.2}cqw,${(f.h * pg.aspect * 55).toFixed(2)}cqw))`;
      if (f.type === 'text' || f.type === 'note') {
        const i = el(f.type === 'note' ? 'textarea' : 'input', { class: 'fi' + (f.cover ? ' fi--cover' : ''), style: css, maxlength: f.type === 'note' ? 1000 : 200, 'aria-label': f.label, placeholder: f.label, autocomplete: 'off' });
        if (f.type === 'text') i.type = 'text'; i.value = values[f.key] || '';
        i.addEventListener('input', () => { values[f.key] = i.value; (inputs[f.key] || []).forEach((o) => { if (o !== i) o.value = i.value; }); refresh(); });
        (inputs[f.key] = inputs[f.key] || []).push(i); pg.layer.append(i); live.push(() => i.classList.toggle('fi--empty', f.req && !i.value.trim()));
      } else if (f.type === 'date' || f.type === 'name') {
        const d = el('div', { class: 'fa' + (f.cover ? ' fa--cover' : ''), style: css }); pg.layer.append(d); live.push(() => { d.textContent = f.type === 'date' ? today : sp.name.value; });
      } else {
        const P = f.type === 'witness' ? wps[(f.n || 1) - 1] : sp; if (!P) continue;
        const d = el('button', { type: 'button', class: 'fa fa--sig', style: css, 'aria-label': f.type === 'initials' ? 'Rubrica' : f.type === 'witness' ? f.label : 'Assinatura', onclick: () => P.node.scrollIntoView({ block: 'center', behavior: 'smooth' }) });
        pg.layer.append(d);
        live.push(() => {
          d.classList.toggle('ok', ready(P)); d.replaceChildren();
          if (P.mode === 'drawn' && P.drawn) d.append(el('img', { src: P.image(), alt: '' }));
          else if (P.name.value.trim().length >= 3) d.append(el('span', { class: f.type === 'initials' ? 'ini' : 'ty' }, f.type === 'initials' ? initials(P.name.value) : P.name.value));
          else d.append(el('span', { class: 'ph2' }, f.type === 'initials' ? 'Rubrica' : f.type === 'witness' ? f.label : 'Assine aqui'));
        });
      }
    }
    refresh();
  } catch (e) { host.replaceChildren(el('p', { class: 'err' }, 'Não foi possível abrir o documento: ' + e.message)); btn.disabled = true; }
  btn.onclick = () => {
    const k = need()[0]; if (k) { msg.textContent = 'Preencha todos os campos obrigatórios do documento.'; goto(); return; }
    submit(sp, Object.fromEntries(fields.filter((f) => f.type === 'text' || f.type === 'note').map((f) => [f.key, (values[f.key] || '').trim()])), btn, msg, wps);
  };
}
load();
