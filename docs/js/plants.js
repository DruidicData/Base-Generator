// Plant life, in LittleTiles detail (DETAIL-PLAN.md, section 24): pots and little trees, climbing and hanging plants, and what
// grows in lawns, beds and pools. They go with the theme. carving.js calls planPlants after everything but worn stone, so
// nothing here covers another detail. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR, OUT, GROUND } from './layout.js';
import { SIDES, depth, along, whole, dull } from './detail.js';
import { inks, inBlock } from './standing.js';
import { ball, limb } from './figures-parts.js';
import { bench, benchFor, windowBox, planter, cascade } from './furniture.js';
import { whole1 } from './works.js';

const { abs, hypot, max, min, floor, sqrt, sin, cos, atan2, PI } = Math;
// a number from 0 to 1 for a place, always the same one
const chance = (x, y, z) => { let n = floor(x) * 374761393 + floor(y) * 668265263 + floor(z) * 1274126177 | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- parts: x and z from the middle of the foot, y up from it, in sixteenths
const any = (...list) => {
  const l = list.flat(9).map(q => q.at ? (x, y, z) => x >= q.lo[0] && x <= q.hi[0] && y >= q.lo[1] && y <= q.hi[1] && z >= q.lo[2] && z <= q.hi[2] ? q.at(x, y, z) : null : q);
  return (x, y, z) => { for (const f of l) { const q = f(x, y, z); if (q) return q; } return null; };
};
const ring = (n, f) => Array.from({ length: n }, (_, i) => f(i, 2 * PI * i / n));
const moved = (f, dx, dz) => (x, y, z) => f(x - dx, y, z - dz);
// a clump of leaves; inks: most of it, and a little of the other two
const leaves = (cx, cy, cz, r, ry, inks, seed = 0) => (x, y, z) => { const d = hypot(x - cx, (y - cy) * r / ry, z - cz); if (d > r * 1.06) return null; const k = chance(x / 3 + 50 + seed, y / 3 + 50, z / 3 + 50); return d < r * (0.82 + k * 0.24) ? k < 0.22 ? inks[1] : k > 0.8 ? inks[2] : inks[0] : null; };
// a leaf that goes out at the angle a, l long, up and then over, w wide at its middle; ink may be a function of (how far along it, how far off its middle)
const blade = (a, l, y0, up, droop, w, ink, r0 = 0) => {
  const c = cos(a), s = sin(a);
  return (x, y, z) => {
    const u = x * c + z * s; if (u < r0 || u > l) return null;
    const v = abs(z * c - x * s), t = u / l, slope = (up - 2 * droop * t) / l;
    return abs(y - y0 - up * t + droop * t * t) < 0.6 * sqrt(1 + slope * slope) + 0.1 && v < w * max(0.25, sin(PI * min(1, t ** 0.75 * 0.96 + 0.04))) ? typeof ink === 'function' ? ink(t, v) : ink : null;
  };
};
// a fern's leaf, with a toothed edge
const frond = (a, l, y0, up, droop) => { const f = blade(a, l, y0, up, droop, 2.7, (t, v) => v < 0.6 ? 'green' : 'lime'), c = cos(a), s = sin(a); return (x, y, z) => abs(z * c - x * s) > 0.8 && floor(x * c + z * s) % 2 ? null : f(x, y, z); };
const stem = (x0, z0, x1, z1, y0, y1, ink) => (x, y, z) => { if (y < y0 || y > y1) return null; const t = ((y - y0) / (y1 - y0)) ** 2; return abs(x - x0 - (x1 - x0) * t) < 0.55 && abs(z - z0 - (z1 - z0) * t) < 0.55 ? ink : null; };

// ---- pots, 9 to 13 high, with earth in them
const round = (ink = 'copper') => (x, y, z) => { const r = hypot(x, z); return y > 10 ? null : y > 8 ? r < 6.4 && r > 4.6 ? ink : r < 4.6 && y < 9 ? 'brown' : null : r < 4 + y * 0.2 ? ink : null; };
const square = (ink = 'body', line = 'accent') => (x, y, z) => { const r = max(abs(x), abs(z)); return y > 10 || r > 6 ? null : r < 5 && y > 8 ? y > 9 ? null : 'brown' : r > 5 && y < 1 ? null : r > 5 && y > 6 && y < 8 ? line : ink; };
const urn = (ink = 'sand', line = 'blue') => (x, y, z) => { const r = hypot(x, z), R = y < 2 ? 4.5 : y < 3.5 ? 2.6 : y < 11 ? 3 + 3 * sin((y - 3) / 8 * PI * 0.8) : y < 13 ? 5 : 0; return r > R ? null : y > 11 && r < 3.6 ? y < 12 ? 'brown' : null : y > 6 && y < 8 ? line : ink; };

const GREEN = ['moss', 'lime', 'green'], PINK = ['pink', 'pale', 'rose'];
const cactus = (r, ribs) => (x, z) => { const q = hypot(x, z); return q < r ? q > r - 0.9 && sin(atan2(z, x) * ribs) > 0.5 ? 'lime' : 'moss' : null; };
const mushroom = (cx, cz, h, r, cap, seed) => (X, Y, Z) => {
  const q = hypot(X - cx, Z - cz), y = Y - h;
  if (y < 0) return q < 1 + r * 0.13 + (Y < 2 ? 0.8 : 0) ? 'pale' : null;
  if (y > r * 0.62 || q > r * sqrt(1 - (y / (r * 0.64)) ** 2)) return null;
  return y < 1 && q < r - 1.3 ? 'greenlight' : chance(X / 2.4 + seed, y / 2, Z / 2.4) > 0.82 ? 'pale' : cap;
};
const crystal = (cx, cz, h, light, ink, turn, y0 = 0) => any(stem(cx, cz, cx, cz, y0, h, 'moss'), ball(cx, h + 2, cz, 1.3, 2.6, 1.3, light),
  ring(6, (j, a) => moved(blade(a + turn, 4.6, h - 0.5, 6.4, 1.5, 1.5, t => t > 0.75 ? light : ink), cx, cz)), ring(3, (j, a) => moved(blade(a + turn + 0.5, 4.4, y0, 6, 3.4, 1, 'moss'), cx, cz)));
const tuft = (l, h, n, turn) => any(ring(n, (i, a) => {
  const g = a + turn, q = l * (i % 3 ? 1 : 0.45), H = h * (i % 3 ? 0.62 + i % 2 * 0.16 : 1);
  return [stem(cos(g) * 0.8, sin(g) * 0.8, cos(g) * q, sin(g) * q, 0, H, i % 2 ? 'moss' : 'lime'), i % 3 || h < 12 ? [] : ball(cos(g) * q, H + 1, sin(g) * q, 1, 2.2, 1, 'sand')];
}));
// ---- chorus: square stems with a knot at every joint, and a flower like an open box on each tip
const beam = (a, b) => { const lo = a.map((q, i) => min(q, b[i]) - 1.2), hi = a.map((q, i) => max(q, b[i]) + 1.2), k = [0, 1, 2].find(i => a[i] !== b[i]); return { lo, hi, at: (x, y, z) => abs([x, y, z][k] - a[k]) % 6 > 5 ? 'plum' : 'mauve' }; };
const knot = (X, Y, Z) => ({ lo: [X - 2.1, Y - 2.1, Z - 2.1], hi: [X + 2.1, Y + 2.1, Z + 2.1], at: () => 'plum' });
const bloom = (X, Y, Z, R) => (x, y, z) => {
  const a = abs(x - X), b = abs(z - Z), h = y - Y, r = max(a, b), t = min(a, b);
  if (h < 0 || h > 2 * R || r > R) return null;
  if (r < R - 1.5 && h > 1 && h < 2 * R - 1.4) return 'purplelight';
  if (h < 1) return r < R - 1 ? 'plum' : null;
  if (t > R - 1.6) return null;
  if (r > R - 1) return h < 2 * R - 1 ? t < 0.9 && h > 2 && h < 2 * R - 2 ? 'mauve' : 'pale' : null;
  return h > 2 * R - 1 ? r < 1 ? 'mauve' : 'pale' : null;
};

// ---------------------------------------------------------------- the plants: [blocks it takes to each side of its foot, blocks high, the shape]
// ---- giant flowers: a thick stalk, leaves as long as an arm, a cup of petals, and bells that hang from a bent stalk
const stalk = h => (x, y, z) => y < h && hypot(x - sin(y * 0.07), z) < 2.2 - y / h * 0.6 ? floor(y / 5) % 4 ? 'moss' : 'lime' : null;
const giantLeaves = y => ring(3, (i, a) => blade(a + 0.4, 21, y * (0.3 + i * 0.35), 16, 12, 4.4, (t, v) => v < 0.8 ? 'lime' : 'moss', 1));
const cup = (y0, h, ink, tip) => (x, y, z) => {
  const t = (y - y0) / h, q = hypot(x, z), w = abs(sin(atan2(z, x) * 3)), R = t < 0 ? 0 : 3 + 9 * sin(min(1, t * 1.1) * 1.9) ** 0.8;
  return t < 0 || t > 0.72 + 0.28 * w || q > R || q < R - 1.8 && t > 0.1 ? null : t > 0.6 + 0.2 * w ? tip : ink;
};
const bells = (ink, light, green) => any(limb([[0, 0, 0, 2], [-3, 26, 0, 1.8], [-1, 50, 0, 1.6], [6, 68, 0, 1.4], [14, 70, 0, 1.1]], green), ring(4, (i, a) => blade(a, 18, 0, 20, 14, 3.4, green)),
  [[14, 66, 0, 6.4], [2, 54, 8, 5.4], [-8, 44, -4, 5]].map(([a, b, c, r], i) => [i ? limb([[-1, b - 4, 0, 1], [a, b + 2, c, 0.9]], green) : [], (x, y, z) => { const t = b - y, q = hypot(x - a, z - c), g = abs(sin(atan2(z - c, x - a) * 2.5)), R = t < 0 || t > r * 1.9 + g * 2 ? 0 : r * (0.45 + 0.55 * min(1, t / r / 1.2)) + (t > r * 1.5 ? 1 : 0); return q < R && (q > R - 1.6 || t < 2) ? ink : q < 1.7 && t > 1 && t < r * 1.6 ? light : null; }]));
export const PLANTS = {
  // in pots
  balls: [0, 2, any(square('body', 'gold'), limb([[0, 8, 0, 1.1], [0, 30, 0, 1.1]], 'wood'), [[15, 5.6], [26, 4.2]].map(([h, r]) => ball(0, h, 0, r, r, r, (x, y, z) => chance(x / 2, y / 2, z / 2) > 0.8 ? 'lime' : 'moss')))],
  cone: [0, 2, any(round(), (x, y, z) => { if (y < 10 || y > 31 || hypot(x, z) > (31.5 - y) * 0.3 + 0.4) return null; const k = chance(x / 3 + 9, y / 3, z / 3 + 9), a = atan2(z, x) / 2 / PI * 9 + y / 7; return a - floor(a) < 0.25 ? 'lime' : k > 0.8 ? 'green' : 'moss'; })],
  broad: [0, 2, any(square(), [[0.3, 6, 25, 5], [1.7, 6.6, 20, 4.4], [2.9, 6, 27, 5], [4.2, 6.8, 18, 4.4], [5.4, 5.6, 22, 4.4], [0, 0, 30, 4]].map(([a, r, h, w]) => {
    const X = cos(a) * r * 0.55, Z = sin(a) * r * 0.55;
    return [stem(0, 0, X, Z, 9, h, 'lime'), (x, y, z) => { const u = (x - X) * cos(a) + (z - Z) * sin(a), v = abs((z - Z) * cos(a) - (x - X) * sin(a)); if (abs(y - h - 1 + max(0, u) * 0.55 - v * 0.25) > 0.75 || hypot(u, v * 1.15) > w) return null; return v < 0.55 ? 'lime' : v > 1.6 && floor(u + 20) % 3 === 0 ? null : 'moss'; }];
  }))],
  pricks: [0, 2, any(square('copper', 'pale'), (x, y, z) => {
    if (y > 8 && y < 27 - (hypot(x, z) > 1.8 ? 1 : 0)) { const q = cactus(3, 6)(x, z); if (q) return q; }
    for (const [k, a, b] of [[1, 15, 23], [-1, 12, 19]]) { const u = k * x; if (abs(z) < 1.4 && y > a && (y < a + 3 && u > 0 && u < 6 || y < b && u > 3.4 && u < 6)) return 'moss'; }
    return y > 26 && y < 28 && hypot(x, z) < 1.5 ? 'rose' : null;
  })],
  caps: [0, 2, any(urn('plum', 'gold'), [[0, 1, 22, 6.6, 'red'], [-2.6, -2.6, 15, 3.6, 'purple'], [3, -2, 13, 2.8, 'red']].map(([a, b, h, r, ink], i) => (x, y, z) => y < 11 ? null : mushroom(a, b, h, r, ink, i)(x, y, z)))],
  gems: [0, 2, any(square('body', 'accent'), crystal(-1.6, 1.2, 23, 'purplelight', 'purple', 0, 8), crystal(2, -2, 17, 'bluelight', 'sky', 0.5, 8))],
  aloe: [0, 2, any(urn('pale', 'accent'), ring(5, (i, a) => blade(a + 0.4, 3.6, 11, 13, 2.5, 1.2, t => t > 0.8 ? 'lime' : 'moss')), ring(8, (i, a) => blade(a, 7.4, 11, i % 2 ? 11 : 8, i % 2 ? 4 : 6, 1.3, t => t > 0.8 ? 'lime' : 'moss')))],
  palm: [1, 3, any(urn(), limb([[0, 11, 0, 1.7], [1.5, 22, 0, 1.3], [0, 34, 0, 1.2]], (x, y) => floor(y) % 3 ? 'wood' : 'brown'), ring(8, (i, a) => blade(a + 0.2, i % 2 ? 14 : 12, 34, i % 2 ? 6 : 11, i % 2 ? 17 : 15, 2.3, (t, v) => v < 0.5 ? 'lime' : 'moss')), ball(1.6, 32.6, 1.4, 1.2, 1.2, 1.2, 'brown'), ball(-1.4, 32.4, 1.2, 1.2, 1.2, 1.2, 'brown'))],
  cherry: [1, 3, any(square('ash', 'dark'), limb([[0, 8, 0, 1.8], [-1.4, 16, 0, 1.5], [1.2, 23, 0, 1.2], [6, 29, 1, 0.8]], 'brown'), limb([[-0.6, 18, 0, 1.1], [-6, 25, -2, 0.8]], 'brown'), limb([[1, 23, 0, 1], [-1, 30, 4, 0.7]], 'brown'), leaves(6.5, 32, 1, 5.6, 4, PINK, 3), leaves(-7, 28, -2, 5.4, 3.8, PINK, 5), leaves(-0.5, 36, 3, 6.6, 4.4, PINK, 9))],
  fern: [1, 2, any(round('ash'), ring(9, (i, a) => frond(a + 0.15, i % 2 ? 12.5 : 10.5, 9, i % 2 ? 24 : 29, i % 2 ? 21 : 19)))],
  papyrus: [1, 3, any(urn(), [[0, 0, 1, 1, 38], [-1, 1, -6, 3, 32], [1, -1, 5, -5, 34], [1, 1, 6, 5, 27], [-1, -1, -5, -6, 28]].map(([a, b, X, Z, h]) => [stem(a, b, X, Z, 11, h, 'lime'), ring(10, (i, g) => moved(blade(g + 0.1, i % 2 ? 4.6 : 3.8, h, i % 2 ? 4 : 5.4, i % 2 ? 4.6 : 3, 0.75, t => t > 0.8 ? 'sand' : i % 2 ? 'moss' : 'lime'), X, Z))]))],
  thorn: [1, 3, any(urn('dark', 'red'), limb([[0, 11, 0, 2], [1.6, 19, 0.6, 1.7], [-1, 27, -0.6, 1.4], [-4, 34, -1, 1], [-4, 39, 1, 0.8]], 'brown'), limb([[1.4, 19, 0.5, 1.4], [7, 25, 2, 1.1], [8, 32, 1, 0.8]], 'brown'), limb([[-0.6, 26, -0.5, 1.2], [3, 33, -4, 0.9], [2, 40, -5, 0.8]], 'brown'), limb([[-2, 30, -1, 1], [-8, 32, 3, 0.8], [-10, 37, 3, 0.8]], 'brown'), limb([[5, 23, 1.4, 0.9], [9, 24, -3, 0.8]], 'brown'),
    [[8, 33, 1], [-4, 40, 1], [2, 41, -5], [-10, 38, 3], [9.4, 23, -3]].map(q => ball(...q, 1.7, 1.9, 1.7, (x, y) => y > q[1] ? 'orangelight' : 'red')))],
  chorus: [1, 4, any([[0, 42, 0, 4], [11, 29, 0, 3], [-10, 39, 0, 3], [0, 26, 10, 3], [0, 36, -10, 3]].map(q => bloom(...q)), [[0, 19, 0], [0, 27, 0], [0, 23, 0], [0, 33, 0], [11, 19, 0], [-10, 27, 0], [0, 23, 10], [0, 33, -10]].map(q => knot(...q)),
    [[[0, 8, 0], [0, 42, 0]], [[0, 19, 0], [11, 19, 0]], [[11, 19, 0], [11, 29, 0]], [[0, 27, 0], [-10, 27, 0]], [[-10, 27, 0], [-10, 39, 0]], [[0, 23, 0], [0, 23, 10]], [[0, 23, 10], [0, 26, 10]], [[0, 33, 0], [0, 33, -10]], [[0, 33, -10], [0, 36, -10]], [[-10, 32, 0], [-10, 32, 6]]].map(q => beam(...q)), square('sand', 'mauve'))],
  // in the ground
  tall: [0, 2, tuft(7, 17, 11, 0)], tuft: [0, 1, tuft(6.5, 12, 8, 1)], short: [0, 1, tuft(4.5, 9, 9, 2)], bracken: [0, 1, any(ring(8, (i, a) => frond(a + 0.2, 7.9, 0, 17, 14)))],
  saguaro: [0, 2, (x, y, z) => {
    if (y < 29 - (hypot(x, z) > 2 ? 1 : 0)) { const q = cactus(3.1, 7)(x, z); if (q) return q; }
    for (const [s, a, b] of [[1, 12, 23], [-1, 8, 18]]) { const u = s * x; if (y > a && y < a + 4 && u > 0 && u < 6 && abs(z) < 1.9) return 'moss'; if (y > a && y < b) { const q = cactus(2, 5)(x - s * 5.9, z); if (q) return q; } }
    return y > 28 && y < 31 && hypot(x, z) < 1.6 ? 'pink' : null;
  }],
  barrel: [0, 1, (x, y, z) => cactus(4.8 * sqrt(max(0, 1 - ((y - 4) / 4.6) ** 2)), 8)(x, z) || (y > 7.6 && y < 9.8 && hypot(x, z) < 1.4 ? 'yellow' : null)],
  // giant flowers, 4 and 5 blocks high
  sunflower: [1, 5, any(stalk(62), giantLeaves(20), ring(14, (i, a) => blade(a, i % 2 ? 20 : 17, 62, i % 2 ? 9 : 14, i % 2 ? 9 : 8, 3.6, t => t > 0.75 ? 'orange' : 'yellow', 5)), (x, y, z) => { const q = hypot(x, z); return y > 60 && y < 67 - q * 0.35 && q < 8 ? y > 63 && (floor(atan2(z, x) * 5 + q) % 2) ? 'wood' : 'brown' : null; })],
  tulip: [1, 4, any(stalk(42), giantLeaves(16), cup(42, 20, 'red', 'orange'))], lotus: [1, 4, any(stalk(38), giantLeaves(12), cup(38, 18, 'sky', 'pale'), ball(0, 45, 0, 3, 5, 3, 'gold'))],
  bells: [1, 5, bells('lilac', 'whitelight', 'moss')], firebells: [1, 5, bells('red', 'orangelight', 'dark')], voidbells: [1, 5, bells('purple', 'purplelight', 'plum')],
  toadstools: [1, 2, any([[-5, -3, 20, 7, 'red'], [6, 5, 12, 4.8, 'purple'], [6, -7, 8, 3.4, 'red'], [-8, 8, 6, 2.8, 'purple']].map((q, i) => mushroom(...q, i)))],
  shards: [1, 2, any(crystal(-6.5, -3.5, 17, 'bluelight', 'sky', 0), crystal(4.5, 1.5, 23, 'purplelight', 'purple', 1), crystal(-3.5, 8.5, 12, 'purplelight', 'purple', 2))],
};

// ---------------------------------------------------------------- against a wall: u along it from the left, y up, d out from it
// ivy, w blocks wide (1 to 3) and h high; n: which of its shapes
function ivy(u, y, d, w, h, n) {
  if (d > 2) return null;
  let bark = null;
  for (let k = 0; k <= w; k++) {
    const top = 16 * h * (k === n % 2 ? 0.98 : 0.4 + 0.5 * chance(k, n, 3)), c = w < 2 ? 8 + (k ? 2.6 : -2.6) * sin(y * 0.15 + n) : 7.5 + k * (16 * w - 15) / w + 2.4 * sin(y * 0.16 + k + n) + sin(y * 0.4 + k);
    if (y > top) continue;
    if (d < 1 && abs(u - c) < 0.6) bark = 'brown';
    const g = floor(y / 4), size = 2.4 - y / top * 0.9;
    if (abs(u - c - (g % 2 ? 2.4 : -2.4)) + abs(y - g * 4 - 2) * 0.9 < size + 0.4) return chance(g, k + 3, n) > 0.6 ? 'lime' : chance(g, k, n + 5) > 0.7 ? 'green' : 'moss';
  }
  return bark;
}
// wisteria round a doorway w blocks wide and h high: twisted stems up both sides, leaves over the top, and flowers hanging from them.
// u from the doorway's middle
function wisteria(u, y, d, w, h) {
  if (d > 5) return null;
  const x = abs(u), half = 8 * w, top = 16 * h, sd = u > 0 ? 1 : 0, bump = 3 * sin(u * 0.21 + 2) + 1.6 * sin(u * 0.53), n = 4 * w - 1;
  const i = Math.round((u / (half + 5) + 1) * n / 2);
  for (const k of [i - 1, i, i + 1]) {
    if (k < 0 || k > n) continue;
    const c = (2 * k / n - 1) * (half + 5) + chance(k, w, 1) * 2 - 1, l = min(19, 7 + 9 * (abs(c) / half) ** 2 + 4 * chance(k, w, 2)), t = (top + 3 - y) / l;
    if (t < 0 || t > 1) continue;
    if (hypot(u - c, d - 2.2) < (t < 0.15 ? 1.2 : 2.3 * (1 - t) + 0.5)) return chance(u / 2, y / 2, k) > 0.72 ? 'pale' : t < 0.4 ? 'purple' : t < 0.75 ? 'lilac' : 'pale';
  }
  const hi = top + 12 + bump * 0.6, lo = top + 1 + bump * 0.5, side = half + 4 + 1.8 * sin(y * 0.19 + sd * 2);
  let thick = y > lo && y < hi && x < half + 9 + bump * 0.4 ? 3.6 * min(1, (y - lo) / 3, (hi - y) / 4, (half + 11 - x) / 5) : 0;
  if (y > 9 && y < top + 8) thick = max(thick, 3 * min(1, (1.5 + 3.6 * max(0, (y - 14) / top) + 1.2 * sin(y * 0.45 + sd) - abs(x - side)) / 1.6));
  if (thick > 0) {
    const g = floor(y / 3), s = u + 160 + g % 2 * 2, k = chance(s / 4, g, 7);
    if (d < thick - (abs(s % 4 - 2) > 1.2 && y - g * 3 < 1 ? 1 : 0) - (k < 0.25 ? 1 : 0)) return k > 0.72 ? 'lime' : k < 0.14 ? 'green' : 'moss';
  }
  for (const o of [0, PI]) if (y < top + 8 && hypot(x - half - 4.4 - 1.5 * sin(y * 0.26 + o + sd), d - 1.3 - 0.9 * cos(y * 0.26 + o + sd)) < 1.15) return o ? 'brown' : 'wood';
  return null;
}
// roots through the ceiling, 4 blocks wide: y down from it
function roots(u, y, d, n, inks) {
  for (let i = 0; i < 9; i++) {
    const l = 10 + chance(i, 2, n) * 21, t = y / l; if (t > 1) continue;
    const x = 5 + i * 6.8 + 2.6 * sin(t * 4 + i), z = 4 + chance(i, 1, n) * 8 + 1.6 * sin(t * 3 + i * 2);
    if (hypot(u - x, d - z) < 2.1 - t * 1.4) return inks[i % 3 ? 0 : 1];
    if (t > 0.25 && t < 0.7 && hypot(u - x - (i % 2 ? 1 : -1) * (t - 0.25) * l * 0.5, d - z) < 0.8) return inks[1];
  }
  return null;
}
// a basket of flowers on chains, 2 blocks high: y up from its foot
const basket = any((x, y, z) => { const Y = y - 13; if (Y < 0 || Y > 6) return null; const r = hypot(x, z), R = 2 + 4 * sqrt(Y / 6); return r > R ? null : r > R - 1.4 || Y < 1 ? (floor(y) + floor((atan2(z, x) + PI) * 3)) % 2 ? 'wood' : 'brown' : Y < 5 ? 'brown' : null; },
  [0.5, 2.594, 4.689].map(a => limb([[cos(a) * 5.4, 19, sin(a) * 5.4, 0.6], [0, 29, 0, 0.6]], 'gray')), limb([[0, 29, 0, 0.8], [0, 32, 0, 0.8]], 'gray'), leaves(0, 20, 0, 5.4, 3, ['moss', 'rose', 'lime'], 4), ring(6, (i, a) => blade(a + 0.3, 7.4, 19, 3, 11 + i % 3 * 4, 1.5, i % 2 ? 'lime' : 'moss', 3)));
// a glass tank of seedlings under a lamp, 3 blocks wide, 1 deep and 3 high
function tank(u, y, d) {
  const e = min(u - 1, 47 - u, d - 1, 15 - d);
  if (e < 0 || y > 42) return null;
  if (y < 10) return y > 6 && y < 8 && e < 1 ? 'accent' : 'body';
  if (y > 38) return 'body';
  if (y > 37) return e > 2 ? 'lamp' : 'body';
  if ((u < 3 || u > 45) && (d < 3 || d > 13) || e < 1 && y < 11) return 'body';
  if (e < 1) return 'glass';
  if (y < 14) return 'brown';
  const g = floor((u - 3) / 7), x = u - 6.5 - g * 7, z = d - 8, h = 5 + chance(g, 3, 1) * 13, v = y - 14;
  if (g > 5) return null;
  if (v < h && hypot(x, z) < 0.7) return 'lime';
  for (let k = 1; k * 3.4 < h; k++) { const a = k * 1.6 + g, q = abs(x * cos(a) + z * sin(a)); if (q < 3.3 && abs(z * cos(a) - x * sin(a)) < 1.1 && abs(v - k * 3.4 - q * 0.5) < 0.8) return k % 2 ? 'moss' : 'lime'; }
  return null;
}

// ---------------------------------------------------------------- beds and pools: u along, d across, y up
const FLOWERS = ['red', 'yellow', 'pale', 'purple'];
function flowerBed(u, y, d, n) {
  const e = min(u, 64 - u, d, 32 - d);
  if (e < 2) return y < 4 ? 'body' : null;
  if (y < 3) return 'brown';
  const g = floor(u / 5), r = floor(d / 5), k = chance(g + n, 1, r);
  if (g < 1 || r < 1 || g > 11 || r > 5) return null;
  const x = u - g * 5 - 2.5 - (k - 0.5) * 1.6, z = d - r * 5 - 2.5 - (chance(g, 2, r + n) - 0.5) * 1.6, h = 6 + floor(chance(g, 3, r + n) * 6), q = hypot(x, z);
  if (y > h) return y < h + 2 && q < 1.7 ? q < 0.75 ? 'gold' : FLOWERS[floor(u / 16 + k * 0.5 + n) % 4] : null;
  return q < 0.7 ? 'lime' : y < 6 && q < 2 && abs(x) < 0.7 ? 'moss' : null;
}
const hedge = (u, y, d) => { const z = abs(d - 8); return y > 14 || z > 5.4 || z > 4.4 && y > 13 ? null : chance(u / 2, y / 2, d / 2) > 0.86 ? 'lime' : 'moss'; };
// lily pads on the water; every other one has a flower
const pads = (n, petal) => (x, y, z) => {
  for (const [i, [a, b, r]] of [[-2.6, -1.8, 4.6], [4, 3.6, 3.4], [-3.6, 5, 2.6]].entries()) {
    if (i > n % 3) break;
    const q = hypot(x - a, z - b), g = atan2(z - b, x - a);
    if (y < 1 && q < r && abs(((g - i * 2 - n) / PI + 9) % 2 - 1) > 0.14) return q > r - 0.9 ? 'lime' : 'moss';
    if (!i && n % 2 && y > 1 && y < 5 && q < 2.6 && q > (y - 1) * 0.5 - 0.2 && abs(sin(g * 2.5)) > (y - 1) * 0.2) return q < 1 ? 'yellow' : petal;
  }
  return null;
};
const reeds = any([[-2, -3, 18, 0], [1.6, 0, 14, 1], [-3, 2.6, 11, 2], [4, -3.6, 12, 3]].map(([a, b, h, k]) => (x, y, z) => { const head = k < 3 && y > h - 6; return y < h && hypot(x - a - y * 0.05 * (k - 1), z - b) < (head ? 1.4 : 0.7) ? head ? 'brown' : 'lime' : null; }), ring(5, (i, a) => blade(a, 5, 0, 8, 6, 0.8, 'moss')));

// ---------------------------------------------------------------- what grows in each theme. room and door: in pots; wild: in lawns
// ---- what is sown in a courtyard's beds (yards.js), a block at a time
// flowers of a colour: five of them, each a stem with two leaves and a bloom; n: which of four ways they stand
const bedFlowers = (n, a, b) => any(...[[-4.5, -4], [4, -5], [0, 0.5], [-5, 4.5], [4.5, 4]].map(([x, z], i) => {
  const X = x + floor(chance(i, n, 5) * 3) - 1, Z = z + floor(chance(i, n, 6) * 3) - 1, h = 7 + floor(chance(i, n, 7) * 5), ink = i === 2 ? b : a;
  return (u, y, w) => { const p = abs(u - X), q = abs(w - Z); return y < h ? p < 0.6 && q < 0.6 || y > 2 && y < 4 && (i % 2 ? q < 0.6 && p < 2.6 : p < 0.6 && q < 2.6) ? 'moss' : null : y < h + 2 ? p < 1.6 && q < 1.6 ? ink : null : y < h + 3 && p < 0.6 && q < 0.6 ? 'gold' : null; };
}));
const CROPS = [
  // heads of lettuce, four to a block
  (x, y, z) => { const a = abs(abs(x) - 4), b = abs(abs(z) - 4), r = max(a, b), o = a + b; return y < 1 ? r < 1 ? 'moss' : null : y < 3 ? o < 4 && r < 3 ? 'moss' : null : y < 5 ? r < 3 && o < 4.6 && !(r < 1) ? 'lime' : r < 1 ? 'moss' : null : y < 6 && r < 1 ? 'lime' : null; },
  // tomatoes on a cane
  (x, y, z) => { const a = abs(x), b = abs(z); if (a < 0.6 && b < 0.6 && y < 15) return 'wood'; for (const [X, Y, Z] of [[3, 5, 1], [-3, 8, -1], [1, 11, 3], [-1, 4, -3], [2, 9, -3]]) if (abs(x - X) < 1.1 && abs(y - Y) < 1.1 && abs(z - Z) < 1.1) return 'red'; return y > 2 && y < 14 && (floor(y / 3) % 2 ? a < 3.6 && b < 1.6 : b < 3.6 && a < 1.6) ? 'moss' : null; },
  // corn in the ear
  (x, y, z) => { const a = abs(abs(x) - 4), b = abs(abs(z) - 4); return a < 0.6 && b < 0.6 && y < 9 ? 'lime' : y >= 9 && y < 14 && a < 1.1 && b < 1.1 ? 'yellow' : y > 3 && y < 7 && (y < 5 ? a < 2.6 && b < 0.6 : b < 2.6 && a < 0.6) ? 'moss' : null; },
];
export const KITS = [
  [/tomb world/i, { room: ['thorn'], door: ['gems'], wild: ['shards'], dry: true, sown: [['lilac', 'pale'], ['purple', 'lilac']], giant: ['voidbells'], roots: ['brown', 'wood'] }],
  [/tomb|temple/i, { room: ['palm', 'papyrus'], door: ['pricks', 'aloe'], wild: ['short', 'barrel', 'tall', 'saguaro'], dry: true, sown: [['sky', 'pale'], ['yellow', 'orange']], giant: ['lotus'], roots: ['brown', 'wood'], petal: 'sky' }],
  [/nether/i, { room: ['thorn'], door: ['caps'], wild: ['toadstools'], dry: true, sown: [['orange', 'yellow'], ['red', 'orange']], giant: ['firebells'], roots: ['plum', 'red'] }],
  [/end city/i, { room: ['chorus'], door: ['gems'], wild: ['shards'], dry: true, sown: [['purple', 'lilac'], ['lilac', 'pale']], giant: ['voidbells'] }],
  [/arcane|alchemist/i, { room: ['fern', 'cherry', 'caps'], door: ['gems', 'caps'], wild: ['toadstools', 'shards', 'bracken', 'tuft'], vine: true, basket: true, beds: true, giant: ['bells', 'voidbells', 'tulip'], petal: 'lilac' }],
  [/castle|keep|timber/i, { room: ['fern', 'cone', 'balls'], door: ['cone', 'balls'], wild: ['tall', 'tuft', 'bracken', 'short'], vine: true, ivy: true, basket: true, beds: true, petal: 'pink' }],
  [/steam|brass/i, { room: ['palm', 'fern', 'broad'], door: ['cone', 'broad'], wild: ['tall', 'tuft', 'short'], ivy: true, basket: true, beds: true, petal: 'pink' }],
  [/tidecaller/i, { room: ['palm', 'fern', 'broad'], door: ['broad', 'aloe'], wild: ['tall', 'tuft', 'short'], basket: true, beds: true, petal: 'pink' }],
  [/cityscape|utopia/i, { room: ['cherry', 'broad', 'fern', 'balls'], door: ['balls', 'cone', 'aloe'], wild: ['tall', 'tuft', 'short'], ivy: true, basket: true, beds: true, petal: 'pink' }],
  [/station|industrial|warehouse|bunker/i, { room: ['broad', 'aloe'], door: ['balls', 'aloe'], wild: ['tuft', 'short'], tank: true, petal: 'pale' }],
  [/brick foundry/i, { room: ['fern', 'broad'], door: ['cone', 'broad'], wild: ['tall', 'tuft', 'short'], ivy: true, petal: 'pink' }],
  [/modern factory/i, { room: ['cherry', 'broad'], door: ['balls', 'cone'], wild: ['tuft', 'short'], tank: true, beds: true, petal: 'pink' }],
  [/./, { room: ['broad', 'fern', 'aloe'], door: ['balls', 'cone'], wild: ['tall', 'tuft', 'short'], tank: true, beds: true, petal: 'pink' }],
];
// (a plain theme built as a tomb or a castle grows what that shape has)
export function kitFor(theme, style) {
  const own = KITS.find(q => q[0].test(theme || '')), old = /tomb|pyramid|necropolis/.test(style || '') ? 'tomb' : style === 'castle' ? 'castle' : '';
  return (own === KITS[KITS.length - 1] && old ? KITS.find(q => q[0].test(old)) : own || KITS[KITS.length - 1])[1];
}

// ---------------------------------------------------------------- where they go
export function planPlants({ model, thin, idx, cfg, palette, plans, roleBlock, onFloor, noLights, heightOf, v, p, is, add, has, inside, notes, W, L, stairWay }) {
  if (!cfg.potPlants && !cfg.wallPlants && !cfg.groundPlants && !cfg.windowBoxes && !cfg.benches && !cfg.moss && !cfg.giantFlowers && !notes.some(n => n.kind === 'sown')) return;
  const { storeys } = model, lit = !noLights, D = palette.detail, F = model.floorY | 0, kit = kitFor(cfg.preset, cfg.style), nth = (list, n) => list[n % list.length];
  // a number for a place, the same for its mirror images
  const roll = (x, z, y = 0) => { let h = Math.imul(min(x, W - 1 - x) + 1, 73856093) ^ Math.imul(min(z, L - 1 - z) + 1, 19349663) ^ Math.imul(y + 1, 83492791); h = Math.imul(h ^ h >>> 15, 2246822519); return (h ^ h >>> 13) >>> 0; };
  const mat = [palette.pillar, palette.frame, palette.base].find(dull) || D.black, stone = [palette.base, palette.pillar, palette.sidewalk].find(dull) || D.ash;
  const put = (grp, what, x, y, z, key, at, r, more) => {
    if (!inBlock(`plant|${key}`, at)) return;
    const accent = [roleBlock('accent', r), palette.accent].find(q => dull(q) && !is(q, mat)) || D.white;
    add(x, y, z, grp, what, `plant|${key}|${lit}`, m => { const k = inks(m, lit); return more?.sits ? whole1('chair', at)(k) : { at: (a, b, c) => k[at(a, b, c)] || null }; }, { air: true, mat, ink: D.ash, tints: [accent, accent], line: roleBlock('bar', r) || accent, ...more });
  };
  const empty = (x, z, y0, y1) => { for (let y = y0; y <= y1; y++) if (!inside(x, y, z) || v(x, y, z) || has(x, y, z)) return false; return true; };
  // (ground that gives light stays uncovered)
  const ground = (x, y, z) => { const q = p(x, y, z); return whole(q) && !q.glow && !(q.light > 0); };
  const grow = (grp, what, name, x, y, z, turn, r, more) => {
    const [R, h, f] = PLANTS[name], t = turn % 4;
    for (let b = 0; b < h; b++) for (let c = -R; c <= R; c++) for (let a = -R; a <= R; a++) put(grp, what, x + a, y + b, z + c, `${name}|${t}|${a}|${b}|${c}`, (e, g, i) => { const X = 16 * a + e - 7.5, Z = 16 * c + i - 7.5, [q, w] = t === 0 ? [X, Z] : t === 1 ? [Z, -X] : t === 2 ? [-X, -Z] : [-Z, X]; return f(q, 16 * b + g + 0.5, w); }, r, more);
  };
  // a picture n blocks long on the cells of a row, h high, at(along, up, out from the wall)
  const row = (grp, what, s, cells, y, h, key, at, r, more) => cells.forEach(([x, z], c) => { for (let b = 0; b < h; b++) put(grp, what, x, y + b, z, `${key}|${s}|${c}|${b}`, (e, f, g) => at(16 * c + (s === 'S' || s === 'W' ? along(s, e, g) : 15 - along(s, e, g)) + 0.5, 16 * b + f + 0.5, 15 - depth(s, e, g) + 0.5), r, more); });

  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], Y = st.y, T = P.T, sid = (x, z) => T(x, z) === FLOOR ? P.SID(x, z) : -1;
    // (by a doorway, or in the way on or off a flight of stairs)
    const doorBy = (x, z, n) => { if (stairWay(x, z, Y)) return true; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (T(x + a, z + b) === DOOR) return true; return false; };
    const rooms = P.spaces.map((sp, r) => ({ r, sp })).filter(({ sp }) => sp && sp.box && sp.kind !== 'corridor' && !sp.bridge);
    // (a room's number, the same for rooms that mirror each other)
    const off = sp => [abs(sp.box.z0 + sp.box.z1 - L + 1), abs(sp.box.x0 + sp.box.x1 - W + 1)], places = [...new Set(rooms.map(({ sp }) => off(sp)).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(String))], numberOf = sp => places.indexOf(String(off(sp))) + 2 * k;
    for (const { r, sp } of rooms) {
      const { x0, z0, x1, z1 } = sp.box, w = x1 - x0 + 1, l = z1 - z0 + 1, n = numberOf(sp), top = Y + heightOf(k, sp), hub = sp.kind === 'hub';
      if (w < 5 || l < 5) continue;
      // standing room: the plant's own blocks, on a whole floor, and a clear way round it wherever there is no wall or pillar
      const stands = (x, z, R, h) => {
        if (doorBy(x, z, R + 2)) return false;
        for (let b = -R - 1; b <= R + 1; b++) for (let a = -R - 1; a <= R + 1; a++) { const edge = max(abs(a), abs(b)) > R, own = sid(x + a, z + b) === r; if (!edge && stairWay(x + a, z + b, Y)) return false; if (edge && (T(x + a, z + b) === WALL || own && dull(p(x + a, Y + 1, z + b)))) continue; if (!own || !(a || b ? v(x + a, Y, z + b) : ground(x, Y, z)) || !empty(x + a, z + b, Y + 1, edge ? Y + 2 : Y + h)) return false; }
        return true;
      };
      const cx = x0 + x1 - W + 1, cz = z0 + z1 - L + 1, sideX = abs(cx) * l >= abs(cz) * w;
      // (beside the corner, where a pillar stands in it)
      const near = R => [[R, R], ...[1, 2, 3].flatMap(i => [[R, R + i], [R + i, R]])];
      // the corners away from the plot's middle; all four of the core
      const corners = [0, 1].flatMap(a => [0, 1].map(b => [a, b])).filter(([a, b]) => abs(cx) + abs(cz) < 3 || (sideX ? (cx > 0) === !!a : (cz > 0) === !!b));
      let pots = 0;
      // ---- pots, in two rooms of three; in a small room only a small plant
      if (cfg.potPlants && (hub || n % 3 < 2)) for (const [a, b] of corners) {
        const at = (i, j) => [a ? x1 - i : x0 + i, b ? z1 - j : z0 + j], [ex, ez] = at(0, 0), m = n + (sideX ? abs(2 * ez - L + 1) > abs(cz) : abs(2 * ex - W + 1) > abs(cx));
        for (let i = 0; i < kit.room.length + kit.door.length; i++) {
          const name = i < kit.room.length ? nth(kit.room, m + i) : kit.door[i - kit.room.length], [R, h] = PLANTS[name], q = R && min(w, l) < 8 || top - Y < h + 1 ? null : near(R).map(c => at(...c)).find(c => stands(...c, R, h));
          if (!q) continue;
          grow('pots', 'Potted plant', name, q[0], Y + 1, q[1], 2 * a + b, r); pots++;
          break;
        }
      }
      // a run of n free blocks along one of the room's walls, the nearest to its middle: [side out of the wall, its cells from the left]
      const wall = (len, y0, y1, open) => {
        const found = [];
        for (const [s, dx, dz] of SIDES) {
          const line = dx ? Array.from({ length: l }, (_, i) => [dx > 0 ? x0 : x1, z0 + i]) : Array.from({ length: w }, (_, i) => [x0 + i, dz > 0 ? z0 : z1]), list = s === 'S' || s === 'W' ? line : line.reverse();
          for (let i = 0; i + len <= list.length; i++) {
            const cells = list.slice(i, i + len);
            if (cells.every(([x, z]) => T(x - dx, z - dz) === WALL && sid(x, z) === r && empty(x, z, y0, y1) && open(x, z, dx, dz))) found.push({ s, cells, rank: list.length * 0.2 - abs(2 * i + len - list.length) + (abs(cells[0][0] + cells[len - 1][0] - W + 1) + abs(cells[0][1] + cells[len - 1][1] - L + 1)) * 0.001 });
          }
        }
        return found.reduce((a, q) => !a || q.rank > a.rank ? q : a, null);
      };
      // ---- a tank of seedlings, in one of the other rooms
      if (cfg.potPlants && kit.tank && !hub && n % 3 === 2 && min(w, l) > 6 && top - Y > 3) {
        const q = wall(3, Y + 1, Y + 3, (x, z, dx, dz) => ground(x, Y, z) && !doorBy(x, z, 2) && [1, 2].every(i => sid(x + dx * i, z + dz * i) === r && empty(x + dx * i, z + dz * i, Y + 1, Y + 2)));
        if (q) row('pots', 'Seedling tank', q.s, q.cells, Y + 1, 3, 'tank', tank, r);
      }
      if (!cfg.wallPlants || top - Y < 5) continue;
      const roofed = (x, z) => whole(p(x, top + 1, z)) && !has(x, top + 1, z);
      // ---- roots from the ceiling, in two rooms of three
      if (kit.roots && n % 3 !== 1 && max(w, l) > 5) {
        // (by the corners, in from the walls: a sloping ceiling edge may be in the way there)
        for (const [i, [a, b]] of corners.slice(0, hub ? 2 : 1).entries()) for (const e of [1, 2, 3]) {
          const ew = w >= l, cells = [1, 2, 3, 4].map(j => ew ? [a ? x1 - j : x0 + j, b ? z1 - e : z0 + e] : [a ? x1 - e : x0 + e, b ? z1 - j : z0 + j]), m = (n + i) % 4;
          if (!cells.every(([x, z]) => sid(x, z) === r && roofed(x, z) && empty(x, z, top - 1, top))) continue;
          row('climb', 'Roots', ew ? 'S' : 'W', cells.sort((g, h) => g[0] - h[0] || g[1] - h[1]), top - 1, 2, `roots|${m}|${kit.roots}`, (u, y, d) => roots(u, 32 - y, d, m, kit.roots), r);
          break;
        }
      }
      // ---- hanging baskets, by the corners of the rooms with no pots, and of the core
      if (kit.basket && !pots && min(w, l) > 6) for (const [a, b] of corners) for (const i of [1, 3]) {
        const x = a ? x1 - i : x0 + i, z = b ? z1 - i : z0 + i;
        if (sid(x, z) !== r || !roofed(x, z) || !empty(x, z, top - 1, top)) continue;
        for (const y of [0, 1]) put('climb', 'Hanging basket', x, top - 1 + y, z, `basket|${y}`, (e, f, g) => basket(e - 7.5, 16 * y + f + 0.5, g - 7.5), r);
        break;
      }
    }

    // ---- flowers in boxes: under the windows outside, and in long planters inside, along the railings of a floor that is open to the one below
    if (cfg.windowBoxes && !kit.dry) {
      const within = (x, z) => k === 0 && !!notes.yard && notes.yard[x + W * z] > 0, pane = (x, y, z) => T(x, z) === WALL && inside(x, y, z) && !!((p(x, y, z)?.flags | 0) & 1), D2 = palette.detail.wood || mat;
      for (const [s, dx, dz] of SIDES) for (let c = 0; c < (dx ? W : L); c++) for (let u = 0; u < (dx ? L : W); u++) for (let y = Y + 2; y < Y + 6; y++) {
        const at = i => dx ? [c, i] : [i, c], N = dx ? L : W, sill = i => { if (i < 0 || i >= N) return false; const [a, b] = at(i); return pane(a, y, b) && !pane(a, y - 1, b) && whole(p(a, y - 1, b)) && (a + dx < 0 || a + dx >= W || b + dz < 0 || b + dz >= L ? false : T(a + dx, b + dz) === OUT || within(a + dx, b + dz)) && empty(a + dx, b + dz, y - 1, y); };
        if (!sill(u) || sill(u - 1)) continue;
        let n = 1; while (sill(u + n)) n++;
        // (long ones in parts of up to 4; windows one block wide have a box each, every other one where they stand close)
        const parts = Math.ceil(n / 4), all = Array.from({ length: n }, (_, i) => at(u + i));
        for (let i = 0; i < parts; i++) {
          const cells = all.slice(Math.round(i * n / parts), Math.round((i + 1) * n / parts));
          row('boxes', 'Window box', s, (s === 'S' || s === 'W' ? cells : cells.slice().reverse()).map(([a, b]) => [a + dx, b + dz]), y - 1, 2, `box|${cells.length}|${!!(kit.vine || kit.ivy)}`, (a, b, d) => windowBox(a, b, d, cells.length, 'wood', !!(kit.vine || kit.ivy)), null, { outside: true, mat });
        }
        u += n - 1;
      }
      const rail = (x, z) => sid(x, z) >= 0 && palette.rail && is(palette.rail, p(x, Y + 1, z));
      for (const [s, dx, dz] of SIDES) for (let c = 0; c < (dx ? W : L); c++) for (let u = 0; u < (dx ? L : W); u++) {
        const at = i => dx ? [c, i] : [i, c], N = dx ? L : W, ok = i => { if (i < 0 || i >= N) return false; const [a, b] = at(i), r = sid(a + dx, b + dz); return rail(a, b) && r >= 0 && !rail(a + dx, b + dz) && ground(a + dx, Y, b + dz) && empty(a + dx, b + dz, Y + 1, Y + 2) && !doorBy(a + dx, b + dz, 2) && [2, 3].every(j => sid(a + dx * j, b + dz * j) >= 0 && empty(a + dx * j, b + dz * j, Y + 1, Y + 2)); };
        if (!ok(u)) continue;
        let n = 1; while (ok(u + n)) n++;
        // (3 long, with 2 between, from the middle out)
        const many = floor((n + 2) / 5), left = (n - many * 5 + 2) / 2;
        for (let i = 0; i < many; i++) { const a = 5 * i + (2 * i < many - 1 ? floor(left) : 2 * i === many - 1 ? floor(left) : Math.ceil(left)), cells = [0, 1, 2].map(j => at(u + a + j)); row('boxes', 'Planter', s, (s === 'S' || s === 'W' ? cells : cells.slice().reverse()).map(([e, f]) => [e + dx, f + dz]), Y + 1, 1, 'planter', (e, f, d) => planter(e, f, d, 3, 'body', 'accent'), sid(cells[0][0] + dx, cells[0][1] + dz));
          // (on the other side of the railing, where a floor is open to the one below, they hang over its edge)
          const over = cells.map(([e, f]) => [e - dx, f - dz]);
          if (k && over.every(([e, f]) => sid(e, f) < 0 && T(e, f) !== WALL && empty(e, f, Y - 6, Y + 1)) && cells.every(([e, f]) => whole(p(e, Y, f)))) row('boxes', 'Hanging garden', { S: 'N', N: 'S', E: 'W', W: 'E' }[s], (s === 'N' || s === 'E' ? over : over.slice().reverse()), Y - 2, 3, 'cascade', (e, f, d) => cascade(e, 48 - f, d, 3), null); }
        u += n - 1;
      }
    }

    // ---- outside, from here on: at the ground floor's walls and doors
    if (Y !== F) return;
    // (a courtyard with a way in, yards.js, is planted as the ground outside is)
    const yard = notes.yard, within = (x, z) => !!yard && x >= 0 && z >= 0 && x < W && z < L && yard[x + W * z] > 0, open0 = (x, z) => T(x, z) === OUT || within(x, z);
    const map = notes.ground, on = (x, z) => within(x, z) ? yard[x + W * z] : x >= 0 && z >= 0 && x < W && z < L && T(x, z) === OUT ? map ? map[x + W * z] : /^minecraft:grass$/.test(p(x, F, z)?.id) ? GROUND.GREEN : 0 : 0;
    const firm = (x, z) => open0(x, z) && inside(x, F + 1, z) && ![GROUND.MOAT, GROUND.ROAD, GROUND.LINE].includes(on(x, z)) && ground(x, F, z);
    const doorways = [];
    for (const [s, dx, dz] of SIDES) for (let c = 0; c < (dx ? W : L); c++) {
      const at = u => dx ? [c, u] : [u, c], N = dx ? L : W, open = u => u < N && T(...at(u)) === DOOR && open0(at(u)[0] + dx, at(u)[1] + dz);
      for (let u = 0; u < N; u++) if (open(u)) { let e = u; while (open(e + 1)) e++; let h = 0; while (h < 9 && !v(at(u)[0], F + 1 + h, at(u)[1])) h++; doorways.push({ s, dx, dz, at, u, w: e - u + 1, h }); u = e; }
    }
    const outside = { outside: true };
    // ---- wisteria, round every other way in (it may grow over a line of light, but not over a sign or a crest)
    const covered = (x, y, z) => has(x, y, z) && /^(name|signs|guide|crests|keys)$/.test(thin.get(idx(x, y, z)).grp);
    if (cfg.wallPlants && kit.vine) for (const { s, dx, dz, at, u, w, h } of doorways) {
      if (w > 5 || h < 3 || h > 6 || doorways.length > 2 && roll(...at(u + (w >> 1))) % 2) continue;
      const cells = Array.from({ length: w + 2 }, (_, i) => at(u - 1 + i)), list = s === 'S' || s === 'W' ? cells : cells.slice().reverse();
      const clear = cells.every(([x, z], i) => { const jamb = i === 0 || i === w + 1; for (let y = 0; y <= h; y++) if ((jamb || y === h) && (!dull(p(x, F + 1 + y, z)) || covered(x, F + 1 + y, z))) return false; return T(x + dx, z + dz) === OUT && empty(x + dx, z + dz, F + 1, F + 1 + h) && (!jamb || firm(x + dx, z + dz) || on(x + dx, z + dz) === GROUND.PATH); });
      if (clear) row('climb', 'Climbing plant', s, list.map(([x, z]) => [x + dx, z + dz]), F + 1, h + 1, `wisteria|${w}|${h}`, (a, y, d) => wisteria(a - 8 * (w + 2), y, d, w, h), null, outside);
    }
    // ---- a pair of pots either side of each way in
    if (cfg.potPlants) for (const { dx, dz, at, u, w } of doorways) {
      if (doorways.length > 8 && roll(...at(u + (w >> 1)), 5) % 2) continue;
      const name = nth(kit.door, roll(...at(u + (w >> 1))) >>> 3), h = PLANTS[name][1];
      for (const i of [1, 2]) {
        const two = [u - i, u + w - 1 + i].map(at);
        if (!two.every(([x, z]) => T(x, z) === WALL && firm(x + dx, z + dz) && empty(x + dx, z + dz, F + 1, F + h))) continue;
        two.forEach(([x, z], j) => grow('pots', 'Potted plant', name, x + dx, F + 1, z + dz, j, null, outside));
        break;
      }
    }
    // ---- ivy here and there on the outside walls, 1 to 3 blocks wide, where they are plain
    if (cfg.wallPlants && kit.ivy) for (const [s, dx, dz] of SIDES) for (let c = 0; c < (dx ? W : L); c++) for (let u = 1; u < (dx ? L : W) - 1; u++) {
      const at = i => dx ? [c, i] : [i, c], [x, z] = at(u);
      if (T(x, z) !== WALL || T(x + dx, z + dz) !== OUT) continue;
      const q = roll(x, z); if (q % 12) continue;
      const high = i => { const [a, b] = at(u + i); let h = 0; if (T(a, b) === WALL && firm(a + dx, b + dz) && !doorBy(a, b, 1)) while (h < 5 && dull(p(a, F + 1 + h, b)) && !has(a, F + 1 + h, b) && empty(a + dx, b + dz, F + 1 + h, F + 1 + h)) h++; return h; };
      const wide = [[-1, 0, 1], 2 * u < (dx ? L : W) ? [0, 1] : [-1, 0], [0]].find(list => list.every(i => high(i) > 2));
      if (!wide) continue;
      const cells = wide.map(i => at(u + i)), h = min(...wide.map(high));
      const n = (q >>> 8) % 4, tall = min(h, 3 + (q >>> 12) % 3);
      row('climb', 'Climbing plant', s, (s === 'S' || s === 'W' ? cells : cells.reverse()).map(([a, b]) => [a + dx, b + dz]), F + 1, tall, `ivy|${cells.length}|${tall}|${n}`, (a, y, d) => ivy(a, y, d, cells.length, tall, n), null, outside);
    }
    // ---- benches: with their backs to the walls of courtyards, and in the lawns beside paths, looking out over them
    if (cfg.benches) {
      // (only the bench itself needs a whole block under it: a trodden path is lower)
      const walk = (x, z) => open0(x, z) && !!v(x, F, z) && ![GROUND.MOAT, GROUND.ROAD, GROUND.LINE].includes(on(x, z)) && !/water/.test(p(x, F, z)?.id || '') && empty(x, z, F + 1, F + 2);
      const style = benchFor(cfg.preset), sat = [], way = q => [GROUND.PATH, GROUND.WALK, GROUND.PLAZA].includes(q), list = [];
      for (const [s, dx, dz] of SIDES) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        const cells = [-1, 0, 1].map(i => dx ? [x, z + i] : [x + i, z]);
        if (!cells.every(([a, b]) => firm(a, b) && empty(a, b, F + 1, F + 1) && !doorBy(a, b, 2) && (within(x, z) ? [1] : [1, 2]).every(i => walk(a + i * dx, b + i * dz)))) continue;       // (a courtyard's walk is 2 wide)
        const wall = cells.every(([a, b]) => T(a - dx, b - dz) === WALL) && (within(x, z) || way(on(x, z))), lawns = cells.every(([a, b]) => on(a, b) === GROUND.GREEN && way(on(a + dx, b + dz)));
        if (!wall && !lawns) continue;
        // (the farther along from a corner the better; the same for mirror images)
        let room = 0; while (room < 9 && [-1, 1].every(i => { const e = i * (2 + room), a = dx ? x : x + e, b = dx ? z + e : z; return firm(a, b) && empty(a, b, F + 1, F + 1); })) room++;
        list.push({ s, dx, dz, x, z, cells, rank: (wall ? 20 : 0) + room, tie: roll(x, z, 6) });
      }
      for (const q of list.sort((a, b) => b.rank - a.rank || a.tie - b.tie)) {
        if (sat.some(([a, b]) => max(abs(a - q.x), abs(b - q.z)) < 10) || !q.cells.every(([a, b]) => empty(a, b, F + 1, F + 1))) continue;
        sat.push([q.x, q.z]);
        row('benches', 'Bench', q.s, q.s === 'S' || q.s === 'W' ? q.cells : q.cells.slice().reverse(), F + 1, 1, `bench|${style}${cfg.chairs ? '|works' : ''}`, (u, y, d) => bench(u, y, d, style), null, { ...outside, sits: !!cfg.chairs });
      }
    }
    // ---- leaves on the ground under the trees
    if (cfg.moss) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!open0(x, z) || !ground(x, F, z) || !empty(x, z, F + 1, F + 1)) continue;
      const q = roll(x, z, 8), tree = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { for (let y = 2; y < 9; y++) if (inside(x + a, F + y, z + b) && /leaves/.test(p(x + a, F + y, z + b)?.id || '')) return true; return false; });
      if (!tree || q % 3 === 0) continue;
      const n = (q >>> 5) % 5;
      put('fallen', 'Fallen leaves', x, F + 1, z, `fallen|${n}`, (e, f, g) => { if (f) return null; for (let i = 0; i < 7; i++) { const a = 1.5 + chance(i, n, 1) * 13, b = 1.5 + chance(i, n, 2) * 13, t = chance(i, n, 3) * PI, X = (e + 0.5 - a) * cos(t) + (g + 0.5 - b) * sin(t), Z = (g + 0.5 - b) * cos(t) - (e + 0.5 - a) * sin(t); if (abs(X) / 2 + abs(Z) / 1.1 < 1) return ['lime', 'moss', 'yellow', 'orange'][(i + n) % 4]; } return null; }, null, outside);
    }
    // ---- flower beds and hedges in the lawns, along paths, sidewalks and walls
    const lawn = (x, z, h) => (on(x, z) === GROUND.GREEN || kit.dry && on(x, z) === GROUND.YARD) && firm(x, z) && empty(x, z, F + 1, F + h), beds = [];
    const by = (x, z) => T(x, z) === WALL || [GROUND.PATH, GROUND.WALK, GROUND.PLAZA].includes(on(x, z));
    // ---- giant flowers in the lawns, apart from each other
    if (cfg.giantFlowers) {
      const list = [], far = [];
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) { if (on(x, z) !== GROUND.GREEN && !(kit.dry && on(x, z) === GROUND.YARD)) continue; const q = roll(x, z, 9); if (q % 11 === 0) list.push([q, x, z]); }
      for (const [q, x, z] of list.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1])) {
        const name = nth(kit.giant || ['sunflower', 'tulip', 'bells'], q >>> 8), h = PLANTS[name][1];
        if (far.some(([a, b]) => max(abs(a - x), abs(b - z)) < 12) || doorBy(x, z, 3)) continue;
        let ok = true; for (let b = -1; b <= 1 && ok; b++) for (let a = -1; a <= 1 && ok; a++) ok = lawn(x + a, z + b, h);
        if (!ok) continue;
        far.push([x, z]); grow('beds', 'Giant flower', name, x, F + 1, z, q >>> 11, null, outside);
      }
    }
    // ---- what grows in the beds of a courtyard: flowers, in rows of a colour, and crops
    const colours = kit.sown || [['red', 'pale'], ['yellow', 'orange'], ['lilac', 'pale'], ['pale', 'yellow']];
    for (const n of notes) if (n.kind === 'sown' && n.what === 'giant') { const q = roll(n.x, n.z, 9); grow('beds', 'Giant flower', nth(kit.giant || ['sunflower', 'tulip', 'bells'], q >>> 8), n.x, n.y, n.z, q >>> 11, null, outside); }
    else if (n.kind === 'sown' && (n.what === 'post' || n.what === 'lamp') && empty(n.x, n.z, n.y, n.y)) {
      // (the lamp over a row of crops: a tube in a hood, on a thin post at each end)
      const [axis, end] = n.which.split('|'), E = +end || 0;
      put('beds', 'Growing lamp', n.x, n.y, n.z, `grow|${n.what}|${n.which}`, (e, g, i) => {
        const u = (axis === 'x' ? e : i) - 7.5, w = abs((axis === 'x' ? i : e) - 7.5);
        if (n.what === 'post') return abs(u) < 2 && w < 2 ? 'body' : null;
        if (E && u * E > 2) return null;
        return g > 6 && g < 9 ? w < 4 ? 'body' : null : g > 4 && g < 7 && w < 2 && !(E && u * E > -2) ? 'line' : E && g < 7 && abs(u) < 2 && w < 2 ? 'body' : null;
      }, null, outside);
    }
    else if (n.kind === 'sown' && empty(n.x, n.z, n.y, n.y) && ground(n.x, n.y - 1, n.z)) {
      const q = roll(n.x, n.z, 12) >>> 4, [a, b] = nth(colours, n.which), f = n.what === 'crop' ? CROPS[n.which % CROPS.length] : bedFlowers(q % 4, a, b);
      put('beds', n.what === 'crop' ? 'Crop' : 'Flowers', n.x, n.y, n.z, n.what === 'crop' ? `crop|${n.which % CROPS.length}` : `flowers|${q % 4}|${a}|${b}`, (e, g, i) => f(e - 7.5, g + 0.5, i - 7.5), null, outside);
    }
    if (!cfg.groundPlants) return;
    if (kit.beds) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) for (const ew of [true, false]) {
      const q = roll(x, z, ew ? 1 : 2); if (q % 9) continue;
      const kind = (q >>> 6) % 2, deep = kind ? 1 : 2, way = [2 * x >= W ? -1 : 1, 2 * z >= L ? -1 : 1];      // (from the corner outside, so that mirrored plots match)
      const cells = Array.from({ length: deep }, (_, b) => Array.from({ length: 4 }, (_, a) => ew ? [x + a * way[0], z + b * way[1]] : [x + b * way[0], z + a * way[1]]));
      if (!cells.flat().every(([a, b]) => lawn(a, b, 2) && !doorBy(a, b, 2))) continue;
      const edge = d => cells[d < 0 ? 0 : deep - 1].every(([a, b]) => ew ? by(a, b + d * way[1]) : by(a + d * way[0], b));
      if (!edge(-1) && !edge(1) || beds.some(([a, b]) => max(abs(a - x), abs(b - z)) < 9)) continue;
      beds.push([x, z]);
      const xs = cells.flat().map(c => c[0]), zs = cells.flat().map(c => c[1]), X0 = min(...xs), Z0 = min(...zs), n = (q >>> 9) % 3;
      for (const [a, b] of cells.flat()) put('beds', kind ? 'Hedge' : 'Flower bed', a, F + 1, b, `${kind ? 'hedge' : `bed|${n}`}|${ew}|${a - X0}|${b - Z0}`, (e, f, g) => { const X = 16 * (a - X0) + e + 0.5, Z = 16 * (b - Z0) + g + 0.5, [i, j] = ew ? [X, Z] : [Z, X]; return kind ? hedge(i, f + 0.5, j) : flowerBed(i, f + 0.5, j, n); }, null, { ...outside, mat: stone });
    }
    // ---- grass, ferns and what else grows wild
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const q = roll(x, z, 3); if (q % (kit.dry ? 70 : 26)) continue;
      const name = nth(kit.wild, q >>> 7), [R, h] = PLANTS[name]; let ok = !doorBy(x, z, R + 1);
      for (let b = -R; b <= R && ok; b++) for (let a = -R; a <= R && ok; a++) ok = lawn(x + a, z + b, h);
      if (ok) grow('beds', 'Garden plant', name, x, F + 1, z, q >>> 11, null, outside);
    }
    // ---- lily pads and reeds in the pools
    if (kit.petal && cfg.groundPlants) for (const { cells } of notes.filter(n => n.kind === 'water')) {
      const wet = new Set(cells.map(([x, z]) => x + W * z));
      for (const [x, z] of cells) {
        if (!/water/.test(p(x, F, z)?.id || '') || !empty(x, z, F + 1, F + 2)) continue;
        const q = roll(x, z, 4), edges = SIDES.filter(([, dx, dz]) => !wet.has(x + dx + W * (z + dz))).length;
        if (edges > 1 || edges && q % 9 === 0) for (const y of [0, 1]) put('beds', 'Water plant', x, F + 1 + y, z, `reeds|${y}`, (e, f, g) => reeds(e - 7.5, 16 * y + f + 0.5, g - 7.5), null, outside);
        else if (q % 7 === 0) put('beds', 'Water plant', x, F + 1, z, `pads|${(q >>> 5) % 6}|${kit.petal}`, (e, f, g) => pads((q >>> 5) % 6, kit.petal)(e - 7.5, f + 0.5, g - 7.5), null, outside);
      }
    }
  });
}
