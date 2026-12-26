// Round crossings (DETAIL-PLAN.md section 34): where three or four corridors meet, a round space. The rooms beside it are made longer
// first, by rows and columns put in across the plan (roomsize.js), so that what the circle takes from their corners is made up for and the
// plot grows. Runs on the ground floor's grid, before walls are drawn. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, usable, MAX_PLOT } from './layout.js';
import { stretchRooms } from './roomsize.js';
import { roundPlan, roundCut } from './rounds.js';

const { abs, max, min, ceil, floor } = Math;
const SIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const CROSSING_STYLES = ['ring', 'grid'];
export const crossingsPossible = cfg => CROSSING_STYLES.includes(cfg.style) && (cfg.roomShape || 'rect') === 'rect';

// the round plan of a crossing X by Z blocks, `out` wider than it on each side
const planOf = (X, Z, out) => { const m = max(X, Z) / 2 + out; return roundPlan((m - X / 2) % 1 ? m - 0.5 : m, (m - Z / 2) % 1 ? m - 0.5 : m); };

// The crossings of a grid's corridors: [{ x0, z0, x1, z1, arms: [E, W, S, N] }]
function find({ W, L, type, sid, spaces, cw }) {
  const at = (x, z) => x + W * z, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  const hall = (x, z) => inb(x, z) && type[at(x, z)] === FLOOR && spaces[sid[at(x, z)]]?.kind === 'corridor' && !spaces[sid[at(x, z)]].bridge;
  // (the wall between two corridors that meet counts too: it has a doorway as wide as they are)
  const way = new Uint8Array(W * L);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) way[at(x, z)] = hall(x, z) || inb(x, z) && type[at(x, z)] !== FLOOR && (hall(x - 1, z) && hall(x + 1, z) || hall(x, z - 1) && hall(x, z + 1)) ? 1 : 0;
  const is = (x, z) => inb(x, z) && !!way[at(x, z)];
  // how long the corridor is through each cell, both ways; a crossing's cells are longer than it is wide both ways
  const run = [new Uint16Array(W * L), new Uint16Array(W * L)];
  for (const [r, dx, dz] of [[run[0], 1, 0], [run[1], 0, 1]]) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (is(x, z) && !is(x - dx, z - dz)) { let n = 1; while (is(x + dx * n, z + dz * n)) n++; for (let i = 0; i < n; i++) r[at(x + dx * i, z + dz * i)] = n; }
  const both = (x, z) => is(x, z) && run[0][at(x, z)] >= cw + 3 && run[1][at(x, z)] >= cw + 3, seen = new Uint8Array(W * L), out = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (seen[at(x, z)] || !both(x, z)) continue;
    let w = 1, l = 1; while (both(x + w, z)) w++; while (both(x, z + l)) l++;
    let ok = w > 1 && l > 1 && w < 10 && l < 10;
    for (let c = -1; c <= l; c++) for (let a = -1; a <= w; a++) { const inner = a >= 0 && c >= 0 && a < w && c < l; if (inner) { if (!both(x + a, z + c)) ok = false; seen[at(x + a, z + c)] = 1; } else if (both(x + a, z + c)) ok = false; }
    if (!ok) continue;
    // each side open all along it, or not at all
    const arms = [[x + w, z, 0, 1, l], [x - 1, z, 0, 1, l], [x, z + l, 1, 0, w], [x, z - 1, 1, 0, w]].map(([a, b, dx, dz, n]) => { let q = 0; for (let i = 0; i < n; i++) if (is(a + dx * i, b + dz * i)) q++; return q === n ? 1 : q ? -1 : 0; });
    if (arms.includes(-1) || arms.filter(Boolean).length < 3 || [[x - 1, z - 1], [x + w, z - 1], [x - 1, z + l], [x + w, z + l]].some(q => is(...q))) continue;
    out.push({ x0: x, z0: z, x1: x + w - 1, z1: z + l - 1, arms });
  }
  out.way = way;
  return out;
}

