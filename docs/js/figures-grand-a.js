// The first of the centrepieces drawn anew as great monuments (grand-kit.js has the parts): each the small one's idea at its most
// dramatic. high: how far up the drawing goes, where that is over 64. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, pair, circle, bend, blade, plume, tri, lathe, hoop, bar, mast, scales, fire, tongue, crag, stone, wing, noise, chance, wrap, mix, add, unit } from './grand-kit.js';
import { signAt, SIGN_COUNT } from './hud.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI } = Math;

// ---------------------------------------------------------------- a dragon on its crag, wings up, breathing fire
const HIDE = scales('accent', 'ash', 1.9, 0.2), BELLY = (x, y, z) => wrap((y * 0.8 - z * 0.5) / 1.9) < 0.26 ? 'gold' : 'sand';
const dragonWing = () => {
  const W = [15.5, 65, -9], E = [10.5, 55.5, -9.5], S = [4, 47, -3], tips = [[23.4, 69.5, -12], [23.4, 56, -15.5], [22, 44, -15], [16, 35, -12]], skin = (x, y, z, b) => b[0] > 0.82 || min(b[1], b[2]) < 0 ? 'accent' : wrap((x * 0.7 + y * 0.35 + 3 * noise(x * 0.2, y * 0.2, z * 0.2)) / 4.4) < 0.1 ? 'copper' : b[0] < 0.13 ? 'red' : 'rose';
  const out = [...bend([[...S, 2.7], [...E, 2.1], [...W, 1.4]], HIDE), ...bend([[...W, 1.1], [18, 70.5, -8, 0.7], [18.4, 73, -5.5, 0.15]], 'pale')];
  tips.forEach((t, i) => out.push(...bend([[...W, 1.15], [...add(mix(W, t, 0.5), [0.9, 1.6 - i * 0.4, 0.8]), 0.85], [...t, 0.35]], 'accent'), limb([[...t, 0.5], [...add(t, unit(mix([0, 0, 0], [t[0] - W[0], t[1] - W[1], t[2] - W[2]], 1)), 1.6), 0.1]], 'pale')));
  tips.slice(1).forEach((t, i) => { const m = mix(mix(tips[i], t, 0.5), W, 0.24); out.push(tri(W, tips[i], m, 0.42, skin), tri(W, m, t, 0.42, skin)); });
  const m = mix(mix(tips[3], [5, 38, -6], 0.5), E, 0.25); out.push(tri(E, W, tips[3], 0.42, skin), tri(E, tips[3], m, 0.42, skin), tri(E, m, [4, 38, -5], 0.42, skin), tri(E, [4, 38, -5], S, 0.42, skin));
  return out;
};
const dragon = { high: 76, parts: () => {
  const neck = [[0, 40, 1, 6.6], [0, 49, 5.5, 5], [0, 57, 2.5, 3.9], [0, 63.5, 3, 3.5], [0, 66.5, 7, 3.4]];
  return [
    // the head: eyes, brows, horns, a crest, teeth, and what comes out of it
    ...pair([ball(2.75, 67.4, 10.4, 0.95, 0.9, 1.4, 'amberlight'), limb([[1.6, 69, 8, 1], [3.2, 68.8, 11.6, 0.75]], HIDE), ball(1.1, 66, 17.3, 0.5, 0.45, 0.6, 'dark'),
      ...bend([[2, 69, 6.5, 1.4], [4, 72, 2.5, 1.15], [4.6, 73.5, -2.5, 0.75], [3.8, 75.6, -5.5, 0.15]], (x, y, z, t) => wrap(t * 7) < 0.25 ? 'sand' : 'pale'), limb([[3, 66.5, 6, 0.9], [5.4, 67, 1.5, 0.15]], 'pale'), limb([[2.8, 64.5, 6.5, 0.8], [4.8, 63.4, 2.8, 0.15]], 'pale'),
      ...[0, 1, 2, 3].map(i => limb([[1.75 - i * 0.12, 64.5, 11.5 + i * 1.6, 0.5], [1.75 - i * 0.12, 63, 11.7 + i * 1.6, 0.12]], 'pale')), ...[0, 1, 2].map(i => limb([[1.6, 61.6 - i * 0.8, 11.6 + i * 1.5, 0.42], [1.6, 63 - i * 0.8, 11.9 + i * 1.5, 0.12]], 'pale'))]),
    ...bend([[0, 62.4, 12.6, 1.1], [0, 60, 16.5, 2.2], [0, 56, 20, 3.3], [0, 51, 21.4, 2.6]], fire), ...[[2.6, 50.5, 21, 1.4], [-2.4, 49, 21.6, 1.2], [0.4, 46.6, 22, 0.9]].map(q => ball(q[0], q[1], q[2], q[3], q[3] * 1.5, q[3], 'redlight')),
    ball(0, 67, 8.4, 3.5, 3, 4.2, HIDE), limb([[0, 66.6, 10, 2.7], [0, 65.8, 16.6, 1.7]], HIDE), limb([[0, 63.2, 8.5, 2.2], [0, 60.6, 15.6, 1.1]], HIDE),
    // spines down the back
    ...[[67.5, -0.6, 2.4], [62.5, -1.6, 2.7], [57, -2, 3], [51.5, -0.8, 3.3], [46, -4, 3.6], [40.5, -6.6, 3.5], [35, -9.6, 3], [30.6, -12.4, 2.6]].map(([y, z, l]) => blade([0, y - 1.6, z + 1.2], [0, y + l * 0.8, z - l], [1, 0, 0], 1.6, (s) => s > 0.5 ? 'pale' : 'gold', { thick: 0.55, point: 0.05 })),
    ...bend(neck, (x, y, z) => abs(x) < 2.8 && z > (y < 49 ? 6.4 + (y - 40) * 0.36 : y < 57 ? 9.6 - (y - 49) * 0.45 : 5) ? BELLY(x, y, z) : HIDE(x, y, z)),
    ...pair([...dragonWing(),
      // forelegs over the edge of the rock, and haunches
      ...bend([[5, 41, 3, 3.4], [8, 36, 7.5, 2.5], [6.8, 30, 9.5, 2]], HIDE), ...[-1.5, 0, 1.5].map(d => limb([[6.8 + d * 0.6, 29.6, 10, 1], [6.8 + d, 28.4, 13, 0.8], [6.8 + d * 1.1, 26, 14, 0.15]], (x, y, z, t) => t > 0.5 ? 'pale' : 'accent')),
      ball(6.6, 33.5, -5, 4.6, 6.4, 6.6, HIDE), ...bend([[8, 30, -3, 3], [9.4, 26.6, 2, 2], [9, 26, 4.6, 1.7]], HIDE), ...[-1.4, 0, 1.4].map(d => limb([[9 + d * 0.6, 26, 5, 0.9], [9.2 + d, 25.4, 7.8, 0.7], [9.2 + d, 23.6, 8.6, 0.12]], (x, y, z, t) => t > 0.5 ? 'pale' : 'accent'))]),
    limb([[0, 32, -7, 6.2], [0, 38, -2, 7.4], [0, 43, 1.5, 6.6]], (x, y, z) => abs(x) < 4 && z > 3 ? BELLY(x, y, z) : HIDE(x, y, z)),
    // the tail, once round the rock
    ...bend([[0, 31, -11, 4.6], [9, 27, -15, 3.8], [17, 23, -8, 3.1], [17.5, 19, 5, 2.6], [8, 16, 16, 2.1], [-6, 14, 18, 1.6], [-15, 13.5, 11, 1.1], [-19, 15, 5, 0.6]], (x, y, z, t) => HIDE(x, y, z), 6), tri([-19, 14.5, 6], [-22.5, 18.5, 3.5], [-17.4, 19.8, 1.4], 0.6, 'red'),
    crag(0, 0, 9, 30, 16.5, 10, 3, (x, y, z, deep) => { const n = noise(x * 0.24, y * 0.16, z * 0.24, 7); return abs(n) < 0.05 && deep < 1.6 ? 'orangelight' : stone(x, y, z); }),
    // what others left behind on it
    ...[[14, 9, 16, 0.3], [-13, 9, 15, -0.5], [-17, 9, -9, 0.2]].flatMap(([x, y, z, l]) => [bar([x, y, z], [x + l * 9, y + 9, z], 0.45, 'iron'), bar([x + l * 6 - 1.6, y + 6.4, z], [x + l * 6 + 1.6, y + 6 + l, z], 0.45, 'gold')]),
    ...Array.from({ length: 70 }, (_, i) => { const g = chance(i, 1) * 6.28, q = 15 + 6 * chance(i, 2); return ball(cos(g) * q, 9.4 + 1.6 * chance(i, 3) * max(0, 1 - (q - 15) / 6), sin(g) * q, 0.8, 0.5, 0.8, i % 9 ? 'gold' : i % 2 ? 'redlight' : 'bluelight'); }),
  ];
} };

