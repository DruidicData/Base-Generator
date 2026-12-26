// The fourth eight of the centrepieces drawn anew as great monuments (as figures-grand-a.js).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, pair, circle, bend, curve, blade, lathe, hoop, torus, shard, bolt, bar, crag, slab, spin, shift, chain, cobra, brazier, leafy, tongue, wing, stone, fire, noise, chance, wrap, add, sub, cross, unit, dot } from './grand-kit.js';
import { signAt, SIGN_COUNT } from './hud.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI, sqrt } = Math;
const oct = (x, z) => max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071);
const sign = (k, u, v) => u >= 0 && u < 8 && v >= 0 && v < 8 && signAt(((k % SIGN_COUNT) + SIGN_COUNT) % SIGN_COUNT, floor(u), 7 - floor(v));
// a ring of signs that hang in the air
const script = (c, n, R, many, k, ink, h = 1.7) => hoop(c, n, R, 0.42, h, (g, o) => { const w = wrap(g * many), u = (w - 0.5) * 2 * PI / many * R / h * 4 + 4; return sign(floor(g * many) * 3 + k, u, (o + h) / h * 4) ? ink : null; });

// ---------------------------------------------------------------- an obelisk broken in the air by its own light, cobras at its foot
const obelisk = { high: 96, parts: () => {
  const W = y => 7.6 - (y - 22) * 0.052;
  const piece = (y0, y1, g, k) => spin({ lo: [-W(y0), y0, -W(y0)], hi: [W(y0), y1, W(y0)], at: (x, y, z) => {
    const a = max(abs(x), abs(z)), b = min(abs(x), abs(z)), w = W(y), lip = 1.1 * noise(x * 0.5, k * 3, z * 0.5, k); if (a > w || y > y1 - 1 + lip || y < y0 + 1 + lip) return null;
    if (a < w - 0.9) return a < w - 2.6 ? 'glow' : 'body'; if (b > w - 1) return 'gold';
    const u = abs(x) > abs(z) ? x > 0 ? -z : z : z > 0 ? x : -x, s = w * 1.06 / 8, v = (y - 22) / (s * 9.6), r = floor(v), f = abs(x) > abs(z) ? 3 : 0; return sign(r * 7 + f + 3, u / s + 4, wrap(v) * 9.6 - 0.8) ? 'copper' : 'body';
  } }, g);
  return [
    // the point, in gold, with the light it throws
    limb([[0, 94, 0, 0.5], [0, 96, 0, 0.1]], 'whitelight'), spin({ lo: [-7, 79, -7], hi: [7, 94, 7], at: (x, y, z) => { const a = max(abs(x), abs(z)), b = min(abs(x), abs(z)), w = y < 80.4 ? 5.2 : (94 - y) * 0.37; if (a > w) return null; return y < 80.4 ? 'dark' : a > w - 0.8 && a - b < 0.9 ? 'glow' : 'gold'; } }, 0.42),
    // the stone in its three pieces, each turned a little, and the light that holds them
    piece(65.6, 77, -0.24, 5), piece(47, 63, 0.16, 3), piece(22, 44.6, 0, 1), limb([[0, 30, 0, 2.6], [0, 80, 0, 1.8]], (x, y, z) => noise(x, y, z) > 0.5 ? 'glow' : 'whitelight'),
    script([0, 45.8, 0], [0.12, 1, 0.05], 15, 14, 1, 'glow', 1.9), torus([0, 78, 0], [0.06, 1, -0.1], 10, 0.5, 'gold'),
    // splinters of it hanging near the breaks
    ...Array.from({ length: 18 }, (_, i) => { const g = i * 2.4, k = i % 3, y = [45.8, 64.4, 78][k] + 5 * (chance(i, 1) - 0.5), r = [12, 10.4, 8.6][k] + 3 * chance(i, 2), s = 0.7 + 1.1 * chance(i, 3); return slab([cos(g) * r, y, sin(g) * r], [chance(i, 4), 1, chance(i, 5)], [1, 0, chance(i, 6)], [s * 1.3, s, s * 0.8], (a, b, c) => i % 5 ? 'body' : 'gold'); }),
    // four cobras on the lowest step, one looking out from each corner
    ...circle(4, g => cobra(13, 20, 'blue', 'sand', 'gold', 'redlight').map(q => spin({ ...q, lo: add(q.lo, [0, 0, 24]), hi: add(q.hi, [0, 0, 24]), at: (x, y, z) => q.at(x, y, z - 24) }, g + PI / 4))),
    // fires between them, and a stair up each side
    ...circle(4, g => [...[-7, 7].flatMap(k => brazier(k, 18.4, 13, 6).map(q => spin(q, g))), spin({ lo: [-4.6, 9, 9], hi: [4.6, 24, 23.8], at: (x, y, z) => { const t = 22 - max(0, floor((z - 10) / 1.02)) * 1.02; return y > (abs(x) > 3.6 ? t + 1 : t) ? null : abs(x) > 3.6 ? 'gold' : 'body'; } }, g)]),
    // the steps, signs along their risers
    { lo: [-23.8, 9, -23.8], hi: [23.8, 22, 23.8], at: (x, y, z) => { const a = max(abs(x), abs(z)), i = y < 13 ? 0 : y < 17.5 ? 1 : 2, h = [23.6, 16.4, 12.6][i], v = [y - 9, y - 13, y - 17.5][i], H = [4, 4.5, 4.5][i], u = abs(x) > abs(z) ? z : x; if (a > h) return null; if (H - v < 0.9) return a > h - 1 ? 'gold' : wrap(x / 5) < 0.08 || wrap(z / 5) < 0.08 ? 'copper' : 'body'; if (a > h - 0.8 && v > 0.4) { const c = wrap((abs(u) - 5) / 4.4), k = floor((abs(u) - 5) / 4.4); if (abs(u) > 5 && sign(k * 5 + i * 3, c * 11 - 1, (v - 0.4) * 8 / (H - 1.3))) return 'copper'; } return 'body'; } },
  ];
} };

