/* Feito por Michel Brotherhood */
import { uid } from '../engine';
import type { ComparisonRow, DocSection, Item, Plan, Proposal } from '../types';

const item = (name: string, description: string, deliverables: string[], tier: 'base' | 'plus' = 'base'): Item => ({
  id: uid(), serviceId: 'custom', name, description, deliverables, price: 0, days: 0, tier,
});
const sec = (where: DocSection['where'], label: string, title: string, groups: [string, string[]][], extra: { intro?: string; note?: string } = {}): DocSection => ({
  id: uid(), where, label, title, ...extra, groups: groups.map(([t, items]) => ({ id: uid(), title: t, items })),
});

/** Proposta do Projeto Grael (Instituto Rumo Náutico): dois planos (Essencial e Completo, o cliente escolhe um). Rascunho. */
export function buildGrael(seq = 2, now = new Date()): Proposal {
  const items: Item[] = [
    item('Diagnóstico e planejamento', 'Entender o site atual e organizar o novo portal antes de desenhar e desenvolver.', [
      'Diagnóstico e planejamento do novo portal', 'Reorganização da arquitetura de conteúdo', 'Identificação das URLs prioritárias e dos redirecionamentos acordados',
    ]),
    item('Redesign e experiência do usuário', 'Reformulação visual preservando a identidade do Projeto Grael.', [
      'Reformulação visual, preservando a identidade do Projeto Grael', 'Design da página inicial e das páginas internas', 'Reorganização dos patrocinadores e componentes de indicadores',
    ]),
    item('Desenvolvimento responsivo e bilíngue', 'Portal moderno em português e inglês, com componentes reutilizáveis.', [
      'Desenvolvimento responsivo', 'Site em português e inglês', 'Componentes reutilizáveis e manutenção simplificada',
    ]),
    item('Contato, SEO e desempenho', 'Informações de contato mais acessíveis e uma navegação mais rápida.', [
      'Aprimoramento das áreas de contato', 'SEO técnico inicial', 'Otimização de desempenho',
    ]),
    item('Homologação, publicação e garantia', 'O portal testado, publicado e coberto pela garantia corretiva.', [
      'Homologação e publicação', 'Garantia técnica corretiva',
    ]),
    item('CMS e gestão de conteúdo', 'Painel administrativo para a equipe de Comunicação atualizar o portal.', [
      'Sistema de gerenciamento de conteúdo (CMS)', 'Gestão de notícias e releases', 'Gestão de patrocinadores e apoiadores', 'Gestão de programas e cursos',
      'Gestão de documentos de transparência', 'Atualização de indicadores institucionais',
    ], 'plus'),
    item('Nova página de doações', 'Mais clareza para apoiar a instituição.', [
      'Redesign completo da página de doações', 'Organização das opções de doação e dados de PIX', 'Links para serviços de contribuição existentes',
    ], 'plus'),
    item('Migração de conteúdo e treinamento', 'Conteúdo inicial no CMS e equipe preparada para manter o portal.', [
      'Migração seletiva de conteúdo (até 20 registros)', 'Treinamento remoto da equipe (até 2 horas)',
    ], 'plus'),
  ];

  const sections: DocSection[] = [
    sec('intro', 'Diagnóstico', 'Desafios que orientam o projeto', [
      ['Autonomia', ['Atualizar notícias, páginas, patrocinadores e documentos sem depender de um profissional de desenvolvimento.']],
      ['Organização', ['Programas, cursos, patrocinadores e resultados com navegação mais clara e menos espaço ocupado.']],
      ['Apoio à instituição', ['Experiência de doação mais clara, com os meios de contribuição fáceis de encontrar.']],
      ['Desempenho', ['Páginas mais leves e navegação mais eficiente em dispositivos móveis e computadores.']],
    ], { intro: 'As recomendações apresentadas pela equipe do Projeto Grael e os objetivos do projeto apontam quatro frentes principais.' }),
    sec('intro', 'Benefícios', 'O que muda para a instituição', [
      ['Autonomia', ['A equipe poderá administrar as principais informações do site sem depender de suporte técnico para cada atualização.']],
      ['Organização', ['Informações, programas, patrocinadores e documentos organizados para facilitar a consulta.']],
      ['Presença institucional', ['O novo visual reforça a comunicação da instituição e a apresentação de suas iniciativas.']],
      ['Acessibilidade da informação', ['Portal estruturado para oferecer navegação mais clara e responsiva.']],
      ['Comunicação internacional', ['A versão em inglês continua disponível, permitindo comunicação com visitantes e apoiadores internacionais.']],
      ['Continuidade', ['A estrutura de gerenciamento permite publicar novos conteúdos com os modelos disponibilizados.']],
    ]),

    sec('scope', 'Páginas', 'Estrutura do novo portal', [
      ['Página inicial', ['Apresentação, missão e atuação', 'Principais programas e indicadores de impacto social', 'Notícias em destaque, histórias e resultados', 'Patrocinadores, apoiadores e chamadas para doação', 'Hierarquia definida na etapa de UX/UI']],
      ['Quem somos', ['História, missão e valores', 'Atuação institucional', 'Equipe e estrutura, conforme conteúdo fornecido', 'Trajetória e resultados']],
      ['Programas', ['Programas esportivos, profissionalizantes, ambientais e demais iniciativas informadas', 'Listagem, descrições, fotografias e informações complementares', 'Páginas individuais a partir de modelos reutilizáveis', 'Links para orientações e inscrições, quando aplicáveis']],
      ['Cursos e oficinas', ['Modelo próprio com nome, descrição, público-alvo, fotografias e orientações de participação', 'Não inclui sistema de matrículas, gestão acadêmica ou inscrições complexas']],
      ['Resultados e impacto', ['Apresentação visual dos indicadores institucionais', 'Alunos atendidos e formados, inserção no mercado de trabalho, empresas apoiadoras e histórias de sucesso', 'Todos os números fornecidos e aprovados pelo Projeto Grael']],
      ['Notícias e releases', ['Listagem, página individual, data, imagem de destaque e conteúdo completo', 'Categorias, quando aprovadas, e organização cronológica', 'Compartilhamento por links', 'Publicar, editar e remover pelo CMS']],
      ['Patrocinadores e apoiadores', ['Logotipos, categorias de apoio, links externos opcionais e controle de ordem', 'Layout enxuto, com foco em organização e legibilidade', 'Denominação final validada pela instituição']],
      ['Transparência', ['Upload e substituição de documentos', 'Organização por categorias e por períodos ou anos', 'Download público e edição de títulos e descrições']],
      ['Contato', ['Dados institucionais, telefones, e-mails, endereço e formulário', 'Link de WhatsApp e redes sociais', 'Principais informações também no rodapé']],
      ['Páginas complementares', ['Seja um Aluno e Adote um Proeiro', 'Histórias de sucesso, páginas de programas e de cursos e detalhes de notícias', 'Navegação definitiva definida no planejamento']],
    ], { note: 'Estrutura completa do plano Completo. O plano Essencial reúne a página inicial e as páginas principais, com a mesma identidade visual.' }),
    sec('scope', 'Melhorias', 'Melhorias solicitadas pela equipe', [
      ['Patrocinadores', ['Reduzir o espaço ocupado e melhorar a distribuição dos logotipos', 'Diferenciar patrocinadores e apoiadores', 'Avaliar uma denominação mais representativa para a seção']],
      ['Resultados', ['Reorganizar e atualizar indicadores', 'Facilitar o acesso aos contatos', 'Avaliar a posição dos meios de doação']],
      ['Programas', ['Navegação mais clara e acesso facilitado às informações', 'Melhor apresentação das oficinas profissionalizantes', 'Detalhes individuais dos cursos']],
      ['Quem somos', ['Melhor conexão entre apresentação institucional e programas', 'Conteúdos reorganizados para facilitar a compreensão das atividades']],
      ['Seja um Aluno', ['Maior destaque à seção', 'Informações mais fáceis de localizar', 'Navegação até as orientações de participação']],
      ['Adote um Proeiro', ['Explicar melhor a iniciativa', 'Apresentar informações antes do encaminhamento ao contato responsável']],
      ['Contato', ['Destacar telefones', 'Endereço e informações institucionais no rodapé', 'Contato por WhatsApp facilitado']],
      ['Indicadores e histórias', ['Atualizar números institucionais', 'Melhorar a apresentação dos cases de sucesso', 'Organizar conteúdos dos programas e das histórias de alunos']],
    ], { note: 'Essas recomendações serão validadas durante o planejamento, pois o material fornecido representa uma lista anterior de melhorias.' }),
    sec('scope', 'Doações · Completo', 'Nova página de doações', [
      ['Estrutura proposta', ['Apresentação institucional sobre a importância das doações', 'Impacto: iniciativas e resultados apoiados', 'Formas de contribuição aprovadas pela instituição', 'Chamadas para ação', 'Transparência e confiança, com links para informações e documentos']],
      ['Incluído', ['Redesign completo e layout responsivo', 'Organização das opções de doação e exibição de dados de PIX', 'Links para serviços de contribuição existentes', 'Conteúdo institucional editável e botões de chamada para ação', 'Integração visual com o restante do portal']],
      ['Não inclui', ['Sistema financeiro próprio ou gateway de pagamento', 'Processamento de cartões no servidor do portal', 'Doações recorrentes próprias e conciliação financeira', 'Emissão automática de recibos fiscais', 'Novas integrações financeiras não especificadas']],
    ], { intro: 'Uma experiência mais clara para apresentar as possibilidades de apoio ao Projeto Grael, valorizando o impacto das contribuições.', note: 'A implementação considera os meios de doação já adotados ou aprovados pelo Projeto Grael. Para uma plataforma de arrecadação mais avançada, será elaborado orçamento complementar.' }),
    sec('scope', 'CMS · Completo', 'Painel de gerenciamento e autonomia', [
      ['Páginas institucionais', ['Editar títulos e textos, substituir imagens', 'Criar novas páginas com modelos previamente definidos']],
      ['Notícias', ['Criar e editar publicações e releases', 'Inserir fotografias e alterar datas', 'Publicar ou retirar conteúdos']],
      ['Patrocinadores', ['Cadastrar parceiros e editar nomes', 'Substituir logotipos e atualizar links', 'Reorganizar categorias']],
      ['Transparência', ['Enviar e substituir documentos', 'Organizar períodos e atualizar descrições', 'Disponibilizar downloads']],
      ['Programas', ['Atualizar descrições e informações', 'Substituir fotografias', 'Organizar cursos e atividades']],
      ['Indicadores', ['Atualizar números', 'Modificar descrições e informações de resultados']],
      ['Idiomas', ['Gerenciar textos em português e em inglês', 'Publicar nas versões linguísticas correspondentes']],
      ['Biblioteca de mídia', ['Upload de imagens', 'Seleção de arquivos e organização dos conteúdos']],
      ['Segurança', ['Acesso administrativo autenticado e proteção do painel', 'Controle básico de permissões e gestão de contas autorizadas', 'Configuração segura do ambiente']],
    ], { intro: 'Atualizações rotineiras sem intervenção técnica, usando os modelos e componentes definidos durante o projeto.', note: 'Não está incluída a criação de um editor visual irrestrito ou de um construtor de páginas personalizado.' }),
    sec('scope', 'Idiomas', 'Versão bilíngue', [
      ['Funcionalidades', ['Seletor de idiomas e navegação bilíngue', 'Conteúdo organizado por idioma', 'Estrutura de URLs específica e metadados para cada versão', 'Configuração técnica de hreflang', 'Alternância de idioma nas páginas correspondentes, quando disponíveis']],
      ['Responsabilidade editorial', ['O Projeto Grael fornece ou aprova os textos definitivos nos dois idiomas', 'Tradução profissional e revisão linguística não estão incluídas', 'O CMS gerencia o conteúdo separadamente em cada idioma']],
    ], { intro: 'O portal será desenvolvido em português e em inglês.' }),
    sec('scope', 'Conteúdo · Completo', 'Conteúdo e migração', [
      ['Incluído', ['Aproveitamento dos textos aprovados da página inicial', 'Inserção dos conteúdos institucionais fornecidos', 'Configuração das coleções do CMS e dos modelos reutilizáveis', 'Publicação inicial de até 20 registros de conteúdo', 'Organização das imagens e documentos fornecidos para esses registros', 'Identificação de URLs prioritárias e implementação dos redirecionamentos acordados']],
      ['Limites da migração', ['Os 20 registros podem ser notícias, documentos, programas, patrocinadores ou outros itens das coleções configuradas', 'Inventário e distribuição definidos no planejamento', 'Páginas estruturais do projeto não contam como registros editoriais']],
      ['Não incluído', ['Migração integral do acervo histórico', 'Transcrição de documentos', 'Produção de fotografias', 'Redação profissional de novos textos e tradução de materiais', 'Inserção ilimitada de publicações']],
    ], { intro: 'A instituição pretende aproveitar principalmente os textos da página inicial e reformular os demais conteúdos; por isso, a migração é seletiva.', note: 'A equipe poderá continuar alimentando o conteúdo após a entrega.' }),
    sec('scope', 'Qualidade', 'Desempenho, SEO e acessibilidade', [
      ['Desempenho', ['Otimização de imagens e carregamento eficiente', 'Redução de recursos desnecessários e estratégias de cache', 'Código organizado e responsividade', 'Testes de carregamento e avaliação de indicadores']],
      ['SEO técnico', ['Títulos, metadescrições e URLs amigáveis', 'Sitemap XML e robots.txt', 'Estrutura semântica, redirecionamentos e canonical, quando aplicável', 'Hreflang e preparação para indexação']],
      ['Acessibilidade', ['Navegação por teclado e hierarquia de títulos', 'Contraste, rótulos de formulários e texto alternativo', 'Estrutura semântica e responsividade', 'Critérios avaliados com referência às WCAG']],
    ], { note: 'As metas técnicas serão definidas conforme a infraestrutura e os recursos efetivamente utilizados. Não inclui acompanhamento mensal de SEO, garantia de posicionamento, auditoria ou certificação formal de acessibilidade.' }),

    sec('after', 'Garantia', 'Revisões, treinamento e garantia', [
      ['Revisões', ['Ajustes visuais ilimitados, dentro do escopo aprovado, durante a aprovação da interface', 'Os pedidos de ajuste são reunidos pela instituição de forma consolidada', 'Alterações estruturais após a aprovação das etapas, novas funcionalidades ou mudanças substanciais no escopo podem gerar orçamento complementar', 'Correções de defeitos de implementação são atendidas dentro da garantia corretiva']],
      ['Treinamento', ['Orientação remota de até duas horas com a equipe responsável pelo conteúdo', 'Acesso ao CMS, edição de páginas, notícias, patrocinadores, documentos, indicadores, programas, idiomas e biblioteca de mídia', 'Instruções básicas para as operações rotineiras, para a equipe manter o portal atualizado de forma independente']],
      ['Garantia corretiva', ['Garantia técnica corretiva após a entrega, por 30 dias no plano Essencial e 60 dias no plano Completo, para defeitos comprovadamente relacionados às funcionalidades do escopo aprovado', 'Não inclui novas funcionalidades, mudanças de layout após a entrega ou atualização contínua de conteúdo', 'Não inclui alterações feitas por terceiros, problemas externos de hospedagem ou serviços adicionais', 'A manutenção contínua pode ser contratada separadamente']],
    ]),
    sec('after', 'Responsabilidades', 'Responsabilidades, infraestrutura e exclusões', [
      ['O Projeto Grael disponibiliza', ['Logotipo e identidade visual', 'Textos institucionais e conteúdos em português e inglês', 'Fotografias autorizadas e documentos', 'Informações dos programas, dados dos patrocinadores e indicadores atualizados', 'Informações das formas de doação e dados de contato', 'Acessos de domínio e hospedagem e aprovações durante o desenvolvimento']],
      ['Infraestrutura e custos externos', ['O Projeto Grael informou possuir domínio e hospedagem próprios; a compatibilidade técnica será verificada no planejamento', 'Não incluídos: mensalidades de hospedagem, renovação de domínio e serviços de e-mail', 'Não incluídos: licenças pagas, armazenamento adicional e APIs ou plataformas de terceiros com cobrança própria', 'Migração para nova infraestrutura que exija serviços não previstos', 'Custos adicionais são comunicados previamente e dependem de aprovação']],
      ['Exclusões de escopo', ['Nova marca, vídeos profissionais e fotografia institucional', 'Tradução profissional e redação integral do conteúdo', 'Migração completa do histórico', 'Sistema próprio de pagamentos e gestão de doações recorrentes', 'Sistema de matrículas, gestão de alunos e CRM', 'Automação avançada de comunicação e aplicativo Android ou iOS', 'Manutenção mensal, SEO contínuo, gestão de anúncios e de redes sociais', 'Auditoria jurídica de LGPD e certificação formal de acessibilidade']],
    ], { note: 'A veracidade dos dados institucionais e o direito de uso dos materiais fornecidos são de responsabilidade do Projeto Grael. Novas funcionalidades podem ser avaliadas por orçamento complementar.' }),
  ];

  const step = (name: string, range: string, detail: string[], delivery: string) => ({ id: uid(), name, range, detail, delivery });
  const inst = (rows: [string, number][]) => rows.map(([label, pct]) => ({ id: uid(), label, pct }));
  const essencial: Plan = {
    id: 'essencial', name: 'Essencial', flag: 'Menor investimento', flagTone: 'warm', price: 3200,
    tagline: 'Portal institucional bilíngue simplificado, para renovar a presença digital com menor investimento.',
    delivery: '20 a 30 dias corridos', warranty: '30 dias após a entrega', revisions: 'Ilimitados',
    payment: '50% na contratação e 50% na entrega final',
    installments: inst([['na contratação', 50], ['na entrega final', 50]]),
    leadIn: 'Inclui:',
    highlights: [
      'Redesign visual, preservando a identidade do Projeto Grael',
      'Site em português e inglês',
      'Desenvolvimento responsivo',
      'Página inicial e páginas principais',
      'Áreas de contato aprimoradas, com WhatsApp e redes sociais',
      'SEO técnico inicial e otimização de desempenho',
      'Publicação, verificação de HTTPS e domínio',
      'Ajustes visuais ilimitados',
      'Garantia técnica corretiva de 30 dias após a entrega',
    ],
    schedule: [
      step('Diagnóstico e planejamento', '3 a 4 dias corridos', ['Análise do site atual e definição das páginas principais', 'Organização dos idiomas e identificação das URLs prioritárias'], 'planejamento aprovado.'),
      step('Design e experiência do usuário', '5 a 8 dias corridos', ['Direção visual e página inicial', 'Páginas principais e responsividade'], 'interface para aprovação.'),
      step('Desenvolvimento do portal', '8 a 12 dias corridos', ['Front-end, navegação e estrutura bilíngue', 'Contato, formulários e otimização de desempenho'], 'portal funcional em homologação.'),
      step('Homologação e publicação', '4 a 6 dias corridos', ['Testes de navegação, formulários, idiomas e responsividade', 'Publicação, HTTPS e domínio'], 'portal publicado.'),
    ],
  };
  const completo: Plan = {
    id: 'completo', name: 'Completo', flag: 'Mais funcionalidades', flagTone: 'cyan', price: 12500,
    tagline: 'Redesign completo, CMS administrativo e nova página de doações, em português e inglês.',
    delivery: '45 a 60 dias úteis', warranty: '60 dias após a entrega', revisions: 'Ilimitados',
    payment: '50% na contratação, 30% na aprovação do design e 20% na entrega final',
    installments: inst([['na contratação', 50], ['na aprovação do design', 30], ['na entrega final', 20]]),
    leadIn: 'Tudo do Essencial, e ainda:',
    highlights: [
      'Estrutura completa de páginas, com programas, cursos, resultados e transparência',
      'CMS administrativo: notícias, patrocinadores, documentos, programas e indicadores',
      'Nova página de doações',
      'Gerenciamento do conteúdo em português e inglês',
      'Migração seletiva de até 20 registros de conteúdo',
      'Treinamento remoto da equipe (até 2 horas)',
      'Ajustes visuais ilimitados e garantia técnica corretiva de 60 dias após a entrega',
    ],
    schedule: [
      step('Diagnóstico e planejamento', '5 a 7 dias úteis', ['Análise do site atual e avaliação da arquitetura', 'Levantamento de funcionalidades e mapeamento do conteúdo', 'Definição de páginas, planejamento do CMS e organização dos idiomas', 'Avaliação da hospedagem e identificação das URLs prioritárias'], 'planejamento e arquitetura aprovados.'),
      step('Design e experiência do usuário', '8 a 12 dias úteis', ['Direção visual e reformulação da página inicial', 'Modelos internos e seções institucionais', 'Nova página de doações e reorganização dos patrocinadores', 'Componentes de indicadores e responsividade'], 'interface para aprovação.'),
      step('Desenvolvimento do portal', '10 a 14 dias úteis', ['Front-end, páginas institucionais e componentes reutilizáveis', 'Navegação, formulários e estrutura bilíngue', 'Página de doações e recursos de contato'], 'portal funcional em homologação.'),
      step('CMS e funcionalidades', '10 a 14 dias úteis', ['Configuração do CMS e modelagem de conteúdo', 'Gestão de notícias, patrocinadores, documentos, programas e indicadores', 'Gerenciamento bilíngue e permissões administrativas'], 'painel administrativo funcional.'),
      step('Conteúdo, testes e homologação', '7 a 9 dias úteis', ['Inserção do conteúdo inicial e configuração dos redirecionamentos previstos', 'Testes de navegação, formulários, versões linguísticas, CMS e responsividade', 'Verificação de desempenho e correções técnicas'], 'portal homologado.'),
      step('Publicação e treinamento', '5 a 7 dias úteis', ['Configuração final, publicação e verificação de HTTPS e domínio', 'Testes finais e entrega de acessos', 'Treinamento da equipe e orientações de utilização'], 'portal publicado e equipe orientada.'),
    ],
  };
  const plans: Plan[] = [essencial, completo];

  const row = (label: string, a: string, b: string, link?: ComparisonRow['link']): ComparisonRow => ({ id: uid(), label, values: [a, b], ...(link ? { link } : {}) });
  const comparison: ComparisonRow[] = [
    row('Site em português e inglês', 'sim', 'sim'),
    row('Redesign visual e desenvolvimento responsivo', 'sim', 'sim'),
    row('Páginas', 'Inicial e principais', 'Estrutura completa'),
    row('Diagnóstico e planejamento', 'Simplificado', 'Completo'),
    row('Contato, WhatsApp e redes sociais', 'sim', 'sim'),
    row('SEO técnico inicial e otimização de desempenho', 'sim', 'sim'),
    row('Publicação, HTTPS e domínio', 'sim', 'sim'),
    row('CMS administrativo para a equipe de Comunicação', 'não', 'sim'),
    row('Notícias, patrocinadores, transparência, programas e indicadores gerenciáveis', 'não', 'sim'),
    row('Nova página de doações', 'não', 'sim'),
    row('Migração seletiva de até 20 registros', 'não', 'sim'),
    row('Treinamento remoto da equipe (até 2 horas)', 'não', 'sim'),
    row('Ajustes visuais', '', '', 'revisions'),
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
    briefing: 'Projeto Grael, Instituto Rumo Náutico. Contato: Nathália Lugão (Comunicação e Imprensa). Site atual: https://projetograel.org.br/. Redesign e desenvolvimento de portal institucional bilíngue (PT/EN). Dois planos: Essencial R$ 3.200 em 2 parcelas (50/50), sem CMS, e Completo R$ 12.500 em 3 parcelas (50/30/20), com CMS, nova página de doações, migração seletiva (até 20 registros) e treinamento. Validade 15 dias corridos.',
    client: { name: 'Nathália Lugão (Comunicação e Imprensa)', company: 'Projeto Grael — Instituto Rumo Náutico', contact: '', segment: '' },
    headline: 'Redesign e desenvolvimento do portal institucional bilíngue do Projeto Grael',
    understanding: 'O Projeto Grael possui uma trajetória institucional que merece uma presença digital à altura de sua atuação. Mais do que modernizar a aparência do site, esta proposta transforma o portal em um ambiente mais rápido, organizado, acessível e preparado para acompanhar as necessidades de comunicação da instituição, em uma estrutura moderna, responsiva e bilíngue que preserva a identidade do Projeto Grael. O novo site apresenta programas e resultados com mais clareza, fortalece a visibilidade dos patrocinadores e apoiadores e oferece uma experiência mais eficiente para quem deseja conhecer, acompanhar ou apoiar o projeto. Um dos principais objetivos é dar autonomia à equipe de Comunicação, que poderá atualizar notícias, páginas, patrocinadores e documentos diretamente por um painel administrativo intuitivo.',
    goals: [
      'Modernizar a experiência digital, com uma interface contemporânea e coerente com a identidade da instituição',
      'Facilitar a gestão de conteúdo, para a equipe fazer atualizações rotineiras sem depender de um profissional de desenvolvimento',
      'Melhorar o desempenho, com páginas mais leves e navegação mais eficiente no celular e no computador',
      'Valorizar o impacto institucional: programas, resultados, histórias de alunos, patrocinadores e iniciativas sociais',
      'Facilitar o apoio à instituição, com uma experiência de doação mais clara',
    ],
    items, usePackages: true, recommended: 'completo', phases: [], deadlineDays: null,
    payment: { entryPct: 50, method: '', installments: '50% / 30% / 20%' },
    terms: [
      'Validade: 15 dias corridos.',
      'Início: após aprovação, pagamento inicial e disponibilização dos materiais essenciais.',
      'Prazo: 20 a 30 dias corridos no plano Essencial e 45 a 60 dias úteis no plano Completo, observadas as dependências previstas.',
      'Revisões: ajustes visuais ilimitados nos dois planos, dentro do escopo aprovado.',
      'Garantia: correção técnica por 30 dias após a entrega no Essencial e por 60 dias após a entrega no Completo.',
      'Pagamento: Essencial, 50% na contratação e 50% na entrega final. Completo, 50% na contratação, 30% na aprovação do design e 20% na entrega final.',
      'Você contrata apenas um dos planos.',
      'Alterações de escopo: sujeitas à avaliação e orçamento adicional.',
      'Custos recorrentes: responsabilidade da instituição, salvo acordo específico.',
      'Entrega: após validação técnica, aceite das funcionalidades e cumprimento das condições comerciais.',
      'Direitos de uso e acesso: os materiais desenvolvidos para o projeto, os acessos administrativos e a documentação prevista serão entregues nos termos contratuais, após a quitação integral. Componentes e licenças de terceiros permanecem sujeitos aos respectivos termos.',
    ],
    budgetHint: { min: null, max: null },
    pricesReviewed: true,
    plans, comparison,
    sections, showPortfolio: true,
    scheduleNote: 'O Plano Essencial é contado em dias corridos e o Plano Completo em dias úteis. As etapas poderão ocorrer com sobreposição planejada para otimizar o desenvolvimento. A contagem começa após o aceite, o pagamento inicial, a entrega dos materiais essenciais e a disponibilização dos acessos.',
  };
}
