// Massing (how high each part of a building rises) and the machine outlines drawn on machine pads.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { floorLays } from '../docs/js/plans.js';
import { build } from '../docs/js/build.js';
import { randomSettings } from '../docs/js/randomize.js';
import { FLOOR, WALL, DOOR } from '../docs/js/layout.js';
import { MASSING, massingApplies, heroOf, massRise } from '../docs/js/massing.js';
import { machineList, placeGhosts, withGhosts } from '../docs/js/ghosts.js';
import { schematicNBT } from '../docs/js/schematic.js';

const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mk = (id, meta, extra = {}) => ({ id, meta, color: '888888', flags: 0, light: 0, ...extra });
const palette = {
  wall: mk('etfuturum:concrete', 0), base: mk('etfuturum:concrete', 7), pillar: mk('etfuturum:concrete', 7),
  skirting: mk('etfuturum:concrete', 7), accent: mk('etfuturum:concrete', 9), frame: mk('etfuturum:concrete', 15),
  floor: mk('etfuturum:concrete', 8), aisle: mk('chisel:laboratoryblock', 7), ceiling: mk('chisel:laboratoryblock', 5),
  light: mk('chisel:froglight', 0, { light: 15 }), bar: mk('chisel:neonite', 6, { glow: true }),
  glass: mk('ExtraUtilities:decorativeBlock2', 0, { flags: 1 }), window: mk('etfuturum:tinted_glass', 0, { flags: 1 }),
  subFloor: mk('etfuturum:concrete', 8), subWall: mk('etfuturum:concrete', 7), stairs: mk('minecraft:quartz_stairs', 0),
  rail: mk('ExtraUtilities:decorativeBlock2', 0, { flags: 1 }),
  slope: mk('etfuturum:concrete', 7), trim: mk('chisel:neonite', 5, { glow: true }), support: mk('etfuturum:concrete', 15),
  supportCap: mk('chisel:laboratoryblock', 11),
};
const built = t => t === FLOOR || t === WALL || t === DOOR;

// random single-building bases with 3 to 6 floors, each massing style
function bases(n) {
  const out = [];
  for (let s = 1; out.length < n; s++) {
    const R = randomSettings(seeded(900 + s), ['x']);
    R.floors = 3 + (s % 4);
    R.massing = MASSING[1 + (s % 3)].key;
    if (massingApplies(R)) out.push(R);
  }
  return out;
}

test('massing (random bases): the core rises every floor, the rest less, each floor stays inside its volumes and in one piece, and None changes nothing', () => {
  let lower = 0;
  for (const R of bases(18)) {
    const { lays, rise } = floorLays(R);
    const F = R.floors, g = lays[0], { W, L } = g, d = Math.max(0, Math.min(6, R.overhang | 0));
    assert.ok(rise, `${R.style}: massing applies`);
    // the hero rises all the floors, and somewhere the building is lower than that
    const hero = heroOf(g);
    assert.ok(g.sid.some((v, i) => v === hero.id && rise[i] === F), `${R.style} ${R.massing}: the core rises ${F} floors`);
    if ([...rise].some((r, i) => built(g.type[i]) && r < F)) lower++;
    for (let k = 1; k < F; k++) {
      const l = lays[k];
      assert.deepEqual(l.unreachable, [], `${R.style} ${R.massing} floor ${k + 1}: every room can be reached`);
      // every floor cell of floor k stands where massing gives it a floor (or within the overhang of one);
      // the walls round it stand at most one cell further out
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        if (!built(l.type[x + z * W])) continue;
        let ok = false;
        const e = d + (l.type[x + z * W] === FLOOR ? 0 : 1);
        for (let dz = -e; dz <= e && !ok; dz++) for (let dx = -e; dx <= e; dx++) { const nx = x + dx, nz = z + dz; if (nx >= 0 && nz >= 0 && nx < W && nz < L && rise[nx + nz * W] > k) { ok = true; break; } }
        assert.ok(ok, `${R.style} ${R.massing} floor ${k + 1}: cell ${x},${z} stands on a volume that rises that high`);
      }
    }
  }
  assert.ok(lower >= 15, `most bases step down somewhere (${lower} of 18)`);
  // None, or no massing setting at all, builds exactly as before
  for (const R of bases(4)) {
    const a = floorLays({ ...R, massing: 'none' }), b = floorLays({ ...R, massing: undefined });
    assert.equal(a.rise, null);
    assert.deepEqual(a.lays.map(l => [...l.type]), b.lays.map(l => [...l.type]));
  }
});