// ---------------------------------------------------------------- a winged scarab that heaves the burning sun up out of the desert
const scarab = { high: 94, parts: () => {
  const shell = (x, y, z) => { const a = abs(x), r = hypot(x / 10.4, (y - 40) / 14.6); return a < 0.55 || r > 0.93 ? 'gold' : abs(wrap(a / 2.9) - 0.5) < 0.12 ? 'dark' : y > 48 && a < 6 ? 'sky' : 'blue'; }, leg = 'gold', solid = (a, b) => (s, u) => s > 0.82 ? 'gold' : abs(u) < 0.14 ? b : a;
  const row = (many, l0, l1, w, ink, fore, s0 = 0, s1 = 1) => [many, s0, s1, [0.55, -1, 0], [0.42, 1, 0], l0, l1, w, ink, fore];
  return [
    // the sun: a boiling disc in a ring of gold, flames all round it, two cobras hung from it
    ball(0, 79, 1, 7.6, 7.6, 3.4, (x, y, z) => { const q = hypot(x, y - 79) + 0.5 * sin(atan2(y - 79, x) * 8); return q < 3 ? 'whitelight' : q < 5.8 ? 'amberlight' : 'orangelight'; }), hoop([0, 79, 1], [0, 0, 1], 8.6, 1, 1.5, (g, o, d) => abs(o) < 0.5 ? 'glow' : wrap(g * 24) < 0.16 ? 'dark' : 'gold'),
    ...circle(20, (g, i) => { const l = i & 1 ? 5.4 : 3.6; return [blade([cos(g) * 9, 79 + sin(g) * 9, 1], [cos(g + 0.12) * (9 + l), 79 + sin(g + 0.12) * (9 + l), 1], [0, 0, 1], 1.15, (s) => s < 0.4 ? 'amberlight' : i & 1 ? 'orangelight' : 'redlight', { thick: 0.7, point: 0.15 })]; }),
    // its head and rake, and the front legs that hold the sun
    ...pair([ball(3.6, 61.4, 5.6, 1.4, 1.3, 1.4, 'redlight'), ...[1.2, 3, 4.8].map((x, i) => limb([[x * 0.8, 63, 4.4, 1], [x * 1.25, 67.4 - i * 0.9, 4.4, 0.3]], 'gold')), ...bend([[6, 56, 4, 1.7], [12, 59.6, 5.6, 1.7], [13.4, 66.6, 5, 1.4], [9.4, 73.4, 3, 1]], leg, 4), ...[0, 1, 2].map(i => limb([[13.4 - i * 0.5, 65 + i * 2.2, 5, 0.7], [15.8 - i * 0.6, 66.6 + i * 2.2, 5.6, 0.1]], 'gold'))]),
    ball(0, 60.6, 3, 5.4, 4, 4, (x, y) => y > 62.6 ? 'gold' : 'blue'), ball(0, 54.6, 1.6, 9.4, 5.6, 6, (x, y, z) => abs(y - 50.6) < 0.8 || hypot(x / 9.4, (y - 54.6) / 5.6) > 0.92 ? 'gold' : hypot(abs(x) - 4.6, y - 55) < 1.3 ? 'redlight' : abs(x) < 0.5 ? 'gold' : 'blue'),
    ball(0, 40, 1, 10.4, 14.6, 7, shell),
    // the other legs, bent to the stand
    ...pair([...bend([[8, 47, 3, 1.5], [14, 44, 5, 1.5], [15, 36, 4.4, 1.2], [18.4, 32, 5.6, 0.7]], leg, 4), ...bend([[7, 33, 3, 1.6], [12.6, 28.6, 4.4, 1.5], [9, 21, 3.4, 1.2], [5, 19.4, 3.4, 0.9]], leg, 4)]),
    // wings: four rows of feathers from an arm of gold
    ...pair([...bend([[7, 50, -2, 1.7], [10, 59, -3, 1.6], [12, 68, -3.4, 1.4], [12.6, 76, -3.4, 0.9]], (x, y, z, t) => wrap(t * 9) < 0.3 ? 'blue' : 'gold', 4), ...wing([[7, 48, -3], [10, 58, -3.6], [12, 68, -3.8], [12.6, 77, -3.8]], [
      row(11, 4.4, 3.8, 1.9, solid('gold', 'gold'), 1.6), row(11, 8, 6.4, 2, solid('red', 'plum'), 0.9), row(12, 11.6, 8.8, 2, solid('sky', 'blue'), 0.1), row(14, 15.4, 11.4, 2, solid('blue', 'sky'), -0.7)])]),
    // the stand: a lotus of gold on a pillar cut with signs
    ...circle(10, (g, i) => [blade([cos(g) * 4, 17, sin(g) * 4], [cos(g) * 9.4, 25, sin(g) * 9.4], [-cos(g), 0.6, -sin(g)], 2.4, (s, u) => abs(u) > 0.62 || s > 0.84 ? 'gold' : i & 1 ? 'blue' : 'red', { thick: 0.7, c: -1 })]), lathe(0, 0, [[13, 5.6], [18, 4.6], [24, 6.4], [25.6, 6.4]], (x, y, z, g) => y > 24.6 ? 'gold' : wrap(g * 12) < 0.3 ? 'gold' : 'body'),
    ...pair(cobra(13, 15, 'gold', 'sand', 'blue', 'redlight').map(q => shift(q, [15.6, 0, 12]))),
    // small ones hurrying up the dunes
    ...Array.from({ length: 9 }, (_, i) => { const g = 0.4 + i * 0.7, r = 15.6 + 4 * chance(i, 1), x = cos(g) * r, z = sin(g) * r, y = 13.2; return abs(x) > 9 && z > 6 ? [] : [ball(x, y + 0.4, z, 1.7, 1.2, 1.7, (a, b, c) => abs((a - x) * sin(g) - (c - z) * cos(g)) < 0.3 ? 'gold' : i & 1 ? 'blue' : 'accent'), ball(x - cos(g) * 1.9, y + 0.2, z - sin(g) * 1.9, 0.9, 0.8, 0.9, 'gold')]; }).flat(),
    ...[[-17, -14, 9, 0.2], [18, -13, 6, -0.3], [14, -19, 12, 0.05]].map(([x, z, h, l]) => limb([[x, 11, z, 2.1], [x + l * h, 12 + h, z, 1.9]], (a, y, c) => wrap(atan2(c - z, a - x - l * (y - 12)) / (2 * PI) * 9) < 0.3 ? 'copper' : 'sand')),
    { lo: [-22.6, 9, -22.6], hi: [22.6, 16, 22.6], at: (x, y, z) => { const o = oct(x, z), q = hypot(x, z), h = 12.6 + 0.8 * sin(x * 0.28 + 0.5 * sin(z * 0.2)) + max(0, 9 - q) * 0.3; if (o > 22.4) return null; if (o > 21.2) return y > 12 ? null : y > 11 ? 'gold' : 'body'; return y > h ? null : wrap((x + 0.5 * z + 1.6 * sin(z * 0.32)) / 3.3) < 0.2 && y > h - 0.9 ? 'copper' : 'sand'; } },
  ];
} };

