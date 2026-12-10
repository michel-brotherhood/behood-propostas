/* Feito por Michel Brotherhood */
import assert from 'node:assert/strict';
import { DEFAULT_CATALOG } from '../lib/catalog';
import { buildProposal, extract, packageTotals, parseBR, validate, whatsappText } from '../lib/engine';

const NOW = new Date('2026-11-23T12:00:00-03:00');

const B1 = `Cliente: Berton Botequim
Contato: (21) 99999-1234
Segmento: restaurante
Objetivo: aumentar pedidos de almoço pelo WhatsApp
Situação: hoje o cardápio é enviado por imagem e a equipe responde tudo manualmente
Escopo:
- cardápio do dia
- botão de pedido no WhatsApp
Prazo: 3 semanas
Orçamento: R$ 4 mil
Precisamos de uma landing page de alta conversão.`;

const B2 = `Empresa: Clínica Vita
Nome: Dra. Marina
marina@clinicavita.com.br
Queremos um sistema de agendamento com painel administrativo e um chatbot no WhatsApp para triagem.
Hoje usamos planilha. Orçamento entre R$ 20.000 e R$ 35.000. Prazo de 3 meses. Precisa de treinamento.`;

const B3 = `quero uma loja virtual para vender camisetas, com checkout Pix. investimento até R$ 12.000, preciso em 45 dias`;

const B4 = `oi, preciso de ajuda com o meu negócio`;

// parseBR
assert.equal(parseBR('15.000'), 15000);
assert.equal(parseBR('15', 'mil'), 15000);
assert.equal(parseBR('15,5'), 15.5);

// B1
{
  const x = extract(B1, DEFAULT_CATALOG, NOW);
  assert.equal(x.company, 'Berton Botequim');
  assert.match(x.contact, /99999-1234/);
  assert.equal(x.deadlineDays, 21);
  assert.equal(x.budgetMax, 4000);
  assert.ok(x.serviceIds.includes('landing'));
  assert.ok(!x.serviceIds.includes('site'));
  assert.equal(x.features.length, 2);
  const p = buildProposal(B1, DEFAULT_CATALOG, { seq: 1, now: NOW });
  assert.equal(p.number, 'BH-2026-001');
  assert.equal(p.phases.reduce((s, f) => s + f.days, 0), 21);
  const t = packageTotals(p);
  assert.ok(t[0].once < t[1].once && t[1].once <= t[2].once, 'pacotes crescentes');
  assert.ok(t[2].once > t[1].once || t[2].monthly > t[1].monthly, 'completo se distingue do recomendado');
  assert.ok(t[2].monthly > 0, 'completo traz recorrente');
  // verba 4k < recomendado => sem desconto silencioso, recomenda Essencial
  assert.equal(p.recommended, 'essencial');
  assert.ok(p.understanding.includes('aumentar pedidos'), p.understanding);
  const issues = validate(p, DEFAULT_CATALOG);
  assert.ok(issues.some((i) => /Confirme os valores/.test(i.msg)), 'bloqueia sem revisão de preços');
  p.pricesReviewed = true;
  assert.equal(validate(p, DEFAULT_CATALOG).filter((i) => i.level === 'error').length, 0);
  assert.match(whatsappText(p, 'https://x.y/#p=1'), /Berton Botequim/);
}

// B2
{
  const x = extract(B2, DEFAULT_CATALOG, NOW);
  assert.equal(x.company, 'Clínica Vita');
  assert.equal(x.clientName, 'Dra. Marina');
  assert.match(x.contact, /marina@clinicavita/);
  assert.equal(x.budgetMin, 20000);
  assert.equal(x.budgetMax, 35000);
  assert.equal(x.deadlineDays, 90);
  assert.ok(x.serviceIds.includes('sistema') && x.serviceIds.includes('agente-ia'));
  const p = buildProposal(B2, DEFAULT_CATALOG, { seq: 2, now: NOW });
  assert.ok(p.items.every((i) => i.deliverables.length > 0));
}

// B3
{
  const x = extract(B3, DEFAULT_CATALOG, NOW);
  assert.ok(x.serviceIds.includes('loja'));
  assert.equal(x.budgetMax, 12000);
  assert.equal(x.deadlineDays, 45);
  assert.equal(x.clientName, '');
  const p = buildProposal(B3, DEFAULT_CATALOG, { seq: 3, now: NOW });
  assert.ok(validate(p, DEFAULT_CATALOG).some((i) => /nome do cliente/i.test(i.msg)), 'exige cliente');
}

// B4: briefing vazio de serviço não inventa escopo
{
  const p = buildProposal(B4, DEFAULT_CATALOG, { seq: 4, now: NOW });
  assert.equal(p.items.length, 0);
  assert.ok(validate(p, DEFAULT_CATALOG).some((i) => /Nenhum serviço/.test(i.msg)));
}

console.log('engine: ok');
