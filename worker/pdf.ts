/* Feito por Michel Brotherhood */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

export type Audit = { id: string; number: string; hash: string; signedAt: string; name: string; doc: string; email: string; ip: string; ua: string; method: string; events: { t: string; kind: string }[]; docHash?: string; witnesses?: { name: string; doc: string; method: string }[] };
/** campo posicionado sobre o PDF importado; x,y,w,h em fração (0..1) da página, com origem no topo esquerdo */
export type LField = { id: string; type: 'text' | 'note' | 'date' | 'name' | 'initials' | 'signature' | 'witness'; n?: number; label: string; key: string; page: number; x: number; y: number; w: number; h: number; req: boolean; cover?: boolean };

const LABEL: Record<string, string> = { created: 'Contrato criado', sent: 'Link enviado ao signatário', viewed: 'Contrato visualizado', change_requested: 'Alteração solicitada', revised: 'Contrato revisado', signed: 'Contrato assinado' };
const W = 595.28, H = 841.89, M = 56, LW = W - M * 2, SIZE = 10.5, LH = 15;
const INK = rgb(0.04, 0.12, 0.35);

/** a fonte padrão só cobre Latin-1/WinAnsi: o que sobrar vira "?" (e nunca derruba a geração) */
const clean = (font: PDFFont, s: string) => {
  const set = new Set(font.getCharacterSet());
  return Array.from(s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/→/g, '->').replace(/\t/g, '  '), (c) => (set.has(c.codePointAt(0) as number) ? c : '?')).join('');
};
const wrap = (font: PDFFont, text: string, size: number, max: number): string[] => {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    if (!para.trim()) { out.push(''); continue; }
    let line = '';
    for (const w of para.split(/\s+/)) {
      const t = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(t, size) <= max) line = t;
      else {
        if (line) out.push(line);
        // palavra maior que a linha: quebra por caractere
        let rest = w;
        while (font.widthOfTextAtSize(rest, size) > max) {
          let n = rest.length;
          while (n > 1 && font.widthOfTextAtSize(rest.slice(0, n), size) > max) n--;
          out.push(rest.slice(0, n)); rest = rest.slice(n);
        }
        line = rest;
      }
    }
    out.push(line);
  }
  return out;
};
const brt = (iso: string) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium' }) + ' (Brasília)';
const brDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

type Fonts = { reg: PDFFont; bold: PDFFont; ital: PDFFont };
async function fonts(pdf: PDFDocument): Promise<Fonts> {
  return { reg: await pdf.embedFont(StandardFonts.Helvetica), bold: await pdf.embedFont(StandardFonts.HelveticaBold), ital: await pdf.embedFont(StandardFonts.HelveticaOblique) };
}

/** escritor de páginas A4 sequenciais (texto corrido) usado no contrato em texto e na trilha de auditoria */
function writer(pdf: PDFDocument, f: Fonts, a: Audit) {
  const s = { page: null as unknown as PDFPage, y: 0 };
  const footer = () => s.page.drawText(clean(f.reg, `Contrato ${a.number} · hash ${a.hash.slice(0, 16)}…`), { x: M, y: 28, size: 7.5, font: f.reg, color: rgb(0.45, 0.45, 0.45) });
  const fresh = () => { s.page = pdf.addPage([W, H]); s.y = H - M; };
  const ensure = (h: number) => { if (s.y - h < M) { footer(); fresh(); } };
  const para = (text: string, font: PDFFont, size: number, color = rgb(0.1, 0.1, 0.1), gap = 0) => {
    for (const l of wrap(font, clean(font, text), size, LW)) { ensure(size + 5); if (l) s.page.drawText(l, { x: M, y: s.y - size, size, font, color }); s.y -= size + (size > 11 ? 6 : LH - SIZE + 1.5); }
    s.y -= gap;
  };
  return { s, footer, fresh, ensure, para };
}

