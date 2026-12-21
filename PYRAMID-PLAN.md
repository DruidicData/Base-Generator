# Plan: Pyramid and Tomb layout styles

Status: Phase 0 (pyramid roofs) is built: release 1.16.0. Phase 1 (true and step pyramids, pyramid chambers, the Floor plan setting, the Desert tomb theme) is built: release 1.18.0. Phase 2's entrances and front stair, Grand Gallery, tomb details, hidden chamber, shafts and relieving chambers are built: release 1.19.0. Phase 3, the Tomb style (levels below ground, descending corridors or stair halls, wells, pillared halls, the burial chamber, crypt halls, the way back, four surface entrances, straight, bent and cross plans), is built: release 1.20.0. Phase 4's Temple plan (talud-tablero, a stair up the front with serpent heads, the temple room, the roof comb) is built: release 1.21.0. Stairs up all four sides (set, or with Mirror both axes) are built: release 1.22.0. Phase 5, the Necropolis (the main pyramid, satellite pyramids, the mortuary and valley temples, the causeway, the enclosure wall, the avenue, the sacred lake, mastaba rows), is built: release 1.23.0. The rest is plan only. New layout styles are a MINOR release: old share links and project files build as before. Every new option starts **off**. Randomize may switch an option on, using its own hash of the seed so that every other random pick stays the same.

## 1. What real pyramids and tombs do

| Monument | Plan | What to borrow |
|---|---|---|
| **Great Pyramid of Khufu** (Giza) | A true pyramid with smooth casing on a square base, faces set to the compass. A descending passage leads to an underground chamber. An ascending passage opens into the **Grand Gallery**, a tall, narrow corbelled hall that climbs to the granite **King's Chamber**. Above that chamber are five **relieving chambers** under a pent roof, and small **shafts** run from the King's and Queen's chambers towards the faces. | The core plan: chambers on the centre line, a steep gallery hall that climbs through the mass, relieving chambers as a service floor over the main hall, and shafts. |
| **Giza complex** | Each pyramid has a mortuary temple against its east face. A walled **causeway** runs from there down to a valley temple, with small queens' pyramids and rows of mastaba tombs beside it. | A district plan: main pyramid, satellite pyramids, a causeway, temples, and rows of small tombs. |
| **Step Pyramid of Djoser** (Saqqara) | Six mastabas stacked to form steps, inside a big rectangular **enclosure wall** with panelled niches. The wall has many false doors and one real one, and encloses courts such as the Heb-sed court. | The step pyramid as stacked terraces. A panelled enclosure wall with false doors and a single real gate. |
| **Nubian pyramids** (Meroë) | Small, much steeper pyramids built in clusters, each with a chapel and a pylon gate against one face. | A steep profile, groups of small pyramids, and a chapel at the front. |
| **El Castillo / Temple of Kukulcán** (Chichén Itzá) | Nine terraces with a staircase up the middle of each side, serpent balustrades along the stairs, and a temple on the flat top. An older pyramid is buried inside. | Four-way symmetry with four stairs. A temple room on top. A pyramid inside a pyramid (an inner hall with its own facade). |
| **Teotihuacan** (Pyramids of the Sun and Moon) | **Talud-tablero** terraces: a sloped apron (talud) under a framed vertical panel (tablero), set along the Avenue of the Dead. | The talud-tablero profile for each terrace, built with ArchitectureCraft slopes under a framed band. An avenue linking monuments. |
| **Tikal Temple IV** | A very steep pyramid with one stair up the front. On top is a small temple under a tall **roof comb**: a three-tier decorative crest that carries no load. | A single stair facing the entrance. The roof comb as a crown on the top room. |
| **Ziggurat of Ur** | Solid terraces with three stairways: one runs straight out from the front, and two run along the face. All three meet at a gate on the first terrace, with a shrine on top. | A triple stair meeting at a gatehouse partway up. Terraces you can walk on. |
| **Valley of the Kings** tombs | Cut into rock: sloping corridors joined by stairs, a deep **well shaft**, a pillared hall, more corridors, and a pillared **burial chamber** at or near the end. Later tombs repeat this sequence twice. Small tombs are only a shaft and one chamber. | The underground tomb as a sequence that goes down step by step: corridor, stairs, well, pillared hall, and repeat. |
| **Newgrange** (Ireland) | A round mound ringed with kerbstones. A long, straight passage leads to a cross-shaped chamber under a **corbelled** roof. A **roof-box** over the door lets the winter-solstice sun reach the chamber. | A cross-shaped chamber. Corbelled vaults. A light slot above the door that lights the far end. |
| **Al-Khazneh** (Petra) | A two-storey classical front carved out of the cliff, with small rooms behind it. | A grand front that leads into deep, plain rooms. Fits a tomb dug into a hillside. |
| **Mausoleum at Halicarnassus** | A high podium, a colonnade, and a stepped pyramid roof crowned by a chariot statue. | A stepped pyramid used as the roof of a different building. Useful in other layouts (section 7). |
| **Mausoleum of Qin Shi Huang** | A large earth mound inside a double walled enclosure, with pits of figures in formation outside it. | A double enclosure. Rows of figures on a grid, built as pillars or statues. |

