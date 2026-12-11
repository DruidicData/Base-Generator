# GTNH Base Planner

Design a base for **GregTech New Horizons 2.9.2** in your browser, then take it into the game as a schematic.

**[Open the planner](https://druidicdata.github.io/Base-Generator/)**: it runs entirely in your browser, with no install or account.

- Pick a size, a room count and a layout style. The planner lays out connected rooms, corridors and stairs.
- Choose any of about 6,300 blocks from the pack, or start from one of 19 themes.
- It simulates lighting and checks that no floor is dark enough for mobs and that every room can be reached.
- Download a `.schematic` for Schematica or WorldEdit.

## Quick start

1. **Pick a layout** (section 1): a style, a footprint and a room count. Or press **Randomize** for a base that's already checked.
2. **Add floors** (section 2) if you want more than one storey, a basement or overhangs.
3. **Choose blocks** (section 4): a theme, then change any part you like.
4. **Check it** in the Layers, 3D and Free views. Dark spots are marked; turn on **Add floor lights at any dark spots** (section 7) to fix them.
5. **Place and download** (section 9): enter where the north-west corner goes in your world, pick a **Facing**, and download the `.schematic`.

**Copy share link** at the top of the page gives you one link that holds the whole plan. Your current plan is also saved in the browser between visits.

## Features at a glance

| Section | What you can do |
|---|---|
| **Layout** | 6 building styles (Cross, Ring, Spine, Grid, Wizard towers, Pavilions) and 6 districts (Warehouse, Industrial, City, Village, Town, Suburb). Round, square or mixed rooms; domes and wizard spires. |
| **Floors** | 1 to 8 floors, each with its own plan if you like, joined by stairs. Optional atrium, overhangs on pillars, service basement and crawl-space service floors. |
| **Heights and floors** | Ceiling and doorway heights, and 23 floor designs. |
| **Blocks** | Every part of the build has its own block; 19 themes; a colour per room; any block can glow. |
| **Angles** | ArchitectureCraft slopes: chamfered ceilings, neon trim, angled corners, 45° outside edges. |
| **Lighting** | Block-by-block light simulation, dark-spot markers and auto-lighting hidden in the floor, or a base with no light sources at all. |
| **Randomize** | Random bases that pass every check. **Mirror** makes them symmetrical; padlocks keep the settings you like. |
| **Export** | `.schematic`, `/setblock` commands, materials CSV, project files and share links. Turn the build to face any way. |

**Every option, explained:** [GUIDE.md](GUIDE.md)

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
- Stock Schematica's survival printer may place the wrong shape, colour or direction. A fork with an ArchitectureCraft-aware printer, [philipxjm/Schematica](https://github.com/philipxjm/Schematica/tree/microblock-printer) (branch `microblock-printer`), reads these fields, but its shape printing isn't tested in game yet.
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
| `docs/js/check.js` | Usability check used by Randomize and the tests |
| `docs/js/randomize.js` | Random settings for Randomize |
| `docs/js/shapes.js` | ArchitectureCraft shape ids and slope directions |
| `docs/js/acmodels.js` | ArchitectureCraft shape meshes (generated, MIT licence) |
| `docs/js/turn.js` | Turns a build for the Facing option |
| `docs/js/render.js`, `free.js` | Layer, 3D and Free view drawing |
| `docs/js/schematic.js` | `.schematic` and setblock export |
| `docs/blocks.json`, `docs/textures.png` | Block list and textures (generated) |
| `tools/` | Scripts that build the block list, shape meshes and page stamp |
| `data/gtnh-2.9.2-blocks.txt` | Every block id registered on a GTNH 2.9.2 server |
| `tests/` | Tests for the generator, lighting and export |
| `CHECKS.md` | Every check and test, in plain language |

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

The tests run on every push (GitHub Actions). They include a **ratchet**: six quality figures, such as slope seams and dark spots fixed by auto-lighting, measured over a fixed set of random bases, may not get worse than `tests/ratchet.json`. When one improves, lock it in:

```bash
npm run ratchet
```

For a deliberate trade-off, `npm run ratchet -- --accept` writes the baseline anyway; say why in the commit message.

[CHECKS.md](CHECKS.md) lists everything the tests and the in-app checks look at. A test keeps it complete: adding, renaming or removing a test, check or warning fails `npm test` until CHECKS.md describes it.

</details>

<details>
<summary>Rebuilding the ArchitectureCraft shapes</summary>

`docs/js/acmodels.js` holds the meshes drawn from ArchitectureCraft's model files. To rebuild it, for example after a pack update:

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

This writes `docs/blocks.json` and `docs/textures.png`, and rewrites the texture credits below. For a different pack version, also replace `data/gtnh-2.9.2-blocks.txt` with that server's block registry.

</details>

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

