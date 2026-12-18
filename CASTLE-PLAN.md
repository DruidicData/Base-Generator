# Plan: a Castle layout style

Status: plan only, nothing built yet. Adding a new layout style is a MINOR release (1.4.0): old share links and project files build as before.

## 1. What real castles do

These castles come up again and again in lists of the most famous castles, and in histories of how castles were built. Each has something the planner can borrow.

| Castle | Plan | What to borrow |
|---|---|---|
| **Beaumaris** (Wales) | Concentric on flat ground: wet moat, low outer wall, outer ward, high inner wall. Round towers on the corners, D-shaped towers along each side (12 on the outer wall), two gatehouses each between twin towers. | The full concentric plan. Flanking towers spaced along long walls. The textbook "perfect" castle. |
| **Harlech** (Wales) | Compact, roughly square, concentric. Massive corner towers on the inner wall. Gatehouse with two D-shaped towers, reached by a bridge. A ditch on the most exposed side. | A small plan that still looks like a castle: four big corner towers and one strong gatehouse. |
| **Bodiam** (England) | A quadrangle with no keep: the rooms are built against the inside of the outer walls round a courtyard. Towers on the corners and at the entrance, all crenellated, in a moat. | Rooms along the walls round a courtyard. Fits the planner's ring layout and suits machine halls. |
| **Caernarfon** (Wales) | Polygonal towers, not round ones. An angular figure eight: two wards either side of the gatehouse. | Polygonal (octagonal) towers. Two wards: an outer working yard and an inner private ward. |
| **Carcassonne** (France) | A whole fortified town inside two rings of wall with more than fifty towers. | A walled district: a castle wall round one of the existing district layouts. |
| **Krak des Chevaliers** (Syria) | Two full rings of walls, and a **talus**: a sloped stone foot at the base of the wall. | The talus, a sloped base built with ArchitectureCraft slopes. |
| **Château Gaillard** (France) | A keep with a pointed "beak" facing the attack. | A pointed tower front (a later extra). |
| **Himeji** (Japan) | A winding, maze-like approach through several gates. | A bent entrance: the road turns before it reaches the gate. |
| **Neuschwanstein**, **Chambord**, **Malbork** | Fairy-tale skylines with many slim towers and tall cone roofs. | Tall cone roofs on slim towers. The planner already builds spires. |

The parts of a castle, as the glossaries name them:
- **Curtain wall**: the wall round the castle. A **wall-walk** runs along its top behind a parapet.
- **Crenellations** (battlements): the parapet with gaps. The solid parts are **merlons**; the gaps are **crenels**. A merlon may have a narrow slit for looking and shooting through.
- **Bailey** or **ward**: the courtyard inside a curtain wall, where the other buildings stand.
- **Keep**: the main residential tower. Many concentric castles have none.
- **Flanking towers**: towers that stick out of the curtain so defenders can shoot along the wall. **D-shaped towers** are round on the outside and flat on the inside.
- **Gatehouse**: a fortified gate between twin towers, with a **portcullis** (an iron grille that drops down) and **murder holes** in the passage ceiling.
- **Barbican**: an outwork in front of the gate. It is often a walled passage, and a drawbridge often crosses the moat between the barbican and the gatehouse.
- **Machicolations**: a stone parapet built out on **corbels**, with holes in its floor to drop things on attackers. A **hoarding** is the same thing built of timber.
- **Bartizan**: a small turret hung out from the top corner of a wall or tower.
- **Talus**: a sloped base at the foot of the wall.
- **Arrow slits** (loops): narrow vertical openings, sometimes cross-shaped.

## 2. What Minecraft castle guides say

These are rules of thumb from the build guides (Planet Minecraft, PC Gamer, Sportskeeda, minecraft.how and others):
- **Plan the footprint first**, then build in this order: walls, corner towers, gatehouse, keep. Leave room inside. A common mistake is a wall so tight that nothing fits behind it.
- **Curtain wall**: 5 to 10 blocks tall and 3 to 6 blocks wide. At least 2 thick, so the wall-walk is wide enough to walk.
- **Towers**: 4 to 6 on a square curtain, evenly spaced, with long stretches of wall between. **Corner towers are the tallest** parts after the keep. An inner wall, if there is one, is taller than the outer wall.
- **Avoid the box**: angle some walls diagonally, and vary the top line so it isn't flat.
- **Depth**: use stairs and slabs under the battlements and round openings, so walls aren't flat sheets. Overhanging parapets and machicolations come from upside-down stairs and slabs set out from the wall.
- **Gate**: frame it with two towers. The archway is about 4 to 5 tall and 3 to 4 wide, with iron bars hung in its top as a portcullis. A drawbridge crosses the moat between the barbican and the gatehouse.
- **Arrow slits**: one block wide in the towers, never wide windows.
- **Light the wall-walks and tower insides**, or mobs spawn on them at night. This is the same rule the planner already keeps: no floor at light 7 or less.

