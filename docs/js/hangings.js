// Banners and chains, in LittleTiles detail, and the signs on them: they go with the theme (standing.js hangs them
// up). Plain JavaScript, no browser APIs: the in-game mod runs it too.
const { abs, hypot, max, min, floor, sqrt } = Math;

// ---------------------------------------------------------------- the signs: [on a banner, 15 by 15; on a chain, 9 across]
// Each row from its left edge to its middle, as both halves are alike (a banner is seen from both sides, a room may be mirrored).
// # the main colour, o the second. A row of = repeats the rows above it, from the middle row up.
const SIGNS = {
  gear: ['......## .##...## .####### ..###### ..###... .###.... ####...# ####...o =', '...## .#.## ..### ###.. ###.o ='],
  planet: ['........ .....### ....#### ...##### ...##### ...##### .ooooooo oo###### =', '...## ..### ..### ooooo ..### ..### ...##'],
  moon: ['.#...... ##...... ##.....o ##.....o ##....oo ###..ooo ###...oo ####...o #####..o .####### .####### ..###### ...##### .....###', '#.... #...o ##.oo ##..o ###.. .#### ..###'],
  star: ['.......# .......# ......## ..#...## ...##### ....#### ..###ooo #####ooo =', '....# ....# .#.## ..##o ###oo ='],
  paw: ['....##.. ....###. .##.###. .##.###. ###..##. ###..... .##..### ....#### ...##### ..###### ..###### ..###### ...####.', '..#.. ..##. #.##. ##... #..## ..### .#### .#### ..##.'],
  feather: ['.......# ......## .....##o ....###o ....###o ...####o ...##.#o ...####o ...####o ...##.#o ....###o .....##o .......o .......o .......o', '....# ...#o ..##o ..##o ..##o ..##o ...#o ....o ....o'],
  flame: ['.......# .......# ......## ......## ...#..## ...#.### ..###### ..###### .######o .#####oo .#####oo .####ooo ..###ooo ...##ooo .....###', '....# ....# ...## ..### .#### .###o .##oo ..#oo ...##'],
  ankh: ['.....### ....#### ....##.. ....##.. ....##.. .....##. ......## .####### .####### ......## ......## ......## ......## ......## .....###', '...## ..#.. ..#.. ...## .#### ....# ....# ....# ...##'],
  eye: ['.....### ...##### .####### .###...# ###...oo ##....oo ###...oo .###...# ...##### .....###', '..### .#### ##.oo ##.oo ##.oo .#### ..###'],
  shield: ['.####### .######o .######o .######o .#oooooo .#oooooo .######o .######o ..#####o ..#####o ...####o ....###o .....### .......#', '.#### .###o .#ooo .###o .###o ..##o ...## ....#'],
  sword: ['.......# ......## ......## ......## ......## ......## ......## ......## ......## ..oooooo ..oooooo .......o .......o ......oo ......oo', '....o ....o ..ooo ....# ....# ....# ....# ....# ....#'],
  drop: ['.......# .......# ......## ......## .....### ....#### ....#### ...##### ..###### ..###### ..##oo## ..###o## ...##### ....####', '....# ....# ...## ...## ..### .#### .#o## ..### ...##'],
  anchor: ['......## .....##. ......## .......# ...ooooo ......## ......## .#....## ##....## ###...## .##...## .###..## ..###### ....#### ......##', '...## ...#. ...## ..ooo ....# #...# ##..# .#### ...##'],
  leaf: ['.......# ......## .....### ....###o ...####o ..#####o ..###o#o ..####oo ..###o#o ..####oo ...####o ....###o ......#o .......o .......o', '....# ...## ..##o .###o .##oo .###o ..##o ....o ....o'],
  gem: ['...##### ..#o###o .##o##o# oooooooo .###o### .###o### ..##o### ...##o## ....#o## .....#o# ......#o .......#', '..### .#o#o ooooo .#o## ..#o# ...#o ....#'],
  tongs: ['...##### ..###### ..###### ...##### .o....## .oo...## ..oo..## ...oo.## ....oo## .....ooo ....oo## ...oo.## ...o..## ...oo.## ....o.##', '..### .#### .#### o...# .oo.# ..ooo .oo.# .o..# .oo.#'],
  anvil: ['.......o ....o..o .....o.o ........ .####### ######## .####### ...##### .....### .....### .....### ....#### ..###### ..###### ..oooooo', '..o.o ...oo ##### .#### ..### ...## ...## ..### .####'],
  mill: ['....oo.. .....ooo ......## ......## ......## #...#.## ##..#### ###.#### ######## ######## #oo#oo## #oo#oo## ######## ########', '...oo ....# ....# #.#.# ##### ##### #o#o# ##### #####'],
  bolt: ['...##### ..###### ..###### ..###### ...##### ....oooo .....### .....### ....oooo .....### ....oooo .....### ....oooo .....### ......##', '..### .#### .#### ..ooo ...## ..ooo ...## ..ooo ...##'],
  chip: ['...#.#.# ...#.#.# ..###### ###..... ..#..... ###..ooo ..#..ooo ###..ooo =', '..#.# .#### ##... .#.oo ##.oo ='],
};
const whole = (rows, wide) => {
  const l = rows.split(' '), top = l[l.length - 1] === '=' ? [...l.slice(0, -1), ...l.slice(0, -2).reverse()] : l;
  return top.map(r => { if (r.length !== wide) throw Error(r); return r + [...r].reverse().join('').slice(1); });
};
export const MOTIFS = Object.fromEntries(Object.entries(SIGNS).map(([k, [a, b]]) => [k, { banner: whole(a, 8), charm: whole(b, 5) }]));

