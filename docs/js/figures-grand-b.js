// The second eight of the centrepieces drawn anew as great monuments (as figures-grand-a.js).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, pair, flip, shift, circle, bend, blade, plume, tri, lathe, hoop, torus, shard, bolt, bar, mast, scales, fire, tongue, crag, leafy, stone, noise, chance, wrap, add } from './grand-kit.js';
import { ROYAL } from './figures-grand-a.js';
import { signAt, SIGN_COUNT } from './hud.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI, sqrt } = Math;
const oct = (x, z) => max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071);
const sign = (k, u, v) => u >= 0 && u < 8 && v >= 0 && v < 8 && signAt(((k % SIGN_COUNT) + SIGN_COUNT) % SIGN_COUNT, floor(u), 7 - floor(v));

// ---------------------------------------------------------------- a Tesla coil throwing lightning at its four masts
const tesla = { high: 90, parts: () => [
  // lightning: to the masts, down to the primary, and off into the air
  ...circle(4, (g, i) => { const a = g + PI / 4, c = cos(a), s = sin(a); return [...bolt([c * 13, 62, s * 13], [c * 24, 49, s * 24], 3 + i, 6, 0.62, 'whitelight', 2), ...bolt([c * 12, 60, s * 12], [c * 22.6, 47, s * 22.6], 40 + i, 9, 0.45, 'bluelight', 0)]; }),
  ...[[14, 84, 8], [-15, 82, -4], [3, 88, -13], [-8, 86, 13]].flatMap((e, i) => bolt([e[0] * 0.15, 78, e[2] * 0.15], e, 60 + i, 5, 0.55, 'whitelight', 2)),
  ...[0.3, 2.4, 4.5].flatMap((g, i) => bolt([cos(g) * 12, 60, sin(g) * 12], [cos(g + 0.3) * 13.6, 26, sin(g + 0.3) * 13.6], 80 + i, 7, 0.5, 'bluelight', 1)),
  // the crown: two rings of polished iron and a ball
  ball(0, 75, 0, 3.6, 3.6, 3.6, (x, y) => abs(y - 75) < 0.7 ? 'glow' : y > 76.6 ? 'whitelight' : 'iron'), lathe(0, 0, [[78, 1], [81, 0.2]], 'whitelight'),
  torus([0, 69.6, 0], [0, 1, 0], 6.2, 2.5, (g, h) => abs(h - 0) < 0.05 || h > 0.95 ? 'glow' : 'iron'), torus([0, 62.4, 0], [0, 1, 0], 9.6, 4.3, (g, h) => h < 0.035 || h > 0.965 ? 'glow' : wrap(g * 12) < 0.05 ? 'gray' : 'iron'),
  lathe(0, 0, [[58, 6], [60, 7.4], [64, 7.4], [66, 4], [72, 4]], (x, y, z, g) => wrap(g * 12) < 0.12 ? 'dark' : 'gray'),
  // the winding: turn on turn of copper, with collars of gold
  lathe(0, 0, [[17, 6.6], [19, 6.6], [19.2, 4.9], [55.4, 4.9], [55.6, 6.4], [58, 6.4]], (x, y, z, g, d, r) => y < 19 || y > 55.5 ? wrap(g * 10) < 0.2 && d > r - 0.7 ? 'dark' : 'gold' : wrap((y - 19) / 9.1) < 0.09 ? 'gold' : wrap(y / 1.34) < 0.5 ? 'copper' : 'brown'),
  // the primary: a wide coil of pipe climbing outwards, on eight frames
  ...Array.from({ length: 7 }, (_, i) => torus([0, 16.8 + i * 1.55, 0], [0, 1, 0], 8.6 + i * 1.12, 0.72, i === 6 ? 'gold' : 'copper')),
  ...circle(8, (g) => [limb([[cos(g) * 7.6, 14, sin(g) * 7.6, 0.9], [cos(g) * 16.2, 26.6, sin(g) * 16.2, 0.9]], 'wood'), limb([[cos(g) * 16, 13, sin(g) * 16, 0.8], [cos(g) * 16, 27, sin(g) * 16, 0.8]], 'dark'), ball(cos(g) * 16, 27.6, sin(g) * 16, 1.2, 1.2, 1.2, 'gold')]),
  // capacitors with stacks of porcelain, and the cables from them
  ...circle(4, (g, i) => { const X = cos(g) * 19.6, Z = sin(g) * 19.6; return [lathe(X, Z, [[12, 3.9], [13.4, 3.9], [13.6, 3.3], [23, 3.3], [24, 2.2]], (x, y, z, h) => y < 13.4 ? 'gold' : y > 21.4 && y < 22.4 ? 'gold' : abs(y - 18) < 1.1 ? wrap(h * 6) < 0.6 ? 'glow' : 'dark' : wrap(h * 14) < 0.25 ? 'dark' : 'gray'), ...[0, 1, 2, 3].map(j => lathe(X, Z, [[24 + j * 1.7, 2 - j * 0.15], [24.9 + j * 1.7, 2 - j * 0.15], [25.1 + j * 1.7, 1.1], [25.7 + j * 1.7, 1.1]], (x, y, z, h, d) => d > 1.2 ? 'pale' : 'copper')), ball(X, 31.6, Z, 1.3, 1.3, 1.3, 'gold'), ...bend([[X, 31.4, Z, 0.55], [X * 0.8, 34, Z * 0.8, 0.55], [X * 0.55, 30, Z * 0.55, 0.55], [X * 0.3, 20, Z * 0.3, 0.55]], 'dark')]; }),
  // the four masts
  ...circle(4, (g) => { const a = g + PI / 4, X = cos(a) * 24, Z = sin(a) * 24; return [...mast(X, Z, 12, 43, 2.5, 1.3, 5.2, 0.6, 'iron', 'red'), lathe(X, Z, [[42.6, 2], [44, 2], [44.2, 1], [47, 1]], (x, y) => y < 44 ? 'gold' : 'pale'), ball(X, 49, Z, 2.3, 2.3, 2.3, 'gold')]; }),
  // the floor: a disc of dark plate with copper let into it, and a striped edge
  { lo: [-23.9, 9, -23.9], hi: [23.9, 14, 23.9], at: (x, y, z) => { const q = hypot(x, z), o = oct(x, z), g = wrap(atan2(z, x) / (2 * PI)), c = max(abs(x), abs(z)); if (c > 23.8 || o > 28.6) return null; if (y < 12) return c > 22.6 || o > 27.4 ? wrap((x + z) / 4.2) < 0.5 ? 'yellow' : 'dark' : y > 11 && (abs(q - 18.6) < 0.5 || abs(q - 21.4) < 0.5 || q > 18.6 && q < 21.4 && wrap(g * 32) < 0.2) ? 'copper' : 'gray'; return q < 14 - (y - 12) * 1.6 ? q > 13 - (y - 12) * 1.6 && y > 12.8 ? 'glow' : 'dark' : null; } },
] };

