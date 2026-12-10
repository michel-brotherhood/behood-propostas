/* Feito por Michel Brotherhood */
import { writeFileSync } from 'node:fs';
const ts = new Date().toISOString().slice(0, 16).replace('T', ' ');
writeFileSync(new URL('../lib/build.ts', import.meta.url), `// gerado por scripts/stamp.mjs a cada build\nexport const BUILD = 'v17 · ${ts} UTC';\n`);
