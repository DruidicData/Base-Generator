// What works when you click it (DETAIL-PLAN.md, section 38): doors, desk chairs, beds and ladders in LittleTiles detail, saved as LittleTiles'
// own structures. This file has what each looks like, what suits a theme, and where doors and ladders go; standing.js puts the chairs and
// beds up. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { WALL, DOOR } from './layout.js';
import { dull } from './detail.js';
import { inks } from './standing.js';

const { abs, hypot, max, min, floor, ceil, sin, cos, atan2, PI } = Math;

// ---------------------------------------------------------------- doors: a from the hinge, y up, both in sixteenths of a leaf W by H; f: 0 the
// middle of its thickness, 1 its two faces, 2 what stands out from them
const grip = (a, y, W, ink, lo = 13, hi = 23) => a > W - 5 && a < W - 3 && y > lo && y < hi ? ink : null;
const bolt = (a, y, W, H, at) => min(abs(a - at), abs(a - (W - at))) < 0.8 && min(abs(y - at), abs(y - (H - at))) < 0.8;
// white panels, a tall window and a strip of light down the opening edge
function lab(a, y, f, W, H) {
  const e = min(a, W - a, y, H - y), pane = abs(a - W / 2 + 1) < W * 0.2 && y > 25 && y < H - 8;
  if (f > 1) return grip(a, y, W, 'iron');
  if (pane) return f ? null : 'glass';
  if (a > W - 2.5 && a < W - 1 && y > 1 && y < H - 1) return 'line';
  if (f && (e > 2 && e < 3 || y > 20 && y < 21)) return null;
  return e < 2 || abs(y - 20.5) < 2 ? 'ink' : 'pale';
}
// ribbed steel with a hazard band, bolts and a wheel
function blast(a, y, f, W, H) {
  const q = hypot(a - W / 2, y - 25), g = atan2(y - 25, a - W / 2);
  if (f > 1) return q < 5.6 && (q > 4.2 || q < 1.4 || abs(sin(g * 1.5)) < 0.22) ? 'accent' : null;
  if (!f) return 'gray';
  if (y > 3 && y < 9) return (a + y) % 6 < 3 ? 'yellow' : 'dark';
  if (bolt(a, y, W, H, 1.8)) return 'iron';
  if (min(a, W - a, y, H - y) < 3 || q < 7 || abs(y - 11) < 1.5 || abs(y - H + 10) < 1.5) return 'ash';
  return y > H - 7 && y < H - 5 ? 'line' : a % 4 < 1 ? null : 'gray';
}
// clear glass in a thin frame, with a long handle
function pane(a, y, f, W, H) {
  const e = min(a, W - a, H - y);
  if (f > 1) return grip(a, y, W, 'iron', 9, min(35, H - 8));
  if (e < 2 || y < 4) return 'ink';
  if (y > 29 && y < 30.9) return f ? 'line' : 'glass';
  return f ? null : 'glass';
}
// planks on iron straps, with studs and a ring
function planks(a, y, f, W, H) {
  const strap = [9, H - 9].find(b => abs(y - b) < 1.6), q = hypot(a - W + 5, y - 20);
  if (f > 1) return q > 1.5 && q < 2.9 && y < 20.6 ? 'iron' : strap && abs(y - strap) < 0.8 && a % 5 > 2 && a % 5 < 3.6 && a < W - 4 ? 'iron' : null;
  if (f && strap && a < W - 3) return 'dark';
  if (f && q < 1.8) return 'dark';
  if (f && a % 4 < 0.8) return null;
  return floor(a / 4) % 3 === 1 ? 'brown' : 'wood';
}
// a stone slab with a winged sun, bands of gold and signs between them
const SIGNS = ['.##..#.#', '#..#.#.#', '.##.###.', '#....#..', '####.#.#', '#..#..##'];
function slab(a, y, f, W, H) {
  const q = hypot(a - W / 2, y - H + 12), v = abs(a - W / 2), e = min(a, W - a, y, H - y);
  if (f > 1) return q < 2.6 ? 'gold' : grip(a, y, W, 'gold', 16, 21);
  if (!f) return 'sand';
  if (e < 1.2) return 'gold';
  if (q < 4) return q > 3 ? 'gold' : 'redlight';
  if (v < W / 2 - 2 && y < H - 10.5 + v * 0.35 && y > H - 14 + v * 0.55) return floor(v) % 3 ? 'gold' : 'blue';
  if (abs(y - 6) < 1 || abs(y - H + 20) < 1) return 'gold';
  if (y > 8 && y < H - 22 && a > 3 && a < W - 6) { const r = floor((y - 8) / 1.5), c = floor((a - 3) / 1.5); return SIGNS[(r + floor(c / 5) * 2) % 6][c % 8] === '#' && c % 5 < 4 ? null : 'sand'; }
  return 'sand';
}
// riveted copper, a round window in a gold ring, and a gear that turns the lock
function brass(a, y, f, W, H) {
  const R = min(5.4, W / 2 - 2.4), q = hypot(a - W / 2, y - H + 13), k = hypot(a - W / 2, y - 16), g = atan2(y - 16, a - W / 2), e = min(a, W - a, y, H - y);
  if (f > 1) return q > R - 1.4 && q < R + 0.4 ? 'gold' : k < (sin(g * 8) > 0 ? 5.4 : 4.2) && k > 1.2 && (k > 2.6 || abs(sin(g * 2)) < 0.4) ? 'gold' : null;
  if (q < R - 1) return f ? null : abs(a - W / 2) < 0.6 || abs(y - H + 13) < 0.6 ? 'gold' : 'glass';
  if (e < 1.6) return bolt(a, y, W, H, 1) ? 'dark' : 'gold';
  if (f && y > 27 && y < 28.6) return 'gold';
  return f && e > 2 && e < 3 ? null : 'copper';
}
// black bars with a fire behind the shield in their middle
function grate(a, y, f, W, H) {
  const v = abs(a - W / 2), t = abs(y - H / 2), s = v / 5 + t / 8, e = min(a, W - a, y, H - y);
  if (f > 1) return s < 0.45 ? 'orangelight' : grip(a, y, W, 'iron', H / 2 - 5, H / 2 + 5);
  if (s < 1) return s > 0.72 ? 'dark' : f ? 'orangelight' : 'redlight';
  if (e < 2 || y < 8) return f && y > 3 && y < 5 ? 'red' : 'dark';
  if (y % 12 < 1.6) return 'dark';
  return a % 4 < 1.8 || !f && y > H - 12 && abs(a % 4 - 1) < (y - H + 12) * 0.2 ? f ? null : 'dark' : null;
}
// polished purple with a star of glass, edged in light
function star(a, y, f, W, H) {
  const u = a - W / 2, t = y - H + 17, q = hypot(u, t), g = atan2(t, u), R = 3 + 3.6 * abs(cos(g * 2)) ** 3, e = min(a, W - a, y, H - y);
  if (f > 1) return q > R && q < R + 1.1 && q < 6.4 ? 'gold' : grip(a, y, W, 'gold');
  if (q < R) return f ? null : 'glass';
  if (e < 1.2) return 'line';
  if (f && (e < 2.2 || abs(abs(u) + abs(y - 13) - 6) < 0.8)) return null;
  return abs(u) + abs(y - 13) < 5.2 ? 'lilac' : 'purple';
}
// a ship's hatch: a wide round window over a wheel
function hatch(a, y, f, W, H) {
  const R = min(6, W / 2 - 1.8), q = hypot(a - W / 2, y - H + 13), k = hypot(a - W / 2, y - 17), g = atan2(y - 17, a - W / 2), e = min(a, W - a, y, H - y);
  if (f > 1) return q > R - 1.3 && q < R + 0.4 ? 'gold' : k > 3 && k < 4.2 || k < 5.4 && abs(sin(g * 3)) < 0.2 ? 'copper' : null;
  if (q < R - 0.9) return f ? null : 'glass';
  if (e < 1.8) return bolt(a, y, W, H, 1) ? 'gold' : 'ink';
  return f && abs(y - 28) < 0.8 ? 'line' : f && y < 7 && sin(a * 0.8) * 1.2 + 4.5 > y ? 'pale' : 'accent';
}
// ribbed sheet metal, a yellow band and a kick plate
function ribs(a, y, f, W, H) {
  const look = abs(a - W / 2) < W * 0.28 && y > 29 && y < 37;
  if (f > 1) return grip(a, y, W, 'yellow');
  if (look) return f ? null : 'glass';
  if (y < 7 || min(a, W - a, H - y) < 1.6 || abs(y - 33) < 5.4 && abs(a - W / 2) < W * 0.28 + 1.4) return 'gray';
  if (y > 21 && y < 25) return f ? 'yellow' : 'ash';
  return f && y % 3 < 1 ? null : 'ash';
}
// a garage door in one piece, n blocks wide: ribbed panels, a row of small windows and a handle at the foot. f as above
function garage(a, y, f, W, H) {
  const row = floor((H - y) / 10), t = (H - y) % 10, e = min(a, W - a), pane = (a - W / 2 + 160) % 16, g = abs(a - W / 2);
  if (f > 1) return y > 5 && y < 7 && g < 5 ? 'iron' : e < 2.4 && t > 3 && t < 7 ? 'iron' : null;
  if (row === 1 && t > 2 && t < 8 && pane > 3 && pane < 13 && e > 4) return f ? null : 'glass';
  if (f && t < 1) return null;
  if (y < 3) return (a + y) % 6 < 3 ? 'yellow' : 'dark';
  return e < 1.6 ? 'gray' : row === 3 && t > 3.4 && t < 6.6 && f ? 'accent' : 'ash';
}
// an iron door with an arched panel, rivets round its brass edge, straps across it and a barred fanlight in the arch
function riveted(a, y, f, W, H) {
  const c = W / 2, R = c - 1.6, k = H - 2 - R, q = y > k ? hypot(a - c, y - k) : abs(a - c), foot = y < 3, along = y > k ? atan2(y - k, a - c) * R : y;
  if (f > 1) { const g = hypot(a - W + 6, y - 19); return g > 1.6 && g < 3 && y < 20 ? 'gold' : hypot(a - W + 6, y - 21) < 1.2 ? 'gold' : y > k - 13 && y < k - 11.4 && q < R - 2 ? 'dark' : null; }
  if (q > R || foot) return bolt(a, y, W, H, 1.6) ? 'gold' : 'dark';
  if (q > R - 1.8) return f && ((along % 4) + 4) % 4 < 1.2 ? 'dark' : 'gold';
  if (y > k + 1 && q < R - 2.4) return abs(a - c) % 3 < 0.7 ? 'dark' : f ? null : 'glass';
  if (y > k - 1.2 && y < k + 1) return 'gold';
  for (const b of [9, k - 12]) if (abs(y - b) < 1.8) return f && abs(y - b) < 0.7 && a % 4 > 1.4 && a % 4 < 2.8 ? 'gold' : 'dark';
  return f && abs(a - c) < 0.6 ? null : 'gray';
}
// a glass panel in a steel frame, with a bar to push and a hazard-striped foot
function striped(a, y, f, W, H) {
  const e = min(a, W - a, H - y);
  if (f > 1) return y > 18.4 && y < 20 && a > 3 && a < W - 2 ? 'iron' : null;
  if (y < 9) return y > 8 || y < 1 ? 'gray' : f ? (a + y) % 6 < 3 ? 'yellow' : 'dark' : 'gray';
  if (e < 2) return 'gray';
  if (abs(y - 19) < 2) return f ? abs(y - 19) < 1 ? 'gray' : 'accent' : 'gray';
  return f ? null : 'glass';
}
// A round vault door D blocks across, in a square of its own: r and g from its middle, z from 0, its back, to 16, the front it opens to.
// 'ring' fixed: the frame round it. It turns about a pin at the front of its edge
function vault(a, y, z, D) {
  const u = a - 8 * D, v = y - 8 * D, r = hypot(u, v), g = atan2(v, u), R = 8 * D - 4, arm = min(abs(u), abs(v)), n = 12;
  if (abs(a - 5) < 2 && z > 12 && z < 15.4 && abs(abs(v) - 9) < 3.4) return { leaf: 0, ink: 'iron' };                                            // (the pin's two barrels, and the arms from them)
  if (z > 12 && z < 14 && abs(abs(v) - 9) < 2 && a > 4 && u < -R * 0.5) return { leaf: 0, ink: 'gray' };
  if (r > R) return z > 2 && z < 13 && !(z > 9 && a < 9 && abs(v) < 14) ? { ink: r < R + 1.4 ? 'dark' : z > 12 && (a + y) % 8 < 4 && r < R + 5 ? 'yellow' : r > R + 5 && z > 12 ? 'gray' : 'dark' } : null;
  const ink = (() => {
    if (z < 3) return r < R - 4 && z > 1.6 ? abs(r - R + 6) < 1 || r > R * 0.4 && arm < 1 ? 'iron' : r < R * 0.4 && r > R * 0.4 - 1.4 ? 'line' : r < 3 ? 'gold' : 'gray' : null;
    if (z < 12) {
      if (z > 10.6 && r < R - 1) { const k = ((g / PI * n / 2) % 1 + 1) % 1; if (abs(r - R + 3.4) < 1.2 && abs(k - 0.5) < 1.2 / (R - 3) * n / PI / 1) return 'iron'; if (abs(r - R * 0.62) < 0.8) return 'line'; if (abs(r - R * 0.62) < 2) return null; }
      return r > R - 1.2 && D < 5 ? 'iron' : r > R - 5.6 ? 'ash' : r > R * 0.62 ? 'gray' : 'ash';
    }
    if (z > 15) return r < 1.8 ? 'gold' : null;
    if (r < 8.6 && r > 7 && z > 13.4 || r < 2.6 || r < 7.6 && z > 13.4 && abs(sin(g * 1.5 + PI / 4)) < 0.9 / max(r, 1)) return 'gold';                       // (the wheel)
    return r > 10.6 && r < R * 0.62 - 3 && arm < 1 && z < 13.2 ? 'iron' : null;                                                                         // (rods to the bolts)
  })();
  return ink && { leaf: 0, ink };
}
export const DOORS = { lab, blast, pane, planks, slab, brass, grate, star, hatch, ribs, riveted, striped };
// the large ones, in one piece, and what stands in for each where the opening is under 3 blocks wide or high
export const BIG = { garage: 'ribs', vault: 'blast' };
export const DOOR_NAMES = [['theme', 'To suit the theme'], ['lab', 'White panels'], ['blast', 'Blast door'], ['pane', 'Glass'], ['planks', 'Planks and iron'], ['slab', 'Carved stone and gold'], ['brass', 'Brass porthole'], ['grate', 'Bars and fire'], ['star', 'Star window'], ['hatch', "Ship's hatch"], ['ribs', 'Ribbed metal'], ['garage', 'Garage door, tips up'], ['vault', 'Round vault door'], ['riveted', 'Riveted iron, arched'], ['striped', 'Glass with a hazard foot']];
const OF = [
  [/tomb$|temple/i, 'slab', 'scribe', 'gilded', 'rope'], [/nether/i, 'grate', 'bones', 'dark', 'dark'], [/end city/i, 'star', 'crystal', 'star', 'lit'], [/arcane|alchemist/i, 'star', 'witch', 'star', 'wood'],
  [/castle|keep|timber/i, 'planks', 'carved', 'poster', 'wood'], [/brass|steam/i, 'brass', 'leather', 'brass', 'brass'], [/tidecaller/i, 'hatch', 'shell', 'bunk', 'rope'],
  [/warehouse/i, 'ribs', 'stool', 'bunk', 'iron'], [/industrial|bunker/i, 'blast', 'stool', 'bunk', 'iron'], [/station/i, 'blast', 'pilot', 'pod', 'lit'], [/cityscape|utopia/i, 'pane', 'office', 'modern', 'lit'],
  [/tomb world/i, 'blast', 'pilot', 'pod', 'lit'],
  [/brick foundry/i, 'riveted', 'stool', 'bunk', 'iron'], [/modern factory/i, 'striped', 'stool', 'bunk', 'iron'],
  [/(?:)/, 'lab', 'office', 'modern', 'lit'],
];
const suits = (theme, style) => { const q = OF.find(r => r[0].test(theme || '')); return q !== OF[OF.length - 1] ? q : /tomb|pyramid|necropolis/.test(style || '') ? OF[0] : style === 'castle' ? OF[4] : q; };
export const doorFor = (theme, style) => suits(theme, style)[1];
// what a theme has at its ways in, where they are large enough
export const gateFor = theme => /warehouse|industrial|brick foundry|modern factory/i.test(theme || '') ? 'garage' : /bunker/i.test(theme || '') ? 'vault' : null;
export const chairFor = (theme, style) => suits(theme, style)[2];
export const bedFor = (theme, style) => suits(theme, style)[3];
export const ladderFor = (theme, style) => suits(theme, style)[4];

