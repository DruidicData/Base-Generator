// Colour matching over the block catalogue: colours in OKLab (a colour space where equal distances look
// equally different), the filters the colour finder and the gradient maker share, the blocks nearest a
// colour, and the blocks of a gradient between chosen blocks.
// A catalogue row here is { id, meta, label, color: 'rrggbb', flags, light, tile, tier } (see blocks.json).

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
  { key: 'build', label: 'Building blocks', hint: 'Only building and decorative blocks: concrete, stone and brick, wood, Chisel, Ztones, lab blocks, casings, vanilla and Et Futurum', on: false, ok: r => (r.group !== OTHER || /^(minecraft|etfuturum):/.test(r.id)) && !/album|carpet|paperwall/i.test(`${r.id} ${r.label}`) },
  { key: 'tier', label: 'I can make it', hint: 'Only blocks you can make at your progress (My progress, in Blocks)', on: true, ok: r => canMake(r) },
  { key: 'plain', label: 'No ores or novelty', hint: 'No ores, rainbow, futura and other flashy blocks', on: true, ok: r => !NOVELTY.test(`${r.id} ${r.label}`) },
];
// The player's progress: the latest tier (an index into blocks.json "tiers") whose blocks they can make,
// or -1 when not set (every block counts). A row's tier is the earliest stage it can be made at.
let PROGRESS = -1;
export const setProgress = i => { PROGRESS = Number.isInteger(i) ? i : -1; };
export const progress = () => PROGRESS;
export const canMake = r => PROGRESS < 0 || !r || (r.tier ?? 0) <= PROGRESS;
// the catalogue's catch-all group, the index of 'Other' in blocks.json "groups" (rows carry the index)
let OTHER = 9;
export const setOtherGroup = i => { OTHER = i; };
const NOVELTY = /\bore\b|_ore|ore[A-Z]|blockores|rainbow|futura|valentine|hazard|warning|sign|creative|infinity|chaos|lava|portal/i;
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
  const wild = stops.some(s => NATURAL.test(s.label));       // (moss, sand and the like only between blocks of that kind)
  const pool = rows.filter(r => passes(r, on) && (!family || fam.has(r.id)) && (wild || !NATURAL.test(r.label)));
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

