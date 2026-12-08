# GTNH Base Planner

A browser tool for designing bases in **GregTech New Horizons 2.9.2** and exporting them as Schematica schematics. You choose the size, number of rooms and layout style. It generates connected rooms and corridors, lets you choose every block from the pack, checks the lighting, and gives you a `.schematic` to load in game.

**Open it:** https://druidicdata.github.io/Base-Generator/

It runs entirely in the browser, with no server, account or install.

## What it does

**Settings panel**
The sidebar runs in the order you would decide things: 1 Layout, 2 Floors, 3 Ceiling heights, 4 Basement, 5 Blocks, 6 Angles, 7 Details, 8 Lighting, 9 Rooms, 10 Placement and export. Each section header shows a short summary of its settings, so you can see them with the section closed. Options that don't apply are hidden: for example, the hallway settings only appear for Pavilions, and the atrium and overhang only with two or more floors.

**Light and dark mode**
The Auto / Light / Dark switch at the top of the page picks the colour theme. Auto follows your device's setting. Your choice is kept in this browser; it isn't saved with plans or share links.

**Randomize**
The Randomize button at the top of the panel picks random values for every setting: style, footprint, rooms, corridors, floors, atrium, overhang, heights, basement, details, lighting, slopes and block preset. Values are picked within sensible ranges that fit together. For example, the room count suits the footprint, doorways are no wider than corridors, and the core is at least as tall as the rooms. Each candidate is then built and checked (`docs/js/check.js`), and it is rejected if any of these is true:
- a room cannot be reached;
- a room is too small to use, or a floor has no rooms;
- a floor is reached only by ladder;
- the build has any other warning;
- a floor spot is dark enough for mobs to spawn;
- the build doesn't fit between Y 1 and Y 255 at your placement.

It tries up to 15 candidates and keeps the first one that passes; about nine in ten pass. **Undo** goes back to your earlier settings, up to 20 steps.

**Locks:** every setting Randomize changes has a padlock beside it. A locked setting keeps its value, and the random picks around it are made to fit it. For example, a locked doorway width gets corridors at least as wide, a locked core height gets rooms no taller, and a locked atrium gets enough floors. Some settings lock together with others:
- the floor count locks the per-floor plans with it;
- the block preset locks every block choice;
- the per-room colour switch locks room names and colours.

The padlock in a section header locks or unlocks the whole section; it shows an outline when only part of the section is locked. Locks are saved with the plan. Undo doesn't change them.

**Layout**
- Four styles:
  - **Cross:** a central hub with four arms and corner rooms.
  - **Ring:** a core inside a ring corridor, with rooms around the outside.
  - **Spine:** rooms off a main corridor.
  - **Grid:** a block of rooms on crossing corridors.
  - **Pavilions:** separate room blocks with open ground between them, joined by hallways whose length you set. The core sits in the middle. The hallways branch out from it without forming loops, so the ground between the blocks always opens to the outside rather than becoming an enclosed courtyard. Upper floors repeat the same blocks by default, so each block rises as a tower. The hallways are glass skybridges: glass side walls and a glass roof between solid corner posts, with lights set into the roof. A switch turns them back into ordinary hallways. With **floating bridges** (two or more floors), the ground floor has no hallways: each pavilion stands on its own with its own outside door and its own stairs up, and the bridges join them on the upper floors with nothing beneath.
- Settings: footprint (width × length), room count, hallway length (Pavilions), a core room or open courtyard at the centre, corridor width, doorway width (every doorway into a room or the core; corridors that meet stay open full width), which sides get entrances, and a seed. Shuffle the seed for a new variation. The same seed always gives the same plan.
- **Room shape:** rectangular, circular, a mix (about half the rooms, and always the core), or a circular core only. A circular room is the largest circle that fits its space. A room longer than it is wide becomes a stadium: straight sides with round ends. Each doorway keeps a straight passage through to the round part. The cut-off corners become outside space, or courtyards where they are enclosed. Stairs in a round room can stand clear of the wall, with a railing on both sides. Rooms are made round only if their floor is a whole rectangle at least 7 blocks wide; upper-floor rooms clipped by the floor below keep the outline they were given.
- **Roofs of circular rooms:** flat, or a dome. A dome is a hemisphere (a barrel vault with round ends over a stadium) built from the ceiling block. It has a glass oculus at the crown and lights on the light grid, and it's at most 20 blocks tall. Domes only go on round rooms with nothing built above them; round rooms under an upper floor keep a flat ceiling.
- Rooms are sized symmetrically and doors go where rooms share a wall. Leftover gaps become courtyards, either glass-roofed or open. The generator checks that every room can be reached and warns you if one can't.

