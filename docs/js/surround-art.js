// What runs round the plot (surrounds.js) as sculptures, for fine detail: the coil towers, two engines and their ore wagons, the loading tower
// with its bucket elevator, the sluice gates and the pump houses. Built of parts, as the great monuments are (grand-kit.js). In sixteenths of a
// block: x along the side, y up from the ground, z in from the plot's edge. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, wrap, chance, bend, lathe, hoop, bar, circle, torus, slab, cog, tube, mirrored, taper, railing, stripes, valve, lump, heap } from './grand-kit.js';
import { artGrid } from './art-grid.js';

const { abs, hypot, max, min, sin, cos, floor, ceil, atan2, PI } = Math;
const hazard = stripes(10);
// ---------------------------------------------------------------- the coil tower: 5 by 5 blocks. RIM: how high its great ring is, where the arcs leave it
export const RIM = 200;
function pylon({ old }) {
  const c = 40, rivet = old ? 'gold' : 'iron', steel = old ? 'dark' : 'gray', T = (g, r, y, w) => [c + cos(g) * r, y, c + sin(g) * r, ...(w ? [w] : [])];
  const helix = (g0, dir) => bend(Array.from({ length: 25 }, (_, i) => T(g0 + dir * i / 24 * 5 * PI, 18.5 - i / 24 * 4, 50 + i / 24 * 106, 1.5)), 'glow', 2);
  return [
    // the crown: a great ring of polished plates, a smaller one over it, light between them, and the terminal with its corona
    torus([c, RIM, c], [0, 1, 0], 22, 9, (g, t) => wrap(g * 12) < 0.05 ? 'dark' : abs(t - 0.25) < 0.03 || abs(t - 0.75) < 0.03 ? 'dark' : wrap(t * 1 + 0.3) < 0.5 ? 'pale' : 'iron'),
    // (the points the arcs jump from)
    ...circle(4, g => [bar(T(g, 28, RIM), T(g, 36, RIM), 1.6, 'dark'), ball(...T(g, 36.4, RIM), 3.6, 3.6, 3.6, 'glow')]),
    hoop([c, RIM, c], [0, 1, 0], 13, 4, 3, g => wrap(g * 8) < 0.5 ? 'glow' : 'dark'), lathe(c, c, [[RIM - 4, 10], [RIM + 6, 10], [RIM + 8, 6], [RIM + 16, 6]], (x, y, z, g) => y > RIM + 9 && y < RIM + 13 ? 'glow' : 'ink'),
    torus([c, RIM + 18, c], [0, 1, 0], 11, 5, (g, t) => wrap(g * 8) < 0.07 ? 'dark' : wrap(t + 0.3) < 0.5 ? 'pale' : 'iron'), lathe(c, c, [[RIM + 16, 7], [RIM + 24, 7], [RIM + 26, 3], [RIM + 31, 3]], 'ink'), ball(c, RIM + 36, c, 6, 6, 6, 'whitelight'),
    ...circle(6, g => bend([T(g, 5, RIM + 37, 1.4), T(g + 0.5, 10, RIM + 42, 1.7), T(g + 0.2, 14, RIM + 39, 1.7), T(g + 0.7, 18, RIM + 45, 1.6)], 'glow', 2)),
    // the neck: porcelain discs
    ...Array.from({ length: 4 }, (_, i) => lathe(c, c, [[158 + i * 8, 8], [160 + i * 8, 13 - i], [162 + i * 8, 13 - i], [165 + i * 8, 7]], 'pale')), lathe(c, c, [[150, 7], [190, 7]], old ? 'copper' : 'iron'),
    // the winding: fine turns of wire between flanges, two lines of light twisted round it
    ...helix(0, 1), ...helix(PI, 1),
    ...[40, 76, 116, 154].map((y, i) => lathe(c, c, [[y, 18 - i], [y + 4, 18 - i]], (x, Y, z, g, q) => wrap(g * 12) < 0.3 && q > 15 - i ? rivet : 'dark')),
    lathe(c, c, [[20, 15], [44, 15], [156, 11]], (x, y) => wrap(y / 4) < 0.5 ? 'copper' : 'brown'),
    // the primary: three turns of pipe that climb outwards, on eight standoffs
    ...[[30, 21], [36, 25], [42, 29]].map(([y, r]) => torus([c, y, c], [0, 1, 0], r, 2.1, g => wrap(g * 24) < 0.12 ? 'gold' : 'orange')), ...circle(8, g => [slab([c + cos(g + 0.39) * 24, 33, c + sin(g + 0.39) * 24], [cos(g + 0.39) * 9, 13, sin(g + 0.39) * 9], [-sin(g + 0.39), 0, cos(g + 0.39)], [11, 1.4, 1.6], 'pale')]),
    // four riveted legs that lean in and clamp the winding, joined by a collar
    ...circle(4, g => { const a = g + PI / 4; return [...bend([T(a, 44, 6, 5), T(a, 41, 40, 4.6), T(a, 33, 84, 4), T(a, 21, 118, 3.6)], (x, y, z, t) => abs(t - 0.36) < 0.03 || abs(t - 0.7) < 0.03 ? rivet : steel, 4), ball(...T(a, 41, 9), 7, 5, 7, 'ink'), slab(T(a, 30, 62), [cos(a), 0.9, sin(a)], [-sin(a), 0, cos(a)], [14, 1.5, 1.5], steel)]; }),
    torus([c, 98, c], [0, 1, 0], 26, 2.4, g => wrap(g * 16) < 0.2 ? rivet : 'accent'), hoop([c, 116, c], [0, 1, 0], 20, 3, 4, g => wrap(g * 16) < 0.25 ? rivet : steel),
    // between the legs: cans with porcelain insulators, and pipes from them to the primary
    ...circle(4, g => { const p = T(g, 33, 0); return [lathe(p[0], p[2], [[10, 6.5], [30, 6.5], [32, 5], [32.1, 2], [35, 2], [36, 4], [37, 4], [38, 2], [40, 4], [41, 4], [42, 2], [46, 2]], (x, y) => y > 32 ? y > 42 ? 'gold' : 'pale' : y > 17 && y < 21 ? 'glow' : y < 13 || y > 28 ? 'dark' : old ? 'green' : 'ash'), ...bend([[...T(g, 33, 45), 1.4], [...T(g, 31, 50), 1.4], [...T(g, 25, 47), 1.4], [...T(g, 25, 42), 1.4]].map(q => q), 'gold', 2)]; }),
    // the plinth, eight-sided, with a striped edge
    lathe(c, c, [[0, 39.5], [6, 39.5]], (x, y, z, g, q) => q > 35.5 && y > 1 ? wrap(g * 32) < 0.5 ? 'yellow' : 'dark' : 'ink', 8), lathe(c, c, [[6, 34], [10, 32]], (x, y, z, g, q) => q > 29 && q < 31 ? 'glow' : 'body', 8), lathe(c, c, [[10, 22], [20, 18]], 'ink', 8),
  ];
}