// ---------------------------------------------------------------- a reactor: a burning core held between its ribs
const reactor = { high: 80, parts: () => [
  // the core: a column of light, brightest where the rings hold it
  { lo: [-8, 18, -8], hi: [8, 66, 8], at: (x, y, z) => { const q = hypot(x, z), r = 4.4 + 2.6 * sin((y - 18) / 48 * PI) + 0.6 * sin(y * 1.15); if (q > r) return null; const n = noise(x * 0.9, y * 0.55, z * 0.9, 3); return n > 0.35 ? 'whitelight' : 'bluelight'; } },
  ...Array.from({ length: 5 }, (_, i) => hoop([0, 23.6 + i * 9.2, 0], [0, 1, 0], 9.8, 0.7, 0.9, (g, o, d) => d < -0.3 ? 'glow' : wrap(g * 12) < 0.2 ? 'gold' : 'iron')),
  ...circle(3, (g, k) => Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = g + t * 7; return ball(cos(a) * 8.6, 20 + 44 * t, sin(a) * 8.6, 0.6, 0.9, 0.6, 'whitelight'); })),
  // six ribs bowed out round it, plated, with a line of light down the inside of each
  ...circle(6, (g, i) => { const c = cos(g + PI / 12), s = sin(g + PI / 12), P = (r, y, w) => [c * r, y, s * r, w]; return [...bend([P(11.6, 17, 0.7), P(15.7, 28, 0.7), P(17, 42, 0.7), P(15.1, 56, 0.7), P(10.2, 66, 0.7)], 'glow', 4), ...bend([P(13.2, 15, 2.2), P(17.2, 28, 1.4), P(18.4, 42, 1.3), P(16.6, 56, 1.4), P(11.6, 67.4, 2.1)], (x, y, z, t) => wrap(t * 7) < 0.09 ? 'dark' : wrap(t * 7) < 0.17 ? 'gold' : 'pale', 5), ball(c * 18.6, 42, s * 18.6, 1.6, 2.4, 1.6, (x, y) => abs(y - 42) < 1 ? 'orangelight' : 'iron')]; }),
  // collars at the foot and the head, with a ring of clamps
  ...[[14.6, 20, 1], [62.6, 68, -1]].flatMap(([a, b, k]) => [lathe(0, 0, k > 0 ? [[a, 15.4], [a + 2, 15.4], [b - 1.6, 11.4], [b, 11.4]] : [[a, 10.6], [a + 1.6, 10.6], [b - 2, 13.6], [b, 13.6]], (x, y, z, g, d, r) => d < 9.4 && (k > 0 ? y > b - 2.4 : y < a + 2.4) ? 'none' : wrap(g * 24) < 0.14 ? 'dark' : abs(y - (a + b) / 2) < 0.6 && d > r - 0.8 ? 'glow' : 'gray')]),
  // the head: control rods, a cap and warning lamps
  lathe(0, 0, [[68, 14.4], [69.4, 14.4], [69.6, 9.6], [72.6, 7.4], [73, 7.4]], (x, y, z, g, d) => y < 69.5 ? wrap(g * 30) < 0.5 ? 'yellow' : 'dark' : wrap(g * 8) < 0.12 ? 'gold' : 'iron'), ...circle(6, (g, i) => [lathe(cos(g) * 4.6, sin(g) * 4.6, [[72.6, 1], [76 + 2.4 * (i % 3), 1], [76.4 + 2.4 * (i % 3), 0.5]], (x, y) => y > 75.4 + 2.4 * (i % 3) ? 'redlight' : wrap(y / 1.6) < 0.3 ? 'dark' : 'pale')]), lathe(0, 0, [[73, 2.2], [75, 2.2], [76, 1.2]], 'gold'),
  // a gangway round its middle, held on the ribs, with a rail and a ladder
  hoop([0, 33, 0], [0, 1, 0], 21.6, 1.7, 0.5, (g, o, d) => abs(d) > 1.3 ? 'gold' : wrap(g * 90) < 0.3 ? 'dark' : 'gray'), hoop([0, 36.6, 0], [0, 1, 0], 22.9, 0.35, 0.35, 'gold'), ...circle(28, g => [bar([cos(g) * 22.9, 33, sin(g) * 22.9], [cos(g) * 22.9, 36.6, sin(g) * 22.9], 0.34, 'iron')]), ...circle(6, g => [bar([cos(g + PI / 12) * 17.4, 28, sin(g + PI / 12) * 17.4], [cos(g + PI / 12) * 21.6, 32.6, sin(g + PI / 12) * 21.6], 0.7, 'iron')]),
  ...[-1.4, 1.4].map(k => bar([k, 12, 22.6], [k, 33, 22.6], 0.4, 'iron')), ...Array.from({ length: 11 }, (_, i) => bar([-1.4, 13.4 + i * 1.8, 22.6], [1.4, 13.4 + i * 1.8, 22.6], 0.34, 'iron')),
  // coolant: four great pipes out of the floor at the corners and in at the foot, with flanges and gauges
  ...circle(4, (g, i) => { const c = cos(g + PI / 4), s = sin(g + PI / 4); return [...bend([[c * 27.6, 11, s * 27.6, 2.3], [c * 27.6, 18.4, s * 27.6, 2.3], [c * 25, 22.4, s * 25, 2.3], [c * 20, 22, s * 20, 2.3], [c * 13, 17.4, s * 13, 2.3]], i & 1 ? (x, y, z, t) => wrap(t * 9) < 0.12 ? 'gold' : 'orange' : (x, y, z, t) => wrap(t * 9) < 0.12 ? 'gold' : 'sky', 5), lathe(c * 27.6, s * 27.6, [[12, 3.1], [13.4, 3.1]], 'iron'), bar([c * 22.6, 24, s * 22.6], [c * 22.6, 27, s * 22.6], 0.6, 'iron'), torus([c * 22.6, 27.4, s * 22.6], [0, 1, 0], 1.9, 0.5, 'red')]; }),
  // the pit: striped edge, blue water in a ring, desks with lit screens
  { lo: [-23.8, 9, -23.8], hi: [23.8, 15, 23.8], at: (x, y, z) => { const q = hypot(x, z), c = max(abs(x), abs(z)); if (y > 12) return q < 16.6 ? y > 13.6 && q > 15.4 ? 'gold' : 'gray' : null; return c > 22.4 ? wrap((x + z) / 4.4) < 0.5 ? 'yellow' : 'dark' : q > 17.6 && q < 20.4 ? y > 11 ? null : y > 10 ? 'bluelight' : 'dark' : y > 11.2 && abs(q - 21) < 0.4 ? 'glow' : 'gray'; } },
] };

