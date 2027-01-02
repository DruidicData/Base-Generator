# Changelog

All changes to the GTNH base planner, newest first, since the planner app began on 8 December 2026.

## Version numbers

From 1.0.0 the planner uses [semantic versioning](https://semver.org/): MAJOR.MINOR.PATCH. The planner's "public interface" is its share links, project files and settings.
- **PATCH** (1.0.1): fixes. A fix may change how an existing plan builds, where it was wrong before.
- **MINOR** (1.1.0): new options, designs, layout styles or tools that leave existing plans as they were: new settings start switched off for old share links and project files.
- **MAJOR** (2.0.0): a change that breaks existing plans on purpose, such as old share links or project files no longer loading, or building a clearly different base by default.

The version shows at the foot of the planner page.

## Not released yet

- **New layout: Factory.** One tall machine hall down the length of the building, open through every floor, with marked bays for machines under roof lights. Side bays and galleries run along it on every floor; the lobby, stairs and a control room with a window onto the hall are across the front, and a loading dock with a canopy is at the back. Settings: frame spacing, rows of machines, galleries and the dock. The hall's roof can be flat, a monitor, saw-tooth, a gable or a barrel vault, with trusses on every frame, piers or buttresses outside and up to four chimneys (Details → **Factory: outside**). Randomize does not pick it yet.
- **Three more factory plans:** **Twin halls** (two halls with an open court between, and a sloping **conveyor bridge** over it if you like), **Saw-tooth works** (one wide, low hall for many small machines) and **Stepped works** (floors that step back over a hall). Randomize now picks factories too.
- **More for the Factory's hall:** a **travelling crane** (one or two) under its roof, **pits** that open machine bays down to the basement, and a **giga structure**: a **Captive star** held over the roof by four open lattice arms (curved on a small base, straight and jointed on a larger one), or three **Accelerator rings** round the building. Both giga structures grow with the base, and have fine detail with Tiles on: all over on a small base, and on a larger one on the joints and coils of smooth ArchitectureCraft curves. Over a raised roof the star's beam goes down through a ribbed housing that follows the slopes. None of them stands over a machine bay, and a note says how high a machine fits.
- **The Captive star on other layouts:** every layout with flat roofs wide enough can have it, from the Cross and the Ring to the Cityscape, the Factory campus and the Castle. It finds the largest place for itself: on one roof, or with an arm on each of four buildings round a street. Its arms stand in the middle of rooms where they can, straight on the roof. Wizard towers, villages, suburbs, pyramids and tombs have no roof for it, and the Accelerator rings stay with the Factory.
- **Giga structures say which themes they suit:** in the Giga structure menu the ones that suit your theme carry a "Suits this theme" tag and come first. Any of them still goes with any theme. (Groundwork for many more giga structures: see GIGA-PLAN.md.)
- **Giga structure has its own spot in Tiles:** under Outside, next to Monument, and no longer among the Factory's settings in Plan. It works with Fine detail off too, and plans and links that have one keep it.
- **Catwalks:** networks of open gratings with orange railings through a factory's hall, across atriums, over courtyards and from house to house. Long level runs on every upper floor, stairs where runs meet or reach a gallery, and ways down to the floor. Pick one way across or a whole network; the seed picks the routes.
- **New layout: Factory campus.** A district with a great machine hall behind its loading yard, a tank yard, offices over the road and a power house with chimneys.
- **Catwalks from the Catwalks mod:** **Catwalks made of** builds them from the mod's steel gratings, with or without caution tape, on columns of the same mod. They take no detail tiles and mobs can't spawn on them.
- **Painted floor lines:** thin yellow or white lines and arrows from the Modern Markings mod round a factory's machine bays and across its dock.
- **Cooling towers** as yard pieces, **a rail siding** with a train and a platform at a factory's loading dock, and an **Art Deco control room** with a horseshoe desk and a wall of dials.
- **Yard pieces:** storage tanks, silos, water towers, a mine's headframe or a pipe bridge on a paved yard beside a factory or any other single building, and in the storage yards of the Industrial and Warehouse districts (Details, Grounds).
- **Yard pieces are sculpted with Tiles on:** tanks with winding stairs, gauges and valves, round gas holders among them, silos with caged ladders and gangways, water towers and a headframe of braced steel, and a pipe bridge on trestles. In whole blocks the tanks, silos and water towers have smooth sloped sides and roofs. They stand well apart with catwalks between them, and are of steel where the walls are brick.
- **Round the plot** (Details, Grounds): **arc pylons**, coil towers with arcs of light that jump from one to the next; an **ore railway** with a steam or diesel locomotive, hopper wagons, a loading tower and level crossings; or a **coolant canal** held back by sluice gates, with pump houses. Sculpted in fine detail with Tiles on. For every layout but castles, pyramids and tombs.
- **Roof sign:** the base's name in letters up to 5 blocks high on the edge of the roof, white or lit (Tiles, Signs).
- **Factory parts for other layouts:** **raised roofs** with girders and skylights over the largest rooms; **chimneys** on the roof; and **buttresses or fins** along the outside walls. All are off until you pick them, and Randomize uses them now and then, mostly with industrial themes.
- **Glass stair towers:** stair towers can have glass between their corners, on every layout that has them, and factories can have stair towers on their front.
- **Fix: no dark tops on parapets and battlements.** Mobs could spawn on a parapet, a merlon or a bartizan built of whole blocks (all of them with ArchitectureCraft slopes off). **Add floor lights at any dark spots** now glowbrushes a block here and there along them.
- **Two factory themes:** **Brick foundry** (red brick, black stone, brass and amber light) and **Modern factory** (white with safety-orange bands, bare concrete inside and teal light). Each has its own set for **Match the theme**: furniture, centrepieces, monuments, banners, lanterns, doors, plants and more. New for them: ten pieces of furniture, a control desk (also in every factory's control room), two doors, six lanterns, four banner signs and two chain ends, and hazard-striped railings. Randomize picks them now and then.
- **Six new centrepieces, for any theme:** a pouring ladle, a steam hammer, a blast furnace, a turbine, a forging press and a distillation column, in a new **Industry** group. Each also comes as a monument, drawn anew: the furnace is cut open to show its fire, and the turbine is taken apart stage by stage. The two factory themes use them.
- **Factory details for any theme:** window frames as **Factory sash**, square or arched; **Rust panels** on the walls; **Riveted steel caps** on the pillars; doors in **Riveted iron, arched** and **Glass with a hazard foot**; furniture styles **Foundry** and **Modern factory**.
- **One accent colour to begin with:** **Each room gets its own accent colour** is now off in a new plan, so the outside keeps the theme's own bands. Randomize turns it on for about three bases in ten (it was eight). Saved plans and share links keep the colours they have.
- **Guide: Build a factory**, step by step with pictures. The example pictures in the galleries show what a new plan looks like now: one accent colour, and the larger courtyard designs.

## 1.38.0 — 2026-12-28

- **Much shorter share links.** A link now holds only what differs from the defaults, and only the pieces of your own that stand in the base: about a fifth as long for most plans. Older links open as before.
- **Opening a share link keeps your own plan.** The page puts yours aside, and **Back to my plan** brings it back. Before, changing anything on a shared plan replaced your own.
- A share link pasted into a tab that already has the planner opens at once, and one that was cut short says so.
- After sharing, reloading the page no longer undoes the changes made since.
- The page has an icon of its own on the browser tab.
- **Furniture style:** furniture, desks, chairs and beds can have the look of any of 15 styles, whatever the theme. It suits the theme until you choose.
- **Tomb world is a dark gothic laboratory now.** It has 5 pieces of furniture of its own, and black metal, steel and green light in place of sandstone, gold and Egyptian figures: doors, stair railings, lanterns, banners, centrepieces, monuments and more.
- **Jungle temple** has 5 pieces of furniture of its own and no more sandstone. **End city** and **Deep bunker** have two new pieces each, and End city and **Nether fortress** have wood in their own colours.
- **Dark gothic** stained glass, in green, clear and smoke.
- Plans that use these themes with fine detail on look different when opened again.

## 1.37.0 — 2026-12-28

**The Detail Update.** Bases can have small detail made with the pack's LittleTiles mod. It is all in the new **Tiles** section, and off until you turn it on. [How to use it, step by step](GUIDE.md#step-by-step).

### New: small detail (Tiles)
- **Fine detail:** the neon trim and the wall light bars as thin lines set into the walls, with a hidden lamp behind them. Also framed ceiling lights, lines round doorways, windows and the roof edge, cove lights, lit pillars, floor lines and lit stair edges, in 14 colours or the room's own.
- **Match theme:** each of the 23 themes brings its own set of details, which changes when you change the theme. **Randomize** uses it too. Or choose **By hand**, starting from the theme's set.
- **Monuments:** 66 great sculptures on a stepped base, 12 to 35 blocks across, such as a dragon, a black hole and a world held by a giant. One stands in a courtyard, before the main entrance, or in a **grand hall** open to the roof. A base more than 150 blocks across gets two.
- **Centrepieces:** 64 sculptures for the middle of rooms, in five families: technology, space, statues, nature and water, gems and art. Each room can have its own.
- **Pieces of your own** as centrepieces and monuments: a schematic of something you built in the game, or a **3D model** (.obj, .stl or .vox).
- **Doors that open:** ten designs that follow the theme, a **garage door** that tips up under the ceiling, and a **round vault door**. They need the in-game mod.
- **Chairs you can sit on**, **beds you can sleep in** and **ladders** in the theme's own look. These need only LittleTiles.
- **Glazed tunnels** between pavilions and across the courtyards of Ring and Cross, or **in place of the streets** of a district, up to the front doors. Three looks, with round bays, joined like arched ceilings where they meet.
- **Corridor ceilings:** vaulted, or a glass roof under the open sky. **Ribs across corridors** and **arches between pillars**.
- **Lanterns for every theme:** 40 for walls and 23 to hang.
- **Furniture along the walls:** 34 pieces, 5 or 6 for each theme. Also **desks**, **banners** and **hanging chains**.
- **Signs:** each room's name by its door, names on buildings, direction signs where corridors meet, floor maps and room lists, and a **building sign** with a name you type.
- **Patterns:** tech frames and emblems on the walls, patterns in accent bands, ceilings and along the outside, floor borders and medallions, light strips on pillars, and crests over doorways.
- **Your own pattern:** draw it on a grid of 16 by 16, in 15 plain colours, 14 that glow, the theme's block and the room's light colour. Each detail has a drawing of its own, and its code can be copied to another plan or the mod.
- **Windows:** frames with glazing bars, pointed tops, round arches or stone tracery, and **stained glass** in 13 designs.
- **Plants:** potted plants and little trees, ivy and wisteria, window boxes and hanging gardens, flower beds, hedges, giant flowers, moss and fallen leaves. What grows suits the theme. **Benches outside.**
- **Outdoors, castles and tombs:** finer street lamps, fountains, obelisks, statues, kerbs and road lines; pools and canals with a rim, lamps under the water and a pattern on the bed; capped battlements, a portcullis and a drawbridge on chains; niches, a carved sarcophagus and glass roofs with thin ribs; carved corbels under hanging turrets.
- **Thin railings** that follow the steps, **roof vents** and **worn stone**.
- **Amount** sets where the detail goes, and **Most tiles** (500,000 at first) leaves whole kinds out of a base that would slow the game down.
- **Carved shapes** (ArchitectureCraft, so they work without LittleTiles): arched doorways, round columns with a Doric, Ionic or Corinthian capital, and a carved band round the roof edge.

### New: layouts and courtyards
- **Inside the courtyards** (Details): doorways into every courtyard 7 or more blocks across, with a **garden**, a **water court**, a **monument court** or a **greenhouse** inside. Each courtyard can have its own look. From about 30 blocks across it is one grand design round a centre, with different gardens.
- **Round crossings** (Plan): on Ring and Grid layouts, corridors open into a round space where they meet. Rooms move and grow to make space.
- **Windows inside** (Details): glass between rooms and corridors, between rooms, or both.
- **The square in a castle without a keep** has a design of its own. It was bare paving.
- **Waves** and **Patches**, two uneven blends for gradients.
- **A catalogue of every ArchitectureCraft shape**, with a picture: [SHAPES.md](SHAPES.md).

### Easier to use
- **Plan, Details and Tiles are pictures:** click a part to see its settings, and pick from a gallery that shows every choice. **Find a setting** looks through the choices too.
- **A new Rooms section:** a small map or a list, with one editor. Change several rooms at once, copy a room's look to others, find a room by name, or show only those you changed. Corridors and tunnels can have colours of their own.
- **Links to the guide** beside each section's name, and a step-by-step part with pictures in the guide.
- The 3D view draws each step of **Cut at** several times faster, and the free view follows it at once.

### Changed
- **Courtyards** are open to the sky by default, and Randomize no longer adds a glass roof. Choose one under Details. Plans you have saved or shared keep theirs.
- **Tombs have room to build in:** a pillared hall or burial chamber has one row of pillars near its walls, in place of a pillar every 4 blocks.
- **Randomize** puts roof combs only on temples. You can still switch one on yourself.
- **Clear windows:** themes that had vanilla glass now have Extra Utilities' Thickened Glass, without the white streaks. Plans you already made keep theirs.
- **Utopia** has smooth porcelain down its corridors in place of leafy blocks.
- **Reassign colours** keeps the sizes, floors and centrepieces you set for rooms.
- A necropolis's statues stand about every 10 blocks, not every 4, with open ground in front of them.
- A gradient no longer picks moss, coral, sand and other natural blocks for its steps, unless one of its own blocks is natural.
- After you change a block by hand the theme's name stays (**Castle, changed**), and what suits the theme still follows it.
- Outside windows with stairs, a railing or a pillar right behind them are left out.

### Fixed
Some plans build a little differently because of these.
- **Doorways** stand in the middle of the corridor they end, and look the same on both sides. A doorway in a short wall may be one block wider than set, and one to the outside no longer fills a wall from corner to corner.
- **Doorways cut narrow:** in a Cross, a corridor could meet a wing right at the wall between two rooms; upstairs, walls of the floor below could cut into them; and a corridor could meet an atrium in three narrow gaps.
- **Stairs** could come up across a gallery, or in a corner shut in by railings, with no way on. A spiral could open onto a cut corner. They only stand where the ways in and out lead on.
- **Upstairs**, corridors that led nowhere or ran alongside the atrium's gallery, and wings cut off where corridors are 2 wide or bridges float.
- **Gaps:** 1 block wide between buildings, round an atrium's skylight, in the core's roof beside a corridor, and a hole in the ground by corners cut at 45°.
- In a small Ring with wide corridors, the core had no way in.
- **Districts:** some front doors at the corners of a Town square opened into a walled-up gap; a mirrored Warehouse had two roads side by side; the causeway ran across roads; and lights in a lawn were blocks of asphalt, sidewalk or glowing grass.
- **Castles:** the path led to a blank wall where the keep's doorway was to one side, and a gate passage with a barbican opened onto a drop upstairs.
- **Pyramids and tombs:** a roof comb could become a huge wall through a round temple room; domes over buried rooms came up through the grass; a stair up the front could wall up the doorway under it; and in a pyramid one floor high, a lamp or pane could hang in a doorway.
- **Symmetry:** battlements, parapet lamps, ledges on corbels, arched ribs and footbridges over canals of odd length were not quite the same on both sides.
- A floor design picked for a single room in **Rooms** had no effect.
- The **Cut at** slider jumped away from the mouse in some window sizes. With it below ground level, the ground hid the rooms of tombs, basements and crypts.
- The free view drew the ground through the water, which hid the bottom of every pool.

### In the in-game mod
- Everything above, with the same pictures and galleries.
- **Place tiles** puts the small detail in for a survival player, paid for from the inventory.
- **Fixed:** **Build now** left out the parts of a base in chunks that were not loaded.
- Dirt paths stay paths when WorldEdit pastes a base into a hillside.
- The text shown while placing a base is narrower and drawn over other mods' displays in that corner.

### Good to know
- WorldEdit's `//paste` and the mod's **Build now** place the small detail. Schematica's hologram shows it from version 1.12.9-GTNH, which comes with GTNH 2.9.3; older ones draw empty cubes, and its printer can't place it.
- The materials list counts the blocks the tiles are cut from.

## 1.36.1 — 2026-12-21
- Free view: no more shimmer and moiré when zoomed out. Far blocks show the average of their texture, and a block's edge no longer picks up the colours of another block's texture. Up close it looks as before.

## 1.36.0 — 2026-12-21
- Pyramid faces: **bands** of the Accent block every 3, 5 or 8 courses, **corner ridges** in the frame block, and a **capstone** glowing or in gold, glass or the accent block, 3, 5 or 7 across.
- **Light slot**: a glazed slot over a pyramid's front doorway, open through to the core, with a lamp in the core's far wall.
- **Sarcophagus** in a tomb's burial chamber or a pyramid's core, and a **serdab**: a closed cell with a statue looking out through a slit.
- Necropolis: the main pyramid **at the back of the plot**, **obelisks in threes** along the avenue, and **Mostly decoration**, where only the main pyramid has rooms and the other buildings are solid landmarks.
- Randomize picks all of these. They start switched off.

## 1.35.0 — 2026-12-21
- **Tomb world** pyramid plan: steep dark faces with glowing channels up the corner ridges and round each floor, a blade on every corner, a deep portal at the front and a glowing crystal on top.
- **Decay**, a new pyramid option: patches of worn blocks on the faces and outside walls, and a slope missing here and there on the steep plans, picked from the seed. The new **Worn blocks** part sets the block.
- **Tomb world** (black metal and obsidian with green light) and **Jungle temple** (limestone, mazestone, mossy stone brick, jungle wood and gold) themes.
- The Blocks list shows the Tower roofs part on pyramids and necropolises, whose faces and capstone use it, and its gradient.
- Randomize picks the new plan, Decay and the themes; a tomb world mostly wears its own theme, with crypt levels under it.

## 1.34.0 — 2026-12-21
- **Ziggurat** pyramid plan: buttressed terraces, a triple stair to a gate on the first terrace, and a shrine on top.
- **Nubian** pyramid plan: faces twice as steep, so more floors fit on a small plot, and a chapel behind a pylon at the front.
- **A triple stair**, a new choice for Outside stairs on any pyramid with terraces: one flight straight out from the front and one along the wall from either side, meeting under a gate.
- **Top**, a new pyramid setting: a capstone, a landing platform with a ladder up to it, a temple room, or a temple room with a roof comb, on any pyramid plan. Old plans keep the top they had.
- A ceiling gradient that runs out from the middle of each room, or floor by floor, now follows the room under the ceiling; with floors above, it followed the floor above.
- Randomize picks the new plans, stairs and tops. It no longer asks for a Grand Gallery in a necropolis, where its flights seldom fit.

## 1.33.0 — 2026-12-21
- **Randomize picks pyramids, tombs and necropolises**, each about as often as any other style, with their plans and options, and often in the Desert tomb theme. Mirrored bases get no tombs, which can't be mirrored.
- Randomize now and then adds the pyramid features to any layout: corbelled ceilings, wall niches, obelisks, talud-tablero, roof combs, ridge lines, the panelled wall, the causeway and crypt levels.
- Tombs with stair halls have stairs on every level; some had a ladder.
- Satellite pyramids are built smaller, down to 9 across, where the full size doesn't fit. A necropolis whose pyramid has outside stairs often had none.
- A mirrored necropolis matches left and right with round rooms, any doorway width and a mortuary temple of several rooms.
- On a pyramid with stairs up each side and a talus, the talus no longer stops open at the passages under the stairs.
- Machine pads keep their walkway clear of the inner corner in L-shaped rooms, where a pad could touch or run into the wall.
- The Rooms list no longer offers room sizes on pyramids, tombs and necropolises, where they never did anything.

## 1.32.0 — 2026-12-21
- **Crypt levels below ground** (Floors), up to 4, for every layout style but the Tomb: under the building, or under its basement, long galleries with rows of small crypts either side, for single machines or storage, with a flight of stairs down to each level. Off by default.
- The earth fill works with crypt levels too.
- Pillars standing on the ground beside a building with a basement no longer count as slopes that stop short, and in districts a dark stair step is now lit from the floor beside it.
- A castle with a moat and a basement no longer has its basement stairs buried in earth.

## 1.31.0 — 2026-12-21
- **Causeway between two buildings** (Details) for the district layout styles other than castles and the Necropolis: a paved way raised a block, with a wall and lamps along each side, from one building's outside doorway to another's. Where it crosses a street the walls stop and steps go up on both sides. Off by default.

## 1.30.0 — 2026-12-21
- **Panelled wall with false doors** (Details, Roof and defences, with the perimeter wall) for every layout style with one: a buttress every 4 blocks, every other one lit, and a false door every 16 blocks along each side. Off by default.
- A perimeter wall with its gate on the east side no longer has a second set of gate posts on the west wall.
- Bases build about 30% faster, block for block the same as before.
- The 3D view draws faster, most of all on large bases, and rooms no longer show faintly through the seams between roof blocks.
- The cut and layer sliders redraw at most once a frame, so they keep up better on large bases.

## 1.29.0 — 2026-12-20
- **Glowing ridge lines** (Lighting) for every layout style: each outside corner of a building glows from the ground to the roof, and the top of every outside wall glows along the roof edge, glowbrushed in their own blocks. Off by default.

## 1.28.0 — 2026-12-20
- **Roof comb on the core room** (Details, Roof and defences) for every layout style: a pierced three-tier crest with glowing top courses on the flat roof of each building's core room (or its largest rooms), along the room's longer side. Off by default; a temple keeps its own Roof comb.

## 1.27.0 — 2026-12-20
- **Talud-tablero plinth** (Details, Roof and defences) for every layout style, in place of the talus: along the outside of the ground floor's outer walls, a sloped course under a framed panel, 4 high, ending in posts at doorways and corners. Off by default.
- A pair of obelisks before a door stands further out where an upper floor overhangs the doorway.

## 1.26.0 — 2026-12-20
- **Obelisks** (Details, Roof and defences) for every layout style: one alone in the middle of each plaza, lawn, yard and open courtyard, three together in a row (the middle one taller), or a pair before each outside door (the plot grows to fit them). A mirrored plan's obelisks mirror with it. Off by default.

## 1.25.0 — 2026-12-20
- **Lit niches in corridor walls** (Lighting) for every layout style: a lamp set into the corridor walls under a frame block, every 4 blocks along a straight wall, never beside a doorway or in a window, light bar or band. Off by default.

## 1.24.0 — 2026-12-20
- **Corbelled corridor ceilings** (Details, Floors and walls) for every layout style: along the walls of each corridor 4 or more high, the top steps in twice on upside-down stairs. Off by default.

## 1.23.0 — 2026-12-20
- **Necropolis** layout style: a pyramid (with the Pyramid settings) with a mortuary temple before it, a causeway (walled, or a plain path) to a valley temple at the plot's south edge, **satellite pyramids** (0 to 3) under pyramid roofs, a **sacred lake**, **mastaba rows** of one-room huts, an **avenue** of statues or obelisks, and an **enclosure wall** (single or double, panelled, with false doors), the valley temple its gate. Parts that don't fit are left out with a note. Not in Randomize yet.

## 1.22.0 — 2026-12-20
- **A stair up each side** for step pyramids and temples (Outside stairs), as on El Castillo, each ground floor doorway behind one kept open by a passage under the foot of the stair. With **Mirror both axes** on, a step pyramid with an outside stair or a temple gets a stair up each side, so the stairs are mirrored too; mirrored front to back, up the front and the back. Inside stairs are unchanged.

## 1.21.0 — 2026-12-20
- **Temple** pyramid plan: a step pyramid with talud-tablero along the foot of each floor's walls (a sloped course under a framed panel), a stair up the front with a glowing serpent head at the foot of each balustrade, and the top floor one temple room. New **Roof comb** setting for a temple: a pierced, three-tier crest on the temple room's roof (which then stays flat, even with Pyramid roofs on). Off by default; Random still picks only a true or a step pyramid.
- A perimeter wall round a pyramid with a stair up the front or an entrance passage stands 6 out from its foot (the plot grows), so you can walk round it and up the stair.

## 1.20.0 — 2026-12-20
- **Tomb** layout style: a building on the surface (a mastaba, a pylon gateway, a rock-cut front in a mound, or a pyramid) over 1 to 4 levels dug into the ground, with earth all round. Each level has a stair hall, a passage with side chambers (or rows of crypts with **Crypt halls**) and a pillared hall; the deepest ends in an antechamber and the burial chamber. **Going down** by **descending corridors** (each level further along the plot, with a way back up from the burial chamber) or **stair halls** (levels stacked under the building). **Plan shape**: straight, bent, or a cross-shaped burial chamber. **Well shafts** across the passages. Not in Randomize yet.

## 1.19.0 — 2026-12-20
- **Pyramid extras** (all off until set): **A stair up the front** of a step pyramid; an **Entrance passage**; the **Grand Gallery**, a great stair through a true pyramid's floors; **Tomb details** (corbelled corridors, lit niches, false doors); a **Hidden chamber** under the core; **Shafts** and **Relieving chambers** in a true pyramid.
- **Randomize** no longer puts bartizans on bases that aren't castles, where they mostly looked out of place. Castles still get them, and you can still tick Bartizans by hand on any building.

## 1.18.0 — 2026-12-20
- **Pyramid** layout style: each floor stands in from the one below. A **true pyramid** has smooth 45° faces (stepped with "Pyramid faces: stepped", or with ArchitectureCraft shapes off) rising from the ground floor's walls to a glowing capstone, with a lit, walkable space under the faces round each floor. A **step pyramid** has open terraces round each floor; **Terrace depth** sets how far each floor steps in. Pick the plan, or leave it on Random to pick it from the seed.
- **Pyramid chambers**: a core in the middle, a corridor round it, passages out to the middle of each side and chambers (or halls and galleries) in the four quarters. **Floor plan** gives every floor these chambers or another room style (Spine, Campus grid, Cross). Each floor above the ground has doorways out onto the space under the faces or the terrace below.
- **Desert tomb** theme: sandstone walls with scribbled bands, gold trim and a gold capstone.
- Randomize does not pick the Pyramid style or the Desert tomb theme yet.

## 1.17.0 — 2026-12-20
- **Room sizes** (Rooms list): give a room its own width × length inside, or pick **Fit a machine** for a multiblock; walls move until the room is that size, and where they can't give enough the plot grows to fit (up to 400 blocks, though the Width and Length boxes stop at 256 and Randomize keeps to 300), on mirrored plans too. A room's mirror images share its size. On an upper floor, the ground floor grows under a sized room that needs it. In a district, each building can be given a size too, and the district grows to fit.
- **All rooms** (top of the Rooms list): one size for every room at once. Smaller rooms grow to it as far as the plot allows, larger rooms keep their size, and the notes say which rooms couldn't reach it. Its padlock keeps it through Randomize.
- **Room sizes:** when the plot is already at its 400-block limit, a sized room may take the place of a room next to it; the Rooms list and the notes say which room was removed.
- **Room sizes:** a sized room grows evenly on both sides where it can, so it stays in line with its doorways and passages and they keep their full width.
- **Room sizes:** a sized room that comes out smaller than set is now listed in the notes under the figures, with what it got and why.
- Fix: an outside entrance on a round room no longer lands on a one-block step of its curved wall, where it came out 1 or 2 blocks wide and off to one side; it goes on a straight stretch of wall wide enough for it.
- **Odd room sizes**: a wall moved to make a room odd no longer takes away a room's doorway or cuts a corridor in two, which could leave a room unreachable.

## 1.16.0 — 2026-12-20
- **Pyramid roofs** (Details, under Roof and defences; None until set): a square pyramid roof on every tower that isn't round (a castle's square and eight-sided towers, stair towers) and on a core room that isn't round, wherever nothing stands above it. **Smooth** is ArchitectureCraft slopes with hip corners; **Stepped** is steps of full blocks. It uses the Tower roofs block. Round towers, and rooms with a floor above them, are as before.
- Randomize gives pyramid roofs to about one castle in four and one other base in ten (picked from the base's seed, so its other picks are as before). Lock the setting to keep your choice.

## 1.15.0 — 2026-12-20
- **Use the planner in game.** The planner now links to the GTNH Base Planner mod, which runs this whole planner inside GT New Horizons, places the base in your world and hands it to Schematica or WorldEdit: in About, at the foot of the page and in the Export dialog. On your first visit a window tells you about it; once you close it, it doesn't come back.

## 1.14.1 — 2026-12-17
- Randomize turns on Odd room sizes for about one base in five (picked from the base's seed, so its other picks are as before). Lock the setting to keep it on or off.
- Fix: on a mirrored plan, a wall shared by two rooms now belongs to the same room as its mirror image (the larger room), so gradients and per-room wall colours mirror too. Plans that aren't mirrored are unchanged.

## 1.14.0 — 2026-12-17
- **Odd room sizes** (Plan, under Shape; off until ticked): every room's floor comes out an odd number of blocks across, both ways, so it has a middle row and column. No other setting changes: an even footprint is made odd (a block bigger), and walls move a block where a room needs it, with corridors keeping their width. Where a wall can't move, the room gives up a block and the wall stays put, a block thicker. Works with every layout style, upper floors and mirrored plans.

## 1.13.1 — 2026-12-17
- Fix: the Randomize message shows in the top left corner of the 3D view, inside it, so it no longer covers the buttons above the view.

## 1.13.0 — 2026-12-17
- **The 3D view fits and centres the build.** Until you zoom, each new plan (from Randomize or a size change) fills the view and sits in its middle, instead of snapping to a whole zoom step that could leave much of the view empty. Once you use − or +, your zoom stays through new plans; the new ⤢ button goes back to fitting.
- **Blocks panel rebuilt around a picture of the build.** A cutaway of your base, drawn in its own blocks, sits above the parts: click a wall, floor, pillar or light in it (or its numbered pin) to choose that part, then **Change block…**, or double-click to go straight to the picker. Parts are sorted into groups (Walls, Floors and ceilings, Lights and glass, Stairs and basement, Slopes and supports, Outdoors, Castle) that fold away and still show their colours. Gradients are added from the part they belong to. The theme shows as one card with its colours; **Change theme…** opens a window of every theme with a strip of its blocks. **Hide picture** folds the cutaway away.
- **New layout and GregTech factory look.** The long sidebar is replaced by an icon rail (Plan, Floors, Blocks, Details, Lighting, Rooms, Materials, About) that opens one section at a time, with groups you can fold. A finder at the top of the panel jumps to any setting. Castle options and per-floor plans open in movable windows, and placement and downloads moved into an Export dialog. Randomize options sit in a menu beside the Randomize button. On phones the rail is a bar along the bottom and each section opens as a sheet. The look is dark slate with steel frames, hazard stripes and a pixel font for headings (light mode is a grey machine GUI). Every setting from the old sidebar is still there; plans, share links and project files are unchanged.
- **Fixes and phone polish for the new layout.** Room names in the Rooms list have room again (the name box was squeezed to a few letters, in the old layout too). The corridor and rooms labels keep their padlock when they switch to road width and buildings. The Plan summary says buildings for district styles. On phones every rail button fits, and padlocks, group headers, checkboxes and the menu button are bigger to tap. Long dropdown text ends in an ellipsis, and block rows in the Blocks panel are more compact. Windows move down out of the way of the Randomize message instead of hiding it.

## 1.12.1 — 2026-12-17
- Grass blocks (and mycelium, podzol, farmland and dirt paths) show their top texture on top in the layer, 3D and free views, not the side texture with its strip of dirt. Their sides are unchanged.

## 1.12.0 — 2026-12-17
- **Water** (Details, off until ticked): still water, 2 deep and flush with the ground, in a coping of the base block: a pool in each plaza and in a walled yard, with a fountain (a column with a lamp on top) in a large one; on a large lawn a canal with a footbridge across the middle, on a smaller one a pond; and a pool filling each open courtyard of the ground floor. Every water block is held in on each side and below, and none comes within 2 of the plot's edge, so nothing spills when the schematic is pasted. With water the schematic goes 2 blocks below the ground.
- **Fill the moat with water** (Castle, with a moat): 2 deep, below the kerb, held in by the banks. The note to fill the moat yourself shows only when it is left dry.
- Randomize gives water to about a quarter of the bases with open ground or a courtyard, and fills about two moats in three.
- The castle plan's shared features are all done (CASTLE-PLAN.md).

## 1.11.0 — 2026-12-17
- **Grand entrance** (Details, off until ticked; not on districts): a pylon 3 × 3 either side of each outside doorway, 3 blocks above the wall, with a lamp on its front and a finial on top, and a lintel across the front between them. Where an upper floor overhangs the doorway, it is left out there. On a castle only the main doors get them: the keep's or great hall's, the outermost gate and a concentric castle's inner gate, never in the moat.
- **Perimeter wall** (Details, off until ticked; not on castles): a wall 4 high along the plot's edge, with taller posts at the corners and every 8 blocks (each with a lamp), and one gate with taller gate posts and a lintel over it when it is 9 or less wide. On a single building the plot grows to make room, the open ground inside becomes a paved yard, and a walk runs from the gate to the entrance. On a district the gate is where a road (or else a path) meets the plot's edge, and street lamps in the gate are taken away.
- **Bent approach** (with the perimeter wall, on single buildings): the gate is moved along the wall away from the entrance, so the walk turns before it reaches the door.
- Randomize gives about one building or castle in six a grand entrance, one base in ten a perimeter wall, and half of those walls a bent approach.

## 1.10.1 — 2026-12-17
- Fix: auto-lighting now lights roofs and terraces too (the open tops of the building, the roofs of lower parts, tower tops and wall-walks), where mobs could spawn before. Like the floors, a roof gets glowbrushed blocks on a diagonal grid 12 apart first, then its darkest spots are filled in; on a mirrored plan each roof light is mirrored. Glass, slopes and the tops of parapets, merlons and bartizans are left alone. Existing plans with auto-lighting on get these roof lights.
- Fix: light is now worked out for the air just above the top of the building, so the highest roof is checked and lit, and light can pass over a parapet.
- The ratchet's dark-roof figure now counts the highest roofs too (they were left out before, about two thirds of all roof). Over its 90 bases, dark roof spots go from 54,370 to 317 (the tops of parapets and merlons); auto-lighting adds about 2,700 more lights for them.

## 1.10.0 — 2026-12-17
- **Eight-sided rooms** (two new choices under Room shape: Eight-sided, and a mix of eight-sided and rectangular): each room 7 or more across has its corners cut off at 45°. Older plans keep their room shape.
- **Lamps in roof parapets** (a new switch under Lighting, off by default): a lamp in the parapet, or in the merlons with battlements, every light spacing, so roofs and terraces are lit from their edge.
- Randomize gives about one base in eight eight-sided rooms and one in three lamps in its parapets.
- Fix: where the top of an outside wall steps down beside a lower one, its 45° cut no longer ends open to the air; that piece is a plain block. This removes 5 of the 16 slope seams on the ratchet's random bases, and changes those plans where it was wrong.
- Fix: machine pads in an eight-sided room (a castle's eight-sided towers too) keep clear of its cut corners, with the walkway round them.
- The ratchet has a new figure: dark spots on roofs and terraces, where mobs can spawn (auto-lighting doesn't light roofs).

## 1.9.0 — 2026-12-17
- **Machicolations, bartizans and talus on every building** (each off by default, so older plans build as before). The three castle details moved from the Castle group to Details, and now work on any style. Machicolations make the parapet jut out on corbels all round the roof. Bartizans put a turret on each square outside corner of the roof. The talus puts a sloped foot along the outer walls. A building that comes right up to the plot's edge gets 1 or 2 blocks of open ground added round it to make room. Castles build as before.
- Randomize gives about one building in eight machicolations, one in eight bartizans and one in six a talus.
- Fix: with shapes off and a gradient over the whole outside, a talus's stair blocks stay stairs instead of turning into full blocks.

## 1.8.0 — 2026-12-17
- **Stair towers** (a new setting, off by default, so older plans build as before): on cross, ring, spine and campus grid buildings of 2 floors or more, the stairs move out into one, two or four towers that stand out from the outer walls, each with a spiral stair and a doorway into the building on every floor. The rooms keep their floor for machines. With stair towers, floors don't overhang.
- Randomize gives about one in four of those buildings stair towers.

## 1.7.1 — 2026-12-17
- Fix: auto-lighting no longer stops after 400 lights, so the largest bases (big castles, rings, warehouses, towns and villages, about one random base in 16) no longer end with dark spots. The most any random base needs is about 750.
- Auto-lighting lights open outdoor ground on a diagonal grid 12 apart first, then fills what is left: about 14% fewer lights on the ratchet's bases. The hidden outdoor lights of an existing plan with outdoor ground move to the grid.

## 1.7.0 — 2026-12-16
- Two new castle plans (pick them under Castle plan; "Picked from the seed" still picks a keep or a quadrangle, so older plans build as before):
  - **Concentric**: two rings of walls. The lower outer ring runs round an outer ward of lawn; the inner ring has its own gatehouse in line with the outer one, and a keep or ranges of rooms inside. Needs a plot about 96 × 96 or more.
  - **Two wards**: a cross wall with waist towers and a Middle Gate splits the bailey across the plot's long side. The gate leads into a working ward with a great hall; the keep stands in the far ward. Needs a plot 84 or more long.
  - On a plot too small for the plan, the castle is a keep and bailey, and the planner says why.
- Randomize now and then picks Concentric for a big castle and Two wards for a long one.
- Fix: a castle no longer shows the note that the atrium needs floor 2 to have its own plan (a castle has no atrium).

## 1.6.0 — 2026-12-16
- Castle towers and details, each off (or Auto) until set, so older plans build as before:
  - **Eight-sided** castle towers.
  - **Tower roofs**: pointed roofs on every tower, square and eight-sided ones too, or battlements on every tower.
  - **Flanking towers** set into long walls.
  - **Machicolations**: overhanging battlements on corbels on the towers and gatehouse.
  - **Bartizans**: small corner turrets on square towers.
  - **Talus**: a sloped foot along the outer walls.
- **Arrow slits** and **Cross slits** for Exterior windows, in any style.
- Randomize gives some castles these details.

## 1.5.0 — 2026-12-16
- Castle gate and moat options, each off until ticked so older plans build as before:
  - **Gatehouse**: a stepped arch over the gate, a half-raised portcullis in the outer doorway, and murder holes in the gate passage's ceiling.
  - **Barbican**: a walled passage in front of the gate.
  - **Dry moat** round the castle, with a lit bed and stone banks. Fill it with water yourself once the castle is built.
  - **Drawbridge** over the moat, with chains to the gate. Without it, an earth causeway crosses the moat.
- New block parts for the portcullis and the drawbridge's deck, beams and chains.
- Randomize gives some castles these parts.

## 1.4.0 — 2026-12-16
- New layout style **Castle**: a curtain wall round a bailey, with corner towers, a gate between two gate towers and, in the Keep and bailey plan, a keep in the yard; the Quadrangle plan puts the ranges round an open courtyard. Wide walls hold rooms, narrow ones a wall passage; the towers open onto the wall-walk. Towers can be round, square or mixed.
- New **Battlements** setting under Heights: crenellations on roof edges, lit by lamps in the merlons. Castles have them by default; other styles only when chosen, so old plans don't change.
- New **Castle** theme: Twilight Forest castle brick.
- Randomize builds a castle about one time in 13, and adds battlements to other styles now and then.

## 1.3.1 — 2026-12-16
- Wall light bars stop under the top band, so the neon trim (or the top accent band) runs unbroken along the wall. The lower accent band still runs behind the bars.
- Service floors have no light bars: from outside they are a plain band of wall between the floors.

## 1.3.0 — 2026-12-16
- Randomize gives buildings of 3 floors or more one of the massing styles about half the time. Other random picks are unchanged.

## 1.2.0 — 2026-12-16
- **Massing** for buildings of 2 floors or more: **Stepped terraces**, **Hero tower** or **Skyline**. The core rises all the floors and the rest less, so a base reads as several volumes with roof terraces. Off by default; old share links build as before.
- **Machines** in the 3D and Free views: outlines of real GregTech multiblocks on machine pads, sized to fit and no later than My progress. Shown only, never exported.
- Fix: a round room with a spire roof now has a roof over the straight passage into it, too (it was open to the sky).
- Fix: when two floors could not be joined at all, the planner now tries other variations of the upper floor, as it already did for floors joined only by a ladder.

## 1.1.0 — 2026-12-16
- **Machine pads** floor design: square pads sized for GregTech multiblocks, framed by a border for hatches and pipes, with walkways between. **Machine pad size**: 3 to 15, or Auto from your My progress stage.
- Multiblock sizes for the whole pack measured from the game (`data/gtnh-2.9.2-multiblocks.json`).

## 1.0.0 — 2026-12-16
The first numbered release: everything in the planner up to today. The dated entries further down came before version numbers.

## 2026-12-16
- Sloped shapes follow wall and tower-wall gradients: roof edges, chamfers and angled corners take the gradient step for their own height, so outsides have no strips of the old colour.
- Angled room corners carry the walls' skirting, accent bands and neon trim round the corner, as the 45° outside corners already did.

## 2026-12-15
- Block list reads every block's texture and details from the game, so every block in the pack can be picked.
- Colour finder in the block picker, and a gradient maker for each part of the build (walls, tower walls, floors, ceilings, domes, spires).
- Palette generator beside the theme presets: a full set of blocks from one colour.
- Illustrated how-to for colours, palettes and gradients (COLOURS.md), linked from the planner.
- Wall gradients can run over the whole outside of the building instead of repeating per floor.
- Progression tiers: each block's tier (Stone Age to UHV+) worked out from the pack's recipes.
- **My progress:** pick your stage; blocks past it are greyed in the picker, themes show their tier, **Adapt to my tier** swaps in blocks you can make, an "I can make it" filter, and the randomizer, warnings and CSV export follow your stage.
- Tier fixes: stripped logs are Stone Age, and planks need their own log.

## 2026-12-11
- Mirrored districts: round rooms no longer empty buildings that cross the mirror line.
- **No light sources** switch for bases with no lights at all.
- Wall light bars spread evenly along each wall panel.

## 2026-12-10
- **Fill around the basement with earth.**
- **Facing:** turn the exported build, slopes, stairs and ladders included.
- Easier README with a quick start, and the full guide in GUIDE.md; CHECKS.md reorganised to be easy to scan.
- Phone layout: pinned view, section chips, one section open at a time.
- Faster auto-lighting, Randomize and spiral stair search, with the same results.
- Free view: a Lighting switch shades the build by block light.
- Tests run on every push, with a ratchet that stops quality figures getting worse.

## 2026-12-09
- **Symmetric** toggle next to Randomize, later split into Mirror one axis and Mirror both axes; mirroring for wizard towers and for Warehouse, Industrial, Cityscape and Town square districts.
- Default footprint of 64×64 on first open.
- Chunk counts in the stats bar, and a Chunk borders toggle in the layer view.
- GitHub source link, a schematic button by the export, and a credits footer.
- Sloped edges made continuous, with a soft seam check; **Allow slope seams** lets Randomize keep bases with breaks.
- Square room corners capped with the bevelled inner corner.
- Thickened Glass for outside windows and courtyard glass in every theme.
- Cut outside corners run flush through floor slabs and carry the wall stripes round them; the base line runs round them on service floors.
- Room floor designs laid in a final pass, with lights on an even grid.
- Outdoor ground lights in districts hidden as glowbrushed blocks; option to leave out light poles. Poles stand only on curbs, evenly spaced and mirrored. No more centre lines on roads.
- Glowpainted lights in domes.
- **Wizard towers** layout with spire roofs on circular rooms, and hanging turrets on upper floors.
- Fixed stairs blocking doorways in round rooms and spirals cut off upstairs.
- New classic and magical themes replace Stone and quartz and Reactor; mossy blocks dropped from theme defaults.
- **Free view** tab: the build in 3D, turned to any angle.
- Overhang pillars spaced evenly along each edge and mirrored with the floors; no half-built plinths under cut corners.

## 2026-12-08
- The browser base planner: layout generator, block picker, lighting check and schematic export.
- Optional service basement and service floors for cables and pipes.
- Multiple floors, each with its own plan, always joined by railed staircases.
- Atriums, overhangs on pillars, usable upper rooms and ArchitectureCraft slopes; roof edges and outside corners cut into the building, capped with the bevelled outer corner.
- Doorway width applies to every doorway.
- **Pavilions** layout: separate rooms joined by hallways, as glass skybridges, and floating skybridges.
- Reordered settings panel and a checked randomizer that can keep locked settings.
- Light and dark mode switch.
- Circular rooms with flat or domed roofs; room shape set per floor.
- Schematics load in WorldEdit as well as Schematica.
- ArchitectureCraft shapes drawn from the mod's own models, and real block textures in the preview, with credits.
- Nine themed block palettes.
- Support pillars under overhangs dressed as columns: plinth, capital, sloped flares, lamp band and a themed cap, with a pillar spacing slider.
- CHECKS.md: a plain-language list of every check and test.
- District layouts: warehouse, industrial, city, village, town and suburb.