## 3. How it fits the planner

Most of what a castle needs is already in the planner in some form:

| Castle part | What the planner has today | What is new |
|---|---|---|
| Round towers | Round rooms, domes and spires, wizard towers | Towers built into a wall |
| Bartizans | **Hanging turrets** with a corbel cone (wizard towers) | Small ones on the top corners of walls and towers |
| Flat tops and parapets | Parapet along open roof edges | Crenellations: merlons and crenels |
| Arrow slits | **Slot** windows | Slits one wide in towers, and cross slits |
| Polygonal towers | Chamfered and cut corners | Octagonal towers |
| Courtyard / bailey | Courtyards, and the district ground layer (paths, grass, plaza, lamp posts) | The bailey as a ground area inside the wall |
| Towers taller than the walls | **Massing** (each cell has its own number of floors) | Towers rise one or two floors above the wall-walk |
| Keep | Any single-building layout (cross, ring, spine…) | Generated inside a box in the bailey |
| Sloped base (talus) | ArchitectureCraft slopes on the roof edge and outside corners | Slopes along the foot of the wall |
| Water, iron bars, chains, planks | In the block list: `minecraft:water`, `chisel:iron_bars` (menacing bars and spikes), `etfuturum:chain`, planks, logs, `minecraft:trapdoor` | New roles: moat, portcullis, drawbridge, chain |
| Castle blocks | The **Stone keep** theme; Twilight Forest castle bricks and castle roof tiles are in the list | A **Castle** theme |

The castle generator works like the district styles: several buildings, with the ground between them as an outdoor ground layer. The new building type is the **curtain wall**: a ring of narrow spaces 3 to 5 wide, walled both sides, with rooms or passages inside and a walkable, crenellated top. Towers are round or square rooms joined to that ring. The keep and the ranges (halls built against the wall) come from the existing room generators, inside the boxes the castle leaves free.

## 4. The layout

### Step by step
1. **Plot and moat.** An optional moat runs round the plot edge: 3 to 5 wide and 2 to 3 deep, wet or dry. Water is filled with source blocks only, so nothing flows when it is pasted.
2. **Curtain wall.** A ring set in from the moat, with its corners cut at 45° on some plans so it isn't a plain box. Inside the wall is a passage (a corridor 1 to 3 wide) or a row of small rooms; on top is the wall-walk.
3. **Corner towers.** One on each corner. Each is round, square or octagonal, 7 to 15 wide, and 1 or 2 floors taller than the wall.
4. **Flanking towers.** D-shaped or square towers along long walls, sticking out by half their width. They are spaced at most 24 to 32 blocks apart: Beaumaris has 2 or 3 per side.
5. **Gatehouse.** On one side, usually the middle of the side facing the plot entrance. Two towers flank a passage 3 to 5 wide and 4 to 6 tall, with a portcullis and murder holes. A **drawbridge** crosses the moat in front. An optional **barbican**, a short walled passage in front of the gate, ends at the drawbridge.
6. **Bailey.** The ground inside the wall: paths from the gate to each door, grass, a paved yard and lamp posts. For GTNH, the bailey is also a place for large multiblocks in the open: machine pads on the ground (see section 7).
7. **Keep and ranges.** The keep is a multi-floor building in the bailey, from an existing layout. Ranges are long halls built against the inside of the curtain (Bodiam), and make good machine halls.
8. **Towers on top.** Tower roofs are flat and crenellated, a cone (the existing spire), or a low pyramid. Bartizans hang on the top corners of the keep and of square towers.

### Plan types (one is picked at random, or chosen)
- **Keep and bailey**: one curtain, corner towers, gatehouse, a keep in the bailey. The classic picture of a castle.
- **Quadrangle** (Bodiam): no keep; ranges along all four walls round a central courtyard. Closest to the existing ring layout.
- **Concentric** (Beaumaris, Harlech): two curtains. The outer one is lower, the inner one higher, with an outer ward between them; the keep or ranges stand in the inner ward. Needs a plot of about 96 × 96 or more.
- **Two wards** (Caernarfon): one curtain in a long figure eight, with the gatehouse in the waist. A working ward on one side and the keep's ward on the other. Suits long plots.
- **Walled town** (Carcassonne), later: a curtain, towers and a gatehouse round one of the existing district layouts (village, town square).

