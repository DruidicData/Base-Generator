// The parts of a factory for every other layout: a raised roof over its largest rooms, chimneys on the roof beside them, piers along its
// outside walls, and catwalks across an atrium or from one part of a base to another over the open ground between. The roofs, chimneys
// and piers are the ones halls.js draws; here is where they go. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR, OUT, COURT, VOID, GROUND, STYLES, symAxes } from './layout.js';
import { DIRS, catwalkLevels, planCatwalks } from './catwalks.js';
import { sitesOf, yardOn, yardSites } from './yardworks.js';
import { HALL_ROOFS, hallLook, hallRoofOf } from './halls.js';

const { abs, max, min, floor, ceil, round } = Math;
const others = S => { const s = STYLES[S.style] || {}; return !s.factory && !s.castle && !s.tomb && !s.pyramid && !s.necropolis; };
// A factory campus comes with its tank yard, a raised roof over its halls and chimneys on its power house, unless they are set to something else
export const campusOf = S => S.style !== 'campus' ? S : { ...S, ...(!S.yardPieces || S.yardPieces === 'off' ? { yardPieces: 'mix' } : {}), ...(!S.raisedRoofs || S.raisedRoofs === 'off' ? { raisedRoofs: 'theme', hallsOnly: true } : {}), ...(!(+S.roofChimneys > 0) ? { roofChimneys: '2', hotOnly: true } : {}) };
export const partsFit = S => others(S) && S.style !== 'tower';
export const roofsOn = S => partsFit(S) && ['theme', ...HALL_ROOFS.slice(1)].includes(S.raisedRoofs);
export const stacksOn = S => partsFit(S) ? max(0, min(4, +S.roofChimneys || 0)) : 0;
export const piersOn = S => partsFit(S) && ['buttress', 'fins'].includes(S.wallPiers) ? S.wallPiers : null;
export const walkwaysOn = S => others(S) && ['one', 'few'].includes(S.walkways) && (S.floors | 0) > 1;
// (what suits the theme, without what a factory was given by hand)
export const partsLook = S => hallLook({ ...S, hallRoof: 'theme', hallTrusses: 'theme', hallPiers: 'theme', chimneyLook: 'theme', chimneys: '0' });

// The rooms open to the sky on each floor, on whole rectangles: { k, sp, w, l, along (they are longer from west to east), bld }
function openRooms(lays) {
  const out = [], { W } = lays[0];
  lays.forEach((lay, k) => {
    const up = lays[k + 1];
    for (const sp of lay.spaces) {
      if (!sp.box || !(sp.area > 0) || sp.bridge || sp.round || sp.octCut || sp.shape === 'octagon' || sp.stairTower || sp.tower || sp.rects?.length > 1 && sp.kind !== 'hub') continue;
      const { x0, z0, x1, z1 } = sp.box; let ok = true;
      for (let z = z0; ok && z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = x + W * z, t = lay.type[i]; if (t === FLOOR ? lay.sid[i] !== sp.id : t !== VOID || up && up.type[i] !== OUT) { ok = false; break; } }
      if (ok) for (let z = z0 - 1; ok && up && z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) if (up.type[x + W * z] !== OUT && up.type[x + W * z] !== COURT) { ok = false; break; }
      if (ok) out.push({ k, sp, w: x1 - x0 + 1, l: z1 - z0 + 1, along: x1 - x0 >= z1 - z0, bld: sp.bld ?? (lay.noHalls ? `s${sp.id}` : 'all') });
    }
  });
  return out;
}
// cells of a room counted along its length and across it, from the side nearest the plot's edge, so that rooms that mirror each other are set out alike
const frameOf = (q, axes, W, L) => {
  const { x0, z0, x1, z1 } = q.sp.box, fx = axes.includes('x') && x0 + x1 > W - 1, fz = axes.includes('z') && z0 + z1 > L - 1;
  return (u, v) => { const [a, b] = q.along ? [u, v] : [v, u]; return [fx ? x1 - a : x0 + a, fz ? z1 - b : z0 + b]; };
};

