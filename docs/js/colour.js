// Colour matching over the block catalogue: colours in OKLab (a colour space where equal distances look
// equally different), the filters the colour finder and the gradient maker share, the blocks nearest a
// colour, and the blocks of a gradient between chosen blocks.
// A catalogue row here is { id, meta, label, color: 'rrggbb', flags, light, tile } (see blocks.json).

// catalogue flags (blocks.json "flags")
export const F = { transparent: 1, approx: 2, partial: 4, fakeglow: 8, tileEntity: 16, sides: 32 };

const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const gam = c => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

// 'rrggbb' -> [L, a, b]
export function hexLab(hex) {
  const n = parseInt(String(hex).replace('#', ''), 16) || 0;
  const r = lin(n >> 16 & 255), g = lin(n >> 8 & 255), b = lin(n & 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363319115 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
// [L, a, b] -> 'rrggbb' (clamped into sRGB)
export function labHex([L, A, B]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
  return rgb.map(c => Math.round(Math.min(255, Math.max(0, gam(Math.min(1, Math.max(0, c)))))).toString(16).padStart(2, '0')).join('');
}
// how different two colours look: 0 the same, about 0.02 just visible, 1 black to white
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);

// The filters, each a test a row must pass. Defaults suit building blocks: full, solid, plain blocks whose
// colour is known. A row's own test results are cached on the row.
export const FILTERS = [
  { key: 'full', label: 'Full blocks', hint: 'No stairs, slabs, fences, panes or other shapes', on: true, ok: r => !(r.flags & F.partial) },
  { key: 'solid', label: 'No glass', hint: 'No see-through blocks', on: true, ok: r => !(r.flags & F.transparent) },
  { key: 'dark', label: 'No lights', hint: 'No blocks that give light', on: true, ok: r => !r.light },
  { key: 'te', label: 'No tile entities', hint: 'No machines, chests and other blocks with a tile entity', on: true, ok: r => !(r.flags & F.tileEntity) },
  { key: 'same', label: 'Same on all sides', hint: 'No logs, pillars, grass or other blocks whose sides look different', on: false, ok: r => !(r.flags & F.sides) },
  { key: 'known', label: 'Real colours only', hint: 'Leave out the few blocks whose colour is only a guess', on: true, ok: r => !(r.flags & F.approx) && r.tile >= 0 },
  { key: 'plain', label: 'No ores or novelty', hint: 'No ores, rainbow, futura and other flashy blocks', on: true, ok: r => !NOVELTY.test(`${r.id} ${r.label}`) },
];
const NOVELTY = /\bore\b|_ore|ore[A-Z]|blockores|rainbow|futura|hazard|warning|sign|creative|infinity|chaos|lava|portal/i;
export const defaultFilters = () => Object.fromEntries(FILTERS.map(f => [f.key, f.on]));
// the rows that pass every filter switched on
export function passes(r, on) {
  for (const f of FILTERS) if (on[f.key] && !f.ok(r)) return false;
  return true;
}
const labOf = r => r._lab || (r._lab = hexLab(r.color));
export const sameBlock = (a, b) => !!a && !!b && a.id === b.id && (a.meta | 0) === (b.meta | 0);

// the k rows nearest a colour (a hex string or a Lab triple), nearest first: [{ row, d }]
export function nearest(colour, rows, k = 60, on = defaultFilters()) {
  const lab = typeof colour === 'string' ? hexLab(colour) : colour;
  const out = [];
  for (const r of rows) {
    if (!passes(r, on)) continue;
    out.push({ row: r, d: dist(lab, labOf(r)) });
  }
  out.sort((a, b) => a.d - b.d || a.row.label.localeCompare(b.row.label));
  return out.slice(0, k);
}

// The blocks of a gradient: n steps through the stops (catalogue rows, at least two), spread evenly with
// the stops fixed at their places. Each step between wants the colour mixed at that point (in OKLab), and
// gets the nearest row passing the filters that no other step has taken: the closest matches are settled
// first, across all steps, so one poor step can't take another's best block. A step with no block close
// enough (within about one step of colour) repeats its neighbour, so the bands just get wider and the
// gradient never jumps back. family: keep to the stops' own families (the same id). contrast(row), where
// given, is how busy a block's texture is (0 flat to about 0.2); steps then keep near the stops' busyness,
// so a calm gradient stays calm. Returns n rows.
export function gradient(stops, n, rows, { on = defaultFilters(), family = false, contrast = null } = {}) {
  n = Math.max(stops.length, n | 0);
  const fam = new Set(stops.map(s => s.id));
  const pool = rows.filter(r => passes(r, on) && (!family || fam.has(r.id)));
  const at = stops.map((_, i) => Math.round(i * (n - 1) / (stops.length - 1)));
  const out = new Array(n).fill(null);
  stops.forEach((s, i) => { out[at[i]] = s; });
  const used = new Set(stops.map(s => `${s.id}:${s.meta | 0}`));
  const cs = contrast ? stops.map(s => contrast(s) || 0) : null;
  // what each open step wants, and how far off a block may be
  const want = [];
  for (let k = 0; k < n; k++) {
    if (out[k]) continue;
    const j = at.findIndex((p, i) => i < at.length - 1 && k > p && k < at[i + 1]);
    const t = (k - at[j]) / (at[j + 1] - at[j]);
    const step = dist(labOf(stops[j]), labOf(stops[j + 1])) / (at[j + 1] - at[j]);
    want.push({ k, j, t, lab: mix(labOf(stops[j]), labOf(stops[j + 1]), t), c: cs ? cs[j] + (cs[j + 1] - cs[j]) * t : 0, max: Math.max(0.04, step) });
  }
  // the best few blocks for each step, then every (step, block) pair from the closest up
  const pairs = [];
  for (const w of want) {
    const best = [];
    for (const r of pool) {
      if (used.has(`${r.id}:${r.meta | 0}`)) continue;
      let d = dist(w.lab, labOf(r));
      if (d > w.max) continue;
      if (cs) d += 0.5 * Math.abs((contrast(r) || 0) - w.c);
      if (fam.has(r.id)) d -= 0.005;              // a slight lean to the stops' own families
      best.push({ w, r, d });
    }
    best.sort((a, b) => a.d - b.d);
    pairs.push(...best.slice(0, 24));
  }
  pairs.sort((a, b) => a.d - b.d);
  for (const { w, r } of pairs) {
    const key = `${r.id}:${r.meta | 0}`;
    if (out[w.k] || used.has(key)) continue;
    out[w.k] = r; used.add(key);
  }
  // steps left open repeat the step before them (toward the start of their stretch), or after
  for (const w of want) if (!out[w.k]) out[w.k] = null;
  for (let pass = 0; pass < 2; pass++) for (let k = 0; k < n; k++) {
    if (out[k]) continue;
    const w = want.find(q => q.k === k);
    out[k] = (w.t < 0.5 ? out[k - 1] || out[k + 1] : out[k + 1] || out[k - 1]) || null;
  }
  return out;
}

// how busy a texture is: the spread of lightness across its pixels (0 for a flat colour), from RGBA pixel
// data of the atlas (w pixels wide, cols tiles a row, 16 x 16 tiles)
export function tileContrast(px, w, cols, tile) {
  if (!px || !(tile >= 0)) return 0;
  const x0 = (tile % cols) * 16, y0 = Math.floor(tile / cols) * 16;
  let n = 0, s = 0, s2 = 0;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const o = ((y0 + y) * w + x0 + x) * 4;
    if (px[o + 3] < 20) continue;
    const L = 0.2126 * lin(px[o]) + 0.7152 * lin(px[o + 1]) + 0.0722 * lin(px[o + 2]);
    const l = Math.cbrt(L);
    n++; s += l; s2 += l * l;
  }
  return n ? Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) : 0;
}
