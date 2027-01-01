// The plan of every floor for a set of settings: the ground floor, then each floor above with its own
// plan (or a repeat of the one below), an atrium well, overhangs and floating bridges. Shared by the
// app and the tests, so both build bases the same way.
import { openYards } from './yards.js';
import { ROUND, withMonument, monumentName, monumentSize } from './monuments.js';
import { closeSlots, generate, generateUpper, usable, padLay, offsetLay, oddSize, symAxes, MAX_PLOT, crossHall, atriumVoid, castleFloor, STYLES, OUT, WALL, GROUND, pyramidPlanOf, pyramidFront, pyramidStairSides, pyramidTriple, TRIPLE_LAND, pyramidFaced, pyramidSteep, pyramidTopOf, pyramidTempleRoom, frontStairProfile, tombGeom } from './layout.js';
export { frontStairProfile };
import { massRise, massMask, coreOnlyFrom } from './massing.js';
import { withoutTunnels } from './streets.js';
import { addStairTowers, stairTowersOn } from './stairtowers.js';
import { pierDepth } from './halls.js';
import { featureOf, ringsOf } from './hallworks.js';
import { gigaStrip, keepAxis, movedSiding, sidingStrip, surroundRing, yardStrip } from './yardworks.js';
import { addWalkways, piersOn } from './factoryparts.js';

// room names and colours are keyed by name; on floors with their own plan the key carries the floor
export const roomKey = (f, name) => f ? `F${f + 1}|${name}` : name;

// the rooms of floor f given a size (Rooms list): { name as laid out: { w, l } }, or null for none. A size is
// kept under the room's name as shown (roomOverrides), so a renamed room's size is found by its first name.
export function roomSizes(S, f = 0, field = 'size') {
  const pre = f ? `F${f + 1}|` : '', mine = k => f ? k.startsWith(pre) : !/^F\d+\|/.test(k);
  let out = null;
  for (const [k, ov] of Object.entries(S.roomOverrides || {})) {
    const z = ov && ov[field];
    if (!z || !mine(k) || !((z.w | 0) > 0 || (z.l | 0) > 0)) continue;
    const shown = k.slice(pre.length);
    const renamed = Object.entries(S.roomNames || {}).find(([o, n]) => mine(o) && n === shown);
    (out = out || {})[renamed ? renamed[0].slice(pre.length) : shown] = { w: z.w | 0, l: z.l | 0 };
  }
  return out;
}

// a district's buildings given a size (Rooms list), by the name of the building's front room as laid out:
// { name: { w, l } }, or null. Districts' floors repeat the ground floor, so only it has them.
export const buildingSizes = S => STYLES[S.style]?.district && !STYLES[S.style]?.castle ? roomSizes(S, 0, 'bsize') : null;

// floor k (1 = the floor above the ground) has its own plan unless set to repeat the one below.
// roomShape: that floor's room shape; left out, it follows the ground floor's
export function floorPlan(S, k) {
  // (a necropolis's floors above the ground are its pyramid's)
  if (STYLES[S.style]?.necropolis) S = { ...S, style: 'pyramid' };
  const fp = (S.floorPlans || [])[k - 1];
  // pavilions and districts: upper floors use the same blocks by default, so each building rises as a tower
  const pav = S.style === 'pavilion' || !!(STYLES[S.style] && STYLES[S.style].district);
  // a district's buildings always rise as they stand: each floor repeats the one below, so the rooms upstairs
  // stay in their own building and every building's stairs lead to all of them
  if (STYLES[S.style] && (STYLES[S.style].district || STYLES[S.style].repeat)) return { own: false, style: S.style, rooms: S.rooms, seed: S.seed | 0, roomShape: S.roomShape || 'rect' };
  // (a factory is a whole building, not one floor of another)
  return { own: true, style: S.style === 'cross' ? 'grid' : S.style, rooms: pav ? S.rooms : Math.max(3, S.rooms - 2 * k), seed: pav ? S.seed | 0 : (S.seed | 0) + 1000 * k, ...(fp || {}), ...(STYLES[fp?.style]?.factory && { style: 'grid' }), roomShape: (fp && fp.roomShape) || S.roomShape || 'rect' };
}

// the floor a wizard tower's hanging turret starts on: the second floor from the top or the top floor,
// picked by the seed (never the ground floor, so with two floors it is always the top one)
export const hangFrom = S => Math.max(1, (S.floors | 0) - 1 - (((S.seed | 0) >> 1) & 1));

