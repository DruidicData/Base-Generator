// Pools, ponds and canals in fine detail, with the lamps, fountains and statues outside (features.js): a raised rim with rounded
// corners, a band along the waterline, lamps in the walls under the water, a pattern on the bed, a post at each corner and a jet where
// there is no fountain. In modern themes the rim, the bed and the posts have lines of light; the others have mosaic and stone balls.
// Everything keeps to the pool's middle, so it reads the same from both ends. Plain JavaScript: the in-game mod runs it too.
import { SIDES, depth, along, dull } from './detail.js';

const { abs, hypot, max, min, floor, atan2, PI } = Math;
const NEAR = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b])).filter(([a, b]) => a || b), R = 11;

// how far (a, c) in a block is from the water, in sixteenths. wets: the blocks beside it that are water ([dx, dz]);
// corners: the pool's corners near it, [dx, dz of its block, sx, sz the way out], which are rounded; over: this block is over water
const reach = (wets, corners, over) => (a, c) => {
  const X = a + 0.5, Z = c + 0.5;
  for (const [dx, dz, sx, sz] of corners) {
    const p = sx > 0 ? 16 * dx + 16 - X : X - 16 * dx, q = sz > 0 ? 16 * dz + 16 - Z : Z - 16 * dz;
    if (p < R && q < R) return hypot(R - p, R - q) - R;
  }
  if (over) return -1;
  return min(99, ...wets.map(([dx, dz]) => hypot(max(0, dx > 0 ? 16 - X : dx < 0 ? X : 0), max(0, dz > 0 ? 16 - Z : dz < 0 ? Z : 0))));
};
// the rim: a rounded step with a line round it, and a post on it at a corner
const rim = (modern, d, post) => (a, b, c) => {
  if (post) {
    const x = abs(a - 7.5), z = abs(c - 7.5), r = hypot(x, z), s = max(x, z);
    if (modern) { if (s < 3 && b < 12) return b > 7 && b < 10 ? 'glow' : b > 10 ? 'ink' : 'body'; }
    else if (b < 3 ? s < 5 : b < 5 ? r < 2.8 : hypot(r, b - 8.5) < 4.4) return b === 2 || b > 4 ? 'ink' : 'body';
  }
  const e = d(a, c);
  if (e < 0 || e > 6 || b > 2) return null;
  if (modern) return b > 1 ? null : e > 2 && e < 3.6 ? 'glow' : e < 5.4 ? 'body' : null;
  return b === 2 ? e > 0.8 && e < 4.4 ? 'ink' : null : b === 1 ? e < 5.2 ? 'ink' : null : 'ink';
};
// the block of the edge: a band on the faces in the water, and a line in its top along the outside
const edge = (modern, d, faces) => (a, b, c) => {
  const s = faces.find(q => depth(q, a, c) < 1);
  if (s && b > 5 && b < 14) {
    const u = along(s, a, c);
    if (modern) return b === 6 || b === 13 ? 'ink' : b === 9 || b === 10 ? 'sky' : 'body';
    return b < 8 || b > 11 ? 'ink' : ['blue', 'pale'][(u >> 1) + (b >> 1) & 1];
  }
  return b === 15 && abs(d(a, c) - 12.6) < 0.7 ? 'ink' : 'body';
};
// a lamp in the wall under the water
const porthole = faces => (a, b, c) => {
  for (const s of faces) if (depth(s, a, c) < 1) { const r = hypot(along(s, a, c) - 7.5, b - 7.5); if (r < 5) return r < 3.4 ? 'glow' : 'ink'; }
  return 'body';
};
// the bed. u, w: from the pool's middle, along it and across; d: from its wall; half: half its width, or 0 for one that is no rectangle,
// which has a small diamond in the middle of each block in place of a figure
const bed = (modern, d, half) => (u, w) => {
  if (!half) { const q = abs((u % 16 + 16) % 16 - 8) + abs((w % 16 + 16) % 16 - 8); return modern ? d > 3 && d < 5 ? 'line' : q < 2 && d > 6 ? 'ink' : 'body' : d < 2 ? 'ink' : d < 6 ? d > 3 && d < 5 ? 'pale' : 'blue' : q < 2.5 ? 'pale' : 'sky'; }
  const m = abs(((u + 32) % 64 + 64) % 64 - 32), r = hypot(m, w), big = min(26, half - 9);
  if (modern) {
    if (d > 3 && d < 5) return 'line';
    return r < 4 ? 'glow' : r > 6 && r < 8 || big > 14 && r > big - 2 && r < big ? 'ink' : abs(w) < 1 && r > 8 && (big < 15 || r > big) ? 'line' : 'body';
  }
  if (d < 2) return 'ink';
  if (d < 6) return d > 3 && d < 5 ? 'pale' : 'blue';
  const t = abs(((atan2(w, m) / PI * 4 + 8) % 1) - 0.5) * 2, star = big * (0.45 + 0.55 * t * t);
  return r < 3 ? 'gold' : r < star ? t > 0.5 ? 'pale' : 'blue' : r > big && r < big + 2 ? 'pale' : 'sky';
};
// thin arcs of water from both edges of a canal that meet in its middle. w: across from the middle, u: along, from the arc; half: half its width
const arc = half => (w, y, u) => {
  const t = (half - 0.5 - abs(w)) / (half - 3), q = hypot(w, u);
  if (y < 1 && q > 3 && q < 4.6) return 'pale';
  return t >= 0 && t <= 1 && abs(u) < 1 && abs(y - 2.5 - 40 * t * (1 - t * 0.98)) < 1.2 + 1.6 * abs(1 - 2 * t) ? y < 4 && t > 0.8 ? 'pale' : 'still' : null;
};
// a plume where a pond has no fountain: a column that thins as it rises, with a ring of foam round its foot
const plume = (x, y, z) => {
  const r = hypot(x, z), a = abs(((atan2(z, x) / PI * 4 + 8.5) % 1) - 0.5);
  if (y < 2) return r < 3.6 ? r > 1.8 ? 'ink' : 'pale' : y < 1 && r > 6 && r < 7.8 && a > 0.12 ? 'pale' : null;
  return y < 27 && r < 2.4 - y * 0.06 ? y > 23 ? 'pale' : 'still' : y > 17 && y < 25 && abs(r - 1 - (25 - y) * 0.45) < 0.7 && a < 0.2 ? 'pale' : null;
};

