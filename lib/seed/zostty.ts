/* Feito por Michel Brotherhood */
import { uid } from '../engine';
import type { ComparisonRow, DocSection, Plan, Proposal } from '../types';

const sec = (where: DocSection['where'], label: string, title: string, groups: [string, string[]][], extra: { intro?: string; note?: string } = {}): DocSection => ({
  id: uid(), where, label, title, ...extra, groups: groups.map(([t, items]) => ({ id: uid(), title: t, items })),
});
const steps = (rows: [string, number][]) => rows.map(([label, amount]) => ({ id: uid(), label, amount }));

/** Proposta da Zostty: dois planos alternativos (Essential e Premium). O que está incluso vem antes do investimento. Rascunho. */
export function buildZostty(seq = 4, now = new Date()): Proposal {
  const sections: DocSection[] = [
    sec('scope', 'Essential', 'Zostty Essential · O que está incluído', [
      ['Website institucional', [
        'Design personalizado conforme a identidade visual da Zostty',
        'Interface moderna, minimalista e tecnológica',
        'Efeitos visuais e animações suaves',
        'Adaptação para computadores, tablets e smartphones',
        'Apresentação da empresa',
        'Como funciona a plataforma',
        'Apresentação das recompensas e ZCoins',
        'Sobre a Zostty',
        'Perguntas frequentes',
        'Contato e canais de suporte',
        'Páginas de Termos de Uso, Política de Privacidade e Política de Cookies',
      ]],
      ['Zostty App Store', [
        'Página exclusiva para apresentação dos aplicativos',
        'Catálogo de aplicativos da empresa',
        'Apresentação de nome, descrição, ícone e versão',
        'Download direto dos arquivos APK',
        'Estrutura preparada para inclusão de novos aplicativos',
      ]],
      ['Painel administrativo', [
        'Acesso administrativo autenticado',
        'Cadastro e edição de aplicativos',
        'Upload e atualização de arquivos APK',
        'Gerenciamento de informações dos aplicativos',
        'Publicação e despublicação de aplicativos',
      ]],
      ['Recursos técnicos', [
        'SEO técnico básico',
        'Otimização de desempenho',
        'Controles de segurança e validação de arquivos',
        'Integração com domínio próprio',
        'Configuração HTTPS',
        'Publicação na hospedagem do cliente',
        'Website em português',
      ]],
    ], { intro: 'Uma presença digital estratégica, desenvolvida para o lançamento da marca: website institucional personalizado e central própria de distribuição de aplicativos Android.' }),

    sec('scope', 'Premium', 'Zostty Premium · O que está incluído', [
      ['Website institucional', [
        'Todos os recursos da modalidade Essential',
        'UX/UI personalizado de alto padrão',
        'Design system digital alinhado à identidade da marca',
        'Animações e microinterações personalizadas',
        'Efeitos de Glassmorphism',
        'Elementos gráficos exclusivos para a experiência digital',
        'Páginas institucionais independentes',
        'Navegação e arquitetura de informação aprimoradas',
        'Website bilíngue: português e inglês',
        'Chatbot de atendimento no website',
      ]],
      ['Zostty App Store', [
        'Todos os recursos da modalidade Essential',
        'Experiência visual aprimorada para apresentação dos aplicativos',
        'Página individual de apresentação de cada aplicativo',
        'Galeria de imagens e capturas de tela',
        'Informações detalhadas sobre os aplicativos',
        'Contabilização de solicitações de download',
      ]],
      ['Painel administrativo', [
        'Todos os recursos da modalidade Essential',
        'Interface administrativa ampliada',
        'Gerenciamento de imagens dos aplicativos',
        'Indicadores de downloads por aplicativo',
        'Visualização consolidada dos aplicativos cadastrados',
      ]],
      ['Recursos técnicos', [
        'SEO técnico ampliado',
        'Otimização de desempenho e experiência de navegação',
        'Integração com Google Analytics',
        'Configuração de eventos de conversão',
        'Gerenciamento de consentimento de cookies para ferramentas de rastreamento',
        'Arquitetura preparada para futuras evoluções',
        'Controles de segurança e validação de arquivos',
        'Publicação na hospedagem do cliente',
      ]],
    ], { intro: 'Uma experiência digital completa, com foco em posicionamento, diferenciação e crescimento da marca: mais sofisticação visual, autonomia administrativa e capacidade de mensuração.' }),

    sec('after', 'Processo', 'Metodologia de desenvolvimento', [
      ['Etapa 1 · Planejamento', ['Alinhamento de requisitos, arquitetura de informação, levantamento de materiais e definição da estrutura tecnológica']],
      ['Etapa 2 · Design e experiência', ['Desenvolvimento da identidade visual aplicada ao website, estrutura de navegação e apresentação da interface para aprovação']],
      ['Etapa 3 · Desenvolvimento', ['Implementação do website, App Store, painel administrativo e funcionalidades contratadas']],
      ['Etapa 4 · Testes e homologação', ['Validação de responsividade, funcionalidades, segurança, desempenho e fluxos de download']],
      ['Etapa 5 · Publicação', ['Configuração do ambiente de produção, publicação no domínio oficial e orientações para utilização do painel administrativo']],
    ]),

    sec('after', 'Manutenção', 'Manutenção e sustentação (opcional)', [
      ['Essential Care · R$ 250,00/mês', [
        'Monitoramento de disponibilidade',
        'Atualizações técnicas e de segurança',
        'Verificação periódica das funcionalidades',
        'Suporte técnico para incidentes',
      ]],
      ['Premium Care · R$ 350,00/mês', [
        'Todos os recursos do Essential Care',
        'Acompanhamento de desempenho',
        'Pequenos ajustes técnicos e de conteúdo, dentro do limite contratado',
        'Atendimento prioritário',
      ]],
    ], {
      intro: 'Após a entrega, a Zostty poderá contratar um serviço mensal de manutenção técnica para acompanhamento e sustentação do website.',
      note: 'A contratação da manutenção é opcional e independente do investimento de desenvolvimento. Os limites de atendimento e níveis de serviço serão estabelecidos em contrato específico.',
    }),

    sec('after', 'Opcionais', 'Serviços opcionais', [
      ['Agentes de IA', ['Valor mediante consulta']],
      ['Pentest (teste de intrusão)', ['Valor mediante consulta']],
    ], {
      intro: 'Serviços adicionais, que podem ser contratados junto ou depois do projeto.',
      note: 'Escopo e investimento definidos sob consulta, após entendermos a necessidade da Zostty. Não estão incluídos nos valores dos planos.',
    }),

    sec('after', 'Responsabilidades', 'Responsabilidades e condições gerais', [
      ['Condições gerais', [
        'A Zostty será responsável pelo fornecimento da identidade visual, textos institucionais, materiais dos aplicativos e documentos jurídicos',
        'Na modalidade Premium, a tradução em inglês deverá ser fornecida ou aprovada pelo cliente, sendo a produção da tradução um serviço não contemplado no investimento',
        'A publicação será realizada no domínio e hospedagem existentes, mediante validação de compatibilidade técnica',
        'Eventuais custos adicionais de infraestrutura, armazenamento, tráfego, licenças e serviços de terceiros não estão inclusos',
        'Os aplicativos disponibilizados deverão ser de titularidade da Zostty ou possuir autorização de distribuição',
        'O projeto contempla até duas rodadas de ajustes visuais dentro do escopo contratado',
        'Os prazos serão contabilizados após a confirmação da contratação e disponibilização dos materiais necessários',
        'Funcionalidades adicionais ou alterações de escopo serão avaliadas e orçadas separadamente',
        'Garantia técnica de 90 dias para correção de defeitos relacionados ao desenvolvimento contratado',
      ]],
      ['Funcionalidades não contempladas', [
        'Desenvolvimento de aplicativos Android ou iOS',
        'Desenvolvimento do sistema de recompensas e ZCoins',
        'Carteira digital, pagamentos e resgates via Pix',
        'Cadastro de usuários finais da plataforma',
        'Integrações com sistemas internos ou APIs externas não especificadas',
        'Marketplace de aplicativos de terceiros',
        'Desenvolvimento de blog ou portal de notícias',
      ]],
    ]),

    sec('after', 'Considerações', 'Considerações finais', [], {
      intro: 'Mais do que desenvolver um website, esta proposta tem como objetivo estabelecer uma presença digital que represente o posicionamento da Zostty, facilite o acesso aos seus aplicativos e acompanhe o crescimento da empresa. As duas modalidades foram estruturadas para atender diferentes momentos de investimento, preservando a qualidade, a segurança e a profissionalização da marca.',
    }),
  ];

  const p1: Plan = {
    id: 'essencial', name: 'Zostty Essential', flag: 'Lançamento da marca', flagTone: 'cyan', price: 3500,
    tagline: 'Website institucional personalizado e central própria de aplicativos Android.',
    delivery: '10 a 15 dias úteis', warranty: '90 dias de garantia técnica', revisions: '2 rodadas, dentro do escopo',
    payment: '2 etapas', leadIn: '',
    schedule: [],
    paymentOptions: [
      { id: uid(), label: 'Pagamento em 2 etapas', steps: steps([['50% na contratação', 1750], ['50% na entrega', 1750]]) },
    ],
    highlights: [
      'Website institucional personalizado, responsivo e em português',
      'Zostty App Store com download direto de APK',
      'Painel administrativo para cadastrar e publicar aplicativos',
      'SEO técnico básico, HTTPS e domínio próprio',
      'Segurança e validação de arquivos',
    ],
  };
  const p2: Plan = {
    id: 'completo', name: 'Zostty Premium', flag: 'Experiência completa', flagTone: 'warm', price: 6500,
    tagline: 'Mais sofisticação visual, autonomia administrativa e capacidade de mensuração.',
    delivery: '15 a 20 dias úteis', warranty: '90 dias de garantia técnica', revisions: '2 rodadas, dentro do escopo',
    payment: '3 etapas', leadIn: 'Tudo do Essential, e ainda:',
    schedule: [],
    paymentOptions: [
      { id: uid(), label: 'Pagamento em 3 etapas', steps: steps([['50% na contratação', 3250], ['25% na aprovação visual', 1625], ['25% na entrega', 1625]]) },
    ],
    highlights: [
      'UX/UI de alto padrão, design system e efeitos de Glassmorphism',
      'Site bilíngue: português e inglês',
      'Chatbot de atendimento no website',
      'Página individual por aplicativo, com galeria de imagens',
      'Contagem de downloads e indicadores por aplicativo',
      'Google Analytics, eventos de conversão e consentimento de cookies',
      'SEO técnico ampliado',
    ],
  };
  const plans: Plan[] = [p1, p2];

  const row = (label: string, a: string, b: string, link?: ComparisonRow['link']): ComparisonRow => ({ id: uid(), label, values: [a, b], ...(link ? { link } : {}) });
  const comparison: ComparisonRow[] = [
    row('Design personalizado', 'sim', 'sim'),
    row('Website responsivo', 'sim', 'sim'),
    row('Identidade visual da marca', 'sim', 'sim'),
    row('App Store própria', 'sim', 'sim'),
    row('Download direto de APK', 'sim', 'sim'),
    row('Painel administrativo', 'Básico', 'Ampliado'),
    row('Cadastro de novos aplicativos', 'sim', 'sim'),
    row('Segurança e validação de arquivos', 'sim', 'sim'),
    row('Formulário de contato', 'sim', 'sim'),
    row('SEO técnico', 'Básico', 'Ampliado'),
    row('Animações', 'Simples', 'Personalizadas'),
    row('Páginas institucionais', 'Concentradas', 'Independentes'),
    row('Design system digital', 'não', 'sim'),
    row('Elementos gráficos personalizados', 'não', 'sim'),
    row('Página individual por aplicativo', 'não', 'sim'),
    row('Estatísticas de downloads', 'não', 'sim'),
    row('Google Analytics', 'não', 'sim'),
    row('Versão em inglês', 'não', 'sim'),
    row('Chatbot de atendimento', 'não', 'sim'),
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
    briefing: 'Zostty: website institucional e App Store própria para distribuição de aplicativos Android (APK). Duas modalidades: Essential (R$ 3.500, 10 a 15 dias úteis, 50/50) e Premium (R$ 6.500, 15 a 20 dias úteis, 50/25/25). Manutenção opcional: Essential Care R$ 250/mês e Premium Care R$ 350/mês. Opcionais: agentes de IA e Pentest, valor mediante consulta.',
    client: { name: 'Zostty', company: 'Zostty', contact: '', segment: 'Tecnologia · recompensas digitais' },
    headline: 'Zostty: website institucional e App Store para o lançamento da marca',
    understanding: 'Desenvolvimento de uma presença digital estratégica para a Zostty, com foco em posicionamento de marca, credibilidade, experiência do usuário e distribuição de seus aplicativos. O projeto será desenvolvido com identidade visual personalizada, alinhada ao posicionamento da Zostty como um ecossistema tecnológico de recompensas digitais, transmitindo inovação, segurança e confiança. Apresentamos duas modalidades, Essential e Premium; você escolhe uma delas e os valores não se somam.',
    goals: [
      'Fortalecer o posicionamento digital da Zostty',
      'Apresentar a empresa, seu propósito e modelo de negócio',
      'Explicar o funcionamento da plataforma e das recompensas',
      'Facilitar o acesso e download dos aplicativos',
      'Estabelecer uma experiência digital moderna e intuitiva',
      'Construir uma estrutura tecnológica preparada para futuras expansões',
    ],
    items: [], usePackages: true, recommended: 'essencial', phases: [], deadlineDays: null,
    payment: { entryPct: 0, method: '', installments: '' },
    terms: [
      'Validade: 15 dias corridos a partir da apresentação.',
      'As modalidades são alternativas independentes: você escolhe uma e os valores não se somam.',
      'Zostty Essential: R$ 3.500,00, sendo 50% na contratação (R$ 1.750,00) e 50% na entrega (R$ 1.750,00). Prazo estimado de 10 a 15 dias úteis.',
      'Zostty Premium: R$ 6.500,00, sendo 50% na contratação (R$ 3.250,00), 25% na aprovação visual (R$ 1.625,00) e 25% na entrega (R$ 1.625,00). Prazo estimado de 15 a 20 dias úteis.',
      'Os prazos são contados após a confirmação da contratação e a disponibilização dos materiais necessários.',
      'Manutenção opcional e independente: Essential Care R$ 250,00/mês e Premium Care R$ 350,00/mês, com níveis de serviço definidos em contrato específico.',
      'Agentes de IA e Pentest são serviços opcionais, com valor mediante consulta.',
      'Custos de infraestrutura, armazenamento, tráfego, licenças e serviços de terceiros não estão inclusos.',
    ],
    budgetHint: { min: null, max: null },
    pricesReviewed: true,
    plans, comparison,
    sections, showPortfolio: true, planStyle: 'alternatives',
  };
}
