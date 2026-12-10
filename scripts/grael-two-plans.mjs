#!/usr/bin/env node
/* Feito por Michel Brotherhood */
// Passa a proposta do Projeto Grael já existente de 1 plano para 2 (Essencial R$ 3.200 + Completo).
// Só roda se a proposta ainda tem 1 plano (repetir não faz nada). Preserva o que foi editado fora
// da estrutura de planos; guarda uma cópia da proposta antiga em backup-grael-<data>.json.
// Uso: node scripts/grael-two-plans.mjs [--local]
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';

const NAME = 'propostas-behood';
const local = process.argv.includes('--local');
const env = { ...process.env };
delete env.CLOUDFLARE_API_TOKEN; delete env.CLOUDFLARE_ACCOUNT_ID; delete env.CF_API_TOKEN;
const wr = (...a) => spawnSync('npx', ['--yes', 'wrangler', ...a, local ? '--local' : '--remote'], { env, encoding: 'utf8', stdio: ['inherit', 'pipe', 'inherit'] });
const fail = (m) => { console.error(`\x1b[31m✘ ${m}\x1b[0m`); process.exit(1); };

const OLD = {
  planName: 'Portal Institucional Bilíngue', leadIn: 'Entregas contempladas:',
  terms: {
    'Prazo: 45 a 60 dias úteis, observadas as dependências previstas.': 0,
    'Revisões: até duas rodadas de ajustes visuais.': 1,
    'Garantia: 60 dias de correção técnica.': 2,
  },
  scheduleNote: 'Prazo total estimado: 45 a 60 dias úteis. As etapas poderão ocorrer com sobreposição planejada para otimizar o desenvolvimento. A contagem começa após o aceite, o pagamento inicial, a entrega dos materiais essenciais e a disponibilização dos acessos.',
};

export function migrate(cur, fin) {
  if ((cur.plans ?? []).length !== 1) return null;
  const [essencial, completo] = fin.plans;
  const old = cur.plans[0];
  const keepOld = { ...old, id: 'completo' };
  if (old.name === OLD.planName) Object.assign(keepOld, { name: completo.name, flag: completo.flag, flagTone: completo.flagTone, tagline: old.tagline });
  if (old.leadIn === OLD.leadIn) Object.assign(keepOld, { leadIn: completo.leadIn, highlights: completo.highlights });
  // textos
  const finTerms = fin.terms;
  const terms = cur.terms.map((t) => (t in OLD.terms ? finTerms.find((x) => x.startsWith(t.split(':')[0] + ':')) ?? t : t));
  for (const t of finTerms) if ((t.startsWith('Pagamento:') || t.startsWith('Você contrata')) && !terms.includes(t)) terms.push(t);
  // seções: só rótulo (Completo) e a nota da estrutura, sem tocar no resto
  const finByTitle = new Map(fin.sections.map((s) => [s.title, s]));
  const sections = (cur.sections ?? []).map((s) => {
    const f = finByTitle.get(s.title);
    if (!f) return s;
    return { ...s, label: f.label, note: s.note || f.note };
  });
  return {
    ...cur,
    usePackages: true, recommended: 'completo',
    plans: [essencial, keepOld],
    items: fin.items,
    comparison: fin.comparison,
    terms, sections,
    scheduleNote: cur.scheduleNote === OLD.scheduleNote ? fin.scheduleNote : cur.scheduleNote,
  };
}

const swap = (arr, from, to) => arr.flatMap((x) => (x === from ? [].concat(to) : [x]));

