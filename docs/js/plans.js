// The plan of every floor for a set of settings: the ground floor, then each floor above with its own
// plan (or a repeat of the one below), an atrium well, overhangs and floating bridges. Shared by the
// app and the tests, so both build bases the same way.
import { generate, generateUpper, padLay, atriumVoid, STYLES } from './layout.js';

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
  const pad = S.floors > 1 ? Math.max(0, Math.min(6, S.overhang | 0)) : 0;
  let well = null;
  const float = S.style === 'pavilion' && S.floors > 1 && !!S.floatBridges;
  const withHalls = float ? padLay(generate({ ...S }), pad) : null;
  for (let k = 0; k < S.floors; k++) {
    const fp = k ? floorPlan(S, k) : null;
    // wizard towers: from the second floor from the top (or the top floor) up, a hanging turret juts out from the main tower
    if (k && S.style === 'tower' && S.hangTurrets !== false && k === hangFrom(S)) { const l = padLay(generate({ ...S, hang: 1 }), pad); l.floor = k; lays.push(l); continue; }
    if (k && !fp.own) { lays.push(lays[k - 1]); continue; }
    const opt = { ground: lays[0], overhang: pad, atrium: well && k < (S.atrium | 0) ? well.void : null };
    // floating bridges: the ground floor has no hallways, and floor 2 is fitted over the plan with them
    const below = k === 1 && float ? withHalls : lays[k - 1];
    const l = k ? generateUpper({ ...S, style: fp.style, rooms: fp.rooms, roomShape: fp.roomShape, seed: fp.seed + 104729 * (bump[k] || 0) }, below, 12, opt) : padLay(generate({ ...S, noHalls: float }), pad);
    if (!k && S.floors > 1 && (S.atrium | 0) > 1) well = atriumVoid(l) || false;
    l.floor = k;
    lays.push(l);
  }
  return { lays, noWell: well === false };
}
