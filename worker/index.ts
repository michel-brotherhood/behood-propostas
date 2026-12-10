/* Feito por Michel Brotherhood */
// Worker: API do painel (login, propostas, publicação, métricas) + rota pública /p/<slug>.
import { BUILD } from '../lib/build';
import { DEFAULT_CATALOG } from '../lib/catalog';
import { validate } from '../lib/engine';
import type { Proposal } from '../lib/types';
import { contractsApi, contractsCron, type CEnv } from './contracts';

// Tipos mínimos (evita depender de @cloudflare/workers-types)
interface D1Stmt { bind(...v: unknown[]): D1Stmt; first<T = unknown>(): Promise<T | null>; all<T = unknown>(): Promise<{ results: T[] }>; run(): Promise<unknown> }
interface D1 { prepare(q: string): D1Stmt; batch(s: D1Stmt[]): Promise<unknown> }
interface Env extends Omit<CEnv, 'DB'> { DB: D1; ASSETS: { fetch(r: Request): Promise<Response> }; ADMIN_PASSWORD?: string; SESSION_SECRET?: string }
interface Ctx { waitUntil(p: Promise<unknown>): void }

const COOKIE = 'bh_s';
const SESSION_DAYS = 7;
const MAX_BODY = 512 * 1024;
const enc = new TextEncoder();

const SEC: Record<string, string> = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
};
const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...SEC, ...extra } });

/* ---------- sessão (cookie HMAC, HttpOnly) ---------- */
const b64u = (buf: ArrayBuffer | Uint8Array) => {
  let s = '';
  new Uint8Array(buf).forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
async function hmac(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
/** comparação em tempo constante: compara os HMACs de ambos, não as strings */
async function safeEqual(secret: string, a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([hmac(secret, a), hmac(secret, b)]);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return d === 0;
}
const readCookie = (req: Request, name: string) =>
  (req.headers.get('cookie') ?? '').split(/;\s*/).map((c) => c.split('=')).find(([k]) => k === name)?.[1];

async function isAdmin(req: Request, env: Env): Promise<boolean> {
  if (!env.SESSION_SECRET) return false;
  const tok = readCookie(req, COOKIE);
  if (!tok) return false;
  const [payload, sig] = tok.split('.');
  if (!payload || !sig) return false;
  if (!(await safeEqual(env.SESSION_SECRET, sig, await hmac(env.SESSION_SECRET, payload)))) return false;
  const exp = Number(payload);
  return Number.isFinite(exp) && exp > Date.now();
}
async function sessionCookie(env: Env, https: boolean): Promise<string> {
  const exp = String(Date.now() + SESSION_DAYS * 864e5);
  const sig = await hmac(env.SESSION_SECRET as string, exp);
  return `${COOKIE}=${exp}.${sig}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${https ? '; Secure' : ''}`;
}
const clearCookie = (https: boolean) => `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${https ? '; Secure' : ''}`;

/* ---------- utilidades ---------- */
const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // sem caracteres ambíguos
function newSlug(len = 10): string {
  const r = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(r, (b) => ALPHABET[b % ALPHABET.length]).join('');
}
const now = () => new Date().toISOString();
/** compara só o conteúdo (ignora updatedAt/status) para saber se há alteração não publicada */
const content = (raw: string) => {
  try { const o = JSON.parse(raw); delete o.updatedAt; delete o.status; return JSON.stringify(o); } catch { return raw; }
};
async function readJson(req: Request): Promise<unknown> {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new HttpError(413, 'payload grande demais');
  try { return JSON.parse(text); } catch { throw new HttpError(400, 'json inválido'); }
}
class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }
const isProposal = (x: unknown): x is Proposal => {
  const p = x as Proposal;
  return !!p && typeof p.id === 'string' && /^[\w-]{3,64}$/.test(p.id) && Array.isArray(p.items) && Array.isArray(p.phases) && !!p.client && typeof p.number === 'string';
};
/** versão pública: sem briefing nem verba informada */
const toPublic = (p: Proposal): Proposal => ({ ...p, briefing: '', budgetHint: { min: null, max: null }, pricesReviewed: true, status: 'enviada' });

type Row = { id: string; slug: string; data: string; published_data: string | null; published_at: string | null; created_at: string; updated_at: string; views: number; last_view: string | null; accepts: number };
const meta = (r: Row) => ({
  slug: r.slug,
  published: r.published_data !== null,
  publishedAt: r.published_at,
  dirty: r.published_data !== null && content(r.published_data) !== content(r.data),
  views: r.views,
  lastView: r.last_view,
  accepts: r.accepts,
});
const SELECT = `SELECT p.id, p.slug, p.data, p.published_data, p.published_at, p.created_at, p.updated_at,
  (SELECT COUNT(*) FROM events e WHERE e.proposal_id = p.id AND e.kind = 'view') AS views,
  (SELECT MAX(ts) FROM events e WHERE e.proposal_id = p.id AND e.kind = 'view') AS last_view,
  (SELECT COUNT(*) FROM events e WHERE e.proposal_id = p.id AND e.kind = 'accept') AS accepts
  FROM proposals p`;

/* ---------- roteamento ---------- */
export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, env, ctx, url);
      if (url.pathname.startsWith('/p/')) return await publicPage(req, env, url);
      if (url.pathname.startsWith('/c/')) return await contractPage(req, env, url);
      return env.ASSETS.fetch(req);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'erro interno' }, 500);
    }
  },
  /** diário: reenvio das cópias de contratos pendentes */
  async scheduled(_e: unknown, env: Env, ctx: Ctx) { ctx.waitUntil(contractsCron(env as unknown as CEnv)); },
};

