// The settings as data: every control of the settings panels, its windows and the Randomize menu, with its label,
// range, choices and help, in the order the page shows them; and formState(S), the rules for which controls show
// and what some of them say for a plan. The page's form and the in-game mod's screens both come from this file
// (MOD-PLAN.md §2.2). tests/settings.test.mjs checks it against index.html and against the settings S holds.
//   item types: select (options [value, label]; none: filled in by the page), range (slider: the slider's
//   [min, max]; min/max: the number box's), check, text (max: its most letters), hint (a note; for: the control it explains; fold: folds away),
//   more (a button opening a window), custom (a control the page draws itself). id: the element the rules show
//   or hide; labelId: a label the rules change; in: a wrapper the rules show or hide; help: the tooltip.
import { STYLES, oddSize } from './layout.js';
import { INKS, DRAWN, DRAWINGS, drawingGrid, drawingKey, fromGrid, inkLetter } from './drawing.js';
import { floorPlan } from './plans.js';
import { BUILT, gigaFor, gigaOptions, standsOn } from './giga.js';
import { hallLook } from './halls.js';
import { partsFit, walkwaysOn } from './factoryparts.js';
import { surroundFits, yardFits } from './yardworks.js';
import { MONUMENT_OPTIONS } from './monuments.js';
import { ownOptions, OWN_CHOICES } from './ownpieces.js';
import { crossingsPossible } from './crossings.js';
import { STREET_STYLES } from './streets.js';
import { SET_KEYS, themeDetails, ownDetails, matching } from './themesets.js';
import { STAIR_TOWER_STYLES, stairTowersOn } from './stairtowers.js';

// a room shape that gives circular rooms (eight-sided ones have flat roofs, not domes)
export const roundShape = sh => ['round', 'mixed', 'hub'].includes(sh);
// the Lighting switches that place lights: "No light sources" turns them all off
export const LIGHT_SWITCHES = ['floorLights', 'ceilingLights', 'courtLights', 'domeGlow', 'streetLamps', 'autoLight'];
// the note under Style, for each style
export const STYLE_HINTS = {
  cross: 'A core room with up to four arms, corner labs between them, and enclosed courtyards. 9 rooms gives the classic plan; more rooms split the arms.',
  ring: 'A core inside a ring corridor, with rooms around the outside edge. Set Centre to "Open courtyard" for a cloister.',
  spine: 'One long corridor down the middle with rooms on both sides and a main hall across the centre.',
  grid: 'The footprint split into blocks of rooms with corridors between them, like a campus. Use Shuffle for different splits.',
  pavilion: 'Separate room blocks with open ground between them, joined by hallways. The core sits in the middle; Shuffle changes which blocks the hallways join. Longer hallways leave fewer, smaller blocks in the same footprint.',
  warehouse: 'Rows of long warehouses, each with an office and a wide loading door onto a concrete yard, facing service roads; a cross road links the roads at one end. Every building has its own door and stairs, and light poles line the roads.',
  industrial: 'A wide main road with plots on both sides: factory halls (control room, assembly, storage) behind gravel yards, storage yards behind them, and spur roads between plots.',
  campus: 'A works laid out as one: a great machine hall behind its loading yard on a main road, with a tank yard and pump house beside it, offices on a lawn over the road, and a power house with chimneys. The hall gets a raised roof, and large campuses get more halls and roads. Something round the plot (Details, Grounds) suits it: an ore railway, say.',
  city: 'A street grid with sidewalks. Each block holds one to four buildings with alleys between them, or a parking lot, a park or a paved plaza. Light poles line every curb.',
  village: 'A green with a well in the middle and a village hall facing it; dirt paths wander out to the edges, lined with cottages, each with a garden behind. No roads, so no light poles: hidden ground lights keep it lit.',
  town: 'A paved market square, with a market hall when it is large enough, and streets leaving from the middle of each side. Rows of buildings face the square and the streets, with gardens behind.',
  suburb: 'A main road with cul-de-sacs off both sides, each ending in a turning circle, and a community centre. Houses line the streets behind front lawns, with a driveway to each front door.',
  necropolis: 'A pyramid complex: the main pyramid with a mortuary temple before it, a causeway to a valley temple at the plot\'s edge, satellite pyramids, a sacred lake and rows of mastabas, inside an enclosure wall.',
  tomb: 'A small building on the surface over 1 to 4 levels dug into the ground: stair halls, passages with side chambers or crypts, pillared halls and, deepest, the burial chamber, with earth all round.',
  pyramid: 'A square building whose floors step in as they rise: a true pyramid under sloped faces with a capstone, or a step pyramid with terraces. Each floor has its own plan, the pyramid chambers or another room style.',
  factory: 'One tall machine hall down the length of the building, open through every floor, with marked bays for machines. Side bays cut into rooms stand on both sides on every floor and open onto galleries upstairs; the lobby, stairs and control room are across the front, and a loading dock at the back.',
  castle: 'A curtain wall round a bailey, with a tower on each corner and a gatehouse between two gate towers in the middle of the front (south) wall. The towers rise a floor above the wall, with doorways out onto the battlemented wall-walk on its roof. Keep and bailey: a keep stands in the bailey, and the wall holds a passage (rooms when it is wide enough). Quadrangle: ranges of rooms all round inside the wall, round a courtyard. Concentric: a lower outer ring of walls round an inner one. Two wards: a cross wall with a middle gate splits the bailey in two.',
};

