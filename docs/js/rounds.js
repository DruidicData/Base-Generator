// Round plans out of ArchitectureCraft's shallow slopes stood on end (DETAIL-PLAN.md, section 33): a ring of walls, a kerb, a step
// or a roof edge as a polygon whose corners all lie on block corners, so every block along it is whole or one plain shape. It has up to
// 28 sides and looks round, and takes no tiles at all. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { SHAPE, orient } from './shapes.js';

const { abs, hypot, max, floor } = Math;
// blocks along for one across, and the shapes that make each, from the thick end
const RUNS = [[4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [1, 4]];
const CUTS = [SHAPE.roof, SHAPE.a1, SHAPE.a2, SHAPE.b1, SHAPE.b2, SHAPE.b3, SHAPE.c1, SHAPE.c2, SHAPE.c3, SHAPE.c4];

// The polygon nearest an ellipse A by B (half its width along x and along z: whole or half numbers), about its middle:
// { A, B, sides: [[nx, nz, c]] for x, z >= 0, out(x, z): how far outside its edge a point is (below 0 inside), corners }
// the corners for a large one, where trying every way takes too long: the best way to each point near the ellipse, by the last slope taken
function longWalk(A, B) {
  const off = (x, z) => abs(hypot(x / A, z / B) - 1) * Math.min(A, B), rows = new Map(), key = (x, z) => Math.round(x - A % 1 + B - z), seen = new Map(); let best = null;
  const reach = (x, z, r, cost, from) => { const id = `${x}|${z}|${r}`, had = seen.get(id); if (had) { if (cost < had.cost) { had.cost = cost; had.from = from; } return; } const p = { x, z, r, cost, from }, n = key(x, z); seen.set(id, p); if (!rows.has(n)) rows.set(n, []); rows.get(n).push(p); };
  for (let x = A % 1; off(x, B) < 3 && x <= A; x++) reach(x, B, 0, off(x, B), null);
  for (let n = 0; n <= A + B + 1; n++) for (const p of rows.get(n) || []) {
    if (p.x === A) { if (!best || p.cost < best.cost) best = p; continue; }
    for (let q = p.r; q < RUNS.length; q++) { const [a, b] = RUNS[q], u = p.x + a, w = p.z - b; if (u > A || w < 0) continue; const c = off(u, w); if (c < 3) reach(u, w, q, max(p.cost, c, off((p.x + u) / 2, (p.z + w) / 2)) + 1e-4, p); }
  }
  const pts = []; for (let p = best; p; p = p.from) pts.unshift([p.x, p.z]); return pts.length ? pts : null;
}
const made = new Map();
export function roundPlan(A, B = A) {
  const key = `${A}|${B}`;
  if (made.has(key)) return made.get(key);
  let best = null;
  const off = (x, z) => abs(hypot(x / A, z / B) - 1);
  const walk = (x, z, r, pts, cost) => {
    if (best && cost >= best.cost) return;
    if (x === A) { const even = A !== B || pts.every((p, i) => pts.some(q => q[0] === p[1] && q[1] === p[0]) || (p[1] < A % 1 + 0.6 || p[0] < A % 1 + 0.6)), c = cost + 0.002 * pts.length + (even ? 0 : 0.5); if (z >= 0 && (!best || c < best.cost)) best = { cost: c, pts }; return; }
    for (let q = r; q < RUNS.length; q++) {
      const [a, b] = RUNS[q], u = x + a, w = z - b;
      if (u > A || w < 0) continue;
      walk(u, w, q, [...pts, [u, w]], max(cost, off(u, w), off((x + u) / 2, (z + w) / 2) * 1.2));
    }
  };
  if (A + B > 70) best = { pts: longWalk(A, B) }; else for (let x = A % 1; x <= A; x++) walk(x, B, 0, [[x, B]], off(x, B));
  const pts = best?.pts ? best.pts : [[A, B]], sides = [[0, 1, B], [1, 0, A]];
  for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = hypot(b - d, c - a), nx = (b - d) / n, nz = (c - a) / n; sides.push([nx, nz, nx * a + nz * b]); }
  const corners = pts.filter((p, i) => !i || i === pts.length - 1 || (pts[i + 1][0] - p[0]) * (pts[i - 1][1] - p[1]) !== (pts[i - 1][0] - p[0]) * (pts[i + 1][1] - p[1]));
  const plan = { A, B, sides, corners, out: (x, z) => { x = abs(x); z = abs(z); let m = -1e9; for (let i = 0; i < sides.length; i++) { const q = sides[i], d = q[0] * x + q[1] * z - q[2]; if (d > m) m = d; } return m; } };
  made.set(key, plan);
  return plan;
}

// What a block of the round plan is, its middle at (x, z) from the plan's: 'full', null (outside), or the shape to cut it to.
// hole: the other way about, solid outside the plan
const cut = new Map();
export function roundCut(plan, x, z, hole = false) {
  const key = `${plan.A}|${plan.B}|${x}|${z}|${hole}`;
  if (cut.has(key)) return cut.get(key);
  const far = plan.out(x, z); if (abs(far) > 0.8) { const r = far < 0 !== hole ? 'full' : null; cut.set(key, r); return r; }
  let all = true, none = true;
  for (let i = 0; i < 64; i++) if (plan.out(x + ((i & 7) + 0.5) / 8 - 0.5, z + ((i >> 3) + 0.5) / 8 - 0.5) < 0) none = false; else all = false;
  let r = all ? hole ? null : 'full' : none ? hole ? 'full' : null : undefined;
  if (r === undefined) {
    const had = new Map(), want = (a, b, c) => { let v = had.get(a); if (v === undefined) had.set(a, v = plan.out(x + a, z + c) < 0 !== hole); return v; };   // (the points asked about are the same for every shape)
    for (const s of CUTS) { const o = orient(s, `round|${key}`, want, true); if (o) { r = { shape: s, ...o, cut: 'round' }; break; } }
    if (r === undefined) r = plan.out(x, z) < 0 !== hole ? 'full' : null;
  }
  cut.set(key, r);
  return r;
}
// whether any of that block is inside the plan
export const roundIn = (plan, x, z) => roundCut(plan, x, z) !== null;

// The round bay in the middle of a glazed tunnel N long and w wide (layout.js, tunnels.js): 3 wider than its floor on each side, walls
// and all. Null where the tunnel is too short for one.
export function bayPlan(N, w) {
  const B = w / 2 + 3, A = (N / 2 - B) % 1 ? B - 0.5 : B;
  return N >= 2 * A + 2 ? roundPlan(A, B) : null;
}
// the same at any place along it: its middle m blocks from its start (a whole or a half number)
export const bayAt = (m, w) => { const B = w / 2 + 3; return roundPlan((m - B) % 1 ? B - 0.5 : B, B); };