// a modern footbridge: metal plates with a seam between them and a line of light along both edges, and a sheet of glass for a rail
// n: its board or its rail (axis: along the bridge for a board, along the rail for a rail; end: -1 or 1 at its ends)
const plate = n => (a, b, c) => {
  const u = n.axis === 'x' ? a : c, e = n.end < 0 ? u : n.end > 0 ? 15 - u : 99, w = n.axis === 'x' ? c : a;
  return b < 15 ? 'body' : e < 2 ? 'ink' : e === 3 ? 'glow' : w === 0 ? 'ink' : 'body';
};
export const paneRail = n => (x, y, z) => {
  const u = n.axis === 'x' ? x : z, w = abs((n.axis === 'x' ? z : x) - 7.5), e = n.end < 0 ? u : n.end > 0 ? 15 - u : 99;
  return w > 2 ? null : e < 2 ? y < 14 ? 'ink' : null : w < 1 && y > 11 && y < 14 ? 'glow' : w < 1 && y < 12 ? y < 2 ? 'ink' : 'glass' : null;
};

// c: planFeatures' own tools
export function planPools({ notes, F, v, p, has, put, stand, other, palette, D, modern, inside }) {
  const boards = new Set(notes.filter(n => n.kind === 'board').map(n => `${n.x},${n.z}`));
  if (modern) for (const n of notes) if (n.kind === 'board' && dull(p(n.x, F, n.z)) && !has(n.x, F, n.z)) {
    const q = [palette.corridor, palette.floor, palette.base].find(dull) || D.ash;
    put('outside', 'Footbridge', n.x, F, n.z, `footplate|${n.axis}|${n.end}`, plate(n), q, other(q, palette.frame, palette.pillar, D.gray), null, { ground: true });
  }
  for (const n of notes) {
    if (n.kind !== 'water') continue;
    const id = (x, z) => `${x},${z}`, all = new Set(n.cells.map(q => id(...q))), water = (x, z) => /water/.test(p(x, F, z)?.id || '');
    const wet = new Set(n.cells.filter(q => water(...q)).map(q => id(...q))), is = (x, z) => wet.has(id(x, z)), dry = (x, z) => !all.has(id(x, z));
    if (!wet.size) continue;
    const xs = n.cells.map(q => q[0]), zs = n.cells.map(q => q[1]), x0 = min(...xs), x1 = max(...xs), z0 = min(...zs), z1 = max(...zs), cx = (x0 + x1 + 1) / 2, cz = (z0 + z1 + 1) / 2, long = x1 - x0 >= z1 - z0;
    const turns = new Map();                                // block -> the rounded corners in it
    for (const [x, z] of n.cells) if (is(x, z)) for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (dry(x + sx, z) && dry(x, z + sz) && dry(x + sx, z + sz)) turns.set(id(x, z), [...(turns.get(id(x, z)) || []), [sx, sz]]);
    const at = (x, z) => {
      const wets = NEAR.filter(([a, b]) => is(x + a, z + b)), corners = [[0, 0], ...NEAR].flatMap(([a, b]) => (turns.get(id(x + a, z + b)) || []).map(q => [a, b, ...q]));
      return { wets, d: reach(wets, corners, is(x, z)), key: `${is(x, z)}|${wets.join(';')}|${corners.join(';')}` };
    };
    const inkFor = q => other(q, palette.frame, palette.wall, palette.pillar, D.ash), free = (x, z) => inside(x, F + 1, z) && !v(x, F + 1, z) && !has(x, F + 1, z);
    const seen = new Set();
    for (const [wx, wz] of n.cells) if (is(wx, wz)) for (const [a, b] of NEAR) {
      const x = wx + a, z = wz + b, k = id(x, z);
      if (!dry(x, z) || seen.has(k)) continue;
      seen.add(k);
      const q = p(x, F, z);
      if (boards.has(k) || !dull(q) || has(x, F, z)) continue;
      const { wets, d, key } = at(x, z), faces = SIDES.filter(([, dx, dz]) => is(x + dx, z + dz)).map(([s]) => s), ink = inkFor(q);
      put('outside', 'Pool edge', x, F, z, `poolside|${modern}|${key}`, edge(modern, d, faces), q, ink, null, { ground: true });
      if (free(x, z)) put('outside', 'Pool rim', x, F + 1, z, `poolrim|${modern}|${key}`, rim(modern, d, wets.length === 1 && !faces.length), q, ink);
      const low = p(x, F - 1, z), t = long ? x + 0.5 - cx : z + 0.5 - cz, across = faces.some(s => long ? s === 'N' || s === 'S' : s === 'E' || s === 'W');
      if (faces.length && dull(low) && !has(x, F - 1, z) && (!across || floor(abs(t)) % 3 === 1)) put('outside', 'Pool lamp', x, F - 1, z, `poollamp|${faces}`, porthole(faces), low, inkFor(low));
    }
    // the rim round the inside of a rounded corner stands over the water
    for (const [x, z] of n.cells) if (turns.has(id(x, z)) && free(x, z)) { const { d, key } = at(x, z), q = palette.base; if (dull(q)) put('outside', 'Pool rim', x, F + 1, z, `poolturn|${modern}|${key}`, (a, b, c) => rim(modern, d)(a, b, c), q, inkFor(q)); }
    const half = n.cells.length === (x1 - x0 + 1) * (z1 - z0 + 1) ? 8 * (long ? z1 - z0 + 1 : x1 - x0 + 1) : 0;
    for (const [x, z] of n.cells) {
      const q = p(x, F - 2, z);
      if (!dull(q) || has(x, F - 2, z)) continue;
      const walls = NEAR.filter(([a, b]) => dry(x + a, z + b)), d = reach(walls, []), ox = 16 * (x - cx), oz = 16 * (z - cz);
      put('outside', 'Pool bed', x, F - 2, z, `poolbed|${modern}|${half}|${long ? ox : oz}|${long ? oz : ox}|${long}|${walls.join(';')}`, (a, b, c) => b < 15 ? 'body' : bed(modern, d(a, c), half)(...(long ? [ox + a + 0.5, oz + c + 0.5] : [oz + c + 0.5, ox + a + 0.5])), q, inkFor(q));
    }
    // arcs over each stretch of canal, every third block from its middle; a plume in the middle of a pond with nothing in it
    const left = new Set(wet);
    for (const k of wet) {
      if (!left.delete(k)) continue;
      const part = [k.split(',').map(Number)];
      for (let i = 0; i < part.length; i++) for (const [, dx, dz] of SIDES) { const e = [part[i][0] + dx, part[i][1] + dz]; if (left.delete(id(...e))) part.push(e); }
      const X = part.map(q => q[0]), Z = part.map(q => q[1]), a0 = min(...X), a1 = max(...X), b0 = min(...Z), b1 = max(...Z), wide = min(a1 - a0, b1 - b0) + 1;
      if (wide < 3 || part.length !== (a1 - a0 + 1) * (b1 - b0 + 1)) continue;
      const mx = (a0 + a1) >> 1, mz = (b0 + b1) >> 1, two = [(a1 - a0) % 2, (b1 - b0) % 2];
      if (wide < 5) {
        const ew = a1 - a0 >= b1 - b0, [s0, s1, t0, t1] = ew ? [a0, a1, b0, b1] : [b0, b1, a0, a1];
        for (let s = s0 + 1; s < s1; s++) {
          if (floor(abs(s - (s0 + s1) / 2)) % 3 !== (s1 - s0 > 5 ? 1 : 0)) continue;
          for (let t = t0; t <= t1; t++) { const [x, z] = ew ? [s, t] : [t, s], o = 16 * (t - (t0 + t1 + 1) / 2); if (free(x, z)) put('outside', 'Pool jet', x, F + 1, z, `poolarc|${ew}|${wide}|${o}`, (a, b, c) => arc(8 * wide)(o + (ew ? c : a) + 0.5, b + 0.5, (ew ? a : c) - 7.5), palette.base, inkFor(palette.base)); }
        }
        continue;
      }
      let ok = true;
      for (let y = 1; y <= 2; y++) for (let x = mx - 1; x <= mx + 1 + two[0]; x++) for (let z = mz - 1; z <= mz + 1 + two[1]; z++) if (!inside(x, F + y, z) || v(x, F + y, z) || has(x, F + y, z) && y > 1) ok = false;
      if (ok) stand('outside', 'Pool jet', mx, F + 1, mz, 1, 2, 'pooljet', plume, palette.base, inkFor(palette.base), two);
    }
  }
}
