/* Feito por Michel Brotherhood */
// Gera db/seed-bravus.sql: insere a proposta BRAVUS como RASCUNHO (sem link publicado).
import { writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { buildBravus } from '../lib/seed/bravus';
import { buildGrael } from '../lib/seed/grael';
import { buildRioTotal } from '../lib/seed/rioTotal';
import { buildZostty } from '../lib/seed/zostty';
import { buildVanessa } from '../lib/seed/vanessa';
import { buildSilvio } from '../lib/seed/silvio';

const p = buildBravus(1, new Date());
const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
const slug = Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join('');
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const ts = new Date().toISOString();
// idempotente: só insere se ainda não existir uma proposta da BRAVUS (rodar de novo não duplica)
writeFileSync(
  new URL('../db/seed-bravus.sql', import.meta.url),
  `-- Feito por Michel Brotherhood\n-- BRAVUS como rascunho: published_data NULL = link desativado.\n` +
    `INSERT INTO proposals (id, slug, data, published_data, published_at, created_at, updated_at)\n` +
    `SELECT ${q(p.id)}, ${q(slug)}, ${q(JSON.stringify(p))}, NULL, NULL, ${q(ts)}, ${q(ts)}\n` +
    `WHERE NOT EXISTS (SELECT 1 FROM proposals WHERE json_extract(data, '$.client.company') = 'BRAVUS');\n`,
);

// atualização de uma BRAVUS já existente: textos, prazo do Essencial, ajustes, portfólio. Não mexe em valores nem em status.
const j = (v: unknown) => `json(${q(JSON.stringify(v))})`;
const idxPlus = p.items.findIndex((i) => i.name === 'Site institucional ampliado');
const termIdx = p.terms.findIndex((t) => t.startsWith('Ambos os planos incluem ajustes'));
const [a0, a1] = p.plans!;
writeFileSync(
  new URL('../db/update-bravus-copy.sql', import.meta.url),
  `-- Feito por Michel Brotherhood\n-- Atualiza a BRAVUS existente (pode rodar mais de uma vez):\n` +
    `--  * Essencial: "Até 15 dias corridos" + cronograma em dias corridos\n` +
    `--  * ajustes ilimitados por 6 meses nos dois planos (sai "1 rodada" / "2 rodadas")\n` +
    `--  * portfólio antes do investimento, benefícios por plano, tabela com linhas ligadas aos planos\n` +
    `-- NÃO altera valores nem status. Substitui a tabela comparativa inteira (edições manuais nela são perdidas).\n` +
    `-- O que o cliente vê só muda depois de "Atualizar link" no painel.\n` +
    `UPDATE proposals SET updated_at = ${q(ts)}, data = json_set(data,\n` +
    `  '$.items[0].description', ${q(p.items[0].description)},\n` +
    `  '$.items[${idxPlus}].deliverables', ${j(p.items[idxPlus].deliverables)},\n` +
    `  '$.plans[0].delivery', ${q(a0.delivery)}, '$.plans[0].revisions', ${q(a0.revisions)}, '$.plans[0].schedule', ${j(a0.schedule)},\n` +
    `  '$.plans[0].leadIn', ${q(a0.leadIn!)}, '$.plans[0].highlights', ${j(a0.highlights)},\n` +
    `  '$.plans[1].revisions', ${q(a1.revisions)},\n` +
    `  '$.plans[1].leadIn', ${q(a1.leadIn!)}, '$.plans[1].highlights', ${j(a1.highlights)},\n` +
    `  '$.comparison', ${j(p.comparison)},\n` +
    `  '$.terms[${termIdx}]', CASE WHEN json_extract(data, '$.terms[${termIdx}]') LIKE 'O Plano Essencial inclui uma rodada%' OR json_extract(data, '$.terms[${termIdx}]') LIKE 'Ambos os planos incluem ajustes%' THEN ${q(p.terms[termIdx])} ELSE json_extract(data, '$.terms[${termIdx}]') END,\n` +
    `  '$.scheduleNote', ${q(p.scheduleNote!)}, '$.showPortfolio', json('true')\n` +
    `) WHERE json_extract(data, '$.client.company') = 'BRAVUS' AND json_extract(data, '$.plans[1].id') = 'completo';\n`,
);

// força a BRAVUS existente para a versão atual do código (mantém id, número, status, datas, slug e o link publicado)
writeFileSync(
  new URL('../db/reset-bravus.sql', import.meta.url),
  `-- Feito por Michel Brotherhood\n-- Reescreve o CONTEÚDO da BRAVUS com a versão atual (prazo 15 dias corridos, ajustes ilimitados 6 meses,\n` +
    `-- portfólio antes do investimento, benefícios). Perde edições manuais feitas no painel. Mantém id, número, status e slug.\n` +
    `-- O link público só muda depois de "Atualizar link" no painel.\n` +
    `UPDATE proposals SET updated_at = ${q(ts)}, data = json_set(json(${q(JSON.stringify(p))}),\n` +
    `  '$.id', id, '$.number', json_extract(data, '$.number'), '$.status', json_extract(data, '$.status'),\n` +
    `  '$.createdAt', json_extract(data, '$.createdAt'), '$.client', json_extract(data, '$.client')\n` +
    `) WHERE json_extract(data, '$.client.company') = 'BRAVUS';\n`,
);

// Projeto Grael: rascunho (sem link publicado). Idempotente e sem tocar em nenhuma outra proposta.
// O número segue a contagem de propostas existentes no banco no momento da inserção.
const g = buildGrael(2, new Date());
const gslug = Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join('');
writeFileSync(
  new URL('../db/seed-grael.sql', import.meta.url),
  `-- Feito por Michel Brotherhood\n-- Projeto Grael como RASCUNHO: published_data NULL = link desativado. Não altera outras propostas.\n` +
    `INSERT INTO proposals (id, slug, data, published_data, published_at, created_at, updated_at)\n` +
    `SELECT ${q(g.id)}, ${q(gslug)}, json_set(json(${q(JSON.stringify(g))}), '$.number', 'BH-' || strftime('%Y', 'now') || '-' || printf('%03d', (SELECT COUNT(*) + 1 FROM proposals))), NULL, NULL, ${q(ts)}, ${q(ts)}\n` +
    `WHERE NOT EXISTS (SELECT 1 FROM proposals WHERE json_extract(data, '$.client.company') LIKE 'Projeto Grael%');\n`,
);

// versão final do Grael, usada por scripts/grael-two-plans.mjs para migrar uma proposta já existente
writeFileSync(new URL('../db/grael-final.json', import.meta.url), JSON.stringify(g));

// Revista Rio Total: rascunho (sem link publicado). Idempotente e sem tocar em nenhuma outra proposta.
const rt = buildRioTotal(3, new Date());
const rslug = Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join('');
writeFileSync(
  new URL('../db/seed-rio-total.sql', import.meta.url),
  `-- Feito por Michel Brotherhood\n-- Revista Rio Total como RASCUNHO: published_data NULL = link desativado. Não altera outras propostas.\n` +
    `INSERT INTO proposals (id, slug, data, published_data, published_at, created_at, updated_at)\n` +
    `SELECT ${q(rt.id)}, ${q(rslug)}, json_set(json(${q(JSON.stringify(rt))}), '$.number', 'BH-' || strftime('%Y', 'now') || '-' || printf('%03d', (SELECT COUNT(*) + 1 FROM proposals))), NULL, NULL, ${q(ts)}, ${q(ts)}\n` +
    `WHERE NOT EXISTS (SELECT 1 FROM proposals WHERE json_extract(data, '$.client.company') LIKE 'Revista Rio Total%');\n`,
);

// Zostty: rascunho (sem link publicado). Idempotente e sem tocar em nenhuma outra proposta.
const zt = buildZostty(4, new Date());
const zslug = Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join('');
writeFileSync(
  new URL('../db/seed-zostty.sql', import.meta.url),
  `-- Feito por Michel Brotherhood\n-- Zostty como RASCUNHO: published_data NULL = link desativado. Não altera outras propostas.\n` +
    `INSERT INTO proposals (id, slug, data, published_data, published_at, created_at, updated_at)\n` +
    `SELECT ${q(zt.id)}, ${q(zslug)}, json_set(json(${q(JSON.stringify(zt))}), '$.number', 'BH-' || strftime('%Y', 'now') || '-' || printf('%03d', (SELECT COUNT(*) + 1 FROM proposals))), NULL, NULL, ${q(ts)}, ${q(ts)}\n` +
    `WHERE NOT EXISTS (SELECT 1 FROM proposals WHERE json_extract(data, '$.client.company') = 'Zostty');\n`,
);

// Zostty já existente: reescreve o conteúdo com a versão atual (chatbot no Premium, opcionais). Mantém id, número, status, datas, cliente e slug.
writeFileSync(
  new URL('../db/update-zostty.sql', import.meta.url),
  `-- Feito por Michel Brotherhood\n-- Atualiza a Zostty existente (chatbot no Premium; Agentes de IA e Pentest como opcionais, valor mediante consulta).\n` +
    `-- Perde edições manuais feitas no conteúdo pelo painel. Mantém id, número, status, cliente e slug. O link público só muda após "Atualizar link".\n` +
    `UPDATE proposals SET updated_at = ${q(ts)}, data = json_set(json(${q(JSON.stringify(zt))}),\n` +
    `  '$.id', id, '$.number', json_extract(data, '$.number'), '$.status', json_extract(data, '$.status'),\n` +
    `  '$.createdAt', json_extract(data, '$.createdAt'), '$.client', json_extract(data, '$.client')\n` +
    `) WHERE json_extract(data, '$.client.company') = 'Zostty';\n`,
);

// Vanessa Oliveira (site de busca por psicólogas): rascunho (sem link publicado). Idempotente e sem tocar em nenhuma outra proposta.
const vn = buildVanessa(5, new Date());
const vslug = Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join('');
writeFileSync(
  new URL('../db/seed-vanessa.sql', import.meta.url),
  `-- Feito por Michel Brotherhood\n-- Vanessa Oliveira como RASCUNHO: published_data NULL = link desativado. Não altera outras propostas.\n` +
    `INSERT INTO proposals (id, slug, data, published_data, published_at, created_at, updated_at)\n` +
    `SELECT ${q(vn.id)}, ${q(vslug)}, json_set(json(${q(JSON.stringify(vn))}), '$.number', 'BH-' || strftime('%Y', 'now') || '-' || printf('%03d', (SELECT COUNT(*) + 1 FROM proposals))), NULL, NULL, ${q(ts)}, ${q(ts)}\n` +
    `WHERE NOT EXISTS (SELECT 1 FROM proposals WHERE json_extract(data, '$.client.name') = 'Vanessa Oliveira');\n`,
);

// Vanessa já existente: reescreve o conteúdo com os dois planos (Essencial e Completo). Mantém id, número, status, cliente e slug.
const upVn = `-- Feito por Michel Brotherhood\n-- Atualiza a proposta da Vanessa Oliveira: dois planos (Essencial e Completo), SEO no Completo, prazo de 10 a 20 dias úteis e primeira entrega na semana do aceite.\n` +
  `-- Perde edições manuais feitas no conteúdo pelo painel. Mantém id, número, status, cliente e slug. O link público só muda após "Atualizar link".\n` +
  `UPDATE proposals SET updated_at = ${q(ts)}, data = json_set(json(${q(JSON.stringify(vn))}),\n` +
  `  '$.id', id, '$.number', json_extract(data, '$.number'), '$.status', json_extract(data, '$.status'),\n` +
  `  '$.createdAt', json_extract(data, '$.createdAt'), '$.client', json_extract(data, '$.client')\n` +
  `) WHERE json_extract(data, '$.client.name') = 'Vanessa Oliveira';\n`;
writeFileSync(new URL('../db/update-vanessa.sql', import.meta.url), upVn);
// (migrações de update da Vanessa já foram geradas e não devem ser reescritas)

// Silvio Bamboli (blog de finanças pessoais): rascunho (sem link publicado). Idempotente e sem tocar em nenhuma outra proposta.
const sv = buildSilvio(6, new Date());
const sslug = Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join('');
const svSql = `-- Feito por Michel Brotherhood\n-- Silvio Bamboli como RASCUNHO: published_data NULL = link desativado. Não altera outras propostas.\n` +
  `INSERT INTO proposals (id, slug, data, published_data, published_at, created_at, updated_at)\n` +
  `SELECT ${q(sv.id)}, ${q(sslug)}, json_set(json(${q(JSON.stringify(sv))}), '$.number', 'BH-' || strftime('%Y', 'now') || '-' || printf('%03d', (SELECT COUNT(*) + 1 FROM proposals))), NULL, NULL, ${q(ts)}, ${q(ts)}\n` +
  `WHERE NOT EXISTS (SELECT 1 FROM proposals WHERE json_extract(data, '$.client.name') = 'Silvio Bamboli');\n`;
writeFileSync(new URL('../db/seed-silvio.sql', import.meta.url), svSql);
writeFileSync(new URL('../migrations/0010_seed_silvio.sql', import.meta.url), svSql);
