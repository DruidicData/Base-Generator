# Plan: massing-led floor plans sized for GTNH multiblocks

Status (1.2.0):
- **Phase 1** (machine pads) is built: release 1.1.0.
- **Phase 3** is built in part as the **Massing** setting (Stepped terraces, Hero tower, Skyline). It applies to the existing single-building styles: it shares out the height of the ground plan rather than choosing new volumes. Release 1.2.0.
- **Machine outlines** (question 3) are built: the Machines switch in the 3D and Free views. Release 1.2.0.
- Phases 2, 4 and 5 are not built yet.

## 1. What a massing study is

A massing study is the first step of an architectural design. It treats the building as a few plain volumes (boxes, cylinders, wedges) and settles their sizes, heights and arrangement before any windows, materials or detail. It tests three things:
- whether the volumes suit what goes inside them;
- whether they read well together (one main mass, smaller secondary masses, a clear focal point);
- how they sit on the site.

From a distance the massing matters more than any detail. Today the planner works the other way round. It divides the footprint into rooms, then raises every room to a storey height. The result is often one box with rooms cut out of it, and the room sizes come from dividing the plot, not from what will stand in them.

## 2. What I measured: every multiblock in GTNH 2.9.2

I wrote a small server mod (`tools/structdump`). It read the "Dimensions: L×W×H" line from the tooltip of all 334 multiblock controllers in the pack; 329 have one. I then gave each multiblock the progression stage at which its controller can first be made, using the same recipe solver as **My progress**; 254 of 329 resolved. The data is in `data/gtnh-2.9.2-multiblocks.json`.

**Overall**
- **Footprints are odd.** 92% of footprint sides are odd numbers, because controllers sit on a centre line.
- **Most fit in a small set of square pads.** Pads of 3, 5, 7, 9, 11, 15 and 47 cover most of the pack:

  | Pad (blocks) | Fits | Running total |
  |---|---|---|
  | 3×3 | 98 | 30% |
  | 5×5 | 67 | 50% |
  | 7×7 | 55 | 67% |
  | 9×9 | 26 | 75% |
  | 11×11 | 16 | 80% |
  | 15×15 | 29 | 88% |
  | 17 / 23 / 33 / 47 | 33 | 98% |
  | larger (Forge of the Gods 186×127, Large Hadron Collider 122×109, …) | 5 | 100% |
- **Heights:** median 5. A quarter are 3 tall, three quarters 8 or less, and 90% are 15 or less. The tallest run 43 to 55: Exo-Foundry, Nano Forge, Exothermic Hearth, Space Elevator.

**By stage** (footprint side and height)

| Stage | Machines | Typical side | Largest | Typical height | Examples |
|---|---|---|---|---|---|
| Stone Age, Steam | 10 | 4–7 | 9 | 3–6 | Coke Oven 3×3×3, Steam Purifier 5×9×6, Windmill 7×7×12 |
| LV, MV | 38 | 3–5 | 11 | 4 | EBF 3×3×4, Pyrolyse Oven 5×7×6, Chemical Plant 7×7×7, Coolant Tower 11×11×13 |
| HV, EV | 54 | 5–6 | 29 | 5 | Industrial Centrifuge 5×5×5, Extreme Combustion Engine 5×10×5 |
| IV, LuV | 61 | 7 | 29 | 5–6 | Assembly Line 3×5×4 and longer, Fusion Mk-I 15×15×3, Mega Distillation Tower 9×15×30 |
| ZPM, UV | 52 | 9–15 | 122 | 7–9 | Compact Fusion 47×47×7, Endothermic Fridge 23×23×16, Component Assembly Line 33×9×10 |
| UHV+ | 39 | 13 | 186 | 8 | DTPF 33×33×24, Eye of Harmony 33×33×33, Exo-Foundry 15×15×55 |

So rooms should grow with the player's stage. A Steam or LV base wants many small rooms around 3 to 7 blocks. A ZPM+ base wants a few halls of 15, 23, 33 or 47 blocks, some of them very tall.

**Caveats**
- These are the sizes the tooltips declare. Hatches and pipes outside the frame, and the extra length of variable machines (Assembly Line, Distillation Tower, Cleanroom), are not included.
- I also tried to measure each machine by building it from its blueprint, but too many failed on a server to rely on it.

## 3. What building guides say

**Massing and shape**
- Avoid "the box". Combine a primary mass with 2–3 secondary masses (wings, towers, porches), each about 1/3 to 1/2 its size. The building should read as a recognisable silhouette. Start from an L or T footprint, not a rectangle.
- Give the build one hero element (a tower, gatehouse or great hall) at least 25% taller or wider than the masses around it, with detail getting denser towards it.
- Vary heights. Height variation is what lifts a GTNH base above a flat field of machines.

**Proportion and rhythm**
- Use odd wall segments (5, 7, 9), so each bay has a centre: a 5-wide bay is a 3-wide window between two 1-wide pillars.
- Follow the classical base / middle / top: a strong base, a repeating middle of identical bays, and a distinct top (cornice or crown).

**Depth**
- Change plane often. Pillars stand 1 block proud of the wall; windows and doors are recessed; roofs overhang.
- Walls wider than about 5 blocks with no change of depth look flat from a distance.