// bump[k] picks another variation of floor k's plan. Returns {lays, noWell}; a floor that repeats the
// one below shares its plan object.
export function floorLays(S, bump = []) {
  S = keepAxis(S);
  if (S.monumentAt === 'hall' && monumentName(S)) {
    // (a hall that would take up a whole floor above, cut its rooms off or leave any too small to use, is left out)
    const r = layFloors(S, bump), bad = r.lays.some((l, k) => l.unreachable?.length || k && !l.spaces.some(s => s.area > 0 && s.kind !== 'corridor') || l.spaces.some(s => s.area > 0 && s.kind !== 'corridor' && !usable(l, s)));
    if (!bad && !r.lays.noHall) return r;
    const out = layFloors({ ...S, monumentAt: null }, bump); out.lays.noHall = true;
    return out;
  }
  return layFloors(S, bump);
}
function layFloors(S, bump) {
  if (S.floors > 1 && S.monumentAt === 'hall' && monumentName(S)) S = { ...S, atrium: S.floors, hallWell: true };       // (a hall is open to the roof)
  if (S.monumentAt === 'hall' && monumentName(S) && !STYLES[S.style]?.tomb && !STYLES[S.style]?.pyramid && !STYLES[S.style]?.castle) {
    // (and its core wide enough, unless it has a size of its own)
    const own = (S.roomOverrides || {}).Core || {}, w = monumentSize(S) + (S.floors > 1 ? 8 : 4);
    // (in a cross, and between pavilions, the plot grows and everything else keeps its size: only the core is wider)
    const hallCore = !own.size && S.style === 'pavilion' ? { hs: w } : S.style === 'cross' && !own.size && crossHall(S.width | 0, S.length | 0, w), more = hallCore ? hallCore.hs - hallCore.cs || 0 : 0;
    if (hallCore && (more ? Math.max(S.width, S.length) + more : 2 * w + Math.max(S.width, S.length)) <= MAX_PLOT) S = { ...S, width: S.width + more, length: S.length + more, hallCore };
    else if (!own.size && Object.values(S.roomNames || {}).every(n => n !== 'Core') && !(S.roomNames || {}).Core) S = { ...S, roomOverrides: { ...S.roomOverrides, Core: { ...own, size: { w, l: w } } } };
  }
  if (STYLES[S.style]?.tomb) return { lays: tombLays(S), noWell: false, rise: null, atriumCut: false };
  if (STYLES[S.style]?.factory) {
    const lays = Array.from({ length: Math.max(1, S.floors | 0) }, (_, k) => ({ ...generate({ ...S, factoryFloor: k }), floor: k }));
    return { lays: finish(S, withStrip(S, addStairTowers(S, lays)), true).lays, noWell: false, rise: null, atriumCut: false };
  }
  if (STYLES[S.style]?.pyramid) {
    const { lays, well } = STYLES[S.style].necropolis ? necropolisLays(S, bump) : pyramidLays(S, bump);
    return { lays: closeSlots(withMonument(S, detailMargin(S, { lays, rise: null }).lays, null).lays), noWell: well === false, rise: null, atriumCut: false };
  }
  // overhangs need room around the ground floor: it moves in from the edges of a larger grid
  // (not with stair towers, which stand where an overhang would reach)
  const pad = S.floors > 1 && !STYLES[S.style]?.castle && !stairTowersOn(S) ? Math.max(0, Math.min(6, S.overhang | 0)) : 0;
  // room sizes: an upper floor stands on the floor below, so where one of its sized rooms comes out short,
  // the ground floor is stretched along a line under it and the floors laid out again (a few times, while
  // that brings the sizes nearer)
  let r = stack(S, bump, pad, null);
  for (let it = 0; it < 3 && S.floors > 1 && !STYLES[S.style]?.castle && !STYLES[S.style]?.district; it++) {
    const add = upperLines(r.lays, pad);
    if (!add.length) break;
    const lines = [...(r.lines || []), ...add], next = stack(S, bump, pad, lines);
    if (sizeMiss(S, next.lays) >= sizeMiss(S, r.lays)) break;
    r = next; r.lines = lines;
  }
  const { lays, well, rise, atriumCut } = r;
  // projecting stair towers (off unless set): the grid grows round the plan to make room for them
  const st = finish(S, withStrip(S, addStairTowers(S, lays, rise)));
  openYards(st.lays, S);                           // (last, as the floors above are laid out on the walls as they were)
  return { lays: st.lays, noWell: well === false, rise: st.rise, atriumCut };
}

// The margin round the plans, with a yard of storage tanks on one side (inside a perimeter wall, where there is one)
const withStrip = (S, r0, r = sidingStrip(S, r0)) => S.perimeterWall ? detailMargin(S, yardStrip(S, r)) : yardStrip(S, detailMargin(S, r));
// a monument, catwalks between the upper floors, and the ground of what runs round it all
function finish(S, r, works = false) {
  const m = withMonument(S, r.lays, r.rise);
  closeSlots(m.lays);
  return surroundRing(S, gigaStrip(S, { lays: works ? m.lays : addWalkways(S, m.lays, floorToFloor(S)), rise: m.rise }));
}