// What fills an opening n blocks wide and high blocks high: a door of one leaf, or two that meet in the middle, in the middle of it. A wide opening has
// glass or stone on each side, and what is over the door is a fixed light. leaves: { from, w, hinge (the sixteenth it turns about), way (1: it runs up from there) }
export function doorLayout(n, high) {
  const wide = n < 5 ? n : n % 2 ? 3 : 4, h = min(high, wide > 3 ? 4 : 3), side = 8 * (n - wide), W = 16 * wide;
  const leaves = wide === 1 ? [{ from: side, w: 16, hinge: side + 2, way: 1 }] : [{ from: side, w: W / 2, hinge: side + 2, way: 1 }, { from: side + W / 2, w: W / 2, hinge: side + W - 3, way: -1 }];
  return { wide, h, side, W, leaves };
}
const SOLID = { slab: ['sand', 'gold'], grate: ['dark', 'red'] };
// The large doors in an opening n wide and high high: one leaf, w by h blocks
export const bigLayout = (kind, n, high) => { const w = kind === 'vault' ? min(n - (n % 2 === 0 && n > 5 ? 1 : 0), high, 5) : min(n, 8), h = kind === 'vault' ? w : min(high, 5); return { w, h, side: 8 * (n - w) }; };
// the fixed parts at (u, y, d), and the leaf at it: u along the opening, d through the wall. flip: a single leaf hangs on the other side
export function doorPart(kind, n, high, u, y, d) {
  if (BIG[kind]) {
    const { w, h, side } = bigLayout(kind, n, high), a = u + 0.5 - side, b = y + 0.5, W = 16 * w, H = 16 * h;
    if (a > 0 && a < W && b < H) { if (kind === 'vault') return vault(a, b, d + 0.5, w); const f = abs(d - 7), ink = f > 2 ? null : garage(a, b, f, W, H); return ink && { leaf: 0, ink }; }
    const e = min(u + 0.5, 16 * n - u - 0.5, 16 * high - b, a < 0 ? -a : a > W ? a - W : 99, b > H ? b - H : 99);
    return kind === 'vault' ? d > 2 && d < 13 ? { ink: d === 12 && e > 2 && e < 3.2 ? 'line' : 'dark' } : null : d > 5 && d < 9 ? e < 2 ? { ink: 'gray' } : d === 7 ? { ink: 'glass' } : null : null;
  }
  const q = doorLayout(n, high), H = 16 * q.h, f = abs(d - 7), U = u + 0.5, Y = y + 0.5;
  if (f > 2) return null;
  const at = U - q.side;
  if (Y < H && at > 0 && at < q.W) {
    const i = q.leaves.findIndex(l => U > l.from && U < l.from + l.w), l = q.leaves[i], ink = DOORS[kind](l.way > 0 ? U - l.from : l.from + l.w - U, Y, f, l.w, H);
    return ink && { leaf: i, ink };
  }
  // beside and over the door: bars every block, a line of light over it
  if (f > 1) return null;
  const over = Y > H, e = min(U, 16 * n - U, 16 * high - Y, over ? Y - H : 99, at < 0 ? -at : at > q.W ? at - q.W : 99), bar = min(U % 16, 16 - U % 16), [stone, trim] = SOLID[kind] || [];
  if (stone) return { ink: f && (e > 2 && e < 3.2) ? trim : stone };
  if (over && Y - H < 2.2 && at > 0 && at < q.W && Y - H > 1 && f) return { ink: 'line' };
  return e < 2.2 || bar < 0.8 ? { ink: kind === 'planks' ? 'brown' : kind === 'brass' ? 'gold' : kind === 'riveted' ? 'dark' : kind === 'striped' ? 'gray' : 'ink' } : f ? null : { ink: 'glass' };
}