// Where the raised roofs go: over the core and the largest rooms of a building, over the largest room of each building in a district
export function raisedSites(S, lays) {
  if (!roofsOn(S)) return [];
  const { W, L } = lays[0], axes = symAxes(S, W, L) || [], district = !!STYLES[S.style]?.district, kind = S.raisedRoofs === 'theme' ? partsLook(S).roof : S.raisedRoofs, out = [], by = new Map();
  for (const q of openRooms(lays)) if (q.sp.kind !== 'corridor' && min(q.w, q.l) >= 9 && (!S.hallsOnly || /\bHall\b/.test(q.sp.name))) { if (!by.has(q.bld)) by.set(q.bld, []); by.get(q.bld).push(q); }
  for (const list of by.values()) {
    const most = max(...list.map(q => q.w * q.l));
    for (const q of list) {
      if (q.w * q.l < most * (district ? 1 : 0.6) && q.sp.kind !== 'hub') continue;
      const len = max(q.w, q.l), wide = min(q.w, q.l), mid = q.along ? q.sp.box.x0 + q.sp.box.x1 === W - 1 && axes.includes('x') : q.sp.box.z0 + q.sp.box.z1 === L - 1 && axes.includes('z');
      let fc = null;
      for (const c of [7, 9, 8, 6, 10]) {
        const step = c + 1, m = floor((len - 3) / step), rest = len - 1 - m * step;
        if (m < 1 || rest % 2 && (mid || c !== 10)) continue;
        fc = { wide, len, c, both: mid, frames: Array.from({ length: m + 1 }, (_, i) => (rest >> 1) + i * step) }; break;
      }
      if (!fc) continue;
      const roof = hallRoofOf(kind, fc);
      if (roof.units.length) out.push({ ...q, fc, roof, cell: frameOf(q, axes, W, L) });
    }
  }
  return out;
}

// Where the chimneys go: in a row along the roof of a boiler house or a workshop, else of the largest room without a raised roof; in a district,
// on up to three of its buildings. A mirrored plan has its rows in pairs, which share them
const HOT = /boiler|power|generat|furnace|forge|smelt|foundry|workshop|engine|kiln|smith/i;
export function stackSites(S, lays, raised) {
  const want = stacksOn(S); if (!want) return [];
  const { W, L } = lays[0], axes = symAxes(S, W, L) || [], district = !!STYLES[S.style]?.district, taken = new Set(raised.map(q => q.sp)), out = [], done = new Set();
  const list = openRooms(lays).filter(q => !taken.has(q.sp) && (!S.hotOnly || HOT.test(q.sp.name)) && min(q.w, q.l) >= 5 && q.sp.kind !== 'hub' && q.sp.kind !== 'corridor')
    .map(q => ({ ...q, rank: (HOT.test(q.sp.name) ? 1e4 : 0) + min(q.w, q.l) * 20 + min(max(q.w, q.l), 40) })).sort((a, b) => b.rank - a.rank || a.sp.box.z0 - b.sp.box.z0 || a.sp.box.x0 - b.sp.box.x0);
  const rows = (q, n) => {
    const len = max(q.w, q.l), wide = min(q.w, q.l), D = wide >= 9 && n * 8 <= len ? 5 : 3, step = D + 3, m = min(n, floor((len - 2 + 1) / step)), c = (len - 1) / 2, b = q.sp.box;
    const midU = q.along ? b.x0 + b.x1 === W - 1 && axes.includes('x') : b.z0 + b.z1 === L - 1 && axes.includes('z'), midV = q.along ? b.z0 + b.z1 === L - 1 && axes.includes('z') : b.x0 + b.x1 === W - 1 && axes.includes('x');
    const k = midU && m % 2 && len % 2 === 0 ? m - 1 : m;
    if (k < 1 || midV && wide % 2 === 0) return null;
    const us = Array.from({ length: k }, (_, i) => floor(c - (k - 1) * step / 2) + i * step); if (midU) for (let i = 0; i < k; i++) if (i >= k / 2) us[i] = len - 1 - us[k - 1 - i];
    return { ...q, D, us, v: (wide - 1) >> 1, cell: frameOf(q, axes, W, L), short: k < n };
  };
  for (const q of list) {
    if (done.has(q.sp)) continue;
    const b = q.sp.box, twins = list.filter(o => { const c = o.sp.box, same = (x, z) => c.x0 === (x ? W - 1 - b.x1 : b.x0) && c.x1 === (x ? W - 1 - b.x0 : b.x1) && c.z0 === (z ? L - 1 - b.z1 : b.z0) && c.z1 === (z ? L - 1 - b.z0 : b.z1); return o.k === q.k && [false, ...(axes.includes('x') ? [true] : [])].some(x => [false, ...(axes.includes('z') ? [true] : [])].some(z => same(x, z))); });
    const each = twins.map(o => rows(o, district ? want : max(1, ceil(want / twins.length))));
    twins.forEach(o => done.add(o.sp));
    if (each.some(o => !o)) continue;
    out.push({ rows: each, n: each.reduce((a, o) => a + o.us.length, 0) });
    if (!district && out[out.length - 1].n >= want) break;
  }
  if (!district) return out.sort((a, b) => b.n - a.n).slice(0, 1).flatMap(q => q.rows);
  const got = [], seen = new Set(); for (const q of out) { if (got.length >= 3) break; if (q.rows.some(r => seen.has(r.bld))) continue; q.rows.forEach(r => seen.add(r.bld)); got.push(...q.rows); }
  return got;
}

