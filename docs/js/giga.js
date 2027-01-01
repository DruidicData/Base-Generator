// The giga structures: the one huge piece of a base (GIGA-PLAN.md). Every one there is or will be, with the places it can stand, the themes it suits
// and whether it is built yet. What a place is and how one is found on a base: gigasite.js. What each looks like: hallworks.js, feature-art.js.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { STYLES } from './layout.js';

// where one can stand, and the layouts that have such a place
export const PLACES = {
  roofs: 'cross ring spine grid pavilion warehouse industrial campus city town castle factory',    // flat roofs wide enough
  crown: 'tower castle',                                                                           // the top of a tower
  apex: 'pyramid necropolis',                                                                      // over the tip of a pyramid
  open: 'village town suburb castle city',                                                         // a green, square, bailey or park inside the plot
  round: Object.keys(STYLES).join(' '),                                                            // feet outside the base on all sides: the plot grows
  beside: Object.keys(STYLES).join(' '),                                                           // along one side: the plot grows there
  approach: 'pyramid tomb necropolis castle',                                                      // either side of the way to the front door
};
for (const k of Object.keys(PLACES)) PLACES[k] = PLACES[k].split(' ');
export const PLACE_NAMES = { roofs: 'on the roofs', crown: 'on a tower', apex: 'over the tip', open: 'on open ground', round: 'round the plot', beside: 'beside the base', approach: 'along the approach' };

const T = {
  lab: 'White lab', neo: 'Neo lab', research: 'Research lab', utopia: 'Utopia', space: 'Space station', modern: 'Modern factory', city: 'Cityscape', dark: 'Dark industrial', ind: 'Industrial', ware: 'Warehouse',
  bunker: 'Deep bunker', brick: 'Brick foundry', steam: 'Steam era', brass: 'Brass observatory', alch: "Alchemist's tower", arcane: 'Arcane sanctum', tide: 'Tidecaller', castle: 'Castle', keep: 'Stone keep', timber: 'Timber hall',
  nether: 'Nether fortress', end: 'End city', desert: 'Desert tomb', tombw: 'Tomb world', jungle: 'Jungle temple',
};
// key: [name, places, the themes it suits, more]. built: it can be chosen; only: the layouts it is built for so far, where that is fewer than its places
// allow; creature: a living thing (wherever one suits, something that is not suits too)
const LIST = {
  star: ['Captive star', 'roofs', 'lab modern ind', { built: true }],
  rings: ['Accelerator rings', 'round', 'neo space dark', { built: true, only: ['factory'] }],
  standing: ['Standing star', 'open round', 'neo city'],
  tether: ['Sky tether', 'roofs crown open', 'lab utopia space city'],
  pad: ['Rocket pad', 'beside', 'research space bunker'],
  dock: ['Space dock', 'roofs round', 'space modern'],
  rail: ['Launch rail', 'roofs', 'modern', { only: ['factory'] }],
  dish: ['Great dish', 'roofs round', 'neo research bunker brass'],
  dome: ['Shield dome', 'round', 'lab utopia city'],
  torus: ['Fusion torus', 'roofs', 'lab neo research'],
  magrail: ['Hanging magrail', 'round', 'utopia modern city dark ware'],
  crane: ['Colossus crane', 'round', 'dark ind ware'],
  derricks: ['Twin derricks', 'roofs', 'ind brick'],
  gears: ['Gear crown', 'roofs beside', 'brick steam brass'],
  engine: ['Great engine', 'beside', 'ind brick steam'],
  airship: ['Airship dock', 'roofs crown open', 'ware brick steam brass timber'],
  cannon: ['Sky cannon', 'beside open', 'dark bunker tombw'],
  orrery: ['Grand orrery', 'roofs crown apex', 'brass alch tide'],
  crystal: ['Chained crystal', 'crown roofs apex', 'alch arcane nether end'],
  alembic: ['Great alembic', 'roofs beside', 'steam alch'],
  spire: ['Storm spire', 'roofs crown open beside', 'research alch tombw'],
  leviathan: ['Leviathan', 'round', 'tide', { creature: true }],
  wyrm: ['Wyrm', 'crown roofs apex', 'arcane castle keep nether end', { creature: true }],
  tree: ['World tree', 'open round', 'utopia castle keep timber jungle'],
  bones: ["Titan's bones", 'round', 'keep nether desert', { creature: true }],
  isle: ['Sky isle', 'roofs crown open', 'arcane tide castle end'],
  lighthouse: ['Great lighthouse', 'beside crown', 'tide keep timber'],
  capstone: ['Floating capstone', 'apex roofs', 'desert tombw jungle'],
  monoliths: ['Monolith ring', 'round', 'bunker nether tombw'],
  colossi: ['Colossi avenue', 'approach', 'desert jungle', { creature: true }],
  serpent: ['Stone serpent', 'apex roofs', 'jungle', { creature: true }],
};
export const GIGA = Object.fromEntries(Object.entries(LIST).map(([key, [name, places, suits, more = {}]]) => [key, { key, name, places: places.split(' '), suits: suits.split(' ').map(t => T[t]), built: false, creature: false, only: null, ...more }]));
export const THEMES = Object.values(T);
// the ones that can be chosen, in the order the menu shows them
export const BUILT = Object.keys(GIGA).filter(k => GIGA[k].built);
export const gigaOptions = () => [['off', 'Off'], ...BUILT.map(k => [k, GIGA[k].name])];

// the places a layout has, and whether a giga structure has one among them (`all`: going by its places alone, built for that layout yet or not)
export const placesOf = style => Object.keys(PLACES).filter(p => PLACES[p].includes(style));
export const standsOn = (key, style, all = false) => { const g = GIGA[key]; return !!g && !!STYLES[style] && (all || !g.only || g.only.includes(style)) && g.places.some(p => PLACES[p].includes(style)); };
// the theme a plan goes by: its own, or the one its palette was made from
export const themeOf = S => THEMES.includes(S.preset) ? S.preset : THEMES.find(n => (S.paletteFrom || '').startsWith(n)) || null;
export const suitsTheme = (key, S) => !!GIGA[key] && GIGA[key].suits.includes(themeOf(S));
// For a plan: those that can't stand on its layout (not offered), and those that suit its theme (marked in the menu)
export const gigaFor = S => ({ hidden: BUILT.filter(k => !standsOn(k, S.style)), suited: BUILT.filter(k => standsOn(k, S.style) && suitsTheme(k, S)) });
// the place one takes on a layout: the first of its own that the layout has
export const placeOn = (key, style) => standsOn(key, style) ? GIGA[key].places.find(p => PLACES[p].includes(style)) : null;
// whether a plan's giga structure stands off the base, on ground the plot grows for
export const growsPlot = S => BUILT.includes(S.grandFeature) && ['round', 'beside', 'approach'].includes(placeOn(S.grandFeature, S.style));