// The cells of a crossing's circle: [i, 'in' | 'cut' (partly inside) | 'edge' (the wall round it)], but for the corridors' own
function cellsOf(q, out, W, L, way) {
  const X = q.x1 - q.x0 + 1, Z = q.z1 - q.z0 + 1, plan = planOf(X, Z, out), cx = (q.x0 + q.x1 + 1) / 2, cz = (q.z0 + q.z1 + 1) / 2, kind = new Map(), list = [];
  const n = ceil(max(plan.A, plan.B)) + 2, X0 = floor(cx) - n, Z0 = floor(cz) - n;
  for (let z = Z0; z <= Z0 + 2 * n; z++) for (let x = X0; x <= X0 + 2 * n; x++) {
    const c = roundCut(plan, x + 0.5 - cx, z + 0.5 - cz, true);
    if (c === 'full') continue;
    if (x < 2 || z < 2 || x > W - 3 || z > L - 3) { if (!way[x + W * z]) return null; continue; }
    kind.set(x + W * z, c === null ? 'in' : 'cut');
  }
  for (const i of [...kind.keys()]) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (!kind.has(i + a + W * b)) kind.set(i + a + W * b, 'edge');
  for (const [i, k] of kind) if (!way[i] || k === 'in') list.push([i, k]);
  return { plan, cx, cz, list };
}