// ---------------------------------------------------------------- palettes
// A palette: one block for each structural part of the build, all worked out from one starting colour and
// a colour scheme. Each part has a target colour: the start colour made lighter or darker (by its `dl`,
// times the contrast), more or less colourful (`dc`), and turned to one of the scheme's hues (`hue`, an
// index into the scheme; parts asking for a hue the scheme lacks keep the main one). A dark start colour
// turns the shifts round, so details that would be darker come out lighter instead.
const lch = ([L, a, b]) => [L, Math.hypot(a, b), Math.atan2(b, a)];
const fromLch = ([L, C, h]) => [L, C * Math.cos(h), C * Math.sin(h)];
export const SCHEMES = {
  shades: { label: 'Shades', hint: 'One hue, lighter and darker', hues: [0] },
  analogous: { label: 'Analogous', hint: 'The hue and its neighbours either side', hues: [0, 30, -30] },
  complementary: { label: 'Complementary', hint: 'The hue and its opposite for the accents', hues: [0, 180] },
  triad: { label: 'Triad', hint: 'Three hues spaced evenly round the wheel', hues: [0, 120, 240] },
};
// the accent hue of a grey start colour: the planner's own cyan (Cyan Concrete)
const GREY_POP_H = Math.atan2(hexLab('1b6c8e')[2], hexLab('1b6c8e')[1]);
export const CONTRASTS = { soft: 0.6, medium: 1, strong: 1.5 };
// the parts a palette sets, in the order they are chosen. pop: a part that stands out (the accent colours):
// at least `pop` colourfulness, and with shades it turns lighter or darker the other way from the walls.
export const PALETTE_ROLES = [
  { key: 'wall', dl: 0, dc: 1, hue: 0 },
  { key: 'ceiling', dl: 0.06, dc: 0.5, hue: 0 },
  { key: 'floor', dl: -0.1, dc: 0.6, hue: 0 },
  { key: 'aisle', dl: -0.2, dc: 0.6, hue: 2 },
  { key: 'pillar', dl: -0.12, dc: 0.9, hue: 0 },
  { key: 'base', dl: -0.18, dc: 0.8, hue: 0 },
  { key: 'skirting', dl: -0.18, dc: 0.8, hue: 0 },
  { key: 'frame', dl: -0.28, dc: 0.7, hue: 0 },
  { key: 'accent', dl: 0, dc: 1.4, hue: 1, pop: 0.1 },
  { key: 'slope', dl: 0, dc: 0.8, hue: 0 },
  { key: 'support', dl: -0.12, dc: 0.9, hue: 0 },
  { key: 'supportCap', dl: -0.25, dc: 0.8, hue: 1 },
  { key: 'subFloor', dl: -0.3, dc: 0.4, hue: 0 },
  { key: 'subWall', dl: -0.25, dc: 0.4, hue: 0 },
  { key: 'spire', dl: -0.05, dc: 1.4, hue: 2, pop: 0.1 },
  { key: 'stairs', like: 'floor' },
];
// the target colour of every part: { role: [L, a, b] }
export function paletteTargets(hex, scheme = 'shades', contrast = 'medium') {
  const base = lch(hexLab(hex)), k = CONTRASTS[contrast] ?? 1;
  const hues = (SCHEMES[scheme] || SCHEMES.shades).hues;
  const sign = base[0] < 0.4 ? -1 : 1;                // a dark start: details go lighter
  const out = {};
  for (const r of PALETTE_ROLES) {
    if (r.like) continue;
    let dl = r.dl * k * sign, C = base[1] * r.dc, h = base[2];
    const turn = hues[r.hue];
    if (r.hue && turn != null) h += turn * Math.PI / 180;
    if (r.pop && base[1] < 0.03) h = GREY_POP_H + (turn || 0) * Math.PI / 180;   // a grey has no hue of its own
    if (r.pop) {
      // stand out: more colourful, and lighter on dark walls or darker on pale ones (most of all with one hue)
      C = Math.max(C, r.pop);
      const one = hues.length === 1 || turn == null;
      dl = base[0] < 0.4 ? 0.3 * k : base[0] > 0.7 ? -(one ? 0.3 : 0.2) * k : (base[0] < 0.55 ? 1 : -1) * (one ? 0.25 : 0.15) * k;
    }
    out[r.key] = fromLch([Math.min(0.97, Math.max(0.08, base[0] + dl)), Math.min(0.3, C), h]);
  }
  for (const r of PALETTE_ROLES) if (r.like) out[r.key] = out[r.like];
  return out;
}
// a small seeded random number source (the same picks for the same seed)
function rng(seed) {
  let s = (seed | 0) || 1;
  return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
}
const isStairs = r => /stairs/i.test(`${r.id} ${r.label}`) && (r.meta | 0) === 0 && !(r.flags & F.approx) && r.tile >= 0;
// The blocks of a palette: { role: row } for each role in `roles` (default all), the nearest blocks
// passing the filters to each part's target. Parts are chosen in order, each leaning a little to the
// walls' own family (a palette of one material reads as one), and avoiding a block another part already
// has unless both want the same colour. Stairs come from the stair blocks, nearest the floor's colour.
// seed 0 takes the nearest block for every part; another seed picks at random among the few nearly as close,
// for Try other blocks. pins: { role: row } chosen by hand, kept as they are. contrast(row): how busy a
// texture is; big surfaces then lean to calm ones.
export function makePalette(hex, rows, { scheme = 'shades', contrast = 'medium', on = defaultFilters(), seed = 0, pins = {}, roles = null, busy = null } = {}) {
  const want = paletteTargets(hex, scheme, contrast);
  const pool = rows.filter(r => passes(r, on));
  const stairs = rows.filter(r => isStairs(r) && canMake(r));
  const rand = rng(seed * 7919 + 13);
  const out = {}, taken = new Map();
  const calm = new Set(['wall', 'floor', 'ceiling', 'aisle', 'slope']);
  for (const role of PALETTE_ROLES) {
    const key = role.key;
    if (roles && !roles.includes(key)) continue;
    if (pins[key]) { out[key] = pins[key]; taken.set(`${pins[key].id}:${pins[key].meta | 0}`, want[key]); continue; }
    const fam = out.wall ? out.wall.id : null;
    const cands = [];
    for (const r of key === 'stairs' ? stairs : pool) {
      let d = dist(want[key], labOf(r));
      if (d > 0.25) continue;
      const k = `${r.id}:${r.meta | 0}`;
      if (taken.has(k) && dist(taken.get(k), want[key]) > 0.03) d += 0.03;
      if (fam && r.id === fam) d -= 0.02;
      if (busy && calm.has(key)) d += 0.3 * (busy(r) || 0);
      cands.push({ r, d });
    }
    if (!cands.length) continue;
    cands.sort((a, b) => a.d - b.d);
    let pick = cands[0];
    if (seed) {
      const close = cands.filter(c => c.d <= cands[0].d + 0.03).slice(0, 5);
      pick = close[Math.floor(rand() * close.length)];
    }
    out[key] = pick.r;
    taken.set(`${pick.r.id}:${pick.r.meta | 0}`, want[key]);
  }
  return out;
}
// the far end of a gradient for a part of a palette: its block made clearly lighter or darker and turned a
// little toward the palette's accent, as the nearest block that is not the start
export function gradientEnd(start, accent, rows, { on = defaultFilters(), contrast = 'medium' } = {}) {
  const s = labOf(start), a = accent ? labOf(accent) : s, k = CONTRASTS[contrast] ?? 1;
  const L = Math.min(0.97, Math.max(0.08, s[0] + (s[0] > 0.55 ? -0.22 : 0.22) * k));
  const t = mix(s, a, 0.35);
  const res = nearest([L, t[1], t[2]], rows, 4, on).filter(n => !sameBlock(n.row, start));
  return res.length ? res[0].row : null;
}