// The places for piers along the straight stretches of the ground floor's outside walls: [x, z, dx, dz], evenly from the middle of each
export function pierSpots(S, lay) {
  if (!piersOn(S)) return [];
  const { W, L, type } = lay, T = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? OUT : type[x + W * z], out = [], open = (x, z) => T(x, z) === OUT && [0, GROUND.YARD, GROUND.GREEN, GROUND.PLAZA].includes(lay.ground?.[x + W * z] | 0);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let c = 0; c < (dx ? W : L); c++) for (let t = 0, a = -1; t <= (dx ? L : W); t++) {
    const [x, z] = dx ? [c, t] : [t, c], wall = t < (dx ? L : W) && [WALL, DOOR].includes(T(x, z)) && open(x + dx, z + dz);
    if (wall) { if (a < 0) a = t; continue; }
    if (a < 0) continue;
    const n = t - a, mid = a + (n - 1) / 2; a = -1;
    if (n < 9) continue;
    const gaps = max(1, round((n - 6) / 8)), step = (n - 7) / gaps;
    for (let i = 0; i <= gaps; i++) { const d = (i - gaps / 2) * step, u = d < 0 ? ceil(mid + d - 0.001) : d > 0 ? floor(mid + d + 0.001) : n % 2 ? mid : null; if (u != null) out.push(dx ? [c, u, dx, dz] : [u, c, dx, dz]); }
  }
  return out;
}

