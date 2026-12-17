import { STYLES, oddSize } from './layout.js';
import { evenRooms } from './oddrooms.js';
import { FLOOR_DESIGNS } from './floors.js';
import { floorPlan as planOf, floorLays } from './plans.js';
import { STAIR_TOWER_STYLES, stairTowersOn } from './stairtowers.js';
import { problems, chunkSpan, isSeamWarning } from './check.js';
import { randomSettings, LOCK_WITH } from './randomize.js';
import { build, computeLight, lightStats, fixDarkSpots, ROLES, GRADIENT_PARTS, GRADIENT_DIRS, gradientStep } from './build.js';
import { FILTERS, defaultFilters, nearest, gradient, hexLab, labHex, dist, tileContrast, sameBlock, SCHEMES, PALETTE_ROLES, makePalette, gradientEnd, setOtherGroup, setProgress, progress, canMake, standIn } from './colour.js';
import { drawLayer, drawIso, loadAtlas, useTextures, atlasInfo } from './render.js';
import { buildMesh, createFreeView } from './free.js';
import { machineList, placeGhosts, withGhosts } from './ghosts.js';
import { turnModel, turnPoint, turnedSize } from './turn.js';
import { schematicNBT, gzip, setblockCommands } from './schematic.js';
import { initShell, setBadge, showRoom } from './ui.js';

const $ = id => document.getElementById(id);
const STORE = 'gtnh-planner-v1';

// ---------------------------------------------------------------- catalogue
let CAT = null, BYKEY = new Map();
const key = (id, meta) => `${id}|${meta | 0}`;
async function loadCatalog() {
  const d = await (await fetch('blocks.json')).json();
  CAT = d;
  CAT.tiers = d.tiers || [];
  CAT.rows = d.blocks.map(b => ({ id: b[0], meta: b[1], label: b[2], group: b[3], color: b[4], flags: b[5], light: b[6], tile: b[7] ?? -1,
    tier: b[8] ?? 0, via: (d.vias || [])[b[9]] || '', q: `${b[2]} ${b[0]} ${b[0]}:${b[1]}`.toLowerCase() }));
  for (const r of CAT.rows) BYKEY.set(key(r.id, r.meta), r);
  // the few blocks whose top looks unlike their side (grass, mycelium...) have a top texture of their own
  for (const [id, meta, t] of d.tops || []) { const r = BYKEY.get(key(id, meta)); if (r) r.top = t; }
  setOtherGroup(d.groups.indexOf('Other'));
}
// the multiblocks for the machine outlines, loaded the first time they are turned on
let MACHINES = null;
async function loadMachines() {
  if (MACHINES) return;
  try { MACHINES = machineList(await (await fetch('multiblocks.json')).json()); } catch (e) { console.error(e); MACHINES = []; }
}
// full block info for a {id, meta, glow} reference
function info(r) {
  if (!r) return null;
  const c = BYKEY.get(key(r.id, r.meta)) || BYKEY.get(key(r.id, 0));
  const base = c ? { ...c, meta: r.meta | 0 } : { id: r.id, meta: r.meta | 0, label: `${r.id}:${r.meta | 0}`, color: '8a8f94', flags: 2, light: 0, tile: -1, tier: 0, via: '' };
  if (c && c.meta !== (r.meta | 0)) base.label = `${c.label} (meta ${r.meta | 0})`;
  base.glow = !!r.glow;
  if (r.glow) base.label = `Glowing ${base.label}`;
  return base;
}
const B = (id, meta = 0, glow = false) => ({ id, meta, glow });
const byLabel = (label, fallback) => {
  const r = CAT.rows.find(x => x.label === label);
  return r ? B(r.id, r.meta) : fallback;
};

// ---------------------------------------------------------------- progression tiers
// S.progress: the tier the player has reached (a name from blocks.json "tiers"), or null for every block.
// Blocks of later tiers stay in the lists, greyed out, so the player can still choose them.
const progIdx = () => S.progress ? CAT.tiers.indexOf(S.progress) : -1;
const tierName = i => CAT.tiers[i] || '?';
// ArchitectureCraft shapes and glowing blocks are cut on the Architect's Sawbench, so they need its tier too
const sawTier = () => BYKEY.get(key('ArchitectureCraft:sawbench', 0))?.tier ?? 2;
// the tier a material row needs: its block's, and the Sawbench's for a shape or a glowing block
const needTier = p => Math.max(p.tier ?? 0, p.shape != null || p.glow ? sawTier() : 0);
// the latest tier among a set of block references
const maxTier = refs => refs.reduce((m, r) => { const i = r && info(r); return i ? Math.max(m, i.tier ?? 0) : m; }, 0);
// (the castle gate's parts don't count: they are the same in every theme, and only castles use them)
const presetTier = name => maxTier(Object.entries(presets()[name] || {}).filter(([k]) => !ROLES.find(r => r.key === k)?.castle).map(([, v]) => v));
// the blocks of the current choice (the parts' blocks and the gradients' steps) the player can't make yet
function aboveTier() {
  const p = progIdx();
  if (p < 0) return [];
  const out = [];
  for (const r of ROLES) {
    if (!roleShown(r)) continue;
    const i = info(S.palette[r.key]);
    if (i && i.tier > p) out.push({ where: r.label, row: i });
  }
  for (const g of GRADIENT_PARTS) {
    const gr = S.gradients[g.key];
    if (!gr || !partShown(g)) continue;
    for (const st of gr.steps || []) { const i = info(st); if (i && i.tier > p) out.push({ where: `${g.label} gradient`, row: i }); }
  }
  for (const [room, ov] of Object.entries(S.roomOverrides || {}))
    for (const k of ['accent', 'bar']) { const i = ov[k] && info(ov[k]); if (i && i.tier > p) out.push({ where: room, row: i }); }
  return out;
}
// Adapt to my tier: every block above the player's tier swapped for the nearest in colour of the same kind
// that they can make (standIn in colour.js). Gradients swap their stops and steps the same way. Returns the
// swaps made, [{ from, to }], one per different block.
function adaptToTier() {
  const swaps = new Map();
  const swap = ref => {
    if (!ref) return ref;
    const i = info(ref);
    if (!i || canMake(i)) return ref;
    const k = `${ref.id}:${ref.meta | 0}`;
    if (!swaps.has(k)) swaps.set(k, { from: i, to: standIn(i, CAT.rows) });
    const to = swaps.get(k).to;
    return to ? { id: to.id, meta: to.meta, glow: !!ref.glow && !to.light } : ref;
  };
  S.palette = Object.fromEntries(Object.entries(S.palette).map(([k, r]) => [k, swap(r)]));
  for (const g of Object.values(S.gradients || {})) {
    if (!g) continue;
    g.stops = (g.stops || []).map(swap);
    g.steps = (g.steps || []).map(swap);
  }
  for (const ov of Object.values(S.roomOverrides || {})) for (const k of ['accent', 'bar']) if (ov[k]) ov[k] = swap(ov[k]);
  return [...swaps.values()];
}

// ---------------------------------------------------------------- presets
const CONCRETE = ['White', 'Orange', 'Magenta', 'Light Blue', 'Yellow', 'Lime', 'Pink', 'Gray', 'Light Gray', 'Cyan', 'Purple', 'Blue', 'Brown', 'Green', 'Red', 'Black'];
const NEON_FOR = { 0: 3, 1: 1, 2: 13, 3: 7, 4: 2, 5: 4, 6: 14, 7: 8, 8: 3, 9: 6, 10: 12, 11: 7, 12: 1, 13: 5, 14: 0, 15: 10 };
const DYED = new Set(['etfuturum:concrete', 'etfuturum:concrete_powder', 'minecraft:stained_hardened_clay', 'minecraft:wool']);
const ACCENT_SEQ = [11, 14, 5, 1, 10, 2, 4, 13, 3, 6, 12, 0, 8, 7, 15];
// the magical accents rooms take turns through, each with the wall bar block that glows in its colour
const MAGIC = [
  { accent: B('etfuturum:amethyst_block', 0), bar: B('etfuturum:amethyst_block', 0) },
  { accent: B('etfuturum:copper_block', 4), bar: B('etfuturum:copper_block', 0) },
  { accent: B('chisel:nether_brassBlock', 1), bar: B('chisel:nether_brassBlock', 4) },
  { accent: B('chisel:prismarineBlock', 7), bar: B('chisel:prismarineBlock', 7) },
];
const same = (a, b) => !!a && !!b && a.id === b.id && (a.meta | 0) === (b.meta | 0);
const CROSS_ACCENT = { 'North Hall': 11, 'South Hall': 14, 'West Wing': 5, 'East Wing': 1, 'North-West Lab': 10, 'North-East Lab': 2, 'South-East Lab': 4, 'South-West Lab': 13 };

