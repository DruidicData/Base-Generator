// Odd room sizes (off unless set): every room's floor is an odd number of blocks across, each way, so it has
// a middle row and column (for a machine's controller, a doorway, a floor design's centre).
//
// It runs on each floor's plan as layout.js draws it (rasterize), once the rooms are laid out and before
// the walls and doorways are drawn. It moves walls a block at a time:
// - the wall between two rooms (or a room and a passage) moves one block: one side grows a block, the
//   other loses one. Every edge that faces the same wall moves with it, so walls stay straight;
// - a passage keeps its width: where it runs across the move, both its sides move together, and the rooms
//   beyond it move on;
// - a room's outside wall moves out a block, or in a block where out is blocked: the plot's edge, a road,
//   another building, or on an upper floor the walls of the floor below (there the wall stays where it was,
//   a block thicker);
// - a mirrored plan stays mirrored: an edge and its mirror image move together, the other way.
// Which walls move is worked out per axis as a set of parity equations, one per room ((the move of its
// far edge) - (the move of its near edge) must be odd exactly when the room is even), solved by
// two-colouring the graph of edges. A move that would break something (cells into another space, a wall on
// a road, a room left too small) is not made: that wall stays put, and the rest is worked out again.
// The footprint is made odd beforehand (layout.js), so a room centred on a mirror line comes out odd too.
// Returns the ids of the rooms still even (none, unless something blocks every way to fix them).
import { FLOOR, WALL, VOID, GROUND, usable } from './layout.js';

// open ground a wall may not be pushed onto
// (made on first use: layout.js, which defines GROUND, imports this module)
let KEEP_CLEAR = null;
// the widest a passage can be set (corridor width 2 to 9)
const PASSAGE = 9;

// g: { W, L, type, sid, spaces, mask (cells the floor may use, or null), sym (mirror axes, or null),
// ground (a district's ground, or null), links (the plan's doorways { a, b }, or null), pin (ids of rooms given
// a size, whose walls stay where they are, or null) }. Changes type, sid
// and the spaces' areas in place. Returns
// { changed: Set of space ids that moved, even: ids of rooms still even, walls: cells it set as wall }.
export function oddRooms(g) {
  KEEP_CLEAR = KEEP_CLEAR || new Set([GROUND.ROAD, GROUND.LINE, GROUND.WALK, GROUND.PATH, GROUND.PLAZA, GROUND.MOAT]);
  const changed = new Set();
  const { W, L, type } = g;
  const floor0 = Uint8Array.from(type, t => t === FLOOR ? 1 : 0), wall0 = Uint8Array.from(type, t => t === WALL ? 1 : 0);
  for (let round = 0; round < 3; round++) {
    let any = false;
    for (const ax of ['x', 'z']) {
      const fixed = new Set();
      for (let it = 0; it < 12; it++) {
        const r = pass(g, ax, fixed, changed);
        any = any || r.moved;
        if (r.done) break;
      }
    }
    if (!any || !evenRooms(g).length) break;
  }
  // what is left even (a wall that cannot move either way): the room gives up its edge row where that faces
  // no passage or room it has a doorway to, and the wall there is a block thicker. On a mirrored plan its
  // mirror images give up the matching rows.
  for (const id of evenRooms(g)) for (const ax of ['x', 'z']) for (const ids of trimAll(g, id, ax)) changed.add(ids);
  // on an upper floor, a room's outside wall that moved in stays where it was, a block thicker, over the wall
  // below (leaving no ledge of roof open to the sky)
  if (g.mask) {
    const near = (i, f) => { const x = i % W, z = (i / W) | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Z = z + dz; if (X >= 0 && Z >= 0 && X < W && Z < L && f(X + Z * W)) return true; } return false; };
    for (let i = 0; i < W * L; i++) {
      if (type[i] !== FLOOR && type[i] !== VOID && (floor0[i] || near(i, j => floor0[j]))) { type[i] = WALL; g.sid[i] = -1; }
    }
  }
  for (const s of g.spaces) s.area = 0;
  for (let i = 0; i < g.W * g.L; i++) if (g.type[i] === FLOOR) g.spaces[g.sid[i]].area++;
  // the walls set here (thicker walls), which stay when layout.js draws the walls again
  const walls = [];
  for (let i = 0; i < W * L; i++) if (type[i] === WALL && !wall0[i]) walls.push(i);
  return { changed, even: evenRooms(g), walls };
}