**Floors**
- 1 to 8 floors. Each floor above the ground can have its own plan, with its own style, room count and variation, or repeat the floor below. Outside doors are only on the ground floor; on the floors above they become wall.
- An upper floor is fitted over the floor below it. Where it is smaller, the floor below gets a roof terrace with a parapet.
- Upper-floor rooms stay a usable size. Rooms cut short by the floor's edge grow into the space left over. Slivers are dropped, and any room without a 4 × 4 square of floor, or smaller than 20 blocks, joins the neighbour it shares the most wall with. If clipping cuts a corridor, doorways rejoin the pieces.
- **Overhangs (optional):** upper floors may reach up to 6 blocks past the floor below, measured from the ground floor's outline. Pillars carry every overhang to the ground: under its outer corners, every few blocks along its outer walls, and in a grid under wider spans. No unsupported part is more than a few blocks from a pillar.
- **Atrium (optional):** an open octagonal well over the core (or the largest room), rising through as many floors as you choose. On each floor it passes, a 3-wide gallery runs around it with a glowing edge and a railing. A skylight covers the top. Stairs never open onto the well's edge.
- The floors below the top share one clear height that you set. The top floor uses the room, core and corridor heights, so the roofline still steps.
- Each floor connects to the next by at least one two-wide staircase along a room wall. It goes where the room below and the floor above both have open floor, in the core or the largest room with space.
- If no spot fits, the planner tries other variations of the upper floor's plan. If none of them fits either, a ladder joins the two floors, with a railing around the opening, and the page tells you.
  - Every flight gets its own stairwell, so stairs never stack into each other.
  - A railing runs along the open side of each flight, one block above every step. Above, every walkable edge of the opening is railed, and no doorway may open onto it.
  - The space under each flight is filled in.
- The tests check every floor for unguarded drops of two or more blocks.

**Shape and detail**
- Room, hub and corridor ceiling heights, plus doorway height.
- Floor style: an aisle pattern, a border or plain.
- Optional parts: windows, pillars, accent bands, roof parapet, lights in courtyard roofs.

**Angles (ArchitectureCraft)**
- The planner can use ArchitectureCraft slopes for the angled, chamfered look of late-game bases:
  - **Chamfered ceilings:** a slope hangs along the top of every wall, with the inside-corner piece in corners.
  - **Neon trim:** a glowing strip runs just under the chamfers, on the outside walls too.
  - **Angled room corners:** a full-height slope across each corner, so rooms read as octagons.
  - **Cut outside edges:** the top block of every outside wall is a slope in the wall's own column, level with the roof, so the edge runs at 45° from the wall face to the roof with no overhang. The building's outside corners are cut on the diagonal from the ground to the roof; the top of each cut corner is an ArchitectureCraft Bevelled Outer Corner (one block cuts three on the Sawbench). It stands on the cut and rises to a point, meeting both edge slopes face to face. Inside corners of the outline get a valley piece. Courtyard walls keep square edges so their glass roofs still meet them.
  - **Round pillars:** the supports under overhangs.
- Slopes and support pillars each have their own block, and each piece is turned to face the right way. Each option can be switched off, or you can turn ArchitectureCraft shapes off altogether.
- Light passes through slopes in the lighting simulation, as it does in game.

**Service basement (optional)**
- An open level under the whole building for cables, pipes and ducts. You set its clear height (2–16 blocks), and the main floor becomes its ceiling.
- Solid outer walls with lights set into them. Pillars stand only under the main floor's wall junctions, so long runs stay clear.
- Walkways (in the aisle block) run under the corridors, and lights sit on the same floor grid as upstairs. Auto-lighting covers the basement too.
- A two-wide staircase runs down from the ground floor, railed the same way as the stairs between floors. If no room can fit the stairs, the planner warns you, so you can add a ladder by hand.
- It has its own blocks for the floor, and the walls and pillars.