function presets() {
  const all = themes();
  // the blocks of a castle's gate parts, the same in every theme unless it names its own
  const gate = { portcullis: B('minecraft:iron_bars', 0), bridgeDeck: B('minecraft:planks', 1), bridgeFrame: B('minecraft:log', 1), chain: B('etfuturum:chain', 0) };
  for (const t of Object.values(all)) for (const [k, v] of Object.entries(gate)) if (!t[k]) t[k] = v;
  return all;
}
function themes() {
  return {
    'White lab': {
      wall: B('etfuturum:concrete', 0), base: B('etfuturum:concrete', 7), pillar: B('etfuturum:concrete', 7), skirting: B('etfuturum:concrete', 7),
      accent: B('etfuturum:concrete', 9), frame: B('etfuturum:concrete', 15), floor: B('etfuturum:concrete', 8),
      aisle: B('chisel:laboratoryblock', 7), ceiling: B('chisel:laboratoryblock', 5), light: B('chisel:froglight', 0),
      bar: B('chisel:neonite', 6, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('etfuturum:concrete', 8), subWall: B('etfuturum:concrete', 7), stairs: B('minecraft:quartz_stairs', 0), rail: B('ExtraUtilities:decorativeBlock2', 0),
      slope: B('etfuturum:concrete', 0), trim: B('chisel:neonite', 6, true), support: B('etfuturum:concrete', 7), supportCap: B('etfuturum:concrete', 0),
      road: B('chisel:road', 0), roadLine: B('chisel:road', 8), sidewalk: B('etfuturum:concrete', 8), yard: B('chisel:concrete', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('minecraft:quartz_block', 0), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:froglight', 0),
    },
    // dark concrete, angled ceilings and bright neon edges
    'Neo lab': {
      wall: B('etfuturum:concrete', 7), base: B('etfuturum:concrete', 15), pillar: B('etfuturum:concrete', 15), skirting: B('etfuturum:concrete', 15),
      accent: B('etfuturum:concrete', 9), frame: B('etfuturum:concrete', 8), floor: B('etfuturum:concrete', 8),
      aisle: B('etfuturum:concrete', 7), ceiling: B('etfuturum:concrete', 15), light: B('chisel:froglight', 0),
      bar: B('chisel:neonite', 13, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('etfuturum:concrete', 7), subWall: B('etfuturum:concrete', 15), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('ExtraUtilities:decorativeBlock2', 0),
      slope: B('etfuturum:concrete', 7), trim: B('chisel:neonite', 5, true), support: B('etfuturum:concrete', 15), supportCap: B('etfuturum:concrete', 7),
      road: B('chisel:concrete', 10), roadLine: B('chisel:road', 8), sidewalk: B('etfuturum:concrete', 7), yard: B('chisel:nucrete', 3), green: B('minecraft:grass', 0), path: B('etfuturum:concrete', 8), plaza: B('etfuturum:concrete', 15), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:lantern', 3),
    },
    'Dark industrial': {
      wall: byLabel('Solid Steel Machine Casing', B('etfuturum:concrete', 7)), base: B('etfuturum:concrete', 15), pillar: byLabel('Clean Stainless Steel Machine Casing', B('etfuturum:concrete', 15)),
      skirting: B('etfuturum:concrete', 15), accent: B('etfuturum:concrete', 1), frame: B('etfuturum:concrete', 4),
      floor: B('etfuturum:concrete', 7), aisle: B('chisel:technical', 0), ceiling: B('etfuturum:concrete', 15), light: B('chisel:froglight', 9),
      bar: B('chisel:neonite', 1, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:technical', 0), subWall: B('etfuturum:concrete', 15), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('minecraft:iron_bars', 0),
      slope: B('etfuturum:concrete', 15), trim: B('chisel:neonite', 1, true), support: byLabel('Clean Stainless Steel Machine Casing', B('etfuturum:concrete', 15)), supportCap: B('gregtech:gt.blockcasings2', 0),
      road: B('chisel:road', 0), roadLine: B('chisel:road', 9), sidewalk: B('chisel:nucrete', 3), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:coarse_dirt', 0), plaza: B('gregtech:gt.blockcasings2', 0), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:lantern', 1),
    },
    // ---- classic themes: vanilla blocks and their Chisel and Et Futurum variants
    // spruce and dark oak timber, oak floors and lantern light
    'Timber hall': {
      wall: B('minecraft:planks', 1), base: B('minecraft:log', 1), pillar: B('minecraft:log2', 1), skirting: B('minecraft:planks', 5),
      accent: B('minecraft:planks', 4), frame: B('minecraft:log2', 1), floor: B('minecraft:planks', 0),
      aisle: B('minecraft:planks', 5), ceiling: B('minecraft:planks', 1), light: B('chisel:lantern', 0),
      bar: B('minecraft:planks', 4, true), glass: B('minecraft:glass', 0), window: B('minecraft:glass', 0),
      subFloor: B('minecraft:cobblestone', 0), subWall: B('minecraft:stonebrick', 0), stairs: B('minecraft:spruce_stairs', 0), rail: B('BiomesOPlenty:redwoodFence', 0),
      slope: B('minecraft:planks', 5), trim: B('minecraft:planks', 4, true), support: B('minecraft:log2', 1), supportCap: B('minecraft:planks', 5),
      road: B('minecraft:cobblestone', 0), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('minecraft:planks', 5), lampPost: B('BiomesOPlenty:redwoodFence', 0), streetLight: B('chisel:lantern', 0),
    },
    // cobblestone and stone brick walls, cobblestone tile footings and spruce beams
    'Stone keep': {
      wall: B('minecraft:stonebrick', 0), base: B('minecraft:cobblestone', 0), pillar: B('chisel:cobblestone', 1), skirting: B('chisel:cobblestone', 4),
      accent: B('minecraft:stonebrick', 3), frame: B('chisel:cobblestone', 2), floor: B('chisel:stonebricksmooth', 4),
      aisle: B('chisel:cobblestone', 10), ceiling: B('minecraft:planks', 1), light: B('minecraft:glowstone', 0),
      bar: B('chisel:lantern', 0), glass: B('minecraft:glass', 0), window: B('minecraft:glass', 0),
      subFloor: B('minecraft:cobblestone', 0), subWall: B('chisel:cobblestone', 4), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('minecraft:cobblestone_wall', 0),
      slope: B('minecraft:stonebrick', 0), trim: B('chisel:lantern', 0), support: B('chisel:cobblestone', 1), supportCap: B('minecraft:stonebrick', 3),
      road: B('chisel:cobblestone', 4), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('chisel:stonebricksmooth', 9), lampPost: B('minecraft:cobblestone_wall', 0), streetLight: B('chisel:lantern', 0),
    },
    'Castle': {
      wall: B('TwilightForest:tile.CastleBrick', 0), base: B('TwilightForest:tile.CastleBrick', 2), pillar: B('TwilightForest:tile.CastleBrick', 1), skirting: B('chisel:cobblestone', 4),
      accent: B('TwilightForest:tile.CastleBrick', 3), frame: B('minecraft:planks', 5), floor: B('chisel:stonebricksmooth', 4),
      aisle: B('chisel:cobblestone', 10), ceiling: B('minecraft:planks', 1), light: B('minecraft:glowstone', 0),
      bar: B('chisel:lantern', 0), glass: B('minecraft:glass', 0), window: B('minecraft:glass', 0),
      subFloor: B('minecraft:cobblestone', 0), subWall: B('chisel:cobblestone', 4), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('minecraft:cobblestone_wall', 0),
      slope: B('TwilightForest:tile.CastleBrick', 0), trim: B('chisel:lantern', 0), support: B('chisel:cobblestone', 1), supportCap: B('TwilightForest:tile.CastleBrick', 3),
      road: B('chisel:cobblestone', 4), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('chisel:stonebricksmooth', 9), lampPost: B('minecraft:cobblestone_wall', 0), streetLight: B('chisel:lantern', 0),
    },
    // nether brick and polished blackstone, glowstone light and magma glow
    'Nether fortress': {
      wall: B('minecraft:nether_brick', 0), base: B('etfuturum:blackstone', 2), pillar: B('etfuturum:blackstone', 1), skirting: B('etfuturum:red_netherbrick', 0),
      accent: B('etfuturum:red_netherbrick', 0), frame: B('etfuturum:red_netherbrick', 2), floor: B('etfuturum:blackstone', 2),
      aisle: B('etfuturum:red_netherbrick', 0), ceiling: B('minecraft:nether_brick', 0), light: B('minecraft:glowstone', 0),
      bar: B('etfuturum:magma', 0, true), glass: B('etfuturum:tinted_glass', 0), window: B('etfuturum:tinted_glass', 0),
      subFloor: B('minecraft:netherrack', 0), subWall: B('etfuturum:blackstone', 0), stairs: B('minecraft:nether_brick_stairs', 0), rail: B('minecraft:nether_brick_fence', 0),
      slope: B('minecraft:nether_brick', 0), trim: B('etfuturum:magma', 0, true), support: B('etfuturum:blackstone', 1), supportCap: B('etfuturum:blackstone', 4),
      road: B('etfuturum:blackstone', 0), roadLine: B('etfuturum:red_netherbrick', 0), sidewalk: B('etfuturum:blackstone', 2), yard: B('etfuturum:soul_soil', 0), green: B('etfuturum:nether_wart', 0), path: B('etfuturum:soul_soil', 0), plaza: B('minecraft:nether_brick', 0), lampPost: B('minecraft:nether_brick_fence', 0), streetLight: B('minecraft:glowstone', 0),
    },
    // purpur and end stone bricks, obsidian streets and pale violet light
    'End city': {
      wall: B('etfuturum:purpur_block', 0), base: B('etfuturum:end_bricks', 0), pillar: B('etfuturum:purpur_pillar', 0), skirting: B('etfuturum:end_bricks', 0),
      accent: B('chisel:purpur', 8), frame: B('etfuturum:end_bricks', 0), floor: B('etfuturum:end_bricks', 0),
      aisle: B('chisel:purpur', 3), ceiling: B('etfuturum:purpur_block', 0), light: B('chisel:froglight', 1),
      bar: B('chisel:purpur', 5, true), glass: B('minecraft:stained_glass', 10), window: B('minecraft:stained_glass', 10),
      subFloor: B('minecraft:end_stone', 0), subWall: B('etfuturum:end_bricks', 0), stairs: B('etfuturum:purpur_stairs', 0), rail: B('etfuturum:end_brick_wall', 0),
      slope: B('etfuturum:purpur_block', 0), trim: B('chisel:purpur', 5, true), support: B('etfuturum:purpur_pillar', 0), supportCap: B('etfuturum:end_bricks', 0),
      road: B('chisel:obsidian', 12), roadLine: B('etfuturum:end_bricks', 0), sidewalk: B('etfuturum:end_bricks', 0), yard: B('chisel:end_Stone', 0), green: B('minecraft:end_stone', 0), path: B('chisel:purpur', 4), plaza: B('chisel:purpur', 9), lampPost: B('etfuturum:end_brick_wall', 0), streetLight: B('chisel:froglight', 1),
    },
    // ---- magical themes, for wizard towers: dark woods, old stone and cobble, accents in amethyst purple,
    // copper, brass and prismarine (with a colour per room, rooms take turns through all four)
    // Thaumcraft arcane stone and greatwood, amethyst glow
    'Arcane sanctum': {
      wall: B('Thaumcraft:blockCosmeticSolid', 7), base: B('Thaumcraft:blockCosmeticSolid', 6), pillar: B('Thaumcraft:blockMagicalLog', 0), skirting: B('minecraft:planks', 5),
      accent: B('etfuturum:amethyst_block', 0), frame: B('chisel:arcane', 0), floor: B('Thaumcraft:blockWoodenDevice', 6),
      aisle: B('chisel:arcane', 2), ceiling: B('minecraft:planks', 5), light: B('chisel:lantern', 8),
      bar: B('etfuturum:amethyst_block', 0, true), glass: B('minecraft:stained_glass', 10), window: B('minecraft:stained_glass', 10),
      subFloor: B('Thaumcraft:blockCosmeticSolid', 6), subWall: B('minecraft:cobblestone', 0), stairs: B('Thaumcraft:blockStairsGreatwood', 0), rail: B('BiomesOPlenty:darkFence', 0),
      slope: B('minecraft:planks', 5), trim: B('etfuturum:amethyst_block', 0, true), support: B('Thaumcraft:blockMagicalLog', 0), supportCap: B('Thaumcraft:blockCosmeticSolid', 6),
      road: B('minecraft:cobblestone', 0), roadLine: B('Thaumcraft:blockCosmeticSolid', 6), sidewalk: B('Thaumcraft:blockCosmeticSolid', 2), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('Thaumcraft:blockCosmeticSolid', 7), lampPost: B('BiomesOPlenty:darkFence', 0), streetLight: B('chisel:lantern', 8),
    },
    // cobblestone and dark oak, cut copper bands and lantern light
    "Alchemist's tower": {
      wall: B('chisel:cobblestone', 1), base: B('chisel:cobblestone', 4), pillar: B('minecraft:log2', 1), skirting: B('minecraft:planks', 5),
      accent: B('etfuturum:copper_block', 4), frame: B('minecraft:log2', 1), floor: B('minecraft:planks', 5),
      aisle: B('chisel:cobblestone', 4), ceiling: B('minecraft:planks', 5), light: B('chisel:glowstone', 9),
      bar: B('etfuturum:copper_block', 0, true), glass: B('minecraft:glass', 0), window: B('minecraft:glass', 0),
      subFloor: B('minecraft:cobblestone', 0), subWall: B('chisel:cobblestone', 4), stairs: B('minecraft:dark_oak_stairs', 0), rail: B('minecraft:iron_bars', 0),
      slope: B('minecraft:planks', 5), trim: B('etfuturum:copper_block', 0, true), support: B('minecraft:log2', 1), supportCap: B('etfuturum:chiseled_copper', 0),
      road: B('minecraft:cobblestone', 0), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:coarse_dirt', 0), plaza: B('chisel:cobblestone', 10), lampPost: B('BiomesOPlenty:darkFence', 0), streetLight: B('chisel:glowstone', 9),
    },
    // stone brick and spruce, brass bands and gold-edged glass
    'Brass observatory': {
      wall: B('minecraft:stonebrick', 0), base: B('chisel:stonebricksmooth', 5), pillar: B('minecraft:log', 1), skirting: B('minecraft:planks', 1),
      accent: B('chisel:nether_brassBlock', 1), frame: B('chisel:nether_brassBlock', 2), floor: B('minecraft:planks', 1),
      aisle: B('chisel:stonebricksmooth', 9), ceiling: B('minecraft:planks', 1), light: B('chisel:lantern', 1),
      bar: B('chisel:nether_brassBlock', 4, true), glass: B('ExtraUtilities:decorativeBlock2', 3), window: B('ExtraUtilities:decorativeBlock2', 3),
      subFloor: B('minecraft:stonebrick', 0), subWall: B('minecraft:cobblestone', 0), stairs: B('minecraft:spruce_stairs', 0), rail: B('chisel:iron_bars', 7),
      slope: B('minecraft:planks', 1), trim: B('chisel:nether_brassBlock', 4, true), support: B('chisel:nether_brassBlock', 2), supportCap: B('chisel:stonebricksmooth', 11),
      road: B('chisel:cobblestone', 4), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('chisel:stonebricksmooth', 9), lampPost: B('BiomesOPlenty:redwoodFence', 0), streetLight: B('chisel:lantern', 1),
    },
    // cobblestone tiles and spruce under dark oak, prismarine bands and sea-green lamps
    'Tidecaller': {
      wall: B('chisel:cobblestone', 4), base: B('chisel:cobblestone', 10), pillar: B('minecraft:log', 1), skirting: B('minecraft:planks', 1),
      accent: B('chisel:prismarineBlock', 7), frame: B('chisel:prismarineBlock', 1), floor: B('minecraft:planks', 1),
      aisle: B('minecraft:stonebrick', 0), ceiling: B('minecraft:planks', 5), light: B('chisel:lantern', 7),
      bar: B('chisel:prismarineBlock', 7, true), glass: B('minecraft:stained_glass', 9), window: B('minecraft:stained_glass', 9),
      subFloor: B('minecraft:cobblestone', 0), subWall: B('chisel:cobblestone', 4), stairs: B('minecraft:spruce_stairs', 0), rail: B('BiomesOPlenty:magicFence', 0),
      slope: B('minecraft:planks', 1), trim: B('chisel:prismarineBlock', 7, true), support: B('minecraft:log', 1), supportCap: B('chisel:prismarineBlock', 6),
      road: B('minecraft:cobblestone', 0), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('chisel:prismarineBlock', 1), lampPost: B('BiomesOPlenty:magicFence', 0), streetLight: B('chisel:lantern', 7),
    },
    // ---- themes: each one only uses blocks from the GTNH 2.9.2 pack
    // GregTech casings, rusty plate and hazard stripes
    'Industrial': {
      wall: B('chisel:sheetmetal', 2), base: B('gregtech:gt.blockcasings2', 0), pillar: B('gregtech:gt.blockcasings2', 13), skirting: B('gregtech:gt.blockcasings3', 0),
      accent: B('etfuturum:concrete', 1), frame: B('chisel:factoryblock', 6), floor: B('chisel:nucrete', 4),
      aisle: B('chisel:technical', 13), ceiling: B('gregtech:gt.blockcasings2', 0), light: B('chisel:froglight', 9),
      bar: B('chisel:neonite', 1, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:technical', 5), subWall: B('chisel:nucrete', 1), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('minecraft:iron_bars', 0),
      slope: B('chisel:sheetmetal', 2), trim: B('chisel:neonite', 1, true), support: B('gregtech:gt.blockcasings2', 13), supportCap: B('gregtech:gt.blockcasings2', 0),
      road: B('chisel:road', 0), roadLine: B('chisel:road', 9), sidewalk: B('chisel:concrete', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('minecraft:gravel', 0), plaza: B('chisel:factoryblock', 0), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:lantern', 1),
    },
    // enamelled lab panels and tiles, quartz lamps
    'Research lab': {
      wall: B('chisel:laboratoryblock', 2), base: B('chisel:laboratoryblock', 11), pillar: B('chisel:laboratoryblock', 0), skirting: B('chisel:laboratoryblock', 12),
      accent: B('etfuturum:concrete', 3), frame: B('chisel:laboratoryblock', 11), floor: B('chisel:laboratoryblock', 7),
      aisle: B('chisel:laboratoryblock', 8), ceiling: B('chisel:laboratoryblock', 5), light: B('appliedenergistics2:tile.BlockQuartzLamp', 0),
      bar: B('chisel:neonite', 7, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:laboratoryblock', 12), subWall: B('chisel:laboratoryblock', 11), stairs: B('minecraft:quartz_stairs', 0), rail: B('appliedenergistics2:tile.BlockQuartzGlass', 0),
      slope: B('chisel:laboratoryblock', 2), trim: B('chisel:neonite', 7, true), support: B('chisel:laboratoryblock', 0), supportCap: B('chisel:laboratoryblock', 11),
      road: B('chisel:concrete', 10), roadLine: B('chisel:road', 8), sidewalk: B('etfuturum:concrete', 8), yard: B('chisel:concrete', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('chisel:laboratoryblock', 3), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:froglight', 0),
    },
    // armour plating, dark glass and cold blue light
    'Space station': {
      wall: B('chisel:tyrian', 10), base: B('chisel:tyrian', 12), pillar: B('chisel:tyrian', 15), skirting: B('chisel:tyrian', 13),
      accent: B('etfuturum:concrete', 9), frame: B('chisel:tyrian', 15), floor: B('chisel:tyrian', 7),
      aisle: B('chisel:laboratoryblock', 12), ceiling: B('chisel:tyrian', 6), light: B('chisel:froglight', 0),
      bar: B('chisel:neonite', 7, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:tyrian', 8), subWall: B('chisel:tyrian', 12), stairs: B('etfuturum:deepslate_tile_stairs', 0), rail: B('ExtraUtilities:decorativeBlock2', 11),
      slope: B('chisel:tyrian', 10), trim: B('chisel:neonite', 7, true), support: B('chisel:tyrian', 15), supportCap: B('chisel:tyrian', 12),
      road: B('chisel:concrete', 10), roadLine: B('chisel:road', 8), sidewalk: B('chisel:tyrian', 0), yard: B('chisel:sheetmetal', 0), green: B('minecraft:grass', 0), path: B('chisel:tyrian', 0), plaza: B('chisel:tyrian', 12), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:lantern', 3),
    },
    // brick, bronze and copper, warm lamps and wooden floors
    'Steam era': {
      wall: B('chisel:brickCustom', 10), base: B('gregtech:gt.blockcasings', 10), pillar: B('etfuturum:copper_block', 0), skirting: B('etfuturum:chiseled_copper', 0),
      accent: B('minecraft:stained_hardened_clay', 1), frame: B('chisel:nether_brassBlock', 2), floor: B('minecraft:planks', 1),
      aisle: B('chisel:iron_block', 6), ceiling: B('minecraft:planks', 5), light: B('chisel:glowstone', 9),
      bar: B('etfuturum:copper_grate', 0, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:brickCustom', 13), subWall: B('minecraft:brick_block', 0), stairs: B('minecraft:spruce_stairs', 0), rail: B('minecraft:iron_bars', 0),
      slope: B('etfuturum:copper_block', 0), trim: B('chisel:froglight', 9), support: B('gregtech:gt.blockcasings2', 12), supportCap: B('gregtech:gt.blockcasings', 10),
      road: B('minecraft:cobblestone', 0), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:brick_block', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:coarse_dirt', 0), plaza: B('minecraft:stonebrick', 0), lampPost: B('minecraft:nether_brick_fence', 0), streetLight: B('minecraft:glowstone', 0),
    },
    // cement towers, asphalt streets and street lights
    'Cityscape': {
      wall: B('chisel:brutalism', 0), base: B('chisel:nucrete', 3), pillar: B('chisel:brutalism', 8), skirting: B('chisel:nucrete', 1),
      accent: B('etfuturum:concrete', 4), frame: B('chisel:nucrete', 3), floor: B('chisel:concrete', 3),
      aisle: B('chisel:road', 15), ceiling: B('chisel:brutalism', 9), light: B('chisel:froglight', 4),
      bar: B('chisel:neonite', 2, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:road', 0), subWall: B('chisel:nucrete', 0), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('chisel:iron_bars', 6),
      slope: B('chisel:brutalism', 0), trim: B('chisel:neonite', 2, true), support: B('chisel:brutalism', 8), supportCap: B('chisel:nucrete', 3),
      road: B('chisel:road', 0), roadLine: B('chisel:road', 8), sidewalk: B('chisel:brutalism', 0), yard: B('chisel:nucrete', 3), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('minecraft:double_stone_slab', 8), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:froglight', 0),
    },
    // sheet metal sheds, hazard-striped columns and plain concrete floors
    'Warehouse': {
      wall: B('chisel:sheetmetal', 0), base: B('chisel:nucrete', 3), pillar: B('chisel:factoryblock', 15), skirting: B('chisel:factoryblock', 6),
      accent: B('etfuturum:concrete', 4), frame: B('chisel:factoryblock', 7), floor: B('chisel:nucrete', 11),
      aisle: B('chisel:sheetmetal', 4), ceiling: B('chisel:iron_block', 5), light: B('chisel:froglight', 4),
      bar: B('chisel:neonite', 1, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:nucrete', 4), subWall: B('chisel:nucrete', 0), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('minecraft:iron_bars', 0),
      slope: B('chisel:sheetmetal', 0), trim: B('chisel:neonite', 1, true), support: B('chisel:factoryblock', 15), supportCap: B('chisel:nucrete', 3),
      road: B('chisel:road', 0), roadLine: B('chisel:road', 9), sidewalk: B('chisel:concrete', 0), yard: B('chisel:nucrete', 3), green: B('minecraft:grass', 0), path: B('minecraft:gravel', 0), plaza: B('chisel:concrete', 0), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:lantern', 1),
    },
    // white quartz and porcelain, planted walkways and soft green light
    'Utopia': {
      wall: B('chisel:porcelain', 0), base: B('minecraft:quartz_block', 0), pillar: B('appliedenergistics2:tile.BlockQuartzPillar', 0), skirting: B('minecraft:quartz_block', 1),
      accent: B('etfuturum:concrete', 5), frame: B('minecraft:quartz_block', 0), floor: B('etfuturum:calcite', 0),
      aisle: B('chisel:brutalism', 2), ceiling: B('chisel:laboratoryblock', 9), light: B('appliedenergistics2:tile.BlockQuartzLamp', 0),
      bar: B('chisel:neonite', 5, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('etfuturum:calcite', 0), subWall: B('minecraft:quartz_block', 0), stairs: B('minecraft:quartz_stairs', 0), rail: B('appliedenergistics2:tile.BlockQuartzGlass', 0),
      slope: B('minecraft:quartz_block', 0), trim: B('chisel:neonite', 4, true), support: B('appliedenergistics2:tile.BlockQuartzPillar', 0), supportCap: B('minecraft:quartz_block', 1),
      road: B('etfuturum:concrete', 8), roadLine: B('etfuturum:concrete', 0), sidewalk: B('minecraft:quartz_block', 0), yard: B('minecraft:sandstone', 2), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('minecraft:quartz_block', 0), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:froglight', 0),
    },
    // deepslate and blackstone vaults lit by lanterns
    'Deep bunker': {
      wall: B('etfuturum:deepslate_bricks', 0), base: B('etfuturum:blackstone', 0), pillar: B('chisel:stonebricksmooth', 11), skirting: B('etfuturum:blackstone', 0),
      accent: B('minecraft:stained_hardened_clay', 14), frame: B('etfuturum:tuff', 0), floor: B('chisel:stonebricksmooth', 12),
      aisle: B('chisel:nucrete', 6), ceiling: B('etfuturum:deepslate_bricks', 0), light: B('chisel:lantern', 3),
      bar: B('chisel:lantern', 3), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('etfuturum:cobbled_deepslate', 0), subWall: B('etfuturum:blackstone', 0), stairs: B('etfuturum:deepslate_brick_stairs', 0), rail: B('chisel:iron_bars', 5),
      slope: B('etfuturum:deepslate_bricks', 0), trim: B('chisel:lantern', 3), support: B('chisel:stonebricksmooth', 11), supportCap: B('etfuturum:blackstone', 0),
      road: B('chisel:road', 0), roadLine: B('chisel:road', 9), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:coarse_dirt', 0), plaza: B('etfuturum:blackstone', 0), lampPost: B('minecraft:nether_brick_fence', 0), streetLight: B('chisel:lantern', 1),
    },
  };
}

const DEFAULT = () => ({
  style: 'cross', width: 64, length: 64, rooms: 9, corridor: 4, door: 4, center: 'hub', entrances: ['N', 'S', 'E', 'W'], seed: 7,
  hall: 8, skybridge: true, floatBridges: false, roomH: 14, hubH: 14, corrH: 14, doorH: 7, basement: false, basementH: 4, groundFill: false, floors: 1, storeyH: 6, service: false, serviceH: 2, floorPlans: [], symmetric: false, mirror: false,
  floorStyle: 'aisle', padSize: 'auto', massing: 'none', stairTowers: '0', castlePlan: 'random', castleTowers: 'random', crenels: 'auto', portcullis: false, barbican: false, moat: false, moatWater: false, drawbridge: false, towerRoof: 'auto', flankTowers: false, machicolations: false, bartizans: false, talus: false, grandEntrance: false, perimeterWall: false, bentApproach: false, water: false, parapetLamps: false, corridorEdges: 'light', windows: 'slots', courtyard: 'glass', lightSpacing: 5,
  noLights: false, autoLight: true, floorLights: true, ceilingLights: true, wallBars: true, bands: true, courtWindows: true, courtLights: true, domeGlow: true, hangTurrets: true, streetLamps: true, parapet: true,
  atrium: 2, overhang: 0, pillarSpacing: 8, shapes: true, chamfer: true, trim: true, bevel: true, roofSlope: true,
  palette: null, preset: 'White lab', perRoom: true, roomOverrides: {}, roomNames: {}, locks: [], roomShape: 'rect', roundRoof: 'dome', oddRooms: false,
  origin: [0, 64, 0], facing: 0, gradients: {}, progress: null,
});

let S = DEFAULT();
let LAY = null, LAYS = [], MODEL = null, STATS = null;
const view = { tab: '3d', rot: 0, cut: 99, scale: 0, level: 1, light: false, freeLight: localStorage.getItem('gtnh-freelight') === '1', labels: true, seams: false, tex: localStorage.getItem('gtnh-tex') !== '0', chunks: localStorage.getItem('gtnh-chunks') === '1', ghosts: localStorage.getItem('gtnh-ghosts') === '1' };

// ---------------------------------------------------------------- persistence
const b64u = {
  enc: u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''),
  dec: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
};
async function deflate(str) {
  const s = new Blob([new TextEncoder().encode(str)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function inflate(u8) {
  const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new TextDecoder().decode(await new Response(s).arrayBuffer());
}
const saveLocal = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } };
function adopt(obj) {
  // projects saved before origins became neutral carried one specific site; reset it
  if (obj && String(obj.origin) === '-1238,62,-974') obj = { ...obj, origin: DEFAULT().origin };
  S = { ...DEFAULT(), ...obj };
  // fill roles added since the plan was saved from its preset (or the default palette)
  S.palette = { ...(presets()[S.preset] || presets()['White lab']), ...(S.palette || {}) };
}

// ---------------------------------------------------------------- controls
const NUMS = ['width', 'length', 'rooms', 'hall', 'corridor', 'door', 'floors', 'atrium', 'overhang', 'pillarSpacing', 'storeyH', 'serviceH', 'roomH', 'hubH', 'corrH', 'doorH', 'basementH', 'lightSpacing'];
// a room shape that gives circular rooms (eight-sided ones have flat roofs, not domes)
const roundShape = sh => ['round', 'mixed', 'hub'].includes(sh);
const SELS = ['style', 'roomShape', 'roundRoof', 'center', 'floorStyle', 'padSize', 'massing', 'stairTowers', 'castlePlan', 'castleTowers', 'towerRoof', 'corridorEdges', 'windows', 'courtyard', 'crenels'];
const CHKS = ['basement', 'groundFill', 'service', 'autoLight', 'floorLights', 'ceilingLights', 'wallBars', 'bands', 'courtWindows', 'courtLights', 'domeGlow', 'hangTurrets', 'streetLamps', 'parapet', 'portcullis', 'barbican', 'moat', 'moatWater', 'drawbridge', 'flankTowers', 'machicolations', 'bartizans', 'talus', 'grandEntrance', 'perimeterWall', 'bentApproach', 'water', 'parapetLamps', 'perRoom', 'shapes', 'chamfer', 'trim', 'bevel', 'roofSlope', 'skybridge', 'floatBridges', 'symmetric', 'mirror', 'oddRooms'];
// the Lighting switches that place lights: "No light sources" turns them all off
const LIGHT_SWITCHES = ['floorLights', 'ceilingLights', 'courtLights', 'domeGlow', 'streetLamps', 'autoLight'];
const HINTS = {
  cross: 'A core room with up to four arms, corner labs between them, and enclosed courtyards. 9 rooms gives the classic plan; more rooms split the arms.',
  ring: 'A core inside a ring corridor, with rooms around the outside edge. Set Centre to "Open courtyard" for a cloister.',
  spine: 'One long corridor down the middle with rooms on both sides and a main hall across the centre.',
  grid: 'The footprint split into blocks of rooms with corridors between them, like a campus. Use Shuffle for different splits.',
  pavilion: 'Separate room blocks with open ground between them, joined by hallways. The core sits in the middle; Shuffle changes which blocks the hallways join. Longer hallways leave fewer, smaller blocks in the same footprint.',
  warehouse: 'Rows of long warehouses, each with an office and a wide loading door onto a concrete yard, facing service roads; a cross road links the roads at one end. Every building has its own door and stairs, and light poles line the roads.',
  industrial: 'A wide main road with plots on both sides: factory halls (control room, assembly, storage) behind gravel yards, storage yards behind them, and spur roads between plots.',
  city: 'A street grid with sidewalks. Each block holds one to four buildings with alleys between them, or a parking lot, a park or a paved plaza. Light poles line every curb.',
  village: 'A green with a well in the middle and a village hall facing it; dirt paths wander out to the edges, lined with cottages, each with a garden behind. No roads, so no light poles: hidden ground lights keep it lit.',
  town: 'A paved market square, with a market hall when it is large enough, and streets leaving from the middle of each side. Rows of buildings face the square and the streets, with gardens behind.',
  suburb: 'A main road with cul-de-sacs off both sides, each ending in a turning circle, and a community centre. Houses line the streets behind front lawns, with a driveway to each front door.',
  castle: 'A curtain wall round a bailey, with a tower on each corner and a gatehouse between two gate towers in the middle of the front (south) wall. The towers rise a floor above the wall, with doorways out onto the battlemented wall-walk on its roof. Keep and bailey: a keep stands in the bailey, and the wall holds a passage (rooms when it is wide enough). Quadrangle: ranges of rooms all round inside the wall, round a courtyard. Concentric: a lower outer ring of walls round an inner one. Two wards: a cross wall with a middle gate splits the bailey in two.',
};
// districts: separate buildings on outdoor ground; road width comes from the corridor setting, and the
// number of rooms sets roughly how many buildings

// ---------------------------------------------------------------- per-floor plans
// floor k (1 = the floor above the ground) has its own plan unless set to repeat the one below
const floorPlan = k => planOf(S, k);
const styleName = k => k[0].toUpperCase() + k.slice(1);
function renderFloorPlans() {
  const box = $('floorPlans');
  box.textContent = '';
  if (S.floors > 1 && STYLES[S.style] && STYLES[S.style].district) {
    const p = document.createElement('p'); p.className = 'hint';
    p.textContent = 'In a district every building rises as it stands: each floor repeats the plan of the one below, with its own stairs in every building.';
    box.append(p);
    return;
  }
  for (let k = 1; k < S.floors; k++) {
    const fp = floorPlan(k);
    // keep a floor's room shape only if it set its own: otherwise it goes on following the ground floor
    const set = patch => { const p = { ...floorPlan(k), ...patch }; if (!(S.floorPlans[k - 1] || {}).roomShape) delete p.roomShape; S.floorPlans[k - 1] = p; syncControls(); changed(); };
    const card = document.createElement('div');
    card.className = 'fp';
    const head = document.createElement('div');
    head.className = 'fph';
    const b = document.createElement('b'); b.textContent = `Floor ${k + 1}`;
    const mode = document.createElement('select');
    mode.setAttribute('aria-label', `Plan for floor ${k + 1}`);
    mode.add(new Option('Own plan', 'own')); mode.add(new Option(`Same as floor ${k}`, 'same'));
    mode.value = fp.own ? 'own' : 'same';
    mode.addEventListener('change', () => set({ own: mode.value === 'own' }));
    head.append(b, mode);
    card.append(head);
    if (fp.own) {
      const row = (label, el) => { const g = document.createElement('div'); g.className = 'fpg'; const l = document.createElement('label'); l.textContent = label; g.append(l, el); return g; };
      const st = document.createElement('select');
      // a district's streets are on the ground, so upper floors take a district style only to follow the ground floor's
      for (const key of Object.keys(STYLES)) if (!STYLES[key].district || key === S.style) st.add(new Option(styleName(key), key));
      st.value = fp.style; st.setAttribute('aria-label', `Style for floor ${k + 1}`);
      st.addEventListener('change', () => set({ style: st.value }));
      st.style.width = '120px';
      const rooms = document.createElement('input');
      rooms.className = 'num'; rooms.type = 'number'; rooms.min = 1; rooms.max = 40; rooms.value = fp.rooms;
      rooms.setAttribute('aria-label', `Rooms on floor ${k + 1}`);
      rooms.addEventListener('change', () => set({ rooms: Math.max(1, Math.min(40, +rooms.value | 0)) }));
      const shuffle = document.createElement('button');
      shuffle.className = 'chip'; shuffle.type = 'button'; shuffle.textContent = 'Shuffle';
      shuffle.addEventListener('click', () => set({ seed: 1 + Math.floor(Math.random() * 99999) }));
      // room shape: as the ground floor (nothing stored) or one of its own
      const sh = document.createElement('select');
      sh.add(new Option('As floor 1', ''));
      for (const o of $('roomShape').options) sh.add(new Option(o.text, o.value));
      sh.value = (S.floorPlans[k - 1] || {}).roomShape || '';
      sh.setAttribute('aria-label', `Room shape for floor ${k + 1}`);
      sh.addEventListener('change', () => { const p = { ...(S.floorPlans[k - 1] || floorPlan(k)) }; if (sh.value) p.roomShape = sh.value; else delete p.roomShape; S.floorPlans[k - 1] = p; syncControls(); changed(); });
      sh.style.width = '120px';
      const sr = row('Layout', st); sr.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      const shr = row('Room shape', sh); shr.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      const rr = row('Rooms', rooms);
      const vr = row('Variation', shuffle); vr.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      card.append(sr, shr, rr, vr);
    }
    box.append(card);
  }
}

function syncControls() {
  const st = $('style');
  if (!st.options.length) for (const [k, v] of Object.entries(STYLES)) st.add(new Option(v.label, k));
  for (const k of NUMS) { $(k).value = S[k]; if ($(k + 'R')) $(k + 'R').value = S[k]; }
  for (const k of SELS) $(k).value = S[k];
  for (const k of CHKS) $(k).checked = !!S[k];
  $('allowSeams').checked = !!S.allowSeams;
  $('noLights').checked = !!S.noLights;
  // with no light sources, the switches for placing lights do nothing
  for (const k of LIGHT_SWITCHES) { $(k).disabled = !!S.noLights; $(k).closest('label').classList.toggle('off', !!S.noLights); }
  document.querySelectorAll('[data-dir]').forEach(c => c.checked = S.entrances.includes(c.dataset.dir));
  $('seed').value = S.seed;
  syncProgress();
  [$('ox').value, $('oy').value, $('oz').value] = S.origin;
  $('facing').value = String(S.facing | 0);
  $('styleHint').textContent = HINTS[S.style] || '';
  $('centerF').hidden = !(S.style === 'ring' || S.style === 'spine');
  const district = !!STYLES[S.style]?.district;
  $('entrF').hidden = district;                     // every building has its own front door
  setLabel($('roomsLbl'), district ? 'Number of buildings (about)' : 'Number of rooms (including the core or main hall)');
  setLabel($('corridorLbl'), district ? 'Road width (asphalt is one wider)' : 'Corridor width');
  $('floatBridgesF').hidden = S.style !== 'pavilion' || S.floors < 2;
  $('skybridgeF').hidden = $('hallF').hidden = !(S.style === 'pavilion' || Array.from({ length: S.floors - 1 }, (_, k) => floorPlan(k + 1)).some(f => f.own && f.style === 'pavilion'));
  $('basementF').hidden = $('basementHint').hidden = $('groundFillL').hidden = !S.basement;
  $('pavF').hidden = $('hallF').hidden && $('floatBridgesF').hidden;
  $('hangTurretsF').hidden = S.style !== 'tower' || S.floors < 2;
  $('castleF').hidden = S.style !== 'castle';
  $('grandEntranceF').hidden = !!STYLES[S.style]?.district && S.style !== 'castle';
  $('perimeterWallF').hidden = S.style === 'castle';
  $('bentApproachF').hidden = S.style === 'castle' || !!STYLES[S.style]?.district || !S.perimeterWall;
  $('drawbridgeL').hidden = $('moatWaterL').hidden = !S.moat;
  $('moatHint').hidden = !S.moat || !!S.moatWater;
  $('storeyHF').hidden = $('floorsHint').hidden = $('atriumF').hidden = $('overhangF').hidden = $('heightsHint').hidden = S.floors < 2;
  // a castle's wall-walks are reached from the towers on the same level: no service floors or overhangs
  if (S.style === 'castle') $('overhangF').hidden = $('atriumF').hidden = true;
  $('upperF').hidden = S.floors < 2;
  $('pillarSpacingF').hidden = S.floors < 2 || !S.overhang;
  $('massingF').hidden = $('massingHint').hidden = S.floors < 2 || !!STYLES[S.style]?.district || !!STYLES[S.style]?.repeat;
  $('stairTowersF').hidden = $('stairTowersHint').hidden = S.floors < 2 || !STAIR_TOWER_STYLES.includes(S.style);
  if (stairTowersOn(S)) $('overhangF').hidden = $('pillarSpacingF').hidden = true;
  $('padSizeF').hidden = S.floorStyle !== 'pads' && !Object.values(S.roomOverrides || {}).some(o => o.floor === 'pads');
  $('serviceC').hidden = S.floors < 2 || S.style === 'castle';
  $('serviceF').hidden = $('serviceHint').hidden = !S.service || S.floors < 2 || S.style === 'castle';
  $('atrium').max = $('atriumR').max = S.floors;
  $('shapesF').hidden = !S.shapes;
  const anyRound = roundShape(S.roomShape) || !!STYLES[S.style]?.round || Array.from({ length: S.floors - 1 }, (_, k) => floorPlan(k + 1)).some(f => f.own && roundShape(f.roomShape));
  $('roundRoofF').hidden = $('roundHint').hidden = !anyRound;
  renderFloorPlans();
  [...$('center').options].forEach(o => o.hidden = (S.style === 'ring' && o.value === 'none') || (S.style === 'spine' && o.value === 'courtyard'));
  renderRoles();
  summarize();
  syncLocks();
}

// short summary of each section's settings, shown in its header so closed sections still say what they hold
function summarize() {
  // odd room sizes: the footprint is made odd (a block more, or less at the largest), so say what it is
  const ow = oddSize(S.width | 0), ol = oddSize(S.length | 0);
  $('oddHint').hidden = !S.oddRooms;
  $('oddHint').textContent = ow !== (S.width | 0) || ol !== (S.length | 0)
    ? `Footprint ${ow} × ${ol}: an odd footprint, so rooms centred on it come out odd too. Walls move a block where a room needs it; a wall that can't move stays a block thicker.`
    : 'Walls move a block where a room needs it; a wall that can\'t move stays a block thicker.';
  const on = (k, t) => S[k] ? [t] : [];
  const style = (STYLES[S.style]?.label || S.style).split(' (')[0];
  const sums = {
    sumLayout: `${style}, ${S.oddRooms ? `${oddSize(S.width | 0)}×${oddSize(S.length | 0)}` : `${S.width}×${S.length}`}, ${S.rooms} ${STYLES[S.style]?.district ? 'buildings' : `${{ round: 'round ', mixed: '', hub: '', octagon: 'eight-sided ', octmixed: '' }[S.roomShape] ?? ''}${S.oddRooms ? 'odd-sized ' : ''}rooms`}`,
    sumFloors: [S.floors < 2 ? '1 floor' : `${S.floors} floors`, ...(S.floors > 1 && (S.atrium | 0) > 1 ? [`atrium ×${S.atrium}`] : []), ...(S.floors > 1 && S.overhang && !stairTowersOn(S) ? [`overhang ${S.overhang}`] : []), ...(stairTowersOn(S) ? [`${S.stairTowers} stair tower${S.stairTowers > 1 ? 's' : ''}`] : []), ...(S.floors > 1 && S.massing && S.massing !== 'none' && !STYLES[S.style]?.district && !STYLES[S.style]?.repeat ? [`massing: ${S.massing === 'hero' ? 'hero tower' : S.massing}`] : []), ...(S.basement ? [`basement ${S.basementH}`] : []), ...(S.floors > 1 && S.service ? ['service floors'] : [])].join(', '),
    sumHeights: `rooms ${S.roomH}, core ${S.hubH}, corridors ${S.corrH}`,
    sumBlocks: (S.preset || (S.paletteFrom ? `${S.paletteFrom}, new palette` : 'custom')) + (S.progress ? ` · ${S.progress}` : ''),
    sumAngles: S.shapes ? [...on('chamfer', 'chamfers'), ...on('bevel', 'corners'), ...on('roofSlope', 'roof edges')].join(', ') || 'on' : 'off',
    sumDetails: [`${S.windows === 'none' ? 'no' : S.windows} windows`, ...on('parapet', 'parapet'), ...on('machicolations', 'machicolations'), ...on('bartizans', 'bartizans'), ...on('talus', 'talus'), ...(S.grandEntrance && (!STYLES[S.style]?.district || S.style === 'castle') ? ['grand entrance'] : []), ...on('water', 'water'), ...(S.perimeterWall && S.style !== 'castle' ? [S.bentApproach && !STYLES[S.style]?.district ? 'perimeter wall, bent approach' : 'perimeter wall'] : [])].join(', '),
    sumLight: S.noLights ? 'no light sources' : `every ${S.lightSpacing}${S.autoLight ? ', no dark spots' : ''}`,
    sumRooms: S.perRoom ? 'own colours' : 'one accent',
    sumPlace: S.origin.join(' ') + (S.facing & 3 ? ` · turned ${['', '90° clockwise', '180°', '90° anticlockwise'][S.facing & 3]}` : ''),
  };
  for (const [id, t] of Object.entries(sums)) if ($(id)) $(id).textContent = t;
}

// ---------------------------------------------------------------- randomizer
// try random settings until a candidate passes check.js, so every random base is usable
let undoStack = [];
// the locked settings and the ones locked with them, with their current values
function lockedValues(st) {
  const fixed = {};
  for (const k of st.locks || []) for (const key of [k, ...(LOCK_WITH[k] || [])]) fixed[key] = JSON.parse(JSON.stringify(st[key] ?? null));
  return fixed;
}

// ---------------------------------------------------------------- locks
// a padlock beside every setting Randomize changes; a locked setting keeps its value
const LOCKABLE = [...NUMS, ...SELS, ...CHKS.filter(k => k !== 'autoLight'), 'entrances', 'seed', 'preset'];
const PADLOCK = open => `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.5" fill="currentColor"/><path d="${open ? 'M5 7V5a3 3 0 0 1 5.8-1' : 'M5 7V5a3 3 0 0 1 6 0v2'}" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
function lockHost(k) {
  if (k === 'entrances') return document.querySelector('.dirs').closest('.fld').querySelector(':scope>span');
  if (k === 'seed') return document.querySelector('label[for=seed]');
  if (k === 'preset') return $('presetLbl');
  const el = $(k);
  return el.type === 'checkbox' ? el.closest('label') : el.closest('.fld').querySelector(':scope>span');
}
// change a label's words but keep the buttons inside it (its padlock and info button)
function setLabel(el, text) {
  const t = [...el.childNodes].find(n => n.nodeType === 3);
  if (t) t.data = text; else el.prepend(text);
}
function addLocks() {
  for (const k of LOCKABLE) {
    const host = lockHost(k);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lk'; b.dataset.lock = k;
    b.setAttribute('aria-label', `Lock "${host.textContent.trim()}" when randomizing`);
    b.title = 'Lock: Randomize keeps this setting';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); toggleLocks([k]); });
    host.classList.add('haslk'); host.append(b);
  }
  // a padlock in each panel's header locks or unlocks every setting in it, and in the windows it opens
  document.querySelectorAll('.ctl .pnl[data-pnl]').forEach(d => {
    const keys = [...document.querySelectorAll(`[data-pnl="${d.dataset.pnl}"] .lk[data-lock]`)].map(b => b.dataset.lock);
    if (!keys.length) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lk sect'; b.dataset.keys = keys.join(' ');
    b.setAttribute('aria-label', `Lock every setting in ${d.querySelector('.ph h2').textContent} when randomizing`);
    b.title = 'Lock or unlock this whole section';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); toggleLocks(keys); });
    d.querySelector('.ph').append(b);
  });
  $('bUnlock').addEventListener('click', () => { S.locks = []; syncLocks(); saveLocal(); });
}
// lock all of keys, or unlock them if they are all locked already
function toggleLocks(keys) {
  const all = keys.every(k => S.locks.includes(k));
  S.locks = all ? S.locks.filter(k => !keys.includes(k)) : [...new Set([...S.locks, ...keys])];
  syncLocks(); saveLocal();
}
function syncLocks() {
  S.locks = (S.locks || []).filter(k => LOCKABLE.includes(k));
  document.querySelectorAll('.lk').forEach(b => {
    const keys = b.dataset.lock ? [b.dataset.lock] : b.dataset.keys.split(' ');
    const n = keys.filter(k => S.locks.includes(k)).length;
    const state = n === keys.length ? 'true' : n ? 'mixed' : 'false';
    b.setAttribute('aria-pressed', state);
    b.innerHTML = PADLOCK(state === 'false');
  });
  const n = S.locks.length;
  $('lockNote').hidden = !n;
  $('lockCount').textContent = `${n} setting${n === 1 ? '' : 's'} locked`;
}
function randomize() {
  const before = JSON.parse(JSON.stringify(S));
  // with a progress set, the themes the player can make every block of (or, if none, any theme, adapted)
  const all = Object.keys(presets()), p = progIdx();
  const fit = p < 0 ? all : all.filter(n => presetTier(n) <= p);
  const names = fit.length ? fit : all;
  $('busy').classList.add('on');
  setTimeout(() => {
    let tried = 0, found = null, last = [];
    // slope seams (sloped edges that don't line up) count as a problem unless "Allow slope seams" is on
    const seamOnly = isSeamWarning;
    for (; tried < 15 && !found; tried++) {
      S = { ...JSON.parse(JSON.stringify(before)), ...randomSettings(Math.random, names, lockedValues(before), { symmetric: before.symmetric, mirror: before.mirror }) };
      // a new theme starts without gradients (they were made from the old theme's blocks)
      if (!before.locks.includes('preset')) {
        S.palette = { ...presets()[S.preset] }; S.gradients = {}; S.paletteFrom = null;
        if (p >= 0 && presetTier(S.preset) > p) { adaptToTier(); S.paletteFrom = `${S.preset} for ${S.progress}`; S.preset = null; }
      }
      try {
        // every check but the dark spots first, then the lighting only for a candidate that passes them,
        // so a candidate that fails anyway costs no lighting
        const r = compute(false);
        const check = () => {
          last = problems(r.plan.lays, r.model, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights });
          if (before.allowSeams) last = last.filter(w => !seamOnly(w));
        };
        check();
        if (!last.length) { lightUp(r); check(); }
        if (!last.length) found = r;
      } catch (e) { last = [String(e.message || e)]; }
    }
    if (!found) {
      S = before;
      $('randNote').textContent = `No usable base in ${tried} tries (last problem: ${last[0]}). Try again${seamOnly(last[0] || '') ? ', or turn on "Allow slope seams" to keep bases whose sloped edges don\'t all line up' : ''}.`;
      $('busy').classList.remove('on');
      return;
    }
    undoStack.push(before); if (undoStack.length > 20) undoStack.shift();
    $('bUndo').disabled = false;
    $('randNote').textContent = `Base ${tried === 1 ? 'passed' : `found in ${tried} tries, passed`} the check: every room reachable and usable${S.noLights ? '' : ', no dark spots'}${found.model.seams.length ? `; ${found.model.seams.length} slope seam${found.model.seams.length > 1 ? 's' : ''} allowed` : ''}. Undo goes back to your previous settings.`;
    markPreset();
    syncControls(); run(found); saveLocal();
  }, 20);
}
function undo() {
  if (!undoStack.length) return;
  S = { ...undoStack.pop(), locks: S.locks };                       // undo changes settings, not locks
  $('bUndo').disabled = !undoStack.length;
  markPreset();
  syncControls(); changed();
}

let timer = 0;
function changed(rebuild = true) {
  saveLocal();
  summarize();
  if (!rebuild) return;
  clearTimeout(timer);
  $('busy').classList.add('on');
  timer = setTimeout(run, 30);
}

function bindControls() {
  addLocks();
  for (const k of NUMS) {
    const n = $(k), r = $(k + 'R');
    const set = v => { const x = Math.round(+v); if (!Number.isFinite(x)) return; S[k] = Math.max(+n.min, Math.min(+n.max, x)); n.value = S[k]; if (r) r.value = S[k]; if (k === 'floors' || k === 'overhang') syncControls(); changed(); };
    n.addEventListener('change', () => set(n.value));
    if (r) r.addEventListener('input', () => set(r.value));
  }
  for (const k of SELS) $(k).addEventListener('change', () => {
    S[k] = $(k).value;
    if (k === 'style' && S.style === 'tower' && S.roundRoof === 'dome') { S.roundRoof = 'spire'; }   // towers wear spires
    syncControls(); changed();
  });
  for (const k of CHKS) $(k).addEventListener('change', () => {
    S[k] = $(k).checked;
    // Mirror one axis or Mirror both axes: one or the other
    if (S[k] && (k === 'symmetric' || k === 'mirror')) { const o = k === 'symmetric' ? 'mirror' : 'symmetric'; S[o] = false; $(o).checked = false; }
    if (['basement', 'service', 'shapes', 'portcullis', 'moat', 'moatWater', 'drawbridge', 'bartizans', 'perimeterWall'].includes(k)) syncControls(); changed(); });
  document.querySelectorAll('[data-dir]').forEach(c => c.addEventListener('change', () => {
    S.entrances = [...document.querySelectorAll('[data-dir]')].filter(x => x.checked).map(x => x.dataset.dir); changed();
  }));
  $('seed').addEventListener('change', () => { S.seed = Math.max(1, +$('seed').value | 0); changed(); });
  // colour theme: a setting of this browser, not of the plan, so it is kept apart from saved plans and share links
  const themeBtns = [...document.querySelectorAll('[data-theme]')];
  const setTheme = t => {
    document.documentElement.style.colorScheme = t === 'auto' ? '' : t;
    themeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === t)));
    try { t === 'auto' ? localStorage.removeItem('gtnh-theme') : localStorage.setItem('gtnh-theme', t); } catch (e) { /* storage blocked */ }
  };
  let saved = 'auto'; try { saved = localStorage.getItem('gtnh-theme') || 'auto'; } catch (e) { /* storage blocked */ }
  setTheme(saved);
  themeBtns.forEach(b => b.addEventListener('click', () => setTheme(b.dataset.theme)));
  $('bRandom').addEventListener('click', randomize);
  $('allowSeams').addEventListener('change', () => { S.allowSeams = $('allowSeams').checked; saveLocal(); });
  $('noLights').addEventListener('change', () => { S.noLights = $('noLights').checked; syncControls(); changed(); });
  $('bUndo').addEventListener('click', undo);
  $('bShuffle').addEventListener('click', () => { S.seed = 1 + Math.floor(Math.random() * 99999); $('seed').value = S.seed; changed(); });
  for (const [i, k] of ['ox', 'oy', 'oz'].entries()) $(k).addEventListener('change', () => { S.origin[i] = +$(k).value | 0; changed(false); drawView(); renderResults(); });
  $('facing').addEventListener('change', () => { S.facing = (+$('facing').value | 0) & 3; syncControls(); changed(false); drawView(); renderResults(); });
  $('bRecolor').addEventListener('click', () => {
    const rot = 1 + Math.floor(Math.random() * ACCENT_SEQ.length);
    S.accentShift = rot; S.roomOverrides = {}; changed();
  });
  $('bResetRooms').addEventListener('click', () => { S.roomOverrides = {}; S.roomNames = {}; S.accentShift = 0; changed(); });
  // presets, each with the tier its blocks need
  const pr = $('presets');
  for (const name of Object.keys(presets())) {
    const b = document.createElement('button');
    b.className = 'chip'; b.type = 'button'; b.dataset.name = name;
    b.innerHTML = '<span></span> <small class="tier"></small><span class="tstrip"></span>';
    b.firstChild.textContent = name;
    for (const k of THEME_STRIP) b.lastChild.append(swatch(presets()[name][k]));
    b.setAttribute('aria-pressed', String(S.preset === name));
    b.addEventListener('click', () => { S.preset = name; S.paletteFrom = null; S.palette = presets()[name]; markPreset(); renderRoles(); changed(); });
    pr.append(b);
  }
  // the cutaway: click a block to choose its part; it can be hidden for a shorter panel
  const cv = $('cutCv');
  const cellAt = e => { const r = cv.getBoundingClientRect(), rows = cv._rows || []; const y = Math.floor((e.clientY - r.top) / r.height * rows.length), c = Math.floor((e.clientX - r.left) / r.width * (rows[0] || []).length); const k = rows[y]?.[c]; return k && k !== 'soil' ? k : null; };
  cv.addEventListener('click', e => { const k = cellAt(e); if (k) pickPart(k); });
  cv.addEventListener('dblclick', e => { const k = cellAt(e); if (k) changeBlock(ROLE[k]); });
  cv.addEventListener('mousemove', e => { const k = cellAt(e); cv.title = k ? ROLE[k].label : ''; cv.style.cursor = k ? 'pointer' : 'default'; });
  const cutShown = on => {
    $('cutBox').hidden = !on; $('bCut').textContent = on ? 'Hide picture' : 'Show picture';
    $('bCut').setAttribute('aria-expanded', String(on)); localStorage.setItem('gtnh-cut', on ? '1' : '0');
  };
  cutShown(localStorage.getItem('gtnh-cut') !== '0');
  $('bCut').addEventListener('click', () => { cutShown($('cutBox').hidden); renderRoles(); });
  // My progress
  const sel = $('progress');
  sel.add(new Option('Not set: every block', ''));
  for (const t of CAT.tiers) sel.add(new Option(t, t));
  sel.addEventListener('change', () => { S.progress = sel.value || null; syncProgress(); renderRoles(); changed(); });   // rooms' colours keep to it too
  $('bAdapt').addEventListener('click', () => {
    undoStack.push(JSON.parse(JSON.stringify(S))); if (undoStack.length > 20) undoStack.shift();
    $('bUndo').disabled = false;
    const swaps = adaptToTier();
    if (S.preset) { S.paletteFrom = `${S.preset} for ${S.progress}`; S.preset = null; }
    const done = swaps.filter(w => w.to), none = swaps.filter(w => !w.to);
    $('adaptNote').hidden = false;
    $('adaptNote').textContent = (done.length ? `Swapped ${done.map(w => `${w.from.label} (${tierName(w.from.tier)}) for ${w.to.label} (${tierName(w.to.tier)})`).join('; ')}.` : '') +
      (none.length ? ` Nothing you can make yet stands in for ${none.map(w => w.from.label).join(', ')}.` : '') + ' Undo goes back.';
    markPreset(); renderRoles(); changed();
  });
}
// the preset buttons: which is chosen, and the tier each needs (marked when it's past the player's)
function markPreset() {
  const p = progIdx();
  const name = S.preset || (S.paletteFrom ? `${S.paletteFrom}, new palette` : 'Custom blocks');
  $('themeName').textContent = name;
  $('themeTier').textContent = S.preset ? tierName(presetTier(S.preset)) : '';
  if (S.preset) $('themeTier').dataset.tier = presetTier(S.preset); else delete $('themeTier').dataset.tier;
  $('themeStrip').replaceChildren(...THEME_STRIP.map(k => swatch(S.palette[k])));
  $('presets').querySelectorAll('.chip').forEach(c => {
    c.setAttribute('aria-pressed', String(c.dataset.name === S.preset));
    const t = presetTier(c.dataset.name);
    c.querySelector('.tier').textContent = tierName(t); c.dataset.tier = t;
    c.classList.toggle('above', p >= 0 && t > p);
    c.title = p >= 0 && t > p ? `Needs ${tierName(t)}: some of its blocks are past your progress (${S.progress})` : `Every block can be made by ${tierName(t)}`;
  });
}
// the progress setting, and what depends on it: the filters, the preset badges, the Adapt button
function syncProgress() {
  setProgress(progIdx());
  $('progress').value = S.progress || '';
  $('tierLine').textContent = S.progress ? `progress: ${S.progress}` : '';
  markPreset();
  syncAdapt();
}
function syncAdapt() {
  const above = aboveTier();
  $('bAdapt').hidden = !above.length;
  const n = new Set(above.map(a => `${a.row.id}:${a.row.meta}`)).size;
  $('bAdapt').textContent = `Adapt to my tier (${n} block${n > 1 ? 's' : ''})`;
  $('bAdapt').title = `Swap the blocks you can't make yet at ${S.progress} for the nearest in colour you can: ${[...new Set(above.map(a => `${a.row.label} (${tierName(a.row.tier)})`))].join(', ')}`;
}

function swatch(r, cls = 'sw') {
  const i = info(r);
  const d = document.createElement('span');
  d.className = cls + (i && i.glow ? ' glow' : '') + (i && i.flags & 1 ? ' glass' : '');
  paint(d, i);
  return d;
}
// a swatch's look: the block's texture over its average colour. Each texture is cut from the atlas into
// its own small image (cached), so a swatch of any size shows just its tile, never a sliver of the next.
const TILE_URL = new Map();
function tileURL(t) {
  if (TILE_URL.has(t)) return TILE_URL.get(t);
  const { img, cols } = atlasInfo();
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  c.getContext('2d').drawImage(img, (t % cols) * 16, Math.floor(t / cols) * 16, 16, 16, 0, 0, 16, 16);
  const u = c.toDataURL();
  TILE_URL.set(t, u);
  return u;
}
function paint(el, r) {
  el.style.background = `#${r ? r.color : '000'}`;
  delete el.dataset.tile;
  if (!r || !(r.tile >= 0)) return;
  const u = tileURL(r.tile);
  if (!u) { el.dataset.tile = r.tile; return; }          // painted once the atlas arrives
  el.style.backgroundImage = `url(${u})`;
  el.style.backgroundSize = '100% 100%';
}
// swatches drawn before the atlas arrived
function paintWaiting() {
  for (const el of document.querySelectorAll('[data-tile]')) {
    const u = tileURL(+el.dataset.tile);
    if (u) { el.style.backgroundImage = `url(${u})`; el.style.backgroundSize = '100% 100%'; delete el.dataset.tile; }
  }
}

// whether a part's block matters for the current settings (the Blocks list shows only those)
function roleShown(r) {
  if (r.sub && !S.basement) return false;
  if (r.stairs && !S.basement && S.floors < 2) return false;
  if (r.shapes && !S.shapes) return false;
  if (r.overhang && (S.floors < 2 || !S.overhang)) return false;
  if (r.ground && !STYLES[S.style]?.district && !(S.perimeterWall && !STYLES[S.style]?.castle && ['yard', 'sidewalk'].includes(r.key))) return false;
  if (r.spire && S.roundRoof !== 'spire' && !S.bartizans && !(S.style === 'castle' && S.towerRoof === 'spire')) return false;
  if (r.castle && !(S.style === 'castle' && S[r.castle] && (r.castle !== 'drawbridge' || S.moat))) return false;
  return true;
}
// the Blocks panel's parts: a cutaway of the build, the chosen part, and every part in groups
const THEME_STRIP = ['wall', 'base', 'pillar', 'accent', 'floor', 'aisle', 'ceiling', 'light'];
const PART_GROUPS = [
  ['Walls', ['wall', 'base', 'pillar', 'skirting', 'accent', 'frame']],
  ['Floors and ceilings', ['floor', 'aisle', 'ceiling', 'spire']],
  ['Lights and glass', ['light', 'bar', 'trim', 'window', 'glass']],
  ['Stairs and basement', ['stairs', 'rail', 'subFloor', 'subWall']],
  ['Slopes and supports', ['slope', 'support', 'supportCap']],
  ['Outdoors', ['road', 'roadLine', 'sidewalk', 'yard', 'green', 'path', 'plaza', 'lampPost', 'streetLight']],
  ['Castle', ['portcullis', 'bridgeDeck', 'bridgeFrame', 'chain']],
];
const ROLE = Object.fromEntries(ROLES.map(r => [r.key, r]));
let selPart = localStorage.getItem('gtnh-part') || 'wall';
const partOpen = new Set();                    // groups the user opened besides the chosen part's
const gradsOf = k => GRADIENT_PARTS.filter(p => p.role === k && partShown(p));
// the cutaway: rows of part keys from the roof down ('' is air, 'soil' the ground under a plain base)
function cutCells() {
  const W = 20, rows = [];
  const on = k => ROLE[k] && roleShown(ROLE[k]);
  const or = (k, d) => on(k) ? k : d;
  const row = f => { const r = []; for (let c = 0; c < W; c++) r.push(f(c)); rows.push(r); };
  const edge = c => c < 2 || c > W - 3;
  row(c => S.parapet ? (edge(c) || c % 3 === 0 ? 'base' : '') : '');
  row(c => S.ceilingLights && c % 6 === 3 && !edge(c) ? 'light' : 'ceiling');
  const stairs = on('stairs') && S.floors > 1;
  const storey = (top, door) => {
    const H = 7;
    for (let y = 0; y < H; y++) row(c => {
      if (edge(c)) return 'pillar';
      if (y === 0 && (c === 2 || c === W - 3) && on('slope') && S.chamfer) return 'slope';
      if (y === 0 && on('trim') && S.trim && c > 2 && c < W - 3 && c % 4 === 1) return 'trim';
      if (y === 1 && S.bands) return 'accent';
      if (y === H - 1) return 'skirting';
      if (door && c >= 7 && c <= 10 && y >= 2) return c === 7 || c === 10 || y === 2 ? 'frame' : '';
      if (door && stairs && y >= 1) { const st = 12 + (H - 1 - y); if (c === st) return 'stairs'; if (c === st - 1 && y > 1 && on('rail')) return 'rail'; }
      if (!door && S.windows !== 'none' && (c === 5 || c === 14) && y >= 2 && y <= H - 3) return 'window';
      if (!door && S.wallBars && (c === 9 || c === 10) && y >= 2) return 'bar';
      return 'wall';
    });
  };
  const floor = lights => row(c => edge(c) ? 'pillar' : c >= 8 && c <= 11 ? 'aisle' : lights && S.floorLights && c % 5 === 2 ? 'light' : 'floor');
  if (S.floors > 1) { storey(rows.length, false); floor(true); }
  storey(rows.length, true); floor(false);
  if (on('subFloor')) {
    for (let y = 0; y < 3; y++) row(c => edge(c) ? 'subWall' : '');
    row(c => edge(c) ? 'subWall' : 'subFloor');
  }
  row(c => on('green') ? (c >= 7 && c <= 10 ? or('path', 'green') : c > 14 ? or('sidewalk', 'green') : 'green') : 'soil');
  return rows;
}
function drawCut() {
  const cv = $('cutCv'), rows = cutCells(), W = rows[0].length, px = 20;
  cv.width = W * px; cv.height = rows.length * px;
  const x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0c0e12'; x.fillRect(0, 0, cv.width, cv.height);
  const { img, cols } = atlasInfo();
  const order = [], at = {};
  rows.forEach((r, y) => r.forEach((k, c) => {
    if (!k) return;
    if (k === 'soil') { x.fillStyle = y === rows.length - 1 ? '#5b7f35' : '#6b4f33'; x.fillRect(c * px, y * px, px, px); return; }
    if (!order.includes(k)) { order.push(k); }
    (at[k] = at[k] || []).push([y, c]);
    const b = info(S.palette[k]) || (k === 'spire' ? info(S.palette.accent) : null);
    x.fillStyle = '#' + (b ? b.color : '555555'); x.fillRect(c * px, y * px, px, px);
    if (img && b && b.tile >= 0) x.drawImage(img, (b.tile % cols) * 16, Math.floor(b.tile / cols) * 16, 16, 16, c * px, y * px, px, px);
  }));
  // the chosen part: every one of its blocks outlined
  x.strokeStyle = '#f2c200'; x.lineWidth = 2;
  for (const [y, c] of at[selPart] || []) x.strokeRect(c * px + 1, y * px + 1, px - 2, px - 2);
  cv._rows = rows;
  // a numbered pin on a typical block of each part
  const pins = $('cutPins'); pins.textContent = '';
  const nums = {};
  const placed = [];
  order.forEach((k, i) => {
    nums[k] = i + 1;
    // the block of the part farthest from the pins already placed, nearer the part's middle on a tie
    const cells = at[k], mid = cells[Math.floor(cells.length / 2)];
    let best = mid, score = -1e9;
    for (const [y, c] of cells) {
      const d = placed.length ? Math.min(...placed.map(([py, pc]) => Math.hypot(py - y, pc - c))) : 9;
      const sc = Math.min(d, 3) * 10 - Math.hypot(y - mid[0], c - mid[1]) * .1;
      if (sc > score) { score = sc; best = [y, c]; }
    }
    placed.push(best);
    const [y, c] = best;
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = i + 1; b.title = ROLE[k].label;
    b.setAttribute('aria-label', `${ROLE[k].label} (${i + 1})`); b.setAttribute('aria-pressed', String(k === selPart));
    b.style.left = `${(c + .5) / W * 100}%`; b.style.top = `${(y + .5) / rows.length * 100}%`;
    b.addEventListener('click', () => pickPart(k));
    pins.append(b);
  });
  return nums;
}
function pickPart(k, open = true) {
  selPart = k; localStorage.setItem('gtnh-part', k);
  renderRoles();
  if (open) $('roles').querySelector(`.ptile[data-part="${k}"]`)?.scrollIntoView({ block: 'nearest' });
}
function changeBlock(r) {
  openPicker(`Block for: ${r.label}`, S.palette[r.key], ref => {
    S.palette[r.key] = ref; S.preset = null;
    markPreset();
    renderRoles(); changed();
  });
}
// a part's block, its name and whether the player can make it yet
function partText(r) {
  const i = info(S.palette[r.key]);
  let t = i ? i.label : r.spire ? 'Each room\'s accent colour' : '—', above = false;
  if (i && !canMake(i)) { above = true; t += ` · needs ${tierName(i.tier)}`; }
  return { i, t, above };
}
function renderRoles() {
  const shown = ROLES.filter(roleShown);
  if (!shown.some(r => r.key === selPart)) selPart = shown[0].key;
  const nums = $('cutBox').hidden ? {} : drawCut();
  // the chosen part
  const r = ROLE[selPart], { t, above } = partText(r);
  const box = $('psel'); box.textContent = '';
  const b = document.createElement('b');
  if (nums[r.key]) { const n = document.createElement('span'); n.className = 'pnum'; n.textContent = nums[r.key]; b.append(n); }
  b.append(r.label);
  const sm = document.createElement('small'); sm.textContent = t; sm.title = r.hint;
  const acts = document.createElement('div'); acts.className = 'presets';
  const ch = document.createElement('button'); ch.type = 'button'; ch.className = 'chip'; ch.id = 'bPart'; ch.textContent = 'Change block…';
  ch.title = above ? `${r.hint}. Needs ${tierName(info(S.palette[r.key]).tier)}; your progress is ${S.progress}.` : r.hint;
  ch.addEventListener('click', () => changeBlock(r));
  acts.append(ch);
  box.append(swatch(S.palette[r.key]), b, sm, acts);
  const gs = gradsOf(r.key);
  if (gs.length) {
    const g = document.createElement('div'); g.className = 'pgr';
    for (const p of gs) g.append(gradButton(p));
    box.append(g);
  }
  // every part, in groups
  const list = $('roles'); list.textContent = '';
  const grouped = new Set(PART_GROUPS.flatMap(([, ks]) => ks));
  const groups = [...PART_GROUPS, ['Other', ROLES.map(x => x.key).filter(k => !grouped.has(k))]];
  for (const [name, keys] of groups) {
    const rs = keys.map(k => ROLE[k]).filter(x => x && roleShown(x));
    if (!rs.length) continue;
    const cat = document.createElement('div');
    const open = rs.some(x => x.key === selPart) || partOpen.has(name);
    cat.className = 'pcat' + (open ? '' : ' shut');
    const hd = document.createElement('button');
    hd.type = 'button'; hd.className = 'pcath'; hd.setAttribute('aria-expanded', String(open));
    hd.innerHTML = '<span></span> <span class="n"></span><span class="tstrip"></span>';
    hd.firstChild.textContent = name; hd.children[1].textContent = rs.length;
    hd.lastChild.append(...rs.map(x => swatch(S.palette[x.key])));
    hd.addEventListener('click', () => {
      const now = cat.classList.toggle('shut');
      hd.setAttribute('aria-expanded', String(!now));
      now ? partOpen.delete(name) : partOpen.add(name);
    });
    const tiles = document.createElement('div'); tiles.className = 'ptiles';
    for (const x of rs) {
      const { t, above } = partText(x);
      const tb = document.createElement('button');
      const hasG = gradsOf(x.key);
      tb.type = 'button'; tb.className = 'sbtn ptile' + (above ? ' above' : '') + (hasG.length ? ' hasg' : '');
      tb.dataset.part = x.key; tb.setAttribute('aria-pressed', String(x.key === selPart));
      tb.title = `${x.hint}${hasG.length ? '. Can take a gradient' : ''}. Double-click to change its block.`;
      const sw = document.createElement('span'); sw.className = 'swb'; sw.append(swatch(S.palette[x.key]));
      if (nums[x.key]) { const n = document.createElement('i'); n.textContent = nums[x.key]; sw.append(n); }
      const tx = document.createElement('span');
      tx.innerHTML = '<b></b><small></small>';
      tx.firstChild.textContent = x.label.replace(' (default)', ''); tx.lastChild.textContent = t;
      tb.append(sw, tx);
      if (hasG.length) { const g = document.createElement('span'); g.className = 'gb' + (hasG.some(p => S.gradients[p.key]) ? ' on' : ''); tb.append(g); }
      tb.addEventListener('click', () => { if (selPart !== x.key) pickPart(x.key, false); });
      tb.addEventListener('dblclick', () => changeBlock(x));
      tiles.append(tb);
    }
    cat.append(hd, tiles);
    list.append(cat);
  }
  syncAdapt();
}

// room names and colours are keyed by name; on floors with their own plan the key carries the floor
const rk = (f, name) => f ? `F${f + 1}|${name}` : name;
let FLOORACC = [];

// plans, names and accents for every floor. bump[f] picks another variation of floor f's plan.
function makeFloors(bump) {
  const { lays, noWell, atriumCut } = floorLays(S, bump);
  const accs = [], accInfo = [];
  lays.forEach((l, k) => {
    if (k && l === lays[k - 1]) { accs.push(accs[k - 1]); accInfo.push(accInfo[k - 1]); return; }
    for (const s of l.spaces) { s.origName = s.origName || s.name; const n = S.roomNames[rk(k, s.origName)]; if (n) s.name = n; }
    const acc = roomAccents(l, k);
    accs.push(acc);
    accInfo.push(acc.map(a => a ? { accent: info(a.accent), bar: info(a.bar) } : null));
  });
  return { lays, accs, accInfo, noWell, atriumCut };
}

// per-room accents
function roomAccents(lay, f = 0) {
  const out = [];
  const hub = lay.spaces.find(s => s.kind === 'hub' && s.area > 0);
  let seq = (S.accentShift || 0) + 4 * f;                 // each floor starts further along the colour list
  let mseq = (S.accentShift || 0) + f;                    // the same for the four magical accents
  const style = f ? floorPlan(f).style : S.style;
  for (const s of lay.spaces) {
    if (s.kind === 'corridor') continue;
    let acc = null, bar = null;
    if (S.perRoom && s.kind !== 'hub') {
      const m = style === 'cross' && !f && !S.accentShift && CROSS_ACCENT[s.origName] != null ? CROSS_ACCENT[s.origName] : ACCENT_SEQ[seq++ % ACCENT_SEQ.length];
      // rooms take other colours of the theme's accent block where it comes in the 16 dye colours
      const pacc = S.palette.accent;
      acc = pacc && DYED.has(pacc.id) ? B(pacc.id, m) : null;
      const pbar = S.palette.bar;
      bar = pbar && pbar.id === 'chisel:neonite' ? B('chisel:neonite', NEON_FOR[m], pbar.glow) : null;
      // a magical accent (amethyst, copper, brass, prismarine): rooms take turns through the four, and a
      // wall bar of one of them glows in the room's own
      // (only those the player can make, with a progress set)
      const magic = MAGIC.filter(c => same(c.accent, pacc) || (canMake(info(c.accent)) && canMake(info(c.bar))));
      const k = magic.findIndex(c => same(c.accent, pacc));
      if (k >= 0) {
        const c = magic[(k + mseq++) % magic.length];
        acc = c.accent;
        if (MAGIC.some(d => same(d.bar, pbar) && !!pbar.glow)) bar = { ...c.bar, glow: true };
      }
      // a room colour past the player's progress: the theme's own block instead
      if (acc && !canMake(info(acc))) acc = null;
      if (bar && !canMake(info(bar))) bar = null;
    }
    const ov = S.roomOverrides[rk(f, s.name)] || {};
    out[s.id] = { accent: ov.accent || acc, bar: ov.bar || bar, floor: ov.floor || null };
  }
  // corridors share the core's accent
  for (const s of lay.spaces) if (s.kind === 'corridor') out[s.id] = hub ? out[hub.id] : null;
  return out;
}

function renderRooms() {
  const box = $('roomList');
  box.textContent = '';
  LAYS.forEach((lay, f) => {
    if (f && lay === LAYS[f - 1]) return;                  // repeats the floor below
    if (LAYS.length > 1) {
      const h = document.createElement('div');
      h.className = 'flr';
      let last = f; while (last + 1 < LAYS.length && LAYS[last + 1] === lay) last++;
      h.textContent = last > f ? `Floors ${f + 1}–${last + 1}` : `Floor ${f + 1}`;
      box.append(h);
    }
    const acc = FLOORACC[f] || [];
    for (const s of lay.spaces) {
      if (s.kind === 'corridor' || !s.area) continue;
      const row = document.createElement('div');
      row.className = 'room'; row.dataset.name = s.name; row.dataset.floor = f;
      const name = document.createElement('input');
      name.value = s.name; name.setAttribute('aria-label', 'Room name');
      const orig = s.origName || s.name;
      name.addEventListener('change', () => {
        const v = name.value.trim() || orig;
        if (v === orig) delete S.roomNames[rk(f, orig)]; else S.roomNames[rk(f, orig)] = v;
        const ov = S.roomOverrides[rk(f, s.name)]; if (ov) { delete S.roomOverrides[rk(f, s.name)]; S.roomOverrides[rk(f, v)] = ov; }
        changed();
      });
      const sm = document.createElement('small');
      const b = s.box;
      sm.textContent = `${b.x1 - b.x0 + 1} × ${b.z1 - b.z0 + 1} inside${s.kind === 'hub' ? ' · core' : ''}`;
      const a = acc[s.id] || {};
      const mk = (which, current, title) => {
        const btn = document.createElement('button');
        btn.className = 'swb'; btn.type = 'button'; btn.title = title; btn.setAttribute('aria-label', `${title} for ${s.name}`);
        btn.append(swatch(current || S.palette[which]));
        btn.addEventListener('click', () => openPicker(`${title}: ${s.name}`, current || S.palette[which], ref => {
          S.roomOverrides[rk(f, s.name)] = { ...(S.roomOverrides[rk(f, s.name)] || {}), [which]: ref }; changed();
        }));
        return btn;
      };
      // the room's own floor design, or the building's
      const fd = document.createElement('select');
      fd.className = 'fdsel'; fd.title = 'Floor design'; fd.setAttribute('aria-label', `Floor design for ${s.name}`);
      fd.append(new Option('Floor: as building', ''));
      for (const d of FLOOR_DESIGNS) if (d.key !== 'mixed') fd.append(new Option(d.label, d.key));
      fd.value = (S.roomOverrides[rk(f, s.name)] || {}).floor || '';
      fd.addEventListener('change', () => {
        const ov = { ...(S.roomOverrides[rk(f, s.name)] || {}) };
        if (fd.value) ov.floor = fd.value; else delete ov.floor;
        if (Object.keys(ov).length) S.roomOverrides[rk(f, s.name)] = ov; else delete S.roomOverrides[rk(f, s.name)];
        changed();
      });
      row.append(name, mk('accent', a.accent, 'Accent'), mk('bar', a.bar, 'Light bars'), fd, sm);
      box.append(row);
    }
  });
}

// ---------------------------------------------------------------- picker
// Find a block by name, or by colour: the blocks nearest a colour (the current block's to start with, so
// it lists similar blocks), with filters for the kind of block. The filters are the gradient maker's too.
let pick = null;
const FINDER_FILTERS = () => ({ ...Object.fromEntries(FILTERS.map(f => [f.key, false])), known: true, tier: true });
let finderOn = FINDER_FILTERS();
function openPicker(title, current, onPick, opts = {}) {
  const dlg = $('picker');
  const cur = info(current);
  pick = { onPick, group: -1, q: '', limit: 200, current, mode: opts.mode || pick?.mode || 'name', hex: cur ? cur.color : (pick?.hex || '15808f'), on: opts.on || finderOn };
  $('pkTitle').textContent = title;
  $('pkQ').value = '';
  $('pkGlow').checked = !!(current && current.glow);
  $('pkCustom').value = '';
  $('pkFromCur').hidden = !cur;
  setHex(pick.hex);
  const gc = $('pkGroups');
  gc.textContent = '';
  const groups = [[-1, 'All'], ...CAT.groups.map((g, i) => [i, g])];
  for (const [i, g] of groups) {
    const c = document.createElement('button');
    c.className = 'chip'; c.type = 'button'; c.textContent = g;
    c.setAttribute('aria-pressed', String(i === -1));
    c.addEventListener('click', () => { pick.group = i; pick.limit = 200; gc.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', String(x === c))); listPicker(); });
    gc.append(c);
  }
  filterChips($('pkFilters'), pick.on, () => { pick.limit = 200; listPicker(); });
  setPickMode(pick.mode);
  dlg.showModal();
  (pick.mode === 'colour' ? $('pkHex') : $('pkQ')).focus();
}
// the filter chips: each switches one filter of `on` (changed in place)
function filterChips(box, on, onChange, extra = []) {
  box.textContent = '';
  for (const f of [...FILTERS, ...extra]) {
    if (f.key === 'tier' && progress() < 0) continue;           // no progress set: every block counts
    const c = document.createElement('button');
    c.className = 'chip'; c.type = 'button'; c.textContent = f.label; c.title = f.hint;
    c.setAttribute('aria-pressed', String(!!on[f.key]));
    c.addEventListener('click', () => { on[f.key] = !on[f.key]; c.setAttribute('aria-pressed', String(!!on[f.key])); onChange(); });
    box.append(c);
  }
}
function setPickMode(mode) {
  pick.mode = mode;
  $('pkByName').setAttribute('aria-selected', String(mode === 'name'));
  $('pkByColour').setAttribute('aria-selected', String(mode === 'colour'));
  $('pkNamePane').hidden = mode !== 'name';
  $('pkColourPane').hidden = $('pkFilters').hidden = mode !== 'colour';
  pick.limit = 200;
  listPicker();
}
function setHex(h) {
  h = String(h).replace('#', '').toLowerCase();
  if (!/^[0-9a-f]{6}$/.test(h)) return false;
  if (pick) pick.hex = h;
  $('pkColour').value = '#' + h;
  if ($('pkHex').value.replace('#', '').toLowerCase() !== h) $('pkHex').value = h;
  return true;
}
// how close a colour match is, in words a player can use
const closeness = d => d < 0.02 ? 'same colour' : d < 0.045 ? 'very close' : d < 0.08 ? 'close' : d < 0.14 ? 'near' : 'far';
function listPicker() {
  const list = $('pkList');
  list.textContent = '';
  let res;
  if (pick.mode === 'colour') {
    const rows = pick.group < 0 ? CAT.rows : CAT.rows.filter(r => r.group === pick.group);
    res = nearest(pick.hex, rows, pick.limit + 1, pick.on);
    $('pkCount').textContent = `nearest to #${pick.hex}`;
  } else {
    const q = $('pkQ').value.trim().toLowerCase();
    const words = q.split(/\s+/).filter(Boolean);
    res = CAT.rows.filter(r => (pick.group < 0 || r.group === pick.group) && words.every(w => r.q.includes(w))).map(row => ({ row }));
    $('pkCount').textContent = `${res.length.toLocaleString()} blocks`;
  }
  for (const { row: r, d } of res.slice(0, pick.limit)) {
    const b = document.createElement('button');
    b.className = 'pi' + (canMake(r) ? '' : ' above'); b.type = 'button'; b.setAttribute('role', 'option');
    b.title = `${tierName(r.tier)}${r.via ? `: ${r.via}` : ''}${canMake(r) ? '' : ` (past your progress, ${S.progress})`}`;
    const sel = pick.current && pick.current.id === r.id && (pick.current.meta | 0) === r.meta;
    b.setAttribute('aria-selected', String(!!sel));
    const sw = document.createElement('span');
    sw.className = 'sw' + (r.flags & 1 ? ' glass' : ''); paint(sw, r);
    const t = document.createElement('span');
    t.innerHTML = '<b></b><small></small>';
    t.querySelector('b').textContent = r.label;
    t.querySelector('small').textContent = `${r.id}:${r.meta}`;
    const tags = document.createElement('span');
    const tg = (txt, cls = '') => { const e = document.createElement('span'); e.className = 'tag ' + cls; e.textContent = txt; tags.append(e); };
    if (d != null) tg(closeness(d), 'm');
    tg(canMake(r) ? tierName(r.tier) : `needs ${tierName(r.tier)}`, canMake(r) ? 't' : 't above');
    if (r.light) tg(`light ${r.light}`, 'l');
    if (r.flags & 1) tg('glass');
    if (r.flags & 8) tg('looks lit, no light');
    if (r.flags & 4) tg('not a full block');
    if (r.flags & 2) tg('colour approx.');
    if (r.flags & 16) tg('tile entity');
    if (r.flags & 32) tg('sides differ');
    b.append(sw, t, tags);
    b.addEventListener('click', () => choose({ id: r.id, meta: r.meta, glow: $('pkGlow').checked && !r.light && !(r.flags & 1) }));
    list.append(b);
  }
  if (res.length > pick.limit) {
    const m = document.createElement('button');
    m.className = 'more'; m.type = 'button';
    m.textContent = pick.mode === 'colour' ? 'Show more' : `Show more (${(res.length - pick.limit).toLocaleString()} left)`;
    m.addEventListener('click', () => { pick.limit += 400; listPicker(); });
    list.append(m);
  }
}
function choose(ref) { const p = pick; $('picker').close(); p.onPick(ref); }
function bindPicker() {
  let t = 0;
  $('pkQ').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { pick.limit = 200; listPicker(); }, 120); });
  $('pkByName').addEventListener('click', () => { setPickMode('name'); $('pkQ').focus(); });
  $('pkByColour').addEventListener('click', () => { setPickMode('colour'); $('pkHex').focus(); });
  let tc = 0;
  $('pkColour').addEventListener('input', () => { setHex($('pkColour').value); clearTimeout(tc); tc = setTimeout(() => { pick.limit = 200; listPicker(); }, 60); });
  $('pkHex').addEventListener('input', () => { if (setHex($('pkHex').value)) { pick.limit = 200; listPicker(); } });
  $('pkFromCur').addEventListener('click', () => { const c = info(pick.current); if (c && setHex(c.color)) listPicker(); });
  $('pkClose').addEventListener('click', () => $('picker').close());
  $('pkUse').addEventListener('click', () => {
    const v = $('pkCustom').value.trim();
    const m = v.match(/^(.+?):(.+?)(?::(\d+))?$/);
    if (!m) { $('pkCustom').setCustomValidity('Use mod:block or mod:block:meta'); $('pkCustom').reportValidity(); return; }
    $('pkCustom').setCustomValidity('');
    choose({ id: `${m[1]}:${m[2]}`, meta: +(m[3] || 0), glow: $('pkGlow').checked });
  });
}

// ---------------------------------------------------------------- gradients
// A gradient blends one part of the build (GRADIENT_PARTS: walls, tower walls, floors, ceilings, domes,
// tower roofs) through blocks between two or more chosen ones. S.gradients[part] keeps what was chosen
// (stops, steps, direction, blend, filters, pinned steps) and the steps worked out from them, so the build
// stays the same for a share link whatever the catalogue does later.
const BLENDS = { bands: 'Bands', dither: 'Dither', noise: 'Noise' };
const anyRoundRooms = () => roundShape(S.roomShape) || !!STYLES[S.style]?.round || Array.from({ length: S.floors - 1 }, (_, k) => floorPlan(k + 1)).some(f => f.own && roundShape(f.roomShape));
function partShown(p) {
  const round = anyRoundRooms();
  if (p.key === 'towerWall') return round;
  if (p.key === 'dome') return round && S.roundRoof === 'dome';
  if (p.key === 'spire') return round && S.roundRoof === 'spire';
  return true;
}
// the gradients as the build takes them: full block info for every step
function buildGradients() {
  const out = {};
  for (const [k, g] of Object.entries(S.gradients || {})) if (g && g.steps && g.steps.length) out[k] = { dir: g.dir, blend: g.blend, steps: g.steps.map(info) };
  return out;
}
// a small swatch of a gradient: its steps stacked, the last on top (as most gradients run upward)
function gradSwatch(steps) {
  const d = document.createElement('span');
  d.className = 'gsw'; d.style.setProperty('--n', steps.length);
  for (const r of [...steps].reverse()) d.append(swatch(r));
  return d;
}
function renderGrads() { renderRoles(); }
// a gradient's button under the chosen part: its steps, or the plain block and an offer to add one
function gradButton(p) {
  const g = S.gradients[p.key];
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'sbtn' + (g ? ' on' : ''); b.title = p.hint; b.dataset.grad = p.key;
  const t = document.createElement('span');
  t.innerHTML = '<b></b><small></small>';
  t.querySelector('b').textContent = g ? `${p.label} gradient` : `Add gradient: ${p.label.toLowerCase()}…`;
  t.querySelector('small').textContent = g ? `${g.steps.length} steps · ${GRADIENT_DIRS[g.dir] || ''} · ${BLENDS[g.blend] || 'Bands'}` : 'Blend from this block to another';
  b.append(g ? gradSwatch(g.steps) : swatch(S.palette[p.role] || null), t);
  b.addEventListener('click', () => openGradient(p));
  return b;
}

// how busy each texture is, from the atlas (cached per tile)
const CONTRAST = new Map();
let atlasPx = null;
function contrastOf(r) {
  if (!r || !(r.tile >= 0)) return 0;
  if (CONTRAST.has(r.tile)) return CONTRAST.get(r.tile);
  const { img, cols } = atlasInfo();
  if (!img) return 0;
  if (!atlasPx) atlasPx = img.getContext('2d').getImageData(0, 0, img.width, img.height).data;
  const c = tileContrast(atlasPx, img.width, cols, r.tile);
  CONTRAST.set(r.tile, c);
  return c;
}

// the gradient being edited
let gd = null;
const FAMILY = { key: 'family', label: 'Same families only', hint: 'Only other variants of the chosen blocks: concrete stays concrete, planks stay planks' };
function openGradient(part) {
  const g = S.gradients[part.key];
  const plain = S.palette[part.role] || B('etfuturum:concrete', 0);
  gd = g ? { part, stops: g.stops.map(x => ({ ...x })), n: g.steps.length, dir: g.dir, blend: g.blend || 'bands', on: { ...defaultFilters(), ...(g.on || {}) }, pins: { ...(g.pins || {}) }, had: true }
    : { part, stops: [{ id: plain.id, meta: plain.meta | 0 }, suggestEnd(plain)], n: 6, dir: part.dirs[0], blend: 'bands', on: defaultFilters(), pins: {}, had: false };
  gd.on.family = g ? !!g.on?.family : false;
  $('gdTitle').textContent = `Gradient for: ${part.label}`;
  $('gdHint').textContent = part.hint + '.';
  const sel = $('gdDir');
  sel.textContent = '';
  for (const d of part.dirs) sel.append(new Option(GRADIENT_DIRS[d], d));
  sel.value = gd.dir;
  $('gdN').value = $('gdNn').value = gd.n;
  filterChips($('gdFilters'), gd.on, () => { gd.pins = {}; resolveGradient(); }, [FAMILY]);
  $('gdRemove').hidden = !g;
  resolveGradient();
  $('gradDlg').showModal();
}
// a second block to start from: the plain block's colour made much lighter or darker, as the nearest real
// block of the same kind (a full, plain block)
function suggestEnd(ref) {
  const r = info(ref);
  const lab = hexLab(r ? r.color : '888888');
  const want = [lab[0] > 0.6 ? lab[0] - 0.35 : lab[0] + 0.35, lab[1], lab[2]];
  const near = nearest(want, CAT.rows, 1, defaultFilters());
  return near.length ? { id: near[0].row.id, meta: near[0].row.meta } : { id: 'etfuturum:concrete', meta: 15 };
}
function resolveGradient() {
  const stops = gd.stops.map(info);
  const steps = gradient(stops, gd.n, CAT.rows, { on: gd.on, family: !!gd.on.family, contrast: atlasInfo().img ? contrastOf : null });
  for (const [k, ref] of Object.entries(gd.pins)) if (+k < steps.length) steps[+k] = info(ref);
  gd.steps = steps;
  renderGradient();
}
function renderGradient() {
  // the chosen blocks
  const st = $('gdStops');
  st.textContent = '';
  gd.stops.forEach((ref, i) => {
    if (i) { const a = document.createElement('span'); a.className = 'arr'; a.textContent = '→'; a.setAttribute('aria-hidden', 'true'); st.append(a); }
    const r = info(ref);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'stop';
    b.title = 'Choose another block';
    const t = document.createElement('span');
    t.innerHTML = '<b></b><small></small>';
    t.querySelector('b').textContent = r ? r.label : '—';
    t.querySelector('small').textContent = i === 0 ? 'Start' : i === gd.stops.length - 1 ? 'End' : 'Middle';
    b.append(swatch(ref), t);
    b.addEventListener('click', () => openPicker(`${gd.part.label}: ${i === 0 ? 'start' : i === gd.stops.length - 1 ? 'end' : 'middle'} block`, ref, nr => { gd.stops[i] = { id: nr.id, meta: nr.meta | 0 }; gd.pins = {}; resolveGradient(); }, { mode: 'colour', on: { ...gd.on } }));
    const wrap = document.createElement('span');
    wrap.className = 'stopw';
    wrap.append(b);
    if (gd.stops.length > 2) {
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.title = 'Remove this block'; x.setAttribute('aria-label', `Remove ${r ? r.label : 'block'}`);
      x.addEventListener('click', () => { gd.stops.splice(i, 1); gd.pins = {}; resolveGradient(); });
      wrap.append(x);
    }
    st.append(wrap);
  });
  if (gd.stops.length < 4) {
    const add = document.createElement('button');
    add.type = 'button'; add.className = 'chip'; add.textContent = '+ Middle block';
    add.title = 'Blend through another block on the way';
    add.addEventListener('click', () => {
      // the step nearest the middle, as the new middle block
      const mid = gd.steps[Math.floor(gd.steps.length / 2)];
      gd.stops.splice(gd.stops.length - 1, 0, { id: mid.id, meta: mid.meta | 0 });
      gd.n = Math.max(gd.n, gd.stops.length + 1); $('gdN').value = $('gdNn').value = gd.n;
      gd.pins = {}; resolveGradient();
    });
    st.append(add);
  }
  // the steps
  const sp = $('gdSteps');
  sp.textContent = '';
  gd.steps.forEach((r, k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = gd.pins[k] ? 'pin' : '';
    b.title = `${r.label}${gd.pins[k] ? ' (picked by hand)' : ''}`;
    const n = document.createElement('small');
    n.textContent = k + 1;
    b.append(swatch(r), n);
    b.addEventListener('click', () => openPicker(`${gd.part.label}: step ${k + 1}`, r, nr => { gd.pins[k] = { id: nr.id, meta: nr.meta | 0 }; resolveGradient(); }, { mode: 'colour', on: { ...gd.on } }));
    sp.append(b);
  });
  $('gdBlend').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === gd.blend)));
  drawGradientPreview();
}
// the preview: a wall face (upright parts) or a floor seen from above (flat ones), each cell a block
function drawGradientPreview() {
  const cv = $('gdPrev'), x = cv.getContext('2d');
  const C = 40, R = 16, px = cv.width / C;
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0f1d1f'; x.fillRect(0, 0, cv.width, cv.height);
  const { img, cols } = atlasInfo();
  const n = gd.steps.length, flat = !!gd.part.flat, dir = gd.dir;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const y = R - 1 - r;                                   // rows from the bottom up
    let t;
    if (dir === 'across') t = c / (C - 1);
    else if (dir === 'along') t = r / (R - 1);
    else if (dir === 'out') t = Math.min(1, Math.hypot(c - (C - 1) / 2, (r - (R - 1) / 2) * (flat ? 1 : 1)) / Math.hypot((C - 1) / 2, (R - 1) / 2));
    else if (dir === 'floor') t = Math.min(2, Math.floor(y / (R / 3))) / 2;
    else if (dir === 'storey') t = (y % (R / 2)) / (R / 2 - 1);
    else t = y / (R - 1);
    const k = gradientStep(Math.min(1, t), n, gd.blend, c, y, flat ? r : 0, flat, S.seed | 0);
    const b = gd.steps[k];
    x.fillStyle = '#' + (b ? b.color : '888888');
    x.fillRect(c * px, r * px, px, px);
    if (img && b && b.tile >= 0) x.drawImage(img, (b.tile % cols) * 16, Math.floor(b.tile / cols) * 16, 16, 16, c * px, r * px, px, px);
  }
  if (dir === 'storey' && !flat) { x.fillStyle = 'rgba(15,29,31,.85)'; x.fillRect(0, cv.height / 2 - 1, cv.width, 2); }
  if (dir === 'floor' && !flat) for (const f of [1, 2]) { x.fillStyle = 'rgba(15,29,31,.85)'; x.fillRect(0, cv.height - f * cv.height / 3 - 1, cv.width, 2); }
}
function bindGradients() {
  const setN = v => { gd.n = Math.max(2, Math.min(16, v | 0 || 2)); $('gdN').value = $('gdNn').value = gd.n; resolveGradient(); };
  $('gdN').addEventListener('input', () => setN($('gdN').value));
  $('gdNn').addEventListener('change', () => setN($('gdNn').value));
  $('gdDir').addEventListener('change', () => { gd.dir = $('gdDir').value; drawGradientPreview(); });
  $('gdBlend').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { gd.blend = b.dataset.v; renderGradient(); }));
  const close = () => $('gradDlg').close();
  $('gdClose').addEventListener('click', close);
  $('gdCancel').addEventListener('click', close);
  $('gdApply').addEventListener('click', () => {
    const ref = r => ({ id: r.id, meta: r.meta | 0 });
    S.gradients = { ...S.gradients, [gd.part.key]: { stops: gd.stops.map(ref), steps: gd.steps.map(ref), dir: gd.dir, blend: gd.blend, on: { ...gd.on }, pins: { ...gd.pins } } };
    close(); renderGrads(); changed();
  });
  $('gdRemove').addEventListener('click', () => {
    const g = { ...S.gradients }; delete g[gd.part.key]; S.gradients = g;
    close(); renderGrads(); changed();
  });
}

// ---------------------------------------------------------------- palette generator
// One colour and a scheme give a block for every structural part (see makePalette in colour.js), applied to
// the selected theme: ticked parts take the new blocks, the theme's lights, glass, railings and ground stay.
// Parts that take gradients can get one from their new block toward the accent. S.paletteGen keeps the
// last choices, so reopening the generator carries on where it was left.
let pg = null;
const roleOf = k => ROLES.find(r => r.key === k);
const themeName = () => S.preset || S.paletteFrom || null;
function openPalette() {
  const last = S.paletteGen || {};
  const wall = info(S.palette.wall);
  pg = {
    hex: last.hex || (wall ? wall.color : 'e4eaeb'), scheme: last.scheme || 'shades', contrast: last.contrast || 'medium',
    on: { ...defaultFilters(), same: true, build: true, ...(last.on || {}) }, seed: 0, pins: {},
    skip: new Set(last.skip || []), grads: new Set(last.grads || []),
  };
  for (const [k, ref] of Object.entries(last.pins || {})) { const r = info(ref); if (r) pg.pins[k] = r; }
  filterChips($('pgFilters'), pg.on, () => resolvePalette());
  setPgHex(pg.hex, false);
  $('pgApply').textContent = themeName() ? `Apply to ${themeName()}` : 'Apply to the blocks';
  resolvePalette();
  $('palDlg').showModal();
}
function setPgHex(h, re = true) {
  h = String(h).replace('#', '').toLowerCase();
  if (!/^[0-9a-f]{6}$/.test(h)) return false;
  const same = h === pg.hex;
  pg.hex = h; $('pgHex').value = h; $('pgColour').value = '#' + h;
  if (re && !same) { pg.pins = {}; pg.seed = 0; resolvePalette(); }
  return true;
}
function resolvePalette() {
  const busy = atlasInfo().img ? contrastOf : null;
  pg.res = makePalette(pg.hex, CAT.rows, { scheme: pg.scheme, contrast: pg.contrast, on: pg.on, seed: pg.seed, pins: pg.pins, busy });
  // each gradient: from the part's new block toward the accent
  pg.gsteps = {};
  for (const p of GRADIENT_PARTS) {
    const start = pg.res[p.role];
    if (!start) continue;
    const end = gradientEnd(start, pg.res.accent, CAT.rows, { on: pg.on, contrast: pg.contrast });
    if (end) pg.gsteps[p.key] = gradient([start, end], 6, CAT.rows, { on: pg.on, contrast: busy });
  }
  renderPalette();
}
function renderPalette() {
  $('pgScheme').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === pg.scheme)));
  $('pgContrast').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === pg.contrast)));
  // the parts
  const box = $('pgRoles');
  box.textContent = '';
  for (const pr of PALETTE_ROLES) {
    const role = roleOf(pr.key);
    if (!role || !roleShown(role)) continue;
    const r = pg.res[pr.key], on = !pg.skip.has(pr.key) && !!r;
    const row = document.createElement('div');
    row.className = 'prow' + (on ? '' : ' off');
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = on; cb.disabled = !r; cb.setAttribute('aria-label', `Give ${role.label} the new block`);
    cb.addEventListener('change', () => { cb.checked ? pg.skip.delete(pr.key) : pg.skip.add(pr.key); renderPalette(); });
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sbtn'; b.title = on ? 'Choose another block' : 'Keeps the theme\'s block';
    const t = document.createElement('span');
    t.innerHTML = '<b></b><small></small>';
    t.querySelector('b').textContent = role.label;
    const shown = on ? r : info(S.palette[pr.key]);
    t.querySelector('small').textContent = shown ? shown.label : (pr.key === 'spire' ? 'Each room\'s accent colour' : 'No close block');
    if (on && pg.pins[pr.key]) { const i = document.createElement('i'); i.textContent = ' · picked'; t.querySelector('small').append(i); }
    b.append(swatch(on ? r : S.palette[pr.key] || null), t);
    b.addEventListener('click', () => openPicker(`Palette: ${role.label}`, r || S.palette[pr.key], nr => {
      const ri = info(nr); if (!ri) return;
      pg.pins[pr.key] = ri; pg.skip.delete(pr.key); resolvePalette();
    }, { mode: 'colour', on: { ...pg.on } }));
    row.append(cb, b);
    box.append(row);
  }
  // the gradients
  const gb = $('pgGrads');
  gb.textContent = '';
  for (const p of GRADIENT_PARTS) {
    if (!partShown(p) || pg.skip.has(p.role) || !pg.gsteps[p.key]) continue;
    const on = pg.grads.has(p.key);
    const row = document.createElement('div');
    row.className = 'prow' + (on ? '' : ' off');
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = on; cb.setAttribute('aria-label', `Gradient for ${p.label}`);
    const flip = () => { pg.grads.has(p.key) ? pg.grads.delete(p.key) : pg.grads.add(p.key); renderPalette(); };
    cb.addEventListener('change', flip);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sbtn'; b.title = p.hint;
    const t = document.createElement('span');
    t.innerHTML = '<b></b><small></small>';
    t.querySelector('b').textContent = p.label;
    const st = pg.gsteps[p.key];
    t.querySelector('small').textContent = on ? `${st[0].label} → ${st[st.length - 1].label}` : 'No gradient';
    b.append(gradSwatch(st), t);
    b.addEventListener('click', flip);
    row.append(cb, b);
    gb.append(row);
  }
  gb.closest('.fld').hidden = !gb.childElementCount;
  drawPalettePreview();
}
// the preview: a wall of two storeys seen from outside, with a doorway, pillars, the accent band, the floor
// in front and the roof on top, in the blocks each part will have
function drawPalettePreview() {
  const cv = $('pgPrev'), x = cv.getContext('2d');
  const C = 40, R = 20, px = cv.width / C;
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0f1d1f'; x.fillRect(0, 0, cv.width, cv.height);
  const { img, cols } = atlasInfo();
  const blockOf = k => !pg.skip.has(k) && pg.res[k] ? pg.res[k] : info(S.palette[k]);
  const grad = (part, t, c, y) => {
    const st = pg.gsteps[part];
    if (!pg.grads.has(part) || !st || pg.skip.has(GRADIENT_PARTS.find(p => p.key === part).role)) return null;
    return st[gradientStep(t, st.length, 'bands', c, y, 0, false, S.seed | 0)];
  };
  const H = 7;                                                   // storey height in the sketch
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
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
    if (!b) continue;
    x.fillStyle = '#' + b.color;
    x.fillRect(c * px, r * px, px, px);
    if (img && b.tile >= 0) x.drawImage(img, (b.tile % cols) * 16, Math.floor(b.tile / cols) * 16, 16, 16, c * px, r * px, px, px);
  }
  // the doorway, dark
  x.fillStyle = 'rgba(8,14,15,.9)'; x.fillRect(18 * px, (R - 7) * px, 4 * px, 4 * px);
}
function bindPalette() {
  $('bPalette').addEventListener('click', openPalette);
  $('pgColour').addEventListener('input', () => setPgHex($('pgColour').value));
  $('pgHex').addEventListener('change', () => { if (!setPgHex($('pgHex').value)) $('pgHex').value = pg.hex; });
  $('pgFromWall').addEventListener('click', () => { const w = info(S.palette.wall); if (w) setPgHex(w.color); });
  $('pgPick').addEventListener('click', () => openPicker('Start the palette from a block', S.palette.wall, nr => {
    const r = info(nr); if (!r) return;
    setPgHex(r.color, false); pg.pins = { wall: r }; pg.seed = 0; pg.skip.delete('wall'); resolvePalette();
  }));
  // the scheme buttons, made once (rebuilding them while a click is under way would lose the click)
  for (const [v, o] of Object.entries(SCHEMES)) {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.v = v; b.textContent = o.label; b.title = o.hint;
    b.addEventListener('click', () => { pg.scheme = v; pg.pins = {}; pg.seed = 0; resolvePalette(); });
    $('pgScheme').append(b);
  }
  $('pgContrast').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { pg.contrast = b.dataset.v; pg.seed = 0; resolvePalette(); }));
  $('pgShuffle').addEventListener('click', () => { pg.seed = (pg.seed + 1) % 9973 || 1; resolvePalette(); });
  const close = () => $('palDlg').close();
  $('pgClose').addEventListener('click', close);
  $('pgCancel').addEventListener('click', close);
  $('pgApply').addEventListener('click', () => {
    undoStack.push(JSON.parse(JSON.stringify(S))); if (undoStack.length > 20) undoStack.shift();
    $('bUndo').disabled = false;
    const ref = r => ({ id: r.id, meta: r.meta | 0 });
    const pal = { ...S.palette }, grads = { ...S.gradients };
    const set = new Set();
    for (const pr of PALETTE_ROLES) {
      const r = pg.res[pr.key];
      if (!r || pg.skip.has(pr.key)) continue;
      if (pr.key === 'spire' && !roleShown(roleOf('spire'))) continue;   // unset spires follow each room's accent
      pal[pr.key] = { ...ref(r), glow: false }; set.add(pr.key);
    }
    // gradients on the recoloured parts: the ticked ones made, the others dropped (they were the old blocks)
    for (const p of GRADIENT_PARTS) {
      if (!set.has(p.role)) continue;
      const st = pg.gsteps[p.key];
      if (pg.grads.has(p.key) && st && partShown(p)) grads[p.key] = { stops: [ref(st[0]), ref(st[st.length - 1])], steps: st.map(ref), dir: p.dirs[0], blend: 'bands', on: { ...pg.on }, pins: {} };
      else delete grads[p.key];
    }
    S.paletteFrom = themeName();
    S.palette = pal; S.gradients = grads; S.preset = null;
    S.paletteGen = { hex: pg.hex, scheme: pg.scheme, contrast: pg.contrast, on: { ...pg.on }, skip: [...pg.skip], grads: [...pg.grads],
      pins: Object.fromEntries(Object.entries(pg.pins).map(([k, r]) => [k, ref(r)])) };
    markPreset();
    close(); renderRoles(); changed();
  });
}

