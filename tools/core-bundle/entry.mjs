// The planner core the in-game mod runs (MOD-PLAN.md §4): the website's own generator, bundled by build.mjs into
// one script with no imports that sets a global `PlannerCore`. It needs nothing from its host but a JavaScript
// engine: no browser, no Node, no file or network access. Settings go in and out as JSON text; a schematic comes
// out as bytes (Uint8Array, NBT before gzip: the host gzips it, as the page does).
//   PlannerCore.init(blocksJsonText)                    the block catalogue (docs/blocks.json); call once
//   PlannerCore.adopt(settingsJson)       -> JSON        a plan completed with the defaults and its theme's blocks
//   PlannerCore.link(settingsJson)        -> JSON        the plan as a share link holds it: only what differs from the defaults
//   PlannerCore.randomize(settingsJson, seed) -> { settings: JSON | null, tried, problems }
//   PlannerCore.generate(settingsJson)    -> { nbt, width, height, length, floorY, facing, warnings, problems }
//     floorY: the layer of the main floor (the layers below it are the basement); facing: the quarter turns applied
//   PlannerCore.form(settingsJson)        -> JSON        the settings controls for this plan, ready to draw: labels,
//     ranges, choices, help, which show, and their values (docs/js/settings.js form())
//   PlannerCore.set(settingsJson, key, valueJson) -> JSON | null   one control changed, as the page changes it
//     (null: not a value it takes); PlannerCore.lock(settingsJson, keysJson) -> JSON   padlocks toggled
//   PlannerCore.menus(settingsJson)       -> JSON        the picture menus of Plan, Details and Tiles (docs/js/menuform.js);
//     PlannerCore.pickMenu(settingsJson, opJson) -> JSON | null   a choice made in one: {key, value} or {mode}
//   PlannerCore.addOwn(settingsJson, key, file, base64, blocks, mtl) -> JSON { settings: JSON | null, note }   a schematic (its bytes,
//     unzipped) or 3D model read as a piece of the plan's own, and chosen for that setting; PlannerCore.dropOwn(settingsJson, id) -> JSON
//   PlannerCore.blocks(settingsJson)      -> JSON        the Blocks section for this plan, ready to draw: the theme and
//     its strip, every theme with the stage it needs, the shown parts in groups with their blocks (docs/js/parts.js)
//   PlannerCore.useTheme(settingsJson, name) -> JSON | null   a theme chosen; PlannerCore.setPart(settingsJson, key,
//     refJson) -> JSON | null   a part's block chosen ({id, meta, glow}); PlannerCore.adapt(settingsJson) ->
//     { settings: JSON, note }   Adapt to my tier
//   PlannerCore.pick(settingsJson, optsJson) -> JSON   the block picker's list: {mode: name|colour, q, group, hex,
//     on: {filter: bool}, limit} in; the rows with their stage and tags, the count line, the groups and filters out
//   generate(...).materials: JSON { total, stacks, rows: [{label, id, meta, item, count, stacks, tierName, above, note...}] }
//   generate(...).notes: [text] the notes under the results; .rooms: JSON the Rooms section (docs/js/rooms.js
//     roomsForm); .light: JSON { note, bars: [[height, percent, low]] } (docs/js/results.js)
//   PlannerCore.room(settingsJson, opJson) -> JSON | null   a change in the Rooms section (rooms.js
//     changeRooms)
//   PlannerCore.gradient(settingsJson, gdJson, opJson) -> JSON { gd, view }   the gradient maker: {open: part} starts,
//     then each change sends gd back; applyGradient(settingsJson, gdJson), removeGradient(settingsJson, key) -> JSON
//   PlannerCore.palette(settingsJson, pgJson, opJson) -> JSON { pg, view }   the palette generator, the same way;
//     applyPalette(settingsJson, pgJson) -> JSON
//   PlannerCore.keys() -> JSON [names]   every setting a plan can hold (others: a plan from a newer planner)
//   PlannerCore.themes() -> [names], PlannerCore.version
import { catalogFrom, compute, randomBase } from '../../docs/js/pipeline.js';
import { DEFAULT, presets, adoptSettings, forLink, PLAN_KEYS } from '../../docs/js/themes.js';
import { problems as checkProblems } from '../../docs/js/check.js';
import { turnModel } from '../../docs/js/turn.js';
import { schematicNBT } from '../../docs/js/schematic.js';
import { form as formOf, setSetting, toggleLocks } from '../../docs/js/settings.js';
import { blocksForm, useTheme as themeOn, setPart as partOn, adaptTheme, materialRows, pickForm } from '../../docs/js/parts.js';
import { menuForm, menuPick } from '../../docs/js/menuform.js';
import { readOwn, readNote } from '../../docs/js/readschematic.js';
import { addPiece, dropPiece, ownKeyOf, piecePicture } from '../../docs/js/ownpieces.js';
import { ownInk } from '../../docs/js/pipeline.js';
import { roomsForm, changeRooms } from '../../docs/js/rooms.js';
import { resultNotes, lightLevels } from '../../docs/js/results.js';
import * as G from '../../docs/js/gradients.js';
import { GRADIENT_PARTS, GRADIENT_DIRS } from '../../docs/js/build.js';
import { FILTERS, SCHEMES, setProgress } from '../../docs/js/colour.js';
import { blockInfo, progressIndex } from '../../docs/js/pipeline.js';
import TILE_CONTRAST from './gen/contrast.js';

