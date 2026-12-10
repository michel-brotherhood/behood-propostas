/* Feito por Michel Brotherhood */
// Contratos dentro do painel de propostas: link do cliente (preencher, pedir alteração, assinar),
// PDF selado e cópia por e-mail às duas partes. Mesmo login, mesmo banco, mesmo Worker.
import { buildPdf, buildSignedFromPdf, inspectPdf, PdfInputError, type LField } from './pdf';
import { smtpSend } from './smtp';

interface D1Res { meta?: { changes?: number } }
interface D1Stmt { bind(...v: unknown[]): D1Stmt; first<T = unknown>(): Promise<T | null>; all<T = unknown>(): Promise<{ results: T[] }>; run(): Promise<D1Res> }
interface D1 { prepare(q: string): D1Stmt }
export interface CEnv {
  DB: D1; RESEND_API_KEY?: string; RESEND_URL?: string; PUBLIC_BASE?: string;
  SMTP_PASS?: string; SMTP_USER?: string; SMTP_HOST?: string; SMTP_PORT?: string; SMTP_SECURE?: string;
  EMAIL_FROM: string; OWNER_EMAIL: string;
}
interface Ctx { waitUntil(p: Promise<unknown>): void }
type Env = CEnv;
type Row = {
  id: string; token: string; number: string; title: string; body: string; fields: string; values_json: string; client_name: string; client_email: string;
  kind: string; layout: string; status: string; version: number; comments: string; events: string; signer: string | null; pdf: string | null; hash: string | null;
  sent_client: number; sent_owner: number; signed_at: string | null; created_at: string; updated_at: string;
};
type Field = { key: string; label: string };
type Ev = { t: string; kind: string; ip?: string };
type Comment = { t: string; name: string; message: string; resolved: boolean };

const MAX_BODY = 600 * 1024, RETENTION_DAYS = 7, MAX_PDF = 1_000_000;
const enc = new TextEncoder();
const SEC: Record<string, string> = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' };
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...SEC } });
class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }
const now = () => new Date().toISOString();
async function readJson<T>(req: Request): Promise<T> {
  const t = await req.text(); if (t.length > MAX_BODY) throw new HttpError(413, 'conteúdo grande demais');
  try { return JSON.parse(t) as T; } catch { throw new HttpError(400, 'json inválido'); }
}
/** exige header custom e mesma origem (o cookie de sessão ainda é SameSite=Strict) */
function csrf(req: Request) {
  if (req.headers.get('x-requested-with') !== 'bh') throw new HttpError(403, 'requisição inválida');
  const o = req.headers.get('origin'); if (o && o !== new URL(req.url).origin) throw new HttpError(403, 'origem inválida');
}