// ---------------------------------------------------------------- run
// build the base for the current settings, without drawing anything: {plan, model, stats}
// light = false leaves the lighting out, for Randomize to check everything else first (see lightUp)
function compute(light = true) {
  const pal = {};
  for (const r of ROLES) pal[r.key] = info(S.palette[r.key]);
  pal.fillDirt = info({ id: 'minecraft:dirt', meta: 0 }); pal.fillGrass = info({ id: 'minecraft:grass', meta: 0 });
  // plans for every floor; if two floors can only be joined by a ladder (or not at all), try other variations of the
  // upper floor's plan (and the floors above it, which sit inside it) to make room for stairs
  const bump = new Array(S.floors).fill(0);
  let best = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const plan = makeFloors(bump);
    const model = build(plan.lays, { ...S, gradients: buildGradients() }, pal, plan.accInfo);
    // a pair of floors not joined at all is worse than one joined by a ladder
    const score = model.ladders.filter(k => k >= 0).length + 10 * model.unjoined.length;
    if (!best || score < best.score) best = { plan, model, score };
    if (!score) break;
    const k = model.unjoined.length ? model.unjoined[0] : model.ladders.find(k => k >= 0);
    let f = k + 1;
    while (f > 0 && !floorPlan(f).own) f--;                       // the nearest floor with its own plan
    if (f === 0) break;                                             // floors repeating the ground plan: nothing to vary
    bump[f] += 1;
  }
  const model = best.model, lay = best.plan.lays[0];
  if (S.oddRooms) {
    const even = [...new Set(best.plan.lays)].reduce((n, l) => n + evenRooms(l).length, 0);
    if (even) model.warnings.push(`${even} room${even > 1 ? 's are' : ' is'} still an even number of blocks across: no wall next to ${even > 1 ? 'them' : 'it'} could move. Try another seed, or a slightly different footprint.`);
  }
  if (best.plan.atriumCut) model.warnings.push('With massing, the atrium stops one floor below where only the core rises on, so the stairs up have floor to stand on.');
  if (best.plan.noWell) model.warnings.push('The ground floor has no room large enough for an atrium. Make the core or largest room bigger.');
  else if ((S.atrium | 0) > 1 && S.floors > 1 && !STYLES[S.style]?.castle && !floorPlan(1).own) model.warnings.push('The atrium needs floor 2 to have its own plan.');
  if (stairTowersOn(S) && !best.plan.lays.stairTowers) model.warnings.push('No stair tower fits: a tower needs a straight stretch of outer wall 9 long, clear of doorways, that the floor above keeps. The stairs are inside the building instead.');
  if (stairTowersOn(S) && (S.overhang | 0) > 0) model.warnings.push('With stair towers, the floors don\'t overhang: the towers stand where an overhang would reach.');
  if (lay.castleFell) model.warnings.push(lay.castleFell === 'concentric'
    ? 'The plot is too small for a concentric castle (two rings of walls need about 96 × 96, more with a moat or barbican), so it has a keep and bailey.'
    : 'The plot is too short for two wards (they need 84 or more along one side and 48 across), so it has a keep and bailey.');
  const r = { plan: best.plan, model, pal, stats: null };
  return light ? lightUp(r) : r;
}
// the lighting simulation, auto-lighting and light statistics for a computed build
function lightUp(r) {
  const { model, pal } = r, lay = r.plan.lays[0];
  computeLight(model);
  model.autoLights = !S.noLights && S.autoLight && pal.light && (pal.light.light || pal.light.glow) ? fixDarkSpots(model, lay, { ...pal.light, light: pal.light.glow ? 15 : pal.light.light }) : 0;
  r.stats = lightStats(model, lay);
  return r;
}

