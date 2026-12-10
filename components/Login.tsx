'use client';
/* Feito por Michel Brotherhood */

import { useState } from 'react';
import { login } from '@/lib/api';

export function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try { await login(pw); onDone(); } catch (x) { setErr((x as Error).message); setPw(''); }
    setBusy(false);
  };

  return (
    <section className="view view--center">
      <form className="log log--intro" onSubmit={submit}>
        <span className="log__rail" aria-hidden="true" />
        <div className="log__head"><span className="log__mark" aria-hidden="true" />Acesso restrito</div>
        <h1 className="log__title">Painel de propostas</h1>
        <div className="log__body">
          <label htmlFor="pw" className="sr-only">Senha</label>
          <input id="pw" className="field" type="password" autoComplete="current-password" placeholder="Senha" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required />
          {err && <p role="alert" style={{ color: 'var(--bad)' }}>{err}</p>}
          <div className="actions"><button type="submit" className="btn btn--corner btn--start" disabled={busy || !pw}>{busy ? 'Entrando…' : 'Entrar'}</button></div>
        </div>
      </form>
    </section>
  );
}
