// Centrepieces: industry, for the factory themes (FACTORY-PLAN.md, section 6). Built of parts, as the great monuments are (grand-kit.js); those drawn large
// are in figures-grand-j.js, which takes some of its parts from here. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { plinth } from './figures.js';
import { figure } from './figures-parts.js';
import { ball, limb, block, wrap, noise, chance, pair, bend, lathe, hoop, bar, tongue, circle, torus, slab, cog, look, posed, fire, drum } from './grand-kit.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI, sqrt } = Math, TAU = 2 * PI;

export const hot = (x, y, z) => { const n = noise(x * 0.7, y * 0.5, z * 0.7, 1); return n > 0.5 ? 'whitelight' : n > -0.35 ? 'amberlight' : 'orangelight'; };
export const brick = (x, y, z) => { const r = floor(y / 1.5), g = atan2(z, x) * hypot(x, z); return wrap(y / 1.5) < 0.2 || wrap((g + (r & 1) * 1.6) / 3.2) < 0.1 ? 'brown' : chance(r, floor((g + (r & 1) * 1.6) / 3.2), 3) > 0.7 ? 'copper' : 'red'; };
export const hazard = (x, y, z) => wrap((x + y + z) / 4) < 0.5 ? 'yellow' : 'dark';
export const riv = (a, b, at, s = 3) => wrap(b / s) < 0.34 && abs(a - at) < 0.5;
export const spark = (n, o, r0, r1, up, seed) => Array.from({ length: n }, (_, i) => { const g = chance(i, 1, seed) * TAU, q = r0 + (r1 - r0) * chance(i, 2, seed), t = q / r1, h = up * (t * 3 * (1 - t) + 0.15) * (0.4 + 0.6 * chance(i, 3, seed)), s = 0.25 + 0.3 * chance(i, 4, seed); return limb([[o[0] + cos(g) * q, o[1] + h, o[2] + sin(g) * q, s], [o[0] + cos(g) * (q + 1.4), o[1] + h + 0.7 - t * 1.4, o[2] + sin(g) * (q + 1.4), s * 0.5]], i % 3 ? 'amberlight' : 'orangelight'); });
export const cloud = (p, r, n, seed, ink = 'pale') => Array.from({ length: n }, (_, i) => { const a = chance(i, 1, seed) * TAU, q = r * 0.75 * sqrt(chance(i, 2, seed)), s = r * (0.35 + 0.3 * chance(i, 3, seed)); return ball(p[0] + cos(a) * q, p[1] + (chance(i, 4, seed) - 0.5) * r * 0.9, p[2] + sin(a) * q, s, s * 0.85, s, ink); });
// a dial facing the way d
export const dial = (o, d, r, k = 1) => look([drum([0, 0, 0], [0, 0, 1], r, 0.9 * k, (q, g) => q > 0.82 ? 'gold' : 'pale'), limb([[0, 0, 1.1 * k, 0.4 * k], [r * 0.45, r * 0.45, 1.1 * k, 0.3 * k]], 'redlight')].reverse(), o, d);

