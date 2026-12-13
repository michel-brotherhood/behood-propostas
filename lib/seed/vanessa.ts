/* Feito por Michel Brotherhood */
import { uid } from '../engine';
import type { ComparisonRow, DocSection, Plan, Proposal } from '../types';

const sec = (where: DocSection['where'], label: string, title: string, groups: [string, string[]][], extra: { intro?: string; note?: string } = {}): DocSection => ({
  id: uid(), where, label, title, ...extra, groups: groups.map(([t, items]) => ({ id: uid(), title: t, items })),
});
const steps = (rows: [string, number][]) => rows.map(([label, amount]) => ({ id: uid(), label, amount }));

/** Proposta da Vanessa Oliveira: primeira versão de um site de busca por psicólogas. Dois planos alternativos (Essencial e Completo). Rascunho. */
export function buildVanessa(seq = 5, now = new Date()): Proposal {
  const sections: DocSection[] = [
    sec('scope', 'Essencial', 'Plano Essencial · O que está incluído', [
      ['1. Página de apresentação', [
        'Página responsiva para apresentar o projeto',
        'Direcionamento dos visitantes ao questionário e das profissionais ao cadastro',
        'Aproveitamento dos materiais da cliente e do esboço de apresentação, caso esteja disponível',
      ]],
      ['2. Área reservada para psicólogas', [
        'Cadastro, login e edição do próprio perfil',
        'Campos definidos no início do projeto: CRP, apresentação, dados de contato e informações usadas nos filtros, como especialidade e modalidade de atendimento',
      ]],
      ['3. Aprovação do CRP, feita com a Behood', [
        'A psicóloga se cadastra e o perfil fica pendente, sem aparecer nos resultados',
        'A cliente confere o CRP e avisa a Behood, por mensagem, quais perfis aprovar ou recusar',
        'A Behood publica os perfis aprovados; só eles aparecem nos resultados públicos',
        'Não há painel administrativo: a cliente não aprova diretamente no site',
      ]],
      ['4. Questionário público e resultados', [
        'Visitantes respondem ao questionário e consultam os resultados sem criar conta',
        'Exibição dos perfis aprovados que atendam aos critérios selecionados',
        'Orientação para ajustar a busca quando não houver resultados',
        'Acesso direto, em cada perfil, ao canal de contato informado pela profissional',
      ]],
      ['5. Publicação e entrega', [
        'Testes dos fluxos de cadastro, busca e contato, no computador e no celular',
        'Publicação do site',
        'Orientação à cliente sobre como solicitar a liberação de perfis',
        'Manutenção inclusa por 3 meses após a publicação: correção de erros e atualizações técnicas necessárias ao funcionamento do site',
      ]],
    ], { intro: 'Quem busca atendimento responde ao questionário, consulta os perfis aprovados que correspondem aos critérios e entra em contato diretamente com a profissional escolhida.' }),

    sec('scope', 'Completo', 'Plano Completo · O que está incluído', [
      ['Tudo do plano Essencial', [
        'Página de apresentação, área reservada para psicólogas, questionário público, resultados e publicação',
      ]],
      ['Painel administrativo e aprovação do CRP, feita pela cliente', [
        'A psicóloga se cadastra e o perfil fica pendente, sem aparecer nos resultados',
        'A equipe da cliente confere o CRP no painel e aprova ou recusa o perfil com um clique',
        'O perfil aprovado é publicado na hora, sem depender da Behood; só ele aparece nos resultados públicos',
      ]],
      ['SEO técnico', [
        'Título, descrição e endereço amigável em cada página pública',
        'Sitemap e arquivo robots, para os buscadores encontrarem e indexarem o site',
        'Dados estruturados básicos e imagem de compartilhamento para redes sociais e WhatsApp',
        'Otimização de velocidade e de uso no celular',
        'Cadastro do site no Google Search Console e envio do sitemap',
      ]],
      ['Manutenção', [
        'Manutenção inclusa por 3 meses após a publicação: correção de erros e atualizações técnicas necessárias ao funcionamento do site',
      ]],
    ], {
      intro: 'Tudo do Essencial, com autonomia para a equipe da cliente aprovar os perfis e um site preparado para ser encontrado nos buscadores.',
      note: 'O SEO técnico prepara o site para ser encontrado; não garante posição nos resultados do Google.',
    }),

    sec('after', 'Próximo passo', 'Próximo passo', [], {
      intro: 'Escolha o plano e a forma de pagamento, e confirme a proposta para combinarmos a data de início.',
    }),
  ];

  const essencial: Plan = {
    id: 'essencial', name: 'Plano Essencial', flag: 'Para começar', flagTone: 'cyan', price: 2040,
    tagline: 'Página de apresentação, área das profissionais e busca por questionário. A cliente confere o CRP e a Behood publica os perfis.',
    delivery: '10 a 15 dias úteis', warranty: 'Manutenção inclusa por 3 meses após a publicação', revisions: '1 rodada, dentro do escopo',
    payment: 'Por etapas ou à vista', leadIn: '',
    schedule: [
      { id: uid(), name: 'Aceite e primeira entrega', range: '', detail: ['Alinhamento dos campos do perfil, das perguntas do questionário e das regras de busca'], delivery: 'Página de apresentação, na própria semana do aceite' },
      { id: uid(), name: 'Área profissional', range: '', detail: ['Desenvolvimento do cadastro, do login e do perfil das psicólogas'] },
      { id: uid(), name: 'Questionário e resultados', range: '', detail: ['Desenvolvimento do questionário público, da busca e dos resultados'], delivery: 'Versão navegável com o fluxo completo, para validação da cliente' },
      { id: uid(), name: 'Ajustes, testes e publicação', range: '', detail: ['Aplicação dos ajustes acordados, testes finais, publicação e orientação à cliente'] },
    ],
    paymentOptions: [
      { id: uid(), label: 'Opção 1 · Em 3 etapas', hideTotal: true, steps: steps([['50% na contratação', 1200], ['30% na apresentação da versão navegável com o fluxo completo', 720], ['20% na entrega final', 480]]) },
      { id: uid(), label: 'Opção 2 · À vista, com 15% de desconto', steps: steps([['À vista na contratação (desconto de R$ 360)', 2040]]) },
    ],
    highlights: [
      'Página de apresentação responsiva',
      'Cadastro, login e perfil próprio para as psicólogas',
      'Questionário público e resultados, sem criar conta',
      'Contato direto com a profissional escolhida',
      '1 rodada de ajustes',
      'Manutenção inclusa por 3 meses após a publicação',
    ],
  };

  const completo: Plan = {
    id: 'completo', name: 'Plano Completo', flag: 'Com painel e SEO', flagTone: 'warm', price: 3000,
    tagline: 'Tudo do Essencial, com painel para aprovar os perfis e SEO técnico para o site ser encontrado.',
    delivery: '10 a 15 dias úteis', warranty: 'Manutenção inclusa por 3 meses após a publicação', revisions: '1 rodada, dentro do escopo',
    payment: 'Por etapas ou à vista', leadIn: 'Tudo do Essencial, e ainda:',
    schedule: [
      { id: uid(), name: 'Aceite e primeira entrega', range: '', detail: ['Alinhamento dos campos do perfil, das perguntas do questionário e das regras de busca e aprovação'], delivery: 'Página de apresentação, na própria semana do aceite' },
      { id: uid(), name: 'Página pública e área profissional', range: '', detail: ['Desenvolvimento do cadastro, do login e da área profissional'] },
      { id: uid(), name: 'Painel administrativo, questionário e resultados', range: '', detail: ['Desenvolvimento do painel administrativo, do questionário e dos resultados'], delivery: 'Versão navegável com o fluxo completo, para validação da cliente' },
      { id: uid(), name: 'SEO, ajustes, testes e publicação', range: '', detail: ['Configuração do SEO técnico, ajustes acordados, testes finais, publicação e orientação à equipe'] },
    ],
    paymentOptions: [
      { id: uid(), label: 'Opção 1 · Em 3 etapas', hideTotal: true, steps: steps([['50% na contratação', 2100], ['30% na apresentação da versão navegável com o fluxo completo', 1260], ['20% na entrega final', 840]]) },
      { id: uid(), label: 'Opção 2 · À vista, com desconto', steps: steps([['À vista na contratação (desconto de R$ 1.200)', 3000]]) },
    ],
    highlights: [
      'Painel administrativo para aprovar ou recusar cadastros',
      'SEO técnico: indexação, títulos, descrições e velocidade',
      'Google Search Console configurado',
      'Aprovação do CRP pela própria equipe da cliente, com publicação imediata do perfil',
      'Manutenção inclusa por 3 meses após a publicação',
    ],
  };

  const row = (label: string, a: string, b: string, link?: ComparisonRow['link']): ComparisonRow => ({ id: uid(), label, values: [a, b], ...(link ? { link } : {}) });
  const comparison: ComparisonRow[] = [
    row('Página de apresentação responsiva', 'sim', 'sim'),
    row('Cadastro, login e perfil das psicólogas', 'sim', 'sim'),
    row('Questionário público e resultados', 'sim', 'sim'),
    row('Contato direto com a profissional', 'sim', 'sim'),
    row('Quem aprova o CRP', 'A cliente confere e avisa a Behood', 'A equipe da cliente, direto no painel'),
    row('Quando o perfil é publicado', 'Quando a Behood publica', 'Na hora da aprovação'),
    row('Painel administrativo', 'não', 'sim'),
    row('SEO técnico', 'não', 'sim'),
    row('Manutenção inclusa', '3 meses', '3 meses'),
    row('Prazo estimado', '', '', 'delivery'),
    row('Investimento', '', '', 'price'),
  ];

  const iso = now.toISOString();
  return {
    id: uid(),
    number: `BH-${now.getFullYear()}-${String(seq).padStart(3, '0')}`,
    status: 'rascunho',
    createdAt: iso, updatedAt: iso,
    validityDays: 15,
    briefing: 'Vanessa Oliveira. Primeira versão de um site de busca por psicólogas, inspirado na jornada da PsicoMatch. Tom profissional e direto. Dois planos: Essencial (R$ 2.400 por etapa 50/30/20 ou R$ 2.040 à vista, sem painel administrativo) e Completo (R$ 4.200 por etapa 50/30/20 ou R$ 3.000 à vista, com painel e SEO técnico). Prazo de 10 a 15 dias úteis nos dois. Manutenção inclusa por 3 meses, depois negociada. Primeira entrega na semana do aceite.',
    client: { name: 'Vanessa Oliveira', company: '', contact: '', segment: 'Psicologia' },
    headline: 'Site de busca por psicólogas: primeira versão',
    understanding: 'Apresentar o projeto e permitir que pessoas encontrem psicólogas por meio de um questionário público. As profissionais cadastram e atualizam seus próprios perfis, e os cadastros são aprovados após a conferência do CRP. Quem busca atendimento consulta os perfis aprovados que correspondem aos critérios selecionados e entra em contato diretamente com a profissional escolhida. Apresentamos dois planos, Essencial e Completo; você escolhe um deles e os valores não se somam.',
    goals: [],
    items: [], usePackages: true, recommended: 'completo', phases: [], deadlineDays: null,
    payment: { entryPct: 0, method: '', installments: '' },
    terms: [
      'Validade: 15 dias corridos.',
      'Os planos são alternativas independentes: você escolhe um e os valores não se somam.',
      'Plano Essencial: R$ 2.400 por etapa (50% na contratação, R$ 1.200; 30% na apresentação da versão navegável com o fluxo completo, R$ 720; 20% na entrega final, R$ 480) ou R$ 2.040 à vista na contratação, com desconto de 15%, equivalente a R$ 360. Prazo estimado de 10 a 15 dias úteis.',
      'Plano Completo: R$ 4.200 por etapa (50% na contratação, R$ 2.100; 30% na apresentação da versão navegável com o fluxo completo, R$ 1.260; 20% na entrega final, R$ 840) ou R$ 3.000 à vista na contratação, com desconto de R$ 1.200. Prazo estimado de 10 a 15 dias úteis.',
      'Com o aceite da proposta, a primeira entrega acontece na própria semana: a página de apresentação, para validação.',
      'Os dois planos incluem uma rodada de ajustes dentro do escopo e manutenção por 3 meses após a publicação, para correção de erros e atualizações técnicas necessárias ao funcionamento do site.',
      'Após 3 meses de uso, a manutenção será negociada.',
      'Aprovação do CRP: no plano Essencial, a cliente confere o CRP e avisa a Behood, que publica os perfis aprovados (não há painel). No plano Completo, a equipe da cliente aprova ou recusa os perfis diretamente no painel administrativo, e o perfil é publicado na hora.',
      'O SEO técnico do plano Completo prepara o site para ser encontrado nos buscadores; não garante posição nos resultados do Google.',
      'Domínio, hospedagem e eventuais serviços de terceiros são pagos à parte.',
      'O prazo é contado a partir do aceite, do pagamento inicial e do recebimento dos campos e materiais necessários para começar.',
      'A busca funciona com os critérios selecionados no questionário.',
      'Fora do escopo desta primeira versão: pontuação de compatibilidade, validação automática do CRP, cadastro para visitantes, agendamento e pagamentos de sessões.',
    ],
    budgetHint: { min: null, max: null },
    pricesReviewed: true,
    plans: [essencial, completo], comparison,
    scheduleNote: 'Prazo estimado de 10 a 15 dias úteis nos dois planos, contado a partir do aceite, do pagamento inicial e do recebimento dos materiais necessários. A primeira entrega, a página de apresentação, acontece na própria semana do aceite. Se o esboço ainda estiver em elaboração, combinamos um conteúdo inicial para a página.',
    sections, showPortfolio: true, planStyle: 'alternatives',
  };
}
