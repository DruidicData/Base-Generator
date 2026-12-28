// The gradient maker and the palette generator as data, for the page and the in-game mod (MOD-PLAN.md phase 5).
// The page keeps what is being edited in an object (gd for a gradient, pg for a palette) and draws it; these
// functions make the object, work out its blocks, change it the way the page's controls do, and apply it to a
// plan. busy(row) is how busy a block's texture is (colour.js tileContrast): the page reads it from its texture
// atlas, the core from a table made from the same image; null when there is none.
import { GRADIENT_PARTS, GRADIENT_DIRS, gradientStep, ROLES } from './build.js';
import { isNatural, gradient, nearest, hexLab, defaultFilters, makePalette, gradientEnd, PALETTE_ROLES, SCHEMES } from './colour.js';
import { blockInfo, B } from './pipeline.js';
import { roleShown, gradientShown, unsetText } from './parts.js';

export const BLENDS = { bands: 'Bands', dither: 'Dither', noise: 'Noise', waves: 'Waves', patches: 'Patches' };
// the gradient's extra filter: other variants of the chosen blocks only
export const FAMILY = { key: 'family', label: 'Same families only', hint: 'Only other variants of the chosen blocks: concrete stays concrete, planks stay planks' };
const ref = r => ({ id: r.id, meta: r.meta | 0 });
const partOf = key => GRADIENT_PARTS.find(p => p.key === key);

// ---------------------------------------------------------------- gradients
// a gradient's button under a part: its name and a line about it
export function gradientLine(S, p) {
  const g = S.gradients[p.key];
  return g ? { title: `${p.label} gradient`, sub: `${g.steps.length} steps · ${GRADIENT_DIRS[g.dir] || ''} · ${BLENDS[g.blend] || 'Bands'}`, on: true }
    : { title: `Add gradient: ${p.label.toLowerCase()}…`, sub: 'Blend from this block to another', on: false };
}
// the gradients a part's block can have, for the current settings
export const gradientsOf = (S, roleKey) => GRADIENT_PARTS.filter(p => p.role === roleKey && gradientShown(S, p));

