// Floor-plan generator: turns size, room count and style into rooms, corridors, doors and courtyards.
// Coordinates: x across (west→east), z down (north→south). Rects are inclusive interior floor areas.

import { oddRooms } from './oddrooms.js';
import { sizeRooms, stretchRooms } from './roomsize.js';
import { roundCrossings, crossingsPossible } from './crossings.js';
import { bayPlan, roundIn } from './rounds.js';
import { streetsOn, freeDoors, layTunnels } from './streets.js';
import { factoryAcross, factoryGeom, factoryPlot, layFactory } from './factory.js';

export const OUT = 0, FLOOR = 1, WALL = 2, DOOR = 3, COURT = 4, VOID = 5;   // VOID: open to the floor below (an atrium)

export function rng(seed) {
  let s = (seed >>> 0) || 0x9e3779b9;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const R = (x0, z0, x1, z1) => ({ x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1) });
const rw = r => r.x1 - r.x0 + 1, rl = r => r.z1 - r.z0 + 1;
const valid = r => r && r.x1 >= r.x0 && r.z1 >= r.z0;

class Plan {
  constructor(W, L) { this.W = W; this.L = L; this.spaces = []; this.links = []; this.entrances = []; }
  add(kind, name, rects, extra = {}) {
    rects = rects.filter(valid);
    if (!rects.length) return null;
    const s = { id: this.spaces.length, kind, name, rects, ...extra };
    this.spaces.push(s);
    return s;
  }
  // end: a doorway a block in from one end of the wall they share ('lo' or 'hi'), not in its middle
  link(a, b, width, end) { if (a && b) this.links.push({ a: a.id, b: b.id, width, ...(end ? { end } : {}) }); }
}

// split a length into k parts separated by 1-cell walls, mirrored so the plan stays symmetric
function splitLen(total, k, rand, vary = 0.25) {
  if (k <= 0) return [];
  const free = total - (k - 1);
  const w = [];
  const half = Math.ceil(k / 2);
  for (let i = 0; i < half; i++) w.push(1 + (rand() * 2 - 1) * vary);
  const full = [];
  for (let i = 0; i < k; i++) full.push(w[i < half ? i : k - 1 - i]);
  const sum = full.reduce((a, b) => a + b, 0);
  let parts = full.map(v => Math.max(3, Math.floor(free * v / sum)));
  let diff = free - parts.reduce((a, b) => a + b, 0);
  // hand out the remainder from the middle outwards (keeps symmetry where possible)
  const order = [...parts.keys()].sort((a, b) => Math.abs(a - (k - 1) / 2) - Math.abs(b - (k - 1) / 2));
  let i = 0;
  while (diff !== 0 && i < 1000) {
    const j = order[i % k];
    if (diff > 0) { parts[j]++; diff--; } else if (parts[j] > 3) { parts[j]--; diff++; }
    i++;
  }
  return parts;
}

function compass(x, z, W, L) {
  const dx = x - W / 2, dz = z - L / 2;
  const a = Math.atan2(dz, dx) * 180 / Math.PI;           // 0 = east, 90 = south
  const d = Math.hypot(dx / W, dz / L);
  if (d < 0.12) return 'Central';
  const names = ['East', 'South-East', 'South', 'South-West', 'West', 'North-West', 'North', 'North-East'];
  return names[((Math.round(a / 45) % 8) + 8) % 8];
}

// ---------------------------------------------------------------- styles

// width of a doorway into a room or the core: the doorway setting, never wider than the opening
// (corridors that run into each other stay open full width)
const dw = (o, w) => Math.max(1, Math.min(o.door, w));

const crossArm = (W, L) => clamp(Math.round(Math.min(W, L) * 0.16), 5, Math.min(W, L) - 8);
// A cross round a grand hall that wide: how wide its arms (cs) and its core (hs) are. The plot is larger by the difference
export const crossHall = (W, L, hall) => { const cs = crossArm(W, L); return { cs, hs: Math.max(cs, hall + (hall - cs & 1)) }; };
function genCross(W, L, n, o, rand) {
  const p = new Plan(W, L);
  const cw = o.corridor;
  // the core, and the width of the arms. A grand hall is wider than its arms, on a plot larger by as much, so all the rest keeps its size (plans.js)
  const { cs, hs } = o.hallCore || crossHall(W, L, 0);
  const cxi = Math.floor((W - cs) / 2), czi = Math.floor((L - cs) / 2), g = (hs - cs) / 2;
  const core = R(cxi - g, czi - g, cxi + cs - 1 + g, czi + cs - 1 + g);
  const k = clamp(Math.round(Math.min(W, L) / 22), 2, 6);         // link corridor length
  const kc = clamp(Math.round(Math.min(W, L) / 44), 1, 3);         // corner connector length
  const hub = p.add('hub', 'Core', [core]);
  const cwx = Math.min(cw, cs), lx0 = cxi + Math.floor((cs - cwx) / 2), lz0 = czi + Math.floor((cs - cwx) / 2);

  const armDefs = {
    N: { r: R(cxi, 1, cxi + cs - 1, core.z0 - 3 - k), link: R(lx0, core.z0 - 1 - k, lx0 + cwx - 1, core.z0 - 2), axis: 'z' },
    S: { r: R(cxi, core.z1 + 3 + k, cxi + cs - 1, L - 2), link: R(lx0, core.z1 + 2, lx0 + cwx - 1, core.z1 + 1 + k), axis: 'z' },
    W: { r: R(1, czi, core.x0 - 3 - k, czi + cs - 1), link: R(core.x0 - 1 - k, lz0, core.x0 - 2, lz0 + cwx - 1), axis: 'x' },
    E: { r: R(core.x1 + 3 + k, czi, W - 2, czi + cs - 1), link: R(core.x1 + 2, lz0, core.x1 + 1 + k, lz0 + cwx - 1), axis: 'x' },
  };
  const nArms = clamp(n - 1, 0, 4);
  const armOrder = ['N', 'S', 'E', 'W'].slice(0, nArms);
  const nCorners = clamp(n - 5, 0, 4);
  const cornerOrder = ['NW', 'SE', 'NE', 'SW'].slice(0, nCorners);
  let extra = Math.max(0, n - 9);
  const segs = { N: 1, S: 1, E: 1, W: 1 };
  let ai = 0;
  while (extra > 0 && nArms === 4) { segs[['N', 'S', 'E', 'W'][ai % 4]]++; extra--; ai++; }
  const armName = { N: 'North Hall', S: 'South Hall', W: 'West Wing', E: 'East Wing' };
  const arms = {};
  for (const d of armOrder) {
    const a = armDefs[d];
    if (!valid(a.r) || rw(a.r) < 3 || rl(a.r) < 3) continue;
    const link = p.add('corridor', `${armName[d]} link`, [a.link]);
    const len = a.axis === 'z' ? rl(a.r) : rw(a.r);
    const parts = splitLen(len, segs[d], rand, 0.15);
    // segments ordered from the core outwards
    let pos = 0, prev = null;
    const towardCore = d === 'N' || d === 'W';
    const pieces = [];
    for (let i = 0; i < parts.length; i++) {
      let r;
      if (a.axis === 'z') {
        const z0 = towardCore ? a.r.z1 - pos - parts[i] + 1 : a.r.z0 + pos;
        r = R(a.r.x0, z0, a.r.x1, z0 + parts[i] - 1);
      } else {
        const x0 = towardCore ? a.r.x1 - pos - parts[i] + 1 : a.r.x0 + pos;
        r = R(x0, a.r.z0, x0 + parts[i] - 1, a.r.z1);
      }
      pos += parts[i] + 1;
      const s = p.add('room', parts.length > 1 ? `${armName[d]} ${i + 1}` : armName[d], [r]);
      pieces.push(s);
      if (i === 0) { p.link(hub, link, dw(o, cwx)); p.link(link, s, dw(o, cwx)); } else p.link(prev, s, dw(o, cwx));
      prev = s;
    }
    arms[d] = { r: a.r, pieces };
  }
  // where a corridor w wide between a and b starts: in the middle, or the nearest place its whole end opens into one room of
  // the arm, not onto the wall between two
  const clearOf = (rooms, a, b, w) => {
    const mid = Math.floor((a + b - w + 1) / 2), ok = t => t >= a && t + w - 1 <= b && rooms.some(([p, q]) => p <= t && q >= t + w - 1);
    for (let k = 0; k <= b - a; k++) for (const t of [mid - k, mid + k]) if (ok(t)) return t;
    return mid;
  };
  const cornerName = { NW: 'North-West Lab', NE: 'North-East Lab', SW: 'South-West Lab', SE: 'South-East Lab' };
  for (const c of cornerOrder) {
    const ns = c[0], ew = c[1];
    const A = arms[ns], B = arms[ew];
    if (!A || !B) continue;
    // x-limit from the N/S arm, z-limit from the E/W arm
    let x0, x1, z0, z1;
    if (ew === 'W') { x1 = A.r.x0 - g - 3 - kc; x0 = x1 - clamp(Math.round(x1 * 0.42), 5, x1 - 2) + 1; }
    else { x0 = A.r.x1 + g + 3 + kc; const span = W - 2 - x0; x1 = x0 + clamp(Math.round((W - 1 - x0) * 0.42), 5, span) - 1; }
    if (ns === 'N') { z1 = B.r.z0 - g - 3 - kc; z0 = z1 - clamp(Math.round(z1 * 0.42), 5, z1 - 2) + 1; }
    else { z0 = B.r.z1 + g + 3 + kc; const span = L - 2 - z0; z1 = z0 + clamp(Math.round((L - 1 - z0) * 0.42), 5, span) - 1; }
    const r = R(x0, z0, x1, z1);
    if (!valid(r) || rw(r) < 4 || rl(r) < 4) continue;
    const room = p.add('room', cornerName[c], [r]);
    // connector to the N/S arm (runs along x)
    const ov = (a0, a1, b0, b1) => [Math.max(a0, b0), Math.min(a1, b1)];
    const [oz0, oz1] = ov(r.z0, r.z1, A.r.z0, A.r.z1);
    if (oz1 - oz0 + 1 >= 2) {
      const w = Math.min(cw, oz1 - oz0 + 1), zc = clearOf(A.pieces.map(s => [s.rects[0].z0, s.rects[0].z1]), oz0, oz1, w);
      const cx0 = ew === 'W' ? r.x1 + 2 : A.r.x1 + 2, cx1 = ew === 'W' ? A.r.x0 - 2 : r.x0 - 2;
      const con = p.add('corridor', `${cornerName[c]} link`, [R(cx0, zc, cx1, zc + w - 1)]);
      const seg = A.pieces.find(s => s.rects[0].z0 <= zc && s.rects[0].z1 >= zc + w - 1) || A.pieces[0];
      p.link(room, con, dw(o, w)); p.link(con, seg, dw(o, w));
    }
    const [ox0, ox1] = ov(r.x0, r.x1, B.r.x0, B.r.x1);
    if (ox1 - ox0 + 1 >= 2) {
      const w = Math.min(cw, ox1 - ox0 + 1), xc = clearOf(B.pieces.map(s => [s.rects[0].x0, s.rects[0].x1]), ox0, ox1, w);
      const cz0 = ns === 'N' ? r.z1 + 2 : B.r.z1 + 2, cz1 = ns === 'N' ? B.r.z0 - 2 : r.z0 - 2;
      const con = p.add('corridor', `${cornerName[c]} link`, [R(xc, cz0, xc + w - 1, cz1)]);
      const seg = B.pieces.find(s => s.rects[0].x0 <= xc && s.rects[0].x1 >= xc + w - 1) || B.pieces[0];
      p.link(room, con, dw(o, w)); p.link(con, seg, dw(o, w));
    }
  }
  p.entranceSides = armOrder;
  return p;
}

function genRing(W, L, n, o, rand) {
  const p = new Plan(W, L);
  const cw = o.corridor;
  const D = clamp(Math.round(Math.min(W, L) * 0.2), 5, 24);         // perimeter room depth
  const ri0 = D + 2, rxi1 = W - 3 - D, rzi1 = L - 3 - D;            // ring corridor outer edge
  const ring = [R(ri0, ri0, rxi1, ri0 + cw - 1), R(ri0, rzi1 - cw + 1, rxi1, rzi1),
                R(ri0, ri0, ri0 + cw - 1, rzi1), R(rxi1 - cw + 1, ri0, rxi1, rzi1)];
  const inner = R(ri0 + cw + 1, ri0 + cw + 1, rxi1 - cw - 1, rzi1 - cw - 1);
  const useHub = o.center !== 'courtyard' && rw(inner) >= 7 && rl(inner) >= 7 && n >= 2;
  const sides = o.entrances;
  // entrance corridors through the perimeter zone become part of the ring
  const ent = [];
  const midx = Math.floor((W - cw) / 2), midz = Math.floor((L - cw) / 2);
  if (sides.includes('N')) ent.push(R(midx, 1, midx + cw - 1, ri0 - 1));
  if (sides.includes('S')) ent.push(R(midx, rzi1 + 1, midx + cw - 1, L - 2));
  if (sides.includes('W')) ent.push(R(1, midz, ri0 - 1, midz + cw - 1));
  if (sides.includes('E')) ent.push(R(rxi1 + 1, midz, W - 2, midz + cw - 1));
  const ringS = p.add('corridor', 'Ring corridor', [...ring, ...ent]);
  let hub = null;
  if (useHub) {
    const hs = clamp(Math.round(Math.min(rw(inner), rl(inner)) * 0.5), 5, 40);
    const hx0 = Math.floor((W - hs) / 2), hz0 = Math.floor((L - hs) / 2);
    const hr = R(hx0, hz0, hx0 + hs - 1, hz0 + hs - 1);
    hub = p.add('hub', 'Core', [hr]);
    const sp = [];
    const ax0 = Math.floor((W - cw) / 2), az0 = Math.floor((L - cw) / 2);
    if (hr.z0 - 2 >= inner.z0) sp.push(R(ax0, inner.z0, ax0 + cw - 1, hr.z0 - 2), R(ax0, hr.z1 + 2, ax0 + cw - 1, inner.z1));
    if (hr.x0 - 2 >= inner.x0) sp.push(R(inner.x0, az0, hr.x0 - 2, az0 + cw - 1), R(hr.x1 + 2, az0, inner.x1, az0 + cw - 1));
    for (const r of sp) { const s = p.add('corridor', 'Spoke', [r]); p.link(hub, s, dw(o, cw)); p.link(s, ringS, cw); }
    // (no room for a spoke: the core fills the middle, right up to the ring's walls)
    if (!sp.length) { hub.rects = [inner]; p.link(hub, ringS, dw(o, cw)); }
  }
  // perimeter rooms
  let m = n - (hub ? 1 : 0);
  const topLen = W - 2, sideLen = rzi1 - ri0 + 1;
  let best = null;
  for (let a = 0; a <= Math.floor(m / 2); a++) {
    const rest = m - 2 * a;
    if (rest % 2 && rest > 0 && a === 0) continue;
    const b = Math.floor(rest / 2), extraTop = rest - 2 * b;
    const wt = a ? topLen / (a + (sides.includes('N') ? 1 : 0)) : 0;
    const ws = b ? sideLen / (b + (sides.includes('W') ? 1 : 0)) : 0;
    const odd = (c, side) => sides.includes(side) && c % 2 ? 40 : 0;
    const score = (a && b ? Math.abs(wt - ws) : 50) + extraTop * 5 + (wt && wt < 5 ? 100 : 0) + (ws && ws < 5 ? 100 : 0)
      + odd(a + extraTop, 'N') + odd(a, 'S') + odd(b, 'W') + odd(b, 'E');
    if (!best || score < best.score) best = { a, b, extraTop, score };
  }
  if (!best) best = { a: Math.ceil(m / 2), b: 0, extraTop: 0 };
  const placeSide = (side, count, span0, span1, fixed0, fixed1, axis, gap) => {
    if (count <= 0) return;
    const segments = [];
    if (gap) {
      const g0 = gap[0] - 1, g1 = gap[1] + 1;          // walls around the entrance corridor
      const lA = g0 - span0, lB = span1 - g1;
      const cA = Math.ceil(count / 2), cB = count - cA;
      if (cB === 0) segments.push([span0, g0 - 1, cA]); else { segments.push([span0, g0 - 1, cA]); segments.push([g1 + 1, span1, cB]); }
      void lA; void lB;
    } else segments.push([span0, span1, count]);
    let idx = 1;
    for (const [s0, s1, c] of segments) {
      const parts = splitLen(s1 - s0 + 1, c, rand, 0.3);
      let pos = s0;
      for (const len of parts) {
        const r = axis === 'x' ? R(pos, fixed0, pos + len - 1, fixed1) : R(fixed0, pos, fixed1, pos + len - 1);
        pos += len + 1;
        const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
        const s = p.add('room', `${compass(cx, cz, W, L)} Room`, [r]);
        if (!s) continue;
        // door to the ring if the room faces it with enough overlap, else to the previous room
        const ov = axis === 'x' ? Math.min(r.x1, rxi1) - Math.max(r.x0, ri0) + 1 : Math.min(r.z1, rzi1) - Math.max(r.z0, ri0) + 1;
        if (ov >= Math.min(3, cw)) p.link(s, ringS, Math.min(o.door, ov)); else s.wantsNeighbour = true;
        s.side = side; s.order = idx++;
      }
    }
  };
  const gapX = [midx, midx + cw - 1], gapZ = [midz, midz + cw - 1];
  placeSide('N', best.a + best.extraTop, 1, W - 2, 1, D, 'x', sides.includes('N') ? gapX : null);
  placeSide('S', best.a, 1, W - 2, L - 1 - D, L - 2, 'x', sides.includes('S') ? gapX : null);
  placeSide('W', best.b, ri0, rzi1, 1, D, 'z', sides.includes('W') ? gapZ : null);
  placeSide('E', best.b, ri0, rzi1, W - 1 - D, W - 2, 'z', sides.includes('E') ? gapZ : null);
  // rooms that can't reach the ring open into a neighbour on the same side
  const rooms = p.spaces.filter(s => s.kind === 'room');
  for (const s of rooms.filter(s => s.wantsNeighbour)) {
    const r = s.rects[0];
    const nb = rooms.find(t => t !== s && !t.wantsNeighbour && (
      (t.rects[0].x0 === r.x1 + 2 || t.rects[0].x1 === r.x0 - 2) && Math.min(t.rects[0].z1, r.z1) - Math.max(t.rects[0].z0, r.z0) >= 2 ||
      (t.rects[0].z0 === r.z1 + 2 || t.rects[0].z1 === r.z0 - 2) && Math.min(t.rects[0].x1, r.x1) - Math.max(t.rects[0].x0, r.x0) >= 2));
    if (nb) p.link(s, nb, o.door);
  }
  if (!hub) ringS.name = 'Ring corridor';
  p.entranceSides = sides;
  p.entrancesBuilt = true;
  return p;
}

function genSpine(W, L, n, o, rand) {
  // build in (u, v) = (along, across) and map to (x, z)
  const horiz = W >= L;
  const U = horiz ? W : L, V = horiz ? L : W;
  const map = r => horiz ? R(r.u0, r.v0, r.u1, r.v1) : R(r.v0, r.u0, r.v1, r.u1);
  const p = new Plan(W, L);
  const cw = o.corridor;
  const v0 = Math.floor((V - cw) / 2), v1 = v0 + cw - 1;
  const depthMax = clamp(Math.round(U * 0.22), 6, 22);
  const dTop = Math.min(v0 - 2, depthMax), dBot = Math.min(V - 3 - v1 - 1 + 1, depthMax);
  const top0 = v0 - 1 - dTop, bot1 = v1 + 1 + dBot;
  const hall = n >= 5 && o.center !== 'none';
  let segsU = [[1, U - 2]];
  let hallS = null, spines = [];
  if (hall) {
    const hw = clamp(Math.round(U * 0.16), 7, 30);
    const h0 = Math.floor((U - hw) / 2), h1 = h0 + hw - 1;
    hallS = p.add('hub', 'Main Hall', [map({ u0: h0, v0: top0, u1: h1, v1: bot1 })]);
    segsU = [[1, h0 - 2], [h1 + 2, U - 2]];
  }
  for (const [a, b] of segsU) {
    const s = p.add('corridor', 'Spine', [map({ u0: a, v0, u1: b, v1 })]);
    spines.push(s);
    if (hallS) p.link(s, hallS, dw(o, cw));
  }
  const rooms = n - (hall ? 1 : 0);
  const topN = Math.ceil(rooms / 2), botN = rooms - topN;
  const perSeg = (cnt) => segsU.length === 2 ? [Math.ceil(cnt / 2), Math.floor(cnt / 2)] : [cnt];
  const place = (cnt, va, vb, label) => {
    const split = perSeg(cnt);
    segsU.forEach(([a, b], si) => {
      const parts = splitLen(b - a + 1, split[si], rand, 0.3);
      let pos = a;
      for (const len of parts) {
        const r = map({ u0: pos, v0: va, u1: pos + len - 1, v1: vb });
        pos += len + 1;
        const s = p.add('room', `${compass((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, W, L)} ${label}`, [r]);
        p.link(s, spines[si], o.door);
      }
    });
  };
  if (dTop >= 3) place(topN, top0, v0 - 2, 'Room');
  if (dBot >= 3) place(botN, v1 + 2, bot1, 'Room');
  p.entranceSides = horiz ? ['W', 'E'] : ['N', 'S'];
  return p;
}

function genGrid(W, L, n, o, rand) {
  const p = new Plan(W, L);
  const cw = o.corridor, MIN = 5;
  let leaves = [{ x0: 0, z0: 0, x1: W - 1, z1: L - 1 }];
  const streets = [];
  const canSplit = (r, axis) => (axis === 'x' ? rw(r) : rl(r)) >= 2 * (MIN + 2) + cw;
  let guard = 0;
  while (leaves.length < n && guard++ < 500) {
    leaves.sort((a, b) => rw(b) * rl(b) - rw(a) * rl(a));
    const i = leaves.findIndex(r => canSplit(r, 'x') || canSplit(r, 'z'));
    if (i < 0) break;
    const r = leaves[i];
    let axis = rw(r) >= rl(r) ? 'x' : 'z';
    if (!canSplit(r, axis)) axis = axis === 'x' ? 'z' : 'x';
    const len = axis === 'x' ? rw(r) : rl(r);
    const lo = MIN + 2, hi = len - (MIN + 2) - cw;
    const t = 0.38 + rand() * 0.24;
    const s0 = (axis === 'x' ? r.x0 : r.z0) + clamp(Math.round((len - cw) * t), lo, hi);
    let a, b, st;
    const e0 = (axis === 'x' ? r.z0 : r.x0), e1 = (axis === 'x' ? r.z1 : r.x1);
    const edge0 = e0 === 0 ? 1 : e0, edge1 = e1 === (axis === 'x' ? L - 1 : W - 1) ? e1 - 1 : e1;
    if (axis === 'x') { a = R(r.x0, r.z0, s0 - 1, r.z1); b = R(s0 + cw, r.z0, r.x1, r.z1); st = R(s0, edge0, s0 + cw - 1, edge1); }
    else { a = R(r.x0, r.z0, r.x1, s0 - 1); b = R(r.x0, s0 + cw, r.x1, r.z1); st = R(edge0, s0, edge1, s0 + cw - 1); }
    leaves.splice(i, 1, a, b);
    streets.push(st);
  }
  const net = p.add('corridor', 'Corridors', streets.length ? streets : []);
  leaves.sort((a, b) => rw(b) * rl(b) - rw(a) * rl(a));
  leaves.forEach((lf, i) => {
    const r = R(lf.x0 + 1, lf.z0 + 1, lf.x1 - 1, lf.z1 - 1);
    const hubRoom = i === 0 && n >= 4;
    const s = p.add(hubRoom ? 'hub' : 'room', hubRoom ? 'Main Hall' : `${compass((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, W, L)} Room`, [r]);
    p.link(s, net, o.door);
  });
  p.entranceSides = o.entrances;
  return p;
}


// Pavilions: separate room blocks on a grid with open ground between them, joined by hallways of a
// set length (o.hall). The hallways form a tree from the core, so the ground between the blocks always
// opens to the outside instead of becoming enclosed courtyards.
// The round bay in the middle of a glazed tunnel (tunnels.js), as the strips of floor it adds to the hallway r: 4 wider than the hallway.
// None where the hallway is too short for it, or the pavilions it joins are no wider (size).
function bayRects(r, ew, size) {
  const N = ew ? rw(r) : rl(r), w = ew ? rl(r) : rw(r), plan = bayPlan(N, w), out = [];
  if (!plan || size < 2 * plan.B) return out;
  const n = 2 * plan.B - 2, t0 = ew ? r.x0 : r.z0, a0 = (ew ? r.z0 : r.x0) - (n - w) / 2;
  // (its floor: the blocks with the round plan all round them, which leaves a wall one block thick)
  const floor = (i, j) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!roundIn(plan, i + 0.5 - N / 2 + a, j + 0.5 - n / 2 + b)) return false; return true; };
  for (let i = 0; i < N; i++) { let e = 0; while (e < n / 2 && !floor(i, e)) e++; if (e < n / 2) out.push(ew ? R(t0 + i, a0 + e, t0 + i, a0 + n - 1 - e) : R(a0 + e, t0 + i, a0 + n - 1 - e, t0 + i)); }
  return out;
}
// The corridors that cross a courtyard of a Ring or a Cross, with open ground on both sides, as hallways of their own (bridge, spoke), so they are
// built as the ones between pavilions are; with a bay where they are long and the courtyards wide enough. Where one runs on into the rest
// of its corridor, that end becomes a doorway. Changes type, sid, spaces, doors and courts.
function courtTunnels({ W, L, type, sid, spaces, doors, courts, bays }) {
  const at = (x, z) => x + W * z, t = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? OUT : type[at(x, z)], air = (x, z) => t(x, z) === OUT || t(x, z) === COURT;
  for (const s of spaces.slice()) {
    if (s.kind !== 'corridor' || s.bridge || !s.area) continue;
    const mine = (x, z) => t(x, z) === FLOOR && sid[at(x, z)] === s.id, runs = [];
    for (const ew of [true, false]) {
      const N = ew ? W : L, M = ew ? L : W, c = (u, w) => ew ? [u, w] : [w, u], open = new Map();
      for (let u = 0; u <= N; u++) {
        const now = new Set();
        for (let w = 0; u < N && w < M; w++) {
          if (!mine(...c(u, w)) || mine(...c(u, w - 1))) continue;
          let e = w; while (mine(...c(u, e + 1))) e++;
          if (t(...c(u, w - 1)) === WALL && t(...c(u, e + 1)) === WALL && air(...c(u, w - 2)) && air(...c(u, e + 2))) now.add(`${w}|${e}`);
          w = e;
        }
        for (const [k, u0] of [...open]) if (!now.has(k)) { open.delete(k); const [a, b] = k.split('|').map(Number); runs.push({ ew, c, u0, u1: u - 1, a, b }); }
        for (const k of now) if (!open.has(k)) open.set(k, u);
      }
    }
    for (const { ew, c, u0, u1, a, b } of runs) {
      const N = u1 - u0 + 1, w = b - a + 1; if (w < 2 || N < Math.max(4, w)) continue;
      const line = u => Array.from({ length: w }, (_, i) => c(u, a + i)), ends = [u0 - 1, u1 + 1].map(u => ({ u, cells: line(u) }));
      const kind = ({ u, cells }) => cells.some(q => t(...q) === DOOR) && cells.every(q => !mine(...q)) ? 'door' : cells.every(q => mine(...q)) && t(...c(u, a - 1)) === WALL && t(...c(u, b + 1)) === WALL ? 'open' : '';
      if (!ends.every(kind)) continue;
      const lo = c(u0, a), hi = c(u1, b), rect = R(lo[0], lo[1], hi[0], hi[1]), left = s.area - N * w - ends.filter(e => kind(e) === 'open').length * w;
      const own = left > 0 ? { ...s, id: spaces.length, name: s.name, rects: [rect], area: 0 } : s;
      if (own !== s) spaces.push(own);
      Object.assign(own, { rects: [rect], bridge: true, spoke: true });
      for (const e of ends) if (kind(e) === 'open') { for (const q of e.cells) { type[at(...q)] = DOOR; sid[at(...q)] = -1; } doors.push({ a: s.id, b: own.id, cells: e.cells }); }
      for (let u = u0; u <= u1; u++) for (const q of line(u)) sid[at(...q)] = own.id;
      for (const dr of doors) if (dr.a !== own.id && dr.b !== own.id && dr.cells.some(([x, z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([g, h]) => t(x + g, z + h) === FLOOR && sid[at(x + g, z + h)] === own.id))) { if (dr.a === s.id) dr.a = own.id; else if (dr.b === s.id) dr.b = own.id; }
      // the bay: only where the courtyards beside it leave 2 blocks to walk round it
      const bay = bays ? bayRects(rect, ew, 1e9) : [], reach = 5;
      let clear = bay.length > 0; const mid = bay.length && [Math.min(...bay.map(r => ew ? r.x0 : r.z0)) - 1, Math.max(...bay.map(r => ew ? r.x1 : r.z1)) + 1];
      for (let u = clear ? mid[0] : 1; clear && u <= mid[1]; u++) for (let k = 2; k <= reach; k++) if (!air(...c(u, a - k)) || !air(...c(u, b + k))) clear = false;
      if (clear) {
        for (const r of bay) for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) { type[at(x, z)] = FLOOR; sid[at(x, z)] = own.id; }
        for (const r of bay) for (let z = r.z0 - 1; z <= r.z1 + 1; z++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) if (air(x, z)) { type[at(x, z)] = WALL; sid[at(x, z)] = -1; }
        own.rects = [rect, ...bay];
      }
      own.area = 0; for (let i = 0; i < type.length; i++) if (type[i] === FLOOR && sid[i] === own.id) own.area++;
      if (own !== s) s.area = left;
    }
  }
  for (let i = 0; i < courts.length; i++) courts[i] = courts[i].filter(c => type[c] === COURT);
}
function genPavilions(W, L, n, o, rand) {
  const p = new Plan(W, L);
  const h = clamp(o.hall | 0 || 6, 1, 40), gap = h + 2, MIN = 5;
  // columns and rows: close to the footprint's shape, with every block at least MIN across
  const fits = (c, r) => W - 2 - (c - 1) * gap >= c * MIN && L - 2 - (r - 1) * gap >= r * MIN;
  let best = null;
  for (let m = n; m >= 1 && !best; m--) for (let c = 1; c <= m; c++) {
    const r = Math.ceil(m / c);
    if (!fits(c, r)) continue;
    const score = Math.abs(Math.log((c / r) / (W / L))) + (c * r - m) * 0.15;
    if (!best || score < best.score) best = { c, r, m, score };
  }
  if (!best) best = { c: 1, r: 1, m: 1 };
  const { c, r, m } = best;
  const cols = splitLen(W - 2 - (c - 1) * gap + (c - 1), c, rand, 0.2);
  const rows = splitLen(L - 2 - (r - 1) * gap + (r - 1), r, rand, 0.2);
  // use the m cells nearest the middle (a compact, connected cluster)
  const cells = [];
  for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) cells.push({ i, j, d: Math.hypot((i - (c - 1) / 2) / c, (j - (r - 1) / 2) / r) + rand() * 1e-3 });
  cells.sort((a, b) => a.d - b.d);
  const used = cells.slice(0, m);
  // (a grand hall in the middle block: its column and row are as wide as it needs, on a plot larger by as much)
  // (a floor above adds what the ground floor did, so its blocks stand on the ones below: plans.js)
  if (o.hallCore) {
    const w = o.hallCore.hs, { i, j } = used[0], more = n => Math.max(0, w - n) || (n - w) % 2;      // (odd or even as the hall is, so the monument stands in its middle)
    const [a, b] = p.hallAdd = o.hallCore.add || [more(cols[i]), more(rows[j])];
    p.W += a; p.L += b; cols[i] += a; rows[j] += b;
  }
  const xs = [], zs = [];
  for (let i = 0, x = 1; i < c; i++) { xs.push([x, x + cols[i] - 1]); x += cols[i] + gap; }
  for (let j = 0, z = 1; j < r; j++) { zs.push([z, z + rows[j] - 1]); z += rows[j] + gap; }
  const at = new Map(used.map(u => [`${u.i},${u.j}`, u]));
  used.forEach((u, k) => {
    const rect = R(xs[u.i][0], zs[u.j][0], xs[u.i][1], zs[u.j][1]);
    const hub = k === 0 && m >= 4 && o.center !== 'none';
    u.s = p.add(hub ? 'hub' : 'room', hub ? 'Core' : `${compass((rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2, p.W, p.L)} Pavilion`, [rect]);
  });
  // a random spanning tree of hallways, grown outwards from the middle block
  const seen = new Set([`${used[0].i},${used[0].j}`]);
  const front = [used[0]];
  while (front.length) {
    const u = front.splice(Math.floor(rand() * Math.min(front.length, 2)), 1)[0];
    const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([di, dj]) => at.get(`${u.i + di},${u.j + dj}`)).filter(v => v && !seen.has(`${v.i},${v.j}`));
    for (let k = nbs.length - 1; k > 0; k--) { const q = Math.floor(rand() * (k + 1)); [nbs[k], nbs[q]] = [nbs[q], nbs[k]]; }
    for (const v of nbs) {
      seen.add(`${v.i},${v.j}`);
      front.push(v);
      const [a, b] = u.i < v.i || u.j < v.j ? [u, v] : [v, u];
      let rect;
      if (a.j === b.j) {             // side by side: the hallway runs east-west
        const [z0, z1] = zs[a.j], w = Math.min(o.corridor, z1 - z0 + 1), zc = Math.floor((z0 + z1 - w + 1) / 2);
        rect = R(xs[a.i][1] + 2, zc, xs[b.i][0] - 2, zc + w - 1);
      } else {
        const [x0, x1] = xs[a.i], w = Math.min(o.corridor, x1 - x0 + 1), xc = Math.floor((x0 + x1 - w + 1) / 2);
        rect = R(xc, zs[a.j][1] + 2, xc + w - 1, zs[b.j][0] - 2);
      }
      if (o.noHalls) continue;      // floating bridges: the ground floor has none
      const across = a.j === b.j ? zs[a.j] : xs[a.i];
      const hall = p.add('corridor', 'Hallway', [rect, ...(o.tunnel ? bayRects(rect, a.j === b.j, across[1] - across[0] + 1) : [])], { bridge: true });
      p.link(a.s, hall, dw(o, a.j === b.j ? rl(rect) : rw(rect)));
      p.link(hall, b.s, dw(o, a.j === b.j ? rl(rect) : rw(rect)));
    }
  }
  p.entranceSides = o.entrances;
  // with no hallways every block is its own building, with its own way in
  if (o.noHalls) { p.doorEach = true; p.noHalls = true; }
  return p;
}