/* ---------- utilidades ---------- */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const slug = (len: number) => Array.from(crypto.getRandomValues(new Uint8Array(len)), (b) => ALPHABET[b % ALPHABET.length]).join('');
const sha256 = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s))), (b) => b.toString(16).padStart(2, '0')).join('');
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const jparse = <T>(s: string | null, d: T): T => { try { return s ? (JSON.parse(s) as T) : d; } catch { return d; } };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** {{campo}} no texto vira campo preenchível; mantém o rótulo já editado */
export function parseFields(body: string, prev: Field[] = []): Field[] {
  const out: Field[] = []; const seen = new Set<string>();
  for (const m of body.matchAll(/\{\{\s*([^{}\n]{1,60}?)\s*\}\}/g)) {
    const label = m[1]; const key = fieldKey(label);
    if (!key || seen.has(key)) continue; seen.add(key);
    out.push({ key, label: prev.find((p) => p.key === key)?.label ?? label });
  }
  return out;
}
export const fieldKey = (label: string) => label.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
export function renderText(body: string, values: Record<string, string>): string {
  return body.replace(/\{\{\s*([^{}\n]{1,60}?)\s*\}\}/g, (_m, label: string) => values[fieldKey(label)] ?? '');
}
/* ---------- PDF importado: campos posicionados ---------- */
type Opts = { signOnly: boolean; witnesses: number };
type Layout = { pages: number; fields: LField[]; opts: Opts };
const cleanOpts = (o: unknown): Opts => { const x = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>; return { signOnly: x.signOnly === true, witnesses: Math.min(2, Math.max(0, Math.floor(Number(x.witnesses) || 0))) }; };
const getLayout = (raw: string | null): Layout => { const j = jparse<unknown>(raw, null); if (j && typeof j === 'object' && !Array.isArray(j)) { const o = j as Partial<Layout>; return { pages: Number(o.pages) || 0, fields: Array.isArray(o.fields) ? o.fields : [], opts: cleanOpts(o.opts) }; } return { pages: 0, fields: [], opts: cleanOpts(null) }; };
const FTYPES: LField['type'][] = ['text', 'note', 'date', 'name', 'initials', 'signature', 'witness'];
const DEFAULT_LABEL: Record<LField['type'], string> = { text: 'Campo', note: 'Observações', date: 'Data', name: 'Nome', initials: 'Rubrica', signature: 'Assinatura', witness: 'Testemunha' };
function cleanFields(raw: unknown, pages: number): LField[] {
  if (!Array.isArray(raw)) return [];
  const out: LField[] = []; const ids = new Set<string>(); const num = (v: unknown, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number(v) || 0));
  for (const r of raw.slice(0, 120) as Record<string, unknown>[]) {
    if (!r || typeof r !== 'object') continue;
    const type = FTYPES.find((t) => t === r.type); if (!type) continue;
    const page = Math.floor(num(r.page, 0, Math.max(0, pages - 1))), w = num(r.w, 0.02, 1), h = num(r.h, 0.012, 1), x = num(r.x, 0, 1 - w), y = num(r.y, 0, 1 - h);
    let id = str(r.id, 24).replace(/[^\w-]/g, '') || slug(8); if (ids.has(id)) id = slug(8); ids.add(id);
    const n = r.n === 2 ? 2 : 1; const label = str(r.label, 80) || (type === 'witness' ? `Testemunha ${n}` : DEFAULT_LABEL[type]);
    out.push({ id, type, ...(type === 'witness' ? { n } : {}), label, key: type === 'text' || type === 'note' ? fieldKey(label) || id : type === 'witness' ? `witness${n}` : type, page, x, y, w, h, req: r.req !== false, ...(r.cover === true ? { cover: true } : {}) });
  }
  return out;
}
const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const bytesToB64 = (bytes: Uint8Array) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const sha256b = async (b: Uint8Array) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', b)), (x) => x.toString(16).padStart(2, '0')).join('');
const pdfResponse = (b64: string) => new Response(b64ToBytes(b64), { headers: { 'content-type': 'application/pdf', 'content-disposition': 'inline; filename="contrato.pdf"', ...SEC } });
const dropDoc = (env: Env, id: string) => env.DB.prepare('DELETE FROM contract_docs WHERE contract_id = ?').bind(id).run();

const link = (req: Request, env: Env, token: string) => `${(env.PUBLIC_BASE ?? new URL(req.url).origin).replace(/\/$/, '')}/c/${token}`;

/* ---------- e-mail: SMTP da Titan (padrão) ou Resend ---------- */
const mailReady = (env: Env) => !!(env.SMTP_PASS || env.RESEND_API_KEY);
async function sendMail(env: Env, m: { to: string; subject: string; html: string; attach?: { filename: string; content: string }; replyTo?: string }): Promise<boolean> {
  try {
    if (env.SMTP_PASS) {
      const user = env.SMTP_USER || (env.EMAIL_FROM.match(/<([^>]+)>/)?.[1] ?? env.EMAIL_FROM);
      await smtpSend({ host: env.SMTP_HOST || 'smtp.titan.email', port: Number(env.SMTP_PORT) || 465, user, pass: env.SMTP_PASS, secure: env.SMTP_SECURE !== 'off' }, { from: env.EMAIL_FROM, to: m.to, replyTo: m.replyTo, subject: m.subject, html: m.html, attach: m.attach });
      return true;
    }
    if (!env.RESEND_API_KEY) return false;
    const r = await fetch(env.RESEND_URL || 'https://api.resend.com/emails', {
      method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ from: env.EMAIL_FROM, to: [m.to], subject: m.subject, html: m.html, ...(m.replyTo ? { reply_to: m.replyTo } : {}), ...(m.attach ? { attachments: [m.attach] } : {}) }),
    });
    return r.ok;
  } catch (e) { console.error('e-mail falhou:', e instanceof Error ? e.message : e); return false; }
}
const wrapMail = (inner: string) => `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111">${inner}<p style="color:#777;font-size:12px;margin-top:24px">Behood Contratos · behood.com.br</p></div>`;