// ---------------------------------------------------------------- pouring ladle
export const tipped = (o, t, R, H, inkBand, fine = true) => {
  const c = cos(t), s = sin(t), lip = H * c - R * s, X = [1, 0, 0], Y = [0, c, s], Z = [0, -s, c], w = R * 0.14;
  const wy = (y, z) => y * c - z * s;
  return [
    posed({ lo: [-R, -H + 2 * w, -R], hi: [R, H + 0.1, R], at: (x, y, z) => hypot(x, z) > (R - w) * (0.86 + 0.14 * (y + H) / (2 * H)) ? null : wy(y, z) < lip ? !fine && wy(y, z) < lip - 2 ? null : wy(y, z) > lip - 1.2 && fine ? hot(x, y, z) : 'amberlight' : 'none' }, o, X, Y, Z),
    posed(lathe(0, 0, [[-H, R * 0.8], [-H + w, R * 0.87], [H, R], [H + 0.01, R * 1.06], [H + w, R * 1.06]].map(q => q), (x, y, z, g, q, r) => q < r - w * 1.4 && y > H - 0.1 ? null : y > w * 2 - H && y < H && q < (R - w) * (0.86 + 0.14 * (y + H) / (2 * H)) + 0.7 && (fine || wy(y, z) > lip - 2) ? !fine || noise(x * 0.6, y * 0.6, z * 0.6, 3) > 0 - y / H * 0.5 ? 'orangelight' : 'redlight' : inkBand(x, y, z, g, q, r)), o, X, Y, Z),
    limb([[o[0], o[1] + lip + 0.5, o[2] + H * s + R * c - w, R * 0.24], [o[0], o[1] + lip + 0.2, o[2] + H * s + R * c + w * 1.3, R * 0.2]], 'iron'),
  ];
};
export const lipOf = (o, t, R, H) => [o[0], o[1] + H * cos(t) - R * sin(t), o[2] + H * sin(t) + R * cos(t)];
export const shell = (H, k = 1) => (x, y, z, g, q, r) => { for (const b of [-0.62, 0, 0.66]) { const d = abs(y - b * H); if (d < 1.1 * k) return d < 0.45 * k && wrap(g * 20) < 0.36 ? 'gold' : 'iron'; } return y > H - 0.2 ? 'iron' : wrap(g * 10) < 0.04 ? 'dark' : 'gray'; };
const ladle = () => {
  const o = [0, 43, -3], t = 0.62, R = 11, H = 10.5, p = lipOf(o, t, R, H);
  return [...bend([[0, p[1] + 1.6, p[2] - 1, 1.9], [0, p[1] - 1.5, p[2] + 2.2, 1.7], [0, 28, p[2] + 4, 1.4], [0, 13, p[2] + 4.6, 1.3]], (x, y, z) => hypot(x, 0) < 0.8 ? 'whitelight' : 'amberlight'),
    ...tipped(o, t, R, H, (x, y, z, g, q, r) => y > H - 1 ? 'iron' : 'gray', false),
    ...[-1, 1].flatMap(s => [cog([s * 13.6, o[1], o[2]], [1, 0, 0], 6.4, 16, 1.1, k => k === 'hub' ? 'iron' : 'gold', { spokes: 6 }), limb([[s * 11, o[1], o[2], 2], [s * 19, o[1], o[2], 2]], 'iron'), ball(s * 19, o[1], o[2], 1.6, 3.4, 3.4, 'gold'),
      bar([s * 17, 9, -14], [s * 17, 43, -3], 1.7, 'ink'), bar([s * 17, 9, 8], [s * 17, 43, -3], 1.7, 'ink'), bar([s * 17, 22, -10], [s * 17, 22, 4], 1.2, 'gold'), block(15 * s - (s < 0 ? 4 : 0), 15 * s + (s > 0 ? 4 : 0), 9, 11, -16, 10, 'dark')]),
    ...bend([[-14, 43, -3, 1.4], [-13, 56, -3, 1.4], [0, 61, -3, 1.6], [13, 56, -3, 1.4], [14, 43, -3, 1.4]], 'iron'),
    // the moulds: a gear and two bars, in sand
    drum([0, 13.3, 18.5], [0, 1, 0], 2.6, 0.7, 'whitelight'), cog([0, 13, 16], [0, 1, 0], 6, 10, 0.9, k => k === 'hub' ? 'dark' : 'amberlight', { spokes: 4 }), ...pair([block(9.5, 13, 12, 13.8, 11, 20, 'orangelight')]),
    block(-15.5, 15.5, 9, 13.2, 9.5, 22, (x, y, z) => min(15.5 - abs(x), z - 9.5, 22 - z) < 1.2 ? 'dark' : 'sand')];
};

