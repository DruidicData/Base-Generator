// Room sizes (ROOM-SIZE plan, phase 1): a room the player has given a size (width × length of its floor, inside
// the walls) is brought to that size by moving walls, once the plan is laid out.
//
// It runs on each floor's plan as layout.js draws it (rasterize), after mirroring and before odd room sizes,
// and uses the same model of walls as odd room sizes (oddrooms.js wallModel): a wall between two spaces moves
// as one, a passage keeps its width, a room's far edges move together and a mirrored plan stays mirrored. A
// wall moves a block at a time, toward the side that brings the sized rooms nearer their sizes, and only when
// nothing breaks (a room left unusable or too narrow, a wall on a road, floor past the floor below). So the
// blocks a sized room gains come from its neighbours, and a neighbour with a size of its own only gives them
// up where that brings the sizes nearer overall. Where the plan can't give enough, the room is left as near
// its size as it gets (growing the footprint for the rest is a later phase).
import { FLOOR, VOID, WALL, MAX_PLOT } from './layout.js';
import { wallModel } from './oddrooms.js';

// g: { W, L, type, sid, spaces, mask, sym, ground, links } as for oddRooms; want: Map of space id → { w, l }
// (either may be missing: that way is left as laid out). Changes type, sid and the spaces' areas in place.
// Returns { changed: Set of space ids that moved, short: [{ id, w, l, want }] rooms left off their size,
// walls: cells it set as wall }.
export function sizeRooms(g, want) {
  const { W, L, type, sid, spaces } = g, N = W * L;
  const changed = new Set();
  const floor0 = Uint8Array.from(type, t => t === FLOOR ? 1 : 0), wall0 = Uint8Array.from(type, t => t === WALL ? 1 : 0);
  const sized = [...want].filter(([id, w]) => spaces[id] && spaces[id].kind !== 'corridor' && (w.w > 0 || w.l > 0));
  if (!sized.length) return { changed, short: [], walls: [] };
  // where each room's middle was: of two moves that do as well, the one that keeps the room centred there wins, so
  // a room grows (or shrinks) evenly on both sides and stays on the line its doorways and passages run on
  const mid0 = boxes();
  for (let round = 0; round < 4; round++) {
    let any = false;
    for (const ax of ['x', 'z']) {
      const key = ax === 'x' ? 'w' : 'l';
      if (!sized.some(([, w]) => w[key] > 0)) continue;
      for (let it = 0; it < 4 * (ax === 'x' ? W : L); it++) {
        if (!step(ax, key)) break;
        any = true;
      }
    }
    if (!any) break;
  }
  for (const s of spaces) s.area = 0;
  for (let i = 0; i < N; i++) if (type[i] === FLOOR && sid[i] >= 0) spaces[sid[i]].area++;
  // on an upper floor, a room's outside wall that moved in stays where it was, a block thicker, over the wall
  // below (as with odd room sizes)
  const walls = [];
  if (g.mask) {
    const near = i => { const x = i % W, z = (i / W) | 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Z = z + dz; if (X >= 0 && Z >= 0 && X < W && Z < L && floor0[X + Z * W]) return true; } return false; };
    for (let i = 0; i < N; i++) if (type[i] !== FLOOR && type[i] !== VOID && (floor0[i] || near(i))) { type[i] = WALL; sid[i] = -1; }
    for (let i = 0; i < N; i++) if (type[i] === WALL && !wall0[i]) walls.push(i);
  }
  const box = boxes();
  const short = sized.map(([id, w]) => ({ id, w: box.get(id)?.w || 0, l: box.get(id)?.l || 0, want: w }))
    .filter(r => (r.want.w > 0 && r.w !== r.want.w) || (r.want.l > 0 && r.l !== r.want.l));
  return { changed, short, walls };

  // the floor's outline of every room: Map id → { w, l }
  function boxes() {
    const b = new Map();
    for (let i = 0; i < N; i++) {
      if (type[i] !== FLOOR || sid[i] < 0) continue;
      const x = i % W, z = (i / W) | 0, r = b.get(sid[i]);
      if (!r) b.set(sid[i], { x0: x, x1: x, z0: z, z1: z });
      else { if (x < r.x0) r.x0 = x; if (x > r.x1) r.x1 = x; if (z < r.z0) r.z0 = z; if (z > r.z1) r.z1 = z; }
    }
    for (const r of b.values()) { r.w = r.x1 - r.x0 + 1; r.l = r.z1 - r.z0 + 1; }
    return b;
  }
  // how far the sized rooms are from their sizes, both ways; and the smallest room that got smaller
  // (b: the outlines, when already known)
  function score(before, b = boxes()) {
    let err = 0;
    for (const [id, w] of sized) {
      const r = b.get(id);
      if (!r) { err += 1e6; continue; }
      if (w.w > 0) err += Math.abs(r.w - w.w);
      if (w.l > 0) err += Math.abs(r.l - w.l);
    }
    let least = Infinity;
    if (before) for (const [id, r] of b) { const a = before.get(id); if (a && r.w * r.l < a.w * a.l) least = Math.min(least, r.w * r.l); }
    return { err, least, b };
  }
  // one move along ax: of the walls of the room furthest from its size, the one that brings the sizes nearest
  // (taking from the larger neighbour where two do as well). Returns whether a wall moved.
  function step(ax, key) {
    const m = wallModel(g, ax, new Set(), changed);
    const now = score(null);
    const todo = sized.filter(([id, w]) => w[key] > 0 && now.b.get(id) && now.b.get(id)[key] !== w[key])
      .sort((a, b) => Math.abs(now.b.get(b[0])[key] - b[1][key]) - Math.abs(now.b.get(a[0])[key] - a[1][key]));
    for (const [id, w] of todo) {
      const e = m.ext.get(id);
      if (!e || !e.hi.length || !e.lo.length) continue;
      const grow = now.b.get(id)[key] < w[key] ? 1 : -1;
      // the far edge moves out (+1) to grow, the near edge out (-1)
      const tries = [[m.find(e.hi[0]), grow * m.sg[e.hi[0]]], [m.find(e.lo[0]), -grow * m.sg[e.lo[0]]]];
      let best = null;
      const keep = [type.slice(), sid.slice()], seen = new Set();
      for (const [r, d] of tries) {
        if (m.held.has(r) || seen.has(r)) continue;
        seen.add(r);
        const was = new Set(changed);
        if (m.tryMove(m.members.get(r), d)) {
          // only the spaces the move changed have new outlines
          const b2 = new Map(now.b);
          for (const q of m.moved()) { const o = m.boxOf(q); if (o) b2.set(q, o); else b2.delete(q); }
          const s = score(now.b, b2);
          const o = b2.get(id), c = mid0.get(id), drift = o && c ? Math.abs(ax === 'x' ? o.x0 + o.x1 - c.x0 - c.x1 : o.z0 + o.z1 - c.z0 - c.z1) : 0;
          if (s.err < now.err && (!best || s.err < best.err || (s.err === best.err && (s.least > best.least || (s.least === best.least && drift < best.drift))))) best = { r, d, err: s.err, least: s.least, drift };
          type.set(keep[0]); sid.set(keep[1]);
        }
        changed.clear(); for (const c of was) changed.add(c);
      }
      if (best && m.tryMove(m.members.get(best.r), best.d)) return true;
    }
    return false;
  }
}