// ---------------------------------------------------------------- a knight on a rearing charger, sword raised
const knight = { high: 92, parts: () => {
  const coat = (x, y, z) => noise(x * 0.5, y * 0.5, z * 0.5, 2) > 0.9 ? 'ash' : 'pale', plate = (x, y, z, t) => wrap((t || 0) * 3.02) < 0.1 ? 'gold' : 'iron', mail = (x, y, z) => wrap(y / 1.1) < 0.4 ? 'gray' : 'iron';
  const cloth = (u, v) => { const a = wrap(u / 5.2) - 0.5, b = wrap(v / 5.2) - 0.5; return abs(a) + abs(b) < 0.2 ? 'gold' : 'accent'; };
  return [
    // the sword, held high
    blade([-9.4, 73, -0.6], [-6.2, 91.4, 5], [1, 0, 0.2], 1.5, (s, u) => abs(u) < 0.3 ? 'whitelight' : 'pale', { thick: 0.75, point: 0.86 }), bar([-12.4, 73.4, -1.6], [-6.4, 72.6, 0.6], 0.75, 'gold'), limb([[-10.6, 69.2, -1.9, 0.7], [-9.5, 73, -0.6, 0.65]], 'brown'), ball(-10.8, 68.4, -2.1, 1.1, 1.1, 1.1, 'gold'),
    // the rider: helm with its slit and plume, breastplate, arms
    { lo: [-3.4, 62, -7], hi: [3.4, 70.6, 1.4], at: (x, y, z) => { const q = hypot(x, z + 3), r = y > 67.6 ? 3.2 * sqrt(max(0, 1 - ((y - 67.6) / 2.8) ** 2)) : 3.1; if (q > r) return null; if (z > -1.4 && y > 66 && y < 66.9) return 'dark'; if (abs(x) < 0.5 && z > -1) return 'gold'; return z > -1 && y < 65.4 && wrap(x / 1.1) < 0.4 && wrap(y / 1.2) < 0.5 ? 'dark' : y < 63 ? 'gold' : 'iron'; } },
    ...bend([[0, 70, -2.6, 0.8], [0, 73.6, -5, 1.6], [0, 72.6, -9.4, 1.9], [0, 68, -12, 1.5], [0, 63.6, -13, 0.5]], (x, y, z, t) => wrap(t * 9) < 0.22 ? 'plum' : 'red'),
    { lo: [-6, 47, -9.4], hi: [6, 62, 2], at: (x, y, z) => { const w = 4.4 + (y - 47) * 0.12, d = 3.4 + (y - 50) * 0.06; if (hypot(x / w, (z + 4 - (y - 47) * 0.05) / d) > 1) return null; const f = z > -3; return y < 49 ? 'brown' : y < 50 ? 'gold' : f && abs(x) < 2.6 && y < 60 ? abs(x) < 0.6 || abs(y - 56) < 0.6 ? 'gold' : 'accent' : y > 60.6 ? 'gold' : 'iron'; } },
    ...pair([ball(6.2, 59.4, -3.4, 2.9, 2.6, 2.9, (x, y) => y < 57.8 ? 'gold' : 'iron'), ball(6.6, 57.4, -3.4, 2.5, 1.8, 2.5, 'iron')]),
    ...bend([[-6.6, 58.6, -3.4, 1.9], [-10.8, 63, -3, 1.6], [-10, 69.8, -1.7, 1.35]], plate, 4), ball(-10, 70.4, -1.5, 1.7, 1.7, 1.7, 'iron'), ...bend([[6.6, 58, -3.4, 1.9], [9.6, 52.6, -1, 1.6], [8.4, 51.4, 4, 1.3]], plate, 4),
    // the shield, with a lion's gold cross
    { lo: [9.8, 43, -5], hi: [12.4, 60, 9], at: (x, y, z) => { const c = 2 , u = z - c, w = y > 53 ? 5.6 : 5.6 * sqrt(max(0, 1 - ((53 - y) / 9.8) ** 1.7)), X = 11.8 - u * u * 0.045; if (y > 59 - abs(u) * 0.12 || abs(u) > w || abs(x - X) > 0.6) return null; return abs(u) > w - 0.9 || y > 57.8 ? 'gold' : abs(u) < 0.9 || abs(y - 53) < 0.9 ? 'gold' : u * (y - 53) > 0 ? 'accent' : 'pale'; } },
    // legs in the stirrups
    ...pair([...bend([[3, 48, -4, 2.9], [7.8, 44.4, 1.4, 2.2], [8, 37.6, -0.4, 1.7]], plate, 4), ball(7.9, 44.4, 1.8, 2.3, 2.1, 2.1, 'gold'), limb([[8, 36, -1, 1.5], [8, 34.6, 3.4, 1]], 'iron'), torus([8, 36, 0.8], [0, 0, 1], 2.4, 0.4, 'gold')]),
    // the cloak, streaming out behind
    { lo: [-10, 36, -23.8], hi: [10, 62, -5], at: (x, y, z) => { const t = (61 - y) / 25; if (t < 0 || t > 1 - 0.05 * sin(x * 1.3)) return null; const Z = -7 - 15 * t ** 0.8 - 1.1 * sin(x * 0.75 + t * 4) * t, w = 4.8 + 4.8 * t; return abs(x) > w || abs(z - Z) > 0.75 + 0.5 * t ? null : abs(x) > w - 1 || t > 0.93 ? 'gold' : z > Z ? 'plum' : 'red'; } },
    // the horse's head: plate over its face, eyes, mane, bridle
    ...pair([ball(2.1, 63.3, 14.4, 0.7, 0.8, 0.9, 'dark'), limb([[1.6, 65.6, 11.8, 0.95], [2, 69, 11, 0.2]], coat), ball(1.1, 57.6, 21, 0.45, 0.5, 0.5, 'dark')]), blade([0, 67, 14.4], [0, 57.6, 21.6], [0, 0.6, 0.8], 1.7, (s, u) => abs(u) > 0.6 ? 'gold' : 'iron', { thick: 0.7, point: 0.9 }), limb([[0, 66, 14.4, 0.9], [0, 70, 17, 0.12]], 'gold'),
    torus([0, 59.4, 18.2], [0, -0.62, 0.78], 2.1, 0.5, 'brown'), ...pair([...bend([[2, 59, 18, 0.35], [4.4, 55, 9, 0.35], [6, 52, 3, 0.35]], 'brown', 3)]),
    limb([[0, 64, 12.4, 3], [0, 60.4, 16.6, 2.2], [0, 57.6, 20.4, 1.7]], coat), ...Array.from({ length: 13 }, (_, i) => { const t = i / 12; return blade([0, 67.4 - 16 * t, 11 - 5 * t], [(i & 1 ? 1 : -1) * 2.6, 65 - 17 * t, 6 - 6.4 * t], [0, 1, 0.4], 1.9, (s, u) => abs(u) < 0.3 ? 'gray' : 'dark', { thick: 0.7 }); }),
    // neck and body, its cloth over them, and the breast strap
    ...pair([{ lo: [5, 21, -15], hi: [9.4, 45, 7], at: (x, y, z) => { const top = 39.4 + z * 0.72, hem = 24.6 + (z + 14) * 0.62 + 1.1 * abs(sin(z * 0.62)), X = 7.6 + (top - y) * 0.05 + 0.35 * sin(z * 0.8); if (y > top || y < hem || z < -13.4 || z > 5) return null; return abs(x - X) > 0.55 ? null : y < hem + 1.2 || z > 3.9 ? 'gold' : cloth(z + y * 0.2, y - z * 0.72); } }]),
    limb([[0, 32, -7.4, 7.6], [0, 40, 0.4, 7.5]], (x, y, z) => y > 33 + z * 0.8 ? cloth(z + y * 0.2, x + 2.6) : null), torus([0, 46.6, 6.6], [0, 0.72, 0.69], 6, 0.8, 'gold'),
    ...bend([[0, 31.6, -7.6, 6.6], [0, 40, 0.4, 6.8], [0, 47, 6.4, 5.7], [0, 53, 8, 4.5], [0, 60, 10.6, 3.3], [0, 64, 12.6, 2.9]], coat, 4),
    ...pair([ball(3.8, 30.6, -7.4, 4.6, 6.6, 5.8, coat), ...bend([[4.6, 28, -5, 3.6], [5, 20.4, -13, 1.9], [4.8, 14, -9.6, 1.35], [4.8, 12.6, -8.6, 1.5]], coat, 4), lathe(4.8, -8, [[10.6, 2], [13, 1.5]], 'dark')]),
    // forelegs, striking out
    ...[[1, 0], [-1, 4.4]].flatMap(([k, u]) => [...bend([[3.8 * k, 44, 8, 3], [4.6 * k, 46.6 + u, 15.6, 2], [4.6 * k, 40.6 + u, 19, 1.3], [4.6 * k, 38.4 + u, 18, 1.4]], coat, 4), limb([[4.6 * k, 38.4 + u, 18, 1.5], [4.6 * k, 36.6 + u, 16.8, 1.8]], 'dark'), ball(4.6 * k, 46.8 + u, 15.8, 2.3, 2.1, 2.1, 'iron')]),
    ...[-1.2, 0, 1.2].flatMap(d => bend([[d * 0.5, 33, -13.4, 1.5], [d, 33, -18.6, 1.7], [d * 2, 24, -21.4, 1.8], [d * 2.4, 14.4, -18.6, 0.5]], (x, y, z) => wrap(x * 0.9 + y * 0.12) < 0.3 ? 'gray' : 'dark', 4)),
    // the field: broken rock, a fallen banner, helms and arrows
    limb([[13, 12, 4, 0.6], [-4, 13, 17, 0.6]], 'wood'), tri([12, 12.4, 5], [0, 12.6, 14.2], [12, 12, 16], 0.6, (x, y, z, b) => min(...b) < 0.08 ? 'gold' : 'blue'), ball(-13, 13, 6, 2.6, 2.6, 2.8, (x, y, z) => z > 7 && y > 12.6 && y < 13.6 ? 'dark' : 'gray'), hoop([11, 13.4, -12], [0.5, 1, 0.3], 2.2, 2.2, 0.6, (g, o, d) => d > 1.4 ? 'iron' : d < -1.2 ? 'gold' : wrap(g * 4) < 0.5 ? 'red' : 'pale'),
    ...[[-12, -8, 0.2], [-15, -3, -0.2], [8, 13, 0.25], [15, -4, -0.3], [-7, 13, 0.1]].flatMap(([x, z, l]) => [bar([x, 10, z], [x + l * 8, 19, z - 1.4], 0.35, 'wood'), blade([x + l * 6, 16.6, z - 1], [x + l * 8.4, 20, z - 1.6], [1, 0, 0], 0.9, 'pale'), blade([x + l * 6, 16.6, z - 1], [x + l * 8.4, 20, z - 1.6], [0, 0, 1], 0.9, 'pale')]),
    crag(0, -1, 9, 12, 20, 13.4, 5, (x, y, z) => y > 10.8 && noise(x * 0.4, 1, z * 0.4, 8) > 0.1 ? noise(x, y, z, 1) > 0.4 ? 'green' : 'moss' : stone(x, y, z)),
  ];
} };

