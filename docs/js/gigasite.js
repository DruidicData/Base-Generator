// Where a giga structure stands on a base without a machine hall: the largest place among its roofs where a captive star's beam comes down on a flat
// roof and all four of its claws stand on one, with nothing taller in their way. Looked for in what is built, so it works for any layout. The star itself
// is hallworks.js's (starOf, layStar), which wants a hall: frameFor gives it one that is only a place. Plain JavaScript, no browser APIs: the in-game mod
// runs it too.
import { STYLES } from './layout.js';
import { featureOf, spreadOf, starOf } from './hallworks.js';

const { abs, ceil, floor, hypot, max, min, round, sqrt } = Math;
// (a pyramid's faces and a tomb's earth have no roof for it)
// (nor have cottages and wizard towers ever one wide enough)
export const starFits = S => { const s = STYLES[S.style] || {}; return !s.factory && !s.pyramid && !s.tomb && !s.necropolis && !['tower', 'village', 'suburb'].includes(S.style); };
export const starOn = S => starFits(S) && featureOf(S) === 'star';
// the smallest it is worth building, and how far its claws then stand from its middle
const LEAST = 0.48, NEAR = 9;
// a place for claws about `a` blocks from the middle each way. even: the middle lies between two blocks, along and across
export function frameFor(a, [eu, ev], mirrored) {
  const odd = (n, e) => { const r = max(7, round(n)); return r % 2 === (e ? 0 : 1) ? r : r + 1; }, wide = odd(1.4 * a, ev), len = odd(1.4 * a, eu), d = 2 * (a - wide / 2 - 1), mid = (len - 1) / 2;
  return { wide, len, d, ends: [mid - 1.7 * a, mid + 1.7 * a], shut: true, both: mirrored || eu, mirrored, pads: [], frames: [], gw: 0, a: 0, c: -1 };
}
const made = new Map(), starFor = (a, even, mirrored) => { const key = `${a}|${even}|${mirrored}`; if (!made.has(key)) { const fc = frameFor(a, even, mirrored); const st = starOf(fc, 0, null, 0); made.set(key, { fc, st, spread: spreadOf(st) }); } return made.get(key); };
// how high the largest one a plot could have stands over its roof
export const starRoom = (W, L) => { let top = 0; for (let a = NEAR; a <= min(W, L) / 2; a += 1) top = max(top, starFor(a, [false, false], false).st.top); return top; };