// trimAll: trims room id and its mirror images along ax (on the high side, or failing that the low side),
// all or none. Returns the ids trimmed.
// trim: takes a block off an even side of room id along ax, at its high (side 1) or low (side -1) edge, if
// the room stays one piece and usable and each of its doorways still has as many places to go (up to 3).
// The cells it takes, and the wall cells beyond them, are set as walls (layout.js keeps them). Returns
// whether it did.
function trimAll(g, id, ax) {
  const { W, L, type, sid, spaces } = g;
  const first = sid.findIndex((s, i) => s === id && type[i] === FLOOR);
  if (first < 0) return [];
  // the room's mirror images: [id, whether the image is flipped along ax]
  const x = first % W, z = (first / W) | 0, imgs = new Map([[id, false]]);
  const sym = g.sym || [];
  for (const mx of sym.includes('x') ? [0, 1] : [0]) for (const mz of sym.includes('z') ? [0, 1] : [0]) {
    const i = (mx ? W - 1 - x : x) + (mz ? L - 1 - z : z) * W;
    if (type[i] !== FLOOR) return [];
    const flip = !!(ax === 'x' ? mx : mz);
    if (imgs.has(sid[i]) && imgs.get(sid[i]) !== flip) return [];   // its own image across ax: it is centred
    imgs.set(sid[i], flip);
  }
  const keep = [type.slice(), sid.slice(), spaces.map(s => s.area)];
  for (const out of [1, -1]) {
    if ([...imgs].every(([r, flip]) => trim(g, r, ax, flip ? -out : out))) return [...imgs.keys()];
    type.set(keep[0]); sid.set(keep[1]); spaces.forEach((s, k) => { s.area = keep[2][k]; });
  }
  return [];
}

function trim(g, id, ax, side) {
  const { W, L, type, sid, spaces } = g;
  const cells = [];
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < W * L; i++) if (type[i] === FLOOR && sid[i] === id) {
    const u = ax === 'x' ? i % W : (i / W) | 0;
    cells.push(i); lo = Math.min(lo, u); hi = Math.max(hi, u);
  }
  if (!cells.length || (hi - lo) % 2 === 0) return false;
  const step = ax === 'x' ? 1 : W;
  const uOf = i => ax === 'x' ? i % W : (i / W) | 0;
  const inb = (i, k) => { const x = i % W + (ax === 'x' ? k : 0), z = ((i / W) | 0) + (ax === 'z' ? k : 0); return x >= 0 && z >= 0 && x < W && z < L; };
  for (const [edge, out] of [[hi, 1], [lo, -1]].filter(([, o]) => o === side)) {
    const row = cells.filter(i => uOf(i) === edge);
    const linked = new Set((g.links || []).flatMap(l => l.a === id ? [l.b] : l.b === id ? [l.a] : []));
    const before = doorRoom(g, id, linked);
    const rest = new Set(cells.filter(i => uOf(i) !== edge));
    // still one piece
    const seen = new Set([rest.values().next().value]), todo = [...seen];
    while (todo.length) {
      const i = todo.pop(), x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (rest.has(j) && !seen.has(j)) { seen.add(j); todo.push(j); }
    }
    if (seen.size !== rest.size) continue;
    for (const i of row) type[i] = 0;
    let x0 = W, z0 = L, x1 = -1, z1 = -1;
    for (const i of rest) { const x = i % W, z = (i / W) | 0; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
    // still usable, and still room for each doorway: as many places for it (up to 3) as there were
    for (const i of row) sid[i] = -1;
    const after = doorRoom(g, id, linked);
    if (!usable({ W, L, type, sid }, { id, area: rest.size, box: { x0, z0, x1, z1 } }) ||
        [...linked].some(t => after.get(t) < Math.min(3, before.get(t)))) {
      for (const i of row) { type[i] = FLOOR; sid[i] = id; }
      continue;
    }
    // the taken cells and the old wall line beyond them become wall
    for (const i of row) {
      sid[i] = -1;
      const x = i % W, z = (i / W) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Z = z + dz, j = X + Z * W;
        if (X >= 0 && Z >= 0 && X < W && Z < L && type[j] !== FLOOR && type[j] !== VOID) type[j] = WALL;
      }
    }
    spaces[id].area = rest.size;
    return true;
  }
  return false;
}

