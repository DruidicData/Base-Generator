# Plan: fine detail with LittleTiles

Status: Phase 0 was tested in game on 22 and 23 December 2026, and its condition is met: WorldEdit pastes LittleTiles correctly (section 13). Phase 1 is built (section 14): tested in the planner and in game. **Forge microblocks were dropped on 23 December 2026** (section 11); what the plan says about them in sections 3 and 13 is kept as a record. The save formats were read from the mods' source code: LittleTiles 1.6.67 (the version in the pack), Forge Multipart 1.7.18 (also the pack's version) and WorldEdit for GTNH.

## 1. The goal

Bases today are built from whole blocks and about ten ArchitectureCraft shapes. This plan adds detail smaller than a block: mouldings, panelling, window tracery, inlaid floors, carved capitals and statues.

- **LittleTiles** is the main target: boxes on a grid of 16 to a block, several materials in one block space.
- **More ArchitectureCraft shapes** carry the curves that boxes can't and need no new file format.

Every option starts switched off, so old share links and project files build exactly as before.

## 2. The main design decision: carve in, don't stick on

A block space holding any detail is taken: a machine can't stand there. Skirting stuck to a wall would therefore cost a full block of floor along every wall, which matters in a machine hall.

So there are two kinds of detail:

| Kind | How | Where |
|---|---|---|
| **Carved in** (the default) | A block that is already part of the wall, floor, ceiling or pillar is replaced by a detailed one within the same block space | Anywhere, machine rooms included |
| **Standing out** | Detail is placed in an empty block space | Only outside faces, above head height in corridors, and room centrepieces. Never in a doorway, stair, machine pad or lift path |

Carving has limits, because a detailed block no longer counts as a full block:

- **Nothing may hang on it.** LittleTiles blocks report no solid sides, so ladders and torches would fall off. The pass skips any block with something attached.
- **Light can pass through it.** Lighting must treat it as see-through, and the dark-spot check must run after the detail is placed.
- **Walls stay closed.** A wall one block thick keeps a solid core at least 8/16 thick, so it can be carved up to 4/16 deep on each side.
- **Floors stay flat.** Inlays fill the block to the top, so nobody trips and machines sit flush. Whether mobs can spawn on them is checked in Phase 0.

## 3. Formats

### LittleTiles

Block `littletiles:BlockLittleTiles`, meta 0, with this tile entity:

```
id: "LittleTilesTileEntity", x, y, z
tilesCount: int
t0, t1, ...: {
  tID: "BlockTileBlock"
  bSize: 1
  bBox0minX, bBox0minY, bBox0minZ, bBox0maxX, bBox0maxY, bBox0maxZ: int, 0 to 16
  cVecx, cVecy, cVecz: int, the box's low corner
  block: registry name, meta: int
}
```

- `BlockTileColored` is the same with a `color`.
- Slopes and curves add `cutout...` fields to a box. There are 15 shape modes. Boxes come first; cut shapes are Phase 5.
- Usable materials are full blocks without a tile entity, plus glass and stained glass. That rules out our glowing ArchitectureCraft blocks, so glowing detail must use blocks that give light by themselves (section 5).
- A sample saved in game by Schematica is in SoulessRaven's fork of gtnh-blueprint. Its fields and number types match the ones above.

### Forge microblocks (dropped)

Block `ForgeMultipart:block`, with this tile entity:

```
id: "savedMultipart", x, y, z
parts: [ { id, material, shape: byte } ]     shape = size << 4 | slot
```

| Part | `id` | Sizes (eighths) | Slot |
|---|---|---|---|
| Panel | `mcr_face` | 1 to 7 | side, 0 to 5 |
| Hollow panel | `mcr_hllw` | 1 to 7 | side, 0 to 5 |
| Strip | `mcr_edge` | 1, 2, 4 | edge, 0 to 11 |
| Corner | `mcr_cnr` | 1, 2, 4 | corner, 0 to 7 |
| Centred post | `mcr_post` | 2, 4, 6 | axis, 0 to 2 |

- `material` is the registry name, plus `_meta` when meta is above 0. A few mods register their own names.
- **Only registered blocks work.** Forge Multipart has a list of allowed materials, and we don't have the pack's. `tools/blockdump` must be extended to dump it.
- Parts in one block space can't overlap, so the exporter must check that.

### Can it be placed?

You mostly use Build now and WorldEdit, so those come first. Schematica stays supported as far as it can go.

| Route | Microblocks | LittleTiles |
|---|---|---|
| WorldEdit `//paste` | **Works**, tested | **Works**, tested |
| Our mod's Build now | **Broken until fixed**: they load as placeholders until the chunk reloads | Should work; to confirm |
| Schematica hologram | Seen only as plain cyan volumes in the 1.12.8 test, but gtnh-blueprint's notes say they show; to check again in 1.12.9 | Not in 1.12.8: each block shows as an empty outlined cube. **Yes from 1.12.9**, seen in game (section 26) |
| Schematica printer | **Yes, from 1.12.9-GTNH** (13 December 2026), with ArchitectureCraft shapes too. Your instances have 1.12.8 | No |
| Matter Manipulator | philipxjm's `schematic-import` fork | No support found in that fork |
| By hand in survival | Cut with a saw | Recipe items: 1,000 blocks and 1,024 tiles each by default. Since LittleTiles 1.6.66 a recipe only places in creative |

### Existing projects to build on