export const PANELS = [
  { key: "plan", label: "Plan", groups: [
    { label: "Shape", items: [
      { type: "select", key: "style", label: "Style" },
      { type: "hint", id: "styleHint", for: "style", fold: true },
      { type: "range", key: "width", label: "Footprint width (X)", slider: [32, 192], min: 24, max: 256 },
      { type: "range", key: "length", label: "Footprint length (Z)", slider: [32, 192], min: 24, max: 256 },
      { type: "range", key: "rooms", label: "Number of rooms (including the core or main hall)", labelId: "roomsLbl", slider: [1, 30], min: 1, max: 40 },
      { type: "select", key: "roomShape", id: "roomShapeF", label: "Room shape", options: [["rect", "Rectangular"], ["round", "Circular"], ["mixed", "Mix of circular and rectangular"], ["hub", "Circular core only"], ["octagon", "Eight-sided"], ["octmixed", "Mix of eight-sided and rectangular"]] },
      { type: "check", key: "oddRooms", label: "Odd room sizes", help: "Every room's floor comes out an odd number of blocks across, both ways, so it has a middle row and column (for a multiblock's controller, a doorway or a floor design's centre). Walls move a block where they need to; your other settings stay as they are." },
      { type: "hint", id: "oddHint", hidden: true },
      { type: "check", key: "roundCrossings", id: "roundCrossingsF", label: "Round crossings", help: "Where three or four corridors meet, they open into a round space, with a dome if Corridor ceilings are vaulted or glass (Tiles). Rooms move and grow to make space, so the plot comes out larger. Ground floor of Ring and Grid layouts, with rectangular rooms. Crossings with too little space, or beside a room given its own size, stay square." },
    ] },
    { label: "Castle", id: "castleF", ctx: true, items: [
      { type: "select", key: "castlePlan", label: "Castle plan", options: [["random", "Picked from the seed"], ["keep", "Keep and bailey"], ["quad", "Quadrangle (ranges round a courtyard)"], ["concentric", "Concentric (two rings of walls)"], ["wards", "Two wards (a cross wall)"]] },
      { type: "select", key: "castleTowers", label: "Castle towers", options: [["random", "Picked from the seed"], ["round", "Round"], ["square", "Square"], ["mixed", "Round corners, square gate towers"], ["octagon", "Eight-sided"]] },
      { type: "check", key: "portcullis", label: "Gatehouse: arched gate, portcullis and murder holes", help: "The gate's doorways get a stepped arch; the outer one a portcullis of bars, half raised; and with a floor above the gate passage, murder holes (bars) in its ceiling" },
      { type: "check", key: "moat", label: "Moat round the castle", help: "A ditch 3 deep all round the castle, inside the plot's edge. The schematic goes 3 blocks below the ground, with earth under the rest of the plot." },
      { type: "check", key: "moatWater", id: "moatWaterL", label: "Fill the moat with water", help: "Fill the moat with water, 2 deep, one block below the kerb. It is held in on every side by its banks, so nothing spills when the schematic is pasted." },
      { type: "more", label: "All castle options", win: "castleWin", sub: "Tower roofs, flanking towers, barbican, drawbridge" },
    ] },
    { label: "Pyramid", id: "pyrF", ctx: true, items: [
      { type: "select", key: "pyramidPlan", label: "Pyramid plan", options: [["random", "Picked from the seed"], ["true", "True pyramid (sloped faces over every floor)"], ["step", "Step pyramid (terraces you can walk on)"], ["temple", "Temple (terraces, a stair up the front, a temple room on top)"], ["ziggurat", "Ziggurat (buttressed terraces, a triple stair, a shrine on top)"], ["nubian", "Nubian (steep faces, a chapel at the front)"], ["tombworld", "Tomb world (steep, glowing channels, a crystal on top)"]], help: "True: sloped faces at 45° over the whole building, from the top of the ground floor's walls to a capstone; each floor stands in from the one below by its floor-to-floor height. Step: each floor stands in by the terrace depth, leaving a terrace you can walk on round it. Temple: a step pyramid with a sloped course and a framed panel along the foot of each floor's walls (talud-tablero), a stair up the front with a serpent head at the foot of each balustrade, and the top floor one temple room. Ziggurat: a step pyramid with shallow buttresses along its walls, a triple stair up to a gate on the first terrace, and the top floor one room, the shrine. Nubian: faces twice as steep as a true pyramid's, so more floors fit on a small plot, and a chapel behind a pylon (two broad towers) at the front doorway. Tomb world: as steep as a Nubian pyramid, with glowing channels up its corner ridges and round its faces at each floor, a blade on each corner, a deep portal at the front doorway and a glowing crystal on a short neck on top." },
      { type: "select", key: "pyramidRooms", label: "Floor plan", options: [["chambers", "Pyramid chambers (a core with chambers round it)"], ["spine", "Spine"], ["grid", "Campus grid"], ["cross", "Cross"]], help: "How each floor is laid out. Pyramid chambers: a core in the middle with a corridor round it, a passage along each centre line out to the walls, and chambers in the four quarters. Or one of the other room styles, fitted inside each floor (a floor under 25 across has the chambers)." },
      { type: "select", key: "pyramidTop", id: "pyramidTopF", label: "Top", options: [["auto", "As the plan has it"], ["capstone", "Capstone"], ["platform", "Landing platform"], ["temple", "Temple room"], ["comb", "Temple room with a roof comb"]], help: "What stands on top. As the plan has it: a capstone on a true, Nubian or tomb-world pyramid (there a glowing crystal), a temple room on a temple or ziggurat, a flat roof on a step pyramid. Capstone: on a pyramid with terraces, a small pyramid over the top floor. Landing platform: the top floor's roof is a flat pad with a ring, a cross and corner lamps, and a ladder up to it from inside. Temple room: the top floor is one room with its doorway to the front; on a true, Nubian or tomb-world pyramid it stands in the open, on a terrace where the faces stop. With a roof comb: a pierced crest along its roof. It needs two floors or more." },
      { type: "select", key: "pyramidFaces", id: "pyramidFacesF", label: "Faces", options: [["smooth", "Smooth (slopes)"], ["stepped", "Stepped"]], help: "A true pyramid's faces: ArchitectureCraft slopes with hip pieces at the corners (stepped while slopes are off), or a step at each course." },
      { type: "select", key: "faceBands", id: "faceBandsF", label: "Bands on the faces", options: [["off", "None"], ["3", "Every 3 courses"], ["5", "Every 5 courses"], ["8", "Every 8 courses"]], help: "A course of the Accent block round the faces every few courses up." },
      { type: "check", key: "cornerRidges", id: "cornerRidgesC", label: "Corner ridges", help: "The corners of the faces in the frame block, from the ground up to the capstone (a tomb-world pyramid's already glow)." },
      { type: "select", key: "capstoneBlock", id: "capstoneBlockF", label: "Capstone", options: [["auto", "Glowing (light bar block)"], ["gold", "Gold"], ["glass", "Glass (window block)"], ["accent", "Accent block"]], help: "What the capstone is made of. A tomb-world pyramid has its crystal instead." },
      { type: "select", key: "capstoneSize", id: "capstoneSizeF", label: "Capstone size", options: [["3", "3 across"], ["5", "5 across"], ["7", "7 across"]], help: "How wide the capstone is at its foot (a block more on a pyramid an even number of blocks across)." },
      { type: "range", key: "terraceDepth", id: "terraceDepthF", label: "Terrace depth (blocks)", slider: [3, 12], min: 3, max: 12 },
      { type: "select", key: "pyramidStairs", id: "pyramidStairsF", label: "Outside stairs", options: [["inside","Inside only"],["front","A stair up the front"],["four","A stair up each side"],["triple","A triple stair (three flights to a gate)"]], help: "Inside only: the floors are joined by their stairs inside. A stair up the front: a broad stair up the middle of the south face, from the ground to the top floor's doorway, on solid fill with a balustrade either side. A stair up each side: one up the middle of every face, as El Castillo has. A triple stair: one flight straight out from the front and one along the wall from either side, meeting under a gate on the first terrace, as at Ur; the terraces are at least two blocks deeper than a floor is high. The plot grows to fit them; the doorways they pass over are walled up. A temple always has the stair up the front (Inside only counts as that) and a ziggurat its triple stair, and with Mirror both axes on a pyramid's stairs go up all four sides (with the plan mirrored front to back, up the front and the back); mirrored both ways a triple stair is one straight stair up each side." },
      { type: "check", key: "pyramidEntrance", id: "pyramidEntranceC", label: "Entrance passage", help: "A passage 3 deep built out from the ground floor's south doorway, with a corbelled roof (each course stepping in, on upside-down stairs) and two plug blocks hung half-lowered in it. The plot grows to fit it. Not with a stair up the front." },
      { type: "check", key: "lightSlot", id: "lightSlotC", label: "Light slot", help: "A glazed slot over the front doorway, in line with openings through every wall behind it, so light falls along the passage onto a lamp in the far wall of the core (as at Newgrange). It needs a doorway in line with the core, as the pyramid chambers floor plan has." },
      { type: "check", key: "pyramidGallery", id: "pyramidGalleryC", label: "Grand Gallery", help: "A true pyramid's stair up the middle of its south side: in each floor a flight runs up the passage from the south doorway and out through the ceiling, coming up at the next floor's doorway, so one straight stair joins every floor." },
      { type: "check", key: "roofComb", id: "roofCombC", label: "Roof comb", help: "A temple's crest: a pierced wall along the middle of the temple room's roof, in three tiers, each narrower than the one below, their top courses glowing. It grows with the room, which gets a flat roof for it." },
      { type: "check", key: "hiddenChamber", id: "hiddenChamberC", label: "Hidden chamber", help: "A low room under the core of the ground floor, reached by a flight of stairs down from the core. Not with a basement or crypt levels." },
      { type: "check", key: "pyramidShafts", id: "pyramidShaftsC", label: "Shafts", help: "A true pyramid's shafts: from the middle of the top floor's north and south walls, a 1 × 1 channel lined in the face block runs out to the face, where it ends in a light." },
      { type: "check", key: "relievingChambers", id: "relievingChambersC", label: "Relieving chambers", help: "A true pyramid's relieving chambers: over the top floor's core, under the faces, three low gaps between beams of the pillar block, with a pent roof of slopes over them (a stepped one with slopes off). Closed in, seen with the Cut slider." },
      { type: "check", key: "decay", id: "decayC", label: "Decay", help: "A pyramid worn by time: patches of its faces and outside walls in the Worn blocks part, and here and there a slope missing from a steep pyramid's faces, always with a full block behind it. Picked from the seed. Nothing you walk on is touched." },
      { type: "hint", id: "pyrHint", for: "pyramidPlan", fold: true, text: "Each floor above the ground is a smaller square in the middle of the one below, with its own plan and a doorway in the middle of each side out onto the roof below: a step pyramid's terrace, or a true pyramid's space under the faces (lit, for cables, pipes and machines). The floors stop before one would be under 9 across. Outside stairs, talud-tablero and buttresses use the Base block, their mouldings the Frame block. The faces and capstone use the Tower roofs block (the Slopes block while that is unset) and the wall light bar block." },
    ] },
    { label: "Tomb", id: "tombF", ctx: true, items: [
      { type: "range", key: "tombLevels", id: "tombLevelsF", label: "Levels below ground", slider: [1, 4], min: 1, max: 4 },
      { type: "select", key: "tombDescent", id: "tombDescentF", label: "Going down", options: [["corridor","Descending corridors"],["hall","Stair halls"]], help: "Descending corridors: each level runs on from the one above, further along the plot, down a flight at the end of its hall (the Valley of the Kings), with a way back up from the burial chamber. Stair halls: the levels lie one under another, joined by flights in a stair hall under the building." },
      { type: "select", key: "tombEntrance", id: "tombEntranceF", label: "Surface entrance", options: [["mastaba","Mastaba (a low hall with a sloped foot)"],["pylon","Pylon gateway (two tall towers at the front)"],["rock","Rock-cut front (set into a mound)"],["pyramid","Pyramid (a hall under a pyramid)"]], help: "The building on the surface, over the first stair hall: a mastaba, a hall between two tall pylons, a hall set into a mound of earth with only its front open, or a hall under a pyramid roof." },
      { type: "select", key: "tombAxis", id: "tombAxisF", label: "Plan shape", options: [["straight","Straight"],["bent","Bent (steps aside at each level)"],["cross","Straight, with a cross-shaped burial chamber"]], help: "The line the levels follow. Bent: each level's passage steps across to one side and back (descending corridors only). Cross: the burial chamber is a cross, its arms out from the middle (Newgrange)." },
      { type: "check", key: "tombWell", id: "tombWellC", label: "Well shafts", help: "A pit 4 deep across the passage of each level but the deepest, with a light at its foot and a walkway along the middle over it (descending corridors only)." },
      { type: "check", key: "cryptHalls", id: "cryptHallsC", label: "Crypt halls", help: "Each level's passage is a long gallery with rows of small identical crypts either side, for single machines or storage." },
      { type: "check", key: "tombDetails", id: "tombDetailsC", label: "Tomb details", help: "Corbelled passages (the top of each passage steps in on upside-down stairs), a lit niche in the passage walls every few blocks, and a false door (a framed panel) in the middle of each chamber's outside wall." },
      { type: "check", key: "sarcophagus", label: "Sarcophagus", help: "A stone chest with a glowing line along its lid, in the middle of a tomb's burial chamber or of a pyramid's highest core with room for it." },
      { type: "check", key: "serdab", label: "Serdab", help: "A closed cell against a wall of the largest chamber of the lowest floor (or the hall, or a tomb's next level up, when no chamber has room), with a statue inside that looks out through a slit one block across." },
      { type: "hint", id: "tombHint", for: "tombLevels", fold: true, text: "Floor 1 is the deepest level and the top floor the building on the surface; Floors, odd room sizes, the basement and service floors don't apply. Each level is a stair hall, a passage (with side chambers or crypts) and a pillared hall; the deepest ends in an antechamber and the burial chamber. Descending corridors run along the plot's longer side: on a short plot, fewer levels fit. Earth fills round and over the levels, so the schematic meets the terrain: use the Cut slider or Layers to see inside." },
    ] },
    { label: "Necropolis", id: "necF", ctx: true, items: [
      { type: "range", key: "necroSats", label: "Satellite pyramids", slider: [0, 3], min: 0, max: 3, help: "Small pyramids east of the main one, in a row from the line of its south face northwards (west too, when that side has no room). Each is one room under a pyramid roof. Mirrored side to side, each has a twin on the west." },
      { type: "check", key: "causeway", label: "Walled causeway", help: "The path from the mortuary temple to the valley temple has a wall 3 high along each side, with a lamp every 6 blocks inside. Off: a plain path." },
      { type: "select", key: "enclosure", label: "Enclosure wall", options: [["off", "None"], ["single", "Single"], ["double", "Double"]], help: "A wall 5 high round the whole necropolis, a block in from the plot's edge, panelled with a buttress every 4 blocks and a false door every 16 on its outside face. The valley temple is its gate. Double: a second ring 3 inside the first." },
      { type: "select", key: "avenue", label: "Avenue", options: [["off", "None"], ["statues", "Statues"], ["obelisks", "Obelisks"], ["threes", "Obelisks in threes"]], help: "Along both sides of the causeway: a statue every 10 blocks or so, looking out over the yard, an obelisk every 4, or obelisks in groups of three with the middle one taller." },
      { type: "check", key: "sacredLake", label: "Sacred lake", help: "A pool 2 deep behind the pyramid, with paving round it (beside the causeway when there is no room behind)." },
      { type: "check", key: "mastabas", label: "Mastaba rows", help: "Rows of small flat-roofed huts, one room each, wherever the plot has room, nearest the pyramid first (40 at most)." },
      { type: "select", key: "necroPlace", label: "Main pyramid", options: [["middle", "North of the middle"], ["back", "At the back of the plot"]], help: "Where the main pyramid stands on the middle line. At the back: against the north edge, with a longer causeway before it and the sacred lake beside that." },
      { type: "check", key: "necroDecor", label: "Mostly decoration", help: "Only the main pyramid has rooms. The satellite pyramids, mastabas and temples are solid landmarks, and the way in runs straight through the two temples." },
      { type: "hint", id: "necHint", for: "necroSats", fold: true, text: "The main pyramid stands on the middle line, north of the plot's middle or at its back, and is half as wide as the plot's shorter side; it takes the Pyramid settings. Before its south face, a mortuary temple with doors north and south, and a causeway from it to the valley temple at the south edge, the way in. The other buildings each stand on their own with a doorway: satellite pyramids, mastabas, the temples." },
    ] },
    { label: "Factory", id: "factoryF", ctx: true, items: [
      { type: "select", key: "factoryPlan", id: "factoryPlanF", label: "Factory plan", options: [["random", "Picked from the seed"], ["long", "Long hall"], ["twin", "Twin halls"], ["sawtooth", "Saw-tooth works"], ["stepped", "Stepped works"]], help: "Long hall: one tall hall with side bays and galleries. Twin halls: two of them with an open court between, a house with the lobby at the court's front and a passage across its back. Saw-tooth works: a wide hall one floor high on rows of pillars, for many small machines, with the floors above over its front only. Stepped works: offices and labs in floors that step back over a hall on the ground floor. A plan that does not fit the plot, or is mirrored both ways, is laid out as a Long hall." },
      { type: "select", key: "frameSpacing", id: "frameSpacingF", label: "Frame spacing", options: [["auto", "Auto: suits the machine pads"], ["7", "7 blocks"], ["9", "9 blocks"], ["11", "11 blocks"]], help: "The clear blocks between the hall's frames. Columns, girders and the walls between the side bays stand on the frame lines." },
      { type: "select", key: "machineRows", id: "machineRowsF", label: "Rows of machines", options: [["auto", "Auto: as many as fit"], ["1", "One row"], ["2", "Two rows"]], help: "How many rows of machine pads run down the hall. The side bays take the width that is left." },
      { type: "select", key: "galleries", id: "galleriesF", label: "Galleries", options: [["both", "Both sides"], ["one", "One side"], ["round", "All round"]], help: "The walkways along the hall on the floors above, which the side bays open onto. On a side without one, the bays open into each other." },
      { type: "check", key: "loadingDock", id: "loadingDockC", label: "Loading dock", help: "Large doorways at the back of the hall, under a canopy, onto a paved yard 7 blocks deep or more inside the plot. Small plots, and plans mirrored both ways, have none." },
      { type: "check", key: "railSiding", id: "railSidingC", label: "Rail siding at the dock", help: "A track along the far edge of the loading yard, with a train of ore wagons at a loading tower and a raised platform with lamps and goods beside it. The engine suits the theme. The schematic grows by up to 8 blocks for it. Needs the loading dock, and a side 26 blocks long or more (42 on a mirrored plan)." },
      { type: "select", key: "hallWalks", id: "hallWalksF", label: "Catwalks through the hall", options: [["off", "None"], ["one", "One way across"], ["few", "A network"]], help: "Long level runs of open grating through the hall, from gallery to gallery on every floor above the ground, 3 wide between their railings. Stairs join the floors where runs meet or reach a gallery. They pass between the machines, never over one." },
      { type: "select", key: "hallPits", id: "hallPitsF", label: "Machine pits", options: [["off", "None"], ["half", "Every other bay"], ["all", "Every bay"]], help: "Machine bays open down to the basement, with striped edges and a railing. A machine in one stands on the basement's floor, so it can be that much taller. Needs the basement." },
      { type: "select", key: "floorMarks", id: "floorMarksF", label: "Painted floor lines", options: [["off","None: striped blocks"],["yellow","Yellow paint"],["white","White paint"]], help: "Thin lines and arrows from the Modern Markings mod, laid on the floor: round every machine bay, along the walks, and as loading lanes across the dock. They take the place of the rows of accent blocks, and you can walk on them." },
      { type: "select", key: "controlRoom", id: "controlRoomF", label: "Control room", options: [["plain","Like the other rooms"],["deco","Art Deco"]], help: "The room upstairs that looks out over the hall, after the 1930s one at Battersea: a horseshoe desk of lamps and switches, a wall of dials between pilasters, an inlaid floor and, in a room 5 blocks high or more, a cornice round a ceiling of light. Sculpted with Tiles on. Needs two floors, and a hall wide enough for a control room of its own." },
      { type: "hint", id: "factoryHint", for: "frameSpacing", fold: true, text: "The hall runs along the plot's longer side, open to the roof, with its front (lobby, stairs and offices) at the south end, or the east end on a plot wider than long. Number of rooms counts the hall, the lobby and the side bays. In a Long hall and Twin halls every floor has the same walls. Machine pad size, under Floor design, sets the marked bays on the hall's floor." },
    ] },
    { label: "Factory: roof, crane and outside", id: "hallsF", ctx: true, items: [
      { type: "select", key: "hallRoof", id: "hallRoofF", label: "Hall roof", options: [["theme", "To suit the theme"], ["flat", "Flat, with roof lights"], ["monitor", "Monitor (a raised glass strip)"], ["sawtooth", "Saw-tooth (a row of glass-backed teeth)"], ["gable", "Gable with clerestory (high windows under a pitched roof)"], ["barrel", "Barrel (a round vault)"]], help: "The roof over the machine hall. A raised roof is open to the hall below. The rest of the building keeps its flat roof. A very wide hall gets several side by side." },
      { type: "select", key: "hallTrusses", id: "hallTrussesF", label: "Roof trusses", options: [["theme", "To suit the theme"], ["off", "None (girders only)"], ["plain", "Plain (diagonal webs)"], ["arched", "Arched"]], help: "A truss on every frame of the hall. Under a flat roof they hang 2 blocks below the girders, where that leaves room for a machine 7 high." },
      { type: "select", key: "hallPiers", id: "hallPiersF", label: "Outside piers", options: [["theme", "To suit the theme"], ["flat", "None"], ["buttress", "Buttresses"], ["fins", "Paired fins"], ["corners", "Thick corner piers"]], help: "Piers on the long outside walls, on the hall's frame lines, or at the building's corners. The schematic grows by 1 or 2 blocks each side for them." },
      { type: "select", key: "chimneys", id: "chimneysF", label: "Chimneys", options: [["theme", "To suit the theme"], ["0", "None"], ["1", "One"], ["2", "Two in a row"], ["3", "Three in a row"], ["4", "Four in a row"]], help: "Hollow chimneys on the roof beside the hall, over the Boiler House where there is one. A mirrored plan has them on both sides." },
      { type: "select", key: "chimneyLook", id: "chimneyLookF", label: "Chimney look", options: [["theme", "To suit the theme"], ["square", "Square, with bands"], ["round", "Round"], ["fluted", "Fluted"]], help: "What the chimneys are like." },
      { type: "select", key: "hallCrane", id: "hallCraneF", label: "Travelling crane", options: [["0", "None"], ["1", "One"], ["2", "Two"]], help: "A crane on rails along both sides of the hall, right under its roof, with a trolley, a hook and a driver's cab. It stands between two machines, never over one." },
      { type: "check", key: "conveyorBridge", id: "conveyorBridgeC", label: "Conveyor bridge", help: "Twin halls only: a closed passage over the court from one hall's galleries to the other's. It slopes up a floor in a factory of three floors or more, and is level with two, or on a mirrored plan." },
    ] },
    { label: "Pavilions", id: "pavF", ctx: true, items: [
      { type: "range", key: "hall", id: "hallF", label: "Hallway length between pavilions", slider: [1, 24], min: 1, max: 40 },
      { type: "check", key: "skybridge", id: "skybridgeF", label: "Glass skybridges: hallways with glass walls and roof" },
      { type: "check", key: "floatBridges", id: "floatBridgesF", label: "Floating bridges: hallways on upper floors only; each pavilion gets its own door and stairs" },
    ] },
    { label: "Round rooms and turrets", id: "roundG", ctx: true, items: [
      { type: "select", key: "roundRoof", id: "roundRoofF", label: "Roof of circular rooms", options: [["dome", "Dome, with a glass oculus"], ["spire", "Wizard tower spire"], ["flat", "Flat"]] },
      { type: "hint", id: "roundHint", for: "roundRoof", fold: true, text: "A circular room is the largest circle that fits its space; longer rooms get straight sides and round ends. In a mix, about half the rooms and the core are circular. Domes go on circular rooms with nothing built above them; the others keep a flat roof. Floors above the ground can set their own room shape under Floors; over circular rooms, rooms stay the shape the walls below leave them." },
      { type: "check", key: "hangTurrets", id: "hangTurretsF", label: "Hanging turrets on upper floors", help: "On the top floor, or the top two floors, a smaller round turret juts out from the main tower, held up by a pointed corbel instead of pillars" },
    ] },
    { label: "Paths and doors", items: [
      { type: "select", key: "center", id: "centerF", label: "Centre", options: [["hub", "Core room"], ["courtyard", "Open courtyard"], ["none", "No central hall"]] },
      { type: "range", key: "corridor", label: "Corridor width", labelId: "corridorLbl", slider: [2, 8], min: 2, max: 9 },
      { type: "range", key: "door", label: "Doorway width (rooms and core)", slider: [1, 8], min: 1, max: 9, help: "Doorways into rooms and the core. Where two corridors meet they stay open at full width." },
      { type: "custom", key: "entrances", id: "entrF", label: "Outside entrances" },
    ] },
    { label: "Variation", items: [
      { type: "custom", key: "seed" },
    ] },
  ] },
  { key: "floors", label: "Floors", groups: [
    { label: "Floors", items: [
      { type: "range", key: "floors", label: "Floors", slider: [1, 8], min: 1, max: 8 },
    ] },
    { label: "Below and between", id: "serviceG", items: [
      { type: "check", key: "basement", label: "Service basement under the building" },
      { type: "range", key: "basementH", id: "basementF", label: "Basement height (clear blocks)", slider: [2, 12], min: 2, max: 16 },
      { type: "range", key: "cryptLevels", id: "cryptLevelsF", label: "Crypt levels below ground", slider: [0, 4], min: 0, max: 4 },
      { type: "hint", id: "cryptLevelsHint", for: "cryptLevels", fold: true, text: "Levels below the ground floor, or below the basement: long galleries with rows of small crypts either side, for single machines or storage, with a flight of stairs down to each level. Separate buildings each get their own where there is room for the stairs." },
      { type: "check", key: "groundFill", id: "groundFillL", label: "Fill around the basement and crypts with earth", help: "Dirt below the ground and grass at it, outside the building, so a pasted schematic meets the terrain instead of leaving a pit" },
      { type: "hint", id: "basementHint", for: "basement", fold: true, text: "An open level under the whole building, with pillars under the walls, walkways under the corridors and stairs down from the core or largest room. The main floor is its ceiling." },
      { type: "check", key: "service", id: "serviceC", label: "Service floor between floors for cables and pipes" },
      { type: "range", key: "serviceH", id: "serviceF", label: "Service floor height (clear blocks)", slider: [2, 6], min: 2, max: 6 },
      { type: "hint", id: "serviceHint", for: "service", fold: true, text: "A crawl space between each floor and the next, wherever both are built: walled round its edge, lit on the light grid, a ladder up into it from the floor below, and the stairs pass through it." },
    ] },
    { label: "Ceiling heights", items: [
      { type: "hint", id: "heightsHint", text: "With several floors these set the top floor; the floors below use the lower-floor height." },
      { type: "range", key: "roomH", label: "Room ceiling height (clear blocks)", slider: [3, 30], min: 3, max: 40 },
      { type: "range", key: "hubH", label: "Core / main hall height", slider: [3, 30], min: 3, max: 40 },
      { type: "range", key: "corrH", label: "Corridor height", slider: [3, 30], min: 3, max: 40 },
      { type: "range", key: "doorH", label: "Doorway height", slider: [2, 12], min: 2, max: 20 },
    ] },
    { label: "Upper floors", id: "upperF", items: [
      { type: "range", key: "storeyH", id: "storeyHF", label: "Height of each lower floor (clear blocks)", slider: [3, 16], min: 3, max: 24 },
      { type: "range", key: "atrium", id: "atriumF", label: "Atrium through floors (1 = none)", slider: [1, 8], min: 1, max: 8 },
      { type: "range", key: "overhang", id: "overhangF", label: "Upper floors may overhang by (blocks)", slider: [0, 6], min: 0, max: 6 },
      { type: "select", key: "massing", id: "massingF", label: "Massing", options: [["none", "None (every floor covers the plan below)"], ["stepped", "Stepped terraces (floors step down from the core to the edges)"], ["hero", "Hero tower (a tall core over a low podium)"], ["skyline", "Skyline (big rooms rise high, small rooms stay low)"]], help: "How the building's height is shared out. The core (or the largest room) rises all the floors; the rest rise fewer, so the base reads as several volumes, with roof terraces where a part is lower than its neighbour." },
      { type: "select", key: "stairTowers", id: "stairTowersF", label: "Stair towers", options: [["0", "None (stairs inside the building)"], ["1", "One"], ["2", "Two"], ["4", "Four"]], help: "Stair towers stand out from the outer walls, each with a spiral stair, instead of stairs in the rooms." },
      { type: "select", key: "stairTowerLook", id: "stairTowerLookF", label: "Stair tower walls", options: [["solid", "Solid, as the building's walls"], ["glass", "Glass between the corners"]], help: "What the stair towers' outside walls are made of." },
      { type: "hint", id: "stairTowersHint", for: "stairTowers", fold: true, text: "Stair towers (7 × 7 inside) stand out 8 blocks from straight stretches of outer wall, with a spiral stair and a doorway into the building on each floor, so the rooms keep their floor for machines. They rise as high as the wall behind them, and stand outside the footprint, so the schematic is up to 16 wider and longer. With them, floors don't overhang. Cross, ring, spine, campus grid and factory (on its front), 2 floors or more." },
      { type: "hint", id: "massingHint", for: "massing", fold: true, text: "Massing shapes the building's height: the core or largest room rises all the floors and steps back near the top, and the rest rise fewer, joined to the core so every floor stays one building. It works with 2 floors or more, on single-building styles (not districts or wizard towers)." },
      { type: "range", key: "pillarSpacing", id: "pillarSpacingF", label: "Pillar spacing under overhangs (blocks)", slider: [4, 16], min: 4, max: 16 },
      { type: "more", label: "Per-floor plans", win: "floorsWin", sub: "Give each floor above the ground its own layout and rooms" },
    ] },
  ] },
  { key: "blocks", label: "Blocks", groups: [
    { label: "Progress and theme", items: [
      { type: "select", key: "progress", label: "My progress", help: "The stage you've reached in the game. Blocks you can't make yet are greyed out and marked, the colour tools leave them out, and Randomize picks themes you can build." },
      { type: "hint", for: "progress", fold: true, text: "Set the stage you've reached, and the planner marks the blocks you can't make yet. Each theme shows the stage its blocks need." },
      { type: "custom", key: "theme" },
      { type: "hint", id: "adaptNote", hidden: true },
    ] },
    { label: "Parts", items: [
      { type: "custom", key: "parts" },
      { type: "hint", text: "Pick a part, then Change block… to choose another (or double-click the part) from the pack's 12,000+ blocks, by name or by colour. Tick Glowing in the picker to make any full block a light source with the Architect's Glowbrush." },
      { type: "hint", text: "Walls, floors and ceilings can blend from one block to another: pick one and use Add gradient…." },
    ] },
  ] },
  { key: "details", label: "Details", groups: [
    { label: "Floors and walls", items: [
      { type: "select", key: "floorStyle", label: "Room floors", options: [["aisle", "Centre aisle with accent lines"], ["border", "Accent border"], ["tiles", "Framed tiles (lights at the crossings)"], ["checker", "Large checkerboard with border"], ["chess", "Fine checkerboard"], ["bosses", "Framed lights"], ["lattice", "Crossing straps"], ["brackets", "Corner brackets"], ["plaid", "Plaid"], ["dots", "Dotted"], ["stripes", "Stripes"], ["chevron", "Chevrons"], ["bond", "Brick bond"], ["spiral", "Square spiral"], ["star", "Compass star"], ["rosette", "Rosette"], ["banded", "Checker band border"], ["cross", "Cross inlay"], ["medallion", "Woven medallion"], ["rings", "Concentric squares"], ["diamond", "Concentric diamonds"], ["weave", "Basket weave"], ["pads", "Machine pads (squares sized for multiblocks)"], ["plain", "Plain"], ["mixed", "Mixed: a design per room"]] },
      { type: "select", key: "padSize", id: "padSizeF", label: "Machine pad size", options: [["auto", "Auto: suits My progress, smaller where a room is small"], ["3", "3 × 3 (Coke Oven, EBF, Vacuum Freezer)"], ["5", "5 × 5 (Pyrolyse Oven, Industrial Centrifuge)"], ["7", "7 × 7 (Chemical Plant, Molecular Transformer)"], ["9", "9 × 9 (Mega Chemical Reactor, Elemental Duplicator)"], ["11", "11 × 11 (Coolant Tower, Drone Centre)"], ["15", "15 × 15 (Fusion Reactor, Solar Tower)"]], help: "Pads for GregTech multiblocks, each framed by a one-block border for hatches, cables and pipes, with walkways at least 3 wide between them and round the walls. Lights go only in the walkways." },
      { type: "select", key: "corridorEdges", label: "Corridor floor edges", options: [["light", "Light blocks"], ["accent", "Accent colour"], ["none", "Same as floor"]] },
      { type: "select", key: "windows", label: "Exterior windows", options: [["slots", "Slots"], ["tall", "Tall"], ["arrow", "Arrow slits"], ["cross", "Cross slits"], ["none", "None"]] },
      { type: "select", key: "courtyard", label: "Courtyards", options: [["glass", "Glass roof (enclosed)"], ["open", "Open (no roof)"]] },
      { type: "select", key: "yards", id: "yardsF", label: "Inside the courtyards", options: [["off", "Nothing: no way in"], ["theme", "To suit the theme"], ["garden", "Garden"], ["water", "Water court"], ["monument", "Monument court"], ["tech", "Greenhouse"]], help: "Small doorways into every courtyard 7 or more blocks across, from the corridors where there are any, and something to walk among: flower beds, hedges and trees round a fountain; a wide pool; a statue in a colonnade; or a greenhouse with rows of crops under lamps. A courtyard with a monument in it has no roof. Ring and Cross plans have courtyards this size. The paved square of a castle without a keep is laid out the same way, to suit the theme where nothing is picked here. With Fine detail on, the lamps, statues, fountain and middle piece are redone in small tiles, and flowers and crops grow in the beds." },
      { type: "select", key: "walkways", id: "walkwaysF", label: "Catwalks", options: [["off","None"],["one","One way across"],["few","A network"]], help: "Long level runs of open grating, 3 wide between their railings, on the floors above the ground: across the well of an atrium, over a courtyard, or from house to house where two straight walls face each other 7 to 48 blocks apart. Stairs join the floors. A factory has catwalks of its own." },
      { type: "select", key: "catwalkLook", id: "catwalkLookF", label: "Catwalks made of", options: [["own","The theme's own blocks"],["mod","Catwalks mod: steel gratings"],["tape","Catwalks mod, with caution tape"]], help: "The Catwalks mod's gratings have their own railings and hang in the air, so they take no slabs, no fence and no detail tiles. Mobs can't spawn on them, and the lit ones (a Rope Light on a plain one) give light. Columns from the same mod stand under the long runs. Stairs between floors stay stairs." },
      { type: "check", key: "courtWindows", label: "Windows facing courtyards" },
      { type: "select", key: "roomWindows", id: "roomWindowsF", label: "Windows inside", options: [["off", "None"], ["corridors", "Between rooms and corridors"], ["rooms", "Between rooms"], ["both", "Both"]], help: "Glass in the walls inside, 2 to 5 blocks wide and 2 to 4 high, between the wall lights and a few blocks from any doorway. A long wall has every other one. Never in a vault or treasury, or where something stands against the wall. In the Courtyard glass block." },
      { type: "check", key: "bands", label: "Accent bands near floor and ceiling" },
      { type: "check", key: "corbelCeilings", label: "Corbelled corridor ceilings", help: "Along the walls of every corridor, the top of the corridor steps in twice: a row of upside-down stairs, then a row of blocks with upside-down stairs beside them. Only where the corridor is 4 or more blocks high and nothing else is there; over stairs the headroom stays clear." },
    ] },
    { label: "Roof and defences", items: [
      { type: "check", key: "parapet", label: "Roof parapet" },
      { type: "select", key: "crenels", label: "Battlements", options: [["auto", "On castles only"], ["plain", "None"], ["1-1", "1 merlon, 1 gap"], ["2-1", "2 merlons, 1 gap"], ["3-2", "3 merlons, 2 gaps"]], help: "Merlons (raised blocks) along the parapet, with gaps (crenels) between them; every third merlon holds a lamp. Battlements replace the 45° cut on the roof edge." },
      { type: "check", key: "machicolations", label: "Machicolations (overhanging parapet)", help: "The parapet stands one block out from the wall on a row of corbels, so the roof's edge juts out. On a castle, on its towers and gatehouse; on other buildings, all round the outside of the roof, in place of the 45° roof edge cut." },
      { type: "check", key: "bartizans", label: "Bartizans (corner turrets)", help: "A small turret with a pointed cap, hung on a corbel. On a castle, on each outside corner of a square tower's top; on other buildings, on each square outside corner of the roof." },
      { type: "select", key: "pyramidRoof", id: "pyramidRoofF", label: "Pyramid roofs (square towers and the core)", options: [["off", "None"], ["smooth", "Smooth (slopes)"], ["stepped", "Stepped"]], help: "A square pyramid roof, one block up for each block in, on every tower that is not round (a castle's square and eight-sided towers, and stair towers) and on a core room that is not round, wherever nothing stands above it. Smooth: ArchitectureCraft slopes with hip corners (stepped while slopes are off). Stepped: a step at each course. It takes the place of a pointed roof or battlements; its block is the Tower roofs block." },
      { type: "check", key: "talus", label: "Talus (sloped foot of the outer walls)", help: "A sloped foot one block high along the outside of the outer walls, leaving doorways clear. Not round courtyards or a castle's bailey." },
      { type: "check", key: "roofCombs", id: "roofCombsC", label: "Roof comb on the core room", help: "A pierced crest on the flat roof of each building's core room (or its largest room), as on a Maya temple: three tiers along the room's longer side, each narrower than the one below, every other block of the middle course open, the top course of each glowing. Two blocks thick over a room an even number of blocks across, so mirrored plans stay mirrored. Not over round rooms or pyramid roofs; a temple has its own Roof comb setting." },
      { type: "select", key: "raisedRoofs", id: "raisedRoofsF", label: "Raised roofs", options: [["off","None"],["theme","To suit the theme"],["gable","Gable with skylights"],["sawtooth","Saw-tooth"],["monitor","Roof light along the middle"],["barrel","Glazed vaults"]], help: "A factory hall's roof over the core and the largest rooms, or over the largest room of each building in a district: the ceiling opens into it, with girders across and lamps in them. For rooms 11 by 11 or more with nothing built over them. A factory has a hall roof of its own." },
      { type: "select", key: "roofChimneys", id: "roofChimneysF", label: "Chimneys on the roof", options: [["0","None"],["1","1"],["2","2"],["3","3"],["4","4"]], help: "In a row on the roof of a boiler house or workshop, or else of the largest room beside the core; in a district, on up to three of its buildings. Their look suits the theme. A mirrored plan shares them between its two sides. A factory has chimneys of its own." },
      { type: "check", key: "taludTablero", label: "Talud-tablero plinth (sloped course under a framed panel)", help: "Along the outside of the ground floor's outer walls, a sloped course under a framed panel, 4 high: the slope, a moulding course, the wall itself as the panel, and a cornice, as on the terraces of Teotihuacan. It stands in front of windows and light bars; each run ends in a full post before a doorway or a corner. In place of the talus. Not round courtyards or a castle's bailey." },
      { type: "select", key: "wallPiers", id: "wallPiersF", label: "Piers on the outside walls", options: [["off","None"],["buttress","Buttresses"],["fins","Paired fins"]], help: "Along every straight stretch of the outside walls, evenly spaced and clear of the doorways. The schematic grows by 1 or 2 blocks each side for them. A factory has piers of its own." },
      { type: "check", key: "grandEntrance", id: "grandEntranceF", label: "Grand entrance (pylons either side of each outside door)", help: "At each doorway in the outside walls, a tall pylon either side, joined by a lintel across the front, with a lamp in each pylon. On a castle, only at the main doors: the keep or great hall, and the gates. Not on other districts." },
      { type: "select", key: "obelisks", label: "Obelisks", options: [["off","None"],["single","One alone in each plaza, lawn and courtyard"],["pairs","A pair before each outside door"],["threes","Three together in each plaza, lawn and courtyard"]], help: "Obelisks of the pillar block on a plinth, with a glowing tip, 7 high. One alone: in the middle of each open stretch of plaza, lawn or yard, and of each open courtyard (a pair, where the middle falls between two blocks). A pair before each door: one either side of each outside doorway, 2 out from the wall (the plot grows to fit them). Three together: three in a row, the middle one 9 high. Never in water, on a road or by a doorway." },
      { type: "select", key: "yardPieces", id: "yardPiecesF", label: "Yard pieces", options: [["off","None"],["tanks","Storage tanks"],["silos","Silos"],["water","Water towers"],["headframe","Headframe"],["pipes","Pipe bridge"],["mix","Tanks, silos and water towers"],["cooling","Cooling towers"]], help: "On a paved yard beside the building, on the side with the fewest doors, which the schematic grows to make room for; both sides on a mirrored plan. In an industrial zone or a warehouse district they stand in the storage yards. A factory campus always has some in its tank yard: this picks which. Cooling towers take a yard up to 19 deep. With Tiles on all of them are sculpted, with stairs, valves, ladders and railings. Not with accelerator rings." },
      { type: "select", key: "surround", id: "surroundF", label: "Round the plot", options: [["off","Nothing"],["pylons","Arc pylons"],["railway","Ore railway"],["canal","Coolant canal"]], help: "Runs right round the plot, with a gap at every way in, or a level crossing or a bridge. Pylons are coil towers with arcs of light that jump from one to the next. The railway has a steam or diesel locomotive with ore wagons under a loading tower, and signals at its crossings. The canal is held back by sluice gates, with water pouring under the raised leaf, and has pump houses at the corners. The schematic grows by up to 9 blocks each side for it. With Tiles on, all of it is sculpted in fine detail. Not with a perimeter wall." },
      { type: "check", key: "perimeterWall", id: "perimeterWallF", label: "Perimeter wall with a gate", help: "A wall 4 high round the plot's edge, with a lit post every 8 blocks and one gate. Round a building it stands 10 out (6 out from the foot of a pyramid's stair up the front), with a paved yard inside and a walk from the gate to the main door; round a district the streets run out to it and the gate is where a road meets the edge. The plot grows to make room. Not on castles." },
      { type: "check", key: "panelledWall", id: "panelledWallF", label: "Panelled wall with false doors", help: "The perimeter wall as a pharaoh's enclosure: a buttress of the pillar block every 4 blocks, standing one block higher, with a lamp on every other one, and a false door (two posts and a lintel of the frame block) every 16 blocks between two buttresses. Counted from the middle of each side." },
      { type: "check", key: "bentApproach", id: "bentApproachF", label: "Bent approach (the gate is off to one side)", help: "The gate is set off to one side of the main door, and the walk runs along inside the wall before it turns to the door, so the way in is not a straight line." },
      { type: "check", key: "districtCauseway", id: "districtCausewayF", label: "Causeway between two buildings", help: "A paved way raised one block, with a wall 2 high and lamps along each side, from one building's outside doorway to another's. It takes the largest two buildings that are not far apart and have open ground between their doorways. The ground before each doorway stays level and open at the sides; where a path crosses, the walls stop and steps go up on each side. It never crosses a street. A mirrored plan gets its mirror image too." },
      { type: "check", key: "water", id: "waterF", label: "Water: pools, fountains, canals and footbridges", help: "Still water, 2 deep and flush with the ground, held in on every side and never near the plot's edge: a pool in each plaza (and in a walled yard), with a fountain in a large one; a canal with a footbridge across it on a large lawn, a pond on a smaller one; and a pool filling each courtyard of the ground floor. The schematic goes 2 blocks below the ground." },
    ] },
    { label: "Slopes (ArchitectureCraft)", items: [
      { type: "check", key: "shapes", label: "Use ArchitectureCraft slopes" },
      { type: "check", key: "chamfer", in: "shapesF", label: "Chamfered ceilings along every wall" },
      { type: "check", key: "trim", in: "shapesF", label: "Neon trim strip under the chamfers" },
      { type: "check", key: "bevel", in: "shapesF", label: "Angled room corners" },
      { type: "check", key: "roofSlope", in: "shapesF", label: "Cut outside edges: sloped roof edges and angled outside corners" },
      { type: "hint", for: "shapes", fold: true, text: "Slopes and corner pieces are ArchitectureCraft shapes cut from the Slopes block. The schematic stores the shape and its direction for each block. WorldEdit's //paste keeps them. Stock Schematica's survival printer doesn't, so use a Schematica build that prints ArchitectureCraft shapes, place shaped blocks by hand, or use the commands export." },
    ] },
  ] },
  { key: "light", label: "Lighting", groups: [
    { label: "Light sources", items: [
      { type: "check", key: "noLights", label: "No light sources at all", help: "Places no block that gives light: no light blocks, nothing glowbrushed or glowing, no light poles and no auto-lighting, even where the theme uses them. Light blocks the theme would place become the plain block around them; glowing bars and trim stay as plain blocks. Mobs can spawn in the dark spots." },
      { type: "check", key: "floorLights", label: "Light blocks in the floor grid" },
      { type: "check", key: "ceilingLights", label: "Light blocks in the ceiling grid" },
      { type: "check", key: "wallBars", label: "Vertical light bars on walls" },
      { type: "check", key: "courtLights", label: "Lights in courtyard roofs" },
      { type: "check", key: "wallNiches", label: "Lit niches in corridor walls", help: "A lamp set into the corridor walls under a frame block, every 4 blocks along a straight wall (counted from the middle, so a mirrored plan stays mirrored), never beside a doorway, in a window or a light bar. Only in corridors 5 or more blocks high." },
      { type: "check", key: "ridgeLines", label: "Glowing ridge lines on outside corners and roof edges", help: "The neon trim on the outside: each outside corner where two straight walls meet glows from the ground to the roof, and so does the top of every outside wall (the roof edge, parapet or merlons), glowbrushed in their own blocks. Not the steps of round or eight-sided walls. No light sources turns it off." },
      { type: "check", key: "parapetLamps", label: "Lamps in roof parapets", help: "A lamp in the roof parapet (or battlements) every light spacing, so the roof and terraces are lit from their edge and no lamp stands where you walk. Needs a roof parapet, battlements or machicolations; where the roof's edge is cut at 45° there is no parapet to hold them." },
      { type: "check", key: "domeGlow", label: "Glowpainted lights in domes" },
      { type: "check", key: "streetLamps", label: "Light poles in districts (off: lights hidden in the paving)" },
      { type: "check", key: "autoLight", label: "Add floor lights at any dark spots", help: "Glowbrushes a block wherever mobs could spawn: on every floor, outdoor ground, and the roofs, terraces and parapets (glass and slopes aside). Outdoor ground and roofs get a grid of lights first, then the darkest spots are filled in." },
    ] },
    { label: "Grid", items: [
      { type: "range", key: "lightSpacing", label: "Light and bar spacing", slider: [3, 9], min: 2, max: 12 },
    ] },
    { label: "Light levels", items: [
      { type: "hint", id: "lightNote" },
      { type: "custom", key: "lightLevels" },
    ] },
  ] },
  { key: "tiles", label: "Fine detail", groups: [
    { label: "Fine detail", items: [
      { type: "select", key: "fineDetail", label: "Fine detail", options: [["off", "Off"], ["tiles", "LittleTiles"]], help: "Lights thinner than a block, made with LittleTiles: lines 2 sixteenths wide, set into the walls in a dark frame, in the colours of the neon trim and the wall light bars, with a lamp hidden behind them." },
      { type: "select", key: "detailSet", id: "detailSetF", label: "Details", options: [["own", "Chosen by hand"], ["theme", "Match the theme"]], help: "Match the theme: a set of details picked to go together for each theme, which changes with the theme and suits the layout. The monument, the name on the sign, and rooms with a centrepiece of their own, stay yours. Chosen by hand: every detail has its own setting below. The first time you switch from Match the theme they start as that theme's set, ready to change; after that, your own choices come back." },
      { type: "select", key: "detailAmount", id: "detailAmountF", label: "Amount", options: [["focal", "Focal points"], ["rooms", "Rooms and fronts"], ["all", "Everywhere"]], help: "Where the fine detail goes. Focal points: the core, throne and burial rooms, and the ways in. Rooms and fronts: every room and the outside, but not between corridors. Everywhere else keeps full blocks." },
      { type: "select", key: "detailLimit", id: "detailLimitF", label: "Most tiles", options: [["100000", "100,000"], ["250000", "250,000"], ["500000", "500,000"], ["1000000", "1,000,000"], ["0", "No limit"]], help: "Every tile takes some of the game's speed. In a test with shaders on, a base ran at about 140 frames a second with 250,000 tiles, 90 with 900,000 and 65 with 1,200,000, against 205 without. Past this many, whole kinds of detail are left out, the least important first, and a note says which." },
      { type: "hint", id: "fineHint", for: "fineDetail", fold: true, text: "Thin lights give as much light as full blocks. The blocks' tiles are stored in the schematic: WorldEdit's //paste keeps them, and so does Build now in the in-game mod. Schematica's hologram shows them from version 1.12.9-GTNH (older ones draw empty cubes), but its survival printer can't place them: the in-game mod's Place tiles does, from your inventory. The frame round a line is the Door frames block." },
    ] },
    { label: "Carved detail", items: [
      { type: "select", key: "roomSigns", id: "roomSignsF", label: "Room signs", options: [["off","Off"],["white","White letters"],["lit","Lit letters"]], help: "Each room's name on a dark board with cut corners in the wall beside its door, with a small emblem and lines in the room's colour. Two blocks high where there is space. Level with the wall. Rename a room under Rooms and its sign follows." },
      { type: "select", key: "floorBorder", id: "floorBorderF", label: "Floor borders in rooms", options: [["off","Off"],["lines","Lines"],["hazard","Hazard stripes"],["circuit","Circuit lines"],["own","Your own pattern"]], help: "Set into the floor round each room, level with it, with a square in the corners: a thick and a thin line, slanted stripes between two thin ones, or lines like those on a circuit board, which can glow." },
      { type: "text", key: "floorBorderDrawing", id: "floorBorderDrawingF", label: "Your floor border", max: 215, placeholder: "Draw it, or paste a code", help: "A drawing of 16 by 16 for one block, in as many colours as you like, plain or glowing. This one is for the floor borders only: each detail has its own. The code can be copied to another detail or another plan." },
      { type: "select", key: "windowFrames", id: "windowFramesF", label: "Window frames", options: [["off","Off"],["plain","Plain"],["cross","With glazing bars"],["pointed","Pointed tops"],["round","Round arches"],["tracery","Stone tracery"],["sash","Factory sash"],["sasharch","Factory sash, arched"]], help: "A frame in each window's own blocks, outside, onto courtyards and inside, with the glass set into it. Round arches and tracery run over the whole window: tracery divides it into tall lights with pointed tops and a round eye over them. Factory sash has many small panes, unless there is stained glass." },
      { type: "select", key: "stainedGlass", id: "stainedGlassF", label: "Stained glass", options: [["off","Off"],["theme","To suit the theme"],["church","Rose windows"],["sun","Sun and lotus"],["stars","Moon and stars"],["waves","Waves and shells"],["circuit","Circuits"],["gears","Gears"],["planets","Planets"],["flames","Flames"],["crystals","Crystals"],["gothic","Dark gothic"],["deco","Fans"],["leaves","Flowers and leaves"],["panels","Coloured panels"],["diamonds","Diamonds"]], help: "A picture in stained glass in each window, outside, onto courtyards and inside, over all its blocks. Seen from both sides, and light still comes through." },
      { type: "select", key: "stainedFill", id: "stainedFillF", label: "Glass colour", options: [["clear","Mostly clear"],["full","Full colour"]], help: "Mostly clear: clear glass round the picture. Full colour: all of the window is coloured." },
      { type: "select", key: "corridorCeiling", id: "corridorCeilingF", label: "Corridor ceilings", options: [["off","Flat"],["vault","Vaulted"],["glass","Glass under open sky, vaulted elsewhere"]], help: "Curved ceilings along the corridors, with ribs, lines of light and a round light where corridors cross, in a look that suits the theme. A glass roof stands on top of the building, over the corridors with nothing above them. Corridors 2 to 11 wide and 4 or more high, with room above their doorways." },
      { type: "select", key: "ribs", id: "ribsF", label: "Ribs across corridors", options: [["off","Off"],["round","Round arches"],["pointed","Pointed arches"],["tech","Tech frames"]], help: "Thin arches across each corridor under the ceiling, every 5 blocks or so, clear of its lights and doorways. There are always 3 blocks to walk under in the middle. Corridors 2 to 9 wide and 4 or more high." },
      { type: "select", key: "pillarArches", id: "pillarArchesF", label: "Arches between pillars", options: [["off","Off"],["round","Round arches"],["pointed","Pointed arches"],["tech","Tech frames"]], help: "From each free-standing pillar to the next, under the ceiling: in pillared halls, and under an upper floor that stands on pillars." },
      { type: "select", key: "pillarCarve", id: "pillarCarveF", label: "Pillar carving", options: [["plain","Plain"],["tech","Tech strips"],["groove","Dark groove"],["flutes","Fluted"],["bands","Fluted, with bands"],["rivets","Riveted steel caps"]], help: "Cut into the pillars, those in the walls' square corners too, but where a corner is cut off at an angle only its middle step, inside. Tech strips go inside only. Riveted steel caps are a plate round the top and the foot. Takes the place of the lit lines down the pillars. Round columns have their own shape." },
      { type: "select", key: "wallPanels", id: "wallPanelsF", label: "Wall panels", options: [["off","Off"],["mix","Tech frames, a mix inside"],["rings","Tech frames with emblems"],["circuits","Tech frames with circuits"],["glyphs","Hieroglyphs"],["tech","Tech frames, empty"],["own","Tech frames with your pattern"],["plain","Plain mouldings"],["rust","Rust panels"]], help: "Panels on the plain walls inside, sized to the wall. Plain mouldings and rust panels divide the whole wall. Tech frames have cut corners, plates and hatching, with a different design from room to room. Inside, emblems (rings, hexagons, sights, dials), circuit lines, or a mix of both with bar graphs." },
      { type: "text", key: "wallPanelsDrawing", id: "wallPanelsDrawingF", label: "Your wall panel", max: 215, placeholder: "Draw it, or paste a code", help: "A drawing of 16 by 16 for one block, in as many colours as you like, plain or glowing. This one is for the wall panels only: each detail has its own. The code can be copied to another detail or another plan." },
      { type: "select", key: "bandPattern", id: "bandPatternF", label: "Pattern in the accent bands", options: [["off","Off"],["mix","Tech, a mix by room"],["circuit","Circuit lines"],["plates","Angled plates"],["hatch","Hazard stripes"],["chevrons","Chevrons"],["gauge","Gauges"],["loading","Loading bars"],["knot","Knotwork"],["key","Greek key"],["own","Your own pattern"]], help: "Drawn along the walls' accent bands, over several blocks at a time, under the wall panels if there are any. Each kind has several designs, which take turns along a wall." },
      { type: "text", key: "bandPatternDrawing", id: "bandPatternDrawingF", label: "Your accent band pattern", max: 215, placeholder: "Draw it, or paste a code", help: "A drawing of 16 by 16 for one block, in as many colours as you like, plain or glowing. This one is for the accent bands only: each detail has its own. The code can be copied to another detail or another plan." },
      { type: "select", key: "ceilingPattern", id: "ceilingPatternF", label: "Ceiling pattern", options: [["off","Off"],["coffers","Coffers (sunken squares)"],["lines","Lines round the edge"],["circuit","Circuit lines round the edge"],["own","Your own pattern round the edge"]], help: "Cut into the underside of each room's ceiling, where it is flat, clear of its lights. Not in corridors." },
      { type: "text", key: "ceilingPatternDrawing", id: "ceilingPatternDrawingF", label: "Your ceiling pattern", max: 215, placeholder: "Draw it, or paste a code", help: "A drawing of 16 by 16 for one block, in as many colours as you like, plain or glowing. This one is for the ceilings only: each detail has its own. The code can be copied to another detail or another plan." },
      { type: "select", key: "outsidePattern", id: "outsidePatternF", label: "Pattern along the outside", options: [["off","Off"],["circuit","Circuit lines"],["plates","Angled plates"],["hatch","Hazard stripes"],["chevrons","Chevrons"],["gauge","Gauges"],["loading","Loading bars"],["knot","Knotwork"],["key","Greek key"],["own","Your own pattern"]], help: "One row along the top of the outer walls, level with the wall, in place of the lines over the windows. How much of it is filled follows How much of the walls. It needs a plain row over the windows, so walls under 10 blocks high may have no room for it." },
      { type: "text", key: "outsidePatternDrawing", id: "outsidePatternDrawingF", label: "Your outside pattern", max: 215, placeholder: "Draw it, or paste a code", help: "A drawing of 16 by 16 for one block, in as many colours as you like, plain or glowing. This one is for the outside only: each detail has its own. The code can be copied to another detail or another plan." },
      { type: "select", key: "patternTint", id: "patternTintF", label: "Colour of the patterns", options: [["own","From the theme's blocks"],["black","Black"],["white","White"],["ice","Ice blue"],["cyan","Cyan"],["teal","Teal"],["green","Green"],["lime","Lime"],["yellow","Yellow"],["amber","Amber"],["orange","Orange"],["red","Red"],["pink","Pink"],["magenta","Magenta"],["purple","Purple"],["blue","Blue"]], help: "The plates and strands of every pattern in walls, floors and ceilings. The colours are dyed white concrete, with no light of their own; the thin lines that glow keep their room's colour." },
      { type: "select", key: "wallAmount", id: "wallAmountF", label: "How much of the walls", options: [["few","One on each wall"],["some","Spread out, plain wall between"],["all","The whole wall"]], help: "How much of each wall the tech panels and the patterns in the accent bands take. Spread out: designs sized to the wall, about one for every 11 blocks, joined by lines, with plain wall between them. One on each wall: only in the middle of walls 6 blocks or longer. The whole wall: every stretch, end to end." },
      { type: "check", key: "doorCrest", id: "doorCrestF", label: "Crests over doorways", help: "An angled plate with wings over each doorway, on both sides of the wall." },
      { type: "check", key: "techLit", id: "techLitF", label: "Light up the tech patterns", help: "The thin lines in tech patterns, panels, strips and crests glow in the room's light bar colour. Off: the same lines, unlit." },
      { type: "check", key: "skirtLines", id: "skirtLinesF", label: "Line along the skirting", help: "A sunken line along the top of the walls' bottom row." },
      { type: "check", key: "thinRails", id: "thinRailsF", label: "Detailed railings", help: "Railings in small tiles, in place of the railing blocks: they follow the steps of stairs and spirals, with a post at the foot, and run round stairwells and galleries. Turned balusters, glass with a line of light, pipes or a stone parapet, to suit the theme." },
      { type: "check", key: "roofVents", id: "roofVentsF", label: "Roof vents", help: "A few large units with slatted sides and fans, on roofs of 60 blocks or more: 3 to 6 blocks wide, a block high, up to 4 on a roof. They stand on the roof. Not on tombs or a necropolis." },
    ] },
    { label: "Showpieces", items: [
      { type: "select", key: "medallions", id: "medallionsF", label: "Floor medallions", options: [["off","Off"],["mix","A mix by room"],["0","Rings"],["1","Compass"],["2","Orbits"],["3","Squares"],["4","Sun"],["5","Circuit"],["glass","Stained glass, lit from below"],["own","Your own pattern"]], help: "A picture set into the middle of each room's floor, level with it, 3 to 11 blocks across by the size of the room." },
      { type: "text", key: "medallionsDrawing", id: "medallionsDrawingF", label: "Your medallion", max: 215, placeholder: "Draw it, or paste a code", help: "A drawing of 16 by 16 for one block, in as many colours as you like, plain or glowing. This one is for the medallions only: each detail has its own. The code can be copied to another detail or another plan." },
      { type: "select", key: "screens", id: "screensF", label: "Screens", options: [["off","Off"],["hub","In the core"],["rooms","In every room"]], help: "A dark display on the longest free wall, level with it, 3 to 5 blocks wide: curves, bars, a radar or a reactor, with status lights. For looks only." },
      { type: "select", key: "directory", id: "directoryF", label: "Maps and room lists", options: [["off","Off"],["map","Floor map"],["list","List of rooms"],["both","Both"]], help: "Set into the wall just inside the ways in, and near the middle of the other floors. Only buildings with four rooms or more get them. Layouts with roads, paths or open yards also have map signs outside, at crossroads and turns, with a list of the nearest buildings. The map shows the floor with each room in its own colour, turned so that up is the way you are looking, and an amber square where you stand. The list has the nearest rooms, up to 8, with an arrow to each." },
      { type: "select", key: "buildingSign", id: "buildingSignF", label: "Building sign", options: [["off","Off"],["white","White letters"],["lit","Lit letters"]], help: "The base's name in large letters in a glowing frame, on the outside wall over each way in, where there is room for it. Level with the wall." },
      { type: "select", key: "roofSign", id: "roofSignF", label: "Roof sign", options: [["off","Off"],["white","White letters"],["lit","Lit letters"]], help: "The base's name in letters 2 to 5 blocks high that stand on the edge of the roof, over a way in, on a frame of steel. A long name on a small building gets smaller letters, or none where even those don't fit." },
      { type: "select", key: "nameplates", id: "nameplatesF", label: "Names on the buildings", options: [["off","Off"],["white","White letters"],["lit","Lit letters"]], help: "In a base of several buildings: each one's name over its own doors, outside, after its hall or its largest room. Level with the wall." },
      { type: "select", key: "wayFinding", id: "wayFindingF", label: "Direction signs", options: [["off","Off"],["white","White letters"],["lit","Lit letters"]], help: "Where corridors meet: a thin board hung across the corridor under the ceiling, with arrows to the nearest rooms each way. The corridor needs to be 4 blocks high, or 5 for a larger sign." },
      { type: "text", key: "signText", id: "signTextF", label: "Name on the sign", max: 24, placeholder: "Home Base", help: "Up to 24 letters, digits and common marks. A shorter name gets larger letters." },
    ] },
    { label: "Standing pieces", items: [
      { type: "select", key: "centerpiece", id: "centerpieceF", label: "Centrepiece", options: [["off","Off"],["theme","To suit the theme"],["mix-tech","Technology: a mix"],["mix-space","Space: a mix"],["mix-statues","Statues: a mix"],["mix-nature","Nature and water: a mix"],["mix-art","Gems and art: a mix"],["mix-works","Industry: a mix"],["racks","Technology: Server racks"],["globe","Technology: Hologram globe"],["reactor","Technology: Reactor core"],["plasma","Technology: Plasma ring"],["arm","Technology: Robot arm"],["tesla","Technology: Tesla coil"],["dish","Technology: Satellite dish"],["rocket","Technology: Rocket"],["energy","Technology: Energy crystal"],["quantum","Technology: Quantum computer"],["engine","Technology: Beam engine"],["planet","Space: Ringed planet"],["orrery","Space: Orrery"],["giant","Space: Gas giant"],["moon","Space: Moon with a lander"],["earth","Space: Living world"],["lava","Space: Lava world"],["twins","Space: Twin worlds"],["hole","Space: Black hole"],["galaxy","Space: Galaxy"],["armillary","Space: Armillary sphere"],["station","Space: Space station"],["obelisk","Statues: Obelisk"],["jackal","Statues: Jackal on a shrine"],["knight","Statues: Knight"],["sentinel","Statues: Sentinel"],["dragon","Statues: Dragon"],["lion","Statues: Lion"],["owl","Statues: Owl"],["wolf","Statues: Howling wolf"],["phoenix","Statues: Phoenix"],["serpent","Statues: Serpent"],["whale","Statues: Leaping whale"],["griffin","Statues: Griffin"],["wizard","Statues: Wizard"],["astronaut","Statues: Astronaut"],["pharaoh","Statues: Pharaoh on a throne"],["sphinx","Statues: Sphinx"],["cat","Statues: Temple cat"],["sarcophagus","Statues: Sarcophagus"],["scarab","Statues: Winged scarab"],["idol","Statues: Jungle idol"],["terrarium","Nature and water: Terrarium"],["fountain","Nature and water: Fountain"],["reef","Nature and water: Reef tank"],["column","Nature and water: Aquarium column"],["jet","Nature and water: Basin with a jet"],["bonsai","Nature and water: Bonsai"],["lotus","Nature and water: Great lotus"],["tree","Nature and water: Tree with a bench"],["shrooms","Nature and water: Giant mushrooms"],["anchor","Nature and water: Anchor"],["shell","Nature and water: Shell with a pearl"],["emblem","Gems and art: GTNH emblem"],["crystals","Gems and art: Crystal cluster"],["geode","Gems and art: Geode"],["shards","Gems and art: Floating shards"],["ore","Gems and art: Ore sample"],["cubes","Gems and art: Turning cubes"],["knot","Gems and art: Endless knot"],["gears","Gems and art: Gears"],["hourglass","Gems and art: Hourglass"],["book","Gems and art: Open book"],["chess","Gems and art: Chess piece"],["ladle","Industry: Pouring ladle"],["hammer","Industry: Steam hammer"],["furnace","Industry: Blast furnace"],["turbine","Industry: Turbine"],["press","Industry: Forging press"],["still","Industry: Distillation column"]], help: "A showpiece in the middle of the room, 2 to 5 blocks across by the size and height of the room, with a clear way all round it. Left out where stairs or anything else stands there. To suit the theme also goes by the room's name: a Server room has racks. A single room can have its own, in Rooms." },
      { type: "select", key: "centerpieceAt", id: "centerpieceAtF", label: "Centrepieces go", options: [["hub","In the core"],["rooms","In every room big enough"]], help: "The core is the largest room in a layout without one. Rooms need 7 blocks or more each way. A centrepiece takes up floor you could use for machines." },
      { type: "select", key: "desks", id: "desksF", label: "Desks", options: [["off","Off"],["hub","In the core"],["rooms","In work rooms"]], help: "Desks 2 or 3 blocks wide against a wall, in the rooms where people would work: about one room in three. They suit the theme: with displays, a scribe's table, a writing desk or a workbench. For looks only." },
      { type: "check", key: "chairs", id: "chairsF", label: "Chairs you can sit on", help: "A chair at each desk, by the theme. Right-click one to sit on it; sofas and the benches outside work too, one seat to each block." },
      { type: "check", key: "beds", id: "bedsF", label: "Beds you can sleep in", help: "Beds you can sleep in, by the theme, with their heads in a corner: one in every room named as a bedroom or quarters, up to four in a barracks, dormitory or crew room. With no such room, one in the smallest rooms of the ground floor. Click the pillow end." },
      { type: "select", key: "banners", id: "bannersF", label: "Banners", options: [["off","Off"],["hub","In the core"],["rooms","In every room"]], help: "Cloth banners in the room's accent colour, with signs of the theme, hung from the ceiling near both ends of the room, 3 blocks or more above the floor. Rooms need 9 blocks one way and 6 the other (9 if that is an odd number)." },
      { type: "check", key: "chains", id: "chainsF", label: "Hanging chains", help: "Three chains by each corner of a room, from the ceiling, never lower than 3 blocks above the floor. What hangs on them suits the theme." },
      { type: "select", key: "furniture", id: "furnitureF", label: "Furniture along the walls", options: [["off","Off"],["some","A piece or two"],["many","As much as fits"]], help: "Pieces 2 or 3 blocks wide against plain walls, clear of doors, lights and signs. They suit the theme and the room's name: 5 or 6 for each theme, from server racks, boilers and hearths to mummy cases, cauldrons and ships' wheels. For looks only." },
      { type: "select", key: "furnitureLook", id: "furnitureLookF", label: "Furniture style", options: [["theme","To suit the theme"],["lab","Laboratory"],["station","Space station"],["home","Modern home"],["workshop","Workshop"],["bunker","Bunker"],["foundry","Foundry"],["works","Modern factory"],["steam","Steam"],["brass","Brass and clockwork"],["castle","Castle"],["magic","Magic"],["nether","Nether"],["end","The End"],["sea","Under the sea"],["desert","Desert tomb"],["world","Tomb world"],["jungle","Jungle temple"]], help: "What furniture, desks, chairs and beds look like: made for the theme, or in the style and colours of another whatever the theme is. Rooms named for something, such as a library, still get what suits their name." },
      { type: "select", key: "wear", id: "wearF", label: "Worn stone", options: [["off","Off"],["some","A few blocks"],["many","Many blocks"]], help: "Chipped edges and corners on some of the walls' plain blocks, cut in, inside and out. Uses a lot of tiles on a large base." },
    ] },
    { label: "Big structures", items: [
      { type: "select", key: "monument", id: "monumentF", label: "Monument", options: [["off","Off"],["theme","To suit the theme"],...MONUMENT_OPTIONS], help: "One great sculpture on a stepped base, with pylons at its corners and paving round it: a far larger and finer version of a centrepiece. Most take 15,000 to 40,000 tiles at the usual size. A base more than 150 blocks across gets a second one, of another design." },
      { type: "range", key: "monumentSize", id: "monumentSizeF", label: "Size of the monument (blocks across)", slider: [12, 35], min: 12, max: 35, help: "How wide its base is. Smaller where there is less room. Twice the size is twice as high and takes about 4 times the tiles." },
      { type: "select", key: "monumentAt", id: "monumentAtF", label: "The monument stands", options: [["auto","Wherever it fits best"],["front","Before the main entrance"],["court","In a courtyard"],["hall","In a grand hall inside"]], help: "Best is a courtyard or square wide enough for it, or else before the main entrance, where the plot grows to make room. A grand hall makes the core as large as the monument needs and open to the roof; castles and wizard towers have none." },
      { type: "select", key: "grandFeature", id: "grandFeatureF", label: "Giga structure", options: gigaOptions(), help: "The one huge piece of a base, to be seen from far away. The menu marks the ones that suit the theme; any of them goes with any theme. Captive star: a glowing ball in a cage of rings, held by four jointed lattice arms (curved on a small one) that stand on the roofs, with a beam down to the roof or the ground below; in a factory it goes on through the roof into a collector. It takes the largest place the flat roofs have for it, so a wider base gets a bigger one. Accelerator rings (Factory layout only): three giant rings of magnets in the ground with the building running through them, joined by beam pipes. With Fine detail on they are sculpted in fine detail. The schematic grows on every side to hold the rings." },
      { type: "select", key: "tunnels", id: "tunnelsF", label: "Glazed tunnels", options: [["off","Off"],["theme","To suit the theme"],["shell","White beams and struts"],["arcade","Arches"],["tube","Round tube"]], help: "The glass hallways between pavilions, or the corridors that cross the courtyards of a Ring or a Cross, as rounded tunnels of clear glass with ribs and lines of light, and a round bay in the middle of the longer ones. Needs the Ring or Cross layout, or Pavilions with its glass skybridges on." },
      { type: "select", key: "tunnelStreets", id: "tunnelStreetsF", label: "Tunnels in place of streets", options: [["off","Off"],["theme","To suit the theme"],["shell","White beams and struts"],["arcade","Arches"],["tube","Round tube"]], help: "A glazed tunnel runs down the main street, and others lead from it to every front door, with round bays where there is room, so you can walk between all the buildings under cover. The roads become lawn. For the Cityscape, Village, Town square, Suburb, Warehouse and Industrial layouts." },
    ] },
    { label: "Outdoors, castles and tombs", items: [
      { type: "check", key: "outsideTiles", id: "outsideTilesF", label: "Lamps, fountains, statues and streets", help: "What stands outside, redone in small tiles where it is: street lamps as lantern posts or blades of light, fountains with two bowls, tapered obelisks with signs, statues, footbridge railings, and kerbs, drains and dashed lines on the streets. They suit the theme." },
      { type: "check", key: "poolTiles", id: "poolTilesF", label: "Detailed pools and canals", help: "The edge, the walls and the bed of every pool, pond and canal: a raised rim with rounded corners, a band along the waterline, lamps under the water, a pattern on the bed and arcs of water over canals. Mosaic in stone themes, lines of light in modern ones." },
      { type: "check", key: "castleTiles", id: "castleTilesF", label: "Battlements, portcullis and drawbridge", help: "Capped merlons with arrow loops, a portcullis with iron points, and a drawbridge of boards on chains of links. Wherever the base has battlements, and in castles." },
      { type: "check", key: "turretCorbels", id: "turretCorbelsF", label: "Carved corbels under turrets", help: "The pointed corbel under a hanging turret as a smooth cone with ribs and rings, over a glowing drop. Its rings are lit where there are light lines round the roof edge or tech strips on the pillars." },
      { type: "check", key: "insideTiles", id: "insideTilesF", label: "Niches, sarcophagus and glass roofs", help: "Arched niches with an urn, a book or a crystal in them, a carved sarcophagus, and thin ribs in glass roofs and the tops of domes. With stained glass on, glass roofs up to 24 blocks across get a picture too." },
    ] },
    { label: "Plant life", items: [
      { type: "check", key: "potPlants", id: "potPlantsF", label: "Potted plants and little trees", help: "Pots in the corners of about two rooms in three and either side of the ways in, and in labs and factories a glass tank of seedlings under a lamp. What grows in them suits the theme: palms and papyrus in tombs, thorn trees in the Nether, chorus in the End." },
      { type: "check", key: "wallPlants", id: "wallPlantsF", label: "Climbing and hanging plants", help: "Ivy on some of the outside walls, wisteria round some of the ways in, baskets of flowers from the ceilings, and roots in the ceilings of tombs. Each only where the theme has it. Baskets and roots need rooms 5 high or more." },
      { type: "check", key: "windowBoxes", id: "windowBoxesF", label: "Window boxes, planters and hanging gardens", help: "Boxes of flowers under the outside windows, and long planters along railings, by open stairs and round openings in upper floors, with leaves and flowers hanging down into the opening. Not in dry themes: tombs, the Nether and the End." },
      { type: "check", key: "giantFlowers", id: "giantFlowersF", label: "Giant flowers", help: "Flowers 4 and 5 blocks high in lawns and courtyards, well apart: sunflowers, tulips and bells with a light inside. Lotus by tombs, fiery bells in the Nether, purple ones in the End." },
      { type: "check", key: "moss", id: "mossF", label: "Moss and fallen leaves", help: "Moss in the chips of worn stone (set Worn stone too), and leaves on the ground under the trees outside and in courtyards." },
      { type: "check", key: "benches", id: "benchesF", label: "Benches outside", help: "Against the walls of courtyards with a way in, and beside paths and walks: planks on iron, stone slabs, or white with a line of light, by the theme." },
      { type: "check", key: "groundPlants", id: "groundPlantsF", label: "Flower beds, grass and pool plants", help: "In lawns: flower beds and hedges along paths and walls, tufts of grass, ferns, cactus, mushrooms or crystal flowers, by the theme. In pools: lily pads, and reeds along the edge." },
    ] },
    { label: "Carved shapes", items: [
      { type: "select", key: "doors", id: "doorsF", label: "Doors that open", options: [["off","Off"],["outside","Outside doorways"],["inside","Inside doorways"],["all","Every doorway"]], help: "Doors that swing open when you click them, up to 4 blocks wide and 4 high, with fixed panels round them in larger openings. Only where a door has room to open. They need our mod to open: place the base with Build now, or have the mod installed when you paste it with WorldEdit." },
      { type: "select", key: "doorLook", id: "doorLookF", label: "Door design", options: [["theme","To suit the theme"],["lab","White panels"],["blast","Blast door"],["pane","Glass"],["planks","Planks and iron"],["slab","Carved stone and gold"],["brass","Brass porthole"],["grate","Bars and fire"],["star","Star window"],["hatch","Ship's hatch"],["ribs","Ribbed metal"],["garage","Garage door, tips up"],["vault","Round vault door"],["riveted","Riveted iron, arched"],["striped","Glass with a hazard foot"]], help: "What the doors look like. The garage and vault doors are for doorways 3 or more wide and high; smaller ones get ribbed metal or a blast door." },
      { type: "check", key: "fineLadders", id: "fineLaddersF", label: "Detailed ladders", help: "Ladders in small tiles, by the theme. Walk against one to climb it, as with a plain ladder." },
      { type: "check", key: "arches", id: "archesF", label: "Arched doorways", help: "An arch in the top of each doorway 3 or more high, cut from the Door frames block. 1, 2, 3 or 4 blocks across; a wider doorway gets rounded top corners. Every way through stays 2 blocks high or more." },
      { type: "select", key: "columns", id: "columnsF", label: "Free-standing pillars", options: [["square", "Square"], ["doric", "Round, Doric"], ["ionic", "Round, Ionic"], ["corinthian", "Round, Corinthian"]], help: "Pillars that stand free, 3 blocks high or more, as round columns with a base and a carved capital. Doric is the plainest, Ionic has scrolls, Corinthian has leaves. Takes the place of the lit lines down the pillars." },
      { type: "select", key: "carvedBand", id: "carvedBandF", label: "Carved band round the roof edge", options: [["off", "Off"], ["plain", "Plain moulding"], ["frieze", "Frieze"]], help: "The top course of the outside walls, carved: a plain moulding, or a frieze of ribbed blocks and panels by turns. It keeps the roof edge and the outside corners square, and the line round the roof edge goes under it." },
      { type: "hint", for: "arches", fold: true, text: "ArchitectureCraft pieces, cut on the Architect's Sawbench. They need \"Use ArchitectureCraft slopes\" (Details), not LittleTiles." },
    ] },
    { label: "Lights in place of full blocks", items: [
      { type: "select", key: "trimStyle", id: "trimStyleF", label: "Neon trim", options: [["full", "Full blocks"], ["thin", "Thin lines"], ["both", "Both"]], help: "The strip under the ceiling chamfers and along atrium galleries. Both: the full blocks, with a thin line under them." },
      { type: "select", key: "barStyle", id: "barStyleF", label: "Wall light bars", options: [["full", "Full blocks"], ["thin", "Slim bars"], ["double", "Double slim bars"], ["both", "Both"]], help: "The vertical light bars on the walls. Both: the full bar, with a slim one either side." },
      { type: "select", key: "ceilStyle", id: "ceilStyleF", label: "Ceiling lights", options: [["full", "Full blocks"], ["framed", "Framed panels"], ["slats", "Framed, with slats"], ["wide", "Framed, two blocks long"], ["slots", "Long slots"]], help: "The light blocks in the ceiling grid as sunken panels in a dark frame. Over a room, the panel is also the floor of the room above, level with it." },
    ] },
    { label: "Line colours", items: [
      { type: "select", key: "lineTint", id: "lineTintF", label: "Colour of thin lines", options: [["own", "As the neon trim"], ["white", "White"], ["ice", "Ice blue"], ["cyan", "Cyan"], ["teal", "Teal"], ["green", "Green"], ["lime", "Lime"], ["yellow", "Yellow"], ["amber", "Amber"], ["orange", "Orange"], ["red", "Red"], ["pink", "Pink"], ["magenta", "Magenta"], ["purple", "Purple"], ["blue", "Blue"]], help: "Neon trim, lines round openings and the roof edge, cove lights and floor lines, in any of these colours. They are cut from dyed white concrete, lit from behind. Full blocks of neon trim keep their own colour." },
      { type: "select", key: "barTint", id: "barTintF", label: "Colour of slim light bars", options: [["own", "As the light bars"], ["white", "White"], ["ice", "Ice blue"], ["cyan", "Cyan"], ["teal", "Teal"], ["green", "Green"], ["lime", "Lime"], ["yellow", "Yellow"], ["amber", "Amber"], ["orange", "Orange"], ["red", "Red"], ["pink", "Pink"], ["magenta", "Magenta"], ["purple", "Purple"], ["blue", "Blue"]], help: "The slim bars on the walls and down the pillars. As the light bars: each room keeps its own colour." },
    ] },
    { label: "Added lights", items: [
      { type: "select", key: "openLines", id: "openLinesF", label: "Lines round openings", options: [["off", "Off"], ["doors", "Doorways"], ["windows", "Windows"], ["both", "Doorways and windows"]], help: "A lit line in a dark frame round each doorway, on both sides of the wall, or round each window, outside. Round a window it takes the place of the line over it." },
      { type: "check", key: "windowLines", id: "windowLinesF", label: "Lines over the windows", help: "Outside: a short line in the neon trim's block over each window." },
      { type: "check", key: "fasciaLines", id: "fasciaLinesF", label: "Line round the roof edge", help: "Outside: a line in the neon trim's block along the top of the walls, wherever the roof is open to the sky." },
      { type: "check", key: "coveLights", id: "coveLightsF", label: "Cove lights", help: "A strip of light behind a lip at the top of the walls, shining on the ceiling. Only where the ceiling meets the wall squarely, so not with ceiling chamfers." },
      { type: "check", key: "floorLines", id: "floorLinesF", label: "Lines along corridor and core floors", help: "A thin line set into the floor beside the walls, level with it." },
      { type: "check", key: "pillarLines", id: "pillarLinesF", label: "Lines down the pillars", help: "A slim light bar down each face of a pillar that stands free, 3 blocks high or more." },
      { type: "check", key: "stairLines", id: "stairLinesF", label: "Lit stair edges", help: "A thin line on the front of each step: the stairs between floors, straight or spiral, a tomb's way back and a pyramid's stairs. The steps are then LittleTiles in the same block, not stair blocks." },
      { type: "select", key: "lanterns", id: "lanternsF", label: "Lanterns", options: [["off", "Off"], ["wall", "On the walls"], ["hanging", "Hanging"], ["both", "Both"]], help: "Five wall lanterns and three hanging ones for each kind of theme, lit in its colour: caged lanterns, torches and shields for castles, gauges and gas lamps for steam, shells and floats for the sea, light blades and rings for labs. Each corridor has the next design. On the walls: along the corridors, and either side of the ways in. Hanging: down the middle of the corridors, where the ceiling is 4 high or more. Always above head height." },
    ] },
  ] },
  { key: "rooms", label: "Rooms", groups: [
    { label: "Settings for all rooms", shut: true, items: [
      { type: "check", key: "perRoom", label: "Each room gets its own accent colour" },
      { type: "custom", key: "roomAll" },
    ] },
    { label: "Each room", items: [
      { type: "custom", key: "roomList" },
      { type: "hint", text: "Accent: wall bands and floor lines. Light bars: on the walls." },
    ] },
  ] },
  { key: "materials", label: "Materials", groups: [
    { label: "Blocks to gather", items: [
      { type: "custom", key: "materials" },
      { type: "hint", text: "Glowing blocks are ArchitectureCraft \"Square (Glow)\" shapes: cut the block into a Square on the Architect's Sawbench, then use the Architect's Glowbrush on it. Slopes are cut on the Sawbench too. The schematic stores each one's shape, material and direction. WorldEdit pastes them as they are. Stock Schematica's survival printer matches items without that data, so it may place the wrong shape, colour or direction: use a Schematica build that prints shapes, place them by hand, or use the setblock commands." },
    ] },
  ] },
  { key: "about", label: "About", groups: [
  ] },
];

