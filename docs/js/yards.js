// Courtyards you can use (DETAIL-PLAN.md, section 28): small doorways into the open spaces a plan leaves inside it, round the core, and
// what stands in them: a garden, a pool, a monument or a greenhouse. openYards (plans.js) finds the courtyards and opens the doorways;
// yardDesign says what goes on each cell, and build.js lays it. All in ordinary blocks; fine detail then redoes the lamps, the fountain,
// the statues and the middle piece, and grows plants (features.js, plants.js). Everything is measured from the courtyard's own middle and
// walls, so mirrored courtyards match. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR } from './layout.js';
import { GRAND, grandYard } from './grandyards.js';

const { abs, max, min, floor, round } = Math;
export const YARD_LEAST = 7;                                // the smallest courtyard with a way in: blocks across


// the look of a plan's courtyards, or null
export function yardLook(cfg) {
  const k = cfg.yards || 'off';
  if (k !== 'theme') return ['garden', 'water', 'monument', 'tech'].includes(k) ? k : null;
  if (cfg.water) return 'water';
  const t = cfg.preset || '';
  return /tidecaller|utopia/i.test(t) ? 'water' : /tomb|nether|end city/i.test(t) ? 'monument' : /neo lab|industrial|station|bunker|warehouse|steam|brass|brick foundry|modern factory/i.test(t) ? 'tech' : 'garden';
}
// The paved square in the middle of a castle without a keep: laid out like a courtyard, in the look asked for or the theme's, unless a
// monument stands on it. Returns [{ cells, box, across, doors, look }]
export function castleSquares(cfg, lay, { PLAZA: plaza, PATH: path }, monuments) {
  if (!lay.ground) return [];
  const { W, L, ground } = lay, seen = new Uint8Array(W * L), out = [], look = yardLook(cfg.yards && cfg.yards !== 'off' ? cfg : { ...cfg, yards: 'theme' });
  for (let i = 0; i < W * L; i++) {
    if (ground[i] !== plaza || seen[i]) continue;
    const cells = [], q = [i], box = { x0: W, z0: L, x1: 0, z1: 0 }; seen[i] = 1;
    while (q.length) {
      const c = q.pop(), x = c % W, z = (c / W) | 0; cells.push(c);
      box.x0 = min(box.x0, x); box.x1 = max(box.x1, x); box.z0 = min(box.z0, z); box.z1 = max(box.z1, z);
      for (const [, dx, dz] of SIDES) { const j = c + dx + dz * W; if (x + dx >= 0 && x + dx < W && z + dz >= 0 && z + dz < L && ground[j] === plaza && !seen[j]) { seen[j] = 1; q.push(j); } }
    }
    const across = min(box.x1 - box.x0, box.z1 - box.z0) + 1;
    if (across < YARD_LEAST || monuments?.some(m => m.x + m.n + m.court > box.x0 - 1 && m.x - m.court <= box.x1 + 1 && m.z + m.n + m.court > box.z0 - 1 && m.z - m.court <= box.z1 + 1)) continue;
    // (the way the path from the gate comes in: a garden's arches stand over it)
    const ways = [box.z0 - 1, box.z1 + 1].some(z => z >= 0 && z < L && ground[((box.x0 + box.x1) >> 1) + z * W] === path) ? 'z' : 'x';
    out.push({ cells, box, across, doors: [], look, ways });
  }
  return out;
}
// a look of its own for a courtyard (Rooms tab): kept with the rooms' own settings, under the courtyard's name
export const YARD_LOOKS = [['', 'As the building'], ['garden', 'Garden'], ['water', 'Water court'], ['monument', 'Monument court'], ['tech', 'Greenhouse']];
export const yardKey = name => `#yard ${name}`;
export const HALLS = '#halls';             // the corridors' and tunnels' own colours, one pair for all of them (pipeline.js roomAccents)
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
const TREES = [[/castle|keep|bunker/i, 1, 5], [/temple|tomb|tidecaller/i, 3, 7], [/lab|utopia|station|modern factory/i, 2, 6], [/./, 0, 4]];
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
      const ts = r.ts.sort((a, b) => a - b), mid = r.dx ? box.z0 + box.z1 : box.x0 + box.x1, w = mid % 2 ? 2 : 3;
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
//  lamps [x, z], statues [x, z, side it looks to], pieces { x, z, a, b, high, what }, sown [x, up from the ground, z, 'flowers' | 'crop', which]:
//  where flowers and crops grow (with fine detail: tiles). Trees have trunks one block thick: where the middle falls between two blocks, there is none in it.
export function yardDesign({ cells, box, across, look, high, doors = [], tiles = false, giant = false, ways = 'x' }) {
  const key = (x, z) => x * 4096 + z, far = new Map(cells.map(([x, z]) => [key(x, z), 0]));
  const out = { ground: [], blocks: [], pools: [], lamps: [], statues: [], pieces: [], sown: [] };
  // how far each cell is from the walls: 1 beside one
  let todo = cells.filter(([x, z]) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!far.has(key(x + a, z + b))) return true; return false; });
  for (const [x, z] of todo) far.set(key(x, z), 1);
  for (let n = 2; todo.length; n++) { const next = []; for (const [x, z] of todo) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (far.get(key(x + a, z + b)) === 0) { far.set(key(x + a, z + b), n); next.push([x + a, z + b]); } todo = next; }
  const walk = across < 9 ? 1 : 2, inner = (x, z) => (far.get(key(x, z)) || 0) > walk;
  const PAVE = { garden: 'sidewalk', water: 'sidewalk', monument: 'sidewalk', tech: 'floor' }[look], ground = new Map(cells.map(([x, z]) => [key(x, z), PAVE]));
  // (corners: where a light in the walk goes; one before each way in, first)
  const taken = new Set(), corners = doors.flatMap(d => { const [, dx, dz] = SIDES.find(q => q[0] === d.side); return d.cells.map(([x, z]) => [x - dx, z - dz]); });
  // (one thing in a place: leaves give way to what else is there)
  const placed = new Map(), over = (x, y, z, part) => { const k = key(x, z) * 64 + y; if (!placed.has(k) || placed.get(k)[3] === 'yardLeaf') placed.set(k, [x, y, z, part]); };
  const block = (x, y, z, part) => { taken.add(key(x, z)); over(x, y, z, part); };
  const lay = (x, z, part) => { if (inner(x, z)) ground.set(key(x, z), part); };
  const free = list => list.every(([x, z]) => inner(x, z) && !taken.has(key(x, z)));
  // (a light in the ground where a lamp post has no height)
  const lamp = (x, z) => { if (!free([[x, z]])) return; if (high < 4) { ground.set(key(x, z), 'light'); return; } block(x, 1, z, 'lampPost'); block(x, 2, z, 'lampPost'); block(x, 3, z, 'streetLight'); out.lamps.push([x, z]); };
  // a tree with its trunk at (x, z); a bush where there is no height for one
  const tree = (x, z, tall) => {
    if (!free([[x, z]])) return;
    const h = min(tall, high - 2);
    if (h < 3) { block(x, 1, z, 'yardLeaf'); if (high > 2) block(x, 2, z, 'yardLeaf'); return; }
    for (let y = 1; y <= h; y++) block(x, y, z, 'yardLog');
    for (let y = h - 1; y <= h + 2; y++) { const r = y > h ? 1 : 2; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      if (y <= h && !a && !b || abs(a) === r && abs(b) === r && (y === h + 2 || y !== h - 1) || y === h + 2 && abs(a) + abs(b) > 1) continue;
      if ((far.get(key(x + a, z + b)) || 0) > 1) over(x + a, y, z + b, 'yardLeaf');
    } }
  };
  // a clipped tree for a narrow bed: a ball of leaves on a thin trunk
  const small = (x, z) => {
    if (high < 6) { tree(x, z, 3); return; }
    if (!free([[x, z]])) return;
    for (let y = 1; y <= 3; y++) block(x, y, z, 'yardLog');
    for (let y = 3; y <= 5; y++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if ((y < 5 || !a || !b) && (y > 3 || a || b) && (far.get(key(x + a, z + b)) || 0) > 1) over(x + a, y, z + b, 'yardLeaf');
  };
  const sow = (x, y, z, kind, n) => { if (!taken.has(key(x, z)) || y > 1) out.sown.push([x, y, z, kind, n]); };
  let groves = 0;
  // (a large one is laid out as a whole, in grandyards.js)
  const all = plots(box, inner), grand = all.filter(p => min(p.x1 - p.x0, p.z1 - p.z0) + 1 >= GRAND);
  for (const p of grand) grandYard({ inner, lay, block, over, free, tree, small, lamp, sow, out, high, tiles, pave: PAVE, clear: (x, z) => { taken.delete(key(x, z)); for (let y = 1; y < 16; y++) placed.delete(key(x, z) * 64 + y); } }, look, p.x0, p.z0, p.x1, p.z1);
  for (const plot of all.filter(p => !grand.includes(p))) for (const [x0, x1] of bays(plot.x0, plot.x1)) for (const [z0, z1] of bays(plot.z0, plot.z1)) {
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
    // a pool in the middle, 5 or 6 across, with a coping round it and the fountain in it
    const pond = (n = 5) => { const wet = []; each((x, z, U, V) => { const p = (U - (su + n) % 2) / 2, q = (V - (sv + n) % 2) / 2, r = (n - 1) / 2; if (p <= r && q <= r) wet.push([x, z]); else if (p <= r + 1 && q <= r + 1) lay(x, z, 'base'); }); out.pools.push({ cells: wet, middle: m, wide: n }); };
    const inPond = (U, V, n) => (U - (su + n) % 2) / 2 <= (n + 1) / 2 && (V - (sv + n) % 2) / 2 <= (n + 1) / 2;
    if (look === 'garden') {
      // Four beds round a fountain: a clipped hedge along the outside of each, flowers in rows of a colour inside it, and trees; paths in from each side, under an arch at the ends of the long way
      const wet = R >= 7 && high >= 4, room = R >= 13 ? 2 : 0, path = R >= 7 ? 2 : -1, longX = ways === 'z' ? su > sv : su >= sv;
      const isPath = (U, V) => U <= path || V <= path || wet && room && inPond(U - 2 * room, V - 2 * room, 5), isBed = (U, V) => !isPath(U, V) && !(wet && inPond(U, V, 5));
      if (wet) pond(5);
      // (trees stand in the middle of each bed, one for about every 7 blocks along it)
      const bedW = floor((su - path) / 2), bedL = floor((sv - path) / 2), at = n => { const k = max(1, floor((n + 1) / 8)); return Array.from({ length: k }, (_, i) => floor((2 * i + 1) * n / (2 * k))); };
      // (in a small square one, hardly wider than its fountain: a tree in each corner, and flowers instead of a hedge)
      const trees = [], snug = wet && max(su, sv) < 11;
      if (R < 7) { const [n, w] = longX ? [su, sv] : [sv, su], k = max(1, round((n + 1) / 7)), mid = w % 2 ? 1 : w / 2; for (let i = 0; i < k; i++) { const q = floor((2 * i + 1) * (n + 1) / (2 * k)); if (2 * i + 1 === k && n % 2) continue; trees.push(...(longX ? four(q, mid) : four(mid, q))); } }
      else if (snug) trees.push(...four(0, 0));
      else if (room) { const q = [min(bedW, bedL) >> 1, 3, 2, 1].find(i => isBed(su - 2 * i, sv - 2 * i)); if (q) trees.push(...four(q, q)); }
      else for (const i of at(bedW)) for (const j of at(bedL)) if (isBed(su - 2 * i, sv - 2 * j)) trees.push(...four(i, j));
      const posts = [];
      if (R >= 7 && high >= 6 && max(su, sv) >= 12) each((x, z, U, V) => { const [u, w, n] = longX ? [U, V, su] : [V, U, sv]; if (u === n && w === path + 2 - (path + (longX ? sv : su)) % 2) posts.push([x, z]); });
      for (const [x, z] of posts) if (free([[x, z]])) for (let y = 1; y <= 3; y++) block(x, y, z, 'yardLog');
      if (posts.length) each((x, z, U, V) => { const [u, w, n] = longX ? [U, V, su] : [V, U, sv], q = path + 2 - (path + (longX ? sv : su)) % 2; if (u === n && w <= q) { over(x, 4, z, 'yardLeaf'); if (w < q) over(x, 5, z, 'yardLeaf'); } });
      if (R >= 9 && !room && !snug) for (const [x, z] of four(0, 0)) lamp(x, z);
      // (giant flowers, where they are asked for, stand in place of the trees, on 3 blocks by 3: in the first part of a courtyard that has any, and every second after it)
      const tall = giant && tiles && high >= 6 && trees.length && groves++ % 2 === 0 ? trees.splice(0) : [], clear = new Set();
      for (const [x, z] of tall) { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) clear.add(key(x + a, z + b)); lay(x, z, 'green'); out.sown.push([x, 1, z, 'giant', 0]); }
      for (const [x, z] of trees) { lay(x, z, 'green'); if (min(bedW, bedL) < 5) small(x, z); else tree(x, z, 5); }
      each((x, z, U, V, e) => {
        if (!isBed(U, V)) { if (isPath(U, V) && !(wet && inPond(U, V, 5))) lay(x, z, 'path'); return; }
        lay(x, z, 'green');
        if (taken.has(key(x, z)) || clear.has(key(x, z))) return;
        if (e === 0 && !snug) block(x, 1, z, 'yardLeaf'); else sow(x, 1, z, 'flowers', e);
      });
      if (room) { const n = 5 + (su + 1) % 2, o = 5 + (sv + 1) % 2, i = (su + 1 - n) / 2 - 2 - room, j = (sv + 1 - o) / 2 - 2 - room; for (const [x, z] of four(i, j)) { taken.delete(key(x, z)); lamp(x, z); } }
    } else if (look === 'water') {
      // A pool in the shape of a cross, with a fountain, and a tree among flowers in each corner; a plain pool where there is no room for them
      const wet = [], c = R >= 13 ? 4 : R >= 10 ? 3 : R >= 7 ? 2 : 0;
      const corner = (U, V) => (su - U) / 2 < c && (sv - V) / 2 < c, near = (U, V) => (su - U) / 2 <= c && (sv - V) / 2 <= c;
      each((x, z, U, V, e) => {
        let whole = e > 0 && !(c && near(U, V)); for (let i = -1; i <= 1 && whole; i++) for (let j = -1; j <= 1; j++) if (!inner(x + i, z + j)) whole = false;
        if (whole) wet.push([x, z]); else lay(x, z, c && corner(U, V) ? 'green' : 'base');
      });
      if (c) for (const [x, z] of c > 2 ? four(1, 1) : four(0, 0)) { if (c > 3) tree(x, z, 4); else small(x, z); }
      if (c) each((x, z, U, V, e) => { if (corner(U, V) && !taken.has(key(x, z))) { if (e === 0) block(x, 1, z, 'yardLeaf'); else sow(x, 1, z, 'flowers', e); } });
      if (c) for (const [x, z] of su >= sv ? four(c, 0) : four(0, c)) lamp(x, z);
      if (wet.length > 3) out.pools.push({ cells: wet, middle: m, wide: R - 2 });
    } else if (look === 'monument') {
      // A statue in the middle of a colonnade: columns with a beam along their tops, beds of flowers in its corners
      const top = min(6, high - 1), ring = R >= 8 && top >= 4, c = R >= 15 ? 3 : 0, longX = su >= sv;
      each((x, z, U, V, e) => {
        lay(x, z, e === 0 ? 'base' : ((U >> 1) + (V >> 1)) % 2 ? 'plaza' : 'sidewalk');
        const i = (su - U) / 2 - 2, j = (sv - V) / 2 - 2;
        // (in a long narrow one, a bed on each side of the statue)
        if (!c && e >= 2 && (longX ? U - a : V - b) >= 5) { lay(x, z, 'green'); if (e === 2 && (U === su - 4 || V === sv - 4) && (longX ? V : U) === (longX ? sv : su) - 4 && U >= 0) block(x, 1, z, 'yardLeaf'); else sow(x, 1, z, 'flowers', 1); return; }
        if (c && i >= 0 && j >= 0 && i < c && j < c) { lay(x, z, 'green'); if (i === 1 && j === 1) block(x, 1, z, 'yardLeaf'), high > 3 && block(x, 2, z, 'yardLeaf'); else sow(x, 1, z, 'flowers', 1 + (i + j) % 2); }
      });
      if (ring) {
        const cols = (lo, hi) => { const s = max(1, round((hi - lo) / 4)), n = s + (s + 1) % 2, out = []; for (let i = 0; i <= n; i++) out.push(2 * i < n ? lo + round(i * (hi - lo) / n) : hi - round((n - i) * (hi - lo) / n)); return out; };       // (an odd number of gaps, so the middle of a side is open)
        const xs = cols(x0, x1), zs = cols(z0, z1), stand = [...xs.flatMap(x => [[x, z0], [x, z1]]), ...zs.flatMap(z => [[x0, z], [x1, z]])], seen = new Set();
        for (const [x, z] of stand) if (!seen.has(key(x, z)) && free([[x, z]])) { seen.add(key(x, z)); block(x, 1, z, 'base'); for (let y = 2; y < top; y++) block(x, y, z, 'pillar'); }
        each((x, z, U, V, e) => { if (e === 0) over(x, top, z, 'base'); });
      } else if (R >= 7 && high > 4) for (const [x, z] of four(0, 0)) if (free([[x, z]])) { block(x, 1, z, 'base'); block(x, 2, z, 'pillar'); block(x, 3, z, 'pillar'); block(x, 4, z, 'bar'); out.statues.push([x, z, 2 * x < x0 + x1 ? 'E' : 'W']); }
      const tall = min(R >= 15 ? 9 : 7, high);
      piece('monument', (x, z, e, mid) => { if (!mid) { block(x, 1, z, 'base'); return; } block(x, 1, z, 'base'); for (let y = 2; y < tall; y++) block(x, y, z, 'pillar'); block(x, tall, z, 'bar'); });
    } else {
      // A greenhouse: rows of raised beds with crops in them, each under a lamp held up at its ends, and trees in a glass house in the middle where there is room
      const alongX = su >= sv, N = (alongX ? su : sv) + 1, M = (alongX ? sv : su) + 1, put = (u, w) => alongX ? [x0 + u, z0 + w] : [x0 + w, z0 + u];
      const n = R >= 9 && N >= 15 && high >= 6 ? 5 + (N + 1) % 2 : 0, k = n ? 5 + (M + 1) % 2 : 0, u0 = (N - n) / 2, w0 = (M - k) / 2, tall = min(4, high), rows = [];
      if (n) {
        const top = min(8, high), post = (u, w) => (u === u0 || u === u0 + n - 1) && (w === w0 || w === w0 + k - 1), side = (u, w) => u === u0 || u === u0 + n - 1 || w === w0 || w === w0 + k - 1;
        for (let u = u0; u < u0 + n; u++) for (let w = w0; w < w0 + k; w++) { const [x, z] = put(u, w); if (!inner(x, z)) continue; lay(x, z, 'green'); if (!side(u, w)) continue; block(x, 1, z, 'frame'); for (let y = 2; y < top; y++) block(x, y, z, post(u, w) ? 'frame' : 'glass'); block(x, top, z, 'frame'); }
        for (let u = u0 + 1; u < u0 + n - 1; u++) for (let w = w0 + 1; w < w0 + k - 1; w++) {
          const [x, z] = put(u, w); if (!inner(x, z)) continue;
          const mid = (2 * u === N - 1 || N % 2 === 0 && (u === u0 + 1 || u === u0 + n - 2)) && (2 * w === M - 1 || M % 2 === 0 && (w === w0 + 1 || w === w0 + k - 2));
          if (mid && free([[x, z]])) for (let y = 1; y < top - 2; y++) block(x, y, z, 'yardLog'); else sow(x, 1, z, 'flowers', 1);
          for (let y = top - (mid ? 2 : 3); y < top - 1; y++) if (y > 2 && !(mid && y < top - 2)) over(x, y, z, 'yardLeaf');
          over(x, top, z, 'glass');
        }
      }
      // (rows 3 wide with 2 between them, from the outside in: the same from both ends)
      const end = n ? u0 - 2 : floor(N / 2);
      let u = 0; for (; u + 3 <= end - (n ? 0 : 1); u += 5) rows.push([u, u + 2], [N - 3 - u, N - 1 - u]);
      if (!n && N - 2 * u >= 3) { const w = N - 2 * u >= 7 ? 3 + (N + 1) % 2 : N - 2 * u <= 4 ? N - 2 * u : 0; if (w) rows.push([(N - w) / 2, (N + w) / 2 - 1]); }
      // (cut in two by a way across, in a wide one)
      const cut = M >= 15 ? 2 + M % 2 : 0, runs = cut ? [[0, (M - cut) / 2 - 1], [(M + cut) / 2, M - 1]] : [[0, M - 1]];
      rows.forEach(([a, b], i) => runs.forEach(([lo, hi]) => {
        // (where a round core or the glass house takes some of it, the longest stretch that is left)
        const across = w => { const list = []; for (let u = a; u <= b; u++) list.push(put(u, w)); return free(list); };
        let c = 0, d = -1; for (let w = lo; w <= hi; w++) { let e = w; while (e <= hi && across(e)) e++; if (e - w > d - c + 1) { c = w; d = e - 1; } if (e > w) w = e; }
        if (d - c < 3) return;
        const cells = []; for (let u = a; u <= b; u++) for (let w = c; w <= d; w++) cells.push([u, w]);
        for (const [u, w] of cells) {
          const [x, z] = put(u, w), rim = u === a || u === b, tip = w === c || w === d;
          block(x, 1, z, rim || tip ? 'frame' : 'green');
          if (rim) continue;
          const axis = alongX ? 'z' : 'x', edge = !tip ? 0 : (w === c ? -1 : 1);
          if (tall >= 4 && tiles) { if (tip) for (const y of [2, 3]) sow(x, y, z, 'post', axis); sow(x, 4, z, 'lamp', `${axis}|${edge}`); }
          else if (tall >= 4) { if (tip) { block(x, 2, z, 'frame'); block(x, 3, z, 'frame'); } over(x, 4, z, tip ? 'frame' : 'bar'); }
          if (!tip) { if (tiles) sow(x, 2, z, 'crop', i >> 1); else over(x, 2, z, 'yardLeaf'); }
        }
      }));
    }
  }
  // lights in the walk, level with it: at the corners of each design, and along its sides about every 9 blocks, the same from both ends
  for (const [x, z] of corners) if (far.has(key(x, z)) && !taken.has(key(x, z)) && ground.get(key(x, z)) === PAVE) ground.set(key(x, z), 'light');
  // and wherever the paving is still 8 or more steps from a light (too dark there): the furthest place first, with its mirror images
  // (in a large courtyard the lawns and beds too: two steps sooner, as hedges stand in the way)
  // (counted to the air over the ground: a light in the ground is 1 below it, a lamp 2 above, a statue's head 3)
  const lit = [...out.lamps.map(([x, z]) => [x, z, 2]), ...out.statues.map(([x, z]) => [x, z, 3]), ...cells.filter(([x, z]) => ['light', 'trim'].includes(ground.get(key(x, z)))).map(([x, z]) => [x, z, 1])];
  const wet = new Set(out.pools.flatMap(p => p.cells.map(([x, z]) => key(x, z)))), grass = grand.length ? 6 : 0, bare = cells.filter(([x, z]) => (grass || ground.get(key(x, z)) !== 'green') && !wet.has(key(x, z)) && !taken.has(key(x, z)));
  for (let n = 0; n < (grand.length ? 240 : 40); n++) {
    let best = null, at = [];
    for (const [x, z] of bare) {
      let d = 99; for (const q of lit) d = min(d, abs(q[0] - x) + abs(q[1] - z) + q[2]);
      if (d < (grass && ground.get(key(x, z)) === 'green' ? grass : 8)) continue;
      const rank = [d, -abs(2 * x - box.x0 - box.x1), -abs(2 * z - box.z0 - box.z1)], c = best ? before(rank, best) : 1;
      if (c > 0) { best = rank; at = [[x, z]]; } else if (!c) at.push([x, z]);
    }
    if (!best) break;
    for (const [x, z] of at) { ground.set(key(x, z), 'light'); lit.push([x, z, 1]); }
  }
  out.blocks = [...placed.values()];
  for (const [x, z] of cells) out.ground.push([x, z, ground.get(key(x, z))]);
  return out;
}