// ---------------------------------------------------------------- wizard towers
// A tall round tower in the middle of the plot, with up to two slimmer turrets beside it, each joined to it
// by a short passage. Every room is made circular, every floor repeats the ground floor so the towers rise
// straight up, and the floors are joined by 3 × 3 spiral stairs. More rooms make more turrets (one per four).
function genTowers(W, L, n, o, rand) {
  const p = new Plan(W, L);
  const odd = v => v - (1 - v % 2);
  const D = odd(clamp(Math.round(Math.min(W, L) * 0.32), 9, 21));          // the main tower's width: slim
  const d = odd(Math.max(7, Math.round(D * 0.6)));                          // a turret's width
  const gap = clamp(o.corridor | 0, 2, 4);                                  // passage length
  let turrets = clamp(Math.round(n / 4), 0, 2);
  while (turrets && D + turrets * (gap + d + 2) + 2 > W) turrets--;
  // mirrored left to right: turrets come in pairs, one each side, so the main tower stays in the middle
  const mx = o.sym && o.sym.includes('x'), mz = o.sym && o.sym.includes('z');
  if (mx && turrets === 1) turrets = D + 2 * (gap + d + 2) + 2 <= W ? 2 : 0;
  // the turrets stand east (and west) of the main tower; with one, the group is centred as a whole
  const span = D + turrets * (gap + 2 + d);
  const x0 = Math.floor((W - span) / 2) + (turrets === 2 ? gap + 2 + d : 0), z0 = Math.floor((L - D) / 2);
  const main = R(x0, z0, x0 + D - 1, z0 + D - 1);
  const ms = p.add('room', 'Wizard Tower', [main]);
  const side = rand() < 0.5;                                                // a turret sits high or low on its side
  const shift = mz ? 0 : (side ? -1 : 1) * Math.floor((D - d) / 4);         // (in the middle when mirrored front to back)
  [1, -1].slice(0, turrets).forEach(dir => {
    const off = Math.floor((D - d) / 2) + shift;
    const tz = z0 + off;
    const tx = dir > 0 ? main.x1 + gap + 2 : main.x0 - gap - 1 - d;
    const t = R(tx, tz, tx + d - 1, tz + d - 1);
    const ts = p.add('room', `${dir > 0 ? 'East' : 'West'} Turret`, [t]);
    const w = Math.min(3, o.corridor | 0 || 3), cz = tz + Math.floor((d - w) / 2);
    const hall = dir > 0 ? R(main.x1 + 2, cz, tx - 2, cz + w - 1) : R(t.x1 + 2, cz, main.x0 - 2, cz + w - 1);
    const hs = p.add('corridor', 'Passage', [hall]);
    p.link(ms, hs, dw(o, w)); p.link(hs, ts, dw(o, w));
  });
  // a hanging turret (upper floors only, o.hang): a smaller round room off the north or south of the main
  // tower, sharing a wall and a doorway with it, with nothing under it
  if (o.hang) {
    const h = odd(Math.max(7, Math.round(D * 0.5))), hx = x0 + Math.floor((D - h) / 2);
    const north = mz || (o.seed & 1) === 0;                                 // mirrored front to back: north, twinned south
    const hz = north ? z0 - 1 - h : main.z1 + 2;
    if (hz >= 1 && hz + h - 1 <= L - 2) {
      const hs = p.add('room', `${north ? 'North' : 'South'} Hanging Turret`, [R(hx, hz, hx + h - 1, hz + h - 1)], { hanging: true });
      p.link(ms, hs, dw(o, 3));
    }
  }
  p.entranceSides = o.entrances;
  return p;
}

// ---------------------------------------------------------------- districts
// Outdoor layouts: separate buildings, each with its own door, standing on outdoor ground (roads,
// sidewalks, yards, lawns, paths, plazas) that the builder paves. ground[] holds a GROUND code for each
// outdoor cell; buildings take their cells back when the plan is rasterized.

export const GROUND = { ROAD: 1, LINE: 2, WALK: 3, YARD: 4, GREEN: 5, PATH: 6, PLAZA: 7, MOAT: 8, WORKS: 9 };   // MOAT: a dry ditch, dug by the builder; WORKS: the yard its storage tanks stand on (yardworks.js)
const G = GROUND;
// paving: no wall stands on it
const KEEP_GROUND = new Set([G.ROAD, G.LINE, G.WALK, G.PATH, G.PLAZA, G.MOAT]);

function district(W, L) {
  const p = new Plan(W, L);
  p.ground = new Uint8Array(W * L);
  p.occ = new Uint8Array(W * L);                 // cells taken by a building or its walls
  p.roads = [];
  p.doorEach = p.noHalls = p.frontDoors = p.noCourts = p.district = true;
  p.entranceSides = [];
  p.bld = 0;
  return p;
}
const gIn = (p, x, z) => x >= 0 && z >= 0 && x < p.W && z < p.L;
function paint(p, r, g, only = null) {
  for (let z = Math.max(0, r.z0); z <= Math.min(p.L - 1, r.z1); z++) for (let x = Math.max(0, r.x0); x <= Math.min(p.W - 1, r.x1); x++) {
    const i = x + z * p.W;
    if (!only || only(p.ground[i])) p.ground[i] = g;
  }
}
function disc(p, cx, cz, rad, g, only = null) {
  for (let z = Math.floor(cz - rad); z <= Math.ceil(cz + rad); z++) for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x++)
    if (gIn(p, x, z) && Math.hypot(x - cx, z - cz) <= rad + 0.3 && (!only || only(p.ground[x + z * p.W]))) p.ground[x + z * p.W] = g;
}
// asphalt plus a sidewalk of wk cells along both long sides; axis 'x' runs east-west. Roads are painted
// together by paveRoads, so crossings stay clear of sidewalks and centre lines.
const road = (p, r, axis, wk = 1, line = true) => { if (valid(r)) p.roads.push({ r, axis, wk, line }); };
// plain asphalt between sidewalks (no centre line: road markings are only the parking bays)
function paveRoads(p) {
  const asphalt = ({ r, axis, wk }) => axis === 'x' ? R(r.x0, r.z0 + wk, r.x1, r.z1 - wk) : R(r.x0 + wk, r.z0, r.x1 - wk, r.z1);
  for (const rd of p.roads) paint(p, rd.r, G.WALK, g => g !== G.ROAD && g !== G.LINE);
  for (const rd of p.roads) paint(p, asphalt(rd), G.ROAD);
}
// a parking lot: asphalt with painted bays in rows along its long side
function lot(p, r) {
  paint(p, r, G.ROAD);
  const horiz = rw(r) >= rl(r), depth = horiz ? rl(r) : rw(r), len = horiz ? rw(r) : rl(r);
  if (depth < 7 || len < 4) return;
  const rows = depth >= 14 ? [0, depth - 5] : [0];
  for (const o0 of rows) for (let t = 1; t < len - 1; t += 3) for (let d = 0; d < 4; d++) {
    const off = o0 === 0 ? d : depth - 1 - d;
    if (horiz) paint(p, R(r.x0 + t, r.z0 + off, r.x0 + t, r.z0 + off), G.LINE); else paint(p, R(r.x0 + off, r.z0 + t, r.x0 + off, r.z0 + t), G.LINE);
  }
}
// a park: lawn crossed by paths, with a paved square in the middle
function park(p, r) {
  paint(p, r, G.GREEN);
  const cx = (r.x0 + r.x1) >> 1, cz = (r.z0 + r.z1) >> 1;
  paint(p, R(cx - 1, r.z0, cx, r.z1), G.PATH); paint(p, R(r.x0, cz - 1, r.x1, cz), G.PATH);
  if (rw(r) >= 9 && rl(r) >= 9) paint(p, R(cx - 2, cz - 2, cx + 2, cz + 2), G.PLAZA);
}
// the interior rect r, with its walls and m more cells around them, is inside the grid, clear of other
// buildings and on open ground (lawn and yard may be built over, paving may not)
function canBuild(p, r, m = 1) {
  if (r.x0 < 1 || r.z0 < 1 || r.x1 > p.W - 2 || r.z1 > p.L - 2 || rw(r) < 5 || rl(r) < 5) return false;
  for (let z = r.z0 - 1 - m; z <= r.z1 + 1 + m; z++) for (let x = r.x0 - 1 - m; x <= r.x1 + 1 + m; x++) {
    if (!gIn(p, x, z)) continue;
    const i = x + z * p.W;
    if (p.occ[i]) return false;
    const wall = x >= r.x0 - 1 && x <= r.x1 + 1 && z >= r.z0 - 1 && z <= r.z1 + 1;
    if (wall && p.ground[i] && p.ground[i] !== G.GREEN && p.ground[i] !== G.YARD && p.ground[i] !== G.WORKS) return false;
  }
  return true;
}
// One building: interior rect r, split side by side along its front into rooms. The largest room has the
// door, on side `front`, and the others open off their neighbours. opt: names (main first, then the
// others), parts (most rooms), office (a small room at one end instead), doorWidth.
function building(p, r, front, rand, o, opt = {}) {
  if (!canBuild(p, r, 0)) return null;
  const along = front === 'N' || front === 'S' ? 'x' : 'z';
  const len = along === 'x' ? rw(r) : rl(r);
  let lens;
  if (opt.office && len >= 18) { const ow = 5 + Math.floor(rand() * 3); lens = rand() < 0.5 ? [len - ow - 1, ow] : [ow, len - ow - 1]; }
  else {
    let k = Math.max(1, Math.min(opt.parts ?? 2, Math.floor((len + 1) / 6)));
    k = 1 + Math.floor(rand() * k);
    lens = k > 1 ? splitLen(len, k, rand, 0.35) : [len];
    if (lens.some(v => v < 5)) lens = [len];
    // mirrored: the main room in the middle with two alike beside it, or one room
    if (opt.mirrored && lens.length > 1) { const e = Math.min(...lens), m = len - 2 - 2 * e; lens = m >= e ? [e, m, e] : [len];
      // (a keep split in two: a smaller room on each side instead, where they fit)
      const s = Math.floor((len - 2) * 0.28); if (opt.trio && lens.length === 1 && s >= 5) lens = [s, len - 2 - 2 * s, s]; }
    // with floors to join, the room with the door keeps a wall long enough for the stairs
    const deep = along === 'x' ? rl(r) : rw(r);
    if (o.run && lens.length > 1 && (Math.max(Math.max(...lens), deep) < o.run || o.deep && Math.max(...lens) < o.deep)) lens = [len];
  }
  const bld = ++p.bld, names = opt.names || ['Building'];
  const main = opt.mirrored && lens.length === 3 ? 1 : lens.indexOf(Math.max(...lens));
  const spaces = [];
  let t = along === 'x' ? r.x0 : r.z0, other = 0;
  for (let k = 0; k < lens.length; k++) {
    const rect = along === 'x' ? R(t, r.z0, t + lens[k] - 1, r.z1) : R(r.x0, t, r.x1, t + lens[k] - 1);
    const name = k === main ? names[0] : names[1 + (other++ % Math.max(1, names.length - 1))] || names[0];
    spaces.push(p.add('room', name, [rect], { bld, ...(k === main ? { door: [front], doorWidth: opt.doorWidth } : {}) }));
    t += lens[k] + 1;
  }
  for (let k = 1; k < spaces.length; k++) p.link(spaces[k - 1], spaces[k], dw(o, along === 'x' ? rl(r) : rw(r)));
  for (let z = r.z0 - 1; z <= r.z1 + 1; z++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) if (gIn(p, x, z)) p.occ[x + z * p.W] = 1;
  return spaces[main];
}
// split [a, b] into m runs of at least min, gap cells apart; fewer runs when they do not fit
function runs(a, b, m, gap, min, rand) {
  const len = b - a + 1;
  m = Math.max(0, Math.min(m, Math.floor((len + gap) / (min + gap))));
  if (!m) return [];
  const free = len - gap * (m - 1), w = [];
  for (let i = 0; i < m; i++) w.push(1 + (rand() * 2 - 1) * 0.3);
  const sum = w.reduce((s, v) => s + v, 0);
  let parts = w.map(v => Math.max(min, Math.floor(free * v / sum)));
  let left = free - parts.reduce((s, v) => s + v, 0);
  for (let i = 0; left > 0; i = (i + 1) % m, left--) parts[i]++;
  while (left < 0) { const i = parts.indexOf(Math.max(...parts)); parts[i]--; left++; }
  const out = [];
  for (let i = 0, s = a; i < m; i++) { out.push([s, s + parts[i] - 1]); s += parts[i] + gap; }
  return out;
}
const roadW = o => clamp(o.corridor + 1, 4, 9);  // asphalt width, from the corridor setting
const pick = (a, rand) => a[Math.floor(rand() * a.length)];
// rect in road-aligned coordinates (u along the roads, v across) to x/z
const uv = (horiz, u0, v0, u1, v1) => horiz ? R(u0, v0, u1, v1) : R(v0, u0, v1, u1);
const sideOf = (horiz, towardLowV) => horiz ? (towardLowV ? 'N' : 'S') : (towardLowV ? 'W' : 'E');

// Warehouse district: long warehouses in rows facing service roads, each with a concrete loading yard
// in front and wide loading doors; back-to-back rows share an alley, and a cross road links the roads.
// Mirrored, it is laid out from the middle: pairs of rows on either side of a road, and the cross road in the
// middle too (copying one half over the other would leave two roads side by side, and none to join them).
function genWarehouse(W, L, n, o, rand) {
  const p = district(W, L);
  const horiz = W >= L, U = horiz ? W : L, V = horiz ? L : W;
  const RD = roadW(o) + 2, ALLEY = 3, sym = o.sym || [], symU = sym.includes(horiz ? 'x' : 'z') && U >= 2 * 14 + RD, symV = sym.includes(horiz ? 'z' : 'x');
  let D = clamp(Math.round(V * 0.16), 7, 14), YD = 4 + Math.floor(rand() * 3);
  // the cross road at one end, or in the middle
  const cw = symU ? RD + (U - RD) % 2 : RD, east = rand() < 0.5, c0 = symU ? (U - cw) / 2 : east ? U - cw : 0;
  road(p, uv(horiz, c0, 0, c0 + cw - 1, V - 1), horiz ? 'z' : 'x');
  const ua = symU || east ? 1 : cw + 1, ub = symU || !east ? U - 2 : U - cw - 2;
  const rows = [];                                 // { v0, v1, front }
  let v = 1;
  let AL = ALLEY, room = V - 2;                    // (AL: the strip between two pairs of rows, back to back)
  const used = (k, d, y) => k * (2 * d + 2 + 2 * y + RD) + (k - 1) * (AL + 2) + 1;
  // (one not mirrored is laid out so too where the rows would leave a wide strip of the plot empty)
  const whole = Math.floor((room + ALLEY + 1) / (2 * D + 2 + 2 * YD + RD + ALLEY + 2)), end = whole ? used(whole, D, YD) + ALLEY + 2 : 1, empty = whole > 0 && end + D + YD + RD > V - 1 && V - end > 9;
  let pairs = 0; while ((symV || empty) && used(pairs + 1, o.run && pairs ? 11 : 8, 4) <= room) pairs++;
  if (pairs && o.water) {
    // with water, lawns wide enough for a canal: between the pairs, or along both edges of a single one (where
    // there is no room for them, a district of one floor that is not mirrored keeps the strip left over)
    const least = o.run ? 11 : 8, dry = !symV && !o.run;
    if (pairs > 1) { AL = 10; if (used(pairs, least, 4) > room) { AL = ALLEY; if (dry) pairs = 0; } }
    else if (used(1, least, 4) + 22 <= room) room -= 22; else if (dry) pairs = 0;
  }
  if (pairs) {
    // as deep as fits, then the yards wider; what is left over lies along the two edges
    D = 8; YD = 4;
    while (D < 16 && used(pairs, D + 1, YD) <= room) D++;
    while (YD < 8 && used(pairs, D, YD + 1) <= room) YD++;
    const lay = v0 => {                              // a pair of rows from v0 on: the road between their yards
      const rv = v0 + D + 1 + YD, r1 = pairs % 2 && 2 * rv + RD >= V - 1 && 2 * rv + RD <= V + 1 ? V - 1 - rv : rv + RD - 1;
      road(p, uv(horiz, 0, rv, U - 1, r1), horiz ? 'x' : 'z');
      paint(p, uv(horiz, ua - 1, v0 + D + 1, ub + 1, rv - 1), G.YARD);
      paint(p, uv(horiz, ua - 1, r1 + 1, ub + 1, r1 + YD), G.YARD);
      rows.push({ v0, v1: v0 + D - 1, front: sideOf(horiz, false) }, { v0: r1 + YD + 2, v1: r1 + YD + 1 + D, front: sideOf(horiz, true) });
    };
    const unit = 2 * D + 2 + 2 * YD + RD, step = unit + AL + 2, half = pairs >> 1;
    // (from the middle: a road where their number is odd, an alley where it is even; a block wider where that keeps it in the middle)
    const first = pairs % 2 ? Math.floor((V - unit) / 2) : Math.floor((V - AL) / 2) - 1 - unit;
    // (in a mirrored one the other half is the mirror image)
    for (let k = pairs % 2 ? -half : 1 - half; k <= (symV ? 0 : half); k++) lay(first + k * step);
  }
  for (let guard = 0; guard < 20 && !pairs; guard++) {
    const need2 = D + 1 + YD + RD + YD + 1 + D;
    if (v + need2 - 1 <= V - 2) {
      const rv = v + D + 1 + YD;
      road(p, uv(horiz, 0, rv, U - 1, rv + RD - 1), horiz ? 'x' : 'z');
      paint(p, uv(horiz, ua - 1, v + D + 1, ub + 1, rv - 1), G.YARD);
      paint(p, uv(horiz, ua - 1, rv + RD, ub + 1, rv + RD + YD - 1), G.YARD);
      rows.push({ v0: v, v1: v + D - 1, front: sideOf(horiz, false) }, { v0: rv + RD + YD + 1, v1: rv + RD + YD + D, front: sideOf(horiz, true) });
      v += need2 + 1 + ALLEY + 1;
      continue;
    }
    const need1 = D + 1 + YD + RD;
    if (v + need1 - 1 <= V - 1) {
      const rv = v + D + 1 + YD;
      road(p, uv(horiz, 0, rv, U - 1, Math.min(V - 1, rv + RD - 1)), horiz ? 'x' : 'z');
      paint(p, uv(horiz, ua - 1, v + D + 1, ub + 1, rv - 1), G.YARD);
      rows.push({ v0: v, v1: v + D - 1, front: sideOf(horiz, false) });
    } else if (!rows.length && D > 5) { D--; continue; }
    break;
  }
  const per = Math.max(1, Math.round(n / Math.max(1, rows.length)));
  const spans = () => { if (!symU) return runs(ua, ub, per, 4, 9, rand); const near = runs(1, c0 - 2, Math.max(1, Math.round(per / 2)), 4, 9, rand); return [...near, ...near.map(([a, b]) => [U - 1 - b, U - 1 - a]).reverse()]; };
  for (const row of rows) for (const [a, b] of spans())
    building(p, uv(horiz, a, row.v0, b, row.v1), row.front, rand, o, { office: true, names: ['Warehouse', 'Office'], doorWidth: clamp(Math.max(o.door, 4), 2, 6) });
  paveRoads(p);
  return p;
}

// Industrial zone: a wide main road with plots on both sides. Each plot has a factory hall (control
// room, assembly, storage...) behind a gravel yard on the road, a storage yard behind, and spur roads
// between some plots run back from the main road.
function genIndustrial(W, L, n, o, rand) {
  const p = district(W, L);
  const horiz = W >= L, U = horiz ? W : L, V = horiz ? L : W;
  const RD = roadW(o) + 4, SP = roadW(o);
  const two = V >= 2 * 16 + RD + 2;
  const r0 = two ? Math.floor((V - RD) / 2) : V - RD - 1;
  road(p, uv(horiz, 0, r0, U - 1, r0 + RD - 1), horiz ? 'x' : 'z', 2);
  const sides = two ? [[1, r0 - 1, false], [r0 + RD, V - 2, true]] : [[1, r0 - 1, false]];
  const plots = Math.max(1, Math.round(n / sides.length / 1.5));
  for (const [s0, s1, far] of sides) {
    // plots along the road, with a spur road after every other plot
    const spans = runs(1, U - 2, plots, SP + 2, 14, rand);
    spans.forEach(([a, b], k) => {
      if (k < spans.length - 1 && k % 2 === 0) { const sa = b + 2; road(p, far ? uv(horiz, sa, r0 + RD, sa + SP - 1, V - 1) : uv(horiz, sa, 0, sa + SP - 1, r0 - 1), horiz ? 'z' : 'x', 0, false); }
      const depth = s1 - s0 + 1, yd = 4 + Math.floor(rand() * 4);
      const bd = clamp(Math.floor((depth - yd - 2) * (0.6 + rand() * 0.35)), 6, 22);
      // nearest the road first: yard, then the hall, then a storage yard
      const yv0 = far ? s0 : s1 - yd + 1, yv1 = far ? s0 + yd - 1 : s1;
      paint(p, uv(horiz, a, yv0, b, yv1), G.YARD);
      const hv0 = far ? yv1 + 2 : yv0 - 1 - bd, hv1 = hv0 + bd - 1;
      const twin = b - a + 1 >= 26 && rand() < 0.4;
      const fr = sideOf(horiz, far);
      for (const [x0, x1] of twin ? runs(a + 1, b - 1, 2, 4, 9, rand) : [[a + 1, b - 1]])
        building(p, uv(horiz, x0, hv0, x1, hv1), fr, rand, o, twin ? { names: ['Workshop', 'Store'] } : { parts: 3, names: ['Factory Hall', 'Control Room', 'Assembly', 'Storage', 'Boiler House'] });
      const bv0 = far ? hv1 + 2 : s0, bv1 = far ? s1 : hv0 - 2;
      if (bv1 - bv0 >= 3) paint(p, uv(horiz, a, bv0, b, bv1), G.YARD);
    });
  }
  paveRoads(p);
  return p;
}

// Factory campus: a works laid out as one. A main road from side to side and a cross road from it; the great hall on the deeper side behind its loading
// yard, and beyond the cross road the tank yard with its pump house; over the road the offices on a lawn, and the power house with its own yard.
// A large one has more of them, a main road for each, along the same cross road
function genCampus(W, L, n, o, rand) {
  const p = district(W, L), horiz = W >= L, U = horiz ? W : L, V = horiz ? L : W, RD = roadW(o) + 2, sym = o.sym || [], symU = sym.includes(horiz ? 'x' : 'z'), symV = sym.includes(horiz ? 'z' : 'x');
  const rect = (u0, v0, u1, v1) => uv(horiz, u0, v0, u1, v1), put = (u0, v0, u1, v1, front, names, opt = {}) => u1 - u0 >= 6 && v1 - v0 >= 6 ? building(p, rect(u0, v0, u1, v1), front, rand, o, { names, ...opt }) : null, door = clamp(Math.max(o.door, 4), 2, 6);
  // (mirrored along the main road, the cross road is in the middle and the half kept holds one of everything)
  const cw = symU ? RD + (U - RD) % 2 : RD, c0 = symU ? (U - cw) / 2 : Math.round((U - cw) * (U < 90 ? 0.58 : 0.62)), halves = symU ? [[1, c0 - 2], [c0 + cw + 1, U - 2]] : [[1, c0 - 2], [c0 + cw + 1, U - 2]];
  let m = clamp(Math.round(V / 88), 1, 3); if (symV) m = V >= 104 ? 2 : 1;
  const one = symV && m === 1, size = Math.floor(V / m);
  road(p, rect(c0, 0, c0 + cw - 1, V - 1), horiz ? 'z' : 'x');
  let extra = 0; const more = ['Assembly Hall', 'Foundry Hall'], side = [['Office Block', 'Reception', 'Drawing Office'], ['Laboratory', 'Archive', 'Meeting Room'], ['Canteen', 'Kitchen', 'Lockers']];
  for (let k = 0; k < m; k++) {
    const a = k * size, b = k === m - 1 ? V - 1 : a + size - 1, long = b - a + 1, turned = symV ? k === 1 : k % 2 === 1;
    // from its deep end: T(t) is t blocks in from there
    const rw1 = one ? RD + (V - RD) % 2 : RD, small = one ? (long - rw1) / 2 : clamp(Math.round(long * 0.34), 14, 30), r = long - small - rw1, span = (t0, t1) => turned ? [b - t1, b - t0] : [a + t0, a + t1], at = (u0, t0, u1, t1) => { const [x, y] = span(t0, t1); return [u0, x, u1, y]; }, toRoad = sideOf(horiz, turned), back = sideOf(horiz, !turned);
    road(p, rect(...at(0, r, U - 1, r + rw1 - 1)), horiz ? 'x' : 'z', 1);
    const yd = clamp(Math.round(r * 0.14), 3, 7), hall = (u0, u1, names) => {
      paint(p, rect(...at(u0 - 1, 0, u1 + 1, r - 1)), G.YARD); const d = Math.min(r - yd - 2, 56);
      // (a hall deeper than it can be lit and roofed leaves a yard behind it)
      put(...at(u0, r - yd - 1 - d, u1, r - yd - 2), toRoad, names, { parts: 1, doorWidth: door });
    };
    const tanks = (u0, u1) => {                       // the tank yard, its pump house by the road
      paint(p, rect(...at(u0 - 1, 0, u1 + 1, r - 1)), G.WORKS); const w = Math.min(u1 - u0 + 1, 13), d = clamp(Math.round(r * 0.3), 7, 11); if (r - d - 4 >= 8) put(...at(u0, r - 3 - d, u0 + w - 1, r - 4), toRoad, [one ? 'Power House' : 'Pump House'], { parts: 1 });
    };
    const offices = (u0, u1, t0, t1, front, names) => { paint(p, rect(...at(u0 - 1, t0, u1 + 1, t1)), G.GREEN); const lawn = Math.min(4, Math.max(2, t1 - t0 - 10)); put(...(front === back ? at(u0, t0 + lawn + 1, u1, t1 - 1) : at(u0, t0 + 1, u1, t1 - lawn - 1)), front, names, { parts: 3 }); };
    const power = (u0, u1, t0, t1, front) => { paint(p, rect(...at(u0 - 1, t0, u1 + 1, t1)), G.YARD); put(...(front === back ? at(u0, t0 + 4, u1, t1 - 1) : at(u0, t0 + 1, u1, t1 - 4)), front, ['Power House', 'Boiler House'], { parts: 2, doorWidth: door }); };
    const s0 = r + rw1, s1 = long - (symV && !one ? 4 : 1), name = k && !symV ? [more[(k - 1) % 2]] : ['Factory Hall'];
    halves.forEach(([u0, u1], h) => {
      const w = u1 - u0 + 1, cut = Math.round(w * 0.62), ends = h ? [[u1 - cut + 1, u1], [u0, u1 - cut - 2]] : [[u0, u0 + cut - 1], [u0 + cut + 2, u1]];
      // (in a mirrored one each half has it all, the hall at the outer end)
      if (symU) { if (w >= 30) { hall(...ends[0], name); tanks(...ends[1]); } else hall(u0, u1, name); } else if (!h) hall(u0, u1, name); else tanks(u0, u1);
      if (symU || one) { if (w >= 24) { offices(...ends[0], s0, s1, back, side[0]); power(...ends[1], s0, s1, back); } else if (h) power(u0, u1, s0, s1, back); else offices(u0, u1, s0, s1, back, side[0]); return; }
      if (h) return power(u0, u1, s0, s1, back);
      const many = clamp(Math.round(n / m) - 3, 1, Math.max(1, Math.floor(w / 24))); for (const [x, y] of runs(u0, u1, many, 4, 12, rand)) offices(x, y, s0, s1, back, side[extra++ % 3]);
    });
  }
  paveRoads(p);
  return p;
}

