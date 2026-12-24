// Centrepieces: gems and art, modelled from rounded parts (figures-parts.js). Plain JavaScript, no browser APIs.
import { plinth, turned, chance } from './figures.js';
import { ball, limb, block, both, figure } from './figures-parts.js';
import { spread } from './figures-space.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI } = Math;
const round = (x, y, z) => plinth(x, y, z), small = (x, y, z) => plinth(x, y, z, 19.5);
const at = (fn, r = 24, y0 = 9, y1 = 64) => block(-r, r, y0, y1, -r, r, fn);
const S3 = Math.sqrt(3) / 2;
// a six-sided crystal from one point to another, w wide, with a pointed end (or two); its sides take turns in `inks`
const gem = (a, b, w, inks, two = false) => {
  const d = [0, 1, 2].map(i => b[i] - a[i]), L = hypot(...d), n = d.map(v => v / L), e = abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]]; const l = hypot(...u); u = u.map(v => v / l);
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], tip = min(L * 0.45, w * 2);
  return { lo: [0, 1, 2].map(i => min(a[i], b[i]) - w * 1.2), hi: [0, 1, 2].map(i => max(a[i], b[i]) + w * 1.2), at: (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]], t = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; if (t < 0 || t > L) return null;
    const r = w * min(1, (L - t) / tip, two ? t / tip : 1), U = p[0] * u[0] + p[1] * u[1] + p[2] * u[2], V = p[0] * v[0] + p[1] * v[1] + p[2] * v[2];
    if (max(abs(U), abs(U * 0.5 + V * S3), abs(U * 0.5 - V * S3)) >= r) return null;
    return inks[floor((atan2(V, U) + PI) * 3 / PI + 0.5) % 6 % inks.length];
  } };
};
const lump = (h, r, ink = 'gray') => at((x, y, z) => { const a = atan2(z, x), q = hypot(x, z) / (r * (0.86 + 0.1 * sin(3 * a + 1) + 0.05 * sin(7 * a))), t = (y - 9) / h; return t < 1 && q < 1 - t * t * 0.55 ? ink : null; }, r, 9, 9 + h);

// ---------------------------------------------------------------- clusters of three, five and seven points: [foot x, z, tip x, y, z, width]
const FACES = ['accent', 'glow', 'accent', 'bar', 'accent', 'pale'];
const CLUSTERS = [
  [[0, 0, 2, 61, 0, 6.4], [-6, 4, -15, 42, 9, 4.6], [6, 4, 16, 34, 8, 4]],
  [[0, -1, -1, 60, -2, 5.6], [6, 2, 14, 49, 6, 4.4], [-6, 2, -14, 43, 7, 4.2], [2, -7, 6, 40, -17, 4], [0, 7, 1, 28, 18, 3.2]],
  [[0, 0, 1, 58, 0, 5], [5, 3, 10, 48, 9, 3.8], [-5, 3, -11, 50, 5, 4], [4, -6, 10, 42, -13, 3.6], [-5, -6, -13, 36, -13, 3.4], [-7, 5, -17, 27, 13, 2.8], [6, 6, 15, 25, 15, 2.8]],
].map(c => figure(round, [...c.map(([x, z, X, Y, Z, w]) => gem([x, 11, z], [X, Y, Z], w, FACES)), ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4, r = 9 + 5 * chance(i, 2); return gem([cos(a) * r, 11, sin(a) * r], [cos(a) * (r + 3), 17 + 5 * chance(i, 5), sin(a) * (r + 3)], 1.6, ['glow', 'accent']); }), lump(6, 17, 'gray')]));

// ---------------------------------------------------------------- a geode's crystals: where they stand on its wall, and how long they are
const TEETH = spread(54, 6).map((p, i) => [...p, 0.2 + 0.22 * chance(i, 9)]);

// ---------------------------------------------------------------- a cube on its way round: how far a point is along its three sides
const spun = (h, a, b) => (x, y, z) => { y -= h; [x, z] = [x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)]; [y, z] = [y * cos(b) + z * sin(b), z * cos(b) - y * sin(b)]; return [abs(x), abs(y), abs(z)].sort((p, q) => q - p); };
const OUTER = spun(39, 0.5, 0.6155), MIDDLE = spun(39, 0.1, 0.35), INNER = spun(39, 0.9, 0.95);