// ---------------------------------------------------------------- a phoenix rising out of its fire
const phoenix = { high: 78, parts: () => {
  const long = plume('orange', 'red', 'amberlight', 'gold', 0.8), mid = plume('red', 'plum', 'orange', 'gold', 0.72), top = plume('yellow', 'orange', 'gold', 'orange', 0.7), arm = [[3.5, 47, -1], [9.5, 53.5, -3], [14.5, 61, -4], [18, 69, -3.5]];
  const tail = (g, k) => bend([[0, 36, -3, 2], [sin(g) * 5, 28, -6 - k, 1.6], [sin(g) * 13, 20, -5 + 6 * cos(g * 2), 1.35], [sin(g) * 19, 15 + 3 * k, 4 + 3 * k, 1.2]], (x, y, z, t) => wrap(t * 9) < 0.2 ? 'gold' : t > 0.8 ? 'amberlight' : t > 0.4 ? 'orange' : 'red', 7);
  return [
    ...pair([ball(1.9, 60.4, 5.6, 0.7, 0.75, 0.9, 'whitelight'), ...wing(arm, [
      [9, 0.42, 1, [0.9, -0.55, -0.05], [0.42, 1, 0], 12, 9.2, 1.75, long, -0.6], [9, 0.05, 0.6, [0.35, -1, -0.05], [0.95, -0.42, 0], 13.5, 12, 1.75, long, -0.9],
      [10, 0.1, 0.98, [0.4, -1, 0], [0.7, 0.75, 0], 8.4, 5.4, 1.5, mid, 0.2], [11, 0.05, 0.96, [0.4, -1, 0], [0.8, 0.5, 0], 4.6, 3, 1.2, top, 1]]), ...bend(arm.map((q, i) => [...q, [2.8, 2.1, 1.6, 0.9][i]]), scales('red', 'orange', 1.7))]),
    // head: beak, and a crest of fire
    limb([[0, 59.4, 6, 1.5], [0, 58.8, 9.4, 0.85], [0, 57.2, 10.6, 0.15]], (x, y, z) => y < 58.5 && z < 9 ? 'orange' : 'gold'), ...[-2, -1, 0, 1, 2].flatMap(i => bend([[i * 0.7, 62, 2, 0.8], [i * 1.7, 66.5, -0.5, 0.75], [i * 2.6, 70 - abs(i), -4, 0.9], [i * 2.7, 71 - abs(i), -5.4, 0.2]], (x, y, z, t) => t > 0.62 ? 'amberlight' : 'gold', 3)),
    ball(0, 60, 3.4, 2.9, 2.9, 3.6, scales('red', 'orange', 1.1)), ...bend([[0, 59, 2.6, 2.5], [0, 54.5, 1, 2.5], [0, 49, 1.4, 4], [0, 43, 0, 5.3], [0, 37, -2, 3.6]], (x, y, z) => z > 2 && abs(x) < 3.4 ? scales('yellow', 'orange', 1.5)(x, y, z) : scales('red', 'gold', 1.4)(x, y, z)),
    ...pair([...bend([[2.6, 39, 0.5, 2.2], [3.4, 35, 2, 1.3], [3.2, 31.6, 1.6, 0.9]], (x, y, z, t) => t > 0.55 ? 'gold' : 'orange'), ...[-1, 0, 1].map(d => limb([[3.2, 31.4, 1.6, 0.7], [3.2 + d * 1.5, 30.4, 3.8, 0.5], [3.2 + d * 1.8, 28.8, 4.6, 0.1]], 'gold'))]),
    ...[-1.25, -0.65, 0, 0.65, 1.25].flatMap((g, i) => [ball(sin(g) * 19, 15 + 3 * (i & 1) + 1, 4 + 3 * (i & 1), 2.3, 2.6, 1, (x, y, z) => { const q = hypot(x - sin(g) * 19, y - 16 - 3 * (i & 1)); return q < 0.9 ? 'whitelight' : q < 1.6 ? 'bluelight' : 'amberlight'; }), ...tail(g, i & 1)]),
    // the fire, thick in the middle and lower at the edge, and embers over it
    ...tongue([0, 11, -1], 1, 1, 25, 6, 1, fire), ...circle(7, (g, i) => tongue([cos(g) * 6, 10, sin(g) * 6], g, 4 + 2 * (i & 1), 17 + 6 * chance(i, 5), 3.2, 0.9, fire)), ...circle(13, (g, i) => tongue([cos(g) * 12.5, 9, sin(g) * 12.5], g, 4.5, 8 + 7 * chance(i, 6), 2.5, 0.8, fire)),
    ...Array.from({ length: 26 }, (_, i) => { const g = i * 2.4, q = 5 + 15 * chance(i, 8); return ball(cos(g) * q, 24 + 34 * chance(i, 9), sin(g) * q * 0.7, 0.55, 0.7, 0.55, i % 3 ? 'orangelight' : 'amberlight'); }),
    // logs, ash and hot stones, in a ring of black rock
    ...circle(8, (g, i) => [limb([[cos(g) * 16, 10.4, sin(g) * 16, 1.5], [cos(g + 0.4) * 4, 14, sin(g + 0.4) * 4, 1.3]], (x, y, z) => noise(x, y, z, i) > 0.35 ? 'orangelight' : hypot(x, z) > 14.8 ? 'brown' : 'dark')]),
    ...circle(18, (g, i) => [ball(cos(g) * 19.6, 9.8, sin(g) * 19.6, 3, 2.2 + chance(i, 4) * 1.4, 2.6, (x, y, z) => noise(x, y, z, i) > 0.7 ? 'redlight' : 'dark')]), lathe(0, 0, [[9, 19], [10.4, 18]], (x, y, z) => noise(x * 0.7, 2, z * 0.7, 3) > 0.1 ? 'orangelight' : 'dark'),
  ];
} };

