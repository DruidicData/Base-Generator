// Courtyards you can use (DETAIL-PLAN.md, section 28): small doorways into the open spaces a plan leaves inside it, round the core, and
// what stands in them: a garden, a pool, a monument or machines. openYards (plans.js) finds the courtyards and opens the doorways;
// yardDesign says what goes on each cell, and build.js lays it. All in ordinary blocks; fine detail then redoes the lamps, the fountain,
// the statues and the middle piece, and grows plants (features.js, plants.js). Everything is measured from the courtyard's own middle and
// walls, so mirrored courtyards match. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR } from './layout.js';

const { abs, max, min, floor, round } = Math;
export const YARD_LEAST = 7;                                // the smallest courtyard with a way in: blocks across


// the look of a plan's courtyards, or null
export function yardLook(cfg) {
  const k = cfg.yards || 'off';
  if (k !== 'theme') return ['garden', 'water', 'monument', 'tech'].includes(k) ? k : null;
  if (cfg.water) return 'water';
  const t = cfg.preset || '';
  return /tidecaller|utopia/i.test(t) ? 'water' : /tomb|nether|end city/i.test(t) ? 'monument' : /neo lab|industrial|station|bunker|warehouse|steam|brass/i.test(t) ? 'tech' : 'garden';
}
// a look of its own for a courtyard (Rooms tab): kept with the rooms' own settings, under the courtyard's name
export const YARD_LOOKS = [['', 'As the building'], ['garden', 'Garden'], ['water', 'Water court'], ['monument', 'Monument court'], ['tech', 'Tech yard']];
export const yardKey = name => `#yard ${name}`;
const lookOf = (S, name) => { const k = S.roomOverrides?.[yardKey(name)]?.yard; return YARD_LOOKS.some(([v]) => v && v === k) ? k : ''; };
// a courtyard's name: where it lies from the plot's middle, numbered where two would have the same
function nameYards(yards, W, L) {
  const seen = new Map();
  for (const y of yards) {
    const a = y.box.x0 + y.box.x1 - W + 1, b = y.box.z0 + y.box.z1 - L + 1, far = max(abs(a), abs(b)) * 0.4 + 1;
    const ns = b < -far ? 'North' : b > far ? 'South' : '', ew = a < -far ? 'West' : a > far ? 'East' : '';
    const name = ns && ew ? `${ns}-${ew}` : ns || ew || 'Middle', n = (seen.get(name) || 0) + 1;
    seen.set(name, n); y.name = n > 1 ? `${name} ${n}` : name;
  }
}
// the courtyards for the Rooms tab: [{ name, look (its own, '' for the building's) }]
export const yardRows = (S, lay) => (lay?.yards || []).map(y => ({ name: y.name, look: lookOf(S, y.name) }));
// the tree that suits a theme: its trunk and its leaves (these don't decay)
const TREES = [[/castle|keep|bunker/i, 1, 5], [/temple|tomb|tidecaller/i, 3, 7], [/lab|utopia|station/i, 2, 6], [/./, 0, 4]];
export function yardTree(theme) { const [, log, leaf] = TREES.find(q => q[0].test(theme || '-')); return { yardLog: { id: 'minecraft:log', meta: log }, yardLeaf: { id: 'minecraft:leaves', meta: leaf } }; }

