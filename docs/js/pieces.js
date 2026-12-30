// Every centrepiece by name, in families, and which suits a theme, a style or a room's name (DETAIL-PLAN.md, section 21).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FIRST } from './figures.js';
import { TECH } from './figures-tech.js';
import { SPACE } from './figures-space.js';
import { STATUES } from './figures-statues.js';
import { ART } from './figures-art.js';
import { GROWN } from './figures-grown.js';
import { NATURE } from './figures-nature.js';
import { THEMED } from './figures-themes.js';
import { WORKS } from './figures-works.js';
import { emblem } from './emblem.js';
import { isOwn, ownPiece } from './ownpieces.js';

export const FIGURES = { ...FIRST, ...TECH, ...SPACE, ...STATUES, ...NATURE, ...GROWN, ...ART, ...THEMED, ...WORKS, emblem };
// [name, family, label]
const LIST = [
  ['racks', 'tech', 'Server racks'], ['globe', 'tech', 'Hologram globe'], ['reactor', 'tech', 'Reactor core'], ['plasma', 'tech', 'Plasma ring'], ['arm', 'tech', 'Robot arm'],
  ['tesla', 'tech', 'Tesla coil'], ['dish', 'tech', 'Satellite dish'], ['rocket', 'tech', 'Rocket'], ['energy', 'tech', 'Energy crystal'], ['quantum', 'tech', 'Quantum computer'], ['engine', 'tech', 'Beam engine'],
  ['planet', 'space', 'Ringed planet'], ['orrery', 'space', 'Orrery'], ['giant', 'space', 'Gas giant'], ['moon', 'space', 'Moon with a lander'], ['earth', 'space', 'Living world'], ['lava', 'space', 'Lava world'],
  ['twins', 'space', 'Twin worlds'], ['hole', 'space', 'Black hole'], ['galaxy', 'space', 'Galaxy'], ['armillary', 'space', 'Armillary sphere'], ['station', 'space', 'Space station'],
  ['obelisk', 'statues', 'Obelisk'], ['jackal', 'statues', 'Jackal on a shrine'], ['knight', 'statues', 'Knight'], ['sentinel', 'statues', 'Sentinel'],
  ['dragon', 'statues', 'Dragon'], ['lion', 'statues', 'Lion'], ['owl', 'statues', 'Owl'], ['wolf', 'statues', 'Howling wolf'], ['phoenix', 'statues', 'Phoenix'], ['serpent', 'statues', 'Serpent'], ['whale', 'statues', 'Leaping whale'],
  ['griffin', 'statues', 'Griffin'], ['wizard', 'statues', 'Wizard'], ['astronaut', 'statues', 'Astronaut'], ['pharaoh', 'statues', 'Pharaoh on a throne'], ['sphinx', 'statues', 'Sphinx'], ['cat', 'statues', 'Temple cat'], ['sarcophagus', 'statues', 'Sarcophagus'], ['scarab', 'statues', 'Winged scarab'], ['idol', 'statues', 'Jungle idol'],
  ['terrarium', 'nature', 'Terrarium'], ['fountain', 'nature', 'Fountain'], ['reef', 'nature', 'Reef tank'], ['column', 'nature', 'Aquarium column'], ['jet', 'nature', 'Basin with a jet'], ['bonsai', 'nature', 'Bonsai'], ['lotus', 'nature', 'Great lotus'], ['tree', 'nature', 'Tree with a bench'], ['shrooms', 'nature', 'Giant mushrooms'], ['anchor', 'nature', 'Anchor'], ['shell', 'nature', 'Shell with a pearl'],
  ['emblem', 'art', 'GTNH emblem'], ['crystals', 'art', 'Crystal cluster'], ['geode', 'art', 'Geode'], ['shards', 'art', 'Floating shards'], ['ore', 'art', 'Ore sample'], ['cubes', 'art', 'Turning cubes'],
  ['knot', 'art', 'Endless knot'], ['gears', 'art', 'Gears'], ['hourglass', 'art', 'Hourglass'], ['book', 'art', 'Open book'], ['chess', 'art', 'Chess piece'],
  ['ladle', 'works', 'Pouring ladle'], ['hammer', 'works', 'Steam hammer'], ['furnace', 'works', 'Blast furnace'], ['turbine', 'works', 'Turbine'], ['press', 'works', 'Forging press'], ['still', 'works', 'Distillation column'],
];
export const PIECES = LIST.map(q => q[0]);
export const FAMILIES = [['tech', 'Technology'], ['space', 'Space'], ['statues', 'Statues'], ['nature', 'Nature and water'], ['art', 'Gems and art'], ['works', 'Industry']];
// the choices of the Centrepiece setting, and of a room's own
export const PIECE_OPTIONS = [...FAMILIES.map(([k, l]) => [`mix-${k}`, `${l}: a mix`]), ...LIST.map(([k, f, l]) => [k, `${FAMILIES.find(q => q[0] === f)[1]}: ${l}`])];
export const ROOM_PIECES = [['', 'Centrepiece: as building'], ['none', 'No centrepiece'], ...PIECE_OPTIONS];
// How many looks a piece has: those without a front are turned, a terrarium holds different gardens
export const LOOKS = { planet: 16, orrery: 16, globe: 16, giant: 16, moon: 16, earth: 16, lava: 16, twins: 16, galaxy: 16, armillary: 16, station: 16, terrarium: 3, column: 16, bonsai: 16, lotus: 16, tree: 16, shrooms: 16, crystals: 3, shards: 16, cubes: 16, chess: 6, ore: 6 };
export const figureAt = (name, x, y, z, turn = 0) => FIGURES[name](x, y, z, turn);

