# Checks and tests

<!-- Kept in step with the code by tests/checks-doc.test.mjs. Each section lists, in hidden
     `test:` and `check:` lines, the exact test titles and in-app check messages it describes.
     Adding, renaming or removing a test (tests/*.test.mjs), a check in docs/js/check.js or a
     warning in docs/js/build.js makes that test fail until this file says so. -->

Every base is checked in two ways:

1. **[In the app](#1-checks-the-planner-runs-in-the-app):** the planner checks each base you build, and Randomize only keeps bases that pass.
2. **[Automated tests](#2-automated-tests):** `npm test` builds thousands of bases and checks the generator itself.

---

## 1. Checks the planner runs in the app

Randomize tries up to 15 random setups and keeps the first that passes every check below. If none pass, it tells you the last problem it hit.

| Area | What must be true |
|---|---|
| [Rooms and layout](#rooms-and-layout) | Every room reachable and usable; the ground floor has at least two rooms. |
| [Between floors](#getting-between-floors) | Every floor joined to the next by stairs, not only a ladder. |
| [Lighting](#lighting) | No floor spot dark enough for mobs. |
| [Sloped edges](#sloped-edges-a-soft-check) | Slopes run on without breaks (a soft check). |
| [World fit](#world-fit) | The build fits between Y 1 and Y 255. |

### Rooms and layout
<!-- check: ${name}: ${l.unreachable.join(', ')} cannot be reached -->
<!-- check: ${name} has no rooms -->
<!-- check: ${name}: ${s.name} is too small to use -->
<!-- check: the ground floor has fewer than two rooms -->
<!-- check: ${name} is not symmetric -->
- Every room on every floor can be reached.
- Every floor has at least one room, and every room is big enough to use.
- The ground floor has at least two rooms.
- **Mirror both axes:** every floor mirrors exactly, left to right and front to back.
- **Mirror one axis:** every floor mirrors exactly at least one way.
- **Odd room sizes:** every room is an odd number of blocks across, both ways (a warning names how many are not).

### Getting between floors
<!-- check: No room had space for the basement stairs, so a ladder leads down instead. Make rooms larger or lower the basement for stairs. -->
<!-- check: There is no way into the basement. Make rooms larger or lower the basement. -->
<!-- check: ${grp[0].name} had no space for stairs, so a ladder leads up from it. -->
<!-- check: ${grp[0].name} has no way up to floor ${k + 2}. -->
<!-- check: No spot on both floor ${k + 1} and floor ${k + 2} had space for stairs, so a ladder joins them. -->
<!-- check: Floor ${k + 1} and floor ${k + 2} could not be joined: they share no open floor. Try another variation for floor ${k + 2}. -->
<!-- check: a floor is reached only by ladder -->
<!-- check: No spot by a wall on floor ${sv.k + 1} had room for a ladder up to the service floor above it. -->
<!-- check: The stair hall on level ${N - 1 - k} had no space for stairs, so a ladder leads up from it. -->
<!-- check: Level ${N - 1 - k} of the tomb has no way up to the level above. -->
<!-- check: The hidden chamber has no way down: the core had no room for stairs or a ladder. Make the core larger. -->
<!-- check: The top floor has no doorway on its south side, so the pyramid has no stair up the front. -->
<!-- check: The stair up the front covers the ground floor's only doorway: add another outside entrance (Plan, Outside entrances). -->
<!-- check: The top floor has no doorway on its ${NAME[s]} side, so the pyramid has no stair up that side. -->
<!-- check: The stairs up the sides cover every doorway of the ground floor: add an outside entrance on a side without one (Plan, Outside entrances). -->
<!-- check: The ground floor has no outside doorway, so it has no entrance passage. -->
<!-- check: The ground floor has no outside doorway, so the pyramid has no chapel. -->
<!-- check: There is no room in front of the pyramid for its chapel. -->
<!-- check: The ground floor has no outside doorway, so the pyramid has no portal. -->
<!-- check: There is no room in front of the pyramid for its portal. -->
<!-- check: The top floor had no room for a ladder up to the landing platform. -->
<!-- check: The Grand Gallery fits ${made ?  -->
<!-- check: There is no room for the temples south of the pyramid: make the plot longer. -->
<!-- check: There is no room for the valley temple at the south edge: make the plot longer. -->
<!-- check: There is room for only ${g.sats | 0} of the ${cfg.necroSats | 0} satellite pyramids: make the plot wider. -->
<!-- check: There is no room for the sacred lake: make the plot longer. -->
<!-- check: No core of the pyramid has room for a sarcophagus: make the core larger, or its floor plain. -->
<!-- check: The burial chamber has no room for a sarcophagus: make the plot larger, or its floor plain. -->
<!-- check: The way from the front doorway to the core is not clear, so there is no light slot: use the pyramid chambers floor plan, or try another seed. -->
<!-- check: No outside doorway had room for a pair of obelisks before it. -->
<!-- check: No plaza, lawn, yard or open courtyard had room for an obelisk: it needs open ground 3 across, clear of doorways. -->
<!-- check: No building had a flat roof over its core or largest room for a roof comb (round rooms and pyramid roofs get none). -->
- The basement has a way in: stairs, or a ladder if there's no room for stairs.
<!-- test: stairs: each leads on, from the ground floor doorways to nearly all of every room upstairs -->
- The way in and the way out of every stair lead on to the rest of their floor: never into a corner shut in by railings or by other stairs.
- Every floor connects to the next one up. The order of preference is:
  1. a straight flight;
  2. a railed 3×3 spiral stair;
  3. a ladder.
- No floor is reachable only by ladder.
- In districts, every building has its own stairs to each of its floors.
- Each service floor has a ladder up to it.
- Each of a tomb's levels has a flight up from its stair hall (or a spiral, or else a ladder) to the level above, or to the building on the surface.
- A pyramid's hidden chamber has a way down from the core. A stair up the front of a step pyramid needs a doorway on the top floor's south side, and does not cover the ground floor's only way in. An entrance passage needs an outside doorway on the ground floor. The Grand Gallery says how many of its flights it could not fit, where a floor has no passage running in from the middle of its south wall.
- A Nubian pyramid's chapel, or a tomb-world pyramid's portal, needs an outside doorway on the ground floor and open ground in front of it. A landing platform needs room on the top floor for a ladder up to it.
- A necropolis says when part of it does not fit: the temples south of the pyramid, the valley temple at the south edge, every satellite pyramid asked for, or the sacred lake. It leaves that part out and names the way to fix it (a longer or wider plot).
- With Obelisks on, a note says when none could be placed: no outside doorway with room for a pair before it, or no plaza, lawn, yard or open courtyard with open ground 3 across, clear of doorways.
- With Roof comb on the core room, a note says when no building had a flat roof for one (round rooms and pyramid roofs get none).

### Factory parts on other layouts
<!-- check: The catwalks were left out: no atrium is wide enough, and no two walls face each other over open ground on the floors above. -->
<!-- check: The raised roofs were left out: they need a room 11 by 11 or more, with a flat roof and nothing built over it. -->
<!-- check: The chimneys were left out: no room beside the core has a flat roof with space for one. -->
<!-- check: The outside piers were left out: no outside wall has a straight stretch with room for them. -->
<!-- check: The yard pieces were left out: there is no room for a yard beside a base this large, or accelerator rings stand there. -->
<!-- check: The yard pieces were left out: no yard has room for them. -->
<!-- check: The captive star was left out: no roofs are flat and wide enough for its four claws. Try a larger plot, or flat roofs. -->
<!-- check: The accelerator rings were left out: they go round the hall of the Factory layout only. -->
<!-- check: The rail siding was left out: it needs a loading dock on a yard 26 blocks long or more (42 on a mirrored plan), and room on the plot. -->
<!-- check: The Art Deco control room was left out: the control room is too small for it. Make the plot wider. -->
<!-- check: The Art Deco control room was left out: there is no control room. It is on the second floor of a factory, over the front of the hall. -->
<!-- check: What runs round the plot was left out: it would make the plot larger than it can be. -->
<!-- check: The roof sign was left out: no stretch of roof edge over a way in is long enough for the name. Try a shorter one. -->
- Catwalks, raised roofs, chimneys, outside piers, yard pieces, what runs round the plot and the roof sign each say when they found no place and were left out, and why. The catwalks also give way, to one way across or none, when one of their doors would take the place of the stairs.
- So do a factory's rail siding and its Art Deco control room.
- Randomize drops a part that found no place and keeps the base, unless that setting is locked.

### Lighting
<!-- check: ${stats.dark} floor spots are dark enough for mobs to spawn -->
- No floor spot is at light 7 or less, where mobs can spawn.
- In districts this includes the outdoor paving: roads, sidewalks, paths, yards, plazas and grass.
- Auto-lighting fixes dark spots by glowbrushing the floor block there, and tells you how many it fixed.
- With **No light sources at all** on, dark spots are expected: this check is skipped, and the dark spots are listed as a note instead.

### Sloped edges (a soft check)
<!-- test: ground floor: under an outside corner cut at 45° the floor stays whole, so there is no hole in the lawn beside it -->
- The ground-floor slab is whole under the building's cut corners.
<!-- check: ${model.seams.length} place${model.seams.length > 1 ? 's' : ''} where sloped edges don't line up: a slope stops short in the air or meets another at a different angle. Turn on "Slope seams" in the Layers view to find them. -->
- Sloped edges should run on without a break:
  - a ceiling chamfer carries on round corners and never stops short in mid-air;
  - it meets a 45° room corner cleanly;
  - a roof edge meets the corner cuts.
- Any break left over is listed as a warning, and **Slope seams** in the Layers view marks it.
- A slope end that sits flush against a full block is not a break.
- **Soft:** Randomize keeps a base with breaks as a spare and tries up to 4 more setups. If none is clean, it uses the spare with the fewest breaks.

### World fit
<!-- check: the build runs from Y ${bottom} to Y ${top}, outside the world's height -->
- The whole build fits between bedrock and the build limit (Y 1 to 255).

---

## 2. Automated tests

Run them with `npm test` (Node 20 or newer).

**Contents**
- Layout: [Basic layout](#basic-layout) · [Circular rooms](#circular-rooms) · [Pavilions](#pavilions) · [Wizard towers](#wizard-towers) · [Districts](#districts) · [Mirrored plans](#mirrored-plans) · [Room sizes](#room-sizes)
- Floors: [Basement](#basement) · [Earth round the basement](#earth-round-the-basement) · [Multiple floors](#multiple-floors) · [Atrium](#atrium) · [Service floors](#service-floors) · [Overhangs and pillars](#overhangs-and-pillars)
- Look: [Slopes](#slopes-and-architecturecraft-shapes) · [Floor designs and lights](#floor-designs-and-lights) · [Themes](#themes) · [Block tiers](#block-tiers)
- Tools: [Randomizer](#randomizer) · [Chunk count](#chunk-count) · [Free view](#free-view) · [Facing](#facing-turned-exports) · [Ratchet](#ratchet) · [Export and files](#export-and-files) · [Shared core for the in-game mod](#shared-core-for-the-in-game-mod)

### Basic layout
*Every style, several sizes.*
<!-- test: ${name}: every room connected, no floor at light 7 or less -->
<!-- test: doorway width sets every doorway into a room or the core: one more in a short wall where it could not stand in the middle -->
<!-- test: doorways: the two sides of each are alike, and one at the end of a corridor stands in its middle -->
<!-- test: upper-floor rooms are a usable size (a 4×4 square and 20 cells at least) -->
<!-- test: generation is repeatable for a seed -->
- Every room is connected.
- No floor spot is at light 7 or less after auto-lighting.
- Doorway width applies to every doorway into a room or the core.
- Upper-floor rooms are at least 4×4 and 20 cells.
- The same seed always gives the same base.

### Circular rooms
<!-- test: circular rooms (${style}): round, reachable, domed where open above, and usable -->
<!-- test: circular rooms: flat roofs when asked, and under an upper floor; stairs still join the floors -->
- They are round, reachable and usable.
- They have domes where nothing is above them.
- They have flat roofs when asked, and under an upper floor.
- The stairs still join the floors.

### Pavilions
<!-- test: pavilions: separate blocks joined by hallways of the set length, open ground between -->
<!-- test: pavilions ${w}x${l}: upper-floor bridges float, every block has a door out and stairs up -->
- Separate blocks are joined by hallways of the set length, with open ground between.
- On upper floors, bridges float with nothing holding them up from below.
- Every block has a door out and stairs up.

### Wizard towers
<!-- test: wizard towers: a round tower and its turrets rise floor on floor, joined by 3 × 3 spiral stairs only; every room reachable and lit -->
<!-- test: wizard tower spires: a steep cone over each top-floor round room, flaring past the walls, closed, with a glowing finial; in the room's accent unless a tower roof block is set -->
<!-- test: wizard towers: a hanging turret juts out from the second floor from the top or the top floor up, on a pointed corbel with nothing under it (no pillars), reachable, with its own spire; none with the option off -->

**Towers**
- Every floor repeats the floor below, except where a hanging turret starts.
- Every room is round. From four rooms up there's at least one turret.
- Floors are joined only by 3×3 spiral stairs.
- No warnings, every tower reachable on every floor, nothing dark.

**Spires**
- A spire covers every cell of each top-floor round room.
- It rises at least 1.5 × the room's radius above the walls.
- It flares into a brim past the walls (except a core ringed by corridors) and has a glowing finial.
- No slope seams.
- It's in the room's accent colour, or the "Tower roofs" block when one is set.

**Hanging turrets** (towers of 2 to 6 floors)
- It starts on the top floor or the one below (the seed picks; with two floors, always the top).
- Nothing is built under it, and it has no pillars.
- A pointed corbel hangs below it, as deep as the turret's radius or as headroom allows, clear of the ground.
- It's reachable on every floor, has its own spire, has no unguarded drops, and isn't dark.
- With the option off, there's no hanging turret.

### Districts
*Warehouse, industrial, city, village, town and suburb; several sizes; 1 to 3 floors; with service floors or a basement.*
<!-- test: districts (${style} ${w}x${l}, ${floors} floor${floors > 1 ? 's' : ''}${extra.service ? ', service floors' : ''}${extra.basement ? ', basement' : ''}): a door each, stairs in every building, paved and lit outside, light poles along the curbs -->
<!-- test: only districts have outdoor ground and light poles (and a factory its dock yard) -->
<!-- test: district roads have no centre line: the only road markings are parking bay lines, runs of four across a lot -->
<!-- test: districts with round rooms and a basement: no stair flight stands across a doorway (one set in from a round wall checks the strip behind it), so every building can be walked into -->
<!-- test: districts of three and four floors: a spiral never relies on the floor of an angled room corner to be reached, so every upstairs room can be walked to -->

**Buildings**
- At least two buildings, each with its own door onto the paving.
- Each building has floor on every storey, not just walls.
- No courtyards are closed in between buildings.
- Every building has stairs to each floor, with no ladders and no warnings.

**Outside**
- Every outdoor spot is paved: road, sidewalk, path, yard, plaza or grass.
- Roads are plain asphalt. The only markings are parking bay lines.
- Light poles:
  - stand on the paving with a lamp on top;
  - stand only on curbs, never on paths, plazas or yards;
  - leave no curb more than 7 blocks from a pole, except by a door;
  - the village has no roads, so it has no poles.
- Only districts have outdoor ground and light poles.

**Getting around**
- Every room on every floor can be walked to, across the paving between buildings.
- No unguarded drops. Spiral stairs are railed and never block a doorway or cut a room in two.
- After auto-lighting, nothing indoors or out is at light 7 or less.

**Cases from bug reports**
- With round rooms and a basement: no stair flight stands across a doorway in a curved wall.
- With three or four floors: a spiral stair is only placed where you can reach it without crossing an angled room corner (which is solid).

### Castle
*Keep and bailey, quadrangle, concentric and two wards; round, square, mixed and eight-sided towers; 56×56 to 136×88; 1 to 4 floors; also with the gatehouse, barbican, moat and drawbridge, and with flanking towers, machicolations, bartizans, a talus, cross slits and each tower roof.*
<!-- test: castle (${plan}, ${towers} towers, ${w}x${l}, ${floors} floor${floors > 1 ? 's' : ''}${parts}): a gate in and out, every space reached, towers above a battlemented wall-walk reached from them, stairs everywhere, lit -->
<!-- test: castle: the randomizer builds one now and then, and castles from it pass the usability check; battlements stay off elsewhere unless picked -->
- The gate passage has a doorway out of the castle and one into the bailey (each gate does, where there are several). A concentric or two-ward plan is built as asked, not a fallback.
- At least four towers. With more than one floor, every tower rises above its curtain wall (on a concentric castle, the wall of its own ring).
- Every room, passage and tower on every floor can be walked to, and stairs (not ladders) reach every floor.
- The wall-walk on the curtain's roof can be walked to, through a doorway from a tower, and has battlements along its edges: merlons with crenels between them.
- No unguarded drops, and after auto-lighting nothing is at light 7 or less.
- Randomize picks a castle about one time in thirteen, and those castles pass the in-app checks. Other bases get battlements only now and then, and a plan saved before battlements existed builds with its plain parapet as before.

**Gate and moat**
<!-- test: castle moat: a dry ditch 3 deep rings the castle inside the plot, with earth under the rest of the plot, a lit bed and stone banks; the way in crosses it on a causeway -->
<!-- test: castle drawbridge: a deck at ground level across the moat in front of the gate, on beams, with chains up to the gate's wall; only with a moat -->
<!-- test: castle gatehouse: a stepped arch over the gate's doorways, a half-raised portcullis in the outer one with 3 clear below it, murder holes in the passage ceiling -->
<!-- test: castle barbican: a walled passage in front of the gate, one floor high, the way in through it, its roof reached from the gatehouse -->
<!-- test: castle gate and moat options start off (old plans build as before), and Randomize switches them on for some castles only -->
- Moat: a dry ditch 3 deep runs all round, inside the plot's edge, with two blocks of ground between it and the walls. The schematic goes 3 below the ground, with earth under the rest of the plot, so pasting it leaves no pit. The ditch has a bed, stone banks and lights down its middle: nothing in it is dark enough for mobs. Without a drawbridge, an earth causeway crosses it.
- Drawbridge (only with a moat): a deck at ground level as wide as the gate, over the ditch, which runs on under it, with a chain from each corner of its far end climbing to the gate's wall.
- Gatehouse: the gate's doorways have a stepped arch; the outer one has a half-raised portcullis of bars with at least 3 clear blocks below it; and murder holes (bars) run down the passage ceiling where the gatehouse has a floor above.
- Barbican: a walled passage, one floor high, in front of the gate and inside the plot. The way in goes through it, and its roof can be walked to from the gatehouse.
- All four start off, so a plan saved without them builds as before. Randomize switches each on for some castles (a drawbridge only with a moat) and never on other styles, and those castles pass the in-app checks. The same goes for the details below.

**Towers and details**
<!-- test: castle eight-sided towers: each tower is a square with its corners cut at 45°, about 0.29 of its side -->
<!-- test: castle flanking towers: a long wall gets one or two towers set into it, standing out as far as the corner towers; a short one none -->
<!-- test: castle tower roofs: Pointed gives square and eight-sided towers a pointed roof too; Battlements keeps every tower flat, round ones as well -->
<!-- test: castle machicolations, bartizans and talus: the battlements of towers stand out on corbels, square towers get corner turrets, the outer walls a sloped foot -->
<!-- test: castle slits: arrow slits are one wide and 3 tall; cross slits add a crossbar either side at the middle (any style can use them) -->
- Eight-sided towers: each tower is its square with the corners cut off at 45°, each cut about 0.29 of the side; the middle and the sides stay.
- Flanking towers: a long wall gets one tower set into it (two on a very long one), standing out as far as the corner towers and rising with them. A wall too short to leave 12 blocks either side gets none.
- Tower roofs: Pointed puts a pointed roof on square and eight-sided towers too, well above their flat top. Battlements keeps every tower flat, round ones included, even when circular rooms get spires.
- Machicolations add the overhanging battlements and corbels. Bartizans add a turret on the outside corners of square towers. The talus lies on the ground just outside the outer walls: none round the bailey, none in front of a doorway, and no slope seams.
- Arrow slits are one block wide and 3 tall. Cross slits also have a one-block crossbar each side at the middle. Any style can use them.

**Concentric and two wards**
<!-- test: castle concentric: an outer ring round an outer ward 8 or more wide, the inner ring higher, the two gates in line; too small a plot gets a keep and bailey and says so -->
<!-- test: castle two wards: a cross wall with waist towers and a middle gate across the long side; the keep in the far ward, a hall in the working ward; too short a plot gets a keep and bailey and says so -->
<!-- test: castle squares: the paved square of a castle without a keep is laid out in the courtyard design of its theme, the same on both sides, with a way through it -->
- The paved square in a castle without a keep holds a garden, a pool, a statue or a greenhouse, mirrored with the plan, and is still walked into from the gate's path.
<!-- test: castle plans: Picked from the seed still picks a keep or a quadrangle; Randomize picks Concentric now and then on a big plot and Two wards on a long one, never on other styles -->
- Concentric: four outer and four inner corner towers, with at least 8 blocks of outer ward between each outer tower and the inner ring. The outer towers rise no higher than the inner ones. The outer and inner gate passages line up, with a keep or ranges in the inner ward. A barbican and moat go on the outer ring. On a plot too small (80×80, say) it builds a keep and bailey, and the planner says why.
- Two wards: on a long north–south plot, waist towers on the west and east walls and a Middle Gate in line with the gate, with doorways north and south; the keep north of it and a hall (great hall, kitchen, stores) south of it. On a wide plot, waist towers on the north and south walls, a Middle Gate with doorways west and east, the gate west of it and the keep east of it, the hall in the west ward. On a plot too short (72×72) it builds a keep and bailey, and the planner says why.
- Picked from the seed still gives a keep or a quadrangle, so older plans build as before. Randomize picks Concentric for some castles at least 96 across and Two wards for some long ones (88 or more, and at least a quarter longer than wide), never for other styles, and those castles pass the in-app checks.

### Mirrored plans
*Cross, Ring, Spine, Grid and Wizard towers; several sizes; 1 to 3 floors; with round rooms, a basement, an atrium or overhangs; one axis or both.*
<!-- test: symmetric (${symName(style, w, l, rooms, floors, extra)}): every floor mirrors left to right and front to back, and still works -->
<!-- test: mirror one axis (${symName(style, w, l, rooms, floors, extra)}): every floor mirrors on its axis, and still works -->
<!-- test: wizard towers can be symmetric: one axis mirrors the turrets left to right, both axes twin the hanging turret front and back; still reachable, no pillars -->
<!-- test: Mirror one axis: left to right on a wide plot, front to back on a long one, either on a square one (by seed), wizard towers left to right; Mirror both axes both ways, also with both switches on -->
<!-- test: mirroring is ignored by styles that cannot be mirrored (pavilions, village, suburb): their plans are unchanged -->
<!-- test: mirrored districts (${style} ${w}x${l}, ${floors} floor${floors > 1 ? 's' : ''}${extra.basement ? ', basement' : ''}${extra.service ? ', service floors' : ''}, ${label}): buildings, roads, walks, yards and light poles all mirror, and the district still works -->
<!-- test: mirrored districts with round rooms (random bases): every building keeps its floor, so no wall stands with no floor, doorway or opening beside it -->
<!-- test: randomizer with ${label}: only styles that mirror, an odd light spacing, and a usable symmetric base within 15 tries -->

**Mirroring**
- **Both axes:** every floor mirrors exactly, left to right and front to back, doorways included.
- **One axis:** every floor mirrors exactly on its axis.
- Which axis:
  - left to right on a wide plot;
  - front to back on a long plot;
  - on a square plot, the seed decides;
  - wizard towers are always left to right;
  - both switches on at once counts as both axes.
- Pavilions, Village and Suburb ignore both switches; their plans are unchanged.

**It still works**
- Every room is reachable, with no warnings.
<!-- test: outside entrances are as wide as a passage, also on round rooms (never on a one-block step of a curved wall) -->
- Every outside entrance is a real doorway, as wide as a passage: it goes on a straight run of wall wide enough for it, never on a one-block step of a round room's curve.
- There are no unguarded drops.

**Wizard towers** (1 to 9 rooms, 2 to 5 floors)
- Side turrets come in pairs.
- With one axis there's one hanging turret; with both axes it's twinned front and back.
- Neither has pillars under it.

**Mirrored districts** (Warehouse, Industrial, City and Town; wide, long and square plots; 1 to 3 floors; one axis or both)
- Buildings, roads, sidewalks, yards and lawns all mirror, and every light pole has a twin.
- Each passes every [district check](#districts).
- With round rooms (40 random bases): every building keeps its floor. No building is dropped when the plan is mirrored a second time, after rooms are rounded, so no walls are left standing round an empty plot.

**Randomize with Mirror on**
- It picks only styles that can mirror, and an odd light spacing so the light grid is centred.
- It finds a usable mirrored base within its 15 tries.

### Odd room sizes
*Every style, 3 random bases each; Cross, Ring, Spine and Grid mirrored on one axis or both, with round rooms or an atrium, 2 or 3 floors.*
<!-- test: odd room sizes: the footprint is made odd (a block bigger, or smaller at the largest); off, nothing changes -->
<!-- test: odd room sizes: every room of every style comes out an odd number of blocks across, both ways, and every room is still reachable -->
<!-- test: odd room sizes, ${label} (${symName(style, w, l, rooms, floors, extra)}): every room odd, every floor still mirrors and works -->
- **Footprint:** an even width or length is made odd, a block bigger (a block smaller at the largest size). With the setting off, the plan is exactly as before.
- **Every room odd:** on every floor of every style (but tombs, where the setting does not apply), each room's floor is an odd number of blocks across, both ways, and every room can still be reached.
- **Mirrored plans:** every room comes out odd, every floor still mirrors exactly, and each passes every [mirrored-plan check](#mirrored-plans).

### Room sizes
*Random single-building bases from the randomizer (districts and castles come later), one floor; a room given a size up to 3 blocks off what it was laid out at.*
<!-- test: room sizes: sizes are found by floor, and by a renamed room's first name -->
<!-- test: room sizes: a size a room already has changes nothing -->
<!-- test: room sizes: a room given a size gets it, or is listed short at the size it got; every room is still reachable and usable -->
<!-- test: room sizes: a room's own width or length alone; the other way is left as laid out -->
<!-- test: room sizes: on a mirrored plan the plan still mirrors; with odd room sizes an even size is made a block larger -->
<!-- test: room sizes: the Rooms list sets and clears a room's size; Fit a machine leaves room round the multiblock -->
<!-- test: room sizes: the Rooms list shows each room's size, the size set for it, and a note where odd room sizes makes it a block larger -->
<!-- test: room sizes: where walls can't give a room enough, the plot grows and the room gets its size; every room is still reachable and usable -->
<!-- test: room sizes: the plot never grows past 400 blocks; a room that can't fit is listed short -->
<!-- test: room sizes: on a mirrored plan the plot grows on both sides, the room gets its size and the plan still mirrors -->
<!-- test: room sizes: on a mirrored plan a room's mirror images take its size, and the first room's size wins -->
<!-- test: room sizes: a sized room on an upper floor gets its size more often: the ground floor grows under it -->
<!-- test: room sizes: stair towers keep their size (no size boxes) -->
<!-- test: room sizes: at the 400-block limit a sized room may take a neighbour's place, and says so -->
<!-- test: room sizes: while the plot can still grow, no room is removed -->
<!-- test: room sizes: the page says which rooms were removed for a room size -->
<!-- test: room sizes: in a district a sized room gets its size, and the district grows to fit -->
<!-- test: room sizes: a district building given a size comes out that size, and the plan still mirrors -->
<!-- test: room sizes: a smaller district building takes length off its largest rooms, none under 5 blocks -->
<!-- test: room sizes: a stretch line never runs along a road -->
<!-- test: room sizes: district buildings have a row with their size in the Rooms list -->
<!-- test: room sizes: a plot may grow to 400 blocks, though Width and Length stop at 256 -->
<!-- test: room sizes: Randomize never makes a plot over 300 blocks -->
<!-- test: room sizes: each floor records the plot it was laid out at -->
- **Finding sizes:** a size is read for the right floor, and a renamed room's size is found under its first name. Colours alone are not a size.
- **No change when it fits:** a size a room already has leaves the plan exactly as it was.
- **Sizes are met:** the room gets its size (7 in 10 at least), or is listed as short at the size it actually got. Every room can still be reached, and every room that was usable still is.
- **One way only:** a width alone leaves the length as laid out.
- **Mirrored plans and odd room sizes:** the plan still mirrors on its axes. With Odd room sizes on, an even size is made a block larger.
- **Setting a size:** the Rooms list keeps a room's width and length by floor, in whole blocks up to 400; blanking both clears the size and leaves the room's other choices. Fit a machine gives each multiblock size room for a one-block hatch border and walkways 3 wide round it.
- **Showing it:** each room's row has its size as laid out and the size set for it, and says so when Odd room sizes builds a set size a block larger.
- **Growing the plot:** a room given a size much larger than it was gets exactly that size; where the walls round it can't give enough, the plot grows by what it says. Every room can still be reached and stays usable.
- **The 400-block limit:** the plot never grows past 400 blocks, though the Width and Length boxes stop at 256; a room that can't fit is listed short. Randomize still makes plots of at most 300 blocks.
- **Mirrored plans:** the plot grows on both sides of the mirror line, the plan still mirrors and every room can still be reached; a sized room gets its size (85 in 100 at least). A room's mirror images take its size, the first room's where two were given one.
- **Upper floors:** where a sized room on an upper floor comes out short, the ground floor grows under it and the floors are laid out again; such a room gets its size (half at least, about 7 in 10 on random bases, against 2 in 10 before) or is listed short.
- **Stair towers** keep their size: their row has no size boxes.
- **Rooms removed for a size:** only when the plot can't grow enough (it would pass 400 blocks), a room next to a sized room may go to make space, where that brings the size nearer; every other room can still be reached, the sized room's row says which room it took the place of, and the page's notes say which rooms were removed. While the plot can still grow, no room is removed.
- **Districts:** a sized room in a district gets its size (9 in 10 at least) and the district grows to fit; every room can still be reached. A stretch never runs along a road or path, so roads keep their width; parking lots and squares may stretch.
- **District buildings:** a building of two rooms or more can be given a size, inside wall to wall. It comes out that size (85 in 100 at least, mirrored plans too, which still mirror) or is listed off its size; a smaller building takes length off its largest rooms, none under 5 blocks. Its row in the Rooms list comes before its rooms'.
- **Rooms left short:** a sized room that comes out smaller than set is listed in the notes under the figures, saying whether the plot is at its 400-block limit; a mirror image is listed once.
<!-- test: room sizes: a room left short at the plot limit gets a note under the figures -->
<!-- test: room sizes: a room the plan can't make room for gets a note that doesn't blame the limit -->
<!-- test: room sizes: a mirror image of a short room isn't listed twice -->
<!-- test: room sizes: the All rooms size has its own padlock for Randomize -->
<!-- test: room sizes: a sized room grows evenly about its middle, so its doorways keep their width -->
- **Even growth:** a sized room grows (or shrinks) evenly on both sides where it can, so it stays on the line its doorways and passages run on, and those doorways keep their width.
- **All rooms:** one size for every room, a least size: smaller rooms grow to it as far as the plot allows, larger rooms keep their size, a room's own size comes first; rooms that can't reach it are counted and listed in the notes. It has its own padlock: locked, Randomize keeps it; unlocked, Randomize clears it. The Rooms section's padlock locks it too.
<!-- test: room sizes: a size for all rooms brings every smaller room up to it, and larger rooms keep their size -->
<!-- test: room sizes: a room's own size comes before the size for all rooms -->
<!-- test: room sizes: rooms short of the size for all rooms get a note saying how many -->
<!-- test: room sizes: Rooms list keeps one size for all rooms -->

### Basement
*Every style, heights 2, 4 and 8.*
<!-- test: ${style} with a ${basementH}-high basement: stairs down, lit, main floor unchanged -->
- The stairs go all the way down.
- The basement is lit.
- The main floor is unchanged apart from the stair opening.

### Earth round the basement
*Three layouts.*
<!-- test: earth round the basement: dirt below the ground and grass at it outside the building, no air left there, and nothing else changed -->
- With "Fill around the basement with earth" on, all air outside the building's footprint is filled: dirt below the ground floor, grass level with it.
- Nothing inside the building or basement is filled, nothing above ground is, and no existing block changes.
- The earth count matches what was added.
- Without a basement, the option adds nothing.

### Multiple floors
*Every style, 2 to 4 floors, with and without a basement.*
<!-- test: ${style}, ${floors} floors${basement ? ' and a basement' : ''}: railed stairs join every floor -->
<!-- test: own plan per floor: ${s0}, ${s1}, ${s2}${basement ? ', basement' : ''}: every room on every floor can be walked to -->
- A railed flight joins every pair of floors. Wizard towers use a 3×3 spiral with a step on every layer.
- Outside doors are on the ground floor only.
- Every floor is lit.
- Nowhere indoors can you step off an edge and drop 2 or more blocks.
- With a different plan per floor, no floor overhangs the one below unless overhangs are on.
- A virtual player walks from the ground floor and reaches every room on every floor, and the basement. It can walk, step up, drop a short way and climb ladders.

### Massing
<!-- test: massing (random bases): the core rises every floor, the rest less, each floor stays inside its volumes and in one piece, and None changes nothing -->
<!-- test: massing builds (random bases): the floors are joined by stairs, and lower parts get a roof -->
*18 random single-building bases of 3 to 6 floors, each massing style in turn.*
- The core (the hub when it is big enough, else the largest room) rises every floor, and almost every base is lower somewhere else.
- Every floor stands inside the volumes massing gives it (within the overhang, and walls one cell out), and every room on it can be reached.
- Massing set to None, or not set (old share links), builds exactly the same plan as before.
- Built: no two floors are left without stairs between them, and every part that rises one floor only is covered by a roof, a dome or a spire.
<!-- test: randomizer: buildings of 3 floors or more often get a massing style, never districts, wizard towers or lower buildings; a locked massing is kept -->
- Randomize: across 400 random bases, each massing style turns up, only on single buildings of 3 floors or more, about half of those get one, and a locked massing is kept.

### Machicolations, bartizans and talus on other buildings
<!-- test: machicolations, bartizans and talus on a ${style} (${w}x${l}, ${floors} floors${parts}): the parapet juts out on corbels, square corners get turrets, the walls a sloped foot, and the plot grows to fit them -->
<!-- test: machicolations, bartizans and talus start off on every building (old plans build as before), and Randomize switches machicolations and talus on for some others than castles, bartizans never -->
*Spine, cross, warehouse, pavilion, city district, ring and campus grid; 1 to 3 floors; also with an overhang, mirrored both ways, with stair towers and with battlements.*
- With all three on, the base passes the in-app checks and has no slope seams.
- The plan is the same, moved in by the padding (0 to 2 cells each side), and the building has at least 2 cells of open ground round it.
- Machicolations add a ring of corbels and parapet outside the walls, above the ground. Bartizans add 30 blocks or more on each of 4 corners or more (not counted on a city district). The talus lies on the ground against the outer walls, none in front of a doorway.
- Mirrored both ways, every floor is still mirrored.
- Off by default: a plan builds the same as with all three off, with no padding. Randomize switches machicolations and the talus on for about 5% to 30% of the bases that are not castles, never bartizans (they stay a castle pick, or a choice made by hand), and keeps a locked choice.

### Grand entrance, perimeter wall and bent approach
<!-- test: grand entrance (${style}, ${w}x${l}, ${floors} floors${parts}): a pylon 3 × 3 either side of an outside doorway, 3 above the wall, with a lamp, a lintel across the front, the doorway clear, all reached and lit -->
<!-- test: perimeter wall (${style}, ${w}x${l}, ${floors} floors${parts}): a wall on the plot's edge with posts and one gate, a paved yard or streets inside, a walk from the gate to the door, all reached and lit -->
<!-- test: grand entrance on a castle (${plan}, ${w}x${l}${parts}): pylons at the main doors only (keep, great hall, gates), none in the moat, the way in clear, all reached and lit -->
<!-- test: grand entrance, perimeter wall and bent approach start off (old plans build as before), no wall on castles, and Randomize gives them to some bases -->
*Cross, ring, spine, campus grid, pavilion, wizard tower, city, village, warehouse and suburb; 1 to 3 floors; also mirrored, with an overhang and with the bent approach.*
- Grand entrance: each outside doorway that has room gets two solid pylons 3 × 3 beside it, 3 blocks above the wall top, a lamp on each, and a lintel; the doorway itself stays clear. The base passes the in-app checks.
- Perimeter wall: every edge cell of the plot is wall or gate, there is exactly one gate, it is open from the ground up, posts carry lamps, the ground inside is paved (a yard, or the district's streets), a walk leads from the gate to a door, and the base passes the in-app checks (every room reached, no dark spots).
- Grand entrance on a castle (keep and bailey, quadrangle, concentric and two wards; with a gatehouse, barbican, moat and drawbridge): pylons stand at 1 to 4 doorways, each the keep's, the great hall's or a gate's, none in the moat; the way in stays clear and the castle passes the in-app checks with no slope seams.
- Off by default: with the three off, a plan builds the same as before. No wall on castles; no grand entrance on other districts. Randomize gives each to some bases and keeps a locked choice.

### Water and a filled moat
<!-- test: water (${style}, ${w}x${l}, ${floors} floors${parts}): pools, fountains and canals with footbridges, 2 deep and flush with the ground, held in on every side and 2 or more from the plot's edge, all reached and lit -->
<!-- test: castle moat filled with water: 2 deep in the ditch, its top block open, held in by the banks, under the drawbridge, and no note to fill it -->
<!-- test: water and a filled moat start off (old plans build as before), and Randomize gives water to some bases with open ground and fills two moats in three -->
*Town, suburb, warehouse, a walled spine, a ring with a courtyard centre, a walled cross mirrored both ways, and a keep and bailey castle.*
- Each base gets the feature it should (canals, pools, a fountain or a courtyard pool) and passes the in-app checks with no slope seams.
- Every water block has water or a block on each side and below it, lies 2 or more from the plot's edge, and is in the 2 layers up to the ground; the schematic goes 2 or more below the ground.
- On a plan mirrored both ways the water is mirrored. A footbridge's deck stands over the water.
- The moat: water 2 deep over the whole bed, the ditch's top block left open, every water block held in (1 or more from the edge, behind the bank), and no note to fill it. Without the option the moat has no water.
- Off by default: a plan builds the same as before (same size, height and blocks). Randomize gives water to about a quarter of the bases with open ground or a courtyard and to none without, fills about two moats in three and none without a moat, and keeps a locked choice.

### Monuments and glazed tunnels
<!-- test: monuments: every centrepiece has a large version of its own, and each theme picks one of them -->
<!-- test: monuments: before the entrance or in a courtyard, on open ground, clear of the building, and held up from below -->
<!-- test: monuments: a grand hall is a core open to the roof, and a base that can have none says so -->
<!-- test: monuments: Randomize takes a base with the monument outside when no grand hall fits after a few tries -->
<!-- test: monuments: a way round every one in a courtyard, at least 2 wide outside and in from the buildings, in a necropolis too -->
- A monument in a courtyard has a way round it at least 2 blocks wide on every side.
<!-- test: monuments: no bare strip between a district and the forecourt laid out before it, with overhangs or ledges -->
<!-- test: monuments: the size asked for, a block less where the middle of the plot needs it, and a second only on a very wide base -->
<!-- test: glazed tunnels: over the hallways between pavilions, in three looks, with a bay in the longer ones, and the way through stays open -->
<!-- test: glazed tunnels: the corridors over the courtyards of a Ring or a Cross, whose glass roofs stay, with every room still reached -->
<!-- test: tunnels in place of streets: from one front door to every other under glass, the roads gone, floors above without them -->
<!-- test: tunnels in place of streets: mirrored plans stay mirrored, every base keeps a way in, and random towns bring no new problems -->
<!-- test: tunnels run into each other: the floor of each is all its own, the crossings stay open, and a way in from outside is a portal -->
<!-- test: glazed tunnels: a round bay is closed all over, its dome run into the tunnel, with nothing of the plain wall left -->
<!-- test: monuments: cut from plain colours, so no block edge draws a grid over them, and lit from inside -->
<!-- test: a grand hall: in a cross or between pavilions the plot grows and nothing else is squeezed, so its doorways keep their width -->
<!-- test: monuments: the slopes along a wall that its court cuts short end in a full block -->
<!-- test: monuments and tunnels: off to begin with, their menus show only where they do something, and random bases bring no new problems -->
<!-- check: A grand hall does not fit this base, so the monument stands outside. Castles and wizard towers have none; elsewhere, try a smaller monument, a larger plot, or a separate plan for each upper floor. -->
<!-- check: There is no room for a monument, in a courtyard or before the main entrance, so it was left out. -->
*Small bases with one monument each, a wide base, grand halls of 1 and 2 floors, pavilions with each tunnel, and 10 random bases.*
- **Designs:** every centrepiece on the menu has a large version of its own, drawn anew, and each theme picks one of them. A name that isn't a design gives no monument.
- **Place:** before the main entrance or in a courtyard, never on a roof, on ground nothing else uses. What it is made of holds together from the ground up, but for parts meant to float.
- **Grand hall:** the monument stands on the core's floor, open to the roof. Castles and wizard towers have no grand hall, and a base with no courtyard has no place for one asked for there: each says so in a note. **Randomize** picks a layout a hall mostly fits in (Cross, Pavilion, Ring, Grid or Spine) unless the layout is locked, looks for a base with a hall 4 times, then takes one with the monument outside that passes every other check.
- **Size:** what was asked for, or one block less so that it lines up with the middle of the plot. Only a base more than 150 blocks across has a second, of another design, clear of the first.
- **Tunnels:** each of the three looks is different, only on pavilions with skybridges, and the way through stays open.
- All of it is off at first. The menus show only where they do something. Random bases with all of it on have no problem they did not have without. On a mirrored plan the monument is in line with the middle.

### Corridor ceilings
<!-- test: vaulted corridors: over corridors alone, 3 blocks to walk under, no lower than the doorways, and lit along the top -->
<!-- test: glass corridors: a roof of glass where there is only sky above, and a vault on the floors below -->
<!-- test: glass corridors: no lanterns hang where the ceiling is glass, and they still do under a vault -->
<!-- test: corridor ceilings: direction signs and room signs stay, and mirrored plans stay mirrored -->
<!-- test: corridor ceilings: flat to begin with, a menu with Fine detail only, a look by theme, and no new problems on random bases -->
*A gridded base in three themes, with corridors 3 to 5 wide and 1 or 2 floors, mirrored ring bases, and 10 random bases.*
- **Vaulted:** only over corridors. There are 3 blocks or more to walk under, no doorway is covered, and the vault gives light itself, as it hides the ceiling's own lights.
- **Glass:** only where nothing but sky is above the corridor. The floors below get a vault.
- **Signs:** no fewer direction signs or room signs than with a flat ceiling. On mirrored plans the ceilings are mirrored.
- Flat at first, and the menu shows only with Fine detail on. The themes share three looks. Random bases have no problem they did not have without.

### Lanterns
<!-- test: every lantern has a light, is the same from left to right, stays in its space and is held up -->
<!-- test: every theme has five wall lanterns and three hanging ones, lit in its own colour, and every design is used -->
<!-- test: lanterns hang two blocks or more clear of the floor, one design to a corridor, and mirrored plans stay mirrored -->
<!-- test: lanterns keep apart: 8 blocks or more along a wall, 14 between hanging ones, however close the light bars are -->
*All 40 wall lanterns and 23 hanging ones, every theme, and five bases.*
- Each lantern has a light in it, is the same from left to right, stays within half a block of its wall or within its space under the ceiling, and nothing of it hangs in the air (but for the floating crystals).
- Lanterns facing each other across a corridor are the same. None with **No light sources at all**.

### Details that match the theme
<!-- test: every theme has a detail set of its own, made of choices its controls have -->
<!-- test: Match the theme builds what its set chosen by hand does, and follows the theme -->
<!-- test: with Match the theme the settings it decides are hidden, and switching to choices by hand starts from its set -->
<!-- test: Randomize gives a base its new theme's details with Match the theme, and leaves choices by hand alone -->
<!-- test: every theme is named wherever the code picks by theme, or takes the usual choice there on purpose -->
<!-- test: a centrepiece stands in the core of every theme, whatever its floor and floor lamps are made of -->
*All 25 themes, and 4 random bases with and without.*
- Each theme has a set, no two alike, and every choice in it is one its control offers.
- **Match the theme** builds the same blocks as that set chosen by hand. It follows a new theme, and keeps to the old one after a block is changed by hand.
- The settings a set decides are hidden. Switching to choices by hand starts from the set, or brings back choices made before.
- Randomize never turns Fine detail on or off, and changes nothing chosen by hand.
- The core of every theme can hold a centrepiece.
- Wherever the code picks something by the theme (furniture, benches, centrepieces, monuments, banners, lanterns, desks, doors, plants, stained glass, tunnels, courtyards, letters), each theme is named, or is on a list of those that take the usual choice there on purpose. So a new theme can't get the laboratory's things by mistake.

### Round crossings
<!-- test: round crossings: a round space of corridor in a smooth wall, no room lost or left with less floor, on a plot grown to fit -->
<!-- test: round crossings: a dome under the ceiling, or one of glass on the roof, and a ring in the floor -->
<!-- test: round crossings: mirrored plans stay mirrored, odd rooms stay odd, and rooms with a size of their own keep it -->
<!-- test: round crossings: off to begin with, only for Ring and Grid with rectangular rooms, and no new problems on random bases -->
<!-- test: round crossings: they move with the building when monuments make the plot grow -->
<!-- check: No crossing of corridors has space to be round. Try a larger plot, fewer rooms or narrower corridors. -->
*Grid and ring bases, some mirrored, with odd rooms or a room given its own size, and 14 random bases.*
- Every block inside the circle is corridor, clear to walk through, and the wall round it is cut to the curve.
- No room is lost, and the rooms together have at least as much floor as before. The plot is larger by what it says, and under 1.6 times the area.
- With **Corridor ceilings** vaulted or glass, a dome is over its middle, and the floor has a ring. A glass dome is higher than the corridor roofs.
- Mirrored plans stay mirrored, odd rooms stay odd, and a room given its own size keeps it, whole.
- Off at first, and hidden for other layouts and room shapes. Random bases have no problem they did not have without. Where no crossing has space, the base says so and is built without.

### Furniture and plants
<!-- test: working pieces: every theme has a design for each, and each drawing stays in its blocks -->
<!-- test: doors: outside, inside, or both -->
<!-- test: working pieces: off at first, and LittleTiles finds every tile of each, whichever way the base is turned -->
<!-- test: furniture: every theme has five or more pieces, and each stays in its blocks -->
<!-- test: furniture style: any look in any theme, in its own colours, for desks, chairs and beds too; the theme's own to begin with -->
<!-- test: a tomb world is a dark laboratory: nothing Egyptian in what suits it, a lit capsule for the mummy and a crystal for the ram -->
<!-- test: themes with paints of their own: no desert sandstone or gold in a tomb world, no sandstone in a jungle temple, no spruce in the Nether or the End, no gold or wood in a modern factory -->
<!-- test: furniture: against walls, on the floor, clear of doors, with room to walk before it -->
<!-- test: stairs: nothing stands in the 3 blocks before a flight or past its top, and from both ends you can walk to a doorway or about the room -->
<!-- test: furniture and plants: all off to begin with; on random bases they bring no new problems and mirrored plans stay mirrored -->
<!-- test: flowers and benches: boxes under windows, planters by railings with leaves over the edge, moss in worn stone, none of the boxes in dry themes -->
<!-- test: a look for each courtyard: named by where it lies, changed one at a time from the Rooms tab, and back to the building's -->
*A ring base in several themes, 14 random bases, and a ring mirrored both ways with four courtyards.*
- **Furniture:** every theme has five or more pieces. Each piece stands on the floor against a wall, never beside a doorway or at either end of a flight of stairs, with nothing right in front of it. **As much as fits** gives more than **A piece or two**.
- **Furniture style:** each of the 15 styles works in any theme, with its own colours, and covers desks, chairs and beds too. It stays as picked while the rest of the details follow the theme.
- **Tomb World is a dark laboratory:** no scarabs, sphinxes, hieroglyphs or mummies in its lanterns, banners, centrepieces, monuments or details. The chest in a burial chamber holds a lit capsule, and a crystal stands where the ram statues were.
- **Colours that suit the theme:** Tomb World has steel, silver and green light in place of sandstone, gold and amber; Jungle Temple grey stone; the Nether and the End no spruce. Checked on three layouts each.
- **Flowers and benches:** each window box is by a window, hanging gardens hang free, moss adds to worn stone, and tombs, the Nether and the End have no window boxes or planters.
- **Courtyards:** each is named by where it lies, in the mod as on its turned map. Changing one leaves the others as they were, the base stays mirrored and passes the in-app checks, and going back to the building's look gives the same base again, block for block. Reassign colours keeps the looks.
- All of it is off at first. Random bases with all of it on have no problem they did not have without, but for the note about many tiles.

### Courtyards you can use
<!-- test: courtyards you can use (${look}${tiles ? ', fine detail' : ''}): two ways into each, clear and joined inside, mirrored, lit and passing every check -->
<!-- test: courtyards: off to begin with, and then a plan is as it was; small gaps stay closed -->
<!-- test: courtyards: random ring and cross plans in every look keep their checks -->
<!-- test: courtyards: a design reads the same from both ends, stays off the walls, and beside a large core is split in two or more -->
<!-- test: courtyards: a large one is one design over the whole of it: the same from every end, joined up on foot, and not one small design again and again -->
<!-- test: courtyards: To suit the theme, and Randomize gives ring and cross plans one now and then -->
<!-- test: courtyards: trees have trunks one block thick, and crops and flowers grow in the beds with fine detail -->
<!-- test: courtyards: one with a monument in it is open to the sky, the others keep their glass roofs -->
*A ring mirrored both ways in each of the four looks, with and without fine detail, and 24 random ring and cross plans.*
- Each courtyard has two or more ways in, 1 or 2 blocks wide, in different walls, from corridors. Both the doorway and the ground behind it are clear, and you can walk from each way in to the others.
- Every cell of a courtyard has ground, water has a block or water on every side, and the walls of the floor above stay closed.
- The base stays mirrored and lit, and passes the in-app checks. A random plan has no problem it did not have before.
- Off by default, and then the plan is as it was. Courtyards less than 7 blocks across stay closed.
- A design reads the same from both ends and keeps off the walls. Beside a large square core it is laid out in two or more parts.
- **To suit the theme** picks by the theme, and a pool when Water is on. Randomize gives about three ring and cross plans in five something in their courtyards, and no other style.

### Eight-sided rooms and lamps in parapets
<!-- test: eight-sided rooms (${style}, ${w}x${l}, ${floors} floors, ${shape}${parts}): rooms 7 or more across lose their corners at 45°, a mix keeps some rectangular, no domes, all reached and lit, no slope seams -->
<!-- test: lamps in parapets: a lamp in the parapet every light spacing (in the merlons with battlements), fewer automatic lights on roofs and terraces, none without a parapet or with no light sources -->
<!-- test: eight-sided rooms and lamps in parapets start off (old plans build as before), and Randomize gives about one base in eight eight-sided rooms and one in three lamps -->
*Cross, ring, spine, campus grid, pavilion and city district; 1 to 3 floors; every room eight-sided or a mix; also mirrored both ways and one way.*
- The base passes the in-app checks and has no slope seams.
- Rooms 7 or more across lose their corners: the four corner cells of the room's box are not its floor, the middle of each side is. With every room eight-sided, most such rooms are. No room is circular, so none gets a dome.
- Mirrored both ways or one way, every floor is still mirrored.
- Lamps in parapets, on a spine, a campus grid with stepped massing, a cross with battlements and a warehouse with machicolations: a ring of lamps is added along the parapet (with battlements, closer than every third merlon), the roofs have no dark spots with or without them, and they need fewer automatic lights. None without a parapet, none with No light sources.
- Off by default: a plan builds the same as with rectangular rooms and no lamps. Randomize gives eight-sided rooms to about 5% to 20% of bases (never wizard towers) and lamps to about 20% to 45%, and keeps a locked choice.

### Pyramid roofs
<!-- test: pyramid roofs (${name}): smooth and stepped roofs over the towers and the core, no new seams, within the room and its walls, passing every check -->
<!-- test: pyramid roofs keep round towers and rooms with floors above them as they were, and fall back to stepped with ArchitectureCraft shapes off -->
<!-- test: pyramid roofs start off (old plans build as before), and Randomize gives them to about one castle in four and one other base in ten, half smooth and half stepped -->
*A cross with a square core, castles with square and with eight-sided towers, a spine with stair towers, and a campus grid mirrored both ways; each smooth and stepped.*
- The base passes the in-app checks, and has no more slope seams than with the roofs off.
- Roof blocks are built: smooth roofs are mostly slopes; stepped roofs have none.
- Every roof block stands over a room or wall of the floor below, never out over open ground.
- On a plan mirrored both ways, the roofs mirror both ways.
- Round rooms and a round core keep their domes. A square core with a floor over it keeps its ceiling, and the top floor gets the roof. With ArchitectureCraft shapes off, a smooth roof is built stepped.
- Off by default: a plan builds the same as before (same size, height and blocks). Randomize gives pyramid roofs to about 10% to 45% of castles and 5% to 16% of other bases, roughly half of them smooth, keeps a locked choice, and leaves every other pick as it was.

### Pyramids
<!-- test: pyramid (${name}): each floor stands in from the one below, nothing pokes out through the faces, and it passes every check -->
<!-- test: pyramid chambers: a core in the middle, a corridor round it and passages along the centre lines, chambers in the four quarters, mirrored both ways -->
<!-- test: pyramid: the floors stop before one is too small for stairs, a true pyramid's top floor is as high as the rest, and its plan is picked from the seed when not set -->
<!-- test: pyramid settings show only for the Pyramid style; Desert tomb is in the catalogue -->
<!-- test: stairs up each side: a talus along the wall ends in a full block at the passage under the stair -->
- With a stair up each side and a talus, a pyramid has no slope seams where the talus meets the passages under the stairs.
*True pyramids (smooth faces, stepped faces, shapes off; chambers, Campus grid and Cross floors, mirrored and with odd room sizes) and step pyramids (chambers with an atrium, Spine floors).*
- The base passes the in-app checks, with no slope seams.
- The ground floor fills its footprint; each floor above fills its square, one inset further in on every side (a true pyramid's inset is one floor height, a step pyramid's the terrace depth).
- On a true pyramid nothing stands out through the faces; every column is topped by its face block (a slope where slopes are on, a full block where they are off); the space under the faces is walked on.
- Each floor above the ground has a doorway out onto the roof below on each side with pyramid chambers, on at least two sides with another room style. A mirrored plan stays mirrored.
- Pyramid chambers: the core is centred, 4, 8 or 12 chambers by room count, every room reachable, an entrance on each side. A small upper floor is one chamber; a narrow ground floor takes the campus grid's rooms.
- The floors stop before one would be too small for a flight of stairs; every floor is the same height; Random picks both plans across seeds; a pyramid has no service floors.
- The Pyramid settings show only for the Pyramid style (terrace depth only for a step pyramid, faces only for a true one). The Desert tomb theme's blocks are all in the catalogue.

### Ziggurats, Nubian pyramids and pyramid tops
<!-- test: triple stair (${name}): three flights meet under a gate on the first terrace, each walked up from its foot, passing every check -->
<!-- test: ziggurat: the top floor is the shrine, buttresses stand along the walls below it, and mirrored both ways it has one straight stair up each side -->
<!-- test: nubian (${name}): faces twice as steep, more floors on the plot, a chapel behind a pylon at the front, passing every check -->
<!-- test: pyramid top (${p}): a capstone, a landing platform with a ladder up to it, a temple room, a roof comb, passing every check -->
<!-- test: landing platform over round rooms: the ladder stands free where no straight wall takes it -->
<!-- test: necropolis round a Nubian pyramid or a ziggurat: both satellite pyramids and the chapel or triple stair fit on the smallest plot Randomize gives one -->
<!-- test: pyramid plans and tops: old plans build as before; the seed still picks only True or Step; settings show where they apply -->
*Ziggurats with chambers, with low floors and cross floors on a longer plot, and mirrored front to back; a step pyramid with a triple stair and shapes off; Nubian pyramids with smooth and stepped faces, on a 40 × 40 plot, mirrored both ways, and with the lowest floors and odd room sizes; every plan with every top.*
- Each base passes the in-app checks, with no slope seams.
- A triple stair has three flights, each with a step at every block up to the landing, which is level with the first terrace and has 4 clear under the gate's roof. From the foot of the front flight the landing, the terrace and every room are walked to.
- A ziggurat's top floor is one room, the Shrine. Each floor below it has buttresses along its walls, mirrored about the middle of each side. Mirrored both ways it has a straight stair up each side.
- A Nubian pyramid's faces rise a floor height for each half floor height in, and nothing stands out through them. On a small plot it has more floors than a true pyramid. Its chapel is walked through to the ground floor, with two towers 4 wide taller than its roof (on every side, mirrored both ways).
- A capstone rises to a glowing point over the top floor. A landing platform is flat from edge to edge, lit in the middle, and walked to from the ground floor; over round rooms its ladder stands on a free-standing pillar. Under a temple room the faces stop, so the temple stands on an open terrace with a doorway to the front; with a roof comb the crest is 7 high or more.
- On a necropolis of 104 × 120 a Nubian pyramid or a ziggurat keeps its chapel or triple stair and both satellite pyramids (each with its twin, mirrored).
- Old plans build as before: the Top setting starts as the plan has it, and Picked from the seed still picks only a true or a step pyramid.

### The tomb-world pyramid, Decay and their themes
<!-- test: tomb-world pyramid (${name}): steep faces with glowing ridges and channels, a portal, corner fins and a crystal, passing every check -->
<!-- test: tomb-world pyramid: every top, a necropolis on the smallest plot, and no lights -->
<!-- test: Decay: worn blocks and missing slopes on the faces and outside walls only, no hole, the same each time, mirrored on a mirrored plan -->
<!-- test: Tomb world and Jungle temple themes: every block in the catalogue, made by MV; the settings and parts show where they apply -->
*Tomb-world pyramids with smooth and stepped faces, with shapes off and low floors, mirrored both ways, and on a longer plot, some with Decay.*
- Each base passes the in-app checks, with no slope seams, under every Top, without lights, and as the main pyramid of a 104 × 120 necropolis.
- The faces are as steep as a Nubian pyramid's. They glow only along the corner ridges and in a channel at each floor. The crystal glows, is widest in the middle and stands on a dark neck.
- Each corner has a fin that starts above the wall and steps down outwards. The portal is open from the front to the doorway, 6 wider at the front than at the wall, with a glowing edge; mirrored both ways there is one on every side.
- Decay changes only plain blocks of the faces and outside walls. It adds nothing, takes away only slopes with a full block behind them, builds the same each time, and stays mirrored on a mirrored plan. On other layouts it does nothing.
- Slopes that end beside a missing one don't count as slope seams.
- Every block of the two themes is in the catalogue and can be made by MV. The Worn blocks part shows only on a pyramid with Decay, the Tower roofs part on every pyramid.

### Pyramid details and the necropolis's choices
<!-- test: pyramid details: all are off by default and are settings of the page -->
<!-- test: face bands, corner ridges and the capstone: each in its own block, with the shape unchanged -->
<!-- test: light slot: an unbroken line from the front face, over the doorway, to a lamp in the far wall of the core -->
<!-- test: sarcophagus and serdab: in the burial chamber or core and against a chamber wall, the floor still all reachable -->
<!-- test: necropolis: the main pyramid at the back, and obelisks in threes along the avenue -->
<!-- test: mostly decoration: only the pyramid has rooms, and the way in leads through the solid temples to its door -->
*True pyramids (smooth and stepped), Nubian, step and tomb-world pyramids, mirrored and not; two tombs; necropolises with the pyramid in the middle and at the back, some mirrored, some with shapes off.*
- Every option starts off, so old plans build as before, and shows only where it does something.
- Bands, ridges and the capstone change blocks only, never the shape: a band every 5 courses, the frame block up every corner, a gold capstone.
- The light slot is glazed in the outside wall, open (or glazed where a ceiling's edge crosses it) through every wall behind, and ends at a lamp. A plan with no clear way gets a note instead. A sarcophagus with no room gets a note too.
- With a sarcophagus or a serdab the base passes the same in-app checks as without. A serdab's slit is one block with a wall either side and the statue's glowing head behind it; mirrored plans get mirrored serdabs.
- At the back, the pyramid stands 8 blocks or less from the north edge, with a longer causeway and the lake south of it. Obelisks in threes stand 3 apart, the middle one 9 high, the others 7.
- Mostly decoration leaves rooms only inside the pyramid. The other buildings are solid, except for a way through both temples, and the pyramid's front door can be reached on foot from the south edge.

### Pyramid extras
<!-- test: pyramid extras (${name}): built where they belong, with no seams, warnings or failed checks -->
<!-- test: pyramid extras start off (old plans build as before), change nothing on other layout styles, and show only where they apply -->
*A stair up the front of step pyramids (deep and shallow terraces, mirrored, with tomb details); an entrance passage; the Grand Gallery; tomb details; a hidden chamber; shafts with relieving chambers; and everything at once on a true pyramid, a step pyramid and with ArchitectureCraft shapes off.*
- The base passes the in-app checks, with no slope seams and no warning that a stair, passage or gallery did not fit, and it builds differently from the same pyramid without the extras.
- A stair up the front stands out from the south face; walking up its middle from the ground floor's level climbs at most one block at a time, on stairs, to the top floor.
- An entrance passage runs three cells out from the ground floor's south doorway, with floor under it, headroom in it and a roof over it.
- The Grand Gallery has a flight up the middle of every floor of a true pyramid but the top one.
- With a hidden chamber, the ground floor is raised over open space dug under its middle.
- Off by default. The settings change nothing on other layout styles. Outside stairs show only for a step pyramid, the entrance passage not when a stair already runs up the front, the Grand Gallery, shafts and relieving chambers only for a true pyramid, and the hidden chamber not with a basement.

### Temples
<!-- test: temple (${name}): a stair up the front to the temple room, talud-tablero on the terraces, every room reached on foot, passing every check -->
<!-- test: temple with a perimeter wall (and a bent approach): the plot grows so the wall stands 6 out from the foot of the stair, and the temple room is walked to from inside the gate -->
<!-- test: pyramid stairs up the sides (${name}): a stair up the middle of each side, walked up from its foot, the ground floor's doorways kept open, passing every check -->
<!-- test: temple: picked only when set (old plans as before); its settings show only for it; the roof comb starts off and changes nothing elsewhere -->
*Pyramid chambers with a roof comb; cross floors, 5 floors on a longer plot; narrow terraces, odd room sizes and the Castle theme; mirrored both ways with tall floors; shapes off with a roof comb; a roof comb with Pyramid roofs on, in the White lab theme.*
- The temple passes the in-app checks, with no slope seams, and has 3 floors or more.
- Its top floor is one room, the Temple, with one doorway, on the south side (and its mirror on the north side of a mirrored plan).
- Walking in from the foot of the stair, at the south edge of the plot, reaches every room of every floor.
- A block of the light bar stands either side of the stair's foot (the serpent heads).
- Along the foot of each floor above the ground, at least 4 in 10 of the cells outside its walls hold the talud (a slope, or a stair block with shapes off) under a full block.
- With a roof comb, a crest stands along the middle of the temple room's roof: more blocks than 3 rows of the room's width, 4 openings or more, 7 or more above the roof, its top the light bar block, standing on a flat roof (no pyramid roof under it, with Pyramid roofs on) with no block hanging in the air. Without one there is no crest.
- With a perimeter wall (a temple, one with a bent approach, and a step pyramid with a stair up the front), the base passes the in-app checks, the wall stands 6 out from the foot of the stair, and the top floor is walked to from just inside the wall.
- Stairs up the sides (a temple mirrored both axes; a temple with a stair up each side on a longer plot with low floors; a step pyramid with a stair up each side; a step pyramid with a stair up the front, mirrored both axes, with a perimeter wall; a temple mirrored front to back): the base passes the in-app checks with no slope seams; it has stair blocks outside the ground floor on each of the four sides (on the south and north only, mirrored front to back); mirrored both axes, every stair block has its mirror images both ways; from a cell beyond the foot of each stair every room of every floor is walked to; and with four stairs none of the ground floor's doorways is walled up.
- The seed never picks the Temple (only True or Step), so old plans and Randomize build as before. The Roof comb setting starts off and shows only for a temple, which hides the Faces, Grand Gallery and Entrance passage settings and shows Outside stairs; a stair up each side hides the Entrance passage too. A roof comb on a step pyramid changes nothing.

### Necropolis
<!-- test: necropolis (${name}): its buildings round the pyramid, every room reached on foot from the gate, passing every check -->
<!-- test: necropolis: what does not fit is left out, with a warning saying so -->
<!-- test: necropolis: its settings show only for it, with the Pyramid settings for its pyramid -->
<!-- test: necropolis: the Pyramid style builds as before (its own square, no district round it) -->
<!-- test: a mirrored necropolis is the same left and right: round rooms, doorways and the mortuary temple -->
<!-- test: satellite pyramids are built smaller, down to 9 across, where the full size does not fit -->
*A step pyramid with a stair up the front and everything on; a true pyramid with a double enclosure, obelisks and an entrance passage; a temple mirrored side to side with three satellites; Mirror both axes with stairs up each side; only the temples (an open causeway); a small plot with odd room sizes in the White lab theme.*
- The base passes the in-app checks, with no slope seams. The pyramid stands on the middle line from west to east, with 3 floors or more, and nothing but the pyramid stands above the ground floor.
- The mortuary temple stands south of the pyramid and the valley temple south of it. There are as many satellite pyramids as asked (twice that, mirrored), and mastabas only when Mastaba rows is on. Each satellite pyramid's roof rises at least 3 above its walls.
- Walking in from outside the valley temple's south door, at the plot's edge, reaches every room of every floor.
- The enclosure wall stands a block in from the edge (and 3 further in for a double wall), at least 4 high wherever nothing else is built; without one there is no wall.
- The causeway's path is clear and paved, with a wall along each side when Walled causeway is on and none when it is off.
- Each avenue spot holds a statue (4 high) or an obelisk (7 high), with nothing above it; there are none with the avenue off.
- With the sacred lake on, it holds more than 20 blocks of water, water at its middle; off, there is none.
- Mirrored, the ground floor's plan mirrors side to side.
- Mirrored with square, round and mixed rooms and doorways 3 to 5 wide, every cell of the ground floor matches its mirror image.
- Round a step pyramid or temple with outside stairs, both satellite pyramids asked for fit on three plots, all of one plan the same size, 9 or more across.
- On a plot too small for 3 satellite pyramids, fewer are built, with a warning that says how many fit.
- The Necropolis settings show only for the Necropolis, which shows the Pyramid and Outside entrances settings and hides the perimeter wall; they start with 2 satellites, a walled causeway, a single enclosure, statues, the lake and mastaba rows. The style is kept out of Randomize with the pyramids.
- The Pyramid style builds as before: its own square, with no district round it.

### Shared features
<!-- test: shared features: each is a setting, off by default, so old plans and share links build as before -->
<!-- test: corbelled corridor ceilings (${name}): only upside-down stairs and base blocks, put into air at the top of corridors, passing every check -->
*Details first made for pyramids and tombs, offered to every style. A ring plan, a campus grid with 3 floors, a castle, and pavilions with low floors (4 high).*
- Each shared feature is a setting that starts off, so old share links and project files build as before.
<!-- test: lit niches in corridor walls (${name}): a lamp under a frame block in plain wall, mirrored with the plan, passing every check -->
<!-- test: lit niches: none with No light sources -->
<!-- test: obelisks (${name}): on open ground, 7 high (9 in the middle of three), mirrored with the plan, passing every check -->
<!-- test: obelisks: a note when no open ground has room for one -->
<!-- test: talud-tablero plinth (${name}): a sloped course, a moulding, an open panel and a cornice along the outer walls, in place of the talus, passing every check -->
<!-- test: roof combs (${name}): a three-tier crest with glowing top courses over the core or largest room of each building, mirrored with the plan, passing every check -->
<!-- test: roof combs: a note when no building has a flat roof for one -->
<!-- test: glowing ridge lines (${name}): outside corners and roof edges glowbrushed in their own blocks, mirrored with the plan, passing every check -->
<!-- test: glowing ridge lines: none with No light sources -->
<!-- test: panelled perimeter wall (${name}): buttresses every 4 blocks and whole false doors between them, the gate left as it was, passing every check -->
<!-- test: perimeter wall: gate posts only beside the gate, not on the wall across from it -->
<!-- test: panelled perimeter wall: only with a perimeter wall, and the setting shows only then -->
<!-- test: district causeway (${name}): a raised, walled way from one building's doorway to another's, mirrored with the plan, passing every check -->
<!-- test: district causeway: only on districts other than castles and the Necropolis, and the setting shows only there -->
<!-- test: crypt levels (${name}): ${levels} below ground, every one reached by stairs, lit, with rows of small crypts, passing every check -->
<!-- test: crypt levels: earth fills round them and under buildings without them, and the basement stairs of a castle with a moat are not buried -->
<!-- test: crypt levels: pillars standing on the ground are no slope seams, and a dark step by the way down is lit from the floor beside it -->
<!-- test: crypt levels: none on a tomb, a note when no stairs fit, and the settings that go with them -->
<!-- check: No two buildings had open ground between their doorways for a causeway: it does not cross streets. -->
- **Corbelled corridor ceilings**: the base still passes the in-app checks. Every block it adds is an upside-down stair or a base block, put where there was air (or a floor block the corbels shade, glowbrushed by auto-lighting), 3 or more above the floor, so nobody's head meets it.
- **Lit niches in corridor walls** (a ring plan, a castle, a cross mirrored both ways, a spine mirrored with 3 floors): the base still passes the in-app checks. Each niche is a lamp set into plain wall with a frame block over it and open air in front, and nothing else changes. A mirrored plan's niches mirror with it. With No light sources there are none.
- **Obelisks** (one alone in a town mirrored side to side; three together in a castle's bailey and in an industrial district; a pair before each door of a cross plan, and of a spine mirrored both ways inside a perimeter wall): the base passes every in-app check it passed with them off. There are at least 2, each a plinth with a shaft and a tip, 7 high, with the middle one of three 9 high and two 7-high ones for each of those. Pairs come in twos, at most two for each doorway. A mirrored plan's obelisks mirror with it. A lone tower with no open ground gets a note saying none fit.
- **Talud-tablero plinth** (a ring plan, a castle, a town, and a spine with shapes off and the talus ticked too): the base passes every in-app check it passed with it off, with no new slope seams. Along the outer walls stand more than 20 sloped cells (slopes, or stair blocks with shapes off) with a frame course over them, an open course and a frame cornice, and more than 4 full posts. With the talus ticked too, nothing is added outside those 4 courses: the plinth takes the talus's place.
- **Roof combs** (a cross mirrored both ways, a spine mirrored with 3 floors, a town of one floor, an industrial district with shapes off): the base passes every in-app check it passed with them off, with no new slope seams and the same footprint. New glowing crest courses stand in three tiers, 3 apart (10 or more glowing blocks for each building expected to have one). A mirrored plan's crests mirror with it, and in the town crests stand on more than one building. A lone round tower gets a note saying none fit.
- **Glowing ridge lines** (a cross mirrored both ways, a castle, a town, a campus grid with stepped massing and shapes off): the base passes every in-app check it passed with them off, with no new slope seams. Every block that changes keeps its block, meta and shape and only gains or loses its glow (auto-lighting may need fewer lights), and more than 100 gain one, at least five for each one lost. Some outside corner glows 5 or more blocks up. A mirrored plan's ridge lines mirror with it. With No light sources nothing changes.
- **Panelled perimeter wall** (a cross mirrored both ways, a spine with a bent approach, a town, a village on an even plot): the base passes every in-app check it passed with the plain wall, on the same plot with the same gate, left open. The wall is whole all round, with a buttress a block higher every 4 blocks from the middle of each side and nowhere else, and at least 4 false doors, each whole: frame posts and a lintel round a panel. Mirrored, its panels mirror. Without a perimeter wall it does nothing, and the setting is hidden (on castles and necropolises too).
- **Crypt levels** (2 under a cross mirrored both ways, 3 under a ring with a basement, 1 under a pyramid, 2 under a castle with a moat): the base passes every in-app check it passed without them, with the same sloped-edge seams. The levels lie one under another, 6 blocks apart, below the basement if there is one, each with at least 8 crypts. From the ground floor every open spot of every level can be walked to by the stairs (on the castle, whose buildings stand apart, each level is reached), and each level is closed in under the building.
- With the earth fill on, a town with crypt levels has no air below its open ground. A castle with a basement keeps the headroom over its basement stairs, with a moat and without.
- With a basement or crypt levels below, the shaped feet of pillars standing on the ground outside are not counted as slopes that stop short: a pavilion, a ring and a spine with an overhang have the same seams as without. No spot of 8 warehouse bases with crypt levels is dark, the steps of the way down included.
- A tomb never has crypt levels (it has its own). When no stairs fit, or fewer levels than asked for, the page says so. The earth fill's setting shows with crypt levels too, and the hidden chamber's does not.
- **Causeway between two buildings** (a village, one with a perimeter wall, an industrial estate mirrored both ways, a town): the base passes every in-app check it passed without the causeway, on the same plot with the same sloped-edge seams. The way can be walked from one doorway to another building's doorway without leaving it, rising one block at most at a time; its deck is a block up with 3 blocks of air over it; every wall is 3 blocks high, with a lamp somewhere in it. In a mirrored plan the deck and walls mirror. No part of it lies on a road or a sidewalk. Cities, suburbs, warehouse districts, other layout styles, castles and necropolises never have one, and the setting is hidden there. When there is no way for one, the page says so.
- A perimeter wall has gate posts only beside its gate, not on the wall across the plot from it.

### Tombs
<!-- test: tomb (${name}): every level reached on foot from the door, buried in earth, passing every check -->
<!-- test: tomb: as many levels as fit along the plot, stair halls any length, and a level 1 short plot still builds -->
<!-- test: tomb settings show only for the Tomb style (tomb details for a pyramid too), start as before -->
<!-- test: tomb stair halls have stairs on every level, whatever the room shape and plan shape -->
- With stair halls, a tomb of 3 levels has a flight of stairs on every one, for square, round, mixed and eight-sided rooms and for each plan shape.
*Descending corridors under a mastaba; stair halls 4 levels deep with crypt halls; a bent axis 3 levels deep under a pylon gateway; a cross-shaped burial chamber with wells and crypts under a rock-cut front; a pyramid entrance with tomb details on a plot running along x; low levels with wide passages and shapes off.*
- The base passes the in-app checks, with no slope seams. It has one level below ground for each level asked, as many as fit, and only the building on the surface has a way in.
- Every level lies below the ground. Walking in at the door reaches every room on every level, down the stairs between them.
- Where no level lies, the plot is earth up to grass at the surface, with nothing standing above it except the way back's hut (with a mastaba's sloped foot or a rock-cut front's mound, only the earth below is checked).
- With descending corridors, each level runs on further along the plot than the one above, and the way back climbs from the burial chamber, inside its shaft, to a doorway on the surface. With stair halls, every level's stair hall lies under the one above.
- Crypt halls give each level 4 crypts or more, all one size. A cross plan's burial chamber is a cross. Wells leave a pit under the walkway on each level but the deepest. A pylon gateway's two pylons stand more than 4 above the chapel. A rock-cut front has earth heaped against its sides and its front open. A pyramid entrance is built of slopes.
- Levels: 4 on a long plot, 3 on an 80-long plot, 2 on a 60-long one; stair halls fit 4 on any plot; a 40-long plot still builds.
- The Tomb settings show only for the Tomb style (Tomb details for pyramids too; wells only with descending corridors; no service floors). The defaults are 2 levels, descending corridors, a mastaba, a straight axis, no wells or crypts.

### Stair towers
<!-- test: stair towers (${style}, ${w}x${l}, ${floors} floors, ${n} asked${parts}): towers 7 × 7 inside stand out from the outer walls with a doorway on each floor, a spiral in each joins every floor, no stairs in the rooms, all reached and lit -->
<!-- test: stair towers start off (old plans build as before), only suit cross, ring, spine, grid and factory of 2 floors or more, and Randomize gives them to about one in four of those -->
*Cross, ring, spine and grid; 2 to 4 floors; 1, 2 or 4 towers; also mirrored both ways or one way, with a basement and service floors, and with an overhang set.*
- The base passes the in-app checks: every space reached, stairs (no ladders) everywhere, lit.
- Each tower is 7 × 7 inside, walled round, with one doorway 3 wide and floor behind it in the building.
- A tower rises at least two floors. Its spiral has steps; where the towers reach the top floor, the rooms have no stairs (a basement's flight aside).
- Mirrored both ways, every floor, towers included, is still mirrored. With an overhang set, the floors don't overhang.
- Off by default: the plan is the same as without the setting and the grid stays the footprint. No towers on pavilions, wizard towers, districts, castles or one floor. Randomize gives about one in four of the buildings that suit them towers (and then no overhang), and those bases pass the in-app checks.

### Factory
<!-- test: factory: random factories pass every in-app check, by stairs, with nothing standing on a machine pad up to the hall's roof -->
<!-- test: factory: every floor is reached and usable, from 48 × 64 up, with odd room sizes and mirrored plans kept -->
<!-- test: factory: the walls between side bays stand on the hall's frame lines on every floor, and so do its columns -->
<!-- test: factory: the hall is open through every floor under a whole roof with roof lights, with galleries as asked -->
<!-- test: factory: the loading dock opens onto a paved yard, and is left out when switched off or mirrored both ways -->
<!-- test: factory: odd mixes of settings leave no hole, nothing floating and no blocked doorway; a factory is never one floor of another building -->
<!-- test: factory: each hall roof covers the hall without a hole, open to it below, with glass and no open slope ends; by ArchitectureCraft or whole blocks -->
<!-- test: factory: trusses, piers and chimneys come as asked, chimneys are hollow, and "To suit the theme" gives each factory theme its own -->
<!-- test: factory: a stair tower stands on its front with a door on every floor, and glass stair towers have more glass on any layout -->
<!-- test: factory: pits open the machine bays down to a lit basement, with a railing all round, and need the basement -->
<!-- test: factory: the travelling crane hangs under the roof between the machines, with its hook and cab in tiles, and the notes say how high a machine fits -->
<!-- test: factory: the giga structures stand clear of the pads and the doorways, light their own tops, and only the rings make the plot larger -->
<!-- check: The travelling crane was left out: there is no room for it under the hall's roof. Raise the hall's height. -->
<!-- check: The travelling crane was left out: there is no room between the machines for its bridge. -->
<!-- check: The catwalks through the hall were left out: there is no room between the machines for them, or no gallery to start from. -->
<!-- check: The pits were left out: there is no room for a machine bay in the hall. -->
<!-- check: The pits were left out: they open into the basement, which is off. -->
<!-- check: The accelerator rings were left out: there is no room for them beside a building this large. -->
<!-- check: The side bays' roof has no room for a chimney: make the plot longer. -->
<!-- check: Only ${HC2.at.length} chimney${HC2.at.length > 1 ? 's fit' : ' fits'} along the side bays' roof: make the plot longer for more. -->
<!-- test: factory themes: furniture, doors, lanterns, signs and rails of their own, and what a room is for picks its furniture -->
<!-- test: factory: its Control Room has a control desk in any theme, where a foundry's other rooms keep the workbench -->
<!-- test: factory themes: six centrepieces of their own, each with a grand monument, and a factory's stands in its lobby -->
<!-- test: factory sash, rust panels and riveted steel caps: built when picked, on any layout, and the arch leaves out the corners -->
<!-- test: factory: its settings show for it only, and those it or its plan has no use for are hidden -->
<!-- test: Randomize picks factories about as often as each other style, of every plan, on plots their plan fits, and locks hold -->
<!-- test: factory: Twin halls, Saw-tooth works and Stepped works: every floor reached and usable, odd sizes and mirrored plans kept, and the seed picks a plan that fits -->
<!-- test: factory: the three other plans pass every in-app check, their machine pads are clear up to the hall's roof, and no roof of theirs is open or dark -->
<!-- test: factory: the conveyor bridge joins the upstairs of Twin halls over the court, up a floor where there are three, and nowhere else -->
<!-- check: The factory was laid out as a Long hall. Twin halls, Saw-tooth works and Stepped works need a larger plot, and can't be mirrored both ways; Stepped works needs two floors or more. -->
<!-- check: The conveyor bridge was left out: it needs a second floor, and halls wide enough for galleries on both sides. -->
<!-- check: The conveyor bridge was left out: there is no room for it over the court. -->
*20 whole factories of 1 to 4 floors in three themes, 150 floor plans from 48 × 64 up, and 4000 random picks.*
- Twin halls, Saw-tooth works and Stepped works: 150 floor plans and 12 whole factories of 2 to 4 floors. Every room is reached and usable, odd room sizes and mirrored plans are kept, the machine pads are clear up to the hall's roof, and no roof has a hole or more than 2 dark spots. A plan that does not fit comes out as a Long hall, and a plan picked from the seed always fits.
- The conveyor bridge is a clear way on foot from one of the Twin halls to the other, coming out a floor higher in a factory of three floors or more. The other plans never have one.
- Randomize picks a factory about as often as any other style, all four plans among them, each on a plot it fits. Every other base keeps the factory settings as they start. Locked settings hold.
- **Warnings** say when a plan did not fit and a Long hall was built, and when the conveyor bridge has no room.
- The base passes the in-app checks: every side bay, gallery and office reached by stairs, and lit.
- Every machine pad is marked on the hall's floor and clear above, up to the hall's roof: no column, light or walkway stands on or over it (trusses under a flat roof take the top 2 layers).
- Every room is usable. With odd room sizes on, every room is odd both ways (except mirrored both ways). A mirrored plan stays mirrored.
- The frames are evenly spaced, as asked. The walls between side bays stand on them on every floor, and there is a column on each.
- The hall is open from its floor to a roof with no holes, part of it glass. The galleries are on one side, both sides or all round, as asked.
- Twelve odd mixes of settings (tools/oddities) leave no hole to the outside, nothing floating and no blocked doorway in a factory, and a factory is never one floor of another building.
- Each dock door has the hall behind it and at least 5 blocks of open yard before it. There is no dock when it is switched off, or the plan is mirrored both ways.
- Each of the five hall roofs, on halls of three widths, with ArchitectureCraft slopes or whole blocks: no hole, the raised ones open to the hall below and part glass, and no slope with an open end.
- Trusses, each kind of pier and 1 or 3 chimneys of each look are built when asked for. Every chimney is hollow and stands well above the roof. The plot grows for buttresses. Brick foundry and Modern factory have a different roof, trusses, piers and chimneys.
- A stair tower stands on the factory's front, on every floor. Glass stair towers have more glass, on a factory and on a ring.
- **Warnings** say when there is no room for a chimney, or for as many as were asked.
- A fine-detail monument out in front stands clear of the feet of the accelerator rings.
- The pits are open from the basement's floor up, with a railing on every side, in half the bays or all of them; a machine in one can be taller by the basement's height.
- One or two cranes hang in the hall as asked, with a finely drawn hook and cab in Tiles. The room over the machine bays is the same with and without them, and the note under the results gives it.
- The captive star and the accelerator rings, in both factory themes, on four bases: nothing over a machine bay, no blocked door, no spot on them dark enough for mobs, and the same floor plan as without. Only the rings make the plot larger, by the same on every side.
- **Warnings** say when catwalks, pits, a crane or the rings have no room and were left out, and that pits need the basement.
- Brick foundry and Modern factory each have five pieces of furniture, a door, lanterns, signs and railings of their own, and a room's name picks what stands in it (casting moulds in a foundry, a control cabinet in a control room).
- Each of the two has three centrepieces and three grand monuments of its own among those its theme picks. A monument fits its base, and a factory's centrepiece stands in the lobby, not in the hall.
- A factory's Control Room has a control desk with a hazard foot in any theme; a foundry's other desks are workbenches.
- Factory sash windows have many small panes and an arched kind, rust panels have rust in them, and steel caps are on the pillars, on any layout.
- The Factory settings show only for this layout; overhangs, atrium, a style for upper floors, room shape and pyramid roofs are hidden for it.

### Factory parts on other layouts (tests)
<!-- test: factory parts: random bases of every layout with them pass every in-app check their plain twins pass, mirrored and lit as before -->
<!-- test: factory parts: with all of them off a base is built block for block as before -->
<!-- test: factory parts: catwalks leave through doorways in walls on the floors above the ground, over open ground, and never through a bridge or a stair tower -->
<!-- test: factory parts: a walkway never costs a house its stairs -->
<!-- test: factory parts: raised roofs stand over the core and the largest rooms, chimneys on a roof beside them, piers on the walls -->
<!-- test: factory parts: the yard pieces stand on a paved yard of their own beside the building, and in the yards of an industrial zone -->
<!-- test: factory parts: arc pylons, an ore railway or a coolant canal run round the plot, open at every way in, and grow it; not with a perimeter wall -->
<!-- test: factory parts: the canal is held in on every side and below, and the pylons and their arcs are alike from both ends of a side -->
<!-- test: factory parts: the roof sign spells the base's name on the edge of a roof, in smaller letters where a long name needs it -->
<!-- test: factory parts: Randomize drops a part that finds no place and keeps the base, but not one that is locked -->
<!-- test: factory parts: a setting shows only where it does something, and Randomize gives them to the themes and layouts they suit -->
- Random bases of 12 layouts with a mix of these parts have no problem that the same base without them doesn't have: no blocked door, no open slope, no dark spot on a roof, and mirrored plans stay mirrored.
- With every part off, a base is the same block for block as before they existed.
- Catwalks outside leave through doorways on the floors above the ground, over open ground, never from a bridge or a stair tower, and change nothing else in the plans. Where one would cost a house its stairs, the stairs win.

### Later additions to the factory (tests)
<!-- test: gigasite: on every layout that offers it the captive star stands whole, on roofs, and passes every in-app check -->
<!-- test: gigasite: the same on larger bases, mirrored, and beside raised roofs and chimneys -->
<!-- test: gigasite: it finds a place on nearly every base of 96 blocks and up, and a note says when there is none -->
<!-- test: gigasite: its claws stand in the middle of rooms, straight on roofs as high as each other, where the plan has four such rooms -->
<!-- test: gigasite: the menu offers it only where it can stand, and the rings only on a factory -->
<!-- test: giga: every layout has three or more giga structures that can stand on it, two of them no creature -->
<!-- test: giga: every theme has three or four that suit it, at least one of them no creature -->
<!-- test: giga: the menu offers the built ones a layout can hold, and marks those that suit the theme -->
<!-- test: giga: how far a cell is from the nearest that is not free is never put at more than it is -->
<!-- test: giga: a place is found on the layouts that have one: a level roof, the top of the tallest part, open ground -->
<!-- test: giga: the plot grows for one that stands round, beside or before a base, and the ground kept for it is empty -->
<!-- test: detailmenu: the choices that suit the theme come straight after Off, in their own order -->
<!-- test: detailmenu: a setting with no marks keeps its order exactly -->
<!-- test: detailmenu: the mark follows the plan's theme, as settings.js gives it -->
<!-- test: detailmenu: the gallery writes the badge into the button's name, and the page styles it -->
<!-- test: sculpting: a hanging line runs from the one end to the other, sags by what was asked, and hangs straight with no sag or straight down -->
<!-- test: sculpting: a hanging cable and a hanging chain lie along the line, in boxes that hold it, and nowhere else -->
<!-- test: sculpting: a hanging line in whole blocks is one unbroken row from the one end to the other, no block twice, the same on both sides when its ends are level -->
<!-- test: works parts: random factories and campuses with them pass every in-app check their plain twins pass -->
<!-- test: works parts: catwalks of the Catwalks mod take no tiles, have a railing at every drop, and name what each is made with -->
<!-- test: works parts: painted floor lines lie on whole blocks with nothing in the way, and take the place of the accent lines -->
<!-- test: works parts: the shapes of a cooling tower meet each other, alike on all four sides -->
<!-- test: works parts: tanks, gas holders, silos and water towers are alike on both sides, keep to their places in the row and meet with no steps -->
<!-- test: works parts: a yard's pieces stand well apart, and its catwalks run from each to the next without a break -->
<!-- test: works parts: where the walls are brick the tanks, silos and water towers are of steel -->
<!-- test: works parts: with Tiles on every piece of a yard is sculpted and stands on paving -->
<!-- test: works parts: the rail siding runs along the dock yard with its platform, and says when it has no room -->
<!-- test: works parts: the Art Deco control room keeps its doors clear, and says when there is none -->
<!-- test: works parts: a factory campus has a great hall, a power house and a tank yard, and offices on a plot with room -->
<!-- test: works parts: no tank, silo or tower stands in a catwalk that passes over its yard -->
<!-- test: works parts: each setting shows only where it does something, and Randomize uses them only on a factory or with catwalks -->
- The register of giga structures (all 31 in GIGA-PLAN.md, built or not): every layout has at least three that can stand on it and every theme three or four that suit it, never only creatures.
- The Giga structure menu offers the built ones the layout can hold, marks those that suit the plan's theme with "Suits this theme" and lists them first after Off. A palette made from a theme goes by that theme.
- On random bases of every layout, mirrored too: the largest level roof is all flat roof of one height, open ground inside the base has nothing built on it and no road through it, the top of a tower or pyramid is its highest point, and a place with a mirror image stands clear of it.
- Ground for a giga structure round, beside or before a base: the plot grows only as far as needed (round: the same on every side), nothing built moves or is lost, the ground kept is empty, a mirrored plan keeps its mirror line, a piece beside is never on the front, and past the largest plot nothing changes.
- A hanging cable or chain ends where it was told, sags by what was asked, and its whole-block version is one unbroken row of blocks.
- On each of the eleven other layouts that offer the captive star, in fine detail and in blocks, mirrored or beside raised roofs and chimneys: no problem the same base without it doesn't have, no dark spot on a roof, nothing floating, no part of it cut off at the plot's edge, and it mirrors with the plan. On a cross plan its claws stand in the middle of the four corner labs, straight on their roofs, even where the core's roof is higher.
- It finds a place on every base tried of 96 blocks and up (a castle needs a large keep). Where there is none, and where the accelerator rings are asked for off a factory, a note says so. The menu only offers each where it works.
- Random factories and campuses with the Catwalks mod's gratings, painted lines, cooling towers, the rail siding and the Art Deco control room have no problem that the same base without them doesn't have.
- Catwalks between buildings go round the places where tanks, silos and towers stand.
- Tanks, gas holders, silos, water towers, the headframe and the pipe bridge are the same from both sides, in fine detail and in blocks, keep inside the room the yard gives them and have no steps between their slopes. With Tiles on each is sculpted, and each stands on paving. Tanks, silos and water towers stand 15 blocks or more apart, middle to middle, with every one reached by the yard's catwalks, and a railing across each end that goes no further. Where the walls are brick they are of steel.
- Every painted line lies on a whole block, as the mod's paint falls off anything else.
- The slopes of a whole-block cooling tower meet: hardly any face stands open beside a slope, at every size, and its four sides are alike.
- A campus has its hall, power house and offices at every size from 64 by 64, mirrored or not.

### Catwalks
<!-- test: catwalks: in a factory's hall long level runs cross from gallery to gallery, joined by whole flights of stairs, with railings, headroom and legs, over no machine bay -->
<!-- test: catwalks: on other layouts they cross atriums and the open ground between walls, from doorways on the floors above -->
<!-- test: catwalks: the route finder joins two sides of any open space, keeps clear of what it is told to, and finds nothing where there is no room -->
<!-- test: catwalks: in fine detail a deck is an open grating and a flight open treads, with something in every block -->
- Every block of a catwalk can be walked on, with 3 clear over it and a railing wherever there is a drop. Every set of them leads to at least two places one can step off: galleries, doorways or the floor. Mirrored plans have mirrored catwalks.
- They are level for the most part: no more than one block in four is a step, and the level stretches lie at the height of a floor, but for landings and the one high run near the roof.
- None passes over a machine bay, and no leg stands in one or in its border.
- The route finder is tried by itself in a space with a pole in it, with 30 seeds.
- Every raised roof stands above the flat one; more chimneys asked for give more; both kinds of pier fit a Cross and make the plot grow.
- Each yard piece stands on a paved yard of its own beside a single building, or in the storage yards of an industrial zone without making it larger.
- Arc pylons, the ore railway and the coolant canal go right round the plot, with and without fine detail, and every way in stays clear and has a floor. A perimeter wall leaves them out.
- Every block of the canal's water has water or a solid block on each side and below it, so none spills. Pylons and arcs mirror from one end of a side to the other.
- The roof sign stands on the roof, has letters up to 5 high, and smaller ones for a long name.
- Randomize drops a part that finds no place and keeps the base. A locked one is kept as asked.
- Each setting is hidden where it does nothing. Randomize uses every choice of all seven, never on a castle, pyramid or tomb.

### Large sculptures
<!-- test: sculpting: a sculpture worked out on one side and mirrored is the one worked out whole -->
<!-- test: sculpting: in whole blocks every shape fits the ones beside it, so a surface has no gaps and no stray slopes -->
<!-- test: sculpting: a large ring in shallow slopes stays within a block and a half of the true curve -->
<!-- test: sculpting: the light along an accelerator ring lies on whole blocks and shares none with its raised edges, so there is no gap beside it -->
<!-- test: sculpting: the giga structures are sculpted in fine detail and in whole blocks, whichever was asked for first, within half of the tiles a base may have -->
<!-- check: The ${name} in whole blocks: in fine detail the base would have more than ${String(limit).replace(/\B(?=(\d{3})+$)/g, ',')} tiles. Raise "Most tiles" (Tiles) to have it all. -->
<!-- test: sculpting: slanted bars, trusses and joints are smooth, the same on all four sides, and as thick as asked -->
<!-- test: sculpting: the claws of a star of any size stand clear of its rings and plates, and a small one has curved claws in fine detail -->
<!-- test: sculpting: over a raised roof the collar of the captive star stands on a housing that reaches the roof all round -->
<!-- test: sculpting: the beam of the captive star is one stream from the star to its collector, through every kind of roof -->
<!-- test: sculpting: the arms of the star stand clear of a saw-tooth roof, or its slopes end against something solid -->
<!-- test: sculpting: a girder, a ram and a bolt run from the one end to the other -->
<!-- test: sculpting: on the largest bases the star keeps its shape, the rings run the length of the hall, and both keep their fine detail -->
<!-- test: sculpting: a giga structure with no room for its tiles, or left out by Amount, is the whole-block one with its slopes, and a note says so -->
- A sculpture that is the same on both sides is worked out for one and mirrored, and comes out block for block as if it were worked out whole.
- In whole blocks every slope and corner piece meets the one beside it along the same line, so a surface has no gaps and no stray slopes; a large ring of shallow slopes keeps within a block and a half of the true curve.
- A slanted bar, truss or joint has no gaps or steps where its blocks meet, runs its whole length, and comes out the same in all four corners.
- On halls of every size the arms of the captive star stay at least half a block clear of the ball, its plates and the ring that spins round it. On a small base they are curved, and the star and the accelerator rings are fine detail all over, with no slopes.
- With fine detail on, the captive star's beam is sculpted all the way from the star to the collector, with no plain blocks where it goes through a roof of any kind.
- Over a raised roof of any kind the collar round that beam stands on a housing that reaches the roof all round, so it never hangs in the air.
- Where an arm of the captive star stands on a saw-tooth roof, no slope of that roof shows an open end.
- The line of light along an accelerator ring lies on whole blocks and shares none with the edges beside it, so there is no gap next to it.
- The captive star and the accelerator rings take under 250,000 of the 500,000 tiles a base may have, and turning fine detail on and off again gives the same blocks.
- Arms, rams and lightning reach from the one end to the other.
- On the largest bases the captive star grows with the building and its claws stay in proportion, five or seven accelerator rings run along the hall, neither makes the base more than 152 high, and both still fit in fine detail.
- Where a giga structure's tiles don't fit, or Amount leaves them out, the proper whole-block version with slopes stands there, never a rough stand-in.

### Atrium
<!-- test: atrium through 3 floors (${s0}, then ${s1}): open well, railed galleries, reachable and lit -->
- The well is open from the ground floor up to a skylight.
- Every gallery edge is railed.
- Every room stays reachable and lit.

### Service floors
<!-- test: service floors (${style}, ${floors} floors, ${serviceH} high${basement ? ', basement' : ''}${own ? ', own plans' : ''}): sealed, lit, a hatch in, stairs through, the building's own wall outside -->
- Each crawl space is closed round its edge, clear to its set height, and lit.
- Its ladder reaches it.
- Its outside corners are cut at 45° in line with the walls.
- From outside it shows the building's own wall and corner pillars, with no light bars, never basement walls or lamps.
- The stairs still join every floor.

### Overhangs and pillars
<!-- test: ${style}: upper floors overhang by up to 3 and stand on pillars -->
<!-- test: pillars under cut outside corners carry the 45° cut down (seen in the overhang cases above) -->
<!-- test: support pillars get a plinth, a capital and sloped flares, in the pillar cap block -->
<!-- test: pillars stand at least half the spacing apart, and a base or capital is whole and wholly under the floor above, or absent -->
<!-- test: pillars: evenly spaced along each overhanging edge, mirrored wherever the floors mirror, no plinth half built -->
<!-- test: capitals meet the ceiling: a full block over every capital block, and a cut piece only under a matching cut -->

**Overhangs**
- No part reaches past the set overhang.
- No unsupported part is far from a pillar or the floor below.

**Where pillars stand**
- Pillars reach the ground and are full blocks (not round ArchitectureCraft pillars).
- They're evenly spaced along each overhanging wall, as near the set spacing as fits. There's one at each sharp corner and one each side of an opening.
- No two are closer than half the spacing, except a pillar and its own mirror twin.
- A pillar under a 45° cut corner moves up to 2 blocks in to where a whole base fits. If none fits, it stays as a plain column, cut to match the corner.

**Bases and capitals**
- Each is either whole and fully under the floor above, or left off. None is ever half built.
- No pillar or base block has air under it, and the base sits at the bottom of the pillar.
- Every capital block has a full ceiling block above it, or a matching slope (40 random setups).
- Bases and capitals only sit next to a pillar, and only use slopes when ArchitectureCraft is on.

**The reported plan** (mirrored, round rooms, overhang 6)
- Every pillar has a twin across both mirror lines.
- Every pillar has all 8 plinth blocks or none.
- The gaps along the long west side are within a block of their average, which is within a block of the spacing.

### Slopes and ArchitectureCraft shapes
<!-- test: slopes: chamfers lean into the wall, corners and roof edges are ArchitectureCraft shapes -->
<!-- test: roof edges never overhang: every shaped block stands only on solid parts of the block below it -->
<!-- test: cut outside corners are capped with a bevelled corner piece that meets both edge slopes face to face -->
<!-- test: shape geometry agrees with ArchitectureCraft's own models (generated acmodels.js) -->
<!-- test: sloped edges run on: almost no slope seams across styles, room shapes, floors, atriums and overhangs -->
<!-- test: a 45° room corner under a chamfered ceiling is capped by a bevelled inner corner that meets the chamfers -->
<!-- test: slope seams: a slope that stops short in the air, and two that meet at different angles, are found; flush ends are not -->
<!-- test: square room corners: the 45° column stops under a bevelled cap, never bare against the ceiling between corner pieces -->
<!-- test: cut outside corners: the 45° face runs flush through the floor slab between storeys and carries the wall stripes -->
<!-- test: service floors: the dark base lines above and below the crawl space run round the cut outside corners -->

**Shapes**
- The shape geometry matches ArchitectureCraft's own models.
- Ceiling chamfers are solid against the wall and open away from it.
- Corners and roof edges use the right shapes, facing the right way.
- Roof edges never overhang: every shape stands only on solid parts of the block below.

**Corners**
- Cut outside corners are capped by a bevelled piece that meets both edge slopes face to face.
- A 45° room corner under a chamfered ceiling is capped by a bevelled inner corner that meets the chamfers (checked on the reported build, round rooms on two floors).
- In square rooms, the 45° corner column always stops under a bevelled cap, never bare against the ceiling.
- On multi-storey buildings, the cut corner runs flush through the floor slab, carrying the wall's skirting, trim and stripes round it.
- With service floors, the dark base lines run round the cut corners too.

**Seams**
- Across 20 varied builds, at least 85% have no seam, and there's at most one per build on average.
- The seam finder spots a slope that stops in mid-air and two that meet at different angles. A flush end against a full block doesn't count.

<!-- test: angled room corners (random bases): the skirting, accent bands and trim of the walls run on through the corner slopes, inside as outside -->
- Twelve random bases with accent bands and angled room corners, each stripe in a block of its own.
- Wherever the walls on both sides of an upright corner cut (an angled room corner inside, or a 45° outside corner) carry the same stripe, the cut is made of that stripe, so skirting, accent bands and trim run round the corner without a break.

### Floor designs and lights
<!-- test: floor designs: every design is mirrored about the middle of the room both ways, and its lights are an even grid -->
<!-- test: final floor pass: room lights only on the room's even grid; a ceiling light of the room below that falls elsewhere is hidden as a glowbrushed block of the design; the floors stay lit -->
<!-- test: auto lights hide in the floor: a dark spot is fixed by glowbrushing the floor block there, not by a light block -->
<!-- test: a floor design picked for one room in the Rooms list reaches the build -->
<!-- test: a room's own floor design overrides the building's -->
<!-- test: machine pads: every pad is the size asked (one more only on the middle of an even side), framed by a one-block border, with walkways of 3 between pads and 2 at the walls; mirrored -->
<!-- test: machine pads in the build (random bases): pads square and framed, never against a wall or under a light, bigger with later progress, mirrored plans stay mirrored -->
<!-- test: districts: auto-lighting outdoors leaves no light block on the ground, even on grass paths and gravel; each light is a glowbrushed ground block -->
<!-- test: districts without light poles: no poles; the paving at each pole spot is glowbrushed instead, and with auto-lighting nothing outside is dark or a light block -->
<!-- test: no light sources (random bases): no block gives light or glows, nothing is lit, the names say plain blocks, dark spots are not a problem, and the build keeps its shape but for light poles -->
<!-- test: wall light bars (random bases): on every straight wall panel the bars are spread evenly, mirrored about its middle and at most the light spacing apart -->
<!-- test: glowpainted dome lights: glowbrushed ceiling blocks on the inside of each dome, facing the room, and much brighter domes; none with the option off -->

**Designs**
- At least 20 designs, each using only the room's floor, second-tone and accent blocks.
- All mirror about the room's middle both ways, in odd and even rooms. The exceptions are the repeating ones: fine checkerboard, dots, chevrons, brick bond, spiral and checker band.
- "Mixed" gives each room its own design, the same every time for a seed.
- A design picked for one room applies to that room only.

**Machine pads**
- For every pad size and room widths from 5 to 70: each pad is exactly the size asked, framed by a one-block border, with walkways at least 3 wide between pads and at least 2 at the walls. Only a single pad on the middle of an even-width room on the plan's mirror line is one block wider.
- The pads mirror about the room's middle. An even room off the mirror line keeps its spare row on the side towards the middle of the plot, so the room's mirror twin matches it.
- A size that doesn't fit gives the accent border design instead. Auto picks the size for the stage of My progress (7 with none set), and a size picked by hand wins.
- On ten random bases built at LV and at ZPM: every pad is square, framed, inside its room, with clear floor round it and no light on it. Pads are bigger at ZPM, and mirrored plans keep their pads mirrored.
- Machine outlines, on five random bases at LV, EV, LuV, HV and with no progress set: each machine stands on a pad, fits within it and within the clear height above it, is no later than My progress, and stands only in empty space. The build is unchanged, and the schematic is the same with outlines on.
<!-- test: machine outlines: each fits its pad and headroom, is no later than My progress, stands in the air, and is never exported -->

**Room lights**
- Lights sit on an even grid centred on the room: lines mirrored, at most one spacing apart, outer lines at most half a step from the walls.
- An even-sized room gets mirrored pairs, never a doubled middle line.
- After the final floor pass, visible lights are only on the grid. A ceiling light of the room below that must stay elsewhere is glowbrushed into the design instead.
- No floor is dark afterwards.

**Wall light bars** (20 random bases)
- Each straight panel of wall, from corner pillar or door frame to the next, gets its own bars: mirrored about the panel's middle, at most one light spacing apart, the end bars about half a step in from the ends.
- Window columns sit between the bars, at least 2 blocks from each bar and from the panel's ends.

**Auto-lighting**
<!-- test: auto-lighting has no low cap: large bases that need hundreds of lights (a ring, a warehouse, a castle) end with no dark spot -->
<!-- test: auto-lighting outdoors starts from a grid: open ground gets lights on a diagonal grid counted from the plot's nearest edges, so a mirrored plan gets mirrored ones -->
<!-- test: auto-lighting lights roofs and terraces: every roof spot ends lit by glowbrushed roof blocks, some on the grid, parapets and merlons too, mirrored on a mirrored plan -->
- Large bases (a 144×144 ring of 3 floors, a 136×144 warehouse, a 144×144 castle) end with no dark spot, though at least one needs more than 400 lights (the old limit).
- Outdoors, open ground first gets lights on a diagonal grid 12 apart, counted from the plot's nearest edges, so the grid is the same seen from either side (a mirrored plan gets mirrored lights). Most outdoor auto-lights on a big castle sit on the grid.
- A dark spot on a stair step (which can't take a light) is lit from the nearest floor block within 3 that can.
- Roofs and terraces (*a spine with no parapet, a stepped campus grid of 3 floors, a cross with battlements and parapet lamps, a castle, a grid mirrored both ways and a spine mirrored one way; no ceiling lights*): each has dark roof before auto-lighting, and after it every roof spot (the top of a full block over the building, not glass or a slope; the tops of parapets, merlons and bartizans too) is at light 8 or more, and dark roof spots fall to under 5% in all. Each roof light is the roof block itself, or the parapet's, glowbrushed; some sit on the 12-apart grid. On a mirrored plan every roof light has its mirror image where the roof there is the same. The bases pass the in-app checks, and light is worked out for the two layers of air above the top block.
- Indoors, a dark spot is fixed by glowbrushing the floor block, never by adding a light block.
- Outdoors in districts, no light block is placed on the ground. A grass path that can't be glowbrushed takes the commonest neighbour that can, or the nearest paving within 3 blocks.
- With "Light poles in districts" off, there are no poles. The paving where each pole would have stood is glowbrushed instead, and nothing outside is dark.

**No light sources** (16 random bases; a theme with glowing bars, a glowstone lamp on each pole, even glowstone walls)
- No block in the build gives light or glows, and nothing anywhere is lit.
- No block is still named "Glowing" in the materials list.
- Every block is filled just as with lights on, except light poles, which aren't built.
- Dark spots don't count as a problem.

**Domes**
- With "Glowpainted lights in domes" on, each dome has glowbrushed blocks on an even lattice facing the room. The air under it is clearly brighter (more than 1.5 light on average).
- With it off, there are none.

### Carved shapes
<!-- test: carved shapes: off by default, and nothing is cut while ArchitectureCraft slopes are off -->
<!-- test: carved shapes: random bases have no dark spot with them, and no seam that was not there -->
<!-- test: carved shapes: every arch stands against its wall and leaves each column of the doorway 2 blocks clear or more -->
<!-- test: carved shapes: a round column has a base at its foot, a capital under what it carries, and only shaft between -->
<!-- test: carved shapes: the band and the arches are mirrored on a base mirrored both ways -->
<!-- test: carved shapes: their models turn the way the game turns them, with the solid side where the wall is -->
<!-- test: carved shapes: four turns give the build back, and the schematic names each shape -->
- Arches, round columns and the carved band are off at first, and only there while ArchitectureCraft slopes are on.
- On random bases they leave no dark spot, and no broken slope that wasn't there without them.
- An arch only stands in a doorway, under a whole block, its solid side on the wall. Every column of the way through keeps 2 blocks clear or more.
- A round column has a base on solid ground, then only shaft (or its lamp), then a capital with something on it.
- On a mirrored base the band and the arches are mirrored too. Four quarter turns give every piece back.
- Each piece's faces look outwards, and the schematic holds its shape number.

### Carved detail
*Room signs, floor borders, window frames, carved pillars, wall panels, patterns in the accent bands, crests over doorways, skirting lines, thin railings and roof vents.*

<!-- test: tech patterns: how much of the walls they take: plain wall is left between designs, one on a wall takes the least, and small walls still get one -->
<!-- test: tech patterns: on a wall between two rooms each side keeps its own room's colours, no panel lies behind a wall lantern, and floor lines have no lone corners -->
<!-- test: roof vents: few, and only over rooms: none on a corridor, a crossing, a courtyard or a dome -->
<!-- test: loading bars: how full one is varies from place to place, and is the same for its mirror image -->
<!-- test: carved detail: roof units are whole, 3 blocks or more each way, few to a roof and well apart, and mirrored with the plan -->
<!-- test: tech patterns: every design is drawn at every size, the same from left and right or turned round, and keeps clear of its edges -->
<!-- test: tech patterns: on a base mirrored both ways they are mirrored too -->
<!-- test: carved detail: pillars in a corner cut off in steps are left plain but for the middle step in a room, and tech strips stay off the outside walls -->
<!-- test: showpieces: every medallion is the same from all four sides and fills its circle, and no two are alike -->
<!-- test: showpieces: medallions lie in the middle of a room, whole, and the lights they cover still light the floor -->
<!-- test: showpieces: screens turned the other way round are mirrored, and those for the middle of a wall are the same both ways -->
<!-- test: showpieces: the floor map shows the rooms where they are, turned the way you look, and the arrows in the list point to them -->
<!-- test: showpieces: small buildings get no floor map of their own -->
<!-- test: showpieces: layouts with roads, paths or open yards have map signs outside, spaced out, off the roads and clear of the doors -->
<!-- test: standing pieces: every figure stands on its foot, inside 3 by 3 blocks and 4 high, and suits its theme -->
<!-- test: centrepieces: every piece in every look keeps to 5,000 tiles at 3 blocks across and 300 in one block, and none are the same twice -->
<!-- test: centrepieces: to suit the theme, a mix, a piece by name and a room's own choice -->
<!-- test: views: no tile is painted over by one behind it -->
<!-- test: centrepieces: their lights shine and take the room's colour, without lights they are plain, and their glass has no edge -->
<!-- test: glass tiles: what is behind the glass shows, a pane has no seams between blocks, and no theme has streaked windows -->
<!-- test: standing pieces: a centrepiece stands in the middle of its room with a clear way round, a desk against a wall and clear of doors -->
<!-- test: standing pieces: a statue looks at its room's main doorway, the first you come to from outside, and planets are turned different ways -->
<!-- test: standing pieces: banners and chains hang from the ceiling, three blocks or more above the floor -->
<!-- test: standing pieces: desks, banners and chains suit the theme, and only some rooms have a desk -->
<!-- test: stained glass: every design fits every window, the same on both halves, in colours there are blocks for -->
<!-- test: stained glass: it fills the outside windows, one picture over each, and mirrored windows match -->
<!-- test: standing pieces: worn stone only cuts into walls, more of them on Many, and stays the same on both halves of a mirrored plan -->
<!-- test: lettering: every letter, digit and mark can be told from the others at every height, plain and with serifs -->
<!-- test: lettering: letters stay open: each closes round as many gaps as it should at every height signs use -->
<!-- test: lettering: nothing on a sign touches its name, and the name keeps clear of the board's edge and cut corners -->
<!-- test: lettering: a list never cuts a name inside a word, and has a second column only where the names in both fit whole -->
<!-- test: lettering: names on signs never take glowstone or a lantern, which breaks their letters up -->
<!-- test: showpieces: the building sign spells the base's name over the ways in, larger when it is short, and a district has it only near its middle -->
<!-- test: showpieces: hieroglyphs fill a panel's height, those of one half facing the other's, and never glow -->
<!-- check: Fine detail went past ${String(limit).replace(/\B(?=(\d{3})+$)/g, ',')} tiles, so these were left out: ${out.join(', ')}. Raise "Most tiles" or lower "Amount" (Tiles). -->
<!-- check: Fine detail is made of about ${String(Math.round(tiles / 1000)).replace(/\B(?=(\d{3})+$)/g, ',')},000 tiles, which may slow the game down near the base. Lower "Amount", or turn off some of the patterns, panels or signs (Tiles). -->
<!-- test: tech patterns: their lines give light or not as asked, and a very heavy base gets a warning -->
<!-- test: carved detail: off by default, and nothing is carved while Fine detail is off -->
<!-- test: carved detail: tiles stay inside their block without overlapping, walls keep a solid core, and only railings, vents and map signs are more than a cut (random bases) -->
<!-- test: carved detail: no floor turns dark and no slope seam is added, borders and tight corners included (random bases) -->
<!-- test: carved detail: a room sign spells the room's name, from left to right, on every side of a wall -->
<!-- test: carved detail: a floor border runs along every wall of a room, in one colour, and never in a doorway or corridor -->
<!-- test: carved detail: four turns give the build back, letters and all -->
<!-- test: carved detail: Amount and the limit leave out whole kinds, wall details before the signs -->
<!-- test: features: every kind is redone somewhere, each in the blocks it stood in, with no floor darker and no slope seam more -->
<!-- test: features: lamps, niches and the sarcophagus still give light, streets stay full blocks, and past the limit the plain blocks are back -->
<!-- test: railings: along a flight or a spiral they follow the steps, with none of the old blocks left beside them, and every floor stays lit -->
<!-- test: plants: every kind grows somewhere, only where there was air, clear of the ways through, and no floor is darker -->
- All of it is off at first, hidden while Fine detail is off, and changes nothing then.
- No tile leaves its block or overlaps another, and the middle of each wall and pillar stays solid. Floor borders are level with the floor. No open space is filled, except by the vents on the roofs, and nothing is taken away.
- No floor turns dark and no slope seam is added. Where a fence shuts a strip of floor border off from other floors, the border gives way to a light.
- Every sign is read back pixel by pixel from the front: it spells its room's name, left to right, and follows a renamed room. Names too long for 3 blocks are cut short.
- Every tech design is drawn at each size it can take, from 1 to 8 blocks wide: never empty, and no two alike. Most are the same from left and right; those that run one way turn round exactly. On a mirrored base the patterns mirror too.
- Pillar carving leaves corners that are cut off at an angle plain, but for the middle step inside a room, and tech strips stay off the outside walls.
- Floor medallions are the same from all four sides and lie whole in the middle of their room. A floor light one covers gives way to a lamp under it, and no floor turns dark.
- Screens match on mirrored rooms, and those in the middle of a wall are the same from left and right.
- Small buildings, as the tombs of a necropolis or the houses of a city, have no floor map each. Map signs stand outside instead, at crossroads and turns: on posts, off the roads and paths, clear of the doors and well apart.
- Stained glass: every design is drawn for windows from 1 by 1 to 4 wide or 10 tall, the same on both halves, no more than half of it lead, with clear glass left unless it is in full colour. It fills just the windows that would have frames, a mirrored plan's windows match, no block has more than 120 tiles, and every colour is a block of the pack. The glass is only the kinds with no edge or streaks, and its colours are saved as LittleTiles' own dyed tiles.
- **Pieces that work** (doors, chairs, beds, ladders): off at first, with a design for every theme. Read as LittleTiles reads them, every tile finds its piece and every piece its tiles, turned bases too. Each door has room to open one way at least, and its hinge is in a block that has some of the door in it, open or shut (LittleTiles loses the door otherwise). Seats are at the height of a seat, beds are two blocks long, and a ladder's front is where a climber touches it. Outside doors and inside doors together are every door.
- Standing pieces: every statue stands on its foot and fits its place. A centrepiece is in the middle of its room with a clear way round it, desks stand against a wall and clear of the doors, and banners and chains hang from the ceiling, three blocks or more above the floor. Fewer than half of a plan's rooms have a desk, no two next to each other; only modern themes have displays on them; and every theme has at least three signs for its banners and three ends for its chains, all different and drawn alike on both sides.
- No centrepiece takes more than 5,000 tiles at 3 blocks across, or 300 in one block. Every theme has at least four to choose from and every mix two, a room called "Server room" gets the racks, and a single room can have its own piece or none.
- The small lights of centrepieces shine, in the colour nearest the room's, and are plain blocks when lights are off. The pieces have glass with no edge or streaks, a kind that gives no light when lights are off. The pond of the great lotus has none of the glass that shows lines either. Clear glass in window frames is the one with no edge; coloured glass stays as it is. The paints for large surfaces are all concrete, dyed where it has no such colour, as sandstone and copper show a line at every block.
- In the 3D view a tile is never painted over by one that is behind it.
- Street lamps, fountains, obelisks, statues, battlements, the portcullis, the drawbridge, niches, the sarcophagus and glass roofs in tiles stand in the blocks they stood in as plain ones; only a fountain's bowls and a chain's links reach into air beside them. Lamps, niches and statues still give light, no floor turns darker, and streets stay level. Past the tile limit the plain blocks are back.
- The views show what is behind glass tiles, without seams between the blocks of a pane. No theme's windows are the glass with the white streaks.
- A statue looks at its room's main doorway: the one you come to first from outside. Planets have no front, so each is turned and tipped its own way.
- Letters on signs can be told apart at every height, plain and with serifs, and none fills in or closes up. Nothing on a sign touches its name, and the name keeps clear of the board's edge and cut corners.
- A list of rooms or buildings never cuts a name inside a word, and signs are never written in glowstone or lanterns, whose pattern breaks letters up.
- Worn stone only cuts into walls, and is the same on both halves of a mirrored plan.
- The floor map is turned the way you look at it: a room to your right is on its right, and one ahead of you is higher up.
- The building sign spells the base's name. A district has it only over the ways in nearest its middle.
- Hieroglyphs fill their panel and never glow.
- With **Light up the tech patterns** off, or No light sources, no pattern gives light.
- A base with more than 500,000 tiles (with no limit, or a higher one) gets a warning that it may slow the game down.
- **How much of the walls:** "Spread out" takes less than three quarters of the blocks that "The whole wall" does, and "One on each wall" fewer still, but never none.
- A wall between two rooms has each side in its own room's colours. With the whole wall filled, panels make way for wall lanterns. A floor line is never a lone corner between floor lights.
- Roof vents are whole units, 3 to 6 blocks wide, no more than 4 to a roof, apart from each other, and mirrored on a mirrored base. Tombs and necropolises have none.
- Four turns give back the original.
- Past **Most tiles**, whole kinds are left out, skirting lines first and room signs last.
- Plants, in nine bases of different themes: every kind grows somewhere, each only where there was air, pool plants over water, none in a doorway, none of more than 300 tiles in a block, no floor darker, and past the limit none are left.

### Fine detail
*Five random bases with neon trim and wall light bars; one ring mirrored both ways.*
- The quick way of cutting a painted block into boxes gives the same boxes, in the same order, as the plain way it replaced.
<!-- test: fine detail: the boxes of a painted block are the ones the plain way of finding them gives -->
- With **No light sources at all** on and every detail on, nothing gives light in any theme, also where the theme's light bars are lanterns, magma or froglights (a small random base of each theme).
<!-- test: fine detail: off by default, and while it is off its styles change nothing (random bases) -->
<!-- test: fine detail: LittleTiles lines are cut into the walls: boxes that never overlap, a solid core, and nothing outside the block -->
<!-- test: fine detail: thin lines stand where the full blocks did, and open space, doorways and what hangs on a wall stay as they were -->
<!-- test: fine detail: the schematic holds each block's tiles as LittleTiles saves them, read back box for box -->
<!-- test: fine detail: a turned build turns every line with its wall, still exports, and four turns give it back -->
<!-- test: fine detail: thin lights light the base as full blocks do, and no light sources leaves none lit -->
<!-- test: fine detail: with no light sources nothing gives light, in every theme with every detail on (random bases) -->
<!-- test: fine detail: on a base mirrored both ways the lines are mirrored too -->
<!-- test: fine detail: materials count the blocks tiles are cut from by their volume, not the mods' own blocks -->
<!-- test: fine detail: the trim line goes on round corner pillars and across angled corners, in slanted tiles that fill the slope exactly -->
<!-- test: fine detail: a slim light bar is cut into the wall's skirting and accent stripes, which run right up to its frame -->
<!-- test: fine detail: lines that meet in an inside corner join up, with nothing of the wall between them -->
<!-- test: fine detail: the added lights keep doorways, walkways and floors clear, and every tile inside its block -->
<!-- test: fine detail: the added lights are mirrored on a base mirrored both ways -->
<!-- test: fine detail: a plan saved with a limit in blocks gets the one in tiles that goes with it -->
<!-- test: fine detail: Amount and the tile limit leave out whole kinds of light, and full blocks stay where a line is left out -->
<!-- test: fine detail: its settings have a tab of their own, and are hidden while it is off -->
<!-- test: fine detail: slanted tiles are saved as LittleTiles' deformed boxes, whose corners give back their outline -->
<!-- test: fine detail: framed ceiling lights take the place of the ceiling's light blocks, and light as much -->
<!-- test: fine detail: window and roof edge lines show only outdoors, over each window and along the open edge -->
<!-- test: fine detail: a painted block comes out as few boxes with the same shape, and the views draw only the faces that can be seen -->
- It is off by default. While it is off, or set to full blocks, the schematic is byte for byte the same.
- LittleTiles: no box overlaps another or leaves its block, the middle half of each wall block stays solid, at most an eighth is cut away, and there are at most 40 boxes in a block.
- A thin trim line or light bar only takes the place of a glowing block, or carries the trim line round a corner. No block appears or disappears, and no ladder hangs on tiles.
- Every tile entity in the schematic is read back and compared box for box. The commands export carries the same data.
- Turned bases keep each line on its wall, and four turns give back the original.
- In every theme, both the trim and the bars get their lines, and each gives light 15.
- No floor is dark. With thin lines alone, auto-lighting adds as many floor lights as with full blocks, give or take 3; with the other details too, never more than 3 above. With No light sources, nothing gives light.
- On a mirrored base the lines mirror too.
- Where two lines meet in an inside corner, such as round a stepped gallery, they join without a gap or a step.
- The added lights (round openings, coves, floor lines, ceiling slots, pillars, stairs, lanterns) stay inside their block and leave no dark spots. Lanterns hang only in empty space, 2 blocks or more clear above the floor. Floor lines and ceiling slots are level on top. Lit steps keep the shape of a stair.
- On a mirrored base the added lights mirror too, apart from the stairs, which stand on one side.
- **Amount** puts in no more detail at Focal points than at Rooms and fronts, nor more there than Everywhere, and full glowing blocks stay where lines are left out.
- A plan saved with the old limit in blocks gets the limit in tiles that goes with it: 20,000 blocks become 500,000 tiles.
- Past **Most tiles**, whole kinds of light are left out, with a warning that names them. A kind that is there is there in full.
- The settings are in a tab of their own, and hidden while Fine detail is off.
- Where a slim bar crosses the skirting or an accent stripe, its block is the stripe's own, right up to the bar's frame, and the frame goes on through the stripe.
- Across an angled corner the tiles fill exactly the space of the slope they stand in for, never overlap, and give light 15.
- A slanted tile's eight corners span its box, as LittleTiles needs, and give back its outline.
- A framed ceiling light takes the place of a light block, over open space, and is level on top. It has at most 12 boxes, or 20 with slats.
- Window lines sit right over a window, and window and roof edge lines are cut only on sides with open air in front.
- The materials list adds up each block's share by volume and rounds up.
- Twenty randomly painted blocks come back from their boxes unchanged. The free view leaves out faces between boxes and faces against a full block.

### Lights and signs
<!-- test: lit stair edges: on spiral stairs, a tomb's way back and a pyramid's front stair, and none with the setting off -->
<!-- test: ceiling lights two blocks long: the light's block and half of each beside it, level with the ceiling and as many as the framed ones -->
<!-- test: line colours: thin lines and slim bars take the colours chosen, full blocks and every other setting stay as they were -->
<!-- test: names on the buildings: over their doors, outside, level with the wall, and none on a base of one building -->
<!-- test: direction signs: whole boards hung over corridors under the ceiling, 3 blocks or more to walk under, mirrored on a mirrored plan -->
<!-- test: lights and signs: random bases with all of it on have no problem they did not have without -->
*A tower, a tomb, a pyramid, a ring, a grid, a town and factory halls, and random bases.*
- **Lit stair edges** go on spiral stairs, a tomb's way back and a pyramid's front stair as well as straight stairs. Each stands where a stair block stood, and none are made with the setting off.
- A ceiling light **two blocks long** takes the light's block and half of each beside it. It is open below, and there is one for each framed light that has room.
- **Line colours** change only the colour: no other block moves. With No light sources on, the colours stay and give no light.
- **Names on the buildings** are over a building's outside doors, and a base of one building gets none.
- **Direction signs** hang only in corridors, at least 3 blocks clear of the floor, held up by the ceiling, with nothing under them. On a mirrored plan they are mirrored. Checked with ceilings 4, 6 and 14 high.
- Random bases with all of it on have no problem they did not have without.

### Windows and arches
<!-- test: windows inside: glass only in walls between the two kinds of space chosen, open on both sides, clear of doorways, and none when off -->
<!-- test: windows inside: mirrored on a mirrored plan, and with frames and stained glass like the outside ones -->
<!-- test: window frames: courtyard windows have them too, and round and traceried heads close the corners and leave glass below -->
<!-- test: ribs across corridors: from wall to wall under the ceiling, 3 blocks clear in the middle, mirrored, in every style -->
<!-- test: arches: every size is the same from both ends, joins up from block to block and is open in the middle -->
<!-- test: arches between pillars: in pillared tomb halls and under floors on pillars, each held at both ends -->
<!-- test: stained glass floors: level with the floor, the same from all four sides, lit from below unless lights are off -->
<!-- test: windows and arches: random bases with all of it on have no problem they did not have without -->
*Ring, grid and spine plans, a tomb, a base on pillars, and random bases.*
- **Windows inside** are only in walls between the kinds of space chosen, open on both sides, at least 5 blocks from a doorway along the wall, and never in a vault or treasury. Tombs and pyramids get none. On a mirrored plan they are mirrored. With frames or stained glass on, they have them too.
- **Window frames** also go on courtyard windows. Round and traceried heads leave less glass at the top of a window than below it.
- **Ribs** stand only in corridors, meet the ceiling, leave at least 3 blocks to walk under, and are mirrored on a mirrored plan. Checked with sloped and square ceilings, high and low.
- **Arches** of every style and size are the same from both ends, have no gap above stone, and are open in the middle. Between pillars they stand only where it was empty, and hang from something.
- **Stained glass floors** fill the block to the top, look the same from all four sides, and give no light when lights are off.
- Random bases with all of it on have no problem they did not have without, but for the note about many tiles.

### Patterns
<!-- test: your own pattern: its code holds every ink, a short code still reads, and anything else gives the first drawing -->
<!-- test: your own pattern: the mod gets the grid and its inks with the setting, and can give it back as a grid -->
<!-- test: your own pattern: every colour of it is in the floor border, the medallions, the panels, the bands, the ceiling and the outside -->
<!-- test: your own patterns: each detail shows its own drawing and no other -->
<!-- test: your own patterns: a plan from when all details shared one drawing opens with it in all of them, from its link too -->
<!-- test: ceiling patterns: in the ceilings of rooms only, open below, closed above, mirrored, and off at first -->
<!-- test: patterns along the outside: one row, on outer walls only, level with them, mirrored, and taking the place of the lines over the windows -->
<!-- test: colour of the patterns: the plates and strands take it, and the lines that glow keep their room's -->
<!-- test: gradient blends: waves and patches use every step, change only blocks, and stay mirrored -->
<!-- test: patterns: random bases with all of it on have no problem they did not have without -->
*Drawings made at random, a ring base with each pattern in turn, and random bases.*
- **Your own pattern** comes back from its code exactly, with all 32 inks. A drawing with every ink in it puts nearly all of its 29 colours into each place it can go (20 in wall panels, which cut some of it off). A code that makes no sense gives the first drawing. The mod gets the same grid and inks as the page.
- **Each detail's own drawing:** with a different colour drawn for each of the six details, each shows its own and none of the others'. A detail's grid shows only while it is set to your own pattern.
- **Plans with one shared drawing**, from before, open with that drawing in all six details, from a share link too, and the mod does not take them for plans of a newer planner. A new link keeps the six apart.
- **Ceiling patterns** are only in rooms, never corridors, with nothing below them and 13 sixteenths of the block whole above. They are mirrored on a mirrored plan.
- **Patterns along the outside** make one row, only on outer walls and level with them, at both amounts, and mirrored on a mirrored plan.
- **Colour of the patterns** shows in all of them, and lines that glow stay as they were.
- **Waves and Patches** use every step, change only which block it is, come out the same each time, and are mirrored on a mirrored plan.
- Random bases with all of it on have no problem they did not have without, but for the note about many tiles.

### Themes
<!-- test: themes: every block of every theme is in the pack catalogue, and every solid one has a real texture, none is mossy but in Jungle temple; the classic and magical themes are there -->
- Every theme sets a block for every part (Tower roofs and Worn blocks may be left unset), and every block is in the pack.
- Every solid block shows its real texture. Glass and partial blocks such as fences are exempt.
- No theme uses a mossy block, except the Jungle temple.
- The classic themes (Timber hall, Stone keep, Nether fortress, End city) and the magical ones (Arcane sanctum, Alchemist's tower, Brass observatory, Tidecaller) are there. Stone and quartz, and Reactor, are gone.

<!-- test: themes: PLAN_KEYS names every setting the planner stores in a plan -->
- The list of every setting a plan can hold names each one the planner's code stores in a plan. The in-game mod uses that list to tell a plan made with a newer planner.

### Block tiers
<!-- test: block tiers: every block has a tier from Stone Age to UHV+ and a valid note -->
- Every block in the list has a progression tier, Stone Age to UHV+, and its note (how it's made) is one in the list.
- Fewer than 100 building blocks are new at UHV+, which is why the tiers after UV are one.

<!-- test: block tiers: well-known blocks get the expected tier -->
- Stone, cobblestone and concrete are Stone Age; glass (alloy smelter) and netherrack are Steam; purpur (the End) is EV; the fusion machine casing is UV and the infinity coil UHV+.
- Oak logs, planks and stripped logs (an axe on a log) are Stone Age; Barnarda C logs and their planks are UHV+ (planks take their own log, not any log).

<!-- test: my progress: the colour finder, gradients and palettes keep to blocks the player can make; none set, every block counts -->
- With no progress set, blocks of every stage are found.
- At Stone Age, Steam and LV in turn, the colour finder, a white-to-black gradient and a palette from one colour use only blocks of that stage or earlier.

<!-- test: adapt to my tier: a stand-in is a block the player can make, of the same kind and close in colour -->
- At Steam, purpur, purpur stairs, the fusion machine casing and the infinity coil each get a stand-in the player can make, of the same kind (stairs stay stairs).

### Colour finder and gradients
<!-- test: colour finder: hex to OKLab and back, nearest blocks closest first, exact colour first -->
- A colour turned into OKLab and back gives the same hex code.
- Searching by colour lists the closest blocks first, and an exact match comes first.
- The default filters hold: no partial blocks, no glass and no lights in the results.

<!-- test: gradient maker: the stops stay at the ends, steps are all different and run evenly from one colour to the other -->
- Tested white to black concrete and red to yellow concrete, each at 3, 6 and 10 steps.
- The chosen start and end blocks stay at the two ends.
- A block repeats only right beside itself: a step with no close block widens its neighbour's band, and the gradient never jumps back.
- Every step between is close to its own colour on the line from start to end.

<!-- test: ceiling gradients follow the rooms under them, not the floor above -->
<!-- test: gradients in the build (random bases): every part gets its steps, the shape never changes, bands rise steadily, mirrored plans stay mirrored, and no gradients changes nothing -->
- Eight random bases, half of them mirrored, with a gradient on every part. Bands, dither and noise are used in turn.
- Every wall, floor and ceiling gradient puts its steps in the build.
- The build keeps exactly the same shape. Only each part's own plain blocks change, plus sloped shapes beside a wall or tower gradient, which keep their shape and direction; stripes, lights and trim stay. Floor and ceiling gradients never change shapes.
- A mirrored plan stays mirrored: at most 16 cells disagree beyond those the plain build already has.
- A ceiling gradient follows the rooms under the ceiling: floor by floor each floor's ceilings take its own step, and out from the middle it starts at the middle of the room below.
- With no gradients set, the build is the same as before.
- With bands running up the whole build, going up any wall the step never goes back.
- The step picker uses every step. Dither and noise only mix neighbouring steps.

<!-- test: palette generator: a block for every part from one colour, in the scheme's hues, details stepping the right way, picks by hand kept -->
- Six start colours (white, teal, brown, near black, purple, red), each with all four schemes.
- Every part gets a block that passes the filters. Stairs always come from the stair blocks.
- The same choices give the same palette every time.
- Details such as door frames and the basement floor are darker than the walls on pale walls, and lighter on dark ones.
- The accent stands out from the walls. With the complementary scheme, its hue is opposite the walls'.
- A block picked by hand stays, and only the parts asked for are chosen.
- **Try other blocks** stays close to each part's colour.
- A gradient's end block is another block, clearly lighter or darker than its start.

<!-- test: gradients and slopes (random bases): no slope beside a wall or tower gradient is left in the old block, and each takes the step for its own height -->
- Twelve random bases, some mirrored and some with towers, with a wall and a tower-wall gradient.
- Every sloped shape touching a gradient block (edges and corners included) is a gradient block too, so no strips of the old colour are left along roof edges, chamfers or corners. Glowing trim and lights keep their blocks.
- With bands running up, the slopes follow the same rising steps as the wall beside them.

<!-- test: wall gradient over the whole outside (random bases): the outside base, skirting and pillars join the walls, one run from ground to roof, shapes kept, mirrored plans stay mirrored -->
- Ten random bases with 2 to 4 floors, half of them mirrored, with an 8-step wall gradient over the whole outside.
- The build keeps exactly the same shape.
- Only wall, base, skirting and pillar blocks change, plain or sloped, and sloped ones keep their shape. Base, skirting and pillar blocks change only where they face the outside, never inside or along a courtyard.
- Going up any column of the build the step never goes back, and the run uses every step from first to last.
- Where every floor's plan is mirrored, the outside stays mirrored: at most 16 cells disagree beyond those the plain build already has.

### Randomizer
<!-- test: randomizer: every pick stays in range, and the app finds a usable base within its 15 tries -->
<!-- test: randomizer keeps locked settings, and fits the other picks around them -->
<!-- test: randomizer picks a room shape per floor, kept when the room shape is locked; each floor is built with its own -->
<!-- test: usability check catches bad bases: too many rooms for the footprint, and a build above the world -->
<!-- test: "Allow slope seams": the randomizer can tell the slope seam warning from every other problem -->
<!-- test: randomizer: about one base in five gets odd room sizes, picked from the seed so every other pick stays the same; a locked setting is kept -->
<!-- test: Randomize picks pyramids, tombs and necropolises about as often as each other style; mirrored bases get no tombs -->
<!-- test: Randomize: pyramid and tomb options vary on their own styles, keep the defaults on others, and locks hold -->
<!-- test: Randomize: the pyramid features for any layout come up now and then, only where they can stand -->
<!-- test: Randomize gives a usable pyramid, tomb or necropolis when the style is locked, some in their own themes -->
<!-- test: Randomize: the factory themes come up on other bases than tombs and pyramids, and change nothing else about any base but the factory parts that suit them -->
- Every pick stays in range, and a usable base is found within 15 tries.
<!-- test: the Rooms list offers no room sizes on pyramids, tombs and necropolises, which keep their own -->
<!-- test: machine pads in L-shaped rooms keep the walkway clear of the inner corner -->
- Pyramids, tombs and necropolises keep their own room sizes, so the Rooms list has no size boxes for them; other styles have them as before.
- On pyramids with L-shaped chambers, at three stages of progress, every machine pad has its border and a walkway 2 wide of plain floor all round it.
- Over 6,000 random bases, pyramids, tombs and necropolises each come up about as often as any other style. Mirrored bases never get a tomb.
- Their options vary on their own styles and stay at the defaults on every other; none gets service floors, overhangs, massing, machicolations or a pyramid roof. A necropolis's plot is at least 104 × 120. Locked settings are kept.
- About one other base in twelve takes a factory theme, never a pyramid or a tomb. Nothing else about any base changes with them.
- Each pyramid feature for any layout comes up now and then: the panelled wall only with a perimeter wall, crypt levels never on a tomb or with a hidden chamber, a talud-tablero never with a talus or on a castle.
- With the style locked to each of the three, Randomize finds a usable base every time, some of them in the Desert tomb theme.
- Locked settings are kept, and the other picks fit around them.
- Each floor gets its own room shape unless the room shape is locked.
- The usability check rejects bad bases, such as too many rooms for the footprint, or a build above the height limit.
- "Allow slope seams" lets only slope seams through, never any other problem.
- About one base in five gets Odd room sizes. It's picked from the seed, so every other pick is the same as without it, and a locked setting is kept.

### Chunk count
<!-- test: chunk count: footprint span and chunks holding blocks, at any placement -->
- The chunks shown beside the footprint are the ones it spans at the chosen placement, including across borders and at negative coordinates.
- The chunk total counts only chunks that hold at least one block.

### Free view
<!-- test: free view: only faces that can be seen are drawn, the cut is kept, glass is drawn apart and nothing is left out -->
- Only visible faces are drawn. One block gives 6 faces; a 2×2×2 cube gives only its 24 outer faces.
- A height cut leaves out everything above it and opens the tops of the blocks below.
- Glass is drawn last, with blending, and a solid block next to glass still shows that face.
- Texture coordinates stay inside the texture sheet, and none are used with textures off.
- On a real plan, every triangle is valid and inside the build, and a cut gives fewer triangles.
<!-- test: free view: with a cut at or below the main floor the ground lies under everything, so the rooms below ground can be seen -->
<!-- test: free view textures: the smaller copies for far blocks average each tile on its own, clear texels not darkening the rest -->
- The smaller copies of the textures that far blocks are drawn with average each block's texture on its own, never two together, and clear parts (bars, leaves) don't darken the rest.
<!-- test: free view lighting: a face is as bright as the light in front of it, glowing blocks and cut faces stay bright, and off changes nothing -->
- With **Lighting** on, each face is as bright as the light in front of it: brighter light, brighter face, and unlit faces dim but not black.
- Glowing blocks stay bright, and faces opened by the cut are shown at full light.
- At full light, or with Lighting off, faces look exactly as before.

### 3D view
<!-- test: 3D view: a block is left out only where nothing of it could be seen, so the picture stays the same (random bases, all four sides) -->

- The 3D view skips blocks that are completely behind others. On 4 random bases, from all four sides (one of them cut), every spot of the picture shows the same block and face as with every block drawn, and at least 3 in 10 blocks are skipped.

### Facing (turned exports)
<!-- test: facing: every ArchitectureCraft shape, in every orientation, is solid in the same places once turned, and a slope rising north rises east after a clockwise turn -->
<!-- test: facing: stairs, ladders, logs and quartz pillars turn with the build; other blocks are left alone -->
<!-- test: facing: a turned build has every block moved and turned, ladders still hang on a wall, the schematic fits, and four turns give the build back -->
- Every shape the planner uses, in all 24 orientations, is solid in the same places once turned. A slope rising north rises east after a clockwise turn.
- Stairs, ladders, logs and quartz pillars turn the right way, and upside-down stairs stay upside down. Blocks with no direction are left alone.
- On three layouts with a basement and service floors:
  - every block lands in the right place, turned to match;
  - every ladder still has a wall behind it;
  - the turned schematic writes out;
  - four quarter turns give back the original build.

### Ratchet
*60 random bases from the randomizer and 30 more with overhangs, the same every run; every theme at each stage for Adapt to my tier; 40 more ground floors for room sizes; and 20 single-building and 10 district ground floors for sizes that make the plot grow.*
<!-- test: ratchet: quality figures over a fixed set of random bases are no worse than the baseline -->
- Thirteen figures may not get worse than the baseline in `tests/ratchet.json`:
  - bases that pass every in-app check (higher is better);
  - slope seams;
  - floors joined only by a ladder;
  - lights auto-lighting has to add;
  - overhanging cells far from a pillar (not a tomb's levels, which stand in earth);
  - pillars left as plain cut columns;
  - dark spots on roofs and terraces: the top of a full block (not glass, a slope or a stair block, which mobs cannot spawn on), open to the sky, over the building (for a tomb, its building on the surface), at light 7 or less (the highest roofs too, with the light above the model's top block);
  - theme blocks that Adapt to my tier finds no stand-in of the same kind for, over every theme at each stage from Stone Age to EV;
  - blocks between the sizes set on rooms and the sizes they get, over 40 single-building ground floors (a set of its own) with two rooms each given a size up to 4 blocks off;
  - blocks between the sizes set on rooms and the sizes they get, over 20 single-building and 10 district ground floors (a set of its own) with one room each given a size 20 to 60 blocks bigger, each way, than it was laid out at, so the plot has to grow;
  - courtyards 7 or more blocks across with fewer than two ways in, over 60 ring and cross ground floors (a set of its own);
  - lights auto-lighting has to add with the trim and wall bars as thin LittleTiles lines, over the first 12 bases;
  - LittleTiles boxes per 100 blocks with a thin line, over the same 12 bases (fewer makes smaller files and a faster game).
- When a figure improves, `npm run ratchet` tightens the baseline to lock it in.
- A deliberate trade-off is accepted with `npm run ratchet -- --accept`, with the reason in the commit message.

### Export and files
<!-- test: schematic export: sizes, ids and glowing tile entities -->
<!-- test: schematic works in Schematica and WorldEdit: both block mappings, shape tile entities as ArchitectureCraft saves them, paste offset -->
<!-- test: block catalogue is well formed -->
<!-- test: block catalogue from the game: real textures for nearly every block, and the game's own flags on known blocks -->
<!-- test: top textures: grass and the other ground blocks show their own top texture on upward faces, their side texture elsewhere -->
<!-- test: the page loads the current scripts (run npm run stamp after changing one) -->
<!-- test: CHECKS.md describes every automated test, and lists none that are gone -->
<!-- test: CHECKS.md describes every check the planner makes in the app, and lists none that are gone -->
<!-- test: version: package.json, the page footer and the newest CHANGELOG.md release agree, and it is MAJOR.MINOR.PATCH -->
- **Links to the guide:** every link from the planner into the guides opens a part that is there, each section has one, and the guides' own links and pictures are there.
<!-- test: guide: every link from the planner opens a part of the guide that is there, and each section has one -->
<!-- test: guide: the links and pictures inside the guides are there -->
- The schematic has the right sizes, block ids, and tile entities for glowing and shaped blocks.
- It works in both Schematica and WorldEdit, with shapes saved the way ArchitectureCraft saves them and the right paste offset.
- The block catalogue is well formed.
- The catalogue holds the game's data: over 12,000 entries, under 3% with a guessed colour, every texture in the atlas. Known blocks carry the game's flags: stone is a plain full block, glass is see-through but full, stairs aren't full, grass is full with differing sides, a chest is a tile entity, lavastone is solid.
- Grass, mycelium, podzol, farmland and dirt paths each have a top texture of their own in the atlas, and the free view draws it on a block's top face only, the side texture on the other five.
- The page loads the current scripts (this catches a forgotten `npm run stamp`).
- This file is complete: every test and in-app check is described here, and nothing listed is gone from the code.
- The version number is the same in package.json, at the foot of the planner page and in the newest numbered release of CHANGELOG.md, and it has the MAJOR.MINOR.PATCH form.

### Share links
<!-- test: short links: a plan comes back whole from one, for every theme and for random plans -->
<!-- test: short links: links from before open as they did, with every setting or only a few -->
<!-- test: short links: pieces of your own go along only when they stand in the plan -->
<!-- test: short links: what they leave out never changes (tests/link-defaults.json) -->
<!-- test: short links: after a default or a theme changes, links from before it and after it both open right -->
<!-- test: your own plan: kept aside when a link opens over it, until you go back to it -->
<!-- test: your own plan: its own link opens it whole, padlocks and pieces that stand nowhere too -->
- A share link leaves out every setting at its default and every block its theme has, and opens as exactly the same plan: for every theme and for random plans with blocks, names and gradients of their own.
- Links made before, with every setting in them, and links with only a few settings open as they did.
- A piece of your own goes along in a link only when it stands in the plan. Your own plan keeps them all.
- What links leave out is recorded in tests/link-defaults.json and never changes, so a link always opens as the same plan. When a default or a theme changes, links from before the change and after it both open right.
- Opening a link keeps your own plan aside, once, and up to 5 of them; a plan never touched is not kept. The link of the plan you already have opens your own, whole.

### Shared core for the in-game mod
The in-game mod (see MOD-PLAN.md) runs the planner's own scripts, without a browser. These tests keep that part of the planner free of the page.
<!-- test: pipeline builds the same .schematic as the page, byte for byte, for every plan in tools/parity/page-schematics.jsonl -->
<!-- test: shared core: no browser APIs in the modules the mod runs -->
<!-- test: share codes: written and read back, read from a whole link, and the same as raw DEFLATE made elsewhere -->
<!-- test: schematic strings: UTF-8 exactly as TextEncoder writes it -->
<!-- test: the mod's Rooms changes set and clear a room's size -->
<!-- test: the mod's rooms list has the machines to fit, the size for all rooms and its note -->
- Building a plan outside the page gives the same .schematic file, byte for byte, as pressing the download button in the page (recorded from 1.14.1), for 40 random plans (with themes, castles, cross buildings, all four facings, with and without a progress tier). The page's files are fingerprinted in `tools/parity/page-schematics.jsonl`; `node tools/parity/web-schematics.mjs --check tools/parity/page-schematics.jsonl` checks them again in a real browser.
- The scripts the mod runs use no browser features (the page, storage, the network, the browser's text and compression tools).
- A share code reads back to the same settings, also from a whole link, and a code made by another DEFLATE (as the mod's Java will make) reads the same. Text that isn't a code is turned down.
- Names in a schematic are written as UTF-8 exactly as the browser writes them, odd characters included.
- The mod's Rooms changes set and clear a room's size (`size`) and a district building's (`bsize`), through the same `room` call the page's Rooms list uses. A change to the width alone keeps the length, and the other way round.
- The mod's rooms list carries what its size boxes need: the machine sizes to fit, the size for all rooms with its note, and none of it on layouts whose rooms can't be sized.
- Without a browser to run, `node tools/parity/refresh.mjs` writes the recordings that changed on purpose anew from the shared code, and names each.
- Outside `npm test`, `node tools/parity/web-schematics.mjs --check tools/parity/page-schematics.jsonl` opens the 40 plans in the page in a real browser and checks each download against the recording, and `--randomize-check tools/parity/page-randomize.jsonl` presses the page's Randomize button with a seeded random generator and checks the base it keeps against a recording of 12 presses. Both recordings were made from the page at 1.14.1, before the shared core. `--randomize` checks the page's Randomize against the shared code given the same numbers. The bundled core (`tools/core-bundle`, `node check.mjs`) is run in a bare JavaScript context, with no browser or Node features, and builds the same 40 plans byte for byte as the page, and the same random bases. The `Core bundle` workflow runs both.

### The in-game mod, on the page
<!-- test: mod link: About, the footer and the Export dialog link to the in-game mod -->
<!-- test: mod link: the one-time window links to the mod, and once closed is not shown again -->
- The page tells players they can use the planner fully in game: About, the footer and the Export dialog link to the GTNH Base Planner mod and its download.
- On the first visit a window says the same, with the same links. Once it is closed (its Close button, Esc, or a click outside it) the browser remembers, and it is not shown again.

### Settings as data
The page's settings controls are also written down as data in `docs/js/settings.js`, so the in-game mod can draw the same controls (see MOD-PLAN.md §2.2). The page takes its rules for which controls show from the same file.
<!-- test: settings.js describes the settings panels exactly as index.html has them -->
<!-- test: settings.js describes the settings windows and the Randomize switches exactly as index.html has them -->
<!-- test: every setting a plan holds has a control in settings.js, or a place it is set -->
<!-- test: every element formState shows or hides, or relabels, is in index.html -->
<!-- test: form gives each control for a plan with the rules applied and the plan's values -->
<!-- test: setSetting changes a plan as the page's controls do -->
- Every control in the page's settings panels (its label, range, choices, help text and notes, in order and in its section) is described the same way in settings.js. So is every control in the Castle options, Per-floor plans and Themes windows, and the switches in the Randomize menu. If one changes without the other, the test fails.
- Every setting a plan holds has a control in settings.js, or is listed with the place it is set instead (the theme, the per-floor plans, the rooms, the padlocks, placement). No control is for a setting the plan doesn't hold.
- Every control and label that the show-and-hide rules in settings.js refer to exists in the page.
- Setting a value from a control changes the plan as the page does: numbers are rounded and kept in range (the atrium no higher than the floors), a tower's domes become spires, only one mirror switch stays on, and a section's padlock locks every setting in it and in its windows.
- For every style, with one floor and with three, the controls settings.js gives the mod (`form`) carry the plan's values, show and hide as the page's rules say, offer every style and progress stage, and relabel Rooms for districts.

### The Fine detail panel
The Tiles tab's picture, lists and gallery are in `docs/js/detailmenu.js`; the pictures are in `docs/img/details`, made with `tools/detail-pictures`.
<!-- test: Fine detail panel: every setting has its place, and none is listed twice -->
<!-- test: Fine detail panel: every choice in the gallery has its picture, and no picture is left over -->
- Every setting of the Tiles tab can be reached: over the picture, in the list of one part of the base, or under the detail it belongs to. No detail is in two lists.
- Every choice of every detail has a picture in the gallery, except the pattern you draw yourself, and no picture is there without a choice for it. Each is 600 × 400, so it stays sharp in the large preview.

### The Details and Plan panels
Their pictures, lists and gallery are in `docs/js/choicemenu.js`; the pictures are in `docs/img/choices`, made with `tools/detail-pictures/choices.html`.
<!-- test: Details and Plan panels: every setting has its place -->
<!-- test: Details and Plan panels: a setting the plan can use is shown once, and no other -->
<!-- test: Details and Plan panels: every choice in the gallery has its picture, and no picture is left over -->
- Every setting of the two tabs and of the castle options has a place: always in view, in the list of one part, or under the setting it belongs to. The gallery of layouts has each layout once.
- For every layout with 1 and 3 floors, and for 60 random bases: each setting the plan can use can be reached, and none is listed twice.
- Every choice has a picture in the gallery, except "Picked from the seed", and no picture is there without a choice for it. Each is 600 × 400, so it stays sharp in the large preview.

### The picture menus for the mod
The in-game mod draws the Plan, Details and Tiles menus from `docs/js/menuform.js`, which gives the page's own parts, lists, choices and pictures as data.
<!-- test: Picture menus for the mod: every setting the plan can use is in them, with the values and choices the plain controls have -->
<!-- test: Picture menus for the mod: every picture they name is there -->
<!-- test: Picture menus for the mod: a choice changes the plan as the page does -->
<!-- test: Picture menus for the mod: the outlines of the parts keep their shape as corners -->
- For the default plan and many random bases: every setting the plan can use is in the menus, with the value and the choices the plain controls have, and only its own explanation.
- Every picture a choice names is in `docs/img`.
- A choice made there changes the plan as in the page: one detail of a theme's set keeps the rest of the set, now chosen by hand.
- The outlines used to pick a part of the building or the room are the page's, as corners.

### Blocks as data
The page's Blocks section (which parts show, their groups, the themes, Adapt to my tier and the materials list) is in `docs/js/parts.js`, so the in-game mod shows the same (see MOD-PLAN.md phase 5).
<!-- test: every part is in one group of the Blocks list, or under Other -->
<!-- test: the Blocks form shows exactly the parts that matter for each style and floor count -->
<!-- test: Adapt to my tier is offered only once a progress is set -->
<!-- test: choosing a theme or a part's block changes the plan as the page does -->
<!-- test: Adapt to my tier leaves no swapped block past the progress, and the stage marks follow it -->
<!-- test: the materials list counts every block of the build once -->
<!-- test: the block picker finds blocks by every word, by group, and nearest a colour -->
- No part is listed in two groups, and every part a group or a theme's strip names exists.
- For every style, with one floor and three, with and without a basement, the Blocks list shows exactly the parts that matter for the plan, in groups with none empty, and lists every theme.
- With no progress set, no block counts as past it and Adapt to my tier is not offered.
- Choosing a theme gives every part its block; choosing one part's block keeps the rest and the plan shows "Custom blocks".
- Adapt to my tier, for every theme at the second stage, swaps blocks only for ones the player can make and names the theme it came from; the themes past the player's stage are marked.
- The materials list adds up to every block in the build, most first.
- The block picker lists the blocks with every word looked for (in a group when one is chosen), or the nearest to a colour first; every row shows the stage it needs, and "I can make it" is offered once a progress is set.

### Gradients, palettes, rooms and notes as data
The page's gradient maker, palette generator, Rooms section and the notes and light levels under the results are in `docs/js/gradients.js`, `rooms.js` and `results.js`, so the in-game mod shows the same (see MOD-PLAN.md phase 5).
<!-- test: gradients and fine detail: pillars, walls and floors keep the same details when a gradient repaints them -->
- With a gradient on every part, a base has the same fine detail as without: worn edges, carved pillars and lines are not lost.
<!-- test: the gradient maker starts from the part's block, keeps steps picked by hand and applies what it shows -->
<!-- test: the palette generator gives a block to every ticked part and applies only those -->
<!-- test: the Rooms section lists every room, and renames and recolours keep to their room -->
<!-- test: the Rooms section: a change goes to every room picked, a look is copied whole, and a room can be reset by itself -->
<!-- test: the corridors and tunnels are one row in the Rooms section: a pair of colours for all of them, on every floor, and back to the core's -->
<!-- test: every choice for a room has its picture: floors, centrepieces and machines -->
<!-- test: the map in the Rooms section has every room, at its size, with a point inside it -->
<!-- test: the result notes name rooms that don't fit and blocks past the progress; light levels cover every height -->
- For every part that takes a gradient, a new gradient starts from the part's block with 6 steps, keeps between 2 and 16 steps, takes a middle block, keeps a step picked by hand, and once applied opens again the same; its preview uses only its steps; Remove takes it away.
- On random bases, the palette generator gives a block to every ticked part, leaves an unticked part's block alone when applied, refuses a colour that isn't one, and draws its preview.
- On random bases, the Rooms list has every room of the first floor; a renamed room keeps its colour and floor design, an empty name goes back to the first one, and Reassign colours and Reset work.
- **Several rooms at once:** a change reaches every room picked and no other; a size typed for one side leaves each room's other side. **Copy look** gives the colours, floor and centrepiece, not the size or name. **Reset this room** clears that room only. **Reassign colours** keeps sizes, floors and centrepieces.
- **Corridors and tunnels** are one row for each floor: a colour chosen goes to all of them on every floor, the core keeps its own, and Reset brings the core's colours back. Every floor, centrepiece and machine a room can have has a picture.
- **The map:** on random bases of every kind of plan, each room is on its floor's map at its full size, nothing overlaps, and its number stands inside it. In the mod the map is turned the way the base is placed, as its main map is.
- A base asked for more rooms than fit says so; a base at the first stage is told which blocks it can't make yet; the light levels have a bar for every height, marked low under 90%.

### Odd things
The odd-things test (`tools/oddities`) builds many random bases, as Randomize makes them or with any settings mixed, and lists what looks wrong. Bases it found a fault in are kept here once it is fixed.
<!-- test: odd things: no doorway is blocked by a tunnel's glass or a pyramid's stair -->
<!-- test: odd things: atrium skylights, glass roofs and tunnels leave no hole to the outside -->
<!-- test: odd things: a corridor that runs into a higher core has a wall above its roof, and the glass tower of a grand hall stands on the roof over it -->
<!-- test: odd things: no front door has a tunnel across it, and an opening onto an atrium is one doorway -->
<!-- test: odd things: a stairwell leaves a way past it on the gallery upstairs -->
<!-- test: odd things: every front door in a district can be reached from its streets -->
<!-- test: odd things: a pyramid one floor high has no lamp or pane hanging in its open doorways -->
<!-- test: odd things: the core of a small ring with wide corridors has a way in -->
<!-- test: odd things: upstairs corridors lead somewhere, and none runs beside the atrium's gallery -->
<!-- test: odd things: buildings stand against each other or 2 blocks apart, never 1 -->
<!-- test: odd things: upper floors keep the wings that narrow corridors and floating bridges lead to -->
<!-- test: odd things: with either symmetry option on, what is built on one side stands on the other -->
<!-- test: odd things: no outside window has stairs, a railing or a pillar right behind it -->
<!-- test: odd things: a tomb has no domes or spires, over its buried rooms or its building on the surface -->
<!-- test: odd things: no doorway upstairs in a castle opens onto a drop -->
<!-- test: odd things: the way into a castle's keep is in the middle of the path to it -->
<!-- test: odd things: a forecourt monument stands at the end of a street or before a doorway, with nothing in the way -->
<!-- test: odd things: the corbel under a hanging turret is one carved shape, not a cone of small pillars -->
<!-- test: odd things: courtyards are open to the sky by default and with Randomize, unless their glass roof is locked -->
<!-- test: odd things: a roof comb stands on a flat roof, over a round temple room too, and suits its size -->
<!-- test: odd things: the roads of mirrored warehouse districts and cities are whole: one network, never two roads side by side -->
<!-- test: odd things: a light hidden in a lawn is a paving stone or a garden light, never a copy of the street beside it -->
<!-- test: detailed pools: every stretch of water gets a rim, a bed and an edge, off by default, the same on both sides of a mirrored plan -->
<!-- test: free view: the ground is open over water, so the bed of a pool can be seen -->
<!-- test: odd things: a tomb's pillared halls have one row of pillars round an open middle, and none before a doorway -->
<!-- test: odd things: a way into a round tower leaves straight wall on both sides of it for its frame -->
<!-- test: odd things: a room with a grand hall in it has the hall's tower for a roof, with no hole beside it -->
- No glass pane stands in a doorway a tunnel meets, and a stair up the front of a pyramid leaves the doorway under it open.
- Rooms and corridors are closed to the outside where an atrium's skylight, a glass roof or a tunnel meets them.
- Upstairs, every corridor leads somewhere, none runs alongside the atrium's gallery with only a wall between them, and no wing is cut off.
- No gap 1 block wide is left between two buildings.
- A castle's doorway upstairs leads onto a roof one floor down, or is walled up. The way into its keep is in the middle of the path from the gate, and as wide. A way into a round tower leaves straight wall on both sides of it, for its frame. A tomb's pillared hall has one row of pillars round it, a passage in from its walls, with its middle open and its doorways clear. A monument outside stands at the end of a street, in line with it, or before a doorway with nothing between them. The corbel under a hanging turret is one carved shape. Courtyards have no glass roof unless you choose one.
- A tomb's round rooms have flat roofs: no dome or spire comes up through the ground, or stands on its building on the surface.
- A room with a grand hall in it has a flat roof round the hall's tower, never a second dome that the tower cuts open.
- No outside window has stairs, a railing or a pillar right behind it: that stretch is plain wall.
- A temple's roof comb stands on a flat roof, never on a spire or dome, and is 9 to 18 high to suit the room.
- In a mirrored warehouse district every road joins the others, and in mirrored warehouse districts and cities no two roads run side by side with nothing between them.
- No road block lies loose in a lawn: the lights hidden in the grass are garden lights or paving stones.
- Every pool, pond, canal and courtyard pool gets its rim, edge and bed with **Detailed pools and canals** on, and none of it with the switch off. The free view shows the bed through the water.
- With either symmetry option on, battlements, parapet lamps, ledges on corbels and arched ribs match on both sides. Stairs, sculptures, furniture, plants and colours may differ.

### Pieces of your own
Schematics and 3D models as centrepieces and monuments (`docs/js/readschematic.js`, `readmodel.js` and `ownpieces.js`).
<!-- test: own pieces: a schematic of tiles and blocks reads back sixteenth for sixteenth, its blocks and dyes kept -->
<!-- test: own pieces: slabs, stairs, fences, panes, snow and ArchitectureCraft shapes read as their shapes; what has none is left out and named -->
<!-- test: own pieces: block numbers over 255 are read as WorldEdit and as Schematica write them -->
<!-- test: own pieces: LittleTiles' slopes, posts and pulled boxes are read as they look -->
<!-- test: own pieces: a file that is no schematic, has no names, is empty or too large says so -->
<!-- test: own pieces: kept in the plan, offered as a choice everywhere a centrepiece or a monument is, and gone everywhere when taken out -->
<!-- test: own pieces: a centrepiece stands in the core at its own size, in its own blocks, with room to walk round it; mirrored rooms have it mirrored -->
<!-- test: own pieces: one that fits nowhere is left out, with a note -->
<!-- test: own pieces: as a monument it stands on its base as large as fits, its whole blocks as blocks, its base wide enough -->
<!-- test: own pieces: with no light sources one that shines goes dark, and its picture shows it -->
<!-- test: own pieces: a 3D model becomes tiles at the size asked, its inside filled, in its colours, its front to the front -->
<!-- test: own pieces: .stl and .vox models stand on z and face -y; what is no model, or empty, says so -->
<!-- test: own pieces: a model with too much detail is cut in larger steps, and never takes more tiles than a piece may -->
- **Read back exactly:** tiles and blocks written to a schematic and read again fill the same sixteenths with the same blocks and dyes. Slabs, stairs, fences, panes, snow, ArchitectureCraft shapes and LittleTiles' slopes, posts and pulled boxes look as they do in the game, and what has no shape is named. WorldEdit's and Schematica's block numbers over 255 are both read.
- **Clear refusals:** a file that is no schematic or model, is empty, or is too large says so.
- **In the plan:** a piece is offered wherever a centrepiece or a monument is chosen, and taking it out clears it everywhere.
- **In the base:** a centrepiece stands at its own size with room to walk round it, and is mirrored in mirrored rooms. One that fits nowhere is left out, with a note. A monument is as many whole times larger as fits, on a base wide enough. With no light sources, one that shines goes dark.
- **3D models:** filled inside, in their own colours, at the size asked, with their front to the front. Fine detail is cut in larger steps, never over the most tiles a piece may have.
