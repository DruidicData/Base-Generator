// The fine detail that suits each theme (DETAIL-PLAN.md section 35). With Details at "Match the theme" the build takes these in place of
// the plan's own choices, so they follow the theme when it changes; choosing by hand again starts from them. Every set keeps to one or two
// patterns on the walls and one on the floors. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { STYLES } from './layout.js';
import { DEFAULT } from './themes.js';

// what a set decides: every choice of fine detail but the amount, the monument, the name on the sign and the pattern you draw
const PLAIN = {
  trimStyle: 'thin', barStyle: 'thin', ceilStyle: 'framed', lineTint: 'own', barTint: 'own', windowLines: false, fasciaLines: false, openLines: 'off', coveLights: false, floorLines: false, pillarLines: false, stairLines: true, lanterns: 'off',
  roomSigns: 'lit', floorBorder: 'off', windowFrames: 'off', stainedGlass: 'off', stainedFill: 'clear', corridorCeiling: 'off', ribs: 'off', pillarArches: 'off', pillarCarve: 'plain', wallPanels: 'off', bandPattern: 'off', ceilingPattern: 'off', outsidePattern: 'off', patternTint: 'own', wallAmount: 'few', doorCrest: false, techLit: true, skirtLines: false, thinRails: true, roofVents: false,
  medallions: 'off', screens: 'off', directory: 'off', buildingSign: 'off', nameplates: 'off', wayFinding: 'off', centerpiece: 'theme', centerpieceAt: 'hub', desks: 'off', chairs: true, fineLadders: true, banners: 'off', chains: false, furniture: 'some', wear: 'off',
  outsideTiles: false, castleTiles: false, turretCorbels: true, poolTiles: true, insideTiles: false, potPlants: false, wallPlants: false, windowBoxes: false, giantFlowers: false, moss: false, benches: false, groundPlants: false, tunnels: 'theme',
  arches: false, columns: 'square', carvedBand: 'off',
};
export const SET_KEYS = Object.keys(PLAIN);

