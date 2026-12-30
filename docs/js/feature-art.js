// The grand features of a factory as sculptures (grand-kit.js), in sixteenths of a block: x along the hall, y up, z across it, the same on both sides of
// z = 0. hallworks.js says where they stand and how large they are; bigGrid (art-grid.js) paints them. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { add, ball, bar, bend, block, bolt, chance, circle, cog, cross, dot, drum, girder, hoop, lathe, limb, mast, mix, noise, pieces, ram, shift, stripes, taper, torus, tube, unit, wrap } from './grand-kit.js';

const { abs, atan2, ceil, cos, floor, hypot, max, min, sin, sqrt, PI } = Math;
const hazard = stripes(22);
// (large surfaces are cut in fours: a feature of 60 blocks would take most of the tiles a base may have otherwise)
const coarse = list => list.map(q => ({ ...q, coarse: true }));

// ---------------------------------------------------------------- the captive star
// st: its measures (starOf). base: the layer its collar stands on; round: the ring lies level (a plan that is the same both ways)
export function starParts(st, { base, round = false, plain = false }) {
  const k = st.k, u = 16 * k, cy = st.cy * 16 + 8, R = 8.4 * u, s0 = 10.6 * u, s1 = 12.5 * u, g = max(24, 4 * u), out = [], C = [0, cy, 0];
  const P = (q, f) => C.map((c, i) => c + q[i] * f), both = v => [1, -1].map(s => [v[0] * s, v[1], v[2]]);
  const [fu, fv] = st.foot.map(q => q * 16), w0 = 2.4 * k, most = max(st.foot[1], (st.half - w0 - 1.5 - 0.25 * st.foot[1] - 2.4 * k) / 0.5), bow = min(1.5 * st.foot[1], most) * 16, bu = fu * bow / fv, tip = 8.5 * u;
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
    const list = [], ring = (part, r, n) => arcOf(part, n, r, 2.1 * u), claws = clawLine();
    list.push(...both(out1).map(d => drum(P([d[0], d[0] * out1[0] < 0 ? -out1[1] : out1[1], 0], 14 * u), [d[0], d[0] * out1[0] < 0 ? -out1[1] : out1[1], 0], 1.6 * u, 1.2 * u, 'dark')));
    list.push(...pieces(hoop(C, ax, Ro, max(12, 1.05 * u), max(12, 1.1 * u), t => wrap(t * 12) < 0.4 ? 'glow' : 'dark').at, ring([ax], Ro, 14)), hoop(C, [0, 0, 1], Rm, max(12, 1.1 * u), max(9, 0.9 * u), 'dark'));
    list.push(...pieces((x, y, z) => { const Y = y - cy, d = hypot(x, Y, z), S1 = max(s1, s0 + 26); if (d < s0 || d > S1 + 0.6 * u) return null; const a = abs(x), b = abs(Y), c = abs(z), e = min(a - g, c - g, b - g * 0.75); if (e < 0) return null; const q = Math.acos(min(1, (a + b + c) / (sqrt(3) * d))) * d; return q < 2.4 * u ? 'glow' : d > S1 ? null : e < max(14, 1.1 * u) ? 'accent' : 'body'; }, cube(6, max(s1, s0 + 26) + 0.6 * u, [s0, max(s1, s0 + 26) + 0.6 * u])));
    list.push(...pieces((x, y, z) => hypot(x, y - cy, z) < R ? 'glow' : null, cube(6, R, [0, R])));
    for (const c of claws) {
      for (const t of [0.3, 0.62]) list.push(drum(c.at(t), c.side, c.size(t) * 1.35, c.size(t) * 1.15, r => r > 0.55 ? 'accent' : 'dark'));
      const T = Array.from({ length: 15 }, (_, i) => i / 14); list.push(...girder(T.map(c.at), T.map(t => [max(12, c.size(t) * 0.95), max(12, c.size(t))]), c.side, (l, p, v, w, h) => abs(p) < 9 && v * c.flipd < -h + 16 && wrap(l / 72) < 0.24 ? 'whitelight' : abs(p) < 9 && v * c.flipd > h - 16 ? 'dark' : 'body', 0.35));
      const e = c.at(1); list.push(ball(...e, c.size(1) * 1.9, c.size(1) * 1.9, c.size(1) * 1.9, 'glow'), lathe(c.at(0)[0], c.at(0)[2], [[0, w0 * 16 * 1.8], [16, w0 * 16 * 1.8], [16.1, w0 * 16 * 1.4], [32, w0 * 16 * 1.4]], (x, y) => y > 16 ? 'accent' : 'dark'));
    }
    const y0 = base * 16, R2 = max(3, floor(4.5 * k + 0.5)) * 16 + 8, top = cy - R + 0.6 * u, many = max(1, floor((top - y0 - 72) / 112));
    for (let i = 0; i < many; i++) { const y = floor((y0 + 72 + (i + 0.5) * (top - y0 - 72) / many) / 16) * 16 + 8; if (y < top - 16) list.push(hoop([0, y, 0], [0, 1, 0], 32, 9, 8, 'accent')); }
    list.push(lathe(0, 0, [[y0, 20], [top, 20]], 'glow'), ...circle(8, a => [bar([cos(a + PI / 8) * R2 * 0.78, y0 + 8, sin(a + PI / 8) * R2 * 0.78], [cos(a + PI / 8) * R2 * 0.62, y0 + 56, sin(a + PI / 8) * R2 * 0.62], 8, 'dark')]),
      lathe(0, 0, [[y0, R2], [y0 + 16, R2], [y0 + 16.1, R2 - 14], [y0 + 32, R2 - 14]], (x, y, z, t, q) => y > y0 + 16 ? 'accent' : q > R2 - 17 && wrap(t * 8 + 0.125) < 0.2 ? 'whitelight' : 'dark'));
    return list;
  }
  // ---- the ring that holds the plates, upright along the hall, with a ram to each side; and the toothed ring that spins round it on two pivots
  const tilt = round ? 0 : 0.436, ax = [-sin(tilt), cos(tilt), 0], out1 = [cos(tilt), sin(tilt), 0], Rm = 11.7 * u, Ro = 16.1 * u;
  const upright = hoop(C, [0, 0, 1], Rm, 0.95 * u, 0.85 * u, (t, o, d) => abs(o) < 0.3 * u && d > 0 ? d > 0.6 * u ? null : 'glow' : d < -0.55 * u ? 'copper' : wrap(t * 24) < 0.14 ? 'gold' : wrap(t * 12 + 0.5) < 0.24 ? 'accent' : 'dark');
  const spun = hoop(C, ax, Ro, 0.95 * u, 1.05 * u, (t, o, d) => { const q = wrap(t * 24); if (d > 0.95 * u) return abs(o) < 0.8 * u ? 'dark' : null; if (q < 0.34) return abs(o) > 0.75 * u ? 'dark' : wrap(q * 9) < 0.5 ? 'copper' : 'dark'; if (d < -0.5 * u) return abs(o) < 0.45 * u ? 'glow' : 'dark'; if (d > 0.5 * u && abs(o) < 0.4 * u) return d > 0.75 * u ? null : 'glow'; return abs(o) > 0.7 * u ? 'accent' : 'body'; }, { teeth: 48, deep: 0.55 * u });
  const arcOf = (part, n, r, w) => { const V = cross(part[0], [0, 0, 1]), W = [0, 0, 1], list = []; for (let i = 0; i < n; i++) { const pts = [0, 0.5, 1].map(t => { const a = PI * (i + t) / n; return add(P(V, cos(a) * r), W, sin(a) * r); }); list.push([[0, 1, 2].map(c => min(...pts.map(p => p[c])) - w), [0, 1, 2].map(c => max(...pts.map(p => p[c])) + w)]); } return list; };
  if (plain) return plainStar();
  out.push(...coarse(pieces(spun.at, arcOf([ax], 14, Ro, 2.1 * u))), ...both(out1).flatMap(d => { const e = [d[0], d[0] * out1[0] < 0 ? -out1[1] : out1[1], 0]; return [drum(P(e, 14 * u), e, 1.5 * u, 0.7 * u, (r, t) => r > 0.72 ? wrap(t * 10) < 0.4 ? 'gold' : 'dark' : 'accent'), bar(P(e, 12 * u), P(e, 15.6 * u), 0.8 * u, 'iron')]; }));
  for (const t of [35, 60, 120, 145, -35, -60, -120, -145]) { const e = [cos(t * PI / 180), sin(t * PI / 180), 0]; out.push(...ram(add(P(e, Rm), [0, 0, 1], 0.7 * u), add(P(e, Rm * cos(g / Rm)), [0, 0, 1], g + 0.3 * u), 0.42 * u, 0.5)); }
  out.push({ lo: add(C, [-13 * u, -13 * u, -u]), hi: add(C, [13 * u, 13 * u, u]), at: upright.at });
  out.push(...coarse(pieces(plate, cube(6, s1 + 0.6 * u, [s0, s1 + 0.6 * u]))));
  // ---- the star: cells of hot gas with bright lanes between them, dark spots, and loops of it that rise and fall back
  for (let i = 0; i < 7; i++) { const a = 2 * PI * chance(i, 3, 5), b = (chance(i, 4, 5) - 0.5) * 2.2, n = [cos(a) * cos(b), sin(b), abs(sin(a)) * cos(b)], w = unit(cross(n, [chance(i, 6), 1, chance(i, 7)])), m = P(n, R - 0.2 * u); out.push(torus(m, w, (1.2 + 0.5 * chance(i, 8)) * u, 0.3 * u, t => wrap(t * 9 + i * 0.3) < 0.4 ? 'whitelight' : 'glow')); }
  const n0 = (x, y, z) => { if (hypot(x, y - cy, z) < R - 0.6 * u) return 'glow'; const a = noise(x * 0.62 / u, (y - cy) * 0.62 / u, z * 0.62 / u, 2), b = noise(x * 1.3 / u, (y - cy) * 1.3 / u, z * 1.3 / u, 5); return a > 0.95 ? 'accent' : abs(b) < 0.1 ? 'whitelight' : 'glow'; };
  out.push(...coarse(pieces((x, y, z) => hypot(x, y - cy, z) < R - 0.4 * u ? 'glow' : hypot(x, y - cy, z) < R + 0.4 * u && hypot(x, y - cy, z) < R + 0.25 * u * noise(x * 1.3 / u, (y - cy) * 1.3 / u, z * 1.3 / u, 5) ? n0(x, y, z) : null, cube(6, R + 0.4 * u, [0, R + 0.4 * u]))));

  // ---- the four claws: jointed arms of open lattice, worked by rams, with a copper-wound emitter and three prongs at the tip
  function clawLine() { return [1, -1].map(s => {
    const at = t => { const q = 1 - t; return [s * (q * q * fu + 2 * q * t * bu + t * t * tip), 2 * q * t * cy * 0.82 + t * t * (cy + 12 * u) + 1.6 * u * q * q, q * q * fv + 2 * q * t * bow + t * t * tip]; };
    const side = unit([-s * fv, 0, fu]), size = t => (w0 - 1.35 * k * t) * 16, tan = t => unit(add(at(min(1, t + 0.01)), at(max(0, t - 0.01)), -1)), inn = t => { const n = cross(tan(t), side), q = add(C, at(t), -1); return dot(n, q) < 0 ? n.map(c => -c) : n; };
    // (which side of it is the star's)
    const flipd = dot(cross(tan(0.5), unit(add(side, tan(0.5), -dot(side, tan(0.5))))), inn(0.5)) < 0 ? -1 : 1;
    return { s, at, side, size, tan, inn, flipd };
  }); }
  for (const { s, at, side, size, tan, inn, flipd } of clawLine()) {
    const n = 18, T = Array.from({ length: n + 1 }, (_, i) => i / n), W = 0.85;
    const arm = (l, p, v, w, h) => {
      v *= flipd; const b = 2.6 * w, q = wrap(l / b), r = l / b - floor(l / b), rib = min(q, 1 - q) * b < 0.17 * w;
      if (v < -h + 0.34 * h) { if (abs(p) < 0.2 * w) return wrap(l / 72) < 0.3 ? 'whitelight' : 'dark'; return 'body'; }
      if (v > h - 0.3 * h) return abs(p) < 0.3 * w ? v > h - 0.12 * h ? null : 'glow' : rib ? 'gold' : 'dark';
      const e = w - abs(p), y = v / h; if (abs(y) > 0.62 || rib) return rib && abs(y) < 0.5 && abs(y) > 0.3 && e < 2 ? 'gold' : 'body';
      return abs(y - (floor(l / b) & 1 ? 1 - 2 * r : 2 * r - 1) * 0.6) < 0.17 ? 'body' : e < 0.3 * w ? null : 'dark';
    };
    const end = at(1), aim = unit(add(C, end, -1)), o1 = unit(cross(aim, side)), o2 = cross(aim, o1), z1 = size(1);
    out.push(...circle(3, a => { const d = add(o1.map(q => q * cos(a)), o2, sin(a)); return [limb([[...add(end, d, z1 * 0.8), z1 * 0.5], [...add(add(end, d, z1 * 1.7), aim, 1.4 * u), z1 * 0.4], [...add(add(end, d, z1 * 0.8), aim, 3 * u), z1 * 0.16]], (x, y, z, t) => t > 0.8 ? 'glow' : t < 0.3 ? 'accent' : 'dark')]; }),
      ball(...add(end, aim, 1.3 * u), z1 * 0.75, z1 * 0.75, z1 * 0.75, 'whitelight'), ...[0.86, 0.9, 0.94].map(t => hoop(at(t), tan(t), size(t) * 1.25, size(t) * 0.25, 0.3 * u, 'copper')),
      ...bolt(add(end, aim, 1.4 * u), P(unit(add(end, C, -1)), R - 0.2 * u), s > 0 ? 3 : 8, 2.2 * u, max(3.4, 0.24 * u), 'whitelight', 1));
    for (const t of [0.3, 0.62]) { const w = size(t), c = at(t); out.push(drum(c, side, w * 1.25, w * 1.12, (r, g) => r > 0.8 ? wrap(g * 14) < 0.35 ? 'gold' : 'dark' : r > 0.6 ? 'accent' : r > 0.3 ? 'dark' : 'gold')); }
    for (const [a, b] of [[0.06, 0.24], [0.36, 0.56], [0.67, 0.83]]) { const f = (t, k2) => add(at(t), inn(t), size(t) * k2); out.push(...ram(f(a, 1), f(b, 1), size((a + b) / 2) * 0.3), bar(at(a), f(a, 1), size(a) * 0.35, 'accent'), bar(at(b), f(b, 1), size(b) * 0.35, 'accent')); }
    out.push(...coarse(girder(T.map(at), T.map(t => [size(t) * W, size(t)]), side, arm, 0.3)));
    // its foot: a bolted plate with a striped edge, four gussets and a great pin
    const F = [s * fu, 0, fv], r = w0 * 16, wide = min(r * 1.95, max(r * 1.2, (st.half - st.foot[1] - 1) * 16)) /* (not over the edge of the roof) */, e1 = min(r * 1.12, wide - r * 0.5); out.push(drum(add(F, [0, 1.7 * u, 0]), side, r * 0.95, r * 1.35, (q, g) => q > 0.7 ? wrap(g * 12) < 0.4 ? 'gold' : 'dark' : 'accent'), ...[-1, 1].map(e => { const c = add(F, side, e * e1), H = 2.3 * u; return taper(4, H, [c[0] - r * 0.5, c[0] + r * 0.5, c[2] - r * 0.5, c[2] + r * 0.5], [c[0] - r * 0.4, c[0] + r * 0.4, c[2] - r * 0.4, c[2] + r * 0.4], (x, y, z, q) => y > H - 5 ? 'gold' : 'ink'); }),
      ...circle(12, g => [lathe(F[0] + cos(g) * wide * 0.88, F[2] + sin(g) * wide * 0.88, [[6, 3.4], [11, 3.4]], 'gold', 6)]), lathe(F[0], F[2], [[0, wide], [7, wide]], (x, y, z) => hypot(x - F[0], z - F[2]) > wide * 0.93 ? hazard(x, y, z) : 'dark', 8));
  }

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