// ---------------------------------------------------------------- a griffin rearing, talons out
const griffin = { high: 76, parts: () => {
  const long = plume('brown', 'dark', 'pale', 'sand', 0.8), mid = plume('wood', 'brown', 'sand', 'dark', 0.7), top = plume('sand', 'wood', 'gold', 'brown', 0.7), arm = [[4, 48, -4], [10, 54, -7], [14.5, 62, -8], [18, 69.5, -7]], fur = (x, y, z) => wrap((abs(x) * 0.8 + z * 0.6 + 0.5 * sin(y * 0.6)) / 2.6) < 0.16 && wrap(y / 3.1 + floor((abs(x) * 0.8 + z * 0.6) / 2.6) * 0.37) < 0.55 ? 'copper' : 'sand', ruff = (x, y, z) => scales('pale', 'ash', 1.7)(x, y, z);
  return [
    ...pair([ball(2.35, 62.8, 8.2, 0.8, 0.8, 1, 'amberlight'), limb([[1.5, 64.3, 6.4, 0.8], [2.8, 63.9, 9.6, 0.6]], 'pale'), limb([[2.4, 65, 4, 1.3], [3.8, 69.4, 2, 0.25]], (x, y, z, t) => t > 0.6 ? 'brown' : 'pale'),
      ...wing(arm, [[9, 0.42, 1, [0.9, -0.6, -0.1], [0.45, 1, -0.05], 13, 6.5, 1.8, long, -0.6], [9, 0.05, 0.6, [0.4, -1, -0.12], [0.95, -0.45, -0.08], 16, 13, 1.8, long, -0.9], [10, 0.1, 0.98, [0.4, -1, 0], [0.7, 0.75, 0], 9.6, 4.4, 1.5, mid, 0.2], [11, 0.05, 0.96, [0.4, -1, 0], [0.8, 0.5, 0], 5, 2.6, 1.2, top, 1]]),
      ...bend(arm.map((q, i) => [...q, [3, 2.3, 1.7, 0.9][i]]), scales('wood', 'brown', 1.3)),
      // hind legs, planted
      ball(5.6, 27, -4.5, 4.4, 6.4, 5.4, fur), ...bend([[7, 24, -4, 3], [8, 18.5, 0.5, 2.1], [7.4, 14.5, -2.4, 1.6], [7.6, 13, 1, 1.9]], fur), ...[-1.4, 0, 1.4].map(d => ball(7.6 + d, 12.4, 3.2, 0.9, 1, 1.4, 'sand')), ...[-1.4, 0, 1.4].map(d => limb([[7.6 + d, 12.2, 4.4, 0.4], [7.6 + d, 11.4, 5.4, 0.1]], 'dark'))]),
    // one foreleg raised to strike, one lower
    ...[[1, 44, 15.5, 6.6], [-1, 37, 14.4, 7.4]].flatMap(([k, y, z, x]) => [...bend([[4 * k, 45, 3, 3.2], [7.4 * k, 42 + (y - 40) * 0.4, 8.5, 2.2], [x * k, y, z, 1.4]], (a, b, c, t) => t > 0.55 ? wrap(t * 13) < 0.3 ? 'orange' : 'gold' : scales('brown', 'wood', 1.4)(a, b, c)), ...[-1.7, -0.5, 0.7, 1.8].map((d, i) => limb([[x * k, y, z, 0.95], [x * k + d * 1.2, y + 1.4 - abs(d) * 0.5, z + 2.8, 0.75], [x * k + d * 1.4, y - 0.8, z + 4.6, 0.12]], (a, b, c, t) => t > 0.55 ? 'dark' : 'gold'))]),
    limb([[0, 61.8, 9, 1.9], [0, 61, 12.6, 1.25], [0, 58.6, 14, 0.2]], (x, y, z) => y < 60.4 && z < 11.6 ? 'orange' : 'gold'), limb([[0, 59.6, 9, 1.2], [0, 58, 11.4, 0.5]], 'orange'), ball(0, 62.4, 5.6, 3.3, 3.3, 4.2, ruff),
    // the ruff: feathers that hang from the neck
    ...[[56.5, 5, 4.2, 13], [52.5, 6.2, 5.2, 15], [48.4, 7.2, 5.4, 17]].flatMap(([y, r, l, m], k) => circle(m, (g, i) => [blade([cos(g) * (r - 2.4), y + 2, 2.4 + sin(g) * (r - 2.4)], [cos(g) * r, y - l, 2.6 + sin(g) * r], [cos(g), 0.15, sin(g)], 1.35, plume('pale', 'ash', k > 1 ? 'sand' : 'pale', 'ash'), { thick: 0.55 })])),
    ...bend([[0, 60, 4, 3.3], [0, 54, 2.4, 4.2], [0, 47, 2, 5.8], [0, 39, 0, 6], [0, 31, -3, 5.4], [0, 26, -5, 5]], (x, y, z) => y > 44 ? ruff(x, y, z) : y > 38 + noise(x, y, z, 2) ? scales('wood', 'brown', 1.5)(x, y, z) : fur(x, y, z)),
    ...bend([[0, 26, -9, 1.8], [-3, 20, -15, 1.4], [-10, 21, -17, 1.2], [-14, 28, -15, 1.1], [-12, 34, -13, 1]], fur), ball(-11.6, 36, -12.6, 2.3, 3, 2.3, (x, y, z) => noise(x * 2, y, z * 2) > 0 ? 'brown' : 'wood'),
    // a broken column under it, with leaves carved round
    crag(0, 0, 9, 11.8, 18.5, 14, 6, stone), ...circle(11, (g, i) => [ball(cos(g) * 17.6, 10, sin(g) * 17.6, 2.4, 1.6 + 1.4 * chance(i, 3), 2.2, stone)]),
  ];
} };