/** Envia (ou reenvia) as cópias pendentes; quando as duas partes receberam, apaga o conteúdo do contrato. */
async function deliver(env: Env, id: string): Promise<'delivered' | 'failed'> {
  const r = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?').bind(id).first<Row>();
  if (!r || !r.pdf || (r.status !== 'signed' && r.status !== 'failed')) return r?.status === 'delivered' ? 'delivered' : 'failed';
  const attach = { filename: `${r.number}-${(r.title.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'contrato').slice(0, 50)}.pdf`, content: r.pdf };
  let c = r.sent_client === 1, o = r.sent_owner === 1;
  if (!c) c = await sendMail(env, { to: r.client_email, subject: `Contrato assinado · ${r.title}`, attach, replyTo: env.OWNER_EMAIL, html: wrapMail(`<p>Olá, ${esc(r.client_name || 'tudo bem')}!</p><p>Recebemos a sua assinatura no contrato <b>${esc(r.title)}</b> (${esc(r.number)}). Segue em anexo a sua cópia, com o certificado de assinatura. Guarde este e-mail: ele é o seu comprovante.</p>`) });
  if (!o) o = await sendMail(env, { to: env.OWNER_EMAIL, subject: `Assinado: ${r.title} · ${r.client_name}`, attach, html: wrapMail(`<p><b>${esc(r.client_name)}</b> assinou o contrato <b>${esc(r.title)}</b> (${esc(r.number)}). Cópia em anexo.</p>`) });
  if (c && o) {
    // entrega confirmada: fica só o registro mínimo (sem texto, sem e-mail, sem assinatura)
    await env.DB.prepare(`UPDATE contracts SET status='delivered', sent_client=1, sent_owner=1, body='', fields='[]', values_json='{}', comments='[]', events='[]', layout='[]', signer=NULL, pdf=NULL, client_email='', updated_at=? WHERE id=?`).bind(now(), id).run();
    await dropDoc(env, id);
    return 'delivered';
  }
  await env.DB.prepare(`UPDATE contracts SET status='failed', sent_client=?, sent_owner=?, updated_at=? WHERE id=?`).bind(c ? 1 : 0, o ? 1 : 0, now(), id).run();
  return 'failed';
}

/* ---------- visões ---------- */
const adminView = (r: Row, req: Request, env: Env) => ({
  id: r.id, number: r.number, title: r.title, kind: r.kind, layout: getLayout(r.layout), body: r.body, fields: jparse<Field[]>(r.fields, []), clientName: r.client_name, clientEmail: r.client_email,
  status: r.status, version: r.version, comments: jparse<Comment[]>(r.comments, []), link: link(req, env, r.token), hash: r.hash, signedAt: r.signed_at,
  sentClient: !!r.sent_client, sentOwner: !!r.sent_owner, createdAt: r.created_at, updatedAt: r.updated_at,
  events: jparse<Ev[]>(r.events, []).slice(-30),
});
const nextNumber = async (env: Env) => {
  const y = String(new Date().getFullYear()); const k = `seq-${y}`;
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1').bind(k, '1').run();
  const v = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(k).first<{ value: string }>();
  return `CT-${y}-${String(Number(v?.value ?? 1)).padStart(3, '0')}`;
};
const addEvent = (events: string, kind: string, ip?: string) => { const e = jparse<Ev[]>(events, []); e.push({ t: now(), kind, ...(ip ? { ip } : {}) }); return JSON.stringify(e.slice(-80)); };


