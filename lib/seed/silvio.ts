/* Feito por Michel Brotherhood */
import { uid } from '../engine';
import type { ComparisonRow, DocSection, Plan, Proposal } from '../types';

const sec = (where: DocSection['where'], label: string, title: string, groups: [string, string[]][], extra: { intro?: string; note?: string } = {}): DocSection => ({
  id: uid(), where, label, title, ...extra, groups: groups.map(([t, items]) => ({ id: uid(), title: t, items })),
});
const steps = (rows: [string, number][]) => rows.map(([label, amount]) => ({ id: uid(), label, amount }));

/** Proposta do Silvio Bamboli: blog de finanças pessoais. Dois planos alternativos (Essencial e Personalizado), pagamento 50/50. Rascunho. */
export function buildSilvio(seq = 6, now = new Date()): Proposal {
  const sections: DocSection[] = [
    sec('mid', 'Publicação', 'Publicação de artigos', [
      ['Como funciona', [
        'Você escreve e publica seus próprios artigos, com autonomia, pelo painel de gestão do blog',
        'Nenhum dos planos limita a quantidade de artigos pelo pacote de desenvolvimento',
        'A capacidade de armazenamento e de uso depende dos serviços de hospedagem contratados',
        'Não há pacote de cadastro inicial de artigos',
        'O painel utiliza uma ferramenta de gestão de conteúdo existente; o desenvolvimento de um painel administrativo exclusivo não está incluído',
      ]],
    ], { intro: 'O painel permite criar, editar e publicar artigos, imagens, categorias e links, sem depender de terceiros para manter o blog atualizado.' }),

    sec('mid', 'Monetização', 'Publicidade e links de afiliados', [
      ['Onde os anúncios podem aparecer', [
        'Essencial: um anúncio poderá aparecer depois que o visitante terminar de ler o artigo',
        'Personalizado: os anúncios poderão aparecer antes da leitura, entre trechos do texto e após o artigo',
        'Essas configurações são aplicadas ao modelo dos artigos e não representam uma quantidade total de anúncios contratados ou vendidos',
      ]],
      ['Ativação da publicidade', [
        'Depende de conta aprovada e de código fornecido pela plataforma de publicidade',
        'A instalação do código está incluída, se ele for disponibilizado durante o desenvolvimento',
        'A exibição dos anúncios está sujeita às regras da plataforma',
      ]],
      ['Afiliados da Amazon', [
        'Produtos e links são inseridos manualmente por você nos artigos',
        'No Personalizado, um modelo visual reutilizável facilita recomendar produtos, com imagem, descrição e botão',
        'Não inclui importação de catálogo, integração automática, sincronização de estoque ou atualização automática de preços',
        'A aprovação em programas de afiliados e os resultados financeiros não são garantidos',
      ]],
    ]),

    sec('mid', 'Ajustes', 'Regras dos ajustes', [
      ['Rodadas de ajustes', [
        'Essencial: uma rodada por semana, com os pedidos reunidos em uma lista consolidada',
        'Personalizado: sem limite de rodadas por semana durante o desenvolvimento',
      ]],
      ['Limites', [
        'Os ajustes devem respeitar as páginas, as funcionalidades e a direção visual contratadas',
        'Novas páginas, funcionalidades adicionais ou mudança da direção visual já aprovada são orçadas separadamente',
        'Pedidos que exijam refazer etapas concluídas poderão alterar o cronograma, mediante comunicação prévia',
        'A ausência de limite semanal no Personalizado não significa manutenção permanente após a entrega',
      ]],
    ]),

    sec('mid', 'Processo', 'Processo de execução e entrega', [
      ['Etapas', [
        'Recebimento e organização dos materiais',
        'Apresentação e aprovação do layout',
        'Desenvolvimento e configuração',
        'Testes de navegação, de publicação de artigos e de visualização em celular e computador',
        'Publicação, treinamento e entrega dos acessos',
      ]],
      ['Páginas legais e contas', [
        'Nos dois planos, disponibilizamos as páginas de privacidade, termos de uso e divulgação de afiliados, com textos fornecidos ou aprovados por você; a elaboração jurídica não está incluída',
        'As contas de domínio, hospedagem e serviços externos permanecem em seu nome',
      ]],
    ]),

    sec('mid', 'Responsabilidades', 'Responsabilidades do cliente', [
      ['Para o projeto andar no prazo, você fornece', [
        'Nome, logo e materiais visuais',
        'Textos e imagens das páginas contratadas',
        'Acessos ao domínio e à hospedagem',
        'Links de afiliados e códigos de publicidade',
        'Acessos às ferramentas de mensuração, quando aplicável',
        'Aprovações necessárias para o andamento do projeto',
      ]],
    ]),

    sec('mid', 'Fora do escopo', 'Itens não incluídos', [
      ['Nos dois planos', [
        'Domínio, hospedagem, e-mail, licenças e assinaturas',
        'Criação ou reformulação de identidade visual',
        'Produção de artigos, imagens e demais conteúdos',
        'Recuperação ou migração do site anterior',
        'Gestão contínua de SEO',
        'Gestão de publicidade e de contas de afiliados',
        'Manutenção mensal',
        'Novas funcionalidades após a entrega',
        'Mecanismos específicos de gestão de consentimento, caso necessários à solução escolhida',
      ]],
      ['Somente no plano Essencial', [
        'Busca interna, formulário de contato e configuração de ferramentas de mensuração',
      ]],
    ], { note: 'Qualquer custo externo necessário será apresentado antes da contratação.' }),

    sec('mid', 'Prazo e suporte', 'Prazo e suporte', [
      ['Prazo', [
        'O prazo começa após o pagamento inicial e o recebimento dos materiais e acessos',
        'A espera por materiais, respostas ou aprovações suspende a contagem',
      ]],
      ['Suporte após a entrega', [
        'Os dois planos incluem 30 dias após a entrega para correção de falhas relacionadas ao escopo contratado',
        'Esse suporte não inclui novas funcionalidades, alterações de conteúdo ou problemas causados por modificações de terceiros',
      ]],
    ]),

    sec('after', 'Próximo passo', 'Próximo passo', [], {
      intro: 'Escolha o plano e formalize a contratação para começarmos o projeto.',
    }),
  ];

  const essencial: Plan = {
    id: 'essencial', name: 'Plano Essencial', flag: '', flagTone: 'cyan', price: 2500,
    tagline: 'Blog pronto para publicar, com painel de gestão, SEO técnico inicial e publicidade abaixo dos artigos.',
    delivery: '10 dias úteis', warranty: '30 dias de suporte após a entrega', revisions: '1 rodada por semana',
    payment: '2 etapas', leadIn: '',
    schedule: [],
    paymentOptions: [
      { id: uid(), label: 'Pagamento em 2 etapas', steps: steps([['Na contratação (50%)', 1250], ['Na conclusão, antes da publicação (50%)', 1250]]) },
    ],
    highlights: [
      'Layout baseado em modelo predefinido, com logo, cores e fontes da marca',
      'Adaptação para celular, tablet e computador',
      'Página inicial, listagem por categorias e modelo de página de artigo',
      'Painel para criar, editar e publicar artigos, imagens, categorias e links',
      'Inserção manual de links de afiliados nos artigos',
      'Publicidade exibida abaixo do texto dos artigos',
      'SEO técnico inicial: títulos, descrições, endereços amigáveis e sitemap',
      'Publicação no domínio do cliente',
      'Treinamento remoto de até 30 minutos',
      'Uma rodada de ajustes por semana durante o desenvolvimento',
    ],
  };

  const personalizado: Plan = {
    id: 'completo', name: 'Plano Personalizado', flag: '', flagTone: 'warm', price: 4500,
    tagline: 'Layout personalizado, mais páginas e recursos, publicidade em mais posições e ferramentas de mensuração.',
    delivery: '20 dias úteis', warranty: '30 dias de suporte após a entrega', revisions: 'Sem limite semanal',
    payment: '2 etapas', leadIn: '',
    schedule: [],
    paymentOptions: [
      { id: uid(), label: 'Pagamento em 2 etapas', steps: steps([['Na contratação (50%)', 2250], ['Na conclusão, antes da publicação (50%)', 2250]]) },
    ],
    highlights: [
      'Personalização do modelo de layout, da organização das seções e da navegação',
      'Adaptação para celular, tablet e computador',
      'Página inicial, categorias, página de artigo, página Sobre e página de Contato com formulário',
      'Painel para criar, editar e publicar artigos, imagens, categorias e links',
      'Busca interna de artigos',
      'Inserção manual de links de afiliados e modelo visual reutilizável para recomendar produtos',
      'Publicidade antes do texto, entre trechos do conteúdo e abaixo dos artigos',
      'SEO técnico inicial, Google Search Console e Google Analytics',
      'Publicação no domínio do cliente',
      'Treinamento remoto de até uma hora',
      'Ajustes sem limite de rodadas por semana durante o desenvolvimento',
    ],
  };

  const row = (label: string, a: string, b: string, link?: ComparisonRow['link']): ComparisonRow => ({ id: uid(), label, values: [a, b], ...(link ? { link } : {}) });
  const comparison: ComparisonRow[] = [
    row('Layout', 'Modelo predefinido, com logo, cores e fontes da marca', 'Modelo personalizado: seções e navegação'),
    row('Adaptação para celular, tablet e computador', 'sim', 'sim'),
    row('Página inicial, categorias e página de artigo', 'sim', 'sim'),
    row('Página Sobre', 'não', 'sim'),
    row('Página de Contato com formulário', 'não', 'sim'),
    row('Painel para criar, editar e publicar artigos', 'sim', 'sim'),
    row('Busca interna de artigos', 'não', 'sim'),
    row('Links de afiliados inseridos manualmente', 'sim', 'sim'),
    row('Modelo visual para recomendar produtos', 'não', 'sim'),
    row('Publicidade nos artigos', 'Abaixo do texto', 'Antes, entre trechos e abaixo do texto'),
    row('SEO técnico inicial', 'sim', 'sim'),
    row('Google Search Console', 'não', 'sim'),
    row('Google Analytics', 'não', 'sim'),
    row('Páginas de privacidade, termos e divulgação de afiliados', 'sim', 'sim'),
    row('Publicação no domínio do cliente', 'sim', 'sim'),
    row('Treinamento remoto', 'Até 30 minutos', 'Até 1 hora'),
    row('Ajustes durante o desenvolvimento', '1 rodada por semana', 'Sem limite semanal'),
    row('Suporte após a entrega', '30 dias', '30 dias'),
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
    briefing: 'Silvio Bamboli. Blog de finanças pessoais com artigos evergreen, monetização por publicidade e links de afiliados da Amazon. Já tem nome, identidade visual e domínio; começa do zero, sem recuperar o site anterior. Escreve e publica os próprios artigos. Planos: Essencial (R$ 2.500, 10 dias úteis) e Personalizado (R$ 4.500, 20 dias úteis), ambos 50% na contratação e 50% na conclusão. Suporte de 30 dias. Sem promessa de tráfego, posicionamento ou receita.',
    client: { name: 'Silvio Bamboli', company: '', contact: '', segment: 'Finanças pessoais' },
    headline: 'Blog de finanças pessoais',
    understanding: 'Desenvolvimento de um blog de finanças pessoais para a publicação de artigos evergreen, com painel de gestão para você administrar o conteúdo com autonomia e estrutura preparada para exibir publicidade e links de afiliados da Amazon. O projeto começa do zero, aproveitando o nome, a identidade visual e o domínio que você já possui, sem recuperação de conteúdos do site anterior. Você será responsável por escrever e publicar os próprios artigos. Apresentamos dois planos, Essencial e Personalizado; você escolhe um deles e os valores não se somam.',
    goals: [
      'Publicar e organizar artigos por categorias, com autonomia',
      'Exibir publicidade e links de afiliados em posições definidas no modelo dos artigos',
      'Oferecer boa navegação em celular, tablet e computador',
    ],
    items: [], usePackages: true, recommended: 'essencial', phases: [], deadlineDays: null,
    payment: { entryPct: 0, method: '', installments: '' },
    terms: [
      'Validade: 15 dias corridos.',
      'Os planos são alternativas independentes: você escolhe um e os valores não se somam.',
      'Plano Essencial: R$ 2.500,00, sendo 50% na contratação (R$ 1.250,00) e 50% na conclusão, antes da publicação (R$ 1.250,00). Prazo estimado de 10 dias úteis.',
      'Plano Personalizado: R$ 4.500,00, sendo 50% na contratação (R$ 2.250,00) e 50% na conclusão, antes da publicação (R$ 2.250,00). Prazo estimado de 20 dias úteis.',
    ],
    budgetHint: { min: null, max: null },
    pricesReviewed: true,
    plans: [essencial, personalizado], comparison,
    sections, showPortfolio: true, planStyle: 'alternatives',
  };
}