// ---------------------------------------------------------------- chairs: x across, y up, z from the back (0) to the front, one block, facing the desk
const box = (x, y, z, x0, x1, y0, y1, z0, z1) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1;
const legs = (x, z, a, z0, z1, r = 0.8) => (abs(abs(x - 8) - a) < r) && (abs(z - z0) < r || abs(z - z1) < r);
export const CHAIRS = {
  office: (x, y, z) => {                               // on wheels, a curved back
    const q = hypot(x - 8, z - 8), g = atan2(z - 8, x - 8);
    if (y < 2) return q < 6 && abs(sin(g * 2.5)) < 0.9 / max(1, q * 0.5) ? y < 1 && q < 4.6 ? null : 'dark' : null;
    if (y < 6) return q < 1 ? 'iron' : null;
    if (y < 8) return box(x, y, z, 2.6, 13.4, 6, 8, 2, 14) ? y > 7 ? 'accent' : 'dark' : null;
    if (abs(abs(x - 8) - 5.6) < 0.8 && z > 5 && z < 12) return y > 10 && y < 11.4 ? 'dark' : null;
    return abs(x - 8) < 5 && y > 9 && z > 1 && z < 3 ? y > 15 && abs(x - 8) > 3.6 ? null : 'accent' : abs(x - 8) < 1 && z > 1 && z < 3 ? 'dark' : null;
  },
  pilot: (x, y, z) => {                                // a high seat with a line of light
    const v = abs(x - 8), q = hypot(x - 8, z - 8);
    if (y < 1) return q < 5 ? 'dark' : null;
    if (y < 5) return q < 1.8 ? 'iron' : null;
    if (y < 8) return v < 6 && z > 1 && z < 14 ? y < 6 && z > 12.8 ? 'line' : v > 4.6 || y < 7 ? 'pale' : 'dark' : null;
    if (z > 1 && z < 3.4) return v < 5.6 - max(0, y - 13) ? z < 2.2 ? 'pale' : v > 3.8 ? 'line' : 'dark' : null;
    return v > 4.6 && v < 6 && z < 10 && y < 11 ? 'pale' : null;
  },
  stool: (x, y, z) => {                                // iron legs, a round wooden top
    const q = hypot(x - 8, z - 8), r = 4.6 - y * 0.18;
    if (y > 7) return y < 9 && q < 5 ? q > 4 ? 'iron' : 'wood' : null;
    return abs(abs(x - 8) - r) < 0.8 && abs(abs(z - 8) - r) < 0.8 ? 'ink' : y > 3 && y < 4 && abs(q - 4.4) < 0.7 ? 'iron' : null;
  },
  leather: (x, y, z) => {                              // brass feet, a buttoned back
    const v = abs(x - 8);
    if (y < 3) return legs(x, z, 4.8, 2.6, 13) ? 'gold' : null;
    if (y < 5) return v < 6 && z > 1 && z < 14 ? 'wood' : null;
    if (y < 8) return v < 6 && z > 1 && z < 14 ? z > 13 ? 'gold' : 'brown' : null;
    if (v > 4.4 && v < 6 && z < 12 && y < 11.4) return y > 10.4 ? 'gold' : 'brown';
    return z > 1 && z < 3.6 && v < 6 - max(0, y - 13) * 0.8 ? z > 2.8 && x % 3 > 1 && x % 3 < 2 && y % 3 > 1 && y % 3 < 2 ? 'gold' : 'brown' : null;
  },
  carved: (x, y, z) => {                               // dark wood, a cushion, a pointed back
    const v = abs(x - 8);
    if (y < 6) return legs(x, z, 4.8, 2.6, 12.8, 0.9) || y > 2 && y < 3.2 && v < 5 && abs(z - 12.6) < 0.6 ? 'brown' : null;
    if (y < 7.4) return v < 5.8 && z > 1.6 && z < 13.8 ? 'wood' : null;
    if (y < 8.6 && z > 3.6) return v < 5 && z < 13 ? 'accent' : null;
    if (z < 1.6 || z > 3.4) return null;
    return v < 5.6 - max(0, y - 12) * 1.3 ? v > 4 - max(0, y - 12) * 1.3 || v < 1.2 || y > 11 && y < 12 ? 'brown' : null : null;
  },
  scribe: (x, y, z) => {                               // a folding stool with a leather seat, gold at its joints
    const v = x - 8, t = (y - 0.5) / 7 * 10 - 5;
    if (y > 9) return null;
    if (y > 7) return abs(v) < 6 && z > 2 && z < 14 ? abs(v) > 5 ? 'gold' : y > 8 && abs(v) < 4 ? null : 'red' : null;
    if (abs(z - 3.4) > 0.9 && abs(z - 12.6) > 0.9) return y < 1 && abs(abs(v) - 5) < 0.8 && z > 3 && z < 13 ? 'wood' : null;
    return min(abs(v - t), abs(v + t)) < 1 ? abs(v) < 1.2 ? 'gold' : 'wood' : null;
  },
  bones: (x, y, z) => {                                // black iron, a red cushion, two horns
    const v = abs(x - 8);
    if (y < 6) return legs(x, z, 4.8 - y * 0.1, 2.8, 12.8, 0.9) ? y < 1 ? 'red' : 'dark' : null;
    if (y < 7.4) return v < 6 && z > 1.4 && z < 14 ? 'dark' : null;
    if (y < 8.6 && z > 3.6) return v < 5 && z < 13 ? 'red' : null;
    if (z < 1.4 || z > 3.4) return null;
    return abs(v - 4.8 + max(0, y - 11) * 0.3) < 0.9 ? y > 13 ? 'pale' : 'dark' : y < 13 && v < 4 && x % 2.4 < 1.2 ? 'dark' : null;
  },
  crystal: (x, y, z) => {                              // purple blocks round a lit foot
    const v = abs(x - 8), w = max(v, abs(z - 8));
    if (y < 5) return w < 3 + abs(y - 2.5) ? y > 2 && y < 3 ? 'purplelight' : 'purple' : null;
    if (y < 8) return w < 6 ? y > 7 && w < 5 ? 'lilac' : 'purple' : null;
    return z > 2 && z < 4 && v < 6 && y > 8 && !(v < 2 && y > 10 && y < 13) ? v > 4.8 ? 'sand' : 'purple' : null;
  },
  witch: (x, y, z) => {                                // three legs, a star in the back
    const v = x - 8, q = hypot(v, z - 8), t = y - 12;
    if (y < 7) { for (const g of [-PI / 2, PI / 6, PI * 5 / 6]) if (hypot(v - cos(g) * (5 - y * 0.2), z - 8 - sin(g) * (5 - y * 0.2)) < 0.95) return 'brown'; return null; }
    if (y < 8.4) return q < 5.8 ? q > 4.8 ? 'wood' : 'purple' : null;
    if (z < 2.4 || z > 4) return null;
    const r = hypot(v, t); return r < 4 && r > 2.8 ? 'wood' : r < 1 + 1.6 * abs(cos(atan2(t, v) * 2)) ** 3 ? 'gold' : y < 9 && abs(v) < 1.4 ? 'wood' : null;
  },
  shell: (x, y, z) => {                                // a scallop shell on a foot of coral
    const v = x - 8, q = hypot(v, z - 8), g = atan2(v, y - 6);
    if (y < 5) return q < 2 + abs(y - 2) * 0.8 ? 'pink' : null;
    if (y < 7.4) return q < 6 ? y > 6.4 && q < 5 ? 'accent' : 'pale' : null;
    return z > 2 && z < 3.8 && hypot(v, (y - 6) * 0.8) < 6 + 0.6 * abs(cos(g * 5)) ? z > 3 && abs(sin(g * 5)) < 0.3 ? null : abs(sin(g * 5)) < 0.35 ? 'gold' : 'pale' : null;
  },
};

