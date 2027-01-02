// Where a giga structure stands on a base without a machine hall: the largest place among its roofs where a captive star's beam comes down on a flat
// roof and all four of its claws stand on one, with nothing taller in their way. Looked for in what is built, so it works for any layout. And the other
// places one can stand (giga.js PLACES): the largest level roof, the top of the tallest part, open ground inside the base. The star itself
// is hallworks.js's (starOf, layStar), which wants a hall: frameFor gives it one that is only a place. Plain JavaScript, no browser APIs: the in-game mod
// runs it too.
import { DOOR, FLOOR, GROUND, STYLES, WALL } from './layout.js';
import { featureOf, spreadOf, starOf } from './hallworks.js';

const { abs, ceil, floor, hypot, max, min, round, sqrt } = Math;
// (a pyramid's faces and a tomb's earth have no roof for it)
// (nor have cottages and wizard towers ever one wide enough)
export const starFits = S => { const s = STYLES[S.style] || {}; return !s.factory && !s.pyramid && !s.tomb && !s.necropolis && !['tower', 'village', 'suburb'].includes(S.style); };
export const starOn = S => starFits(S) && featureOf(S) === 'star';
// the smallest it is worth building, and how far its claws then stand from its middle
const LEAST = 0.48, NEAR = 9;
// a place for claws about `a` blocks from the middle each way. even: the middle lies between two blocks, along and across; lean: how much further along than across they stand
export function frameFor(a, [eu, ev], mirrored, lean = 0) {
  const odd = (n, e) => { const r = max(7, round(n)); return r % 2 === (e ? 0 : 1) ? r : r + 1; }, wide = odd(1.4 * a, ev), len = odd(1.4 * a, eu), d = 2 * (a - wide / 2 - 1), mid = (len - 1) / 2;
  return { wide, len, d, ends: [mid - 1.7 * a - max(0, lean), mid + 1.7 * a + max(0, lean)], lean, shut: true, both: mirrored || eu, mirrored, pads: [], frames: [], gw: 0, a: 0, c: -1 };
}
const made = new Map(), starFor = (a, even, mirrored, lean = 0) => { const key = (((a * 2 + even[0]) * 2 + even[1]) * 2 + mirrored) * 256 + lean + 128; let q = made.get(key); if (!q) { const fc = frameFor(a, even, mirrored, lean); const st = starOf(fc, 0, null, 0); made.set(key, q = { fc, st, spread: spreadOf(st) }); } return q; };
// how high the largest one a plot could have stands over its roof
export const starRoom = (W, L) => { let top = 0; for (let a = NEAR; a <= min(W, L) / 2; a += 1) top = max(top, starFor(a, [false, false], false).st.top); return top; };