// ---- catwalks over the open ground of a court or between two houses, from doorways on the floors above the ground (those through an atrium need no doorway:
// build.js). Routed here, where the doorways can still be put in the plans (catwalks.js); the builder sets them down. rise: from floor to floor
export function addWalkways(S, lays, rise) {
  if (!walkwaysOn(S)) return lays;
  const { W, L } = lays[0], N = lays.length, at = (x, z) => x + W * z, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  // (some layouts of houses are not mirrored whatever the setting)
  const axes = (symAxes(S, W, L) || []).filter(a => lays.every(l => l.type.every((t, i) => t === l.type[a === 'x' ? W - 1 - i % W + W * (i / W | 0) : i % W + W * (L - 1 - (i / W | 0))])));
  const tall = (lays.monuments || []).filter(m => m.kind !== 'hall'), bare = (x, z) => inb(x, z) && lays.every(l => l.type[at(x, z)] === OUT || l.type[at(x, z)] === COURT);
  // the ground they may cross: open on every floor, with a wall 7 to 48 blocks off on both sides one way or the other
  const zone = new Uint8Array(W * L);
  for (const ew of [true, false]) for (let t = 0; t < (ew ? L : W); t++) for (let u = 0, a = -1; u < (ew ? W : L); u++) {
    const p = e => ew ? at(e, t) : at(t, e), open = bare(...(ew ? [u, t] : [t, u])); if (open) { if (a < 0) a = u; continue; }
    if (a > 0 && u - a >= 7 && u - a <= 48) for (let e = a; e < u; e++) zone[p(e)] = 1; a = -1;
  }
  for (const m of tall) for (let z = m.z - 2; z <= m.z + m.n + 1; z++) for (let x = m.x - 2; x <= m.x + m.n + 1; x++) if (inb(x, z)) zone[at(x, z)] = 0;
  const maps = axes.length > 1 ? [(x, z) => [W - 1 - x, z], (x, z) => [x, L - 1 - z], (x, z) => [W - 1 - x, L - 1 - z]] : axes.map(a => a === 'x' ? (x, z) => [W - 1 - x, z] : (x, z) => [x, L - 1 - z]);
  // (not over the places the pieces of a yard will stand in: they are taller than the floors the catwalks are on)
  if (yardOn(S) && STYLES[S.style]?.district && lays[0].ground) {
    const doors = new Set(lays[0].entrances.concat(lays[0].sideDoors || []).flatMap(e => e.cells.map(([x, z]) => at(x, z)))), near = (x, z) => { for (let d = -3; d <= 3; d++) for (let e = -3; e <= 3; e++) if (inb(x + d, z + e) && doors.has(at(x + d, z + e))) return true; return false; };
    for (const q of yardSites({ W, L, ground: lays[0].ground, axes: symAxes(S, W, L) || [], clear: (x, z) => bare(x, z) && !near(x, z), ...sitesOf(S) })) for (const f of [(x, z) => [x, z], ...maps]) for (let z = q.z0 - 1; z <= q.z0 + q.l; z++) for (let x = q.x0 - 1; x <= q.x0 + q.w; x++) { const [a, b] = f(x, z); if (inb(a, b)) zone[at(a, b)] = 0; }
  }
  // where a doorway could be: a straight wall with a room or a passage behind it
  const way = (k, x, z, dx, dz) => {
    const lay = lays[k], T = (a, b) => inb(a, b) ? lay.type[at(a, b)] : OUT; if (!inb(x, z) || !zone[at(x - dx, z - dz)] && inb(x - dx, z - dz)) return false;
    const room = (a, b) => T(a, b) === FLOOR ? lay.spaces[lay.sid[at(a, b)]] : null, A = room(x + dx, z + dz); if (!A || A.stairTower || A.bridge || A.round || A.tower || A.stairRoom) return false;
    for (let e = -2; e <= 2; e++) if (T(x + e * dz, z + e * dx) !== WALL || !bare(x - dx + e * dz, z - dz + e * dx)) return false;
    for (let e = -1; e <= 1; e++) for (let q = 1; q <= 3; q++) if (room(x + q * dx + e * dz, z + q * dz + e * dx) !== A) return false;
    return true;
  };
  const seen = new Uint8Array(W * L), yards = [], nets = [];
  for (let i = 0; i < W * L; i++) if (zone[i] && !seen[i]) {
    const list = [i], box = { x0: W, z0: L, x1: 0, z1: 0 }; seen[i] = 1;
    for (const j of list) { const x = j % W, z = j / W | 0; box.x0 = min(box.x0, x); box.x1 = max(box.x1, x); box.z0 = min(box.z0, z); box.z1 = max(box.z1, z); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = at(x + dx, z + dz); if (inb(x + dx, z + dz) && zone[q] && !seen[q]) { seen[q] = 1; list.push(q); } } }
    if (list.length >= 60) yards.push({ box, in: new Set(list) });
  }
  const levels = catwalkLevels(Array.from({ length: N - 1 }, (_, i) => ({ y: (i + 1) * rise, floor: i + 1 })));
  const done = new Set(), doors = [];
  yards.forEach((w, n) => {
    if (done.has(w)) return; const i0 = w.in.values().next().value, image = f => yards.find(q => q.in.has(at(...f(i0 % W, i0 / W | 0)))), own = maps.filter(f => image(f) === w);
    for (const f of maps) { const q = image(f); if (q) done.add(q); } done.add(w);
    const free = (x, z) => inb(x, z) && w.in.has(at(x, z));
    const r = planCatwalks({ W, L, box: w.box, free, levels, port: (x, z, y, d) => y % rise === 0 && way(y / rise, x, z, DIRS[d][0], DIRS[d][1]), images: own, half: (x, z) => own.every(f => { const [a, b] = f(x, z); return a === x && b === z || a >= x && b >= z; }), net: S.walkways === 'few', seed: (S.seed | 0) * 13 + n }); if (!r) return;
    const places = [(x, z) => [x, z], ...maps.filter(f => image(f) && image(f) !== w).filter((f, i, l) => l.findIndex(g => image(g) === image(f)) === i)];
    nets.push({ r, images: own, places }); for (const f of places) for (const [x, z, y] of r.opens) doors.push([y / rise, ...f(x, z)]);
  });
  // (a floor gets a plan of its own before doorways are cut in it: floors may share one)
  for (const k of new Set(doors.map(d => d[0]))) { const q = lays[k]; if (lays.some((l, j) => l === q && j !== k)) lays[k] = { ...q, type: q.type.slice(), sid: q.sid.slice(), spaces: q.spaces.slice(), doors: q.doors.slice(), floor: k }; }
  for (const [k, x, z] of doors) lays[k].type[at(x, z)] = DOOR;
  lays.catwalks = nets; lays.walkways = doors.length / 3;
  return lays;
}