// ---------------------------------------------------------------- steam hammer
const legInk = (k = 1) => (x, y, z, q) => abs(z) < 0.8 * k ? 'dark' : wrap(y / (4 * k)) < 0.2 && abs(abs(z) - 2 * k) < 0.6 * k ? 'gold' : 'gray';
const hammer = () => [
  ...pair(bend([[17, 9, 0, 3.6], [16.4, 20, 0, 3.2], [13, 32, 0, 3], [7, 40, 0, 3]], legInk(), 6)), block(-21, 21, 9, 11, -6, 6, (x) => abs(x) > 12 ? 'dark' : null),
  block(-8, 8, 38, 42, -6, 6, (x, y, z) => riv(y, x + z, 40) ? 'gold' : 'dark'),
  lathe(0, 0, [[42, 6.6], [44, 6.6], [44.1, 5.6], [56, 5.6], [56.1, 6.6], [58, 6.6], [60, 4], [62, 1.4], [64, 1.4]], (x, y, z, g) => y > 58 || y < 44 || y > 56 ? wrap(g * 12) < 0.3 && (y < 43 || y > 57 && y < 58) ? 'dark' : 'gold' : wrap(g * 14) < 0.25 ? 'brown' : 'copper'),
  limb([[0, 34, 0, 1.6], [0, 42, 0, 1.6]], 'iron'), block(-4.6, 4.6, 26, 35, -4.6, 4.6, (x, y, z) => y < 28 ? 'dark' : abs(abs(x) - 3.4) < 0.6 || y > 34 ? 'gold' : 'iron'),
  block(-5, 5, 20.6, 24, -2.6, 2.6, (x, y, z) => abs(x) > 4 ? 'orangelight' : hot(x, y, z)), ...spark(16, [0, 22, 0], 6, 11, 6, 2),
  lathe(0, 0, [[9, 9], [12, 9], [12.1, 6], [17, 6], [17.1, 8], [20.6, 8]], (x, y) => y > 19 ? 'iron' : y < 12 ? 'dark' : 'gray', 4),
  ...bend([[5, 50, 0, 1.3], [13, 51, 0, 1.3], [18, 46, -4, 1.3], [19, 28, -7, 1.3], [19, 11, -8, 1.3]], (x, y) => wrap(y / 9) < 0.14 ? 'gold' : 'copper'), torus([12.5, 51, 3], [0, 0, 1], 2.8, 0.6, 'red'), limb([[12.5, 51, 0, 0.7], [12.5, 51, 3.4, 0.7]], 'iron'),
  ...bend([[-5, 47, 3, 1], [-12, 44, 6, 1], [-14, 34, 9, 1]], 'iron'), ball(-14, 33, 9, 1.7, 1.7, 1.7, 'gold'), ...dial([0, 50, 5.8], [0, 0, 1], 3)];

// ---------------------------------------------------------------- blast furnace
const furnace = () => [
  ...tongue([0, 55, 0], 0.4, 2, 9, 2.6, 2, fire), ...tongue([1.6, 54, 1], 2.6, 2, 7, 1.8, 2, fire),
  // the tap: iron out of the hearth, along its channel and into a pool
  ...bend([[0, 15, 8, 1.7], [0, 12, 13, 1.5], [0, 11.3, 18, 1.5]], 'amberlight'), drum([0, 11.2, 18.6], [0, 1, 0], 2.7, 0.9, 'whitelight'), block(-4, 4, 9, 11.6, 10, 22.4, 'sand'), block(-2.6, 2.6, 12, 18, 6, 9, 'dark'),
  torus([0, 23, 0], [0, 1, 0], 14, 1.9, g => wrap(g * 16) < 0.12 ? 'gold' : 'iron'), ...circle(8, g => { const a = g + PI / 8, c = cos(a), s = sin(a); return [limb([[c * 14, 22, s * 14, 1.1], [c * 12, 19, s * 12, 1], [c * 8, 17, s * 8, 0.9]], 'copper'), ball(c * 11.8, 18.8, s * 11.8, 1.1, 1.1, 1.1, 'orangelight')]; }),
  lathe(0, 0, [[9, 9], [18, 9], [26, 11.6], [30, 11.6], [48, 7], [50, 7], [50.1, 9], [52, 9], [52.1, 5.6], [56, 6.4]], (x, y, z, g, q) => { if (y > 50) return y < 52 ? 'gold' : q < 4.8 ? 'orangelight' : 'dark'; for (const b of [18, 26.5, 33.5, 40.5, 47.5]) if (abs(y - b) < 0.9) return 'dark'; return y < 18 ? 'dark' : wrap((y - 27.4) / 3.5) < 0.24 ? 'brown' : 'red'; }),
  ...circle(4, g => { const c = cos(g + PI / 4), s = sin(g + PI / 4); return [limb([[c * 15.6, 9, s * 15.6, 1.4], [c * 12.6, 30, s * 12.6, 1.4]], 'ink')]; }),
  // the skip on its bridge, and the gas main down to the dust catcher
  ...[-1, 1].map(s => bar([-23, 10, s * 2.6], [-7, 53, s * 2.6], 0.9, 'iron')), ...Array.from({ length: 9 }, (_, i) => bar([-23 + 16 * i / 8, 10 + 43 * i / 8, -3], [-23 + 16 * i / 8, 10 + 43 * i / 8, 3], 0.7, 'gold')), slab([-16.4, 32, 0], [16, 43, 0], [-43, 16, 0], [3.4, 2, 2.4], (a, b) => b > 1.1 && abs(a) < 2.8 ? 'dark' : 'red'),
  ...bend([[5, 50, 0, 1.9], [11, 57, 0, 1.9], [17.6, 54, 0, 1.9], [18, 36, 0, 1.9]], (x, y) => wrap(y / 8) < 0.15 ? 'gold' : 'copper'), lathe(18, 0, [[9, 1.6], [16, 1.6], [21, 4.4], [32, 4.4], [37, 2]], (x, y) => abs(y - 21) < 0.8 || abs(y - 32) < 0.8 ? 'gold' : 'gray')];