// Growing the footprint (ROOM-SIZE plan, phase 3): where walls can't give a sized room enough, the floor is
// stretched along a line through it. Copies of one column (or row) of the plan go in beside it, so the room,
// and whatever else the line crosses, gets longer by that much; every other room keeps its size and name.
// The line crosses no wall between two spaces (it would get thicker) and no corridor running along it (it
// would get wider), and avoids other sized rooms where it can. On a mirrored plan the copies go in on both
// sides of the mirror line, or on it for a room the line runs through. The plot never grows past max.
//
// g: { W, L, type, sid, spaces, sym, ground } as for sizeRooms, before walls are drawn (cells are floor or
// not); want as for sizeRooms. Returns null when nothing could grow, else { W, L, type, sid, ground, gw, gl }:
// the new grids (the spaces' rects are moved in place) and how much wider and longer the floor got.
// extra: [{ ax, lo, hi, k }] lines to put in first, k blocks somewhere from lo to hi along ax (for a sized
// room on the floor above, which stands on this one), or [{ ax, ids, k }] somewhere across rooms ids (a district
// building given a size), wherever they are by then
// opt: { share: a line is best through as many rooms still too small as it can cross (crossings.js), fixed: ids no line may cross, even: only
// ever put in an even number of lines on either side, so that odd rooms stay odd }
export function stretchRooms(g, want, max = MAX_PLOT, extra = [], opt = {}) {
  let { W, L, type, sid, ground } = g;
  const { spaces } = g, sym = g.sym || [];
  const W0 = W, L0 = L;
  const sized = new Set([...want].filter(([id, w]) => spaces[id] && (w.w > 0 || w.l > 0)).map(([id]) => id));
  // lines put in move the ranges of the extra lines still to come
  const todo = extra.map(e => ({ ...e }));
  let shift = null, small = null;
  const runs = [];                                 // every run of lines put in, in turn: { ax, p: where, k: how many }
  for (let q = 0; q < todo.length; q++) {
    const e = todo[q];
    let elo = e.lo, ehi = e.hi;
    if (e.ids) {
      const box = boxesOf(W, L, type, sid), bs = e.ids.map(id => box.get(id)).filter(Boolean);
      if (!bs.length) continue;
      elo = Math.min(...bs.map(b => e.ax === 'x' ? b.x0 : b.z0)); ehi = Math.max(...bs.map(b => e.ax === 'x' ? b.x1 : b.z1));
    }
    const n = e.ax === 'x' ? W : L, lo = Math.max(1, elo), hi = Math.min(n - 2, ehi);
    if (hi < lo || !(e.k > 0)) continue;
    const line = pick(e.ax, -1, e.ax === 'x' ? { x0: lo, x1: hi } : { z0: lo, z1: hi }, e.k);
    shift = (ax, p, k) => { for (const f of todo.slice(q + 1)) if (f.ax === ax && !f.ids) { if (p <= f.lo) { f.lo += k; f.hi += k; } else if (p <= f.hi) f.hi += k; } };
    if (line) insert(e.ax, line);
    shift = null;
  }
  for (let pass = 0; pass < 4 * sized.size; pass++) {
    const box = boxesOf(W, L, type, sid);
    let did = false;
    for (const ax of ['x', 'z']) {
      const key = ax === 'x' ? 'w' : 'l';
      if (opt.share) small = new Set([...want].filter(([id, w]) => w[key] > (box.get(id)?.[key] ?? Infinity)).map(([id]) => id));
      for (const [id, w] of want) {
        const b = box.get(id);
        if (!b || !(w[key] > b[key])) continue;
        const line = pick(ax, id, b, w[key] - b[key]);
        if (line && insert(ax, line)) { did = true; break; }
      }
      if (did) break;
    }
    if (!did) break;
  }
  return W === W0 && L === L0 ? null : { W, L, type, sid, ground, gw: W - W0, gl: L - L0, lines: runs };

  // the best line through room id along ax ('x': a column) for k more blocks, or null: { at, mid, k } (mid:
  // the copies go in on the mirror line; k: how many go in, on each side of it if not mid)
  function pick(ax, id, b, k) {
    const n = ax === 'x' ? W : L, m = ax === 'x' ? L : W, mir = sym.includes(ax);
    const lo = ax === 'x' ? b.x0 : b.z0, hi = ax === 'x' ? b.x1 : b.z1;
    const cell = (c, t) => ax === 'x' ? c + t * W : t + c * W;
    // a room on the mirror line (both middle columns are alike): an even number of blocks goes in on both
    // sides of the line, inside the room; the odd one left (or all, where no other line will do) on the line
    // itself. Only as a last resort for that one block, a corridor along the mirror line gets a block wider.
    const ctr = (n - 1) >> 1;
    if (mir && lo <= ctr && hi >= n - 1 - ctr) {
      if (opt.even && k % 4 && ok(ctr) !== false) return { at: ctr, mid: true, k: k + k % 2 };
      if (k >= 2) { const two = best(lo, ctr - 1); if (two) return { ...two, k: opt.even ? 2 * Math.ceil(k / 4) : k >> 1 }; }
      if (ok(ctr) !== false) return { at: ctr, mid: true, k };
      return k % 2 && ok(ctr, true) !== false ? { at: ctr, mid: true, k: 1 } : null;
    }
    const one = best(lo, hi);
    return one && { ...one, k: opt.even ? k + k % 2 : k };

    // the line from c0 to c1 crossing fewest other sized rooms, nearest the room's middle
    function best(c0, c1) {
      let top = null;
      for (let c = c0; c <= c1; c++) {
        if (mir && (c === ctr || c === n - 1 - ctr)) continue;
        const cost = ok(c);
        if (cost === false) continue;
        const v = cost * 1000 + Math.abs(c - (lo + hi) / 2);
        if (!top || v < top.cost) top = { at: c, mid: false, cost: v };
      }
      return top;
    }

    // false when line c can't be copied; else how many other sized rooms it crosses. wide: a corridor along
    // the line may get wider
    function ok(c, wide = false) {
      if (c < 1 || c > n - 2) return false;
      const other = new Set();
      for (let t = 0; t < m; t++) {
        const i = cell(c, t), f = type[i] === FLOOR;
        if (type[i] === VOID) return false;
        if (!f) {
          // a wall running along the line between two spaces (floor either side, one or two blocks apart)
          // would get thicker
          const F = d => c + d >= 0 && c + d < n && type[cell(c + d, t)] === FLOOR;
          if ((F(-1) && F(1)) || (F(-1) && F(2)) || (F(-2) && F(1))) return false;
          // a district's road or path running along the line would get wider (a strip of paving no wider than a
          // road with its sidewalks, longer than it is wide; a parking lot or a square may grow)
          const pv = ground && PAVED[ground[i]];
          if (pv) {
            const P = (cc, tt) => type[cell(cc, tt)] !== FLOOR && PAVED[ground[cell(cc, tt)]] === pv;
            let along = 1, across = 1;
            for (let d = 1; c + d < n && P(c + d, t); d++) across++;
            for (let d = 1; d <= c && P(c - d, t); d++) across++;
            for (let d = 1; t + d < m && P(c, t + d); d++) along++;
            for (let d = 1; d <= t && P(c, t - d); d++) along++;
            if (across <= along && across <= ROAD_MAX) return false;
          }
          continue;
        }
        const s = spaces[sid[i]];
        if (!s) continue;
        if (s.kind === 'corridor' && !wide) {
          // the corridor's width across the line and its length along it, here
          let along = 1, across = 1;
          for (let d = 1; d < n && c + d < n && sid[cell(c + d, t)] === s.id && type[cell(c + d, t)] === FLOOR; d++) across++;
          for (let d = 1; d <= c && sid[cell(c - d, t)] === s.id && type[cell(c - d, t)] === FLOOR; d++) across++;
          for (let d = 1; t + d < m && sid[cell(c, t + d)] === s.id && type[cell(c, t + d)] === FLOOR; d++) along++;
          for (let d = 1; d <= t && sid[cell(c, t - d)] === s.id && type[cell(c, t - d)] === FLOOR; d++) along++;
          if (across <= along) return false;
        }
        if (opt.fixed?.has(s.id)) return false;
        if ((small || sized).has(s.id) && s.id !== id) other.add(s.id);
      }
      return small ? -other.size : other.size;
    }
  }

  // copies of line.at go in: line.k beside it, and on a mirrored plan as many beside its mirror image too; as
  // many as fit under max where all of them don't (the plot grows to its limit before a room is given up on)
  function insert(ax, line) {
    const n = ax === 'x' ? W : L, mir = sym.includes(ax) && !line.mid;
    let k = Math.min(line.k, Math.floor((max - n) / (mir ? 2 : 1)));
    if (opt.even) k -= k % 2;
    if (k < 1) return false;
    // copies after line.at; on the mirror's side, before its image, so the two sides stay mirrored. The one
    // further along goes in first, so the other's place is unchanged.
    const at = line.at, im = n - 1 - at;
    if (!mir) put(ax, at, k, true);
    else if (im > at) { put(ax, im, k, false); put(ax, at, k, true); }
    else { put(ax, at, k, true); put(ax, im, k, false); }
    return true;
  }
  // k copies of line c along ax, after it (or before it)
  function put(ax, c, k, after) {
    const p = after ? c + 1 : c;   // where the copies start in the new grid
    if (shift) shift(ax, p, k);
    runs.push({ ax, p, k });
    const nW = ax === 'x' ? W + k : W, nL = ax === 'x' ? L : L + k;
    const src = (x, z) => {
      if (ax === 'x') return (x < p ? x : x < p + k ? c : x - k) + z * W;
      return x + (z < p ? z : z < p + k ? c : z - k) * W;
    };
    const t2 = new Uint8Array(nW * nL), s2 = new Int16Array(nW * nL), g2 = ground ? new Uint8Array(nW * nL) : null;
    for (let z = 0; z < nL; z++) for (let x = 0; x < nW; x++) {
      const j = src(x, z), i = x + z * nW;
      t2[i] = type[j]; s2[i] = sid[j]; if (g2) g2[i] = ground[j];
    }
    type = t2; sid = s2; ground = g2; W = nW; L = nL;
    const [a0, a1] = ax === 'x' ? ['x0', 'x1'] : ['z0', 'z1'];
    for (const s of spaces) for (const r of s.rects || []) {
      // a rect past line c moves; one across it gets longer
      if (r[a0] > c) { r[a0] += k; r[a1] += k; } else if (r[a1] >= c) r[a1] += k;
    }
  }
}

// a district's paving, by kind (GROUND in layout.js): a road with its sidewalks and markings (1, 2, 3), a path
// (6), a paved square (7), a moat (8)
const PAVED = [0, 1, 1, 1, 0, 0, 2, 3, 4];
// the widest road with its sidewalks (layout.js: an industrial zone's main road, 13 blocks across with them),
// and a block or two to spare
const ROAD_MAX = 15;

// the outline of every room on a grid: Map id → { x0, x1, z0, z1, w, l }
function boxesOf(W, L, type, sid) {
  const b = new Map();
  for (let i = 0; i < W * L; i++) {
    if (type[i] !== FLOOR || sid[i] < 0) continue;
    const x = i % W, z = (i / W) | 0, r = b.get(sid[i]);
    if (!r) b.set(sid[i], { x0: x, x1: x, z0: z, z1: z });
    else { if (x < r.x0) r.x0 = x; if (x > r.x1) r.x1 = x; if (z < r.z0) r.z0 = z; if (z > r.z1) r.z1 = z; }
  }
  for (const r of b.values()) { r.w = r.x1 - r.x0 + 1; r.l = r.z1 - r.z0 + 1; }
  return b;
}