// ---------------------------------------------------------------- a whale leaping clear of the sea
const whale = { high: 74, parts: () => {
  const spine = [[0, 14, -15, 3.4], [0, 23, -12, 6], [0, 34, -7, 8.8], [0, 46, -1, 9.6], [0, 57, 6, 8.2], [0, 65.5, 12, 4.6], [0, 68.6, 15, 1.6]], C = (y) => { const c = CV; let i = 1; while (i < c.length - 1 && c[i][1] < y) i++; const t = max(0, min(1, (y - c[i - 1][1]) / (c[i][1] - c[i - 1][1]))); return mix(c[i - 1], c[i], t); };
  const CV = [[0, 14, -15, 3.4], [0, 23, -12, 6], [0, 34, -7, 8.8], [0, 46, -1, 9.6], [0, 57, 6, 8.2], [0, 65.5, 12, 4.6], [0, 68.6, 15, 1.6]];
  const skin = (x, y, z) => { const c = C(y), up = (z - c[2]) * 0.86 - (y - c[1]) * 0.5, jaw = c[3] * 0.2 + (y > 50 ? (y - 50) * 0.16 : 0); if (up > jaw) return y > 28 && wrap((x + 40) / 2.05) < 0.3 ? 'gray' : 'pale'; if (up > jaw - 0.8 && y > 42) return 'dark'; const b = noise(x * 0.8, y * 0.8, z * 0.8, 9); return b > 1.02 ? 'ash' : up < -c[3] * 0.62 ? 'dark' : 'blue'; };
  const spray = (x, y, z, t) => t > 0.66 ? 'pale' : t > 0.34 ? 'sky' : 'water', foam = (x, y, z) => { const q = hypot(x, z), h = 1.3 * sin(q * 0.95) + 0.7 * sin(x * 0.55 + z * 0.3); return h; };
  return [
    ...pair([ball(8.1, 55.4, 7.4, 0.9, 0.9, 1.1, 'dark'), ball(8.2, 55.5, 7.2, 1.2, 1.6, 1.8, 'pale'),
      // the long flippers thrown wide, knobbed along the front edge
      ...[0, 1, 2, 3, 4, 5].map(i => ball(9.8 + i * 2.35, 45.4 + i * 1.75 + 0.6, 4.6 - i * 0.2, 1, 1, 0.9, 'blue')), blade([6.5, 43.5, 3], [23.6, 55.5, 3.4], [0.1, -0.15, 1], 3.1, (s, u) => abs(u) > 0.8 ? 'blue' : 'pale', { thick: 0.7, point: 0.45, c: -1 }), blade([6.5, 43.5, 2], [23.6, 55.5, 2.4], [0.1, -0.15, 1], 3.2, 'blue', { thick: 0.8, point: 0.45, c: -1 }),
      ...Array.from({ length: 9 }, (_, i) => { const y = 56 + chance(i, 1) * 10, c = C(y); return ball((c[3] - 0.2) * 0.72, y, c[2] - c[3] * 0.62, 0.65, 0.65, 0.65, 'ash'); })]),
    blade([0, 36, -15], [0, 38.5, -21], [1, 0, 0], 2.6, 'dark', { thick: 0.9, point: 0.1 }), ...bend(spine, skin, 5),
    // the water it throws up: a crown of jets, sheets that run down off it, and drops
    ...circle(12, (g, i) => tongue([cos(g) * 9.5, 13, -10 + sin(g) * 8.5], g, 6 + 3 * chance(i, 2), 14 + 13 * chance(i, 3), 3, 0.25, spray)), ...circle(14, (g, i) => tongue([cos(g) * 14, 12, -5 + sin(g) * 12.5], g, 5, 5 + 7 * chance(i, 4), 2.9, -0.2, spray)),
    ...pair([bend([[7.6, 36, -8, 0.9], [9.2, 28, -9, 1.2], [9, 18, -10, 1.6]], 'sky')].flat()),
    ...Array.from({ length: 54 }, (_, i) => { const g = i * 2.4, q = 11 + 11 * chance(i, 5), s = 0.45 + 0.55 * chance(i, 7); return ball(cos(g) * q, 20 + 27 * chance(i, 6) ** 1.6, -5 + sin(g) * q * 0.8, s, s * 1.4, s, i % 3 ? 'sky' : 'pale'); }),
    // the sea
    { lo: [-23.8, 9, -23.8], hi: [23.8, 16, 23.8], at: (x, y, z) => { const q = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071), h = foam(x, y, z), t = 13.4 + h; if (q > 23.6 || y > t) return null; if (q > 22.6 && y < 10.6) return 'gold'; return y > t - 0.9 && h > 1.1 ? 'pale' : h > 0.4 ? 'sky' : h > -0.7 ? 'water' : 'blue'; } },
  ];
} };

