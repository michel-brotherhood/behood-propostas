/* Feito por Michel Brotherhood */
import { catalogById } from './catalog';
import type { CatalogService, Extracted, Item, ItemTier, PackageId, Phase, Proposal } from './types';
import { PACKAGES } from './types';

/* ------------------------------------------------------------------ utilidades */

export const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const lcFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);
const ucFirst = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const clean = (s: string) => s.replace(/\s+/g, ' ').replace(/^[\s\-–•*·]+/, '').trim();
const stripEnd = (s: string) => s.replace(/[\s.;,:]+$/, '');

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);

/** "15.000" → 15000 · "15,5" → 15.5 · "15 mil" → 15000 */
export function parseBR(num: string, suffix?: string): number {
  const v = parseFloat(num.replace(/\./g, '').replace(',', '.'));
  if (!Number.isFinite(v)) return NaN;
  return suffix && /^(mil|k)$/i.test(suffix) ? v * 1000 : v;
}

export const brl = (n: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(n);

export const dateBR = (d: Date | string) => new Intl.DateTimeFormat('pt-BR').format(typeof d === 'string' ? new Date(d) : d);

/* ------------------------------------------------------------------ extração do briefing */

type FieldKey = 'client' | 'company' | 'contact' | 'segment' | 'goals' | 'situation' | 'features' | 'deadline' | 'budget';

const LABELS: [FieldKey, RegExp][] = [
  ['client', /^(nome|nome do cliente|responsavel|solicitante)$/],
  ['company', /^(cliente|empresa|negocio|marca|razao social|nome da empresa)$/],
  ['contact', /^(contato|whatsapp|telefone|celular|e-?mail|email)$/],
  ['segment', /^(segmento|ramo|setor|nicho|area de atuacao)$/],
  ['goals', /^(objetivos?|metas?|resultado esperado|resultados esperados|problema|dor|desafio)$/],
  ['situation', /^(situacao|situacao atual|cenario|hoje|atualmente|contexto)$/],
  ['features', /^(escopo|funcionalidades|entregas|entregaveis|requisitos|itens|o que precisa|precisa de|necessidades)$/],
  ['deadline', /^(prazo|entrega|data de entrega|quando)$/],
  ['budget', /^(orcamento|investimento|verba|faixa de investimento|budget)$/],
];

function parseLabeled(raw: string) {
  const fields: Partial<Record<FieldKey, string[]>> = {};
  const free: string[] = [];
  let current: FieldKey | null = null;
  for (const line of raw.split(/\r?\n/)) {
    const t = line.trim();
    if (!t) { current = null; continue; }
    const m = t.match(/^([A-Za-zÀ-ÿ\- ]{2,32})\s*[:：]\s*(.*)$/);
    if (m) {
      const key = norm(m[1]).trim();
      const hit = LABELS.find(([, re]) => re.test(key));
      if (hit) {
        current = hit[0];
        (fields[current] ??= []);
        if (m[2].trim()) fields[current]!.push(clean(m[2]));
        continue;
      }
    }
    const bullet = /^[-–•*·]\s+/.test(t) || /^\d+[.)]\s+/.test(t);
    if (current && (bullet || /^\s{2,}/.test(line))) {
      fields[current]!.push(clean(t.replace(/^\d+[.)]\s+/, '')));
      continue;
    }
    current = null;
    free.push(t);
  }
  return { fields, free };
}

