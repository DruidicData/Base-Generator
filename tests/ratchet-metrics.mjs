// Quality figures for the ratchet (tests/ratchet.test.mjs, npm run ratchet): measured over a fixed set of
// random bases from the randomizer, built the way the app builds them. The set is seeded, so the figures only
// change when the code does. Each figure says which way is better.
import { floorLays, floorPlan } from '../docs/js/plans.js';
import { build, computeLight, fixDarkSpots, lightStats } from '../docs/js/build.js';
import { randomSettings } from '../docs/js/randomize.js';
import { dropUnplaced, problems } from '../docs/js/check.js';
import { OUT, FLOOR, WALL, DOOR, COURT, STYLES, roomsSizable } from '../docs/js/layout.js';
import { acrossOf, YARD_LEAST } from '../docs/js/yards.js';
import { readFileSync } from 'node:fs';
import { setProgress, standIn, blockKind, setOtherGroup } from '../docs/js/colour.js';
import { presets as themePresets } from '../docs/js/themes.js';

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

// the figures, in the order they are reported: better is 'lower' or 'higher'
export const FIGURES = {
  passed: { better: 'higher', what: 'random bases that pass every in-app check (the randomizer keeps these)' },
  slopeSeams: { better: 'lower', what: 'places where sloped edges do not line up' },
  ladders: { better: 'lower', what: 'floors joined only by a ladder' },
  autoLights: { better: 'lower', what: 'lights auto-lighting has to add (fewer: the planned lights cover more)' },
  uncovered: { better: 'lower', what: 'overhanging floor cells more than the spacing less one from a pillar or the floor below' },
  plainPillars: { better: 'lower', what: 'pillars left as plain cut columns, with no base or capital' },
  darkRoof: { better: 'lower', what: 'spots on roofs and terraces (the top of a full block, open to the sky, over the building) at light 7 or less, where mobs can spawn' },
  adaptMisses: { better: 'lower', what: 'theme blocks past a stage (Stone Age to EV) that Adapt to my tier finds no stand-in of the same kind for' },
  sizeMisses: { better: 'lower', what: 'blocks between the sizes set on rooms and the sizes they get, over 40 single-building ground floors with 2 rooms each given a size up to 4 blocks off' },
  growMisses: { better: 'lower', what: 'blocks between the sizes set on rooms and the sizes they get, over 20 single-building and 10 district ground floors with one room each given a size 20 to 60 blocks bigger, each way, than it was laid out at, so the plot has to grow' },
  closedYards: { better: 'lower', what: 'courtyards 7 or more blocks across with fewer than two ways in, over 60 ring and cross ground floors with something in their courtyards' },
  thinLights: { better: 'lower', what: 'lights auto-lighting has to add with the neon trim and wall bars as thin LittleTiles lines, over the first 12 bases' },
  tileBoxes: { better: 'lower', what: 'LittleTiles boxes per 100 blocks with a thin line, over the same 12 bases (fewer: smaller files, faster in game)' },
};

// Adapt to my tier over every theme at each stage from Stone Age to EV: the blocks past the stage that get
// no stand-in, or only one of another shape. Counted once per theme, stage and block.
function adaptMisses() {
  const root = new URL('../', import.meta.url);
  const cat = JSON.parse(readFileSync(new URL('docs/blocks.json', root), 'utf8'));
  const tierAt = cat.fields.indexOf('tier');
  const rows = cat.blocks.map(b => ({ id: b[0], meta: b[1], label: b[2], group: b[3], color: b[4], flags: b[5], light: b[6], tile: b[7] ?? -1, tier: b[tierAt] }));
  const byKey = new Map(rows.map(r => [`${r.id}:${r.meta}`, r]));
  const presets = themePresets({ rows });
  setOtherGroup(cat.groups.indexOf('Other'));
  let n = 0;
  try {
    for (let t = 0; t <= cat.tiers.indexOf('EV'); t++) {
      setProgress(t);
      for (const pal of Object.values(presets)) {
        const seen = new Set();
        for (const ref of Object.values(pal)) {
          const r = ref && byKey.get(`${ref.id}:${ref.meta | 0}`);
          if (!r || r.tier <= t || seen.has(`${r.id}:${r.meta}`)) continue;
          seen.add(`${r.id}:${r.meta}`);
          const to = standIn(r, rows);
          if (!to || blockKind(to) !== blockKind(r)) n++;
        }
      }
    }
  } finally { setProgress(-1); }
  return n;
}

// the app's way of building a base (docs/js/app.js compute): if two floors can only be joined by a ladder
// (or not at all), try other variations of the upper floor's plan, up to six times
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
  if (plan.noWell) model.warnings.push('The ground floor has no room large enough for an atrium.');
  computeLight(model);
  model.autoLights = fixDarkSpots(model, lay, palette.light);
  return { lays: plan.lays, model, stats: lightStats(model, lay) };
}