let CAT = null;
const cat = () => { if (!CAT) throw new Error('PlannerCore.init(blocks.json) first'); return CAT; };
const parse = text => (text == null || text === '' ? {} : JSON.parse(text));

// the same numbers the page's Math.random would give, from a seed the host picks
function lcg(seed) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
}

export const version = __PLANNER_VERSION__;

export function init(blocksJsonText) { CAT = catalogFrom(JSON.parse(blocksJsonText)); return CAT.rows.length; }
export const themes = () => Object.keys(presets(cat()));
export const defaults = () => JSON.stringify(adoptSettings(DEFAULT(), cat()));
// every setting a plan of this planner can hold (a plan with others is from a newer planner)
export const keys = () => JSON.stringify(PLAN_KEYS());
// the plan as a share link holds it, only what differs from the defaults (adopt makes it whole again)
export const link = settingsJson => JSON.stringify(forLink(adoptSettings(parse(settingsJson), cat()), cat()));
export const adopt = settingsJson => JSON.stringify(adoptSettings(parse(settingsJson), cat()));
export function set(settingsJson, key, valueJson) {
  const S = parse(settingsJson);
  return setSetting(S, key, JSON.parse(valueJson)) ? JSON.stringify(S) : null;
}
export function lock(settingsJson, keysJson) {
  const S = parse(settingsJson);
  toggleLocks(S, JSON.parse(keysJson));
  return JSON.stringify(S);
}
export const form = settingsJson => JSON.stringify(formOf(adoptSettings(parse(settingsJson), cat()), cat().tiers));

