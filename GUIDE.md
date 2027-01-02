# GTNH Base Planner: full guide

Everything the planner can do, section by section. For a quick overview, see the [README](README.md).

**Contents**
- [The page](#the-page)
- [Step by step](#step-by-step): small detail, monuments, doors, a factory, tunnels, your own patterns and models, and getting it into the game
- [Randomize, Mirror and Locks](#randomize-mirror-and-locks)
- [Layout](#layout)
- [Floors](#floors)
- [Overhangs and pillars](#overhangs-and-pillars)
- [Service basement](#service-basement)
- [Service floors](#service-floors)
- [Heights, floor designs and details](#heights-floor-designs-and-details)
- [Blocks and themes](#blocks-and-themes)
- [Angles (ArchitectureCraft)](#angles-architecturecraft)
- [Lighting](#lighting)
- [Tiles: small detail](#tiles-small-detail)
- [Rooms](#rooms)
- [Views](#views)
- [Materials](#materials)
- [Placement and export](#placement-and-export)

---

## The page

- **Sections**, down the left (along the bottom on a phone), in the order you'd decide things:

  | Section | What's in it |
  |---|---|
  | **Plan** | Layout style, footprint, rooms, doors and the seed |
  | **Floors** | Storeys, basement, service floors, ceiling heights |
  | **Blocks** | My progress, themes, the block of every part, gradients and palettes |
  | **Details** | Floor designs, windows, roofs, defences and slopes |
  | **Light** | Light sources, their spacing, light levels |
  | **Tiles** | Small detail made with LittleTiles, monuments and tunnels |
  | **Rooms** | Name, size, colours, floor and centrepiece of each room |
  | **Materials** | The blocks to gather |

- **Pictures:** Plan, Details and Tiles show a picture. Click a part of it to see that part's settings, then a setting to see a picture of every choice.
- **Find a setting** looks through every section, choices included. Try "gears" or "garage".
- **? Guide** beside a section's name opens its part of this guide.
- Options that don't apply are hidden. For example, the hallway settings only appear for Pavilions.
- **On a phone** (or any screen under 980 px wide):
  - the view stays pinned at the top while the settings scroll under it, so you see each change as you make it;
  - **View S / M / L** sets how much of the screen the view takes, and is remembered.
- **Light and dark mode:** the Auto / Light / Dark switch at the top. Auto follows your device. It's kept in this browser only, not in plans or share links.

---

## Step by step

Short walk-throughs of the things people ask about most. The in-game mod has the same sections and settings, so they work there too.

### Turn on small detail

1. Pick a theme in **Blocks**.
2. Open **Tiles** and set **Fine detail** to **Match theme**. The base gets that theme's own set of lit lines, lanterns, signs, furniture and more. Change the theme and the details change with it.
3. To change something, click a part of the picture (walls, floors, windows, outside and so on). Its details are listed under it, and the numbers show how many are on.
4. Click a detail to see a picture of every choice, and click one to use it. The rest of the set stays; **Fine detail** now says **By hand**.
5. **Match theme** brings the theme's set back.

<img src="docs/img/howto/tiles-tab.webp" width="820" alt="The Tiles section: a picture of a room with the number of details on for each part, and the base beside it">

**Randomize** follows the switch: with **Match theme** on, each random base has the details of its new theme. With **Off**, no LittleTiles are used at all.

### Place a monument

1. In **Tiles**, click the sculpture outside the building in the picture, then **Monument**.
2. Pick a design, or **To suit the theme**. The buttons at the top show one family, and **Find** looks by name.
3. Under the pictures, set its **size** (12 to 35 blocks across) and where it **stands**: wherever it fits best, before the main entrance, in a courtyard, or in a **grand hall** in the middle of the base, open to the roof.

The plot grows if it needs the room. If a monument can't stand where you asked, a note under the figures says so.

<img src="docs/img/howto/gallery.webp" width="640" alt="The gallery of monuments, with a picture of each"> <img src="docs/img/howto/monument-dragon.jpg" height="440" alt="The dragon monument">

### Doors, seats and beds that work

1. In **Tiles**, click the doorway in the picture, then **Doors that open**: outside doorways, inside ones, or every doorway.
2. Pick a **Door design**, or leave it to the theme. The **garage door** and the **round vault door** need doorways 3 or more wide and high: set **Doorway width** in Plan and **Doorway height** in Floors.
3. For **chairs** and **beds**, click the centrepiece in the picture (Furnishings). **Detailed ladders** are with the pillars and stairs.
4. In the game, right-click to open a door, sit or sleep.

Doors need the [in-game mod](https://github.com/DruidicData/GTNH-Base-Planner) (on a server, there too): it tells LittleTiles where the hinges are when you come near. Chairs, beds and ladders work without it.

<img src="docs/img/howto/vault-door.jpg" width="520" alt="A round vault door">

### Build a factory

1. In **Blocks**, pick the **Modern factory** or **Brick foundry** theme. Any other theme works too.
2. In **Plan**, pick the **Factory** layout, then a **Factory plan**. Set the **width** and **length**: a Long hall has everything from about 48 × 64, Twin halls need about 64 × 64.
3. Set **Machine pad size** to the largest multiblock you want to fit, or leave it on **Auto** to follow My progress. The hall's floor is marked out in bays of that size, and a note under the results says how high a machine fits on them. For taller ones, turn on **Basement** and **Machine pits**.
4. Still in **Plan**, open **Factory: hall and outside** for the roof, chimneys, trusses, **catwalks** and a **travelling crane**.
5. For something to see from far away, pick a **Giga structure** in **Tiles**, under **Outside** (Fine detail can stay off): the **Captive star** over the hall, or **Accelerator rings** round the building. (The star works on most other layouts too.) They are the largest thing in the planner, so give it a few seconds to draw.
6. Add **Yard pieces** or something **Round the plot** under Grounds, and a **Roof sign** under **Tiles**.

<img src="docs/img/howto/factory-foundry.jpg" width="500" alt="A Brick foundry factory with a saw-tooth roof, chimneys and an ore railway round the plot"> <img src="docs/img/howto/factory-hall.jpg" width="500" alt="Inside the machine hall: marked bays, galleries on both sides and a crane under the roof"> <img src="docs/img/howto/factory-catwalks.jpg" width="500" alt="Catwalks on two floors over the machine bays, with stairs between them">

<img src="docs/img/howto/giga-star.jpg" width="500" alt="The Captive star held over a factory by four lattice arms"> <img src="docs/img/howto/giga-rings.jpg" width="500" alt="Three Accelerator rings round a factory">

### Connect buildings with tunnels

- **Pavilions:** keep **Glass skybridges** on in Plan, then choose a look for **Glazed tunnels** (Tiles, Outside).
- **Ring and Cross:** the same setting puts tunnels over the corridors that cross the courtyards.
- **Cityscape, Village, Town square, Suburb, Warehouse and Industrial:** choose **Tunnels in place of streets** instead. The roads become lawn, and tunnels lead to the front doors.

For ceilings inside a building, see **Corridor ceilings** (Tiles, Ceilings): vaulted, or glass under the open sky. **Round crossings** (Plan) opens the places where corridors meet on Ring and Grid.

<img src="docs/img/howto/glazed-tunnels.jpg" width="520" alt="A glazed tunnel with a round bay">

### Draw your own pattern

1. In **Tiles**, open **Floor borders in rooms**, **Floor medallions**, **Wall panels**, **Pattern in the accent bands**, **Ceiling pattern** or **Pattern along the outside**, and pick **Your own pattern**.
2. A grid of 16 by 16 shows below the pictures. It is one block of the pattern; the small picture shows how four of them fit together.
3. Click a colour, then draw. **Drawing with** says which colour you have, and you can use as many as you like. **Theme** follows the theme, **Room light** glows in the colour of the room's light bars, and the rest are plain or glowing.
4. **Mirror** draws both halves at once. **Erase**, or the right mouse button, takes pixels away.
5. Each detail has a drawing of its own. **Copy from** takes one over from another detail. **Copy code** puts the drawing on the clipboard: paste it in the box over the grid in another plan, or in the mod.

<img src="docs/img/howto/pattern.webp" width="640" alt="The grid to draw a pattern on, with its colours">

### Add your own sculpture or 3D model

1. In **Tiles**, open **Monument** or **Centrepiece** and choose **Your own**.
2. For a 3D model, first set how many **blocks long** it should be, 1 to 24.
3. Click **Add a file…** and pick one of these:
   - a `.schematic` of something you built in the game, saved with WorldEdit or Schematica. LittleTiles, ArchitectureCraft shapes and full blocks come back as you built them, with the south side to the front;
   - a 3D model: `.obj` (add its `.mtl` too, for the colours), `.stl` or `.vox`. It is cut from dyed concrete.
4. Pick it in the gallery, like any other piece. A room can have its own under **Rooms**.

A piece can be up to 29 blocks wide and 48 high, and a plan holds up to 8. The file is read on your own computer. The piece is kept in the plan. A share link has it too, and gets longer, if it stands somewhere in the base. In the mod, put the file in the game's `schematics` folder and it is listed under **Your own**.

<img src="docs/img/howto/own-piece.webp" width="500" alt="The Your own part of the monument gallery"> <img src="docs/img/howto/own-3d-model.jpg" width="500" alt="A 3D model of a rubber duck as a monument">

### Change rooms on the map

1. Open **Rooms** and click a room on the small map, or on the plan in the **Layers** view.
2. Change its name, floor, centrepiece, colours or size under the map. **Machine** gives it room for a multiblock.
3. To change several at once, press **Pick several** (or hold Ctrl) and click them, or use **Whole floor** or **Same kind**.
4. **Copy look to…** gives a room's colours, floor and centrepiece to the rooms you click next.

<img src="docs/img/howto/rooms-map.webp" width="300" alt="The map of the rooms, with the room picked under it">

### Get it into the game

| You have | Do this | Small detail (LittleTiles) |
|---|---|---|
| **The mod**, operator or creative | **Place here**, press Enter to lock it, then **Build now** in Export | Built with the rest |
| **WorldEdit** | `//schem load <name>`, then `//paste` (with the mod the base is on your clipboard already) | Pasted with the rest |
| **Schematica** | Load the file and build or print it | Shown from version 1.12.9-GTNH; its printer can't place it |
| **The mod, in survival** | Build the plain blocks first, then press **Place tiles** and walk through the base | Placed round you, paid for from your inventory |

Set **Facing** before you download. More in [Putting it in your world](README.md#putting-it-in-your-world) and the [mod's page](https://github.com/DruidicData/GTNH-Base-Planner#using-it).

### If the game or the planner gets slow

Every tile takes some of the game's speed. In **Tiles**:
- set **Amount** to **Focal points** or **Rooms and fronts**;
- lower **Most tiles**: whole kinds of detail are left out, the least important first, and a note says which;
- make the monument smaller: half the size takes about a quarter of the tiles;
- **Worn stone** uses a lot of tiles on a large base.

Schematica's preview of a large, detailed base can stutter. WorldEdit and **Build now** don't have that problem.

---

## Randomize, Mirror and Locks

### Randomize
Picks random values for every setting, within ranges that suit each other. For example, the room count suits the footprint, and doorways are never wider than corridors.

Each random base is built and checked first. It's thrown away if:
- a room can't be reached;
- a room is too small to use, or a floor has no rooms;
- a floor is reached only by ladder;
- the build has any other warning;
- a floor spot is dark enough for mobs;
- it doesn't fit between Y 1 and Y 255 at your placement.

It tries up to 15 times; about nine in ten pass. **Undo** steps back through up to 20 earlier settings.

About one random base in thirteen is a castle, with its plan and towers picked from its seed, and often a gatehouse, a barbican or a moat (most moats with a drawbridge), flanking towers, machicolations, bartizans, a talus, a tower roof, arrow or cross slits, and now and then eight-sided towers. Now and then another building gets battlements; about one in eight gets eight-sided rooms, one in three lamps in its parapets, one in eight machicolations, one in eight bartizans, one in six a talus, and one in ten pyramid roofs (one castle in four).

About one base in sixteen each is a pyramid, a tomb or a necropolis, with its plan and options picked too, and about two in five of those take one of the Desert tomb, Tomb world and Jungle temple themes. About one other base in twelve takes Brick foundry or Modern factory. The pyramid features for any layout (corbelled ceilings, wall niches, obelisks, talud-tablero, ridge lines, the panelled wall, the causeway and crypt levels) turn up now and then, more often on pyramids and tombs. Roof combs come only on temples. Mirrored bases get pyramids and necropolises but no tombs. A necropolis needs a plot of at least 104 × 120, so a smaller locked width or length rules it out.

### Mirror
Two switches below Randomize. Only one can be on at a time.

| Switch | Effect |
|---|---|
| **Mirror both axes** | Left matches right *and* front matches back. |
| **Mirror one axis** | One way only: left to right on a wide plot, front to back on a long one. On a square plot the seed decides. |

- Doorways and entrances mirror too. Doorways sit exactly mid-wall, so the room count may come out slightly different from what you set.
- Works with Cross, Ring, Spine, Grid, Wizard towers, and the Warehouse, Industrial, City and Town districts. Pavilions, Village and Suburb ignore it.
- In districts, roads, yards and lawns mirror too. A building that the mirror line would cut short becomes lawn.
- Wizard towers always mirror left to right with one axis, so their side turrets come in pairs.
- **Stairs are not mirrored.** They go wherever they fit.

### Locks
Every setting Randomize changes has a padlock. A locked setting keeps its value, and the random picks around it are made to fit it.

- Some locks cover more than one setting:
  - the floor count locks the per-floor plans;
  - the block preset locks every block;
  - the per-room colour switch locks room names and colours.
- The padlock on a section header locks the whole section. It shows an outline when only part is locked.
- Locks are saved with the plan. Undo doesn't change them.

---

## Layout

### Single-building styles
| Style | What you get |
|---|---|
| **Cross** | A central hub with four arms and corner rooms. |
| **Ring** | A core inside a ring corridor, rooms around the outside. |
| **Spine** | Rooms off a main corridor. |
| **Grid** | A block of rooms on crossing corridors. |
| **Wizard towers** | A round main tower, with slimmer turrets beside it (one per four rooms). See below. |
| **Pavilions** | Separate room blocks joined by hallways. See below. |
| **Factory** | One tall machine hall with side bays, galleries and a loading dock. See below. |
| **Pyramid** | Floors that step in as they rise, under sloped faces or round open terraces. See below. |
| **Tomb** | A building on the surface over 1 to 4 levels dug into the ground, with earth all round. See below. |

**Wizard towers**
- Every room is circular, every floor repeats the ground floor, and spiral stairs join the floors.
- Picking it switches dome roofs to wizard tower spires.
- **Hanging turrets on upper floors** (on by default): a smaller turret juts out from the top floor (or top two). It has no pillars underneath. A pointed corbel ending in a glowing pendant hangs below it instead. With **Fine detail** on it is a smooth carved cone with ribs and rings.

**Factory**
- The **machine hall** runs along the plot's longer side and is open through every floor, up to a flat roof with roof lights. Its floor is marked out in bays for machines, with walks between them; nothing stands on a bay or hangs over it. **Machine pad size** sets how large the bays are (**Auto** follows My progress).
- **Side bays** cut into rooms stand on both sides, on every floor. Upstairs they open onto railed **galleries** along the hall: **both sides**, **one side** or **all round**.
- The front (the south end, or the east end on a plot wider than long) has the lobby, the stairs and offices, with a **control room** upstairs behind a window onto the hall.
- **Factory plan**:
  - **Long hall** (the start setting): one tall hall with side bays and galleries, as above. From 48 × 64.
  - **Twin halls**: two of them side by side with an open court between, a low house with the lobby at the court's front and a passage across its back on every floor. Each hall has side bays on its outer side, and a crane of its own if you ask for one. A courtyard monument can stand in the court. From about 64 × 64.
  - **Saw-tooth works**: a wide hall one floor high on rows of pillars, for many small machines, with the floors above over its front only. From about 48 × 48.
  - **Stepped works**: offices and labs in floors that step back over a hall on the ground floor. Needs two floors or more. From about 48 × 48.
  - **Picked from the seed**: one of those that fit the plot.
  - A plan that does not fit (large machine pads need a larger plot) is laid out as a Long hall, and a warning says so. So is any plan with both mirror axes on.
- **Frame spacing**: 7, 9 or 11 clear blocks between the hall's columns. The walls between the side bays stand on the same lines on every floor. **Auto** picks what suits the bays.
- **Rows of machines**: one, two or as many as fit.
- **Catwalks through the hall**: open gratings 3 wide with railings, from gallery to gallery on every floor above the ground. **A network** has a long level run on each floor, straight ways in from both sides, a high run near the roof where there is room, stairs between the floors where runs cross or reach a gallery, and stairs down to the floor. **One way across** is a single run, with one flight up to the next floor. They pass between machines, never over one. The seed picks the routes.
- **Catwalks made of** (with catwalks on, in any layout): **the theme's own blocks**, or the **Catwalks mod**'s steel gratings, plain or **with caution tape**. The mod's gratings have their own railings and hang in the air, take no detail tiles, and mobs can't spawn on them. The lit ones are a plain one with a Rope Light on it. Columns from the same mod stand under the long runs. Stairs between floors stay stairs, as the mod has none.
- **Painted floor lines**: thin **yellow** or **white** lines and arrows from the Modern Markings mod round the machine bays, along the walks and across the dock, in place of the rows of accent blocks. They need a whole block under them, so place the floor first.
- **Control room**: **Art Deco** makes the one over the front a 1930s one: a horseshoe desk of lamps and switches, a wall of dials between pilasters, an inlaid floor and, in a room 5 blocks high or more, a ceiling of light. Needs two floors.
- **Machine pits**: **every other bay** or **every bay** opens down to the basement, with a striped edge and a railing. A machine in a pit stands on the basement's floor, so it can be taller by the basement's height. Needs **Basement**.
- A note under the results says how high a machine fits on the pads, and in the pits.
- **Plan → Factory: hall and outside** (the first four start as **To suit the theme**, the last two are off until you pick them):
  - **Hall roof**: flat with roof lights, a **monitor** (a raised strip with glass sides), **saw-tooth** (glass-backed teeth, one for each bay between frames), a **gable** over a row of high windows, or a round **barrel** vault. A raised roof is open to the hall below, and a very wide hall gets several side by side. The rest of the building keeps its flat roof. With ArchitectureCraft slopes off it is built from whole blocks.
  - **Roof trusses**: none, plain or arched, one on every frame. Under a flat roof they hang 2 blocks below the girders, and only where a machine 7 high still fits; a raised roof holds them above the girders, so they take no height.
  - **Outside piers**: buttresses, paired fins or thick corner piers. The plot grows by 1 or 2 blocks each side for them.
  - **Chimneys**: 1 to 4 in a row beside the hall, over the Boiler House where there is one, hollow, and **square with bands**, **round** or **fluted**. A plan mirrored both ways has half on each side.
  - **Travelling crane**: one or two, on rails along both sides of the hall right under its roof, each with a bridge, a trolley, a hook and a driver's cab. It stands between two machines, so it takes no height from them. In Tiles the hook and the cab are drawn finely.
  - **Conveyor bridge** (Twin halls, two floors or more): a closed passage over the court from one hall's galleries to the other's. It slopes up a floor in a factory of three floors or more; with two, or on a mirrored plan, it is level.
- **Loading dock** (on by default): large doorways at the back under a canopy, onto a paved yard inside the plot. Small plots have none, nor plans mirrored both ways, which get a front at each end instead.
- **Rail siding at the dock** (off until ticked): a track along the far edge of the loading yard, with a train of ore wagons at a loading tower, and a raised platform with lamps and goods. A side 26 blocks long or more has room for it (42 on a mirrored plan); the plot grows by up to 8 blocks.
- The plot may come out a block larger one way, so the hall has a middle line. From about 48 × 64 everything fits; a smaller or narrow plot has one gallery or none, and a warning says so.
- No massing, overhangs, atrium setting, round rooms or set room sizes in a factory, and its upper floors have no style of their own. Randomize picks it about as often as any other layout, more often than not in one of its two themes. The **Modern factory** and **Brick foundry** themes suit it.
- Its centrepiece stands in the lobby, as the hall is kept for machines. The **Industry** group has six made for it: a ladle, a steam hammer, a blast furnace, a turbine, a forging press and a distillation column.

**Pyramid**
- **Pyramid plan**: a **true pyramid** has 45° faces from the top of the ground floor's walls to a capstone; each floor stands one floor height in from the one below, so the faces just clear its walls. A **step pyramid** has an open terrace round each floor, **Terrace depth** blocks deep. A **temple** is a step pyramid with a **talud-tablero** along the foot of each floor's walls (a sloped course under a framed panel), a stair up the front with a glowing serpent head at the foot of each balustrade, and the top floor one **temple room**, its doorway on the south side. A **ziggurat** is a step pyramid with shallow buttresses along its walls, a **triple stair** (below) and the top floor one room, the **shrine**. A **Nubian** pyramid has faces twice as steep as a true pyramid's: each floor stands only half a floor height in from the one below, so more floors fit on a small plot; at its front doorway (at each doorway with Mirror both axes) is a small chapel behind a **pylon**, two broad towers with the gate between them. A **tomb-world** pyramid is as steep, with glowing channels up its corner ridges and round its faces at each floor, a blade on each corner, a deep **portal** at its front doorway (at each doorway with Mirror both axes) and a glowing crystal on a short neck for a capstone; add **Crypt levels** to put most of it below ground. **Picked from the seed** picks a true or a step pyramid.
- **Top** (two floors or more): **As the plan has it** is a capstone on a true, Nubian or tomb-world pyramid, a temple room on a temple or ziggurat, and a flat roof on a step pyramid. **Capstone** puts a small pyramid over the top floor of a pyramid with terraces. **Landing platform** makes the top floor's roof a flat pad with a ring, a cross and corner lamps, and a ladder up to it from the top floor. **Temple room** makes the top floor one room with its doorway to the front; on a true, Nubian or tomb-world pyramid the faces stop below it, so it stands in the open on a terrace. **Temple room with a roof comb** adds the crest.
- **Pyramid faces** (true pyramid): smooth slopes (ArchitectureCraft) or stepped blocks. The top three courses are the capstone, in the theme's glowing bar block.
- **Floor plan**: **Pyramid chambers** (a core, a corridor round it, passages to each side and chambers in the four quarters) or another room style. A floor too small for its style becomes one chamber.
- The space under a true pyramid's faces is walkable and lit, with a doorway out to it in the middle of each side of each floor. The floors stop before one would be too small for a flight of stairs.
- **Bands on the faces**: a course of the **Accent** block every 3, 5 or 8 courses. **Corner ridges**: the faces' corners in the frame block. **Capstone** and **Capstone size**: the glowing bar block, gold, glass or the accent block, 3, 5 or 7 across (a tomb-world pyramid has its crystal and glowing ridges instead).
- **Decay** (any pyramid): patches of the faces and outside walls in the **Worn blocks** part (Blocks), picked from the seed, and on the steep Nubian and tomb-world faces a slope missing here and there, always with a full block behind it. Nothing you walk on is touched.
- **Roof comb** (temple): a pierced crest along the middle of the temple room's roof, in three tiers, each narrower than the one below, with glowing tops. The temple room keeps a flat roof for it, even with Pyramid roofs on.
- No service floors, massing, overhangs or stair towers on a pyramid. The **Desert tomb**, **Tomb world** and **Jungle temple** themes suit it. The faces and capstone use the **Tower roofs** and wall light bar blocks.
**Tomb**
- Floor 1 is the deepest level and the top floor the building on the surface. Each level has a **stair hall** where the stairs come down, a **passage** with side chambers off it and a **pillared hall**; the deepest ends in an **antechamber** and the **burial chamber**. Earth fills round and over the levels, so the schematic meets the terrain; use the Cut slider or Layers to see inside. Floors, odd room sizes, the basement and service floors don't apply.
- **Levels below ground**: 1 to 4. **Going down**: **descending corridors** run each level on from the one above, further along the plot's longer side, down a flight at the end of its hall, with a **way back** (a spiral stair in a shaft) from the burial chamber up to a hut on the surface; on a short plot fewer levels fit. **Stair halls** stack the levels under the building, joined by flights in one stair hall.
- **Surface entrance**: a **mastaba** (a hall with a sloped foot), a **pylon gateway** (two tall pylons either side of the front), a **rock-cut front** (the hall set into a mound of earth, its front open) or a **pyramid** (the hall under a pyramid roof).
- **Plan shape**: straight, **bent** (each level's passage steps aside and back), or a **cross-shaped** burial chamber.
- **Well shafts**: a pit 4 deep across each passage but the deepest, with a walkway over it. **Crypt halls**: each passage a gallery of small identical crypts. **Tomb details** (also for pyramids): corbelled passages and false doors; tomb passages always have lit niches. **Sarcophagus** (also for pyramids): a stone chest in the burial chamber, or in a pyramid's highest core with room for it. **Serdab** (also for pyramids): a closed cell against a wall of the largest chamber, with a statue looking out through a slit.

**Pyramid extras**
- **Light slot**: a glazed slot over the front doorway, in line with openings through the walls behind it, so light falls along the passage onto a lamp in the core's far wall. Not with a stair up the front, or on a temple, ziggurat or Nubian pyramid.
- **Outside stairs** (step pyramid, temple and ziggurat): **A stair up the front** runs one straight stair up the middle of the south side, over each terrace, to the top floor, with a balustrade either side and lamps along it. It walls up any doorway it passes over. **A stair up each side** runs one up the middle of every face, as on El Castillo; each ground floor doorway behind one is kept open by a passage under the foot of the stair, along the wall, out to both sides of it. With **Mirror both axes** on, a step pyramid with an outside stair or a temple has a stair up each side, so the whole building is mirrored; mirrored front to back, it has stairs up the front and back. A temple always has at least the stair up the front. **A triple stair** (a ziggurat's, unless you set another) has one flight straight out from the front and one along the wall from either side, meeting under a gate on the first terrace, with one stair on up from there. Its terraces are at least two blocks deeper than a floor is high, whatever the Terrace depth, and the ground floor's front doorway is walled up behind it. With Mirror both axes on it is one straight stair up each side instead.
- **Entrance passage**: a short corbelled passage, three blocks deep, out from the ground floor's south doorway (or its first outside doorway), lit, with two plug blocks hung in its roof.
- **Grand Gallery** (true pyramid): a flight up the middle of each floor's south passage, out through its ceiling into the space under the faces and through an opening in the next floor's south wall, like the great stair of the Great Pyramid. It needs a passage running in from the middle of each floor's south wall; a warning says how many flights it could not fit.
- **Tomb details**: corbelled ceilings along the corridors, lit niches set into their walls, and framed false doors on long outside walls of the rooms.
- **Hidden chamber** (not with a basement): a sealed, lit chamber dug under the core, reached by a stair or ladder down from it.
- **Shafts** (true and Nubian pyramids, not under a temple room): narrow lit channels out from the top floor's north and south walls towards the faces. **Relieving chambers** (true and Nubian pyramids with a capstone): stacked low gaps and beams over the top floor's core, under a pointed roof, hidden in the masonry.

**Pavilions**
- The hallways branch out from the core without loops, so the ground between blocks always opens to the outside.
- Hallways are glass skybridges by default (a switch makes them ordinary hallways).
- **Floating bridges** (2+ floors): no hallways on the ground floor. Each pavilion has its own door and stairs, and the bridges join them higher up.

### Districts
Several buildings with streets and open ground between them. Each building has its own front door. Here the room count means "roughly how many buildings", and the corridor width sets the road width.

| District | What you get |
|---|---|
| **Warehouse** | Long warehouses on service yards, each with an office and a loading door. |
| **Industrial** | A wide main road with spur roads to factory halls, workshops and storage yards. |
| **Factory campus** | A great machine hall behind its loading yard, a tank yard with a pump house, offices on a lawn over the road and a power house with chimneys. Large plots get more halls and roads. The hall gets a raised roof, and **Yard pieces** picks what stands in the tank yard. |
| **City** | A street grid: towers, apartments, shops, parking lots, parks and plazas. |
| **Village** | A village green with a well and a hall, and cottages along winding paths. |
| **Town** | A market hall on a paved square, with shops round it. |
| **Suburb** | A main road with cul-de-sacs, houses with lawns and driveways, and a community centre. |
| **Necropolis** | A pyramid with its temples, satellite pyramids, mastabas and a sacred lake round it. See below. |

- The outdoor ground is paved in its own blocks: road, sidewalk, yard, grass, path and plaza.
- **Light poles** stand on the curbs, evenly spaced about six apart, and flank doors. The Village has no roads, so it has no poles. Turn off "Light poles in districts" to hide all outdoor light in the ground instead.
- With 2+ floors each building rises on its own, with its own stairs. Narrow ones get a 3×3 spiral stair.

**Necropolis**
- The main pyramid stands on the middle line, north of the plot's middle, half as wide as the plot's shorter side. It takes the **Pyramid** settings (plan, floor plan, outside stairs and extras) and the **Outside entrances**; only the pyramid has floors above the ground.
- Before its south face a **mortuary temple**, with doorways north and south, and a **causeway** from it to the **valley temple** at the plot's south edge, the way in. **Walled causeway**: a wall 3 high along each side, with lamps inside; off, a plain path.
- **Satellite pyramids** (0 to 3): one-room squares under a pyramid roof, in a row east of the pyramid (west too if the east has no room). Mirrored side to side, each has a twin on the west.
- **Enclosure wall**: none, single or double. A panelled wall 5 high a block in from the edge, a buttress every 4 blocks and a false door every 16 on its outside face; the valley temple stands in it as the gate.
- **Main pyramid**: north of the plot's middle, or **at the back of the plot** with a longer causeway before it and the lake beside that. **Mostly decoration**: only the main pyramid has rooms; the satellites, mastabas and temples are solid, and the way in runs straight through the two temples.
- **Avenue**: statues about every 10 blocks, or obelisks every 4, along both sides of the causeway, or **obelisks in threes** with the middle one taller. **Sacred lake**: a pool 2 deep behind the pyramid (beside the causeway when there is no room behind). **Mastaba rows**: one-room huts in rows wherever there is room, nearest the pyramid first, 40 at most.
- When something doesn't fit, it is left out with a note saying so: make the plot longer or wider. **Mirror one axis** mirrors it side to side; **Mirror both axes** mirrors the pyramid both ways and the rest side to side.

### Castle
A curtain wall round a bailey (the castle's courtyard), after real castles such as Harlech, Beaumaris and Bodiam.
- **Towers** on every corner, and a **gatehouse** in the middle of the front (south) wall: a gate passage between two gate towers, with a doorway out and one into the bailey. On a narrow plot the gate goes straight through the wall without gate towers.
- **Castle plan**:
  - **Keep and bailey**: a keep stands in the bailey, joined to the gate by a path. The wall holds a passage, or rooms where it is 6 or more wide.
  - **Quadrangle**: no keep. Ranges of rooms (7 to 11 wide) run all round inside the wall, with doors into the courtyard, and a square in the middle with a design of its own: a garden round a fountain, a water court, a statue in a colonnade or a greenhouse, by the theme or as set under **Inside the courtyards** (Details).
  - **Concentric** (after Beaumaris and Harlech): two rings of walls, one inside the other. The outer ring is lower, with towers about as high as the inner wall and a plain wall passage; an outer ward of lawn, about 8 wide, runs between them. The inner ring has its own gatehouse in line with the outer one, and a keep or ranges of rooms inside (picked by the seed). Gate parts, the barbican and the moat go on the outer ring. It needs a plot of about 96 × 96 (more with a moat or barbican); on a smaller one you get a keep and bailey.
  - **Two wards** (after Caernarfon): a cross wall splits the bailey in two across the plot's long side, with waist towers where it meets the outer wall and a **Middle Gate** through it. The gate leads into the working ward, which has a great hall (with a kitchen and stores) against one wall; the keep stands in the far ward. On a long north–south plot the cross wall runs east–west and the middle gate lines up with the gate; on a wide plot it runs north–south and the gate is in the west ward's front wall. It needs a plot 84 or more long and 48 wide; on a smaller one you get a keep and bailey.
  - **Picked from the seed** chooses a keep and bailey or a quadrangle. Randomize also picks Concentric now and then on a big plot, and Two wards on a long one.
- **Castle towers**: round, square, or round corners with square gate towers. Round towers take the "Roof of circular rooms" setting, so they can have spires.
- **Floors**: the keep rises all of them. The towers rise one fewer (all of them in a quadrangle), and the wall one fewer again. Each tower has its own stairs, and on the floor above the wall it has a doorway out onto the **wall-walk**, the wall's roof behind its battlements.
- **Gate and moat** (each off until ticked):
  - **Gatehouse**: the gate's doorways get a stepped arch. The outer one has a portcullis of bars, shown half raised with 3 clear blocks under it. Where the gatehouse has a floor above the gate passage, murder holes (bars) run down the passage's ceiling.
  - **Barbican**: a walled passage, one floor high, in front of the gate. The way in goes through it, and its battlemented roof is reached from the gatehouse. On a short plot the castle moves back to make room.
  - **Moat**: a ditch 3 deep and 3 or 4 wide all round the castle, one block in from the plot's edge, with stone banks and lights in its bed. **Fill the moat with water** fills it 2 deep, its top block left open below the kerb; the bank on the plot's edge holds it in, so nothing spills when you paste it, and the lights in the bed shine up through it. Without that the moat is left dry for you to fill once the castle is built. With a moat the schematic goes 3 blocks below the ground, with earth under the rest of the plot, so pasting it leaves no pit; place it 3 lower (WorldEdit's //paste allows for this).
  - **Drawbridge**: a lowered deck of boards on beams across the moat in front of the gate, with chains up to the gate's wall. Without it, a causeway of earth crosses the moat.
  - The blocks for the portcullis, the drawbridge's deck, beams and chains show under Blocks when these are on. Every theme starts them as iron bars, spruce boards and logs, and chains.
- **Towers and details** (each off, or Auto, until set):
  - **Castle towers** can also be **eight-sided**: square towers with their corners cut off at 45°.
  - **Tower roofs**: **Auto** leaves round towers to the "Roof of circular rooms" setting and gives the others battlements. **Pointed** puts a tall pointed roof on every tower, square and eight-sided ones too, in the "Tower roofs" block. **Battlements** gives every tower a flat battlemented top.
  - **Pyramid roofs** (under Details) put a pyramid on every square and eight-sided tower in place of a pointed roof or battlements; round towers keep theirs.
  - **Flanking towers**: a long wall gets a tower set into it (two on a very long one), standing out from the wall as far as the corner towers, so archers could shoot along it.
  - **Machicolations**: on the towers and gatehouse, the battlements stand one block out from the wall on a row of corbels.
  - **Bartizans**: a small turret with a pointed cap and arrow slits on each outside corner of a square tower's top.
  - **Talus**: a sloped foot, one block high, along the outside of the outer walls (not round the bailey), leaving doorways clear. With shapes off it is a row of stairs.
  - These three are under Details, and work on every other building too (see there).
  - **Grand entrance** (under Details): pylons with lamps and a lintel at the castle's main doors only: the keep's or great hall's door, the outermost gate (the barbican's outer door, or the gate passage's) and a concentric castle's inner gate, where there is room and not in the moat. A castle where none of those has room gets them on the gate's inner side, facing the bailey.
  - **Arrow slits** and **Cross slits** are two more choices for Exterior windows, in every style: one block wide and 3 tall, the cross with a crossbar at the middle.
- A castle has no service floors, overhangs or atrium. Its upper floors follow from its plan, so it has no per-floor plans.
- Any theme works. The **Castle** theme gives Twilight Forest castle brick, dark oak and lanterns.

### Other layout settings
- Footprint (width × length), room count, corridor width, doorway width, which sides get entrances.
- A core room or an open courtyard at the centre.
- **Seed:** the same seed always gives the same plan. Shuffle it for a new variation.
- Leftover gaps become courtyards, open to the sky or with a glass roof (**Courtyards**, under Details). Choose the roof if you put machines there: rain can make them explode.

### Room shape
- Rectangular, circular, a mix, or a circular core only; or **eight-sided**, or a mix of eight-sided and rectangular.
- An eight-sided room is its rectangle with the corners cut off at 45°, each cut about 0.29 of the shorter side, so the eight sides come out near equal (a long room's two long sides stay longer). With shapes on, the cut walls are smooth 45° slopes. Eight-sided rooms have flat roofs, not domes.
- A long room becomes a stadium shape (straight sides, round ends).
- Only rooms at least 7 wide are made round.
- Each upper floor can have its own room shape. A round floor works best over a rectangular one.

### Round crossings
For **Ring** and **Grid** layouts with rectangular rooms. Where three or four corridors meet, they open into a round space with curved walls.
- Rooms move and grow to make space, so the plot comes out larger than the footprint you set. The size built is shown in the Layout header.
- With **Corridor ceilings** (Tiles tab) vaulted or glass, a dome goes over each one.
- Only the ground floor has them. A crossing stays square where there is too little space, or beside a room you gave a size.

### Odd room sizes
- Off by default. When ticked, every room's floor is an odd number of blocks across, both ways, so it has a middle row and column: room to centre a multiblock's controller, a doorway or a floor design.
- Your other settings stay as they are. Instead:
  - an even footprint width or length is made odd, a block bigger (a block smaller at the largest size). The Plan summary shows the size it builds;
  - walls move a block where a room needs it: the wall between two rooms moves (one grows a block, the other loses one), a corridor keeps its width and moves whole, and an outside wall moves out a block where there's room;
  - where a wall can't move (the plot's edge, a road, or on an upper floor the walls below), the room gives up a block and the wall stays where it was, a block thicker.
- Mirrored plans stay mirrored. Works with every layout style, upper floors, an atrium, massing and castles.
- In the rare case a room is still even, a warning says how many; try another seed or a slightly different footprint.
- Randomize turns it on for about one base in five. Lock it to keep it on or off.

### Roofs of round rooms
| Roof | Description |
|---|---|
| Flat | A plain ceiling. |
| **Dome** | A hemisphere with a glass oculus, at most 20 tall. Only on round rooms with nothing above. |
| **Wizard tower spire** | A tall curved cone with a brim and a glowing finial. Built from the **Tower roofs** block, or each room's accent colour if that's unset. |

---

## Floors

- 1 to 8 floors. Each upper floor can have its own plan (style, room count, variation) or repeat the floor below.
- Outside doors are on the ground floor only.
- An upper floor smaller than the one below leaves a **roof terrace** with a parapet.
- Upper-floor rooms stay usable: slivers are dropped, and rooms smaller than 4 × 4 or 20 blocks join a neighbour.
- Floors below the top share one clear height. The top floor uses the room, core and corridor heights.

**Stairs between floors**
- At least one two-wide staircase joins each pair of floors.
- If none fits, the planner tries other variations, then a 3×3 spiral, then a ladder (and tells you).
- Each flight has its own stairwell. Its open side is railed, the opening above is railed, and the space under it is filled in.

**Atrium (optional):** an open octagonal well over the core, rising through the floors you choose. Each floor gets a railed gallery round it, and a skylight covers the top.

**Massing (optional, 2 floors or more, single-building styles):** shapes the building's height so it reads as several volumes instead of one box. The core (or, if the core is small, the largest room) rises all the floors and steps back near the top. The rest rise less, with roof terraces where a part is lower than its neighbour:
- **Stepped terraces**: the floors step back in even terraces from the core to the edges, like a ziggurat.
- **Hero tower**: a tall core over a low podium (about a third of its height), with deeper setbacks at the top.
- **Skyline**: the biggest rooms rise nearly as high as the core, mid-sized rooms about halfway, small rooms stay one floor.

Every raised part is joined to the core through parts at least as tall, so each floor is one building with stairs to all of it. Smaller volumes get fewer, bigger rooms so a flight of stairs fits. With an atrium, the well stops a floor below where only the core rises on. Floors still set the full height: massing only takes height away. Randomize gives buildings of 3 floors or more a massing style about half the time.

**Stair towers (optional, 2 floors or more; cross, ring, spine, campus grid and factory):** the stairs move out of the building into towers that stand out from its outer walls, so the rooms keep their floor for machines and a long wall gets a rhythm. Choose **One**, **Two** or **Four**.
- Each tower is 7 × 7 inside, standing out 8 blocks from a straight stretch of outer wall at least 9 long, clear of the building's own doorways. A doorway 3 wide joins it to the room or passage behind on every floor.
- A spiral stair in the middle of each tower joins every floor it stands on, carried straight on up, with floor all round it (the tower's corners stay square). The rooms then have no stairs of their own; a floor the towers don't reach is joined inside as usual, and a basement keeps its own stairs.
- A tower rises as high as the wall behind it: a massing setback stops it. On the top floor it is as tall as the space behind its doorway.
- The towers are spread out: the first in the middle of the longest stretch of wall, each next as far from the others as it can be. A mirrored plan gets them in mirrored sets.
- **Stair tower walls**: solid, or **glass** between the corners. On a factory the towers stand on its front (both fronts when mirrored both ways).
- They stand outside the footprint, so the schematic is 16 wider and longer. With stair towers the floors don't overhang. If no tower fits, the planner says so and the stairs stay inside.
- Randomize gives about one in four of these buildings 1, 2 or 4 stair towers.

---

## Overhangs and pillars

Upper floors may reach up to 6 blocks past the ground floor's outline. Pillars carry the overhang to the ground.

**Where pillars go**
- At each sharp outer corner of the overhang (a 45° cut corner counts as one).
- Along each outer wall, evenly spaced as near the **pillar spacing** (4–16, default 8) as fits.
- Under wider spans, so no part of the overhang is far from a pillar.
- Pillars mirror wherever the floors mirror, and are never closer than half the spacing.

**How they look**
- Each pillar gets a wider **plinth** and **capital**, in the pillar cap block, but only if they fit whole under the floor above.
- If they don't fit, the pillar moves up to 2 blocks inwards. Failing that, it stays a plain column. **No plinth is ever half built.**
- With ArchitectureCraft shapes on, pillars 6+ tall get sloped plinths and capitals, and pillars 7+ tall get a glowing band.
- Each theme picks matching shaft and cap blocks.

---

## Service basement

An open level under the whole building for cables, pipes and ducts.

- Clear height 2–16 blocks. The main floor is its ceiling.
- Solid outer walls with lights, and pillars only under wall junctions, so long runs stay clear.
- Walkways run under the corridors. A two-wide staircase leads down from the ground floor.
- It has its own floor, wall and pillar blocks.
- **Fill around the basement with earth** (off by default): fills the plot outside the building with dirt below ground level and grass at it, so the paste meets your terrain without a pit. Only air outside the building is filled.

**Crypt levels below ground** (0 to 4; none until you add them; every layout style but the Tomb, which has its own levels): levels 5 high under the ground floor, or under the basement if there is one. Long galleries run between rows of small crypts, 3 by 3 each with a framed doorway and a lamp in the back wall, for single machines or storage; more crypts line the outer walls. A two-wide staircase leads down to each level. Separate buildings (in a town, say) each get their own where a room has space for the stairs; the others get none, and the page says so when fewer levels fit than you asked for. The earth fill goes round them, and under the buildings without them. A pyramid's hidden chamber gives way to them.

---

## Service floors

A crawl space between each pair of floors (2+ floors), for cables and pipes.

- Clear height 2–6 blocks.
- From outside it looks like the building's own walls, without light bars: a plain band between the floors.
- Lights in its floor light both the crawl space and the room below.
- A ladder runs up into it, and the stairs pass straight through.
- The Layers view calls these "service floor between floors 1 and 2", and so on.

---

## Heights, floor designs and details

- Ceiling heights for rooms, the hub and corridors, plus doorway height.
- **24 floor designs**, after common Minecraft floor patterns: checkerboards, borders, stripes, chevrons, a compass star, a rosette, basket weave and more. "Mixed" gives each room its own, and each room can pick its own in the Rooms list.
- **Machine pads** lays out square pads for GregTech multiblocks: each pad in the second tone, framed by a one-block accent border for hatches, cables and pipes, with walkways at least 3 wide between pads and 2 at the walls. Lights go only in the walkways. **Machine pad size** offers 3, 5, 7, 9, 11 or 15 (the sizes that fit 88% of the pack's multiblocks), or **Auto**: the size that suits your **My progress** stage (Steam 7, MV 5, EV 9, LuV 11, ZPM and later 15; 7 with none set), smaller where a room is too small. Rooms too small for a pad get an accent border.
- Each design is centred on its room.
- Room lights sit on an even grid. A light that can't go on the grid is glowbrushed into the design instead, so the pattern isn't broken.
- **Details:** windows (outside, onto courtyards, and with **Windows inside** between rooms and corridors, between rooms, or both), pillars, accent bands, roof parapet and courtyard roof lights.
- **Inside the courtyards** (off until chosen): small doorways, 2 or 3 blocks wide, into every courtyard 7 or more blocks across, from the corridors where there are any (else from the rooms beside it). Ring and Cross plans have courtyards this size. Inside is a walk along the walls and one of four designs: a **garden** (lawns, hedges, trees), a **water court** (a pool with a fountain), a **monument court** (paving round an obelisk, with statues in a large one) or a **greenhouse** (rows of crops under lamps). From about 30 blocks across a courtyard is one grand design: avenues lead to a round centre (a pavilion on an island, a great fountain, a monument in a ring of columns or a glass-domed greenhouse), with different gardens round it. Every courtyard has the same design unless you give one its own under **Courtyards** at the foot of the Rooms section. The Courtyards setting still says whether there is a glass roof; a courtyard with a monument in it has none. With **Fine detail** on, **Lamps, fountains, statues and streets** and the plant settings (Tiles) redo and plant them, and the middle piece is the plan's centrepiece.
- **Corbelled corridor ceilings** (off until ticked; any style): along the walls of every corridor 4 or more blocks high, the top of the corridor steps in twice, first a row of upside-down stairs, then a row of base blocks with upside-down stairs beside them. Corners are filled solid. Over stairs the headroom stays clear. Pyramids and tombs also get them with Tomb details.
- **Battlements**: merlons (raised blocks) along the parapet with gaps (crenels) between them: 1 and 1, 2 and 1, or 3 and 2. Every third merlon holds a lamp, which lights the roof behind it. Battlements stand on a square roof edge, in place of the 45° cut. **On castles only** (the default) gives castles 1 and 1 and leaves every other building with its plain parapet.
- **Machicolations**, **Bartizans** and **Talus** (each off until ticked): on a castle they work as under Castle above. On any other building (Randomize gives other buildings machicolations and a talus now and then, but bartizans only on castles; tick them by hand to have them anywhere):
  - **Machicolations**: all round the outside of the roof (and of each terrace where a floor above is smaller), the parapet stands one block out from the wall on a row of corbels, in place of the 45° cut. It needs no Roof parapet ticked.
  - **Bartizans**: a small turret with a pointed cap and arrow slits on each square outside corner of the roof, where two straight walls 4 or more long meet. The steps of a circular room's wall get none.
  - **Talus**: a sloped foot, one block high, along the outside of the outer walls, leaving doorways clear. Not inside courtyards.
- **Talud-tablero plinth** (off until ticked; any style, castles too): along the outside of the ground floor's outer walls, a band 4 high as on the terraces of Teotihuacan: a sloped course (the talud), a moulding course of the frame block, the wall itself showing as the panel (the tablero), and a frame cornice. It stands in front of windows and light bars; each run ends in a full post a cell before a doorway or a corner, so no slope ends open. It takes the talus's place when both are ticked, and the plot grows by a block where the building reaches its edge. Not round courtyards or a castle's bailey.
  - Where the building comes right up to the plot's edge, the plot grows by 2 blocks each side (1 without bartizans) to make room for them, so the footprint is that much bigger.
- **Pyramid roofs** (None until set): a square pyramid roof, rising one block for each block in, on every tower that isn't round (a castle's square and eight-sided towers, and stair towers) and on a core room that isn't round, wherever nothing is built above it. **Smooth** builds it from ArchitectureCraft slopes, with hip pieces at the corners (stepped while shapes are off). **Stepped** builds it as steps of full blocks, like a step pyramid. A ridge, or a piece that wouldn't meet its neighbours cleanly, is a full block. The room inside is open up into the roof, with a ledge of ceiling along its walls, and an odd-sized top gets a finial with a glowing tip. The roof is the "Tower roofs" block, or each room's accent colour while that is unset. It takes the place of a pointed roof, battlements, a parapet or bartizans on that room.
- **Grand entrance** (off until ticked; not on districts, but on castles: see Castle above): a pylon 3 × 3 either side of each outside doorway, rising 3 blocks above the wall, with a lamp on its front and a finial on top, and a lintel across the front. The plot grows by up to 4 blocks each side to make room. Where an upper floor overhangs a doorway, that doorway gets none.
- **Roof comb on the core room** (off until ticked; any style): a pierced crest, as on a Maya temple, on the flat roof of each building's core room, on the highest floor it reaches with nothing built over it (or, with no core room, on each of its largest rooms). Three tiers along the room's longer side, each 2 shorter at each end than the one below, every other block of each tier's middle course open, each tier's top course glowing (the light bar block). Over a room an even number of blocks across it is two blocks thick, so a mirrored plan stays mirrored. Not over round rooms or pyramid roofs; a temple's temple room has its own Roof comb setting under Pyramid.
- **Factory parts on other layouts** (each off until picked; not on castles, pyramids or tombs, and the Factory has its own):
  - **Catwalks** (Courtyards; 2 floors or more): on the floors above the ground, level runs of open grating across the well of an atrium, over a courtyard, or from house to house, where two straight walls face each other 7 to 48 blocks apart, with doorways at their ends and stairs from floor to floor. **One way across**, or **a network** with side branches. Where a doorway would take the place of a house's stairs, there are fewer of them, or none.
  - **Raised roofs** (Roof): a gable, saw-tooth, monitor or glazed vault over the core and the largest rooms (11 × 11 or more, with nothing built over them), or over the largest room of each building in a district, with girders across and lamps in them.
  - **Chimneys on the roof** (Roof): 1 to 4 in a row on a boiler house or workshop, or else on the largest room beside the core; in a district, on up to three buildings.
  - **Piers on the outside walls**: buttresses or paired fins along every straight stretch. The plot grows by 1 or 2 blocks each side for them.
- **Yard pieces** (Grounds; off until picked): **storage tanks**, **silos**, **water towers**, a **headframe**, a **pipe bridge**, a mix, or **cooling towers** (curved shells on raking legs over a basin of water, joined by pipes). With **Tiles** on all of them are sculpted: tanks with stairs winding up to a landing, gauges, valves and a manhole, gas holders on braced legs among them in a row of three or more, silos with hoppers, caged ladders and gangways, water towers and a headframe of braced steel, and a pipe bridge on trestles. Without it they are made of blocks and slopes. Tanks, silos and water towers stand well apart, and catwalks six blocks up lead from one to the next (between the heads of a row of silos); where the walls are brick they are of steel. They stand on a paved yard 11 deep (up to 19 for cooling towers) on the side with the fewest doors, which the plot grows to make room for (both sides on a mirrored plan). In the Industrial and Warehouse districts they stand in the storage yards, and a Factory campus always has some. A Factory can have them too, but not with accelerator rings.
- **Round the plot** (Grounds; off until picked): something that runs right round the plot, which grows by up to 9 blocks each side for it. **Arc pylons** are coil towers, one at each corner and either side of every way in: riveted legs round a copper winding, porcelain discs, and a great steel ring from which arcs of light jump to the next. The **ore railway** has rounded corners, signals with a barrier at each level crossing, and, where a stretch of track is long enough, a locomotive (steam in brass and wooden themes, diesel in the others) with hopper wagons of ore under a loading tower. The **coolant canal** is held 2 blocks up behind sluice gates, one leaf shut and one raised with water pouring out under it, worked by hand wheels on a bridge, with a pump house at each corner and a bridge at every way in. With Tiles on, all of these are sculpted in fine detail; without it they are built of blocks and ArchitectureCraft shapes. Not with a perimeter wall, or on castles, pyramids and tombs.
- When one of these finds no place, a warning says so.
- **Obelisks** (None until set; any style): a plinth of the base block, a shaft of the pillar block and a glowing tip (the light bar block), 7 high.
  - **One alone**: in the middle of each open stretch of plaza, lawn or yard and of each open courtyard. Where the middle falls between two blocks, a pair stands either side of it instead, so a mirrored plan stays mirrored.
  - **Three together**: three in a row, 3 apart, along the stretch's longer side, the middle one 9 high.
  - **A pair before each door**: one either side of each outside doorway, 2 out from the wall (further where an upper floor overhangs the doorway) and 2 beyond the opening. On a single building the plot grows by 3 to make room.
  - They need open ground 3 across, clear of doorways, water and roads, and open sky above. Where none fits, a note says so.
- **Perimeter wall** (off until ticked; not on castles): a wall along the plot's edge, 4 high, with taller posts with lamps at the corners and every 8 blocks, and one gate with taller posts and, if it is 9 wide or less, a lintel.
  - On a single building the plot grows to leave 10 blocks round it; the ground inside the wall is a paved, lit yard, with a walk from the gate to the entrance.
  - On a district the plot grows by up to 2 blocks; the gate is where a road meets the edge (else a path, else the middle of the south side), and the streets carry on through it.
  - **Panelled wall with false doors** (with the wall; off until ticked): the wall as a pharaoh's enclosure. A buttress of the pillar block stands a block higher every 4 blocks, counted from the middle of each side, every other one with a lamp; every 16 blocks a false door fills the panel between two of them (two posts and a lintel of the frame block round an accent panel). The gate stays as it was, and no false door is cut short by it.
  - **Bent approach** (with the wall, on single buildings): the gate is moved along the wall, so the walk runs along the wall and turns before the door.
- **Causeway between two buildings** (districts other than castles and the Necropolis; off until ticked): a paved way raised a block, as wide as the doorways it joins (3 to 5), from one building's outside doorway to another's, with a wall and a lamp every 6 blocks along each side. The ground just before each doorway stays level and open at the sides. Where it crosses a street or a path the walls stop and steps go up on each side, and street lamps in its way give place to its own. It takes the largest buildings that are not far apart where most of the way can be walled; in a city, where nearly all the ground is street, much of it may be open steps. A mirrored plan gets the mirror image too. When there is no room, the page says so.
- **Water** (off until ticked): still water, 2 deep with its top flush with the ground, in a coping of the base block. Every block of it is held in by water or a solid block on each side and below, and none comes within 2 of the plot's edge, so it stays put when the schematic is pasted. The schematic goes 2 blocks below the ground (place it 2 lower; WorldEdit's //paste allows for this).
  - **Pools**: one in each plaza, and in a single building's walled yard, as big as fits 2 clear of everything else (at most 7 by 21), with a **fountain** (a column with a lamp on top) in the middle of one 5 or more across.
  - **Canals**: on a lawn 7 by 13 or more (after 2 clear all round), a canal 3 wide down its length with a **footbridge** across the middle: a deck over the water with railings along both sides. A smaller lawn (5 by 5 or more) gets a pond.
  - **Courtyard pools**: each open courtyard of the ground floor is filled.
  - Each feature keeps 3 clear of doorways and clear of light poles and posts. On a mirrored plan each one is mirrored.

---

## Blocks and themes

*For a short illustrated walk-through of the colour finder, palette generator and gradients, see [COLOURS.md](COLOURS.md).*

- About **12,400 blocks** from the pack (vanilla, Et Futurum, Chisel, Ztones, GregTech, Extra Utilities, AE2 and more): every variant in the game's creative lists, named as the game names them. Search, filter by group, or type any `id:meta`.
- Each block shows the texture the game draws on its side. Tags in the picker mark glass, blocks that aren't full blocks, tile entities, blocks whose sides differ, and the few whose colour is still a guess.
- Every part of the build has its own block: walls, floor, ceiling, lights, glass, stairs, railings, slopes, pillars and more.
- Stairs are turned the right way automatically.
- Each room can have its own name and accent colour.
- **Glowing blocks:** any block can be made glowing (light 15, same look). In game: cut it into a Square on the Architect's Sawbench, then use the Architect's Glowbrush.

### My progress
Set **My progress** to the stage you've reached (Stone Age, Steam, LV … UV, UHV+). Blocks you can't make yet stay in the picker, greyed out and tagged with the stage they need; each theme shows its stage; **Adapt to my tier** swaps a theme's later blocks for the nearest you can make; the colour tools have an **I can make it** filter; Randomize keeps to themes you can build; and the results warn about blocks past your stage. Stages come from the pack's recipes; see [COLOURS.md, section 4](COLOURS.md#4-blocks-for-your-progress).

### Finding a block by colour
In the block picker, switch to **By colour**. Pick a colour, type a hex code, or click **Use the current block's colour**. The list shows the closest blocks first, each tagged with how close it is (same colour, very close, close, near or far). Filter chips narrow the list: full blocks only, no glass, no lights, no tile entities, same on all sides, real colours only, building blocks only (concrete, stone and brick, wood, Chisel, Ztones, lab blocks, casings, vanilla and Et Futurum), and no ores or novelty blocks.

### Palette generator
Click **Palette generator…** at the end of the theme presets to make a palette from one colour:
1. **Start from:** pick a colour, type a hex code, use the walls' colour, or start from a block (the walls then keep that block).
2. **Scheme:** **Shades** (one hue, lighter and darker), **Analogous** (the hue and its neighbours), **Complementary** (the opposite hue for the accents) or **Triad** (three hues round the wheel). **Contrast** sets how far apart in lightness the parts are.
3. The planner chooses a block for each part: walls, floors, aisles, ceilings, pillars, base, skirting, door frames, accent, slopes, support pillars, basement and stairs. On pale walls the details step darker, and on dark walls they step lighter. The accent stands out in the scheme's second hue. Blocks come from the **Choose blocks from** filters; by default these are building blocks that look the same on all sides.
4. Click any block to choose another one. Untick a part to keep the theme's own block. **Try other blocks** swaps in other blocks nearly as close to each colour.
5. **Gradients:** tick a part to blend it from its new block toward the accent. You can fine-tune it afterwards in the gradient list.
6. **Apply to (theme)** gives the ticked parts their new blocks. The theme's lights, light bars, glass, railings, trim and ground stay as they were. The Blocks summary then reads, for example, "White lab, new palette". **Undo** brings back the blocks you had before.

The preview shows the palette on a two-storey wall, with its doorway, pillars, accent band and floor. The generator remembers your last choices.

### Gradients
Under **Gradients**, each part of the build can blend from one block to another instead of using one block:

| Part | What it covers | Can run |
|---|---|---|
| **Walls** | The plain wall between stripes, bars and pillars, and the slopes beside it | Up each storey, up the whole build, over the whole outside, one step per floor, west to east, north to south |
| **Tower walls** | The walls of round rooms and the slopes beside them (shown when the plan has round rooms) | Up each tower on its own, up the whole build, up each storey, one step per floor |
| **Floors** | The plain floor around the floor design | Out from the middle of each room, one step per floor, west to east, north to south |
| **Ceilings and roofs** | The flat ceiling and roof | As floors |
| **Domes** | Domes over round rooms (shown with dome roofs) | Up each dome, out from the middle |
| **Tower roofs** | Wizard tower spires (shown with spire roofs) | Up each spire |

Click a part to open the gradient maker:
1. **Blend between:** the start block is the part's current block, and the end block is a suggestion. Click either to choose another one; the picker opens by colour. **+ Middle block** adds up to two blocks in between.
2. **Steps:** 2 to 16. The planner fills the steps between with the blocks closest to each mixed colour, never using a block twice. If no block is close enough, the band beside it gets wider. Click a step to choose its block yourself.
3. **Blend:** **Bands** gives even stripes. **Dither** mixes neighbouring steps in a fine, even pattern. **Noise** mixes them at random, the same each time for the same seed. **Waves** lets the edges between steps rise and fall, and **Patches** mixes them in cloudy patches.
4. **Choose steps from:** the same filters as the colour finder. **Same families only** keeps to the start and end blocks' own families, such as planks to planks.
5. The preview shows the gradient with the blocks' textures. Click **Apply**, or **Remove gradient** to go back to one block.

**Over the whole outside** (walls only) runs one gradient from the ground to the roof over the entire outside of the building. The outside base, skirting, corner pillars, roof edge and parapet join the walls, so the stripes between floors don't break it up. Round towers join in too, unless **Tower walls** has its own gradient. Inside walls follow the same run by height. Sloped edges and corners follow the gradient too; light bars, windows and accent bands keep their own blocks.

Gradients only change each part's own plain blocks. Stripes, light bars, trim, cut shapes and lights stay, and mirrored plans stay mirrored. Gradients are saved in projects and share links.

### Themes
| Theme | Look |
|---|---|
| White lab | White concrete, teal neon |
| Neo lab | Dark concrete, green neon |
| Dark industrial | Steel casings, orange neon |
| Timber hall | Spruce and dark oak, lantern light |
| Stone keep | Cobblestone and stone brick |
| Castle | Twilight Forest castle brick, dark oak, lanterns |
| Nether fortress | Nether brick, blackstone, glowstone |
| End city | Purpur, end stone, violet light |
| Arcane sanctum | Arcane stone, greatwood, amethyst |
| Alchemist's tower | Cobble bricks, dark oak, copper |
| Brass observatory | Stone brick, spruce, brass |
| Tidecaller | Cobble tiles, prismarine, sea-green lamps |
| Industrial | Sheet metal, steel casings, hazard stripes |
| Research lab | Enamelled lab panels, quartz lamps |
| Space station | Tyrian panels, dark glass, blue light |
| Steam era | Brick, bronze, brass, wooden floors |
| Cityscape | Brutalist cement, asphalt, yellow light |
| Warehouse | Sheet metal, concrete floors |
| Utopia | Porcelain, quartz, green light |
| Deep bunker | Deepslate, blackstone, soul lanterns |
| Desert tomb | Sandstone, gold trim |
| Tomb world | Black metal and obsidian, green light |
| Jungle temple | Limestone, mossy stone brick, jungle wood, gold |
| Brick foundry | Red brick, black stone, brass, steel, amber light |
| Modern factory | White concrete, safety-orange bands, dark concrete floors, teal light |

With **Each room gets its own accent colour** on (off at first), each room takes another colour of the theme's accent block. The four magical themes rotate through amethyst, copper, brass and prismarine.

---

## Angles (ArchitectureCraft)

Uses ArchitectureCraft slopes for an angled, late-game look. Each option can be switched off, or you can turn shapes off altogether.

| Option | Effect |
|---|---|
| **Chamfered ceilings** | A slope along the top of every wall. |
| **Neon trim** | A glowing strip just under the chamfers, inside and out. |
| **Angled room corners** | A full-height slope across each corner, so rooms read as octagons. The skirting, accent bands and neon trim run round the corner in their own blocks. |
| **Cut outside edges** | Outside walls and corners cut at 45° from ground to roof. |

- **Continuous slopes:** chamfers run on round curves and steps without breaks. A break that is left over shows as a warning, and **Slope seams** in the Layers view marks it.
- Randomize skips bases with breaks unless **Allow slope seams** is on.
- Light passes through slopes, as it does in game.

---

## Lighting

- **No light sources at all** builds the base with nothing that gives light, whatever the theme picks:
  - no light blocks, no light poles, no auto-lighting, and nothing glowbrushed or glowing;
  - a light block the theme would place becomes the plain block around it (a floor light becomes floor);
  - glowing bars and trim stay, as plain blocks;
  - the switches that place lights are greyed out while it's on;
  - the dark spots are listed as a note, and Randomize doesn't throw a base out for them.
- Light is simulated block by block, the way Minecraft spreads it.
- The Layers view marks any floor block at light 7 or less, where mobs can spawn.
- **Add floor lights at any dark spots** (auto-lighting) first lights open outdoor ground on a diagonal grid 12 apart (counted from the plot's edges, so a mirrored plan gets mirrored lights), then lights the darkest spot again and again until none are left, however many that takes. It glowbrushes a floor block there rather than adding a lamp, so the light hides in the floor. A dark stair step is lit from the floor beside it.
  - It lights **roofs and terraces** too: the open tops of the building, the roofs of lower parts in the massing styles, tower tops and wall-walks. Roofs get the same diagonal grid 12 apart first, then the darkest roof spots are filled in, each light a glowbrushed roof block. The tops of parapets, merlons and bartizans are lit the same way where they are whole blocks. On a mirrored plan each roof light has its mirror image. Glass and slopes get no light: mobs can't spawn on them.
  - The light is worked out for the open air above the top of the building too, so even the highest roof is checked.
- **Vertical light bars on walls** are spaced along each straight stretch of wall on its own, from corner to corner or corner to door frame: evenly, mirrored about its middle, never more than the light spacing apart. Windows sit between them. The bars stop under the top band (neon trim or accent band), which runs unbroken along the wall.
- **Glowpainted lights in domes** (on by default) keep domes and spires lit inside.
- **Lamps in roof parapets** (off by default): a lamp in the parapet every light spacing, so the roof and its terraces (the roofs of lower parts of a massing style, say) are lit from their edge and no lamp stands where you walk. With battlements, the lamps go in the merlons, the nearest whole number of merlon patterns apart. It needs a parapet: a roof parapet, battlements or machicolations. Where the roof's edge is cut at 45° there is no parapet to hold them. Auto-lighting lights whatever of the roof the lamps leave dark.
- **Glowing ridge lines on outside corners and roof edges** (off by default; any style): the neon trim on the outside. Each outside corner where two straight walls meet is glowbrushed in its own blocks from the ground to the top of its wall, and so is the top block of every outside wall with nothing over it (the roof edge, the parapet or the merlons). The steps of round and eight-sided walls stay plain at the corners. Glass, lamps and shapes with no glowing version keep their block. No light sources turns it off.
- **Lit niches in corridor walls** (off by default; any style): a lamp set into the walls of each corridor 5 or more blocks high, at the third block up with a frame block over it, every 4 blocks along a straight wall (counted from the middle, so a mirrored plan gets mirrored niches). Never beside a doorway, nor in a window, a light bar or an accent band. Tomb passages always have niches, and pyramids get them with Tomb details.
- A chart shows how well lit the air is at each height.

---

## Tiles: small detail

Everything here is in the **Tiles** section, and is off until you turn it on. To see it all at once, set **Fine detail** to **Match theme**. New to it? Start with [Step by step](#step-by-step); this part explains every setting.

### Carved shapes

Made of ArchitectureCraft shapes, so they work without LittleTiles. They need **Use ArchitectureCraft slopes** (Details). All are off at first.

- **Arched doorways:** an arch in the top of each doorway 3 or more high, in the **Door frames** block. It fits doorways 1, 2, 3 or 4 wide; a wider one gets rounded top corners. A doorway 3 high gets the smaller arch, so you can always walk through. The castle's stepped gate arches stay as they are.
- **Free-standing pillars:** square, or round with a **Doric**, **Ionic** or **Corinthian** capital. They take the place of the pillars' square foot and head, their lamp band and the lit lines down them.
- **Carved band round the roof edge:** a **Plain moulding** or a **Frieze** in the top course of the outside walls. The roof edge and outside corners stay square with it, and the line round the roof edge goes right under it.

### Fine detail

Off by default. It makes the **neon trim** and the **wall light bars** thinner than a block, made with the pack's LittleTiles mod: lines 2 sixteenths of a block wide, set into the wall in a frame of the **Door frames** block. They take the colours of the neon trim and of each room's light bars, and a hidden lamp behind them gives the light.

- **Match theme** picks a set of details made to go together for each theme, and changes them when you change the theme. The settings it decides are hidden. The monument, the name on the sign, and rooms with a centrepiece of their own stay yours. After you change a block by hand, or adapt the theme to your progress, the details stay those of the theme you began with.
- **By hand** lets you set each one. The first time you switch to it from **Match theme**, they start as that theme's set. Later, your own choices come back.
- **Ceiling lights** can be **Framed panels** (the default once Fine detail is on), **Framed, with slats**, **Framed, two blocks long**, **Long slots** (3 blocks long, along the room), or **Full blocks**. They are level on top, so the floor over it stays flat.
- **Lines over the windows** and **Line round the roof edge** add lines outside, in the Neon trim block. Both start on once Fine detail is on.
- **Neon trim** and **Wall light bars** each choose **Full blocks**, thin (the default once Fine detail is on), or **Both**. The bars can also be **Double slim bars**.
- **Line colours:** **Colour of thin lines** and **Colour of slim light bars** each offer 14 colours in place of the block's own. They are dyed white concrete, lit from behind. Full blocks keep their own colour.
- **Lines round openings:** a lit line in a frame round each doorway (the default once Fine detail is on), each outside window, or both.
- **Cove lights:** light behind a lip at the top of the walls. Only without ceiling chamfers, which cover that spot.
- **Lines along corridor and core floors** (off at first): set into the floor beside the walls, level with it.
- **Lines down the pillars** that stand free, and **Lit stair edges** on the stairs between floors, straight or spiral, a tomb's way back and a pyramid's stairs. Those steps are tiles in the same block, not stair blocks.
- **Lanterns** (off at first): on the walls along corridors and beside the ways in, or hanging in the corridors. Each kind of theme has five wall lanterns and three hanging ones, lit in its own colour, and each corridor has the next design: caged lanterns, torches, candles, shields and antlers in castles, gauges, valves and gas lamps for steam, crystals and flasks for magic, shells, floats and ship's lanterns for the sea, winged suns and scarabs in tombs, light blades and rings in labs. Hanging ones hang lower where the ceiling is 5 high or more. Always above head height.
- **Showpieces** (each off at first), all level with the wall or floor:
  - **Floor medallions:** rings, a compass, orbits, squares, a sun or circuit lines in the middle of each room, 3 to 11 blocks across.
  - **Screens:** a dark display on the longest free wall of the core or of every room. For looks only.
  - **Maps and room lists:** inside the ways in, and near the middle of other floors. The map has each room in its light bar colour and an amber square where you stand; up is the way you are looking. The list has the nearest rooms, 4 to 8, with arrows.
  - **Names on the buildings:** in a base of several buildings, each one's name over its own outside doors, after its hall or its largest room.
  - **Direction signs:** where corridors meet, a thin board hung across each, with arrows to the nearest rooms each way. The corridor needs to be 3 blocks wide and 4 high, or 5 high for four names.
  - **Building sign:** the name you type, in large letters over the ways in, on the outside wall where there is room.
  - **Roof sign:** the same name in letters 2 to 5 blocks high on a steel frame, on the edge of the roof over a way in: **white** or **lit**. A long name gets smaller letters.
- **Doors and seats that work** (each off at first):
  - **Doors that open:** outside doorways, inside ones, or all of them. Click one and it swings open; click again and it shuts. Twelve designs that follow the theme. Doorways 3 or more blocks wide and high can have a **garage door**, which tips up under the ceiling, or a **round vault door**. They need the [in-game mod](https://github.com/DruidicData/GTNH-Base-Planner), which tells LittleTiles where each hinge is.
  - **Chairs you can sit on**, **beds you can sleep in** and **detailed ladders** need only LittleTiles.
- **Standing pieces** (each off at first; for looks only):
  - **Centrepiece:** a sculpture in the middle of the core, or of every room big enough. There are over 60 in five families: technology, space, statues, nature and water, gems and art. Pick one, a mix from a family, or **To suit the theme**, which also goes by the room's name. A room can have its own in **Rooms**.
  - **Your own:** add something you built in the game (a `.schematic` saved with WorldEdit or Schematica) or a 3D model (`.obj`, `.stl` or `.vox`), as a centrepiece or as the monument. It is kept in the plan and its share link.
  - **Desks** in rooms where people would work, **banners** with signs of the theme, **hanging chains**, and **worn stone**: chips and cracks in the walls.
- **Big structures** (each off at first; for looks only):
  - **Monument:** one great sculpture on a stepped base, with pylons at its corners and paving round it. Choose a design or let the theme pick. Every centrepiece has a larger, finer version here. Most take 15,000 to 40,000 tiles at the usual size, 23 blocks across.
  - **Size of the monument:** 12 to 35 blocks across. Twice the size takes about 4 times the tiles.
  - **The monument stands:** in a courtyard or square wide enough for it, else before the main entrance, where the plot grows to make room. **In a grand hall inside** makes the core as large as the monument needs and open to the roof, under a dome. Castles and wizard towers have no grand hall.
  - A base more than 150 blocks across gets a second monument, of another design.
  - **Giga structure**: the one huge piece of a base, to be seen from far away. It is under **Monument**, and works with Fine detail off too. A **Captive star** is a glowing ball inside a cage and a toothed ring (in small ones behind eight armoured plates), held by four jointed lattice arms (curved on a small base, straight on a larger one). In a factory its beam goes down through a collar in the roof into a collector where there is room between the machines. It also works on the Cross, Ring, Spine, Campus grid, Pavilions, Factory campus, Warehouse, Industrial, Cityscape, Town square and Castle layouts: it takes the largest place where all four arms can stand on flat roofs, over one building or with an arm on each of four round a street. It would sooner be a little smaller with each arm in the middle of a room than larger with them at the walls. A base of about 96 blocks or more nearly always has one; a castle needs a large keep. **Accelerator rings** (Factory layout only) are three giant rings of magnets standing in the ground, with the building running through them and beam pipes from ring to ring (five or seven on a long hall). With Fine detail on both are sculpted in fine detail (45,000 to 235,000 tiles, so the base takes a few seconds longer to draw). On a small base, up to about 60 blocks wide, they are fine detail all over. On a larger one the rings and the rails of the star's arms are smooth ArchitectureCraft slopes, and the tiles go on their joints, coils, braces, rams and feet. Without it, or where the tiles don't fit under **Most tiles**, they are all blocks and slopes, in the same shape. The rings make the plot larger on every side (about 12 blocks for a 64 × 88 factory, more for a tall or wide one). Both take the theme's colours, and light themselves so nothing spawns on them.
  - **Glazed tunnels between pavilions:** the glass hallways as rounded tunnels with ribs and lines of light, with a round bay in the middle of the longer ones: **White beams and struts**, **Arches** or **Round tube**. For the Pavilions layout, with its glass skybridges on, and for the corridors across the courtyards of a Ring or a Cross.
  - **Tunnels in place of streets:** the same tunnels in the Cityscape, Village, Town square, Suburb, Warehouse and Industrial layouts. One runs down the main street, or round the square, and others lead from it to the front doors. A front door may move to another side of its building so that a tunnel can reach it. A note says how many buildings none could reach. The roads become lawn.
- **Furniture, flowers and benches** (each off at first; for looks only):
  - **Furniture along the walls:** **A piece or two** in most rooms, or **As much as fits**. Pieces are 2 or 3 blocks wide against plain wall, clear of doors, lights, windows and signs, with room to walk before them. Each theme has 5 or 6, and a room's name can choose: a library gets bookcases, a workshop a workbench, a kitchen a counter.
  - **Furniture style:** the look of the furniture, desks, chairs and beds. It suits the theme at first; pick another of the 17 styles to have, say, Tomb world furniture in a sandstone pyramid.
  - **Window boxes, planters and hanging gardens:** flowers under the outside windows and along railings. Where an upper floor is open to the one below, leaves hang over the edge. Not in tombs, the Nether or the End.
  - **Giant flowers:** 4 and 5 blocks high, in lawns and planted courtyards, well apart.
  - **Moss and fallen leaves:** moss in the chips of **Worn stone**, so set that too, and leaves under trees.
  - **Benches outside:** in courtyards and lawns, beside paths and against walls. Wood, stone, or white with a line of light, by the theme.
- **Plant life** (each off at first): **potted plants and little trees** in the corners of rooms and beside the ways in, **climbing and hanging plants**, and **flower beds, grass and pool plants** outside. What grows suits the theme.
- **Outdoors, castles and tombs** (each off at first): **lamps, fountains, statues and streets** (lantern posts, wider fountains, footbridge railings, kerbs and drains), **battlements, portcullis and drawbridge**, and **niches, sarcophagus and glass roofs**. Each makes a finer version of what the plan already has.
  - **Detailed pools and canals:** a raised rim with rounded corners, a band along the waterline, lamps under the water, a pattern on the bed and arcs of water over canals. Mosaic in older themes, lines of light in modern ones. It needs pools: turn on **Water** (Details).
  - **Carved corbels under turrets:** for the hanging turrets of wizard towers.
- **Carved detail** (each off at first), level with the wall or floor or cut into it, except the railings and vents:
  - **Room signs:** each room's name on a dark board with cut corners, in white or lit letters, with a small emblem and lines in the room's colour. It is two blocks high with large letters where there is space, else one. In large letters, North-West may be shortened to NW. It goes on the wall outside the room's door, beside it if there is space, else over it. A room without space gets none. Long names are cut short. Rename a room and its sign follows.
  - **Floor borders in rooms:** a thick and a thin line, **Hazard stripes**, or **Circuit lines** that can glow, round each room, with a square in the corners.
  - **Window frames:** plain, with glazing bars, with pointed tops, as round arches, with stone tracery, or as **Factory sash** (many small panes, square or arched), on every window: outside, onto courtyards and inside.
  - **Stained glass:** one picture over each whole outside window. 14 designs, picked by the theme or by you, mostly clear or in full colour.
  - **Corridor ceilings:** **Vaulted** curves the ceiling up from both walls, with ribs, lines of light along the walls and the top, and a round light where corridors cross. **Glass under open sky** puts a curved glass roof on top of the building over the corridors with nothing above them, and vaults the others. The look follows the theme. Corridors need to be 2 to 11 blocks wide and 4 or more high, with room above their doorways; any other stays flat. The vault hides the ceiling lights and has its own.
  - **Ribs across corridors:** round or pointed arches or tech frames under the ceiling, about every 5 blocks, clear of lights and doorways.
  - **Arches between pillars:** the same three styles, in pillared halls and under floors that stand on pillars.
  - **Pillar carving:** **Tech strips** (a channel of light between angled plates, linked circuit loops, rising arrowheads, or small emblems, by room), a dark groove, flutes, flutes with bands, or **Riveted steel caps** (a plate round the top and the foot). It takes the place of the lit lines down the pillars.
  - **Wall panels:** **Tech frames** (five designs, a room at a time), empty, **with emblems** (rings, hexagons, sights, a triangle, an orbit, dials), **with circuits**, or with **a mix inside**, which adds bar graphs. Small panels stay empty. Or **Plain mouldings**, or **Rust panels**: ribbed rusty sheets in riveted frames.
  - **Pattern in the accent bands:** circuit lines, angled plates, hazard stripes, chevrons, gauges, a mix of them by room, loading bars with their number, knotwork, or a Greek key. Each kind has 3 to 6 designs, which take turns along a wall. A stretch one block long gets a small emblem. Needs **Accent bands** (Details).
  - **Ceiling pattern:** coffers (sunken squares), or lines or circuit lines round the edge, in the flat ceilings of rooms and clear of the lights.
  - **Pattern along the outside:** one row along the top of the outer walls, in place of the lines over the windows. It needs a plain row over the windows, so walls under 10 blocks high may have no room for it.
  - **Colour of the patterns:** the theme's own blocks, black, or one of 14 colours, for the plates and strands of all these patterns. Lines that glow keep their room's colour.
  - **Your own pattern:** pick it for floor borders, medallions, wall panels, accent bands, ceilings or the outside, and a grid of 16 by 16 pixels shows below, one block of the pattern. Click a colour under it, then draw; **Drawing with** says which it is. **Theme** is the Colour of the patterns, **Room light** glows in the colour of the room's light bars, and the rest are 15 plain colours and 14 that glow. **Mirror** draws both halves at once. **Erase**, or the right mouse button, takes pixels away. The small picture shows four blocks of it side by side. The code above the grid holds the whole drawing: copy it to use it in another plan, or in the mod.
  - **How much of the walls** the tech frames and the band patterns take. **Spread out** (the start setting): each stretch of wall between doors gets a design in its middle, sized to it, and long ones get one for about every 11 blocks. Lines run out of the frames, behind the light bars, and join those that are close. The rest stays plain. **One on each wall** leaves only the main one, on walls 6 blocks or longer. **The whole wall** fills every stretch end to end.
  - **Crests over doorways:** angled wings, a peak, or a small emblem between circuit lines over each door, where the wall has room.
  - **Light up the tech patterns** (on at first): their thin lines glow in the room's light bar colour.
  - **Line along the skirting.**
  - With everything on, a large base can have several hundred thousand tiles. Past 500,000 a note warns that it may slow the game down.
  - **Detailed railings** in place of railing blocks, on floors, stairs and spirals: turned balusters, glass with a line of light, pipes or a stone parapet, by the theme. And **Roof vents**: units 3 to 6 blocks wide and a block high, with slatted sides and one or two fans on top. A roof of 60 blocks or more gets 1 to 4 of them, by its size. Tombs and necropolises have none.
- **Amount:** **Focal points** (the core, throne and burial rooms, and the ways in), **Rooms and fronts** (every room and the outside), or **Everywhere**. Elsewhere the full blocks stay.
- **Most tiles** (500,000 at first): in a test with shaders on, a base ran at about 140 frames a second with 250,000 tiles, 90 with 900,000 and 65 with 1,200,000, against 205 without. Past the limit, whole kinds of detail are left out, so none stops halfway, and a note says which.
- Thin lights give as much light as full blocks do.
- The darkest neonite colours look unlit as a thin line, so they become the nearest bright blue or purple.
- A wall block with a ladder on it keeps its full block. The trim line runs on round corner pillars and across angled corners. With **No light sources at all**, the lines are there but unlit.
- **Placing it:** WorldEdit's `//paste` keeps the tiles, and so does the in-game mod's **Build now**. Schematica's hologram shows them from version 1.12.9-GTNH, which comes with GTNH 2.9.3. Its survival printer can't place them; the mod's **Place tiles** can, from your inventory.
- **Materials** counts the blocks the tiles are cut from, by volume.
- Randomize never turns Fine detail on or off. With **Match theme**, each random base has its new theme's details, about one in seven has a monument, and half of the Ring and Grid bases with rectangular rooms have round crossings. With **By hand** it leaves your choices alone.

---

## Rooms

- **Map** and **List** show one floor at a time, with one editor for the room you pick. Rooms you changed have a dot. In the list a room opens where you click it; **Find a room** looks for a name, and **Only changed** leaves the rooms you set.
- A click on a room in the **Layers** view picks it too.
- **Floor**, **Centrepiece** and **Machine** open a gallery of pictures. **Accent** and **Light bars** open the block picker.
- **Pick several** (or Ctrl-click), **Whole floor** and **Same kind** change rooms together. **Copy look to…** gives a room's look to others. **Reset this room** puts it back.
- **Corridors and tunnels** share one line at the end of the list, with an accent and light bars for all of them.
- **Courtyards**, at the foot, can each have a look of their own.
- **Settings for all rooms** has the switch for a colour per room, and **All rooms**, one size for every room.

### Room sizes
In the **Rooms** section, each room has two boxes for its size inside the walls, **width × length** in blocks. Blank means as laid out (the box shows that size in grey); fill in one or both.
- **Each room:** pick a room on the map or in the list and type its size.
- **All rooms** (top of the Rooms list): one size for every room at once. Every room is at least that size, on every floor; larger rooms keep theirs, and a room's own size wins. Rooms that can't reach it grow as far as they can, and the row and the notes under the figures say how many and which. Its padlock keeps the size when you Randomize; unlocked, Randomize clears it.
- Walls move until the room is that size: the blocks come from the rooms next to it, a corridor keeps its width, and a mirrored plan stays mirrored. The room keeps its name, colours and floor design.
- Walls never move so far that a room loses its doorway or a corridor is cut in two (this also applies to Odd room sizes).
- **Fit a machine** fills in a size for a multiblock (3 × 3 up to 15 × 15): room for the machine, a one-block border for hatches and cables, and a walkway 3 wide round it, as Machine pads lays them.
- **↺** puts the room back to the size it was laid out at.
- While you type a size, the room is outlined in the plan view.
- With Odd room sizes on, an even size is built a block larger, and the room says so.
- Where the rooms round it can't give enough, the plot grows: the plan is stretched along a line through the room, so the rooms and corridors that line crosses get longer and every other room keeps its size. The Plan summary shows the footprint it grew to. The plot never grows past 400 blocks, though the Width and Length boxes stop at 256; a room that still can't fit says what it got.
- The notes under the figures list any sized room that came out smaller than set, and say whether the plot is at its limit.
- If the plot is already at 400 blocks and a room still can't reach its size, a room next to it (one you haven't sized) may be removed to make space. The sized room's row and the notes under the figures say which room went, so you know why the room count went down; make the size smaller to get it back.
- Randomize keeps to 300 blocks: a room size that would grow a plot past 300 makes it try another base, and it says so when none of its tries fits.
- On a mirrored plan the plot grows on both sides of the mirror line. A room's mirror images take its size, and their rows say so; if you size two mirror images differently, the first room's size wins.
- On an upper floor, a room that needs more room than the floor below gives makes the ground floor grow under it; most then get their size, and a row says when one couldn't.
- In a district, each building of two rooms or more has its own row above its rooms: give it a width × length inside, wall to wall. It gets deeper or shallower as one, moving its back wall onto lawn or yard (or the district grows), and its largest room takes up a change in length. Rooms in a district can be sized too, and the district grows to fit; roads keep their width.
- Castle towers and stair towers keep their fixed sizes.

---

## Views

| View | What it shows |
|---|---|
| **Layers** | One layer at a time, from above. Hover to see world coordinates. **Chunk borders** draws the 16 × 16 chunk grid with labels. |
| **3D** | An isometric view you can turn and cut away by height. With **Machine pads**, **Machines** draws blue outlines of real GregTech multiblocks on the pads (shown here and in Free view only, never exported), picked to fit each pad and the clear height above it and no later than your **My progress** stage. Lower **Cut at** to see inside. |
| **Free view** | The build in WebGL from any angle. Drag to turn, right-drag or Shift-drag to move, scroll to zoom, double-click to reset. Needs WebGL 2. **Lighting** shades it by block light, as it looks at night, so dark corners stand out. |
| **Materials** | Block counts and stack counts. |

**Stats** under the view: footprint (and its size in chunks), height, rooms, blocks, darkest floor light and dark spots. The chunk count is how many chunks the build touches at its placement, which matters for chunk loaders.

---

## Materials

Every block to gather, with counts and stacks. Small detail counts by volume, as the blocks it is cut from. **Export** has the same list as a spreadsheet (CSV).

---

## Placement and export

- **Placement:** the world coordinates of the main floor's north-west corner. With a basement, the planner also tells you the schematic's bottom Y.
- **Facing:** as planned, or turned 90° clockwise, 180° or 90° anticlockwise. The export comes out already turned, slopes, stairs and ladders included. The views stay north-up, but coordinates and chunk borders follow the facing.
- **Downloads:** `.schematic`, `/setblock` commands, a materials CSV, and project files you can reopen.
- **Share link** (top of the page): one link holds the whole plan. It leaves out what is still at its default, so it stays short; 3D models of your own make it longer. Opening someone's link never costs you your own plan: the page keeps yours aside, and **Back to my plan** at the top brings it back. **Keep this one instead** drops it.
- Your current plan is saved in the browser between visits.

For how to load the schematic in game, see [Putting it in your world](README.md#putting-it-in-your-world).
