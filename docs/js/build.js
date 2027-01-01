// Turns a 2D layout into a 3D block model using palette roles.
import { yardDesign, yardLook, castleSquares } from './yards.js';
import { OUT, FLOOR, WALL, DOOR, COURT, VOID, GROUND, segDist, STYLES, symAxes, frontStairProfile, pyramidFront, pyramidStairSides, pyramidTriple, TRIPLE_LAND, pyramidFaced, chapelSides } from './layout.js';
import { isMirrored } from './check.js';
const STYLES_SPIRAL = new Set(Object.keys(STYLES).filter(k => STYLES[k].spiral));
import { designFor, designAt, roundDesignAt, axes, isSlot, lines, padFor, EDGE } from './floors.js';
import { addLines, whole, gardenLight, lineBlock } from './detail.js';
import { planLights, groupOf, overLimit } from './finelights.js';
import { hasVents } from './carving.js';
import { starFits, starOn, starRoom, starSite } from './gigasite.js';
import { YARD_TOP, surroundOn, layYard, ringAt, sidingOn, SIDING, yardFits, yardOn, yardSites, sitesOf, YARD_PIECES } from './yardworks.js';
import { signSize } from './roofsign.js';
import { layDeco } from './deco-room.js';
import { SURROUND_TOP, laySiding, laySurround } from './surrounds.js';
import { basinOf, linkGrid, towerBlocks, towerGrid } from './yard-art.js';
import { LEVEL, yardBlocks, yardGrid } from './tank-art.js';
import { deskFor } from './desks.js';
import { catwalkLevels, dressCatwalks, planCatwalks } from './catwalks.js';
import { COLUMN, catwalkId, catwalkMeta, cornerWay, hallMarks, markId, markMeta, modBlock } from './modblocks.js';
import { partsLook, pierSpots, piersOn, raisedSites, roofsOn, stackSites, stacksOn, walkwaysOn } from './factoryparts.js';
import { tunnelsOn, isTunnel, tunnelHigh, layBays } from './tunnels.js';
import { layCrossings, crossingsPossible } from './crossings.js';
import { glassOn } from './vaults.js';
import { layMonument, monumentTop } from './monuments.js';
import { arches, columns, carvedBand, CAPITALS, BANDS } from './carved.js';
import { framesOf, hallBox } from './factory.js';
import { hallLook, hallRoofOf, chimneysOf, layHallRoof, hangTrusses, layChimney, layPier, layPiers } from './halls.js';
import { craneLevels, cranesAt, featureOf, layCrane, layRings, layStar, ringsAt, ringsOf, starOf } from './hallworks.js';
import { swapped, halfFull, shallowUp, SHAPE, GLOW_OF, SHAPE_NAME, HANGING, faceSeam, slopeSeams, orient, wedgeUp, wedgeDown, wedgeVertical, cornerInUp, cornerInDown, cornerCap, cornerOutUp, cornerOutDown } from './shapes.js';

const TILES_HEAVY = 500000;                       // more tiles than this get a warning (DETAIL-PLAN.md section 18 has the frame rates)

export const ROLES = [
  { key: 'wall', label: 'Walls', hint: 'Main wall surface' },
  { key: 'base', label: 'Base, roof edge and parapet', hint: 'Bottom row of walls, top trim, parapet' },
  { key: 'pillar', label: 'Corner pillars', hint: 'Full-height wall corners' },
  { key: 'skirting', label: 'Skirting', hint: 'First block above the floor along walls' },
  { key: 'accent', label: 'Accent (default)', hint: 'Wall bands and floor lines; rooms can override' },
  { key: 'frame', label: 'Door frames', hint: 'Jambs and headers around doorways' },
  { key: 'floor', label: 'Room floors', hint: 'Main floor of rooms' },
  { key: 'aisle', label: 'Aisles and corridor floors', hint: 'Walkway floor tiles' },
  { key: 'ceiling', label: 'Ceilings and roof', hint: 'One layer: ceiling below, roof above' },
  { key: 'light', label: 'Light blocks', hint: 'Floor grid, ceiling grid, core centre' },
  { key: 'bar', label: 'Wall light bars (default)', hint: 'Vertical bars on the light grid; rooms can override' },
  { key: 'glass', label: 'Courtyard glass', hint: 'Windows facing courtyards and courtyard roofs' },
  { key: 'window', label: 'Exterior windows', hint: 'Window slots in outside walls' },
  { key: 'subFloor', label: 'Basement floor', hint: 'Service floor under the rooms (walkways under corridors use the aisle block)', sub: true },
  { key: 'subWall', label: 'Basement walls and pillars', hint: 'Outer basement walls, support pillars, fill under the basement stairs', sub: true },
  { key: 'stairs', label: 'Stairs', hint: 'Stair block for flights between floors and to the basement; turned to face the right way automatically', stairs: true },
  { key: 'rail', label: 'Railings', hint: 'Railing beside each flight, around the openings above and around atrium galleries', stairs: true },
  { key: 'slope', label: 'Slopes and chamfers', hint: 'Material of the ArchitectureCraft slopes: ceiling chamfers, angled room corners, sloped roof edges', shapes: true },
  { key: 'trim', label: 'Neon trim', hint: 'Glowing strip under the ceiling chamfers and along the edge of atrium galleries', shapes: true },
  { key: 'support', label: 'Support pillars', hint: 'Shaft of the pillars under parts of an upper floor that overhang the floor below', overhang: true },
  { key: 'supportCap', label: 'Pillar bases and capitals', hint: 'The wider plinth at the foot of each support pillar and the capital at its top (and their slopes)', overhang: true },
  { key: 'road', label: 'Roads and parking lots', hint: 'Asphalt of the streets, service roads and parking lots in district layouts', ground: true },
  { key: 'roadLine', label: 'Road markings', hint: 'Parking bay lines', ground: true },
  { key: 'sidewalk', label: 'Sidewalks and driveways', hint: 'Paving beside the roads, alleys and driveways', ground: true },
  { key: 'yard', label: 'Yards', hint: 'Loading and storage yards of warehouses and factories', ground: true },
  { key: 'green', label: 'Lawns and gardens', hint: 'Grass of parks, gardens, lawns and the village green', ground: true },
  { key: 'path', label: 'Paths', hint: 'Footpaths through villages and parks', ground: true },
  { key: 'plaza', label: 'Plazas and squares', hint: 'Paved squares, plazas and the middle of parks', ground: true },
  { key: 'lampPost', label: 'Light pole posts', hint: 'The post of each light pole along the curbs', ground: true },
  { key: 'streetLight', label: 'Light pole lamps', hint: 'The lamp on top of each light pole', ground: true },
  { key: 'portcullis', label: 'Portcullis and murder holes', hint: 'The bars of the portcullis in a castle\'s gate and of the murder holes in the gate passage\'s ceiling', castle: 'portcullis' },
  { key: 'bridgeDeck', label: 'Drawbridge deck', hint: 'The boards of the drawbridge over a castle\'s moat', castle: 'drawbridge' },
  { key: 'bridgeFrame', label: 'Drawbridge frame', hint: 'The beams along the drawbridge\'s sides', castle: 'drawbridge' },
  { key: 'chain', label: 'Drawbridge chains', hint: 'The chains from the drawbridge\'s far end up to the gate\'s wall', castle: 'drawbridge' },
  { key: 'spire', label: 'Tower roofs', hint: 'The spires over circular rooms with wizard tower roofs, and pyramid roofs; left unset, each tower takes its room\'s accent colour', spire: true },
  { key: 'worn', label: 'Worn blocks', hint: 'The worn blocks Decay sets into a pyramid\'s faces and outside walls; left unset, the Base block', worn: true },
];
// a palette saved before a role existed falls back to a similar role
const FALLBACK = { subFloor: 'floor', subWall: 'base', stairs: 'frame', rail: 'glass', slope: 'wall', trim: 'bar', support: 'pillar', supportCap: 'base',
  road: 'base', roadLine: 'wall', sidewalk: 'floor', yard: 'subFloor', green: 'aisle', path: 'floor', plaza: 'floor', lampPost: 'frame', streetLight: 'light',
  worn: 'base', portcullis: 'rail', bridgeDeck: 'floor', bridgeFrame: 'frame', chain: 'rail' };

// the earth round a basement (the app passes the catalogue's own entries as palette.fillDirt and fillGrass)
const TURF = /^minecraft:(grass|mycelium)$/;       // ground whose top is not its side
const SOIL = {
  dirt: { id: 'minecraft:dirt', meta: 0, label: 'Dirt', color: '8e6945', flags: 0, light: 0, tile: -1 },
  grass: { id: 'minecraft:grass', meta: 0, label: 'Grass', color: '6c9a3f', flags: 0, light: 0, tile: -1 },
};
// still water (a source block): light passes it, nothing spawns in it; laid only where it is held in on
// every side and below, so it stays put when the schematic is pasted
// what the surrounds are built of beside the palette's own (surrounds.js): steel, coal, rock and ores, and water as it falls
const plainBlock = (id, meta, label, color, flags = 0) => ({ id, meta, label, color, flags, light: 0, tile: -1 });
// what the inks of a large sculpture are in whole blocks: parts of the palette, or blocks of SURROUND_BLOCKS
const ART_BLOCKS = { body: 'wall', ink: 'dark', dark: 'dark', gray: 'dark', iron: 'steel', pale: 'steel', gold: 'accent', accent: 'accent', yellow: 'accent', copper: 'copper', glass: 'glass' };
const YARD_LABEL = { tank: 'Storage tank', sphere: 'Gas holder', silo: 'Silo', water: 'Water tower', headframe: 'Headframe', bridge: 'Pipe bridge', pipe: 'Tank pipe', walk: 'Yard catwalk' }, STEELED = new Set(['tank', 'sphere', 'silo', 'water', 'bridge']);
// (a tank is of steel plates even where the walls are brick)
const inSteel = g => ({ ...g, cells: g.cells.map(c => c.hid ? c : { ...c, key: c.key + '|steel', ink: c.ink === 'body' ? 'ash' : c.ink, at: (x, y, z) => { const q = c.at(x, y, z); return q === 'body' ? 'ash' : q; } }) });
const SURROUND_BLOCKS = { copper: plainBlock('minecraft:stained_hardened_clay', 1, 'Orange Stained Clay', 'a15325'), dark: plainBlock('etfuturum:concrete', 7, 'Gray Concrete', '3d3d3d'), coal: plainBlock('minecraft:coal_block', 0, 'Block of Coal', '121212'), gravel: plainBlock('minecraft:cobblestone', 0, 'Cobblestone', '7a7a7a'), ore0: plainBlock('minecraft:iron_ore', 0, 'Iron Ore', 'b08d75'), ore1: plainBlock('minecraft:gold_ore', 0, 'Gold Ore', 'd8b64a'), ore2: plainBlock('minecraft:redstone_ore', 0, 'Redstone Ore', 'a33a3a'), ore3: plainBlock('minecraft:lapis_ore', 0, 'Lapis Lazuli Ore', '3a5fb0'), steel: plainBlock('minecraft:iron_block', 0, 'Block of Iron', 'dbdbdb'), foam: plainBlock('minecraft:snow', 0, 'Snow Block', 'f0fbfb'), spill: plainBlock('minecraft:packed_ice', 0, 'Packed Ice', 'a5c4f5') };
export const WATER = { id: 'minecraft:water', meta: 0, label: 'Water', color: '3f76e4', flags: 1 | 4, light: 0, tile: -1 };

// The cells of a floor that carry a wall light bar. Each straight panel of wall (the run of plain wall between
// two corner pillars, or between a pillar and a door frame) gets its own bars, spread evenly and mirrored
// about the panel's middle like a room's light grid (floors.js: at most S apart, about half a step in from
// each end), so the bars on every wall look even whatever the wall's length or where its doors are.
// Panels under 3 blocks get none. TT(x, z) gives the cell type. Returns per cell 1 for a bar, 2 for a window
// column (at least 2 blocks from the panel's bar lines and from its ends; windows sit between the bars), else 0.
export function wallBarCells(W, L, S, TT) {
  const bars = new Uint8Array(W * L);
  const wl = t => t === WALL || t === DOOR;
  // 1 along x, 2 along z, 0 for anything else (corners, jambs, ends)
  const dir = (x, z) => {
    if (TT(x, z) !== WALL) return 0;
    const n4 = [TT(x + 1, z), TT(x - 1, z), TT(x, z + 1), TT(x, z - 1)];
    if (n4.includes(DOOR)) return 0;
    const horiz = wl(n4[0]) || wl(n4[1]), vert = wl(n4[2]) || wl(n4[3]);
    return horiz && !vert ? 1 : vert && !horiz ? 2 : 0;
  };
  const D = new Uint8Array(W * L);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) D[x + W * z] = dir(x, z);
  const run = (cells) => {
    const n = cells.length;
    if (n < 3) return;
    const ls = [-1, ...lines(n, S), n];
    cells.forEach((c, i) => {
      const d = Math.min(...ls.map(p => Math.abs(p - i)));
      bars[c] = d === 0 ? 1 : d >= 2 ? 2 : 0;
    });
  };
  for (let z = 0; z < L; z++) {
    let cells = [];
    for (let x = 0; x <= W; x++) {
      if (x < W && D[x + W * z] === 1) cells.push(x + W * z);
      else { run(cells); cells = []; }
    }
  }
  for (let x = 0; x < W; x++) {
    let cells = [];
    for (let z = 0; z <= L; z++) {
      if (z < L && D[x + W * z] === 2) cells.push(x + W * z);
      else { run(cells); cells = []; }
    }
  }
  return bars;
}

// The parts of a build a gradient can run over: the role whose plain block it replaces, the directions it
// can run in (the first is the default), and whether the part lies flat (floors, ceilings) for blending.
export const GRADIENT_PARTS = [
  { key: 'wall', label: 'Walls', role: 'wall', dirs: ['storey', 'up', 'outside', 'floor', 'across', 'along'], hint: 'The plain wall between the stripes, bars and pillars, and the slopes beside it; tower walls have their own. Over the whole outside, it also takes in the outside base, skirting, corner pillars, roof edge and parapet, and the tower walls' },
  { key: 'towerWall', label: 'Tower walls', role: 'wall', dirs: ['each', 'up', 'storey', 'floor'], hint: 'The walls of round rooms and towers, and the slopes beside them' },
  { key: 'floor', label: 'Floors', role: 'floor', dirs: ['out', 'floor', 'across', 'along'], flat: true, hint: 'The main floor block of every room (the design\'s other blocks stay)' },
  { key: 'ceiling', label: 'Ceilings and roofs', role: 'ceiling', dirs: ['out', 'floor', 'across', 'along'], flat: true, hint: 'Flat ceilings, which are also the roof' },
  { key: 'dome', label: 'Domes', role: 'ceiling', dirs: ['each', 'out'], hint: 'The shells of domes over round rooms' },
  { key: 'spire', label: 'Tower roofs', role: 'spire', dirs: ['each'], hint: 'The spires over round rooms with wizard tower roofs, and pyramid roofs' },
];
export const GRADIENT_DIRS = { up: 'Up the whole build', outside: 'Over the whole outside, ground to roof', storey: 'Up each storey', floor: 'One step per floor', each: 'Up each one on its own', out: 'Out from the middle of each room', across: 'West to east', along: 'North to south' };
// smooth noise, 0 to 1, in clouds about 7 blocks across with smaller ones on their edges
function cloud(x, y, z, seed) {
  const at = (a, b, c) => { let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791) ^ seed; h = Math.imul(h ^ h >>> 15, 2246822519); h = Math.imul(h ^ h >>> 13, 3266489917); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const smooth = (px, py, pz) => {
    const a = Math.floor(px), b = Math.floor(py), c = Math.floor(pz), s = t => t * t * (3 - 2 * t), u = s(px - a), w = s(py - b), v = s(pz - c), mix = (p, q, t) => p + (q - p) * t;
    const row = (b, c) => mix(at(a, b, c), at(a + 1, b, c), u);
    return mix(mix(row(b, c), row(b + 1, c), w), mix(row(b, c + 1), row(b + 1, c + 1), w), v);
  };
  return 0.7 * smooth(x / 7, y / 5, z / 7) + 0.3 * smooth(x / 3 + 40, y / 2.5 + 40, z / 3 + 40);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// The step (0 to n-1) at a place t (0 to 1) along a gradient of n steps. bands: n even bands. dither and
// noise blend each pair of neighbouring steps: the share of the next step grows evenly between them, in a
// 4 x 4 ordered pattern (dither) or at random (noise, the same for the same x, y, z and seed). waves: bands with
// edges that run in and out of each other; patches: clouds of every step all over, wherever along the gradient. Upright parts
// take the pattern on (x + z, y), flat ones on (x, z).
export function gradientStep(t, n, blend, x, y, z, flat = false, seed = 0) {
  if (blend === 'waves' || blend === 'patches') {
    const f = cloud(x, y, z, seed);
    return Math.max(0, Math.min(n - 1, Math.floor(blend === 'waves' ? t * n + (f - 0.5) * Math.min(5, 1.1 * n) : ((f - 0.5) * 1.9 + 0.5) * n)));
  }
  if (blend !== 'dither' && blend !== 'noise') return Math.min(n - 1, Math.floor(t * n));
  const v = t * (n - 1), b = Math.floor(v), f = v - b;
  const [a, c] = flat ? [x, z] : [x + z, y];
  const thr = blend === 'dither' ? (BAYER[(a & 3) + 4 * (c & 3)] + 0.5) / 16
    : ((Math.imul(x * 73856093 ^ y * 19349663 ^ z * 83492791, 2246822519) ^ seed) >>> 0) / 4294967296;
  return Math.min(n - 1, b + (f > thr ? 1 : 0));
}

export function gridOffset(n, S) {
  for (let c = 0; c < S; c++) if (((2 * c - (n - 1)) % S + S) % S === 0) return c;
  return Math.floor(((n - 1) % S) / 2);
}

// layIn: one plan for every floor, or an array with one plan per floor (ground first).
// roomAccent: per-space accents, or (with an array of plans) an array of those, one per floor.
// The 3×3 ring round a pillar's shaft that its plinth and capital fill.
const CAP_RING = [];
for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (dx || dz) CAP_RING.push({ dx, dz });

export function build(layIn, cfg, palette, roomAccent) {
  // No light sources: nothing that gives light is placed. The lighting features are off, nothing is
  // glowbrushed, and any light block still placed (a theme's light block in a floor design, a basement lamp,
  // a block of the palette that glows) becomes the commonest plain block beside it (see unlight)
  const noLights = !!cfg.noLights;
  if (noLights) cfg = { ...cfg, floorLights: false, ceilingLights: false, courtLights: false, domeGlow: false, streetLamps: false, autoLight: false,
    corridorEdges: cfg.corridorEdges === 'light' ? 'accent' : cfg.corridorEdges };
  // (a factory's hall has a roof of its own, and its floors share their walls)
  if (STYLES[cfg.style]?.factory) cfg = { ...cfg, pyramidRoof: 'off', roofCombs: false, overhang: 0 };
  const N = Math.max(1, Math.min(8, Array.isArray(layIn) ? layIn.length : (cfg.floors | 0 || 1)));   // floors, counting the ground floor
  const lays = Array.isArray(layIn) ? layIn : Array(N).fill(layIn);
  const accs = Array.isArray(layIn) ? (roomAccent || []) : Array(N).fill(roomAccent);
  const lay = lays[0];
  const { W, L } = lay;
  const S = Math.max(2, cfg.lightSpacing | 0);
  // a pyramid (pyramid phase 1, plans.js): a true pyramid's faces rise over the whole building (pyramidFaces), so
  // its top floor is as high as the floors below, and nothing on any floor's roof stands out through them
  const pyrBody = Array.isArray(layIn) && layIn.pyramid || null, shell = !!pyrBody && pyramidFaced(pyrBody.plan);
  // what stands on its top (pyramid phase 7, layout.js pyramidTopOf). Under a temple room the faces stop at the roof of
  // the floor below, and the temple stands on that roof: KF, the last floor under the faces. Over a pyramid with
  // terraces, a capstone or a landing platform covers the whole top floor, so its rooms are all as high (capped).
  const PT = pyrBody ? pyrBody.top : null, KF = !shell ? -1 : PT === 'temple' || PT === 'comb' ? N - 2 : N - 1;
  const capped = !!pyrBody && !shell && (PT === 'capstone' || PT === 'platform');
  // its ground floor square (in a necropolis, pyramid phase 5, the district's other buildings stand round it)
  const PB = pyrBody && pyrBody.box || null, inPB = (x, z) => !PB || (x >= PB.x0 && x <= PB.x1 && z >= PB.z0 && z <= PB.z1);
  // a tomb (tomb phase 3, layout.js tombGeom): its levels below ground are floors 1 to N - 1, the building on
  // the surface the top floor; no windows or roofs below ground, and earth round it all
  const tomb = Array.isArray(layIn) && layIn.tomb || null;
  const keep = tomb ? new Set() : null;
  // (a stair tower is as tall as the space behind its doorway, so their roofs meet flush)
  const topH = s => { if (isTunnel(cfg, s)) return tunnelHigh(s.wide || Math.min(s.rects[0].x1 - s.rects[0].x0, s.rects[0].z1 - s.rects[0].z0) + 1, cfg.corrH); if (shell && KF === N - 1) return Math.max(3, cfg.storeyH | 0 || 6); if (capped) return lays[N - 1].spaces.some(q => q.temple && q.area) ? cfg.hubH : cfg.roomH; if (s.pylon) return Math.min(40, (cfg.hubH | 0) + 8); const k = s.like || s.kind; return k === 'hub' ? cfg.hubH : k === 'corridor' ? cfg.corrH : cfg.roomH; };
  const maxTop = Math.max(...lays[N - 1].spaces.filter(s => s.area > 0).map(topH), 3);
  const lowH = Math.max(3, cfg.storeyH | 0 || 6);                     // clear height of every floor but the top one
  const BF = cfg.basement && !tomb ? Math.max(2, cfg.basementH | 0) + 1 : 0;  // the basement's layers below the ground floor
  // crypt levels (pyramid phase 6), below the basement if there is one: CN of them, each CR layers (its floor and 5
  // of air); CY: the layer the basement's floor, or the ground floor, stands on
  const CN = tomb ? 0 : Math.max(0, Math.min(4, cfg.cryptLevels | 0)), CR = 6, CY = CN * CR;
  // a castle's dry moat is dug MD deep below the ground, into earth laid below the whole plot
  const MD = lay.moat && STYLES[cfg.style]?.castle ? 3 : 0;
  // water features (phase 5) are pools 2 deep, sunk into the ground: 2 layers below it, on a base with
  // outdoor ground or a courtyard
  // (and a necropolis's sacred lake, pyramid phase 5)
  const yardIs = lay.yards ? yardLook(cfg) : null;   // courtyards with a way in (yards.js)
  const squares = STYLES[cfg.style]?.castle ? castleSquares(cfg, lay, GROUND, lays.monuments) : [];      // (a castle's paved square)
  const WD = lays.surround?.kind === 'canal' || squares.some(q => q.look === 'water') || (cfg.water && (lay.ground || (lay.courts || []).length)) || lay.necro?.lake || yardIs === 'water' || lay.yards?.some(y => y.look === 'water') ? 2 : 0;
  // a pyramid's hidden chamber (pyramid phase 2): 4 high under the core, below the ground floor's floor
  const HC = cfg.hiddenChamber && pyrBody && !cfg.basement && !CN ? 5 : 0;
  const F = Math.max(BF + CY, MD, WD, HC);                                  // layers below the ground floor
  // service floors: a crawl space for cables and pipes between each floor and the next, G layers
  // (its floor, which is the ceiling below, and its clear height; the floor above is its ceiling)
  const G = cfg.service && N > 1 && !STYLES[cfg.style]?.castle && !STYLES[cfg.style]?.pyramid && !tomb ? Math.max(2, Math.min(6, cfg.serviceH | 0 || 2)) + 1 : 0;
  const rise = lowH + 1 + G;                                           // floor to floor
  // each floor's floor layer; the top floor keeps the per-space heights, so the roofline still steps
  const storeys = [];
  // (a tomb's building on the surface stands TC layers higher: earth over its first level below ground)
  const TC = tomb ? 2 : 0;
  for (let k = 0, y = F; k < N; k++, y += rise) storeys.push({ k, y: y + (k === N - 1 ? TC : 0), top: k === N - 1, h: k === N - 1 ? maxTop : lowH, lay: lays[k] });
  // domes over round rooms rise above the roof: room for the tallest
  // how high a pyramid's faces stand c blocks in from the ground floor's walls: a floor to floor for each inset (one
  // for one on a true pyramid, two for one on a Nubian), so they pass just outside the top of every floor's walls
  const faceUp = c => !pyrBody ? 0 : Math.floor(c / pyrBody.inset) * rise + Math.ceil((c % pyrBody.inset) * rise / pyrBody.inset);
  // (none on a tomb: a buried room's would come up through the grass, and its building on the surface is flat-topped)
  const domes = cfg.roundRoof === 'dome' && !shell && !capped && !tomb, spires = cfg.roundRoof === 'spire' && !shell && !capped && !tomb;
  const domeRise = sp => Math.min(20, Math.round(sp.round.r + 0.5));
  // Castle tower roofs (castle phase 3): 'spire' gives every tower a pointed roof, square and eight-sided
  // ones too; 'battlements' gives every tower a flat battlemented top; 'auto' leaves round towers to the
  // roof of circular rooms. A pointed roof on a tower that is not round follows its own outline: rDist is
  // the distance from the middle that is the same all round its square or octagon, rad its half-width.
  const castleStyle = !!STYLES[cfg.style]?.castle;
  const roofSlopes = [];                        // the 45° cuts on the outside walls' tops (fixRoofEdges)
  const NO_SERDAB = 'No room had a plain stretch of wall for a serdab: make the rooms larger.';
  const coffin = new Set();                     // the cells of sarcophagi and those round them, by floor
  const faceCells = new Set();                  // the blocks of a pyramid's faces, for decay()
  const pyrLaid = [];                           // the slopes of pyramid roofs, with their full block (fixPyramids)
  const panesOut = [];                             // the blocks of the windows in outside walls (closeWindows)
  const crest = new Uint8Array(W * L);          // columns topped by a parapet, merlon or bartizan: not roof to walk on
  const pointed = sp => castleStyle && cfg.towerRoof === 'spire' && !!sp.tower && sp.area > 0;
  // (a pyramid's temple room with a roof comb keeps a flat roof for it to stand on, round or not)
  const flatTop = sp => castleStyle && cfg.towerRoof === 'battlements' && !!sp.tower || !!sp.temple && PT === 'comb';
  // Pyramid roofs (pyramid phase 0): a square pyramid, smooth (ArchitectureCraft slopes) or stepped, over every
  // tower that is not round (a castle's square and eight-sided towers, stair towers) and over a core room that
  // is not round, wherever nothing is built above it. It takes the place of a pointed roof or battlements.
  const tombPyr = !!tomb && tomb.entrance === 'pyramid';
  const pyrOn = cfg.pyramidRoof === 'smooth' || cfg.pyramidRoof === 'stepped' || tombPyr;
  // (a tomb's only roof is its building's on the surface; its pyramid entrance is that building under a pyramid)
  // (a necropolis's satellite pyramids, pyramid phase 5, always)
  const pyr = sp => (!!sp.satellite && sp.area > 0) || pyrOn && !shell && sp.area > 0 && !sp.round && (!!sp.tower || !!sp.stairTower || sp.kind === 'hub') && (!tomb || !!sp.tombStairTop)
    && !(sp.temple && PT === 'comb') && !(capped && (!PB || inPB(sp.box.x0, sp.box.z0)));   // (a temple room with a roof comb keeps a flat roof for it)
  // its rise: one block up for each block in from the walls, and a finial over an odd-sized top
  const pyrRise = sp => Math.ceil((Math.min(sp.box.x1 - sp.box.x0, sp.box.z1 - sp.box.z0) + 3) / 2) + 4;
  const rad = sp => sp.round ? sp.round.r : Math.min(sp.box.x1 - sp.box.x0 + 1, sp.box.z1 - sp.box.z0 + 1) / 2;
  const rDist = (sp, x, z) => {
    if (sp.round) return segDist(x, z, sp.round);
    const b = sp.box, dx = Math.abs(x - (b.x0 + b.x1 + 1) / 2), dz = Math.abs(z - (b.z0 + b.z1 + 1) / 2);
    return sp.shape === 'octagon' ? Math.max(dx, dz, 0.705 * (dx + dz)) : Math.max(dx, dz);
  };
  // a wizard tower's spire: a steep cone about one and a half times as tall as the tower is wide
  const spireRise = sp => Math.min(56, Math.round(rad(sp) * 3.2 + 3));
  const maxRise = Math.max(0, ...lays.flatMap(l => l.spaces.filter(s => s.area > 0 && ((s.round && (domes || spires)) || pointed(s) || pyr(s)))
    .map(sp => pyr(sp) ? pyrRise(sp) : spires || pointed(sp) ? spireRise(sp) + 5 : domeRise(sp))), cfg.bartizans ? 4 : 0,
    PT === 'comb' || cfg.roofCombs ? 3 * combTier(Math.max(0, ...lays.flatMap(l => l.spaces.filter(s => s.box && s.area > 0 && s.kind !== 'corridor').map(s => Math.max(s.box.x1 - s.box.x0, s.box.z1 - s.box.z0) + 1)))) : 0,   // a temple's roof comb, or any roof's
    capped ? Math.ceil((Math.min(PB.x1 - PB.x0, PB.z1 - PB.z0) + 1) / 2 - (N - 1) * pyrBody.inset) + 2 : 0);   // a capstone over the top floor
  // (a factory's hall under a raised roof, and its chimneys)
  const HL = lay.factory ? hallLook(cfg, lay.factory.plan) : null, FO = HL && framesOf(lay.factory, N), HR = HL && (FO.atop ? { kind: 'flat', rise: 0, units: [] } : hallRoofOf(HL.roof, FO.roofs[0]));
  // (KH: the hall's top floor, the ground floor of a low hall; HO: how much higher the building stands than that)
  const KH = HL && lay.factory.low ? 0 : N - 1, HO = HL && !FO.atop ? (N - 1 - KH) * rise : 0;
  const HCS = !HL || !HL.chimneys ? [] : lay.factory.halls ? lay.factory.halls.map((f, i) => ({ f, c: chimneysOf(HL, f, HR.rise, boilerOf(lays, i), lay.factory.mirrored || !i ? Math.ceil(HL.chimneys / 2) : HL.chimneys >> 1, [i]) }))
    : [{ f: FO.top, c: chimneysOf(FO.atop && !HL.asked ? { ...HL, chimneys: 0 } : HL, FO.top, Math.max(HR.rise, HO), FO.atop ? null : boilerOf(lays)) }];
  const HC2 = HCS.some(q => q.c) ? { ...HCS.find(q => q.c).c, at: HCS.flatMap(q => q.c ? q.c.at : []) } : null;
  // (and its giga structure)
  const FEAT = HL && !lays.noRings ? featureOf(cfg) : 'off', starM = FEAT === 'star' ? starOf(FO.top, Math.max(HR.rise, HO), HC2, storeys[N - 1].y + maxTop, { pitched: !['flat', 'monitor'].includes(HR.kind), beside: HO }) : null, ringM = FEAT === 'rings' ? ringsOf({ ...cfg, floors: N }, lay.factory.whole || lay.factory, rise) : null;
  // (a factory's roofs and chimneys on another layout, what stands in its yard, and a sign on the roof)
  const RS = raisedSites(cfg, lays), CS = stackSites(cfg, lays, RS), roofSigned = cfg.fineDetail === 'tiles' && ['white', 'lit'].includes(cfg.roofSign) && !STYLES[cfg.style]?.tomb, stackTop = Math.max(14, ...RS.map(q => q.roof.rise + 8));
  const H = Math.max(F + (yardOn(cfg) ? YARD_TOP + 1 : 0), lays.siding ? F + 14 : 0, lays.surround ? F + SURROUND_TOP[lays.surround.kind] + 1 : 0, storeys[N - 1].y + maxTop + 4 + (roofSigned ? 6 : 0) + Math.max(maxRise, ...RS.map(q => q.roof.rise), CS.length ? stackTop + 4 : 0, HR ? HR.rise : 0, HC2 ? HC2.high : 0, starM ? starM.top : 0, starOn(cfg) ? starRoom(W, L) : 0, ringM ? ringM.top + F - storeys[N - 1].y - maxTop : 0),   // walls, roof, parapet and a merlon above it
    shell ? storeys[0].y + lowH + 3 + faceUp(Math.ceil((Math.min(PB.x1 - PB.x0, PB.z1 - PB.z0) + 1) / 2)) + (pyrBody.plan === 'tombworld' ? 6 : 0) : 0);   // a true pyramid's faces
  const vox = new Uint16Array(W * L * H);
  const pal = [null], palKey = new Map();
  const idx = (x, y, z) => x + W * (z + L * y);
  // Gradients (cfg.gradients: part -> { steps, dir, blend }, see GRADIENT_PARTS): the plain blocks of each
  // part are marked as they are set, with the room, tower, dome or spire they belong to, and repainted in
  // the gradient's steps last of all (gradients()). A marked block that something later replaced (a slope,
  // a light, a stair) keeps its new block.
  const grads = Object.entries(cfg.gradients || {}).filter(([k, g]) => GRADIENT_PARTS.some(p => p.key === k) && g && g.steps && g.steps.length);
  const partOf = grads.length ? new Uint8Array(W * L * H) : null;
  const objOf = grads.length ? new Int16Array(W * L * H) : null, tagV = grads.length ? new Uint16Array(W * L * H) : null;
  // (what stood in a cell before a gradient repainted it, and what it was painted: fine detail still has to know a pillar from a wall)
  const beforeV = grads.length ? new Uint16Array(W * L * H) : null, paintedV = grads.length ? new Uint16Array(W * L * H) : null;
  const PART = Object.fromEntries(GRADIENT_PARTS.map((p, i) => [p.key, i + 1]));
  // a wall gradient over the whole outside: the outside's base, skirting, corner pillars, roof edge and
  // parapet join the walls (outMark), and so do the outside walls of towers unless they have their own
  const wallOut = grads.some(([k, g]) => k === 'wall' && g.dir === 'outside');
  const towersOwn = grads.some(([k]) => k === 'towerWall');
  const wallPart = (round, exterior) => round && !(wallOut && exterior && !towersOwn) ? 'towerWall' : 'wall';
  const mark = partOf ? (x, y, z, part, obj) => {
    if (y < 0 || y >= H) return;
    const i = idx(x, y, z);
    partOf[i] = PART[part]; objOf[i] = obj ?? -1; tagV[i] = vox[i];
  } : () => {};
  // an outside block joins the wall gradient if it is a plain block (a cut shape keeps its block)
  const outMark = (x, y, z, obj) => {
    if (!wallOut || y < 0 || y >= H) return;
    const v = vox[idx(x, y, z)];
    if (v && pal[v] && pal[v].shape == null && !pal[v].light && !pal[v].glow && !(pal[v].flags & 1)) mark(x, y, z, 'wall', obj);
  };
  const at = (x, z) => x + z * W;
  // how far along: what repeats every few blocks is counted from both sides of a mirror line, so it mirrors too
  const folds = symAxes(cfg, W, L) || [], alongX = x => folds.includes('x') ? Math.min(x, W - 1 - x) : x, alongZ = z => folds.includes('z') ? Math.min(z, L - 1 - z) : z, stepAt = (x, z) => alongX(x) + alongZ(z);
  const matKey = p => `${p.id}|${p.meta | 0}`;          // a block, whatever its shape
  const inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  // r: a palette block; sh (optional): an ArchitectureCraft shape {shape, side, turn} cut from it
  const plainRef = new Map();                      // palette block -> its index, for uncut blocks (asked for once per block placed)
  const ref = (r, sh) => {
    if (!r) return 0;
    if (!sh) { const c = plainRef.get(r); if (c !== undefined) return c; }
    const shape = sh ? sh.shape : null;
    const glow = !noLights && !!r.glow && (shape == null || GLOW_OF[shape] != null);   // corners and pillars have no glowing version
    const k = `${r.id}|${r.meta | 0}|${glow ? 1 : 0}|${shape ?? ''}|${sh ? sh.side : ''}|${sh ? sh.turn : ''}|${sh && sh.cut || ''}`;
    if (!palKey.has(k)) {
      palKey.set(k, pal.length);
      const p = { id: r.id, meta: r.meta | 0, glow, label: !glow && r.glow && r.label ? r.label.replace(/^Glowing /, '') : r.label, color: r.color, light: r.light | 0, flags: r.flags | 0, tile: r.tile ?? -1, top: r.top ?? -1, tier: r.tier ?? 0 };
      if (shape != null) {
        // shapes are not full blocks: light passes them (transparent) and they are partial
        Object.assign(p, { shape, side: sh.side, turn: sh.turn, cut: sh.cut || null, flags: (p.flags | 1 | 4) & ~2, fixed: true,
          label: `${p.label || r.id} (${SHAPE_NAME[shape]})` });
      }
      if (r.dense) p.dense = true;
      pal.push(p);
    }
    if (!sh) plainRef.set(r, palKey.get(k));
    return palKey.get(k);
  };
  // a block of another mod with its metadata (modblocks.js), or 0 where the list has none such
  const modRef = (id, meta = 0) => {
    const k = `mod|${id}|${meta}`, r = palette.mods?.[id]; if (!r) return 0;
    if (!palKey.has(k)) { palKey.set(k, pal.length); pal.push(modBlock(r, meta)); }
    return palKey.get(k);
  };
  const AC = cfg.shapes !== false;                 // ArchitectureCraft shapes on
  // Fine detail (detail.js): the neon trim and the wall light bars as thin lines, in place of the full glowing blocks
  // ('thin') or beside them ('both'). The walls are built as if there were none; `thin` keeps the cells that take a
  // line, which goes in last of all.
  const fine = cfg.fineDetail === 'tiles';
  const lineStyle = k => fine && ['thin', 'both'].includes(cfg[k]) ? cfg[k] : cfg[k] === 'double' && fine ? 'thin' : 'full';
  // the carved ArchitectureCraft pieces (carved.js); the band takes the top course of the outside walls, which then keeps
  // its edge and corners square, and the line round the roof edge goes right under it
  const band = AC && BANDS.includes(cfg.carvedBand) ? cfg.carvedBand : null, bandAt = [];
  const steps = [];                                // the stair blocks of the flights, for their lit edges
  // (the other details, in detail.js too: framed ceiling lights, a line over each outside window, one round the roof edge)
  const ceilStyle = fine && ['framed', 'slats', 'slots', 'wide'].includes(cfg.ceilStyle) ? cfg.ceilStyle : 'full', headLines = fine && cfg.windowLines !== false, fascia = fine && cfg.fasciaLines !== false;
  const trimStyle = lineStyle('trimStyle'), barStyle = lineStyle('barStyle'), thin = new Map();
  // where the plain features stand that Fine detail can redo (features.js), and the block each begins with
  const notes = Object.assign([], { ground: lay.ground });
  const note = (kind, x, y, z, more) => { if (fine) notes.push({ kind, x, y, z, id: pal[vox[idx(x, y, z)]]?.id, ...more }); };
  const setPaver = m => { const r = paver(); m.paver = !r ? null : fine && cfg.outsideTiles && palette.detail ? gardenLight(r, palette) : { ...r, glow: true, label: `Glowing ${r.label || r.id}` }; return m; };
  const glazed = (x, y, z) => { if (fine && vox[idx(x, y, z)] === ref(palette.glass)) note('glass', x, y, z); };
  // was: the plain block laid in place of the full glowing one, or 0 for a line beside the full blocks. A cell that
  // something else is built in later loses its line (dropLines).
  // more: { up, sides, what } as addLines has them; with it no full block takes the line's place where it can't go.
  const thinAt = (x, y, z, kind, name, s, was, more) => {
    if (inb(x, z) && y >= 0 && y < H && (was || !thin.has(idx(x, y, z)))) thin.set(idx(x, y, z), { kind, line: name === 'trim' && trimTint || roleBlock(name, s), full: was && !more ? role(name, s) : 0, was, ...more });
  };
  const trimTint = fine ? lineBlock(cfg.lineTint) : null;
  const dropLines = () => { for (const [i, q] of thin) if (q.was && vox[i] !== q.was) thin.delete(i); };
  // crenellated parapets (battlements): [merlon, crenel] lengths; a castle has them unless set to plain
  const cren = ({ '1-1': [1, 1], '2-1': [2, 1], '3-2': [3, 2] })[cfg.crenels] || (cfg.crenels !== 'plain' && STYLES[cfg.style]?.castle ? [1, 1] : null);
  // sh.cut: the part a shape was cut for (slope, base, support ...), so a gradient knows which shapes follow it
  const shaped = (name, sh, s) => ref(palette[name] || palette[FALLBACK[name]], sh && { ...sh, cut: name });
  let curAcc = accs[0];                            // accents of the floor being built
  const roleBlock = (name, s) => {
    if (s != null && curAcc && curAcc[s]) {
      if (name === 'accent' && curAcc[s].accent) return curAcc[s].accent;
      if (name === 'bar' && curAcc[s].bar) return curAcc[s].bar;
    }
    return palette[name] || palette[FALLBACK[name]];
  };
  const role = (name, s) => ref(roleBlock(name, s));
  // the block a part of the wall is made of, cut to an ArchitectureCraft shape
  const shapedRole = (name, s, sh) => ref(roleBlock(name, s), sh && { ...sh, cut: name });
  // (a wall block laid again after its slim bar was planned takes the bar away, even where it is the same block:
  // something is built in front of the wall or in its place there)
  const setAbs = (x, y, z, v) => {
    if (y < 0 || y >= H) return;
    const i = idx(x, y, z), q = thin.size ? thin.get(i) : null;
    if (q && q.was && q.kind === 'bar') { if (q.laid) thin.delete(i); else q.laid = true; }
    vox[i] = v;
  };
  const cx = gridOffset(W, S), cz = gridOffset(L, S);
  const onGrid = (x, z) => ((x - cx) % S + S) % S === 0 && ((z - cz) % S + S) % S === 0;
  // lights of a room: an even grid from the middle of the room (see floors.js), not the building's grid
  const roomGrid = sp => sp && sp.kind === 'room' && !sp.round;
  const lightAt = (sp, x, z) => roomGrid(sp) ? isSlot(axes(sp.box, x, z, S)) : onGrid(x, z);
  const emits = v => !!v && pal[v].shape == null && (pal[v].glow || pal[v].light > 0);
  const prio = { hub: 3, room: 2, corridor: 1 };
  const isB = t => t === FLOOR || t === WALL || t === DOOR;
  const bridge = sp => !!(sp && sp.bridge) && (cfg.skybridge !== false || !!sp.spoke);   // pavilion hallways as glass skybridges
  const D4 = [['E', 1, 0], ['W', -1, 0], ['S', 0, 1], ['N', 0, -1]];
  const OPP = { E: 'W', W: 'E', N: 'S', S: 'N' };
  // the four upright diagonal cuts (outside corners of the building)
  const VERTICAL = [['N', 'W'], ['N', 'E'], ['S', 'W'], ['S', 'E']].map(([a, b]) => ({ a, b, ...wedgeVertical(a, b) }));
  // lookups for one floor's plan
  const plans = lays.map(l => {
    const P = { lay: l, spaces: l.spaces, type: l.type, sid: l.sid };
    P.T = (x, z) => inb(x, z) ? l.type[at(x, z)] : OUT;
    P.SID = (x, z) => inb(x, z) ? l.sid[at(x, z)] : -1;
    // the space a wall belongs to: the highest kind, then the first. On a mirrored plan the larger room
    // first, so a wall and its mirror image belong to mirror images (their ids need not be in the same order)
    const mir = !!(cfg.symmetric || cfg.mirror);
    P.owner = list => list.slice().sort((a, b) => (prio[l.spaces[b].kind] - prio[l.spaces[a].kind]) || (mir && (l.spaces[b].area | 0) - (l.spaces[a].area | 0)) || a - b)[0];
    P.entrance = new Uint8Array(W * L);
    for (const e of l.entrances) for (const [x, z] of e.cells) P.entrance[at(x, z)] = 1;
    for (const e of l.entrances) if (e.dock) for (const [x, z] of e.cells) P.entrance[at(x, z)] = 3;       // (a factory's loading dock: a large doorway)
    for (const y of l.yards || []) for (const e of y.doors) for (const [x, z] of e.cells) P.entrance[at(x, z)] = 2;   // (a small doorway into a courtyard)
    return P;
  });
  // A castle's gate (castle phase 2, each part off unless set): gateDoor marks the doorways in the north
  // and south walls of the gate passage and the barbican, with the run's width and the cell's place in it,
  // for the stepped arch over them; port: the outer ones, which carry the portcullis.
  const castle = !!STYLES[cfg.style]?.castle;
  const gateDoor = new Map();
  if (castle && cfg.portcullis) {
    const P0 = plans[0], isGate = (x, z) => { const s = P0.SID(x, z); return s >= 0 && P0.spaces[s].gate; };
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (P0.T(x, z) !== DOOR || !(isGate(x, z - 1) || isGate(x, z + 1)) || gateDoor.has(at(x, z))) continue;
      let e = x; while (P0.T(e + 1, z) === DOOR) e++;
      const w = e - x + 1, port = P0.T(x, z + 1) === OUT;
      for (let u = x; u <= e; u++) gateDoor.set(at(u, z), { w, p: Math.min(u - x, e - u), port });
    }
  }
  // the ground floor's plan, used by the basement
  const { T, SID } = plans[0];
  const spaces = lay.spaces;

  // A factory's hall (factory.js), set out from its corner: cell(u, v) is u along it from the back and v across it
  // (of the hall in hand: Twin halls have two, and
  // what stands over a factory a frame of its own: within, factory.js framesOf)
  let FC = lay.factory || null, FO0 = [0, 0];
  const paint = FC && ['yellow', 'white'].includes(cfg.floorMarks) && palette.mods?.[markId('yellow_stripes')] ? cfg.floorMarks : null;      // (the colour of the lines on its floor)
  const bayBox = FC && hallBox(lay), cell = (u, v) => { u += FO0[0]; v += FO0[1]; return FC.across ? [bayBox.x0 + u, bayBox.z0 + v] : [bayBox.x0 + v, bayBox.z0 + u]; }, uvOf = (x, z) => { const [u, v] = FC.across ? [x - bayBox.x0, z - bayBox.z0] : [z - bayBox.z0, x - bayBox.x0]; return [u - FO0[0], v - FO0[1]]; };
  const within = (f, fn) => { const was = [FC, FO0]; FC = f; FO0 = f.off || [0, 0]; fn(f); [FC, FO0] = was; }, eachHall = fn => { for (const f of FO.halls) within(f, fn); };
  const hubId = () => { const [x, z] = cell(0, 0); return lay.sid[x + W * z]; }, builtOver = (x, z) => KH < N - 1 && isB(plans[KH + 1].type[at(x, z)]);
  let bridged = null, craned = 0;                                  // how many cranes hang in it
  const wallTops = [], barSets = [];
  for (const st of storeys) { curAcc = accs[st.k]; wallTops[st.k] = storey(st); }
  curAcc = accs[0];
  if (shell || (capped && PT === 'capstone')) pyramidFaces();

  // courtyards: glass roof level with the surrounding wall tops, unless the floor above covers the
  // courtyard (its floor is the roof) or carries it on up (its own courtyard roof is higher)
  if (cfg.courtyard === 'glass') {
    // (one with a monument in it is open to the sky, on every floor)
    const tallIn = fine ? (lays.monuments || []).filter(m => m.kind !== 'hall').map(m => m.x + (m.n >> 1) + W * (m.z + (m.n >> 1))) : [];
    for (const st of storeys) {
      const up = plans[st.k + 1], wallTop = wallTops[st.k];
      for (const cells of st.lay.courts) {
        if (tallIn.some(c => cells.includes(c))) continue;
        const open = cells.filter(c => !up || up.type[c] === OUT);
        if (!open.length) continue;
        let top = 0;
        for (const c of cells) {
          const x = c % W, z = (c / W) | 0;
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inb(x + dx, z + dz)) top = Math.max(top, wallTop[at(x + dx, z + dz)]);
        }
        if (top <= 0) continue;
        for (const c of open) {
          const x = c % W, z = (c / W) | 0;
          setAbs(x, top, z, cfg.courtLights && onGrid(x, z) ? ref(palette.light) : ref(palette.glass)); glazed(x, top, z);
        }
        // (on over a glazed tunnel that passes well below it)
        const { type: ty, sid: si, spaces: all } = st.lay, spoke = i => ty[i] === FLOOR && all[si[i]]?.spoke;
        for (const r of new Set(cells.flatMap(c => [1, -1, W, -W].map(d => c + 2 * d)).filter(spoke).map(i => si[i]))) {
          const { x0, z0, x1, z1 } = all[r].box;
          if (top < Math.min(...[at(x0 - 1, (z0 + z1) >> 1), at((x0 + x1) >> 1, z0 - 1)].map(i => wallTop[i] || Infinity)) + 2) continue;
          for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) {
            const i = at(x, z), near = [-W - 1, -W, -W + 1, -1, 0, 1, W - 1, W, W + 1].map(d => i + d).filter(j => ty[j] === FLOOR);
            if (!near.length || near.some(j => si[j] !== r) || vox[idx(x, top, z)] || up && up.type[i] !== OUT) continue;
            setAbs(x, top, z, ref(palette.glass)); glazed(x, top, z);
          }
        }
      }
    }
  }

  const warnings = [];
  const pads = [];                                 // machine pads laid: {x, z, w, l, y, k, space}
  const used = new Map();                          // floor layer -> cells taken by a stairwell
  const RING = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];   // a spiral's steps, clockwise
  const stairWays = new Map();                     // floor layer -> the cells each stair leads on to or from there
  const spirals = new Map();                       // building -> the spiral shaft that its next floor carries on up
  const stairKinds = { flight: 0, spiral: 0 };       // how the floors were joined (flights include the basement's)
  const services = G ? storeys.slice(0, -1).map(st => { curAcc = accs[st.k]; return serviceFloor(st); }) : [];   // bars in the colours of the floor below
  curAcc = accs[0];
  const sub = BF ? basement() : null;
  // the lowest open layer under each cell of a building: the ground floor's, the basement's or its deepest crypt level's
  const under = new Int16Array(W * L).fill(BF ? CY : F);
  const crypt = HC ? hiddenChamber() : null;
  if (crypt && !flight(0, F, plans[0], plans[0], () => role('wall'), crypt, crypt.core) && !ladder(0, F, plans[0], plans[0], crypt, crypt.core))
    warnings.push('The hidden chamber has no way down: the core had no room for stairs or a ladder. Make the core larger.');
  const ladders = [];                              // floor pairs joined by a ladder instead of stairs (k, or -1 for the basement)
  const unjoined = [];                             // floor pairs (k) not joined at all
  let climbs = 0;                                  // a factory's flights so far: they take turns at the two ends of its front
  if (BF && !(FC ? climb(CY, F - CY, plans[0], plans[0], () => role('subWall'), sub) : flight(CY, F - CY, plans[0], plans[0], () => role('subWall'), sub))) {
    if (ladder(CY, F - CY, plans[0], plans[0], sub)) { ladders.push(-1); warnings.push('No room had space for the basement stairs, so a ladder leads down instead. Make rooms larger or lower the basement for stairs.'); }
    else warnings.push('There is no way into the basement. Make rooms larger or lower the basement.');
  }
  if (tomb) tombStairs();
  for (let k = 0; k < N - 1 && !tomb; k++) {
    curAcc = accs[k];
    if (storeys[k].lay.noHalls) {
      // separate buildings (floating bridges, districts) only meet upstairs or not at all, so every
      // building that carries on up gets its own stairs, in whichever of its rooms they fit
      for (const grp of buildingsOf(storeys[k].lay)) {
        if (grp.every(sp => plans[k + 1].T((sp.box.x0 + sp.box.x1) >> 1, (sp.box.z0 + sp.box.z1) >> 1) === OUT)) continue;
        const bk = grp[0].bld != null ? `b${grp[0].bld}` : `s${grp[0].id}`;
        // a narrow building that rises two floors or more has no room for a second straight flight beside
        // the first, so it starts with a spiral, which the floors above carry straight on up
        const above = (n, sp) => n < N && plans[n].T((sp.box.x0 + sp.box.x1) >> 1, (sp.box.z0 + sp.box.z1) >> 1) !== OUT;
        const narrow = Math.max(...grp.map(sp => Math.min(sp.box.x1 - sp.box.x0, sp.box.z1 - sp.box.z0) + 1)) < 9;
        if (!spirals.has(bk) && narrow && grp.some(sp => above(k + 2, sp)) && grp.some(sp => spiral(storeys[k].y, rise, plans[k], plans[k + 1], sp.id, bk))) continue;
        if (!spirals.has(bk) && grp.some(sp => flight(storeys[k].y, rise, plans[k], plans[k + 1], s2 => role('wall', s2.id), null, sp.id))) continue;
        if (grp.some(sp => spiral(storeys[k].y, rise, plans[k], plans[k + 1], sp.id, bk))) continue;
        if (grp.some(sp => flight(storeys[k].y, rise, plans[k], plans[k + 1], s2 => role('wall', s2.id), null, sp.id))) continue;
        if (grp.some(sp => ladder(storeys[k].y, rise, plans[k], plans[k + 1], null, sp.id))) { ladders.push(k); warnings.push(`${grp[0].name} had no space for stairs, so a ladder leads up from it.`); }
        else { unjoined.push(k); warnings.push(`${grp[0].name} has no way up to floor ${k + 2}.`); }
      }
      continue;
    }
    // projecting stair towers (stairtowers.js): a spiral in each tower that stands on both floors, carried
    // straight on up, instead of stairs in the rooms
    const towers = plans[k].spaces.filter(sp => sp.stairTower && sp.area && plans[k + 1].spaces.some(u => u.stairTower === sp.stairTower));
    if (towers.length) {
      let any = false;
      for (const sp of towers) if (spiral(storeys[k].y, rise, plans[k], plans[k + 1], sp.id, `tower${sp.stairTower}`)) any = true;
      if (any) continue;
    }
    if (FC && climb(storeys[k].y, rise, plans[k], plans[k + 1], sp => role('wall', sp.id), null)) continue;
    // wizard towers take the 3 × 3 spiral first, to save room in the round towers
    if (STYLES_SPIRAL.has(cfg.style) && spiral(storeys[k].y, rise, plans[k], plans[k + 1])) continue;
    if (flight(storeys[k].y, rise, plans[k], plans[k + 1], sp => role('wall', sp.id), null)) continue;
    if (spiral(storeys[k].y, rise, plans[k], plans[k + 1])) continue;
    if (ladder(storeys[k].y, rise, plans[k], plans[k + 1], null)) { ladders.push(k); warnings.push(`No spot on both floor ${k + 1} and floor ${k + 2} had space for stairs, so a ladder joins them.`); }
    else { unjoined.push(k); warnings.push(`Floor ${k + 1} and floor ${k + 2} could not be joined: they share no open floor. Try another variation for floor ${k + 2}.`); }
  }
  curAcc = accs[0];
  // (after the stairs between floors, which come first in small rooms)
  const crypts = CN ? digCrypts() : [];
  for (const sv of services) {
    // where a stairwell cuts through the service floor, rail its edge
    const rail = ref(palette.rail || palette.glass);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!sv.walk[at(x, z)]) continue;
      const well = (x2, z2) => { const b = vox[idx(x2, sv.y, z2)]; return !b || pal[b].fixed; };   // open, or a step
      if (well(x, z)) { sv.walk[at(x, z)] = 0; continue; }   // the stairwell
      let full = false;                            // stair railings stand here
      for (let y = sv.y + 1; y <= sv.y + sv.h; y++) if (vox[idx(x, y, z)]) full = true;
      if (full) { sv.walk[at(x, z)] = 0; continue; }
      if (D4.some(([, dx, dz]) => inb(x + dx, z + dz) && well(x + dx, z + dz) && !vox[idx(x + dx, sv.y + 1, z + dz)] && isB(plans[sv.k].type[at(x + dx, z + dz)]))) {
        setAbs(x, sv.y + 1, z, rail); sv.walk[at(x, z)] = 0;
      }
    }
  }
  // a ladder up to each service floor; separate buildings each get their own
  for (const sv of services) {
    const groups = storeys[sv.k].lay.noHalls ? buildingsOf(storeys[sv.k].lay).filter(g => g.some(sp => anyWalk(sv, sp.id))) : [null];
    if (!groups.length || groups.some(g => !hatch(sv, g && g.map(sp => sp.id)))) warnings.push(`No spot by a wall on floor ${sv.k + 1} had room for a ladder up to the service floor above it.`);
  }

  const pillarSpots = [];
  const supports = cfg.overhang > 0 ? pillars() : 0;
  if (FC) { eachHall(hallFrames); raiseRoof(); conveyor(); }
  const catwalkAt = { cells: [], opens: [], legs: [], runs: [] }, catwalked = catwalks();
  if (walkwaysOn(cfg) && !lays.walkways && !catwalked) warnings.push('The catwalks were left out: no atrium is wide enough, and no two walls face each other over open ground on the floors above.');
  const gigaAt = starOn(cfg) ? roofStar() : null;
  if (starFits(cfg) && cfg.grandFeature === 'rings') warnings.push('The accelerator rings were left out: they go round the hall of the Factory layout only.');
  if (roofsOn(cfg) || stacksOn(cfg)) partsRoof();
  if (yardOn(cfg)) yardWorks();
  const outdoor = lay.ground ? outdoors() : yardIs ? { paved: new Uint8Array(W * L), poles: 0, poleSpots: [], groundLights: 0 } : null;
  const moat = MD ? digMoat() : null;
  if (cfg.taludTablero) taludPlinth(); else if (cfg.talus) talus();
  if (cfg.grandEntrance && (!STYLES[cfg.style]?.district || castleStyle)) grandEntrance();
  if (lay.wall) perimeterWall();
  if (lay.necro) necropolisGrounds();
  if (FC) eachHall(hallPiers);
  if (piersOn(cfg)) wallPiers();
  if (surroundOn(cfg)) surroundings();
  if (sidingOn(cfg)) siding();
  if (ringM) within(lay.factory.whole || lay.factory, f => layRings(hallKit(0), f, ringM, ringsAt(f, ringM), F));
  if (cfg.stairTowerLook === 'glass') glassTowers();
  // (in a city, a suburb and a warehouse district streets lie between the buildings)
  const joined = cfg.districtCauseway && !['city', 'suburb', 'warehouse'].includes(cfg.style) && !spaces.some(s => s.street) && STYLES[cfg.style]?.district && !castleStyle && !lay.necro ? districtCauseway() : null;
  if (AC) for (const st of storeys) { curAcc = accs[st.k]; shapes(st); }
  // last of all, with stairs, railings and shapes in place: the floor design of every room
  for (const st of storeys) { curAcc = accs[st.k]; floorDesign(st); }
  curAcc = accs[0];
  if (FC && cfg.controlRoom === 'deco') decoRooms();
  if (FC) eachHall(hallFloor);
  if (pyrBody) pyramidInside();
  if (tomb) {
    for (const st of storeys) if (!st.top) {
      curAcc = accs[st.k];
      const burial = cfg.sarcophagus && st.k === 0 ? plans[0].spaces.find(s => s.area > 0 && s.name === 'Burial Chamber') : null;
      if (burial && !sarcophagus(st, burial)) warnings.push('The burial chamber has no room for a sarcophagus: make the plot larger, or its floor plain.');
      tombPillars(st); tombWells(st); niches(st);
      if (cfg.tombDetails) { corbels(st); falseDoors(st); }
    }
    if (cfg.serdab && !storeys.some(st => !st.top && (curAcc = accs[st.k], serdab(st)))) warnings.push(NO_SERDAB);
    curAcc = accs[0];
    tombWayBack();
  }
  // (before the corbels and slopes that only reach the top of a window)
  closeWindows();
  // corbelled corridor ceilings on any style (after the pyramid's and tomb's own stairs, so their headroom is kept)
  if (cfg.corbelCeilings) { for (const st of storeys) { curAcc = accs[st.k]; corbels(st); } curAcc = accs[0]; }
  // lit niches in corridor walls on any style (a tomb's passages and a pyramid's with Tomb details have their own)
  if (cfg.wallNiches && !tomb && !(pyrBody && cfg.tombDetails)) { for (const st of storeys) { curAcc = accs[st.k]; niches(st, true); } curAcc = accs[0]; }
  // (after the corbels, which it is cut through)
  if (cfg.lightSlot && pyrBody && !pyramidFront(cfg, pyrBody.plan) && pyrBody.plan !== 'nubian') lightSlots();
  if (cfg.roofCombs) roofCombs();
  if (castle) gatehouse();
  if (roofSlopes.length) fixRoofEdges();
  if (pyrLaid.length) { fixPyramids(); if (roofSlopes.length) fixRoofEdges(); }
  // (with everything that stands against a wall in place)
  let panes = ['rooms', 'corridors', 'both'].includes(cfg.roomWindows) && !tomb && !pyrBody ? roomWindows(cfg.roomWindows) : null;
  if (FC && N > 1) panes = lookouts(panes || new Set());
  // (before the gradients, which leave the worn blocks as they are)
  const chips = cfg.decay && pyrBody ? decay() : null;
  dropLines();                                       // (before the gradients, which repaint the walls the lines are cut into)
  if (grads.length) gradients();
  const water = { pools: 0, fountains: 0, canals: 0, bridges: 0, courts: 0, moat: 0, cells: 0, yards: 0 };
  if (yardIs || squares.length) courtyards(water);
  if (WD && cfg.water) waterFeatures(water);
  if (moat && cfg.moatWater) floodMoat(water);
  if (lay.necro?.lake) sacredLake(water);
  if (cfg.obelisks && cfg.obelisks !== 'off') obelisks();
  if (cfg.ridgeLines && !noLights) ridgeLines();
  const earth = tomb ? tombEarth() + tombSurface() : cfg.groundFill && BF + CY > 0 && !MD ? fillEarth() : moat ? moat.earth : 0;
  if (noLights) unlight();

  if (roofSigned) roofSign();

  // trim empty top layers
  let topY = H - 1;
  const layerEmpty = y => { for (let i = y * W * L, e = i + W * L; i < e; i++) if (vox[i]) return false; return true; };
  while (topY > 0 && layerEmpty(topY)) topY--;
  // (a monument may stand higher than the building)
  const F0 = tomb ? storeys[N - 1].y : F, open = i => lays.every(l => l.type[i] === OUT || l.type[i] === COURT);
  // (the highest floor over a grand hall: on a terraced building the floors above may stop short of it)
  const hallTop = m => { for (let k = N - 1; k > 0; k--) for (let z = m.z; z < m.z + m.n; z++) for (let x = m.x; x < m.x + m.n; x++) if (lays[k].type[x + W * z] !== OUT) return k; return 0; };
  const hallRoof = (m, k = hallTop(m)) => storeys[k].y + 1 + (k < N - 1 ? lowH : topH(N > 1 ? { kind: 'corridor' } : lays[0].spaces[m.space]));
  const monuments = fine && lays.monuments ? lays.monuments.map(m => m.kind === 'hall' ? { ...m, y: F, high: N > 1 ? lowH : topH(lays[0].spaces[m.space]), roof: hallRoof(m), open: (x, z) => lays[0].type[x + W * z] === FLOOR && lays[0].sid[x + W * z] === m.space } : { ...m, y: F0, open: (x, z) => open(x + W * z) }) : [];
  if (fine && lays.noHall) warnings.push('A grand hall does not fit this base, so the monument stands outside. Castles and wizard towers have none; elsewhere, try a smaller monument, a larger plot, or a separate plan for each upper floor.');
  if (fine && lays.noMonument) warnings.push('There is no room for a monument, in a courtyard or before the main entrance, so it was left out.');
  const tall = Math.min(H, topY + (fine && (hasVents(cfg) || tunnelsOn(cfg)) ? 2 : 1)), H2 = Math.max(tall, ...notes.map(n => n.kind === 'roofsign' ? n.y + n.high + 1 : 0), lays.surround ? F + SURROUND_TOP[lays.surround.kind] + 1 : 0, glassOn(cfg) ? topY + 4 : 0, ...monuments.map(m => monumentTop(m, m.roof)));      // (room for a vent on the highest roof)
  const grown = H2 > H ? new Uint16Array(W * L * H2) : null; if (grown) grown.set(vox);
  const model = { W, L, H: H2, vox: grown || (H2 === H ? vox : vox.slice(0, W * L * H2)), monuments, pal, floorY: tomb ? storeys[N - 1].y : F, tomb: tomb && { levels: N - 1, hall: tomb.hall, entrance: tomb.entrance }, storeys, panes, services, sub, warnings, ladders, unjoined, pads, supports, pillarSpots, earth, moat: moat && { y: moat.y, bed: moat.bed, depth: MD },
    stairs: stairKinds, outdoor: outdoor && outdoor.paved, poles: outdoor ? outdoor.poles : 0, poleSpots: outdoor ? outdoor.poleSpots : [], groundLights: outdoor ? outdoor.groundLights : 0,
    crest, sym: symAxes(cfg, W, L) || [], water, causeway: joined, subY: CY, crypts, wedges: shell ? wedges() : [] };
  const carve = (p, sh) => ref({ ...p, glow: false }, sh);
  // (the bays of glazed tunnels: undefined takes a block away, null cuts the one that is there)
  if (craned) model.crane = craned;
  if (bridged) model.conveyor = bridged;
  if (gigaAt) model.giga = gigaAt;
  if (catwalkAt.cells.length) model.catwalks = catwalkAt;
  model.bays = new Set();
  const putIn = (x, y, z, r, sh) => { if (x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H2) return; const i = x + W * (z + L * y); model.vox[i] = r === undefined ? 0 : ref(r, sh); thin.delete(i); };
  for (const s of monuments) layMonument({ model, s, cfg, palette, lights: !noLights, put: putIn });
  if (fine) layBays({ model, cfg, palette, plans, heightOf: (k, s) => storeys[k].top ? topH(s) : lowH, put: (x, y, z, r, sh) => { const i = x + W * (z + L * y); if (y >= H2) return; const was = pal[model.vox[i]]; if (r === null && !whole(was)) return; model.vox[i] = r === undefined ? 0 : ref(r === null ? { ...was, glow: false } : r, sh); model.bays.add(i); } });
  if (cfg.roundCrossings && crossingsPossible(cfg) && !lay.rounds) warnings.push('No crossing of corridors has space to be round. Try a larger plot, fewer rooms or narrower corridors.');
  if (AC && lay.rounds) layCrossings({ model, lay, cfg, y: storeys[0].y, high: storeys[0].top ? topH({ kind: 'corridor' }) : lowH, tall: storeys[0].top ? Math.max(...lay.spaces.filter(s => s.area > 0).map(topH)) : lowH, tiles: fine, put: putIn });
  if (bandAt.length) carvedBand(model, bandAt, band, carve);
  if (AC && CAPITALS[cfg.columns]) {
    const is = (p, r) => !!r && !!p && p.id === r.id && (p.meta | 0) === (r.meta | 0) && whole(p) && !p.glow, lampOf = accs.flatMap(a => (a || []).map(s => s && s.bar)).concat(palette.bar).filter(Boolean);
    columns(model, CAPITALS[cfg.columns], p => is(p, palette.pillar) || is(p, palette.support), p => p.shape == null && (p.glow || p.light > 0) && lampOf.some(r => r.id === p.id && (r.meta | 0) === (p.meta | 0)), carve);
  }
  // (a slope along a wall's foot that a monument's court cuts short ends in a full block)
  if (AC && monuments.length) for (let n = 0; n < 3; n++) {
    const cut = slopeSeams(model).filter(q => q.kind === 'open' && !q.d[1] && monuments.some(m => q.x >= m.x - m.court - 2 && q.z >= m.z - m.court - 2 && q.x < m.x + m.n + m.court + 2 && q.z < m.z + m.n + m.court + 2 && !(q.x >= m.x - m.court && q.z >= m.z - m.court && q.x < m.x + m.n + m.court && q.z < m.z + m.n + m.court && m.open(q.x, q.z) && q.y > m.y + 1)));
    if (!cut.length) break;
    for (const q of cut) putIn(q.x, q.y, q.z, { ...pal[model.vox[q.x + W * (q.z + L * q.y)]], glow: false }, null);
  }
  setPaver(model);
  model.counts = new Uint32Array(pal.length);
  { const c = model.counts, vv = model.vox; for (let i = 0; i < vv.length; i++) c[vv[i]]++; }
  // sloped edges should run on without a break: count the places they don't (a soft check, shown as a
  // warning and marked in the layer view; the randomizer prefers bases without any)
  // (the slopes beside one that Decay took away are meant to end there)
  const chipped = s => [[0, 0, 0], ...D4.map(([, dx, dz]) => [dx, 0, dz]), [0, 1, 0], [0, -1, 0]].some(([dx, dy, dz]) => chips.has(idx(s.x + dx, s.y + dy, s.z + dz)));
  // (and the slopes of a corridor end where a round crossing begins)
  const atRound = s => (lay.rounds || []).some(q => Math.abs(s.x + 0.5 - q.x) < q.A + 2 && Math.abs(s.z + 0.5 - q.z) < q.B + 2);
  model.seams = AC ? slopeSeams(model).filter(s => (!chips || !chipped(s)) && !atRound(s)) : [];
  if (model.seams.length) warnings.push(`${model.seams.length} place${model.seams.length > 1 ? 's' : ''} where sloped edges don't line up: a slope stops short in the air or meets another at a different angle. Turn on "Slope seams" in the Layers view to find them.`);
  model.details = 0;
  const unpainted = i => pal[beforeV && beforeV[i] && model.vox[i] === paintedV[i] ? beforeV[i] : model.vox[i]];
  if (fine) planLights({ model, thin, unpainted, cfg: AC && CAPITALS[cfg.columns] ? { ...cfg, pillarLines: false } : cfg, palette, plans, roleBlock: trimTint ? (n, s) => n === 'trim' ? trimTint : roleBlock(n, s) : roleBlock, steps, noLights, spacing: S, onFloor: k => { curAcc = accs[k]; }, pieceOf: (k, r) => accs[k]?.[r]?.piece, heightOf: (k, sp) => storeys[k].top ? topH(sp) : lowH, notes });
  // (a giga structure that cannot have its fine detail is built again in whole blocks and slopes: what stands in for its tiles is only rough)
  const inBlocks = () => build(layIn, { ...cfg, plainFeature: true }, palette, roomAccent), isGrand = q => q.grp === 'grand';
  if (fine && !cfg.plainFeature && [...thin.values()].some(q => isGrand(q) && q.skip)) return inBlocks();
  if (thin.size) {
    // (past the limit it is done again without the kinds that go: only then is it known how many tiles each takes)
    const limit = +cfg.detailLimit || 0, was = limit ? model.vox.slice() : null, blocks = pal.length, out = [];
    for (;;) {
      const lines = limit ? new Map(thin) : thin;
      model.details = addLines(model, lines, { noLights, twin: cfg.barStyle === 'double', frame: palette.frame, blocks: palette.detail });
      if (!limit) break;
      const tiles = new Map(); let all = 0;
      for (const [i, q] of thin) { const n = pal[model.vox[i]]?.detail?.length || 0; if (n && !q.skip) { all += n; tiles.set(groupOf(q), (tiles.get(groupOf(q)) || 0) + n); } }
      if (all <= limit) break;
      out.push(...overLimit(thin, tiles, limit));
      if ([...thin.values()].some(q => isGrand(q) && q.skip)) { const m = inBlocks(), name = FEAT === 'star' || gigaAt ? 'captive star is' : 'accelerator rings are'; m.warnings.push(`The ${name} in whole blocks: in fine detail the base would have more than ${String(limit).replace(/\B(?=(\d{3})+$)/g, ',')} tiles. Raise "Most tiles" (Tiles) to have it all.`); return m; }
      model.vox.set(was); pal.length = blocks;
    }
    if (out.length) warnings.push(`Fine detail went past ${String(limit).replace(/\B(?=(\d{3})+$)/g, ',')} tiles, so these were left out: ${out.join(', ')}. Raise "Most tiles" or lower "Amount" (Tiles).`);
  }
  // (after the lines, which go round the doorways as they were)
  model.arches = AC && cfg.arches ? arches(model, plans, palette.frame, carve) : 0;
  if (thin.size || model.arches) {
    model.counts = new Uint32Array(pal.length);
    for (let i = 0; i < model.vox.length; i++) model.counts[model.vox[i]]++;
    let tiles = 0;
    pal.forEach((p, v) => { if (p && p.detail) tiles += p.detail.length * model.counts[v]; });
    if (tiles > TILES_HEAVY) warnings.push(`Fine detail is made of about ${String(Math.round(tiles / 1000)).replace(/\B(?=(\d{3})+$)/g, ',')},000 tiles, which may slow the game down near the base. Lower "Amount", or turn off some of the patterns, panels or signs (Tiles).`);
  }
  if (FC && paint) eachHall(floorPaint);
  return model;

  // ------------------------------------------------ outdoor ground (district layouts)
  // Paves every outdoor cell of the ground floor at floor level, flush with the floors indoors, and puts up
  // light poles: first along the curb of every sidewalk and the edge of every path, then wherever paving
  // is still out of their reach (never in the roadway). Returns the paved cells and the pole count.
  function outdoors() {
    const g = lay.ground, P0 = plans[0];
    const ROLE = [null, 'road', 'roadLine', 'sidewalk', 'yard', 'green', 'path', 'plaza', null, 'yard'];
    const paved = new Uint8Array(W * L);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const i = at(x, z);
      if (!g[i] || g[i] === GROUND.MOAT || P0.T(x, z) !== OUT || vox[idx(x, F, z)] || vox[idx(x, F + 1, z)]) continue;
      setAbs(x, F, z, role(ROLE[g[i]]));
      paved[i] = 1;
    }
    const G = GROUND, post = role('lampPost'), lamp = role('streetLight');
    const isRoad = i => g[i] === G.ROAD || g[i] === G.LINE;
    const poles = [];
    const nearDoor = (x, z) => { for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (P0.T(x + dx, z + dz) === DOOR) return true; return false; };
    const clear = (x, z, gap) => {
      const i = at(x, z);
      if (!inb(x, z) || !paved[i] || isRoad(i) || nearDoor(x, z)) return false;
      for (let y = F + 1; y <= F + 3; y++) if (vox[idx(x, y, z)]) return false;
      return !poles.some(([px, pz]) => Math.max(Math.abs(px - x), Math.abs(pz - z)) < gap);
    };
    // Without light poles (streetLamps off), each pole's spot gets a hidden light instead: the paving
    // itself, glowbrushed, flush with the ground. A block that can't be glowbrushed (grass, a grass path; gravel
    // shows fine) takes the paving beside it.
    const lamps = cfg.streetLamps !== false, hiddenAt = [];
    const canGlow = r => !!r && !r.glow && !r.light && !(r.flags & 1) && !(r.flags & 4) && !TURF.test(r.id);
    const groundGlow = (x, z) => {
      let r = roleBlock(ROLE[g[at(x, z)]]);
      if (!canGlow(r)) {
        for (const [, dx, dz] of D4) { const j = at(x + dx, z + dz); if (inb(x + dx, z + dz) && paved[j] && canGlow(roleBlock(ROLE[g[j]]))) { r = roleBlock(ROLE[g[j]]); break; } }
        if (!canGlow(r)) r = paver();
      }
      return r ? ref({ ...r, glow: true, flags: r.flags & ~4, label: `Glowing ${r.label || r.id}` }) : role('light');
    };
    const put = (x, z) => {
      if (lamps) { setAbs(x, F + 1, z, post); setAbs(x, F + 2, z, post); setAbs(x, F + 3, z, lamp); note('lamp', x, F + 1, z); }
      else { setAbs(x, F, z, groundGlow(x, z)); hiddenAt.push([x, z]); }
      poles.push([x, z]);
    };
    // Poles stand only on the curbs (sidewalk beside the road), evenly spaced along each straight curb
    // run, both ends included, about POLE_GAP apart. Spots by a door (or under something) split a run
    // into parts, each spaced on its own, so poles flank a door instead of leaving a hole. Facing curbs
    // of a street are runs of the same length, so their poles line up across it. Paths, plazas and yards
    // get none: auto-lighting lights them from the floor. Rounding is mirror-even (half-steps round
    // toward the middle of the part), so a mirrored plan gets mirrored poles.
    const POLE_GAP = 6;
    const curbAx = (x, z, dx, dz) => { const i = at(x, z); if (!paved[i] || g[i] !== G.WALK) return false;
      return [[dz, dx], [-dz, -dx]].some(([ex, ez]) => inb(x + ex, z + ez) && isRoad(at(x + ex, z + ez))); };
    const parts = [];
    for (const [dx, dz] of [[1, 0], [0, 1]]) {                          // runs along x (road beside in z), then along z
      const N = dx ? L : W, M = dx ? W : L, xy = (u, v) => dx ? [u, v] : [v, u];
      for (let v = 0; v < N; v++) for (let u = 0; u < M; u++) {
        const [x, z] = xy(u, v);
        if (!curbAx(x, z, dx, dz) || !clear(x, z, 0)) continue;
        if (u > 0 && curbAx(...xy(u - 1, v), dx, dz) && clear(...xy(u - 1, v), 0)) continue;
        let e = u; while (e + 1 < M && curbAx(...xy(e + 1, v), dx, dz) && clear(...xy(e + 1, v), 0)) e++;
        // which ends of the part stop at a door's spots rather than the end of the curb
        parts.push({ xy, v, a: u, n: e - u + 1, cut0: u > 0 && curbAx(...xy(u - 1, v), dx, dz), cut1: e + 1 < M && curbAx(...xy(e + 1, v), dx, dz) });
      }
    }
    // Two spots closer than 3 (a short curb part meets a long one at a corner) keep the one on the longer
    // part; on parts of equal length both go. Deciding by length, not by scan order, keeps it mirror-even.
    const cand = new Map();
    for (const { xy, v, a, n, cut0, cut1 } of parts) {
      let k = Math.round((n - 1) / POLE_GAP); const mid = (n - 1) / 2;
      // an even part with an even count of gaps would want a pole on its middle half-block: one gap more
      // or fewer, whichever spacing is nearer POLE_GAP, keeps the poles in mirrored pairs
      if (k && n % 2 === 0 && k % 2 === 0) k += Math.abs((n - 1) / (k + 1) - POLE_GAP) < Math.abs((n - 1) / (k - 1 || 1e9) - POLE_GAP) ? 1 : -1;
      const offs = k ? Array.from({ length: k + 1 }, (_, j) => { const t = j * (n - 1) / k; return t <= mid ? Math.ceil(t - 0.5) : Math.floor(t + 0.5); })
        : n % 2 ? [mid] : n === 2 && cut0 !== cut1 ? [cut0 ? 1 : 0] : [];   // a two-block part: the end away from the door
      for (const o of offs) { const [x, z] = xy(a + o, v), key = at(x, z); if (!cand.has(key) || cand.get(key).n < n) cand.set(key, { x, z, n }); }
    }
    const byLen = new Map();
    for (const c of cand.values()) byLen.set(c.n, (byLen.get(c.n) || []).concat(c));
    for (const n of [...byLen.keys()].sort((p, q) => q - p)) {
      const grp = byLen.get(n);
      const ok = grp.filter(c => clear(c.x, c.z, 3) && !grp.some(d => d !== c && Math.max(Math.abs(d.x - c.x), Math.abs(d.z - c.z)) < 3));
      for (const c of ok) put(c.x, c.z);
    }
    if (lamps) for (const [x, z] of poles) paved[at(x, z)] = 0;           // nobody stands on a pole
    return { paved, poles: lamps ? poles.length : 0, poleSpots: poles, groundLights: hiddenAt.length };
  }

  // ------------------------------------------------ one floor of the plan
  function storey(st) {
    const Y = st.y, ground = st.k === 0, buried = !!tomb && !st.top;
    // (a tomb's way in is on the surface, its top floor)
    const doorFloor = tomb ? st.top : ground;
    const P = plans[st.k], up = plans[st.k + 1];
    const { SID, owner, entrance, sid, spaces } = P, T = P.T;
    const wallTop = new Int16Array(W * L).fill(-1);
    // outside doors exist only on the ground floor; above it they are wall
    const Tk = (x, z) => { const t = T(x, z); return !doorFloor && t === DOOR && entrance[at(x, z)] ? WALL : t; };
    const barCell = barSets[st.k] = wallBarCells(W, L, S, Tk);
    const spaceH = sp => st.top ? topH(sp) : lowH;
    const set = (x, y, z, v) => setAbs(x, y + Y, z, v);
    // machicolations: on a castle, on its towers and gatehouse; on any other building (phase 5), all round
    // the outside of every open roof edge (not skybridges)
    const machiWalls = [], bartCorners = [], machi = s => !!cfg.machicolations && s != null && (castleStyle ? !!(spaces[s].tower || spaces[s].gate) : !bridge(spaces[s]));
    const nearVoid = (x, z) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (T(x + dx, z + dz) === VOID) return true; return false; };
    const trimOn = AC && cfg.trim !== false && cfg.chamfer !== false;
    const adj = (x, z) => {
      const out = new Set();
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const s = SID(x + dx, z + dz);
        if (s >= 0 && Tk(x + dx, z + dz) === FLOOR) out.add(s);
      }
      return [...out];
    };
    // round rooms with nothing built above them get a dome instead of a flat ceiling
    const domeTop = new Int16Array(W * L).fill(-1), domeOf = new Int16Array(W * L).fill(-1), domed = new Set();
    const spireOf = new Int16Array(W * L).fill(-1), spired = [], pyramids = [];
    if (domes || spires || pyrOn || pointed({ tower: true, area: 1 }) || spaces.some(q => q.satellite)) for (const sp of spaces) {
      if (!sp.area || !(sp.round || pointed(sp) || pyr(sp)) || (flatTop(sp) && !pyr(sp))) continue;
      const cells = [];
      for (let i = 0; i < W * L; i++) if (sid[i] === sp.id && P.type[i] === FLOOR) cells.push(i);
      if (up && cells.some(i => isB(up.type[i]) || up.type[i] === VOID)) continue;
      // (a grand hall's tower and dome are the roof of the room it stands in: a second one round them would be cut open)
      if (fine && (lays.monuments || []).some(m => m.kind === 'hall' && cells.some(i => i % W >= m.x - 2 && i % W < m.x + m.n + 2 && i / W >= m.z - 2 && i / W < m.z + m.n + 2))) continue;
      if (pyr(sp)) { for (const i of cells) spireOf[i] = sp.id; pyramids.push(sp); domed.add(sp.id); continue; }
      if (spires || pointed(sp)) { for (const i of cells) spireOf[i] = sp.id; spired.push(sp); domed.add(sp.id); continue; }
      if (!domes) continue;
      const R = sp.round.r + 0.5, rise = domeRise(sp);
      for (const i of cells) {
        const d = segDist(i % W + 0.5, ((i / W) | 0) + 0.5, sp.round);
        domeTop[i] = Math.max(1, Math.round(rise * Math.sqrt(Math.max(0, 1 - (d / R) ** 2))));
        domeOf[i] = sp.id;
      }
      domed.add(sp.id);
    }
    // one column of a dome's shell: from the lowest neighbouring part of the dome (or the wall top) up to
    // this column's top, so the shell has no gaps; a glass oculus at the crown, lights on the grid
    const dome = (x, z, h, s) => {
      const i = at(x, z), top = domeTop[i];
      let lo = top;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) lo = Math.min(lo, inb(x + dx, z + dz) && domeOf[at(x + dx, z + dz)] === s ? domeTop[at(x + dx, z + dz)] : 0);
      const sp = spaces[s], crown = segDist(x + 0.5, z + 0.5, sp.round) < sp.round.r * 0.28;
      for (let y = Math.max(0, lo); y <= top; y++) {
        const v = y === top && crown ? ref(palette.glass) : y === top && cfg.ceilingLights && onGrid(x, z) ? role('light', s) : role('ceiling', s);
        set(x, h + 1 + y, z, v);
        glazed(x, Y + h + 1 + y, z);
        if (v === role('ceiling', s)) mark(x, Y + h + 1 + y, z, 'dome', s);
      }
      // glowpainted dome lights: the shell block that faces the room (the lowest of the column), on an even
      // lattice twice as close as the light grid and centred on the room, glowbrushed so the dome glows from
      // inside without lamps in it. A light up at the top of a column is mostly hidden behind the blocks
      // under it, which is why domes come out dark.
      const b0 = Math.max(0, lo), low = vox[idx(x, Y + h + 1 + b0, z)];
      if (cfg.domeGlow && !(b0 === top && crown) && !emits(low) && isSlot(axes(sp.box, x, z, Math.max(2, Math.round(S / 2)))))
        set(x, h + 1 + b0, z, hidden(roleBlock('ceiling', s)));
    };
    // The two sides of a doorway look alike: where one meets another wall (a pillar stands there, or a corner cut at 45°) and the
    // other does not, both get the door frame.
    const evenJamb = new Set();
    {
      const wall = t => t === WALL || t === DOOR;
      const kind = (x, z) => ((wall(Tk(x + 1, z)) || wall(Tk(x - 1, z))) !== (wall(Tk(x, z + 1)) || wall(Tk(x, z - 1)))) ? 'plain' : AC && cfg.roofSlope !== false && outline(x, z)?.side ? 'cut' : 'pillar';
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (Tk(x, z) === DOOR) for (const [dx, dz] of [[1, 0], [0, 1]]) {
        if (Tk(x - dx, z - dz) !== WALL) continue;
        let n = 1; while (Tk(x + n * dx, z + n * dz) === DOOR) n++;
        const ex = x + n * dx, ez = z + n * dz;
        if (Tk(ex, ez) === WALL && kind(x - dx, z - dz) !== kind(ex, ez)) evenJamb.add(at(x - dx, z - dz)).add(at(ex, ez));
      }
    }
    let wellH = null;
    const heightRound = () => { let h = 0; for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (Tk(x, z) === VOID) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Tk(x + dx, z + dz) === FLOOR) h = Math.max(h, spaceH(spaces[SID(x + dx, z + dz)])); return h || spaceH({ kind: 'corridor' }); };
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const t = Tk(x, z);
      if (t === OUT || t === COURT) continue;
      if (t === VOID) {
        // the atrium well: open below; a skylight where nothing covers it from above
        // (as high as the ceiling round it)
        const h = wellH ??= heightRound();
        if (FC && st.top) { bayRoof(x, z, Y + h + 1, null); continue; }
        if (!up || !isB(up.type[at(x, z)]) && up.type[at(x, z)] !== VOID) { set(x, h + 1, z, cfg.ceilingLights && onGrid(x, z) ? role('light') : ref(palette.glass)); glazed(x, Y + h + 1, z); }
        continue;
      }
      if (t === FLOOR) {
        const s = sid[at(x, z)], sp = spaces[s], h = spaceH(sp);
        let f = role('floor', s);
        const b = sp.box;
        const nearWall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => Tk(x + dx, z + dz) === WALL || Tk(x + dx, z + dz) === DOOR);
        if (sp.kind === 'corridor') {
          f = nearWall && cfg.corridorEdges !== 'none' ? role(cfg.corridorEdges === 'light' ? 'light' : 'accent', s) : role('aisle', s);
        } else if (sp.round && (sp.kind === 'hub' || cfg.floorStyle === 'border')) {
          // round rooms: rings instead of squares, a light at the centre of the core
          const d = segDist(x + 0.5, z + 0.5, sp.round), r = sp.round.r;
          if (sp.kind === 'hub') f = d < 1 ? role('light', s) : (Math.floor(d) % 4 === 0 ? role('accent', s) : role('floor', s));
          else if (d >= r - 2 && d < r - 1) f = role('accent', s);
        } else if (sp.kind === 'hub') {
          const hx = (b.x0 + b.x1) / 2, hz = (b.z0 + b.z1) / 2;
          const d = Math.floor(Math.max(Math.abs(x - hx), Math.abs(z - hz)));
          f = d === 0 ? role('light', s) : (d % 4 === 0 ? role('accent', s) : role('floor', s));
          if ((x === b.x0 || x === b.x1) && (z === b.z0 || z === b.z1)) f = role('light', s);
        }
        // rooms get their floor design and their floor lights in the final floor pass (floorDesign)
        if (sp.highBay) f = role('floor', s);          // (its machine bays are marked out last: hallFloor)
        else if (cfg.floorLights && onGrid(x, z) && sp.kind === 'hub') f = role('light', s);
        const below = vox[idx(x, Y, z)];
        if (!ground && emits(below)) f = below;          // keeps the ceiling lights of the floor below
        if (!ground ? nearVoid(x, z) : FC && D4.some(([, dx, dz]) => T(x + dx, z + dz) === VOID)) {
          // the edge of an atrium gallery: a glowing edge and a railing
          const lit = AC && cfg.trim !== false, slim = lit && trimStyle === 'thin';
          set(x, 0, z, lit && !slim ? role('trim') : role('accent', s));
          if (slim) thinAt(x, Y, z, 'line', 'trim', null, role('accent', s));
          set(x, 1, z, ref(palette.rail || palette.glass));
        } else { set(x, 0, z, f); if (f === role('floor', s)) mark(x, Y, z, 'floor', s); }
        // no ceiling under an atrium well: it stays open to the floors above
        // a skybridge has a glass roof where nothing stands on it (lights set in it on the grid)
        const glassRoof = bridge(sp) && (!up || !isB(up.type[at(x, z)]));
        if (domeOf[at(x, z)] >= 0) dome(x, z, h, s);
        else if (FC && sp.highBay && st.k === KH && !builtOver(x, z)) bayRoof(x, z, Y + h + 1, s);
        else if (spireOf[at(x, z)] >= 0) { /* the spire is raised over the whole tower once its walls stand */ }
        else if (!(up && up.type[at(x, z)] === VOID)) {
          const c = cfg.ceilingLights && lightAt(sp, x, z) ? role('light', s) : glassRoof ? ref(palette.glass) : role('ceiling', s);
          set(x, h + 1, z, c); if (glassRoof) glazed(x, Y + h + 1, z);
          if (ceilStyle !== 'full' && c === role('light', s)) thinAt(x, Y + h + 1, z, ({ slats: 'slats', slots: 'slot', wide: 'wide' })[ceilStyle] || 'panel', 'light', s, c, { space: sp, k: st.k });
          if (c === role('ceiling', s)) mark(x, Y + h + 1, z, 'ceiling', s);
        }
        // beside a higher space with no wall between them (a corridor running into the core): the wall above this roof, so that space isn't open to the sky
        if (st.top && !glassRoof && domeOf[at(x, z)] < 0 && spireOf[at(x, z)] < 0 && !isTunnel(cfg, sp)) {
          let hi = h, o = null;
          for (const [, dx, dz] of D4) if (T(x + dx, z + dz) === FLOOR && sid[at(x + dx, z + dz)] !== s) { const q = sid[at(x + dx, z + dz)], g = spaceH(spaces[q]); if (g > hi && !domed.has(q) && !isTunnel(cfg, spaces[q])) { hi = g; o = q; } }
          if (o != null) { for (let y = h + 2; y <= hi; y++) { set(x, y, z, role('wall', o)); mark(x, Y + y, z, 'wall', o); } set(x, hi + 1, z, role('base', o)); }
        }
        continue;
      }
      // walls and doors
      const near = adj(x, z);
      // a side wall of a skybridge (it touches no other space): glass between the corner posts
      const glassWall = near.length > 0 && near.every(s => bridge(spaces[s]));
      const hs = near.map(s => spaceH(spaces[s]));
      // (a wall along the well of a factory's hall goes up as high as the hall)
      if (FC && nearVoid(x, z)) hs.push(wellH ??= heightRound());
      const h = hs.length ? Math.max(...hs) : spaceH({ kind: 'room' });
      const own = near.length ? owner(near) : null;
      const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => Tk(x + dx, z + dz));
      const exterior = n4.includes(OUT), banded = exterior || band && [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dz]) => Tk(x + dx, z + dz) === OUT), court = n4.includes(COURT), lookOut = exterior && !buried;   // no windows below ground
      wallTop[at(x, z)] = Y + h + 1;
      // a parapet where this floor's roof is open: the top floor, or a terrace where the floor above is smaller
      const open = !(shell && st.k <= KF) && !(capped && st.top) && !buried && (st.top || !isB(up.type[at(x, z)]));
      const ownM = near.length ? owner(near) : null;
      const roofEdge = (cfg.parapet || cren || (!castleStyle && machi(ownM))) && open && !near.some(s => domed.has(s)) && !(near.length && near.every(s => isTunnel(cfg, spaces[s])));   // (nor along a glazed tunnel)
      // outside edges cut at 45°: the top block of an outside wall and the outside corners (battlements
      // stand on a square top edge instead)
      const even = evenJamb.has(at(x, z)), whole = AC && cfg.roofSlope !== false && !band ? outline(x, z) : null, cut = even && whole?.side ? { top: whole.top } : whole;
      // the sides that face outdoors, for the lines only seen from there
      const outs = D4.filter(([, dx, dz]) => Tk(x + dx, z + dz) === OUT).map(([d]) => d);
      const topCut = cut && open && !cren && !(!castleStyle && roofEdge && exterior && machi(ownM)) ? cut.top : null;
      if (!castleStyle && cfg.bartizans && roofEdge && exterior && t === WALL) bartCorners.push({ x, z, h, own: ownM });
      if (t === DOOR) {
        const dh = Math.max(2, Math.min(entrance[at(x, z)] === 3 ? Math.max(5, cfg.doorH) : cfg.doorH, entrance[at(x, z)] === 2 ? 3 : 99, (hs.length ? Math.min(...hs) : h) - 1));
        const corr = near.find(s => spaces[s].kind === 'corridor');
        set(x, 0, z, role(corr != null ? 'aisle' : 'floor', corr ?? own));
        set(x, dh + 1, z, role('frame', own));
        const gd = ground && gateDoor.get(at(x, z));
        if (gd) {
          // a stepped arch: the top corners of the opening close in, one step (two on a wide gate) each side
          const steps = Math.min(2, (gd.w - 1) >> 1), inArch = y => gd.p < steps && y > dh - (steps - gd.p);
          for (let y = 1; y <= dh; y++) if (inArch(y)) set(x, y, z, role('frame', own));
          // the portcullis, half raised: bars in the top of the opening, leaving at least 3 clear below
          if (gd.port) for (let y = Math.max(4, Math.ceil(dh / 2) + 1); y <= dh; y++) if (!inArch(y)) { set(x, y, z, role('portcullis')); note('port', x, Y + y, z, { low: y === Math.max(4, Math.ceil(dh / 2) + 1) }); }
        }
        for (let y = dh + 2; y <= h; y++) {
          const strip = trimOn && h >= 5 && y === h - 1;
          if (strip && trimStyle === 'thin') thinAt(x, Y + y, z, 'line', 'trim', null, role('wall', own));
          if (strip && trimStyle === 'both' && y > dh + 2) thinAt(x, Y + y - 1, z, 'line', 'trim', null, 0);
          const r = strip ? (trimStyle === 'thin' ? role('wall', own) : role('trim')) : cfg.bands && h >= 6 && y === h - 1 ? role('accent', own) : role('wall', own);
          set(x, y, z, r);
          if (r === role('wall', own)) mark(x, Y + y, z, wallPart(near.some(q => spaces[q].round), exterior), own);
        }
        set(x, h + 1, z, topCut ? shaped('slope', topCut) : role('base', own));
        if (band && banded && open) bandAt.push([x, Y + h + 1, z]);
        if (fascia && exterior && open) fasciaAt(x, h, z, !!topCut || !!band, outs);
        if (topCut) roofSlopes.push([x, Y + h + 1, z, own]);
        if (exterior) outMark(x, Y + h + 1, z, own);
        if (exterior && roofEdge && !topCut) { if (!castleStyle && machi(own)) machiWalls.push({ x, z, h, own }); else parapet(x, z, h, own, true); }
        continue;
      }
      const wl = t2 => t2 === WALL || t2 === DOOR;
      const horiz = wl(n4[0]) || wl(n4[1]), vert = wl(n4[2]) || wl(n4[3]);
      const corner = (horiz && vert) || (!horiz && !vert);
      const jamb = n4.includes(DOOR);
      const isBar = cfg.wallBars && !corner && !jamb && barCell[at(x, z)] === 1;
      const winCol = !corner && !jamb && barCell[at(x, z)] === 2;
      // a cross slit's arms: the plain wall either side of a window column, along the wall
      const crossArm = cfg.windows === 'cross' && !corner && !jamb && !barCell[at(x, z)]
        && (horiz ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]).some(([dx, dz]) => inb(x + dx, z + dz) && barCell[at(x + dx, z + dz)] === 2);
      const dhJ = Math.max(2, Math.min(FC && D4.some(([, dx, dz]) => inb(x + dx, z + dz) && entrance[at(x + dx, z + dz)] === 3) ? Math.max(5, cfg.doorH) : cfg.doorH, (hs.length ? Math.min(...hs) : h) - 1));
      const mid = Math.round(h / 2);
      // the corner cut runs down through the floor slab only where nothing is built below it: over the
      // floor below, the slab is that floor's roof and stays whole, so the roof has no notch
      // Where the floor below has the same cut corner, the wall runs on through the slab, so the slab
      // edge is cut too and does not stick out of the wall.
      const lo = st.k > 0 ? plans[st.k - 1].type[at(x, z)] : OUT;
      const loCut = st.k > 0 && (lo === WALL || lo === DOOR) ? outline(x, z, plans[st.k - 1].T) : null;
      const sameBelow = loCut && loCut.side && cut && cut.side && loCut.side.side === cut.side.side && loCut.side.turn === cut.side.turn;
      // (never the ground floor's: it lies level with the ground, so a cut there is a hole in the lawn)
      const slabCut = cut && cut.side && (lo === OUT || lo === COURT || lo === VOID || sameBelow) && st.k > 0;
      set(x, 0, z, slabCut ? shapedRole('base', own, cut.side) : role('base', own));
      if (exterior) outMark(x, Y, z, own);
      for (let y = 1; y <= h; y++) {
        let r;
        if (cut && cut.side) {
          // the cut corner carries the wall's stripes: skirting, trim and accent bands run round it
          const band = y === 1 ? 'skirting' : trimOn && h >= 5 && y === h - 1 ? (trimStyle === 'thin' ? null : 'trim')
            : cfg.bands && h >= 6 && (y === 2 || y === h - 1) ? 'accent' : null;
          r = band ? shapedRole(band, band === 'trim' ? null : own, cut.side) : shaped('slope', cut.side);
          trimRound(x, y, z, h, r, cut);
        }
        else if (even && y <= dhJ + 1) r = role('frame', own);
        else if (corner) { r = role('pillar', own); trimRound(x, y, z, h, r); }
        else if (glassWall) r = ref(palette.glass);
        else if (jamb && y <= dhJ + 1) r = role('frame', own);
        // the top band row (neon trim or accent band) runs unbroken across the light bars; the bars stop below it
        else if (y === h - 1 && trimOn && h >= 5) {
          r = trimStyle === 'thin' ? role('wall', own) : role('trim');
          if (trimStyle === 'thin') thinAt(x, Y + y, z, 'line', 'trim', null, r);
          else if (trimStyle === 'both') thinAt(x, Y + y - 1, z, 'line', 'trim', null, 0);
        }
        else if (y === h - 1 && cfg.bands && h >= 6) r = role('accent', own);
        else if (isBar && y <= h - 1) {
          // (a slim bar is cut into the block of its row, so the wall's stripes run right up to its frame)
          const stripe = y === 1 ? 'skirting' : cfg.bands && h >= 6 && y === 2 ? 'accent' : null;
          r = barStyle !== 'thin' ? role('bar', own) : role(stripe || 'wall', own);
          if (barStyle === 'thin') thinAt(x, Y + y, z, 'bar', 'bar', own, r);
          else if (barStyle === 'both') for (const d of [-1, 1]) if (Tk(x + (horiz ? d : 0), z + (horiz ? 0 : d)) === WALL) thinAt(x + (horiz ? d : 0), Y + y, z + (horiz ? 0 : d), 'bar', 'bar', own, 0);
        }
        else if (y === 1) r = role('skirting', own);
        else if (trimOn && h >= 5 && y === h - 1) r = role('trim');
        else if (cfg.bands && h >= 6 && (y === 2 || y === h - 1)) r = role('accent', own);
        else if (court && !exterior && cfg.courtWindows && winCol && y >= 3 && y <= h - 2) r = role('glass', own);
        else if (lookOut && winCol && cfg.windows === 'slots' && y >= mid - 1 && y <= mid + 2) r = role('window', own);
        else if (lookOut && winCol && cfg.windows === 'tall' && y >= 3 && y <= h - 2) r = role('window', own);
        // arrow slits: one wide and 3 tall; a cross slit has a crossbar one either side at its middle
        else if (lookOut && winCol && (cfg.windows === 'arrow' || cfg.windows === 'cross') && y >= mid - 1 && y <= mid + 1) r = role('window', own);
        else if (lookOut && crossArm && y === mid) r = role('window', own);
        else r = role('wall', own);
        // a line under the lintel of each window, outside
        if (headLines && lookOut && winCol && r !== role('window', own) && y > 3 && vox[idx(x, Y + y - 1, z)] === role('window', own) && !thin.has(idx(x, Y + y, z)))
          thinAt(x, Y + y, z, 'line', 'trim', null, r, { up: -5, sides: outs, what: 'window head line' });
        set(x, y, z, r);
        if (y > 1 && (lookOut && r === role('window', own) || court && !exterior && !glassWall && r === role('glass', own))) panesOut.push({ x, y: Y + y, z, k: st.k, glass: r, wall: role('wall', own), own, part: wallPart(near.some(q => spaces[q].round), exterior) });
        if (r === role('wall', own)) mark(x, Y + y, z, wallPart(near.some(q => spaces[q].round), exterior), own);
        else if (exterior && (r === role('skirting', own) || r === role('pillar', own))) outMark(x, Y + y, z, own);
      }
      set(x, h + 1, z, topCut ? shaped('slope', topCut) : role('base', own));
      if (band && banded && open) bandAt.push([x, Y + h + 1, z]);
      if (fascia && exterior && open) fasciaAt(x, h, z, !!topCut || !!band, outs);
      if (topCut) roofSlopes.push([x, Y + h + 1, z, own]);
      if (exterior) outMark(x, Y + h + 1, z, own);
      if ((exterior || court) && roofEdge && !topCut) {
        if (exterior && machi(own)) machiWalls.push({ x, z, h, own }); else parapet(x, z, h, own, exterior);
      }
    }
    if (machiWalls.length) machicolate();
    if (castleStyle && cfg.bartizans) for (const sp of spaces) if (sp.tower && sp.area && sp.shape === 'rect' && !domed.has(sp.id)) bartizans(sp);
    if (bartCorners.length) for (const c of bartCorners) cornerBartizan(c);
    for (const sp of spired) spire(sp);
    for (const sp of pyramids) pyramid(sp);
    if (st.k > 0) for (const sp of spaces) if (sp.hanging && sp.round && sp.area) corbel(sp);
    return wallTop;

    // the thin trim line carried on round a corner, over the block r that stands there (a pillar, or a slope on end)
    function trimRound(x, y, z, h, r, cut) {
      if (!trimOn || h < 5 || y !== h - (trimStyle === 'both' ? 2 : 1) || trimStyle === 'full') return;
      thinAt(x, Y + y, z, 'line', 'trim', null, r, cut?.side && trimStyle === 'thin' ? { alt: shapedRole('trim', null, cut.side) } : {});
    }
    // the line along the roof's edge, outside: in the course on top of the wall, or, where that is cut at 45°, right under it
    function fasciaAt(x, h, z, under, sides) {
      const y = Y + h + (under ? 0 : 1);
      if (!thin.has(idx(x, y, z))) thinAt(x, y, z, 'line', 'trim', null, vox[idx(x, y, z)], { up: under ? 5 : 0, sides, what: 'fascia line' });
    }

    // Machicolations (castle phase 3): on a tower or gatehouse with an open battlemented top, the parapet
    // stands one block out from the wall, on a row of corbels every other block, with a floor over them,
    // so the top of the tower juts out all round. The wall's own top is the walk behind it.
    function machicolate() {
      const ring = new Map();
      // (the higher of two walls first, so a step between them is the same on either side of a mirror line)
      for (const w of machiWalls.sort((a, b) => b.h - a.h)) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = w.x + dx, z = w.z + dz;
        if (!inb(x, z) || Tk(x, z) !== OUT || ring.has(at(x, z))) continue;
        let clear = true;
        for (let y = w.h; y <= w.h + 3 && clear; y++) if (vox[idx(x, Y + y, z)]) clear = false;
        if (clear) ring.set(at(x, z), { x, z, h: w.h, own: w.own });
      }
      for (const { x, z, h, own } of ring.values()) {
        if ((stepAt(x, z) & 1) === 0) { set(x, h, z, role('base', own)); outMark(x, Y + h, z, own); }
        set(x, h + 1, z, role('base', own)); outMark(x, Y + h + 1, z, own);
        parapet(x, z, h, own, true);
      }
    }

    // Bartizans (castle phase 3): a small solid turret, 3 across, on each outside corner of a square
    // tower's battlemented top, standing out on the diagonal. It hangs on a corbel that narrows below it,
    // has an arrow slit on each outer face, and a little pointed cap with a glowing tip.
    function bartizans(sp) {
      const b = sp.box, s = sp.id, h = spaceH(sp);
      for (const [cx, cz, ox, oz] of [[b.x0 - 1, b.z0 - 1, -1, -1], [b.x1 + 1, b.z0 - 1, 1, -1], [b.x0 - 1, b.z1 + 1, -1, 1], [b.x1 + 1, b.z1 + 1, 1, 1]]) {
        if (Tk(cx, cz) !== WALL || Tk(cx + ox, cz) !== OUT || Tk(cx, cz + oz) !== OUT || Tk(cx + ox, cz + oz) !== OUT) continue;
        if (up && isB(up.type[at(cx, cz)])) continue;           // only on the tower's top
        bartizan(cx, cz, ox, oz, h, s);
      }
    }

    // Bartizans on any other building (phase 5): on each outside corner of an open roof edge where two
    // straight outside walls, 4 or more long, meet at a right angle, with nothing built above it. Steps of a
    // round room's wall are too short to count.
    function cornerBartizan({ x: cx, z: cz, h, own }) {
      const wl = t2 => t2 === WALL || t2 === DOOR;
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if (Tk(cx + ox, cz) !== OUT || Tk(cx, cz + oz) !== OUT || Tk(cx + ox, cz + oz) !== OUT) continue;
        let straight = true;
        for (let k = 1; k <= 3 && straight; k++) {
          if (!wl(Tk(cx - ox * k, cz)) || Tk(cx - ox * k, cz + oz) !== OUT) straight = false;
          else if (!wl(Tk(cx, cz - oz * k)) || Tk(cx + ox, cz - oz * k) !== OUT) straight = false;
        }
        if (straight) bartizan(cx, cz, ox, oz, h, own);
      }
    }

    // one bartizan on the corner (cx, cz), standing out towards (ox, oz), its walls from the wall top h
    function bartizan(cx, cz, ox, oz, h, s) {
      {
        const mx = cx + ox, mz = cz + oz;
        let room = true;
        for (let dz = -1; dz <= 1 && room; dz++) for (let dx = -1; dx <= 1; dx++) {
          const x = mx + dx, z = mz + dz;
          if (!inb(x, z) || (Tk(x, z) !== OUT && !(x === cx && z === cz)) || (up && isB(up.type[at(x, z)]))) { room = false; break; }
        }
        if (!room) return;
        const roof = ref(palette.spire || roleBlock('accent', s));
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const x = mx + dx, z = mz + dz, outer = dx === ox || dz === oz, slit = outer && (dx === 0 || dz === 0);
          for (let y = h; y <= h + 3; y++) {
            const v = slit && (y === h + 1 || y === h + 2) ? role('window', s) : role('wall', s);
            set(x, y, z, v); if (v === role('wall', s)) outMark(x, Y + y, z, s);
          }
          set(x, h + 4, z, roof);
          crest[at(x, z)] = 1;
          if (dx === 0 || dz === 0) set(x, h - 1, z, role('base', s));
        }
        set(mx, h + 5, mz, roof); set(mx, h + 6, mz, role('bar', s));
        set(mx, h - 2, mz, role('base', s));
      }
    }

    // The parapet on the wall at (x, z), whose top is at h + 1: a row of the base block, and with
    // crenellations a merlon (one block more) on every cell of the pattern's merlon stretch. Every third
    // merlon holds a lamp in its lower block, so the wall-walk behind it is lit.
    // Lamps in parapets (phase 5): a lamp every light spacing along the parapet instead (with battlements,
    // in the merlon that many blocks along, or the nearest multiple of the pattern), so the roof and its
    // terraces are lit from the edge.
    function parapet(x, z, h, own, ext) {
      const P = cren ? cren[0] + cren[1] : 0, t = (stepAt(x, z) % (P || 1) + (P || 1)) % (P || 1);
      const merlon = cren && t < cren[0];
      const every = cfg.parapetLamps ? (cren ? P * Math.max(1, Math.round(S / P)) : S) : 3 * P, md = n => (stepAt(x, z) % n + n) % n;
      const lamp = !noLights && (cren ? merlon && md(every) === 0 : cfg.parapetLamps && md(every) === 0);
      set(x, h + 2, z, lamp ? role('light') : role('base', own));
      crest[at(x, z)] = 1;
      if (ext && !lamp) outMark(x, Y + h + 2, z, own);
      if (cren) note('course', x, Y + h + 2, z);
      if (merlon) { set(x, h + 3, z, role('base', own)); if (ext) outMark(x, Y + h + 3, z, own); note('merlon', x, Y + h + 3, z); }
    }

    // Under a hanging turret where nothing stands below it: no pillars, but a corbel. A cone of the base
    // block hangs from the turret's floor and walls and narrows to a point, with a glowing pendant at its tip,
    // like the turrets of a wizard's tower that jut out from its upper floors.
    function corbel(sp) {
      const below = plans[st.k - 1], s = sp.id, b = sp.box;
      // as deep as it can be while its pendant stays well clear of the ground (headroom under it)
      const Rw = sp.round.r + 1.5, depth = Math.min(Math.max(3, Math.round(Rw * 1.7)), Y - storeys[0].y - 6);
      if (depth < 1) return;
      const mat = role('base', s);
      let tip = null;
      for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
        if (!inb(x, z) || below.type[at(x, z)] !== OUT) continue;
        const t = Tk(x, z), mine = (t === FLOOR && sid[at(x, z)] === s) || ((t === WALL || t === DOOR) && adj(x, z).every(q => q === s));
        if (!mine) continue;
        const d = segDist(x + 0.5, z + 0.5, sp.round);
        const k = Math.max(0, 1 - d / Rw), n = Math.max(1, Math.round(depth * Math.pow(k, 1.3)));
        for (let y = 1; y <= n; y++) if (!vox[idx(x, Y - y, z)]) setAbs(x, Y - y, z, mat);
        if (!tip || n > tip.n) tip = { x, z, n };
      }
      if (tip) { setAbs(tip.x, Y - tip.n - 1, tip.z, role('pillar', s)); setAbs(tip.x, Y - tip.n - 2, tip.z, role('bar', s)); }
      if (!fine || !tip) return;
      const blocks = new Set([idx(tip.x, Y - tip.n - 1, tip.z), idx(tip.x, Y - tip.n - 2, tip.z)]), under = new Set();
      for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) if (inb(x, z) && below.type[at(x, z)] === OUT) { under.add(at(x, z)); for (let y = 1; y <= tip.n; y++) if (vox[idx(x, Y - y, z)] === mat) blocks.add(idx(x, Y - y, z)); }
      note('corbel', (b.x0 + b.x1 + 1) / 2, Y, (b.z0 + b.z1 + 1) / 2, { floor: Y, R: Rw * 0.88, D: tip.n, blocks, ok: (x, z) => inb(x, z) && under.has(at(x, z)), mat: pal[mat], line: pal[role('bar', s)] });
    }

    // A wizard tower's roof over a round room: a steep cone that flares out in a brim one block past the
    // walls, its sides curving in towards a tall point (each step of the cone is a column of the roof
    // block, from the lowest neighbouring step up, so the shell is closed), and a finial with a glowing tip.
    // Its block is the "Tower roofs" block, or else the room's accent colour, so every tower's spire has
    // its own colour. Inside, the shell is glowpainted on an even lattice when dome lights are on.
    function spire(sp) {
      const s = sp.id, h = spaceH(sp), B = Y + h + 1;           // B: the ceiling layer, level with the wall tops
      const R = rad(sp) + 0.5, Rb = R + 1.6, rise = spireRise(sp);
      const roof = ref(palette.spire || roleBlock('accent', s));
      const cells = new Map();                                  // footprint cell -> { top, base }
      const b = sp.box;
      for (let z = b.z0 - 3; z <= b.z1 + 3; z++) for (let x = b.x0 - 3; x <= b.x1 + 3; x++) {
        if (!inb(x, z)) continue;
        const i = at(x, z), d = rDist(sp, x + 0.5, z + 0.5);
        const own = spireOf[i] === s, t = Tk(x, z);
        if (d > Rb && !own) continue;                           // the room's own cells beyond the brim (a passage in) get the low edge of the roof
        // the room, its own walls (not a passage's), and the brim over the outside
        const wallOwn = (t === WALL || t === DOOR) && adj(x, z).every(q => q === s);
        if (!own && !wallOwn && !(t === OUT && !vox[idx(x, B + 1, z)])) continue;
        const k = Math.max(0, 1 - d / Rb);
        const top = Math.max(1, Math.round(rise * Math.pow(k, 1.6)));
        // a ledge of ceiling all round inside the walls, so the chamfers along the walls hang from a ceiling
        const rim = own && D4.some(([, dx, dz]) => spireOf[at(x + dx, z + dz)] !== s);
        cells.set(i, { x, z, top, base: own ? 0 : 1, rim });
      }
      const topOf = (x, z) => inb(x, z) && cells.has(at(x, z)) ? cells.get(at(x, z)).top : -1;
      let apex = null;
      for (const c of cells.values()) {
        let lo = c.top;
        for (const [, dx, dz] of D4) { const t2 = topOf(c.x + dx, c.z + dz); lo = Math.min(lo, t2 < 0 ? c.base : t2); }
        lo = c.rim ? 0 : Math.max(c.base, Math.min(lo, c.top));
        for (let y = lo; y <= c.top; y++) { setAbs(c.x, B + y, c.z, roof); mark(c.x, B + y, c.z, 'spire', s); }
        c.lo = lo;
        if (!apex || c.top > apex.top) apex = c;
      }
      // the finial: two posts and a glowing tip
      if (apex) { setAbs(apex.x, B + apex.top + 1, apex.z, role('pillar', s)); setAbs(apex.x, B + apex.top + 2, apex.z, role('pillar', s)); setAbs(apex.x, B + apex.top + 3, apex.z, role('bar', s)); }
      // glowpainted lights on the inside of the shell (see dome)
      if (cfg.domeGlow) for (const c of cells.values()) {
        if (c.base || !isSlot(axes(b, c.x, c.z, Math.max(2, Math.round(S / 2))))) continue;
        setAbs(c.x, B + c.lo, c.z, hidden(roleBlock(palette.spire ? 'spire' : 'accent', s)));
      }
    }

    // A pyramid roof over a tower or core room: from the top of its walls, each course one block in from the
    // one below on every side, until it closes (a point, or a ridge over a long room). It is a shell one block
    // thick, so the room inside is open up into it, as under a spire. Smooth: every course's edge is a slope
    // rising inwards, with a hip piece at each corner; a piece that would leave a seam (a ridge, the top, the
    // steps of an eight-sided tower's cut corners) is a full block instead. Stepped, or with ArchitectureCraft
    // shapes off: full blocks, a step at each course. Its block is the "Tower roofs" block, or else the room's
    // accent colour, as for spires; an odd-sized top gets a finial with a glowing tip.
    function pyramid(sp) {
      const s = sp.id, B = Y + spaceH(sp) + 1, b = sp.box;
      const roofB = palette.spire || roleBlock('accent', s), roof = ref(roofB);
      // (a satellite pyramid as its main pyramid: smooth beside a true pyramid with smooth faces)
      const smooth = (tombPyr || (sp.satellite ? cfg.pyramidRoof === 'smooth' || (shell && cfg.pyramidFaces !== 'stepped' && cfg.pyramidRoof !== 'stepped') : cfg.pyramidRoof === 'smooth')) && AC;
      // the room's floor and its own walls (not a passage's or a neighbour's)
      let course = new Set();
      for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
        if (!inb(x, z)) continue;
        const i = at(x, z), t = Tk(x, z);
        if (spireOf[i] === s || ((t === WALL || t === DOOR) && adj(x, z).every(q => q === s))) course.add(i);
      }
      const has = (x, z, c) => inb(x, z) && c.has(at(x, z));
      let k = 0, top = null;
      while (course.size && B + k < H) {
        const c = course;
        const inner = new Set([...c].filter(i => D4.every(([, dx, dz]) => has(i % W + dx, ((i / W) | 0) + dz, c))));
        for (const i of c) {
          if (inner.has(i)) continue;
          const x = i % W, z = (i / W) | 0;
          const outs = D4.filter(([, dx, dz]) => !has(x + dx, z + dz, c)).map(([d]) => d);
          let sh = null;
          const corner = outs.length === 2 && OPP[outs[0]] !== outs[1];
          // over a wall cut on the diagonal (an eight-sided tower's corners), the bottom course takes the cap
          // the roof edge puts there, which meets the slopes either side; over any other cut, a full block
          const below = k === 0 && vox[idx(x, B - 1, z)] ? pal[vox[idx(x, B - 1, z)]] : null;
          // the room's own floor cells in the bottom course (where its walls are shared, so not part of the
          // roof) are a ledge of ceiling over the chamfers along those walls, as under a spire
          if (k === 0 && spireOf[i] === s) sh = null;
          else if (smooth && below && below.shape != null) sh = corner ? cornerCap(OPP[outs[0]], OPP[outs[1]]) : null;
          else if (smooth && outs.length === 1) sh = wedgeUp(OPP[outs[0]]);
          else if (smooth && corner) sh = cornerOutUp(OPP[outs[0]], OPP[outs[1]]);
          // (beside a cell that is hollow at this height a slope would leave a crack)
          if (sh && outs.length < 3 && D4.some(([d, dx, dz]) => !outs.includes(d) && (corner || d !== OPP[outs[0]]) && inner.has(at(x + dx, z + dz)))) sh = null;
          if (sh) { setAbs(x, B + k, z, ref(roofB, { ...sh, cut: 'spire' })); pyrLaid.push([x, B + k, z, roof, s]); }
          else { setAbs(x, B + k, z, roof); mark(x, B + k, z, 'spire', s); }
        }
        // a ledge of ceiling all round inside the walls (as under a spire), so the chamfers along the walls
        // and in the corners hang from a ceiling rather than from the open roof above them
        if (k === 0) for (const i of inner) {
          const x = i % W, z = (i / W) | 0;
          if (spireOf[i] !== s) continue;
          let edge = false;
          for (let dz = -1; dz <= 1 && !edge; dz++) for (let dx = -1; dx <= 1; dx++) if (!inb(x + dx, z + dz) || spireOf[at(x + dx, z + dz)] !== s) { edge = true; break; }
          if (edge) { setAbs(x, B, z, roof); mark(x, B, z, 'spire', s); }
        }
        if (!inner.size) top = c;
        course = inner; k++;
      }
      // the finial over a top of one block: two posts and a glowing tip
      if (top && top.size === 1) {
        const i = [...top][0], x = i % W, z = (i / W) | 0, y = B + k - 1;
        setAbs(x, y, z, roof); mark(x, y, z, 'spire', s);
        setAbs(x, y + 1, z, role('pillar', s)); setAbs(x, y + 2, z, role('pillar', s)); setAbs(x, y + 3, z, role('bar', s));
      }
    }

    // The 45° cuts along the outside of the building, in place of its edge blocks: the top block of an
    // outside wall slopes down to the outside (top), and an outside corner is cut on the diagonal all the
    // way up (side), capped by a bevelled corner piece that meets both edge slopes. Inside corners of the
    // outline get the valley piece. Courtyard walls keep square edges, so their glass roofs still meet them.
    function outline(x, z, TT = Tk) {
      const outside = (dx, dz) => TT(x + dx, z + dz) === OUT;
      const outs = D4.filter(([, dx, dz]) => outside(dx, dz)).map(([d]) => d);
      if (outs.length === 1) return { top: wedgeUp(OPP[outs[0]]) };
      if (outs.length === 2 && OPP[outs[0]] !== outs[1]) {
        const [a, b] = [OPP[outs[0]], OPP[outs[1]]];
        // the top of the cut corner: a bevelled corner piece standing on the cut and meeting both edge slopes
        return { top: cornerCap(a, b), side: wedgeVertical(a, b) };
      }
      if (!outs.length) {          // inside corner of the outline: open only on a diagonal
        for (const [ex, ez] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (outside(ex, ez)) return { top: cornerInUp(ex > 0 ? 'W' : 'E', ez > 0 ? 'N' : 'S') };
      }
      return null;
    }
  }

  // ------------------------------------------------ a true pyramid's faces (pyramid phase 1)
  // One square pyramid over the whole building, from the top of the ground floor's walls: each course a block
  // higher and a block further in than the one below, so it passes just outside the top of every floor's walls
  // (each floor stands in from the one below by a floor to floor). Smooth: ArchitectureCraft slopes, with hip
  // pieces at the corners (stepped while slopes are off); stepped: a full block at each course. Only each course's
  // edge is laid: under it is the space under the faces, on the roof of each floor, reached by the doorways in the
  // middle of each side of the floor above and lit by a row of glowing ceiling blocks along that floor's outer
  // walls. The top three courses are the capstone, in the wall light bar block.
  // A Nubian pyramid's courses are up to two blocks high, each smooth one a slope over a full block. A landing platform or a temple room
  // takes the place of the faces above the top floor's walls, or the walls of the floor below the temple (pyramid
  // phase 7). As the capstone of a pyramid with terraces, the same faces rise at 45° from the top floor's walls.
  // the floor of the space under a true pyramid's faces, on each floor's roof outside the floor above
  function wedges() {
    return storeys.filter(st => st.k > 0 && st.k <= KF).map(st => {
      const walk = new Uint8Array(W * L), P = plans[st.k], Pb = plans[st.k - 1];
      for (let i = 0; i < W * L; i++) if (P.type[i] === OUT && Pb.type[i] === FLOOR && inPB(i % W, (i / W) | 0)) walk[i] = 1;
      return { y: st.y, walk };
    });
  }
  function pyramidFaces() {
    const P0 = plans[capped ? N - 1 : 0], B = capped ? storeys[N - 1].y + topH({}) + 1 : storeys[0].y + lowH + 1;
    const up = capped ? c => c : faceUp, stop = !shell || PT === 'capstone' ? Infinity : KF * pyrBody.inset;
    const smooth = cfg.pyramidFaces !== 'stepped' && AC;
    const caseB = palette.spire || palette.slope || palette.base, 
      capB = (shell && pyrBody.plan === 'tombworld' ? null : cfg.capstoneBlock === 'gold' ? palette.gold : cfg.capstoneBlock === 'glass' ? palette.window || palette.glass : cfg.capstoneBlock === 'accent' ? palette.accent : null) || palette.bar || caseB;
    // the capstone's courses (5 across at its foot, or 3 or 7), the bands every few courses under it, the ridges
    const cap = cfg.capstoneSize === '3' ? 2 : cfg.capstoneSize === '7' ? 4 : 3, bands = cfg.faceBands | 0;
    // a tomb-world pyramid (pyramid phase 7): the corner ridges glow, and so does a channel round the faces at each
    // floor; its capstone is a crystal on a short neck, over a flat top four courses down
    const channels = shell && pyrBody.plan === 'tombworld', ridgeB = channels ? palette.bar || caseB : cfg.cornerRidges ? palette.frame || palette.base : null;
    const courses = [];
    let course = new Set();
    for (let i = 0; i < W * L; i++) if (P0.type[i] !== OUT && inPB(i % W, (i / W) | 0)) course.add(i);
    const has = (x, z, c) => inb(x, z) && c.has(at(x, z));
    const inner = c => new Set([...c].filter(i => D4.every(([, dx, dz]) => has(i % W + dx, ((i / W) | 0) + dz, c))));
    while (course.size && B + up(courses.length) < H) { courses.push(course); course = inner(course); }
    const flat = channels && stop === Infinity && courses.length > 6 ? courses.length - 4 : Infinity;
    courses.forEach((c, k0) => {
      if (k0 > stop || k0 > flat) return;
      const top = stop === Infinity && k0 >= courses.length - cap && flat === Infinity, ring = channels && k0 > 0 && k0 < flat && k0 % pyrBody.inset === 0;
      const face = top ? capB : bands && k0 % bands === bands - 1 && palette.accent || caseB, core = k0 + 1 < courses.length ? courses[k0 + 1] : new Set();
      // (a course's layers: the last of them sloped)
      const ka = up(k0), kb = k0 === stop ? ka : Math.max(ka, up(k0 + 1) - 1);
      for (const i of c) {
        const k = kb, x = i % W, z = (i / W) | 0;
        if (core.has(i)) { if (k0 === flat) { setAbs(x, B + k, z, ref(caseB)); mark(x, B + k, z, 'spire', -1); } continue; }
        const outs = D4.filter(([, dx, dz]) => !has(x + dx, z + dz, c)).map(([d]) => d);
        const corner = outs.length === 2 && OPP[outs[0]] !== outs[1], ridge = !!ridgeB && corner && !top;
        const blk = ridge ? ridgeB : ring ? palette.bar || caseB : face, full = ref(blk), low = ridge ? ridgeB : face, under = ref(low);
        // (bands, ridges and channels keep their block under a gradient of the faces)
        const tint = b => b === caseB || (top && b === capB);
        for (let q = ka; q < kb; q++) { setAbs(x, B + q, z, under); if (tint(low)) mark(x, B + q, z, 'spire', -1); faceCells.add(idx(x, B + q, z)); }
        faceCells.add(idx(x, B + k, z));
        // over a floor's outside corner cut on the diagonal, the corner takes the cap that meets the slopes either side
        const below = vox[idx(x, B + k - 1, z)] ? pal[vox[idx(x, B + k - 1, z)]] : null;
        const sh = !smooth ? null : outs.length === 1 ? wedgeUp(OPP[outs[0]])
          : corner ? (below && below.shape != null ? cornerCap(OPP[outs[0]], OPP[outs[1]]) : cornerOutUp(OPP[outs[0]], OPP[outs[1]])) : null;
        if (sh) { setAbs(x, B + k, z, ref(blk, { ...sh, cut: 'spire' })); pyrLaid.push([x, B + k, z, full, -1]); }
        else { setAbs(x, B + k, z, full); if (tint(blk)) mark(x, B + k, z, 'spire', -1); }
      }
    });
    // the crystal: a neck in the face block, then full glowing blocks widening from the neck and closing to a point
    if (flat < Infinity) {
      const n = courses.length, y0 = B + Math.max(up(flat), up(flat + 1) - 1) + 1;
      [n - 2, n - 2, n - 3, n - 3, n - 2, n - 2, n - 1, n - 1].forEach((q, j) => { for (const i of courses[q]) setAbs(i % W, y0 + j, (i / W) | 0, ref(j ? capB : caseB)); });
    }
    // the lights of the space under the faces: in the roof of the floor below, just outside each floor's outer
    // walls, every light spacing from the middle of each side (so a mirrored plan stays mirrored)
    if (noLights || capped) return;
    for (const st of storeys) if (st.k > 0) {
      const P = plans[st.k], Pb = plans[st.k - 1];
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
        const t = P.type[at(x, z)];
        if (t !== OUT || !isB(Pb.type[at(x, z)]) || Pb.type[at(x, z)] !== FLOOR) continue;
        const d = D4.find(([, dx, dz]) => { const u = P.type[at(x + dx, z + dz)]; return u === WALL || u === DOOR; });
        if (!d) continue;
        const along = d[1] ? z - (PB ? (PB.z0 + PB.z1) / 2 : (L - 1) / 2) : x - (PB ? (PB.x0 + PB.x1) / 2 : (W - 1) / 2);
        if (Math.round(Math.abs(along)) % S) continue;
        const s = Pb.sid[at(x, z)], v = vox[idx(x, st.y, z)];
        if (v && !emits(v)) setAbs(x, st.y, z, hidden(roleBlock('ceiling', s)));
      }
    }
  }

  // ------------------------------------------------ room floor designs (the final pass)
  // Every room's floor is laid out again as one design centred on the room (floors.js), over the plain
  // floor laid with the walls. Only cells still holding the room's floor, aisle, accent or light block
  // are changed: stair steps, stairwells, atrium gallery edges and railings stay. The room's lights go
  // on an even grid from its middle. A light that has to stay where the design has no light (most often
  // a ceiling light of the room below, which shares this layer) is hidden: the design's own block at that
  // cell, glowbrushed, so it still gives light but keeps the pattern.
  // ------------------------------------------------ pyramid phase 2: the inside and the stair up the front
  // a stair block rising towards asc (0 east, 1 west, 2 south, 3 north), upside down if hung
  function stairRef(asc, hung) {
    const stb = palette.stairs || palette.frame;
    const meta = /stairs/i.test(stb.id) ? ((stb.meta | 0) & ~7) | asc | (hung ? 4 : 0) : stb.meta | 0;
    const v = ref({ ...stb, meta });
    pal[v].fixed = true;
    return v;
  }
  function ascOf(d) { return { E: 0, W: 1, S: 2, N: 3 }[d]; }
  // the ground floor's south wall: its row of the plan (the plot may be padded round it)
  function southWall() { if (PB) return PB.z1; let z = L - 1; const x = W >> 1; while (z > 0 && plans[0].T(x, z) === OUT) z--; return z; }
  // the clear height of a space on a storey (a step pyramid's top floor keeps each space's own height)
  function clearH(st, sp) { return st.top && sp ? topH(sp) : lowH; }
  function airAt(x, y, z) { return y >= 0 && y < H && !vox[idx(x, y, z)]; }

  // the pyramid's own outside doorways (not the other buildings' of a necropolis)
  function pyrEnts() { return (plans[0].lay.entrances || []).filter(e => e.cells.every(([x, z]) => inPB(x, z))); }
  function pyramidInside() {
    if (pyrBody.plan === 'true' && cfg.pyramidGallery && N > 1) grandGallery();
    if (cfg.tombDetails) { for (const st of storeys) { curAcc = accs[st.k]; corbels(st); niches(st); falseDoors(st); } curAcc = accs[0]; }
    if (pyramidFront(cfg, pyrBody.plan) && N > 1) {
      const sides = pyramidStairSides(cfg, pyrBody.plan), covered = new Set();
      for (const s of sides) frontStair(s, covered);
      const ents = pyrEnts();
      if (ents.length && ents.every(e => covered.has(e))) {
        if (sides.length > 1) warnings.push('The stairs up the sides cover every doorway of the ground floor: add an outside entrance on a side without one (Plan, Outside entrances).');
        else warnings.push('The stair up the front covers the ground floor\'s only doorway: add another outside entrance (Plan, Outside entrances).');
      }
    }
    else if (pyrBody.plan === 'nubian') pylonChapels();
    else if (pyrBody.plan === 'tombworld') { portals(); cornerFins(); }
    else if (cfg.pyramidEntrance) entrancePassage();
    if (pyrBody.plan === 'temple') taludTablero();
    if (pyrBody.plan === 'ziggurat') buttresses();
    if (PT === 'comb' && N > 1) roofComb();
    if (PT === 'platform' && N > 1) landingPlatform();
    if (shell && KF === N - 1 && cfg.pyramidShafts) shafts();
    if (shell && PT === 'capstone' && cfg.relievingChambers) relieving();
    // (in the highest core with room for it: the King's Chamber stands high in its pyramid)
    if (cfg.sarcophagus && !storeys.slice().reverse().some(st => { const sp = plans[st.k].spaces.find(s => s.area > 0 && s.kind === 'hub' && inPB(s.box.x0, s.box.z0)); curAcc = accs[st.k]; const done = !!sp && sarcophagus(st, sp); curAcc = accs[0]; return done; }))
      warnings.push('No core of the pyramid has room for a sarcophagus: make the core larger, or its floor plain.');
    if (cfg.serdab && !serdab(storeys[0])) warnings.push(NO_SERDAB);
  }

  // whether a machine pad covers a cell of a floor
  function onPad(st, x, z) { return pads.some(p => p.k === st.k && x >= p.x && x < p.x + p.w && z >= p.z && z < p.z + p.l); }

  // A sarcophagus (pyramid phase 7) in the middle of a room: 3 across (2 where the room is an even number of blocks
  // across) and 5 or 6 long, or 3 or 4 where that does not fit, 2 high: a chest in the frame block, its lid in
  // the accent with a line of light along it. It needs a clear block all round. True if built; its cells and those
  // round it stay clear of a pillared hall's pillars (coffin).
  function sarcophagus(st, sp) {
    const P = plans[st.k], b = sp.box, w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1, occ = used.get(st.y);
    const clear = (x, z, up) => { if (P.T(x, z) !== FLOOR || P.SID(x, z) !== sp.id || !vox[idx(x, st.y, z)] || onPad(st, x, z) || (occ && occ[at(x, z)])) return false; for (let y = 1; y <= up; y++) if (!airAt(x, st.y + y, z)) return false; return true; };
    for (const long of [5, 3]) for (const alongX of w > l ? [true, false] : [false, true]) {
      const size = (n, k) => (n - k) % 2 ? k + 1 : k, cross = n => n % 2 ? 3 : 2;
      const sx = alongX ? size(w, long) : cross(w), sz = alongX ? cross(l) : size(l, long);
      const x0 = b.x0 + (w - sx) / 2, z0 = b.z0 + (l - sz) / 2, x1 = x0 + sx - 1, z1 = z0 + sz - 1;
      let ok = lowH >= 3;
      for (let z = z0 - 1; z <= z1 + 1 && ok; z++) for (let x = x0 - 1; x <= x1 + 1 && ok; x++) ok = clear(x, z, x >= x0 && x <= x1 && z >= z0 && z <= z1 ? 3 : 2);
      if (!ok) continue;
      for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) {
        coffin.add(at(x, z) + W * L * st.k);
        if (x < x0 || x > x1 || z < z0 || z > z1) continue;
        const end = alongX ? x === x0 || x === x1 : z === z0 || z === z1, mid = Math.abs(alongX ? 2 * z - z0 - z1 : 2 * x - x0 - x1) <= 1;
        setAbs(x, st.y + 1, z, role('frame', sp.id));
        setAbs(x, st.y + 2, z, end ? role('frame', sp.id) : mid && !noLights ? role('bar', sp.id) : role('accent', sp.id));
      }
      note('coffin', x0, st.y + 1, z0, { sx, sz, alongX, r: sp.id });
      return true;
    }
    return false;
  }

  // A serdab (pyramid phase 7): in a room of a floor, against the middle of a plain stretch of its wall, a closed cell
  // 3 across and 2 deep holding a statue with a glowing head, seen through a slit one block across at eye level.
  // One, and its mirror images on a mirrored plan. True if built.
  function serdab(st) {
    const P = plans[st.k], occ = used.get(st.y), ax = (symAxes(cfg, W, L) || []).filter(a => isMirrored(P.lay, a));   // (a tomb's way back up may be on one side only)
    const fits = ([x, z, dx, dz]) => {
      const id = P.SID(x, z), tx = dz ? 1 : 0, tz = dx ? 1 : 0;
      for (let t = -2; t <= 2; t++) for (let j = -1; j <= 3; j++) {
        const cx = x + tx * t - dx * j, cz = z + tz * t - dz * j, T = P.T(cx, cz);
        if (T === DOOR) return false;
        if (Math.abs(t) === 2) continue;
        if (j < 0) { if (T !== WALL) return false; continue; }
        if (T !== FLOOR || P.SID(cx, cz) !== id || onPad(st, cx, cz) || (occ && occ[at(cx, cz)]) || !vox[idx(cx, st.y, cz)] || coffin.has(at(cx, cz) + W * L * st.k)) return false;
        for (let y = 1; y <= (j < 2 ? 3 : 2); y++) if (!airAt(cx, st.y + y, cz)) return false;
      }
      return true;
    };
    const images = c => { let all = [c]; if (ax.includes('x')) all = [...all, ...all.map(([x, z, dx, dz]) => [W - 1 - x, z, -dx, dz])]; if (ax.includes('z')) all = [...all, ...all.map(([x, z, dx, dz]) => [x, L - 1 - z, dx, -dz])]; return [...new Map(all.map(q => [q.join(), q])).values()]; };
    const apart = all => all.every((a, i) => all.slice(i + 1).every(b => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 5));
    const rooms = P.spaces.filter(s => s.area > 0 && (s.kind === 'room' || s.kind === 'hub') && (tomb || inPB(s.box.x0, s.box.z0))).sort((a, b) => (a.kind === 'hub') - (b.kind === 'hub') || b.area - a.area || a.id - b.id);
    for (const sp of rooms) {
      const b = sp.box, mx = (b.x0 + b.x1) / 2, mz = (b.z0 + b.z1) / 2, spots = [];
      for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) if (P.SID(x, z) === sp.id && P.T(x, z) === FLOOR)
        for (const [, dx, dz] of D4) if (P.T(x + dx, z + dz) === WALL) spots.push([x, z, dx, dz, dx ? Math.abs(z - mz) : Math.abs(x - mx)]);
      spots.sort((a, c) => a[4] - c[4]);
      for (const s of spots) {
        const all = images(s.slice(0, 4));
        if (!apart(all) || !all.every(fits)) continue;
        for (const [x, z, dx, dz] of all) for (let t = -1; t <= 1; t++) for (let j = 0; j < 2; j++) {
          const cx = x + (dz ? t : 0) - dx * j, cz = z + (dx ? t : 0) - dz * j, statue = !t && !j, slit = !t && j === 1;
          setAbs(cx, st.y + 1, cz, statue ? role('pillar', sp.id) : role('wall', sp.id));
          setAbs(cx, st.y + 2, cz, statue ? (noLights ? role('pillar', sp.id) : role('bar', sp.id)) : slit ? 0 : role('wall', sp.id));
          setAbs(cx, st.y + 3, cz, role('frame', sp.id));
        }
        return true;
      }
    }
    return false;
  }

  // Light slots (pyramid phase 7, after Newgrange's roof-box): over the front doorway (and its mirror images), a slot a
  // block high in line with the doorway's middle, glazed in the outside wall and open through every wall behind it,
  // so the light falls along the passage onto a lamp in the far wall of the core (or onto a stair in its way there).
  function lightSlots() {
    const P = plans[0], y = storeys[0].y + Math.max(2, Math.min(cfg.doorH | 0 || 7, (storeys[0].top ? topH({ kind: 'corridor' }) : lowH) - 1)) + 1;
    const core = P.spaces.find(s => s.area > 0 && s.kind === 'hub' && inPB(s.box.x0, s.box.z0));
    let made = 0;
    // (with no doorway at the front, over the first one there is)
    const front = chapelSides(cfg).map(s => pyrEnts().find(f => f.side === s)).filter(Boolean);
    for (const e of front.length ? front : pyrEnts().slice(0, 1)) {
      const [ox, oz] = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[e.side], ts = e.cells.map(([x, z]) => oz ? x : z).sort((a, b) => a - b), n = ts.length;
      const [wx, wz] = e.cells[0], cell = (t, j) => oz ? [t, wz + oz * j] : [wx + ox * j, t];
      const mids = n % 2 ? [ts[(n - 1) / 2]] : [ts[n / 2 - 1], ts[n / 2]], cuts = [];
      let ok = !!core;
      for (const t of mids) {
        let j = 0, met = false, thick = 0;
        for (; ok; j--) {
          const [x, z] = cell(t, j), T = P.T(x, z), wall = T === WALL || T === DOOR;
          if (!inPB(x, z) || !inb(x, z)) { ok = false; break; }
          if (T === FLOOR && P.SID(x, z) === core.id) met = true;
          // (a ceiling's moulding or corbel across the slot gives way to a pane, so its ends stay closed; a stair
          // stops it, in the core with the light falling on the stair)
          const v = wall ? 0 : vox[idx(x, y, z)];
          if (v) {
            const solid = pal[v].shape == null;
            if (solid && met) break;
            if (solid && (++thick > 3 || (/stairs/i.test(pal[v].id) && !(pal[v].meta & 4)) || emits(v))) { ok = false; break; }
            cuts.push([x, z, 'glass']);
          } else thick = 0;
          // (a doorway as high as the slot is open there already: nothing to glaze or light in it)
          const full = wall && vox[idx(x, y, z)];
          if (wall && met) { if (full) cuts.push([x, z, 'lamp']); break; }
          if (full) cuts.push([x, z, j ? 'open' : 'glass']);
        }
        // (and through a passage's roof or a portal's lintel built in front of it)
        for (let q = 1; q <= 4; q++) { const [x, z] = cell(t, q), v = inb(x, z) ? vox[idx(x, y, z)] : 0; if (v && pal[v].shape == null && P.T(x, z) === OUT) cuts.push([x, z, 'open']); }
      }
      if (!ok) continue;
      for (const [x, z, what] of cuts) setAbs(x, y, z, what === 'open' ? 0 : what === 'glass' ? ref(palette.window || palette.glass) : noLights ? role('frame') : role('light'));
      made++;
    }
    if (!made) warnings.push('The way from the front doorway to the core is not clear, so there is no light slot: use the pyramid chambers floor plan, or try another seed.');
  }

  // A step pyramid's stair up the front: up the middle of the south face (or of side s: a stair up each side,
  // pyramid phase 4), as wide as the top floor's doorway on that side, from the ground to that doorway, on solid
  // fill, with a balustrade either side (sloped where the stair climbs, a lamp in it every few blocks where it is
  // level). Its heights come from frontStairProfile (plans.js). The doorways of the floors below whose way out it
  // covers are walled up (the ground floor's are added to covered).
  function frontStair(s = 'S', covered = new Set()) {
    const NAME = { S: 'south', N: 'north', E: 'east', W: 'west' }, IN = { S: 'N', N: 'S', E: 'W', W: 'E' }[s];
    const doorOn = k => (k ? plans[k].lay.sideDoors || [] : pyrEnts()).find(e => e.side === s) || null;
    const door = doorOn(N - 1);
    if (!door) {
      if (s === 'S') warnings.push('The top floor has no doorway on its south side, so the pyramid has no stair up the front.');
      else warnings.push(`The top floor has no doorway on its ${NAME[s]} side, so the pyramid has no stair up that side.`);
      return;
    }
    // t runs along the side, d in from the ground floor's wall on it
    const ns = s === 'S' || s === 'N', span = e => { const ts = e.cells.map(c => ns ? c[0] : c[1]); return [Math.min(...ts), Math.max(...ts)]; };
    const wallAt = () => { if (PB) return { S: PB.z1, N: PB.z0, E: PB.x1, W: PB.x0 }[s]; const m = ns ? W >> 1 : L >> 1, T = q => ns ? plans[0].T(m, q) : plans[0].T(q, m), n = ns ? L : W; if (s === 'S' || s === 'E') { let q = n - 1; while (q > 0 && T(q) === OUT) q--; return q; } let q = 0; while (q < n - 1 && T(q) === OUT) q++; return q; };
    const sg = s === 'S' || s === 'E' ? -1 : 1, w0 = wallAt();
    const cell = (t, d) => ns ? [t, w0 + sg * d] : [w0 + sg * d, t];
    const [x0, x1] = span(door), y0 = storeys[0].y;
    const triple = pyramidTriple(cfg, pyrBody.plan), land = triple ? TRIPLE_LAND : 0;
    const { h, surf, top, from } = frontStairProfile(N, pyrBody.inset, rise, land);
    const fill = role('base'), step = stairRef(ascOf(IN), false), lamp = noLights ? fill : role('light');
    for (let d = from; d < top; d++) {
      const hd = h.get(d), sd = surf(d), prev = d > from ? h.get(d - 1) : 0, next = h.get(d + 1), yTop = y0 + hd;
      for (let t = x0 - 1; t <= x1 + 1; t++) {
        const [x, z] = cell(t, d), bal = t < x0 || t > x1;
        for (let y = d < 0 ? y0 : y0 + sd + 1; y < yTop; y++) setAbs(x, y, z, fill);
        if (hd > sd || d < 0 || prev < hd || bal) setAbs(x, yTop, z, !bal && prev < hd ? step : fill);
        if (!bal && prev < hd && inb(x, z)) steps.push(idx(x, yTop, z));
        for (let y = yTop + 1; y <= yTop + 4; y++) setAbs(x, y, z, 0);
        // the balustrade: level with the steps, sloped where they climb, a lamp standing on it every few blocks where it is level
        if (bal && next > hd && AC) setAbs(x, yTop, z, shapedRole('base', null, wedgeUp(IN)));
        if (bal && next === hd && prev === hd && (d - from) % 4 === 2 && !(triple && hd === sd)) setAbs(x, yTop + 1, z, lamp);
      }
    }
    if (triple) sideFlights();
    // a temple's serpent heads: a block of the light bar at the foot of each balustrade
    if (pyrBody.plan === 'temple') for (const t of [x0 - 1, x1 + 1]) { const [x, z] = cell(t, from - 1); if (inb(x, z) && airAt(x, y0 + 1, z)) setAbs(x, y0 + 1, z, noLights ? fill : ref(palette.bar || palette.base)); }
    // A triple stair's other two flights (pyramid phase 7): along the wall from either side up to the landing in
    // front of the first terrace, on solid fill, a balustrade along their outer edge; over the landing a gate: a
    // pier at each corner, a lintel on them and a flat roof with a lamp in it, open on all four sides.
    function sideFlights() {
      const [lo, hi] = ns ? ['W', 'E'] : ['N', 'S'], out = -land - 1;
      for (const [t0, dt, asc] of [[x0 - 1, -1, hi], [x1 + 1, 1, lo]]) {
        const up = stairRef(ascOf(asc), false);
        for (let j = 0; j < rise; j++) for (let d = j ? out : -land; d < 0; d++) {
          const [x, z] = cell(t0 + dt * j, d), hj = rise - j, bal = d === out;
          if (!inb(x, z)) continue;
          for (let y = y0; y < y0 + hj; y++) setAbs(x, y, z, fill);
          setAbs(x, y0 + hj, z, !bal ? up : AC ? shapedRole('base', null, wedgeUp(asc)) : fill);
          if (!bal) steps.push(idx(x, y0 + hj, z));
          for (let y = y0 + hj + 1; y <= y0 + hj + 4; y++) setAbs(x, y, z, 0);
        }
      }
      const pier = role('pillar'), lintel = role('frame'), yR = y0 + rise + 5;
      for (let t = x0 - 1; t <= x1 + 1; t++) for (let d = out; d <= 0; d++) {
        const [x, z] = cell(t, d), edgeT = t < x0 || t > x1, edgeD = d === out || d === 0;
        if (edgeT && edgeD) for (let y = y0 + rise - (d < 0 ? 1 : 0); y < yR; y++) setAbs(x, y, z, pier);
        const mid = Math.abs(2 * t - x0 - x1) <= 1 && 2 * d === out;
        setAbs(x, yR, z, mid && !noLights ? role('light') : edgeT || edgeD ? lintel : fill);
        if (edgeT && edgeD) setAbs(x, yR + 1, z, fill);
      }
    }
    function tunnel(e, a, b) {
      if (triple) return false;
      const [cx, cz] = e.cells[0];
      let dh = 0;
      while (dh < lowH && airAt(cx, y0 + 1 + dh, cz)) dh++;
      if (dh < 2 || !(h.get(-1) >= dh + 1)) return false;
      for (let t = Math.min(a, x0 - 1); t <= Math.max(b, x1 + 1); t++) {
        const [x, z] = cell(t, -1);
        for (let y = y0 + 1; y <= y0 + dh; y++) setAbs(x, y, z, 0);
        if (!vox[idx(x, y0, z)]) setAbs(x, y0, z, fill);
        // (the balustrade over it a full block, so its slope does not end over the passage)
        const v = vox[idx(x, y0 + h.get(-1), z)];
        if ((t < x0 || t > x1) && v && pal[v].shape != null) setAbs(x, y0 + h.get(-1), z, fill);
      }
      // (a talus along the wall stops in a full block at either end of the passage)
      for (const t of [Math.min(a, x0 - 1) - 1, Math.max(b, x1 + 1) + 1]) {
        const [x, z] = cell(t, -1);
        if (inb(x, z)) for (let y = y0 + 1; y <= y0 + dh; y++) { const v = vox[idx(x, y, z)]; if (v && pal[v].shape != null) setAbs(x, y, z, fill); }
      }
      return true;
    }
    // the doorways it stands in front of
    for (let k = 0; k < N - 1; k++) {
      const e = doorOn(k), d = k * pyrBody.inset - 1;
      if (!e || !(h.get(d) > surf(d))) continue;
      const [a, b] = span(e), wide = triple && !k ? rise : 1;
      if (b < x0 - wide || a > x1 + wide) continue;
      // a ground floor doorway: kept open by a passage under the stair along
      // the wall, out through both its sides, under at least a block of the stair
      if (!k && tunnel(e, a, b)) continue;
      for (const [x, z] of e.cells) for (let y = storeys[k].y + 1; y <= storeys[k].y + lowH; y++) if (airAt(x, y, z)) setAbs(x, y, z, role('wall'));
      if (!k) covered.add(e);
    }
  }

  // A temple's talud-tablero (pyramid phase 4): along the outer walls of each floor above the ground, on the terrace
  // at their foot, a sloped course (the talud) under a framed panel (the tablero): a moulding course over the slope
  // and a cornice at the top of the wall, the wall between them the panel. A run stops in a post (a full column) a
  // cell before a doorway, a window or a corner, and a cell short of anything already on the terrace, so its slopes never end open.
  function taludTablero() {
    const frame = ref(palette.frame || palette.base), fill = role('base');
    for (const st of storeys) {
      if (!st.k) continue;
      const P = plans[st.k], y1 = st.y + 1;
      const yTop = st.y + clearH(st, st.top ? P.spaces.find(s => s.kind === 'hub' && s.area) : null);
      const runs = new Map();     // outside cell -> outward direction, where a run may stand
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
        if (P.T(x, z) !== WALL) continue;
        const outs = D4.filter(([, dx, dz]) => P.T(x + dx, z + dz) === OUT);
        if (outs.length !== 1) continue;
        const [d, dx, dz] = outs[0], nx = x + dx, nz = z + dz;
        let ok = !!vox[idx(nx, st.y, nz)] && !emits(vox[idx(nx, st.y, nz)]);
        for (let y = y1; y <= yTop && ok; y++) if (!vox[idx(x, y, z)] || !airAt(nx, y, nz)) ok = false;
        if (ok) runs.set(at(nx, nz), d);
      }
      // a cell from something built beside the run (the stair up the front and its balustrade) is left open,
      // so that thing's own end stays clear
      const along = (i, d) => d === 'E' || d === 'W' ? [i - W, i + W] : [i - 1, i + 1];
      for (const [i, d] of [...runs]) if (along(i, d).some(j => runs.get(j) !== d && [...Array(yTop - st.y + 1).keys()].some(t => vox[idx(j % W, y1 + t, (j / W) | 0)]))) runs.delete(i);
      for (const [i, d] of runs) {
        const x = i % W, z = (i / W) | 0, tx = d === 'E' || d === 'W' ? 0 : 1, tz = 1 - tx;
        const post = [-1, 1].some(s => runs.get(at(x + s * tx, z + s * tz)) !== d);
        for (let y = y1; y <= yTop; y++) {
          if (post) setAbs(x, y, z, y === yTop || y === y1 + 1 ? frame : fill);
          else if (y === y1) setAbs(x, y, z, AC ? shapedRole('base', null, wedgeUp(OPP[d])) : stairRef(ascOf(OPP[d]), false));
          else if (y === y1 + 1 || y === yTop) setAbs(x, y, z, frame);
        }
      }
    }
  }

  // A ziggurat's buttresses (pyramid phase 7): shallow piers a block out from the outer walls of every floor below the
  // shrine, 2 wide every 6 blocks counted from the middle of each side, from the ground or the terrace to the wall's
  // top. Never by a doorway or a window, or against something else standing there (a stair and its balustrade).
  function buttresses() {
    const fill = role('base'), cap = role('frame');
    for (const st of storeys) {
      if (st.top) continue;
      const P = plans[st.k], y1 = st.y + 1, yTop = st.y + lowH, cells = [];
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
        if (P.T(x, z) !== WALL || !inPB(x, z)) continue;
        const outs = D4.filter(([, dx, dz]) => P.T(x + dx, z + dz) === OUT);
        if (outs.length !== 1) continue;
        const [, dx, dz] = outs[0], nx = x + dx, nz = z + dz;
        // (twice the distance from the middle of the side, so mirror images match)
        const m = Math.abs(dx ? 2 * z - PB.z0 - PB.z1 : 2 * x - PB.x0 - PB.x1);
        if (![5, 6, 7, 8].includes(m % 12)) continue;
        let ok = !st.k || !!vox[idx(nx, st.y, nz)];
        for (const o of [-1, 0, 1]) if (P.T(x + (dx ? 0 : o), z + (dx ? o : 0)) === DOOR) ok = false;
        for (let y = y1; y <= yTop && ok; y++) { const v = vox[idx(x, y, z)]; if (!v || (pal[v].flags & 1) || [-1, 0, 1].some(o => !airAt(nx + (dx ? 0 : o), y, nz + (dx ? o : 0)))) ok = false; }
        if (ok) cells.push([nx, nz]);
      }
      for (const [x, z] of cells) { if (!st.k && !vox[idx(x, st.y, z)]) setAbs(x, st.y, z, fill); for (let y = y1; y <= yTop; y++) setAbs(x, y, z, y === yTop ? cap : fill); }
    }
  }

  // A landing platform (pyramid phase 7): the top floor's flat roof as a landing pad: a ring in the accent block, a
  // cross in the middle and a lamp near each corner in the light bar block, and a ladder up to it from the top floor,
  // on a free-standing pillar, through an opening in the roof.
  function landingPlatform() {
    const st = storeys[N - 1], P = plans[N - 1], ceil = st.y + topH({}) + 1;
    let x0 = W, x1 = 0, z0 = L, z1 = 0;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (P.T(x, z) !== OUT) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const bar = noLights ? role('accent') : ref(palette.bar || palette.accent), R = Math.min(x1 - x0, z1 - z0) / 2 - 3;
    for (let z = z0 + 1; z < z1; z++) for (let x = x0 + 1; x < x1; x++) {
      const v = vox[idx(x, ceil, z)], dx = Math.abs(x - (x0 + x1) / 2), dz = Math.abs(z - (z0 + z1) / 2);
      if (!v || emits(v) || pal[v].shape != null || (pal[v].flags & 1) || !airAt(x, ceil + 1, z)) continue;
      const corner = Math.min(x - x0, x1 - x) === 2 && Math.min(z - z0, z1 - z) === 2;
      const cross = Math.min(dx, dz) < 1 && Math.max(dx, dz) < 3;
      if (corner || cross) setAbs(x, ceil, z, bar);
      else if (Math.abs(Math.hypot(dx, dz) - R) < 0.55) setAbs(x, ceil, z, role('accent'));
    }
    const occ = used.get(st.y), full = (x, y, z) => { const v = vox[idx(x, y, z)]; return !!v && !pal[v].fixed && pal[v].shape == null; };
    // (trim along the walls may stand where the pillar goes, but not the ladder)
    const clear = (x, z, id, trim = false) => {
      if (P.T(x, z) !== FLOOR || P.SID(x, z) !== id || occ?.[at(x, z)] || !full(x, st.y, z) || !full(x, ceil, z)) return false;
      for (let y = st.y + 1; y < ceil; y++) { const v = vox[idx(x, y, z)]; if (v && !(trim && pal[v].shape != null)) return false; }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === DOOR || P.T(x + dx, z + dz) === VOID) return false;
      return !pads.some(p => p.k === N - 1 && x >= p.x - 1 && x <= p.x + p.w && z >= p.z - 1 && z <= p.z + p.l);
    };
    const live = P.spaces.filter(s => s.area > 0 && s.box).sort((a, b) => (b.kind === 'hub') - (a.kind === 'hub') || (a.kind === 'corridor') - (b.kind === 'corridor') || b.area - a.area);
    // against a straight wall where there is one; else (in a round room, say) standing free, near the edge of the room
    for (const free of [false, true]) for (const sp of live) for (let z = sp.box.z0; z <= sp.box.z1; z++) for (let x = sp.box.x0; x <= sp.box.x1; x++) {
      if (!clear(x, z, sp.id, !free) || (pal[vox[idx(x, ceil, z)]].flags & 1)) continue;
      for (const [dx, dz, meta] of [[0, 1, 2], [0, -1, 3], [1, 0, 4], [-1, 0, 5]]) {
        // the pillar at (x, z) against a wall, the ladder on its far side, and a foothold in front of that
        const lx = x - dx, lz = z - dz;
        // (along a straight wall, clear of the trim's corners)
        if (!free && [-2, -1, 1, 2].some(o => P.T(x + (dz ? o : 0), z + (dx ? o : 0)) !== FLOOR || P.T(x + dx + (dz ? o : 0), z + dz + (dx ? o : 0)) !== WALL)) continue;
        if ((free ? P.T(x + dx, z + dz) !== FLOOR : P.T(x + dx, z + dz) !== WALL) || !clear(lx, lz, sp.id) || P.T(lx - dx, lz - dz) !== FLOOR || !airAt(lx - dx, st.y + 1, lz - dz) || !airAt(lx, ceil + 1, lz)) continue;
        const lv = ref({ id: 'minecraft:ladder', meta, label: 'Ladder', color: '8a6a3e', flags: 1 | 4 });
        pal[lv].fixed = true;
        for (let y = st.y + 1; y < ceil; y++) setAbs(x, y, z, role('pillar', sp.id));
        if (emits(vox[idx(x, ceil, z)])) setAbs(x, ceil, z, role('ceiling', sp.id));
        for (let y = st.y + 1; y <= ceil; y++) setAbs(lx, y, lz, lv);
        return;
      }
    }
    warnings.push('The top floor had no room for a ladder up to the landing platform.');
  }

  // Glowing ridge lines (any style, pyramid phase 6): the neon trim on the outside. Each outside corner of a
  // building (where two straight outside walls meet; not the steps of a round or eight-sided room's wall) is
  // glowbrushed from its floor to its top, and so is the top block of every outside wall (the roof edge, the
  // parapet or the merlons), wherever nothing is built over it. Glass, lamps and shapes with no glowing
  // version keep their block.
  function ridgeLines() {
    const glowOf = v => {
      const p = pal[v];
      if (!p || p.glow || p.light || (p.shape == null && (p.flags & 1)) || p.id === 'minecraft:water') return v;
      return p.shape == null ? ref({ ...p, glow: true, label: `Glowing ${p.label || p.id}` }) : ref({ ...p, glow: true }, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut });
    };
    const lit = new Uint8Array(W * L * H);
    const glowAt = (x, y, z) => { const i = idx(x, y, z); if (!lit[i] && vox[i]) { vox[i] = glowOf(vox[i]); lit[i] = 1; } };
    const curvy = (P, x, z) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const s = P.SID(x + dx, z + dz); if (s >= 0 && P.spaces[s] && (P.spaces[s].round || P.spaces[s].shape === 'octagon')) return true; } return false; };
    const colTop = (x, z, y0) => { let y = H - 1; while (y > y0 && !vox[idx(x, y, z)]) y--; return y; };
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      let kTop = -1;
      for (let k = 0; k < N; k++) if (plans[k].T(x, z) !== OUT) kTop = k;
      if (kTop < 0) continue;
      for (let k = 0; k <= kTop; k++) {
        const P = plans[k], t = P.T(x, z);
        if (t !== WALL) continue;
        const outs = D4.filter(([, dx, dz]) => !inb(x + dx, z + dz) || P.T(x + dx, z + dz) === OUT).map(([d]) => d);
        const y0 = storeys[k].y, y1 = k < kTop ? storeys[k + 1].y - 1 : colTop(x, z, y0);
        // an outside corner: two outside sides at right angles
        if (outs.length === 2 && OPP[outs[0]] !== outs[1] && !curvy(P, x, z)) for (let y = y0; y <= y1; y++) glowAt(x, y, z);
        // the top of an outside wall with nothing over it
        if (k === kTop && outs.length) glowAt(x, y1, z);
      }
    }
  }

  // Roof combs (any style, pyramid phase 6): on the flat roof of each building's core room (or its largest rooms,
  // without one), on the highest floor it reaches with nothing built over it, a pierced crest along the room's
  // longer side, as on a temple: three tiers, each narrower than the one below, every other block of each tier's
  // middle course left open, each tier's top course glowing. Over a room an even number of blocks across, the
  // crest is two blocks thick, so a mirrored plan stays mirrored. Not over round rooms or pyramid roofs.
  function roofCombs() {
    const district = lays.some(l => l.spaces.some(s => s.bld != null));
    const flat = sp => sp.box && sp.area > 0 && !sp.round && !pyr(sp) && !pointed(sp) && sp.kind !== 'corridor' && !sp.temple && !(PT && PT !== 'flat' && inPB(sp.box.x0, sp.box.z0));
    const done = new Set();
    let made = 0;
    for (let k = N - 1; k >= 0; k--) {
      const P = plans[k], groups = new Map();
      for (const sp of P.spaces) if (sp.box && sp.area > 0 && sp.kind !== 'corridor') {
        const g = district && sp.bld != null ? `b${sp.bld}` : district ? `s${sp.id}` : 'all';
        if (!groups.has(g)) groups.set(g, []);
        groups.get(g).push(sp);
      }
      for (const [g, list] of groups) {
        if (done.has(g)) continue;
        done.add(g);
        // (each core room, or without one every room as big as the largest, so mirror images both get one)
        const hubs = list.filter(s => s.kind === 'hub'), top = Math.max(...list.map(s => s.area));
        for (const sp of hubs.length ? hubs : list.filter(s => s.area === top)) {
        if (!flat(sp)) continue;
        const b = sp.box;
        // nothing built over the room
        let over = false;
        for (let kk = k + 1; kk < N && !over; kk++) for (let z = b.z0; z <= b.z1 && !over; z++) for (let x = b.x0; x <= b.x1; x++) if (plans[kk].T(x, z) !== OUT) { over = true; break; }
        if (over) continue;
        const alongX = b.x1 - b.x0 >= b.z1 - b.z0;
        const a0 = alongX ? b.x0 : b.z0, a1 = alongX ? b.x1 : b.z1, c0 = alongX ? b.z0 : b.x0, c1 = alongX ? b.z1 : b.x1;
        if (a1 - a0 < 6 || c1 - c0 < 2) continue;
        if (combOn(k, b, alongX)) made++;
        }
      }
    }
    if (!made) warnings.push('No building had a flat roof over its core or largest room for a roof comb (round rooms and pyramid roofs get none).');
  }

  // A roof comb on the flat roof over the box b of floor k, along the middle of it: three tiers, each narrower than the
  // one below, with openings through them, each tier's top course glowing. From 24 blocks long it grows with the room:
  // taller tiers (combTier), openings 2 wide, the tiers stepped in depth too, and clear of the roof's ends. Over a room an
  // even number of blocks deep it is a block thicker, so a mirrored plan stays mirrored. Returns false where it does not fit.
  function combOn(k, b, alongX) {
    const wallB = role('wall'), cap = noLights ? wallB : ref(palette.bar || palette.wall), floorY = storeys[k].y;
    const a0 = alongX ? b.x0 : b.z0, a1 = alongX ? b.x1 : b.z1, c0 = alongX ? b.z0 : b.x0, c1 = alongX ? b.z1 : b.x1, long = a1 - a0 + 1;
    const big = long >= 24 && c1 - c0 >= 12, th = big ? combTier(long) : 3, end = big ? Math.round(long * 0.16) : 1, step = big ? Math.round(long * 0.07) : 2;
    const lo = (c0 + c1) >> 1, hi = (c0 + c1 + 1) >> 1, thick = t => big ? 2 - t : 0;
    const xz = (a, c) => alongX ? [a, c] : [c, a];
    const roofAt = (a, c) => { const [x, z] = xz(a, c); let y = H - 1; while (y > floorY && !vox[idx(x, y, z)]) y--; return y; };
    let y0 = 0;
    for (let c = lo - thick(0); c <= hi + thick(0); c++) for (let a = a0 + end; a <= a1 - end; a++) y0 = Math.max(y0, roofAt(a, c));
    if (y0 + 4 >= H) return false;
    // (each column of its lowest tier runs down to whatever roof is under it)
    for (let c = lo - thick(0); c <= hi + thick(0); c++) for (let a = a0 + end; a <= a1 - end; a++) { const [x, z] = xz(a, c); for (let y = roofAt(a, c) + 1; y <= y0; y++) setAbs(x, y, z, wallB); }
    for (let t = 0; t < 3; t++) {
      const p0 = a0 + end + step * t, p1 = a1 - end - step * t, ya = y0 + 1 + th * t;
      if (p1 - p0 < 2 || ya + th - 1 >= H) break;
      for (let c = lo - thick(t); c <= hi + thick(t); c++) for (let a = p0; a <= p1; a++) for (let y = ya; y < ya + th; y++) {
        const [x, z] = xz(a, c), e = Math.min(a - p0, p1 - a), mid = y > ya && y < ya + th - 1;     // (openings mirrored about the middle)
        const hole = mid && p1 - p0 >= 4 && (big ? e > 1 && (e - 2) % 4 < 2 : e % 2 === 1);
        setAbs(x, y, z, hole ? 0 : y === ya + th - 1 ? cap : wallB);
      }
    }
    return true;
  }

  // A temple's roof comb (pyramid phase 4): along the middle of the temple room's roof, east to west.
  function roofComb() {
    const sp = plans[N - 1].spaces.find(s => s.kind === 'hub' && s.area);
    if (sp) combOn(N - 1, sp.box, true);
  }

  // A Nubian pyramid's chapel (pyramid phase 7): built out from the ground floor's doorway on the front (and on its
  // mirror images): a room 5 deep and 2 wider than the doorway, under a flat roof, and across its front a pylon, two
  // broad towers 2 deep taller than the roof with the gate between them, a lamp in the face of each.
  function pylonChapels() {
    const ents = pyrEnts(), sides = chapelSides(cfg), done = [];
    for (const s of sides) { const e = ents.find(f => f.side === s); if (e) done.push(e); }
    if (!done.length && ents.length) done.push(ents[0]);
    if (!done.length) warnings.push('The ground floor has no outside doorway, so the pyramid has no chapel.');
    for (const e of done) {
      const [ox, oz] = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
      const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts), [wx, wz] = e.cells[0], y0 = storeys[0].y;
      const cell = (t, j) => [tx ? t : wx + ox * j, tz ? t : wz + oz * j];
      const dh = Math.max(2, Math.min(cfg.doorH | 0 || 7, lowH - 1)), yR = y0 + dh + 1;
      let ok = true;
      for (let j = 1; j <= 7; j++) for (let t = t0 - 4; t <= t1 + 4; t++) { const [x, z] = cell(t, j); if (!inb(x, z) || plans[0].T(x, z) !== OUT) ok = false; }
      if (!ok) { warnings.push('There is no room in front of the pyramid for its chapel.'); continue; }
      const wallB = role('wall'), base = role('base'), frame = role('frame'), lamp = noLights ? wallB : role('light');
      for (let j = 1; j <= 7; j++) for (let t = t0 - 4; t <= t1 + 4; t++) {
        const [x, z] = cell(t, j), off = t < t0 ? t0 - t : t > t1 ? t - t1 : 0, tower = j > 5;
        if (!tower && off > 2) continue;
        const wall = tower ? off > 0 : off === 2;
        setAbs(x, y0, z, wall ? base : role('floor'));
        for (let y = y0 + 1; y <= yR + 4; y++) setAbs(x, y, z, 0);
        if (tower) {
          for (let y = y0 + 1; y <= (wall ? yR + 3 : yR + 1); y++) if (wall || y >= yR) setAbs(x, y, z, y === yR + 3 || !wall ? frame : off === 1 || off === 4 ? base : wallB);
          if (wall && j === 7 && (off === 2 || off === 3)) setAbs(x, y0 + Math.min(4, dh), z, off === 2 ? lamp : wallB);
        } else {
          for (let y = y0 + 1; y < yR; y++) if (wall) setAbs(x, y, z, j === 3 && y === y0 + 2 ? lamp : wallB);
          setAbs(x, yR, z, wall ? frame : !noLights && j === 3 && Math.abs(2 * t - t0 - t1) <= 1 ? role('light') : role('ceiling'));
        }
      }
    }
  }

  // A tomb-world pyramid's portal (pyramid phase 7): a frame 4 deep built out from the ground floor's doorway on the
  // front (and on its mirror images), its opening as wide as the doorway at the wall and a block wider and higher
  // at each step outwards, so the doorway stands deep in it. A glowing channel runs round the outer edge, and a
  // horn rises 3 above the frame on either side.
  function portals() {
    const ents = pyrEnts(), done = chapelSides(cfg).map(s => ents.find(f => f.side === s)).filter(Boolean);
    if (!done.length && ents.length) done.push(ents[0]);
    if (!done.length) warnings.push('The ground floor has no outside doorway, so the pyramid has no portal.');
    for (const e of done) {
      const [ox, oz] = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
      const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts), [wx, wz] = e.cells[0], y0 = storeys[0].y;
      const cell = (t, j) => [tx ? t : wx + ox * j, tz ? t : wz + oz * j];
      const dh = Math.max(2, Math.min(cfg.doorH | 0 || 7, lowH - 1)), roof = y0 + dh + 4;
      let ok = true;
      for (let j = 1; j <= 4; j++) for (let t = t0 - 5; t <= t1 + 5; t++) { const [x, z] = cell(t, j); if (!inb(x, z) || plans[0].T(x, z) !== OUT) ok = false; }
      if (!ok) { warnings.push('There is no room in front of the pyramid for its portal.'); continue; }
      const body = role('base'), glow = noLights ? body : role('bar');
      for (let j = 1; j <= 4; j++) for (let t = t0 - 5; t <= t1 + 5; t++) {
        const [x, z] = cell(t, j), off = t < t0 ? t0 - t : t > t1 ? t - t1 : 0, wide = j - 1, high = y0 + dh + Math.min(2, j - 1);
        const open = off <= wide, horn = off >= 4;
        setAbs(x, y0, z, open ? role('floor') : body);
        const top = j === 1 ? Math.min(roof, y0 + lowH + 1) : horn && j < 4 ? roof + 3 : roof;
        for (let y = y0 + 1; y <= roof + 3; y++) {
          if (open && y <= high) setAbs(x, y, z, 0);
          else if (y <= top) setAbs(x, y, z, j === 4 && (off === 4 && y < roof || y === high + 1 && off < 4) || horn && y === top && top > roof ? glow : body);
        }
      }
    }
  }

  // Its corner fins (pyramid phase 7): on each corner of the ground floor a blade in the base block, reaching 3 out
  // on the diagonal and stepping down outwards from above the walls, with a glowing edge.
  function cornerFins() {
    const y0 = storeys[0].y, body = role('base'), glow = noLights ? body : role('bar'), h = [0, lowH + 5, lowH + 2, Math.max(2, lowH - 2)];
    for (const [x0, sx] of [[PB.x0, -1], [PB.x1, 1]]) for (const [z0, sz] of [[PB.z0, -1], [PB.z1, 1]]) {
      const cells = [];
      for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) if (a + b && Math.abs(a - b) <= 1) cells.push([x0 + sx * a, z0 + sz * b, Math.max(a, b), a === b]);
      if (cells.some(([x, z]) => !inb(x, z) || plans[0].T(x, z) !== OUT || !airAt(x, y0 + 1, z))) continue;
      for (const [x, z, d, edge] of cells) for (let y = y0; y <= y0 + h[d]; y++) setAbs(x, y, z, edge && y > y0 + (h[d + 1] || 0) ? glow : body);
      // (the corner it grows from is square, whatever was cut from it)
      for (let y = y0 + 1; y <= y0 + lowH + 1; y++) { const v = vox[idx(x0, y, z0)]; if (v && pal[v].shape != null) setAbs(x0, y, z0, body); }
    }
  }

  // Decay (pyramid phase 7): from the seed, blocks of a pyramid's faces and of its outside walls swapped for the worn
  // block, in patches, and here and there a slope of the faces missing where a full block of the face stands under
  // it, so no hole opens. Never on anything walked on, a corner ridge or a glowing block. Returns the missing blocks.
  function decay() {
    const ax = symAxes(cfg, W, L) || [], gone = new Set();
    const fx = x => ax.includes('x') ? Math.min(x, W - 1 - x) : x, fz = z => ax.includes('z') ? Math.min(z, L - 1 - z) : z;
    const hash = (x, y, z, n) => { let v = Math.imul(cfg.seed | 0, 2654435761) ^ Math.imul(n, 0x27d4eb2f); for (const c of [x, y, z]) { v = Math.imul(v ^ c, 0x5bd1e995); v ^= v >>> 15; } return ((v ^ (v >>> 13)) >>> 0) % 1000; };
    const wear = (x, y, z) => hash(fx(x) >> 2, y >> 1, fz(z) >> 2, 1) < 260 ? 380 : 40;
    // (the first that differs from the block it replaces)
    const picks = ['worn', 'pillar', 'frame', 'wall'].map(n => roleBlock(n)).filter(Boolean);
    const old = i => { const p = pal[vox[i]], worn = picks.find(b => matKey(b) !== matKey(p)) || picks[0]; vox[i] = p.shape == null ? ref(worn) : ref(worn, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut }); };
    const plain = p => p && !p.glow && !p.light && (p.shape != null || (!p.fixed && !(p.flags & 1)));
    const caseK = matKey(palette.spire || palette.slope || palette.base), wallK = matKey(palette.wall);
    for (const i of faceCells) {
      const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0, p = pal[vox[i]];
      if (!plain(p) || matKey(p) !== caseK) continue;
      const lower = pal[vox[i - W * L]], r = hash(fx(x), y, fz(z), 2), w = wear(x, y, z);
      if (p.shape != null && r < w / 6 && lower && lower.shape == null && matKey(lower) === caseK && faceCells.has(i - W * L)) { vox[i] = 0; gone.add(i); }
      else if (r < w) old(i);
    }
    for (const st of storeys) {
      if (shell && st.k > 0 && st.k <= KF) continue;   // (under the faces)
      const P = plans[st.k];
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        if (P.T(x, z) !== WALL || !inPB(x, z) || !D4.some(([, dx, dz]) => P.T(x + dx, z + dz) === OUT)) continue;
        for (let y = st.y + 1; y <= st.y + (st.top ? maxTop : lowH); y++) {
          const i = idx(x, y, z), p = pal[vox[i]];
          if (plain(p) && p.shape == null && matKey(p) === wallK && hash(fx(x), y, fz(z), 3) < wear(x, y, z)) old(i);
        }
      }
    }
    return gone;
  }

  // An entrance passage: 3 deep out from the ground floor's south doorway (or its first outside doorway), as wide as it, with a wall either
  // side, a corbelled roof (each course stepping in on upside-down stairs, closed by a capstone course) and,
  // two plug blocks hung half-lowered in it, across its first and
  // last cells (blocks of the pillar block hung from the roof). A lamp in each wall halfway along.
  function entrancePassage() {
    const ents = pyrEnts(), e = ents.find(f => f.side === 'S') || ents[0];
    if (!e) { warnings.push('The ground floor has no outside doorway, so it has no entrance passage.'); return; }
    const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }, [ox, oz] = OUTV[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
    const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts), w = t1 - t0 + 1;
    const [wx, wz] = e.cells[0], y0 = storeys[0].y;
    const cell = (t, j) => [tx ? t : wx + ox * j, tz ? t : wz + oz * j];   // t along the wall, j out from it
    const dh = Math.max(2, Math.min(cfg.doorH | 0 || 7, lowH - 1));
    for (let j = 1; j <= 3; j++) for (const t of [t0 - 1, t1 + 1]) { const [x, z] = cell(t, j); if (!inb(x, z) || plans[0].T(x, z) !== OUT) return; }
    const wallB = role('wall'), base = role('base'), plug = role('pillar'), lamp = noLights ? wallB : role('light');
    const lowSide = tx ? 'W' : 'N', highSide = tx ? 'E' : 'S';
    for (let j = 1; j <= 3; j++) for (let t = t0 - 1; t <= t1 + 1; t++) {
      const [x, z] = cell(t, j), side = t < t0 || t > t1, u = t - t0, m = Math.min(u, w - 1 - u);
      setAbs(x, y0, z, side ? base : role('floor'));
      for (let y = y0 + 1; y <= y0 + dh; y++) setAbs(x, y, z, side ? (j === 2 && y === y0 + 2 ? lamp : wallB) : 0);
      if (!side && j !== 2) setAbs(x, y0 + dh, z, plug);
      // the corbelled roof: course c (from 1) overhangs one more on each side; the middle closes it
      let c = 1;
      for (; c <= Math.ceil(w / 2); c++) {
        const y = y0 + dh + c;
        if (side || m < c - 1) setAbs(x, y, z, base);
        else if (m === c - 1) setAbs(x, y, z, u === w - 1 - u ? base : stairRef(ascOf(u < w - 1 - u ? lowSide : highSide), true));
      }
      setAbs(x, y0 + dh + c, z, base);
    }
  }

  // The Grand Gallery: in each floor, a flight 2 wide (3 on an odd width) up the middle of the passage from
  // an opening in the middle of the south wall, rising one a block towards the middle, out through the ceiling into the space under the
  // faces, where it comes up at an opening in the next floor's south wall (a true pyramid's floors stand in by their
  // height, so the stair runs straight on). Railed round where it comes through the floor above. A floor
  // whose passage is not clear for it is passed by.
  function grandGallery() {
    let made = 0;
    const zS = southWall(), gx0 = W % 2 ? (W - 3) / 2 : W / 2 - 1, gx1 = W % 2 ? gx0 + 2 : gx0 + 1;
    const wallish = t => t === WALL || t === DOOR;
    for (let k = 0; k < N - 1; k++) {
      const P = plans[k], Q = plans[k + 1], st = storeys[k], zD = zS - k * rise, ceil = st.y + lowH + 1;
      // its own openings, 3 high, in the middle of this floor's south wall and the next floor's
      let ok = true;
      for (let x = gx0; x <= gx1; x++) if (!wallish(P.T(x, zD)) || !wallish(Q.T(x, zD - rise)) || Q.T(x, zD - rise - 1) !== FLOOR) ok = false;
      for (let i = 1; i < rise && ok; i++) for (let x = gx0; x <= gx1; x++) {
        const z = zD - i;
        if (P.T(x, z) !== FLOOR) ok = false;
        for (let y = st.y + 1; y < ceil && ok; y++) { const v = vox[idx(x, y, z)]; if (v && pal[v].fixed && pal[v].shape == null) ok = false; }   // another stair or ladder
      }
      if (!ok) continue;
      const step = stairRef(ascOf('N'), false), rail = ref(palette.rail || palette.glass), hole = [], cleared = [];
      for (let x = gx0; x <= gx1; x++) for (let i = 1; i <= 3; i++) { setAbs(x, st.y + i, zD, 0); setAbs(x, storeys[k + 1].y + i, zD - rise, 0); }
      for (let i = 1; i < rise; i++) for (let x = gx0; x <= gx1; x++) {
        const z = zD - i, y = st.y + i;
        for (let yy = st.y + 1; yy < y; yy++) setAbs(x, yy, z, role('wall'));
        setAbs(x, y, z, step); steps.push(idx(x, y, z));
        for (let yy = y + 1; yy <= y + 3; yy++) { if (yy === ceil && vox[idx(x, yy, z)]) hole.push([x, z]); if (vox[idx(x, yy, z)]) cleared.push([x, yy, z]); setAbs(x, yy, z, 0); }
      }
      // rails round the opening in the floor above
      const inHole = new Set(hole.map(([x, z]) => at(x, z)));
      for (const [x, z] of hole) for (const [, dx, dz] of D4) {
        const nx = x + dx, nz = z + dz;
        if (!inb(nx, nz) || inHole.has(at(nx, nz)) || dz < 0) continue;
        if (vox[idx(nx, ceil, nz)] && airAt(nx, ceil + 1, nz) && plans[k + 1].T(nx, nz) === OUT) setAbs(nx, ceil + 1, nz, rail);
      }
      // a trim or slope the headroom cut short becomes a plain block
      const Pv = (x, y, z) => { if (!inb(x, z) || y < 0 || y >= H) return null; const v = vox[idx(x, y, z)]; return v ? pal[v] : null; };
      for (const [x, y, z] of cleared) for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]) {
        const nx = x - d[0], ny = y - d[1], nz = z - d[2], p = Pv(nx, ny, nz);
        if (p && p.shape != null && faceSeam(Pv, nx, ny, nz, d)) setAbs(nx, ny, nz, role('base'));
      }
      made++;
    }
    if (made < N - 1) warnings.push(`The Grand Gallery fits ${made ? `only ${made} of the ${N - 1} flights` : 'none of its flights'}: it needs open floor (a passage) running in from the middle of each floor's south wall, clear of other stairs.`);
  }

  // Corbelled passages: along the walls of each passage, the course below the ceiling is a row of upside-down
  // stairs, and the course at the ceiling a row of blocks with a row of upside-down stairs beside them, so the
  // top of the passage steps in twice. Only into open air under a ceiling.
  function corbels(st) {
    const P = plans[st.k], base = role('base');
    const wallish = t => t === WALL || t === DOOR || t === OUT;
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      const s = P.SID(x, z);
      if (P.T(x, z) !== FLOOR || s < 0 || P.spaces[s].kind !== 'corridor') continue;
      const ceil = st.y + clearH(st, P.spaces[s]) + 1;
      // (under a ceiling 3 high the corbels would be in the way of your head: the passage keeps its square top)
      if (!vox[idx(x, ceil, z)] || clearH(st, P.spaces[s]) < 4) continue;
      let stair = false;     // over a flight (the Grand Gallery's): its headroom stays clear
      for (let y = st.y + 1; y < ceil; y++) { const v = vox[idx(x, y, z)]; if (v && pal[v].fixed && pal[v].shape == null) stair = true; }
      if (stair) continue;
      const walls = D4.filter(([, dx, dz]) => wallish(P.T(x + dx, z + dz))).map(([d]) => d);
      const second = D4.filter(([d, dx, dz]) => !walls.length && P.T(x + dx, z + dz) === FLOOR && wallish(P.T(x + 2 * dx, z + 2 * dz))).map(([d]) => d);
      const put = (y, v) => { if (airAt(x, y, z)) setAbs(x, y, z, v); };
      if (walls.length === 1) { put(ceil - 2, stairRef(ascOf(walls[0]), true)); put(ceil - 1, base); }
      else if (walls.length > 1 && !(walls.length === 2 && OPP[walls[0]] === walls[1])) { put(ceil - 2, base); put(ceil - 1, base); }
      else if (second.length === 1) put(ceil - 1, stairRef(ascOf(second[0]), true));
    }
  }

  // Niches: a lamp in the passage walls at eye height under a frame block, every 4 blocks along a straight
  // wall (counted from the middle, so a mirrored plan stays mirrored), never beside a doorway.
  // Anywhere else (plain), only into plain wall: the lamp one higher, clear of an accent band, never in a
  // window, a light bar or a band.
  function niches(st, plain = false) {
    if (noLights) return;
    const P = plans[st.k], lamp = role('light'), frame = role('frame');
    const walls = plain ? new Set(P.spaces.map(s => role('wall', s.id)).concat(role('wall'))) : null;
    const even = (t, M) => Math.abs(2 * t - (M - 1)) % 8 === (M - 1) % 2;
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      if (P.T(x, z) !== WALL) continue;
      const pass = D4.find(([, dx, dz]) => { const s = P.SID(x + dx, z + dz); return P.T(x + dx, z + dz) === FLOOR && s >= 0 && P.spaces[s].kind === 'corridor'; });
      if (!pass) continue;
      const alongX = !pass[1];          // the passage lies north or south of the wall: the wall runs along x
      if (alongX ? !(P.T(x - 1, z) === WALL && P.T(x + 1, z) === WALL) : !(P.T(x, z - 1) === WALL && P.T(x, z + 1) === WALL)) continue;
      let door = false;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === DOOR) door = true;
      if (door || !(alongX ? even(x, W) : even(z, L))) continue;
      const y = st.y + (plain ? 3 : 2);
      if (!vox[idx(x, y, z)] || pal[vox[idx(x, y, z)]].shape != null) continue;
      if (plain && (!walls.has(vox[idx(x, y, z)]) || !walls.has(vox[idx(x, y + 1, z)]) || clearH(st, P.spaces[P.SID(x + pass[1], z + pass[2])]) < 5)) continue;
      setAbs(x, y, z, lamp); setAbs(x, y + 1, z, frame); note('niche', x, y, z, { dx: pass[1], dz: pass[2], r: P.SID(x + pass[1], z + pass[2]) });
    }
  }

  // False doors: in the middle of each chamber's outside wall (a straight run of 7 or more), a framed panel
  // 3 wide (4 on an even run) and 4 high: frame blocks round an accent panel.
  function falseDoors(st) {
    const P = plans[st.k];
    if (lowH < 5) return;
    for (const sp of P.spaces) {
      if (!sp.area || sp.kind !== 'room') continue;
      for (const [side, dx, dz] of D4) {
        // wall cells with this room inside and nothing (OUT) outside, on the side facing out
        const cells = [];
        for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++)
          if (P.T(x, z) === WALL && P.T(x - dx, z - dz) === FLOOR && P.SID(x - dx, z - dz) === sp.id && P.T(x + dx, z + dz) === OUT) cells.push([x, z]);
        if (cells.length < 7) continue;
        const ts = cells.map(([x, z]) => dx ? z : x).sort((p, q) => p - q);
        if (ts[ts.length - 1] - ts[0] + 1 !== ts.length) continue;      // one straight run
        const w = ts.length % 2 ? 3 : 4, t0 = ts[0] + ((ts.length - w) >> 1), line = dx ? cells[0][0] : cells[0][1];
        for (let t = t0; t < t0 + w; t++) {
          const [x, z] = dx ? [line, t] : [t, line], edge = t === t0 || t === t0 + w - 1;
          for (let y = st.y + 1; y <= st.y + 4; y++) setAbs(x, y, z, edge || y === st.y + 4 ? role('frame', sp.id) : role('accent', sp.id));
        }
        void side;
      }
    }
  }

  // A hidden chamber under the core of the ground floor: floored, walled and lit, its ceiling the ground
  // floor's floor; returns its cells (for the stairs down), with .core the core's id
  function hiddenChamber() {
    const P0 = plans[0], live = P0.spaces.filter(s => s.area > 0 && s.kind !== 'corridor');
    const core = live.find(s => s.kind === 'hub') || live.sort((a, b) => b.area - a.area)[0];
    if (!core) return null;
    const sub = new Uint8Array(W * L);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (P0.T(x, z) === FLOOR && P0.SID(x, z) === core.id) sub[at(x, z)] = 1;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const i = at(x, z);
      if (sub[i]) { setAbs(x, 0, z, !noLights && onGrid(x, z) ? role('light') : role('floor', core.id)); continue; }
      let near = false;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (inb(x + dx, z + dz) && sub[at(x + dx, z + dz)]) near = true;
      if (near) for (let y = 0; y < F; y++) setAbs(x, y, z, role('subWall'));
    }
    sub.core = core.id;
    return sub;
  }

  // Shafts: from the middle of the top floor's north and south walls (both middle cells on an even width), a
  // channel at 3 above the floor out to the face, lined in the face block above and below and on its sides;
  // a lamp where it leaves the wall and a glowing face block where it comes out.
  function shafts() {
    const st = storeys[N - 1], P = plans[N - 1], y = st.y + 4, caseB = palette.spire || palette.slope || palette.base;
    const xs = W % 2 ? [(W - 1) / 2] : [W / 2 - 1, W / 2];
    for (const dz of [-1, 1]) for (const x of xs) {
      let z = dz > 0 ? L - 1 : 0;
      while (z > 0 && z < L - 1 && P.T(x, z) === OUT) z -= dz;
      if (P.T(x, z) !== WALL && P.T(x, z) !== DOOR || airAt(x, y, z)) continue;      // (nor over a doorway as high as that)
      if (!noLights) setAbs(x, y, z, role('light'));
      for (z += dz; inb(x, z) && airAt(x, y, z); z += dz) {
        for (const [ox, oy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (!xs.includes(x + ox) || oy) if (airAt(x + ox, y + oy, z)) setAbs(x + ox, y + oy, z, ref(caseB));
      }
      const v = inb(x, z) ? vox[idx(x, y, z)] : 0;
      if (v && pal[v].shape != null && !noLights) {
        const p = pal[v];
        setAbs(x, y, z, ref({ ...caseB, glow: true }, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut }));
      }
    }
  }

  // Relieving chambers: over the top floor's core, under the faces, three low gaps between three beams of the
  // pillar block, walled round, under a pent roof (slopes leaning in from the east and west to a ridge;
  // stepped without shapes) over solid fill. Built a course at a time while the course clears the faces.
  function relieving() {
    const st = storeys[N - 1], P = plans[N - 1], live = P.spaces.filter(s => s.area > 0 && s.kind !== 'corridor');
    const core = live.find(s => s.kind === 'hub') || live.sort((a, b) => b.area - a.area)[0];
    if (!core) return;
    const b = core.box, yr = st.y + lowH + 1, beam = role('pillar'), wallB = role('wall'), roofB = palette.base;
    const inside = (x, z) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
    // air there, under the faces (a block somewhere above it): nothing of it shows outside
    const hid = (x, y, z) => { if (!airAt(x, y, z)) return false; for (let yy = y + 1; yy < H; yy++) if (vox[idx(x, yy, z)]) return true; return false; };
    const clear = y => { for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) if (!hid(x, y, z)) return false; return true; };
    let y = yr + 1;
    for (let c = 0; c < 3 && clear(y) && clear(y + 1); c++, y += 2) {
      for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
        if (!inside(x, z)) setAbs(x, y, z, wallB);
        setAbs(x, y + 1, z, beam);
      }
    }
    const half = Math.ceil((b.x1 - b.x0 + 3) / 2);
    for (let j = 0; j < half; j++) {
      const yy = y + j, xa = b.x0 - 1 + j, xb = b.x1 + 1 - j;
      let ok = true;
      for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (const x of new Set([xa, xb])) if (!hid(x, yy, z)) ok = false;
      if (!ok) break;
      for (let z = b.z0 - 1; z <= b.z1 + 1; z++) {
        if (xa === xb) setAbs(xa, yy, z, ref(roofB));
        else {
          setAbs(xa, yy, z, AC ? ref(roofB, { ...wedgeUp('E'), cut: 'base' }) : ref(roofB)); setAbs(xb, yy, z, AC ? ref(roofB, { ...wedgeUp('W'), cut: 'base' }) : ref(roofB));
          for (let x = xa + 1; x < xb; x++) setAbs(x, yy, z, ref(roofB));
        }
      }
    }
  }

  // ------------------------------------------------ tombs (tomb phase 3)
  // the air dug out below the ground that the earth round a tomb leaves open (besides its levels): the way back,
  // the wells
  function keepAir(x, y, z) { if (keep) keep.add(idx(x, y, z)); }

  // Stairs between a tomb's levels: a flight in each level's stair hall up to the level above (descending
  // corridors: that level's stairwell; stair halls: its stair hall; the top level: the building on the surface),
  // or a spiral there, or a ladder
  function tombStairs() {
    for (let k = 0; k < N - 1; k++) {
      curAcc = accs[k];
      const sp = plans[k].spaces.find(s => s.tombStair && s.area);
      const y = storeys[k].y, n = storeys[k + 1].y - y;
      // (the earth over the first level, under the building's floor, round the stairwell up to it)
      if (k === N - 2) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (plans[k].type[at(x, z)] !== OUT && plans[k + 1].type[at(x, z)] !== OUT) for (let yy = y + lowH + 2; yy < y + n; yy++) if (!vox[idx(x, yy, z)]) setAbs(x, yy, z, role('subWall'));
      // (stair halls hold two flights, the one up and the one down: along the hall's long sides, so both fit)
      if (sp && tomb.hall && flight(y, n, plans[k], plans[k + 1], s2 => role('wall', s2.id), null, sp.id, tomb.horiz ? ['N', 'S'] : ['W', 'E'])) continue;
      if (sp && flight(y, n, plans[k], plans[k + 1], s2 => role('wall', s2.id), null, sp.id)) continue;
      if (sp && n === rise && spiral(y, n, plans[k], plans[k + 1], sp.id, `tomb${k}`)) continue;
      if (sp && ladder(y, n, plans[k], plans[k + 1], null, sp.id)) { ladders.push(k); warnings.push(`The stair hall on level ${N - 1 - k} had no space for stairs, so a ladder leads up from it.`); continue; }
      unjoined.push(k); warnings.push(`Level ${N - 1 - k} of the tomb has no way up to the level above.`);
    }
    curAcc = accs[0];
  }

  // Windows with the side of a stair, its railing, a pillar or anything else right behind them become plain wall again: the whole
  // window, and the one across a mirror line, so both sides still match.
  function closeWindows() {
    const cols = new Map(), key = (k, x, z) => k * W * L + at(x, z);
    for (const p of panesOut) { if (vox[idx(p.x, p.y, p.z)] !== p.glass) continue; const q = key(p.k, p.x, p.z); if (!cols.has(q)) cols.set(q, []); cols.get(q).push(p); }
    const solid = v => { const b = v && pal[v]; return !!b && b.shape == null && ![palette.glass, palette.window].some(r => r && r.id === b.id && (r.meta | 0) === (b.meta | 0)); };
    const work = [...cols].filter(([, c]) => c.some(p => D4.some(([, dx, dz]) => plans[p.k].T(p.x + dx, p.z + dz) === FLOOR && solid(vox[idx(p.x + dx, p.y, p.z + dz)])))).map(([q]) => q), gone = new Set();
    while (work.length) {
      const q = work.pop(), c = cols.get(q);
      if (!c || gone.has(q)) continue;
      gone.add(q);
      const { k, x, z } = c[0];
      for (const p of c) { setAbs(p.x, p.y, p.z, p.wall); mark(p.x, p.y, p.z, p.part, p.own); const i = idx(p.x, p.y + 1, p.z); if (thin.get(i)?.what === 'window head line') thin.delete(i); }
      // (the rest of a window more than one column wide, and its twins)
      for (const [, dx, dz] of D4) work.push(key(k, x + dx, z + dz));
      if (folds.includes('x')) work.push(key(k, W - 1 - x, z));
      if (folds.includes('z')) work.push(key(k, x, L - 1 - z));
    }
  }

  // Windows inside: in the walls between two rooms, between a room and a corridor, or both. They go between
  // the wall lights, 2 to 5 wide and 2 to 4 high, a few blocks from any doorway, where nothing stands against the wall on either side. A long
  // wall has every other one, from its middle out. Returns the cells of the glass, by index.
  function roomWindows(which) {
    const cells = new Set(), glass = palette.glass || palette.window;
    if (!glass) return cells;
    for (const st of storeys) {
      curAcc = accs[st.k];
      const P = plans[st.k], T = P.T, room = (x, z) => inb(x, z) && T(x, z) === FLOOR ? P.spaces[P.SID(x, z)] : null, bar = barSets[st.k];
      const open = s => !!s && s.area > 0 && !s.bridge && !s.stairTower && !/vault|treasur/i.test(s.name || '');
      for (const [ax, az] of [[1, 0], [0, 1]]) for (let c = 0; c < (ax ? L : W); c++) {
        const N = ax ? W : L, at2 = u => ax ? [u, c] : [c, u];
        // the two rooms this column of wall stands between
        const pair = u => {
          if (u < 0 || u >= N) return null;
          const [x, z] = at2(u); if (T(x, z) !== WALL) return null;
          const a = room(x + az, z + ax), b = room(x - az, z - ax);
          if (!open(a) || !open(b) || a === b) return null;
          const halls = (a.kind === 'corridor') + (b.kind === 'corridor');
          return halls > 1 || which === 'rooms' && halls || which === 'corridors' && !halls ? null : [a, b];
        };
        for (let u = 0; u < N; u++) {
          const two = pair(u); if (!two) continue;
          let n = 1; for (let q; (q = pair(u + n)) && q[0] === two[0] && q[1] === two[1];) n++;
          const hs = two.map(s => clearH(st, s)), h = Math.min(...hs), lo = h > 5 ? 3 : 2, hi = Math.min(lo + 3, h > 4 ? h - 2 : h - 1), walls = [two[0].id, two[1].id, null].map(s => role('wall', s));
          const fit = q => {
            const [x, z] = at2(q); if (bar[at(x, z)] === 1) return 0;
            for (let e = -4; e <= 4; e++) if (inb(...at2(q + e)) && T(...at2(q + e)) === DOOR) return 0;
            let y = lo; for (; y <= hi; y++) { const i = idx(x, st.y + y, z); if (!walls.includes(vox[i]) || thin.has(i) || vox[idx(x + az, st.y + y, z + ax)] || vox[idx(x - az, st.y + y, z - ax)]) break; }
            return y - lo;
          };
          const groups = [];
          for (let q = u; q < u + n; q++) { let m = 0, high = 9; while (q + m < u + n && fit(q + m) > 1) high = Math.min(high, fit(q + m++));
            if (!m) continue;
            // (all the way between two wall lights that are close; otherwise 4 or 5 wide in the middle, with wall round it)
            const lit = [q - 1, q + m].every(e => bar[at(...at2(e))] === 1), wide = Math.min(lit && m < 5 ? m : m - 2, 5 - (m + 1) % 2);
            if (wide > 1) groups.push({ q: q + (m - wide) / 2, m: wide, high, off: Math.abs(2 * q + m - 2 * u - n) });
            q += m;
          }
          const far = [...new Set(groups.map(g => g.off))].sort((a, b) => a - b);
          for (const g of groups) if (groups.length < 3 || far.indexOf(g.off) % 2 === 0) for (let i = 0; i < g.m; i++) for (let y = lo; y < lo + g.high; y++) { const [x, z] = at2(g.q + i); vox[idx(x, st.y + y, z)] = ref(glass); cells.add(idx(x, st.y + y, z)); }
          u += n - 1;
        }
      }
    }
    curAcc = accs[0];
    return cells;
  }

  // Pillared halls: free-standing pillars on a grid 4 apart, centred on the hall, 2 or more in from its walls,
  // never by a doorway, on a stair or machine pad, or under a light; the floor of the hall as before round them
  // Pillared halls: one row of pillars all round, a passage in from the walls and never before a doorway; the middle is left
  // open for whatever the room is used for
  function tombPillars(st) {
    const P = plans[st.k];
    for (const sp of P.spaces) {
      if (!sp.pillared || !sp.area) continue;
      const ceil = st.y + clearH(st, sp) + 1, arms = sp.rects?.length > 1 ? sp.rects : [sp.box];
      const fits = (x, z) => {
        if (P.T(x, z) !== FLOOR || P.SID(x, z) !== sp.id || onPad(st, x, z) || coffin.has(at(x, z) + W * L * st.k)) return false;
        for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const t = P.T(x + dx, z + dz); if (t === DOOR || (Math.abs(dx) < 2 && Math.abs(dz) < 2 && t !== FLOOR)) return false; }
        for (let y = st.y + 1; y < ceil; y++) if (vox[idx(x, y, z)]) return false;
        const over = vox[idx(x, ceil, z)];
        return !!over && !emits(over);
      };
      for (const b of arms) {
        const small = Math.min(b.x1 - b.x0, b.z1 - b.z0) + 1, step = small >= 20 ? 7 : 6, off0 = small >= 40 ? 4 : small >= 20 ? 3 : 2;
        // (the same from both ends, the last ones at the corners of the row)
        const line = (a0, a1, off) => { const span = a1 - a0 - 2 * off, n = Math.max(1, Math.round(span / step)); return span < 4 ? [] : Array.from({ length: n + 1 }, (_, i) => a0 + off + (2 * i <= n ? Math.floor(i * span / n) : span - Math.floor((n - i) * span / n))); };
        // how far in from the walls: where the most of them fit, as none stands under a ceiling light
        let best = [], share = 0;
        for (const off of [off0, off0 + 1, off0 - 1]) {
          const xs = line(b.x0, b.x1, off), zs = line(b.z0, b.z1, off), end = (list, i) => i === 0 || i === list.length - 1, got = [];
          if (off < 2 || !xs.length || !zs.length) continue;
          let want = 0;
          for (const [j, z] of zs.entries()) for (const [i, x] of xs.entries()) {
            if (!end(xs, i) && !end(zs, j) || arms.some(q => q !== b && x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1)) continue;       // (nor where the arms of a cross meet)
            // (a way in is kept clear as far as the row)
            let door = false;
            for (let e = -off - 1; e <= off + 1 && !door; e++) for (let w = -1; w <= 1; w++) if (P.T(x + e, z + w) === DOOR || P.T(x + w, z + e) === DOOR) door = true;
            if (door) continue;
            want++; if (fits(x, z)) got.push([x, z]);
          }
          if (want && got.length / want > share) { best = got; share = got.length / want; }
        }
        for (const [x, z] of best) for (let y = st.y + 1; y < ceil; y++) setAbs(x, y, z, role(y === st.y + 1 || y === ceil - 1 ? 'base' : 'pillar', sp.id));
      }
    }
  }

  // Wells: a pit 4 deep across a passage, lined, with a light in its floor, and a walkway of the frame block
  // along the middle of the passage over it
  function tombWells(st) {
    const P = plans[st.k];
    for (const sp of P.spaces) {
      if (!sp.well || !sp.area) continue;
      // the middle of the passage, or the nearest place along it where no doorway opens onto the pit
      const alongX = !!tomb.horiz, w0 = sp.well, mid = alongX ? (w0.z0 + w0.z1) / 2 : (w0.x0 + w0.x1) / 2;
      const shift = t => alongX ? { ...w0, x0: w0.x0 + t, x1: w0.x1 + t } : { ...w0, z0: w0.z0 + t, z1: w0.z1 + t };
      const fits = q => { for (let z = q.z0; z <= q.z1; z++) for (let x = q.x0; x <= q.x1; x++) { if (P.T(x, z) !== FLOOR || P.SID(x, z) !== sp.id) return false; if (D4.some(([, dx, dz]) => P.T(x + dx, z + dz) === DOOR)) return false; } return true; };
      let r = null;
      for (let t = 0; t < 40 && !r; t++) for (const u of t ? [t, -t] : [0]) if (!r && fits(shift(u))) r = shift(u);
      if (!r) continue;
      const walk = (x, z) => Math.abs((alongX ? z : x) - mid) < 1;
      const pit = (x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
      for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) {
        if (!pit(x, z)) continue;
        for (let y = st.y - 4; y <= st.y; y++) {
          if (y === st.y && walk(x, z)) { setAbs(x, y, z, role('frame')); continue; }
          if (y === st.y - 4) { setAbs(x, y, z, !noLights && walk(x, z) ? role('light') : role('subFloor')); continue; }
          setAbs(x, y, z, 0); keepAir(x, y, z);
        }
        // the lining round it, under the passage floor and the walls beside it
        for (const [, dx, dz] of D4) {
          const nx = x + dx, nz = z + dz;
          if (pit(nx, nz)) continue;
          for (let y = st.y - 3; y < st.y; y++) setAbs(nx, y, nz, role('subWall'));
        }
      }
    }
  }

  // The way back: a spiral stair from the burial chamber's floor up its shaft (3 across, round a pillar with a
  // light every 4 blocks) to a hut on the surface over it, with a doorway out
  function tombWayBack() {
    const P = plans[0], sp = P.spaces.find(s => s.wayBack && s.area);
    if (!sp) return;
    const b = sp.box, cx = (b.x0 + b.x1) >> 1, cz = (b.z0 + b.z1) >> 1, y0 = storeys[0].y, gY = storeys[N - 1].y;
    if (b.x1 - b.x0 !== 2 || b.z1 - b.z0 !== 2) return;
    // the shaft is entered from the doorway into it: the ring cell beside the doorway is the foot
    let foot = 0;
    RING.forEach(([dx, dz], i) => { if (D4.some(([, ex, ez]) => P.T(cx + dx + ex, cz + dz + ez) === DOOR)) foot = i; });
    const n = gY - y0, top = gY + 4;
    const wall = role('wall'), lamp = noLights ? role('pillar') : role('light');
    // the walls of the shaft over the chamber's ceiling and of the hut, its roof
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const ring = Math.max(Math.abs(dx), Math.abs(dz)) === 2, x = cx + dx, z = cz + dz;
      if (ring) for (let y = y0 + lowH + 1; y <= top; y++) setAbs(x, y, z, (dx === 0 || dz === 0) && y < gY && (y - y0) % 6 === 3 ? lamp : wall);
      setAbs(x, top + 1, z, role('base'));
    }
    for (let y = y0 + 1; y <= top; y++) {
      setAbs(cx, y, cz, (y - y0) % 4 === 3 ? lamp : role('pillar'));
      for (const [dx, dz] of RING) { setAbs(cx + dx, y, cz + dz, 0); keepAir(cx + dx, y, cz + dz); }
    }
    for (let i = 0; i < n; i++) {
      const [dx, dz] = RING[(foot + 1 + i) % 8], [nx, nz] = RING[(foot + 2 + i) % 8];
      const d = nx > dx ? 'E' : nx < dx ? 'W' : nz > dz ? 'S' : 'N';
      setAbs(cx + dx, y0 + 1 + i, cz + dz, stairRef(ascOf(d), false)); steps.push(idx(cx + dx, y0 + 1 + i, cz + dz));
    }
    // the landing at the top, and the doorway out of the hut beside it
    const [lx, lz] = RING[(foot + 1 + n) % 8];
    setAbs(cx + lx, gY, cz + lz, role('floor'));
    const ex = cx + (lx ? 2 * lx : 0), ez = cz + (lx ? lz : 2 * lz);
    for (let y = gY + 1; y <= gY + 3; y++) { setAbs(ex, y, ez, 0); keepAir(ex, y, ez); }
    setAbs(ex, gY, ez, role('floor'));
  }

  // The earth round a tomb: dirt below the ground and grass at it, round its levels and over them, so they lie
  // buried and the plot meets the terrain. Only air outside the levels (and the air kept open) is filled.
  function tombEarth() {
    const dirt = ref(palette.fillDirt || SOIL.dirt), grass = ref(palette.fillGrass || SOIL.grass), gY = storeys[N - 1].y;
    let n = 0;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z);
      for (let y = 0; y <= gY; y++) {
        const i = idx(x, y, z);
        if (vox[i] || keep.has(i)) continue;
        let inside = false;
        // (up to the floor above where that floor stands over it: the stairwell up to the building on the surface)
        for (let k = 0; k < N && !inside; k++) if (plans[k].type[c] !== OUT && y >= storeys[k].y && (k === N - 1 || y <= (plans[k + 1].type[c] !== OUT ? storeys[k + 1].y : storeys[k].y + lowH + 1))) inside = true;
        if (inside) continue;
        vox[i] = y === gY ? grass : dirt; n++;
      }
    }
    return n;
  }

  // The surface building's dressing: a mastaba's sloped plinth; a rock-cut hall's mound of earth round its sides
  // and back and over its roof, its front left open
  function tombSurface() {
    const top = storeys[N - 1], P = plans[N - 1], gY = top.y;
    if (tomb.entrance === 'mastaba') { talus(P, gY + 1); return 0; }
    if (tomb.entrance !== 'rock') return 0;
    const dirt = ref(palette.fillDirt || SOIL.dirt), grass = ref(palette.fillGrass || SOIL.grass);
    const cells = [];
    for (let i = 0; i < W * L; i++) if (P.type[i] !== OUT) cells.push(i);
    if (!cells.length) return 0;
    const front = tomb.horiz ? Math.max(...cells.map(i => i % W)) : Math.max(...cells.map(i => (i / W) | 0));
    let roofY = gY;
    for (const i of cells) { let y = H - 1; while (y > gY && !vox[i + W * L * y]) y--; roofY = Math.max(roofY, y); }
    const xs = cells.map(i => i % W), zs = cells.map(i => (i / W) | 0), m = roofY - gY + 1;
    const bx0 = Math.max(0, Math.min(...xs) - m), bx1 = Math.min(W - 1, Math.max(...xs) + m), bz0 = Math.max(0, Math.min(...zs) - m), bz1 = Math.min(L - 1, Math.max(...zs) + m);
    let n = 0;
    for (let z = bz0; z <= bz1; z++) for (let x = bx0; x <= bx1; x++) {
      if ((tomb.horiz ? x : z) >= front) continue;         // the front stays open
      let d = 99;
      for (const i of cells) d = Math.min(d, Math.max(Math.abs(i % W - x), Math.abs(((i / W) | 0) - z)));
      const h = P.type[at(x, z)] !== OUT ? roofY + 1 : roofY + 1 - d;
      // from the top of what stands there (the roof, over the building) up to the mound's top
      let y0 = H - 1; while (y0 > gY && !vox[idx(x, y0, z)]) y0--;
      for (let y = y0 + 1; y <= h; y++) { const i = idx(x, y, z); if (!vox[i] && !keep.has(i)) { vox[i] = y === h ? grass : dirt; n++; } }
    }
    return n;
  }

  function floorDesign(st) {
    const Y = st.y, P = plans[st.k], padCells = new Set(), seenPad = new Set();
    const nearVoid = (x, z) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === VOID) return true; return false; };
    for (const sp of P.spaces) {
      if (!sp.area || bridge(sp)) continue;
      const s = sp.id, over = curAcc && curAcc[s] && curAcc[s].floor;
      if (sp.kind !== 'room' && !(sp.kind === 'hub' && over)) continue;   // corridors and the core keep their own floors
      const key = designFor(cfg.floorStyle, over, cfg.seed, st.k, s);
      const mine = new Set(['floor', 'aisle', 'accent', 'light'].map(n => role(n, s)).concat(ref(palette.light)));
      // machine pads: the side chosen, or for "auto" the one that suits the player's progress, shrinking to fit
      // (an even room's spare cell goes on the side towards the middle of the plot, so mirrored plans stay so)
      const b = sp.box, toMid = (lo, hi, N) => Math.sign((N - 1) - (lo + hi));
      const opts = { S, corridor: cfg.corridor, pad: padFor(cfg.padSize, cfg.progress), shrink: !(+cfg.padSize), r: sp.round ? sp.round.r : 0, cut: sp.octCut || 0,
        bias: [toMid(b.x0, b.x1, W), toMid(b.z0, b.z1, L)] };
      for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
        const c = at(x, z);
        if (P.sid[c] !== s || P.type[c] !== FLOOR || nearVoid(x, z)) continue;
        const i = idx(x, Y, z), cur = vox[i];
        if (!mine.has(cur)) continue;
        const ax = axes(b, x, z, S);
        const part = (sp.round && roundDesignAt(key, segDist(x + 0.5, z + 0.5, sp.round), sp.round.r)) || designAt(key, ax, opts);
        // lights only in the walkways round machine pads, never under a machine
        const slot = (!sp.round && isSlot(ax) || sp.round && onGrid(x, z)) && !(key === 'pads' && part !== 'floor');
        const lit = emits(cur);
        let v = role(part, s);
        if (slot && (lit || cfg.floorLights)) v = role('light', s);
        else if (lit) v = hidden(roleBlock(part, s));
        vox[i] = v;
        if (part === 'floor' && v === role('floor', s)) mark(x, Y, z, 'floor', s);
        if (key === 'pads' && part === 'aisle') padCells.add(c);
      }
      // a room that is not a rectangle (an L-shaped chamber): a pad cut off by its inner corner, or nearer to it than
      // the walkway along the walls, goes, with its border
      if (key === 'pads' && (sp.rects?.length > 1 || pyrBody) && !sp.round && !sp.octCut) for (const c0 of [...padCells]) {
        if (!padCells.has(c0) || seenPad.has(c0)) continue;
        const own = [c0];
        let x0 = W, x1 = 0, z0 = L, z1 = 0;
        seenPad.add(c0);
        for (const c of own) {
          const x = c % W, z = (c / W) | 0;
          x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
          for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(x + dx, z + dz); if (inb(x + dx, z + dz) && padCells.has(n) && !seenPad.has(n)) { seenPad.add(n); own.push(n); } }
        }
        let clear = true;
        const e = 1 + EDGE;                              // (its border, then the walkway)
        for (let z = z0 - e; z <= z1 + e && clear; z++) for (let x = x0 - e; x <= x1 + e; x++) if (!inb(x, z) || P.sid[at(x, z)] !== s || P.type[at(x, z)] !== FLOOR) { clear = false; break; }
        if (clear) continue;
        for (const c of own) padCells.delete(c);
        for (let z = z0 - 1; z <= z1 + 1; z++) for (let x = x0 - 1; x <= x1 + 1; x++) {
          if (!inb(x, z) || P.sid[at(x, z)] !== s || P.type[at(x, z)] !== FLOOR || !mine.has(vox[idx(x, Y, z)]) && !emits(vox[idx(x, Y, z)])) continue;
          vox[idx(x, Y, z)] = emits(vox[idx(x, Y, z)]) ? hidden(roleBlock('floor', s)) : role('floor', s);
          if (!emits(vox[idx(x, Y, z)])) mark(x, Y, z, 'floor', s);
        }
      }
      seenPad.clear();
      // the machine pads laid in this room, as rectangles (for the machine outlines in the views)
      if (key === 'pads') for (const c of padCells) {
        const x = c % W, z = (c / W) | 0;
        if (padCells.has(c - 1) && x > 0 || padCells.has(c - W)) continue;
        let w = 0, l = 0;
        while (x + w < W && padCells.has(c + w)) w++;
        while (padCells.has(c + l * W)) l++;
        pads.push({ x, z, w, l, y: Y, k: st.k, space: s });
      }
      padCells.clear();
    }
  }
  // The gradients: each part's marked blocks, still as they were set, take the step their place along the
  // gradient asks for. dir: 'up' (the whole build, bottom to top), 'storey' (up each storey), 'floor' (one
  // step per floor), 'each' (up each room, tower, dome or spire on its own), 'out' (from the middle of each
  // room outward), 'across' (west to east), 'along' (north to south). blend: 'bands' (even bands),
  // 'dither' (an ordered blend between neighbouring steps) or 'noise' (a seeded random blend). The blends
  // are worked out on mirrored coordinates, so a mirrored plan stays mirrored.
  function gradients() {
    const ax = symAxes(cfg, W, L) || [];
    const fx = x => ax.includes('x') ? Math.min(x, W - 1 - x) : x, fz = z => ax.includes('z') ? Math.min(z, L - 1 - z) : z;
    const floorAt = y => { let k = 0; for (const st of storeys) if (y >= st.y) k = st.k; return k; };
    const seed = (cfg.seed | 0) * 2654435761;
    for (const [key, g] of grads) {
      const P = PART[key], part = GRADIENT_PARTS[P - 1];
      // (a ceiling lies on the layer of the floor above, but belongs to the rooms under it)
      const storeyOf = y => floorAt(key === 'ceiling' ? y - 1 : y);
      const steps = g.steps.map(b => ref(b)), n = steps.length;
      const cells = [];
      for (let i = 0; i < vox.length; i++) if (partOf[i] === P && vox[i] === tagV[i] && vox[i]) cells.push(i);
      if (!cells.length) continue;
      const dir = part.dirs.includes(g.dir) ? g.dir : part.dirs[0];
      const pos = i => { const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0; return [x, y, z]; };
      // the extent of each group the gradient runs over
      const group = (i, y = pos(i)[1]) => dir === 'storey' ? storeyOf(y) : dir === 'each' || dir === 'out' ? storeyOf(y) * 4096 + objOf[i] : 0;
      const ext = new Map();
      for (const i of cells) {
        const [x, y, z] = pos(i), k = group(i);
        const e = ext.get(k) || { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z, r: 0 };
        e.x0 = Math.min(e.x0, x); e.x1 = Math.max(e.x1, x); e.y0 = Math.min(e.y0, y); e.y1 = Math.max(e.y1, y); e.z0 = Math.min(e.z0, z); e.z1 = Math.max(e.z1, z);
        ext.set(k, e);
      }
      for (const e of ext.values()) e.r = Math.hypot(e.x1 - e.x0, e.z1 - e.z0) / 2 || 1;
      const span = (v, a, b) => b > a ? (v - a) / (b - a) : 0;
      // the step at x, y, z of the group of block i (the block itself, or a neighbour a shape follows)
      const stepAt = (x, y, z, i) => {
        const e = ext.get(group(i, y)) || ext.get(group(i));
        let t;
        if (dir === 'floor') t = storeys.length > 1 ? storeyOf(y) / (storeys.length - 1) : 0;
        else if (dir === 'out') {
          // from the middle of the room's own outline (the marked blocks themselves can be uneven: a floor
          // design takes some of them)
          const sp = plans[storeyOf(y)].spaces[objOf[i]], b = sp && sp.box ? sp.box : { x0: e.x0, x1: e.x1, z0: e.z0, z1: e.z1 };
          t = Math.min(1, Math.hypot(x - (b.x0 + b.x1) / 2, z - (b.z0 + b.z1) / 2) / (Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 || 1));
        }
        else if (dir === 'across') t = span(x, 0, W - 1);
        else if (dir === 'along') t = span(z, 0, L - 1);
        else t = Math.min(1, Math.max(0, span(y, e.y0, e.y1)));   // up, outside, storey, each
        return gradientStep(t, n, g.blend, fx(x), y, fz(z), part.flat, seed);
      };
      const from = new Set();                            // the blocks the gradient replaced
      for (const i of cells) {
        const [x, y, z] = pos(i);
        from.add(matKey(pal[tagV[i]]));
        vox[i] = steps[stepAt(x, y, z, i)]; beforeV[i] = tagV[i]; paintedV[i] = vox[i];
      }
      followShapes(P, cells, from, part, stepAt, pos, steps);
    }
  }
  // ArchitectureCraft slopes (chamfers, sloped edges and corners), and with a gradient over the whole outside
  // the shapes of the base and pillars it takes in, beside an upright gradient (walls, towers, domes, spires): cut from the
  // step their own place asks for, so a gradient wall has no strips of the old block along its edges. Shapes
  // beside such a shape follow too, all along a run of them (a corner edge up a tower). Lights and glowing
  // trim keep their block.
  function followShapes(P, cells, from, part, stepAt, pos, steps) {
    if (part.flat) return;                             // floors and ceilings: their chamfers go with the walls
    // the slopes always; with a wall gradient over the whole outside, also the shapes of the base, skirting
    // and pillars it takes in; otherwise shapes cut for the part's own block
    const joins = new Set(['slope', part.role, ...(wallOut && part.role === 'wall' ? ['base', 'skirting', 'pillar'] : [])]);
    const follows = v => {
      const p = v && pal[v];
      return !!p && p.shape != null && !p.glow && !p.light && joins.has(p.cut) && (p.cut === 'slope' || from.has(matKey(p)));
    };
    // each shape takes its group (storey, room or tower) from a painted block beside it: of those, the one
    // with the lowest index, so the choice doesn't depend on the order they're visited in
    const root = new Map();
    let edge = cells;
    while (edge.length) {
      const found = new Map();
      for (const i of edge) {
        const [x, y, z] = pos(i), src = root.get(i) ?? i;
        for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy, nz = z + dz;
          if (nx < 0 || nz < 0 || nx >= W || nz >= L || ny < 0 || ny >= H) continue;
          const j = idx(nx, ny, nz);
          if (root.has(j) || !follows(vox[j])) continue;
          if (!found.has(j) || src < found.get(j)) found.set(j, src);
        }
      }
      for (const [j, src] of found) {
        const [x, y, z] = pos(j), sh = pal[vox[j]];
        vox[j] = ref({ ...pal[steps[stepAt(x, y, z, src)]], glow: false }, { shape: sh.shape, side: sh.side, turn: sh.turn, cut: sh.cut });
        root.set(j, src);
      }
      edge = [...found.keys()];
    }
  }

  // No light sources: every block that gives light becomes the commonest plain block beside it (on its own
  // layer first, so a floor light becomes the floor around it, then above and below), or failing that the
  // first plain block of the palette's walls, base, frame or floor. A cut shape keeps its shape.
  function unlight() {
    const lit = v => !!v && !!pal[v] && (pal[v].glow || pal[v].light > 0);
    const plainRole = ['wall', 'base', 'frame', 'floor', 'ceiling', 'subWall'].map(n => palette[n]).find(r => r && !r.light && !r.glow);
    const fallback = ref(plainRole ? { ...plainRole, glow: false } : { id: 'minecraft:stone', meta: 0, label: 'Stone', color: '7d7d7d', flags: 0, light: 0 });
    const asPlain = (i, v) => { const p = pal[i]; return p.shape == null ? v : ref({ ...pal[v], glow: false }, { shape: p.shape, side: p.side, turn: p.turn, cut: p.cut }); };
    let left = [];
    for (let i = 0; i < vox.length; i++) if (lit(vox[i])) left.push(i);
    for (let pass = 0; pass < 8 && left.length; pass++) {
      const next = [], put = [];
      for (const i of left) {
        const y = Math.floor(i / (W * L)), c = i - y * W * L, x = c % W, z = (c / W) | 0;
        const count = new Map();
        const look = (nx, ny, nz) => {
          if (nx < 0 || nz < 0 || nx >= W || nz >= L || ny < 0 || ny >= H) return;
          const v = vox[idx(nx, ny, nz)];
          if (v && !lit(v) && pal[v].shape == null) count.set(v, (count.get(v) || 0) + 1);
        };
        look(x + 1, y, z); look(x - 1, y, z); look(x, y, z + 1); look(x, y, z - 1);
        if (!count.size) { look(x, y + 1, z); look(x, y - 1, z); }
        if (!count.size) { next.push(i); continue; }
        let best = 0, n = 0;
        for (const [v, k] of count) if (k > n) { best = v; n = k; }
        put.push([i, best]);
      }
      for (const [i, v] of put) vox[i] = asPlain(vox[i], v);   // after the pass, so a run of lights fills from its ends evenly
      left = next;
    }
    for (const i of left) vox[i] = asPlain(vox[i], fallback);
  }
  // the paving a light in the grass goes in
  function paver() { return [palette.sidewalk, palette.plaza, palette.path, palette.base, palette.pillar].find(r => r && !r.glow && !r.light && r.shape == null && !(r.flags & 5) && !TURF.test(r.id)); }
  // a block glowbrushed (an ArchitectureCraft glowing square cut from it); glass and blocks that already
  // give light can't be, so they become a light
  function hidden(r) {
    if (!r || r.glow || r.light || (r.flags & 1) || TURF.test(r.id)) return role('light');
    return ref({ ...r, glow: true, label: `Glowing ${r.label || r.id}` });
  }

  // ------------------------------------------------ ArchitectureCraft shapes inside rooms
  // Ceiling chamfers along every wall (a slope hanging from the ceiling, thick against the wall, with
  // the inside-corner piece in corners) and angled room corners (a vertical slope across the corner,
  // so rooms read as octagons). Cells used by stairs are left alone.
  function shapes(st) {
    const Y = st.y, P = plans[st.k], up = plans[st.k + 1];
    const T = P.T, ground = st.k === 0;
    const Tk = (x, z) => { const t = T(x, z); return !ground && t === DOOR && P.entrance[at(x, z)] ? WALL : t; };
    const busy = used.get(Y);
    const wallish = t => t === WALL || t === DOOR;
    const ceil = [];                               // the top cell of every room cell, under a ceiling
    // the stripe blocks of this floor's walls, by block, so an angled corner can carry the band beside it
    const bands = new Map();
    for (const name of ['skirting', 'accent', 'trim']) for (let s = 0; s < P.spaces.length; s++) {
      const r = role(name, name === 'trim' ? null : s);
      if (r !== role('wall', s) && !bands.has(r)) bands.set(r, { name, s: name === 'trim' ? null : s });
    }
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (Tk(x, z) !== FLOOR) continue;
      const c = at(x, z);
      if (busy && busy[c]) continue;
      const sp = P.spaces[P.sid[c]];
      if (bridge(sp)) continue;                     // skybridges stay clear glass
      const h = st.top ? topH(sp) : lowH;
      if (h < 4) continue;
      if (cfg.chamfer !== false && !(up && up.type[c] === VOID)) ceil.push([x, Y + h, z]);
      const walls = D4.filter(([, dx, dz]) => wallish(Tk(x + dx, z + dz))).map(([d]) => d);
      if (!walls.length || walls.length > 2) continue;
      if (walls.length === 2 && OPP[walls[0]] === walls[1]) continue;   // a one-wide passage
      const corner = walls.length === 2;
      const [a, b] = corner ? walls : [walls[0]];
      // angled corner: only in rooms, with plain wall on both sides (no doorway) and room beyond it
      const dir = d => D4.find(e => e[0] === d);
      // (not in a stair tower: its floor runs all round the spiral, corners too)
      // (nor in a corner of a factory's hall that is open to the floor above: it would end in the air)
      if (corner && cfg.bevel !== false && !(FC && up && up.type[c] === VOID) && sp.kind !== 'corridor' && !sp.stairTower && [a, b].every(d => Tk(x + dir(d)[1], z + dir(d)[2]) === WALL)
        && T(x - dir(a)[1] - dir(b)[1], z - dir(a)[2] - dir(b)[2]) === FLOOR) {
        const sh = wedgeVertical(a, b), v = shaped('slope', sh);
        const wa = idx(x + dir(a)[1], 0, z + dir(a)[2]) - idx(x, 0, z), wb = idx(x + dir(b)[1], 0, z + dir(b)[2]) - idx(x, 0, z);
        for (let y = Y + 1; y <= Y + h; y++) {
          const i = idx(x, y, z);
          if (vox[i]) continue;
          // the walls' stripes (skirting, trim, accent bands) run on round the cut, as on the outside corners
          const band = vox[i + wa] === vox[i + wb] && bands.get(vox[i + wa]);
          setAbs(x, y, z, band ? shapedRole(band.name, band.s, sh) : v);
          // the walls' thin trim line runs on round it too
          const [la, lb] = [thin.get(i + wa), thin.get(i + wb)];
          if (la && lb && la.kind === 'line' && lb.kind === 'line' && !la.up && !lb.up) thinAt(x, y, z, 'line', 'trim', null, vox[i], { inner: true, ...(trimStyle === 'thin' && { alt: shapedRole('trim', null, sh) }) });
        }
        continue;
      }
      if (cfg.chamfer === false) continue;
      // a chamfer needs a ceiling above it
      if (up && up.type[c] === VOID) continue;
      if (!vox[idx(x, Y + h + 1, z)] || vox[idx(x, Y + h, z)]) continue;
      setAbs(x, Y + h, z, shaped('slope', corner ? cornerInDown(a, b) : wedgeDown(a)));
    }
    smoothCeiling(ceil);
  }

  // The chamfers above follow each wall on its own, so where walls step (round rooms, angled corners,
  // pillars) their ends can stop short in the air or meet a slope at another angle. This pass looks at
  // every ceiling cell along the walls and picks, from every way a slope can hang from a ceiling
  // (straight, inner and outer corners, bevelled inner and outer corners) or none, the piece that leaves
  // the fewest seams with the blocks around it, preferring what is already there. It sweeps until
  // nothing changes. Cells holding anything but air or a slope are left alone.
  function smoothCeiling(cells) {
    const F6 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, 1, 0]];
    const opts = HANGING.map(o => shaped('slope', o.sh));
    const get = (x, y, z) => inb(x, z) && y >= 0 && y < H ? vox[idx(x, y, z)] : 0;
    const P = (x, y, z) => { const v = get(x, y, z); return v ? pal[v] : null; };
    const items = [];
    for (const [x, y, z] of cells) {
      const v = vox[idx(x, y, z)];
      if (v && pal[v].shape == null) continue;                 // lights, rails, stairs: keep
      const ceilingAbove = get(x, y + 1, z) && pal[get(x, y + 1, z)].shape == null;
      if (!ceilingAbove) continue;
      // only cells beside something solid at this height: the middle of a ceiling stays flat
      let near = !!v;
      for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1 && !near; dx++) if ((dx || dz) && get(x + dx, y, z + dz)) near = true;
      if (!near) continue;
      // the top of a 45° room corner (a vertical wedge) is settled first, so it gets its bevelled cap
      // before the chamfers beside it bend to fit a bare corner
      const col = !!v && pal[v].shape === SHAPE.roof && pal[v].side >= 2;
      items.push({ i: idx(x, y, z), x, y, z, orig: v, col });
    }
    const cost = (it, v) => {
      // keeping what is there costs nothing; capping a corner column is cheap, while turning a straight
      // chamfer into a corner piece, adding a piece or taking one away cost more
      let c = v === it.orig ? 0 : !it.orig ? 0.35 : !v ? 0.6 : it.col ? 0.05 : 0.25;
      const was = vox[it.i];
      vox[it.i] = v;                                 // try it in place: flush ends look at the blocks around
      for (const d of F6) if (faceSeam(P, it.x, it.y, it.z, d)) c += 1;
      vox[it.i] = was;
      return c;
    };
    // only cells with a seam, and then the neighbours of any cell that changes, are looked at again
    const byIdx = new Map(items.map(it => [it.i, it]));
    const order = list => list.sort((a, b) => b.col - a.col);
    let work = order(items.filter(it => cost(it, vox[it.i]) > 0));
    for (let pass = 0; pass < 6 && work.length; pass++) {
      const next = new Set();
      for (const it of work) {
        const cur = vox[it.i];
        let best = cur, bc = cost(it, cur);
        if (bc === 0) continue;
        for (const v of [0, it.orig, ...opts]) {
          if (v === best) continue;
          const c = cost(it, v);
          if (c < bc - 1e-9) { bc = c; best = v; }
        }
        if (best === cur) continue;
        vox[it.i] = best;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          const n = inb(it.x + dx, it.z + dz) && byIdx.get(idx(it.x + dx, it.y + dy, it.z + dz));
          if (n && n !== it) next.add(n);
        }
      }
      work = order([...next]);
    }
  }

  function nearBridge(P, i) {
    const x = i % W, z = (i / W) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.spaces[P.SID(x + dx, z + dz)]?.bridge) return true;
    return false;
  }

  // ------------------------------------------------ support pillars
  // Where an upper floor overhangs the floor below, pillars carry it down to the ground: under its
  // outer corners, every few blocks along its outer walls, and in a grid under any wider overhang, so
  // no unsupported part is more than a few blocks from a pillar or the floor below.
  function pillars() {
    // pillars stand at least `gap` apart, and every unsupported cell is within gap-1 of one
    const gap = Math.max(4, Math.min(16, cfg.pillarSpacing | 0 || 8)), reach = gap - 1;
    const pv = role('support');                      // full blocks, not ArchitectureCraft round pillars
    let count = 0;
    const cols = [];                                 // every shaft placed, dressed once all stand
    for (const st of storeys) {
      if (!st.k) continue;
      const P = plans[st.k], lo = plans[st.k - 1];
      const unsup = new Uint8Array(W * L), covered = new Uint8Array(W * L), spots = [];
      const mark = (arr, c, r) => {
        const x = c % W, z = (c / W) | 0;
        for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (inb(x + dx, z + dz)) arr[at(x + dx, z + dz)] = 1;
      };
      for (let i = 0; i < W * L; i++) {
        if (!isB(P.type[i])) continue;
        if (isB(lo.type[i]) || lo.type[i] === VOID) continue;   // only pillars count as cover, so edges get them at the spacing
        if (!P.spaces[P.sid[i]]?.bridge && !nearBridge(P, i)) unsup[i] = 1;   // floating bridges stand on nothing
      }
      // what is left once the edge has its pillars: walls on the light grid, other walls, then floor
      const cand = [[], [], []];
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        const c = at(x, z);
        if (!unsup[c]) continue;
        const t = P.T(x, z);
        if (t === WALL) {
          const n4 = D4.map(([, dx, dz]) => P.T(x + dx, z + dz));
          if (!n4.includes(OUT) && !n4.includes(COURT)) { cand[2].push(c); continue; }
          const wl = t2 => t2 === WALL || t2 === DOOR;
          const horiz = wl(n4[0]) || wl(n4[1]);
          if ((((horiz ? x - cx : z - cz) % S) + S) % S === 0) cand[0].push(c);
          else cand[1].push(c);
        } else cand[2].push(c);
      }
      const column = (x, z) => {                     // the empty run under the floor, or null
        if (vox[idx(x, st.y - 1, z)]) return null;
        let y = st.y - 1;
        while (y >= F && !vox[idx(x, y, z)]) y--;
        return y + 1;
      };
      // place a pillar at cell c (or a block in from it); fixed: exactly there. Returns the cell used, or -1.
      const place = (c, fixed) => {
        let x = c % W, z = (c / W) | 0;
        // under a corner cut on the diagonal, the pillar is cut the same way, so it carries the cut down
        const held = pal[vox[idx(x, st.y, z)]];
        let cut = held && held.shape === SHAPE.roof && VERTICAL.find(w => w.side === held.side && w.turn === held.turn);
        let low = column(x, z);
        if (low == null || !unsup[c]) return -1;
        // a pillar whose base and capital would stick out from under the floor, or that stands under a
        // cut corner (which can't have a base and capital at all), moves up to two blocks in if a whole one fits there
        if (!fixed && (cut || !dressable(x, z, st.k, st.y - 1, low, null))) {
          for (const [dx, dz] of inward(P, x, z)) {
            const nx = x + dx, nz = z + dz;
            if (!inb(nx, nz) || !unsup[at(nx, nz)] || isB(lo.T(nx, nz)) || spots.some(([px, pz]) => Math.max(Math.abs(px - nx), Math.abs(pz - nz)) < Math.max(3, Math.ceil(gap / 2)))) continue;
            const over = pal[vox[idx(nx, st.y, nz)]];
            if (!over || over.shape != null) continue;           // under a whole block of the floor above
            const nl = column(nx, nz);
            if (nl != null && dressable(nx, nz, st.k, st.y - 1, nl, null)) { x = nx; z = nz; low = nl; cut = null; break; }
          }
        }
        // never under half the spacing from a pillar already standing (the fill pass covers what this one would have)
        if (!fixed && spots.some(([px, pz]) => Math.max(Math.abs(px - x), Math.abs(pz - z)) < Math.ceil(gap / 2))) return -1;
        const v = cut ? shaped('support', cut) : pv;
        for (let y = st.y - 1; y >= low; y--) setAbs(x, y, z, v);
        cols.push({ x, z, k: st.k, top: st.y - 1, low, cut });
        mark(covered, at(x, z), reach); spots.push([x, z]); count++;
        return at(x, z);
      };
      // Where this floor and the one under it both mirror on a line, pillars are chosen on one side and
      // copied across, so they mirror too: each pillar is placed on the near side and its copies go
      // exactly where it ended up, mirrored. A pillar whose copy would stand close by, across the line,
      // goes on the line where the line runs through a row of cells, or else far enough from it.
      const flips = [];
      for (const ax of [0, 1]) {
        const f = ax ? i => i % W + W * (L - 1 - ((i / W) | 0)) : i => W - 1 - i % W + W * ((i / W) | 0);
        if (P.type.every((t, i) => t === P.type[f(i)]) && lo.type.every((t, i) => t === lo.type[f(i)])) flips.push({ ax, f, size: ax ? L : W });
      }
      const near2 = Math.ceil(gap / 2);
      const side = (c, fl) => fl.size - 1 - 2 * (fl.ax ? (c / W) | 0 : c % W);   // > 0 on the near side, 0 on the line
      const orbit = c => { let o = [c]; for (const fl of flips) o = o.concat(o.map(fl.f)); return [...new Set(o)]; };
      const canon = c => {
        for (const fl of flips) if (side(c, fl) < 0) c = fl.f(c);
        for (const fl of flips) {
          const d = side(c, fl);
          if (d <= 0 || d >= near2) continue;
          const onLine = fl.ax ? at(c % W, (fl.size - 1) / 2) : at((fl.size - 1) / 2, (c / W) | 0);
          if (fl.size % 2 && unsup[onLine]) { c = onLine; continue; }
          // the nearest cell that stands on nothing, far enough from this line and on the near side of the others
          let m = -1, md = Infinity;
          const x0 = c % W, z0 = (c / W) | 0;
          for (let dz = -near2 - 1; dz <= near2 + 1; dz++) for (let dx = -near2 - 1; dx <= near2 + 1; dx++) {
            const x = x0 + dx, z = z0 + dz;
            if (!inb(x, z) || !unsup[at(x, z)] || side(at(x, z), fl) < near2 || flips.some(o => o !== fl && side(at(x, z), o) < 0)) continue;
            const e = Math.max(Math.abs(dx), Math.abs(dz)) + (Math.abs(dx) + Math.abs(dz)) / 100;
            if (e < md) { md = e; m = at(x, z); }
          }
          if (m >= 0) c = m;
        }
        return c;
      };
      const group = c => {
        const fin = place(canon(c));
        if (fin >= 0) for (const t of orbit(fin)) if (t !== fin) place(t, true);
      };
      // the outer edge first, evenly spaced along each run (a pillar too near one already chosen is
      // dropped, as where two runs end side by side); then fill what is still uncovered
      const chosen = [];
      for (const c0 of edgeSpots(P, unsup, gap, flips)) {
        const c = canon(c0), x = c % W, z = (c / W) | 0;
        if (chosen.some(o => orbit(o).some(q => Math.max(Math.abs(q % W - x), Math.abs(((q / W) | 0) - z)) < near2))) continue;
        chosen.push(c);
      }
      for (const c of chosen) group(c);
      for (const list of cand) for (const c of list) if (!covered[c]) group(c);
    }
    for (const c of cols) { dress(c); pillarSpots.push({ x: c.x, z: c.z, k: c.k, cut: !!c.cut }); }
    return count;
  }

  // The cells up to two blocks from (x, z) that are not towards the outside: nearest first, those facing
  // away from the outside first, so a pillar that has to move goes in under the floor. The order is the
  // same on both sides of a mirror line.
  function inward(P, x, z) {
    let ox = 0, oz = 0;
    for (const [, dx, dz] of D4) { const t = P.T(x + dx, z + dz); if (t === OUT || t === COURT) { ox += dx; oz += dz; } }
    const ix = -Math.sign(ox), iz = -Math.sign(oz), all = [];
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if ((dx || dz) && dx * ix + dz * iz >= 0) all.push([dx, dz]);
    // nearest first; at one distance, most inwards, then straight before diagonal
    const score = ([dx, dz]) => Math.max(Math.abs(dx), Math.abs(dz)) * 100 - (dx * ix + dz * iz) * 4 + (Math.abs(dx) + Math.abs(dz));
    return all.sort((a, b) => score(a) - score(b));
  }

  // Pillars along the outer edge of an overhang. The outer wall cells that stand on nothing are walked
  // in order as runs; each run is cut at its sharp corners, which get a pillar, and every stretch between
  // gets pillars evenly spaced, as near the chosen spacing as fits. A run's open end that meets the
  // floor below is held up by it; one that stops at an opening takes a pillar. Rounding goes towards each stretch's middle, so mirrored runs get
  // mirrored pillars. flips: the floor's mirror lines. Returns the cells, in order.
  function edgeSpots(P, unsup, gap, flips) {
    const N = W * L, edge = new Uint8Array(N);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const c = at(x, z);
      if (!unsup[c] || P.T(x, z) !== WALL) continue;
      if (D4.some(([, dx, dz]) => { const t = P.T(x + dx, z + dz); return t === OUT || t === COURT; })) edge[c] = 1;
    }
    const E = (x, z) => inb(x, z) && edge[at(x, z)];
    // a run's end touches floor that the floor below holds up (else it stops at an opening, and takes a pillar)
    const held = c => {
      const x = c % W, z = (c / W) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++)
        if (inb(x + dx, z + dz) && isB(P.T(x + dx, z + dz)) && !unsup[at(x + dx, z + dz)]) return true;
      return false;
    };
    // neighbours along the run: side by side, or corner to corner where no cell joins the two
    const nb = c => {
      const x = c % W, z = (c / W) | 0, o = [];
      for (const [, dx, dz] of D4) if (E(x + dx, z + dz)) o.push(at(x + dx, z + dz));
      for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]])
        if (E(x + dx, z + dz) && !E(x + dx, z) && !E(x, z + dz)) o.push(at(x + dx, z + dz));
      return o;
    };
    const seen = new Uint8Array(N), runs = [];
    const walk = (c0, closed) => {
      const run = [c0]; seen[c0] = 1;
      for (let c = c0; ;) {
        const n = nb(c).filter(d => !seen[d]);
        if (!n.length) break;
        c = n[0]; seen[c] = 1; run.push(c);
      }
      runs.push({ run, closed: closed && run.length > 2 && nb(run[run.length - 1]).includes(c0) });
    };
    for (let c = 0; c < N; c++) if (edge[c] && !seen[c] && nb(c).length <= 1) walk(c, false);
    // closed loops: start at the middle of the loop's top row, so the start lies on the mirror line
    for (let c = 0; c < N; c++) if (edge[c] && !seen[c]) {
      const z = (c / W) | 0; let e = c;
      while (e + 1 < (z + 1) * W && edge[e + 1] && !seen[e + 1]) e++;
      walk(c + ((e - c) >> 1), true);
    }
    const out = [];
    for (const { run, closed } of runs) {
      const n = run.length;
      if (n < 2) continue;
      const pt = i => { const c = run[closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i))]; return [c % W, (c / W) | 0]; };
      // the turn at each cell, measured over five cells each way
      const w = 5, turn = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        if (!closed && (i < 1 || i > n - 2)) continue;
        const [ax, az] = pt(i - w), [bx, bz] = pt(i), [cx2, cz2] = pt(i + w);
        const u = [bx - ax, bz - az], v = [cx2 - bx, cz2 - bz], lu = Math.hypot(...u), lv = Math.hypot(...v);
        if (lu && lv) turn[i] = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (lu * lv))));
      }
      // corners: the sharpest cell of each stretch that turns by 60° or more (the middle one on a tie)
      const corners = [], sharp = i => turn[((i % n) + n) % n] >= Math.PI / 3 - 1e-9;
      let i0 = 0;
      if (closed && sharp(0)) { while (i0 < n && sharp(i0)) i0++; if (i0 === n) i0 = 0; }
      for (let k = 0; k < n; k++) {
        const i = i0 + k;
        if (!sharp(i) || (k > 0 && sharp(i - 1))) continue;
        let j = i; while (j + 1 < i0 + n && sharp(j + 1)) j++;
        let best = -1, ties = [];
        for (let q = i; q <= j; q++) { const t = turn[q % n]; if (t > best + 1e-9) { best = t; ties = [q]; } else if (Math.abs(t - best) <= 1e-9) ties.push(q); }
        corners.push(ties[(ties.length - 1) >> 1] + (ties.length % 2 ? 0 : 0.5));
      }
      // the two bends of a cut corner are one corner: corners a few cells apart merge at their middle
      for (let q = 0; q + 1 < corners.length; q++) if (corners[q + 1] - corners[q] <= 4) { corners.splice(q, 2, (corners[q] + corners[q + 1]) / 2); q--; }
      if (closed && corners.length > 1 && corners[0] + n - corners[corners.length - 1] <= 4) {
        const mm = (corners[corners.length - 1] + corners[0] + n) / 2; corners.pop(); corners.shift(); corners.push(mm >= n ? mm - n : mm); corners.sort((a, b) => a - b);
      }
      // distance along the run, measured on the run smoothed over five cells, so steps on a curve don't count double
      const sm = i => { let x = 0, z = 0; for (let d = -2; d <= 2; d++) { const [a, b] = pt(i + d); x += a; z += b; } return [x / 5, z / 5]; };
      const s = new Float64Array(n + 1);
      for (let i = 1; i <= n; i++) {
        if (!closed && i === n) { s[i] = s[i - 1]; break; }
        const [a, b] = sm(i - 1), [c2, d2] = sm(i); s[i] = s[i - 1] + Math.hypot(c2 - a, d2 - b);
      }
      const total = closed ? s[n] : s[n - 1];
      const sAt = i => { const f = Math.floor(i / n); return s[i - f * n] + f * total; };
      const sFr = i => i % 1 ? (sAt(Math.floor(i)) + sAt(Math.ceil(i))) / 2 : sAt(i);
      // stretches between anchors: corners hold a pillar, open ends don't
      const anchors = corners.map(i => ({ i, p: true }));
      if (!closed) { anchors.unshift({ i: 0, p: !held(run[0]) }); anchors.push({ i: n - 1, p: !held(run[n - 1]) }); }
      else if (!anchors.length) anchors.push({ i: 0, p: true });
      // an end at an opening close to a corner leaves its pillar to the corner's
      if (!closed && anchors.length > 2) {
        const A = anchors.length;
        if (anchors[0].p && sFr(anchors[1].i) - sFr(0) < gap * 0.75) anchors[0].p = false;
        if (anchors[A - 1].p && sFr(n - 1) - sFr(anchors[A - 2].i) < gap * 0.75) anchors[A - 1].p = false;
      }
      const cellAt = i => run[((i % n) + n) % n];
      const add = c => { if (!out.includes(c)) out.push(c); };
      const put = i => add(cellAt(Math.round(i)));
      // a corner between two cells: on a step of the run, the cell inside the step, which mirrors to itself
      const putCorner = i => {
        if (i % 1 === 0) return put(i);
        const a = cellAt(Math.floor(i)), b = cellAt(Math.ceil(i)), ax = a % W, az = (a / W) | 0, bx = b % W, bz = (b / W) | 0;
        if (ax !== bx && az !== bz) for (const c of [at(bx, az), at(ax, bz)]) if (unsup[c] && !edge[c]) return add(c);
        put(Math.floor(i));
      };
      for (const a of anchors) if (a.p) putCorner(a.i);
      const segs = [];
      for (let k = 0; k + 1 < anchors.length; k++) segs.push([anchors[k], anchors[k + 1]]);
      if (closed) segs.push([anchors[anchors.length - 1], { ...anchors[0], i: anchors[0].i + n }]);
      for (const [a, b] of segs) {
        const d = sFr(b.i) - sFr(a.i), m = b.i - a.i, mid = (a.i + b.i) / 2;
        if (m < 1) continue;
        let k = Math.max(1, Math.round(d / gap));
        if (!a.p && !b.p && k === 1 && d > gap - 1) k = 2;
        // on a stretch that mirrors onto itself, an even count would put the middle pillar between two
        // cells, which can't be mirrored: one more or one fewer
        // (the one nearer the spacing, as a ratio, if the gaps it leaves are still covered)
        if (k % 2 === 0 && m % 2 === 1 && flips.some(fl => fl.f(cellAt(Math.floor(mid))) === cellAt(Math.ceil(mid)))) {
          const off = q => Math.max(d / q / gap, gap * q / d), fewer = k - 1 >= (a.p || b.p ? 1 : 2) && d / (k - 1) <= 2 * (gap - 1);
          k = fewer && off(k - 1) <= off(k + 1) ? k - 1 : k + 1;
        }
        for (let j = 1; j < k; j++) {
          const t = sFr(a.i) + j * d / k;
          let bi = -1, bd = Infinity;
          for (let q = Math.ceil(a.i); q <= Math.floor(b.i); q++) {
            const e = Math.abs(sAt(q) - t);
            if (e < bd - 1e-6 || (Math.abs(e - bd) <= 1e-6 && Math.abs(q - mid) < Math.abs(bi - mid))) { bd = e; bi = q; }
          }
          if (bi >= 0) put(bi);
        }
      }
    }
    return out;
  }

  function dirName(dx, dz) { return dx > 0 ? 'E' : dx < 0 ? 'W' : dz > 0 ? 'S' : 'N'; }
  function pillarSpan(top, low) { return { base: low, h: top - low + 1 }; }   // the plinth sits at the foot of the shaft
  // a ring cell the plinth or capital may take: inside the build, empty, under the floor the pillar
  // carries, outside every floor below it, and not beside a doorway
  function ringFree(cx, cz, y, k) {
    if (!inb(cx, cz) || vox[idx(cx, y, cz)] || !isB(plans[k].T(cx, cz))) return false;
    for (let j = 0; j < k; j++) if (isB(plans[j].T(cx, cz))) return false;
    return !D4.some(([, dx, dz]) => plans[0].T(cx + dx, cz + dz) === DOOR || plans[k - 1].T(cx + dx, cz + dz) === DOOR);
  }
  // all or nothing: the whole plinth and capital (and their slopes) fit wholly under the floor above.
  // A pillar under a cut corner is never dressed: only half a plinth and capital would fit under the cut.
  function dressable(x, z, k, top, low, cut) {
    const { base, h } = pillarSpan(top, low);
    if (h < 4 || cut) return false;
    const slopes = AC && h >= 6;
    // nothing hangs in the air: on the ground, or with a block under every plinth cell
    // and the capital meets the ceiling: a full, solid block over each of its blocks
    const meets = (cx, cz) => { const o = pal[vox[idx(cx, top + 1, cz)]]; return !!o && o.shape == null && !(o.flags & 1); };
    return CAP_RING.every(({ dx, dz }) => (base <= F || vox[idx(x + dx, base - 1, z + dz)]) && meets(x + dx, z + dz) && ringFree(x + dx, z + dz, base, k) && ringFree(x + dx, z + dz, top, k)
      && (!slopes || (ringFree(x + dx, z + dz, base + 1, k) && ringFree(x + dx, z + dz, top - 1, k))));
  }

  // A pillar as a column in three parts: a 3×3 plinth on the ground with a sloped skirt up to the shaft,
  // the shaft with a light band on tall pillars, and a 3×3 capital under the floor it carries, flared
  // out to with slopes. Where that does not fit wholly under the floor above, the pillar stays a plain
  // 1×1 column (cut to match, under a cut corner).
  function dress({ x, z, k, top, low, cut }) {
    if (AC && CAPITALS[cfg.columns] && !cut) return;   // (a round column has a base and a capital of its own: carved.js)
    if (!dressable(x, z, k, top, low, cut)) return;
    const { base, h } = pillarSpan(top, low);
    const slopes = AC && h >= 6;
    const cap = role('supportCap');
    for (const r of CAP_RING) { setAbs(x + r.dx, base, z + r.dz, cap); setAbs(x + r.dx, top, z + r.dz, cap); }
    if (slopes) for (const { dx, dz } of CAP_RING) {
      const toward = dx && dz ? [dirName(-dx, 0), dirName(0, -dz)] : [dirName(-dx, -dz)];
      setAbs(x + dx, base + 1, z + dz, shaped('supportCap', toward.length === 2 ? cornerOutUp(...toward) : wedgeUp(toward[0])));
      setAbs(x + dx, top - 1, z + dz, shaped('supportCap', toward.length === 2 ? cornerOutDown(...toward) : wedgeDown(toward[0])));
    }
    if (h >= 7 && palette.bar) setAbs(x, Math.min(top - 3, base + 3), z, role('bar'));   // a lamp band
  }

  // The 45° cut along the top of the outside walls follows each wall on its own, so where a wall top
  // steps down beside a lower one (an eight-sided room's cut corner beside a lower room, say) a cut can end
  // open to the air or meet another at a different angle. Those pieces become a plain block of the base,
  // as often as it takes (a plain block can leave the piece beside it open in turn).
  function fixRoofEdges() {
    const Pv = (x, y, z) => { if (!inb(x, z) || y < 0 || y >= H) return null; const v = vox[idx(x, y, z)]; return v ? pal[v] : null; };
    const D5 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]];
    for (let pass = 0; pass < 4; pass++) {
      const bad = roofSlopes.filter(([x, y, z]) => { const p = Pv(x, y, z); return p && p.cut === 'slope' && D5.some(d => faceSeam(Pv, x, y, z, d)); });
      if (!bad.length) break;
      for (const [x, y, z, own] of bad) setAbs(x, y, z, role('base', own));
    }
  }

  // A pyramid roof's slopes that leave a seam once every floor is built (a ridge, the steps of an eight-sided
  // tower's cut corners, a cut wall top under the bottom course) become full blocks of the roof, as often as it
  // takes, like fixRoofEdges; then the roof edges are checked again, as a full block can open a seam beside it.
  function fixPyramids() {
    const Pv = (x, y, z) => { if (!inb(x, z) || y < 0 || y >= H) return null; const v = vox[idx(x, y, z)]; return v ? pal[v] : null; };
    const D6 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
    for (let pass = 0; pass < 6; pass++) {
      const bad = pyrLaid.filter(([x, y, z]) => { const p = Pv(x, y, z); return p && p.shape != null && p.cut === 'spire' && D6.some(d => faceSeam(Pv, x, y, z, d)); });
      if (!bad.length) break;
      for (const [x, y, z, roof, s] of bad) { setAbs(x, y, z, roof); mark(x, y, z, 'spire', s); }
    }
  }

  // A grand entrance (phase 5): at each doorway in the outside walls, a pylon 3 across and 3 deep stands
  // either side of it, from the ground to 3 above the wall's top, joined across the front of the door by
  // a lintel two blocks deep. Each pylon has a lamp in its front face at the door's height and a glowing
  // finial on its cap. A doorway gets them only where both pylons and the lintel have open ground on
  // every floor they reach, out of a moat. On a castle only the main doors get them: the keep's and the great
  // hall's, the outermost gate (the barbican's outer door, or else the gate passage's outer side) and a
  // concentric castle's inner gate; where none of those has room, the gate's inner side, onto the bailey.
    function grandEntrance() {
    const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
    const nameOf = e => (lay.spaces.find(s => s.id === e.space) || {}).name || '';
    const outward = e => { const [ox, oz] = OUTV[e.side], [x, z] = e.cells[0]; return ox * (x - (W - 1) / 2) + oz * (z - (L - 1) / 2) > 0; };
    const barbican = (lay.entrances || []).some(e => /^Barbican/.test(nameOf(e)));
    const main = e => { const n = nameOf(e); return /^(Keep|Great Hall)\b/.test(n) || /^Inner Gate Passage/.test(n) || (outward(e) && (barbican ? /^Barbican/.test(n) : /^(Outer )?Gate Passage/.test(n))); };
    const ents = (lay.entrances || []).filter(e => !e.dock);        // (a factory's dock has its own canopy)
    if (!castleStyle) ents.forEach(place);
    else if (!ents.filter(main).map(place).some(Boolean)) ents.filter(e => !outward(e) && /^(Outer )?Gate Passage/.test(nameOf(e))).forEach(place);
  }
  // the pylons and lintel at one doorway, if they have room; true if built
  function place(e) {
    const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
    const g = lay.ground, lamp = noLights ? role('base') : role('light');
    {
      const [ox, oz] = OUTV[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;   // out, and along the wall
      const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts);
      const [wx, wz] = e.cells[0];                                          // a cell of the wall line
      const cell = (t, d) => [tx ? t : wx + ox * d, tz ? t : wz + oz * d];  // t along the wall, d out from it
      const wallTop = Math.max(...[t0 - 1, t1 + 1].map(t => { const [x, z] = cell(t, 0); return wallTops[0][at(x, z)]; }));
      if (!(wallTop > F)) return false;
      const top = wallTop + 3;
      const pylon = [], lintel = [];
      for (const [a, b] of [[t0 - 3, t0 - 1], [t1 + 1, t1 + 3]]) for (let t = a; t <= b; t++) for (let d = 1; d <= 3; d++) pylon.push([...cell(t, d), t, d, a]);
      for (let t = t0; t <= t1; t++) for (const d of [2, 3]) lintel.push(cell(t, d));
      const open = ([x, z]) => inb(x, z) && !(g && g[at(x, z)] === GROUND.MOAT) && storeys.every(st => st.y > top || plans[st.k].T(x, z) === OUT);
      if (!pylon.every(open) || !lintel.every(open)) return false;
      const doorTop = F + Math.max(2, cfg.doorH | 0);
      for (const [x, z, t, d, a] of pylon) {
        const mid = t === a + 1, front = d === 3;
        for (let y = F + 1; y <= top; y++) setAbs(x, y, z, y === F + 1 ? role('skirting') : front && mid && y === doorTop ? lamp : role('pillar'));
        setAbs(x, top + 1, z, role('base'));
        if (mid && d === 2) { setAbs(x, top + 2, z, role('base')); setAbs(x, top + 3, z, role('bar')); }
      }
      for (const [x, z] of lintel) for (let y = top - 1; y <= top; y++) setAbs(x, y, z, y === top ? role('base') : role('frame'));
      return true;
    }
  }

  // A perimeter wall (phase 5) on the plot's edge (lay.wall, from plans.js): 4 high with a coping, a post
  // every 8 blocks and at each corner standing 2 higher with a lamp on top, and the gate (lay.wall.gate,
  // left open) between two taller posts with lamps, joined by a lintel over a gate 9 or less across.
  // Panelled (pyramid phase 6): the posts are buttresses every 4 blocks, every other one lit, with a false door
  // (posts and a lintel of the frame block round an accent panel) every 16 blocks along each side.
  function perimeterWall() {
    const gate = new Set(lay.wall.gate), lamp = noLights ? role('base') : role('light'), panels = !!cfg.panelledWall, doors = [];
    const edge = (x, z) => !x || !z || x === W - 1 || z === L - 1;
    const t = (x, z) => (!z || z === L - 1) ? alongX(x) : alongZ(z);
    const corner = (x, z) => (!x || x === W - 1) && (!z || z === L - 1);
    const byGate = (x, z) => D4.some(([, dx, dz]) => inb(x + dx, z + dz) && gate.has(at(x + dx, z + dz)));
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!edge(x, z) || gate.has(at(x, z)) || plans[0].T(x, z) !== OUT) continue;
      // (panelled: how far along the side from its middle, so the panels mirror)
      const gp = byGate(x, z), n = (!z || z === L - 1 ? W : L) - 1, d = Math.floor(Math.abs((!z || z === L - 1 ? x : z) - n / 2));
      const post = gp || corner(x, z) || (panels ? d % 4 === 0 : t(x, z) % 8 === 0);
      const top = F + (gp ? 7 : post ? 6 : 5);
      for (let y = F + 1; y < top; y++) setAbs(x, y, z, y === F + 1 ? role('skirting') : role(post ? 'pillar' : 'wall'));
      setAbs(x, top, z, post && !(panels && !gp && !corner(x, z) && d % 8) ? lamp : role('base'));
      if (gp) setAbs(x, top + 1, z, role('base'));
      if (panels && !post && d % 16 > 8 && d % 16 < 12) doors.push([x, z, d]);
    }
    // the false doors: 3 wide between two buttresses, whole ones only (none cut short by the gate or a corner)
    const plainAt = new Map(doors.map(c => [at(c[0], c[1]), c]));
    for (const [x, z, d] of doors) {
      if (d % 16 !== 10) continue;
      const along = !z || z === L - 1 ? [1, 0] : [0, 1];
      const cells = [-1, 0, 1].map(s => plainAt.get(at(x + s * along[0], z + s * along[1])));
      if (!cells.every(Boolean)) continue;
      cells.forEach(([cx, cz], j) => { for (let y = F + 2; y <= F + 4; y++) setAbs(cx, y, cz, role(j === 1 && y < F + 4 ? 'accent' : 'frame')); });
    }
    // the gate stays clear (a street-lamp pole on its walk goes), with a lintel over a narrow one, at the gate
    // posts' height
    const cells = lay.wall.gate.map(i => [i % W, (i / W) | 0]);
    for (const [x, z] of cells) for (let y = F + 1; y <= F + 6; y++) setAbs(x, y, z, 0);
    if (outdoor) { outdoor.poleSpots = outdoor.poleSpots.filter(([x, z]) => !gate.has(at(x, z)) && !edge(x, z)); if (outdoor.poles) outdoor.poles = outdoor.poleSpots.length; }
    if (cells.length && cells.length <= 9) for (const [x, z] of cells) { setAbs(x, F + 7, z, role('frame')); setAbs(x, F + 8, z, role('base')); }
  }

  // A causeway between two buildings (districts, pyramid phase 6): a paved way as wide as the doorways it joins
  // (3 to 5), raised a block, from one building's outside doorway to another's, with a wall 2 high along each side
  // and a lamp in it every 6 blocks. The first two rows before each doorway stay level with the ground and open at
  // the sides, then a row of steps goes up. It never crosses a street or lies on a sidewalk (it would
  // shut the road); where a path crosses it the walls stop, with steps up on each side. Of all the pairs of doorways it can join, it takes the largest buildings
  // that are not far apart, where most of its sides can be walled (or else the most walled one, along a street); it
  // never cuts any ground off from the rest. A mirrored plan gets the mirror image too.
  function districtCauseway() {
    const P0 = plans[0], g = lay.ground, G = GROUND, V = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
    const none = () => { warnings.push('No two buildings had open ground between their doorways for a causeway: it does not cross streets.'); return null; };
    const street = i => g[i] === G.ROAD || g[i] === G.LINE || g[i] === G.WALK || g[i] === G.PATH;
    const areaOf = new Map();
    const bld = e => { const s = lay.spaces.find(q => q.id === e.space); return !s ? `s${e.space}` : s.bld != null ? `b${s.bld}` : `s${s.id}`; };
    for (const s of lay.spaces) if (s.area > 0) { const b = s.bld != null ? `b${s.bld}` : `s${s.id}`; areaOf.set(b, (areaOf.get(b) || 0) + s.area); }
    // ground to build on: open, and clear above but for a street-lamp pole, which gives way to the causeway's lamps
    const poles = new Set((outdoor ? outdoor.poleSpots : []).map(([x, z]) => at(x, z)));
    const free = new Uint8Array(W * L);
    if (g) for (let z = 2; z < L - 2; z++) for (let x = 2; x < W - 2; x++) {
      const i = at(x, z);
      if (!g[i] || g[i] === G.MOAT || g[i] === G.ROAD || g[i] === G.LINE || g[i] === G.WALK || P0.T(x, z) !== OUT || !vox[idx(x, F, z)]) continue;
      let ok = true;
      if (!poles.has(i)) for (let y = F + 1; y <= F + 6 && ok; y++) if (vox[idx(x, y, z)]) ok = false;
      if (ok) free[i] = 1;
    }
    const ends = (lay.entrances || []).map(e => {
      const [ox, oz] = V[e.side], tx = oz ? 1 : 0, ts = e.cells.map(([x, z]) => tx ? x : z), t0 = Math.min(...ts), n = ts.length;
      const w = Math.max(3, Math.min(5, n)), a = t0 + ((n - w) >> 1), [wx, wz] = e.cells[0];
      // the square before the doorway, w each way: its corner nearest 0, 0
      return { e, b: bld(e), w, ox, oz, x: tx ? a : ox > 0 ? wx + 1 : wx - w, z: tx ? (oz > 0 ? wz + 1 : wz - w) : a, t0, t1: t0 + n - 1 };
    });
    // (each doorway keeps the ground 3 out from it clear of a causeway that is not its own)
    const front = new Int16Array(W * L).fill(-1);
    ends.forEach((q, k) => { for (const [cx, cz] of q.e.cells) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (inb(cx + dx, cz + dz)) front[at(cx + dx, cz + dz)] = k; });
    const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    // the cheapest way for a w by w square from one doorway to another: short, with few turns
    const route = (p, q, pi, qi) => {
      const w = p.w, okAt = new Int8Array(W * L).fill(-1);
      const fits = (x, z) => {
        if (x < 2 || z < 2 || x + w > W - 2 || z + w > L - 2) return false;
        const i = at(x, z);
        if (okAt[i] < 0) {
          okAt[i] = 1;
          for (let dz = -1; dz <= w && okAt[i]; dz++) for (let dx = -1; dx <= w; dx++) {
            const j = at(x + dx, z + dz), f = front[j], deck = dx >= 0 && dz >= 0 && dx < w && dz < w;
            if ((f >= 0 && f !== pi && f !== qi) || (deck && !free[j])) { okAt[i] = 0; break; }
          }
        }
        return okAt[i] === 1;
      };
      const d0 = DIR.findIndex(d => d[0] === p.ox && d[1] === p.oz), d1 = DIR.findIndex(d => d[0] === -q.ox && d[1] === -q.oz);
      const MAX = 130, cost = new Map(), from = new Map(), B = Array.from({ length: MAX + 1 }, () => []);
      const s = at(p.x, p.z) * 4 + d0, goal = at(q.x, q.z) * 4 + d1;
      if (!fits(p.x, p.z) || !fits(q.x, q.z)) return null;
      cost.set(s, 0); B[0].push(s);
      for (let c = 0; c <= MAX; c++) for (let k = 0; k < B[c].length; k++) {
        const u = B[c][k];
        if (cost.get(u) !== c) continue;
        if (u === goal) { const out = [u >> 2]; for (let v = u; from.has(v);) { v = from.get(v); out.push(v >> 2); } return { cells: [...new Set(out)].reverse(), c }; }
        const d = u % 4, x = (u >> 2) % W, z = ((u >> 2) / W) | 0;
        for (let n = 0; n < 4; n++) {
          if (n === (d ^ 1)) continue;
          const nx = x + DIR[n][0], nz = z + DIR[n][1], nc = c + 1 + (n !== d ? 4 : 0) + (inb(nx, nz) && street(at(nx, nz)) ? 1 : 0);
          if (nc > MAX || !fits(nx, nz)) continue;
          const v = at(nx, nz) * 4 + n;
          if (cost.has(v) && cost.get(v) <= nc) continue;
          cost.set(v, nc); from.set(v, u); B[nc].push(v);
        }
      }
      return null;
    };
    const pairs = [];
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      const p = ends[i], q = ends[j], far = Math.abs(p.x - q.x) + Math.abs(p.z - q.z);
      if (p.b === q.b || p.w !== q.w || far < 7 || far > 60) continue;
      pairs.push({ i, j, s: areaOf.get(p.b) + areaOf.get(q.b) - 6 * far });
    }
    pairs.sort((a, b) => b.s - a.s || a.i - b.i || a.j - b.j);
    // which ground can be walked to from the plot's edge, with some cells walled off
    const reach = wall => {
      const seen = new Uint8Array(W * L), q = [];
      const go = (x, z) => { if (!inb(x, z)) return; const i = at(x, z); if (seen[i] || wall[i] || P0.T(x, z) !== OUT || (vox[idx(x, F + 1, z)] && vox[idx(x, F + 2, z)])) return; seen[i] = 1; q.push(i); };
      for (let x = 0; x < W; x++) { go(x, 0); go(x, L - 1); } for (let z = 0; z < L; z++) { go(0, z); go(W - 1, z); }
      if (lay.wall) for (const i of lay.wall.gate) go(i % W, (i / W) | 0);
      while (q.length) { const i = q.pop(), x = i % W, z = (i / W) | 0; for (const [dx, dz] of DIR) go(x + dx, z + dz); }
      return seen;
    };
    const before = pairs.length ? reach(new Uint8Array(W * L)) : null;
    const axes = symAxes(cfg, W, L) || [];
    let best = null;
    for (const { i, j } of pairs.slice(0, 40)) {
      const p = ends[i], q = ends[j], r = route(p, q, i, j);
      if (!r) continue;
      const w = p.w, kind = new Uint8Array(W * L), up = new Map();   // 1 deck, 2 level ground, 3 steps up to the deck
      for (const c of r.cells) for (let dz = 0; dz < w; dz++) for (let dx = 0; dx < w; dx++) kind[c + dx + dz * W] = 1;
      for (const e of [p, q]) for (let d = 0; d < 3; d++) for (let t = 0; t < w; t++) {
        const x = e.ox ? (e.ox > 0 ? e.x + d : e.x + w - 1 - d) : e.x + t, z = e.oz ? (e.oz > 0 ? e.z + d : e.z + w - 1 - d) : e.z + t;
        kind[at(x, z)] = d < 2 ? 2 : 3;
        if (d === 2) up.set(at(x, z), e.ox ? (e.ox > 0 ? 'E' : 'W') : e.oz > 0 ? 'S' : 'N');
      }
      const list = () => { const o = []; for (let c = 0; c < W * L; c++) if (kind[c]) o.push([c, kind[c], up.get(c)]); return o; };
      for (const ax of axes) for (const [c, k, u] of list()) {
        const x = c % W, z = (c / W) | 0, m = ax === 'x' ? at(W - 1 - x, z) : at(x, L - 1 - z);
        if (kind[m] !== 1) kind[m] = k;
        if (u && !up.has(m)) up.set(m, (ax === 'x' ? { E: 'W', W: 'E' } : { N: 'S', S: 'N' })[u] || u);
      }
      const all = list();
      if (all.some(([c]) => !free[c]) || all.filter(([, k]) => k === 1).length < 2 * w) continue;
      // beside the deck and its steps: a wall, or a step up where a street crosses
      const side = new Map(), wall = new Uint8Array(W * L);
      for (const [c, k] of all) {
        if (k === 2) continue;
        const x = c % W, z = (c / W) | 0;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
          const n = at(x + dx, z + dz);
          if (kind[n] || side.has(n) || P0.T(x + dx, z + dz) !== OUT) continue;
          const to = DIR.findIndex(([ax, az]) => kind[at(x + dx + ax, z + dz + az)] === 1);
          const cross = street(n) && to >= 0 && k === 1;
          side.set(n, cross ? 'EWSN'[to] : '');
        }
      }
      // (what stands beside it already, such as a talus, stays)
      for (const [n, s] of side) if (!free[n]) side.delete(n); else if (!s) wall[n] = 1;
      const after = reach(wall);
      let ok = true;
      for (let c = 0; c < W * L && ok; c++) if (before[c] && !after[c] && !wall[c]) ok = false;
      if (!ok) continue;
      const steps = [...side.values()].filter(Boolean).length, open = steps / side.size;
      if (!best || open < best.open) best = { open, p, q, r, w, kind, up, all, side };
      if (open <= 0.5) break;
    }
    if (!best) return none();
    {
      const { p, q, r, w, kind, up, all, side } = best;
      const deck = role('plaza'), lamp = noLights ? role('base') : role('light');
      const order = [...r.cells];
      const step = c => { let best = 0, bd = 1e9; const x = c % W, z = (c / W) | 0; order.forEach((o, n) => { const d = Math.abs(o % W + (w >> 1) - x) + Math.abs(((o / W) | 0) + (w >> 1) - z); if (d < bd) { bd = d; best = n; } }); return best; };
      const img = c => { const x = c % W, z = (c / W) | 0, o = [c]; for (const ax of axes) for (const m of o.slice()) o.push(ax === 'x' ? at(W - 1 - m % W, (m / W) | 0) : at(m % W, L - 1 - ((m / W) | 0))); return o; };
      const gone = i => side.has(i) || kind[i] > 0;
      for (const i of poles) if (gone(i)) for (let y = F + 1; y <= F + 8; y++) setAbs(i % W, y, (i / W) | 0, 0);
      if (outdoor) { outdoor.poleSpots = outdoor.poleSpots.filter(([x, z]) => !gone(at(x, z))); if (outdoor.poles) outdoor.poles = outdoor.poleSpots.length; }
      const lampAt = new Set();
      for (const [n, s] of side) if (!s && step(n) % 6 === 3) for (const m of img(n)) lampAt.add(m);
      for (const [c, k] of all) if (k === 1) setAbs(c % W, F + 1, (c / W) | 0, deck); else if (k === 3) setAbs(c % W, F + 1, (c / W) | 0, stairRef(ascOf(up.get(c)), false));
      for (const [n, s] of side) {
        const x = n % W, z = (n / W) | 0;
        if (s) { setAbs(x, F + 1, z, stairRef(ascOf(s), false)); continue; }
        setAbs(x, F + 1, z, role('skirting')); setAbs(x, F + 2, z, lampAt.has(n) ? lamp : role('wall')); setAbs(x, F + 3, z, role('base'));
      }
      return { from: p.e.cells[0], to: q.e.cells[0], width: w, deck: all.filter(([, k]) => k === 1).map(([c]) => c), walls: [...side].filter(([, s]) => !s).map(([n]) => n), steps: [...side].filter(([, s]) => s).map(([n]) => n) };
    }
  }

  // A necropolis's grounds (pyramid phase 5, lay.necro from layout.js genNecropolis), round its buildings:
  // - the enclosure wall: a ring (or two, 3 apart) a cell in from the plot's edge, 5 high, panelled: a buttress of
  //   the pillar block every 4 blocks standing a block higher, a coping course, and on the outside face a false
  //   door (two posts and a lintel of the frame block) every 16 blocks. The valley temple stands in it as its gate
  //   (without one, a gap on the middle line of the south side).
  // - the causeway's walls: 3 high along both sides of the path from the mortuary temple to the valley temple,
  //   with a coping and a lamp every 6 blocks inside.
  // - the avenue: a statue (a plinth, a shaft and a head in the light bar block) or an obelisk (a plinth, a shaft 5
  //   high and a glowing tip) at each of its spots.
  function necropolisGrounds() {
    const g = lay.necro, T = plans[0].T, lamp = noLights ? role('base') : role('light'), tip = noLights ? role('pillar') : ref(palette.bar || palette.base);
    const free = (x, z) => inb(x, z) && T(x, z) === OUT, solid = (x, z) => (g.solids || []).some(s => x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1);
    solids();
    const SOLID = { 'Mortuary Temple': 'mortuary', 'Valley Temple': 'valley' };
    const has = name => lay.spaces.some(s => s.area > 0 && s.name === name) || (g.solids || []).some(s => s.kind === SOLID[name]);
    if (!has('Mortuary Temple')) warnings.push('There is no room for the temples south of the pyramid: make the plot longer.');
    else if (!has('Valley Temple')) warnings.push('There is no room for the valley temple at the south edge: make the plot longer.');
    if ((cfg.necroSats | 0) > (g.sats | 0)) warnings.push(`There is room for only ${g.sats | 0} of the ${cfg.necroSats | 0} satellite pyramids: make the plot wider.`);
    if (cfg.sacredLake && !g.lake) warnings.push('There is no room for the sacred lake: make the plot longer.');
    if (g.enclosure) {
      const gate = new Set(), mid = (W - 1) / 2;
      if (!has('Valley Temple')) {
        const half = g.causeway ? (g.causeway.x1 - g.causeway.x0 + 2) / 2 : 2.5;
        for (let x = 0; x < W; x++) if (Math.abs(x - mid) < half) for (const r of g.enclosure.rings) gate.add(at(x, L - 1 - r));
      }
      for (const r of g.enclosure.rings) {
        const x0 = r, z0 = r, x1 = W - 1 - r, z1 = L - 1 - r;
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
          if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
          if (!free(x, z) || gate.has(at(x, z)) || solid(x, z)) continue;
          // (counted from the middle of the side, so the panels mirror)
          const ns = z === z0 || z === z1, t = ns ? x - x0 : z - z0, n = ns ? x1 - x0 : z1 - z0, corner = (x === x0 || x === x1) && (z === z0 || z === z1);
          const post = corner || Math.floor(Math.abs(t - n / 2)) % 4 === 0 || D4.some(([, dx, dz]) => gate.has(at(x + dx, z + dz)) || (inb(x + dx, z + dz) && (!free(x + dx, z + dz) || solid(x + dx, z + dz))));
          const top = F + (post ? 6 : 5);
          for (let y = F + 1; y < top; y++) setAbs(x, y, z, y === F + 1 ? role('skirting') : role(post ? 'pillar' : 'wall'));
          setAbs(x, top, z, role('base'));
        }
        // the false doors, on the outer ring's outside face: every 16 blocks along each side, clear of the corners
        if (r !== g.enclosure.rings[0]) continue;
        const sides = [[x0, z0, 1, 0, 0, -1, x1 - x0], [x0, z1, 1, 0, 0, 1, x1 - x0], [x0, z0, 0, 1, -1, 0, z1 - z0], [x1, z0, 0, 1, 1, 0, z1 - z0]];
        for (const [sx, sz, tx, tz, ox, oz, n] of sides) {
          const ts = [];
          for (let off = 8; off <= n / 2 - 8; off += 16) ts.push(Math.floor(n / 2 - off), Math.ceil(n / 2 + off));
          for (const t of ts) {
            const cells = [t - 1, t, t + 1].map(u => [sx + tx * u, sz + tz * u]);
            if (!cells.every(([x, z]) => free(x, z) && !gate.has(at(x, z)) && vox[idx(x, F + 2, z)]) || !cells.every(([x, z]) => !inb(x + ox, z + oz) || free(x + ox, z + oz))) continue;
            cells.forEach(([x, z], j) => { for (let y = F + 2; y <= F + 4; y++) setAbs(x, y, z, j !== 1 || y === F + 4 ? role('frame') : role('wall')); });
          }
        }
      }
    }
    const cw = g.causeway;
    if (cw && g.causewayWalls) for (const x of [cw.x0 - 1, cw.x1 + 1]) for (let z = cw.z0; z <= cw.z1; z++) {
      if (!free(x, z)) continue;
      for (let y = F + 1; y <= F + 3; y++) setAbs(x, y, z, y === F + 3 ? role('base') : (z - cw.z0) % 6 === 3 && y === F + 2 ? lamp : role('wall'));
    }
    for (const [x, z, h] of g.avenue) {
      if (!free(x, z) || vox[idx(x, F + 1, z)]) continue;
      setAbs(x, F + 1, z, role('base'));
      if (g.avenueKind !== 'statues') { for (let y = F + 2; y < F + (h || 7); y++) setAbs(x, y, z, role('pillar')); setAbs(x, F + (h || 7), z, tip); note('obelisk', x, F + 1, z, { h: h || 7 }); }
      else { setAbs(x, F + 2, z, role('pillar')); setAbs(x, F + 3, z, role('pillar')); setAbs(x, F + 4, z, tip); note('statue', x, F + 1, z, { face: (2 * x < W - 1) === !!g.causewayWalls ? 'W' : 'E' }); }
    }
  }
  // Mostly decoration (pyramid phase 7): a necropolis's other buildings as solid landmarks (lay.necro.solids): small
  // pyramids, stepped or smooth as the main one's faces; mastabas, low benches with a false door in the south side;
  // the temples, blocks (the valley temple the taller) that the way in to the pyramid passes straight through. A lamp every few blocks in the flat tops.
  function solids() {
    const lamp = noLights ? null : role('light'), caseB = palette.spire || palette.slope || palette.base, tip = noLights ? caseB : palette.bar || caseB;
    const smooth = AC && (shell ? cfg.pyramidFaces !== 'stepped' : cfg.pyramidRoof === 'smooth');
    for (const s of lay.necro.solids || []) {
      const mid2 = [s.x0 + s.x1, s.z0 + s.z1], y1 = F + 1;
      const each = (d, f) => { for (let z = s.z0 + d; z <= s.z1 - d; z++) for (let x = s.x0 + d; x <= s.x1 - d; x++) f(x, z); };
      const falseDoor = (z, h) => { for (let x = s.x0 + 1; x < s.x1; x++) { const m = Math.abs(2 * x - mid2[0]); if (m > (mid2[0] % 2 ? 3 : 2)) continue; for (let y = y1; y < y1 + h; y++) setAbs(x, y, z, m < 2 && y < y1 + h - 1 ? role('accent') : role('frame')); } };
      if (s.kind === 'satellite') {
        each(0, (x, z) => setAbs(x, y1, z, role('base')));
        const n = Math.floor((Math.min(s.x1 - s.x0, s.z1 - s.z0)) / 2) + 1;
        for (let d = 0; d < n; d++) each(d, (x, z) => {
          const blk = d >= n - 2 ? tip : caseB, outs = [x === s.x0 + d && 'W', x === s.x1 - d && 'E', z === s.z0 + d && 'N', z === s.z1 - d && 'S'].filter(Boolean);
          const sh = !smooth || !outs.length || outs.length > 2 || OPP[outs[0]] === outs[1] ? null : outs.length === 1 ? wedgeUp(OPP[outs[0]]) : cornerOutUp(OPP[outs[0]], OPP[outs[1]]);
          setAbs(x, y1 + 1 + d, z, ref(blk, sh && { ...sh, cut: 'spire' }));
          if (sh) pyrLaid.push([x, y1 + 1 + d, z, ref(blk), -1]);
        });
        continue;
      }
      const h = s.kind === 'mastaba' ? 3 : s.kind === 'valley' ? 8 : 6;
      const inGate = x => s.gate && x >= s.gate[0] && x <= s.gate[1];
      each(0, (x, z) => {
        const edge = x === s.x0 || x === s.x1 || z === s.z0 || z === s.z1;
        // (lamps counted from the middle, so mirror images match)
        const lit = lamp && !edge && Math.floor(Math.abs(2 * x - mid2[0]) / 2) % 5 === 0 && Math.floor(Math.abs(2 * z - mid2[1]) / 2) % 5 === 0;
        for (let y = 0; y < h; y++) setAbs(x, y1 + y, z, inGate(x) && y < 5 ? 0 : y === h - 1 ? (lit ? lamp : role('frame')) : inGate(x) && y === 5 && lit ? lamp : role(y ? 'wall' : 'base'));
        if (inGate(x)) setAbs(x, F, z, role('path'));
      });
      if (s.kind === 'mastaba') falseDoor(s.z1, 2);
    }
  }

  // Obelisks (any style): a plinth, a shaft of the pillar block and a glowing tip, 7 high (9 for the middle one
  // of three). Single: one in the middle of each open stretch of plaza, lawn or yard, and of each open
  // courtyard; where a stretch's middle falls between two blocks, a pair either side of it, so a mirrored plan
  // stays mirrored. Threes: three in a row, 3 apart, along the stretch's longer side. Pairs: one either side of
  // each outside doorway, 2 out from the wall and 2 beyond the opening.
  function obelisks() {
    const kind = cfg.obelisks, g = lay.ground, P0 = plans[0], tip = noLights ? role('pillar') : ref(palette.bar || palette.base);
    const clearUp = (x, z, h) => { for (let y = F + 1; y <= F + h + 1; y++) if (y < H && vox[idx(x, y, z)]) return false; return true; };
    const nearDoor = (x, z, r) => { for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (P0.T(x + dx, z + dz) === DOOR) return true; return false; };
    let made = 0;
    const one = (x, z, h) => {
      setAbs(x, F + 1, z, role('base'));
      for (let y = F + 2; y < F + h; y++) setAbs(x, y, z, role('pillar'));
      setAbs(x, F + h, z, tip); note('obelisk', x, F + 1, z, { h });
      made++;
    };
    if (kind === 'pairs') {
      const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
      for (const e of lay.entrances || []) if (!e.dock) {
        const [ox, oz] = OUTV[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0;
        const ts = e.cells.map(([x, z]) => x * tx + z * tz), t0 = Math.min(...ts), t1 = Math.max(...ts), [wx, wz] = e.cells[0];
        const cell = (t, d) => [tx ? t : wx + ox * d, tz ? t : wz + oz * d];
        const ok = ([x, z]) => inb(x, z) && !(g && g[at(x, z)] === GROUND.MOAT) && storeys.every(st => plans[st.k].T(x, z) === OUT) && clearUp(x, z, 7)
          && !(g && (g[at(x, z)] === GROUND.ROAD || g[at(x, z)] === GROUND.LINE));
        // (2 out from the wall, or further, clear of an upper floor that overhangs the doorway)
        for (let d = 2; d <= 2 + Math.max(0, cfg.overhang | 0); d++) {
          const spots = [cell(t0 - 2, d), cell(t1 + 2, d)];
          if (spots.every(ok)) { for (const [x, z] of spots) one(x, z, 7); break; }
        }
      }
      if (!made && (lay.entrances || []).length) warnings.push('No outside doorway had room for a pair of obelisks before it.');
      return;
    }
    // open ground to stand on: plaza, lawn or yard outside, or a courtyard, clear up above, by no doorway
    const OPEN = new Set([GROUND.PLAZA, GROUND.GREEN, GROUND.YARD]);
    const tall = kind === 'threes' ? 9 : 7;
    const ground = (x, z) => inb(x, z) && (P0.T(x, z) === COURT || (P0.T(x, z) === OUT && g && OPEN.has(g[at(x, z)]))) && storeys.every(st => { const t = plans[st.k].T(x, z); return t === OUT || t === COURT; });
    const ok = new Uint8Array(W * L);
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      if (!ground(x, z) || !vox[idx(x, F, z)] || pal[vox[idx(x, F, z)]].id === 'minecraft:water' || nearDoor(x, z, 3) || !clearUp(x, z, tall)) continue;
      let good = true;
      for (let dz = -1; dz <= 1 && good; dz++) for (let dx = -1; dx <= 1 && good; dx++) if (!ground(x + dx, z + dz) || vox[idx(x + dx, F + 1, z + dz)] || !vox[idx(x + dx, F, z + dz)]) good = false;
      if (good) ok[at(x, z)] = 1;
    }
    // the places along one axis: the middle, or (between two blocks) one either side of it
    const around = c => Math.abs(c - Math.round(c)) < 0.25 ? [Math.round(c)] : [Math.floor(c) - 1, Math.ceil(c) + 1];
    const seen = new Uint8Array(W * L);
    for (let i = 0; i < W * L; i++) {
      if (!ok[i] || seen[i]) continue;
      const q = [i], cells = []; seen[i] = 1;
      while (q.length) { const c = q.pop(); cells.push(c); const x = c % W, z = (c / W) | 0; for (const [, dx, dz] of D4) { const j = at(x + dx, z + dz); if (inb(x + dx, z + dz) && ok[j] && !seen[j]) { seen[j] = 1; q.push(j); } } }
      if (cells.length < 9) continue;
      let sx = 0, sz = 0, x0 = W, x1 = 0, z0 = L, z1 = 0;
      for (const c of cells) { const x = c % W, z = (c / W) | 0; sx += x; sz += z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const cx = sx / cells.length, cz = sz / cells.length, xs = around(cx), zs = around(cz);
      let spots = [];
      if (kind === 'threes') {
        // the row runs along the longer side, from a middle on a block (else along the other side, else none)
        const alongX = (x1 - x0 >= z1 - z0 && xs.length === 1) || zs.length > 1;
        const row = alongX ? xs : zs;
        if (row.length > 1) continue;
        for (const o of alongX ? zs : xs) for (const d of [-3, 0, 3]) spots.push(alongX ? [row[0] + d, o, d ? 7 : 9] : [o, row[0] + d, d ? 7 : 9]);
      } else for (const x of xs) for (const z of zs) spots.push([x, z, 7]);
      if (!spots.every(([x, z]) => inb(x, z) && ok[at(x, z)])) continue;
      for (const [x, z, h] of spots) one(x, z, h);
    }
    if (!made) warnings.push('No plaza, lawn, yard or open courtyard had room for an obelisk: it needs open ground 3 across, clear of doorways.');
  }
  // the sacred lake: water 2 deep in its rectangle, held in like a pool, with a coping round it
  function sacredLake(out) {
    const r = lay.necro.lake, cells = [];
    for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (plans[0].T(x, z) === OUT && !vox[idx(x, F + 1, z)]) cells.push([x, z]);
    const laid = pour(cells, F - 1, F, out);
    if (!laid.length) return;
    out.pools++;
    out.lake = laid.length;
  }

  // A talud-tablero plinth (any style, pyramid phase 6), in place of the talus: along the outside of the ground
  // floor's outer walls (not round courtyards or a castle's bailey), a sloped course (the talud) under a framed
  // panel (the tablero): a moulding course over the slope, a course of the wall left open as the panel, and a
  // cornice, 4 high in all, standing in front of any windows and light bars. A run stops in a post (a full
  // column) a cell before a doorway or a corner, so its slopes never end open.
  function taludPlinth() {
    const P0 = plans[0], T = P0.T, y1 = F + 1, yTop = F + 4;
    const frame = ref(palette.frame || palette.base), fill = role('base');
    const outer = new Uint8Array(W * L), q = [];
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if ((x === 0 || z === 0 || x === W - 1 || z === L - 1) && T(x, z) === OUT) { outer[at(x, z)] = 1; q.push(at(x, z)); }
    while (q.length) { const i = q.pop(), x = i % W, z = (i / W) | 0; for (const [, dx, dz] of D4) { const nx = x + dx, nz = z + dz; if (inb(nx, nz) && !outer[at(nx, nz)] && T(nx, nz) === OUT) { outer[at(nx, nz)] = 1; q.push(at(nx, nz)); } } }
    const plain = v => !!v && pal[v].shape == null;
    const runs = new Map();     // outside cell -> outward direction
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      if (T(x, z) !== WALL) continue;
      const outs = D4.filter(([, dx, dz]) => T(x + dx, z + dz) === OUT);
      if (outs.length !== 1) continue;
      const [d, dx, dz] = outs[0], nx = x + dx, nz = z + dz;
      if (!outer[at(nx, nz)]) continue;
      let ok = !emits(vox[idx(nx, F, nz)]) && !(lay.ground && lay.ground[at(nx, nz)] === GROUND.MOAT);
      for (let y = y1; y <= yTop && ok; y++) if (!plain(vox[idx(x, y, z)]) || !airAt(nx, y, nz)) ok = false;
      if (ok) runs.set(at(nx, nz), d);
    }
    const along = (i, d) => d === 'E' || d === 'W' ? [i - W, i + W] : [i - 1, i + 1];
    // (a cell beside something built on the ground, a pylon or a post, is left open)
    for (const [i, d] of [...runs]) if (along(i, d).some(j => runs.get(j) !== d && [0, 1, 2, 3].some(t => vox[idx(j % W, y1 + t, (j / W) | 0)]))) runs.delete(i);
    for (const [i, d] of runs) {
      const x = i % W, z = (i / W) | 0, tx = d === 'E' || d === 'W' ? 0 : 1, tz = 1 - tx;
      const post = [-1, 1].some(s => runs.get(at(x + s * tx, z + s * tz)) !== d);
      for (let y = y1; y <= yTop; y++) {
        if (post) setAbs(x, y, z, y === yTop || y === y1 + 1 ? frame : fill);
        else if (y === y1) setAbs(x, y, z, AC ? shapedRole('base', null, wedgeUp(OPP[d])) : stairRef(ascOf(OPP[d]), false));
        else if (y === y1 + 1 || y === yTop) setAbs(x, y, z, frame);
      }
      outMark(x, y1, z, null);
    }
  }

  // A talus (castle phase 3): a sloped foot, one block high, along the outside of the castle's outer
  // walls (not the bailey's), leaning against the wall. It leaves the ground in front of doorways clear.
  // Without shapes it is a row of stair blocks.
  function talus(P0 = plans[0], y1 = F + 1) {
    const T = P0.T;
    const outer = new Uint8Array(W * L), q = [];
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if ((x === 0 || z === 0 || x === W - 1 || z === L - 1) && T(x, z) === OUT) { outer[at(x, z)] = 1; q.push(at(x, z)); }
    while (q.length) { const i = q.pop(), x = i % W, z = (i / W) | 0; for (const [, dx, dz] of D4) { const nx = x + dx, nz = z + dz; if (inb(nx, nz) && !outer[at(nx, nz)] && T(nx, nz) === OUT) { outer[at(nx, nz)] = 1; q.push(at(nx, nz)); } } }
    const wl = (x, z) => T(x, z) === WALL;
    const stb = palette.stairs || palette.frame, laid = [];
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!outer[at(x, z)] || vox[idx(x, y1, z)]) continue;
      if (D4.some(([, dx, dz]) => T(x + dx, z + dz) === DOOR) || [[1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dz]) => T(x + dx, z + dz) === DOOR)) continue;
      const walls = D4.filter(([, dx, dz]) => wl(x + dx, z + dz)).map(([d]) => d);
      let sh = null, d0 = walls[0];
      if (walls.length === 1) sh = wedgeUp(walls[0]);
      else if (walls.length === 2 && OPP[walls[0]] !== walls[1]) sh = cornerInUp(walls[0], walls[1]);
      else if (!walls.length) {
        const dg = [[1, 1], [1, -1], [-1, 1], [-1, -1]].find(([dx, dz]) => wl(x + dx, z + dz));
        if (!dg) continue;
        const a = dg[0] > 0 ? 'E' : 'W', b2 = dg[1] > 0 ? 'S' : 'N';
        sh = cornerOutUp(a, b2); d0 = a;
      } else continue;
      if (AC) setAbs(x, y1, z, shapedRole('base', null, sh));
      // a stair block keeps its shape: it is not marked for a gradient, which would make it a full block
      else if (/stairs/i.test(stb.id)) { const meta = ((stb.meta | 0) & ~7) | ({ E: 0, W: 1, S: 2, N: 3 })[d0]; const sv = ref({ ...stb, meta }); pal[sv].fixed = true; setAbs(x, y1, z, sv); laid.push([x, z]); continue; }
      else setAbs(x, y1, z, role('base'));
      outMark(x, y1, z, null);
      laid.push([x, z]);
    }
    // where the outline is too tight for the slopes to meet (a recess one or two wide), a piece that would
    // show a slope's open end or meet another at a different angle is a plain block of the base instead
    if (!AC) return;
    const Pv = (x, y, z) => { if (!inb(x, z) || y < 0 || y >= H) return null; const v = vox[idx(x, y, z)]; return v ? pal[v] : null; };
    const bad = laid.filter(([x, z]) => [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]].some(d => faceSeam(Pv, x, y1, z, d)));
    for (const [x, z] of bad) setAbs(x, y1, z, role('base'));
  }

  // ------------------------------------------------ a castle's moat and drawbridge
  // The moat is a dry ditch MD deep: earth below the ground everywhere else on the plot (and under the
  // buildings, unless a basement is there), a bed of the yard block, and banks faced with the base block.
  // It is left dry: the player fills it with water. The drawbridge (lay.bridge) is a deck at ground level
  // over the ditch, framed by beams, with a chain from each corner of its far end up to the gate's wall.
  function digMoat() {
    const g = lay.ground, P0 = plans[0], yb = F - MD, dirt = ref(palette.fillDirt || SOIL.dirt);
    const ditch = i => g[i] === GROUND.MOAT;
    const bed = new Uint8Array(W * L);
    const onBridge = x => lay.bridge && x >= lay.bridge.x0 - 1 && x <= lay.bridge.x1 + 1;
    let earth = 0;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const i = at(x, z);
      if (ditch(i)) {
        // lights down the middle of the bed, every 8 blocks, so nothing spawns in the ditch while it is dry
        const mid = Math.min(x, z, W - 1 - x, L - 1 - z) === 1 + (lay.moat.width >> 1);
        setAbs(x, yb, z, mid && !noLights && stepAt(x, z) % 8 === 0 ? role('light') : role('yard')); bed[i] = 1; for (let y = 0; y < yb; y++) if (!vox[idx(x, y, z)]) { setAbs(x, y, z, dirt); earth++; }
        continue;
      }
      const bank = D4.some(([, dx, dz]) => inb(x + dx, z + dz) && ditch(at(x + dx, z + dz)));
      const top = isB(P0.T(x, z)) ? under[i] : F;     // (the basement, the crypts and the stairs down to them stay open)
      for (let y = 0; y < top; y++) if (!vox[idx(x, y, z)]) { if (bank && y > yb) setAbs(x, y, z, role('base')); else { setAbs(x, y, z, dirt); earth++; } }
      if (bank && P0.T(x, z) === OUT && !onBridge(x) && g[i] !== GROUND.PATH) setAbs(x, F, z, role('base'));   // a stone kerb along the ditch (a causeway keeps its path)
    }
    const b = lay.bridge;
    if (b) {
      const deck = role('bridgeDeck'), beam = role('bridgeFrame'), chain = role('chain');
      for (let z = b.z0 - 1; z <= b.z1 + 1; z++) {
        for (let x = b.x0; x <= b.x1; x++) if (z >= b.z0 && z <= b.z1) { setAbs(x, F, z, deck); note('board', x, F, z, { axis: 'x', end: b.x0 === b.x1 ? 0 : x === b.x0 ? -1 : x === b.x1 ? 1 : 0 }); }
        for (const x of [b.x0 - 1, b.x1 + 1]) { setAbs(x, F, z, beam); note('beam', x, F, z, { strap: (z - b.z0 + 1) % 3 === 0 }); }
      }
      // each chain runs in a straight line from the deck's far corner to the wall either side of the way in,
      // as high up it as the wall allows (at most 45°)
      const zw = b.front + 1, dz = b.z1 - zw;
      for (const x of [b.x0 - 1, b.x1 + 1]) {
        let top = F; while (top + 1 < H && vox[idx(x, top + 1, b.front)]) top++;
        const rise = Math.min(dz, top - F - 1);
        if (dz < 1 || rise < 1) continue;
        let prev = F + 1; const cells = [];
        for (let k = 0; k <= dz; k++) {
          const y = F + 1 + Math.round(rise * k / dz);
          for (let yy = prev; yy <= y; yy++) if (!vox[idx(x, yy, b.z1 - k)]) { setAbs(x, yy, b.z1 - k, chain); cells.push([x, yy, b.z1 - k]); }
          prev = y;
        }
        if (cells.length) note('chain', x, F + 1, b.z1, { dz, rise, front: b.front, cells });
      }
    }
    return { y: yb, bed, earth };
  }

  // ------------------------------------------------ water (phase 5)
  // Every block of water is held in: each side and below is water or a solid block (a basin wall or bed of
  // the base block is laid where there was air). A cell next to something that is not ground (a basement
  // room) gets no water. Water never comes within 2 of the plot's edge (the moat's 1, behind its bank), so
  // nothing spills when the schematic is pasted. Returns the water blocks laid.
  function pour(cells, y0, y1, out) {
    const wv = ref(WATER), wet = new Set(), key = (x, y, z) => idx(x, y, z);
    let list = cells.filter(([x, z]) => inb(x, z) && !(sub && sub[at(x, z)]));
    for (const [x, z] of list) for (let y = y0; y <= y1; y++) wet.add(key(x, y, z));
    // drop cells next to an open basement or the plot's edge until none is left
    for (let changed = true; changed;) {
      changed = false;
      list = list.filter(([x, z]) => {
        const bad = x < 1 || z < 1 || x > W - 2 || z > L - 2 || D4.some(([, dx, dz]) => sub && inb(x + dx, z + dz) && sub[at(x + dx, z + dz)]);
        if (bad) { for (let y = y0; y <= y1; y++) wet.delete(key(x, y, z)); changed = true; }
        return !bad;
      });
    }
    for (const [x, z] of list) for (let y = y0; y <= y1; y++) setAbs(x, y, z, wv);
    const seal = role('base');
    for (const [x, z] of list) for (let y = y0; y <= y1; y++) {
      for (const [, dx, dz] of D4) { const nx = x + dx, nz = z + dz; if (inb(nx, nz) && !wet.has(key(nx, y, nz)) && !vox[idx(nx, y, nz)]) setAbs(nx, y, nz, seal); }
      if (y === y0 && y0 > 0 && !vox[idx(x, y0 - 1, z)]) setAbs(x, y0 - 1, z, seal);
    }
    if (outdoor) for (const [x, z] of list) outdoor.paved[at(x, z)] = 0;
    out.cells += list.length * (y1 - y0 + 1);
    return list;
  }

  // The castle's moat, filled 2 deep (its top block stays open, one below the kerb); the bed's lights shine
  // up through it. A drawbridge's deck stands over the water.
  function floodMoat(out) {
    const cells = [];
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (moat.bed[at(x, z)]) cells.push([x, z]);
    const yb = moat.y;
    // the moat lies 1 in from the edge, behind a bank on the edge: that bank holds it
    const wv = ref(WATER), seal = role('base');
    let n = 0;
    for (const [x, z] of cells) for (let y = yb + 1; y <= yb + 2; y++) if (!vox[idx(x, y, z)]) { setAbs(x, y, z, wv); n++; }
    for (const [x, z] of cells) for (let y = yb + 1; y <= yb + 2; y++) for (const [, dx, dz] of D4) {
      const nx = x + dx, nz = z + dz;
      if (inb(nx, nz) && !vox[idx(nx, y, nz)]) setAbs(nx, y, nz, seal);
    }
    out.moat = n; out.cells += n;
  }

  // The courtyards with a way in (yards.js): paving, and a garden, a pool, a monument or a greenhouse
  function courtyards(out) {
    const yard = notes.yard = new Uint8Array(W * L), KIND = { green: GROUND.GREEN, path: GROUND.PATH, sidewalk: GROUND.WALK, plaza: GROUND.PLAZA, floor: GROUND.PLAZA, light: GROUND.WALK };
    const lamp = role('streetLight'), partOf = part => part === 'yardLog' ? ref(palette.yardLog || palette.pillar) : part === 'yardLeaf' ? ref(palette.yardLeaf || palette.green || palette.base) : role(part);
    for (const { cells, box, across, doors, look, ways } of [...(lay.yards || []), ...squares]) {
      const open = cells.map(c => [c % W, (c / W) | 0]).filter(([x, z]) => !vox[idx(x, F + 1, z)]);
      let high = H;
      for (const [x, z] of open) for (let y = F + 2; y < F + high + 1; y++) if (y >= H || vox[idx(x, y, z)]) { high = y - F - 1; break; }
      const d = yardDesign({ cells: open, box, across, look: look || yardIs, high, doors, tiles: fine, giant: !!cfg.giantFlowers, ways });
      for (const [x, z, part] of d.ground) { setAbs(x, F, z, part === 'light' && noLights ? role('sidewalk') : role(part)); outdoor.paved[at(x, z)] = 1; yard[at(x, z)] = KIND[part] || 0; }
      for (const [x, y, z, part] of d.blocks) { if (y === 1) outdoor.paved[at(x, z)] = 0; setAbs(x, F + y, z, partOf(part)); }
      for (const [x, z] of d.lamps) note('lamp', x, F + 1, z);
      for (const [x, z, face] of d.statues) note('statue', x, F + 1, z, { face });
      for (const [x, y, z, what, which] of d.sown) note('sown', x, F + y, z, { what, which });
      for (const q of d.pieces) note('piece', q.x, F + 1, q.z, q);
      for (const { cells: wet, middle: [x0, z0, x1, z1], wide, great } of d.pools) {
        const laid = pour(wet, F - 1, F, out);
        if (!laid.length) continue;
        out.pools++; note('water', laid[0][0], F, laid[0][1], { cells: laid });
        // the fountain: a column in the water with a lamp on top, 2 wide where the middle falls between two blocks
        if (wide < 5 || high < 4 || pal[vox[idx(x0, F, z0)]].id !== 'minecraft:water') continue;
        for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { for (let y = F - 1; y <= F + 1; y++) setAbs(x, y, z, role('pillar')); setAbs(x, F + 2, z, role('base')); setAbs(x, F + 3, z, noLights ? role('base') : lamp); }
        // (in a great basin two bowls of water round a taller column; with fine detail outside, the carved fountain stands there)
        if (great && high >= 8 && !cfg.outsideTiles) for (let x = x0 - 4; x <= x1 + 4; x++) for (let z = z0 - 4; z <= z1 + 4; z++) {
          const r = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)), top = noLights ? role('base') : lamp;
          if (r <= 3.7) { setAbs(x, F + 2, z, role('base')); setAbs(x, F + 3, z, r > 2.6 ? role('base') : r ? ref(WATER) : role('pillar')); }
          if (!r) { setAbs(x, F + 4, z, role('pillar')); setAbs(x, F + 6, z, role('pillar')); setAbs(x, F + 7, z, top); }
          if (r <= 1.5) setAbs(x, F + 5, z, role('base'));
        }
        out.fountains++;
        note('fountain', x0, F + 1, z0, { wide, two: [x1 - x0, z1 - z0] });
      }
      if (!squares.some(q => q.cells === cells)) out.yards++;
    }
  }

  // Pools, fountains, canals and footbridges on the open ground, and pools in the courtyards of the ground
  // floor. Each sits in one area of ground of a kind, at least 2 from any other ground, building or
  // doorway: the largest rectangle there (most central if several), and its mirror images on a mirrored
  // plan, so a symmetric plan stays symmetric.
  //  - plazas (and a single building's walled yard): a pool, at most 7 by 21, with a fountain (a column
  //    with a lamp on top) in the middle of one 5 or more across;
  //  - lawns: a canal 3 wide down the long way of a stretch 7 by 13 or more, with a footbridge across its
  //    middle; on a smaller lawn (5 by 5 or more), a pond.
  // Water is 2 deep, its top flush with the ground.
  function waterFeatures(out) {
    const g = lay.ground, P0 = plans[0], y0 = F - 1, y1 = F;
    const axes = symAxes(cfg, W, L) || [];
    const lamp = noLights ? role('base') : role('light');
    const used = new Uint8Array(W * L);
    for (const q of squares) for (const c of q.cells) used[c] = 1;   // (it has its own design)
    // pools in the ground floor's courtyards: the whole courtyard, if it is open below
    for (const cells of lay.courts || []) {
      if (lay.yards?.some(y => y.cells === cells)) continue;      // (one with a way in has its own design)
      const cl = cells.map(c => [c % W, (c / W) | 0]).filter(([x, z]) => P0.T(x, z) === COURT && !vox[idx(x, F, z)] && !vox[idx(x, F + 1, z)]);
      if (cl.length < 4) continue;
      const laid = pour(cl, y0, y1, out);
      if (laid.length) { out.courts++; note('water', laid[0][0], F, laid[0][1], { cells: laid }); }
    }
    if (!g) return;
    const nearDoor = new Uint8Array(W * L);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (P0.T(x, z) === DOOR) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (inb(x + dx, z + dz)) nearDoor[at(x + dx, z + dz)] = 1;
    const kinds = [[GROUND.PLAZA, 'pool']];
    if (lay.wall && !STYLES[cfg.style]?.district) kinds.push([GROUND.YARD, 'pool']);
    kinds.push([GROUND.GREEN, 'canal']);
    for (const [kind, use] of kinds) {
      // the cells of this ground at least 2 from any other (or the plot's edge), clear above, by no doorway
      const ok = new Uint8Array(W * L);
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        const i = at(x, z);
        if (nearDoor[i] || used[i]) continue;
        let good = true;
        for (let dz = -2; dz <= 2 && good; dz++) for (let dx = -2; dx <= 2 && good; dx++) {
          const nx = x + dx, nz = z + dz;
          if (!inb(nx, nz) || g[at(nx, nz)] !== kind || P0.T(nx, nz) !== OUT || (outdoor && !outdoor.paved[at(nx, nz)])) good = false;
          else if (vox[idx(nx, F + 1, nz)] && Math.max(Math.abs(dx), Math.abs(dz)) <= 1) good = false;   // a pole, a post, a pylon
        }
        if (good && !vox[idx(x, F + 1, z)]) ok[i] = 1;
      }
      // each connected area of it
      const comp = new Int32Array(W * L).fill(-1), areas = [];
      for (let i = 0; i < W * L; i++) {
        if (!ok[i] || comp[i] >= 0) continue;
        const q = [i], cells = []; comp[i] = areas.length;
        while (q.length) { const c = q.pop(); cells.push(c); const x = c % W, z = (c / W) | 0; for (const [, dx, dz] of D4) { const j = at(x + dx, z + dz); if (inb(x + dx, z + dz) && ok[j] && comp[j] < 0) { comp[j] = areas.length; q.push(j); } } }
        areas.push(cells);
      }
      for (const cells of areas) {
        if (cells.some(c => used[c])) continue;
        const r = bestRect(cells, comp[cells[0]], comp);
        if (!r) continue;
        const w = r.x1 - r.x0 + 1, l = r.z1 - r.z0 + 1, sh = Math.min(w, l), lg = Math.max(w, l);
        let plan = null;
        if (use === 'pool' && sh >= 3) plan = 'pool';
        else if (use === 'canal' && sh >= 7 && lg >= 13) plan = 'canal';
        else if (use === 'canal' && sh >= 5) plan = 'pond';
        if (!plan) continue;
        for (const rr of mirrors(r)) {
          if (!rectFree(rr, ok)) continue;
          feature(plan, rr);
          for (let z = rr.z0 - 2; z <= rr.z1 + 2; z++) for (let x = rr.x0 - 2; x <= rr.x1 + 2; x++) if (inb(x, z)) used[at(x, z)] = 1;
        }
      }
    }

    function rectFree(r, ok) {
      for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (!inb(x, z) || !ok[at(x, z)] || used[at(x, z)]) return false;
      return true;
    }
    // the rectangle and its mirror images across the plan's mirror axes (each once)
    function mirrors(r) {
      const list = [r], seen = new Set([`${r.x0},${r.z0},${r.x1},${r.z1}`]);
      for (const ax of axes) for (const q of list.slice()) {
        const m = ax === 'x' ? { x0: W - 1 - q.x1, x1: W - 1 - q.x0, z0: q.z0, z1: q.z1 } : { x0: q.x0, x1: q.x1, z0: L - 1 - q.z1, z1: L - 1 - q.z0 };
        const k = `${m.x0},${m.z0},${m.x1},${m.z1}`;
        if (!seen.has(k)) { seen.add(k); list.push(m); }
      }
      return list;
    }
    // the largest rectangle of the area (histogram method), the most central of equal ones, trimmed to the
    // largest feature size and kept centred
    function bestRect(cells, id, comp) {
      let x0 = W, z0 = L, x1 = -1, z1 = -1;
      for (const c of cells) { const x = c % W, z = (c / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      const cw = x1 - x0 + 1, hgt = new Int32Array(cw);
      let best = null;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      for (let z = z0; z <= z1; z++) {
        for (let k = 0; k < cw; k++) hgt[k] = comp[at(x0 + k, z)] === id ? hgt[k] + 1 : 0;
        const st = [];
        for (let k = 0; k <= cw; k++) {
          const h = k < cw ? hgt[k] : 0;
          let start = k;
          while (st.length && st[st.length - 1][1] >= h) {
            const [s0, hh] = st.pop();
            const r = { x0: x0 + s0, x1: x0 + k - 1, z0: z - hh + 1, z1: z }, a = (r.x1 - r.x0 + 1) * hh;
            const d = Math.abs((r.x0 + r.x1) / 2 - mx) + Math.abs((r.z0 + r.z1) / 2 - mz);
            if (hh > 0 && (!best || a > best.a || (a === best.a && d < best.d - 1e-9))) best = { ...r, a, d };
            start = s0;
          }
          st.push([start, h]);
        }
      }
      if (!best) return null;
      // at most 7 across the short way and 21 the long way, centred in what was found
      const clip = (a0, a1, n) => { const len = a1 - a0 + 1; if (len <= n) return [a0, a1]; const s = a0 + ((len - n) >> 1); return [s, s + n - 1]; };
      const wide = best.x1 - best.x0 >= best.z1 - best.z0;
      const [ax0, ax1] = clip(best.x0, best.x1, wide ? 21 : 7), [az0, az1] = clip(best.z0, best.z1, wide ? 7 : 21);
      return { x0: ax0, x1: ax1, z0: az0, z1: az1 };
    }
    function feature(kind, r) {
      const w = r.x1 - r.x0 + 1, l = r.z1 - r.z0 + 1, along = w >= l ? 'x' : 'z';
      const cells = [];
      if (kind === 'canal') {
        // 3 wide down the middle of the long way
        const c = along === 'x' ? (r.z0 + r.z1) >> 1 : (r.x0 + r.x1) >> 1;
        for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) if (Math.abs((along === 'x' ? z : x) - c) <= 1) cells.push([x, z]);
      } else for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) cells.push([x, z]);
      // a coping of the base block round the water, flush with the ground
      const wet = new Set(cells.map(([x, z]) => at(x, z)));
      const laid = pour(cells, y0, y1, out);
      if (!laid.length) return;
      for (const [x, z] of laid) for (const [, dx, dz] of [...D4, [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (inb(nx, nz) && !wet.has(at(nx, nz)) && !vox[idx(nx, F + 1, nz)] && outdoor?.paved[at(nx, nz)]) setAbs(nx, F, nz, role('base'));
      }
      note('water', laid[0][0], F, laid[0][1], { cells: laid });
      if (kind === 'pool' || kind === 'pond') out.pools++;
      // a fountain: a column standing in the water, with a lamp on top
      if (kind === 'pool' && Math.min(w, l) >= 5) {
        const cx = (r.x0 + r.x1) >> 1, cz = (r.z0 + r.z1) >> 1;
        for (let y = y0; y <= F + 1; y++) setAbs(cx, y, cz, role('pillar'));
        setAbs(cx, F + 2, cz, role('base')); setAbs(cx, F + 3, cz, lamp); note('fountain', cx, F + 1, cz, { wide: Math.min(w, l) });
        // (a long pool has a smaller one on either side of it, standing on a column under the water)
        const far = Math.round(Math.max(w, l) * 0.3);
        if (fine && cfg.outsideTiles && far * 16 > 5 * Math.min(w, l) + 24) for (const s of [-far, far]) {
          const [x, z] = along === 'x' ? [cx + s, cz] : [cx, cz + s];
          if (vox[idx(x, F + 1, z)]) continue;
          for (let y = y0; y <= F; y++) setAbs(x, y, z, role('pillar'));
          note('fountain', x, F + 1, z, { side: true });
        }
        out.fountains++;
      }
      if (kind === 'canal') {
        out.canals++;
        // a footbridge across the middle: a deck 4 long (5 on a canal of odd length, so it stands in its middle) over the water at ground level (the water runs on
        // under it), railings along both sides, open at the ends
        const m = along === 'x' ? (r.x0 + r.x1) >> 1 : (r.z0 + r.z1) >> 1;
        const c = along === 'x' ? (r.z0 + r.z1) >> 1 : (r.x0 + r.x1) >> 1;
        const deck = role('bridgeDeck'), rail = role('bridgeFrame'), a0 = m - (along === 'x' ? w % 2 : l % 2) - 1, a1 = m + 2;
        for (let a = a0; a <= a1; a++) for (let b = c - 2; b <= c + 2; b++) {
          const [x, z] = along === 'x' ? [a, b] : [b, a];
          setAbs(x, F, z, deck); note('board', x, F, z, { axis: along, end: a === a0 ? -1 : a === a1 ? 1 : 0 });
          if (outdoor) outdoor.paved[at(x, z)] = 1;
          if ((a === a0 || a === a1) && Math.abs(b - c) <= 1) { setAbs(x, F + 1, z, rail); note('footrail', x, F + 1, z, { axis: along === 'x' ? 'z' : 'x', end: b - c }); }
        }
        out.bridges++;
      }
    }
  }

  // The gatehouse's murder holes: bars in the ceiling of the gate passage, every other block down its
  // middle, where the gatehouse has a floor above the passage.
  function gatehouse() {
    if (!cfg.portcullis || N < 2) return;
    const P0 = plans[0], P1 = plans[1], yc = storeys[1].y, bars = role('portcullis');
    for (const sp of P0.spaces) {
      if (!sp.gate || sp.barbican || !sp.area || !(P1.spaces[sp.id] && P1.spaces[sp.id].area)) continue;
      const b = sp.rects[0], mx = (b.x0 + b.x1) >> 1;
      for (let z = b.z0 + 1; z < b.z1; z += 2) {
        const v = vox[idx(mx, yc, z)];
        if (P0.SID(mx, z) !== sp.id || P1.SID(mx, z) !== sp.id || !v || pal[v].shape != null || (pal[v].flags & 4)) continue;
        setAbs(mx, yc, z, bars); note('hole', mx, yc, z);
      }
    }
  }

  // ------------------------------------------------ earth round the basement
  // Below the ground the plot is open air, so a pasted schematic would leave a pit round a basement.
  // With the option on, every column outside the building's footprint (and its basement's) gets dirt
  // below the ground and grass at it, to meet the terrain round it. Only air is replaced: paving, pillar
  // bases and everything inside the building and its basement stay as they are. Returns the blocks added.
  function fillEarth() {
    const dirt = ref(palette.fillDirt || SOIL.dirt), grass = ref(palette.fillGrass || SOIL.grass);
    let n = 0;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      // (under a building: only below its lowest level)
      const top = isB(plans[0].T(x, z)) ? under[at(x, z)] - 1 : F;
      for (let y = 0; y <= top; y++) if (!vox[idx(x, y, z)]) { vox[idx(x, y, z)] = y === F ? grass : dirt; n++; }
    }
    return n;
  }

  // ------------------------------------------------ service basement
  // An open level under the whole building for cables and pipes: outer walls, pillars under wall
  // junctions, walkways under the corridors, lights on the floor grid and in the outer walls.
  function basement() {
    const bh = F - 1, y0 = CY;
    const sub = new Uint8Array(W * L);
    const isB = (x, z) => { const t = T(x, z); return t === FLOOR || t === WALL || t === DOOR || FC && t === VOID; };
    const wl = t => t === WALL || t === DOOR;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!isB(x, z)) continue;
      const out = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => !isB(x + dx, z + dz)).length;
      const t = T(x, z);
      if (out) {
        const lamp = out === 1 && (((x - cx) % S + S) % S === 0 || ((z - cz) % S + S) % S === 0);
        for (let y = y0; y <= bh; y++) setAbs(x, y, z, lamp && y === bh ? role('light') : role('subWall'));
        continue;
      }
      if (t === WALL && (wl(T(x + 1, z)) || wl(T(x - 1, z))) && (wl(T(x, z + 1)) || wl(T(x, z - 1)))) {
        for (let y = y0; y <= bh; y++) setAbs(x, y, z, role('subWall'));    // pillar under a wall junction
        continue;
      }
      const s = SID(x, z);
      const corr = t === FLOOR && s >= 0 && spaces[s].kind === 'corridor';
      setAbs(x, y0, z, cfg.floorLights && onGrid(x, z) ? role('light') : role(corr ? 'aisle' : 'subFloor'));
      sub[at(x, z)] = 1;
    }
    return sub;
  }

  // ------------------------------------------------ crypt levels
  // Levels below the ground floor (or below the basement) on any layout style but a tomb (pyramid phase 6), each
  // 5 high: outer walls under the building's own, long galleries 3 wide with cross ways, and between them rows of
  // small crypts, 3 by 3 with a doorway on the gallery, and more along the outer walls, a frame round it and a lamp in the back wall. A flight of
  // stairs leads down to each level. The rows are laid out from the middle of the plot, so they mirror with the
  // plan; a crypt that would stand in the way of a flight, or close off part of the level, is left out. Separate
  // buildings each get their own, where there is room for the stairs; the rest stand on solid ground.
  function digCrypts() {
    const { T, SID } = plans[0], isB0 = (x, z) => isB(T(x, z)), out = [];
    const comp = new Int32Array(W * L).fill(-1), comps = [];
    for (let s = 0; s < W * L; s++) {
      if (comp[s] >= 0 || !isB0(s % W, (s / W) | 0)) continue;
      const cells = [s]; comp[s] = comps.length;
      for (let k = 0; k < cells.length; k++) for (const [, dx, dz] of D4) {
        const x = cells[k] % W + dx, z = ((cells[k] / W) | 0) + dz;
        if (inb(x, z) && isB0(x, z) && comp[at(x, z)] < 0) { comp[at(x, z)] = comps.length; cells.push(at(x, z)); }
      }
      comps.push(cells);
    }
    const lvl = Array.from({ length: CN }, (_, k) => ({ y: CY - (k + 1) * CR, h: CR - 1, walk: new Uint8Array(W * L), cells: 0 }));
    let deepest = 0;
    for (const cells of comps) {
      // (below a basement: only where its own stairs come down)
      if (BF && !(used.get(CY) && cells.some(i => used.get(CY)[i]))) continue;
      const ids = new Set(cells.map(i => SID(i % W, (i / W) | 0)));
      const order = spaces.filter(s => s.box && s.area > 0 && s.kind !== 'corridor' && ids.has(s.id)).sort((a, b) => (b.kind === 'hub') - (a.kind === 'hub') || b.area - a.area);
      for (let k = 0; k < CN; k++) {
        const { y, walk } = lvl[k];
        for (const i of cells) {
          const x = i % W, z = (i / W) | 0, edge = D4.filter(([, dx, dz]) => !isB0(x + dx, z + dz)).length;
          if (!edge) { walk[i] = 1; setAbs(x, y, z, role('subFloor')); continue; }
          const lamp = edge === 1 && (((x - cx) % S + S) % S === 0 || ((z - cz) % S + S) % S === 0);
          for (let yy = y; yy < y + CR; yy++) setAbs(x, yy, z, lamp && yy === y + 4 ? role('light') : role('subWall'));
        }
        if (!order.some(s => flight(y, CR, plans[0], plans[0], () => role('subWall'), walk, s.id))) {
          for (const i of cells) { walk[i] = 0; for (let yy = y; yy < y + CR; yy++) setAbs(i % W, yy, (i / W) | 0, 0); }
          break;
        }
        for (const i of cells) under[i] = y;
        deepest = Math.max(deepest, k + 1);
      }
    }
    if (deepest < CN) warnings.push(deepest ? `There was room for the stairs of only ${deepest} of the ${CN} crypt levels: make the rooms larger.` : 'There was no room for stairs down to the crypt levels: make the rooms larger.');
    for (const v of lvl) if (v.walk.some(Boolean)) { cryptRows(v); out.push(v); }
    return out;
  }
  // the crypts of one level: first rows back to back along the longer way of the plot, then crypts along the outer
  // walls wherever there is still room. Each keeps 2 cells clear before its front; a wall between two is shared.
  function cryptRows(v) {
    const { y, walk } = v, occ = used.get(y), alongX = W >= L, N1 = alongX ? W : L, N2 = alongX ? L : W;
    const free = i => walk[i] && !(occ && occ[i]);
    const outer = i => { const x = i % W, z = (i / W) | 0; return !walk[i] && under[i] <= y && isB(plans[0].T(x, z)) && D4.some(([, dx, dz]) => !isB(plans[0].T(x + dx, z + dz))); };
    const taken = new Uint8Array(W * L);             // 1 a wall, 2 a crypt or its doorway, 3 the way before one
    // a crypt whose front wall starts at (x, z), 5 cells along (ax, az), 5 deep along (dx, dz); null if it doesn't fit
    const fit = (x, z, ax, az, dx, dz) => {
      const walls = [], room = [], lane = [];
      for (let j = -2; j < 5; j++) for (let i = 0; i < 5; i++) {
        const px = x + ax * i + dx * j, pz = z + az * i + dz * j, c = at(px, pz);
        if (!inb(px, pz)) return null;
        if (j < 0) { if (!walk[c] || taken[c] === 1 || taken[c] === 2) return null; lane.push(c); continue; }
        const kind = j === 0 ? (i === 2 ? 'door' : i === 1 || i === 3 ? 'jamb' : 'wall') : j === 4 ? (i === 2 ? 'lamp' : 'wall') : i === 0 || i === 4 ? 'wall' : null;
        const solid = kind && kind !== 'door';
        if (solid ? taken[c] > 1 || !(free(c) || (j === 4 || i === 0 || i === 4) && outer(c)) : taken[c] || !free(c)) return null;
        if (kind) walls.push([c, kind]); else room.push(c);
      }
      return { walls, room, lane, on: true };
    };
    const mods = [];
    const take = m => { for (const c of m.lane) taken[c] = 3; for (const [c, k] of m.walls) taken[c] = k === 'door' ? 2 : 1; for (const c of m.room) taken[c] = 2; mods.push(m); };
    // the rows: from the middle out, so they mirror: 4 crypts and a cross way (16) along, two rows and a gallery (12) across
    const from = (n, s, d) => s > 0 ? Math.ceil((n - 1) / 2) + d : Math.floor((n - 1) / 2) - d;
    for (let a = 2; a < N1 / 2; a += 16) for (let q = 0; q < 3; q++) for (let b = 2; b < N2 / 2; b += 12) for (const row of [0, 1]) for (const su of [1, -1]) for (const sw of [1, -1]) {
      const u = from(N1, su, a + q * 4), w = from(N2, sw, row ? b + 8 : b), d = row ? -sw : sw;
      const m = alongX ? fit(u, w, su, 0, 0, d) : fit(w, u, 0, su, d, 0);
      if (m) take(m);
    }
    // along the outer walls, from the middle of the plot out, each with its mirror images
    const back = m => m.walls.slice(-5).every(([c]) => outer(c));
    for (const [ax, az] of [[1, 0], [0, 1]]) for (let e = 0; e < Math.max(W, L); e++) for (let f = 0; f < Math.max(W, L); f++) for (const dd of [1, -1]) for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const x = from(W, sx, ax ? e : f), z = from(L, sz, az ? e : f);
      if (!inb(x, z) || !walk[at(x, z)]) continue;
      const m = fit(x, z, ax * sx, az * sz, az ? dd * sx : 0, ax ? dd * sz : 0);
      if (m && back(m)) take(m);
    }
    // leave out crypts until every part of the level can be walked to
    let solid;
    for (;;) {
      solid = new Map();
      for (const m of mods) if (m.on) for (const [c, k] of m.walls) if (!solid.has(c) || k !== 'wall') solid.set(c, k);
      const clear = i => walk[i] && !vox[idx(i % W, y + 1, (i / W) | 0)], open = i => clear(i) && (!solid.has(i) || solid.get(i) === 'door');
      const seen = new Uint8Array(W * L), whole = new Uint8Array(W * L);
      const fill = (i0, ok, mark) => { const q = [i0]; mark[i0] = 1; for (let n = 0; n < q.length; n++) { const i = q[n], x = i % W, z = (i / W) | 0; for (const [, dx, dz] of D4) { const j = at(x + dx, z + dz); if (inb(x + dx, z + dz) && !mark[j] && ok(j)) { mark[j] = 1; q.push(j); } } } return q; };
      // of each part that was one before the crypts, all but its largest piece is cut off
      const lost = new Set();
      for (let i = 0; i < W * L; i++) if (clear(i) && !whole[i]) {
        const parts = fill(i, clear, whole).filter(j => open(j)).map(j => seen[j] ? null : fill(j, open, seen)).filter(Boolean).sort((p, q) => q.length - p.length);
        for (const p of parts.slice(1)) for (const j of p) for (const c of [j - 1, j + 1, j - W, j + W]) lost.add(c);
      }
      let cut = false;
      for (const m of mods) if (m.on && m.walls.some(([c]) => lost.has(c))) { m.on = false; cut = true; }
      if (!cut) break;
    }
    const kept = mods.filter(m => m.on), rooms = new Set(kept.flatMap(m => m.room)), lamp = noLights ? role('subWall') : role('light');
    v.cells = kept.length;
    for (let i = 0; i < W * L; i++) {
      const x = i % W, z = (i / W) | 0, k = solid.get(i);
      if (!walk[i]) { if (k === 'lamp') setAbs(x, y + 3, z, lamp); continue; }
      const at0 = vox[idx(x, y, z)];
      if (!at0 || pal[at0].fixed) { if (!at0) walk[i] = 0; continue; }   // the opening of a flight down, or its top step
      if (!k || k === 'door') setAbs(x, y, z, cfg.floorLights && onGrid(x, z) ? role('light') : role(rooms.has(i) ? 'subFloor' : 'aisle'));
      if (!k) continue;
      for (let h = k === 'door' ? 4 : 1; h < CR; h++) setAbs(x, y + h, z, h < 5 && (k === 'door' || k === 'jamb') ? role('frame') : k === 'lamp' && h === 3 ? lamp : role('subWall'));
      if (k !== 'door') walk[i] = 0;
    }
  }

  // ------------------------------------------------ service floors
  // The crawl space between floor k and the one above, wherever both floors are built: closed round its
  // edge by the building's own outside wall, pillars under the wall junctions below, the ceiling of
  // floor k as its floor with lights on the grid (they light the rooms below too).
  function serviceFloor(st) {
    const P = plans[st.k], Up = plans[st.k + 1];
    const y0 = st.y + lowH + 1, top = storeys[st.k + 1].y - 1;
    const inZ = (x, z) => inb(x, z) && isB(P.type[at(x, z)]) && isB(Up.type[at(x, z)]);
    const wl = t => t === WALL || t === DOOR;
    const walk = new Uint8Array(W * L);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!inZ(x, z)) continue;
      const out = D4.filter(([, dx, dz]) => !inZ(x + dx, z + dz)).length;
      if (out) {
        // an outside corner: cut at 45° like the walls of the floors above and below it
        if (AC && cfg.roofSlope !== false) {
          const outs = D4.filter(([, dx, dz]) => !inZ(x + dx, z + dz) && P.T(x + dx, z + dz) === OUT).map(([d]) => d);
          if (outs.length === 2 && OPP[outs[0]] !== outs[1]) {
            const sh = wedgeVertical(OPP[outs[0]], OPP[outs[1]]), v = shaped('slope', sh);
            // from the wall top of the floor below, which stays in the base block so the dark line along
            // the top of that wall runs round the corner too
            setAbs(x, y0, z, shaped('base', sh));
            for (let y = y0 + 1; y <= top; y++) setAbs(x, y, z, v);
            continue;
          }
        }
        // the outside of the building runs on unbroken: the same wall, corner pillars and wall bars (in the
        // colour of the room behind them) as the wall of the floor below
        const near = new Set();
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const s = P.SID(x + dx, z + dz); if (s >= 0 && P.T(x + dx, z + dz) === FLOOR) near.add(s); }
        const own = near.size ? P.owner([...near]) : null;
        const horiz = wl(P.T(x + 1, z)) || wl(P.T(x - 1, z)), vert = wl(P.T(x, z + 1)) || wl(P.T(x, z - 1));
        const corner = (horiz && vert) || (!horiz && !vert) || out > 1;
        // no light bars: the crawl space is a plain band between the floors
        const r = corner ? role('pillar', own) : role('wall', own);
        const ext = D4.some(([, dx, dz]) => P.T(x + dx, z + dz) === OUT);   // the outside, not a courtyard
        for (let y = y0 + 1; y <= top; y++) {
          setAbs(x, y, z, r);
          if (r === role('wall', own)) mark(x, y, z, wallPart([...near].some(q => P.spaces[q].round), ext), own);
          else if (ext && r === role('pillar', own)) outMark(x, y, z, own);
        }
        continue;
      }
      const t = P.T(x, z);
      if (t === WALL && (wl(P.T(x + 1, z)) || wl(P.T(x - 1, z))) && (wl(P.T(x, z + 1)) || wl(P.T(x, z - 1)))) {
        for (let y = y0 + 1; y <= top; y++) setAbs(x, y, z, role('subWall'));
        continue;
      }
      if (onGrid(x, z)) setAbs(x, y0, z, role('light'));
      else if (!vox[idx(x, y0, z)]) setAbs(x, y0, z, role('ceiling'));
      walk[at(x, z)] = 1;
    }
    return { k: st.k, y: y0, h: top - y0, walk };
  }

  // A ladder from floor k up through its ceiling into the service floor, against an inside wall (solid
  // and opaque all the way up, so the ladder holds), in the core or the largest room it fits in.
  // the rooms of a plan grouped by building (a room on its own is its own building), largest first
  function buildingsOf(l) {
    const groups = new Map();
    for (const sp of l.spaces) if (sp.box && sp.area > 0 && sp.kind !== 'corridor') {
      const g = sp.bld != null ? `b${sp.bld}` : `s${sp.id}`;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(sp);
    }
    return [...groups.values()].map(g => g.sort((a, b) => b.area - a.area));
  }
  function anyWalk(sv, id) { const P = plans[sv.k]; for (let i = 0; i < W * L; i++) if (sv.walk[i] && P.SID(i % W, (i / W) | 0) === id) return true; return false; }
  function hatch(sv, only = null) {
    const P = plans[sv.k], yL = storeys[sv.k].y, yU = sv.y;
    if (!used.has(yL)) used.set(yL, new Uint8Array(W * L));
    const occ = used.get(yL), occU = used.get(storeys[sv.k + 1].y);
    const dirs = [[0, 1, 2], [0, -1, 3], [1, 0, 4], [-1, 0, 5]];   // wall at (dx, dz) -> ladder meta
    const inner = (x, z) => !D4.some(([, dx, dz]) => { const t = P.T(x + dx, z + dz); return t === OUT || t === COURT || t === VOID; });
    const order = P.spaces.filter(s => s.area > 0 && s.kind !== 'corridor' && (!only || only.includes(s.id))).sort((a, b) => (b.kind === 'hub') - (a.kind === 'hub') || b.area - a.area);
    // against an inner wall where there is one; a building of one room has only outer walls
    for (const anyWall of only ? [false, true] : [false]) for (const sp of order) for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      const c = at(x, z);
      if (P.T(x, z) !== FLOOR || P.SID(x, z) !== sp.id || !sv.walk[c] || occ[c] || (occU && occU[c])) continue;
      if (D4.some(([, dx, dz]) => P.T(x + dx, z + dz) === DOOR) || byVoid(P, x, z)) continue;
      for (const [dx, dz, meta] of dirs) {
        if (P.T(x + dx, z + dz) !== WALL || (!anyWall && !inner(x + dx, z + dz))) continue;
        let ok = true;
        for (let y = yL + 1; y <= yU && ok; y++) { const v = vox[idx(x + dx, y, z + dz)]; if (!v || pal[v].flags & 5 || pal[v].shape != null) ok = false; }
        for (let y = yL + 1; y < yU && ok; y++) if (vox[idx(x, y, z)]) ok = false;
        if (!ok) continue;
        const lv = ref({ id: 'minecraft:ladder', meta, label: 'Ladder', color: '8a6a3e', flags: 1 | 4 });
        pal[lv].fixed = true;
        for (let y = yL + 1; y <= yU; y++) setAbs(x, y, z, lv);
        occ[c] = 1; sv.walk[c] = 0;
        if (!sv.hatch) sv.hatch = [x, z];
        (sv.hatches = sv.hatches || []).push([x, z]);
        return true;
      }
    }
    return false;
  }

  // ------------------------------------------------ stairs
  // A two-wide straight flight along a room wall, from the floor at layer yL up n layers to the next.
  // The open side has a railing that follows the steps, and the opening upstairs is railed on its
  // other two sides. Flights never share cells, so stacked floors get separate stairwells.
  // next to an atrium well (its railing stands there)
  function byVoid(P, x, z) { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (P.T(x + dx, z + dz) === VOID) return true; return false; }

  // What can be walked on a floor as it stands: whole(from, shut) tells whether, with the cells in shut closed, a way
  // leads from one of the cells 'from' to all the floor it is joined to now, with every door and every other stair's way
  // on or off (stairWays), but for a corner or two (12 blocks). Asked before
  // a stair is put in, so that none comes out in a corner between its own railing and the one round an atrium.
  function addWay(y, cells) { stairWays.set(y, [...(stairWays.get(y) || []), cells]); }
  function walks(Q, y) {
    const ways = stairWays.get(y) || [];
    const open = new Uint8Array(W * L), part = new Int32Array(W * L), size = [0];
    for (let c = 0; c < W * L; c++) {
      const x = c % W, z = (c / W) | 0, t = Q.T(x, z);
      open[c] = t === DOOR || t === FLOOR && vox[idx(x, y, z)] && !vox[idx(x, y + 1, z)] && !bevelled(Q, x, z) ? 1 : 0;
    }
    const flood = (c0, seen, pass) => {
      let n = 0; const q = [c0]; seen(c0);
      while (q.length) {
        const c = q.pop(), x = c % W; n++;
        for (const j of [x ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) if (j >= 0 && j < W * L && pass(j)) { seen(j); q.push(j); }
      }
      return n;
    };
    for (let c = 0; c < W * L; c++) if (open[c] && !part[c]) { const id = size.length; size.push(flood(c, i => { part[i] = id; }, i => open[i] && !part[i])); }
    // past(shut): with those cells closed the floor on every side of them still joins up close by, so nobody has to walk
    // all the way round a gallery to get past (but for a corner or two)
    const past = shut => {
      let x0 = W, z0 = L, x1 = 0, z1 = 0; const rim = new Set();
      for (const c of shut) { const x = c % W, z = (c / W) | 0; x0 = Math.min(x0, x - 5); x1 = Math.max(x1, x + 5); z0 = Math.min(z0, z - 5); z1 = Math.max(z1, z + 5); for (const j of [x ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W]) if (open[j] && !shut.has(j)) rim.add(j); }
      const got = new Set(); let sides = 0;
      for (const c of rim) if (!got.has(c)) {
        let on = false;   // (it carries on past the part looked at)
        const n = flood(c, i => got.add(i), i => { if (!open[i] || shut.has(i) || got.has(i)) return false; const inside = i % W >= x0 && i % W <= x1 && i >= z0 * W && i < (z1 + 1) * W; on ||= !inside; return inside; });
        if (on || n > 12) sides++;
      }
      return sides < 2;
    };
    return Object.assign((from, shut) => {
      from = from.find(c => open[c] && !shut.has(c));
      if (from == null) return false;
      const got = new Uint8Array(W * L), n = flood(from, i => { got[i] = 1; }, i => open[i] && !got[i] && !shut.has(i));
      let lost = size[part[from]] - n;
      for (const c of shut) if (part[c] === part[from]) lost--;
      if (lost > 12) return false;
      if (lost) for (let c = 0; c < W * L; c++) if (part[c] === part[from] && !got[c] && Q.T(c % W, (c / W) | 0) === DOOR) return false;
      return ways.every(w => !w.some(c => part[c] === part[from]) || w.some(c => got[c]));
    }, { past });
  }

  // A factory's stairs: in its front only, never on the machine floor. Flights take turns along the outer walls of the two
  // ends (the lobby's, and the landings' above it), so each comes up clear of the next; a spiral there where none fits
  function climb(yL, n, P, Up, fill, sub, part = 0) {
    // (two halls: each its own stairs, the second's the other way round, so a mirrored plan has them mirrored; one flight is enough for the basement)
    if (FO.halls.length > 1 && !part) { const t = climbs; let any = false; FO.halls.forEach((f, i) => { climbs = t + i; if (!(sub && any) && climb(yL, n, P, Up, fill, sub, i + 1)) any = true; }); climbs = t + 1; return any; }
    const acr = s => FC.across ? s.box.z0 : s.box.x0, alg = s => FC.across ? s.box.x0 : s.box.z0, own = s => !part || (acr(s) - (FC.across ? bayBox.z0 : bayBox.x0) > FC.wide) === (part === 2), all = P.spaces.filter(s => s.stairRoom && s.area > 0 && own(s)), front = Math.max(...all.map(alg));
    const rooms = all.filter(s => alg(s) === front).sort((a, b) => acr(a) - acr(b)), low = FC.across ? 'N' : 'W', high = FC.across ? 'S' : 'E', t = climbs++ % 2;
    for (const e of [t, 1 - t]) if (flight(yL, n, P, Up, fill, sub, rooms[rooms.length > 1 ? e : 0].id, [e ? high : low])) return true;
    for (const sp of rooms) if (flight(yL, n, P, Up, fill, sub, sp.id)) return true;
    if (!sub) for (const sp of rooms) if (spiral(yL, n, P, Up, sp.id, `factory${part || ''}`)) return true;
    for (const sp of P.spaces) if (sp.kind === 'room' && sp.area && !sp.stairRoom && own(sp) && flight(yL, n, P, Up, fill, sub, sp.id)) return true;
    if (!sub) for (const sp of P.spaces) if (sp.kind === 'room' && sp.area && !sp.stairRoom && own(sp) && spiral(yL, n, P, Up, sp.id, `bay${sp.id}`)) return true;
    return false;
  }

  // The flat roof over the hall: whole blocks, with a row of glass panels across the middle of every frame's bay
  function bayRoof(x, z, y, s) {
    if (FO.halls.length > 1 && !FO0[1] && uvOf(x, z)[1] > FC.wide) return within(FO.halls[1], () => bayRoof(x, z, y, s));
    const [u, v] = uvOf(x, z), step = FC.c + 1, j = ((u - FC.frames[0]) % step + step) % step, in1 = u > FC.frames[0] && u < FC.frames[FC.frames.length - 1];
    const a = Math.min(v, FC.wide - 1 - v), mid = (FC.wide - 1) / 2, b = Math.floor(Math.abs(v - mid)), edge = Math.max(2, Math.floor(FC.c / 4) + 1);
    if (HR.kind === 'flat' && in1 && j >= edge && j <= step - edge && a >= 2 && b % 7 < 6) { setAbs(x, y, z, ref(palette.glass)); glazed(x, y, z); return; }
    const c = cfg.ceilingLights && onGrid(x, z) ? role('light', s) : role('ceiling', s);
    setAbs(x, y, z, c);
    if (c === role('ceiling', s)) mark(x, y, z, 'ceiling', s);
  }

  // The hall's frames: on every frame line a column at the edge of each service strip, from the floor up through the edges
  // of the galleries, and a girder across under the roof, with lamps in it. And the dock's canopy, on posts, over its doors
  function hallFrames() {
    const y1 = hallTopY(), hub = hubId(), col = role('pillar', hub), beam = role('frame', hub);
    for (const u of FC.frames) {
      for (let v = 0; v < FC.wide; v++) { const [x, z] = cell(u, v), a = Math.min(v, FC.wide - 1 - v), lamp = !noLights && (v - FC.gw) % 4 === 2 && a >= FC.gw || !noLights && (FC.wide - 1 - v - FC.gw) % 4 === 2 && a >= FC.gw; setAbs(x, y1, z, lamp ? role('light', hub) : beam); }
      for (const v of [FC.gw - 1, FC.wide - FC.gw, ...(FC.mids || [])]) { const [x, z] = cell(u, v); for (let y = F + 1; y < y1; y++) setAbs(x, y, z, col); }
    }
    if (!FC.dock) return;
    const docks = lay.entrances.filter(e => e.dock).map(e => uvOf(...e.cells[0])[1]).filter(v => v >= 0 && v < FC.wide).sort((a, b) => a - b), dh = Math.max(2, Math.min(Math.max(5, cfg.doorH), (N > 1 ? lowH : topH({ kind: 'hub' })) - 1)), y = F + dh + 2;
    // (one over them all, or, where they stand far apart, one over each)
    const runs = []; for (const v of docks) { const r = runs[runs.length - 1]; if (r && v - r[1] < 20) r[1] = v + 4; else runs.push([v, v + 4]); }
    for (const [a, b] of runs) for (let v = a - 2; v <= b + 2; v++) for (let d = 1; d <= 4; d++) {
      const [x, z] = cell(-1 - d, v), rim = d === 4 || v === a - 2 || v === b + 2, under = !noLights && d === 2 && docks.some(q => v === q + 2);
      if (!inb(x, z) || vox[idx(x, y, z)]) continue;
      setAbs(x, y, z, under ? role('light') : rim ? role('frame') : role('ceiling'));
      const post = d === 4 && (v === a - 2 || v === b + 2 || docks.some((q, i) => i && docks[i - 1] >= a && q <= b && (2 * v === docks[i - 1] + 4 + q || 2 * v === docks[i - 1] + 5 + q || 2 * v === docks[i - 1] + 3 + q)));
      if (post) for (let h = F + 1; h < y; h++) setAbs(x, h, z, role('pillar'));
    }
  }

  // the top layer of air in the hall, under its ceiling
  function hallTopY() { return storeys[KH].y + (KH === N - 1 ? topH({ kind: 'hub' }) : lowH); }
  // where a factory's boiler house is, for its chimneys: along the hall and on which side (only: on that side of two halls)
  function boilerOf(all, only = null) {
    const F0 = lay.factory, hub = hallBox(lay);
    for (const l of all.slice().reverse()) for (const s of l.spaces) if (s.area > 0 && s.name.startsWith('Boiler House')) {
      const b = s.box, [u0, u1, v] = F0.across ? [b.x0 - hub.x0, b.x1 - hub.x0, b.z0 - hub.z0] : [b.z0 - hub.z0, b.z1 - hub.z0, b.x0 - hub.x0];
      if (only == null || only === (v < 0 ? 0 : 1)) return [u0, u1, v < 0 ? 0 : 1];
    }
    return null;
  }
  // what halls.js builds with, y counted from the layer y0
  function hallKit(y0) {
    return kitAt(cell, y0, hubId() >= 0 ? hubId() : 0);
  }
  // the same in any frame: cell(u, v) gives the place on the plot, hub the room whose colours it takes
  function kitAt(cell, y0, hub) {
    const glow = noLights ? 'glass' : AC && cfg.trim !== false ? 'trim' : 'light', way = (du, dv) => { const [a, c] = cell(0, 0), [d, e] = cell(du, dv), x = d - a, z = e - c; return x > 0 ? 'E' : x < 0 ? 'W' : z > 0 ? 'S' : 'N'; };
    const glassR = palette.glass || palette.window, roofR = palette.spire ? 'spire' : 'slope';
    return { ac: AC, lamps: !noLights, fine: fine && !cfg.plainFeature,
      // (sh: a shape to cut it to)
      put(u, v, y, name, q, sh) {
        const [x, z] = cell(u, v);
        if (!inb(x, z)) return;
        if (sh || SURROUND_BLOCKS[name]) { if (AC || !sh || halfFull(sh)) setAbs(x, y0 + y, z, ref(SURROUND_BLOCKS[name] || roleBlock(name === 'glow' ? glow : name, hub), AC && sh ? { ...sh, cut: 'round' } : null)); return; }
        if (name === 'glow') name = glow;
        setAbs(x, y0 + y, z, name === 'glass' ? ref(glassR) : name === 'roof' ? shaped(roofR, q ? shallowUp(way(q.du, q.dv), q.run, q.j) : null) : name === 'rail' ? ref(palette.rail || palette.glass) : name === 'accent' ? role('accent', hub) : name === 'light' && noLights ? role('base') : role(name));
      },
      take(u, v, y) { const [x, z] = cell(u, v); if (inb(x, z)) setAbs(x, y0 + y, z, 0); },
      // a large sculpture with its block (0, 0, 0) at [u, y, v]: bigBlocks' blocks and slopes; or with fine detail bigGrid's, each as a plain block for now and
      // noted, so that features.js puts the detail in its place. free(u, v, y): whether it may stand there
      // (a grid of bigMix has both kinds: its whole blocks say what shape they have)
      sculpt(what, grid, [u0, h0, v0], free) {
        const [ax] = cell(0, 0);
        setGrid(what, grid, cell(1, 0)[0] === ax, c => { const u = u0 + c.i, v = v0 + c.k, y = h0 + c.j; return free(u, v, y) ? [...cell(u, v), y0 + y] : null; }, { glow, hub });
      },
      // whether a roof's slope shows its end towards this empty block
      openEnd(u, v, y) {
        const [x, z] = cell(u, v), Y = y0 + y, P = (i, j, k) => inb(i, k) && j >= 0 && j < H && vox[idx(i, j, k)] ? pal[vox[idx(i, j, k)]] : null;
        return !P(x, Y, z) && [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].some(d => { const p = P(x - d[0], Y, z - d[2]); return p && p.shape != null && p.cut !== 'round' && faceSeam(P, x - d[0], Y, z - d[2], d); });
      },
      at(u, v, y) { const [x, z] = cell(u, v); return inb(x, z) && y0 + y >= 0 && y0 + y < H ? vox[idx(x, y0 + y, z)] : 0; } };
  }
  // Sets a sculpture down (bigGrid, bigBlocks or bigMix), place(c) giving [x, z, layer] for a block of it, or null to leave it out. swap: its own x runs along z
  function setGrid(what, grid, swap, place, { glow = 'bar', hub } = {}) {
    const cells = [];
    for (const c of grid.cells) {
      const q = place(c), fine = c.shape === undefined; if (!q) continue; const [x, z, Y] = q; if (!inb(x, z) || Y < 0 || Y >= H) continue;
      if (c.hid) { setAbs(x, Y, z, role('wall')); continue; }
      const sh = fine ? c.n >= 20 ? null : undefined : !c.shape ? null : AC ? swap ? swapped(c.shape) : c.shape : halfFull(c.shape) ? null : undefined, name = c.light ? noLights ? 'pale' : 'glow' : ART_BLOCKS[c.ink] || 'wall';
      if (sh === undefined && !fine) continue;
      if (sh !== undefined) { const lamp = c.light && !noLights && c.ink !== 'glow'; setAbs(x, Y, z, lamp ? ref(palette.light, sh && { ...sh, cut: 'round' }) : ref(SURROUND_BLOCKS[name] || roleBlock(name === 'glow' ? glow : name, hub), sh && { ...sh, cut: 'round' })); } else setAbs(x, Y, z, 0);
      if (!fine) continue;
      cells.push([x, Y, z, vox[idx(x, Y, z)], c]);
    }
    if (cells.length) notes.push({ kind: 'sculpture', what, swap, cells, half: grid.cut >= 2 });
  }
  // A captive star over the roofs of any other layout (gigasite.js). Gives its size and where each stands, or null
  function roofStar() {
    const tops = new Int16Array(W * L).fill(-1), here = new Uint8Array(W * L); for (const l of lays) for (let i = 0; i < W * L; i++) if (isB(l.type[i])) here[i] = 1;
    for (let i = 0; i < W * L; i++) for (let y = H - 1; y > F; y--) if (vox[i + W * L * y]) { tops[i] = y; break; }
    for (const m of lays.monuments || []) for (let z = m.z; z < m.z + m.n; z++) for (let x = m.x; x < m.x + m.n; x++) if (inb(x, z)) tops[at(x, z)] = H;
    const flat = (x, z, any) => { const i = at(x, z), p = here[i] && tops[i] > 0 && tops[i] < H && pal[vox[i + W * L * tops[i]]]; return !!p && p.shape == null && (any || !(p.flags & 1)); };
    // (over the core if it can be, or a campus's great hall)
    const spots = [{ x: (W - 1) / 2, z: (L - 1) / 2, rank: 1 }]; for (const l of new Set(lays)) for (const s of l.spaces) if (s.box && s.area > 0) spots.push({ x: (s.box.x0 + s.box.x1) / 2, z: (s.box.z0 + s.box.z1) / 2, rank: s.kind === 'hub' || /Factory Hall/.test(s.name) ? 1.35 : s.kind === 'corridor' ? 0.9 : 1 });
    const q = starSite({ W, L, tops, flat, spots, axes: symAxes(cfg, W, L) || [] });
    if (!q) { warnings.push('The captive star was left out: no roofs are flat and wide enough for its four claws. Try a larger plot, or flat roofs.'); return null; }
    for (const cell of q.cells) layStar(kitAt(cell, q.y, 0), q.air ? { ...q.fc, court: [0, 0] } : q.fc, q.st, { base: q.ground ? F + 1 - q.y : null, rise: 0, roof: null, floorY: 0, single: false, hung: 0 });
    return { kind: 'star', k: q.st.k, y: q.y, air: q.air, at: q.cells.map(c => c((q.fc.len - 1) / 2, (q.fc.wide - 1) / 2)) };
  }
  // The raised roof over the hall and its trusses, and the chimneys on the roof beside it
  function raiseRoof() {
    const y0 = hallTopY() + 1, yT = FO.atop ? storeys[N - 1].y + Math.max(topH({ kind: 'room' }), topH({ kind: 'corridor' })) + 1 : y0, floorY = storeys[KH].y - y0, single = KH < 1; let hung = 0;
    for (const f of FO.roofs) within(f, () => { const b = hallKit(y0); if (HR.kind === 'flat') hung = hangTrusses(b, FC, HL.trusses, y0 - 1 - F - 1); else layHallRoof(b, FC, HR, HL.trusses); });
    if (starM) within(FO.top, () => layStar(hallKit(yT), FC, starM, { rise: HR.rise, roof: HR, floorY, single, hung, base: FC.court && !lays.monuments?.length && !yardIs && cfg.courtyard !== 'glass' ? F + 1 - yT : null }));
    const cranes = +cfg.hallCrane || 0;
    let noCrane = 0;
    if (cranes) eachHall(() => {
      const b = hallKit(y0);
      const lv = craneLevels(hung, floorY, single), us = lv && !FC.mids?.length ? cranesAt(FC, cranes, starM && starM.r ? [starM.u, starM.r] : null) : [];
      if (!lv) noCrane = 1; else if (!us.length) noCrane = 2; else craned += us.length;
      if (us.length) for (const q of layCrane(b, FC, us, lv, F - y0, floorY)) { const [x, z] = cell(q.u, q.v); note(q.kind, x, y0 + q.y, z, { ...q, y: y0 + q.y, across: FC.across }); }
    });
    if (noCrane === 1) warnings.push('The travelling crane was left out: there is no room for it under the hall\'s roof. Raise the hall\'s height.');
    if (noCrane === 2) warnings.push('The travelling crane was left out: there is no room between the machines for its bridge.');
    if (FC.fell) warnings.push('The factory was laid out as a Long hall. Twin halls, Saw-tooth works and Stepped works need a larger plot, and can\'t be mirrored both ways; Stepped works needs two floors or more.');
    if (FC.noPit && cfg.basement) warnings.push('The pits were left out: there is no room for a machine bay in the hall.');
    if (FC.noPit && !cfg.basement) warnings.push('The pits were left out: they open into the basement, which is off.');
    if (lays.noRings) warnings.push('The accelerator rings were left out: there is no room for them beside a building this large.');
    if (HL.chimneys && HL.asked && !HC2) warnings.push('The side bays\' roof has no room for a chimney: make the plot longer.');
    if (!HC2) return;
    for (const { f, c } of HCS) if (c) within(f, () => { const b = hallKit(yT); for (const [u, v] of c.at) { const [x, z] = cell(u, v); let y = H - 1; while (y > F && !vox[idx(x, y, z)]) y--; layChimney(b, c, u, v, y + 1 - yT); } });
    if (HCS.some(q => q.c?.short)) warnings.push(`Only ${HC2.at.length} chimney${HC2.at.length > 1 ? 's fit' : ' fits'} along the side bays' roof: make the plot longer for more.`);
  }
  // Twin halls' conveyor bridge: a closed passage 3 wide over the court from gallery to gallery, sloping up a floor where there are three or
  // more (level on a mirrored plan), in the middle of a bay, clear of a monument in the court and of a captive star's beam
  function conveyor() {
    if (!cfg.conveyorBridge) return;
    const f = lay.factory;
    if (!f.halls) return;
    if (N < 2 || f.sides < 2) { warnings.push('The conveyor bridge was left out: it needs a second floor, and halls wide enough for galleries on both sides.'); return; }
    within(f.whole, () => {
      const [v0, v1, u0, u1] = FC.court, a = v0 - 1, n = v1 - v0 + 3, up = N > 2 && !f.mirrored && rise <= n - 3 ? 1 : 0, D = up * rise, y1 = storeys[1].y;
      const high = Math.min(4, lowH - 1, up + 1 === N - 1 ? topH({ kind: 'hub' }) - 1 : 99), want = u0 + (u1 - u0) * 0.42;
      const free = u => { for (let d = -4; d <= 4; d++) for (let v = v0; v <= v1; v++) { const [x, z] = cell(u + d, v); if ((lays.monuments || []).some(m => x >= m.x - 1 && z >= m.z - 1 && x <= m.x + m.n && z <= m.z + m.n)) return false; } return !(starM && Math.abs(u - starM.u) < 9); };
      const at0 = FC.frames.slice(1).map((q, i) => (q + FC.frames[i]) >> 1).filter(u => u - 3 >= u0 && u + 3 <= u1 && free(u)).sort((p, q) => Math.abs(p - want) - Math.abs(q - want))[0];
      if (at0 == null) { warnings.push('The conveyor bridge was left out: there is no room for it over the court.'); return; }
      const b = hallKit(0), h = t => Math.round(D * Math.max(0, Math.min(1, (t - 1) / Math.max(1, n - 3)))), stb = palette.stairs || palette.frame, asc = FC.across ? 2 : 0;
      const sv = ref({ ...stb, meta: /stairs/i.test(stb.id) ? ((stb.meta | 0) & ~7) | asc : stb.meta | 0 }); pal[sv].fixed = true;
      for (let t = 0; t < n; t++) {
        const y = y1 + h(t), v = a + t, end = !t || t === n - 1, step = t && h(t) > h(t - 1);
        if (end) { for (let d = -1; d <= 1; d++) { b.put(at0 + d, v, y, 'aisle'); for (let q = 1; q <= 3; q++) b.take(at0 + d, v, y + q); } for (let d = -2; d <= 2; d++) for (let q = 1; q <= 4; q++) if (Math.abs(d) === 2 || q === 4) b.put(at0 + d, v, y + q, 'frame'); continue; }
        for (let d = -2; d <= 2; d++) {
          const side = Math.abs(d) === 2, rib = t % 4 === 2;
          b.put(at0 + d, v, y - (step ? 1 : 0), side ? 'frame' : step ? 'base' : 'aisle');
          if (step) { if (side) b.put(at0 + d, v, y, 'frame'); else { const [x, z] = cell(at0 + d, v); setAbs(x, y, z, sv); steps.push(idx(x, y, z)); } }
          for (let q = 1; q <= high; q++) if (!side) b.take(at0 + d, v, y + q); else b.put(at0 + d, v, y + q, rib ? 'frame' : q === 1 || q === high && high > 3 ? 'wall' : 'glass');
          b.put(at0 + d, v, y + high + 1, !d && t % 4 === 0 ? 'light' : rib ? 'frame' : 'base');
        }
      }
      bridged = { from: 1, to: 1 + up, u: at0 };
    });
  }
  // Catwalks (catwalks.js) through a factory's hall and the wells of atriums: from gallery to gallery, up and down between the floors. Each well is a space of
  // its own; on a mirrored plan those that are mirror images are drawn once. Returns how many blocks they take
  function catwalks() {
    const how = FC ? cfg.hallWalks : walkwaysOn(cfg) ? cfg.walkways : 'off'; if (!['one', 'few'].includes(how) || N < 2 || FC && !KH) return 0;
    const K = FC ? KH : N - 1, pit = (x, z) => { for (let k = 1; k <= K; k++) if (plans[k].T(x, z) === VOID) return true; return false; }, seen = new Uint8Array(W * L), wells = [];
    for (let i = 0; i < W * L; i++) if (!seen[i] && pit(i % W, i / W | 0)) {
      const list = [i], box = { x0: W, z0: L, x1: 0, z1: 0 }; seen[i] = 1;
      for (const j of list) { const x = j % W, z = j / W | 0; box.x0 = Math.min(box.x0, x); box.x1 = Math.max(box.x1, x); box.z0 = Math.min(box.z0, z); box.z1 = Math.max(box.z1, z); for (const [, dx, dz] of D4) { const q = at(x + dx, z + dz); if (inb(x + dx, z + dz) && !seen[q] && pit(x + dx, z + dz)) { seen[q] = 1; list.push(q); } } }
      wells.push({ box, in: new Set(list) });
    }
    // (never over a machine bay, nor over a monument or what stands before one)
    const bay = new Uint8Array(W * L); if (FC) eachHall(() => { for (const [u, v] of FC.pads) for (let a = -1; a <= FC.pad; a++) for (let b = -1; b <= FC.pad; b++) { const [x, z] = cell(u + a, v + b); if (inb(x, z)) bay[at(x, z)] = Math.max(bay[at(x, z)], a < 0 || b < 0 || a === FC.pad || b === FC.pad ? 1 : 2); } });
    for (const m of lays.monuments || []) for (let z = m.z - 1; z <= m.z + m.n; z++) for (let x = m.x - 1; x <= m.x + m.n; x++) if (inb(x, z)) bay[at(x, z)] = 2;
    const posts = new Map(); if (FC) eachHall(() => { for (const u of FC.frames) for (const v of [FC.gw - 1, FC.wide - FC.gw]) posts.set(at(...cell(u, v)), d => cell(u + d, v)); });      // (the columns along the galleries: one in the way stands in two, just to each side)
    const maps = folds.length > 1 ? [(x, z) => [W - 1 - x, z], (x, z) => [x, L - 1 - z], (x, z) => [W - 1 - x, L - 1 - z]] : folds.map(a => a === 'x' ? (x, z) => [W - 1 - x, z] : (x, z) => [x, L - 1 - z]);
    const empty = (x, z, y) => inb(x, z) && y >= 0 && y < H && !vox[idx(x, y, z)], top = storeys[K].y + (K === N - 1 ? topH({ kind: 'hub' }) : lowH), railV = ref(palette.rail || palette.glass), done = new Set(); let made = 0;
    wells.forEach((w, n) => {
      if (done.has(w)) return; const [i0] = w.in, image = f => wells.find(q => q.in.has(at(...f(i0 % W, i0 / W | 0)))), own = maps.filter(f => image(f) === w), { box } = w, floorAt = y => { let k = 0; while (k < K && storeys[k + 1].y <= y) k++; return k; };
      for (const f of maps) { const q = image(f); if (q) done.add(q); } done.add(w);
      const free = (x, z, y) => empty(x, z, y) && w.in.has(at(x, z)) && bay[at(x, z)] < 2 && (k => k ? plans[k].T(x, z) === VOID : true)(floorAt(y));
      const levels = catwalkLevels(storeys.slice(1, K + 1).map((s, i) => ({ y: s.y, floor: i + 1 })), F, top);
      const walk = (k, x, z) => plans[k].T(x, z) === FLOOR && !empty(x, z, storeys[k].y) && (posts.has(at(x, z)) || empty(x, z, storeys[k].y + 2) && empty(x, z, storeys[k].y + 3)), hubs = new Set([...w.in].map(i => lay.sid[i]).filter(s => s >= 0));
      const port = (x, z, y, d) => { const k = floorAt(y), [dx, , dz] = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]][d]; if (!k || storeys[k].y !== y || w.in.has(at(x, z)) || !inb(x, z) || !walk(k, x, z)) return false; const v = vox[idx(x, y + 1, z)]; return (!v || v === railV || posts.has(at(x, z))) && walk(k, x + dx, z + dz) && empty(x + dx, z + dz, y + 1); };
      const onGround = (x, z) => w.in.has(at(x, z)) && lay.type[at(x, z)] === FLOOR && !bay[at(x, z)] && [1, 2, 3].every(e => empty(x, z, F + e));
      // (a flight to the ground leaves all the rest of the floor within reach)
      const accept = list => {
        const shut = new Set(list.filter(c => c[2] <= F + 2).map(c => at(c[0], c[1]))), go = i => { const x = i % W, z = i / W | 0; return lay.type[i] === FLOOR && hubs.has(lay.sid[i]) && bay[i] < 2 && !shut.has(i) && empty(x, z, F + 1) && empty(x, z, F + 2); };
        const all = []; for (let i = 0; i < W * L; i++) if (go(i)) all.push(i); if (!all.length) return false; const got = new Set([all[0]]); for (const i of got) for (const [, dx, dz] of D4) { const x = i % W + dx, z = (i / W | 0) + dz; if (inb(x, z) && !got.has(at(x, z)) && go(at(x, z))) got.add(at(x, z)); }
        return all.every(i => got.has(i));
      };
      const half = own.length ? (x, z) => own.every(f => { const [a, b] = f(x, z); return a >= x && b >= z; }) : () => true;
      const r = planCatwalks({ W, L, box, free, clear: empty, levels, port, ground: { y: F, port: onGround }, accept, images: own, half: own.length > 1 ? (x, z) => 2 * x <= W - 1 && 2 * z <= L - 1 : half, net: how === 'few', seed: (cfg.seed | 0) * 7 + n }); if (!r) return;
      const places = [(x, z) => [x, z], ...maps.filter(f => image(f) && image(f) !== w).filter((f, i, l) => l.findIndex(g => image(g) === image(f)) === i)];
      const way = new Set(places.flatMap(f => r.opens.map(([x, z, y]) => [...f(x, z), y].join())));
      for (const f of places) for (const [x0, z0, y] of r.opens) { const [x, z] = f(x0, z0), two = posts.get(at(x, z)), k = floorAt(y), v = two && vox[idx(x, y + 1, z)]; if (!v || v === railV) continue; for (let e = y + 1; e < (k < N - 1 ? storeys[k + 1].y : hallTopY()); e++) { setAbs(x, e, z, 0); for (const d of [-1, 1]) { let n = 1; while (way.has([...two(d * n), y].join())) n++; const [a, b] = two(d * n); if (plans[k].T(a, b) === FLOOR) setAbs(a, e, b, v); } } }
      const d = dressCatwalks(r, { empty: (x, z, y) => empty(x, z, y), footing: (x, z) => !bay[at(x, z)] && [-1, 0, 1].every(a => [-1, 0, 1].every(b => plans.every(p => p.T(x + a, z + b) !== WALL))), images: own, lamps: !noLights });
      for (const f of places) { layCatwalks(d, r.opens, f); catwalkAt.runs.push(...r.runs); made += r.cells.length; }
    });
    // (and those over courts and between houses, which the plans have doorways for: factoryparts.js; their legs keep a block off the walls and their cornices)
    for (const { r, images, places } of lays.catwalks || []) {
      const up = { ...r, cells: r.cells.map(c => ({ ...c, y: c.y + F })), opens: r.opens.map(([x, z, y]) => [x, z, y + F]), feet: r.feet.map(([x, z, y]) => [x, z, y + F]) }, open = lay.ground;
      const d = dressCatwalks(up, { empty, footing: (x, z) => (!open || ![GROUND.ROAD, GROUND.LINE, GROUND.MOAT].includes(open[at(x, z)])) && [-1, 0, 1].every(a => [-1, 0, 1].every(b => plans.every(p => [OUT, COURT].includes(p.T(x + a, z + b))))), images, lamps: !noLights });
      for (const f of places) { layCatwalks(d, up.opens, f); catwalkAt.runs.push(...r.runs); made += r.cells.length; }
    }
    if (FC && !made) warnings.push('The catwalks through the hall were left out: there is no room between the machines for them, or no gallery to start from.');
    return made;
  }
  // Sets them down, f(x, z) being where they go: half slabs, stairs and the theme's railing. Features redo it all in fine detail
  function layCatwalks({ cells, legs }, opens, f) {
    const slab = AC && { shape: SHAPE.slab, ...orient(SHAPE.slab, 'over', (x, y) => y > 0), cut: 'round' }, steel = roleBlock('frame'), rail = ref(palette.rail || palette.glass), stb = palette.stairs || steel, accent = roleBlock('accent');
    const turn = s => { const [ax, az] = f(0, 0), [, dx, dz] = D4.find(q => q[0] === s), [bx, bz] = f(dx, dz); return D4.find(q => q[1] === bx - ax && q[2] === bz - az)[0]; }, NAME = ['E', 'S', 'W', 'N'], ASC = { E: 0, W: 1, S: 2, N: 3 };
    for (const [x0, z0, y] of opens) { const [x, z] = f(x0, z0); catwalkAt.opens.push([x, z, y]); if (vox[idx(x, y + 1, z)] === rail) setAbs(x, y + 1, z, 0); }
    // (the Catwalks mod's blocks: a deck's stands in the block over it, its grating level with the galleries; a flight keeps its stairs, between railings of the mod's)
    const mod = ['mod', 'tape'].includes(cfg.catwalkLook) && !!palette.mods?.[COLUMN], tape = mod && cfg.catwalkLook === 'tape';
    for (const c of cells) {
      const [x, z] = f(c.x, c.z), open = c.open.map(turn), d = c.d == null ? null : turn(NAME[c.d]);
      if (mod) {
        if (d == null) setAbs(x, c.y + 1, z, modRef(catwalkId(c.lamp && !noLights, tape && open.length), catwalkMeta(open)));
        else { const v = ref({ ...stb, meta: /stairs/i.test(stb.id) ? ((stb.meta | 0) & ~7) | ASC[d] : stb.meta | 0 }); pal[v].fixed = true; setAbs(x, c.y, z, v); steps.push(idx(x, c.y, z)); if (open.length) setAbs(x, c.y + 1, z, modRef(catwalkId(0, 1, 1), catwalkMeta(open))); }
        catwalkAt.cells.push({ x, z, y: c.y, d: d == null ? null : NAME.indexOf(d) }); continue;
      }
      if (d == null) setAbs(x, c.y, z, c.lamp ? slab && !noLights ? ref({ ...accent, glow: true }, slab) : role('light') : ref(steel, slab && !c.foot ? slab : undefined));
      else { const v = ref({ ...stb, meta: /stairs/i.test(stb.id) ? ((stb.meta | 0) & ~7) | ASC[d] : stb.meta | 0 }); pal[v].fixed = true; setAbs(x, c.y, z, v); steps.push(idx(x, c.y, z)); }
      catwalkAt.cells.push({ x, z, y: c.y, d: d == null ? null : NAME.indexOf(d) });
      note('catwalk', x, c.y, z, { open, d: d == null ? null : NAME.indexOf(d), lamp: !!c.lamp, foot: !!c.foot });
      if (!open.length) continue;
      setAbs(x, c.y + 1, z, rail); note('catrail', x, c.y + 1, z, { runs: open.map(side => d == null ? { side, up: 'EW'.includes(side) ? 'S' : 'E', h0: 0, h1: 0 } : { side, up: d, h0: -8, h1: 8 }) });
    }
    const post = mod ? modRef(COLUMN) : AC ? ref(roleBlock('pillar'), { shape: SHAPE.post, side: 0, turn: 0, cut: 'round' }) : rail;
    for (const q of legs) { const [x, z] = f(q.x, q.z); catwalkAt.legs.push([x, z, q.y0, q.y1]); for (let y = q.y0; y <= q.y1 + (mod ? 1 : 0); y++) setAbs(x, y, z, post); }
  }
  // numbers that depend on the seed only
  function hashed(seed, n) { return k => { let v = Math.imul((seed | 0) + n * 101, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b); v = Math.imul(v ^ v >>> 15, 0xc2b2ae35); return (v ^ v >>> 13) >>> 0; }; }
  // Raised roofs over the largest rooms of other layouts, with girders where their ceiling was, and chimneys on the roofs beside them
  // (factoryparts.js). A roof with anything standing on it already is left as it is
  // (a lamp level with a flat roof, where that is a whole block open to the sky; true if it is set)
  function roofLamp(x, z, y) {
    const p = inb(x, z) && pal[vox[idx(x, y, z)]]; if (noLights || !p || p.shape != null || p.flags & 1 || p.light) return false;
    for (let h = y + 1; h < H; h++) if (vox[idx(x, h, z)]) return false;
    setAbs(x, y, z, ref(palette.light)); return true;
  }
  function partsRoof() {
    const look = partsLook(cfg), ceil = q => storeys[q.k].y + (storeys[q.k].top ? topH(q.sp) : lowH) + 1;
    const bare = (x, z, y, up) => { if (!inb(x, z) || !vox[idx(x, y, z)] || emits(vox[idx(x, y, z)]) && !cfg.ceilingLights) return false; for (let h = y + 1; h <= Math.min(H - 1, y + up); h++) if (vox[idx(x, h, z)]) return false; return true; };
    let laid = 0, stood = 0;
    if (cfg.roofCombs !== true) for (const q of RS) {
      const y0 = ceil(q), { len, wide, frames } = q.fc; let ok = true;
      for (let u = 0; ok && u < len; u++) for (let v = 0; ok && v < wide; v++) ok = bare(...q.cell(u, v), y0, q.roof.rise + 1);
      if (!ok) continue;
      const b = kitAt(q.cell, y0, q.sp.id), clear = (u, v, y) => { const [x, z] = q.cell(u, v); if (inb(x, z)) thin.delete(idx(x, y0 + y, z)); }, shaft = new Set();
      // (a pillar of the room under it carries on up to the roof)
      for (let u = 0; u < len; u++) for (let v = 0; v < wide; v++) if ([1, 2, 3].every(d => b.at(u, v, -d) && pal[b.at(u, v, -d)].shape == null)) shaft.add(u * 1000 + v);
      const kit = { ...b, put(u, v, y, name, p) { clear(u, v, y); b.put(u, v, y, name, p); }, take(u, v, y) { clear(u, v, y); if (shaft.has(u * 1000 + v)) b.put(u, v, y, 'pillar'); else b.take(u, v, y); } };
      layHallRoof(kit, q.fc, q.roof, look.trusses);
      for (const u of frames) for (let v = 1; v < wide - 1; v++) { const a = Math.min(v, wide - 1 - v); kit.put(u, v, 0, !noLights && a % 4 === 2 ? 'light' : 'frame'); }
      // lamps set in the flat roof beside it, which it keeps the light from
      if (!noLights) for (let i = 0, n = Math.max(2, Math.round(len / 7)); i < n; i++) { const u = i < n / 2 ? Math.floor((i + 0.5) * len / n) : len - 1 - Math.floor((n - 1 - i + 0.5) * len / n); for (const [a, c] of [[0, -1], [wide - 1, wide]]) roofLamp(...q.cell(u, a), y0) || roofLamp(...q.cell(u, c), y0); }
      if (!noLights) for (let i = 0, n = Math.max(1, Math.round(wide / 7)); i < n; i++) { const v = i < n / 2 ? Math.floor((i + 0.5) * wide / n) : wide - 1 - Math.floor((n - 1 - i + 0.5) * wide / n); for (const [a, c] of [[0, -1], [len - 1, len]]) roofLamp(...q.cell(a, v), y0) || roofLamp(...q.cell(c, v), y0); }
      laid++;
    }
    if (roofsOn(cfg) && !laid && !gigaAt) warnings.push('The raised roofs were left out: they need a room 11 by 11 or more, with a flat roof and nothing built over it.');
    for (const q of CS) {
      const y0 = ceil(q), b = kitAt(q.cell, y0, q.sp.id), r = (q.D >> 1) + 1;
      const free = u => { for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) if (!bare(...q.cell(u + a, q.v + c), y0, stackTop + 4)) return false; return true; };
      if (!q.us.every(free)) continue;
      for (const u of q.us) { layChimney(b, { D: q.D, look: look.chimney, high: stackTop + (q.D >> 1) }, u, q.v, 1); stood++; for (const o of [-1, 1]) roofLamp(...q.cell(u, q.v + o * (r + 1)), y0); }
      for (const u of [q.us[0] - r - 1, q.us[q.us.length - 1] + r + 1]) roofLamp(...q.cell(u, q.v), y0);
    }
    if (stacksOn(cfg) && !stood) warnings.push('The chimneys were left out: no room beside the core has a flat roof with space for one.');
  }
  // Piers along the outside walls of other layouts
  function wallPiers() {
    const door = new Set(lay.entrances.flatMap(e => e.cells.map(([x, z]) => at(x, z)))), P0 = plans[0], kind = piersOn(cfg), reach = kind === 'buttress' ? 2 : 1;
    const spots = pierSpots(cfg, lay).map(([x0, z0, dx, dz]) => {
      const cell = (u, v) => dx ? [x0 + v * dx, z0 + u] : [x0 + u, z0 + v * dz], a = cell(-2, 1), c = cell(2, reach);
      return { dx, kit: kitAt(cell, 0, 0), box: [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[0], c[0]), Math.max(a[1], c[1])], top: (u, v) => { const [x, z] = cell(u, v); return Math.max(F, ...wallTops.map(t => t[at(x, z)] || 0)); },
        open: (u, v) => {
          const [x, z] = cell(u, v); if (!inb(x, z) || P0.T(x, z) !== OUT) return false;
          for (let y = F + 1; y < storeys[N - 1].y + 4; y++) if (vox[idx(x, y, z)]) return false;
          for (let d = -3; d <= 3; d++) for (let e = -3; e <= 3; e++) if (inb(x + d, z + e) && door.has(at(x + d, z + e))) return false;
          return true;
        } };
    });
    // (every place is tried before the first pier stands, and where two would touch the same one gives way on both sides of a mirrored plan)
    const fit = spots.filter(p => layPier({ ac: false, put() { } }, kind, 0, 0, 1, { ground: F + 1, top: p.top, open: p.open })), touch = (p, q) => p !== q && p.box[0] <= q.box[2] && q.box[0] <= p.box[2] && p.box[1] <= q.box[3] && q.box[1] <= p.box[3];
    const stand = fit.filter(p => !fit.some(q => touch(p, q) && (q.dx || !p.dx)));
    for (const p of stand) layPier(p.kit, kind, 0, 0, 1, { ground: F + 1, top: p.top, open: () => true });
    // (a lamp in the paving between two fins, which stand before the lights in the wall)
    if (kind === 'fins' && !noLights) for (const p of stand) if (p.kit.at(0, 1, F) && !p.kit.at(0, 1, F + 1)) p.kit.put(0, 1, F, 'light');
    if (!stand.length) warnings.push('The outside piers were left out: no outside wall has a straight stretch with room for them.');
  }
  // The yard's tanks, silos and towers (yardworks.js)
  function yardWorks() {
    const axes = symAxes(cfg, W, L) || [], g = lay.ground, courts = (lays.monuments || []).filter(m => m.kind !== 'hall');
    const door = new Set(lay.entrances.concat(lay.sideDoors || []).flatMap(e => e.cells.map(([x, z]) => at(x, z))));
    // (nor where a catwalk passes overhead, or a block beside one: the pieces stand taller than that)
    const under = new Set(catwalkAt.cells.flatMap(c => [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => at(c.x + a, c.z + b)))));
    const clear = (x, z) => {
      if (under.has(at(x, z)) || vox[idx(x, F, z)] || vox[idx(x, F + 1, z)] || lays.some(l => l.type[at(x, z)] !== OUT) || courts.some(m => x >= m.x - m.court - 1 && z >= m.z - m.court - 1 && x <= m.x + m.n + m.court && z <= m.z + m.n + m.court)) return false;
      for (let d = -3; d <= 3; d++) for (let e = -3; e <= 3; e++) if (inb(x + d, z + e) && door.has(at(x + d, z + e))) return false;
      return true;
    };
    const kind = YARD_PIECES.includes(cfg.yardPieces) ? cfg.yardPieces : 'tanks'; let n = 0;
    for (const r of g ? yardSites({ W, L, ground: g, axes, clear, ...sitesOf(cfg) }) : []) {
      const along = r.w >= r.l, own = { x: axes.includes('x') && 2 * r.x0 + r.w === W, z: axes.includes('z') && 2 * r.z0 + r.l === L }, folds = [[false, false], ...(axes.includes('x') && !own.x ? [[true, false]] : []), ...(axes.includes('z') && !own.z ? [[false, true]] : []), ...(axes.length > 1 && !own.x && !own.z ? [[true, true]] : [])];
      const put3 = (fx, fz) => (u, v) => { const x = r.x0 + (along ? u : v), z = r.z0 + (along ? v : u); return [fx ? W - 1 - x : x, fz ? L - 1 - z : z]; }, big = fine && !cfg.plainFeature;
      for (const [fx, fz] of folds) n += layYard(kind, Math.max(r.w, r.l), Math.min(r.w, r.l), cfg.seed | 0, { u: along ? own.x : own.z, v: along ? own.z : own.x }, (u, y, v, part) => {
        const x = r.x0 + (along ? u : v), z = r.z0 + (along ? v : u), X = fx ? W - 1 - x : x, Z = fz ? L - 1 - z : z;
        if (y === 1) setAbs(X, F, Z, role('yard'));
        setAbs(X, F + y, Z, part === 'glass' ? ref(palette.glass) : role(part === 'light' && noLights ? 'base' : part));
      }, {
        tower(u, v, D) {
          const [x, z] = put3(fx, fz)(u, v), wet = basinOf(D), m = (D - 1) / 2;
          for (let i = -m; i <= m; i++) for (let k = -m; k <= m; k++) if (i * i + k * k <= (m + 0.5) ** 2) { setAbs(x + i, F, z + k, role('base')); if (wet(i, k)) setAbs(x + i, F + 1, z + k, ref(WATER)); }
          if (big) return setGrid('Cooling tower', towerGrid(D), false, c => [x + c.i, z + c.k, F + 1 + c.j]);
          for (const c of towerBlocks(D)) if (!c.shape || AC || halfFull(c.shape)) setAbs(x + c.i, F + 1 + c.j, z + c.k, c.name === 'light' ? role(noLights ? 'frame' : 'light') : ref(roleBlock(c.name), c.shape && AC ? { ...c.shape, cut: 'round' } : null));
        },
        fine: big,
        cap(u, v, du, dv, r) {
          const at3 = put3(fx, fz), [x, z] = at3(u, v), [a, b] = at3(u + du, v + dv), dx = a - x, dz = b - z;
          if (!big) return putAround(x + dx * r, F + LEVEL + 1, z + dz * r, 'rail');
          setGrid(YARD_LABEL.walk, yardGrid.cap(dx, dz), false, c => [x + dx * (r + 1) + c.i, z + dz * (r + 1) + c.k, F + 1 + c.j]);
        },
        // (across: what runs along the row is turned to run from one row to the next)
        sculpt(what, size, u, v, across) {
          const at0 = put3(fx, fz), at3 = across ? (a, b) => at0(u + b - v, v + a - u) : at0, along = (r.w >= r.l) !== !!across, steel = STEELED.has(what) && /brick/i.test(`${palette.wall?.id} ${palette.wall?.label}`), list = !big && yardBlocks[what]?.(...size); if (!big && !list) return false;
          if (!big) for (const c of list) { const [x, z] = at3(u + c.i, v + c.k); if (!c.j) setAbs(x, F, z, role('yard')); if (!c.shape || AC || halfFull(c.shape)) putAround(x, F + 1 + c.j, z, c.name === 'light' && noLights ? 'base' : steel && { wall: 'steel', base: 'dark' }[c.name] || c.name, c.shape && !along ? swapped(c.shape) : c.shape); }
          else setGrid(YARD_LABEL[what], steel ? inSteel(yardGrid[what](...size)) : yardGrid[what](...size), !along, c => { if (c.j < 0) return null; const [x, z] = at3(u + c.i, v + c.k); if (!c.j) setAbs(x, F, z, role('yard')); return [x, z, F + 1 + c.j]; });
          return true;
        },
        link(a, b, v) {
          const at3 = put3(fx, fz); if (big) return setGrid('Cooling pipe', linkGrid(b - a + 1), !along, c => [...at3(a + c.i, v + c.k), F + 1 + c.j]);
          const pipe = AC ? ref(roleBlock('pillar'), { shape: SHAPE.cylinder, ...orient(SHAPE.cylinder, along ? 'pipe|x' : 'pipe|z', along ? (x, y, z) => Math.hypot(y, z) < 0.5 : (x, y) => Math.hypot(x, y) < 0.5), cut: 'round' }) : role('pillar'); for (let u = a; u <= b; u++) { const [x, z] = at3(u, v); setAbs(x, F + 2, z, pipe); if (u === a || u === b) setAbs(x, F + 1, z, role('base')); }
        } });
    }
    if (!n && lays.noYard) warnings.push('The yard pieces were left out: there is no room for a yard beside a base this large, or accelerator rings stand there.');
    else if (!n) warnings.push('The yard pieces were left out: no yard has room for them.');
  }
  // What runs round the plot: pylons, a railway or a canal (surrounds.js)
  function surroundings() {
    const c = lays.surround, spots = new Set();
    if (!c) { warnings.push('What runs round the plot was left out: it would make the plot larger than it can be.'); return; }
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (ringAt(c, W, L, x, z)) { spots.add(at(x, z)); for (let y = F + 1; y <= F + SURROUND_TOP[c.kind]; y++) setAbs(x, y, z, 0); if (outdoor?.paved) outdoor.paved[at(x, z)] = 0; }
    if (outdoor?.poles) { outdoor.poleSpots = outdoor.poleSpots.filter(([x, z]) => !spots.has(at(x, z))); outdoor.poles = outdoor.poleSpots.length; }
    const q = laySurround({ W, L, F, c, axes: symAxes(cfg, W, L) || [], lamps: !noLights, fine, old: !['office', 'control'].includes(deskFor(cfg.preset, cfg.style)), seed: cfg.seed | 0,
      put: putAround });
    notes.push({ kind: 'surround', x: 0, y: F, z: 0, c, q });
  }
  // The siding along a factory's dock yard, with its train and platform (surrounds.js)
  function siding() {
    const c = lays.siding; if (!c) { warnings.push('The rail siding was left out: it needs a loading dock on a yard 26 blocks long or more (42 on a mirrored plan), and room on the plot.'); return; }
    for (let t = c.lo; t <= c.hi; t++) for (let d = 0; d < SIDING; d++) { const [x, z] = c.s === 'N' ? [t, c.at + d] : [c.at + d, t]; for (let y = F + 1; y <= F + 13; y++) setAbs(x, y, z, 0); if (outdoor?.paved) outdoor.paved[at(x, z)] = 0; }
    const q = laySiding({ W, L, F, c, lamps: !noLights, fine, old: !['office', 'control'].includes(deskFor(cfg.preset, cfg.style)), seed: cfg.seed | 0, put: putAround });
    notes.push({ kind: 'surround', x: 0, y: F, z: 0, c, q });
  }
  // (one block of either: a part of the palette, or 'glow', 'water' or 'air', and the shape it is cut to)
  function putAround(x, y, z, name, sh) { if (inb(x, z)) setAbs(x, y, z, name === 'air' ? 0 : name === 'water' ? ref(WATER) : name === 'glow' ? noLights ? ref(palette.glass) : role('bar') : name === 'glass' || name === 'rail' ? ref(palette[name] || palette.glass) : name === 'light' ? ref(palette.light) : SURROUND_BLOCKS[name] ? ref(SURROUND_BLOCKS[name], sh && AC ? { ...sh, cut: 'round' } : null) : ref(roleBlock(name), sh && AC ? { ...sh, cut: 'round' } : null)); }
  // The building's sign in large letters on the edge of its roof: over the front, or the side with a way in that has the best place for it
  function roofSign() {
    const top = new Int16Array(W * L).fill(-1), plain = new Uint8Array(W * L);
    for (let i = 0; i < W * L; i++) if (lays.some(l => isB(l.type[i]))) for (let y = H - 1; y > F; y--) { const p = vox[i + W * L * y]; if (p) { top[i] = y; plain[i] = !(pal[p].flags & 1) || pal[p].shape != null || pal[p].glow ? 1 : 0; break; } }
    const T = (x, z) => inb(x, z) ? top[at(x, z)] : -1, sides = ['S', 'N', 'E', 'W'].filter(s => lay.entrances.some(e => e.side === s)); let best = null;
    for (const s of sides.length ? sides : ['S']) {
      const [dx, dz] = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[s], ns = !!dz, far = ns ? W : L, p = (t, c) => ns ? [t, c] : [c, t];
      const doors = lay.entrances.filter(e => e.side === s).flatMap(e => e.cells.map(q => q[ns ? 0 : 1])), mid = doors.length ? doors.reduce((a, b) => a + b, 0) / doors.length : (far - 1) / 2;
      for (let c = 0; c < (ns ? L : W); c++) for (let t = 0; t < far;) {
        const edge = t2 => { const [x, z] = p(t2, c); return t2 < far && T(x, z) > F + 3 && plain[at(x, z)] && T(x + dx, z + dz) <= T(x, z) - 4; };
        if (!edge(t)) { t++; continue; }
        let e = t, lo = T(...p(t, c)), hi = lo; while (edge(e + 1) && Math.max(hi, T(...p(e + 1, c))) - Math.min(lo, T(...p(e + 1, c))) <= 1) { e++; hi = Math.max(hi, T(...p(e, c))); lo = Math.min(lo, T(...p(e, c))); }
        const q = signSize(cfg, e - t - 1, Math.max(3, Math.min(5, Math.round((hi - F) / 3))));
        if (q) {
          const from = Math.max(t + 1, Math.min(e - q.wide, Math.round(mid - (q.wide - 1) / 2)));
          const on = Math.max(...Array.from({ length: q.wide }, (_, i) => T(...p(from + i, c))));   // (it stands on the roof under it, which may be a block lower than the rest of the edge)
          let free = on + q.high < H; for (let a = from; free && a < from + q.wide; a++) for (let y = on + 1; y <= on + q.high; y++) if (vox[idx(...[p(a, c)[0], y, p(a, c)[1]])]) free = false;
          const rank = q.high * 8 + Math.min(hi, 40) * 1.5 - Math.abs(from + (q.wide - 1) / 2 - mid) * 0.5 - sides.indexOf(s) * 4 + (dx + dz) * c * 0.02;
          if (free && (!best || rank > best.rank)) best = { rank, s, q, y: on + 1, cells: Array.from({ length: q.wide }, (_, i) => p(s === 'S' || s === 'W' ? from + i : from + q.wide - 1 - i, c)) };
        }
        t = e + 1;
      }
    }
    if (!best) { warnings.push('The roof sign was left out: no stretch of roof edge over a way in is long enough for the name. Try a shorter one.'); return; }
    notes.push({ kind: 'roofsign', x: best.cells[0][0], y: best.y, z: best.cells[0][1], side: best.s, cells: best.cells, high: best.q.high, q: best.q });
  }
  // The piers along its long walls
  function hallPiers() {
    const P0 = plans[0], door = new Set(lay.entrances.flatMap(e => e.cells.map(([x, z]) => at(x, z))));
    layPiers(hallKit(0), FC, HL.piers, { ground: F + 1,
      top: (u, v) => { const [x, z] = cell(u, v); return Math.max(F, ...wallTops.map(t => t[at(x, z)] || 0)); },
      open: (u, v) => { const [x, z] = cell(u, v); if (P0.T(x, z) !== OUT || !inb(x, z)) return false; for (let y = F + 1; y < storeys[N - 1].y + 4; y++) if (vox[idx(x, y, z)]) return false; for (let d = -3; d <= 3; d++) for (let e = -3; e <= 3; e++) if (inb(x + d, z + e) && door.has(at(x + d, z + e))) return false; return true; } });
  }
  // Stair towers with glass between their corners, in a frame of the wall block, on every floor
  function glassTowers() {
    const glass = palette.window || palette.glass;
    for (const st of storeys) {
      const P = plans[st.k], up = plans[st.k + 1];
      for (const sp of st.lay.spaces) if (sp.stairTower && sp.area && glass) {
        const { x0, z0, x1, z1 } = sp.box, h = up && isB(up.type[at((x0 + x1) >> 1, (z0 + z1) >> 1)]) ? lowH + G : st.top ? topH(sp) : lowH;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let t = dx ? z0 : x0; t <= (dx ? z1 : x1); t++) {
          const x = dx ? (dx > 0 ? x1 + 1 : x0 - 1) : t, z = dz ? (dz > 0 ? z1 + 1 : z0 - 1) : t;
          if (P.T(x, z) !== WALL || P.T(x + dx, z + dz) !== OUT) continue;
          for (let y = 2; y <= h - 1; y++) { const i = idx(x, st.y + y, z); if (vox[i] && !(pal[vox[i]].shape != null)) setAbs(x, st.y + y, z, ref(glass)); }
        }
      }
    }
  }

  // The floor of the hall: each machine's bay a panel of the second floor block in an accent edge, its corners lit, and a banded walk
  // between the rows. Lights stand in the walks and the service strips only, never under a machine
  function hallFloor() {
    const s = hubId(), n = FC.pad, slots = new Set(lines(FC.len, S)), put = (u, v, name) => {
      const [x, z] = cell(u, v), y = F;
      if (P0.T(x, z) !== FLOOR || P0.SID(x, z) !== s) return;
      const r = role(name, s); setAbs(x, y, z, name === 'light' && !cfg.floorLights ? role('accent', s) : r); if (name === 'floor') mark(x, y, z, 'floor', s);
    }, P0 = plans[0];
    if (curAcc && curAcc[s] && curAcc[s].floor) return;                 // (a design of its own)
    const strips = [];                                                 // the walks: [first, last] across the hall
    for (let r = 1; r < FC.rows; r++) { const v = FC.gw + r * (n + 2 + FC.walk); strips.push([v - FC.walk, v - 1]); }
    for (let u = 0; u < FC.len; u++) for (let v = 0; v < FC.wide; v++) {
      const w = strips.find(([a, b]) => v >= a && v <= b), a = Math.min(v, FC.wide - 1 - v);
      const lit = slots.has(u) && (w ? 2 * v >= w[0] + w[1] - 1 && 2 * v <= w[0] + w[1] + 1 : a === 1) || (u === 1 || u === FC.len - 2) && slots.has(v) ;
      put(u, v, lit && cfg.floorLights ? 'light' : w && u >= FC.frames[0] && u <= FC.frames[FC.frames.length - 1] ? !paint && (FC.frames.includes(u) || v === w[0] || v === w[1]) ? 'accent' : 'aisle' : 'floor');
    }
    // (the corners' lights leave the middle of a bay 7 or more across dark: one there too)
    const heart = (u, v) => n > 5 && 2 * u === n - 1 && 2 * v === n - 1 && cfg.floorLights;
    // (a pit: hazard stripes round its edge, and its machine bay marked out on the basement's floor under it)
    for (const i of FC.pits) {
      const [u0, v0] = FC.pads[i], [x, z] = cell(u0, v0);
      for (let u = -1; u <= n; u++) for (let v = -1; v <= n; v++) {
        const eu = u < 0 || u === n, ev = v < 0 || v === n, name = eu && ev || heart(u, v) ? 'light' : eu || ev ? 'accent' : 'aisle', [a, b] = cell(u0 + u, v0 + v);
        put(u0 + u, v0 + v, name === 'accent' && (u + v) % 2 ? 'frame' : name);
        if (sub && sub[at(a, b)]) setAbs(a, CY, b, name === 'light' && !cfg.floorLights ? role('accent', s) : role(name, s));
      }
      pads.push({ x, z, w: n, l: n, y: CY, k: 0, space: s, pit: true });
    }
    for (const [u0, v0] of FC.pads.filter((_, i) => !FC.pits.includes(i))) {
      for (let u = -1; u <= n; u++) for (let v = -1; v <= n; v++) { const eu = u < 0 || u === n, ev = v < 0 || v === n; put(u0 + u, v0 + v, eu && ev || heart(u, v) ? 'light' : eu || ev ? paint ? 'floor' : 'accent' : 'aisle'); }
      const [x, z] = cell(u0, v0);
      pads.push({ x, z, w: n, l: n, y: F, k: 0, space: s });
    }
  }

  // Modern Markings' paint on the hall's floor and across the yard (modblocks.js), last of all: wherever a whole block is bare
  function floorPaint() {
    const docks = lay.entrances.filter(e => e.dock).map(e => uvOf(...e.cells[0])[1]).filter(v => v >= 0 && v < FC.wide), [ox, oz] = cell(0, 0);
    const facing = w => { const [x, z] = w[0] === 'u' ? cell(w[1] === '+' ? 1 : -1, 0) : cell(0, w[1] === '+' ? 1 : -1); return D4.find(q => q[1] === x - ox && q[2] === z - oz)[0]; };
    hallMarks({ ...FC, paint }, docks, (u, v, mark, way, way2) => {
      const [x, z] = cell(u, v); if (!inb(x, z) || model.vox[idx(x, F + 1, z)]) return;
      const under = pal[model.vox[idx(x, F, z)]]; if (!under || under.glow || under.light || under.shape != null || under.detail || under.look || under.flags & 21) return;
      const a = facing(way), i = modRef(markId(mark), markMeta(way2 ? cornerWay(a, facing(way2)) : a)); if (!i) return;
      model.vox[idx(x, F + 1, z)] = i; model.counts[0]--; if (i >= model.counts.length) { const c = new Uint32Array(pal.length); c.set(model.counts); model.counts = c; } model.counts[i]++;
    });
  }

  // The control rooms over a factory's hall, in Art Deco (deco-room.js)
  function decoRooms() {
    let made = 0, rooms = 0;
    for (const st of storeys) for (const s of plans[st.k].spaces) {
      if (!/^Control Room/.test(s.name) || !s.area || !s.box) continue;
      rooms++; curAcc = accs[st.k]; const P = plans[st.k], { x0, z0, x1, z1 } = s.box, alongX = x1 - x0 >= z1 - z0, n = (alongX ? x1 - x0 : z1 - z0) + 1, m = (alongX ? z1 - z0 : x1 - x0) + 1, high = clearH(st, s), cell = (u, v) => alongX ? [x0 + u, z0 + v] : [x0 + v, z0 + u];
      if (n < 9 || m < 5) continue;
      // (its outer wall is the side with the less building beyond it)
      const beyond = (v, d) => { let k = 0; for (let i = v; ; i += d) { const [x, z] = cell(n >> 1, i); if (!inb(x, z)) return k; if (P.T(x, z) !== OUT) k++; } }, dir = beyond(-1, -1) <= beyond(m, 1) ? 1 : -1;
      const door = (u, v) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const [x, z] = cell(u + a, v + b); if (abs2(a, b) <= 2 && inb(x, z) && P.T(x, z) === DOOR) return true; } return false; }, abs2 = (a, b) => Math.abs(a) + Math.abs(b);
      const free = (u, v, h) => { const [x, z] = cell(u, v); if (P.T(x, z) !== FLOOR || P.SID(x, z) !== s.id || door(u, v) || !vox[idx(x, st.y, z)]) return false; for (let y = 1; y <= h; y++) if (vox[idx(x, st.y + y, z)]) return false; return true; };
      const backed = u => { const [x, z] = cell(u, dir > 0 ? -1 : m); for (let y = 1; y <= Math.min(4, high - 1); y++) { const p = pal[vox[idx(x, st.y + y, z)]]; if (!p || p.shape != null || p.flags & 1) return false; } return true; };
      const tint = (u, v, name) => { const [x, z] = cell(u, v), i = idx(x, st.y, z), p = pal[vox[i]]; if (P.T(x, z) !== FLOOR || P.SID(x, z) !== s.id || !p || p.glow || p.light || p.shape != null) return; setAbs(x, st.y, z, role(name, s.id)); mark(x, st.y, z, 'floor', s.id); };
      const got = layDeco({ ...kitAt(cell, st.y, s.id), old: !['office', 'control'].includes(deskFor(cfg.preset, cfg.style)) }, { n, m, high, alongX, dir, free, backed, tint }); if (got.desk || got.bays) made++;
    }
    curAcc = accs[0];
    if (!made && rooms) warnings.push('The Art Deco control room was left out: the control room is too small for it. Make the plot wider.');
    else if (!made) warnings.push('The Art Deco control room was left out: there is no control room. It is on the second floor of a factory, over the front of the hall.');
  }

  // The rooms in the front of a factory that look out over the hall: glass in the wall to the gallery
  function lookouts(cells) {
    const glass = palette.glass || palette.window;
    for (const st of storeys) if (st.k && glass) {
      curAcc = accs[st.k];
      const P = plans[st.k], side = (x, z) => P.T(x, z) === FLOOR ? P.spaces[P.SID(x, z)] : null;
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) if (P.T(x, z) === WALL) for (const [dx, dz] of [[1, 0], [0, 1]]) {
        const a = side(x + dx, z + dz), b = side(x - dx, z - dz);
        if (!a || !b || !(a.lookout && b.gallery || b.lookout && a.gallery)) continue;
        if ([-2, -1, 1, 2].some(e => { const t = P.T(x + e * dz, z + e * dx); return t === DOOR || Math.abs(e) === 1 && [1, -1].some(q => P.T(x + e * dz + q * dx, z + e * dx + q * dz) === WALL); })) continue;
        const h = Math.min(lowH, ...[a, b].map(s => clearH(st, s))), walls = [a.id, b.id, null].map(s => role('wall', s));
        for (let y = 2; y <= h - 2; y++) { const i = idx(x, st.y + y, z); if (!walls.includes(vox[i]) || thin.has(i) || vox[idx(x + dx, st.y + y, z + dz)] || vox[idx(x - dx, st.y + y, z - dz)]) continue; vox[i] = ref(glass); cells.add(i); }
      }
    }
    curAcc = accs[0];
    return cells;
  }

  function flight(yL, n, P, Up, fill, sub, only = null, sides = ['W', 'E', 'N', 'S']) {
    const yU = yL + n;
    const below = sub ? null : walks(P, yL), above = walks(Up, yU);
    const { T, SID, spaces } = P;
    const take = y => { if (!used.has(y)) used.set(y, new Uint8Array(W * L)); return used.get(y); };
    const occL = take(yL), occU = take(yU);
    const rail = ref(palette.rail || palette.glass);
    const order = spaces.filter(s => s.box && s.kind !== 'corridor' && (only == null || s.id === only))
      .sort((a, b) => (b.kind === 'hub') - (a.kind === 'hub') || b.area - a.area);
    // (first the spots that can be walked past on the floor above, then any)
    for (const clear of [true, false]) for (const sp of order) {
      const b = sp.box;
      // a round room has little straight wall: there the flight may also stand further in, clear of it
      const insets = sp.round ? Array.from({ length: Math.max(1, Math.floor(sp.round.r) - 3) }, (_, k) => k) : [0];
      for (const side of sides) for (const k of insets) {
        const ns = side === 'W' || side === 'E';
        const [ua, ub] = ns ? [b.z0, b.z1] : [b.x0, b.x1];
        const map = (u, v) => side === 'W' ? [b.x0 + v + k, u] : side === 'E' ? [b.x1 - v - k, u] : side === 'N' ? [u, b.z0 + v + k] : [u, b.z1 - v - k];
        // open floor of this room below, open floor (any room) above, not used by another flight
        const ok = (u, v) => {
          const [x, z] = map(u, v);
          return inb(x, z) && T(x, z) === FLOOR && SID(x, z) === sp.id && Up.T(x, z) === FLOOR && !occL[at(x, z)] && !occU[at(x, z)]
            && !byVoid(P, x, z) && !byVoid(Up, x, z);
        };
        const mid = Math.round((ua + ub) / 2);
        for (const d of [1, -1]) {
          // centre the run along the wall, then try positions further out
          const starts = [];
          for (let u = ua; u <= ub; u++) starts.push(u);
          starts.sort((p, q) => Math.abs(p + d * n / 2 - mid) - Math.abs(q + d * n / 2 - mid));
          for (const u0 of starts) {
            const run = [];
            for (let i = 0; i < n; i++) run.push(u0 + d * i);
            const land = u0 + d * n;
            const foot = [[u0 - d, 0], [u0 - d, 1], ...run.flatMap(u => [[u, 0], [u, 1], [u, 2], [u, 3]]), [land, 0], [land, 1], [land, 2]];
            if (!foot.every(([u, v]) => ok(u, v))) continue;
            if (sub && ![0, 1].every(v => sub[at(...map(land, v))])) continue;
            // a solid wall below along the flight, and no doorway opening onto it on either floor
            let bad = false;
            // (a flight stood in from a round room's wall checks the whole strip behind it, out to the wall)
            for (let u = Math.min(u0 - d, land); u <= Math.max(u0 - d, land); u++) for (let v = -1; v >= -1 - k; v--) { const [x, z] = map(u, v); if (inb(x, z) && (T(x, z) === DOOR || Up.T(x, z) === DOOR)) bad = true; }
            for (const u of run) { const [x, z] = map(u, -1); if (T(x, z) !== WALL && !(sp.round && T(x, z) === FLOOR && SID(x, z) === sp.id)) bad = true; }
            // the opening upstairs: anything walkable beside it gets a railing, so no doorway may open there
            const hole = new Set(), flightCells = new Set();
            run.forEach((u, i) => [0, 1].forEach(v => { const c = at(...map(u, v)); flightCells.add(c); if (i) hole.add(c); }));
            const edge = new Set();
            for (const c of hole) {
              const x = c % W, z = (c / W) | 0;
              for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const nx = x + dx, nz = z + dz, j = at(nx, nz);
                if (!inb(nx, nz) || flightCells.has(j)) continue;
                const ut = Up.T(nx, nz);
                if (ut === DOOR) bad = true;
                if (ut === FLOOR) edge.add(j);
              }
            }
            if (bad) continue;
            // the way in at the bottom and the way out at the top both lead on to the rest of their floor
            const cellsOf = (us, vs) => us.flatMap(u => vs.map(v => at(...map(u, v))));
            if (below && !below(cellsOf([land], [0, 1]), new Set(cellsOf(run, [0, 1, 2])))) continue;
            const shut = new Set([...hole, ...edge, ...cellsOf(run, [0, 1, 2]), ...cellsOf([land], [0, 1, 2])]);
            if (clear && !above.past(shut) || !above(cellsOf([u0 - d], [0, 1]), shut)) continue;
            // place it: steps rise towards the top of the run (u0)
            const asc = ns ? (d > 0 ? 3 : 2) : (d > 0 ? 1 : 0);
            const stb = palette.stairs || palette.frame;
            const meta = /stairs/i.test(stb.id) ? ((stb.meta | 0) & ~7) | asc : stb.meta | 0;
            const sv = ref({ ...stb, meta });
            pal[sv].fixed = true;
            const railed = [], edges = [], up = ns ? (d > 0 ? 'N' : 'S') : d > 0 ? 'W' : 'E';     // (its railing: features redo it, railings.js)
            run.forEach((u, i) => {
              const sy = yU - i;
              for (const v of [0, 1]) {
                const [x, z] = map(u, v);
                for (let y = sy + 1; y <= yU; y++) setAbs(x, y, z, 0);   // headroom, through any service floor
                setAbs(x, sy, z, sv); steps.push(idx(x, sy, z));
                for (let y = yL + 1; y < sy; y++) setAbs(x, y, z, fill(sp));
                if (sub) sub[at(x, z)] = 0;
              }
              // railing on the open side: from the floor below up to one block above the step,
              // then on along the edge of the opening upstairs
              const [rx, rz] = map(u, 2);
              for (let y = yL + 1; y <= Math.min(sy + 1, yU - 1); y++) { setAbs(rx, y, rz, rail); railed.push([rx, y, rz]); }
              edges.push({ x: rx, z: rz, side, up, h0: 16 * sy + 8, h1: 16 * sy + 24, ...(i === n - 1 && { foot: 16 * (yL + 1) }) });
              setAbs(rx, yU + 1, rz, rail);
            });
            for (const v of [0, 1, 2]) { const [x, z] = map(land, v); setAbs(x, yU + 1, z, rail); }
            for (const c of edge) setAbs(c % W, yU + 1, (c / W) | 0, rail);
            // the wall side of the flight: where nothing solid stands beside a step (an open basement
            // under an inner wall), rail it too
            run.forEach((u, i) => {
              const sy = yU - i, [wx, wz] = map(u, -1);
              let open = false;
              for (let y = yL + 1; y <= Math.min(sy + 1, yU - 1); y++) if (!vox[idx(wx, y, wz)]) { setAbs(wx, y, wz, rail); railed.push([wx, y, wz]); open = true; }
              if (open) edges.push({ x: wx, z: wz, side: { W: 'E', E: 'W', N: 'S', S: 'N' }[side], up, h0: 16 * sy + 8, h1: 16 * sy + 24, ...(i === n - 1 && { foot: 16 * (yL + 1) }) });
            });
            const [x0, z0] = map(run[0], 0);
            note('stairs', x0, yL, z0, { top: yU, cells: railed, runs: edges });
            for (const [u, v] of foot) { const c = at(...map(u, v)); occL[c] = occU[c] = 1; }
            addWay(yL, cellsOf([land], [0, 1])); addWay(yU, cellsOf([u0 - d], [0, 1]));
            stairKinds.flight++;
            return true;
          }
        }
      }
    }
    return false;
  }

  // Last resort when no flight fits: a ladder against a wall, through a one-block opening with a
  // railing on its other sides upstairs. Needs open floor on both floors and a wall below to climb.
  // A spiral stair in a 3×3 shaft: a post in the middle and a step on each of the eight cells round it,
  // one block up each, turning clockwise; the last step comes up beside a landing on the floor above. The
  // shaft is railed round wherever it is not against a wall, open only where you step in and out. A
  // spiral on the floor above carries on up the same shaft from that landing. Used where a straight
  // flight does not fit. key: the building (spirals of one building stack).
  // a room cell that shapes() turns into an angled corner (a full-height slope across an inside corner of
  // plain wall), so not floor a player can walk across
  function bevelled(Q, x, z) {
    if (cfg.shapes === false || cfg.bevel === false || Q.T(x, z) !== FLOOR) return false;
    const sp = Q.spaces[Q.SID(x, z)];
    if (!sp || sp.kind === 'corridor' || sp.stairTower) return false;
    const walls = D4.filter(([, dx, dz]) => { const t = Q.T(x + dx, z + dz); return t === WALL || t === DOOR; });
    if (walls.length !== 2 || walls[0][1] === -walls[1][1] && walls[0][2] === -walls[1][2]) return false;
    // (upstairs the ways in from outside are walled up)
    const plain = (a, b) => { const t = Q.T(a, b); return t === WALL || t === DOOR && !!Q.entrance[at(a, b)] && Q !== plans[tomb ? N - 1 : 0]; };
    return walls.every(([, dx, dz]) => plain(x + dx, z + dz)) && Q.T(x - walls[0][1] - walls[1][1], z - walls[0][2] - walls[1][2]) === FLOOR;
  }
  function spiral(yL, n, P, Up, only = null, key = 'all') {
    const yU = yL + n;
    const take = y => { if (!used.has(y)) used.set(y, new Uint8Array(W * L)); return used.get(y); };
    const occL = take(yL), occU = take(yU);
    const prev = spirals.get(key);
    const stack = prev && prev.y === yL ? prev : null;
    const below = walks(P, yL), above = walks(Up, yU);
    const outer = [];
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) === 2) outer.push([dx, dz]);
    // the cell outside ring cell i you step through (a corner has two)
    const beyondOf = ([dx, dz]) => [dx + (Math.abs(dx) === 2 ? Math.sign(dx) : 0), dz + (Math.abs(dz) === 2 ? Math.sign(dz) : 0)];   // the floor past a gap
    const gaps = i => { const [ox, oz] = RING[i]; return ox && oz ? [[ox * 2, oz], [ox, oz * 2]] : [[ox * 2, oz * 2]]; };
    // need: the most walls round a spot found so far. Only a spot with more can win, so one with no more is
    // dropped before the costly room checks below.
    const try1 = (cx, cz, starts, fresh, need = -1) => {
      const roomOk = (x, z) => inb(x, z) && P.T(x, z) === FLOOR && (!fresh || only == null || P.SID(x, z) === only) && Up.T(x, z) === FLOOR;   // a shaft carries on up whichever room it is in
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx, z = cz + dz;
        if (!roomOk(x, z) || byVoid(P, x, z) || byVoid(Up, x, z)) return null;
        if (fresh && (occL[at(x, z)] || occU[at(x, z)])) return null;
      }
      // the shaft and its railing (5×5) may not cut the room in two: the rest of the room's floor must all be
      // reachable from where you step in (below) or out (above)
      const fills = new Map();   // the result depends only on the floor and the gap, not on where the steps start
      const whole = (Q, occ, g) => {
        const k = `${Q === P ? 0 : 1}:${g}`;
        if (!fills.has(k)) fills.set(k, fill(Q, g));
        return fills.get(k);
      };
      const fill = (Q, g) => {
        const [bx, bz] = beyondOf(g), s0 = Q.SID(cx + bx, cz + bz);
        const inBox = (x, z) => Math.abs(x - cx) <= 2 && Math.abs(z - cz) <= 2;
        const ok = (x, z) => inb(x, z) && !inBox(x, z) && Q.T(x, z) === FLOOR && Q.SID(x, z) === s0 && !bevelled(Q, x, z);   // (angled corners are solid)
        const seen = new Set([at(cx + bx, cz + bz)]), q = [[cx + bx, cz + bz]];
        while (q.length) { const [x, z] = q.pop(); for (const [, ex, ez] of D4) { const j = at(x + ex, z + ez); if (!seen.has(j) && ok(x + ex, z + ez)) { seen.add(j); q.push([x + ex, z + ez]); } } }
        const sp = Q.spaces[s0];
        if (!sp || !sp.box) return true;
        for (let z = sp.box.z0; z <= sp.box.z1; z++) for (let x = sp.box.x0; x <= sp.box.x1; x++) if (ok(x, z) && !seen.has(at(x, z))) return false;
        return true;
      };
      let walls = 0;
      for (const [dx, dz] of outer) {
        const x = cx + dx, z = cz + dz;
        if (!inb(x, z)) return null;
        const a = P.T(x, z), b = Up.T(x, z);
        if (a === DOOR || b === DOOR || (a !== FLOOR && a !== WALL) || (b !== FLOOR && b !== WALL)) return null;
        // its railing may not stand in front of a doorway
        if ((a === FLOOR || b === FLOOR) && D4.some(([, ex, ez]) => P.T(x + ex, z + ez) === DOOR || Up.T(x + ex, z + ez) === DOOR)) return null;
        if (a === WALL) walls++;
        if (fresh && (occL[at(x, z)] || occU[at(x, z)])) return null;   // its railing would close off other stairs
      }
      if (walls <= need) return null;
      for (const s0 of starts) {
        const e = (s0 + n - 1) % 8, inn = (s0 + 7) % 8;
        // the gap and the cell beyond it, where you come from or go to, must both be open floor
        const free = (Q, occ) => ([dx, dz]) => [[dx, dz], beyondOf([dx, dz])].every(([ex, ez]) => inb(cx + ex, cz + ez) && Q.T(cx + ex, cz + ez) === FLOOR && !occ[at(cx + ex, cz + ez)] && !bevelled(Q, cx + ex, cz + ez));
        const gi = fresh ? gaps(inn).find(free(P, occL)) : stack.go;   // carried on up: you step off where the shaft below lets you out
        const go = gaps(e).find(free(Up, occU));
        // (all of the shaft but the way out of it)
        const shut = () => { const s = new Set(); for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (inb(cx + dx, cz + dz)) s.add(at(cx + dx, cz + dz)); return s; };
        const leads = (q, g) => { const [bx, bz] = beyondOf(g); return q([at(cx + bx, cz + bz)], shut()); };
        if (gi && go && whole(P, occL, gi) && whole(Up, occU, go) && (!fresh || leads(below, gi)) && leads(above, go)) return { cx, cz, s0, e, gi, go, walls };
      }
      return null;
    };
    let best = null;
    if (stack) best = try1(stack.cx, stack.cz, [(stack.e + 1) % 8], false);
    if (!best) {
      const rooms = P.spaces.filter(sp => sp.box && sp.area > 0 && sp.kind !== 'corridor' && (only == null || sp.id === only));
      // (in a stair tower, the middle: open floor all round lets the shaft carry on up whichever way its steps end)
      for (const sp of rooms) for (let cz = sp.box.z0 + 1; cz <= sp.box.z1 - 1; cz++) for (let cx = sp.box.x0 + 1; cx <= sp.box.x1 - 1; cx++) {
        if (sp.stairTower && (cx !== (sp.box.x0 + sp.box.x1) >> 1 || cz !== (sp.box.z0 + sp.box.z1) >> 1)) continue;
        const c = try1(cx, cz, [0, 1, 2, 3, 4, 5, 6, 7], true, best ? best.walls : -1);
        if (c && (!best || c.walls > best.walls)) best = c;
      }
    }
    if (!best) return false;
    const { cx, cz, s0, e, gi, go } = best;
    const stb = palette.stairs || palette.frame, rail = ref(palette.rail || palette.glass), post = role('pillar');
    const metaOf = (dx, dz) => dx > 0 ? 0 : dx < 0 ? 1 : dz > 0 ? 2 : 3;   // the way a step rises
    // clear the shaft, from the floor below up to the floor above (but the landing)
    for (let y = yL + 1; y <= yU; y++) for (const [dx, dz] of RING) setAbs(cx + dx, y, cz + dz, 0);
    setAbs(cx + RING[e][0], yU, cz + RING[e][1], role('floor'));
    for (let y = yL + 1; y <= yU; y++) setAbs(cx, y, cz, post);   // up through the floor above, capped with a railing
    for (let i = 0; i < n - 1; i++) {
      const k = (s0 + i) % 8, [dx, dz] = RING[k], [nx, nz] = RING[(k + 1) % 8];
      const sv = ref({ ...stb, meta: /stairs/i.test(stb.id) ? ((stb.meta | 0) & ~7) | metaOf(nx - dx, nz - dz) : stb.meta | 0 });
      pal[sv].fixed = true;
      setAbs(cx + dx, yL + 1 + i, cz + dz, sv); steps.push(idx(cx + dx, yL + 1 + i, cz + dz));
    }
    // (the way the railing climbs beside each step, for railings.js: past a corner step it turns the corner)
    const railed = [], edges = [], sideOf = (dx, dz) => dx > 0 ? 'E' : dx < 0 ? 'W' : dz > 0 ? 'S' : 'N', back = { W: 'E', E: 'W', N: 'S', S: 'N' };
    const lay1 = (o, side, up, h0, h1, foot) => { if (P.T(cx + o[0], cz + o[1]) !== FLOOR) return false; edges.push({ x: cx + o[0], z: cz + o[1], side: back[side], up, h0, h1, ...(foot && { foot: 16 * (yL + 1) }) }); return true; };
    for (let i = 0; i < n - 1; i++) {
      const k = (s0 + i) % 8, [dx, dz] = RING[k], [px, pz] = RING[(k + 7) % 8], [nx, nz] = RING[(k + 1) % 8], h = 16 * (yL + 1 + i) + 8;
      if (!dx || !dz) { lay1([2 * dx, 2 * dz], sideOf(dx, dz), sideOf(nx - dx, nz - dz), h, h + 16, !i); continue; }
      const a = lay1([dx + px, dz + pz], sideOf(px, pz), sideOf(dx - px, dz - pz), h, h + 8, !i), b = lay1([dx + nx, dz + nz], sideOf(nx, nz), sideOf(nx - dx, nz - dz), h + 8, h + 16);
      if ((a || b) && P.T(cx + 2 * dx, cz + 2 * dz) === FLOOR) edges.push({ x: cx + 2 * dx, z: cz + 2 * dz, near: [dx > 0 ? 'W' : 'E', dz > 0 ? 'N' : 'S'], h: h + 8 });
    }
    // railing round the shaft below and round the opening above, open where you step in and out
    for (const [dx, dz] of outer) {
      const x = cx + dx, z = cz + dz;
      if (P.T(x, z) === FLOOR) for (let y = yL + 1; y < yU; y++) if (!(gi && dx === gi[0] && dz === gi[1] && y <= yL + 2)) { setAbs(x, y, z, rail); railed.push([x, y, z]); }
      if (Up.T(x, z) === FLOOR && !(dx === go[0] && dz === go[1])) setAbs(x, yU + 1, z, rail);
    }
    // (ways: where you step in and out, [x, y of the floor, z, the way that leads off])
    const way = (g, y) => { const [bx, bz] = beyondOf(g); return [cx + g[0], y, cz + g[1], bx - g[0], bz - g[1]]; };
    note('stairs', cx, 0, cz, { top: yU, cells: railed, runs: edges, ways: [...(gi ? [way(gi, yL)] : []), way(go, yU)] });
    const [ax, az] = RING[(e + 1) % 8];                // past the landing: railed until a spiral above goes on up
    setAbs(cx + ax, yU + 1, cz + az, rail);
    setAbs(cx, yU + 1, cz, rail);
    for (const [dx, dz] of [[0, 0], ...RING, ...outer]) { occL[at(cx + dx, cz + dz)] = 1; occU[at(cx + dx, cz + dz)] = 1; }
    // keep the way in and the way out clear of later stairs
    for (const [Q, occ, g] of [[P, occL, gi], [Up, occU, go]]) if (g) for (const [ex, ez] of [g, beyondOf(g)]) if (inb(cx + ex, cz + ez)) occ[at(cx + ex, cz + ez)] = 1;
    for (const [y, g] of [[yL, gi], [yU, go]]) if (g) { const [bx, bz] = beyondOf(g); addWay(y, [at(cx + bx, cz + bz)]); }
    spirals.set(key, { cx, cz, e, go, y: yU });
    stairKinds.spiral++;
    return true;
  }

  function ladder(yL, n, P, Up, sub, only = null) {
    const yU = yL + n;
    const occL = used.get(yL) || new Uint8Array(W * L), occU = used.get(yU) || new Uint8Array(W * L);
    const dirs = [[0, 1, 2], [0, -1, 3], [1, 0, 4], [-1, 0, 5]];   // wall at (dx, dz) -> ladder meta
    const floorBoth = (x, z) => inb(x, z) && (only == null || P.SID(x, z) === only) && P.T(x, z) === FLOOR && Up.T(x, z) === FLOOR && !occL[at(x, z)] && !occU[at(x, z)] && (!sub || sub[at(x, z)]);
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      if (!floorBoth(x, z)) continue;
      for (const [dx, dz, meta] of dirs) {
        // wall to climb on below (solid all the way up), open floor to step off from on the other side
        if (P.T(x + dx, z + dz) !== WALL || !floorBoth(x - dx, z - dz)) continue;
        let solid = true;
        for (let y = yL + 1; y < yU; y++) if (!vox[idx(x + dx, y, z + dz)]) solid = false;
        if (!solid) continue;
        const lv = ref({ id: 'minecraft:ladder', meta, label: 'Ladder', color: '8a6a3e', flags: 1 | 4 });
        pal[lv].fixed = true;
        for (let y = yL + 1; y <= yU; y++) setAbs(x, y, z, lv);
        for (const [ex, ez] of [[dz, dx], [-dz, -dx], [dx, dz]]) {      // the two sides and the wall side upstairs
          if (Up.T(x + ex, z + ez) === FLOOR) setAbs(x + ex, yU + 1, z + ez, ref(palette.rail || palette.glass));
        }
        if (sub) sub[at(x, z)] = 0;
        occL[at(x, z)] = occU[at(x, z)] = 1;
        return true;
      }
    }
    return false;
  }
}

// ---------------------------------------------------------------- block light

// The light reaches LIGHT_HEADROOM layers of open air above the model's top block (the model stops at its
// highest block), so a roof at the top of the model has its light above it, and light can pass over a
// parapet. model.light is that much longer than model.vox; the air above has no blocks.
export const LIGHT_HEADROOM = 2;
export function computeLight(model) {
  const { W, L, H, vox, pal } = model;
  const Hl = H + LIGHT_HEADROOM, N = W * L * Hl, NV = vox.length;
  const light = new Uint8Array(N);
  const emit = pal.map(p => p ? (p.glow ? 15 : p.light | 0) : 0);
  const passes = pal.map(p => !p || (p.flags & 1) === 1);          // air and glass let light through
  const buckets = Array.from({ length: 16 }, () => []);
  for (let i = 0; i < NV; i++) { const e = emit[vox[i]]; if (e) { light[i] = e; buckets[e].push(i); } }
  const WL = W * L;
  for (let lv = 15; lv > 1; lv--) {
    const b = buckets[lv];
    for (let k = 0; k < b.length; k++) {
      const i = b[k];
      if (light[i] !== lv) continue;
      const x = i % W, c = i % WL, nl = lv - 1, q = buckets[nl];
      const go = j => { if (light[j] < nl && (j >= NV || passes[vox[j]])) { light[j] = nl; q.push(j); } };
      if (x > 0) go(i - 1); if (x < W - 1) go(i + 1);
      if (c >= W) go(i - W); if (c < WL - W) go(i + W);
      if (i >= WL) go(i - WL); if (i < N - WL) go(i + WL);
    }
  }
  model.light = light;
  return light;
}

// raise light around one new emitter (light only ever increases)
function spread(model, start, lv) {
  const { W, L, vox, pal, light } = model;
  const WL = W * L, Hl = light.length / WL, NV = vox.length;
  const passes = pal.map(p => !p || (p.flags & 1) === 1);
  light[start] = Math.max(light[start], lv);
  let front = [start];
  while (front.length) {
    const next = [];
    for (const i of front) {
      const v = light[i] - 1;
      if (v <= 0) continue;
      const x = i % W, z = ((i / W) | 0) % L, y = (i / WL) | 0;
      const nb = [];
      if (x > 0) nb.push(i - 1); if (x < W - 1) nb.push(i + 1);
      if (z > 0) nb.push(i - W); if (z < L - 1) nb.push(i + W);
      if (y > 0) nb.push(i - WL); if (y < Hl - 1) nb.push(i + WL);
      for (const j of nb) if ((j >= NV || passes[vox[j]]) && light[j] < v) { light[j] = v; next.push(j); }
    }
    front = next;
  }
}

// put a floor light under every remaining dark walkable spot, and on roofs and terraces (model.roofLights
// counts those): first on a grid over open outdoor ground and over roofs, then darkest first. maxAdd is only a safety limit: every light fixes at least one dark spot, and the
// largest bases need about 750.
export const AUTO_LIGHT_MAX = 5000, GROUND_GRID = 12;
// how high each of a roof comb's three tiers is, over a room this long
const combTier = long => long < 24 ? 3 : Math.min(6, Math.round(long / 14) + 2);
export function fixDarkSpots(model, lay, lightRef, maxAdd = AUTO_LIGHT_MAX) {
  const { W, L, vox, light } = model;
  let li = model.pal.findIndex(p => p && p.id === lightRef.id && p.meta === (lightRef.meta | 0) && !p.glow);
  if (li < 0) { li = model.pal.length; model.pal.push({ ...lightRef, glow: false }); model.counts = Object.assign(new Uint32Array(model.pal.length), model.counts); }
  const lv = lightRef.light || 15;
  const fixed = model.pal.map(p => !!(p && p.fixed));
  const levels = walkLevels(model, lay, true);       // doorways too: an outside doorway can be dark
  // Glowbrushing needs a full, solid block: not glass, slabs, paths, shapes or grass (the cut block shows one texture
  // all round, so grass would have its side on top). A spot whose
  // own block can't be glowbrushed takes the commonest block beside it that can (a grass path cell becomes
  // the grass or paving it runs through), so the light still hides in the ground; only where there is
  // none does the light block go in.
  const canGlow = p => !!p && !p.glow && p.shape == null && !p.light && !(p.flags & 1) && !(p.flags & 4) && !TURF.test(p.id);
  const glowIdx = p => {
    let g = model.pal.findIndex(q => q && q.id === p.id && q.meta === p.meta && q.glow && q.shape == null);
    if (g < 0) {
      g = model.pal.length;
      model.pal.push({ ...p, glow: true, flags: p.flags & ~4, label: `Glowing ${p.label || p.id}` });
      model.counts = Object.assign(new Uint32Array(model.pal.length), model.counts);
    }
    return g;
  };
  const glowOf = (v, f) => {
    if (canGlow(model.pal[v])) return glowIdx(model.pal[v]);
    const x = f % W, z = ((f / W) | 0) % L, tally = new Map(), turf = !!model.paver && TURF.test(model.pal[v]?.id);
    // (not in a lawn, where a copy of the street or sidewalk beside it would stick out into the grass)
    if (!turf) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (x + dx < 0 || z + dz < 0 || x + dx >= W || z + dz >= L) continue;
      const q = model.pal[vox[f + dx + dz * W]];
      if (canGlow(q)) { const k = `${q.id}|${q.meta}`; tally.set(k, { q, n: (tally.get(k)?.n || 0) + 1 }); }
    }
    const best = [...tally.values()].sort((a, b) => b.n - a.n)[0];
    if (best) return glowIdx(best.q);
    // (in a lawn, or in the middle of a path through one: a paving stone)
    if (!model.paver || !turf && !(model.outdoor?.[f % (W * L)] && (f / (W * L) | 0) === (model.floorY | 0))) return 0;
    let g = model.pal.indexOf(model.paver);
    if (g < 0) { g = model.pal.push(model.paver) - 1; model.counts = Object.assign(new Uint32Array(model.pal.length), model.counts); }
    return g;
  };
  const WL = W * L;
  // The dark spots, in scan order (level, then z, then x). Adding a light only ever raises light, and only
  // changes floor blocks that were already candidates, so no spot can turn dark or become a candidate later:
  // each pass need only look through this list, which shrinks as spots are lit. The darkest spot, the first
  // in scan order on a tie, is the same one a full scan of every level would find.
  const bad = f => !vox[f] || fixed[vox[f]] || vox[f + WL] || light[f + WL] >= 8;
  let dark = [];
  for (const { y, ok } of levels) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const f = x + W * (z + L * y);
    if (ok(x + z * W) && !bad(f)) dark.push(f);
  }
  // Roofs and terraces: the top block of each column over the building (see roofTops), lit after the floors'
  // dark spots on a tie. A roof light goes in at its mirror images too, so a mirrored plan stays mirrored.
  const roof = roofTops(model, lay), tops = roofTops(model, lay, true);
  model.roofLights = 0;
  for (let c = 0; c < WL; c++) if (roof[c] >= 0 && !bad(roof[c])) dark.push(roof[c]);
  // the column c's mirror images on the plan's mirror lines (none, one or three)
  const images = c => {
    const set = [c];
    for (const ax of model.sym || []) for (const o of set.slice()) {
      const x = o % W, z = (o / W) | 0, m = ax === 'x' ? W - 1 - x + z * W : x + (L - 1 - z) * W;
      if (!set.includes(m)) set.push(m);
    }
    return set.slice(1);
  };
  const lightRoof = (f, mirrored, on = roof) => {
    const g = glowOf(vox[f], f), put = g || li;
    model.counts[vox[f]]--; model.counts[put]++;
    vox[f] = put;
    spread(model, f, g ? 15 : lv);
    let n = 1;
    // the same block at each mirror image, if it is roof there too and not lit by a light of its own yet
    if (mirrored) for (const o of images(f % WL)) {
      const f2 = on[o];
      if (f2 < 0 || (f2 / WL | 0) !== (f / WL | 0) || model.pal[vox[f2]]?.glow || model.pal[vox[f2]]?.light) continue;
      n += lightRoof(f2, false, on);
    }
    return n;
  };
  let added = 0;
  // Open outdoor ground (a bailey, a lawn, a plaza) first gets a light at each still-dark point of a
  // diagonal grid GROUND_GRID apart: points whose distances to the nearest edge across and along the plot
  // are both 0, or both GROUND_GRID / 2, modulo GROUND_GRID. The grid is counted from the nearest edge, so
  // a mirrored plan gets mirrored lights. Lighting the darkest spot one at a time leaves the lights of a
  // large lawn closer together than a grid does (about 15% more of them).
  if (model.outdoor) {
    const y = model.floorY | 0, h = GROUND_GRID / 2;
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      const a = Math.min(x, W - 1 - x) % GROUND_GRID, b = Math.min(z, L - 1 - z) % GROUND_GRID;
      if (a !== b || (a && a !== h) || !model.outdoor[x + z * W] || added >= maxAdd) continue;
      const f = x + W * (z + L * y);
      if (bad(f)) continue;
      const g = glowOf(vox[f], f);
      if (!g) continue;
      model.counts[vox[f]]--; model.counts[g]++;
      vox[f] = g;
      spread(model, f, 15);
      added++;
    }
  }
  // Roofs get the same grid, counted from the plot's edges, before the darkest spots are filled in. Only a
  // block that can be glowbrushed takes a grid light; the rest are left to the darkest-first pass.
  for (let c = 0; c < WL && added < maxAdd; c++) {
    const f = roof[c], x = c % W, z = (c / W) | 0;
    if (f < 0) continue;
    const a = Math.min(x, W - 1 - x) % GROUND_GRID, b = Math.min(z, L - 1 - z) % GROUND_GRID;
    if (a !== b || (a && a !== GROUND_GRID / 2) || bad(f) || !canGlow(model.pal[vox[f]])) continue;
    const n = lightRoof(f, true); added += n; model.roofLights += n;   // and at its images: the grid mirrors, but the lamps already there may not
  }
  // The tops of parapets, merlons and bartizans: a mob can spawn on a full block there too (sloped ones are safe).
  // Each light goes where it reaches the most dark spots round the darkest one.
  const apart = (a, b) => Math.abs(a % W - b % W) + Math.abs(((a / W) | 0) % L - ((b / W) | 0) % L) + Math.abs(((a / WL) | 0) - ((b / WL) | 0));
  let rim = []; for (let c = 0; c < WL; c++) if (tops[c] >= 0 && !bad(tops[c])) rim.push(tops[c]);
  while (added < maxAdd && (rim = rim.filter(f => !bad(f))).length) {
    const low = rim.reduce((a, f) => light[f + WL] < light[a + WL] ? f : a), near = rim.filter(f => apart(f, low) <= 14); let at = low, best = -1;
    for (const f of near) if (apart(f, low) <= 7) { let n = 0; for (const o of near) if (apart(f, o) <= 7) n++; if (n > best) { best = n; at = f; } }
    const n = lightRoof(at, true, tops); added += n; model.roofLights += n;
  }
  for (let pass = added; pass < maxAdd; pass++) {
    let worst = -1, wl = 8, n = 0;
    for (const f of dark) {
      if (bad(f)) continue;
      dark[n++] = f;
      if (light[f + WL] < wl) { wl = light[f + WL]; worst = f; }
    }
    dark.length = n;
    if (worst < 0) break;
    if (roof[worst % WL] === worst) { const n = lightRoof(worst, true); added += n; model.roofLights += n; continue; }
    // the floor block itself, glowbrushed, so the light hides in the floor design; glass, slabs and
    // shapes can't be, so they get the light block. Outdoors (a wide grass path) the nearest paving
    // within three that can be, open above, glows instead.
    const out = model.outdoor, i0 = worst % WL;
    let at = worst, g = glowOf(vox[worst], worst);
    if (!g && out && out[i0]) {
      const x = worst % W, z = ((worst / W) | 0) % L;
      near: for (let r = 2; r <= 3; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || x + dx < 0 || z + dz < 0 || x + dx >= W || z + dz >= L) continue;
        const f2 = worst + dx + dz * W;
        if (out[i0 + dx + dz * W] && !vox[f2 + WL] && !fixed[vox[f2]] && canGlow(model.pal[vox[f2]])) { at = f2; g = glowIdx(model.pal[vox[f2]]); break near; }
      }
    }
    const old = vox[at], put = g || li;
    model.counts[old]--; model.counts[put]++;
    vox[at] = put;
    spread(model, at, g ? 15 : lv);
    added++;
  }
  // A dark spot that can't take a light itself (a stair step or other fixed block) is lit from the nearest
  // floor beside it on its level that can: within 3 blocks, open above, nearest first.
  // (the ground floor and the ground outside share a level: either will do)
  const okAt = new Map();
  for (const l of levels) { const was = okAt.get(l.y); okAt.set(l.y, was ? i => was(i) || l.ok(i) : l.ok); }
  const stuck = [];
  for (const { y, ok } of levels) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const f = x + W * (z + L * y);
    if (ok(x + z * W) && vox[f] && fixed[vox[f]] && !vox[f + WL] && light[f + WL] < 8) stuck.push(f);
  }
  for (const f of stuck) {
    if (added >= maxAdd) break;
    if (light[f + WL] >= 8) continue;
    const x = f % W, z = ((f / W) | 0) % L, y = (f / WL) | 0, ok = okAt.get(y);
    let at = -1, g = 0;
    near: for (let r = 1; r <= 3; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || x + dx < 0 || z + dz < 0 || x + dx >= W || z + dz >= L) continue;
      const f2 = f + dx + dz * W;
      if (!ok(x + dx + (z + dz) * W) || !vox[f2] || fixed[vox[f2]] || vox[f2 + WL]) continue;
      at = f2; g = glowOf(vox[f2], f2); break near;
    }
    if (at >= 0) {
      const old = vox[at], put = g || li;
      model.counts[old]--; model.counts[put]++;
      vox[at] = put;
      spread(model, at, g ? 15 : lv);
      added++;
    }
    // (a floor border gives way to a light, where there is nothing but border or a fence keeps that light out)
    const under = model.pal[vox[f]].under;
    if (light[f + WL] >= 8 || !canGlow(under)) continue;
    const put = glowIdx(under);
    model.counts[vox[f]]--; model.counts[put]++;
    vox[f] = put;
    spread(model, f, 15);
    added++;
  }
  return added;
}

// Roofs and terraces (the open tops of the building, the roofs of lower parts too): for each column over a
// cell any floor builds on, the index of its top block, or -1 where that is no roof to walk on: glass, a
// slope or other shape, a light or fixed block, the top of a parapet, merlon or bartizan, or anything no
// higher than the ground floor's headroom. crests: the tops of the parapets, merlons and bartizans instead. (The light above the model's top layer is in model.light: see
// LIGHT_HEADROOM.)
export function roofTops(model, lay, crests = false) {
  const { W, L, H, vox, pal } = model, WL = W * L;
  // (a tomb's roof is its building's on the surface: its levels lie under the earth)
  const floors = model.tomb ? model.storeys.slice(-1) : model.storeys || [{ y: model.floorY | 0, lay }];
  const types = floors.map(st => (st.lay || lay).type);
  const y0 = (floors[0].y | 0) + 3;
  const out = new Int32Array(WL).fill(-1);
  for (let c = 0; c < WL; c++) {
    if (!!model.crest?.[c] !== crests || !types.some(t => t[c] !== OUT)) continue;
    let y = H - 1;
    while (y >= y0 && !vox[c + WL * y]) y--;
    if (y < y0) continue;
    const p = pal[vox[c + WL * y]];
    if (!p || (p.flags & 1) || p.shape != null || p.fixed || p.light || p.glow) continue;
    out[c] = c + WL * y;
  }
  return out;
}

// floor levels people walk on: the main floor, and the basement floor when there is one
function walkLevels(model, lay, doors) {
  const floors = model.storeys || [{ y: model.floorY | 0, lay }];
  const lv = floors.map(st => { const t = (st.lay || lay).type; return { y: st.y, main: st.k === 0 || st.k == null, sub: false, ok: i => t[i] === FLOOR || (doors && t[i] === DOOR) }; });
  if (model.sub) lv.push({ y: model.subY | 0, main: false, sub: true, ok: i => model.sub[i] === 1 });
  for (const c of model.crypts || []) lv.push({ y: c.y, main: false, sub: false, ok: i => c.walk[i] === 1 });
  for (const sv of model.services || []) lv.push({ y: sv.y, main: false, sub: false, ok: i => sv.walk[i] === 1 });
  for (const w of model.wedges || []) lv.push({ y: w.y, main: false, sub: false, ok: i => w.walk[i] === 1 });
  if (model.outdoor) lv.push({ y: model.floorY | 0, main: false, sub: false, outdoor: true, ok: i => model.outdoor[i] === 1 });
  if (model.moat) lv.push({ y: model.moat.y, main: false, sub: false, outdoor: true, ok: i => model.moat.bed[i] === 1 });
  return lv;
}

// light statistics for walkable floor (air above a floor block inside the building)
export function lightStats(model, lay) {
  const { W, L, H, vox, light } = model;
  const F = model.floorY | 0;
  const per = new Map();
  let dark = 0, total = 0, min = 15, sum = 0;
  let subN = 0, subMin = 15, subDark = 0;
  const darkCells = [];
  for (const { y, main, sub, ok } of walkLevels(model, lay, true)) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (!ok(x + z * W) || y + 1 >= H) continue;
    const i1 = x + W * (z + L * (y + 1));
    if (vox[i1] || !vox[i1 - W * L]) continue;
    const lv = light[i1];
    total++; sum += lv; min = Math.min(min, lv);
    if (lv <= 7) { dark++; darkCells.push([x, z, y + 1]); }
    if (sub) { subN++; subMin = Math.min(subMin, lv); if (lv <= 7) subDark++; continue; }
    if (!main) continue;                         // per-room figures are for the ground floor
    const s = lay.sid[x + z * W];
    if (s >= 0) {
      const e = per.get(s) || { min: 15, sum: 0, n: 0, dark: 0 };
      e.min = Math.min(e.min, lv); e.sum += lv; e.n++; if (lv <= 7) e.dark++;
      per.set(s, e);
    }
  }
  // share of open air at light >= 8 by height above the floor
  // (all floors together, counted from each floor's own floor)
  const byHeight = [];
  const topOf = new Int16Array(W * L).fill(-1);    // each column's highest block: air below it is inside
  for (let c = 0; c < W * L; c++) for (let y = H - 1; y >= 0; y--) if (vox[c + W * L * y]) { topOf[c] = y; break; }
  const floors = model.storeys || [{ y: F, lay }];
  const tally = new Map();
  floors.forEach((st, k) => {
    const end = k + 1 < floors.length ? Math.min(floors[k + 1].y, st.y + st.h + 1) : H;   // not the service floor above
    const type = (st.lay || lay).type;
    for (let y = 1; st.y + y < end; y++) {
      const e = tally.get(y) || [0, 0];
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        if (type[x + z * W] !== FLOOR) continue;
        const i = x + W * (z + L * (st.y + y));
        if (vox[i]) continue;
        // only count air that is inside (below this column's top block)
        if (topOf[x + z * W] <= st.y + y) continue;
        e[0]++; if (light[i] >= 8) e[1]++;
      }
      tally.set(y, e);
    }
  });
  for (const [y, [n, ok]] of [...tally].sort((a, b) => a[0] - b[0])) if (n) byHeight.push([y, Math.round(1000 * ok / n) / 10]);
  return { total, dark, min: total ? min : 0, mean: total ? sum / total : 0, per, darkCells, byHeight,
    sub: model.sub ? { n: subN, min: subN ? subMin : 0, dark: subDark } : null };
}
