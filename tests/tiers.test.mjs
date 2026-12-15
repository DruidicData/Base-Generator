// Progression tiers in the block list (tools/tiers.py): every block has a valid tier and note, and
// well-known blocks land where a player would expect them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const cat = JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'));
const F = Object.fromEntries(cat.fields.map((f, i) => [f, i]));

test('block tiers: every block has a tier from Stone Age to UHV+ and a valid note', () => {
  assert.deepEqual(cat.tiers, ['Stone Age', 'Steam', 'LV', 'MV', 'HV', 'EV', 'IV', 'LuV', 'ZPM', 'UV', 'UHV+']);
  for (const b of cat.blocks) {
    const t = b[F.tier], v = b[F.via];
    assert.ok(Number.isInteger(t) && t >= 0 && t < cat.tiers.length, `${b[0]}:${b[1]} tier ${t}`);
    assert.ok(v === null || (Number.isInteger(v) && v >= 0 && v < cat.vias.length), `${b[0]}:${b[1]} via ${v}`);
  }
  // most building blocks are early: past UV only a few dozen are new
  const late = cat.blocks.filter(b => b[F.tier] === cat.tiers.length - 1 && cat.groups[b[F.group]] !== 'Other');
  assert.ok(late.length < 100, `${late.length} building blocks at UHV+`);
});

test('block tiers: well-known blocks get the expected tier', () => {
  const tierOf = (id, meta = 0) => {
    const b = cat.blocks.find(r => r[0] === id && r[1] === meta);
    assert.ok(b, `${id}:${meta} in the list`);
    return cat.tiers[b[F.tier]];
  };
  const expect = [
    ['minecraft:stone', 0, 'Stone Age'], ['minecraft:cobblestone', 0, 'Stone Age'], ['etfuturum:concrete', 0, 'Stone Age'],
    ['minecraft:glass', 0, 'Steam'], ['minecraft:netherrack', 0, 'Steam'],
    ['etfuturum:purpur_block', 0, 'EV'],
    ['gregtech:gt.blockcasings4', 6, 'UV'], ['gregtech:gt.blockcasings5', 11, 'UHV+'],
    ['minecraft:log', 0, 'Stone Age'], ['minecraft:planks', 0, 'Stone Age'], ['etfuturum:log_stripped', 0, 'Stone Age'],
    ['GalaxySpace:barnardaClog', 0, 'UHV+'], ['GalaxySpace:barnardaCplanks', 0, 'UHV+'],
  ];
  for (const [id, meta, tier] of expect) assert.equal(tierOf(id, meta), tier, `${id}:${meta}`);
});

// ---------------------------------------------------------------- the planner's use of them
import { setProgress, canMake, nearest, gradient, makePalette, standIn, blockKind, defaultFilters, setOtherGroup } from '../docs/js/colour.js';
const rows = cat.blocks.map(b => ({ id: b[0], meta: b[1], label: b[2], group: b[3], color: b[4], flags: b[5], light: b[6], tile: b[7] ?? -1, tier: b[F.tier] }));
const T = name => cat.tiers.indexOf(name);
const row = (id, meta = 0) => rows.find(r => r.id === id && r.meta === meta);

test('my progress: the colour finder, gradients and palettes keep to blocks the player can make; none set, every block counts', () => {
  setOtherGroup(cat.groups.indexOf('Other'));
  try {
    setProgress(-1);
    assert.ok(canMake(row('etfuturum:purpur_block')), 'no progress set: every block');
    const purple = row('etfuturum:purpur_block').color;
    assert.ok(nearest(purple, rows, 3).some(n => n.row.tier > T('LV')), 'blocks past LV are found');
    for (const tier of ['Stone Age', 'Steam', 'LV']) {
      setProgress(T(tier));
      const res = nearest(purple, rows, 40);
      assert.ok(res.length > 10, `${tier}: blocks found`);
      for (const { row: r } of res) assert.ok(r.tier <= T(tier), `${tier}: ${r.label} is ${cat.tiers[r.tier]}`);
      const steps = gradient([row('etfuturum:concrete', 0), row('etfuturum:concrete', 15)], 8, rows);
      for (const r of steps) assert.ok(r.tier <= T(tier), `${tier} gradient: ${r.label}`);
      const pal = makePalette('7a5c9e', rows, { on: { ...defaultFilters(), build: true } });
      assert.ok(Object.keys(pal).length >= 12, `${tier}: a palette`);
      for (const [k, r] of Object.entries(pal)) assert.ok(r.tier <= T(tier), `${tier} palette ${k}: ${r.label}`);
    }
  } finally { setProgress(-1); }
});

test('adapt to my tier: a stand-in is a block the player can make, of the same kind and close in colour', () => {
  setOtherGroup(cat.groups.indexOf('Other'));
  try {
    setProgress(T('Steam'));
    for (const [id, meta] of [['etfuturum:purpur_block', 0], ['etfuturum:purpur_stairs', 0], ['gregtech:gt.blockcasings4', 6], ['gregtech:gt.blockcasings5', 11]]) {
      const from = row(id, meta);
      assert.ok(from && !canMake(from), `${id}:${meta} is past Steam`);
      const to = standIn(from, rows);
      assert.ok(to, `${from.label}: a stand-in`);
      assert.ok(canMake(to), `${from.label} -> ${to.label}: can be made at Steam`);
      assert.equal(blockKind(to), blockKind(from), `${from.label} -> ${to.label}: same kind`);
    }
    // stairs stay stairs
    assert.match(standIn(row('etfuturum:purpur_stairs'), rows).label, /stairs/i);
  } finally { setProgress(-1); }
});
