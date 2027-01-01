import { DESIGN_KEYS } from './floors.js';
// Random settings for a new, unique base. Values stay inside ranges that make sense together (rooms
// that fit the footprint, doorways no wider than corridors, heights that leave headroom); the app then
// builds each candidate and keeps the first that passes check.js.
//
// `fixed` holds the settings the user has locked, with their current values. They are kept as they are,
// and the random picks that depend on them are made to fit around them: a locked doorway width gets
// corridors at least as wide, a locked core height gets rooms no taller, a locked atrium enough floors.
import { STYLES } from './layout.js';
import { crossingsPossible } from './crossings.js';
import { FACTORY_PLANS, planFits } from './factory.js';
import { surroundFits, yardFits } from './yardworks.js';
import { starFits } from './gigasite.js';

// settings that are locked together with another: floor plans go with the floor count, room names
// and colours with the per-room colour switch, the block choices with the preset
export const LOCK_WITH = { floors: ['floorPlans'], perRoom: ['accentShift', 'roomOverrides', 'roomNames'], preset: ['palette'] };

// opts.symmetric / opts.mirror: only styles whose plans can be mirrored (on both axes, or one), and a light grid that can be
// centred (an odd spacing), so the lights and wall bars mirror too
export function randomSettings(rand, presets, fixed = {}, opts = {}) {
  const pick = a => a[Math.floor(rand() * a.length)];
  const int = (a, b) => a + Math.floor(rand() * (Math.max(a, b) - a + 1));
  const chance = p => rand() < p;
  const has = k => fixed[k] !== undefined;
  const v = (k, gen) => has(k) ? fixed[k] : gen();

  // (castles, pyramids, tombs, necropolises and factories are picked from the seed below, so the random picks of every other
  // base stay as they were)
  const style = v('style', () => pick(Object.keys(STYLES).filter(k => !STYLES[k].castle && !STYLES[k].pyramid && !STYLES[k].tomb && !STYLES[k].factory && !STYLES[k].later && (!(opts.symmetric || opts.mirror) || STYLES[k].sym))));
  const district = !!(STYLES[style] && STYLES[style].district);
  const tower = style === 'tower';                                                    // wizard towers: a small plot, tall
  const width = v('width', () => tower ? int(5, 10) * 8 : int(district ? 9 : 6, 18) * 8);   // 48 (districts 72, towers 40) … 144
  const length = v('length', () => tower ? Math.max(40, Math.min(80, Math.round(width * (0.8 + rand() * 0.3) / 8) * 8)) : Math.max(district ? 64 : 48, Math.min(144, Math.round(width * (0.7 + rand() * 0.6) / 8) * 8)));
  // about one room per 650–1100 square blocks; pavilions need space for hallways; districts: one building per 500–900
  const per = style === 'pavilion' ? int(900, 1400) : district ? int(500, 900) : int(650, 1100);
  const rooms = v('rooms', () => Math.max(3, Math.min(20, Math.round(width * length / per))));
  const minDoor = has('door') ? Math.min(fixed.door, 9) : 0;
  const corridor = v('corridor', () => int(Math.max(3, minDoor), Math.max(6, minDoor)));
  const door = v('door', () => int(2, Math.min(corridor, 5)));
  // a locked atrium needs at least that many floors
  const floors = v('floors', () => Math.max(tower ? int(3, 6) : pick([1, 1, 2, 2, 2, 3, 3, 4]), has('atrium') ? fixed.atrium | 0 : 1));
  const lockedHub = has('hubH') ? fixed.hubH : null;
  const roomH = v('roomH', () => int(6, lockedHub ? Math.min(14, lockedHub) : 14));
  const corrH = v('corrH', () => int(5, roomH));
  const centers = style === 'ring' ? ['hub', 'courtyard'] : style === 'spine' ? ['hub', 'none'] : ['hub'];
  const dirs = ['N', 'S', 'E', 'W'].filter(() => chance(0.7));
  const SHAPES = ['rect', 'rect', 'rect', 'round', 'mixed', 'mixed', 'hub'];
  const roomShape = v('roomShape', () => pick(SHAPES));
  // each floor above the ground: about half follow the ground floor's room shape, the rest get their
  // own (not when the room shape is locked: then every floor keeps it)
  const floorPlans = Array.from({ length: floors - 1 }, () => !has('roomShape') && chance(0.5) ? { roomShape: pick(SHAPES) } : {});
  const out = {
    style, width, length, rooms, corridor, door,
    roomShape, roundRoof: tower ? (chance(0.85) ? 'spire' : 'dome') : pick(['dome', 'dome', 'dome', 'spire', 'flat', 'flat']),
    hall: int(4, 14), skybridge: chance(0.85), floatBridges: style === 'pavilion' && floors > 1 && chance(0.4),
    center: pick(centers),
    entrances: dirs.length >= 2 ? dirs : ['N', 'S'],
    seed: int(1, 99999),
    floors, storeyH: int(5, 8), service: floors > 1 && chance(0.25), serviceH: int(2, 3), floorPlans,
    atrium: floors > 1 && !tower && chance(0.6) ? int(2, floors) : 1,
    overhang: floors > 1 && !tower && chance(0.3) ? int(1, 3) : 0, pillarSpacing: int(6, 12),
    roomH, hubH: lockedHub ?? int(roomH, roomH + 6), corrH, doorH: int(3, Math.min(6, corrH - 1)),
    basement: chance(0.3), basementH: int(3, 6),
    floorStyle: pick([...DESIGN_KEYS.filter(k => k !== 'plain' && k !== 'pads'), 'mixed', 'mixed', 'mixed']), corridorEdges: pick(['light', 'accent', 'none']),
    windows: pick(['slots', 'tall', 'none']), courtyard: (chance(0.75), 'open'),                 // (a glass roof is for you to add; the chance is still drawn, so the rest comes out as before)
    lightSpacing: opts.symmetric || opts.mirror ? pick([5, 7]) : int(4, 7),
    autoLight: true,                                   // always: no spot may be left dark
    floorLights: chance(0.7), ceilingLights: chance(0.85), wallBars: chance(0.7), bands: chance(0.7),
    courtWindows: chance(0.7), courtLights: chance(0.7), domeGlow: chance(0.8), hangTurrets: chance(0.8), streetLamps: chance(0.7), parapet: chance(0.8),
    shapes: chance(0.85), chamfer: chance(0.8), trim: chance(0.8), bevel: chance(0.6), roofSlope: chance(0.8),
    preset: pick(presets), perRoom: chance(0.3), accentShift: int(0, 14),
    roomOverrides: {}, roomNames: {}, allRoomSize: null,
  };
  // buildings of 3 floors or more often get a massing style. Picked from the base's seed, not the random
  // stream, so every other pick stays as it was before massing existed. A locked massing is kept.
  const h = Math.imul(out.seed | 0, 2654435761) >>> 0;
  out.massing = has('massing') ? fixed.massing : out.floors > 2 && !district && !tower && h % 100 < 45 ? ['stepped', 'hero', 'skyline'][(h >>> 8) % 3] : 'none';
  // projecting stair towers (castle phase 5), from their own hash: about one building in four of the styles
  // that can have them, with 2 floors or more, gets 1, 2 or 4, and then no overhang
  const hs = Math.imul((out.seed | 0) ^ 0x3c6ef372, 2654435761) >>> 0;
  out.stairTowers = has('stairTowers') ? fixed.stairTowers : out.floors > 1 && ['cross', 'ring', 'spine', 'grid'].includes(out.style) && hs % 100 < 25 ? ['1', '2', '4'][(hs >>> 8) % 3] : '0';
  if (out.stairTowers !== '0' && !has('overhang')) out.overhang = 0;
  // eight-sided rooms and lamps in the parapet (phase 5), from their own hash: about one base in eight
  // gets eight-sided rooms in place of its room shape (a mix where it was a mix), about one in three lamps
  const ho = Math.imul((out.seed | 0) ^ 0x27d4eb2f, 2654435761) >>> 0;
  if (!has('roomShape') && !tower && ho % 100 < 12) out.roomShape = out.roomShape === 'mixed' || out.roomShape === 'hub' ? 'octmixed' : 'octagon';
  out.parapetLamps = has('parapetLamps') ? fixed.parapetLamps : (ho >>> 8) % 100 < 33;
  // about one base in thirteen (as often as any other style) is a castle, picked from the seed like massing.
  // A castle has no service floors, overhang, atrium or massing, and picks its own plan and towers.
  const hc = Math.imul((out.seed | 0) ^ 0x2545f491, 2654435761) >>> 0;
  if (!has('style') && !(opts.symmetric || opts.mirror) && !tower && hc % 13 === 0) {
    Object.assign(out, { style: 'castle', service: false, overhang: 0, atrium: 1, massing: 'none', width: Math.max(56, out.width), length: Math.max(56, out.length) });
  }
  // pyramids, tombs and necropolises (pyramid phase 7), from their own hash: each about as often as each other style.
  // Mirrored bases get no tombs (they can't be mirrored); a necropolis needs a big plot. Their floors step in or
  // lie below the ground, so no service floors, overhang, massing or stair towers.
  const ht = Math.imul((out.seed | 0) ^ 0x3a8f05c5, 2654435761) >>> 0, big = (k, n) => !has(k) || fixed[k] >= n;
  if (!has('style') && !tower && out.style !== 'castle' && ht % 15 < 3) {
    const to = ['pyramid', 'tomb', 'necropolis'][ht % 15];
    if ((STYLES[to].sym || !(opts.symmetric || opts.mirror)) && (to !== 'necropolis' || (big('width', 104) && big('length', 120)))) out.style = to;
  }
  const necro = out.style === 'necropolis', tomb = out.style === 'tomb', pyr = !!STYLES[out.style]?.pyramid;
  if (pyr || tomb) {
    Object.assign(out, { service: false, overhang: 0, massing: 'none', stairTowers: '0', center: 'hub' });
    if (necro) Object.assign(out, { width: Math.max(104, out.width), length: Math.max(120, out.length) });
    // (a necropolis's pyramid is half the plot across: an atrium in a smaller one leaves its core no wall for stairs)
    if (tomb || (necro && !has('atrium') && Math.min(out.width, out.length) < 136)) out.atrium = 1;
    // (a pyramid of one floor is only a plinth)
    if (pyr && out.floors < 2 && !has('floors')) { out.floors = 2 + (ht >>> 8) % 2; out.floorPlans = Array.from({ length: out.floors - 1 }, () => ({})); }
  }
  // their options, each from its own hash of the seed; every other style keeps the defaults
  const roll = (k, n) => { let x = Math.imul(out.seed | 0, 2654435761) >>> 0; for (const c of k) x = Math.imul(x ^ c.charCodeAt(0), 16777619) >>> 0; return ((x ^ (x >>> 15)) >>> 0) % n; };
  const some = (k, on, p) => { out[k] = has(k) ? fixed[k] : !!on && roll(k, 100) < p; };
  const oneOf = (k, on, list, d) => { out[k] = has(k) ? fixed[k] : on ? list[roll(k, list.length)] : d; };
  // a factory, about as often as each other style, from a hash of its own. Its hall stands open to the roof and every floor
  // is laid out with it, so no overhang, massing, atrium or room shapes of its own. (its options: below, once the rest is known)
  if (!has('style') && !tower && !pyr && !tomb && out.style !== 'castle' && big('width', 48) && big('length', 48) && roll('factory', 14) === 0) out.style = 'factory';
  // (and a factory campus in place of some of the other districts, on a plot with room for it)
  if (!has('style') && !tower && STYLES[out.style]?.district && !STYLES[out.style].castle && !STYLES[out.style].necropolis && big('width', 72) && big('length', 72) && roll('campus', 6) === 0) out.style = 'campus';
  const factory = out.style === 'factory';
  if (factory) {
    Object.assign(out, { overhang: 0, atrium: 1, massing: 'none', center: 'hub', roomShape: 'rect', width: Math.max(56, out.width), length: Math.max(56, out.length) });
    if (out.floors < 2 && !has('floors') && roll('factory floors', 100) < 60) out.floors = 2;
    out.floorPlans = Array.from({ length: Math.max(0, (has('floors') ? fixed.floors : out.floors) - 1) }, () => ({}));
  }
  // (their own themes, on about two in five of them, and now and then on another base)
  if (!has('preset') && opts.later?.length && roll('theme', 100) < (pyr || tomb ? 40 : 4)) out.preset = opts.later[roll('which theme', opts.later.length)];
  // (the factory themes, as often as the others, from a hash of their own: every other base stays as it was)
  else if (!has('preset') && opts.works?.length && !pyr && !tomb && roll('works theme', 100) < (factory ? 60 : 8)) out.preset = opts.works[roll('which works', opts.works.length)];
  // (a Nubian or tomb-world pyramid is twice as steep: only where it stays about as tall as the others get)
  const across = necro ? 0 : Math.min(out.width, out.length);
  oneOf('pyramidPlan', pyr, ['true', 'step', 'temple', 'ziggurat', ...(across <= 112 ? ['nubian', 'tombworld'] : [])], 'random');
  oneOf('pyramidTop', pyr, ['auto', 'auto', 'auto', 'capstone', 'platform', 'temple', 'comb'], 'auto');
  // (a mirrored grid leaves rooms too small to use on a necropolis's pyramid)
  oneOf('pyramidRooms', pyr, ['chambers', 'chambers', 'chambers', 'spine', 'cross', necro && (opts.symmetric || opts.mirror) ? 'chambers' : 'grid'], 'chambers');
  oneOf('pyramidFaces', pyr, ['smooth', 'stepped'], 'smooth');
  oneOf('terraceDepth', pyr, [4, 5, 6, 7, 8], 6);
  oneOf('pyramidStairs', pyr, ['inside', 'front', 'four', 'triple'], 'inside');
  const plan = out.pyramidPlan, truly = pyr && plan === 'true', tw = pyr && plan === 'tombworld', faced = truly || tw || (pyr && plan === 'nubian'), top = out.pyramidTop;
  // (most ziggurats have the triple stair they are known for)
  if (pyr && plan === 'ziggurat' && !has('pyramidStairs') && roll('triple', 3)) out.pyramidStairs = 'triple';
  some('pyramidEntrance', truly || (pyr && plan === 'step' && out.pyramidStairs === 'inside'), 50);
  some('pyramidGallery', truly && !necro && out.pyramidRooms === 'chambers' && Math.min(out.width, out.length) >= 88, 50);   // (its flights need the room)
  some('pyramidShafts', faced && !['temple', 'comb'].includes(top), 40);
  some('relievingChambers', faced && (top === 'auto' || top === 'capstone'), 40);
  some('roofComb', pyr && plan === 'temple' && top === 'auto', 60);
  // (a tomb world wears its own theme more often than not, most of it lies below ground, and it is often worn)
  if (tw && !has('preset') && opts.later?.includes('Tomb world') && roll('tomb world theme', 100) < 60) out.preset = 'Tomb world';
  some('decay', pyr, tw ? 60 : 15);
  // (phase 7's details: bands and ridges on the faces, a capstone where there is one, the chambers' features)
  const faces = faced || top === 'capstone', capped = pyr && !tw && (top === 'capstone' || (faced && top === 'auto'));
  oneOf('faceBands', pyr && faces, ['off', 'off', 'off', '3', '5', '8'], 'off');
  some('cornerRidges', pyr && faces && !tw, 25);
  oneOf('capstoneBlock', capped, ['auto', 'auto', 'gold', 'gold', 'glass', 'accent'], 'auto');
  oneOf('capstoneSize', capped, ['3', '5', '5', '7'], '5');
  some('lightSlot', (truly || tw || (pyr && plan === 'step' && out.pyramidStairs === 'inside')) && out.pyramidRooms === 'chambers' && !out.pyramidGallery, 35);   // (a gallery's flight would block it)
  some('sarcophagus', tomb || (pyr && out.pyramidRooms === 'chambers'), tomb ? 60 : 30);
  some('serdab', tomb || pyr, 25);
  some('hiddenChamber', pyr && !out.basement, tw ? 0 : 25);
  some('tombDetails', pyr || tomb, 50);
  oneOf('tombLevels', tomb, [1, 2, 2, 3, 3, 4], 2);
  oneOf('tombDescent', tomb, ['corridor', 'hall'], 'corridor');
  oneOf('tombEntrance', tomb, ['mastaba', 'pylon', 'rock', 'pyramid'], 'mastaba');
  oneOf('tombAxis', tomb, ['straight', 'bent', 'cross'], 'straight');
  some('tombWell', tomb && out.tombDescent === 'corridor', 30);
  some('cryptHalls', tomb, 40);
  oneOf('necroSats', necro, [0, 1, 1, 2], 2);
  oneOf('enclosure', necro, ['off', 'single', 'single', 'double'], 'single');
  oneOf('avenue', necro, ['off', 'statues', 'obelisks', 'threes'], 'statues');
  oneOf('necroPlace', necro, ['middle', 'middle', 'back'], 'middle');
  some('necroDecor', necro, 20);
  for (const [k, p] of [['causeway', 80], ['sacredLake', 60], ['mastabas', 75]]) if (necro) some(k, true, p); else out[k] = has(k) ? fixed[k] : true;
  out.castlePlan = has('castlePlan') ? fixed.castlePlan : 'random';
  out.castleTowers = has('castleTowers') ? fixed.castleTowers : 'random';
  // a castle's gate parts and moat, picked from the seed too: a gatehouse most times, a barbican and a
  // moat about half the time, and a drawbridge over most moats. Off on every other style.
  const hg = Math.imul((out.seed | 0) ^ 0x68e31da4, 2654435761) >>> 0, castle = out.style === 'castle';
  const gatePick = (k, on) => { out[k] = has(k) ? fixed[k] : castle && on; };
  gatePick('portcullis', hg % 100 < 65);
  gatePick('barbican', (hg >>> 7) % 100 < 45);
  gatePick('moat', (hg >>> 14) % 100 < 50);
  gatePick('drawbridge', !!out.moat && (hg >>> 21) % 100 < 70);
  // and its details (castle phase 3), from a second hash: flanking towers, machicolations, bartizans and a
  // talus about half the time each, a tower roof, now and then eight-sided towers, and arrow or cross slits
  const hd = Math.imul((out.seed | 0) ^ 0x1b873593, 2654435761) >>> 0;
  gatePick('flankTowers', hd % 100 < 50);
  gatePick('machicolations', (hd >>> 7) % 100 < 40);
  gatePick('bartizans', (hd >>> 14) % 100 < 40);
  gatePick('talus', (hd >>> 21) % 100 < 50);
  // machicolations and a talus on any other building (phase 5), from their own hash so other picks stay as they
  // were: machicolations about one base in eight, a talus about one in six. Bartizans only on castles: on other
  // buildings they mostly look out of place (they can still be switched on by hand)
  const hx = Math.imul((out.seed | 0) ^ 0x5bd1e995, 2654435761) >>> 0;
  if (!castle && !pyr && !tomb) for (const [k, on] of [['machicolations', hx % 100 < 12], ['bartizans', false], ['talus', (hx >>> 16) % 100 < 16]]) if (!has(k)) out[k] = on;
  // a grand entrance, a perimeter wall and a bent approach (phase 5), from their own hash: about one
  // building or castle in six gets a grand entrance, one base in ten a wall, and half of the walled buildings
  // a bent approach. No wall on castles (they have their own); no grand entrance or bent approach on other
  // districts.
  const he = Math.imul((out.seed | 0) ^ 0x165667b1, 2654435761) >>> 0, dist = !!STYLES[out.style]?.district;
  if (!has('grandEntrance')) out.grandEntrance = (castle || !dist) && !pyr && !tomb && he % 100 < 16;
  if (!has('perimeterWall')) out.perimeterWall = !castle && !necro && (he >>> 8) % 100 < 10;
  // (phase 5e) two moats in three are filled with water; water features on about one base in four that has
  // open ground or a courtyard (districts, a walled yard, a courtyard centre). Their own hash.
  const hw = Math.imul((out.seed | 0) ^ 0x7feb352d, 2654435761) >>> 0;
  if (!has('moatWater')) out.moatWater = !!out.moat && hw % 3 < 2;
  if (!has('water')) out.water = (!!STYLES[out.style]?.district || !!out.perimeterWall || out.center === 'courtyard') && (hw >>> 8) % 100 < 25;
  // odd room sizes, from its own hash: about one base in five
  const hr = Math.imul((out.seed | 0) ^ 0x2c1b3c6d, 2654435761) >>> 0;
  if (!has('oddRooms')) out.oddRooms = hr % 100 < 20;
  if (!has('bentApproach')) out.bentApproach = !!out.perimeterWall && !dist && (he >>> 16) % 100 < 50;
  out.towerRoof = has('towerRoof') ? fixed.towerRoof : castle ? ['auto', 'auto', 'spire', 'battlements'][(hd >>> 3) % 4] : 'auto';
  // pyramid roofs (pyramid phase 0), from their own hash: about one castle in four, and one other base in ten,
  // half of them smooth and half stepped
  const hy = Math.imul((out.seed | 0) ^ 0x4cf5ad43, 2654435761) >>> 0;
  if (!has('pyramidRoof')) out.pyramidRoof = !pyr && !tomb && hy % 100 < (castle ? 25 : 10) ? ((hy >>> 8) % 2 ? 'smooth' : 'stepped') : 'off';
  if (castle && !has('castleTowers') && (hd >>> 10) % 100 < 15) out.castleTowers = 'octagon';
  if (castle && !has('windows') && (hd >>> 17) % 100 < 60) out.windows = (hd >>> 24) % 2 ? 'cross' : 'arrow';
  // its plan (castle phase 4), from a third hash: on a plot big enough for two rings of walls, now and then
  // a concentric castle; on a long plot, now and then two wards. Else the plan is picked from the seed
  // (a keep or a quadrangle).
  const hp = Math.imul((out.seed | 0) ^ 0x7f4a7c15, 2654435761) >>> 0;
  if (castle && !has('castlePlan')) {
    const lo = Math.min(out.width, out.length), hi = Math.max(out.width, out.length);
    if (lo >= 96 + (out.moat ? 8 : 0) + (out.barbican ? 8 : 0) && hp % 100 < 30) out.castlePlan = 'concentric';
    else if (hi >= 88 && lo >= 48 && hi >= lo * 1.25 && (hp >>> 8) % 100 < 45) out.castlePlan = 'wards';
  }
  // battlements: a castle's pattern; other buildings now and then (Randomize may switch the option on)
  out.crenels = has('crenels') ? fixed.crenels : out.style === 'castle' ? ['auto', '2-1', '3-2'][(hc >>> 8) % 3] : !pyr && !tomb && (hc >>> 8) % 100 < 12 ? ['1-1', '2-1', '3-2'][(hc >>> 16) % 3] : 'auto';
  // the pyramid features for any layout (pyramid phase 6), each now and then, and more often on pyramids and tombs,
  // where they come from. Crypts under pyramids only where no basement or hidden chamber is; the plinth, the crests
  // and the ridge lines not where a pyramid's own faces are.
  const own = pyr || tomb;
  // (ways into the courtyards and something in them, on three in five of the plans with courtyards)
  out.yards = has('yards') ? fixed.yards : ['ring', 'cross'].includes(out.style) && roll('yards', 100) < 60 ? ['theme', 'garden', 'water', 'monument', 'tech'][roll('yard look', 5)] : 'off';
  // (windows inside, on one in four of the plans with corridors to look into)
  out.roomWindows = has('roomWindows') ? fixed.roomWindows : !own && ['ring', 'cross', 'grid', 'spine'].includes(out.style) && roll('windows inside', 100) < 25 ? ['corridors', 'corridors', 'rooms', 'both'][roll('windows where', 4)] : 'off';
  some('corbelCeilings', true, own ? 30 : 8);
  some('wallNiches', true, own ? 30 : 8);
  // (a stair up the outside of a pyramid takes the ground a pair of obelisks would stand on)
  const steps = pyr && (plan === 'temple' || plan === 'ziggurat' || plan === 'nubian' || tw || (plan === 'step' && out.pyramidStairs !== 'inside'));
  const open = !necro && !tomb && (dist || out.perimeterWall);
  out.obelisks = has('obelisks') ? fixed.obelisks : !steps && roll('obelisks', 100) < (own ? 25 : 7) ? (open ? ['single', 'pairs', 'threes'][roll('obelisk kind', 3)] : 'pairs') : 'off';   // (one alone or threes only where there is open ground for them)
  some('taludTablero', !own && !castle && !out.talus, 6);
  // (roof combs suit only the temples they come from, which have their own: roofComb, above)
  out.roofCombs = has('roofCombs') ? fixed.roofCombs : false;
  some('ridgeLines', !own, 7);
  some('panelledWall', out.perimeterWall, 40);
  some('districtCauseway', out.style === 'village' || out.style === 'town', 12);
  out.cryptLevels = has('cryptLevels') ? fixed.cryptLevels : !tomb && !out.hiddenChamber && roll('cryptLevels', 100) < (tw ? 70 : own ? 15 : 6) ? 1 + roll('crypt depth', 3) : 0;
  // a factory's plan (of those that fit), roof, crane and the rest; every other style keeps the defaults. What suits a castle
  // or a temple stays off it
  if (factory) for (const [k, off] of [['pyramidRoof', 'off'], ['crenels', 'auto'], ['obelisks', 'off'], ['machicolations', false], ['talus', false], ['taludTablero', false], ['corbelCeilings', false], ['wallNiches', false]]) if (!has(k)) out[k] = off;
  const inAll = { ...out, ...fixed, symmetric: opts.symmetric, mirror: opts.mirror }, multi = inAll.floors > 1;
  const fits = factory ? FACTORY_PLANS.filter(p => [true, false].every(oddRooms => planFits({ ...inAll, oddRooms }, p))) : [];     // (with odd room sizes and without: they change no other pick)
  oneOf('factoryPlan', factory, fits, 'long');
  const hall = out.factoryPlan, lowHall = hall === 'sawtooth' || hall === 'stepped';
  oneOf('frameSpacing', factory, ['auto', 'auto', 'auto', '7', '9', '11'], 'auto');
  out.machineRows = has('machineRows') ? fixed.machineRows : 'auto';
  oneOf('galleries', factory && multi && !lowHall, ['both', 'both', 'both', 'round', 'one'], 'both');
  out.loadingDock = has('loadingDock') ? fixed.loadingDock : !factory || roll('loadingDock', 100) < 80;
  oneOf('hallWalks', factory && multi && !lowHall, ['off', 'one', 'few'], 'off');
  oneOf('hallPits', factory && !!inAll.basement, ['off', 'half', 'all'], 'off');
  oneOf('hallRoof', factory && hall !== 'stepped', ['theme', 'theme', 'flat', 'monitor', 'sawtooth', 'gable', 'barrel'], 'theme');
  oneOf('hallTrusses', factory && hall !== 'stepped', ['theme', 'theme', 'plain', 'arched'], 'theme');
  oneOf('hallPiers', factory, ['theme', 'theme', 'buttress', 'fins', 'corners'], 'theme');
  oneOf('chimneys', factory && hall !== 'stepped', ['theme', 'theme', '0', '1', '2', '3', '4'], 'theme');
  oneOf('chimneyLook', factory, ['theme', 'theme', 'square', 'round', 'fluted'], 'theme');
  oneOf('hallCrane', factory && !lowHall, ['0', '1', '1', '2'], '0');
  oneOf('grandFeature', factory, ['off', 'off', 'off', 'star', 'rings'], 'off');
  some('conveyorBridge', factory && multi && hall === 'twin' && !opts.symmetric, 60);
  // the parts of a factory on other layouts, mostly with the themes and districts they suit; no pick above depends on them
  const works = ['Industrial', 'Dark industrial', 'Warehouse', 'Brick foundry', 'Modern factory', 'Steam era'].includes(out.preset) || ['industrial', 'warehouse', 'campus'].includes(out.style), plain = !factory && !pyr && !tomb && !castle;
  const now = (k, on, p, list, d) => { out[k] = has(k) ? fixed[k] : on && roll(k, 100) < p ? list[roll(k + ' which', list.length)] : d; };
  now('walkways', plain && multi && out.style !== 'tower', 25, ['one', 'few'], 'off');
  now('raisedRoofs', plain, works ? 40 : 4, ['theme', 'theme', 'gable', 'sawtooth', 'monitor', 'barrel'], 'off');
  now('roofChimneys', plain, works ? 30 : 3, ['1', '2', '2', '3', '4'], '0');
  now('wallPiers', plain, works ? 25 : 8, ['buttress', 'fins'], 'off');
  now('yardPieces', factory ? out.grandFeature !== 'rings' : plain && works && yardFits(out), factory ? 40 : 25, ['tanks', 'silos', 'water', 'headframe', 'pipes', 'mix'], 'off');
  if (!factory) now('grandFeature', starFits(out) && !castle && Math.min(out.width, out.length) >= 80, works ? 10 : 5, ['star'], 'off');
  if (!has('yardPieces') && out.yardPieces !== 'off' && roll('cooling', 5) === 0) out.yardPieces = 'cooling';
  now('catwalkLook', out.hallWalks !== 'off' || out.walkways !== 'off', 60, ['mod', 'mod', 'tape'], 'own');
  now('floorMarks', factory, 40, ['yellow', 'yellow', 'white'], 'off');
  now('railSiding', factory && out.loadingDock && !opts.symmetric, 35, [true], false);
  now('controlRoom', factory && multi, 40, ['deco'], 'plain');
  now('surround', surroundFits(out), works || factory || ['White lab', 'Neo lab', 'Research lab', 'Space station', 'Cityscape', 'Cyberpunk', 'Modern factory'].includes(out.preset) ? 15 : 3, factory || works ? ['pylons', 'railway', 'railway', 'canal'] : ['pylons', 'canal'], 'off');
  if (opts.details) {
    now('roofSign', plain || factory, works || factory ? 15 : 3, ['white', 'lit'], 'off');
  }
  // with fine detail that matches the theme (themesets.js): now and then a monument, and round crossings where corridors can have them
  if (opts.details) {
    out.monument = has('monument') ? fixed.monument : roll('monument', 100) < 15 ? 'theme' : 'off';
    out.roundCrossings = has('roundCrossings') ? fixed.roundCrossings : crossingsPossible(out) && roll('round crossings', 2) > 0;
  }
  // locked values always win; where one clashes with a random pick (a centre that doesn't suit a locked
  // style, say), the usability check decides whether the base still works
  for (const [k, val] of Object.entries(fixed)) if (val !== undefined) out[k] = val;
  return out;
}