**Palette**
- Use 3 to 4 core materials, roughly 60% main wall, 30% frame or roof, 10% accent, with similar-toned variants for texture.

**Factories**
- Plan the flow first and separate zones (processing, power, storage).
- Leave room for pipes and cables, and hide them in floors and walls.
- Space machines on a grid with service room around each multiblock. Theme rooms by mod or machine line.

## 4. The plan

### Phase 1: machine pads (floor design)
A new floor design, **Machine pads**:
- **Layout:** a grid of square pads, each framed by a 1-block service border (where hatches, cables and pipes go). Pads are separated by walkways at least 3 wide, and lights sit in the walkways so the pads stay clear.
- **Pad size:** 3, 5, 7, 9, 11, 15 or "auto". Auto picks the largest pad that fits the room 2 or more times, or the size typical for the chosen stage.
- **Fit:** pads are centred and mirrored in each room, like the other designs. A room too small for one pad falls back to the building's design.
- **Checks:** a test that pads never overlap a wall, door or stair, and that each has its border and a walkway to a door.

### Phase 2: rooms sized for machines
A setting, **Size rooms for machines**, with a pad size and a pad count per room. It replaces "divide the footprint evenly":
- **Room sizes.** A room's inside is chosen as n pads × (pad + border) + walkways, so 1×2, 2×2, 2×3 … pads. The layout styles then snap their partitions to that module, not to an even split.
- **Storey heights by stage.** About 7 for standard machine floors (3–5 tall machines plus hatches above and lights). 12–16 for "high bays" (EBF stacks, Distillation Towers, the Coolant Tower). 20+ for one late-game great hall.
- **With My progress set,** pad sizes and room counts default to the stage's typical machines: small and many for Steam to MV, a few large halls for ZPM+.
- **Randomizer:** it learns the same, and a test checks that rooms fit whole pads.

### Phase 3: massing-first layouts
A massing pass ahead of the room layout, usable by the existing styles and by a new **Campus** or **Factory** style:
1. **Choose the volumes.**
   - One primary mass, the biggest machine hall, sized from pads.
   - 2–3 secondary masses at 1/3 to 1/2 its size.
   - One hero element: an atrium, tower or crowned hall at least 25% taller. On a mirrored plan it goes on the axis.
2. **Arrange them.** Arrangements include L, T, U, courtyard or a stepped line, with setbacks and terraces where a mass is lower than its neighbour (the overhang and terrace code already exists). The silhouette must change height at least twice along each side.
3. **Each mass becomes a building part** with its own floor count, storey heights, roof (flat, dome, spire or a new crown or cornice) and rooms laid out inside it by the room styles.

### Phase 4: facade rhythm and depth
- **Bays:** pilasters at the pad module (an odd spacing), standing 1 block proud of the wall, so the façade rhythm matches the rooms inside.
- **Base, middle, top:** a distinct plinth (the base and skirting exist), repeating middle bays, and a cornice or crown on top. The parapet and chamfer pieces exist; a projecting cornice line would be new.
- **Depth:** windows recessed by 1 block. No plain wall run longer than about 7 without a change of plane.
- **Palette:** the palette generator reports the theme's 60/30/10 balance from the materials count. A warning appears when one block takes far more than that.

### Phase 5: measures, checks, docs
New ratchet figures:
- rooms that fit whole pads;
- the height of the hero mass compared with the rest;
- the longest flat wall run;
- the number of height changes per side.

There will also be a soft in-app check for boxy massing (one volume, one height). GUIDE, COLOURS/CHECKS and CHANGELOG get updated, and each phase ships with before and after pictures on several random bases.

## 5. Questions for you
1. **Order:** I suggest Phase 1, then 2, then 3, then 4. Pads give a visible result quickly, and Phase 2 makes them fit.
2. **Pads tied to stage:** should pads and room sizes follow **My progress** by default, or only when you turn it on?
3. **Machine ghosts:** would you like outline "ghost" multiblocks drawn on the pads in the views (for example EBF, Assembly Line, Fusion) to show scale? They would never be exported.
4. **New style or upgrade:** should the massing pass (Phase 3) be a new layout style, or an upgrade to all the existing building styles?

Sources: [Craftdex, The architecture of builds](https://craftdex.net/articles/the-architecture-of-builds) · [mc-mod.net, Common build styles explained](https://www.mc-mod.net/common-minecraft-build-styles-explained/) · [Wikipedia, Massing](https://en.wikipedia.org/wiki/Massing) · [WBDG, design principles](https://wbdg.org/node/257) · [Chicago Architecture Center, Tripartite division](https://architecture.org/online-resources/architecture-encyclopedia/tripartite-division) · [FTB forum, Building a base](https://forum.feed-the-beast.com/threads/building-a-base.12838) · [r/feedthebeast, GTNH base](https://redlib.ssps.io/r/feedthebeast/comments/1evca3v/immortalized_peace_in_a_factory) · [Sportskeeda, modern build tips](https://www.sportskeeda.com/minecraft/helpful-tips-tricks-ideas-modern-minecraft-builds) · [Industrial build ideas](https://oembed.org/blog/amazing-minecraft-industrial-building-ideas-1763132145311)
