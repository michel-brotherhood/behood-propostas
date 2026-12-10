import { writeFileSync } from 'node:fs';
import { buildBravus } from '../lib/seed/bravus';
writeFileSync(process.argv[2] ?? 'bravus-proposta.json', JSON.stringify(buildBravus(1), null, 2));
