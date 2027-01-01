// Catwalks: a route finder for raised walkways that climb, turn and branch through open space, as in a real factory, and what they look like in
// LittleTiles. planCatwalks works for any space it can ask about: the well of a factory's hall, an atrium, a courtyard. It knows nothing of the plan: what is
// free, where a catwalk may end and what it has to keep clear of is given to it. Plain JavaScript, no browser APIs: the in-game mod runs it too.
const { abs, max, min, floor, ceil, round, imul } = Math;
export const DIRS = [[1, 0, 'E'], [0, 1, 'S'], [-1, 0, 'W'], [0, -1, 'N']];      // (the next one is a turn to the right)
export const HEAD = 3, FLIGHT = 9;                                                                // blocks kept clear over every deck and step; the most steps without a landing
const hash = (a, b, c, d) => { let v = imul(a | 0, 0x9e3779b1) ^ imul(b | 0, 0x85ebca6b) ^ imul(c | 0, 0xc2b2ae35) ^ imul(d | 0, 0x27d4eb2f); v = imul(v ^ v >>> 15, 0x5bd1e995); v = imul(v ^ v >>> 13, 0x165667b1); return ((v ^ v >>> 16) >>> 0) / 4294967296; };
const SIDE = [[-1, 0], [0, -1], [1, 0], [0, 1]];

// The layers for planCatwalks: one for each floor (floors: [{ y, floor }], lowest first), a landing half way where two are more than one flight apart (from the ground
// up, if that is given), and with `top` (the first layer that is taken) a high run over them all if there is room
export function catwalkLevels(floors, ground = null, top = null) {
  const out = []; let was = ground; for (const q of floors) { const n = q.y - was; if (was != null && n > FLIGHT) for (let e = 1, m = ceil(n / FLIGHT); e < m; e++) out.push({ y: was + round(n * e / m), floor: null, landing: true }); out.push(q); was = q.y; }
  const y = was + 6; if (top != null && y + HEAD + 2 <= top) out.push({ y, floor: null, high: true }); return out;
}

