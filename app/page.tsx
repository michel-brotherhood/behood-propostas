'use client';
/* Feito por Michel Brotherhood */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Briefing } from '@/components/Briefing';
import { CatalogEditor } from '@/components/CatalogEditor';
import { Editor } from '@/components/Editor';
import { Sidebar } from '@/components/Sidebar';
import { Library } from '@/components/Library';
import { Login } from '@/components/Login';
import { ProposalDoc } from '@/components/ProposalDoc';
import { Starfield } from '@/components/Starfield';
import { AuthError, deleteProposal, getPublic, listProposals, loadCatalogRemote, logout, me, saveCatalogRemote, saveProposal, setPublished, trackAccept } from '@/lib/api';
import type { Meta } from '@/lib/api';
import { BUILD } from '@/lib/build';
import { DEFAULT_CATALOG } from '@/lib/catalog';
import { buildProposal, uid } from '@/lib/engine';
import { loadProposals, nextSeq } from '@/lib/storage';
import type { CatalogService, Proposal } from '@/lib/types';

type View = 'new' | 'edit' | 'list' | 'catalog';
type SaveState = 'saved' | 'saving' | 'error';

export default function Page() {
  const [ready, setReady] = useState(false);
  const [auth, setAuth] = useState<'in' | 'out'>('out');
  const [view, setView] = useState<View>('new');
  const [list, setList] = useState<Proposal[]>([]);
  const [meta, setMeta] = useState<Record<string, Meta>>({});
  const [catalog, setCatalog] = useState<CatalogService[]>(DEFAULT_CATALOG);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [shared, setShared] = useState<{ slug: string; p: Proposal } | 'invalid' | null>(null);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [legacy, setLegacy] = useState(0);
  const saved = useRef(new Map<string, string>()); // id -> JSON já gravado no servidor
  const saving = useRef(false);
  const catalogReady = useRef(false);

  const loadAdmin = useCallback(async () => {
    const [{ items }, { catalog: remote }] = await Promise.all([listProposals(), loadCatalogRemote()]);
    saved.current = new Map(items.map((i) => [i.proposal.id, JSON.stringify(i.proposal)]));
    setList(items.map((i) => i.proposal));
    setMeta(Object.fromEntries(items.map((i) => [i.proposal.id, i.meta])));
    if (remote?.length) {
      const have = new Set(remote.map((s) => s.id));
      setCatalog([...remote, ...DEFAULT_CATALOG.filter((s) => !have.has(s.id))]);
    }
    catalogReady.current = true;
    setLegacy(items.length === 0 ? loadProposals().length : 0);
    setView(items.length ? 'list' : 'new');
    setAuth('in');
  }, []);

  // /p/<slug> = visão do cliente; qualquer outra rota = painel (exige login)
  useEffect(() => {
    (async () => {
      const m = location.pathname.match(/^\/p\/([a-z0-9]+)\/?$/);
      try {
        if (m) {
          const { proposal } = await getPublic(m[1]);
          setShared({ slug: m[1], p: proposal });
        } else {
          await me();
          await loadAdmin();
        }
      } catch (e) {
        if (m) setShared('invalid');
        else if (!(e instanceof AuthError)) setAuth('out');
      }
      setReady(true);
    })();
  }, [loadAdmin]);

  // grava no servidor só o que mudou (debounce, uma requisição por vez)
  const flush = useCallback(async (snapshot: Proposal[]) => {
    if (saving.current) return;
    saving.current = true;
    try {
      for (const p of snapshot) {
        const json = JSON.stringify(p);
        if (saved.current.get(p.id) === json) continue;
        setSaveState('saving');
        const { meta: m } = await saveProposal(p);
        saved.current.set(p.id, json);
        setMeta((prev) => ({ ...prev, [p.id]: m }));
      }
      setSaveState('saved');
    } catch (e) {
      if (e instanceof AuthError) setAuth('out');
      else setSaveState('error');
    } finally {
      saving.current = false;
    }
  }, []);
  const listRef = useRef(list);
  listRef.current = list;
  useEffect(() => {
    if (auth !== 'in') return;
    const t = window.setTimeout(() => {
      const pending = list.some((p) => saved.current.get(p.id) !== JSON.stringify(p));
      if (pending) setSaveState('saving');
      void flush(list).then(() => {
        // alterações feitas durante o envio: roda de novo
        if (listRef.current.some((p) => saved.current.get(p.id) !== JSON.stringify(p))) void flush(listRef.current);
      });
    }, 600);
    return () => clearTimeout(t);
  }, [list, auth, flush]);
  // tentativa periódica após erro
  useEffect(() => {
    if (saveState !== 'error') return;
    const t = window.setTimeout(() => void flush(listRef.current), 5000);
    return () => clearTimeout(t);
  }, [saveState, flush]);

  useEffect(() => {
    if (auth !== 'in' || !catalogReady.current) return;
    const t = window.setTimeout(() => { saveCatalogRemote(catalog).catch(() => undefined); }, 800);
    return () => clearTimeout(t);
  }, [catalog, auth]);

  const current = list.find((p) => p.id === currentId) ?? null;
  const update = useCallback((p: Proposal) => setList((prev) => prev.map((x) => (x.id === p.id ? p : x))), []);

  const create = (raw: string) => {
    const p = buildProposal(raw, catalog, { seq: nextSeq(list) });
    setList((prev) => [p, ...prev]);
    setCurrentId(p.id);
    setView('edit');
    window.scrollTo({ top: 0 });
  };

  const rebuild = (raw: string) => {
    if (!current) return;
    const fresh = buildProposal(raw, catalog, { seq: 1 });
    update({ ...fresh, id: current.id, number: current.number, createdAt: current.createdAt, status: current.status, updatedAt: new Date().toISOString() });
  };

  const duplicate = (id: string) => {
    const src = list.find((p) => p.id === id);
    if (!src) return;
    const now = new Date();
    const copy: Proposal = {
      ...structuredClone(src),
      id: uid(),
      number: `BH-${now.getFullYear()}-${String(nextSeq(list, now.getFullYear())).padStart(3, '0')}`,
      status: 'rascunho',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      items: src.items.map((i) => ({ ...i, id: uid() })),
      phases: src.phases.map((f) => ({ ...f, id: uid() })),
    };
    setList((prev) => [copy, ...prev]);
  };

  const importProposal = (src: Proposal) => {
    if (!Array.isArray(src?.items) || !src.client) return;
    const now = new Date();
    const p: Proposal = {
      ...src, id: uid(), status: 'rascunho', createdAt: now.toISOString(), updatedAt: now.toISOString(),
      number: `BH-${now.getFullYear()}-${String(nextSeq(list, now.getFullYear())).padStart(3, '0')}`,
    };
    setList((prev) => [p, ...prev]);
    setCurrentId(p.id);
    setView('edit');
  };

  const remove = (id: string) => {
    setList((prev) => prev.filter((p) => p.id !== id));
    saved.current.delete(id);
    deleteProposal(id).catch(() => setSaveState('error'));
  };

  const migrate = () => {
    const old = loadProposals();
    setList((prev) => [...old.filter((o) => !prev.some((p) => p.id === o.id)), ...prev]);
    try { localStorage.removeItem('bh-propostas:v1'); } catch { /* ok */ }
    setLegacy(0);
  };

  /** publica/atualiza/desativa; antes garante que a versão aberta já está gravada. Retorna msg de erro ou null. */
  const publish = async (id: string, action: 'publish' | 'unpublish'): Promise<string | null> => {
    try {
      const p = list.find((x) => x.id === id);
      if (p && saved.current.get(id) !== JSON.stringify(p)) await saveProposal(p).then(() => saved.current.set(id, JSON.stringify(p)));
      const { meta: m } = await setPublished(id, action);
      setMeta((prev) => ({ ...prev, [id]: m }));
      return null;
    } catch (e) {
      const x = e as Error & { issues?: string[] };
      return x.issues?.length ? `Pendências: ${x.issues.join('; ')}` : x.message;
    }
  };

  const go = (v: View) => { setView(v); window.scrollTo({ top: 0 }); };

  if (!ready) return (<Shell><p className="boot">Carregando…</p></Shell>);

  if (!shared && auth === 'out') return (<Shell><Login onDone={() => { void loadAdmin().catch(() => undefined); }} /></Shell>);

  /* modo cliente: só a proposta, sem nenhuma ferramenta */
  if (shared) {
    return (
      <Shell>
        <main className="client">
          {shared === 'invalid' ? (
            <section className="view view--center">
              <div className="log log--intro">
                <span className="log__rail" aria-hidden="true" />
                <h1 className="log__title">Link indisponível</h1>
                <div className="log__body"><p>Esta proposta não existe ou foi desativada. Peça um novo link a quem enviou.</p></div>
              </div>
            </section>
          ) : (
            <ProposalDoc p={shared.p} mode="client" onAccept={() => trackAccept(shared.slug)} />
          )}
        </main>
      </Shell>
    );
  }

  const doLogout = () => { void logout().finally(() => { setAuth('out'); setList([]); }); };
  return (
    <Shell>
      <a className="skip" href="#conteudo">Ir para o conteúdo</a>
      <Sidebar view={view} currentId={currentId} list={list} meta={meta} build={BUILD} go={go} onOpen={(id) => { setCurrentId(id); go('edit'); }} onLogout={doLogout} />
      <header className="site-header site-header--mobile">
        <button type="button" className="brand" onClick={() => go(list.length ? 'list' : 'new')} aria-label="Assessor de propostas Behood">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-128.webp" alt="" width={64} height={64} />
        </button>
        <nav className="site-actions" aria-label="Principal">
          <button type="button" className="navlink" aria-current={view === 'new' ? 'page' : undefined} onClick={() => go('new')}>Nova</button>
          <button type="button" className="navlink" aria-current={view === 'list' ? 'page' : undefined} onClick={() => go('list')}>Propostas</button>
          <button type="button" className="navlink" aria-current={view === 'catalog' ? 'page' : undefined} onClick={() => go('catalog')}>Catálogo</button>
          <a className="navlink" href="/contratos/">Contratos</a>
          <button type="button" className="navlink" onClick={doLogout}>Sair</button>
          <span className="build" title="Versão do painel no ar">{BUILD}</span>
        </nav>
      </header>
      <main id="conteudo" className="app app--side">
        {view === 'new' && <Briefing catalog={catalog} onBuild={create} />}
        {view === 'list' && <Library list={list} meta={meta} legacy={legacy} onMigrate={migrate} onImport={importProposal} onNew={() => go('new')} onOpen={(id) => { setCurrentId(id); go('edit'); }} onDuplicate={duplicate} onDelete={remove} />}
        {view === 'catalog' && <CatalogEditor catalog={catalog} onChange={setCatalog} />}
        {view === 'edit' && current && <Editor key={current.id} p={current} catalog={catalog} meta={meta[current.id]} saveState={saveState} onChange={update} onRebuild={rebuild} onPublish={(a) => publish(current.id, a)} />}
        {view === 'edit' && !current && <Library list={list} meta={meta} onNew={() => go('new')} onOpen={(id) => setCurrentId(id)} onDuplicate={duplicate} onDelete={remove} />}
      </main>
    </Shell>
  );
}

/** Definido fora de Page para não remontar a árvore (e o Starfield) a cada render. */
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Filters />
      <Starfield />
      <div className="crt" aria-hidden="true" />
      {children}
    </>
  );
}

/** Filtro CRT dos títulos, igual ao do behood.com.br. */
function Filters() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <filter id="crt-title" x="-5%" y="-20%" width="110%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.0001 0.9" numOctaves="1" seed="3" result="n" />
        <feDisplacementMap in="SourceGraphic" in2="n" scale="2" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feColorMatrix in="d" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
        <feOffset in="r" dx="-0.8" result="ro" />
        <feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0" result="gb" />
        <feOffset in="gb" dx="0.8" result="gbo" />
        <feBlend in="ro" in2="gbo" mode="screen" result="c" />
        <feGaussianBlur in="c" stdDeviation="2.2" result="g" />
        <feBlend in="c" in2="g" mode="screen" />
      </filter>
    </svg>
  );
}