### Sizes
- Smallest castle: 48 × 48, with a single curtain, four corner towers and a gatehouse.
- Wall height: one storey plus the parapet, 6 to 10 blocks. Towers are 1 to 2 floors higher, and the keep is the tallest.
- Wall thickness: 3 to 5 blocks, from two outer skins and a passage. The wall-walk is the roof of that passage, 3 to 5 wide, inside the merlons.

## 5. The details

- **Crenellations**: a parapet of merlons and crenels on every open roof edge in this style. Patterns: 1 merlon / 1 crenel, 2 / 1 or 3 / 2. Merlons are 2 high, and some have a slit (iron bars or a glass pane). The corners are always merlons.
- **Machicolations**: on towers and the gatehouse, the parapet steps out by 1 on corbels: upside-down stairs, or ArchitectureCraft shapes when shapes are on. The floor of the overhang has gaps every other block, with trapdoors or open holes.
- **Bartizans**: small round turrets 3 to 5 wide on the top corners, hung on a corbel cone. They reuse the wizard towers' hanging-turret code at a smaller size, with a cone roof or crenels.
- **Projecting towers**: flanking towers set half out of the wall, so they stand out from the wall's face and break up its line.
- **Portcullis**: iron bars (menacing iron bars or iron spikes) filling the top of the gate passage, shown half raised so the passage stays open. The gate passage has an arched top, cut with ArchitectureCraft arch shapes or made of stepped stairs.
- **Murder holes**: open blocks or iron bars in the passage ceiling, with a little lit room above them in the gatehouse.
- **Drawbridge**: shown lowered. A deck of planks on a log frame spans the moat from the gate. Chains run from the deck's outer end up to the gatehouse wall above the arch. It is decoration only: no redstone.
- **Moat**: water source blocks, with stone banks of the wall's base block. A dry ditch uses the yard block (gravel).
- **Talus**: a sloped foot along the outside of the curtain and the towers, built from ArchitectureCraft slopes in the base block, 1 or 2 blocks high.
- **Arrow slits**: windows in towers and the curtain, one block wide and 2 to 3 tall. Cross slits have a short crossbar. These replace the window setting in this style.
- **Wall-walk lighting**: lamps set into the backs of merlons or into the walk floor every few blocks, so the walk never falls to light 7. Auto-lighting covers the wall-walk and tower tops as well as floors.
- **Stairs to the wall-walk**: inside the towers (a spiral stair, as wizard towers already have) and ladders in the gatehouse. Every stretch of wall-walk must be reachable.
- **Postern gate**: a small back door on the side away from the gatehouse.
- **Courtyard well**: a small round well in the bailey, with water inside a ring of stone and a roof on posts.
- **Banners**: optional, on the gatehouse and keep. `etfuturum:banner` is in the list, but it is a tile entity, so the colour may not survive a schematic paste. To check in game first.

## 6. Settings

Layout style **Castle (curtain wall, towers and a gatehouse round a bailey)**, with its own settings:
- **Plan**: Keep and bailey / Quadrangle / Concentric / Two wards / Random.
- **Tower shape**: Round / Square / Octagonal / Mixed.
- **Flanking towers**: Off / Few / Many.
- **Bartizans** (on/off) and **Machicolations** (on/off).
- **Crenellations**: Off / 1-1 / 2-1 / 3-2.
- **Moat**: None / Dry ditch / Water.
- **Drawbridge** (needs a moat) and **Barbican** (on/off).
- **Talus** (on/off).
- **Tower roofs**: Crenellated / Cone / Mixed.

Randomize picks the castle style about as often as each other style, and each detail with chances. For example: moat 60% (water 2 in 3 of those), drawbridge whenever there is a moat, bartizans 50%, machicolations 40%, talus 40%, flanking towers 70%. A new **Castle** theme uses stone brick walls, cobblestone base and talus, Twilight Forest castle roof tiles on cones, lanterns, iron bars and dark oak. The existing themes work too: a white-lab castle with concrete walls and neon crenellations is a "futuristic citadel".

## 7. Features that would work in other layouts

