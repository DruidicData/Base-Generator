# GTNH Base Planner

Design a base for **GregTech New Horizons 2.9** in your browser, then take it into the game as a schematic.

**[Open the planner](https://druidicdata.github.io/Base-Generator/)**: it runs entirely in your browser, with no install or account.

- Its blocks were read from GTNH 2.9.2, and all of them are in 2.9.3 too.
- Pick a size, a room count and a layout style. The planner lays out connected rooms, corridors and stairs.
- Choose any of about 12,400 blocks from the pack, or start from one of 25 themes.
- Add small detail in LittleTiles: lit lines, signs, doors that open, sculptures and monuments.
- It simulates lighting and checks that no floor is dark enough for mobs and that every room can be reached.
- Download a `.schematic` for Schematica or WorldEdit.
- Or plan inside the game with the optional [GTNH Base Planner mod](https://github.com/DruidicData/GTNH-Base-Planner). It has the same planner, and builds the base in your world.

## Quick start

1. **Pick a layout** (Plan): a style, a footprint and a room count. Or press **Randomize** for a base that's already checked.
2. **Add floors** (Floors) if you want more than one storey, a basement or overhangs.
3. **Choose blocks** (Blocks): a theme, then change any part you like.
4. **Check it** in the Layers, 3D and Free views. Dark spots are marked; turn on **Add floor lights at any dark spots** (Light) to fix them.
5. **Add detail** (Tiles) if you like: set **Fine detail** to **Match theme**. [Step by step, with pictures](GUIDE.md#step-by-step).
6. **Place and download** (Export): enter where the north-west corner goes in your world, pick a **Facing**, and download the `.schematic`.

**Copy share link** at the top of the page gives you one link that holds the whole plan. Your current plan is also saved in the browser between visits.

## Features at a glance

| Section | What you can do |
|---|---|
| **Plan** | 18 layouts, each shown as a picture: single buildings (Cross, Ring, Spine, Grid, Wizard towers, Pavilions, Factory, Castle, Pyramid, Tomb) and districts (Warehouse, Industrial, Factory campus, City, Village, Town, Suburb, Necropolis). Round, square or mixed rooms; domes and wizard spires. |
| **Floors** | 1 to 8 floors, each with its own plan if you like, joined by stairs. Optional atrium, overhangs on pillars, service basement and crawl-space service floors. Ceiling and doorway heights. |
| **Blocks** | Every part of the build has its own block; find blocks by name or by colour; a palette generator (one colour and a scheme give every part a block); gradients for walls, floors, ceilings, domes and spires; 25 themes; a colour per room; any block can glow. |
| **Details** | 24 floor designs, windows, courtyards with gardens and pools, battlements and roofs, chimneys, walkways and yards with tanks and silos, and ArchitectureCraft slopes: chamfered ceilings, neon trim, angled corners, 45° outside edges. |
| **Light** | Block-by-block light simulation, dark-spot markers and auto-lighting hidden in the floor, or a base with no light sources at all. |
| **Tiles** | Small detail in LittleTiles, picked by the theme or by you: thin lit lines, lanterns, room signs, patterns, stained glass, furniture, plants, 70 centrepieces, 72 monuments, glazed tunnels, a sign on the roof, and doors that open. Your own patterns, builds and 3D models too. Arched doorways and round columns in ArchitectureCraft shapes. |
| **Rooms** | Name, size, colours, floor design and centrepiece of each room, picked on a map. Change several at once. |
| **Randomize** | Random bases that pass every check. **Mirror** makes them symmetrical; padlocks keep the settings you like. |
| **Export** | `.schematic`, `/setblock` commands, materials CSV, project files and share links. Turn the build to face any way. |

**Every option, explained:** [GUIDE.md](GUIDE.md)

**Colours, palettes and gradients, step by step with pictures:** [COLOURS.md](COLOURS.md)

**What's new:** [CHANGELOG.md](CHANGELOG.md)

## Putting it in your world

The `.schematic` works in both Schematica and GTNH's WorldEdit.

> **Turning the build?** Choose **Facing** in the planner before downloading. Don't use Schematica's rotate: it moves ArchitectureCraft slopes without turning them, so they end up facing the wrong way. WorldEdit's rotate is fine.

**Schematica**
1. Put the file in your instance's `schematics` folder.
2. Load it and move it so its north-west corner sits on the coordinates you entered under **Placement**.
   - With a basement, the schematic's bottom is lower than the main floor. The planner tells you its Y.

**WorldEdit**
1. Put the file in `config/worldedit/schematics/`.
2. Stand where the north-west corner of the main floor goes.
3. Run `//schem load <name>`, then `//paste`. The main floor replaces the block under your feet.
   - `//paste` clears the terrain inside the building. Add `-a` to keep it.

**Slopes and glowing blocks:** these are ArchitectureCraft blocks, and each keeps its shape, material and direction in a tile entity.
- WorldEdit pastes them correctly.
- Schematica's survival printer may place the wrong shape, colour or direction, and can't place LittleTiles. A fork with an ArchitectureCraft-aware printer, [philipxjm/Schematica](https://github.com/philipxjm/Schematica/tree/microblock-printer) (branch `microblock-printer`), reads these fields, but its shape printing isn't tested in game yet.
- Otherwise place them by hand, use the setblock commands, or print in creative.
- If a slope faces the wrong way in game, please open an issue.

## For developers

<details>
<summary>Repository layout</summary>

| Path | What it is |
|---|---|
| `docs/` | The planner, served by GitHub Pages: plain HTML and JavaScript modules, no build step |
| `docs/index.html` | Page layout and styling |
| `docs/js/app.js` | Controls, block picker, palettes, saving and sharing |
| `docs/js/layout.js` | Floor-plan generator: rooms, corridors, doors, courtyards, entrances |
| `docs/js/plans.js` | The plan of every floor for a set of settings |
| `docs/js/build.js` | Turns a plan into blocks: stairs, atrium, slopes, pillars, lighting |
| `docs/js/colour.js` | Colour finder, gradient maker and palette generator: OKLab colours, nearest blocks, gradient steps, palettes |
| `docs/js/check.js` | Usability check used by Randomize and the tests |
| `docs/js/randomize.js` | Random settings for Randomize |
| `docs/js/shapes.js` | ArchitectureCraft shape ids and slope directions |
| `docs/js/hud.js` | The futuristic patterns, drawn as pictures several blocks wide |
| `docs/js/furniture.js` | Furniture along the walls, benches, window boxes and planters |
| `docs/js/patterns.js`, `drawing.js` | Patterns on ceilings; the pattern you draw yourself, as text and pixels |
| `docs/js/pieces.js`, `figures*.js` | The centrepieces: which there are, what suits which theme, and their shapes |
| `docs/js/monuments.js` | Monuments and the grand hall: where they stand, their bases, and what suits which theme |
| `docs/js/figures-grand*.js`, `grand-kit.js` | The monuments' sculptures, and the shapes they are drawn with |
| `docs/js/art-grid.js`, `bars.js`, `surround-art.js`, `feature-art.js` | Paints a sculpture into blocks of any size; slanted bars and trusses out of smooth slopes; the pylons, trains and sluice gates round the plot; a factory's captive star and accelerator rings. [SCULPTING.md](SCULPTING.md) lists what there is to build with |
| `docs/js/catwalks.js` | Catwalks: finds level runs, stairs and junctions through a hall, an atrium or the ground between houses, and what they look like in tiles |
| `docs/js/tunnels.js`, `rounds.js` | Glazed tunnels between pavilions; round plans made of ArchitectureCraft shapes |
| `docs/js/streets.js` | Tunnels in place of a district's streets |
| `docs/js/vaults.js` | Vaulted and glass ceilings over corridors |
| `docs/js/lanterns.js` | Wall and hanging lanterns for each kind of theme |
| `docs/js/themesets.js` | The fine detail that suits each theme (**Match the theme**) |
| `docs/js/crossings.js` | Round spaces where corridors cross |
| `docs/js/emblem.js`, `emblem-grand.js` | The GTNH emblem as a centrepiece and as a monument (CC BY-NC-SA 4.0, see Licence) |
| `docs/js/detailmenu.js`, `docs/img/details/` | The Tiles tab: the picture of a room, the lists of details and the gallery, with its pictures (made with `tools/detail-pictures/`) |
| `docs/js/choicemenu.js`, `docs/img/choices/` | The Details and Plan tabs: their pictures, lists and gallery (pictures made with `tools/detail-pictures/choices.html`) |
| `docs/js/menuform.js` | The Tiles, Details and Plan menus as data, for the in-game mod to draw |
| `docs/js/menukit.js` | What the two picture menus share |
| `docs/js/carving.js` | Carved detail in LittleTiles: room signs and their letters, floor borders, window frames, pillars, panels, railings, vents |
| `docs/js/carved.js` | The carved ArchitectureCraft pieces: arches, columns, the band round the roof edge |
| `docs/js/acmodels.js`, `accatalog.js`, `SHAPES.md` | ArchitectureCraft shape meshes (MIT licence) and the catalogue of every shape (generated) |
| `docs/js/turn.js` | Turns a build for the Facing option |
| `docs/js/render.js`, `free.js` | Layer, 3D and Free view drawing |
| `docs/js/schematic.js` | `.schematic` and setblock export |
| `docs/blocks.json`, `docs/textures.png` | Block list and textures (generated) |
| `tools/` | Scripts that build the block list, shape meshes and page stamp; `tools/blockdump/` is the mod that reads block data from the game |
| `tools/tiers.py`, `tools/recipedump/` | Works out the progression tier of each block from the pack's recipes; `recipedump` is the mod that reads them (see Block tiers) |
| `data/gtnh-2.9.2-game/` | Block data and textures read from the game (see Rebuilding the block list) |
| `data/gtnh-2.9.2-recipes/`, `data/tier-overrides.json` | Recipes, ores and machines read from the game, and the hand-written rules for what the recipes can't tell (see Block tiers) |
| `data/gtnh-2.9.2-blocks.txt` | Every block id registered on a GTNH 2.9.2 server |
| `tests/` | Tests for the generator, lighting and export |
| `CHECKS.md` | Every check and test, in plain language |
| `CHANGELOG.md` | Dated list of every update |

</details>

<details>
<summary>Running and testing</summary>

Run the planner locally (modules don't load from `file://`), then open http://localhost:8765/:

```bash
npm run serve
```

After changing anything in `docs/js` or `docs/index.html`, stamp the page so browsers don't use a cached copy (a test fails if you forget):

```bash
npm run stamp
```

Run the tests (Node 20 or newer):

```bash
npm test
```

The tests run on every push (GitHub Actions). They include a **ratchet**: twelve quality figures, such as slope seams and dark spots fixed by auto-lighting, measured over a fixed set of random bases, may not get worse than `tests/ratchet.json`. When one improves, lock it in:

```bash
npm run ratchet
```

For a deliberate trade-off, `npm run ratchet -- --accept` writes the baseline anyway; say why in the commit message.

[CHECKS.md](CHECKS.md) lists everything the tests and the in-app checks look at. A test keeps it complete: adding, renaming or removing a test, check or warning fails `npm test` until CHECKS.md describes it.

</details>

<details>
<summary>Rebuilding the ArchitectureCraft shapes</summary>

`docs/js/acmodels.js` holds the meshes drawn from ArchitectureCraft's model files. `docs/js/accatalog.js` and [SHAPES.md](SHAPES.md) list every shape. To rebuild all three, for example after a pack update:

```bash
git clone --depth 1 https://github.com/GTNewHorizons/ArchitectureCraft /tmp/ac
```

```bash
node tools/build_shapes.mjs /tmp/ac
```

The roof tile and roof corners have no model files, so their geometry is written out in `docs/js/shapes.js`. A test checks the shapes match the meshes.

</details>

<details>
<summary>Rebuilding the block list</summary>

For a new pack version. You need Python 3 with Pillow, and a JDK (for `javap`, which reads Chisel's variants).

```bash
pip install -r requirements.txt
```

```bash
python tools/build_catalog.py /path/to/gtnh/mods /path/to/minecraft-1.7.10-client.jar
```

This writes `docs/blocks.json` and `docs/textures.png`, and rewrites the texture credits below. The atlas holds each block's side texture; for the few ground blocks whose top looks nothing like their side (grass, mycelium, podzol, farmland, dirt path) `tools/top_tiles.py` adds the top as a texture of its own, listed in `blocks.json` under `tops`. `build_catalog.py` runs it; to redo only that step: `python tools/top_tiles.py /path/to/minecraft-1.7.10-client.jar /path/to/gtnh/mods/etfuturum-*.jar`. For a different pack version, also replace `data/gtnh-2.9.2-blocks.txt` with that server's block registry.

Most of what the list knows comes from the game itself, read from a running client: the texture on each side of every block variant, its name as the game shows it, whether it's a full block, see-through or a tile entity, its tint and its light. That dump is kept in `data/gtnh-2.9.2-game/`, so the step above doesn't need the game. To make a new one, for a new pack version:

1. Build the dump mod. It needs a JDK and Forge 1.7.10's universal jar (in the pack's `libraries` folder):

   ```bash
   tools/blockdump/build.sh /path/to/forge-1.7.10-10.13.4.1614-1.7.10-universal.jar
   ```

2. Put `tools/blockdump/blockdump.jar` in the client's `mods` folder and start the game with `DUMP_DIR` set to an empty folder. Once the main menu shows, the mod writes the dump there and a `DONE` file. It takes a few seconds. Then close the game and take the mod out again.
3. Copy the dump into the repository:

   ```bash
   gzip -9 -c "$DUMP_DIR/blocks.jsonl" > data/gtnh-2.9.2-game/blocks.jsonl.gz
   ```

   ```bash
   gzip -9 -c "$DUMP_DIR/sprites.jsonl" > data/gtnh-2.9.2-game/sprites.jsonl.gz
   ```

   ```bash
   cp "$DUMP_DIR/sprites.png" data/gtnh-2.9.2-game/sprites.png
   ```

4. Run `build_catalog.py` as above.

</details>

<details>
<summary>Block tiers</summary>

Each block in `docs/blocks.json` carries the earliest stage of the game (Stone Age, Steam, LV … UV, UHV+) at which it can be made, and a short note on how. `build_catalog.py` adds them last, by running `tools/tiers.py` on the recipe dump in `data/gtnh-2.9.2-recipes/`.

How the tier is found: an item's tier is the cheapest of its recipes, and a recipe's tier is the latest of its machine, its voltage and its ingredients, where each ingredient is again the cheapest way to get it. GregTech recipes up to 32 EU/t in a machine that has a steam version count as Steam; other electric recipes as their voltage, one tier lower in a multiblock. Ores come from the dimension they're found in, and things found in the world (stone, wood, plants, Nether and End blocks) from rules in `data/tier-overrides.json`. Magic mods have no voltage, so they're mapped to the GregTech tier at which they're usually reached: Thaumcraft, Botania and Witchery LV, their add-ons and bees MV, Blood Magic HV.

After UV hardly anything new is a building block: only 42 of about 2,800 (all GregTech casings, coils and glass), so UHV and later are one tier, **UHV+**.

Checked against the quest book: about 90% of the items that quests ask for come out at or before the quest's chapter. The ones that don't are mostly late machine parts and items whose recipes the dump can't read (the Tinkers' smeltery). About one block in six has no recipe the dump can read; it takes the tier of its other variants of the same name, or a guess by mod, and its note says so.

To make a new dump, for a new pack version:

1. Build the mod, as for the block dump:

   ```bash
   tools/recipedump/build.sh /path/to/forge-1.7.10-10.13.4.1614-1.7.10-universal.jar
   ```

2. Put `tools/recipedump/recipedump.jar` in the client's `mods` folder and start the game with `DUMP_DIR` set to an empty folder. Once the main menu shows, the mod writes the dump there and a `DONE` file. It takes two or three minutes, as it asks Not Enough Items for every recipe. Then close the game and take the mod out again.
3. Copy the dump into the repository:

   ```bash
   cp "$DUMP_DIR"/*.jsonl "$DUMP_DIR"/*.jsonl.gz data/gtnh-2.9.2-recipes/
   ```

4. Run `build_catalog.py` as above, or just the tier step, which rewrites the tiers in `docs/blocks.json`:

   ```bash
   python tools/tiers.py
   ```

To see why a block got its tier, write a report with the chain of recipes behind each one:

```bash
python tools/tiers.py --report tiers.txt --chains
```

If a tier is wrong, fix it in `data/tier-overrides.json`: `raw` for things found in the world, `rawMod` for a mod's fallback, `handlers` for NEI recipe pages to ignore or give a floor, and `force` to set an item outright.

</details>

## Licence

The planner's code is under the [MIT licence](LICENSE). It doesn't cover the block textures in `docs/textures.png` and `data/`, which belong to Mojang Studios and to each mod's authors (see Textures below), or ArchitectureCraft's shape models, which keep their own MIT licence.

**Two files are not under MIT:** `docs/js/emblem.js` and `docs/js/emblem-grand.js`, the GT New Horizons emblem as a centrepiece and as a monument, are adapted from the modpack's logo and so are under the logo's licence, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): credit it, don't sell it, and share changes under the same licence. The same goes for that emblem in the bases you build.

## Credits

The GTNH emblem is adapted from the logo in the [GT New Horizons modpack](https://github.com/GTNewHorizons/GT-New-Horizons-Modpack) by the GT New Horizons team (CC BY-NC-SA 4.0), redrawn in small blocks.

ArchitectureCraft's shape models and shape list come from [ArchitectureCraft](https://github.com/GTNewHorizons/ArchitectureCraft) by gcewing (MIT licence, © 2016 gcewing). The licence text is in `docs/js/acmodels.js`.

### Textures

**We don't own the block textures.** The 3D preview, layer view and block picker show textures taken from the GTNH 2.9.2 pack (`docs/textures.png`). They belong to Mojang Studios and to the authors of each mod below, and are used here only to show blocks as they look in game. All credit goes to them; follow each link for the source. If you are an author and want your textures removed, please open an issue.

<!-- texture-credits -->
- **Chisel** by tterrag, Drullkus, minecreatr (2613 textures): [github.com/GTNewHorizons/Chisel](https://github.com/GTNewHorizons/Chisel)
- **GregTech** by Gregorius Techneticies, Blood Asp (940 textures): [github.com/GTNewHorizons/GT5-Unofficial](https://github.com/GTNewHorizons/GT5-Unofficial)
- **Ztones** by riciJak (551 textures): [github.com/GTNewHorizons/Ztones](https://github.com/GTNewHorizons/Ztones)
- **Botania** by Vazkii (248 textures): [www.botaniamod.net](http://www.botaniamod.net)
- **Et Futurum Requiem** by ganymedes01, Roadhog360, embeddedt, jss2a98aj, makamys, KryptonCaptain (234 textures): [github.com/Roadhog360/Et-Futurum-Requiem](https://github.com/Roadhog360/Et-Futurum-Requiem)
- **Minecraft** by Mojang Studios (226 textures): [minecraft.net](https://www.minecraft.net/), used under the [Minecraft EULA](https://www.minecraft.net/en-us/eula) and [usage guidelines](https://www.minecraft.net/en-us/usage-guidelines)
- **Tinkers' Construct** by mDiyo, fuj1n, ProgWML6, Sunstrike, Pillbox, boni (214 textures): [www.minecraftforum.net/forums/mapping-and-modding/minecraft-mods/2218638-tinkers-construct](http://www.minecraftforum.net/forums/mapping-and-modding/minecraft-mods/2218638-tinkers-construct)
- **Biomes O' Plenty** by Adubbz, Amnet, Forstride, ted80 (211 textures): [www.minecraftforum.net/topic/1495041-](https://www.minecraftforum.net/topic/1495041-)
- **Pam's HarvestCraft** by Pamela Collins (187 textures): [minecraft.curseforge.com/members/MatrexsVigil/projects](http://minecraft.curseforge.com/members/MatrexsVigil/projects)
- **Railcraft** by CovertJaguar (168 textures): [railcraft.info](http://railcraft.info/)
- **Storage Drawers** by jaquadro (168 textures): [www.jaquadro.com](http://www.jaquadro.com/)
- **The Twilight Forest** by Benimatic (Ben Mazur) (144 textures): [www.minecraftforum.net/topic/561673-](http://www.minecraftforum.net/topic/561673-)
- **ModernMarkings** by jurrejelle (144 textures): [github.com/GTNewHorizons/ModernMarkings](https://github.com/GTNewHorizons/ModernMarkings)
- **Natura** by mDiyo, Slime Knights (137 textures): [www.minecraftforum.net/topic/1753754-natura](https://www.minecraftforum.net/topic/1753754-natura/)
- **IndustrialCraft 2** by Alblaka, Player, RichardG, Thunderdark, GregoriusT, alexthesax, Drashian, Elementalist, Feanturi, Lurch1985, SirusKing, tahu44, Aroma1997 (128 textures): [www.industrial-craft.net](http://www.industrial-craft.net)
- **GalaxySpace** by BlesseNtumble, glowredman (125 textures): [www.minecraftforum.net/forums/mapping-and-modding-java-edition/minecraft-mods/2412548-1-12-2-1-7-10-galaxy-space-addon-for-galacticraft](https://www.minecraftforum.net/forums/mapping-and-modding-java-edition/minecraft-mods/2412548-1-12-2-1-7-10-galaxy-space-addon-for-galacticraft)
- **Extra Utilities** by RWTema (121 textures): [github.com/GTNewHorizons/ExtraUtilities](https://github.com/GTNewHorizons/ExtraUtilities)
- **Galacticraft Core** by micdoodle8, radfast, fishtaco, SinTh0r4s, GTNH-Team (97 textures): [github.com/GTNewHorizons/Galacticraft](https://github.com/GTNewHorizons/Galacticraft)
- **Witchery** by Emoniph (97 textures): [sites.google.com/site/witcherymod](http://sites.google.com/site/witcherymod/)
- **Hardcore Ender Expansion** by Programmed by chylex | https://hee.chylex.com/authors (87 textures): [hee.chylex.com](https://hee.chylex.com)
- **Thaumcraft** by Azanor (78 textures): [www.minecraftforum.net/topic/2011841-thaumcraft](http://www.minecraftforum.net/topic/2011841-thaumcraft)
- **Forestry** by SirSengir (63 textures): [forestry.sengir.net](http://forestry.sengir.net/)
- **Thaumic Bases** by Modbder, KryptonCaptain (62 textures): `Thaumic-Based-1.9.22.jar`
- **Applied Energistics 2** by AlgorithmX2 (56 textures): [github.com/GTNewHorizons/Applied-Energistics-2-Unofficial](https://github.com/GTNewHorizons/Applied-Energistics-2-Unofficial)
- **ProjectRed Core** by MrTJP, ChickenBones (54 textures): [projectredwiki.com](http://projectredwiki.com)
- **GT: New Horizons** by DreamMasterXXL, Namikon (51 textures): `GTNewHorizonsCoreMod-2.9.106.jar`
- **Automagy** by Tuhljin (programming, art), Draanor (art) (49 textures): `Automagy-0.29.8-GTNH.jar`
- **Malisis' Doors** by Ordinastie (49 textures): [github.com/Ordinastie/MalisisDoors](https://github.com/Ordinastie/MalisisDoors)
- **Binnie Core** by Binnie (46 textures): [minecraft.curseforge.com/mc-mods/223525-binnies-mods](http://minecraft.curseforge.com/mc-mods/223525-binnies-mods)
- **Ender IO** by CrazyPants, tterrag (42 textures): [enderio.com](http://enderio.com)
- **ThaumicHorizons** by Kentington (42 textures): `ThaumicHorizons-1.8.28.jar`
- **BuildCraft** by SpaceToad, BuildCraft Team (37 textures): [www.mod-buildcraft.com](http://www.mod-buildcraft.com/)
- **Blood Magic: Alchemical Wizardry** by WayofTime (36 textures): [www.minecraftforum.net/topic/1899223-](http://www.minecraftforum.net/topic/1899223-)
- **Open Modular Turrets** by Poenjabiesous, UntouchedWagons, Keridos (35 textures): `OpenModularTurrets-2.4.8.jar`
- **OpenBlocks** by Mikee, NeverCast, boq, Lyqyd (34 textures): [openmods.info](http://openmods.info/)
- **Amun-Ra** by Pra (32 textures): [github.com/GTNewHorizons/amunra](https://github.com/GTNewHorizons/amunra)
- **OpenComputers** by Florian 'Sangar' Nuecke, Johannes 'Lord Joda' Lohrer, Everyone who contributed to the mod on Github - thank you! (26 textures): [oc.cil.li](https://oc.cil.li/)
- **Draconic Evolution** by brandon3055 (26 textures): [www.brandon3055.com](http://www.brandon3055.com/)
- **Blood Arsenal** by Arcratus (22 textures): [github.com/GTNewHorizons/BloodArsenal](https://github.com/GTNewHorizons/BloodArsenal)
- **Thaumic Tinkerer** by pixlepix, nekosune (21 textures): [minecraftforum.net/topic/1813058-](https://minecraftforum.net/topic/1813058-)
- **RandomThings** by Lumien (19 textures): [minecraft.curseforge.com/mc-mods/59816-random-things](http://minecraft.curseforge.com/mc-mods/59816-random-things)
- **Witching Gadgets** by BluSunrize, KryptonCaptain (17 textures): `WitchingGadgets-1.8.54-GTNH.jar`
- **Nuclear Control 2** by Shedar, xbony2, Zuxelus, DMF444 (16 textures): [forum.industrial-craft.net/index.php?page=Thread&threadID=5915](http://forum.industrial-craft.net/index.php?page=Thread&threadID=5915)
- **Cooking For Blockheads** by BlayTheNinth, ZeroTheShinigami, GTNH Team (16 textures): [github.com/GTNewHorizons/CookingForBlockheads](https://github.com/GTNewHorizons/CookingForBlockheads)
- **StructureLib** by glee8e (16 textures): `structurelib-1.4.47.jar`
- **Crops NH** by C0bra5, GTNH Team (15 textures): [github.com/GTNewHorizons/CropsNH](https://github.com/GTNewHorizons/CropsNH)
- **Catwalks Mod** by TheCodeWarrior (15 textures): `catwalks-2.4.2-GTNH.jar`
- **Computronics** by asiekierka, Techokami, Vexatos (15 textures): `Computronics-1.9.13-GTNH.jar`
- **Fether** by glowredman (15 textures): [github.com/GTNewHorizons/Nood](https://github.com/GTNewHorizons/Nood)
- **Electro-Magic Tools** by fewizz, TheSilentium, The GTNH Team, bartimaeusnek (14 textures): [www.minecraftforum.net/topic/2196652-](http://www.minecraftforum.net/topic/2196652-)
- **Steve's Carts 2** by Vswe (14 textures): `StevesCarts-2.3.15.jar`
- **LootGames** by Namikon, TimeConqueror (14 textures): `lootgames-2.2.14.jar`
- **Gendustry** by bdew (13 textures): [bdew.net/mods](https://bdew.net/mods/)
- **AE2 Fluid Crafting** by GlodBlock (12 textures): [github.com/GlodBlock/AE2FluidCraft-Rework](https://github.com/GlodBlock/AE2FluidCraft-Rework)
- **Forbidden Magic** by SpitefulFox (11 textures): [www.minecraftforum.net/topic/2305054-](http://www.minecraftforum.net/topic/2305054-/)
- **LittleTiles** (11 textures): `littletiles-1.6.67.jar`
- **Magic Bees** by MysteriousAges (10 textures): [bit.ly/XFDvLY](http://bit.ly/XFDvLY)
- **Steve's Factory Manager** by Vswe (10 textures): [github.com/GTNewHorizons/Steve-s-Factory-Manager](https://github.com/GTNewHorizons/Steve-s-Factory-Manager)
- **Iron Tanks** by Indemnity83 (10 textures): [github.com/indemnity83/irontank](https://github.com/indemnity83/irontank)
- **Avaritia** by SpitefulFox, TTFTCUTS (9 textures): `Avaritia-1.100.jar`
- **Iron Chests** by cpw (9 textures): [www.minecraftforum.net/topic/981855-](http://www.minecraftforum.net/topic/981855-)
- **OpenSecurity** by Michiyo (9 textures): `opensecurity-1.2.2-GTNH.jar`
- **Thaumic Energistics** by Nividica (7 textures): [minecraft.curseforge.com/projects/thaumic-energistics](http://minecraft.curseforge.com/projects/thaumic-energistics)
- **Tinkers Mechworks** by mDiyo, fuj1n, ProgWML6, Sunstrike, Pillbox (6 textures): `TMechworks-0.4.2.jar`
- **Tainted Magic** by John Yorke (yorkeMC) (6 textures): [www.curseforge.com/minecraft/mc-mods/tainted-magic](https://www.curseforge.com/minecraft/mc-mods/tainted-magic)
- **Tinkers Defense** by Sir Lance (6 textures): `tinkersdefense-1.3.5.jar`
- **Flood Lights** by Keridos (5 textures): [github.com/SinTh0r4s/MyMod](https://github.com/SinTh0r4s/MyMod)
- **Advanced Solar Panels 1.7.10 Edition** by SeNtiMeL, Icedfire, JarviceOne (5 textures): [forum.industrial-craft.net/index.php?page=Thread&threadID=3291](http://forum.industrial-craft.net/index.php?page=Thread&threadID=3291)
- **RemoteIO** by Dmillerw, Asynchronous, Slikrick (5 textures): [www.cyanidex.com](https://www.cyanidex.com)
- **Carpenter's Blocks** by Mineshopper (4 textures): [www.carpentersblocks.com](https://www.carpentersblocks.com/)
- **Compact Kinetic Wind and Water Generators** by PinkaLulan (4 textures): [www.youtube.com/user/lulan222](https://www.youtube.com/user/lulan222/)
- **Gadomancy** by makeo, HellFirePvP (4 textures): `gadomancy-1.5.20.jar`
- **Super Solar Panel** by SeNtiMeL, Icedfire (4 textures): [forum.industrial-craft.net/index.php?page=Thread&threadID=3291](http://forum.industrial-craft.net/index.php?page=Thread&threadID=3291)
- **Ender Zoo** by crazypants (3 textures): [www.enderio.com](https://www.enderio.com)
- **Thaumic Exploration** by Flaxbeard, GTNH Team, KryptonCaptain (3 textures): [github.com/KryptonCaptain/Thaumic_Exploration](https://github.com/KryptonCaptain/Thaumic_Exploration)
- **Thaumic Machina** by jcm2606, HuggableCreep (3 textures): `ThaumicMachina-0.2.6-GTNH.jar`
- **Village Names** by AstroTibs (3 textures): [modrinth.com/mod/village-names](https://modrinth.com/mod/village-names)
- **botanichorizons** by Combuster (3 textures): [github.com/combusterf/Botanic-horizons](https://github.com/combusterf/Botanic-horizons)
- **OpenPrinter** by Michiyo (3 textures): `openprinter-0.3.1-GTNH.jar`
- **Thaumic Insurgence** by Alastor (3 textures): [github.com/GTNewHorizons/thaumicinsurgence](https://github.com/GTNewHorizons/thaumicinsurgence)
- **ForgeRelocation** by MrTJP (2 textures): `ForgeRelocation-0.3.8.jar`
- **SG Craft** by Greg Ewing (2 textures): [www.cosc.canterbury.ac.nz/greg.ewing/minecraft/mods/SGCraft](http://www.cosc.canterbury.ac.nz/greg.ewing/minecraft/mods/SGCraft/)
- **Steve's Addons** by hilburn (2 textures): [github.com/hilburn/StevesAddons](https://github.com/hilburn/StevesAddons)
- **Adventure Backpack** by Darkona, runescapejon, Ugachaga (2 textures): [github.com/runescapejon/AdventureBackpack2/releases](https://github.com/runescapejon/AdventureBackpack2/releases)
- **BetterQuesting** by Funwayguy (2 textures): `BetterQuesting-3.8.94-GTNH.jar`
- **JABBA** by ProfMobius, Taelnia (1 texture): [mobiusstrip.eu/wiki/Jabba](http://mobiusstrip.eu/wiki/Jabba)
- **NotEnoughEnergistics** by vfyjxf (1 texture): `NotEnoughEnergistics-1.8.0.jar`
- **AFSU Mod** by xbony2 (1 texture): [github.com/GTNewHorizons/AFSU](https://github.com/GTNewHorizons/AFSU)
- **Logistics Pipes** by RS485, LP Team (1 texture): [www.minecraftforum.net/topic/1831791-](http://www.minecraftforum.net/topic/1831791-)
- **Alchemical Grate** by TechnicianLP (1 texture): `alchgrate-1.3.2-GTNH.jar`
- **Amazing Trophies** by glowredman (1 texture): `amazingtrophies-1.4.10.jar`
- **Avaritiaddons** by WanionCane (1 texture): [minecraft.curseforge.com/projects/avaritiaddons](http://minecraft.curseforge.com/projects/avaritiaddons)
- **OC Glasses** by marcin212, magik6000 (1 texture): [starchasers.pl/OpenGlasses](http://starchasers.pl/OpenGlasses/)
- **Sleeping Bag** by npo6ka (1 texture): [github.com/GTNewHorizons/SleepingBags](https://github.com/GTNewHorizons/SleepingBags)
- **Vending Machine** by cubefury (1 texture): [github.com/cubefury/VendingMachine](https://github.com/cubefury/VendingMachine)
<!-- /texture-credits -->