function run(result = null) {
  const t0 = performance.now();
  const oldF = MODEL ? MODEL.floorY : 0;
  const cutWasFull = !MODEL || view.cut >= MODEL.H;
  const r = result || compute();
  ({ lays: LAYS, accs: FLOORACC } = r.plan);
  LAY = LAYS[0];
  MODEL = r.model;
  STATS = r.stats;
  $('ghostsL').hidden = $('ghostsL2').hidden = !(MODEL.pads && MODEL.pads.length);   // machine outlines: only with machine pads
  view.level = Math.max(0, view.level + MODEL.floorY - oldF);      // stay on the same storey when the basement changes
  renderRooms();
  $('cut').max = $('cut2').max = MODEL.H; if (view.cut > MODEL.H || cutWasFull) view.cut = MODEL.H;
  $('cut').value = $('cut2').value = view.cut;
  $('lv').max = MODEL.H - 1; view.level = Math.min(view.level, MODEL.H - 1); $('lv').value = view.level;
  drawView();
  renderResults();
  $('busy').classList.remove('on');
  console.debug(`plan built in ${Math.round(performance.now() - t0)} ms`);
}

// the build as placed: turned by Facing for the downloads, the chunk figures and world coordinates
// (the views stay as planned, north up). Cached per model and facing.
let PLACED = null;
function placed() {
  if (!PLACED || PLACED.src !== MODEL || PLACED.q !== (S.facing & 3)) PLACED = { src: MODEL, q: S.facing & 3, m: turnModel(MODEL, S.facing & 3) };
  return PLACED.m;
}
// world X and Z of plan cell (x, z)
function worldXZ(x, z) {
  const [px, pz] = turnPoint(x, z, MODEL.W, MODEL.L, S.facing & 3);
  return [S.origin[0] + px, S.origin[2] + pz];
}