// tops: over each cell, the highest layer with something in it (-1: nothing but ground); flat(x, z): that is a whole block of a building's roof;
// spots: [{ x, z (the middle of a room, in blocks, halves too), rank }]; axes: what the plan mirrors on.
// Gives { st, fc, y (the layer of the roof its claws stand on), lift (how much higher the roof its beam comes down on is), air (it hangs over a street or a yard, its claws on the buildings round it; ground: with room there for its beam to come down), cells: [the place of (u, v) on the plot, for it and each of its images] } or null
export function starSite(site) {
  // (over the middle of a room, or else anywhere on the roofs; or over open ground, where that leaves room for a much larger one)
  const { W, L, tops } = site, all = []; for (let z = NEAR; z < L - NEAR; z++) for (let x = NEAR; x < W - NEAR; x++) if ((x + z) % 2 === 0) all.push({ x, z, rank: 1 - 0.3 * hypot(x - (W - 1) / 2, z - (L - 1) / 2) / max(W, L) });
  const roofs = all.filter(q => tops[q.x + W * q.z] > 0), open = [{ x: (W - 1) / 2, z: (L - 1) / 2, rank: 1 }, ...all];
  // (only where nothing else is found may a claw stand over a step in the roofs)
  for (const loose of [false, true]) {
    const over = find(site, site.spots, { loose }) || find(site, roofs, { loose }), air = find(site, open, { air: true, loose, above: over ? over.score * 1.7 : 0 });
    if (over || air) return air || over;
  }
  return null;
}
// How far from the middle of a room a claw of `w` blocks stands at (x, z): 0: in the middle of one, or in a large one with more than its own width free all round; 1: at a wall or in none
function offMiddle(rooms, x, z, w) {
  let best = 1; for (const { x: X, z: Z, hw, hd } of rooms) { const a = max(0, hw - 3 * w), b = max(0, hd - 3 * w), c = max((abs(x - X) - a) / (hw - a), (abs(z - Z) - b) / (hd - b)); if (c < best) best = max(0, c); }
  return best;
}
// (a smaller star with its claws in the middle of four rooms is better than a larger one with them at the walls; and one that stands on four roofs as high as each other)
const OFF = 0.5, UNEVEN = 0.3;
function find({ W, L, tops, flat, axes, spots: known }, spots, { air = false, loose = false, above = 0 } = {}) {
  const rooms = [...new Map(known.filter(s => s.hw).map(s => [[s.x, s.z, s.hw, s.hd].join(), s])).values()], near = new Array(W * L);
  // (the room whose middle is nearest a cell)
  const nearest = (x, z) => { if (!inb(x, z)) return null; const i = at(x, z); if (near[i] === undefined) { let d = 1e9; near[i] = null; for (const r of rooms) { const q = hypot(r.x - x, r.z - z); if (q < d) { d = q; near[i] = r; } } } return near[i]; };
  const at = (x, z) => x + W * z, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L, same = (p, q) => abs(p - q) < 0.01, cx = (W - 1) / 2, cz = (L - 1) / 2, sx = axes.includes('x'), sz = axes.includes('z');
  const roof = (x, z) => inb(round(x), round(z)) && tops[at(round(x), round(z))] > 0, stand = (x, z, u, v) => roof(x + u, z + v) && roof(x - u, z + v) && roof(x + u, z - v) && roof(x - u, z - v);
  // (off the blocks' middles only where the plan mirrors about such a place)
  const all = new Map(); for (const s of spots) for (const [x, z] of [[s.x, s.z], ...(sx ? [[cx, s.z]] : []), ...(sz ? [[s.x, cz]] : []), ...(sx && sz ? [[cx, cz]] : [])]) {
    const X = sx && same(x, cx) ? x : floor(x + (x > cx ? 0 : 0.5)), Z = sz && same(z, cz) ? z : floor(z + (z > cz ? 0 : 0.5)), on = (sx && same(X, cx) ? 1 : 0) + (sz && same(Z, cz) ? 1 : 0), rank = s.rank * (1 + 0.3 * on), key = X + ',' + Z;
    if (!all.has(key) || all.get(key).rank < rank) all.set(key, { X, Z, rank });
  }
  const disc = (x, z, r, f) => { for (let c = ceil(z - r); c <= z + r; c++) for (let a = ceil(x - r); a <= x + r; a++) if (hypot(a - x, c - z) <= r) { if (!f(a, c)) return false; } return true; };
  let best = null, least = above;
  for (const { X, Z, rank } of [...all.values()].sort((p, q) => q.rank - p.rank)) {
    if (!inb(round(X), round(Z))) continue;
    const mu = sx && same(X, cx), mv = sz && same(Z, cz), images = [[false, false], ...(sx && !mu ? [[true, false]] : []), ...(sz && !mv ? [[false, true]] : []), ...(sx && !mu && sz && !mv ? [[true, true]] : [])];
    const shared = rank / sqrt(images.length), y0 = tops[at(round(X), round(Z))]; if (!air && y0 < 0) continue;
    sizes: for (let a = floor(min(W, L) / 2); a >= NEAR; a--) for (let turn = 0, lean = 0; turn < 2; turn++) {
      const even = [X % 1 !== 0, Z % 1 !== 0], plain = starFor(a, even, axes.length > 0);
      if (!turn) { if (plain.st.k < LEAST || plain.st.k * shared <= least) break sizes; }
      else {
        // (the rooms round it further apart one way than the other: its claws lean out as far, within reason)
        const [u, v] = plain.spread.feet[0]; let sum = 0, n = 0; for (const su of [-1, 1]) for (const sv of [-1, 1]) { const r = nearest(round(X + su * u), round(Z + sv * v)); if (r) { sum += su * (r.x - X) - sv * (r.z - Z); n++; } }
        lean = n ? max(-round(2.5 * plain.st.k), min(round(2.5 * plain.st.k), round(sum / n - u + v))) : 0; if (!lean || !stand(X, Z, u + lean, v)) continue;
      }
      const { fc, st, spread } = lean ? starFor(a, even, axes.length > 0, lean) : plain, { k } = st, [fu, fv] = spread.feet[0]; if (k < LEAST) continue;
      if (X - spread.u < 0 || X + spread.u > W - 1 || Z - spread.v < 0 || Z + spread.v > L - 1) continue;
      if (!stand(X, Z, fu, fv)) continue;
      const off = [-1, 1].reduce((n, su) => n + offMiddle(rooms, X + su * fu, Z + fv, 2.4 * k) + offMiddle(rooms, X + su * fu, Z - fv, 2.4 * k), 0) / 4, good = k * shared * (1 - OFF * off); if (good <= least) continue;
      const w = 2.4 * k, all = spread.feet.flatMap(([u, v]) => [[u, v], [u, -v], [-u, v], [-u, -v]]), reach = max(...spread.feet.flat()) + w, wide = max(spread.u, spread.v) + 2;
      if (images.some(([ix, iz]) => (!ix || abs(X - cx) < wide) && (!iz || abs(Z - cz) < wide) && (ix || iz))) continue;
      const levels = all.map(([u, v]) => tops[at(round(X + u), round(Z + v))]), y = max(...levels), lift = air ? 0 : y0 - y, score = good * (1 - UNEVEN * levels.filter(q => q < y).length / levels.length); if (y < 1 || score <= least) continue;
      // the beam's collar: one level, somewhat higher or lower than the claws'
      if (lift < -6 || lift > min(8, 5 * k)) continue;
      if (!air && !disc(X, Z, max(3, 4.5 * k) + 1, (x, z) => inb(x, z) && tops[at(x, z)] === y0 && flat(x, z, true))) continue;
      let ok = true; all.forEach(([u, v], i) => { if (!ok) return; let n = 0, bad = 0; ok = disc(X + u, Z + v, w, (x, z) => { n++; if (!inb(x, z) || tops[at(x, z)] < y - 8 || tops[at(x, z)] > y + 1) return false; if ((loose ? tops[at(x, z)] > y : tops[at(x, z)] !== levels[i]) || !flat(x, z)) bad++; return true; }) && bad <= n * 0.12; });
      if (!ok) continue;
      // nothing taller between its feet, or under the bow of its arms
      for (let z = ceil(Z - reach * 1.35); ok && z <= Z + reach * 1.35; z++) for (let x = ceil(X - reach * 1.35); x <= X + reach * 1.35; x++) if (inb(x, z) && tops[at(x, z)] > y + (abs(x - X) <= reach && abs(z - Z) <= reach ? max(2, lift + 2) : 3 + 5 * k)) { ok = false; break; }
      if (!ok) continue;
      const mid = (fc.len - 1) / 2, vid = (fc.wide - 1) / 2;
      const R = max(3, 4.5 * k) + 1;
      least = score; best = { score, st, fc, y, lift, air, ground: air && disc(X, Z, R, (x, z) => inb(x, z) && tops[at(x, z)] < 0), x: X, z: Z, cells: images.map(([ix, iz]) => (u, v) => { const x = X + u - mid, z = Z + v - vid; return [ix ? W - 1 - x : x, iz ? L - 1 - z : z]; }) };
    }
  }
  return best;
}