// Cityscape: a street grid with sidewalks and centre lines. Each block holds one to four buildings with
// alleys between them, or is a parking lot, a park or a paved plaza.
function genCity(W, L, n, o, rand) {
  const p = district(W, L);
  const RD = roadW(o) + 2;
  const fit = len => { let best = 1; for (let c = 1; c < 12; c++) { const b = (len - (c + 1) * RD) / c; if (b >= 15) best = c; } return best; };
  // (mirrored: the blocks the same from both ends, so no two streets run side by side in the middle)
  const lines = (len, c, ax) => {
    const rs = runs(RD, len - RD - 1, c, RD, 12, rand), k = rs.length;
    if (!o.sym?.includes(ax) || k < 2) return rs;
    const near = [];
    for (let i = 0, at = RD; i < k >> 1; i++) { const w = (rs[i][1] - rs[i][0] + rs[k - 1 - i][1] - rs[k - 1 - i][0] + 2) >> 1; near.push([at, at + w - 1]); at += w + RD; }
    const far = near.map(([a, b]) => [len - 1 - b, len - 1 - a]).reverse(), e = near[near.length - 1][1] + RD + 1;
    return [...near, ...(k % 2 ? [[e, len - 1 - e]] : []), ...far];
  };
  const xs = lines(W, fit(W), 'x'), zs = lines(L, fit(L), 'z');
  // streets round every block
  const between = (list, len) => [[0, RD - 1], ...list.map(([, b], i) => [b + 1, i + 1 < list.length ? list[i + 1][0] - 1 : Math.min(len - 1, b + RD)])], xr = between(xs, W), zr = between(zs, L);
  for (const [a, b] of xr) road(p, R(a, 0, Math.min(W - 1, b), L - 1), 'z');
  for (const [a, b] of zr) road(p, R(0, a, W - 1, Math.min(L - 1, b)), 'x');
  const blocks = [];
  for (const [z0, z1] of zs) for (const [x0, x1] of xs) blocks.push({ x0, z0, x1, z1 });
  // uses: mostly buildings, enough of them for the rooms asked for; a few lots, parks and plazas
  const order = blocks.map((b, i) => ({ b, d: Math.hypot((b.x0 + b.x1) / 2 - W / 2, (b.z0 + b.z1) / 2 - L / 2) + rand() * 4 })).sort((a, b) => a.d - b.d);
  let built = 0, blocksBuilt = 0;
  order.forEach(({ b }, k) => {
    const want = n - built, roll = rand();
    // at least every other block holds buildings, so a small city is not all parks and parking
    const use = k === 0 || want > 0 && roll < 0.68 || blocksBuilt < Math.ceil((k + 1) / 2) ? 'build' : roll < 0.8 ? 'lot' : roll < 0.93 ? 'park' : 'plaza';
    if (use === 'lot') return lot(p, b);
    if (use === 'park') return park(p, b);
    if (use === 'plaza') { paint(p, b, G.PLAZA); return; }
    blocksBuilt++;
    const inner = R(b.x0 + 1, b.z0 + 1, b.x1 - 1, b.z1 - 1);
    const cs = runs(inner.x0, inner.x1, rw(inner) >= 26 && rand() < 0.7 ? 2 : 1, 4, 9, rand);
    const rs = runs(inner.z0, inner.z1, rl(inner) >= 26 && rand() < 0.7 ? 2 : 1, 4, 9, rand);
    for (const [z0, z1] of rs) for (const [x0, x1] of cs) {
      // the front faces a street: one of the sides on the edge of the block
      const fronts = [z0 === inner.z0 && 'N', z1 === inner.z1 && 'S', x0 === inner.x0 && 'W', x1 === inner.x1 && 'E'].filter(Boolean);
      const r = R(x0, z0, x1, z1);
      if (building(p, r, pick(fronts, rand), rand, o, { parts: 3, names: [pick(['Tower', 'Office Block', 'Apartments', 'Department Store', 'Hotel'], rand), 'Lobby', 'Shop', 'Cafe', 'Office'] })) built++;
    }
    paint(p, b, G.WALK, g => !g);                  // alleys between the buildings are paved
  });
  paveRoads(p);
  return p;
}

// a path of width w along axis-aligned segments through pts
function stroke(p, pts, w, g) {
  const h = (w - 1) >> 1;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    paint(p, R(Math.min(ax, bx) - h, Math.min(az, bz) - h, Math.max(ax, bx) - h + w - 1, Math.max(az, bz) - h + w - 1), g);
  }
}
// cottages along a path: every few cells, try a house on each side, its door facing the path
function lineHouses(p, path, w, rand, o, count, opt) {
  let placed = 0;
  for (let i = 1; i < path.length && placed < count; i++) {
    const [ax, az] = path[i - 1], [bx, bz] = path[i];
    const horiz = az === bz, len = Math.abs(horiz ? bx - ax : bz - az), dir = Math.sign(horiz ? bx - ax : bz - az);
    const h = (w - 1) >> 1;
    for (let t = 3; t < len - 3 && placed < count; t += opt.step()) {
      const cx = horiz ? ax + dir * t : ax, cz = horiz ? az : az + dir * t;
      for (const side of rand() < 0.5 ? [-1, 1] : [1, -1]) {
        const fw = Math.max(opt.width(), o.run), d = Math.max(opt.depth(), o.deep), set = opt.setback;
        let r, front;
        if (horiz) {
          const zEdge = side < 0 ? cz - h - 1 - set - 1 : cz - h + w + set + 1;
          r = side < 0 ? R(cx - (fw >> 1), zEdge - d + 1, cx - (fw >> 1) + fw - 1, zEdge) : R(cx - (fw >> 1), zEdge, cx - (fw >> 1) + fw - 1, zEdge + d - 1);
          front = side < 0 ? 'S' : 'N';
        } else {
          const xEdge = side < 0 ? cx - h - 1 - set - 1 : cx - h + w + set + 1;
          r = side < 0 ? R(xEdge - d + 1, cz - (fw >> 1), xEdge, cz - (fw >> 1) + fw - 1) : R(xEdge, cz - (fw >> 1), xEdge + d - 1, cz - (fw >> 1) + fw - 1);
          front = side < 0 ? 'E' : 'W';
        }
        if (!canBuild(p, r, 1)) continue;
        const s = building(p, r, front, rand, o, opt.build());
        if (!s) continue;
        placed++;
        if (opt.yard) opt.yard(r, front, s.rects[0]);
        break;
      }
    }
  }
  return placed;
}

// Village: a green with a well in the middle, a hall facing it, and dirt paths wandering out to the
// edges with cottages along them, each with a garden behind.
function genVillage(W, L, n, o, rand) {
  const p = district(W, L);
  const cx = W >> 1, cz = L >> 1, gr = clamp(Math.round(Math.min(W, L) * 0.1), 4, 10);
  disc(p, cx, cz, gr + 2, G.PATH);
  disc(p, cx, cz, gr, G.GREEN);
  disc(p, cx, cz, 1.5, G.PLAZA);
  // paths out to each edge, with a jog part way
  const paths = [];
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const end = dx ? (dx > 0 ? W - 1 : 0) : (dz > 0 ? L - 1 : 0);
    const start = dx ? cx + dx * (gr + 1) : cz + dz * (gr + 1);
    const mid = Math.round(start + (end - start) * (0.35 + rand() * 0.3)), jog = Math.round((rand() * 2 - 1) * Math.min(W, L) * 0.12);
    const pts = dx ? [[start, cz], [mid, cz], [mid, cz + jog], [end, cz + jog]] : [[cx, start], [cx, mid], [cx + jog, mid], [cx + jog, end]];
    stroke(p, pts, 3, G.PATH);
    paths.push(pts);
  }
  // the hall, on the green's north side
  const hw = Math.max(clamp(Math.round(gr * 1.6), 7, 15), o.run), hd = Math.max(clamp(Math.round(gr * 0.9), 5, 9), o.deep);
  const hz1 = cz - gr - 4;
  building(p, R(cx - (hw >> 1) - (hw >> 2) - 3, hz1 - hd + 1, cx - (hw >> 1) - (hw >> 2) - 3 + hw - 1, hz1), 'S', rand, o, { parts: 2, names: ['Village Hall', 'Kitchen'] }) ||
    building(p, R(cx + 4, hz1 - hd + 1, cx + 3 + hw, hz1), 'S', rand, o, { parts: 2, names: ['Village Hall', 'Kitchen'] });
  const garden = (r, front) => {
    const back = { N: R(r.x0, r.z1 + 2, r.x1, r.z1 + 4), S: R(r.x0, r.z0 - 4, r.x1, r.z0 - 2), W: R(r.x1 + 2, r.z0, r.x1 + 4, r.z1), E: R(r.x0 - 4, r.z0, r.x0 - 2, r.z1) }[front];
    paint(p, back, G.GREEN, g => !g);
  };
  const per = Math.max(2, Math.ceil((n - 1) / paths.length) + 1);
  for (const pts of paths) lineHouses(p, pts, 3, rand, o, per, {
    step: () => 7 + Math.floor(rand() * 4), width: () => 5 + Math.floor(rand() * 4), depth: () => 5 + Math.floor(rand() * 3), setback: 1,
    build: () => ({ parts: 2, names: [pick(['Cottage', 'House', 'Smithy', 'Bakery', 'Inn', 'Workshop'], rand), 'Bedroom', 'Store'] }), yard: garden });
  paveRoads(p);
  return p;
}

// Town square: a paved square in the middle with a market hall, streets leaving from the middle of each
// side, and rows of buildings facing the square and the streets, with gardens behind.
function genTown(W, L, n, o, rand) {
  const p = district(W, L);
  // (tunnels in place of the streets need room between the houses: tw wide, and walls)
  const tw = clamp(o.corridor, 3, 5), RD = o.streets ? Math.max(roadW(o) + 2, tw + 3) : roadW(o) + 2, away = o.streets ? tw + 7 : 2;
  paint(p, R(0, 0, W - 1, L - 1), G.GREEN);         // gardens wherever nothing else goes
  const sw = Math.max(11, Math.round(W * (W < 70 ? 0.28 : 0.34))), sl = Math.max(11, Math.round(L * (L < 70 ? 0.28 : 0.34)));
  const px0 = (W - sw) >> 1, pz0 = (L - sl) >> 1, px1 = px0 + sw - 1, pz1 = pz0 + sl - 1;
  const nx0 = (W - RD) >> 1, nz0 = (L - RD) >> 1;
  road(p, R(nx0, 0, nx0 + RD - 1, pz0 - 1), 'z'); road(p, R(nx0, pz1 + 1, nx0 + RD - 1, L - 1), 'z');
  road(p, R(0, nz0, px0 - 1, nz0 + RD - 1), 'x'); road(p, R(px1 + 1, nz0, W - 1, nz0 + RD - 1), 'x');
  paveRoads(p);
  if (sw >= 25 && sl >= 25) building(p, R(px0 + 8, pz0 + 8, px1 - 8, pz1 - 8), rand() < 0.5 ? 'N' : 'S', rand, o, { parts: 1, names: ['Market Hall'] });
  p.square = true;                                  // (tunnels go round it: streets.js)
  paint(p, R(px0, pz0, px1, pz1), G.PLAZA);        // (after the hall, which may not stand on paving)
  const D = Math.max(clamp(Math.round(Math.min(W, L) * 0.09), 6, 10), o.deep);
  const names = () => ({ parts: 2, names: [pick(['Town Hall', 'Shop', 'Tavern', 'Bank', 'Guildhall', 'Townhouse', 'Library'], rand), 'Back Room', 'Store'] });
  const row = (a, b, v0, v1, front, axis) => { for (const [s, e] of runs(a, b, Math.max(1, Math.round((b - a + 1) / Math.max(11, o.run + 2))), 3, Math.max(6, o.run), rand))
    building(p, axis === 'x' ? R(s, v0, e, v1) : R(v0, s, v1, e), front, rand, o, names()); };
  // facing the square, either side of each street (the north and south rows wrap round its corners)
  row(px0 - 1 - D, nx0 - 2, pz0 - 1 - D, pz0 - 2, 'S', 'x'); row(nx0 + RD + 1, px1 + 1 + D, pz0 - 1 - D, pz0 - 2, 'S', 'x');
  row(px0 - 1 - D, nx0 - 2, pz1 + 2, pz1 + 1 + D, 'N', 'x'); row(nx0 + RD + 1, px1 + 1 + D, pz1 + 2, pz1 + 1 + D, 'N', 'x');
  row(pz0 + away, nz0 - 2, px0 - 1 - D, px0 - 2, 'E', 'z'); row(nz0 + RD + 1, pz1 - away, px0 - 1 - D, px0 - 2, 'E', 'z');
  row(pz0 + away, nz0 - 2, px1 + 2, px1 + 1 + D, 'W', 'z'); row(nz0 + RD + 1, pz1 - away, px1 + 2, px1 + 1 + D, 'W', 'z');
  // along the streets, out to the edges
  row(1, pz0 - D - 4, nx0 - 1 - D, nx0 - 2, 'E', 'z'); row(1, pz0 - D - 4, nx0 + RD + 1, nx0 + RD + D, 'W', 'z');
  row(pz1 + D + 4, L - 2, nx0 - 1 - D, nx0 - 2, 'E', 'z'); row(pz1 + D + 4, L - 2, nx0 + RD + 1, nx0 + RD + D, 'W', 'z');
  row(1, px0 - D - 4, nz0 - 1 - D, nz0 - 2, 'S', 'x'); row(1, px0 - D - 4, nz0 + RD + 1, nz0 + RD + D, 'N', 'x');
  row(px1 + D + 4, W - 2, nz0 - 1 - D, nz0 - 2, 'S', 'x'); row(px1 + D + 4, W - 2, nz0 + RD + 1, nz0 + RD + D, 'N', 'x');
  return p;
}

// Suburb: a main road with cul-de-sacs off both sides, each ending in a turning circle. Houses line the
// streets behind front lawns, with a driveway from the street to the front door.
function genSuburb(W, L, n, o, rand) {
  const p = district(W, L);
  const horiz = W >= L, U = horiz ? W : L, V = horiz ? L : W;
  const RD = roadW(o) + 2, SW = roadW(o);
  const r0 = (V - RD) >> 1;
  road(p, uv(horiz, 0, r0, U - 1, r0 + RD - 1), horiz ? 'x' : 'z');
  const streets = [[horiz ? [0, r0 - 1] : [r0 - 1, 0], horiz ? [U - 1, r0 - 1] : [r0 - 1, U - 1]], [horiz ? [0, r0 + RD] : [r0 + RD, 0], horiz ? [U - 1, r0 + RD] : [r0 + RD, U - 1]]];
  const lanes = [];
  const gap = 30 + Math.floor(rand() * 6);
  for (let u = 14 + Math.floor(rand() * 6), k = 0; u < U - 14; u += gap, k++) for (const up of [true, false]) {
    if ((k + (up ? 0 : 1)) % 2 && V < 70) continue;
    const reach = up ? r0 - 1 : V - 1 - (r0 + RD), endV = up ? 6 : V - 7;
    if (reach < 22) continue;
    const a = up ? endV : r0 + RD, b = up ? r0 - 1 : endV;
    road(p, uv(horiz, u, a, u + SW - 1, b), horiz ? 'z' : 'x', 0, false);
    const cu = u + (SW >> 1), cv = endV;
    lanes.push({ cu, cv, up, a, b });
    const [cx, cz] = horiz ? [cu, cv] : [cv, cu];
    disc(p, cx, cz, 4.5, G.ROAD);
  }
  paveRoads(p);
  for (const l of lanes) { const [cx, cz] = horiz ? [l.cu, l.cv] : [l.cv, l.cu]; disc(p, cx, cz, 4.5, G.ROAD); disc(p, cx, cz, 1, G.GREEN); }
  // lawns and driveways: the lawn fills the setback, the driveway runs from the street to the door
  const yard = (r, front, dr = r) => {
    const lawn = { N: R(r.x0 - 1, r.z0 - 3, r.x1 + 1, r.z0 - 2), S: R(r.x0 - 1, r.z1 + 2, r.x1 + 1, r.z1 + 3), W: R(r.x0 - 3, r.z0 - 1, r.x0 - 2, r.z1 + 1), E: R(r.x1 + 2, r.z0 - 1, r.x1 + 3, r.z1 + 1) }[front];
    paint(p, lawn, G.GREEN, g => !g);
    const w = Math.min(dw(o, o.corridor), front === 'N' || front === 'S' ? rw(dr) : rl(dr)), mx = (dr.x0 + dr.x1 - w + 1) >> 1, mz = (dr.z0 + dr.z1 - w + 1) >> 1;
    const drive = { N: R(mx, r.z0 - 3, mx + w - 1, r.z0 - 2), S: R(mx, r.z1 + 2, mx + w - 1, r.z1 + 3), W: R(r.x0 - 3, mz, r.x0 - 2, mz + w - 1), E: R(r.x1 + 2, mz, r.x1 + 3, mz + w - 1) }[front];
    paint(p, drive, G.WALK, g => !g || g === G.GREEN);
    const back = { N: R(r.x0, r.z1 + 2, r.x1, r.z1 + 4), S: R(r.x0, r.z0 - 4, r.x1, r.z0 - 2), W: R(r.x1 + 2, r.z0, r.x1 + 4, r.z1), E: R(r.x0 - 4, r.z0, r.x0 - 2, r.z1) }[front];
    paint(p, back, G.GREEN, g => !g);
  };
  const house = { step: () => 11 + Math.floor(rand() * 3), width: () => 7 + Math.floor(rand() * 3), depth: () => 6 + Math.floor(rand() * 3), setback: 2,
    build: () => ({ parts: 3, names: ['House', 'Kitchen', 'Bedroom', 'Garage'] }), yard };
  // a community centre on the main road, big enough for stairs and a hall
  const cwu = clamp(Math.round(U * 0.16), 12, 18), cdv = clamp(Math.round(V * 0.14), 9, 12);
  for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
    const u0 = Math.round(U * t - cwu / 2);
    const up = rand() < 0.5;
    const cands = [up ? uv(horiz, u0, r0 - 4 - cdv, u0 + cwu - 1, r0 - 5) : uv(horiz, u0, r0 + RD + 4, u0 + cwu - 1, r0 + RD + 3 + cdv),
      up ? uv(horiz, u0, r0 + RD + 4, u0 + cwu - 1, r0 + RD + 3 + cdv) : uv(horiz, u0, r0 - 4 - cdv, u0 + cwu - 1, r0 - 5)];
    const fronts = up ? [sideOf(horiz, false), sideOf(horiz, true)] : [sideOf(horiz, true), sideOf(horiz, false)];
    const k = cands.findIndex(r => canBuild(p, r, 1));
    if (k < 0) continue;
    const cc = building(p, cands[k], fronts[k], rand, o, { parts: 2, names: ['Community Centre', 'Kitchen', 'Office'] });
    if (cc) yard(cands[k], fronts[k], cc.rects[0]);
    break;
  }
  let left = Math.max(2, n - 1);
  for (const l of lanes) {
    const pts = horiz ? [[l.cu, l.a], [l.cu, l.b]] : [[l.a, l.cu], [l.b, l.cu]];
    left -= lineHouses(p, pts, SW, rand, o, Math.max(2, Math.ceil(left / 2)), house);
  }
  for (const pts of streets) if (left > 0) left -= lineHouses(p, pts, 1, rand, o, left, house);
  return p;
}