export const WINDOWS = {
  themeWin: { label: "Themes", panel: "blocks", items: [
    { type: "hint", text: "Each theme sets the block for every part. The tag shows the stage its blocks need; the strip shows its walls, base, pillars, accent, floors, aisles, ceilings and lights." },
  ] },
  castleWin: { label: "Castle options", panel: "plan", items: [
    { type: "hint", text: "The castle's plan, towers, gatehouse and moat are under Plan; the rest are here." },
    { type: "select", key: "towerRoof", label: "Tower roofs", options: [["auto", "Auto (round towers follow the circular rooms' roof)"], ["spire", "Pointed on every tower"], ["battlements", "Battlements on every tower"]], help: "Pointed: a tall pointed roof on every tower, square and eight-sided ones too. Battlements: every tower has a flat top behind battlements. Auto: round towers follow the roof of circular rooms, the others have battlements." },
    { type: "check", key: "flankTowers", label: "Flanking towers along long walls", help: "On a long wall, one tower (two on a very long one) set into it, standing out from its face as far as the corner towers" },
    { type: "check", key: "barbican", label: "Barbican in front of the gate", help: "A walled passage, one floor high, in front of the gate: the way in goes through it, and its roof is reached from the gatehouse" },
    { type: "check", key: "drawbridge", id: "drawbridgeL", label: "Drawbridge over the moat", help: "A lowered drawbridge of boards on beams across the moat, with chains up to the gate's wall. Without it, an earth causeway crosses the moat." },
    { type: "hint", id: "moatHint", text: "Without \"Fill the moat with water\" the moat is dug dry: fill it with water yourself once the castle is built (a water bucket along the bed, or source blocks every other block). Its bed is lit so nothing spawns in it before then." },
  ] },
  floorsWin: { label: "Per-floor plans", panel: "floors", items: [
    { type: "hint", id: "floorsHint", text: "Each floor above the ground can have its own plan, fitted over the floor below. Rooms cut short by the edge grow into the space left, and rooms too small to use join a neighbour. Railed stairs join every floor to the next; outside doors are on the ground floor only. The atrium is an open octagonal well over the core, with a railed, glowing gallery on each floor it passes. Overhangs stand on pillars, spaced evenly along each outer wall, as near the pillar spacing as fits. A pillar gets a wider base and capital only where both fit wholly under the floor above; elsewhere it is a plain 1×1 column." },
  ] },
  randPop: { label: "Randomize", items: [
    { type: "check", key: "mirror", id: "mirF", label: "Mirror one axis", help: "Mirror the plan on one axis: left to right on a plot wider than long, front to back on one longer than wide (on a square plot the seed picks; wizard towers always mirror left to right). Works with Cross, Ring, Spine, Campus grid, Wizard towers and the Warehouse, Industrial, Cityscape and Town square districts; Randomize then picks only those." },
    { type: "check", key: "symmetric", id: "symF", label: "Mirror both axes", help: "Mirror the plan on both axes, so the left matches the right and the front the back. Works with Cross, Ring, Spine, Campus grid, Wizard towers and the Warehouse, Industrial, Cityscape and Town square districts; Randomize then picks only those." },
    { type: "check", key: "allowSeams", id: "seamF", label: "Allow slope seams", help: "Randomize normally skips a base where sloped edges don't all line up (a slope stopping short in the air or meeting another at a different angle). Turn this on to keep such bases; the seams are still listed and can be shown in the Layers view." },
  ] },
};