// ---------------------------------------------------------------- a stone face as high as the trees, one of them grown over it, a way in by its mouth
const idol = { high: 92, parts: () => {
  const out = [], bark = (x, y, z) => noise(x * 0.9, y * 0.2, z * 0.9, 2) > 0.35 ? 'dark' : 'brown', rock = (x, y, z) => noise(x * 0.4, y * 0.4, z * 0.4, 6) > 0.75 ? 'moss' : wrap(y / 6.4) < 0.07 ? 'gray' : 'body';
  // the tree on its crown, its roots down over the brow and cheek
  [[12, 84, -12, 8.4], [16.4, 78, -6, 6.8], [5, 80, -16, 6.8], [16, 77, -16, 7]].forEach(([x, y, z, r], i) => out.push(leafy(x, y, z, r, r * 0.68, r, ['lime', 'green', 'moss'], i)));
  out.push(...bend([[8, 56, -6, 3.8], [9, 66, -9, 2.8], [12, 81, -12, 2]], bark, 4), ...bend([[9.4, 67, -9, 1.7], [16, 76, -6, 1.2]], bark, 3), ...bend([[9.4, 68, -10, 1.7], [5, 78, -16, 1.2]], bark, 3));
  [[[8, 60, -4, 2.4], [12, 58.6, 4, 2.1], [14.6, 50, 8.4, 1.7], [14.4, 38, 9.4, 1.4], [13, 26, 10.6, 1.2], [14, 13, 12, 1.7]], [[10, 60, -4, 2.2], [15, 56, 0, 1.9], [15.6, 44, 4, 1.5], [16.6, 28, 6, 1.4], [19, 12, 8, 1.6]], [[10, 58, -9, 2.2], [15.6, 50, -8, 1.8], [16, 30, -9, 1.6], [19, 11, -12, 1.6]]].forEach(q => out.push(...bend(q, bark, 4)));
  // creepers
  [[-13.6, 58, 7, 26], [-15, 57, -2, 32], [4.6, 72, 3, 12], [13, 71, 5, 16]].forEach(([x, y, z, l], i) => { out.push(...bend([[x, y, z, 0.6], [x - 0.6, y - l / 2, z + 0.7, 0.6], [x, y - l, z + 0.3, 0.4]], 'moss', 3)); for (let j = 0; j < l / 2.6; j++) out.push(ball(x + (j & 1 ? 0.8 : -0.8), y - j * 2.6, z + 0.6, 0.9, 0.8, 0.8, j % 4 === 1 ? 'pink' : 'lime')); });
  // eyes sunk under a heavy brow, a broad nose, ears with great plugs
  out.push(...pair([block(2.6, 11.6, 34.4, 42.4, 9, 13.6, (x, y, z) => { const Y = y - 38.4 - (x - 7) * 0.22, q = (abs(x - 7) / 4.3) ** 1.6 + (abs(Y) / 2.7) ** 1.6; return z > 12.6 ? null : q < 0.72 ? abs(x - 6.6) < 0.7 ? 'dark' : hypot(x - 6.6, Y) < 2 ? 'redlight' : 'amberlight' : q < 1.15 ? 'dark' : q < 1.6 ? 'gray' : null; }), limb([[1.6, 43, 12, 1.7], [7, 45.4, 12, 1.9], [12.4, 43.6, 9.6, 1.5]], 'gray'), ball(8.4, 32, 8.4, 4.4, 3.8, 3.6, rock), ball(2.7, 30.4, 12, 2.5, 2.1, 2.4, (x, y, z) => hypot(x - 2.8, z - 13) < 0.9 && y < 29.6 ? 'dark' : rock(x, y, z)), hoop([15.6, 34, 1], [1, 0, 0], 3.7, 1, 1.9, 'gold'), hoop([15.4, 34, 1], [1, 0, 0], 1.4, 1.5, 1.6, (g, o, d) => d < -0.4 ? 'glow' : 'accent'), block(13, 15.6, 27, 43, -4, 5, rock), limb([[15.6, 29, 1, 1], [15.6, 20, 1, 1.5]], (x, y) => wrap(y / 2.4) < 0.4 ? 'gold' : 'accent')]), { lo: [-3.4, 29, 8], hi: [3.4, 46, 15], at: (x, y, z) => { const t = (45 - y) / 15; return abs(x) < 1.3 + t * 1.5 && z < 11 + t * 3.4 ? rock(x, y, z) : null; } });
  // the mouth: lips, teeth, fire far inside, a stair for a tongue
  out.push({ lo: [-10.4, 13, 6], hi: [10.4, 28, 14], at: (x, y, z) => { const a = abs(x), w = 8 - max(0, y - 24.6) * 0.9, f = hypot(max(0, a - 6) / 4, (y - 20) / 7.6); if (a < w - 0.4 && y < 26) { if (y > 22.6 && z > 9.6 && z < 11.4) return wrap(x / 3.2 + 0.5) < 0.12 ? null : 'pale'; return 'none'; } return z < 13.2 - a * 0.1 && f < 1.06 ? abs(a - w) < 0.6 || y > 26 && y < 26.8 ? 'gray' : 'copper' : null; } }, { lo: [-7.4, 12, -4], hi: [7.4, 26, 9], at: (x, y, z) => z < -2.6 ? noise(x * 0.5, y * 0.4, 1) > 0 ? 'amberlight' : 'orangelight' : abs(x) > 6.6 && z < 8 ? 'redlight' : z < 8 && y > 13.4 ? 'none' : null }, { lo: [-5.4, 9, 6], hi: [5.4, 15, 23.4], at: (x, y, z) => { const t = 14.4 - max(0, floor((z - 13) / 2)) * 1; return y > (abs(x) > 4.4 ? t + 0.9 : t) ? null : abs(x) > 4.4 ? 'gold' : 'copper'; } });
  // the band round its brow, and plumes of stone and jade over it
  out.push({ lo: [-16.4, 49, -13], hi: [16.4, 58, 13.4], at: (x, y, z) => { const a = abs(x), q = hypot(max(0, a - 9), max(0, abs(z) - 6)); if (q > 6.8) return null; if (y < 50.4 || y > 56.6) return y > 56.6 && q < 5.4 ? 'green' : 'gold'; if (q > 6.2) return null; if (z > 8 && hypot(x, y - 53.4) < 2.6) return hypot(x, y - 53.4) < 1.7 ? 'whitelight' : 'gold'; if (y > 55 && q < 5.4) return noise(x * 0.8, 1, z * 0.8, 3) > 0.15 ? 'lime' : 'green'; const u = abs(z) > 6 && a < 13 ? x : z, k = floor((u + 40) / 5.6); return q > 5 && sign(k * 3, wrap((u + 40) / 5.6) * 9.6 - 0.8, (y - 50.6) * 1.35) ? 'gold' : 'accent'; } });
  out.push(...Array.from({ length: 13 }, (_, i) => { const g = (i - 6) * 0.215, l = 27 - abs(i - 6) * 1.5, c = [sin(g) * 9, 54 + cos(g) * 3, -1 - (i & 1)]; return [blade(c, add(c, [sin(g) * l * 0.62, cos(g) * l, -3]), [0, 0, 1], 2.7, (s, u) => abs(u) < 0.14 ? 'gold' : s > 0.8 ? hypot(u, (s - 0.88) * 9) < 0.45 ? 'glow' : 'accent' : s > 0.74 ? 'gold' : i & 1 ? 'moss' : 'green', { thick: 0.95, point: 0.8 }), blade(add(c, [0, 0, 1.6]), add(c, [sin(g) * l * 0.32, cos(g) * l * 0.5, 0.6]), [0, 0, 1], 2, (s, u) => s > 0.7 ? 'gold' : i & 1 ? 'accent' : 'red', { thick: 0.7, point: 0.7 })]; }).flat());
  // the head itself
  out.push({ lo: [-14.6, 9, -13], hi: [14.6, 58, 12], at: (x, y, z) => { const jaw = max(0, 24 - y) * 0.12, w = 14.2 - jaw - max(0, y - 53) * 0.3, d = 11.6 - jaw * 0.6, q = (abs(x) / w) ** 3.4 + (abs(z) / d) ** 3.4; if (q > 1) return null; if (z > 0 && abs(x) > 9 && y > 17 && y < 30 && wrap((abs(x) + y) / 3.2) < 0.16) return 'gray'; return rock(x, y, z); } });
  // bowls of fire on carved posts, ferns, and the sunk court
  out.push(...pair([block(16.6, 22.4, 11, 20, 12.6, 18.4, (x, y, z) => y > 19 || y < 12.6 ? 'gold' : (z > 17.6 || x > 21.6) && sign(y > 16 ? 4 : 9, (z > 17.6 ? x - 17 : z - 13) * 1.5, (y - 13) * 1.35) ? 'dark' : 'body'), ...brazier(19.5, 15.5, 20, 5)]));
  out.push(...Array.from({ length: 12 }, (_, i) => { const g = i * 2.4 + 0.6, r = 18 + 4 * chance(i, 1), x = cos(g) * r, z = sin(g) * r; return abs(x) < 7 && z > 0 || z > 9 && abs(x) > 14 ? [] : circle(6, h => [blade([x, 11, z], [x + cos(h + i) * 3.6, 14.4, z + sin(h + i) * 3.6], [0, 1, 0], 0.9, h > 3 ? 'lime' : 'green', { thick: 0.45, c: -0.9 })]); }).flat());
  out.push({ lo: [-23.4, 9, -23.4], hi: [23.4, 12, 23.4], at: (x, y, z) => { const a = max(abs(x), abs(z)), n = noise(x * 0.5, 1, z * 0.5, 3); return a > 23.2 || oct(x, z) > 28 ? null : y > 11 + 0.8 * max(0, n) ? null : n > 0.2 ? n > 0.7 ? 'green' : 'moss' : wrap(x / 5.2 + 0.5) < 0.09 || wrap(z / 5.2) < 0.09 ? 'dark' : 'body'; } });
  return out;
} };