// a second block to start from: the plain block's colour made much lighter or darker, as the nearest real
// block of the same kind (a full, plain block)
export function suggestEnd(cat, r0) {
  const r = blockInfo(cat, r0);
  const lab = hexLab(r ? r.color : '888888');
  const want = [lab[0] > 0.6 ? lab[0] - 0.35 : lab[0] + 0.35, lab[1], lab[2]];
  const near = nearest(want, r && isNatural(r) ? cat.rows : cat.rows.filter(q => !isNatural(q)), 1, defaultFilters());
  return near.length ? { id: near[0].row.id, meta: near[0].row.meta } : { id: 'etfuturum:concrete', meta: 15 };
}
// the gradient being edited for a part: the plan's own, or a new one from the part's block to a suggested end
export function openGradient(S, cat, part) {
  const g = S.gradients[part.key];
  const plain = S.palette[part.role] || B('etfuturum:concrete', 0);
  const gd = g ? { part, stops: g.stops.map(x => ({ ...x })), n: g.steps.length, dir: g.dir, blend: g.blend || 'bands', on: { ...defaultFilters(), ...(g.on || {}) }, pins: { ...(g.pins || {}) }, had: true }
    : { part, stops: [{ id: plain.id, meta: plain.meta | 0 }, suggestEnd(cat, plain)], n: 6, dir: part.dirs[0], blend: 'bands', on: defaultFilters(), pins: {}, had: false };
  gd.on.family = g ? !!g.on?.family : false;
  return gd;
}
// its steps: blended through the stops, with the steps picked by hand kept
export function resolveGradient(cat, gd, busy) {
  const steps = gradient(gd.stops.map(r => blockInfo(cat, r)), gd.n, cat.rows, { on: gd.on, family: !!gd.on.family, contrast: busy });
  for (const [k, r] of Object.entries(gd.pins)) if (+k < steps.length) steps[+k] = blockInfo(cat, r);
  gd.steps = steps;
  return gd;
}
// the changes the gradient maker's controls make (then resolve it again)
export const setGradientSteps = (gd, v) => { gd.n = Math.max(2, Math.min(16, v | 0 || 2)); };
export const setGradientStop = (gd, i, r) => { gd.stops[i] = ref(r); gd.pins = {}; };
export const removeGradientStop = (gd, i) => { if (gd.stops.length > 2) gd.stops.splice(i, 1); gd.pins = {}; };
export function addGradientMiddle(gd) {
  if (gd.stops.length >= 4) return;
  const mid = gd.steps[Math.floor(gd.steps.length / 2)];      // the step nearest the middle, as the new middle block
  gd.stops.splice(gd.stops.length - 1, 0, ref(mid));
  gd.n = Math.max(gd.n, gd.stops.length + 1);
  gd.pins = {};
}
export const pinGradientStep = (gd, k, r) => { gd.pins[k] = ref(r); };
export const setGradientFilter = (gd, key, on) => { gd.on[key] = !!on; gd.pins = {}; };
// Apply: the plan takes the gradient; Remove: the part goes back to its plain block
export function applyGradient(S, gd) {
  S.gradients = { ...S.gradients, [gd.part.key]: { stops: gd.stops.map(ref), steps: gd.steps.map(ref), dir: gd.dir, blend: gd.blend, on: { ...gd.on }, pins: { ...gd.pins } } };
}
export function removeGradient(S, key) { const g = { ...S.gradients }; delete g[key]; S.gradients = g; }
// the preview: a wall face (upright parts) or a floor seen from above (flat ones), C x R cells from the top row
// down, each the index of its step; bars: rows of the sketch that mark a floor between storeys
export function gradientPreview(gd, seed, C = 40, R = 16) {
  const n = gd.steps.length, flat = !!gd.part.flat, dir = gd.dir, cells = [];
  for (let r = 0; r < R; r++) {
    const row = [];
    for (let c = 0; c < C; c++) {
      const y = R - 1 - r;                                   // rows from the bottom up
      let t;
      if (dir === 'across') t = c / (C - 1);
      else if (dir === 'along') t = r / (R - 1);
      else if (dir === 'out') t = Math.min(1, Math.hypot(c - (C - 1) / 2, (r - (R - 1) / 2) * (flat ? 1 : 1)) / Math.hypot((C - 1) / 2, (R - 1) / 2));
      else if (dir === 'floor') t = Math.min(2, Math.floor(y / (R / 3))) / 2;
      else if (dir === 'storey') t = (y % (R / 2)) / (R / 2 - 1);
      else t = y / (R - 1);
      row.push(gradientStep(Math.min(1, t), n, gd.blend, c, y, flat ? r : 0, flat, seed | 0));
    }
    cells.push(row);
  }
  const bars = flat ? [] : dir === 'storey' ? [1 / 2] : dir === 'floor' ? [1 - 1 / 3, 1 - 2 / 3] : [];
  return { cells, bars };
}