// the settings of each kind, as the page lists them
export const NUMS = ['monumentSize', 'width', 'length', 'rooms', 'terraceDepth', 'tombLevels', 'necroSats', 'cryptLevels', 'hall', 'corridor', 'door', 'floors', 'atrium', 'overhang', 'pillarSpacing', 'storeyH', 'serviceH', 'roomH', 'hubH', 'corrH', 'doorH', 'basementH', 'lightSpacing'];
export const TEXTS = ['signText', ...DRAWINGS];
export const SELS = ['catwalkLook', 'floorMarks', 'controlRoom', 'walkways', 'raisedRoofs', 'roofChimneys', 'wallPiers', 'yardPieces', 'surround', 'roofSign', 'factoryPlan', 'hallWalks', 'hallPits', 'hallCrane', 'grandFeature', 'hallRoof', 'hallTrusses', 'hallPiers', 'chimneys', 'chimneyLook', 'stairTowerLook', 'frameSpacing', 'machineRows', 'galleries', 'detailSet', 'doors', 'doorLook', 'monument', 'monumentAt', 'tunnels', 'tunnelStreets', 'furniture', 'furnitureLook', 'ceilingPattern', 'outsidePattern', 'patternTint', 'yards', 'roomWindows', 'corridorCeiling', 'ribs', 'pillarArches', 'centerpiece', 'centerpieceAt', 'desks', 'banners', 'wear', 'medallions', 'screens', 'directory', 'buildingSign', 'nameplates', 'wayFinding', 'lineTint', 'barTint', 'wallAmount', 'floorBorder', 'wallPanels', 'bandPattern', 'roomSigns', 'windowFrames', 'stainedGlass', 'stainedFill', 'pillarCarve', 'columns', 'carvedBand', 'style', 'roomShape', 'roundRoof', 'center', 'floorStyle', 'padSize', 'massing', 'stairTowers', 'castlePlan', 'castleTowers', 'pyramidPlan', 'pyramidTop', 'pyramidRooms', 'pyramidFaces', 'faceBands', 'capstoneBlock', 'capstoneSize', 'pyramidStairs', 'necroPlace', 'tombDescent', 'tombEntrance', 'tombAxis', 'enclosure', 'avenue', 'obelisks', 'towerRoof', 'pyramidRoof', 'corridorEdges', 'windows', 'courtyard', 'crenels', 'fineDetail', 'trimStyle', 'barStyle', 'ceilStyle', 'openLines', 'lanterns', 'detailAmount', 'detailLimit'];
export const CHKS = ['loadingDock', 'conveyorBridge', 'roundCrossings', 'chairs', 'beds', 'fineLadders', 'windowBoxes', 'giantFlowers', 'moss', 'benches', 'potPlants', 'wallPlants', 'groundPlants', 'outsideTiles', 'poolTiles', 'castleTiles', 'turretCorbels', 'insideTiles', 'chains', 'doorCrest', 'techLit', 'skirtLines', 'thinRails', 'roofVents', 'arches', 'windowLines', 'fasciaLines', 'coveLights', 'floorLines', 'pillarLines', 'stairLines', 'cornerRidges', 'lightSlot', 'sarcophagus', 'serdab', 'necroDecor', 'basement', 'groundFill', 'service', 'autoLight', 'floorLights', 'ceilingLights', 'wallBars', 'bands', 'courtWindows', 'courtLights', 'domeGlow', 'hangTurrets', 'streetLamps', 'parapet', 'portcullis', 'barbican', 'moat', 'moatWater', 'drawbridge', 'flankTowers', 'machicolations', 'bartizans', 'talus', 'taludTablero', 'roofCombs', 'grandEntrance', 'perimeterWall', 'panelledWall', 'districtCauseway', 'bentApproach', 'corbelCeilings', 'wallNiches', 'pyramidEntrance', 'pyramidGallery', 'roofComb', 'tombDetails', 'hiddenChamber', 'pyramidShafts', 'relievingChambers', 'decay', 'tombWell', 'cryptHalls', 'causeway', 'sacredLake', 'mastabas', 'water', 'ridgeLines', 'parapetLamps', 'perRoom', 'shapes', 'chamfer', 'trim', 'bevel', 'roofSlope', 'skybridge', 'floatBridges', 'symmetric', 'mirror', 'oddRooms'];
// a padlock beside every setting Randomize changes; a locked setting keeps its value
// (allRoomSize: the least size of every room, under Rooms)
export const LOCKABLE = [...NUMS, ...SELS, ...TEXTS, ...CHKS.filter(k => k !== 'autoLight'), 'entrances', 'seed', 'preset', 'allRoomSize'];

