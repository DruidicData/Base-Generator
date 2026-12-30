// Stained glass for outside windows, in LittleTiles detail (carving.js sets it into them): one picture over the whole window,
// from 1 block by 1 up. Each picture is the same on both halves and from both sides, so a mirrored plan's windows match.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
const { abs, hypot, max, min, floor, round, atan2, cos, PI } = Math;

// The glasses a picture is cut from, by the names used here (DETAIL_BLOCKS has them): GregTech's Tinted Industrial Glass, which has no
// streaks and no pale edge. 'clear' is the window's own glass, 'lead' the dark lines between the pieces.
export const GLASSES = ['white', 'red', 'orange', 'yellow', 'lime', 'green', 'cyan', 'light', 'blue', 'purple', 'magenta', 'pink', 'brown', 'smoke'];

// ---------------------------------------------------------------- motifs: which piece of glass is at a, v from the middle (a: to either side), as
// parts of the motif's half size. A piece is its colour and a number, so two of one colour side by side have a line between them. c: the picture's colours
const sector = (a, v, n) => floor(((atan2(a, v) / PI) * n + 1) / 2 + 1e-6);      // (which of n petals, counted from the top; the first is centred on it)
const MOTIFS = {
  rose: (a, v, c, s) => { const q = hypot(a, v), n = s > 11 ? 8 : 4, k = sector(a, v, n); return q > 1 ? null : q < 0.27 ? c[2] : q < 0.64 || s < 9 ? `${c[k % 2]}${k}` : `${c[(k + 1) % 2 ? 2 : 1]}o${sector(a, v, 2 * n)}`; },
  sun: (a, v, c, s) => { const q = hypot(a, v), k = sector(a, v, s > 11 ? 16 : 8); return q < 0.42 ? c[0] : q < 0.98 - (k % 2) * 0.22 ? `${c[1 + k % 2]}${k}` : null; },
  lotus: (a, v, c) => { const y = v + 0.55, q = hypot(a, y), k = atan2(a, y); return y < 0 ? y > -0.24 && a < 0.95 ? c[3] : null : q > 1.02 - k * 0.12 ? null : k < 0.33 ? c[0] : k < 0.85 ? c[1] : k < 1.3 ? c[0] + 1 : c[2]; },
  star: (a, v, c, s) => { const q = hypot(a, v), n = s > 11 ? 8 : 4, t = abs(((atan2(a, v) / (2 * PI) * n + 0.5) % 1) - 0.5) * 2, k = sector(a, v, n); return q < 0.26 ? c[1] : q < 1 - t * 0.72 ? `${c[0]}${k}` : n > 4 && q < 0.62 ? `${c[2]}${floor(atan2(a, v) / (2 * PI) * n)}` : null; },
  moon: (a, v, c) => { const q = hypot(a, v); return q > 0.95 ? null : hypot(a, v - 0.42) > 0.66 ? c[0] : hypot(a, v - 0.42) < 0.3 ? c[1] : c[2]; },
  drop: (a, v, c) => { const t = v + 0.28, w = t < 0 ? hypot(a, t) / 0.62 : a / max(0.01, 0.62 * (1 - t / 1.2) ** 0.8); return w > 1 || t > 1.2 ? null : w < 0.5 && t < 0.55 ? c[1] : c[0]; },
  shell: (a, v, c, s) => { const y = v + 0.8, q = hypot(a, y), k = atan2(a, y); return y < 0 || k > 1.25 || q > 1.62 - k * 0.3 ? null : q < 0.36 ? c[1] : `${c[floor(k / (s > 11 ? 0.25 : 0.42) + 0.5) % 2 ? 2 : 0]}${floor(k / (s > 11 ? 0.25 : 0.42) + 0.5)}`; },
  gear: (a, v, c, s) => { const q = hypot(a, v), n = s > 11 ? 10 : 8; return q < 0.24 ? c[1] : q < (cos(atan2(a, v) * n) > -0.15 ? 0.98 : 0.74) ? q < 0.5 && s > 11 ? `${c[2]}${sector(a, v, 5)}` : c[0] : null; },
  planet: (a, v, c) => { const q = hypot(a, v), e = hypot(a, v / 0.3); return e < 1.02 && e > 0.72 && (v < 0 || q > 0.62) ? c[2] : q < 0.62 ? `${c[floor((v + 2) / 0.3) % 2]}${floor(v / 0.3)}` : null; },
  hex: (a, v, c, s) => { const q = max(abs(v), a * 0.866 + abs(v) / 2) / 0.92; return q > 1 ? null : q < 0.4 ? c[1] : q < 0.68 && s > 11 ? c[2] : `${c[0]}${s > 11 ? floor(atan2(a, v) / (PI / 3) + 1e-6) : ''}`; },
  chip: (a, v, c, s) => { const q = max(a, abs(v)); return q < 0.3 ? c[1] : q < 0.62 ? c[0] : q < 0.98 && s > 7 && (max(0.01, min(a, abs(v))) * 5 + 0.5 | 0) % 2 === 0 && min(a, abs(v)) < 0.55 ? `${c[2]}${floor(min(a, abs(v)) * 5 + 0.5)}` : null; },
  gem: (a, v, c) => { const w = v > 0.25 ? 0.95 - (v - 0.25) * 0.85 : 0.95 * (v + 1) / 1.25; return v > 0.75 || v < -1 || a > w ? null : v > 0.25 ? a < 0.42 ? c[1] : c[2] : a < 0.42 * (v + 1) / 1.25 ? c[0] : c[2] + 1; },
  shard: (a, v, c) => { const w = v > 0 ? 0.5 * (1 - v) : 0.5 * (1 + v); if (a < w) return v > 0 ? c[0] : c[1]; const x = a - 0.62, y = v + 0.25, z = 0.34 * (1 - abs(y) / 0.62); return abs(x) < z ? y > 0 ? c[2] : c[0] + 1 : null; },
  flame: (a, v, c) => { const f = (x, t, w) => { const y = (v + 1) / t; return y < 0 || y > 1 ? 9 : abs(a - x) / (w * (y < 0.3 ? 0.55 + 1.5 * y : (1 - y) / 0.7 + 0.001)); }; return f(0, 0.95, 0.3) < 1 ? c[1] : f(0, 1.95, 0.55) < 1 ? c[0] : f(0.62, 1.2, 0.34) < 1 ? c[2] : null; },
  flower: (a, v, c, s) => { const q = hypot(a, v), n = s > 11 ? 8 : 5, t = abs(cos(atan2(a, v) * n / 2)), k = sector(a, v, n); return q < 0.3 ? c[1] : q < 0.6 + 0.38 * t ? `${c[0]}${k}` : null; },
  leaf: (a, v, c) => { const t = (v + 1) / 2, w = 0.95 * Math.sin(PI * min(1, max(0, t)) ** 0.8) * 0.75; return t < 0 || t > 1 || a > w ? null : `${c[floor((v - a * 0.7 + 3) / 0.42) % 2]}${floor((v - a * 0.7 + 3) / 0.42)}`; },
  fan: (a, v, c, s) => { const y = v + 0.95, q = hypot(a, y) / 1.9, k = floor(atan2(a, y) / (PI / (s > 11 ? 10 : 6)) + 0.5); return y < 0 || q > 0.98 || a > 0.98 ? null : q < 0.3 ? c[1] : q < 0.72 || s < 9 ? `${c[k % 2 ? 2 : 0]}${k}` : `${c[k % 2 ? 0 : 1]}o${k}`; },
};
// the same in the few sixteenths of a window one block wide: two or three pieces each, so the lead leaves some colour
const half = (a, y, mid, side, foot) => y < -0.4 || hypot(a, y * 0.85) > 1 ? null : y < 0 ? a < 0.42 ? foot : null : a < 0.16 + y * 0.28 ? mid : side;
const SMALL = {
  rose: (a, v, c) => { const d = a + abs(v); return d < 0.45 ? c[2] : hypot(a, v) < 1 ? a > abs(v) ? c[1] : c[0] : null; },
  sun: (a, v, c) => { const q = hypot(a, v); return q < 0.62 ? c[0] : q < 1.02 && min(a, abs(v)) < 0.2 ? c[1] : null; },
  lotus: (a, v, c) => a / 0.42 + abs(v - 0.1) / 0.95 < 1 ? c[0] : v > -0.75 && v < 0.7 - (1 - a) * 0.9 && a < 0.98 ? c[2] : null,
  star: (a, v, c) => a ** 0.62 + abs(v) ** 0.62 < 1.12 ? c[0] : null,
  moon: (a, v, c) => hypot(a, v) > 1 ? null : hypot(a, v - 0.55) > 0.72 ? c[0] : c[2],
  drop: (a, v, c) => MOTIFS.drop(a * 0.85, v, c) && c[0],
  shell: (a, v, c) => half(a, v + 0.55, c[0], c[2], c[1]),
  gear: (a, v, c) => { const q = hypot(a, v); return q < 0.34 ? c[1] : q < 0.8 || q < 1.1 && (min(a, abs(v)) < 0.24 || abs(a - abs(v)) < 0.2) ? c[0] : null; },
  planet: (a, v, c) => abs(v) < 0.16 ? c[2] : hypot(a, v) < 0.8 ? c[0] : null,
  hex: (a, v, c) => { const q = max(a, a * 0.5 + abs(v) * 0.87); return q > 1 ? null : q < 0.42 ? c[1] : c[0]; },
  chip: (a, v, c) => { const q = max(a, abs(v)); return q > 0.86 ? null : q < 0.36 ? c[1] : c[0]; },
  gem: (a, v, c) => { const w = v > 0.2 ? 1.15 - v : 0.95 * (v + 1) / 1.2; return v > 0.8 || v < -1 || a > w ? null : v > 0.2 ? c[1] : c[0]; },
  shard: (a, v, c) => a / 0.72 + abs(v) < 1.02 ? v > 0 ? c[0] : c[1] : null,
  flame: (a, v, c) => { const w = v < -0.3 ? 0.55 + (v + 1) * 0.55 : 0.94 * (1 - v) / 1.3; return v < -1 || a > w ? null : a < 0.36 && v < 0.05 ? c[1] : c[0]; },
  flower: (a, v, c) => { const q = hypot(a, v); return q < 0.4 ? c[1] : q < 0.66 + 0.36 * abs(cos(2 * atan2(a, v))) ? c[0] : null; },
  leaf: (a, v, c) => { const t = (v + 1) / 2; return t < 0 || t > 1 || a > 0.8 * Math.sin(PI * t ** 0.8) ? null : v > a * 0.9 - 0.15 ? c[1] : c[0]; },
  fan: (a, v, c) => half(a, v + 0.55, c[2], c[0], c[1]),
};
export const MOTIF_NAMES = Object.keys(MOTIFS);

