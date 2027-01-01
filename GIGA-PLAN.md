# Plan: giga structures for every layout and theme

Status: phase 1 (groundwork) is built, 1 January 2027; no new giga structure yet. Work goes on `claude/fine-detail`.

**Phase 1, where it is:** the register of all 31 with their places and themes (`giga.js`); the finder for a level roof, a tower's or pyramid's top and open ground (`roofSite`, `peakSite`, `openSite` in `gigasite.js`); ground round, beside or before a base (`gigaStrip` in `yardworks.js`, which a new one joins by adding its need to `GIGA_GROUND`); the *Suits this theme* tag in the menu; the hanging line (`hang` in `grand-kit.js`). Not done: a note for "no room beside a base this large", which comes with the first structure that can say it, and the menu in the in-game mod, which gets the marks as data (`marked`) but does not show them yet.

**In short**
- Today there are two giga structures, the **Captive star** and the **Accelerator rings**. Six layouts can have neither, and about half the themes have none that suits them.
- This plan adds **29 new ones**, so every layout and every theme has at least three that suit it, and never only creatures.
- Any giga structure can go with any theme. The menu marks the ones that **suit this theme**.
- One that stands round or beside the base makes the plot larger, as the rings do.
- Nothing moves. Each is drawn frozen mid-motion: a crane with its load half lifted, a dragon mid-coil.
- Seven phases. After the second, every layout has a choice of at least three.

## 1. The references

### Your five pictures