// g: { W, L, type, sid, spaces, links, sym, ground, corridor (its width), odd: do its rooms stay odd, fixed: the ids of rooms with a size of their own, stretch }. Changes the spaces and links in
// place. Returns null where there is none, else { W, L, type, sid, ground, gw, gl, changed: ids, crossings: [{ x, z (its middle), A, B, x0, z0, x1, z1,
// arms }], ring: the cells that are to be wall, lines: what was put in }
export function roundCrossings(g) {
  let { W, L, type, sid, ground } = g;
  const { spaces, sym } = g, fixed = g.fixed || new Set();
  const special = s => !s || s.kind === 'corridor' || s.tower || s.stairTower || s.shape === 'round' || s.shape === 'octagon' || fixed.has(s.id);
  // the images of a crossing on a mirrored plan, itself first
  const orbit = (q, all) => {
    const eq = (a, b) => a.x0 === b.x0 && a.z0 === b.z0 && a.x1 === b.x1 && a.z1 === b.z1, out = [q];
    for (const ax of sym || []) for (const p of out.slice()) { const m = ax === 'x' ? { ...p, x0: W - 1 - p.x1, x1: W - 1 - p.x0 } : { ...p, z0: L - 1 - p.z1, z1: L - 1 - p.z0 }, t = all.find(a => eq(a, m)); if (!t) return null; if (!out.includes(t)) out.push(t); }
    return out;
  };
  // which crossings can be round, on the grid as it is: [{ all: its images, out, cells: of each }]
  const choose = () => {
    const all = find({ W, L, type, sid, spaces, cw: g.corridor }), way = all.way, got = [], done = new Set();
    // the ground outside the building: what the plot's edge reaches without crossing a wall. Nothing round goes within a block of it (a
    // courtyard's ground is free)
    const near = i => { const x = i % W, z = (i / W) | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (x + a >= 0 && z + b >= 0 && x + a < W && z + b < L && type[i + a + W * b] === FLOOR) return true; return false; };
    const open = new Uint8Array(W * L), todo = [], go = i => { if (!open[i] && type[i] !== FLOOR && !near(i)) { open[i] = 1; todo.push(i); } };
    for (let x = 0; x < W; x++) { go(x); go(x + W * (L - 1)); } for (let z = 0; z < L; z++) { go(W * z); go(W * z + W - 1); }
    while (todo.length) { const i = todo.pop(), x = i % W, z = (i / W) | 0; if (x) go(i - 1); if (x < W - 1) go(i + 1); if (z) go(i - W); if (z < L - 1) go(i + W); }
    const solid = i => { const x = i % W, z = (i / W) | 0; if (x < 1 || z < 1 || x > W - 2 || z > L - 2) return false; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (open[i + a + W * b]) return false; return true; };
    const mid = q => abs(q.x0 + q.x1 + 1 - W) + abs(q.z0 + q.z1 + 1 - L);
    for (const q of all.slice().sort((a, b) => b.arms.filter(Boolean).length - a.arms.filter(Boolean).length || mid(a) - mid(b) || a.z0 - b.z0 || a.x0 - b.x0)) {
      if (done.has(q)) continue;
      const images = orbit(q, all); if (!images) continue; images.forEach(p => done.add(p));
      for (const out of [3, 2]) {
        const cells = images.map(p => cellsOf(p, out, W, L, way));
        if (cells.some(c => !c)) continue;
        // only rooms and the walls between them, never past the outside wall; and clear of the other round crossings
        const taken = new Set(got.flatMap(o => o.cells).flatMap(c => c.list.map(e => e[0]))); let ok = true;
        for (const c of cells) { for (const [i] of c.list) if (taken.has(i) || !(way[i] || (type[i] === FLOOR ? !special(spaces[sid[i]]) : solid(i)))) { ok = false; break; } c.list.forEach(e => taken.add(e[0])); if (!ok) break; }
        if (ok) { got.push({ images, out, cells }); break; }
      }
    }
    return got;
  };
  let got = choose();
  if (!got.length) return null;
  const W0 = W, L0 = L, changed = new Set(); let lines = [];
  // ---- make the rooms longer, each until it wins back the floor it loses and keeps 6 blocks of straight wall, a line in several of them
  // at once where it can
  if (g.stretch !== false) {
    const box = new Map(), lost = new Map();
    for (let i = 0; i < W * L; i++) if (type[i] === FLOOR) { const x = i % W, z = (i / W) | 0, b = box.get(sid[i]); if (!b) box.set(sid[i], { x0: x, x1: x, z0: z, z1: z }); else { b.x0 = min(b.x0, x); b.x1 = max(b.x1, x); b.z0 = min(b.z0, z); b.z1 = max(b.z1, z); } }
    for (const { cells } of got) for (const { list } of cells) {
      const own = new Map();
      for (const [i] of list) if (type[i] === FLOOR && spaces[sid[i]].kind !== 'corridor') { const x = i % W, z = (i / W) | 0, b = own.get(sid[i]); if (!b) own.set(sid[i], { x0: x, x1: x, z0: z, z1: z, n: 1 }); else { b.n++; b.x0 = min(b.x0, x); b.x1 = max(b.x1, x); b.z0 = min(b.z0, z); b.z1 = max(b.z1, z); } }
      // (from a corner it takes a little both ways; from the middle of a side, a strip along it)
      for (const [id, b] of own) { const r = box.get(id), e = lost.get(id) || [0, 0, 0]; e[2] += b.n; if (b.x0 === r.x0 || b.x1 === r.x1) e[0] += b.x1 - b.x0 + 1; if (b.z0 === r.z0 || b.z1 === r.z1) e[1] += b.z1 - b.z0 + 1; lost.set(id, e); }
    }
    const even = n => 2 * ceil(n / 2), want = new Map();
    for (const [id, [a, b, n]] of lost) {
      const r = box.get(id), w = r.x1 - r.x0 + 1, l = r.z1 - r.z0 + 1; let k = 0; while (k < 6 && (w + (a ? k : 0)) * (l + (b ? k : 0)) < w * l + n) k += 2;
      want.set(id, { w: a ? max(w + k, min(w + 6, w + even(a + 6 - w))) : 0, l: b ? max(l + k, min(l + 6, l + even(b + 6 - l))) : 0 });
    }
    const st = stretchRooms({ W, L, type, sid, spaces, sym, ground }, want, MAX_PLOT, [], { share: true, fixed, even: g.odd });
    if (st) { ({ W, L, type, sid, ground, lines } = st); for (const s of spaces) if (s.area) changed.add(s.id); got = choose(); }
  }
  // ---- and cut the circles
  const ring = [], crossings = [];
  const runOf = lk => {                                // the longest straight stretch of wall between two spaces
    let best = 0;
    for (const [d, e] of [[1, W], [W, 1]]) { const n = new Map(); for (let i = W; i < W * L - W; i++) if (type[i] !== FLOOR && type[i - d] === FLOOR && type[i + d] === FLOOR && (sid[i - d] === lk.a && sid[i + d] === lk.b || sid[i - d] === lk.b && sid[i + d] === lk.a)) { const k = (n.get(i - e) || 0) + 1; n.set(i, k); best = max(best, k); } }
    return best;
  };
  const areas = () => { const n = new Map(); for (let i = 0; i < W * L; i++) if (type[i] === FLOOR) n.set(sid[i], (n.get(sid[i]) || 0) + 1); return n; };
  const boxOf = id => { let x0 = W, z0 = L, x1 = 0, z1 = 0; for (let i = 0; i < W * L; i++) if (type[i] === FLOOR && sid[i] === id) { const x = i % W, z = (i / W) | 0; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); } return { x0, z0, x1, z1 }; };
  const inOne = id => { let s = -1, all = 0; for (let i = 0; i < W * L; i++) if (type[i] === FLOOR && sid[i] === id) { all++; s = i; } if (s < 0) return false; const seen = new Set([s]), todo = [s]; while (todo.length) { const i = todo.pop(); for (const d of [1, -1, W, -W]) if (type[i + d] === FLOOR && sid[i + d] === id && !seen.has(i + d)) { seen.add(i + d); todo.push(i + d); } } return seen.size === all; };
  for (const { images, cells } of got) {
    const keep = [type.slice(), sid.slice(), g.links.map(lk => ({ ...lk }))], was = areas(), sizes = g.odd ? new Map(spaces.map(s => [s.id, boxOf(s.id)])) : null, touched = new Set(), wide = new Map(g.links.map(lk => [`${lk.a},${lk.b}`, runOf(lk)]));
    images.forEach((q, n) => {
      const { list } = cells[n];
      // the corridors that meet here are one from now on
      const ids = new Set(); for (let z = q.z0 - 3; z <= q.z1 + 3; z++) for (let x = q.x0 - 3; x <= q.x1 + 3; x++) { const inX = x >= q.x0 && x <= q.x1, inZ = z >= q.z0 && z <= q.z1, i = x + W * z; if (inX !== inZ || inX && inZ) if (type[i] === FLOOR && spaces[sid[i]].kind === 'corridor') ids.add(sid[i]); }
      const main = [...ids].sort((a, b) => (was.get(b) || 0) - (was.get(a) || 0) || a - b)[0];
      for (const id of ids) if (id !== main) { for (let i = 0; i < W * L; i++) if (type[i] === FLOOR && sid[i] === id) sid[i] = main; for (const lk of g.links) { if (lk.a === id) lk.a = main; if (lk.b === id) lk.b = main; } }
      for (const [i, k] of list) { if (type[i] === FLOOR && sid[i] !== main) touched.add(sid[i]); if (k === 'in') { type[i] = FLOOR; sid[i] = main; } else { type[i] = 0; sid[i] = -1; } }
    });
    for (let i = g.links.length - 1; i >= 0; i--) if (g.links[i].a === g.links[i].b) g.links.splice(i, 1);
    const now = areas(), lay = { W, L, type, sid };
    let ok = [...touched].every(id => (now.get(id) || 0) >= 0.6 * was.get(id) && inOne(id));
    if (ok) for (const id of touched) { const box = boxOf(id), b = sizes?.get(id); if (!usable(lay, { id, area: now.get(id), box }) || b && ((b.x1 - b.x0 - box.x1 + box.x0) % 2 || (b.z1 - b.z0 - box.z1 + box.z0) % 2)) ok = false; }
    // (every doorway still has its straight piece of wall)
    if (ok) ok = g.links.every(lk => { const w = wide.get(`${lk.a},${lk.b}`); return w === undefined ? runOf(lk) > 0 : runOf(lk) >= min(w, lk.width + 2, max(lk.width, 1)); });
    if (!ok) { type.set(keep[0]); sid.set(keep[1]); g.links.length = 0; g.links.push(...keep[2]); continue; }
    touched.forEach(id => changed.add(id));
    images.forEach((q, n) => { const { plan, cx, cz, list } = cells[n]; crossings.push({ x: cx, z: cz, A: plan.A, B: plan.B, x0: q.x0, z0: q.z0, x1: q.x1, z1: q.z1, arms: q.arms }); for (const [i, k] of list) if (k !== 'in') ring.push(i); });
  }
  if (!crossings.length && W === W0 && L === L0) return null;
  const n = areas(); for (const s of spaces) { if (s.area && (n.get(s.id) || 0) !== s.area) changed.add(s.id); s.area = n.get(s.id) || 0; if (!s.area) s.rects = []; }
  return { W, L, type, sid, ground, gw: W - W0, gl: L - L0, changed, crossings, ring, lines };
}

