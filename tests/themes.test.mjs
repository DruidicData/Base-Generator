// The themed block palettes (presets in docs/js/app.js): every block is one the pack has, and every
// solid block shows its real texture in the preview.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const src = readFileSync(new URL('docs/js/app.js', root), 'utf8');
const cat = JSON.parse(readFileSync(new URL('docs/blocks.json', root), 'utf8'));
const TRANSP = cat.flags.transparent, PARTIAL = cat.flags.partial;
const byKey = new Map(cat.blocks.map(b => [`${b[0]}:${b[1]}`, b]));
// presets() is plain data built with B(); run that part of app.js on its own
const body = src.slice(src.indexOf('function presets()'), src.indexOf('const DEFAULT ='));
const B = (id, meta = 0, glow = false) => ({ id, meta, glow });
const presets = new Function('B', 'byLabel', `${body}; return presets();`)(B, (label, fallback) => fallback);

test('themes: every block of every theme is in the pack catalogue, and every solid one has a real texture, none is mossy; the classic and magical themes are there', () => {
  const roles = Object.keys(presets['White lab']);
  for (const [name, p] of Object.entries(presets)) {
    assert.deepEqual(Object.keys(p).sort(), [...roles].sort(), `${name}: every role has a block`);
    for (const [role, ref] of Object.entries(p)) {
      const row = byKey.get(`${ref.id}:${ref.meta | 0}`);
      assert.ok(row, `${name}: ${role} ${ref.id}:${ref.meta} is not in the catalogue`);
      if (!(row[5] & (TRANSP | PARTIAL))) assert.ok(row[7] >= 0, `${name}: ${role} ${row[2]} has no texture`);
      assert.ok(!/mossy/i.test(row[2]), `${name}: ${role} is a mossy block (${row[2]})`);
    }
  }
  for (const name of ['Timber hall', 'Stone keep', 'Nether fortress', 'End city', 'Arcane sanctum', "Alchemist's tower", 'Brass observatory', 'Tidecaller'])
    assert.ok(presets[name], name);
  for (const name of ['Stone and quartz', 'Reactor']) assert.ok(!presets[name], `${name} was replaced`);
});
