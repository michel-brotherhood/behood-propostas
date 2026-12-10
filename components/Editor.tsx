'use client';
/* Feito por Michel Brotherhood */

import { useEffect, useMemo, useRef, useState } from 'react';
import { brl, buildPhases, defaultTerms, packageTotals, recommendFor, uid, validate, whatsappText } from '@/lib/engine';
import type { Issue } from '@/lib/engine';
import { publicUrl } from '@/lib/api';
import type { Meta } from '@/lib/api';
import type { CatalogService, Item, ItemTier, PackageId, Phase, Proposal, Status } from '@/lib/types';
import { PACKAGES } from '@/lib/types';
import { Lines } from './Lines';
import { PlansEditor } from './PlansEditor';
import { ProposalDoc } from './ProposalDoc';

type Tab = Issue['section'] | 'briefing';
const TABS: { id: Tab; label: string }[] = [
  { id: 'cliente', label: 'Cliente' },
  { id: 'escopo', label: 'Escopo' },
  { id: 'pacotes', label: 'Pacotes' },
  { id: 'cronograma', label: 'Cronograma' },
  { id: 'termos', label: 'Termos' },
  { id: 'briefing', label: 'Briefing' },
];
const STATUS: { id: Status; label: string }[] = [
  { id: 'rascunho', label: 'Rascunho' },
  { id: 'enviada', label: 'Enviada' },
  { id: 'aceita', label: 'Aceita' },
  { id: 'recusada', label: 'Recusada' },
];
const TIER_LABEL: Record<ItemTier, string> = { base: 'Essencial (em todos)', plus: 'Recomendado (e acima)', premium: 'Completo' };

