// Centrepieces: statues and animals (figures.js has the shapes and how a figure is given). Each is modelled from rounded parts, and
// where two overlap the first in the list shows. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { plinth } from './figures.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI } = Math;
// ---------------------------------------------------------------- parts: { at(x, y, z) gives what it is made of or null, lo, hi: the corners it fits in }
// (what it is made of is a name, or a function of the place; both: once on each side)
const made = (ink, x, y, z, t) => typeof ink === 'function' ? ink(x, y, z, t) : ink;
const ball = (cx, cy, cz, rx, ry, rz, ink) => ({ lo: [cx - rx, cy - ry, cz - rz], hi: [cx + rx, cy + ry, cz + rz], at: (x, y, z) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1 ? made(ink, x, y, z, 0) : null });
// a limb through points [x, y, z, thickness]
const limb = (p, ink) => ({
  lo: [0, 1, 2].map(i => min(...p.map(q => q[i] - q[3]))), hi: [0, 1, 2].map(i => max(...p.map(q => q[i] + q[3]))),
  at: (x, y, z) => {
    for (let i = 1; i < p.length; i++) {
      const a = p[i - 1], b = p[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = max(0, min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2])));
      if (hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) < a[3] + (b[3] - a[3]) * t) return made(ink, x, y, z, (i - 1 + t) / (p.length - 1));
    }
    return null;
  },
});
const block = (x0, x1, y0, y1, z0, z1, ink) => ({ lo: [x0, y0, z0], hi: [x1, y1, z1], at: (x, y, z) => made(ink, x, y, z, 0) });
// a thin sheet: an outline of [across, up], at the depth z that deep(across, up) gives
const sheet = (p, deep, thick, ink) => ({
  lo: [min(...p.map(q => q[0])), min(...p.map(q => q[1])), -24], hi: [max(...p.map(q => q[0])), max(...p.map(q => q[1])), 24],
  at: (x, y, z) => {
    if (abs(z - deep(x, y)) > thick) return null;
    let on = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on;
    return on ? made(ink, x, y, z, 0) : null;
  },
});
const both = q => ({ lo: [-q.hi[0], q.lo[1], q.lo[2]], hi: q.hi, at: (x, y, z) => { const a = abs(x); return a >= q.lo[0] ? q.at(a, y, z) : null; } });
const figure = (foot, parts) => (x, y, z) => {
  if (y < 9) return foot(x, y, z);
  for (const q of parts) if (x >= q.lo[0] && x <= q.hi[0] && y >= q.lo[1] && y <= q.hi[1] && z >= q.lo[2] && z <= q.hi[2]) { const m = q.at(x, y, z); if (m) return m; }
  return null;
};
const round = (x, y, z) => plinth(x, y, z), small = (x, y, z) => plinth(x, y, z, 19.5);
// a lump of rock on the plinth, h high and r across
const rock = (h, r) => block(-r, r, 9, 9 + h, -r, r, (x, y, z) => { const a = atan2(z, x), q = hypot(x, z) / (r * (0.88 + 0.12 * sin(3 * a + 1) * cos(2 * a))), t = (y - 9) / h; return q < 1 - t * t * 0.45 ? 'gray' : null; });
// a feather's edge every few steps out from a wing's shoulder
const plumes = (sx, sy, n) => (x, y) => floor((atan2(y - sy, x - sx) + PI) * n) % 2;

// ---------------------------------------------------------------- a king's striped headcloth and face, its middle at height h and depth c
const king = (h, c) => [
  both(ball(1.7, h + 0.8, c + 6.1, 1.1, 0.7, 0.8, 'dark')), ball(0, h - 0.6, c + 6.5, 0.8, 1.3, 0.9, 'sand'), block(-1.4, 1.4, h - 2.9, h - 2.1, c + 5, c + 6.4, 'copper'),
  limb([[0, h - 5, c + 5.2, 1], [0, h - 9, c + 6, 1.2]], 'blue'),                                                              // beard
  limb([[0, h + 4, c + 5.4, 0.9], [0, h + 7, c + 6.6, 1]], (x, y) => y > h + 6.6 ? 'redlight' : 'gold'),                       // the snake on its brow
  ball(0, h, c + 3, 3.9, 5.2, 3.6, 'sand'),
  both(block(3, 7.4, h - 11, h - 1, c + 1.5, c + 4.5, (x, y) => floor(y) % 2 ? 'gold' : 'blue')),
  block(-9, 9, h - 6, h + 7, c - 5, c + 4, (x, y, z) => { const a = abs(x), t = y - h, w = t > 3 ? 6 * Math.sqrt(max(0, 1 - ((t - 3) / 4) ** 2)) : 6 + (3 - t) * 0.3; return a < w && z < c + 3.6 - a * 0.25 ? t > 1.6 && t < 3.4 && z > c + 1 ? 'gold' : floor(y + a * 0.5) % 2 ? 'gold' : 'blue' : null; }),
];

// ---------------------------------------------------------------- the dragon's wing: an arm, a wrist and three fingers with skin between
const WRIST = [12, 54], TIPS = [[23, 50], [22.5, 36], [15, 25]];
const wing = (a, y) => -5 - a * 0.42 - max(0, y - 40) * 0.06;

