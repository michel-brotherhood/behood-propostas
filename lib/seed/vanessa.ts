/* Feito por Michel Brotherhood */
import { uid } from '../engine';
import type { DocSection, Plan, Proposal } from '../types';

const sec = (where: DocSection['where'], label: string, title: string, groups: [string, string[]][], extra: { intro?: string; note?: string } = {}): DocSection => ({
  id: uid(), where, label, title, ...extra, groups: groups.map(([t, items]) => ({ id: uid(), title: t, items })),
});
const steps = (rows: [string, number][]) => rows.map(([label, amount]) => ({ id: uid(), label, amount }));

/** Proposta da Vanessa Oliveira: primeira versão de um site de busca por psicólogas. Um escopo, duas condições de pagamento. Rascunho. */
export function buildVanessa(seq = 5, now = new Date()): Proposal {
  const sections: DocSection[] = [
    sec('scope', 'Escopo', 'Escopo da primeira versão', [
      ['1. Página de apresentação', [
        'Página responsiva para apresentar o projeto',
        'Direcionamento dos visitantes ao questionário e das profissionais ao cadastro',
        'Aproveitamento dos materiais da cliente e do esboço de apresentação, caso esteja disponível',
      ]],
      ['2. Área reservada para psicólogas', [
        'Cadastro, login e edição do próprio perfil',
        'Campos definidos no início do projeto: CRP, apresentação, dados de contato e informações usadas nos filtros, como especialidade e modalidade de atendimento',
      ]],
      ['3. Aprovação manual do CRP', [
        'Painel administrativo simples para a equipe da cliente consultar cadastros pendentes, conferir o CRP e aprovar ou recusar perfis',
        'Apenas perfis aprovados aparecem nos resultados públicos',
      ]],
      ['4. Questionário público e resultados', [
        'Visitantes respondem ao questionário e consultam os resultados sem criar conta',
        'Exibição dos perfis aprovados que atendam aos critérios selecionados',
        'Orientação para ajustar a busca quando não houver resultados',
        'Acesso direto, em cada perfil, ao canal de contato informado pela profissional',
      ]],
      ['5. Publicação e entrega', [
        'Testes dos fluxos de cadastro, aprovação, busca e contato, no computador e no celular',
        'Publicação do site',
        'Orientação à equipe sobre a aprovação de cadastros',
      ]],
    ], { intro: 'Quem busca atendimento responde ao questionário, consulta os perfis aprovados que correspondem aos critérios e entra em contato diretamente com a profissional escolhida.' }),

    sec('after', 'Próximo passo', 'Próximo passo', [], {
      intro: 'Escolha a forma de pagamento e confirme a proposta para combinarmos a data de início.',
    }),
  ];

  const plan: Plan = {
    id: 'essencial', name: 'Site de busca por psicólogas · 1ª versão', flag: '', flagTone: 'cyan', price: 3570,
    tagline: 'Página de apresentação, área das profissionais, aprovação de CRP e busca por questionário.',
    delivery: '15 a 25 dias úteis', warranty: '30 dias de correção de erros após a publicação', revisions: '1 rodada, dentro do escopo',
    payment: 'Por etapas ou à vista', leadIn: '',
    schedule: [
      { id: uid(), name: 'Alinhamento', range: '', detail: ['Página de apresentação, campos do perfil, perguntas do questionário e regras de busca e aprovação'] },
      { id: uid(), name: 'Página pública e área profissional', range: '', detail: ['Desenvolvimento da página pública, do cadastro, do login e da área profissional'] },
      { id: uid(), name: 'Painel administrativo, questionário e resultados', range: '', detail: ['Desenvolvimento do painel administrativo, do questionário e dos resultados'], delivery: 'Versão navegável com o fluxo completo, para validação da cliente' },
      { id: uid(), name: 'Ajustes, testes e publicação', range: '', detail: ['Aplicação dos ajustes acordados, testes finais, publicação e orientação à equipe'] },
    ],
    paymentOptions: [
      { id: uid(), label: 'Opção 1 · R$ 4.200 por etapa', steps: steps([['50% na contratação', 2100], ['30% na apresentação da versão navegável com o fluxo completo', 1260], ['20% na entrega final', 840]]) },
      { id: uid(), label: 'Opção 2 · À vista, com 15% de desconto', steps: steps([['À vista na contratação (desconto de R$ 630)', 3570]]) },
    ],
    highlights: [
      'Página de apresentação responsiva',
      'Cadastro, login e perfil próprio para as psicólogas',
      'Aprovação manual do CRP em painel administrativo',
      'Questionário público e resultados, sem criar conta',
      'Contato direto com a profissional escolhida',
      '1 rodada de ajustes e 30 dias de correção de erros',
    ],
  };

  const iso = now.toISOString();
  return {
    id: uid(),
    number: `BH-${now.getFullYear()}-${String(seq).padStart(3, '0')}`,
    status: 'rascunho',
    createdAt: iso, updatedAt: iso,
    validityDays: 15,
    briefing: 'Vanessa Oliveira. Primeira versão de um site de busca por psicólogas, inspirado na jornada da PsicoMatch. Tom profissional e direto. Investimento: R$ 4.200 por etapa (50/30/20) ou R$ 3.570 à vista (15% de desconto). Prazo de 15 a 25 dias úteis.',
    client: { name: 'Vanessa Oliveira', company: '', contact: '', segment: 'Psicologia' },
    headline: 'Site de busca por psicólogas: primeira versão',
    understanding: 'Apresentar o projeto e permitir que pessoas encontrem psicólogas por meio de um questionário público. As profissionais cadastram e atualizam seus próprios perfis. A equipe da cliente confere o CRP e aprova os cadastros. Quem busca atendimento consulta os perfis aprovados que correspondem aos critérios selecionados e entra em contato diretamente com a profissional escolhida.',
    goals: [],
    items: [], usePackages: true, recommended: 'essencial', phases: [], deadlineDays: null,
    payment: { entryPct: 0, method: '', installments: '' },
    terms: [
      'Validade: 15 dias corridos.',
      'Investimento: R$ 4.200 por etapa (50% na contratação, R$ 2.100; 30% na apresentação da versão navegável com o fluxo completo, R$ 1.260; 20% na entrega final, R$ 840) ou R$ 3.570 à vista na contratação, com desconto de 15% sobre o valor total, equivalente a R$ 630.',
      'O valor inclui uma rodada de ajustes dentro do escopo e 30 dias após a publicação para correção de erros nas funcionalidades entregues.',
      'Domínio, hospedagem e eventuais serviços de terceiros são pagos à parte.',
      'O prazo de 15 a 25 dias úteis é contado a partir da confirmação do projeto, do pagamento inicial e do alinhamento dos campos e materiais necessários para começar.',
      'A busca funciona com os critérios selecionados no questionário.',
      'Fora do escopo desta primeira versão: pontuação de compatibilidade, validação automática do CRP, cadastro para visitantes, agendamento e pagamentos de sessões.',
    ],
    budgetHint: { min: null, max: null },
    pricesReviewed: true,
    plans: [plan], comparison: [],
    scheduleNote: 'Prazo estimado de 15 a 25 dias úteis, contado a partir da confirmação do projeto, do pagamento inicial e do alinhamento dos campos e materiais necessários para começar. Se o esboço ainda estiver em elaboração, combinamos um conteúdo inicial para a página de apresentação.',
    sections, showPortfolio: true, planStyle: 'alternatives',
  };
}