function auditPages(pdf: PDFDocument, f: Fonts, title: string, a: Audit, note: string, kind: 'text' | 'pdf') {
  const w = writer(pdf, f, a); w.fresh(); const { para } = w;
  para('Certificado de assinatura e trilha de auditoria', f.bold, 14, rgb(0, 0, 0), 6);
  const rows: [string, string][] = [
    ['Contrato', `${a.number} · ${title}`], ['Identificador', a.id], ['Signatário', `${a.name}${a.doc ? ` · ${a.doc}` : ''}`], ['E-mail', a.email],
    ['Método de assinatura', a.method === 'drawn' ? 'Desenhada na tela' : 'Nome digitado'], ['Data e hora', `${brt(a.signedAt)} · ${a.signedAt}`],
    ['Endereço IP', a.ip], ['Navegador', a.ua.slice(0, 160)],
    ...((a.witnesses ?? []).map((w, i) => [`Testemunha ${i + 1}`, `${w.name}${w.doc ? ` · ${w.doc}` : ''} · ${w.method === 'drawn' ? 'assinatura desenhada' : 'nome digitado'}`] as [string, string])),
    ...(kind === 'pdf' && a.docHash ? [['Impressão digital (SHA-256) do documento original', a.docHash] as [string, string]] : []),
    [kind === 'pdf' ? 'Impressão digital (SHA-256) do documento + dados preenchidos' : 'Impressão digital (SHA-256) do texto final', a.hash],
  ];
  for (const [k, v] of rows) { para(k, f.bold, 8.5, rgb(0.35, 0.35, 0.35)); para(v, f.reg, 10, rgb(0.05, 0.05, 0.05), 3); }
  w.s.y -= 6; para('Eventos', f.bold, 11, rgb(0, 0, 0), 2);
  for (const e of a.events) para(`${brt(e.t)}  ·  ${LABEL[e.kind] ?? e.kind}`, f.reg, 9.5);
  w.s.y -= 8;
  para(note, f.ital, 8.5, rgb(0.35, 0.35, 0.35));
  w.footer();
}

/** Contrato em texto + bloco de assinatura + trilha de auditoria. Retorna o PDF em bytes. */
export async function buildPdf(title: string, finalText: string, a: Audit, signaturePng?: Uint8Array): Promise<Uint8Array> {
  const pdf = await PDFDocument.create(); const f = await fonts(pdf);
  pdf.setTitle(clean(f.reg, title)); pdf.setAuthor('Behood Contratos'); pdf.setCreator('Behood Contratos · Feito por Michel Brotherhood');
  const w = writer(pdf, f, a); w.fresh(); const { s, para, ensure } = w;
  for (const raw of finalText.split('\n')) {
    if (raw.startsWith('# ')) para(raw.slice(2), f.bold, 14, rgb(0, 0, 0), 4);
    else if (raw.startsWith('## ')) para(raw.slice(3), f.bold, 11.5, rgb(0, 0, 0), 2);
    else para(raw, f.reg, SIZE);
  }
  // bloco de assinatura
  ensure(150); s.y -= 14;
  s.page.drawLine({ start: { x: M, y: s.y }, end: { x: W - M, y: s.y }, thickness: 0.6, color: rgb(0.7, 0.7, 0.7) }); s.y -= 20;
  para('Assinatura eletrônica', f.bold, 11, rgb(0, 0, 0), 4);
  if (signaturePng) {
    const img = await pdf.embedPng(signaturePng); const sc = img.scale(1); const k = Math.min(200 / sc.width, 70 / sc.height, 1);
    ensure(80); s.page.drawImage(img, { x: M, y: s.y - sc.height * k, width: sc.width * k, height: sc.height * k }); s.y -= sc.height * k + 6;
  } else { ensure(40); s.page.drawText(clean(f.ital, a.name), { x: M, y: s.y - 24, size: 22, font: f.ital, color: rgb(0.05, 0.15, 0.4) }); s.y -= 36; }
  para(`${a.name}${a.doc ? ` · ${a.doc}` : ''}`, f.reg, SIZE);
  para(`Assinado em ${brt(a.signedAt)}`, f.reg, SIZE);
  w.footer();
  auditPages(pdf, f, title, a, 'A impressão digital identifica de forma única o texto assinado, já com os campos preenchidos: qualquer alteração posterior muda o valor. Documento assinado eletronicamente por meio do Behood Contratos, com aceite expresso do signatário.', 'text');
  return pdf.save();
}

export class PdfInputError extends Error {}
/** valida o PDF importado: abre sem senha, até 40 páginas, sem rotação. Devolve as dimensões das páginas. */
export async function inspectPdf(bytes: Uint8Array): Promise<{ pages: number }> {
  let doc: PDFDocument;
  try { doc = await PDFDocument.load(bytes, { ignoreEncryption: false, updateMetadata: false }); }
  catch (e) { throw new PdfInputError(/encrypt/i.test(String(e)) ? 'PDF protegido por senha: remova a proteção e importe de novo' : 'não foi possível ler este PDF; exporte-o novamente e tente de novo'); }
  let n = 0, rot = false;
  try { n = doc.getPageCount(); rot = doc.getPages().some((p) => p.getRotation().angle % 360 !== 0); } catch { throw new PdfInputError('não foi possível ler as páginas deste PDF; exporte-o novamente e tente de novo'); }
  if (n < 1) throw new PdfInputError('PDF sem páginas');
  if (n > 40) throw new PdfInputError('PDF com mais de 40 páginas');
  if (rot) throw new PdfInputError('há páginas rotacionadas; gire-as e salve o PDF antes de importar');
  return { pages: n };
}