// the floors above the ground with a plan of their own
const ownPlans = S => Array.from({ length: S.floors - 1 }, (_, k) => floorPlan(S, k + 1)).filter(f => f.own);
// circular rooms anywhere in the plan
export const anyRoundRooms = S => roundShape(S.roomShape) || !!STYLES[S.style]?.round || ownPlans(S).some(f => roundShape(f.roomShape));

// the note under Odd room sizes: the footprint is made odd (a block more, or less at the largest), so say what it is
export function oddHintText(S) {
  const ow = oddSize(S.width | 0), ol = oddSize(S.length | 0);
  return ow !== (S.width | 0) || ol !== (S.length | 0)
    ? `Footprint ${ow} × ${ol}: an odd footprint, so rooms centred on it come out odd too. Walls move a block where a room needs it; a wall that can't move stays a block thicker.`
    : 'Walls move a block where a room needs it; a wall that can\'t move stays a block thicker.';
}

// for a plan: hidden (element id -> true or false), labels (labelId -> text), off (setting -> true: shown but
// does nothing), max (setting -> its largest value), hideOptions (setting -> the values not offered), marks (setting -> the values that suit the plan's theme), texts
// (a note's id -> its text)
export function formState(S) {
  const district = !!STYLES[S.style]?.district, repeat = !!STYLES[S.style]?.repeat, castle = S.style === 'castle';
  const multi = S.floors >= 2, h = {};
  h.centerF = !(S.style === 'ring' || S.style === 'spine');
  h.entrF = district && !STYLES[S.style]?.necropolis;                     // every building has its own front door
  h.floatBridgesF = S.style !== 'pavilion' || !multi;
  h.skybridgeF = h.hallF = !(S.style === 'pavilion' || ownPlans(S).some(f => f.style === 'pavilion'));
  h.basementF = h.basementHint = !S.basement;
  h.cryptLevelsF = h.cryptLevelsHint = S.style === 'tomb';
  h.groundFillL = !S.basement && (h.cryptLevelsF || !(S.cryptLevels > 0));
  h.pavF = h.hallF && h.floatBridgesF;
  h.hangTurretsF = S.style !== 'tower' || !multi;
  h.castleF = !castle;
  // a pyramid: its own options, the faces for a true pyramid and the terrace depth for a step pyramid; its floors
  // step in by themselves, so no massing, overhangs or stair towers
  // (a necropolis's main pyramid takes them too, pyramid phase 5)
  const pyramid = !!STYLES[S.style]?.pyramid;
  h.necF = !STYLES[S.style]?.necropolis;
  h.pyrF = !pyramid;
  // (pyramid phase 7: a ziggurat as a temple; a Nubian or tomb-world pyramid as a true one, but for its chapel or portal in place of the
  // entrance passage and no Grand Gallery; a capstone over a pyramid with terraces has faces too)
  const zig = S.pyramidPlan === 'ziggurat', nubian = S.pyramidPlan === 'nubian' || S.pyramidPlan === 'tombworld';
  const terraced = S.pyramidPlan === 'step' || S.pyramidPlan === 'temple' || zig;
  h.pyramidTopF = !multi;
  h.pyramidFacesF = terraced && S.pyramidTop !== 'capstone';
  // (phase 7: bands and ridges where there are faces, the capstone's choices where there is one)
  const crystal = S.pyramidPlan === 'tombworld';
  h.faceBandsF = h.pyramidFacesF;
  h.cornerRidgesC = h.pyramidFacesF || crystal;
  h.capstoneBlockF = h.capstoneSizeF = crystal || (S.pyramidTop !== 'capstone' && (terraced || !!S.pyramidTop && S.pyramidTop !== 'auto'));
  h.lightSlotC = (S.pyramidPlan === 'step' && S.pyramidStairs !== 'inside') || S.pyramidPlan === 'temple' || zig || S.pyramidPlan === 'nubian';
  h.terraceDepthF = S.pyramidPlan === 'true' || nubian;
  // pyramid phase 2: the outside stair is a step pyramid's, the gallery, shafts and relieving chambers a true
  // pyramid's; the entrance passage gives way to a stair up the front, the hidden chamber to a basement
  // (pyramid phase 4: a temple always has its stair up the front, or one up each side; the roof comb is its own)
  const temple = S.pyramidPlan === 'temple';
  h.pyramidStairsF = S.pyramidPlan === 'true' || nubian;
  h.pyramidGalleryC = terraced || nubian;
  h.pyramidShaftsC = terraced || ['temple', 'comb'].includes(S.pyramidTop);
  h.relievingChambersC = terraced || ['platform', 'temple', 'comb'].includes(S.pyramidTop);
  h.pyramidEntranceC = (S.pyramidPlan === 'step' && S.pyramidStairs !== 'inside') || temple || zig || nubian;
  // (with a Top set, that says whether there is one)
  h.roofCombC = !temple || !!S.pyramidTop && S.pyramidTop !== 'auto';
  h.hiddenChamberC = !!S.basement || S.cryptLevels > 0;
  // a tomb (tomb phase 3): its own options; tomb details for a pyramid too. Its levels replace the floors.
  const tomb = S.style === 'tomb';
  h.tombF = !tomb && !pyramid;
  h.tombLevelsF = h.tombDescentF = h.tombEntranceF = h.tombAxisF = h.cryptHallsC = h.tombHint = !tomb;
  h.tombWellC = !tomb || S.tombDescent === 'hall';
  h.grandEntranceF = district && !castle;
  h.perimeterWallF = castle || !!STYLES[S.style]?.necropolis;
  h.bentApproachF = castle || district || !S.perimeterWall;
  h.districtCausewayF = !district || castle || ['city', 'suburb', 'warehouse'].includes(S.style) || !!STYLES[S.style]?.necropolis;
  h.panelledWallF = h.perimeterWallF || !S.perimeterWall;
  h.drawbridgeL = h.moatWaterL = !S.moat;
  h.moatHint = !S.moat || !!S.moatWater;
  h.storeyHF = h.floorsHint = h.atriumF = h.overhangF = h.heightsHint = !multi;
  // a castle's wall-walks are reached from the towers on the same level: no service floors or overhangs
  if (castle) h.overhangF = h.atriumF = true;
  h.upperF = !multi;
  h.pillarSpacingF = !multi || !S.overhang;
  h.massingF = h.massingHint = !multi || district || repeat;
  h.stairTowersF = h.stairTowersHint = !multi || !STAIR_TOWER_STYLES.includes(S.style);
  if (stairTowersOn(S)) h.overhangF = h.pillarSpacingF = true;
  if (pyramid || tomb) h.massingF = h.massingHint = h.overhangF = h.pillarSpacingF = h.stairTowersF = h.stairTowersHint = true;
  if (tomb) { h.storeyHF = h.heightsHint = false; h.atriumF = h.upperF = h.floorsHint = true; }
  // a factory: its own options; its floors share their walls, and the hall is open through all of them
  const factory = !!STYLES[S.style]?.factory;
  h.factoryF = h.hallsF = !factory; h.grandFeatureF = !BUILT.some(k => standsOn(k, S.style));
  h.chimneyLookF = factory && !hallLook(S).chimneys;
  h.stairTowerLookF = !stairTowersOn(S);
  // (a low hall has no galleries, and Stepped works no raised roof over it; only Twin halls have a court to bridge)
  const lowHall = factory && ['sawtooth', 'stepped'].includes(S.factoryPlan);
  h.galleriesF = !multi || lowHall;
  h.hallRoofF = h.hallTrussesF = factory && S.factoryPlan === 'stepped';
  h.conveyorBridgeC = !multi || !!S.symmetric || !['twin', 'random'].includes(S.factoryPlan);
  h.hallWalksF = !multi || lowHall;
  h.railSidingC = S.loadingDock === false || !!S.symmetric; h.controlRoomF = !multi;
  h.loadingDockC = !!S.symmetric;
  h.roomShapeF = h.pyramidRoofF = h.roofCombsC = factory;
  if (factory) h.overhangF = h.pillarSpacingF = h.atriumF = h.upperF = true;
  h.padSizeF = !factory && S.floorStyle !== 'pads' && !Object.values(S.roomOverrides || {}).some(o => o.floor === 'pads');
  h.serviceC = !multi || castle || pyramid || tomb;
  h.serviceF = h.serviceHint = !S.service || !multi || castle || pyramid || tomb;
  // fine detail: the styles of the lights the plan has
  h.archesF = h.columnsF = h.carvedBandF = !S.shapes;
  const fineOff = S.fineDetail !== 'tiles';
  h.trimStyleF = fineOff || !S.shapes || !S.trim || !S.chamfer && !(multi && S.atrium > 1);
  h.barStyleF = fineOff || !S.wallBars;
  h.pillarLinesF = fineOff || S.shapes && S.columns !== 'square' || S.pillarCarve !== 'plain';
  h.ceilStyleF = fineOff || !S.ceilingLights || S.noLights;
  h.lineTintF = fineOff; h.barTintF = fineOff || (!S.wallBars || S.barStyle === 'full') && (h.pillarLinesF || !S.pillarLines);
  h.windowLinesF = fineOff || S.windows === 'none' || tomb;
  h.fasciaLinesF = fineOff || tomb;
  const noVents = tomb || S.style === 'necropolis';
  h.detailSetF = h.openLinesF = h.detailAmountF = h.detailLimitF = fineOff;
  h.coveLightsF = fineOff || S.chamfer && S.shapes;
  h.floorLinesF = fineOff;
  h.stairLinesF = fineOff || !multi && !S.basement && !tomb && !pyramid;
  h.lanternsF = fineOff || S.noLights;
  h.roomWindowsF = tomb || pyramid;
  const noGlass = fineOff || S.windows === 'none' && !S.courtWindows && (S.roomWindows || 'off') === 'off';
  for (const k of ['roomSigns', 'floorBorder', 'windowFrames', 'pillarCarve', 'wallPanels', 'bandPattern', 'doorCrest', 'skirtLines', 'thinRails', 'roofVents']) h[k + 'F'] = fineOff || k === 'roofVents' && noVents;
  for (const k of ['corridorCeiling', 'ribs', 'pillarArches', 'medallions', 'screens', 'directory', 'buildingSign', 'nameplates', 'wayFinding', 'centerpiece', 'desks', 'chairs', 'beds', 'doors', 'fineLadders', 'banners', 'chains', 'wear', 'outsideTiles', 'castleTiles', 'insideTiles', 'potPlants', 'wallPlants', 'groundPlants', 'furniture', 'windowBoxes', 'giantFlowers', 'moss', 'benches']) h[k + 'F'] = fineOff;
  h.poolTilesF = fineOff || !S.water && (S.yards || 'off') === 'off';
  h.turretCorbelsF = fineOff || h.hangTurretsF || !S.hangTurrets;
  h.doorLookF = fineOff || (S.doors || 'off') === 'off';
  h.centerpieceAtF = fineOff || S.centerpiece === 'off';
  h.furnitureLookF = fineOff || !matching(S) && !S.beds && ['furniture', 'desks'].every(k => (S[k] || 'off') === 'off');
  // (what a factory has of its own is for every other layout here)
  h.raisedRoofsF = h.roofChimneysF = h.wallPiersF = !partsFit(S); h.yardPiecesF = !yardFits(S); h.walkwaysF = !multi || !walkwaysOn({ ...S, floors: 2, walkways: 'one' });
  h.catwalkLookF = factory ? h.hallWalksF || (S.hallWalks || 'off') === 'off' : h.walkwaysF || (S.walkways || 'off') === 'off';
  h.monumentF = fineOff; h.monumentSizeF = h.monumentAtF = fineOff || (S.monument || 'off') === 'off';
  h.tunnelsF = fineOff || (h.skybridgeF || !S.skybridge) && ![S, ...ownPlans(S)].some(f => f.style === 'ring' || f.style === 'cross');
  h.tunnelStreetsF = fineOff || !STREET_STYLES.includes(S.style);
  h.stainedGlassF = noGlass; h.stainedFillF = noGlass || !S.stainedGlass || S.stainedGlass === 'off';
  h.surroundF = !surroundFits(S); h.roofSignF = fineOff || !!STYLES[S.style]?.tomb;
  h.signTextF = fineOff || S.buildingSign === 'off' && (S.roofSign || 'off') === 'off';
  h.wallAmountF = fineOff || ['off', 'plain', 'rust'].includes(S.wallPanels) && ['off', 'key', 'own'].includes(S.bandPattern) && ['off', 'key', 'own'].includes(S.outsidePattern || 'off');
  const uses = (...v) => DRAWN.some(k => v.includes(S[k]));
  h.ceilingPatternF = h.outsidePatternF = fineOff; for (const k of DRAWN) h[drawingKey(k) + 'F'] = fineOff || S[k] !== 'own';
  h.patternTintF = fineOff || S.floorBorder === 'off' && S.medallions === 'off' && S.bandPattern === 'off' && ['off', 'plain', 'rust'].includes(S.wallPanels) && !S.doorCrest && ['ceilingPattern', 'outsidePattern'].every(k => (S[k] || 'off') === 'off');
  h.techLitF = fineOff || S.noLights || !(uses('own') || S.ceilingPattern === 'circuit' || !['off', 'key', 'knot'].includes(S.outsidePattern || 'off') || S.doorCrest || S.pillarCarve === 'tech' || S.floorBorder === 'circuit' || ['medallions', 'screens', 'directory', 'buildingSign', 'centerpiece', 'desks'].some(k => (S[k] || 'off') !== 'off') || !['off', 'plain', 'glyphs'].includes(S.wallPanels) || !['off', 'key'].includes(S.bandPattern));
  if (matching(S)) { for (const k of DRAWINGS) h[k + 'F'] = true; h.signTextF = false; for (const i of PANELS.flatMap(p => p.groups.flatMap(g => g.items))) if (SET_KEYS.includes(i.key) && i.id) h[i.id] = true; }      // (its theme's set decides them)
  h.shapesF = !S.shapes;
  h.roundRoofF = h.roundHint = !anyRoundRooms(S) || !!STYLES[S.style]?.tomb || factory;
  h.oddHint = !S.oddRooms;
  h.roundCrossingsF = !crossingsPossible(S);
  const labels = {
    roomsLbl: district ? 'Number of buildings (about)' : 'Number of rooms (including the core or main hall)',
    corridorLbl: district ? 'Road width (asphalt is one wider)' : 'Corridor width',
  };
  // with no light sources, the switches for placing lights do nothing
  const off = Object.fromEntries(LIGHT_SWITCHES.map(k => [k, !!S.noLights]));
  const giga = gigaFor(S);
  const hideOptions = { center: S.style === 'ring' ? ['none'] : S.style === 'spine' ? ['courtyard'] : [], grandFeature: giga.hidden };
  // (the choices the menu marks as suiting the plan's theme)
  const marks = { grandFeature: giga.suited };
  return { hidden: h, labels, off, max: { atrium: S.floors }, hideOptions, marks, texts: { styleHint: STYLE_HINTS[S.style] || '', oddHint: oddHintText(S) } };
}

