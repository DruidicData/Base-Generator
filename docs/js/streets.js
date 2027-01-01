// Tunnels in place of streets (DETAIL-PLAN.md, section 41): in a district, one glazed tunnel (tunnels.js) runs along its main street, or
// four round its square, and from every building's front door another leads to it, along the roads where it can. layTunnels works on the finished ground plan and changes
// it: every tunnel becomes a hallway of its own (bridge, spoke), straight, w wide, with a doorway in each wall where another meets it. The
// roads become lawn. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { OUT, FLOOR, WALL, DOOR, GROUND } from './layout.js';
import { bayAt, roundIn } from './rounds.js';

const { abs, max, min, floor, hypot } = Math;
export const STREET_STYLES = ['city', 'town', 'suburb', 'village', 'warehouse', 'industrial', 'campus'];
export const streetsOn = cfg => cfg.fineDetail === 'tiles' && !!cfg.tunnelStreets && cfg.tunnelStreets !== 'off' && STREET_STYLES.includes(cfg.style || '');
const DIRS = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] }, STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

const paved1 = g => g === GROUND.ROAD || g === GROUND.LINE || g === GROUND.WALK || g === GROUND.PATH || g === GROUND.PLAZA;
// The open ground that can be walked to from the plot's edge (paved: from the streets, paths and squares, without leaving the plot),
// by ways 2 wide or more (alley: or 1): a gap of 1 is often walled up once every floor is laid out
const openAir = ({ W, L, type, ground }, paved, alley) => {
  const o = new Uint8Array(W * L), st = [], bare = (x, z) => x < 0 || z < 0 || x >= W || z >= L || type[x + W * z] === OUT;
  const go = (x, z) => { if (x < 0 || z < 0 || x >= W || z >= L || o[x + W * z] || !bare(x, z) || !alley && ![-1, 1].some(a => [-1, 1].some(b => bare(x + a, z) && bare(x, z + b) && bare(x + a, z + b)))) return; o[x + W * z] = 1; st.push([x, z]); };
  if (paved) { for (let i = 0; i < W * L; i++) if (paved1(ground?.[i])) go(i % W, (i / W) | 0); } else for (let x = 0; x < W; x++) { go(x, 0); go(x, L - 1); } if (!paved) for (let z = 0; z < L; z++) { go(0, z); go(W - 1, z); }
  while (st.length) { const [x, z] = st.pop(); for (const [a, b] of STEPS) go(x + a, z + b); }
  return o;
};
const frontOpen = ({ W, L }, air, q, how = 'some', edge = true) => { const [a, b] = DIRS[q.side]; return q.cells[how](([x, z]) => x + a < 0 || z + b < 0 || x + a >= W || z + b >= L ? edge : air[x + a + W * (z + b)]); };
// A front door shut in by another building or a tunnel moves along its wall, or to another wall of that room, where the way out is open:
// to the one nearest a road or path. In a mirrored plan its images move with it. (streets: the way out has to come from the streets; a
// door with only an alley 1 wide keeps it where no wall has better)
export function freeDoors(lay, sym, streets) {
  const { W, L, type, sid, entrances, ground } = lay, T = (x, z) => x >= 0 && z >= 0 && x < W && z < L ? type[x + W * z] : OUT; let air = null, any = null, alley = null;
  const flip = (q, ax) => ({ side: ax === 'x' ? { E: 'W', W: 'E' }[q.side] || q.side : { N: 'S', S: 'N' }[q.side] || q.side, cells: q.cells.map(([x, z]) => ax === 'x' ? [W - 1 - x, z] : [x, L - 1 - z]) }), key = q => q.side + q.cells.map(c => c.join()).sort().join(';');
  for (const e of entrances) {
    if (e.joined || e.gate) continue; air ||= openAir(lay, streets); if (frontOpen(lay, air, e, 'some', !streets)) continue;
    let set = [[e, q => q]]; for (const ax of sym || []) for (const [g, fn] of [...set]) { const k = key(flip(g, ax)), h = entrances.find(f => key(f) === k); if (h !== g) set.push([h, q => flip(fn(q), ax)]); }
    if (set.some(q => !q[0])) continue;
    const box = { x0: W, z0: L, x1: -1, z1: -1 }; for (let i = 0; i < W * L; i++) if (sid[i] === e.space && type[i] === FLOOR) { const x = i % W, z = (i / W) | 0; box.x0 = min(box.x0, x); box.x1 = max(box.x1, x); box.z0 = min(box.z0, z); box.z1 = max(box.z1, z); }
    const fits = (g, q, from, edge) => { const [m, n] = DIRS[q.side]; return frontOpen(lay, from, q, 'every', edge) && q.cells.every(([x, z]) => T(x, z) === WALL && T(x - m, z - n) === FLOOR && sid[x - m + W * (z - n)] === g.space); };
    const n = e.cells.length; let best = null;
    const find = (from, edge) => { for (const side of [e.side, ...['S', 'E', 'W', 'N'].filter(s => s !== e.side)]) {
      const [a, b] = DIRS[side], lo = a ? box.z0 : box.x0, hi = a ? box.z1 : box.x1, line = a ? (a > 0 ? box.x1 + 1 : box.x0 - 1) : b > 0 ? box.z1 + 1 : box.z0 - 1, mid = (lo + hi - n + 1) / 2;
      for (let t = lo; t + n - 1 <= hi; t++) {
        const q = { side, cells: Array.from({ length: n }, (_, i) => a ? [line, t + i] : [t + i, line]) }; if (!set.every(([g, fn]) => fits(g, fn(q), from, edge))) continue;
        let way = 1; const [x, z] = q.cells[n >> 1]; while (way < 16 && !paved1(ground?.[x + a * way + W * (z + b * way)]) && T(x + a * way, z + b * way) === OUT) way++;
        const far = 3 * way + abs(t - mid) + (side === e.side ? 0 : 6); if (!best || far < best.far) best = { far, q };
      }
    } };
    find(air, !streets);
    if (!best && streets) { alley ||= openAir(lay, true, true); if (frontOpen(lay, alley, e, 'some', false)) continue; any ||= openAir(lay); find(any, true); }
    if (!best) continue;
    for (const [g, fn] of set) { const q = fn(best.q); for (const [x, z] of g.cells) type[x + W * z] = WALL; for (const [x, z] of q.cells) type[x + W * z] = DOOR; g.side = q.side; g.cells = q.cells; }
  }
}