/** /c/<token>: página de assinatura do cliente (HTML estático; os dados vêm de /api/sign/<token>) */
async function contractPage(req: Request, env: Env, url: URL): Promise<Response> {
  if (req.method !== 'GET') return new Response('Method Not Allowed', { status: 405 });
  const res = await env.ASSETS.fetch(new Request(new URL('/c/', url), { method: 'GET' }));
  const h = new Headers(res.headers);
  Object.entries(SEC).forEach(([k, v]) => h.set(k, v));
  h.set('x-frame-options', 'DENY');
  // pdf.js (mesma origem) precisa de worker, fontes do PDF e wasm opcional (imagens JPX/JBIG2)
  h.set('content-security-policy', "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; img-src 'self' data: blob:; font-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'");
  return new Response(res.body, { status: res.status, headers: h });
}

/** /p/<slug> devolve o shell do app; o cliente busca os dados em /api/public/<slug> */
async function publicPage(req: Request, env: Env, url: URL): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method Not Allowed', { status: 405 });
  const res = await env.ASSETS.fetch(new Request(new URL('/', url), { method: 'GET' }));
  const h = new Headers(res.headers);
  Object.entries(SEC).forEach(([k, v]) => h.set(k, v));
  h.set('x-frame-options', 'DENY');
  return new Response(res.body, { status: 200, headers: h });
}