// (with the plan's own pieces, when it has any: { id, key, name, w, h, colours: ['rrggbb'], dots: a character for each point of its picture, its
// colour's number from '0', a space where there is nothing })
const OWN_W = 96, OWN_H = 64, ownPictures = new Map();
function ownPicture(p) {
  if (!ownPictures.has(p.id)) {
    const colours = [], dots = piecePicture(p, q => ownInk(cat(), q.slice(1)).color, OWN_W, OWN_H).map(c => { if (!c) return ' '; let i = colours.indexOf(c); if (i < 0) i = colours.push(c) - 1; return String.fromCharCode(48 + i); }).join('');
    if (ownPictures.size > 40) ownPictures.clear();
    ownPictures.set(p.id, { w: OWN_W, h: OWN_H, colours, dots });
  }
  return ownPictures.get(p.id);
}
export function menus(settingsJson) {
  const S = adoptSettings(parse(settingsJson), cat()), m = menuForm(S);
  if (S.ownPieces.length) m.own = S.ownPieces.map(p => ({ id: p.id, key: ownKeyOf(p), name: p.name, ...ownPicture(p) }));
  return JSON.stringify(m);
}
function bytesOf(base64) {
  const n = base64.replace(/=+$/, '').length, out = new Uint8Array(Math.floor(n * 3 / 4)), of = c => c > 96 ? c - 71 : c > 64 ? c - 65 : c > 47 ? c + 4 : c === 43 ? 62 : 63;
  for (let i = 0, o = 0, held = 0, bits = 0; i < n; i++) { held = held << 6 | of(base64.charCodeAt(i)); bits += 6; if (bits >= 8) { bits -= 8; out[o++] = held >> bits; held &= (1 << bits) - 1; } }
  return out;
}
export function addOwn(settingsJson, key, file, base64, blocks, mtl) {
  const S = adoptSettings(parse(settingsJson), cat());
  try {
    const r = readOwn(bytesOf(base64), file, cat(), blocks, mtl || undefined), wrong = addPiece(S, r.piece);
    if (wrong) return JSON.stringify({ settings: null, note: wrong });
    return JSON.stringify({ settings: menuPick(S, { key, value: ownKeyOf(r.piece) }) ? JSON.stringify(S) : null, note: readNote(r) + (/\.obj$/i.test(file) && !mtl ? ' For its colours, put its .mtl file beside it.' : '') });
  } catch (e) { return JSON.stringify({ settings: null, note: String(e.message) }); }
}
export function dropOwn(settingsJson, id) { const S = adoptSettings(parse(settingsJson), cat()); dropPiece(S, id); return JSON.stringify(S); }
export function pickMenu(settingsJson, opJson) {
  const S = adoptSettings(parse(settingsJson), cat());
  return menuPick(S, parse(opJson)) ? JSON.stringify(S) : null;
}

// how busy a block's texture is (the page reads it from its texture atlas; the same numbers, from build.mjs)
const busy = r => (r && r.tile >= 0 ? TILE_CONTRAST[r.tile] || 0 : 0);
// a block as the mod draws it
const shown = r => { const i = r && blockInfo(cat(), r); return i ? { id: i.id, meta: i.meta | 0, glow: !!i.glow, label: i.label, color: i.color } : null; };

export function blocks(settingsJson) {
  const S = adoptSettings(parse(settingsJson), cat()), f = blocksForm(S, cat());
  // each part's gradients, as the page offers them under the part
  for (const g of f.groups) for (const p of g.parts) p.gradients = G.gradientsOf(S, p.key).map(gp => {
    const line = G.gradientLine(S, gp), gr = S.gradients[gp.key];
    return { key: gp.key, ...line, steps: gr ? gr.steps.map(shown) : [] };
  });
  return JSON.stringify(f);
}
export function useTheme(settingsJson, name) {
  const S = adoptSettings(parse(settingsJson), cat());
  return themeOn(S, name, cat()) ? JSON.stringify(S) : null;
}
export function setPart(settingsJson, key, refJson) {
  const S = adoptSettings(parse(settingsJson), cat());
  return partOn(S, key, JSON.parse(refJson)) ? JSON.stringify(S) : null;
}
export function pick(settingsJson, optsJson) {
  const S = adoptSettings(parse(settingsJson), cat());
  return JSON.stringify(pickForm(S, cat(), parse(optsJson)));
}
export function adapt(settingsJson) {
  const S = adoptSettings(parse(settingsJson), cat());
  const { note } = adaptTheme(S, cat());
  return { settings: JSON.stringify(S), note };
}

// the Rooms section's changes: op as rooms.js changeRooms() takes it
export function room(settingsJson, opJson) {
  const S = adoptSettings(parse(settingsJson), cat());
  return changeRooms(S, parse(opJson)) ? JSON.stringify(S) : null;
}

