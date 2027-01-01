# Plan: a Factory layout, with two themes

Status: phases 1 to 4 are built, not released (29 December 2026). A new layout and new themes are a MINOR release: old share links and project files build as before. Every new option starts **off**, or does nothing outside a factory.

**In short**
- One new layout, **Factory**: a single building round one tall machine hall, with galleries, side bays on every floor, an office front and a loading dock. Four plans to choose from.
- Two new themes, because your pictures show two different factories: **Brick foundry** and **Modern factory**.
- A full set of details for each theme: 10 pieces of furniture, 6 centrepieces with a grand monument version of each, banners, lanterns, doors, desks, windows and signs.
- Nine phases. The first two already give a factory you can build.

**How it differs from what is there.** *Industrial zone* and *Warehouse district* are districts: many small buildings on roads. *Dark industrial*, *Industrial* and *Warehouse* are palettes of steel and sheet metal. None of them has one great hall, a factory roof, chimneys, a crane, or red brick with brass.

## 1. The references

### Your six pictures

| Picture | What it shows | What to borrow |
|---|---|---|
| **1. White works at night** | A long hall behind a three-storey white front, off-centre glass stair tower, thin red bands, dark plinth. A huge lit truss on two towers spans the front, with more behind it down the hall. Rows of long roof ridges. | The front block, red bands, stair tower, ridged roof. Its lit trusses on towers are left out: too close to this one base. The giga structure takes their place |
| **2. Dark hall inside** | One very tall hall. Concrete piers with a cyan line up each, rust-coloured panels between them, high windows above. Galleries on several levels, a walkway down the middle, and the floor cut into openings with hazard-striped edges over a lit level below. Box lamps on rods, roof trusses. | The whole **high bay**: piers, galleries, floor openings, hanging lamps, trusses |
| **3. Terraced offices** | Four floors stepping back, pale bands between dark glass, paired fins up the front, thin teal and warm lines under each band, blossom trees by the door. | The **Stepped works** plan, paired fins, lines under the bands |
| **4. Twin brick foundry** | Two long brick halls with a small double-gabled house between them. Clerestory windows under dark roofs, brick piers, arched windows, round gable windows, square chimneys, corner towers, brass studs. | The **Twin halls** plan, clerestory roof, chimneys, round windows, brass |
| **5. Foundry inside** | Brick piers with steel and brass caps carrying riveted beams, steel roof trusses, white caged lanterns on chains, dark brick to shoulder height, machine bays marked on the floor. | **Trusses**, riveted beams, caged lantern, wainscot, **marked bays** |
| **6. White campus** | A glass hall with four rows of roof lights beside a taller block with a glass lift tower. Thick white corner piers with a dark band. A white-ribbed, planted canopy with cyan light runs round the plot. | Big glass bays, **roof lights**, lift tower; the canopy only as the idea of something that runs round the plot |

Pictures 1, 2, 3 and 6 belong together (white outside, dark concrete inside, one bright accent). Pictures 4 and 5 are the other family. That is why there are two themes. The company name and logo in picture 3 are not copied; the building sign takes your own text.

### Real factories

| Place | What to borrow |
|---|---|
| **AEG turbine factory**, Berlin, 1909 | One great hall, 25.6 m wide, 25 m high and 123 m long, with a lower hall 12.5 m wide beside it. 22 steel frames 9 m apart, glass between them leaning slightly inwards, heavy corner pylons, a six-sided gable. **The high bay with a lower side bay, and a frame every 9 blocks.** |
| **Ford plants by Albert Kahn** | Large undivided floors lit from raised glass strips in the roof. **The monitor roof.** Earlier plants stacked work on several floors of a concrete frame: **the side bays.** |
| **Zollverein, Shaft XII**, Essen | Plain brick boxes in a rust-red steel grid, joined by sloping conveyor bridges, with a great winding tower over them. **Grid walls, conveyor bridge, headframe.** |
| **Van Nelle factory**, Rotterdam | White bands and long glass on every floor, glazed bridges, name in large letters on the roof. **Modern factory's front and its roof sign.** |
| **Battersea Power Station**, London | Brick towers under four pale fluted chimneys, about 101 m high; an Art Deco control room looking down into the turbine hall. **Chimneys on towers, and a control room with a window onto the hall.** |
| **Power station turbine halls** (photographs) | A yellow travelling crane on rails along both walls, machines in a row down the middle, painted floors. **The crane, and machines on the centre line.** |
| **Brick mills** (photographs) | Saw-tooth gables in a row, closely spaced buttresses, one round chimney standing apart. **The saw-tooth roof, buttresses.** |