// A tomb (tomb phase 3): its levels below ground, deepest first (floor 1), and the building on the surface as
// the top floor, each laid out on the whole plot (layout.js genTomb). Returns the lays; lays.tomb: the geometry.
function tombLays(S) {
  const top = generate({ ...S, tombLevel: 0 });
  const geo = tombGeom(S, top.W, top.L), lays = [];
  if (geo.ok) for (let j = geo.D; j >= 1; j--) lays.push({ ...generate({ ...S, tombLevel: j }), floor: geo.D - j });
  lays.push({ ...top, floor: lays.length });
  lays.tomb = geo;
  return lays;
}

// floor to floor, in layers: a lower floor's clear height, its ceiling and any service floor (as build.js lays them)
export const floorToFloor = S => Math.max(3, S.storeyH | 0 || 6) + 1
  + (S.service && (S.floors | 0) > 1 && !STYLES[S.style]?.castle && !STYLES[S.style]?.pyramid ? Math.max(2, Math.min(6, S.serviceH | 0 || 2)) + 1 : 0);
// how far each floor of a pyramid stands in from the one below: a true pyramid's floor to floor (so its 45° faces
// pass just outside every floor's wall top), a Nubian or tomb-world pyramid's half that (its faces rise two blocks for each one in),
// a step pyramid's terrace depth. A triple stair needs terraces deep enough for each flight to end on one, with a
// walk 2 wide in front of the next.
export const pyramidInset = S => {
  const plan = pyramidPlanOf(S), rise = floorToFloor(S);
  if (plan === 'true') return rise;
  if (pyramidSteep(plan)) return Math.max(3, Math.ceil(rise / 2));
  return Math.max(3, Math.min(12, S.terraceDepth | 0 || 6), pyramidTriple(S, plan) ? rise + 2 : 0);
};