// ---------------------------------------------------------------- a great serpent wound up a ruined temple, about to strike
const serpent = { high: 80, parts: () => {
  const skin = (x, y, z) => scales('green', 'lime', 1.8, 0.2)(x, y, z), path = [];
  for (let i = 0; i <= 30; i++) { const t = i / 30, a = 2.2 + t * 6.6 * PI, k = t * 3.05, s = min(2, floor(k)), f = min(1, max(0, (k - s - 0.7) / 0.3)), R = [20, 16, 12, 9][s] + ([20, 16, 12, 9][s + 1] - [20, 16, 12, 9][s]) * f, y = t < 0.72 ? 13 + 4 * (s + f) : 21 + 4 * f, r = 0.5 + 2.9 * min(1, t * 1.9); path.push([cos(a) * R * 1.02, y + r, sin(a) * R * 1.02, r]); }
  const last = path[path.length - 1], g0 = atan2(last[2], last[0]); for (let i = 1; i <= 9; i++) { const t = i / 9, a = g0 + t * 2.05 * PI, R = 9 + 0.2 * t; path.push([cos(a) * R, last[1] + t * 18, sin(a) * R, 3.4 + 0.4 * t]); }
  const e = path[path.length - 1]; path.push([e[0] * 0.35, e[1] + 5, e[2] * 0.35 - 1, 3.9], [0, 54, -1.4, 3.7], [0, 62, 0, 3.3], [0, 67, 3, 3]);
  const band = (x, y, z, t) => { const b = wrap(t * 24); return b < 0.09 || b > 0.4 && b < 0.49 ? 'gold' : b < 0.4 ? (abs(wrap(b * 5) - 0.5) < 0.16 ? 'gold' : 'moss') : skin(x, y, z); };
  const block4 = (x, y, z) => { const r = floor(y / 2), u = (abs(x) > abs(z) ? z : x) + (r & 1) * 2.2; return wrap(y / 2) < 0.14 || wrap(u / 4.4) < 0.08 ? 'gray' : noise(x * 0.45, y * 0.6, z * 0.45, 5) > 0.75 ? 'moss' : 'ash'; };
  return [
    // the head: jaws wide, fangs, a forked tongue, venom
    ...pair([ball(3.1, 70.2, 7.4, 1, 1, 1.3, (x, y, z) => abs(z - 7.7) < 0.35 ? 'dark' : 'amberlight'), limb([[1.6, 72, 5.4, 0.9], [3.8, 71.8, 8.8, 0.7]], 'gold'), limb([[1.9, 67.6, 12.6, 0.72], [1.9, 63.6, 13, 0.14]], 'pale'), ball(1.9, 62.4, 13, 0.55, 0.9, 0.55, 'greenlight'), limb([[1.5, 62.6, 11.4, 0.5], [1.5, 65, 11.8, 0.12]], 'pale'), limb([[0.2, 60.4, 17.4, 0.5], [2.2, 60.8, 20.6, 0.2]], 'red'), ball(1, 69.6, 15.2, 0.45, 0.4, 0.5, 'dark')]),
    ...bend([[0, 63.4, 8, 0.8], [0, 62, 13, 0.7], [0, 60.2, 17.6, 0.6]], 'red', 3), limb([[0, 65.4, 8, 2.2], [0, 65.2, 11.6, 1.5]], 'rose'),
    ball(0, 69, 7.6, 4.2, 3, 5.2, skin), limb([[0, 69, 10, 3], [0, 68.4, 15, 1.7]], (x, y, z) => y < 67.4 ? 'rose' : skin(x, y, z)), limb([[0, 63.6, 5.6, 2.6], [0, 60.4, 12.6, 1.5]], (x, y, z) => y > 62.4 - (z - 7) * 0.35 ? 'rose' : 'sand'),
    // the hood, ribbed inside, with eyes on its back
    { lo: [-13.6, 45, -5], hi: [13.6, 72, 7], at: (x, y, z) => { const t = (y - 45) / 26, w = 12.8 * sin(PI * min(1, t ** 0.85)) ** 0.75 + 0.6, a = abs(x), Z = 1.2 + a * a * 0.034 - (58 - y) * 0.09, d = z - Z; if (t < 0 || t > 1 || a > w || abs(d) > 1.1 - 0.3 * a / w) return null; if (a > w - 1.1) return 'gold'; if (d > 0) return a < 3.6 ? wrap(y / 1.8) < 0.28 ? 'gold' : 'sand' : abs(wrap((a - 3.6) / 2.6) - 0.5) > 0.42 ? 'gold' : 'copper'; const q = hypot(a - 6, y - 60); return q < 1.2 ? 'amberlight' : q < 2.4 ? 'dark' : q < 3.4 ? 'gold' : skin(x, y, z); } },
    ...bend(path.slice(-5), (x, y, z) => z > 1.6 && abs(x) < 2.8 && y > 48 ? wrap(y / 1.8) < 0.28 ? 'gold' : 'sand' : skin(x, y, z), 4), ...bend(path.slice(0, -4), band, 3),
    // the broken pillar it holds
    { lo: [-6, 25, -6], hi: [6, 49, 6], at: (x, y, z) => { const g = wrap(atan2(z, x) / (2 * PI)), q = hypot(x, z), top = 46 + 2.6 * sin(x * 0.8) - z * 0.4; if (y > top) return null; if (y < 27) return max(abs(x), abs(z)) < 5.9 ? 'gray' : null; return q > 5.3 - (abs(wrap(g * 12) - 0.5) < 0.2 ? 0.6 : 0) ? null : wrap(y / 6.4) < 0.08 ? 'dark' : noise(x * 0.5, y * 0.4, z * 0.5, 3) > 0.7 ? 'moss' : 'ash'; } },
    // fires at the corners of the first step, and faces cut in the stone
    ...circle(4, g => { const c = cos(g + PI / 4) * 30, s = sin(g + PI / 4) * 30; const X = max(-21, min(21, c)), Z = max(-21, min(21, s)); return [lathe(X, Z, [[13, 1.6], [15, 1.2], [17, 2.3], [18, 2.3]], (x, y) => y > 17 ? 'gold' : 'dark'), ...tongue([X, 17.6, Z], g, 0.5, 5.4, 1.7, 1, fire)]; }),
    ...[0, 1, 2, 3].map(k => ({ lo: [-23.6, 9, -23.6], hi: [23.6, 25, 23.6], at: (x, y, z) => { const i = floor((y - 9) / 4); if (i !== k) return null; const h = 23.4 - i * 4, a = max(abs(x), abs(z)); if (a > h) return null; const u = abs(x) > abs(z) ? z : x, v = y - 9 - i * 4; if (v > 3.2) return a > h - 0.9 ? 'gold' : noise(x * 0.4, 1, z * 0.4, i) > 0.6 ? 'moss' : wrap(x / 4.4) < 0.08 || wrap(z / 4.4) < 0.08 ? 'gray' : 'ash'; if (a > h - 0.8 && abs(u) < h - 2 && abs(u) > 5) { const c = wrap((abs(u) - 5) / 5.6) * 5.6; if (sign(floor((abs(u) - 5) / 5.6) * 5 + i * 3, c * 1.7, v * 2.6)) return 'dark'; } return block4(x, y, z); } })),
    // the stair up the front
    { lo: [-4.4, 9, 7], hi: [4.4, 25.6, 23.9], at: (x, y, z) => { const t = 25 - max(0, floor((z - 7.6) / 1.05)) * 1.05; return y > (abs(x) > 3.4 ? t + 1.2 : t) ? null : abs(x) > 3.4 ? 'gold' : y > t - 0.4 ? 'pale' : 'ash'; } },
  ];
} };

