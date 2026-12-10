/* Feito por Michel Brotherhood */
import type { CatalogService, Proposal } from './types';

export type Meta = { slug: string; published: boolean; publishedAt: string | null; dirty: boolean; views: number; lastView: string | null; accepts: number };
export class AuthError extends Error {}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', 'x-requested-with': 'bh' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401 && path !== '/api/login') throw new AuthError('não autenticado');
  const data = (await res.json().catch(() => ({}))) as T & { error?: string; issues?: string[] };
  if (!res.ok) throw Object.assign(new Error(data.error ?? `erro ${res.status}`), { status: res.status, issues: data.issues });
  return data;
}

export const me = () => call<{ ok: true }>('GET', '/api/me');
export const login = (password: string) => call<{ ok: true }>('POST', '/api/login', { password });
export const logout = () => call<{ ok: true }>('POST', '/api/logout', {});
export const listProposals = () => call<{ items: { proposal: Proposal; meta: Meta }[] }>('GET', '/api/proposals');
export const saveProposal = (p: Proposal) => call<{ meta: Meta }>('PUT', `/api/proposals/${p.id}`, p);
export const deleteProposal = (id: string) => call<{ ok: true }>('DELETE', `/api/proposals/${id}`);
export const setPublished = (id: string, action: 'publish' | 'unpublish') => call<{ meta: Meta }>('POST', `/api/proposals/${id}/publish`, { action });
export const loadCatalogRemote = () => call<{ catalog: CatalogService[] | null }>('GET', '/api/catalog');
export const saveCatalogRemote = (c: CatalogService[]) => call<{ ok: true }>('PUT', '/api/catalog', c);
export const getPublic = (slug: string) => call<{ proposal: Proposal }>('GET', `/api/public/${slug}`);
export const trackAccept = (slug: string) => { void fetch(`/api/public/${slug}/event`, { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json', 'x-requested-with': 'bh' }, body: JSON.stringify({ kind: 'accept' }) }).catch(() => undefined); };

export const publicUrl = (slug: string) => `${location.origin}/p/${slug}`;