// ---------------------------------------------------------------- the ways in
const SIDES = [['N', 0, -1], ['S', 0, 1], ['W', -1, 0], ['E', 1, 0]];
// the side of the largest square of these cells
export function acrossOf(cells, W) {
  const d = new Map(); let best = 0;
  for (const c of cells.slice().sort((a, b) => a - b)) { const k = 1 + min(d.get(c - 1) || 0, d.get(c - W) || 0, d.get(c - W - 1) || 0); d.set(c, k); best = max(best, k); }
  return best;
}
const before = (a, b) => { for (let i = 0; i < a.length; i++) if (abs(a[i] - b[i]) > 1e-9) return a[i] - b[i]; return 0; };
// Opens doorways 1 wide (2 where the courtyard's middle falls between two blocks) into every courtyard at least YARD_LEAST across, near the
// middle of two of its walls, or of all four from 25 across: from corridors where it has any, else from the core, else from rooms. Upper floors that
// repeat the ground floor share its plan; the builder leaves them walled (as with outside doorways). lays[0].yards: { cells, box, across, doors, name, look }.
export function openYards(lays, S) {
  const g = lays[0];
  if (!yardLook(S) || !g.courts?.length) return lays;
  const { W, L, type, sid } = g, yards = [], kinds = { corridor: 0, hub: 1 };
  for (const cells of g.courts) {
    const across = acrossOf(cells, W);
    if (across < YARD_LEAST) continue;
    const box = { x0: W, z0: L, x1: 0, z1: 0 }, runs = new Map();
    for (const c of cells) { const x = c % W, z = (c / W) | 0; box.x0 = min(box.x0, x); box.x1 = max(box.x1, x); box.z0 = min(box.z0, z); box.z1 = max(box.z1, z); }
    for (const c of cells) for (const [s, dx, dz] of SIDES) {
      const x = c % W + dx, z = ((c / W) | 0) + dz, fx = x + dx, fz = z + dz;
      if (fx < 0 || fz < 0 || fx >= W || fz >= L || type[x + z * W] !== WALL || type[fx + fz * W] !== FLOOR) continue;
      const sp = sid[fx + fz * W], k = `${s}|${dx ? x : z}|${sp}`;
      if (!runs.has(k)) runs.set(k, { s, dx, dz, line: dx ? x : z, sp, ts: [] });
      runs.get(k).ts.push(dx ? z : x);
    }
    const ways = [];
    for (const r of runs.values()) {
      const ts = r.ts.sort((a, b) => a - b), mid = r.dx ? box.z0 + box.z1 : box.x0 + box.x1, w = mid % 2 ? 2 : 1;
      for (let i = 0; i < ts.length;) {
        let j = i; while (j + 1 < ts.length && ts[j + 1] === ts[j] + 1) j++;
        const a = ts[i], b = ts[j], n = b - a + 1; i = j + 1;
        if (n < w + 2) continue;
        const t0 = max(a + 1, min(b - w, (mid - w + 1) / 2)), at = t => r.dx ? [r.line, t] : [t, r.line];
        const doors = Array.from({ length: w }, (_, u) => at(t0 + u));
        if ([-1, w].some(u => { const [x, z] = at(t0 + u); return type[x + z * W] !== WALL; })) continue;
        const kind = g.spaces[r.sp]?.bridge ? 3 : kinds[g.spaces[r.sp]?.kind] ?? 2;
        ways.push({ side: r.s, space: r.sp, cells: doors, kind, n, axis: r.dx ? 1 : 0, far: abs(2 * r.line - (r.dx ? W : L) + 1) });
      }
    }
    const doors = [], want = across >= 25 ? 4 : 2;
    for (let left = ways.filter(q => q.kind < 3); left.length && doors.length < want;) {
      const last = doors[0], rank = q => [q.kind, last && q.space === last.space ? 1 : 0, last ? +(q.axis === last.axis) : q.axis, -q.n, -q.far];
      const best = left.reduce((a, q) => before(rank(q), rank(a)) < 0 ? q : a);
      // (its mirror image in the same courtyard too)
      const now = left.filter(q => q === best || q.axis === best.axis && q.side !== best.side && !before(rank(q), rank(best)));
      doors.push(...now);
      left = left.filter(q => !doors.some(d => d.side === q.side));
    }
    if (!doors.length) continue;
    for (const d of doors) for (const [x, z] of d.cells) type[x + z * W] = DOOR;
    yards.push({ cells, box, across, doors: doors.map(({ side, space, cells: c }) => ({ side, space, cells: c })) });
  }
  nameYards(yards, W, L);
  for (const y of yards) y.look = lookOf(S, y.name) || yardLook(S);
  if (yards.length) g.yards = yards;
  return lays;
}