// lay: { W, L, type, sid, spaces, doors, entrances, ground }; corridor: how wide corridors are; sym: the axes the plan mirrors on, or null.
// Returns { made, left }: how many tunnels there are, and how many buildings none could reach
export function layTunnels(lay, corridor, sym = null, square = false) {
  const { W, L, type, sid, spaces, doors, entrances, ground } = lay, at = (x, z) => x + W * z, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  sym = sym || [];
  // (in line with the middle of a mirrored plan, so as wide as fits there)
  let w = max(3, min(5, corridor | 0));
  if (sym.length && (W - w) % 2 && sym.includes('x') || sym.includes('z') && (L - w) % 2) w += w < 5 ? 1 : -1;
  if (sym.length === 2 && ((W - w) % 2 || (L - w) % 2)) return { made: 0, left: entrances.length };
  // (a doorway and its mirror image that overlap are one)
  for (let i = 0; i < entrances.length; i++) for (let j = entrances.length - 1; j > i; j--) {
    const a = entrances[i], b = entrances[j], has = c => a.cells.some(q => q[0] === c[0] && q[1] === c[1]);
    if (a.side === b.side && a.space === b.space && b.cells.some(has)) { a.cells = [...a.cells, ...b.cells.filter(c => !has(c))].sort((p, q) => p[0] - q[0] || p[1] - q[1]); entrances.splice(j, 1); }
  }
  const made = [], tube = new Set(), T = (x, z) => inb(x, z) ? type[at(x, z)] : -1;
  const street = (x, z) => { const g = ground?.[at(x, z)]; return g === GROUND.ROAD || g === GROUND.LINE || g === GROUND.PATH || g === GROUND.PLAZA ? 0 : g === GROUND.WALK ? 0.4 : 1.2; };
  // is every cell from (x0, z0) to (x1, z1) open ground (and in from the plot's edge)?
  const clear = (x0, z0, x1, z1) => { if (x0 < 1 || z0 < 1 || x1 > W - 2 || z1 > L - 2) return false; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (type[at(x, z)] !== OUT) return false; return true; };
  // the row of cells d beyond the block w wide at (x, z), on its side [dx, dz]; ends: with the one before it and the one after
  const row = (x, z, dx, dz, d, ends = 0) => Array.from({ length: w + 2 * ends }, (_, i) => dx ? [dx > 0 ? x + w - 1 + d : x - d, z + i - ends] : [x + i - ends, dz > 0 ? z + w - 1 + d : z - d]);
  const isTube = ([x, z]) => T(x, z) === FLOOR && tube.has(sid[at(x, z)]);
  // a doorway into a tunnel can go here: its wall right along, and its floor right behind that
  const meets = (x, z, [dx, dz]) => {
    if (!isTube(dx ? [dx > 0 ? x + w + 1 : x - 2, z] : [x, dz > 0 ? z + w + 1 : z - 2])) return -1;
    const wall = row(x, z, dx, dz, 1, 1), behind = row(x, z, dx, dz, 2); if (!behind.every(isTube)) return -1;
    const id = sid[at(...behind[0])]; return wall.every(([a, b]) => T(a, b) === WALL) && behind.every(([a, b]) => sid[at(a, b)] === id) ? id : -1;
  };
  // one tunnel: its floor, and walls round it on open ground
  const known = new Uint8Array(W * L), dead = new Uint8Array(W * L), beside = new Uint8Array(W * L), NEAR = 8;      // (beside: a tunnel is close by)
  const stamp = (x0, z0, x1, z1, ew) => {
    dead.fill(0);
    for (let z = max(0, z0 - w - 3); z <= min(L - 1, z1 + 3); z++) for (let x = max(0, x0 - w - 3); x <= min(W - 1, x1 + 3); x++) known[at(x, z)] = 0;
    for (let z = max(0, z0 - NEAR); z <= min(L - 1, z1 + NEAR); z++) for (let x = max(0, x0 - NEAR); x <= min(W - 1, x1 + NEAR); x++) beside[at(x, z)] = 1;
    const id = spaces.length, s = { id, kind: 'corridor', name: 'Tunnel', rects: [{ x0, z0, x1, z1 }], area: (x1 - x0 + 1) * (z1 - z0 + 1), bridge: true, spoke: true, street: true, ew, wide: w };
    spaces.push(s); tube.add(id); made.push(s);
    for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) { const i = at(x, z); if (x >= x0 && x <= x1 && z >= z0 && z <= z1) { type[i] = FLOOR; sid[i] = id; } else if (type[i] === OUT) { type[i] = WALL; sid[i] = -1; } }
    return s;
  };
  const doorway = (a, b, cells) => { for (const [x, z] of cells) { type[at(x, z)] = DOOR; sid[at(x, z)] = -1; } doors.push({ a, b, cells }); };
  const flip = ax => ([x, z]) => ax === 'x' ? [W - 1 - x, z] : [x, L - 1 - z];

  // ---- the main street: the longest way straight through, along a road and near the middle
  let main = null, mains = [];
  const spots = entrances.map(e => e.cells[e.cells.length >> 1]);
  for (const ew of [true, false]) {
    const N = ew ? W : L, M = ew ? L : W, along = ew ? 'x' : 'z', across = ew ? 'z' : 'x', cell = (u, c) => ew ? [u, c] : [c, u];
    for (let c = 2; c + w + 1 < M; c++) {
      if (sym.includes(across) && 2 * c + w !== M) continue;
      const good = u => { for (let i = -1; i <= w; i++) if (T(...cell(u, c + i)) !== OUT) return false; return true; };
      for (let u = 1; u < N - 1; u++) {
        if (!good(u)) continue;
        let e = u, road = 0; for (; e < N - 1 && good(e); e++) { let g = 0; for (let i = 0; i < w; i++) g += street(...cell(e, c + i)) === 0 ? 1 : 0; road += g / w; }
        let a = u + 1, b = e - 2; u = e;
        if (sym.includes(along)) { const m = max(a, N - 1 - b); a = m; b = N - 1 - m; }
        if (b - a + 1 < 11) continue;
        const near = spots.filter(q => { const [p, d] = ew ? q : [q[1], q[0]]; return p >= a && p <= b && abs(d - c - w / 2) < 16; }).length;
        const rank = (b - a) * 0.4 + road + near * 9 - abs(2 * c + w - M) * 0.35;
        if (!main || rank > main.rank) main = { rank, near, ew, a, b, c };
      }
    }
  }
  // ---- or four in a ring round what stands in the middle: the square of a town, and a mirrored plan with no way through
  const loop = () => {
    const sum = new Int32Array((W + 1) * (L + 1)), S = (x, z) => sum[x + (W + 1) * z];
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) sum[x + 1 + (W + 1) * (z + 1)] = S(x, z + 1) + S(x + 1, z) - S(x, z) + (type[at(x, z)] !== OUT ? 1 : 0);
    const open = (x0, z0, x1, z1) => x0 > 0 && z0 > 0 && x1 < W - 1 && z1 < L - 1 && S(x1 + 1, z1 + 1) - S(x0, z1 + 1) - S(x1 + 1, z0) + S(x0, z0) === 0;
    let b = null; if (ground && !sym.length) for (let i = 0; i < W * L; i++) if (ground[i] === GROUND.PLAZA) { const x = i % W, z = (i / W) | 0; if (!b) b = [x, z, x, z]; else b = [min(b[0], x), min(b[1], z), max(b[2], x), max(b[3], z)]; }
    const mx = b ? b[0] + b[2] + 1 : W, mz = b ? b[1] + b[3] + 1 : L; let best = null;
    // (nx, nz: its size over all, walls left out; in line with the middle)
    for (let nx = 4 * w + (mx + 4 * w) % 2; nx < W - 2; nx += 2) for (let nz = 4 * w + (mz + 4 * w) % 2; nz < L - 2; nz += 2) {
      const x0 = (mx - nx) / 2, z0 = (mz - nz) / 2, x1 = x0 + nx - 1, z1 = z0 + nz - 1, e = w + 1;
      if (!open(x0 - 1, z0 - 1, x1 + 1, z0 + w) || !open(x0 - 1, z1 - w, x1 + 1, z1 + 1) || !open(x0 - 1, z0 - 1, x0 + w, z1 + 1) || !open(x1 - w, z0 - 1, x1 + 1, z1 + 1)) continue;
      const near = spots.filter(([x, z]) => { const h = max(abs(2 * x + 1 - mx) - nx, abs(2 * z + 1 - mz) - nz) / 2; return h > -w - 12 && h < 14; }).length, rank = near * 9 - (nx + nz) * 0.2;
      if (!best || rank > best.rank) best = { rank, near, list: [[x0, z0, x1, z0 + w - 1, true], [x0, z1 - w + 1, x1, z1, true], [x0, z0 + e, x0 + w - 1, z1 - e, false], [x1 - w + 1, z0 + e, x1, z1 - e, false]] };
    }
    return best;
  };
  const round = !main || square ? loop() : null;
  if (round && (!main || round.near >= main.near)) {
    mains = round.list.map(q => stamp(...q)); main = null;
    for (const v of [2, 3]) for (const h of [0, 1]) { const q = mains[v].rects[0], z = h ? q.z1 + 1 : q.z0 - 1; doorway(mains[h].id, mains[v].id, Array.from({ length: w }, (_, i) => [q.x0 + i, z])); }
  } else if (!main) return { made: 0, left: entrances.length };
  else { const { ew, a, b, c } = main; main = stamp(...(ew ? [a, c, b, c + w - 1] : [c, a, c + w - 1, b]), ew); mains = [main]; }

  // ---- from each front door to the nearest tunnel: the cheapest way, with few turns. To go on beside another tunnel costs far more than
  // to join it, through the wall they share or by a short way across
  const free = (x, z) => { if (!inb(x, z)) return false; const i = at(x, z); if (!known[i]) known[i] = clear(x - 1, z - 1, x + w, z + w) ? 1 : 2; return known[i] === 1; };
  const route = (e, inside) => {
    const [dx, dz] = DIRS[e.side], xs = e.cells.map(q => q[0]), zs = e.cells.map(q => q[1]), lo = [min(...xs), min(...zs)], n = e.cells.length;
    const d0 = STEPS.findIndex(q => q[0] === dx && q[1] === dz), side = dx ? lo[1] : lo[0], best = new Map(), heap = [], from = new Map();
    const push = (cost, key, end) => { heap.push([cost, key, end]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[i][0] <= heap[k][0]) break; [heap[i], heap[k]] = [heap[k], heap[i]]; i = k; } } return top; };
    const cost = (x, z) => { let g = 0; for (const [a, b] of [[x, z], [x + w - 1, z + w - 1], [x + (w >> 1), z + (w >> 1)]]) g += street(a, b); return 1 + g / 3 + 2.5 * beside[at(x + (w >> 1), z + (w >> 1))]; };
    // (dead: no way from there to a tunnel, as an earlier search found)
    const add = (c, x, z, d, was) => { if (dead[at(x, z)]) return; const k = (x + W * z) * 4 + d; if (best.has(k) && best.get(k) <= c) return; best.set(k, c); from.set(k, was); push(c, k); };
    // (over the middle of the door, or a block off it where that is even and the tunnel odd)
    const offs = [floor((n - w) / 2), Math.ceil((n - w) / 2)];
    for (const o of new Set(offs)) {
      const s = side + o, x = dx ? (dx > 0 ? lo[0] + 1 : lo[0] - w) : s, z = dz ? (dz > 0 ? lo[1] + 1 : lo[1] - w) : s;
      const a = dx ? [x + (dx > 0 ? 0 : -1), z - 1, x + (dx > 0 ? w : w - 1), z + w] : [x - 1, z + (dz > 0 ? 0 : -1), x + w, z + (dz > 0 ? w : w - 1)];
      // (straight into a tunnel that passes 1 to w blocks off)
      for (let m = 1; m <= w; m++) {
        const bx = x - dx * (w - m), bz = z - dz * (w - m), strip = Array.from({ length: m }, (_, i) => row(x - dx * w, z - dz * w, dx, dz, i + 1, 1)).flat();
        if (!strip.every(([p, q]) => T(p, q) === OUT)) break;
        const id = meets(bx, bz, [dx, dz]); if (id >= 0 && inside(bx, bz)) return { id, start: [x, z], d0, turns: [], end: [bx, bz], d: d0, o };
      }
      if (clear(...a) && inside(x, z)) add(o === offs[0] ? 0 : 0.5, x, z, d0, null);
    }
    while (heap.length) {
      const [c, k, last] = pop(); if (!last && c > best.get(k)) continue;
      const turnsTo = () => { const turns = []; let q = k, start = null; while (q != null) { const p = from.get(q); if (p == null) start = q; else if (p % 4 !== q % 4) turns.unshift([(p >> 2) % W, ((p >> 2) / W) | 0, q % 4]); q = p; } return { start: [(start >> 2) % W, ((start >> 2) / W) | 0], turns }; };
      if (last) { const { start, turns } = turnsTo(); return { id: last.id, start, d0, turns: [...turns, ...last.turn], end: last.end, d: last.d }; }
      const d = k % 4, x = (k >> 2) % W, z = ((k >> 2) / W) | 0, [sx, sz] = STEPS[d];
      const id = meets(x, z, STEPS[d]);
      if (id >= 0) return { id, d0, ...turnsTo(), end: [x, z], d };
      if (c > 400) break;
      // (a step on; the last one stops with its far wall on a tunnel's)
      const nx = x + sx, nz = z + sz;
      if (inside(nx, nz) && (free(nx, nz) || meets(nx, nz, STEPS[d]) >= 0 && clear(...(sx ? [min(x, nx), nz - 1, max(x, nx) + w - 1, nz + w] : [nx - 1, min(z, nz), nx + w, max(z, nz) + w - 1])))) add(c + cost(nx, nz), nx, nz, d, k);
      if (!free(x, z)) continue;
      // (a turn: this tunnel ends here, and the next starts from its side, w or more long)
      for (const t of [(d + 1) % 4, (d + 3) % 4]) {
        const [a, b] = STEPS[t];
        if (beside[at(x, z)]) for (let m = 1; m <= w + 2; m++) {
          if (m > 1 && !row(x, z, a, b, m - 1, 1).every(([p, q]) => T(p, q) === OUT)) break;
          const end = [x + a * (m - 1), z + b * (m - 1)], id = m === 2 ? -1 : meets(...end, STEPS[t]);
          if (id >= 0 && inside(...end)) push(c + (m > 1 ? 9 : 4), k, { id, end, d: t, turn: m > 1 ? [[x, z, t]] : [] });
        }
        const ex = x + a * (w + 1), ez = z + b * (w + 1); let sum = 0, ok = true;
        for (let i = 1; ok && i <= w + 1; i++) { if (!free(x + a * i, z + b * i)) ok = false; else sum += cost(x + a * i, z + b * i); }
        if (ok && inside(ex, ez)) add(c + sum + 9, ex, ez, t, k);
      }
    }
    if (!heap.length) for (const k of best.keys()) dead[k >> 2] = 1;
    return null;
  };
  // the pieces a way is laid in: the floor of each, from beyond the wall of the one before (the first from the building's)
  const piecesOf = r => {
    const pts = [r.start, ...r.turns.map(q => [q[0], q[1]]), r.end], ds = [r.d0, ...r.turns.map(q => q[2])];
    return ds.map((d, i) => {
      const [a, b] = STEPS[d], [px, pz] = pts[i], [qx, qz] = pts[i + 1];
      let x0 = min(px, qx), x1 = max(px, qx) + w - 1, z0 = min(pz, qz), z1 = max(pz, qz) + w - 1;
      // (as far as its end, which for one shorter than it is wide is nearer than a whole block of it)
      if (a > 0) x1 = qx + w - 1; if (a < 0) x0 = qx; if (b > 0) z1 = qz + w - 1; if (b < 0) z0 = qz;
      if (i) { if (a > 0) x0 = px + w + 1; if (a < 0) x1 = px - 2; if (b > 0) z0 = pz + w + 1; if (b < 0) z1 = pz - 2; }
      else { if (a > 0) x0 = px; if (a < 0) x1 = px + w - 1; if (b > 0) z0 = pz; if (b < 0) z1 = pz + w - 1; }
      return { a, b, x0, z0, x1, z1 };
    });
  };
  // (none that crosses itself)
  const whole1 = r => { if (!r) return null; const p = piecesOf(r); return p.some((a, i) => p.some((b, j) => j > i && a.x0 <= b.x1 + 1 && b.x0 <= a.x1 + 1 && a.z0 <= b.z1 + 1 && b.z0 <= a.z1 + 1)) ? null : r; };
  const build = (e, r) => {
    // (from another side of it: its front door moves there)
    if (r.cells) { for (const q of e.cells) type[at(...q)] = WALL; for (const q of r.cells) type[at(...q)] = DOOR; }
    const room = e.space, front = r.cells || e.cells, parts = piecesOf(r); let was = null;
    for (let i = 0; i < parts.length; i++) {
      const { a, b, x0, z0, x1, z1 } = parts[i], [px, pz] = r.turns[i - 1] || r.start;
      const s = stamp(x0, z0, x1, z1, !!a);
      if (i) doorway(was.id, s.id, row(px, pz, a, b, 1));
      else {
        // (its front door: no wider than the tunnel)
        const keep = front.filter(([x, z]) => a ? z >= z0 && z <= z1 : x >= x0 && x <= x1);
        for (const q of front) if (!keep.includes(q)) type[at(...q)] = WALL;
        doors.push({ a: room, b: s.id, cells: keep });
      }
      was = s;
    }
    doorway(was.id, r.id, row(r.end[0], r.end[1], ...STEPS[r.d], 1));
  };

  const far = e => { const [x, z] = e.cells[e.cells.length >> 1]; return min(...mains.map(({ rects: [q] }) => max(0, q.x0 - x, x - q.x1) + max(0, q.z0 - z, z - q.z1))) + 0.01 * hypot(x - W / 2, z - L / 2); };
  const done = new Set(), all = [...entrances].sort((a, b) => far(a) - far(b)), half = ax => (ax === 'x' ? W : L) / 2;
  const sideOf = (c, ax) => c[ax === 'x' ? 0 : 1] + 0.5 - half(ax), OPP = { x: { E: 'W', W: 'E' }, z: { N: 'S', S: 'N' } };
  // (in a mirrored plan: its images)
  const imageOf = (e, ax) => { const c = e.cells.map(flip(ax)), key = q => q.map(p => p.join()).sort().join(';'); return all.find(f => f.side === (OPP[ax][e.side] || e.side) && key(f.cells) === key(c)); };
  const turned = (r, ax) => {
    const f = ([x, z]) => ax === 'x' ? [W - w - x, z] : [x, L - w - z], d = q => { const [a, b] = STEPS[q]; return STEPS.findIndex(p => p[0] === (ax === 'x' ? -a || 0 : a) && p[1] === (ax === 'z' ? -b || 0 : b)); };
    return { ...(r.cells && { cells: r.cells.map(flip(ax)) }), start: f(r.start), d0: d(r.d0), turns: r.turns.map(q => [...f(q), d(q[2])]), end: f(r.end), d: d(r.d) };
  };
  // other places for the front door of a building none can reach: further along that wall of its front room, or in the others
  const others = e => {
    const q = spaces[e.space].box || spaces[e.space].rects[0], n = e.cells.length, out = [];
    for (const side of [e.side, ...['S', 'E', 'W', 'N'].filter(s => s !== e.side)]) for (const by of [0, 3, -3, 6, -6]) {
      if (side === e.side && !by) continue;
      const [a, b] = DIRS[side], lo = a ? q.z0 : q.x0, hi = a ? q.z1 : q.x1, t0 = floor((lo + hi - n + 1) / 2) + by, line = a ? (a > 0 ? q.x1 + 1 : q.x0 - 1) : b > 0 ? q.z1 + 1 : q.z0 - 1;
      const cells = Array.from({ length: n }, (_, i) => a ? [line, t0 + i] : [t0 + i, line]);
      if (t0 >= lo && t0 + n - 1 <= hi && cells.every(([x, z]) => T(x, z) === WALL && T(x + a, z + b) === OUT && T(x - a, z - b) === FLOOR && sid[at(x - a, z - b)] === e.space)) out.push({ side, cells, space: e.space });
    }
    return out;
  };
  // (twice: the second time there are more tunnels to reach)
  for (let pass = 0; pass < 2; pass++) for (const e of all) {
    if (done.has(e)) continue;
    // (each keeps to its own side of a mirrored plan's middle, or right on it)
    const on = sym.map(ax => { const s = e.cells.map(c => sideOf(c, ax)); return s.every(v => v < 0) ? -1 : s.every(v => v > 0) ? 1 : 0; });
    const inside = (x, z) => sym.every((ax, i) => { const p = ax === 'x' ? x : z, n = ax === 'x' ? W : L; return on[i] < 0 ? p + w < n / 2 : on[i] > 0 ? p > n / 2 : 2 * p + w === n; });
    if (sym.length) dead.fill(0);
    const set = [[e, q => q]]; let whole = true;
    sym.forEach((ax, i) => { if (on[i]) for (const [g, fn] of [...set]) { const h = imageOf(g, ax); if (!h) whole = false; else if (!set.some(q => q[0] === h)) set.push([h, r => turned(fn(r), ax)]); } });
    if (!whole) { done.add(e); continue; }
    let r = whole1(route(e, inside));
    if (!r && pass) for (const o of others(e)) if ((r = whole1(route(o, inside)))) { r.cells = o.cells; break; }
    if (!r) continue;
    for (const [g, fn] of set) {
      const q = fn(r); q.id = r.id;
      if (g !== e) { q.id = meets(q.end[0], q.end[1], STEPS[q.d]); if (q.id < 0) { continue; } }
      build(g, q); done.add(g); g.joined = true;
    }
  }

  // ---- a front door that no tunnel leads to can still have one laid across it: where the two walls touch it opens straight into that
  // tunnel, and one shut in some other way moves to a wall of its room that is open to the outside
  const air = openAir(lay);
  for (const e of entrances) {
    if (e.joined || frontOpen(lay, air, e)) continue;
    const [a, b] = DIRS[e.side], keep = e.cells.filter(([x, z]) => T(x + a, z + b) === WALL && isTube([x + 2 * a, z + 2 * b])); if (keep.length < min(2, e.cells.length)) continue;
    for (const q of e.cells) if (!keep.includes(q)) type[at(...q)] = WALL;
    const [x0, z0] = keep[0]; doorway(e.space, sid[at(x0 + 2 * a, z0 + 2 * b)], [...keep, ...keep.map(([x, z]) => [x + a, z + b])]); e.joined = true;
  }
  freeDoors(lay, sym);

  // a way in from outside through the middle of a tunnel's side, or as near to it as there is room for one
  const outside = openAir(lay), wayIn = (s, side) => {
    const [q] = s.rects, [a, b] = DIRS[side], lo = a ? q.z0 : q.x0, hi = a ? q.z1 : q.x1, line = a ? (a > 0 ? q.x1 + 1 : q.x0 - 1) : b > 0 ? q.z1 + 1 : q.z0 - 1, u = a ? 'z' : 'x', n = hi - lo + 1;
    const way = t => Array.from({ length: w }, (_, i) => a ? [line, lo + t + i] : [lo + t + i, line]), good = t => t >= 0 && t + w <= n && way(t).every(([x, z]) => T(x, z) === WALL && T(x - a, z - b) === FLOOR && outside[at(x + a, z + b)] && [1, 2].every(k => T(x + k * a, z + k * b) === OUT));
    for (let t = floor((n - w) / 2); t >= 0; t--) {
      const two = [t, n - w - t], pick = sym.includes(u) ? good(two[0]) && good(two[1]) ? [...new Set(two)] : [] : two.filter(good).slice(0, 1);
      for (const p of pick) { const cells = way(p); for (const [x, z] of cells) type[at(x, z)] = DOOR; entrances.push({ side, cells, space: s.id, gate: true }); }
      if (pick.length) return true;
    }
    return false;
  };
  // ---- the main street ends just past the last way off it, with a way in from outside at each end
  if (main) {
    const [q] = main.rects, ew = main.ew, u = ew ? 'x' : 'z', cell = (a, c) => ew ? [a, c] : [c, a], c0 = ew ? q.z0 : q.x0, lo = q[u + '0'], hi = q[u + '1'];
    const used = doors.filter(d => d.a === main.id || d.b === main.id).flatMap(d => d.cells.map(c => c[ew ? 0 : 1]));
    let a = max(lo, min(...used, (lo + hi - 11) / 2 | 0) - 4), b = min(hi, max(...used, Math.ceil((lo + hi + 11) / 2)) + 4);
    if (sym.includes(u)) { const m = min(a - lo, hi - b); a = lo + m; b = hi - m; }
    const drop = (from, to) => { for (let t = from; t <= to; t++) for (let c = c0 - 1; c <= c0 + w; c++) { const i = at(...cell(t, c)); const touch = [-1, 0, 1].some(g => [-1, 0, 1].some(h => { const [x, z] = cell(t + g, c + h); return T(x, z) === FLOOR && sid[at(x, z)] !== main.id; })); type[i] = touch ? WALL : OUT; sid[i] = -1; } };
    if (a > lo) { drop(lo - 1, a - 2); for (let c = c0 - 1; c <= c0 + w; c++) { type[at(...cell(a - 1, c))] = WALL; sid[at(...cell(a - 1, c))] = -1; } }
    if (b < hi) { drop(b + 2, hi + 1); for (let c = c0 - 1; c <= c0 + w; c++) { type[at(...cell(b + 1, c))] = WALL; sid[at(...cell(b + 1, c))] = -1; } }
    q[u + '0'] = a; q[u + '1'] = b; main.area = (b - a + 1) * w;
    const past = openAir(lay);
    for (const [e, t, out] of [[ew ? 'W' : 'N', a - 1, -1], [ew ? 'E' : 'S', b + 1, 1]]) {
      const cells = Array.from({ length: w }, (_, i) => cell(t, c0 + i)); if (!cells.every(([x, z]) => past[at(...(ew ? [x + out, z] : [x, z + out]))])) continue;
      for (const [x, z] of cells) type[at(x, z)] = DOOR;
      entrances.push({ side: e, cells, space: main.id, gate: true });
    }
  }
  else for (const [i, side] of ['N', 'S', 'W', 'E'].entries()) wayIn(mains[i], side);
  // (none there: into the first of the others that has room for one, and its twins)
  if (!entrances.some(e => e.gate)) {
    const size = ({ rects: [q], ew }) => [ew, q.x1 - q.x0, q.z1 - q.z0, abs(q.x0 + q.x1 + 1 - W), abs(q.z0 + q.z1 + 1 - L)].join(); let like = null;
    for (const s of made) if (!like || sym.length && size(s) === like) { let any = false; for (const side of s.ew ? ['S', 'N'] : ['E', 'W']) if (wayIn(s, side)) { any = true; if (!sym.length) break; } if (any) like = size(s); }
  }

  // ---- a round bay in the longest first, wherever there is space for one and no other is near
  const bays = [], APART = 22, middle = (ew, u, c) => ew ? [u, c + w / 2] : [c + w / 2, u];
  const lone = p => bays.every(q => hypot(p[0] - q[0], p[1] - q[1]) >= APART) && [['x'], ['z'], ['x', 'z']].every(on => { if (!on.every(a => sym.includes(a))) return true; const d = hypot(on.includes('x') ? W - 2 * p[0] : 0, on.includes('z') ? L - 2 * p[1] : 0); return !d || d >= APART; });
  const long = ({ rects: [q] }) => max(q.x1 - q.x0, q.z1 - q.z0);
  for (const s of [...made].sort((a, b) => long(b) - long(a))) {
    const [q] = s.rects, ew = s.ew, N = ew ? q.x1 - q.x0 + 1 : q.z1 - q.z0 + 1, c0 = ew ? q.z0 : q.x0, u0 = ew ? q.x0 : q.z0, cell = (a, c) => ew ? [a, c] : [c, a];
    const reach = w + 6, mine = doors.filter(d => (d.a === s.id || d.b === s.id) && d.cells.some(c => { const v = c[ew ? 1 : 0]; return v === c0 - 1 || v === c0 + w; }));
    let best = null;
    for (let m = 0.5; m < N; m += 0.5) {
      const plan = bayAt(m, w), lo = u0 + m - plan.A, hi = u0 + m + plan.A - 1; if (m < plan.A + 1 || m > N - plan.A - 1) continue;
      const u = ew ? 'x' : 'z', half = (ew ? W : L) / 2, own = sym.includes(u) && 2 * u0 + N === 2 * half, off = ew ? 'z' : 'x', mid = (ew ? L : W) / 2, away = abs(c0 + w / 2 - mid);
      if (own && 2 * m !== N || sym.includes(off) && away && away < reach / 2 + 1 || sym.includes(u) && !own && lo - 2 < half && hi + 2 > half) continue;
      if (mine.some(d => d.cells.some(c => { const v = c[ew ? 0 : 1]; return v >= lo - 1 && v <= hi + 1; }))) continue;
      if (!lone(middle(ew, u0 + m, c0))) continue;
      let ok = true; for (let u = lo; ok && u <= hi; u++) for (const side of [-1, 1]) for (let k = 2; ok && k <= (reach - w) / 2 + 1; k++) if (T(...cell(u, side < 0 ? c0 - k : c0 + w - 1 + k)) !== OUT) ok = false;
      if (!ok) continue;
      const rank = -abs(2 * m - N) - (sym.includes(u) ? 0.001 * abs(u0 + m - half) : 0); if (!best || rank > best.rank) best = { rank, m, plan };
    }
    if (!best) continue;
    const { m, plan } = best;
    const n = 2 * plan.B - 2, cells = []; let ok = true;
    for (let i = -plan.A; i < plan.A; i++) for (let j = 0; j < n; j++) {
      let all = true; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!roundIn(plan, i + 0.5 + a, j + 0.5 - n / 2 + b)) all = false;
      if (all) cells.push(cell(u0 + m + i, c0 + j - (n - w) / 2));
    }
    for (const [x, z] of cells) if (sid[at(x, z)] !== s.id && !(T(x, z) === OUT || T(x, z) === WALL)) ok = false;
    // (not where one beside it has taken the ground since)
    for (const [x, z] of cells) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const t = T(x + a, z + b); if (t === DOOR || t === FLOOR && sid[at(x + a, z + b)] !== s.id) ok = false; }
    if (!ok) continue;
    for (const [x, z] of cells) { type[at(x, z)] = FLOOR; if (sid[at(x, z)] !== s.id) { sid[at(x, z)] = s.id; s.area++; s.rects.push({ x0: x, z0: z, x1: x, z1: z }); } }
    for (const [x, z] of cells) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (T(x + a, z + b) === OUT) type[at(x + a, z + b)] = WALL;
    s.mid = m; bays.push(middle(ew, u0 + m, c0));
  }
  for (const s of made) s.box = s.rects.reduce((b, q) => ({ x0: min(b.x0, q.x0), z0: min(b.z0, q.z0), x1: max(b.x1, q.x1), z1: max(b.z1, q.z1) }));
  // ---- the streets are lawn now, but for a walk from each end of the main one to the edge of the plot
  if (ground) for (let i = 0; i < ground.length; i++) if ([GROUND.ROAD, GROUND.LINE, GROUND.WALK].includes(ground[i])) ground[i] = GROUND.GREEN;
  if (ground) for (const e of entrances) if (e.gate) { const [a, b] = DIRS[e.side]; for (let [x, z] of e.cells) while (T(x += a, z += b) === OUT) ground[at(x, z)] = GROUND.WALK; }
  const left = entrances.filter(e => !e.joined && !e.gate).length;
  for (let i = entrances.length - 1; i >= 0; i--) if (entrances[i].joined) entrances.splice(i, 1);
  return { made: made.length, left };
}