// ---------------------------------------------------------------- a tree as old as the hills, with a stair up it and lamps in its boughs
const tree = { high: 84, parts: () => {
  const bark = (x, y, z) => { const g = atan2(z, x), n = sin(g * 7 + y * 0.32 + 1.4 * sin(y * 0.17)); return n > 0.62 ? 'dark' : n < -0.55 ? 'wood' : 'brown'; }, leaf = ['lime', 'green', 'moss'], out = [];
  const tops = [[0, 73, 0, 9.6], [-11, 68, 5, 9], [10.6, 69, 4, 9], [2, 67.6, -12, 9], [-1, 65.6, 13, 8.6], [-15.4, 59.6, -5.6, 8], [15.6, 60.4, -6.6, 7.8], [14.4, 57.6, 10, 8.2], [-14, 57, 11.6, 8.2], [-7, 60, -15.4, 7.8], [9, 58, -15, 7.6]];
  const lamp = (x, y, z, l) => [bar([x, y, z], [x, y + l, z], 0.3, 'dark'), lathe(x, z, [[y - 3, 1.3], [y - 2.4, 1.6], [y - 2.2, 1.35], [y - 0.6, 1.35], [y - 0.4, 1.7], [y + 0.6, 0.3]], (a, b) => b > y - 0.5 || b < y - 2.3 ? 'dark' : 'amberlight')];
  // the way in at its foot, and windows
  out.push(...[[0, 16.4, 8.4, 2.1, 4, 'amberlight'], [3.4, 27.6, 5.4, 1, 1.4, 'amberlight'], [-2.6, 40, 5, 1, 1.4, 'amberlight']].flatMap(([x, y, z, w, h, k]) => [{ lo: [x - w - 0.9, y - h - 0.6, z - 3.4], hi: [x + w + 0.9, y + h + 1, z + 1.6], at: (a, b, c) => { const q = b > y ? hypot((a - x) / w, (b - y) / h) : max(abs(a - x) / w, (y - b) / h); return q < 0.94 ? abs(a - x) < 0.3 || c > z + 0.3 ? 'none' : k : q < 1.3 && c < z + 1 ? 'sand' : null; } }]));
  // the stair, winding up to a deck, with a rail
  for (let i = 0; i < 34; i++) { const t = i / 33, g = 1.2 + t * 7.4, y = 12.6 + t * 22.6, r = 6.6 - t * 1.2, c = cos(g), s = sin(g); out.push(limb([[c * (r - 2), y, s * (r - 2), 0.75], [c * (r + 4.4), y, s * (r + 4.4), 0.75]], i & 1 ? 'wood' : 'sand')); if (i % 3 === 0) out.push(bar([c * (r + 4.4), y, s * (r + 4.4)], [c * (r + 4.4), y + 3.6, s * (r + 4.4)], 0.35, 'wood')); if (i) { const G = g - 7.4 / 33, Y = y - 22.6 / 33, Q = r + 1.2 / 33; out.push(bar([cos(G) * (Q + 4.4), Y + 3.6, sin(G) * (Q + 4.4)], [c * (r + 4.4), y + 3.6, s * (r + 4.4)], 0.38, 'sand')); } }
  out.push(hoop([0, 36, 0], [0, 1, 0], 7.6, 4, 0.7, (g, o, d) => d > 3.2 ? 'sand' : wrap(g * 26) < 0.12 ? 'dark' : 'wood'), hoop([0, 40, 0], [0, 1, 0], 11.2, 0.4, 0.4, 'sand'), ...circle(18, g => [bar([cos(g) * 11.2, 36, sin(g) * 11.2], [cos(g) * 11.2, 40, sin(g) * 11.2], 0.34, 'wood')]), ...circle(7, g => [limb([[cos(g) * 4, 30, sin(g) * 4, 0.9], [cos(g) * 9.6, 35.4, sin(g) * 9.6, 0.8]], 'wood')]));
  // lamps, and creepers hanging from the leaves
  [[-17, 46, 4, 6], [17, 47, 2, 6], [9, 44, 14, 8], [-8, 45, 15.6, 7], [3, 46, -18, 7], [-14, 44, -10, 8], [15, 45, -13, 7]].forEach(q => out.push(...lamp(...q)));
  for (let i = 0; i < 26; i++) { const g = i * 2.4, q = 12 + 10 * chance(i, 2), y = 54 - 2 * chance(i, 4), l = 5 + 10 * chance(i, 3); out.push(...bend([[cos(g) * q, y, sin(g) * q, 0.5], [cos(g) * q + 0.6, y - l / 2, sin(g) * q, 0.6], [cos(g) * q, y - l, sin(g) * q + 0.4, 0.25]], (x, a, z) => wrap(a / 2.2) < 0.3 ? 'pink' : 'moss', 3)); }
  // the crown, with blossom in it
  for (let i = 0; i < 60; i++) { const c = tops[i % tops.length], g = i * 2.4, u = 0.05 + 0.85 * chance(i, 5), s = sqrt(1 - u * u); out.push(ball(c[0] + cos(g) * s * c[3], c[1] + u * c[3] * 0.72, c[2] + sin(g) * s * c[3], 1, 0.9, 1, i % 4 ? 'pink' : 'whitelight')); }
  tops.forEach(([x, y, z, r], i) => out.push(leafy(x, y, z, r, r * 0.74, r, leaf, i)));
  tops.slice(1).forEach(([x, y, z]) => out.push(...bend([[x * 0.06, 42, z * 0.06, 2.8], [x * 0.42, 50, z * 0.42, 2.2], [x * 0.85, y - 4, z * 0.85, 1.1]], bark, 4)));
  // the trunk, wrung like a rope, and its roots over the stones
  for (let k = 0; k < 6; k++) out.push(...bend(Array.from({ length: 8 }, (_, i) => { const t = i / 7, g = k * PI / 3 + t * 3.2, r = 5.6 * (1 - t) ** 1.6 + 2.5; return [cos(g) * r, 9 + 46 * t, sin(g) * r, 3 - 1.3 * t]; }), bark, 3));
  out.push(...bend([[0, 9, 0, 7.4], [0, 20, 0, 5.4], [0, 38, 0, 4.4], [0, 70, 0, 2.2]], bark, 4));
  out.push(...circle(11, (g, i) => { if (abs(g - PI / 2) < 0.3) return []; const w = g + 0.25 * sin(i * 3), l = 18 + 5 * chance(i, 8); return bend([[cos(g) * 5, 19, sin(g) * 5, 2.7], [cos(w) * 9.6, 13.4, sin(w) * 9.6, 2.3], [cos(w + 0.15) * l * 0.78, 12.4, sin(w + 0.15) * l * 0.78, 1.6], [cos(w) * l, 9.6, sin(w) * l, 0.7]], bark, 4); }));
  // the ground: moss, stones, mushrooms that shine, and a path to the door
  out.push(...Array.from({ length: 22 }, (_, i) => { const g = i * 2.4, q = 13 + 8 * chance(i, 1), x = cos(g) * q, z = sin(g) * q, h = 1.6 + 2 * chance(i, 2); return [bar([x, 10, z], [x, 11 + h, z], 0.45, 'pale'), ball(x, 11.4 + h, z, 1.5, 0.95, 1.5, i % 3 ? 'bluelight' : 'purplelight')]; }).flat(), ...circle(20, (g, i) => [ball(cos(g) * 20.4, 9.8, sin(g) * 20.4, 2.8, 1.8 + 1.4 * chance(i, 6), 2.6, (x, y, z) => y > 11 && noise(x, y, z, i) > 0 ? 'moss' : stone(x, y, z))]));
  out.push({ lo: [-22, 9, -22], hi: [22, 13.5, 22], at: (x, y, z) => { const q = hypot(x, z), h = 11.6 + 0.9 * sin(x * 0.35) * cos(z * 0.3) + (q < 12 ? (12 - q) * 0.12 : 0); if (q > 21.4) return null; if (z > 6 && abs(x + 1.4 * sin(z * 0.5)) < 2.2) return y > 11.9 ? null : wrap(z / 2.3) < 0.2 ? 'brown' : 'ash'; return y > h ? null : noise(x * 0.8, 2, z * 0.8, 6) > 0.5 ? 'green' : 'moss'; } });
  return out;
} };