// A pyramid (pyramid phase 1): the ground floor fills its whole footprint, and each floor above is the square of
// the floor below moved in on every side by the inset, with a plan of its own laid out on it (the pyramid
// chambers, or the Floor plan's room style), and a doorway out onto the floor below's roof (a step pyramid's
// terrace, a true pyramid's space under the faces) in the middle of each side. The floors stop before one would
// be too small for a flight of stairs up to it (8 more across than floor to floor). An atrium's well rises through the floors whose square still holds it with a gallery round
// it. Returns { lays, well }; lays.pyramid: { plan, inset }.
function pyramidLays(S, bump) {
  const all = g => !g.type.some((t, i) => t === OUT && i % g.W > 0 && i % g.W < g.W - 1 && i >= g.W && i < g.W * (g.L - 1));
  let g = generate({ ...S });
  if (!all(g)) g = generate({ ...S }, new Uint8Array(g.W * g.L).fill(1));   // rooms grow out to fill the square
  // a notch left at the edge is filled with wall: the faces rise from the whole square
  for (let i = 0; i < g.W * g.L; i++) if (g.type[i] === OUT) { g.type[i] = WALL; g.sid[i] = -1; }
  g.floor = 0;
  const lays = [g], plan = pyramidPlanOf(S), inset = pyramidInset(S), least = floorToFloor(S) + 8;
  let well = (S.floors | 0) > 1 && (S.atrium | 0) > 1 ? atriumVoid(g) || false : null, atrium = S.atrium | 0;
  for (let k = 1; k < (S.floors | 0); k++) {
    const n = k * inset, w = g.W - 2 * n, l = g.L - 2 * n;
    if (Math.min(w, l) < least) break;
    const fp = floorPlan(S, k);
    // the well stops below a floor whose square does not reach 9 past it all round: the floor above stands on the
    // floor round the well, and its stairs come up there
    const b = well && well.box, n2 = k + 1 < (S.floors | 0) && Math.min(w, l) - 2 * inset >= least ? n + inset : n;
    if (b && (b.x0 - n2 < 9 || g.W - 1 - n2 - b.x1 < 9 || b.z0 - n2 < 9 || g.L - 1 - n2 - b.z1 < 9)) atrium = Math.min(atrium, k);
    const rooms = Math.max(1, Math.round((S.rooms | 0) * w * l / (g.W * g.L)));
    const at = pr => generateUpper({ ...S, ...pr, rooms, roomShape: fp.roomShape, seed: fp.seed + 104729 * (bump[k] || 0), entrances: pr.entrances || ['N', 'S', 'E', 'W'] },
      lays[k - 1], 12, { inset: n, atrium: well && k < atrium ? well.void : null });
    let up = at({});
    // a room style that leaves a floor without rooms, or with fewer than two doorways out onto the roof below,
    // gives way to the chambers
    // (and, for the stairs up the outside, without one on each of their sides)
    const need = pyramidStairSides(S, plan);
    // a temple's top floor is the temple room: one room, its doorway on the south side where the stair comes up
    const last = k + 1 >= (S.floors | 0) || Math.min(w, l) - 2 * inset < least;
    // (so is a ziggurat's, its shrine, and any pyramid's whose Top is a temple room)
    if (pyramidTempleRoom(S, plan) && last) up = at({ pyramidRooms: 'chambers', templeRoom: plan === 'ziggurat' ? 'shrine' : true, entrances: need.length ? need : S.symmetric ? ['S', 'N', 'E', 'W'] : (symAxes(S, g.W, g.L) || []).includes('z') ? ['S', 'N'] : ['S'] });
    else if (!up.spaces.some(s => s.area > 0 && s.kind !== 'corridor') || up.entrances.length < 2 || need.some(s => !up.entrances.some(e => e.side === s))) up = at({ pyramidRooms: 'chambers' });
    // its doorways out onto the roof below are not the building's entrances: the builder keeps them open
    up.sideDoors = up.entrances; up.entrances = [];
    for (let z = n; z < g.L - n; z++) for (let x = n; x < g.W - n; x++) { const i = x + z * g.W; if (up.type[i] === OUT) { up.type[i] = WALL; up.sid[i] = -1; } }
    up.floor = k;
    lays.push(up);
  }
  lays.pyramid = { plan, inset, top: lays.length > 1 ? pyramidTopOf(S, plan) : pyramidFaced(plan) ? 'capstone' : 'flat', box: { x0: 0, z0: 0, x1: g.W - 1, z1: g.L - 1 } };
  // pyramid phase 2: a step pyramid's stair up the front reaches out past the ground floor (frontStairReach),
  // and an entrance passage stands 3 out from it: the plot grows all round to fit them
  const stair = pyramidFront(S, plan) && lays.length > 1;
  // (a Nubian pyramid's chapel stands 7 out from it, a tomb-world pyramid's portal 4 and its corner fins 3)
  const pad = stair ? frontStairReach(lays.length, inset, floorToFloor(S), pyramidTriple(S, plan) ? TRIPLE_LAND : 0) + 1 : plan === 'nubian' ? 8 : plan === 'tombworld' ? 6 : S.pyramidEntrance ? 4 : 0;
  if (pad) {
    const out = lays.map(l => ({ ...padLay(l, pad), floor: l.floor }));
    out.pyramid = { ...lays.pyramid, pad, box: { x0: pad, z0: pad, x1: g.W - 1 + pad, z1: g.L - 1 + pad } };
    if (well) well = { ...well, void: well.void && padMask(well.void, g.W, g.L, pad), box: well.box && { x0: well.box.x0 + pad, z0: well.box.z0 + pad, x1: well.box.x1 + pad, z1: well.box.z1 + pad } };
    return { lays: out, well };
  }
  return { lays, well };
}
// A necropolis (pyramid phase 5): the main pyramid (pyramidLays, its plot half the necropolis's shorter side, with
// the Pyramid settings) set into a district plan of the whole plot (layout.js genNecropolis), on the middle line
// from west to east and further north than south, leaving the larger part of the plot for the temples and the
// causeway. Its ground floor's rooms join the district's on the ground floor; the floors above are the pyramid's
// only. lays.pyramid.box: the pyramid's ground floor square.
function necropolisLays(S, bump) {
  let W = Math.max(48, Math.min(MAX_PLOT, S.width | 0)), L = Math.max(48, Math.min(MAX_PLOT, S.length | 0));
  if (S.oddRooms) { W = oddSize(W); L = oddSize(L); }
  const ring = S.enclosure === 'double' ? 6 : S.enclosure === 'single' ? 3 : 1;
  let P = Math.round(Math.min(W, L) * 0.5), core = null;
  for (let t = 0; t < 4; t++) {
    const pw = (W - P) % 2 ? P + 1 : P, pl = (L - P) % 2 ? P + 1 : P;
    // (mirrored on one axis, side to side, as the necropolis round it)
    core = pyramidLays({ ...S, style: 'pyramid', width: pw, length: pl, perimeterWall: false, mirrorAxis: 'x' }, bump);
    const CW = core.lays[0].W, CL = core.lays[0].L;
    // at least 8 clear inside the enclosure each side, and 24 south of it for the temples
    const over = Math.max(CW - (W - 2 * (ring + 8)), CL - (L - 2 * ring - 8 - 24));
    if (over <= 0 || P <= 25) break;
    P = Math.max(25, P - over - 1);
  }
  const g0 = core.lays[0], CW = g0.W, CL = g0.L, pad = core.lays.pyramid.pad | 0;
  // (an odd and an even width cannot share a middle line: the plot grows a block)
  if ((W - CW) % 2) W += W < MAX_PLOT ? 1 : -1;
  if ((L - CL) % 2) L += L < MAX_PLOT ? 1 : -1;
  const ox = (W - CW) / 2, oz = S.necroPlace === 'back' ? ring + 2 : Math.max(ring + 2, Math.round((L - CL) * 0.35));
  const axes = symAxes({ ...S, style: 'necropolis' }, W, L) || [];
  // (a chapel or a triple stair stands on the front only: the ground kept for it at the pyramid's west and east sides,
  // all but 2 blocks, is left to the satellite pyramids; a tomb-world pyramid keeps the ground its corner fins stand on)
  const plan = core.lays.pyramid.plan, side = plan === 'tombworld' ? 2 : !S.symmetric && pad > 2 && (plan === 'nubian' ? g0.entrances.some(e => e.side === 'S') : pyramidTriple(S, plan)) ? pad - 2 : 0;
  const D = generate({ ...S, width: W, length: L, symmetric: false, mirror: false, roomShape: 'rect',
    necro: { core: { x0: ox + side, z0: oz, x1: ox + CW - 1 - side, z1: oz + CL - 1 }, axes, court: monumentName(S) ? monumentSize(S) + 2 * ROUND : 0 } });
  const nD = D.spaces.length;
  const lays = core.lays.map((l, k) => {
    const m = offsetLay(l, W, L, ox, oz, k ? 0 : nD);
    m.floor = l.floor;
    if (k) return m;
    // the ground floor: the district's, with the pyramid's ground floor in its block
    const type = D.type.slice(), sid = D.sid.slice();
    for (let i = 0; i < W * L; i++) if (m.type[i] !== OUT) { type[i] = m.type[i]; sid[i] = m.sid[i]; }
    // (its stairs up are the pyramid's: the other buildings are one floor high, so its floors join as one building's)
    return { ...D, type, sid, floor: 0, noHalls: false, spaces: [...D.spaces, ...m.spaces], doors: [...D.doors, ...m.doors], entrances: [...D.entrances, ...m.entrances],
      courts: [...D.courts, ...m.courts], unreachable: [...D.unreachable, ...m.unreachable], warnings: [...(D.warnings || []), ...(m.warnings || [])],
      oddLeft: (D.oddLeft || 0) + (m.oddLeft || 0) || undefined };
  });
  lays.pyramid = { ...core.lays.pyramid, box: { x0: ox + pad, z0: oz + pad, x1: ox + CW - 1 - pad, z1: oz + CL - 1 - pad }, necropolis: true };
  let well = core.well;
  if (well) well = { ...well, void: well.void && offMask(well.void, CW, CL, W, L, ox, oz), box: well.box && { x0: well.box.x0 + ox, z0: well.box.z0 + oz, x1: well.box.x1 + ox, z1: well.box.z1 + oz } };
  return { lays, well };
}
const offMask = (m, w, l, W, L, ox, oz) => { const out = new Uint8Array(W * L); for (let i = 0; i < m.length; i++) out[(i % w + ox) + ((i / w | 0) + oz) * W] = m[i]; return out; };