// W, L: the plot. box: { x0, z0, x1, z1 }, the part of it to look at. free(x, z, y): whether a deck may be in this block: nothing is there, and it is a place
// for one. clear(x, z, y): whether the air over it is (the same as free, if not given). levels: the layers a level stretch may lie in, lowest first: [{ y, floor: which
// floor it belongs to, or null for one between two floors }]. port(x, z, y, d): whether someone can step from a deck that ends before this block on to it, going the way d.
// ground: { y, port(x, z): may a flight end on this block of the floor }, or null. images: [f(x, z) => [x, z]]: the mirror images every route has (without
// itself), and half(x, z): whether a place is in the part that is drawn. accept(blocks): whether a flight to the ground may stand there (the way round it has to stay open). net: false for one route across, true for a network. seed.
// Decks are 3 wide, with their railings inside that. Gives { cells: [{ x, z, y, d: null for a deck or the way a step climbs, no: which route }], opens: [[x, z, y]] the blocks
// beyond its ends, feet: [[x, z, y]] the blocks that could stand on a leg, each list mirrored, runs: what each route joins }, or null
export function planCatwalks({ W, L, box, free, clear = free, levels, port, ground = null, accept = () => true, images = [], half = () => true, net = true, seed = 0, tries = 6 }) {
  const w = box.x1 - box.x0 + 1, l = box.z1 - box.z0 + 1, A = w * l, N = levels.length, at = (x, z) => x - box.x0 + w * (z - box.z0), inb = (x, z) => x >= box.x0 && z >= box.z0 && x <= box.x1 && z <= box.z1;
  if (w < 3 || l < 3 || !N) return null;
  const ys = levels.map(q => q.y), y0 = min(ground ? ground.y : 1e9, ...ys), y1 = max(...ys), T = y1 - y0 + 1;
  // what may lie in each block, and what does
  const may = new Uint8Array(A * T), occ = new Uint8Array(A * T);                     // occ: 1 a deck, 2 to 5 a step
  for (let y = y0; y <= y1; y++) for (let z = box.z0; z <= box.z1; z++) for (let x = box.x0; x <= box.x1; x++) {
    let ok = free(x, z, y); for (let h = 1; ok && h <= HEAD; h++) ok = clear(x, z, y + h); if (ok) may[at(x, z) + A * (y - y0)] = 1;
  }
  // (keep: a deck that is there already may be walked on)
  const fits = (x, z, y, deck) => {
    if (!inb(x, z)) return false; const c = at(x, z), t = y - y0; if (t < 0 || !may[c + A * t]) return false;
    for (let h = max(0, t - HEAD); h <= min(T - 1, t + HEAD); h++) { const o = occ[c + A * h]; if (o && !(h === t && deck && o === 1)) return false; } return true;
  };
  const plate = new Uint8Array(A * N), calm = new Uint8Array(A), ends = new Int8Array(A * N * 4), used = new Uint8Array(A);
  const survey = () => {
    for (let i = 0; i < N; i++) for (let z = box.z0; z <= box.z1; z++) for (let x = box.x0; x <= box.x1; x++) { let ok = half(x, z); for (let a = -1; ok && a <= 1; a++) for (let b = -1; ok && b <= 1; b++) ok = fits(x + a, z + b, ys[i], true); plate[at(x, z) + A * i] = ok ? 1 : 0; }
  };
  // (calm: where stairs belong: by a gallery or a doorway, at a junction, a corner or a crossing)
  function quiet(c, n) { const x = c % w, z = floor(c / w); for (let b = max(0, z - n); b <= min(l - 1, z + n); b++) for (let a = max(0, x - n); a <= min(w - 1, x + n); a++) calm[a + w * b] = 1; }
  for (let i = 0; i < N; i++) for (let z = box.z0; z <= box.z1; z++) for (let x = box.x0; x <= box.x1; x++) for (let d = 0; d < 4; d++) {
    const [dx, dz] = DIRS[d], [sx, sz] = SIDE[(d + 1) % 4]; if ([-1, 0, 1].every(q => port(x + 2 * dx + q * sx, z + 2 * dz + q * sz, ys[i], d))) { ends[at(x, z) + A * (i + N * d)] = 1; used[at(x, z)] = 2; quiet(at(x, z), 6); }
  }
  // a flight from a deck round (x, z) in level i, the way d, to level j (or -1: the ground): where the deck after it has its middle, or null
  const flight = (x, z, i, j, d) => {
    const a = ys[i], b = j < 0 ? ground.y : ys[j], n = abs(b - a), [dx, dz] = DIRS[d], [sx, sz] = SIDE[(d + 1) % 4], ex = x + dx * (n + 3), ez = z + dz * (n + 3);
    if (!inb(ex, ez) || !half(ex, ez) || (j < 0 ? ![0, 1, 2].every(e => [-1, 0, 1].every(q => ground.port(x + dx * (n + 2 + e) + q * sx, z + dz * (n + 2 + e) + q * sz))) : !plate[at(ex, ez) + A * j])) return null;
    for (let t = 1; t <= n; t++) for (let q = -1; q <= 1; q++) if (!fits(x + dx * (t + 1) + q * sx, z + dz * (t + 1) + q * sz, b > a ? a + t : a - t + 1, false)) return null;
    return [ex, ez];
  };
  // The cheapest way from some places (states: a middle, a level and the way one goes) to any that `goal` takes: Dijkstra's, with a cost for each place that
  // differs from route to route, so no two run alike
  const M = A * N * 4, dist = new Int32Array(M), from = new Int32Array(M), id = (c, i, d) => c + A * (i + N * d);
  const route = (starts, goal, no, { toGround = false, climb = false, on = () => true, way = 0, dear = () => 0 } = {}) => {
    dist.fill(-1); from.fill(-1); const todo = []; let top = 0;
    const push = (q, k, p) => { if (dist[q] >= 0 && dist[q] <= k) return; dist[q] = k; from[q] = p; (todo[k] ||= []).push(q); top = max(top, k); };
    for (const q of starts) push(q, 0, -2);
    for (let k = 0; k <= top; k++) for (const q of todo[k] || []) {
      if (dist[q] !== k) continue; const c = q % A, i = floor(q / A) % N, d = floor(q / A / N), x = box.x0 + c % w, z = box.z0 + floor(c / w);
      if (!toGround && goal(c, i, d, x, z, k)) return q;
      const [dx, dz] = DIRS[d], nx = x + dx, nz = z + dz;
      if (inb(nx, nz) && plate[at(nx, nz) + A * i]) push(id(at(nx, nz), i, d), k + 8 + floor(hash(seed, no, d % 2 ? nx : nz, d % 2) * 4) + (levels[i].landing ? 24 : 0) + dear(i) + used[at(nx, nz)] * 12, q);
      for (const e of [1, 3]) push(id(c, i, (d + e) % 4), k + 110, q);
      if (climb) for (let j = 0; j < N; j++) { const n = abs(ys[j] - ys[i]); if (j === i || n < 2 || n > FLIGHT || way * (ys[j] - ys[i]) < 0 || !on(j) && !levels[j].landing) continue; const to = flight(x, z, i, j, d); if (to) push(id(at(...to), j, d), k + 60 + n * 10 + (calm[c] || calm[at(...to)] || levels[i].landing ? 0 : 400), q); }
      if (toGround && ys[i] - ground.y <= FLIGHT && (calm[c] || levels[i].landing || k > 400)) { const to = flight(x, z, i, -1, d); if (to && goal(c, i, d, x, z, k)) return q; }
    }
    return -1;
  };
  // what a route found takes, as blocks with their images; and whether it gets in its own way
  const trace = q => { const out = []; for (; q >= 0; q = from[q]) out.push(q); return out.reverse(); };
  const spot = q => { const c = q % A; return [box.x0 + c % w, box.z0 + floor(c / w), floor(q / A) % N, floor(q / A / N)]; };
  const drawn = (path, down) => {
    const cells = [], deck = (x, z, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) cells.push([x + a, z + b, y, -1]); };
    const steps = (x, z, a, b, d) => { const n = abs(b - a), [dx, dz] = DIRS[d], [sx, sz] = SIDE[(d + 1) % 4]; for (let t = 1; t <= n; t++) for (let s = -1; s <= 1; s++) cells.push([x + dx * (t + 1) + s * sx, z + dz * (t + 1) + s * sz, b > a ? a + t : a - t + 1, b > a ? d : (d + 2) % 4]); };
    path.forEach((q, n) => { const [x, z, i, d] = spot(q); deck(x, z, ys[i]); if (n) { const [px, pz, pi] = spot(path[n - 1]); if (pi !== i) steps(px, pz, ys[pi], ys[i], d); } });
    if (down) { const [x, z, i, d] = spot(path[path.length - 1]); steps(x, z, ys[i], ground.y, d); }
    return cells;
  };
  const turned = (d, f) => { const [ax, az] = f(0, 0), [bx, bz] = f(DIRS[d][0], DIRS[d][1]); return DIRS.findIndex(([x, z]) => x === bx - ax && z === bz - az); };
  const list = [], opens = [], runs = [], mids = new Set(), feet = [], rests = [];
  const commit = (cells, no, down) => {
    const all = [cells, ...images.map(f => cells.map(([x, z, y, d]) => [...f(x, z), y, d < 0 ? d : turned(d, f)]))].flat(), mine = new Map();
    for (const [x, z, y, d] of all) {
      if (!inb(x, z)) return false; const k = at(x, z) + A * (y - y0), v = d < 0 ? 1 : 2 + d; if (mine.has(k) && mine.get(k) !== v || occ[k] && occ[k] !== v) return false; mine.set(k, v);
    }
    if (down && !accept(all)) return false;
    for (const k of mine.keys()) { const c = k % A, t = floor(k / A); for (let h = 1; h <= HEAD; h++) for (const e of [c + A * (t + h), c + A * (t - h)]) if (mine.has(e) || occ[e]) return false; }
    for (const [k, v] of mine) { const c = k % A, x = box.x0 + c % w, z = box.z0 + floor(c / w); if (!occ[k]) list.push({ x, z, y: y0 + floor(k / A), d: v < 2 ? null : v - 2, no }); occ[k] = v; used[c] = 3; for (const [a, b] of SIDE) for (let e = 1; e <= 9; e++) if (inb(x + a * e, z + b * e)) { const n = at(x + a * e, z + b * e); used[n] = max(used[n], e > 3 ? 1 : e > 2 ? 2 : 3); } }
    return true;
  };
  // (what can be stepped off on to at the end of a route)
  const open = (q, d) => { const [x, z, i] = spot(q), [dx, dz] = DIRS[d], [sx, sz] = SIDE[(d + 1) % 4]; for (const s of [-1, 0, 1]) { const o = [x + 2 * dx + s * sx, z + 2 * dz + s * sz]; for (const p of [o, ...images.map(f => f(...o))]) opens.push([...p, ys[i]]); } };
  // the places a route may set out from: where it goes straight on into the open
  const doors = ok => { const out = []; for (let d = 0; d < 4; d++) for (let i = 0; i < N; i++) for (let c = 0; c < A; c++) if (plate[c + A * i] && ends[c + A * (i + N * d)] && ok(d, i, c)) out.push({ c, i, d }); return out; };
  const onAxis = c => images.length > 0 && images.some(f => { const x = box.x0 + c % w, z = box.z0 + floor(c / w), [a, b] = f(x, z); return abs(a - x) + abs(b - z) <= 1; });
  let no = 0;
  const lay = (starts, goal, opt = {}, shut = true) => {
    for (let t = 0; t < (opt.tries || tries); t++) {
      no++; const q = route(starts, goal, no, opt); if (q < 0) return null; const path = trace(q); if (!commit(drawn(path, opt.toGround), no, opt.toGround)) continue;
      const [x, z, i, d] = spot(path[0]); if (shut && ends[at(x, z) + A * (i + N * ((d + 2) % 4))]) open(path[0], (d + 2) % 4);
      if (opt.toGround) { const [e, f, j, g] = spot(q), n = ys[j] - ground.y, [dx, dz] = DIRS[g]; runs.push({ from: levels[i].floor, to: -1, foot: [e + dx * (n + 2), f + dz * (n + 2)] }); }
      else { const [e, f, j, g] = spot(q); if (ends[at(e, f) + A * (j + N * g)] && opt.port) open(q, g); runs.push({ from: levels[i].floor, to: levels[j].floor }); }
      for (const p of path) { const [a, b, j] = spot(p); mids.add(at(a, b) + A * j); } for (const p of [path[0], q, ...path.filter((p, n) => n && floor(p / A / N) !== floor(path[n - 1] / A / N) || n && floor(p / A) % N !== floor(path[n - 1] / A) % N)]) feet.push(spot(p));
      path.forEach((p, n) => { const c = p % A; if (!n || n === path.length - 1 || floor(p / A / N) !== floor(path[n - 1] / A / N) || floor(p / A) % N !== floor(path[n - 1] / A) % N) quiet(c, 3); else if (levels.some((q, j) => j !== floor(p / A) % N && mids.has(c + A * j))) quiet(c, 4); });
      survey(); return path;
    }
    return null;
  };
  // (something tried that comes to nothing is taken away again)
  const attempt = make => { const was = [occ.slice(), used.slice(), calm.slice(), [...mids], list.length, opens.length, runs.length, feet.length, rests.length]; if (make()) return true; occ.set(was[0]); used.set(was[1]); calm.set(was[2]); mids.clear(); for (const m of was[3]) mids.add(m); [list, opens, runs, feet, rests].forEach((a, i) => { a.length = was[4 + i]; }); survey(); return false; };
  survey();
  const away = list => list.map(({ c, i, d }) => id(c, i, (d + 2) % 4)), isEnd = (c, i, d) => ends[c + A * (i + N * d)], floors = [...new Set(levels.filter(q => q.floor != null).map(q => q.floor))], rnd = n => hash(seed, 77, n, 5);
  // ---- on every floor a long run, level from end to end: out from a gallery near one end of the space, along it, and off on to the other side near the far end. Each
  // floor has its own, the other way round from the one below, so that they cross
  const long = l >= w ? 1 : 0, len = long ? l : w, along = c => ((long ? floor(c / w) : c % w) + 0.5) / len, count = n => max(1, round(len / n)), flip = rnd(1) < 0.5, swap = rnd(2) < 0.5;
  const level = f => i => levels[i].floor === f, mine = f => { const ok = level(f), out = []; for (const k of mids) if (ok(floor(k / A)) && plate[k]) for (let d = 0; d < 4; d++) out.push(id(k % A, floor(k / A), d)); return out; };
  const onRun = f => (c, i) => level(f)(i) && mids.has(c + A * i), spots = { stair: [], foot: [], branch: [] };
  const apart = (c, list, n) => list.every(([x, z]) => abs(x - c % w) + abs(z - floor(c / w)) >= n), keep = (kind, q) => spots[kind].push([q % A % w, floor(q % A / w)]);
  // (doorways in part of the space, or all of them where that has none)
  const within = (list, a, b) => { const q = list.filter(e => along(e.c) >= a && along(e.c) <= b); return q.length ? q : list; };
  const rest = q => rests.push([q % A, floor(q / A) % N]);
  let any = false;
  floors.forEach((f, n) => {
    if (!net && n) return; const all = doors((d, i) => level(f)(i)); if (!all.length) return;
    const up = (n % 2 === 1) !== flip, near = e => up ? 1 - along(e) : along(e), reach = 0.12 + 0.16 * rnd(30 + n), low = all.filter(e => near(e.c) <= reach + 0.12), set = low.length ? low : all;
    const per = [0, 1, 2, 3].map(d => set.filter(e => e.d === d).length), best = [0, 1, 2, 3].filter(d => per[d]).sort((a, b) => (per[b] > 0) - (per[a] > 0) || ((a % 2 === long) - (b % 2 === long)) || ((a > 1) !== ((n % 2 === 1) !== swap) ? -1 : 1))[0], from = set.filter(e => e.d === best), opt = { port: true, on: level(f) };
    const off = (c, i, d) => level(f)(i) && isEnd(c, i, d), side = (best + 2) % 4, wide = (c, k) => 1 - near(c) <= k && len >= 24;
    const ways = [
      () => lay(away(from), (c, i, d) => off(c, i, d) && d === side && wide(c, reach + 0.12), opt),
      () => lay(away(from), (c, i, d) => off(c, i, d) && d !== best && wide(c, 0.4), opt),
      () => lay(away(from), (c, i, d) => off(c, i, d) && d === side, opt), () => lay(away(from), (c, i, d) => off(c, i, d) && d !== best, opt), ...[0, 1, 2, 3].map(e => () => { const q = all.filter(a => a.d === e); return q.length && lay(away(q), (c, i, d) => off(c, i, d) && d !== e, opt); })];
    // (mirrored: to the middle, where the two halves meet, and from there to another doorway further on)
    if (images.length) ways.unshift(() => lay(away(from), (c, i) => level(f)(i) && onAxis(c), opt) && (lay(mine(f).filter(q => onAxis(q % A)), (c, i, d) => off(c, i, d) && (1 - near(c) <= 0.45 || d !== best), opt, false), true));
    if (ways.some(go => attempt(go))) any = true;
  });
  if (!any) return null;
  // ---- stairs from each floor to the next, where two runs cross or meet, or by a gallery
  const made = floors.filter(f => mine(f).length);
  const stairs = (f, g, n) => { for (let e = 0; e < n; e++) { const from = mine(f).filter(q => apart(q % A, spots.stair, 26)); if (!from.length) break; const p = lay(from, onRun(g), { climb: true, way: 1, on: i => level(f)(i) || level(g)(i), tries: 2 }, false); if (!p) break; keep('stair', p[0]); keep('stair', p[p.length - 1]); rest(p[0]); rest(p[p.length - 1]); } };
  if (!net) {
    // (one way across: its stairs go up from the far end to the floor over it, if there is one)
    const g = floors[floors.indexOf(made[0]) + 1]; if (g != null) { const p = lay(mine(made[0]), (c, i, d) => level(g)(i) && isEnd(c, i, d), { climb: true, way: 1, port: true, tries: 2 }, false); if (p) rest(p[0]); }
  } else {
    for (let n = 1; n < made.length; n++) stairs(made[n - 1], made[n], count(70));
    // ---- a high run over them all for the crane and the lamps: up from the top gallery, straight along, and down again by the far end
    const high = levels.findIndex(q => q.high); if (high >= 0 && len >= 40 && made.length) {
      const f = made[made.length - 1], all = doors((d, i) => level(f)(i)), ok = i => i === high || level(f)(i), a = within(all.filter(e => apart(e.c, spots.stair, 8)), flip ? 0.7 : 0.1, flip ? 0.9 : 0.3); let mid = null;
      if (a.length) attempt(() => (mid = lay(away(a), (c, i) => i === high && abs(along(c) - 0.5) < 0.06 && used[c] < 2, { climb: true, way: 1, dear: i => i === high ? 0 : 10, on: ok })) && lay([mid[mid.length - 1]], (c, i, d) => level(f)(i) && isEnd(c, i, d) && (flip ? along(c) < 0.35 : along(c) > 0.65), { climb: true, way: -1, dear: i => i === high ? 0 : 10, port: true, on: ok }, false));
    }
    // ---- straight ways in from the galleries to the runs, evenly along the space and from either side in turn
    for (const [m, f] of made.entries()) for (let n = 0, all = count(44); n < all; n++) {
      const p = (n + 0.5 + (m % 2) * 0.35) / all, q = doors((d, i, c) => level(f)(i) && d % 2 !== long && abs(along(c) - p) * len < 7 && used[c] < 3 && apart(c, spots.branch, 14)), one = q.filter(e => e.d > 1 === ((n + m) % 2 === 1)), at2 = one.length ? one : q;
      if (at2.length) { const way = lay(away(at2), onRun(f), { on: level(f), tries: 2 }); if (way) { keep('branch', way[0]); rest(way[way.length - 1]); } }
    }
    // ---- and ways down to the floor
    if (ground) for (let n = 0; n < count(80); n++) { const from = mine(made[0]).filter(q => apart(q % A, spots.foot, 40) && apart(q % A, spots.stair, 6)); if (!from.length) break; const p = lay(from, () => true, { toGround: true, climb: true, way: -1, on: level(made[0]), tries: 3 }, false); if (!p) break; keep('foot', p[0]); rest(p[0]); }
  }
  // ---- junctions and the heads of stairs widened into platforms, by a strip on every side with room for one
  for (const [c, i] of rests) {
    const x = box.x0 + c % w, z = box.z0 + floor(c / w), y = ys[i], has = []; if (!mids.has(c + A * i)) continue;
    const room = list => list.every(([a, b]) => half(a, b) && fits(a, b, y, true)) && list;
    DIRS.forEach(([dx, dz], d) => { const [sx, sz] = SIDE[(d + 1) % 4], q = room([-1, 0, 1].map(e => [x + 2 * dx + e * sx, z + 2 * dz + e * sz])); has[d] = q && commit(q.map(([a, b]) => [a, b, y, -1]), -1); });
    DIRS.forEach(([dx, dz], d) => { const e = (d + 1) % 4, [ex, ez] = DIRS[e]; if (has[d] && has[e]) { const q = room([[x + 2 * (dx + ex), z + 2 * (dz + ez)]]); if (q) commit(q.map(([a, b]) => [a, b, y, -1]), -1); } });
  }
  return list.length ? { cells: list, opens, feet: feet.flatMap(([x, z, i]) => [[x, z], ...images.map(f => f(x, z))].map(([a, b]) => [a, b, ys[i]])), runs } : null;
}

