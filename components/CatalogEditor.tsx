'use client';
/* Feito por Michel Brotherhood */

import { useState } from 'react';
import { DEFAULT_CATALOG } from '@/lib/catalog';
import type { CatalogService, ItemTier } from '@/lib/types';

export function CatalogEditor({ catalog, onChange }: { catalog: CatalogService[]; onChange: (c: CatalogService[]) => void }) {
  const [confirm, setConfirm] = useState(false);
  const set = (id: string, patch: Partial<CatalogService>) => onChange(catalog.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  const groups = [...new Set(catalog.map((s) => s.group))];

  return (
    <section className="view" aria-labelledby="t-cat">
      <div className="view__head">
        <div>
          <p className="hero__kicker">Catálogo</p>
          <h1 className="view__title" id="t-cat">Serviços, preços e prazos</h1>
        </div>
        {confirm ? (
          <div className="actions">
            <button type="button" className="btn btn--sm btn--danger" onClick={() => { onChange(DEFAULT_CATALOG); setConfirm(false); }}>Confirmar restauração</button>
            <button type="button" className="btn btn--sm" onClick={() => setConfirm(false)}>Cancelar</button>
          </div>
        ) : (
          <button type="button" className="btn btn--sm" onClick={() => setConfirm(true)}>Restaurar valores iniciais</button>
        )}
      </div>
      <p className="log__note view__note">Os valores iniciais são referências e devem ser ajustados aos seus preços. Cada proposta nova parte deste catálogo; propostas já criadas não mudam.</p>
      {groups.map((g) => (
        <div key={g} className="catgroup">
          <h2 className="log__sub">{g}</h2>
          <ul className="cards">
            {catalog.filter((s) => s.group === g).map((s) => (
              <li key={s.id} className="card card--cat">
                <label className="lbl lbl--grow"><span>Serviço</span><input className="field" value={s.name} onChange={(e) => set(s.id, { name: e.target.value })} /></label>
                <label className="lbl lbl--xs"><span>{s.recurring ? 'R$/mês' : 'R$'}</span><input className="field" type="number" min={0} step={50} value={s.price} onChange={(e) => set(s.id, { price: Math.max(0, Number(e.target.value) || 0) })} /></label>
                <label className="lbl lbl--xs"><span>Dias</span><input className="field" type="number" min={0} value={s.days} onChange={(e) => set(s.id, { days: Math.max(0, Number(e.target.value) || 0) })} /></label>
                <label className="lbl"><span>Pacote</span>
                  <select className="field" value={s.tier} onChange={(e) => set(s.id, { tier: e.target.value as ItemTier })}>
                    <option value="base">Essencial</option>
                    <option value="plus">Recomendado</option>
                    <option value="premium">Completo</option>
                  </select>
                </label>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