| Project | What it already does | Licence | Use |
|---|---|---|---|
| [GTNH Schematica](https://github.com/GTNewHorizons/Schematica) 1.12.9 | Prints microblocks and ArchitectureCraft shapes | MIT | Update to it: **no Schematica fork of our own is needed for microblocks** |
| [SoulessRaven/gtnh-blueprint](https://github.com/SoulessRaven/gtnh-blueprint) | Writes LittleTiles schematics from Claude designs: boxes, slabs, panels, posts, rounded edges. Possibly where the pictures you saw came from | None | Reference only; compare our output with its rules |
| [obj2littletiles](https://github.com/OrderedSet86/obj2littletiles) | Places LittleTiles in the world with a command, in GTNH 2.9.1 and 2.9.2 | MIT | Its placing code can be reused, with credit |
| [GT-Miao-Blueprint](https://github.com/MIAOKATZE/GT-Miao-Blueprint) | A blueprint projector with survival building, whose captures include LittleTiles | AGPL-3.0 with extra terms | Reference only, or an optional companion |
| [Little Recipe Whitelist](https://github.com/Willshaper/Little-Recipe-Whitelist-NH) | Lets chosen players place LittleTiles recipes in survival | LGPL-3.0 | Optional on servers |

I found no Schematica version that prints LittleTiles. Its hologram draws them from 1.12.9 (section 26). That gap is ours to fill, in this order:

1. The schematic always holds the full detail, so WorldEdit and Build now place it.
2. The export notes say how many LittleTiles blocks Schematica will show as empty cubes.
3. A choice in Export: **Schematica version**, which swaps each LittleTiles block for the plain block.
4. Later (Phase 7): LittleTiles in the hologram, offered to GTNH's Schematica as a change to the main project rather than kept as a fork.

**The Build now fix** (GTNH-Base-Planner, `Builder.java`, `putTile`): for `savedMultipart`, call `MultipartHelper.createTileFromNBT` and then `sendDescPacket`, when Forge Multipart is installed. Undo uses the same function, so it restored existing microblocks as placeholders. The fix stays, for microblocks already in a world.

## 4. How it fits the code

A palette entry may carry a list of boxes:

```js
{ id, meta, label, ..., detail: [ { box: [x0, y0, z0, x1, y1, z1], id, meta, tile, color } ] }   // sixteenths
```

`vox` still holds palette indices. Identical detailed blocks share one entry, so memory stays close to today's.

| File | Change |
|---|---|
| `docs/js/detail.js` (new) | Box helpers, the detail patterns, merging boxes, the LittleTiles converter |
| `build.js` | A detail pass after every other building pass. About 40 places test `shape == null` to mean "a full block"; running last keeps them all correct |
| `pipeline.js` | Lighting runs after the detail pass, with detailed blocks see-through |
| `schematic.js` | The tile entity, and the same tags in the setblock list |
| `turn.js` | Turn the boxes a quarter at a time. This is exact, unlike shapes that need an orientation search |
| `free.js`, `render.js` | Draw boxes with a texture per box; both assume one texture per palette entry today. The layer view shows a cut at mid height, as slopes do |
| `parts.js` | Materials by volume: 4,096 tiles make one block. The stage needed includes the mod's tools |
| `settings.js`, `themes.js`, `randomize.js` | The new settings, their defaults and padlocks |
| `check.js`, `tests/`, `CHECKS.md` | Section 9 |
| `tools/core-bundle` | The mod gets the generator changes through the bundle; its GUI picks the settings up from `form()` |

## 5. Lighting with tiles

This is the first real use of the format, as a replacement for, or an addition to, the neon trim and the vertical light bars.

**How light works** (from their code, and confirmed in Phase 0)

- A LittleTiles block gives as much light as its brightest tile. One tile a sixteenth thick, cut from a block of light 15, lights the room as a full block does.
- Tiles cut from a light-giving block are drawn at full brightness, so they look lit.
- Light itself is white in the normal game. The colour comes from the texture.

**Which blocks**

| Block | Light | Use |
|---|---|---|
| `ExtraUtilities:color_lightgem` (Colored Glowstone) | 15 | **16 colours**, so each theme and room colour has a match |
| `chisel:glowstone`, `chisel:lantern`, `chisel:froglight` | 15 | Warm and patterned light |
| `Botania:seaLamp` | 15 | Cool white |
| `chisel:futuraCircuit`, `chisel:hexPlating` | 7 | Dim tech patterns, for panels |
| `chisel:neonite` (today's neon) | **0** | Gives no light alone; it glows today only through ArchitectureCraft's glowing square |

**The standard light line is a neonite tile with a lamp tile hidden behind it.** Tested in Phase 0:

- Neonite tiles are drawn at full brightness by themselves, even in a dark room, and are one flat colour. They give no light.
- The hidden lamp lights the room exactly as a full lamp block does.
- Lamps used as the visible line look worse. Colored Glowstone is mottled, so a thin slice of it is a row of grey or dark specks. Froglight and sea lantern are the cleanest lamps, for white panels.

Neonite's 16 colours run from 0 coral, 1 orange, 2 yellow and 3 cream, through 4 lime, 5 green, 6 teal and 7 blue, to 8, 9, 10 dark blues, 11, 12 purples, 13 magenta, 14 pink and 15 rose. **8 to 11 look unlit** and shouldn't be picked for lines. There is no bright cyan; 6 is the nearest.

**Tinting** works on blocks that the normal game draws (white quartz came out cyan), but not on Colored Glowstone, which kept its own colour. A tinted plain white block over a hidden lamp could therefore give any colour, bright cyan included. To test in Phase 1.

**The light details**

| Detail | What it is | Replaces or adds to |
|---|---|---|
| Thin neon line | A strip 1/16 to 3/16 high in a dark channel along the top of the wall | Neon trim |
| Slim light bar | A vertical line 1/16 to 3/16 wide set in the wall, with a frame either side | Vertical light bars |
| Double or stepped bar | Two or three thin lines side by side | Vertical light bars |
| Cove light | A strip hidden behind a lip under the ceiling | New |
| Floor edge line | A thin flush line along corridor and hall floors | Accent floor lines, floor lights |
| Ceiling slot | A long thin slot in the ceiling grid | Ceiling lights |
| Doorway and window outline | A lit line round the opening | New |
| Pillar edges | Lit lines down the corners or in the flutes | New |
| Stair edges | A lit line on the front of each step | New |
| Backlit panel | Dark grille or signs over a lit back plate | New; hieroglyphs, tech panels |
| Framed ceiling light | A white panel in a dark frame, plain or behind three or four slats, one block or 1 × 2 | Ceiling lights |
| Window head line | A coloured line under the lintel of each window, repeated on every floor | New, outside |
| Fascia line | One unbroken line along the lower edge of a roof, beam or canopy, between two dark bands | Neon trim, outside |
| Wall lantern | An amber light between two thin plates, on a pillar or beam | New; stone and wood themes |
| Hanging lantern | A lit core in a small frame on a thin rod, above head height | New; stone and wood themes |
| Lit floor ring | A curved channel of light with a border, round a centrepiece | New |
| Status lights | Two to four small cyan and amber marks on a panel or desk | New |

**Settings.** **Neon trim** and **Vertical light bars** each get a style: **Full blocks** (today's, the default), **Thin lines**, or **Both** (a full-block bar with thin lines beside it). **No light sources** turns the strips into plain tiles.

**Fewer light blocks.** Thin lines give the same light 15 as full bars, so **Add floor lights at any dark spots** should add no more floor lights than today. The ratchet's `autoLights` figure will show it.

**What the reference pictures show** (18 files, 22 December 2026; sizes are judged by eye)

| Pictures | Style | Taken from them |
|---|---|---|
| `2026-12-20_15.47.05`, `15.48.20`, `15.48.36` | White and black sci-fi hub | Framed and slatted ceiling lights, floor lines and markers, compass and orbit floors, direction boards, desks with screens, status lights, planters, ringed planet |
| `base`, `tunnels and base`, `Screenshot_20261221_151940` | White sci-fi outside | Window head lines, fascia lines, chamfered window frames, double pillars with a dark groove, roof vents, roof signs, glazed tunnels with round junctions |
| `details` | Dark industrial yard | Signs with a glowing border, tanks with lit bands and gauges, emblem in a ring |
| `2026-12-21_20.38.46` to `20.39.20` (five) | Norse halls | Wall and hanging lanterns, lit floor rings, carved pillar bands, knotwork frieze, raised lettering, banners, statues on plinths |
| `2026-12-21_20.38.25`, `image2` | Tower and garden | Arched windows with tracery, balustrades, curved planters, large flowers |
| `planets`, `image`, `image1`, `GTNH-compact` | Large sculptures | Orrery, black hole, mine, swirl disc: mostly beyond a planner, see section 12 |

Three habits run through the sci-fi pictures, and the patterns should follow them:

- **Light is thin and always framed by something dark.** Lines are about 1/16 to 3/16 wide, never a whole block. So the dark channel is part of the pattern, not an option.
- **One accent colour, a few places.** Cyan on black and white, with amber only for small marks.
- **White light does the lighting; colour only decorates.** Ceiling panels are white, lines are coloured.

The Norse halls do the same with amber light framed in copper or stone, so the light details are not only for sci-fi themes.

## 6. The other details

In the tables, **L** and **B** no longer matter: everything uses LittleTiles. (**B** marked what microblocks could also have done.)

### Carved into walls, floors and pillars

| Detail | What it is | For |
|---|---|---|
| Skirting and dado | A recessed line above the skirting course and at waist height | B, every theme |
| Panelling | Framed panels cut into plain walls | B, castles and halls |
| Fluted pillars | Grooves down each face | B, temples |
| Floor borders and inlays | A thick and a thin line round a room, with a square marker at each corner | L, every theme |
| Floor medallions | A picture several blocks wide at the middle of a hall: compass, orbits, rings | L, every theme |
| Frieze | A band of knotwork or key pattern between two thin mouldings at the top of the wall | L, castles and temples |
| Pillar bands | A carved band near the top and foot of a pillar, over a fluted shaft | L, temples and castles |
| Pillar groove | A dark groove down the middle of a pale pillar, so it reads as a pair | B, sci-fi |
| Hieroglyph panels | Rows of small signs from a set of about 20, picked from the seed | L, tombs |
| Brick courses and wear | Joints, chips and cracks, tied to **Decay** | L, ruins |
| Room signs | The room's name in pixel letters on a dark board beside or over its door, with a coloured tab | L, every theme |
| Floor words | A short word such as HUB, LIFT or UP in the floor, at the lift and stairs | L, sci-fi |

### Standing out

| Detail | What it is | For |
|---|---|---|
| Cornices | A stepped moulding under the roof edge, outside | B |
| Window frames and tracery | Sill, mullions, pointed heads or cut-off corners in the window's own block space | L; plain frames B |
| Direction board | A hanging or standing board at the entrance listing the rooms, with arrows | L, every theme |
| Building sign | Large letters in a frame with a glowing border, on the front or roof | L, every theme |
| Roof vents | Low slatted boxes in rows on flat roofs | B, sci-fi and industrial |
| Banners | A hanging cloth with a raised emblem, above head height | L, castles |
| Desk and screens | Drawers, keyboard and a screen with graphs, in the core or control room | L, sci-fi |
| Capitals and bases | Carved tops for the pillars that have a **Pillar base and capital** | L |
| Thin railings | Posts and a handrail, where the rail block goes today | B |
| Chains | Above head height only; hanging lanterns are in section 5 | L |
| Statues | Centrepieces from a small set of models: obelisk, jackal, knight, Necron-style figure, ringed planet, orrery; on a plinth with an optional lit floor ring | L |

### More ArchitectureCraft shapes

We use about 10 shapes; the mod has 106. Worth adding first: cornices, arches, balustrades and banisters, column capitals, and windows with glass. `tools/build_shapes.mjs` already turns the mod's model files into ours. The exporter also needs the second material (`Name2`, `Data2`), the sideways shift (`offsetX`) and, for shapes that join their neighbours, `Disconnected`.

## 7. Settings

A new **Fine detail** group:

| Setting | Choices | Starts at |
|---|---|---|
| Fine detail | Off, LittleTiles | Off |
| Amount | Focal points, Rooms and fronts, Everywhere | Focal points |
| Neon trim style, Light bar style | Full blocks, Thin lines, Both | Thin lines (they do nothing until Fine detail is on) |
| One tick box per detail in sections 5 and 6 | On, off | The theme's own set |
| Most tiles | A number | 500,000, from the stress test in game (section 18) |
| Richer ArchitectureCraft shapes | On, off (under **Use ArchitectureCraft slopes**) | Off |

Focal points are the entrance, the core room, tomb and throne rooms, and pillars in halls. When the limit is reached, whole details are left out, least important first, so no wall stops halfway. A note under the results says what was left out.

A new part, **Detail**, sets the block used for mouldings. Unset, it is the Door frames block.

## 8. Phases

Each phase ends in something usable.

- **Phase 0: proof in game.** The block dump gets the pack's list of microblock materials. A small script writes test schematics: every microblock part, LittleTiles boxes, mixed materials and glass, each beside a sign saying what it should be. **A light test:** strips of each light block, neonite with and without a hidden light, and a dark room lit by one thin line. A stress test of 1,000, 5,000 and 20,000 detailed blocks, plus one floor medallion and one lettered sign. You load them in GTNH-Visual-Lab with WorldEdit, and in Schematica 1.12.9. No planner changes. *Goes ahead only if WorldEdit pastes LittleTiles correctly.*
- **Phase 1: the plumbing and thin neon.** The `detail` palette entries, both exporters, turning, the views, materials, light and checks. The first details are the **thin neon line** and the **slim light bar**. In the mod: the Build now fix.
- **Phase 2: the rest of the lighting.** Framed ceiling lights, window head lines and fascia lines first, as the reference pictures lean on them most. Then double bars, cove lights, floor edge lines, ceiling slots, outlines, pillar and stair edges, wall and hanging lanterns. The limit and the Amount setting.
  - **Built, first part** (section 15): the trim line round corners, framed ceiling lights, window head lines, fascia lines.
  - **Built, second part** (section 16): double bars, cove lights, floor edge lines, ceiling slots, outlines, pillar and stair edges, wall and hanging lanterns, the limit and the Amount setting.
- **Phase 3: richer ArchitectureCraft shapes.** **Built** (section 17). Moved up from Phase 4, because they carry the curves that boxes can't: arches, columns and cornices, with lit lines in the blocks beside them. A shape and tiles can't share one block space.
- **Phase 4: carved and standing-out detail.** **Built** (section 18). Floor borders, room signs, pillar grooves and window frames first; then panelling, fluted pillars, friezes, pillar bands, roof vents, skirting, cornices, railings and capitals. Signs moved up from Phase 5, because lettering is in most of the reference pictures. They need a small pixel alphabet, which every later sign reuses.
- **Phase 5: showpieces.** Floor medallions and lit rings, direction boards, building signs, statues and planets, desks and screens with status lights, banners, hieroglyphs and backlit panels, brick wear, chains, LittleTiles slopes and curves.
  - **Built, first part** (section 19): floor medallions, screens, floor maps and room lists, building signs, hieroglyph panels. All level with the wall or floor.
  - **Built, second part** (section 20): statues and planets, desks, banners, chains, worn stone. LittleTiles slopes were left out: see Saved for later.
- **Phase 5B: more centrepieces.** Asked for on 24 December 2026, after the test in game. About 40 new designs in six batches: technology, planets, statues and animals, nature and water, gems and art, and pieces for each theme. The plan is section 21. Done on 24 December 2026 (section 23).
- **Phase 6: the planner's other settings.** Asked for on 24 December 2026. Go through every setting outside the Tiles tab (stairs and lifts, roofs and domes, castles, towers, tombs and pyramids, courtyards and fountains, streets and lamps, bridges, the basement and so on), list what little blocks could improve in each, and build what you pick. Waits until you say to start it.
- **Phase 6B: plant life.** Asked for on 24 December 2026: planters, little trees, vines, cactus and other small greenery (section 24). Built on 24 and 25 December 2026.
- **Phase 7: Schematica and survival.** LittleTiles in the hologram, and the mod building LittleTiles for a survival player from their inventory. Built (section 26).
- **Phase 8: a new Rooms tab.** Asked for on 25 December 2026. Built: a map or list with one editor (section 27).
- **Phase 9: courtyards you can use.** Asked for on 25 December 2026: small doors into the open spaces round the core, and decoration in them (section 28). Built on 25 December 2026.
- **From Saved for later: lights and signs** (section 29). Built on 25 December 2026.
- **From Saved for later: windows and arches** (section 30). Built on 25 December 2026.
- **From Saved for later: patterns** (section 31). Built on 25 December 2026.
- **From Saved for later: furniture and plants** (section 32). Built on 25 December 2026.
- **From Saved for later: big structures** (section 33). Built on 26 December 2026.
- **Corridors** (section 34). Ceilings built on 26 December 2026; round crossings next.

## 9. Tests

- **Round trip:** write each part and box, read the file back, compare.
- **Turning:** four quarter turns give the starting model; two agree with a half turn.
- **Unchanged plans:** with Fine detail off, the parity schematics are byte for byte the same.
- **Safety:** no detail in a doorway, stair, ladder or machine pad; nothing attached to a carved block; every carved wall keeps its core.
- **Light:** a thin line lights its room as the full bar does; **No light sources** leaves no light-giving tile.
- **Ratchet:** boxes per detailed block, and added floor lights with thin lines on.
- **In game:** the mod's autotest builds a detailed base, compares it, undoes it and compares again.

## 10. Risks

| Risk | What we do |
|---|---|
| **Lag.** Every detailed block is a tile entity, sent to each player and redrawn as custom geometry | Phase 0: 20,000 blocks still ran at 369 to 545 FPS, against 517 to 606 without, but in a small window, standing still, with shaders off. Measure again with shaders, in a real base; keep the limit and Focal points by default |
| **Pictures and lettering use many tiles.** The 9 x 9 compass in the Phase 0 test needs 1,509 boxes, up to 69 in one block space | Merge boxes by row; count boxes as well as blocks towards the limit; include a medallion and a sign in the Phase 0 stress test |
| **File size.** Roughly 200 to 250 bytes a tile before compression, so 20,000 blocks of 5 tiles is over 20 MB in memory | Merge boxes; measure; the limit |
| **Free view speed** | Reuse one mesh per palette entry; hide detail when zoomed out |
| **LittleTiles changes its format** | The version is noted with the exporter; the test schematics are kept to run again. Newer source already has changes to recipe items |
| **Some blocks can't be used** | Fall back to the plain block and say so in the notes |
| **Licences.** gtnh-blueprint and its forks have none; GT-Miao-Blueprint is AGPL | Use them as a reference for how things work and write our own code from the mods' formats |

## 11. Decisions

Answered on 22 December 2026:

- **Placing:** mostly Build now and WorldEdit. Schematica must still be supported, using existing GitHub projects before changing it ourselves (section 3).
- **Priority:** lit tiles as better lighting, replacing or joining the neon strips and light bars (section 5). Reference pictures received; what they show is in section 5.
- **ArchitectureCraft shapes:** earlier, where they help LittleTiles. They are now Phase 3.

Decided on 23 December 2026:

- **Forge microblocks are dropped.** They fit only about a third of the later details, have no slants and no proven coloured light, and only take blocks on Forge Multipart's list. What is lost is survival printing with Schematica 1.12.9.
- **Off `main`** until all the phases are complete, in the planner and the mod. The work is on the branch `claude/fine-detail` in both.

Assumed until you say otherwise:

- Detail is carved in by default, so rooms keep their floor space.

## 12. Saved for later

Nothing here is dropped. Options not picked for a phase are added to this list, and each moves out when it is built.

**The release waits for most of this list** (your choice, 25 December 2026). Until then the work stays on the branch. A trial release worked that day: the planner as 1.37.0, and the mod as 1.2.0 with the new core and test data, built and passed its engine tests on Java 8, 17, 21 and 25. Repeated on 27 December 2026 with everything since: the same result. The version is in three places: `package.json`, the page's footer and the top of CHANGELOG.md. The game test's rare stall that week was the test itself: it waited for the server of a paused game, or for JourneyMap, which waits for the disk the test makes slow. The mod never waits like that. **GTNH 2.9.3**, a fresh client and a fresh server with nothing but the mod added: the whole game test passes on both, and Place tiles on the client. All 12,543 blocks read from 2.9.2 are in 2.9.3 with the same shape and light; it adds six casings (`gregtech:gt.blockcasings14` 10 to 15), not in the planner's list yet.

- **Forge microblocks,** if survival printing becomes important. The working version is in this branch's history (commit `383e853`).
- **Another shape for the Rooms tab** (section 27): a window of its own with a large plan.

**Dropped by your choice, 27 December 2026:** balustrades in ArchitectureCraft shapes (the tile railings are better), slanted tiles on the statues (a new kind of tile in every view and exporter, for a curve that already reads as one), and Place tiles paying from a backpack (LittleTiles' own bag is enough).

## 13. Phase 0 results

Tested by Astra in GTNH-Visual-Lab, which says it is GTNH 2.9.1, with WorldEdit 1.0.2 and Schematica 1.12.8. The full report is in `tools/detailtest/results`, on this computer only.

| Question | Answer |
|---|---|
| Does WorldEdit paste LittleTiles? | **Yes.** Shapes, glass, lettering and the floor picture were right, and survived a reload |
| Does it paste microblocks? | **Yes.** No wrong shape was seen, and all 67 kept their data, though not each was checked by eye |
| Does a thin line light a room like a full block? | **Yes.** Lines 1/16 and 2/16 high and the full lamp all gave light 11 at the same spot; no light gave 1 |
| Neonite alone, and over a hidden lamp | Light 0, and 11 |
| Paste time for 20,000 blocks | 1.75 s; undo 0.6 s |

**Not settled yet**

- **The look and the frame rate with shaders on.** The instance normally runs Complementary Reimagined; the test had it off.
- **Schematica 1.12.9,** and our mod's Build now.
- **Undo after leaving and rejoining the world:** WorldEdit reported success, but the paste was still there. **Settled on 25 December 2026:** this is how WorldEdit works in single player, where leaving closes the world: its undo goes to the closed copy. On a game that keeps running (tried with a second player who left and came back) the undo works. The mod's README says so.

## 14. Phase 1: what was built

- `docs/js/detail.js`: detailed blocks, the export, turning and the faces the views draw. Lines are painted on a 16 × 16 × 16 grid and turned into as few boxes as possible (7 for a line on one side of a wall, 12 on both sides).
- **Thin neon line and slim light bar,** in LittleTiles: 2/16 wide, sunk 1/16, in a frame 2/16 wide each side, 4/16 deep, with the lamp behind. The bar runs up into the line.
- **Forge microblocks** were built too, first standing out from the wall and then level with it, and worked in game. They were then dropped (section 11).
- The walls are built plain, and the lines go in last. A wall block that something else was built into loses its line, and one with a ladder on it gets its full glowing block back.
- **Tried in game** in GTNH-Visual-Lab on 23 December 2026: LittleTiles, the flush microblocks and Build now with the fix all worked, with shaders on too: three small bases side by side, no missing textures seen, 158 FPS at the spot of the screenshot. **Not yet:** the commands export, and the frame rate in a large base.

## 15. Phase 2, first part: what was built

- **The trim line goes on round corners.** Corner pillars take the same line as the walls. An angled corner is built from slanted tiles, 5 or 6 of them, so it is as smooth as the slopes above and below it. LittleTiles saves such a tile as a "deformed box" with eight corners (`cutoutType` 12); the format was read from version 1.6.67's source. **Tried in game** on 23 December 2026, with shaders on: the slanted tiles load and line up with the slopes, inside a room and outside. The light on them is a slightly bluer green than on the straight walls beside them.
- **Framed ceiling lights,** plain or with two slats: a panel sunk 1/16 in a frame 2/16 wide, level on top. One block each; the 1 × 2 panels are saved for later.
- **Window head lines** and **fascia lines,** outside only, in the neon trim's block. The fascia line runs in the course on top of the wall, or right under the roof's 45° edge.
- **The wall's stripes run right up to a slim light bar** (your note, 23 December 2026). In the skirting and accent rows a bar is cut into that row's own block, not the wall's. Its frame goes on down through them: you picked that over leaving the frame out there, which changes too suddenly, and over stopping the bar above the stripes. The band at the top of the wall was already whole: bars stop below it.
- **Lines run into inside corners without a step** (your note, 23 December 2026). In game a small raised bit showed beside the angled piece, where a wall's sunken line came out level to meet it. It now comes out along a slant one sixteenth long, in the same plane as the angled piece; the square inside corners round a stepped gallery do the same. **Seen in game** on 25 December 2026, with shaders on, in angled room corners of three themes: no gap, no step. The angled piece takes the light a little differently, as the wall round it does. The stepped gallery's corners have not been looked at.
- **In-game tests are now saved for the end** (your choice, 23 December 2026), unless only the game can prove something. Not in the screenshots so far: framed ceiling lights, bars crossing the wall's stripes, lines joining round a stepped gallery, undo after Build now on slanted tiles, the commands export, a large base's frame rate, and Schematica 1.12.9.

## 16. Phase 2, second part: what was built

The code is in `docs/js/finelights.js`. It looks at the finished build, so it never has to guess what a wall or floor ended up as.

- **A tab of its own** (your choice, 23 December 2026): **Tiles**, with every Fine detail setting.
- **Lines round doorways and windows,** 2/16 wide in a frame, turning the corners. A window right under the trim line runs up into it.
- **Double slim bars, long ceiling slots** (3 blocks, along the room), **cove lights** (without chamfers only), **floor edge lines** in corridors and the core, **lines down free-standing pillars**.
- **Lit stair edges:** the steps are tiles cut from the full block with the stairs' texture. LittleTiles gives each tile its own collision box, by its source, so they are walked up like stairs (confirmed in game on 25 December 2026).
- **Lanterns:** amber froglight between two plates, or on a rod. Off at first.
- **Amount** starts at Everywhere, not Focal points as section 7 said, so that what you have seen and approved so far stays as it is.
- **The limit** starts at 20,000 blocks, the most tried in Phase 0.
- None of this part has been seen in game yet.

## 17. Phase 3: what was built

The code is in `docs/js/carved.js`. Like the lights, it changes single blocks of the finished build.

- **Settings:** a **Carved shapes** group in the Tiles tab: **Arched doorways**, **Free-standing pillars** and **Carved band round the roof edge**. All start off, and they work with or without LittleTiles.
- **17 new shapes** (numbers 20 to 28 and 61 to 68). Their models come from ArchitectureCraft 1.12.19, the version in the pack. None sticks out past its own block.
- **Arches** go in after the lit lines, so a doorway can have both.
- **Cornices became a carved band** set into the wall's top course: an architrave, or triglyphs and metopes. The mod's own cornice pieces are for the ends of sloping roofs, and stick out.
- **The 3D view** draws these pieces pixel by pixel with a depth test, as they are hollow in places.
- None of this has been seen in game yet.

## 18. Phase 4: what was built

The code is in `docs/js/carving.js`. It adds to the same list as the lights, after them, so a block with a light keeps it, and Amount and the limit cover both.

- **Settings:** a **Carved detail** group in the Tiles tab. All start off, so what you have approved so far stays as it is.
- **Room signs** use a pixel alphabet of 3 × 5 letters (capitals, digits and common marks), drawn double size when the name fits on 3 blocks. Since redrawn after the design sheets: boards with cut corners, a header bar, an emblem and circuit lines, two blocks high with large letters where there is space.
- **Floor borders,** **window frames** (plain, glazing bars, pointed tops) and **pillars** (groove, flutes, flutes with bands).
- **Wall panels,** **skirting lines,** **thin railings** and **roof vents.** The vents were first single blocks in rows; you found them too small and too many, so they are now units 3 to 6 blocks wide with fans, 1 to 4 to a roof.
- **The frieze became a Greek key** inlaid in the walls' accent bands. Knotwork is saved for later.
- **Cornices and capitals** were already built in Phase 3, in ArchitectureCraft shapes.
- Everything is cut in or level with the surface, except the railings (in place of the railing block) and the vents (on roofs).
- None of this has been seen in game yet.

### Tech patterns

Added after you called the key pattern lazy and sent six sheets of futuristic interface shapes (23 December 2026). `docs/js/hud.js` draws them as pictures in sixteenths of a block: lines at 45°, plates with cut corners, hatching, chevrons, gauges and rings.

- **One picture runs over several blocks:** up to 5 along an accent band, up to 4 wide and the full height on a wall panel, the whole height of a pillar, and a doorway's width and one block each side for a crest.
- **Colours:** the plates take the Door frames block, or the next part that stands out from the wall; the thin lines take the room's light bar block, with a hidden lamp.
- **Each room has its own design,** picked by its size and place, so mirrored rooms match.
- **How much of the walls:** the designs took up every wall and looked busy in large rooms. Now each is sized to its stretch of wall, with lines running out of it, and plain wall is left between. A setting has one on each wall, spread out, or the whole wall.
- **More designs** (the same day, from the two sheets you liked best): circuit lines with end nodes, passing lines, three-line buses and chips; 11 large and 6 small emblems; bar graphs; circuit boards in panels; circuit lines in floors. Some run one way: they start from the plot's outside, so mirrored plans still match.
- **Phase 5** can use the same rings for floor medallions and the same frames for building signs and screens.
- **Weight:** a 110 × 110 base with 3 floors and everything on has about 356,000 tiles (490,000 with the walls filled end to end), against about 89,000 with the lights alone. Phase 0 tested about 100,000, so the frame rate needs a test in game.
- **Stress test in game** (23 December 2026, GTNH-Visual-Lab, pasted with WorldEdit): one 110 × 110 base with 3 floors. No base: 200 to 220 FPS. No tiles: 200 to 210. 254,000 tiles: about 140. 874,000: 80 to 100. 1,211,000: 60 to 70 (57 to 98 in a video of a walk through it). Each paste took 5 to 10 seconds. Settings: render distance 8 (the whole base in range), Angelica with Complementary Reimagined r5.10 + Euphoria Patches (shadows to 128 blocks, detail 3), Distant Horizons on to 256 chunks, VSync off. The cost goes by tiles (0.7 to 0.9 ms a frame for each 100,000), not by blocks. So the limit now counts tiles, 500,000 to start with (it was 20,000 blocks).
- **Seen in that video and fixed:** lit lines that changed colour half way on walls between two rooms, wall lanterns hung over panels, and lone corners of floor lines between floor lights. **Kept as it is:** the lines in the light bars are sunk into the wall, so from a steep angle, as along a corridor, the bars look black. The sunken look is intentional (decided 24 December 2026).

- **Pillar carving on angled corners** (24 December 2026): each step of a cut-off corner is a pillar block, and all of them were carved, outside too. On one city plan that was 107,000 to 198,000 tiles, well over half of the total. Now such corners are plain outside and have one carved step inside, and tech strips are for the inside only.

- **Maps in small buildings** (24 December 2026): every one-room building had its own map of the whole site. Now only buildings with four rooms or more have one inside, of that building only. Layouts with roads, paths or open yards have map signs outside, at crossroads and turns, about a quarter of the plot apart.

## 19. Phase 5, first part: what was built

A **Showpieces** group in the Tiles tab, each off at first. `hud.js` draws the pictures and `carving.js` places them.

- **Floor medallions:** six designs, the same from all four sides, sized to the room. Their plates take the first dark or pale block that stands out from the floor and the stripes across it. A floor light one covers gives way to a hidden lamp.
- **Screens:** five designs (curve, text and bars, tanks, radar, reactor) in a frame of the room's accent. One a room, on its longest free wall; a room that mirrors itself has one on each side.
- **Maps and room lists:** the map is the real plan of that floor, turned to the way you look, with an amber square for where you stand. The arrows in the list point straight at the rooms, not along the way there.
- **Building sign:** letters 2 to 4 sixteenths a pixel, the largest that fit over the way in. The name is a new kind of setting, a text box, in the page and the mod.
- **Hieroglyphs:** 18 signs in columns, as a choice of wall panel.
- None of this has been seen in game yet.

## 20. Phase 5, second part: what was built

A **Standing pieces** group in the Tiles tab, each off at first. All in `standing.js`, placed after everything else, so nothing covers another detail.

- **Centrepieces:** ringed planet, orrery, obelisk, jackal on a shrine, knight and sentinel, or one that suits the theme. Each is a figure in the round, drawn once and scaled: 2 to 5 blocks across by the room's size and height, on a lit eight-sided plinth. In the core (the largest room, in a layout without one), or in every room big enough. Left out where stairs or anything else is in the middle, or there is no clear way round.
- **Desks:** 2 or 3 blocks wide, against a wall and clear of the doors: under the room's screen, or with two displays of their own.
- **Banners:** in the room's accent with a gold edge and one of three emblems, hung from the ceiling near both ends of the room.
- **Chains:** three by each corner. Banners and chains never come lower than 3 blocks above the floor.
- **Worn stone:** five sets of chips, 2 or 3 sixteenths deep, on about 1 in 14 or 1 in 6 of the walls' plain blocks.
- A centrepiece 3 blocks across takes 12 to 26 blocks and 300 to 1,350 tiles; the largest, a planet 5 across, 80 blocks and 3,400 tiles. Seen in game on 24 December 2026 in four test bases.

**Signs, after that test:** lists cut names off ("MAIN HAL"), the foot line on small signs ran into the last letter, glowstone letters could not be read, and large signs were small letters scaled up. Now `lettering.js` draws large letters from strokes at 10, 13, 16, 20 or 24 sixteenths, plain or with serifs by theme; lists choose a board their names fit on; and signs use plain froglight where the theme's light is patterned.

**Which way pieces look, after that test:** a statue looks at its room's main doorway: the one you come to first on foot from outside (upstairs, from the core or the corridors). Of doorways just as near, one that leads outside, then the widest. Planets and orreries have no front, so each is turned and tipped its own way. With "To suit the theme", neighbouring rooms take different pieces where the theme has more than one.

## 21. Phase 5B: more centrepieces

The six pieces made the rooms stand out, so this phase makes a large set of them. Built so far: the groundwork, batch 1, the terrariums (forest, desert, mushroom), the tiered fountain the GTNH emblem, batch 2 (space), batch 3 (statues and animals), batch 4 (nature and water), batch 5 (gems and art) and batch 6 (beam engine, sarcophagus, winged scarab, jungle idol, anchor, shell with a pearl). Batches 1, 2 and 4 were looked at in game and are good, but for the bonsai's foot and the lotus pond, fixed since; batches 3 and 5 were seen in a gallery of every piece and are good.

### 21.1 Groundwork, first

- **Families with variants.** A design may have two to four looks (a crystal cluster with 3, 5 or 7 points). Each room gets its own by its place, so a row of rooms is never the same thing repeated.
- **Choosing.** One list of 45 names is too long. The Centrepiece setting becomes: off, to suit the theme, a mix from one family (technology, space, statues, nature, art), or one piece by name, grouped. The Rooms tab gets a **Centrepiece** choice for a single room, so a room you name "Server room" can have the racks.
- **By a room's name.** With "To suit the theme", names with a clear meaning get a fitting piece: server or computer room, garden or greenhouse, library, vault, throne room, reactor.
- **Glass and water.** Terrariums, tanks and domes need see-through tiles. LittleTiles can cut glass, but our tile code only takes solid blocks so far: the views have to draw it, and the materials list has to count it. Water tiles have to be tried in game. If they don't work, light blue glass over a pale base stands in for water. Real water is out: it would run.
- **New blocks:** a few plain ones for leaves, wood, bark, soil, copper and gem colours, picked from what the pack has early on.
- **Limits.** At 3 blocks across, 5,000 tiles for a piece (raised from 1,700; the largest, a lava world or gas giant, has about 3,200) and 300 in one block. The heaviest block in the test bases has 275.

### 21.2 The designs

| Batch | Pieces |
|---|---|
| 1. Technology | Server racks (an island of four, with status lights and cables), holographic globe over a projector, reactor core in a containment ring, plasma ring (fusion), robot arm at work, tesla coil, satellite dish, rocket on its pad, energy crystal between clamps, quantum computer (a hanging gold chandelier) |
| 2. Space | Gas giant with storm bands, cratered moon, Earth-like world with seas and ice, cracked lava world, twin planets, black hole with its disc, small galaxy, armillary sphere, space station model |
| 3. Statues and animals | Dragon, lion, owl, wolf, phoenix, serpent, whale in a wave, griffin, wizard, astronaut, seated pharaoh, a sphinx, cat statue |
| 4. Nature and water | Terrariums (forest, desert, mushroom, reef) in a glass case or dome, tiered fountain, basin with a jet, bonsai, large flower, small tree with a bench round it, giant mushrooms, aquarium column |
| 5. Gems and art | Crystal cluster, geode cut open, floating shards, GTNH emblem, turning cubes, knot sculpture, gear sculpture, hourglass, open book, chess piece, giant ore sample |
| 6. For the themes | Whatever is still missing after batches 1 to 5, so each theme has at least four that suit it |

### 21.3 What suits which theme

| Themes | Pieces |
|---|---|
| White lab, Research lab, Neo lab, Utopia | Racks, globe, quantum computer, terrariums, robot arm, planets, bonsai |
| Space station | Planets, black hole, astronaut, rocket, station model, satellite dish |
| Industrial, Dark industrial, Warehouse, Deep bunker | Reactor, tesla coil, gears, robot arm, ore sample, racks |
| Steam era, Brass observatory | Armillary sphere, gears, orrery, hourglass, brass globe |
| Castle, Stone keep, Timber hall | Knight, dragon, lion, griffin, wolf, tiered fountain, chess piece, tree with a bench |
| Arcane sanctum, Alchemist's tower | Wizard, floating shards, open book, owl, crystal cluster, phoenix, giant mushrooms |
| Nether fortress, End city | Lava world, dragon, floating shards, black hole, energy crystal |
| Desert tomb, Tomb world, Jungle temple | Obelisk, jackal, sentinel, pharaoh, sphinx, cat, serpent, jungle terrarium |
| Tidecaller | Whale, reef tank, serpent, basin with a jet, aquarium column |
| Cityscape | Fountains, trees, abstract art, globe |

### 21.4 How it goes

1. Groundwork, with one trial piece of each new kind (glass, water, leaves). This one needs a short look in game, as the glass and water choices depend on it.
2. Batches 1 to 6 in that order. After each, cutaway pictures of every piece; what you don't like is redrawn or dropped before the next batch.
3. The theme lists, once enough pieces exist, and a check of every piece in every theme's colours.
4. One test base with all of them, for a look and the frame rate.

**The GTNH emblem** may be used. The pack's repository, logo included, is under CC BY-NC-SA 4.0: free to adapt with credit, not for sale, and what is made from it stays under the same licence. So the piece is a standing globe in a gold ring with six teeth and the N and H across it, after `config/txloader/load/mainmenu/textures/logo2.png`. It goes in a file of its own (`emblem.js`) headed with that licence and the credit, and the README's licence and credits sections in both repositories say that this file is not under MIT.

**Each piece has to:** stand on its plinth and keep a clear way round, look at the main doorway if it has a front, read well in every theme's colours, keep to the limits, and be mirrored on a mirrored plan. Tests check all of these but the look.

**What the groundwork found.** LittleTiles draws a glass tile with the block's own texture, see-through parts included, and leaves out the faces between tiles of the same glass, so panes have no seams. Settled in game: whole windows are Thickened Glass, and panes in window frames are Chisel's Borderless Glass, as an edge on every block of a small pane looks bad. Centrepieces have Botania's Managlass: **Chisel draws its connected glass itself**, so the cut edges between blocks, which LittleTiles leaves out, show up as lines inside a pane. Any glass for tiles should be one the game draws in the ordinary way (render type 0). Managlass shines, so without lights the pieces go back to the borderless one. The plasma ring is cut open with no glass at all, because a curved pane is all broken edges and streaks. Water is A of the trial. Water is light blue stained glass a sixteenth thick over light blue concrete. A tile of real water shows the moving texture and never flows (seen in game), so it can be used too. **A tile is drawn lit only if its own block gives light.** Neonite doesn't, so small lights are froglights in the colour nearest the room's. A tile that shines also lights the whole of its block, so neonite beside it is lit and keeps the room's colour. Leaves are moss and lime concrete, as real leaves take their colour from the biome.

### 21.5 Left for later

- Racks, terrariums and tanks **along walls**, as furniture rather than centrepieces. They fit after this phase, with the desks.
- More than one piece in very large rooms.
- Pieces outside on plazas. Courtyards are Phase 9 (section 28).
- Pieces that move. LittleTiles can't do that by itself.

### 21.6 Desks, banners and chains

Built after batch 6.

- **Fewer desks.** About one room in three has one (94 rooms in 100 did before): first rooms people work in, by name (office, control, lab, study), then the largest, never two next to each other.
- **Desks to suit the theme.** Tombs and temples have a scribe's table, castles and the like a writing desk with a book and candles, Arcane sanctum and Alchemist's tower the same with flasks, Steam era, Brass observatory and Warehouse a workbench. Only the others keep displays.
- **Banners and chains follow the theme,** not the room's centrepiece, to keep the behaviour simple. 16 signs; each theme has three or four for its banners, and three to five ends for its chains (lantern, bell, crystal, hook, cage, ball or a sign). Each room takes the next.

## 22. Phase 5C: stained glass

Built. Two settings under Carved detail: **Stained glass** (off, to suit the theme, or one of 13 designs) and **Glass colour** (mostly clear, or full colour).

- **Where:** in the outside windows, 2 sixteenths thick in the middle of the block, in the window frame if there is one and in a rim of lead if not. One picture over the whole window; a window that is no rectangle (cross slits) gets plain diamonds.
- **How it is drawn** (`stained.js`): each design says which piece of glass is where, and a line of lead runs wherever two pieces meet. Both halves are the same, so mirrored plans match and both sides look right. Windows along a wall take the next motif and colours.
- **Narrow windows** (1 wide, the most common) have one simple motif with long quiet pieces and coloured tips; wide ones a border and large motifs.
- **Glass:** 14 colours of Botany's Pigmented Glass, which is flat with no edge, dyed by LittleTiles (`BlockTileColored` with a `color`). GregTech's Tinted Industrial Glass, the first choice, has a denser rim that showed as lines at every block joint in game. The clear parts, and the clear panes of all window frames, are Ender IO's Quite Clear Glass (`EnderIO:blockFusedQuartz` 1): Chisel's Borderless Glass drew dashes. Ender IO draws its own frame round an ordinary tile, so these are saved as deformed boxes, which LittleTiles draws itself. Both seen in game on 24 December 2026: no lines, no frame.
- **Lines on statues:** smooth sandstone and copper have an edge on every block, seen in game as lines across the lion and the dragon's wings. Those two paints are now white concrete dyed by LittleTiles. Gold and iron blocks have an edge too, but are kept for their metal look, mostly in thin trim.
- **Tiles:** about 34 in a block and at most 98, about 11,000 in a base.

**Saved for later:** glass domes and roof lights with a pattern; a glass floor medallion lit from below; stained glass in courtyard windows; dyed tiles for more than glass.

## 23. Phase 6: the planner's other settings

Every setting outside the Tiles tab was gone through, and 855 random bases with Fine detail on were built to see which features are still plain blocks. The share is of those bases.

**Worth doing**, best first in each group. Tiles are from the mock-ups.

| Group | Feature today | With tiles | Seen in | Tiles |
|---|---|---|---|---|
| Outdoors | Street lamp: two blocks and a lamp | Lantern post for old themes, light blade for modern ones | 16%, about 64 lamps each | 20 to 50 each |
| Outdoors | Fountain: a column with a lamp on top | Two bowls with falling water | 4% | 600 each |
| Outdoors | Obelisk: a square column | Tapered, with signs down its faces and a gold tip | 10% | 540 each |
| Outdoors | Avenue statue: a column with a glowing head | A ram on a plinth, or a sign of the theme | necropolis plans | 240 each |
| Outdoors | Streets: flat blocks | Kerb stones, drains, thin road lines, a manhole here and there | city plans | about 10 a block, kerbs and lines only |
| Castles | Battlements: bare blocks | Capped merlons with arrow loops, a moulding below | castles, and roofs with battlements | 16 a block |
| Castles | Portcullis: bars or blocks | A grid with iron spikes, in grooves | castles | 130 each |
| Castles | Drawbridge: a deck, beams, chains of blocks | Planks with nails, and chains made of links | castles with a moat | not drawn yet |
| Indoors | Lit niche: an empty hole with a lamp | An arched frame with an urn, bust or book, lit from behind | 11% | 105 each |
| Indoors | Sarcophagus: a chest of blocks | The carved one from the centrepieces | 4% | the centrepiece's |
| Indoors | Glass roofs and dome tops: plain glass | Thin ribs, with stained glass as a choice | not counted | not drawn yet |

**Left alone, and why:**

- Ladders: they must stay climbable.
- Doors and gates' openings: walked through.
- Stairs and railings: done in Phases 2 and 3. Spiral, tomb and pyramid stairs stay under Saved for later.
- Spires, domes and pyramid faces: large surfaces already smooth with ArchitectureCraft; tiles there would cost a lot and show little.
- Lawns, pools and canals: nothing to carve. Footbridges could take the drawbridge's planks.
- The basement, service floors and machine pads: working space.

**How it goes.** One setting for each group, off at first, in the Tiles tab. The kind follows the theme, as banners and chains do. A feature stands in the same blocks as today, so plans and light levels stay the same: a lamp keeps its light, or gets a hidden one.

**Built on 24 December 2026**, all three groups, in `docs/js/features.js`: `outsideTiles`, `castleTiles` and `insideTiles`. The build notes where it puts each plain feature, and the tiles take its place at the end. What differs from the list above:

- Statues and obelisks are cut from one flat colour, as a patterned block hides the carving. Their signs are blue on sand and gold on dark stone.
- The ram holds the sun between its horns, so its light stays where it was. It is the only avenue statue so far.
- Road lines, drains and manholes are for modern themes; old ones have kerbs only.
- Footbridges got railings and boards too.
- A glass roof up to 24 blocks across has a stained glass picture when the windows have one; a larger one has ribs and clear panes.

**Fixed on 25 December 2026:** with "No light sources at all" on, lines and light bars in tiles still gave light in the themes whose bar block shines by itself: Stone keep, Castle, Nether fortress, Steam era and Deep bunker. They are now cut from the plain paint nearest in colour, and a test builds every theme to check that nothing gives light.

## 24. Phase 6B: plant life

Asked for on 24 December 2026, for after Phase 6. The first ideas were:

- **Planters and pots:** window boxes, long planters along walls and railings, urns beside doors, tall pots in rooms.
- **Little trees:** a potted tree, a clipped cone or ball, a small palm, a cherry in blossom, a bare one for the Nether and the End.
- **Vines and hanging plants:** ivy on walls and round arches, hanging baskets, moss in the joints of worn stone, roots from the ceilings of tombs.
- **Dry and strange plants:** cactus, succulents and dead bushes for deserts; mushrooms, crystal flowers and chorus stems for magic, Nether and End themes; tanks of seedlings under a lamp for labs.
- **Other bits:** flower beds and hedges along paths, reeds and lily pads in pools and canals, grass tufts by kerbs, fallen leaves.

They should suit the theme, stand clear of doors and machine floor, and come in enough shapes that no two side by side match. Planters and hanging gardens under Saved for later belong here.

**Built, 25 December 2026** (`docs/js/plants.js`), all three groups of the mock-ups, each with its own setting in the Tiles tab, off at first:

- **Potted plants and little trees:** in the corners of about two rooms in three and all four of the core, and a pair either side of the ways in. Tanks of seedlings in labs and factories.
- **Climbing and hanging plants:** ivy 1 to 3 blocks wide, between the light bars; wisteria round every other way in; baskets in rooms with no pots; roots in the ceilings of tombs and the Nether.
- **Flower beds, grass and pool plants:** beds and hedges along paths and walls, tufts, ferns, cactus, mushrooms or crystal flowers, reeds and lily pads.

The snake plant of the mock-ups was dropped: its leaves are too narrow to read at this size. An aloe took its place. Not built, for later: window boxes, long planters along railings, moss in the joints of worn stone, fallen leaves.

## 25. Fixes from the second look at Phase 6

- **Stair railings:** redone in tiles, following the steps (railings.js): turned, glass, pipe and stone, by theme. The Thin railings switch is now Detailed railings and covers them.
- **Lit grass** showed its side texture on top: a glowing block is cut from one texture. Lawns now get a paving stone, or a garden light in tiles.
- **Avenue statues** faced the causeway's walls: fewer, backs to the wall, looking out over open ground.
- **Cobra's tongue** joined to its head. **Fountains** grow with their pool, and a long pool gets a smaller one at either side.

## 26. Phase 7: Schematica and survival

Asked for on 25 December 2026. Both parts are built.

### What the code says

- **Why the hologram is empty.** LittleTiles asks Forge which render pass is running, and draws a tile only if its block belongs to that pass. Schematica 1.12.8 never sets the pass, so every tile is skipped and only the outline is left.
- **It looks fixed already.** Schematica 1.12.9-GTNH (13 December 2026) sets the pass around its drawing, for microblocks. LittleTiles reads the same value. So do 1.13.4 and 1.13.5. Seen in game with 1.12.9 on 25 December 2026: every block of the Phase 0 test sheet drew as it should, down to the 1/16 cubes, the 64 posts and the sign.
- **1.12.9 suits GTNH 2.9.1:** it is built against the same LunatriusCore 1.2.1, ForgeMultipart 1.7.18 and ArchitectureCraft 1.12.19. 1.13.5 needs newer ones.
- **Still missing in Schematica:** its printer has no LittleTiles, and its checks compare only the block, so a wrong tile block counts as right.
- **Survival has no other way.** LittleTiles recipes place in creative only. Schematica's printer does the plain blocks, and from 1.12.9 the ArchitectureCraft shapes, so the tiles are the only part left over.

### Part 1: the hologram

**Done, 25 December 2026.** Step 1 worked, so step 2 followed: the notes under Fine detail and in the README say which version is needed, and the mod says so in chat when it hands a detailed base to an older Schematica. Steps 3 and 4 are not needed.

1. Try 1.12.9 in game with one of the example bases.
2. If the tiles show: say so in the export notes and the README (Schematica 1.12.9 or later), and have the mod say in chat when an older one is installed. No fork and no change to Schematica.
3. If they don't: find what else is missing, then offer the fix to GTNH's Schematica. Offering it needs a yes first.
4. **Schematica version** in Export (each LittleTiles block swapped for the plain block) is only worth building if step 3 is where we end up, or for people who stay on 1.12.8.

### Part 2: tiles in survival

The mod's server half places the base's LittleTiles blocks round the player and takes their materials from the inventory. The plain blocks and slopes stay with Schematica's printer or the player's hands.

| Question | Plan |
|---|---|
| **How it is used** | Place the base, press **Place tiles**, walk through it. Blocks within reach (5) are placed a few a tick, only into air or something replaceable. It stops when switched off, on leaving, or when the base is moved |
| **What it costs** | The tiles' own volume, as the Materials list counts it: 4,096 units to a block. A whole block is taken when the last one runs out; the rest is kept as LittleTiles' own partial tiles, so nothing is lost or made |
| **Running out** | Tiles it can't pay for are skipped, and the panel lists what is short |
| **Who may** | A new server setting, `survivalTiles`: `off`, `ops` or `everyone`. Off until a server owner turns it on; on in single player. It needs the mod on the server |
| **Claims** | Each block goes through the same protection checks and place event as Build now |
| **Trust** | The server reads the base itself and works out the cost; the client only says where and when. Only LittleTiles blocks are taken from the file, only box tiles, and only of blocks the player could hold. Size and number limits as for Build now |
| **Undo** | Gives back the materials of each block still exactly as placed, and leaves the others alone. Kept until the player leaves |
| **Too full to refund** | The rest drops at the player's feet |

**Tests:** the count of each material before and after placing and undoing is the same; a file that lies about its tiles is refused; a protected block costs nothing; running out part way; a full inventory; two players at once.

**Built, 25 December 2026** (mod: `Tiler`, `TileBlock`, `Purse`), as planned, and:

- **Place where it was**, a new button, puts the plan back on its last spot, since a survival base takes many days.
- **What holds it up** shows at the top left while you walk: blocks in the way, protected ones, no free slot, and the materials missing.
- **Slanted tiles** cost their whole box, as LittleTiles counts them, so they can't be turned into more than was paid. The Materials list counts them a little lower.
- **Water** is free: it has no item, and LittleTiles gives nothing back for it.
- **Glass** LittleTiles would not cut by itself (connected glass, fused quartz) is allowed, because the planner's windows use it.

Tested in a real game run (`runClient -PautotestTiles`): materials add up after placing, undoing, running out, a full inventory, a claim, an obstacle, a tile block changed by hand, and in creative. Also in a copy of the full GTNH pack: all 2,100 tile blocks of a two-storey castle placed in survival with the pack's own blocks, and undone, with every material accounted for (what did not fit dropped at the player's feet). **Two players at once** (25 December 2026, a second game joined to the first over a local network): both placed the same base of 1,090 tile blocks side by side. Each block was placed and paid for once, both saw the same base, each undo took back only that player's own blocks, and one leaving half way did not disturb the other. **A dedicated server** (the same day): two players, one an operator and one not, did the same there, also undoing at the same moment, and the mod's whole autotest passes on it.

It also pays from a LittleTiles bag you carry: partial tiles first, then the bag, then whole blocks. For later: a backpack.

### Other ways, not picked

- **Build now for survival, whole base from the inventory.** One button for everything, but a base is hundreds of stacks, and the plain blocks and slopes already have a printer.
- **A LittleTiles printer inside Schematica.** It would help everyone who uses Schematica, but its printer clicks like a player, and LittleTiles has no item that places a finished block in survival. LittleTiles would have to change too.

## 27. Phase 8: a new Rooms tab

Asked for on 25 December 2026: the tab is too cumbersome to navigate, more so now that the detail features have settings for single rooms. **Built: the first choice, map and one editor, on the page and in the mod.** The other two are under Saved for later.

### What is wrong today

- Every room shows every control: name, two colours, floor, centrepiece, size and machine. A base with 20 rooms has 163 controls in a list about six screens long. Each new setting for a room makes every row taller.
- Over 1,821 random bases the middle one has 18 rooms, one in ten has 43 or more, and the largest has 99.
- Rooms are called "North-West Room 2", so finding one means matching words to the plan. Clicking a room in the Layers view does go to its row, but nothing says so.
- Changes go one room at a time. Nothing shows which rooms were changed, and only the whole tab can be reset.

### The three choices

1. **Map and one editor** (picked and built). A small plan of the floor, each room in its accent colour with a number. Click a room and one editor under the plan changes it. A **List** button swaps the plan for short lines, for finding a room by name.
2. **Short list.** One line a room: number, colour, name, size and a dot if it was changed. A click opens that room in place. Search, and **Only changed**.
3. **Its own window.** The tab holds a button; the window has a large plan with the names on it and the editor beside it. The most space, but it covers the base, and the in-game planner has no room for it.

### In all three

- **Several rooms at once:** Ctrl-click or **Pick several**, **Whole floor**, and **Same kind** (every Lobby). A change goes to every room picked; a setting they don't share shows "Mixed".
- **Copy look to…** puts one room's colours, floor and centrepiece on others. **Reset this room** clears only that room.
- **Settings for all rooms** folds away: each room its own accent, the least size, Reassign colours, Reset names and colours.
- A district's building size stands in the editor of any of its rooms.
- The room picked is outlined in the main view, and a click on a room in the Layers view picks it here.
- Every setting there is now stays. Saved bases and share links don't change.

### How it would go

1. `rooms.js`: changes to several rooms in one step, copy a look, reset one room, which rooms were changed, and each floor's map for the page and the mod alike. Tests.
2. The page: the map or list, and the editor. Keyboard and screen reader use as well as the mouse; the list is the way in without a mouse.
3. The mod: the same in `RoomsPanel`, in a column 176 to 230 wide, with the map drawn from the core's data. An autotest step.
4. Pictures of both, on a small base, a district and the largest tomb.

### Five changes, 27 December 2026

You picked all five. Built on the page (`docs/js/roomstab.js`) and in the mod (`RoomsPanel`).

1. The list has a box to **find a room** by name, and **Only changed**.
2. A line in the list opens its room in place; a second click folds it away. The list no longer scrolls inside the tab.
3. The floor, the centrepiece and the machine to fit are pictures. A click opens a gallery, which stays open while you pick other rooms.
4. **Corridors and tunnels** have one line at the end of the list, and a click on one in the map picks them. They had no settings before: now they have an accent and light bars of their own, one pair for the whole base (`#halls` in `roomOverrides`), the core's until chosen.
5. The map shows each room's name where it fits, else its number.

The map also no longer comes out wider than its column.

## 28. Phase 9: courtyards you can use

Asked for on 25 December 2026, with a picture of a ring base: the four open spaces between the core, the hallways to it and the ring corridor had no way in and nothing in them.

### Which bases have them

Measured on 439 random bases. "Across" is the largest square that fits in the courtyard.

| Style | Courtyards | 7 or more across | 11 or more across |
|---|---|---|---|
| Ring | 227 in 38 bases | 81 | 61 (the largest 74) |
| Cross | 64 in 23 bases | 22 | none (the largest 10) |
| All others | gaps of 1 to 5 blocks | none | none |

### What it does

- **Doors:** small ones, 1 wide in a wall with an odd length and 2 in an even one, so mirrored plans stay mirrored. Two to a courtyard, in the middle of two different walls: one from the ring corridor, one from a hallway to the core. Only from corridors and halls, never through a room. Ground floor only.
- **Size:** under 7 across, nothing changes. From 7 to 10: doors, paving and one small piece in the middle. From 11: the whole design.
- **Looks:** garden, water court, monument court, greenhouse (first a tech yard, which nobody could make out), or one that suits the theme. All four courtyards of a base match, and mirror each other.
- **Very large courtyards** repeat the design in bays with paths between, so the middle isn't one lonely piece.
- **Roof:** the Courtyards setting stays as it is. Under a glass roof, trees and pieces stay below the glass; an upper floor across the courtyard lowers them too.
- **Water:** the Water setting now fills a whole courtyard. With a way in, the pool keeps a walk along the walls and never lies before a door.
- **Light:** lamps where the courtyard would be dark enough for monsters, off with No lights.
- **Blocks:** the garden, paving, pool and lamps are ordinary blocks, so they work with Fine detail off. With it on, the plants, centrepieces and lit lines of Phases 5B and 6B go in as well.
- **A setting,** off in saved bases and share links, so none of them change.

### What was built

Built on 25 December 2026, all four looks: `docs/js/yards.js` (the ways in and the designs), laid by `courtyards()` in `build.js`. **Not seen in game yet.**

- The setting is **Inside the courtyards** (`yards`), under Details, beside Courtyards.
- Where there are no corridors beside a courtyard, as on Cross plans, the ways in are from the core or the rooms. From 25 across there are up to four.
- Beside a large square core a courtyard is L-shaped. It is then laid out in two or three rectangles with walks between.
- The middle piece in fine detail is the plan's own centrepiece, else a statue or a machine. The benches of the drawing were left out: in ordinary blocks they were only steps.
- The trees are real logs and leaves that don't decay. The planner's views draw the leaves with a moss texture, as the game's own is grey until it is tinted.

## 29. Lights and signs

The first group from Saved for later, picked on 25 December 2026 and built that day after pictures of all four. **Not seen in game yet**, the line colours above all.

- **Lit stair edges** on spiral stairs, a tomb's way back and a pyramid's stairs: the same setting and the same step.
- **Ceiling lights two blocks long** (`ceilStyle: 'wide'`): the light's block and half of each beside it, so a panel stays on its light's middle and mirrored plans stay mirrored. Where a side has no room, it is the square panel.
- **Line colours** (`lineTint`, `barTint`): 14 colours, dyed white concrete with the lamp behind. The pictures on walls and signs keep the room's colours.
- **Names on the buildings** (`nameplates`): the building sign's board, smaller, or a room sign's board where that doesn't fit.
- **Direction signs** (`wayFinding`, `docs/js/waysigns.js`): the way to each room is walked through the corridors, not taken as the crow flies. Every corridor into a crossing gets a board if it has room, which may be too many: fewer is a small change.

## 30. Windows and arches

The second group from Saved for later, built on 25 December 2026. **Not seen in game yet.**

- **Windows inside** (`roomWindows`, Details): your idea, in plain blocks, so it works without LittleTiles. They are cut last, where nothing stands against the wall, between the wall lights: 2 to 5 wide and 2 to 4 high. A long wall has every other one. Not in tombs or pyramids, or a vault or treasury. Randomize picks it on a quarter of the ring, cross, grid and spine plans.
- **Window heads** (`windowFrames`: `round`, `tracery`): one shape over the whole window, in its own blocks. Tracery on a window one block wide is a single pointed light: two would leave almost no glass.
- **Courtyard and inside windows** get the frames and stained glass of the outside ones.
- **Ribs and arches** (`ribs`, `pillarArches`, `docs/js/ribs.js`): a thin wall of tiles under the ceiling with the opening cut out of it. Where a corridor's ceiling is sloped along the wall, the rib's block has the slope too, in steps of a sixteenth.
- **Stained glass floor** (`medallions: 'glass'`): glass 2 sixteenths thick over a lamp, the same from all four sides.
- **Left out:** carved balustrades, which the railings in tiles cover, and patterned dome glass: glass roofs already have pictures.

## 31. Patterns

The third group from Saved for later, built on 25 December 2026. **Not seen in game yet**, but the mod's drawing grid passes its self-test.

- **Knotwork and loading bars** (`bandPattern`): 3 designs each, for the accent bands and the outside. The bars' number is left out on stretches under 3 blocks. Loading bars are the one design that is not the same turned round, as they fill one way.
- **Ceilings** (`ceilingPattern`, `docs/js/patterns.js`): coffers, lines, circuit lines or your own, 3 sixteenths deep at most. Where the floor above has a border or a medallion, one block holds both.
- **Outside** (`outsidePattern`): the highest plain row of each outer wall. It takes the place of the lines over the windows. On walls under 10 blocks high the windows, the trim line and the roof line usually leave no such row, so there is none.
- **Your own patterns** (`floorBorderDrawing` and five more, one for each detail in `DRAWN`, `docs/js/drawing.js`; a single `ownPattern` until 26 December 2026, which `adoptSettings` splits): 16 by 16, with 32 inks. The code is 86 letters while only the first three inks are used, else 215. The core sends the mod the drawing and the inks with the setting, so the grid there needs no list of its own.
- **Dyed colours** (`patternTint`, and the inks): white concrete dyed by LittleTiles, as on the lines (section 29).
- **Waves and Patches** for gradients: soft noise shifts each step's edge, or picks between neighbouring steps.

## 32. Furniture and plants

The fourth group from Saved for later, built on 25 December 2026 after pictures of all of it. **Not seen in game yet.**

- **Furniture along the walls** (`furniture`, `docs/js/furniture.js`): 48 pieces. You asked for about 5 designs a theme, so each has 5 or 6; some are shared. **Furniture style** (`furnitureLook`, 28 December 2026) gives any theme another's furniture, desks, chairs and beds, in that look's own paints (`LOOK_INKS`, `docs/js/detail.js`). Tomb world is a dark gothic laboratory, not an Egyptian tomb: nothing in it is a scarab, a mummy or a guard. A room's own number picks where in its theme's list it starts, so neighbouring rooms differ. A room's name puts its own pieces first.
- **Placing it:** each piece goes to the plain stretch of wall nearest the middle of a wall, away from the others, with two blocks free before it. On mirrored plans it is mirrored, the picture too.
- **Window boxes, planters and hanging gardens** (`windowBoxes`): the leaves hang three blocks down, only where seven blocks below the edge are clear.
- **Giant flowers** (`giantFlowers`): sunflower, tulip and bells; lotus, fiery bells and purple bells for tombs, the Nether and the End. At least 12 blocks apart.
- **Moss and fallen leaves** (`moss`), and **benches** (`benches`), at least 10 blocks apart.
- **A look for each courtyard:** kept with the rooms' own settings (`#yard North-West`), so share links, undo and Reset all rooms cover it. The ways in stay the same for every courtyard, so a mirrored plan stays mirrored. The rows show once **Inside the courtyards** is on.

## 33. Big structures

The fifth group from Saved for later, built on 26 December 2026 after pictures of all of it. **Not seen in game yet.**

- **Monuments** (`monument`, `monumentSize`, `monumentAt`; `docs/js/monuments.js`): one to a base, two past 150 blocks across. You found the first ones weak and their places on roofs silly, so each is now a showpiece on its own stepped base, and never stands on a roof.
- **66 designs drawn anew**, in eight batches (`figures-grand*.js`), most a more dramatic version of a centrepiece, and shown in pictures as they were made. They share a kit of shapes (`grand-kit.js`). Most take 15,000 to 40,000 tiles at 23 blocks across.
- **Places:** a courtyard or square, before the main entrance (the plot grows for it), or a grand hall: the core made as wide as the monument needs, open to the roof, under a dome.
- **The black hole** (`docs/js/figures-grand-i.js`), drawn anew: a disc of fire tipped towards you, its far side bent up over the hole, two jets, a star being torn apart, and four claws round the well the lower jet falls into. About 24,000 tiles at the usual size.
- **Glazed tunnels across courtyards.** In a Ring or a Cross, a corridor with open ground on both sides for 4 blocks or more becomes a tunnel too (`courtTunnels` in `docs/js/layout.js`). It is a hallway of its own (`spoke`), with a doorway where it ran on into the rest of its corridor, and a bay on the ground floor where it is long enough and the courtyards keep 2 blocks to walk round it. Glass courtyard roofs stay, as machines can explode in the rain, and run on over a tunnel that passes well below them.
- **Glazed tunnels** (`tunnels`, `docs/js/tunnels.js`): three looks, with round bays in the longer ones. Their floors and roofs use ArchitectureCraft's round shapes (`rounds.js`) to save tiles.
- **A catalogue of ArchitectureCraft's shapes** (`SHAPES.md`), which you asked for on the way.
- **The GTNH emblem's monument** is in a file of its own under the logo's licence.

## 34. Corridors

From your question whether indoor corridors could use the tunnel work, on 26 December 2026.

- **Built: corridor ceilings** (`corridorCeiling`, `docs/js/vaults.js`), after pictures of them: vaulted, or glass under open sky. The curve follows the distance to the nearest wall, so it turns corners and meets itself at crossings. The three looks are the tunnels', picked by theme. **Not seen in game yet.**
  - The vault hides the ceiling's lights, which often sit off the middle, and has a line of light of its own.
  - About 7,000 tiles on a two-storey base 61 blocks across, and 13,000 with glass.
- **Built: round crossings** (`roundCrossings`, `docs/js/crossings.js`), after pictures of them. Where three or four corridors meet, a round space 4 to 6 blocks wider than the corridor, with curved walls out of ArchitectureCraft shapes and a dome or a glass dome over it. **Not seen in game yet.**
  - Rooms grow by just enough to win back the floor they lose, with the room-size stretch: about 20% more plot area on random bases.
  - Ring and Grid only, as corridors meet nowhere else, and on the ground floor only. Round rooms and rooms with a size of their own are left alone. About one random base in four has no crossing with enough space, and says so.

## 35. Smarter choices

From the saved list, on 26 December 2026. **Not seen in game yet.**

- **Built: a set of details for each theme** (`detailSet`, `docs/js/themesets.js`). `withDetails` puts the set in place of the plan's own choices at the start of `compute`, so every view, the exporter and the mod build it. Each set keeps to one or two patterns on the walls and one on the floors, to stay calm.
- The plan's own choices are kept underneath, and come back with **Chosen by hand**. Without any, that starts from the theme's set.
- A plan whose blocks were changed by hand remembers its theme (`paletteFrom`).
- **Built: Randomize with fine detail.** Randomize still never turns Fine detail on, as survival printing can't place LittleTiles without the mod. With **Match the theme** its bases get their theme's details, now and then a monument, and round crossings.
- Tiles at 64 by 64 on two floors: 85,000 to 200,000. Random bases: about 115,000 in the middle, 470,000 at most.

## 36. Lanterns

From your question whether there was only one wall lantern, on 26 December 2026. **Not seen in game yet.**

- **Built:** 40 wall lanterns and 23 hanging ones (`docs/js/lanterns.js`), five and three for each kind of theme, with the light in the theme's colour. Each fits in one block, half a block off the wall; hanging ones take two blocks where the ceiling allows.
- Each corridor takes the next design, both sides alike, and the seed says which comes first. All ways in have the same.
- The theme sets of End city, Deep bunker and Warehouse now have wall lanterns, and those of Steam era and Nether fortress hanging ones too.
- **After the test in the game (26 December 2026):** too many. Now 8 blocks or more between two on a wall and 14 between two hanging ones, or between any where a corridor has both.

## 37. Fixes from the test bases of 26 December 2026
- **Doorways:** one at a corridor's end stands in its middle (a block wider where it must), and where one side meets another wall and the other does not, both get the frame.
- **Courtyards:** all four looks drawn anew, each around one thing you can name: a fountain garden, a pool, a statue in a colonnade, a greenhouse. One trunk to a tree. With fine detail, flowers and crops are tiles (`plants.js`, what `yards.js` calls sown). One with a monument in it has no roof.
- **Roof vents:** about one for each 1500 blocks of roof, one or two on a roof, 16 apart, and only over rooms.
- **Loading bars:** the number goes with the place, the same for mirror images.
- **Stairs:** nothing that stands on the floor comes within 3 blocks of either end of a flight, or 2 of a ladder (`stairWays` in `standing.js`).
- **Utopia:** the leafy concrete down the corridors is now polished porcelain.

## 38. Doors, chairs, beds and ladders that work

Drawn in `docs/js/works.js` and saved as LittleTiles' own structures (`workTags` in `detail.js`). All off to begin with; **Match the theme** has chairs and ladders on.

- **Doors:** outside doorways, inside ones, or all. Ten designs by theme, one leaf or two. From 3 blocks wide and high there are two in one piece: a **garage door** (outside doors of Warehouse and Industrial), which tips up under the ceiling, and a **round vault door** (Deep bunker), which opens only to its front.
- **What LittleTiles can do:** a quarter turn round one hinge, upright or level. Nothing slides, and the turn itself isn't drawn. Only where a door ends up must be empty.
- **The hinge** is saved by LittleTiles as a place in the whole world, which a schematic can't know. The planner marks it, and the mod puts it right when a player comes near, however the base was built. Without the mod doors stay shut, and chairs, beds and ladders work.
- **Found in the game:** a hinge in a block with no tile of the door in it is forgotten when the door opens, and the door is lost at the next click. A door blocked both ways also loses its tiles, so the mod stops that click and says why. A piece of more than 1,024 tiles has no item of its own, so designs stay under that.
- **Breaking one** gives LittleTiles' own item, which puts it up again elsewhere.
- **Tested** with `-PautotestWorks=...` in the mod: a player walks to each piece of a generated base and clicks it, from both sides.

## 39. Pieces of your own
Something built in the game, or a 3D model, stands in a base as a centrepiece or a monument. Any room can have its own too.

- **Adding one:** in the Centrepiece or Monument gallery, under **Your own**, on the page and in the mod. The page takes a file; the mod lists the files in the game's `schematics` folder and WorldEdit's.
- **Schematics,** from WorldEdit or Schematica. LittleTiles are read box by box, slopes and posts included, and ArchitectureCraft shapes, slabs, stairs, fences, walls, panes and full blocks as they look. What has no shape of its own, such as a machine, is left out and named.
- **3D models:** `.obj` with its `.mtl`, `.stl` and `.vox`. You choose how many blocks long. They are cut from dyed concrete in sixteenths of a block, or in larger steps where that would take over 16,000 tiles.
- **Where they stand:** a centrepiece at the size it was built, with room to walk round it, or not at all, with a note. A monument as many whole times larger as fits.
- **Kept in the plan,** so share links and project files have them. At most 8, up to 29 blocks wide and 48 high.
- **Files:** `readschematic.js`, `readmodel.js` and `ownpieces.js`.

## 40. Dirt paths in a hillside
A dirt path turns to dirt when a block beside it changes while something solid is over it. WorldEdit clears a hill from over a path after it has laid the path, so paths in a hillside turned. **With the mod in, they are laid again at the end of the edit,** in any WorldEdit edit, and undo works as before. Build now never had the problem. Without the mod, type `//fast` before `//paste`.

## 41. Tunnels in place of streets
Your idea, 27 December 2026: tunnels that connect everything, instead of roads. **Tunnels in place of streets** (`tunnelStreets`, off at first) has the same three looks as Glazed tunnels, for the six layouts with streets.

- **The main one** runs down the longest clear way through the middle, past the most front doors, and has a way in from outside at each end. Round a town's square, or in a mirrored plan with no way through, four make a ring instead.
- **From every front door** another leads to the nearest tunnel by the cheapest way: along the old roads where it can, with few turns. **It joins a tunnel close by rather than run beside it** (your note the same day): in 420 random plans, long stretches side by side fell to about a third. A door none can reach moves along its wall or to another side. In random plans 94% of the buildings are joined, and a note says how many are not. Mirrored plans stay mirrored.
- **Where two meet** they are one shape (`joints.js`, your note of 27 December: like the arched ceilings). Both vaults go on to the other's middle, what stands inside either is left out, and a rib runs along the line where they cross. Two that meet at their ends stop at the diagonal. Ribs sit on half blocks, evenly between the crossings, so the same few hundred pieces make up all of them. A way in from outside is a portal: a thick ring round the tunnel's outline and a fanlight over a beam. Pavilion and courtyard tunnels are drawn the same way.
- Round bays stand where a tunnel has 2 blocks clear beside it, the longest tunnels first, and 22 blocks or more apart.
- **A town leaves more room** between its houses with this on, or tunnels could not reach over a third of them.
- **The roads become lawn.** Floors above have no tunnels.
- **Files:** `streets.js` plans them on the finished ground floor; `tunnels.js` draws them.

## Sources

- [philipxjm/gtnh-blueprint](https://github.com/philipxjm/gtnh-blueprint): microblock slots and names, ArchitectureCraft fields, gradients
- [GTNewHorizons/LittleTiles](https://github.com/GTNewHorizons/LittleTiles), tag 1.6.67: `TileEntityLittleTiles`, `LittleTile`, `LittleTileBox`, `LittleTileCutoutInfo`, `BlockTile`
- [GTNewHorizons/ForgeMultipart](https://github.com/GTNewHorizons/ForgeMultipart), tag 1.7.18: `FaceMicroClass`, `HollowMicroClass`, `PostMicroClass`, `MultipartSaveLoad`, `MultipartHelper`
- [GTNewHorizons/worldedit-gtnh](https://github.com/GTNewHorizons/worldedit-gtnh): `TileEntityUtils`, `ForgeMultipartExistsCompat`
- [philipxjm/Schematica](https://github.com/philipxjm/Schematica/tree/microblock-printer) and [philipxjm/MatterManipulator](https://github.com/philipxjm/MatterManipulator/tree/schematic-import): the survival printers
- [GTNewHorizons/Schematica pull request 31](https://github.com/GTNewHorizons/Schematica/pull/31): printing microblocks and ArchitectureCraft shapes, in 1.12.9-GTNH
- [SoulessRaven/gtnh-blueprint](https://github.com/SoulessRaven/gtnh-blueprint): LittleTiles schematics, and what Schematica shows for them
- [OrderedSet86/obj2littletiles](https://github.com/OrderedSet86/obj2littletiles): placing LittleTiles from a file in GTNH 2.9.2
- `data/gtnh-2.9.2-game/blocks.jsonl.gz`: the light each block gives

## The Tiles tab as a picture and a gallery (26 December 2026)

The tab had grown to 69 settings in one long list. You picked the mix of two mockups, a picture of a room and a detail browser with example pictures (`docs/js/detailmenu.js`). The plain controls are still in the page, out of sight, so `settings.js`, the padlocks and the finder work as before. A new design needs a picture: see `tools/detail-pictures/README.md`. The in-game mod still shows the long list.

## Details and Plan the same way (27 December 2026)

The Details and Plan tabs got the same treatment (`docs/js/choicemenu.js`; what it shares with the Tiles tab is in `docs/js/menukit.js`). Details has a building to pick a part from, with a link to the matching part of the Tiles tab. Plan has the layout as a picture and one list for each part of it, castle options included. The in-game mod has the same menus, from `docs/js/menuform.js`: on the full screen the gallery takes the map's place, in the panel over the world it takes the list's.