// The cells of a crossing, once built: [[x, z, the shape its wall is cut to, or null where it is floor all over]]
export function crossingCells(q) {
  const plan = roundPlan(q.A, q.B), out = [];
  for (let z = floor(q.z - q.B); z < q.z + q.B; z++) for (let x = floor(q.x - q.A); x < q.x + q.A; x++) { const c = roundCut(plan, x + 0.5 - q.x, z + 0.5 - q.z, true); if (c !== 'full') out.push([x, z, c]); }
  return out;
}

// Cuts the blocks of its wall round, from the floor to the ceiling, with the corridor's own floor and ceiling under and over them, and the
// wall's own blocks all the way round in place of the corner posts. tall: how high the highest room's
// walls go on above it, tiles: is its floor drawn in tiles after this. put(x, y, z, block or undefined for air, shape). model.rounds: the
// crossings, with the blocks of the floor and of the border along its walls
export function layCrossings({ model, lay, cfg, y, high, tall = high, tiles, put }) {
  if (cfg.shapes === false) return;
  const { W, L, vox, pal } = model, at = (x, h, z) => pal[vox[x + W * (z + L * h)]], solid = p => !!p && p.shape == null && !p.glow && !p.light && !p.detail, T = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? 0 : lay.type[x + W * z];
  const id = p => p ? `${p.id}|${p.meta | 0}` : '', v = (x, h, z) => vox[x + W * (z + L * h)], most = (list, ok = solid) => { const n = new Map(); for (const p of list) if (ok(p)) n.set(id(p), [(n.get(id(p))?.[0] || 0) + 1, p]); return [...n].sort((a, b) => b[1][0] - a[1][0] || (a[0] < b[0] ? -1 : 1))[0]?.[1][1]; };
  model.rounds = (lay.rounds || []).map(q => {
    const cells = crossingCells(q), mine = new Set(cells.map(([x, z]) => x + W * z)), inside = cells.filter(([x, z]) => T(x, z) === FLOOR), n = ceil(max(q.A, q.B)) + 5;
    // the straight walls of the corridors that meet here, and the floor along them
    const walls = [], along = [];
    for (let z = floor(q.z) - n; z <= q.z + n; z++) for (let x = floor(q.x) - n; x <= q.x + n; x++) if (T(x, z) === WALL && !mine.has(x + W * z)) for (const [a, b] of SIDE) {
      const f = [x + a, z + b]; if (T(...f) !== FLOOR || mine.has(f[0] + W * f[1]) || lay.spaces[lay.sid[f[0] + W * f[1]]]?.kind !== 'corridor' || [1, -1].some(d => T(x + b * d, z + a * d) !== WALL || T(f[0] + b * d, f[1] + a * d) !== FLOOR)) continue;
      const col = []; for (let h = y + 1; h <= y + high; h++) col.push(at(x, h, z)); if (col.every(solid)) walls.push({ x, z, col, key: col.map(id).join(), more: Array.from({ length: tall - high }, (_, i) => at(x, y + high + 1 + i, z)) }); along.push(at(f[0], y, f[1]));
    }
    // (the pattern most of them share, or the nearest to each block where the rooms behind them differ)
    const tally = new Map(); for (const w of walls) tally.set(w.key, (tally.get(w.key) || 0) + 1);
    // (posts are one block all the way up: not those, where the walls have a band)
    const posts = w => new Set(w.col.map(id)).size < 2, banded = walls.some(w => !posts(w)), usual = walls.filter(w => tally.get(w.key) > 1 && (banded ? !posts(w) : tally.get(w.key) * 3 >= walls.length));
    const wallFor = (x, z) => { let best = null; for (const w of usual) { const d = (w.x - x) ** 2 + (w.z - z) ** 2; if (!best || d < best.d || d === best.d && (tally.get(w.key) > tally.get(best.w.key) || tally.get(w.key) === tally.get(best.w.key) && w.key < best.w.key)) best = { d, w }; } return best?.w; };
    const middle = inside.filter(([x, z]) => SIDE.every(([a, b]) => T(x + a, z + b) === FLOOR)), under = most(middle.map(([x, z]) => at(x, y, z))), over = most(middle.map(([x, z]) => at(x, y + high + 1, z))), trim = most(along, p => !!p && p.shape == null && !p.detail);
    for (const [x, z] of inside) { if (tiles && under && v(x, y, z)) put(x, y, z, under); for (const h of [y + 1, y + high]) if (at(x, h, z)?.shape != null && !at(x, h, z).glow) put(x, h, z); }      // (no slopes along its walls)
    const ring = new Map(); for (const [x, z, c] of cells) if (T(x, z) === WALL) ring.set(x + W * z, [x, z, c]);
    for (const [x, z] of inside) for (const [a, b] of SIDE) if (T(x + a, z + b) === WALL && !ring.has(x + a + W * (z + b))) ring.set(x + a + W * (z + b), [x + a, z + b, null]);
    // (and the blocks behind those, but for the posts at the corridors' mouths)
    const plan = roundPlan(q.A, q.B);
    for (let z = floor(q.z) - n; z <= q.z + n; z++) for (let x = floor(q.x) - n; x <= q.x + n; x++) if (T(x, z) === WALL && !ring.has(x + W * z) && plan.out(x + 0.5 - q.x, z + 0.5 - q.z) < 3.5 && !SIDE.some(([a, b]) => T(x + a, z + b) === FLOOR && !mine.has(x + a + W * (z + b)) && lay.spaces[lay.sid[x + a + W * (z + b)]]?.kind === 'corridor')) ring.set(x + W * z, [x, z, null]);
    for (const [x, z, c] of ring.values()) {
      if (c) { if (under) put(x, y, z, under); if (over) put(x, y + high + 1, z, over); }
      const w = wallFor(x, z), post = at(x, y + high, z);
      if (w) w.more.forEach((b, i) => { const p = at(x, y + high + 1 + i, z); if (solid(b) && solid(p) && id(p) === id(post)) put(x, y + high + 1 + i, z, b); });      // (a higher room's wall, up to its own ceiling)
      for (let h = y + 1; h <= y + high; h++) { const p = w?.col[h - y - 1] || at(x, h, z); if (p) put(x, h, z, { ...p, glow: false, light: 0 }, c || undefined); }
    }
    // (the slopes that fill the corners of the wall on the rooms' side, in the wall's blocks too)
    for (let z = floor(q.z) - n; z <= q.z + n; z++) for (let x = floor(q.x) - n; x <= q.x + n; x++) {
      if (T(x, z) !== FLOOR || mine.has(x + W * z) || plan.out(x + 0.5 - q.x, z + 0.5 - q.z) > 4.5 || lay.spaces[lay.sid[x + W * z]]?.kind === 'corridor') continue;
      const w = wallFor(x, z), slope = h => { const p = at(x, h, z); return p && p.shape != null && !p.glow && !p.detail ? p : null; };
      if (w && slope(y + 2) && slope(y + 3)) for (let h = y + 1; h <= y + tall; h++) { const p = slope(h), b = w.col[h - y - 1] || w.more[h - y - 1 - high]; if (p && solid(b)) put(x, h, z, { ...b, glow: false, light: 0 }, { shape: p.shape, side: p.side, turn: p.turn }); }
    }
    return { ...q, under, trim: trim && under && id(trim) !== id(under) ? trim : null };
  });
}

