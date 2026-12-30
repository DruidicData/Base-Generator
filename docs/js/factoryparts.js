// The parts of a factory for every other layout: a raised roof over its largest rooms, chimneys on the roof beside them, piers along its
// outside walls, and walkways across an atrium or from one part of a base to another over the open ground between. The roofs, chimneys
// and piers are the ones halls.js draws; here is where they go. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR, OUT, COURT, VOID, GROUND, STYLES, symAxes } from './layout.js';
import { HALL_ROOFS, hallLook, hallRoofOf } from './halls.js';

const { abs, max, min, floor, ceil, round } = Math;
const others = S => { const s = STYLES[S.style] || {}; return !s.factory && !s.castle && !s.tomb && !s.pyramid && !s.necropolis; };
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
  for (const q of openRooms(lays)) if (q.sp.kind !== 'corridor' && min(q.w, q.l) >= 9) { if (!by.has(q.bld)) by.set(q.bld, []); by.get(q.bld).push(q); }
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
  const list = openRooms(lays).filter(q => !taken.has(q.sp) && min(q.w, q.l) >= 5 && q.sp.kind !== 'hub' && q.sp.kind !== 'corridor')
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

// ---- walkways, laid in the plans of the floors above the ground (plans.js)
export function addWalkways(S, lays) {
  if (!walkwaysOn(S)) return lays;
  const { W, L } = lays[0], N = lays.length, axes = symAxes(S, W, L) || [], few = S.walkways === 'few', at = (x, z) => x + W * z;
  let made = 0;
  // across the well of an atrium on each floor over it, from gallery to gallery; both ways where there is room and a few are wanted
  const hall = S.hallWell || (lays.monuments || []).some(m => m.kind === 'hall');
  if (!hall) for (const lay of new Set(lays.slice(1))) {
    const seen = new Uint8Array(W * L);
    for (let i0 = 0; i0 < W * L; i0++) {
      if (lay.type[i0] !== VOID || seen[i0]) continue;
      const cells = [i0]; seen[i0] = 1; let x0 = W, x1 = 0, z0 = L, z1 = 0;
      for (const i of cells) { const x = i % W, z = i / W | 0; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); for (const j of [x > 0 && i - 1, x < W - 1 && i + 1, z > 0 && i - W, z < L - 1 && i + W]) if (j !== false && lay.type[j] === VOID && !seen[j]) { seen[j] = 1; cells.push(j); } }
      const w = x1 - x0 + 1, l = z1 - z0 + 1, fit = n => n % 2 ? n >= 11 : n >= 12;
      for (const ew of few && fit(w) && fit(l) ? [true, false] : [w <= l]) {
        // (ew: it runs from west to east)
        const n = ew ? l : w; if (!fit(n)) continue;
        const wide = n % 2 ? 5 : 6, a = (ew ? z0 : x0) + (n - wide) / 2, own = [], ends = [];
        for (let t = a; t < a + wide; t++) {
          for (let u = ew ? x0 : z0; u <= (ew ? x1 : z1); u++) own.push(ew ? at(u, t) : at(t, u));
          for (const u of ew ? [x0 - 1, x1 + 1] : [z0 - 1, z1 + 1]) ends.push(ew ? at(u, t) : at(t, u));
        }
        if (!ends.every(i => lay.type[i] === FLOOR)) continue;
        const id = lay.sid[ends[0]]; if (ends.some(i => lay.sid[i] !== id)) continue;
        for (const i of own) if (lay.type[i] === VOID) { lay.type[i] = FLOOR; lay.sid[i] = id; lay.spaces[id].area++; }
        made++;
      }
    }
  }
  // over the open ground of a court or between two houses, from a room or a passage of one side to one across: a glazed passage 3 wide
  const copies = new Map(), ground = lays[0];
  for (let k = 1; k < N; k++) if (lays[k] === ground) { if (!copies.has(ground)) copies.set(ground, { ...ground, type: ground.type.slice(), sid: ground.sid.slice(), spaces: ground.spaces.slice(), doors: ground.doors.slice(), floor: k }); }
  const tall = (lays.monuments || []).filter(m => m.kind !== 'hall'), open = t => t === OUT || t === COURT;
  const spots = [], levels = [...new Set(lays.slice(1))];
  for (const lay of levels) {
    const T = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? -1 : lay.type[at(x, z)], k = lays.indexOf(lay, 1), below = lays.slice(0, k), list = [];
    const inside = (x, z) => { const sp = lay.spaces[lay.sid[at(x, z)]]; return T(x, z) === FLOOR && sp && !sp.stairTower && !sp.bridge && !sp.round && !sp.tower ? sp : null; };
    for (const ew of [true, false]) {
      const far = ew ? W : L, wide = ew ? L : W, p = (u, t) => ew ? [u, t] : [t, u];
      for (let t = 3; t < wide - 3; t++) for (let u = 3; u < far - 6; u++) {
        if (T(...p(u, t)) !== WALL || !open(T(...p(u + 1, t)))) continue;
        let g = 1; while (g <= 25 && open(T(...p(u + 1 + g, t)))) g++;
        if (g < 4 || g > 24 || T(...p(u + 1 + g, t)) !== WALL) continue;
        const e = u + 1 + g, A = inside(...p(u - 1, t)), B = inside(...p(e + 1, t)); if (!A || !B || A === B && A.kind !== 'corridor' && g < 6) continue;
        let ok = true;
        for (let d = -3; ok && d <= 3; d++) {
          if (T(...p(u, t + d)) !== WALL || T(...p(e, t + d)) !== WALL) ok = false;
          if (abs(d) < 2) for (let q = 1; ok && q <= 3; q++) if (inside(...p(u - q, t + d)) !== A || inside(...p(e + q, t + d)) !== B) ok = false;
          for (let q = u + 1; ok && q < e; q++) { const [x, z] = p(q, t + d); if (!open(T(x, z)) || below.some(l => !open(l.type[at(x, z)])) || tall.some(m => x >= m.x - 2 && z >= m.z - 2 && x <= m.x + m.n + 1 && z <= m.z + m.n + 1)) ok = false; }
        }
        if (ok) list.push({ ew, u, e, t, a: A.id, b: B.id, g });
      }
    }
    spots.push({ lay, list });
  }
  for (const { lay, list } of spots) {
    const key = q => `${q.ew}|${q.u}|${q.e}|${q.t}`, by = new Map(list.map(q => [key(q), q])), images = q => {
      const all = [q]; for (const a of axes) for (const o of all.slice()) { const along = (a === 'x') === o.ew, m = by.get(key(along ? { ...o, u: W1(o) - o.e, e: W1(o) - o.u } : { ...o, t: (a === 'x' ? W : L) - 1 - o.t })); if (!m) return null; if (!all.includes(m)) all.push(m); } return all;
      function W1(o) { return (o.ew ? W : L) - 1; }
    };
    const mid = q => q.ew ? [(q.u + q.e) / 2, q.t] : [q.t, (q.u + q.e) / 2], apart = (p, q) => { const [a, b] = mid(p), [c, d] = mid(q); return abs(a - c) + abs(b - d); }, pairs = new Set(), chosen = [], corridor = i => lay.spaces[i].kind === 'corridor' ? 0 : 1;
    // (from passage to passage first, the shorter, in the middle of its wall, near the middle of the plot)
    const wallMid = q => { const s = lay.spaces[q.a].box, r = lay.spaces[q.b].box, c = b => q.ew ? (b.z0 + b.z1) / 2 : (b.x0 + b.x1) / 2; return min(abs(c(s) - q.t), 6) + min(abs(c(r) - q.t), 6); };
    const score = q => { const [x, z] = mid(q); return (corridor(q.a) + corridor(q.b)) * 8 + q.g * 0.7 + wallMid(q) * 2 + (abs(x - (W - 1) / 2) + abs(z - (L - 1) / 2)) * 0.25; }, order = list.map(q => ({ q, s: score(q) })).sort((a, b) => a.s - b.s || a.q.t - b.q.t || a.q.u - b.q.u);
    // (two houses that a bridge joins already need no walkway too)
    for (const b of lay.spaces) if (b.bridge && !b.walkway) { const to = [...new Set(lay.doors.filter(d => d.a === b.id || d.b === b.id).map(d => d.a === b.id ? d.b : d.a))]; for (const p of to) for (const q of to) if (p < q) pairs.add(`${p}|${q}`); }
    let sets = 0;
    for (const { q } of order) {
      if (sets >= (few ? 4 : 1)) break;
      const all = images(q); if (!all || all.some((p, i) => all.some((o, j) => j > i && apart(p, o) < 9 + max(p.g, o.g))) || all.some(p => chosen.some(o => apart(p, o) < 14 || pairs.has(`${min(p.a, p.b)}|${max(p.a, p.b)}`)))) continue;
      sets++; for (const p of all) { chosen.push(p); pairs.add(`${min(p.a, p.b)}|${max(p.a, p.b)}`); }
    }
    if (!chosen.length) continue;
    // (a floor that shares its plan with the ground floor gets one of its own first)
    let to = lay; if (lay === ground) { to = copies.get(ground); for (let k = 1; k < N; k++) if (lays[k] === ground) lays[k] = to; }
    if (to === lay) { to.spaces = to.spaces.slice(); to.doors = to.doors.slice(); }
    chosen.forEach(q => {
      const p = (u, t) => q.ew ? [u, t] : [t, u], id = to.spaces.length, [x0, z0] = p(q.u + 1, q.t - 1), [x1, z1] = p(q.e - 1, q.t + 1), box = { x0, z0, x1, z1 }, cells = u => [-1, 0, 1].map(d => p(u, q.t + d));
      for (let u = q.u + 1; u < q.e; u++) for (let d = -2; d <= 2; d++) { const i = at(...p(u, q.t + d)); to.type[i] = abs(d) === 2 ? WALL : FLOOR; to.sid[i] = abs(d) === 2 ? -1 : id; }
      for (const u of [q.u, q.e]) for (const c of cells(u)) to.type[at(...c)] = DOOR;
      to.spaces.push({ id, kind: 'corridor', name: 'Walkway', rects: [box], box, area: 3 * (q.e - q.u - 1), bridge: true, spoke: true, walkway: true, ew: q.ew });
      to.doors.push({ a: q.a, b: id, cells: cells(q.u) }, { a: q.b, b: id, cells: cells(q.e) });
      made++;
    });
    if (to.courts) to.courts = to.courts.map(cs => cs.filter(i => to.type[i] === COURT)).filter(cs => cs.length);
  }
  lays.walkways = made;
  return lays;
}
