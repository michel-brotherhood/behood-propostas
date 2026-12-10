'use client';
/* Feito por Michel Brotherhood */

import { useState } from 'react';
import { publicUrl } from '@/lib/api';
import type { Meta } from '@/lib/api';
import { brl, dateBR, packageTotals } from '@/lib/engine';
import type { Proposal, Status } from '@/lib/types';

const LABEL: Record<Status, string> = { rascunho: 'Rascunho', enviada: 'Enviada', aceita: 'Aceita', recusada: 'Recusada' };

export function Library({ list, meta = {}, legacy = 0, onMigrate, onOpen, onDuplicate, onDelete, onNew, onImport }: { list: Proposal[]; meta?: Record<string, Meta>; legacy?: number; onMigrate?: () => void; onOpen: (id: string) => void; onDuplicate: (id: string) => void; onDelete: (id: string) => void; onNew: () => void; onImport?: (p: Proposal) => void }) {
  const [asking, setAsking] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const copyLink = async (id: string, slug: string) => {
    try { await navigator.clipboard.writeText(publicUrl(slug)); setCopied(id); setTimeout(() => setCopied(null), 1800); } catch { window.prompt('Copie o link', publicUrl(slug)); }
  };
  const sorted = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  if (!sorted.length) {
    return (
      <section className="view view--center">
        <div className="log log--intro">
          <span className="log__rail" aria-hidden="true" />
          <div className="log__head"><span className="log__mark" aria-hidden="true" />Propostas</div>
          <h1 className="log__title">Nenhuma proposta ainda</h1>
          <div className="log__body">
            <p>Cole um briefing e a primeira proposta sai em segundos.</p>
            <div className="actions">
          {onImport && (
            <label className="btn btn--sm">
              Importar JSON
              <input type="file" accept="application/json" className="sr-only" onChange={async (e) => {
                const f = e.target.files?.[0]; e.target.value = '';
                if (!f) return;
                try { onImport(JSON.parse(await f.text()) as Proposal); } catch { /* arquivo inválido */ }
              }} />
            </label>
          )}
<button type="button" className="btn btn--corner btn--start" onClick={onNew}>Nova proposta</button></div>
          </div>
        </div>
      </section>
    );
  }

  const totals = sorted.reduce((s, p) => {
    const t = packageTotals(p);
    return s + (t.find((x) => x.id === p.recommended) ?? t[t.length - 1]).once;
  }, 0);

  return (
    <section className="view" aria-labelledby="t-lib">
      <div className="view__head">
        <div>
          <p className="hero__kicker">Propostas</p>
          <h1 className="view__title" id="t-lib">Painel</h1>
        </div>
        <div className="actions">
          {onImport && (
            <label className="btn btn--sm">
              Importar JSON
              <input type="file" accept="application/json" className="sr-only" onChange={async (e) => {
                const f = e.target.files?.[0]; e.target.value = '';
                if (!f) return;
                try { onImport(JSON.parse(await f.text()) as Proposal); } catch { /* arquivo inválido */ }
              }} />
            </label>
          )}
          <button type="button" className="btn btn--corner" onClick={onNew}>Nova proposta</button>
        </div>
      </div>
      {legacy > 0 && onMigrate && (
        <p className="linkbox" role="status">Há {legacy} proposta(s) salva(s) só neste navegador. <button type="button" className="btn btn--sm" onClick={onMigrate}>Enviar para o servidor</button></p>
      )}
      <dl className="stats">
        <div><dt>Propostas</dt><dd>{sorted.length}</dd></div>
        <div><dt>Links ativos</dt><dd>{sorted.filter((p) => meta[p.id]?.published).length}</dd></div>
        <div><dt>Visualizações</dt><dd>{sorted.reduce((n, p) => n + (meta[p.id]?.views ?? 0), 0)}</dd></div>
        <div><dt>Valor no destaque</dt><dd>{brl(totals)}</dd></div>
      </dl>
      <ul className="lib">
        {sorted.map((p) => {
          const t = packageTotals(p);
          const hi = t.find((x) => x.id === p.recommended) ?? t[t.length - 1];
          return (
            <li key={p.id} className="lib__card">
              <button type="button" className="lib__main" onClick={() => onOpen(p.id)}>
                <span className="lib__top"><span className="lib__num">{p.number}</span><span className={`badge badge--${p.status}`}>{LABEL[p.status]}</span></span>
                <span className="lib__name">{p.client.company || p.client.name || 'Sem cliente'}</span>
                <span className="lib__head">{p.headline || 'Sem título'}</span>
                <span className="lib__price">{brl(hi.once)}{hi.monthly ? <small> + {brl(hi.monthly)}/mês</small> : null}</span>
                <span className="lib__date">Atualizada em {dateBR(p.updatedAt)}</span>
                <span className="lib__date">{meta[p.id]?.published ? `Link ativo${meta[p.id].dirty ? ' (alterações não publicadas)' : ''} · ${meta[p.id].views} visualização(ões) · ${meta[p.id].accepts} aceite(s) clicado(s)` : 'Link não publicado'}</span>
              </button>
              <div className="lib__actions">
                {meta[p.id]?.published && (
                  <>
                    <button type="button" className="btn btn--sm" onClick={() => copyLink(p.id, meta[p.id].slug)}>{copied === p.id ? 'Copiado' : 'Copiar link'}</button>
                    <a className="btn btn--sm" href={`/p/${meta[p.id].slug}`} target="_blank" rel="noopener noreferrer">Abrir</a>
                  </>
                )}
                <button type="button" className="btn btn--sm" onClick={() => onDuplicate(p.id)}>Duplicar</button>
                {asking === p.id ? (
                  <>
                    <button type="button" className="btn btn--sm btn--danger" onClick={() => { setAsking(null); onDelete(p.id); }}>Confirmar exclusão</button>
                    <button type="button" className="btn btn--sm" onClick={() => setAsking(null)}>Cancelar</button>
                  </>
                ) : (
                  <button type="button" className="btn btn--sm btn--danger" onClick={() => setAsking(p.id)}>Excluir</button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