// ---------------------------------------------------------------- what suits where
const THEMES = [
  [/tomb world/i, ['energy', 'reactor', 'tesla', 'shards', 'plasma', 'quantum', 'crystals', 'hole']],
  [/temple/i, ['idol', 'serpent', 'jackal', 'lotus', 'cat', 'terrarium', 'tree', 'obelisk']],
  [/tomb$/i, ['jackal', 'sarcophagus', 'pharaoh', 'scarab', 'obelisk', 'sphinx', 'cat', 'serpent']],
  [/castle|keep|timber/i, ['knight', 'lion', 'dragon', 'griffin', 'tree', 'wolf', 'chess', 'fountain', 'book']],
  [/nether|end city/i, ['dragon', 'lava', 'phoenix', 'shards', 'energy', 'hole', 'knight', 'crystals']],
  [/arcane|alchemist/i, ['wizard', 'crystals', 'book', 'orrery', 'shards', 'owl', 'hourglass', 'shrooms', 'geode', 'terrarium', 'phoenix', 'armillary', 'energy', 'galaxy']],
  [/steam|brass/i, ['engine', 'gears', 'armillary', 'orrery', 'hourglass', 'tesla', 'globe']],
  [/tidecaller/i, ['whale', 'shell', 'reef', 'anchor', 'jet', 'column', 'serpent', 'fountain', 'lotus']],
  [/station/i, ['planet', 'astronaut', 'station', 'hole', 'rocket', 'giant', 'galaxy', 'earth', 'dish', 'moon', 'twins', 'globe', 'orrery', 'lava']],
  [/industrial|warehouse|bunker/i, ['reactor', 'gears', 'arm', 'ore', 'tesla', 'racks', 'plasma']],
  [/cityscape/i, ['fountain', 'tree', 'globe', 'jet', 'knot', 'column', 'emblem', 'cubes', 'bonsai']],
  [/brick foundry/i, ['ladle', 'hammer', 'furnace', 'engine', 'gears', 'ore']],
  [/modern factory/i, ['turbine', 'press', 'still', 'arm', 'reactor', 'tesla']],
  [/./, ['planet', 'quantum', 'terrarium', 'racks', 'globe', 'bonsai', 'arm', 'earth', 'column', 'reactor', 'plasma', 'galaxy', 'reef', 'cubes', 'geode', 'knot', 'orrery']],
];
export function suited(theme, style, n) {
  const old = /tomb|pyramid|necropolis/.test(style || '') && !/tomb|temple/i.test(theme) ? ['jackal', 'sarcophagus', 'pharaoh', 'scarab', 'obelisk', 'sphinx', 'cat'] : style === 'castle' && !/castle|keep|timber/i.test(theme) ? ['knight', 'lion', 'dragon', 'griffin'] : null;
  const list = old || THEMES.find(([re]) => re.test(theme || ''))?.[1] || THEMES[THEMES.length - 1][1];
  return list[n % list.length];
}
// a room whose name says what it is for
const NAMED = [
  [/\b(server|computer|data|network|me|storage system)s?\b/i, 'racks'], [/\b(garden|greenhouse|botan\w*|plant|farm|nursery|crops?)s?\b/i, 'terrarium'], [/\b(reactor|nuclear)\b/i, 'reactor'], [/\b(fusion|plasma)\b/i, 'plasma'],
  [/\b(quantum|assembly line|research)\b/i, 'quantum'], [/\b(robot\w*|assembl\w*|workshop|factory)\b/i, 'arm'], [/\b(rocket|launch|hangar|space)\b/i, 'rocket'], [/\b(throne|armou?ry|guard)\b/i, 'knight'], [/\b(ores?|mines?|mining|macerat\w*|crush\w*)\b/i, 'ore'], [/\b(gems?|crystals?|jewel\w*)\b/i, 'crystals'], [/\b(study|archives?|books?)\b/i, 'book'], [/\b(machine shop|engineering|clockwork)\b/i, 'gears'], [/\b(gallery|museum|exhibit\w*)\b/i, 'geode'], [/\b(games?|chess)\b/i, 'chess'], [/\b(clock|time)\b/i, 'hourglass'], [/\b(boilers?|steam|engine room)\b/i, 'engine'], [/\b(crypt|burial|sarcophagus)\b/i, 'sarcophagus'], [/\b(harbou?r|docks?|boathouse)\b/i, 'anchor'], [/\blibrary\b/i, 'owl'], [/\b(enchant\w*|wizard|magic|thaum\w*)\b/i, 'wizard'], [/\b(vault|treasury|treasure)\b/i, 'dragon'], [/\b(forge|smeltery|foundry)\b/i, 'phoenix'], [/\b(astronaut|spacesuits?|airlock)\b/i, 'astronaut'], [/\b(aquarium|fish\w*)\b/i, 'reef'], [/\bocean\b/i, 'whale'], [/\b(lounge|break|living|meditation|zen)\b/i, 'bonsai'], [/\b(park|orchard)\b/i, 'tree'], [/\bmushrooms?\b/i, 'shrooms'], [/\b(pool|spa)\b/i, 'jet'],
  [/\b(observatory|astronomy)\b/i, 'armillary'], [/\bplanetarium\b/i, 'orrery'], [/\b(moon|lunar)\b/i, 'moon'], [/\b(portal|dimension\w*|teleport\w*)\b/i, 'hole'], [/\b(radio|communications?|comms)\b/i, 'dish'], [/\b(electric\w*|power|generators?)\b/i, 'tesla'], [/\b(courtyard|bath|plaza|atrium)\b/i, 'fountain'], [/\b(control|command|map|war)\b/i, 'globe'],
];
// The piece for room number n: `choice` is a piece, a family's mix or 'theme'. A name in a mix or an old plan that is not known gives none.
// own: the plan's own pieces (ownpieces.js)
export function pieceFor(choice, { theme, style, name, n, own }) {
  if (isOwn(choice)) return ownPiece({ ownPieces: own }, choice) ? choice : null;
  if (choice === 'theme') return (name && NAMED.find(([re]) => re.test(name))?.[1]) || suited(theme, style, n);
  if (/^mix-/.test(choice || '')) { const list = LIST.filter(q => q[1] === choice.slice(4)); return list.length ? list[n % list.length][0] : null; }
  return PIECES.includes(choice) ? choice : null;
}
