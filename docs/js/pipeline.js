// The whole way from a plan's settings to a finished build, with nothing from the page: the planner page, the
// tests and the in-game mod all build through here, so they can't build different bases from one plan.
// Everything it needs comes in as arguments: the settings S and the block catalogue (catalogFrom).
//   const cat = catalogFrom(blocksJson);
//   const r = compute(S, cat);                 // { plan, model, pal, stats }
//   const g = randomBase(S, cat, Math.random); // what Randomize does: { S, result, tried, last }
// It keeps to plain JavaScript: no DOM, fetch, storage or other browser APIs.
import { floorLays, floorPlan, roomKey } from './plans.js';
import { withDetails, matching } from './themesets.js';
import { keepAxis } from './yardworks.js';
import { monumentName } from './monuments.js';
import { build, computeLight, fixDarkSpots, lightStats, ROLES } from './build.js';
import { STYLES, RANDOM_PLOT } from './layout.js';
import { evenRooms } from './oddrooms.js';
import { stairTowersOn } from './stairtowers.js';
import { DETAIL_BLOCKS, inksOf, inksFrom } from './detail.js';
import { yardTree, HALLS } from './yards.js';
import { setOtherGroup, setProgress, canMake } from './colour.js';
import { PLACED, dropUnplaced, problems, isSeamWarning } from './check.js';
import { randomSettings, LOCK_WITH } from './randomize.js';
import { campusOf } from './factoryparts.js';
import { presets, presetTier, adaptToTier, RANDOM_LATER, RANDOM_TOMBS, RANDOM_WORKS } from './themes.js';
import { MOD_BLOCKS } from './modblocks.js';

// ---------------------------------------------------------------- catalogue
export const blockKey = (id, meta) => `${id}|${meta | 0}`;
// the catalogue from blocks.json: its fields, plus rows (one object per block) and byKey (id|meta → row)
export function catalogFrom(d) {
  const cat = { ...d };
  cat.tiers = d.tiers || [];
  cat.rows = d.blocks.map(b => ({ id: b[0], meta: b[1], label: b[2], group: b[3], color: b[4], flags: b[5], light: b[6], tile: b[7] ?? -1,
    tier: b[8] ?? 0, via: (d.vias || [])[b[9]] || '', q: `${b[2]} ${b[0]} ${b[0]}:${b[1]}`.toLowerCase() }));
  cat.byKey = new Map();
  for (const r of cat.rows) cat.byKey.set(blockKey(r.id, r.meta), r);
  // the few blocks whose top looks unlike their side (grass, mycelium...) have a top texture of their own
  for (const [id, meta, t] of d.tops || []) { const r = cat.byKey.get(blockKey(id, meta)); if (r) r.top = t; }
  setOtherGroup(d.groups.indexOf('Other'));
  return cat;
}
// full block info for a {id, meta, glow} reference
export function blockInfo(cat, r) {
  if (!r) return null;
  const c = cat.byKey.get(blockKey(r.id, r.meta)) || cat.byKey.get(blockKey(r.id, 0));
  const base = c ? { ...c, meta: r.meta | 0 } : { id: r.id, meta: r.meta | 0, label: `${r.id}:${r.meta | 0}`, color: '8a8f94', flags: 2, light: 0, tile: -1, tier: 0, via: '' };
  if (c && c.meta !== (r.meta | 0)) base.label = `${c.label} (meta ${r.meta | 0})`;
  base.glow = !!r.glow;
  if (r.glow) base.label = `Glowing ${base.label}`;
  return base;
}
export const B = (id, meta = 0, glow = false) => ({ id, meta, glow });
// the tier index of the plan's progress setting, or -1 for no progress (every block can be made)
export const progressIndex = (S, cat) => S.progress ? cat.tiers.indexOf(S.progress) : -1;