// ---------------------------------------------------------------- the designs: what they are made of, and in which colours (a window takes the next set)
// motifs: one over the other in a tall window · corners: the colour of the pieces in the corners round each · field: what fills the rest where the
// setting is full colour · foot: what the window's lowest part shows · bars: straight lines of lead across the field
const DESIGNS = {
  church: { motifs: ['rose'], sets: [['red', 'blue', 'yellow'], ['blue', 'red', 'yellow'], ['green', 'purple', 'yellow']], corners: 'blue', field: ['light', 'cyan'], quarry: true, border: ['red', 'yellow'] },
  sun: { motifs: ['sun', 'lotus'], sets: [['yellow', 'orange', 'red', 'cyan'], ['orange', 'yellow', 'yellow', 'blue']], other: { lotus: ['pink', 'white', 'magenta', 'cyan'] }, corners: 'cyan', field: ['light', 'yellow'], border: ['cyan', 'orange'] },
  stars: { motifs: ['star', 'moon'], sets: [['yellow', 'white', 'purple'], ['light', 'white', 'purple'], ['pink', 'yellow', 'blue']], other: { moon: ['yellow', 'white', 'blue'] }, corners: 'purple', field: ['blue', 'purple'], border: ['purple', 'blue'] },
  waves: { motifs: ['shell', 'drop'], sets: [['pink', 'white', 'orange'], ['yellow', 'white', 'orange']], other: { drop: ['cyan', 'white', 'blue'] }, corners: 'cyan', field: ['light', 'white'], foot: 'waves', border: ['cyan', 'blue'] },
  circuit: { motifs: ['hex', 'chip'], sets: [['cyan', 'white', 'blue'], ['light', 'lime', 'cyan'], ['blue', 'cyan', 'light']], corners: 'light', field: ['light', 'cyan'], bars: true },
  gears: { motifs: ['gear'], sets: [['orange', 'yellow', 'brown'], ['yellow', 'red', 'orange'], ['brown', 'orange', 'yellow']], corners: 'red', field: ['yellow', 'orange'], bars: true, border: ['brown', 'orange'] },
  planets: { motifs: ['planet', 'star'], sets: [['orange', 'yellow', 'light'], ['cyan', 'blue', 'yellow'], ['pink', 'purple', 'white']], other: { star: ['yellow', 'white', 'blue'] }, corners: 'blue', field: ['blue', 'purple'] },
  flames: { motifs: ['flame'], sets: [['orange', 'yellow', 'red'], ['red', 'orange', 'orange'], ['orange', 'yellow', 'magenta']], corners: 'red', field: ['red', 'smoke'], foot: 'embers', border: ['red', 'orange'] },
  crystals: { motifs: ['shard', 'gem'], sets: [['magenta', 'purple', 'pink'], ['light', 'cyan', 'magenta'], ['purple', 'magenta', 'light']], corners: 'purple', field: ['purple', 'blue'], border: ['purple', 'magenta'] },
  gothic: { motifs: ['rose', 'gem'], sets: [['green', 'lime', 'white'], ['lime', 'green', 'smoke']], corners: 'smoke', field: ['smoke', 'lime'], quarry: true, border: ['green', 'smoke'] },
  deco: { motifs: ['fan'], sets: [['cyan', 'yellow', 'light'], ['yellow', 'orange', 'white'], ['green', 'yellow', 'lime']], corners: 'white', field: ['white', 'light'], border: ['yellow', 'smoke'] },
  leaves: { motifs: ['flower', 'leaf'], sets: [['red', 'yellow', 'pink'], ['pink', 'yellow', 'red'], ['orange', 'yellow', 'red']], other: { leaf: ['green', 'lime', 'green'] }, corners: 'green', field: ['lime', 'light'], border: ['green', 'lime'] },
  panels: { panels: true, sets: [['orange', 'yellow', 'smoke'], ['light', 'cyan', 'yellow'], ['red', 'yellow', 'blue']], field: ['white', 'light'] },
  diamonds: { sets: [['light', 'cyan', 'yellow'], ['yellow', 'orange', 'red'], ['lime', 'green', 'yellow']], field: ['light', 'white'], quarry: true, border: ['cyan', 'light'] },
};
export const DESIGN_NAMES = Object.keys(DESIGNS);
// which design suits a theme (and the shape of a building, where its theme is a plain one)
const THEMES = [[/jungle|timber/i, 'leaves'], [/tomb world/i, 'gothic'], [/tomb/i, 'sun'], [/castle|keep/i, 'church'], [/nether/i, 'flames'], [/end city/i, 'crystals'], [/arcane|alchemist/i, 'stars'], [/steam|brass|brick foundry/i, 'gears'], [/tidecaller/i, 'waves'], [/station/i, 'planets'], [/industrial|warehouse|bunker|modern factory/i, 'panels'], [/cityscape|utopia/i, 'deco']];
export const designFor = (theme, style) => THEMES.find(([re]) => re.test(theme || ''))?.[1] || (/tomb|pyramid|necropolis/.test(style || '') ? 'sun' : style === 'castle' ? 'church' : 'circuit');