// tops: over each cell, the highest layer with something in it (-1: nothing but ground); flat(x, z): that is a whole block of a building's roof;
// spots: [{ x, z (the middle of a room, in blocks, halves too), rank }]; axes: what the plan mirrors on.
// Gives { st, fc, y (the layer of the roof it stands on), air (it hangs over a street or a yard, its claws on the buildings round it; ground: with room there for its beam to come down), cells: [the place of (u, v) on the plot, for it and each of its images] } or null
export function starSite(site) {
  // (over the middle of a room, or else anywhere on the roofs; or over open ground, where that leaves room for a much larger one)
  const { W, L, tops } = site, all = []; for (let z = NEAR; z < L - NEAR; z++) for (let x = NEAR; x < W - NEAR; x++) if ((x + z) % 2 === 0) all.push({ x, z, rank: 1 - 0.3 * hypot(x - (W - 1) / 2, z - (L - 1) / 2) / max(W, L) });
  const over = find(site, site.spots) || find(site, all.filter(q => tops[q.x + W * q.z] > 0)), air = find(site, [{ x: (W - 1) / 2, z: (L - 1) / 2, rank: 1 }, ...all], true);
  return over && !(air && air.score > over.score * 1.7) ? over : air;
}
function find({ W, L, tops, flat, axes }, spots, air = false) {
  const at = (x, z) => x + W * z, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L, same = (p, q) => abs(p - q) < 0.01, cx = (W - 1) / 2, cz = (L - 1) / 2, sx = axes.includes('x'), sz = axes.includes('z');
  // (off the blocks' middles only where the plan mirrors about such a place)
  const all = new Map(); for (const s of spots) for (const [x, z] of [[s.x, s.z], ...(sx ? [[cx, s.z]] : []), ...(sz ? [[s.x, cz]] : []), ...(sx && sz ? [[cx, cz]] : [])]) {
    const X = sx && same(x, cx) ? x : floor(x + (x > cx ? 0 : 0.5)), Z = sz && same(z, cz) ? z : floor(z + (z > cz ? 0 : 0.5)), on = (sx && same(X, cx) ? 1 : 0) + (sz && same(Z, cz) ? 1 : 0), rank = s.rank * (1 + 0.3 * on), key = X + ',' + Z;
    if (!all.has(key) || all.get(key).rank < rank) all.set(key, { X, Z, rank });
  }
  const disc = (x, z, r, f) => { for (let c = ceil(z - r); c <= z + r; c++) for (let a = ceil(x - r); a <= x + r; a++) if (hypot(a - x, c - z) <= r) { if (!f(a, c)) return false; } return true; };
  let best = null;
  for (const { X, Z, rank } of all.values()) {
    if (!inb(round(X), round(Z))) continue;
    const mu = sx && same(X, cx), mv = sz && same(Z, cz), images = [[false, false], ...(sx && !mu ? [[true, false]] : []), ...(sz && !mv ? [[false, true]] : []), ...(sx && !mu && sz && !mv ? [[true, true]] : [])];
    const shared = rank / sqrt(images.length), y0 = tops[at(round(X), round(Z))]; if (!air && y0 < 0) continue;
    for (let a = floor(min(W, L) / 2); a >= NEAR; a--) {
      const { fc, st, spread } = starFor(a, [X % 1 !== 0, Z % 1 !== 0], axes.length > 0), { k } = st; if (k < LEAST) break; if (best && k * shared <= best.score) break;
      if (X - spread.u < 0 || X + spread.u > W - 1 || Z - spread.v < 0 || Z + spread.v > L - 1) continue;
      const w = 2.4 * k, all = spread.feet.flatMap(([u, v]) => [[u, v], [u, -v], [-u, v], [-u, -v]]), reach = max(...spread.feet.flat()) + w, wide = max(spread.u, spread.v) + 2;
      if (images.some(([ix, iz]) => (!ix || abs(X - cx) < wide) && (!iz || abs(Z - cz) < wide) && (ix || iz))) continue;
      const y = air ? max(...all.map(([u, v]) => tops[at(round(X + u), round(Z + v))])) : y0; if (y < 1) continue;
      // the beam's collar: one level, which the claws' roofs may be up to 8 below
      if (!air && !disc(X, Z, max(3, 4.5 * k) + 1, (x, z) => inb(x, z) && tops[at(x, z)] === y && flat(x, z, true))) continue;
      let ok = true; for (const [u, v] of all) if (ok) { let n = 0, bad = 0; ok = disc(X + u, Z + v, w, (x, z) => { n++; if (!inb(x, z) || tops[at(x, z)] < y - 8 || tops[at(x, z)] > y + 1) return false; if (tops[at(x, z)] > y || !flat(x, z)) bad++; return true; }) && bad <= n * 0.12; }
      if (!ok) continue;
      // nothing taller between its feet, or under the bow of its arms
      for (let z = ceil(Z - reach * 1.35); ok && z <= Z + reach * 1.35; z++) for (let x = ceil(X - reach * 1.35); x <= X + reach * 1.35; x++) if (inb(x, z) && tops[at(x, z)] > y + (abs(x - X) <= reach && abs(z - Z) <= reach ? 2 : 3 + 5 * k)) { ok = false; break; }
      if (!ok) continue;
      const mid = (fc.len - 1) / 2, vid = (fc.wide - 1) / 2;
      const R = max(3, 4.5 * k) + 1;
      best = { score: k * shared, st, fc, y, air, ground: air && disc(X, Z, R, (x, z) => inb(x, z) && tops[at(x, z)] < 0), x: X, z: Z, cells: images.map(([ix, iz]) => (u, v) => { const x = X + u - mid, z = Z + v - vid; return [ix ? W - 1 - x : x, iz ? L - 1 - z : z]; }) }; break;
    }
  }
  return best;
}