// ---------------------------------------------------------------- a molten world, its side torn out, pouring into a ring of black rock
const lava = { high: 88, parts: () => {
  const O = [0, 58, 0], R = 17, out = [], burn = (x, y, z) => { const n = noise(x * 0.7, y * 0.7, z * 0.7, 3); return n > 0.6 ? 'whitelight' : n > -0.1 ? 'amberlight' : n > -0.7 ? 'orangelight' : 'redlight'; };
  const D = unit([0.45, -0.1, 0.9]);
  // loops of fire thrown off it
  const loop = (a, b, h, r) => { const m = unit(add(a, b)), p = k => add(O, k, R - 0.6), q = k => add(O, k, R + h); return bend([[...p(a), r], [...q(unit(add(a, m, 0.9))), r * 0.85], [...add(O, m, R + h * 1.35), r * 0.75], [...q(unit(add(b, m, 0.9))), r * 0.85], [...p(b), r]], (x, y, z, t) => { const d = abs(t - 0.5) * 2; return d > 0.8 ? 'whitelight' : d > 0.5 ? 'amberlight' : d > 0.2 ? 'orangelight' : 'redlight'; }, 5); };
  out.push(...loop(unit([-0.9, 0.5, 0.2]), unit([-0.45, 0.9, 0.35]), 5.4, 0.85), ...loop(unit([0.3, 1, -0.5]), unit([0.85, 0.7, -0.2]), 6.4, 0.95), ...loop(unit([-0.7, -0.1, 0.8]), unit([-0.95, -0.35, 0.3]), 5, 0.8), ...loop(unit([0.6, 0.1, -0.9]), unit([-0.1, 0.3, -1]), 5, 0.85), ...loop(unit([0.1, 1, 0.3]), unit([-0.3, 0.9, -0.3]), 6.4, 0.7));
  // the piece torn from its side: slabs of crust that drift off
  [[21, 6, 0.62, 3.6], [22.4, -3, 0.1, 3], [20.6, 12, 1.2, 2.8], [23, 5, 1.35, 2.2], [21, -9, 2.3, 2.4], [21.4, 14, 0.5, 2]].forEach(([r, y, g, s], i) => { const c = [cos(g) * r, 58 + y, sin(g) * r]; out.push(slab(c, [chance(i, 1) - 0.5, 1, chance(i, 2) - 0.5], [cos(g + 1.57), 0.2, sin(g + 1.57)], [s, s * 0.86, 1.2], (a, b, d) => abs(a) + abs(b) > s * 1.5 ? null : d * (i & 1 ? 1 : 1) > 0.5 ? 'dark' : d < -0.4 ? 'orangelight' : 'red')); });
  // the fall from the wound to the lake
  out.push(...bend([[8.6, 53, 13, 3], [10.6, 46, 16, 2.4], [11, 34, 16.6, 2.1], [10.4, 22, 16, 2.4], [10, 13, 15.4, 3.6]], (x, y, z, t) => noise(x * 1.2, y * 0.4, z * 1.2, 5) > 0.15 ? 'amberlight' : t < 0.2 ? 'whitelight' : 'orangelight', 4), ...circle(8, g => [ball(10 + cos(g) * 4.6, 14 + 1.4 * sin(g * 3), 15.4 + sin(g) * 4.6, 1.1, 1.1, 1.1, 'amberlight')]));
  // the world: plates of crust with fire between, its layers bare where it is torn
  const seeds = Array.from({ length: 46 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 46, r = sqrt(1 - y * y), g = i * 2.39996 + 0.5 * chance(i, 3); return unit([cos(g) * r + 0.12 * chance(i, 1), y, sin(g) * r + 0.12 * chance(i, 2)]); });
  out.push({ lo: add(O, [-R - 1, -R - 1, -R - 1]), hi: add(O, [R + 1, R + 1, R + 1]), at: (x, y, z) => {
    const p = [x, y - O[1], z], r = hypot(...p); if (r > R + 0.8) return null; if (r < 6.4) return burn(x, y, z); const u = p.map(q => q / r), w = dot(u, D) + 0.05 * noise(u[0] * 9, u[1] * 9, u[2] * 9, 1);
    if (w > 0.77) return r < 8 ? burn(x, y, z) : null; if (w > 0.66) return r < 9.6 ? 'amberlight' : r < 11.8 ? 'orangelight' : r < 13.6 ? 'red' : r < 15.2 ? 'plum' : 'dark'; if (r < R - 2.4) return 'dark';
    let a = -9, b = -9, k = 0; for (let i = 0; i < 46; i++) { const d = dot(u, seeds[i]); if (d > a) { b = a; a = d; k = i; } else if (d > b) b = d; } const top = R - 0.9 + 1.6 * chance(k, 7); return a - b < 0.032 ? r < R - 1 ? a - b < 0.014 ? 'amberlight' : 'orangelight' : null : r > top ? null : r > top - 1 && k % 6 === 0 ? 'gray' : 'dark';
  } });
  // the ring: basalt in six-sided pillars, higher at the back, fire running down between
  const hex = (x, z, s) => { const q = x * 2 / 3 / s, r = (-x / 3 + sqrt(3) / 3 * z) / s; let a = Math.round(q), b = Math.round(r); const c = Math.round(-q - r), da = abs(a - q), db = abs(b - r), dc = abs(c + q + r); if (da > db && da > dc) a = -b - c; else if (db > dc) b = -a - c; const X = s * 1.5 * a, Z = s * sqrt(3) * (b + a / 2), u = abs(x - X), v = abs(z - Z); return [a, b, X, Z, max(v, u * 0.866 + v * 0.5)]; };
  out.push({ lo: [-23.8, 9, -23.8], hi: [23.8, 34, 23.8], at: (x, y, z) => { const [a, b, X, Z, d] = hex(x, z, 1.9), q = hypot(X, Z), g = atan2(Z, X); if (q > 22 || q < 11.6) return null; const run = abs(sin(g * 1.5 + 0.35)) < 0.13; let h = 12.6 + 13 * sin((q - 11) / 11.4 * PI) ** 1.2 * (0.62 - 0.38 * sin(g)) + 4.4 * chance(a, b); if (run) h = 12.4 + (22 - q) * 0; if (q > 12.4 && hypot(X - 10, Z - 15.4) < 5) h = 11; if (y > h) return null; return run ? 'orangelight' : d > 1.42 ? y > h - 0.8 ? null : 'dark' : y > h - 0.9 ? chance(a, b, 2) > 0.8 ? 'ash' : 'gray' : 'dark'; } });
  out.push({ lo: [-21, 9, -21], hi: [21, 13, 21], at: (x, y, z) => { const q = hypot(x, z); return q > 20.6 || y > 12 + 0.5 * noise(x * 0.5, 1, z * 0.5) ? null : noise(x * 0.42 + 0.6 * sin(z * 0.3), 1, z * 0.42, 6) > 0.32 ? 'dark' : burn(x, 1, z); } }, ...Array.from({ length: 12 }, (_, i) => { const g = i * 2.4, r = 3 + 8 * chance(i, 1); return ball(cos(g) * r, 14 + 16 * chance(i, 2), sin(g) * r, 0.7, 0.7, 0.7, i & 1 ? 'orangelight' : 'amberlight'); }));
  out.push({ lo: [-23.6, 9, -23.6], hi: [23.6, 11.4, 23.6], at: (x, y, z) => { const o = oct(x, z); return o > 23.4 ? null : y > 10.6 ? o > 22.4 ? null : 'dark' : 'dark'; } });
  return out;
} };