// overhanging cells (built on floor k, open ground on the floor below) with no pillar and no supported floor
// within the spacing less one
function uncoveredCells(lays, model, gap) {
  const { W, L } = model;
  const built = t => t === FLOOR || t === WALL || t === DOOR;
  let n = 0;
  if (model.tomb) return 0;                      // (a tomb's levels stand in earth, so none of them overhangs)
  for (let k = 1; k < lays.length; k++) {
    if (lays[k] === lays[k - 1]) continue;
    const walks = lays[k].spaces.filter(s => s.walkway).map(s => s.box);
    const T = lays[k].type, B = lays[k - 1].type, sp = model.pillarSpots.filter(p => p.k === k);
    for (let i = 0; i < W * L; i++) {
      if (!built(T[i]) || !(B[i] === OUT || B[i] === COURT)) continue;
      const x = i % W, z = (i / W) | 0;
      // (a walkway is a bridge carried by the walls at its ends, like the ones between pavilions: no pillars belong under it)
      if (walks.some(b => x >= b.x0 - 1 && z >= b.z0 - 1 && x <= b.x1 + 1 && z <= b.z1 + 1)) continue;
      let held = sp.some(p => Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) <= gap - 1);
      for (let dz = -(gap - 1); dz <= gap - 1 && !held; dz++) for (let dx = -(gap - 1); dx <= gap - 1 && !held; dx++) {
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < W && zz < L && built(B[xx + W * zz])) held = true;
      }
      if (!held) n++;
    }
  }
  return n;
}

// spots on the roofs and terraces where mobs can spawn: the top of a full block (not glass or a slope)
// with nothing above it, over a cell any floor builds on, above the ground floor, at light 7 or less. The
// model stops at its highest block; the light above that is in model.light too (LIGHT_HEADROOM), so the
// highest roofs count.
// A tomb's only roof is its building's on the surface: the open ground over its buried levels is not one.
export function darkRoof(lays, model) {
  if (model.tomb) lays = lays.slice(-1);
  const { W, L, H, vox, light, pal } = model, WL = W * L;
  const y0 = (model.storeys?.[0]?.y ?? (model.floorY | 0)) + 3;
  let n = 0;
  for (let c = 0; c < WL; c++) {
    if (!lays.some(l => l.type[c] !== OUT)) continue;
    let y = H - 1;
    while (y >= y0 && !vox[c + WL * y]) y--;
    if (y < y0 || c + WL * (y + 1) >= light.length) continue;
    const p = pal[vox[c + WL * y]];
    if (!p || (p.flags & 1) || p.shape != null) continue;
    if (/stairs/i.test(p.id) && !(p.meta & 4)) continue;     // (a stair block has no solid top unless it is upside down: nothing spawns on it)
    if (light[c + WL * (y + 1)] <= 7) n++;
  }
  return n;
}

// Room sizes: on single-building ground floors (no districts or castles yet), two rooms each get a size up to
// 4 blocks off what they were laid out at, each way; counts the blocks each is left off its size. Its own
// seeded set of bases, so it leaves the other figures' bases as they are.
export function sizeMisses(n = 40) {
  const rand = lcg(20261219);
  let miss = 0;
  for (let b = 0; b < n;) {
    const S = randomSettings(rand, ['White lab'], { floors: 1 });
    if (STYLES[S.style].district || STYLES[S.style].castle || !roomsSizable(S)) continue;
    b++;
    const rooms = floorLays(S).lays[0].spaces.filter(s => s.kind !== 'corridor' && s.area > 0 && s.box);
    S.roomOverrides = {}; S.roomNames = {};
    for (let k = 0; k < 2 && rooms.length; k++) {
      const s = rooms.splice(Math.floor(rand() * rooms.length), 1)[0];
      const off = () => Math.floor(rand() * 9) - 4;
      S.roomOverrides[s.name] = { size: { w: Math.max(4, s.box.x1 - s.box.x0 + 1 + off()), l: Math.max(4, s.box.z1 - s.box.z0 + 1 + off()) } };
    }
    for (const q of floorLays(S).lays[0].sizeShort || []) miss += (q.want.w ? Math.abs(q.w - q.want.w) : 0) + (q.want.l ? Math.abs(q.l - q.want.l) : 0);
  }
  return miss;
}