// ---------------------------------------------------------------- gear wheels, upright: [x, y, radius, teeth, turned by]
const wheel = ([cx, cy, R, n, by], z0, z1, ink, spokes = 5) => block(cx - R - 2, cx + R + 2, cy - R - 2, cy + R + 2, z0, z1, (x, y) => {
  const q = hypot(x - cx, y - cy), g = atan2(y - cy, x - cx), out = R + 1.3 * max(-1, min(1, cos(n * (g - by)) * 2.2)); if (q > out) return null;
  if (q < 1.6) return 'gold'; if (q < R * 0.3) return 'ink';
  if (q < R * 0.68 && R > 6) return abs(((g - by) * spokes / (2 * PI) % 1 + 1.5) % 1 - 0.5) * 2 * PI / spokes * q < 1.2 ? ink : null;
  return ink;
});
const A = 0.61, B = -0.64, G1 = [-6, 34, 14, 16, A], G2 = [-6 + 22.75 * cos(A), 34 + 22.75 * sin(A), 8.75, 10, A + PI - PI / 10], G3 = [-6 + 21 * cos(B), 34 + 21 * sin(B), 7, 8, B + PI - (PI - 16 * (B - A)) / 8];

// ---------------------------------------------------------------- turned chess men: [height, radius] from the foot up
const lathe = (p, ink, trim) => at((x, y, z) => { const q = hypot(x, z); for (let i = 1; i < p.length; i++) if (y < p[i][0]) { const [a, r] = p[i - 1], [b, s] = p[i], w = r + (s - r) * (y - a) / (b - a); return q < w ? p[i][2] ? trim : ink : null; } return null; }, 20);
const FOOT = [[9, 13.4], [12, 13.4], [13, 12.4, 1], [15, 11.6], [18, 8.6], [20, 7.6], [21, 8.6, 1], [22, 8.6]];
const men = (ink, trim, eye) => [
  // the knight
  [both(ball(2.9, 50.4, 7, 0.9, 1, 1.4, eye)), both(limb([[2, 54.6, 1.6, 1.7], [2.4, 59.6, 1.4, 0.7]], ink)), both(ball(1.7, 43.6, 15.4, 0.8, 0.7, 1, eye)), block(-3, 3, 41.2, 42.2, 11.6, 18, (x, y, z) => trim),
    ...Array.from({ length: 7 }, (_, i) => limb([[0, 57 - i * 4.4, -1.2 - i * 1.05 + (i > 4 ? (i - 4) * 1.4 : 0), 1.5], [0, 54.6 - i * 4.4, -5 - i * 0.9 + (i > 4 ? (i - 4) * 1.4 : 0), 1.1]], trim)),
    limb([[0, 51.6, 3.4, 4.2], [0, 47, 10, 3.4], [0, 43.4, 14.4, 2.7]], ink), limb([[0, 24, -1, 7.6], [0, 33, -3.4, 6.8], [0, 43, -2.4, 5.6], [0, 52, 2, 4.4]], ink), limb([[0, 28, 4, 5.4], [0, 36, 3, 4.6]], ink), lathe([...FOOT, [25, 7.4]], ink, trim)],
  // the queen
  [ball(0, 58.4, 0, 2.2, 2.2, 2.2, trim), at((x, y, z) => { const q = hypot(x, z), g = (atan2(z, x) / PI + 1) * 4 % 1; return y > 49 && y < 56.4 - 3 * abs(g - 0.5) * 2 && q < 5.4 + (y - 49) * 0.42 && q > (y > 54 ? 5 : 0) ? y > 51 && y < 52 ? trim : ink : null; }, 12, 49, 58), lathe([...FOOT, [28, 5], [42, 4], [44, 6.4], [45, 6.8, 1], [46, 6.8], [47, 4.8], [49, 5.4]], ink, trim)],
  // the king
  [block(-1, 1, 54, 62.5, -1, 1, trim), block(-3, 3, 57.4, 59.6, -1, 1, trim), lathe([...FOOT, [28, 5.4], [41, 4.4], [43, 6.8], [44, 7.2, 1], [45, 7.2], [46, 5], [51, 6.8], [52, 7, 1], [53, 6.4], [55, 2]], ink, trim)],
];
const BOARD = block(-15.5, 15.5, 9, 10.4, -15.5, 15.5, (x, y, z) => max(abs(x), abs(z)) > 14.4 ? 'gold' : (floor((x + 14.4) / 7.2) + floor((z + 14.4) / 7.2)) % 2 ? 'dark' : 'pale');
const CHESS = [['pale', 'gold', 'dark', 0], ['dark', 'gold', 'amberlight', 1], ['pale', 'gold', 'dark', 2], ['dark', 'gold', 'amberlight', 0], ['pale', 'gold', 'dark', 1], ['dark', 'gold', 'amberlight', 2]].map(([a, b, c, i]) => figure(round, [...men(a, b, c)[i].map(q => ({ ...q, lo: [q.lo[0], q.lo[1], q.lo[2]] })), BOARD]));