// ---------------------------------------------------------------- what goes in them
// lo..hi in bays about 19 long with a walk 3 wide between them, the same from both ends
export function bays(lo, hi) {
  const n = hi - lo + 1, k = max(1, round((n + 3) / 22)), s = floor((n - 3 * (k - 1)) / k), left = n - s * k - 3 * (k - 1), out = [];
  let at = lo + (left >> 1);
  for (let i = 0; i < k; i++) {
    const wide = s + (left % 2 && k % 2 && i === (k - 1) / 2 ? 1 : 0);
    out.push([at, at + wide - 1]);
    at += wide + 3 + (left % 2 && k % 2 === 0 && i === k / 2 - 1 ? 1 : 0);
  }
  return out;
}
// The plots a courtyard is laid out in: all of it inside the walk, where that is nearly a rectangle (a round core may take a corner); else, beside a
// large square core, the largest rectangle of what is left, again and again, with a walk between them. The nearer the walls the better, then
// the wider one, so a mirrored courtyard is cut up the mirrored way. in(x, z): inside the walk
function plots(box, inside) {
  const cells = []; for (let z = box.z0; z <= box.z1; z++) for (let x = box.x0; x <= box.x1; x++) if (inside(x, z)) cells.push([x, z]);
  if (!cells.length) return [];
  const xs = cells.map(c => c[0]), zs = cells.map(c => c[1]), all = { x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs) };
  if (cells.length >= 0.85 * (all.x1 - all.x0 + 1) * (all.z1 - all.z0 + 1)) return [all];
  const out = [], left = new Set(cells.map(([x, z]) => x * 4096 + z)), has = (x, z) => left.has(x * 4096 + z);
  while (out.length < 9) {
    let best = null;
    const up = new Map();                                 // how many cells lie above each, itself included
    for (let z = all.z0; z <= all.z1; z++) {
      for (let x = all.x0; x <= all.x1; x++) up.set(x, has(x, z) ? (up.get(x) || 0) + 1 : 0);
      for (let x = all.x0; x <= all.x1; x++) for (let e = x, h = 1e9; e <= all.x1; e++) {
        h = min(h, up.get(e)); if (h < 5) break;
        const w = e - x + 1; if (w < 5) continue;
        const r = { x0: x, x1: e, z0: z - h + 1, z1: z }, rank = [w * h, w, abs(x + e - all.x0 - all.x1) + abs(2 * z - h + 1 - all.z0 - all.z1)];
        if (!best || before(rank, best.rank) > 0) best = { ...r, rank };
      }
    }
    if (!best) break;
    out.push(best);
    for (let x = best.x0 - 2; x <= best.x1 + 2; x++) for (let z = best.z0 - 2; z <= best.z1 + 2; z++) left.delete(x * 4096 + z);
  }
  return out;
}
// The design of a courtyard: cells [[x, z]...] open to stand on, box, across, high: clear blocks above the ground. Returns
//  ground: [x, z, part of the palette]; blocks: [x, up from the ground, z, part]; pools: { cells, box }; and what fine detail may redo:
//  (doors: the ways in, for a light before each)
//  lamps [x, z], statues [x, z, side it looks to], pieces { x, z, a, b, high, what }.
export function yardDesign({ cells, box, across, look, high, doors = [] }) {
  const key = (x, z) => x * 4096 + z, far = new Map(cells.map(([x, z]) => [key(x, z), 0]));
  const out = { ground: [], blocks: [], pools: [], lamps: [], statues: [], pieces: [] };
  // how far each cell is from the walls: 1 beside one
  let todo = cells.filter(([x, z]) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!far.has(key(x + a, z + b))) return true; return false; });
  for (const [x, z] of todo) far.set(key(x, z), 1);
  for (let n = 2; todo.length; n++) { const next = []; for (const [x, z] of todo) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (far.get(key(x + a, z + b)) === 0) { far.set(key(x + a, z + b), n); next.push([x + a, z + b]); } todo = next; }
  const walk = across < 9 ? 1 : 2, inner = (x, z) => (far.get(key(x, z)) || 0) > walk;
  const PAVE = { garden: 'path', water: 'sidewalk', monument: 'sidewalk', tech: 'sidewalk' }[look], ground = new Map(cells.map(([x, z]) => [key(x, z), PAVE]));
  // (corners: where a light in the walk goes; one before each way in, first)
  const taken = new Set(), corners = doors.flatMap(d => { const [, dx, dz] = SIDES.find(q => q[0] === d.side); return d.cells.map(([x, z]) => [x - dx, z - dz]); });
  const block = (x, y, z, part) => { taken.add(key(x, z)); out.blocks.push([x, y, z, part]); };
  const lay = (x, z, part) => { if (inner(x, z)) ground.set(key(x, z), part); };
  const free = list => list.every(([x, z]) => inner(x, z) && !taken.has(key(x, z)));
  // (a light in the ground where a lamp post has no height)
  const lamp = (x, z) => { if (!free([[x, z]])) return; if (high < 4) { ground.set(key(x, z), 'light'); return; } block(x, 1, z, 'lampPost'); block(x, 2, z, 'lampPost'); block(x, 3, z, 'streetLight'); out.lamps.push([x, z]); };
  // a tree on the cells x0..x1, z0..z1 (one or two each way); a bush where there is no height for one
  const tree = (x0, z0, x1, z1, tall) => {
    const foot = []; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) foot.push([x, z]);
    if (!free(foot)) return;
    const h = min(tall, high - 2), leaf = (x, y, z) => { if ((far.get(key(x, z)) || 0) > 1) out.blocks.push([x, y, z, 'yardLeaf']); };
    if (h < 3) { for (const [x, z] of foot) { block(x, 1, z, 'yardLeaf'); if (high > 2) block(x, 2, z, 'yardLeaf'); } return; }
    for (const [x, z] of foot) for (let y = 1; y <= h; y++) block(x, y, z, 'yardLog');
    for (let y = h - 1; y <= h + 2; y++) { const r = y > h ? 1 : 2; for (let x = x0 - r; x <= x1 + r; x++) for (let z = z0 - r; z <= z1 + r; z++) {
      const a = max(x0 - x, x - x1, 0), b = max(z0 - z, z - z1, 0);
      if (y <= h && !a && !b || a === r && b === r && (y === h + 2 || y !== h - 1 || r === 2) || y === h + 2 && a + b > 1) continue;
      leaf(x, y, z);
    } }
  };
  for (const plot of plots(box, inner)) for (const [x0, x1] of bays(plot.x0, plot.x1)) for (const [z0, z1] of bays(plot.z0, plot.z1)) {
    const su = x1 - x0, sv = z1 - z0, R = min(su, sv) + 1, quarter = floor(R / 4);
    const each = f => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) if (inner(x, z)) { const U = abs(2 * x - x0 - x1), V = abs(2 * z - z0 - z1); f(x, z, U, V, min(su - U, sv - V) / 2); } };
    const along = (lo, hi) => { const n = max(1, round((hi - lo + 2) / 9)), list = []; for (let i = 0; i <= n; i++) if (2 * i !== n || (hi - lo) % 2 === 0) list.push(2 * i <= n ? lo - 1 + round(i * (hi - lo + 2) / n) : hi + 1 - round((n - i) * (hi - lo + 2) / n)); return list; };
    for (const x of along(x0, x1)) corners.push([x, z0 - 1], [x, z1 + 1]);
    for (const z of along(z0, z1)) corners.push([x0 - 1, z], [x1 + 1, z]);
    const four = (i, j) => [[x0 + i, z0 + j], [x1 - i, z0 + j], [x0 + i, z1 - j], [x1 - i, z1 - j]];
    const m = [(x0 + x1) >> 1, (z0 + z1) >> 1, (x0 + x1 + 1) >> 1, (z0 + z1 + 1) >> 1];      // the middle: one block or two each way
    // the piece in the middle: n across, or one more where that keeps it in the middle
    const size = R >= 15 ? 5 : 3, a = size + (size + su + 1) % 2, b = size + (size + sv + 1) % 2, px = (x0 + x1 - a + 1) / 2, pz = (z0 + z1 - b + 1) / 2;
    const under = []; for (let x = px; x < px + a; x++) for (let z = pz; z < pz + b; z++) under.push([x, z]);
    const piece = (what, at) => { if (R < 5 || high < 3 || !free(under)) return; for (const [x, z] of under) at(x, z, min(x - px, px + a - 1 - x, z - pz, pz + b - 1 - z), abs(2 * x - x0 - x1) < 2 && abs(2 * z - z0 - z1) < 2); out.pieces.push({ x: px, z: pz, a, b, high, what }); };
    if (look === 'garden') {
      const cross = R >= 9, on = (U, V) => R >= 7 && (U <= 2 || V <= 2);
      each((x, z, U, V, e) => { lay(x, z, cross && on(U, V) ? 'path' : 'green'); if (R >= 7 && e === 0 && !on(U, V)) block(x, 1, z, 'yardLeaf'); });
      if (R < 11) { if (R >= 7) for (const [x, z] of four(1, 1)) lamp(x, z); if (cross) each((x, z, U, V) => { if (U <= 2 && V <= 2) lay(x, z, 'green'); }); }
      else { each((x, z, U, V) => { if (U <= 4 && V <= 4) lay(x, z, U <= 2 && V <= 2 ? 'green' : 'path'); }); for (const [x, z] of [[m[0] - 3, m[1] - 3], [m[2] + 3, m[1] - 3], [m[0] - 3, m[3] + 3], [m[2] + 3, m[3] + 3]]) lamp(x, z); }
      tree(m[0], m[1], m[2], m[3], R >= 11 ? 5 : 4);
      if (R >= 17) for (const [x, z] of four(quarter, quarter)) tree(x, z, x, z, 4);
      if (R >= 13) for (const [x, z] of four(2, 2)) lamp(x, z);
    } else if (look === 'water') {
      const wet = [];
      each((x, z, U, V, e) => { let whole = e > 0; for (let i = -1; i <= 1 && whole; i++) for (let j = -1; j <= 1; j++) if (!inner(x + i, z + j)) whole = false; if (whole) wet.push([x, z]); else lay(x, z, 'base'); });
      for (const [x, z] of R >= 9 ? four(0, 0) : []) lamp(x, z);
      if (wet.length > 3) out.pools.push({ cells: wet, middle: m, wide: R - 2 });
    } else if (look === 'monument') {
      each((x, z, U, V, e) => {
        lay(x, z, e === 0 ? 'base' : ((U >> 1) + (V >> 1)) % 2 ? 'plaza' : 'sidewalk');
        if (R >= 13 && e === 1 && U > 4 && V > 4) { lay(x, z, 'green'); block(x, 1, z, 'yardLeaf'); }
      });
      const top = min(R >= 15 ? 9 : 7, high);
      piece('monument', (x, z, e, mid) => { if (!mid) { block(x, 1, z, 'base'); return; } block(x, 1, z, 'base'); for (let y = 2; y < top; y++) block(x, y, z, 'pillar'); block(x, top, z, 'bar'); });
      if (R >= 15 && high > 3) for (const [x, z] of four(quarter, quarter)) if (free([[x, z]])) { block(x, 1, z, 'base'); block(x, 2, z, 'pillar'); block(x, 3, z, 'pillar'); block(x, 4, z, 'bar'); out.statues.push([x, z, 2 * x < x0 + x1 ? 'E' : 'W']); }
    } else {
      const tall = min(4, high), rack = (U, V) => { const k = (su - U) / 2 - (R < 15 ? 2 : 3); return R >= 11 && k >= 0 && k % 4 < (R < 15 ? 1 : 2) && U > a + 2 && V > 3 && (sv - V) / 2 >= 3; };
      each((x, z, U, V, e) => {
        lay(x, z, e === 1 && R >= 7 ? 'trim' : e === 0 ? 'base' : 'plaza');
        if (!rack(U, V) || high < 4) return;
        const row = (((sv - V) / 2) | 0) % 3;
        block(x, 1, z, 'frame'); block(x, 2, z, row === 1 ? 'bar' : 'support'); block(x, 3, z, 'frame');
      });
      piece('tech', (x, z, e, mid) => { const post = e === 0 && (x === px || x === px + a - 1) && (z === pz || z === pz + b - 1); block(x, 1, z, 'frame'); if (post || e > 0) for (let y = 2; y < tall; y++) block(x, y, z, post ? 'frame' : 'bar'); if (tall > 2) block(x, tall, z, 'frame'); });
    }
  }
  // lights in the walk, level with it: at the corners of each design, and along its sides about every 9 blocks, the same from both ends
  for (const [x, z] of corners) if (far.has(key(x, z)) && !taken.has(key(x, z)) && ground.get(key(x, z)) === PAVE) ground.set(key(x, z), 'light');
  // and wherever the paving is still 8 or more steps from a light (too dark there): the furthest place first, with its mirror images
  // (counted to the air over the ground: a light in the ground is 1 below it, a lamp 2 above, a statue's head 3)
  const lit = [...out.lamps.map(([x, z]) => [x, z, 2]), ...out.statues.map(([x, z]) => [x, z, 3]), ...cells.filter(([x, z]) => ['light', 'trim'].includes(ground.get(key(x, z)))).map(([x, z]) => [x, z, 1])];
  const wet = new Set(out.pools.flatMap(p => p.cells.map(([x, z]) => key(x, z)))), bare = cells.filter(([x, z]) => ground.get(key(x, z)) !== 'green' && !wet.has(key(x, z)) && !taken.has(key(x, z)));
  for (let n = 0; n < 40; n++) {
    let best = null, at = [];
    for (const [x, z] of bare) {
      let d = 99; for (const q of lit) d = min(d, abs(q[0] - x) + abs(q[1] - z) + q[2]);
      if (d < 8) continue;
      const rank = [d, -abs(2 * x - box.x0 - box.x1), -abs(2 * z - box.z0 - box.z1)], c = best ? before(rank, best) : 1;
      if (c > 0) { best = rank; at = [[x, z]]; } else if (!c) at.push([x, z]);
    }
    if (!best) break;
    for (const [x, z] of at) { ground.set(key(x, z), 'light'); lit.push([x, z, 1]); }
  }
  for (const [x, z] of cells) out.ground.push([x, z, ground.get(key(x, z))]);
  return out;
}