/** Palavras-chave por serviço (texto normalizado, sem acentos). */
const SIGNALS: Record<string, RegExp[]> = {
  landing: [/landing/, /pagina de (captura|vendas|conversao)/, /\blp\b/, /pagina unica/, /one ?page/],
  site: [/institucional/, /novo site/, /site novo/, /criar (um |o )?site/, /website/, /\bsite\b/],
  loja: [/loja virtual/, /e-?commerce/, /loja online/, /vender online/, /carrinho/, /checkout/, /marketplace/],
  sistema: [/\bsistema\b/, /\berp\b/, /\bcrm\b/, /gestao/, /painel administrativo/, /controle de/, /sistema de/],
  app: [/\baplicativo\b/, /\bapp\b/, /\bmobile\b/, /\bios\b/, /android/, /\bpwa\b/],
  moderniza: [/moderniz/, /refazer/, /redesign/, /reformul/, /site antigo/, /sistema antigo/, /legado/],
  'agente-ia': [/\bia\b/, /inteligencia artificial/, /chatbot/, /\bagente\b/, /assistente virtual/, /atendimento automatico/, /\bgpt\b/, /\bllm\b/],
  automacao: [/automa[tc]/, /integracao/, /integrar/, /zapier/, /\bn8n\b/, /processo manual/, /planilha/, /rotina manual/],
  ux: [/\bux\b/, /\bui\b/, /design de interface/, /prototipo/, /figma/, /experiencia do usuario/],
  'seo-perf': [/\bseo\b/, /ranque/, /posicionamento no google/, /aparecer no google/, /performance/, /velocidade/, /lentidao|\blento\b/, /core web/],
  seguranca: [/pentest/, /seguranca/, /vulnerab/, /\blgpd\b/, /invas/, /\bhack/],
  infra: [/hospedagem/, /servidor/, /migracao/, /dominio/, /e-?mails? corporativo/, /nuvem/, /\baws\b/, /\bvps\b/],
  suporte: [/treinamento/, /suporte/],
  manutencao: [/manuten/, /monitoramento/],
};

const PRIMARY = ['landing', 'site', 'loja', 'sistema', 'app', 'moderniza', 'agente-ia'];
const WEB_PRIMARY = ['landing', 'site', 'loja', 'moderniza'];

function detectServices(text: string, catalog: CatalogService[]): string[] {
  const n = norm(text);
  const score: Record<string, number> = {};
  for (const [id, res] of Object.entries(SIGNALS)) {
    if (!catalogById(catalog, id)) continue;
    const s = res.reduce((acc, re) => acc + (re.test(n) ? 1 : 0), 0);
    if (s > 0) score[id] = s;
  }
  // "site" genérico não deve competir com landing/loja quando o briefing é claro
  if (score.landing && score.site && !/institucional/.test(n)) delete score.site;
  if (score.loja) delete score.site;
  // modernização absorve a entrega equivalente
  if (score.moderniza) { delete score.landing; delete score.site; delete score.sistema; }
  // "sistema" vindo só de "crm"/"planilha" sem pedido de sistema não é entrega principal
  if (score.sistema && score.sistema === 1 && !/\bsistema\b|\berp\b|gestao|painel administrativo/.test(n)) delete score.sistema;

  const primaries = PRIMARY.filter((id) => score[id]).sort((a, b) => score[b] - score[a]).slice(0, 2);
  const others = Object.keys(score).filter((id) => !PRIMARY.includes(id));
  return [...primaries, ...others];
}