// ---------------------------------------------------------------- turbine: drawn along z, its intake towards you
export const rotor = (z, h, r0, r1, n, lean, w, ink) => ({ lo: [-r1, -r1, z - h], hi: [r1, r1, z + h], at: (x, y, c) => { const q = hypot(x, y); if (q < r0 || q > r1 || abs(c - z) > h) return null; const g = atan2(y, x) / TAU, t = wrap(g * n + (c - z) / h * lean * (0.5 + q / r1) + 0.12 * q / r1); return t < w * (1 + 0.5 * (1 - q / r1)) ? typeof ink === 'function' ? ink(q / r1, t / w) : ink : null; } });
const cased = (z0, z1, r0, r1, ink, cut) => ({ lo: [-r1 - 1, -r1 - 1, z0], hi: [r1 + 1, r1 + 1, z1], at: (x, y, z) => { const q = hypot(x, y), R = r0 + (r1 - r0) * (z - z0) / (z1 - z0), g = wrap(atan2(y, x) / TAU); return q < R - 1.1 || q > R || cut(g) ? null : ink(g, z, q); } });
const turbine = () => {
  const cut = g => g > 0.86 || g < 0.3;                       // (its top right is open)
  const list = [
    ball(0, 0, 13, 4.4, 4.4, 6, (x, y, z) => z > 16.5 ? 'accent' : 'pale'), rotor(12, 2, 4, 14.8, 10, 0, 0.4, (q, t) => 'iron'),
    hoop([0, 0, 12], [0, 0, 1], 16, 1.1, 4.4, (g, o) => o > 3.2 ? 'pale' : o < -3.4 ? 'accent' : wrap(g * 24) < 0.2 ? 'dark' : 'pale'),
    ...[5, 1, -3].map((z, i) => rotor(z, 1.1, 3, 10.6 - i * 1.3, 12, 0, 0.5, 'iron')), ...[7, 3, -1].map((z, i) => hoop([0, 0, z], [0, 0, 1], 10.4 - i * 1.3, 0.6, 0.5, 'gray')),
    torus([0, 0, -9], [0, 0, 1], 6.2, 2, 'orangelight'), ...circle(6, g => [ball(cos(g) * 6.2, sin(g) * 6.2, -9, 2.4, 2.4, 3, 'whitelight')]),
    ...[-14, -17.4].map((z, i) => rotor(z, 1.1, 3, 8 + i * 1.6, 12, 0, 0.5, 'copper')), limb([[0, 0, 10, 3], [0, 0, -14, 3], [0, 0, -23, 0.8]], (x, y, z) => wrap(z / 3) < 0.2 ? 'dark' : 'gray'),
    cased(-20, 8, 11, 13.4, (g, z) => wrap(z / 7) < 0.16 ? 'accent' : 'ash', cut), cased(-22.4, -20, 9.6, 11, () => 'dark', () => false),
  ];
  return [...look(list, [-1, 37, 0], [-1, 0, 0], 1.08), ...[[-11, 0], [11, 0]].flatMap(([x, z]) => [bar([x, 10, z - 11], [x, 25, z], 1.9, 'ink'), bar([x, 10, z + 11], [x, 25, z], 1.9, 'ink'), block(x - 2.6, x + 2.6, 22, 26, z - 3, z + 3, 'accent')]), block(-15, 15, 9, 11, -15, 15, (x, y, z) => max(abs(x), abs(z)) > 13.4 ? hazard(x, 0, z) : 'gray')];
};