// the floors above a district's ground floor, where it has tunnels: the same buildings without them (their doorways walled up)
export function withoutTunnels(lay) {
  const { W, L } = lay, type = lay.type.slice(), sid = lay.sid.slice(), gone = lay.spaces.map(s => !!s.street), at = (x, z) => x + W * z;
  for (const d of lay.doors) if (gone[d.a] || gone[d.b]) for (const [x, z] of d.cells) type[at(x, z)] = WALL;
  for (const e of lay.entrances) if (gone[e.space]) for (const [x, z] of e.cells) type[at(x, z)] = WALL;
  for (let i = 0; i < W * L; i++) if (sid[i] >= 0 && gone[sid[i]]) { type[i] = OUT; sid[i] = -1; }
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (type[at(x, z)] !== WALL) continue;
    let near = false; for (let b = -1; b <= 1 && !near; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && z + b >= 0 && x + a < W && z + b < L && type[at(x + a, z + b)] === FLOOR) { near = true; break; }
    if (!near) type[at(x, z)] = OUT;
  }
  return { ...lay, type, sid, spaces: lay.spaces.map((s, i) => gone[i] ? { ...s, area: 0, box: null } : s), doors: lay.doors.filter(d => !gone[d.a] && !gone[d.b]), entrances: lay.entrances.filter(e => !gone[e.space]) };
}