These come out of the castle work, and would also be good in other layouts:
1. **Crenellated parapets**: a pattern choice for the parapet in every layout. Crenels on a concrete lab with neon merlons read as a futuristic fortress.
2. **Corbelled and machicolated parapets**: a parapet stepped out on corbels adds depth to any flat roof edge. The guides say a flat wall face is the main thing that makes builds look plain.
3. **Bartizans / corner turrets**: on the outside corners of any tall building or massing tower. They reuse the hanging-turret code.
4. **Projecting stair towers**: move the stairs out of the building into towers that stand out from the wall, like flanking towers. This frees floor space inside for machine pads, and gives long facades a rhythm.
5. **Talus / plinth**: a sloped base along the foot of any building. Paired with massing, it gives the main volume a heavier base.
6. **Grand entrance / gatehouse**: twin towers or pylons either side of the main door, with an arched or framed opening. Works for the hub entrance of cross, ring and spine.
7. **Perimeter wall with a gate**: a compound wall round any base or district, with corner posts and one gate. Fits warehouse, industrial and city layouts as a secure perimeter. Most of it is the castle's curtain wall without the castle.
8. **Water**: the moat code gives reflecting pools in plazas, canals along city streets, fountains in parks and pools in courtyards.
9. **Bridges over water**: the drawbridge deck, as a footbridge in districts and parks.
10. **Polygonal towers**: octagonal rooms as a new room shape beside rectangular and round.
11. **Cross-shaped slit windows**: a window style beside slots and tall windows.
12. **Lamps in parapets**: lighting roof terraces through the parapet, so lamps don't stand on the walking area. Useful for massing terraces, which need lighting.
13. **Bent approach** (Himeji): the road turns before the entrance. For districts, it makes the entrance less of a straight line.

## 8. Phases

1. **Enclosure**: the curtain wall ring with a passage inside and a wall-walk on top; corner towers (round and square); a gatehouse gap; the bailey as ground; a keep from an existing layout. Plus crenellations, wall-walk lighting and stair towers to the walk. This alone gives a castle.
2. **Gate and water**: the full gatehouse (portcullis, arched passage, murder holes), moat, drawbridge and barbican.
3. **Detail**: flanking towers, bartizans, machicolations, talus, arrow slits and cross slits, tower roof variants, octagonal towers.
4. **Plan types and theme**: Quadrangle, Concentric and Two wards; the Castle theme; Randomize.
5. **Shared features**: the items in section 7 that you choose, as options in the other layouts.

Each phase gets tests and ratchet figures:
- every tower and stretch of wall-walk can be reached;
- the gate passage is open and at least 3 wide;
- the moat holds water and never reaches inside;
- the drawbridge joins the gate to the far bank;
- nothing on the wall-walk or tower tops is at light 7 or less;
- the castle builds on random plots from 48 × 48 up;
- old share links build as before.

## 9. Questions for you

1. Which plan types do you want first? I'd start with **Keep and bailey** and **Quadrangle**, which fit plots from 48 × 48 and reuse the most code.
2. Should the curtain wall hold rooms (machine space inside the walls) or only a passage? Rooms make the castle more useful as a GTNH base; a passage looks more like a real castle.
3. Should the castle keep the lab look by default (concrete, neon on the battlements), or default to the new stone **Castle** theme?
4. Which of the section 7 features would you want in the other layouts, and should they come before or after the castle itself?
5. Should the moat be wet water by default? It is the most castle-like, but water in a schematic can be awkward to paste on uneven ground.

### Your answers
1. Any order that makes sense.
2. Wide outer walls can hold rooms, but rooms must not be squished: narrow walls get a passage.
3. A new Castle theme is fine, but every theme must work with the castle layouts.
4. Any order, but every new option starts **off**, so older plans don't change. Randomize may switch them on.
5. Water only where it is held in: the moat is filled (an option) only because its banks hold it, and pools, canals and courtyard pools keep 2 from the plot's edge; a dry moat carries a note that you fill it yourself.

