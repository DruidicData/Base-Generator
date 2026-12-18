// docs/js/parts.js holds the page's Blocks section as data (MOD-PLAN.md phase 5), for the page and the in-game mod:
// the parts shown for a plan and their groups, the themes and the stage each needs, the changes the section makes,
// and the materials list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogFrom, compute, progressIndex } from '../docs/js/pipeline.js';
import { DEFAULT, adoptSettings, presets } from '../docs/js/themes.js';
import { STYLES } from '../docs/js/layout.js';
import { ROLES } from '../docs/js/build.js';
import { catalogJson } from '../tools/parity/plans.mjs';
import { PART_GROUPS, THEME_STRIP, roleShown, partGroups, blocksForm, useTheme, setPart, adaptTheme, materials, materialRows } from '../docs/js/parts.js';

const cat = catalogFrom(catalogJson());
const plan = o => adoptSettings({ ...DEFAULT(), ...o }, cat);

test('every part is in one group of the Blocks list, or under Other', () => {
  const keys = PART_GROUPS.flatMap(([, ks]) => ks);
  assert.equal(new Set(keys).size, keys.length, 'no part in two groups');
  for (const k of keys) assert.ok(ROLES.some(r => r.key === k), `${k} is a part`);
  for (const k of THEME_STRIP) assert.ok(ROLES.some(r => r.key === k), `${k} is a part`);
});

test('the Blocks form shows exactly the parts that matter for each style and floor count', () => {
  for (const style of Object.keys(STYLES)) for (const floors of [1, 3]) for (const basement of [false, true]) {
    const S = plan({ style, floors, basement });
    const f = blocksForm(S, cat);
    const shown = f.groups.flatMap(g => g.parts.map(p => p.key)).sort();
    assert.deepEqual(shown, ROLES.filter(r => roleShown(S, r)).map(r => r.key).sort(), `${style} ${floors} floors`);
    assert.deepEqual(f.groups.map(g => g.label), partGroups(S).map(([n]) => n));
    assert.equal(f.strip.length, THEME_STRIP.length);
    assert.equal(f.themes.length, Object.keys(presets(cat)).length);
    assert.ok(f.groups.every(g => g.parts.length), 'no empty group');
  }
});

test('choosing a theme or a part\'s block changes the plan as the page does', () => {
  const S = plan({}), name = Object.keys(presets(cat))[2];
  assert.equal(useTheme(S, 'no such theme', cat), false);
  assert.ok(useTheme(S, name, cat));
  assert.equal(S.preset, name); assert.equal(S.paletteFrom, null);
  assert.deepEqual(S.palette, presets(cat)[name]);
  const f = blocksForm(S, cat);
  assert.equal(f.theme, name); assert.ok(f.themes.find(t => t.name === name).chosen);
  assert.equal(setPart(S, 'nope', { id: 'minecraft:stone' }), false);
  assert.ok(setPart(S, 'wall', { id: 'minecraft:stone', meta: 0, glow: false }));
  assert.equal(S.preset, null); assert.equal(S.palette.wall.id, 'minecraft:stone');
  assert.equal(blocksForm(S, cat).theme, 'Custom blocks');
});

test('Adapt to my tier leaves no swapped block past the progress, and the stage marks follow it', () => {
  for (const name of Object.keys(presets(cat))) {
    const S = plan({ progress: cat.tiers[1] });
    useTheme(S, name, cat);
    const { swaps, note } = adaptTheme(S, cat);
    for (const w of swaps) if (w.to) assert.ok((w.to.tier | 0) <= 1, `${name}: ${w.to.label} is one the player can make`);
    assert.match(note, /Undo goes back\.$/);
    if (swaps.length) assert.equal(S.paletteFrom, `${name} for ${cat.tiers[1]}`);
    const f = blocksForm(S, cat);
    for (const t of f.themes) assert.equal(t.above, t.tier > progressIndex(S, cat));
  }
});

test('the materials list counts every block of the build once', () => {
  const S = plan({ style: 'castle', floors: 2 });
  const m = compute(S, cat).model;
  const rows = materials(m), list = materialRows(m, S, cat);
  assert.equal(list.total, m.counts.reduce((a, n, i) => a + (m.pal[i] ? n : 0), 0));
  assert.equal(list.rows.length, rows.length);
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1][1] >= rows[i][1], 'most first');
});