## 2. What Warhammer 40,000 and other games do

| Source | What it shows | What to borrow |
|---|---|---|
| **Necron tomb worlds** (W40k) | Mostly barren desert worlds. Their buildings are dark, angular metal with green light running through them. Lexicanum describes **Tomb Citadels** as mostly underground, with stasis crypts, Canoptek foundries and power nodes deep below. | The surface pyramid is the smaller part. Most of the base lies below: crypt halls (rows of identical cells) and foundry halls (machine floors). |
| **Monolith** (W40k Necrons) | A black, steep pyramid with a large green crystal at its tip and a weapon mount on each corner partway up. One face holds a glowing portal. | Glowing crystal capstone, corner fins or buttresses, and a recessed portal doorway on one face. |
| **Convergence of Dominion** (W40k terrain kit) | Three **Starsteles**, tall obelisks that stand as a group, modelled in different states of decay. | Obelisks in threes round a pyramid. Optional decay: missing or broken blocks. |
| **Kill Team: Pariah Nexus** (W40k) | Art of Necron tomb interiors: long galleries, repeated wall panels, glowing lines. | Long galleries of repeated panels. A strip of green light at floor or ceiling, which the neon trim already does. |
| **Black Pyramid of Nagash** (Warhammer Fantasy) | An enormous black pyramid, the dark twin of the sandstone pyramids of the Tomb Kings' necropolis cities. | The same layout in black and sandstone themes. Necropolis cities as a district style. |
| **Stargate** (film and SG-1) | Pyramids with flat tops that work as **landing pads** for pyramid ships, with ring transporters inside. | A flat top platform instead of a capstone, sized as a pad (helipad, or a big multiblock on the roof). |
| **Assassin's Creed Origins** | Tombs built from real ones the team researched, with navigation challenges and puzzles. | Go for real layouts over game mazes. Each chamber is reached only through the one before it. |
| **Tomb Raider** series | A sense of isolation. Levels go back over earlier space and climb the outside of the pyramid. | An outside route up the face (terraces or a stair) and an inside route, meeting at the top chamber. |
| **Skyrim** Nordic ruins | Burial niches along the corridor walls, a puzzle door near the end, and a short way back out from the final room to the entrance. | Wall niches every few blocks, which also hold lights. A loop: the far chamber has a short way back to the entrance. |
| **Minecraft** desert pyramid | Two towers flanking the entrance, coloured terracotta patterns, and a hidden chamber under the centre. | A hidden basement chamber under the centre. Coloured bands on the faces. Twin entrance towers (the grand entrance pylons). |
| **Minecraft** build guides | Make big pyramids hollow, because solid ones cost thousands of blocks. Use stone bricks for chambers inside, sandstone stairs and slabs to break up flat faces, and terracotta bands like worn sandstone. | A hollow shell with floors inside. Stair and slab detail on the faces. Banded colour. |

## 3. The parts, by name