// the filters a gradient or palette offers (the page leaves out "I can make it" when no progress is set)
const filtersFor = (S, extra = []) => [...FILTERS, ...extra].filter(f => f.key !== 'tier' || progressIndex(S, cat()) >= 0).map(f => ({ key: f.key, label: f.label, hint: f.hint }));

// The gradient maker: the mod keeps what is being edited (gd) and sends it back with each change, as the page
// keeps it while its window is open. op: {open: part} to start, or one of {n}, {stop: i, ref}, {remove: i},
// {middle: true}, {pin: k, ref}, {filter: key, on}, {dir}, {blend}. Gives {gd, view}: the view ready to draw.
export function gradient(settingsJson, gdJson, opJson) {
  const S = adoptSettings(parse(settingsJson), cat()), op = parse(opJson);
  setProgress(progressIndex(S, cat()));
  let gd;
  if (op.open) {
    const part = GRADIENT_PARTS.find(p => p.key === op.open);
    if (!part) return null;
    gd = G.openGradient(S, cat(), part);
  } else {
    const g = parse(gdJson);
    gd = { ...g, part: GRADIENT_PARTS.find(p => p.key === g.part) };
    if (!gd.part) return null;
    G.resolveGradient(cat(), gd, busy);                     // the steps as they were, for a middle block
    if (op.n != null) G.setGradientSteps(gd, op.n);
    else if (op.stop != null && op.ref?.id) G.setGradientStop(gd, op.stop | 0, op.ref);
    else if (op.remove != null) G.removeGradientStop(gd, op.remove | 0);
    else if (op.middle) G.addGradientMiddle(gd);
    else if (op.pin != null && op.ref?.id) G.pinGradientStep(gd, op.pin | 0, op.ref);
    else if (op.filter) G.setGradientFilter(gd, op.filter, op.on);
    else if (op.dir && gd.part.dirs.includes(op.dir)) gd.dir = op.dir;
    else if (op.blend && G.BLENDS[op.blend]) gd.blend = op.blend;
  }
  G.resolveGradient(cat(), gd, busy);
  const { part, steps, ...keep } = gd;
  const last = gd.stops.length - 1;
  return JSON.stringify({
    gd: { ...keep, part: part.key },
    view: {
      title: `Gradient for: ${part.label}`, hint: part.hint + '.', had: gd.had, n: gd.n, dir: gd.dir, blend: gd.blend, flat: !!part.flat,
      dirs: part.dirs.map(d => [d, GRADIENT_DIRS[d]]), blends: Object.entries(G.BLENDS),
      stops: gd.stops.map((r, i) => ({ block: shown(r), role: i === 0 ? 'Start' : i === last ? 'End' : 'Middle' })), canAdd: gd.stops.length < 4,
      steps: steps.map((r, k) => ({ ...shown(r), pinned: !!gd.pins[k] })),
      filters: filtersFor(S, [G.FAMILY]), on: gd.on, preview: G.gradientPreview(gd, S.seed),
    },
  });
}
export function applyGradient(settingsJson, gdJson) {
  const S = adoptSettings(parse(settingsJson), cat()), g = parse(gdJson);
  const gd = { ...g, part: GRADIENT_PARTS.find(p => p.key === g.part) };
  if (!gd.part) return null;
  G.resolveGradient(cat(), gd, busy);
  G.applyGradient(S, gd);
  return JSON.stringify(S);
}
export function removeGradient(settingsJson, key) {
  const S = adoptSettings(parse(settingsJson), cat());
  G.removeGradient(S, key);
  return JSON.stringify(S);
}

// The palette generator, kept the same way: op {open: true}, or one of {hex}, {scheme}, {contrast}, {shuffle},
// {from: ref} (start from a block), {pin: part, ref}, {part} (tick or untick), {gradient: key}, {filter, on}.
const pgIn = (S, j) => { const p = parse(j); return { ...p, skip: new Set(p.skip || []), grads: new Set(p.grads || []),
  pins: Object.fromEntries(Object.entries(p.pins || {}).map(([k, r]) => [k, blockInfo(cat(), r)]).filter(([, r]) => r)) }; };