export function extract(raw: string, catalog: CatalogService[], now = new Date()): Extracted {
  const { fields, free } = parseLabeled(raw);
  const all = raw;
  const get = (k: FieldKey) => (fields[k] ?? []).join(' · ');

  const email = all.match(/[\w.+-]+@[\w-]+\.[\w.-]+/)?.[0] ?? '';
  const phone = all.match(/(?:\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}/)?.[0]?.trim() ?? '';
  let contact = get('contact') || [phone, email].filter(Boolean).join(' · ');

  const clientName = get('client');
  let company = get('company');
  if (!clientName && !company) {
    const m = all.match(/(?:cliente|empresa)\s+(?:é|e|chama-se|se chama)\s+(?:a |o )?([A-ZÀ-Ú][^\n,.;]{1,50})/);
    if (m) company = clean(m[1]);
  }

  // objetivos
  let goals = (fields.goals ?? []).map(stripEnd).filter(Boolean);
  if (!goals.length) {
    const sentences = free.join(' ').split(/(?<=[.!?])\s+/);
    goals = sentences
      .filter((s) => /(aumentar|gerar|vender|captar|reduzir|automatizar|melhorar|organizar|atrair|conquistar|converter|lan[cç]ar|ampliar|crescer)/i.test(s))
      .map((s) => stripEnd(clean(s)))
      .filter((s) => s.length > 12 && s.length < 220)
      .slice(0, 3);
  }

  const features = (fields.features ?? []).map(stripEnd).filter(Boolean).slice(0, 12);
  const situation = stripEnd(get('situation')).replace(/^hoje,?\s+/i, '');
  const segment = stripEnd(get('segment'));

  // prazo
  let deadlineDays: number | null = null;
  const dl = norm(get('deadline') || all);
  const dm = dl.match(/(?:prazo|entrega\w*|precis\w+|ate|em|dentro de)\D{0,25}?(\d{1,3})\s*(dias?|semanas?|mes(?:es)?)/) ?? dl.match(/(\d{1,3})\s*(dias?|semanas?|mes(?:es)?)/);
  if (dm) {
    const n = parseInt(dm[1], 10);
    deadlineDays = /^dia/.test(dm[2]) ? n : /^sem/.test(dm[2]) ? n * 7 : n * 30;
  } else {
    const d = dl.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
    if (d) {
      const y = d[3] ? (d[3].length === 2 ? 2000 + +d[3] : +d[3]) : now.getFullYear();
      const target = new Date(y, +d[2] - 1, +d[1]);
      const diff = Math.ceil((target.getTime() - now.getTime()) / 86400000);
      if (diff > 0 && diff < 400) deadlineDays = diff;
    }
  }
  const urgent = /urgente|o quanto antes|com urgencia/.test(norm(all));

  // orçamento
  let budgetMin: number | null = null;
  let budgetMax: number | null = null;
  const budgetLines = get('budget') ? [get('budget')] : all.split(/\r?\n/).filter((l) => /(or[cç]amento|investimento|verba|budget|faixa|at[eé] R\$)/i.test(l));
  const budgetText = budgetLines.join(' ');
  const range = budgetText.match(/(\d[\d.,]*)\s*(?:a|à|-|–|até|e)\s*(?:R\$\s*)?(\d[\d.,]*)\s*(mil|k)?/i);
  const vals: number[] = [];
  for (const m of budgetText.matchAll(/R\$\s*([\d.]+(?:,\d+)?)\s*(mil|k)?/gi)) {
    const v = parseBR(m[1], m[2]);
    if (Number.isFinite(v)) vals.push(v);
  }
  if (vals.length >= 2) { budgetMin = Math.min(...vals); budgetMax = Math.max(...vals); }
  else if (range && !vals.length && range[3]) {
    const a = parseBR(range[1], range[3]); const b = parseBR(range[2], range[3]);
    if (Number.isFinite(a) && Number.isFinite(b)) { budgetMin = Math.min(a, b); budgetMax = Math.max(a, b); }
  } else if (vals.length === 1) budgetMax = vals[0];

  contact = contact.trim();
  return {
    clientName: clientName && company && clientName === company ? '' : clientName,
    company, contact, segment, goals, situation, features,
    serviceIds: detectServices(all, catalog),
    deadlineDays, budgetMin, budgetMax, urgent,
  };
}

/* ------------------------------------------------------------------ montagem da proposta */

const toItem = (s: CatalogService): Item => ({
  id: uid(), serviceId: s.id, name: s.name, description: ucFirst(s.benefit) + '.',
  deliverables: [...s.deliverables], price: s.price, days: s.days, tier: s.tier, recurring: s.recurring,
});

