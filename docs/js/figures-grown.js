// Centrepieces: more of nature and water, modelled from rounded parts (figures-parts.js). Plain JavaScript, no browser APIs.
// Glass stays flat: a curved pane shows a step at every sixteenth.
import { plinth, chance } from './figures.js';
import { ball, limb, block, both, figure } from './figures-parts.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI } = Math;
const round = (x, y, z) => plinth(x, y, z);
const at = (fn, r = 24, y0 = 9, y1 = 64) => block(-r, r, y0, y1, -r, r, fn);
// a fish s long from its middle to its nose, swimming towards `way`; paint(along, up) gives its colours
const fish = (cx, cy, cz, way, s, paint) => {
  const c = cos(way), n = sin(way), r = s * 1.7;
  return block(cx - r, cx + r, cy - r, cy + r, cz - r, cz + r, (x, y, z) => {
    const u = ((x - cx) * c + (z - cz) * n) / s, w = ((z - cz) * c - (x - cx) * n) / s, v = (y - cy) / s;
    if ((u / 1) ** 2 + (v / 0.62) ** 2 + (w / 0.36) ** 2 < 1) return u > 0.45 && u < 0.75 && v > 0.05 && v < 0.35 && abs(w) > 0.12 ? 'dark' : paint(u, v);
    if (u < -0.75 && u > -1.55 && abs(w) < 0.2 && abs(v) < (-0.6 - u) * 0.75) return paint(u, v);                             // tail
    return abs(w) < 0.2 && u > -0.6 && u < 0.35 && v > 0.4 && v < 0.95 - abs(u + 0.1) * 0.7 ? paint(u, v) : null;                 // back fin
  });
};
const CLOWN = u => abs(u - 0.3) < 0.14 || abs(u + 0.35) < 0.14 ? 'pale' : 'orange', TANG = (u, v) => u < -0.75 ? 'yellow' : v > 0.3 ? 'dark' : 'blue', GOLD = u => u < -0.8 ? 'orange' : 'yellow', RED = (u, v) => v < -0.25 ? 'pale' : 'red';
// a coral that forks three times
const coral = (x, y, z, h, w, ink, tip = ink) => [[-1, 0.2], [1, -0.4], [0.2, 1], [-0.4, -1]].flatMap(([a, b], i) => { const m = [x + a * h * 0.2, y + h * (0.42 + i * 0.05), z + b * h * 0.2, w]; return [limb([[x, y, z, w * 1.3], m], ink), limb([m, [x + a * h * 0.42, y + h * (0.85 + i * 0.05), z + b * h * 0.3, w * 0.8]], (p, q, r, t) => t > 0.75 ? tip : ink), limb([m, [x + a * h * 0.2 - b * h * 0.16, y + h * 0.8, z + b * h * 0.42 + a * h * 0.1, w * 0.8]], (p, q, r, t) => t > 0.75 ? tip : ink)]; });
const weed = (x, z, y0, h, ink, k = 0) => at((X, y, Z) => { const t = (y - y0) / h, a = x + sin(y * 0.3 + k) * 1.6, b = z + cos(y * 0.24 + k) * 1; return t > 0 && t < 1 && abs(X - a) < 1.9 * (1 - t * 0.6) * (0.7 + 0.3 * abs(sin(y * 0.8))) && abs(Z - b) < 0.8 ? ink : null; }, 20, y0, y0 + h);
const bubbles = list => list.map(([x, y, z, r]) => ball(x, y, z, r, r, r, 'pale'));

