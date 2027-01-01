// The giga structures of a factory as sculptures (grand-kit.js), in sixteenths of a block: x along the hall, y up, z across it, the same on both sides of
// z = 0. hallworks.js says where they stand and how large they are; bigGrid (art-grid.js) paints them. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { inBand, roundBand } from './art-grid.js';
import { barCells, barEnd, cellParts, trussBars } from './bars.js';
import { add, ball, bar, bend, block, bolt, chance, circle, cross, dot, drum, girder, hoop, lathe, limb, noise, pieces, ram, stripes, taper, torus, tube, unit, wrap } from './grand-kit.js';

const { abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt, PI } = Math;
const hazard = stripes(22);
// (large surfaces are cut in fours: a feature of 60 blocks would take most of the tiles a base may have otherwise)
const coarse = list => list.map(q => ({ ...q, coarse: true }));

// ---------------------------------------------------------------- the captive star
// A small star's four claws are curved arms of open lattice, all in fine detail (bentClaws): slopes are never thinner than a block, which is too thick for them.
// A larger one's reach in from the corners, cornerwise, out of slopes (bars.js): st.arm: { at: where one starts, runs: [[way, how long] …]: out, up and in }.
// How far the rails stand from the middle of an arm, upright and slanting (trussBars), and how thick a joint is
const trussOf = (k, way) => { const t = max(1, round(k / 1.6)), up = way === 'up', w = up ? max(1 + t, round(2.6 * k)) : 2 * max(ceil((1 + t) / 2), round(k)) /* (even: a slanting rail has to start at a corner of a block) */; let q = up ? round(3.2 * k) / 2 : max(1 + t, round(1.95 * k)); if (up && (2 * q + w) % 2) q += 0.5; return { t, w, q }; };
// (never so small that the rails, at least a block thick, hide it)
export const jointOf = k => ({ r: max(2, 2.5 * k), w: max(2.5, 2.9 * k) });
const lengths = st => { let p = st.arm.at; return st.arm.runs.map(([way, n]) => { const a = p; p = barEnd(a, way, n); return { way, n, a, b: p, truss: trussOf(st.k, way) }; }); };
// (made once for each star: the same blocks are asked for again and again)
const made = new WeakMap(), once = (st, id, make) => { if (!made.has(st)) made.set(st, {}); return made.get(st)[id] ||= make(); };
const railCells = (st, o, braces = false) => once(st, `${o}|${braces}`, () => { const runs = lengths(st), { r, w } = jointOf(st.k), R = max(2, round(r)); return barCells([...(braces ? [{ at: add(runs[2].a, [0, R - 1, 0]), way: 'up', len: 1, t: 1, w: 1, ink: 'glow' }] /* (a lamp on top, so nothing spawns there) */ : []), ...(braces ? runs.slice(1).map(q => ({ at: q.a, way: 'drum', r: R, w: max(3, round(w * 1.4)), ink: f => f > 0.9 ? 'dark' : f > 0.6 ? 'accent' : f < 0.34 ? 'glow' : 'dark' })) : []), ...runs.flatMap(q => trussBars(q.a, q.way, q.n, q.truss, 'body', braces))], { o, low: st.up }); });
// The claws of a small star: st.bent: { bow: how far out they bend, across }. In whole blocks they stand in line with the blocks instead, two and two, bent on
// the ellipse st.arc (armBands)
function bentClaws(st) {
  const u = 16 * st.k, cy = st.cy * 16 + 8, fy = st.up * 16, C = [0, cy, 0], [fu, fv] = st.foot.map(q => q * 16), w0 = 2.4 * st.k, bow = st.bent.bow * 16, bu = fu * bow / fv, tip = 8.5 * u;
  return [1, -1].map(s => {
    const at = t => { const q = 1 - t; return [s * (q * q * fu + 2 * q * t * bu + t * t * tip), 2 * q * t * (fy + (cy - fy) * 0.82) + t * t * (cy + 12 * u) + (1.6 * u + fy) * q * q, q * q * fv + 2 * q * t * bow + t * t * tip]; };
    const side = unit([-s * fv, 0, fu]), size = t => (w0 - 1.35 * st.k * t) * 16, tan = t => unit(add(at(min(1, t + 0.01)), at(max(0, t - 0.01)), -1)), inn = t => { const n = cross(tan(t), side), q = add(C, at(t), -1); return dot(n, q) < 0 ? n.map(c => -c) : n; };
    return { s, at, side, size, tan, inn, joints: [0.3, 0.62], flipd: dot(cross(tan(0.5), unit(add(side, tan(0.5), -dot(side, tan(0.5))))), inn(0.5)) < 0 ? -1 : 1 /* (which side of it is the star's) */ };
  });
}
// How many blocks of air there are between a star's claws and the ring that spins round it, leaning by `tilt`, and its plates (but for the tips, which are meant to come near)
export function gapOf(st, tilt = 0) {
  const k = st.k, o = [8, 0, 8], pts = []; let gap = 99;
  for (const c of clawsOf(st, o)) {
    const J = jointOf(k), r = t => { if (st.bent) return c.size(t) / 16; const q = c.runs[c.joints.filter(j => j < t).length]; return q.truss.q * (q.way === 'up' ? 1.414 : 0.816) + q.truss.t * 0.707; };
    for (let i = 0; i <= 60; i++) pts.push([c.at(i / 60), r(i / 60), i > 54]); for (const t of c.joints) pts.push([c.at(t), st.bent ? c.size(t) / 13 : J.r, false]);
  }
  for (const [p, r, end] of pts) { const x = p[0] / 16, y = p[1] / 16 - st.cy - 0.5, z = p[2] / 16; if (!end) gap = min(gap, hypot(x, y, z) - 12.5 * k - r);
    const h = y * cos(tilt) - x * sin(tilt), a = x * cos(tilt) + y * sin(tilt); gap = min(gap, hypot(max(0, abs(hypot(a, z) - 16.1 * k) - 1.5 * k), max(0, abs(h) - 1.05 * k)) - r); }
  return gap;
}
// the middle line of each claw on the near side, from its foot (t = 0) to its tip, how thick it is there and which way it faces
function clawsOf(st, o) {
  if (st.bent) return bentClaws(st);
  const runs = lengths(st), pts = [runs[0].a, ...runs.map(q => q.b)], far = [0]; pts.slice(1).forEach((p, i) => far.push(far[i] + hypot(...add(p, pts[i], -1)))); const all = far.at(-1), m = max(2, 2.4 * st.k) * 16 * 0.82, C = [0, st.cy * 16 + 8, 0];
  const seg = t => { let i = 1; while (i < far.length - 1 && far[i] < t * all - 1e-9) i++; return i; };
  return [1, -1].map(s => {
    const P = p => [s * (p[0] * 16 - o[0]), p[1] * 16, p[2] * 16 - o[2]], ends = pts.map(P), side = unit([-s, 0, 1]);
    const at = t => { const d = min(1, max(0, t)) * all, i = seg(t); return add(ends[i - 1], add(ends[i], ends[i - 1], -1), (d - far[i - 1]) / (far[i] - far[i - 1])); }, tan = t => { const i = seg(t); return unit(add(ends[i], ends[i - 1], -1)); };
    const inn = t => { const n = cross(tan(t), side); return dot(n, add(C, at(t), -1)) < 0 ? n.map(c => -c) : n; };
    return { s, at, side, tan, inn, size: t => m * (seg(t) > 2 ? 0.8 : 1), joints: [far[1] / all, far[2] / all], runs: runs.map((q, i) => ({ ...q, from: ends[i], to: ends[i + 1] })) };
  });
}
// a round joint between two lengths of an arm
const jointParts = (st, o) => { const { r, w } = jointOf(st.k); return clawsOf(st, o).flatMap(({ at, side, joints }) => joints.map(t => drum(at(t), side, r * 16, w * 16, (q, g) => q > 0.8 ? wrap(g * 14) < 0.35 ? 'gold' : 'dark' : q > 0.6 ? 'accent' : q > 0.3 ? 'dark' : 'glow'))); };
// what is between the rails, in tiles: a zigzag on two sides, rungs on the other two, and a line of light up the middle
function braceParts(st, o) {
  const out = [], k = st.k, bar = 3.4 * k + 1;
  for (const { side, runs } of clawsOf(st, o)) for (const { way, from: a, to: b, truss } of runs) {
    const dir = unit(add(b, a, -1)), n = cross(dir, side), L = hypot(...add(b, a, -1)), R = truss.q * 16 * (way === 'up' ? 1.414 : 0.816), wide = truss.w * 16 * 0.707, th = truss.t * 16 * 0.707, pan = L / max(1, round(L / (2.1 * R))), g = R + wide + th;
    const at = (x, y, z) => {
      const r = [x - a[0], y - a[1], z - a[2]], l = dot(r, dir), v = dot(r, n), w = dot(r, side); if (l < 0 || l > L || abs(v) > R + th || abs(w) > wide + th) return null;
      if (hypot(v, w) < 3.2 * k) return wrap(l / 40) < 0.2 ? 'dark' : 'glow';
      const e = l / pan, i = floor(e), f = e - i, t = i & 1 ? 1 - f : f, post = min(f, 1 - f) * pan;
      return abs(abs(w) - wide) < 5 && (abs(v - (2 * t - 1) * R) * 0.72 < bar || post < bar * 0.6) || abs(abs(v) - R) < 5 && post < bar ? 'body' : null;
    };
    for (let i = 0; i < 12; i++) { const p = add(a, dir, L * i / 12), q = add(a, dir, L * (i + 1) / 12); out.push({ lo: p.map((x, c) => min(x, q[c]) - g), hi: p.map((x, c) => max(x, q[c]) + g), at }); }
  }
  return out;
}
// the lattice of a small star's claws and the round joints in it
function latticeParts(st, o) {
  const n = 18, T = Array.from({ length: n + 1 }, (_, i) => i / n), W = 0.85;
  return clawsOf(st, o).flatMap(({ at, side, size, flipd, joints }) => {
    const arm = (l, p, v, w, h) => {
      v *= flipd; const b = 2.6 * w, q = wrap(l / b), r = l / b - floor(l / b), rib = min(q, 1 - q) * b < 0.17 * w;
      if (v < -h + 0.34 * h) return abs(p) < 0.2 * w ? wrap(l / 72) < 0.3 ? 'whitelight' : 'dark' : 'body';
      if (v > h - 0.3 * h) return abs(p) < 0.3 * w ? v > h - 0.12 * h ? null : 'glow' : rib ? 'gold' : 'dark';
      const e = w - abs(p), y = v / h; if (abs(y) > 0.62 || rib) return rib && abs(y) < 0.5 && abs(y) > 0.3 && e < 2 ? 'gold' : 'body';
      return abs(y - (floor(l / b) & 1 ? 1 - 2 * r : 2 * r - 1) * 0.6) < 0.17 ? 'body' : e < 0.3 * w ? null : 'dark';
    };
    return [...joints.map(t => drum(at(t), side, size(t) * 1.25, size(t) * 1.12, (r, g) => r > 0.8 ? wrap(g * 14) < 0.35 ? 'gold' : 'dark' : r > 0.6 ? 'accent' : r > 0.3 ? 'dark' : 'glow')), ...girder(T.map(at), T.map(t => [size(t) * W, size(t)]), side, arm, 0.3)];
  });
}
// the tip of each claw: three prongs round a ball of light, copper coils and a bolt to the star; and the rams that work it
function tipParts(st, o) {
  const u = 16 * st.k, C = [0, st.cy * 16 + 8, 0], R = 8.4 * u, out = [];
  for (const { s, at, side, size, tan, inn, joints: [j0, j1] } of clawsOf(st, o)) {
    const end = at(1), aim = unit(add(C, end, -1)), o1 = unit(cross(aim, side)), o2 = cross(aim, o1), z1 = size(1) * (st.bent ? 1 : 0.75), off = st.bent ? 1 : 2;
    out.push(...circle(3, a => { const d = add(o1.map(q => q * cos(a)), o2, sin(a)); return [limb([[...add(end, d, z1 * 0.8), z1 * 0.5], [...add(add(end, d, z1 * 1.7), aim, 1.4 * u), z1 * 0.4], [...add(add(end, d, z1 * 0.8), aim, 3 * u), z1 * 0.16]], (x, y, z, t) => t > 0.8 ? 'glow' : t < 0.3 ? 'accent' : 'dark')]; }),
      ball(...add(end, aim, 1.3 * u), z1 * 0.75, z1 * 0.75, z1 * 0.75, 'whitelight'), ...(st.bent ? [0.86, 0.9, 0.94] : st.k > 1.72 ? [0.9, 0.95] : [0.88, 0.92, 0.96]).map(t => hoop(at(t), tan(t), size(t) * (st.bent ? 1.25 : 1.4), size(t) * 0.25, 0.3 * u, 'copper')),
      ...bolt(add(end, aim, 1.4 * u), add(C, unit(add(end, C, -1)), R - 0.2 * u), s > 0 ? 3 : 8, 2.2 * u, max(3.4, 0.24 * u), 'whitelight', 1));
    for (const [a, b] of [[0.05, j0 - 0.05], [j0 + 0.06, j1 - 0.06], [j1 + 0.07, 0.84]]) { if (b - a < 0.06) continue; const f = (t, w) => add(at(t), inn(t), size(t) * w); out.push(...ram(f(a, off), f(b, off), size((a + b) / 2) * 0.3), bar(at(a), f(a, off * 1.05), size(a) * 0.35, 'accent'), bar(at(b), f(b, off * 1.05), size(b) * 0.35, 'accent')); }
  }
  return out;
}
// where a claw is in fine detail, slopes and all: its joints, its tip and its foot
const clawNear = (st, o) => { const [c] = clawsOf(st, o), k = 16 * st.k, { r, w } = jointOf(st.k), js = c.joints.map(c.at), tip = c.at(1); return (x, y, z) => { const p = [abs(x), y, abs(z)]; return hypot(...add(p, tip, -1)) < 3.4 * k || js.some(q => { const d = add(p, q, -1), l = dot(d, c.side); return abs(l) < w * 16 + 14 && sqrt(max(0, dot(d, d) - l * l)) < r * 16 + 14; }); }; };
// (cut coarser than the rest: on a very large star, which is seen from afar, in eighths)
const clawParts = (st, o, near) => [...[...jointParts(st, o), ...tipParts(st, o)].map(q => ({ ...q, coarse: st.k > 1.72 ? 8 : true })), ...cellParts(railCells(st, o).filter(c => c.k * 16 - o[2] >= -8 && near(c.i * 16 - o[0] + 8, c.j * 16 - o[1] + 8, c.k * 16 - o[2] + 8)), o), ...coarse(braceParts(st, o))];
// st: its measures (starOf). base: the layer its collar stands on; round: the ring lies level (a plan that is the same both ways)
// beam: false where there is nothing under it for its beam to come down to
export function starParts(st, { base, round = false, plain = false, beam = true, o = [8, 0, 8] }) {
  const k = st.k, u = 16 * k, cy = st.cy * 16 + 8, R = 8.4 * u, s0 = 10.6 * u, s1 = 12.5 * u, g = max(24, 4 * u), out = [], C = [0, cy, 0];
  const P = (q, f) => C.map((c, i) => c + q[i] * f), both = v => [1, -1].map(s => [v[0] * s, v[1], v[2]]);
  const w0 = 2.4 * k, fy = st.up * 16;
  // ---- eight curved plates of armour round it: a raised rim, bolted; panels with a line of light in the joints; a copper-wound magnet in the middle of each
  const plate = (x, y, z) => {
    const Y = y - cy, d = hypot(x, Y, z); if (d < s0 || d > s1 + 0.5 * u) return null;
    const a = abs(x), b = abs(Y), c = abs(z), e = min(a - g, c - g, b - g * 0.75); if (e < 0) return null;
    const m = (a + b + c) / (sqrt(3) * d), q = Math.acos(min(1, m)) * d, G = atan2(b - (a + c) / 2, a - c);
    if (q < 3.1 * u) return d > s1 + 0.3 * u ? q < 0.9 * u || q > 1.9 * u && q < 2.7 * u ? q < 0.9 * u ? 'glow' : 'copper' : null : q < 1.1 * u ? 'glow' : q < 1.8 * u ? 'dark' : wrap(q / (0.65 * u)) < 0.4 ? 'dark' : 'copper';
    if (d > s1) return null;
    if (e < 0.9 * u) return d < s0 + 0.5 * u ? 'copper' : e < 0.3 * u ? 'dark' : wrap((a - c + b * 0.5) / (2.2 * u)) < 0.16 ? 'gold' : 'accent';
    if (d < s0 + 0.5 * u) return 'copper'; if (d > s1 - 0.5 * u) return null;
    const seam = min(abs(wrap(G * 3 / PI) - 0.5) * d * 0.25, abs(q - 5 * u)); return seam < 0.22 * u ? d > s1 - 0.9 * u ? null : 'glow' : 'body';
  };
  const cube = (n, r, f) => { const list = [], w = 2 * r / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) { const lo = [-r + i * w, -r + j * w, -r + l * w], hi = lo.map(q => q + w), near = hypot(...lo.map((q, t) => max(0, q, -hi[t]))), far = hypot(...lo.map((q, t) => max(abs(q), abs(hi[t])))); if (far >= f[0] && near <= f[1] && hi[2] > 0) list.push([add(C, lo), add(C, hi)]); } return list; };
  // the same in whole blocks: the same masses, in broad bands of colour
  function plainStar() {
    const list = [];
    list.push(...both(out1).map(d => drum(P([d[0], d[0] * out1[0] < 0 ? -out1[1] : out1[1], 0], 14 * u), [d[0], d[0] * out1[0] < 0 ? -out1[1] : out1[1], 0], 1.6 * u, 1.2 * u, 'dark')));
    for (const e of st.bent ? [1, -1].map(a => [a * st.legs * 16, st.arc.top * 16, st.arc.tip * 16]) : clawsOf(st, o).map(c => c.at(1))) { list.push(ball(...add(e, unit(add(C, e, -1)), 1.2 * u), 1.7 * u, 1.7 * u, 1.7 * u, 'glow')); }
    return list;
  }
  // ---- the ring that holds the plates, upright along the hall, with a ram to each side; and the toothed ring that spins round it on two pivots
  const tilt = round || plain ? 0 : st.tilt, ax = [-sin(tilt), cos(tilt), 0], out1 = [cos(tilt), sin(tilt), 0], Rm = 11.7 * u, Ro = 16.1 * u;
  const upright = hoop(C, [0, 0, 1], Rm, 0.95 * u, 0.85 * u, (t, o, d) => abs(o) < 0.3 * u && d > 0 ? d > 0.6 * u ? null : 'glow' : d < -0.55 * u ? 'copper' : wrap(t * 24) < 0.14 ? 'gold' : wrap(t * 12 + 0.5) < 0.24 ? 'accent' : 'dark');
  const spun = spunRing(C, ax, u);
  const arcOf = (part, n, r, w) => { const V = cross(part[0], [0, 0, 1]), W = [0, 0, 1], list = []; for (let i = 0; i < n; i++) { const pts = [0, 0.5, 1].map(t => { const a = PI * (i + t) / n; return add(P(V, cos(a) * r), W, sin(a) * r); }); list.push([[0, 1, 2].map(c => min(...pts.map(p => p[c])) - w), [0, 1, 2].map(c => max(...pts.map(p => p[c])) + w)]); } return list; };
  if (plain) return plainStar();
  out.push(...coarse(pieces(spun.at, arcOf([ax], 14, Ro, 2.1 * u))), ...both(out1).flatMap(d => { const e = [d[0], d[0] * out1[0] < 0 ? -out1[1] : out1[1], 0]; return [drum(P(e, 14 * u), e, 1.5 * u, 0.7 * u, (r, t) => r > 0.72 ? wrap(t * 10) < 0.4 ? 'gold' : 'dark' : 'accent'), bar(P(e, 12 * u), P(e, 15.6 * u), 0.8 * u, 'iron')]; }));
  for (const t of [35, 60, 120, 145, -35, -60, -120, -145]) { const e = [cos(t * PI / 180), sin(t * PI / 180), 0]; out.push(...ram(add(P(e, Rm), [0, 0, 1], 0.7 * u), add(P(e, Rm * cos(g / Rm)), [0, 0, 1], g + 0.3 * u), 0.42 * u, 0.5)); }
  out.push({ lo: add(C, [-13 * u, -13 * u, -u]), hi: add(C, [13 * u, 13 * u, u]), at: upright.at });
  out.push(...coarse(pieces(plate, cube(6, s1 + 0.6 * u, [s0, s1 + 0.6 * u]))));
  // ---- the star: cells of hot gas with bright lanes between them, dark spots, and loops of it that rise and fall back
  out.push(...sunParts(st));

  // ---- the four claws: jointed trusses of slopes (starBands), with what is on them, and their feet
  for (const { at, side } of clawsOf(st, o)) {
    // its foot: a bolted plate with a striped edge, four gussets and a great pin
    const F = [at(0)[0], fy, at(0)[2]], r = w0 * 16, wide = min(r * 1.95, max(r * 1.2, (st.half - st.foot[1] - 1) * 16)) /* (not over the edge of the roof) */, e1 = min(r * 1.12, wide - r * 0.5); out.push(drum(add(F, [0, 1.7 * u, 0]), side, r * 0.95, r * 1.35, (q, g) => q > 0.7 ? wrap(g * 12) < 0.4 ? 'gold' : 'dark' : 'accent'), ...[-1, 1].map(e => { const c = add(F, side, e * e1), H = fy + 2.3 * u; return taper(fy + 4, H, [c[0] - r * 0.5, c[0] + r * 0.5, c[2] - r * 0.5, c[2] + r * 0.5], [c[0] - r * 0.4, c[0] + r * 0.4, c[2] - r * 0.4, c[2] + r * 0.4], (x, y, z, q) => y > H - 5 ? 'gold' : 'ink'); }),
      ...circle(12, g => [lathe(F[0] + cos(g) * wide * 0.88, F[2] + sin(g) * wide * 0.88, [[fy + 6, 3.4], [fy + 11, 3.4]], 'gold', 6)]), lathe(F[0], F[2], [[fy, wide], [fy + 7, wide]], (x, y, z) => hypot(x - F[0], z - F[2]) > wide * 0.93 ? hazard(x, y, z) : 'dark', 8));
  }

  out.push(...(st.bent ? [...tipParts(st, o), ...latticeParts(st, o)] : clawParts(st, o, smallNear(st, o))), ...(beam ? beamParts(st, base) : []));
  return out;
}

