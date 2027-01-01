// A random mix of settings for the odd-things test: what Randomize picks, then many of the menu's own settings set to any of
// their choices, so options meet that Randomize would keep apart. The same number always gives the same mix.
import { PANELS } from '../../docs/js/settings.js';
import { randomSettings } from '../../docs/js/randomize.js';
import { DEFAULT, presets } from '../../docs/js/themes.js';
import { STYLES } from '../../docs/js/layout.js';

import { randomBase } from '../../docs/js/pipeline.js';
import { withDetails } from '../../docs/js/themesets.js';

export const rng = seed => { let s = (seed * 2654435761) | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// (left to Randomize: sizes that belong together, and what only matters to the block list)
const LEAVE = new Set(['width', 'length', 'rooms', 'seed', 'roomH', 'hubH', 'corrH', 'doorH', 'storeyH', 'floors', 'progress', 'detailLimit', 'fineDetail', 'basementH', 'serviceH', 'tombLevels', 'noLights', 'autoLight', 'style']);
// (selects added since the numbered bases in the tests were found: drawn by themselves, so those numbers still give the same bases)
const NEWER = new Set(['furnitureLook', 'frameSpacing', 'machineRows', 'galleries', 'loadingDock', 'hallRoof', 'hallTrusses', 'hallPiers', 'chimneys', 'chimneyLook', 'stairTowerLook', 'hallWalks', 'hallPits', 'hallCrane', 'grandFeature', 'factoryPlan', 'conveyorBridge', 'walkways', 'raisedRoofs', 'roofChimneys', 'wallPiers', 'yardPieces', 'surround', 'roofSign', 'catwalkLook', 'floorMarks', 'railSiding', 'controlRoom']);
// (and choices added since to older selects, the same)
const LATER = { windowFrames: ['sash', 'sasharch'], pillarCarve: ['rivets'], wallPanels: ['rust'], doorLook: ['riveted', 'striped'],
  centerpiece: ['mix-works', 'ladle', 'hammer', 'furnace', 'turbine', 'press', 'still'], monument: ['ladle', 'hammer', 'furnace', 'turbine', 'press', 'still'] };
export const ITEMS = PANELS.flatMap(p => p.groups.flatMap(g => (g.items || []).map(i => ({ ...i, panel: p.key })))).filter(i => i.key && !LEAVE.has(i.key) && ['select', 'check', 'range'].includes(i.type) && (i.type !== 'select' || i.options));

// Press number n of the Randomize button itself, with the fine detail switch on; one in four with a monument in a grand hall. Full size
export function pressOf(n, cat, only = {}) {
  const lock = [], S = { ...DEFAULT(), fineDetail: 'tiles', detailSet: 'theme' }; S.palette = { ...presets(cat)[S.preset] };
  if (only.style) { S.style = only.style; lock.push('style'); }
  if (only.mirror) S[only.mirror === 'both' ? 'symmetric' : 'mirror'] = true;
  if (n % 4 === 0) { S.monument = 'theme'; S.monumentAt = 'hall'; lock.push('monument'); }
  const { S: out, last } = randomBase({ ...S, locks: lock }, cat, rng(n));
  return out ? withDetails(out) : { failed: last };
}

// (a factory only when asked for, { style: 'factory' }: picking from one more layout would change what every number gives)
export function mixOf(n, cat, only = {}) {
  const rand = rng(n), pick = l => l[Math.floor(rand() * l.length)], names = Object.keys(presets(cat)), D = DEFAULT();
  const S = { ...D, ...randomSettings(rand, names, {}, {}) };
  S.style = pick(Object.keys(STYLES).filter(k => !STYLES[k].factory && !STYLES[k].later)); S.preset = pick(names); S.palette = { ...presets(cat)[S.preset] };
  // (small enough to try many: the faults don't need a large base)
  const most = STYLES[S.style].district || STYLES[S.style].castle || STYLES[S.style].necropolis ? 120 : 100;
  S.width = Math.min(S.width, 60 + Math.floor(rand() * (most - 59))); S.length = Math.min(S.length, 60 + Math.floor(rand() * (most - 59)));
  S.rooms = Math.max(3, Math.min(S.rooms, 4 + Math.round(S.width * S.length / 700))); S.floors = Math.min(S.floors, 3);
  for (const i of ITEMS) {
    if (NEWER.has(i.key)) { const own = rng(n * 31 + i.key.length); if (own() < 0.4) S[i.key] = i.type === 'check' ? own() < 0.6 : i.options[Math.floor(own() * i.options.length)][0]; continue; }
    if (rand() > (i.panel === 'tiles' ? 0.4 : 0.15)) continue;
    if (i.type === 'check') S[i.key] = rand() < 0.6;
    else if (i.type === 'range') S[i.key] = i.min + Math.floor(rand() ** 1.5 * (i.max - i.min + 1));
    else if (LATER[i.key]) { const more = LATER[i.key], own = rng(n * 37 + i.key.length); S[i.key] = pick(i.options.filter(o => !more.includes(o[0])))[0]; if (own() < 0.2) S[i.key] = more[Math.floor(own() * more.length)]; }
    else S[i.key] = typeof D[i.key] === 'number' ? +pick(i.options)[0] : pick(i.options)[0];
  }
  S.fineDetail = rand() < 0.85 ? 'tiles' : 'off'; S.detailLimit = 0; S.noLights = false; S.autoLight = true;
  return Object.assign(S, only);
}