// ---------------------------------------------------------------- room accents
export const NEON_FOR = { 0: 3, 1: 1, 2: 13, 3: 7, 4: 2, 5: 4, 6: 14, 7: 8, 8: 3, 9: 6, 10: 12, 11: 7, 12: 1, 13: 5, 14: 0, 15: 10 };
export const DYED = new Set(['etfuturum:concrete', 'etfuturum:concrete_powder', 'minecraft:stained_hardened_clay', 'minecraft:wool']);
export const ACCENT_SEQ = [11, 14, 5, 1, 10, 2, 4, 13, 3, 6, 12, 0, 8, 7, 15];
// the magical accents rooms take turns through, each with the wall bar block that glows in its colour
export const MAGIC = [
  { accent: B('etfuturum:amethyst_block', 0), bar: B('etfuturum:amethyst_block', 0) },
  { accent: B('etfuturum:copper_block', 4), bar: B('etfuturum:copper_block', 0) },
  { accent: B('chisel:nether_brassBlock', 1), bar: B('chisel:nether_brassBlock', 4) },
  { accent: B('chisel:prismarineBlock', 7), bar: B('chisel:prismarineBlock', 7) },
];
const same = (a, b) => !!a && !!b && a.id === b.id && (a.meta | 0) === (b.meta | 0);
export const CROSS_ACCENT = { 'North Hall': 11, 'South Hall': 14, 'West Wing': 5, 'East Wing': 1, 'North-West Lab': 10, 'North-East Lab': 2, 'South-East Lab': 4, 'South-West Lab': 13 };

// room names and colours are keyed by name (plans.js)
export { roomKey };

// per-room accents of floor f's plan, by space id: { accent, bar, floor } block references (or null)
export function roomAccents(S, cat, lay, f = 0) {
  const info = r => blockInfo(cat, r);
  const out = [];
  const hub = lay.spaces.find(s => s.kind === 'hub' && s.area > 0);
  let seq = (S.accentShift || 0) + 4 * f;                 // each floor starts further along the colour list
  let mseq = (S.accentShift || 0) + f;                    // the same for the four magical accents
  const style = f ? floorPlan(S, f).style : S.style;
  for (const s of lay.spaces) {
    if (s.kind === 'corridor') continue;
    let acc = null, bar = null;
    if (S.perRoom && s.kind !== 'hub') {
      const m = style === 'cross' && !f && !S.accentShift && CROSS_ACCENT[s.origName] != null ? CROSS_ACCENT[s.origName] : ACCENT_SEQ[seq++ % ACCENT_SEQ.length];
      // rooms take other colours of the theme's accent block where it comes in the 16 dye colours
      const pacc = S.palette.accent;
      acc = pacc && DYED.has(pacc.id) ? B(pacc.id, m) : null;
      const pbar = S.palette.bar;
      bar = pbar && pbar.id === 'chisel:neonite' ? B('chisel:neonite', NEON_FOR[m], pbar.glow) : null;
      // a magical accent (amethyst, copper, brass, prismarine): rooms take turns through the four, and a
      // wall bar of one of them glows in the room's own
      // (only those the player can make, with a progress set)
      const magic = MAGIC.filter(c => same(c.accent, pacc) || (canMake(info(c.accent)) && canMake(info(c.bar))));
      const k = magic.findIndex(c => same(c.accent, pacc));
      if (k >= 0) {
        const c = magic[(k + mseq++) % magic.length];
        acc = c.accent;
        if (MAGIC.some(d => same(d.bar, pbar) && !!pbar.glow)) bar = { ...c.bar, glow: true };
      }
      // a room colour past the player's progress: the theme's own block instead
      if (acc && !canMake(info(acc))) acc = null;
      if (bar && !canMake(info(bar))) bar = null;
    }
    const ov = S.roomOverrides[roomKey(f, s.name)] || {};
    out[s.id] = { accent: ov.accent || acc, bar: ov.bar || bar, floor: ov.floor || null, ...(ov.piece && { piece: ov.piece }) };
  }
  // corridors share the core's accent, or have a pair of colours of their own (HALLS)
  const own = S.roomOverrides[HALLS], base = hub ? out[hub.id] : null;
  const halls = own && (own.accent || own.bar) ? { floor: null, ...base, accent: own.accent || base?.accent || S.palette.accent, bar: own.bar || base?.bar || S.palette.bar } : base;
  for (const s of lay.spaces) if (s.kind === 'corridor') out[s.id] = halls;
  return out;
}

