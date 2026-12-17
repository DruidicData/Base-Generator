// Engine spike (MOD-PLAN.md phase 0): builds a fixed, seeded set of random bases the way the app does (the
// ratchet's make(), plus Facing and the .schematic writer) and reports a hash of each schematic's NBT bytes, so
// every JavaScript engine can be checked against Node. Bundled by build.mjs into one script with no imports; the
// host calls spikeBase(i) for i in 0 .. spikeCount() - 1.
import { floorLays, floorPlan } from '../../../docs/js/plans.js';
import { build, computeLight, fixDarkSpots, lightStats } from '../../../docs/js/build.js';
import { randomSettings } from '../../../docs/js/randomize.js';
import { problems } from '../../../docs/js/check.js';
import { turnModel } from '../../../docs/js/turn.js';
import { schematicNBT } from '../../../docs/js/schematic.js';

const mk = (id, meta, extra = {}) => ({ id, meta, color: '888888', flags: 0, light: 0, ...extra });
const palette = {
  wall: mk('etfuturum:concrete', 0), base: mk('etfuturum:concrete', 7), pillar: mk('etfuturum:concrete', 7),
  skirting: mk('etfuturum:concrete', 7), accent: mk('etfuturum:concrete', 9), frame: mk('etfuturum:concrete', 15),
  floor: mk('etfuturum:concrete', 8), aisle: mk('chisel:laboratoryblock', 7), ceiling: mk('chisel:laboratoryblock', 5),
  light: mk('chisel:froglight', 0, { light: 15 }), bar: mk('chisel:neonite', 6, { glow: true }),
  glass: mk('ExtraUtilities:decorativeBlock2', 0, { flags: 1 }), window: mk('etfuturum:tinted_glass', 0, { flags: 1 }),
  subFloor: mk('etfuturum:concrete', 8), subWall: mk('etfuturum:concrete', 7), stairs: mk('minecraft:quartz_stairs', 0),
  rail: mk('ExtraUtilities:decorativeBlock2', 0, { flags: 1 }), slope: mk('etfuturum:concrete', 7), trim: mk('chisel:neonite', 5, { glow: true }),
  support: mk('etfuturum:concrete', 15), supportCap: mk('chisel:laboratoryblock', 11),
  path: mk('minecraft:grass_path', 0, { flags: 4 }), grass: mk('minecraft:grass', 0, { flags: 4 }),
};

// as tests/ratchet-metrics.mjs make(): retry the upper floors' plans when floors are only joined by a ladder
function make(S) {
  const bump = new Array(S.floors).fill(0);
  let best = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const plan = floorLays(S, bump);
    const model = build(plan.lays, { ...S }, palette, plan.lays.map(() => []));
    const score = model.ladders.filter(k => k >= 0).length + 10 * model.unjoined.length;
    if (!best || score < best.score) best = { plan, model, score };
    if (!score) break;
    let f = (model.unjoined.length ? model.unjoined[0] : model.ladders.find(k => k >= 0)) + 1;
    while (f > 0 && !floorPlan(S, f).own) f--;
    if (f === 0) break;
    bump[f] += 1;
  }
  const { plan, model } = best, lay = plan.lays[0];
  computeLight(model);
  model.autoLights = fixDarkSpots(model, lay, palette.light);
  return { lays: plan.lays, model, stats: lightStats(model, lay) };
}

function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
}

// 20 random bases as the randomizer makes them, then 4 large ones (144 x 144, 3 or 4 floors), each turned to a
// facing from its index so turn.js is exercised too. Settings are made up front, in order, so base i is the same
// whichever bases a host runs.
const RANDOM = 20, LARGE = 4;
let SETS = null;
function sets() {
  if (SETS) return SETS;
  const rand = lcg(20261217);
  SETS = [];
  for (let i = 0; i < RANDOM + LARGE; i++) {
    const fixed = i < RANDOM ? {} : { width: 144, length: 144, floors: 3 + (i & 1) };
    SETS.push({ S: randomSettings(rand, ['White lab'], fixed), large: i >= RANDOM });
  }
  return SETS;
}

// FNV-1a, 64-bit as two 32-bit halves (no BigInt, so every engine runs it)
function fnv64(u8) {
  let h0 = 0x84222325, h1 = 0xcbf29ce4;
  for (let i = 0; i < u8.length; i++) {
    h0 ^= u8[i];
    // multiply by the FNV prime 0x100000001b3: (h1:h0) * (0x100:0x1b3)
    const a0 = h0 & 0xffff, a1 = h0 >>> 16;
    const lo = a0 * 0x1b3, mid = a1 * 0x1b3 + (lo >>> 16);
    const n0 = ((mid & 0xffff) << 16) | (lo & 0xffff);
    const n1 = (Math.imul(h1, 0x1b3) + Math.imul(h0, 0x100) + (mid >>> 16)) >>> 0;
    h0 = n0 >>> 0; h1 = n1;
  }
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h0 >>> 0).toString(16).padStart(8, '0');
}

export function spikeCount() { return sets().length; }

// one base: a JSON string, so every host reads it the same way
export function spikeBase(i) {
  const { S, large } = sets()[i];
  const r = make(S);
  const p = problems(r.lays, r.model, r.stats, S.origin || [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror });
  const placed = turnModel(r.model, i & 3);
  const nbt = schematicNBT(placed);
  return JSON.stringify({
    i, large, style: S.style, seed: S.seed, size: [placed.W, placed.L, placed.H],
    blocks: placed.vox.reduce((n, v) => n + (v ? 1 : 0), 0), problems: p.length, autoLights: r.model.autoLights,
    nbtBytes: nbt.length, hash: fnv64(nbt),
  });
}
