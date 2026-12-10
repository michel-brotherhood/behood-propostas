'use client';
/* Feito por Michel Brotherhood */

import { uid } from '@/lib/engine';
import type { ComparisonRow, Plan, Proposal } from '@/lib/types';
import { LINK_LABEL, tableRows } from '@/lib/plans';
import { Lines } from './Lines';
import { SectionsEditor } from './SectionsEditor';

export function PlansEditor({ p, set }: { p: Proposal; set: (patch: Partial<Proposal>) => void }) {
  const plans = p.plans ?? [];
  const rows = tableRows(p.comparison);
  const setPlan = (id: string, patch: Partial<Plan>) => set({ plans: plans.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const setRow = (id: string, patch: Partial<ComparisonRow>) => set({ comparison: (p.comparison ?? []).map((r) => (r.id === id ? { ...r, ...patch } : r)) });

  return (
    <>
      {plans.map((pl) => (
        <section key={pl.id} className="card" aria-label={`Plano ${pl.name}`}>
          <div className="row">
            <label className="lbl"><span>Nome do plano</span><input className="field" value={pl.name} onChange={(e) => setPlan(pl.id, { name: e.target.value })} /></label>
            <label className="lbl lbl--sm"><span>Valor (R$)</span><input className="field" type="number" min={0} step={50} value={pl.price || ''} onChange={(e) => setPlan(pl.id, { price: Number(e.target.value) || 0 })} /></label>
          </div>
          <div className="row">
            <label className="lbl"><span>Selo</span><input className="field" value={pl.flag} onChange={(e) => setPlan(pl.id, { flag: e.target.value })} /></label>
            <label className="lbl"><span>Prazo</span><input className="field" value={pl.delivery} onChange={(e) => setPlan(pl.id, { delivery: e.target.value })} /></label>
          </div>
          <label className="lbl"><span>Descrição curta</span><input className="field" value={pl.tagline} onChange={(e) => setPlan(pl.id, { tagline: e.target.value })} /></label>
          <div className="row">
            <label className="lbl"><span>Garantia corretiva</span><input className="field" value={pl.warranty} onChange={(e) => setPlan(pl.id, { warranty: e.target.value })} /></label>
            <label className="lbl"><span>Ajustes visuais</span><input className="field" value={pl.revisions} onChange={(e) => setPlan(pl.id, { revisions: e.target.value })} /></label>
          </div>
          <label className="lbl"><span>Condição de pagamento</span><input className="field" value={pl.payment} onChange={(e) => setPlan(pl.id, { payment: e.target.value })} /></label>
          <h3 className="log__sub">Parcelas do pagamento</h3>
          <p className="log__note">Os valores em R$ são calculados sobre o valor do plano. {(() => { const t = (pl.installments ?? []).reduce((s, x) => s + x.pct, 0); return pl.installments?.length ? (t === 100 ? 'Soma das parcelas: 100%.' : `Atenção: as parcelas somam ${t}%, o correto é 100%.`) : 'Sem parcelas, vale o texto de condição acima.'; })()}</p>
          {(pl.installments ?? []).map((it) => (
            <div key={it.id} className="row row--end">
              <label className="lbl lbl--grow"><span>Momento</span><input className="field" value={it.label} onChange={(e) => setPlan(pl.id, { installments: (pl.installments ?? []).map((x) => (x.id === it.id ? { ...x, label: e.target.value } : x)) })} /></label>
              <label className="lbl lbl--sm"><span>%</span><input className="field" type="number" min={0} max={100} value={it.pct} onChange={(e) => setPlan(pl.id, { installments: (pl.installments ?? []).map((x) => (x.id === it.id ? { ...x, pct: Number(e.target.value) || 0 } : x)) })} /></label>
              <button type="button" className="btn btn--sm btn--danger" onClick={() => setPlan(pl.id, { installments: (pl.installments ?? []).filter((x) => x.id !== it.id) })} aria-label={`Remover parcela ${it.label}`}>Remover</button>
            </div>
          ))}
          <button type="button" className="btn btn--sm" onClick={() => setPlan(pl.id, { installments: [...(pl.installments ?? []), { id: uid(), label: 'Nova parcela', pct: 0 }] })}>Adicionar parcela</button>
          <h3 className="log__sub">Condições de pagamento alternativas</h3>
          <p className="log__note">Opcional. O cliente escolhe uma. O total de cada condição é a soma das etapas. Se houver condições aqui, elas substituem as parcelas em % acima.</p>
          {(pl.paymentOptions ?? []).map((o) => {
            const setOpt = (patch: Partial<NonNullable<typeof pl.paymentOptions>[number]>) => setPlan(pl.id, { paymentOptions: (pl.paymentOptions ?? []).map((x) => (x.id === o.id ? { ...x, ...patch } : x)) });
            return (
              <div key={o.id} className="row row--col">
                <div className="row row--end">
                  <label className="lbl lbl--grow"><span>Condição</span><input className="field" value={o.label} onChange={(e) => setOpt({ label: e.target.value })} /></label>
                  <span className="log__note">Total: {o.steps.reduce((t, x) => t + x.amount, 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                  <button type="button" className="btn btn--sm btn--danger" onClick={() => setPlan(pl.id, { paymentOptions: (pl.paymentOptions ?? []).filter((x) => x.id !== o.id) })}>Remover condição</button>
                </div>
                {o.steps.map((st) => (
                  <div key={st.id} className="row row--end">
                    <label className="lbl lbl--grow"><span>Etapa</span><input className="field" value={st.label} onChange={(e) => setOpt({ steps: o.steps.map((y) => (y.id === st.id ? { ...y, label: e.target.value } : y)) })} /></label>
                    <label className="lbl lbl--sm"><span>R$</span><input className="field" type="number" min={0} value={st.amount || ''} onChange={(e) => setOpt({ steps: o.steps.map((y) => (y.id === st.id ? { ...y, amount: Number(e.target.value) || 0 } : y)) })} /></label>
                    <button type="button" className="btn btn--sm btn--danger" onClick={() => setOpt({ steps: o.steps.filter((y) => y.id !== st.id) })} aria-label={`Remover etapa ${st.label}`}>Remover</button>
                  </div>
                ))}
                <button type="button" className="btn btn--sm" onClick={() => setOpt({ steps: [...o.steps, { id: uid(), label: 'Nova etapa', amount: 0 }] })}>Adicionar etapa</button>
              </div>
            );
          })}
          <button type="button" className="btn btn--sm" onClick={() => setPlan(pl.id, { paymentOptions: [...(pl.paymentOptions ?? []), { id: uid(), label: 'Nova condição', steps: [{ id: uid(), label: 'Pagamento', amount: 0 }] }] })}>Adicionar condição</button>
          <h3 className="log__sub">Benefícios em destaque no cartão</h3>
          <label className="lbl"><span>Chamada da lista (opcional)</span><input className="field" value={pl.leadIn ?? ''} placeholder="Ex.: Tudo do Essencial, e ainda:" onChange={(e) => setPlan(pl.id, { leadIn: e.target.value })} /></label>
          <label className="lbl"><span>Benefícios (um por linha; vazio = lista os itens do escopo)</span><Lines rows={6} value={pl.highlights ?? []} onChange={(v) => setPlan(pl.id, { highlights: v })} /></label>
          <h3 className="log__sub">Cronograma do plano</h3>
          {pl.schedule.map((f) => (
            <div key={f.id} className="row row--end">
              <label className="lbl lbl--grow"><span>Fase</span><input className="field" value={f.name} onChange={(e) => setPlan(pl.id, { schedule: pl.schedule.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x)) })} /></label>
              <label className="lbl lbl--sm"><span>Duração</span><input className="field" value={f.range} onChange={(e) => setPlan(pl.id, { schedule: pl.schedule.map((x) => (x.id === f.id ? { ...x, range: e.target.value } : x)) })} /></label>
              <button type="button" className="btn btn--sm btn--danger" onClick={() => setPlan(pl.id, { schedule: pl.schedule.filter((x) => x.id !== f.id) })} aria-label={`Remover ${f.name}`}>Remover</button>
              <label className="lbl lbl--full"><span>Atividades (uma por linha, opcional)</span><Lines rows={3} value={f.detail ?? []} onChange={(v) => setPlan(pl.id, { schedule: pl.schedule.map((x) => (x.id === f.id ? { ...x, detail: v } : x)) })} /></label>
              <label className="lbl lbl--full"><span>Entrega da etapa (opcional)</span><input className="field" value={f.delivery ?? ''} onChange={(e) => setPlan(pl.id, { schedule: pl.schedule.map((x) => (x.id === f.id ? { ...x, delivery: e.target.value } : x)) })} /></label>
            </div>
          ))}
          <button type="button" className="btn btn--sm" onClick={() => setPlan(pl.id, { schedule: [...pl.schedule, { id: uid(), name: 'Nova fase', range: '' }] })}>Adicionar fase</button>
        </section>
      ))}

      {plans.length > 1 && <h3 className="log__sub">Tabela comparativa</h3>}
      {plans.length > 1 && <p className="log__note">Em cada plano escreva <b>sim</b> ou <b>não</b> para exibir ícone, ou um texto livre.</p>}
      {plans.length > 1 && rows.map((r) => (
        <div key={r.id} className="card">
          <label className="lbl"><span>Linha</span><input className="field" value={r.label} onChange={(e) => setRow(r.id, { label: e.target.value })} /></label>
          {r.link ? (
            <div className="row row--end">
              <p className="log__note">Os valores desta linha vêm do plano ({LINK_LABEL[r.link]}). Edite no cartão de cada plano, acima, e a tabela acompanha.</p>
              <button type="button" className="btn btn--sm" onClick={() => setRow(r.id, { link: undefined })}>Desvincular e editar aqui</button>
              <button type="button" className="btn btn--sm btn--danger" onClick={() => set({ comparison: (p.comparison ?? []).filter((x) => x.id !== r.id) })} aria-label={`Remover linha ${r.label}`}>Remover</button>
            </div>
          ) : (
            <div className="row row--end">
              {plans.map((pl, i) => (
                <label key={pl.id} className="lbl"><span>{pl.name}</span><input className="field" value={r.values[i] ?? ''} onChange={(e) => setRow(r.id, { values: plans.map((_, k) => (k === i ? e.target.value : r.values[k] ?? '')) })} /></label>
              ))}
              <button type="button" className="btn btn--sm btn--danger" onClick={() => set({ comparison: (p.comparison ?? []).filter((x) => x.id !== r.id) })} aria-label={`Remover linha ${r.label}`}>Remover</button>
            </div>
          )}
        </div>
      ))}
      {plans.length > 1 && <button type="button" className="btn btn--sm" onClick={() => set({ comparison: [...(p.comparison ?? []), { id: uid(), label: 'Nova linha', values: plans.map(() => 'sim') }] })}>Adicionar linha</button>}
      <SectionsEditor p={p} set={set} />
          <h3 className="log__sub">Textos do documento</h3>
      <label className="lbl"><span>Observação sob o cronograma</span><textarea className="field" rows={3} value={p.scheduleNote ?? ''} placeholder="Ex.: Prazos contados a partir da aprovação…" onChange={(e) => set({ scheduleNote: e.target.value })} /></label>
    </>
  );
}