// ---------------------------------------------------------------- castle
// A curtain wall round a bailey: towers on its corners, a gatehouse on its front (south) between two gate
// towers, and either a keep in the bailey ('keep': the curtain holds a passage, or rooms where it is wide
// enough) or ranges of rooms all round inside the curtain and no keep ('quad', after Bodiam). Every space
// carries s.floors, the floors it rises: the keep all of them, the towers one or two fewer, the curtain
// fewest. castleFloor() cuts the ground plan down to the spaces that rise to an upper floor, so a doorway
// from a tower to the curtain becomes a doorway out onto the wall-walk on the curtain's roof.
export const CASTLE_PLANS = ['keep', 'quad', 'concentric', 'wards'];
export function castleOpts(cfg) {
  const h = Math.imul((cfg.seed | 0) ^ 0x5bd1e995, 2654435761) >>> 0;
  const plan = CASTLE_PLANS.includes(cfg.castlePlan) ? cfg.castlePlan : ['keep', 'quad'][h % 2];
  const towers = ['round', 'square', 'mixed', 'octagon'].includes(cfg.castleTowers) ? cfg.castleTowers : ['round', 'square', 'mixed'][(h >>> 8) % 3];
  // phase 2 parts, each off unless asked for (so older plans build as before)
  return { plan, towers, moat: !!cfg.moat, drawbridge: !!cfg.moat && !!cfg.drawbridge, barbican: !!cfg.barbican, flank: !!cfg.flankTowers };
}
function genCastle(W, L, n, o, rand) {
  const p = district(W, L);
  p.castle = true;
  const { towers, moat, drawbridge, barbican, flank } = o.castle;
  let plan = o.castle.plan;
  const F = Math.max(1, o.floors | 0);
  const odd = v => v - (1 - v % 2);
  // plot edge to the outer walls: 2, or with a moat a bank, the ditch and a berm of 2 inside it
  const mw = moat ? (Math.min(W, L) >= 72 ? 4 : 3) : 0;
  const m = moat ? mw + 3 : 2;
  const gw = W >= 80 ? 5 : 3;                                                // the gate passage's width
  const BL = 5;                                                              // a barbican's length inside
  const size = Math.min(W, L);
  // a ring's measures for walls round a square about `sz` across: T a corner tower's inside width; cw the
  // curtain (a passage, or rooms from 6 wide, in the keep plan; ranges of rooms 7 to 11 wide round a
  // quadrangle; a passage 4 wide on a concentric castle's outer ring); Tg a gate tower (7: room for a
  // spiral stair); Tf a flanking or waist tower; off how far the towers stand out from the curtain
  // (tMin, fMin: the least T and Tf. In the phase 4 plans an outer ring's corner towers, a waist tower and an
  // eight-sided tower are larger, or with several floors and doorways they have no room for a spiral stair.)
  const dims = (sz, kind, tMin = 7, fMin = 0) => {
    let T = kind === 'outer' ? odd(clamp(Math.round(sz * 0.1), tMin, 13)) : odd(clamp(Math.round(sz * 0.15), tMin, 15));
    const cw = kind === 'quad' ? clamp(Math.round(sz * 0.13), 7, 11) : kind === 'outer' ? 4 : 4 + Math.floor(rand() * 4);
    if (cw > T - 2) T = odd(cw + 3);
    const Tg = odd(Math.max(7, T - 2)), off = Math.floor((T - cw) / 2);
    return { T, cw, Tg, off, Tf: odd(Math.max(Tg, cw + off, fMin)) };
  };
  // floors: the keep all of them, the towers (and gatehouse) one fewer, the curtain one fewer again; with
  // no keep the towers take them all and the ranges one fewer
  const floorsOf = kind => {
    const towerF = kind === 'quad' ? F : F > 1 ? Math.max(2, F - 1) : 1;
    return { towerF, curtF: Math.max(1, towerF - 1) };
  };
  // the south face of the gate (its last row inside) for a ring whose south towers end at row zs1
  const gateZ1 = (q, zs1) => {
    const z0 = zs1 - q.off - q.cw + 1, z1 = zs1 - q.off;
    return Math.round((z0 + z1) / 2 - (q.Tg - 1) / 2) + q.Tg - 1;
  };
  // A barbican: a walled passage in front of the gate. The south side moves in to make room for it where
  // it would stand out past the corner towers (so a moat still rings the whole castle).
  const southM = q => barbican ? m + Math.max(0, gateZ1(q, L - 2 - m) + 2 + BL - (L - 1 - m)) : m;
  // Concentric (castle phase 4): an outer ring, lower, round an outer ward GAP wide between the towers,
  // and the inner ring inside it; on a plot too small for an inner ward worth having, a keep and bailey.
  // Two wards: a cross wall splits the bailey in two across the plot's long side; on a plot under 84 long, a keep.
  const GAP = 8, oct = towers === 'octagon';
  let qo = null, outerBox = null, innerSize = 0;
  if (plan === 'concentric') {
    qo = dims(size, 'outer', 11, oct ? 9 : 0);
    const mS = southM(qo);
    outerBox = { x0: m + 1, x1: W - 2 - m, z0: m + 1, z1: L - 2 - mS };
    innerSize = Math.min(outerBox.x1 - outerBox.x0, outerBox.z1 - outerBox.z0) + 1 - 2 * (qo.T + GAP);
    if (innerSize < 44) plan = 'keep';
  }
  if (plan === 'wards' && (Math.max(W, L) < 84 || size < 48)) plan = 'keep';
  if (plan !== o.castle.plan) p.castleFell = o.castle.plan;               // the planner says why
  const round = which => towers === 'round' || (towers === 'mixed' && which === 'corner');
  const shapeOf = which => towers === 'octagon' ? 'octagon' : round(which) ? 'round' : 'rect';
  const occupy = r => { for (let z = r.z0 - 1; z <= r.z1 + 1; z++) for (let x = r.x0 - 1; x <= r.x1 + 1; x++) if (gIn(p, x, z)) p.occ[x + z * W] = 1; };
  const tower = (name, r, shape, fl) => { occupy(r); return p.add('room', name, [r], { bld: ++p.bld, floors: fl, shape, tower: true }); };
  const inward = { N: 'S', S: 'N', W: 'E', E: 'W' };

  // One ring of walls whose corner towers fill the box's corners: four corner towers, the curtain between
  // them (with flanking towers, and with waist towers in the middle of two sides where a cross wall is to
  // meet them: waist 'ns' on the west and east sides, 'ew' on the north and south), and a gatehouse in the
  // south side centred at c2 / 2 (c2: twice the centre, plus one), with a barbican in front if bar.
  const ring = (bx, q, fl, { pre = '', bar = false, c2 = W, waist = null } = {}) => {
    const { T, cw, Tg, off, Tf } = q, { towerF, curtF } = fl;
    const xw0 = bx.x0, xw1 = bx.x0 + T - 1, xe1 = bx.x1, xe0 = xe1 - T + 1;
    const zn0 = bx.z0, zn1 = bx.z0 + T - 1, zs1 = bx.z1, zs0 = zs1 - T + 1;
    const corner = {
      NW: tower(`${pre}North-West Tower`, R(xw0, zn0, xw1, zn1), shapeOf('corner'), towerF),
      NE: tower(`${pre}North-East Tower`, R(xe0, zn0, xe1, zn1), shapeOf('corner'), towerF),
      SW: tower(`${pre}South-West Tower`, R(xw0, zs0, xw1, zs1), shapeOf('corner'), towerF),
      SE: tower(`${pre}South-East Tower`, R(xe0, zs0, xe1, zs1), shapeOf('corner'), towerF),
    };
    // the curtain along each side, centred on the towers' width so they stand out both ways
    const sideRect = {
      N: R(xw1 + 2, zn0 + off, xe0 - 2, zn0 + off + cw - 1),
      S: R(xw1 + 2, zs1 - off - cw + 1, xe0 - 2, zs1 - off),
      W: R(xw0 + off, zn1 + 2, xw0 + off + cw - 1, zs0 - 2),
      E: R(xe1 - off - cw + 1, zn1 + 2, xe1 - off, zs0 - 2),
    };
    const sideName = { N: `${pre}North`, S: `${pre}South`, W: `${pre}West`, E: `${pre}East` };
    const curtBld = ++p.bld;
    // one stretch of curtain from tower a to tower b: a passage, or rooms in a row with doors into the bailey
    const stretch = (d, r, a, b, label) => {
      if (!valid(r)) { p.link(a, b, dw(o, 2)); return; }
      occupy(r);
      const along = d === 'N' || d === 'S' ? 'x' : 'z', len = along === 'x' ? rw(r) : rl(r);
      if (cw < 6 || len < 7) {
        const s = p.add('corridor', `${label} Wall Passage`, [r], { bld: curtBld, floors: curtF });
        p.link(a, s, dw(o, cw)); p.link(s, b, dw(o, cw));
        return;
      }
      const k = Math.max(1, Math.round(len / Math.max(cw * 1.6, 10)));
      const lens = k > 1 ? splitLen(len, k, rand, 0.15) : [len];
      let t = along === 'x' ? r.x0 : r.z0, prev = a;
      lens.forEach((ln, i) => {
        const rr = along === 'x' ? R(t, r.z0, t + ln - 1, r.z1) : R(r.x0, t, r.x1, t + ln - 1);
        const s = p.add('room', lens.length > 1 ? `${label} Range ${i + 1}` : `${label} Range`, [rr], { bld: curtBld, floors: curtF, door: [inward[d]] });
        p.link(prev, s, dw(o, cw)); prev = s; t += ln + 1;
      });
      p.link(prev, b, dw(o, cw));
    };
    // where a tower Tf wide stands across side d's curtain r, from t0 along it
    const across = (d, r) => d === 'N' ? [r.z0 - off, r.z0 - off + Tf - 1] : d === 'S' ? [r.z1 + off - Tf + 1, r.z1 + off] : d === 'W' ? [r.x0 - off, r.x0 - off + Tf - 1] : [r.x1 + off - Tf + 1, r.x1 + off];
    const towerAt = (d, r, t0) => {
      const ac = across(d, r);
      return d === 'N' || d === 'S' ? R(t0, ac[0], t0 + Tf - 1, ac[1]) : R(ac[0], t0, ac[1], t0 + Tf - 1);
    };
    const midT0 = (d, r) => { const a0 = d === 'N' || d === 'S' ? r.x0 : r.z0, a1 = d === 'N' || d === 'S' ? r.x1 : r.z1; return Math.round(a0 + (a1 - a0 + 1) / 2 - Tf / 2); };
    // Flanking towers (castle phase 3, off unless set): on a long side, one tower (two on a very long one)
    // set into the curtain, standing out from its face as far as the corner towers do, so archers could
    // shoot along the wall. Each splits the side into stretches of their own, at least 12 long. A side
    // with a waist tower has that one only. Returns the waist tower.
    const side = (d, r, a, b, label, mid) => {
      const along = d === 'N' || d === 'S' ? 'x' : 'z', len = along === 'x' ? rw(r) : rl(r);
      const k = mid ? 1 : !flank || !valid(r) ? 0 : len >= 3 * 12 + 2 * Tf + 4 ? 2 : len >= 2 * 12 + Tf + 2 ? 1 : 0;
      if (!k) { stretch(d, r, a, b, label); return null; }
      const a0 = along === 'x' ? r.x0 : r.z0, a1 = along === 'x' ? r.x1 : r.z1;
      let prev = a, from = a0;
      for (let j = 1; j <= k; j++) {
        const t0 = mid ? midT0(d, r) : Math.round(a0 + (a1 - a0 + 1) * j / (k + 1) - Tf / 2);
        const name = mid ? `${label} Waist Tower` : `${label} Flanking Tower${k > 1 ? ' ' + j : ''}`;
        const ft = tower(name, towerAt(d, r, t0), shapeOf('flank'), towerF);
        stretch(d, along === 'x' ? R(from, r.z0, t0 - 2, r.z1) : R(r.x0, from, r.x1, t0 - 2), prev, ft, `${label}${k > 1 || mid ? ' ' + j : ''}`);
        prev = ft; from = t0 + Tf + 1;
      }
      stretch(d, along === 'x' ? R(from, r.z0, a1, r.z1) : R(r.x0, from, r.x1, a1), prev, b, `${label}${k > 1 || mid ? ' ' + (k + 1) : ''}`);
      return mid ? prev : null;
    };
    const waists = [];
    const wN = side('N', sideRect.N, corner.NW, corner.NE, sideName.N, waist === 'ew');
    const wW = side('W', sideRect.W, corner.NW, corner.SW, sideName.W, waist === 'ns');
    const wE = side('E', sideRect.E, corner.NE, corner.SE, sideName.E, waist === 'ns');
    // the gatehouse in the south curtain: a passage through it between two gate towers
    const S = sideRect.S, gx0 = Math.floor((c2 - gw) / 2), gx1 = gx0 + gw - 1;
    const gc = (S.z0 + S.z1) / 2, gz0 = Math.round(gc - (Tg - 1) / 2), gz1 = gz0 + Tg - 1;
    const gtW = R(gx0 - 1 - Tg, gz0, gx0 - 2, gz1), gtE = R(gx1 + 2, gz0, gx1 + 1 + Tg, gz1);
    const wS = waist === 'ew' ? towerAt('S', S, midT0('S', S)) : null;
    // gate towers where the wall either side of them still leaves a stretch of curtain; else the gate passage
    // goes straight through the curtain and is part of it
    const withTowers = gtW.x0 - 2 - S.x0 + 1 >= 3 && (wS ? wS.x0 - 2 : S.x1) - (gtE.x1 + 2) + 1 >= 3;
    const gateBld = withTowers ? ++p.bld : curtBld;
    const gate = p.add('corridor', `${pre}Gate Passage`, [withTowers ? R(gx0, gz0, gx1, gz1) : R(gx0, S.z0, gx1, S.z1)], { bld: gateBld, floors: withTowers ? towerF : curtF, door: bar ? ['N'] : ['S', 'N'], doorAll: true, doorWidth: gw, gate: true });
    occupy(gate.rects[0]);
    // the barbican, one floor high, two wider than the gate; its front doorway is the castle's way in
    let front = gate.rects[0].z1 + 1;                                        // the wall row of the way in
    if (bar) {
      const bz0 = front + 1, br = R(gx0 - 1, bz0, gx1 + 1, bz0 + BL - 1);
      const b = p.add('corridor', 'Barbican', [br], { bld: ++p.bld, floors: 1, door: ['S'], doorAll: true, doorWidth: gw, gate: true, barbican: true });
      occupy(br); p.link(gate, b, gw);
      front = br.z1 + 1;
    }
    // the south side in order, west to east: the corner, the gate (with its towers), a waist tower, the corner
    const nodes = [{ x1: S.x0 - 2, e: corner.SW }];
    if (withTowers) {
      const sq = Tg >= 7 ? shapeOf('gate') : 'rect';
      const tw = p.add('room', `${pre}West Gate Tower`, [gtW], { bld: gateBld, floors: towerF, shape: sq, tower: true });
      const te = p.add('room', `${pre}East Gate Tower`, [gtE], { bld: gateBld, floors: towerF, shape: sq, tower: true });
      occupy(gtW); occupy(gtE);
      p.link(tw, gate, dw(o, 2)); p.link(gate, te, dw(o, 2));
      nodes.push({ x0: gtW.x0, x1: gtE.x1, w: tw, e: te });
    } else nodes.push({ x0: gx0, x1: gx1, w: gate, e: gate });
    if (wS) { const t = tower(`${sideName.S} Waist Tower`, wS, shapeOf('flank'), towerF); nodes.push({ x0: wS.x0, x1: wS.x1, w: t, e: t }); }
    nodes.push({ x0: S.x1 + 2, w: corner.SE });
    const labels = nodes.length > 3 ? ['South-West', 'South-Middle', 'South-East'] : ['South-West', 'South-East'];
    for (let i = 1; i < nodes.length; i++) stretch('S', R(nodes[i - 1].x1 + 2, S.z0, nodes[i].x0 - 2, S.z1), nodes[i - 1].e, nodes[i].w, pre + labels[i - 1]);
    return {
      corner, gate, gx0, gx1, front, gateIn: withTowers ? gz0 - 1 : S.z0 - 1, curtF, towerF,
      waist: waist === 'ns' ? [wW, wE] : waist === 'ew' ? [wN, nodes[nodes.length - 2].w] : null,
      bailey: { x0: xw1 + 3, x1: xe0 - 3, z0: zn1 + 3, z1: zs0 - 3 },
    };
  };

  // the keep (with its solar, chapel and armoury) in a ward: centred across it, set back a quarter of the
  // room to spare; front S, or W. Its middle is in line with the path to it, which runs from g0 to g1 across, and
  // the room with the doorway is in its middle. Returns its front row or column, or null.
  const keepIn = (b, front, g0, g1) => {
    const even = n => n - ((g0 + g1 + 1 - n) & 1);                          // (as wide as lets it stand exactly in line)
    const bw = b.x1 - b.x0 + 1, bl = b.z1 - b.z0 + 1;
    let r;
    if (front === 'S') {
      const kw = even(Math.min(bw, Math.max(10, Math.round(bw * 0.5)))), kl = Math.min(bl - 6, Math.max(9, Math.round(bl * 0.45)));
      if (kw < 9 || kl < 9) return null;
      const kx0 = clamp((g0 + g1 + 1 - kw) / 2, b.x0, b.x1 - kw + 1), kz0 = b.z0 + Math.max(0, Math.floor((bl - kl) / 4));
      r = R(kx0, kz0, kx0 + kw - 1, kz0 + kl - 1);
    } else {
      const kw = Math.min(bw - 6, Math.max(9, Math.round(bw * 0.5))), kl = even(Math.min(bl, Math.max(10, Math.round(bl * 0.5))));
      if (kw < 9 || kl < 9) return null;
      const kz0 = clamp((g0 + g1 + 1 - kl) / 2, b.z0, b.z1 - kl + 1), kx0 = b.x1 - kw + 1 - Math.max(0, Math.floor((bw - kw) / 4));
      r = R(kx0, kz0, kx0 + kw - 1, kz0 + kl - 1);
    }
    const main = building(p, r, front, rand, o, { parts: 3, mirrored: true, trio: true, doorWidth: g1 - g0 + 1, names: ['Keep', 'Solar', 'Chapel', 'Armoury'] });
    if (!main) return null;
    for (const s of p.spaces) if (s.bld === main.bld) s.floors = F;
    return front === 'S' ? r.z1 + 1 : r.x0 - 1;
  };
  // a quadrangle: a paved square in the middle of a ward, with a path from it to row zIn
  const plaza = (b, cx2, zIn, gx0, gx1) => {
    const cx = cx2 >> 1, cz = (b.z0 + b.z1) >> 1, hw = Math.max(2, Math.floor((b.x1 - b.x0) / 6)), hl = Math.max(2, Math.floor((b.z1 - b.z0) / 6));
    paint(p, R(cx - hw, cz - hl, cx + hw, cz + hl), G.PLAZA);
    paint(p, R(gx0, cz + hl + 1, gx1, zIn), G.PATH);
  };
  // a hall range in the working ward (two wards): the great hall, kitchen and stores, one floor lower than
  // the towers, against a wall away from the paths
  const hall = (r, front) => {
    const main = building(p, r, front, rand, o, { parts: 2, names: ['Great Hall', 'Kitchen', 'Stores'] });
    if (main) for (const s of p.spaces) if (s.bld === main.bld) { s.floors = Math.max(1, F - 1); s.hall = true; }
  };

  let outer;                                                                 // the ring with the way in
  if (plan === 'concentric') {
    const ik = rand() < 0.5 ? 'keep' : 'quad', qi = dims(innerSize, ik, oct || F >= 3 ? 11 : 9, oct ? 9 : 0), fi = floorsOf(ik);
    // the outer ring: towers as high as the inner wall (and above their own wall), the wall one lower
    const oT = F > 1 ? Math.max(2, fi.curtF) : 1, fo = { towerF: oT, curtF: Math.max(1, oT - 1) };
    outer = ring(outerBox, qo, fo, { pre: 'Outer ', bar: barbican });
    paint(p, R(outer.gx0, outer.front, outer.gx1, L - 1), G.PATH);
    const d = qo.T + GAP;
    const inner = ring({ x0: outerBox.x0 + d, x1: outerBox.x1 - d, z0: outerBox.z0 + d, z1: outerBox.z1 - d }, qi, fi, { pre: 'Inner ' });
    paint(p, R(inner.gx0, inner.front, inner.gx1, outer.gateIn), G.PATH);
    const b = inner.bailey;
    const kf = ik === 'quad' ? null : keepIn(b, 'S', inner.gx0, inner.gx1);
    if (kf != null) paint(p, R(inner.gx0, kf, inner.gx1, inner.gateIn), G.PATH);
    else plaza(b, b.x0 + b.x1 + 1, inner.gateIn, inner.gx0, inner.gx1);
  } else if (plan === 'wards') {
    const ns = L >= W;                                                       // the cross wall runs east-west
    const q = dims(size, 'keep', oct ? 11 : 7, 11), fl = floorsOf('keep');
    const mS = southM(q), bx = { x0: m + 1, x1: W - 2 - m, z0: m + 1, z1: L - 2 - mS };
    // on a wide plot the gate is in the west ward's south side: centred between the corner and the waist
    const Sx0 = bx.x0 + q.T + 1, Sx1 = bx.x1 - q.T - 1;
    const wx0 = Math.round(Sx0 + (Sx1 - Sx0 + 1) / 2 - q.Tf / 2);
    outer = ring(bx, q, fl, { bar: barbican, waist: ns ? 'ns' : 'ew', c2: ns ? W : Sx0 + wx0 - 1 });
    paint(p, R(outer.gx0, outer.front, outer.gx1, L - 1), G.PATH);
    const b = outer.bailey, [wa, wb] = outer.waist, cw = q.cw, mg = { bld: ++p.bld, floors: fl.curtF };
    if (ns) {
      // the cross wall between the west and east waist towers, with the middle gate in line with the gate
      const cz0 = wa.rects[0].z0 + Math.floor((q.Tf - cw) / 2), cz1 = cz0 + cw - 1;
      const gate = p.add('corridor', 'Middle Gate', [R(outer.gx0, cz0, outer.gx1, cz1)], { ...mg, door: ['S', 'N'], doorAll: true, doorWidth: gw, gate: true });
      occupy(gate.rects[0]);
      const st = (r, a, c, label) => { if (!valid(r)) { p.link(a, c, dw(o, 2)); return; } occupy(r); const s = p.add('corridor', `${label} Wall Passage`, [r], mg); p.link(a, s, dw(o, cw)); p.link(s, c, dw(o, cw)); };
      st(R(wa.rects[0].x1 + 1 + 1, cz0, outer.gx0 - 2, cz1), wa, gate, 'Cross Wall West');
      st(R(outer.gx1 + 2, cz0, wb.rects[0].x0 - 2, cz1), gate, wb, 'Cross Wall East');
      paint(p, R(outer.gx0, cz1 + 1, outer.gx1, outer.gateIn), G.PATH);
      // the keep's ward to the north; the hall in the working ward to the south, against its west wall
      const kb = { x0: b.x0, x1: b.x1, z0: b.z0, z1: cz0 - 3 }, wkb = { x0: b.x0, x1: b.x1, z0: cz1 + 3, z1: b.z1 };
      const kf = keepIn(kb, 'S', outer.gx0, outer.gx1);
      if (kf != null) paint(p, R(outer.gx0, kf, outer.gx1, cz0 - 1), G.PATH);
      else plaza(kb, W, cz0 - 1, outer.gx0, outer.gx1);
      const hw = clamp(Math.round((wkb.x1 - wkb.x0 + 1) * 0.22), 7, 11);
      if (wkb.x0 + hw - 1 <= outer.gx0 - 4 && wkb.z1 - wkb.z0 + 1 - 2 >= 9) hall(R(wkb.x0, wkb.z0 + 1, wkb.x0 + hw - 1, wkb.z1 - 1), 'E');
    } else {
      // the cross wall between the north and south waist towers, the middle gate through it half way
      const cx0 = wa.rects[0].x0 + Math.floor((q.Tf - cw) / 2), cx1 = cx0 + cw - 1;
      const za = wa.rects[0].z1 + 2, zb = wb.rects[0].z0 - 2, mz0 = Math.floor((za + zb + 1 - gw) / 2), mz1 = mz0 + gw - 1;
      const gate = p.add('corridor', 'Middle Gate', [R(cx0, mz0, cx1, mz1)], { ...mg, door: ['W', 'E'], doorAll: true, doorWidth: gw });
      occupy(gate.rects[0]);
      const st = (r, a, c, label) => { if (!valid(r)) { p.link(a, c, dw(o, 2)); return; } occupy(r); const s = p.add('corridor', `${label} Wall Passage`, [r], mg); p.link(a, s, dw(o, cw)); p.link(s, c, dw(o, cw)); };
      st(R(cx0, za, cx1, mz0 - 2), wa, gate, 'Cross Wall North');
      st(R(cx0, mz1 + 2, cx1, zb), gate, wb, 'Cross Wall South');
      // the path: north from the gate to the middle gate's row, then east through it
      paint(p, R(outer.gx0, mz0, outer.gx1, outer.gateIn), G.PATH);
      paint(p, R(outer.gx0, mz0, cx0 - 1, mz1), G.PATH);
      const kb = { x0: cx1 + 3, x1: b.x1, z0: b.z0, z1: b.z1 }, wkb = { x0: b.x0, x1: cx0 - 3, z0: b.z0, z1: b.z1 };
      const kf = keepIn(kb, 'W', mz0, mz1);
      if (kf != null) paint(p, R(cx1 + 1, mz0, kf, mz1), G.PATH);
      else { paint(p, R(cx1 + 1, mz0, kb.x0 + 1, mz1), G.PATH); plaza(kb, kb.x0 + kb.x1 + 1, 0, 1, 0); }
      // the hall against the north wall of the working ward, clear of the path
      const hd = clamp(Math.round((wkb.z1 - wkb.z0 + 1) * 0.25), 7, 11);
      if (wkb.z0 + hd - 1 <= mz0 - 4 && wkb.x1 - wkb.x0 + 1 - 2 >= 9) hall(R(wkb.x0 + 1, wkb.z0, wkb.x1 - 1, wkb.z0 + hd - 1), 'S');
    }
  } else {
    const q = dims(size, plan), fl = floorsOf(plan);
    const mS = southM(q);
    outer = ring({ x0: m + 1, x1: W - 2 - m, z0: m + 1, z1: L - 2 - mS }, q, fl, { bar: barbican });
    // the bailey: lawn, a path from the gate, and in the keep plan the keep in its northern half
    paint(p, R(outer.gx0, outer.front, outer.gx1, L - 1), G.PATH);       // out of the gate to the plot's edge
    const kf = plan === 'keep' ? keepIn(outer.bailey, 'S', outer.gx0, outer.gx1) : null;
    if (kf != null) paint(p, R(outer.gx0, kf, outer.gx1, outer.gateIn), G.PATH);
    else plaza(outer.bailey, W, outer.gateIn, outer.gx0, outer.gx1);
  }
  // the moat: a dry ditch mw wide all round, one in from the plot's edge. The way in crosses it on a
  // drawbridge (p.bridge: the deck, which the builder lays over the ditch) or on a causeway of earth.
  if (moat) {
    for (let z = 1; z <= L - 2; z++) for (let x = 1; x <= W - 2; x++)
      if (x <= mw || x >= W - 1 - mw || z <= mw || z >= L - 1 - mw) p.ground[x + z * W] = G.MOAT;
    const cross = R(outer.gx0, L - 1 - mw, outer.gx1, L - 2);
    if (drawbridge) p.bridge = { ...cross, front: outer.front };
    else paint(p, cross, G.PATH);
    p.moat = { width: mw };
  }
  return p;
}

// The plan of an upper floor k of a castle: the ground plan less every space that does not rise to it.
// A doorway between a space that rises and one that does not then opens onto the roof of the one that
// does not (the wall-walk on the curtain); a doorway to the outside stays an entrance, which the builder
// walls up on an upper floor.
export function castleFloor(g, k) {
  const { W, L } = g, N = W * L;
  const keep = g.spaces.map(s => s.area > 0 && (s.floors || 1) > k);
  const type = g.type.slice(), sid = g.sid.slice();
  for (let i = 0; i < N; i++) if (sid[i] >= 0 && !keep[sid[i]]) { type[i] = OUT; sid[i] = -1; }
  const at = (x, z) => x + z * W, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  // (a doorway to a space that ended more than one floor down would open onto a drop, not onto its roof: wall)
  const drop = d => [d.a, d.b].some(s => g.spaces[s] && (g.spaces[s].floors || 1) < k);
  for (const d of g.doors) if (drop(d)) for (const [x, z] of d.cells || []) if (type[at(x, z)] === DOOR) type[at(x, z)] = WALL;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = at(x, z);
    if (type[i] !== WALL && type[i] !== DOOR) continue;
    let near = false;
    for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) if (inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR) { near = true; break; }
    if (!near) type[i] = OUT;
    // a doorway left with floor on neither side of it is wall
    else if (type[i] === DOOR && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR)) type[i] = WALL;
  }
  const spaces = g.spaces.map((s, j) => ({ ...s, area: keep[j] ? s.area : 0, box: keep[j] ? s.box : null }));
  const doors = g.doors.filter(d => (keep[d.a] || keep[d.b]) && !drop(d));
  return { ...g, type, sid, spaces, doors, courts: [], unreachable: [], warnings: [], ground: null };
}

// Necropolis (pyramid phase 5): a district round a main pyramid. The pyramid's floors are laid out on their own
// (plans.js necropolisLays) and set into o.necro.core, a block kept clear here, on the plot's middle line from
// west to east. Round it, on open ground: a mortuary temple before its south face, joined by a causeway (walled,
// or a plain path) to a valley temple at the plot's south edge, the gatehouse; satellite pyramids (one-room
// squares under a pyramid roof) east of it, each with a twin on the west when the plan is mirrored side to side;
// a sacred lake behind it (or beside the causeway); rows of mastabas (one-room huts) wherever there is room; an
// avenue of statues or obelisks along the causeway; and an enclosure wall (one ring, or two) round it all, with
// the valley temple its gate. p.necro holds what the builder lays outside the rooms: { enclosure, causeway,
// causewayWalls, avenue, lake }.
function genNecropolis(W, L, n, o, rand) {
  void n; void rand;
  const p = district(W, L), g = o.necro;
  let C = g.core, hall = false;
  if (!C) {
    const ring = g.enclosure === 'double' ? 6 : g.enclosure === 'single' ? 3 : 1, w = Math.max(9, Math.round(Math.min(W, L) * 0.4)) + ((W - Math.round(Math.min(W, L) * 0.4)) % 2 ? 1 : 0);
    C = R((W - w) / 2, ring + 2, (W - w) / 2 + w - 1, ring + 2 + w - 1);
    hall = true;
  }
  const enc = g.enclosure === 'double' ? [1, 4] : g.enclosure === 'single' ? [1] : [];
  const m0 = enc.length ? enc[enc.length - 1] + 2 : 1;          // buildings stand inside the inner ring
  const CW = rw(C), cxs = C.x0 + C.x1;                        // (twice the middle line)
  const sameAs = (len, k) => (len - k) % 2 ? k + 1 : k;        // k, or one more, with len's odd or even
  const mid = w => C.x0 + (CW - w) / 2;                        // the first x of w cells centred on the pyramid
  const occ = r => { for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (gIn(p, x, z)) p.occ[x + z * W] = 1; };
  paint(p, R(0, 0, W - 1, L - 1), G.YARD);
  // the pyramid's court: paved, kept clear
  paint(p, C, G.PLAZA); occ(C);
  if (hall) { const h = p.add('hub', 'Pyramid', [R(C.x0 + 2, C.z0 + 2, C.x1 - 2, C.z1 - 2)], { bld: ++p.bld, door: ['S'] }); void h; }
  p.necro = { enclosure: enc.length ? { rings: enc } : null, causeway: null, causewayWalls: !!g.causeway, avenue: [], avenueKind: g.avenue, lake: null, solids: [] };
  // a building; mostly decoration, a solid landmark in its place, laid by the builder (p.necro.solids)
  const put = (kind, r, front, opt, gate) => {
    if (!g.decor) return building(p, r, front, rand, o, opt);
    if (!canBuild(p, r, 0)) return null;
    const s = R(r.x0 - 1, r.z0 - 1, r.x1 + 1, r.z1 + 1);
    occ(s); p.necro.solids.push({ kind, ...s, ...(gate ? { gate } : {}) });
    return { rects: [r] };
  };
  const dwT = cw => ({ doorWidth: cw });
  // the temples and the causeway, on the middle line south of the pyramid
  const cw = sameAs(CW, clamp(o.door + 2, 3, 7));
  const south = L - 1 - C.z1;                                   // cells from the court to the plot's edge
  const mw = sameAs(CW, clamp(Math.round(CW * 0.3), 9, 31)), md = clamp(Math.round(south * 0.22), 7, 15);
  const vw = sameAs(CW, clamp(Math.round(mw * 0.8), 9, 25)), vd = clamp(Math.round(south * 0.16), 7, 11);
  let mort = null, valley = null, path = null;
  const mz0 = C.z1 + 3;
  if (mz0 + md + 1 <= L - 2 - (enc.length ? m0 : 1)) {
    // the valley temple too, with a causeway of at least 4 between them
    const vz1 = L - 3, vz0 = vz1 - vd + 1;
    if (vz0 - 1 - (mz0 + md) - 1 >= 4) {
      valley = put('valley', R(mid(vw), vz0, mid(vw) + vw - 1, vz1), 'S', { parts: 1, names: ['Valley Temple'], ...dwT(cw) }, [mid(cw), mid(cw) + cw - 1]);
      if (valley) { valley.door = ['S', 'N']; valley.doorAll = true; }
    }
    mort = put('mortuary', R(mid(mw), mz0, mid(mw) + mw - 1, mz0 + md - 1), 'N', { parts: 3, names: ['Mortuary Temple', 'Offering Hall', 'Store'], mirrored: (g.axes || []).includes('x'), ...dwT(cw) }, [mid(cw), mid(cw) + cw - 1]);
    if (mort) { mort.door = ['N', 'S']; mort.doorAll = true; }
  }
  if (mort) {
    const z0 = mort.rects[0].z1 + 2, z1 = valley ? valley.rects[0].z0 - 2 : L - 1;
    if (z1 - z0 >= 2) {
      path = R(mid(cw), z0, mid(cw) + cw - 1, z1);
      paint(p, R(path.x0 - 1, z0, path.x1 + 1, z1), G.PATH);    // (its walls stand on the path's edges)
      occ(R(path.x0 - 1, z0, path.x1 + 1, z1));
      p.necro.causeway = path;
    }
  }
  // in front of the mortuary temple's north door, paving to the pyramid's court
  if (mort) { const r = mort.rects[0]; paint(p, R(mid(cw), C.z1 + 1, mid(cw) + cw - 1, r.z0 - 2), G.PLAZA); }
  // the avenue: along both sides of the causeway, an obelisk every 4 cells, 2 out from its walls, or a statue every
  // 10 or so, its back to the wall (looking out over the yard), or beside an open path, looking across it
  if (path && g.avenue && g.avenue !== 'off') {
    const statues = g.avenue === 'statues', off = g.causeway && !statues ? 3 : 2;
    // (in threes: groups of three 3 apart, the middle one taller, every 12, centred along the causeway)
    const len = path.z1 - path.z0 - 1, threes = g.avenue === 'threes' ? Math.floor((len + 5) / 12) : 0, spots = [];
    if (threes) { const z0 = path.z0 + 1 + ((len - (threes * 12 - 5)) >> 1); for (let k = 0; k < threes; k++) spots.push([z0 + 12 * k, 7], [z0 + 12 * k + 3, 9], [z0 + 12 * k + 6, 7]); }
    else if (statues) { const n = Math.max(1, Math.round(len / 10)); for (let k = 0; k < n; k++) { const a = Math.floor(len * (2 * k + 1) / (2 * n)), b = len - 1 - Math.floor(len * (2 * (n - 1 - k) + 1) / (2 * n)); spots.push([path.z0 + 1 + (2 * k < n - 1 ? a : b)]); } }
    else for (let z = path.z0 + 1; z <= path.z1 - 1; z += 4) spots.push([z]);
    for (const [z, h] of spots) for (const x of [path.x0 - off, path.x1 + off]) if (gIn(p, x, z)) p.necro.avenue.push(h ? [x, z, h] : [x, z]);
    for (const x of [path.x0 - off, path.x1 + off]) { paint(p, R(x - 1, path.z0, x + 1, path.z1), G.PLAZA); occ(R(x - 1, path.z0, x + 1, path.z1)); }
  }
  // satellite pyramids: east of the pyramid, from the line of its south side northwards; mirrored, a twin on the west
  const mirX = (g.axes || []).includes('x');
  // (about a quarter as wide as the pyramid's court, or smaller, down to 9, where that fits more of them)
  const sw0 = sameAs(CW, clamp(Math.round(CW * 0.26), 9, 21));
  const satFit = sw => {
    let n = 0;
    for (const x0 of [C.x1 + 4, ...(mirX ? [] : [C.x0 - 3 - sw])]) {
      if (x0 < m0 + 1 || x0 + sw > W - 1 - m0) continue;
      for (let z0 = C.z1 - sw + 1; z0 >= m0 + 1 && n < g.sats; z0 -= sw + 4) if (canBuild(p, R(x0, z0, x0 + sw - 1, z0 + sw - 1), 1)) n++;
    }
    return n;
  };
  let sw = sw0;
  for (let k = sw0 - 2; k >= 9 && satFit(sw) < g.sats; k -= 2) if (satFit(k) > satFit(sw)) sw = k;
  const satAt = (x0, z0) => R(x0, z0, x0 + sw - 1, z0 + sw - 1);
  let sats = 0;
  if (g.sats > 0) {
    const ex0 = C.x1 + 4, room = W - 1 - m0 - (ex0 + sw);
    const tryCol = (x0, twin) => {
      for (let z0 = C.z1 - sw + 1; z0 >= m0 + 1 && sats < g.sats; z0 -= sw + 4) {
        const r = satAt(x0, z0), t = R(cxs - r.x1, r.z0, cxs - r.x0, r.z1);
        if (!canBuild(p, r, 1) || (twin && !canBuild(p, t, 1))) continue;
        const s = put('satellite', r, x0 > C.x1 ? 'W' : 'E', { parts: 1, names: ['Satellite Pyramid'] });
        if (!s) continue;
        s.satellite = true; sats++;
        if (twin) { const u = put('satellite', t, 'E', { parts: 1, names: ['Satellite Pyramid'] }); if (u) u.satellite = true; }
      }
    };
    if (room >= 0) tryCol(ex0, mirX);
    if (sats < g.sats && !mirX && C.x0 - 4 - sw + 1 >= m0 + 1) tryCol(C.x0 - 3 - sw, false);
  }
  p.necro.sats = sats;
  // the sacred lake: behind the pyramid, centred, or else beside the causeway
  if (g.lake) {
    const lw = sameAs(CW, clamp(Math.round(CW * 0.6), 7, 41));
    const z1 = C.z0 - 3, z0 = Math.max(m0 + 2, z1 - clamp(Math.round((C.z0 - m0) * 0.5), 5, 13) + 1);
    const free = r => { for (let z = r.z0 - 2; z <= r.z1 + 2; z++) for (let x = r.x0 - 2; x <= r.x1 + 2; x++) if (!gIn(p, x, z) || p.occ[x + z * W]) return false; return r.x0 >= m0 + 1 && r.x1 <= W - 2 - m0 && r.z0 >= m0 + 1 && r.z1 <= L - 2 - m0; };
    let lake = z1 - z0 + 1 >= 5 ? R(mid(lw), z0, mid(lw) + lw - 1, z1) : null;
    if (lake && !free(lake)) lake = null;
    if (!lake && path) {
      const x0 = path.x1 + (g.avenue && g.avenue !== 'off' ? 7 : 4), w = clamp(Math.round(CW * 0.3), 5, 21), l = clamp(path.z1 - path.z0 - 3, 5, 21);
      const r = R(x0, path.z0 + 1, x0 + w - 1, path.z0 + l);
      if (free(r)) lake = r;
      // (with the pyramid at the back it always lies here, a block clear of the temples at either end)
      else if (g.back) { const q = R(x0, path.z0 + 2, x0 + w - 1, path.z0 + 1 + clamp(path.z1 - path.z0 - 3, 5, 21)); if (free(q)) lake = q; }
    }
    if (lake) { paint(p, R(lake.x0 - 1, lake.z0 - 1, lake.x1 + 1, lake.z1 + 1), G.PLAZA); occ(R(lake.x0 - 2, lake.z0 - 2, lake.x1 + 2, lake.z1 + 2)); p.necro.lake = lake; }
  }
  // (what the statues look at stays open: the ground 5 cells out before each)
  if (path && g.causeway && g.avenue === 'statues') for (const [x, z] of p.necro.avenue) occ(x < path.x0 ? R(x - 5, z - 1, x, z + 1) : R(x, z - 1, x + 5, z + 1));
  // (a monument's court: ground kept clear of mastabas half way along the causeway, with room to walk round it)
  if (g.court && path) {
    const s = sameAs(CW, Math.min(g.court, path.z1 - path.z0)), z0 = path.z0 + ((path.z1 - path.z0 + 1 - s) >> 1);
    if (s >= 17) occ(R(mid(s), z0, mid(s) + s - 1, z0 + s - 1));
  }
  // mastaba rows: a grid of one-room huts, their doorways south, in columns mirrored about the middle line,
  // nearest the pyramid first (40 at most)
  if (g.mastabas) {
    const aw = W % 2 ? 7 : 8, ad = 5, sx = aw + 2 + 3, sz = ad + 2 + 3;
    const spots = [];
    const x00 = (cxs + 1 - aw) / 2;                               // (a column on the middle line, when the plot's middle and the pyramid's agree)
    for (let k = -Math.ceil(W / sx); k <= Math.ceil(W / sx); k++) {
      const x0 = Math.round(x00 + k * sx);
      if (x0 < m0 + 1 || x0 + aw - 1 > W - 2 - m0) continue;
      for (let z0 = m0 + 1; z0 + ad - 1 <= L - 3 - m0; z0 += sz) spots.push(R(x0, z0, x0 + aw - 1, z0 + ad - 1));
    }
    const cx = cxs / 2, cz = (C.z0 + C.z1) / 2;
    spots.sort((a, b) => Math.hypot((a.x0 + a.x1) / 2 - cx, (a.z0 + a.z1) / 2 - cz) - Math.hypot((b.x0 + b.x1) / 2 - cx, (b.z0 + b.z1) / 2 - cz) || a.x0 - b.x0 || a.z0 - b.z0);
    let made = 0;
    // (mirrored side to side, in pairs: a mastaba and its twin, or one on the middle line)
    for (const r of spots) {
      const t = R(cxs - r.x1, r.z0, cxs - r.x0, r.z1), one = !mirX || t.x0 === r.x0, set = one ? [r] : [r, t];
      if (made + set.length > 40) continue;
      if (set.some(q => !canBuild(p, q, 1))) continue;
      // the cell in front of its doorway stays open ground
      if (r.z1 + 2 > L - 1 - m0) continue;
      for (const q of set) if (put('mastaba', q, 'S', { parts: 1, names: ['Mastaba'] })) made++;
    }
  }
  return p;
}