// For each space in ids: how many places a doorway between it and room id could go (a cell between the two,
// with one on either side of it, along x or z), the most in one straight line.
function doorRoom({ W, L, type, sid }, id, ids) {
  const out = new Map([...ids].map(t => [t, 0]));
  if (!ids.size) return out;
  const fl = (x, z) => x >= 0 && z >= 0 && x < W && z < L && type[x + z * W] === FLOOR ? sid[x + z * W] : -1;
  const runs = new Map();
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (type[x + z * W] === FLOOR) continue;
    for (const [dx, dz] of [[1, 0], [0, 1]]) {
      const a = fl(x - dx, z - dz), b = fl(x + dx, z + dz);
      const t = a === id ? b : b === id ? a : -1;
      if (!ids.has(t)) continue;
      // a line of places runs across the step: key by the space, the direction and the line
      const key = `${t},${dx},${dx ? x : z}`;
      runs.set(key, (runs.get(key) || 0) + 1);
      out.set(t, Math.max(out.get(t), runs.get(key)));
    }
  }
  return out;
}

// the rooms (not passages) whose floor is even across either way
export function evenRooms({ W, L, type, sid, spaces }) {
  const box = new Map();
  for (let i = 0; i < W * L; i++) {
    if (type[i] !== FLOOR || spaces[sid[i]].kind === 'corridor') continue;
    const x = i % W, z = (i / W) | 0, b = box.get(sid[i]);
    if (!b) box.set(sid[i], { x0: x, z0: z, x1: x, z1: z });
    else { b.x0 = Math.min(b.x0, x); b.z0 = Math.min(b.z0, z); b.x1 = Math.max(b.x1, x); b.z1 = Math.max(b.z1, z); }
  }
  return [...box].filter(([, b]) => (b.x1 - b.x0) % 2 || (b.z1 - b.z0) % 2).map(([id]) => id);
}

