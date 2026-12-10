'use client';
/* Feito por Michel Brotherhood */

import { useEffect, useRef, useState } from 'react';
import { DocNav } from './DocNav';
import { BRAND } from '@/lib/brand';
import { rowValues, tableRows } from '@/lib/plans';
import { brl, dateBR, packageTotals, validUntil } from '@/lib/engine';
import type { DocSection, PackageId, Proposal } from '@/lib/types';

const Check = () => (
  <svg className="ic-check" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
    <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="square" />
  </svg>
);

function Panel({ label, title, children, className = '' }: { label: string; title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`doc-sec log ${className}`} aria-labelledby={`h-${label}`}>
      <span className="log__rail" aria-hidden="true" />
      <div className="log__head"><span className="log__mark" aria-hidden="true" />{label}</div>
      <h2 className="log__title" id={`h-${label}`}>{title}</h2>
      <div className="log__body">{children}</div>
    </section>
  );
}


function Section({ s }: { s: DocSection }) {
  return (
    <Panel label={s.label} title={s.title} className="log--wide">
      {s.intro && <p>{s.intro}</p>}
      {s.groups.length > 0 && (
        <ul className="doc-items">
          {s.groups.map((g) => (
            <li key={g.id} className="doc-item">
              <h3>{g.title}</h3>
              {g.items.length > 0 && <ul className="doc-list">{g.items.map((d, i) => (<li key={i}>{d}</li>))}</ul>}
            </li>
          ))}
        </ul>
      )}
      {s.note && <p className="log__note">{s.note}</p>}
    </Panel>
  );
}

function Portfolio() {
  return (
    <Panel label="Portfólio" title="Veja o que já entregamos">
      <p>Conheça projetos da Behood em sites, sistemas e aplicações, e veja o nível de acabamento que você pode esperar.</p>
      <div className="doc-cta">
        <a className="btn btn--corner" href={BRAND.portfolio} target="_blank" rel="noopener noreferrer">Ver portfólio da Behood</a>
      </div>
    </Panel>
  );
}

function Cover({ p, who, totalDays, until, expired }: { p: Proposal; who: string; totalDays: number; until: Date; expired: boolean }) {
  const prazo = p.plans?.length === 1 ? p.plans[0].delivery : p.plans?.length ? p.plans.map((pl) => `${pl.name}: ${pl.delivery}`).join(' · ') : `${totalDays} dias após aprovação`;
  return (
      <header className="doc-cover">
        <div className="hero__emblem">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-256.webp" alt="Behood" width={256} height={256} />
        </div>
        <p className="hero__kicker">Proposta comercial · {p.number}</p>
        <h1 className="doc-title">{p.headline}</h1>
        <p className="doc-for">Preparada para <strong>{who}</strong>{p.client.name && p.client.company ? ` · ${p.client.name}` : ''}</p>
        <ul className="doc-meta">
          <li><span>Emitida em</span>{dateBR(p.createdAt)}</li>
          <li><span>Válida até</span>{dateBR(until)}</li>
          <li><span>Prazo</span>{prazo}</li>
        </ul>
        {expired && (
          <p className="doc-expired" role="status">
            Esta proposta venceu em {dateBR(until)}. Fale com a Behood para atualizar escopo e valores.
          </p>
        )}
      </header>
  );
}