// ---------------------------------------------------------------- what goes with them
// A planned set with its mirror images and the other places it stands in ({ r, images, places }), moved by (ox, oz) with the plot it is in
export function movedCatwalks({ r, images, places }, ox, oz) {
  const by = f => (x, z) => { const [a, b] = f(x - ox, z - oz); return [a + ox, b + oz]; };
  return { r: { ...r, cells: r.cells.map(c => ({ ...c, x: c.x + ox, z: c.z + oz })), opens: r.opens.map(([x, z, y]) => [x + ox, z + oz, y]), feet: r.feet.map(([x, z, y]) => [x + ox, z + oz, y]) }, images: images.map(by), places: places.map(by) };
}
// How a planned set of catwalks (planCatwalks) is put together: which sides of every block need a railing, where lamps and legs go. empty(x, z, y): is there
// nothing in this block; footing(x, z): may a leg stand on or pass through here; images as above. Gives { cells: [{ x, z, y, d, open: the sides with
// a railing, lamp, foot: a leg stands under it }], legs: [{ x, z, y0, y1 }] } (y0 to y1: the blocks a leg fills)
export function dressCatwalks(r, { empty, footing = () => true, images = [], lamps = true, every = 5 }) {
  const key = (x, z, y) => x + 1024 * (z + 1024 * y), held = new Map(r.cells.map(c => [key(c.x, c.z, c.y), c])), out = new Set(r.opens.map(([x, z, y]) => key(x, z, y))), deck = c => c && c.d == null;
  const cells = r.cells.map(c => {
    const open = []; DIRS.forEach(([dx, dz, s], n) => {
      const x = c.x + dx, z = c.z + dz, side = held.get(key(x, z, c.y)), over = held.get(key(x, z, c.y + 1));
      if (c.d != null) { if (n % 2 === c.d % 2) return; if (!(side && side.d === c.d)) open.push(s); return; }
      if (deck(side) || side && side.d === (n + 2) % 4 || over && over.d === n || out.has(key(x, z, c.y))) return; open.push(s);
    });
    return { ...c, open };
  });
  const all = (x, z) => [[x, z], ...images.map(f => f(x, z))].filter(([a, b], i, l) => l.findIndex(([e, f]) => e === a && f === b) === i), by = new Map(cells.map(c => [key(c.x, c.z, c.y), c]));
  const middle = cells.filter(c => c.d == null && !c.open.length), lit = [];
  // (lamps: first at the head and foot of every flight, then along the runs)
  const byStep = c => DIRS.some(([dx, dz]) => [1, 2].some(n => [1, 0].some(e => by.get(key(c.x + dx * n, c.z + dz * n, c.y + e))?.d != null)));
  if (lamps) for (const c of [...middle.filter(byStep), ...middle.filter(c => !byStep(c))]) { if (lit.some(([x, z, y]) => max(abs(x - c.x), abs(z - c.z), abs(y - c.y)) < (byStep(c) ? 4 : every))) continue; for (const [x, z] of all(c.x, c.z)) { const q = by.get(key(x, z, c.y)); if (q) { q.lamp = true; lit.push([x, z, c.y]); } } }
  // (legs: at the corners of every landing where they have something to stand on, else one under its middle; and along a stretch with none near)
  const legs = [], used = new Set(), stand = (x, z, y) => { if (!footing(x, z) || !by.has(key(x, z, y))) return 0; let b = y - 1; while (b >= 0 && empty(x, z, b) && !held.has(key(x, z, b))) b--; return b < 0 || held.has(key(x, z, b)) || y - 1 - b < 2 ? 0 : b + 1; };
  const put = (x, z, y) => { const at = all(x, z); if (at.some(([a, b]) => used.has(key(a, b, y)))) return true; if (!at.every(([a, b]) => stand(a, b, y))) return false; for (const [a, b] of at) { used.add(key(a, b, y)); legs.push({ x: a, z: b, y0: stand(a, b, y), y1: y - 1 }); } return true; };
  const near = (x, z, y, n) => legs.some(q => abs(q.y1 - y + 1) < 3 && abs(q.x - x) + abs(q.z - z) < n), corners = (x, z, y) => { let n = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) if (by.get(key(x + a, z + b, y))?.open.length && put(x + a, z + b, y)) n++; return n; };
  for (const [x, z, y] of r.feet) if (by.has(key(x, z, y)) && !near(x, z, y, 6)) corners(x, z, y) || put(x, z, y);
  // (along a run they stand in pairs, one under each railing)
  const pair = (x, z, y) => [[1, 0], [0, 1]].some(([a, b]) => [-1, 1].every(e => by.get(key(x + a * e, z + b * e, y))?.open.length && stand(x + a * e, z + b * e, y)) && [-1, 1].map(e => put(x + a * e, z + b * e, y)).every(Boolean));
  for (const c of middle) if (!near(c.x, c.z, c.y, 12)) pair(c.x, c.z, c.y);
  for (const c of middle) if (!near(c.x, c.z, c.y, 16)) corners(c.x, c.z, c.y) || put(c.x, c.z, c.y);
  for (const q of legs) by.get(key(q.x, q.z, q.y1 + 1)).foot = true;
  return { cells, legs };
}