const padMask = (m, W, L, d) => { const W2 = W + 2 * d, out = new Uint8Array(W2 * (L + 2 * d)); for (let i = 0; i < m.length; i++) out[(i % W + d) + ((i / W | 0) + d) * W2] = m[i]; return out; };
// how far it stands out past the ground floor
export const frontStairReach = (n, inset, rise, land = 0) => Math.max(0, -frontStairProfile(n, inset, rise, land).from);

// how far the sized rooms of all floors are from their sizes (a sized room the plan no longer has counts
// as far off)
function sizeMiss(S, lays) {
  let n = 0;
  lays.forEach((l, k) => {
    if (k && l === lays[k - 1]) return;
    for (const e of l.sizeShort || []) n += (e.want.w ? Math.abs(e.want.w - e.w) : 0) + (e.want.l ? Math.abs(e.want.l - e.l) : 0);
    for (const name of Object.keys(roomSizes(S, k) || {})) if (!l.spaces.some(q => q.area > 0 && ((q.origName || q.name) === name || q.name === name))) n += 1000;
  });
  return n;
}
// lines (in the ground floor's grid, before padding) to stretch it along for the short rooms of the floors above
function upperLines(lays, pad) {
  const out = [];
  // (where a place on the ground floor was before it was stretched for its round crossings, which comes after these lines)
  const was = (ax, c) => { for (const e of (lays[0].roundLines || []).slice().reverse()) if (e.ax === ax) c = c >= e.p + e.k ? c - e.k : c >= e.p ? e.p - 1 : c; return c; };
  lays.forEach((l, k) => {
    if (!k || l === lays[k - 1]) return;
    for (const e of l.sizeShort || []) {
      const s = l.spaces.find(q => (q.origName || q.name) === e.name || q.name === e.name);
      if (!s || !s.box) continue;
      if (e.want.w > e.w) out.push({ ax: 'x', lo: was('x', s.box.x0 - pad), hi: was('x', s.box.x1 - pad), k: e.want.w - e.w });
      if (e.want.l > e.l) out.push({ ax: 'z', lo: was('z', s.box.z0 - pad), hi: was('z', s.box.z1 - pad), k: e.want.l - e.l });
    }
  });
  return out;
}