export function pickServices(ids: string[], catalog: CatalogService[]): Item[] {
  const set = new Set(ids);
  const hasWeb = WEB_PRIMARY.some((id) => set.has(id));
  const hasPrimary = PRIMARY.some((id) => set.has(id));
  if (hasWeb) set.add('seo-perf');
  if (hasPrimary) set.add('suporte');
  // pacote Completo sempre tem algo além do Recomendado
  const items = [...set].map((id) => catalogById(catalog, id)).filter((s): s is CatalogService => !!s);
  if (hasPrimary && !items.some((s) => s.tier === 'premium')) {
    const m = catalogById(catalog, 'manutencao');
    if (m) items.push(m);
  }
  // principais entram como base, o resto segue o tier do catálogo
  return items.map((s) => toItem(PRIMARY.includes(s.id) ? { ...s, tier: 'base' } : s));
}

const PHASE_TEMPLATES: { name: string; text: string; weight: number; skipIf?: (ids: string[]) => boolean }[] = [
  { name: 'Descoberta e alinhamento', text: 'Reunião de kickoff, validação do briefing, definição de referências e do que será medido.', weight: 10 },
  { name: 'Design e experiência', text: 'Estrutura, identidade visual aplicada e protótipo para aprovação antes de construir.', weight: 20, skipIf: (ids) => !ids.some((i) => ['landing', 'site', 'loja', 'app', 'moderniza', 'ux', 'sistema'].includes(i)) },
  { name: 'Desenvolvimento', text: 'Construção, integrações e conteúdo, com entregas parciais para acompanhamento.', weight: 45 },
  { name: 'Testes e ajustes', text: 'Testes em dispositivos reais, desempenho, segurança e rodada de ajustes.', weight: 15 },
  { name: 'Publicação e entrega', text: 'Colocação no ar, treinamento e documentação de acesso.', weight: 10 },
];

export function buildPhases(items: Item[], deadlineDays: number | null): { phases: Phase[]; natural: number } {
  const oneOff = items.filter((i) => !i.recurring && (i.tier === 'base' || i.tier === 'plus'));
  const natural = Math.max(7, Math.ceil(oneOff.reduce((s, i) => s + i.days, 0) * 0.75));
  const total = deadlineDays && deadlineDays >= 5 ? deadlineDays : natural;
  const ids = items.map((i) => i.serviceId);
  const tpl = PHASE_TEMPLATES.filter((p) => !p.skipIf?.(ids));
  const wsum = tpl.reduce((s, p) => s + p.weight, 0);
  const phases: Phase[] = tpl.map((p) => ({ id: uid(), name: p.name, text: p.text, days: Math.max(1, Math.round((total * p.weight) / wsum)) }));
  // fecha a diferença de arredondamento na fase de desenvolvimento
  const diff = total - phases.reduce((s, p) => s + p.days, 0);
  const dev = phases.find((p) => p.name === 'Desenvolvimento') ?? phases[phases.length - 1];
  dev.days = Math.max(1, dev.days + diff);
  return { phases, natural };
}

function understanding(x: Extracted, primary: CatalogService | undefined, who: string): string {
  const parts: string[] = [];
  const g = x.goals[0] && /^[a-zà-ú]+(ar|er|ir|or)\b/i.test(x.goals[0]) ? lcFirst(x.goals[0]) : '';
  if (g) parts.push(`${who} tem como objetivo ${g}.`);
  else if (primary) parts.push(`${who} precisa ${primary.benefit}.`);
  if (x.situation) parts.push(`Hoje, ${lcFirst(x.situation)}${/[.!?]$/.test(x.situation) ? '' : '.'}`);
  if (primary) parts.push(`Esta proposta organiza o caminho mais direto até lá: escopo claro, prazo definido e investimento transparente, com decisões baseadas em conversão e não só em estética.`);
  return parts.join(' ');
}

