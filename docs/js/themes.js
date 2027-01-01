// The planner's themes (presets), its default settings, and the progress-tier helpers that go with them: no page,
// no browser, so the website and the in-game mod (MOD-PLAN.md) share them. Moved from app.js unchanged; the block
// catalogue (pipeline.js catalogFrom) is passed in.
import { ROLES } from './build.js';
import { tidyPieces } from './ownpieces.js';
import { splitDrawing } from './drawing.js';
import { canMake, standIn } from './colour.js';
import { B, blockInfo } from './pipeline.js';

const CONCRETE = ['White', 'Orange', 'Magenta', 'Light Blue', 'Yellow', 'Lime', 'Pink', 'Gray', 'Light Gray', 'Cyan', 'Purple', 'Blue', 'Brown', 'Green', 'Red', 'Black'];

export function presets(cat) {
  const byLabel = (label, fallback) => {
    const r = cat.rows.find(x => x.label === label);
    return r ? B(r.id, r.meta) : fallback;
  };
  const all = themes(byLabel);
  // the blocks of a castle's gate parts, the same in every theme unless it names its own
  const gate = { portcullis: B('minecraft:iron_bars', 0), bridgeDeck: B('minecraft:planks', 1), bridgeFrame: B('minecraft:log', 1), chain: B('etfuturum:chain', 0) };
  for (const t of Object.values(all)) for (const [k, v] of Object.entries(gate)) if (!t[k]) t[k] = v;
  return all;
}
function themes(byLabel) {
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
      bar: B('minecraft:planks', 4, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('minecraft:cobblestone', 0), subWall: B('minecraft:stonebrick', 0), stairs: B('minecraft:spruce_stairs', 0), rail: B('BiomesOPlenty:redwoodFence', 0),
      slope: B('minecraft:planks', 5), trim: B('minecraft:planks', 4, true), support: B('minecraft:log2', 1), supportCap: B('minecraft:planks', 5),
      road: B('minecraft:cobblestone', 0), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('minecraft:planks', 5), lampPost: B('BiomesOPlenty:redwoodFence', 0), streetLight: B('chisel:lantern', 0),
    },
    // cobblestone and stone brick walls, cobblestone tile footings and spruce beams
    'Stone keep': {
      wall: B('minecraft:stonebrick', 0), base: B('minecraft:cobblestone', 0), pillar: B('chisel:cobblestone', 1), skirting: B('chisel:cobblestone', 4),
      accent: B('minecraft:stonebrick', 3), frame: B('chisel:cobblestone', 2), floor: B('chisel:stonebricksmooth', 4),
      aisle: B('chisel:cobblestone', 10), ceiling: B('minecraft:planks', 1), light: B('minecraft:glowstone', 0),
      bar: B('chisel:lantern', 0), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('minecraft:cobblestone', 0), subWall: B('chisel:cobblestone', 4), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('minecraft:cobblestone_wall', 0),
      slope: B('minecraft:stonebrick', 0), trim: B('chisel:lantern', 0), support: B('chisel:cobblestone', 1), supportCap: B('minecraft:stonebrick', 3),
      road: B('chisel:cobblestone', 4), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('chisel:stonebricksmooth', 9), lampPost: B('minecraft:cobblestone_wall', 0), streetLight: B('chisel:lantern', 0),
    },
    'Castle': {
      wall: B('TwilightForest:tile.CastleBrick', 0), base: B('TwilightForest:tile.CastleBrick', 2), pillar: B('TwilightForest:tile.CastleBrick', 1), skirting: B('chisel:cobblestone', 4),
      accent: B('TwilightForest:tile.CastleBrick', 3), frame: B('minecraft:planks', 5), floor: B('chisel:stonebricksmooth', 4),
      aisle: B('chisel:cobblestone', 10), ceiling: B('minecraft:planks', 1), light: B('minecraft:glowstone', 0),
      bar: B('chisel:lantern', 0), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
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
      bar: B('etfuturum:copper_block', 0, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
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
      aisle: B('chisel:porcelain', 12), ceiling: B('chisel:laboratoryblock', 9), light: B('appliedenergistics2:tile.BlockQuartzLamp', 0),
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
    // (pyramid phase 1) smooth sandstone casing, small sandstone blocks, glyph bands and gold: a pyramid's capstone,
    // its wall bars and trim are glowing gold
    'Desert tomb': {
      wall: B('chisel:sandstone', 13), base: B('minecraft:sandstone', 2), pillar: B('chisel:sandstone', 4), skirting: B('minecraft:sandstone', 2),
      accent: B('chisel:sandstone_scribbles', 0), frame: B('minecraft:sandstone', 1), floor: B('chisel:sandstone', 15),
      aisle: B('chisel:sandstone', 14), ceiling: B('minecraft:sandstone', 2), light: B('chisel:glowstone', 8),
      bar: B('minecraft:gold_block', 0, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('minecraft:sandstone', 0), subWall: B('minecraft:sandstone', 2), stairs: B('minecraft:sandstone_stairs', 0), rail: B('minecraft:fence', 0),
      slope: B('minecraft:sandstone', 2), trim: B('minecraft:gold_block', 0, true), support: B('chisel:sandstone', 4), supportCap: B('chisel:sandstone', 5),
      road: B('minecraft:sandstone', 0), roadLine: B('chisel:sandstone', 3), sidewalk: B('minecraft:sandstone', 2), yard: B('minecraft:sandstone', 0), green: B('minecraft:grass', 0), path: B('chisel:sandstone', 8), plaza: B('chisel:sandstone', 14), lampPost: B('minecraft:fence', 0), streetLight: B('chisel:lantern', 0),
    },
    // (pyramid phase 7) black metal and obsidian, with green light running through it: the channels, bars and
    // capstone of a tomb-world pyramid glow green
    'Tomb world': {
      wall: B('chisel:tyrian', 14), base: B('chisel:tyrian', 12), pillar: B('chisel:obsidian', 2), skirting: B('chisel:tyrian', 13),
      accent: B('chisel:factoryblock', 8), frame: B('chisel:tyrian', 1), floor: B('etfuturum:deepslate_bricks', 0),
      aisle: B('chisel:factoryblock', 4), ceiling: B('etfuturum:deepslate_bricks', 2), light: B('chisel:froglight', 5),
      bar: B('chisel:neonite', 5, true), glass: B('ExtraUtilities:decorativeBlock2', 4), window: B('ExtraUtilities:decorativeBlock2', 4),
      subFloor: B('etfuturum:deepslate_bricks', 2), subWall: B('chisel:tyrian', 12), stairs: B('etfuturum:deepslate_tile_stairs', 0), rail: B('minecraft:iron_bars', 0),
      slope: B('chisel:tyrian', 12), trim: B('chisel:neonite', 5, true), support: B('chisel:obsidian', 2), supportCap: B('chisel:tyrian', 12),
      road: B('chisel:obsidian', 12), roadLine: B('chisel:neonite', 5), sidewalk: B('etfuturum:deepslate_bricks', 2), yard: B('minecraft:gravel', 0), green: B('etfuturum:soul_soil', 0), path: B('etfuturum:coarse_dirt', 0), plaza: B('etfuturum:deepslate_bricks', 0), lampPost: B('minecraft:nether_brick_fence', 0), streetLight: B('chisel:froglight', 5),
      spire: B('minecraft:obsidian', 0), worn: B('etfuturum:deepslate_bricks', 3),
    },
    // (pyramid phase 7) a ruin in the jungle: pale limestone, carved mazestone, jungle wood and gold, with mossy stone
    // brick along its foot, stairs and slopes (the one theme with mossy blocks)
    'Jungle temple': {
      wall: B('chisel:limestone', 5), base: B('minecraft:stonebrick', 1), pillar: B('chisel:limestone', 14), skirting: B('TwilightForest:tile.TFMazestone', 1),
      accent: B('TwilightForest:tile.TFMazestone', 3), frame: B('minecraft:log', 3), floor: B('chisel:limestone', 13),
      aisle: B('TwilightForest:tile.TFMazestone', 1), ceiling: B('minecraft:planks', 3), light: B('minecraft:glowstone', 0),
      bar: B('minecraft:gold_block', 0, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('minecraft:stonebrick', 0), subWall: B('TwilightForest:tile.TFMazestone', 1), stairs: B('etfuturum:mossy_stone_brick_stairs', 0), rail: B('minecraft:cobblestone_wall', 0),
      slope: B('minecraft:stonebrick', 1), trim: B('minecraft:gold_block', 0, true), support: B('minecraft:log', 3), supportCap: B('chisel:limestone', 14),
      road: B('minecraft:cobblestone', 0), roadLine: B('chisel:limestone', 14), sidewalk: B('minecraft:stonebrick', 0), yard: B('minecraft:gravel', 0), green: B('minecraft:grass', 0), path: B('etfuturum:grass_path', 0), plaza: B('chisel:limestone', 13), lampPost: B('minecraft:cobblestone_wall', 0), streetLight: B('minecraft:glowstone', 0),
      worn: B('chisel:moss', 0),
    },
    // red brick on black stone, with brass bands, steel columns and amber light (FACTORY-PLAN.md)
    'Brick foundry': {
      wall: B('minecraft:brick_block', 0), base: B('etfuturum:deepslate_bricks', 0), pillar: B('etfuturum:polished_deepslate', 0), skirting: B('etfuturum:deepslate_bricks', 0),
      accent: B('chisel:nether_brassBlock', 4), frame: B('etfuturum:deepslate_bricks', 4), floor: B('chisel:brutalism', 9),
      aisle: B('etfuturum:deepslate_bricks', 2), ceiling: B('etfuturum:deepslate_bricks', 2), light: B('chisel:froglight', 4),
      bar: B('chisel:neonite', 1, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:nucrete', 4), subWall: B('etfuturum:deepslate_bricks', 0), stairs: B('etfuturum:deepslate_brick_stairs', 0), rail: B('minecraft:iron_bars', 0),
      slope: B('etfuturum:deepslate_bricks', 2), trim: B('chisel:neonite', 1, true), support: B('chisel:steelblock', 1), supportCap: B('chisel:nether_brassBlock', 1),
      road: B('minecraft:cobblestone', 0), roadLine: B('minecraft:double_stone_slab', 8), sidewalk: B('chisel:brutalism', 1), yard: B('chisel:brutalism', 0), green: B('minecraft:grass', 0), path: B('minecraft:gravel', 0), plaza: B('chisel:brutalism', 9), lampPost: B('minecraft:nether_brick_fence', 0), streetLight: B('chisel:lantern', 1),
      spire: B('etfuturum:deepslate_bricks', 2), worn: B('chisel:brickCustom', 5),
    },
    // a white factory with safety-orange bands, bare concrete inside and teal light (FACTORY-PLAN.md)
    'Modern factory': {
      wall: B('etfuturum:concrete', 0), base: B('chisel:nucrete', 3), pillar: B('etfuturum:concrete', 8), skirting: B('chisel:nucrete', 1),
      accent: B('etfuturum:concrete', 1), frame: B('etfuturum:concrete', 15), floor: B('chisel:nucrete', 11),
      aisle: B('chisel:nucrete', 4), ceiling: B('chisel:nucrete', 3), light: B('chisel:froglight', 0),
      bar: B('chisel:neonite', 6, true), glass: B('ExtraUtilities:decorativeBlock2', 0), window: B('ExtraUtilities:decorativeBlock2', 0),
      subFloor: B('chisel:nucrete', 4), subWall: B('chisel:nucrete', 0), stairs: B('minecraft:stone_brick_stairs', 0), rail: B('minecraft:iron_bars', 0),
      slope: B('etfuturum:concrete', 0), trim: B('chisel:neonite', 6, true), support: B('chisel:nucrete', 3), supportCap: B('chisel:factoryblock', 6),
      road: B('chisel:road', 0), roadLine: B('chisel:road', 9), sidewalk: B('chisel:brutalism', 0), yard: B('chisel:nucrete', 3), green: B('minecraft:grass', 0), path: B('minecraft:gravel', 0), plaza: B('chisel:nucrete', 7), lampPost: B('gregtech:gt.blockfencemetal', 0), streetLight: B('chisel:froglight', 0),
      spire: B('etfuturum:concrete', 0), worn: B('chisel:nucrete', 8),
    },
  };
}

// themes Randomize gives mostly to pyramids, tombs and necropolises, picked from the seed (randomize.js), apart from
// the themes it picks for every base; and the factory themes, picked from the seed the same way, for any other base
export const RANDOM_TOMBS = ['Desert tomb', 'Tomb world', 'Jungle temple'], RANDOM_WORKS = ['Brick foundry', 'Modern factory'];
export const RANDOM_LATER = [...RANDOM_TOMBS, ...RANDOM_WORKS];

export const DEFAULT = () => ({
  style: 'cross', width: 64, length: 64, rooms: 9, corridor: 4, door: 4, center: 'hub', entrances: ['N', 'S', 'E', 'W'], seed: 7,
  hall: 8, skybridge: true, floatBridges: false, roomH: 14, hubH: 14, corrH: 14, doorH: 7, basement: false, basementH: 4, groundFill: false, floors: 1, storeyH: 6, service: false, serviceH: 2, floorPlans: [], symmetric: false, mirror: false,
  floorStyle: 'aisle', walkways: 'off', catwalkLook: 'own', floorMarks: 'off', railSiding: false, controlRoom: 'plain', raisedRoofs: 'off', roofChimneys: '0', wallPiers: 'off', yardPieces: 'off', surround: 'off', roofSign: 'off', yards: 'off', roomWindows: 'off', ceilingPattern: 'off', outsidePattern: 'off', patternTint: 'own', floorBorderDrawing: '', medallionsDrawing: '', wallPanelsDrawing: '', bandPatternDrawing: '', ceilingPatternDrawing: '', outsidePatternDrawing: '', padSize: 'auto', massing: 'none', stairTowers: '0', factoryPlan: 'long', conveyorBridge: false, frameSpacing: 'auto', machineRows: 'auto', galleries: 'both', loadingDock: true, hallRoof: 'theme', hallTrusses: 'theme', hallPiers: 'theme', chimneys: 'theme', chimneyLook: 'theme', hallWalks: 'off', hallPits: 'off', hallCrane: '0', grandFeature: 'off', stairTowerLook: 'solid', castlePlan: 'random', castleTowers: 'random', pyramidRoof: 'off', pyramidPlan: 'random', pyramidTop: 'auto', pyramidRooms: 'chambers', pyramidFaces: 'smooth', terraceDepth: 6, pyramidStairs: 'inside', pyramidEntrance: false, pyramidGallery: false, roofComb: false, decay: false, faceBands: 'off', capstoneBlock: 'auto', capstoneSize: '5', cornerRidges: false, serdab: false, lightSlot: false, sarcophagus: false, necroPlace: 'middle', necroDecor: false, tombDetails: false, corbelCeilings: false, wallNiches: false, obelisks: 'off', taludTablero: false, roofCombs: false, ridgeLines: false, panelledWall: false, districtCauseway: false, cryptLevels: 0, hiddenChamber: false, pyramidShafts: false, relievingChambers: false, tombLevels: 2, tombDescent: 'corridor', tombEntrance: 'mastaba', tombAxis: 'straight', tombWell: false, cryptHalls: false, necroSats: 2, causeway: true, enclosure: 'single', avenue: 'statues', sacredLake: true, mastabas: true, crenels: 'auto', portcullis: false, barbican: false, moat: false, moatWater: false, drawbridge: false, towerRoof: 'auto', flankTowers: false, machicolations: false, bartizans: false, talus: false, grandEntrance: false, perimeterWall: false, bentApproach: false, water: false, parapetLamps: false, corridorEdges: 'light', windows: 'slots', courtyard: 'open', lightSpacing: 5,
  monument: 'off', monumentSize: 23, monumentAt: 'auto', ownPieces: [], tunnels: 'off', tunnelStreets: 'off',
  doors: 'off', doorLook: 'theme', chairs: false, beds: false, fineLadders: false, turretCorbels: false, poolTiles: false,
  centerpiece: 'off', centerpieceAt: 'hub', desks: 'off', banners: 'off', chains: false, wear: 'off', furniture: 'off', furnitureLook: 'theme', windowBoxes: false, giantFlowers: false, moss: false, benches: false,
  medallions: 'off', buildingSign: 'off', nameplates: 'off', wayFinding: 'off', signText: '', directory: 'off', screens: 'off',
  roomSigns: 'off', floorBorder: 'off', windowFrames: 'off', stainedGlass: 'off', stainedFill: 'clear', pillarCarve: 'plain', wallPanels: 'off', bandPattern: 'off', wallAmount: 'some', doorCrest: false, techLit: true, skirtLines: false, thinRails: false, roofVents: false, outsideTiles: false, castleTiles: false, insideTiles: false, potPlants: false, wallPlants: false, groundPlants: false,
  ribs: 'off', corridorCeiling: 'off', roundCrossings: false, pillarArches: 'off',
  arches: false, columns: 'square', carvedBand: 'off',
  fineDetail: 'off', detailSet: 'own', trimStyle: 'thin', barStyle: 'thin', ceilStyle: 'framed', lineTint: 'own', barTint: 'own', windowLines: true, fasciaLines: true,
  openLines: 'doors', coveLights: true, floorLines: false, pillarLines: true, stairLines: true, lanterns: 'off', detailAmount: 'all', detailLimit: '500000',
  noLights: false, autoLight: true, floorLights: true, ceilingLights: true, wallBars: true, bands: true, courtWindows: true, courtLights: true, domeGlow: true, hangTurrets: true, streetLamps: true, parapet: true,
  atrium: 2, overhang: 0, pillarSpacing: 8, shapes: true, chamfer: true, trim: true, bevel: true, roofSlope: true,
  palette: null, preset: 'White lab', perRoom: false, roomOverrides: {}, roomNames: {}, allRoomSize: null, locks: [], roomShape: 'rect', roundRoof: 'dome', oddRooms: false,
  origin: [0, 64, 0], facing: 0, gradients: {}, progress: null,
});

// every setting a plan of this planner can hold: the defaults, and those the page adds as it is used (the
// palette generator's), and ownPattern, which older plans have (adoptSettings). A plan with others was made with a newer planner (the in-game mod says so).
export const PLAN_KEYS = () => [...Object.keys(DEFAULT()), 'paletteFrom', 'paletteGen', 'accentShift', 'ownPattern'];

// A share link leaves out what a plan has as it first was: a setting at its first default, a block its theme first had (forLink). So those are
// what a plan that doesn't say gets, and must never change. When a default or a theme's block does change, what it was goes in here (a
// test says so, tests/links.test.mjs): settings: { name: value }, themes: { name: { part: block } }, a whole theme if it is taken out.
export const FIRST = { settings: { perRoom: true }, themes: { 'Modern factory': { accent: { id: 'etfuturum:concrete', meta: 14, glow: false } } } };
export const firstSettings = () => ({ ...DEFAULT(), ...FIRST.settings });
export const firstThemes = cat => { const all = presets(cat), out = {}; for (const n of new Set([...Object.keys(all), ...Object.keys(FIRST.themes)])) out[n] = { ...all[n], ...FIRST.themes[n] }; return out; };
const themeUnder = (all, S) => all[S.preset] || all['White lab'];

// the plan as a share link holds it: only what differs from those (always its theme, so it is never empty), and only the pieces of your own
// that stand somewhere in it. adoptSettings makes it whole again
export function forLink(S, cat) {
  const first = firstSettings(), under = themeUnder(firstThemes(cat), S), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), out = { preset: S.preset }, blocks = {};
  for (const k of Object.keys(S)) if (k !== 'palette' && k !== 'ownPieces' && (!(k in first) || !same(S[k], first[k]))) out[k] = S[k];
  for (const k of Object.keys(S.palette || {})) if (!same(S.palette[k], under[k])) blocks[k] = S.palette[k];
  if (Object.keys(blocks).length) out.palette = blocks;
  const said = JSON.stringify(out), used = (S.ownPieces || []).filter(p => said.includes(`"own-${p.id}"`));
  if (used.length) out.ownPieces = used;
  return out;
}

// a saved plan, share link or project completed as the page completes it: the first defaults under it (a new plan: today's), its theme's
// blocks under its palette (roles added since it was saved)
export function adoptSettings(obj, cat) {
  // projects saved before origins became neutral carried one specific site; reset it
  if (obj && String(obj.origin) === '-1238,62,-974') obj = { ...obj, origin: DEFAULT().origin };
  const from = obj && Object.keys(obj).length;
  const S = { ...(from ? firstSettings() : DEFAULT()), ...obj };
  // (the limit on fine detail once counted blocks)
  S.detailLimit = { 5000: '100000', 10000: '250000', 20000: '500000', 40000: '1000000' }[S.detailLimit] || S.detailLimit;
  splitDrawing(S);
  tidyPieces(S);
  S.palette = { ...themeUnder(from ? firstThemes(cat) : presets(cat), S), ...(S.palette || {}) };
  return S;
}

// the latest tier among a set of block references
export const maxTier = (cat, refs) => refs.reduce((m, r) => { const i = r && blockInfo(cat, r); return i ? Math.max(m, i.tier ?? 0) : m; }, 0);
// (the castle gate's parts don't count: they are the same in every theme, and only castles use them)
export const presetTier = (cat, name) => maxTier(cat, Object.entries(presets(cat)[name] || {}).filter(([k]) => !ROLES.find(r => r.key === k)?.castle).map(([, v]) => v));

// Adapt to my tier: every block above the player's tier swapped for the nearest in colour of the same kind
// that they can make (standIn in colour.js). Gradients swap their stops and steps the same way. Changes S in
// place and returns the swaps made, [{ from, to }], one per different block. Which blocks the player can make
// is colour.js setProgress, as the caller set it.
export function adaptToTier(S, cat) {
  const swaps = new Map();
  const swap = ref => {
    if (!ref) return ref;
    const i = blockInfo(cat, ref);
    if (!i || canMake(i)) return ref;
    const k = `${ref.id}:${ref.meta | 0}`;
    if (!swaps.has(k)) swaps.set(k, { from: i, to: standIn(i, cat.rows) });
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
