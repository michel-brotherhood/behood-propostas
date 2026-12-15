#!/usr/bin/env node
/* Feito por Michel Brotherhood */
// Setup + deploy em um comando: node scripts/setup.mjs   (ou: npm run setup)
// Idempotente: pode rodar de novo a qualquer momento (cria só o que falta e faz deploy).
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import readline from 'node:readline';

const NAME = 'propostas-behood';
// token/conta de variáveis de ambiente quebram o login OAuth e causam "erro de API": ignora ambos
const env = { ...process.env };
delete env.CLOUDFLARE_API_TOKEN; delete env.CLOUDFLARE_ACCOUNT_ID; delete env.CF_API_TOKEN;

const log = (m) => console.log(`\n\x1b[36m▶ ${m}\x1b[0m`);
const die = (m) => { console.error(`\n\x1b[31m✘ ${m}\x1b[0m`); process.exit(1); };
function run(args, { input, capture = false, allowFail = false } = {}) {
  const r = spawnSync('npx', ['--yes', ...args], { env, input, encoding: 'utf8', stdio: [input ? 'pipe' : 'inherit', capture ? 'pipe' : 'inherit', 'inherit'] });
  if (r.status !== 0 && !allowFail) die(`Falhou: ${args.join(' ')}`);
  return r;
}
const wr = (...a) => run(['wrangler', ...a]);
const ask = (q, hidden = false) => new Promise((res) => {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) { rl._writeToOutput = (s) => { if (s.includes(q)) process.stdout.write(s); }; }
  rl.question(q, (a) => { rl.close(); if (hidden) process.stdout.write('\n'); res(a); });
});

// 1) login
log('Verificando login na Cloudflare');
const who = run(['wrangler', 'whoami'], { capture: true, allowFail: true });
if (!/You are logged in|logged in with/i.test(who.stdout ?? '')) wr('login');
else console.log((who.stdout ?? '').split('\n').filter((l) => /@|Account/.test(l)).join('\n'));

// 2) D1
log('Banco D1');
const findDb = () => {
  const r = run(['wrangler', 'd1', 'list', '--json'], { capture: true, allowFail: true });
  try { return JSON.parse(r.stdout).find((d) => d.name === NAME); } catch { return undefined; }
};
let db = findDb();
if (!db) { wr('d1', 'create', NAME); db = findDb(); }
const dbId = db?.uuid ?? db?.id;
if (!dbId) die('Não consegui obter o database_id. Rode "npx wrangler d1 list" e cole o ID de propostas-behood em wrangler.jsonc.');
const cfg = readFileSync('wrangler.jsonc', 'utf8');
writeFileSync('wrangler.jsonc', cfg.replace(/("database_id"\s*:\s*")[^"]*(")/, `$1${dbId}$2`));
console.log('database_id =', dbId);

// 3) tabelas
log('Tabelas (migrations)');
wr('d1', 'migrations', 'apply', NAME, '--remote');

// 4) segredos (só pergunta/gera se ainda não existem)
log('Segredos');
const have = (() => {
  const r = run(['wrangler', 'secret', 'list', '--format', 'json'], { capture: true, allowFail: true });
  try { return new Set(JSON.parse(r.stdout).map((x) => x.name)); } catch { return new Set(); }
})();
const putSecret = (name, value) => run(['wrangler', 'secret', 'put', name], { input: value + '\n' });
if (!have.has('ADMIN_PASSWORD') || process.argv.includes('--reset-password')) {
  let pw = '';
  while (pw.length < 10) pw = await ask('Defina a senha do painel (mín. 10 caracteres): ', true);
  putSecret('ADMIN_PASSWORD', pw);
} else console.log('ADMIN_PASSWORD já definida (use --reset-password para trocar)');
if (!have.has('SESSION_SECRET')) putSecret('SESSION_SECRET', randomBytes(32).toString('hex'));
else console.log('SESSION_SECRET já definida');
// Contratos: senha da caixa webmaster@behood.com.br na Titan (envio das cópias assinadas)
if (!have.has('SMTP_PASS') || process.argv.includes('--reset-smtp')) {
  const k = (await ask('Contratos: senha da caixa webmaster@behood.com.br na Titan (vazio = configurar depois): ', true)).trim();
  if (k) putSecret('SMTP_PASS', k); else console.log('Sem senha: o painel de Contratos avisa e as assinaturas ficam retidas até o e-mail funcionar.');
} else console.log('SMTP_PASS já definida (use --reset-smtp para trocar)');

// 5) build + deploy
log('Build');
const b = spawnSync('npm', ['run', 'build'], { env, stdio: 'inherit' });
if (b.status !== 0) die('Build falhou');
log('Deploy');
wr('deploy');

// 6) BRAVUS como rascunho (INSERT OR IGNORE: repetir não duplica; link NÃO publicado)
log('BRAVUS (rascunho)');
wr('d1', 'execute', NAME, '--remote', '--file=db/seed-bravus.sql');

// Projeto Grael como rascunho (idempotente; não toca nas outras propostas; link NÃO publicado)
log('Projeto Grael (rascunho)');
wr('d1', 'execute', NAME, '--remote', '--file=db/seed-grael.sql');

// Grael já criado antes com 1 plano? passa para 2 planos (Essencial + Completo). Só roda uma vez; guarda backup local.
if (spawnSync('node', ['scripts/grael-two-plans.mjs'], { env, stdio: 'inherit' }).status !== 0) die('Migração do Grael falhou');

// Revista Rio Total como rascunho (idempotente; link NÃO publicado)
log('Revista Rio Total (rascunho)');
wr('d1', 'execute', NAME, '--remote', '--file=db/seed-rio-total.sql');

// Zostty como rascunho (idempotente; link NÃO publicado)
log('Zostty (rascunho)');
wr('d1', 'execute', NAME, '--remote', '--file=db/seed-zostty.sql');

// Vanessa Oliveira (site de busca por psicólogas) como rascunho (idempotente; link NÃO publicado)
log('Vanessa Oliveira (rascunho)');
wr('d1', 'execute', NAME, '--remote', '--file=db/seed-vanessa.sql');
wr('d1', 'execute', NAME, '--remote', '--file=db/seed-silvio.sql');

console.log('\n\x1b[32m✔ Pronto.\x1b[0m Abra a URL do Worker impressa acima, entre com a senha e veja a BRAVUS, o Projeto Grael, a Revista Rio Total e a Zostty (rascunhos) em "Propostas".');