- **Casing**: the smooth outer skin. **Core**: the stepped mass behind it.
- **Pyramidion / capstone**: the top piece, often a different material (gold, crystal).
- **Mastaba**: a flat-topped tomb with sloping sides; stacking them makes a **step pyramid**.
- **Terrace**, **talud** (sloped apron), **tablero** (framed vertical panel).
- **Corbelled vault**: a ceiling where each course steps in until the two sides meet.
- **Grand Gallery**: a tall, narrow corbelled hall that climbs.
- **Relieving chambers**: empty rooms stacked over a main chamber to carry the weight.
- **Shafts**: narrow channels from chambers to the faces.
- **Plug blocks / portcullis stones**: stone slabs dropped to seal a passage.
- **Well shaft**: a deep pit across a tomb corridor.
- **Pillared hall**, **burial chamber**, **sarcophagus**, **serdab** (a sealed statue room with a slit), **false door**.
- **Causeway**, **valley temple**, **mortuary temple**, **pylon** (twin-towered gateway), **obelisk**, **avenue** of statues, **sacred lake**.
- **Kerb**: the ring of stones round the foot of a mound.
- **Roof comb**: a crest on top of the temple room.

## 4. How it fits the planner

| Part | What the planner has today | What is new |
|---|---|---|
| Stepped mass | **Massing → Stepped terraces** (floors step down from the core) | Even steps on all four sides from the outside edge in: each floor's footprint is the one below inset by a fixed amount |
| Smooth faces | ArchitectureCraft slopes on roof edges and outside corners (**Cut outside edges**), the slopeSeams ratchet figure | Whole faces of slopes; stair blocks when slopes are off |
| Plinth | **Talus** | A thicker plinth under a pyramid |
| Pylons | **Grand entrance** (pylons either side of each outside door) | A pylon gateway on the causeway |
| Enclosure | **Perimeter wall with a gate**, castle curtain wall | Panelled wall with false doors (recessed panels) |
| Plug blocks | Castle **portcullis** | Stone slabs half-lowered into a passage |
| Water | **Water** (pools, canals) | Sacred lake by the temple |
| Centred features | **Odd room sizes**, **machine pads** | A centred sarcophagus or pad on each chamber's middle row and column |
| Service space | **Service floor** between floors, **basement** | Relieving chambers over the main hall; crypt levels below |
| Tall core | **Atrium** through floors, **Hero tower** massing | The Grand Gallery and the central shaft through every floor |
| Glow | Glowbrush (any block glows), neon trim, dome glow | Glowing channels on faces; a glowing crystal capstone |
| Districts | Village, town, city, castle (ground layer: paths, plazas, lamps) | A necropolis: pyramid, satellites, causeway, temples, avenue |

How the mass works: a pyramid is a stack of floors whose footprint shrinks as it rises. With storey height *h* and a 1:1 face, each floor is inset by *h* on every side, so a side of *W* loses *2h* per floor. A 96 base with 8-high floors gives floors of 96, 80, 64, 48, 32 and 16 across: six floors, with a 16-wide top room. The wedge between each floor's outer wall and the sloped face is a long, low space. It holds the stairs (climbing along the face like the Grand Gallery), service runs for cables and pipes, and lights.

For GTNH this suits the stage plan from MASSING-PLAN.md: the ground floor is the biggest hall (room for 33- or 47-wide multiblocks), the floors above get smaller and more numerous, and the central shaft gives one very tall space for the 30- to 55-high machines.

## 5. The layouts

### 5.1 Pyramid (one building)

Step by step:
1. **Envelope.** A square or rectangular base. Each floor is inset from the one below by its storey height (true pyramid) or by a set terrace depth (step pyramid). The capstone sits on the centre axis.
2. **Faces.** Smooth: ArchitectureCraft slopes over the whole face, or stair blocks when slopes are off. Stepped: each terrace is a walkable roof with a parapet, lit like massing terraces.
3. **Core.** A central hall rises every floor (the atrium code), with chambers opening off it on each level. This is the place for tall multiblocks.
4. **Chambers.** Each floor's rooms come from an existing room style (cross, ring, spine…) fitted inside that floor's footprint, leaving the wedge free. Every room keeps the odd-size rule when it is on.
5. **Entrance passage.** On the front (south) face, a passage with an arched or corbelled top. Optional plug blocks sit half-lowered over it.
6. **Grand Gallery.** An optional stair hall that climbs inside the wedge along one face, corbelled: each course steps in by one, with upside-down stairs. It joins every floor.
7. **Relieving chambers.** An option to make the service floor over the biggest chamber a stack of low rooms with a pent (two-slope) roof.
8. **Shafts.** 1 × 1 channels from the top chambers out to the faces. They are lit, or hold pipes.
9. **Top.** One of: a capstone (gold, glass or glowing), a flat landing platform (Stargate), or a temple room with a roof comb (Maya).