### Minecraft and GregTech bases

Seen as search thumbnails only; I did not open each post, so this is what the pictures show, not what their builders say.
- GTNH bases keep repeating a few things: a coloured walkway through a dark floor, machines in rows either side of it, glass in the roof, wide open floors with railed drops, hazard stripes. One late base has a front of tall fins and blue glass with a round emblem.
- Minecraft factories are nearly always red brick with dark trim, rows of three or four chimneys, a saw-tooth or stepped gable, and tall arched windows.
- The gap: few show a crane or trusses, and in most the inside is one big empty room. That is where the planner can do better.

## 2. The parts, by name

- **High bay**: the tall hall in the middle. **Side bay** (aisle): the lower part along it, on each floor.
- **Head house**: the office block across the front.
- **Frame** and **bay**: the repeated piers and the space between two of them.
- **Clerestory**: high windows above the side bays' roofs. **Monitor**: a raised glass strip along a roof. **Saw-tooth**: a row of roofs, each with one steep glass side.
- **Travelling crane**: a beam that rolls on rails along both walls. **Giga structure**: one huge sci-fi piece over or around the hall, outside.
- **Pit**: an opening in the hall floor over the level below.
- **Conveyor bridge**: a sloping closed passage between two buildings. **Headframe**: a winding tower.

## 3. The layout

```
 Ground floor (Long hall)                    Cut across the hall

 +--------------------------+                      ___glass___
 |  loading dock (doors)    |  back            ___/  monitor  \___
 +------+------------+------+                 |  X  X trusses X  X |
 | side |            | side |                 |====== crane =======|
 | bay  |            | bay  |             ____|                    |____
 |------|  HIGH BAY  |------|            |room| gallery    gallery |room|
 | side | [pad][pad] | side |            |____|__                __|____|
 | bay  | [pad][pad] | bay  |            |room| gallery    gallery |room|
 |------| [pad][pad] |------|            |____|__                __|____|
 | side |            | side |            |bay |  [pad]  ||  [pad]  | bay|
 +------+-----++-----+------+            +----+--------------------+----+
 | office | lobby  |control |            :    :   pits   (option)  :    :
 +--------+--------+--------+  front
```

### How it is laid out
1. **The high bay** runs the length of the building. It is the plan's core, so it is open through every floor, as an atrium is. Its width comes from the machine pads: whole pads, a service border, and a walkway down the middle.
2. **Frames** every 7, 9 or 11 blocks set the rhythm for everything: piers inside, piers outside, windows, side-bay walls, trusses, lamps.
3. **Side bays** on both sides, on every floor, cut into rooms on the frame lines. Upstairs they open onto **galleries** along the hall.
4. **The head house** across the front: a lobby in the middle, offices, and a **control room** upstairs with a window onto the hall. The main stairs are here, so none stand on the machine floor.
5. **The loading dock** at the back: large doors under a canopy, onto a paved yard.
6. **Walkways** cross the high bay between machine rows, never over a pad.

### Four plans

| Plan | Shape | Smallest plot (confirmed, small machine pads) | From |
|---|---|---|---|
| **Long hall** | One high bay, side bays, head house | 48 × 64 | 1, 2, AEG |
| **Twin halls** | Two high bays side by side with an open court between, a small gabled house at its front, a passage across the back | 64 × 64 | 4 |
| **Saw-tooth works** | One wide low hall on rows of pillars, no galleries: the best for many small machines | 48 × 48 | Kahn, brick mills |
| **Stepped works** | Offices and labs in floors that step back over a hall on the ground floor | 48 × 48 | 3, 6 |