**Blocks**
- About 6,300 blocks from the pack: vanilla, Et Futurum, Chisel, Ztones, GregTech casings, Extra Utilities, AE2 and more. You can search them, filter them by group, or type any `id:meta`.
- Every part of the build has its own block: walls, base, pillars, skirting, accents, frames, floor, aisle, ceiling, lights, wall bars, glass and windows. Stairs, railings, slopes, neon trim and support pillars have their own blocks too. Stair blocks are turned to face the right way automatically.
- Four starting palettes: White lab, Neo lab (dark concrete with green neon), Dark industrial, and Stone and quartz.
- Each room can have its own accent colour and name.
- Any block can be made **glowing**. In game, cut it into a Square on the Architect's Sawbench, then use the Architect's Glowbrush on it. It then gives light 15 and keeps its look.

**Lighting**
- Light is simulated block by block, just as Minecraft spreads it.
- The layer view marks any floor block at light 7 or less, where mobs can spawn.
- Auto-lighting keeps adding floor lights at the darkest spots until none are left.
- A chart shows how well lit the air is at each height above the floor.

**Views and export**
- **Layers:** a top-down view of one layer at a time. Hover over a block to see its world coordinates.
- **3D:** an isometric view you can rotate and cut away by height.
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
3. Move it to your site. Under **Placement**, enter the north-west corner of the main floor. The layer view then shows real world coordinates, and the setblock commands go to the right place. With a basement, the schematic's bottom corner is lower than the main floor, and the planner tells you its Y.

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
| `docs/index.html` | Page layout and styling |
| `docs/js/layout.js` | Floor-plan generator: rooms, corridors, doors, courtyards, entrances |
| `docs/js/build.js` | Turns a plan into a 3D block model: stairs, atrium, slopes, support pillars; lighting simulation and auto-lighting |
| `docs/js/acmodels.js` | Meshes of the ArchitectureCraft shapes that have model files (round pillar, bevelled outer corner), generated from the mod under its MIT licence. Don't edit by hand. |
| `tools/build_shapes.mjs` | Builds `docs/js/acmodels.js` from an ArchitectureCraft checkout |
| `docs/js/shapes.js` | ArchitectureCraft shape ids, and the side and turn that point each slope the right way |
| `docs/js/render.js` | Layer and 3D drawing |
| `docs/js/schematic.js` | NBT writer, `.schematic` and setblock export |
| `docs/js/plans.js` | The plan of every floor for a set of settings; shared by the app and the tests |
| `docs/js/randomize.js` | Random settings for the Randomize button |
| `docs/js/check.js` | Usability check for a built base, used by Randomize and the tests |
| `docs/js/app.js` | Controls, block picker, palettes, randomizer, saving and sharing |
| `docs/blocks.json` | Block list for the picker. It is generated, so don't edit it by hand. |
| `tools/build_catalog.py` | Builds `docs/blocks.json` from the pack's mod jars |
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

The tests generate every style at several sizes. They check that every room is connected, and that after auto-lighting no floor block is at light 7 or less. With a basement at several heights, they check that the stairs go all the way down, that the main floor is unchanged apart from the stair opening, and that the basement is lit. With several floors, they check that a flight joins every pair of floors, that outside doors are only on the ground floor, that every floor is lit, and that nowhere indoors can you step off an edge and drop two or more blocks. With a different plan on each floor, they check that no floor overhangs the one below. With an atrium, they check that the well is open from the ground floor to a skylight, that every gallery edge is railed, and that every room stays reachable. With overhangs, they check that no part reaches more than 3 past the ground floor or sits far from a pillar, and that pillars reach the ground. They check that every upper-floor room is a usable size, and that every ceiling chamfer is solid against its wall and open away from it. They also walk a virtual player from the ground floor (walking, stepping, short drops and ladders) to confirm every room on every floor, and the basement, can be reached. They also check that the schematic has one tile entity per glowing or shaped block and that the block list is well formed.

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

The script writes names, ids and one average texture colour per block. It copies no textures, so the output is safe to publish. For a different pack version, also replace `data/gtnh-2.9.2-blocks.txt` with that server's block registry.

## Credits

ArchitectureCraft's shape models and shape list come from [ArchitectureCraft](https://github.com/GTNewHorizons/ArchitectureCraft) by gcewing (MIT licence, © 2016 gcewing). The licence text is in `docs/js/acmodels.js`.

