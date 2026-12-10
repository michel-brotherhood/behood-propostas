'use client';
/* Feito por Michel Brotherhood */

import { useEffect, useState } from 'react';

/** Textarea de uma linha por item, sem criar entradas vazias enquanto se digita. */
export function Lines({ value, onChange, rows = 4, id }: { value: string[]; onChange: (v: string[]) => void; rows?: number; id?: string }) {
  const parse = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
  const [text, setText] = useState(value.join('\n'));
  useEffect(() => {
    if (value.join('\n') !== parse(text).join('\n')) setText(value.join('\n'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <textarea id={id} className="field" rows={rows} value={text} onChange={(e) => { setText(e.target.value); onChange(parse(e.target.value)); }} />
  );
}