// what the themes of a kind share
const TECH = { windowLines: true, fasciaLines: true, openLines: 'doors', coveLights: true, pillarLines: true, wayFinding: 'lit', screens: 'hub', roofVents: true, windowFrames: 'plain' };
const STONE = { roomSigns: 'white', wayFinding: 'white', lanterns: 'wall', arches: true, columns: 'doric', wear: 'some', banners: 'hub', windowFrames: 'pointed' };
const BRASS = { wayFinding: 'white', lanterns: 'wall', arches: true, windowFrames: 'round', pillarCarve: 'bands', desks: 'hub' };
const TOMB = { roomSigns: 'white', lanterns: 'wall', columns: 'doric', wear: 'some', bandPattern: 'key', ribs: 'off' };
const SETS = {
  'White lab': { ...TECH, corridorCeiling: 'vault', wallPanels: 'rings', wallAmount: 'some', medallions: '0', potPlants: true },
  'Neo lab': { ...TECH, barStyle: 'double', ceilStyle: 'slots', corridorCeiling: 'vault', pillarCarve: 'tech', bandPattern: 'circuit', wallAmount: 'some', medallions: '5' },
  'Research lab': { ...TECH, ceilStyle: 'wide', wallPanels: 'circuits', floorBorder: 'lines', desks: 'hub', potPlants: true },
  'Utopia': { ...TECH, corridorCeiling: 'glass', windowFrames: 'round', medallions: '2', potPlants: true, wallPlants: true, windowBoxes: true, benches: true, groundPlants: true },
  'Dark industrial': { ...TECH, ceilStyle: 'slats', ribs: 'tech', pillarCarve: 'groove', bandPattern: 'plates', wallAmount: 'some', floorBorder: 'hazard', chains: true },
  'Industrial': { ...TECH, ceilStyle: 'slats', ribs: 'tech', bandPattern: 'hatch', wallAmount: 'some', medallions: '3', pillarArches: 'tech' },
  'Warehouse': { ...TECH, lanterns: 'wall', ceilStyle: 'slats', screens: 'off', bandPattern: 'chevrons', floorBorder: 'hazard', chains: true, outsideTiles: true },
  'Deep bunker': { ...TECH, lanterns: 'wall', ceilStyle: 'slats', ribs: 'tech', pillarArches: 'tech', bandPattern: 'plates', wear: 'some', floorBorder: 'hazard', windowFrames: 'cross' },
  'Space station': { ...TECH, barStyle: 'double', ceilStyle: 'slots', corridorCeiling: 'vault', windowFrames: 'round', bandPattern: 'loading', wallAmount: 'some', floorBorder: 'circuit', pillarCarve: 'tech' },
  'Cityscape': { ...TECH, ceilStyle: 'wide', nameplates: 'lit', desks: 'hub', medallions: '3', potPlants: true, benches: true, groundPlants: true, outsideTiles: true },
  'Steam era': { ...BRASS, lanterns: 'both', ceilStyle: 'slats', ribs: 'round', bandPattern: 'gauge', wallAmount: 'some', stainedGlass: 'gears', medallions: '1', chains: true, columns: 'doric' },
  'Brass observatory': { ...BRASS, corridorCeiling: 'vault', stainedGlass: 'stars', medallions: '2', columns: 'corinthian', carvedBand: 'frieze', wallPanels: 'plain' },
  "Alchemist's tower": { ...BRASS, ribs: 'pointed', stainedGlass: 'crystals', medallions: '4', wallPanels: 'plain', potPlants: true, columns: 'ionic' },
  'Arcane sanctum': { ...BRASS, lanterns: 'both', corridorCeiling: 'vault', windowFrames: 'tracery', stainedGlass: 'theme', medallions: '2', columns: 'ionic', banners: 'hub', bandPattern: 'knot' },
  'Castle': { ...STONE, corridorCeiling: 'vault', windowFrames: 'tracery', stainedGlass: 'church', pillarArches: 'pointed', carvedBand: 'frieze', medallions: '1', lanterns: 'both' },
  'Stone keep': { ...STONE, ribs: 'pointed', pillarArches: 'pointed', chains: true, bandPattern: 'knot', wallPlants: true, moss: true },
  'Timber hall': { ...STONE, wear: 'off', ribs: 'round', windowFrames: 'cross', wallPanels: 'plain', lanterns: 'both', chains: true, windowBoxes: true, potPlants: true, groundPlants: true, benches: true },
  'Nether fortress': { ...STONE, lanterns: 'both', ribs: 'pointed', pillarArches: 'pointed', stainedGlass: 'flames', chains: true, bandPattern: 'key' },
  'End city': { ...TECH, lanterns: 'wall', roofVents: false, screens: 'off', corridorCeiling: 'vault', windowFrames: 'round', stainedGlass: 'theme', medallions: '2', wallPanels: 'glyphs', wallAmount: 'some', wallPlants: true },
  'Tidecaller': { ...BRASS, desks: 'off', corridorCeiling: 'vault', stainedGlass: 'waves', medallions: '0', columns: 'corinthian', potPlants: true, wallPlants: true, groundPlants: true },
  'Desert tomb': { ...TOMB, medallions: '4', carvedBand: 'frieze', insideTiles: true },
  'Tomb world': { windowLines: true, fasciaLines: true, openLines: 'doors', pillarLines: true, wayFinding: 'lit', screens: 'hub', ceilStyle: 'slots', lanterns: 'both', windowFrames: 'tracery', stainedGlass: 'theme', ribs: 'pointed', pillarArches: 'pointed', pillarCarve: 'tech',
    bandPattern: 'circuit', wallAmount: 'some', medallions: '5', desks: 'hub', banners: 'hub', chains: true, insideTiles: true },
  'Jungle temple': { ...TOMB, medallions: '4', wear: 'many', moss: true, wallPlants: true, potPlants: true, groundPlants: true, insideTiles: true },
  'Brick foundry': { ...BRASS, lanterns: 'both', ceilStyle: 'slats', ribs: 'round', floorBorder: 'hazard', medallions: '1', bandPattern: 'gauge', wallAmount: 'some', wallPanels: 'plain', windowFrames: 'sasharch', pillarCarve: 'rivets', chains: true, wear: 'some', roofVents: true, banners: 'hub', wallPlants: true },
  'Modern factory': { ...TECH, lanterns: 'both', ceilStyle: 'slots', ribs: 'tech', pillarArches: 'tech', pillarCarve: 'tech', windowFrames: 'sash', wallPanels: 'rust', floorBorder: 'hazard', medallions: '3', bandPattern: 'hatch', wallAmount: 'some', chains: true, desks: 'hub', banners: 'hub', potPlants: true, groundPlants: true, benches: true, outsideTiles: true },
};
export const SET_THEMES = Object.keys(SETS);

// The set for a plan: its theme's (or, with a palette of its own, that of the theme it was made from), with what its layout can show
const setTheme = S => SETS[S.preset] ? S.preset : SET_THEMES.find(n => (S.paletteFrom || '').startsWith(n)) || 'White lab';
export function themeDetails(S) {
  const name = setTheme(S), out = { ...PLAIN, ...SETS[name] }, style = STYLES[S.style] || {};
  if (style.castle) Object.assign(out, { castleTiles: true, insideTiles: true });
  if (style.tomb || style.pyramid) out.insideTiles = true;
  if (style.district) { out.outsideTiles = true; if (!style.castle) { out.nameplates = out.roomSigns; out.centerpieceAt = 'hub'; } }
  if ((S.signText || '').trim()) out.buildingSign = out.roomSigns;                         // (a name typed for the sign puts it up)
  if (S.windows === 'none') out.windowFrames = 'off';
  if (style.necropolis || style.tomb) Object.assign(out, { groundPlants: false, roofVents: false });
  return out;
}

// whether the plan has choices made by hand: not as they all start, nor as some theme's set
export const ownDetails = S => { const D = DEFAULT(), as = q => SET_KEYS.every(k => (S[k] ?? D[k]) === q[k]); return !as(D) && !SET_THEMES.some(preset => as(themeDetails({ ...S, preset }))); };

export const matching = S => S.fineDetail === 'tiles' && S.detailSet === 'theme';
// the plan as it is built: with its theme's set in place of its own choices, where it asks for that
export const withDetails = S => matching(S) ? { ...S, ...themeDetails(S), preset: setTheme(S), detailSet: 'own' } : S;