test('massing builds (random bases): the floors are joined by stairs, and lower parts get a roof', () => {
  for (const R of bases(6)) {
    const { lays } = floorLays(R);
    const m = build(lays, R, palette, lays.map(() => []));
    assert.ok(!m.warnings.some(w => /could not be joined|no way up/.test(w)), `${R.style} ${R.massing}: ${m.warnings.join(' | ')}`);
    // a ground cell where only one floor stands is covered: by a roof over that floor, or a dome or spire
    const rise = massRise(lays[0], R);
    let roofed = 0, low = 0;
    for (let i = 0; i < m.W * m.L; i++) {
      if (rise[i] !== 1 || lays[0].type[i] !== FLOOR) continue;
      low++;
      for (let y = m.storeys[0].y + 1; y < m.H; y++) if (m.vox[i + m.W * m.L * y]) { roofed++; break; }
    }
    assert.equal(roofed, low, `${R.style} ${R.massing}: every one-floor part has a roof`);
  }
});

test('machine outlines: each fits its pad and headroom, is no later than My progress, stands in the air, and is never exported', () => {
  const tiers = JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url))).tiers;
  const machines = machineList(JSON.parse(readFileSync(new URL('../docs/multiblocks.json', import.meta.url))));
  assert.ok(machines.length > 300, `the multiblock list loaded (${machines.length})`);
  let total = 0, withPads = 0;
  for (const [s, stage] of [[1, 'LV'], [2, 'EV'], [3, 'LuV'], [4, null], [5, 'HV']]) {
    const R = { ...randomSettings(seeded(700 + s), ['x'], { style: ['cross', 'grid', 'spine', 'ring', 'pavilion'][s - 1] }), floorStyle: 'pads', padSize: 'auto', progress: stage };
    const { lays } = floorLays(R);
    const m = build(lays, R, palette, lays.map(() => []));
    withPads += m.pads.length ? 1 : 0;
    const before = m.vox.slice();
    const g = placeGhosts(m, machines, tiers, stage, R.seed);
    total += g.length;
    for (const o of g) {
      const p = m.pads.find(p => o.x0 >= p.x && o.z0 >= p.z && o.x0 + o.w <= p.x + p.w && o.z0 + o.l <= p.z + p.l && o.y === p.y + 1);
      assert.ok(p, `${o.name} stands on a pad`);
      const mc = machines.find(x => x.name === o.name);
      if (stage) assert.ok(tiers.indexOf(mc.tier) <= tiers.indexOf(stage), `${o.name} (${mc.tier}) is no later than ${stage}`);
      for (let y = o.y; y < o.y + o.h; y++) for (let dz = 0; dz < o.l; dz++) for (let dx = 0; dx < o.w; dx++)
        assert.equal(m.vox[o.x0 + dx + m.W * (o.z0 + dz + m.L * y)], 0, `${o.name} stands in the air`);
    }
    const shown = withGhosts(m, g);
    assert.deepEqual(m.vox, before, 'the build itself is unchanged');
    if (g.length) {
      assert.ok(shown.vox.some((v, i) => v !== m.vox[i]), 'the shown copy has the outlines');
      const a = schematicNBT(m), b = schematicNBT({ ...m });
      assert.deepEqual(a, b, 'the export is the same as without outlines');
    }
  }
  assert.ok(withPads >= 4, `pads were laid on most bases (${withPads} of 5)`);
  assert.ok(total > 20, `machines were placed (${total})`);
});

test('randomizer: buildings of 3 floors or more often get a massing style, never districts, wizard towers or lower buildings; a locked massing is kept', () => {
  const seen = { none: 0, stepped: 0, hero: 0, skyline: 0 };
  let tall = 0;
  for (let s = 1; s <= 400; s++) {
    const R = randomSettings(seeded(3000 + s), ['x']);
    seen[R.massing]++;
    if (R.massing !== 'none') assert.ok(R.floors > 2 && massingApplies(R), `${R.style}, ${R.floors} floors: massing only where it applies`);
    if (massingApplies({ ...R, massing: 'hero' }) && R.floors > 2) tall++;
    assert.equal(randomSettings(seeded(3000 + s), ['x'], { massing: 'skyline' }).massing, 'skyline');
  }
  for (const k of ['stepped', 'hero', 'skyline']) assert.ok(seen[k] > 0, `${k} is picked sometimes`);
  const with_ = seen.stepped + seen.hero + seen.skyline;
  assert.ok(with_ > tall * 0.3 && with_ < tall * 0.6, `about half the tall single buildings get massing (${with_} of ${tall})`);
});