Plan types (picked from the seed, or chosen):
- **True pyramid** (Giza): smooth faces, entrance on one face, Grand Gallery, capstone.
- **Step pyramid** (Djoser): 4 to 7 terraces you can walk on, a stair up the front.
- **Temple pyramid** (Chichén Itzá, Tikal, Teotihuacan): talud-tablero terraces, a stair on one or all four sides with balustrades, a temple room on top, an optional roof comb.
- **Ziggurat** (Ur): solid terraces, a triple stair meeting at a gate on the first terrace, a shrine on top.
- **Nubian**: a steep face (2 up for each 1 in, from stepped stair blocks) and a pylon chapel at the front. Good on small plots.
- **Tomb-world pyramid** (Necron style): a steep, dark pyramid with glowing channels up the corner ridges and across each terrace, a fin or buttress on each corner, a large recessed portal on the front face, and a crystal capstone. Most of the base is below ground (5.2).

Sizes:
- Smallest pyramid: 32 × 32, about three floors. A true pyramid with a Grand Gallery needs about 64.
- Storey height follows the existing floor settings. A step pyramid's terrace depth is 3 to 8.
- The face angle is 1:1 for slopes. The Nubian and tomb-world types use 2:1, built as stepped blocks.

### 5.2 Tomb (below ground)

A small surface building with most of the plan dug into the ground below it:
1. **Surface entrance**: a mastaba, a pylon gateway, a rock-cut front (Petra) set into a mound, or the pyramid from 5.1.
2. **Descending corridor**: a passage 3 to 5 wide that goes down a level at a time with short flights of stairs. Wall niches every 3 to 4 blocks, each with a light (Skyrim). This keeps the corridor lit without lamps on the floor.
3. **Well shaft**: a pit across the corridor, bridged by a slab walkway. It can be the drop for the next level.
4. **Pillared hall**: a machine hall with pillars on the pad grid.
5. **Repeat** for each level: corridor, hall.
6. **Burial chamber**: the deepest and largest hall, pillared, with a centred sarcophagus or the base's biggest multiblock.
7. **Crypt halls** (tomb world): rows of small identical cells off a long gallery, for single machines or storage.
8. **Way back**: a short stair from the deepest chamber up to the entrance level, so the deep levels are never a dead end. This is also needed for the reachability check.
9. **Plan shapes**: a straight axis (Valley of the Kings), a bent axis, or a cross-shaped chamber (Newgrange) at the end.

Depth: 1 to 4 levels below ground, using the basement code and **Fill around with earth**, so the pasted schematic meets the terrain.

### 5.3 Necropolis (district)

A pyramid complex like the district styles: buildings with an outdoor ground layer between them.
- **Main pyramid** from 5.1, centred or at the back.
- **Satellite pyramids**: 1 to 3 small ones beside it.
- **Mortuary temple** against one face, joined by a walled **causeway** to a **valley temple** (gatehouse) at the plot edge.
- **Enclosure wall** (Djoser), panelled, with false doors and one gate. Optional double wall (Qin).
- **Avenue**: rows of statues or obelisks along the approach. Obelisks in threes (Starsteles) for the tomb-world type.
- **Sacred lake**: a pool from the water feature.
- **Mastaba rows**: small flat-topped buildings in a grid. Each is a one-room machine hut.

## 6. The details

