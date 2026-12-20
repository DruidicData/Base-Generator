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
import { FLOOR, VOID, WALL } from './layout.js';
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
  function score(before) {
    const b = boxes();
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
          const s = score(now.b);
          if (s.err < now.err && (!best || s.err < best.err || (s.err === best.err && s.least > best.least))) best = { r, d, err: s.err, least: s.least };
          type.set(keep[0]); sid.set(keep[1]);
        }
        changed.clear(); for (const c of was) changed.add(c);
      }
      if (best && m.tryMove(m.members.get(best.r), best.d)) return true;
    }
    return false;
  }
}
