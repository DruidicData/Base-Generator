// Centrepieces: nature and water (figures.js has the shapes and how a figure is given). Plain JavaScript, no browser APIs.
// Leaves are cut from moss and lime concrete: real leaves take their colour from the biome, which tiles don't. Water is pale blue glass over blue concrete.
import { box, plinth, seg, chance } from './figures.js';

const { abs, hypot, max, sin, floor, atan2, PI } = Math;
const ball = (x, y, z, a, b, c, r, s = r) => hypot((x - a) / r, (y - b) / s, (z - c) / r) < 1;

// what grows in a terrarium, y from its soil
const GARDENS = [
  // a wood: hills, three trees, a path of stones and a few flowers
  (x, y, z) => {
    const h = 2.5 + 1.6 * sin(x * 0.28 + 1) + 1.5 * sin(z * 0.33 - x * 0.12);
    if (y < h) return y > h - 1.3 ? 'moss' : 'brown';
    for (const [a, b, t, r] of [[-6, -5, 13, 6], [7, -2, 9, 4.6], [-3, 8, 6, 3.4]]) {
      if (hypot(x - a, z - b) < r * 0.17 + 0.3 && y < t + 2) return 'wood';
      if (ball(x, y, z, a, t + 3, b, r, r * 0.8) || ball(x, y, z, a + r * 0.4, t + 5.4, b - r * 0.3, r * 0.65)) return y > t + 4.4 ? 'lime' : 'moss';
    }
    for (const [a, b, c] of [[4, 8, 'red'], [10, 6, 'yellow'], [-10, 4, 'accent'], [2, 3, 'yellow']]) { if (hypot(x - a, z - b) < 0.6 && y < 5.6) return 'lime'; if (ball(x, y, z, a, 6, b, 1.4)) return c; }
    return ball(x, y, z, 8, 3.4, 11, 2.6, 2) ? 'gray' : null;
  },
  // a desert: dunes, cacti and a red rock
  (x, y, z) => {
    const h = 2.6 + 1.7 * sin(x * 0.22 + z * 0.16);
    if (y < h) return 'sand';
    for (const [a, b, t, w] of [[-6, -3, 19, 1.9], [7, 6, 9, 1.4]]) {
      if (hypot(x - a, z - b) < w && y < t) return y > t - 1 ? 'lime' : 'moss';
      for (const [d, l, u] of [[-1, 0.42, 0.72], [1, 0.55, 0.86]]) if (seg(x, y, z, [a, t * l, b], [a + d * w * 2.4, t * l, b])[0] < w * 0.62 || seg(x, y, z, [a + d * w * 2.4, t * l, b], [a + d * w * 2.4, t * u, b])[0] < w * 0.62) return 'moss';
    }
    if (ball(x, y, z, 7, 2, -7, 6, 9) && abs(floor(y) % 4 - 1.5) < 5) return floor(y) % 4 < 2 ? 'orange' : 'brown';
    return ball(x, y, z, -7, 3, 9, 2.6, 1.8) ? 'brown' : null;
  },
  // mushrooms, some of them glowing
  (x, y, z) => {
    const h = 2.2 + 1.3 * sin(x * 0.3 - z * 0.24);
    if (y < h) return y > h - 1.2 ? 'purple' : 'brown';
    for (const [a, b, t, r, c, dot] of [[-5, -4, 15, 7, 'red', 'whitelight'], [7, 1, 9, 4.8, 'line', 'glow'], [-3, 8, 6, 3.4, 'line', 'glow'], [9, 9, 4, 2.4, 'orange', null], [4, -9, 12, 3.6, 'orange', 'pale']]) {
      if (hypot(x - a, z - b) < r * 0.2 + 0.4 && y < t + 1) return 'pale';
      if (y > t && ball(x, y, z, a, t, b, r, r * 0.72)) return dot && y > t + 1 && chance(floor((x - a) / 2.4), floor((z - b) / 2.4), floor(y / 2.4)) > 0.74 ? dot : c;
    }
    return null;
  },
];

export const NATURE = {
  // a glass case with a lit lid, and a little landscape in it
  terrarium(x, y, z, turn = 0) {
    const a = abs(x), b = abs(z), m = max(a, b);
    if (y < 10) return y < 3 ? m < 20 ? 'body' : null : y > 5 && y < 6 && m > 18 ? m < 19 ? 'line' : null : m < 19 ? 'ink' : null;
    if (m >= 19 || y >= 49) return null;
    if (y > 45) return y < 46 && m < 15 ? 'whitelight' : 'ink';
    if (a > 17.5 && b > 17.5) return 'ink';
    if (m > 18) return 'glass';
    return m < 17.9 ? GARDENS[turn % 3](x, y - 10, z) : 'glass';
  },
  // a fountain of three basins, the water running over their edges
  fountain(x, y, z) {
    const q = hypot(x, z), o = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071);
    if (y < 10) {
      if (o >= 23.5) return null;
      if (o > 20.5) return y > 8.5 && o < 23 && o > 21 ? 'ink' : 'body';
      return y < 2 ? 'body' : y < 6 ? y > 5 && abs(q - 14) < 1.3 && abs(((atan2(z, x) / PI + 1) * 4) % 1 - 0.5) < 0.12 ? 'bluelight' : 'sky' : y < 7 ? 'water' : null;
    }
    for (const [h, r, t] of [[30, 13, 6], [46, 7.5, 4]]) {
      const w = r * Math.sqrt(max(0, 1 - ((h - y) / t) ** 2));
      if (y > h - t && y < h && q < w) return y > h - 2.4 && q < r - 1.6 ? y > h - 1.2 ? 'water' : 'sky' : y > h - 1 ? 'ink' : 'body';
      // eight threads of water from the edge down into the basin below
      const n = (atan2(z, x) / PI + 1) * 4, u = abs(n - floor(n) - 0.5) * PI / 4 * q;
      if (y < h && y > (h > 40 ? 28.5 : 7) && u < 1.1 && abs(q - r - 0.4 - (h - y) * 0.09) < 0.7) return 'water';
    }
    if (q < 3 + (y < 14 ? (14 - y) * 0.7 : 0) && y < 43) return abs(y - 20) < 1 ? 'ink' : 'body';
    if (y >= 44 && y < 58 && q < 1.8 - (y - 46) * 0.05) return 'water';
    return y > 54 && y < 59 && q < 3.2 - abs(y - 56.5) ? 'water' : null;
  },
};