// ---------------------------------------------------------------- a great beam engine at work
const engine = { high: 74, parts: () => {
  const brick = (x, y, z) => { const r = floor(y / 1.7), a = abs(x) > 23 || false, u = (abs(z) % 100 + x + (r & 1) * 1.7) / 3.4; return wrap(y / 1.7) < 0.2 || wrap(u) < 0.1 ? 'ash' : chance(floor(u), r) > 0.8 ? 'brown' : 'red'; }, rivet = (m, k = 2.4) => (x, y, z) => m, fw = [15, 26, 5];
  const spokes = Array.from({ length: 8 }, (_, i) => { const g = i * PI / 4 + 0.2; return bar([14.6, 26 + sin(g) * 2, 5 + cos(g) * 2], [14.6, 26 + sin(g) * 13.4, 5 + cos(g) * 13.4], 0.85, (x, y, z, t) => t > 0.44 && t < 0.56 ? 'gold' : 'red'); });
  const bm = (t) => [-15 + 30 * t, 57.5 - 7 * (t - 0.5), 5];
  return [
    // the beam: two sides of open iron with a gold edge
    { lo: [-17, 50, 2.6], hi: [17, 66, 7.4], at: (x, y, z) => { const v = y - (57.5 - x * 0.233), h = 4.4 * (1 - (abs(x) / 17.5) ** 1.8) + 1.1, a = abs(v); if (a > h || abs(z - 5) > 2.3) return null; if (abs(z - 5) < 1.1) return a < h - 1.1 && abs(x) > 3 ? null : 'iron'; if (a > h - 1.1) return 'gold'; return abs(x) < 2.6 || abs(wrap((x + v) / 5.2) - 0.5) < 0.12 || abs(wrap((x - v) / 5.2) - 0.5) < 0.12 || abs(x) > 14.4 ? 'copper' : null; } },
    hoop([0, 57.5, 5], [0, 0, 1], 1.6, 1.6, 3.6, (g, o, d) => abs(o) > 2.8 ? 'gold' : 'iron'),
    // the frame: four fluted columns to a wide top, braced
    ...pair([...[[-1, -1], [1, 1]].map(([k]) => null).filter(Boolean), lathe(6.6, 10.2, [[15, 2.4], [17, 2.4], [17.2, 1.7], [47, 1.3], [47.2, 2.2], [49.6, 2.4]], (x, y, z, g, d, r) => y < 17 || y > 47.2 ? 'gold' : wrap(g * 8) < 0.3 && d > r - 0.5 ? 'dark' : 'iron'), lathe(6.6, -0.2, [[15, 2.4], [17, 2.4], [17.2, 1.7], [47, 1.3], [47.2, 2.2], [49.6, 2.4]], (x, y, z, g, d, r) => y < 17 || y > 47.2 ? 'gold' : wrap(g * 8) < 0.3 && d > r - 0.5 ? 'dark' : 'iron'),
      bar([6.6, 20, -0.2], [6.6, 46, 10.2], 0.6, 'copper'), bar([6.6, 46, -0.2], [6.6, 20, 10.2], 0.6, 'copper'), limb([[6.6, 51, 9.4, 1.2], [1.4, 57, 7.9, 1.3]], 'iron'), limb([[6.6, 51, 0.6, 1.2], [1.4, 57, 2.1, 1.3]], 'iron')]),
    { lo: [-10, 49.6, -3], hi: [10, 51.8, 13], at: (x, y, z) => abs(x) > 8 && abs(z - 5) > 6.6 ? null : y > 51 || y < 50.2 ? 'gold' : 'iron' },
    // the cylinder, with its rod and its bands, on the left
    lathe(-14.6, 5, [[43, 0.8], [62, 0.8]], 'pale'), lathe(-14.6, 5, [[15, 6.6], [17, 6.6], [17.2, 5.4], [38, 5.4], [38.2, 6.4], [40, 6.4], [41.2, 4], [43, 2], [44.4, 1.7]], (x, y, z, g, d, r) => { if (y < 17 || y > 38.2 && y < 40) return wrap(g * 14) < 0.3 && d > r - 0.7 ? 'dark' : 'gold'; if (y > 40) return y > 42.6 ? 'gold' : 'copper'; const b = wrap((y - 17) / 5.3); return b < 0.17 ? 'gold' : wrap(g * 18) < 0.16 ? 'brown' : 'wood'; }),
    // the crank, its rod and the flywheel on the right
    ...bend([[14.6, 54, 5, 0.9], [14.8, 45, 7, 1.35], [15, 34, 10.6, 0.9]], (x, y, z, t) => wrap(t * 5) < 0.12 ? 'gold' : 'iron'), limb([[15, 34, 10.6, 1.7], [15, 26, 5, 2]], 'copper'), ball(15, 34, 10.6, 2.2, 2, 2, 'gold'),
    hoop(fw, [1, 0, 0], 14.6, 1.5, 1.9, (g, o, d) => abs(o) > 1.2 ? d > 0.6 ? 'gold' : 'red' : 'iron', { teeth: 44, deep: 1.1 }), ...spokes, hoop(fw, [1, 0, 0], 1.5, 1.7, 3.4, (g, o) => abs(o) > 2.4 ? 'gold' : 'iron'),
    // the governor, spinning
    lathe(-1, 14.6, [[15, 2], [16.4, 2], [16.6, 0.7], [32, 0.6], [33, 1.3], [34, 0.2]], (x, y) => y < 16.5 || y > 32 ? 'gold' : 'iron'), ...[1, -1].flatMap(k => [bar([-1, 32, 14.6], [-1 + k * 5, 26, 14.6], 0.45, 'iron'), ball(-1 + k * 5.4, 25.4, 14.6, 1.7, 1.7, 1.7, 'gold'), bar([-1 + k * 4, 27, 14.6], [-1, 22.4, 14.6], 0.4, 'iron')]), lathe(-1, 14.6, [[21.4, 1.6], [23, 1.6]], 'copper'),
    // the boiler lying at the back, riveted, its fire door open, and pipes across to the cylinder
    { lo: [-19, 15, -21.5], hi: [13, 34, -5], at: (x, y, z) => { const q = hypot(y - 24.5, z + 13), e = x < -12 ? (-12 - x) * 0.25 : 0; if (q > 7.8 - e * e) return null; const b = wrap((x + 19) / 6.2); return b < 0.16 ? 'gold' : b > 0.2 && b < 0.32 && wrap(atan2(y - 24.5, z + 13) * 5) < 0.4 ? 'gold' : x > 12 ? q < 3.4 ? 'orangelight' : 'iron' : 'copper'; } },
    block(12, 18.6, 12, 34, -20, -6, (x, y, z) => x > 17.4 && abs(z + 13) < 3.4 && y > 17 && y < 23.6 ? abs(z + 13) < 2.7 && y > 17.6 && y < 23 ? noise(x, y * 1.4, z * 1.4) > 0.2 ? 'amberlight' : 'orangelight' : 'dark' : brick(z, y, x)),
    ...bend([[-8, 32, -13, 1.6], [-8, 39, -12, 1.6], [-11, 41, -6, 1.6], [-14, 40.6, -1.4, 1.6], [-14.6, 36, 0.4, 1.6]], (x, y, z, t) => wrap(t * 6) < 0.16 ? 'gold' : 'copper'), lathe(2, -13, [[31, 3.4], [34, 3.4], [36.4, 2], [37.4, 0.3]], (x, y) => y > 33.4 ? 'gold' : 'copper'),
    lathe(15.4, -13, [[34, 3.8], [36, 3.8], [36.2, 2.9], [62, 2.4], [62.2, 3.4], [65, 3.8]], (x, y, z, g) => y < 36 || y > 62.2 ? 'gold' : wrap((y - 36) / 6.6) < 0.12 ? 'gold' : 'iron'),
    ...Array.from({ length: 13 }, (_, i) => { const t = i / 12; return ball(15.4 - t * 15 + 2 * sin(i * 2), 66 + 5 * t, -13 + 3 * sin(i * 1.7), 2 + 1.6 * t, 1.7 + 1.1 * t, 2 + 1.4 * t, i % 3 ? 'pale' : 'ash'); }),
    // a floor of iron plate on a course of brick, with a rail in gold
    ...circle(1, () => []), { lo: [-23.6, 9, -23], hi: [23.6, 15, 19], at: (x, y, z) => { const e = min(23.6 - abs(x), 21 - abs(z + 2)); return e < 0 ? null : y < 13.6 ? abs(x) > 22.4 ? brick(z, y, x) : brick(x, y, z) : e < 1.2 ? 'gold' : wrap(x / 4) < 0.08 || wrap(z / 4) < 0.08 ? 'dark' : 'gray'; } },
  ];
} };