// ---------------------------------------------------------------- the accelerator's rings
// One ring, its middle at y = 0, standing on y = foot. g: its measures (ringsOf); to: how far the ends of the beam pipes stand out to each side of it
export const PIPES = [22.5, 67.5];
export function ringParts(g, { foot, to, plain = false }) {
  const A = g.A * 16, B = g.B * 16, th = g.th * 16, w = g.w * 16 + 8, out = [], ch = 11, mean = (A + B + th) / 2, y1 = foot + 40;
  const yoke = 22.5, half = min(3.6, 1.45 * 16 * 180 / PI / mean + 1), nearest = a => (wrap(a / yoke + 0.5) - 0.5) * yoke;
  const at = yokes => (x, y, z) => {
    const inn = hypot(z / A, y / B); if (inn < 0.9) return null; const outer = hypot(z / (A + th), y / (B + th)), q = th * (inn - 1) / max(1e-6, inn - 1 + 1 - outer), o = abs(x); if (q < -15 || q > th + 15) return null;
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
    const f = q / th; if (w - o < 5 && f > 0.26 && f < 0.74) { if (abs(f - 0.5) < 0.07) return w - o < 2 ? null : 'glow'; if (seam < 6) return 'body'; return w - o < 4 ? null : abs(f - 0.5) < 0.12 ? 'dark' : wrap(q / 6) < 0.4 && floor(s / cell) % 3 === 0 ? 'dark' : 'ink'; }
    return seam < 4.2 ? 'dark' : 'body';
  };
  // (its boxes, one for each few degrees over the ground)
  const boxes = [], low = -Math.asin(min(1, max(-1, -foot / (B + th * 0.5)))) * 180 / PI, N = 30, pt = (t, r) => [(B + r) * sin(t), (A + r) * cos(t)];
  const a0 = max(-88, low - 12); for (let i = 0; i < N; i++) { const p = [0, 0.5, 1].flatMap(e => { const t = (a0 + (90 - a0) * (i + e) / N) * PI / 180; return [pt(t, -16), pt(t, th + 16)]; }), Y = p.map(q => q[0]), Z = p.map(q => q[1]); if (max(...Y) < foot) continue; boxes.push([[-w - 14, max(foot, min(...Y) - 1), min(...Z) - 1], [w + 14, max(...Y) + 1, max(...Z) + 1]]); }
  // ---- the beam pipes to the next ring: a glowing core in a glass sleeve between flanges, with a magnet halfway
  const r = th > 80 ? 34 : 24;
  for (const a of PIPES) { const t = a * PI / 180, py = sin(t) * (B + th / 2), pz = cos(t) * (A + th / 2); out.push(drum([to - 4, py, pz], [1, 0, 0], r + 5, 4, (q, h) => q > 0.78 ? wrap(h * 12) < 0.35 ? 'gold' : 'dark' : q > 0.5 ? 'accent' : q > 0.3 ? 'dark' : 'glow'), tube(w + 6, to - 8, py, pz, r - 1, (x, h) => wrap(h * 8) < 0.3 ? 'copper' : 'dark')); }
  // ---- its feet: a saddle with ribs and a striped edge on a bolted plate, and four jacks
  const zc = A * sqrt(max(0.02, 1 - (foot / B) ** 2)) + th / 2, h = min(th / 2 + 14, (g.A + g.th + 2) * 16 - zc), X = w + 15;
  if (plain) { out.push(block(-X, X, foot, foot + 16, zc - h, zc + h, 'dark'), taper(foot + 16, foot + 48, [-X, X, zc - h + 6, zc + h - 6], [-w - 6, w + 6, zc - h * 0.8, zc + h * 0.8], (x, y) => y > foot + 32 ? 'accent' : 'ink'), ...pieces(at(true), boxes)); return out; }
  for (const [sx, sz] of [[1, 1], [1, -1]]) { const t = max(low, 0) * 0 + Math.asin(max(-0.98, min(0.98, (foot + 74) / (B + th / 2)))), pz = cos(t) * (A + (sz > 0 ? th : 0)); out.push(...ram([sx * (X - 6), foot + 10, zc + sz * (h - 8)], [sx * (w + 2), foot + 74, pz], 5, 0.5)); }
  out.push(taper(foot + 8, y1, [-X + 3, X - 3, zc - h + 4, zc + h - 4], [-w - 6, w + 6, zc - h * 0.72, zc + h * 0.72], (x, y, z, e, end) => { if (y > y1 - 5) return 'accent'; const q = end ? z - zc : x; return wrap(q / 18) < 0.3 ? 'ink' : e < 5 ? null : 'dark'; }),
    block(-X, X, foot, foot + 8, zc - h, zc + h, (x, y, z) => max(abs(x) - X, abs(z - zc) - h) > -5 ? hazard(x, y, z) : 'dark'));
  out.push(...pieces(at(true), boxes), ...(plain ? [] : coarse(pieces(at(false), boxes))));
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
export const collectorParts = (y0, y1, up, r, plain = false) => plain ? [lathe(0, 0, [[y0, 17], [up, 17]], 'glow'), ...[1, -1].map(s => bar([s * (r - 8), y1, 0], [s * (r - 8), up, 0], 8, 'dark')),
  { lo: [-r, y0, -r], hi: [r, y1, r], at: (x, y, z) => { const t = (y - y0) / (y1 - y0), q = hypot(x, z), R = r * (0.5 + 0.5 * t); return q > R || q < R - 16 && y > y0 + 16 ? null : y < y0 + 16 ? 'glow' : y > y1 - 16 ? 'accent' : 'body'; } }] : [
  ...circle(4, a => [bar([cos(a) * (r - 4), y1, sin(a) * (r - 4)], [cos(a) * (r - 4), up, sin(a) * (r - 4)], 2, 'iron'), ball(cos(a) * (r - 4), y1, sin(a) * (r - 4), 5, 5, 5, 'gold')]),
  ...[0, PI].flatMap(p => { const m = max(5, ceil((up - y0) / 26)); return bend(Array.from({ length: m + 1 }, (_, i) => { const a = p + i / m * (up - y0) / 60; return [cos(a) * 19, y0 + 6 + (up - y0 - 8) * i / m, sin(a) * 19, 2.6]; }), 'whitelight', 3); }),
  lathe(0, 0, [[y0, 17], [up, 17]], 'glow'), hoop([0, y1 - 3, 0], [0, 1, 0], r - 5, 5, 4, t => wrap(t * 16) < 0.3 ? 'gold' : 'accent'), ...[0.3, 0.5].map(t => hoop([0, y0 + (y1 - y0) * t, 0], [0, 1, 0], r * (0.5 + 0.5 * t) + 1, 3, 4, 'copper')),
  { lo: [-r, y0, -r], hi: [r, y1, r], at: (x, y, z) => { const t = (y - y0) / (y1 - y0), q = hypot(x, z), R = r * (0.5 + 0.5 * t), g = wrap(atan2(z, x) / (2 * PI) * 12); if (q > R || q < R - 9 && y > y0 + 8) return null; if (y < y0 + 8) return q < R - 9 ? 'glow' : 'dark'; return g < 0.22 ? 'body' : q > R - 3 ? null : q < R - 7 ? 'copper' : 'dark'; } }];
