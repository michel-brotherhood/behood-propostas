'use client';
/* Feito por Michel Brotherhood */

import { useEffect, useState } from 'react';

/** Índice lateral da proposta (cliente): lê as seções já renderizadas e marca a que está na tela. */
export function DocNav({ root }: { root: React.RefObject<HTMLElement | null> }) {
  const [items, setItems] = useState<{ id: string; label: string }[]>([]);
  const [active, setActive] = useState('');

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const secs = Array.from(el.querySelectorAll<HTMLElement>('section.doc-sec'));
    const list = secs.map((s, i) => {
      s.id = s.id || `sec-${i + 1}`;
      s.style.scrollMarginTop = '84px';
      return { id: s.id, label: s.querySelector('.log__head')?.textContent?.trim() || `Seção ${i + 1}` };
    });
    setItems(list);
    setActive(list[0]?.id ?? '');
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id));
        const first = list.find((x) => seen.has(x.id));
        if (first) setActive(first.id);
      },
      { rootMargin: '-15% 0px -70% 0px' },
    );
    secs.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [root]);

  if (items.length < 3) return null;
  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <nav className="docnav" aria-label="Seções da proposta">
      <ol>
        {items.map((it) => (
          <li key={it.id}><a href={`#${it.id}`} aria-current={active === it.id ? 'true' : undefined} onClick={jump(it.id)}>{it.label}</a></li>
        ))}
      </ol>
    </nav>
  );
}