// ---------------------------------------------------------------- an orrery in brass, driven by a train of gears
const orrery = { high: 70, parts: () => {
  const O = [0, 45, 0], ringN = (a, b) => [sin(a) * cos(b), cos(a), sin(a) * sin(b)], on = (n, R, w) => { const u = unit([cos(w), -(n[0] * cos(w) + n[2] * sin(w)) / n[1], sin(w)]); return add(O, u, R); }, out = [];
  const swirl = (c, r, f) => ball(...c, r, r, r, (x, y, z) => f((x - c[0]) / r, (y - c[1]) / r, (z - c[2]) / r));
  const worlds = [
    [9.4, 0.12, 0.5, 0.9, 1.3, (x, y, z) => noise(x * 3, y * 3, z * 3) > 0.2 ? 'ash' : 'gray'], [12.4, 0.2, 2.2, 3.9, 2.2, (x, y, z) => wrap(y * 2.3 + 0.2 * sin(x * 4)) < 0.4 ? 'sand' : 'orange'],
    [15.6, 0.1, 4, 1.2, 2.8, (x, y, z) => abs(y) > 0.82 ? 'pale' : noise(x * 2.6, y * 2.6, z * 2.6, 2) > 0.1 ? 'green' : 'blue'], [18.4, 0.24, 5.2, 2.4, 2.4, (x, y, z) => abs(y) > 0.86 ? 'pale' : noise(x * 3, y * 3, z * 3, 5) > 0.3 ? 'brown' : 'red'],
    [19.4, 0.08, 1.4, 0, 4.5, (x, y, z) => hypot(x - 0.3, (y + 0.3) * 1.8, z - 0.9) < 0.36 ? 'red' : wrap(y * 3.2 + 0.14 * sin(x * 5 + z * 3)) < 0.42 ? 'sand' : wrap(y * 1.6) < 0.4 ? 'copper' : 'pale'], [19.6, 0.16, 3, 5.2, 3.3, (x, y, z) => wrap(y * 2.6) < 0.35 ? 'gold' : 'sand']];
  worlds.forEach(([R, a, b, w, r, f], i) => { const n = ringN(a, b), c = on(n, R, w); out.push(swirl(c, r, f)); if (i === 5) out.push(hoop(c, [0.35, 1, 0.2], r + 1.9, 1.1, 0.35, (g, o, d) => abs(d - 0.1) < 0.25 ? 'dark' : d > 0 ? 'pale' : 'sand')); if (i === 2) out.push(ball(c[0] + 3, c[1] + 1.4, c[2] - 1, 0.8, 0.8, 0.8, 'pale')); if (i === 4) out.push(ball(c[0] - 1, c[1] + 4.8, c[2] + 1, 0.8, 0.8, 0.8, 'ash'), ball(c[0] + 2, c[1] - 4.6, c[2] - 1, 0.7, 0.7, 0.7, 'pale'));
    out.push(bar(add(c, [0, -r, 0]), add(c, [0, -r - 2.2, 0]), 0.45, 'gold'), hoop(O, n, R, 0.4, 0.4, i & 1 ? 'copper' : 'gold')); });
  // the sun: a burning ball with rays of gold
  out.unshift(ball(...O, 6, 6, 6, (x, y, z) => { const n = noise(x * 0.8, (y - 45) * 0.8, z * 0.8, 2); return n > 0.5 ? 'whitelight' : n > -0.35 ? 'amberlight' : 'orangelight'; }), ...circle(12, (g, i) => [limb([[cos(g) * 5.6, 45 + sin(g) * 5.6, 0, 0.9], [cos(g) * (i & 1 ? 7.6 : 9), 45 + sin(g) * (i & 1 ? 7.6 : 9), 0, 0.12]], 'gold')]));
  // the great circles that hold it all: one upright with its scale, one level with the signs on it
  out.push(hoop(O, [0, 0.12, 1], 22.4, 1, 1.5, (g, o, d) => abs(o) > 0.9 ? 'gold' : d > 0.5 ? wrap(g * 90) < 0.35 ? 'pale' : 'dark' : 'copper'), hoop([0, 29, 0], [0, 1, 0.02], 22.4, 1.1, 1.2, (g, o, d) => abs(o) > 0.8 ? wrap(g * 72) < 0.3 ? 'dark' : 'gold' : d > 0.6 ? wrap(g * 12) < 0.12 ? 'glow' : 'dark' : 'copper'));
  // the column, and the gears that turn it
  out.push(lathe(0, 0, [[26, 1.6], [40, 1.3]], (x, y, z, g) => wrap(g * 3 + y * 0.12) < 0.3 ? 'dark' : 'gold'), ...[[37.6, 3.4, 16], [35.2, 4.8, 22], [32.8, 6.2, 28], [30.2, 7.6, 34]].map(([y, R, t], i) => hoop([0, y, 0], [0, 1, 0], R / 2, R / 2, 0.8, (g, o, d) => d > R / 2 - 1.1 ? 'gold' : wrap(g * 6) < 0.3 || d < 0 ? 'copper' : 'none', { teeth: t, deep: 0.9 })),
    ...circle(3, (g, i) => [hoop([cos(g) * 10.6, 27.4, sin(g) * 10.6], [0, 1, 0], 2.7, 2.7, 0.9, (h, o, d) => d > 1.4 ? 'gold' : wrap(h * 5) < 0.4 || d < -1 ? 'copper' : 'none', { teeth: 20, deep: 1 }), lathe(cos(g) * 10.6, sin(g) * 10.6, [[21, 1], [30, 0.9], [31, 1.4], [32, 0.2]], 'gold')]), hoop([0, 27.4, 0], [0, 1, 0], 2.3, 2.3, 0.9, 'gold', { teeth: 18, deep: 1 }));
  // the drum they stand on: clockwork seen through its arches; feet like claws that carry the great circles
  out.push(lathe(0, 0, [[12, 16], [13.6, 16], [13.8, 14.4], [22.4, 14.4], [22.6, 15.8], [24.4, 15.8], [24.6, 14], [25.4, 14]], (x, y, z, g, d, r) => { if (y < 13.7 || y > 22.4) return d > r - 1 && wrap(g * 48) < 0.3 ? 'dark' : 'gold'; const k = abs(wrap(g * 10) - 0.5); if (k < 0.33 && y < 20.6 - k * k * 14) { if (d > 12.4) return 'none'; const w = wrap(g * 10) - 0.5, q = hypot(w * 9, y - 17); return q < 0.8 ? 'amberlight' : q < 2.6 && (q > 1.8 || wrap(atan2(w, y - 17) * 1.2) < 0.4) ? 'copper' : 'dark'; } return k < 0.37 ? 'gold' : 'wood'; }),
    ...circle(4, (g) => { const a = g + PI / 4, c = cos(a), s = sin(a); return [...bend([[c * 15, 14, s * 15, 1.8], [c * 20, 19, s * 20, 1.6], [c * 22, 28.6, s * 22, 1.3]], (x, y, z, t) => wrap(t * 8) < 0.16 ? 'gold' : 'copper'), ball(c * 22, 10.8, s * 22 , 2.2, 2, 2.2, 'gold'), limb([[c * 15, 14, s * 15, 1.6], [c * 21, 11.6, s * 21, 1.2]], 'copper')]; }), lathe(0, 0, [[9, 19], [10.6, 19], [10.8, 17.6], [12, 17.6]], (x, y, z, g, d) => y > 10.7 && d > 16.8 ? 'glow' : 'wood', 12));
  return out;
} };