// ---------------------------------------------------------------- forging press
const press = () => [
  drum([0, 21.4, 0], [0, 1, 0], 8, 2.6, (q, g, o) => q > 0.86 ? 'orangelight' : 'amberlight'), hoop([0, 21.4, 0], [0, 1, 0], 8.4, 0.5, 0.6, 'whitelight'), ...spark(14, [0, 20, 0], 9, 14, 5, 6),
  ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [limb([[a * 13, 9, b * 10, 2.3], [a * 13, 60, b * 10, 2.3]], (x, y) => y > 25 && y < 47 ? 'pale' : 'ash'), ...[14.6, 46, 59].map(y => lathe(a * 13, b * 10, [[y, 3.6], [y + 2.6, 3.6]], 'accent', 6))])),
  block(-17, 17, 9, 15, -14, 14, (x, y, z) => y > 12 && y < 14 && (abs(x) > 16 || abs(z) > 13) ? hazard(x, y, z) : 'gray'), lathe(0, 0, [[15, 9.6], [18.8, 9.6]], (x, y) => y > 18 ? 'dark' : 'ash'),
  lathe(0, 0, [[24, 9.6], [28, 9.6]], (x, y) => y < 25 ? 'dark' : 'ash'), block(-16.6, 16.6, 28, 34, -13.6, 13.6, (x, y, z) => { if (hypot(abs(x) - 13, abs(z) - 10) < 2.4) return null; return y > 32.6 || y < 29.4 ? 'dark' : abs(x) > 15.6 || abs(z) > 12.6 ? abs(y - 31) < 0.6 ? 'line' : 'accent' : 'accent'; }),
  limb([[0, 33, 0, 4.4], [0, 47, 0, 4.4]], 'iron'), ...pair([limb([[8.6, 33, 0, 1.6], [8.6, 48, 0, 1.6]], 'pale')]), lathe(0, 0, [[43, 7], [48, 7]], (x, y, z, g) => wrap(g * 12) < 0.4 ? 'dark' : 'ash'),
  block(-17, 17, 48, 58, -14, 14, (x, y, z) => { const e = max(abs(x) - 16, abs(z) - 13); return y > 57 || y < 49 ? 'dark' : e > 0 && abs(y - 53) < 1.6 && abs(z > 13 ? x : z) < 9 ? 'line' : e > 0 && abs(y - 53) < 2.6 && abs(z > 13 ? x : z) < 10 ? 'dark' : 'ash'; }),
  lathe(0, 0, [[58, 6], [62, 6], [63.4, 4]], 'accent'), ...pair(bend([[5, 62, 0, 1.1], [11, 62.6, 2, 1.1], [18.6, 56, 4, 1.1], [18.8, 36, 4, 1.1], [16, 31, 4, 1.1]], (x, y) => wrap(y / 2) < 0.3 ? 'gray' : 'dark'))];