/** Ajustes de 24/11 (pedido do cliente): parcelas 50/30/20, ajustes ilimitados, garantia após a entrega, Essencial em dias corridos. Idempotente. */
export function adjust(cur, fin) {
  const next = JSON.parse(JSON.stringify(cur));
  for (const pl of next.plans ?? []) {
    const f = fin.plans.find((x) => x.id === pl.id);
    if (!f) continue;
    pl.revisions = f.revisions;
    pl.warranty = /após a entrega/.test(pl.warranty) ? pl.warranty : `${pl.warranty} após a entrega`;
    if (pl.id === 'essencial') {
      pl.delivery = pl.delivery.replace('dias úteis', 'dias corridos');
      pl.schedule = pl.schedule.map((e) => ({ ...e, range: e.range.replace('dias úteis', 'dias corridos') }));
      pl.highlights = swap(pl.highlights ?? [], 'Garantia técnica corretiva de 30 dias', ['Ajustes visuais ilimitados', 'Garantia técnica corretiva de 30 dias após a entrega']);
    }
    if (pl.id === 'completo') {
      const pcts = (pl.installments ?? []).map((i) => i.pct).join('/');
      if (pcts !== '50/30/20') { pl.installments = f.installments; pl.payment = f.payment; }
      pl.highlights = swap(pl.highlights ?? [], 'Garantia técnica corretiva de 60 dias e até 2 rodadas de ajustes visuais', 'Ajustes visuais ilimitados e garantia técnica corretiva de 60 dias após a entrega');
    }
  }
  next.terms = (next.terms ?? []).map((t) => fin.terms.find((x) => ['Prazo:', 'Revisões:', 'Garantia:', 'Pagamento:'].some((k) => t.startsWith(k) && x.startsWith(k))) ?? t);
  const itemMap = {
    'Até duas rodadas de ajustes visuais durante a aprovação da interface': 'Ajustes visuais ilimitados, dentro do escopo aprovado, durante a aprovação da interface',
    'Cada rodada reúne as observações da instituição de forma consolidada': 'Os pedidos de ajuste são reunidos pela instituição de forma consolidada',
    'Correções de defeitos de implementação não contam como rodadas de ajustes visuais': 'Correções de defeitos de implementação são atendidas dentro da garantia corretiva',
  };
  const finG = fin.sections.flatMap((s) => s.groups).find((g) => g.title === 'Garantia corretiva');
  for (const s of next.sections ?? []) for (const g of s.groups) {
    g.items = g.items.map((i) => itemMap[i] ?? (i.startsWith('Garantia técnica corretiva por 60 dias após a publicação') ? finG.items[0] : i));
    if (g.title === 'Garantia de 60 dias') g.title = 'Garantia corretiva';
  }
  if (next.payment?.entryPct === 40) next.payment = { ...next.payment, entryPct: 50, installments: '50% / 30% / 20%' };
  if (typeof next.briefing === 'string') next.briefing = next.briefing.replace('(40/30/30)', '(50/30/20)').replace('até 2 rodadas de ajustes visuais', 'ajustes visuais ilimitados');
  if (/^As etapas poderão ocorrer/.test(next.scheduleNote ?? '')) next.scheduleNote = fin.scheduleNote;
  return JSON.stringify(next) === JSON.stringify(cur) ? null : next;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const fin = JSON.parse(readFileSync(new URL('../db/grael-final.json', import.meta.url), 'utf8'));
  const r = wr('d1', 'execute', NAME, '--json', '--command', "SELECT id, data FROM proposals WHERE json_extract(data, '$.client.company') LIKE 'Projeto Grael%'");
  if (r.status !== 0) fail('Não consegui ler a proposta do Grael no banco.');
  let rows;
  try { rows = JSON.parse(r.stdout)[0].results; } catch { fail('Resposta inesperada do banco.'); }
  if (!rows.length) { console.log('Grael ainda não existe no banco: nada a migrar (o seed já cria com 2 planos).'); process.exit(0); }
  for (const row of rows) {
    const cur = JSON.parse(row.data);
    const mig = migrate(cur, fin);
    const next = adjust(mig ?? cur, fin) ?? mig;
    if (!next) { console.log(`Grael (${cur.number}) já está atualizado: nada a fazer.`); continue; }
    next.updatedAt = new Date().toISOString();
    const bk = `backup-grael-${new Date().toISOString().slice(0, 10)}.json`;
    writeFileSync(bk, JSON.stringify(cur, null, 2));
    const q = (s) => `'${s.replace(/'/g, "''")}'`;
    const tmp = '.grael-migrate.sql';
    writeFileSync(tmp, `UPDATE proposals SET data = json(${q(JSON.stringify(next))}), updated_at = ${q(next.updatedAt)} WHERE id = ${q(row.id)};\n`);
    const w = wr('d1', 'execute', NAME, '--file=' + tmp);
    unlinkSync(tmp);
    if (w.status !== 0) fail('Falha ao gravar a migração.');
    console.log(`\x1b[32m✔ Grael (${cur.number}) atualizado.\x1b[0m Cópia da versão anterior: ${bk}. O link público só muda após "Atualizar link".`);
  }
}