// ---------------------------------------------------------------- crystals as tall as a house, breaking out of the rock
const crystals = { high: 84, parts: () => {
  const cut = (set) => (k, s, e) => e ? 'pale' : s < 0.1 ? 'dark' : set[(k * 5 + (s > 0.55 ? 1 : 0)) % set.length], V = ['purple', 'purplelight', 'lilac', 'mauve'], B = ['blue', 'bluelight', 'sky', 'blue'], R = ['mauve', 'pink', 'purplelight', 'rose'], out = [];
  [[[0, 14, 0], [1.5, 83, -1], 6.6, 6, V], [[-6, 13, 3], [-14, 63, 8], 4.7, 6, B], [[7, 13, 2], [16, 60, 6], 4.6, 6, V], [[2, 13, -7], [6, 66, -15], 4.8, 6, B], [[-6, 13, -5], [-15, 52, -14], 4.2, 6, R], [[1, 12, 8], [3, 44, 18], 4, 6, R], [[-9, 11, 8], [-18, 34, 17], 3, 6, V], [[10, 11, -5], [21, 38, -11], 3.2, 6, R], [[10, 11, 8], [18.6, 32, 17], 2.8, 6, B], [[-11, 11, -2], [-22, 32, -4], 2.8, 6, B]].forEach(([a, b, r, n, s]) => out.push(shard(a, b, r, n, cut(s))));
  // small ones all round their feet
  for (let i = 0; i < 34; i++) { const g = i * 2.4, q = 9 + 10 * chance(i, 1), l = 5 + 9 * chance(i, 2), t = 0.35 + 0.5 * chance(i, 3); out.push(shard([cos(g) * q, 10.5, sin(g) * q], [cos(g) * (q + l * t * 0.5), 11 + l, sin(g) * (q + l * t * 0.5)], 1 + 0.8 * chance(i, 4), 6, cut([V, B, R][i % 3]), { tip: 0.4 })); }
  // splinters hanging in the air round the tallest, turning about it
  for (let i = 0; i < 15; i++) { const g = i * 2 * PI / 15, R1 = 13.5 + 3.6 * chance(i, 5), y = 68 + 7 * sin(g * 2 + 0.6), l = 1.6 + 1.8 * chance(i, 6); out.push(shard([cos(g) * R1, y - l, sin(g) * R1], [cos(g) * R1 + 0.8, y + l, sin(g) * R1], 1.15, 4, (k, s, e) => k & 1 ? 'whitelight' : 'purplelight', { tip: 0.5, foot: 0.2 })); }
  out.push(...circle(3, (g, i) => [torus([0, 40 + i * 9, 0], [0.25 * cos(g), 1, 0.25 * sin(g)], 10.6 - i * 1.3, 0.36, 'bluelight')]));
  // the rock, split by the light in it
  out.push({ lo: [-23, 9, -23], hi: [23, 21, 23], at: (x, y, z) => { const q = hypot(x, z), g = atan2(z, x), h = 9 + 10.5 * (1 - (q / (20.6 + 1.6 * sin(g * 5 + 1) + sin(g * 11))) ** 2) + 1.1 * noise(x * 0.45, 1, z * 0.45, 2); if (y > h || q > 23) return null; const w = abs(sin(g * 3.5 + 0.22 * q + 0.5 * sin(q * 0.7))) * q; return w < 1 && q > 3 && y > h - 1.4 ? y > h - 0.7 ? null : 'purplelight' : noise(x * 0.5, y * 0.9, z * 0.5, 4) > 0.8 ? 'gray' : 'dark'; } });
  return out;
} };