// Its floor: the border along the corridors' walls carried on round it, and a ring in the middle, under the dome's
export function planCrossings({ model, onFloor, v, has, add }) {
  if (!model.rounds?.length) return;
  onFloor(0);
  const Y = model.storeys[0].y;
  for (const q of model.rounds) {
    if (!q.trim) continue;
    const plan = roundPlan(q.A, q.B), w = 8 * (q.x1 - q.x0 + 1), l = 8 * (q.z1 - q.z0 + 1), ring = 4 * (q.A + q.B);
    for (const [x, z] of crossingCells(q)) {
      const X = 16 * (q.x - x), Z = 16 * (q.z - z); if (has(x, Y, z) || !v(x, Y, z)) continue;
      const f = (a, c) => { const s = a + 0.5 - X, t = c + 0.5 - Z, e = max(-16 * plan.out(s / 16, t / 16), q.arms[s > 0 ? 0 : 1] ? l - abs(t) : -99, q.arms[t > 0 ? 2 : 3] ? w - abs(s) : -99), r = Math.hypot(s, t); return e < 16 && e > 0 || abs(r - ring) < 4 || r < 9 ? 'ink' : 'body'; };
      let n = 0; for (let a = 0; a < 16; a++) for (let c = 0; c < 16; c++) if (f(a, c) === 'ink') n++;
      if (n) add(x, Y, z, 'vaults', 'Floor of a round crossing', `crossing|${X}|${Z}|${q.A}|${q.B}|${w}|${l}|${q.arms}`, m => ({ at: (a, b, c) => m[f(a, c)] }), { mat: q.under, ink: q.trim });
    }
  }
}
