// The ratchet: measures the quality figures (tests/ratchet-metrics.mjs) and compares them with the
// baseline in tests/ratchet.json.
//   npm run ratchet              report, and tighten the baseline when nothing got worse
//   npm run ratchet -- --accept  write the baseline even though a figure got worse (a deliberate trade-off;
//                                say why in the commit message)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { measure, FIGURES } from '../tests/ratchet-metrics.mjs';

const FILE = new URL('../tests/ratchet.json', import.meta.url);
const accept = process.argv.includes('--accept');
const base = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : null;
const now = measure();
const worse = [], better = [];
console.log(`${now.bases} bases\n`);
for (const [k, f] of Object.entries(FIGURES)) {
  const was = base ? base.figures[k] : undefined, is = now.figures[k];
  const cmp = was === undefined ? 'new' : is === was ? 'same' : (f.better === 'lower' ? is < was : is > was) ? 'better' : 'WORSE';
  if (cmp === 'WORSE') worse.push(k); else if (cmp === 'better' || cmp === 'new') better.push(k);
  console.log(`${k.padEnd(13)} ${String(was ?? '-').padStart(7)} -> ${String(is).padStart(7)}  ${cmp.padEnd(6)} (${f.better} is better: ${f.what})`);
}
const sameSet = base && base.bases === now.bases;
if (worse.length && sameSet && !accept) {
  console.log(`\nNot written: ${worse.join(', ')} got worse. Fix it, or if the trade-off is deliberate, run\n  npm run ratchet -- --accept\nand say why in the commit message.`);
  process.exit(1);
}
if (!worse.length && !better.length && sameSet) { console.log('\nNo change: the baseline is up to date.'); process.exit(0); }
writeFileSync(FILE, JSON.stringify({ note: 'Written by npm run ratchet. Checked by tests/ratchet.test.mjs.', bases: now.bases, figures: now.figures }, null, 2) + '\n');
console.log(`\nWrote tests/ratchet.json${worse.length ? ` (accepted worse: ${worse.join(', ')})` : ''}.`);
