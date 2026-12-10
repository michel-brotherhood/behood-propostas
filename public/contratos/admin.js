/* Behood Contratos · painel em etapas · Feito por Michel Brotherhood */
const app = document.getElementById('app');
const STATUS = { draft: 'Rascunho', sent: 'Enviado', changes: 'Alteração pedida', signed: 'Assinado', delivered: 'Assinado e entregue', failed: 'Entrega pendente', expired: 'Expirado' };
const STEPS = ['Documento', 'Destinatário', 'Campos', 'Enviar', 'Assinado', 'Entregue'];
const EVT = { created: 'criado', sent: 'link gerado', viewed: 'visualizado', change_requested: 'alteração pedida', revised: 'revisado', signed: 'assinado' };
const MAX_PDF = 1_000_000;
let ME = { mail: false, owner: '' };
let cleanup = () => {};
const lockedOf = (c) => ['signed', 'delivered', 'failed', 'expired'].includes(c.status);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message || 'Erro'); } };
const kb = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB');

/** avisos (não bloqueiam) sobre campos que costumam dar problema depois de enviado */
function warnings(F) {
  const w = []; const sigs = F.filter((f) => f.type === 'signature').length;
  if (sigs > 1) w.push(`${sigs} campos de assinatura: confirme que todos são do cliente (os da outra parte devem ser apagados).`);
  F.forEach((f) => { if (f.h < 0.011) w.push(`"${f.label}" (p.${f.page + 1}) está muito pequeno e o texto ficará ilegível.`); if (f.x < 0.01 || f.y < 0.01 || f.x + f.w > 0.99 || f.y + f.h > 0.99) w.push(`"${f.label}" (p.${f.page + 1}) encosta na borda da página.`); if ((f.type === 'text' || f.type === 'note') && /^(campo|texto)( \d+)?$/i.test(f.label)) w.push(`Campo sem nome na p.${f.page + 1}: o cliente verá só "${f.label}".`); });
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) {
    const a = F[i], b = F[j]; if (a.page !== b.page) continue;
    const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ix > 0 && iy > 0 && (ix * iy) / Math.min(a.w * a.h, b.w * b.h) > 0.25) w.push(`"${a.label}" e "${b.label}" estão sobrepostos na p.${a.page + 1}.`);
  }
  return w.slice(0, 8);
}
async function boot() { try { ME = await api('/api/contracts/status'); list(); } catch (e) { if (e.status === 401) location.href = '/'; else show(el('p', { class: 'err' }, e.message)); } }

/* ---------- lista ---------- */
async function list() {
  cleanup(); cleanup = () => {};
  const { items } = await api('/api/contracts');
  const ul = el('ul', { class: 'list' }, items.map((c) => el('li', {},
    el('div', {}, el('button', { class: 'lnk', onclick: guard(() => open(c.id)) }, `${c.number} · ${c.title}`), el('div', { class: 'dim' }, (c.kind === 'pdf' ? 'PDF · ' : 'Texto · '), c.clientName || 'Sem cliente', ' · ', new Date(c.updatedAt).toLocaleString('pt-BR'))),
    el('span', { class: `chip chip--${c.status}` }, STATUS[c.status] || c.status))));
  show(
    el('div', { class: 'top' }, el('div', {}, el('p', { class: 'brand' }, 'Behood · ', el('b', {}, 'Contratos')), el('h1', {}, 'Contratos')),
      el('div', { class: 'bar' }, el('button', { class: 'btn btn--go', onclick: () => editor(blank('pdf'), 1) }, 'Importar PDF'), el('button', { class: 'btn', onclick: () => editor(blank('text'), 1) }, 'Colar texto'), el('a', { class: 'btn', href: '/' }, '← Propostas'))),
    ME.mail ? null : el('p', { class: 'box err' }, 'E-mail ainda não configurado (falta a senha SMTP da Titan): as assinaturas ficam retidas até o envio funcionar.'),
    el('p', { class: 'dim' }, `Cópias de contratos assinados vão para ${ME.owner} e para o e-mail do cliente. Depois da entrega confirmada, o conteúdo é apagado deste sistema.`),
    el('div', { class: 'box' }, items.length ? ul : el('p', { class: 'dim' }, 'Nenhum contrato ainda. Importe um PDF ou cole o texto do contrato.')),
    el('footer', { class: 'f' }, 'Feito por Michel Brotherhood'));
}
const blank = (kind) => ({ id: null, kind, title: '', body: '', clientName: '', clientEmail: '', fields: [], layout: { pages: 0, fields: [], opts: { signOnly: false, witnesses: 0 } }, status: 'draft', version: 1, comments: [], events: [] });
async function open(id) {
  const c = (await api('/api/contracts/' + id)).contract;
  editor(c, lockedOf(c) || c.status !== 'draft' ? 4 : c.kind === 'pdf' && c.layout.pages ? 3 : 1);
}