// ---------------------------------------------------------------- a king's head in its striped cloth, for the sphinx and the pharaoh
export const ROYAL = () => {
  const cloth = (x, y, z) => wrap((y + abs(x) * 0.25) / 2.3) < 0.48 ? 'blue' : 'gold';
  return [
    // the face, its beard, the cobra on its brow
    ...pair([ball(2.3, 49.6, 9, 1.25, 0.75, 1, (x, y, z) => abs(x - 2.3) < 0.55 ? 'dark' : 'pale'), limb([[1, 51.2, 8.9, 0.5], [3.4, 51.6, 8.4, 0.5], [5, 50.6, 6.6, 0.4]], 'blue'), limb([[3.4, 49.4, 8.7, 0.4], [5.6, 49, 6.4, 0.35]], 'blue')]),
    limb([[0, 50.4, 9, 0.8], [0, 47.4, 10.4, 1.15]], 'sand'), limb([[-1.7, 45, 9, 0.55], [0, 44.7, 9.6, 0.7], [1.7, 45, 9, 0.55]], 'copper'), limb([[0, 42.4, 8.6, 1.2], [0, 36, 10.6, 1.5]], (x, y, z) => wrap(y / 1.6) < 0.4 ? 'blue' : 'gold'),
    ...bend([[0, 53, 8, 0.9], [0, 56.4, 9.6, 1.3], [0, 59, 9, 1], [0, 59.6, 10.6, 0.5]], (x, y, z, t) => t > 0.4 && abs(x) > 0.75 ? 'redlight' : 'gold'), ball(0, 48.6, 4.2, 5.4, 6.8, 5.4, 'sand'), pair([ball(6, 48.6, 4, 0.9, 1.7, 1.2, 'sand')]),
    // the headdress
    { lo: [-12, 32, -5], hi: [12, 59, 7.4], at: (x, y, z) => { const a = abs(x); if (y > 52.4) return hypot(x / 7.2, (y - 52) / 6.4, (z - 1.6) / 6.6) < 1 ? y < 54 && z > 5 ? 'gold' : cloth(x, y, z) : null; const w = 7.2 + (52.4 - y) * 0.42; if (y > 40) return a < w && a > 5 - (y < 44 ? (44 - y) * 0.2 : 0) && z > -4 && z < 5.4 - (a - 5) * 0.5 || a < 7 && z > -4.6 && z < 1 ? cloth(x, y, z) : null; return a > 4 && a < 9.4 - (40 - y) * 0.16 && z > 2.6 && z < 6.8 ? y < 33.4 ? 'gold' : cloth(x, y, z) : null; } }, limb([[0, 47, -3, 2.6], [0, 38, -5, 1.6], [0, 31, -5, 1]], cloth),
  ].flat();
};

// ---------------------------------------------------------------- the sphinx before its sun, between two obelisks
const sphinx = { high: 74, parts: () => {
  const sand = (x, y, z) => { const n = noise(x * 0.4, y * 1.5, z * 0.4, 6); return n > 1.05 ? 'copper' : 'sand'; }, sign = (u, v, k) => { const c = floor(u / 5), r = floor(v / 5.6), i = floor(((u % 5) + 5) % 5 * 2), j = 7 - floor((v - r * 5.6) * 1.6); return i < 8 && j >= 0 && j < 8 && signAt(((c * 7 + r * 13 + k * 5) % SIGN_COUNT + SIGN_COUNT) % SIGN_COUNT, i, j); };
  return [
    ...ROYAL(),
    // a collar in rows of stones, and the chest
    { lo: [-10, 30, 0], hi: [10, 43, 11], at: (x, y, z) => { const q = hypot(x, (y - 43) * 0.95), d = 9.6 - (y - 30) * 0.12 - x * x * 0.035; return q > 4 && q < 11.6 && z > d - 1.6 && z < d ? wrap(q / 1.9) < 0.3 ? 'gold' : ['blue', 'red', 'sky', 'gold'][floor(q / 1.9) & 3] : null; } },
    ...bend([[0, 44, 3, 5], [0, 36, 2.6, 8], [0, 27, 0, 9.4]], sand), ...bend([[0, 28, -2, 9], [0, 27, -11, 8.8], [0, 26, -17, 8.6]], sand),
    // haunches, forelegs laid out in front, toes, and the tail
    ...pair([ball(8, 25, -14, 5, 7, 7.4, sand), limb([[10, 19.6, -14, 2.4], [10.4, 19.4, -4, 2.2]], sand), limb([[7.4, 27, 2, 4.2], [7.6, 20.4, 7, 3.2], [7.6, 20, 18.6, 2.9]], sand), ...[-1.9, -0.6, 0.7, 2].map(d => ball(7.6 + d, 19.4, 21, 0.85, 1.7, 1.8, 'sand')), ...[-1.9, -0.6, 0.7, 2].map(d => ball(7.6 + d, 18.6, 22.7, 0.4, 0.5, 0.5, 'gold')), hoop([7.6, 20.2, 16], [0, 0, 1], 3, 0.7, 0.8, 'gold')]),
    ...bend([[2, 24, -23, 1.3], [9, 20, -23, 1.2], [14, 19.6, -17, 1.1], [14, 20, -8, 1.1], [13.6, 21, -4, 1.6]], sand),
    // the stone between its paws
    { lo: [-3.4, 17, 12], hi: [3.4, 32, 14.4], at: (x, y, z) => { const h = 31.6 - (x * x) * 0.32; return y > h ? null : y > h - 0.8 || abs(x) > 2.7 ? 'gold' : z > 13.6 ? y > 27.6 ? hypot(x, y - 28.8) < 1 ? 'amberlight' : 'dark' : wrap(y / 1.5) < 0.3 || chance(floor(x * 1.6), floor(y / 1.5)) > 0.75 ? 'gold' : 'dark' : 'dark'; } }, ball(0, 18.6, 18.6, 2, 1.4, 2, (x, y, z) => y > 18.8 ? 'amberlight' : 'gold'), limb([[0, 19, 18.6, 1.3], [0.2, 22, 18.6, 0.2]], 'orangelight'),
    // the sun behind its head: a disc of light in wings of gold
    hoop([0, 56, -9], [0, 0, 1], 4.7, 4.7, 0.9, (g, o, d) => d > 3.5 ? 'gold' : d > 2.6 ? 'orangelight' : 'amberlight'), ...circle(24, (g, i) => [limb([[cos(g) * 10.4, 56 + sin(g) * 10.4, -9, 0.75], [cos(g) * (i & 1 ? 13 : 16), 56 + sin(g) * (i & 1 ? 13 : 16), -9, 0.3]], i & 1 ? 'orange' : 'gold')]), bar([0, 32, -9], [0, 50, -9], 1.6, 'gold'),
    // the obelisks
    ...pair([{ lo: [16.4, 17, -23], hi: [23.6, 74, -15], at: (x, y, z) => { const X = x - 20, Z = z + 19, a = max(abs(X), abs(Z)), w = y < 20 ? 3.5 : y < 64 ? 2.9 - (y - 20) * 0.018 : (72 - y) * 0.27; if (a > w) return null; if (y < 20) return y > 19 ? 'gold' : 'wood'; if (y > 64) return 'gold'; const u = abs(X) > abs(Z) ? Z : X; return a > w - 0.8 && abs(u) < 2.1 && signAt(floor((y - 20) / 6.4) * 7 % SIGN_COUNT, floor((u + 2.1) * 1.9), 7 - floor(((y - 20) % 6.4) * 1.5)) ? 'dark' : 'sand'; } }]),
    // what it lies on: a terrace with signs cut in it, a gold edge and lamps along it
    { lo: [-23.8, 9, -23.8], hi: [23.8, 17, 23.8], at: (x, y, z) => { const e = 23.8 - max(abs(x), abs(z)); if (y > 15.6) return e > 0.2 ? e < 1.2 ? 'gold' : wrap(x / 5.9 + 0.5) < 0.07 || wrap(z / 5.9 + 0.5) < 0.07 ? 'copper' : 'sand' : null; if (y < 10.2) return 'wood'; const c = e < 1 + (15.6 - y) * 0 ? null : 1; if (e < 0.9) return null; const u = abs(x) > abs(z) ? z : x; if (e < 1.7) return y > 14.8 || y < 10.8 ? 'blue' : sign(u + 100, (y - 10.6) * 1.3, abs(x) > abs(z) ? 1 : 2) ? 'dark' : 'sand'; return 'sand'; } },
  ].flat();
} };

