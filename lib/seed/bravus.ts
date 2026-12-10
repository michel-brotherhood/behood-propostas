/* Feito por Michel Brotherhood */
import { uid } from '../engine';
import type { ComparisonRow, Item, Plan, Proposal } from '../types';

const item = (name: string, description: string, deliverables: string[], tier: 'base' | 'plus'): Item => ({
  id: uid(), serviceId: 'custom', name, description, deliverables, price: 0, days: 0, tier,
});

/** Proposta única da BRAVUS com dois planos de contratação (o cliente escolhe apenas um). */
export function buildBravus(seq = 1, now = new Date()): Proposal {
  const items: Item[] = [
    item('Site institucional', 'Apresentação da BRAVUS, dos serviços e dos canais de contato. O Essencial traz um site simples e objetivo; o Completo traz um site institucional completo, com estrutura sob medida.', [
      'Apresentação da BRAVUS e dos serviços', 'Contato e chamadas para ação', 'Design responsivo com o logotipo existente',
    ], 'base'),
    item('Trabalhe Conosco e banco de talentos', 'Cadastro permanente de profissionais, que passam a fazer parte da base da BRAVUS.', [
      'Formulário de cadastro permanente de profissionais', 'Envio de currículo em PDF', 'Armazenamento protegido dos currículos',
    ], 'base'),
    item('Painel administrativo protegido', 'Área restrita para a equipe consultar os candidatos com rapidez.', [
      'Acesso com login e controle de permissão', 'Pesquisa por nome', 'Filtros por região e cargo', 'Visualização das informações e acesso aos currículos',
    ], 'base'),
    item('E-mails corporativos', 'Configuração técnica das caixas de e-mail da empresa.', [
      'Configuração técnica de quatro e-mails corporativos',
    ], 'base'),
    item('Privacidade e LGPD', 'Cuidado especial com os dados pessoais e currículos recebidos.', [
      'Proteção dos currículos e controle de acesso', 'Cuidados de privacidade e LGPD no formulário e no painel',
    ], 'base'),
    item('Qualidade e publicação', 'Entrega pronta para uso, publicada e testada.', [
      'Responsividade em celular, tablet e computador', 'SEO técnico inicial', 'HTTPS', 'Testes e implantação',
    ], 'base'),
    item('Site institucional ampliado', 'Estrutura de site com mais espaço para apresentar a BRAVUS.', ['Site institucional completo, com estrutura e páginas sob medida'], 'plus'),
    item('Área pública de vagas', 'Vitrine pública das oportunidades abertas.', ['Área pública com as vagas disponíveis'], 'plus'),
    item('Gestão de vagas', 'A equipe controla todo o ciclo da vaga pelo painel.', ['Cadastro de vagas', 'Edição', 'Publicação', 'Encerramento'], 'plus'),
    item('Candidaturas por vaga', 'Cada candidatura fica ligada à oportunidade correta.', [
      'Candidaturas associadas a vagas específicas', 'Gestão de candidatos vinculados às oportunidades',
    ], 'plus'),
    item('Dashboard e recrutamento', 'Visão geral para acompanhar o recrutamento.', [
      'Dashboard administrativo com indicadores básicos', 'Estrutura mais abrangente para gerenciamento de recrutamento',
    ], 'plus'),
  ];

  const sch = (rows: [string, string][]) => rows.map(([name, range]) => ({ id: uid(), name, range }));
  const plans: Plan[] = [
    {
      id: 'essencial', name: 'Essencial', flag: 'Menor investimento', flagTone: 'warm', price: 2900,
      tagline: 'A alternativa de menor investimento para publicar o site e organizar o banco de talentos.',
      delivery: 'Até 15 dias corridos', warranty: '30 dias', revisions: 'Ilimitados por 6 meses',
      payment: '50% na contratação e 50% na entrega',
      leadIn: 'Inclui:',
      highlights: [
        'Site institucional simples e objetivo, com a sua marca',
        'Trabalhe Conosco com cadastro permanente e currículo em PDF',
        'Painel protegido com busca por nome e filtros por região e cargo',
        '4 e-mails corporativos configurados',
        'Currículos protegidos, com controle de acesso e LGPD',
        'Ajustes ilimitados por 6 meses após a entrega',
      ],
      schedule: sch([['Alinhamento e conteúdo', 'Dias 1 e 2'], ['Design da interface', 'Dias 3 a 5'], ['Desenvolvimento do site, Trabalhe Conosco e painel', 'Dias 6 a 11'], ['Configuração dos e-mails e testes', 'Dias 12 e 13'], ['Publicação e entrega', 'Dias 14 e 15']]),
    },
    {
      id: 'completo', name: 'Completo', flag: 'Mais funcionalidades', flagTone: 'cyan', price: 5900,
      tagline: 'Site ampliado e recrutamento completo, com vagas, candidaturas e dashboard.',
      delivery: '30 a 45 dias úteis', warranty: '60 dias', revisions: 'Ilimitados por 6 meses',
      payment: '40% na contratação, 30% na aprovação da interface e 30% na entrega',
      leadIn: 'Tudo do Essencial, e ainda:',
      highlights: [
        'Site institucional completo, com estrutura sob medida',
        'Área pública de vagas para atrair candidatos',
        'Cadastro, edição, publicação e encerramento de vagas pelo painel',
        'Candidaturas ligadas a cada vaga e gestão dos candidatos',
        'Dashboard administrativo com indicadores de recrutamento',
        'Ajustes ilimitados por 6 meses após a entrega e 60 dias de garantia',
      ],
      schedule: sch([['Alinhamento e estrutura', '3 a 4 dias úteis'], ['Design e aprovação da interface', '5 a 8 dias úteis'], ['Desenvolvimento do site e da área de vagas', '10 a 14 dias úteis'], ['Painel, candidaturas e dashboard', '6 a 9 dias úteis'], ['Testes, e-mails e privacidade', '3 a 5 dias úteis'], ['Publicação e entrega', '3 a 5 dias úteis']]),
    },
  ];

  const row = (label: string, a: string, b: string, link?: ComparisonRow['link']): ComparisonRow => ({ id: uid(), label, values: [a, b], ...(link ? { link } : {}) });
  const comparison: ComparisonRow[] = [
    row('Site institucional', 'Simples e objetivo', 'Completo, sob medida'),
    row('Apresentação, serviços e contato', 'sim', 'sim'),
    row('Trabalhe Conosco com cadastro permanente e currículo em PDF', 'sim', 'sim'),
    row('Painel protegido com busca por nome e filtros por região e cargo', 'sim', 'sim'),
    row('Configuração técnica de 4 e-mails corporativos', 'sim', 'sim'),
    row('Proteção dos currículos, controle de acesso e LGPD', 'sim', 'sim'),
    row('Responsividade, logotipo, SEO inicial, HTTPS, testes e implantação', 'sim', 'sim'),
    row('Área pública de vagas disponíveis', 'não', 'sim'),
    row('Cadastro, edição, publicação e encerramento de vagas', 'não', 'sim'),
    row('Candidaturas associadas a vagas específicas', 'não', 'sim'),
    row('Gestão de candidatos vinculados às vagas', 'não', 'sim'),
    row('Dashboard administrativo com indicadores básicos', 'não', 'sim'),
    row('Ajustes ilimitados após a entrega', '', '', 'revisions'),
    row('Garantia corretiva', '', '', 'warranty'),
    row('Prazo estimado', '', '', 'delivery'),
  ];

  const iso = now.toISOString();
  return {
    id: uid(),
    number: `BH-${now.getFullYear()}-${String(seq).padStart(3, '0')}`,
    status: 'rascunho',
    createdAt: iso, updatedAt: iso,
    validityDays: 15,
    briefing: 'Proposta única para a BRAVUS com dois planos: Essencial (R$ 2.900) e Completo (R$ 5.900). Site institucional, Trabalhe Conosco com banco de talentos e painel protegido; o Completo soma vagas, candidaturas por vaga e dashboard.',
    client: { name: '', company: 'BRAVUS', contact: '', segment: '' },
    headline: 'Site institucional e portal de recrutamento para a BRAVUS',
    understanding: 'A BRAVUS precisa de uma presença digital que apresente a empresa e os seus serviços e, ao mesmo tempo, organize a captação de profissionais, com os currículos guardados em segurança e fáceis de consultar. Esta proposta reúne dois planos de contratação: o Essencial, de menor investimento, e o Completo, com mais funcionalidades para gerenciar o recrutamento. Você compara as opções e escolhe apenas uma.',
    goals: [
      'Apresentar a BRAVUS e os seus serviços em um site profissional e responsivo',
      'Manter um banco de talentos permanente, com cadastro e currículo em PDF',
      'Dar à equipe um painel protegido para pesquisar e filtrar candidatos',
      'No plano Completo: divulgar vagas e acompanhar candidaturas e indicadores de recrutamento',
    ],
    items, usePackages: true, recommended: 'essencial', phases: [], deadlineDays: null,
    payment: { entryPct: 50, method: 'Pix ou boleto', installments: '' },
    terms: [
      'Esta proposta é válida por 15 dias a partir da data de emissão.',
      'Ambos os planos incluem responsividade, aplicação do logotipo existente, SEO técnico inicial, HTTPS, testes e implantação.',
      'Os custos de domínio, de hospedagem e da contratação das quatro caixas de e-mail não estão incluídos.',
      'Textos, imagens, informações institucionais e documentos legais serão fornecidos ou aprovados pelo cliente.',
      'Os currículos recebem proteção, com controle de acesso ao painel e cuidados de privacidade e LGPD.',
      'Ambos os planos incluem ajustes ilimitados dentro do escopo contratado durante 6 meses após a entrega.',
      'Garantia corretiva de 30 dias no Plano Essencial e de 60 dias no Plano Completo.',
      'Pagamento do Plano Essencial: 50% na contratação e 50% na entrega. Pagamento do Plano Completo: 40% na contratação, 30% na aprovação da interface e 30% na entrega.',
      'Alterações fora do escopo descrito são orçadas separadamente e entram no cronograma somente após aprovação.',
    ],
    budgetHint: { min: null, max: null },
    pricesReviewed: true,
    plans, comparison,
    showPortfolio: true,
    scheduleNote: 'Prazos contados a partir da aprovação, do pagamento inicial e do recebimento dos materiais. O Plano Essencial é contado em dias corridos e o Plano Completo em dias úteis.',
  };
}
