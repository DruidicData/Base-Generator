# GTNH Base Planner

A browser tool for designing bases in **GregTech New Horizons 2.9.2** and exporting them as Schematica schematics. You choose the size, number of rooms and layout style. It generates connected rooms and corridors, lets you choose every block from the pack, checks the lighting, and gives you a `.schematic` to load in game.

**Open it:** https://druidicdata.github.io/Base-Generator/

It runs entirely in the browser, with no server, account or install.

Randomized bases are checked before you get them (every room reachable, every floor joined, no spot dark enough for mobs, the build within the world's height), and an automated test suite checks the generator itself. See [all checks and tests](CHECKS.md).

## What it does

**Settings panel**
The sidebar runs in the order you would decide things: 1 Layout, 2 Floors (with the service basement and service floors), 3 Ceiling heights, 4 Blocks, 5 Angles, 6 Details, 7 Lighting, 8 Rooms, 9 Placement and export. Each section header shows a short summary of its settings, so you can see them with the section closed. Options that don't apply are hidden: for example, the hallway settings only appear for Pavilions, and the atrium and overhang only with two or more floors.

**Light and dark mode**
The Auto / Light / Dark switch at the top of the page picks the colour theme. Auto follows your device's setting. Your choice is kept in this browser; it isn't saved with plans or share links.

**Randomize**
The Randomize button at the top of the panel picks random values for every setting: style, footprint, rooms, corridors, floors, atrium, overhang, service floors, heights, basement, details, lighting, slopes and block preset. Values are picked within sensible ranges that fit together. For example, the room count suits the footprint, doorways are no wider than corridors, and the core is at least as tall as the rooms. Each candidate is then built and checked (`docs/js/check.js`), and it is rejected if any of these is true:
- a room cannot be reached;
- a room is too small to use, or a floor has no rooms;
- a floor is reached only by ladder;
- the build has any other warning;
- a floor spot is dark enough for mobs to spawn;
- the build doesn't fit between Y 1 and Y 255 at your placement.

It tries up to 15 candidates and keeps the first one that passes; about nine in ten pass. **Undo** goes back to your earlier settings, up to 20 steps.

**Mirror:** two switches below Randomize. **Mirror both axes** mirrors the plan on both axes, so the left half matches the right and the front matches the back, doorways and entrances included. **Mirror one axis** mirrors it one way only, which leaves more room for variety: left to right on a plot wider than long, front to back on one longer than wide, and on a square plot the seed picks. Turning one on turns the other off. The planner lays out the floor as usual, then mirrors its north-west quarter onto the other three (or its west or north half onto the other, for one axis): a room that crosses a centre line stays one room, and a room on one side gets a mirrored twin. Doorways sit exactly in the middle of their walls, one block wider where the widths wouldn't otherwise centre, so the room count can come out a little different from the one you set. It works with Cross, Ring, Spine, Campus grid and Wizard towers, on every floor, with round rooms, atriums and overhangs. It also works with four of the districts: Warehouse district, Industrial zone, Cityscape and Town square. There the roads, sidewalks, yards and lawns mirror with the buildings. A building that would end up cut short by the mirror line, or back to back with its own mirror image, is left out and its plot becomes lawn. Each mirrored building is a building of its own, with its own door and stairs. Wizard towers always mirror left to right with one axis: their side turrets come in pairs, one each side of the main tower. With both axes the hanging turret is twinned front and back too. Pavilions, Village and Suburb ignore both switches (their winding paths and cul-de-sacs lose their character mirrored). With either on, Randomize picks only those nine styles and an odd light spacing, so the light grid and wall bars are centred too, and keeps only bases that mirror as asked. The stairs still go wherever they fit, so they are the one part that isn't mirrored.

**Locks:** every setting Randomize changes has a padlock beside it. A locked setting keeps its value, and the random picks around it are made to fit it. For example, a locked doorway width gets corridors at least as wide, a locked core height gets rooms no taller, and a locked atrium gets enough floors. Some settings lock together with others:
- the floor count locks the per-floor plans with it;
- the block preset locks every block choice;
- the per-room colour switch locks room names and colours.

The padlock in a section header locks or unlocks the whole section; it shows an outline when only part of the section is locked. Locks are saved with the plan. Undo doesn't change them.

**Layout**
- Eleven styles: five single-building plans and six districts.
  - **Cross:** a central hub with four arms and corner rooms.
  - **Ring:** a core inside a ring corridor, with rooms around the outside.
  - **Spine:** rooms off a main corridor.
  - **Grid:** a block of rooms on crossing corridors.
  - **Wizard towers:** a slim round tower in the middle of the plot. From four rooms up, one or two slimmer turrets stand beside it, each joined by a short passage (one turret per four rooms). Every room is circular, every floor repeats the ground floor so the towers rise straight up, and the floors are joined by 3 × 3 spiral stairs to save room. Picking this layout switches dome roofs to wizard tower spires. With **Hanging turrets on upper floors** (on by default), a smaller round turret juts out from the north or south of the main tower on the top floor, or on the top two floors (the seed picks which; never the ground floor). A doorway joins it to the tower. Nothing stands under it: no pillars, but a pointed corbel of the base block hangs below its lowest floor, ending in a glowing pendant, and the turret gets its own spire.
  - **Pavilions:** separate room blocks with open ground between them, joined by hallways whose length you set. The core sits in the middle. The hallways branch out from it without forming loops, so the ground between the blocks always opens to the outside rather than becoming an enclosed courtyard. Upper floors repeat the same blocks by default, so each block rises as a tower. The hallways are glass skybridges: glass side walls and a glass roof between solid corner posts, with lights set into the roof. A switch turns them back into ordinary hallways. With **floating bridges** (two or more floors), the ground floor has no hallways: each pavilion stands on its own with its own outside door and its own stairs up, and the bridges join them on the upper floors with nothing beneath.
  - **Districts:** several separate buildings with streets, paths and open ground between them. Each building has its own front door. The outdoor ground is paved at floor level, in its own blocks: plain road (no centre line), sidewalk, yard, grass, path and plaza. For these styles the room count becomes the rough number of buildings, and the corridor width sets the road width (the asphalt is one wider).
    - **Warehouse district:** rows of long warehouses on service yards, each with a front office and a wide loading door, off a main road and cross roads.
    - **Industrial zone:** a wide main road with spur roads into plots. The plots hold factory halls, twin workshops and open storage yards.
    - **City:** a street grid with sidewalks. Each block holds towers, apartments and shops, or a parking lot with marked bays, a park or a plaza. At least every other block is built on.
    - **Village:** a village green with a well plaza and a ring path. A village hall stands on the green, and cottages with gardens line winding paths.
    - **Town:** a market hall on a paved square, with rows of shops facing the square that wrap its corners, and streets leading off it.
    - **Suburb:** a main road with cul-de-sacs ending in turning circles. Each house has a lawn, a driveway and a back garden, and a community centre stands on the main road.
  - **Light poles** stand only on the curbs, the sidewalk beside each road. They are spaced evenly along each straight stretch of curb, about six apart with one at each end, so the poles on both sides of a street line up. A door splits the curb: the stretch either side is spaced on its own, so the poles flank the door instead of leaving a gap. Paths, plazas and yards get no poles; auto-lighting lights them with glowbrushed ground blocks. The village has no roads, so it has no poles. In a mirrored district the poles mirror too. Poles never stand in the roadway or right by a door. Each pole is two post blocks with a lamp on top. Auto-lighting covers any outdoor spot the poles miss. Turn off "Light poles in districts" (Lighting) to leave the poles out: the paving where each would stand is glowbrushed instead, so every outdoor light is hidden in the ground.
  - With two or more floors, each building rises on its own: every floor repeats the plan of the one below, so the floor plan cards are replaced by a note. Each building gets its own stairs to every floor. Buildings are sized so that a straight flight fits. Where one doesn't, or a narrow building rises two floors or more, a **spiral stair** goes in instead: a 3×3 shaft round a centre post, railed on the outside, carried straight on up from floor to floor. A spiral never stands in front of a doorway and never cuts a room in two.
- Settings: footprint (width × length), room count, hallway length (Pavilions), a core room or open courtyard at the centre, corridor width, doorway width (every doorway into a room or the core; corridors that meet stay open full width), which sides get entrances, and a seed. Shuffle the seed for a new variation. The same seed always gives the same plan.
- **Room shape:** rectangular, circular, a mix (about half the rooms, and always the core), or a circular core only. A circular room is the largest circle that fits its space. A room longer than it is wide becomes a stadium: straight sides with round ends. Each doorway keeps a straight passage through to the round part. The cut-off corners become outside space, or courtyards where they are enclosed. Stairs in a round room can stand clear of the wall, with a railing on both sides. Rooms are made round only if their floor is a whole rectangle at least 7 blocks wide; upper-floor rooms clipped by the floor below keep the outline they were given. Each floor with its own plan can have its own room shape, or follow the ground floor's (the default). Since a floor over circular rooms has no whole rectangles left, a circular floor works best over a rectangular one. Randomize gives about half the upper floors a room shape of their own, unless the room shape is locked.
- **Roofs of circular rooms:** flat, or a dome. A dome is a hemisphere (a barrel vault with round ends over a stadium) built from the ceiling block. It has a glass oculus at the crown and lights on the light grid, and it's at most 20 blocks tall. Domes only go on round rooms with nothing built above them; round rooms under an upper floor keep a flat ceiling. A **wizard tower spire** is a steep cone, about one and a half times as tall as the tower is wide. Its sides curve inwards, it flares one block past the walls in a brim, and a finial with a glowing tip sits on top. It's built from the **Tower roofs** block, or, when that is left unset, each room's accent colour, so every tower's spire has its own colour. A ledge of ceiling runs round inside the walls so the ceiling chamfers still meet a ceiling. With glowpainted dome lights on, the inside of the spire is glowpainted the same way as a dome.
- Rooms are sized symmetrically and doors go where rooms share a wall. Leftover gaps become courtyards, either glass-roofed or open. The generator checks that every room can be reached and warns you if one can't.

**Floors**
- 1 to 8 floors. Each floor above the ground can have its own plan, with its own style, room count and variation, or repeat the floor below. Outside doors are only on the ground floor; on the floors above they become wall.
- An upper floor is fitted over the floor below it. Where it is smaller, the floor below gets a roof terrace with a parapet.
- Upper-floor rooms stay a usable size. Rooms cut short by the floor's edge grow into the space left over. Slivers are dropped, and any room without a 4 × 4 square of floor, or smaller than 20 blocks, joins the neighbour it shares the most wall with. If clipping cuts a corridor, doorways rejoin the pieces.
- **Overhangs (optional):** upper floors may reach up to 6 blocks past the floor below, measured from the ground floor's outline. Pillars carry every overhang to the ground: under its outer corners (where the corner is cut at 45°, the pillar is cut the same way, in the support block), along its outer walls, and under wider spans. The **pillar spacing** slider (4 to 16 blocks, default 8) sets how far apart they stand. Along each overhanging outer wall the pillars are spaced evenly, as near the set spacing as fits (so a side never ends with a short or long gap), with a pillar at each sharp corner (a 45° cut corner counts as one) and one at each side of an opening in the wall; where the wall ends on the floor below, that floor holds it up. Wherever the floors mirror, the pillars mirror too. No two pillars of one floor stand closer than half the spacing, and every part of an overhang is within one block less than the spacing of a pillar. Each pillar is dressed like a classic column, with a wider plinth at its foot and a wider capital under the floor it carries, in the pillar cap block, but only where its whole base and capital fit under the floor above, clear of the floors below and of doorways. A pillar that doesn't fit, or that lands under a 45° cut corner (where only half a base and capital would fit), moves up to two blocks inwards if a whole one fits there; otherwise it stays a plain column, cut to match under a cut corner, with no base or capital at all, so no plinth is ever half built. On taller pillars (6 blocks or more) with ArchitectureCraft shapes on, the plinth slopes up into the shaft and the capital flares out from it, and pillars of 7 or more get a glowing band in the wall bar block. Capitals always meet the ceiling: a pillar is only dressed where a full block of the floor above sits over every capital block,. Each theme picks a shaft and cap block to suit it, such as steel casing over solid steel for Dark industrial, bronze plated bricks for Steam era and blackstone for Deep bunker.
- **Atrium (optional):** an open octagonal well over the core (or the largest room), rising through as many floors as you choose. On each floor it passes, a 3-wide gallery runs around it with a glowing edge and a railing. A skylight covers the top. Stairs never open onto the well's edge.
- The floors below the top share one clear height that you set. The top floor uses the room, core and corridor heights, so the roofline still steps.
- Each floor connects to the next by at least one two-wide staircase along a room wall. It goes where the room below and the floor above both have open floor, in the core or the largest room with space.
- If no spot fits, the planner tries other variations of the upper floor's plan, then a 3×3 spiral stair. If none of those fits either, a ladder joins the two floors, with a railing around the opening, and the page tells you.
  - Every flight gets its own stairwell, so stairs never stack into each other.
  - A railing runs along the open side of each flight, one block above every step. Above, every walkable edge of the opening is railed, and no doorway may open onto it.
  - The space under each flight is filled in.
- The tests check every floor for unguarded drops of two or more blocks.

**Shape and detail**
- Room, hub and corridor ceiling heights, plus doorway height.
- Room floor designs: 23 patterns, after common Minecraft floor designs. They include a centre aisle, an accent border, framed tiles, large and fine checkerboards, framed lights, crossing straps, corner brackets, plaid, dots, stripes, chevrons, brick bond, a square spiral, a compass star, a rosette, a checker band border, a cross inlay, a woven medallion, concentric squares and diamonds, basket weave and plain. "Mixed" gives each room its own design. Each room can also pick its own design in the Rooms list.
  - The floors are laid in a final pass, after stairs, railings and shapes. Each design is centred on its room and mirrored, so it reads as one composed floor.
  - Room lights sit on an even grid from the middle of each room. A light that has to stay somewhere else (usually a ceiling light of the room below, which shares the layer) is hidden: it becomes the design's own block, glowbrushed (an ArchitectureCraft glowing block), so it still gives light without breaking the pattern.
- Optional parts: windows, pillars, accent bands, roof parapet, lights in courtyard roofs.

**Angles (ArchitectureCraft)**
- The planner can use ArchitectureCraft slopes for the angled, chamfered look of late-game bases:
  - **Chamfered ceilings:** a slope hangs along the top of every wall, with the inside-corner piece in corners.
  - **Neon trim:** a glowing strip runs just under the chamfers, on the outside walls too.
  - **Angled room corners:** a full-height slope across each corner, so rooms read as octagons. Under a chamfered ceiling, the top of each one is an ArchitectureCraft Bevelled Inner Corner, which meets the chamfers on both sides.
  - **Cut outside edges:** the top block of every outside wall is a slope in the wall's own column, level with the roof, so the edge runs at 45° from the wall face to the roof with no overhang. The building's outside corners are cut on the diagonal from the ground to the roof; the top of each cut corner is an ArchitectureCraft Bevelled Outer Corner (one block cuts three on the Sawbench). It stands on the cut and rises to a point, meeting both edge slopes face to face. Inside corners of the outline get a valley piece. Courtyard walls keep square edges so their glass roofs still meet them.
- **Continuous slopes:** sloped edges run on without breaks wherever they can. After the chamfers are placed, every ceiling cell along the walls gets whichever hanging piece (straight, inside or outside corner, bevelled inside or outside corner) best carries on the slopes around it, so chamfers follow round rooms and stepped walls instead of stopping short. An upper floor's corner cut stops above the floor below, so the lower roof has no notch. Any break that is left is listed as a warning, and **Slope seams** in the Layers view marks it. Randomize skips bases with breaks. Turn on **Allow slope seams** (beside Randomize) to keep them anyway; the breaks are still listed.
- Slopes have their own block (support pillars under overhangs are full blocks of their own block), and each piece is turned to face the right way. Each option can be switched off, or you can turn ArchitectureCraft shapes off altogether.
- Light passes through slopes in the lighting simulation, as it does in game.

**Service basement (optional)**
- An open level under the whole building for cables, pipes and ducts. You set its clear height (2–16 blocks), and the main floor becomes its ceiling.
- Solid outer walls with lights set into them. Pillars stand only under the main floor's wall junctions, so long runs stay clear.
- Walkways (in the aisle block) run under the corridors, and lights sit on the same floor grid as upstairs. Auto-lighting covers the basement too.
- A two-wide staircase runs down from the ground floor, railed the same way as the stairs between floors. If no room can fit the stairs, the planner warns you, so you can add a ladder by hand.
- It has its own blocks for the floor, and the walls and pillars.
- **Fill around the basement with earth** (off by default): the plot outside the building is otherwise open air below the ground, so pasting the schematic would leave a pit round the basement. With this on, every column outside the building gets dirt below the ground floor and grass level with it, so the paste meets the terrain round it. Only air is replaced: nothing inside the building or its basement changes, and paving and pillar bases stay.

**Service floors between floors (optional, two or more floors)**
- A crawl space for cables and pipes between each floor and the next, wherever both floors are built. You set its clear height (2–6 blocks). The ceiling of the floor below is its floor, and the floor above is its ceiling.
- Its outside edge is the building's own outer wall carried on up: the wall block, the corner pillar block and the wall bars (in the colour of the room behind them), so the outside reads as one building from the ground to the roof. With ArchitectureCraft roof edges on, its outside corners are cut at 45° in the slope block, in line with the walls above and below, and pillars stand under the wall junctions below. Lights in its floor on the light grid light both the crawl space and the room below, so it stays above light 7 without extra lights.
- A ladder runs up into each one from the floor below, against an inside wall in the core or the largest room it fits in.
- The stairs between floors pass straight through it; where the stairwell cuts through, its edge is railed.
- The Layers view names these layers "service floor between floors 1 and 2", and so on.

**Blocks**
- About 6,300 blocks from the pack: vanilla, Et Futurum, Chisel, Ztones, GregTech casings, Extra Utilities, AE2 and more. You can search them, filter them by group, or type any `id:meta`.
- Every part of the build has its own block: walls, base, pillars, skirting, accents, frames, floor, aisle, ceiling, lights, wall bars, glass and windows. Stairs, railings, slopes, neon trim, support pillars and their plinths and capitals have their own blocks too. Stair blocks are turned to face the right way automatically.
- Nineteen themed block palettes, all from blocks in the pack:
  - **White lab**: white concrete with teal neon.
  - **Neo lab**: dark concrete with green neon.
  - **Dark industrial**: steel machine casings and orange neon.
  - **Timber hall**: spruce and dark oak timber, oak floors, redwood fences and lantern light.
  - **Stone keep**: cobblestone and stone brick, with Chisel's cobblestone and stone brick variants, cobblestone tile footings and spruce beams.
  - **Nether fortress**: nether brick, red nether brick and polished blackstone, glowstone light and glowing magma bars.
  - **End city**: purpur and end stone bricks, purple glass, obsidian streets and pale violet light.
  - Four magical themes for wizard towers, each built from dark woods and old stone or cobble. Their accents are amethyst purple, copper, brass and prismarine. With "a colour per room" on, rooms take turns through all four, and their glowing wall bars follow:
    - **Arcane sanctum**: Thaumcraft arcane stone and greatwood, dark oak, amethyst bands and purple lamps.
    - **Alchemist's tower**: cobblestone bricks and dark oak, cut copper bands and glowstone lanterns.
    - **Brass observatory**: stone brick and spruce, brass bands and gold-edged glass.
    - **Tidecaller**: Chisel cobblestone tiles, spruce and dark oak, prismarine bands, magic wood fences and sea-green lamps.
  - **Industrial**: sheet metal, GregTech steel casings and hazard stripes.
  - **Research lab**: Chisel enamelled lab panels and tiles, with quartz lamps.
  - **Space station**: plain Tyrian armour panels, dark glass and blue light.
  - **Steam era**: brick, bronze plated bricks, copper and brass, with wooden floors and glowstone lanterns.
  - **Cityscape**: brutalist cement, asphalt walkways and yellow street light.
  - **Warehouse**: sheet metal, hazard-striped columns and concrete floors.
  - **Utopia**: porcelain, quartz and calcite, with planted walkways and green light.
  - **Deep bunker**: deepslate and blackstone lit by soul lanterns.

  With "a colour per room" on, rooms take other dye colours of the theme's accent block: concrete for most themes, terracotta for Steam era and Deep bunker. A theme whose accent is one of the four magical ones (amethyst, cut copper, cut brass, polished prismarine) rotates through those four instead.
- Each room can have its own accent colour and name.
- Any block can be made **glowing**. In game, cut it into a Square on the Architect's Sawbench, then use the Architect's Glowbrush on it. It then gives light 15 and keeps its look.

**Stats**
- Under the view: footprint (with its width and length in chunks), height, rooms, blocks, darkest floor light and dark spots.
- A chunk count shows how many 16 × 16 Minecraft chunks hold part of the build at its placement coordinates, which matters for chunk loaders. Moving the placement across a chunk border can change it.
- In the layer view, **Chunk borders** draws dashed lines where chunks meet, with each chunk's X, Z in its corner, and the hover readout names the chunk under the cursor. Both follow the placement coordinates.

**Lighting**
- Light is simulated block by block, just as Minecraft spreads it.
- The layer view marks any floor block at light 7 or less, where mobs can spawn.
- Auto-lighting keeps lighting the darkest spot until none are left. It glowbrushes the floor block there rather than adding a light block, so the extra light hides in the floor design. Domes over circular rooms can have glowpainted lights ("Glowpainted lights in domes", on by default): the shell blocks facing the room are glowbrushed on an even lattice centred on the room, so domes aren't dark inside. Outdoors in districts, every added ground light is hidden the same way. A grass path that can't be glowbrushed takes the grass or paving beside it.
- A chart shows how well lit the air is at each height above the floor.

**Views and export**
- **Layers:** a top-down view of one layer at a time. Hover over a block to see its world coordinates.
- **3D:** an isometric view you can rotate and cut away by height.
- **Free view:** the build in WebGL, turned to any angle. Drag to turn, right-drag or Shift-drag to move, scroll or pinch to zoom, double-click (or ⌂) to go back to the start. It shares the height cut and the Textures switch with the 3D view. It needs a browser with WebGL 2.
- **Materials:** block counts and stack counts.
- Downloads:
  - `.schematic` (Schematica Alpha format)
  - `/setblock` commands for a server console
  - a materials CSV
  - project files you can save and reopen
- **Share link:** a link that holds the whole plan.
- Your current plan is also saved in the browser between visits.

### Placing a schematic

The downloaded `.schematic` works in both Schematica and GTNH's WorldEdit. Both map the file's blocks to your world's blocks by name: Schematica through `SchematicaMapping`, WorldEdit through `BlockMapping`.

**Schematica**
1. Put the file in the `schematics` folder of your GTNH instance.
2. Load it with Schematica.
3. Move it to your site. Under **Placement**, enter the north-west corner of the main floor. The layer view then shows real world coordinates, and the setblock commands go to the right place. With a basement, the schematic's bottom corner is lower than the main floor, and the planner tells you its Y. To face the build another way, choose **Facing** (turned 90° clockwise, 180° or 90° anticlockwise) before downloading: the schematic and the setblock commands come out already turned, with every ArchitectureCraft slope, stair and ladder turned to match. Turn it here, not with Schematica's rotate: Schematica moves ArchitectureCraft slopes without turning them, because the slopes keep their facing in a tile entity. The corner you enter is the north-west corner of the build as placed, and the layer view's coordinates and chunk borders follow the facing; the views themselves stay as planned, north up.

**WorldEdit (server or single player with WorldEdit)**
1. Put the file in `config/worldedit/schematics/`.
2. Stand on the ground where the north-west corner of the main floor goes.
3. Run `//schem load <name>`, then `//paste`. The main floor replaces the block under your feet, and a basement goes below it. `//paste` also clears the terrain inside the building; add `-a` to skip air and keep it.

**ArchitectureCraft blocks:** glowing blocks and slopes are saved as ArchitectureCraft blocks (`shapeSE` and `shape`). Each one stores its shape, material and direction in a tile entity, written with the same fields and types ArchitectureCraft saves. WorldEdit pastes these as they are. Stock Schematica's survival printer picks items without checking that data, so these may come out as the wrong shape, colour or direction. A Schematica fork with an ArchitectureCraft-aware printer, [philipxjm/Schematica](https://github.com/philipxjm/Schematica/tree/microblock-printer) (branch `microblock-printer`), reads exactly these fields; its author notes shape printing isn't tested in game yet. Otherwise place them by hand, use the setblock commands, or print in creative.

The slope directions come from ArchitectureCraft's own rotation tables and models, but they have not been checked in game yet. If a slope faces the wrong way, please report it.

## Repository layout

| Path | What it is |
|---|---|
| `docs/` | The planner, served by GitHub Pages. It is plain HTML and JavaScript modules, with no build step. |
| `CHECKS.md` | Every check the planner and the tests make on a base, in plain language |
| `tests/checks-doc.test.mjs` | Fails if CHECKS.md misses a test or check, or lists one that is gone |
| `docs/index.html` | Page layout and styling |
| `docs/js/layout.js` | Floor-plan generator: rooms, corridors, doors, courtyards, entrances |
| `docs/js/build.js` | Turns a plan into a 3D block model: stairs, atrium, slopes, support pillars; lighting simulation and auto-lighting |
| `docs/js/acmodels.js` | Meshes of the ArchitectureCraft shapes that have model files (round pillar, bevelled outer and inner corners), generated from the mod under its MIT licence. Don't edit by hand. |
| `tools/build_shapes.mjs` | Builds `docs/js/acmodels.js` from an ArchitectureCraft checkout |
| `docs/js/shapes.js` | ArchitectureCraft shape ids, and the side and turn that point each slope the right way |
| `docs/js/render.js` | Layer and 3D drawing |
| `docs/js/schematic.js` | NBT writer, `.schematic` and setblock export |
| `docs/js/plans.js` | The plan of every floor for a set of settings; shared by the app and the tests |
| `docs/js/randomize.js` | Random settings for the Randomize button |
| `docs/js/check.js` | Usability check for a built base, used by Randomize and the tests |
| `docs/js/app.js` | Controls, block picker, palettes, randomizer, saving and sharing |
| `docs/blocks.json` | Block list for the picker. It is generated, so don't edit it by hand. |
| `docs/textures.png` | One 16×16 texture per block for the preview (generated; the textures belong to Mojang and the mod authors, see [Textures](#textures)) |
| `tools/build_catalog.py` | Builds `docs/blocks.json`, `docs/textures.png` and the texture credits from the pack's mod jars |
| `data/gtnh-2.9.2-blocks.txt` | Every block id registered on a GTNH 2.9.2 server |
| `tests/` | Tests for the generator, lighting and export |

## Development

To run the planner locally (JavaScript modules don't load from `file://`):

```bash
npm run serve
```

Then open http://localhost:8765/.

After changing any script in `docs/js`, stamp the page so browsers load the new version instead of a cached one (a test fails if you forget):

```bash
npm run stamp
```

To run the tests (needs Node 20 or newer):

```bash
npm test
```

For an easy-to-read list of everything checked, see [CHECKS.md](CHECKS.md). A test keeps it complete: adding, renaming or removing a test, an in-app check or a build warning fails `npm test` until CHECKS.md describes it (the failure prints the hidden marker line to add).

The tests generate every style at several sizes. They check that every room is connected, and that after auto-lighting no floor block is at light 7 or less. With a basement at several heights, they check that the stairs go all the way down, that earth round the basement fills only the air outside the building (dirt below the ground, grass at it), that the main floor is unchanged apart from the stair opening, and that the basement is lit. With several floors, they check that a flight joins every pair of floors, that outside doors are only on the ground floor, that every floor is lit, and that nowhere indoors can you step off an edge and drop two or more blocks. With a different plan on each floor, they check that no floor overhangs the one below. With Mirror on, they check that every floor mirrors exactly on both axes (or on its one axis) and that every room can still be reached. With an atrium, they check that the well is open from the ground floor to a skylight, that every gallery edge is railed, and that every room stays reachable. With overhangs, they check that no part reaches more than 3 past the ground floor or sits far from a pillar, that pillars reach the ground, stand evenly along each overhanging wall, mirror with the floors and are never closer than half the spacing, that a base or capital is either whole and wholly under the floor above or not there at all, that no pillar or base block has air under it, that every capital block meets a full ceiling block (or a matching cut), and that every plinth and capital block sits beside a pillar shaft and slopes only when ArchitectureCraft shapes are on. They check that every upper-floor room is a usable size, and that every ceiling chamfer is solid against its wall and open away from it. They also walk a virtual player from the ground floor (walking, stepping, short drops and ladders) to confirm every room on every floor, and the basement, can be reached. With service floors, they check that each crawl space is closed round its edge, clear to its set height, reachable by its ladder, lit, that from outside it shows the building's own wall, pillar and bar blocks, and that the stairs still join every floor. For each district style, at several sizes and floor counts, they check that every building has its own door and floor on every floor, that the outdoor ground is all paved, that light poles stand only on curbs and along every curb, that every room on every floor can be walked to across the paving, and that nothing indoors or out is dark enough for mobs. They also check that the schematic has one tile entity per glowing or shaped block and that the block list is well formed.

### Rebuilding the ArchitectureCraft shapes

`docs/js/acmodels.js` holds the meshes of the shapes drawn from ArchitectureCraft's model files. To rebuild it, for example after a pack update:

```bash
git clone --depth 1 https://github.com/GTNewHorizons/ArchitectureCraft /tmp/ac
```

```bash
node tools/build_shapes.mjs /tmp/ac
```

The roof tile and roof corners have no model files (ArchitectureCraft draws them in code), so their geometry is written out in `docs/js/shapes.js`. A test checks that the solid shapes used by the layer view and the tests match the generated meshes.

### Rebuilding the block list

Rebuild it when you move to a new pack version. You need Python 3 with Pillow, and a JDK for `javap`, which reads Chisel's block variants from its class files.

```bash
pip install -r requirements.txt
```

```bash
python tools/build_catalog.py /path/to/gtnh/mods /path/to/minecraft-1.7.10-client.jar
```

The script writes names, ids and one average texture colour per block, copies the texture each colour came from into `docs/textures.png`, and rewrites the credits list under [Textures](#textures) from the jars those textures came from. For a different pack version, also replace `data/gtnh-2.9.2-blocks.txt` with that server's block registry.

## Credits

ArchitectureCraft's shape models and shape list come from [ArchitectureCraft](https://github.com/GTNewHorizons/ArchitectureCraft) by gcewing (MIT licence, © 2016 gcewing). The licence text is in `docs/js/acmodels.js`.

### Textures

**We don't own the block textures.** The 3D preview, layer view and block picker show textures taken from the GTNH 2.9.2 pack (`docs/textures.png`). They belong to Mojang Studios and to the authors of each mod below, and are used here only to show blocks as they look in game. All credit goes to them; follow each link for the source. If you are an author and want your textures removed, please open an issue.

<!-- texture-credits -->
- **Chisel** by tterrag, Drullkus, minecreatr (1180 textures): [github.com/GTNewHorizons/Chisel](https://github.com/GTNewHorizons/Chisel)
- **Ztones** by riciJak (551 textures): [github.com/GTNewHorizons/Ztones](https://github.com/GTNewHorizons/Ztones)
- **GregTech** by Gregorius Techneticies, Blood Asp (266 textures): [github.com/GTNewHorizons/GT5-Unofficial](https://github.com/GTNewHorizons/GT5-Unofficial)
- **Et Futurum Requiem** by ganymedes01, Roadhog360, embeddedt, jss2a98aj, makamys, KryptonCaptain (98 textures): [github.com/Roadhog360/Et-Futurum-Requiem](https://github.com/Roadhog360/Et-Futurum-Requiem)
- **Minecraft** by Mojang Studios (97 textures): [minecraft.net](https://www.minecraft.net/), used under the [Minecraft EULA](https://www.minecraft.net/en-us/eula) and [usage guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- **Botania** by Vazkii (68 textures): [www.botaniamod.net](http://www.botaniamod.net)
- **Witchery** by Emoniph (57 textures): [sites.google.com/site/witcherymod](http://sites.google.com/site/witcherymod/)
- **GalaxySpace** by BlesseNtumble, glowredman (43 textures): [www.minecraftforum.net/forums/mapping-and-modding-java-edition/minecraft-mods/2412548-1-12-2-1-7-10-galaxy-space-addon-for-galacticraft](https://www.minecraftforum.net/forums/mapping-and-modding-java-edition/minecraft-mods/2412548-1-12-2-1-7-10-galaxy-space-addon-for-galacticraft)
- **Malisis' Doors** by Ordinastie (41 textures): [github.com/Ordinastie/MalisisDoors](https://github.com/Ordinastie/MalisisDoors)
- **Biomes O' Plenty** by Adubbz, Amnet, Forstride, ted80 (36 textures): [www.minecraftforum.net/topic/1495041-](https://www.minecraftforum.net/topic/1495041-)
- **Pam's HarvestCraft** by Pamela Collins (35 textures): [minecraft.curseforge.com/members/MatrexsVigil/projects](http://minecraft.curseforge.com/members/MatrexsVigil/projects)
- **Extra Utilities** by RWTema (33 textures): [github.com/GTNewHorizons/ExtraUtilities](https://github.com/GTNewHorizons/ExtraUtilities)
- **OpenBlocks** by Mikee, NeverCast, boq, Lyqyd (32 textures): [openmods.info](http://openmods.info/)
- **Open Modular Turrets** by Poenjabiesous, UntouchedWagons, Keridos (31 textures): `OpenModularTurrets-2.4.8.jar`
- **Hardcore Ender Expansion** by Programmed by chylex | https://hee.chylex.com/authors (27 textures): [hee.chylex.com](https://hee.chylex.com)
- **Ender IO** by CrazyPants, tterrag (26 textures): [enderio.com](http://enderio.com)
- **Thaumcraft** by Azanor (25 textures): [www.minecraftforum.net/topic/2011841-thaumcraft](http://www.minecraftforum.net/topic/2011841-thaumcraft)
- **OpenComputers** by Florian 'Sangar' Nuecke, Johannes 'Lord Joda' Lohrer, Everyone who contributed to the mod on Github - thank you! (23 textures): [oc.cil.li](https://oc.cil.li/)
- **The Twilight Forest** by Benimatic (Ben Mazur) (22 textures): [www.minecraftforum.net/topic/561673-](http://www.minecraftforum.net/topic/561673-)
- **Natura** by mDiyo, Slime Knights (20 textures): [www.minecraftforum.net/topic/1753754-natura](https://www.minecraftforum.net/topic/1753754-natura/)
- **Galacticraft Core** by micdoodle8, radfast, fishtaco, SinTh0r4s, GTNH-Team (17 textures): [github.com/GTNewHorizons/Galacticraft](https://github.com/GTNewHorizons/Galacticraft)
- **Cooking For Blockheads** by BlayTheNinth, ZeroTheShinigami, GTNH Team (17 textures): [github.com/GTNewHorizons/CookingForBlockheads](https://github.com/GTNewHorizons/CookingForBlockheads)
- **Blood Arsenal** by Arcratus (16 textures): [github.com/GTNewHorizons/BloodArsenal](https://github.com/GTNewHorizons/BloodArsenal)
- **Draconic Evolution** by brandon3055 (16 textures): [www.brandon3055.com](http://www.brandon3055.com/)
- **RandomThings** by Lumien (15 textures): [minecraft.curseforge.com/mc-mods/59816-random-things](http://minecraft.curseforge.com/mc-mods/59816-random-things)
- **Forestry** by SirSengir (13 textures): [forestry.sengir.net](http://forestry.sengir.net/)
- **Railcraft** by CovertJaguar (12 textures): [railcraft.info](http://railcraft.info/)
- **Fether** by glowredman (12 textures): [github.com/GTNewHorizons/Nood](https://github.com/GTNewHorizons/Nood)
- **AE2 Fluid Crafting** by GlodBlock (11 textures): [github.com/GlodBlock/AE2FluidCraft-Rework](https://github.com/GlodBlock/AE2FluidCraft-Rework)
- **Thaumic Bases** by Modbder, KryptonCaptain (11 textures): `Thaumic-Based-1.9.22.jar`
- **Computronics** by asiekierka, Techokami, Vexatos (10 textures): `Computronics-1.9.13-GTNH.jar`
- **Binnie Core** by Binnie (9 textures): [minecraft.curseforge.com/mc-mods/223525-binnies-mods](http://minecraft.curseforge.com/mc-mods/223525-binnies-mods)
- **Tinkers Defense** by Sir Lance (9 textures): `tinkersdefense-1.3.5.jar`
- **SG Craft** by Greg Ewing (8 textures): [www.cosc.canterbury.ac.nz/greg.ewing/minecraft/mods/SGCraft](http://www.cosc.canterbury.ac.nz/greg.ewing/minecraft/mods/SGCraft/)
- **Steve's Carts 2** by Vswe (6 textures): `StevesCarts-2.3.15.jar`
- **OpenSecurity** by Michiyo (6 textures): `opensecurity-1.2.2-GTNH.jar`
- **Applied Energistics 2** by AlgorithmX2 (5 textures): [github.com/GTNewHorizons/Applied-Energistics-2-Unofficial](https://github.com/GTNewHorizons/Applied-Energistics-2-Unofficial)
- **Avaritia** by SpitefulFox, TTFTCUTS (5 textures): `Avaritia-1.100.jar`
- **Flood Lights** by Keridos (5 textures): [github.com/SinTh0r4s/MyMod](https://github.com/SinTh0r4s/MyMod)
- **Storage Drawers** by jaquadro (5 textures): [www.jaquadro.com](http://www.jaquadro.com/)
- **Thaumic Exploration** by Flaxbeard, GTNH Team, KryptonCaptain (5 textures): [github.com/KryptonCaptain/Thaumic_Exploration](https://github.com/KryptonCaptain/Thaumic_Exploration)
- **ThaumicHorizons** by Kentington (5 textures): `ThaumicHorizons-1.8.28.jar`
- **Forbidden Magic** by SpitefulFox (4 textures): [www.minecraftforum.net/topic/2305054-](http://www.minecraftforum.net/topic/2305054-/)
- **Electro-Magic Tools** by fewizz, TheSilentium, The GTNH Team, bartimaeusnek (3 textures): [www.minecraftforum.net/topic/2196652-](http://www.minecraftforum.net/topic/2196652-)
- **Magic Bees** by MysteriousAges (3 textures): [bit.ly/XFDvLY](http://bit.ly/XFDvLY)
- **Village Names** by AstroTibs (3 textures): [modrinth.com/mod/village-names](https://modrinth.com/mod/village-names)
- **LootGames** by Namikon, TimeConqueror (3 textures): `lootgames-2.2.14.jar`
- **Thaumic Insurgence** by Alastor (3 textures): [github.com/GTNewHorizons/thaumicinsurgence](https://github.com/GTNewHorizons/thaumicinsurgence)
- **Steve's Addons** by hilburn (2 textures): [github.com/hilburn/StevesAddons](https://github.com/hilburn/StevesAddons)
- **Tinkers Mechworks** by mDiyo, fuj1n, ProgWML6, Sunstrike, Pillbox (2 textures): `TMechworks-0.4.2.jar`
- **Thaumic Machina** by jcm2606, HuggableCreep (2 textures): `ThaumicMachina-0.2.6-GTNH.jar`
- **Adventure Backpack** by Darkona, runescapejon, Ugachaga (2 textures): [github.com/runescapejon/AdventureBackpack2/releases](https://github.com/runescapejon/AdventureBackpack2/releases)
- **BetterQuesting** by Funwayguy (2 textures): `BetterQuesting-3.8.94-GTNH.jar`
- **Crops NH** by C0bra5, GTNH Team (2 textures): [github.com/GTNewHorizons/CropsNH](https://github.com/GTNewHorizons/CropsNH)
- **OpenPrinter** by Michiyo (2 textures): `openprinter-0.3.1-GTNH.jar`
- **AFSU Mod** by xbony2 (1 texture): [github.com/GTNewHorizons/AFSU](https://github.com/GTNewHorizons/AFSU)
- **ArchitectureCraft** by Greg Ewing (1 texture): [www.cosc.canterbury.ac.nz/greg.ewing/minecraft/mods/ArchitectureCraft](http://www.cosc.canterbury.ac.nz/greg.ewing/minecraft/mods/ArchitectureCraft/)
- **Automagy** by Tuhljin (programming, art), Draanor (art) (1 texture): `Automagy-0.29.8-GTNH.jar`
- **BuildCraft** by SpaceToad, BuildCraft Team (1 texture): [www.mod-buildcraft.com](http://www.mod-buildcraft.com/)
- **Carpenter's Blocks** by Mineshopper (1 texture): [www.carpentersblocks.com](https://www.carpentersblocks.com/)
- **JABBA** by ProfMobius, Taelnia (1 texture): [mobiusstrip.eu/wiki/Jabba](http://mobiusstrip.eu/wiki/Jabba)
- **ForgeRelocation** by MrTJP (1 texture): `ForgeRelocation-0.3.8.jar`
- **Translocator** by ChickenBones (1 texture): [www.minecraftforum.net/topic/909223](http://www.minecraftforum.net/topic/909223)
- **Alchemical Grate** by TechnicianLP (1 texture): `alchgrate-1.3.2-GTNH.jar`
- **Amazing Trophies** by glowredman (1 texture): `amazingtrophies-1.4.10.jar`
- **Avaritiaddons** by WanionCane (1 texture): [minecraft.curseforge.com/projects/avaritiaddons](http://minecraft.curseforge.com/projects/avaritiaddons)
- **Catwalks Mod** by TheCodeWarrior (1 texture): `catwalks-2.4.2-GTNH.jar`
- **LittleTiles** (1 texture): `littletiles-1.6.67.jar`
- **BugTorch** by jss2a98aj (1 texture): [github.com/jss2a98aj/BugTorch](https://github.com/jss2a98aj/BugTorch)
- **NotEnoughEnergistics** by vfyjxf (1 texture): `NotEnoughEnergistics-1.8.0.jar`
- **Sleeping Bag** by npo6ka (1 texture): [github.com/GTNewHorizons/SleepingBags](https://github.com/GTNewHorizons/SleepingBags)
- **StructureLib** by glee8e (1 texture): `structurelib-1.4.47.jar`
<!-- /texture-credits -->