// Pyramid chambers (pyramid phase 1): the fixed plan of a pyramid's floors. A square core on the centre lines,
// a corridor all round it, and a passage out from the corridor along each centre line to the outer wall
// (doorways out of the floor where they meet it). The four quarters outside the corridor hold the chambers:
// with 13 rooms or more, a chamber in each corner and two galleries beside it (12 in all); with 9 to 12, a hall
// along the north or south wall and a gallery on the east or west in each quarter (8); with fewer, one L-shaped
// chamber per quarter (4). A floor too small for that (the top of a pyramid) is one chamber. Mirrored both ways.
function genPyramid(W, L, n, o, rand) {
  void rand;
  const p = new Plan(W, L);
  const cw = clamp(o.corridor, 2, 6);
  const m = Math.min(W, L);
  // the core: about 3/10 of the floor across, and wide enough for a flight of stairs up the next floor (o.run);
  // the same odd or even as the floor, so it sits in the middle
  const fit = (c, N) => (N - c) % 2 ? c + 1 : c;
  const c0 = clamp(Math.max(Math.round(m * 0.3), (o.run | 0) + 2), 5, 40);
  const csx = fit(c0, W), csz = fit(c0, L);
  const cx0 = (W - csx) / 2, cz0 = (L - csz) / 2, cx1 = cx0 + csx - 1, cz1 = cz0 + csz - 1;
  const bx0 = cx0 - 1 - cw, bz0 = cz0 - 1 - cw, bx1 = cx1 + 1 + cw, bz1 = cz1 + 1 + cw;   // the corridor's outer edge
  const ax0 = Math.floor((W - cw) / 2), az0 = Math.floor((L - cw) / 2), ax1 = W - 1 - ax0, az1 = L - 1 - az0;   // the passages
  // room for a chamber 4 across in each corner and a gallery 4 across beside it
  const roomy = n > 1 && bx0 - 2 >= 4 && bz0 - 2 >= 4 && ax0 - 1 - bx0 >= 4 && az0 - 1 - bz0 >= 4;
  // too small for chambers: the ground floor takes the campus grid's rooms, a floor above it is one chamber
  if (!roomy && n > 1 && !o.upper) return genGrid(W, L, n, o, rand);
  // (a temple's top floor: the temple room, one room over the whole floor)
  if (!roomy || o.temple) {
    p.add('hub', o.temple ? (o.shrine ? 'Shrine' : 'Temple') : 'Core', [R(1, 1, W - 2, L - 2)], o.temple ? { temple: true } : undefined);
    p.entranceSides = o.entrances;
    return p;
  }
  const hub = p.add('hub', 'Core', [R(cx0, cz0, cx1, cz1)]);
  const pass = p.add('corridor', 'Passages', [
    R(bx0, bz0, bx1, cz0 - 2), R(bx0, cz1 + 2, bx1, bz1), R(bx0, bz0, cx0 - 2, bz1), R(cx1 + 2, bz0, bx1, bz1),
    R(ax0, 1, ax1, bz0 - 1), R(ax0, bz1 + 1, ax1, L - 2), R(1, az0, bx0 - 1, az1), R(bx1 + 1, az0, W - 2, az1)]);
  p.link(hub, pass, dw(o, csx));
  const NAME = { N: 'North', S: 'South', W: 'West', E: 'East' };
  for (const [ns, ew] of [['N', 'W'], ['N', 'E'], ['S', 'W'], ['S', 'E']]) {
    // the corner, the gallery along the north or south wall, and the one along the west or east wall
    const xc = ew === 'W' ? [1, bx0 - 2] : [bx1 + 2, W - 2], zc = ns === 'N' ? [1, bz0 - 2] : [bz1 + 2, L - 2];
    const xg = ew === 'W' ? [bx0, ax0 - 2] : [ax1 + 2, bx1], zg = ns === 'N' ? [bz0, az0 - 2] : [az1 + 2, bz1];
    const corner = R(xc[0], zc[0], xc[1], zc[1]), along = R(xg[0], zc[0], xg[1], zc[1]), side = R(xc[0], zg[0], xc[1], zg[1]);
    const strip = R(Math.min(corner.x0, along.x0), zc[0], Math.max(corner.x1, along.x1), zc[1]);
    if (n >= 13) {
      const c = p.add('room', NAME[ns] + '-' + NAME[ew] + ' Chamber', [corner]);
      const a = p.add('room', NAME[ns] + ' Gallery ' + NAME[ew], [along]);
      const b = p.add('room', NAME[ew] + ' Gallery ' + NAME[ns], [side]);
      p.link(a, pass, dw(o, cw)); p.link(b, pass, dw(o, cw)); p.link(c, a, dw(o, cw));
    } else if (n >= 9) {
      const a = p.add('room', NAME[ns] + ' Hall ' + NAME[ew], [strip]);
      const b = p.add('room', NAME[ew] + ' Gallery ' + NAME[ns], [side]);
      p.link(a, pass, dw(o, cw)); p.link(b, pass, dw(o, cw));
    } else {
      // (the side part runs on to the hall along the wall, so the L is one piece)
      const leg = ns === 'N' ? R(side.x0, strip.z1 + 1, side.x1, side.z1) : R(side.x0, side.z0, side.x1, strip.z0 - 1);
      const a = p.add('room', NAME[ns] + '-' + NAME[ew] + ' Chamber', [strip, leg]);
      p.link(a, pass, dw(o, cw));
    }
  }
  p.entranceSides = o.entrances;
  return p;
}

function genFactory(W, L, n, o, rand) { const p = new Plan(W, L); layFactory(p, o.factory, o.factoryFloor, n, o, rand); return p; }

export const STYLES = {
  cross: { label: 'Cross (hub with four arms and corner labs)', gen: genCross, sym: true },
  ring: { label: 'Ring (core, ring corridor, rooms around the edge)', gen: genRing, sym: true },
  spine: { label: 'Spine (central corridor with rooms both sides)', gen: genSpine, sym: true },
  grid: { label: 'Campus grid (blocks of rooms between streets)', gen: genGrid, sym: true },
  pavilion: { label: 'Pavilions (separate rooms joined by hallways)', gen: genPavilions },
  tower: { label: 'Wizard towers (a round tower and turrets, rising floor on floor)', gen: genTowers, round: true, repeat: true, spiral: true, sym: true, mirrorAxis: 'x' },
  warehouse: { label: 'Warehouse district (warehouses on loading yards along service roads)', gen: genWarehouse, district: true, sym: true },
  industrial: { label: 'Industrial zone (factories with yards along a main road)', gen: genIndustrial, district: true, sym: true },
  campus: { label: 'Factory campus (a great hall, offices, a power house and a tank yard along a works road)', gen: genCampus, district: true, sym: true, later: true },
  city: { label: 'Cityscape (street grid with buildings, parking lots and parks)', gen: genCity, district: true, sym: true },
  village: { label: 'Village (cottages along paths round a green)', gen: genVillage, district: true },
  town: { label: 'Town square (buildings round a market square)', gen: genTown, district: true, sym: true },
  suburb: { label: 'Suburb (houses with lawns along cul-de-sacs)', gen: genSuburb, district: true },
  castle: { label: 'Castle (curtain wall, towers and a gatehouse round a bailey)', gen: genCastle, district: true, castle: true },
  pyramid: { label: 'Pyramid (floors step in as they rise, under sloped or stepped faces)', gen: genPyramid, sym: true, pyramid: true },
  tomb: { label: 'Tomb (a building on the surface over levels dug into the ground)', gen: genTomb, tomb: true },
  necropolis: { label: 'Necropolis (a pyramid with temples, satellite pyramids and mastabas round it)', gen: genNecropolis, district: true, sym: true, mirrorAxis: 'x', pyramid: true, necropolis: true },
  factory: { label: 'Factory (a tall machine hall with side bays, galleries and a loading dock)', gen: genFactory, sym: true, repeat: true, factory: true },
};

// whether a style's rooms can be given sizes: not a pyramid's, a necropolis's or a tomb's, whose floors keep the
// shape their faces, or the levels above and below, need
// (nor a factory's: its walls stand on the frames of the hall)
export const roomsSizable = S => !STYLES[S.style]?.pyramid && !STYLES[S.style]?.tomb && !STYLES[S.style]?.factory;

// The room styles a pyramid's floors can take (its Floor plan setting): the pyramid chambers, or one of these
// fitted inside each floor. Each fills its floor's whole square, so the faces stand on walls all round.
// A step pyramid's stair up the front (pyramid phase 2): how high it stands (in blocks over the ground) at each
// distance d in from the ground floor's south wall, from the top floor's doorway (n floors, each inset in, each
// rise high) out to where it meets the ground: at each terrace it is the terrace or one step lower than the cell
// inward from it. Returns the heights from d = -reach to the top floor's wall.
// With land: the foot of the stair starts from a landing that deep in front of the wall, level with the first terrace
// (a triple stair's, where its three flights meet).
export function frontStairProfile(n, inset, rise, land = 0) {
  const top = (n - 1) * inset, surf = d => d < 0 ? (d >= -land ? rise : 0) : Math.min(n - 1, Math.floor(d / inset) + 1) * rise;
  const h = new Map([[top, (n - 1) * rise]]);
  let d = top;
  while (h.get(d) > 0) { d--; h.set(d, Math.max(surf(d), h.get(d + 1) - 1)); }
  return { h, surf, top, from: d + 1 };
}
export const PYRAMID_ROOMS = ['chambers', 'spine', 'grid', 'cross'];
// a stair up the front: a step pyramid's when asked for, a temple's and a ziggurat's always (pyramid phases 4 and 7)
export const pyramidFront = (cfg, plan) => plan === 'temple' || plan === 'ziggurat' || (plan === 'step' && ['front', 'four', 'triple'].includes(cfg.pyramidStairs));
// a triple stair (pyramid phase 7): one flight straight out and one along the wall from either side, meeting under a
// gate on the first terrace; a ziggurat's unless another is set. Mirrored both ways, each side has one straight stair
// instead: three flights on every side would close all the ground floor's doorways.
export const pyramidTriple = (cfg, plan) => pyramidFront(cfg, plan) && !cfg.symmetric && (cfg.pyramidStairs === 'triple' || (plan === 'ziggurat' && !['front', 'four'].includes(cfg.pyramidStairs)));
export const TRIPLE_LAND = 3;   // the landing's depth, and the width of the flights along the wall
// the sides with an outside stair up them: the front (south); all four when set or when the plan is mirrored both
// ways; the front and back when it is mirrored front to back
export const pyramidStairSides = (cfg, plan) => !pyramidFront(cfg, plan) ? []
  : cfg.pyramidStairs === 'four' || cfg.symmetric ? ['S', 'N', 'E', 'W']
  : (symAxes(cfg) || []).includes('z') ? ['S', 'N'] : ['S'];
// a pyramid's plan, True or Step picked from the seed when it is not set
export const pyramidPlanOf = cfg => ['true', 'step', 'temple', 'ziggurat', 'nubian', 'tombworld'].includes(cfg.pyramidPlan) ? cfg.pyramidPlan
  : (Math.imul((cfg.seed | 0) ^ 0x2f6b1c4d, 2654435761) >>> 0) % 2 ? 'step' : 'true';
// the plans whose faces rise over the whole building (the others have open terraces)
export const pyramidFaced = plan => plan === 'true' || pyramidSteep(plan);
// and of those the steep ones, their faces rising two blocks for each one in
export const pyramidSteep = plan => plan === 'nubian' || plan === 'tombworld';
// what stands on top (pyramid phase 7): 'capstone', 'platform' (a landing pad), 'temple' (the top floor one temple
// room), 'comb' (that with a roof comb), or 'flat'. Left to the plan: a capstone on faces, a temple room on a temple
// or ziggurat, a flat roof on a step pyramid.
export const pyramidTopOf = (cfg, plan) => ['capstone', 'platform', 'temple', 'comb'].includes(cfg.pyramidTop) ? cfg.pyramidTop
  : pyramidFaced(plan) ? 'capstone' : plan === 'temple' ? (cfg.roofComb ? 'comb' : 'temple') : plan === 'ziggurat' ? 'temple' : 'flat';
// whether the top floor is one temple room (a temple's and a ziggurat's always is, under any top)
export const pyramidTempleRoom = (cfg, plan) => plan === 'temple' || plan === 'ziggurat' || ['temple', 'comb'].includes(pyramidTopOf(cfg, plan));
// the sides a Nubian pyramid has a chapel on, or a tomb-world pyramid a portal: the front, and its mirror images
export const chapelSides = cfg => cfg.symmetric ? ['S', 'N', 'E', 'W'] : (symAxes(cfg) || []).includes('z') ? ['S', 'N'] : ['S'];

// ---------------------------------------------------------------- tombs (tomb phase 3)
// A tomb: a small building on the surface and levels dug into the ground below it (tombLays in plans.js stacks
// them: the deepest level is floor 1, the surface building the top floor). Laid out along an axis, the plot's
// longer side, with the way in at its south (or east) end. With descending corridors each level runs on from
// the one above, further along the axis (the Valley of the Kings): a stair hall where the flight comes down from
// the level above, a passage (side chambers along it, or rows of crypts), a pillared hall, and a stairwell down
// to the next level; the deepest level ends in an antechamber and the burial chamber, with a way back up to the
// surface beside it. With stair halls the levels are stacked under the building, each reached by a flight in
// the stair hall under the one above. Returns the geometry both the plans and the builder use.
export function tombGeom(cfg, W, L) {
  const horiz = W > L, U = horiz ? W : L, V = horiz ? L : W;
  const cw = clamp(cfg.corridor | 0 || 3, 3, 5);
  const rise = Math.max(3, cfg.storeyH | 0 || 6) + 1;
  const hall = cfg.tombDescent === 'hall';
  const axis = ['straight', 'bent', 'cross'].includes(cfg.tombAxis) ? cfg.tombAxis : 'straight';
  const fitw = w => (V - w) % 2 ? w + 1 : w;                 // the same odd or even as the plot, so it centres
  // a stair hall: a flight 2 wide beside a wall, and room to pass it (stair halls: two flights, the one down and
  // the one up, beside opposite walls)
  const dW = fitw(Math.max(hall ? 9 : 5, cw));
  const ov = rise + (hall ? 6 : 4);                          // its length: the flight, a step at its foot and a landing (stair halls: two flights)
  const sd = ov + 4;                                         // the surface building's depth along the axis
  const want = clamp(cfg.tombLevels | 0 || 2, 1, 4);
  // descending corridors: each level ov + ph + 2 along the axis (stair hall, wall, passage and hall, wall), the
  // stairwell down shared with the next level's stair hall; the passage and hall at least 3 + 1 + 9
  const share = D => Math.floor((U - 1 - D * (ov + 2)) / D);
  let D = want;
  if (!hall) while (D > 1 && share(D) < 13) D--;
  const ph = hall ? U - 2 - ov - 1 : share(D);
  const ok = ph >= 13 && V >= 17;
  const pl = clamp(Math.round(ph * (cfg.cryptHalls ? 0.5 : 0.3)), 4, ph - 9);
  // (a bend that would leave the burial chamber under 9 across, beside the way back, is not made)
  let jog = axis === 'bent' && !hall ? Math.max(cw + 3, Math.round(V * 0.18)) : 0;
  if (V - 14 - 2 * jog < 9) jog = 0;
  const levels = [];
  for (let j = 1, hi = U - 2; j <= D; j++) {
    const hallOff = jog && j % 2 ? jog : 0, landOff = jog && (j - 1) % 2 ? jog : 0;
    const lv = { j, hi, landOff, hallOff };
    lv.land = [hi - ov + 1, hi];
    lv.pass = [hi - ov - pl, hi - ov - 1];
    lv.hall = [j === D || hall ? 1 : hi - ov - ph, lv.pass[0] - 2];
    lv.down = j < D && !hall ? [lv.hall[0] - 1 - ov, lv.hall[0] - 2] : null;
    levels.push(lv);
    hi = hall ? hi : lv.hall[0] - 2;
  }
  return { horiz, U, V, cw, dW, ov, sd, rise, hall, axis, D, ok, fitw, levels, jog,
    entrance: ['mastaba', 'pylon', 'rock', 'pyramid'].includes(cfg.tombEntrance) ? cfg.tombEntrance : 'mastaba' };
}

function genTomb(W, L, n, o, rand) {
  const g = o.tomb, p = new Plan(W, L), { U, V, cw, dW, sd, fitw } = g;
  // (u, v): along the axis from the far end, and across it; the way in is at u = U - 1
  const map = (u0, v0, u1, v1) => g.horiz ? R(u0, v0, u1, v1) : R(v0, u0, v1, u1);
  const band = (w, off = 0) => { const v0 = Math.floor((V - w) / 2) + off; return [v0, v0 + w - 1]; };
  const side = g.horiz ? 'E' : 'S';
  const j = o.tombLevel | 0;
  if (j === 0 || !g.ok) {
    // the surface building: a chapel over the first stair hall, with the way in at its front
    const sw = g.entrance === 'pyramid' ? fitw(clamp(sd, dW + 6, V - 2)) : fitw(clamp(Math.round(V * 0.5), dW + 6, V - 2));
    const [v0, v1] = band(sw);
    const chapel = p.add('hub', g.entrance === 'pyramid' ? 'Pyramid Chapel' : g.entrance === 'rock' ? 'Rock-cut Hall' : 'Chapel', [map(U - 1 - sd, v0, U - 2, v1)], { tombStairTop: true, ...(g.hall ? { shape: 'rect' } : {}) });   // (over a stair hall: square too, as the flight comes up by its walls)
    if (g.entrance === 'pylon') {
      // two pylons flank the front, each a tall tower with a door into the chapel
      const pw = clamp(Math.round(sw * 0.3), 5, 9), pd = clamp(Math.round(sd * 0.45), 5, 9);
      if (v0 - 2 - pw >= 1) {
        const a = p.add('room', g.horiz ? 'North Pylon' : 'West Pylon', [map(U - 1 - pd, v0 - 1 - pw, U - 2, v0 - 2)], { pylon: true });
        const b = p.add('room', g.horiz ? 'South Pylon' : 'East Pylon', [map(U - 1 - pd, v1 + 2, U - 2, v1 + 1 + pw)], { pylon: true });
        p.link(chapel, a, 1); p.link(chapel, b, 1);
      }
    }
    p.entranceSides = [side];
    return p;
  }
  const lv = g.levels[j - 1], deepest = j === g.D;
  const [l0, l1] = band(dW, lv.landOff);
  const land = p.add('room', 'Stair Hall', [map(lv.land[0], l0, lv.land[1], l1)], { tombStair: true, shape: 'rect' });   // (square whatever the room shape: its flights need the corners)
  // the passage: straight on from the stair hall, or (bent axis) stepping across to the hall's line halfway
  const [p0, p1] = band(cw, lv.landOff), [q0, q1] = band(cw, lv.hallOff);
  const pa = lv.pass[0], pb = lv.pass[1];
  let passRects;
  if (lv.landOff === lv.hallOff) passRects = [map(pa, p0, pb, p1)];
  else {
    const um = Math.round((pa + pb) / 2);
    passRects = [map(um - cw + 1, p0, pb, p1), map(um - cw + 1, Math.min(p0, q0), um, Math.max(p1, q1)), map(pa, q0, um, q1)];
  }
  const crypts = !!o.tombCrypts, wellOn = !!o.tombWell && !g.hall && !deepest && lv.landOff === lv.hallOff && pb - pa + 1 >= 9;
  const passName = deepest && !crypts && lv.landOff === lv.hallOff ? 'Antechamber' : crypts ? 'Crypt Gallery' : `Passage ${j}`;
  // the deepest level's passage is a room, so the level has two at least
  // (an antechamber 5 across at least, so it is a room you can use)
  const ante = deepest && !crypts && lv.landOff === lv.hallOff;
  let [s0, s1] = [p0, p1];          // the passage's sides, where side chambers open off it
  if (ante) { [s0, s1] = band(fitw(Math.max(cw + 2, 5)), lv.hallOff); passRects = [map(pa, s0, pb, s1)]; }
  const pass = p.add(ante ? 'room' : 'corridor', passName, passRects,
    wellOn ? { well: (() => { const m = Math.round((pa + pb) / 2); return map(m - 1, p0, m + 1, p1); })() } : {});
  p.link(land, pass, dw(o, cw));
  // side chambers (or crypts) along a straight passage, both sides, as many as the room count allows
  if (lv.landOff === lv.hallOff) {
    const depth = crypts ? 5 : clamp(Math.floor((V - 2 - (s1 - s0 + 1)) / 2) - 2, 4, 10);
    const len = crypts ? 4 : clamp(Math.round((pb - pa + 1) / 2), 6, 10);
    const per = Math.floor((pb - pa + 2) / (len + 1));
    const room = s0 - 2 - depth >= 1 && s1 + 1 + depth <= V - 2;
    const want = crypts ? per * 2 : Math.max(0, Math.round(n / g.D) - 1);
    let made = 0;
    if (room) for (let i = 0; i < per && made < want; i++) {
      const u1 = pb - i * (len + 1), u0 = u1 - len + 1;
      if (u0 < pa) break;
      for (const s of [-1, 1]) {
        if (made >= want) break;
        const r = s < 0 ? map(u0, s0 - 1 - depth, u1, s0 - 2) : map(u0, s1 + 2, u1, s1 + 1 + depth);
        const nm = crypts ? `Crypt ${made + 1}` : `${s < 0 ? (g.horiz ? 'North' : 'West') : (g.horiz ? 'South' : 'East')} Chamber ${i + 1}`;
        const c = p.add('room', j > 1 ? `${nm}, level ${j}` : nm, [r]);
        p.link(pass, c, crypts ? 2 : dw(o, cw));
        made++;
      }
    }
  }
  // the hall: pillared; the deepest is the burial chamber, cross-shaped on a cross plan, with the way back
  // up to the surface beside it
  const hw0 = fitw(clamp(Math.round(V * 0.6), dW + 4, V - 2 - 2 * g.jog));
  const hw = deepest && !g.hall ? Math.min(hw0, fitw(V - 2 - 12 - 2 * g.jog)) : hw0;
  const [h0, h1] = band(hw, lv.hallOff), [ha, hb] = lv.hall;
  let hallRects = [map(ha, h0, hb, h1)];
  if (deepest && g.axis === 'cross' && hb - ha >= 10 && hw >= 11) {
    const aw = fitw(Math.max(5, Math.round(hw / 3) | 1)), [c0, c1] = band(aw, lv.hallOff), um = Math.round((ha + hb) / 2), ua = um - (aw >> 1);
    hallRects = [map(ha, c0, hb, c1), map(ua, h0, ua + aw - 1, h1)];
  }
  const hallSp = p.add('hub', deepest ? 'Burial Chamber' : j > 1 ? `Pillared Hall, level ${j}` : 'Pillared Hall', hallRects, { pillared: true });
  p.link(pass, hallSp, dw(o, cw));
  if (lv.down) {
    const [d0, d1] = band(dW, lv.hallOff);
    const down = p.add('room', 'Stairwell', [map(lv.down[0], d0, lv.down[1], d1)], { shape: 'rect' });
    p.link(hallSp, down, dw(o, cw));
  }
  if (deepest && !g.hall) {
    // a shaft 3 across beside the burial chamber, level with its middle, on the side away from a bend
    const um = Math.round((ha + hb) / 2), s = lv.hallOff > 0 ? -1 : 1;
    const r = s > 0 ? map(um - 1, h1 + 2, um + 1, h1 + 4) : map(um - 1, h0 - 4, um + 1, h0 - 2);
    const wb = p.add('corridor', 'Way Back', [r], { wayBack: true });
    p.link(hallSp, wb, 1);
  }
  p.entranceSides = [];
  void rand;
  return p;
}

// ---------------------------------------------------------------- rasterize

// mask (optional): cells the floor may use. Upper floors pass the cells above the floor below (and any
// overhang), so rooms are clipped to it; clipped rooms grow into the space left over and rooms too small
// to use are merged into a neighbour. atrium (optional): {void, ring, base} an open well with a gallery.
// the largest plot, either way: the Width and Length boxes stop at 256, room sizes may grow the plot up to this
// (a heavy 3-floor district at 400 builds in about 13 s in the browser, and past it the auto-lights run out)
export const MAX_PLOT = 400;
// Randomize never makes a plot larger than it could before MAX_PLOT was raised from 300 (pipeline.js randomBase)
export const RANDOM_PLOT = 300;

export function generate(cfg, mask = null, atrium = null) {
  // (a pyramid's upper floors can be smaller than any footprint: down to 9 across at its top)
  const least = cfg.pyramidFloor ? 9 : 24;
  let W = clamp(cfg.width | 0, least, MAX_PLOT), L = clamp(cfg.length | 0, least, MAX_PLOT);
  // odd room sizes: an odd footprint (one block larger, or smaller at the largest), so rooms centred on it
  // (a mirrored plan's middle rooms, a ring's core) come out odd too (oddrooms.js)
  // (a pyramid floor keeps its square; a tomb's levels keep the plot, so they line up along its axis)
  if (cfg.oddRooms && !cfg.pyramidFloor && cfg.style !== 'tomb') { W = oddSize(W); L = oddSize(L); }
  if (STYLES[cfg.style]?.factory) [W, L] = factoryPlot(cfg, W, L);
  const o = { allPieces: !!cfg.allPieces, thinHalls: !!cfg.thinHalls, hallCore: cfg.hallCore, corridor: clamp(cfg.corridor | 0, 2, 9), door: clamp(cfg.door | 0, 1, 9), hall: clamp(cfg.hall | 0 || 6, 1, 40), noHalls: !!cfg.noHalls, tunnel: cfg.fineDetail === 'tiles' && !!cfg.tunnels && cfg.tunnels !== 'off' && cfg.skybridge !== false, spokes: cfg.fineDetail === 'tiles' && !!cfg.tunnels && cfg.tunnels !== 'off' && /^(ring|cross)$/.test(cfg.style || '') && (cfg.tunnelBays === false ? 'plain' : 'bays'), roomShape: cfg.roomShape || 'rect', seed: cfg.seed | 0, entrances: cfg.entrances || ['N', 'S', 'E', 'W'], center: cfg.center || 'hub', sym: false, hang: cfg.hang | 0 };
  // the wall a flight of stairs needs (its steps and a landing), so district buildings can be sized to fit one
  const up = (cfg.floors | 0) > 1 ? Math.max(3, cfg.storeyH | 0 || 6) + 1 + (cfg.service ? clamp(cfg.serviceH | 0 || 2, 1, 4) : 0) : 0;
  const down = Math.max(cfg.basement ? Math.max(2, cfg.basementH | 0) + 1 : 0, (cfg.cryptLevels | 0) > 0 && !cfg.style?.startsWith('tomb') ? 6 : 0);
  o.run = Math.max(up, down) ? Math.max(up, down) + 4 : 0;
  o.streets = streetsOn(cfg);
  o.water = !!cfg.water;
  o.odd = !!cfg.oddRooms && cfg.style !== 'tomb';
  o.upper = !!cfg.pyramidFloor;      // a pyramid's floor above the ground
  o.temple = !!cfg.templeRoom;       // a temple's top floor (pyramid phase 4)
  o.shrine = cfg.templeRoom === 'shrine';   // a ziggurat's (pyramid phase 7)
  o.rounds = !!cfg.roundCrossings && crossingsPossible(cfg);   // (crossings.js)
  o.sizes = cfg.roomSizes || null;   // the rooms given a size: { name: { w, l } } (plans.js roomSizes)
  o.bsizes = cfg.buildingSizes || null;   // a district's buildings given a size, by their front room's name
  if (o.bsizes && !o.sizes) o.sizes = {};
  // the size set for all rooms (Rooms list): every room without a size of its own, on every floor (not corridors,
  // towers or stair towers)
  o.all = cfg.allRoomSize && ((cfg.allRoomSize.w | 0) > 0 || (cfg.allRoomSize.l | 0) > 0) ? cfg.allRoomSize : null;
  if (o.all && !o.sizes) o.sizes = {};
  o.grow = cfg.growLines || null;    // lines to stretch the ground floor along for sized rooms above (plans.js)
  if (o.grow && !o.sizes) o.sizes = {};
  // two or more flights stacked in one building take separate walls: then it is that deep as well
  o.deep = 0;   // stacked floors that do not fit a second straight flight take a spiral stair instead
  const rand = rng(cfg.seed || 1);
  // a pyramid's floors: its chambers, or the room style its Floor plan names (the chambers on a floor under 25
  // across, too small for the others)
  const pr = cfg.style === 'pyramid' && PYRAMID_ROOMS.includes(cfg.pyramidRooms) && cfg.pyramidRooms !== 'chambers' && Math.min(W, L) >= 25 ? cfg.pyramidRooms : null;
  const style = pr ? STYLES[pr] : STYLES[cfg.style] || STYLES.cross;
  o.sym = style.sym ? symAxes(cfg, W, L, style) : null;   // the axes the plan mirrors on, for the styles that allow it
  if (style.necropolis) { o.sym = null; o.roomShape = 'rect'; }                 // (a necropolis lays itself out mirrored, side to side only)
  if (style.round) o.roomShape = 'round';           // wizard towers: every room is circular
  if (style.castle) { o.castle = castleOpts(cfg); o.floors = cfg.floors | 0; }
  // (laid out on its own, without its pyramid from plans.js: the pyramid's block is one square hall)
  if (style.necropolis) o.necro = { core: cfg.necro ? cfg.necro.core : null, axes: cfg.necro ? cfg.necro.axes : symAxes(cfg, W, L, style) || [], sats: clamp(cfg.necroSats | 0, 0, 3), decor: !!cfg.necroDecor, back: cfg.necroPlace === 'back', causeway: cfg.causeway !== false, enclosure: cfg.enclosure, avenue: cfg.avenue, lake: !!cfg.sacredLake, mastabas: !!cfg.mastabas, court: cfg.necro?.court | 0 };
  if (style.tomb) { o.tomb = tombGeom(cfg, W, L); o.tombLevel = cfg.tombLevel | 0; o.tombCrypts = !!cfg.cryptHalls; o.tombWell = !!cfg.tombWell; o.sizes = o.all = o.grow = null; }
  if (style.factory) { o.factory = factoryGeom(cfg, W, L); o.factoryFloor = cfg.factoryFloor | 0; o.roomShape = 'rect'; o.sizes = o.all = o.grow = null; }
  const plan = style.gen(W, L, clamp(cfg.rooms | 0, 1, 40), o, rand);
  const out = rasterize(plan, o, mask, atrium);
  // (now and then the walls a round crossing moves leave part of the plan with no way in: then it goes without)
  let best = out;
  if (out.rounds && out.unreachable.length) { const bare = generate({ ...cfg, roundCrossings: false }, mask, atrium); if (bare.unreachable.length < out.unreachable.length) best = bare; }
  return best;
}

