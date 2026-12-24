// Centrepieces for the themes that had fewest of their own: steam, tombs and temples, and the sea. Modelled from rounded parts
// (figures-parts.js). Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { plinth, chance } from './figures.js';
import { ball, limb, block, sheet, both, figure } from './figures-parts.js';
import { king } from './figures-statues.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI } = Math;
const round = (x, y, z) => plinth(x, y, z), small = (x, y, z) => plinth(x, y, z, 19.5);
const at = (fn, r = 24, y0 = 9, y1 = 64) => block(-r, r, y0, y1, -r, r, fn);
// an upright pipe or drum
const drum = (cx, cz, r, y0, y1, ink) => block(cx - r, cx + r, y0, y1, cz - r, cz + r, (x, y, z) => hypot(x - cx, z - cz) < r ? typeof ink === 'function' ? ink(x, y, z) : ink : null);
// a low bank of sand
const sand = (h, r) => at((x, y, z) => { const a = atan2(z, x), q = hypot(x, z) / (r * (0.92 + 0.08 * sin(3 * a + 1))), t = (y - 9) / h; return q < 1 - t * t * 0.6 ? 'sand' : null; }, r, 9, 9 + h);

// ---------------------------------------------------------------- the beam engine's flywheel, upright: its middle, and the pin its rod turns
const WHEEL = [11, 23], PIN = [14.4, 27.4];
// ---------------------------------------------------------------- half of a scallop's shell: u across, v out from the hinge, w up from its rim; hollow side up
const half = (u, v, w) => {
  const g = atan2(u, v), r = hypot(u, v); if (abs(g) > 1.12) return null;
  const R = 29.5 - 5 * (g / 1.12) ** 2 + 1.1 * cos(16 * g), t = r / R; if (t > 1) return null;
  const d = 8 * sin(PI * t) ** 0.7 + 0.7 * cos(16 * g) * t, s = w + d;
  return abs(s) < 1.25 ? s > 0.2 && t < 0.93 ? 'pale' : t > 0.93 ? 'gold' : cos(16 * g) > 0.1 ? 'accent' : 'bar' : null;
};
const LID = 1.2, HINGE = [20, -13];
// ---------------------------------------------------------------- an anchor's rope: from its ring, three times round the shank and into a coil on the sand
const ROPE = [[3, 55, 1.4], ...Array.from({ length: 31 }, (_, i) => { const a = 0.5 + i * 2 * PI / 10; return [cos(a) * 3.6, 46 - i * 0.8, sin(a) * 3.6]; }), [1, 17, 6], ...Array.from({ length: 21 }, (_, i) => { const a = -0.6 + i * 2 * PI / 12, q = 4.4 - i * 0.09; return [cos(a) * q + 1, 13.6 - i * 0.03, sin(a) * q + 12]; })].map(p => [...p, 1.1]);

