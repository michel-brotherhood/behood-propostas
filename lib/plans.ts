/* Feito por Michel Brotherhood */
import { brl } from './engine';
import type { ComparisonRow, Plan } from './types';

export const LINK_LABEL: Record<NonNullable<ComparisonRow['link']>, string> = {
  price: 'Valor do plano', delivery: 'Prazo do plano', warranty: 'Garantia do plano', revisions: 'Ajustes do plano',
};

/** O valor fica só no painel "Investimento" (no fim do documento), nunca na tabela comparativa. */
export const tableRows = (rows: ComparisonRow[] = []) => rows.filter((r) => r.link !== 'price');

/** Valores da linha na ordem dos planos; linhas vinculadas leem direto do plano. */
export function rowValues(r: ComparisonRow, plans: Plan[]): string[] {
  if (!r.link) return plans.map((_, i) => r.values[i] ?? '');
  return plans.map((pl) => (r.link === 'price' ? brl(pl.price) : pl[r.link as 'delivery' | 'warranty' | 'revisions']));
}