// The signs of each theme: for the banners, and what the chains end in. Each room takes the next of them.
const THEMES = [
  [/tomb world/i, ['chip', 'gem', 'star'], ['cage', 'gem', 'lantern', 'chip']],
  [/tomb|temple/i, ['ankh', 'eye', 'gem'], ['ankh', 'eye', 'lantern', 'gem']],
  [/castle|keep|timber/i, ['shield', 'sword', 'paw', 'feather'], ['lantern', 'shield', 'bell', 'sword', 'cage']],
  [/nether/i, ['flame', 'sword', 'gem'], ['cage', 'flame', 'hook']],
  [/end city/i, ['eye', 'star', 'gem'], ['crystal', 'eye', 'star']],
  [/arcane|alchemist/i, ['moon', 'star', 'eye', 'drop'], ['crystal', 'moon', 'lantern', 'star']],
  [/steam|brass/i, ['gear', 'star', 'flame'], ['gear', 'lantern', 'bell']],
  [/tidecaller/i, ['anchor', 'drop', 'moon'], ['anchor', 'drop', 'bell', 'hook']],
  [/station/i, ['planet', 'star', 'moon'], ['planet', 'star', 'moon', 'ball']],
  [/industrial|warehouse|bunker/i, ['gear', 'chip', 'flame'], ['hook', 'gear', 'ball', 'lantern']],
  [/cityscape|utopia/i, ['leaf', 'star', 'drop'], ['leaf', 'lantern', 'star', 'drop']],
  [/brick foundry/i, ['tongs', 'anvil', 'flame'], ['ladle', 'hook', 'lantern', 'gear']],
  [/modern factory/i, ['mill', 'bolt', 'gear'], ['pulley', 'hook', 'ball', 'gear']],
  [/./, ['chip', 'planet', 'gear'], ['chip', 'ball', 'gem', 'gear']],
];
// (a plain theme built as a tomb or a castle has that shape's signs)
export function signsFor(theme, style) {
  const old = /tomb|pyramid|necropolis/.test(style || '') ? 'tomb' : style === 'castle' ? 'castle' : '', own = THEMES.find(q => q[0].test(theme || ''));
  const [, banners, ends] = own && own !== THEMES[THEMES.length - 1] ? own : THEMES.find(q => q[0].test(old || 'lab'));
  return { banners, ends };
}

// ---------------------------------------------------------------- banners
// A banner 2 blocks wide and h high, hung from the ceiling on two chains: u across, y down from the ceiling, d through (0 to 15).
// cut: how its foot is cut: 0 to a point, 1 in two tails, 2 straight, with a fringe
export function banner(u, y, d, h, sign, cut = 0) {
  const v = u - 15.5, a = abs(v), low = 16 * h;
  if (y < 4) return abs(a - 11) < (y % 2 ? 0.6 : 1.6) && d > 6 && d < 9 ? 'ink' : null;
  if (y < 6) return a < 14 && d > 6 && d < 9 ? a > 12.5 ? 'gold' : 'ink' : null;
  if (d < 7 || d > 8 || a > 12) return null;
  const foot = cut === 0 ? low - 2 - a * 0.5 : cut === 1 ? low - 9 + a * 0.6 : low - 5;
  if (y > foot) return cut === 2 && y < low - 1 && floor(a) % 3 !== 2 ? floor(a) % 3 ? 'gold' : 'pale' : null;
  if (a > 10.5 || y > foot - 2) return 'gold';
  // the sign in the middle, or a little above it where the foot is cut away; on a long banner a bar over and under it
  const rows = MOTIFS[sign].banner, mid = floor((low + 2 - (cut === 1 ? 5 : cut ? 2 : 0)) / 2), r = y - mid + (rows.length >> 1);
  const k = r >= 0 && r < rows.length ? (a < 8 ? rows[r][7 - floor(a)] : '.') : null;
  if (k === '#') return 'pale'; if (k === 'o') return 'gold';
  const out = abs(y - mid);
  if (low > 40 && (out > 11 && out < 13 || out > 14 && out < 15.5 && a < 6)) return 'gold';
  return low > 56 && out > 17 && a + abs(out - 20.5) < 3 ? 'pale' : 'accent';
}