// ---------------------------------------------------------------- a wizard on a peak in the middle of a great working
const wizard = { high: 98, parts: () => {
  const out = [], S = [-12.9, 86, 3.4];
  // the staff, wood wound round a burning crystal, lightning off it
  out.push(shard(add(S, [0, -3.4, 0]), add(S, [0, 9, 0]), 2.4, 6, (k, s, e) => e ? 'whitelight' : k & 1 ? 'glow' : 'line', { tip: 0.45, foot: 0.4 }), ...circle(4, (g, i) => bend([[-13.2, 78, 4.4, 1.1], [S[0] + cos(g) * 4, 82.4, S[2] + sin(g) * 4, 1], [S[0] + cos(g) * 4.2, 88, S[2] + sin(g) * 4.2, 0.8], [S[0] + cos(g + 0.4) * 2, 92, S[2] + sin(g + 0.4) * 2, 0.3]], 'wood', 3)), torus(S, [0.3, 1, 0.1], 6.6, 0.42, 'glow'), ...[[-22, 94, 10], [-20, 80, -8], [-4, 96, 6], [-19, 72, 14]].flatMap((e, i) => bolt(add(S, [0, 3, 0]), e, 11 + i, 4, 0.42, 'whitelight', 1)));
  out.push(...bend([[-17.4, 36, 11, 1], [-16, 52, 8.6, 1.1], [-14, 68.4, 5.8, 1.1], [-13.2, 79, 4.4, 1.2]], (x, y, z, t) => wrap(t * 12) < 0.12 ? 'gold' : 'wood', 4), ball(-17.5, 35.4, 11.1, 1.5, 1.5, 1.5, 'gold'));
  // his hat, bent back, with a band and a moon
  out.push({ lo: [-10, 66, -9], hi: [10, 72, 11], at: (x, y, z) => { const q = hypot(x, (z - 0.6) * 1.04), Y = 69 + 0.18 * z * -0.6 + 0.9 * sin(atan2(z, x) * 2 + 0.6) * q / 9.4; return q < 9.6 && abs(y - Y) < 0.75 ? q > 8.6 ? 'gold' : 'accent' : null; } }, hoop([0, 70.6, 0], [0, 1, -0.1], 4.7, 0.9, 1.1, (g) => abs(g - 0.25) < 0.06 || abs(g - 0.75) < 0.06 ? 'glow' : 'gold'), ...bend([[0, 69, 0.4, 5.2], [0, 75, -0.6, 3.9], [0.6, 81, -3, 2.6], [3, 85, -7, 1.6], [7.4, 84.6, -9.4, 0.8]], (x, y, z) => z > 1 && hypot(x, y - 75) < 1.9 && hypot(x - 1, y - 75.6) > 1.6 ? 'gold' : 'accent', 4), ball(8, 84, -9.8, 1.1, 1.1, 1.1, 'glow'));
  // face, brows, beard and hair in the wind
  out.push(...pair([ball(1.8, 65.4, 5, 0.75, 0.6, 0.7, 'whitelight'), limb([[0.8, 66.8, 5.4, 0.8], [4.4, 67.8, 3.6, 0.6]], 'pale')]), ball(0, 64.2, 5.8, 1, 1.5, 1.3, 'sand'), ...[-1, 1].flatMap(k => bend([[k * 0.8, 62.4, 5.6, 0.9], [k * 3.6 + 1, 60.6, 6.4, 0.9], [k * 4.4 + 4, 58, 6.6, 0.4]], 'pale', 3)), ball(0, 64.6, 1.4, 4.1, 4.6, 4, 'sand'));
  [[-2.6, -1, 14], [-1.2, 1.4, 19], [0.2, 4, 22], [1.6, 6.4, 19], [2.8, 8.6, 14]].forEach(([x, e, l], i) => out.push(...bend([[x, 61.4, 4, 1.9], [x * 1.1 + e * 0.2, 61 - l * 0.35, 7.4, 1.9], [x + e * 0.7, 61 - l * 0.7, 8.4, 1.5], [x + e * 1.5, 61 - l, 7.6 + (i & 1), 0.3]], (a, y, c, t) => wrap(t * 0.4 + a * 0.45) < 0.34 ? 'ash' : 'pale', 4)));
  out.push(...pair([...bend([[3.6, 66, -1, 1.8], [6, 59, -3, 1.9], [8, 53, -6, 0.5]], (x, y, z, t) => wrap(x * 0.6 + t) < 0.35 ? 'ash' : 'pale', 3)]));
  // arms in wide sleeves: one up with the staff, one out before him
  out.push(...bend([[-4.6, 56, 0, 3.2], [-10, 58.6, 2.4, 3], [-13, 64.6, 4.8, 3.6]], 'accent', 4), hoop([-13.2, 65.4, 5], [-0.42, 0.85, 0.3], 3.2, 0.9, 0.8, 'gold'), limb([[-13, 64, 4.8, 1.5], [-13.8, 69, 5.8, 1.5]], 'sand'), ball(-14, 69.4, 5.8, 2, 1.9, 2, 'sand'), ...bend([[-10, 56, 2, 2], [-11.6, 50, 1, 2.6], [-11, 44.6, -1, 0.6]], 'accent', 3));
  out.push(...bend([[4.6, 55.6, 1, 3.2], [8.4, 51.6, 7, 2.9], [9, 52, 12, 3.5]], 'accent', 4), hoop([9, 52, 12.8], [0.1, 0.05, 1], 3.1, 0.9, 0.8, 'gold'), limb([[9, 52, 12, 1.4], [9, 52.4, 16, 1.4]], 'sand'), ...[-1.5, -0.5, 0.5, 1.5].map(k => limb([[9 + k * 0.8, 53, 16, 0.55], [9 + k * 1.7, 55 - abs(k) * 0.4, 18.4, 0.4]], 'sand')), ...bend([[8.6, 49.6, 9, 2], [8.6, 44, 9.4, 2.4], [8, 39, 7, 0.6]], 'accent', 3));
  // what he casts: a circle of light with a star in it, and signs that turn about him
  const C = [8, 53, 21.4], N = unit([0.24, 0.06, 1]), U = unit(cross([0, 1, 0], N)), V = cross(N, U), at = (g, r) => add(add(C, U, cos(g) * r), V, sin(g) * r);
  out.push(hoop(C, N, 9, 0.45, 0.45, 'glow'), hoop(C, N, 6.4, 0.35, 0.4, 'glow'), ...circle(5, g => [bar(at(g + PI / 2, 6.4), at(g + PI / 2 + 4 * PI / 5, 6.4), 0.36, 'whitelight')]), ...circle(10, (g, i) => [ball(...at(g, 7.7), 0.7, 0.7, 0.7, i & 1 ? 'purplelight' : 'whitelight')]), ball(...C, 1.3, 1.3, 1.3, 'whitelight'));
  out.push(script([0, 40, 0], [0.16, 1, -0.1], 19.4, 18, 2, 'glow', 2));
  // books that fly about him, open
  [[-17, 58, -10, 0.6], [16, 66, -6, 2.4], [17, 38, 12, 4]].forEach(([x, y, z, g], i) => { const d = [cos(g), 0.2, sin(g)], e = [-sin(g), 0, cos(g)]; for (const k of [-1, 1]) out.push(slab(add(add([x, y + 0.9, z], e, k * 1.9), [0, 0.5, 0]), add(e.map(q => q * k), [0, 0.35, 0]), d, [1.8, 2.5, 0.45], (a, b) => wrap(b / 1.1) < 0.4 && abs(a) < 1.2 ? 'ash' : 'pale'), slab(add([x, y + 0.2, z], e, k * 2), add(e.map(q => q * k), [0, 0.35, 0]), d, [2.3, 3, 0.4], ['red', 'blue', 'green'][i])); });
  // the robe, blown back: folds, stars, a sash, and its lining where it opens
  out.push({ lo: [-20, 19, -20], hi: [22, 60, 14], at: (x, y, z) => { const t = (59 - y) / 38; if (t < 0 || t > 1) return null; const X = x - 4.6 * t * t, Z = z + 4 * t * t, g = atan2(Z, X), q = hypot(X, Z * 1.06), f = sin(g * 9 + 2.4 * t), w = 4.2 + 2.4 * min(1, t * 6) + 6.8 * t ** 1.5 + 0.95 * f * t + (t > 0.94 ? 0.4 : 0); if (q > w || q < w - 3.2 && y < 55) return null; if (y < 21 + 0.8 * f + 1.2) return 'gold'; if (abs(t - 0.42) < 0.035) return 'gold'; if (Z > 0 && abs(X + 1.2 * t) < 0.6 + 2.6 * t * t) return abs(abs(X + 1.2 * t) - 0.2 - 2.6 * t * t) < 0.55 ? 'gold' : 'plum'; return f < -0.82 ? 'dark' : t > 0.46 && hypot(wrap(g * 2.2 + floor(t * 6) * 0.5) - 0.5, wrap(t * 6) - 0.5) < 0.12 ? 'gold' : 'accent'; } });
  out.push(...pair([ball(3, 21.4, 6, 2.2, 1.6, 4, 'brown')]));
  // the peak, cracked with light; candles, a skull, a pot that boils
  out.push(...circle(9, (g, i) => { const r = 15 + 3 * chance(i, 1), x = cos(g) * r, z = sin(g) * r, y = 14.6; return z > 8 && x > 6 ? [] : [lathe(x, z, [[y - 2, 0.9], [y + 1 + 3 * chance(i, 2), 0.9]], 'pale'), ball(x, y + 2 + 3 * chance(i, 2), z, 0.5, 1.1, 0.5, 'amberlight')]; }));
  out.push(lathe(15, 14, [[13, 1.6], [14, 3.6], [17, 4.2], [19, 3.4], [19.4, 4], [20.2, 4]], (x, y, z, g, d) => y > 18.6 && d < 3.2 ? y > 19.4 ? 'none' : noise(x, 1, z) > 0 ? 'greenlight' : 'lime' : 'dark'), ...Array.from({ length: 6 }, (_, i) => ball(15 + 2 * sin(i * 2.4), 20.6 + i * 1.6, 14 + 2 * cos(i * 2.4), 1.1 - i * 0.12, 1.1 - i * 0.12, 1.1 - i * 0.12, i & 1 ? 'lime' : 'greenlight')), ball(-13, 15, 13, 1.8, 1.9, 1.9, (x, y, z) => abs(abs(x + 13) - 0.8) < 0.5 && abs(y - 15.2) < 0.5 && z > 14 ? 'dark' : 'pale'));
  out.push(crag(0, -1, 9, 21, 18.4, 11, 5, (x, y, z) => abs(sin(atan2(z, x) * 3.5 + 0.4 * sin(y * 0.6))) * hypot(x, z) < 0.8 ? 'glow' : stone(x, y, z)), { lo: [-22.6, 9, -22.6], hi: [22.6, 13, 22.6], at: (x, y, z) => { const q = hypot(x, z), g = wrap(atan2(z, x) / (2 * PI)); if (q > 22.4) return null; if (y > 12) return q > 21.4 ? 'gold' : null; const k = wrap(g * 20), u = (k - 0.5) * 2 * PI / 20 * 19.6 * 1.9 + 4; return y > 11.2 && (abs(q - 17.2) < 0.4 || q > 17.5 && q < 21.6 && sign(floor(g * 20) * 3 + 1, u, (q - 17.5) * 2)) ? 'glow' : 'dark'; } });
  return out;
} };

