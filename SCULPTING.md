# Sculpting: what there is to build with

Look here before drawing anything new, large or small. Most of what a design needs is already made, and what is made for one design
belongs in these shared modules, not in the design's own file, when another could use it. Add a line here when you add one.

## In LittleTiles detail

A sculpture is a list of **parts**, the first on top. A part is `{ lo, hi, at(x, y, z) }`: the box it fits in, and the name of the colour at a
point, or null. Units are sixteenths of a block. An ink may be a name or a function of the place, which is how plates, rivets, bricks and
stripes are drawn. `'none'` cuts away what comes after it.

| To make | Use | From |
|---|---|---|
| Boxes, balls, limbs and bent pipes, rods | `block`, `ball`, `limb`, `bend`, `bar` | `grand-kit.js` |
| Anything turned on a lathe: domes, columns, chimneys, insulators (`many`: with flat sides) | `lathe` | `grand-kit.js` |
| Rings, tubes bent round, drums, boilers along x | `hoop`, `torus`, `drum`, `tube` | `grand-kit.js` |
| Gears that mesh, spoked wheels, a valve's hand wheel | `cog`, `mesh`, `valve` | `grand-kit.js` |
| Plates at any angle, hoppers and tubs, thin sheets, blades | `slab`, `taper`, `tri`, `blade` | `grand-kit.js` |
| Lattice masts, railings, warning stripes | `mast`, `railing`, `stripes` | `grand-kit.js` |
| Arms that bend and taper (cranes, claws), hydraulic rams | `girder`, `ram` | `grand-kit.js` |
| Links of a chain along any line of points | `chain` | `grand-kit.js` |
| Cables and chains that sag between two points (and their blocks) | `hang`, `hangPath`, `hangCells` | `grand-kit.js` |
| Rock, ore in a heap, crystals, coral, trees, scales | `crag`, `lump`, `heap`, `shard`, `fork`, `pine`, `scales` | `grand-kit.js` |
| Fire, lightning | `tongue` with `fire`, `bolt` | `grand-kit.js` |
| Copies: both sides, round a circle, moved, turned, scaled, set at an angle | `pair`, `mirrored`, `circle`, `shift`, `spin`, `scaled`, `posed`, `look` | `grand-kit.js` |
| Uneven colour and places that are the same every time | `noise`, `chance` | `grand-kit.js` |
| Bricks, hot metal, dials, sparks, steam, a tilted ladle | `brick`, `hot`, `dial`, `spark`, `cloud`, `tipped` | `figures-works.js` |

Colours are names of `inks` (`standing.js`): `body` and `ink` are the plan's own blocks, `accent` its accent, `glow` its light; then `iron`, `gold`,
`copper`, `dark`, `gray`, `ash`, `pale`, `wood`, `red` … and lights such as `amberlight` and `whitelight`. Themes swap some of them for their own.

**To put one in the world:** `artGrid(key, make, [blocks along, up, in, …, cut])` (`art-grid.js`) paints the parts into blocks once and remembers
them. Ask `any(i, j, k)` for the blocks that hold something and `at(i, j, k, x, y, z)` for a colour, and hand each block to `put` in `features.js`.
`planSurround` in `surrounds.js` is the example, with pieces turned to all four sides and mirrored. A cut of 2 is right for most; 1 is for
what is looked at closely, and costs more tiles. Give the function `half: true` when the cut is 2. For something of more than about 10 blocks use `bigGrid` instead: it takes room only where there is something, works out one half of what is mirrored (`twin`),
and cuts parts marked `coarse: true` in fours (`coarse: 8` in eighths, for what is only seen from far below). `pieces` divides a large part so it paints quickly. `sculpt` in `build.js` (`hallKit`) sets either kind down.
A base may have 500,000 tiles: keep one feature under 250,000 on the largest base (256 by 256). What grows with the base is seen from further off, so use `bigMix` for it (below). A centrepiece or monument needs none of this:
its parts go in a `figures-*.js` file.

## In whole blocks

Do not leave out this version: it is what is seen with fine detail off. For something large, draw the same parts plain (broad bands of colour a block wide or more,
no grooves or bolts; `plain` in `feature-art.js`), out of ArchitectureCraft's shapes:

- **Rings, arcs, discs, pipes and hubs: `roundBand`** (`art-grid.js`). It lays a true curve out of the 1:4, 1:3, 1:2 and 1:1 slopes. The curve has to lie flat along two of the
  axes, so set arches in line with the blocks; for something on the diagonal use straight bars (next). A line of light along one is a band of its own standing out from the side, never cells picked by colour (they show as steps). Lay it on whole blocks, and keep two bands on one layer
  at least two blocks apart: a block holds one shape, so where two bands share one, or a band is let into a surface, a gap is left (`shellOf` in `feature-art.js`).
- **Arms, trusses and joints that run cornerwise: `trussBars` and `barCells`** (`bars.js`). A bar is perfectly smooth if it stands up, lies level along the diagonal, or rises one block for each block it
  goes along and across (35 degrees); no other angle is. So bend an arm at a joint (way `'drum'`) instead of curving it: a curve out of steps like these comes out lumpy. Thickness and the start of a slanting rail
  have to be whole blocks, or the rail vanishes. `trussBars` gives four rails, with or without braces, `barEnd` where a run ends, `barCells` the blocks (on all four sides at once), and `cellParts` the same
  blocks as parts, for a bolt or strap that shares a block with one. The star's claws are the example (`railCells`, `clawParts` in `feature-art.js`): slopes for the rails, tiles for braces, joints, rams and tips.