// ---------------------------------------------------------------- what hangs on a chain: [how long, what is at x, z from its middle, y up from its foot]
const ENDS = {
  ball: [6, (a, b, y) => max(a, b) < (y > 3 ? 1.6 : y > 0 ? 2.6 : 1.6) ? y === 2 ? 'gold' : 'ink' : null],
  lantern: [10, (a, b, y) => { const m = max(a, b); return y > 8 ? m < 1.6 ? 'ink' : null : y > 6 ? m < (y > 7 ? 2.6 : 3.6) ? 'ink' : null : y < 1 ? m < 3.6 ? 'ink' : null : m < 3.6 && min(a, b) > 1.6 && m > 2.4 ? 'ink' : m < 2.6 ? 'amberlight' : null; }],
  bell: [9, (a, b, y) => { const q = hypot(a, b), r = y > 6 ? 1.6 : y > 4 ? 2.6 : y > 2 ? 3.2 : 4.2; return y < 1 ? q < 1.2 ? 'ink' : null : q < r && (y > 5 || q > r - 1.2 || q < 0.8) ? y === 2 ? 'accent' : 'gold' : null; }],
  crystal: [11, (a, b, y) => { const r = y > 8 ? 1.6 : y > 6 ? 2.6 : 0.6 + y * 0.36; return a + b < r * 1.45 && max(a, b) < r ? y > 8 ? 'gold' : a > b ? 'glow' : 'accent' : null; }],
  ladle: [13, (a, b, y) => { const q = hypot(a, b), r = 2.6 + y * 0.22; if (y < 8) return q < r ? y > 5 && q < r - 1.2 ? y > 6 ? null : 'orangelight' : y === 7 || y === 3 ? 'iron' : 'ink' : a < 6 && a > 3 && b < 1 && y === 6 ? 'iron' : null; return b < 1 && (y > 11 ? a < 1 : abs(a - (12 - y) - 0.5) < 0.9) ? 'iron' : null; }],
  pulley: [14, (a, b, y, x) => { if (y > 5) { const q = hypot(a, y - 9); return y > 12 ? max(a, b) < 1 ? 'iron' : null : b > 1 && b < 2 ? q < 3.8 ? q < 1.2 ? 'gold' : 'accent' : null : b < 1 ? q < 3.2 && q > 2 ? 'dark' : q < 2 || a < 1 ? 'iron' : null : b < 3 && q < 1 ? 'gold' : null; } if (b > 1) return null; const q = hypot(x, y - 2); return a < 1 && y > 3 ? 'iron' : q < 2.9 && q > 1.4 && !(x > 0 && y > 2) ? 'iron' : null; }],
  hook: [10, (a, b, y, x) => { if (b > 1) return null; if (y > 5) return a < 1 ? 'iron' : null; const q = hypot(x, y + 0.5 - 3); return q < 3.2 && q > 1.6 && !(x > 0 && y > 3) ? 'iron' : x < 0 && a > 1 && a < 3 && y > 2 && y < 5 ? 'iron' : null; }],
  cage: [11, (a, b, y) => { const m = max(a, b); return y > 9 ? m < 1.6 ? 'ink' : null : y > 7 || y < 1 ? m < 4 ? 'ink' : null : m > 3 && m < 4 && (a > 3 ? floor(b) : floor(a)) % 3 === 0 ? 'ink' : m < 1.7 && y < 5 ? y < 3 ? 'orangelight' : m < 1 ? 'amberlight' : null : null; }],
};
export const END_NAMES = [...Object.keys(ENDS), ...Object.keys(MOTIFS)];
const endLong = e => ENDS[e] ? ENDS[e][0] : MOTIFS[e].charm.length + 2;
// Links of a chain down the middle of a block, y counted from the ceiling, len long, and what hangs at its end (the ball, where the chain is too short)
export function chain(x, y, z, len, end = 'ball') {
  if (endLong(end) > len - 6) end = 'ball';
  const X = x - 7.5, a = abs(X), b = abs(z - 7.5), left = len - 1 - y, n = endLong(end);
  if (left < 0) return null;
  if (left < n) {
    if (ENDS[end]) return ENDS[end][1](a, b, left, X);
    // (a sign cut from gold, two sixteenths thick, on a ring)
    const rows = MOTIFS[end].charm, r = rows.length - 1 - left;
    if (r < 0) return b < 1 && a < 1.6 && (r === -1 || a > 0.6) ? 'ink' : null;
    const k = b < 1 ? rows[r][floor(a) > 4 ? 0 : 4 - floor(a)] : null;
    return a > 5 ? null : k === '#' ? 'gold' : k === 'o' ? 'accent' : null;
  }
  if (y < 2) return max(a, b) < 2.6 - y ? 'ink' : null;
  // (links 6 wide and 8 high, each hooked 2 into the next, which is turned a quarter)
  const m = floor((y - 2) / 6);
  for (const k of [m, m - 1]) {
    const q = y - 2 - 6 * k, [p, t] = k % 2 ? [b, a] : [a, b];
    if (k >= 0 && q < 8 && t < 1 && (q === 0 || q === 7 ? p < 2 : p > 2 && p < 3)) return 'iron';
  }
  return null;
}