// ---------------------------------------------------------------- an anchor in the grip of a kraken
const anchor = { high: 92, parts: () => {
  const out = [], L = 0.2, T = (a, b, c = 0) => [a * cos(L) + (b - 14) * sin(L) - 5, 14 + (b - 14) * cos(L) - a * sin(L), c + 2], skin = (x, y, z) => noise(x * 0.7, y * 0.7, z * 0.7, 4) > 0.75 ? 'mauve' : 'plum', rust = (x, y, z) => noise(x * 0.5, y * 0.5, z * 0.5, 2) > 0.8 ? 'copper' : 'ash';
  // its arms: up out of the sea, round the shank or the arms, suckers inside
  const arm = (p, r, hub) => { const c = curve(p.map((q, i) => [...q, r * (1 - 0.86 * i / (p.length - 1))]), 5); out.push(...c.flatMap((q, i) => { if (i % 2 || i > c.length - 4) return []; const h = hub(q[1]), d = unit(sub(h, q)); return [ball(...add(q, d, q[3] * 0.86), max(0.55, q[3] * 0.36), max(0.55, q[3] * 0.36), max(0.55, q[3] * 0.36), 'pink')]; }), ...bend(c, skin, 1)); };
  const shank = y => { const q = T(0, y); return [q[0], y, q[2]]; }, coil = (g0, turns, y0, y1, r0, r1, dir = 1) => Array.from({ length: 9 }, (_, i) => { const t = i / 8, y = y0 + (y1 - y0) * t, h = shank(y), a = g0 + dir * t * turns * 2 * PI, r = r0 + (r1 - r0) * t; return [h[0] + cos(a) * r, y, h[2] + sin(a) * r]; });
  arm([[14, 9, 14], [13, 20, 13], [8, 28, 9], ...coil(0.9, 1.7, 33, 58, 5.4, 4.6)], 3, shank); arm([[-19, 9, 11], [-20, 24, 9], [-14, 34, 7], ...coil(2.6, 1.5, 38, 72, 5.6, 4.4, -1)], 2.8, shank);
  arm([[19, 9, -8], [21, 26, -8], [20, 44, -6], [15.6, 56, -4], [18, 65, -2], [21, 62, 0], [19.4, 58.4, 0]], 2.8, y => [14, y, -4]); arm([[-14, 9, -18], [-19, 28, -17], [-19.6, 48, -13], [-15, 62, -9], [-17.6, 72, -6], [-21, 69, -5], [-19, 65.6, -5]], 2.8, y => [-12, y, -8]);
  arm([[4, 9, 21], [2, 17, 21], [-3, 23, 18.6], [-9, 20, 18], [-10, 14, 19], [-6.6, 12.6, 20]], 2.4, y => [-3, 14, 19]); arm([[19, 9, 6], [22, 18, 8], [20.6, 28, 11], [16.6, 27, 13], [17, 22.6, 14]], 2.2, y => [17, y, 10]);
  // the ring, the stock, the shank, arms and flukes, all leaning over
  out.push(...chain([[...T(0, 81)], [4, 90, 4], [-4, 87, 9], [-12, 78, 12], [-15, 64, 13], [-18, 50, 15], [-20, 34, 17], [-21, 14, 18]], 1.7, 0.55, 'iron'), torus(T(0, 77), [0.2, 0, 1], 4, 1.2, rust));
  out.push(bar(T(-15.4, 66), T(15.4, 66), 1.9, (x, y, z, t) => t < 0.09 || t > 0.91 || abs(t - 0.5) < 0.1 || abs(t - 0.27) < 0.03 || abs(t - 0.73) < 0.03 ? 'gold' : 'wood'), ball(...T(-15.6, 66), 2.6, 2.6, 2.6, 'gold'), ball(...T(15.6, 66), 2.6, 2.6, 2.6, 'gold'), limb([[...T(0, 18), 3.6], [...T(0, 73), 2.5]], (x, y, z, t) => abs(t - 0.86) < 0.05 || t > 0.97 || abs(t - 0.1) < 0.03 ? 'gold' : rust(x, y, z)));
  const bow = k => [[0, 16], [8, 17.4], [14, 22.4], [17.4, 30]].map(([a, b], i) => [...T(a * k, b), [3.8, 3.4, 2.7, 2][i]]);
  for (const k of [-1, 1]) out.push(...bend(bow(k), rust, 5), blade(T(12.6 * k, 24.6), T(20.4 * k, 38), [0, 0, 1], 4.4, (s, u) => abs(u) < 0.16 ? 'gray' : 'ash', { thick: 1.3, point: 0.25 }), blade(T(12.6 * k, 24.6), T(20.4 * k, 38), unit([cos(0.5) * k, -0.5, 0]), 2.6, 'ash', { thick: 1, point: 0.2 }));
  // the beast: a great head behind it, eyes like lamps
  out.push(...pair([ball(6.4, 33, -8, 3.2, 3.2, 2.6, (x, y, z) => abs(x - 6.6) < 0.7 && abs(y - 33) < 2.4 ? 'dark' : 'amberlight'), limb([[2.6, 37.4, -7, 1.5], [10.4, 36, -8.6, 1.3]], 'mauve')]), ...bend([[0, 12, -10, 10], [0, 24, -11.4, 9.4], [0, 36, -15, 8.4], [0, 46, -18.6, 4.6], [0, 51, -20.6, 1.4]], skin, 4), ...pair([blade([5, 38, -16], [15, 47, -20], [0, 0.3, 1], 4, (s, u) => abs(u) > 0.7 ? 'mauve' : 'plum', { thick: 0.8 })]), ...Array.from({ length: 9 }, (_, i) => ball(-6 + 12 * chance(i, 1), 30 + 12 * chance(i, 2), -6 - i * 0.7, 1.2, 1.2, 1.2, 'purplelight')));
  // wreckage: a boat on end, casks, a wheel
  out.push(...[0, 1, 2, 3, 4].map(i => limb([[8 + i * 0.5, 11, 18 + i * 0.4, 0.9], [15 + i * 1.5, 20 - i * 1.4, 19.6 - i * 1.4, 0.7]], i & 1 ? 'brown' : 'wood')), ...[[-13, 14, 5], [-19, 13, -3]].map(([x, y, z], i) => limb([[x - 2.2, y, z, 2], [x + 2.2, y + 1, z + 1, 2]], (a, b, c, t) => abs(t - 0.2) < 0.07 || abs(t - 0.8) < 0.07 ? 'gold' : 'wood')));
  // the sea, torn into waves
  const sea = (x, z) => 12.4 + 1.6 * sin(x * 0.36 + 0.6 * sin(z * 0.3)) + 1.3 * sin(z * 0.44 + x * 0.12), roots = [[14, 14], [-19, 11], [19, -8], [-14, -18], [4, 21], [19, 6], [0, -10]];
  out.push(...roots.flatMap(([x, z], k) => circle(k === 6 ? 14 : 7, (g, i) => { const r = (k === 6 ? 10.4 : 3.4); return bend([[x + cos(g) * r, 11, z + sin(g) * r, 1.1], [x + cos(g) * r * 1.2, 14 + 2 * chance(i, k), z + sin(g) * r * 1.2, 0.8], [x + cos(g) * r * 1.5, 15 + 3 * chance(i, k), z + sin(g) * r * 1.5, 0.3]], i & 1 ? 'pale' : 'sky', 2); })));
  out.push({ lo: [-23, 9, -23], hi: [23, 17, 23], at: (x, y, z) => { const q = hypot(x, z), h = sea(x, z); if (q > 22.8) return null; return y > h ? null : y > h - 1 ? h > 14.4 ? 'pale' : h > 13 ? 'sky' : noise(x * 0.8, 1, z * 0.8, 3) > 0.7 ? 'pale' : 'blue' : 'blue'; } });
  return out;
} };