// ---------------------------------------------------------------- distillation column
export const CUTS = ['redlight', 'orangelight', 'amberlight', 'greenlight', 'glow', 'bluelight', 'whitelight'];
// a column at (cx, cz) with its front open: a tray under each of its cuts, bubble caps on them, vapour between
export const still = (cx, cz, y0, y1, R, n, off = 0, half = 0.8) => { const H = (y1 - y0) / n; return { lo: [cx - R, y0, cz - R], hi: [cx + R, y1, cz + R], at: (x, y, z) => {
  const X = x - cx, Z = z - cz, q = hypot(X, Z), g = atan2(X, Z); if (q > R) return null; const i = min(n - 1, floor((y - y0) / H)), t = (y - y0) / H - i, k = CUTS[min(6, i + off)], T = t * H;
  if (abs(g) < half) { if (abs(abs(g) - half) * q < 0.7 && q > R - 1.6) return 'accent'; if (q > R - 0.7) return T < 0.9 ? 'dark' : null; if (T < 0.9) return 'iron'; if (T < H * 0.44) return k; const a = wrap(X / 2.4) - 0.5, b = wrap(Z / 2.4) - 0.5; if (T < H * 0.6 && hypot(a, b) < 0.3) return 'pale'; if (chance(floor(X * 1.4), floor(y * 1.4), floor(Z * 1.4)) > 0.965) return k; return q > R * 0.62 && Z > 0 ? 'none' : q > R - 1.4 && Z < 0 ? 'pale' : 'none'; }
  return T < 0.9 ? 'accent' : wrap(g / TAU * 18) < 0.05 ? 'gray' : 'pale'; } }; };
export const platform = (cx, cz, y, R, gap = 1.1) => { const on = g => abs(g) > gap; return [hoop([cx, y, cz], [0, 1, 0], R + 1.8, 1.8, 0.45, 'ink'), hoop([cx, y + 3, cz], [0, 1, 0], R + 3.3, 0.35, 0.35, 'accent'), hoop([cx, y + 1.6, cz], [0, 1, 0], R + 3.3, 0.35, 1.5, g => wrap(g * 14) < 0.13 ? 'accent' : null)].map(q => ({ ...q, at: (x, a, z) => on(atan2(x - cx, z - cz)) ? q.at(x, a, z) : null })); };
const column = () => [
  still(0, 0, 13, 55, 8, 6, 0, 0.85), lathe(0, 0, [[9, 10], [13, 8]], 'gray'), lathe(0, 0, [[55, 8.6], [56.6, 8.6], [59, 6.4], [61, 3], [64, 2.2]], (x, y) => y < 56.6 ? 'accent' : 'pale'),
  // a pipe out at each cut, down to the row of jars at the front
  ...[0, 1, 2, 3, 4, 5].flatMap(i => { const s = i % 2 ? 1 : -1, y = 17 + 7 * i, x = s * (12 + (i >> 1) * 3.4), z = 1 + (i >> 1) * 1.6; return [limb([[s * 7, y, z * 0.4, 1], [x, y, z, 1], [x, 18, z + 4, 1]], 'iron'), lathe(x, z + 4, [[9.6, 1.6], [17, 1.6], [18, 1]], (a, b) => b < 10.6 || b > 16.6 ? 'dark' : CUTS[i])]; }),
  ...platform(0, 0, 34, 8), ...platform(0, 0, 48, 8), ...bend([[0, 63, 0, 1.6], [0, 63, -6, 1.6], [0, 56, -13, 1.6], [0, 20, -14, 1.6]], (x, y) => wrap(y / 9) < 0.14 ? 'accent' : 'pale'), limb([[-7, 14, -13, 4], [7, 14, -13, 4]], (x) => wrap(x / 5) < 0.2 ? 'accent' : 'ash')];

// each on the usual plinth. A part of 'none' cuts away what comes after it
const made = parts => { let f = null; return (x, y, z) => { if (y < 9) return plinth(x, y, z); if (y >= 64 || abs(x) >= 24 || abs(z) >= 24) return null; f ||= figure(plinth, parts()); const q = f(x, y, z); return q === 'none' ? null : q; }; };
export const WORKS = { ladle: made(ladle), hammer: made(hammer), furnace: made(furnace), turbine: made(turbine), press: made(press), still: made(column) };
