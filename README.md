# Base Generator

A generator for an 88 × 88 futuristic lab base for **GregTech New Horizons 2.9.2**, built from code into a Schematica `.schematic`. It's laid out for a lush glow-berry cave at seed `-674259541823572031` (world type RWG2 Continents).

**Build sheet:** https://druidicdata.github.io/Base-Generator/ shows a layer-by-layer plan with world coordinates, renders, materials, site prep and light levels.
**Base planner:** https://druidicdata.github.io/Base-Generator/planner/ designs your own base in the browser and exports a schematic (see below).
**Schematic:** [`schematics/lush_cave_lab_base.schematic`](schematics/lush_cave_lab_base.schematic). Load it in Schematica and set the origin to **X −1238, Y 62, Z −974**.

![Exterior render](docs/exterior.png)

## The design

- Your cross floorplan at 1:1, made symmetric on all four sides: a 14×14 Core, four 14×30 halls and wings, four 13×13 corner labs, and plus-shaped atriums with glass roofs over open water.
- 14-block clear ceilings, 17 layers in all (Y 62–78), with an entrance at each of the four arm tips.
- Mostly Et Futurum concrete (white, gray, black), with a different accent colour per room (Core and links cyan; North blue, South red, West lime, East orange; NW purple, NE magenta, SE yellow, SW green; set in `ROOM_ACCENT` in `generator/build.py`), with Chisel laboratory tiles, Extra Utilities Thickened Glass and Et Futurum tinted glass.
- Lighting: pale Chisel Froglights (full cubes, light 15) in a 5-block floor grid, the ceiling and the link corridors. The wall bars are neonite in each room's colour, cut into a Square on the Architect's Sawbench and made to glow with the Architect's Glowbrush. That makes them `ArchitectureCraft:shapeSE` blocks with light 15, and their shape and colour are stored as tile entities in the schematic. In a test build every floor cell measured light 9 or more and the roof top 8 or more. The middle of wide rooms 6 to 9 blocks up is still dim, so light the tops of tall machines.

## Base planner

`docs/planner/` is a static page, so it needs no build step. In it you can:

- Choose a layout style (cross, ring, spine or grid), the overall footprint, the number of rooms, corridor and door widths, entrances and a seed. It then generates connected rooms and paths, with glass-roofed courtyards in any gaps.
- Set ceiling, corridor and doorway heights, the floor style, windows, pillars and light spacing. Auto-lighting adds floor lights until no floor block is at light 7 or less.
- Pick each role's block (walls, floor, accents, glass, lights, wall bars…) from about 6,300 GTNH 2.9.2 blocks, by search or group. You can also override the accent and name of each room.
- View it layer by layer with world coordinates, or in 3D with rotation and a cutaway. The page also shows light by height and a materials list.
- Export a `.schematic` (glowing blocks become ArchitectureCraft Square (Glow) tile entities), `/setblock` commands, a materials CSV, project files and a share link.

The block list `docs/planner/blocks.json` is built from the pack's mod jars. The script stores only names and average texture colours, never the textures themselves:

```bash
python tools/build_catalog.py /path/to/gtnh/mods /path/to/minecraft-1.7.10-client.jar
```

## Rebuilding after a change

```bash
pip install -r requirements.txt
```

```bash
python generator/make.py
```

That one command validates the palette, writes the schematic, and refreshes `docs/` (planner data, tiles and renders). Commit and push, and the planner updates.

| File | What it does |
|---|---|
| `generator/plan.py` | The 88×88 floorplan as cells: walls, floors, doorways, atriums. Checks symmetry. |
| `generator/build.py` | Turns the plan into blocks, layer by layer. The `P` table at the top picks the block for each role; the rules below place bands, windows, light bars and floor patterns. |
| `generator/export.py` | Writes the Schematica file (Alpha format with `SchematicaMapping`, so block ids remap to your world). Rejects names that aren't in `generator/data/gtnh-2.9.2-blocks.txt`. |
| `generator/render.py`, `tiles.py` | Isometric previews and the stylized tiles. |
| `generator/make.py` | Runs everything above. |
| `tools/` | Test-build tools for a GTNH server world: `testbuild.py` writes `setblock` commands for the console, `verify.py` reads the saved world back and reports mismatches and light levels, `mcw.py` reads region files. |

Easy edits are block choices (the `P` table), accent colors, light-bar spacing and window placement. The room layout and the 14-block height are written into the rules as fixed numbers, so resizing rooms means editing several lines.

**Lighting note:** the light comes from the Froglights and the glowbrushed neonite bars. Plain neonite and most "glowing" Chisel/Ztones blocks only look lit, and Ztones Flat Lamps are thin panels, not full blocks, so keep Froglights (or another full-cube light-15 block) as the light sources.

## Textures

The tiles in `docs/tex/` are stand-ins drawn in code. The real block textures belong to Mojang and the mod authors, so they aren't in this repo. To render with the real ones on your own machine:

```bash
python tools/extract_textures.py /path/to/GTNH/mods
```

```bash
python generator/make.py --textures tex-real
```

## Before you build in the world

Clear about 600 blocks first, because Schematica's printer won't replace natural blocks. The exact areas are on the planner page: the LootGames dungeon and mound in the Core, rock at the east arm tip, and some low ceiling at the north and west tips. Trim any glow-berry vines hanging below Y 79.