// the odd size nearest n: one more, or one less past the largest footprint
export const oddSize = n => n % 2 ? n : n < MAX_PLOT ? n + 1 : n - 1;

// Symmetry: cfg.symmetric (Mirror both axes) mirrors the plan on both axes; cfg.mirror (Mirror one axis)
// on one only: left to right ('x') on a plot wider than long, front to back ('z') on one longer than wide,
// either (the seed picks) on a square plot, unless the style names its own axis. Returns the axes, or null.
export function symAxes(cfg, W = cfg.width | 0, L = cfg.length | 0, style = STYLES[cfg.style] || STYLES.cross) {
  if (cfg.symmetric) return ['x', 'z'];
  if (!cfg.mirror) return null;
  if (style.factory) return [factoryAcross(cfg) ? 'z' : 'x'];          // (side to side: its front and back differ)
  return [cfg.mirrorAxis || style.mirrorAxis || (W > L ? 'x' : L > W ? 'z' : ((cfg.seed | 0) >> 2) & 1 ? 'z' : 'x')];
}

const isBuilt = t => t === FLOOR || t === WALL || t === DOOR || t === VOID;

// cells an upper floor may use above `below`: building cells whose whole 3×3 neighbourhood is building,
// so the upper floor's walls also stand on the floor below. An atrium's open well counts as building:
// the floor above it may span it.
export function insideOf(below) {
  const { W, L, type } = below;
  const m = new Uint8Array(W * L);
  for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
    let ok = true;
    for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1; dx++) if (!isBuilt(type[x + dx + (z + dz) * W])) { ok = false; break; }
    m[x + z * W] = ok ? 1 : 0;
  }
  return m;
}

// Buildings a block apart share that block as wall: a slot 1 wide between them is no way through. Done once every floor is laid out, as
// the floors above stand on each building by itself
export function closeSlots(lays) {
  // (again while there are any: one closed can be the wall another needs on its side)
  for (const l of new Set(lays)) for (let more = true, k = 0; more && k < 4; k++) {
    more = false; const { W, L, type } = l, was = type.slice(), t = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? OUT : was[x + W * z];
    for (const [dx, dz] of [[1, 0], [0, 1]]) for (let c = 1; c < (dx ? L : W) - 1; c++) for (let u = 1, n = 0; u < (dx ? W : L); u++) {
      const x = dx ? u : c, z = dx ? c : u;
      if ((t(x, z) === OUT || t(x, z) === COURT) && t(x + dz, z + dx) === WALL && t(x - dz, z - dx) === WALL) { n++; continue; }
      // (the way along to a front door stays open: a door beside one end, open ground at the other)
      const end = (v, out) => { const a = dx ? v : c, b = dx ? c : v; return t(a, b) === OUT && (out || t(a + dz, b + dx) === DOOR || t(a - dz, b - dx) === DOOR); }, way = n >= 3 && lays[0].district && !lays[0].necro && (end(u - n - 1) && end(u, true) || end(u) && end(u - n - 1, true));
      if (n >= 3 && !way) for (let q = u - n; q < u; q++, more = true) type[dx ? q + W * c : c + W * q] = WALL;
      n = 0;
    }
  }
  return lays;
}

// the building cells of a plan grown outwards by d (a square neighbourhood), as a plan-like {W, L, type}
export function grown(lay, d) {
  const { W, L, type } = lay;
  const t = new Uint8Array(W * L);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (!isBuilt(type[x + z * W])) continue;
    for (let dz = -d; dz <= d; dz++) for (let dx = -d; dx <= d; dx++) {
      const nx = x + dx, nz = z + dz;
      if (nx >= 0 && nz >= 0 && nx < W && nz < L) t[nx + nz * W] = FLOOR;
    }
  }
  return { W, L, type: t };
}

// its round crossings, moved along with it
const movedRounds = (lay, ox, oz) => lay.rounds ? { rounds: lay.rounds.map(q => ({ ...q, x: q.x + ox, z: q.z + oz, x0: q.x0 + ox, x1: q.x1 + ox, z0: q.z0 + oz, z1: q.z1 + oz })) } : {};
// a plan moved d cells in from every edge of a grid 2d larger, so upper floors have room to overhang it
export function padLay(lay, d) {
  if (!d) return lay;
  const W = lay.W + 2 * d, L = lay.L + 2 * d, N = W * L;
  const type = new Uint8Array(N), sid = new Int16Array(N).fill(-1);
  const mv = i => (i % lay.W + d) + ((i / lay.W | 0) + d) * W;
  const ground = lay.ground ? new Uint8Array(N) : null;
  for (let i = 0; i < lay.W * lay.L; i++) { type[mv(i)] = lay.type[i]; sid[mv(i)] = lay.sid[i]; if (ground) ground[mv(i)] = lay.ground[i]; }
  const shift = c => [c[0] + d, c[1] + d];
  const spaces = lay.spaces.map(s => ({ ...s,
    rects: (s.rects || []).map(r => ({ x0: r.x0 + d, z0: r.z0 + d, x1: r.x1 + d, z1: r.z1 + d })),
    box: s.box && { x0: s.box.x0 + d, z0: s.box.z0 + d, x1: s.box.x1 + d, z1: s.box.z1 + d },
    round: s.round && { ...s.round, ax: s.round.ax + d, az: s.round.az + d, bx: s.round.bx + d, bz: s.round.bz + d } }));
  return { ...lay, W, L, type, sid, spaces, pad: d, ground, ...movedRounds(lay, d, d),
    doors: lay.doors.map(dr => ({ ...dr, cells: dr.cells.map(shift) })),
    entrances: lay.entrances.map(e => ({ ...e, cells: e.cells.map(shift) })),
    ...(lay.sideDoors ? { sideDoors: lay.sideDoors.map(e => ({ ...e, cells: e.cells.map(shift) })) } : {}),
    courts: lay.courts.map(cs => cs.map(mv)) };
}

// lay set into a grid W × L at (ox, oz), its space ids moved on by ids (a necropolis's pyramid, plans.js)
export function offsetLay(lay, W, L, ox, oz, ids = 0) {
  const N = W * L, type = new Uint8Array(N), sid = new Int16Array(N).fill(-1);
  const mv = i => (i % lay.W + ox) + ((i / lay.W | 0) + oz) * W;
  for (let i = 0; i < lay.W * lay.L; i++) { type[mv(i)] = lay.type[i]; sid[mv(i)] = lay.sid[i] >= 0 ? lay.sid[i] + ids : -1; }
  const sh = r => r && { x0: r.x0 + ox, z0: r.z0 + oz, x1: r.x1 + ox, z1: r.z1 + oz };
  const shift = c => [c[0] + ox, c[1] + oz];
  const spaces = lay.spaces.map(s => ({ ...s, id: s.id + ids, rects: (s.rects || []).map(sh), box: sh(s.box),
    round: s.round && { ...s.round, ax: s.round.ax + ox, az: s.round.az + oz, bx: s.round.bx + ox, bz: s.round.bz + oz } }));
  return { ...lay, W, L, type, sid, spaces, ground: null, ...movedRounds(lay, ox, oz),
    doors: lay.doors.map(dr => ({ ...dr, a: dr.a + ids, b: dr.b + ids, cells: dr.cells.map(shift) })),
    entrances: lay.entrances.map(e => ({ ...e, space: e.space + ids, cells: e.cells.map(shift) })),
    ...(lay.sideDoors ? { sideDoors: lay.sideDoors.map(e => ({ ...e, space: e.space + ids, cells: e.cells.map(shift) })) } : {}),
    courts: lay.courts.map(cs => cs.map(mv)) };
}

// The open well of an atrium: the middle of the core (or the largest room) with its corners cut off, so
// it reads as an octagon. Returns {void, space, box} or null when no room is large enough.
export function atriumVoid(lay, wide = false) {
  const live = lay.spaces.filter(s => s.box && s.area > 0 && s.kind !== 'corridor');
  const sp = live.find(s => s.kind === 'hub') || live.sort((a, b) => b.area - a.area)[0];
  if (!sp) return null;
  const { W, L } = lay, b = sp.box;
  const w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1;
  const m = wide ? 3 : Math.max(2, Math.round(Math.min(w, l) * 0.22));      // (wide: a grand hall's, monuments.js)
  const x0 = b.x0 + m, x1 = b.x1 - m, z0 = b.z0 + m, z1 = b.z1 - m;
  if (x1 - x0 < 2 || z1 - z0 < 2) return null;
  const cut = Math.floor(Math.min(x1 - x0 + 1, z1 - z0 + 1) / 3);
  const v = new Uint8Array(W * L);
  let n = 0;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const i = Math.min(x - x0, x1 - x), j = Math.min(z - z0, z1 - z);
    if (i + j < cut) continue;
    if (lay.type[x + z * W] !== FLOOR || lay.sid[x + z * W] !== sp.id) return null;
    v[x + z * W] = 1; n++;
  }
  return n >= 9 ? { void: v, space: sp.id, box: { x0, z0, x1, z1 } } : null;
}

// Chebyshev distance from every cell to the nearest set cell of m (capped at cap + 1)
function distTo(m, W, L, cap) {
  const d = new Uint8Array(W * L).fill(cap + 1);
  for (let i = 0; i < W * L; i++) {
    if (!m[i]) continue;
    const x = i % W, z = (i / W) | 0;
    for (let dz = -cap; dz <= cap; dz++) for (let dx = -cap; dx <= cap; dx++) {
      const nx = x + dx, nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= L) continue;
      const k = Math.max(Math.abs(dx), Math.abs(dz)), j = nx + nz * W;
      if (k < d[j]) d[j] = k;
    }
  }
  return d;
}

// An upper floor with its own plan, above the floor below. Clipping can cut a plan apart, so try a few
// variations of the seed and keep the first whose rooms all connect (else the one with fewest cut off).
// opt: {ground, overhang} lets the floor reach up to `overhang` cells past the floor below (never more
// than that past the ground floor); {keep} limits it to the cells massing gives this floor; {atrium, ring} keeps an atrium well open with a gallery around it.
export function generateUpper(cfg, below, tries = 12, opt = {}) {
  const { W, L } = below;
  const d = opt.overhang | 0;
  let base = insideOf(below);
  if (d > 0) {
    const a = insideOf(grown(below, d)), g = insideOf(grown(opt.ground || below, d));
    base = a.map((v, i) => v && g[i] ? 1 : 0);
  }
  if (opt.keep) base = base.map((v, i) => v && opt.keep[i] ? 1 : 0);   // massing: only where this floor's volumes stand
  let mask = base, atrium = null;
  if (opt.atrium) {
    const ring = Math.max(2, opt.ring | 0 || 3);
    const dist = distTo(opt.atrium, W, L, ring + 2);
    // (between pavilions the gallery takes the hall's whole block, so no corner of it is left over as a room)
    if (cfg.hallCore?.add) {
      const g = opt.ground, at = opt.atrium.findIndex(v => v), hub = distTo(g.sid.map((s, i) => s === g.sid[at] && g.type[i] === FLOOR ? 1 : 0), W, L, 1);
      for (let i = 0; i < dist.length; i++) if (hub[i] <= 1) dist[i] = Math.min(dist[i], ring + hub[i]);
    }
    mask = base.map((v, i) => v && dist[i] > ring + 1 ? 1 : 0);
    atrium = { void: opt.atrium, dist, ring, base };
  }
  // a pyramid's floor (opt.inset): laid out on its own square, that many cells in from every edge, and moved
  // into place
  const n = opt.inset | 0, w = W - 2 * n, l = L - 2 * n;
  const crop = a => {
    if (!n || !a) return a;
    const c = new a.constructor(w * l);
    for (let z = 0; z < l; z++) for (let x = 0; x < w; x++) c[x + z * w] = a[x + n + (z + n) * W];
    return c;
  };
  const cm = crop(mask), ca = atrium && n ? { void: crop(atrium.void), dist: crop(atrium.dist), ring: atrium.ring, base: crop(atrium.base) } : atrium;
  let best = null;
  for (let t = 0; t < tries; t++) {
    const seed = (cfg.seed | 0) + t * 7919;
    const lay = (at, more) => n ? padLay(generate({ ...cfg, width: w, length: l, seed, pyramidFloor: true }, cm, at), n)
      : generate({ ...cfg, width: W - (cfg.hallCore?.add?.[0] || 0), length: L - (cfg.hallCore?.add?.[1] || 0), seed, tunnelBays: false, ...more }, mask, at);       // (its tunnels don't stand on the ones below, so they have no bays)
    let g = lay(ca);
    // where part of the floor was cut off: with the strips left out of the gallery, with corridors 2 wide kept, with all the pieces of them
    if (g.dropped > 60) for (const more of [{}, { thinHalls: true }, { thinHalls: true, allPieces: true }]) for (const at of ca ? [ca, { ...ca, strips: true }] : [ca]) {
      if (g.dropped <= 60) break;
      const all = lay(at, more); if (all.dropped < g.dropped) g = all;
    }
    const rooms = g.spaces.filter(s => s.area > 0 && s.kind !== 'corridor').length;
    g.seedUsed = seed;
    // (with odd room sizes, a variation whose rooms all come out odd is preferred)
    // (and one with no doorway squeezed narrow by the walls below)
    // (and above all one with nothing cut off)
    const lost = n || g.dropped <= 60 ? 0 : g.dropped, tight = n ? 0 : g.tight || 0, score = lost * 100 + g.unreachable.length * 1000 + (g.oddLeft || 0) * 50 + tight * 20 - rooms;
    if (!best || score < best.score) best = { g, score };
    if (!g.unreachable.length && rooms > 0 && !g.oddLeft && !tight && !lost) break;
  }
  return best.g;
}

// a room is usable when it holds a 4×4 square of floor and at least 20 cells
export const MIN_ROOM = { side: 4, area: 20 };
export function usable(lay, s) {
  const { W, L, type, sid } = lay;
  if (s.area < MIN_ROOM.area || !s.box) return false;
  const k = MIN_ROOM.side, b = s.box;
  for (let z = b.z0; z + k - 1 <= b.z1; z++) for (let x = b.x0; x + k - 1 <= b.x1; x++) {
    let ok = true;
    for (let dz = 0; dz < k && ok; dz++) for (let dx = 0; dx < k; dx++) { const i = x + dx + (z + dz) * W; if (type[i] !== FLOOR || sid[i] !== s.id) { ok = false; break; } }
    if (ok) return true;
  }
  return false;
}