// ---------------------------------------------------------------- ore samples: the rock, the ore, and what glitters in it
const ORES = [['ash', 'copper', 'orange'], ['gray', 'redlight', 'red'], ['ash', 'gold', 'yellow'], ['gray', 'bluelight', 'blue'], ['ash', 'greenlight', 'green'], ['brown', 'purple', 'pale']];
const NODES = spread(17, 5).map((p, i) => [...p, 0.2 + 0.16 * chance(i, 3)]), DENTS = spread(16, 12);
// (each kind is turned its own way, and every other one stands on its head)
const ore = ([rock, vein, bit], kind) => at((x, y, z) => {
  [x, z] = turned(x, z, kind * 5); if (kind % 2) { y = 76 - y; x = -x; }
  const X = x / 19, Y = (y - 38) / 18, Z = z / 16, r = hypot(X, Y, Z); if (r > 1.08) return null;
  // (a rough lump: flats knocked off it all round)
  let top = 1.02; for (const [a, b, c] of DENTS) { const d = X * a + Y * b + Z * c; if (d > 0.83) return null; top = min(top, 0.83 + 0.4 * (r - d)); }
  if (r < 0.74) return rock;
  for (let i = 0; i < NODES.length; i++) { const [a, b, c, s] = NODES[i], d = hypot(X / r - a, Y / r - b, Z / r - c) + 0.05 * sin(x * 0.7 + z * 0.4) * sin(y * 0.6 + z * 0.5); if (d < s) return d < s * 0.46 ? bit : vein; }
  return rock;
}, 21, 18, 58);

// ---------------------------------------------------------------- the open book, tipped towards you: across, up the page, out of the page
const TILT = 0.82, page = (y, z) => [(y - 37) * sin(TILT) - z * cos(TILT), (y - 37) * cos(TILT) + z * sin(TILT)];