// ---------------------------------------------------------------- floors, gradients, palette
// plans, names and accents for every floor. bump[f] picks another variation of floor f's plan.
export function makeFloors(S, cat, bump) {
  S = withDetails(S);
  const { lays, noWell, atriumCut } = floorLays(S, bump);
  const accs = [], accInfo = [];
  lays.forEach((l, k) => {
    if (k && l === lays[k - 1]) { accs.push(accs[k - 1]); accInfo.push(accInfo[k - 1]); return; }
    for (const s of l.spaces) { s.origName = s.origName || s.name; const n = S.roomNames[roomKey(k, s.origName)]; if (n) s.name = n; }
    const acc = roomAccents(S, cat, l, k);
    accs.push(acc);
    accInfo.push(acc.map(a => a ? { accent: blockInfo(cat, a.accent), bar: blockInfo(cat, a.bar), ...(a.floor && { floor: a.floor }), ...(a.piece && { piece: a.piece }) } : null));
  });
  return { lays, accs, accInfo, noWell, atriumCut };
}

// the plan's gradients with full block info for each step
export function buildGradients(S, cat) {
  const out = {};
  for (const [k, g] of Object.entries(S.gradients || {})) if (g && g.steps && g.steps.length) out[k] = { dir: g.dir, blend: g.blend, steps: g.steps.map(r => blockInfo(cat, r)) };
  return out;
}

// full block info for every part of the build
// a block of a piece of your own (ownpieces.js), 'id|meta' or 'id|meta|dye': LittleTiles multiplies its texture by the dye
export function ownInk(cat, q) {
  const [id, meta, dye] = q.split('|'), i = blockInfo(cat, { id, meta: +meta });
  return dye == null ? i : { ...i, tile: -1, dye: +dye, color: [16, 8, 0].map((s, n) => Math.round(parseInt((i.color || 'ffffff').substr(2 * n, 2), 16) * (dye >> s & 255) / 255).toString(16).padStart(2, '0')).join('') };
}
export function paletteInfo(S, cat) {
  const pal = {};
  for (const r of ROLES) pal[r.key] = blockInfo(cat, S.palette[r.key]);
  pal.gold = blockInfo(cat, { id: 'minecraft:gold_block', meta: 0 });
  pal.fillDirt = blockInfo(cat, { id: 'minecraft:dirt', meta: 0 }); pal.fillGrass = blockInfo(cat, { id: 'minecraft:grass', meta: 0 });
  for (const [k, r] of Object.entries(yardTree(S.preset))) pal[k] = blockInfo(cat, r);   // the trees of a courtyard garden
  // (the game tints a grey texture for leaves: the views show them in moss instead, and not see-through)
  const moss = cat.byKey.get(blockKey('chisel:moss', 0));
  if (pal.yardLeaf && moss) pal.yardLeaf = { ...pal.yardLeaf, tile: moss.tile, dense: true };
  pal.detail = Object.fromEntries(Object.entries(DETAIL_BLOCKS).map(([k, r]) => [k, r.dye == null && !r.bare && cat.byKey.has(blockKey(r.id, r.meta)) ? blockInfo(cat, r) : r]));   // the blocks fine detail uses beside the plan's
  if (inksOf(S.preset)) for (const k of Object.keys(pal.detail)) pal.detail[k] = pal.detail[inksFrom(inksOf(S.preset), k)] || pal.detail[k];
  for (const p of S.ownPieces || []) for (const q of p.inks) pal.detail['@' + q] ||= ownInk(cat, q);     // (and those of your own pieces)
  pal.mods = {}; for (const id of MOD_BLOCKS) { const r = cat.byKey.get(blockKey(id, 0)); if (r) pal.mods[id] = r; }     // (blocks of small mods: modblocks.js)
  // the full block the stairs are made of, for the ones with lit edges: the one with the same texture
  const st = pal.stairs;
  if (st && st.tile >= 0 && /stairs/i.test(st.id)) {
    const same = cat.rows.filter(r => r.tile === st.tile && !(r.flags & 21) && !/slab|monster_egg/i.test(r.id));
    pal.detail.step = same.find(r => r.id.split(':')[0] === st.id.split(':')[0]) || same[0] || null;
  }
  return pal;
}

