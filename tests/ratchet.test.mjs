// The ratchet: quality figures measured over a fixed set of random bases may not get worse than the baseline
// in tests/ratchet.json. When one improves, `npm run ratchet` tightens the baseline to lock it in. See
// tests/ratchet-metrics.mjs for what is measured.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { measure, FIGURES } from './ratchet-metrics.mjs';

test('ratchet: quality figures over a fixed set of random bases are no worse than the baseline', t => {
  const base = JSON.parse(readFileSync(new URL('./ratchet.json', import.meta.url), 'utf8'));
  const now = measure();
  assert.equal(now.bases, base.bases, `the set of bases changed (${base.bases} -> ${now.bases}): run npm run ratchet`);
  const worse = [], better = [];
  for (const [k, f] of Object.entries(FIGURES)) {
    const was = base.figures[k], is = now.figures[k];
    assert.ok(was !== undefined, `no baseline for ${k}: run npm run ratchet`);
    if (is === was) continue;
    ((f.better === 'lower' ? is < was : is > was) ? better : worse).push(`${k} ${was} -> ${is} (${f.better} is better: ${f.what})`);
  }
  if (better.length) t.diagnostic(`improved, run npm run ratchet to lock it in: ${better.join('; ')}`);
  assert.deepEqual(worse, [], `got worse than the baseline:\n  ${worse.join('\n  ')}\nFix it, or for a deliberate trade-off run npm run ratchet -- --accept and say why in the commit.`);
});