### Sizes for GregTech
From the planner's own list of 329 multiblocks (MASSING-PLAN.md): half fit a 5 × 5 pad, 88% fit 15 × 15, and 90% are 15 high or less.
- The hall holds one or two rows of pads: 5, 7, 9, 11 or 15, or one row of 23 or 33. **Auto** follows *My progress*, as machine pads do now.
- With three floors at the usual height the hall is over 20 blocks clear, enough for all but the tallest tenth. The crane and the walkways take some of that, so each has its own switch, and a note says how high a machine still fits.
- With one floor the hall can still be taller than its side bays: **Core height** already does this.

### Rooms
Names matter: they choose the centrepiece and furniture. Machine Shop, Assembly, Ore Processing, Boiler House, Power House, Pattern Shop, Fluid Processing, Test Bay, Stores, Loading Bay, Control Room, Drawing Office, Canteen, Lockers, Lobby. (Not "Chemical Plant": today "plant" brings a terrarium.)

## 4. Roofs, outside and inside

Whole blocks and ArchitectureCraft unless marked **(T)**, which needs LittleTiles. Each is a choice in Details, shown as pictures.

**Roof of the hall:** Flat with roof lights · Monitor · Saw-tooth · Gable with clerestory · Barrel. The rest of the building keeps its flat roof and parapet.

**Outside**

| Part | Choices |
|---|---|
| **Chimneys** | None, 1, 2, 3 or 4 in a row. Square brick with bands, round, or pale and fluted. Over the Boiler House where there is one, with a hollow flue |
| **Giga structure** | Off, *Captive star* or *Accelerator rings*. **Captive star**: a glowing core in a split shell, held over the hall by four open lattice arms (on a small base curved and all in tiles; on a larger one straight, out of smooth slopes with tiles for the braces and joints), with a beam down through the roof into a collector above the walkway. **Accelerator rings**: three giant rings standing in the ground, with the hall running through them and pipes of light joining them. They need clear ground on both sides of the building. Both take the theme's colours. Pictures: `mockups/factory-plan/index.html` |
| **Piers** | Flat, buttresses (brick), paired fins or thick corner piers (modern) |
| **Stair tower** | Glass tower on the front, to one side: a new look for the stair towers there are now |
| **Loading dock** | Canopy, raised dock with steps, marked lanes, garage doors **(T)** |
| **Yard pieces** | Storage tanks, silos, water tower, headframe, pipe bridge |
| **Conveyor bridge** | Twin halls only: joins the two upstairs |
| **Round the plot** | *Arc pylons*, an *ore railway* or a *coolant canal*, one at a time. Our own designs, in place of the planted canopy, which was too close to picture 6. Sculpted with the kit in [SCULPTING.md](SCULPTING.md) in Tiles; blocks and ArchitectureCraft shapes without |
| **Roof sign** | The building sign's text in letters 3 to 5 high, standing on the roof edge **(T)** |

**Inside the hall**

| Part | Choices |
|---|---|
| **Roof trusses** | Off, Plain, Arched. One on each frame |
| **Travelling crane** | Off, One, Two. Rails on brackets, a bridge with a trolley, hook and cab. Whole-block beam; hook and cab **(T)** |
| **Galleries** | One side, both sides, all round |
| **Walkways across** | None, one down the middle, or one every few frames |
| **Pits** | Off, or openings between the walkways down to a lit basement (picture 2), with hazard edges and railings |
| **Marked bays** | A new floor design: each pad a dark panel with a pale edge and a corner mark, a banded walkway between (picture 5) |
| **Wainscot** | Dark brick or concrete to 3 high, the wall block above |

Trusses, chimneys, the hall roofs, marked bays and buttresses would suit other layouts too. They are built for the factory first and offered elsewhere in phase 8.

## 5. The two themes

![The two palettes: Brick foundry above, Modern factory below](mockups/factory-plan/palettes.png)