- **Everything else: `bigBlocks`** (`art-grid.js`), which cuts each block to the corners it shares with its neighbours (`cornerShape`), so nothing points the wrong way. It is good for flat faces
  along (1,0,0), (1,1,0) and (1,1,1); a slanting limb comes out lumpy.
- **A ball: discs of `roundBand`, one for each layer**, in one colour (spots show as squares), as the star in `starBands`. A gem of flat faces does not read as round.
- **A large thing with fine detail: `bigMix`**: the smooth body in shapes, which cost no tiles, and LittleTiles only on joints, coils and collars (`starDress`, `ringNear`). Where the two meet, let the
  fine part fill the rest of its blocks with the body it stands in (`inBand` says where that is), or gaps show. With `loose` it keeps fine parts wherever no slope stands,
  so rams and rods can hang off a smooth arm (`smallNear`). At a middling size put `strapped` bands round the body, which follow its slopes, so it isn't bare.
- **Any other closed body, or one that leans two ways (a cooling tower, a funnel): `fitShapes`** (`fitshapes.js`). Say what is inside it, and every block on its surface takes an ArchitectureCraft
  shape, all chosen together so that they meet. `steps` over `cells` says how well it went: below 0.07 looks smooth. The form matters as much as the fit: lean 45° at a time, on flat sides, as
  `tapers` (`yard-art.js`) does, since a gentle lean across a corner has no shape and comes out scalloped.
- **Too small for slopes:** a rail or arm of slopes is at least a block thick, so below some size it is too fat and runs into what stands beside it. Draw it all in fine detail there (`bigGrid`; `bentClaws`, `latticeParts`),
  and measure the room between the parts at every size a base can have (`gapOf` in `feature-art.js`), not only at the one in the picture.
- **Something that stands on a sloped roof:** `slopeOver(roof, u, v)` (`halls.js`) gives the height of a hall's roof at any place in a block. Cut the foot of the sculpture off at that height and draw the slope itself
  under it in the blocks they share, so it meets the roof in a clean line with no steps or slits (`housingParts` in `feature-art.js`, set down in `layStar`).

**Never pick a shape for each block on its own by what fits it best: the slopes end up pointing every way.** For something small, place the shapes by hand:

| To make | Use | From |
|---|---|---|
| Slopes, hanging slopes, hips, pipes and posts any way round, balls, round corners, in a piece written once for all four sides | `shapesAlong` | `shapes.js` |
| A single slope or corner towards a compass side | `wedgeUp`, `cornerOutUp` … | `shapes.js` |
| The shape with just these corners of its block | `cornerShape` | `shapes.js` |
| Any shape so that it fills what you say | `orient` | `shapes.js` |

A round thing 3 blocks across is four `quarter`s round a cross of full blocks. Mark a shape that is meant to stand alone with `cut: 'round'`, or
it counts as a slope that lines up with nothing.

## Ready-made for works and rooms

| To make | Use | From |
|---|---|---|
| The Catwalks mod's gratings and columns, Modern Markings' lines and arrows, and how they turn and draw | `catwalkId`, `catwalkMeta`, `markId`, `hallMarks`, `modBlock` | `modblocks.js` |
| A cooling tower of any width, and the pipe between two | `towerGrid`, `towerBlocks`, `linkGrid` | `yard-art.js` |
| Storage tanks, gas holders, silos, water towers, a headframe, a pipe bridge of any length | `yardGrid`, `yardBlocks` | `tank-art.js` |
| A straight stretch of catwalk outdoors, `LEVEL` blocks up, the railing that ends one, and where it meets a tank or tower | `yardGrid.walk`, `yardGrid.cap`, `yardReach` | `tank-art.js` |
| A stair winding up something round, with its rail | `windingStair` | `tank-art.js` |
| Anything round and closed up to about 9 blocks wide in blocks and slopes: from its heights and widths (lean one in for one up) | `turned` | `tank-art.js` |
| Track, trains, a loading tower, crates and barrels on a platform | `railTile`, `laySiding`, `goods` | `surrounds.js`, `surround-art.js` |
| An Art Deco wall of dials, a horseshoe desk, a ceiling of light | `layDeco` | `deco-room.js` |
| Setting a large fine-detail grid down in a base | `setGrid` | `build.js` |

## Ways through open space

- **Catwalks: `planCatwalks`, `catwalkLevels`, `dressCatwalks`** (`catwalks.js`). Finds level runs, stairs and junctions through any space it can ask about (a hall, a court, a cave):
  give it what is free, where a way may end and the layers of the floors. `dressCatwalks` adds which edges need a railing, lamps and pairs of legs; `layCatwalks` in
  `build.js` sets it down in blocks. `deckTile` and `stepTile` are a block of open grating and of open treads in tiles, and the `catwalk` section in `railings.js` is its railing.

## To look at it

- `tools/detail-pictures/choices.html` (served by `serve.mjs`): `await view([{ label, s: settings, w: { yaw, pitch, at, up, size, k, cut } }], { width })`
  draws any plans from any place, side by side. Look from close by and from far off, in a steel theme and a brass one, with fine detail on and off.
- `tools/oddities/look.mjs`: `look(settings, result)` finds pieces that float, touch nothing, or are not mirrored.
- `tools/test-base.mjs`: writes a base as a `.schematic` for a test in game, from settings and a theme's name; give it another version's `docs` folder to compare old and new.