// ---------------------------------------------------------------- the accelerator's rings
// One ring, its middle at y = 0, standing on y = foot. g: its measures (ringsOf); to: how far the ends of the beam pipes stand out to each side of it
// the star itself: cells of hot gas, dark spots, and loops that rise and fall back
function sunParts(st) {
  const k = st.k, u = 16 * k, cy = st.cy * 16 + 8, R = 8.4 * u, C = [0, cy, 0], P = (q, f) => C.map((c, i) => c + q[i] * f), out = [];
  const cube = (n, r, f) => { const list = [], w = 2 * r / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let l = 0; l < n; l++) { const lo = [-r + i * w, -r + j * w, -r + l * w], hi = lo.map(q => q + w), near = hypot(...lo.map((q, t) => max(0, q, -hi[t]))), far = hypot(...lo.map((q, t) => max(abs(q), abs(hi[t])))); if (far >= f[0] && near <= f[1] && hi[2] > 0) list.push([add(C, lo), add(C, hi)]); } return list; };
  for (let i = 0; i < 7; i++) { const a = 2 * PI * chance(i, 3, 5), b = (chance(i, 4, 5) - 0.5) * 2.2, n = [cos(a) * cos(b), sin(b), abs(sin(a)) * cos(b)], w = unit(cross(n, [chance(i, 6), 1, chance(i, 7)])), m = P(n, R - 0.2 * u); out.push(torus(m, w, (1.2 + 0.5 * chance(i, 8)) * u, 0.3 * u, t => wrap(t * 9 + i * 0.3) < 0.4 ? 'whitelight' : 'glow')); }
  const n0 = (x, y, z) => { if (hypot(x, y - cy, z) < R - 0.6 * u) return 'glow'; const a = noise(x * 0.62 / u, (y - cy) * 0.62 / u, z * 0.62 / u, 2), b = noise(x * 1.3 / u, (y - cy) * 1.3 / u, z * 1.3 / u, 5); return a > 0.95 ? 'accent' : abs(b) < 0.1 ? 'whitelight' : 'glow'; };
  out.push(...coarse(pieces((x, y, z) => hypot(x, y - cy, z) < R - 0.4 * u ? 'glow' : hypot(x, y - cy, z) < R + 0.4 * u && hypot(x, y - cy, z) < R + 0.25 * u * noise(x * 1.3 / u, (y - cy) * 1.3 / u, z * 1.3 / u, 5) ? n0(x, y, z) : null, cube(6, R + 0.4 * u, [0, R + 0.4 * u]))));
  return out;
}
function beamParts(st, base) {
  const k = st.k, u = 16 * k, cy = st.cy * 16 + 8, R = 8.4 * u, out = [];
  // ---- the beam: a strand of light twists round it, through focusing magnets, up out of a collar with eight fangs
  const y0 = base * 16, R2 = max(3, floor(4.5 * k + 0.5)) * 16 + 8, top = cy - R + 0.6 * u, r = 17, high = min(3.6 * u, top - y0 - 40);
  const first = y0 + high + 14, many = max(1, floor((top - first) / 88)), step = (top - first) / many;
  for (let i = 0; i < many; i++) { const y = first + (i + 0.5) * step; if (y > top - 14) continue; out.push(hoop([0, y, 0], [0, 1, 0], 27, 6, 9, (t, o, d) => abs(o) > 6 ? 'dark' : wrap(t * 12) < 0.3 ? 'accent' : 'copper'), ...circle(4, a => [limb([[cos(a + PI / 4) * 31, y - 15, sin(a + PI / 4) * 31, 3], [cos(a + PI / 4) * 36, y, sin(a + PI / 4) * 36, 4.5], [cos(a + PI / 4) * 31, y + 15, sin(a + PI / 4) * 31, 3]], 'body')])); }
  for (const p of [0, PI]) { const m = max(5, ceil((top - y0) / 26)); for (const e of [0]) out.push(...bend(Array.from({ length: m + 1 }, (_, i) => { const t = i / m, a = p + t * (top - y0) / 60; return [cos(a) * 19, y0 + (top - y0) * t, sin(a) * 19, 3.4]; }), 'whitelight', 3)); }
  out.push(lathe(0, 0, [[y0, r], [top, r]], 'glow'));
  const e = high / 3.6; out.push(...circle(8, a => { const q = (f, y, w) => [cos(a + PI / 8) * f, y0 + y, sin(a + PI / 8) * f, w]; return [limb([q(R2 * 0.72, 1.4 * e, 0.42 * e), q(R2 * 0.78, 2.5 * e, 0.36 * e), q(max(30, R2 * 0.42), 3.55 * e, 0.16 * e)], (x, y, z, t) => t > 0.82 ? 'glow' : wrap(t * 5) < 0.2 ? 'gold' : 'dark'), lathe(cos(a) * (R2 - 11), sin(a) * (R2 - 11), [[y0 + 0.95 * e, 4.5], [y0 + 0.95 * e + 9, 4.5]], (x, y) => y > y0 + 0.95 * e + 2 ? 'lamp' : 'dark')]; }),
    hoop([0, y0 + 1.7 * e, 0], [0, 1, 0], R2 * 0.5, R2 * 0.13, 0.45 * e, (t, o) => wrap(o / 7) < 0.4 ? 'dark' : 'copper'),
    lathe(0, 0, [[y0, R2], [y0 + 0.95 * e, R2], [y0 + 0.96 * e, R2 * 0.82], [y0 + 1.5 * e, R2 * 0.66]], (x, y, z, t, q, w) => y > y0 + 0.95 * e ? wrap(t * 16) < 0.2 ? 'gold' : 'accent' : q > R2 - 5 && y > y0 + 0.62 * e ? hazard(x, y, z) : wrap(t * 8 + 0.5) < 0.08 ? 'dark' : 'ink', 8));
  return out;
}
// the toothed ring that spins round the star, wound with copper
const spunRing = (C, ax, u) => hoop(C, ax, 16.1 * u, 0.95 * u, 1.05 * u, (t, o, d) => { const q = wrap(t * 24); if (d > 0.95 * u) return abs(o) < 0.8 * u ? 'dark' : null; if (q < 0.34) return abs(o) > 0.75 * u ? 'dark' : wrap(q * 9) < 0.5 ? 'copper' : 'dark'; if (d < -0.5 * u) return abs(o) < 0.45 * u ? 'glow' : 'dark'; if (d > 0.5 * u && abs(o) < 0.4 * u) return d > 0.75 * u ? null : 'glow'; return abs(o) > 0.7 * u ? 'accent' : 'body'; }, { teeth: 48, deep: 0.55 * u });
// A very large star keeps the smooth body of the whole-block one, and has fine detail where there is something to see: its claws' joints, braces and tips,
// the ring that spins round it, the beam and its collar. dressNear: where that is (bigMix, art-grid.js)
export const starDress = (st, base, o) => [...clawParts(st, o, dressNear(st, base, o)), ...sunParts(st), ...coarse(circle(16, g => { const u = 16 * st.k, C = [0, st.cy * 16 + 8, 0], q = spunRing(C, [0, 1, 0], u), n = 3.6 * u, a = cos(g) * 16.1 * u, b = sin(g) * 16.1 * u; return [{ lo: [a - n, C[1] - 1.4 * u, b - n], hi: [a + n, C[1] + 1.4 * u, b + n], at: q.at }]; })), ...beamParts(st, base)];
// where a small star is in fine detail: all but the rails of its claws. (What is between them is kept where no rail is: opt.loose of bigMix)
export function smallNear(st, o) { const claw = clawNear(st, o), C = st.cy * 16 + 8, k = 16 * st.k; return (x, y, z) => hypot(x, y - C, z) < 14 * k || y < (st.up + 2.4 * st.k) * 16 + 8 || claw(x, y, z); }
export const dressNear = (st, base, o) => { const claw = clawNear(st, o), R2 = (max(3, floor(4.5 * st.k + 0.5)) + 1.3) * 16, top = (st.cy - 7.8 * st.k) * 16; return (x, y, z) => claw(x, y, z) || abs(y - st.cy * 16 - 8) < 1.3 * 16 * st.k + 8 && abs(hypot(x, z) - 16.1 * 16 * st.k) < 1.7 * 16 * st.k + 8 || hypot(x, y - st.cy * 16 - 8, z) < (abs(y - st.cy * 16 - 8) < 8.6 * 16 * st.k ? 10.3 : 8.6) * 16 * st.k + 8 || y < top && hypot(x, z) < (y < (base + 4 * st.k) * 16 ? R2 : 56); };
// In whole blocks what is round is laid out as bands of shallow slopes (roundBand), so it runs in one smooth line. A ring's shell, a step narrower at its
// edges, with the light along the inside and both sides; and round it its magnets
// A strap round a body of slopes (has: whether a point is in it, inBand): that body a little larger all round, so it follows the slopes however they run.
// along: how far from the strap's middle, across: along the axis; wide: half its width
const grown = (has, d) => (x, y, z) => [[0, 0, 0], [d, 0, 0], [-d, 0, 0], [0, d, 0], [0, -d, 0], [0, 0, d], [0, 0, -d], [0, d * 0.7, d * 0.7], [0, d * 0.7, -d * 0.7], [0, -d * 0.7, d * 0.7], [0, -d * 0.7, -d * 0.7]].some(([a, b, c]) => has(x + a, y + b, z + c));
export const strapped = has => { const out = grown(has, 5), bolts = grown(has, 7.5); return (x, y, z, along, across, wide = 7) => abs(along) > wide ? null : out(x, y, z) ? abs(along) > wide - 2.5 ? 'accent' : 'dark' : abs(along) < 2.5 && wrap(across / 20) < 0.25 && bolts(x, y, z) ? 'gold' : null; };
// (as measures for roundBand, the first on top: on each side a line of light between two raised edges, all lying on the shell, which is whole under them and
// dark there; lamps along its back. A block holds one shape, so two bands must never share one: where they do, what is left of it is a gap. Hence the
// distance between them, and nothing is ever let into the shell)
function shellOf(g, o) {
  const { A, B, th } = g, w = g.w * 16 + 8, mean = (A + B + th) / 2, all = { axis: 0, mid: [0, 0, 0], o }, side = l => abs(l * 16 - o[0] + 8), rib = max(0.75, th * 0.1), edge = max(1, th * 0.15), edged = th >= 8, top = n => (p, q, l) => side(l) > w - 16 ? n : null;
  const band = (a, b, half, ink) => ({ ...all, a: [A + b, B + b], inner: [A + a, B + a], half, ink }), every = (p, q) => wrap(atan2(q, p) * mean / 5) < 0.2;
  const inside = (p, q) => hypot(p / A, q / B) < 1 + 0.9 / mean, back = (p, q) => hypot(p / (A + th), q / (B + th)) > 1 - 1.6 / mean;
  return [band(th / 2 - rib, th / 2 + rib, w, top('glow')), ...(edged ? [band(0, edge, w, top('body')), band(th - edge, th, w, top('body'))] : []),
    band(0, th, w - 16, (p, q, l) => side(l) < 9 && inside(p, q) ? 'glow' : side(l) < 9 && back(p, q) && every(p, q) ? 'whitelight' : edged && side(l) > max(w - 32, 9) ? 'dark' : 'body')];
}
export function ringBands(g, foot, o, to, hubbed = true) {
  const { A, B, th } = g, w = g.w * 16 + 8;
  const side = l => abs(l * 16 - o[0] + 8), up = (q, n) => q * 16 - 8 < foot ? null : n, R = th / 2 + 1.6;
  // (the round magnets; where a beam pipe meets one, a collar that is the same on every ring)
  const round = (e, r, half, ink) => roundBand({ axis: 0, mid: [0, sin(e) * (B + th / 2) * 16, cos(e) * (A + th / 2) * 16], half, a: [r, r], o, ink: (p, q, l) => up(q + sin(e) * (B + th / 2), ink(hypot(p, q), side(l))) });
  const hubs = !hubbed ? [] : Array.from({ length: 9 }, (_, i) => i * 22.5).flatMap(d => { const e = d * PI / 180, pipe = PIPES.includes(min(d, 180 - d)); return [...round(e, R, w + 16, (r, s) => r > R * 0.62 ? 'accent' : !pipe && s > w && r < R * 0.3 ? 'amberlight' : 'dark'), ...(pipe ? round(e, max(1.5, R * 0.45), to, (r, s) => s < w + 16 ? null : r < R * 0.24 ? 'amberlight' : 'accent') : [])]; });
  return [...hubs, ...shellOf(g, o).flatMap(s => roundBand({ ...s, ink: (p, q, l) => up(q, s.ink(p, q, l)) }))];
}
// a beam pipe from x0 to x1: glass round a glowing core, with magnets
export function pipeBands(x0, x1, cy, cz, r, o) {
  const all = { axis: 0, mid: [(x0 + x1) / 2, cy, cz], half: (x1 - x0) / 2, o }, m = l => abs(wrap((l * 16 - o[0] + 8) / 96) * 96 - 48);
  return [...roundBand({ ...all, a: [(r + 8) / 16, (r + 8) / 16], ink: (p, q, l) => m(l) < 16 ? m(l) < 9 ? 'accent' : 'dark' : null }), ...roundBand({ ...all, a: [(r - 2) / 16, (r - 2) / 16], ink: (p, q) => hypot(p, q) < 0.8 ? 'glow' : 'glass' })];
}
// The claws of a small star in whole blocks, as roundBand has them: three lengths, each thinner than the last, with a round joint between
function armBands(st, o) {
  const { A, B, y, t0, t1 } = st.arc, w0 = 2.4 * st.k, fy = st.up * 16, bent = (p, q) => (atan2(q / B, abs(p) / A) - t0) / (t1 - t0), cuts = [-0.1, 0.3, 0.64, 1];
  return [1, -1].map(a => a * st.legs * 16).flatMap(x => [
    ...[0.3, 0.64].flatMap((e, i) => { const s = t0 + (t1 - t0) * e, r = max(1.5, w0 * [1.35, 1.1][i]); return [1, -1].flatMap(b => roundBand({ axis: 0, mid: [x, (y + B * sin(s)) * 16, b * A * cos(s) * 16], half: w0 * [15, 12.5][i] + 8, a: [r, r], o, ink: (p, q) => hypot(p, q) > r * 0.6 ? 'accent' : 'dark' })); }),
    ...[1, 0.78, 0.56].flatMap((f, i) => { const w = max(0.75, w0 * f * 0.8), a = [A + w, B + w]; return roundBand({ axis: 0, mid: [x, y * 16, 0], half: max(8, w0 * f * 12), a, inner: [A - w, B - w], o, ink: (p, q, l) => { const e = bent(p, q); if (e < cuts[i] || e >= cuts[i + 1] || q * 16 + y * 16 < fy) return null; return abs(l * 16 - o[0] + 8 - x) < 9 && hypot(p / a[0], q / a[1]) > 1 - 0.8 / A ? wrap(e * 14) < 0.25 ? 'whitelight' : 'dark' : 'body'; } }); })]);
}
// the round parts of a captive star: its two rings, its beam and collar, and the plates its claws stand on
// (only 'rails': just those of its claws, for a small star in fine detail; 'mixed': all of a very large one but what is in tiles)
export function starBands(st, base, o, only = '') {
  if (only === 'rails') return railCells(st, o);
  const k = st.k, C = [0, st.cy * 16 + 8, 0], one = (axis, r, w, d, ink) => roundBand({ axis, mid: C, half: d, a: [r + w, r + w], inner: [r - w, r - w], o, ink }), turn = (p, q, n) => wrap(atan2(q, p) / (2 * PI) * n), fy = st.up * 16, w0 = 2.4 * k, fu = st.bent ? st.legs : st.foot[0];
  const disc = (x, z, y0, y1, r, ink) => roundBand({ axis: 1, mid: [x, (y0 + y1) / 2, z], half: (y1 - y0) / 2, a: [r, r], o, ink }), R2 = max(3, floor(4.5 * k + 0.5)) + 0.5, y0 = base * 16, top = C[1] - 7.8 * 16 * k;
  const layers = [], R = 8.4 * k;
  for (let d = -floor(R); d <= R; d++) { const r = sqrt(max(0, R * R - d * d)); if (r > 0.9) layers.push(...roundBand({ axis: 1, mid: [0, C[1] + d * 16, 0], half: 4, a: [r, r], o, ink: () => 'glow' })); }
  // (above and below it a crown of round steps, each smaller than the one before)
  const crown = [0, 1, 2, 3].flatMap(i => [1, -1].flatMap(s => { const y0 = 9 * k + i * k, y1 = y0 + k, r = [8.8, 7.6, 5.8, 3.6][i] * k; return roundBand({ axis: 1, mid: [0, C[1] + s * (y0 + y1) * 8, 0], half: k * 8 + 1, a: [r, r], o, ink: (p, q) => i === 0 ? hypot(p, q) > r - 1.5 && turn(p, q, 8) < 0.12 ? 'whitelight' : 'accent' : i === 2 && hypot(p, q) > r - 1.3 && turn(p, q, 12) < 0.3 ? 'glow' : i === 3 ? hypot(p, q) < 1.1 ? 'whitelight' : 'dark' : 'body' }); }));
  return [...one(1, 16.1 * k, max(0.9, 1.05 * k), max(12, 1.1 * 16 * k), (p, q) => turn(p, q, 12) < 0.3 ? 'glow' : turn(p, q, 12) < 0.4 ? 'accent' : 'dark'), ...one(2, 11.7 * k, max(0.9, 1.1 * k), max(9, 0.9 * 16 * k), (p, q) => turn(p, q, 8) < 0.12 ? 'accent' : 'dark'),
    ...(st.bent ? armBands(st, o) : railCells(st, o, only !== 'mixed')),
    ...[1, -1].flatMap(a => [1, -1].flatMap(b => [disc(a * fu * 16, b * st.foot[1] * 16, fy, fy + 16, w0 * 1.7, (p, q) => hypot(p, q) > w0 * 1.7 - 1.2 && turn(p, q, 4) < 0.14 ? 'whitelight' : 'dark'), disc(a * fu * 16, b * st.foot[1] * 16, fy + 16, fy + 32, w0 * 1.4, () => 'accent')].flat())),
    ...disc(0, 0, y0, y0 + 16, R2, (p, q) => hypot(p, q) > R2 - 1.2 && turn(p, q, 8) < 0.2 ? 'whitelight' : 'dark'), ...disc(0, 0, y0 + 16, y0 + 32, R2 - 1, () => 'accent'),
    ...disc(0, 0, y0 + 32, top, 2.5, (p, q, l) => (l - base) % 7 === 5 ? 'accent' : hypot(p, q) < 1.6 ? 'glow' : null), ...crown, ...layers];
}
// Where a ring is in fine detail when many of them or very large ones stand there: its magnets and its feet
const STRAP = 5.625; // (degrees between the straps of a small ring: three from one magnet to the next)
const strapAt = (mean, y, z) => { const a = atan2(y, abs(z)) * 180 / PI, n = Math.round(a / STRAP); return n % 4 ? (a - n * STRAP) * PI / 180 * mean : 1e9; };
export const ringNear = (g, foot, straps) => { const A = g.A * 16, B = g.B * 16, th = g.th * 16, mean = (A + B + th) / 2, half = min(3.6, 1.45 * 16 * 180 / PI / mean + 1) + 14 * 180 / PI / mean; return (x, y, z) => straps && abs(strapAt(mean, y, z)) < 19 || y < foot + 56 || abs(wrap(atan2(y, abs(z)) * 180 / PI / 22.5 + 0.5) - 0.5) * 22.5 < half; };
export const PIPES = [22.5, 67.5];
// joined: the measures of its middle (o), when the shell between the magnets is whole blocks: then what stands beside a magnet is that same shell, so the two meet
export function ringParts(g, { foot, to, plain = false, joined = null, straps = false }) {
  const A = g.A * 16, B = g.B * 16, th = g.th * 16, w = g.w * 16 + 8, out = [], ch = 11, mean = (A + B + th) / 2, y1 = foot + 40;
  const yoke = 22.5, half = min(3.6, 1.45 * 16 * 180 / PI / mean + 1), nearest = a => (wrap(a / yoke + 0.5) - 0.5) * yoke;
  // (a magnet round a shell of whole blocks is larger, as that strays a little from the true curve)
  const grow = joined ? 1 + (straps ? 24 : 36) / th : 1, strap = straps && joined && strapped(inBand(shellOf(g, joined).at(-1))), shell = joined && shellOf(g, joined).map(s => ({ ...s, has: inBand(s) }));
  const filled = (x, y, z) => { for (const s of shell) if (s.has(x, y, z)) { const l = floor((x + joined[0]) / 16), n = s.ink(abs(z) / 16, y / 16, l); if (n) return n; } return null; };
  const at = yokes => (x, y, z) => { const n = shape(yokes, x, y, z); return n || !joined || abs(nearest(atan2(y, abs(z)) * 180 / PI)) < half - 0.4 && y > y1 ? n : strap && y > y1 && strap(x, y, z, strapAt(mean, y, z), hypot(y, z) > mean - 24 && hypot(y, z) < mean + 24 ? y : x) || filled(x, y, z); };
  const shape = (yokes, x, y, z) => {
    const inn = hypot(z / A, y / B); if (inn < 0.85) return null; const outer = hypot(z / (A + th), y / (B + th)), q = th / 2 + (th * (inn - 1) / max(1e-6, inn - 1 + 1 - outer) - th / 2) / grow, o = abs(x); if (q < -15 || q > th + 15) return null;
    const a = atan2(y, z) * 180 / PI, n = nearest(a), s = a * PI / 180 * mean, sn = abs(n) * PI / 180 * mean, sh = half * PI / 180 * mean, fromEnd = sh - sn;
    if (plain) return fromEnd > 0 ? q > -10 && q < th + 13 && o < w + 13 && min(q + 10, th + 13 - q) + w + 13 - o > 14 ? abs(q - th / 2) < 9 && sn < 9 ? 'amberlight' : fromEnd < 17 && sn > 9 ? 'accent' : q > th - 4 && o < 9 && sn < 9 ? 'amberlight' : 'dark' : null
      : q < 0 || q > th || o > w || w - o + min(q, th - q) < 9 ? null : q < 16 && o < 9 || w - o < 16 && abs(q - th / 2) < 8.5 ? 'glow' : q > th - 16 && o < 9 && wrap(s / 72) < 0.24 ? 'whitelight' : 'body';
    if (yokes !== fromEnd > 0) return null;
    if (fromEnd > 0) {
      // a magnet round it: a yoke with its corners cut off, bolts, a copper coil and a lamp on each side, fins along the back and an emitter to the inside
      const Q = min(q + 9, th + 13 - q), O = w + 13 - o; if (O < 0) return null;
      if (Q < 0) return q < 0 ? hypot(o, sn) < 13 + q * 0.4 ? q < -12 ? 'glow' : 'gold' : null : null;
      if (Q + O < 13) return null;
      if (q > th + 3) return wrap(sn / 7) < 0.5 && fromEnd > 5 ? 'gray' : o < 7 && sn < 9 ? 'lamp' : null;
      if (fromEnd < 5) return 'accent';
      if (O < 7) { const qq = abs(q - th / 2) / (th / 2 - 4), ss = sn / (sh - 5), m = max(qq, ss * 0.96); if (m > 0.94) return O < 3 ? null : 'dark'; if (m > 0.52) return O < 2 ? null : wrap(m * th / 2 / 6) < 0.36 ? 'dark' : 'copper'; if (m > 0.4) return O < 4 ? null : 'dark'; return hypot(q - th / 2, sn) < 6 ? 'amberlight' : 'gold'; }
      return O < 14 && wrap(o / 9) < 0.3 ? 'dark' : 'ink';
    }
    // between two: a round-shouldered shell with a channel on the inside where the beam runs between copper fins, sunk panels, and two pipes along its back
    const top = th - q; if (q < 0 || o > w) { const p = q > th - 4 ? hypot(q - th - 1, o - w * 0.45) : 99; return p < 6.5 ? 'copper' : null; }
    if (w - o + min(q, top) < ch) return null;
    const cell = 60, c = wrap(s / cell), seam = min(c, 1 - c) * cell;
    if (o < w * 0.42 && q < 17) { const d = hypot(o, q - 11); return d < 6.5 ? 'glow' : wrap(s / 11) < 0.34 && q > 3 ? 'copper' : null; }
    if (o < w * 0.42 + 5 && q < 5) return 'accent';
    if (top < 7) { const p = hypot(q - th - 1, o - w * 0.45); if (p < 6.5) return 'copper'; if (o < w * 0.45 - 9 && top < 4) return wrap(s / 70) < 0.16 ? 'whitelight' : null; return wrap(s / 70) < 0.16 && o < w * 0.45 - 9 ? 'whitelight' : seam < 4.2 ? 'dark' : 'body'; }
    const f = q / th; if (w - o < 10 /* (deep enough to be met in coarse steps) */ && f > 0.24 && f < 0.76) { if (abs(f - 0.5) < 0.08) return w - o < 2 ? null : 'glow'; if (seam < 5) return 'body'; return w - o < 4 ? null : abs(f - 0.5) < 0.12 ? 'dark' : wrap(q / 6) < 0.4 && floor(s / cell) % 3 === 0 ? 'dark' : 'ink'; }
    return seam < 4.2 ? 'dark' : 'body';
  };
  // (its boxes, one for each few degrees over the ground)
  const boxes = [], low = -Math.asin(min(1, max(-1, -foot / (B + th * 0.5)))) * 180 / PI, N = 30, pt = (t, r) => [(B + r) * sin(t), (A + r) * cos(t)];
  const a0 = max(-88, low - 12); for (let i = 0; i < N; i++) { const p = [0, 0.5, 1].flatMap(e => { const t = (a0 + (90 - a0) * (i + e) / N) * PI / 180; return [pt(t, -16 * grow - (joined ? 24 : 0)), pt(t, th + 16 * grow + (joined ? 24 : 0))]; }), Y = p.map(q => q[0]), Z = p.map(q => q[1]); if (max(...Y) < foot) continue; boxes.push([[-w - 14, max(foot, min(...Y) - 1), min(...Z) - 1], [w + 14, max(...Y) + 1, max(...Z) + 1]]); }
  // ---- the beam pipes to the next ring: a glowing core in a glass sleeve between flanges, with a magnet halfway
  const r = th > 80 ? 34 : 24;
  if (!plain) for (const a of PIPES) { const t = a * PI / 180, py = sin(t) * (B + th / 2), pz = cos(t) * (A + th / 2); out.push(drum([to - 4, py, pz], [1, 0, 0], r + 5, 4, (q, h) => q > 0.78 ? wrap(h * 12) < 0.35 ? 'gold' : 'dark' : q > 0.5 ? 'accent' : q > 0.3 ? 'dark' : 'glow'), tube(w + 6, to - 8, py, pz, r - 1, (x, h) => wrap(h * 8) < 0.3 ? 'copper' : 'dark')); }
  // ---- its feet: a saddle with ribs and a striped edge on a bolted plate, and four jacks
  const zc = A * sqrt(max(0.02, 1 - (foot / B) ** 2)) + th / 2, h = min(th / 2 + 14, (g.A + g.th + 2) * 16 - zc), X = w + 15;
  if (plain) { out.push(block(-X, X, foot, foot + 16, zc - h, zc + h, 'dark'), taper(foot + 16, foot + 48, [-X, X, zc - h + 6, zc + h - 6], [-w - 6, w + 6, zc - h * 0.8, zc + h * 0.8], (x, y) => y > foot + 32 ? 'accent' : 'ink')); return out; }
  for (const [sx, sz] of [[1, 1], [1, -1]]) { const t = max(low, 0) * 0 + Math.asin(max(-0.98, min(0.98, (foot + 74) / (B + th / 2)))), pz = cos(t) * (A + (sz > 0 ? th : 0)); out.push(...ram([sx * (X - 6), foot + 10, zc + sz * (h - 8)], [sx * (w + 2), foot + 74, pz], 5, 0.5)); }
  out.push(taper(foot + 8, y1, [-X + 3, X - 3, zc - h + 4, zc + h - 4], [-w - 6, w + 6, zc - h * 0.72, zc + h * 0.72], (x, y, z, e, end) => { if (y > y1 - 5) return 'accent'; const q = end ? z - zc : x; return wrap(q / 18) < 0.3 ? 'ink' : e < 5 ? null : 'dark'; }),
    block(-X, X, foot, foot + 8, zc - h, zc + h, (x, y, z) => max(abs(x) - X, abs(z - zc) - h) > -5 ? hazard(x, y, z) : 'dark'));
  out.push(...pieces(at(true), boxes), ...(plain || joined ? [] : pieces(at(false), boxes)));
  return out;
}
// a beam pipe along x from x0 to x1: what it looks like at x is the same however it is divided up
export const beamPipe = (x0, x1, cy, cz, r, plain = false) => plain ? [tube(x0, x1, cy, cz, r + 6, (x, g, q) => { const m = abs(wrap(x / 96) * 96 - 48), d = q * (r + 6); return d < 9 ? 'glow' : m < 16 ? m < 8 ? 'accent' : 'dark' : d > r - 4 ? null : 'glass'; })] : [tube(x0, x1, cy, cz, r + 5, (x, g, q) => {
  const d = q * (r + 5), c = wrap(x / 96) * 96, m = abs(c - 48);
  if (d < r * 0.3) return 'glow';
  if (m < 15) return d > r + 1 && wrap(g * 4 + 0.125) < 0.25 || d <= r + 1 ? m > 12 ? 'dark' : d > r - 4 ? wrap((m + 2) / 6) < 0.4 ? 'dark' : 'copper' : 'dark' : null;
  if (abs(m - 21) < 3) return d > r ? null : 'accent';
  if (m > 43) return wrap(g * 12) < 0.35 && d > r - 2 ? 'gold' : d > r + 3 ? null : 'dark';
  if (d > r * 0.72 && d < r * 0.72 + 5 && wrap(g * 4) < 0.1) return 'iron';
  return d > r * 0.62 && d < r * 0.62 + 3.4 ? 'glass' : null;
})];