// ---------------------------------------------------------------- beds: 2 blocks along the wall, the head at the left; u along, y up, d out from the wall
const cloth = (u, y, d, sheet, cover, top = 9) => u < 1.6 || u > 30.4 || d < 1 || d > 15 ? null
  : y < top ? u > 12 && (d > 14 || y > top - 1.4) ? cover : d < 14.6 ? sheet : null
  : u > 11 && u < 14 && y < top + 0.8 && d < 14.6 ? sheet : u > 2.4 && u < 8.6 && d > 3 && d < 13 && y < top + 1.8 - abs(u - 5.5) * 0.2 ? 'pale' : null;
export const BEDS = {
  modern: (u, y, d) => {                                // floating over a line of light
    if (y < 2) return u > 3 && u < 29 && d > 1 && d < 13 ? y > 1 && d > 11.6 ? 'line' : 'dark' : null;
    if (y < 4) return d < 15.4 && u > 0.5 && u < 31.5 ? 'body' : null;
    if (u < 1.6) return y < 14 && d < 15.4 ? 'accent' : null;
    return cloth(u, y, d, 'pale', 'accent');
  },
  pod: (u, y, d) => {                                   // a shell with a lit rim round the head
    if (y < 4) return d < 15 && u > 0.5 && u < 31.5 ? y > 2 && y < 3 && d > 14 ? 'line' : 'pale' : null;
    if (y > 7 && u < 11 && d < 15) { const r = hypot((d - 7.5) / 7.5, (y - 6) / 9.5); if (r > 0.82 && r < 1 && u < 10 - (y - 6) * 0.25) return u > 8.8 - (y - 6) * 0.25 ? 'line' : 'pale'; if (u < 1.6 && r < 0.82) return 'body'; }
    return cloth(u, y, d, 'pale', 'sky', 8);
  },
  bunk: (u, y, d) => {                                  // an iron frame, a drawer under it
    const post = min(u, 32 - u) < 1.8 && (d < 1.8 || d > 13.4 && d < 15.2);
    if (post) return y < (u < 16 ? 15 : 12) ? 'ink' : null;
    if (min(u, 32 - u) < 1.2) return d < 15 && (abs(y - 11) < 0.7 || u < 16 && abs(y - 14) < 0.7) ? 'ink' : y > 3 && y < 5.4 && d < 15 ? 'ink' : null;
    if (y < 5) return d < 13.6 && y > 0.6 && u > 4 && u < 28 ? d > 12.8 && abs(u - 16) < 2 && abs(y - 3) < 0.7 ? 'iron' : d < 12.8 ? 'gray' : null : y > 3.6 && d < 14.6 ? 'ink' : null;
    return cloth(u, y, d, 'pale', 'accent', 8.6);
  },
  poster: (u, y, d) => {                                // dark wood with turned posts and a carved head
    const post = min(u, 32 - u) < 2.4 && (d < 2.4 || d > 13 && d < 15.6);
    if (post) return hypot(min(u, 32 - u) - 1.2, (d < 8 ? d : d - 13.2) - 1.2) < (y > 13.4 ? 1.5 : abs(y - 11) < 0.7 ? 1.6 : 1.2) && y < (u < 16 ? 16 : 14) ? y > 14.4 ? 'gold' : 'brown' : null;
    if (u < 1.6) return y > 3 && y < 12 + 2.6 * cos((d - 7.6) * 0.3) ? y > 9 && y < 11 && abs(d - 7.6) < 4 ? 'wood' : 'brown' : null;
    if (u > 30.4) return y > 3 && y < 10 ? 'brown' : null;
    if (y < 6) return y > 3 && d < 14.8 ? 'wood' : null;
    return cloth(u, y, d, 'pale', 'red');
  },
  gilded: (u, y, d) => {                                // on lions' feet, a sun over the head
    if (y < 4) return [3, 29].some(a => abs(u - a) < 1.6) && (d < 3 || d > 12 && d < 15) ? y < 1.4 ? 'gold' : 'wood' : null;
    if (u < 1.6) { const q = hypot(d - 7.5, y - 11); return y < 8 || q < 4.8 ? q < 2.4 ? 'red' : 'gold' : null; }
    if (y < 6) return d < 15 && u < 31 ? d > 14 && u % 4 < 2 ? 'blue' : 'gold' : null;
    if (u > 5 && u < 7.6 && d > 3 && d < 12) return y < 8.4 ? 'pale' : y < 10.6 && d > 4.6 && d < 10.6 && y > 9 + 0.08 * (d - 7.6) ** 2 - 0.6 ? 'gold' : cloth(u, y, d, 'pale', 'sand', 8.4) === 'pale' && y < 9 ? 'gold' : null;   // (a headrest)
    return y < 8.4 ? cloth(u, y, d, 'pale', u % 6 < 2 ? 'blue' : 'sand', 8.4) : null;
  },
  dark: (u, y, d) => {                                  // black stone with embers, a red cover
    if (y < 5) return d < 15 && u > 0.4 && u < 31.6 ? d > 13.8 && u % 6 > 2 && u % 6 < 4 && y > 1.4 && y < 3.6 ? 'orangelight' : 'dark' : null;
    if (min(u, 32 - u) < 1.8) return y < (u < 16 ? 11 + (floor(d / 2.5) % 2) * 3 : 9) && d < 15 ? 'dark' : null;
    return cloth(u, y, d, 'gray', 'red');
  },
  star: (u, y, d) => {                                  // purple, a gold star on the headboard
    if (y < 2) return [3, 29].some(a => abs(u - a) < 1.4) && (d < 3 || d > 12 && d < 15) ? 'gold' : null;
    if (y < 5) return d < 15 && u > 0.4 && u < 31.6 ? y > 3 && y < 4 && d > 14 ? 'gold' : 'purple' : null;
    if (u < 2.2) { const q = hypot(d - 7.5, y - 10.6), g = atan2(y - 10.6, d - 7.5); return y < 15.4 - abs(d - 7.5) * 0.4 && d < 15 ? u > 1.4 ? q < 1 + 2.4 * abs(cos(g * 2)) ** 3 ? 'gold' : null : 'purple' : null; }
    return cloth(u, y, d, 'pale', 'lilac');
  },
  brass: (u, y, d) => {                                 // rails of brass with round knobs
    const p = min(u, 32 - u), hi = u < 16 ? 13.6 : 10.6;
    if (p < 2.4) { for (const c of [1.6, 5.4, 9.4, 13.4]) { const end = c < 2 || c > 13; if (end && hypot(p - 1.2, y - hi - 0.9, d - c) < 1.5) return 'gold'; if (hypot(p - 1.2, d - c) < (end ? 1 : 0.6) && y < hi) return end ? 'gold' : y > 4 ? 'copper' : null; } if (abs(p - 1.2) < 0.7 && d > 1 && d < 14 && (abs(y - hi + 1) < 0.7 || abs(y - 5) < 0.7)) return 'gold'; return null; }
    if (y < 5.6) return y > 4 && d < 14.6 ? 'copper' : null;
    return cloth(u, y, d, 'pale', 'green');
  },
};