// the free view: made on first use; its mesh is rebuilt only when the model, cut or textures change
let FREE = null, freeKey = null;
// the model as shown: with the machine outlines on the pads when they are turned on (never exported)
let SHOWN = null;
function shown() {
  if (!view.ghosts || !MODEL.pads || !MODEL.pads.length || !MACHINES) return MODEL;
  if (!SHOWN || SHOWN.src !== MODEL || SHOWN.progress !== S.progress) SHOWN = { src: MODEL, progress: S.progress, m: withGhosts(MODEL, placeGhosts(MODEL, MACHINES, CAT.tiers, S.progress, S.seed)) };
  return SHOWN.m;
}
function drawFree() {
  $('iso').hidden = true; $('plan').hidden = true;
  if (FREE === null) {
    try { FREE = createFreeView($('free')) || false; } catch (e) { console.error(e); FREE = false; }
  }
  $('free').hidden = !FREE; $('noGL').hidden = !!FREE;
  $('cutV2').textContent = view.cut >= MODEL.H ? 'full' : `layer ${view.cut}`;
  if (!FREE) return;
  const at = atlasInfo();
  if (at.img) FREE.setAtlas(at.img);
  const tex = view.tex && !!at.img;
  const M = shown();
  if (freeKey && freeKey.m === M && freeKey.cut === view.cut && freeKey.tex === tex && freeKey.light === view.freeLight) { FREE.draw(); return; }
  freeKey = { m: M, cut: view.cut, tex, light: view.freeLight };
  const mesh = buildMesh(M, { cut: view.cut, tex, cols: at.cols, light: view.freeLight, size: at.img ? [at.img.width, at.img.height] : null });
  FREE.setMesh(mesh, MODEL.W, MODEL.H, MODEL.L);
}