// ---------------------------------------------------------------- the places a giga structure can stand (giga.js PLACES)
// What is built, as the finders below ask about it. tops: over each cell, the highest layer with something in it (-1: nothing but ground; H: a monument
// stands there); here: a building's cell; flat(x, z, any): the top there is a whole block of a building's roof (any: a lamp too); spots: the middle of
// each room (hw, hd: half its size); road: ground that has to stay open; box: the box of all the buildings
export function siteOf({ W, L, H, F, vox, pal, lays }) {
  const A = W * L, tops = new Int16Array(A).fill(-1), here = new Uint8Array(A), road = new Uint8Array(A); let x0 = W, z0 = L, x1 = -1, z1 = -1;
  for (const l of lays) for (let i = 0; i < A; i++) if (l.type[i] === FLOOR || l.type[i] === WALL || l.type[i] === DOOR) { here[i] = 1; const x = i % W, z = i / W | 0; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
  for (let i = 0; i < A; i++) for (let y = H - 1; y > F; y--) if (vox[i + A * y]) { tops[i] = y; break; }
  for (const m of lays.monuments || []) for (let z = m.z; z < m.z + m.n; z++) for (let x = m.x; x < m.x + m.n; x++) if (x >= 0 && z >= 0 && x < W && z < L) tops[x + W * z] = H;
  const g = lays[0].ground; if (g) for (let i = 0; i < A; i++) if (g[i] === GROUND.ROAD || g[i] === GROUND.LINE) road[i] = 1;
  const flat = (x, z, any) => { const i = x + W * z, p = here[i] && tops[i] > 0 && tops[i] < H && pal[vox[i + A * tops[i]]]; return !!p && p.shape == null && (any || !(p.flags & 1)); };
  // (over the core if it can be, or a campus's great hall)
  const spots = [{ x: (W - 1) / 2, z: (L - 1) / 2, rank: 1 }]; for (const l of new Set(lays)) for (const s of l.spaces) if (s.box && s.area > 0) spots.push({ x: (s.box.x0 + s.box.x1) / 2, z: (s.box.z0 + s.box.z1) / 2, ...(s.kind === 'corridor' ? {} : { hw: (s.box.x1 - s.box.x0 + 1) / 2, hd: (s.box.z1 - s.box.z0 + 1) / 2 }), rank: s.kind === 'hub' || /Factory Hall/.test(s.name) ? 1.35 : s.kind === 'corridor' ? 0.9 : 1 });
  return { W, L, H, F, tops, here, flat, spots, road, box: { x0, z0, x1, z1 } };
}
// How far each cell is from the nearest one that is not good, or from the plot's edge: never more than it truly is, and at most a tenth less
export function clearance(W, L, good) {
  const d = new Float32Array(W * L), D = Math.SQRT2, far = W + L;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) { const i = x + W * z; d[i] = !good[i] ? 0 : min(far, x + 1, z + 1, x > 0 ? d[i - 1] + 1 : 1, z > 0 ? d[i - W] + 1 : 1, x > 0 && z > 0 ? d[i - W - 1] + D : 1, x < W - 1 && z > 0 ? d[i - W + 1] + D : 1); }
  for (let z = L - 1; z >= 0; z--) for (let x = W - 1; x >= 0; x--) { const i = x + W * z; if (d[i]) d[i] = min(d[i], W - x, L - z, x < W - 1 ? d[i + 1] + 1 : 1, z < L - 1 ? d[i + W] + 1 : 1, x < W - 1 && z < L - 1 ? d[i + W + 1] + D : 1, x > 0 && z < L - 1 ? d[i + W - 1] + D : 1); }
  // (steps along the grid and its diagonals are up to 8% longer than the straight line)
  for (let i = 0; i < W * L; i++) d[i] = max(0, d[i] * 0.92 - 0.5);
  return d;
}
// The largest round place among the good cells, at least `least` in radius: { x, z (its middle; on a mirror line of an even plot, between two blocks), r,
// images: [[mirrored in x, in z]] (itself first, then its images on a mirrored plan, which it stands clear of) }, or null. rank(x, z): how much a place is liked
export function largest({ W, L, axes = [] }, good, least, rank = (x, z) => 1 - 0.3 * hypot(x - (W - 1) / 2, z - (L - 1) / 2) / max(W, L)) {
  const d = clearance(W, L, good), cx = (W - 1) / 2, cz = (L - 1) / 2, sx = axes.includes('x'), sz = axes.includes('z'); let best = null;
  // (on a mirror line the middle is the line itself: half a block off the cells' on an even plot)
  const along = (v, c, s) => !s ? [v, 0, 1] : abs(v - c) < 0.75 ? [c, abs(v - c), 1] : [v, 0, 2];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const c = d[x + W * z]; if (c < least) continue;
    const [X, ox, nx] = along(x, cx, sx), [Z, oz, nz] = along(z, cz, sz), r = min(c - hypot(ox, oz), nx > 1 ? abs(X - cx) - 1 : Infinity, nz > 1 ? abs(Z - cz) - 1 : Infinity); if (r < least) continue;
    const score = r * rank(X, Z) / sqrt(nx * nz); if (!best || score > best.score) best = { x: X, z: Z, r, score, images: [[false, false], ...(nx > 1 ? [[true, false]] : []), ...(nz > 1 ? [[false, true]] : []), ...(nx > 1 && nz > 1 ? [[true, true]] : [])] };
  }
  return best;
}
// Roofs: the largest round place on flat roof all of one level: { x, z, r, y (the roof's layer), images }
export function roofSite(site, least = 5) {
  const { W, L, tops, flat } = site, A = W * L, level = new Int16Array(A).fill(-1), seen = new Map();
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (flat(x, z)) { const i = x + W * z; level[i] = tops[i]; seen.set(tops[i], (seen.get(tops[i]) || 0) + 1); }
  let best = null; const good = new Uint8Array(A);
  for (const [y, n] of seen) { if (n < 3 * least * least) continue; for (let i = 0; i < A; i++) good[i] = level[i] === y ? 1 : 0; const q = largest(site, good, least); if (q && (!best || q.score > best.score)) best = { ...q, y }; }
  return best;
}
// Crown and apex: the top of the tallest part of a base, a tower's roof or a pyramid's tip: { x, z, y (its highest layer), r (how wide the part under it is,
// out to where it drops away), twins: [[x, z]] (the middles of others as tall, as on a mirrored plan) }
export function peakSite(site) {
  const { W, L, H, tops, here } = site, A = W * L; let top = -1; for (let i = 0; i < A; i++) if (here[i] && tops[i] < H) top = max(top, tops[i]);
  if (top < 1) return null;
  // each part that reaches the top, as one piece
  const mark = new Uint8Array(A), parts = [], cx = (W - 1) / 2, cz = (L - 1) / 2;
  for (let i = 0; i < A; i++) if (here[i] && tops[i] >= top - 1 && tops[i] < H && !mark[i]) {
    const stack = [i]; let x0 = W, z0 = L, x1 = -1, z1 = -1; mark[i] = 1;
    while (stack.length) { const j = stack.pop(), x = j % W, z = j / W | 0; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); for (let c = max(0, z - 1); c <= min(L - 1, z + 1); c++) for (let a = max(0, x - 1); a <= min(W - 1, x + 1); a++) { const k = a + W * c; if (!mark[k] && here[k] && tops[k] >= top - 1 && tops[k] < H) { mark[k] = 1; stack.push(k); } } }
    parts.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2 });
  }
  parts.sort((p, q) => hypot(p.x - cx, p.z - cz) - hypot(q.x - cx, q.z - cz) || p.z - q.z || p.x - q.x);
  // (under a roof as steep as three up for two along, and no further than where it drops away)
  const { x, z } = parts[0], under = r => { for (let c = ceil(z - r); c <= z + r; c++) for (let a = ceil(x - r); a <= x + r; a++) { const q = hypot(a - x, c - z); if (q > r) continue; if (a < 0 || c < 0 || a >= W || c >= L || !here[a + W * c] || tops[a + W * c] < top - 3 - 1.5 * q) return false; } return true; };
  let r = 0.5; while (r < min(W, L) / 2 && under(r + 0.5)) r += 0.5;
  return { x, z, y: top, r, twins: parts.slice(1).map(p => [p.x, p.z]) };
}
// Open ground: the largest round place inside the base with nothing built on it and no road through it: { x, z, r, images }
export function openSite(site, least = 6) {
  const { W, L, tops, road, box } = site, good = new Uint8Array(W * L);
  for (let z = box.z0; z <= box.z1; z++) for (let x = box.x0; x <= box.x1; x++) { const i = x + W * z; if (tops[i] < 0 && !road[i]) good[i] = 1; }
  return largest(site, good, least);
}