- **Faces**: smooth slopes, or stair-block steps. Optional coloured bands every few courses (worn sandstone).
- **Capstone**: a 3 × 3 or 5 × 5 pyramid of a contrasting block (gold, glass, glowing). Tomb-world: a glass or crystal block glowbrushed green, on a short neck.
- **Corner ridges**: the edge blocks of each face in a frame block. In the tomb-world type they glow.
- **Corbelled ceilings**: in corridors and the Grand Gallery, each course steps in by one with upside-down stairs. Uses the same block-direction code as machicolations.
- **Talud-tablero**: a sloped course under a vertical framed panel on each terrace.
- **Roof comb**: a pierced crest on the top room, 3 tiers, narrowing.
- **Balustrades**: sloped edges either side of each stair (the serpent balustrades of El Castillo), from slopes or walls.
- **False doors**: recessed, framed panels in the enclosure wall and chamber walls.
- **Plug blocks**: slabs of a hard block half-lowered into the entrance passage, leaving it open.
- **Niches**: 1 wide, 2 high, every 3 to 4 blocks along corridors, each holding a light.
- **Serdab**: a sealed closet with a one-block slit, for a statue or a display.
- **Light slot** (Newgrange roof-box): a slot over the entrance lined up with the far wall of the main chamber.
- **Hidden chamber**: an optional room under the centre of the ground floor (Minecraft desert temple).
- **Decay** (tomb world, later): a few face blocks missing or swapped for a worn variant, from the seed, never on a path.

## 7. Features for other layouts

1. **Pyramid roofs**: a square pyramid, stepped or smooth, as a roof choice for square towers, castle towers and the core room (Halicarnassus).
2. **Corbelled ceilings** in corridors of any style.
3. **Wall niches with lights**, a lighting choice for corridors.
4. **Obelisks** as ground ornaments in plazas, parks and courtyards, singly, in pairs before a door, or in threes.
5. **Talud-tablero** as a plinth profile, beside the talus.
6. **Glowing ridge lines** on outside corners and roof edges, the neon trim on the outside.
7. **Causeway**: a raised, walled path joining two buildings in a district.
8. **Roof comb** crest on any flat roof.
9. **Panelled walls with false doors** for the perimeter wall.
10. **Below-ground levels** (crypt halls) under any building, more than one basement level.

## 8. Themes

All existing themes must work with these layouts. New ones (block ids to confirm against `data/gtnh-2.9.2-blocks.txt` and the stage tiers):
- **Desert tomb**: `minecraft:sandstone` and `chisel:sandstone` variants for the walls and casing, `chisel:sandstone_scribbles` (carved glyph sandstone) as a band, `chisel:limestone` or `chisel:marble` for the casing, and a gold capstone.
- **Tomb world** (black metal, green glow): `minecraft:obsidian` or `chisel:obsidian`, `TwilightForest:tile.TFDeadrock` or `Thaumcraft:blockEldritch` for dark stone, `chisel:futuraCircuit` or `chisel:technical` for the inner halls, and the Glowbrush in green for channels and capstone.
- **Jungle temple**: `chisel:limestone`, mossy stone bricks, and `TwilightForest:tile.TFMazestone` for carved panels.

The theme names don't use "Necron" or other Games Workshop names. Those are trademarks, and the page describes the look instead.

## 9. Settings

Layout style **Pyramid** (one building), plus **Tomb** (below ground) and **Necropolis** (district), each with:
- **Pyramid plan**: True / Step / Temple / Ziggurat / Nubian / Tomb world / Picked from the seed.
- **Faces**: Smooth (slopes) / Stepped / Terraces you can walk on.
- **Top**: Capstone / Landing platform / Temple room / Temple room with roof comb.
- **Stairs**: Front / Four sides / Triple stair (ziggurat) / Inside only.
- **Grand Gallery** (on/off), **Relieving chambers** (on/off), **Shafts** (on/off), **Hidden chamber** (on/off).
- **Levels below ground**: 0 to 4. A tomb has at least 1.
- **Necropolis**: Satellite pyramids (0 to 3), Causeway (on/off), Enclosure wall (Off / Single / Double), Avenue (Off / Statues / Obelisks), Sacred lake (on/off).

Randomize picks each style about as often as each other style, and each detail with chances, for example: Grand Gallery 50%, capstone 60% (glowing in the tomb-world theme), shafts 40%, hidden chamber 25%, a level below ground 50%, causeway whenever there is a mortuary temple.

## 10. Phases

