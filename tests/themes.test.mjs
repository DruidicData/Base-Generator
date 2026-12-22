// The themed block palettes (presets in docs/js/themes.js): every block is one the pack has, and every
// solid block shows its real texture in the preview.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { presets as themePresets } from '../docs/js/themes.js';

const root = new URL('../', import.meta.url);
const cat = JSON.parse(readFileSync(new URL('docs/blocks.json', root), 'utf8'));
const TRANSP = cat.flags.transparent, PARTIAL = cat.flags.partial;
const byKey = new Map(cat.blocks.map(b => [`${b[0]}:${b[1]}`, b]));
// the themes with an empty catalogue, so blocks named by label fall back to their stand-ins
const presets = themePresets({ rows: [] });

test('themes: every block of every theme is in the pack catalogue, and every solid one has a real texture, none is mossy but in Jungle temple; the classic and magical themes are there', () => {
  const roles = Object.keys(presets['White lab']);
  for (const [name, p] of Object.entries(presets)) {
    // (the Tower roofs and Worn blocks parts may be left unset)
    assert.deepEqual(Object.keys(p).filter(k => !['spire', 'worn'].includes(k)).sort(), [...roles].sort(), `${name}: every role has a block`);
    for (const [role, ref] of Object.entries(p)) {
      const row = byKey.get(`${ref.id}:${ref.meta | 0}`);
      assert.ok(row, `${name}: ${role} ${ref.id}:${ref.meta} is not in the catalogue`);
      if (!(row[5] & (TRANSP | PARTIAL))) assert.ok(row[7] >= 0, `${name}: ${role} ${row[2]} has no texture`);
      if (name !== 'Jungle temple') assert.ok(!/mossy/i.test(row[2]), `${name}: ${role} is a mossy block (${row[2]})`);
    }
  }
  for (const name of ['Timber hall', 'Stone keep', 'Nether fortress', 'End city', 'Arcane sanctum', "Alchemist's tower", 'Brass observatory', 'Tidecaller'])
    assert.ok(presets[name], name);
  for (const name of ['Stone and quartz', 'Reactor']) assert.ok(!presets[name], `${name} was replaced`);
});

test('themes: PLAN_KEYS names every setting the planner stores in a plan', async () => {
  const { PLAN_KEYS } = await import('../docs/js/themes.js');
  const known = new Set(PLAN_KEYS());
  const { readdirSync } = await import('node:fs');
  const dir = new URL('docs/js/', root);
  const set = new Set();
  for (const f of readdirSync(dir).filter(f => f.endsWith('.js')))
    for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/\bS\.([A-Za-z_$][\w$]*)\s*=(?!=)/g)) set.add(m[1]);
  const missing = [...set].filter(k => !known.has(k));
  assert.deepEqual(missing, [], `settings the planner stores but PLAN_KEYS lacks: ${missing.join(', ')}`);
});