// the floors' plans, bottom up (floorLays); lines: the ground floor's stretch lines for sized rooms above
function stack(S, bump, pad, lines) {
  const lays = [];
  let well = null;
  const float = S.style === 'pavilion' && S.floors > 1 && !!S.floatBridges;
  const grow = lines && lines.length ? { growLines: lines } : {};
  const withHalls = float ? padLay(generate({ ...S, roomSizes: roomSizes(S, 0), buildingSizes: buildingSizes(S), ...grow }), pad) : null;
  let rise = null;                                 // massing: the floors that stand on each cell of the ground plan
  let atrium = S.atrium | 0, atriumCut = false;
  for (let k = 0; k < S.floors; k++) {
    const fp = k ? floorPlan(S, k) : null;
    // wizard towers: from the second floor from the top (or the top floor) up, a hanging turret juts out from the main tower
    if (k && S.style === 'tower' && S.hangTurrets !== false && k === hangFrom(S)) { const l = padLay(generate({ ...S, hang: 1, roomSizes: roomSizes(S, k) }), pad); l.floor = k; lays.push(l); continue; }
    // a castle: each upper floor is the ground plan less the spaces that do not rise to it
    if (k && STYLES[S.style]?.castle) { const l = castleFloor(lays[0], k); l.floor = k; lays.push(l); continue; }
    if (k && !fp.own) { lays.push(k === 1 && lays[0].spaces.some(s => s.street) ? { ...withoutTunnels(lays[0]), floor: 1 } : lays[k - 1]); continue; }
    // (over floating bridges the floors above may stand where those are)
    const opt = { ground: withHalls || lays[0], overhang: pad, atrium: well && k < atrium ? well.void : null, keep: rise ? massMask(rise, lays[0].W, lays[0].L, k, pad) : null };
    // floating bridges: the ground floor has no hallways, and floor 2 is fitted over the plan with them
    const below = k === 1 && float ? withHalls : lays[k - 1];
    // (a grand hall above the ground: a cross keeps the ground floor's core, pavilions widen the same block)
    const hallCore = !fp || S.style !== fp.style ? null : S.style === 'cross' ? S.hallCore : S.style === 'pavilion' && fp.rooms === S.rooms && lays[0]?.hallAdd ? { add: lays[0].hallAdd } : null;
    let l;
    if (!k) l = padLay(generate({ ...S, noHalls: float, roomSizes: roomSizes(S, 0), buildingSizes: buildingSizes(S), ...grow }), pad);
    else if (!opt.keep) l = generateUpper({ ...S, style: fp.style, hallCore, rooms: fp.rooms, roomShape: fp.roomShape, seed: fp.seed + 104729 * (bump[k] || 0), roomSizes: roomSizes(S, k) }, below, 12, opt);
    else l = massFloor(S, fp, k, below, opt, rise, pad, bump, lays[0]);
    if (!k && S.floors > 1 && (S.atrium | 0) > 1) well = atriumVoid(l, S.hallWell) || false;
    if (!k) rise = massRise(l, S);
    // massing: where only the core rises on, the floor below must keep floor (not the atrium's well) in
    // the core for the stairs up, so the atrium stops a floor short of that (no atrium at all when only
    // the core rises above the ground floor)
    if (!k && rise && atrium > 1) {
      const top = coreOnlyFrom(l, rise, S.floors | 0);
      if (atrium > Math.max(1, top - 1)) { atrium = Math.max(1, top - 1); atriumCut = true; }
    }
    l.floor = k;
    lays.push(l);
  }
  return { lays, well, rise, atriumCut };
}