### Status
- **Phase 1 done (1.4.0)**: the Castle layout style with Keep and bailey and Quadrangle plans; round, square or mixed corner and gate towers; curtain ranges (rooms) on wide walls, a wall passage on narrow ones; a wall-walk with doors from the towers; battlements (a Battlements setting, also for other styles); the Castle theme; Randomize builds a castle now and then.
- **Phase 2 done (1.5.0)**: gatehouse (stepped arch, portcullis, murder holes), barbican, dry moat (lit, with a note to fill it), drawbridge or causeway. All off by default; Randomize switches them on for some castles.
- **Phase 3 done (1.6.0)**: eight-sided towers, tower roofs (pointed on every tower, or battlements on every tower), flanking towers, machicolations, bartizans, talus, arrow and cross slits (in any style). All off by default; Randomize switches them on for some castles.
- **Phase 4 done (1.7.0)**: Concentric (outer ring, outer ward, inner ring with an aligned gate, keep or ranges inside) and Two wards (cross wall with waist towers and a Middle Gate, a great hall in the working ward, the keep in the far ward; the cross wall runs across the plot's long side). Picked only when asked for, or by Randomize on plots big or long enough; a plot too small falls back to a keep and bailey with a note.
- Phase 5 (shared features, one release each, every one off by default):
  - Done: crenellated parapets (1.4.0, the Battlements setting), cross and arrow slits (1.6.0), projecting stair towers (1.8.0), machicolations, bartizans and a talus on every building (1.9.0), **eight-sided rooms and lamps in parapets (1.10.0), **a grand entrance, a perimeter wall with a gate and a bent approach (1.11.0), **water (pools, fountains, canals with footbridges, courtyard pools) and a filled moat (1.12.0)**.
  - Phase 5 is complete. Canals run through lawns rather than along city streets, where every crossing would need a bridge.

## Sources

Real castles:
- [Concentric castle (Wikipedia)](https://en.wikipedia.org/wiki/Concentric_castle)
- [Medieval Castle (World History Encyclopedia)](https://www.worldhistory.org/Medieval_Castle/)
- [An Illustrated Glossary of Castle Architecture (World History Encyclopedia)](https://worldhistory.org/article/1233)
- [Beaumaris Castle (World History Encyclopedia)](https://www.worldhistory.org/Beaumaris_Castle/)
- [Harlech Castle (World History Encyclopedia)](https://www.worldhistory.org/Harlech_Castle/)
- [Castles and Town Walls of King Edward in Gwynedd (Wikipedia)](https://Www.Wikipedia.org/wiki/Castles_and_Town_Walls_of_King_Edward_in_Gwynedd)
- [Bodiam Castle (Wikipedia)](https://Www.Wikipedia.org/wiki/Bodiam_Castle)
- [Battlement (Wikipedia)](https://en.wikipedia.org/wiki/Battlement)
- [Merlon (Wikipedia)](https://en.wikipedia.org/wiki/Merlon)
- [Battlements and machicolations (The History of Art)](https://www.thehistoryofart.org/architecture/elements/battlements-and-machicolations/)
- [Formidable fortresses: 20 imposing castles (Rough Guides)](https://roughguides.com/articles/epic-fortresses-castles-around-the-world)
- [Castle (Wikipedia)](https://Wikipedia.com/wiki/Castle)
- [6 Magnificent Medieval Castles Across the Globe (The Collector)](https://www.thecollector.com/magnificent-medieval-castles-across-globe/)
- [20 of the World's Most Beautiful Castles (History Hit)](https://www.historyhit.com/guides/most-beautiful-castles-in-the-world/)
- [9 Castles in Europe Worthy of Their Icon Status (HowStuffWorks)](https://history.howstuffworks.com/european-history/castles-in-europe.htm)

Minecraft castle builds:
- [A Guide to Castle Building (Planet Minecraft)](https://www.planetminecraft.com/blog/a-guide-to-castle-building-part-1/)
- [How to build a medieval castle (Planet Minecraft)](https://PlanetMinecraft.com/blog/how-to-build-a-medieval-castle-contest/)
- [The best Minecraft castle ideas (PC Gamer)](https://www.pcgamer.com/uk/best-minecraft-castle-ideas-building-blueprints-designs)
- [Minecrafter builds historically-accurate castle (PC Gamer)](https://www.pcgamer.com/minecraft-castle-designs/)
- [Minecraft castle medieval building guide (minecraft.how)](https://minecraft.how/blog/post/minecraft-castle-medieval-building-guide)
- [7 tips for building a castle in Minecraft (Sportskeeda)](https://sportskeeda.com/minecraft/7-tips-building-castle-minecraft)
- [5 helpful tips to improve Minecraft castle builds (Sportskeeda)](https://sportskeeda.com/minecraft/5-helpful-tips-improve-minecraft-castle-builds)
- [Minecraft castle ideas build guide (games.gg)](https://games.gg/minecraft/guides/minecraft-castle-ideas-build-guide/)
- [How to build a castle in Minecraft (Beebom)](https://beebom.com/how-build-castle-in-minecraft)
