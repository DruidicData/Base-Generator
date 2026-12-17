// The plan of every floor for a set of settings: the ground floor, then each floor above with its own
// plan (or a repeat of the one below), an atrium well, overhangs and floating bridges. Shared by the
// app and the tests, so both build bases the same way.
import { generate, generateUpper, padLay, atriumVoid, castleFloor, STYLES, OUT } from './layout.js';
import { massRise, massMask, coreOnlyFrom } from './massing.js';
import { addStairTowers, stairTowersOn } from './stairtowers.js';

// floor k (1 = the floor above the ground) has its own plan unless set to repeat the one below.
// roomShape: that floor's room shape; left out, it follows the ground floor's
export function floorPlan(S, k) {
  const fp = (S.floorPlans || [])[k - 1];
  // pavilions and districts: upper floors use the same blocks by default, so each building rises as a tower
  const pav = S.style === 'pavilion' || !!(STYLES[S.style] && STYLES[S.style].district);
  // a district's buildings always rise as they stand: each floor repeats the one below, so the rooms upstairs
  // stay in their own building and every building's stairs lead to all of them
  if (STYLES[S.style] && (STYLES[S.style].district || STYLES[S.style].repeat)) return { own: false, style: S.style, rooms: S.rooms, seed: S.seed | 0, roomShape: S.roomShape || 'rect' };
  return { own: true, style: S.style === 'cross' ? 'grid' : S.style, rooms: pav ? S.rooms : Math.max(3, S.rooms - 2 * k), seed: pav ? S.seed | 0 : (S.seed | 0) + 1000 * k, ...(fp || {}), roomShape: (fp && fp.roomShape) || S.roomShape || 'rect' };
}

// the floor a wizard tower's hanging turret starts on: the second floor from the top or the top floor,
// picked by the seed (never the ground floor, so with two floors it is always the top one)
export const hangFrom = S => Math.max(1, (S.floors | 0) - 1 - (((S.seed | 0) >> 1) & 1));

// bump[k] picks another variation of floor k's plan. Returns {lays, noWell}; a floor that repeats the
// one below shares its plan object.
export function floorLays(S, bump = []) {
  const lays = [];
  // overhangs need room around the ground floor: it moves in from the edges of a larger grid
  // (not with stair towers, which stand where an overhang would reach)
  const pad = S.floors > 1 && !STYLES[S.style]?.castle && !stairTowersOn(S) ? Math.max(0, Math.min(6, S.overhang | 0)) : 0;
  let well = null;
  const float = S.style === 'pavilion' && S.floors > 1 && !!S.floatBridges;
  const withHalls = float ? padLay(generate({ ...S }), pad) : null;
  let rise = null;                                 // massing: the floors that stand on each cell of the ground plan
  let atrium = S.atrium | 0, atriumCut = false;
  for (let k = 0; k < S.floors; k++) {
    const fp = k ? floorPlan(S, k) : null;
    // wizard towers: from the second floor from the top (or the top floor) up, a hanging turret juts out from the main tower
    if (k && S.style === 'tower' && S.hangTurrets !== false && k === hangFrom(S)) { const l = padLay(generate({ ...S, hang: 1 }), pad); l.floor = k; lays.push(l); continue; }
    // a castle: each upper floor is the ground plan less the spaces that do not rise to it
    if (k && STYLES[S.style]?.castle) { const l = castleFloor(lays[0], k); l.floor = k; lays.push(l); continue; }
    if (k && !fp.own) { lays.push(lays[k - 1]); continue; }
    const opt = { ground: lays[0], overhang: pad, atrium: well && k < atrium ? well.void : null, keep: rise ? massMask(rise, lays[0].W, lays[0].L, k, pad) : null };
    // floating bridges: the ground floor has no hallways, and floor 2 is fitted over the plan with them
    const below = k === 1 && float ? withHalls : lays[k - 1];
    let l;
    if (!k) l = padLay(generate({ ...S, noHalls: float }), pad);
    else if (!opt.keep) l = generateUpper({ ...S, style: fp.style, rooms: fp.rooms, roomShape: fp.roomShape, seed: fp.seed + 104729 * (bump[k] || 0) }, below, 12, opt);
    else l = massFloor(S, fp, k, below, opt, rise, pad, bump, lays[0]);
    if (!k && S.floors > 1 && (S.atrium | 0) > 1) well = atriumVoid(l) || false;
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
  // projecting stair towers (off unless set): the grid grows round the plan to make room for them
  const st = detailMargin(S, addStairTowers(S, lays, rise));
  return { lays: st.lays, noWell: well === false, rise: st.rise, atriumCut };
}

// Machicolations, bartizans and a talus (phase 5) stand outside the walls: on a building that is not a castle,
// where the plan comes closer to the plot's edge than they reach (a bartizan 2 cells, the others 1), every
// floor's plan is padded with open ground all round so they fit. The footprint grows by twice that.
function detailMargin(S, { lays, rise }) {
  if (STYLES[S.style]?.castle || !(S.machicolations || S.bartizans || S.talus)) return { lays, rise };
  const need = S.bartizans ? 2 : 1;
  let m = need;
  for (const l of new Set(lays)) for (let i = 0; i < l.W * l.L; i++) if (l.type[i] !== OUT) {
    const x = i % l.W, z = (i / l.W) | 0;
    m = Math.min(m, x, z, l.W - 1 - x, l.L - 1 - z);
  }
  const d = need - m;
  if (d <= 0) return { lays, rise };
  const padded = new Map();
  const out = lays.map(l => { if (!padded.has(l)) padded.set(l, { ...padLay(l, d), floor: l.floor }); return padded.get(l); });
  Object.assign(out, Object.fromEntries(Object.entries(lays).filter(([k]) => !/^\d+$/.test(k))));
  let pr = rise;
  if (rise) {
    const W0 = lays[0].W, W = W0 + 2 * d;
    pr = new Uint8Array(W * (lays[0].L + 2 * d));
    for (let i = 0; i < rise.length; i++) pr[(i % W0 + d) + ((i / W0 | 0) + d) * W] = rise[i];
  }
  return { lays: out, rise: pr };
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
    const up = (st, n = rooms, shape = fp.roomShape) => generateUpper({ ...S, style: st, rooms: n, roomShape: shape, seed: fp.seed + 104729 * (bump[k] || 0) }, below, 12, o);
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