/** `admin` vem do login do painel (cookie bh_s), checado no index.ts; as rotas /api/sign/* são públicas. */
export async function contractsApi(req: Request, env: Env, ctx: Ctx, url: URL, admin: boolean): Promise<Response> {
  try { return await route(req, env, ctx, url, admin); }
  catch (e) { if (e instanceof HttpError) return json({ error: e.message }, e.status); console.error(e); return json({ error: 'erro interno' }, 500); }
}
async function route(req: Request, env: Env, ctx: Ctx, url: URL, admin: boolean): Promise<Response> {
  const path = url.pathname.replace(/\/+$/, ''), method = req.method;
  const ip = req.headers.get('cf-connecting-ip') ?? 'local', ua = (req.headers.get('user-agent') ?? '').slice(0, 200);
  const csrfPublic = csrf;

  /* ---------- público: assinatura ---------- */
  const pub = path.match(/^\/api\/sign\/([a-z0-9]{16,40})(\/(change|sign|pdf))?$/);
  if (pub) {
    const row = await env.DB.prepare('SELECT * FROM contracts WHERE token = ?').bind(pub[1]).first<Row>();
    if (!row || row.status === 'draft' || row.status === 'expired') throw new HttpError(404, 'contrato não encontrado');
    const done = ['signed', 'delivered', 'failed'].includes(row.status);
    if (!pub[3]) {
      if (method !== 'GET') throw new HttpError(405, 'método não permitido');
      if (!done && !admin) {
        const ev = jparse<Ev[]>(row.events, []);
        if (ev.filter((e) => e.kind === 'viewed').length < 20) ctx.waitUntil(env.DB.prepare('UPDATE contracts SET events = ? WHERE id = ?').bind(addEvent(row.events, 'viewed', ip), row.id).run());
      }
      if (done) return json({ done: true, title: row.title, number: row.number, signedAt: row.signed_at });
      return json({ done: false, title: row.title, number: row.number, kind: row.kind, preview: admin, layout: row.kind === 'pdf' ? getLayout(row.layout) : undefined, body: row.body, fields: jparse<Field[]>(row.fields, []), values: jparse<Record<string, string>>(row.values_json, {}), version: row.version, status: row.status, clientName: row.client_name });
    }
    if (pub[3] === 'pdf') {
      if (method !== 'GET') throw new HttpError(405, 'método não permitido');
      if (done || row.kind !== 'pdf') throw new HttpError(404, 'documento não encontrado');
      const d = await env.DB.prepare('SELECT pdf FROM contract_docs WHERE contract_id = ?').bind(row.id).first<{ pdf: string }>();
      if (!d) throw new HttpError(404, 'documento não encontrado');
      return pdfResponse(d.pdf);
    }
    if (method !== 'POST') throw new HttpError(405, 'método não permitido');
    csrfPublic(req);
    if (done) throw new HttpError(409, 'este contrato já foi assinado');
    if (pub[3] === 'change') {
      const b = await readJson<{ message?: unknown; name?: unknown }>(req);
      const message = str(b.message, 2000); if (message.length < 3) throw new HttpError(400, 'descreva a alteração desejada');
      const cm = jparse<Comment[]>(row.comments, []); cm.push({ t: now(), name: str(b.name, 120) || row.client_name, message, resolved: false });
      await env.DB.prepare("UPDATE contracts SET comments = ?, status = 'changes', events = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(cm.slice(-40)), addEvent(row.events, 'change_requested', ip), now(), row.id).run();
      ctx.waitUntil(sendMail(env, { to: env.OWNER_EMAIL, subject: `Alteração solicitada: ${row.title}`, html: wrapMail(`<p><b>${esc(row.client_name)}</b> pediu uma alteração no contrato <b>${esc(row.title)}</b> (${esc(row.number)}):</p><blockquote>${esc(message)}</blockquote><p>Abra o painel, ajuste o texto e reenvie o link.</p>`) }));
      return json({ ok: true });
    }
    // assinar
    if (row.status === 'changes') throw new HttpError(409, 'há um pedido de alteração em análise; aguarde a revisão');
    const b = await readJson<{ version?: unknown; name?: unknown; doc?: unknown; values?: unknown; method?: unknown; image?: unknown; consent?: unknown; witnesses?: unknown }>(req);
    if (b.version !== row.version) throw new HttpError(409, 'o contrato foi atualizado; recarregue a página');
    const name = str(b.name, 120), doc = str(b.doc, 40);
    if (name.length < 3) throw new HttpError(400, 'informe o nome completo');
    if (b.consent !== true) throw new HttpError(400, 'confirme que leu e concorda com o contrato');
    const isPdf = row.kind === 'pdf'; const lay = getLayout(row.layout);
    const vin = (b.values && typeof b.values === 'object' ? b.values : {}) as Record<string, unknown>;
    const values: Record<string, string> = {};
    if (isPdf) {
      if (!lay.fields.some((f) => f.type === 'signature')) throw new HttpError(409, 'o contrato não tem campo de assinatura; peça um novo link');
      for (const f of lay.fields) {
        if ((f.type !== 'text' && f.type !== 'note') || f.key in values || lay.opts.signOnly) continue;
        const v = str(vin[f.key], f.type === 'note' ? 1000 : 200);
        if (!v && lay.fields.some((o) => o.key === f.key && o.req)) throw new HttpError(400, `preencha: ${f.label}`);
        values[f.key] = v;
      }
    } else for (const f of jparse<Field[]>(row.fields, [])) { const v = str(vin[f.key], 500); if (!v) throw new HttpError(400, `preencha: ${f.label}`); values[f.key] = v; }
    const methodSig = b.method === 'drawn' ? 'drawn' : 'typed'; let png: Uint8Array | undefined;
    if (methodSig === 'drawn') {
      const img = typeof b.image === 'string' ? b.image : '';
      if (!img.startsWith('data:image/png;base64,') || img.length > 300_000) throw new HttpError(400, 'assinatura inválida');
      try { png = Uint8Array.from(atob(img.slice(22)), (c) => c.charCodeAt(0)); } catch { throw new HttpError(400, 'assinatura inválida'); }
    }
    const wit: { name: string; doc: string; method: string; png?: Uint8Array }[] = [];
    if (isPdf) {
      const wl = Array.isArray(b.witnesses) ? (b.witnesses as Record<string, unknown>[]) : [];
      for (let n = 0; n < lay.opts.witnesses; n++) {
        const w = wl[n] ?? {}; const wn = str(w.name, 120); if (wn.length < 3) throw new HttpError(400, `informe o nome da testemunha ${n + 1}`);
        const m = w.method === 'drawn' ? 'drawn' : 'typed'; let wp: Uint8Array | undefined;
        if (m === 'drawn') { const im = typeof w.image === 'string' ? w.image : ''; if (!im.startsWith('data:image/png;base64,') || im.length > 300_000) throw new HttpError(400, `assinatura da testemunha ${n + 1} inválida`); try { wp = b64ToBytes(im.slice(22)); } catch { throw new HttpError(400, `assinatura da testemunha ${n + 1} inválida`); } }
        wit.push({ name: wn, doc: str(w.doc, 40), method: m, png: wp });
      }
    }
    const signedAt = now(); const events = jparse<Ev[]>(addEvent(row.events, 'signed', ip), []);
    let hash: string, pdfB64: string;
    try {
      if (isPdf) {
        const d = await env.DB.prepare('SELECT pdf, sha FROM contract_docs WHERE contract_id = ?').bind(row.id).first<{ pdf: string; sha: string }>();
        if (!d) throw new HttpError(409, 'documento indisponível; peça um novo link');
        hash = await sha256(`${row.title}\n${d.sha}\n${JSON.stringify(Object.entries(values).sort())}\n${name}\n${JSON.stringify(wit.map((w) => [w.name, w.doc]))}`);
        const bytes = await buildSignedFromPdf(b64ToBytes(d.pdf), row.title, lay.fields, values, { id: row.id, number: row.number, hash, docHash: d.sha, signedAt, name, doc, email: row.client_email, ip, ua, method: methodSig, events, witnesses: wit.map(({ name: wn, doc: wd, method: wm }) => ({ name: wn, doc: wd, method: wm })) }, png, wit);
        pdfB64 = bytesToB64(bytes);
      } else {
        const finalText = renderText(row.body, values);
        hash = await sha256(`${row.title}\n\n${finalText}`);
        pdfB64 = bytesToB64(await buildPdf(row.title, finalText, { id: row.id, number: row.number, hash, signedAt, name, doc, email: row.client_email, ip, ua, method: methodSig, events }, png));
      }
    } catch (e) { if (e instanceof HttpError) throw e; console.error(e); throw new HttpError(500, 'não foi possível gerar o PDF; tente novamente'); }
    const res = await env.DB.prepare("UPDATE contracts SET status='signed', values_json=?, signer=?, pdf=?, hash=?, signed_at=?, events=?, updated_at=? WHERE id=? AND status='sent' AND version=?")
      .bind(JSON.stringify(values), JSON.stringify({ name, doc, method: methodSig, ip }), pdfB64, hash, signedAt, JSON.stringify(events), signedAt, row.id, row.version).run();
    if ((res.meta?.changes ?? 0) !== 1) throw new HttpError(409, 'o contrato mudou durante a assinatura; recarregue a página');
    const out = await deliver(env, row.id);
    return json({ ok: true, delivered: out === 'delivered', hash, signedAt });
  }

  /* ---------- só o dono ---------- */
  if (!admin) return json({ error: 'não autenticado' }, 401);
  if (method !== 'GET') csrf(req);
  if (path === '/api/contracts/status') return json({ ok: true, mail: mailReady(env), owner: env.OWNER_EMAIL });

  if (path === '/api/contracts' && method === 'GET') {
    const { results } = await env.DB.prepare('SELECT * FROM contracts ORDER BY updated_at DESC LIMIT 300').all<Row>();
    return json({ items: results.map((r) => adminView(r, req, env)) });
  }
  if (path === '/api/contracts' && method === 'POST') {
    const b = await readJson<{ title?: unknown; body?: unknown; clientName?: unknown; clientEmail?: unknown; kind?: unknown }>(req);
    const isPdf = b.kind === 'pdf';
    const title = str(b.title, 160), body = isPdf ? '' : typeof b.body === 'string' ? b.body.slice(0, 200_000) : '';
    if (!title || (!isPdf && body.trim().length < 20)) throw new HttpError(400, 'informe o título e o texto do contrato');
    const ts = now(), id = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO contracts (id, token, number, title, body, fields, kind, layout, client_name, client_email, events, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, slug(24), await nextNumber(env), title, body, JSON.stringify(parseFields(body)), isPdf ? 'pdf' : 'text', JSON.stringify({ pages: 0, fields: [], opts: cleanOpts(null) }), str(b.clientName, 120), str(b.clientEmail, 160), addEvent('[]', 'created'), ts, ts).run();
    const r = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?').bind(id).first<Row>();
    return json({ contract: adminView(r as Row, req, env) });
  }
  const one = path.match(/^\/api\/contracts\/([\w-]{36})(\/(send|resolve|resend|pdf))?$/);
  if (one) {
    const id = one[1];
    const cur = await env.DB.prepare('SELECT * FROM contracts WHERE id = ?').bind(id).first<Row>();
    if (!cur) throw new HttpError(404, 'contrato não encontrado');
    const reply = async () => json({ contract: adminView((await env.DB.prepare('SELECT * FROM contracts WHERE id = ?').bind(id).first<Row>()) as Row, req, env) });
    const locked = ['signed', 'delivered', 'failed', 'expired'].includes(cur.status);
    if (!one[3]) {
      if (method === 'GET') return reply();
      if (method === 'DELETE') { await env.DB.prepare('DELETE FROM contracts WHERE id = ?').bind(id).run(); await dropDoc(env, id); return json({ ok: true }); }
      if (method === 'PUT') {
        if (locked) throw new HttpError(409, 'contrato já assinado não pode ser editado');
        const b = await readJson<{ title?: unknown; body?: unknown; clientName?: unknown; clientEmail?: unknown; fields?: unknown; layout?: unknown }>(req);
        if (cur.kind === 'pdf') {
          const title = str(b.title, 160); if (!title) throw new HttpError(400, 'informe o título do contrato');
          const lay = getLayout(cur.layout); const lb = (b.layout && typeof b.layout === 'object' ? b.layout : {}) as { fields?: unknown; opts?: unknown };
          const fields = 'fields' in lb ? cleanFields(lb.fields, lay.pages) : lay.fields; const opts = 'opts' in lb ? cleanOpts(lb.opts) : lay.opts;
          const changed = title !== cur.title || JSON.stringify(fields) !== JSON.stringify(lay.fields) || JSON.stringify(opts) !== JSON.stringify(lay.opts);
          const bump = changed && cur.status !== 'draft'; const resolvedP = JSON.stringify(jparse<Comment[]>(cur.comments, []).map((c) => ({ ...c, resolved: true })));
          await env.DB.prepare('UPDATE contracts SET title=?, layout=?, client_name=?, client_email=?, version=version+?, status=?, comments=?, events=?, updated_at=? WHERE id=?')
            .bind(title, JSON.stringify({ pages: lay.pages, fields, opts }), str(b.clientName, 120), str(b.clientEmail, 160), bump ? 1 : 0, changed && cur.status === 'changes' ? 'sent' : cur.status, changed && cur.status === 'changes' ? resolvedP : cur.comments, bump ? addEvent(cur.events, 'revised') : cur.events, now(), id).run();
          return reply();
        }
        const title = str(b.title, 160), body = typeof b.body === 'string' ? b.body.slice(0, 200_000) : '';
        if (!title || body.trim().length < 20) throw new HttpError(400, 'informe o título e o texto do contrato');
        const labels = Array.isArray(b.fields) ? (b.fields as Field[]).filter((f) => f && typeof f.key === 'string' && typeof f.label === 'string').map((f) => ({ key: f.key, label: f.label.slice(0, 80) })) : jparse<Field[]>(cur.fields, []);
        const changedText = body !== cur.body || title !== cur.title;
        // texto mudou depois de enviado: nova versão (o cliente precisa recarregar) e o pedido de alteração passa a "atendido"
        const resolved = JSON.stringify(jparse<Comment[]>(cur.comments, []).map((c) => ({ ...c, resolved: true })));
        await env.DB.prepare('UPDATE contracts SET title=?, body=?, fields=?, client_name=?, client_email=?, version=version+?, status=?, comments=?, events=?, updated_at=? WHERE id=?')
          .bind(title, body, JSON.stringify(parseFields(body, labels)), str(b.clientName, 120), str(b.clientEmail, 160), changedText && cur.status !== 'draft' ? 1 : 0,
            changedText && cur.status === 'changes' ? 'sent' : cur.status, changedText && cur.status === 'changes' ? resolved : cur.comments, changedText && cur.status !== 'draft' ? addEvent(cur.events, 'revised') : cur.events, now(), id).run();
        return reply();
      }
      throw new HttpError(405, 'método não permitido');
    }
    if (one[3] === 'pdf') {
      if (cur.kind !== 'pdf') throw new HttpError(409, 'este contrato não é um PDF importado');
      if (method === 'GET') {
        const d = await env.DB.prepare('SELECT pdf FROM contract_docs WHERE contract_id = ?').bind(id).first<{ pdf: string }>();
        if (!d) throw new HttpError(404, 'documento não encontrado'); return pdfResponse(d.pdf);
      }
      if (method !== 'PUT') throw new HttpError(405, 'método não permitido');
      if (locked) throw new HttpError(409, 'contrato já assinado');
      if (Number(req.headers.get('content-length') ?? 0) > MAX_PDF + 4096) throw new HttpError(413, 'PDF acima de 1 MB: comprima o arquivo e tente de novo');
      const buf = new Uint8Array(await req.arrayBuffer());
      if (buf.length > MAX_PDF) throw new HttpError(413, 'PDF acima de 1 MB: comprima o arquivo e tente de novo');
      if (String.fromCharCode(...buf.subarray(0, 5)) !== '%PDF-') throw new HttpError(400, 'o arquivo não é um PDF');
      let info: { pages: number };
      try { info = await inspectPdf(buf); } catch (e) { if (e instanceof PdfInputError) throw new HttpError(422, e.message); throw e; }
      const ts = now();
      await env.DB.prepare('INSERT INTO contract_docs (contract_id, pdf, sha, pages, size, created_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(contract_id) DO UPDATE SET pdf=excluded.pdf, sha=excluded.sha, pages=excluded.pages, size=excluded.size, created_at=excluded.created_at')
        .bind(id, bytesToB64(buf), await sha256b(buf), info.pages, buf.length, ts).run();
      await env.DB.prepare('UPDATE contracts SET layout=?, version=version+?, events=?, updated_at=? WHERE id=?')
        .bind(JSON.stringify({ pages: info.pages, fields: [], opts: getLayout(cur.layout).opts }), cur.status !== 'draft' ? 1 : 0, cur.status !== 'draft' ? addEvent(cur.events, 'revised') : cur.events, ts, id).run();
      return reply();
    }
    if (method !== 'POST') throw new HttpError(405, 'método não permitido');
    if (one[3] === 'send') {
      if (locked) throw new HttpError(409, 'contrato já assinado');
      if (cur.kind === 'pdf') {
        const l = getLayout(cur.layout);
        if (!l.pages) throw new HttpError(422, 'importe o PDF antes de enviar');
        if (!l.fields.some((f) => f.type === 'signature')) throw new HttpError(422, 'posicione ao menos um campo de assinatura no documento');
        for (let n = 1; n <= l.opts.witnesses; n++) if (!l.fields.some((f) => f.type === 'witness' && f.n === n)) throw new HttpError(422, `posicione o campo da testemunha ${n} no documento`);
      }
      const b = await readJson<{ email?: unknown }>(req);
      if (!EMAIL_RE.test(cur.client_email)) throw new HttpError(422, 'informe um e-mail válido do cliente antes de enviar');
      await env.DB.prepare("UPDATE contracts SET status = CASE WHEN status='draft' THEN 'sent' ELSE status END, events = ?, updated_at = ? WHERE id = ?").bind(addEvent(cur.events, 'sent'), now(), id).run();
      let mailed: boolean | null = null;
      if (b.email === true) mailed = await sendMail(env, { to: cur.client_email, subject: `Contrato para assinatura · ${cur.title}`, replyTo: env.OWNER_EMAIL, html: wrapMail(`<p>Olá, ${esc(cur.client_name || 'tudo bem')}!</p><p>O contrato <b>${esc(cur.title)}</b> está pronto para você preencher e assinar:</p><p><a href="${esc(link(req, env, cur.token))}" style="background:#0b6b8f;color:#fff;padding:10px 18px;text-decoration:none;border-radius:4px">Abrir contrato</a></p><p>Se precisar de algum ajuste, você pode pedir a alteração na própria página.</p>`) });
      const res = await reply(); const j = (await res.json()) as object;
      return json({ ...j, mailed });
    }
    if (one[3] === 'resolve') {
      if (locked) throw new HttpError(409, 'contrato já assinado');
      await env.DB.prepare("UPDATE contracts SET comments = ?, status = CASE WHEN status='changes' THEN 'sent' ELSE status END, updated_at = ? WHERE id = ?").bind(JSON.stringify(jparse<Comment[]>(cur.comments, []).map((c) => ({ ...c, resolved: true }))), now(), id).run();
      return reply();
    }
    if (one[3] === 'resend') {
      if (cur.status !== 'failed') throw new HttpError(409, 'não há envio pendente');
      const out = await deliver(env, id); const res = await reply(); const j = (await res.json()) as object;
      return json({ ...j, delivered: out === 'delivered' });
    }
  }
  return json({ error: 'rota não encontrada' }, 404);
}

/** diário: reenvia cópias pendentes e apaga o que passou de 7 dias sem entrega */
export async function contractsCron(env: Env): Promise<void> {
      const { results } = await env.DB.prepare("SELECT id, signed_at FROM contracts WHERE status = 'failed'").all<{ id: string; signed_at: string }>();
      for (const r of results) {
        if ((await deliver(env, r.id)) === 'delivered') continue;
        if (Date.now() - new Date(r.signed_at).getTime() > RETENTION_DAYS * 864e5) {
          await env.DB.prepare(`UPDATE contracts SET status='expired', body='', fields='[]', values_json='{}', comments='[]', events='[]', layout='[]', signer=NULL, pdf=NULL, client_email='', updated_at=? WHERE id=?`).bind(now(), r.id).run();
          await dropDoc(env, r.id);
        }
      }
}
