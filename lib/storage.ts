/* Feito por Michel Brotherhood */
import { DEFAULT_CATALOG } from './catalog';
import type { CatalogService, Proposal } from './types';

const K_PROPOSALS = 'bh-propostas:v1';
const K_CATALOG = 'bh-catalogo:v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const loadProposals = () => read<Proposal[]>(K_PROPOSALS, []);
export const saveProposals = (list: Proposal[]) => write(K_PROPOSALS, list);

export const loadCatalog = (): CatalogService[] => {
  const saved = read<CatalogService[] | null>(K_CATALOG, null);
  if (!saved?.length) return DEFAULT_CATALOG;
  // serviços novos do catálogo padrão aparecem para quem já tinha um catálogo salvo
  const have = new Set(saved.map((s) => s.id));
  return [...saved, ...DEFAULT_CATALOG.filter((s) => !have.has(s.id))];
};
export const saveCatalog = (c: CatalogService[]) => write(K_CATALOG, c);

export const nextSeq = (list: Proposal[], year = new Date().getFullYear()) =>
  list.filter((p) => p.number.startsWith(`BH-${year}-`)).reduce((m, p) => Math.max(m, parseInt(p.number.split('-')[2], 10) || 0), 0) + 1;