// ---------------------------------------------------------------- ladders: u across, y up, d out from the wall. Their front is 5 out, so whoever climbs keeps touching it
const rungs = (rail, rung, more) => (u, y, d) => {
  const e = min(u, 16 - u), x = more && more(u, y, d); if (x) return x;
  if (e > 1 && e < 3 && d > 2 && d < 5) return rail;
  if (e > 1 && e < 3 && d < 2.2 && y > 7 && y < 9) return rail;                                     // (what holds it to the wall)
  return e > 2 && d > 3 && d < 5 && y % 4 > 1 && y % 4 < 3 ? rung : null;
};
export const LADDERS = {
  iron: rungs('ink', 'iron'), wood: rungs('brown', 'wood', (u, y, d) => min(u, 16 - u) > 0.4 && min(u, 16 - u) < 3.4 && y % 8 > 1 && y % 8 < 3 && d > 1.4 && d < 5 ? 'dark' : null),
  brass: rungs('copper', 'gold'), dark: rungs('dark', 'red'), rope: rungs('sand', 'wood', (u, y, d) => min(u, 16 - u) > 1 && min(u, 16 - u) < 3.4 && y % 4 > 0.8 && y % 4 < 3.2 && d > 2 && d < 5 ? 'brown' : null),
  lit: rungs('pale', 'iron', (u, y, d) => { const e = min(u, 16 - u); return e > 1 && e < 2 && d > 3 && d < 5 ? 'line' : null; }),
};