// The walls of a plan along an axis, as edges that move together: u runs along the axis (x for 'x'), v
// across. A segment is a straight run of a space's edge cells on one side: side 0 the low side (its cells have
// no cell of the space at u - 1), side 1 the high side. Moving a segment by d shifts that edge d blocks along u.
// Segments are joined into groups that must move as one (a wall between two spaces, a passage's two sides, a
// room's far edges, mirror images): δ(i) = sg[i] × δ(group). Groups that may not move are in held.
// Shared with room sizes (roomsize.js). Returns { segs, find, sg, held, ext, members, tryMove(list, d) },
// tryMove moving a group's segments a block (d = ±1 for the group) if nothing breaks, adding the spaces it
// changed to changed.
export function wallModel(g, ax, fixed, changed) {
  KEEP_CLEAR = KEEP_CLEAR || new Set([GROUND.ROAD, GROUND.LINE, GROUND.WALK, GROUND.PATH, GROUND.PLAZA, GROUND.MOAT]);
  const { W, L, type, sid, spaces, mask, sym, ground } = g;
  const U = ax === 'x' ? W : L, V = ax === 'x' ? L : W;
  const I = (u, v) => ax === 'x' ? u + v * W : v + u * W;
  const inb = (u, v) => u >= 0 && v >= 0 && u < U && v < V;
  const fl = (u, v) => inb(u, v) && type[I(u, v)] === FLOOR ? sid[I(u, v)] : -1;
  const room = s => spaces[s].kind !== 'corridor';
  // the segments, and which one each edge cell belongs to
  const segs = [], segAt = [new Int32Array(U * V).fill(-1), new Int32Array(U * V).fill(-1)];
  for (const side of [0, 1]) {
    const d = side ? 1 : -1;
    for (let u = 0; u < U; u++) for (let v = 0; v < V; v++) {
      const s = fl(u, v);
      if (s < 0 || fl(u + d, v) === s) continue;
      const prev = v > 0 ? segAt[side][u + (v - 1) * U] : -1;
      if (prev >= 0 && segs[prev].s === s) { segs[prev].v1 = v; segAt[side][u + v * U] = prev; continue; }
      segAt[side][u + v * U] = segs.length;
      segs.push({ s, side, u, v0: v, v1: v });
    }
  }
  const seg = (side, u, v) => inb(u, v) ? segAt[side][u + v * U] : -1;
  // segments joined to move together: δ(i) = sg[i] × δ(root); a root that would have to equal its own
  // negative (or that may not move) is held at 0
  const par = segs.map((_, i) => i), sg = segs.map(() => 1), hold = [];
  const find = i => { if (par[i] === i) return i; const p = par[i], r = find(p); sg[i] *= sg[p]; par[i] = r; return r; };
  const unite = (a, b, k) => {
    const ra = find(a), rb = find(b), sa = sg[a], sb = sg[b];
    if (ra === rb) { if (sa !== k * sb) hold.push(a); return; }
    par[ra] = rb; sg[ra] = sa * k * sb;
  };
  for (let i = 0; i < segs.length; i++) {
    const sgm = segs[i], d = sgm.side ? 1 : -1;
    for (let v = sgm.v0; v <= sgm.v1; v++) {
      const u1 = sgm.u + d;
      if (!inb(u1, v)) { hold.push(i); continue; }
      const t1 = type[I(u1, v)];
      if (t1 === FLOOR || t1 === VOID) { hold.push(i); continue; }   // touching another space, or an atrium's well
      const other = fl(sgm.u + 2 * d, v);
      if (other >= 0) unite(i, seg(1 - sgm.side, sgm.u + 2 * d, v), 1);   // the wall between them moves as one
    }
    if (fixed.size) for (let v = sgm.v0; v <= sgm.v1; v++) if (fixed.has(`${sgm.side}|${sgm.u}|${v}`)) { hold.push(i); break; }
    if (g.pin && g.pin.has(sgm.s)) hold.push(i);   // a room given a size keeps its walls (roomsize.js)
  }
  // a passage keeps its width: where it runs across u (no wider along u than the widest passage setting, and
  // than it runs across), both its edges move together
  for (let i = 0; i < segs.length; i++) {
    const sgm = segs[i];
    if (sgm.side !== 1 || room(sgm.s)) continue;
    for (let v = sgm.v0; v <= sgm.v1; v++) {
      let uL = sgm.u; while (fl(uL - 1, v) === sgm.s) uL--;
      let a = v, b = v; while (fl(sgm.u, a - 1) === sgm.s) a--; while (fl(sgm.u, b + 1) === sgm.s) b++;
      if (sgm.u - uL + 1 <= Math.min(PASSAGE, b - a + 1)) { const p = seg(0, uL, v); if (p >= 0) unite(i, p, 1); }
    }
  }
  // a room's far edges (those at its furthest u) move as one, and its near edges
  const ext = new Map();
  for (let i = 0; i < segs.length; i++) {
    const sgm = segs[i];
    if (!room(sgm.s)) continue;
    let e = ext.get(sgm.s);
    if (!e) ext.set(sgm.s, e = { lo: [], hi: [], umin: Infinity, umax: -Infinity });
    if (sgm.side === 0) { if (sgm.u < e.umin) { e.umin = sgm.u; e.lo = [i]; } else if (sgm.u === e.umin) e.lo.push(i); }
    else if (sgm.u > e.umax) { e.umax = sgm.u; e.hi = [i]; } else if (sgm.u === e.umax) e.hi.push(i);
  }
  for (const e of ext.values()) { for (const i of e.lo.slice(1)) unite(i, e.lo[0], 1); for (const i of e.hi.slice(1)) unite(i, e.hi[0], 1); }
  // mirrored plans: an edge and its mirror image move together (the other way, across the mirror line)
  const oth = ax === 'x' ? 'z' : 'x';
  if (sym) for (let i = 0; i < segs.length; i++) {
    const sgm = segs[i];
    if (sym.includes(ax)) { const m = seg(1 - sgm.side, U - 1 - sgm.u, sgm.v0); if (m >= 0) unite(i, m, -1); else hold.push(i); }
    if (sym.includes(oth)) { const m = seg(sgm.side, sgm.u, V - 1 - sgm.v0); if (m >= 0) unite(i, m, 1); else hold.push(i); }
  }
  const held = new Set(hold.map(find));
  // a move may not take a doorway away (two linked spaces that share a wall now still do after it) nor cut
  // a corridor in two (one part moved whole away from the rest of its run)
  const N = W * L, linked = touching(), keep = new Set((g.links || []).map(lk => key(lk.a, lk.b)).filter(k => linked.has(k))), parts = pieces();
  // a box round each space's floor, grown (never shrunk) as moves add floor: the checks after a move look only
  // there, not over the whole plot
  const bb = new Map();
  const grow = (s, i) => { const x = i % W, z = (i / W) | 0, b = bb.get(s); if (!b) bb.set(s, { x0: x, x1: x, z0: z, z1: z }); else { if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (z < b.z0) b.z0 = z; if (z > b.z1) b.z1 = z; } };
  for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) grow(sid[i], i);
  const near = (s, m) => { const b = bb.get(s); return b ? { x0: Math.max(0, b.x0 - m), x1: Math.min(W - 1, b.x1 + m), z0: Math.max(0, b.z0 - m), z1: Math.min(L - 1, b.z1 + m) } : null; };
  const members = new Map();
  for (let i = 0; i < segs.length; i++) { const r = find(i); if (!members.has(r)) members.set(r, []); members.get(r).push(i); }
  // the spaces the last move that went through changed, and a space's floor outline now (null: no floor left)
  let lastMoved = new Set();
  const boxOf = s => {
    const r = near(s, 1);
    if (!r) return null;
    let o = null;
    for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) {
      const i = x + z * W;
      if (type[i] !== FLOOR || sid[i] !== s) continue;
      if (!o) o = { x0: x, x1: x, z0: z, z1: z }; else { if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (z < o.z0) o.z0 = z; if (z > o.z1) o.z1 = z; }
    }
    if (o) { o.w = o.x1 - o.x0 + 1; o.l = o.z1 - o.z0 + 1; }
    return o;
  };
  return { segs, find, sg, held, ext, members, tryMove, room, moved: () => lastMoved, boxOf };

  function tryMove(list, d) {
    const add = [], del = [];
    for (const i of list) {
      const sgm = segs[i], di = sg[i] * d, out = sgm.side ? 1 : -1;
      for (let v = sgm.v0; v <= sgm.v1; v++) {
        if (di === out) add.push([sgm.u + out, v, sgm.s]);      // the edge moves outwards: the space grows a row
        else del.push([sgm.u, v, sgm.s]);                       // inwards: it loses one
      }
    }
    const old = new Map();
    const set = (i, t, s) => { if (!old.has(i)) old.set(i, [type[i], sid[i]]); type[i] = t; sid[i] = s; };
    const undo = () => { for (const [i, [t, s]] of old) { type[i] = t; sid[i] = s; } return false; };
    const usableBefore = new Map();
    for (const [u, v, s] of [...del, ...add]) if (room(s) && !usableBefore.has(s)) usableBefore.set(s, isUsable(s));
    // each deleted cell's row of its space, before the move
    const runOf = (u, v, s) => { let n = 0; for (const k of [1, -1]) { let m = 0; for (let w = u + k; fl(w, v) === s; w += k) m++; n = Math.max(n, m); } return n; };
    const before = del.map(([u, v, s]) => runOf(u, v, s) + 1);
    for (const [u, v] of del) set(I(u, v), 0, -1);
    for (const [u, v, s] of add) {
      const i = I(u, v);
      if (u < 1 || v < 1 || u > U - 2 || v > V - 2 || type[i] === FLOOR || type[i] === VOID || (mask && !mask[i])) return undo();
      // a new wall (round the new floor) on a road, walk, path, plaza or moat is not allowed
      if (ground) for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
        const j = I(u + du, v + dv);
        if (inb(u + du, v + dv) && type[j] !== FLOOR && KEEP_CLEAR.has(ground[j]) && !nearFloor(u + du, v + dv)) return undo();
      }
      set(i, FLOOR, s);
    }
    // a row of a space never goes below 3 cells, unless it keeps its length (a passage moved whole) or was already short (a curve)
    for (let k = 0; k < del.length; k++) {
      const [u, v, s] = del[k], n = runOf(u, v, s);
      if (n < 3 && n < before[k] && before[k] >= 3) return undo();
    }
    // no space may now touch another (walls between them stay a block thick), and a room that was usable stays so
    for (const [u, v, s] of add) for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
      const o = fl(u + du, v + dv);
      if (o >= 0 && o !== s) return undo();
    }
    for (const [s, was] of usableBefore) if (was && !isUsable(s)) return undo();
    // only the spaces that moved can lose a doorway, and only a corridor that moved can come apart
    const moved = new Set([...add, ...del].map(c => c[2]));
    if (keep.size) {
      const t = new Set();
      for (const s of moved) { const r = near(s, 2); if (r) touching(r, t); }
      for (const k of keep) { const a = Math.floor(k / 65536), b = k % 65536; if ((moved.has(a) || moved.has(b)) && !t.has(k)) return undo(); }
    }
    if ([...moved].some(s => !room(s)) && pieces() > parts) return undo();
    for (const [u, v, s] of add) grow(s, I(u, v));
    lastMoved = moved;
    for (const [, , s] of [...add, ...del]) changed.add(s);
    return true;
  }
  // the pairs of spaces that share a straight wall (floor, one cell, floor): Set of key(a, b)
  // (r: only in that box, adding to t)
  function touching(r = null, t = new Set()) {
    const z0 = r ? Math.max(1, r.z0) : 1, z1 = r ? Math.min(L - 2, r.z1) : L - 2, x0 = r ? Math.max(1, r.x0) : 1, x1 = r ? Math.min(W - 2, r.x1) : W - 2;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const i = x + z * W;
      if (type[i] === FLOOR) continue;
      for (const [p, q] of [[i - 1, i + 1], [i - W, i + W]]) if (type[p] === FLOOR && type[q] === FLOOR && sid[p] >= 0 && sid[q] >= 0 && sid[p] !== sid[q]) t.add(key(sid[p], sid[q]));
    }
    return t;
  }
  function key(a, b) { return a < b ? a * 65536 + b : b * 65536 + a; }
  // how many separate pieces the corridors are in
  function pieces() {
    const seen = new Uint8Array(N), q = [];
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (seen[i] || type[i] !== FLOOR || sid[i] < 0 || room(sid[i])) continue;
      n++; seen[i] = 1; q.length = 0; q.push(i);
      while (q.length) {
        const c = q.pop(), x = c % W;
        for (const j of [x > 0 ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) {
          if (j < 0 || j >= N || seen[j] || type[j] !== FLOOR || sid[j] !== sid[c]) continue;
          seen[j] = 1; q.push(j);
        }
      }
    }
    return n;
  }
  // a cell next to floor already (a wall there now)
  function nearFloor(u, v) {
    for (let dv = -1; dv <= 1; dv++) for (let du = -1; du <= 1; du++) {
      const j = I(u + du, v + dv);
      if (inb(u + du, v + dv) && (du || dv) && type[j] === FLOOR) return true;
    }
    return false;
  }
  function isUsable(s) {
    let x0 = W, z0 = L, x1 = -1, z1 = -1, area = 0;
    const r = near(s, 1) || { x0: 0, x1: W - 1, z0: 0, z1: L - 1 };
    for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) { const i = x + z * W; if (type[i] === FLOOR && sid[i] === s) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); area++; } }
    return area > 0 && usable({ W, L, type, sid }, { id: s, area, box: { x0, z0, x1, z1 } });
  }
}