// ---------------------------------------------------------------- the heavens on a titan's shoulders
const armillary = { high: 86, parts: () => {
  const O = [0, 60, 0], n = [sin(0.41), cos(0.41), 0], up = k => add(O, n, k), skin = (x, y, z) => noise(x * 0.35 + y * 0.2, y * 0.35, z * 0.35, 4) > 0.95 ? 'ash' : 'pale', land = (x, y, z) => noise(x * 0.62, y * 0.62, z * 0.62, 11) + 0.4 * noise(x * 1.3, y * 1.3, z * 1.3, 2);
  const mark = (many, a, b) => (g, o) => abs(o) > 0.62 ? a : wrap(g * many) < 0.32 ? 'dark' : b;
  return [
    // the world in the middle, its moon, the sun on its road
    ball(...O, 6.8, 6.8, 6.8, (x, y, z) => { const X = x, Y = y - 60, r = hypot(X, Y, z), l = land(X, Y, z), h = X * n[0] + Y * n[1]; if (r > 6.45) return l > 0.45 && abs(h) < 5.2 || noise(X * 0.5, Y * 1.4, z * 0.5, 7) > 0.85 ? noise(X * 0.5, Y * 1.4, z * 0.5, 7) > 0.85 ? 'pale' : 'green' : null; return abs(h) > 5.6 ? 'pale' : l > 0.45 ? l > 0.95 ? 'sand' : 'green' : l > 0.3 ? 'sky' : 'blue'; }),
    ball(9.2, 63.4, 5.4, 1.5, 1.5, 1.5, 'ash'), ball(-15.6, 57.6, 8, 2.3, 2.3, 2.3, (x, y, z) => noise(x, y, z) > 0 ? 'amberlight' : 'orangelight'), ...circle(8, g => [limb([[-15.6 + cos(g) * 2, 57.6 + sin(g) * 2, 8, 0.6], [-15.6 + cos(g) * 3.9, 57.6 + sin(g) * 3.9, 8, 0.12]], 'gold')]),
    // its axis, and the circles about it: the two through the poles, the line, the tropics, the polar circles
    limb([[...up(-23), 0.65], [...up(23), 0.65]], 'iron'), ball(...up(22.6), 1.5, 1.5, 1.5, 'gold'), limb([[...up(23), 1], [...up(25.4), 0.1]], 'gold'), ball(...up(-22), 1.3, 1.3, 1.3, 'gold'),
    hoop(O, [0, 0, 1], 18.4, 0.6, 0.9, 'gold'), hoop(O, [n[1], -n[0], 0], 18.4, 0.6, 0.9, 'gold'), hoop(O, n, 18.4, 0.65, 1.1, mark(72, 'gold', 'copper')), ...[1, -1].flatMap(k => [hoop(up(7.3 * k), n, 16.9, 0.5, 0.65, 'copper'), hoop(up(16.8 * k), n, 7.4, 0.5, 0.65, 'copper')]),
    // the wide band of the zodiac: twelve signs with a light between each
    hoop(O, [-0.06, 1, 0.12], 16.2, 0.5, 2.5, (g, o) => { if (abs(o) > 2) return 'gold'; const c = wrap(g * 12), k = floor(g * 12); return c < 0.07 ? 'glow' : sign(k * 5 + 2, (c - 0.14) * 11.5, (o + 2) * 2) ? 'gold' : 'blue'; }),
    // the great fixed circle with its scale
    hoop(O, [0, 0.03, 1], 22, 0.9, 1.4, (g, o, d) => abs(o) > 0.9 ? 'gold' : d > 0.3 || d < -0.3 ? wrap(g * 120) < 0.4 ? 'dark' : 'pale' : 'copper'), ...circle(12, g => [ball(cos(g) * 23, 60 + sin(g) * 23, 0.6, 0.9, 0.9, 1.4, 'gold')]),
    // the titan: head bowed under it, curls and beard
    ...pair([ball(1.3, 38.8, 9.3, 0.55, 0.4, 0.5, 'dark'), limb([[0.7, 39.8, 9.3, 0.5], [2.2, 39.8, 8.8, 0.45]], skin)]), limb([[0, 39, 9.2, 0.6], [0, 37.6, 10.1, 0.75]], skin),
    ...Array.from({ length: 26 }, (_, i) => { const g = i * 2.4, u = -0.1 + 1.1 * chance(i, 1), s = sqrt(max(0, 1 - u * u)); return ball(cos(g) * s * 3.1, 39.4 + u * 3, 5.2 + sin(g) * s * 2.9 - 0.6, 1.15, 1.1, 1.15, 'gold'); }).filter(q => q.hi[2] < 8.8), ...Array.from({ length: 13 }, (_, i) => ball((i % 5 - 2) * 1, 36.4 - floor(i / 5) * 1.3, 8.6 + 0.5 * (i % 2), 0.95, 1.1, 0.9, 'gold')), ball(0, 38.8, 6.2, 2.9, 3.3, 3.2, skin),
    // chest, back, belly
    limb([[0, 36.6, 4, 2.7], [0, 34, 1, 3]], skin), ...pair([ball(3, 33.6, 3.8, 3.4, 2.7, 2.8, skin), ball(7.2, 35.8, -0.4, 3.4, 3.2, 3.4, skin), limb([[1.6, 38, -1.4, 2.2], [7, 37, -1, 2.4]], skin), ball(1.3, 29.6, 4.2, 1.2, 1.1, 1.1, skin), ball(1.3, 27, 4, 1.2, 1.1, 1.1, skin),
      // arms up to the ring, hands round it
      ...bend([[7.6, 35.8, -0.4, 2.7], [13.2, 37.4, 1.6, 2.4], [14.4, 39.6, 1.8, 2], [13, 44.6, 0.8, 1.45]], skin, 4), ball(12.8, 37.8, 1.4, 2.8, 2.3, 2.6, skin), ...[-1, 0, 1].map(d => limb([[12.8 + d * 0.8, 44, 2, 0.75], [12 + d, 45.8, 2.2, 0.7], [11.4 + d, 45.6, 0.4, 0.6]], skin)), torus([13.4, 43, 1.2], [-0.25, 0.95, -0.15], 1.7, 0.55, 'gold')]),
    limb([[0, 23, -2.4, 4.6], [0, 28, -0.8, 5], [0, 34, 0.4, 5.6]], skin),
    // the cloth round his hips, one knee on the rock
    { lo: [-6.6, 15, -8], hi: [6.6, 25.4, 7], at: (x, y, z) => { const r = 5.7 + (24.6 - y) * 0.14; if (hypot(x, (z + 1.6) * 1.05) > r || y > 24.8) return null; if (y < 18.6 && (z < 0 ? y < 16.4 : abs(x) > 2.4)) return null; return y > 23.6 ? 'gold' : wrap((x + 0.3 * y) / 1.9) < 0.26 ? 'plum' : 'accent'; } },
    ...bend([[3.4, 21.6, -1, 3.5], [6.8, 23.4, 7.6, 2.8]], skin, 4), ...bend([[6.8, 23.4, 7.6, 2.6], [7, 18, 6.4, 2.4], [6.8, 13.6, 6, 1.6]], skin, 4), ball(6.8, 13, 8, 1.8, 1.3, 3, skin), ball(6.8, 24, 8.4, 2.4, 2.2, 2.2, skin),
    ...bend([[-3.4, 21, -2, 3.5], [-6.6, 15, 4, 2.8]], skin, 4), ...bend([[-6.6, 14.6, 4, 2.6], [-6.6, 14.4, -4, 2.3], [-6.4, 13.4, -10.4, 1.5]], skin, 4), ball(-6.4, 13.4, -12, 1.5, 1.8, 1.3, skin),
    // the rock, and stars cut round its foot
    crag(0, -1, 9, 13, 17, 13.4, 9, stone), { lo: [-22, 9, -22], hi: [22, 11.4, 22], at: (x, y, z) => { const o = oct(x, z), g = wrap(atan2(z, x) / (2 * PI)); return o > 21.8 ? null : y > 10.6 ? o > 20.6 ? 'gold' : wrap(g * 24) < 0.2 && o > 17.4 && o < 19.8 ? 'glow' : 'blue' : 'dark'; } },
  ];
} };