// the controls for a plan, ready to draw from data (the in-game mod): PANELS and WINDOWS with the rules applied.
// Each item gets hidden, its label, choices and largest value for this plan, off, and value (the setting's value); a
// group is hidden when the rules hide it or nothing in it but notes shows. tiers: the catalogue's progress stages.
export function form(S, tiers = []) {
  const st = formState(S), locks = S.locks || [];
  const choices = {
    style: Object.entries(STYLES).map(([k, v]) => [k, v.label]),
    progress: [['', 'Not set: every block'], ...tiers.map(t => [t, t])],
  };
  const item = i => {
    const o = { ...i, hidden: i.id in st.hidden ? st.hidden[i.id] : i.in ? !!st.hidden[i.in] : !!i.hidden };
    if (i.labelId && st.labels[i.labelId]) o.label = st.labels[i.labelId];
    if (i.type === 'hint' && i.id in st.texts) o.text = st.texts[i.id];
    if (i.type === 'select') {
      const no = st.hideOptions[i.key] || [];
      o.options = [...(i.options || choices[i.key] || []), ...(OWN_CHOICES.includes(i.key) ? ownOptions(S) : [])].filter(([v]) => !no.includes(v));
      o.value = S[i.key] == null ? '' : String(S[i.key]);
      if (st.marks[i.key]) o.marked = st.marks[i.key].filter(v => !no.includes(v));
    }
    if (i.type === 'range') {
      if (i.key in st.max) { o.max = st.max[i.key]; o.slider = [i.slider[0], st.max[i.key]]; }
      o.value = S[i.key];
    }
    if (i.type === 'text') o.value = S[i.key] || '';
    if (DRAWINGS.includes(i.key)) { o.drawing = drawingGrid(o.value); o.inks = INKS.map((q, k) => ({ ...q, ink: inkLetter(k) })); }   // (the mod draws the page's grid from these)
    if (i.type === 'check') { o.value = !!S[i.key]; o.off = !!st.off[i.key]; }
    if (i.key === 'entrances') o.value = [...(S.entrances || [])];
    if (i.key === 'seed') o.value = S.seed | 0;
    const lk = lockKey(i);
    if (lk) { o.lock = lk; o.locked = locks.includes(lk); }
    return o;
  };
  const items = its => its.map(item);
  const shows = its => its.some(i => !i.hidden && i.type !== 'hint' && i.type !== 'more');
  return {
    panels: PANELS.map(p => ({ ...p, locks: lockState(sectionLocks(p.key), locks), groups: p.groups.map(g => { const its = items(g.items); return { ...g, hidden: !!st.hidden[g.id] || !shows(its), items: its }; }) })),
    windows: Object.fromEntries(Object.entries(WINDOWS).map(([k, w]) => [k, { ...w, items: items(w.items) }])),
  };
}