export function buildProposal(raw: string, catalog: CatalogService[], opts: { seq: number; now?: Date }): Proposal {
  const now = opts.now ?? new Date();
  const x = extract(raw, catalog, now);
  const items = pickServices(x.serviceIds, catalog);
  const primaryId = x.serviceIds.find((id) => PRIMARY.includes(id));
  const primary = primaryId ? catalogById(catalog, primaryId) : undefined;
  const who = x.company || x.clientName || 'O cliente';
  const { phases } = buildPhases(items, x.deadlineDays);

  const p: Proposal = {
    id: uid(),
    number: `BH-${now.getFullYear()}-${String(opts.seq).padStart(3, '0')}`,
    status: 'rascunho',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    validityDays: 15,
    briefing: raw,
    client: { name: x.clientName, company: x.company, contact: x.contact, segment: x.segment },
    headline: primary ? `${primary.name}${x.company || x.clientName ? ` para ${x.company || x.clientName}` : ''}` : '',
    understanding: understanding(x, primary, who),
    goals: x.goals,
    items,
    usePackages: true,
    recommended: 'recomendado',
    phases,
    deadlineDays: x.deadlineDays,
    payment: { entryPct: 50, method: 'Pix ou boleto', installments: 'Saldo na entrega' },
    terms: [],
    budgetHint: { min: x.budgetMin, max: x.budgetMax },
    pricesReviewed: false,
  };
  p.terms = defaultTerms(p);
  p.recommended = recommendFor(p);
  return p;
}

export function defaultTerms(p: Pick<Proposal, 'validityDays' | 'payment'>): string[] {
  return [
    `Esta proposta é válida por ${p.validityDays} dias a partir da data de emissão.`,
    `Pagamento: ${p.payment.entryPct}% na aprovação e ${100 - p.payment.entryPct}% na entrega, via ${p.payment.method}.`,
    'O prazo começa a contar após a aprovação, o pagamento da entrada e o recebimento do material necessário (textos, logotipo e acessos).',
    'Alterações fora do escopo descrito são orçadas separadamente e entram no cronograma somente após aprovação.',
  ];
}

/* ------------------------------------------------------------------ totais e pacotes */

export type PackageTotal = { id: PackageId; name: string; tagline: string; items: Item[]; once: number; monthly: number; days: number };

export function packageTotals(p: Proposal): PackageTotal[] {
  if (p.plans?.length) {
    return p.plans.map((pl, idx) => ({
      id: pl.id,
      name: `Plano ${pl.name}`,
      tagline: pl.tagline,
      items: p.items.filter((i) => (idx === 0 ? i.tier === 'base' : true)),
      once: pl.price,
      monthly: 0,
      days: 0,
    }));
  }
  const defs = p.usePackages ? PACKAGES : [PACKAGES[2]];
  return defs.map((d) => {
    const items = p.items.filter((i) => d.tiers.includes(i.tier));
    return {
      id: d.id,
      name: p.usePackages ? d.name : 'Investimento',
      tagline: p.usePackages ? d.tagline : '',
      items,
      once: items.filter((i) => !i.recurring).reduce((s, i) => s + i.price, 0),
      monthly: items.filter((i) => i.recurring).reduce((s, i) => s + i.price, 0),
      days: items.filter((i) => !i.recurring).reduce((s, i) => s + i.days, 0),
    };
  });
}

/** Sem desconto silencioso: se a verba informada não cobre o Recomendado, recomenda o Essencial. */
export function recommendFor(p: Proposal): PackageId {
  const max = p.budgetHint.max;
  if (!max || !p.usePackages) return 'recomendado';
  const t = packageTotals(p);
  const rec = t.find((x) => x.id === 'recomendado')!;
  const ess = t.find((x) => x.id === 'essencial')!;
  const com = t.find((x) => x.id === 'completo')!;
  if (com.once <= max && com.once > rec.once) return 'completo';
  if (rec.once <= max * 1.1) return 'recomendado';
  return ess.once > 0 ? 'essencial' : 'recomendado';
}

export const validUntil = (p: Pick<Proposal, 'createdAt' | 'validityDays'>) => {
  const d = new Date(p.createdAt);
  d.setDate(d.getDate() + p.validityDays);
  return d;
};

/* ------------------------------------------------------------------ validação (só no editor, nunca no documento) */

export type Issue = { level: 'error' | 'warn'; section: 'cliente' | 'escopo' | 'pacotes' | 'cronograma' | 'termos'; msg: string };