export const ART = {
  // a cluster of tall crystals, three, five or seven, growing out of the rock
  crystals(x, y, z, turn = 0) { if (y >= 9) [x, z] = turned(x, z, turn * 5); return CLUSTERS[turn % 3](x, y, z); },
  // a stone broken open: bands of colour inside, and a hollow full of crystals
  geode: (x, y, z) => {
    if (y < 9) return plinth(x, y, z);
    const X = x / 21, Y = (y - 37) / 24, Z = (z + 5) / 18, r = hypot(X, Y, Z);
    if (r < 1.06) {
      const a = X / r, b = Y / r, c = Z / r, cut = 0.5 + 1.3 * sin(atan2(Y, X) * 5) + 0.7 * sin(atan2(Y, X) * 9);
      // (its broken edge is uneven)
      if (z < cut && r < 0.98 + 0.035 * sin(a * 6 + b * 4) * sin(b * 7 - c * 5)) {
        // (the bands show only at the break; behind it all is stone)
        if (r > 0.86 || r > 0.66 && z < cut - 2.4) return 'gray';
        if (r > 0.8) return 'pale'; if (r > 0.74) return 'bar'; if (r > 0.66) return 'accent';
        let best = 9, k = 0; for (let i = 0; i < TEETH.length; i++) { const d = hypot(a - TEETH[i][0], b - TEETH[i][1], c - TEETH[i][2]); if (d < best) { best = d; k = i; } }
        if (r > 0.66 - TEETH[k][3] * (1 - best / 0.34)) return ['glow', 'accent', 'pale', 'accent', 'glow', 'bar'][k % 6];
      }
    }
    // its stand: two arms and a foot
    if (y < 24 && abs(abs(x) - 9) < 1.6 && z > -15 && z < 5 && hypot(X, Y, (z + 5) / 17) > 0.9 && y > 11) return 'ink';
    return y < 11.4 && abs(x) < 14 && z > -16 && z < 8 ? y > 10 && y < 11.4 && (abs(x) > 12.6 || z > 6.6 || z < -14.6) ? 'line' : 'ink' : null;
  },
  // splinters of a crystal hanging in a slow ring about its heart, over a lit rune
  shards: figure(round, [
    gem([0, 23, 0], [1, 60, 0], 6, ['accent', 'glow', 'bar', 'accent', 'pale', 'glow'], true),
    ...Array.from({ length: 7 }, (_, i) => { const a = i * PI * 2 / 7 + 0.2, r = 14 + 3 * chance(i, 1), h = 27 + 16 * chance(i, 7), l = 5 + 4 * chance(i, 4), c = cos(a) * r, s = sin(a) * r; return gem([c - cos(a) * 1.4, h - l, s - sin(a) * 1.4], [c + cos(a) * 1.8, h + l, s + sin(a) * 1.8], 2.6 + chance(i, 8), i % 2 ? ['bar', 'glow', 'accent'] : ['accent', 'pale', 'glow'], true); }),
  ], [
    // four claws that keep it there
    ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([a, b]) => [limb([[a * 13.6, 9, b * 13.6, 2.2], [a * 13, 15, b * 13, 1.7], [a * 9, 20, b * 9, 1]], (x, y) => y > 18.4 ? 'glow' : 'ink')]),
    at((x, y, z) => { const q = hypot(x, z), g = (atan2(z, x) / PI + 1) * 6 % 1; return q < 11.6 ? q > 10 ? 'glow' : q > 7.4 && q < 9 ? g < 0.5 ? 'line' : 'ink' : abs(x) < 0.9 || abs(z) < 0.9 || abs(abs(x) - abs(z)) < 1 ? q < 7.4 && q > 3 ? 'line' : 'ink' : 'ink' : null; }, 13, 9, 10.4),
  ]),
  // three cubes, one in the other, each at its own angle, and a light in the last
  cubes: (x, y, z, turn = 0) => {
    if (y < 9) return plinth(x, y, z);
    const [u, w] = turned(x, z, turn), c = hypot(x, z);
    if (y > 11) {
      const i = INNER(u, y, w); if (i[0] < 4.6) return i[1] > 3 ? 'pale' : 'glow';
      const m = MIDDLE(u, y, w); if (m[0] < 8.6 && m[1] > 6.8) return m[1] > 7.7 && m[2] > 6.8 ? 'gold' : 'bar';
      const o = OUTER(u, y, w); if (o[0] < 13 && o[1] > 10.8) return o[2] > 10.4 ? 'pale' : o[0] < 12 || o[1] < 12 ? 'line' : 'accent';
    }
    return y < 24 && c < (y < 11 ? 8 : y < 13 ? 5.6 : y > 16 ? 1.8 : 2.6) ? y > 11 && y < 12 ? 'line' : 'ink' : null;
  },
  // a band tied in a knot that has no end
  knot: figure(round, [
    limb(Array.from({ length: 73 }, (_, i) => { const t = i / 72 * 2 * PI, k = 6.1; return [(sin(t) + 2 * sin(2 * t)) * k, 39 + (cos(t) - 2 * cos(2 * t)) * k, -sin(3 * t) * k * 1.05, 3.3]; }), (x, y, z, t) => { const k = t * 24 % 8; return k < 0.5 ? 'gold' : k > 3.7 && k < 4.3 ? 'glow' : floor(t * 3) % 3 === 1 ? 'bar' : floor(t * 3) % 3 === 2 ? 'pale' : 'accent'; }),
  ], [at((x, y, z) => { const q = hypot(x, z); return q < (y < 11 ? 9 : y < 13 ? 6 : 3.4) ? y > 11 && y < 12 ? 'line' : 'ink' : null; }, 10, 9, 21)]),
  // wheels that turn one another, on an iron frame
  gears: figure(round, [
    wheel(G1, -2, 2, 'copper', 6), wheel(G2, -2, 2, 'gold'), wheel(G3, -2, 2, 'iron'), wheel([G1[0], G1[1], 6.4, 10, 0.2], 3, 6, 'gold', 4), wheel([G1[0], G1[1], 17, 22, 0], -9, -6, 'brown', 6), wheel([G2[0], G2[1], 5, 8, 0], 3, 5, 'iron', 4),
    ...[G1, G2, G3].map(([x, y], i) => block(x - 1.6, x + 1.6, y - 1.6, y + 1.6, -12, [7.6, 6.4, 3.6][i], (a, b) => hypot(a - x, b - y) < 1.6 ? 'gold' : null)),
    ...[[G1, G2], [G1, G3]].map(([a, b]) => limb([[a[0], a[1], -4, 1.5], [b[0], b[1], -4, 1.5]], 'ink')), ...[[-14, G1], [8, G1], [16, G3]].map(([x, g]) => limb([[x, 9, -4, 2], [g[0], g[1], -4, 1.5]], 'ink')), limb([[-6, 9, -13, 1.8], [-6, 34, -11, 1.5]], 'ink'),
    block(-18, 19, 9, 11, -15, 4, (x, y, z) => y > 10 && (x < -16.6 || x > 17.6 || z > 2.6 || z < -13.6) ? 'line' : 'ink'),
    block(-9, 1, 11, 14, 5, 8, (x, y) => y > 12 && y < 13 && floor(x) % 3 ? 'dark' : 'gold'), block(-10, 2, 9, 11, 4, 9, 'ink'),
  ]),
  // sand running through a glass the height of a door (ribs of brass stand for the glass)
  hourglass: figure(small, [
    ...[0, 1, 2, 3].map(i => { const a = i * PI / 2 + PI / 4; return at((x, y, z) => { const q = hypot(x - cos(a) * 13, z - sin(a) * 13), k = (y - 36) / 21; return y > 14 && y < 58 && q < 1.5 + 0.7 * (1 - abs(cos(k * PI * 2))) + (abs(k) < 0.09 ? 0.9 : 0) ? abs(k) < 0.09 ? 'gold' : 'wood' : null; }, 18, 14, 58); }),
    at((x, y, z) => {
      const t = abs(y - 36) / 21, q = hypot(x, z), w = 1.5 + 9.8 * sin(min(1, t) * PI * 0.62) ** 1.15, g = (atan2(z, x) / PI + 1) * 4;
      if (q < w - 0.9) {
        if (y > 36) { const top = 47.6 + q * 0.32; if (y < top) return y > top - 1.3 || chance(floor(x), floor(y), floor(z)) > 1 ? 'sand' : 'amberlight'; }                                         // what is left
        else { const pile = 27.4 - q * 0.86; if (y < pile) return y > pile - 1.4 ? 'sand' : 'amberlight'; if (q < 0.9) return 'amberlight'; }                                                     // what has run
      }
      return q >= w - 0.9 && q < w + 0.5 && (abs(g % 1 - 0.5) * PI / 4 * q > PI / 8 * q - 0.62 || t < 0.09) ? 'gold' : null;
    }, 14, 14, 58),
    ...[[9, 1], [58, -1]].map(([h, s]) => at((x, y, z) => { const q = hypot(x, z), k = s > 0 ? y - h : 63 - y; return q < (k < 2 ? 17 : k < 3.4 ? 16 : 14.6) ? k > 2 && k < 3.4 ? 'gold' : 'wood' : null; }, 18, h, h + 5)),
  ]),
  // a great book lying open, a diagram on one page and writing on the other, its signs rising off it
  book: (x, y, z) => {
    if (y < 9) return plinth(x, y, z, 19.5);
    const [v, d] = page(y, z), a = abs(x);
    if (a < 20.5 && abs(v) < 15) {
      const bulge = 1.4 + 2.6 * sin(min(1, a / 19) * PI) ** 0.8 * (1 - a / 40);
      if (d > -1.6 && d < 0 && a < 20.5) return a > 18 && abs(v) > 12.4 || a > 19.6 || abs(v) > 14.2 ? 'gold' : 'accent';                    // the cover, with brass corners
      if (a < 18.6 && abs(v) < 13.2 && d >= 0 && d < bulge) {
        if (d < bulge - 1.1) return floor(d * 1.5) % 2 ? 'sand' : 'pale';
        if (a < 0.8) return 'sand';
        if (x > 0) { const row = floor((v + 12) / 2), u = floor(x); return a > 3 && a < 16.6 && v > -11 && v < 11 && (v + 12) % 2 < 1 && !(row === 11 || row === 6) && x < 16.6 - 5 * chance(row, 3) && (u + row * 3) % 5 ? row === 10 ? 'red' : 'dark' : 'pale'; }
        const q = hypot(x + 9.6, v - 2.6);
        if (q < 6.6 && q > 5.5) return 'accent'; if (q < 1.6) return 'glow'; if (q < 5.5 && (abs(x + 9.6) < 0.6 || abs(abs(x + 9.6) * 0.577 - abs(v - 2.6)) < 0.6)) return 'gold';
        return v < -6.6 && v > -11.4 && (v + 12) % 2 < 1 && a > 4 && a < 15 && floor(x + 40) % 4 ? 'dark' : 'pale';
      }
    }
    if (abs(x - 2.4) < 0.9 && v < -13 && v > -20 && d > -0.6 && d < 0.8) return 'red';                                                    // a ribbon
    for (const [p, q, r, s] of [[-9.6, 47, 4, 1.9], [-6, 53, 1, 1.4], [-12.6, 56, 0, 1.6], [-8.6, 60.4, -1, 1.1]]) if (abs(x - p) + abs(y - q) + abs(z - r) < s * 1.5) return 'glow';
    // the stand it lies on
    if (abs(x) < 11 && abs(v) < 9 && d > -3.2 && d <= -1.6) return 'wood';
    const c = hypot(x, z * 1.1), h = y - 9; return y < 37 && d < -1 && c < (h < 2 ? 12 : h < 4 ? 10 : h < 6 ? 7 : h > 18 ? 3.4 + (h - 18) * 0.7 : h > 11 && h < 14 ? 5 : 3.6) ? h > 2 && h < 3 || h > 12 && h < 13 ? 'gold' : 'wood' : null;
  },
  // a chess man on its board: knight, queen or king, white or black
  chess: (x, y, z, turn = 0) => CHESS[turn % 6](x, y, z),
  // a lump of ore as big as a cart, on a museum's stand
  ore: (() => { const kinds = ORES.map((o, i) => figure(round, [ore(o, i)], [
    ...[-1, 1].flatMap(s => [limb([[s * 11, 11, 7, 1.7], [s * 10.4, 27, 7.6, 1.3]], 'ink'), limb([[s * 11, 11, -7, 1.7], [s * 10.4, 27, -7.6, 1.3]], 'ink')]), limb([[0, 10, 0, 3], [0, 24, 0, 2.4]], 'ink'),
    block(-14.4, 14.4, 9, 11, -11, 11, (x, y, z) => y > 10 && (abs(x) > 13 || abs(z) > 9.6) ? 'line' : 'ink'),
    block(-7, 7, 9, 17, 12, 17, (x, y, z) => { const t = z - 12 + (y - 9) * 0.45; return t > 4.6 || t < 2.6 ? null : t > 3.6 ? abs(x) > 6 || y < 10 || y > 15.6 ? 'gold' : y > 13 && y < 14 && abs(x) < 4 || y > 11 && y < 12 && abs(x) < 5 && floor(x + 20) % 3 ? 'pale' : 'dark' : 'ink'; }),
  ])); return (x, y, z, turn = 0) => kinds[turn % 6](x, y, z, 0); })(),
};