// ---------------------------------------------------------------- stand-ins
// The kind of block a part needs, so a stand-in fits where the old block went: stairs for stairs, a fence
// for a fence, glass for glass, a light for a light.
export function blockKind(r) {
  const m = String(r.label).match(/\b(stairs|slab|fence|pane|wall|bars|carpet|door|trapdoor|button)\b/i);
  return [m ? m[1].toLowerCase() : r.flags & F.partial ? 'partial' : 'full', r.flags & F.transparent ? 'glass' : '', r.light ? 'lit' : ''].join('|');
}
// blocks that aren't really blocks to build with: invisible, liquid, unbreakable or admin-only
const TECHNICAL = /^(minecraft:(air|fire|portal|end_portal|end_portal_frame|water|lava|flowing_\w+|bedrock|command_block|mob_spawner|monster_egg|piston_\w+|lit_\w+)|etfuturum:(light|barrier|bubble_column|structure_\w+|lit_\w+))$/;
// natural blocks (moss, sand, leaves, coral, wool ...) stand in only for natural blocks
const NATURAL = /\b(moss|sand|gravel|dirt|leaves|coral|wool|sponge|grass|mycelium|podzol|snow|ice|hay|mushroom|geyser|turf)\b/i;
export const isNatural = r => NATURAL.test(r.label);
// A block the player can make to stand in for `row`: the nearest in colour of the same kind. Plain building
// blocks with a known colour first; failing those, any building block of the kind; failing that, one of
// another shape that is still glass for glass and a light for a light (a pane for glass, say). Of blocks
// about as close, one of the same group and look wins. Returns null when nothing fits.
export function standIn(row, rows) {
  const kind = blockKind(row), lab = labOf(row);
  const natural = NATURAL.test(row.label);
  const build = FILTERS.find(f => f.key === 'build').ok, plain = FILTERS.find(f => f.key === 'plain').ok;
  const tries = [
    r => blockKind(r) === kind && build(r) && plain(r) && (natural || !NATURAL.test(r.label)) && !(r.flags & F.approx) && r.tile >= 0 && !(r.flags & F.tileEntity) === !(row.flags & F.tileEntity),
    r => blockKind(r) === kind && build(r) && r.tile >= 0,
    r => blockKind(r).split('|').slice(1).join() === kind.split('|').slice(1).join() && build(r) && r.tile >= 0,
  ];
  for (const ok of tries) {
    let best = null, bd = Infinity;
    for (const r of rows) {
      if (!canMake(r) || sameBlock(r, row) || TECHNICAL.test(r.id) || !ok(r)) continue;
      // a little closer for the same group (stone for stone, wood for wood) and the same look on all sides
      const d = dist(lab, labOf(r)) + (r.group === row.group ? 0 : 0.02) + ((r.flags ^ row.flags) & F.sides ? 0.02 : 0);
      if (d < bd) { bd = d; best = r; }
    }
    if (best) return best;
  }
  return null;
}