export const STATUES = {
  // a dragon on a rock with its wings spread, its tail round it and fire in its throat
  dragon: figure(round, [
    both(ball(2.7, 53.2, 9.6, 1, 1, 1.4, 'amberlight')), ball(0, 49.9, 12.2, 1.5, 0.9, 4, 'orangelight'),
    both(limb([[1.9, 54.5, 6.5, 1.4], [3.6, 58, 2.5, 1.1], [4, 61.5, -0.5, 0.6]], 'pale')),
    ball(0, 52.6, 8, 3.5, 3.1, 4.4, 'accent'), ball(0, 51.8, 13, 2.4, 1.6, 4.3, 'accent'), ball(0, 48.4, 11, 1.9, 1, 4.2, 'accent'),
    ...[[50, 2, 2.4], [45, 0.5, 2.6], [40, 0, 2.8], [35, -4, 3], [28, -8, 3], [21, -11, 2.6]].map(([y, z, l]) => limb([[0, y, z, 1.2], [0, y + l * 0.6, z - l, 0.5]], 'pale')),
    limb([[0, 34, 1, 5], [0, 40, 4.5, 3.8], [0, 46, 4, 3.1], [0, 51, 6, 2.8]], (x, y, z) => abs(x) < 2.4 && z > 4.6 + (y < 42 ? 1 : 0) ? 'sand' : 'accent'),
    both(ball(6, 14.2, 13.6, 2.6, 1.2, 1.6, 'pale')), both(limb([[5.4, 30, 3, 3], [7, 22, 8, 2.1], [6, 15.5, 11, 2.2]], 'accent')),
    both(ball(8.4, 14, 8.5, 2.4, 1, 1.4, 'pale')), both(limb([[8.4, 14.6, 0, 2], [8.4, 14.6, 7, 2]], 'accent')), both(ball(7, 20, -3, 4.6, 6.6, 6.6, 'accent')),
    limb([[0, 18, -5, 6.6], [0, 27, -2, 7.2], [0, 34, 1, 5.6]], (x, y, z) => abs(x) < 4 && z > 2.6 ? floor(y) % 3 ? 'sand' : 'gold' : 'accent'),
    limb([[10, 13, 16, 0.6], [7, 13, 17.5, 2], [5, 13, 18.5, 0.5]], 'pale'),
    limb([[0, 17, -9, 4], [9, 14, -14, 3.2], [16, 12.5, -7, 2.6], [17.5, 12, 4, 2], [13, 12, 14, 1.3], [9, 12.6, 16.5, 0.9]], 'accent'),
    both(limb([[4, 32, -7, 2.4], [WRIST[0], WRIST[1], wing(...WRIST), 1.6], [13, 59, wing(13, 59) + 1, 0.6]], 'accent')),
    ...TIPS.map(q => both(limb([[WRIST[0], WRIST[1], wing(...WRIST), 1.2], [q[0] * 0.55 + 7, (q[1] + WRIST[1]) / 2 + 1, wing(q[0] * 0.55 + 7, (q[1] + WRIST[1]) / 2 + 1), 1], [q[0], q[1], wing(...q), 0.8]], 'accent'))),
    both(sheet([[4, 33], WRIST, [18, 54.5], TIPS[0], [20, 44], TIPS[1], [16.5, 33], TIPS[2], [9, 28], [4, 22]], wing, 0.75, 'bar')),
    rock(5, 14),
  ]),
  // a seated lion, one paw on a globe
  lion: figure(round, [
    both(ball(2.5, 45, 10.6, 1.1, 0.9, 1.2, 'amberlight')), both(ball(2.5, 46.6, 10.4, 1.6, 0.7, 1, 'brown')), ball(0, 42.2, 14, 1.6, 1.1, 1.2, 'dark'), ball(0, 39, 12.6, 0.6, 1.4, 2, 'dark'),
    both(ball(1.5, 40.2, 12, 1.9, 1.8, 2.6, 'pale')), ball(0, 37.4, 11, 2, 1.4, 2, 'pale'), limb([[0, 47, 9.5, 1.7], [0, 43, 12.5, 1.6]], 'sand'), ball(0, 43.5, 7.5, 5.4, 6, 4.4, 'sand'),
    both(ball(6.4, 51, 4, 2.2, 2.4, 1.5, (x, y, z) => z > 4.4 && x < 7 ? 'brown' : 'sand')),
    block(-11, 11, 29, 54, -6, 9, (x, y, z) => { const a = atan2(y - 42, x), r = hypot(x, (y - 42) * (y < 42 ? 0.8 : 1)), w = 9.4 + 0.9 * sin(a * 11); return hypot(r / w, (z - 1.5) / 7) < 1 ? floor((a + PI) * 11 / PI + r * 0.12) % 2 ? 'brown' : 'copper' : null; }),
    ball(-7, 14.4, 12, 5, 5.4, 5, (x, y, z) => abs(y - 14.4) < 0.9 || abs(x + 7) < 0.8 ? 'gold' : 'accent'),
    limb([[-4.6, 31, 3, 3.4], [-6, 24, 8, 2.6], [-6.6, 20.6, 11.4, 2.6]], 'sand'), limb([[4.6, 31, 3, 3.4], [5, 20, 7, 2.6], [5, 11.6, 8.4, 2.6]], 'sand'),
    ball(5, 10.8, 13, 0.5, 1.6, 2.2, 'dark'), ball(5, 11, 11, 3, 2.2, 3.4, 'sand'),
    both(ball(8.4, 10.8, 4.4, 2.7, 2, 4.6, 'sand')), both(ball(6.8, 16.5, -4, 4.4, 7.6, 7, 'sand')),
    limb([[0, 17, -7, 7], [0, 27, -3, 6.6], [0, 34, 1, 6]], (x, y, z) => abs(x) < 3.4 && z > 3 ? 'pale' : 'sand'),
    limb([[11.4, 13, 7.6, 1], [12.4, 12, 10.5, 2.2], [12, 11, 13, 0.6]], 'brown'), limb([[0, 13, -12, 1.8], [8, 11, -14, 1.5], [13.5, 11, -7, 1.4], [14, 11, 2, 1.3], [12, 12.4, 8, 1.2]], 'sand'),
  ]),
  // an owl on a stump
  owl: figure(small, [
    both(ball(4.3, 48, 10.2, 1.5, 1.7, 1.2, 'dark')), both(ball(4.3, 48, 8.8, 3, 3.1, 2, 'amberlight')), limb([[0, 47.4, 10, 1.7], [0, 43.6, 11.2, 0.8]], 'gold'),
    both(ball(4.4, 47.6, 6.4, 5.2, 5.6, 3.6, (x, y) => hypot(x - 4.4, y - 47.6) > 4.4 ? 'brown' : 'pale')),
    both(limb([[4.6, 53, 4.6, 2.6], [8, 58, 3.4, 1.6], [9.6, 61.6, 2.6, 0.7]], (x, y, z) => z > 4.6 ? 'sand' : 'brown')), ball(0, 47.5, 0.5, 10.6, 8.6, 8.8, 'wood'),
    both(ball(10, 31, -0.5, 3.6, 12.6, 7.4, (x, y, z) => { const k = floor((y + floor(abs(z) / 2)) / 3); return k % 2 ? 'sand' : y < 27 ? 'dark' : 'brown'; })),
    both(limb([[4, 19.4, 5, 1.1], [4, 18.4, 9.4, 1]], 'gold')), both(limb([[6.6, 19, 5, 0.9], [7, 18.4, 8.6, 0.9]], 'gold')),
    ball(0, 32, 0, 10.4, 15, 9.4, (x, y, z) => z > 2.6 ? floor(y) % 5 < 2 && floor((x + (floor(y / 5) % 2) * 3 + 42) / 3) % 2 ? 'brown' : 'sand' : 'wood'),
    limb([[0, 24, -7, 4], [0, 14, -10.5, 3]], 'brown'),
    block(-13, 13, 9, 19, -13, 13, (x, y, z) => { const a = atan2(z, x), q = hypot(x, z), r = 10 + 1.1 * sin(5 * a) + (y < 12 ? (12 - y) * 0.9 : 0); return q < r ? y > 18 ? q < r - 1.6 ? 'sand' : 'wood' : y > 16 && sin(3 * a + 1) > 0.3 || y > 13 && sin(4 * a) > 0.85 ? 'moss' : 'wood' : null; }),
  ]),
  // a wolf howling on a crag
  wolf: figure(round, [
    ball(0, 60.4, 19.4, 1.5, 1.3, 1.5, 'dark'), both(limb([[2.8, 54.4, 12.4, 0.9], [3.4, 52.6, 11.6, 0.9]], 'dark')),
    limb([[0, 52, 16.6, 1.5], [0, 54.6, 20.4, 1]], 'pale'), limb([[0, 53, 15, 1.2], [0, 57, 19.4, 0.9]], 'red'),
    limb([[0, 53.4, 12.6, 3], [0, 59.4, 18, 1.8]], (x, y, z) => abs(x) < 1.2 && z - y < -40.6 ? 'gray' : 'ash'),
    both(limb([[3, 53.6, 8, 2.2], [3.9, 56, 5.8, 1.4], [4.2, 57.4, 4.4, 0.7]], (x, y, z) => x > 3.2 && y > 55 && z > 6.2 ? 'dark' : 'gray')),
    ball(0, 51.4, 10.6, 5.2, 4.6, 5, (x, y, z) => z > 12.4 && y < 52 ? 'pale' : z < 9.6 && abs(x) < 3 ? 'gray' : 'ash'),
    // (its ruff: longer hair at the edge)
    block(-9, 9, 30, 51, -1, 18, (x, y, z) => { const t = (y - 31) / 19, c = 6 + 4.4 * t, w = 7.6 - 2.6 * t + (floor(y + abs(x)) % 4 < 2 ? 0.7 : 0); return hypot(x, (z - c) * 1.05) < w ? z > c + 2.6 && abs(x) < 4 ? 'pale' : abs(x) < 3 && z < c - 1 ? 'gray' : 'ash' : null; }),
    both(limb([[3.8, 33, 7, 3], [4, 24, 8, 2], [4, 16, 8.4, 1.8]], (x, y) => y < 19 ? 'pale' : 'ash')), both(ball(4, 15.4, 10, 2.2, 1.5, 2.8, 'pale')),
    both(limb([[4, 30, -11, 4.2], [4.4, 24, -14.6, 2.4], [4.2, 16, -12.6, 1.8]], (x, y) => y < 19 ? 'pale' : 'ash')), both(ball(4.2, 15.4, -11, 2.2, 1.5, 2.8, 'pale')),
    limb([[0, 32, -11, 5.2], [0, 32, -2, 5.4], [0, 34, 6, 6.4]], (x, y) => y > 35 && abs(x) < 3.4 ? 'gray' : y < 29 ? 'pale' : 'ash'),
    limb([[0, 33, -15, 2.4], [0, 28, -18.6, 3.8], [0, 21, -19.4, 3.2], [0, 16.6, -19, 1.2]], (x, y) => y < 20 ? 'pale' : y > 28 ? 'ash' : 'gray'),
    block(-18, 18, 9, 15, -19, 19, (x, y, z) => { const a = atan2(z, x), r = 16.5 + 1.6 * sin(3 * a + 2) + sin(7 * a); return hypot(x * 1.15, z * 0.95) < r - (y > 12 ? 2.5 : 0) - (y > 14 ? 1 : 0) ? y > 14 && sin(5 * a + x * 0.3) > 0.2 ? 'pale' : 'dark' : null; }),
  ]),
  // a phoenix going up out of its own fire
  phoenix: figure(small, [
    both(ball(1.9, 53.6, 7, 0.8, 0.8, 1, 'whitelight')), limb([[0, 52.8, 8, 1.4], [0, 51.4, 11.4, 0.6]], 'gold'),
    ...[[0, 62.5, -1], [2.6, 61, -2], [-2.6, 61, -2]].map(([x, y, z]) => limb([[0, 54.5, 4, 0.9], [x, y, z, 0.9]], (a, b) => b > 58.6 ? 'amberlight' : 'orange')),
    ball(0, 53, 5.4, 2.8, 2.7, 3.2, 'red'), limb([[0, 40, 2, 4], [0, 46, 3.4, 2.6], [0, 52, 5, 2.2]], (x, y, z) => z > 4.4 ? 'orange' : 'red'),
    limb([[0, 27, -2, 2.6], [0, 33, 0, 5], [0, 39, 2, 4.8]], (x, y, z) => z > 2.4 ? floor(y + abs(x)) % 3 ? 'orange' : 'yellow' : 'red'),
    both(sheet([[2, 41], [6, 47], [10, 57], [13, 63], [14.5, 56], [18, 60], [18.4, 52.5], [21.6, 54], [21, 47], [23.6, 46], [21, 41], [22, 38], [17, 36], [17, 32], [11, 32], [9, 28.5], [2, 32]], (a, y) => -2 - a * 0.2 - sin(a * 0.2) * 1.4, 1,
      (x, y) => { const q = hypot(x - 2, y - 36), n = plumes(2, 36, 9)(x, y); return q < 9 ? 'red' : q < 15 ? n ? 'orange' : 'red' : q < 21 ? n ? 'orangelight' : 'orange' : n ? 'amberlight' : 'orangelight'; })),
    ...[[0, 0], [5, 3], [-5, 3]].flatMap(([x, z]) => [ball(x * 1.9, 15.6, z - 9, 2, 2.6, 1.4, 'bluelight'), limb([[x * 0.2, 28, -3, 1.8], [x, 21, -8, 1.5], [x * 1.9, 15, z - 9, 3]], (a, b) => b < 19 ? 'amberlight' : floor(b) % 3 ? 'red' : 'orange')]),
    block(-14, 14, 9, 27, -14, 14, (x, y, z) => { const a = atan2(z, x), q = hypot(x, z), top = 13 + 7 * abs(sin(a * 3.5 + 0.6)) ** 1.5 + 3 * abs(sin(a * 6 + 1)), w = 11.4 - (y - 9) * 0.32; return y < top && q < w && q > w - 3 - (y < 12 ? 9 : 0) ? y < 12 ? 'dark' : y > top - 3.5 ? 'red' : y > top - 7 ? 'orangelight' : 'amberlight' : null; }),
  ]),
  // a great snake on its coils, its hood open
  serpent: figure(round, [
    both(ball(2.8, 52.6, 9.4, 1, 1, 1.2, 'redlight')), limb([[0, 49.8, 13, 0.7], [0, 48.6, 17, 0.6]], 'red'), both(limb([[0.3, 48.6, 17, 0.6], [1.6, 48.2, 19, 0.5]], 'red')), both(limb([[1.6, 49.8, 12, 0.7], [1.6, 47, 12.4, 0.5]], 'pale')),
    ball(0, 51.4, 9, 3.8, 2.9, 5.2, (x, y) => y < 50 ? 'sand' : 'moss'),
    sheet([[-1, 54], [-5, 53], [-9, 47], [-9.4, 41], [-6, 34], [-2, 30], [2, 30], [6, 34], [9.4, 41], [9, 47], [5, 53], [1, 54]], (x, y) => 3.4 + x * x * 0.035 - (50 - y) * 0.06, 1.5,
      (x, y, z) => { const a = abs(x); return z > 3.4 + x * x * 0.035 - (50 - y) * 0.06 ? a < 3 ? floor(y) % 3 ? 'sand' : 'gold' : a > 7.6 ? 'gold' : 'moss' : hypot(a - 4, y - 45) < 2.4 ? hypot(a - 4, y - 45) < 1.2 ? 'dark' : 'gold' : 'green'; }),
    limb([[0, 51, 5, 2.8], [0, 42, 1, 3], [0, 34, -2, 3.4], [0, 27, 0, 3.8], [4, 22, 5, 3.9]], (x, y, z) => z > 1.8 && abs(x) < 2.4 && y > 24 ? floor(y) % 3 ? 'sand' : 'gold' : 'moss'),
    limb(Array.from({ length: 34 }, (_, i) => { const t = i / 33, a = 0.9 + t * 4.35 * PI, R = 8 + 8.4 * min(1, t * 1.25); return [cos(a) * R, 22 - 9.6 * min(1, t * 1.12), sin(a) * R, 4 - max(0, t - 0.72) * 11]; }), (x, y, z, t) => { const k = t * 46 % 4; return k < 1 ? 'gold' : k < 2 ? 'green' : 'moss'; }),
  ]),
  // a whale leaping out of the sea
  whale: figure(round, [
    both(ball(7.4, 42.4, 6, 1, 1, 1, 'pale')), both(ball(7.6, 42.4, 6, 0.9, 1.7, 1.7, 'dark')),
    both(sheet([[6, 36], [13, 39], [20, 37], [23, 31], [19, 31.6], [13, 30.6], [7, 30]], (a, y) => 2 - a * 0.18 + (34 - y) * 0.25, 1.3, (x, y) => y < 32.6 || x > 21 ? 'pale' : 'blue')),
    limb([[0, 40, -10, 1.6], [0, 41, -14, 1]], 'blue'),
    limb([[0, 11, -9, 5], [0, 22, -7.6, 7.4], [0, 34, -2.6, 8.8], [0, 44, 4, 8.2], [0, 51, 10.4, 6], [0, 55, 15, 3.6]], (x, y, z) => { const s = z * 0.86 - (y - 34) * 0.62 + 2.6; return s > 3.6 ? floor(x + 40) % 3 ? 'pale' : 'ash' : abs(s - 3) < 0.7 ? 'dark' : 'blue'; }),
    // the sea: waves, and the crown of water it threw up
    block(-20, 20, 9, 30, -20, 20, (x, y, z) => { const a = atan2(z + 7, x), q = hypot(x, z + 7), top = 15 + 9 * abs(sin(a * 4.5 + 0.4)) ** 2, w = 9.6 + (y - 12) * 0.42; return y > 12 && y < top && abs(q - w) < 1.3 ? y > top - 2.6 ? 'pale' : 'sky' : null; }),
    ...[[12, 27, 3], [-13, 25, 1], [9, 24, -17], [-8, 29, -17], [15, 22, -8]].map(([x, y, z]) => ball(x, y, z, 1.1, 1.1, 1.1, 'pale')),
    block(-22, 22, 9, 15, -22, 22, (x, y, z) => { const o = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071), top = 12 + 1.2 * sin(x * 0.42 + z * 0.2) + 0.9 * sin(z * 0.5 - x * 0.17); return o < 20.4 && y < top ? y > top - 1 && sin(x * 0.42 + z * 0.2) > 0.72 ? 'pale' : y < 10.4 ? 'blue' : 'sky' : null; }),
  ]),
  // half eagle, half lion, with its wings up
  griffin: figure(round, [
    both(ball(3, 50, 9, 1, 0.9, 1.3, 'amberlight')), limb([[0, 49.4, 10, 2.2], [0, 48.4, 13.6, 1.6], [0, 45.6, 15, 0.8]], 'gold'), both(limb([[3, 53, 4.6, 1.6], [4.2, 57.6, 2.6, 0.7]], 'pale')),
    ball(0, 49.6, 6.4, 4.2, 4.2, 5, 'pale'), limb([[0, 36, 2, 6.4], [0, 43, 4, 5], [0, 48, 5.4, 4]], (x, y, z) => { const k = floor(y + abs(x) * 0.8); return y > 40 + (k % 3) ? 'pale' : k % 3 ? 'brown' : 'wood'; }),
    both(limb([[4.8, 33, 3, 3.2], [5.6, 23, 7.4, 2.3], [5.4, 18, 8.6, 1.7]], (x, y) => y < 21 ? 'gold' : 'brown')), both(limb([[5.4, 18, 8.6, 1.5], [5.4, 11, 9, 1.4]], 'gold')),
    ...[-1.8, 0, 1.8].map(d => both(limb([[5.4 + d * 0.5, 10.4, 10, 1.2], [5.4 + d, 10, 14, 0.9]], (x, y, z) => z > 13.4 ? 'dark' : 'gold'))),
    both(ball(8.4, 10.8, 3.4, 2.7, 2, 4.8, 'sand')), both(ball(6.8, 16.8, -5, 4.4, 7.6, 7, 'sand')),
    limb([[0, 17, -8, 7], [0, 27, -3.4, 6.8], [0, 34, 1, 6]], (x, y) => y > 27 + abs(x) * 0.4 ? floor(y + abs(x)) % 3 ? 'brown' : 'wood' : 'sand'),
    limb([[14.6, 12, 8, 0.8], [14, 13, 10.4, 2.1], [12, 13.5, 12.4, 0.6]], 'brown'), limb([[0, 13, -13, 1.8], [9, 11, -14.4, 1.4], [15, 11, -7, 1.3], [15.6, 11, 2, 1.2], [14.6, 12, 8, 1.1]], 'sand'),
    both(limb([[5, 32, -4, 2.6], [9, 42, -8, 2.4], [11, 52, -10, 2]], 'wood')),
    both(sheet([[4, 28], [5, 38], [8.6, 50], [12, 62.6], [14, 57], [17, 60], [17.4, 53], [20.4, 54.4], [19.6, 47], [22, 46.6], [20, 41], [21.4, 38], [17, 34.6], [16.6, 30.6], [11, 29], [9, 25]], (a, y) => -4 - a * 0.42 - max(0, y - 34) * 0.07, 1.1,
      (x, y) => { const q = hypot(x - 5, y - 32), n = plumes(5, 32, 9)(x, y); return q < 10 ? n ? 'wood' : 'brown' : q < 18 ? n ? 'brown' : 'sand' : n ? 'sand' : 'pale'; })),
  ]),
  // an old wizard with a staff, reading the stars in a ball of light
  wizard: figure(small, [
    ball(-12, 53, 6, 2.6, 3.4, 2.6, 'glow'), ...[0, 1, 2, 3].map(i => { const a = i * PI / 2 + PI / 4; return limb([[-12, 48, 6, 1], [-12 + cos(a) * 3.4, 52, 6 + sin(a) * 3.4, 0.8], [-12 + cos(a) * 2.4, 56, 6 + sin(a) * 2.4, 0.7]], 'wood'); }), limb([[-12, 9, 7, 1.1], [-12, 49, 6, 1.1]], 'wood'),
    ball(11, 38, 10, 3.2, 3.2, 3.2, (x, y, z) => floor(x * 1.1 + y * 0.7) % 3 ? 'bluelight' : 'whitelight'),
    ball(0, 45.6, 6.2, 1, 1.2, 1.4, 'sand'), both(ball(1.9, 47, 5, 0.8, 0.7, 0.8, 'dark')), both(ball(2, 48.4, 5, 1.8, 0.7, 1, 'pale')),
    limb([[0, 43, 4.4, 3.4], [0, 37, 6.4, 3], [0, 30, 7.4, 1.8], [0, 25.6, 7.6, 0.7]], (x, y) => floor(x * 1 + 40 + y * 0.12) % 3 ? 'pale' : 'ash'), both(limb([[0.8, 44.4, 6, 1], [3.6, 42.6, 6, 0.8]], 'pale')),
    ball(0, 46, 1.6, 4, 4.6, 4, 'sand'), both(limb([[3.6, 47, 0, 1.6], [4.6, 38, -1, 1.8]], 'pale')),
    // the hat: a brim, a band, and a tip that has folded over
    ball(0, 50, 1, 9, 1.2, 8.4, 'accent'), block(-5.6, 5.6, 50, 52.6, -4.6, 6.6, (x, y, z) => hypot(x, z - 1) < 5.4 ? 'gold' : null),
    limb([[0, 51, 1, 5], [0, 57, 0, 3], [1, 61, -1.6, 1.6], [4, 61.6, -3.6, 0.9]], (x, y, z) => z > 1 && abs(x) + abs(y - 55.4) < 1.7 ? 'gold' : 'accent'),
    ball(-12, 34, 6.6, 2.2, 2, 2.2, 'sand'), ball(11, 34, 10, 2.6, 1.6, 2.6, 'sand'),
    ...[-1, 1].map(s => limb([[s * 5, 38, 0, 3], [s * 9, 33, 3, 3.2], [s * 11, 33, 6.6 + (s > 0 ? 2 : 0), 3]], (x, y, z) => z > 7 + (s > 0 ? 2 : 0) || y < 30.6 ? 'gold' : 'accent')),
    block(-12, 12, 9, 42, -11, 11, (x, y, z) => { const a = atan2(z, x), q = hypot(x, z * 1.1), w = (y > 38 ? 6.6 - (y - 38) * 0.6 : 5.6 + (38 - y) * 0.17) + (y < 26 ? 0.5 * sin(a * 9) : 0); if (q > w) return null; if (y < 11) return 'gold'; if (y > 25 && y < 27) return 'wood'; if (z > 0 && abs(x) < 1.6 && y < 25) return 'bar'; const i = floor((a + PI) * 4), j = floor(y / 5); return (i * 5 + j * 3) % 7 === 0 && abs((y % 5) - 2.5) < 0.8 ? 'gold' : 'accent'; }),
  ]),
  // an astronaut with a flag, on a piece of moon
  astronaut: figure(small, [
    limb([[13, 13, 4, 0.8], [13, 59, 4, 0.8]], 'iron'), ball(13, 60, 4, 1.3, 1.3, 1.3, 'gold'), block(13.4, 23, 47, 58, 3, 6, (x, y, z) => abs(z - 4 - 0.7 * sin(x * 0.7)) < 0.8 ? y > 50.6 && y < 54.4 ? 'pale' : 'accent' : null),
    ball(0, 47.6, 4.6, 5.2, 4.4, 4.2, (x, y, z) => y > 49.6 && x > -3 && x < 0.4 && z > 5 ? 'whitelight' : x + y < 46 ? 'orange' : 'gold'), ball(0, 47.8, 3.2, 6.2, 5.6, 4.6, 'gray'), ball(0, 48, 0, 7.4, 7.4, 7, 'pale'), both(ball(7.4, 48, 0, 1.3, 2.4, 2.4, 'accent')),
    limb([[0, 41, 0, 5.6], [0, 40, 0, 5.6]], 'gray'),
    ...[['redlight', -2.4], ['amberlight', 0], ['greenlight', 2.4]].map(([k, x]) => block(x - 0.9, x + 0.9, 34, 35.8, 6.4, 8.2, k)), block(-3.6, 3.6, 30, 33, 6.4, 7.8, (x, y) => floor(y) % 2 ? 'dark' : 'iron'), block(-4.6, 4.6, 29, 37.4, 4, 7.2, 'ash'),
    both(limb([[3.4, 30, -5, 0.9], [6.6, 27, 1, 0.9], [4, 31, 6, 0.9]], 'gray')),
    block(-6.4, 6.4, 25, 45, -10.6, -4, (x, y, z) => y > 43.6 && abs(x) < 3 ? 'amberlight' : z < -9.8 && abs(x) < 4 && floor(y) % 4 === 0 ? 'accent' : 'ash'),
    ball(12.6, 33.4, 4.2, 2.6, 2.6, 2.6, 'gray'), limb([[6.6, 38.4, 0, 3.4], [10.6, 33, 0.6, 3], [12.2, 33.4, 3, 2.6]], (x, y, z) => y > 39.4 && x > 8 ? 'accent' : 'pale'),
    ball(-12, 25.4, 1.6, 2.4, 2.8, 2.4, 'gray'), limb([[-6.6, 38.4, 0, 3.4], [-10.4, 33, 0, 3], [-12, 28, 1, 2.6]], (x, y) => y > 35 && y < 37 ? 'accent' : 'pale'),
    limb([[0, 28, 0, 6.6], [0, 37, 0, 7]], (x, y) => y < 25.6 ? 'gray' : 'pale'),
    both(limb([[4, 26, 0, 4], [4.6, 20, 0.6, 3.5], [4.8, 15.6, 0, 3.4]], (x, y) => y > 19 && y < 21 ? 'gray' : y > 23 && y < 24.4 ? 'accent' : 'pale')), both(ball(4.8, 13.4, 1.6, 3.8, 2.4, 5, 'gray')),
    block(-16, 17, 9, 13, -15, 15, (x, y, z) => { const a = atan2(z, x), q = hypot(x, z); if (hypot(x + 10, z - 8) < 3 && y > 11) return null; return q < 14 + sin(3 * a) + 0.6 * sin(8 * a) - (y > 11 ? 1.4 : 0) ? 'ash' : null; }),
  ]),
  // a king on his throne, hands on his knees
  pharaoh: figure(small, [
    ...king(50.4, -3.4),
    block(-5.4, 5.4, 41, 44, -2, 5, (x, y, z) => hypot(x, (z + 1) * 1.2) < 6.4 && y < 44 - abs(x) * 0.1 ? floor(hypot(x, z + 1) + (44 - y)) % 2 ? 'gold' : 'blue' : null),
    both(ball(5, 29.6, 10.4, 1.9, 1.3, 2.8, 'sand')), both(limb([[8, 41, -1.6, 2.6], [8, 33, -0.6, 2.2], [5.4, 30.6, 7.4, 1.8]], (x, y, z) => y > 36 && y < 38 || z > 5 && z < 6.6 ? 'gold' : 'sand')),
    limb([[0, 30, -1.4, 5], [0, 38, -1.4, 5.8], [0, 40, -1.4, 5.8]], 'sand'),
    block(-1.9, 1.9, 17, 29, 10.6, 12.6, (x, y) => y < 18.4 || floor(y) % 3 === 0 ? 'gold' : 'blue'),
    both(block(1, 6.6, 24, 29.4, -2, 12, (x, y, z) => hypot(x - 3.8, y - 26.6) < 3 ? floor(z) % 3 ? 'pale' : 'gold' : null)),
    both(limb([[3.8, 25, 9.6, 2.4], [3.8, 15.4, 9.6, 1.9]], 'sand')), both(block(2, 5.8, 13, 15.4, 7, 15.4, 'sand')),
    // the throne
    both(block(6.6, 10.4, 13, 28.6, -9, 8, (x, y, z) => x > 9.4 && (y < 14.4 || y > 27 || z > 6.6 || z < -7.6) ? 'gold' : x > 9.4 && floor(y / 2) % 2 ? 'accent' : 'body')), both(block(6.6, 10.4, 28.6, 30.2, -9, 9, 'gold')),
    block(-6.6, 6.6, 13, 24, -9, 6, 'body'), block(-10.4, 10.4, 13, 45.4, -11.4, -7.4, (x, y) => abs(x) > 9 || y > 44 ? 'gold' : floor(y / 3) % 2 ? 'accent' : 'body'),
    block(-12.6, 12.6, 9, 13, -13, 17, (x, y, z) => y > 12 && (abs(x) > 11 || z > 15.4 || z < -11.6) ? 'gold' : 'body'),
  ]),
  // a sphinx lying on its long stone, paws ahead
  sphinx: figure((x, y, z) => { const a = abs(x), b = abs(z); return y < 3 ? a < 16 && b < 23.5 ? 'body' : null : a < 14 && b < 22 ? a > 12.8 && b < 19 && y > 5 ? signOn(z, y) : b > 20.8 && a < 11 && y > 5 && floor(a) % 5 < 2 ? 'gold' : 'body' : null; }, [
    block(-14.6, 14.6, 9, 15, -22.6, 22.6, (x, y, z) => y > 13 && (abs(x) > 13 || abs(z) > 21) ? 'gold' : 'body'),
    ...king(46.4, 2.6),
    block(-6, 6, 33, 39, 3, 11, (x, y, z) => hypot(x, (z - 4) * 1.1) < 6.6 && y > 34 + abs(x) * 0.2 ? floor(hypot(x, y - 41)) % 2 ? 'gold' : 'blue' : null),
    ...[-1.6, 0, 1.6].map(d => both(block(6.4 + d - 0.4, 6.4 + d + 0.4, 15, 17.6, 20.4, 22.2, 'dark'))),
    both(limb([[6.4, 17.4, 4, 2.6], [6.4, 17.2, 18.8, 2.6]], 'sand')), both(ball(6.4, 17.2, 19.4, 3.2, 2.4, 3, 'sand')),
    limb([[0, 27, 3, 7], [0, 34, 4, 5.6], [0, 41, 3.4, 3.6]], 'sand'), limb([[0, 23.6, 2, 8], [0, 22.6, -8, 6.8], [0, 22.6, -13, 7.2]], (x, y, z) => abs(z + 3) < 0.9 && y > 27 ? 'gold' : 'sand'),
    both(ball(7.4, 20.6, -12, 4.6, 6, 7, 'sand')), both(limb([[9.6, 16.8, -10, 2], [9.6, 16.8, -2, 2]], 'sand')), limb([[0, 20, -19, 1.4], [9, 16.6, -20, 1.4], [13, 16.4, -14, 1.3], [13, 16.4, -6, 1.6]], (x, y, z) => z > -8 && x > 10 ? 'brown' : 'sand'),
  ]),
  // a temple cat, black and gold
  cat: figure(small, [
    both(ball(2.6, 50, 9.3, 1.4, 1.2, 1.2, (x, y, z) => abs(x - 2.6) < 0.5 && z > 9.6 ? 'dark' : 'greenlight')), ball(0, 47.6, 11.6, 0.9, 0.7, 0.9, 'gold'), ball(0, 47, 9.4, 2.5, 1.9, 2.4, 'dark'),
    limb([[-4.9, 53, 3.4, 0.9], [-5, 52, 4, 0.9]], 'gold'),
    both(sheet([[1.2, 53], [3.4, 61.6], [4.6, 60.4], [6, 51]], (a, y) => 3.4 + (y - 52) * 0.06, 1.5, (x, y, z) => z > 4.2 + (y - 52) * 0.06 && x > 2.6 && x < 4.9 && y < 59 ? 'gold' : 'dark')),
    ball(0, 50, 5.4, 5.2, 4.7, 5, 'dark'), ball(0, 35.6, 9.4, 1.7, 2.2, 1.4, 'redlight'),
    limb([[0, 34, 3, 5.4], [0, 41, 4, 3.9], [0, 47, 5, 3.4]], (x, y) => y > 42.6 && y < 43.8 || y > 37.4 && y < 39 ? 'gold' : y >= 39 && y < 42.6 ? floor(y) % 2 ? 'accent' : 'gold' : 'dark'),
    both(ball(3.2, 11.4, 11, 2.3, 1.6, 3, (x, y, z) => z > 13 ? 'gold' : 'dark')), both(limb([[3.4, 33, 4.4, 2.8], [3.2, 22, 8.4, 1.9], [3.2, 12, 9, 1.8]], (x, y) => y > 15 && y < 16.4 ? 'gold' : 'dark')),
    both(ball(7, 11, 3, 2.3, 1.6, 4.4, 'dark')), both(ball(5.4, 17, -4, 4.2, 7.6, 6.6, 'dark')),
    limb([[0, 17, -5, 6.2], [0, 26, -1.4, 5.8], [0, 33, 2.6, 5]], 'dark'),
    limb([[0, 12, -10, 1.7], [8, 10.8, -11, 1.6], [12, 10.8, -4, 1.5], [11.6, 10.8, 5, 1.4], [8, 10.8, 11.4, 1.2]], (x, y, z) => z > 8.6 ? 'gold' : 'dark'),
    block(-13.4, 13.4, 9, 10, -14, 15, (x, y, z) => hypot(x, z) < 15 ? 'bar' : null),
  ]),
};
// signs along the side of the sphinx's stone
function signOn(z, y) { const u = floor(z + 40) % 5; return y > 7 ? 'gold' : u < 2 ? 'blue' : 'body'; }