function drawView() {
  if (!MODEL) return;
  $('free').hidden = view.tab !== 'free'; $('noGL').hidden = true;
  if (view.tab === 'free') { drawFree(); return; }
  if (view.tab === '3d') {
    $('iso').hidden = false; $('plan').hidden = true;
    // Until the player zooms, the whole build fills the view: drawn at the next whole zoom up (blocks need
    // whole pixels) and shown shrunk to the exact fit. Once they zoom, their zoom stays through new plans.
    const vb = $('view').getBoundingClientRect(), cv = $('iso');
    view.fit = Math.min(16, Math.max(0.25, Math.min((vb.width - 24) / (MODEL.W + MODEL.L), (vb.height - 24) / ((MODEL.W + MODEL.L) / 2 + MODEL.H))));
    const a = view.scale || Math.max(1, Math.ceil(view.fit - 0.05));
    drawIso(cv, shown(), { rot: view.rot, cut: view.cut, scale: a, ground: '#24474a', groundY: MODEL.floorY });
    const k = view.scale ? 1 : view.fit / a;
    cv.style.width = `${cv.width * k}px`; cv.style.height = `${cv.height * k}px`;
    $('zFit').disabled = !view.scale;
    $('cutV').textContent = view.cut >= MODEL.H ? 'full' : `layer ${view.cut}`;
  } else {
    $('iso').hidden = true; $('plan').hidden = false;
    drawLayer($('plan'), MODEL, view.level, { light: view.light, seams: view.seams ? MODEL.seams : null, chunks: view.chunks ? worldXZ : null, labels: view.labels && MODEL.storeys.some(st => view.level >= st.y && view.level <= st.y + 2), spaces: storeyAt(view.level).lay.spaces });
    $('lvName').innerHTML = `Layer ${view.level} <span>Y ${worldY(view.level)} · ${layerName(view.level)}</span>`;
  }
}
// the plan of the floor a layer belongs to
function storeyAt(y) {
  const sts = MODEL.storeys;
  let k = sts.length - 1;
  while (k > 0 && y < sts[k].y) k--;
  return sts[k];
}
// model layer → world Y. The Placement Y is the main floor, so a basement sits below it.
const worldY = y => S.origin[1] - (MODEL ? MODEL.floorY : 0) + y;
function layerName(y) {
  const F = MODEL.floorY;
  if (y === 0 && F) return 'basement floor';
  if (y < F) return 'basement';
  const sts = MODEL.storeys, many = sts.length > 1;
  let k = sts.length - 1;
  while (k > 0 && y < sts[k].y) k--;
  const sv = (MODEL.services || []).find(s => y > s.y && y <= s.y + s.h);
  if (sv) return `service floor between floors ${sv.k + 1} and ${sv.k + 2}`;
  const st = sts[k], r = y - st.y, pre = many ? `floor ${k + 1}, ` : '';
  if (!st.top && MODEL.services?.length && r === st.h + 1) return `${pre}ceiling (service floor below floor ${k + 2})`;
  if (r === 0) return k === 0 ? (F ? `${pre}floor (basement ceiling)` : `${pre}floor`) : `${pre}floor (ceiling of floor ${k})`;
  if (st.top && r === S.roomH + 1) return pre + 'room ceilings';
  if (r === S.doorH + 1) return pre + 'door headers';
  if (st.top && r > Math.max(S.roomH, S.hubH, S.corrH) + 1) return 'roof parapet';
  return pre + (r === 1 ? 'skirting' : 'walls');
}

