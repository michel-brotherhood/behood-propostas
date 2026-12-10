/* Behood Contratos · visualizador de PDF (pdf.js na mesma origem, sem CDN) · Feito por Michel Brotherhood */
let lib;
async function pdfjs() {
  if (!lib) { lib = await import('/vendor/pdfjs/pdf.min.mjs'); lib.GlobalWorkerOptions.workerSrc = '/vendor/pdfjs/pdf.worker.min.mjs'; }
  return lib;
}
/** src: { url } ou { data: Uint8Array }. Atenção: o pdf.js consome o buffer de `data`; passe uma cópia. */
export async function openPdf(src) {
  const L = await pdfjs();
  return L.getDocument({ ...src, standardFontDataUrl: '/vendor/pdfjs/standard_fonts/', wasmUrl: '/vendor/pdfjs/wasm/', isEvalSupported: false, enableXfa: false, withCredentials: true }).promise;
}
/** desenha as páginas dentro de `host`, sob demanda (só as próximas da tela ficam em memória). Cada página tem `layer` para campos. */
export async function mountPages(pdf, host) {
  const pages = [];
  const draw = async (p) => {
    if (p.drawn || p.busy) return; p.busy = true;
    try {
      const css = Math.min(p.el.clientWidth || 820, 820), dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const v = p.page.getViewport({ scale: (css * dpr) / p.vp.width });
      p.cv.width = Math.floor(v.width); p.cv.height = Math.floor(v.height);
      p.task = p.page.render({ canvas: p.cv, canvasContext: p.cv.getContext('2d'), viewport: v });
      await p.task.promise; p.drawn = true;
    } catch { /* render cancelado ao sair da tela */ }
    p.busy = false;
  };
  const free = (p) => { if (p.task) { try { p.task.cancel(); } catch { /* já terminou */ } } p.cv.width = p.cv.height = 0; p.drawn = false; };
  const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? draw(e.target._pg) : free(e.target._pg))), { rootMargin: '1200px 0px' });
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i); const vp = page.getViewport({ scale: 1 });
    const el = document.createElement('div'); el.className = 'pg'; el.style.aspectRatio = `${vp.width} / ${vp.height}`; el.setAttribute('aria-label', `Página ${i} de ${pdf.numPages}`);
    const cv = document.createElement('canvas'); const layer = document.createElement('div'); layer.className = 'pgl';
    el.append(cv, layer); host.append(el);
    const pg = { index: i - 1, el, layer, cv, page, vp, aspect: vp.height / vp.width, drawn: false, busy: false, task: null };
    el._pg = pg; pages.push(pg); io.observe(el);
  }
  return { pages, destroy() { io.disconnect(); pages.forEach(free); host.replaceChildren(); } };
}
