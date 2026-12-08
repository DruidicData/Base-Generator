// Floor-plan generator: turns size, room count and style into rooms, corridors, doors and courtyards.
// Coordinates: x across (west→east), z down (north→south). Rects are inclusive interior floor areas.

export const OUT = 0, FLOOR = 1, WALL = 2, DOOR = 3, COURT = 4;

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
  link(a, b, width) { if (a && b) this.links.push({ a: a.id, b: b.id, width }); }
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

function genCross(W, L, n, o, rand) {
  const p = new Plan(W, L);
  const cw = o.corridor;
  const cs = clamp(Math.round(Math.min(W, L) * 0.16), 5, Math.min(W, L) - 8);
  const cxi = Math.floor((W - cs) / 2), czi = Math.floor((L - cs) / 2);
  const core = R(cxi, czi, cxi + cs - 1, czi + cs - 1);
  const k = clamp(Math.round(Math.min(W, L) / 22), 2, 6);         // link corridor length
  const kc = clamp(Math.round(Math.min(W, L) / 44), 1, 3);         // corner connector length
  const hub = p.add('hub', 'Core', [core]);
  const cwx = Math.min(cw, cs), lx0 = cxi + Math.floor((cs - cwx) / 2), lz0 = czi + Math.floor((cs - cwx) / 2);

  const armDefs = {
    N: { r: R(core.x0, 1, core.x1, core.z0 - 3 - k), link: R(lx0, core.z0 - 1 - k, lx0 + cwx - 1, core.z0 - 2), axis: 'z' },
    S: { r: R(core.x0, core.z1 + 3 + k, core.x1, L - 2), link: R(lx0, core.z1 + 2, lx0 + cwx - 1, core.z1 + 1 + k), axis: 'z' },
    W: { r: R(1, core.z0, core.x0 - 3 - k, core.z1), link: R(core.x0 - 1 - k, lz0, core.x0 - 2, lz0 + cwx - 1), axis: 'x' },
    E: { r: R(core.x1 + 3 + k, core.z0, W - 2, core.z1), link: R(core.x1 + 2, lz0, core.x1 + 1 + k, lz0 + cwx - 1), axis: 'x' },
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
      if (i === 0) { p.link(hub, link, cwx); p.link(link, s, cwx); } else p.link(prev, s, cwx);
      prev = s;
    }
    arms[d] = { r: a.r, pieces };
  }
  const cornerName = { NW: 'North-West Lab', NE: 'North-East Lab', SW: 'South-West Lab', SE: 'South-East Lab' };
  for (const c of cornerOrder) {
    const ns = c[0], ew = c[1];
    const A = arms[ns], B = arms[ew];
    if (!A || !B) continue;
    // x-limit from the N/S arm, z-limit from the E/W arm
    let x0, x1, z0, z1;
    if (ew === 'W') { x1 = A.r.x0 - 3 - kc; x0 = x1 - clamp(Math.round(x1 * 0.42), 5, x1 - 2) + 1; }
    else { x0 = A.r.x1 + 3 + kc; const span = W - 2 - x0; x1 = x0 + clamp(Math.round((W - 1 - x0) * 0.42), 5, span) - 1; }
    if (ns === 'N') { z1 = B.r.z0 - 3 - kc; z0 = z1 - clamp(Math.round(z1 * 0.42), 5, z1 - 2) + 1; }
    else { z0 = B.r.z1 + 3 + kc; const span = L - 2 - z0; z1 = z0 + clamp(Math.round((L - 1 - z0) * 0.42), 5, span) - 1; }
    const r = R(x0, z0, x1, z1);
    if (!valid(r) || rw(r) < 4 || rl(r) < 4) continue;
    const room = p.add('room', cornerName[c], [r]);
    // connector to the N/S arm (runs along x)
    const ov = (a0, a1, b0, b1) => [Math.max(a0, b0), Math.min(a1, b1)];
    const [oz0, oz1] = ov(r.z0, r.z1, A.r.z0, A.r.z1);
    if (oz1 - oz0 + 1 >= 2) {
      const w = Math.min(cw, oz1 - oz0 + 1), zc = Math.floor((oz0 + oz1 - w + 1) / 2);
      const cx0 = ew === 'W' ? r.x1 + 2 : A.r.x1 + 2, cx1 = ew === 'W' ? A.r.x0 - 2 : r.x0 - 2;
      const con = p.add('corridor', `${cornerName[c]} link`, [R(cx0, zc, cx1, zc + w - 1)]);
      const seg = A.pieces.find(s => s.rects[0].z0 <= zc && s.rects[0].z1 >= zc + w - 1) || A.pieces[0];
      p.link(room, con, w); p.link(con, seg, w);
    }
    const [ox0, ox1] = ov(r.x0, r.x1, B.r.x0, B.r.x1);
    if (ox1 - ox0 + 1 >= 2) {
      const w = Math.min(cw, ox1 - ox0 + 1), xc = Math.floor((ox0 + ox1 - w + 1) / 2);
      const cz0 = ns === 'N' ? r.z1 + 2 : B.r.z1 + 2, cz1 = ns === 'N' ? B.r.z0 - 2 : r.z0 - 2;
      const con = p.add('corridor', `${cornerName[c]} link`, [R(xc, cz0, xc + w - 1, cz1)]);
      const seg = B.pieces.find(s => s.rects[0].x0 <= xc && s.rects[0].x1 >= xc + w - 1) || B.pieces[0];
      p.link(room, con, w); p.link(con, seg, w);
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
    for (const r of sp) { const s = p.add('corridor', 'Spoke', [r]); p.link(hub, s, cw); p.link(s, ringS, cw); }
    if (!sp.length) p.link(hub, ringS, cw);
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
    if (hallS) p.link(s, hallS, cw);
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

export const STYLES = {
  cross: { label: 'Cross (hub with four arms and corner labs)', gen: genCross },
  ring: { label: 'Ring (core, ring corridor, rooms around the edge)', gen: genRing },
  spine: { label: 'Spine (central corridor with rooms both sides)', gen: genSpine },
  grid: { label: 'Campus grid (blocks of rooms between streets)', gen: genGrid },
};

// ---------------------------------------------------------------- rasterize

// mask (optional): cells the floor may use. Upper floors pass the inside of the floor below, so they
// never overhang it; rooms are clipped to the mask and slivers left by clipping are dropped.
export function generate(cfg, mask = null) {
  const W = clamp(cfg.width | 0, 24, 256), L = clamp(cfg.length | 0, 24, 256);
  const o = { corridor: clamp(cfg.corridor | 0, 2, 9), door: clamp(cfg.door | 0, 1, 9), entrances: cfg.entrances || ['N', 'S', 'E', 'W'], center: cfg.center || 'hub' };
  const rand = rng(cfg.seed || 1);
  const style = STYLES[cfg.style] || STYLES.cross;
  const plan = style.gen(W, L, clamp(cfg.rooms | 0, 1, 40), o, rand);
  return rasterize(plan, o, mask);
}

// cells an upper floor may use above `below`: building cells whose whole 3×3 neighbourhood is building,
// so the upper floor's walls also stand on the floor below
export function insideOf(below) {
  const { W, L, type } = below;
  const b = i => type[i] === FLOOR || type[i] === WALL || type[i] === DOOR;
  const m = new Uint8Array(W * L);
  for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
    let ok = true;
    for (let dz = -1; dz <= 1 && ok; dz++) for (let dx = -1; dx <= 1; dx++) if (!b(x + dx + (z + dz) * W)) { ok = false; break; }
    m[x + z * W] = ok ? 1 : 0;
  }
  return m;
}

// An upper floor with its own plan, inside the floor below. Clipping can cut a plan apart, so try a few
// variations of the seed and keep the first whose rooms all connect (else the one with fewest cut off).
export function generateUpper(cfg, below, tries = 12) {
  const mask = insideOf(below);
  let best = null;
  for (let t = 0; t < tries; t++) {
    const seed = (cfg.seed | 0) + t * 7919;
    const g = generate({ ...cfg, seed }, mask);
    const rooms = g.spaces.filter(s => s.area > 0 && s.kind !== 'corridor').length;
    g.seedUsed = seed;
    const score = g.unreachable.length * 1000 - rooms;
    if (!best || score < best.score) best = { g, score };
    if (!g.unreachable.length && rooms > 0) break;
  }
  return best.g;
}

function rasterize(plan, o, mask = null) {
  const { W, L } = plan;
  const N = W * L;
  const type = new Uint8Array(N), sid = new Int16Array(N).fill(-1);
  const at = (x, z) => x + z * W;
  const inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  const warnings = [];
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
  if (mask) clipCleanup();
  // walls: any non-floor cell touching floor (8-neighbourhood)
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = at(x, z);
    if (type[i] === FLOOR) continue;
    let near = false;
    for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (inb(x + dx, z + dz) && type[at(x + dx, z + dz)] === FLOOR) { near = true; break; }
    }
    if (near) type[i] = WALL;
  }
  // doors between linked spaces: wall cells with A on one side and B on the opposite side
  const doors = [];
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
    const w = Math.min(lk.width, best.length);
    const st = Math.floor((best.length - w) / 2);
    for (let j = st; j < st + w; j++) { const [x, z] = best[j]; type[at(x, z)] = DOOR; }
    doors.push({ a: lk.a, b: lk.b, cells: best.slice(st, st + w) });
  }
  if (mask) reconnect();
  // courtyards: outside cells not reachable from the border
  const seen = new Uint8Array(N);
  const q = [];
  for (let x = 0; x < W; x++) { q.push(at(x, 0), at(x, L - 1)); }
  for (let z = 0; z < L; z++) { q.push(at(0, z), at(W - 1, z)); }
  for (const i of q) seen[i] = type[i] === OUT ? 1 : 0;
  const q2 = q.filter(i => seen[i]);
  while (q2.length) {
    const i = q2.pop(), x = i % W, z = (i / W) | 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz;
      if (!inb(nx, nz)) continue;
      const j = at(nx, nz);
      if (!seen[j] && type[j] === OUT) { seen[j] = 1; q2.push(j); }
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
    const pref = cands.slice().sort((a, b) => score(a) - score(b));
    const c0 = pref[0];
    // grow a run around c0 with the same depth and space
    const run = cands.filter(c => c.s === c0.s && (side === 'N' || side === 'S' ? c.z === c0.z : c.x === c0.x)).map(c => c.t).sort((a, b) => a - b);
    let lo = c0.t, hi = c0.t;
    while (run.includes(lo - 1)) lo--;
    while (run.includes(hi + 1)) hi++;
    const w = Math.min(o.corridor, hi - lo + 1, 6);
    const st = Math.round((lo + hi - w + 1) / 2);
    const cells = [];
    for (let t = Math.max(lo, Math.min(st, hi - w + 1)); cells.length < w && t <= hi; t++) {
      const x = side === 'N' || side === 'S' ? t : c0.x, z = side === 'N' || side === 'S' ? c0.z : t;
      type[at(x, z)] = DOOR; cells.push([x, z]);
    }
    entrances.push({ side, cells, space: c0.s.id });
  }
  // reachability from the hub (or the first space)
  const live = plan.spaces.filter(s => s.area > 0);
  const start = live.find(s => s.kind === 'hub') || live.slice().sort((a, b) => b.area - a.area)[0];
  const reach = new Set();
  if (start) {
    const vis = new Uint8Array(N);
    const st = [sid.indexOf(start.id)];
    vis[st[0]] = 1;
    while (st.length) {
      const i = st.pop(), x = i % W, z = (i / W) | 0;
      if (sid[i] >= 0) reach.add(sid[i]);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = at(x + dx, z + dz);
        if (inb(x + dx, z + dz) && !vis[j] && (type[j] === FLOOR || type[j] === DOOR)) { vis[j] = 1; st.push(j); }
      }
    }
  }
  const unreachable = plan.spaces.filter(s => !reach.has(s.id) && s.area > 0).map(s => s.name);
  // bounding boxes and display data
  for (const s of plan.spaces) {
    let x0 = W, z0 = L, x1 = -1, z1 = -1;
    if (mask) {           // clipped: the box of the cells that are left
      for (let i = 0; i < N; i++) if (sid[i] === s.id && type[i] === FLOOR) { const x = i % W, z = (i / W) | 0; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    } else for (const r of s.rects) { x0 = Math.min(x0, r.x0); z0 = Math.min(z0, r.z0); x1 = Math.max(x1, r.x1); z1 = Math.max(z1, r.z1); }
    s.box = x1 >= 0 ? { x0, z0, x1, z1 } : null;
  }
  dedupeNames(plan.spaces);
  return { W, L, type, sid, spaces: plan.spaces, doors, entrances, courts, unreachable, warnings };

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
      const main = size.indexOf(Math.max(...size));
      // wall cells between the main part and another part, grouped into straight runs
      const runs = new Map();
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
        const i = at(x, z);
        if (type[i] !== WALL) continue;
        for (const [ax, a, b] of [['x', at(x - 1, z), at(x + 1, z)], ['z', at(x, z - 1), at(x, z + 1)]]) {
          if (type[a] !== FLOOR || type[b] !== FLOOR) continue;
          const ca = comp[a], cb = comp[b];
          if (ca === cb || (ca !== main && cb !== main)) continue;
          const other = ca === main ? cb : ca;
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
      if (!best) {      // nothing touches the main part: drop the rest
        for (let i = 0; i < N; i++) if (comp[i] >= 0 && comp[i] !== main) { type[i] = type[i] === DOOR ? WALL : OUT; if (sid[i] >= 0) plan.spaces[sid[i]].area = 0; sid[i] = -1; }
        return;
      }
      const [ax, line] = best.key.split('|');
      const w = Math.min(o.door, best.len), t0 = best.from + Math.floor((best.len - w) / 2);
      for (let t = t0; t < t0 + w; t++) type[ax === 'x' ? at(+line, t) : at(t, +line)] = DOOR;
    }
  }

  // after clipping: keep only parts of each space at least 3 wide (cells inside some 3×3 square of the
  // space), then only its largest connected piece; spaces left under 9 cells are dropped
  function clipCleanup() {
    const keep = new Uint8Array(N);
    for (let z = 0; z < L - 2; z++) for (let x = 0; x < W - 2; x++) {
      const s0 = sid[at(x, z)];
      if (s0 < 0 || type[at(x, z)] !== FLOOR) continue;
      let full = true;
      for (let dz = 0; dz < 3 && full; dz++) for (let dx = 0; dx < 3; dx++) { const j = at(x + dx, z + dz); if (type[j] !== FLOOR || sid[j] !== s0) { full = false; break; } }
      if (full) for (let dz = 0; dz < 3; dz++) for (let dx = 0; dx < 3; dx++) keep[at(x + dx, z + dz)] = 1;
    }
    for (let i = 0; i < N; i++) if (type[i] === FLOOR && !keep[i]) { type[i] = OUT; sid[i] = -1; }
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
      if (!pieces.has(s0) || pieces.get(s0).length < cells.length) {
        if (pieces.has(s0)) for (const c of pieces.get(s0)) { type[c] = OUT; sid[c] = -1; }
        pieces.set(s0, cells);
      } else for (const c of cells) { type[c] = OUT; sid[c] = -1; }
    }
    for (const s of plan.spaces) {
      const cells = pieces.get(s.id) || [];
      if (cells.length < 9) { for (const c of cells) { type[c] = OUT; sid[c] = -1; } s.area = 0; }
      else s.area = cells.length;
    }
  }
}

function dedupeNames(spaces) {
  const count = {};
  for (const s of spaces) if (s.kind !== 'corridor') count[s.name] = (count[s.name] || 0) + 1;
  const idx = {};
  for (const s of spaces) {
    if (s.kind === 'corridor' || count[s.name] < 2) continue;
    idx[s.name] = (idx[s.name] || 0) + 1;
    s.name = `${s.name} ${idx[s.name]}`;
  }
}
