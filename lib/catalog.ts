/* Feito por Michel Brotherhood */
import type { CatalogService } from './types';

/**
 * Catálogo baseado nos serviços publicados em behood.com.br (Desenvolvimento, IA, Segurança,
 * Experiência e performance, Infraestrutura). Preços e prazos são valores iniciais de referência
 * e ficam editáveis na tela Catálogo; a proposta só pode ser exportada depois que o responsável
 * confirma os valores.
 */
export const DEFAULT_CATALOG: CatalogService[] = [
  {
    id: 'landing', name: 'Landing page de alta conversão', group: 'Desenvolvimento',
    benefit: 'transformar visitas em contatos qualificados com uma página focada em uma única ação',
    deliverables: ['Estrutura de conversão (AIDA/PAS) e copy persuasiva', 'Design responsivo Mobile First', 'Botões de ação e integração com WhatsApp/formulário', 'Eventos de conversão (Meta Pixel / GA4)', 'Publicação com domínio e SSL'],
    price: 3500, days: 10, tier: 'base',
  },
  {
    id: 'site', name: 'Site institucional', group: 'Desenvolvimento',
    benefit: 'ter uma presença digital profissional que gera confiança e é encontrada no Google',
    deliverables: ['Até 6 páginas com design exclusivo', 'Painel simples para editar textos e imagens', 'SEO técnico e dados estruturados', 'Formulário de contato e WhatsApp', 'Publicação com domínio e SSL'],
    price: 7500, days: 20, tier: 'base',
  },
  {
    id: 'loja', name: 'Loja virtual', group: 'Desenvolvimento',
    benefit: 'vender online com checkout simples, estoque organizado e meios de pagamento locais',
    deliverables: ['Catálogo de produtos e categorias', 'Checkout com Pix e cartão', 'Cálculo de frete e integração com transportadoras', 'Painel de pedidos e estoque', 'E-mails transacionais e recuperação de carrinho'],
    price: 14000, days: 35, tier: 'base',
  },
  {
    id: 'sistema', name: 'Sistema sob medida', group: 'Desenvolvimento',
    benefit: 'trocar planilhas e processos manuais por um sistema desenhado para a sua operação',
    deliverables: ['Levantamento de requisitos e protótipo navegável', 'Back-end, banco de dados e API', 'Painel administrativo com perfis de acesso', 'Relatórios e exportações', 'Deploy, backup e documentação'],
    price: 28000, days: 60, tier: 'base',
  },
  {
    id: 'app', name: 'Aplicativo / plataforma digital', group: 'Desenvolvimento',
    benefit: 'colocar o seu serviço na mão do cliente, com uma experiência fluida no celular',
    deliverables: ['Design de interface e jornada do usuário', 'Aplicativo web responsivo (PWA) ou mobile', 'Autenticação, notificações e painel administrativo', 'Integrações com sistemas e meios de pagamento', 'Publicação e acompanhamento inicial'],
    price: 35000, days: 75, tier: 'base',
  },
  {
    id: 'moderniza', name: 'Modernização de site ou sistema', group: 'Desenvolvimento',
    benefit: 'renovar o que já existe sem perder dados, ranqueamento ou clientes',
    deliverables: ['Diagnóstico técnico do que existe hoje', 'Novo design e migração de conteúdo', 'Redirecionamentos 301 para preservar SEO', 'Ganho de performance e segurança', 'Publicação sem indisponibilidade'],
    price: 9000, days: 25, tier: 'base',
  },
  {
    id: 'agente-ia', name: 'Agente de IA / chatbot', group: 'Inteligência Artificial',
    benefit: 'atender clientes 24h, qualificar contatos e liberar a equipe para o que importa',
    deliverables: ['Desenho do fluxo de atendimento e base de conhecimento', 'Agente integrado ao WhatsApp ou ao site', 'Encaminhamento para atendente humano', 'Painel de conversas e métricas', 'Ajustes finos nas primeiras semanas'],
    price: 9000, days: 25, tier: 'base',
  },
  {
    id: 'automacao', name: 'Automação de processos e integrações', group: 'Inteligência Artificial',
    benefit: 'eliminar tarefas repetitivas e conectar as ferramentas que a equipe já usa',
    deliverables: ['Mapeamento dos processos a automatizar', 'Integração entre CRM, planilhas, e-mail e WhatsApp', 'Alertas e relatórios automáticos', 'Documentação dos fluxos'],
    price: 6000, days: 15, tier: 'premium',
  },
  {
    id: 'ux', name: 'Design de interfaces e experiência (UI/UX)', group: 'Experiência e performance',
    benefit: 'reduzir fricção na jornada e aumentar a taxa de conclusão das ações importantes',
    deliverables: ['Pesquisa de referências e arquitetura de informação', 'Wireframes e protótipo de alta fidelidade', 'Design system (cores, tipografia, componentes)', 'Arquivos prontos para desenvolvimento'],
    price: 4500, days: 12, tier: 'plus',
  },
  {
    id: 'seo-perf', name: 'Performance e SEO', group: 'Experiência e performance',
    benefit: 'carregar rápido, aparecer no Google e perder menos visitantes no caminho',
    deliverables: ['Otimização de Core Web Vitals', 'SEO técnico: metadados, sitemap e dados estruturados', 'Pesquisa de palavras-chave da página principal', 'Relatório antes e depois'],
    price: 2500, days: 6, tier: 'plus',
  },
  {
    id: 'seguranca', name: 'Segurança: pentest e análise de vulnerabilidades', group: 'Segurança',
    benefit: 'encontrar e corrigir falhas antes que alguém as explore',
    deliverables: ['Testes de segurança em aplicação e infraestrutura', 'Relatório com severidade e plano de correção', 'Reteste após as correções', 'Boas práticas de proteção de dados (LGPD)'],
    price: 6500, days: 10, tier: 'premium',
  },
  {
    id: 'infra', name: 'Hospedagem, migração e infraestrutura', group: 'Infraestrutura',
    benefit: 'manter tudo no ar com estabilidade, backups e e-mails corporativos funcionando',
    deliverables: ['Configuração de servidor/nuvem, domínio e SSL', 'Migração de site, sistema e e-mails corporativos', 'Backups automáticos e monitoramento', 'Documentação de acesso e recuperação'],
    price: 2800, days: 5, tier: 'plus',
  },
  {
    id: 'suporte', name: 'Treinamento e suporte pós-entrega (30 dias)', group: 'Infraestrutura',
    benefit: 'ter segurança para operar no dia a dia, com ajuda rápida quando precisar',
    deliverables: ['Treinamento gravado para a equipe', '30 dias de correções e ajustes sem custo adicional', 'Canal direto de suporte'],
    price: 1500, days: 2, tier: 'plus',
  },
  {
    id: 'manutencao', name: 'Manutenção e monitoramento mensal', group: 'Infraestrutura',
    benefit: 'evoluir continuamente com a tranquilidade de ter um responsável técnico',
    deliverables: ['Monitoramento de disponibilidade e performance', 'Atualizações de segurança e backups', 'Até 4 horas mensais de ajustes e melhorias', 'Relatório mensal'],
    price: 900, days: 0, tier: 'premium', recurring: true,
  },
];

export const catalogById = (catalog: CatalogService[], id: string) => catalog.find((s) => s.id === id);