// ---------------------------------------------------------------- in LittleTiles, in sixteenths of a block
const edge = (s, x, z) => s === 'E' ? 15 - x : s === 'W' ? x : s === 'S' ? 15 - z : z;
// A block of deck: an open grating on two bearers between steel channels. open: its railed sides; foot: the leg under it goes up into it
export function deckTile(open, lamp, foot, x, y, z) {
  const d = min(16, ...open.map(s => edge(s, x, z))); if (d < 2) return y > 9 ? 'ink' : null; if (d < 3) return y > 13 || y === 10 ? 'ink' : null;
  if (foot && y < 14 && (x - 7.5) ** 2 + (z - 7.5) ** 2 < 18) return 'body';
  if (lamp && abs(x - 7.5) < 4 && abs(z - 7.5) < 4) return y > 10 ? abs(x - 7.5) < 3 && abs(z - 7.5) < 3 ? 'glow' : 'ink' : null;
  if (y > 13) return z % 4 < 2 ? 'iron' : null;
  return y > 10 && x % 8 > 2 && x % 8 < 5 ? 'dark' : null;
}
// A block of a flight that climbs the way d (0 to 3, as in DIRS): two open treads with a bright nosing, and a stringer along each railed side
export function stepTile(d, open, x, y, z) {
  const f = d === 0 ? x : d === 1 ? z : d === 2 ? 15 - x : 15 - z, g = min(16, ...open.map(s => edge(s, x, z)));
  if (g < 2) { const h = (f & ~1) + 1; return y >= h - 3 && y <= h + 5 ? 'ink' : null; }
  const t = f < 8 ? 0 : 1, top = t * 8 + 7;
  return y > top - 2 && y <= top ? f - t * 8 < 1 ? 'accent' : (f & 1) && y === top ? null : 'iron' : null;
}