// ---------------------------------------------------------------- the train: 5 blocks across (the track's middle at z = 40), its nose at x = 0
const MID = 40, RAIL = 4;
// a spoked wheel on each side, with a flange inside; and a disc wheel for small ones
const wheel = (x, r, n = 8) => mirrored(MID, [cog([x, RAIL + r, MID + 17], [0, 0, 1], r, 40, 1.9, (k, g) => k === 'tooth' || k === 'rim' ? 'iron' : k === 'hub' ? 'gold' : 'accent', { spokes: n, rim: 0.2, hub: 0.24 }), { lo: [x - r, RAIL, MID + 15], hi: [x + r, RAIL + 2 * r, MID + 19], at: (a, y, z) => { const q = hypot(a - x, y - RAIL - r); return q > r * 0.82 && q < r && z < MID + 19 ? 'iron' : z < MID + 16.4 && q < r ? 'dark' : y < RAIL + r - r * 0.35 && q < r * 0.82 && abs(a - x) < r * 0.5 && z < MID + 18.6 ? 'accent' : null; } }]);
const lampOn = (x, y, z, r) => [tube(x, x + 5, y, z, r, 'gold'), tube(x - 1, x, y, z, r - 1, 'whitelight')];
export const ORES = [['copper', 'orange'], ['gold', 'yellow'], ['redlight', 'red'], ['bluelight', 'sky']];
const louvres = (x, y) => wrap(x / 3) < 0.4 ? 'dark' : 'accent';