// set one setting from a control, as the page does: numbers rounded and kept in their range, choices as text,
// towers given spires for domes, and only one of the two mirror switches on. Returns false for a value that
// can't be a number (nothing changes).
export function setSetting(S, key, value) {
  const i = itemOf(key);
  if (key === 'entrances') S.entrances = ['N', 'S', 'W', 'E'].filter(d => value.includes(d));
  else if (key === 'seed') S.seed = Math.max(1, +value | 0);
  else if (i && i.type === 'range') {
    const x = Math.round(+value);
    if (!Number.isFinite(x)) return false;
    S[key] = Math.max(i.min, Math.min(formState(S).max[key] ?? i.max, x));
  } else if (i && i.type === 'select') {
    // from the theme's set to choices by hand: they start as that set, unless there are choices from before
    if (key === 'detailSet' && value === 'own' && matching(S) && !ownDetails(S)) Object.assign(S, themeDetails(S));
    S[key] = String(value);
    if (key === 'style' && S.style === 'tower' && S.roundRoof === 'dome') S.roundRoof = 'spire';   // towers wear spires
  } else if (i && i.type === 'text') S[key] = (DRAWINGS.includes(key) ? fromGrid : s => s)(String(value ?? '').trim()).slice(0, i.max);
  else if (i && i.type === 'check') {
    S[key] = !!value;
    // Mirror one axis or Mirror both axes: one or the other
    if (S[key] && (key === 'symmetric' || key === 'mirror')) S[key === 'symmetric' ? 'mirror' : 'symmetric'] = false;
  } else return false;
  return true;
}