Every block below is in the pack's catalogue and has a texture where one is needed; I checked both lists against `docs/blocks.json`. **Brick foundry** needs LV (steel, brass, nether brick fence); **Modern factory** needs Steam (its lamps and glass). *Adapt to my tier* covers earlier stages.

| Part | Brick foundry | Modern factory |
|---|---|---|
| Walls | Bricks | White concrete |
| Base, roof edge | Deepslate bricks | Dark smooth concrete (`nucrete` 3) |
| Corner pillars | Polished deepslate | Light gray concrete |
| Skirting | Deepslate bricks | Dark concrete panel (`nucrete` 1) |
| Accent | Smooth nether brass | Orange concrete (was red, too close to picture 1) |
| Door frames | Chiseled deepslate | Black concrete |
| Room floors | Weathered cement (`brutalism` 9) | Light smooth concrete (`nucrete` 11) |
| Aisles, corridors | Deepslate tiles | Dark concrete tiles (`nucrete` 4) |
| Ceilings, roof | Deepslate tiles | Dark smooth concrete |
| Lights | Yellow froglight | Light blue froglight |
| Light bars, trim | Orange neonite | Teal neonite |
| Glass | Thickened glass | Thickened glass |
| Stairs, railings | Deepslate brick stairs, iron bars | Stone brick stairs, iron bars |
| Supports, caps | Steel (`steelblock` 1), cut nether brass | Dark smooth concrete, hazard block |
| Basement | Dark concrete tiles, deepslate bricks | Dark concrete tiles, breezeblocks |
| Roads, yards | Cobblestone, plain cement | Asphalt, dark smooth concrete |
| Lamps outside | Glow lantern on a nether brick fence | Light blue froglight on a metal fence |
| Worn blocks | Aged bricks | Light breezeblocks |

**Against the near ones:** *Steam era* is brick too, but with copper, wooden floors and bronze; Brick foundry has black stone, pale floors and brass only as an accent. *White lab* is white too, but clinical all through; Modern factory is dark concrete inside with red bands and rust-coloured panels.

**Paints for small details:** Brick foundry keeps the usual gold and wood. Modern factory gets its own: steel for gold, gray for wood, and a rust colour (after `sheetmetal` 7, picture 2).

## 6. The details for each theme

New designs are in **bold**; the rest exist. About five per theme, as you asked for before.