function rasterize(plan, o, mask = null, atrium = null) {
  // (W, L and the grids change only where room sizes grow the footprint)
  let { W, L } = plan;
  let N = W * L;
  let type = new Uint8Array(N), sid = new Int16Array(N).fill(-1);
  const at = (x, z) => x + z * W;
  const inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  const warnings = [];
  // a doorway sits exactly in the middle of its wall, so it is one wider (or narrower) when its width and the wall's
  // length differ in odd and even: always on symmetric plans, and elsewhere where the wall is short enough for it to
  // show, as at the end of a corridor (a longer wall leaves it half a block off its middle)
  const fitW = (w, span) => !(o.sym || o.necro?.axes.length) && span - w > 6 || (span - w) % 2 === 0 ? w : w + 1 <= span ? w + 1 : Math.max(1, w - 1);
  for (const s of plan.spaces) {
    let area = 0;
    for (const r of s.rects) {
      for (let z = Math.max(1, r.z0); z <= Math.min(L - 2, r.z1); z++) for (let x = Math.max(1, r.x0); x <= Math.min(W - 2, r.x1); x++) {
        const i = at(x, z);
        if (mask && !mask[i]) continue;
        if (type[i] === FLOOR && sid[i] !== s.id) {
          const other = plan.spaces[sid[i]];
          if (!(other.kind === 'corridor' && s.kind === 'corridor')) continue;   // first space keeps contested cells
        }
        type[i] = FLOOR; sid[i] = s.id; area++;
      }
    }
    s.area = area;
  }
  // (the well of a factory's hall: what its galleries leave of it)
  for (const r of plan.voids || []) for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (type[at(x, z)] !== FLOOR) type[at(x, z)] = VOID;
  // (and the pits in its floor)
  for (const r of plan.pits || []) for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (type[at(x, z)] === FLOOR) { plan.spaces[sid[at(x, z)]].area--; type[at(x, z)] = VOID; sid[at(x, z)] = -1; }
  if (mask) { clipCleanup(); grow(); clipCleanup(); mergeSmall(); }
  if (atrium) {
    const g = paintAtrium();
    grow(s => s === g, i => atrium.base[i]);      // the gallery takes the rest of the floor around the well
    if (!atrium.strips) noStrips(g);
    mergeSmall();                                  // scraps of the room the well was cut from join it
  }
  if (o.sym) symmetrize();
  // odd room sizes: walls move a block where a room is even across (oddrooms.js); a room moved keeps the
  // rectangle of its cells as its outline, where it is one
  let oddLeft = 0, oddMoved = false, oddWalls = null, sizeShort = null, sized = null, grew = null, sizeTwins = null, sizeRemoved = null;
  // district buildings given a size: strips to put in across them, rooms moved, what was asked of each
  const bLines = [], bMoved = new Set(), bSized = [];
  let bBlds = null, bMain = null, bldShort = null, bldTwins = null;
  // room sizes: walls move until each room given a size has it (roomsize.js); with odd room sizes, an even
  // size is made a block larger
  if (o.sizes) {
    const names = uniqueNames(plan.spaces), want = new Map(), byAll = new Set();
    // the size set for all rooms is a least size: a room smaller than it, either way, is brought up to it; a room
    // already as large keeps its size that way (so the rooms round a growing one don't shrink below it)
    let allFor = null;
    if (o.all) {
      const bx = new Map();
      for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) {
        const x = i % W, z = (i / W) | 0, b = bx.get(sid[i]);
        if (!b) bx.set(sid[i], { x0: x, x1: x, z0: z, z1: z }); else { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
      }
      allFor = s => { const b = bx.get(s.id); if (!b || s.tower || s.stairTower) return null; const w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1; return { w: Math.max(w, o.all.w | 0), l: Math.max(l, o.all.l | 0) }; };
    }
    plan.spaces.forEach((s, k) => {
      const own = s.kind !== 'corridor' && o.sizes[names[k]], w = own || (s.kind !== 'corridor' && allFor && allFor(s));
      if (!w) return;
      const fit = v => v > 0 ? (o.odd && !(v % 2) ? v + 1 : v | 0) : 0;
      want.set(s.id, { w: fit(w.w), l: fit(w.l) });
      if (!own) byAll.add(s.id);
    });
    // a district building given a size (inside, wall to wall). Its rooms stand side by side along its front and
    // run its whole depth. Its depth changes as one: the wall at its back (or front) moves onto open ground
    // (lawn or yard, clear of paving and other buildings), and what that can't give comes from strips put in
    // across the whole building (bLines, for stretchRooms). Its length: the largest room with no size of its
    // own that way takes the difference, the others keep theirs. On a mirrored plan a building's mirror
    // images take its size.
    if (o.bsizes && plan.district) {
      const fit = v => v > 0 ? (o.odd && !(v % 2) ? v + 1 : v | 0) : 0;
      const boxOf = () => {
        const box = new Map();
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) {
          const x = i % W, z = (i / W) | 0, b = box.get(sid[i]);
          if (!b) box.set(sid[i], { x0: x, x1: x, z0: z, z1: z }); else { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
        }
        return box;
      };
      let box = boxOf();
      const blds = new Map();
      for (const s of plan.spaces) if (s.bld && s.area > 0 && s.kind !== 'corridor' && !s.tower && box.has(s.id)) {
        if (!blds.has(s.bld)) blds.set(s.bld, []);
        blds.get(s.bld).push(s);
      }
      const mainOf = rooms => rooms.find(s => s.door) || rooms[0];
      // the size of each building: its own, else its mirror image's (the first building's, where two were given one)
      const bw = new Map(), follows = new Map();
      for (const [b, rooms] of blds) if (rooms.length > 1 && o.bsizes[names[mainOf(rooms).id]]) bw.set(b, o.bsizes[names[mainOf(rooms).id]]);
      if (o.sym) {
        const flips = o.sym.length > 1 ? [[1, 0], [0, 1], [1, 1]] : o.sym[0] === 'x' ? [[1, 0]] : [[0, 1]];
        for (const [b, z] of [...bw].sort((p, q) => p[0] - q[0])) {
          const m = box.get(mainOf(blds.get(b)).id), cx = (m.x0 + m.x1) >> 1, cz = (m.z0 + m.z1) >> 1;
          for (const [fx, fz] of flips) {
            const j = at(fx ? W - 1 - cx : cx, fz ? L - 1 - cz : cz), t = type[j] === FLOOR && sid[j] >= 0 ? plan.spaces[sid[j]].bld : 0;
            if (t && t !== b && blds.has(t) && !bw.has(t)) { bw.set(t, z); follows.set(t, b); }
          }
        }
      }
      const paved = i => plan.ground && KEEP_GROUND.has(plan.ground[i]);
      const bbOf = rooms => ({ x0: Math.min(...rooms.map(s => box.get(s.id).x0)), x1: Math.max(...rooms.map(s => box.get(s.id).x1)),
        z0: Math.min(...rooms.map(s => box.get(s.id).z0)), z1: Math.max(...rooms.map(s => box.get(s.id).z1)) });
      for (const [b, z] of bw) {
        const rooms = blds.get(b), bb = bbOf(rooms), ids = new Set(rooms.map(s => s.id));
        for (const [ax, key, a0, a1] of [['x', 'w', 'x0', 'x1'], ['z', 'l', 'z0', 'z1']]) {
          const target = fit(z[key]);
          if (!target) continue;
          const span = rooms.every(s => box.get(s.id)[a0] === bb[a0] && box.get(s.id)[a1] === bb[a1]);
          if (span) {
            // the depth: a line of cells at a time added at the back, else the front (or taken off)
            let d = target - (bb[a1] - bb[a0] + 1);
            const [u0, u1] = ax === 'x' ? [bb.z0, bb.z1] : [bb.x0, bb.x1];
            const cellAt = (v, u) => ax === 'x' ? at(v, u) : at(u, v);
            const front = mainOf(rooms).door?.[0], backFirst = ax === 'x' ? (front === 'W' ? [1, -1] : [-1, 1]) : (front === 'N' ? [1, -1] : [-1, 1]);
            const n = ax === 'x' ? W : L;
            const free = (v, u) => { if (v < 1 || v > n - 2) return false; const i = cellAt(v, u); return type[i] !== FLOOR && !paved(i); };
            const clear = (v, u) => { if (v < 0 || v > n - 1) return true; const i = cellAt(v, u); return !(type[i] === FLOOR && !ids.has(sid[i])); };
            const U = ax === 'x' ? L : W;
            const open = (vv, u) => vv >= 1 && vv <= n - 2 && u >= 1 && u <= U - 2 && type[cellAt(vv, u)] !== FLOOR && !paved(cellAt(vv, u));
            // a line of cells can go on at side (1: the high side, -1: the low): the new cells open ground; the
            // wall beyond them and at their ends too, off paving; and a cell past that wall clear of other buildings
            const canPush = side => {
              const v = (side > 0 ? bb[a1] : bb[a0]) + side;
              for (let u = u0; u <= u1; u++) if (!open(v, u)) return false;
              for (let u = u0 - 1; u <= u1 + 1; u++) if (!open(v + side, u) || !clear(v + 2 * side, u)) return false;
              for (const [u, uu] of [[u0 - 1, u0 - 2], [u1 + 1, u1 + 2]]) if (!open(v, u) || (uu >= 0 && uu < U && !clear(v, uu))) return false;
              return true;
            };
            const push = side => {
              const edge = side > 0 ? bb[a1] : bb[a0], v = edge + side;
              for (let u = u0; u <= u1; u++) { const e = cellAt(edge, u); if (type[e] !== FLOOR) continue; const i = cellAt(v, u); type[i] = FLOOR; sid[i] = sid[e]; plan.spaces[sid[e]].area++; bMoved.add(sid[e]); }
              if (side > 0) bb[a1]++; else bb[a0]--;
            };
            const pull = side => {
              const edge = side > 0 ? bb[a1] : bb[a0];
              for (let u = u0; u <= u1; u++) { const i = cellAt(edge, u); if (type[i] === FLOOR) { plan.spaces[sid[i]].area--; bMoved.add(sid[i]); type[i] = OUT; sid[i] = -1; } }
              if (side > 0) bb[a1]--; else bb[a0]++;
            };
            const depth = () => bb[a1] - bb[a0] + 1;
            // a building on the mirror line changes on both sides alike (an odd block left goes in on the line)
            const ctr = (n - 1) >> 1, onLine = o.sym && o.sym.includes(ax) && bb[a0] <= ctr && bb[a1] >= n - 1 - ctr;
            if (onLine) {
              while (d >= 2 && canPush(1) && canPush(-1)) { push(1); push(-1); d -= 2; }
              while (d <= -2 && depth() - 2 >= 5) { pull(1); pull(-1); d += 2; }
            } else {
              for (const side of backFirst) while (d > 0 && canPush(side)) { push(side); d--; }
              // smaller: the wall at its back comes in, the rooms no less than 5 blocks deep
              while (d < 0 && depth() > 5) { pull(backFirst[0]); d++; }
            }
            // (a mirror image grows with the building it follows: the strips go in on both sides)
            if (d > 0 && !follows.has(b)) bLines.push({ ax, ids: rooms.map(s => s.id), k: d });
            bSized.push({ b, ax, key, target });
            continue;
          }
          const len = s => box.get(s.id)[a1] - box.get(s.id)[a0] + 1, own = s => want.get(s.id)?.[key] > 0;
          const set = (s, v) => want.set(s.id, { w: 0, l: 0, ...want.get(s.id), [key]: v });
          const free = rooms.filter(s => !own(s)).sort((p, q) => len(q) - len(p) || p.id - q.id);
          bSized.push({ b, ax, key, target });
          if (!free.length) continue;
          // the length between the walls, less the rooms with sizes of their own, shared by the rest: the
          // largest takes what it gains; what it loses comes off the largest first, none under 5 blocks (with odd
          // room sizes, the odd lengths they will be given)
          const lens = new Map(free.map(s => [s, fit(len(s))]));
          let delta = target - (rooms.length - 1);
          for (const s of rooms) delta -= own(s) ? want.get(s.id)[key] : lens.get(s);
          if (delta > 0) lens.set(free[0], lens.get(free[0]) + delta);
          for (let guard = 0; delta < 0 && guard < 50; guard++) {
            const s = [...lens.keys()].filter(q => lens.get(q) > 5).sort((p, q) => lens.get(q) - lens.get(p))[0];
            if (!s) break;
            let take = Math.min(-delta, lens.get(s) - 5);
            if (o.odd) take -= take % 2;
            if (take <= 0) break;
            lens.set(s, lens.get(s) - take); delta += take;
          }
          for (const [s, v] of lens) set(s, v);
        }
        box = boxOf();
      }
      bBlds = blds; bMain = mainOf;
      if (follows.size) bldTwins = [...follows].map(([t, b]) => ({ name: names[mainOf(blds.get(t)).id], of: names[mainOf(blds.get(b)).id] }));
    }
    // a mirrored plan: a room's mirror images take its size (the first room's, where two were given one)
    if (o.sym && want.size) {
      const flips = o.sym.length > 1 ? [[1, 0], [0, 1], [1, 1]] : o.sym[0] === 'x' ? [[1, 0]] : [[0, 1]];
      const follow = new Map();
      for (const id of [...want.keys()].sort((a, b) => a - b)) {
        if (follow.has(id)) continue;
        let i = 0; while (i < N && !(type[i] === FLOOR && sid[i] === id)) i++;
        if (i >= N) continue;
        const x = i % W, z = (i / W) | 0;
        for (const [fx, fz] of flips) {
          const j = at(fx ? W - 1 - x : x, fz ? L - 1 - z : z), t = sid[j];
          if (type[j] !== FLOOR || t < 0 || t === id || follow.has(t) || plan.spaces[t].kind === 'corridor') continue;
          follow.set(t, id); want.set(t, { ...want.get(id) });
        }
      }
      if (follow.size) sizeTwins = [...follow].map(([t, id]) => ({ name: names[t], of: names[id] }));
    }
    if (want.size || o.grow || bLines.length || bMoved.size) {
      let r = sizeRooms({ W, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links }, want);
      // where walls can't give a room enough, the footprint grows: the plan is stretched through the room
      // (roomsize.js stretchRooms), then walls move again; a district's sized buildings get their strips first.
      // Only a ground floor grows: upper floors stand on the floor below.
      for (const id of bMoved) r.changed.add(id);
      if ((r.short.length || o.grow || bLines.length) && !mask && !atrium && !o.castle) {
        const changed = r.changed;
        for (let round = 0; round < 3 && (r.short.length || (!round && (o.grow || bLines.length))); round++) {
          const st = stretchRooms({ W, L, type, sid, spaces: plan.spaces, sym: o.sym, ground: plan.ground }, want, MAX_PLOT, round ? [] : [...(o.grow || []), ...bLines]);
          if (!st) break;
          ({ W, L, type, sid } = st); N = W * L;
          plan.W = W; plan.L = L; plan.ground = st.ground;
          grew = { w: (grew?.w || 0) + st.gw, l: (grew?.l || 0) + st.gl };
          for (const s of plan.spaces) if (s.area) changed.add(s.id);
          r = sizeRooms({ W, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links }, want);
          for (const id of r.changed) changed.add(id);
        }
        r.changed = changed;
      }
      // still short and the plot is at its limit the way the room is short (MAX_PLOT blocks: no line more fits, two on
      // a mirrored side): a room in the way (one with no size of its own, next to the short room) may go, its
      // floor joining another neighbour, where that brings the sizes nearer; the player is told (sizeRemoved)
      const full = (n, ax) => n + (o.sym && o.sym.includes(ax) ? 2 : 1) > MAX_PLOT;
      const atMax = sh => (sh.want.w > sh.w && full(W, 'x')) || (sh.want.l > sh.l && full(L, 'z'));
      if (r.short.some(atMax) && !o.castle) {
        const miss = sh => sh.reduce((n, q) => n + (q.want.w ? Math.abs(q.want.w - q.w) : 0) + (q.want.l ? Math.abs(q.want.l - q.l) : 0), 0);
        const changed = r.changed;
        for (let tries = 0; tries < 8 && r.short.some(atMax); tries++) {
          let kept = false;
          for (const sh of r.short.filter(atMax)) {
            for (const x of blockers(sh.id, want)) {
              const snap = [type.slice(), sid.slice(), plan.spaces.map(q => [q.area, q.rects]), plan.links.map(lk => ({ ...lk }))];
              const gone = dropRoom(x, want);
              if (gone) {
                const r2 = sizeRooms({ W, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links }, want);
                if (miss(r2.short) < miss(r.short)) {
                  for (const id of r2.changed) changed.add(id);
                  for (const g of gone) changed.add(g.into);
                  r = r2;
                  (sizeRemoved = sizeRemoved || []).push(...gone.map(g => ({ name: names[g.id], for: names[sh.id] })));
                  kept = true;
                  break;
                }
              }
              type.set(snap[0]); sid.set(snap[1]);
              snap[2].forEach(([a, rc], k) => { plan.spaces[k].area = a; plan.spaces[k].rects = rc; });
              plan.links.length = 0; plan.links.push(...snap[3]);
            }
            if (kept) break;
          }
          if (!kept) break;
        }
        r.changed = changed;
      }
      // the buildings given a size: how they came out (bldShort: those off their size)
      if (bSized.length) {
        const box = new Map();
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) {
          const x = i % W, z = (i / W) | 0, b = box.get(sid[i]);
          if (!b) box.set(sid[i], { x0: x, x1: x, z0: z, z1: z }); else { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
        }
        const out = new Map();
        for (const { b, key, target } of bSized) {
          const rooms = bBlds.get(b).filter(s => box.has(s.id));
          if (!rooms.length) continue;
          const w = Math.max(...rooms.map(s => box.get(s.id).x1)) - Math.min(...rooms.map(s => box.get(s.id).x0)) + 1;
          const l = Math.max(...rooms.map(s => box.get(s.id).z1)) - Math.min(...rooms.map(s => box.get(s.id).z0)) + 1;
          const e = out.get(b) || { name: names[bMain(bBlds.get(b)).id], w, l, want: { w: 0, l: 0 } };
          e.want[key] = target;
          out.set(b, e);
        }
        const off = [...out.values()].filter(e => (e.want.w && e.want.w !== e.w) || (e.want.l && e.want.l !== e.l));
        if (off.length) bldShort = off;
      }
      oddMoved = r.changed.size > 0;
      if (r.walls.length) { oddWalls = new Uint8Array(N); for (const i of r.walls) oddWalls[i] = 1; }
      reoutline(r.changed);
      sized = { want, names, byAll };
    }
  }
  if (o.odd && !o.factory) {
    const r = oddRooms({ W, L, type, sid, spaces: plan.spaces, mask, sym: o.sym, ground: plan.ground, links: plan.links, pin: sized ? new Set(sized.want.keys()) : null });
    oddLeft = r.even.length; oddMoved = oddMoved || r.changed.size > 0;
    if (r.walls.length) { oddWalls = oddWalls || new Uint8Array(N); for (const i of r.walls) oddWalls[i] = 1; }
    reoutline(r.changed);
  }
  // round spaces where corridors meet, on the ground floor (crossings.js)
  let rounds = null, ringAt = null, roundLines = null;
  if (o.rounds && !mask && !atrium) {
    const r = roundCrossings({ W, L, type, sid, spaces: plan.spaces, links: plan.links, sym: o.sym, ground: plan.ground, corridor: o.corridor, odd: o.odd, fixed: sized ? new Set([...sized.want.keys()].filter(id => !sized.byAll.has(id))) : null });
    if (r) {
      if (r.gw || r.gl) grew = { w: (grew?.w || 0) + r.gw, l: (grew?.l || 0) + r.gl };
      ({ W, L, type, sid } = r); N = W * L; plan.W = W; plan.L = L; plan.ground = r.ground;
      rounds = r.crossings; ringAt = r.ring; roundLines = r.lines; oddMoved = true;
    }
  }
  // the rooms left off their size, at the size they got
  if (sized) {
    const box = new Map();
    for (let i = 0; i < N; i++) if (type[i] === FLOOR && sized.want.has(sid[i])) {
      const x = i % W, z = (i / W) | 0, b = box.get(sid[i]);
      if (!b) box.set(sid[i], { x0: x, x1: x, z0: z, z1: z }); else { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
    }
    sizeShort = [];
    for (const [id, w] of sized.want) {
      const b = box.get(id), gw = b ? b.x1 - b.x0 + 1 : 0, gl = b ? b.z1 - b.z0 + 1 : 0;
      if (sized.byAll.has(id)) {
        // a room sized by the size for all rooms is short only where it came out smaller than that size
        const fit = v => v > 0 ? (o.odd && !(v % 2) ? v + 1 : v | 0) : 0, aw = fit(o.all.w | 0), al = fit(o.all.l | 0);
        if ((aw && gw < aw) || (al && gl < al)) sizeShort.push({ name: sized.names[id], w: gw, l: gl, want: { w: aw, l: al }, all: true });
      } else if ((w.w && gw !== w.w) || (w.l && gl !== w.l)) sizeShort.push({ name: sized.names[id], w: gw, l: gl, want: w });
    }
  }
  // the rooms next to room id (across a one-block wall) that could go to make room for it: no size of their
  // own, not a corridor or the core; smallest first
  function blockers(id, want) {
    const near = new Set();
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      const i = at(x, z);
      if (type[i] === FLOOR) continue;
      for (const [a, b] of [[i - 1, i + 1], [i - W, i + W]]) {
        if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
        const t = sid[a] === id ? sid[b] : sid[b] === id ? sid[a] : -1;
        if (t >= 0 && t !== id) near.add(t);
      }
    }
    return [...near].filter(t => { const q = plan.spaces[t]; return q.kind !== 'corridor' && q.kind !== 'hub' && q.area > 0 && !want.has(t); })
      .sort((a, b) => plan.spaces[a].area - plan.spaces[b].area);
  }
  // room x goes: its floor (and the wall between) joins a neighbour with no size, a room before a corridor (where
  // it becomes a bay); its doorways move to that neighbour. On a mirrored plan its mirror images go the same way.
  // Returns [{ id, into }] or null when it has no such neighbour.
  function dropRoom(x, want) {
    const gaps = new Map();
    for (let z = 1; z < L - 1; z++) for (let xx = 1; xx < W - 1; xx++) {
      const i = at(xx, z);
      if (type[i] === FLOOR) continue;
      for (const [a, b] of [[i - 1, i + 1], [i - W, i + W]]) {
        if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
        const t = sid[a] === x ? sid[b] : sid[b] === x ? sid[a] : -1;
        if (t < 0 || t === x || want.has(t)) continue;
        if (!gaps.has(t)) gaps.set(t, new Set());
        gaps.get(t).add(i);
      }
    }
    if (!gaps.size) return null;
    const room = t => plan.spaces[t].kind !== 'corridor';
    const [t] = [...gaps].sort((p, q) => room(q[0]) - room(p[0]) || q[1].size - p[1].size)[0];
    // the pairs to merge: x into t, and on a mirrored plan each mirror image of x into the image of t
    const pairs = [[x, t]];
    if (o.sym) {
      const flips = o.sym.length > 1 ? [[1, 0], [0, 1], [1, 1]] : o.sym[0] === 'x' ? [[1, 0]] : [[0, 1]];
      const cellOf = id => { for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === id) return i; return -1; };
      const cx = cellOf(x), ct = cellOf(t);
      for (const [fx, fz] of flips) {
        const m = i => at(fx ? W - 1 - i % W : i % W, fz ? L - 1 - ((i / W) | 0) : (i / W) | 0);
        const x2 = sid[m(cx)], t2 = sid[m(ct)];
        if (x2 >= 0 && t2 >= 0 && x2 !== x && x2 !== t2 && !want.has(x2) && !want.has(t2) && !pairs.some(p => p[0] === x2)) pairs.push([x2, t2]);
      }
    }
    for (const [a, b] of pairs) {
      for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === a) sid[i] = b;
      // the wall between them goes too
      for (let z = 1; z < L - 1; z++) for (let xx = 1; xx < W - 1; xx++) {
        const i = at(xx, z);
        if (type[i] === FLOOR) continue;
        for (const [p, q] of [[i - 1, i + 1], [i - W, i + W]]) if (type[p] === FLOOR && type[q] === FLOOR && sid[p] === b && sid[q] === b) { type[i] = FLOOR; sid[i] = b; break; }
      }
      plan.spaces[b].area = 0; for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === b) plan.spaces[b].area++;
      plan.spaces[a].area = 0; plan.spaces[a].rects = [];
      // its doorways: to the room it joined now (none to itself, one per pair)
      const seen = new Set(), keep = [];
      for (const lk of plan.links) {
        const l2 = { ...lk, a: lk.a === a ? b : lk.a, b: lk.b === a ? b : lk.b };
        if (l2.a === l2.b) continue;
        const k = Math.min(l2.a, l2.b) + ',' + Math.max(l2.a, l2.b);
        if (seen.has(k)) continue;
        seen.add(k); keep.push(l2);
      }
      plan.links.length = 0; plan.links.push(...keep);
    }
    return pairs.map(([a, b]) => ({ id: a, into: b }));
  }
  // a room moved keeps the rectangle of its cells as its outline, where it is one
  function reoutline(ids) {
    for (const id of ids) {
      const s = plan.spaces[id];
      let x0 = W, z0 = L, x1 = -1, z1 = -1;
      for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === id) { const x = i % W, z = (i / W) | 0; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
      if (x1 >= 0 && (x1 - x0 + 1) * (z1 - z0 + 1) === s.area) s.rects = [{ x0, z0, x1, z1 }];
    }
  }
  // walls: any non-floor cell touching floor (8-neighbourhood)
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = at(x, z);
    if (type[i] === FLOOR || type[i] === VOID) continue;
    let near = false;
    for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR) { near = true; break; }
    }
    // (and what touches the well of a factory's hall, where no gallery runs along it)
    if (near || plan.voids && [-1, 0, 1].some(dz => [-1, 0, 1].some(dx => inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === VOID))) type[i] = WALL;
  }
  if (ringAt) for (const i of ringAt) type[i] = WALL;
  // doors between linked spaces: wall cells with A on one side and B on the opposite side
  const doors = [];
  let dropped = 0;   // the floor clipping cut off for good (generateUpper)
  let tight = 0;      // doorways that clipping left narrower than they should be, under 3 wide (generateUpper)
  for (const lk of plan.links) {
    const cand = { x: [], z: [] };
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      const i = at(x, z);
      if (type[i] !== WALL) continue;
      const l = sid[at(x - 1, z)], r = sid[at(x + 1, z)], u = sid[at(x, z - 1)], d = sid[at(x, z + 1)];
      if ((l === lk.a && r === lk.b) || (l === lk.b && r === lk.a)) cand.x.push([x, z]);
      if ((u === lk.a && d === lk.b) || (u === lk.b && d === lk.a)) cand.z.push([x, z]);
    }
    // longest straight run of candidates
    let best = [];
    for (const ax of ['x', 'z']) {
      const cs = cand[ax];
      const key = ax === 'x' ? c => c[0] : c => c[1];
      const run = ax === 'x' ? c => c[1] : c => c[0];
      const groups = new Map();
      for (const c of cs) { const k = key(c); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(c); }
      for (const g of groups.values()) {
        g.sort((a, b) => run(a) - run(b));
        let cur = [g[0]];
        for (let j = 1; j <= g.length; j++) {
          if (j < g.length && run(g[j]) === run(g[j - 1]) + 1) cur.push(g[j]);
          else { if (cur.length > best.length) best = cur; cur = [g[j]]; }
        }
      }
    }
    if (!best.length && mask) continue;   // clipped apart; reconnect() joins the pieces up again
    if (!best.length) { warnings.push(`No shared wall between ${plan.spaces[lk.a].name} and ${plan.spaces[lk.b].name}`); continue; }
    const w = lk.end ? Math.min(lk.width, best.length) : fitW(Math.min(lk.width, best.length), best.length);
    if (w < Math.min(lk.width, 3)) tight++;
    const st = lk.end && best.length > w + 2 ? lk.end === 'lo' ? 1 : best.length - w - 1 : Math.floor((best.length - w) / 2);
    for (let j = st; j < st + w; j++) { const [x, z] = best[j]; type[at(x, z)] = DOOR; }
    doors.push({ a: lk.a, b: lk.b, cells: best.slice(st, st + w) });
  }
  if (mask) reconnect();
  if (atrium) openGallery();
  if (mask && !plan.district) noStubs();
  if (o.roomShape !== 'rect' || plan.spaces.some(s => s.shape === 'round' || s.shape === 'octagon')) roundRooms();
  if (o.sym && (mask || o.roomShape !== 'rect')) symmetrize(true);   // again: rejoined pieces and round rooms mirror too, walls and doorways with them
  // courtyards: outside cells not reachable from the border
  const seen = new Uint8Array(N);
  const q = [];
  for (let x = 0; x < W; x++) { q.push(at(x, 0), at(x, L - 1)); }
  for (let z = 0; z < L; z++) { q.push(at(0, z), at(W - 1, z)); }
  for (const i of q) seen[i] = type[i] === OUT || plan.noCourts ? 1 : 0;
  const q2 = q.filter(i => seen[i]);
  while (q2.length) {
    const i = q2.pop(), x = i % W, z = (i / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (!inb(nx, nz)) continue;
      const j = at(nx, nz);
      if (!seen[j] && (type[j] === OUT || plan.noCourts && type[j] !== FLOOR)) { seen[j] = 1; q2.push(j); }
    }
  }
  const courts = [];
  for (let i = 0; i < N; i++) if (type[i] === OUT && !seen[i]) type[i] = COURT;
  // tiny courtyards (1-2 cells) become solid wall
  const cseen = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (type[i] !== COURT || cseen[i]) continue;
    const cells = [i]; cseen[i] = 1;
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k], x = c % W, z = (c / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = at(x + dx, z + dz);
        if (inb(x + dx, z + dz) && type[j] === COURT && !cseen[j]) { cseen[j] = 1; cells.push(j); }
      }
    }
    if (cells.length <= 3) cells.forEach(c => type[c] = WALL); else courts.push(cells);
  }
  // exterior entrances
  const entrances = [];
  for (const side of plan.entranceSides || []) {
    const cands = [];
    const scan = side === 'N' || side === 'S' ? W : L;
    for (let t = 1; t < scan - 1; t++) {
      // walk inwards from the edge to the first non-outside cell
      let x, z, dx = 0, dz = 0;
      if (side === 'N') { x = t; z = 0; dz = 1; } else if (side === 'S') { x = t; z = L - 1; dz = -1; }
      else if (side === 'W') { x = 0; z = t; dx = 1; } else { x = W - 1; z = t; dx = -1; }
      while (inb(x, z) && type[at(x, z)] === OUT) { x += dx; z += dz; }
      if (!inb(x, z) || type[at(x, z)] !== WALL) continue;
      const ix = x + dx, iz = z + dz;
      if (!inb(ix, iz) || type[at(ix, iz)] !== FLOOR) continue;
      // the side neighbours must be wall too (a straight wall run)
      const s = plan.spaces[sid[at(ix, iz)]];
      const depth = side === 'N' ? z : side === 'S' ? L - 1 - z : side === 'W' ? x : W - 1 - x;
      cands.push({ t, x, z, s, kind: s.kind, depth });
    }
    if (!cands.length) continue;
    const mid = (scan - 1) / 2;
    const score = c => Math.abs(c.t - mid) + c.depth * 1.5 + (c.kind === 'room' ? 0.25 : 0);
    // each candidate's straight run of wall: the cells next to it at the same depth, into the same space
    const line = c => side === 'N' || side === 'S' ? c.z : c.x, at2 = new Map(cands.map(c => [`${line(c)}|${c.t}`, c]));
    const runOf = c => { let lo = c.t, hi = c.t; const same = t => { const q = at2.get(`${line(c)}|${t}`); return q && q.s === c.s; }; while (same(lo - 1)) lo--; while (same(hi + 1)) hi++; return [lo, hi]; };
    // only where a whole doorway fits (a round room's curve has steps a block or two wide that may sit nearer the
    // middle than its flat side); where none does, the widest run there is
    const need = Math.min(o.corridor, 6), len = c => { const [a, b] = runOf(c); return b - a + 1; };
    const most = Math.max(...cands.map(len)), fits = cands.filter(c => len(c) >= Math.min(need, most));
    const c0 = fits.slice().sort((a, b) => score(a) - score(b))[0];
    let [lo, hi] = runOf(c0);
    // (into a room, a block of the wall is left standing each side for the frame: a round tower's flat side ends in slanted corners. Not where that makes it under 3 wide)
    const run = hi - lo + 1, w = fitW(Math.min(o.corridor, c0.kind !== 'corridor' && run > 4 ? run - 2 : run, 6), run);
    const st = Math.round((lo + hi - w + 1) / 2);
    const cells = [];
    for (let t = Math.max(lo, Math.min(st, hi - w + 1)); cells.length < w && t <= hi; t++) {
      const x = side === 'N' || side === 'S' ? t : c0.x, z = side === 'N' || side === 'S' ? c0.z : t;
      type[at(x, z)] = DOOR; cells.push([x, z]);
    }
    entrances.push({ side, cells, space: c0.s.id });
  }
  // blocks standing on their own: a doorway to the outside in each one still without, on the side
  // nearest the edge of the footprint (centred on that wall)
  // (in a district, only each building's front room, on its front side first)
  if (plan.doorEach) for (const s of plan.spaces) {
    if (!s.area || (s.kind === 'corridor' && !s.door) || (!s.doorAll && entrances.some(e => e.space === s.id))) continue;
    if (plan.frontDoors && !s.door) continue;
    const b = s.rects[0];
    let sides = [['N', b.z0], ['S', L - 1 - b.z1], ['W', b.x0], ['E', W - 1 - b.x1]].sort((p, q) => p[1] - q[1]);
    if (s.door) sides = [...s.door.map(d => [d]), ...sides.filter(([d]) => !s.door.includes(d))];
    // a passage through a building (a castle's gate) has a doorway on each side it names, and only there
    if (s.doorAll) sides = s.door.map(d => [d]);
    const done = new Set();
    let placed = false;
    // (first only where a block of straight wall is left each side for the frame and it is still 3 wide, then anywhere it fits)
    const framed = s.doorAll || s.doorWidth ? [false] : [true, false];
    for (const jamb of framed) for (let shrink = 0; shrink < 4 && !placed; shrink++) for (const [side] of sides) {
      if (done.has(side)) continue;
      const ns = side === 'N' || side === 'S';
      const line = side === 'N' ? b.z0 - 1 : side === 'S' ? b.z1 + 1 : side === 'W' ? b.x0 - 1 : b.x1 + 1;
      const [lo, hi] = ns ? [b.x0, b.x1] : [b.z0, b.z1];
      const w = fitW(Math.min((s.doorWidth || dw(o, o.corridor)) - shrink, hi - lo + 1), hi - lo + 1), t0 = Math.floor((lo + hi - w + 1) / 2);
      if (w < Math.min(jamb ? 3 : 2, s.doorWidth || dw(o, o.corridor))) continue;   // never narrower than the doorway setting asks
      const cells = [];
      for (let t = t0; t < t0 + w; t++) cells.push(ns ? [t, line] : [line, t]);
      const outward = ([x, z]) => ns ? [x, z + (side === 'N' ? -1 : 1)] : [x + (side === 'W' ? -1 : 1), z];
      const ok = cells.every(c => { const [ox, oz] = outward(c); return inb(...c) && type[at(...c)] === WALL && (!inb(ox, oz) || type[at(ox, oz)] === OUT); });
      if (!ok) continue;
      const inward = ([x, z]) => { const [ox, oz] = outward([x, z]); return [2 * x - ox, 2 * z - oz]; };
      if (jamb && ![t0 - 1, t0 + w].every(t => { const c = ns ? [t, line] : [line, t], q = inward(c); return inb(...c) && type[at(...c)] === WALL && inb(...q) && type[at(...q)] === FLOOR; })) continue;
      for (const c of cells) type[at(...c)] = DOOR;
      entrances.push({ side, cells, space: s.id });
      done.add(side);
      if (s.doorAll && done.size < sides.length) continue;
      placed = true;
      break;
    }
  }
  // a factory's dock: large doorways onto the yard behind it
  for (const d of plan.docks || []) { for (const c of d.cells) type[at(...c)] = DOOR; const { dx, dz } = { N: { dx: 0, dz: 1 }, S: { dx: 0, dz: -1 }, W: { dx: 1, dz: 0 }, E: { dx: -1, dz: 0 } }[d.side]; entrances.push({ ...d, dock: true, space: sid[at(d.cells[0][0] + dx, d.cells[0][1] + dz)] }); }
  if (o.sym) symDoors();
  // reachability from the hub (or the first space)
  const live = plan.spaces.filter(s => s.area > 0);
  const start = live.find(s => s.kind === 'hub') || live.slice().sort((a, b) => b.area - a.area)[0];
  const reach = new Set();
  if (start) {
    const vis = new Uint8Array(N);
    // a district's buildings each stand on their own: start from every one with a door (upstairs, from
    // every front room, as the stairs come up inside each building)
    const firsts = [start.id, ...(plan.doorEach ? entrances.map(e => e.space) : []), ...(plan.district && mask ? plan.spaces.filter(s => s.door).map(s => s.id) : [])];
    const st = [];
    for (const id of new Set(firsts)) { const c = sid.findIndex((v, i) => v === id && type[i] === FLOOR); if (c >= 0 && !vis[c]) { vis[c] = 1; st.push(c); } }
    while (st.length) {
      const i = st.pop(), x = i % W, z = (i / W) | 0;
      if (sid[i] >= 0) reach.add(sid[i]);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = at(x + dx, z + dz);
        if (inb(x + dx, z + dz) && !vis[j] && (type[j] === FLOOR || type[j] === DOOR)) { vis[j] = 1; st.push(j); }
      }
    }
  }
  if (o.spokes) courtTunnels({ W, L, type, sid, spaces: plan.spaces, doors, courts, bays: o.spokes !== 'plain' });
  if (plan.district && plan.doorEach && !mask && !o.castle && !plan.necro) freeDoors({ W, L, type, sid, spaces: plan.spaces, entrances, ground: plan.ground }, o.sym, true);
  if (o.streets && !mask && entrances.length > 1) { const t = layTunnels({ W, L, type, sid, spaces: plan.spaces, doors, entrances, ground: plan.ground }, o.corridor, o.sym, !!plan.square); if (!t.made || t.left) warnings.push(t.made ? `${t.left} building${t.left > 1 ? 's have' : ' has'} no room for a tunnel to the front door.` : 'There is no room for tunnels in place of the streets.'); }
  const outside = new Set(plan.doorEach ? entrances.map(e => e.space) : []);
  const unreachable = plan.spaces.filter(s => !s.spoke && !reach.has(s.id) && !outside.has(s.id) && s.area > 0).map(s => s.name);
  // bounding boxes and display data
  for (const s of plan.spaces) {
    let x0 = W, z0 = L, x1 = -1, z1 = -1;
    if (mask || o.sym || oddMoved) {  // clipped, mirrored or moved: the box of the cells that are left
      for (let i = 0; i < N; i++) if (sid[i] === s.id && type[i] === FLOOR) { const x = i % W, z = (i / W) | 0; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    } else for (const r of s.rects) { x0 = Math.min(x0, r.x0); z0 = Math.min(z0, r.z0); x1 = Math.max(x1, r.x1); z1 = Math.max(z1, r.z1); }
    s.box = x1 >= 0 ? { x0, z0, x1, z1 } : null;
  }
  dedupeNames(plan.spaces);
  // outdoor ground stays only on outdoor cells
  let ground = null;
  if (plan.ground) { ground = plan.ground; for (let i = 0; i < N; i++) ground[i] = type[i] !== OUT ? 0 : ground[i] || GROUND.GREEN; }   // lawn wherever nothing else is laid
  // plot: the size the floor was laid out at, before any margin round it (padLay, plans.js detailMargin)
  return { W, L, plot: [W, L], type, sid, ...(rounds?.length ? { rounds } : {}), ...(roundLines?.length ? { roundLines } : {}), spaces: plan.spaces, ...(plan.hallAdd ? { hallAdd: plan.hallAdd } : {}), dropped, doors, entrances, courts, unreachable, warnings, noHalls: !!plan.noHalls, district: !!plan.district, ground, ...(o.odd ? { oddLeft } : {}), ...(mask && tight ? { tight } : {}), ...(sizeShort ? { sizeShort } : {}), ...(grew ? { grew } : {}), ...(sizeTwins ? { sizeTwins } : {}), ...(sizeRemoved ? { sizeRemoved } : {}), ...(bldShort ? { bldShort } : {}), ...(bldTwins ? { bldTwins } : {}),
    ...(plan.moat ? { moat: plan.moat, bridge: plan.bridge || null } : {}), ...(plan.castleFell ? { castleFell: plan.castleFell } : {}), ...(plan.necro ? { necro: plan.necro } : {}), ...(plan.factory ? { factory: plan.factory } : {}) };


  // Circular rooms: a room whose floor is a whole rectangle at least 7 wide becomes the largest circle
  // that fits it, or a stadium (straight sides, round ends) when it is longer than wide. Each doorway
  // keeps a straight passage through to the round part. The cut-off corners become outside, or
  // courtyards where they are enclosed. s.round holds the centre line and radius, for domes.
  function roundRooms() {
    const doorsOf = id => doors.filter(dr => dr.a === id || dr.b === id);
    for (const s of plan.spaces) {
      if (s.kind === 'corridor' || !s.area || s.shape === 'rect') continue;
      // a space that sets its own shape (castle towers) keeps it, whatever the room shape setting
      const own = s.shape === 'round' || s.shape === 'octagon';
      if (!own && o.roomShape === 'rect') continue;
      if (!own && o.roomShape === 'hub' && s.kind !== 'hub') continue;
      if (!own && (o.roomShape === 'mixed' || o.roomShape === 'octmixed') && !roundPick(o.seed, plan.spaces[s.twinOf ?? s.id])) continue;   // a mirrored twin takes its original's shape
      let x0 = W, z0 = L, x1 = -1, z1 = -1;
      for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === s.id) { const x = i % W, z = (i / W) | 0; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
      const w = x1 - x0 + 1, l = z1 - z0 + 1;
      if (x1 < 0 || w * l !== s.area || Math.min(w, l) < 7) continue;
      const r = Math.min(w, l) / 2;
      // centre line, in block coordinates (a block's centre is at +0.5)
      const ln = w >= l ? { ax: x0 + r, az: z0 + r, bx: x1 + 1 - r, bz: z0 + r } : { ax: x0 + r, az: z0 + r, bx: x0 + r, bz: z1 + 1 - r };
      const keep = new Uint8Array(N);
      // an octagon (castle towers): the square with its corners cut off at 45°, each cut about 0.29 of
      // the side, so the eight sides come out near equal
      // Eight-sided rooms (phase 5) are cut the same way: every room, or about half of them in a mix
      const oct = s.shape === 'octagon' || (!own && (o.roomShape === 'octagon' || o.roomShape === 'octmixed')), c = Math.round(Math.min(w, l) * 0.29);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++)
        if (oct ? Math.min(x - x0, x1 - x) + Math.min(z - z0, z1 - z) >= c : segDist(x + 0.5, z + 0.5, ln) <= r + 0.2) keep[at(x, z)] = 1;
      // passages from each doorway in to the round part
      for (const dr of doorsOf(s.id)) for (const [x, z] of dr.cells) {
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          let nx = x + dx, nz = z + dz;
          if (!inb(nx, nz) || type[at(nx, nz)] !== FLOOR || sid[at(nx, nz)] !== s.id) continue;
          while (inb(nx, nz) && sid[at(nx, nz)] === s.id && !keep[at(nx, nz)]) { keep[at(nx, nz)] = 1; nx += dx; nz += dz; }
        }
      }
      let area = 0;
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const i = at(x, z);
        if (keep[i]) { area++; continue; }
        type[i] = OUT; sid[i] = -1;
      }
      s.area = area;
      if (!oct) s.round = { ...ln, r };
      else s.octCut = c;                                   // how far each corner is cut, for machine pads
    }
    // walls again: around what is left, and none where nothing is left beside them
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const i = at(x, z);
      if (type[i] === FLOOR || type[i] === VOID || type[i] === DOOR) continue;
      let near = false;
      for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) if (inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR) { near = true; break; }
      type[i] = near || oddWalls?.[i] ? WALL : OUT;   // (odd room sizes: its thicker walls stay)
    }
  }

  // after clipping: rooms (not corridors) grow into the floor the mask leaves free, one ring of cells at a
  // time, as long as the cell touches no other space (so a wall still stands between two spaces)
  function grow(may = s => plan.spaces[s].kind !== 'corridor', free = i => mask[i]) {
    for (let pass = 0; pass < 80; pass++) {
      const cand = [];
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
        const i = at(x, z);
        if (type[i] !== OUT || !free(i)) continue;
        const s = soleNeighbour(x, z);
        if (s >= 0 && may(s)) cand.push(i);
      }
      let n = 0;
      for (const i of cand) {
        const s = soleNeighbour(i % W, (i / W) | 0);      // check again: cells grown this pass count
        if (s < 0 || !may(s)) continue;
        type[i] = FLOOR; sid[i] = s; plan.spaces[s].area++; n++;
      }
      if (!n) return;
    }
  }
  function soleNeighbour(x, z) {
    let s = -1;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const j = at(x + dx, z + dz);
      if (type[j] !== FLOOR) continue;
      if (s >= 0 && sid[j] !== s) return -2;
      s = sid[j];
    }
    return s;
  }
  // rooms still too small to use join the neighbouring room they share most wall with: the wall
  // between them is opened up, so the two become one larger room
  function mergeSmall() {
    for (let guard = 0; guard < 40; guard++) {
      const box = new Map();
      for (let i = 0; i < N; i++) if (type[i] === FLOOR) {
        const x = i % W, z = (i / W) | 0, b = box.get(sid[i]);
        if (!b) box.set(sid[i], { x0: x, z0: z, x1: x, z1: z }); else { b.x0 = Math.min(b.x0, x); b.z0 = Math.min(b.z0, z); b.x1 = Math.max(b.x1, x); b.z1 = Math.max(b.z1, z); }
      }
      const small = plan.spaces.filter(s => s.area > 0 && s.kind !== 'corridor' && !usable({ W, L, type, sid }, { ...s, box: box.get(s.id) }))
        .sort((a, b) => a.area - b.area);
      let done = false;
      for (const s of small) {
        // gap cells with s on one side and another room on the other
        const gaps = new Map();
        for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
          const i = at(x, z);
          if (type[i] === FLOOR) continue;
          for (const [a, b] of [[at(x - 1, z), at(x + 1, z)], [at(x, z - 1), at(x, z + 1)]]) {
            if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
            const t = sid[a] === s.id ? sid[b] : sid[b] === s.id ? sid[a] : -1;
            if (t < 0 || t === s.id) continue;
            if (!gaps.has(t)) gaps.set(t, new Set());
            gaps.get(t).add(i);
          }
        }
        if (!gaps.size) continue;
        // a neighbouring room if there is one, else the corridor (the room becomes a bay off it)
        const room = t => plan.spaces[t].kind !== 'corridor';
        const [t, cells] = [...gaps].sort((p, q) => room(q[0]) - room(p[0]) || q[1].size - p[1].size)[0];
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] === s.id) sid[i] = t;
        for (const i of cells) { type[i] = FLOOR; sid[i] = t; }
        plan.spaces[t].area += s.area + cells.size; s.area = 0;
        done = true;
        break;
      }
      if (!done) return;
    }
  }
  // the atrium: its well is open (VOID) and a gallery of floor runs around it; the gallery joins the
  // rest of the floor through reconnect()
  function paintAtrium() {
    const { dist, ring, base } = atrium;
    const g = { id: plan.spaces.length, kind: 'corridor', name: 'Atrium gallery', rects: [], area: 0 };
    plan.spaces.push(g);
    for (let i = 0; i < N; i++) {
      if (atrium.void[i]) { type[i] = VOID; sid[i] = -1; continue; }
      if (dist[i] >= 1 && dist[i] <= ring && base[i]) { type[i] = FLOOR; sid[i] = g.id; g.area++; }
    }
    return g.id;
  }

  // the gallery is only what is wider than a corridor: not the strips left over between a corridor and a courtyard
  function noStrips(g) {
    const open = (x, z) => inb(x, z) && (type[at(x, z)] === VOID || type[at(x, z)] === FLOOR && sid[at(x, z)] === g), keep = new Uint8Array(N), S = Math.max(4, Math.min(7, (o.corridor | 0) + 1));
    for (let z = 0; z <= L - S; z++) for (let x = 0; x <= W - S; x++) {
      let ok = true; for (let q = 0; q < S * S && ok; q++) ok = open(x + q % S, z + Math.floor(q / S));
      if (ok) for (let q = 0; q < S * S; q++) keep[at(x + q % S, z + Math.floor(q / S))] = 1;
    }
    // (whole strips only: a few blocks at a corner stay, so its edge runs as it did)
    const thin = i => type[i] === FLOOR && sid[i] === g && !keep[i] && atrium.dist[i] > atrium.ring + 2, seen = new Uint8Array(N);
    for (let i0 = 0; i0 < N; i0++) {
      if (seen[i0] || !thin(i0)) continue;
      const cells = [i0]; seen[i0] = 1;
      for (let q = 0; q < cells.length; q++) for (const d of [1, -1, W, -W]) { const a = cells[q] + d; if (a >= 0 && a < N && !seen[a] && thin(a)) { seen[a] = 1; cells.push(a); } }
      if (cells.length >= 6) for (const i of cells) { type[i] = OUT; sid[i] = -1; plan.spaces[g].area--; }
    }
  }
  // the few blocks of wall, or of nothing between two walls, from a cell to the gallery in one direction
  function through(x, z, dx, dz, g) {
    const cells = [];
    for (let t = 1; t <= 6; t++) {
      if (!inb(x + t * dx, z + t * dz)) return null;
      const c = at(x + t * dx, z + t * dz);
      if (type[c] === FLOOR && sid[c] === g) return cells.length > 1 ? { key: `${dx},${dz},${dx ? x : z}`, cells } : null;
      if (type[c] !== WALL && type[c] !== OUT) return null;
      cells.push(c);
    }
    return null;
  }
  // and every corridor that ends at its wall opens onto it
  function openGallery() {
    const g = plan.spaces.find(s => s.name === 'Atrium gallery')?.id, seen = new Uint8Array(N); if (g == null) return;
    for (let i0 = 0; i0 < N; i0++) {
      if (seen[i0] || type[i0] !== FLOOR || sid[i0] === g || plan.spaces[sid[i0]].kind !== 'corridor') continue;
      // one piece of corridor, and the straight runs of wall between it and the gallery
      const st = [i0], runs = new Map(), plugs = []; let joined = false; seen[i0] = 1;
      while (st.length) {
        const j = st.pop(), x = j % W, z = (j / W) | 0;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!inb(x + 2 * dx, z + 2 * dz)) continue;
          const a = at(x + dx, z + dz), b = at(x + 2 * dx, z + 2 * dz), into = type[b] === FLOOR && sid[b] === g;
          if (type[a] === FLOOR) { if (sid[a] === g) joined = true; else if (!seen[a] && plan.spaces[sid[a]].kind === 'corridor') { seen[a] = 1; st.push(a); } }
          else if (type[a] === DOOR && into) joined = true;
          else if (type[a] === WALL && (type[b] === WALL || type[b] === OUT)) { const f = through(x, z, dx, dz, g); if (f) plugs.push(f); }
          else if (type[a] === WALL && into) { const key = dx ? `x|${x + dx}` : `z|${z + dz}`; if (!runs.has(key)) runs.set(key, []); runs.get(key).push(dx ? z : x); }
        }
      }
      if (joined) continue;
      // (one that stops a few blocks short of the gallery is carried on to it)
      const s0 = sid[i0], same = plugs.filter(p => p.key === plugs[0].key).sort((p, q) => p.cells[0] - q.cells[0]);
      if (!runs.size && same.length >= Math.min(o.corridor, 3)) {
        for (const { cells } of same) for (const c of cells.slice(0, -1)) { type[c] = FLOOR; sid[c] = s0; plan.spaces[s0].area++; }
        const ends = same.map(p => p.cells.at(-1)), w = fitW(Math.min(o.door, ends.length), ends.length), t0 = Math.floor((ends.length - w) / 2);
        for (const c of ends.slice(t0, t0 + w)) type[c] = DOOR;
        for (const { cells } of same) for (const c of cells) for (let ez = -1; ez <= 1; ez++) for (let ex = -1; ex <= 1; ex++) { const a = at(c % W + ex, ((c / W) | 0) + ez); if (type[a] === OUT) type[a] = WALL; }
        continue;
      }
      let best = null;
      for (const [key, ts] of runs) { ts.sort((p, q) => p - q); for (let s = 0, j = 1; j <= ts.length; j++) { if (j < ts.length && ts[j] === ts[j - 1] + 1) continue; if (!best || j - s > best.len) best = { key, from: ts[s], len: j - s }; s = j; } }
      if (!best || best.len < Math.min(o.door, o.corridor, 3)) continue;
      const [ax, line] = best.key.split('|'), w = fitW(Math.min(o.door, best.len), best.len), t0 = best.from + Math.floor((best.len - w) / 2);
      for (let t = t0; t < t0 + w; t++) type[ax === 'x' ? at(+line, t) : at(t, +line)] = DOOR;
    }
  }

  // take a piece of floor away: its doorway is wall again, and the walls that stood only for it go
  function cut(cells, doors) {
    for (const j of cells) { plan.spaces[sid[j]].area--; type[j] = OUT; sid[j] = -1; }
    for (const j of doors) type[j] = WALL;
    for (const j of cells) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const x = j % W + dx, z = ((j / W) | 0) + dz, a = at(x, z); if (type[a] !== WALL) continue;
      let used = false;
      for (let ez = -1; ez <= 1 && !used; ez++) for (let ex = -1; ex <= 1; ex++) if (inb(x + ex, z + ez)) { const t = type[at(x + ex, z + ez)]; if (t !== OUT && t !== WALL) used = true; }
      if (!used) { type[a] = OUT; sid[a] = -1; }
    }
  }

  // a piece of corridor left with one doorway leads nowhere: it joins the room that doorway is to
  function noStubs() {
    const seen = new Uint8Array(N), D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i0 = 0; i0 < N; i0++) {
      if (seen[i0] || type[i0] !== FLOOR || plan.spaces[sid[i0]].kind !== 'corridor' || plan.spaces[sid[i0]].bridge) continue;
      const cells = [i0], doors = new Set(); let gallery = false; seen[i0] = 1;
      for (let q = 0; q < cells.length; q++) {
        const j = cells[q], x = j % W, z = (j / W) | 0;
        if (plan.spaces[sid[j]].name === 'Atrium gallery') gallery = true;
        for (const [dx, dz] of D4) { const a = at(x + dx, z + dz); if (type[a] === DOOR) doors.add(a); else if (type[a] === FLOOR && !seen[a] && plan.spaces[sid[a]].kind === 'corridor') { seen[a] = 1; cells.push(a); } }
      }
      if (gallery || !doors.size) continue;
      // (all in one row: one doorway)
      const [d0] = doors, run = new Set([d0]), todo = [d0]; while (todo.length) { const j = todo.pop(); for (const [dx, dz] of D4) { const a = at(j % W + dx, ((j / W) | 0) + dz); if (doors.has(a) && !run.has(a)) { run.add(a); todo.push(a); } } }
      if (run.size < doors.size) continue;
      const mine = new Set(cells), to = D4.map(([dx, dz]) => at(d0 % W + dx, ((d0 / W) | 0) + dz)).find(a => type[a] === FLOOR && !mine.has(a)); if (to == null) continue;
      // (one off another corridor has nothing to join: it goes)
      if (plan.spaces[sid[to]].kind === 'corridor') { cut(cells, run); continue; }
      const s = sid[to], open = new Set(run);
      for (const j of cells) for (const [dx, dz] of D4) { const x = j % W, z = (j / W) | 0; if (!inb(x + 2 * dx, z + 2 * dz)) continue; const a = at(x + dx, z + dz), b = at(x + 2 * dx, z + 2 * dz); if (type[a] === WALL && type[b] === FLOOR && sid[b] === s && !mine.has(b)) open.add(a); }
      for (const j of cells) { plan.spaces[sid[j]].area--; sid[j] = s; }
      for (const j of open) { type[j] = FLOOR; sid[j] = s; }
      plan.spaces[s].area += cells.length + open.size;
    }
  }

  // after clipping, corridors may be cut: join the largest connected part to each other part through
  // the longest straight stretch of wall they share, until one part is left; drop parts that touch none
  function reconnect() {
    for (let guard = 0; guard < 60; guard++) {
      const comp = new Int32Array(N).fill(-1), size = [];
      for (let i = 0; i < N; i++) {
        if (comp[i] >= 0 || (type[i] !== FLOOR && type[i] !== DOOR)) continue;
        const c = size.length, st = [i]; comp[i] = c; let n = 0;
        while (st.length) {
          const j = st.pop(); n++;
          const x = j % W, z = (j / W) | 0;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const k = at(x + dx, z + dz);
            if (inb(x + dx, z + dz) && comp[k] < 0 && (type[k] === FLOOR || type[k] === DOOR)) { comp[k] = c; st.push(k); }
          }
        }
        size.push(n);
      }
      if (size.length <= 1) return;
      // the main part: the largest; in a district every building stands on its own, so each piece holding a
      // building's front room is a main part, and only scraps cut off from all of them are joined or dropped
      const big = size.indexOf(Math.max(...size)), mains = new Set([big]);
      if (plan.district) for (let i = 0; i < N; i++) if (comp[i] >= 0 && sid[i] >= 0 && plan.spaces[sid[i]].door) mains.add(comp[i]);
      const isMain = c => mains.has(c);
      // wall cells between the main part and another part, grouped into straight runs
      const runs = new Map();
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
        const i = at(x, z);
        if (type[i] !== WALL) continue;
        for (const [ax, a, b] of [['x', at(x - 1, z), at(x + 1, z)], ['z', at(x, z - 1), at(x, z + 1)]]) {
          if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
          const ca = comp[a], cb = comp[b];
          if (ca === cb || (!isMain(ca) && !isMain(cb)) || (isMain(ca) && isMain(cb))) continue;
          const other = isMain(ca) ? cb : ca;
          const key = `${ax}|${ax === 'x' ? x : z}|${other}`;
          if (!runs.has(key)) runs.set(key, []);
          runs.get(key).push(ax === 'x' ? z : x);
        }
      }
      let best = null;
      for (const [key, ts] of runs) {
        ts.sort((p, q) => p - q);
        let st = 0;
        for (let j = 1; j <= ts.length; j++) {
          if (j < ts.length && ts[j] === ts[j - 1] + 1) continue;
          if (!best || j - st > best.len) best = { key, from: ts[st], len: j - st };
          st = j;
        }
      }
      if (!best) {      // nothing touches a main part: drop the rest
        for (let i = 0; i < N; i++) if (comp[i] >= 0 && !isMain(comp[i])) { dropped++; type[i] = type[i] === DOOR ? WALL : OUT; if (sid[i] >= 0) plan.spaces[sid[i]].area = 0; sid[i] = -1; }
        return;
      }
      const [ax, line] = best.key.split('|');
      if (best.len < Math.min(o.door, o.corridor, 3)) tight++;
      const w = fitW(Math.min(o.door, best.len), best.len), t0 = best.from + Math.floor((best.len - w) / 2);
      for (let t = t0; t < t0 + w; t++) type[ax === 'x' ? at(+line, t) : at(t, +line)] = DOOR;
    }
  }

  // Symmetric plans: every doorway gets its mirror images too (an entrance placed beside the middle of a side,
  // or one of two equal wall runs, picked one side of a centre line). An outside door stays an entrance.
  function symDoors() {
    const mx = ([x, z]) => [W - 1 - x, z], mz = ([x, z]) => [x, L - 1 - z];
    const key = cells => cells.map(c => c.join(',')).sort().join(' ');
    const flipSide = { x: { E: 'W', W: 'E' }, z: { N: 'S', S: 'N' } };
    for (const [ax, m] of [['x', mx], ['z', mz]].filter(([ax]) => o.sym.includes(ax))) {
      const seen = new Set(entrances.map(e => key(e.cells)));
      for (const e of entrances.slice()) {
        const cells = e.cells.map(m);
        if (seen.has(key(cells)) || !cells.every(c => inb(...c) && (type[at(...c)] === WALL || type[at(...c)] === DOOR))) continue;
        cells.forEach(c => type[at(...c)] = DOOR);
        const side = flipSide[ax][e.side] || e.side, [ix, iz] = cells[0], d = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[side];
        entrances.push({ side, cells, space: sid[at(ix + d[0], iz + d[1])] >= 0 ? sid[at(ix + d[0], iz + d[1])] : e.space });
        seen.add(key(cells));
      }
      for (const dr of doors.slice()) {
        const cells = dr.cells.map(m);
        if (!cells.every(c => inb(...c) && (type[at(...c)] === WALL || type[at(...c)] === DOOR))) continue;
        if (cells.every(c => type[at(...c)] === DOOR)) continue;
        const [x, z] = cells[0], horiz = sid[at(x - 1, z)] >= 0 && sid[at(x + 1, z)] >= 0;
        const a = horiz ? sid[at(x - 1, z)] : sid[at(x, z - 1)], b = horiz ? sid[at(x + 1, z)] : sid[at(x, z + 1)];
        if (a < 0 || b < 0 || a === b) continue;
        cells.forEach(c => type[at(...c)] = DOOR);
        doors.push({ a, b, cells });
      }
      // any other doorway (one that rejoins a clipped room, say): the walls and floors already mirror, so
      // its mirror image is a wall that can take a doorway too
      for (let i = 0; i < N; i++) if (type[i] === DOOR) { const j = at(...m([i % W, (i / W) | 0])); if (type[j] === WALL) type[j] = DOOR; }
    }
  }

  // Symmetric plans: the floor's north-west quarter is mirrored onto the other three, east-west then
  // north-south. A space that crosses a centre line stays one space and is mirrored onto itself; one on
  // one side gets a mirrored twin (a new space, linked as the original is). A space that reaches the line
  // without crossing it joins up with its twin there, into one space across the line.
  // again: the second pass, once walls are drawn. Buildings are only flipped or left out on the first: by
  // the second the plan already mirrors, and a building left out then would leave its walls standing empty
  // (a room wholly on the far side is just its near room's twin by then)
  function symmetrize(again = false) {
    for (const ax of o.sym) {
      const n = ax === 'x' ? W : L, half = n >> 1;           // cells 0..half-1 are copied onto n-1..n-half
      const mir = i => { const x = i % W, z = (i / W) | 0; return ax === 'x' ? at(W - 1 - x, z) : at(x, L - 1 - z); };
      const pos = i => ax === 'x' ? i % W : (i / W) | 0;
      // a district copies from the half with more building in it: when that is the far half, the plan is
      // flipped first (the street grid need not be centred, so the near half can be nearly empty)
      if (plan.district && !again) {
        let nearN = 0, farN = 0;
        for (let i = 0; i < N; i++) if (type[i] === FLOOR) { if (pos(i) < half) nearN++; else if (pos(i) >= n - half) farN++; }
        if (farN > nearN) {
          for (let i = 0; i < N; i++) {
            const j = mir(i);
            if (j <= i) continue;
            [type[i], type[j]] = [type[j], type[i]]; [sid[i], sid[j]] = [sid[j], sid[i]];
            if (plan.ground) [plan.ground[i], plan.ground[j]] = [plan.ground[j], plan.ground[i]];
          }
          const flipD = ax === 'x' ? { E: 'W', W: 'E' } : { N: 'S', S: 'N' };
          for (const sp of plan.spaces) {
            sp.rects = sp.rects.map(r => ax === 'x' ? { ...r, x0: W - 1 - r.x1, x1: W - 1 - r.x0 } : { ...r, z0: L - 1 - r.z1, z1: L - 1 - r.z0 });
            if (sp.door) sp.door = sp.door.map(d => flipD[d] || d);
          }
        }
      }
      // a district building across the line with it (or any of its rooms) lying mostly on the far side would
      // shrink when the near side is mirrored over it (too small for its rooms or stairs), or lose a room lying
      // wholly on the far side: it is left out, and its plot becomes lawn (so with the two below)
      if (plan.district && !again) {
        const near = new Map(), far = new Map(), reach = new Map();
        for (let i = 0; i < N; i++) if (type[i] === FLOOR && plan.spaces[sid[i]].bld != null) {
          const b = plan.spaces[sid[i]].bld, p = pos(i), m = p < half ? near : p >= n - half ? far : null;
          if (m) for (const k of ['b' + b, 's' + sid[i]]) m.set(k, (m.get(k) || 0) + 1);
          if (p < half) reach.set(b, Math.max(reach.get(b) ?? -1, p));
        }
        const drop = new Set();
        // a building wholly on the near side that stops just short of the line would stand back to back with
        // its twin (walls touching, or under two blocks apart), walling the street off: it is left out too.
        // One that reaches the line joins its twin into one building instead.
        for (const [b, p] of reach) if (!far.has('b' + b) && 2 * p < n - 2 && 2 * p > n - 6) drop.add(b);
        for (const k of far.keys()) {
          const b = k[0] === 'b' ? +k.slice(1) : plan.spaces[+k.slice(1)].bld;
          if (near.has(k) && near.get(k) < far.get(k)) drop.add(b);
          // a room wholly on the far side of a building across the line would be lost (with its door, maybe)
          else if (k[0] === 's' && !near.has(k) && near.has('b' + b)) drop.add(b);
        }
        // (unless that leaves fewer than two buildings: then they stay, mirrored as they are)
        const left = new Set([...near.keys(), ...far.keys()].filter(k => k[0] === 'b' && !drop.has(+k.slice(1))));
        if (drop.size && left.size >= 2) for (let i = 0; i < N; i++) if (type[i] === FLOOR && drop.has(plan.spaces[sid[i]].bld)) { type[i] = OUT; sid[i] = -1; if (plan.ground) plan.ground[i] = 0; }
      }
      // which spaces cross the line now
      const lo = new Set(), hi = new Set();
      for (let i = 0; i < N; i++) if (type[i] === FLOOR) {
        const p = pos(i);
        if (p < half) lo.add(sid[i]); else if (p >= n - half) hi.add(sid[i]); else { lo.add(sid[i]); hi.add(sid[i]); }   // the centre line of an odd width
      }
      const twin = (plan.twins = plan.twins || { x: new Map(), z: new Map() })[ax];   // kept for a second pass
      const across = new Set([...lo].filter(id => hi.has(id) && plan.spaces[id].bld != null).map(id => plan.spaces[id].bld));
      const twinOf = id => {
        if (lo.has(id) && hi.has(id)) return id;               // crosses the line: its own mirror image
        if (!twin.has(id) || twin.get(id) === id) {
          const a = plan.spaces[id], flip = r => ax === 'x' ? { ...r, x0: W - 1 - r.x1, x1: W - 1 - r.x0 } : { ...r, z0: L - 1 - r.z1, z1: L - 1 - r.z0 };
          const b = { ...a, id: plan.spaces.length, rects: a.rects.map(flip), area: 0, twinOf: a.twinOf ?? a.id };
          delete b.box; delete b.round;
          // a district building's twin is a building of its own (its own stairs and door), shared by the
          // twins of all the original's rooms; a building that straddles the line stays one building
          // (numbered from the original's, so every floor numbers its twins alike and the stairs line up)
          if (a.bld != null && !across.has(a.bld)) b.bld = a.bld + (ax === 'x' ? 1000 : 2000);
          if (a.door) b.door = a.door.map(d => ax === 'x' ? ({ E: 'W', W: 'E' })[d] || d : ({ N: 'S', S: 'N' })[d] || d);
          plan.spaces.push(b); twin.set(id, b.id);
        }
        return twin.get(id);
      };
      for (let i = 0; i < N; i++) {
        if (pos(i) >= half) continue;
        const j = mir(i);
        if (type[i] === FLOOR) { type[j] = FLOOR; sid[j] = twinOf(sid[i]); } else { type[j] = type[i]; sid[j] = -1; }
        if (plan.ground) plan.ground[j] = plan.ground[i];   // a district's roads, walks and yards mirror with its buildings
      }
      // even width: the cells either side of the line touch, so a space that reaches the line meets its own
      // twin there: the two become one space across the line (no wall to cut the floor in two)
      if (n % 2 === 0) {
        const merge = new Map();
        for (let i = 0; i < N; i++) {
          if (pos(i) !== half - 1) continue;
          const j = mir(i);
          if (type[i] === FLOOR && type[j] === FLOOR && sid[i] !== sid[j]) merge.set(sid[j], sid[i]);
        }
        if (merge.size) {
          for (let i = 0; i < N; i++) if (type[i] === FLOOR && merge.has(sid[i])) sid[i] = merge.get(sid[i]);
          for (const [tw, orig] of merge) if (twin.get(orig) === tw) twin.delete(orig);
          // a district building joined to its twin across the line is one building: its other rooms' twins
          // belong to it too
          const joined = new Set([...merge.values()].map(o => plan.spaces[o].bld).filter(b => b != null));
          for (const [orig, tw] of twin) if (joined.has(plan.spaces[orig].bld)) plan.spaces[tw].bld = plan.spaces[orig].bld;
        }
      }
      // links follow their spaces across
      const add = [];
      for (const lk of plan.links) if (twin.has(lk.a) || twin.has(lk.b)) add.push({ ...lk, a: twin.has(lk.a) ? twin.get(lk.a) : lk.a, b: twin.has(lk.b) ? twin.get(lk.b) : lk.b });
      plan.links.push(...add.filter(l => l.a !== l.b));
    }
    for (const sp of plan.spaces) sp.area = 0;
    for (let i = 0; i < N; i++) if (type[i] === FLOOR) plan.spaces[sid[i]].area++;
    plan.links = plan.links.filter(lk => plan.spaces[lk.a].area > 0 && plan.spaces[lk.b].area > 0);
  }

  // after clipping: keep only parts of each space at least 3 wide (cells inside some 3×3 square of the
  // space; 2 for corridors set to 2 wide, where that keeps the floor together), then only its largest connected piece; spaces left under 9 cells are dropped
  // (run again after growing, to drop slivers the growth left; holes left inside become courtyards)
  function clipCleanup(gone = OUT) {
    const keep = new Uint8Array(N);
    for (let z = 0; z < L - 2; z++) for (let x = 0; x < W - 2; x++) {
      const s0 = sid[at(x, z)];
      if (s0 < 0 || type[at(x, z)] !== FLOOR) continue;
      const S = o.thinHalls && o.corridor < 3 && plan.spaces[s0].kind === 'corridor' ? 2 : 3;
      let full = true;
      for (let dz = 0; dz < S && full; dz++) for (let dx = 0; dx < S; dx++) { const j = at(x + dx, z + dz); if (type[j] !== FLOOR || sid[j] !== s0) { full = false; break; } }
      if (full) for (let dz = 0; dz < S; dz++) for (let dx = 0; dx < S; dx++) keep[at(x + dx, z + dz)] = 1;
    }
    for (let i = 0; i < N; i++) if (type[i] === FLOOR && !keep[i]) { type[i] = gone; sid[i] = -1; }
    const seen = new Uint8Array(N);
    const pieces = new Map();
    for (let i = 0; i < N; i++) {
      if (type[i] !== FLOOR || seen[i]) continue;
      const s0 = sid[i], cells = [i]; seen[i] = 1;
      for (let k = 0; k < cells.length; k++) {
        const c = cells[k], x = c % W, z = (c / W) | 0;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const j = at(x + dx, z + dz);
          if (inb(x + dx, z + dz) && !seen[j] && type[j] === FLOOR && sid[j] === s0) { seen[j] = 1; cells.push(j); }
        }
      }
      if (o.allPieces && pieces.has(s0) && plan.spaces[s0].kind === 'corridor') { if (cells.length > 5) pieces.get(s0).push(...cells); else for (const c of cells) { type[c] = gone; sid[c] = -1; } }
      else if (!pieces.has(s0) || pieces.get(s0).length < cells.length) {
        if (pieces.has(s0)) for (const c of pieces.get(s0)) { type[c] = gone; sid[c] = -1; }
        pieces.set(s0, cells);
      } else for (const c of cells) { type[c] = gone; sid[c] = -1; }
    }
    for (const s of plan.spaces) {
      const cells = pieces.get(s.id) || [];
      if (cells.length < 9) { for (const c of cells) { type[c] = gone; sid[c] = -1; } s.area = 0; }
      else s.area = cells.length;
    }
  }
}