async function api(req: Request, env: Env, ctx: Ctx, url: URL): Promise<Response> {
  const path = url.pathname.replace(/\/+$/, '');
  const method = req.method;
  const https = url.protocol === 'https:';

  /* diagnóstico: qual versão este endereço está servindo (sem dados sensíveis) */
  if (path === '/api/version' && method === 'GET') return json({ worker: 'propostas-behood', build: BUILD });

  /* contratos: assinatura pública do cliente */
  if (path.startsWith('/api/sign/')) return contractsApi(req, env as unknown as CEnv, ctx, url, req.method === 'GET' && (await isAdmin(req, env)));

  /* públicas */
  const pub = path.match(/^\/api\/public\/([a-z0-9]{6,32})(\/event)?$/);
  if (pub) {
    const slug = pub[1];
    const row = await env.DB.prepare('SELECT id, published_data FROM proposals WHERE slug = ?').bind(slug).first<{ id: string; published_data: string | null }>();
    if (!row || !row.published_data) return json({ error: 'não encontrada' }, 404);
    if (pub[2]) {
      if (method !== 'POST') throw new HttpError(405, 'método não permitido');
      const body = (await readJson(req).catch(() => ({}))) as { kind?: string };
      if (body.kind === 'accept' && !(await isAdmin(req, env))) {
        await env.DB.prepare('INSERT INTO events (proposal_id, kind, ts) VALUES (?, ?, ?)').bind(row.id, 'accept', now()).run();
      }
      return json({ ok: true });
    }
    if (method !== 'GET') throw new HttpError(405, 'método não permitido');
    // visualizações do dono (preview logado) não entram na métrica
    if (!(await isAdmin(req, env))) ctx.waitUntil(env.DB.prepare('INSERT INTO events (proposal_id, kind, ts) VALUES (?, ?, ?)').bind(row.id, 'view', now()).run());
    return json({ proposal: toPublic(JSON.parse(row.published_data) as Proposal) });
  }

  /* login / logout */
  if (path === '/api/login' && method === 'POST') {
    csrf(req);
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return json({ error: 'servidor sem ADMIN_PASSWORD/SESSION_SECRET configurados' }, 503);
    const ip = req.headers.get('cf-connecting-ip') ?? 'local';
    const since = Date.now() - 15 * 60e3;
    const tries = await env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND ts > ?').bind(ip, since).first<{ n: number }>();
    if ((tries?.n ?? 0) >= 8) return json({ error: 'muitas tentativas, aguarde 15 minutos' }, 429);
    const body = (await readJson(req)) as { password?: unknown };
    const ok = typeof body.password === 'string' && (await safeEqual(env.SESSION_SECRET, body.password, env.ADMIN_PASSWORD));
    if (!ok) {
      await env.DB.prepare('INSERT INTO login_attempts (ip, ts) VALUES (?, ?)').bind(ip, Date.now()).run();
      return json({ error: 'senha incorreta' }, 401);
    }
    await env.DB.prepare('DELETE FROM login_attempts WHERE ip = ? OR ts < ?').bind(ip, since).run();
    return json({ ok: true }, 200, { 'set-cookie': await sessionCookie(env, https) });
  }
  if (path === '/api/logout' && method === 'POST') {
    csrf(req);
    return json({ ok: true }, 200, { 'set-cookie': clearCookie(https) });
  }

  /* daqui para baixo: só o dono */
  if (!(await isAdmin(req, env))) return json({ error: 'não autenticado' }, 401);
  if (method !== 'GET') csrf(req);

  if (path === '/api/me' && method === 'GET') return json({ ok: true });
  if (path.startsWith('/api/contracts')) return contractsApi(req, env as unknown as CEnv, ctx, url, true);

  if (path === '/api/proposals' && method === 'GET') {
    const { results } = await env.DB.prepare(`${SELECT} ORDER BY p.updated_at DESC`).all<Row>();
    return json({ items: results.map((r) => ({ proposal: JSON.parse(r.data), meta: meta(r) })) });
  }

  const one = path.match(/^\/api\/proposals\/([\w-]{3,64})(\/publish)?$/);
  if (one) {
    const id = one[1];
    if (one[2]) {
      if (method !== 'POST') throw new HttpError(405, 'método não permitido');
      const body = (await readJson(req)) as { action?: string };
      const cur = await env.DB.prepare(`${SELECT} WHERE p.id = ?`).bind(id).first<Row>();
      if (!cur) throw new HttpError(404, 'não encontrada');
      if (body.action === 'publish') {
        const p = JSON.parse(cur.data) as Proposal;
        const errs = validate(p, DEFAULT_CATALOG).filter((i) => i.level === 'error');
        if (errs.length) return json({ error: 'pendências no checklist', issues: errs.map((e) => e.msg) }, 422);
        await env.DB.prepare('UPDATE proposals SET published_data = data, published_at = COALESCE(published_at, ?) WHERE id = ?').bind(now(), id).run();
      } else if (body.action === 'unpublish') {
        await env.DB.prepare('UPDATE proposals SET published_data = NULL WHERE id = ?').bind(id).run();
      } else throw new HttpError(400, 'ação inválida');
      const r = await env.DB.prepare(`${SELECT} WHERE p.id = ?`).bind(id).first<Row>();
      return json({ meta: meta(r as Row) });
    }
    if (method === 'PUT') {
      const body = await readJson(req);
      if (!isProposal(body) || body.id !== id) throw new HttpError(400, 'proposta inválida');
      const ts = now();
      const data = JSON.stringify(body);
      const exists = await env.DB.prepare('SELECT 1 AS x FROM proposals WHERE id = ?').bind(id).first();
      if (exists) await env.DB.prepare('UPDATE proposals SET data = ?, updated_at = ? WHERE id = ?').bind(data, ts, id).run();
      else await env.DB.prepare('INSERT INTO proposals (id, slug, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)').bind(id, newSlug(), data, ts, ts).run();
      const r = await env.DB.prepare(`${SELECT} WHERE p.id = ?`).bind(id).first<Row>();
      return json({ meta: meta(r as Row) });
    }
    if (method === 'DELETE') {
      await env.DB.batch([
        env.DB.prepare('DELETE FROM events WHERE proposal_id = ?').bind(id),
        env.DB.prepare('DELETE FROM proposals WHERE id = ?').bind(id),
      ]);
      return json({ ok: true });
    }
    throw new HttpError(405, 'método não permitido');
  }

  if (path === '/api/catalog') {
    if (method === 'GET') {
      const r = await env.DB.prepare("SELECT value FROM settings WHERE key = 'catalog'").first<{ value: string }>();
      return json({ catalog: r ? JSON.parse(r.value) : null });
    }
    if (method === 'PUT') {
      const body = await readJson(req);
      if (!Array.isArray(body)) throw new HttpError(400, 'catálogo inválido');
      await env.DB.prepare("INSERT INTO settings (key, value) VALUES ('catalog', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(body)).run();
      return json({ ok: true });
    }
  }

  return json({ error: 'rota não encontrada' }, 404);
}

/** defesa em profundidade além do SameSite=Strict: exige header custom e mesma origem */
function csrf(req: Request) {
  if (req.headers.get('x-requested-with') !== 'bh') throw new HttpError(403, 'requisição inválida');
  const origin = req.headers.get('origin');
  if (origin && origin !== new URL(req.url).origin) throw new HttpError(403, 'origem inválida');
}