// ---------------------------------------------------------------- the great lotus: rings of petals [how many, turned by, long, wide, rise, curl, height of its foot]
const PETALS = [[6, 0.3, 8, 3.4, 1.5, 0.02, 42], [8, 0, 13, 4.4, 0.85, 0.018, 40.5], [8, 0.39, 18, 5, 0.36, 0.016, 39.5], [8, 0, 21, 5.2, -0.02, 0.012, 38.6]];
const petals = (x, y, z) => {
  const q = hypot(x, z), g = atan2(z, x);
  for (let i = 0; i < 4; i++) {
    const [n, by, l, w, up, curl, h] = PETALS[i]; if (q > l || q < 1) continue;
    const k = 2 * PI / n, d = ((g - by) / k % 1 + 1.5) % 1 - 0.5, s = abs(d * k * q), wide = w * sin(PI * min(1, (q / l) ** 0.8 * 0.94 + 0.05)) ** 0.7;
    if (s < wide && abs(y - h - q * up - q * q * curl - s * s * 0.09) < 0.95) return q > l * 0.86 ? 'pale' : i % 2 ? 'accent' : 'bar';
  }
  return null;
};
const pad = (cx, y, cz, r, cut) => at((x, Y, z) => { const q = hypot(x - cx, z - cz), a = atan2(z - cz, x - cx); return q < r && abs(((a - cut) / PI + 3) % 2 - 1) > 0.12 ? q > r - 0.9 ? 'lime' : 'moss' : null; }, 24, y, y + 1);

// ---------------------------------------------------------------- mushrooms: [x, z, height, cap's radius, cap, spots]
const CAPS = [[-5, -5, 44, 15, 'red', 'whitelight', 1.6], [11, 5, 28, 9.4, 'accent', 'glow', -1.4], [-10, 10.5, 19, 6.6, 'orange', 'amberlight', -1]];
const mushroom = ([cx, cz, h, r, cap, dot, lean]) => at((x, y, z) => {
  const t = (y - 9) / (h - 9), a = x - cx - lean * (1 - t) * (1 - t) * 2, b = z - cz, q = hypot(x - cx, z - cz);
  const top = h + r * 0.62 * Math.sqrt(max(0, 1 - (q / r) ** 2)), low = h - 2.4 * (q / r) ** 2;
  if (q < r && y > low && y < top) {
    if (y < low + 1.3) return q < r - 1.2 ? floor((atan2(b, x - cx) / PI + 1) * r * 0.9) % 2 ? 'whitelight' : 'pale' : cap;      // gills, lit
    if (y > top - 1.6 || q > r - 1.6) for (let i = 0; i < 11; i++) { const g = i * 2.4, e = r * Math.sqrt((i + 0.35) / 11.5), s = r * (0.13 + 0.07 * chance(i, r)); if (hypot(x - cx - cos(g) * e, z - cz - sin(g) * e) < s) return dot; }
    return cap;
  }
  if (y > h - 1) return null;
  const w = r * 0.17 + 0.9 + (t < 0.2 ? (0.2 - t) * r * 0.5 : 0);
  if (t > 0.62 && t < 0.7 && hypot(a, b) < w + 1.8 - (t - 0.62) * 14) return 'sand';                                              // its ring
  return hypot(a, b) < w ? 'pale' : null;
}, 24);

