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
  ];
  for (const [id, meta, tier] of expect) assert.equal(tierOf(id, meta), tier, `${id}:${meta}`);
});