function steamer() {
  const H = 37, R = 14;
  return [
    ...lampOn(8, H + R + 6, MID, 5), bar([12, H + R - 2, MID], [12, H + R + 3, MID], 2, 'dark'),
    // the chimney, the bell, the two domes and the whistle
    lathe(24, MID, [[H + 10, 8], [H + 16, 5.5], [H + 26, 5.5], [H + 33, 9], [H + 36, 9], [H + 36.1, 7]], (x, y, z, g, q) => y > H + 35 && q < 6 ? 'none' : y > H + 32 && y < H + 34.5 ? 'gold' : 'dark'),
    ...bend([[37, H + R - 1, MID - 4, 1], [37, H + R + 9, MID - 3, 1], [37, H + R + 9, MID + 3, 1], [37, H + R - 1, MID + 4, 1]], 'dark', 2), lathe(37, MID, [[H + R + 1, 3.6], [H + R + 3, 2.8], [H + R + 7, 1.6]], 'gold'),
    lathe(54, MID, [[H + 10, 9], [H + 15, 7], [H + 20, 7], [H + 24, 5], [H + 26, 1]], (x, y) => y < H + 16 ? 'dark' : 'gold'), lathe(76, MID, [[H + 10, 8], [H + 15, 6], [H + 19, 6], [H + 21, 3]], 'accent'), limb([[88, H + 10, MID, 1.3], [88, H + 24, MID, 1.3]], 'gold'), ball(88, H + 25, MID, 2, 2.4, 2, 'gold'),
    // the smokebox and its door, and the boiler with its bands
    tube(12, 14.5, H, MID, 11, (x, g, q) => q < 0.16 ? 'gold' : abs(q - 0.55) < 0.07 || wrap(g * 2 + 0.25) < 0.06 && q < 0.8 ? 'iron' : 'dark'), tube(14, 34, H, MID, R, (x, g, q) => q > 0.86 && wrap(g * 14) < 0.22 && (x < 17 || x > 31) ? 'gold' : 'dark'),
    tube(34, 94, H, MID, R, x => [36, 54, 72, 91].some(b => abs(x - b) < 1.4) ? 'gold' : 'accent'),
    ...mirrored(MID, [bar([18, H + 6, MID + R], [92, H + 6, MID + R], 0.9, 'gold'), ...[24, 48, 72].map(x => bar([x, H + 6, MID + 11], [x, H + 6, MID + R + 0.5], 1, 'gold')),
      // the running board, with a pump and a tank on it
      block(12, 98, 24, 26, MID + 9, MID + 22, (x, y, z) => z > MID + 20.5 ? 'gold' : 'dark'), tube(60, 82, 31, MID + 17, 4.6, x => abs(x - 64) < 1 || abs(x - 78) < 1 ? 'gold' : 'accent'), lathe(48, MID + 18, [[26, 3.6], [32, 3.6], [32.1, 2], [35, 2], [35.1, 3.6], [41, 3.6], [42, 1.5]], 'copper'),
      // the cylinder, its valve chest, and the rods
      tube(16, 36, 14, MID + 17, 7, (x, g, q) => x < 18.5 || x > 33.5 ? q > 0.7 && wrap(g * 8) < 0.35 ? 'gold' : 'dark' : 'accent'), block(17, 35, 20, 24, MID + 11, MID + 21, 'dark'), tube(12, 48, 14, MID + 21, 1.4, 'iron'), block(44, 50, 11, 17, MID + 19, MID + 23, 'gold'),
      bar([47, 14, MID + 22], [70, 9, MID + 22], 1.5, 'iron'), bar([48, 9, MID + 20.4], [92, 9, MID + 20.4], 1.8, 'iron'), ...[48, 70, 92].map(x => tube(x - 2.4, x + 2.4, 9, MID + 21, 2.6, 'gold')),
      // the cab's side: a window, a panel with a line round it, a handrail, a step
      block(96, 124, 26, 64, MID + 19, MID + 21.6, (x, y) => x > 102 && x < 117 && y > 43 && y < 58 ? x < 103.4 || x > 115.6 || y < 44.4 || y > 56.6 ? 'gold' : 'none' : x > 119 && y > 38 ? 'none' : abs(x - 110) < 11 && abs(y - 33) < 5 && !(abs(x - 110) < 9.6 && abs(y - 33) < 3.6) ? 'gold' : 'accent'), bar([125, 26, MID + 21], [125, 58, MID + 21], 1, 'gold'), block(118, 130, 9, 11, MID + 17, MID + 23, 'dark'), bar([124, 10, MID + 20], [124, 24, MID + 18], 1.2, 'dark')]),
    // the cab: its front with two round windows, the fire in the firebox, and an arched roof
    block(95, 97.6, 26, 66, MID - 20, MID + 20, (x, y, z) => hypot(y - 56, abs(z - MID) - 12) < 5 ? hypot(y - 56, abs(z - MID) - 12) < 3.6 ? 'glass' : 'gold' : 'accent'), block(97, 103, 26, 50, MID - 13, MID + 13, (x, y, z) => x > 101 && abs(z - MID) < 5 && y > 29 && y < 37 ? 'amberlight' : hypot(y - 44, abs(z - MID) - 6) < 2.6 ? 'pale' : 'dark'), block(96, 128, 24, 26, MID - 20, MID + 20, 'wood'),
    { lo: [90, 60, MID - 25], hi: [132, 74, MID + 25], at: (x, y, z) => { const a = 72 - (z - MID) ** 2 / 62; return y < a && y > a - 3 ? abs(z - MID) > 22.5 ? 'gold' : 'dark' : null; } },
    // the bunker behind it, full of coal
    ...Array.from({ length: 26 }, (_, i) => lump(130 + 12 * chance(i, 1), 45 + 5 * chance(i, 2), MID - 15 + 30 * chance(i, 3), 3.4, i % 5 ? 'dark' : 'gray')), block(127, 145, 22, 45, MID - 19, MID + 19, (x, y, z) => y > 43 ? 'gold' : wrap(x / 6) < 0.12 ? 'dark' : 'accent'),
    // the frame, the beam with its buffers, the coupling and the cowcatcher
    ...wheel(48, 11, 10), ...wheel(70, 11, 10), ...wheel(92, 11, 10), ...wheel(26, 6, 6), ...wheel(118, 6, 6), ...wheel(136, 6, 6), block(10, 146, 13, 22, MID - 12, MID + 12, 'dark'),
    block(8, 12, 15, 23, MID - 20, MID + 20, 'red'), ...mirrored(MID, [tube(3, 8, 19, MID + 14, 2, 'iron'), tube(2, 4, 19, MID + 14, 4.4, 'iron')]), bar([146, 16, MID], [156, 16, MID], 1.6, 'iron'),
    { lo: [0, 3, MID - 20], hi: [12, 15, MID + 20], at: (x, y, z) => { const a = abs(z - MID), f = 1 + a * 0.45 + (y - 3) * 0.35; return y < 5 && x > f && x < f + 2.5 ? 'gold' : x > f && x < f + 2.2 && wrap(z / 4) < 0.5 || y > 13 && x > f ? 'red' : null; } },
  ];
}
function diesel() {
  const hood = (x0, x1, top) => ({ lo: [x0, 24, MID - 15], hi: [x1, top, MID + 15], at: (x, y, z) => { const a = abs(z - MID), e = max(a - 15, y - top, (a + y - top - 11) * 0.7); return e > 0 ? null : a > 13.5 && y > 30 && y < top - 7 && wrap((x - x0) / 26) > 0.2 && wrap((x - x0) / 26) < 0.86 ? louvres(x, y) : abs(y - 27.5) < 1.3 ? 'glow' : 'accent'; } });
  return [
    // the cab: glass all round with thin posts, a deep roof with lamps and a beacon
    block(76, 112, 62, 67, MID - 21, MID + 21, (x, y, z) => y < 64 && (x < 78 || x > 110) && abs(abs(z - MID) - 13) < 4 ? 'whitelight' : 'dark'), block(80, 108, 67, 69, MID - 16, MID + 16, 'gray'), lathe(94, MID, [[69, 4], [71, 4], [71.1, 3], [76, 3], [77, 1.5]], (x, y) => y > 71 ? 'orangelight' : 'dark'), bar([102, 69, MID + 9], [102, 80, MID + 9], 0.9, 'iron'),
    block(78, 110, 26, 62, MID - 19, MID + 19, (x, y, z) => { const ex = min(x - 78, 110 - x), ez = 19 - abs(z - MID), e = min(ex, ez); if (y < 44) return e < 1 && y > 41 ? 'pale' : e < 1.6 && ez < 1.6 && x > 97 && x < 107 ? 'dark' : 'accent'; return e > 1.6 ? null : ex < 2 && ez < 2 || ez < 1.6 && abs(x - 95) < 1.4 || y > 60 ? 'dark' : 'glass'; }),
    block(84, 90, 26, 46, MID - 6, MID + 6, 'dark'), block(98, 106, 40, 48, MID - 12, MID + 12, (x, y, z) => x < 99.6 && y > 42 && wrap(z / 6) < 0.6 ? 'glow' : 'gray'),
    // the long hood in front and the short one behind; the stacks, the fan and the grab rails on them
    ...[34, 46].flatMap(x => [lathe(x, MID, [[50, 4], [62, 4], [64, 3]], (a, y) => y > 60 ? 'dark' : 'iron')]), lathe(60, MID, [[52, 9], [55, 9]], (x, y, z, g, q) => q > 7.4 ? 'dark' : wrap(g * 6) < 0.3 ? 'iron' : 'dark'), hood(10, 78, 53), hood(110, 142, 47),
    block(7, 10.5, 24, 49, MID - 13, MID + 13, (x, y, z) => { const a = abs(z - MID); return a > 5 && a < 11 && y > 38 && y < 44 ? 'whitelight' : y < 36 ? hazard(0, y, z) : wrap(y / 3) < 0.4 ? 'dark' : 'ash'; }), block(142, 144.5, 24, 44, MID - 13, MID + 13, (x, y, z) => { const a = abs(z - MID); return a > 7 && a < 11 && y > 36 && y < 41 ? 'redlight' : y < 34 ? hazard(0, y, z) : 'ash'; }),
    // the deck: striped at its edge, with railings and steps; the tank between the wheels
    ...mirrored(MID, [...railing([8, MID + 21], [76, MID + 21], 24, 15, 5), ...railing([112, MID + 21], [144, MID + 21], 24, 15, 3), block(62, 86, 6, 18, MID + 8, MID + 19, (x, y) => abs(x - 66) < 1 || abs(x - 82) < 1 ? 'dark' : y > 15 ? 'pale' : 'ash'), ...[6, 14].flatMap(y => [block(2, 9, y, y + 1.6, MID + 13, MID + 21, 'iron'), block(143, 150, y, y + 1.6, MID + 13, MID + 21, 'iron')]),
      // the trucks: frames with springs and axle boxes over the wheels
      ...[28, 118].flatMap(x => [block(x - 19, x + 19, 13, 17, MID + 18, MID + 21, 'dark'), ...[-11, 11].map(d => block(x + d - 3.4, x + d + 3.4, 8, 15, MID + 18, MID + 22, (a, y) => abs(a - x - d) < 1.6 && abs(y - 11) < 1.6 ? 'gold' : 'gray')), ...[-3, 0, 3].map(d => lathe(x + d, MID + 20, [[7, 1.4], [13, 1.4]], (a, y) => wrap(y / 2) < 0.5 ? 'iron' : 'dark'))])]),
    ...[17, 39, 107, 129].flatMap(x => wheel(x, 7, 5)), block(2, 150, 19, 24, MID - 22, MID + 22, (x, y, z) => abs(z - MID) > 20 || x < 4 || x > 148 ? hazard(x, y, z) : 'gray'), block(10, 142, 12, 19, MID - 10, MID + 10, 'dark'), block(-2, 3, 14, 19, MID - 4, MID + 4, 'iron'), bar([150, 16, MID], [156, 16, MID], 1.6, 'iron'),
  ];
}
// an ore wagon, 80 long with its coupling after it: a riveted tub that narrows to the frame, ribs, a braked end, rock heaped over its rim
function wagon({ k, old }) {
  const ore = ORES[k % ORES.length], tub = k % 2 ? old ? 'wood' : 'ash' : 'accent', rib = old ? 'dark' : 'gray';
  const A = [18, 62, MID - 8, MID + 8], B = [4, 76, MID - 22, MID + 22];
  return [
    ...heap(8, 72, MID - 18, MID + 18, 43, 13, ore, k + 3, 70),
    block(2, 78, 42, 45.5, MID - 24, MID + 24, (x, y, z) => min(x - 2, 78 - x, 24 - abs(z - MID)) < 3 ? old ? 'gold' : 'dark' : null),
    // (the ribs stand out of its sides; a line of rivets beside each)
    { lo: [2, 15, MID - 24], hi: [78, 43, MID + 24], at: (x, y, z) => { const t = (y - 15) / 28, w = 8 + 14 * t, l = 22 + 14 * t, a = abs(z - MID), b = abs(x - 40), long = a > w - 1.2, end = b > l - 1.2, r = [0, 14, 28].some(q => abs(b - q * (0.75 + 0.25 * t)) < 1.7), r2 = abs(a - 9 * (0.6 + 0.4 * t)) < 1.7;
      if (a > w + 1.7 || b > l + 1.7) return null; if (a > w || b > l) return long && b <= l && r || end && a <= w && r2 || long && end ? rib : null;
      if (a < w - 2 && b < l - 2 && y > 18) return 'gray'; if (long && abs(y - 31) < 5 && b < 9 && b > 2.4) return 'pale'; if (long && [0, 14, 28].some(q => abs(abs(b - q * (0.75 + 0.25 * t)) - 3.2) < 0.7) && wrap(y / 4) < 0.4) return old ? 'gold' : 'iron'; return tub; } },
    // the hatch under it with its lever, the brake wheel on a post at its end, a ladder
    block(28, 52, 9, 15, MID - 7, MID + 7, (x) => wrap(x / 8) < 0.2 ? 'gold' : 'dark'), bar([70, 18, MID + 9], [76, 58, MID + 9], 1.2, 'iron'), ...valve([76, 58, MID + 9], [0, 1, 0], 5, 1.2), ...[18, 26, 34].map(y => bar([79 - (43 - y) * 0.4, y, MID - 12], [79 - (43 - y) * 0.4, y, MID - 3], 1, 'gold')),
    ...mirrored(MID, [block(6, 74, 13, 17, MID + 10, MID + 14, rib), ...[20, 60].map(x => block(x - 4, x + 4, 8, 15, MID + 18, MID + 21, (a, y) => abs(a - x) < 1.6 && abs(y - 11) < 1.6 ? 'gold' : 'dark'))]), ...wheel(20, 8, 6), ...wheel(60, 8, 6),
    block(2, 78, 12, 16, MID - 5, MID + 5, 'dark'), ...mirrored(MID, [tube(0, 3, 15, MID + 9, 3, 'iron'), tube(77, 80, 15, MID + 9, 3, 'iron')]), ...[82, 88, 94].map((x, i) => torus([x, 15, MID], i % 2 ? [0, 0, 1] : [0, 1, 0], 3, 1, 'iron')),
  ];
}
// ---------------------------------------------------------------- the loading tower: 5 blocks along the track by 7 deep, over a wagon
function tower({ k, old }) {
  const ore = ORES[k % ORES.length], c = 40, leg = old ? 'dark' : 'gray', skin = (x, y, z, e, end) => { const u = end ? z : x; return wrap(u / 4) < 0.3 ? 'ash' : 'body'; };
  return [
    // the bin house: a pitched roof with a lantern along it, sheets with a stripe, windows that are lit
    { lo: [-4, 136, -4], hi: [84, 160, 84], at: (x, y, z) => { const a = 158 - abs(z - c) * 0.5; return z > 84 || y > a || y < a - 3.4 ? null : abs(z - c) > 41.5 || x < -2.5 || x > 82.5 ? 'gold' : wrap(x / 8) < 0.16 ? 'dark' : 'ink'; } }, block(16, 64, 152, 164, c - 9, c + 9, (x, y, z) => y > 162 ? 'dark' : abs(z - c) > 7.4 && wrap((x - 16) / 12) > 0.2 ? 'amberlight' : 'ink'),
    { lo: [0, 136, 0], hi: [80, 157, 80], at: (x, y, z) => y < 155 - abs(z - c) * 0.5 && min(x, 80 - x) < 3 ? 'body' : null },
    block(0, 80, 88, 138, 0, 80, (x, y, z) => { const e = min(x, 80 - x, z, 80 - z), end = min(x, 80 - x) < min(z, 80 - z), u = end ? z : x; if (e > 3) return y > 128 && e < 5 ? 'gray' : null; if (min(abs(u), abs(80 - u)) < 4 || y < 91) return leg; if (y > 114 && y < 128 && abs(abs(u - c) - 17) < 8) { const a = abs(abs(u - c) - 17), b = abs(y - 121); return a > 6.4 || b > 5.4 || a < 0.8 || b < 0.8 ? 'dark' : 'amberlight'; } return y > 96 && y < 103 ? hazard(u, y, 0) : skin(x, y, z, e, end); }),
    // the catwalk round it and its railing, lamps under it
    block(-7, 87, 84, 88, 0, 87, (x, y, z) => min(x + 7, 87 - x, z, 87 - z) < 1.6 ? 'gold' : y > 86 || (floor(x / 4) + floor(z / 4)) % 2 ? 'gray' : null), ...railing([-6, 1], [-6, 86], 88, 14, 7), ...railing([86, 1], [86, 86], 88, 14, 7), ...[[8, 8], [72, 8], [8, 72], [72, 72]].flatMap(([x, z]) => [lathe(x, z, [[78, 5], [84, 2.5]], (a, y) => y < 79.5 ? 'whitelight' : 'dark')]),
    // the hopper, its gate with a cylinder to work it, and rock falling into the wagon
    ...Array.from({ length: 22 }, (_, i) => lump(c - 5 + 10 * chance(i, 1), 52 + 16 * chance(i, 2), c - 5 + 10 * chance(i, 3), 2.6, i % 2 ? ore[i % ore.length] : 'gray')), block(c - 9, c + 9, 66, 70, c - 9, c + 9, 'gold'), taper(68, 86, [c - 8, c + 8, c - 8, c + 8], [c - 30, c + 30, c - 30, c + 30], (x, y, z, e, end) => abs((end ? z : x) - c) < 1.4 || e < 1.4 && y > 83 ? 'dark' : 'accent'), tube(c + 8, c + 26, 69, c, 2.4, x => x < c + 15 ? 'iron' : 'yellow'),
    // the legs, braced on both ends, open along the track
    ...[4, 76].flatMap(x => [...[4, 76].map(z => block(x - 4, x + 4, 0, 86, z - 4, z + 4, (a, y, b) => y < 12 ? hazard(a, y, b) : abs(a - x) < 1.6 || abs(b - z) < 1.6 ? leg : max(abs(a - x), abs(b - z)) > 2.6 ? wrap(y / 6) < 0.25 && y > 14 ? 'gold' : leg : 'dark')), bar([x, 62, 8], [x, 84, 34], 2, leg), bar([x, 62, 72], [x, 84, 46], 2, leg)]), ...mirrored(c, [bar([8, 62, 76], [32, 84, 76], 2, leg), bar([72, 62, 76], [48, 84, 76], 2, leg)]),
    // the bucket elevator: its casing with windows on the buckets, the head with its motor and pulley, and the spout into the bin
    block(26, 54, 8, 150, 84, 104, (x, y, z) => { const e = min(x - 26, 54 - x); if (z > 101 && e > 7 && y > 16 && wrap((y - 16) / 32) < 0.72) { const q = wrap((y - 16) / 32) * 32; return z > 102.6 ? null : wrap((y - 16) / 8) < 0.45 ? ore[0] : q < 1 ? 'dark' : 'amberlight'; } return e < 2 || wrap(y / 32) < 0.06 ? 'dark' : 'accent'; }), lathe(40, 94, [[150, 15], [156, 15], [162, 9]], (x, y) => y < 153 ? 'gold' : 'dark', 4), cog([57, 142, 94], [1, 0, 0], 9, 18, 2, k2 => k2 === 'hub' ? 'gold' : 'iron', { spokes: 5 }), tube(54, 72, 128, 94, 5, x => wrap(x / 3) < 0.4 ? 'dark' : 'yellow'), slab([40, 134, 82], [0, -0.5, -1], [0, 1, -0.5], [8, 7, 8], 'accent'),
    // the boot it feeds from: a pile of rock in a bay of planks
    ...heap(8, 72, 86, 109, 4, 26, ore, k + 9, 60, 5), block(2, 6, 0, 22, 84, 111, (x, y) => wrap(y / 6) < 0.16 ? 'dark' : 'wood'), block(74, 78, 0, 22, 84, 111, (x, y) => wrap(y / 6) < 0.16 ? 'dark' : 'wood'),
  ];
}
// ---------------------------------------------------------------- a pair of sluice gates: 5 blocks along the canal by its 7 across. The upper water stands at 32 on x < 32
// one leaf is down and holds it, the other is up and lets it through
function sluice({ old }) {
  const c = 56, stone = (x, y, z) => { const r = floor((y + 16) / 16), u = (abs(z - c) > 38 || abs(z - c) < 7 ? x : z) + (r & 1) * 12; return wrap((y + 16) / 16) < 0.12 || wrap(u / 24) < 0.08 ? 'ink' : 'body'; }, steel = old ? 'wood' : 'accent', rib = old ? 'dark' : 'gray', out = [];
  // a leaf: boards or plates with ribs across, posts and rivets, and a seal along its foot
  const leaf = (z0, z1, y0) => block(34, 40, y0, y0 + 40, z0, z1, (x, y, z) => { const h = y - y0, u = z - z0, w = z1 - z0; if (h < 2) return 'dark'; if (x > 38) return wrap((h - 1) / 13) < 0.24 || u < 4 || w - u < 4 || abs(u - w / 2) < 2 ? wrap((h - 1) / 13) < 0.24 && (u < 4 || w - u < 4 || abs(u - w / 2) < 2) ? 'gold' : rib : null; return h > 34 && !old ? hazard(0, y, z) : wrap(h / 13) < 0.15 ? 'dark' : steel; });
  // the works over each: a threaded stem, a gearbox, a great hand wheel and the small gears that turn it
  const works = (m, y0) => [limb([[37, y0 + 38, m, 1.8], [37, 128, m, 1.8]], (x, y) => wrap(y / 8) < 0.5 ? 'iron' : 'gray'), lathe(37, m, [[128, 3], [131, 3]], 'gold'), block(30, 44, 98, 110, m - 7, m + 7, (x, y, z) => y > 108 || y < 100 ? 'dark' : hypot(y - 104, z - m) < 3 && x > 42 ? 'gold' : 'accent'), lathe(37, m, [[110, 6], [113, 6], [114, 4]], 'gold'),
    cog([50, 106, m], [1, 0, 0], 12, 24, 1.8, k => k === 'hub' ? 'gold' : k === 'spoke' ? 'dark' : 'red', { spokes: 6, rim: 0.16 }), tube(44, 52, 106, m, 2, 'iron'), ball(53, 116, m, 2.4, 2, 2, 'gold')];
  const fall = (z0, z1) => ({ lo: [32, -16, z0], hi: [66, 34, z1], at: (x, y, z) => { const t = (34 - y) / 50, f = 33 + 20 * t ** 0.55 + 1.6 * sin(z * 0.9) * t, th = 5 - 1.5 * t; return x > f || x < f - th ? null : wrap(z / 7 + 0.15 * sin(y / 7)) < 0.22 ? 'pale' : wrap(z / 7 + 0.5 + 0.15 * sin(y / 9)) < 0.2 ? 'still' : 'water'; } });
  out.push(leaf(12, 49, 0), leaf(63, 100, 34), ...works(30.5, 0), ...works(81.5, 34), fall(64, 99),
    // foam where it lands
    ...Array.from({ length: 26 }, (_, i) => ball(50 + 24 * chance(i, 1), -16 + 4 * chance(i, 2), 62 + 39 * chance(i, 3), 3.6, 3.2 + 2 * chance(i, 4), 3.6, i % 3 ? 'pale' : 'water')),
    // a trickle through the seal of the closed one, and the marks of the level beside it
    ...[20, 41].map(z => bend([[41, 2, z, 1.2], [44, -4, z, 1.2], [45, -16, z, 1.4]], 'water', 2)).flat());
  for (const [z0, z1] of [[0, 12], [49, 63], [100, 112]]) {
    // the piers: dressed stone, a groove lined with steel for the leaf, a round nose downstream, a cap and a lamp
    const m = (z0 + z1) / 2, w = (z1 - z0) / 2;
    out.push({ lo: [0, -16, z0], hi: [60, 90, z1], at: (x, y, z) => { const nose = 48 + Math.sqrt(max(0, w * w - (z - m) ** 2)) * (w > 6.5 ? 1 : 1.2) - max(0, y - 50) * 0.35; if (x > nose || x < 0) return null; if (abs(x - 37) < 5 && min(z - z0, z1 - z) < 2 && (m === 56 || (z < 56 ? z1 - z < 2 : z - z0 < 2))) return rib; return y > 84 ? 'ink' : z > 56 && z1 < 70 && x > 46 && y > -16 && y < 40 && wrap(y / 8) < 0.2 ? 'pale' : stone(x, y, z); } });
    out.push(lathe(12, m, [[100, 4.5], [102, 4.5], [102.1, 3.4], [110, 3.4], [110.1, 5], [112, 4], [115, 1]], (x, y) => y > 102 && y < 110 ? 'whitelight' : 'dark', 4));
  }
  // the bridge that carries the works: two girders, a grated deck, railings; a ladder down the end pier
  out.push(block(2, 56, 90, 98, 0, 112, (x, y, z) => y > 95 ? min(x - 2, 56 - x) < 1.6 ? 'gold' : floor(z / 8) % 2 ? 'gray' : 'dark' : abs(x - 6) < 3 || abs(x - 52) < 3 ? wrap((z + (y < 92 ? 0 : 0)) / 8) < 0.2 ? 'gold' : rib : null), ...railing([4, 1], [4, 111], 98, 15, 9), ...railing([54, 1], [54, 111], 98, 15, 9).filter((q, i) => i > 1 || i < 2),
    ...[0, 1].map(i => bar([60 + 1, -6, 102 + 7 * i], [57, 98, 102 + 7 * i], 1, 'gold')), ...Array.from({ length: 16 }, (_, i) => bar([60.6 - i * 0.24, -2 + i * 6.2, 102], [60.6 - i * 0.24, -2 + i * 6.2, 109], 0.9, 'gold')));
  return out;
}
// ---------------------------------------------------------------- the pump house: 5 by 5 blocks over the water of a corner, on a round pier
function pump({ old }) {
  const c = 40, T = (g, r, y, w) => [c + cos(g) * r, y, c + sin(g) * r, ...(w ? [w] : [])], pipe = old ? 'copper' : 'iron';
  return [
    ball(c, 113, c, 2.6, 2.6, 2.6, 'whitelight'), lathe(c, c, [[90, 9], [92, 9], [92.1, 7], [102, 7], [102.1, 9], [104, 8], [111, 3]], (x, y, z, g) => y > 92 && y < 102 ? wrap(g * 8) < 0.2 ? 'dark' : 'amberlight' : old ? 'copper' : 'ink', 8),
    // the dome with its ribs, the frieze, and eight arched windows between piers
    lathe(c, c, [[66, 28], [69, 28], [69.1, 25], [76, 23], [83, 18], [88, 11], [91, 8]], (x, y, z, g) => y < 69 ? 'gold' : wrap(g * 8 + 0.5) < 0.12 ? 'gold' : wrap(y / 8) < 0.2 ? 'dark' : old ? 'copper' : 'accent'),
    lathe(c, c, [[8, 23], [66, 23]], (x, y, z, g, q) => { const u = abs(wrap(g * 8) - 0.5) / 8 * 2 * PI * 23; if (y > 60) return wrap(g * 12) < 0.5 ? 'accent' : 'ink'; if (y < 14) return 'ink'; const h = y - 44, in1 = u < 5.4 && y > 22 && (h < 0 || hypot(u, h) < 5.4), in2 = u < 7 && y > 20 && (h < 0 || hypot(u, h) < 7); return in1 ? q > 21 ? null : abs(u) < 0.8 || wrap(y / 14) < 0.1 ? 'dark' : 'amberlight' : in2 ? 'gold' : wrap(g * 8) < 0.06 || wrap(g * 8) > 0.94 ? 'ink' : wrap((y - 14) / 16) < 0.12 ? 'ink' : 'body'; }),
    // the walk round it with its railing, and a foot that spreads
    ...circle(12, g => [bar(T(g, 33, 8), T(g, 33, 20), 0.9, 'gold')]), torus([c, 20, c], [0, 1, 0], 33, 1, 'gold'), torus([c, 14, c], [0, 1, 0], 33, 0.8, 'gold'), lathe(c, c, [[0, 27], [4, 35], [8, 35]], (x, y) => y > 6 ? 'gray' : 'ink'),
    // four great suction pipes out of its walls and down into the water, with flanges, bolts and a hand wheel on each
    ...circle(4, g => { const a = g + PI / 4, p = T(a, 44, 34); return [...bend([T(a, 20, 40, 5), T(a, 32, 41, 5), T(a, 42, 37, 5), T(a, 45, 26, 5), T(a, 45, 8, 5), T(a, 45, 0, 5)], (x, y, z, t) => wrap(t * 9) < 0.08 ? 'dark' : pipe, 4), hoop(T(a, 45, 14), [0, 1, 0], 5, 2.4, 1.6, h => wrap(h * 8) < 0.4 ? 'gold' : 'dark'), hoop(T(a, 27, 40.6), [cos(a), 0, sin(a)], 5, 2.4, 1.4, h => wrap(h * 8) < 0.4 ? 'gold' : 'dark'), limb([[...T(a, 38, 42), 2], [...T(a, 38, 54), 2]], 'iron'), ...valve(T(a, 38, 53), [0, 1, 0], 6.4)]; }),
  ];
}