// Room sizes that force the plot to grow: on 20 single-building and 10 district ground floors, one room each
// is given a size 20 to 60 blocks bigger, each way, than it was laid out at, so the plot has to grow; counts
// the blocks the room is left off its size when the plot can't grow enough. Its own seeded set of bases, so
// it leaves the other figures' bases as they are.
export function growMisses() {
  const rand = lcg(20261220);
  let miss = 0;
  const one = S => {
    const rooms = floorLays(S).lays[0].spaces.filter(s => s.kind !== 'corridor' && s.area > 0 && s.box);
    if (!rooms.length) return;
    const s = rooms[Math.floor(rand() * rooms.length)];
    const w0 = s.box.x1 - s.box.x0 + 1, l0 = s.box.z1 - s.box.z0 + 1;
    const off = () => 20 + Math.floor(rand() * 41);
    S.roomOverrides = { [s.name]: { size: { w: Math.max(4, w0 + off()), l: Math.max(4, l0 + off()) } } };
    for (const q of floorLays(S).lays[0].sizeShort || []) miss += (q.want.w ? Math.abs(q.w - q.want.w) : 0) + (q.want.l ? Math.abs(q.l - q.want.l) : 0);
  };
  for (let b = 0; b < 20;) {
    const S = randomSettings(rand, ['White lab'], { floors: 1 });
    if (STYLES[S.style].district || STYLES[S.style].castle || !roomsSizable(S)) continue;
    b++;
    one(S);
  }
  for (let b = 0; b < 10;) {
    const S = randomSettings(rand, ['White lab'], { floors: 1 });
    if (!(STYLES[S.style].district && !STYLES[S.style].castle && roomsSizable(S))) continue;
    b++;
    one(S);
  }
  return miss;
}

// Courtyards you can use: on 60 ring and cross ground floors, the courtyards 7 or more blocks across that get fewer than two ways in.
// Its own seeded set of bases.
export function closedYards(n = 60) {
  const rand = lcg(20261225);
  let shut = 0;
  for (let b = 0; b < n; b++) {
    const g = floorLays({ ...randomSettings(rand, ['White lab'], { style: b % 2 ? 'ring' : 'cross', floors: 1 }), yards: 'garden' }).lays[0];
    for (const cells of g.courts) if (acrossOf(cells, g.W) >= YARD_LEAST && !((g.yards || []).find(y => y.cells === cells)?.doors.length > 1)) shut++;
  }
  return shut;
}

// a small seeded generator, so the set of bases is the same on every machine
function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
}

// bases: random settings as the randomizer picks them, and as many again with overhangs, so the pillar
// figures have plenty to measure
// the first bases again, with their lights as thin LittleTiles lines
function thinLights(plans) {
  let lights = 0, boxes = 0, blocks = 0;
  for (const S of plans) {
    const { model: m } = make({ ...S, fineDetail: 'tiles', trimStyle: 'thin', barStyle: 'thin' });
    lights += m.autoLights; blocks += m.details;
    m.pal.forEach((p, v) => { if (p && p.detail) boxes += p.detail.length * m.counts[v]; });
  }
  return { thinLights: lights, tileBoxes: Math.round(100 * boxes / Math.max(1, blocks)) };
}

export function measure({ bases = 60, overhangs = 30, seed = 20261210, each = null, tweak = null } = {}) {
  const rand = lcg(seed);
  const out = Object.fromEntries(Object.keys(FIGURES).map(k => [k, 0]));
  let built = 0;
  const plans = [];
  const sets = [...Array(bases).fill(null), ...Array(overhangs).fill('overhang')];
  for (const kind of sets) {
    const fixed = kind ? { floors: 2 + Math.floor(rand() * 2), overhang: 2 + Math.floor(rand() * 5), pillarSpacing: 4 + Math.floor(rand() * 9) } : {};
    const S = randomSettings(rand, ['White lab'], fixed);
    if (kind && (S.style === 'pavilion' || S.style === 'tower')) S.style = 'grid';   // styles whose floors overhang
    if (tweak) tweak(S);
    if (plans.length < 12) plans.push(S);
    let r;
    // (a factory part that finds no place is dropped, as Randomize does)
    try { r = make(S); if (dropUnplaced(S, r.model.warnings)) r = make(S); } catch (e) { throw new Error(`base ${built} (${S.style}, seed ${S.seed}) failed to build: ${e.message}`); }
    built++;
    const p = problems(r.lays, r.model, r.stats, S.origin || [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror });
    if (!p.length) out.passed++;
    out.slopeSeams += r.model.seams.length;
    out.ladders += r.model.ladders.length;
    out.autoLights += r.model.autoLights;
    out.uncovered += uncoveredCells(r.lays, r.model, S.pillarSpacing || 8);
    out.plainPillars += r.model.pillarSpots.filter(q => q.cut).length;
    out.darkRoof += darkRoof(r.lays, r.model);
    if (each) each(S, r, p);
  }
  out.adaptMisses = adaptMisses();
  out.sizeMisses = sizeMisses();
  out.growMisses = growMisses();
  out.closedYards = closedYards();
  Object.assign(out, thinLights(plans));
  return { bases: built, figures: out };
}