// ---------------------------------------------------------------- the collector under the roof: a ribbed funnel on rods, where the beam comes down
// y0: its foot, y1: its rim, up: the roof's underside; r: its half width
// the same beam on up through the roof, from y = 0 to up; h0: how far up it starts over the collector's foot, so its strands run on from there;
// plates: [[from, to] …]: where the roof is, a plate closes the gap round it, X and Z to each side
export const shaftParts = (up, h0, plates, X, Z) => [lathe(0, 0, [[0, 17], [up, 17]], 'glow'), ...plates.map(([a, b]) => block(-X, X, a, b, -Z, Z, (x, y, z) => hypot(x, z) < 20 ? 'copper' : 'dark')),
  ...[0, PI].flatMap(p => { const m = max(2, ceil(up / 26)); return bend(Array.from({ length: m + 1 }, (_, i) => { const y = up * i / m, a = p + (h0 - 6 + y) / 60; return [cos(a) * 19, y, sin(a) * 19, 3]; }), 'whitelight', 3); })];
// the housing round it over a raised roof, from y = 0 to h, under a collar of half width R: a drum of ribs that spread at both ends, with copper hoops,
// and between the ribs tall openings through which the beam shows. ground(x, z): how high the roof stands there: its foot follows that, so it suits every
// slope, and what is under it ('body') is the roof's own slope, for the blocks the two share
export const housingParts = (h, R, ground = () => 0) => {
  const n = R > 100 ? 16 : 8, Rw = R - 9, hoops = max(1, round((h - 40) / 44)), gapY = (h - 34) / hoops;
  return [{ lo: [-R - 24, 0, -R - 24], hi: [R + 24, h, R + 24], at: (x, y, z) => {
    const q = hypot(x, z), g = ground(x, z); if (y < g) return 'body'; if (q > R || q < Rw - 7) return null;
    const f = abs(wrap(atan2(z, x) / (2 * PI) * n) - 0.5) * 2, d = f * PI * q / n, end = min(y, h - y), spread = max(0, 1 - end / 22) ** 2;
    if (y < g + 6 || end < 7) return q > R - 3 && f < 0.5 && y > g + 2 ? 'gold' : 'dark';
    if (d < 5 + 3 * spread) return q < R - 5 + 4 * spread ? d < 1.6 && q > R - 7 && end > 20 ? 'accent' : 'dark' : null;
    if (end < 12 || y < g + 10) return q < Rw + 2 ? 'copper' : null;
    const m = (y - 17) / gapY, hoop = abs(m - Math.round(m)) * gapY < 3.2; if (hoop) return q > Rw - 5 && q < Rw + 2 ? 'copper' : null;
    return d < 10 && q < Rw && q > Rw - 5 ? 'body' : null;
  } }];
};
export const collectorParts = (y0, y1, up, r, plain = false) => plain ? [lathe(0, 0, [[y0, 17], [up, 17]], 'glow'), ...[1, -1].map(s => bar([s * (r - 8), y1, 0], [s * (r - 8), up, 0], 8, 'dark')),
  { lo: [-r, y0, -r], hi: [r, y1, r], at: (x, y, z) => { const t = (y - y0) / (y1 - y0), q = hypot(x, z), R = r * (0.5 + 0.5 * t); return q > R || q < R - 16 && y > y0 + 16 ? null : y < y0 + 16 ? 'glow' : y > y1 - 16 ? 'accent' : 'body'; } }] : [
  ...circle(4, a => [bar([cos(a) * (r - 4), y1, sin(a) * (r - 4)], [cos(a) * (r - 4), up, sin(a) * (r - 4)], 2, 'iron'), ball(cos(a) * (r - 4), y1, sin(a) * (r - 4), 5, 5, 5, 'gold')]),
  ...[0, PI].flatMap(p => { const m = max(5, ceil((up - y0) / 26)); return bend(Array.from({ length: m + 1 }, (_, i) => { const a = p + i / m * (up - y0) / 60; return [cos(a) * 19, y0 + 6 + (up - y0 - 8) * i / m, sin(a) * 19, 2.6]; }), 'whitelight', 3); }),
  lathe(0, 0, [[y0, 17], [up, 17]], 'glow'), hoop([0, y1 - 3, 0], [0, 1, 0], r - 5, 5, 4, t => wrap(t * 16) < 0.3 ? 'gold' : 'accent'), ...[0.3, 0.5].map(t => hoop([0, y0 + (y1 - y0) * t, 0], [0, 1, 0], r * (0.5 + 0.5 * t) + 1, 3, 4, 'copper')),
  { lo: [-r, y0, -r], hi: [r, y1, r], at: (x, y, z) => { const t = (y - y0) / (y1 - y0), q = hypot(x, z), R = r * (0.5 + 0.5 * t), g = wrap(atan2(z, x) / (2 * PI) * 12); if (q > R || q < R - 9 && y > y0 + 8) return null; if (y < y0 + 8) return q < R - 9 ? 'glow' : 'dark'; return g < 0.22 ? 'body' : q > R - 3 ? null : q < R - 7 ? 'copper' : 'dark'; } }];
