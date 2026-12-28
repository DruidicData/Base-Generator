// The design of a large courtyard (yards.js, from GRAND blocks across both ways): one composition over all of it, in place of the same
// small one again and again. Avenues run in from the middle of each side to a round centre; a walk goes round it, half way out; and
// that leaves a garden of one kind in the corners, a second along the two ends, a third along the two sides, and beds round the centre.
// Everything is given for one quarter and laid in all four, so it reads the same from every end. Plain JavaScript: the mod runs it too.
const { abs, hypot, max, min, floor, round, sin, sqrt, PI, atan2, ceil } = Math;
export const GRAND = 30;

// t: yardDesign's own tools. (x0, z0)..(x1, z1): the plot
export function grandYard(t, look, x0, z0, x1, z1) {
  const { inner, lay, block, over, free, tree, small, lamp, sow, out, high, pave } = t, su = x1 - x0, sv = z1 - z0, A = su / 2, B = sv / 2, m = min(A, B);
  const four = (i, j) => { const list = []; for (const x of i === su - i ? [x0 + i] : [x0 + i, x1 - i]) for (const z of j === sv - j ? [z0 + j] : [z0 + j, z1 - j]) list.push([x, z]); return list; };
  const all = (i, j, f) => { for (const [x, z] of four(i, j)) if (inner(x, z)) f(x, z); };
  const ground = (i, j, part) => all(i, j, (x, z) => lay(x, z, part));
  const put = (i, j, y, part) => { if (y <= high) all(i, j, (x, z) => { if (y > 1 || free([[x, z]])) block(x, y, z, part); }); };
  const hang = (i, j, y, part) => { if (y <= high) all(i, j, (x, z) => over(x, y, z, part)); };
  const hedge = (i, j, h = 1) => { for (let y = 1; y <= h; y++) put(i, j, y, 'yardLeaf'); };
  const flower = (i, j, n) => all(i, j, (x, z) => { lay(x, z, 'green'); sow(x, 1, z, 'flowers', n); });
  // a small roll for a place, the same in all four quarters
  const roll = (i, j) => { let h = Math.imul(i + 3, 73856093) ^ Math.imul(j + 5, 19349663); h = Math.imul(h ^ h >>> 15, 2246822519); return (h ^ h >>> 13) >>> 0; };
  // a clipped cone, and a great tree with a wide crown
  const cone = (i, j) => { if (high < 6) { hedge(i, j, 2); return; } ground(i, j, 'green'); for (let y = 1; y <= 5; y++) { const r = y < 2 ? 1 : y < 4 ? 1 : 0; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (!(y === 3 && a && b)) (y === 1 ? put : hang)(i + a, j + b, y, 'yardLeaf'); } };
  const great = (i, j) => {
    if (high < 11) { all(i, j, (x, z) => tree(x, z, 5)); return; }
    if (!four(i, j).every(q => free([q]))) return;
    ground(i, j, 'green'); for (let y = 1; y <= 7; y++) put(i, j, y, 'yardLog');
    for (let y = 5; y <= 10; y++) { const r = [2.3, 3.7, 4.2, 3.6, 2.7, 1.4][y - 5]; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const d = hypot(a, b); if (d > r || d > r - 0.8 && roll(i + a * 7 + y, j + b * 5) % 4 === 0 || !a && !b && y < 8) continue; hang(i + a, j + b, y, 'yardLeaf'); } }
  };
  // ---- the lines everything keeps to
  const aw = look === 'water' ? 4 : 2, Rc = round(max(6, min(13, m * 0.36))), ring = Rc + 2.5;
  const ca = floor((A - aw) * 0.45), cb = floor((B - aw) * 0.45), iA = ceil(A - aw) - 1, jB = ceil(B - aw) - 1;      // corners ca by cb; the last cells before the avenues
  const P = i => abs(A - i), Q = j => abs(B - j), PATH = look === 'garden' ? 'path' : pave;
  const zones = { corner: [0, ca - 1, 0, cb - 1], end: [ca + 2, iA, 0, cb - 1], side: [0, ca - 1, cb + 2, jB] };
  for (let i = 0; i <= floor(A); i++) for (let j = 0; j <= floor(B); j++) {
    const r = hypot(P(i), Q(j)), walk = i >= ca && i < ca + 2 || j >= cb && j < cb + 2;
    if (r <= ring || P(i) <= aw || Q(j) <= aw || walk) { ground(i, j, PATH); continue; }
    if (i < ca + 2 || j < cb + 2) continue;
    // the beds round the centre: arcs of flowers behind a low hedge, then grass
    const e = r - ring, edge = i === ca + 2 || j === cb + 2 || i === iA || j === jB;
    ground(i, j, 'green');
    if (e <= 1.2 || edge && e > 1.2) { if (look !== 'monument' || e <= 1.2) hedge(i, j); }
    else if (e < 5.2) flower(i, j, 1 + floor((e - 1.2) / 1.35)); 
    else if ((i - ca) % 6 === 5 && (j - cb) % 6 === 5 && i < iA - 1 && j < jB - 1) (roll(i, j) % 2 ? all(i, j, (x, z) => tree(x, z, 5)) : cone(i, j));
  }
  const each = ([i0, i1, j0, j1], f) => { for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) f(i, j, i - i0, j - j0, min(i - i0, i1 - i, j - j0, j1 - j)); };
  const size = ([i0, i1, j0, j1]) => [i1 - i0 + 1, j1 - j0 + 1];
  const mid = ([i0, i1, j0, j1]) => [(i0 + i1) >> 1, (j0 + j1) >> 1];
  const pool = (z, inside, wide = 0) => {                       // water where inside says, one pool in each quarter, with a coping round it
    const [mi, mj] = mid(z), list = [[], [], [], []], wet = new Set();
    each(z, (i, j) => { if (inside(i, j)) wet.add(`${i},${j}`); });
    each(z, (i, j) => {
      if (wet.has(`${i},${j}`)) { const q = four(i, j); if (q.length === 4) q.forEach((c, k) => { if (inner(...c)) list[k].push(c); }); }
      else if ([-1, 0, 1].some(a => [-1, 0, 1].some(b => wet.has(`${i + a},${j + b}`)))) ground(i, j, 'base');
    });
    four(mi, mj).forEach(([x, y], k) => { if (list[k]?.length > 3) out.pools.push({ cells: list[k], middle: [x, y, x, y], wide }); });
  };

  // ---- kinds of garden
  // a maze: hedges 2 high one inside the other, each open on the other side from the last, with a bar across the walk beside each opening; a great tree in the middle
  const maze = z => {
    const [n, k] = size(z), rings = floor((min(n, k) - 5) / 4);
    if (rings < 1) { bedded(z); return; }
    each(z, (i, j, u, v, e) => {
      if (e >= 2 * rings) { ground(i, j, 'green'); if (e === 2 * rings) hedge(i, j); else flower(i, j, e % 3); return; }
      ground(i, j, 'path');
      const out = (e >> 1) % 2 === 0, opening = out ? u === n - 1 - e && v === (k >> 1) || v === k - 1 - e && u === (n >> 1) : u === e && v === (k >> 1) - 1;
      if (e % 2 === 0) { if (opening) return; hedge(i, j, 2); }
      else if (out ? u === n - 1 - e && v === (k >> 1) + 2 : u === e && v === (k >> 1) + 1) hedge(i, j, 2);
    });
    great(...mid(z));
  };
  // a plain bed for a small place: a hedge round rows of flowers, and a tree
  const bedded = z => { const [i, j] = mid(z), [n, k] = size(z); if (n < 3 || k < 3) { each(z, (a, b) => flower(a, b, 1)); return; } ground(i, j, 'green'); all(i, j, (x, q) => tree(x, q, 5)); each(z, (a, b, u, v, e) => { ground(a, b, 'green'); if (!e) hedge(a, b); else flower(a, b, e); }); };
  // a flower garden: waves of colour along it, with clipped cones between them. long: along x
  const waves = (z, long) => {
    const [n, k] = size(z), [N, K] = long ? [n, k] : [k, n];
    if (min(n, k) < 6) { bedded(z); return; }
    const top = Math.max(1, round(N / 7));
    for (let c = 0; c < top; c++) { const u = floor((2 * c + 1) * N / (2 * top)), v = c % 2 ? K - 3 : 2; if (u > 1 && u < N - 2) cone(z[0] + (long ? u : v), z[2] + (long ? v : u)); }
    each(z, (i, j, u, v, e) => { ground(i, j, 'green'); if (!e) { hedge(i, j); return; } const [a, b] = long ? [u, v] : [v, u], w = b + 1.6 * sin(a / N * 2 * PI * max(1, round(N / 14))); flower(i, j, floor((w + 4) / 2) % 4); });
  };
  // an orchard: trees of different heights scattered over the grass, round a pond with an uneven bank, and a way to it in stepping stones
  const orchard = z => {
    const [n, k] = size(z), [mi, mj] = mid(z), a = n * 0.27, b = k * 0.27, big = min(n, k) >= 9;
    const shore = (i, j) => { const x = i - mi, y = j - mj; return hypot(x / a, y / b) + 0.13 * sin(3 * atan2(y, x) + 1) + 0.08 * sin(5 * atan2(y, x)); };
    each(z, (i, j) => ground(i, j, 'green'));
    if (big) { pool(z, (i, j) => shore(i, j) < 0.92); each(z, (i, j) => { const s = shore(i, j); if (s >= 0.92 && s < 1.5 && roll(i, j) % 3 === 0 && ![-1, 0, 1].some(p => [-1, 0, 1].some(q => shore(i + p, j + q) < 0.92))) flower(i, j, roll(i, j) % 4); }); }
    const set = [];
    each(z, (i, j, u, v, e) => { if (e < 1 || big && shore(i, j) < 1.45 || roll(i, j) % 5 || set.some(([p, q]) => hypot(p - i, q - j) < 4.6)) return; set.push([i, j]); all(i, j, (x, y) => tree(x, y, 4 + roll(j, i) % 4)); });
    each(z, (i, j, u, v, e) => { if (roll(i + 9, j) % 11 === 0 && (!big || shore(i, j) > 1.5)) flower(i, j, 1 + roll(i, j) % 3); });
  };
  // a pool with an island and a tree on it
  const island = z => {
    const [n, k] = size(z), [mi, mj] = mid(z); if (min(n, k) < 7) { bedded(z); return; }
    const c = min(n, k) >= 11 ? 2 : 1, land = (i, j) => abs(i - mi) <= c && abs(j - mj) <= c;
    pool(z, (i, j) => { const e = min(i - z[0], z[1] - i, j - z[2], z[3] - j); return e >= 2 && !(abs(i - mi) <= c && abs(j - mj) <= c); });
    each(z, (i, j, u, v, e) => { if (land(i, j)) { ground(i, j, 'green'); } else if (e === 0) { ground(i, j, 'green'); hedge(i, j); } });
    if (c > 1) great(mi, mj); else all(mi, mj, (x, y) => small(x, y));
    each(z, (i, j) => { if (land(i, j)) flower(i, j, 2); });
  };
  // a little temple: columns under a beam and a stepped roof, with a tall stone in it
  const shrine = z => {
    const [n, k] = size(z), [mi, mj] = mid(z), s = min(4, (min(n, k) - 3) >> 1), h = min(6, high - 3);
    each(z, (i, j, u, v, e) => ground(i, j, e === 0 ? 'base' : (u + v) % 2 ? 'plaza' : pave));
    if (s < 2 || h < 4) { bedded(z); return; }
    each(z, (i, j) => {
      const e = max(abs(i - mi), abs(j - mj)); if (e > s) return;
      const o = s > 3 ? 2 : 1, stands = n => abs(n) === s || abs(n) === o;
      if (e === s && stands(i - mi) && stands(j - mj)) { put(i, j, 1, 'base'); for (let y = 2; y < h; y++) put(i, j, y, 'pillar'); }
      if (e >= s - 1) hang(i, j, h, 'base');
      if (e === s - 1 || e === s - 2) hang(i, j, h + 1, 'base');
      if (e <= s - 2) hang(i, j, h + 2, e || s > 2 ? 'base' : 'bar');
      if (e <= s - 3) hang(i, j, h + 3, e ? 'base' : 'bar');
    });
    put(mi, mj, 1, 'base'); put(mi, mj, 2, 'pillar'); put(mi, mj, 3, 'bar');
    each(z, (i, j, u, v, e) => { if (e === 1 && (u === 1 || u === n - 2) && (v === 1 || v === k - 2) && s + 2 <= (min(n, k) >> 1)) cone(i, j); });
  };
  // rows of columns, tall and short in turn, with a light on each, over chequered stone
  const columns = z => { const [n, k] = size(z); each(z, (i, j, u, v, e) => { ground(i, j, e === 0 ? 'base' : ((u >> 1) + (v >> 1)) % 2 ? 'plaza' : pave); if (e >= 1 && u % 4 === 2 && v % 4 === 2 && u < n - 1 && v < k - 1) { const tall = min(high - 1, (u + v) % 8 === 4 ? 3 : 6); put(i, j, 1, 'base'); for (let y = 2; y < tall; y++) put(i, j, y, 'pillar'); put(i, j, tall, 'bar'); } }); };
  // sunken beds in a frame of stone, one in another
  const terraces = z => each(z, (i, j, u, v, e) => { if (e % 4 === 3) { ground(i, j, 'base'); put(i, j, 1, 'base'); } else if (e % 4 === 1 || e % 4 === 2) flower(i, j, e >> 2 & 3); else ground(i, j, e ? pave : 'base'); });
  // raised beds of crops, 3 wide, each under its own lamps
  const crops = (z, long) => {
    const [n, k] = size(z), [N, K] = long ? [n, k] : [k, n], tall = min(4, high), rows = floor((K + 2) / 5), off = (K - rows * 5 + 2) >> 1;
    each(z, (i, j, u, v) => {
      const [a, b] = long ? [u, v] : [v, u], w = (b - off + 5) % 5; ground(i, j, pave);
      if (b < off || b >= off + rows * 5 - 2 || w > 2) return;
      const tip = a === 0 || a === N - 1 || N > 14 && (a === (N >> 1) - 2 || a === (N >> 1) + 2), gap = N > 14 && abs(a - (N >> 1)) < 2;
      if (gap) return;
      put(i, j, 1, w !== 1 || tip ? 'frame' : 'green');
      if (w !== 1) return;
      if (tall >= 4) { if (tip) { put(i, j, 2, 'frame'); put(i, j, 3, 'frame'); } hang(i, j, 4, tip ? 'frame' : 'bar'); }
      if (!tip) { if (t.tiles) all(i, j, (x, y) => out.sown.push([x, 2, y, 'crop', floor((b - off) / 5)])); else hang(i, j, 2, 'yardLeaf'); }
    });
  };
  // a cooling pool in a frame, with a line of light round it and a glowing rod at each end
  const cooling = z => { const [n, k] = size(z), [mi, mj] = mid(z); if (min(n, k) < 7) { bedded(z); return; } each(z, (i, j, u, v, e) => ground(i, j, e === 0 ? 'base' : e === 1 ? 'light' : 'base')); pool(z, (i, j) => { const e = min(i - z[0], z[1] - i, j - z[2], z[3] - j); return e >= 3 && !(n >= k ? abs(i - mi) < 2 : abs(j - mj) < 2); });
    each(z, (i, j, u, v, e) => { if (e === 1 && (u === 1 || u === n - 2) && (v === 1 || v === k - 2)) { put(i, j, 1, 'frame'); for (let y = 2; y < min(6, high); y++) put(i, j, y, y === 4 ? 'bar' : 'frame'); } }); };

  // ---- which goes where
  const { corner, end, side } = zones;
  if (look === 'garden') { maze(corner); waves(end, true); orchard(side); }
  else if (look === 'water') { island(corner); waves(end, true); orchard(side); }
  else if (look === 'monument') { shrine(corner); terraces(end); columns(side); }
  else { crops(corner, su >= sv); cooling(end); waves(side, false); }

  // ---- the avenues: lamps along them, and an arch of leaves or stone over each where it meets the walk
  const line = (at, last, stop) => { const list = []; for (let i = 2; i < last - stop; i += 7) list.push(i); return list; };
  for (const i of line(0, A, ring + 1)) if (abs(i - ca) > 2) four(i, jB + 1).forEach(([x, z]) => lamp(x, z));
  for (const j of line(0, B, ring + 1)) if (abs(j - cb) > 2) four(iA + 1, j).forEach(([x, z]) => lamp(x, z));
  if (look === 'monument') { for (const j of line(0, B, ring + 1)) if (j + 3 < B - ring) for (const [x, z] of four(iA, j + 3)) if (inner(x, z)) { t.clear(x, z); if (free([[x, z]]) && high > 4) { block(x, 1, z, 'base'); block(x, 2, z, 'pillar'); block(x, 3, z, 'pillar'); block(x, 4, z, 'bar'); out.statues.push([x, z, 2 * x < x0 + x1 ? 'E' : 'W']); } } }
  if (look === 'water') {
    // (a long canal down the middle of each avenue, broken where the walk crosses it)
    const canal = (ew, a, b) => { if (b - a < 4) return; for (const far of [0, 1]) { const cells = []; for (let i = a; i <= b; i++) for (let w = -2; w <= 2; w++) { const c = ew ? [far ? x1 - i : x0 + i, (z0 + z1) / 2 + w] : [(x0 + x1) / 2 + w, far ? z1 - i : z0 + i]; if (Number.isInteger(c[0]) && Number.isInteger(c[1]) && abs(w) < 2) cells.push(c); }
      const half = (ew ? sv : su) % 2; if (half) { for (let i = a; i <= b; i++) for (const w of [-0.5, 0.5, -1.5, 1.5]) cells.push(ew ? [far ? x1 - i : x0 + i, (z0 + z1) / 2 + w] : [(x0 + x1) / 2 + w, far ? z1 - i : z0 + i]); }
      if (cells.every(([x, z]) => inner(x, z))) { out.pools.push({ cells, middle: [cells[0][0], cells[0][1], cells[0][0], cells[0][1]], wide: 0 }); const has = new Set(cells.map(q => q.join())); for (const [x, z] of cells) for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) if (!has.has(`${x + p},${z + q}`)) lay(x + p, z + q, 'base'); } } };
    canal(true, 3, ca - 2); canal(true, ca + 3, floor(A - ring - 2)); canal(false, 3, cb - 2); canal(false, cb + 3, floor(B - ring - 2));
  } else {
    const arch = (i, j, ew) => { const top = 4, part = look === 'garden' ? ['yardLog', 'yardLeaf'] : look === 'tech' ? ['frame', 'bar'] : ['pillar', 'base']; if (high < 6) return;
      for (const s of [aw + 1]) { const [a, b] = ew ? [i, ceil(B - s)] : [ceil(A - s), j]; if (min(a, b) < 0) return; all(a, b, (x, z) => t.clear(x, z)); for (let y = 1; y <= top; y++) put(a, b, y, part[0]); }
      const f = (n, c) => { for (let k = ceil(c - aw - 1); k <= floor(c); k++) { hang(...(ew ? [i, k] : [k, j]), top + 1, part[1]); if (c - k <= aw - 0.5) hang(...(ew ? [i, k] : [k, j]), top + 2, look === 'garden' ? 'yardLeaf' : part[0]); } }; f(0, ew ? B : A); };
    arch(0, 0, true); arch(0, 0, false); if (A - ca > ring + 6) arch(ca + 3, 0, true); if (B - cb > ring + 6) arch(0, cb + 3, false);
  }

  // ---- the centre
  const cells = []; for (let i = 0; i <= floor(A); i++) for (let j = 0; j <= floor(B); j++) if (hypot(P(i), Q(j)) <= ring) cells.push([i, j, hypot(P(i), Q(j))]);
  const quarters = (f, wide, one) => { const wet = [[], [], [], []], has = new Set(); for (const [i, j, r] of cells) if (f(i, j, r)) { has.add(`${i},${j}`); four(i, j).forEach((c, k) => { if (inner(...c)) wet[one ? 0 : k].push(c); }); }
    for (const [i, j] of cells) if (!has.has(`${i},${j}`) && [-1, 0, 1].some(a => [-1, 0, 1].some(b => has.has(`${i + a},${j + b}`)))) ground(i, j, 'base');
    for (const w of wet) if (w.length > 3) out.pools.push({ cells: w, middle: one ? [floor((x0 + x1) / 2), floor((z0 + z1) / 2), ceil((x0 + x1) / 2), ceil((z0 + z1) / 2)] : [...w[0], ...w[0]], wide, great: one && Rc >= 9 }); };
  const Ri = max(3, Rc - 4), rib = (i, j) => P(i) < 1 || Q(j) < 1 || abs(P(i) - Q(j)) < 0.8;
  // a dome over the middle: r0 wide, standing h up, open along the avenues below that
  const dome = (r0, h, rise, shell, skin) => { for (const [i, j, r] of cells) { if (r > r0 + 0.5) continue; const y = h + round(rise * sqrt(max(0, 1 - (r / (r0 + 0.5)) ** 2))), y2 = h + round(rise * sqrt(max(0, 1 - (min(r + 1, r0 + 0.5) / (r0 + 0.5)) ** 2))); for (let q = r > r0 - 0.5 ? h : min(y, y2 + 1); q <= y; q++) hang(i, j, q, r > r0 - 0.5 && q === h || rib(i, j) ? shell : skin); } };
  const posts = (r0, h, foot, shaft) => { const n = r0 < 5 ? 8 : 12; const seen = new Set(); for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * 2 * PI, i = round(A - abs(sin(a)) * r0 + 1e-6), j = round(B - abs(sin(a + PI / 2)) * r0 + 1e-6), q = `${i},${j}`; if (seen.has(q)) continue; seen.add(q); put(i, j, 1, foot); for (let y = 2; y <= h; y++) put(i, j, y, shaft); } };
  const piece = n => { const a = n + (n + su + 1) % 2, b = n + (n + sv + 1) % 2, px = (x0 + x1 - a + 1) / 2, pz = (z0 + z1 - b + 1) / 2; return { a, b, px, pz }; };
  if (look === 'garden') {
    // a round island with a domed pavilion, water all round it, and a way over the water from each avenue
    const h = 5, rise = min(round(Ri * 0.8), high - h - 1);
    quarters((i, j, r) => r <= Rc && r > Ri + 1 && P(i) > aw && Q(j) > aw, 0);
    for (const [i, j, r] of cells) if (r <= Ri + 1) ground(i, j, r > Ri ? 'base' : (P(i) < 1 || Q(j) < 1) ? 'plaza' : pave);
    if (rise > 0) { posts(Ri, h - 1, 'base', 'pillar'); dome(Ri, h, rise, 'base', 'yardLeaf'); }
    const { a, b, px, pz } = piece(Ri > 5 ? 5 : 3), tall = rise > 0 ? h : high; for (let x = px; x < px + a; x++) for (let z = pz; z < pz + b; z++) if (inner(x, z)) block(x, 1, z, 'base');
    for (const [x, z] of [[floor((x0 + x1) / 2), floor((z0 + z1) / 2)], [ceil((x0 + x1) / 2), ceil((z0 + z1) / 2)], [floor((x0 + x1) / 2), ceil((z0 + z1) / 2)], [ceil((x0 + x1) / 2), floor((z0 + z1) / 2)]]) { block(x, 2, z, 'pillar'); block(x, 3, z, 'bar'); }
    if (high > 3) out.pieces.push({ x: px, z: pz, a, b, high: min(tall, high), what: 'garden' });
  } else if (look === 'water') {
    // a round basin with a great fountain, and eight small islands of flowers in it
    const isle = (i, j) => { const r = hypot(P(i), Q(j)), a = atan2(Q(j), P(i)) / PI * 2; return Rc >= 9 && abs(r - (Rc - 3)) < 1.5 && (abs(a - 0.27) < 0.1 || abs(a - 0.73) < 0.1); };
    quarters((i, j, r) => r <= Rc && !isle(i, j), 9, true);
    for (const [i, j] of cells) if (isle(i, j)) flower(i, j, 1);
  } else if (look === 'monument') {
    // two round steps with a ring of columns on the lower one, and the monument in the middle
    for (const [i, j, r] of cells) { ground(i, j, r > Rc ? pave : floor(r) % 3 === 0 ? 'base' : (floor(r) % 3 === 1 ? 'plaza' : pave)); }
    const h = min(7, high - 1); if (h >= 4) { posts(Rc - 1, h - 1, 'base', 'pillar'); for (const [i, j, r] of cells) if (abs(r - Rc + 1) < 0.75) hang(i, j, h, 'base'); else if (abs(r - Rc + 1) < 0.2) hang(i, j, h + 1, 'bar'); }
    const { a, b, px, pz } = piece(Rc >= 9 ? 9 : 5), big = Rc >= 9, tall = min(big ? 12 : 9, high - 1), c = (min(a, b) - 1) >> 1;
    for (let x = px; x < px + a; x++) for (let z = pz; z < pz + b; z++) if (inner(x, z)) { const p = min(x - px, px + a - 1 - x), q = min(z - pz, pz + b - 1 - z), e = min(p, q); block(x, 1, z, 'base');
      // (a stepped foot, a shaft 3 wide with a line of light down each face, a point on top; a lamp at each corner of the foot)
      if (e >= 1 && tall > 4) block(x, 2, z, 'base'); if (big && e === 2 && tall > 6) block(x, 3, z, p === 2 && q === 2 ? 'bar' : 'base');
      if (big && !p && !q && tall > 4) { block(x, 2, z, 'pillar'); block(x, 3, z, 'streetLight'); }
      if (e === c - 1 && big) for (let y = 2; y <= tall - 3; y++) block(x, y, z, p === q ? 'pillar' : y === tall - 3 ? 'base' : p >= c || q >= c ? 'bar' : 'pillar');
      if (e >= c) for (let y = 2; y <= tall; y++) block(x, y, z, y === tall ? 'bar' : 'pillar'); }
    out.pieces.push({ x: px, z: pz, a, b, high: high, what: 'monument' });
  } else {
    // a great glass house: a dome over a garden with a tree in it, open where the avenues come in
    const r0 = Rc - 0.5, wall = 4, rise = min(round(Rc * 0.8), high - wall - 1);
    for (const [i, j, r] of cells) { const way = P(i) <= 1 || Q(j) <= 1; ground(i, j, way || r > r0 - 1 ? pave : 'green'); if (r <= r0 + 0.5 && r > r0 - 0.5 && rise > 1) { const door = P(i) <= 2 || Q(j) <= 2; if (!door) { put(i, j, 1, 'frame'); for (let y = 2; y < wall; y++) put(i, j, y, abs(P(i) - Q(j)) < 0.8 ? 'frame' : 'glass'); } } }
    if (rise > 1) dome(r0, wall, rise, 'frame', 'glass');
    for (const [i, j, r] of cells) { if (r > r0 - 1.6 || P(i) <= 1 || Q(j) <= 1) continue; const e = r0 - r; if (P(i) <= 2 || Q(j) <= 2) hedge(i, j); else if (Rc >= 9 && floor(P(i)) === floor(Rc * 0.42) && floor(Q(j)) === floor(Rc * 0.42)) all(i, j, (x, z) => tree(x, z, min(5, wall + 1))); else flower(i, j, floor(e) % 4); }
  }
}