function renderResults() {
  const m = MODEL, st = STATS;
  $('cornerNote').hidden = !m.floorY;
  $('cornerNote').textContent = m.floorY ? `With the ${S.basement ? 'basement' : m.moat ? 'moat' : 'pools'}, the schematic's bottom corner is ${m.floorY} blocks lower, at Y ${worldY(0)}. Place it there in Schematica. WorldEdit's //paste allows for this already.` : '';
  const total = m.counts.reduce((a, b, i) => a + (i ? b : 0), 0);
  const roomsOf = l => l.spaces.filter(s => s.kind !== 'corridor' && s.area > 0).length;
  const rooms = roomsOf(LAY), allRooms = LAYS.reduce((n, l) => n + roomsOf(l), 0);
  const fig = (n, l, tip, cls) => `<div${cls ? ` class="${cls}"` : ''}${tip ? ` title="${tip}"` : ''}><span class="fig-n">${n}</span><small>${l}</small></div>`;
  const ch = chunkSpan(placed(), S.origin[0], S.origin[2]), [pw, pl] = turnedSize(m.W, m.L, S.facing & 3);
  $('figs').innerHTML = fig(`${pw} × ${pl} <span class="fig-sub">(${ch.x} × ${ch.z})</span>`, 'footprint (in chunks)', `${ch.x} × ${ch.z} chunks along X and Z at its placement`, 'fig-wide') + fig(m.H, 'layers tall') + (m.storeys.length > 1 ? fig(m.storeys.length, 'floors') : '') + fig(allRooms, 'rooms') + fig(total.toLocaleString(), 'blocks') +
    fig(ch.total, ch.total === 1 ? 'chunk' : 'chunks', ch.total < ch.x * ch.z ? `${ch.x * ch.z - ch.total} of the ${ch.x * ch.z} chunks it spans hold none of its blocks` : 'Minecraft chunks (16 × 16) the build sits in, at its placement') +
    fig(st.min, 'darkest floor light') + fig(st.dark.toLocaleString(), 'floor spots at light 7 or less', '', st.dark ? 'bad' : '');
  setBadge('light', st.dark ? (st.dark > 99 ? '99+' : String(st.dark)) : '');
  const w = [];
  LAYS.forEach((l, k) => {
    if (k && l === LAYS[k - 1]) return;
    const on = LAYS.length > 1 ? ` on floor ${k + 1}` : '';
    if (l.unreachable.length) w.push(`Not connected${on}: ${l.unreachable.join(', ')}. Try another variation or fewer rooms.`);
    for (const x of l.warnings) w.push(x + on);
  });
  if (m.warnings && m.warnings.length) w.push(...m.warnings);
  const asked = S.rooms, got = rooms;
  if (got < asked) w.push(`Only ${got} of ${asked} rooms fit at this size and style. Make the footprint bigger or the corridors narrower.`);
  if (m.moat && !m.water?.moat) w.push('The moat is dry: fill it with water yourself once the castle is built.');
  if (m.autoLights) w.push(`Added ${m.autoLights} extra floor light${m.autoLights > 1 ? 's' : ''}${m.roofLights ? ` (${m.roofLights} of them on roofs and terraces)` : ''} where the floor would otherwise be dark enough for mobs to spawn. They hide in the floor: the floor block there, glowbrushed, wherever it can be.`);
  const p = progIdx();
  if (p >= 0) {
    const late = materials(m).filter(([r]) => needTier(r) > p);
    // the blocks themselves (a block's shapes and glowing version count once)
    const blocks = [...new Map(late.filter(([r]) => (r.tier ?? 0) > p).map(([r]) => [`${r.id}:${r.meta}`, info({ id: r.id, meta: r.meta })])).values()];
    if (blocks.length) w.push(`${blocks.length} block${blocks.length > 1 ? 's' : ''} in this build ${blocks.length > 1 ? 'are' : 'is'} past your progress (${S.progress}): ${blocks.slice(0, 6).map(r => `${r.label} (${tierName(r.tier)})`).join(', ')}${blocks.length > 6 ? ` and ${blocks.length - 6} more` : ''}. Adapt to my tier, in Blocks, swaps them for ones you can make.`);
    if (late.some(([r]) => (r.tier ?? 0) <= p)) w.push(`Sloped shapes and glowing blocks${m.autoLights ? ' (the extra floor lights too)' : ''} are cut on the Architect's Sawbench, which needs ${tierName(sawTier())}. Until then, turn off Angled edges, untick Glowing on your blocks and use lights you can make.`);
  }
  if (st.dark && S.noLights) w.push(`No light sources: ${st.dark} floor spots are at light 7 or less, so mobs can spawn there. Turn on "Dark spots" in the Layers view to see them.`);
  else if (st.dark) w.push(`${st.dark} floor spots are dark enough for mobs to spawn. Turn on "Dark spots" in the Layers view to see them.`);
  $('warn').innerHTML = w.map(t => `<div>${t.replace(/</g, '&lt;')}</div>`).join('');
  $('lightNote').textContent = `Floor light: lowest ${st.min}, average ${st.mean.toFixed(1)}${st.sub ? ` (basement lowest ${st.sub.min})` : ''}. Mobs spawn at light 7 or less. Bars show the share of indoor air at light 8 or more, by height above the floor.`;
  $('bars').innerHTML = st.byHeight.map(([y, p]) => `<div><span>+${y}</span><i class="${p < 90 ? 'lo' : ''}" style="width:${p}%"></i><span>${p}%</span></div>`).join('');
  const rows = materials(m);
  $('sumMats').textContent = `${total.toLocaleString()} blocks of ${rows.length} kinds, ${Math.ceil(rows.reduce((a, [, n]) => a + n / 64, 0)).toLocaleString()} stacks`;
  const tb = $('mats');
  tb.textContent = '';
  for (const [p, n] of rows) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.append(swatch(p));
    const lb = document.createElement('span'); lb.textContent = p.label; td.append(lb);
    const code = document.createElement('div'); code.innerHTML = `<code></code>`; code.querySelector('code').textContent = acId(p) !== p.id ? `${acId(p)} · ${p.id}:${p.meta}` : `${p.id}:${p.meta}`;
    td.append(code);
    tr.append(td);
    tr.insertAdjacentHTML('beforeend', `<td class="n">${n.toLocaleString()}</td><td class="n">${(n / 64).toFixed(1)}</td>`);
    const nt = needTier(p);
    code.insertAdjacentHTML('beforeend', ` <span class="tag t${progIdx() >= 0 && nt > progIdx() ? ' above' : ''}">${tierName(nt)}</span>`);
    tb.append(tr);
  }
}