const pgOut = pg => ({ hex: pg.hex, scheme: pg.scheme, contrast: pg.contrast, on: pg.on, seed: pg.seed, skip: [...pg.skip], grads: [...pg.grads],
  pins: Object.fromEntries(Object.entries(pg.pins).map(([k, r]) => [k, { id: r.id, meta: r.meta | 0 }])) });
export function palette(settingsJson, pgJson, opJson) {
  const S = adoptSettings(parse(settingsJson), cat()), op = parse(opJson);
  setProgress(progressIndex(S, cat()));
  const pg = op.open ? G.openPalette(S, cat()) : pgIn(S, pgJson);
  if (op.hex != null) G.setPaletteHex(pg, op.hex);
  else if (op.scheme) G.setPaletteScheme(pg, op.scheme);
  else if (op.contrast && ['soft', 'medium', 'strong'].includes(op.contrast)) G.setPaletteContrast(pg, op.contrast);
  else if (op.shuffle) G.shufflePalette(pg);
  else if (op.from?.id) G.paletteFromBlock(cat(), pg, op.from);
  else if (op.pin && op.ref?.id) G.pinPalettePart(cat(), pg, op.pin, op.ref);
  else if (op.part) G.togglePalettePart(pg, op.part);
  else if (op.gradient) G.togglePaletteGradient(pg, op.gradient);
  else if (op.filter) G.setPaletteFilter(pg, op.filter, op.on);
  G.resolvePalette(cat(), pg, busy);
  const rows = G.paletteRows(S, cat(), pg), pv = G.palettePreview(S, cat(), pg);
  return JSON.stringify({
    pg: pgOut(pg),
    view: {
      hex: pg.hex, scheme: pg.scheme, contrast: pg.contrast, on: pg.on, apply: G.paletteApplyLabel(S),
      schemes: Object.entries(SCHEMES).map(([k, o]) => ({ key: k, label: o.label, hint: o.hint })), filters: filtersFor(S),
      parts: rows.parts.map(r => ({ ...r, block: shown(r.block) })), grads: rows.grads.map(g => ({ ...g, steps: g.steps.map(shown) })),
      preview: { cells: pv.cells.map(row => row.map(b => (b ? b.color : null))), door: pv.door },
    },
  });
}
export function applyPalette(settingsJson, pgJson) {
  const S = adoptSettings(parse(settingsJson), cat()), pg = pgIn(S, pgJson);
  setProgress(progressIndex(S, cat()));
  G.resolvePalette(cat(), pg, busy);
  G.applyPalette(S, pg);
  return JSON.stringify(S);
}

// what the page's Randomize button does, from the current settings (locks kept)
export function randomize(settingsJson, seed) {
  const g = randomBase(adoptSettings(parse(settingsJson), cat()), cat(), lcg(seed));
  return { settings: g.S ? JSON.stringify(g.S) : null, tried: g.tried, problems: g.S ? [] : g.last };
}

// the base for a plan, turned to its facing, as the page's .schematic download writes it
export function generate(settingsJson) {
  const S = adoptSettings(parse(settingsJson), cat());
  const r = compute(S, cat());
  const model = turnModel(r.model, S.facing & 3);
  const nbt = schematicNBT(model);
  return {
    nbt, width: model.W, height: model.H, length: model.L, floorY: model.floorY | 0, facing: S.facing & 3,
    warnings: [...(r.model.warnings || [])], materials: JSON.stringify(materialRows(r.model, S, cat())),
    notes: resultNotes(S, cat(), r), rooms: JSON.stringify(roomsForm(S, cat(), r.plan, r.model.storeys)), light: JSON.stringify(lightLevels(r.stats)),
    problems: checkProblems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }),
  };
}