// ---------------------------------------------------------------- a ringed giant with its moons, in a cradle of gold
const planet = { high: 88, parts: () => {
  const O = [0, 56, 0], N = unit([0.34, 1, 0.22]), U = unit(cross(N, [0, 0, 1])), V = cross(N, U), R = 13.4, at = (g, r, h = 0) => add(add(add(O, U, cos(g) * r), V, sin(g) * r), N, h);
  const bands = ['ash', 'copper', 'sand', 'pale', 'orange', 'copper', 'pale', 'sand', 'copper', 'orange', 'sand', 'wood', 'copper', 'ash'];
  return [
    // the giant: bands that swirl into each other, a storm like an eye, lights at its poles
    { lo: add(O, [-R, -R, -R]), hi: add(O, [R, R, R]), at: (x, y, z) => { const p = sub([x, y, z], O), r = hypot(...p); if (r > R) return null; if (r < R - 1.8) return 'copper'; const h = dot(p, N) / R, g = atan2(dot(p, V), dot(p, U)), e = hypot((wrap((g - 1.9) / (2 * PI) + 0.5) - 0.5) * 2 * PI * 1.1, (h + 0.3) * 2.3); if (e < 0.52) return e < 0.16 ? 'orange' : e < 0.32 ? 'red' : e < 0.42 ? 'copper' : 'pale'; const pull = e < 1 ? (1 - e) * 0.1 * (h > -0.3 ? 1 : -1) : 0, w = h + pull + 0.022 * sin(g * 5 + h * 9) + 0.014 * sin(g * 11 - h * 20); return abs(w) > 0.94 ? 'bluelight' : bands[max(0, min(13, floor((w + 1) * 7)))]; } },
    // its rings: six, with gaps, and ice and rock along them
    hoop(O, N, 19.5, 4, 0.42, (g, o, d) => { const k = d + 4; return k < 0.9 ? 'gray' : k < 1.3 ? null : k < 3 ? wrap(g * 90) < 0.12 ? 'ash' : 'sand' : k < 3.5 ? 'copper' : k < 4.9 ? 'pale' : k < 5.5 ? null : k < 6.5 ? 'gold' : k < 6.9 ? null : wrap(g * 60) < 0.2 ? 'whitelight' : 'glow'; }), ...Array.from({ length: 26 }, (_, i) => { const g = i * 2.4, r = 15.6 + 7.4 * chance(i, 1), s = 0.5 + 0.6 * chance(i, 2); return ball(...at(g, r, 0.7 * (chance(i, 3) - 0.5) * 2), s, s * 0.8, s, i % 3 ? 'pale' : 'ash'); }),
    // four moons: ice, fire, green and grey, and a comet between them
    ball(19, 74, -13, 3.4, 3.4, 3.4, (x, y, z) => noise(x * 1.1, y * 1.1, z * 1.1, 3) > 0.35 ? 'sky' : 'pale'), ball(-17, 70, 10, 2.6, 2.6, 2.6, (x, y, z) => noise(x * 1.3, y * 1.3, z * 1.3, 5) > 0.3 ? 'orangelight' : 'dark'), ball(-15, 39, 14, 2.4, 2.4, 2.4, (x, y, z) => noise(x * 1.2, y * 1.2, z * 1.2, 1) > 0.1 ? 'green' : 'blue'), ball(17, 41, -12, 3, 3, 3, (x, y, z) => noise(x * 1.2, y * 1.2, z * 1.2, 7) > 0.55 ? 'gray' : 'ash'),
    ball(-3, 84, 6, 1.6, 1.6, 1.6, 'whitelight'), ...bend([[-3, 84, 6, 1.5], [3, 85.4, 0, 1.3], [10, 84, -7, 0.9], [18, 79, -14, 0.2]], (x, y, z, t) => t < 0.25 ? 'whitelight' : t < 0.6 ? 'bluelight' : 'sky', 4),
    // the cradle: half a hoop from pole to pole with its scale, and a hand of gold at each
    hoop(O, V, 21.4, 1.1, 1.2, meridian),
    limb([[...at(0, 0, R - 1), 1], [...at(0, 0, 22), 1]], 'iron'), limb([[...at(0, 0, -R + 1), 1], [...at(0, 0, -22), 1]], 'iron'), ball(...at(0, 0, 22.6), 2, 2, 2, 'gold'), limb([[...at(0, 0, 23), 1], [...at(0, 0, 27), 0.2]], 'gold'), ...[1, -1].map(k => hoop(at(0, 0, k * (R + 0.6)), N, 3, 0.9, 0.7, 'gold')),
    // the stem: three strands that part into feet like claws
    ball(...add(at(0, 0, -21.6), [0, -1.4, 0]), 3, 2.6, 3, 'gold'), lathe(0, 0, [[29, 1.6], [30, 3.4], [31.4, 3.4], [32, 2.4], [35, 1.4]], (x, y) => y > 30 && y < 31 ? 'glow' : 'gold'), bar([0, 32, 0], add(at(0, 0, -21.6), [0, -1, 0]), 1.4, 'gold'), ...circle(3, g => bend(Array.from({ length: 7 }, (_, i) => { const t = i / 6, a = g + t * 4.4, r = 2 + 9.6 * max(0, t - 0.45) ** 1.3 * 2; return [cos(a) * r, 31 - 18 * t, sin(a) * r, 1.6 + 0.5 * t]; }), 'gold', 3)), ball(0, 21, 0, 3, 3, 3, (x, y, z) => abs(y - 21) < 0.5 ? 'gold' : 'glow'),
    // the floor: the night sky, its stars joined up, the signs of the year round it
    ...(() => { const s = Array.from({ length: 22 }, (_, i) => { const g = i * 2.4 + 0.5 * chance(i, 1), r = 6 + 10.6 * sqrt(i / 22); return [cos(g) * r, 12.6, sin(g) * r]; }); return [...s.map((q, i) => ball(...q, i % 4 ? 0.65 : 1, 0.6, i % 4 ? 0.65 : 1, 'whitelight')), ...s.flatMap((q, i) => { const n = s.map((p, j) => [hypot(p[0] - q[0], p[2] - q[2]), j]).filter(p => p[1] > i).sort((a, b) => a[0] - b[0])[0]; return n && n[0] < 8 ? [bar(add(q, [0, -0.5, 0]), add(s[n[1]], [0, -0.5, 0]), 0.3, 'sky')] : []; })]; })(),
    { lo: [-23.4, 9, -23.4], hi: [23.4, 13.4, 23.4], at: (x, y, z) => { const q = hypot(x, z), g = wrap(atan2(z, x) / (2 * PI)); if (q > 23.2) return null; if (q > 18) { if (y > 13) return q > 22.2 || q < 18.9 ? 'gold' : null; if (y < 12) return q > 22.4 ? y > 10.2 && y < 11 ? 'glow' : 'gold' : 'dark'; const k = wrap(g * 24), u = (k - 0.5) * 2 * PI / 24 * 20.5 * 2.4 + 4; return sign(floor(g * 24) * 5 + 2, u, (q - 18.9) * 2.4) && y > 12.3 ? 'gold' : k < 0.05 ? 'gold' : 'dark'; } return y > 12 ? null : 'blue'; } },
  ];
} };
// the half hoop: only the side away from the front, marked in degrees
function meridian(g, o, d) { return g > 0.02 && g < 0.48 ? null : abs(o) > 0.8 ? 'gold' : d > 0.6 || d < -0.6 ? wrap(g * 72) < 0.35 ? 'dark' : 'pale' : 'gold'; }