| Detail | Brick foundry | Modern factory |
|---|---|---|
| **Furniture** (5 new each) | **Casting moulds** on a sand bed, **Anvil and tongs**, **Pattern shelves**, **Coal bunker**, **Valve wall** | **Control cabinet** with lit switches, **Parts conveyor**, **Tool trolley**, **Gas bottles** in a rack, **Pipe manifold** |
| **Centrepieces** | **Pouring ladle**, **Steam hammer**, **Blast furnace**; then Beam engine, Gears, Ore sample | **Turbine**, **Forging press**, **Distillation column**; then Robot arm, Reactor core, Tesla coil |
| **Monuments** | A grand redraw of each new one, then Star forge, Beam engine, Gears | A grand redraw of each new one, then Star forge, Rocket, Tesla coil |
| **Banners** | **Hammer and tongs**, **Anvil**, Flame | **Works** (saw-tooth and chimney), **Bolt**, Gear |
| **On chains** | **Ladle**, Hook, Lantern, Gear | **Pulley block**, Hook, Ball, Gear |
| **Wall lanterns** (5) | **Caged lantern on a bracket**, Gas lamp, Hood, Valve, Work lamp; amber | **Bulkhead lamp**, **Tube in a guard**, Blade, Slats, Beacon; white |
| **Hanging lanterns** (3) | **Caged lantern** (picture 5), Hood, Bulb | **High-bay box on rods** (picture 2), **Twin tubes**, Hood |
| **Desk** | Workbench | **Control desk**: sloped, with dials and screens; also in every Control Room |
| **Doors** | **Riveted iron, arched**; garage door outside | **Glass panel with a hazard foot**; garage door outside |
| **Chairs, beds, ladders** | Stool, bunk, iron | Stool, bunk, iron |
| **Window frames** | **Factory sash** (small panes), arched top | **Factory sash**, square |
| **Stained glass** | None to begin with (gears would hide the sash's panes); still a choice | None |
| **Railings** | Pipe | Pipe, with a hazard-striped foot |
| **Wall panels** | Plain mouldings | **Rust panels** between the piers |
| **Accent bands** | Gauges | Hazard stripes |
| **Floors** | Hazard border, Compass medallion | Hazard border, Squares medallion |
| **Pillars** | **Riveted steel cap** on brick | Tech carving with a line of light |
| **Corridors** | Round ribs | Tech ribs |
| **Plants** | Few: fern and broadleaf pots, ivy outside | Blossom trees and clipped balls by the doors (picture 3) |
| **Courtyards** | Tech court | Tech court |
| **Tunnels** | Arcade | Shell (white beams) |
| **Benches** | Wood | Modern |
| **Sign letters** | Serif | Plain |
| **Chains, worn stone, roof vents** | Chains, some wear, vents | Chains, no wear, vents |

**Count of new designs:** 10 pieces of furniture, 6 centrepieces, 6 grand monuments, 4 banner signs, 2 chain ends, 6 lanterns (3 wall, 3 hanging), 1 desk, 2 doors, 1 window frame, 1 wall panel, 1 pillar cap, 1 floor design. Also two looks for **Furniture style** ("Foundry", "Modern factory").

**Where the centrepiece goes.** Centrepieces now stand in the core, which here is the machine floor. In a factory it goes in the lobby. *Centrepieces go: rooms* puts more in the side bays, and a monument stands before the front, or in the court of Twin halls.

**Room names** that pick a new piece: Casting, Foundry → Pouring ladle · Forge, Press → Forging press · Turbine, Power House → Turbine · Distillation, Refinery → Distillation column. A name that brings something else today keeps it in every other theme.

## 7. Settings

**Plan → Factory** (shown only for this layout): *Factory plan* (Picked from the seed, Long hall, Twin halls, Saw-tooth works, Stepped works) · *Frame spacing* (Auto, 7, 9, 11) · *Machine rows* (Auto, 1, 2) · *Galleries* · *Walkways across* · *Pits* · *Loading dock*.

**Plan → Factory: hall and outside:** *Hall roof* · *Chimneys* and *Chimney look* · *Piers* · *Roof trusses* · *Travelling crane* · *Yard pieces* · *Conveyor bridge*. *Round the plot* goes in Grounds, *Roof sign* and *Giga structure* in Tiles.

These existing settings work as they are: Width, Length, Rooms (counts side bays), Floors, heights, Machine pads, Basement, Odd room sizes, Mirror one axis, Entrances, Per-room colours, Gradients. These are hidden for a factory: Massing (Stepped works has its own), Overhang, Atrium (the hall is one), Pyramid roof.

## 8. Parity: every place a layout or theme must appear

An unlisted theme does not fail today: it quietly gets the laboratory's furniture, lanterns and banners. So phase 1 starts with a test that names each table below and fails if a theme only matches the catch-all line.

| Area | Files |
|---|---|
| Palette, Randomize list | `themes.js` |
| Detail set | `themesets.js` |
| Furniture, looks, benches | `furniture.js` |
| Centrepieces, room names | `pieces.js`, a new `figures-works.js` |
| Monuments | `monuments.js`, `figures-grand.js`, a new `figures-grand-j.js` |
| Banners and chains | `hangings.js` |
| Lanterns | `lanterns.js` |
| Desks, and railings that follow them | `desks.js`, `railings.js`, `features.js` |
| Doors, gates, chairs, beds, ladders | `works.js` |
| Plants | `plants.js` |
| Stained glass, tunnels, courtyards, letters | `stained.js`, `tunnels.js`, `yards.js`, `lettering.js` |
| Paints | `detail.js` (`LOOK_INKS`, `inksOf`) |
| Layout | `layout.js` (`STYLES`), a new `factory.js`, `plans.js`, `build.js` |
| Menus | `settings.js`, `choicemenu.js`, `detailmenu.js`, `index.html` |
| Pictures | `docs/img/choices` and `docs/img/details`: one for every new choice; tests fail without them |
| Words | `GUIDE.md`, `README.md` (16 layouts and 23 themes become 17 and 25), `CHANGELOG.md`, `CHECKS.md` |
| Mod | New core bundle and pictures, parity test, autotest base in the GTNH-Base-Planner repository |

**Traps found while reading the code**
1. **Randomize picks from the list of layouts, themes and floor designs.** Adding to any of them would change what every old seed gives. The factory needs a flag that keeps it out of that pick and a hash of its own, as castles have; the themes go in `RANDOM_LATER`; the new floor design is left out of the pick.
2. **"A mix" of centrepieces counts through its family's list.** New pieces in *Technology* would change saved plans that use its mix. They get a new family, **Industry**.
3. **Desks decide more than desks.** Any kind but "office" counts as old-fashioned and sets the railing, so the control desk must be named in both places.
4. **The atrium's well has its corners cut off** and sits well in from the walls. The hall needs a long, square-cornered one.
5. **Roofs are flat, a dome, a spire or a pyramid today.** The hall roofs are the largest piece of new building code.

## 9. Phases

| # | What | You get |
|---|---|---|
| **1** (done 29 Dec 2026) | The parity test; both palettes and detail sets using designs that exist | Two new themes on all 16 layouts |
| **2** (done 29 Dec 2026) | **Factory layout**, Long hall: high bay, side bays, galleries, head house, dock, frames, marked bays, flat roof with roof lights | A factory you can build and use |
| **3** (done 29 Dec 2026) | Hall roofs, trusses, chimneys, piers, stair tower | It looks like a factory from outside |
| **4** (done 29 Dec 2026) | Furniture, desk, doors, sash windows, lanterns, banners, panels, caps; the two furniture looks | The themes have designs of their own |
| **5** (done 30 Dec 2026) | Six centrepieces and their grand monuments, with pictures to approve before they go in | Parity with the other themes |
| **6** (done 30 Dec 2026) | Crane, walkways, pits, giga structure (Captive star and Accelerator rings; redrawn with the sculpting kit the same day) | Pictures 1 and 2 |
| **7** (done 30 Dec 2026) | Twin halls, Saw-tooth works, Stepped works, conveyor bridge; Randomize | All four plans |
| **8** (done 30 Dec 2026) | Yard pieces, what runs round the plot (arc pylons, ore railway, coolant canal), roof sign; trusses, roofs, chimneys, piers and walkways for other layouts and for the halls of Industrial zone | The rest of pictures 4 and 6 |
| **9** (done 31 Dec 2026, but for the release) | Guide, pictures, mod bundle, in-game test, release | Release, on your word |
| **10** (done 31 Dec 2026) | Catwalks: a network of long level runs with stairs, in the hall and on other layouts, in place of the straight walkways | Your six pictures of catwalks |

Work stays on `claude/fine-detail` or a branch from it. Nothing goes to `main` until you say so.

## 10. Tests

- **Every theme is named in every table** (section 8), with 5 or more pieces of furniture, 5 wall and 3 hanging lanterns.
- **The hall is clear:** no pillar, stair, truss, crane or walkway stands on a pad, or inside the height the note promises.
- **Everything can be reached:** every side bay, gallery, walkway and pit, from 48 × 64 up, with 1 to 4 floors and odd room sizes on and off.
- **Frames line up:** piers, windows, trusses and side-bay walls stand on the same lines; a mirrored plan stays mirrored.
- **Roofs are whole:** no holes or seams (the `slopeSeams` figure), and no spot on a roof, canopy, crane or giga structure at light 7 or less (`darkRoof`).
- **Old plans are unchanged:** the same seeds give the same random bases as before, and the parity schematics are the same byte for byte.
- **Ratchet:** the 12-base tile count and added lights do not rise. A new figure: frames that do not line up.

## 11. Risks

| Risk | What we do |
|---|---|
| The hall's roof is large and may need many ArchitectureCraft pieces | Slopes only on the faces you see; flat inside; stair blocks when slopes are off; measure in phase 3 |
| Trusses and a crane in LittleTiles over a long hall add up | Beams in whole blocks, tiles only for hook, cab and rivets; they count toward *Most tiles* and are left out first |
| Mobs on beams, galleries and roofs | Checked by the light tests; lamps under the trusses |
| Galleries leave little hall on small plots | Below the smallest plot, one gallery, then none, with a note |
| The Catwalks mod's own blocks would suit galleries | Not used at first: they need LV, and how they join and light is untested. Added to section 13 |

## 12. Questions for you

1. **Themes:** both, as planned? I recommend both. If only one, Modern factory covers four of your six pictures.
2. **Names:** *Brick foundry* and *Modern factory*, or others?
3. **Accent of Modern factory:** red bands with teal light (pictures 1 and 6), or teal only (picture 3)? **Settled: safety-orange bands with teal light; red was too close to picture 1.**

## 13. Saved for later

Options not picked are kept here and leave the list when they are built.
- **Factory campus:** a district with a hall, an office block, a power house and a tank yard inside one of the rings round the plot.
- **Pipe trench** round the plot: an open trench of coloured pipes, valves and gauges, lit from below, with steel grating at each way in.
- **Rail siding** into the loading dock, with a platform.
- **Catwalks and Modern Markings blocks** in place of the planner's own galleries and floor marks.
- **Launch rail:** a third giga structure, a track along the hall's ridge that sweeps up over the front through ring coils (drawn in the mockup).
- **Smooth solid arms** for the Captive star, the same shape without the lattice.
- **A narrower stance** for its lattice arms, with the feet nearer the star.
- **Cooling towers.**
- **Art Deco control room**, after Battersea.

## Sources

**Real factories:** [Structurae, AEG turbine factory](https://structurae.net/en/structures/aeg-turbine-factory) · [Berlin.de, AEG turbine factory](https://www.berlin.de/en/attractions-and-sights/3560168-3104052-aeg-turbine-factory.en.html) · [EBSCO, Completion of the AEG Turbine Factory](https://www.ebsco.com/research-starters/history/completion-aeg-turbine-factory) · [SAH Archipedia, Ford Louisville plant](https://sah-archipedia.org/buildings/KY-01-111-0027) · [Baukunst NRW, Zollverein XII](https://www.baukunst-nrw.de/en/projects/Objekt-Highlight--183.htm) · [Wikipedia, Van Nelle Factory](https://en.wikipedia.org/wiki/Van_Nelle_Factory) · [Battersea Power Station, heritage](https://batterseapowerstation.co.uk/about/heritage-history/) · [Historic England, Battersea](https://historicengland.org.uk/listing/the-list/list-entry/1357620)

**Photographs (Wikimedia Commons searches):** [saw-tooth brick factories](https://commons.wikimedia.org/w/index.php?search=sawtooth+roof+factory+brick&title=Special:MediaSearch&type=image) · [turbine halls and cranes](https://commons.wikimedia.org/w/index.php?search=turbine+hall+crane&title=Special:MediaSearch&type=image) · [Zollverein](https://commons.wikimedia.org/w/index.php?search=Zollverein+Schacht+XII&title=Special:MediaSearch&type=image) · [Van Nelle](https://commons.wikimedia.org/w/index.php?search=Van+Nelle+fabriek&title=Special:MediaSearch&type=image)

**Minecraft and GTNH (image searches):** [GTNH bases and machine halls](https://www.ecosia.org/images?q=gtnh+factory+base+reddit+machine+hall) · [GTNH base tours](https://www.ecosia.org/images?q=gtnh+base+tour+reddit+feedthebeast+factory) · [brick factories in Minecraft](https://www.ecosia.org/images?q=minecraft+brick+factory+build+chimney+sawtooth+roof+industrial)