1. **Pyramid mass**: the shrinking envelope, smooth and stepped faces, capstone, a central core through every floor, rooms on each floor from an existing style, the entrance passage, stairs in the wedge, lit terraces. The Desert tomb theme. True and Step plans.
2. **Inside**: Grand Gallery, corbelled ceilings, relieving chambers, shafts, niches with lights, plug blocks, false doors, the hidden chamber.
3. **Tomb**: below-ground levels, descending corridors, well shaft, pillared halls, burial chamber, crypt halls, way back, the Tomb style with its surface entrances.
4. **More plans and themes**: Temple (talud-tablero, roof comb, balustrades), Ziggurat, Nubian, Tomb world; Tomb world and Jungle temple themes; Randomize.
5. **Necropolis**: the district style.
6. **Shared features**: the items in section 7 you choose, one release each, every one off by default.

Each phase gets tests, CHECKS.md lines, and ratchet figures where they can be measured:
- nothing pokes out through a face: every block of a floor lies inside the envelope;
- the faces are continuous (no seams, holes or overhangs), counted like slopeSeams;
- every chamber, terrace and below-ground level can be reached, and the deepest level has a way back;
- the capstone, core and main chamber sit on the centre axis, and four-way mirrored plans stay mirrored;
- nothing on floors, terraces, the gallery or tomb corridors is at light 7 or less;
- pyramids build on random plots from 32 × 32 up, with odd rooms on and off;
- old share links build as before.

## 11. Questions for you

1. Which plan types first? I'd start with **True** and **Step**, which reuse massing, slopes and the atrium the most.
2. Should the wedge under the faces be service space (stairs, cables, lights), or should floors reach right to the faces with sloped outer walls inside the rooms? Service space is cleaner. Sloped walls waste less room but leave awkward edges.
3. Should a pyramid's floors use the existing room styles (each floor a cross, ring…) or a new fixed pyramid plan (chambers round a central core)?
4. How deep may a schematic go below ground? The moat goes 3 down and the basement goes one level. A tomb wants up to 4 levels.
5. For the tomb-world look: should the green glow come from the Glowbrush only (any block), or should it also use a glowing block from the pack, if one at your stage looks right?
6. Should **Pyramid roofs** for towers (section 7, item 1) come early? It's small, and castle towers would use it straight away.

### Your answers
1. **True** and **Step** first, as Phase 1.
2. The space under the faces is **service space**: stairs climbing along the face, cable and pipe runs, and lights. Rooms stay rectangular.
3. **Both, as a setting**: a **Floor plan** setting picks the fixed pyramid plan (chambers round a central core, on the centre line) or one of the existing room styles fitted inside each floor.
4. **Up to 4 levels** below ground, with earth filled round them so the schematic meets the terrain.
5. The green glow comes from the **Glowbrush only**, so it works with every theme and stage.
6. **Pyramid roofs** for square towers and castle towers come **early**, ahead of Phase 1, as a small release that also tests whole faces of slopes.

### Phases, as answered
0. **Pyramid roofs** on square towers, castle towers and the core room: smooth (slopes) or stepped. Off by default.
1. **Pyramid mass** (True and Step), with the Floor plan setting: Pyramid chambers / an existing room style.
2–6 as in section 10.

Phase 6, as answered: **all nine** features in section 7 (Pyramid roofs was Phase 0), one release each and each off by default, in this order: corbelled ceilings, wall niches with lights, obelisks, talud-tablero, roof comb, glowing ridge lines, panelled perimeter wall, causeway, crypt levels.

Phase 4, as answered: the **Temple** plan first, on its own. Ziggurat, Nubian, the Tomb world plan and themes, and Randomize come later (section 12). When Randomize does pick pyramids and tombs, each comes up **about as often as each other style**.

## 12. Saved for later

Nothing in this plan is dropped. When a phase starts with only some of its parts picked, the rest stay listed here until a later release builds them; each moves out of this list when it is built.

