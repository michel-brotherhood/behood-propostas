/* Feito por Michel Brotherhood */

export type PackageId = 'essencial' | 'recomendado' | 'completo';
export type ItemTier = 'base' | 'plus' | 'premium';
export type Status = 'rascunho' | 'enviada' | 'aceita' | 'recusada';

/** Serviço do catálogo (preço e prazo são editáveis na tela Catálogo). */
export type CatalogService = {
  id: string;
  name: string;
  group: string;
  /** frase de benefício usada no texto da proposta */
  benefit: string;
  deliverables: string[];
  price: number;
  days: number;
  /** a que pacote o item pertence quando é adicionado automaticamente */
  tier: ItemTier;
  /** true = cobrança mensal recorrente (não entra na soma de prazo) */
  recurring?: boolean;
};

export type Item = {
  id: string;
  serviceId: string;
  name: string;
  description: string;
  deliverables: string[];
  price: number;
  days: number;
  tier: ItemTier;
  recurring?: boolean;
};

export type Phase = { id: string; name: string; text: string; days: number };

/** Plano com preço fechado (usado quando o cliente escolhe UM entre planos distintos). */
export type Plan = {
  id: PackageId;
  name: string;
  tagline: string;
  /** selo no topo do cartão, ex.: "Menor investimento" */
  flag: string;
  flagTone: 'warm' | 'cyan';
  price: number;
  delivery: string;
  warranty: string;
  revisions: string;
  payment: string;
  schedule: { id: string; name: string; range: string; /** atividades da etapa (opcional) */ detail?: string[]; /** o que é entregue ao fim da etapa (opcional) */ delivery?: string }[];
  /** parcelas do pagamento em % do valor; os valores em R$ são calculados a partir do preço */
  installments?: { id: string; label: string; pct: number }[];
  /** chamada acima da lista de benefícios, ex.: "Tudo do Essencial, e ainda:" */
  leadIn?: string;
  /** benefícios em destaque no cartão do plano; se vazio, o cartão lista os itens do escopo */
  highlights?: string[];
  /** condições de pagamento alternativas (o cliente escolhe uma); o total é a soma das etapas */
  paymentOptions?: { id: string; label: string; hideTotal?: boolean; steps: { id: string; label: string; amount: number }[] }[];
};

/** Linha da tabela comparativa; values segue a ordem dos planos. 'sim' e 'nao' viram ícones. */
export type ComparisonRow = {
  id: string;
  label: string;
  values: string[];
  /** quando definido, os valores vêm do próprio plano (editou no plano, muda aqui junto) */
  link?: 'price' | 'delivery' | 'warranty' | 'revisions';
};

/** Seção de texto livre do documento (grupos com listas). Só aparece quando existe em proposals.sections. */
export type DocSection = {
  id: string;
  /** rótulo curto no topo do painel, ex.: "CMS" */
  label: string;
  title: string;
  intro?: string;
  groups: { id: string; title: string; items: string[] }[];
  note?: string;
  /** intro = antes de "O que será entregue" · scope = depois dele, antes do comparativo · mid = depois do comparativo, antes do cronograma e do investimento · after = depois do investimento */
  where: 'intro' | 'scope' | 'mid' | 'after';
};

export type Extracted = {
  clientName: string;
  company: string;
  contact: string;
  segment: string;
  goals: string[];
  situation: string;
  features: string[];
  serviceIds: string[];
  deadlineDays: number | null;
  budgetMin: number | null;
  budgetMax: number | null;
  urgent: boolean;
};

export type Proposal = {
  id: string;
  number: string;
  status: Status;
  createdAt: string;
  updatedAt: string;
  validityDays: number;
  briefing: string;
  client: { name: string; company: string; contact: string; segment: string };
  headline: string;
  understanding: string;
  goals: string[];
  items: Item[];
  /** quando false, só existe um preço (soma de tudo) e os pacotes não aparecem */
  usePackages: boolean;
  recommended: PackageId;
  phases: Phase[];
  deadlineDays: number | null;
  payment: { entryPct: number; method: string; installments: string };
  terms: string[];
  /** faixa informada pelo cliente, usada só para calibrar preços (não aparece no documento) */
  budgetHint: { min: number | null; max: number | null };
  /** preços vieram do catálogo e já foram conferidos pelo responsável */
  pricesReviewed: boolean;
  plans?: Plan[];
  comparison?: ComparisonRow[];
  /** observação sob o cronograma dos planos (editável) */
  scheduleNote?: string;
  /** convite para o portfólio da Behood; sempre antes do investimento, ligado por padrão (false desliga) */
  showPortfolio?: boolean;
  sections?: DocSection[];
  /** 'alternatives': planos independentes (valores não se somam), cada um com suas condições de pagamento */
  planStyle?: 'alternatives';
};

export const PACKAGES: { id: PackageId; name: string; tagline: string; tiers: ItemTier[] }[] = [
  { id: 'essencial', name: 'Essencial', tagline: 'O necessário para entrar no ar com qualidade.', tiers: ['base'] },
  { id: 'recomendado', name: 'Recomendado', tagline: 'Equilíbrio entre resultado, velocidade e investimento.', tiers: ['base', 'plus'] },
  { id: 'completo', name: 'Completo', tagline: 'Operação pronta para escalar, com acompanhamento.', tiers: ['base', 'plus', 'premium'] },
];
