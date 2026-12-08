# Checks and tests

Every base the planner makes is checked in two ways: by the planner itself in the browser, and by an automated test suite that runs on the code.

## 1. Checks the planner runs in the app

The randomizer runs these on every base it picks. It tries up to 15 random setups and keeps the first one that passes them all. If none pass, it tells you the last problem it hit.

**Rooms and layout**
- Every room on every floor can be reached.
- Every floor has at least one room.
- Every room is big enough to use.
- The ground floor has at least two rooms.

**Getting between floors**
- The basement has a way in (stairs, or a ladder if there's no room for stairs).
- Every floor connects to the next one up.
- No floor is reachable only by ladder.
- Each service floor has a ladder up to it.

**Lighting**
- No floor spot is dark enough for mobs to spawn (light 7 or less). With auto-lighting on, the planner adds extra floor lights where needed and tells you how many.

**World fit**
- The whole build fits between bedrock and the build limit (Y 1 to 255).

## 2. Automated tests

Run them with `npm test` (needs Node 20 or newer).

**Basic layout (every style, several sizes)**
- Every room is connected.
- No floor spot is at light 7 or less after auto-lighting.
- Doorway width applies to every doorway into a room or the core.
- Upper-floor rooms are at least 4×4 and 20 cells.
- The same seed always gives the same base.

**Basement (every style, heights 2, 4 and 8)**
- The stairs go all the way down.
- The basement is lit.
- The main floor is unchanged apart from the stair opening.

**Multiple floors (every style, 2 to 4 floors, with and without a basement)**
- A railed flight of stairs joins every pair of floors.
- Outside doors are on the ground floor only.
- Every floor is lit.
- Nowhere indoors can you step off an edge and drop 2 or more blocks.
- With a different plan on each floor, no floor overhangs the one below unless overhangs are turned on.
- A virtual player walks from the ground floor (walking, stepping up, short drops, ladders) and reaches every room on every floor, and the basement.

**Atrium**
- The well is open from the ground floor up to a skylight.
- Every gallery edge is railed.
- Every room stays reachable and lit.

**Service floors**
- Each crawl space is closed around its edge.
- It is clear to its set height.
- It is lit.
- Its ladder reaches it.
- Its outside corners are cut at 45° in line with the walls.
- The stairs still join every floor.

**Overhangs and pillars**
- No part reaches more than the set overhang past the ground floor.
- No unsupported part is far from a pillar or the floor below.
- Pillars reach the ground.
- Pillars are full blocks, not round ArchitectureCraft pillars.
- A pillar under a 45° cut corner is cut the same way all the way down.
- Pillars of the same floor are at least the set spacing apart, and wider spacing means fewer pillars.
- A pillar's base and capital are either complete and fully under the floor above, or left off.
- No pillar or base block has air under it, and the base sits at the very bottom of the pillar.
- Every capital block has a full ceiling block above it, or a matching slope (checked in 40 random setups).
- Base and capital blocks only sit right next to a pillar, and they only use slopes when ArchitectureCraft is on.

**Slopes and ArchitectureCraft shapes**
- Ceiling chamfers are solid against the wall and open away from it.
- Corners and roof edges use the right shapes, facing the right way.
- Roof edges never overhang: every shaped block stands only on solid parts of the block below it.
- Cut outside corners get a bevelled corner piece that meets both edge slopes face to face.
- The shape geometry matches ArchitectureCraft's own models.

**Circular rooms**
- They are round, reachable and usable, and domed where open above.
- They have flat roofs when asked, and under an upper floor.
- The stairs still join the floors.

**Pavilions**
- The separate blocks are joined by hallways of the set length, with open ground between.

**Randomizer**
- Every pick stays in range.
- The app finds a usable base within its 15 tries.
- Locked settings are kept, and the other picks fit around them.
- Each floor gets its own room shape unless the room shape is locked.
- The usability check rejects bad bases, such as too many rooms for the footprint or a build above the world's height limit.

**Export and files**
- The schematic has the right sizes, block IDs and tile entities for glowing and shaped blocks.
- It works in both Schematica and WorldEdit, with ArchitectureCraft shapes saved the way the mod saves them and the right paste offset.
- The block catalogue is well formed.
- The page loads the current scripts (catches a forgotten `npm run stamp`).
