/* Feito por Michel Brotherhood */
// Cliente SMTP mínimo para o Worker (cloudflare:sockets): AUTH LOGIN sobre TLS implícito (porta 465).
export type Mail = { from: string; to: string; replyTo?: string; subject: string; html: string; attach?: { filename: string; content: string } };
export type SmtpCfg = { host: string; port: number; user: string; pass: string; secure: boolean };

const b64 = (s: string) => { const u = new TextEncoder().encode(s); let r = ''; for (let i = 0; i < u.length; i += 0x8000) r += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(r); };
const wrap76 = (s: string) => s.replace(/(.{76})/g, '$1\r\n');
const addr = (s: string) => (s.match(/<([^>]+)>/)?.[1] ?? s).trim();
const hdrSafe = (s: string) => s.replace(/[\r\n]+/g, ' ');
const encWord = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(s)}?=`);

/** monta a mensagem MIME (texto em base64 para não haver surpresa com acentos ou linhas longas) */
export function buildMime(m: Mail, now = new Date(), id = crypto.randomUUID()): string {
  const bnd = `bc_${id.replace(/-/g, '')}`; const domain = addr(m.from).split('@')[1] ?? 'localhost';
  const from = m.from.includes('<') ? `${encWord(hdrSafe(m.from.split('<')[0].trim().replace(/^"|"$/g, '')))} <${addr(m.from)}>` : m.from;
  const h = [`From: ${from}`, `To: ${hdrSafe(m.to)}`, ...(m.replyTo ? [`Reply-To: ${hdrSafe(m.replyTo)}`] : []), `Subject: ${encWord(hdrSafe(m.subject))}`, `Date: ${now.toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${id}@${domain}>`, 'MIME-Version: 1.0', `Content-Type: multipart/mixed; boundary="${bnd}"`];
  const parts = [`--${bnd}`, 'Content-Type: text/html; charset=utf-8', 'Content-Transfer-Encoding: base64', '', wrap76(b64(m.html))];
  if (m.attach) parts.push(`--${bnd}`, `Content-Type: application/pdf; name="${m.attach.filename}"`, 'Content-Transfer-Encoding: base64', `Content-Disposition: attachment; filename="${m.attach.filename}"`, '', wrap76(m.attach.content));
  parts.push(`--${bnd}--`, '');
  return h.join('\r\n') + '\r\n\r\n' + parts.join('\r\n');
}
/** dot-stuffing + terminador */
export const dataBlock = (msg: string) => msg.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..') + '\r\n.\r\n';

export async function smtpSend(cfg: SmtpCfg, m: Mail, timeoutMs = 25_000): Promise<void> {
  // import dinâmico: o módulo só existe no runtime do Workers (testes em Node não carregam)
  const { connect } = (await import(/* @vite-ignore */ 'cloudflare:sockets' as string)) as { connect: (a: { hostname: string; port: number }, o: { secureTransport: string; allowHalfOpen?: boolean }) => { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array>; close(): Promise<void> } };
  const sock = connect({ hostname: cfg.host, port: cfg.port }, { secureTransport: cfg.secure ? 'on' : 'off' });
  const w = sock.writable.getWriter(); const rd = sock.readable.getReader(); const dec = new TextDecoder(), enc = new TextEncoder();
  let buf = '';
  const reply = async (): Promise<{ code: number; text: string }> => {
    for (;;) {
      const lines = buf.split('\r\n');
      // resposta completa = última linha completa com "NNN " (sem hífen)
      const done = lines.findIndex((l, i) => i < lines.length - 1 && /^\d{3} /.test(l));
      if (done >= 0) { const take = lines.slice(0, done + 1); buf = lines.slice(done + 1).join('\r\n'); return { code: Number(take[done].slice(0, 3)), text: take.join('\n') }; }
      const { value, done: end } = await rd.read(); if (end) throw new Error('conexão SMTP encerrada');
      buf += dec.decode(value, { stream: true });
    }
  };
  const cmd = async (c: string, ok: number[], label = c.split(' ')[0]) => { await w.write(enc.encode(c + '\r\n')); const r = await reply(); if (!ok.includes(r.code)) throw new Error(`SMTP ${label}: ${r.text.slice(0, 160)}`); return r; };
  const run = (async () => {
    const hello = await reply(); if (hello.code !== 220) throw new Error(`SMTP saudação: ${hello.text.slice(0, 120)}`);
    await cmd('EHLO behood-contratos', [250]);
    await cmd('AUTH LOGIN', [334]); await cmd(b64(cfg.user), [334], 'AUTH'); await cmd(b64(cfg.pass), [235], 'AUTH senha');
    await cmd(`MAIL FROM:<${addr(m.from)}>`, [250]); await cmd(`RCPT TO:<${addr(m.to)}>`, [250, 251]); await cmd('DATA', [354]);
    await w.write(enc.encode(dataBlock(buildMime(m)))); const fin = await reply(); if (fin.code !== 250) throw new Error(`SMTP DATA: ${fin.text.slice(0, 160)}`);
    await w.write(enc.encode('QUIT\r\n')).catch(() => undefined);
  })();
  const to = new Promise<never>((_, rej) => setTimeout(() => rej(new Error('SMTP: tempo esgotado')), timeoutMs));
  try { await Promise.race([run, to]); } finally { try { await sock.close(); } catch { /* já fechado */ } }
}