| Picture | What it shows | What to borrow |
|---|---|---|
| **1. Steampunk works on a crag** (builder's mark: paintergigi) | A timber works on a rock, three chimneys, great gear wheels standing over the roof, a water wheel, a claw crane, an airship chained to a pagoda, and a train hanging under a rail. | **Airship dock** (the chain down to the building is the good part), the claw for the **Colossus crane**, the **Gear crown** and the **Hanging magrail** |
| **2. White campus round a sphere** | A blue sphere inside a thick lit ring collar, carried on four curved pylons that stand on the ground, in the middle of a campus. | The **Standing star**: the ring collar, and pylons that stand on the ground, not on roofs |
| **3. Dark tower on a floating rock** | Four horns curve up from a tower's corners and cradle a green crystal between their tips. The tower stands on a floating island of purple crystal. | The horns for the **Chained crystal** (a second way to hold it), and the island for the **Sky isle** |
| **4. Dragon round a tower** | A dragon coiled twice round a slim tower in a rising spiral, head out over the top, a crystal held in the middle of the coil. | The **Wyrm**: the rising coil, the head clear of the building, the back's banded colour |
| **5. Brick foundry with roof cranes** | Two tall masts on a brick hall's roof, each with a jib, chain rigging and large counterweight wheels, lifting a ladle from a chimney stack. A train alongside. | The **Twin derricks**, and chain rigging and counterweights for the **Colossus crane** |

None is copied. Each standout feature is redesigned for the planner's own bases.

### Real machines and monuments

| Place | What to borrow |
|---|---|
| **Samson and Goliath**, Belfast | Two shipyard gantry cranes 96 m and 106 m high with a span of 140 m. **A crane that straddles a whole building.** |
| **Arecibo telescope**, Puerto Rico | A platform hung 150 m over a dish by cables from three towers. **The Great dish's hung receiver: three masts outside the plot, so it fits over any layout.** |
| **Wardenclyffe Tower**, New York | Tesla's lattice tower, 57 m high under a ribbed dome 21 m across. **The Storm spire.** |
| **Wuppertal Schwebebahn**, Germany | Trains hanging under a rail on bare steel portals, over streets and a river, since 1901. **The Hanging magrail.** |
| **El Castillo**, Chichen Itza | At the equinox, shadows form a snake down the stair to a carved serpent head at its foot. **The Stone serpent lies along the stair, head at the bottom.** |
| **Colossi of Memnon**, Luxor | Two seated statues about 18 m high before a temple that is gone. **Colossi avenue: seated, in a pair, at the approach.** |
| **Lighthouse of Alexandria** | Over 100 m high, in three stages. **The Great lighthouse.** |
| **Megastructures of science fiction** | The space elevator (a tether to orbit, proposed in 1895) and the orbital ring. **The Sky tether.** |
| **Bagger 293**, Germany | A bucket-wheel excavator 96 m high, the largest land vehicle. **The Great digger** (saved for later). |

### Films, games and books

From memory: my searches found nothing useful on these, so they are ideas, not checked facts. None is to be copied.
- A flying island held up by a great crystal, and a castle that walks: the **Sky isle**.
- A giant's skeleton with a town inside its ribs, a staple of fantasy art: **Titan's bones**.
- Black monoliths with green lightning, from tabletop science fiction: the mood of the **Monolith ring**, drawn as a gothic laboratory for Tomb world, with no statues.
- The world tree of Norse myth: the **World tree**.
- Orreries and armillary spheres in fantasy observatories: the **Grand orrery**.
- Launch towers with swing arms and a flame trench, and ships held in dock by gantry arms: the **Rocket pad** and the **Space dock**. Not yet researched; phase 5 starts with that.

### Minecraft builds

Search results were thin: lists of "mega builds" name dragons guarding buildings, ships, and futuristic cities, and little else. The gap is the same as for factories: giant pieces are nearly always built alone on empty ground. Ours stand on, round or over a working base.

## 2. Where one can stand

| Place | What it is | Layouts |
|---|---|---|
| **Roofs** | On flat roofs wide enough, found as the Captive star's place is today (`gigasite.js`) | Cross, Ring, Spine, Campus grid, Pavilions, Warehouse district, Industrial zone, Factory campus, Cityscape, Town square, Castle (a large keep), Factory |
| **Crown** | On top of a tower | Wizard towers, Castle |
| **Apex** | Over the tip of a pyramid | Pyramid, Necropolis |
| **Open ground** | On a green, square, bailey, court or park inside the plot | Village, Town square, Suburb, Castle, Cityscape |
| **Round the plot** | Feet outside the base on all sides. The plot grows by the same on every side | Every layout |
| **Beside** | Along one side. The plot grows on that side only | Every layout |
| **Approach** | Either side of the way to the front door | Pyramid, Tomb, Necropolis, Castle |

## 3. The roster

A **creature** is marked ●. Wherever a creature suits, a machine or a piece of architecture suits too (sections 4 and 5).

### Tech and space

| Giga structure | What you see | Stands |
|---|---|---|
| **Captive star** (built) | A burning ball held over the roofs by four lattice claws, its beam coming down into a collector | Roofs |
| **Accelerator rings** (built, Factory only) | Three to seven great rings round the hall. Phase 6 lets them go round any single building | Round the plot |
| **Standing star** | The star inside a thick lit ring collar, on four curved pylons that stand on the ground, over a green, a court or the whole of a small base | Open ground, round the plot |
| **Sky tether** | A space-elevator cable straight up to the height limit from a ribbed anchor dome, a climber car part-way up, a station ring near the top, stay cables out to the corners | Roofs, crown, open ground |
| **Rocket pad** | A rocket far taller than the base on a pad beside it: a lattice service tower with swing arms and a crew bridge, a flame trench, fuel tanks, lightning masts, a crawler road to the building | Beside |
| **Space dock** | A ship held level over the base in a cradle of gantry arms, boarding tubes down to the roof, running lights along the hull. Where no roof is wide enough, the cradle stands on masts round the plot | Roofs, or round the plot |
| **Launch rail** (saved in FACTORY-PLAN.md) | A track along the building's ridge that sweeps up over the front through ring coils, a craft on it | Roofs of a long building |
| **Great dish** | A dish as wide as the base, tilted to the sky on a gimbal. Where no roof is wide enough: the dish lies round the base and the receiver hangs over it on cables from three masts | Roofs, or round the plot |
| **Shield dome** | Emitter pylons round the plot throw a lattice half-dome of light over everything, open in panels, with a bright ring at the top | Round the plot |
| **Fusion torus** | A twisted ring of glowing plasma inside coil after coil, lying on the roofs, with feed pipes and a cryo plant | Roofs |
| **Hanging magrail** | A loop of rail on tall portals round the plot and across it, trains hanging under it, a station on a roof or a tower | Round the plot |

### Industry and steam

| Giga structure | What you see | Stands |
|---|---|---|
| **Colossus crane** | A gantry that straddles the whole base on two pairs of legs, a trolley on its beam, a load or a claw half lifted on chains, counterweight wheels, a driver's cab | Round the plot |
| **Twin derricks** | Two tall masts on the roof, each with a jib, chain rigging and counterweight wheels, a ladle or a crate hanging between them | Roofs |
| **Gear crown** | Meshing gear wheels several storeys high standing over the roof, driven by a water wheel or an engine at the side | Roofs, beside |
| **Great engine** | A flywheel several storeys high, half sunk in a pit beside the building, with its rocking beam, connecting rod and a boiler house | Beside |
| **Airship dock** | A lattice mooring mast with a rigid airship riding over the roofs, its gondola hanging below, chained down at bow and stern | Roofs, crown, open ground |
| **Sky cannon** | A vast barrel rising at an angle out of a pit, on a toothed turning ring, with recoil rams and shell hoists | Beside, open ground |

### Brass and magic

| Giga structure | What you see | Stands |
|---|---|---|
| **Grand orrery** | Armillary rings inside each other round a lit sun, planets on long arms, a toothed base ring | Roofs, crown, apex |
| **Chained crystal** | A giant shard floating overhead with fragments orbiting it. Held by four chains to anchors, or cradled between four horns that curve up from the corners | Crown, roofs, apex |
| **Great alembic** | Glass globes several storeys high on a copper frame, coiled condensers between them, a furnace below, liquid glowing inside | Roofs, beside |
| **Storm spire** | A lattice tower under a ribbed dome, lightning frozen from it to rods on the roofs round it | Roofs, crown, open ground, beside |
| **Leviathan** ● | A sea serpent arching in and out of the ground round the base, head reared over the front, fins along its back | Round the plot |

### Stone, timber, nether and end

| Giga structure | What you see | Stands |
|---|---|---|
| **Wyrm** ● | A dragon coiled round the tallest part in a rising spiral, wings half spread, head out over the top | Crown, roofs, apex |
| **World tree** | A tree whose trunk fills the green and whose canopy spreads over the whole plot, roots over the ground, lanterns hanging from the boughs | Open ground, or round the plot with the trunk behind |
| **Titan's bones** ● | The ribs of a fallen giant arching over the base from both sides, the spine along one edge, the skull at the front | Round the plot |
| **Sky isle** | A floating island of rock over the base, a waterfall or chains hanging from it, a small ruin or beacon on top | Over roofs, crown, open ground |
| **Great lighthouse** | A tower in three stages, far taller than the base, a great lens at the top and a beam out over the roofs | Beside, crown |

### Tombs and pyramids

| Giga structure | What you see | Stands |
|---|---|---|
| **Floating capstone** | The pyramid's tip lifted off and hovering, rings of light turning between the two, a beam to the sky | Apex. On other layouts: over the middle roof, as a floating pyramidion |
| **Monolith ring** | Tall black pylons round the plot, lightning arcing from each to a dark crescent hung over the middle | Round the plot |
| **Colossi avenue** ● | Pairs of seated giants facing each other along the approach, taller than the front of the building | Approach |
| **Stone serpent** ● | A feathered serpent lying down each stair or face, head resting at the foot | Apex and faces. On other layouts: along the roof edge |

## 4. Every layout has a choice

At least three, and at least two that are not creatures.

| Layout | Suited giga structures |
|---|---|
| Cross, Ring, Spine, Campus grid, Pavilions | Captive star, Space dock, Sky tether, Great dish, Fusion torus, Grand orrery, Great alembic, Storm spire, Twin derricks, Gear crown, Airship dock, Sky isle · round: Accelerator rings, Standing star, Shield dome, Hanging magrail, Colossus crane, Monolith ring, Leviathan ●, Titan's bones ● · beside: Rocket pad, Great engine, Sky cannon, Great lighthouse |
| Wizard towers | Grand orrery, Chained crystal, Storm spire, Sky tether, Airship dock, Sky isle, Wyrm ● · round: Standing star, Shield dome, Monolith ring, Leviathan ● · beside: Great lighthouse |
| Warehouse district, Industrial zone, Factory campus | Captive star, Space dock, Twin derricks, Gear crown, Airship dock, Great dish · round: Hanging magrail, Colossus crane, Shield dome · beside: Rocket pad, Great engine, Sky cannon |
| Cityscape | Captive star, Sky tether, Great dish, Airship dock, Standing star (in a park) · round: Hanging magrail, Shield dome, Space dock · beside: Rocket pad |
| Village | World tree, Standing star, Sky isle, Airship dock (mast on the green) · round: Shield dome, Great dish (hung), Leviathan ● · beside: Great lighthouse |
| Town square | World tree, Standing star, Sky isle, Captive star, Grand orrery, Storm spire, Airship dock · round: Shield dome, Hanging magrail |
| Suburb | World tree, Standing star, Sky isle · round: Shield dome, Hanging magrail, Great dish (hung) |
| Castle | World tree (in the bailey), Sky isle, Chained crystal, Grand orrery, Storm spire, Wyrm ● · round: Titan's bones ● · beside: Great lighthouse · approach: Colossi avenue ● |
| Pyramid | Floating capstone, Chained crystal, Grand orrery, Stone serpent ●, Wyrm ● · round: Monolith ring, Shield dome, Titan's bones ● · approach: Colossi avenue ● |
| Tomb | Sky isle, Storm spire · round: Standing star, Monolith ring, Shield dome, Titan's bones ● · beside: Rocket pad, Sky cannon · approach: Colossi avenue ● |
| Necropolis | Floating capstone, Chained crystal, Stone serpent ● · round: Monolith ring, Shield dome · approach: Colossi avenue ● |
| Factory | Captive star, Space dock, Launch rail, Fusion torus, Twin derricks, Gear crown, Airship dock · round: Accelerator rings, Hanging magrail, Colossus crane · beside: Rocket pad, Great engine, Sky cannon |

## 5. Every theme has a choice

The three or four the menu marks as **suits this theme**. Every row has at least one that is not a creature.

| Theme | Suits this theme |
|---|---|
| White lab | Captive star, Sky tether, Shield dome, Fusion torus |
| Neo lab | Accelerator rings, Fusion torus, Great dish, Standing star |
| Research lab | Great dish, Fusion torus, Storm spire, Rocket pad |
| Utopia | World tree, Shield dome, Sky tether, Hanging magrail |
| Space station | Space dock, Rocket pad, Sky tether, Accelerator rings |
| Modern factory | Captive star, Launch rail, Hanging magrail, Space dock |
| Cityscape | Hanging magrail, Sky tether, Shield dome, Standing star |
| Dark industrial | Colossus crane, Sky cannon, Accelerator rings, Hanging magrail |
| Industrial | Colossus crane, Twin derricks, Great engine, Captive star |
| Warehouse | Colossus crane, Hanging magrail, Airship dock |
| Deep bunker | Sky cannon, Rocket pad, Monolith ring, Great dish |
| Brick foundry | Twin derricks, Great engine, Gear crown, Airship dock |
| Steam era | Airship dock, Gear crown, Great engine, Great alembic |
| Brass observatory | Grand orrery, Gear crown, Airship dock, Great dish |
| Alchemist's tower | Great alembic, Storm spire, Chained crystal, Grand orrery |
| Arcane sanctum | Chained crystal, Sky isle, Wyrm ● |
| Tidecaller | Great lighthouse, Grand orrery, Sky isle, Leviathan ● |
| Castle | Sky isle, World tree, Wyrm ● |
| Stone keep | World tree, Great lighthouse, Wyrm ●, Titan's bones ● |
| Timber hall | World tree, Airship dock, Great lighthouse |
| Nether fortress | Chained crystal, Monolith ring, Titan's bones ●, Wyrm ● |
| End city | Chained crystal, Sky isle, Wyrm ● |
| Desert tomb | Floating capstone, Colossi avenue ●, Titan's bones ● |
| Tomb world | Monolith ring, Floating capstone, Storm spire, Sky cannon (no statues: Colossi avenue is not marked) |
| Jungle temple | World tree, Floating capstone, Stone serpent ●, Colossi avenue ● |

Each is drawn in the plan's own blocks, accent and light (`body`, `accent`, `glow`), so it changes with the theme. A few change form too: the Wyrm is a skeleton in Nether fortress, the Airship is a timber hull in Timber hall, the Sky isle is end stone in End city, the Rocket pad is a silo with open doors in Deep bunker.

## 6. How they are built

- **Start from SCULPTING.md.** Every one has a fine-detail version and a whole-block version, as the star has. The smooth body is in ArchitectureCraft shapes and fine detail goes on joints only (`bigMix`).
- **Limits, as for the star:** under 250,000 tiles on the largest base, no base over 152 high, no spot on it at light 7 or less, clear of doors and machine bays, mirrored with the plan, and a note when there is no room.
- **What is there already:** the star's ball, beam and collar for the Standing star; `mast`, `girder` and `ram` for cranes, derricks and towers; `cog` and `mesh` for the Gear crown; `bolt` for the Storm spire and Monolith ring; track and trains (`railTile`, `laySiding`) for the Hanging magrail.
- **New shared tools**, each listed in SCULPTING.md when made:
  - **A body along a path:** a thick, tapering body that follows any curve, with scales, fins or bands. For the Wyrm, Leviathan and Stone serpent.
  - **A hanging line:** a chain or cable that sags between two points. For the Airship dock, Chained crystal, Great dish, Sky tether, cranes and derricks.
  - **A floating rock:** built on `crag`. For the Sky isle and the Chained crystal's fragments.
  - **A great tree:** built on `fork`. For the World tree.
  - **A row of portals:** frames at even steps along a path round the plot, turning its corners. For the Hanging magrail, and the Shield dome's and Monolith ring's pylons.
- **Finding a place:** `gigasite.js` grows from "a roof for the star" into one finder for all seven places in section 2.
- **The plot grows** by the rule the rings use today, shared by everything that stands round or beside.
- **The menu:** the same setting (*Giga structure*, under Outside in Tiles), shown as pictures, with a mark on those that suit the theme and only those that can stand on the layout. Old links and plans keep working.
- **Releases:** each phase is a MINOR release. Every new one starts off.

## 7. Phases

Each phase starts with rough pictures of its structures for you to approve, and ends with one test in game.

| Phase | What | Why this order |
|---|---|---|
| **1. Groundwork** | The place finder, the shared plot growth, the picture menu with *suits this theme*, the hanging line | Everything else needs it |
| **2. Layouts with nothing** | Floating capstone, Monolith ring, World tree, Grand orrery, Chained crystal, Standing star | After this, every layout has at least three |
| **3. Industry and steam** | Colossus crane, Twin derricks, Gear crown, Great engine, Airship dock, Sky cannon | The themes nearest the factory work just finished |
| **4. Creatures** | The body along a path, then Wyrm, Stone serpent, Leviathan, Titan's bones | One tool, three creatures |
| **5. Space** | Rocket pad and Space dock (research first), Sky tether, Launch rail, Great dish | |
| **6. Tech** | The row of portals, then Hanging magrail, Shield dome, Fusion torus, and the Accelerator rings round any single building | These themes already have two |
| **7. The rest** | Sky isle, Great lighthouse, Storm spire, Great alembic, Colossi avenue | |

## 8. Questions for you

1. **Launch platform:** one giga structure or two? **Settled: two, the Rocket pad and the Space dock.**
2. **Names:** are the names right, or would you change any? **Settled: all fine.**
3. **Sky cannon:** welcome, or too warlike for a base planner? **Settled: it is fine.**

## 9. Saved for later

Options not picked are kept here and leave the list when they are built.
- **Great digger:** a bucket-wheel excavator beside the base, its wheel over a cut in the ground (Bagger 293). For Industrial, Dark industrial and Warehouse.

## Sources

**Machines and monuments:** [Wikipedia, Megastructure](https://www.wikipedia.org/wiki/Megastructure) · [Gizmodo, 10 theoretical megastructures](https://gizmodo.com/10-theoretical-megastructures-from-big-to-massive-1776749017) · [Wikipedia, Samson and Goliath cranes](https://en.wikipedia.org/wiki/Samson_and_Goliath_(cranes)) · [Wikipedia, Bagger 293](https://en.wikipedia.org/wiki/Bagger_293) · [Guinness World Records, largest land vehicle](https://www.guinnessworldrecords.com/world-records/62664-largest-land-vehicle) · [Wikipedia, Arecibo Telescope](https://www.wikipedia.org/wiki/Arecibo_Telescope) · [Wikipedia, Wardenclyffe Tower](https://en.wikipedia.org/wiki/Wardenclyffe_Tower) · [Wikipedia, Wuppertal Schwebebahn](https://en.wikipedia.org/wiki/Wuppertal_Schwebebahn) · [Structurae, Wuppertal suspension railway](https://structurae.net/en/structures/wuppertal-suspension-railway)

**Ancient sites:** [Exploratorium, El Castillo](https://annex.exploratorium.edu/ancientobs/chichen/HTML/castillo.html) · [Wikipedia, Temple of Kukulcán](https://www.wikipedia.org/wiki/Temple_of_Kukulc%C3%A1n) · [World History Encyclopedia, Colossi of Memnon](https://www.worldhistory.org/Colossi_of_Memnon/) · [World History Encyclopedia, Lighthouse of Alexandria](https://worldhistory.org/Lighthouse_of_Alexandria)

**Minecraft:** [PCGamesN, best Minecraft builds](https://www.pcgamesn.com/minecraft/best-minecraft-builds-ever-30-incredible-projects) · [4netplayers, megaprojects](https://www.4netplayers.com/en/blog/minecraft/minecraft-megaprojects-12-building-ideas) · [Sportskeeda, mega build ideas](https://sportskeeda.com/minecraft/best-minecraft-mega-build-ideas)
