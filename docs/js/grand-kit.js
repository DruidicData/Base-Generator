// What the great monuments are put together from (figures-grand-*.js): parts that are painted one by one into the sculpture's grid, the
// first on top, so a figure can have hundreds: each feather, flame and plate its own. A part is { lo, hi, at(x, y, z) }, as in
// figures-parts.js. A part of 'none' cuts away what comes after it. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, both } from './figures-parts.js';
import { chance } from './figures.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI, sqrt } = Math;
export { ball, limb, block, both, chance };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return v.map(q => q / l); };
export const mix = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);
export const wrap = v => ((v % 1) + 1) % 1;
export const noise = (x, y, z, n = 0) => sin(x * 0.9 + n) * sin(y * 1.1 + 2 * n) * sin(z * 0.8 + 3 * n) + 0.5 * sin(x * 2.1 + y * 1.3 + n) * sin(z * 2.3 - y * 1.7) + 0.3 * sin(x * 4.3 - z * 3.7) * sin(y * 4.1 + n);
export const flip = q => ({ lo: [-q.hi[0], q.lo[1], q.lo[2]], hi: [-q.lo[0], q.hi[1], q.hi[2]], at: (x, y, z) => q.at(-x, y, z) });
export const pair = list => list.flatMap(q => [q, flip(q)]);
const boxOf = (pts, r) => ({ lo: [0, 1, 2].map(i => min(...pts.map(q => q[i])) - r), hi: [0, 1, 2].map(i => max(...pts.map(q => q[i])) + r) });
// a smooth line through points (of any length: x, y, z, thickness), n steps between each two
export const curve = (p, n = 5) => {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = p[max(0, i - 1)], b = p[i], c = p[i + 1], d = p[min(p.length - 1, i + 2)], t = j / n;
    out.push(b.map((q, k) => 0.5 * (2 * q + (c[k] - a[k]) * t + (2 * a[k] - 5 * q + 4 * c[k] - d[k]) * t * t + (3 * q - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  return [...out, p[p.length - 1]];
};
// a smooth limb, in pieces so each is quick to paint. ink: a name, or (x, y, z, how far along it from 0 to 1)
export const bend = (p, ink, n = 5) => { const c = curve(p, n), m = c.length - 1, out = []; for (let i = 0; i < m; i += 2) { const q = c.slice(i, i + 3), k = q.length - 1; out.push(limb(q, typeof ink === 'function' ? (x, y, z, t) => ink(x, y, z, (i + t * k) / m) : ink)); } return out; };
// a flat blade from a to b (a feather, a leaf): its face towards n, w to each side, curling by c at its end. ink(s: along it, u: across it from -1 to 1, l: how long)
export const blade = (a, b, n, w, ink, { thick = 0.5, c = 0, point = 0.6 } = {}) => {
  const len = hypot(...sub(b, a)), d = unit(sub(b, a)), e = unit(cross(n, d)), f = cross(d, e);
  return { ...boxOf([a, b], w + abs(c) + thick), at: (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]], s = dot(p, d) / len; if (s < 0 || s > 1) return null;
    const v = dot(p, e); if (abs(v) > w * 1.001) return null; const W = w * min(1, 0.4 + s * 5) * sqrt(max(0, 1 - max(0, (s - point) / (1 - point)) ** 2)); if (abs(v) > W || abs(dot(p, f) - c * s * s) > thick) return null;
    return typeof ink === 'function' ? ink(s, W ? v / W : 0, len) : ink;
  } };
};
// a feather's colours: its shaft, its barbs in two shades, and its tip
export const plume = (main, dark, tip, shaft = dark, at = 0.76) => (s, u, l) => abs(u) < 0.16 && s < 0.9 ? shaft : s > at + abs(u) * 0.1 ? tip : wrap((s * l + abs(u) * 1.6) / 2.1) < 0.28 ? dark : main;
// a thin three-cornered sheet. ink: a name, or (x, y, z, [how near each corner])
export const tri = (a, b, c, thick, ink) => {
  const u = sub(b, a), v = sub(c, a), n = unit(cross(u, v)), uu = dot(u, u), uv = dot(u, v), vv = dot(v, v), D = uu * vv - uv * uv;
  return { ...boxOf([a, b, c], thick), at: (x, y, z) => { const p = [x - a[0], y - a[1], z - a[2]]; if (abs(dot(p, n)) > thick) return null; const pu = dot(p, u), pv = dot(p, v), s = (vv * pu - uv * pv) / D, t = (uu * pv - uv * pu) / D; return s < 0 || t < 0 || s + t > 1 ? null : typeof ink === 'function' ? ink(x, y, z, [1 - s - t, s, t]) : ink; } };
};
// turned on a lathe: prof is [height, radius] from the bottom up. ink: a name, or (x, y, z, turn from 0 to 1, distance from its axis, its radius there)
export const lathe = (cx, cz, prof, ink, many = 0) => {
  const R = max(...prof.map(q => q[1])), y0 = prof[0][0], y1 = prof[prof.length - 1][0];
  return { lo: [cx - R, y0, cz - R], hi: [cx + R, y1, cz + R], at: (x, y, z) => {
    let i = 1; while (i < prof.length - 1 && y > prof[i][0]) i++;
    const [a, p] = prof[i - 1], [b, q] = prof[i], r = p + (q - p) * (b > a ? max(0, min(1, (y - a) / (b - a))) : 1), X = x - cx, Z = z - cz, h = many ? abs(((atan2(Z, X) / (2 * PI) * many + 0.5) % 1 + 1) % 1 - 0.5) * 2 * PI / many : 0, d = many ? hypot(X, Z) * cos(PI / many - h) / cos(0) : hypot(X, Z);
    return d > r ? null : typeof ink === 'function' ? ink(x, y, z, wrap(atan2(Z, X) / (2 * PI)), hypot(X, Z), r) : ink;
  } };
};
// a ring round c, its axis n, its middle R out, w to each side and h along the axis. ink(turn, along the axis, out from its middle); teeth: how many, deep
export const hoop = (c, n, R, w, h, ink, { teeth = 0, deep = 1 } = {}) => {
  n = unit(n); const u = unit(cross(n, abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(n, u), r = R + w + (teeth ? deep : 0), e = [0, 1, 2].map(i => r * sqrt(max(0, 1 - n[i] * n[i])) + h);
  return { lo: sub(c, e), hi: add(c, e), at: (x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]], o = dot(p, n); if (abs(o) > h) return null; const a = dot(p, u), b = dot(p, v), q = hypot(a, b) - R; if (q < -w || q > w + (teeth ? deep : 0)) return null; const g = wrap(atan2(b, a) / (2 * PI)); if (q > w && abs(wrap(g * teeth) - 0.5) > 0.27) return null; return typeof ink === 'function' ? ink(g, o, q) : ink; } };
};
// a rod with square corners from a to b
export const bar = (a, b, r, ink) => limb([[...a, r], [...b, r]], ink);
// a lattice mast: four legs round (cx, cz) and braces across, from y0 to y1, half as wide as w0 and then w1
export const mast = (cx, cz, y0, y1, w0, w1, step, r, legs, brace) => { const out = [], n = max(1, floor((y1 - y0) / step)), W = t => w0 + (w1 - w0) * t, C = (i, t) => [cx + (i & 1 ^ i >> 1 ? 1 : -1) * W(t), y0 + (y1 - y0) * t, cz + (i >> 1 ? 1 : -1) * W(t)];
  for (let i = 0; i < 4; i++) { out.push(bar(C(i, 0), C(i, 1), r, legs)); for (let j = 0; j < n; j++) { out.push(bar(C(i, j / n), C((i + 1) % 4, (j + 1) / n), r * 0.7, brace), bar(C(i, (j + 1) / n), C((i + 1) % 4, (j + 1) / n), r * 0.75, legs)); } } return out; };
// scales in rows that lap over each other
export const scales = (main, edge, k = 1.5, e = 0.34) => (x, y, z) => { const v = (y * 0.8 + z * 0.55) / k, row = floor(v), u = (abs(x) + (y - z) * 0.35) / (k * 1.25) + (row & 1) * 0.5, a = abs(wrap(u) - 0.5) * 2, b = v - row; return b < a * a * 0.62 + e * 0.35 && b > a * a * 0.62 - e * 0.65 ? edge : main; };
// fire from where it starts (0) to its tip (1)
export const fire = (x, y, z, t) => { const n = t + 0.16 * noise(x * 0.8, y * 0.5, z * 0.8, 1); return n < 0.22 ? 'whitelight' : n < 0.5 ? 'amberlight' : n < 0.78 ? 'orangelight' : 'redlight'; };
// a tongue of flame or water: from the point p, leaning out by `out` along the turn g and twisting by tw, as high as h
export const tongue = (p, g, out, h, r, tw, ink) => bend([0, 0.3, 0.62, 1].map((t, i) => [p[0] + cos(g + tw * t) * out * [0, 0.75, 0.9, 1.25][i], p[1] + h * t, p[2] + sin(g + tw * t) * out * [0, 0.75, 0.9, 1.25][i], r * [1, 0.95, 0.55, 0.08][i]]), ink, 4);
// a heap of rock: r wide at y0, r1 at y1, broken into ledges
export const crag = (cx, cz, y0, y1, r0, r1, seed, ink) => ({ lo: [cx - r0 - 2, y0, cz - r0 - 2], hi: [cx + r0 + 2, y1, cz + r0 + 2], at: (x, y, z) => { const X = x - cx, Z = z - cz, g = atan2(Z, X), k = floor((g + PI) * 11 / (2 * PI) + 0.5 * sin(y * 0.4 + seed)), t = (y - y0) / (y1 - y0), step = floor(t * 5 + chance(k, seed) * 1.4) / 5, r = r0 + (r1 - r0) * min(1, max(0, step)) + 1.8 * chance(k, floor(t * 5 + chance(k, seed) * 1.4), seed) - 0.9 + 0.5 * noise(x, y, z, seed); const q = hypot(X, Z); return q > r ? null : ink(x, y, z, r - q); } });
export const stone = (x, y, z) => { const n = noise(x * 0.6, y * 0.9, z * 0.6, 4); return n > 0.95 ? 'ash' : n < -0.85 ? 'dark' : 'gray'; };
// a bird's wing on the right (x > 0): arm: its points from the shoulder out; rows of feathers [how many, first on the arm, last, way at the first, way at the last, length first, length last, width, colours, how far forward]
export const wing = (arm, rows, n = [0, 0, 1]) => { const c = curve(arm, 6), on = t => { const i = min(c.length - 2, floor(t * (c.length - 1))); return mix(c[i], c[i + 1], t * (c.length - 1) - i); };
  return rows.flatMap(([many, s0, s1, d0, d1, l0, l1, w, ink, fore]) => Array.from({ length: many }, (_, i) => { const t = i / (many - 1), a = add(on(s0 + (s1 - s0) * t).slice(0, 3), [0, 0, fore + (i & 1) * 0.35]), d = unit(mix(d0, d1, t)); return blade(a, add(a, d, l0 + (l1 - l0) * t), n, w, ink, { c: 0.8 }); })); };
export const shift = (q, d) => ({ lo: add(q.lo, d), hi: add(q.hi, d), at: (x, y, z) => q.at(x - d[0], y - d[1], z - d[2]) });
export const circle = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * PI, i)).flat();
// a round ring round c, its axis n. ink(turn, turn round its own thickness)
export const torus = (c, n, R, r, ink) => { const q = hoop(c, n, R, r, r, (g, o, d) => hypot(o, d) > r ? null : typeof ink === 'function' ? ink(g, wrap(atan2(o, d) / (2 * PI))) : ink); return q; };
// a crystal from a to b: n flat sides, its point the last `tip` of it. ink(which side, how far along, whether at an edge)
export const shard = (a, b, r, n, ink, { tip = 0.24, foot = 0.8 } = {}) => {
  const len = hypot(...sub(b, a)), d = unit(sub(b, a)), u = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0.2] : [0, 1, 0])), v = cross(d, u), dirs = Array.from({ length: n }, (_, i) => [cos((i + 0.3) / n * 2 * PI), sin((i + 0.3) / n * 2 * PI)]);
  return { ...boxOf([a, b], r * 1.2), at: (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]], s = dot(p, d) / len; if (s < 0 || s > 1) return null;
    const g = dot(p, u), h = dot(p, v), R = r * (s > 1 - tip ? (1 - s) / tip : foot + (1 - foot) * s / (1 - tip)); let m = -99, m2 = -99, k = 0;
    for (let i = 0; i < n; i++) { const q = g * dirs[i][0] + h * dirs[i][1]; if (q > m) { m2 = m; m = q; k = i; } else if (q > m2) m2 = q; }
    return m > R ? null : ink(k, s, m - m2 < 0.42 || abs(s - 1 + tip) * len < 0.4);
  } };
};
// a crooked bolt of lightning from a to b, with side branches
export const bolt = (a, b, seed, wild, r, ink, side = 2) => {
  const n = 9, len = hypot(...sub(b, a)), pts = [a]; for (let i = 1; i < n; i++) pts.push(mix(a, b, i / n).map((q, k) => q + (chance(seed, i, k) - 0.5) * wild)); pts.push(b);
  const out = pts.slice(1).map((q, i) => limb([[...pts[i], r], [...q, r]], ink));
  for (let i = 0; i < side; i++) { const p = pts[2 + floor(chance(seed, i, 7) * 5)], e = add(p, unit([chance(seed, i, 8) - 0.5 + (b[0] - a[0]) / len, -0.2 - chance(seed, i, 9) * 0.8, chance(seed, i, 10) - 0.5 + (b[2] - a[2]) / len]), len * 0.32); out.push(...bolt(p, e, seed + 31 + i, wild * 0.5, r * 0.75, 'bluelight', 0)); }
  return out;
};
// a mass of leaves
export const leafy = (cx, cy, cz, rx, ry, rz, inks, seed = 0) => ({ lo: [cx - rx - 1, cy - ry - 1, cz - rz - 1], hi: [cx + rx + 1, cy + ry + 1, cz + rz + 1], at: (x, y, z) => { const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, q = hypot(a, b, c), n = noise(x * 0.75, y * 0.75, z * 0.75, seed); if (q > 0.94 + 0.09 * n) return null; const h = b + 0.22 * n; return inks[h > 0.42 ? 0 : h > -0.18 ? 1 : 2]; } });
// a box set at any angle: its middle, two of its ways, half its size along each and across. ink(along the first, the second, across)
export const slab = (c, U, V, [a, b, d], ink) => {
  U = unit(U); const N = unit(cross(U, V)); V = cross(N, U); const e = [0, 1, 2].map(i => abs(U[i]) * a + abs(V[i]) * b + abs(N[i]) * d);
  return { lo: sub(c, e), hi: add(c, e), at: (x, y, z) => { const p = [x - c[0], y - c[1], z - c[2]], i = dot(p, U), j = dot(p, V), k = dot(p, N); return abs(i) > a || abs(j) > b || abs(k) > d ? null : typeof ink === 'function' ? ink(i, j, k) : ink; } };
};
// a toothed wheel round c, its axle n; R to the middle of its teeth. ink('tooth' | 'rim' | 'spoke' | 'hub', turn, out from its middle, along its axle)
export const cog = (c, n, R, teeth, h, ink, { spokes = 6, phase = 0, rim = 0.2, hub = 0.2 } = {}) => {
  n = unit(n); const u = abs(n[2]) > 0.9 ? [1, 0, 0] : unit(cross([0, 0, 1], n)), v = cross(n, u), r = R + 1, e = n.map(q => r * sqrt(max(0, 1 - q * q)) + h);
  return { lo: sub(c, e), hi: add(c, e), at: (x, y, z) => {
    const p = [x - c[0], y - c[1], z - c[2]], o = dot(p, n); if (abs(o) > h) return null; const a = dot(p, u), b = dot(p, v), q = hypot(a, b), g = atan2(b, a) / (2 * PI); if (q > r) return null;
    if (q > R - 0.9) { const t = wrap(g * teeth + phase + 0.5) - 0.5; return abs(t) < 0.3 - (q - R) * 0.07 ? ink('tooth', g, q, o) : null; }
    if (q > R * (1 - rim)) return ink('rim', g, q, o); if (q < R * hub) return ink('hub', g, q, o);
    if (abs(o) > h * 0.7) return null; const s = abs(wrap(g * spokes) - 0.5) / spokes * 2 * PI * q; return s < 0.7 + R * 0.035 ? ink('spoke', g, q, o) : null;
  } };
};
// the middle and the turn of a wheel that meshes with another, off along th (in turns)
export const mesh = ([c, t1, p1], th, t2, k) => { const D = (t1 + t2) * k, f = wrap(th * t1 + p1); return [[c[0] + D * cos(th * 2 * PI), c[1] + D * sin(th * 2 * PI), c[2]], t2, wrap(0.5 - f - (th + 0.5) * t2)]; };
// a petal from a, going out along the turn g and up by the slope t: hollow like a spoon by cup, its end bending by c (in if above 0). ink as for blade
export const petal = (a, g, t, len, w, ink, { cup = 2, c = 0, thick = 0.62 } = {}) => {
  const e = [cos(g), 0, sin(g)], d = [e[0] * cos(t), sin(t), e[2] * cos(t)], n = [-e[0] * sin(t), cos(t), -e[2] * sin(t)], v = cross(n, d), b = add(a, d, len);
  return { ...boxOf([a, b], w + abs(c) + cup + thick), at: (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]], s = dot(p, d) / len; if (s < 0 || s > 1) return null; const q = dot(p, v); if (abs(q) > w * 1.001) return null;
    const W = w * (s < 0.55 ? 0.34 + 0.66 * sin(s / 0.55 * PI / 2) : max(0, 1 - ((s - 0.55) / 0.45) ** 1.8)); if (abs(q) > W || !W) return null; const m = q / W;
    return abs(dot(p, n) - c * s * s - cup * m * m * min(1, s * 2)) > thick ? null : typeof ink === 'function' ? ink(s, m, len) : ink;
  } };
};
// a fish at p that swims along the turn g, nose up by `up`; l: half as long as its body, tall and wide: how much of that. ink(along it from -1 to 1, up, part)
export const fish = (p, g, l, ink, { up = 0, tall = 0.46, wide = 0.26, fin = 0.5 } = {}) => {
  const d = [cos(g) * cos(up), sin(up), sin(g) * cos(up)], s = [-sin(g), 0, cos(g)], u = cross(s, d).map(q => -q), U = u[1] < 0 ? u.map(q => -q) : u;
  return { ...boxOf([p], l * 1.75), at: (x, y, z) => {
    const o = [x - p[0], y - p[1], z - p[2]], a = dot(o, d) / l, b = dot(o, U) / l, c = abs(dot(o, s)) / l, th = 0.5 / l;
    if (hypot(a, b / tall, c / wide) < 1) return ink(a, b / tall, 'body');
    if (a < -0.8 && a > -1.6 && c < th && abs(b) < (-a - 0.66) * 0.8 && abs(b) > (-a - 1.2) * 0.9) return ink(a, b, 'fin');
    if (b > 0 && c < th && a < 0.34 && a > -0.5 && b < tall * 0.8 + fin * (0.34 - a) * 0.7) return ink(a, b, 'fin');
    return a > -0.1 && a < 0.36 && b < 0 && b > -0.3 && c > wide * 0.6 && c < wide + fin * (0.36 - a) && abs(b + 0.12) < th ? ink(a, b, 'fin') : null;
  } };
};
// coral that forks: from p along d, each fork shorter
export const fork = (p, d, len, r, deep, seed, ink, tip = ink) => { const q = add(p, unit(d), len), out = [limb([[...p, r], [...q, r * 0.8]], ink)]; if (!deep) return [...out, ball(...q, r * 1.05, r * 1.05, r * 1.05, tip)]; const n = 2 + (chance(seed, deep) > 0.6 ? 1 : 0); for (let i = 0; i < n; i++) { const g = (i / n + chance(seed, deep, i)) * 2 * PI; out.push(...fork(q, add(unit(d), [cos(g) * 0.75, 0.28, sin(g) * 0.75]), len * 0.76, r * 0.8, deep - 1, seed * 3 + i + 1, ink, tip)); } return out; };
// a part asked at a point that may be out of its box: turned, its box no longer keeps it in
const held = (q, x, y, z) => x < q.lo[0] || x > q.hi[0] || y < q.lo[1] || y > q.hi[1] || z < q.lo[2] || z > q.hi[2] ? null : q.at(x, y, z);
// a part turned by g about the upright line through the middle
export const spin = (q, g) => { const c = cos(g), s = sin(g), X = [], Z = []; for (const x of [q.lo[0], q.hi[0]]) for (const z of [q.lo[2], q.hi[2]]) { X.push(x * c - z * s); Z.push(x * s + z * c); } return { lo: [min(...X), q.lo[1], min(...Z)], hi: [max(...X), q.hi[1], max(...Z)], at: (x, y, z) => held(q, x * c + z * s, y, z * c - x * s) }; };
// links of a chain along a line of points
export const chain = (p, R, r, ink, n = 6) => { const c = curve(p, n), out = []; let left = 0, k = 0; for (let i = 1; i < c.length; i++) { const a = c[i - 1].slice(0, 3), b = c[i].slice(0, 3), d = sub(b, a), l = hypot(...d), u = unit(d); while (left < l) { const s = unit(cross(u, abs(u[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])); out.push(torus(add(a, u, left), k++ & 1 ? s : cross(u, s), R, r, ink)); left += R * 1.45; } left -= l; } return out; };
// a line that hangs from a to b: the place at t of the way along it, `sag` below the straight line at its lowest (a parabola, as a loaded cable makes). One straight up and down hangs straight
const sagOf = (a, b, sag) => hypot(b[0] - a[0], b[2] - a[2]) > 1e-9 ? sag : 0, hangAt = (a, b, s, t) => [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t - 4 * s * t * (1 - t), a[2] * (1 - t) + b[2] * t];
// its points [x, y, z] from a to b, n steps of them; the ends need not be level
export const hangPath = (a, b, sag, n = 8) => { const s = sagOf(a, b, sag); return Array.from({ length: n + 1 }, (_, i) => hangAt(a, b, s, i / n)); };
// a cable that sags between a and b, r thick (ink as for bend); or with links a chain whose links are r wide (ink as for chain). links: how thick their wire is, at most 0.4 of r
export const hang = (a, b, sag, r, ink, { links = 0, n = 8 } = {}) => { const p = hangPath(a, b, sag, n), w = min(+links, r * 0.4); return links > 0 ? chain(p, r - w, w, ink, 3) : bend(p.map(q => [...q, r]), ink, 2); };
// the same line in whole blocks (a, b and sag in blocks): the blocks [x, y, z] it goes through in order from a to b, each touching the one before, none twice. Where the line comes back
// into a block it has left (the bottom of a deep, narrow sag, inside one column) the blocks between are left out
export const hangCells = (a, b, sag) => {
  const s = sagOf(a, b, sag), ts = [0, 1], A = 4 * s, B = b[1] - a[1] - A, v = A ? -B / (2 * A) : 0, ys = [a[1], b[1], ...(v > 0 && v < 1 ? [hangAt(a, b, s, v)[1]] : [])];
  for (const i of [0, 2]) for (let m = floor(min(a[i], b[i])) + 1; m < max(a[i], b[i]); m++) ts.push((m - a[i]) / (b[i] - a[i]));
  for (let m = floor(min(...ys)); m <= max(...ys); m++) { const C = a[1] - m; if (!A) { if (B) ts.push(-C / B); continue; } const D = B * B - 4 * A * C; if (D >= 0) ts.push((-B - sqrt(D)) / (2 * A), (-B + sqrt(D)) / (2 * A)); }
  const cut = ts.filter(t => t >= 0 && t <= 1).sort((p, q) => p - q), out = [], seen = new Map();
  for (let i = 1; i < cut.length; i++) { if (cut[i] - cut[i - 1] < 1e-9 && out.length) continue; const c = hangAt(a, b, s, (cut[i] + cut[i - 1]) / 2).map(floor), k = c.join(), j = seen.get(k); if (j !== undefined) { for (const q of out.splice(j + 1)) seen.delete(q.join()); continue; } seen.set(k, out.length); out.push(c); }
  return out;
};
// a cobra reared up at (0, y, 0), looking to the front, h high
export const cobra = (y, h, main, belly, trim, eye) => [
  ...pair([ball(h * 0.045, y + h * 0.93, h * 0.2, 0.6, 0.6, 0.7, eye)]), limb([[0, y + h * 0.92, h * 0.06, h * 0.085], [0, y + h * 0.9, h * 0.24, h * 0.055]], main), limb([[0, y + h * 0.88, h * 0.26, 0.4], [0, y + h * 0.84, h * 0.38, 0.3]], 'red'),
  { lo: [-h * 0.25, y + h * 0.36, -h * 0.2], hi: [h * 0.25, y + h, h * 0.2], at: (x, b, z) => { const t = (b - y - h * 0.38) / (h * 0.6); if (t < 0 || t > 1) return null; const w = h * (0.05 + 0.18 * sin(PI * t ** 0.8)), a = abs(x), Z = h * (0.02 + 0.03 * t) + x * x / h * 0.8; return a > w || abs(z - Z) > h * 0.035 ? null : a > w - 0.8 ? trim : z > Z ? a < h * 0.07 ? wrap(b / 1.8) < 0.35 ? trim : belly : main : main; } },
  ...bend([[0, y + h * 0.9, h * 0.05, h * 0.075], [0, y + h * 0.6, h * 0.0, h * 0.08], [0, y + h * 0.3, -h * 0.1, h * 0.09], [0, y + h * 0.1, h * 0.08, h * 0.1]], (x, b, z) => z > 0 && abs(x) < h * 0.05 ? belly : main, 4),
  ...bend(Array.from({ length: 9 }, (_, i) => { const t = i / 8, a = PI / 2 - t * 9, r = h * (0.13 + 0.09 * sin(t * PI)); return [cos(a) * r, y + h * (0.12 - 0.05 * t), sin(a) * r, h * (0.09 - 0.05 * t)]; }), (x, b, z, t) => wrap(t * 12) < 0.22 ? trim : main, 3)];
// fire in a bowl on a foot, at (x, z) from y up
export const brazier = (x, z, y, h, foot = 'dark', bowl = 'gold') => [lathe(x, z, [[y, 2], [y + 1, 1.8], [y + 1.4, 0.8], [y + h - 2.4, 0.8], [y + h - 1, 2.5], [y + h, 2.7]], (a, b) => b > y + h - 2.2 || b < y + 1 ? bowl : foot), ...tongue([x, y + h - 0.4, z], 1 + x, 0.5, 7, 2, 1.2, fire), ...tongue([x + 0.6, y + h - 0.4, z - 0.6], 3.5 + x, 0.7, 4.6, 1.2, 1, fire)];
// a part k times as large, then moved by d
export const scaled = (q, k, d = [0, 0, 0]) => ({ lo: add(d, q.lo, k), hi: add(d, q.hi, k), at: (x, y, z) => q.at((x - d[0]) / k, (y - d[1]) / k, (z - d[2]) / k) });
// a fir at (x, z) from y up, h high, under snow (or what `top` says)
export const pine = (x, z, y, h, top = 'pale', leaf = 'moss') => [lathe(x, z, [[y, 0.9], [y + 4, 0.8]], 'brown'), ...[0, 1, 2, 3].map(i => lathe(x, z, [[y + 3 + i * h * 0.21, 4.4 - i * 0.95], [y + 3.8 + i * h * 0.21, 4.2 - i * 0.95], [y + 3 + (i + 1.7) * h * 0.21, 0.3]], (a, b, c, g) => b > y + 3.7 + i * h * 0.21 && wrap(g * 5 + i * 0.3) < 0.55 ? top : leaf))].reverse();
// a part set down with its own middle at o and its ways x, y and z along X, Y and Z (each of length 1)
export const posed = (q, o, X, Y, Z) => { const c = []; for (const x of [q.lo[0], q.hi[0]]) for (const y of [q.lo[1], q.hi[1]]) for (const z of [q.lo[2], q.hi[2]]) c.push(add(add(add(o, X, x), Y, y), Z, z)); return { ...boxOf(c, 0), at: (x, y, z) => { const p = [x - o[0], y - o[1], z - o[2]]; return held(q, dot(p, X), dot(p, Y), dot(p, Z)); } }; };
// a solid drum round c, its axis n: R wide, h to each side. ink(how far out from 0 to 1, turn, along the axis)
export const drum = (c, n, R, h, ink) => hoop(c, n, R / 2, R / 2, h, (g, o, d) => typeof ink === 'function' ? ink(d / R + 0.5, g, o) : ink);
// parts drawn looking along z, set down at o to look along d, k times as large
export const look = (list, o, d, k = 1) => { const Z = unit(d), X = unit(cross([0, 1, 0], Z)), Y = cross(Z, X); return list.map(q => posed(scaled(q, k), o, X, Y, Z)); };

// ---- for machines, vehicles and buildings (surround-art.js)
// warning stripes on the slant, w wide the pair
export const stripes = (w, a = 'yellow', b = 'dark') => (x, y, z) => wrap((x + y + z) / w) < 0.5 ? a : b;
// a round pipe or boiler along x. ink(x, turn round it, how far from its middle from 0 to 1)
export const tube = (x0, x1, cy, cz, r, ink) => ({ lo: [x0, cy - r, cz - r], hi: [x1, cy + r, cz + r], at: (x, y, z) => { const q = hypot(y - cy, z - cz) / r; return x < x0 || x > x1 || q > 1 ? null : typeof ink === 'function' ? ink(x, wrap(atan2(y - cy, z - cz) / (2 * PI)), q) : ink; } });
// parts and their mirror images across the line z = m
export const mirrored = (m, list) => list.flatMap(q => [q, { lo: [q.lo[0], q.lo[1], 2 * m - q.hi[2]], hi: [q.hi[0], q.hi[1], 2 * m - q.lo[2]], at: (x, y, z) => q.at(x, y, 2 * m - z) }]);
// a solid between two rectangles, one over the other: [x0, x1, z0, z1] at y0 and at y1. ink(x, y, z, how far in from its nearest side, whether that is an end)
export const taper = (y0, y1, a, b, ink) => ({ lo: [min(a[0], b[0]), y0, min(a[2], b[2])], hi: [max(a[1], b[1]), y1, max(a[3], b[3])], at: (x, y, z) => {
  const t = (y - y0) / (y1 - y0); if (t < 0 || t > 1) return null; const [p, q, r, s] = a.map((v, i) => v + (b[i] - v) * t), e = min(x - p, q - x, z - r, s - z); return e < 0 ? null : typeof ink === 'function' ? ink(x, y, z, e, min(x - p, q - x) < min(z - r, s - z)) : ink; } });
// a railing from a to b ([x, z]) standing on y, h high, with n gaps between its posts
export const railing = (a, b, y, h, n, ink = 'gold') => [bar([a[0], y + h, a[1]], [b[0], y + h, b[1]], 1, ink), bar([a[0], y + h / 2, a[1]], [b[0], y + h / 2, b[1]], 1, ink), ...Array.from({ length: n + 1 }, (_, i) => { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n; return bar([x, y, z], [x, y + h, z], 1, ink); })];

// a valve's hand wheel round c on the axle n: R wide, its rim r thick
export const valve = (c, n, R, r = 1.5, ink = 'red') => { n = unit(n); const u = unit(cross(n, abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(n, u); return [torus(c, n, R, r, ink), ...[u, v].map(w => bar(add(c, w, -R), add(c, w, R), r * 0.8, ink)), ball(...c, r * 1.4, r * 1.4, r * 1.4, 'gold')]; };
// a lump of rock
export const lump = (x, y, z, r, ink) => ball(x, y, z, r, r * 0.8, r * 0.95, ink);
// loose rock heaped between x0, x1 and z0, z1 on y: about one lump in three is of the ore
export const heap = (x0, x1, z0, z1, y, h, ore, seed, n, size = 4.4) => { const out = []; for (let i = 0; i < n; i++) { const u = chance(i, 1, seed), w = chance(i, 2, seed), a = 1 - max(abs(2 * u - 1), abs(2 * w - 1)) ** 2, r = size * (0.7 + 0.6 * chance(i, 3, seed)); out.push(lump(x0 + (x1 - x0) * u, y + h * a * (0.55 + 0.5 * chance(i, 5, seed)), z0 + (z1 - z0) * w, r, chance(i, 4, seed) < 0.42 ? ore[i % ore.length] : ['gray', 'ash', 'dark', 'ash'][i % 4])); } return [...out, taper(y - 2, y + h * 0.75, [x0, x1, z0, z1], [x0 + (x1 - x0) * 0.35, x1 - (x1 - x0) * 0.35, z0 + (z1 - z0) * 0.35, z1 - (z1 - z0) * 0.35], 'gray')]; };
// a square-sectioned arm through points, its corners cut off by `cut` of its half width: sizes: at each point [half its width along side, half its depth]. side: the way its
// width lies, level or not. ink(how far along in units, across from the middle, depth from the middle, half its width there, half its depth): null cuts into it
export const girder = (pts, sizes, side, ink, cut = 0.25) => { let far = 0; return pts.slice(1).map((b, i) => {
  const a = pts[i], len = hypot(...sub(b, a)), d = unit(sub(b, a)), S = unit(add(side, d, -dot(side, d))), N = cross(d, S), from = far, [w0, h0] = sizes[i], [w1, h1] = sizes[i + 1], lap = max(h0, h1) * 0.3; far += len;
  return { ...boxOf([a, b], hypot(max(w0, w1), max(h0, h1)) + lap), at: (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]], s = dot(p, d); if (s < -lap || s > len + lap) return null;
    const t = max(0, min(1, s / len)), w = w0 + (w1 - w0) * t, h = h0 + (h1 - h0) * t, u = dot(p, S), v = dot(p, N); if (abs(u) > w || abs(v) > h || abs(u) - w + abs(v) - h > -cut * w) return null;
    return typeof ink === 'function' ? ink(from + s, u, v, w, h) : ink; } };
}); };
// a ram from a to b: a barrel to `t` of its length, then its bright rod, with an eye at each end
export const ram = (a, b, r, t = 0.55, barrel = 'dark', rod = 'pale') => { const m = mix(a, b, t); return [ball(...a, r * 1.5, r * 1.5, r * 1.5, 'gold'), ball(...b, r * 1.4, r * 1.4, r * 1.4, 'gold'), bar(mix(a, b, t - 0.05), mix(a, b, t + 0.02), r * 1.3, 'gold'), bar(a, m, r, barrel), bar(m, b, r * 0.55, rod)]; };
// a large part in pieces, so that each is quick to paint: the same part, asked only in these boxes ([lo, hi])
export const pieces = (at, boxes) => boxes.map(([lo, hi]) => ({ lo, hi, at }));