export function Editor({ p, catalog, meta, saveState, onChange, onRebuild, onPublish }: { p: Proposal; catalog: CatalogService[]; meta?: Meta; saveState: 'saved' | 'saving' | 'error'; onChange: (p: Proposal) => void; onRebuild: (raw: string) => void; onPublish: (action: 'publish' | 'unpublish') => Promise<string | null> }) {
  const [tab, setTab] = useState<Tab>('cliente');
  const [pane, setPane] = useState<'edit' | 'preview'>('edit');
  const [toast, setToast] = useState('');
  const [confirmRebuild, setConfirmRebuild] = useState(false);
  const toastTimer = useRef<number>(0);

  const issues = useMemo(() => validate(p, catalog), [p, catalog]);
  const errors = issues.filter((i) => i.level === 'error');
  const totals = packageTotals(p);

  const set = (patch: Partial<Proposal>) => onChange({ ...p, ...patch, updatedAt: new Date().toISOString() });
  const setItem = (id: string, patch: Partial<Item>) => set({ items: p.items.map((i) => (i.id === id ? { ...i, ...patch } : i)), pricesReviewed: patch.price !== undefined ? false : p.pricesReviewed });
  const setPhase = (id: string, patch: Partial<Phase>) => set({ phases: p.phases.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const say = (m: string) => { setToast(m); clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 2600); };

  const copy = async (text: string, ok: string) => {
    try { await navigator.clipboard.writeText(text); say(ok); return true; } catch { say('Não foi possível copiar automaticamente'); return false; }
  };

  const link = meta?.published ? publicUrl(meta.slug) : '';
  const publish = async (action: 'publish' | 'unpublish') => {
    const err = await onPublish(action);
    if (err) say(err);
    else say(action === 'publish' ? (meta?.published ? 'Link atualizado' : 'Link publicado') : 'Link desativado');
    if (!err && action === 'publish' && p.status === 'rascunho') set({ status: 'enviada' });
  };
  const copyLink = async () => { if (link && !(await copy(link, 'Link copiado'))) say('Copie o link na caixa abaixo'); };

  const addFromCatalog = (id: string) => {
    if (!id) return;
    if (id === 'custom') {
      set({ items: [...p.items, { id: uid(), serviceId: 'custom', name: 'Novo item', description: '', deliverables: [], price: 0, days: 0, tier: 'plus' }], pricesReviewed: false });
      return;
    }
    const s = catalog.find((c) => c.id === id);
    if (!s) return;
    const it: Item = { id: uid(), serviceId: s.id, name: s.name, description: s.benefit[0].toUpperCase() + s.benefit.slice(1) + '.', deliverables: [...s.deliverables], price: s.price, days: s.days, tier: s.tier, recurring: s.recurring };
    const items = [...p.items, p.items.length === 0 ? { ...it, tier: 'base' as ItemTier } : it];
    set({ items, pricesReviewed: false });
  };

  const missing = catalog.filter((c) => !p.items.some((i) => i.serviceId === c.id));
  const phaseTotal = p.phases.reduce((s, x) => s + x.days, 0);

  return (
    <div className="editor" data-pane={pane}>
      <div className="toolbar" role="toolbar" aria-label="Ações da proposta">
        <div className="toolbar__id">
          <strong>{p.number}</strong>
          <select className="field field--sm" value={p.status} onChange={(e) => set({ status: e.target.value as Status })} aria-label="Status da proposta">
            {STATUS.map((s) => (<option key={s.id} value={s.id}>{s.label}</option>))}
          </select>
          <span className="saved" role="status">{saveState === 'saving' ? 'Salvando…' : saveState === 'error' ? 'Erro ao salvar — tentando de novo' : 'Salvo no servidor'}</span>
        </div>
        <div className="toolbar__actions">
          {!meta?.published ? (
            <button type="button" className="btn btn--corner" disabled={errors.length > 0 || saveState !== 'saved'} onClick={() => publish('publish')} title={errors.length ? 'Resolva os itens obrigatórios do checklist' : ''}>Publicar link</button>
          ) : (
            <>
              <button type="button" className="btn" onClick={copyLink}>Copiar link</button>
              {meta.dirty && <button type="button" className="btn btn--corner" disabled={errors.length > 0 || saveState !== 'saved'} onClick={() => publish('publish')}>Atualizar link</button>}
              <button type="button" className="btn btn--danger" onClick={() => publish('unpublish')}>Desativar</button>
            </>
          )}
          <button type="button" className="btn" disabled={errors.length > 0} onClick={() => window.print()} title={errors.length ? 'Resolva os itens obrigatórios do checklist' : ''}>PDF</button>
          <button type="button" className="btn" disabled={!link} onClick={() => copy(whatsappText(p, link), 'Texto para WhatsApp copiado')} title={link ? '' : 'Publique o link primeiro'}>Texto WhatsApp</button>
        </div>
      </div>
      {link && (
        <div className="linkbox" role="status">
          <label>Link da proposta · {meta?.views ?? 0} visualização(ões) · {meta?.accepts ?? 0} clique(s) em aceitar{meta?.dirty ? ' · há alterações não publicadas' : ''}
            <input className="field" readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
          </label>
        </div>
      )}

      <div className="view-toggle" role="tablist" aria-label="Alternar painel">
        <button type="button" role="tab" aria-selected={pane === 'edit'} onClick={() => setPane('edit')}>Editar</button>
        <button type="button" role="tab" aria-selected={pane === 'preview'} onClick={() => setPane('preview')}>Prévia</button>
      </div>

      <div className="editor__grid">
        <div className="editor__panel">
          <section className={`check ${errors.length ? 'check--bad' : 'check--ok'}`} aria-label="Checklist antes de enviar">
            <h2 className="check__title">
              {errors.length ? `${errors.length} pendência${errors.length > 1 ? 's' : ''} antes de enviar` : 'Pronta para enviar'}
              {issues.length > errors.length && <small> · {issues.length - errors.length} aviso{issues.length - errors.length > 1 ? 's' : ''}</small>}
            </h2>
            {issues.length > 0 && (
              <ul>
                {issues.map((i, k) => (
                  <li key={k} className={`is-${i.level}`}>
                    <button type="button" onClick={() => setTab(i.section)}><span aria-hidden="true">{i.level === 'error' ? '■' : '▲'}</span> {i.msg}</button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="tabs" role="tablist" aria-label="Seções da proposta">
            {TABS.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={`tab${issues.some((i) => i.level === 'error' && i.section === t.id) ? ' tab--err' : ''}`} onClick={() => setTab(t.id)}>{t.label}</button>
            ))}
          </div>

          <div className="tabpanel" role="tabpanel">
            {tab === 'cliente' && (
              <>
                <div className="row">
                  <label className="lbl"><span>Empresa</span><input className="field" value={p.client.company} onChange={(e) => set({ client: { ...p.client, company: e.target.value } })} /></label>
                  <label className="lbl"><span>Nome do contato</span><input className="field" value={p.client.name} onChange={(e) => set({ client: { ...p.client, name: e.target.value } })} /></label>
                </div>
                <div className="row">
                  <label className="lbl"><span>WhatsApp ou e-mail</span><input className="field" value={p.client.contact} onChange={(e) => set({ client: { ...p.client, contact: e.target.value } })} /></label>
                  <label className="lbl"><span>Segmento</span><input className="field" value={p.client.segment} onChange={(e) => set({ client: { ...p.client, segment: e.target.value } })} /></label>
                </div>
                <label className="lbl"><span>Título da proposta</span><input className="field" value={p.headline} onChange={(e) => set({ headline: e.target.value })} /></label>
                <label className="lbl"><span>Entendimento (primeiro texto que o cliente lê)</span><textarea className="field" rows={6} value={p.understanding} onChange={(e) => set({ understanding: e.target.value })} /></label>
                <label className="lbl"><span>Objetivos (um por linha)</span><Lines value={p.goals} onChange={(goals) => set({ goals })} rows={3} /></label>
                <label className="check-inline"><input type="checkbox" checked={p.showPortfolio !== false} onChange={(e) => set({ showPortfolio: e.target.checked })} /> Mostrar o convite para o portfólio da Behood (sempre antes do investimento)</label>
                <label className="lbl lbl--sm"><span>Validade (dias)</span>
                  <input className="field" type="number" min={1} max={90} value={p.validityDays} onChange={(e) => {
                    const v = Math.max(1, Math.min(90, Number(e.target.value) || 15));
                    set({ validityDays: v, terms: p.terms.map((t, i) => (i === 0 && /v[aá]lida por/.test(t) ? defaultTerms({ validityDays: v, payment: p.payment })[0] : t)) });
                  }} />
                </label>
              </>
            )}

            {tab === 'escopo' && (
              <>
                {!p.plans && <label className="confirm">
                  <input type="checkbox" checked={p.pricesReviewed} onChange={(e) => set({ pricesReviewed: e.target.checked })} />
                  <span>Revisei os valores e prazos deste escopo e eles refletem o que vou cobrar.</span>
                </label>}
                <ul className="cards">
                  {p.items.map((it) => (
                    <li key={it.id} className="card">
                      <div className="row row--end">
                        <label className="lbl lbl--grow"><span>Nome</span><input className="field" value={it.name} onChange={(e) => setItem(it.id, { name: e.target.value })} /></label>
                        <button type="button" className="btn btn--sm btn--danger" onClick={() => set({ items: p.items.filter((x) => x.id !== it.id) })} aria-label={`Remover ${it.name}`}>Remover</button>
                      </div>
                      <label className="lbl"><span>Descrição</span><textarea className="field" rows={2} value={it.description} onChange={(e) => setItem(it.id, { description: e.target.value })} /></label>
                      <label className="lbl"><span>Entregáveis (um por linha)</span><Lines value={it.deliverables} onChange={(deliverables) => setItem(it.id, { deliverables })} rows={4} /></label>
                      {p.plans ? (
                        <label className="lbl lbl--sm"><span>Entra em</span>
                          <select className="field" value={it.tier === 'base' ? 'base' : 'plus'} onChange={(e) => setItem(it.id, { tier: e.target.value as ItemTier })}>
                            <option value="base">Todos os planos</option>
                            <option value="plus">Somente o plano maior</option>
                          </select>
                        </label>
                      ) : (<>
                      <div className="row">
                        <label className="lbl"><span>{it.recurring ? 'Valor mensal (R$)' : 'Valor (R$)'}</span><input className="field" type="number" min={0} step={50} value={it.price || ''} onChange={(e) => setItem(it.id, { price: Number(e.target.value) || 0 })} /></label>
                        <label className="lbl"><span>Dias</span><input className="field" type="number" min={0} value={it.days} onChange={(e) => setItem(it.id, { days: Math.max(0, Number(e.target.value) || 0) })} /></label>
                        <label className="lbl"><span>Entra a partir de</span>
                          <select className="field" value={it.tier} onChange={(e) => setItem(it.id, { tier: e.target.value as ItemTier })}>
                            {(Object.keys(TIER_LABEL) as ItemTier[]).map((t) => (<option key={t} value={t}>{TIER_LABEL[t]}</option>))}
                          </select>
                        </label>
                      </div>
                      <label className="check-inline"><input type="checkbox" checked={!!it.recurring} onChange={(e) => setItem(it.id, { recurring: e.target.checked })} /> Cobrança mensal recorrente</label>
                      </>)}
                    </li>
                  ))}
                </ul>
                <label className="lbl"><span>Adicionar serviço</span>
                  <select className="field" value="" onChange={(e) => addFromCatalog(e.target.value)}>
                    <option value="">Escolher do catálogo…</option>
                    {missing.map((c) => (<option key={c.id} value={c.id}>{c.name} · {brl(c.price)}</option>))}
                    <option value="custom">Item personalizado</option>
                  </select>
                </label>
              </>
            )}

            {tab === 'pacotes' && p.plans && <PlansEditor p={p} set={set} />}

            {tab === 'pacotes' && !p.plans && (
              <>
                <label className="check-inline"><input type="checkbox" checked={p.usePackages} onChange={(e) => set({ usePackages: e.target.checked })} /> Oferecer 3 pacotes (Essencial, Recomendado, Completo)</label>
                {p.usePackages && (
                  <label className="lbl lbl--sm"><span>Pacote em destaque</span>
                    <select className="field" value={p.recommended} onChange={(e) => set({ recommended: e.target.value as PackageId })}>
                      {PACKAGES.map((k) => (<option key={k.id} value={k.id}>{k.name}</option>))}
                    </select>
                  </label>
                )}
                <table className="table">
                  <caption className="sr-only">Totais por pacote</caption>
                  <thead><tr><th>Pacote</th><th>Itens</th><th>Pontual</th><th>Mensal</th></tr></thead>
                  <tbody>
                    {totals.map((t) => (<tr key={t.id}><td>{t.name}</td><td>{t.items.length}</td><td>{brl(t.once)}</td><td>{t.monthly ? brl(t.monthly) : '—'}</td></tr>))}
                  </tbody>
                </table>
                {(p.budgetHint.min || p.budgetHint.max) && (
                  <p className="log__note">Verba informada no briefing (não aparece para o cliente): {p.budgetHint.min ? `${brl(p.budgetHint.min)} a ` : 'até '}{brl(p.budgetHint.max ?? p.budgetHint.min ?? 0)}.
                    {' '}<button type="button" className="linkbtn" onClick={() => set({ recommended: recommendFor(p) })}>Ajustar destaque à verba</button></p>
                )}
                <div className="row">
                  <label className="lbl"><span>Entrada (%)</span><input className="field" type="number" min={0} max={100} value={p.payment.entryPct} onChange={(e) => {
                    const entryPct = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                    const payment = { ...p.payment, entryPct };
                    set({ payment, terms: p.terms.map((t) => (/^Pagamento:/.test(t) ? defaultTerms({ validityDays: p.validityDays, payment })[1] : t)) });
                  }} /></label>
                  <label className="lbl"><span>Forma de pagamento</span><input className="field" value={p.payment.method} onChange={(e) => {
                    const payment = { ...p.payment, method: e.target.value };
                    set({ payment, terms: p.terms.map((t) => (/^Pagamento:/.test(t) ? defaultTerms({ validityDays: p.validityDays, payment })[1] : t)) });
                  }} /></label>
                </div>
              </>
            )}

            {tab === 'cronograma' && p.plans && <p className="log__note">Cada plano tem o seu cronograma, editado na aba Pacotes.</p>}

            {tab === 'cronograma' && !p.plans && (
              <>
                <div className="row row--end">
                  <label className="lbl"><span>Prazo desejado (dias)</span><input className="field" type="number" min={5} value={p.deadlineDays ?? ''} onChange={(e) => set({ deadlineDays: e.target.value ? Math.max(5, Number(e.target.value)) : null })} /></label>
                  <button type="button" className="btn btn--sm" onClick={() => set({ phases: buildPhases(p.items, p.deadlineDays).phases })}>Recalcular fases</button>
                </div>
                <ul className="cards">
                  {p.phases.map((ph) => (
                    <li key={ph.id} className="card">
                      <div className="row row--end">
                        <label className="lbl lbl--grow"><span>Fase</span><input className="field" value={ph.name} onChange={(e) => setPhase(ph.id, { name: e.target.value })} /></label>
                        <label className="lbl lbl--xs"><span>Dias</span><input className="field" type="number" min={1} value={ph.days} onChange={(e) => setPhase(ph.id, { days: Math.max(1, Number(e.target.value) || 1) })} /></label>
                        <button type="button" className="btn btn--sm btn--danger" onClick={() => set({ phases: p.phases.filter((x) => x.id !== ph.id) })} aria-label={`Remover ${ph.name}`}>Remover</button>
                      </div>
                      <label className="lbl"><span>Descrição</span><textarea className="field" rows={2} value={ph.text} onChange={(e) => setPhase(ph.id, { text: e.target.value })} /></label>
                    </li>
                  ))}
                </ul>
                <div className="row row--end">
                  <button type="button" className="btn btn--sm" onClick={() => set({ phases: [...p.phases, { id: uid(), name: 'Nova fase', text: '', days: 3 }] })}>Adicionar fase</button>
                  <span className="hint">Total: {phaseTotal} dias</span>
                </div>
              </>
            )}

            {tab === 'termos' && (
              <>
                <label className="lbl"><span>Termos (um por linha)</span><Lines value={p.terms} onChange={(terms) => set({ terms })} rows={9} /></label>
                <button type="button" className="btn btn--sm" onClick={() => set({ terms: defaultTerms(p) })}>Restaurar termos padrão</button>
              </>
            )}

            {tab === 'briefing' && (
              <>
                <label className="lbl"><span>Briefing original (interno, não vai para o cliente)</span><textarea className="field field--brief" rows={14} value={p.briefing} onChange={(e) => set({ briefing: e.target.value })} /></label>
                {confirmRebuild ? (
                  <div className="row row--end">
                    <button type="button" className="btn btn--sm btn--danger" onClick={() => { setConfirmRebuild(false); onRebuild(p.briefing); }}>Confirmar: sobrescreve as edições</button>
                    <button type="button" className="btn btn--sm" onClick={() => setConfirmRebuild(false)}>Cancelar</button>
                  </div>
                ) : (
                  <button type="button" className="btn btn--sm" onClick={() => setConfirmRebuild(true)}>Remontar a partir do briefing</button>
                )}
              </>
            )}
          </div>
        </div>

        <div className="preview" aria-label="Prévia da proposta">
          <ProposalDoc p={p} mode="preview" />
        </div>
      </div>
      <div className={`toast${toast ? ' is-on' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}