/* ---------- editor em etapas ---------- */
function editor(c, step) {
  cleanup(); cleanup = () => {};
  let pending = null;            // PDF escolhido e ainda não enviado: { bytes, pdf, fields, hasText, name }
  let pdfDoc = null, view = null, ed = null;
  const F = c.kind === 'pdf' ? c.layout.fields : [];
  const labels = Object.fromEntries((c.fields || []).map((f) => [f.key, f.label]));
  const locked = lockedOf(c), isPdf = c.kind === 'pdf';
  const merge = (n) => { const keep = F.slice(), ko = c.layout?.opts; Object.assign(c, n); if (isPdf) { c.layout = { pages: n.layout.pages, fields: F, opts: ko || n.layout.opts }; F.length = 0; F.push(...keep); } return c; };
  if (isPdf && !c.layout.opts) c.layout.opts = { signOnly: false, witnesses: 0 };
  const O = isPdf ? c.layout.opts : null;
  const collect = () => (isPdf ? { title: c.title, clientName: c.clientName, clientEmail: c.clientEmail, layout: { fields: F, opts: O } }
    : { title: c.title, body: c.body, clientName: c.clientName, clientEmail: c.clientEmail, fields: Object.entries(labels).map(([key, label]) => ({ key, label })) });
  const save = async () => {
    if (!c.title.trim()) throw new Error('Informe o título do contrato.');
    if (!c.id) { const r = await api('/api/contracts', 'POST', { kind: c.kind, title: c.title, body: c.body, clientName: c.clientName, clientEmail: c.clientEmail }); merge(r.contract); }
    merge((await api('/api/contracts/' + c.id, 'PUT', collect())).contract);
  };
  cleanup = () => { try { ed?.destroy(); view?.destroy(); pdfDoc?.destroy(); } catch { /* ignora */ } };

  const stepper = () => el('ol', { class: 'steps', 'aria-label': 'Etapas do contrato' }, STEPS.map((n, i) => {
    const k = i + 1; const sent = c.status !== 'draft';
    const done = k < 5 ? (k < step || (k === 4 && sent)) : k === 5 ? ['signed', 'delivered', 'failed'].includes(c.status) : c.status === 'delivered';
    const can = k <= 4 && !!c.id && !locked || k === 4 && !!c.id;
    return el('li', { class: `st${k === step ? ' now' : ''}${done ? ' done' : ''}` }, el('button', { type: 'button', disabled: !can || k === step, onclick: guard(async () => { if (k < 5) { if (!locked && step <= 3 && c.id) await save(); editor(c, k); } }) }, el('b', {}, done ? '✓' : String(k)), n));
  }));

  /* --- etapa 1: documento --- */
  const stepDoc = () => {
    const title = el('input', { class: 'field', value: c.title, maxlength: 160, placeholder: 'Ex.: Contrato de prestação de serviços · Cliente X', oninput: (e) => { c.title = e.target.value; } });
    const msg = el('p', { class: 'err', role: 'alert' });
    if (!isPdf) {
      const body = el('textarea', { class: 'field', spellcheck: 'false', 'aria-label': 'Texto do contrato', oninput: (e) => { c.body = e.target.value; draw(); } }); body.value = c.body;
      const preview = el('div'); const draw = () => preview.replaceChildren(renderPaper(body.value || 'O texto aparece aqui.', 'preview').paper); draw();
      const insert = () => { const n = prompt('Nome do campo (ex.: CPF do contratante)'); if (!n) return; body.setRangeText(`{{${n.trim()}}}`, body.selectionStart, body.selectionEnd, 'end'); body.dispatchEvent(new Event('input')); body.focus(); };
      if (locked) body.disabled = title.disabled = true;
      return el('div', {}, el('div', { class: 'box' }, el('label', { class: 'lbl' }, 'Título', title)),
        el('div', { class: 'box' }, el('label', { class: 'lbl' }, 'Texto do contrato'), el('p', { class: 'dim' }, 'Cole o texto. Use "# " no início da linha para títulos e "## " para subtítulos. Campos que o cliente preenche: {{Nome do campo}}.'), body,
          el('div', { class: 'bar' }, el('button', { class: 'btn', onclick: insert }, 'Inserir campo'))),
        el('h2', {}, 'Pré-visualização'), preview, msg, nav(null, async () => { if (c.body.trim().length < 20) throw new Error('Cole o texto do contrato.'); await save(); editor(c, 2); }));
    }
    const hasDoc = c.layout.pages > 0;
    const info = el('div', { class: 'dim' });
    const showInfo = () => {
      if (pending) info.replaceChildren(el('p', { class: 'ok' }, `${pending.name} · ${pending.pdf.numPages} página(s) · ${kb(pending.bytes.length)}`),
        el('p', {}, pending.hasText ? `Leitura inteligente: ${pending.fields.filter((f) => f.type !== 'signature').length} campo(s) para preencher e ${pending.fields.filter((f) => f.type === 'signature').length} linha(s) de assinatura encontrados. Você confere e ajusta na etapa 3.` : 'Este PDF não tem texto selecionável (parece escaneado). A leitura automática não funciona nele: posicione os campos manualmente na etapa 3.'));
      else if (hasDoc) info.replaceChildren(el('p', { class: 'ok' }, `Documento importado · ${c.layout.pages} página(s) · ${c.layout.fields.length} campo(s) posicionado(s)`));
      else info.replaceChildren(el('p', {}, 'Nenhum PDF escolhido.'));
    };
    const read = async (f) => {
      msg.textContent = ''; pending = null; showInfo();
      try {
        if (!f) return;
        if (f.size > MAX_PDF) throw new Error(`PDF com ${kb(f.size)}: o limite é 1 MB. Comprima o arquivo (por exemplo, exportando de novo com "tamanho mínimo") e tente de novo.`);
        const bytes = new Uint8Array(await f.arrayBuffer());
        if (String.fromCharCode(...bytes.subarray(0, 5)) !== '%PDF-') throw new Error('O arquivo escolhido não é um PDF.');
        const { openPdf } = await import('/contratos/pdfview.js'); const { detectFields } = await import('/contratos/detect.js');
        let pdf; try { pdf = await openPdf({ data: bytes.slice() }); } catch (e) { throw new Error(e && e.name === 'PasswordException' ? 'PDF protegido por senha: remova a proteção e importe de novo.' : 'Não consegui ler este PDF. Exporte-o novamente e tente de novo.'); }
        if (pdf.numPages > 40) throw new Error('PDF com mais de 40 páginas.');
        const p1 = await pdf.getPage(1); const hasText = (await p1.getTextContent()).items.some((i) => i.str && i.str.trim());
        pending = { bytes, pdf, hasText, name: f.name, fields: hasText ? await detectFields(pdf) : [] };
        if (!title.value.trim()) { c.title = f.name.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').trim(); title.value = c.title; }
      } catch (e) { msg.textContent = e.message; }
      showInfo();
    };
    const file = el('input', { type: 'file', accept: 'application/pdf,.pdf', id: 'pdf-in', class: 'file', onchange: (e) => read(e.target.files[0]) });
    const drop = el('label', { class: 'drop', for: 'pdf-in' }, el('b', {}, hasDoc ? 'Trocar o PDF' : 'Escolher PDF do contrato'), el('span', { class: 'dim' }, ' ou arraste o arquivo para cá · até 1 MB, 40 páginas, sem senha'), file);
    ['dragover', 'dragenter'].forEach((n) => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach((n) => drop.addEventListener(n, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
    drop.addEventListener('drop', (e) => read(e.dataTransfer.files[0]));
    showInfo();
    return el('div', {}, el('div', { class: 'box' }, el('label', { class: 'lbl' }, 'Título', title)),
      el('div', { class: 'box' }, drop, info, el('p', { class: 'dim' }, 'A leitura inteligente roda no seu navegador, sobre o texto do PDF. O arquivo só é enviado ao sistema quando você continua.')), msg,
      nav(null, async () => {
        if (!c.title.trim()) throw new Error('Informe o título do contrato.');
        if (!pending && !hasDoc) throw new Error('Escolha o PDF do contrato.');
        if (pending) {
          if (!c.id) { const r = await api('/api/contracts', 'POST', { kind: 'pdf', title: c.title, clientName: c.clientName, clientEmail: c.clientEmail }); merge(r.contract); }
          merge((await apiRaw(`/api/contracts/${c.id}/pdf`, 'PUT', pending.bytes)).contract);
          F.length = 0; F.push(...pending.fields); pdfDoc = pending.pdf; pending = null;
        }
        await save(); editor(c, 2);
      }));
  };

  /* --- etapa 2: destinatário --- */
  const stepTo = () => {
    const name = el('input', { class: 'field', value: c.clientName, maxlength: 120, autocomplete: 'off', oninput: (e) => { c.clientName = e.target.value; } });
    const mail = el('input', { class: 'field', type: 'email', value: c.clientEmail, maxlength: 160, oninput: (e) => { c.clientEmail = e.target.value; } });
    if (locked) name.disabled = mail.disabled = true;
    const msg = el('p', { class: 'err', role: 'alert' });
    return el('div', {}, el('div', { class: 'box' }, el('h2', { style: 'margin-top:0' }, 'Quem assina'), el('p', { class: 'dim' }, 'O destinatário recebe o link, preenche os campos, assina e recebe a cópia em PDF por e-mail. Você recebe outra cópia em ' + ME.owner + '.'),
      el('div', { class: 'row' }, el('label', { class: 'lbl' }, 'Nome do cliente', name), el('label', { class: 'lbl' }, 'E-mail do cliente', mail))),
      isPdf ? el('div', { class: 'box' }, el('h2', { style: 'margin-top:0' }, 'Assinatura'),
        el('label', { class: 'check' }, el('input', { type: 'radio', name: 'mode', checked: !O.signOnly, disabled: locked, onchange: () => { O.signOnly = false; } }), 'O cliente preenche os campos do documento e assina'),
        el('label', { class: 'check' }, el('input', { type: 'radio', name: 'mode', checked: O.signOnly, disabled: locked, onchange: () => { O.signOnly = true; } }), 'O cliente só assina (o documento já está completo; campos de texto não são exibidos)'),
        el('label', { class: 'lbl', style: 'margin-top:14px' }, 'Testemunhas', el('select', { class: 'field', disabled: locked, onchange: (e) => { O.witnesses = Number(e.target.value); } }, [[0, 'Sem testemunha'], [1, '1 testemunha'], [2, '2 testemunhas']].map(([v, t]) => el('option', { value: v, selected: v === O.witnesses }, t)))),
        el('p', { class: 'dim' }, 'Com testemunha, a página do cliente pede o nome e a assinatura de cada uma, que assina no mesmo aparelho. Você posiciona o campo da testemunha na etapa 3.')) : null, msg,
      nav(() => editor(c, 1), async () => { if (!EMAIL.test(c.clientEmail.trim())) throw new Error('Informe um e-mail válido do cliente.'); await save(); editor(c, 3); }));
  };

  /* --- etapa 3: campos --- */
  const stepFields = () => {
    if (!isPdf) {
      const found = []; const seen = new Set(); SLOT.lastIndex = 0; let m;
      while ((m = SLOT.exec(c.body))) { const k = fieldKey(m[1]); if (k && !seen.has(k)) { seen.add(k); found.push({ key: k, label: labels[k] ?? m[1] }); } }
      return el('div', {}, el('div', { class: 'box' }, el('h2', { style: 'margin-top:0' }, 'Campos do cliente'), found.length ? found.map((f) => el('div', { class: 'fieldrow' }, el('input', { class: 'field', value: f.label, maxlength: 80, 'aria-label': 'Nome do campo', disabled: locked, oninput: (e) => { labels[f.key] = e.target.value; } }), el('code', {}, f.key))) : el('p', { class: 'dim' }, 'Nenhum campo. Volte à etapa 1 e use {{Nome do campo}} no texto onde o cliente deve preencher.')),
        el('h2', {}, 'Pré-visualização'), renderPaper(c.body, 'preview').paper, nav(() => editor(c, 2), async () => { await save(); editor(c, 4); }));
    }
    const host = el('div', { class: 'pages', 'aria-label': 'Páginas do contrato' }); const side = el('div');
    const bar = el('div', { class: 'tools', role: 'toolbar', 'aria-label': 'Adicionar campo' });
    const hint = el('p', { class: 'box dim' });
    const msg = el('p', { class: 'err', role: 'alert' });
    const refreshHint = () => {
      const auto = F.filter((f) => f.auto).length, sig = F.filter((f) => f.type === 'signature').length;
      hint.replaceChildren(auto ? `Leitura inteligente: ${auto} campo(s) sugerido(s) (borda tracejada). Arraste para ajustar. Em cada linha de assinatura, mantenha só a do cliente e apague as demais. ` : 'Escolha um tipo de campo acima e clique no ponto da página. Arraste para mover; o canto redimensiona. ', sig ? '' : el('b', { class: 'err' }, 'Falta posicionar a assinatura do cliente.'));
    };
    const buttons = {}; let undoB, redoB;
    const setTool = (t) => { ed?.setTool(t); Object.entries(buttons).forEach(([k, b]) => b.classList.toggle('on', k === t)); };
    import('/contratos/editor.js').then(({ TYPES }) => {
      const add = (k, name) => { buttons[k] = el('button', { type: 'button', class: 'btn btn--sm', onclick: () => setTool(buttons[k].classList.contains('on') ? null : k) }, '+ ' + name); bar.append(buttons[k]); };
      for (const [k, T] of Object.entries(TYPES)) { if (k === 'witness') continue; if ((k === 'text' || k === 'note') && O.signOnly) continue; add(k, T.name); }
      for (let n = 1; n <= O.witnesses; n++) add('witness' + n, 'Testemunha ' + n);
      undoB = el('button', { type: 'button', class: 'btn btn--sm', disabled: true, title: 'Desfazer (Ctrl+Z)', onclick: () => ed?.undo() }, '↶ Desfazer'); redoB = el('button', { type: 'button', class: 'btn btn--sm', disabled: true, title: 'Refazer (Ctrl+Shift+Z)', onclick: () => ed?.redo() }, '↷ Refazer');
      bar.prepend(undoB, redoB);
    });
    const panel = (id) => {
      const f = F.find((x) => x.id === id);
      const list = el('div', { class: 'box' }, el('h2', { style: 'margin-top:0' }, `Campos (${F.length})`), F.length ? el('ul', { class: 'flist' }, [...F].sort((a, b) => a.page - b.page || a.y - b.y).map((x) => el('li', {}, el('button', { class: 'lnk' + (x.id === id ? ' on' : ''), onclick: () => ed?.reveal(x.id) }, `p.${x.page + 1} · `, el('span', { class: `dot dot--${x.type}` }), ' ', x.label)))) : el('p', { class: 'dim' }, 'Nenhum campo ainda.'));
      if (!f) { side.replaceChildren(list); return; }
      const lab = el('input', { class: 'field', value: f.label, maxlength: 80, oninput: (e) => { f.label = e.target.value; delete f.auto; dirty(); }, onchange: () => ed?.paint(), 'aria-label': 'Nome do campo' });
      const sel = el('select', { class: 'field', 'aria-label': 'Tipo do campo', disabled: f.type === 'witness', onchange: (e) => { ed.update(f.id, { type: e.target.value }); panel(f.id); } },
        [...(f.type === 'witness' ? [['witness', 'Assinatura da testemunha ' + (f.n || 1)]] : []), ['text', 'Texto (cliente preenche)'], ['note', 'Observações (várias linhas)'], ['signature', 'Assinatura'], ['initials', 'Rubrica (iniciais)'], ['date', 'Data (automática)'], ['name', 'Nome (automático)']].map(([v, t]) => el('option', { value: v, selected: v === f.type }, t)));
      const req = el('input', { type: 'checkbox', checked: f.req !== false, onchange: (e) => { f.req = e.target.checked; } });
      side.replaceChildren(el('div', { class: 'box' }, el('h2', { style: 'margin-top:0' }, 'Campo selecionado'), el('label', { class: 'lbl' }, 'Nome', lab), el('label', { class: 'lbl' }, 'Tipo', sel),
        f.type === 'text' || f.type === 'note' ? el('label', { class: 'check' }, req, 'Obrigatório') : null, f.type === 'text' || f.type === 'date' ? el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: !!f.cover, onchange: (e) => { f.cover = e.target.checked; } }), 'Cobrir o texto original (ex.: [NOME])') : null, el('p', { class: 'dim' }, ({ date: 'Preenchida com a data da assinatura.', name: 'Preenchido com o nome completo informado ao assinar.', initials: 'Gerada a partir do nome (ou da assinatura desenhada).', signature: 'Recebe a assinatura digitada ou desenhada.', witness: 'Recebe a assinatura da testemunha, informada na página do cliente.' })[f.type] || 'O cliente digita neste campo. Campos com o mesmo nome repetem o mesmo valor.'),
        el('div', { class: 'bar' }, el('button', { class: 'btn btn--sm', title: 'Ctrl+D', onclick: () => ed.duplicate(f.id) }, 'Duplicar'),
          f.type === 'initials' ? el('button', { class: 'btn btn--sm', onclick: () => toast(`Rubrica repetida em ${ed.repeatAll(f.id)} página(s)`) }, 'Repetir em todas as páginas') : null,
          el('button', { class: 'btn btn--sm btn--bad', onclick: () => ed.remove(f.id) }, 'Apagar campo'))), list);
    };
    const dirty = () => { refreshHint(); };
    (async () => {
      try {
        const { openPdf, mountPages } = await import('/contratos/pdfview.js'); const { mountEditor } = await import('/contratos/editor.js');
        if (!pdfDoc) pdfDoc = await openPdf({ url: `/api/contracts/${c.id}/pdf` });
        view = await mountPages(pdfDoc, host);
        ed = mountEditor({ pages: view.pages, fields: F, onChange: () => { refreshHint(); panel(ed.selected); }, onSelect: (id) => panel(id), onHist: (h) => { if (undoB) { undoB.disabled = !h.undo; redoB.disabled = !h.redo; } } });
        ed.setTool(null, () => setTool(null)); panel(null); refreshHint();
      } catch (e) { msg.textContent = 'Não foi possível abrir o PDF: ' + e.message; }
    })();
    panel(null); refreshHint();
    const again = guard(async () => {
      if (F.some((f) => !f.auto) && !confirm('Refazer a leitura substitui todos os campos atuais. Continuar?')) return;
      const { detectFields } = await import('/contratos/detect.js'); const found = await detectFields(pdfDoc);
      F.length = 0; F.push(...found); ed.paint(); panel(null); refreshHint(); toast(found.length ? `${found.length} campo(s) encontrados` : 'Nenhum campo encontrado: posicione manualmente');
    });
    bar.append(el('span', { class: 'sp' }), el('button', { type: 'button', class: 'btn btn--sm', onclick: again }, 'Refazer leitura'));
    return el('div', {}, c.status === 'sent' || c.status === 'changes' ? el('p', { class: 'box err' }, 'Este contrato já foi enviado. Se você mudar campos, o cliente precisa recarregar a página para ver a nova versão.') : null, bar, hint, host, msg,
      nav(() => editor(c, 2), async () => { if (!F.some((f) => f.type === 'signature')) throw new Error('Posicione ao menos um campo de assinatura.'); await save(); editor(c, 4); }), el('div', { id: 'side-slot', hidden: true }, side));
  };

  /* --- etapa 4: enviar --- */
  const stepSend = () => {
    const sigs = F.filter((f) => f.type === 'signature').length;
    const todo = isPdf ? (O.signOnly ? 0 : F.filter((f) => f.type === 'text' || f.type === 'note').length) : (c.fields || []).length;
    const checks = [[!!c.title.trim(), 'Título definido'], [EMAIL.test((c.clientEmail || '').trim()), `E-mail do cliente: ${c.clientEmail || 'faltando'}`], [!isPdf || sigs > 0, isPdf ? `${sigs} campo(s) de assinatura` : 'Assinatura ao final do documento'], [ME.mail, ME.mail ? 'E-mail configurado: as cópias serão enviadas' : 'E-mail não configurado (falta SMTP_PASS)']];
    for (let n = 1; isPdf && n <= O.witnesses; n++) checks.splice(3, 0, [F.some((f) => f.type === 'witness' && f.n === n), `Campo da testemunha ${n} posicionado`]);
    const ready = checks.slice(0, checks.length - 1).every((x) => x[0]);
    const warns = isPdf ? warnings(F) : [];
    const copy = guard(async () => { try { await navigator.clipboard.writeText(c.link); toast('Link copiado'); } catch { prompt('Copie o link:', c.link); } });
    const gen = (email) => guard(async () => { if (!locked) await save(); const r = await api(`/api/contracts/${c.id}/send`, 'POST', { email }); merge(r.contract); toast(email ? (r.mailed ? 'Link enviado por e-mail' : 'Link gerado, mas o e-mail falhou') : 'Link gerado'); editor(c, 4); });
    const sent = c.status !== 'draft';
    return el('div', {}, el('div', { class: 'box' }, el('h2', { style: 'margin-top:0' }, c.title), el('p', { class: 'dim' }, `${c.clientName || 'Cliente'} · ${c.clientEmail || '—'} · ${isPdf ? `PDF, ${c.layout.pages} página(s)` : 'texto'} · ${O?.signOnly ? 'cliente só assina' : `${todo} campo(s) para preencher`}${O?.witnesses ? ` · ${O.witnesses} testemunha(s)` : ''}`),
      el('ul', { class: 'checks' }, checks.map(([ok, t]) => el('li', { class: ok ? 'ok' : 'err' }, (ok ? '✓ ' : '✗ ') + t)), warns.map((t) => el('li', { class: 'warn' }, '⚠ ' + t)))),
      locked ? null : el('div', { class: 'box' }, sent ? el('p', { class: 'dim', style: 'overflow-wrap:anywhere' }, 'Link do cliente: ', el('a', { href: c.link, target: '_blank', rel: 'noopener' }, c.link)) : el('p', { class: 'dim' }, 'O link só existe depois de gerado. Nada é enviado ao cliente sem você pedir.'),
        el('div', { class: 'bar' }, sent ? [el('button', { class: 'btn btn--sm', onclick: copy }, 'Copiar link'), el('a', { class: 'btn btn--sm', href: c.link, target: '_blank', rel: 'noopener' }, 'Abrir como cliente'), el('button', { class: 'btn btn--go', onclick: gen(true) }, 'Enviar por e-mail')] : [el('button', { class: 'btn btn--go', disabled: !ready, onclick: gen(false) }, 'Gerar link'), el('button', { class: 'btn', disabled: !ready, onclick: gen(true) }, 'Gerar e enviar por e-mail')]),
        sent && c.status === 'sent' ? el('p', { class: 'dim' }, 'Aguardando o cliente abrir, preencher e assinar.') : null),
      c.status === 'failed' ? el('div', { class: 'box' }, el('p', { class: 'err' }, `Cópia ao cliente: ${c.sentClient ? 'enviada' : 'pendente'} · a você: ${c.sentOwner ? 'enviada' : 'pendente'}. O sistema tenta de novo todo dia e mantém o contrato por 7 dias.`), el('button', { class: 'btn btn--sm btn--go', onclick: guard(async () => { const r = await api(`/api/contracts/${c.id}/resend`, 'POST', {}); toast(r.delivered ? 'Entregue' : 'Ainda pendente'); open(c.id); }) }, 'Reenviar agora')) : null,
      c.status === 'signed' ? el('p', { class: 'box ok' }, 'Assinado. Enviando as cópias…') : null,
      c.status === 'delivered' ? el('p', { class: 'box ok' }, 'Cópias entregues às duas partes. O conteúdo foi apagado daqui.') : null,
      nav(locked ? null : () => editor(c, 3), null, locked ? '' : undefined));
  };

  /* --- navegação e coluna lateral --- */
  function nav(back, next, extra) {
    const b = el('div', { class: 'bar nav' }, back ? el('button', { class: 'btn', onclick: guard(async () => { back(); }) }, '← Voltar') : null,
      next ? el('button', { class: 'btn btn--go', onclick: guard(next) }, 'Continuar →') : null,
      c.id && !locked && c.status === 'draft' && step <= 3 ? el('button', { class: 'btn btn--bad', onclick: guard(async () => { if (confirm('Excluir este contrato?')) { await api('/api/contracts/' + c.id, 'DELETE'); list(); } }) }, 'Excluir') : null);
    return b;
  }
  const sideBox = () => {
    const s = el('div', {});
    if (c.id) s.append(el('div', { class: 'box' }, el('p', {}, el('span', { class: `chip chip--${c.status}` }, STATUS[c.status] || c.status), c.version > 1 ? ` · versão ${c.version}` : ''), c.hash ? el('p', { class: 'dim', style: 'overflow-wrap:anywhere' }, 'Hash: ' + c.hash) : null));
    if ((c.comments || []).length) s.append(el('div', { class: 'box' }, el('h2', {}, 'Pedidos de alteração'), c.comments.map((m) => el('div', { class: 'cm' + (m.resolved ? ' done' : '') }, el('div', { class: 'dim' }, `${m.name} · ${new Date(m.t).toLocaleString('pt-BR')}${m.resolved ? ' · atendido' : ''}`), el('div', {}, m.message))),
      c.status === 'changes' ? el('button', { class: 'btn btn--sm', onclick: guard(async () => { await api(`/api/contracts/${c.id}/resolve`, 'POST', {}); open(c.id); }) }, 'Marcar como atendido') : null));
    if ((c.events || []).length) s.append(el('div', { class: 'box' }, el('h2', {}, 'Histórico'), el('ul', { class: 'dim', style: 'padding-left:18px;margin:0' }, c.events.slice(-12).map((e) => el('li', {}, `${new Date(e.t).toLocaleString('pt-BR')} · ${EVT[e.kind] || e.kind}`)))));
    return s;
  };

  const body = [stepDoc, stepTo, stepFields, stepSend][Math.min(step, 4) - 1]();
  const slot = body.querySelector?.('#side-slot'); const fieldSide = slot ? slot.firstChild : null; if (slot) slot.remove();
  const side = el('div', { class: 'sidecol' }, fieldSide, sideBox());
  show(
    el('div', { class: 'top' }, el('div', {}, el('p', { class: 'brand' }, 'Behood · ', el('b', {}, 'Contratos')), el('h1', {}, c.id ? c.number : isPdf ? 'Importar PDF' : 'Novo contrato')), el('button', { class: 'btn', onclick: guard(async () => { list(); }) }, '← Contratos')),
    stepper(), el('div', { class: 'cols' + (step === 3 && isPdf ? ' cols--wide' : '') }, el('div', { class: 'main' }, body), side),
    el('footer', { class: 'f' }, 'Feito por Michel Brotherhood'));
}
boot();