// how many blocks each takes, along, up and in, where its corner is from its own zero, and how finely it is cut
// ---------------------------------------------------------------- a signal at a way in: crossed boards and two lamps on a mast, and a striped barrier that stands up beside it
function signal() {
  const c = 8;
  return [ball(c, 71, c, 2.4, 3, 2.4, 'gold'), ...[-1, 1].map(s => slab([c, 60, c + 3], [1, s * 0.8, 0], [0, 0, 1], [11, 1, 2.4], (i) => abs(i) > 8.5 ? 'red' : 'pale')),
    bar([c - 7, 42, c], [c + 7, 42, c], 1.4, 'dark'), ...[-6, 6].flatMap(d => [{ ...hoop([c + d, 42, c + 2.5], [0, 0, 1], 4, 1, 2.6, 'dark') }, ball(c + d, 42, c + 2, 3.2, 3.2, 2, 'redlight'), ball(c + d, 42, c - 2, 3.2, 3.2, 2, 'redlight')]),
    lathe(c, c, [[0, 7], [3, 7], [3.1, 5], [6, 3], [7, 1.8], [70, 1.6]], (x, y) => y < 7 ? 'dark' : wrap(y / 16) < 0.5 ? 'pale' : 'dark'), block(18, 28, 0, 14, 3, 13, (x, y, z) => y > 12 ? 'gold' : y > 5 && y < 9 ? 'yellow' : 'dark'),
    slab([24, 50, c], [0.12, 1, 0], [0, 0, 1], [37, 1.6, 1.4], i => wrap(i / 14) < 0.5 ? 'red' : 'pale'), ball(28.4, 86, c, 1.8, 1.8, 1.8, 'redlight')];
}