// ---------------------------------------------------------------- a listening dish as wide as a house, a call coming in
const dish = { high: 92, parts: () => {
  const D = unit([0, 0.84, 0.54]), O = [0, 45, -6], U = [1, 0, 0], V = cross(D, U), at = (g, r, t) => add(add(add(O, U, cos(g) * r), V, sin(g) * r), D, t), R = 20, bowl = r => r * r / 46, out = [];
  // the call: rings of light that shrink towards it, and a spark at its eye
  out.push(...[[24, 3.4], [30, 5], [36, 6.6], [42, 8.2]].map(([t, r], i) => hoop(at(0, 0, t), D, r, 0.42, 0.42, (g) => wrap(g * 12 + i * 0.5) < 0.72 ? i & 1 ? 'bluelight' : 'glow' : null)), ball(...at(0, 0, 21.4), 0.9, 0.9, 0.9, 'whitelight'));
  // the eye on its four legs
  out.push(limb([[...at(0, 0, 15), 2.4], [...at(0, 0, 18), 2.4]], (x, y, z, t) => abs(t - 0.5) < 0.12 ? 'glow' : 'pale'), limb([[...at(0, 0, 13.4), 1], [...at(0, 0, 15), 2]], 'gold'), limb([[...at(0, 0, 18), 1.2], [...at(0, 0, 20.4), 0.5]], 'redlight'), ...circle(4, g => { const a = at(g + PI / 4, 15.4, bowl(15.4)), b = at(g + PI / 4, 1.8, 17), c = at(g + PI / 4, 13, bowl(13)); return [bar(a, b, 0.6, 'iron'), bar(c, at(g + PI / 4, 1.4, 15), 0.42, 'iron'), ...[0.25, 0.5, 0.75].map(t => bar(a.map((q, i) => q + (b[i] - q) * t), c.map((q, i) => q + (at(g + PI / 4, 1.4, 15)[i] - q) * t), 0.35, 'accent'))]; }));
  // the dish: panels in rings, its rim lit, ribs and hoops behind
  out.push({ lo: [-R - 1, 28, -26], hi: [R + 1, 68, 22], at: (x, y, z) => {
    const p = sub([x, y, z], O), t = dot(p, D), r = hypot(...sub(p, D.map(q => q * t))); if (r > R + 0.6 || t < -7 || t > 11) return null; const b = bowl(r), d = t - b, g = wrap(atan2(dot(p, V), p[0]) / (2 * PI)), arc = n => abs(wrap(g * n) - 0.5) / n * 2 * PI * r;
    if (r > R - 0.5) return d > -0.8 && d < 1.3 ? wrap(g * 16) < 0.1 ? 'redlight' : 'gold' : null;
    if (d > -0.3 && d < 0.75) { if (r < 2.6) return 'accent'; const ring = [6.5, 11, 15.5].some(q => abs(r - q) < 0.24), n = r < 6.5 ? 8 : r < 11 ? 16 : 24, e = abs(wrap(g * n + 0.5) - 0.5) / n * 2 * PI * r; return ring || e < 0.24 ? 'gray' : abs(r - 13.2) < 0.5 ? 'accent' : 'pale'; }
    if (d < 0 && d > -4.6 * (1 - r / R) - 1.1) { if (arc(16) > PI / 16 * r - 0.5) return d < -4.6 * (1 - r / R) - 0.3 || d > -0.9 ? 'iron' : wrap(r / 3) < 0.24 ? 'iron' : null; if ([6, 11, 16].some(q => abs(r - q) < 0.5) && d < -4.6 * (1 - r / R)) return 'iron'; } return null;
  } });
  // the pivot, a weight behind to balance it, and a toothed arc that tips it
  out.push(limb([[...at(0, 0, -9), 4.4], [...at(0, 0, -6), 5.4]], (x, y, z, t) => t < 0.12 ? 'gold' : 'gray'), bar([-15, 40.4, -9.4], [15, 40.4, -9.4], 2, (x) => wrap(x / 5) < 0.14 ? 'gold' : 'iron'), slab([0, 31.6, -14.6], [1, 0, 0], D, [6, 3.4, 3.4], (a, b, c) => abs(a) > 5.2 ? 'gold' : wrap(a / 2.6) < 0.5 ? 'yellow' : 'dark'), ...[-4, 4].map(k => bar([k, 40, -9.6], [k, 31, -14.4], 1, 'iron')), cogArc([0, 40.4, -9.4]));
  // the frame: two towers of girders on a turning floor
  out.push(...pair([...[[-19, -9.4], [0, -9.4]].flatMap(([z, e]) => [bar([15, 15, z], [15, 40.4, e], 1.1, 'pale'), bar([19.4, 15, z], [15.4, 38, e], 0.8, 'pale')]), ...[21, 27, 33].flatMap(y => { const t = (y - 15) / 25.4, a = -19 + 9.6 * t, b = -9.4 * t; return [bar([15, y, a], [15, y, b], 0.7, 'accent'), bar([15, y, a], [15, y + 6, b * 1 - 9.4 * 6 / 25.4], 0.55, 'pale'), bar([15, y + 6, a + 9.6 * 6 / 25.4], [15, y, b], 0.55, 'pale')]; }), bar([15, 15.4, -19], [15, 15.4, 0], 1.2, 'gray'), ball(15.6, 40.4, -9.4, 3.2, 3.2, 3.2, (x, y, z) => x > 17.4 ? 'glow' : 'gold')]));
  out.push(lathe(0, -7, [[13, 15.6], [14.6, 15.6]], (x, y, z, g, d, r) => d > r - 1 ? wrap(g * 40) < 0.5 ? 'yellow' : 'dark' : wrap(x / 3.4) < 0.1 || wrap(z / 3.4) < 0.1 ? 'dark' : 'gray'), ...circle(8, g => [ball(cos(g) * 14.4, 12.8, -7 + sin(g) * 14.4, 1.3, 1.3, 1.3, 'iron')]), block(-8, 8, 14.6, 23, -14.4, -3, (x, y, z) => y > 22 ? 'gray' : z > -4 && y > 17.4 && y < 20.4 && wrap(x / 3.2) > 0.2 ? 'amberlight' : y < 15.6 ? 'accent' : 'pale'), bar([6, 23, -6], [6, 29, -6], 0.4, 'iron'), ball(6, 29.4, -6, 0.8, 0.8, 0.8, 'redlight'));
  // two small dishes before it, a hut, a cable run and a wire fence of lamps
  out.push(...pair([15.4].flatMap(X => { const c = [X, 22, 14.6], E = unit([0.1, 0.7, 0.7]); return [lathe(X, 14.6, [[12, 2.6], [13, 2], [20.4, 1.1]], (x, y) => y < 13 ? 'gold' : 'pale'), { lo: add(c, [-6.4, -5, -6.4]), hi: add(c, [6.4, 7, 6.4]), at: (x, y, z) => { const p = sub([x, y, z], c), t = dot(p, E), r = hypot(...sub(p, E.map(q => q * t))); return r < 6 && abs(t - r * r / 15 + 1) < 0.62 ? r > 5.2 ? 'gold' : r > 2.4 && r < 3 ? 'accent' : 'pale' : null; } }, bar(add(c, E, -0.6), add(c, E, 4.4), 0.35, 'iron'), ball(...add(c, E, 4.8), 0.9, 0.9, 0.9, 'redlight')]; })), block(-5, 5, 12, 15, 11, 17, (x, y, z) => z > 16 && y > 13 && abs(x) < 4 ? wrap(x / 1.4) < 0.4 ? 'greenlight' : 'bluelight' : y > 14.2 ? 'gray' : 'dark'), block(-5, 5, 15, 21, 11, 12, (x, y, z) => abs(x) > 4.3 || y > 20.2 ? 'gold' : z > 11.4 ? abs(y - 17.6 - 1.8 * sin(x * 1.7) * cos(x * 0.5)) < 0.45 ? 'greenlight' : 'dark' : 'gray'), ...bend([[0, 12.6, 11, 0.8], [-3, 12.6, 6, 0.8], [2, 13, 1, 0.8], [0, 15, -3, 0.8]], 'dark', 3));
  out.push({ lo: [-23.6, 9, -23.6], hi: [23.6, 12, 23.6], at: (x, y, z) => { const a = max(abs(x), abs(z)), o = oct(x, z), q = hypot(x, z + 7); if (a > 23.4 || o > 27) return null; if (o > 25.8 || a > 22.2) return y > 11 ? wrap((x + z) / 4) < 0.5 ? 'yellow' : 'dark' : 'gray'; if (y > 11.4) return abs(q - 14.4) < 0.7 ? 'iron' : null; return abs(q - 17) < 0.4 ? 'glow' : wrap(x / 6) < 0.05 || wrap(z / 6) < 0.05 ? 'dark' : 'gray'; } });
  return out;
} };
function cogArc(c) { return { lo: [-1.4, 24, -24], hi: [1.4, 42, 0], at: (x, y, z) => { const q = hypot(y - c[1], z - c[2]), g = atan2(y - c[1], z - c[2]); return abs(x) > 1.3 || g > -0.7 || g < -2.9 ? null : q > 11 && q < 12.6 ? 'gold' : q >= 12.6 && q < 13.8 && wrap(g * 7) < 0.5 ? 'gold' : null; } }; }

export const GRAND_D = { obelisk, scarab, idol, lava, wizard, anchor, planet, dish };