// ---------------------------------------------------------------- as LittleTiles saves them
// A block's piece that works: at(x, y, z) gives an ink's name. id: 'chair', 'bed' or 'ladder'. blocks: with more than one, each { at, off } from the
// first, and me: which of them this block is
export const whole1 = (id, at) => k => ({ at: () => null, parts: [{ id, at: (x, y, z) => k[at(x, y, z)] || null, blocks: [], me: 0 }] });
export const wholeOf = (id, blocks, me) => k => { const ink = at => (x, y, z) => k[at(x, y, z)] || null; return { at: () => null, parts: [{ id, at: ink(blocks[me].at), blocks: blocks.map(b => ({ at: ink(b.at), off: b.off })), me }] }; };

// c: what planCarving works with. Doors in the doorways, ladders in place of the plain ones
export function planWorks({ model, cfg, palette, plans, roleBlock, onFloor, noLights, v, p, add, has }) {
  if (!(cfg.doors && cfg.doors !== 'off') && !cfg.fineLadders) return;
  const { W, L, H, storeys } = model, lit = !noLights;
  const mat = [palette.frame, palette.pillar, palette.base].find(dull) || palette.detail.black, far = q => { const n = c => parseInt(c || '8a8f94', 16), a = n(q.color), b = n(mat.color); return [16, 8, 0].reduce((s, i) => s + abs((a >> i & 255) - (b >> i & 255)), 0); };
  const ink = [palette.frame, palette.pillar, palette.trim, palette.detail.gray].filter(dull).sort((a, b) => far(b) - far(a))[0] || palette.detail.black;
  const accent = [roleBlock('accent'), palette.accent].find(dull) || palette.detail.white, more = { air: true, mat, ink, tints: [accent, roleBlock('bar') || accent] };
  if (cfg.doors && cfg.doors !== 'off') storeys.forEach((st, k) => {
    onFloor(k);
    const T = plans[k].T, Y = st.y, wallish = (x, z) => T(x, z) === WALL || T(x, z) === DOOR, seen = new Set();
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (T(x, z) !== DOOR || seen.has(x + W * z)) continue;
      const alongX = wallish(x - 1, z) || wallish(x + 1, z), [dx, dz] = alongX ? [1, 0] : [0, 1], [ox, oz] = [dz, dx], at = i => [x + dx * i, z + dz * i];
      let n = 0; while (T(...at(n)) === DOOR) { const [a, b] = at(n); seen.add(a + W * b); n++; }
      if (T(...at(-1)) !== WALL || T(...at(n)) !== WALL) continue;
      const cells = Array.from({ length: n }, (_, i) => at(i)), open = (a, b, h) => a < 0 || b < 0 || a >= W || b >= L || T(a, b) !== DOOR && !v(a, Y + h, b) && !has(a, Y + h, b);  // (another doorway may get a door of its own)
      const outer = cells.every(([a, b]) => [1, -1].some(s => T(a + s * ox, b + s * oz) !== WALL && T(a + s * ox, b + s * oz) !== DOOR && plans[k].SID(a + s * ox, b + s * oz) < 0));
      if (cfg.doors === 'outside' && !outer || cfg.doors === 'inside' && outer) continue;
      const highs = cells.map(([a, b]) => { let h = 0; while (Y + h + 1 < H && !v(a, Y + h + 1, b) && !has(a, Y + h + 1, b) && h < 20) h++; return h; }), high = highs[0];
      if (high < 2 || high > 19 || highs.some(h => h !== high)) continue;
      const outerWay = [1, -1].find(s => cells.every(([a, b]) => T(a + s * ox, b + s * oz) !== WALL && T(a + s * ox, b + s * oz) !== DOOR && plans[k].SID(a + s * ox, b + s * oz) < 0));
      const large = n > 2 && high > 2, pick = DOORS[cfg.doorLook] || BIG[cfg.doorLook] ? cfg.doorLook : outer && gateFor(cfg.preset) || doorFor(cfg.preset, cfg.style);
      const flip = n === 1 && (alongX ? 2 * x > W - 1 : 2 * z > L - 1), U = 16 * n;                        // (a single leaf hangs the other way round in the mirrored half)
      const free = (i, h, o) => { const [a, b] = at(flip ? n - 1 - i : i); return i < 0 || i >= n ? true : open(a + o * ox, b + o * oz, h + 1); };
      // Room for the open leaves on one side at least: beyond the wall, as far as each reaches. A vault door opens only to its front.
      // leaves: { list: its blocks [along, up], hinge [along, up, through] in sixteenths, up: it turns about a level line, way }
      const fit = kind => {
        if (BIG[kind]) {
          const { w, h, side } = bigLayout(kind, n, high), c0 = floor(side / 16), c1 = Math.ceil((side + 16 * w) / 16) - 1, list = []; for (let r = 0; r < h; r++) for (let i = c0; i <= c1; i++) list.push([i, r]);
          const room = s => { for (let o = 1; o <= h; o++) for (const [i, r] of kind === 'garage' ? list.filter(c => c[1] === h - 1) : list.filter(c => c[0] === floor((side + 2) / 16) || c[0] === floor((side + 18) / 16))) if (!free(i, r, s * o)) return false; return true; };
          const front = [outerWay || 1, -(outerWay || 1)].find(room); if (!front) return null;
          return kind === 'garage' ? { front, leaves: [{ list, hinge: [side + 8, 16 * h - 4, 7], up: true, way: 1 }] } : { front, leaves: [{ list, hinge: [side + 5, 8 * h - 9, 12], way: 1 }] };                         // (in the lower barrel: LittleTiles forgets a hinge whose block has no tile of the door)
        }
        const q = doorLayout(n, high), reach = max(1, ceil((q.leaves[0].w - 9) / 16));
        const room = s => q.leaves.every(l => [l.hinge - 2, l.hinge + 2].map(u => floor(u / 16)).every(c => { for (let o = 1; o <= reach; o++) for (let h = 0; h < q.h; h++) if (!free(c, h, s * o)) return false; return true; }));
        if (!room(1) && !room(-1)) return null;
        return { front: 1, leaves: q.leaves.map(l => { const list = []; for (let h = 0; h < q.h; h++) for (let i = 0; i < n; i++) if (16 * i < l.from + l.w && 16 * i + 16 > l.from) list.push([i, h]); return { list, hinge: [l.hinge, 0, 7], way: l.way }; }) };
      };
      let kind = BIG[pick] && !large ? BIG[pick] : pick, how = fit(kind);
      if (!how && BIG[kind]) how = fit(kind = BIG[kind]);
      if (!how) continue;
      // (u along the opening from its west or north end, turned round for flip; d through the wall, from its back to its front)
      const back = how.front < 0, part = (i, h) => (e, f, g) => { const u = 16 * i + (alongX ? e : g), d = alongX ? g : e; return doorPart(kind, n, high, flip ? U - 1 - u : u, 16 * h + f, back ? 15 - d : d); };
      const leaves = how.leaves.map(({ list, hinge: [u, y, d], up, way }) => {
        const hu = flip ? U - 1 - u : u, hd = back ? 15 - d : d, home = floor(hu / 16), hy = floor(y / 16), all = list.map(([i, h]) => [flip ? n - 1 - i : i, h]).sort((a, b) => (a[0] !== home) - (b[0] !== home) || (a[1] !== hy) - (b[1] !== hy) || a[1] - b[1]), w = flip ? -way : way;
        return { list: all, home, hinge: alongX ? [hu - 16 * home, y, hd] : [hd, y, hu - 16 * home], axis: up ? alongX ? 0 : 2 : 1, way: up ? [dz, 0, dx] : [w * dx, 0, w * dz] };
      });
      cells.forEach(([a, b], i) => { for (let h = 0; h < high; h++) {
        const mine = part(i, h);
        add(a, Y + 1 + h, b, 'leaves', 'Door', `door|${kind}|${n}|${high}|${i}|${h}|${alongX}|${flip}|${back}|${lit}`, m => {
          const K = inks(m, lit), of = (j, fn) => (e, f, g) => { const r = fn(e, f, g); return r && r.leaf === j ? K[r.ink] || null : null; };
          return { at: of(undefined, mine), parts: leaves.flatMap(({ list, home, hinge, axis, way }, j) => { const me = list.findIndex(c => c[0] === i && c[1] === h); return me < 0 ? [] : [{ id: 'door', at: of(j, mine), me, hinge, axis, way,
            blocks: list.map(([c, r]) => ({ at: of(j, part(c, r)), off: [(c - home) * dx, r, (c - home) * dz] })) }]; }) };
        }, { ...more, piece: `door|${k}|${x}|${z}` });
      } });
    }
  });
  if (cfg.fineLadders) for (let i = 0; i < model.vox.length; i++) {
    const q = model.pal[model.vox[i]]; if (q?.id !== 'minecraft:ladder') continue;
    const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0, kind = ladderFor(cfg.preset, cfg.style), s = { 2: 'N', 3: 'S', 4: 'W', 5: 'E' }[q.meta];      // (the way it faces)
    if (!s || has(x, y, z)) continue;
    const at = (e, f, g) => LADDERS[kind]((s === 'S' || s === 'N' ? e : g) + 0.5, f + 0.5, (s === 'S' ? g : s === 'N' ? 15 - g : s === 'E' ? e : 15 - e) + 0.5);
    add(x, y, z, 'ladders', 'Ladder', `ladder|${kind}|${s}|${lit}`, m => whole1('ladder', at)(inks(m, lit)), more);
  }
}