// Machicolations, bartizans, a talus and a grand entrance's pylons (phase 5) stand outside the walls: on a
// building that is not a castle, where the plan comes closer to the plot's edge than they reach (the pylons
// 4 cells, a bartizan 2, the others 1), every floor's plan is padded with open ground all round so they fit.
// A perimeter wall (phase 5) stands on the plot's edge: round a building, 10 cells out, with a paved yard
// inside; round a district, at least 2 out, the streets running on out to it; 6 out from the foot of a
// pyramid's stair up the front or its entrance passage. The footprint grows by twice the padding.
function detailMargin(S, { lays, rise }) {
  const district = !!STYLES[S.style]?.district, grand = !!S.grandEntrance && !district, wall = !!S.perimeterWall && !STYLES[S.style]?.necropolis;
  // (a pair of obelisks before each door stands 2 out from the wall)
  const pairs = S.obelisks === 'pairs' && !district;
  // (an accelerator's rings stand in the ground on both sides of a factory; past the largest plot they are left out)
  const FC = STYLES[S.style]?.factory ? lays[0].factory.whole || lays[0].factory : null, ring = FC && featureOf(S) === 'rings' ? ringsOf(S, FC, floorToFloor(S)) : null, about = ring ? ring.margin : 0;
  const rings = about && Math.max(lays[0].W, lays[0].L) + 2 * about + (wall ? 8 : 0) <= MAX_PLOT ? about : 0;
  if (about) { if (rings) lays.rings = ring; else lays.noRings = true; }
  const piers = Math.max(FC ? pierDepth(S) : 0, rings, { buttress: 2, fins: 1 }[!district && piersOn(S)] || 0);
  if (STYLES[S.style]?.castle || !(S.machicolations || S.bartizans || S.talus || S.taludTablero || grand || wall || pairs || piers)) return { lays, rise };
  const need = rings ? rings + (wall ? 4 : 0) : wall ? (district ? 2 : 10) : grand ? 4 : pairs ? 3 : S.bartizans ? 2 : Math.max(1, piers);
  let m = need;
  for (const l of new Set(lays)) for (let i = 0; i < l.W * l.L; i++) if (l.type[i] !== OUT) {
    const x = i % l.W, z = (i / l.W) | 0;
    m = Math.min(m, x, z, l.W - 1 - x, l.L - 1 - z);
  }
  // (a pyramid's stair up the front, or its entrance passage, reaches out to a cell from the plot's edge: a
  // perimeter wall stands 6 out from its foot, so you can walk round the foot and up the stair)
  const foot = wall && lays.pyramid?.pad && !district ? 6 - 1 : 0;
  const d = Math.max(0, need - m, foot);
  let out = lays, pr = rise;
  if (d > 0) {
    const padded = new Map();
    out = lays.map(l => { if (!padded.has(l)) padded.set(l, { ...padLay(l, d), floor: l.floor }); return padded.get(l); });
    Object.assign(out, Object.fromEntries(Object.entries(lays).filter(([k]) => !/^\d+$/.test(k))));
    if (out.siding) out.siding = movedSiding(out.siding, d, d);
    if (out.pyramid?.box) { const b = out.pyramid.box; out.pyramid = { ...out.pyramid, box: { x0: b.x0 + d, z0: b.z0 + d, x1: b.x1 + d, z1: b.z1 + d } }; }
    if (rise) {
      const W0 = lays[0].W, W = W0 + 2 * d;
      pr = new Uint8Array(W * (lays[0].L + 2 * d));
      for (let i = 0; i < rise.length; i++) pr[(i % W0 + d) + ((i / W0 | 0) + d) * W] = rise[i];
    }
  }
  if (wall) {
    const g0 = out[0], w0 = { ...g0, ...perimeter(S, g0, lays[0], d, district) };
    const keep = Object.fromEntries(Object.entries(out).filter(([k]) => !/^\d+$/.test(k)));
    out = Object.assign(out.map(l => l === g0 ? w0 : l), keep);
  }
  return { lays: out, rise: pr };
}