export function ProposalDoc(props: { p: Proposal; mode: 'preview' | 'client'; onAccept?: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const body = <div ref={ref}><ProposalDocBody {...props} /></div>;
  if (props.mode !== 'client') return body;
  return <div className="doc-wrap"><DocNav root={ref} />{body}</div>;
}

function ProposalDocBody({ p, mode, onAccept }: { p: Proposal; mode: 'preview' | 'client'; onAccept?: () => void }) {
  const totals = packageTotals(p);
  const [sel, setSel] = useState<PackageId>(p.recommended);
  useEffect(() => setSel(p.recommended), [p.recommended, p.usePackages]);

  const who = p.client.company || p.client.name;
  const current = totals.find((t) => t.id === sel) ?? totals[totals.length - 1];
  const totalDays = p.phases.reduce((s, ph) => s + ph.days, 0);
  const until = validUntil(p);
  const expired = mode === 'client' && until.getTime() < Date.now();

  if (p.plans?.length) return <PlansDoc p={p} mode={mode} who={who} until={until} expired={expired} sel={sel} setSel={setSel} totals={totals} onAccept={onAccept} />;

  let cursor = 0;
  const ranges = p.phases.map((ph) => {
    const from = cursor + 1;
    cursor += ph.days;
    return ph.days <= 1 ? `Dia ${from}` : `Dias ${from}–${cursor}`;
  });

  const msg =
    `Olá, Michel! Aceito a proposta ${p.number}` +
    (p.usePackages ? ` com o pacote ${current.name}` : '') +
    ` (${brl(current.once)}${current.monthly ? ` + ${brl(current.monthly)}/mês` : ''}). Vamos combinar o início? — ${who}`;
  const acceptHref = `${BRAND.whatsapp}?text=${encodeURIComponent(msg)}`;
  const questionHref = `${BRAND.whatsapp}?text=${encodeURIComponent(`Olá, Michel! Tenho uma dúvida sobre a proposta ${p.number}.`)}`;

  const tierLabel = (t: string) => (t === 'base' ? 'Essencial' : t === 'plus' ? 'Recomendado' : 'Completo');

  return (
    <article className="doc" aria-label={`Proposta ${p.number}`}>
      <Cover p={p} who={who} totalDays={totalDays} until={until} expired={expired} />

      <Panel label="Entendimento" title="O que entendemos">
        <p>{p.understanding}</p>
        {p.goals.length > 0 && (
          <>
            <h3 className="log__sub">Objetivos</h3>
            <ul className="doc-list">
              {p.goals.map((g, i) => (<li key={i}>{g}</li>))}
            </ul>
          </>
        )}
      </Panel>

      <Panel label="Escopo" title="O que será entregue" className="log--wide">
        <ul className="doc-items">
          {p.items.map((it) => (
            <li key={it.id} className="doc-item">
              <div className="doc-item__head">
                <h3>{it.name}</h3>
                {p.usePackages && <span className={`badge badge--${it.tier}`}>{it.tier === 'base' ? 'Em todos os pacotes' : `A partir do ${tierLabel(it.tier)}`}</span>}
              </div>
              <p className="log__note">{it.description}</p>
              <ul className="doc-list">
                {it.deliverables.map((d, i) => (<li key={i}>{d}</li>))}
              </ul>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel label="Cronograma" title={`Do início à entrega em ${totalDays} dias`}>
        <ol className="timeline timeline--doc">
          {p.phases.map((ph, i) => (
            <li key={ph.id}>
              <p className="timeline__meta"><span>{String(i + 1).padStart(2, '0')}</span>{ranges[i]}</p>
              <h3>{ph.name}</h3>
              <p>{ph.text}</p>
            </li>
          ))}
        </ol>
      </Panel>

      {p.showPortfolio !== false && <Portfolio />}

      <Panel label="Investimento" title={p.usePackages ? 'Escolha o pacote ideal' : 'Investimento'} className="log--wide">
        <div className={`pk-grid pk-grid--${totals.length}`} role={p.usePackages ? 'radiogroup' : undefined} aria-label="Pacotes">
          {totals.map((t) => {
            const active = t.id === sel;
            const rec = p.usePackages && t.id === p.recommended;
            return (
              <div
                key={t.id}
                className={`pk${active ? ' is-active' : ''}${rec ? ' is-rec' : ''}${p.usePackages ? ' is-choice' : ''}`}
                role={p.usePackages ? 'radio' : undefined}
                aria-checked={p.usePackages ? active : undefined}
                tabIndex={p.usePackages ? 0 : undefined}
                onClick={() => p.usePackages && setSel(t.id)}
                onKeyDown={(e) => {
                  if (p.usePackages && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSel(t.id); }
                }}
              >
                {rec && <span className="pk__flag">Recomendado</span>}
                <span className="pk__name">{t.name}</span>
                {t.tagline && <span className="pk__tag">{t.tagline}</span>}
                <span className="pk__price">{brl(t.once)}</span>
                {t.monthly > 0 && <span className="pk__month">+ {brl(t.monthly)}/mês</span>}
                <ul className="pk__list">
                  {t.items.map((it) => (<li key={it.id}><Check />{it.name}</li>))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="log__note doc-pay">
          Condições: {p.payment.entryPct}% na aprovação e {100 - p.payment.entryPct}% na entrega · {p.payment.method}.
          {current.monthly > 0 ? ' A mensalidade começa no mês seguinte à entrega.' : ''}
        </p>
      </Panel>

      <Panel label="Próximos passos" title="Como começamos">
        <ol className="steps">
          <li><b>Aprovação</b><span>Você escolhe o pacote e confirma pelo WhatsApp.</span></li>
          <li><b>Kickoff</b><span>Alinhamos material, acessos e referências em até 2 dias úteis.</span></li>
          <li><b>Entrega</b><span>Acompanhamento por etapas até a publicação.</span></li>
        </ol>
        <div className="doc-cta">
          <a className="btn btn--corner btn--start" href={acceptHref} target="_blank" rel="noopener noreferrer" onClick={onAccept}>
            Aceitar proposta{p.usePackages ? ` · ${current.name}` : ''}
          </a>
          <a className="btn" href={questionHref} target="_blank" rel="noopener noreferrer">Tirar uma dúvida</a>
        </div>
      </Panel>

      {p.terms.length > 0 && (
        <Panel label="Condições" title="Termos">
          <ul className="doc-list doc-list--terms">
            {p.terms.map((t, i) => (<li key={i}>{t}</li>))}
          </ul>
        </Panel>
      )}

      <footer className="doc-foot">
        <p><strong>{BRAND.name}</strong> · {BRAND.owner}</p>
        <p><a href={`mailto:${BRAND.email}`}>{BRAND.email}</a> · <a href={BRAND.whatsapp}>{BRAND.phoneDisplay}</a>{p.showPortfolio !== false && <> · <a href={BRAND.portfolio} target="_blank" rel="noopener noreferrer">Portfólio</a></>}</p>
      </footer>
    </article>
  );
}

const Dash = () => <span className="ic-dash" aria-hidden="true">—</span>;

function Cell({ v }: { v: string }) {
  const t = v.trim().toLowerCase();
  if (t === 'sim') return <><Check /><span className="sr-only">Incluído</span></>;
  if (t === 'nao' || t === 'não' || t === '') return <><Dash /><span className="sr-only">Não incluído</span></>;
  return <>{v}</>;
}

/** Proposta com planos de preço fechado: o cliente compara e escolhe apenas um. */
function PlansDoc({ p, mode, who, until, expired, sel, setSel, totals, onAccept }: {
  p: Proposal; mode: 'preview' | 'client'; who: string; until: Date; expired: boolean; onAccept?: () => void;
  sel: PackageId; setSel: (id: PackageId) => void; totals: ReturnType<typeof packageTotals>;
}) {
  const plans = p.plans!;
  const single = plans.length === 1;
  const alt = p.planStyle === 'alternatives';
  const [payBy, setPayBy] = useState<Record<string, string>>({});
  const optsOf = (pl: (typeof plans)[number]) => pl.paymentOptions ?? [];
  const optTotal = (o: { steps: { amount: number }[] }) => o.steps.reduce((s, x) => s + x.amount, 0);
  const secs = (w: DocSection['where']) => (p.sections ?? []).filter((s) => s.where === w).map((s) => <Section key={s.id} s={s} />);
  const current = totals.find((t) => t.id === sel) ?? totals[0];
  const curPlan = plans.find((x) => x.id === current.id) ?? plans[0];
  const baseIds = new Set(totals[0].items.map((i) => i.id));
  const curOpt = optsOf(curPlan).find((o) => o.id === payBy[curPlan.id]) ?? optsOf(curPlan)[0];
  const optTxt = curOpt ? `${curOpt.label} (${brl(optTotal(curOpt))})` : '';
  const msg = alt
    ? `Olá, Michel! Aceito a proposta ${p.number} com o ${current.name}, condição de pagamento: ${optTxt}. Vamos combinar o início? — ${who}`
    : single
    ? `Olá, Michel! Aceito a proposta ${p.number} (${brl(curPlan.price)}). Vamos combinar o início? — ${who}`
    : `Olá, Michel! Aceito a proposta ${p.number} com o ${current.name} (${brl(current.once)}). Vamos combinar o início? — ${who}`;
  const acceptHref = `${BRAND.whatsapp}?text=${encodeURIComponent(msg)}`;
  const questionHref = `${BRAND.whatsapp}?text=${encodeURIComponent(`Olá, Michel! Tenho uma dúvida sobre a proposta ${p.number}.`)}`;

  return (
    <article className="doc" aria-label={`Proposta ${p.number}`}>
      <Cover p={p} who={who} totalDays={0} until={until} expired={expired} />

      <Panel label="Apresentação" title={`${who} e o que buscamos`}>
        <p>{p.understanding}</p>
        {p.goals.length > 0 && (
          <>
            <h3 className="log__sub">Objetivos</h3>
            <ul className="doc-list">{p.goals.map((g, i) => (<li key={i}>{g}</li>))}</ul>
          </>
        )}
      </Panel>

      {secs('intro')}

      {p.items.length > 0 && <Panel label="Solução" title={single ? 'Escopo do projeto' : 'O que será entregue'} className="log--wide">
        <ul className="doc-items">
          {p.items.map((it) => (
            <li key={it.id} className="doc-item">
              <div className="doc-item__head">
                <h3>{it.name}</h3>
                {!single && <span className={`badge badge--${it.tier}`}>{baseIds.has(it.id) ? 'Nos dois planos' : `Somente ${plans[plans.length - 1].name}`}</span>}
              </div>
              {it.description && <p className="log__note">{it.description}</p>}
              <ul className="doc-list">{it.deliverables.map((d, i) => (<li key={i}>{d}</li>))}</ul>
            </li>
          ))}
        </ul>
      </Panel>}

      {secs('scope')}

      {!single && tableRows(p.comparison).length > 0 && (
        <Panel label="Comparativo" title="Compare os planos lado a lado" className="log--wide">
          <div className="cmp-wrap" role="region" aria-label="Tabela comparativa, role para ver todas as colunas" tabIndex={0}>
            <table className="cmp">
              <caption className="sr-only">Comparativo entre os planos</caption>
              <thead>
                <tr>
                  <th scope="col">O que está incluído</th>
                  {plans.map((pl) => (<th scope="col" key={pl.id} className={`cmp__plan cmp__plan--${pl.flagTone}`}>{pl.name}</th>))}
                </tr>
              </thead>
              <tbody>
                {tableRows(p.comparison).map((r) => (
                  <tr key={r.id}>
                    <th scope="row">{r.label}</th>
                    {rowValues(r, plans).map((v, i) => (<td key={plans[i].id}><Cell v={v} /></td>))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {plans.some((x) => x.schedule.length > 0) && <Panel label="Cronograma" title={single ? 'Etapas e prazo' : 'Prazo de cada plano'} className="log--wide">
        <div className="sch-grid">
          {plans.map((pl) => (
            <section key={pl.id} className="sch" aria-label={`Cronograma do plano ${pl.name}`}>
              <h3 className="sch__name">{pl.name}<span>{pl.delivery}</span></h3>
              <ol className="timeline--doc">
                {pl.schedule.map((f, i) => (
                  <li key={f.id}>
                    <p className="timeline__meta"><span>{String(i + 1).padStart(2, '0')}</span>{f.range}</p>
                    <h3>{f.name}</h3>
                    {f.detail && f.detail.length > 0 && <ul className="doc-list">{f.detail.map((d, k) => (<li key={k}>{d}</li>))}</ul>}
                    {f.delivery && <p className="sch__deliv"><b>Entrega:</b> {f.delivery}</p>}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
        <p className="log__note">{p.scheduleNote ?? 'Prazos em dias úteis, contados a partir da aprovação, do pagamento inicial e do recebimento dos materiais.'}</p>
      </Panel>}

      {p.showPortfolio !== false && <Portfolio />}

      <Panel label="Investimento" title={single ? 'Investimento' : 'Escolha um dos planos'} className="log--wide">
        <div className={`pk-grid pk-grid--${plans.length}`} role={single ? undefined : 'radiogroup'} aria-label="Planos">
          {plans.map((pl, idx) => {
            const active = pl.id === sel;
            const own = idx === 0 ? totals[idx].items : totals[idx].items.filter((i) => !baseIds.has(i.id));
            return (
              <div
                key={pl.id}
                className={`pk${single ? ' is-active' : ` is-choice${active ? ' is-active' : ''}${pl.flagTone === 'warm' ? ' is-rec' : ''}`}`}
                role={single ? undefined : 'radio'} aria-checked={single ? undefined : active} tabIndex={single ? undefined : 0}
                onClick={single ? undefined : () => setSel(pl.id)}
                onKeyDown={single ? undefined : (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(pl.id); } }}
              >
                {pl.flag && <span className={`pk__flag pk__flag--${pl.flagTone}`}>{pl.flag}</span>}
                <span className="pk__name">{pl.name}</span>
                {pl.tagline && <span className="pk__tag">{pl.tagline}</span>}
                <span className="pk__price">{brl(pl.price)}{alt && optsOf(pl).length > 1 && <small className="pk__from"> à vista</small>}</span>
                <dl className="pk__facts">
                  <div><dt>Prazo</dt><dd>{pl.delivery}</dd></div>
                  {pl.warranty && <div><dt>{alt ? 'Acompanhamento' : 'Garantia corretiva'}</dt><dd>{pl.warranty}</dd></div>}
                  {pl.revisions && <div><dt>Ajustes visuais</dt><dd>{pl.revisions}</dd></div>}
                  {!pl.installments?.length && !optsOf(pl).length && <div><dt>Pagamento</dt><dd>{pl.payment}</dd></div>}
                </dl>
                {optsOf(pl).length > 0 && (
                  <div className="payopt" role="radiogroup" aria-label={`Condição de pagamento, ${pl.name}`}>
                    <p className="payopt__t">Condição de pagamento</p>
                    {optsOf(pl).map((o) => {
                      const on = (payBy[pl.id] ?? optsOf(pl)[0].id) === o.id;
                      return (
                        <div
                          key={o.id} role="radio" aria-checked={on && pl.id === sel} tabIndex={0}
                          className={`payopt__o${on && pl.id === sel ? ' is-on' : ''}`}
                          onClick={(e) => { e.stopPropagation(); setSel(pl.id); setPayBy((s) => ({ ...s, [pl.id]: o.id })); }}
                          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setSel(pl.id); setPayBy((s) => ({ ...s, [pl.id]: o.id })); } }}
                        >
                          <span className="payopt__h"><b>{o.label}</b><span>{brl(optTotal(o))}</span></span>
                          {o.steps.length > 1 && (
                            <ul className="payopt__s">{o.steps.map((x) => (<li key={x.id}><span>{x.label}</span><span>{brl(x.amount)}</span></li>))}</ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
                {!optsOf(pl).length && pl.installments && pl.installments.length > 0 && (
                  <table className="pay">
                    <caption>Condições de pagamento</caption>
                    <tbody>
                      {pl.installments.map((it) => (<tr key={it.id}><th scope="row">{it.pct}% · {it.label}</th><td>{brl(Math.round(pl.price * it.pct) / 100)}</td></tr>))}
                      <tr className="pay__total"><th scope="row">Total</th><td>{brl(pl.price)}</td></tr>
                    </tbody>
                  </table>
                )}
                <ul className="pk__list">
                  {(pl.leadIn ?? (!alt && idx > 0 ? `Tudo do Plano ${plans[0].name}, mais:` : '')) && <li className="pk__lead">{pl.leadIn ?? `Tudo do Plano ${plans[0].name}, mais:`}</li>}
                  {pl.highlights?.length
                    ? pl.highlights.map((h, k) => (<li key={k}><Check />{h}</li>))
                    : own.map((it) => (<li key={it.id}><Check />{it.name}</li>))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="log__note doc-pay">{single ? 'Investimento único, já incluindo os itens descritos nesta proposta.' : alt ? 'Os planos são alternativas independentes: você escolhe um plano e uma condição de pagamento, e os valores não se somam.' : 'Você contrata apenas um dos planos. Valores já incluem os itens descritos em cada plano.'}</p>
      </Panel>

      {secs('after')}

      {p.terms.length > 0 && (
        <Panel label="Condições" title="Condições comerciais">
          <ul className="doc-list doc-list--terms">{p.terms.map((t, i) => (<li key={i}>{t}</li>))}</ul>
        </Panel>
      )}

      <Panel label="Aceite" title="Como contratar">
        <ol className="steps">
          <li><b>{single ? 'Aprovação' : 'Escolha'}</b><span>{single ? 'Confirme o aceite desta proposta pelo WhatsApp.' : alt ? 'Selecione um plano e uma condição de pagamento acima e confirme pelo WhatsApp.' : 'Selecione o plano acima e confirme pelo WhatsApp.'}</span></li>
          <li><b>Contratação</b><span>{single ? 'Formalizamos o início e combinamos o pagamento inicial.' : `Formalizamos o início e combinamos o pagamento inicial do ${curPlan.name}.`}</span></li>
          <li><b>Kickoff</b><span>Alinhamos materiais, acessos e referências para começar.</span></li>
        </ol>
        <p className="accept-summary">{single ? 'Investimento' : 'Plano selecionado'}: <strong>{curPlan.name}</strong> · {curOpt ? `${curOpt.label} · ${brl(optTotal(curOpt))}` : brl(curPlan.price)} · {curPlan.delivery}</p>
        {alt && curOpt && curOpt.steps.length > 1 && (
          <ul className="accept-steps">{curOpt.steps.map((x) => (<li key={x.id}><span>{x.label}</span><span>{brl(x.amount)}</span></li>))}</ul>
        )}
        <div className="doc-cta">
          <a className="btn btn--corner btn--start" href={acceptHref} target="_blank" rel="noopener noreferrer" onClick={onAccept}>{single ? 'Aceitar proposta' : `Aceitar proposta · ${curPlan.name}`}</a>
          <a className="btn" href={questionHref} target="_blank" rel="noopener noreferrer">Tirar uma dúvida</a>
        </div>
      </Panel>

      <footer className="doc-foot">
        <p><strong>{BRAND.name}</strong> · {BRAND.owner}</p>
        <p><a href={`mailto:${BRAND.email}`}>{BRAND.email}</a> · <a href={BRAND.whatsapp}>{BRAND.phoneDisplay}</a>{p.showPortfolio !== false && <> · <a href={BRAND.portfolio} target="_blank" rel="noopener noreferrer">Portfólio</a></>}</p>
      </footer>
    </article>
  );
}