export function validate(p: Proposal, catalog: CatalogService[]): Issue[] {
  const out: Issue[] = [];
  const err = (section: Issue['section'], msg: string) => out.push({ level: 'error', section, msg });
  const warn = (section: Issue['section'], msg: string) => out.push({ level: 'warn', section, msg });

  if (!(p.client.company || p.client.name).trim()) err('cliente', 'Informe o nome do cliente ou da empresa.');
  if (!p.client.contact.trim()) warn('cliente', 'Sem contato do cliente (WhatsApp ou e-mail).');
  if (!p.headline.trim()) err('cliente', 'O título da proposta está vazio.');
  if (!p.understanding.trim()) err('cliente', 'O texto de entendimento está vazio.');
  if (!p.items.length && !p.plans?.length) err('escopo', 'Nenhum serviço no escopo. Adicione ao menos um do catálogo.');
  for (const i of p.items) {
    if (!p.plans && !(i.price > 0)) err('escopo', `"${i.name}" está sem valor.`);
    if (!i.deliverables.length) err('escopo', `"${i.name}" está sem entregáveis.`);
  }
  if (p.items.length && !p.items.some((i) => i.tier === 'base')) err('pacotes', 'Nenhum item no pacote Essencial: marque ao menos um como base.');
  for (const pl of p.plans ?? []) {
    if (!(pl.price > 0)) err('pacotes', `O plano ${pl.name} está sem valor.`);
    for (const o of pl.paymentOptions ?? []) if (!(o.steps.reduce((t, x) => t + x.amount, 0) > 0)) err('pacotes', `A condição "${o.label}" do plano ${pl.name} está sem valor.`);
    if (!pl.delivery.trim()) err('pacotes', `O plano ${pl.name} está sem prazo.`);
  }
  if (p.items.length && !p.pricesReviewed) err('escopo', 'Confirme os valores: eles vêm do catálogo e precisam da sua revisão antes de enviar.');
  if (!p.plans && !p.phases.length) err('cronograma', 'O cronograma está vazio.');

  const totals = packageTotals(p);
  const ess = totals.find((t) => t.id === 'essencial');
  const max = p.budgetHint.max;
  if (max && ess && ess.once > max * 1.1) warn('pacotes', `O menor valor (${brl(ess.once)}) está acima da verba informada no briefing (${brl(max)}).`);
  const phaseDays = p.phases.reduce((s, ph) => s + ph.days, 0);
  const rec = totals.find((t) => t.id === p.recommended) ?? totals[totals.length - 1];
  if (!p.plans && rec && phaseDays < rec.days * 0.75 * 0.7) warn('cronograma', `Prazo de ${phaseDays} dias é apertado para o pacote recomendado (referência: ~${Math.ceil(rec.days * 0.75)} dias).`);
  for (const i of p.items) if (i.serviceId !== 'custom' && !catalogById(catalog, i.serviceId)) warn('escopo', `"${i.name}" não existe mais no catálogo (mantido como está).`);
  return out;
}

/* ------------------------------------------------------------------ texto para WhatsApp */

export function whatsappText(p: Proposal, link?: string): string {
  const who = p.client.company || p.client.name;
  const t = packageTotals(p);
  const lines = [`*Proposta ${p.number} · ${who}*`, p.headline, ''];
  for (const pk of t) {
    const price = brl(pk.once) + (pk.monthly ? ` + ${brl(pk.monthly)}/mês` : '');
    lines.push(`${p.usePackages ? (pk.id === p.recommended ? '⭐ ' : '• ') + pk.name + ': ' : 'Investimento: '}${price}`);
  }
  lines.push('', p.plans ? `Prazos: ${p.plans.map((x) => `${x.name} ${x.delivery}`).join(' · ')}.` : `Prazo estimado: ${p.phases.reduce((s, ph) => s + ph.days, 0)} dias após aprovação.`, `Válida até ${dateBR(validUntil(p))}.`);
  if (link) lines.push('', `Proposta completa: ${link}`);
  return lines.join('\n');
}
