'use client';
/* Feito por Michel Brotherhood */

import { useEffect, useRef, useState } from 'react';
import { catalogById } from '@/lib/catalog';
import { brl, extract } from '@/lib/engine';
import type { CatalogService } from '@/lib/types';

const EXAMPLE = `Cliente: Berton Botequim e Restaurante
Contato: (21) 99999-1234
Segmento: restaurante em Icaraí, Niterói
Objetivo: aumentar os pedidos de almoço pelo WhatsApp
Situação: hoje o cardápio do dia é enviado como imagem e a equipe responde tudo manualmente
Escopo:
- cardápio do dia atualizável
- botão de pedido direto no WhatsApp
- mapa e horário de funcionamento
Prazo: 3 semanas
Orçamento: R$ 6 mil
Precisamos de uma landing page de alta conversão.`;

export function Briefing({ catalog, onBuild }: { catalog: CatalogService[]; onBuild: (raw: string) => void }) {
  const [text, setText] = useState('');
  const [lines, setLines] = useState<string[] | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const run = () => {
    const raw = text.trim();
    if (!raw || lines) return;
    const x = extract(raw, catalog);
    const names = x.serviceIds.map((id) => catalogById(catalog, id)?.name).filter(Boolean) as string[];
    const out = [
      `Lendo briefing · ${raw.length} caracteres`,
      names.length ? `Serviços identificados · ${names.join(' + ')}` : 'Nenhum serviço identificado · você escolhe no catálogo',
      x.deadlineDays ? `Prazo informado · ${x.deadlineDays} dias` : 'Prazo não informado · estimativa automática',
      x.budgetMax ? `Verba informada · ${x.budgetMin ? brl(x.budgetMin) + ' a ' : 'até '}${brl(x.budgetMax)}` : 'Verba não informada',
      'Montando pacotes e cronograma',
    ];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onBuild(raw);
    setLines([]);
    out.forEach((l, i) => timers.current.push(window.setTimeout(() => setLines((prev) => [...(prev ?? []), l]), 260 * (i + 1))));
    timers.current.push(window.setTimeout(() => onBuild(raw), 260 * out.length + 520));
  };

  return (
    <section className="view view--center" aria-labelledby="t-briefing">
      <div className="log log--intro log--brief">
        <span className="log__rail" aria-hidden="true" />
        <div className="log__head"><span className="log__mark" aria-hidden="true" />Nova proposta</div>
        <h1 className="log__title" id="t-briefing">Cole o briefing</h1>
        <div className="log__body">
          <p className="log__note">
            Texto livre de uma conversa ou campos com rótulo (Cliente, Objetivo, Escopo, Prazo, Orçamento). A proposta sai pronta para editar.
          </p>
          <label className="sr-only" htmlFor="briefing">Briefing do cliente</label>
          <textarea
            id="briefing"
            className="field field--brief"
            rows={12}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') run(); }}
            placeholder={'Cliente: …\nObjetivo: …\nEscopo:\n- …\nPrazo: …\nOrçamento: …'}
            disabled={!!lines}
          />
          {lines ? (
            <ul className="analysis" aria-live="polite">
              {lines.map((l, i) => (<li key={i}><span aria-hidden="true">›</span> {l}</li>))}
            </ul>
          ) : (
            <div className="actions">
              <button type="button" className="btn btn--corner btn--start" onClick={run} disabled={!text.trim()}>Montar proposta</button>
              <button type="button" className="btn" onClick={() => setText(EXAMPLE)}>Usar exemplo</button>
              <span className="hint">Ctrl/⌘ + Enter</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
