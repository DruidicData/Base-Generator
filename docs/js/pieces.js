// Every centrepiece by name, in families, and which suits a theme, a style or a room's name (DETAIL-PLAN.md, section 21).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FIRST } from './figures.js';
import { TECH } from './figures-tech.js';
import { SPACE } from './figures-space.js';
import { NATURE } from './figures-nature.js';
import { emblem } from './emblem.js';

export const FIGURES = { ...FIRST, ...TECH, ...SPACE, ...NATURE, emblem };
// [name, family, label]
const LIST = [
  ['racks', 'tech', 'Server racks'], ['globe', 'tech', 'Hologram globe'], ['reactor', 'tech', 'Reactor core'], ['plasma', 'tech', 'Plasma ring'], ['arm', 'tech', 'Robot arm'],
  ['tesla', 'tech', 'Tesla coil'], ['dish', 'tech', 'Satellite dish'], ['rocket', 'tech', 'Rocket'], ['energy', 'tech', 'Energy crystal'], ['quantum', 'tech', 'Quantum computer'],
  ['planet', 'space', 'Ringed planet'], ['orrery', 'space', 'Orrery'], ['giant', 'space', 'Gas giant'], ['moon', 'space', 'Moon with a lander'], ['earth', 'space', 'Living world'], ['lava', 'space', 'Lava world'],
  ['twins', 'space', 'Twin worlds'], ['hole', 'space', 'Black hole'], ['galaxy', 'space', 'Galaxy'], ['armillary', 'space', 'Armillary sphere'], ['station', 'space', 'Space station'],
  ['obelisk', 'statues', 'Obelisk'], ['jackal', 'statues', 'Jackal on a shrine'], ['knight', 'statues', 'Knight'], ['sentinel', 'statues', 'Sentinel'],
  ['terrarium', 'nature', 'Terrarium'], ['fountain', 'nature', 'Fountain'],
  ['emblem', 'art', 'GTNH emblem'],
];
export const PIECES = LIST.map(q => q[0]);
export const FAMILIES = [['tech', 'Technology'], ['space', 'Space'], ['statues', 'Statues'], ['nature', 'Nature and water']];
// the choices of the Centrepiece setting, and of a room's own
export const PIECE_OPTIONS = [...FAMILIES.map(([k, l]) => [`mix-${k}`, `${l}: a mix`]), ...LIST.map(([k, f, l]) => [k, f === 'art' ? `Art: ${l}` : `${FAMILIES.find(q => q[0] === f)[1]}: ${l}`])];
export const ROOM_PIECES = [['', 'Centrepiece: as building'], ['none', 'No centrepiece'], ...PIECE_OPTIONS];
// How many looks a piece has: those without a front are turned, a terrarium holds different gardens
export const LOOKS = { planet: 16, orrery: 16, globe: 16, giant: 16, moon: 16, earth: 16, lava: 16, twins: 16, galaxy: 16, armillary: 16, station: 16, terrarium: 3 };
export const figureAt = (name, x, y, z, turn = 0) => FIGURES[name](x, y, z, turn);

// ---------------------------------------------------------------- what suits where
const THEMES = [
  [/tomb world/i, ['sentinel', 'obelisk']],
  [/tomb$|temple/i, ['jackal', 'obelisk']],
  [/castle|keep|timber/i, ['knight', 'fountain']],
  [/nether|end city/i, ['lava', 'energy', 'hole', 'knight']],
  [/arcane|alchemist/i, ['orrery', 'terrarium', 'armillary', 'energy', 'galaxy']],
  [/steam|brass/i, ['armillary', 'orrery', 'tesla', 'globe']],
  [/tidecaller/i, ['fountain', 'globe', 'terrarium']],
  [/station/i, ['planet', 'station', 'hole', 'rocket', 'giant', 'galaxy', 'earth', 'dish', 'moon', 'twins', 'globe', 'orrery', 'lava']],
  [/industrial|warehouse|bunker/i, ['reactor', 'arm', 'tesla', 'racks', 'plasma']],
  [/cityscape/i, ['fountain', 'globe', 'terrarium', 'emblem']],
  [/./, ['planet', 'quantum', 'terrarium', 'racks', 'globe', 'arm', 'earth', 'reactor', 'plasma', 'galaxy', 'orrery']],
];
export function suited(theme, style, n) {
  const old = /tomb|pyramid|necropolis/.test(style || '') && !/tomb|temple/i.test(theme) ? ['jackal', 'obelisk'] : style === 'castle' && !/castle|keep|timber/i.test(theme) ? ['knight'] : null;
  const list = old || THEMES.find(([re]) => re.test(theme || ''))?.[1] || THEMES[THEMES.length - 1][1];
  return list[n % list.length];
}
// a room whose name says what it is for
const NAMED = [
  [/\b(server|computer|data|network|me|storage system)s?\b/i, 'racks'], [/\b(garden|greenhouse|botan\w*|plant|farm|nursery|crops?)s?\b/i, 'terrarium'], [/\b(reactor|nuclear)\b/i, 'reactor'], [/\b(fusion|plasma)\b/i, 'plasma'],
  [/\b(quantum|assembly line|research)\b/i, 'quantum'], [/\b(robot\w*|assembl\w*|workshop|factory)\b/i, 'arm'], [/\b(rocket|launch|hangar|space)\b/i, 'rocket'], [/\b(throne|armou?ry|guard)\b/i, 'knight'],
  [/\b(observatory|astronomy)\b/i, 'armillary'], [/\bplanetarium\b/i, 'orrery'], [/\b(moon|lunar)\b/i, 'moon'], [/\b(portal|dimension\w*|teleport\w*)\b/i, 'hole'], [/\b(radio|communications?|comms)\b/i, 'dish'], [/\b(electric\w*|power|generators?)\b/i, 'tesla'], [/\b(courtyard|bath|plaza|atrium)\b/i, 'fountain'], [/\b(control|command|map|war)\b/i, 'globe'],
];
// The piece for room number n: `choice` is a piece, a family's mix or 'theme'. A name in a mix or an old plan that is not known gives none.
export function pieceFor(choice, { theme, style, name, n }) {
  if (choice === 'theme') return (name && NAMED.find(([re]) => re.test(name))?.[1]) || suited(theme, style, n);
  if (/^mix-/.test(choice || '')) { const list = LIST.filter(q => q[1] === choice.slice(4)); return list.length ? list[n % list.length][0] : null; }
  return PIECES.includes(choice) ? choice : null;
}
