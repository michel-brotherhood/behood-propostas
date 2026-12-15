'use client';
/* Feito por Michel Brotherhood */

import { uid } from '@/lib/engine';
import type { DocSection, Proposal } from '@/lib/types';
import { Lines } from './Lines';

const WHERE: Record<DocSection['where'], string> = {
  intro: 'Antes do escopo',
  scope: 'Depois do escopo, antes do comparativo',
  mid: 'Depois do comparativo, antes do investimento',
  after: 'Depois do investimento',
};

/** Seções de texto do documento (diagnóstico, CMS, doações, exclusões…). Aparecem só quando existem. */
export function SectionsEditor({ p, set }: { p: Proposal; set: (patch: Partial<Proposal>) => void }) {
  const secs = p.sections ?? [];
  const setSec = (id: string, patch: Partial<DocSection>) => set({ sections: secs.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= secs.length) return;
    const next = [...secs];
    [next[i], next[j]] = [next[j], next[i]];
    set({ sections: next });
  };
  return (
    <>
      <h3 className="log__sub">Seções do documento</h3>
      <p className="log__note">Blocos extras de texto. A ordem dentro de cada posição segue a lista abaixo. O portfólio sempre fica antes do investimento.</p>
      {secs.map((s, i) => (
        <details key={s.id} className="card">
          <summary>{s.title || 'Seção sem título'} <span className="log__note">· {WHERE[s.where]}</span></summary>
          <div className="row">
            <label className="lbl"><span>Rótulo</span><input className="field" value={s.label} onChange={(e) => setSec(s.id, { label: e.target.value })} /></label>
            <label className="lbl"><span>Posição</span>
              <select className="field" value={s.where} onChange={(e) => setSec(s.id, { where: e.target.value as DocSection['where'] })}>
                {(Object.keys(WHERE) as DocSection['where'][]).map((k) => (<option key={k} value={k}>{WHERE[k]}</option>))}
              </select>
            </label>
          </div>
          <label className="lbl"><span>Título</span><input className="field" value={s.title} onChange={(e) => setSec(s.id, { title: e.target.value })} /></label>
          <label className="lbl"><span>Texto de abertura (opcional)</span><textarea className="field" rows={3} value={s.intro ?? ''} onChange={(e) => setSec(s.id, { intro: e.target.value })} /></label>
          {s.groups.map((g) => (
            <div key={g.id} className="card">
              <div className="row row--end">
                <label className="lbl lbl--grow"><span>Bloco</span><input className="field" value={g.title} onChange={(e) => setSec(s.id, { groups: s.groups.map((x) => (x.id === g.id ? { ...x, title: e.target.value } : x)) })} /></label>
                <button type="button" className="btn btn--sm btn--danger" onClick={() => setSec(s.id, { groups: s.groups.filter((x) => x.id !== g.id) })} aria-label={`Remover bloco ${g.title}`}>Remover</button>
              </div>
              <label className="lbl"><span>Itens (um por linha)</span><Lines rows={4} value={g.items} onChange={(v) => setSec(s.id, { groups: s.groups.map((x) => (x.id === g.id ? { ...x, items: v } : x)) })} /></label>
            </div>
          ))}
          <button type="button" className="btn btn--sm" onClick={() => setSec(s.id, { groups: [...s.groups, { id: uid(), title: 'Novo bloco', items: [] }] })}>Adicionar bloco</button>
          <label className="lbl"><span>Observação final (opcional)</span><textarea className="field" rows={2} value={s.note ?? ''} onChange={(e) => setSec(s.id, { note: e.target.value })} /></label>
          <div className="row">
            <button type="button" className="btn btn--sm" disabled={i === 0} onClick={() => move(i, -1)}>Subir</button>
            <button type="button" className="btn btn--sm" disabled={i === secs.length - 1} onClick={() => move(i, 1)}>Descer</button>
            <button type="button" className="btn btn--sm btn--danger" onClick={() => set({ sections: secs.filter((x) => x.id !== s.id) })}>Remover seção</button>
          </div>
        </details>
      ))}
      <button type="button" className="btn btn--sm" onClick={() => set({ sections: [...secs, { id: uid(), label: 'Seção', title: 'Nova seção', groups: [], where: 'scope' }] })}>Adicionar seção</button>
    </>
  );
}
