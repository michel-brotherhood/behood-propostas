'use client';
/* Feito por Michel Brotherhood */

import type { Meta } from '@/lib/api';
import type { Proposal } from '@/lib/types';

type View = 'new' | 'edit' | 'list' | 'catalog';

/** Menu lateral do painel (desktop). No celular o menu do topo continua valendo. */
export function Sidebar({ view, currentId, list, meta, build, go, onOpen, onLogout }: {
  view: View; currentId: string | null; list: Proposal[]; meta: Record<string, Meta>; build: string;
  go: (v: View) => void; onOpen: (id: string) => void; onLogout: () => void;
}) {
  const item = (v: View, label: string, count?: number) => (
    <li><button type="button" className="side__link" aria-current={view === v ? 'page' : undefined} onClick={() => go(v)}>{label}{count !== undefined && <span className="side__count">{count}</span>}</button></li>
  );
  const recent = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <aside className="side" aria-label="Menu do painel">
      <button type="button" className="side__brand" onClick={() => go(list.length ? 'list' : 'new')} aria-label="Assessor de propostas Behood">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo-128.webp" alt="" width={44} height={44} />
        <span>Propostas</span>
      </button>
      <nav aria-label="Principal">
        <ul className="side__list">
          {item('new', 'Nova proposta')}
          {item('list', 'Todas as propostas', list.length)}
          {item('catalog', 'Catálogo')}
          <li><a className="side__link" href="/contratos/">Contratos</a></li>
        </ul>
      </nav>
      {recent.length > 0 && (
        <nav className="side__recent" aria-label="Propostas">
          <h2 className="side__h">Propostas</h2>
          <ul className="side__list">
            {recent.map((p) => (
              <li key={p.id}>
                <button type="button" className="side__link side__prop" aria-current={view === 'edit' && p.id === currentId ? 'page' : undefined} onClick={() => onOpen(p.id)} title={p.headline}>
                  <i className={`side__dot${meta[p.id]?.published ? ' is-on' : ''}`} aria-hidden="true" />
                  <span>{p.client.company || p.client.name || p.number}<small>{p.number}{meta[p.id]?.published ? ' · link ativo' : ' · rascunho'}</small></span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className="side__foot">
        <button type="button" className="side__link" onClick={onLogout}>Sair</button>
        <span className="build" title="Versão do painel no ar">{build}</span>
      </div>
    </aside>
  );
}