// The ground and gate of a perimeter wall on the plan g (padded by d from the plan before, g0). Round a
// district the new strip takes the ground of the edge beside it, so streets run on out to the wall, and
// open ground left bare is paved as a walk; the gate is where a road meets the edge (on the front, the
// south side, if one does), with the walks beside it. Round a building the open ground is a paved yard,
// the gate faces the main doorway (the first of south, north, east, west), 2 wider than it, and a walk
// leads from it to the door. With a bent approach (Himeji) the gate is set off to one side and the walk
// runs along inside the wall before it turns to the door. Returns { ground, wall: { gate, side, bent } }
// (gate: the edge cells left open).
function perimeter(S, g, g0, d, district) {
  const { W, L } = g, N = W * L, ground = new Uint8Array(N);
  const ring = i => { const x = i % W, z = (i / W) | 0; return !x || !z || x === W - 1 || z === L - 1; };
  if (district) {
    for (let i = 0; i < N; i++) {
      const x = i % W, z = (i / W) | 0, ox = Math.min(g0.W - 1, Math.max(0, x - d)), oz = Math.min(g0.L - 1, Math.max(0, z - d));
      ground[i] = g0.ground ? g0.ground[ox + oz * g0.W] : 0;
      if (g.type[i] === OUT && !ground[i]) ground[i] = GROUND.WALK;
      if (g.type[i] !== OUT && (x - d !== ox || z - d !== oz)) ground[i] = 0;
    }
  } else for (let i = 0; i < N; i++) if (g.type[i] === OUT) ground[i] = GROUND.YARD;
  // the edge, side by side, as runs along it: t along the side, the cell at (t, 0) on the edge
  const SIDES = { S: [W, t => t + (L - 1) * W, 0, -1], N: [W, t => t, 0, 1], E: [L, t => W - 1 + t * W, -1, 0], W: [L, t => t * W, 1, 0] };
  const gate = new Set();
  let side = null, bent = false;
  if (district) {
    // a road, else a path, walk or plaza, meeting the edge: the run of it nearest the middle of the first
    // side (south, north, east, west) that has one; else a gate 5 wide in the middle of the south side
    const find = kinds => {
      const on = i => kinds.includes(ground[i]);
      for (const sd of ['S', 'N', 'E', 'W']) {
        const [n, cell] = SIDES[sd];
        let best = null;
        for (let t = 2; t < n - 2; t++) {
          if (!on(cell(t)) || on(cell(t - 1))) continue;
          let e = t; while (e + 1 < n - 2 && on(cell(e + 1))) e++;
          const score = Math.abs((t + e) / 2 - (n - 1) / 2);
          if (!best || score < best.score) best = { sd, t, e, score };
        }
        if (best) return best;
      }
      return null;
    };
    const mid = (W - 1) >> 1;
    const best = find([GROUND.ROAD, GROUND.LINE]) || find([GROUND.PATH, GROUND.WALK, GROUND.PLAZA]) || { sd: 'S', t: mid - 2, e: mid + 2 };
    {
      const [n, cell] = SIDES[best.sd];
      let a = best.t, b = best.e;
      for (let k = 0; k < 3 && a > 1 && ground[cell(a - 1)] === GROUND.WALK; k++) a--;
      for (let k = 0; k < 3 && b < n - 2 && ground[cell(b + 1)] === GROUND.WALK; k++) b++;
      for (let t = a; t <= b; t++) gate.add(cell(t));
      side = best.sd;
    }
  } else {
    const e = ['S', 'N', 'E', 'W'].map(sd => (g.entrances || []).find(en => en.side === sd)).find(Boolean);
    if (e) {
      side = e.side;
      const [n, cell, dx, dz] = SIDES[side], along = ([x, z]) => side === 'N' || side === 'S' ? x : z;
      const ts = e.cells.map(along), t0 = Math.min(...ts), t1 = Math.max(...ts), w = t1 - t0 + 1;
      let g0t = t0 - 1, g1t = t1 + 1;
      if (S.bentApproach) for (const dir of [1, -1]) {
        const sh = dir * (w + 8);
        if (g0t + sh >= 4 && g1t + sh <= n - 5) { g0t += sh; g1t += sh; bent = true; break; }
      }
      for (let t = g0t; t <= g1t; t++) gate.add(cell(t));
      // the walk: in from the gate (straight on to the door, or a lane along inside the wall, w deep, to
      // in front of the door), then in to the doorway
      const walk = (t, k) => { const i = cell(t) + k * (dx + dz * W); if (ground[i] === GROUND.YARD) ground[i] = GROUND.WALK; };
      if (bent) {
        for (let t = Math.min(g0t + 1, t0); t <= Math.max(g1t - 1, t1); t++) for (let k = 0; k <= w; k++) walk(t, k);
      }
      for (let t = bent ? t0 : g0t + 1; t <= (bent ? t1 : g1t - 1); t++) for (let k = 0; ; k++) {
        const i = cell(t) + k * (dx + dz * W);
        if (k && g.type[i] !== OUT) break;
        walk(t, k);
      }
    }
  }
  return { ground, wall: { gate: [...gate], side, bent } };
}

// An upper floor inside its massing volumes. A smaller volume takes fewer rooms, in proportion to its
// area, so its rooms stay big enough for a flight of stairs. A small volume can miss the rooms of the
// floor's own style (a ring's rooms run round the edge, say): then the floor takes whichever plain style
// fills it best, connected, or else one room. A volume that has shrunk too far for any room (each floor
// stands one wall in from the floor below) takes the volume of the level below instead.
function massFloor(S, fp, k, below, opt, rise, pad, bump, ground) {
  const { W, L } = ground;
  const groundArea = Math.max(1, ground.type.reduce((a, t) => a + (t ? 1 : 0), 0));
  const fill = g => g.unreachable.length ? -1 : g.spaces.reduce((a, s) => a + (s.kind !== 'corridor' && s.area > 0 ? s.area : 0), 0);
  let best = null;
  for (let j = k; j >= 1; j--) {
    const o = { ...opt, keep: massMask(rise, W, L, j, pad) };
    const room = o.keep.reduce((a, v) => a + v, 0);
    const rooms = Math.max(1, Math.min(fp.rooms, Math.round(fp.rooms * room / groundArea)));
    const up = (st, n = rooms, shape = fp.roomShape) => generateUpper({ ...S, style: st, rooms: n, roomShape: shape, seed: fp.seed + 104729 * (bump[k] || 0), roomSizes: roomSizes(S, k) }, below, 12, o);
    let l = up(fp.style);
    for (const st of ['grid', 'spine', 'cross', 1]) {
      if (fill(l) >= room * 0.4) break;
      const g = st === 1 ? up('grid', 1, 'rect') : up(st);
      if (fill(g) > fill(l)) l = g;
    }
    if (!best || fill(l) > fill(best)) best = l;
    if (fill(best) > 0) break;
  }
  return best;
}