// ---------------------------------------------------------------- the build
// build the base for settings S: { plan, model, pal, stats }. light = false leaves the lighting out (stats null),
// for Randomize to check everything else first; lightUp adds it.
export function compute(S, cat, light = true) {
  S = campusOf(keepAxis(withDetails(S)));
  setProgress(progressIndex(S, cat));                     // which blocks the player can make, for the room accents
  const pal = paletteInfo(S, cat);
  // plans for every floor; if two floors can only be joined by a ladder (or not at all), try other variations of the
  // upper floor's plan (and the floors above it, which sit inside it) to make room for stairs
  const tries = S => {
    const bump = new Array(S.floors).fill(0);
    let best = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      const plan = makeFloors(S, cat, bump);
      const model = build(plan.lays, { ...S, gradients: buildGradients(S, cat) }, pal, plan.accInfo);
      // a pair of floors not joined at all is worse than one joined by a ladder
      const score = model.ladders.filter(k => k >= 0).length + 10 * model.unjoined.length;
      if (!best || score < best.score) best = { plan, model, score };
      if (!score) break;
      const k = model.unjoined.length ? model.unjoined[0] : model.ladders.find(k => k >= 0);
      let f = k + 1;
      while (f > 0 && !floorPlan(S, f).own) f--;                    // the nearest floor with its own plan
      if (f === 0) break;                                             // floors repeating the ground plan: nothing to vary
      bump[f] += 1;
    }
    return best;
  };
  let best = tries(S);
  // (a walkway's door can take the only place for the stairs of a small house: then the stairs come first: fewer catwalks, or none)
  if (best.score && best.plan.lays.walkways) { const plain = tries({ ...S, walkways: 'off' }), one = S.walkways === 'few' && plain.score < best.score ? tries({ ...S, walkways: 'one' }) : null; if (one && one.score <= plain.score) best = one; else if (plain.score < best.score) { best = plain; best.model.warnings.push('The catwalks were left out: one of their doors would stand where the stairs need to go.'); } }
  const model = best.model, lay = best.plan.lays[0];
  if (S.oddRooms && !STYLES[S.style]?.tomb) {
    const even = [...new Set(best.plan.lays)].reduce((n, l) => n + evenRooms(l).length, 0);
    if (even) model.warnings.push(`${even} room${even > 1 ? 's are' : ' is'} still an even number of blocks across: no wall next to ${even > 1 ? 'them' : 'it'} could move. Try another seed, or a slightly different footprint.`);
  }
  if (best.plan.atriumCut) model.warnings.push('With massing, the atrium stops one floor below where only the core rises on, so the stairs up have floor to stand on.');
  if (best.plan.noWell) model.warnings.push('The ground floor has no room large enough for an atrium. Make the core or largest room bigger.');
  else if ((S.atrium | 0) > 1 && S.floors > 1 && !STYLES[S.style]?.castle && !STYLES[S.style]?.tomb && !STYLES[S.style]?.factory && !floorPlan(S, 1).own) model.warnings.push('The atrium needs floor 2 to have its own plan.');
  if (stairTowersOn(S) && !best.plan.lays.stairTowers) model.warnings.push('No stair tower fits: a tower needs a straight stretch of outer wall 9 long, clear of doorways, that the floor above keeps. The stairs are inside the building instead.');
  if (stairTowersOn(S) && (S.overhang | 0) > 0) model.warnings.push('With stair towers, the floors don\'t overhang: the towers stand where an overhang would reach.');
  if (lay.castleFell) model.warnings.push(lay.castleFell === 'concentric'
    ? 'The plot is too small for a concentric castle (two rings of walls need about 96 × 96, more with a moat or barbican), so it has a keep and bailey.'
    : 'The plot is too short for two wards (they need 84 or more along one side and 48 across), so it has a keep and bailey.');
  if (lay.factory?.fewer && S.floors > 1 && ['both', 'round'].includes(S.galleries)) model.warnings.push('The hall is too narrow for galleries on both sides, so there is one: make the plot wider, or the machine pads smaller.');
  const r = { plan: best.plan, model, pal, stats: null };
  return light ? lightUp(S, r) : r;
}

// the lighting simulation, auto-lighting and light statistics for a computed build
export function lightUp(S, r) {
  const { model, pal } = r, lay = r.plan.lays[0];
  computeLight(model);
  model.autoLights = !S.noLights && S.autoLight && pal.light && (pal.light.light || pal.light.glow) ? fixDarkSpots(model, lay, { ...pal.light, light: pal.light.glow ? 15 : pal.light.light }) : 0;
  r.stats = lightStats(model, lay);
  return r;
}