// ---------------------------------------------------------------- the pieces of a window w by h blocks: which is at a from its middle and y up from its foot
function piece(D, a, y, w, h, look, full, whole) {
  const hw = 8 * w - 2, H = 16 * h - 4, c = D.sets[look % D.sets.length], f = (k, i = '') => full ? `${D.field[k % 2]}${i}` : `clear${i}`;
  y -= 2;
  if (!whole) return f(floor((a + y + 160) / 8) + floor((a - y + 160) / 8), `q${floor((a + y + 160) / 8)},${floor((a - y + 160) / 8)}`);
  if (w === 1 && !D.panels && D.motifs) return narrow(D, a, y, hw, H, h, look, f);
  // a border of short pieces, where there is room for one
  const b = D.border && w > 1 && h > 1 ? 3 : 0;
  if (b && (a > hw - b || y < b || y > H - b)) { const up = a > hw - b, t = up ? floor(abs(y - H / 2) / 7 + 0.5) : floor(a / 7 + 0.5); return a > hw - b && (y < b || y > H - b) ? 'yellowb' : `${D.border[t % 2]}b${t}`; }
  const W = hw - b, y0 = b, T = H - 2 * b; y -= b;
  if (D.panels) {
    // a tall middle light with blocks of colour stepping down beside it
    const row = w > 1 ? 9 : 7, r = floor(y / row), n = max(1, floor(T / row)), k = min(r, n - 1), col = a < W * 0.42 ? 0 : 1 + (w > 2 && a > W * 0.72 ? 1 : 0), z = (k * 2 + col * 3 + look) % 7;
    return z === 0 ? `${c[0]}${k},${col}` : z === 3 ? `${c[1]}${k},${col}` : z === 5 ? `${c[2]}${k},${col}` : f(k + col, `${k},${col}`);
  }
  let foot = 0;
  if (D.foot && h > 1) {
    foot = min(T * 0.34, 7 + 4 * h);
    const wave = i => foot * (i + 1) / 3 + (w > 1 ? 1.8 : 1.2) * cos(a * PI / (w > 1 ? 7 : 5) + i * PI);
    for (let i = 0; i < 3; i++) if (y < wave(i)) return (D.foot === 'waves' ? ['blue', 'cyan', 'light'] : ['yellow', 'orange', 'red'])[i];
  }
  const quarry = () => { const p = w > 1 ? 9 : 7, m = floor((a + y - T / 2 + 40 * p + p / 2) / p), n = floor((a - y + T / 2 + 40 * p + p / 2) / p); return [m, n]; };
  if (!D.motifs) { const [m, n] = quarry(); return (m + n) % 2 === 0 && m % 2 === look % 2 ? `${c[(m >> 1) % 2 && a > 0 ? 1 : 0]}q${m},${n}` : f(m, `q${m},${n}`); }
  // one motif over the other (in a tall window with room between them), as round as the window's width lets them be
  const room = T - foot, n = max(1, round(room / (h > 5 ? 3.2 * W : 2 * W + 4))), each = room / n, i = min(n - 1, floor((y - foot) / each)), v = y - foot - (i + 0.5) * each, s = min(W, each / 2) - 0.2;
  const nth = n - 1 - i, name = D.motifs[(nth + (n === 1 ? look : 0)) % D.motifs.length], set = D.other?.[name] || D.sets[(look + (nth >> (D.motifs.length - 1))) % D.sets.length];
  const m = MOTIFS[name](a / s, v / s, set, s);
  if (m) return `${m}m${i}`;
  // the corners round it, and what is left
  const top = each / 2;
  if (W - a + (top - abs(v)) < min(W, top) * (w > 1 ? 0.42 : 0.5)) return `${D.corners}c${i}${v > 0}`;
  if (D.quarry && w > 2) { const [p, q] = quarry(); return f(p + q, `q${p},${q}`); }
  if (D.bars && w > 1 && s > 11) return f(v > 0 ? 1 : 0, `${v > 0},${a > W * 0.5}${i}`);
  return f(v > 0 ? 1 : 0, `${v > 0}${i}`);
}
// A window one block wide: one motif in the middle (a tall one: more, far apart) between two lines, long quiet pieces above and below it, and coloured tips
function narrow(D, a, y, hw, H, h, look, f) {
  const c = D.sets[look % D.sets.length], foot = D.foot && h > 2 ? 9 : 0;
  if (foot) { const at = i => 5 * (i + 1) + 1.3 * cos(a * PI / 5 + i * PI) - 1; if (y < at(0)) return D.foot === 'waves' ? 'blue' : 'yellow'; if (y < at(1)) return D.foot === 'waves' ? 'cyan' : 'orange'; }
  const n = h < 6 ? 1 : h < 9 ? 2 : 3, room = H - foot, each = room / n, i = min(n - 1, floor((y - foot) / each)), v = y - foot - (i + 0.5) * each, nth = n - 1 - i;
  const s = min(hw, each / 2), k = nth + (n === 1 ? look : 0), name = D.motifs[k % D.motifs.length], set = D.other?.[name] || D.sets[(look + (nth >> (D.motifs.length - 1))) % D.sets.length];
  const m = SMALL[name](a / s, v / s, set);
  if (m) return `${m}m${i}`;
  if (abs(v) < s + 1.5) return f(0, `by${i}`);
  // (the tips: over the topmost and under the lowest piece, cut to a point)
  const t = min(H - y, foot ? 99 : y);
  if (h > 1 && t < 2 + a * 0.8) return `${D.corners}t${y > H / 2}`;
  // (half way along a long piece, a small diamond)
  const long = each / 2 - s - 1.5, z = abs(v) - s - 1.5 - long;
  if (n > 1 && abs(z) + a < 3.6 && long > 8) return `${c[2]}d${round((y - foot) / each)}`;
  return f(v > 0 ? 1 : 0, `${v > 0 ? i + 1 : i}`);
}
// The same glass in a floor, a by b blocks: a round picture that looks the same from all four sides. Gives block (c, r)'s glass at (x, z):
// a colour, 'lead', the stone 'rim' round it or null outside it; null for a block with nothing of it
export function glassMedal(kind, a, b, c, r) {
  const D = DESIGNS[kind], R = 8 * min(a, b) - 1.5, [p, q, s] = D.sets[0], [f, g] = D.field, edge = D.border || [D.corners || f, q], big = R > 30;
  const glass = (u, v) => {
    const d = hypot(u, v) / R, k = sector(abs(u), abs(v), 8), t = abs(cos(atan2(abs(u), abs(v)) * 4)), o = sector(abs(u), abs(v), big ? 16 : 8);
    if (d > 0.93) return null;
    if (d < 0.13) return s;
    if (d < 0.3 + 0.26 * t) return `${k % 2 ? q : p}${k}`;
    if (d < 0.62) return `${f}a`;
    if (d < 0.8) return big && d > 0.7 - 0.06 * t && d < 0.72 + 0.06 * t && t > 0.6 ? `${s}o${k}` : `${o % 2 ? g : f}b${o}`;
    return `${edge[o % 2]}e${o}`;
  };
  const at = (x, z) => {
    const u = abs(16 * c + x + 0.5 - 8 * a), v = abs(16 * r + z + 0.5 - 8 * b), d = hypot(u, v);
    if (d > R) return null;
    if (d > R * 0.93) return 'rim';
    const here = glass(u, v);
    if ([[1, 0], [0, 1]].some(([e, h]) => glass(u + e, v + h) !== here)) return 'lead';
    return here.match(/^(white|red|orange|yellow|lime|green|cyan|light|blue|purple|magenta|pink|brown|smoke)/)[0];
  };
  for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (at(x, z)) return at;
  return null;
}
// The picture of design `kind` in a window w by h blocks: at(u, y) gives the glass there (or 'lead'), in sixteenths, u across from either end and
// y up. whole: the window is a full rectangle (a cross-shaped one gets plain diamonds). Lines of lead run wherever two pieces meet.
export function stained(kind, w, h, look = 0, full = false, whole = true) {
  const D = DESIGNS[kind], at = (a, y) => piece(D, a, y, w, h, look, full, whole);
  return (u, y) => {
    const a = abs(u + 0.5 - 8 * w), q = at(a, y + 0.5);
    if (a + 1 < 8 * w - 2 && at(a + 1, y + 0.5) !== q || y + 1 < 16 * h - 2 && at(a, y + 1.5) !== q) return 'lead';
    return q.match(/^(clear|white|red|orange|yellow|lime|green|cyan|light|blue|purple|magenta|pink|brown|smoke)/)[0];
  };
}