// ---------------------------------------------------------------- a pharaoh enthroned before the gate of a temple
const pharaoh = { high: 82, parts: () => {
  const skin = 'sand', pleat = (x, y, z) => wrap((x + (y - 28) * 0.12) / 1.5) < 0.35 ? 'gold' : 'pale';
  const guard = () => { const X = 17.4, Z = 9.6; return [
    // a jackal-headed guard with a spear that ends in fire
    limb([[X, 45.4, Z + 1, 2.1], [X, 44.4, Z + 5.4, 1]], 'dark'), ...[-1.3, 1.3].map(k => blade([X + k, 46.6, Z - 0.4], [X + k * 1.3, 52.4, Z - 0.8], [0, 0, 1], 1, (s, u) => abs(u) < 0.4 && s > 0.2 && s < 0.8 ? 'gold' : 'dark', { thick: 0.7, point: 0.2 })), ...[-1.2, 1.2].map(k => ball(X + k, 45.8, Z + 2.6, 0.5, 0.5, 0.6, 'amberlight')),
    { lo: [X - 3.4, 38, Z - 2.6], hi: [X + 3.4, 47, Z + 2], at: (x, y, z) => abs(x - X) < 2.6 + (47 - y) * 0.09 && z - Z < 1.2 && (y < 44 || z < Z + 0.6) ? wrap(y / 1.5) < 0.45 ? 'gold' : 'blue' : null }, hoop([X, 39.4, Z], [0, 1, 0.1], 2.4, 1.6, 0.9, (g, o, d) => wrap(d * 0.8) < 0.5 ? 'gold' : 'blue'),
    limb([[X, 39, Z, 3], [X, 33, Z, 2.4], [X, 29.6, Z, 2.6]], 'dark'), lathe(X, Z, [[23, 3.7], [29, 2.7], [30, 2.8]], (x, y, z) => y > 29 ? 'gold' : wrap((x + 0.2 * y) / 1.3) < 0.35 ? 'gold' : 'pale'), ...[-1.4, 1.4].map(k => limb([[X + k, 24, Z, 1.5], [X + k, 16, Z + (k > 0 ? 1 : -0.6), 1.1]], 'dark')), ...[-1.4, 1.4].map(k => ball(X + k, 15.4, Z + 1.4, 1.2, 0.9, 2.2, 'dark')),
    ...bend([[X - 3, 38, Z, 1.2], [X - 3.6, 32, Z + 0.6, 1], [X - 2.4, 29, Z + 4, 0.9]], (x, y) => abs(y - 35) < 0.7 ? 'gold' : 'dark', 3), ...bend([[X + 3, 38, Z, 1.2], [X + 4.2, 33, Z + 1, 1], [X + 4.2, 34, Z + 4.6, 0.9]], (x, y) => abs(y - 35.6) < 0.7 ? 'gold' : 'dark', 3), bar([X + 4.2, 14.6, Z + 5], [X + 4.2, 48, Z + 5], 0.5, 'gold'), blade([X + 4.2, 47, Z + 5], [X + 4.2, 53.4, Z + 5], [0, 0, 1], 1.4, 'amberlight', { thick: 0.6, point: 0.3 }),
    block(X - 5, X + 5.4, 13, 14.8, Z - 4, Z + 6.6, (x, y) => y > 14 ? 'gold' : 'dark')]; };
  const face = ROYAL().map(q => shift(q, [0, 7.6, -7]));
  return [
    // the two crowns over his headcloth
    lathe(0, -5.2, [[65.4, 5.6], [69, 5.9], [70.4, 5.9], [70.5, 4], [74, 4.4], [77, 3], [78.6, 1.5], [79.6, 2], [81, 1.2]], (x, y, z, g, d, r) => y < 70.4 ? 'red' : 'pale'), block(-2.4, 2.4, 70, 78.6, -10.6, -9, (x, y) => 'red'), ...bend([[0, 70.4, 0.4, 0.5], [0, 74, 2.4, 0.5], [0, 75.4, 4.4, 0.5], [0, 74.2, 5, 0.4]], 'red', 3),
    ...face,
    // crook and flail crossed on his chest
    bar([4.4, 33.6, 3], [-6.6, 43, 2.4], 0.6, (x, y) => wrap(y / 2.2) < 0.5 ? 'gold' : 'blue'), ...bend([[-6.6, 43, 2.4, 0.62], [-8.6, 45.8, 2.4, 0.62], [-10.6, 45, 2.4, 0.62], [-10, 42.8, 2.4, 0.55]], 'gold', 3), bar([-4.4, 33.6, 3.4], [6.6, 43, 2.8], 0.6, (x, y) => wrap(y / 2.2) < 0.5 ? 'gold' : 'blue'), ...[0, 1, 2].map(i => bar([6.6, 43, 2.8], [8.6 + i * 1.4, 36 + i * 0.7, 3.6], 0.42, (x, y) => wrap(y / 1.4) < 0.5 ? 'blue' : 'gold')),
    // arms across, bracelets, chest and belt
    ...pair([ball(7.4, 45.4, -3.4, 3, 2.8, 2.9, skin), ...bend([[7.8, 44.6, -3.4, 2.5], [9, 37.4, -1.4, 2.1], [3, 38.2, 3.2, 1.6]], (x, y, z, t) => t > 0.2 && t < 0.28 || t > 0.76 && t < 0.86 ? 'gold' : skin, 4), ball(2.6, 38.6, 3.8, 1.7, 1.6, 1.4, skin)]), ...bend([[0, 47, -4, 5], [0, 41, -3.6, 6], [0, 34, -3.6, 5.4], [0, 30, -4, 5.6]], (x, y) => y < 33 && y > 31 ? wrap(x / 1.6) < 0.5 ? 'gold' : 'blue' : skin, 4),
    // his lap in pleated linen, the apron, legs and feet
    ...pair([limb([[3.8, 29, -3, 4], [4, 28.6, 8, 3.7]], pleat), limb([[4, 27, 8.6, 3.2], [4, 17, 8.6, 2.4]], (x, y) => y > 25.6 ? pleat(x, y, 0) : y < 18.8 && y > 17.6 ? 'gold' : skin), limb([[4, 16, 8.4, 1.9], [4, 15.4, 13.2, 1.5]], skin), ...[-1.1, 0, 1.1].map(d => ball(4 + d, 15.2, 14.6, 0.6, 0.6, 0.7, 'gold'))]),
    { lo: [-2.6, 16, 9], hi: [2.6, 31, 13], at: (x, y, z) => { const w = 1.6 + (31 - y) * 0.06; return abs(x) > w || abs(z - 11.4) > 0.9 ? null : abs(x) > w - 0.6 || wrap(y / 2.4) < 0.25 ? 'gold' : floor(y / 2.4) & 1 ? 'blue' : 'red'; } },
    // the throne: signs down its sides, lions' feet, a back higher than his shoulders
    { lo: [-11.6, 14.8, -12.4], hi: [11.6, 47, 9], at: (x, y, z) => { const a = abs(x); if (z < -8.6) return y > 46.4 ? null : a > 9.8 || y > 44.6 ? a < 10.6 ? 'gold' : null : 'accent'; if (a > 7.4 && a < 11.2 && y < 30.6 && z < 6.4) { if (y > 29 || y < 16.4 || z > 5 || z < -7.4) return 'gold'; return a > 10.4 ? sign(floor((y - 16.4) / 6.2) * 3 + floor((z + 7.4) / 6.2), wrap((z + 7.4) / 6.2) * 9, wrap((y - 16.4) / 6.2) * 9) ? 'gold' : 'blue' : 'dark'; } return a < 7.6 && y < 25.6 && z < 4.6 ? 'dark' : null; } }, block(-9, 9, 13, 14.8, 4, 17.6, (x, y, z) => y > 14 && (abs(x) > 8 || z > 16.6) ? 'gold' : 'wood'),
    ...pair(guard()),
    // fires before him
    ...pair([lathe(10.2, 20, [[13, 1.8], [14, 0.8], [18, 0.8], [20, 2.3], [21, 2.3]], (x, y) => y > 20 ? 'gold' : 'copper'), ...tongue([10.2, 20.6, 20], 1, 0.4, 6, 1.8, 1, fire)]),
    // the gate behind: two towers leaning in, a winged sun over the way between, flags on their masts
    hoop([0, 63.6, -11.6], [0, 0, 1], 1.7, 1.7, 1, (g, o, d) => d > 0.9 ? 'gold' : 'amberlight'), ...pair([0, 1, 2].flatMap(r => Array.from({ length: 5 - r }, (_, i) => blade([3 + i * 0.4, 64.6 - r * 1.3, -12], [15.4 - r * 3.4 - i * 1.4, 65.6 - r * 2 - i * 0.9, -12], [0, 0, 1], 0.95, (s, u) => abs(u) > 0.6 ? 'gold' : ['blue', 'red', 'sky'][r], { thick: 0.5 + 0.1 * r })))),
    ...pair([bar([21.8, 13, -11.4], [21.8, 76, -12.6], 0.6, 'wood'), ball(21.8, 76.6, -12.6, 1, 1, 1, 'gold'), { lo: [12, 66, -15], hi: [21.8, 75.6, -10], at: (x, y, z) => { const t = (21.8 - x) / 9.4; return t < 0 || t > 1 || y > 75 - t * 1.4 || y < 67.6 + 1.6 * t || abs(z + 12.6 + 1.3 * sin(t * 5)) > 0.55 ? null : wrap(t * 2.5) < 0.5 ? 'red' : 'blue'; } }]),
    { lo: [-23.8, 13, -23.8], hi: [23.8, 67, -13], at: (x, y, z) => { const a = abs(x), h = y - 13, tow = a > 5.6, top = tow ? 54 : 47; if (h > top) return null; const e = 23 - h * 0.05, front = -13.4 - h * 0.045, flare = h > top - 4 ? (h - top + 4) * 0.35 : 0; if (a > e + min(flare, 0.8) || z > front + flare || z < -23.4 + h * 0.03) return null; if (h > top - 1) return 'gold'; if (h > top - 4) return wrap(x / 1.5) < 0.5 ? 'blue' : 'gold'; if (h > top - 5) return 'gold'; if (!tow && h < 40) return z > front - 3.4 ? 'none' : wrap(y / 5) < 0.12 || a < 0.4 ? 'gold' : 'wood'; if (a < 7 && h < 42) return 'gold'; if (z > front - 0.8) { const c = 5.2, u = a - 8, r = floor(h / 6.4); if (u > 0 && u < c * 2.6 && sign(floor(u / c) * 7 + r * 5, wrap(u / c) * 9.4 - 0.4, wrap(h / 6.4) * 9.6 - 0.6)) return (floor(u / c) + r) % 3 ? 'copper' : 'blue'; } return wrap(y / 3.2) < 0.07 ? 'wood' : 'sand'; } },
    // the terrace
    { lo: [-23.8, 9, -23.8], hi: [23.8, 13, 23.8], at: (x, y, z) => { const e = 23.7 - max(abs(x), abs(z)); if (e < 0) return null; if (z > 17 && abs(x) < 6) return y > 13 - floor((z - 17) / 1.7) ? null : 'sand'; return y > 12 ? e < 1.1 ? 'gold' : wrap(x / 5.8 + 0.5) < 0.07 || wrap(z / 5.8) < 0.07 ? 'copper' : 'sand' : wrap((abs(x) > abs(z) ? z : x) / 3) < 0.3 && e < 0.9 ? 'blue' : 'wood'; } },
  ];
} };

export const GRAND_B = { tesla, reactor, knight, serpent, tree, crystals, armillary, pharaoh };