// ---------------------------------------------------------------- Randomize
const clone = v => JSON.parse(JSON.stringify(v));
// the locked settings and the ones locked with them, with their current values
export function lockedValues(st) {
  const fixed = {};
  for (const k of st.locks || []) for (const key of [k, ...(LOCK_WITH[k] || [])]) fixed[key] = clone(st[key] ?? null);
  return fixed;
}

// a monument that doesn't stand where it was asked for: the base is usable, so Randomize looks for a better one only
// this many times
const MONUMENT_TRIES = 4;
// the layouts with a core that a grand hall mostly fits in: with one asked for and the layout not locked, Randomize picks from these
const HALL_STYLES = ['cross', 'pavilion', 'ring', 'grid', 'spine'];
const isMonumentNote = w => /^(A grand hall does not fit|There is no room for a monument)/.test(w);

// Randomize: random settings, keeping the locked ones, tried until a candidate passes check.js (up to 15 tries), so
// every random base is usable. `before` is the current settings, rand a function giving numbers in [0, 1). Returns
// { S, result, tried, last }: the new settings and their build (both null when no try passed), the number of tries,
// and the last try's problems.
export function randomBase(before, cat, rand) {
  // with a progress set, the themes the player can make every block of (or, if none, any theme, adapted)
  const all = Object.keys(presets(cat)).filter(n => !RANDOM_LATER.includes(n)), p = progressIndex(before, cat);
  setProgress(p);
  const fit = p < 0 ? all : all.filter(n => presetTier(cat, n) <= p);
  const names = fit.length ? fit : all, [later, works] = [RANDOM_TOMBS, RANDOM_WORKS].map(l => l.filter(n => presets(cat)[n] && (p < 0 || presetTier(cat, n) <= p)));
  let tried = 0, found = null, last = [], S = null, near = null;
  const lock = before.locks || [], hall = before.fineDetail === 'tiles' && before.monumentAt === 'hall' && !lock.includes('style') && (!matching(before) || lock.includes('monument')) && monumentName(before);
  for (; tried < 15 && !found; tried++) {
    const fixed = lockedValues(before); if (hall) fixed.style = HALL_STYLES[Math.floor(rand() * HALL_STYLES.length)];
    S = { ...clone(before), ...randomSettings(rand, names, fixed, { symmetric: before.symmetric, mirror: before.mirror, later, works, details: matching(before) }) };
    // a new theme starts without gradients (they were made from the old theme's blocks)
    if (!(before.locks || []).includes('preset')) {
      S.palette = { ...presets(cat)[S.preset] }; S.gradients = {}; S.paletteFrom = null;
      if (p >= 0 && presetTier(cat, S.preset) > p) { adaptToTier(S, cat); S.paletteFrom = `${S.preset} for ${S.progress}`; S.preset = null; }
    }
    try {
      // every check but the dark spots first, then the lighting only for a candidate that passes them,
      // so a candidate that fails anyway costs no lighting
      let r = compute(S, cat, false);
      if (dropUnplaced(S, r.model.warnings, lock)) r = compute(S, cat, false);
      const check = () => {
        last = problems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights });
        // room sizes kept from before may grow the plot: never past the size Randomize always kept to
        if (r.plan.lays.some(l => l.plot && Math.max(...l.plot) > RANDOM_PLOT)) last.push(`The room sizes set grow the plot past ${RANDOM_PLOT} blocks, the largest Randomize makes.`);
        last = last.filter(w => !PLACED.some(([k, , said]) => lock.includes(k) && said.test(w)));   // (one that is locked is asked for all the same)
        // slope seams (sloped edges that don't line up) count as a problem unless "Allow slope seams" is on
        if (before.allowSeams) last = last.filter(w => !isSeamWarning(w));
      };
      const usable = () => last.every(isMonumentNote);
      check();
      // (one whose only fault is where its monument stands is kept, in case no better one comes)
      if (!last.length || !near && usable()) { lightUp(S, r); check(); if (last.length && usable()) near = { S, r }; }
      if (!last.length) found = r;
    } catch (e) { last = [String(e.message || e)]; }
    if (!found && near && tried + 1 >= MONUMENT_TRIES) { S = near.S; found = near.r; }
  }
  return { S: found ? S : null, result: found, tried, last };
}
