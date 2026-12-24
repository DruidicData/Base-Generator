// Centrepieces in LittleTiles detail (DETAIL-PLAN.md, sections 20 and 21): the shapes they are made with, and the first six.
// The others are in figures-tech.js, figures-nature.js and emblem.js; pieces.js lists them all.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
// ---------------------------------------------------------------- centrepieces
// Each is a figure in the round: (x, y, z) in sixteenths of a block from the middle of its foot gives what it is made of there, or
// null. Drawn for a foot 3 blocks across and up to 4 blocks high, facing south; a larger room has it larger. On an eight-sided plinth.
// The planets have no front: `turn` (0 to 15) turns them on their plinth and tips them more or less.
import { signAt, SIGN_COUNT } from './hud.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI } = Math;
export const box = (x, y, z, x0, x1, y0, y1, z0, z1) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1;
export const plinth = (x, y, z, r = 23.5) => {
  const o = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071);
  if (y < 4) return o < r ? 'body' : null;
  if (y < 6) return o < r - 2 ? o > r - 4 ? 'line' : o > r - 6 ? 'lamp' : 'body' : null;
  return o < r - 1 ? o > r - 3 ? 'ink' : 'body' : null;
};
// (a tile that shines lights the whole of its block, so what stands beside it in `line` keeps the room's colour and is lit too)
// a flat ring round (0, h, 0), tilted: how far a point is from its plane, and from its middle in the plane
export const tilted = (x, y, z, h, a, b) => { const n = [sin(a) * cos(b), cos(a), sin(a) * sin(b)], d = x * n[0] + (y - h) * n[1] + z * n[2]; return [abs(d), Math.sqrt(max(0, x * x + (y - h) * (y - h) + z * z - d * d)), d]; };
export const turned = (x, z, n) => { const a = n * PI / 8; return n ? [x * cos(a) + z * sin(a), z * cos(a) - x * sin(a)] : [x, z]; };
// how far a point is from a straight line between two points, and how far along that line it is (0 to 1)
export const seg = (x, y, z, a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = max(0, min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]))); return [hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t), t]; };
// a lying ring's cross-section: how far a point is from the middle of the tube of a ring of radius R at height h
export const tube = (x, y, z, h, R) => hypot(hypot(x, z) - R, y - h);
// the same number from 0 to 1 for the same three whole numbers, spread out
export const chance = (a, b, c = 0) => { const n = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return n - floor(n); };
export const FIRST = {
  planet(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    [x, z] = turned(x, z, turn);
    const r = hypot(x, y - 38, z), [d, q, up] = tilted(x, y, z, 38, [0.36, 0.52, 0.2][turn % 3], 0);
    if (r < 13) return r < 11 ? 'accent' : abs(up) < 1.5 ? 'pale' : up > 4.5 && up < 6.5 || up < -4 && up > -6.5 ? 'bar' : up > 11.4 || up < -11 ? 'pale' : 'accent';
    if (d < 0.9 && q > 16.5 && q < 23.4) return q > 19.4 && q < 20.4 ? null : q > 22 ? 'glow' : 'pale';
    return y < 26 && hypot(x, z) < (y < 12 ? 5 : y < 14 ? 3.5 : 2) ? 'ink' : null;
  },
  orrery(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    [x, z] = turned(x, z, turn);
    const r = hypot(x, y - 39, z);
    if (r < 7) return r < 5 ? 'lamp' : 'glow';
    for (const [q, a, b, s, w, c] of [[11.5, 0.25, 0.6, 2.4, 2.2, 'pale'], [16.5, 0.5, 2.4, 3.3, 4.4, 'accent'], [21, 0.18, 4.4, 2.8, 0.6, 'bar']]) {
      const [d, p] = tilted(x, y, z, 39, a, b);
      // (the planet, on its ring at angle w)
      const n = [sin(a) * cos(b), cos(a), sin(a) * sin(b)], u = [cos(w), -(n[0] * cos(w) + n[2] * sin(w)) / n[1], sin(w)], l = hypot(...u) / q;
      if (hypot(x - u[0] / l, y - 39 - u[1] / l, z - u[2] / l) < s) return c;
      if (d < 0.8 && abs(p - q) < 0.8) return 'ink';
    }
    return y < 34 && hypot(x, z) < (y < 11 ? 6 : y < 13 ? 4 : y > 21 && y < 24 ? 3 : 1.8) ? 'ink' : null;
  },
  obelisk(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    const a = max(abs(x), abs(z)), w = y < 12 ? 11 : y < 55 ? 8.5 - (y - 12) / 17 : (63 - y) * 0.75;
    if (a >= w) return null;
    if (y < 12) return 'ink';
    if (y >= 55) return 'gold';
    // (a column of signs down each side, level with the stone)
    const n = floor((y - 13) / 10), v = 7 - floor(y - 13 - 10 * n), side = abs(x) > abs(z) ? x > 0 ? -z : z : z > 0 ? x : -x;
    return a > w - 1.2 && n < 4 && v >= 0 && abs(side) < 4 && signAt((n * 7 + 3) % SIGN_COUNT, floor(side + 4), v) ? 'dark' : 'body';
  },
  jackal(x, y, z) {
    const a = abs(x);
    if (y < 3) return a < 17 && abs(z) < 23.5 ? 'body' : null;
    if (y < 16) return a < 14 && abs(z) < 21 ? a > 12.8 && y > 6 && y < 13 && abs(z) < 18 && floor(abs(z)) % 6 < 2 || abs(z) > 19.8 && y > 6 && y < 13 && a < 11 && floor(a) % 5 < 2 ? 'gold' : 'body' : null;
    if (y < 19) return a < 14 + (y - 15) / 2 && abs(z) < 21 + (y - 15) / 2 ? y > 17 ? 'gold' : 'ink' : null;
    // the jackal lies on the shrine, looking ahead
    if (z > 11 && z < 18 && a < 2.1 - (z - 11) * 0.09 && y > 38.5 && y < 42 - (z - 11) * 0.2) return 'dark';                    // nose
    if (hypot(a / 4, (y - 41) / 4, (z - 8) / 5) < 1) return a > 2.2 && y > 41 && y < 43 && z > 9 && z < 12 ? 'amberlight' : 'dark';   // head
    if (y > 43 && y < 53 && z > 4 && z < 7.5 && abs(a - 2.6) < 1.7 - (y - 43) * 0.13) return a < 2.6 && z > 6.4 && y < 50 ? 'gold' : 'dark';   // ears
    const n = (y - 25) / 14;
    if (n > 0 && n < 1.05 && hypot(x / 3.8, (z - 3 - 4 * n) / 4.2) < 1) return n > 0.35 && n < 0.62 ? 'gold' : 'dark';          // neck and collar
    if (hypot(x / 5.6, (y - 23.5) / 5, (z + 3) / 12) < 1 || hypot(x / 6.8, (y - 23) / 5.5, (z + 10) / 6.5) < 1) return 'dark';   // body and haunches
    if (a > 1.6 && a < 4.8 && y < 22 && z > 0 && z < 20 || a > 4 && a < 7.4 && y < 21.5 && z > -12 && z < -1) return 'dark';     // legs
    return a < 1.1 && z > -21 && z < -14 && y < 22 - (abs(z + 14) * 0.3) ? 'dark' : null;                                       // tail
  },
  knight(x, y, z) {
    if (y < 9) return plinth(x, y, z, 19.5);
    const a = abs(x);
    if (a < 1.1 && y > 9 && y < 31 && z > 6 && z < 8) return 'pale';                                                            // the sword, point down
    if (a < 5 && y >= 31 && y < 33 && z > 6 && z < 8 || hypot(x, y - 38.5, z - 7) < 1.7) return 'gold';
    if (a < 2.6 && y >= 33 && y < 37 && z > 4.8 && z < 9) return 'ink';                                                         // hands
    if (a > 1.4 && a < 6 && y < 12 && z > -3.5 && z < 6) return 'ink';
    if (a > 1.4 && a < 5.6 && y < 28 && abs(z) < 3) return y > 18 && y < 21 && z > 1.5 ? 'gold' : 'iron';                        // legs, with knee plates
    if (y >= 20 && y < 31 && a < 6.5 && abs(z) < 3.8) return z > 2.6 && a < 3.2 || y >= 25 ? y > 29 ? 'gold' : 'accent' : null;
    if (y >= 31 && y < 46 && a < 6 + (y - 31) * 0.16 && abs(z) < 4.4) return z > 3.2 && a < 3 ? 'accent' : y < 32.5 || y > 44.6 ? 'ink' : 'iron';               // chest and tabard
    if (hypot((a - 9.5) / 4.4, (y - 43) / 4, z / 4.6) < 1) return y < 41 ? 'ink' : 'iron';                                                        // shoulders
    const t = (y - 34.5) / 8;                                                                                                   // arms, bent to the sword
    if (t > 0 && t < 1 && a > 8 && a < 12 && abs(z - 1) < 2.2 || a > 2 && a < 11.6 && y > 33.4 && y < 36.8 && abs(z - 7.4 + a * 0.55) < 2) return 'iron';
    if (y >= 46 && y < 57 && hypot(x, z) < (y > 55 ? 3.6 : 4.8)) return z > 2 && a < 3.8 && y > 50.6 && y < 52.4 ? 'dark' : z > 3.6 && a < 0.7 ? 'gold' : y < 47.5 ? 'ink' : 'iron';   // helm
    if (a < 0.9 && y >= 55 && y < 61 - abs(z + 1) * 0.5 && z > -7 && z < 4) return 'accent';                                    // crest
    return a < 7.5 && y > 12 && y < 45 && z > -6 + (y - 45) * 0.06 && z < -4 ? 'accent' : null;                                 // cloak
  },
  sentinel(x, y, z) {
    if (y < 9) return plinth(x, y, z, 19.5);
    const a = abs(x), rib = floor(y) % 3 === 0;
    if (hypot(x - 11, z - 6) < 1.2 && y < 58) return y > 46 && y < 50 ? 'glow' : 'iron';                                        // staff
    if (abs(z - 6) < 1 && y > 47 && y < 62 && abs(abs(x - 11) - 3.4 + (y > 56 ? (y - 56) * 0.5 : 0)) < 1.3 || abs(z - 6) < 1 && abs(x - 11) < 3.6 && y > 45.4 && y < 47.2) return abs(x - 11) < 2.8 && y > 48 ? 'glow' : 'ink';
    if (a > 2 && a < 7.4 && y < 11 && z > -4 && z < 6) return 'ink';
    if (abs(a - 4.6) < 1.5 && y < 20 && abs(z + 1.5) < 1.6) return 'iron';                                                      // shins and thighs
    if (hypot((a - 4.6) / 2.4, (y - 20.5) / 2.4, z / 2.8) < 1) return 'ink';
    if (abs(a - 4.2) < 1.7 && y > 20 && y < 30 && abs(z + 0.4) < 1.7) return 'iron';
    if (y > 28 && y < 32 && a < 6.2 - abs(y - 30) && abs(z) < 3) return 'ink';
    if (a < 1.5 && y > 30 && y < 37 && abs(z + 1) < 1.5) return 'iron';                                                         // spine
    if (y > 35 && y < 47) {
      const w = 5 + (y - 35) * 0.3;
      if (hypot(x, y - 41.5) < 2.6 && z > 2 && z < 5) return hypot(x, y - 41.5) < 1.7 ? 'glow' : 'ink';                         // the light in its chest
      if (a < w && abs(z) < 4) return rib && a > 1.4 ? (abs(z) > 3 || a > w - 1.2 ? null : 'dark') : 'ink';
    }
    if (hypot((a - 10.6) / 3.6, (y - 45.5) / 4, z / 4.2) < 1) return y > 47.6 ? 'line' : 'ink';                                 // shoulders
    if (abs(a - 11) < 1.4 && y > 33 && y < 43 && abs(z) < 1.5) return 'iron';
    if (abs(a - 11) < 1.7 && y > 31.5 && y < 35.5 && z > -1.5 && z < 8.2) return 'ink';                                         // forearms
    if (a < 1.4 && y > 46 && y < 50 && abs(z) < 1.5) return 'iron';
    if (y > 49 && y < 58 && a < (y < 52 ? 2.6 : 3.8) && z > -3.4 && z < (y > 56 ? 2.4 : 3.6)) return z > 2.2 && y > 53 && y < 55 && a > 0.9 && a < 3 ? 'glow' : z > 2.6 && y < 51.4 && floor(x + 8) % 2 ? 'dark' : 'ink';   // skull
    return null;
  },
};
