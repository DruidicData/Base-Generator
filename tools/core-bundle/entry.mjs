// The planner core the in-game mod runs (MOD-PLAN.md §4): the website's own generator, bundled by build.mjs into
// one script with no imports that sets a global `PlannerCore`. It needs nothing from its host but a JavaScript
// engine: no browser, no Node, no file or network access. Settings go in and out as JSON text; a schematic comes
// out as bytes (Uint8Array, NBT before gzip: the host gzips it, as the page does).
//   PlannerCore.init(blocksJsonText)                    the block catalogue (docs/blocks.json); call once
//   PlannerCore.adopt(settingsJson)       -> JSON        a plan completed with the defaults and its theme's blocks
//   PlannerCore.randomize(settingsJson, seed) -> { settings: JSON | null, tried, problems }
//   PlannerCore.generate(settingsJson)    -> { nbt, width, height, length, floorY, facing, warnings, problems }
//     floorY: the layer of the main floor (the layers below it are the basement); facing: the quarter turns applied
//   PlannerCore.form(settingsJson)        -> JSON        the settings controls for this plan, ready to draw: labels,
//     ranges, choices, help, which show, and their values (docs/js/settings.js form())
//   PlannerCore.set(settingsJson, key, valueJson) -> JSON | null   one control changed, as the page changes it
//     (null: not a value it takes); PlannerCore.lock(settingsJson, keysJson) -> JSON   padlocks toggled
//   PlannerCore.blocks(settingsJson)      -> JSON        the Blocks section for this plan, ready to draw: the theme and
//     its strip, every theme with the stage it needs, the shown parts in groups with their blocks (docs/js/parts.js)
//   PlannerCore.useTheme(settingsJson, name) -> JSON | null   a theme chosen; PlannerCore.setPart(settingsJson, key,
//     refJson) -> JSON | null   a part's block chosen ({id, meta, glow}); PlannerCore.adapt(settingsJson) ->
//     { settings: JSON, note }   Adapt to my tier
//   PlannerCore.pick(settingsJson, optsJson) -> JSON   the block picker's list: {mode: name|colour, q, group, hex,
//     on: {filter: bool}, limit} in; the rows with their stage and tags, the count line, the groups and filters out
//   generate(...).materials: JSON { total, stacks, rows: [{label, id, meta, item, count, stacks, tierName, above, note...}] }
//   PlannerCore.themes() -> [names], PlannerCore.version
import { catalogFrom, compute, randomBase } from '../../docs/js/pipeline.js';
import { DEFAULT, presets, adoptSettings } from '../../docs/js/themes.js';
import { problems as checkProblems } from '../../docs/js/check.js';
import { turnModel } from '../../docs/js/turn.js';
import { schematicNBT } from '../../docs/js/schematic.js';
import { form as formOf, setSetting, toggleLocks } from '../../docs/js/settings.js';
import { blocksForm, useTheme as themeOn, setPart as partOn, adaptTheme, materialRows, pickForm } from '../../docs/js/parts.js';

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

export const blocks = settingsJson => JSON.stringify(blocksForm(adoptSettings(parse(settingsJson), cat()), cat()));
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
    problems: checkProblems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }),
  };
}
