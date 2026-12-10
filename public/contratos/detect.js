/* Behood Contratos · leitura local do PDF (lacunas, rótulos e linhas de assinatura) · Feito por Michel Brotherhood
   Roda só no navegador, sobre o texto do próprio PDF. Nada é enviado a terceiros. Não faz OCR: PDF escaneado (imagem) não tem texto para ler. */
const KEYS = /(nome|raz[aã]o social|cpf|cnpj|\brg\b|identidade|endere[cç]o|e-?mail|telefone|celular|whatsapp|\bdata\b|cidade|\bcep\b|bairro|estado civil|nacionalidade|profiss[aã]o|representante|banco|ag[eê]ncia|\bconta\b|valor|inscri[cç][aã]o|qualifica[cç][aã]o)/i;
const ROLE = /(contratante|contratad[oa]|cliente|locat[aá]ri[oa]|locador|comprador|vendedor|testemunha|assinatura|prestador|tomador|licenciante|licenciad[oa]|cedente|cession[aá]ri[oa]|empregador|empregad[oa]|sócio|socio)/i;
const BLANK = /_{3,}|\.{5,}|…{2,}/g;
const DATE_BLANK = /(?:_{1,}|\.{2,})\s*de\s*(?:_{2,}|\.{3,}|[A-Za-zçã]{3,9})\s*de\s*(?:20)?(?:_{2,}|\.{2,}|\d{2,4})/i;
const clean = (s) => s.replace(/[:;,\-–—_.\s]+$/g, '').replace(/^[\s\d.)\-–—•*]+/, '').replace(/\s+/g, ' ').trim();
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** @param pdf documento do pdf.js · @returns campos no formato do layout (frações 0..1 da página, origem no topo esquerdo) */
export async function detectFields(pdf, max = 40) {
  const found = [];
  for (let pn = 1; pn <= pdf.numPages; pn++) {
    const page = await pdf.getPage(pn); const vp = page.getViewport({ scale: 1 }); const tc = await page.getTextContent();
    const items = [];
    for (const it of tc.items) {
      if (typeof it.str !== 'string' || !it.str.length || !it.transform) continue;
      const [px, py] = vp.convertToViewportPoint(it.transform[4], it.transform[5]);
      items.push({ s: it.str, x: px, base: py, w: it.width || 0, h: Math.max(6, it.height || Math.abs(it.transform[3]) || 10) });
    }
    items.sort((a, b) => a.base - b.base || a.x - b.x);
    const lines = [];
    for (const it of items) {
      const l = lines[lines.length - 1];
      if (l && Math.abs(it.base - l.base) <= Math.max(2.5, it.h * 0.4)) l.items.push(it); else lines.push({ base: it.base, h: it.h, items: [it] });
    }
    for (const l of lines) {
      l.items.sort((a, b) => a.x - b.x); let text = ''; const chars = [];
      l.items.forEach((it, k) => {
        const prev = l.items[k - 1];
        if (prev && it.x - (prev.x + prev.w) > Math.max(1.5, prev.h * 0.22) && !/\s$/.test(text) && !/^\s/.test(it.s)) { text += ' '; chars.push({ x: prev.x + prev.w, w: it.x - (prev.x + prev.w) }); }
        const n = it.s.length;
        for (let i = 0; i < n; i++) { chars.push({ x: it.x + (i / n) * it.w, w: it.w / n }); }
        text += it.s;
      });
      l.text = text; l.chars = chars; l.h = Math.max(...l.items.map((i) => i.h));
    }
    const box = (l, i, j, minW = 60, hMul = 1.4) => {
      const x0 = l.chars[i].x, x1 = l.chars[j - 1].x + l.chars[j - 1].w; const h = Math.max(14, l.h * hMul);
      return { x: x0 - 1, y: l.base - h + 3, w: Math.max(minW, x1 - x0 + 2), h };
    };
    const push = (f, l) => {
      const w = vp.width, h = vp.height;
      const x = Math.max(0, f.x / w), y = Math.max(0, f.y / h), fw = Math.min(f.w / w, 1 - x), fh = Math.min(f.h / h, 1 - y);
      if (fw < 0.02 || fh < 0.01) return;
      // evita campos sobrepostos (mesma lacuna achada por duas regras)
      if (found.some((o) => o.page === pn - 1 && Math.abs(o.x - x) < 0.02 && Math.abs(o.y - y) < 0.012 && o.type === f.type)) return;
      found.push({ id: Math.random().toString(36).slice(2, 10), type: f.type, label: f.label, page: pn - 1, x, y, w: fw, h: fh, req: true, auto: true, ...(f.cover ? { cover: true } : {}) });
    };
    for (let li = 0; li < lines.length; li++) {
      const l = lines[li]; const t = l.text; if (!t.trim()) continue; const used = [];
      // 1. "___ de ______ de 20__"
      const dm = DATE_BLANK.exec(t);
      if (dm && /[_.]{2,}/.test(dm[0])) { used.push([dm.index, dm.index + dm[0].length]); push({ type: 'date', label: 'Data', cover: true, ...box(l, dm.index, dm.index + dm[0].length, 120) }, l); }
      const inUsed = (a, b) => used.some(([u, v]) => a < v && b > u);
      // 2. linha só de traços/pontos: linha de assinatura (rótulo vem da linha de baixo)
      const pure = /^[\s_.…]{12,}$/.test(t);
      BLANK.lastIndex = 0; let m; const blanks = [];
      while ((m = BLANK.exec(t))) if (!inUsed(m.index, m.index + m[0].length)) blanks.push([m.index, m.index + m[0].length]);
      if (pure && blanks.length) {
        const nxt = lines[li + 1]; const gap = nxt ? nxt.base - l.base : 999;
        const below = nxt && gap < 42 && nxt.text.trim() ? clean(nxt.text).slice(0, 40) : '';
        const b = box(l, blanks[0][0], blanks[blanks.length - 1][1], 90, 2.6);
        if (below || b.w >= 90) { push({ type: 'signature', label: below ? `Assinatura · ${below}` : 'Assinatura', ...b, y: l.base - b.h + 4 }, l); continue; }
      }
      // 3. lacunas no meio do texto: "Nome: ________"
      for (const [i, j] of blanks) {
        const pre = t.slice(0, i); const lab = /([A-Za-zÀ-ú][A-Za-zÀ-ú/ .()º°-]{1,38}):\s*$/.exec(pre);
        let label = lab ? clean(lab[1]) : clean(pre.split(/[;,]|\s{3,}/).pop().split(/\s+/).slice(-3).join(' '));
        if (/R\$\s*$/.test(pre)) label = 'Valor'; else label = label.replace(/^(?:de|do|da|dos|das|o|a|e|em|no|na)\s+/i, '');
        if (!label || label.length < 2) label = 'Campo';
        const type = /^data\b/i.test(label) ? 'date' : /^observa/i.test(label) ? 'note' : 'text';
        const bx = box(l, i, j, 70); if (type === 'note') { bx.h = Math.max(bx.h, l.h * 2.4); bx.y = l.base - bx.h + 3; }
        push({ type, label: cap(label).slice(0, 40), ...bx }, l); used.push([i, j]);
      }
      // 4. [NOME] / [preencher]
      for (const bm of t.matchAll(/\[([^\]\n]{2,40})\]/g)) {
        const inner = bm[1].trim(); if (!(/^[A-ZÀ-Ú0-9 _/.-]{2,}$/.test(inner) || /preench|inserir|informar/i.test(inner) || KEYS.test(inner))) continue;
        if (inUsed(bm.index, bm.index + bm[0].length)) continue;
        push({ type: /^data\b/i.test(inner) ? 'date' : 'text', label: cap(clean(inner.toLowerCase())).slice(0, 40) || 'Campo', cover: true, ...box(l, bm.index, bm.index + bm[0].length, 110) }, l); used.push([bm.index, bm.index + bm[0].length]);
      }
      // 5. rótulo conhecido seguido de espaço vazio: "CPF:"
      const lm = /([A-Za-zÀ-ú][A-Za-zÀ-ú/ .()º°-]{1,38}):\s*$/.exec(t);
      if (lm && KEYS.test(lm[1]) && !blanks.length && !used.length && !ROLE.test(lm[1].trim().split(/\s+/)[0] ?? '')) {
        const end = t.length; const last = l.chars[end - 1]; const x0 = last.x + last.w + 4; const maxW = Math.min(220, vp.width - x0 - 40);
        if (maxW > 60) { const h = Math.max(14, l.h * 1.4); push({ type: /^data\b/i.test(lm[1].trim()) ? 'date' : 'text', label: cap(clean(lm[1])).slice(0, 40), x: x0, y: l.base - h + 3, w: maxW, h }, l); }
      }
    }
  }
  // rótulos únicos: "Nome", "Nome 2"... (o mesmo rótulo compartilharia o mesmo valor no contrato)
  const seen = new Map();
  for (const f of found) { if (f.type !== 'text' && f.type !== 'note') continue; const k = f.label.toLowerCase(); const n = (seen.get(k) || 0) + 1; seen.set(k, n); if (n > 1) f.label = `${f.label} ${n}`; }
  return found.slice(0, max);
}