// lock all of keys, or unlock them if they are all locked already
export function toggleLocks(S, keys) {
  const locks = S.locks || [];
  const all = keys.every(k => locks.includes(k));
  S.locks = (all ? locks.filter(k => !keys.includes(k)) : [...new Set([...locks, ...keys])]).filter(k => LOCKABLE.includes(k));
}

// the settings a section's padlock locks: those in its panel and in the windows it opens
export const sectionLocks = panel => [...PANELS.find(p => p.key === panel).groups.flatMap(g => g.items),
  ...Object.values(WINDOWS).filter(w => w.panel === panel).flatMap(w => w.items)].map(lockKey).filter(Boolean)
  .concat(panel === 'rooms' ? ['allRoomSize'] : []);
const lockKey = i => i.type === 'custom' ? (i.key === 'theme' ? 'preset' : LOCKABLE.includes(i.key) ? i.key : null)
  : LOCKABLE.includes(i.key) ? i.key : null;
const itemOf = key => [...PANELS.flatMap(p => p.groups.flatMap(g => g.items)), ...Object.values(WINDOWS).flatMap(w => w.items)]
  .find(i => i.key === key && i.type !== 'custom');

const lockState = (keys, locks) => { const n = keys.filter(k => locks.includes(k)).length; return !keys.length ? 'none' : n === keys.length ? 'all' : n ? 'some' : 'off'; };

// settings the plan holds that no control above sets, and where they are set instead
export const ELSEWHERE = {
  floorPlans: 'the Per-floor plans window', preset: 'Blocks: the theme', palette: 'Blocks: the parts and the block picker',
  gradients: 'Blocks: Add gradient', roomOverrides: 'Rooms, and the rooms in the plan view', roomNames: 'Rooms', allRoomSize: 'Rooms: Settings for all rooms',
  ownPieces: 'Tiles: Your own, in the Centrepiece and Monument galleries',
  locks: 'the padlocks', origin: 'Placement and export', facing: 'Placement and export',
};