const initialsOf = (name: string) => { const p = name.trim().split(/\s+/).filter((w) => !/^(d[aeo]s?|e)$/i.test(w)); return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };

/** PDF original + dados e assinatura nas posições definidas + certificado/trilha ao final. */
export async function buildSignedFromPdf(orig: Uint8Array, title: string, fields: LField[], values: Record<string, string>, a: Audit, signaturePng?: Uint8Array, wit: { name: string; png?: Uint8Array }[] = []): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(orig, { updateMetadata: false }); const f = await fonts(pdf);
  pdf.setTitle(clean(f.reg, title)); pdf.setProducer('Behood Contratos'); pdf.setCreator('Behood Contratos · Feito por Michel Brotherhood');
  const pages = pdf.getPages(); const img = signaturePng ? await pdf.embedPng(signaturePng) : undefined;
  const wimg = await Promise.all(wit.map((w) => (w.png ? pdf.embedPng(w.png) : Promise.resolve(undefined))));
  const drawImg = (page: PDFPage, x: number, y: number, w: number, h: number, im = img) => {
    if (!im) return; const k = Math.min(w / im.width, h / im.height); const iw = im.width * k, ih = im.height * k;
    page.drawImage(im, { x: x + (w - iw) / 2, y: y + (h - ih) / 2, width: iw, height: ih });
  };
  const line = (page: PDFPage, text: string, font: PDFFont, x: number, y: number, w: number, h: number, maxSize: number) => {
    const t = clean(font, text); let size = Math.min(maxSize, Math.max(6, h * 0.64));
    while (size > 5 && font.widthOfTextAtSize(t, size) > w - 2) size -= 0.5;
    page.drawText(t, { x: x + 1, y: y + (h - size) / 2 + size * 0.18, size, font, color: INK });
  };
  for (const fl of fields) {
    const page = pages[fl.page]; if (!page) continue;
    const cb = page.getCropBox(); const x = cb.x + fl.x * cb.width, w = fl.w * cb.width, h = fl.h * cb.height, y = cb.y + cb.height - (fl.y + fl.h) * cb.height;
    if (fl.cover && (fl.type === 'date' || (fl.type === 'text' && (values[fl.key] ?? '') !== ''))) page.drawRectangle({ x: x - 1, y: y - 1, width: w + 2, height: h + 2, color: rgb(1, 1, 1) });
    if (fl.type === 'text') line(page, values[fl.key] ?? '', f.reg, x, y, w, h, 11);
    else if (fl.type === 'name') line(page, a.name, f.reg, x, y, w, h, 11);
    else if (fl.type === 'date') line(page, brDate(a.signedAt), f.reg, x, y, w, h, 11);
    else if (fl.type === 'witness') { const i = (fl.n ?? 1) - 1, wn = wit[i]; if (wn) { if (wimg[i]) drawImg(page, x, y, w, h, wimg[i]); else line(page, wn.name, f.ital, x, y, w, h, 22); } }
    else if (fl.type === 'initials') { if (img) drawImg(page, x, y, w, h); else line(page, initialsOf(a.name), f.ital, x, y, w, h, 16); }
    else if (fl.type === 'signature') { if (img) drawImg(page, x, y, w, h); else line(page, a.name, f.ital, x, y, w, h, 22); }
    else if (fl.type === 'note') {
      const text = clean(f.reg, values[fl.key] ?? ''); let size = 9.5, lines = wrap(f.reg, text, size, w - 4);
      while (lines.length * (size + 2) > h && size > 6) { size -= 0.5; lines = wrap(f.reg, text, size, w - 4); }
      const max = Math.max(1, Math.floor(h / (size + 2)));
      lines.slice(0, max).forEach((l, i) => { if (l) page.drawText(l, { x: x + 2, y: y + h - size - i * (size + 2) - 1, size, font: f.reg, color: INK }); });
    }
  }
  auditPages(pdf, f, title, a, 'A impressão digital identifica o documento original e os dados preenchidos: qualquer alteração posterior muda o valor. Documento assinado eletronicamente por meio do Behood Contratos, com aceite expresso do signatário.', 'pdf');
  return pdf.save();
}