**Pyramid plans and tops** (5.1, 9)
- **Ziggurat** (Ur): solid terraces, a triple stair meeting at a gate on the first terrace, a shrine on top. With it, the **Triple stair** choice for Outside stairs.
- **Nubian**: steep faces (2 up for each 1 in, stepped) and a pylon chapel at the front, for small plots.
- **Tomb-world pyramid**: steep and dark, glowing channels up the corner ridges and across each terrace, a fin on each corner, a large recessed portal on the front, a crystal capstone, and most of the base below ground.
- A **Top** setting: capstone, flat landing platform, temple room, or temple room with roof comb, on any pyramid plan.
- **Levels below ground** under a pyramid (0 to 4), as a tomb has.
- **Picked from the seed** choosing among every plan once they are built (today only True or Step, so old plans still build the same): a new choice, so old share links keep theirs.

**Details** (6)
- Coloured **bands** every few courses of the faces.
- **Capstone** choices: a contrasting block (gold, glass or glowing), 3 × 3 or 5 × 5; the tomb world's glowing crystal on a short neck.
- **Corner ridges** in a frame block (glowing in the tomb world).
- **Serdab**: a sealed closet with a one-block slit, for a statue or a display.
- **Light slot** (Newgrange roof-box) over the entrance, lined up with the far wall of the main chamber.
- A centred **sarcophagus** (or the base's biggest multiblock) in the burial chamber.
- **Decay** (tomb world): a few face blocks missing or worn, from the seed, never on a path.

**Themes** (8)
- **Tomb world** (black metal, green glow from the Glowbrush) and **Jungle temple**.

**Randomize** (9)
- Randomize picks the Pyramid and Tomb styles (each about as often as each other style), their plans and options with chances, and the new themes.

**Necropolis** (5.3; Phase 5 built all four batches; these are left)
- The main pyramid **at the back** of the plot, as a choice beside the middle.
- **Obelisks in threes** (Starsteles) along the avenue, for the tomb-world type.
- The **Mostly decoration** choice: only the main pyramid with rooms, the other buildings solid landmarks.
- Randomize picking the Necropolis (with the rest of Randomize above).

**Features for other layouts** (7; Phase 6, one release each, every one off by default; all nine were picked, and each leaves this list when its release is built)
- Wall niches with lights, as a lighting choice for corridors.
- Obelisks as ground ornaments: alone, in pairs before a door, or in threes.
- Talud-tablero as a plinth profile, beside the talus.
- Glowing ridge lines on outside corners and roof edges.
- A causeway: a raised, walled path joining two buildings in a district.
- A roof comb on any flat roof.
- Panelled perimeter walls with false doors.
- Levels below ground (crypt halls) under any building, more than one basement level.

**Problems found along the way** (they happen on step pyramids from before the Temple, not caused by it)
- Some random step pyramids with a stair up the front have a ground floor room too small to use, rooms that cannot be reached, a ladder where stairs should join two floors, no room big enough for the atrium, or rooms an even number of blocks across.

## Sources

Real monuments:
- [Great Pyramid of Giza (Wikipedia)](https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza)
- [The Great Pyramid of Giza, c. 2560 BCE (World History Encyclopedia)](https://www.worldhistory.org/image/15685/the-great-pyramid-of-giza-c-2560-bce/)
- [Inside the Great Pyramid (National Geographic interactive)](https://www.nationalgeographic.com/interactive-assets/giza-pyramid/v2/)
- [Ascending Passage 360° view (PBS NOVA)](https://www.pbs.org/wgbh/nova/interactive/explore-ancient-egypt/app/media/popupcontent/360view/khufu_inside_1.html)
- [How the pyramids were built (HowStuffWorks)](https://science.howstuffworks.com/engineering/structural/pyramid2.htm)
- [Step Pyramid complex at Saqqara (Smarthistory)](https://smarthistory.org/?p=59886)
- [Djoser Step Pyramid complex (Brewminate)](https://brewminate.com/djoser-step-pyramid-saqqara-netjeryknet-complex/)
- [Temple of Kukulcán (Wikipedia)](https://en.wikipedia.org/wiki/Temple_of_Kukulc%C3%A1n)
- [Inside El Castillo (The Collector)](https://www.thecollector.com/inside-el-castillo-chichen-itza-pyramid-shadow-serpent/)
- [Talud-tablero (Wikipedia)](https://en.wikipedia.org/wiki/Talud-tablero)
- [Roof comb (Wikipedia)](https://en.wikipedia.org/wiki/Roof_comb)
- [Tikal Temple IV (Wikipedia)](https://en.wikipedia.org/wiki/Tikal_Temple_IV)
- [Mesoamerican architecture (Wikipedia)](https://www.wikipedia.org/wiki/Mesoamerican_architecture)
- [Mesopotamia: pyramids and ziggurats (National Geographic Education, PDF)](https://media.nationalgeographic.org/assets/file/Mesopotamia_pyramids_and_ziggurats_final_no_color_key.pdf)
- [Development of the tombs in the Valley of the Kings (Theban Mapping Project)](https://thebanmappingproject.com/articles/development-tombs-valley-kings)
- [Anatomy of a tomb (Theban Mapping Project)](https://thebanmappingproject.com/articles/anatomy-tomb-ancient-and-modern-designations-chambers-and-features)
- [Minor tombs in the Valley of the Kings (Wikipedia)](https://en.wikipedia.org/wiki/Minor_tombs_in_the_Valley_of_the_Kings)
- [Newgrange passage tomb architecture (Studio Matrx)](https://www.studiomatrx.org/guides/newgrange-passage-tomb-architecture)
- [Al-Khazneh (Wikipedia)](https://en.wikipedia.org/wiki/Al-Khazneh)
- [Upper level of the Treasury of Petra (World History Encyclopedia)](https://www.worldhistory.org/collection/234/20-images-of-petra/5/)

Warhammer and other games:
- [Tomb worlds (Lexicanum)](https://wh40k.lexicanum.com/wiki/Tomb_worlds)
- [Tomb Citadel (Lexicanum)](https://wh40k.lexicanum.com/wiki/Tomb_Citadel)
- [Monolith (Lexicanum)](https://wh40k.lexicanum.com/wiki/Monolith)
- [Dawn of War: Dark Crusade, Necron weapons (StrategyWiki)](https://strategywiki.org/wiki/Warhammer_40,000:_Dawn_of_War:_Dark_Crusade/Weapons)
- [Step inside a Necron tomb world (Warhammer Community)](https://warhammer-community.com/2021/02/19/step-inside-a-necron-tomb-world-with-art-and-lore-from-kill-team-pariah-nexus)
- [Convergence of Dominion (Warhammer store)](https://www.warhammer.com/en-GB/shop/Convergence-of-Dominion-2020)
- [GW reveals Necron Convergence of Dominion terrain (Spikey Bits)](https://spikeybits.com/9th-edition-40k/gw-reveals-necron-convergence-of-dominion-terrain/)
- [Black Pyramid of Nagash (Lexicanum)](https://whfb.lexicanum.com/wiki/Black_Pyramid_of_Nagash)
- [Abydos pyramid (Stargate wiki)](https://stargate.shoutwiki.com/wiki/Abydos_pyramid)
- [Pyramid ship (GateWorld)](https://gateworld.net/wiki/Cheops)
- [Assassin's Creed Origins brings back tombs (GamesRadar)](https://www.gamesradar.com/assassins-creed-origins-brings-back-tombs-and-theyre-based-on-the-real-thing)
- [Tomb Raider: the tombs (tombraider.com)](https://www.tombraider.com/news/video-games/franchise-feature-the-tombs)
- [Tomb Raider director on 3D level design (80.lv)](https://80.lv/articles/tomb-raider-director-explains-how-3d-level-design-has-evolved-over-30-years/)
- [Futuristic Pyramid (TV Tropes)](https://tvtropes.org/pmwiki/pmwiki.php/Main/FuturisticPyramid)

Minecraft:
- [Desert pyramid (Minecraft wiki)](https://minecraft.fandom.com/wiki/Desert_pyramid)
- [How to build a pyramid in Minecraft (Sportskeeda)](https://www.sportskeeda.com/minecraft/how-build-pyramid-minecraft)
- [Build a desert temple (minecraft.how)](https://minecraft.how/blog/post/build-desert-temple-minecraft)
- [Sample project: Chichén Itzá (Prima Games)](https://primagames.com/eguides/taming-the-wilds-mastering-minecraft-4th-edition/building-bigger-and-better-things/sample-project-chichen-itza)