// ---------------------------------------------------------------- a rocket leaving its tower
const rocket = { high: 88, parts: () => {
  const X = 4, hull = (x, y, z, g, d, r) => { if (y > 62 && y < 63.4 || y > 42 && y < 43.2) return 'dark'; if (y > 45 && y < 58) { const u = wrap(g + 0.25 - 0.0) - 0.5; if (abs(u + 0) < 0.07 && wrap(y / 2.6) > 0.34) return 'accent'; } return y > 63.4 ? wrap(g * 4) < 0.5 && y < 67 ? 'dark' : 'pale' : wrap(y / 6.4) < 0.07 ? 'ash' : wrap(g * 4) < 0.05 ? 'ash' : 'pale'; };
  const cloud = (i, q, y, s) => { const g = i * 2.4; return ball(X * (1 - q / 30) + cos(g) * q, y, sin(g) * q, s, s * 0.78, s, (a, b, c) => { const n = noise(a * 0.5, b * 0.5, c * 0.5, i); return q < 9 ? n > 0 ? 'amberlight' : 'orangelight' : b > y + s * 0.15 ? 'pale' : n > 0.3 ? 'pale' : 'ash'; }); };
  return [
    // the rocket: a nose with an escape tower, a window, four boosters and fins
    lathe(X, 0, [[84, 0.5], [87.6, 0.25]], 'redlight'), pair([]), ball(X, 71, 4.1, 1.5, 1.5, 1, (x, y, z) => hypot(x - X, y - 71) < 1 ? 'bluelight' : 'gold'),
    lathe(X, 0, [[34, 4.2], [36, 5.2], [66, 5.2], [73, 4.4], [78.6, 2.7], [82, 1.2], [84.4, 0.3]], hull),
    ...circle(4, (g, i) => { const a = g + PI / 4, c = X + cos(a) * 7.3, s = sin(a) * 7.3; return [lathe(c, s, [[33, 2.2], [34, 2.7], [54, 2.7], [58.4, 1.5], [60.6, 0.2]], (x, y, z, h) => y > 54 ? 'accent' : wrap(y / 7) < 0.1 ? 'dark' : y > 48.6 && y < 50 ? 'accent' : 'pale'), lathe(c, s, [[29.6, 2.4], [33, 1.3]], 'iron'), limb([[c, 30, s, 1.9], [c, 23, s, 2.3], [c, 16, s, 1.4]], fire), blade([X + cos(a) * 9, 42, sin(a) * 9], [X + cos(a) * 13, 33.4, sin(a) * 13], [-sin(a), 0, cos(a)], 2.6, 'accent', { thick: 0.6, point: 0.75 })]; }),
    lathe(X, 0, [[29, 3.7], [34, 1.9]], (x, y, z, g) => wrap(g * 16) < 0.3 ? 'dark' : 'iron'), limb([[X, 29.6, 0, 3], [X, 21, 0, 4], [X, 12, 0, 3]], fire),
    // smoke rolling out from under it
    ...Array.from({ length: 12 }, (_, i) => cloud(i, 5.5, 12 + 2 * chance(i, 2), 3.4)), ...Array.from({ length: 30 }, (_, i) => cloud(i, 10 + 9 * chance(i, 3), 11.6 + 4.4 * chance(i, 4), 3 + 2 * chance(i, 5))), ...Array.from({ length: 9 }, (_, i) => cloud(i + 40, 9 + 2 * chance(i, 6), 18 + 3 * chance(i, 7), 2.6)),
    // the tower, with its arms swung back, floors, lamps and a crane
    ...mast(-16.4, 0, 9, 76, 3.8, 3.2, 6.7, 0.72, 'red', 'iron'), ...[18, 31.4, 44.8, 58.2, 71.6].map((y, i) => block(-20.6, -12.2, y - 0.5, y + 0.4, -4.2, 4.2, (x, yy, z) => abs(x + 16.4) > 3.6 || abs(z) > 3.6 ? 'gold' : 'gray')), block(-18, -14.8, 9, 76, -1.6, 1.6, (x, y, z) => wrap(y / 6.7) < 0.12 ? 'glow' : 'dark'),
    ...[[38, 0.55], [52, 0.75], [66, 0.35]].flatMap(([y, b]) => { const e = [-12.6 + 9 * cos(b), y, 9 * sin(b)]; return [bar([-12.6, y, 0], e, 0.8, 'red'), bar([-12.6, y + 2.2, 0], [e[0], y + 2.2, e[2]], 0.6, 'red'), ...[0.1, 0.35, 0.6, 0.85].map(t => bar(mix([-12.6, y, 0], e, t), add(mix([-12.6, y, 0], e, t + 0.15), [0, 2.2, 0]), 0.45, 'iron')), ball(...e, 1.4, 1.4, 1.4, 'gold'), ...bend([[e[0], y - 0.6, e[2], 0.5], [e[0] - 2, y - 5, e[2] - 1, 0.5], [-13, y - 6, 1, 0.5]], 'dark')]; }),
    bar([-22, 78, 0], [-3, 78, 0], 0.8, 'gold'), bar([-16.4, 76, 0], [-16.4, 84, 0], 0.8, 'gold'), bar([-16.4, 83.6, 0], [-4, 78.4, 0], 0.4, 'iron'), bar([-16.4, 83.6, 0], [-21.6, 78.4, 0], 0.4, 'iron'), ball(-16.4, 85, 0, 1.1, 1.1, 1.1, 'redlight'), block(-23, -20.4, 76, 80, -1.4, 1.4, 'gray'), bar([-5, 78, 0], [-5, 72.6, 0], 0.35, 'iron'),
    // the pad
    { lo: [-23.8, 9, -23.8], hi: [23.8, 11.4, 23.8], at: (x, y, z) => { const q = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071); return q > 23.6 ? null : q > 21.6 ? wrap((x + z) / 4.6) < 0.5 ? 'yellow' : 'dark' : q > 20.8 ? 'glow' : 'gray'; } },
  ].flat();
} };

export const GRAND_A = { dragon, phoenix, griffin, whale, engine, orrery, sphinx, rocket };