// Mix of shapes: about half the rooms are round, picked from the seed and the room's position (so a
// room keeps its shape on upper floors that repeat the plan). The core is always round.
function roundPick(seed, s) {
  if (s.kind === 'hub') return true;
  const r = s.rects[0] || { x0: 0, z0: 0 };
  let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(r.x0 + 1, 0xc2b2ae35) ^ Math.imul(r.z0 + 7, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h ^= h >>> 12;
  return (h >>> 0) % 2 === 0;
}

// distance from (x, z) to the segment a–b of a round room's centre line
export function segDist(x, z, ln) {
  const vx = ln.bx - ln.ax, vz = ln.bz - ln.az, len = vx * vx + vz * vz;
  const t = len ? Math.max(0, Math.min(1, ((x - ln.ax) * vx + (z - ln.az) * vz) / len)) : 0;
  return Math.hypot(x - ln.ax - t * vx, z - ln.az - t * vz);
}

function dedupeNames(spaces) {
  uniqueNames(spaces).forEach((n, k) => { spaces[k].name = n; });
}
// the spaces' names as the plan ends up with them: a room's name shared with others gets a number
function uniqueNames(spaces) {
  const count = {};
  for (const s of spaces) if (s.kind !== 'corridor') count[s.name] = (count[s.name] || 0) + 1;
  const idx = {};
  return spaces.map(s => {
    if (s.kind === 'corridor' || count[s.name] < 2) return s.name;
    idx[s.name] = (idx[s.name] || 0) + 1;
    return `${s.name} ${idx[s.name]}`;
  });
}
