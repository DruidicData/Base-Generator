# Checks and tests

<!-- Kept in step with the code by tests/checks-doc.test.mjs. Each section lists, in hidden
     `test:` and `check:` lines, the exact test titles and in-app check messages it describes.
     Adding, renaming or removing a test (tests/*.test.mjs), a check in docs/js/check.js or a
     warning in docs/js/build.js makes that test fail until this file says so. -->

Every base the planner makes is checked in two ways: by the planner itself in the browser, and by an automated test suite that runs on the code.

## 1. Checks the planner runs in the app

The randomizer runs these on every base it picks. It tries up to 15 random setups and keeps the first one that passes them all. If none pass, it tells you the last problem it hit.

**Rooms and layout**
<!-- check: ${name}: ${l.unreachable.join(', ')} cannot be reached -->
<!-- check: ${name} has no rooms -->
<!-- check: ${name}: ${s.name} is too small to use -->
<!-- check: the ground floor has fewer than two rooms -->
- Every room on every floor can be reached.
- Every floor has at least one room.
- Every room is big enough to use.
- The ground floor has at least two rooms.
<!-- check: ${name} is not symmetric -->
- With **Mirror both axes** on, Randomize only keeps a base whose every floor mirrors exactly, left to right and front to back. With **Mirror one axis** on, every floor has to mirror exactly at least one way.

**Getting between floors**
<!-- check: No room had space for the basement stairs, so a ladder leads down instead. Make rooms larger or lower the basement for stairs. -->
<!-- check: There is no way into the basement. Make rooms larger or lower the basement. -->
<!-- check: ${grp[0].name} had no space for stairs, so a ladder leads up from it. -->
<!-- check: ${grp[0].name} has no way up to floor ${k + 2}. -->
<!-- check: No spot on both floor ${k + 1} and floor ${k + 2} had space for stairs, so a ladder joins them. -->
<!-- check: Floor ${k + 1} and floor ${k + 2} could not be joined: they share no open floor. Try another variation for floor ${k + 2}. -->
<!-- check: a floor is reached only by ladder -->
<!-- check: No spot by a wall on floor ${sv.k + 1} had room for a ladder up to the service floor above it. -->
- The basement has a way in (stairs, or a ladder if there's no room for stairs).
- Every floor connects to the next one up. Where a straight flight doesn't fit, a railed 3×3 spiral stair is used before falling back to a ladder.
- In district layouts (warehouse, industrial, city, village, town, suburb), every building gets its own stairs to each of its floors.
- No floor is reachable only by ladder.
- Each service floor has a ladder up to it.

**Lighting**
<!-- check: ${stats.dark} floor spots are dark enough for mobs to spawn -->
- No floor spot is dark enough for mobs to spawn (light 7 or less). With auto-lighting on, the planner glowbrushes the floor block at each spot that needs light (an ArchitectureCraft glowing block), so the light hides in the floor design, and tells you how many.
- In district layouts this includes the outdoor paving: roads, sidewalks, paths, yards, plazas and grass. Light poles stand only on the curbs beside the roads. Auto-lighting lights the paths, plazas and yards, and any spot the poles miss.

**Sloped edges (a soft check)**
<!-- check: ${model.seams.length} place${model.seams.length > 1 ? 's' : ''} where sloped edges don't line up: a slope stops short in the air or meets another at a different angle. Turn on "Slope seams" in the Layers view to find them. -->
- Sloped edges should run on without a break in every direction: a ceiling chamfer carries on round a corner, meets a 45° room corner cleanly, and doesn't stop short in mid-air; a roof edge meets the corner cuts.
- After the chamfers are placed, the builder goes over every ceiling cell along the walls and picks, from every way a slope can hang from a ceiling (straight, inside and outside corners, bevelled inside and outside corners), the piece that best carries on the slopes around it. The top of a 45° room corner gets a bevelled inside corner, so it meets the chamfers on both sides.
- An upper floor's corner cut stops above the floor below it, so the lower roof keeps no notch.
- Any place still left with a break is listed as a warning, and **Slope seams** in the Layers view marks it. A slope end that sits flush with a full block beside it (the underside of an overhang's cut corner, say) is not a break.
- This is not a hard rule. Randomize keeps a base with breaks as a spare and tries up to 4 more setups for one without any; if none turns up, it uses the spare with the fewest.

**World fit**
<!-- check: the build runs from Y ${bottom} to Y ${top}, outside the world's height -->
- The whole build fits between bedrock and the build limit (Y 1 to 255).

## 2. Automated tests

Run them with `npm test` (needs Node 20 or newer).

**Basic layout (every style, several sizes)**
<!-- test: ${name}: every room connected, no floor at light 7 or less -->
<!-- test: doorway width sets every doorway into a room or the core -->
<!-- test: upper-floor rooms are a usable size (a 4×4 square and 20 cells at least) -->
<!-- test: generation is repeatable for a seed -->
- Every room is connected.
- No floor spot is at light 7 or less after auto-lighting.
- Doorway width applies to every doorway into a room or the core.
- Upper-floor rooms are at least 4×4 and 20 cells.
- The same seed always gives the same base.

**Basement (every style, heights 2, 4 and 8)**
<!-- test: ${style} with a ${basementH}-high basement: stairs down, lit, main floor unchanged -->
- The stairs go all the way down.
- The basement is lit.
- The main floor is unchanged apart from the stair opening.

**Multiple floors (every style, 2 to 4 floors, with and without a basement)**
<!-- test: ${style}, ${floors} floors${basement ? ' and a basement' : ''}: railed stairs join every floor -->
<!-- test: own plan per floor: ${s0}, ${s1}, ${s2}${basement ? ', basement' : ''}: every room on every floor can be walked to -->
- A railed flight of stairs joins every pair of floors (Wizard towers use a 3 × 3 spiral, with a step on every layer).
- Outside doors are on the ground floor only.
- Every floor is lit.
- Nowhere indoors can you step off an edge and drop 2 or more blocks.
- With a different plan on each floor, no floor overhangs the one below unless overhangs are turned on.
- A virtual player walks from the ground floor (walking, stepping up, short drops, ladders) and reaches every room on every floor, and the basement.

**Atrium**
<!-- test: atrium through 3 floors (${s0}, then ${s1}): open well, railed galleries, reachable and lit -->
- The well is open from the ground floor up to a skylight.
- Every gallery edge is railed.
- Every room stays reachable and lit.

**Service floors**
<!-- test: service floors (${style}, ${floors} floors, ${serviceH} high${basement ? ', basement' : ''}${own ? ', own plans' : ''}): sealed, lit, a hatch in, stairs through, the building's own wall outside -->
- Each crawl space is closed around its edge.
- It is clear to its set height.
- It is lit.
- Its ladder reaches it.
- Its outside corners are cut at 45° in line with the walls.
- From outside it looks like the rest of the building: the wall block, corner pillars and wall bars, never the basement wall or lamps.
- The stairs still join every floor.

**Overhangs and pillars**
<!-- test: ${style}: upper floors overhang by up to 3 and stand on pillars -->
<!-- test: pillars under cut outside corners carry the 45° cut down (seen in the overhang cases above) -->
<!-- test: support pillars get a plinth, a capital and sloped flares, in the pillar cap block -->
<!-- test: pillars stand at least half the spacing apart, and a base or capital is whole and wholly under the floor above, or absent -->
<!-- test: pillars: evenly spaced along each overhanging edge, mirrored wherever the floors mirror, no plinth half built -->
<!-- test: capitals meet the ceiling: a full block over every capital block, and a cut piece only under a matching cut -->
- No part reaches more than the set overhang past the ground floor.
- No unsupported part is far from a pillar or the floor below.
- Pillars reach the ground.
- Pillars are full blocks, not round ArchitectureCraft pillars.
- A pillar that lands under a 45° cut corner first moves up to two blocks in, to where a whole base and capital fit. Only if none fits does it stay, cut the same way all the way down, as a plain column with no base or capital.
- Pillars stand evenly along each overhanging outer wall, as near the set spacing as fits, with one at each sharp corner and one at each side of an opening in the wall. So pillars of the same floor can stand a little under the set spacing apart, but never under half of it (except a pillar and its own twin just across a mirror line). Wider spacing means fewer pillars.
- On the example plan that was reported (a mirrored base under a floor of round rooms overhanging by 6), every pillar has a twin across both mirror lines, no plinth is left half built (each pillar has all 8 plinth blocks or none), and the gaps along the long west side are all within a block of their average, which is within a block of the spacing.
- A pillar's base and capital are either complete and fully under the floor above, or left off. This holds for cut corner pillars too: none is left with half a base.
- No pillar or base block has air under it, and the base sits at the very bottom of the pillar.
- Every capital block has a full ceiling block above it, or a matching slope (checked in 40 random setups).
- Base and capital blocks only sit right next to a pillar, and they only use slopes when ArchitectureCraft is on.

**Earth round the basement**
<!-- test: earth round the basement: dirt below the ground and grass at it outside the building, no air left there, and nothing else changed -->
- With "Fill around the basement with earth" on, every block of air outside the building's footprint is filled: dirt below the ground floor and grass level with it. This is checked on three layouts.
- No air inside the building or its basement is filled, nothing above the ground is, and no block that was already there changes.
- The model's count of earth blocks matches what was added. Without a basement the option adds nothing.

**Slopes and ArchitectureCraft shapes**
<!-- test: slopes: chamfers lean into the wall, corners and roof edges are ArchitectureCraft shapes -->
<!-- test: roof edges never overhang: every shaped block stands only on solid parts of the block below it -->
<!-- test: cut outside corners are capped with a bevelled corner piece that meets both edge slopes face to face -->
<!-- test: shape geometry agrees with ArchitectureCraft's own models (generated acmodels.js) -->
- Ceiling chamfers are solid against the wall and open away from it.
- Corners and roof edges use the right shapes, facing the right way.
- Roof edges never overhang: every shaped block stands only on solid parts of the block below it.
- Cut outside corners get a bevelled corner piece that meets both edge slopes face to face.
- The shape geometry matches ArchitectureCraft's own models.
<!-- test: sloped edges run on: almost no slope seams across styles, room shapes, floors, atriums and overhangs -->
<!-- test: a 45° room corner under a chamfered ceiling is capped by a bevelled inner corner that meets the chamfers -->
<!-- test: slope seams: a slope that stops short in the air, and two that meet at different angles, are found; flush ends are not -->
<!-- test: square room corners: the 45° column stops under a bevelled cap, never bare against the ceiling between corner pieces -->
<!-- test: cut outside corners: the 45° face runs flush through the floor slab between storeys and carries the wall stripes -->
<!-- test: service floors: the dark base lines above and below the crawl space run round the cut outside corners -->
- Sloped edges run on without breaks across 20 builds: every style, room shape (rectangular, circular, core only, mixed), 1 to 3 floors, with and without an atrium or overhangs. At least 85% of them have no seam at all, and there is at most one seam per build on average.
- In the build from the report that found the problem (round rooms on two floors), every 45° room corner under a chamfered ceiling is capped by a bevelled inner corner. It stands on the corner and meets the ceiling, and the build has no seams. The cap's bottom matches the corner's top exactly.
- In ordinary square room corners (several styles, one and two floors), the 45° corner column always stops under a bevelled cap. It never runs bare up to the ceiling with small corner pieces beside it, which left a triangular gap.
- On cut outside corners of buildings with more than one floor, the 45° face runs on through the floor slab between storeys, so no slab edge sticks out of the wall. The face also carries the wall's skirting, trim and accent stripes, so they run round the corner without a gap.
- With service floors, the base-block lines along the top of the floor below and the bottom of the floor above also run round the cut outside corners in the base block, so the dark lines don't break at the corners.
- The seam finder spots a chamfer that stops short in the air, and two chamfers that meet at different angles. An end against a full block counts as hidden.

**Circular rooms**
<!-- test: circular rooms (${style}): round, reachable, domed where open above, and usable -->
<!-- test: circular rooms: flat roofs when asked, and under an upper floor; stairs still join the floors -->
- They are round, reachable and usable, and domed where open above.
- They have flat roofs when asked, and under an upper floor.
- The stairs still join the floors.

**Pavilions**
<!-- test: pavilions: separate blocks joined by hallways of the set length, open ground between -->
<!-- test: pavilions ${w}x${l}: upper-floor bridges float, every block has a door out and stairs up -->
- The separate blocks are joined by hallways of the set length, with open ground between.
- On upper floors, bridges between blocks float (nothing holds them up from below).
- Every block has a door out and stairs up.

**Districts (warehouse, industrial, city, village, town, suburb; several sizes, 1 to 3 floors, with service floors or a basement)**
<!-- test: districts (${style} ${w}x${l}, ${floors} floor${floors > 1 ? 's' : ''}${extra.service ? ', service floors' : ''}${extra.basement ? ', basement' : ''}): a door each, stairs in every building, paved and lit outside, light poles along the curbs -->
<!-- test: only districts have outdoor ground and light poles -->
- There are at least two buildings, and each one has its own door out onto the paving.
- Every building rises the full height: each one has floor on every floor, not just walls.
- No courtyards are closed in between buildings.
- Every building has stairs to each of its floors, with no ladders and no warnings.
- Every outdoor spot is paved (road, sidewalk, path, yard, plaza or grass).
- Every light pole stands on the paving and has its lamp on top.
- Light poles stand only on curbs (sidewalk beside a road), never on paths, plazas or yards. A district with roads has poles; the village, which has none, has no poles.
- Every curb has a light pole within 7 blocks, except right by a door.
- Every room on every floor can be walked to, crossing between buildings outdoors.
- There are no unguarded drops. Spiral stairs are railed, and they never block a doorway or cut a room in two.
- After auto-lighting, nothing indoors or outdoors is at light 7 or less.
- Only district layouts have outdoor ground and light poles.
<!-- test: district roads have no centre line: the only road markings are parking bay lines, runs of four across a lot -->
- District roads are plain asphalt with no centre line. The only road markings are the parking bay lines in a lot.

**Symmetric plans (Cross, Ring, Spine, Campus grid and Wizard towers; several sizes, 1 to 3 floors, with round rooms, a basement, an atrium or overhangs; one axis or both; districts below)**
<!-- test: symmetric (${symName(style, w, l, rooms, floors, extra)}): every floor mirrors left to right and front to back, and still works -->
<!-- test: mirror one axis (${symName(style, w, l, rooms, floors, extra)}): every floor mirrors on its axis, and still works -->
<!-- test: wizard towers can be symmetric: one axis mirrors the turrets left to right, both axes twin the hanging turret front and back; still reachable, no pillars -->
<!-- test: Mirror one axis: left to right on a wide plot, front to back on a long one, either on a square one (by seed), wizard towers left to right; Mirror both axes both ways, also with both switches on -->
<!-- test: mirroring is ignored by styles that cannot be mirrored (pavilions, village, suburb): their plans are unchanged -->
<!-- test: randomizer with ${label}: only styles that mirror, an odd light spacing, and a usable symmetric base within 15 tries -->
- With Mirror both axes, every floor's plan mirrors exactly, left to right and front to back, doorways included. With Mirror one axis, it mirrors exactly on that axis.
- Every room is still reachable, with no warnings, every outside entrance is a real doorway, and there are no unguarded drops.
- Mirror one axis mirrors left to right on a plot wider than long and front to back on one longer than wide. On a square plot the seed picks the axis, and wizard towers always mirror left to right. Both switches on at once count as Mirror both axes.
- Wizard towers (1 to 9 rooms, 2 to 5 floors): side turrets come in pairs, one each side of the main tower. With one axis there is one hanging turret; with both axes it is twinned front and back. Neither has pillars under it.
- Pavilions, Village and Suburb ignore both switches, and their plans are unchanged.
<!-- test: districts with round rooms and a basement: no stair flight stands across a doorway (one set in from a round wall checks the strip behind it), so every building can be walked into -->
- Every district style with round rooms and a basement passes every district check. A stair flight standing a few blocks in from a round room's curved wall never stands across a doorway in that wall, so every building can be walked into.
<!-- test: districts of three and four floors: a spiral never relies on the floor of an angled room corner to be reached, so every upstairs room can be walked to -->
- Districts of three and four floors pass every district check, including plans that once left an upstairs room cut off. A spiral stair in a narrow room is only placed where you can walk to it without crossing an angled room corner, which is built solid.
<!-- test: mirrored districts (${style} ${w}x${l}, ${floors} floor${floors > 1 ? 's' : ''}${extra.basement ? ', basement' : ''}${extra.service ? ', service floors' : ''}, ${label}): buildings, roads, walks, yards and light poles all mirror, and the district still works -->
- Mirrored districts (Warehouse district, Industrial zone, Cityscape and Town square; wide, long and square plots; 1 to 3 floors, with a basement or service floors; one axis or both): every floor's buildings mirror exactly, and so do the roads, sidewalks, yards and lawns around them. Every light pole has a twin across each mirror.
- Each passes every district check: every building has its own door and stairs, with no ladders. The outdoor ground is all paved, and light poles line the curbs. Every room can be walked to, there are no unguarded drops, and nothing is dark.
- With either switch on, Randomize picks only styles that can be mirrored, and an odd light spacing so the light grid is centred. It finds a usable base, mirrored as asked, within its 15 tries.

**Room floor designs**
<!-- test: floor designs: every design is mirrored about the middle of the room both ways, and its lights are an even grid -->
<!-- test: final floor pass: room lights only on the room's even grid; a ceiling light of the room below that falls elsewhere is hidden as a glowbrushed block of the design; the floors stay lit -->
<!-- test: auto lights hide in the floor: a dark spot is fixed by glowbrushing the floor block there, not by a light block -->
<!-- test: a room's own floor design overrides the building's -->
<!-- test: districts: auto-lighting outdoors leaves no light block on the ground, even on grass paths and gravel; each light is a glowbrushed ground block -->
<!-- test: districts without light poles: no poles; the paving at each pole spot is glowbrushed instead, and with auto-lighting nothing outside is dark or a light block -->
<!-- test: glowpainted dome lights: glowbrushed ceiling blocks on the inside of each dome, facing the room, and much brighter domes; none with the option off -->
- There are at least 20 floor designs. Each uses only the room's floor, second-tone and accent blocks. All but the repeating ones (fine checkerboard, dots, chevrons, brick bond, spiral, checker band) mirror about the middle of the room both ways, in rooms of odd and even sizes. "Mixed" gives each room its own design, the same every time for the same seed.
- Room lights sit on an even grid centred on the room. Its lines are mirrored and at most one light spacing apart, and the outer lines are at most half a step from the walls. An even-sized room gets mirrored pairs, never a doubled line at its middle.
- After everything else is built, the final floor pass leaves visible light blocks only on each room's grid. A ceiling light of the room below that has to stay elsewhere becomes the design's own block, glowbrushed. No floor is dark afterwards (tried with the woven medallion, framed tiles and mixed designs on two floors).
- Auto-lighting fixes a dark spot by glowbrushing the floor block there, so the light hides in the pattern, and leaves no dark floor.
- A floor design picked for one room in the Rooms list applies to that room only.
- In districts (village, suburb, industrial), auto-lighting leaves no light block on the outdoor ground. Each added light is a glowbrushed ground block. Where the ground block can't be glowbrushed (a grass path), it takes the commonest block beside it that can, such as the grass or paving the path runs through. In the middle of a wide grass path, the nearest paving within 3 blocks that can be glowbrushed glows instead. No ground is left dark. Light poles are unchanged.
- With "Light poles in districts" off (city, town, warehouse), no light pole is built. The paving at each spot a pole would have stood is glowbrushed instead. After auto-lighting, the outdoor ground has no light block and no dark spot.
- With "Glowpainted lights in domes" on, each dome has glowbrushed ceiling blocks on an even lattice, on the inside of the shell where they face the room. The air under the domes is clearly brighter, more than 1.5 light on average. With it off there are none.

**Wizard towers**
<!-- test: wizard towers: a round tower and its turrets rise floor on floor, joined by 3 × 3 spiral stairs only; every room reachable and lit -->
<!-- test: wizard tower spires: a steep cone over each top-floor round room, flaring past the walls, closed, with a glowing finial; in the room's accent unless a tower roof block is set -->
<!-- test: wizard towers: a hanging turret juts out from the second floor from the top or the top floor up, on a pointed corbel with nothing under it (no pillars), reachable, with its own spire; none with the option off -->
- The Wizard towers layout (one tower alone; a tower with a turret; a larger plot) repeats the floor below on every floor, except the floor where a hanging turret starts. Every room is round, and from four rooms up there is at least one turret.
- Every pair of floors is joined by a 3 × 3 spiral stair, never a straight flight.
- The build has no warnings, every tower on every floor can be walked to, and nothing is dark after auto-lighting.
- Wizard tower spires: over every round room on the top floor, the spire covers every cell. It rises at least one and a half times the room's radius above the wall tops, flares in a brim past the walls of any room on the outside (a core ringed by corridors has none), and has a glowing finial tip.
- The spire leaves no slope seams. It is in the room's accent colour, or in the "Tower roofs" block when one is set.
- Hanging turrets (towers of 2 to 6 floors): from the second floor from the top, or from the top floor (the seed picks which; with two floors always the top), up to the top, a round turret juts out from the main tower with nothing built under it and no pillars. Under its lowest floor hangs a pointed corbel as deep as the turret's radius, or as deep as headroom allows. The corbel and its pendant stay clear of the ground, which is left empty below. The turret can be reached on every floor it's on, has a spire, and has no unguarded drops, and nothing is dark. With the option off there is no hanging turret.

**Chunk count**
<!-- test: chunk count: footprint span and chunks holding blocks, at any placement -->
- The chunks shown next to the footprint are the ones its width and length span at the chosen placement. A build that crosses a chunk border counts the extra chunk, and negative coordinates count correctly.
- The chunk total counts only chunks that hold at least one block of the build.

**Randomizer**
<!-- test: randomizer: every pick stays in range, and the app finds a usable base within its 15 tries -->
<!-- test: randomizer keeps locked settings, and fits the other picks around them -->
<!-- test: randomizer picks a room shape per floor, kept when the room shape is locked; each floor is built with its own -->
<!-- test: usability check catches bad bases: too many rooms for the footprint, and a build above the world -->
<!-- test: "Allow slope seams": the randomizer can tell the slope seam warning from every other problem -->
- Every pick stays in range.
- The app finds a usable base within its 15 tries.
- Locked settings are kept, and the other picks fit around them.
- Each floor gets its own room shape unless the room shape is locked.
- The usability check rejects bad bases, such as too many rooms for the footprint or a build above the world's height limit.
- Randomize skips a base with slope seams unless "Allow slope seams" is on. The check tells the slope seam warning apart from every other problem, so turning it on lets only seams through.

**Themes**
<!-- test: themes: every block of every theme is in the pack catalogue, and every solid one has a real texture, none is mossy; the classic and magical themes are there -->
- Every theme gives a block for every part of the build, and every block is one the pack has.
- Every solid block of every theme shows its real texture in the preview (glass and partial blocks such as fences are exempt). No theme uses a mossy block.
- The classic themes (Timber hall, Stone keep, Nether fortress, End city) and the magical themes (Arcane sanctum, Alchemist's tower, Brass observatory, Tidecaller) are offered, and Stone and quartz and Reactor are gone.

**Free view**
<!-- test: free view: only faces that can be seen are drawn, the cut is kept, glass is drawn apart and nothing is left out -->
- A single block gives six faces. Two blocks side by side hide the face between them, and a 2×2×2 cube shows only its 24 outer faces.
- Cutting the build at a layer leaves out everything above it and opens the tops of the blocks below.
- Glass and other see-through blocks go in their own list, which is drawn last with blending, and a solid block next to glass still shows its face towards it.
- With textures on, every texture coordinate falls inside the texture sheet; with textures off, none is used.
- On a real plan, every triangle points at real corners and every corner lies inside the build. A cut gives fewer triangles than the full build.

**Facing (turned exports)**
<!-- test: facing: every ArchitectureCraft shape, in every orientation, is solid in the same places once turned, and a slope rising north rises east after a clockwise turn -->
<!-- test: facing: stairs, ladders, logs and quartz pillars turn with the build; other blocks are left alone -->
<!-- test: facing: a turned build has every block moved and turned, ladders still hang on a wall, the schematic fits, and four turns give the build back -->
- Turning the build turns every ArchitectureCraft shape too: each of the six shapes the planner uses, in all 24 orientations, is solid in exactly the same places once turned. A slope rising north rises east after a clockwise turn, and so on round.
- Stairs, ladders, logs and quartz pillars, which keep their direction in their metadata, turn the right way, and upside-down stairs stay upside down. Blocks with no direction, such as concrete and wool, are left alone.
- On three layouts with a basement and service floors, every block lands where the turn puts it and is turned to match. Every ladder still has a solid wall behind it, the turned schematic writes out, and four quarter turns give back the build exactly.

**Export and files**
<!-- test: schematic export: sizes, ids and glowing tile entities -->
<!-- test: schematic works in Schematica and WorldEdit: both block mappings, shape tile entities as ArchitectureCraft saves them, paste offset -->
<!-- test: block catalogue is well formed -->
<!-- test: the page loads the current scripts (run npm run stamp after changing one) -->
<!-- test: CHECKS.md describes every automated test, and lists none that are gone -->
<!-- test: CHECKS.md describes every check the planner makes in the app, and lists none that are gone -->
- The schematic has the right sizes, block IDs and tile entities for glowing and shaped blocks.
- It works in both Schematica and WorldEdit, with ArchitectureCraft shapes saved the way the mod saves them and the right paste offset.
- The block catalogue is well formed.
- The page loads the current scripts (catches a forgotten `npm run stamp`).
- This list itself is complete: every test and every in-app check is described here, and nothing listed here is gone from the code.
