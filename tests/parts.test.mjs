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
import { PART_GROUPS, THEME_STRIP, roleShown, partGroups, blocksForm, useTheme, setPart, adaptTheme, aboveTier, materials, materialRows, pickList, pickForm, finderFilters } from '../docs/js/parts.js';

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

test('Adapt to my tier is offered only once a progress is set', () => {
  const S = plan({ progress: null });
  useTheme(S, Object.keys(presets(cat)).at(-1), cat);
  assert.deepEqual(aboveTier(S, cat), []);
  assert.equal(blocksForm(S, cat).adapt, null);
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
  assert.equal(blocksForm(S, cat).theme, `${name}, changed`);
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
    assert.equal(!!f.adapt, aboveTier(S, cat).length > 0, 'Adapt shows while blocks are past the progress');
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

test('the block picker finds blocks by every word, by group, and nearest a colour', () => {
  const S = plan({});
  const all = pickList(S, cat, { q: '', limit: 10 });
  assert.equal(all.total, cat.rows.length); assert.equal(all.shown.length, 10);
  const two = pickList(S, cat, { q: 'Black  concrete', limit: 1e6 });
  assert.ok(two.total > 0 && two.shown.every(({ row }) => row.q.includes('black') && row.q.includes('concrete')));
  const g = pickList(S, cat, { q: 'concrete', group: 0, limit: 1e6 });
  assert.ok(g.shown.every(({ row }) => row.group === 0) && g.total <= pickList(S, cat, { q: 'concrete', limit: 1e6 }).total);
  const c = pickList(S, cat, { mode: 'colour', hex: '15808f', limit: 20, on: finderFilters() });
  for (let i = 1; i < c.shown.length; i++) assert.ok(c.shown[i - 1].d <= c.shown[i].d, 'nearest first');
  assert.equal(c.count, 'nearest to #15808f');
  const f = pickForm(plan({ progress: cat.tiers[0] }), cat, { q: 'concrete', limit: 30 });
  assert.ok(f.rows.every(r => r.tags.some(([, k]) => k.startsWith('t'))), 'every row shows its stage');
  assert.ok(f.filters.some(x => x.key === 'tier'), 'with a progress set, "I can make it" is a filter');
  assert.ok(!pickForm(S, cat, {}).filters.some(x => x.key === 'tier'));
});
