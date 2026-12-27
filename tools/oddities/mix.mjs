// A random mix of settings for the odd-things test: what Randomize picks, then many of the menu's own settings set to any of
// their choices, so options meet that Randomize would keep apart. The same number always gives the same mix.
import { PANELS } from '../../docs/js/settings.js';
import { randomSettings } from '../../docs/js/randomize.js';
import { DEFAULT, presets } from '../../docs/js/themes.js';
import { STYLES } from '../../docs/js/layout.js';

export const rng = seed => { let s = (seed * 2654435761) | 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// (left to Randomize: sizes that belong together, and what only matters to the block list)
const LEAVE = new Set(['width', 'length', 'rooms', 'seed', 'roomH', 'hubH', 'corrH', 'doorH', 'storeyH', 'floors', 'progress', 'detailLimit', 'fineDetail', 'basementH', 'serviceH', 'tombLevels', 'noLights', 'autoLight', 'style']);
export const ITEMS = PANELS.flatMap(p => p.groups.flatMap(g => (g.items || []).map(i => ({ ...i, panel: p.key })))).filter(i => i.key && !LEAVE.has(i.key) && ['select', 'check', 'range'].includes(i.type) && (i.type !== 'select' || i.options));

export function mixOf(n, cat, only = {}) {
  const rand = rng(n), pick = l => l[Math.floor(rand() * l.length)], names = Object.keys(presets(cat)), D = DEFAULT();
  const S = { ...D, ...randomSettings(rand, names, {}, {}) };
  S.style = pick(Object.keys(STYLES)); S.preset = pick(names); S.palette = { ...presets(cat)[S.preset] };
  // (small enough to try many: the faults don't need a large base)
  const most = STYLES[S.style].district || STYLES[S.style].castle || STYLES[S.style].necropolis ? 120 : 100;
  S.width = Math.min(S.width, 60 + Math.floor(rand() * (most - 59))); S.length = Math.min(S.length, 60 + Math.floor(rand() * (most - 59)));
  S.rooms = Math.max(3, Math.min(S.rooms, 4 + Math.round(S.width * S.length / 700))); S.floors = Math.min(S.floors, 3);
  for (const i of ITEMS) {
    if (rand() > (i.panel === 'tiles' ? 0.4 : 0.15)) continue;
    if (i.type === 'check') S[i.key] = rand() < 0.6;
    else if (i.type === 'range') S[i.key] = i.min + Math.floor(rand() ** 1.5 * (i.max - i.min + 1));
    else S[i.key] = typeof D[i.key] === 'number' ? +pick(i.options)[0] : pick(i.options)[0];
  }
  S.fineDetail = rand() < 0.85 ? 'tiles' : 'off'; S.detailLimit = 0; S.noLights = false; S.autoLight = true;
  return Object.assign(S, only);
}
