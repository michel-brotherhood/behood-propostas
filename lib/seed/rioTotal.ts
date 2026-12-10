/* Feito por Michel Brotherhood */
import { uid } from '../engine';
import type { ComparisonRow, DocSection, Plan, Proposal } from '../types';

const sec = (where: DocSection['where'], label: string, title: string, groups: [string, string[]][], extra: { intro?: string; note?: string } = {}): DocSection => ({
  id: uid(), where, label, title, ...extra, groups: groups.map(([t, items]) => ({ id: uid(), title: t, items })),
});
const steps = (rows: [string, number][]) => rows.map(([label, amount]) => ({ id: uid(), label, amount }));

/** Proposta da Revista Rio Total: dois planos alternativos (adaptar páginas atuais OU novo site), cada um com duas condições de pagamento. Rascunho. */
export function buildRioTotal(seq = 3, now = new Date()): Proposal {
  const sections: DocSection[] = [
    sec('scope', 'Plano 1', 'Plano 1 · Adaptar as páginas atuais', [
      ['O que muda para a revista', [
        'Leitura melhor no celular, onde hoje a página se ajusta pouco',
        'Continuidade com as ferramentas que a equipe já conhece',
        'Um modelo para ser atualizado aos poucos, no ritmo da revista',
        'Menor mudança na rotina de publicação',
      ]],
      ['O que está incluído', [
        'Adaptação de UMA página-base, escolhida em conjunto com você, para funcionar bem no celular, no tablet e no computador',
        'Verificação de que o modelo serve para as seções No Compasso do Coração e Sabor e Prosa (não inclui entregar essas duas páginas prontas)',
        'Guia ilustrado, com o passo a passo para aplicar o modelo em outras páginas',
        'Uma sessão remota de até 1 hora',
        'Entrega dos arquivos e publicação da página-base aprovada',
      ]],
      ['Como o modelo será usado depois', [
        'Você aplica o modelo nas demais páginas, seguindo o guia',
        'Páginas com estrutura muito diferente podem precisar de uma adaptação, orçada separadamente',
      ]],
      ['Não está incluído', [
        'Aplicação do modelo, página por página, em todo o acervo',
        'Novo desenho da página inicial ou do CooJornal',
        'Painel de administração, migração de plataforma ou novas seções',
        'Publicação recorrente das edições pelo desenvolvedor',
      ]],
      ['Verificação técnica antes da contratação definitiva', [
        'O modelo será feito em HTML e CSS simples, para continuar funcionando com as ferramentas que você usa',
        'Antes de contratar, validamos com você que é possível abrir, editar, salvar e publicar o modelo nessas ferramentas',
        'A pré-visualização do programa de edição pode não ser idêntica à do navegador; a conferência final é feita no navegador',
        'Se algo for incompatível, explicamos e combinamos uma alternativa antes de começar',
      ]],
    ], { intro: 'Aproveita o que a revista já tem e resolve a leitura no celular com o menor impacto na rotina.' }),

    sec('scope', 'Plano 2', 'Plano 2 · Novo site com área de publicação', [
      ['O que muda para a revista', [
        'Publicar matérias sem editar código e sem enviar arquivos por FileZilla',
        'Matérias organizadas por seção, com o mesmo padrão de leitura',
        'Escolha dos destaques da página inicial',
        'Mais autonomia para a equipe no dia a dia',
      ]],
      ['O que está incluído', [
        'Nova página inicial',
        'Modelo de seção e modelo de matéria, para leitura confortável no celular, no tablet e no computador',
        'Configuração inicial de até 20 seções (nome, descrição, imagem ou logotipo e cor)',
        'Área de acesso restrito para um administrador: criar, editar, revisar, publicar e retirar matérias, com rascunhos',
        'Campos da matéria: título, autor, data, texto, imagens e seção',
        'Matérias em destaque na página inicial',
        'Cadastro inicial de até 10 matérias enviadas por você (texto em formato editável e imagens)',
        'Guia ilustrado e até 2 sessões remotas de até 1 hora cada',
        'Entrega dos acessos e dos materiais, e publicação após a aprovação',
      ]],
      ['Sobre os limites', [
        'As 10 matérias valem para o cadastro inicial feito por nós; depois, você segue cadastrando pela área de publicação',
        'Novas seções usam o mesmo modelo; não há layout exclusivo por seção',
      ]],
      ['Tecnologia', [
        'Usaremos uma solução de publicação já consolidada, definida depois de avaliar hospedagem, facilidade de uso, custos e manutenção',
        'Não é um sistema editorial feito sob medida',
        'Antes da contratação definitiva, apresentamos a solução técnica e os custos externos envolvidos',
      ]],
      ['O acervo antigo', [
        'Avaliamos a convivência entre o site novo e o acervo atual, que continua acessível por um link visível',
        'Verificamos conflitos e preservamos os endereços antigos sempre que for tecnicamente viável',
        'Para páginas substituídas, mapeamos e implantamos redirecionamentos',
        'Se a infraestrutura impedir algum ponto, apresentamos uma alternativa para sua aprovação antes de contratar',
        'As páginas antigas mantêm o visual atual até serem adaptadas, uma a uma',
        'Não inclui: migração completa do acervo, correção página por página, reorganização das matérias históricas ou revisão editorial',
      ]],
      ['Segurança e manutenção', [
        'Acesso administrativo protegido desde o início e HTTPS, conforme a hospedagem',
        'Rotina de cópia de segurança, com instruções de acesso e recuperação das cópias, e definição de quem acompanha',
        'Não inclui manutenção contínua da infraestrutura, atualizações periódicas da plataforma nem monitoramento',
      ]],
      ['Não está incluído', [
        'Produção ou revisão de textos, digitalização e tradução',
        'Sistema de assinaturas ou pagamentos, aplicativo e integrações externas',
        'Hospedagem, domínio e licenças pagas',
        'Administração permanente de servidor e funcionalidades não previstas',
        'Publicação recorrente das edições pelo desenvolvedor',
      ]],
    ], { intro: 'Cria uma base nova, com uma área própria para a equipe publicar as matérias.' }),

    sec('after', 'Processo', 'Como o trabalho acontece', [
      ['Etapas', [
        '1. Avaliação prévia dos arquivos e da infraestrutura',
        '2. Confirmação da viabilidade, das entregas e dos custos externos',
        '3. Contratação e pagamento inicial',
        '4. Preparação em ambiente separado do site no ar',
        '5. Apresentação para aprovação',
        '6. Desenvolvimento e ajustes',
        '7. Testes e aprovação final',
        '8. Pagamento final, quando houver',
        '9. Publicação combinada com você',
        '10. Entrega dos materiais e orientação',
      ]],
      ['Plano 2 parcelado: três pagamentos', [
        'R$ 2.500 (50%) na contratação',
        'R$ 1.500 (30%) após a aprovação da apresentação visual, antes do desenvolvimento definitivo',
        'R$ 1.000 (20%) após a aprovação final, antes da publicação',
        'A apresentação visual mostrará a página inicial e os modelos de seção e de matéria, de forma suficiente para a aprovação',
      ]],
    ]),
    sec('after', 'Acompanhamento', 'Ajustes ilimitados após a entrega', [
      ['Como funciona', [
        'Plano 1: 3 meses. Plano 2: 6 meses, contados da entrega e do aceite',
        '"Ajustes ilimitados" significa sem limite de pedidos ligados às entregas contratadas durante o período; não significa ampliar o projeto sem limite',
        'Atendimento com hora marcada e prazo informado conforme a complexidade, sem disponibilidade imediata ou permanente',
        'Pedidos registrados dentro do período são atendidos no prazo combinado, mesmo se concluídos depois dele',
      ]],
      ['Incluído', [
        'Correção de falhas nas entregas contratadas',
        'Pequenos ajustes de espaçamento, alinhamento, leitura e apresentação',
        'Exibição em diferentes telas',
        'Orientação sobre as ferramentas e modelos entregues',
      ]],
      ['Não incluído', [
        'Publicação recorrente de matérias',
        'Páginas extras e novas funcionalidades',
        'Novo desenho de layouts já aprovados',
        'Adaptação de outras páginas do acervo',
        'Manutenção de serviços externos',
        'Recuperação de alterações feitas por você ou por terceiros fora do uso orientado. Problemas no uso normal, conforme o guia, serão avaliados',
      ]],
    ]),
    sec('after', 'Prazos', 'Prazos, responsabilidades e custos externos', [
      ['Prazos', [
        'A contagem começa após a confirmação da viabilidade, a contratação, o pagamento inicial e o recebimento dos materiais essenciais',
        'Esperas por materiais, pagamentos de etapas e aprovações não entram na contagem',
        'Não pedimos o acervo inteiro para começar',
      ]],
      ['Você fornece', [
        'Arquivos, imagens e elementos visuais',
        'Acessos técnicos',
        'Conteúdos iniciais',
        'Aprovações nas etapas',
      ]],
      ['Custos externos', [
        'Hospedagem, domínio, licenças e serviços externos não fazem parte do investimento',
        'Informamos esses custos antes da contratação e não contratamos nada em seu nome sem a sua aprovação',
        'Mudanças nas entregas combinadas podem rever prazo e orçamento, apresentados antes da execução extra',
      ]],
    ]),
    sec('after', 'Cuidados', 'Cuidados na publicação e testes', [
      ['Publicação', [
        'Cópia de segurança antes de qualquer alteração no site no ar',
        'Trabalho em ambiente separado e publicação só após a sua aprovação',
        'Respeito às atualizações dos dias 1 e 16',
        'Cuidado para não sobrescrever arquivos que você atualizou; combinamos a sincronização antes de publicar',
      ]],
      ['Testes', [
        'Leitura e apresentação, navegação e links, imagens, ausência de rolagem lateral e telas de celular, tablet e computador',
        'Plano 1: abrir, editar, salvar e publicar o modelo, e verificar sua aplicação em Cordis e Bocaboa',
        'Plano 2: acesso administrativo, criar e editar matérias, rascunho, publicar e retirar, destaque, cadastro de seções e acesso ao acervo',
      ]],
    ]),
  ];

  const p1: Plan = {
    id: 'essencial', name: '1 · Adaptar as páginas atuais', flag: 'Recomendado para agora', flagTone: 'warm', price: 800,
    tagline: 'Uma página-modelo que funciona bem no celular, usando as ferramentas atuais.',
    delivery: '7 a 12 dias úteis', warranty: '3 meses de ajustes ilimitados', revisions: '',
    payment: 'À vista ou em 2 vezes', leadIn: '',
    schedule: [],
    paymentOptions: [
      { id: uid(), label: 'À vista, na contratação', steps: steps([['Na contratação', 800]]) },
      { id: uid(), label: 'Parcelado em 2 vezes', steps: steps([['Na contratação', 500], ['Após a aprovação final, antes da publicação', 500]]) },
    ],
    highlights: [
      'Uma página-base adaptada para celular, tablet e computador',
      'Verificação para Cordis e Bocaboa',
      'Guia ilustrado e 1 sessão remota de até 1 hora',
      'Publicação da página aprovada',
      '3 meses de ajustes ilimitados',
    ],
  };
  const p2: Plan = {
    id: 'completo', name: '2 · Novo site com área de publicação', flag: 'Mais autonomia', flagTone: 'cyan', price: 4000,
    tagline: 'Site novo, com área própria para publicar matérias sem editar código.',
    delivery: '25 a 40 dias úteis', warranty: '6 meses de ajustes ilimitados', revisions: '',
    payment: 'À vista ou em 3 etapas', leadIn: '',
    schedule: [],
    paymentOptions: [
      { id: uid(), label: 'À vista, na contratação', steps: steps([['Na contratação', 4000]]) },
      { id: uid(), label: 'Parcelado em 3 etapas', steps: steps([['50% na contratação', 2500], ['30% após a aprovação da apresentação visual', 1500], ['20% após a aprovação final, antes da publicação', 1000]]) },
    ],
    highlights: [
      'Nova página inicial e modelos de seção e de matéria',
      'Até 20 seções configuradas e até 10 matérias cadastradas inicialmente',
      'Área restrita: criar, editar, revisar, publicar e retirar matérias',
      'Destaques da página inicial',
      'Acervo antigo acessível, com redirecionamentos quando viável',
      'Guia ilustrado e até 2 sessões remotas',
      '6 meses de ajustes ilimitados',
    ],
  };
  const plans: Plan[] = [p1, p2];

  const row = (label: string, a: string, b: string, link?: ComparisonRow['link']): ComparisonRow => ({ id: uid(), label, values: [a, b], ...(link ? { link } : {}) });
  const comparison: ComparisonRow[] = [
    row('Objetivo', 'Leitura no celular nas páginas atuais', 'Novo site com publicação própria'),
    row('Como editar e publicar', 'Ferramentas atuais', 'Área de publicação'),
    row('Página inicial', 'Não inclui', 'Nova'),
    row('Página-base e modelos', 'Uma página-base', 'Modelos de seção e de matéria'),
    row('Área de publicação', 'não', 'sim'),
    row('Seções configuradas no início', 'Não se aplica', 'Até 20'),
    row('Matérias cadastradas no início', 'Não se aplica', 'Até 10'),
    row('Acervo antigo', 'Continua como está', 'Convive com o novo, com link e redirecionamentos quando viável'),
    row('Orientação', 'Guia + 1 sessão de até 1 h', 'Guia + até 2 sessões de até 1 h'),
    row('Acompanhamento', '3 meses', '6 meses'),
    row('Prazo estimado', '', '', 'delivery'),
  ];

  const iso = now.toISOString();
  return {
    id: uid(),
    number: `BH-${now.getFullYear()}-${String(seq).padStart(3, '0')}`,
    status: 'rascunho',
    createdAt: iso, updatedAt: iso,
    validityDays: 15,
    briefing: 'Revista Rio Total (https://www.revistariototal.com.br/). Cliente: Irene Serra. Revista de escritores, edições nos dias 1 e 16; usa Microsoft Expression Web 4 e FileZilla. Prioridade: adaptar as "páginas azuis" ao celular com uma página-base reaproveitável; referências /cordis/ e /bocaboa/. Hospedagem e tamanho do acervo NÃO confirmados (não afirmar números). Plano 1: R$ 800 à vista ou 2×R$ 500. Plano 2: R$ 4.000 à vista ou R$ 5.000 em 50/30/20. Recomendar o Plano 1. Cliente leiga: linguagem simples, sem apelo à idade ou história pessoal. ATENÇÃO: o briefing citava parcelas de R$ 600 no Plano 1 em um trecho e R$ 500 + R$ 500 em outros; foi usado 2×R$ 500 (R$ 1.000).',
    client: { name: 'Irene Serra', company: 'Revista Rio Total', contact: '', segment: '' },
    headline: 'Revista Rio Total: leitura confortável no celular e dois caminhos para publicar',
    understanding: 'A Revista Rio Total tem leitores fiéis, edições nos dias 1 e 16 e uma forma de trabalhar que a equipe já domina. O ponto a resolver agora é a leitura no celular, principalmente nas páginas azuis. Apresentamos dois caminhos, a partir do que a revista já tem: adaptar uma página-modelo, mantendo as ferramentas atuais, ou criar um novo site com uma área própria para publicar matérias. Você escolhe apenas um; eles não se somam. Recomendamos o Plano 1, por ser o mais alinhado à prioridade atual. O Plano 2 é a alternativa caso você também queira mudar a forma de preparar e publicar as matérias.',
    goals: [
      'Ler bem no celular, no tablet e no computador',
      'Preservar a identidade da revista e as edições dos dias 1 e 16',
      'Ter um modelo que possa ser reaproveitado nas demais páginas',
      'Escolher entre seguir com as ferramentas atuais ou ganhar uma área para publicar matérias',
    ],
    items: [], usePackages: true, recommended: 'essencial', phases: [], deadlineDays: null,
    payment: { entryPct: 0, method: '', installments: '' },
    terms: [
      'Validade: 15 dias corridos.',
      'Os planos são alternativas independentes: você escolhe um plano e uma condição de pagamento, e os valores não se somam.',
      'Plano 1: à vista, R$ 800 na contratação; ou 2 parcelas de R$ 500 (R$ 1.000 no total), sendo a primeira na contratação e a segunda após a aprovação final, antes da publicação.',
      'Plano 2: à vista, R$ 4.000 na contratação; ou R$ 5.000 em 3 etapas: R$ 2.500 na contratação, R$ 1.500 após a aprovação da apresentação visual e R$ 1.000 após a aprovação final, antes da publicação.',
      'Início e prazos: contados após a confirmação da viabilidade, a contratação, o pagamento inicial e o recebimento dos materiais essenciais.',
      'Acompanhamento: 3 meses no Plano 1 e 6 meses no Plano 2, contados da entrega e do aceite, com ajustes ilimitados nos termos descritos nesta proposta.',
      'Mudanças nas entregas combinadas podem rever prazo e orçamento, apresentados antes da execução extra.',
      'Hospedagem, domínio, licenças e serviços externos não estão incluídos e serão informados antes da contratação.',
      'A viabilidade técnica será confirmada antes da contratação definitiva; se houver incompatibilidade, combinamos uma alternativa antes de começar.',
    ],
    budgetHint: { min: null, max: null },
    pricesReviewed: true,
    plans, comparison,
    sections, showPortfolio: true, planStyle: 'alternatives',
  };
}