// ---------------------------------------------------------------- goods on a platform: 2 blocks along by 1 deep. k: crates, barrels or a stack of sheets and a coil
function goods({ old, k }) {
  const pallet = x0 => [0, 5, 10].map(z => block(x0, x0 + 14, 2, 3.4, z + 0.5, z + 4.5, 'wood')).concat([1, 7, 13].map(x => block(x0 + x - 1, x0 + x + 1, 0, 2, 0.5, 14.5, 'wood')));
  const crate = (x, y, z, n) => block(x, x + n, y, y + n, z, z + n, (a, b, c) => { const e = [min(a - x, x + n - a), min(b - y, y + n - b), min(c - z, z + n - c)].sort((p, q) => p - q); return e[1] < 1.6 ? old ? 'dark' : 'iron' : abs((a - x) - (b - y)) < 1 && e[0] === min(c - z, z + n - c) ? 'dark' : 'wood'; });
  const barrel = (x, z, ink) => lathe(x, z, [[3, 3], [6, 3.6], [12, 3.6], [15, 3]], (a, y) => abs(y - 5) < 0.6 || abs(y - 13) < 0.6 ? 'dark' : y > 14 ? 'iron' : ink);
  return [...pallet(1), ...pallet(17), ...(k === 1 ? [barrel(4.5, 4, 'accent'), barrel(11.5, 4, 'accent'), barrel(4.5, 11, 'accent'), barrel(11.5, 11, 'red'), crate(19, 3.4, 3, 10)]
    : k === 2 ? [...Array.from({ length: 5 }, (_, i) => block(1.5 + i % 2, 14.5 - i % 2, 3.4 + i * 1.6, 4.8 + i * 1.6, 1, 14, i % 2 ? 'iron' : 'gray')), tube(18, 30, 9.5, 7.5, 6, (x, g, q) => q < 0.35 ? 'none' : wrap(q * 5) < 0.3 ? 'dark' : 'copper')]
    : [crate(2, 3.4, 2, 11), crate(4, 14.4, 4, 7), crate(18, 3.4, 2, 7), crate(24, 3.4, 8, 6), barrel(28, 4, 'accent')])];
}

const MODELS = { goods: [goods, 2, 2, 1, 0, 0, 0, 1], signal: [signal, 2, 6, 1, 0, 0, 0, 1], pylon: [pylon, 5, 16, 5, 0, 0, 0, 2], steamer: [steamer, 10, 5, 5, 0, 0, 0, 1], diesel: [diesel, 10, 5, 5, 0, 0, 0, 1], wagon: [wagon, 6, 4, 5, 0, 0, 0, 1], tower: [tower, 7, 11, 7, 1, 0, 0, 2], sluice: [sluice, 5, 10, 7, 0, 1, 0, 2], pump: [pump, 5, 8, 5, 0, 0, 0, 2] };
// a model as blocks (art-grid.js). old: a theme of brass and boards, not of steel; k: which ore
export const artOf = (name, { old = false, k = 0 } = {}) => { const [make, ...size] = MODELS[name]; return artGrid(`${name}|${old}|${k}`, () => make({ old, k }), size); };