export const THEMED = {
  // a beam engine: a fire under the boiler on the left, the beam rocking on its column, and the flywheel it turns on the right
  engine: figure(round, [
    limb([[-15, 45.6, 0, 1.6], [-15.1, 45.6, 0, 1.6]], 'gold'), limb([[16, 53, 0, 1.6], [16.1, 53, 0, 1.6]], 'gold'), ball(0, 49.5, 0, 2.6, 2.6, 3.4, 'gold'),
    sheet([[-18, 43.6], [-18, 46.4], [0, 53.4], [18, 55], [18, 52.4], [0, 45.6]], () => 0, 1.6, (x, y) => { const m = 49.5 + x * 0.237; return abs(y - m) < 1.1 && abs(x) > 4 && abs(x) < 14 ? 'gold' : 'ink'; }),
    limb([[-15, 36, 0, 0.9], [-15, 45.6, 0, 0.9]], 'iron'), limb([[16, 53, 0, 1], [PIN[0], PIN[1], 3.4, 1.1]], 'iron'),
    limb([[PIN[0], PIN[1], 0, 1.2], [PIN[0], PIN[1], 4.4, 1.2]], 'gold'),
    block(WHEEL[0] - 12, WHEEL[0] + 12, WHEEL[1] - 12, WHEEL[1] + 12, -1.8, 1.8, (x, y, z) => { const X = x - WHEEL[0], Y = y - WHEEL[1], q = hypot(X, Y), g = atan2(Y, X); return q > 11.6 ? null : q > 9 ? q > 10.6 ? 'gold' : 'copper' : abs(z) > 1 ? q < 2.6 ? 'gold' : null : q < 2.6 ? 'gold' : abs(((g - 0.9) * 3 / PI % 1 + 1.5) % 1 - 0.5) * PI / 3 * q < 0.8 ? 'copper' : null; }),
    ...[-4.4, 4.4].map(z => limb([[WHEEL[0], 9, z, 2], [WHEEL[0], WHEEL[1], z, 1.4]], 'ink')), limb([[WHEEL[0], WHEEL[1], -5, 1.1], [WHEEL[0], WHEEL[1], 5, 1.1]], 'gold'),
    ...[-4, 4].flatMap(z => [-5, 5].map(x => limb([[x, 9, z * 1.4, 1.5], [0, 49, z * 0.7, 1.2]], 'ink'))),
    block(-5, 5, 25, 26.6, -5, 5, (x, y, z) => abs(x) < 3.6 && abs(z) < 5 ? 'gold' : null),
    // the boiler, with a dial, on its brick firebox
    at((x, y, z) => { const q = hypot(x + 15, y - 28); return z > 6 && z < 7.6 && q < 3 ? q > 2.1 ? 'gold' : abs(x + 15 - (y - 28)) < 0.7 && y > 27.6 ? 'red' : 'pale' : null; }, 24, 24, 32),
    ball(-15, 34, 0, 5.4, 3.4, 5.4, 'gold'), drum(-15, 0, 6.6, 19, 34, (x, y) => y < 21 || y > 32.6 || y > 23 && y < 24 ? 'gold' : 'copper'),
    block(-22, -8, 9, 19, -7, 7, (x, y, z) => z > 4.8 && abs(x + 15) < 5 && y > 10.6 && y < 16.6 ? z > 6.2 ? floor(x + 41) % 3 === 0 ? 'ink' : null : y < 13 ? 'orangelight' : 'redlight' : y > 17.6 ? 'ink' : (floor(y) % 3 === 0 || floor(x + 40 + (floor(y / 3) % 2) * 2.5) % 5 === 0) ? 'brown' : 'red'),
    limb([[-15, 32, -4, 1.6], [-15, 36, -10, 1.6], [-15, 58, -11, 1.6]], 'copper'), drum(-15, -11, 2.6, 57, 60, 'gold'),
    block(-3, 20, 9, 10, -8, 8, 'ink'),
  ]),
  // a painted coffin standing open to the room, a torch on either side
  sarcophagus: figure(round, [
    ...king(50, 0.5),
    // crossed arms, with the crook and the flail
    limb([[-3.5, 34.4, 5.4, 0.8], [-6, 43, 5.2, 0.8], [-8.6, 45.6, 4.4, 0.8]], (x, y) => floor(y) % 2 ? 'gold' : 'blue'), limb([[3.5, 34.4, 5.4, 0.8], [7, 44, 4.8, 0.8]], (x, y) => floor(y) % 2 ? 'gold' : 'blue'), limb([[7, 44, 4.8, 0.9], [10, 38, 4.4, 1.1]], 'gold'),
    limb([[9, 38, 2.4, 1.9], [-2, 36, 5, 1.6]], 'sand'), limb([[-9, 38, 2.4, 1.9], [2.6, 34.6, 4.6, 1.6]], 'sand'),
    block(-13, 13, 9, 46, -7, 6, (x, y, z) => {
      const a = abs(x), w = y < 13 ? 8.6 : y < 38 ? 7.6 + (y - 13) * 0.18 : y < 43 ? 12.1 : 12.1 - (y - 43) * 1.2, f = 4.6 - 3 * (a / w) ** 2 + (y < 13 ? 1.2 : 0);
      if (a > w || z > f) return null;
      if (a > w - 1.2 || z < -5.6) return z < -1 ? 'blue' : 'gold';
      if (y < 13) return y > 11.6 ? 'gold' : 'blue';
      // (a pair of wings across the middle, a strip of signs below it, and bands to the sides)
      if (y > 27 && y < 33) { const v = y - 27 - a * 0.22; return v < 0 || v > 4.2 ? 'blue' : a < 1.8 ? 'redlight' : floor(a * 0.8 + v * 0.5) % 2 ? 'gold' : 'accent'; }
      if (y > 33) return floor(hypot(x, y - 47)) % 3 ? 'gold' : 'blue';
      if (a < 2.6) return a > 1.8 ? 'blue' : floor(y) % 4 === 0 ? 'sand' : chance(floor(x + 9), floor(y)) > 0.5 ? 'dark' : 'sand';
      return floor((y + a * 0.6) / 2) % 3 === 0 ? 'gold' : floor((y + a * 0.6) / 2) % 3 === 1 ? 'blue' : 'accent';
    }),
    both(limb([[16, 9, 5, 1], [16, 25, 5, 1]], 'gold')), both(at((x, y, z) => { const q = hypot(x - 16, z - 5); return y < 27 ? q < 1 + (y - 24) * 0.7 ? 'gold' : null : q < 2.5 - (y - 27) * 0.42 ? q < 1.2 && y < 31 ? 'amberlight' : 'orangelight' : null; }, 20, 24, 33)),
    block(-13, 13, 9, 10.4, -9, 8, 'gold'),
  ]),
  // a winged scarab that lifts the sun
  scarab: figure(small, [
    ball(0, 53, 0, 6.4, 6.4, 2.6, (x, y) => hypot(x, y - 53) > 5.2 ? 'gold' : 'amberlight'),
    // front legs up to the sun, back legs round what it stands on
    both(limb([[4, 41, 1, 1.2], [8.4, 45, 1, 1.1], [6.6, 50.6, 1, 0.9]], 'gold')), both(limb([[4, 26, 1, 1.2], [8, 22, 1, 1.1], [5, 17.6, 1, 0.9]], 'gold')),
    both(ball(1.9, 43.8, 2.6, 0.9, 0.8, 0.9, 'redlight')), ball(0, 42.6, 0.6, 4, 2.8, 2.8, (x, y) => y > 44.4 ? 'gold' : 'blue'),
    ball(0, 38.4, 0.4, 6.4, 3.4, 3.8, (x, y) => abs(y - 36.4) < 0.7 ? 'gold' : 'blue'),
    ball(0, 30.6, 0.4, 7, 8.4, 4.4, (x, y) => abs(x) < 0.6 || hypot(x / 7, (y - 30.6) / 8.4) > 0.9 ? 'gold' : floor(abs(x)) % 3 === 2 ? 'accent' : 'blue'),
    // three rows of feathers
    both(sheet([[5, 38], [12, 42.6], [22.6, 50], [22, 41], [19, 33], [13.6, 27], [6, 25]], x => -0.6 - x * 0.05, 1.1, (x, y) => { const r = hypot(x - 3, y - 40), n = floor((atan2(y - 40, x - 3) + PI) * (r > 12 ? 9 : 6)) % 2; return abs(r - 8) < 0.7 || abs(r - 13.4) < 0.7 ? 'gold' : r < 8 ? 'red' : r < 13.4 ? n ? 'accent' : 'sky' : n ? 'blue' : 'gold'; })),
    drum(0, 0, 3, 15, 20, 'gold'), at((x, y, z) => { const a = max(abs(x), abs(z)); return a < (y < 11 ? 9 : y < 13 ? 7.6 : 4.6 - (y - 13) * 0.4) ? y > 11 && y < 12 ? 'glow' : 'sand' : null; }, 10, 9, 17),
  ]),
  // a ship's anchor in the sand, its chain round it
  anchor: figure(round, [
    at((x, y, z) => { const q = hypot(x, y - 58); return abs(q - 3.8) < 1.1 && abs(z) < 1.1 ? 'iron' : null; }, 6, 52, 63.6),
    both(ball(13.4, 48.6, 0, 2, 2, 2, 'gold')), limb([[-13, 48.6, 0, 1.5], [13, 48.6, 0, 1.5]], (x) => abs(x) < 3 ? 'gold' : floor(abs(x)) % 4 === 3 ? 'gold' : 'wood'),
    limb([[0, 14, 0, 2.7], [0, 53.4, 0, 1.9]], (x, y) => y > 51.6 || y > 21 && y < 22.4 ? 'gold' : 'gray'),
    // the arms, and a fluke on each
    at((x, y, z) => { const X = abs(x), q = hypot(X, y - 34), g = atan2(y - 34, X); return y < 31 && abs(q - 18.4) < 1.2 + (g + PI / 2 < 0.3 ? 1.4 : 0.7) && abs(z) < 2 ? 'gray' : null; }, 22, 9, 31),
    both(sheet([[13.4, 27.4], [18.6, 38.6], [22.6, 26]], () => 0, 3.2, (x, y, z) => abs(z) < 1.1 || (y - 26) * 0.4 + abs(z) < 4 ? 'ash' : null)),
    limb(ROPE, (x, y, z, t) => floor(t * 90) % 2 ? 'sand' : 'wood'),
    // a starfish, two shells and a tuft of coral
    at((x, y, z) => { const X = x + 11, Z = z - 9, q = hypot(X, Z); return y < 13.4 && q < 2 + 2.4 * max(0, cos(atan2(Z, X) * 5)) ** 2 ? 'orange' : null; }, 18, 10, 14), ball(13, 12, 9, 2, 1.8, 2, 'pale'), ball(-14, 12, -6, 1.8, 1.6, 1.8, 'accent'),
    ...[[12, -9, 0], [14, -8, 2], [11, -12, 1]].flatMap(([x, z, i]) => [limb([[x, 10, z, 1.2], [x + i - 1, 19 + i * 2, z - 1, 0.9]], 'copper'), ball(x + i - 1, 20 + i * 2, z - 1, 1.3, 1.3, 1.3, 'glow')]),
    sand(3.4, 19.5),
  ]),
  // a great scallop, open, with a pearl that shines
  shell: figure(round, [
    ball(0, 23.4, 3, 6, 6, 6, (x, y, z) => hypot(x + 2, y - 26, z - 6) < 2.4 ? 'whitelight' : 'glow'),
    at((x, y, z) => half(x, z - HINGE[1], y - HINGE[0]), 23, 9, 26),
    at((x, y, z) => { const a = z - HINGE[1], b = y - HINGE[0]; return half(x, a * cos(LID) + b * sin(LID), a * sin(LID) - b * cos(LID)); }, 23, 16, 56),
    both(ball(4, 20, -14, 7.4, 2.8, 2.8, 'gold')),
    ...[[-15, 13, 0], [16, 10, 1], [-17, -9, 2]].flatMap(([x, z, i]) => [limb([[x, 10, z, 1.3], [x, 16 + i * 2, z, 0.9]], 'copper'), limb([[x, 13, z, 0.9], [x + 1.6, 16.6 + i, z + 1.6, 0.8]], 'copper')]), ball(5, 12.2, 17, 1.7, 1.4, 1.7, 'pale'),
    sand(4.4, 20),
  ]),
  // a stone head from the jungle, its eyes alight, under moss and vines
  idol: figure(round, [
    ...[[-11.4, 47, 24], [9.6, 46, 31], [13.6, 40, 18]].map(([x, a, b]) => limb([[x, a, 8.4 - abs(x) * 0.12, 0.9], [x + 0.8, (a + b) / 2, 10 - abs(x) * 0.12, 0.8], [x, b, 9.4 - abs(x) * 0.12, 0.7]], (x, y) => floor(y) % 3 ? 'moss' : 'lime')),
    // eyes under a heavy brow, a broad nose, and a mouth with teeth
    both(block(3.4, 8.6, 34.4, 37.4, 6, 9, 'glow')), both(block(2.4, 10, 37.4, 40.2, 5, 10.4, 'body')), both(block(2.4, 9.6, 33, 34.4, 5, 9.6, 'body')),
    at((x, y, z) => { const t = (40 - y) / 13; return abs(x) < 1.6 + t * 2.4 && z > 4 && z < 9 + t * 3.4 ? 'body' : null; }, 13, 27, 40),
    block(-8, 8, 17.6, 25, 5, 10.6, (x, y, z) => y > 23.6 || y < 19 || abs(x) > 6.8 ? 'body' : z < 8.6 ? abs(y - 21.2) < 0.6 || floor(x + 20) % 3 === 0 ? 'dark' : 'pale' : null),
    // ear plugs
    both(at((x, y, z) => { const q = hypot(y - 30, z - 1); return x > 12 && x < 17.4 && q < 4.4 ? q < 1.8 ? x > 16.4 ? 'glow' : 'accent' : q > 3.2 ? 'gold' : 'body' : null; }, 18, 25, 35)),
    // a band with a sign on it, and plumes of stone
    block(-15, 15, 42, 48, -10, 10, (x, y, z) => { const a = abs(x); if (hypot(max(0, a - 9), max(0, abs(z) - 4)) > 5.4) return null; return (y < 43 || y > 47) && hypot(max(0, a - 9), max(0, abs(z) - 4)) > 4 ? 'gold' : y > 47 ? 'body' : z > 7 && hypot(x, y - 45) < 2 ? 'glow' : floor(a + 0.5) % 5 < 2 ? 'accent' : 'ink'; }),
    sheet([[-15, 47], [-19, 55], [-12, 58], [-6, 61.6], [0, 63], [6, 61.6], [12, 58], [19, 55], [15, 47]], () => 0, 1.8, (x, y) => { const r = hypot(x, y - 38), g = (atan2(x, y - 38) / 0.17 + 40.5) % 1; return g < 0.14 || r > 24.6 - abs(g - 0.55) * 5 ? null : r > 20.6 ? 'accent' : floor(atan2(x, y - 38) / 0.17 + 40.5) % 2 ? 'moss' : 'body'; }),
    at((x, y, z) => {
      const a = abs(x), w = y < 18 ? 10.4 + (y - 11) * 0.36 : 13; if (hypot(max(0, a - w + 6), max(0, abs(z) - 2.6)) > 6) return null;
      const m = sin(x * 0.5 + y * 0.24) + sin(z * 0.6 - y * 0.35 + 2) + sin(x * 0.23 - 1); return m > 1.5 ? 'moss' : 'body';
    }, 15, 9, 42),
    both(limb([[8, 10, 12, 2.4], [16, 10, 6, 2]], 'gray')), both(ball(15, 11, 11, 3, 2.6, 2.6, 'moss')), both(ball(13, 10.6, -13, 4, 2.6, 3, 'green')),
  ]),
};