// One pass of odd room sizes along an axis (wallModel): which edges move is worked out as parity equations and
// the moves made. Returns { moved, done }.
function pass(g, ax, fixed, changed) {
  const { segs, find, sg, held, ext, members, tryMove } = wallModel(g, ax, fixed, changed);
  // the parity equations: p(far root) xor p(near root) = the room is even; two-coloured root by root
  const adj = new Map(), eqs = [];
  for (const [s, e] of ext) {
    const need = (e.umax - e.umin) % 2 ? 1 : 0, a = find(e.hi[0]), b = find(e.lo[0]);
    eqs.push({ s, a, b, need });
    if (a === b) continue;
    for (const [p, q] of [[a, b], [b, a]]) { if (!adj.has(p)) adj.set(p, []); adj.get(p).push([q, need]); }
  }
  if (!eqs.some(q => q.need)) return { moved: false, done: true };
  const p = new Map();
  const colour = (start, val) => {
    const comp = [start]; p.set(start, val);
    for (let k = 0; k < comp.length; k++) for (const [q, need] of adj.get(comp[k]) || []) if (!p.has(q)) { p.set(q, p.get(comp[k]) ^ need); comp.push(q); }
    return comp;
  };
  for (const r of held) if (adj.has(r) && !p.has(r)) colour(r, 0);
  for (const r of adj.keys()) if (!p.has(r)) {
    const comp = colour(r, 0);
    // a part with nothing held: move whichever half has fewer edges in it
    if (comp.filter(q => p.get(q)).length * 2 > comp.length) for (const q of comp) p.set(q, p.get(q) ^ 1);
  }
  // make the moves, root by root
  let moved = false, blocked = false;
  for (const [r, val] of p) {
    if (!val || held.has(r)) continue;
    // the way that grows more floor than it takes first (a wall moving out rather than in)
    const grow = members.get(r).reduce((n, i) => n + sg[i] * (segs[i].side ? 1 : -1) * (segs[i].v1 - segs[i].v0 + 1), 0);
    const ok = (grow < 0 ? [-1, 1] : [1, -1]).some(d => tryMove(members.get(r), d));
    if (ok) { moved = true; continue; }
    blocked = true;
    for (const i of members.get(r)) for (let v = segs[i].v0; v <= segs[i].v1; v++) fixed.add(`${segs[i].side}|${segs[i].u}|${v}`);
  }
  return { moved, done: !moved && !blocked };
}