export const GROWN = {
  // a tank of the sea floor: corals, weed and fish under a lit lid
  reef: (() => {
    const life = [
      fish(-6, 32, 9, 0.3, 4, CLOWN), fish(3, 36.4, 10.6, 0.1, 2.8, CLOWN), fish(8, 28, 6, 3.5, 4.4, TANG), fish(-9, 38, -4, 0.5, 3.4, GOLD), fish(-2, 40, -8, 0.4, 3, GOLD), fish(10, 38.6, -7, 3.3, 3.2, RED),
      ball(4, 37.4, 1, 3.4, 2.6, 3.4, 'bluelight'), ...[[-1.6, 0.6], [1.4, 1.4], [0.4, -1.8]].map(([a, b]) => limb([[4 + a, 36, 1 + b, 0.7], [4 + a * 1.7, 31, 1 + b * 1.5, 0.6], [4 + a, 28, 1 + b * 1.6, 0.5]], 'pale')),
      ...coral(-8, 12, 2, 16, 1.3, 'red', 'orange'), ...coral(9, 12, 10, 10, 1, 'purple', 'pale'), ...coral(4, 12, -10, 17, 1.4, 'orange', 'yellow'),
      ball(-10, 14, 11.6, 4, 3.6, 4, (x, y, z) => sin(x * 2.1 + sin(z * 1.6) * 1.5) > 0.3 ? 'green' : 'lime'),
      ...[[13, 0, 9], [11, -2, 6.4], [14, -4, 7.4]].map(([x, z, h]) => at((X, y, Z) => { const q = hypot(X - x, Z - z); return q < 1.8 && y < 12 + h ? q < 0.9 && y > 10 + h ? 'dark' : 'yellow' : null; }, 18, 10, 26)),
      ball(1, 15, 6, 3.4, 2, 3.4, (x, y, z) => y > 15.6 && floor(atan2(z - 6, x - 1) * 3 + 20) % 2 ? 'greenlight' : 'sky'),
      weed(-13, -11, 11, 27, 'moss'), weed(-9.4, -13, 11, 21, 'green', 2), weed(13, -13, 11, 29, 'moss', 4), weed(15, 6, 11, 13, 'moss', 1),
      ball(-3, 12, -4, 6, 6, 5, 'gray'), ball(8, 11, 2, 4, 4, 4, 'gray'), ...bubbles([[-15, 26, 4, 0.9], [-14.6, 31, 4.6, 0.8], [-15, 36, 4, 1], [0, 26, 13, 0.8], [0.6, 30, 13, 0.7]]),
      at((x, y, z) => y < 12.4 + sin(x * 0.4 + 1) * 0.9 + sin(z * 0.5) * 0.8 ? 'sand' : null, 18, 10, 15),
    ];
    const inside = figure(() => null, life);
    return (x, y, z) => {
      const a = abs(x), b = abs(z), m = max(a, b);
      if (y < 10) return y < 3 ? m < 20 ? 'body' : null : y > 5 && y < 6 && m > 18 ? m < 19 ? 'line' : null : m < 19 ? 'ink' : null;
      if (m >= 19 || y >= 49) return null;
      if (y > 45) return y < 46 && m < 15 ? 'whitelight' : 'ink';
      if (a > 17.5 && b > 17.5) return 'ink';
      if (m > 17.9) return 'glass';
      return y > 43 && y < 44 ? 'water' : inside(x, y, z);
    };
  })(),
  // a tall square tank from floor to lamp, fish going round a pillar of bubbles
  column: (() => {
    const kinds = [CLOWN, GOLD, TANG, RED];
    const life = [
      ...Array.from({ length: 9 }, (_, i) => { const a = i * 1.45 + 0.5, r = 7.6; return fish(cos(a) * r, 22 + i * 3.7, sin(a) * r, a + PI / 2, 2.4 + (i % 3) * 0.4, kinds[i % 4]); }),
      ...Array.from({ length: 11 }, (_, i) => { const r = 0.9 + (i % 3) * 0.35; return ball(sin(i * 2.2) * 1.5, 19 + i * 3.4, cos(i * 2.7) * 1.5, r, r, r, i % 3 ? 'pale' : 'bluelight'); }),
      weed(-8, -8, 13, 34, 'moss'), weed(9, -7, 13, 26, 'green', 2), weed(8, 9, 13, 20, 'moss', 4), weed(-9, 7, 13, 14, 'green', 1),
      ...coral(-6, 14, 5, 8, 0.9, 'red', 'orange'), ball(6, 14, 3, 3.6, 3.4, 3, 'gray'), ball(0, 14.6, 0, 3, 2.4, 3, 'gray'),
      at((x, y, z) => y < 14.4 + sin(x * 0.6) * 0.8 + sin(z * 0.5 + 1) * 0.7 ? 'sand' : null, 12, 12, 17),
    ];
    const inside = figure(() => null, life);
    return (x, y, z, turn) => {
      if (y < 9) return plinth(x, y, z, 19.5);
      const a = abs(x), b = abs(z), m = max(a, b);
      if (y < 13) return m < (y < 11 ? 14.5 : 13) ? y > 11 && y < 12 && m > 12 ? 'line' : 'ink' : null;
      if (y > 57) return m < (y < 59 ? 13 : 14.5) && y < 62 ? y > 58 && y < 59 && m > 12 ? 'line' : 'ink' : null;
      if (m >= 13) return null;
      if (a > 11.5 && b > 11.5) return 'ink';
      if (m > 11.9) return 'glass';
      if (y > 56) return 'whitelight';
      return y > 54 && y < 55 ? 'water' : inside(x, y, z, turn);
    };
  })(),
  // a round pool: one tall jet, and eight small ones that arch in to it
  jet(x, y, z) {
    const q = hypot(x, z), o = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071), g = atan2(z, x), n = (g / PI + 1) * 4, off = abs(n - floor(n) - 0.5) * PI / 4 * q;
    if (y < 14) {
      if (o >= 23.5) return null;
      if (o > 20.4) return y > 12.5 ? o < 23 ? 'ink' : null : y > 7 && y < 8 && o > 21 ? o < 22.5 ? 'line' : null : o < 22.5 || y < 3 ? 'body' : null;
      if (y < 3) return 'body';
      if (off < 1.6 && abs(q - 17.4) < 1.6 && y < 11.6) return y > 10 ? 'iron' : 'ink';
      if (y < 9) return y > 8 && (abs(q - 11) < 1.2 && abs(n - floor(n) - 0.5) > 0.38 || q < 6 && q > 4) ? 'bluelight' : (floor(q / 3) + floor(n * 2)) % 2 ? 'sky' : 'blue';
      return y < 10 + 0.8 * sin(q * 1.1) ? 'water' : q < 4 && y < 12 ? 'ink' : null;
    }
    // the arches: out of a nozzle, up and over
    const t = (17.4 - q) / 13.4;
    if (off < 0.9 && t > 0 && t < 1 && abs(y - 11.6 - 62 * t * (1 - t) * (1 - 0.18 * t)) < 1 + 1.2 * abs(1 - 2 * t)) return t > 0.72 ? 'pale' : 'water';
    // the jet: thin, breaking up at its top, and falling back in a crown
    if (y < 57 && q < 2.4 - (y - 14) * 0.022) return q < 1 ? y < 40 ? 'bluelight' : 'whitelight' : 'water';
    if (y > 45 && y < 60) { const r = 1.4 + (60 - y) * 0.52, m = floor((g / PI + 1) * 6.5 + (y > 53 ? 0.5 : 0)); return abs(q - r) < 1 && (g / PI + 1) * 6.5 % 1 < 0.62 - (57 - y) * 0.025 && chance(m, 3) > (56 - y) * 0.09 ? y > 55 ? 'pale' : 'water' : y > 56 && q < 2.2 ? 'pale' : null; }
    return null;
  },
  // an old pine in a glazed dish on a low table
  bonsai: (() => {
    const cloud = (x, y, z, r, k = 0) => at((X, Y, Z) => { const a = atan2(Z - z, X - x), q = hypot(X - x, Z - z) / (r * (0.9 + 0.1 * sin(a * 3 + k))), t = (Y - y) / (r * 0.52); return q < 1 && t > -0.22 && t < Math.sqrt(1 - q * q) ? t > 0.5 - q * 0.2 ? 'lime' : t < -0.02 ? 'green' : 'moss' : null; }, 24, y - r * 0.4, y + r * 0.6);
    return figure(round, [
      cloud(1, 53, 0, 9.4), cloud(-12, 44, 3, 8.4, 2), cloud(13, 39, -2, 8.6, 4), cloud(-3, 40, -12, 7, 1), cloud(6, 45.6, 8, 6, 3), cloud(-15, 31, 5, 5.4, 5),
      limb([[-1, 19, 0, 4.4], [4, 25, 2, 3.4], [2, 32, 0, 3], [-4, 38, -1, 2.6], [-1, 46, -1, 2], [1, 53, 0, 1.3]], (x, y, z) => sin(y * 0.5 + x * 0.3) > 0.7 ? 'brown' : 'wood'),
      ...[[-6, 0], [4, 5], [3, -5], [-2, 6]].map(([a, b]) => limb([[-0.6, 21, 0, 2.6], [a, 18.6, b, 1.2]], 'wood')),
      limb([[-4, 38, -1, 1.7], [-12, 43.6, 3, 1]], 'wood'), limb([[2.4, 32, 0, 1.8], [8, 35, -1.4, 1.4], [13, 39, -2, 0.9]], 'wood'), limb([[-3, 39, -2, 1.4], [-3, 40, -12, 0.9]], 'wood'), limb([[-2, 42, 0, 1.3], [6, 45, 8, 0.8]], 'wood'), limb([[2.6, 26, 1, 1.5], [-7, 28, 3, 1.2], [-15, 31, 5, 0.8]], 'wood'),
    ], [
      // a stone lantern beside it, lit
      at((x, y, z) => { const a = max(abs(x - 10), abs(z - 5)); return y < 20 ? a < 2 ? 'ash' : null : y < 21 ? a < 1.2 ? 'ash' : null : y < 24 ? a < 1.4 ? 'amberlight' : a < 2 && abs(x - 10) > 1.2 && abs(z - 5) > 1.2 ? 'ash' : null : a < 3.4 - (y - 24) * 1.1 ? 'ash' : null; }, 24, 18, 28),
      ball(-9, 18.4, -3, 3, 2.4, 2.4, 'gray'), ball(-6.6, 18, -5, 1.8, 1.6, 1.8, 'ash'),
      at((x, y, z) => { const o = max(abs(x) / 15.4, abs(z) / 10), w = 0.9 + (y - 12) * 0.018, c = hypot(max(0, abs(x) - 11.4), max(0, abs(z) - 6)); if (c > 4 * w + (w - 0.9) * 8) return null; if (y < 12) return o > 0.55 && abs(abs(x) - 9) < 2.6 ? 'gold' : null; return y > 16.8 ? c > 3.2 ? 'gold' : y < 17.6 + 1.4 * max(0, 1 - o) ? sin(x * 0.5) + sin(z * 0.6 + 1) > 0.8 ? 'moss' : 'brown' : null : y > 14 && y < 15 && c > 3.2 ? 'line' : 'accent'; }, 22, 11, 19),
      at((x, y, z) => { const a = max(abs(x) - 5, abs(z)); return y > 9.8 ? a < 12 ? 'wood' : null : a < 11.2 ? 'brown' : null; }, 19, 9, 11),
    ]);
  })(),
  // a lotus as wide as the plinth, open, with a heart of light, over a small pool
  lotus: figure(round, [
    at((x, y, z) => { const q = hypot(x, z); if (y > 41 && y < 48 && q < 3.2 + (y - 41) * 0.2) return y > 47 ? 'amberlight' : 'yellow'; return y > 45 && y < 50 && abs(q - 5) < 0.9 && (atan2(z, x) / PI + 1) * 6 % 1 < 0.42 ? y > 48 ? 'orange' : 'amberlight' : null; }, 8, 40, 52),
    at(petals, 22, 34, 62),
    limb([[0, 12, 0, 2.2], [2, 22, 1, 1.9], [1, 32, 1, 1.9], [0, 40, 0, 2.6]], 'lime'),
    ...[[-15, 5, 27, 7.6], [13, -10, 22, 7]].flatMap(([a, b, h, r], i) => [limb([[a * 0.3, 11, b * 0.3, 1.1], [a * 0.8, h - 6, b * 0.8, 1], [a, h, b, 0.9]], 'moss'), at((x, y, z) => { const q = hypot(x - a, z - b), v = h + q * q * 0.055; return q < r && y > v && y < v + 1.3 ? q > r - 1 ? 'lime' : floor((atan2(z - b, x - a) / PI + 1) * 5) !== floor((atan2(z - b, x - a) / PI + 1) * 5 + 0.14) ? 'lime' : 'moss' : null; }, 24, h, h + 6)]),
    pad(9, 12, 11, 5, 1), pad(-9, 12, -12, 5.4, 4), pad(-6, 12, 14, 3.6, 2.4), pad(16, 12, 2, 3.4, 5.6),
    ball(-6, 13.6, 14, 1.8, 1.5, 1.8, 'bar'), ball(9, 13.8, 11, 2, 1.7, 2, 'accent'),
  ], [
    at((x, y, z) => { const o = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071); return o < 21 ? o > 18.6 ? 'body' : y < 11 ? sin(hypot(x - 7, z + 5) * 1.05 + 0.5 * sin(x * 0.4)) > 0.72 ? 'blue' : 'sky' : y < 12 ? 'still' : null : null; }, 22, 9, 13),
  ]),
  // a broad tree in a planter, a bench all round it, lanterns in its branches
  tree: (() => {
    const crown = [[0, 53, 0, 11], [-11, 46, 4, 9.6], [11, 47, 2, 10], [1, 46, -11.6, 9.6], [2, 45, 11.4, 9]];
    const lamps = [[-14, 35, 8], [13.4, 34, 7], [6, 33, -14.6], [-8, 34.6, -11]];
    return figure(round, [
      ...lamps.flatMap(([x, y, z]) => [block(x - 0.5, x + 0.5, y + 2, y + 8, z - 0.5, z + 0.5, 'ink'), block(x - 1.6, x + 1.6, y + 1.2, y + 2.2, z - 1.6, z + 1.6, 'ink'), block(x - 1.3, x + 1.3, y - 1.8, y + 1.2, z - 1.3, z + 1.3, 'amberlight'), block(x - 1.6, x + 1.6, y - 2.8, y - 1.8, z - 1.6, z + 1.6, 'ink')]),
      at((x, y, z) => { for (const [a, b, c, r] of crown) { const e = atan2(z - c, x - a), d = hypot(x - a, (y - b) * 1.3, z - c) - 0.6 * sin(e * 4 + b); if (d < r) return y - b > r * 0.34 && d > r - 2.2 ? 'lime' : y < b - r * 0.42 ? 'green' : 'moss'; } return null; }, 23, 36, 63),
      ...crown.slice(1).map(([x, y, z]) => limb([[0, 30, 0, 2.4], [x * 0.55, 36, z * 0.55, 1.8], [x * 0.85, y - 3, z * 0.85, 1.1]], 'wood')),
      limb([[0, 13, 0, 4.4], [1, 22, 0, 3.4], [0, 34, 0, 3.2], [0, 48, 0, 2]], (x, y, z) => sin(atan2(z, x) * 5) > 0.7 ? 'brown' : 'wood'), ...[[6, 1], [-5, 4], [-3, -6], [3, -5]].map(([a, b]) => limb([[0, 17, 0, 2.4], [a, 13, b, 1.3]], 'wood')),
      // the planter, and the bench: a ring of planks with gaps between, on eight legs
      at((x, y, z) => {
        const q = hypot(x, z), g = (atan2(z, x) / PI + 1) * 4;
        if (q < 10) return y < 14 ? q > 8.4 ? y > 13 ? 'ink' : 'body' : y < 13 + 0.8 * sin(x * 0.7 + z * 0.4) ? sin(x * 1.1 - z * 0.8) > 0.3 ? 'moss' : 'brown' : null : null;
        if (y > 14 && y < 15.6 && q > 12 && q < 19.4) return abs(q - 14.3) < 0.4 || abs(q - 17) < 0.4 || g % 1 < 0.05 ? null : 'wood';
        return y <= 14 && q > 13 && q < 18.4 && abs(g % 1 - 0.5) * q < 1.6 ? 'ink' : y > 13 && y <= 14 && q > 12.6 && q < 18.8 ? 'ink' : y < 10 && abs(q - 11) < 0.8 ? 'line' : null;
      }, 20, 9, 16),
    ]);
  })(),
  // three great mushrooms, light in their gills, and small ones about their feet
  shrooms: figure(round, [
    ...CAPS.map(mushroom),
    ...[[6, 14, 15, 2.6], [14, -8, 17, 3], [-16, -1, 15, 2.4], [2, 6, 14.6, 2], [17, -3, 13.6, 1.8]].flatMap(([x, z, h, r]) => [ball(x, h, z, r, r * 0.8, r, (a, y) => y > h - 0.6 ? 'line' : 'glow'), limb([[x, 10, z, 0.8], [x, h, z, 0.7]], 'pale')]),
    ...[[8, -14], [-14, 5], [1, 16], [-3, 11]].flatMap(([x, z], i) => [-1.6, 0, 1.6].map(d => limb([[x + d * 0.3, 10, z, 0.7], [x + d, 14 + (i + d) % 2, z + d * 0.5, 0.5]], 'lime'))),
    ball(9, 11, -10, 3.6, 2.8, 3, 'gray'), limb([[-13, 12, 17, 0.9], [-4, 13, 18, 1.6], [2, 12.4, 18, 1.5]], 'wood'),
  ], [
    at((x, y, z) => { const o = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071), h = 11 + 1.1 * sin(x * 0.27 + 0.6) + 0.9 * sin(z * 0.31 - x * 0.1); return o < 20.4 && y < h ? y > h - 1.2 ? sin(x * 0.45 + z * 0.3) > 0.55 ? 'lime' : 'moss' : 'brown' : null; }, 21, 9, 14),
  ]),
};