// ---------------------------------------------------------------- the palette generator
// One colour and a scheme give a block for every structural part (makePalette in colour.js), applied to the
// selected theme: ticked parts take the new blocks, the theme's lights, glass, railings and ground stay. Parts
// that take gradients can get one from their new block toward the accent. S.paletteGen keeps the last choices.
const roleOf = k => ROLES.find(r => r.key === k);
export const themeName = S => S.preset || S.paletteFrom || null;
export const paletteApplyLabel = S => themeName(S) ? `Apply to ${themeName(S)}` : 'Apply to the blocks';
export function openPalette(S, cat) {
  const last = S.paletteGen || {};
  const wall = blockInfo(cat, S.palette.wall);
  const pg = {
    hex: last.hex || (wall ? wall.color : 'e4eaeb'), scheme: last.scheme || 'shades', contrast: last.contrast || 'medium',
    on: { ...defaultFilters(), same: true, build: true, ...(last.on || {}) }, seed: 0, pins: {},
    skip: new Set(last.skip || []), grads: new Set(last.grads || []),
  };
  for (const [k, r0] of Object.entries(last.pins || {})) { const r = blockInfo(cat, r0); if (r) pg.pins[k] = r; }
  return pg;
}
// a new start colour (as the hex box or the colour well takes it): false when it isn't one; a different colour
// drops the blocks picked by hand
export function setPaletteHex(pg, h) {
  h = String(h).replace('#', '').toLowerCase();
  if (!/^[0-9a-f]{6}$/.test(h)) return false;
  if (h !== pg.hex) { pg.pins = {}; pg.seed = 0; }
  pg.hex = h;
  return true;
}
export const setPaletteScheme = (pg, v) => { if (SCHEMES[v]) { pg.scheme = v; pg.pins = {}; pg.seed = 0; } };
export const setPaletteContrast = (pg, v) => { pg.contrast = v; pg.seed = 0; };
export const shufflePalette = pg => { pg.seed = (pg.seed + 1) % 9973 || 1; };
// Start from a block: its colour, and that block for the walls
export function paletteFromBlock(cat, pg, r0) {
  const r = blockInfo(cat, r0); if (!r) return;
  pg.hex = r.color.toLowerCase(); pg.pins = { wall: r }; pg.seed = 0; pg.skip.delete('wall');
}
export function pinPalettePart(cat, pg, key, r0) { const r = blockInfo(cat, r0); if (!r) return; pg.pins[key] = r; pg.skip.delete(key); }
export const togglePalettePart = (pg, key) => { pg.skip.has(key) ? pg.skip.delete(key) : pg.skip.add(key); };
export const togglePaletteGradient = (pg, key) => { pg.grads.has(key) ? pg.grads.delete(key) : pg.grads.add(key); };
export const setPaletteFilter = (pg, key, on) => { pg.on[key] = !!on; };
// its blocks: one per part, and each gradient from the part's new block toward the accent
export function resolvePalette(cat, pg, busy) {
  pg.res = makePalette(pg.hex, cat.rows, { scheme: pg.scheme, contrast: pg.contrast, on: pg.on, seed: pg.seed, pins: pg.pins, busy });
  pg.gsteps = {};
  for (const p of GRADIENT_PARTS) {
    const start = pg.res[p.role];
    if (!start) continue;
    const end = gradientEnd(start, pg.res.accent, cat.rows, { on: pg.on, contrast: pg.contrast });
    if (end) pg.gsteps[p.key] = gradient([start, end], 6, cat.rows, { on: pg.on, contrast: busy });
  }
  return pg;
}
// the parts and gradients as the generator lists them: [{key, label, on, can, block, text, picked}] and
// [{key, label, hint, on, steps, text}]
export function paletteRows(S, cat, pg) {
  const parts = [], grads = [];
  for (const pr of PALETTE_ROLES) {
    const role = roleOf(pr.key);
    if (!role || !roleShown(S, role)) continue;
    const r = pg.res[pr.key], on = !pg.skip.has(pr.key) && !!r;
    const shown = on ? r : blockInfo(cat, S.palette[pr.key]);
    parts.push({ key: pr.key, label: role.label, on, can: !!r, block: on ? r : blockInfo(cat, S.palette[pr.key] || null),
      text: shown ? shown.label : (pr.key === 'spire' ? unsetText(S, roleOf('spire')) : 'No close block'), picked: on && !!pg.pins[pr.key] });
  }
  for (const p of GRADIENT_PARTS) {
    if (!gradientShown(S, p) || pg.skip.has(p.role) || !pg.gsteps[p.key]) continue;
    const on = pg.grads.has(p.key), st = pg.gsteps[p.key];
    grads.push({ key: p.key, label: p.label, hint: p.hint, on, steps: st, text: on ? `${st[0].label} → ${st[st.length - 1].label}` : 'No gradient' });
  }
  return { parts, grads };
}
// the preview: a wall of two storeys seen from outside, with a doorway, pillars, the accent band, the floor in
// front and the roof on top, in the blocks each part will have: C x R cells from the top row down (null: empty),
// and the doorway's cells as [column, row, width, height]
export function palettePreview(S, cat, pg, C = 40, R = 20) {
  const blockOf = k => !pg.skip.has(k) && pg.res[k] ? pg.res[k] : blockInfo(cat, S.palette[k]);
  const grad = (part, t, c, y) => {
    const st = pg.gsteps[part];
    if (!pg.grads.has(part) || !st || pg.skip.has(partOf(part).role)) return null;
    return st[gradientStep(t, st.length, 'bands', c, y, 0, false, S.seed | 0)];
  };
  const H = 7, cells = [];                                         // storey height in the sketch
  for (let r = 0; r < R; r++) {
    const row = [];
    for (let c = 0; c < C; c++) {
      const y = R - 1 - r;                                         // rows from the bottom up
      let b = null;
      if (y < 3) b = c % 10 >= 4 && c % 10 < 6 ? blockOf('aisle') : grad('floor', Math.abs(c - C / 2) / (C / 2), c, y) || blockOf('floor');
      else {
        const w = y - 3, s = Math.floor(w / H), k = w % H;          // storey and height in it
        if (s > 1) b = w === 2 * H ? blockOf('base') : y === R - 1 ? blockOf('ceiling') : null;
        else if (c < 2 || c > C - 3 || (c >= 18 && c <= 21 && s === 1)) b = blockOf('pillar');
        else if (s === 0 && c >= 17 && c <= 22 && k <= 4) b = c === 17 || c === 22 || k === 4 ? blockOf('frame') : null;
        else if (k === 0) b = blockOf('base');
        else if (k === 1) b = blockOf('skirting');
        else if (k === 4) b = blockOf('accent');
        else b = grad('wall', (k - 1) / (H - 2), c, y) || blockOf('wall');
      }
      row.push(b || null);
    }
    cells.push(row);
  }
  return { cells, door: [18, R - 7, 4, 4] };
}
// Apply: the ticked parts take their new blocks (glow off), their gradients are made or dropped, and the plan
// remembers the generator's choices; the plan no longer follows a theme
export function applyPalette(S, pg) {
  const pal = { ...S.palette }, grads = { ...S.gradients };
  const set = new Set();
  for (const pr of PALETTE_ROLES) {
    const r = pg.res[pr.key];
    if (!r || pg.skip.has(pr.key)) continue;
    if (pr.key === 'spire' && !roleShown(S, roleOf('spire'))) continue;   // unset spires follow each room's accent
    pal[pr.key] = { ...ref(r), glow: false }; set.add(pr.key);
  }
  // gradients on the recoloured parts: the ticked ones made, the others dropped (they were the old blocks)
  for (const p of GRADIENT_PARTS) {
    if (!set.has(p.role)) continue;
    const st = pg.gsteps[p.key];
    if (pg.grads.has(p.key) && st && gradientShown(S, p)) grads[p.key] = { stops: [ref(st[0]), ref(st[st.length - 1])], steps: st.map(ref), dir: p.dirs[0], blend: 'bands', on: { ...pg.on }, pins: {} };
    else delete grads[p.key];
  }
  S.paletteFrom = themeName(S);
  S.palette = pal; S.gradients = grads; S.preset = null;
  S.paletteGen = { hex: pg.hex, scheme: pg.scheme, contrast: pg.contrast, on: { ...pg.on }, skip: [...pg.skip], grads: [...pg.grads],
    pins: Object.fromEntries(Object.entries(pg.pins).map(([k, r]) => [k, ref(r)])) };
}