// ---------------------------------------------------------------- view interaction
function bindView() {
  const tab = t => {
    view.tab = t;
    $('t3d').setAttribute('aria-selected', String(t === '3d')); $('tPlan').setAttribute('aria-selected', String(t === 'plan')); $('tFree').setAttribute('aria-selected', String(t === 'free'));
    $('tools3d').hidden = t !== '3d'; $('toolsPlan').hidden = t !== 'plan'; $('toolsFree').hidden = t !== 'free';
    $('read').textContent = '';
    drawView();
  };
  $('t3d').addEventListener('click', () => tab('3d'));
  $('tPlan').addEventListener('click', () => tab('plan'));
  $('tFree').addEventListener('click', () => tab('free'));
  $('freeHome').addEventListener('click', () => FREE && FREE.reset());
  $('rotL').addEventListener('click', () => { view.rot = (view.rot + 3) % 4; drawView(); });
  $('rotR').addEventListener('click', () => { view.rot = (view.rot + 1) % 4; drawView(); });
  // zoom by whole steps from what's shown, keeping the middle of the view in the middle
  const zoomTo = sc => {
    const v = $('view'), cx = (v.scrollLeft + v.clientWidth / 2) / Math.max(1, v.scrollWidth), cy = (v.scrollTop + v.clientHeight / 2) / Math.max(1, v.scrollHeight);
    view.scale = sc; drawView();
    v.scrollLeft = cx * v.scrollWidth - v.clientWidth / 2; v.scrollTop = cy * v.scrollHeight - v.clientHeight / 2;
  };
  $('zIn').addEventListener('click', () => zoomTo(Math.min(16, view.scale ? view.scale + 1 : Math.floor(view.fit) + 1)));
  $('zOut').addEventListener('click', () => { if (view.scale ? view.scale > 1 : view.fit > 1) zoomTo(Math.max(1, view.scale ? view.scale - 1 : Math.ceil(view.fit) - 1)); });
  $('zFit').addEventListener('click', () => { view.scale = 0; drawView(); });
  for (const id of ['cut', 'cut2']) $(id).addEventListener('input', () => { view.cut = +$(id).value; $('cut').value = $('cut2').value = view.cut; drawView(); });
  const setLv = v => { view.level = Math.max(0, Math.min(MODEL.H - 1, v)); $('lv').value = view.level; drawView(); };
  $('lv').addEventListener('input', () => setLv(+$('lv').value));
  $('lvUp').addEventListener('click', () => setLv(view.level + 1));
  $('lvDn').addEventListener('click', () => setLv(view.level - 1));
  $('showLight').addEventListener('change', () => { view.light = $('showLight').checked; drawView(); });
  $('freeLight').checked = view.freeLight;
  for (const id of ['ghosts', 'ghosts2']) {
    $(id).checked = view.ghosts;
    $(id).addEventListener('change', () => {
      view.ghosts = $(id).checked; $('ghosts').checked = $('ghosts2').checked = view.ghosts;
      try { localStorage.setItem('gtnh-ghosts', view.ghosts ? '1' : '0'); } catch (e) { /* ignore */ }
      if (view.ghosts && !MACHINES) loadMachines().then(drawView); else drawView();
    });
  }
  if (view.ghosts) loadMachines().then(() => MODEL && drawView());
  $('freeLight').addEventListener('change', () => { view.freeLight = $('freeLight').checked; try { localStorage.setItem('gtnh-freelight', view.freeLight ? '1' : '0'); } catch (e) { /* ignore */ } drawView(); });
  $('showLabels').addEventListener('change', () => { view.labels = $('showLabels').checked; drawView(); });
  $('showSeams').addEventListener('change', () => { view.seams = $('showSeams').checked; drawView(); });
  $('showChunks').checked = view.chunks;
  $('showChunks').addEventListener('change', () => {
    view.chunks = $('showChunks').checked; drawView();
    try { localStorage.setItem('gtnh-chunks', view.chunks ? '1' : '0'); } catch (e) { /* storage blocked */ }
  });
  for (const id of ['showTex', 'showTex2', 'showTex3']) $(id).addEventListener('change', () => {
    view.tex = $(id).checked; $('showTex').checked = $('showTex2').checked = $('showTex3').checked = view.tex;
    try { localStorage.setItem('gtnh-tex', view.tex ? '1' : '0'); } catch (e) { /* ignore */ }
    useTextures(view.tex); drawView();
  });
  const plan = $('plan');
  const readAt = e => {
    if (!MODEL) return;
    const r = plan.getBoundingClientRect();
    // the canvas is letterboxed by object-fit: contain
    const sc = Math.min(r.width / plan.width, r.height / plan.height);
    const offX = (r.width - plan.width * sc) / 2, offY = (r.height - plan.height * sc) / 2;
    const cell = plan.width / MODEL.W;
    const x = Math.floor((e.clientX - r.left - offX) / sc / cell), z = Math.floor((e.clientY - r.top - offY) / sc / cell);
    if (x < 0 || z < 0 || x >= MODEL.W || z >= MODEL.L) { $('read').textContent = ''; return; }
    const y = view.level;
    const v = MODEL.vox[x + MODEL.W * (z + MODEL.L * y)];
    const p = MODEL.pal[v];
    const sl = storeyAt(y).lay;
    const s = sl.sid[x + z * MODEL.W];
    const lv = MODEL.light[x + MODEL.W * (z + MODEL.L * y)];
    const room = s >= 0 ? sl.spaces[s].name + (MODEL.storeys.length > 1 && y >= MODEL.floorY ? ` (floor ${storeyAt(y).k + 1})` : '') : '';
    const [wx, wz] = worldXZ(x, z);
    $('read').textContent = `X ${wx}  Y ${worldY(y)}  Z ${wz} · chunk ${Math.floor(wx / 16)}, ${Math.floor(wz / 16)} · ${p ? p.label + ` (${p.glow ? 'ArchitectureCraft:shapeSE' : p.id + ':' + p.meta})` : `air, light ${lv}`}${room ? ' · ' + room : ''}`;
  };
  plan.addEventListener('pointermove', readAt);
  plan.addEventListener('pointerdown', readAt);
  plan.addEventListener('pointerleave', () => $('read').textContent = '');
  plan.title = 'Double-click a room to edit its name and colours';
  plan.addEventListener('dblclick', e => {
    if (!MODEL) return;
    const r = plan.getBoundingClientRect(), sc = Math.min(r.width / plan.width, r.height / plan.height), cell = plan.width / MODEL.W;
    const x = Math.floor((e.clientX - r.left - (r.width - plan.width * sc) / 2) / sc / cell), z = Math.floor((e.clientY - r.top - (r.height - plan.height * sc) / 2) / sc / cell);
    if (x < 0 || z < 0 || x >= MODEL.W || z >= MODEL.L) return;
    const sy = storeyAt(view.level), s = sy.lay.sid[x + z * MODEL.W];
    if (s >= 0 && sy.lay.spaces[s].kind !== 'corridor') showRoom(sy.lay.spaces[s].name, sy.k);
  });
  let rz = 0;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawView, 150); });
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea,dialog')) return;
    if (view.tab === 'plan' && (e.key === 'PageUp' || e.key === ']')) setLv(view.level + 1);
    if (view.tab === 'plan' && (e.key === 'PageDown' || e.key === '[')) setLv(view.level - 1);
  });
}

// ---------------------------------------------------------------- export
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
// one row per block and shape: slopes facing different ways count together
const acId = p => p.glow ? 'ArchitectureCraft:shapeSE' : p.shape != null ? 'ArchitectureCraft:shape' : p.id;
function materials(m) {
  const rows = new Map();
  m.pal.forEach((p, i) => {
    if (!p || !m.counts[i]) return;
    const k = `${p.id}|${p.meta}|${p.glow}|${p.shape ?? ''}`;
    if (rows.has(k)) rows.get(k)[1] += m.counts[i]; else rows.set(k, [p, m.counts[i]]);
  });
  return [...rows.values()].sort((a, b) => b[1] - a[1]);
}
const howTo = p => p.shape != null ? `${p.label.replace(/^.*\((.*)\)$/, '$1')} shapes cut from ${p.id}:${p.meta} on the Architect's Sawbench${p.glow ? ', then glowbrushed' : ''}`
  : p.glow ? `Square (Glow) shapes cut from ${p.id}:${p.meta} on the Architect's Sawbench, then glowbrushed` : '';
const fileBase = () => `gtnh_${S.style}_${MODEL.W}x${MODEL.L}_${LAYS.reduce((n, l) => n + l.spaces.filter(s => s.kind !== 'corridor' && s.area > 0).length, 0)}rooms${MODEL.storeys.length > 1 ? `_${MODEL.storeys.length}floors` : ''}`;
function bindExport() {
  const schem = async () => {
    try { download(fileBase() + '.schematic', await gzip(schematicNBT(placed())), 'application/octet-stream'); }
    catch (e) { alert(e.message); }
  };
  $('bSchem').addEventListener('click', schem);
  $('bCmds').addEventListener('click', () => download(fileBase() + '_setblock.txt', setblockCommands(placed(), S.origin[0], worldY(0), S.origin[2]).join('\n') + '\n', 'text/plain'));
  $('bCsv').addEventListener('click', () => {
    const rows = [['Block', 'Id', 'Meta', 'Count', 'Stacks', 'Tier', 'Note']];
    for (const [p, n] of materials(MODEL))
      rows.push([p.label, acId(p), acId(p) !== p.id ? 0 : p.meta, n, (n / 64).toFixed(1), tierName(needTier(p)), howTo(p)]);
    download(fileBase() + '_materials.csv', rows.map(r => r.map(c => /[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c).join(',')).join('\n') + '\n', 'text/csv');
  });
  $('bSave').addEventListener('click', () => download(fileBase() + '.json', JSON.stringify(S, null, 1), 'application/json'));
  $('bLoad').addEventListener('click', () => $('fileIn').click());
  $('fileIn').addEventListener('change', async () => {
    const f = $('fileIn').files[0];
    if (!f) return;
    try { adopt(JSON.parse(await f.text())); syncControls(); changed(); } catch (e) { alert('That file is not a planner project.'); }
    $('fileIn').value = '';
  });
  $('bShare').addEventListener('click', async () => {
    const h = b64u.enc(await deflate(JSON.stringify(S)));
    const url = `${location.origin}${location.pathname}#p=${h}`;
    history.replaceState(null, '', `#p=${h}`);
    try { await navigator.clipboard.writeText(url); $('bShare').textContent = 'Link copied'; } catch (e) { $('bShare').textContent = 'Link in address bar'; }
    setTimeout(() => $('bShare').textContent = 'Copy share link', 2200);
  });
}

// ---------------------------------------------------------------- start
(async function start() {
  await loadCatalog();
  let loaded = false;
  const m = location.hash.match(/#p=([\w-]+)/);
  if (m) { try { adopt(JSON.parse(await inflate(b64u.dec(m[1])))); loaded = true; } catch (e) { /* bad link: fall back */ } }
  if (!loaded) { try { const s = localStorage.getItem(STORE); if (s) { adopt(JSON.parse(s)); loaded = true; } } catch (e) { /* ignore */ } }
  if (!loaded) adopt({});
  bindControls(); bindPicker(); bindGradients(); bindPalette(); bindView(); bindExport(); initShell({ onResize: drawView });
  syncControls();
  $('showTex').checked = $('showTex2').checked = $('showTex3').checked = view.tex;
  useTextures(view.tex);
  run();
  if (await loadAtlas('textures.png')) { drawView(); paintWaiting(); if (!$('cutBox').hidden) drawCut(); }      // the textures arrive after the first, plain-colour draw
})();
