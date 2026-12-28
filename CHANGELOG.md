# Changelog

All changes to the GTNH base planner, newest first, since the planner app began on 8 December 2026.

## Version numbers

From 1.0.0 the planner uses [semantic versioning](https://semver.org/): MAJOR.MINOR.PATCH. The planner's "public interface" is its share links, project files and settings.
- **PATCH** (1.0.1): fixes. A fix may change how an existing plan builds, where it was wrong before.
- **MINOR** (1.1.0): new options, designs, layout styles or tools that leave existing plans as they were: new settings start switched off for old share links and project files.
- **MAJOR** (2.0.0): a change that breaks existing plans on purpose, such as old share links or project files no longer loading, or building a clearly different base by default.

The version shows at the foot of the planner page.

## Unreleased
- **Bases with fine detail build in about half the time**, in the planner and the mod: how each block is cut into tiles is worked out faster and remembered, and the large monuments are drawn faster. Every base comes out the same.
- **Tunnels run into each other** like arched ceilings: where two meet, both vaults join in one open crossing with ribs along the line between them, and at a corner the tunnel bends. A way in from outside is a round portal with a fanlight. Before, one tunnel stopped at the wall of the next, and some short ones had no glass at all. The domes of the round bays had holes where the tunnel ran into them. In the white look, the beams and the skylight now open out round the bay, in place of a flat disc on top. No wall lanterns hang on the glass.
- Fixed: with tunnels in place of streets, a tunnel could pass right in front of a building and leave its front door facing the tunnel's wall. The door now opens into the tunnel, or moves to another side.
- Fixed: stairs could come up across a gallery, with the railing round them from wall to railing, so you had to walk all the way round. They now stand where there is a way past, whenever the base has such a spot.
- Fixed: at the corners of a Town square, some front doors opened into a gap between two buildings that was walled up at both ends. The way along to them stays open now, and a door with a better wall to stand in moves there.
- Fixed: a grand hall's glass tower floated above the base where the floors over the hall were set back. It stands on the roof over the hall now.
- Fixed: where a corridor runs into a higher core, the core was open to the sky above the corridor's roof.
- Fixed: a corridor carried on to an atrium could meet it in three narrow gaps instead of one doorway.
- Fixed: in a pyramid one floor high, the star shafts' lamp and the light slot's pane could hang in an open doorway.
- Fixed: some gaps 1 block wide between a tunnel and the buildings beside it were left open.
- Fixed: in a small Ring with wide corridors, the core had no way in.
- Fixed: a grid showed on monuments and centrepieces, at the edge of every block of gold, iron or a glowing colour. They are cut from plain colours now, lit from inside.
- Fixed: with a monument in a grand hall, the rooms of a Cross or Pavilions base were squeezed to make room, which left doorways 1 or 2 blocks wide. The plot grows instead, and every room keeps its size, upstairs too. Doorways into courtyards are 2 or 3 wide.
- Fixed: in a Cross, a corridor could meet a wing right at the wall between two of its rooms, which cut its doorway down to 1 or 2 blocks. Upper floors avoid doorways cut narrow by the walls below.
- Fixed: a tunnel could put a glass pane across a doorway, and the stair up the front of a pyramid could wall up the doorway under it.
- Fixed: gaps to the outside round an atrium's skylight, beside glass roofs over a corridor, and where a tunnel met a building.
- Fixed: upstairs, corridors that led nowhere or ran alongside the atrium's gallery, and wings cut off where corridors are 2 wide or bridges float.
- Fixed: gaps 1 block wide between buildings. The two walls now join.
- **Randomize** no longer puts a roof comb on bases that aren't temples. You can still switch one on yourself.
- Bases with fine detail use far fewer different blocks: what is cut alike counts as one.
- **Pieces of your own** as centrepieces and monuments, in the Tiles tab under **Your own**. Build something in the game, save it with WorldEdit or Schematica, and add the file: LittleTiles, ArchitectureCraft shapes and full blocks come back as you built them. Or add a **3D model** (.obj, .stl or .vox) and choose how large to make it.
- **Glazed tunnels** also cross the courtyards of Ring and Cross bases. A glass courtyard roof stays where it was set, so rain stays out.
- **Tunnels in place of streets**, for the Cityscape, Village, Town square, Suburb, Warehouse and Industrial layouts, in the Tiles tab under Outside (off at first). A glazed tunnel runs down the main street, or round the square, and others lead to the front doors, so you can walk between the buildings under cover. The roads become lawn.
- **The Rooms tab is easier to use:** find a room by name, or show only the rooms you changed. In the list a room opens right where you click it. Floors, centrepieces and machines to fit are picked from pictures, and the map shows room names. Corridors and tunnels can have **colours of their own**.
- Fixed: with a monument set to stand in a grand hall, **Randomize** mostly gave up after 15 tries. Now it picks layouts a hall fits in, unless the layout is locked. If none fits after 4 tries, it takes a base with the monument outside and says so.
- No lanterns hang where a corridor has a glass ceiling. Before, the lanterns stayed and that corridor lost its glass.
- **A black hole** among the monuments: a disc of fire with its light bent over the hole, two jets, and a star being torn apart.
- Slopes along a wall no longer stop short in the air where a monument's court cuts them.
- Dirt paths stay paths when WorldEdit pastes a base into a hillside, with the mod in the game.
- **Doors that open**, in the Tiles tab: click one and it swings open, click again and it shuts. Outside doorways, inside ones, or every doorway. Ten designs that follow the theme, and two large ones for doorways 3 blocks wide or more: a **garage door** that tips up under the ceiling, and a **round vault door**. They need the Base Planner mod in the game, which tells LittleTiles where each hinge is.
- **Chairs you can sit on** at every desk (benches and sofas too), **beds you can sleep in** and **ladders** in the theme's own look. These need only LittleTiles.
- The example pictures in the galleries are twice as sharp, so the large preview is no longer blurry.
- **The Plan and Details tabs work with pictures too:** Plan shows the layout as a picture, with **Change** to pick from all 16, and lists only what that layout uses. In Details, click a part of a building to see its settings. Each setting opens a gallery with a picture of every choice. The castle options are now in the Plan list, not in a window of their own.
- **The Tiles tab is easier to use:** click a part of a room in a picture (walls, floors, windows, outside and so on) and only that part's details are listed. Each detail opens a **gallery** with a picture of every choice, 380 in all. **Off**, **Match theme** and **By hand** are three buttons, and changing one detail of a theme's set keeps the rest of it. The setting finder looks through the choices too: try "gears".
- **Courtyards drawn anew:** a garden with flower beds, hedges and trees round a fountain, a pool with trees in its corners, a statue in a colonnade, and in place of the tech yard a **greenhouse**, with rows of crops under lamps. Trees have trunks one block thick.
- Fixed: doorways stand in the middle of the corridor they end, and look the same on both sides. A doorway in a short wall may be one block wider than set.
- Fixed: furniture, desks, centrepieces and plants could stand at the foot or the top of stairs. The 3 blocks there stay clear, 2 more to each side, and 2 round a ladder.
- Fixed: no giant flowers grew in a courtyard that goes round a corner of the core.
- Fixed: a courtyard with a monument in it has no glass roof for the monument to go through.
- Fixed: with furniture on, a plan whose blocks were picked by hand, not from a theme, could not be built.
- Fixed: upstairs, a spiral stair could open onto a corner cut at an angle, with no way past it.
- Fewer lanterns, farther apart, and far fewer roof vents, over rooms only. Each loading bar shows its own number.
- **Utopia** has smooth porcelain down its corridors in place of leafy blocks.
- **Lanterns for every theme**, in place of one design for all: 40 wall lanterns and 23 hanging ones, five and three for each kind of theme, lit in its own colour. Each corridor has the next design.
- **Details that match the theme**, in the Tiles tab: with **Details** at **Match the theme**, each of the 23 themes brings its own set of fine detail, such as lanterns, vaults and rose windows for Castle, and gauges, gears and riveted ribs for Steam era. They change when you change the theme. Switch to **Chosen by hand** to start from the set and adjust it.
- **Randomize and fine detail:** with **Match the theme** on, each random base gets the details of its new theme, now and then a monument, and round crossings where corridors allow them. With details chosen by hand it leaves them alone, as before.
- Fixed: no centrepiece or floor medallion in the core of some themes (Research lab, Utopia, Arcane sanctum), whose floor or floor lamps are special blocks.
- Fixed: with a monument on each side of a mirrored plan or a very large one, round crossings were left behind when the plot grew: domes in the wrong place, or an error.
- After you change a block by hand, the theme's name stays (**Castle, changed**), and what suits the theme still follows it.
- **Monuments**, in the Tiles tab under **Big structures** (off at first): one great sculpture on a stepped base, with pylons and paving. All 66 designs are drawn anew, much larger and finer than the centrepieces, 12 to 35 blocks across, such as a world held by a giant, a brain on towers of servers, a dragon and a block of ground with a drilling rig. It stands in a courtyard, before the main entrance, or in a **grand hall** open to the roof. A base more than 150 blocks across gets a second one.
- **Glazed tunnels between pavilions**, in the same place (off at first): rounded glass tunnels with ribs and lines of light in place of the plain glass hallways, in three looks, with round bays in the longer ones.
- **Corridor ceilings**, in the Tiles tab under **Carved detail** (flat at first): **vaulted**, with ribs, lines of light and a round light where corridors cross, or **glass** roofs over the corridors with open sky above. The look follows the theme.
- **Round crossings**, in the Layout section (off at first): on Ring and Grid layouts, corridors open into a round space where three or four of them meet, with a dome over it if the corridor ceilings are vaulted or glass. Rooms move and grow to make space, so the plot comes out larger.
- **A catalogue of every ArchitectureCraft shape**, with a picture: [SHAPES.md](SHAPES.md).
- **Furniture along the walls**, in the Tiles tab (off at first): 34 pieces, 5 or 6 for each theme, such as server racks and vessels of lit liquid in labs, a boiler, clockwork and a stove for steam, a hearth and armour in castles, a mummy case and offerings in tombs, and a kitchen and a sofa in cities. Room names count too.
- **Flowers and benches in tiles** (each off at first): **window boxes, planters and hanging gardens**, **giant flowers** 4 and 5 blocks high, **moss** in worn stone with **fallen leaves** under trees, and **benches outside**.
- **A look for each courtyard**, in the Rooms section, on the page and in the mod: garden, water court, monument court or greenhouse.
- **Your own pattern**, in the Tiles tab (off at first): draw it on a grid of 16 by 16, on the page and in the mod, in 15 plain colours, 14 that glow, the theme's block and the room's light colour, with **Mirror**, **Erase** and **Clear**. It goes into floor borders, floor medallions, wall panels, accent bands, ceilings and the outside walls. **Each of them has a drawing of its own**, and the page can copy one from another. A plan made when they shared one drawing keeps it in all of them.
- **More patterns in tiles** (each off at first): **Knotwork** and **Loading bars** for the accent bands, **Ceiling patterns** (coffers, lines or circuit lines round the edge), a **Pattern along the outside**, and a **Colour of the patterns**.
- **Waves** and **Patches**, two uneven blends for gradients.
- **Windows inside** (Details, off at first): glass in the walls between rooms and corridors, between rooms, or both. Randomize picks it now and then.
- **Windows and arches in tiles** (off at first): **Round arches** and **Stone tracery** for window frames, frames and stained glass in courtyard and inside windows too, **Ribs across corridors**, **Arches between pillars**, and a floor medallion of **stained glass, lit from below**.
- **Signs in tiles** (off at first): **Names on the buildings**, over each building's own doors where a base has several, and **Direction signs** hung where corridors meet, with arrows to the nearest rooms each way.
- **Line colours** in the Tiles tab: 14 colours for the thin lines and, apart, for the slim light bars. **Ceiling lights** can be framed panels two blocks long. **Lit stair edges** also go on spiral stairs, a tomb's way back and a pyramid's stairs.
- **Inside the courtyards** (Details, off at first): small doorways into every courtyard 7 or more blocks across, on Ring and Cross plans, and a **garden**, a **water court**, a **monument court** or a **greenhouse** inside, or one to suit the theme. With Fine detail on, their lamps, fountains and middle pieces are made in small tiles, and plants grow there.
- **Fine detail**, a new tab, **Tiles** (off by default): the neon trim and the wall light bars as lines 2 sixteenths of a block wide, instead of full blocks or beside them. They are made with LittleTiles: coloured lines set into the walls in a dark frame, with a lamp hidden behind them. The trim line runs on round corner pillars and angled corners, and the wall's coloured stripes run right up to a slim bar.
- With Fine detail on: **ceiling lights** as sunken panels in a frame, plain or with slats, a line **over each outside window** and a line **round the roof edge**.
- More lights in tiles: lines round doorways and windows, double light bars, cove lights, long ceiling slots, floor edge lines, lit pillars and stair edges, and wall and hanging lanterns. **Amount** sets where they go, and **Most tiles** (500,000 at first) leaves whole kinds out of a base that would slow the game down.
- **Carved detail**, in the Tiles tab (each off at first): **room signs** with the room's name in pixel letters beside its door, on boards with cut corners, emblems and circuit lines, **floor borders**, **window frames**, grooved or fluted **pillars**, **wall panels**, lines along the skirting, **thin railings** and **roof vents**.
- **Tech patterns** (each off at first): futuristic line work that runs over several blocks at a time, with lines that can glow. 18 designs for the accent bands (circuit lines, angled plates, hazard stripes, chevrons, gauges and bar graphs), five **tech frames** for the wall panels with emblems, circuit boards or bar graphs inside, light strips on the pillars, **crests over doorways**, and circuit lines or hazard stripes set into the floors. Designs on walls are **sized to the wall**, with lines that join them and plain wall between, and make way for wall lanterns; "How much of the walls" sets how often they come. Tech strips stay inside; corners cut off at an angle have one, on the middle step.
- **Showpieces**, in the Tiles tab (each off at first): six **floor medallions** set into the middle of rooms, **screens** on the walls, a **floor map** and a **list of rooms** with arrows inside the ways in of buildings with four rooms or more, **map signs** outside at crossroads and turns where a layout has roads, paths or open yards, and a **building sign** with a name you type. Wall panels can also have **hieroglyphs**.
- **Sign letters** on large signs are drawn properly at each size, with serifs for castles, tombs and other old themes. Lists show whole names, and nothing on a sign runs into its name.
- **Standing pieces**, in the Tiles tab (each off at first): six **centrepieces** for the middle of rooms (ringed planet, orrery, obelisk, jackal, knight, sentinel), **desks** with keyboards and displays, **banners**, **hanging chains** and **worn stone**.
- **Many more centrepieces**: server racks, hologram globe, reactor core, plasma ring, robot arm, tesla coil, satellite dish, rocket, energy crystal, quantum computer, terrarium (three gardens), fountain and the GTNH emblem. The setting can give a mix from one family, **To suit the theme** also goes by the room's name (a Server room has racks), and each room can have its own in **Rooms**.
- **Space centrepieces**: gas giant, moon with a lander, living world with town lights at night, lava world with its core showing, twin worlds, black hole, galaxy, armillary sphere and space station.
- **Statues and animals** as centrepieces: dragon, lion, owl, howling wolf, phoenix, serpent, leaping whale, griffin, wizard, astronaut, pharaoh, sphinx and temple cat. A Library gets the owl, a Vault the dragon. Their sand and copper colours are flat dyed concrete, with no lines where blocks meet.
- **Nature and water centrepieces**: reef tank, tall aquarium, basin with a jet, bonsai, great lotus in a still pond, tree with a bench round it and giant mushrooms with lit gills.
- **Gems and art** as centrepieces: crystal clusters, geode, floating shards, ore samples, turning cubes, an endless knot, gears, hourglass, open book and chess pieces, with a mix of their own.
- **Centrepieces for steam, tombs and the sea**: beam engine, sarcophagus, winged scarab, jungle idol, anchor, and a shell with a shining pearl.
- **Centrepieces light up**: the lights on server racks, the plasma, the reactor's core, the hologram, the coil's sparks and small touches on the others really shine.
- **Centrepieces** face their room's main doorway, and no two planets in a row sit the same way.
- **Desks** stand in about one room in three, where people would work, and suit the theme: a scribe's table in tombs and temples, a writing desk in castles, a workbench in workshops. **Banners** carry signs of the theme and now also hang in rooms an odd number of blocks wide, and **hanging chains** end in lanterns, bells, crystals, hooks, cages and more.
- **Stained glass** in the outside windows, in the Tiles tab (off at first): one picture over each whole window, from narrow strips to 4 blocks wide. 13 designs, picked by theme or by you: rose windows, sun and lotus, moon and stars, shells, circuits, gears, planets, flames and more, mostly clear or in full colour. The coloured panes are flat dyed glass, with no lines where blocks meet.
- **Outdoors, castles and tombs**, in the Tiles tab (each off at first): lantern posts or blades of light for street lamps, fountains as wide as suits their pool, with two or three bowls, tapered obelisks with signs, ram statues along a necropolis's avenue, footbridge railings, kerbs, drains and dashed road lines; capped battlements with arrow loops, a portcullis with iron points, and a drawbridge of boards on chains of links; arched niches with things in them, a carved sarcophagus, and glass roofs with thin ribs or a stained glass picture. They suit the theme.
- **Detailed railings** (Tiles tab): stairs and spirals get a railing that follows the steps, with a post at its foot, in place of a wall of railing blocks. Turned balusters, glass with a line of light, pipes or a stone parapet, to suit the theme.
- **Plant life** (Tiles tab, each off at first): potted plants and little trees in the corners of rooms and beside the ways in, ivy, wisteria round doorways, hanging baskets and roots through the ceilings of tombs, and flower beds, hedges, grass, reeds and lily pads outside. What grows suits the theme: palms and papyrus in tombs, thorn trees in the Nether, chorus in the End, tanks of seedlings in labs.
- The lines show in every view, turn with the build, and are in the schematic. The materials list counts the blocks they are cut from.
- **Notes:** Schematica's hologram shows Fine detail from version 1.12.9-GTNH. Older ones draw empty cubes, and its printer can't place it. The in-game mod's new **Place tiles** does, from a survival player's inventory.
- **Carved shapes**, in the Tiles tab (off by default; ArchitectureCraft, not LittleTiles): **arched doorways**, free-standing pillars as **round columns** with a Doric, Ionic or Corinthian capital, and a **carved band** round the roof edge, plain or as a frieze.
- **A new Rooms tab:** a small map of the floor (or a list) with one editor under it, in place of a long list with every control for every room. Pick several rooms, a whole floor or every room of a kind and change them at once, copy a room's look to others, or reset a single room. Rooms that were changed have a dot, those picked are outlined in the Layers view, and a click on a room there picks it. Settings for all rooms fold away. The in-game mod has the same.
- **Clear windows**: themes that had vanilla glass, with its white streaks, now have Extra Utilities' Thickened Glass. Panes in window frames are Ender IO's Quite Clear Glass, with no streaks at all, and centrepieces have Botania's Managlass, which has no edges or streaks. Plans you already made keep theirs.
- **Changed:** **Reassign colours** keeps the sizes, floors and centrepieces you set for rooms. It used to clear them.
- **Changed:** a necropolis's statues stand about every 10 blocks, not every 4, with their backs to the causeway's wall and open ground in front of them.
- **Changed** (mod): the text shown while placing a base is drawn over other mods' displays in that corner, and is narrower.
- **Fixed:** lights in a lawn were glowing grass, which shows its side on top in the game. They are now a glowing paving stone, or a small garden light with Fine detail on.
- **Fixed:** a wall corner cut at 45° left a small three-sided hole in the ground beside it. The floor under it is whole now.
- **Fixed** (mod): **Build now** left out the parts of a base in chunks that were not loaded, so a base reaching past the view distance came out with pieces missing in GTNH. It loads them first now.
- **Fixed:** a floor design picked for a single room in **Rooms** had no effect. It does now.
- **Fixed:** with **Cut at** below ground level, the ground sank with the cut and hid the rooms of tombs, basements and crypts in the free view. It now drops out of the way.
- Fixed: with symmetry on, battlements, parapet lamps, ledges on corbels and arched ribs were not quite the same on both sides.
- Fixed: the Cut at slider jumped away from the mouse in some window sizes, and stuttered. The 3D view draws each step several times faster, and the free view follows it at once.
- Fixed: the gate passage of a castle with a barbican opened onto a drop on the floors above the barbican's roof.
- **Tombs have room to build in**: a pillared hall or burial chamber has one row of pillars round it, near its walls and clear of the doorways, in place of a pillar every 4 blocks all over it.
- Fixed: in cities, towns and other layouts with streets, the path to a monument outside could run through buildings. The street goes on out to it now, and it stands in line with the street.
- Hanging turrets on wizard towers rest on a carved corbel with Fine detail on (Tiles, Outside; every theme has it): a smooth cone with ribs and rings, lit in themes with neon outside, over a glowing drop. Before, it was a stepped cone that the pillar carving covered in small pillars.
- Fixed: a thin neon line turned into one full glowing block where a ladder stood in the corner behind it. The line runs on there now, and the block a ladder hangs on stays plain.
- Fixed: with a gradient on the walls, most worn edges were lost, and so were carvings and lines on pillars the gradient took in.
- A gradient no longer picks moss, coral, sand and other natural blocks for its steps, unless one of its own blocks is natural.
- Fixed: a monument in a courtyard could stand one block from the buildings round it. There is now a way round it, 4 blocks wide where there is room and never less than 2, and a necropolis keeps a court clear of small tombs for it beside the causeway, so it can be larger there.
- **The paved square in a castle without a keep** has a design of its own: a garden round a fountain, a water court, a statue in a colonnade or a greenhouse, to suit the theme or as set under Inside the courtyards. It was bare paving before.
- Fixed: a gap 1 to 6 blocks wide in the grass between a district and the monument before it, where its buildings overhang or stand on ledges. The lawn and the streets run on across it.
- Fixed: stairs could come out in a corner shut in by their own railing and the one round an atrium, or by the next stairs, with no way on to the rest of the floor. Stairs only stand where the way in and the way out lead on.
- Fixed: a mirrored warehouse district had two roads side by side with nothing between them, often not joined to each other, and wide gaps in its rows. It is laid out from the middle now: rows either side of a road, with a cross road through the middle. One that is not mirrored fills its plot better too, and the streets of a mirrored city keep an even distance.
- Fixed: the causeway between two buildings ran straight across the roads. It never crosses a street now, and the setting shows only for villages, towns and industrial zones.
- **Large courtyards are one grand design.** From about 34 blocks across they were the same small garden, pool, statue or greenhouse again and again. Now wide avenues lead to a round centre: a domed pavilion on an island, a great fountain, a monument in a ring of columns, or a glass-domed greenhouse. Round it lie different gardens, such as mazes, flower waves, ponds under trees and small temples. Smaller courtyards are as they were.
- Fixed: a light hidden in a lawn beside a street was a block of asphalt or sidewalk sticking out into the grass. It is a garden light or a paving stone now, as in the rest of the lawn.
- Fixed: a pyramid's temple room with a roof comb could be round with a spire or dome on it, and the comb became a huge wall through it. That room has a flat roof now. Combs over large rooms are taller and thicker, with wider openings, to suit the building.
- **Detailed pools and canals** (Fine detail, Tiles, Outside; every theme has it): a raised rim with rounded corners, a band along the waterline, lamps under the water, a pattern on the bed, posts at the corners and arcs of water over canals. Mosaic and carved stone in older themes, lines of light and a metal footbridge with glass rails in modern ones.
- Fixed: a footbridge over a canal of odd length stood one block off its middle, so mirrored canals did not match.
- Fixed: the free view drew the ground through the water, which hid the bottom of every pool.
- Courtyards are open to the sky by default now, and Randomize no longer adds a glass roof. Choose one under Details, Courtyards; lock it and Randomize keeps it. Plans you have saved or shared stay as they are.
- Fixed: a doorway to the outside could fill a wall from corner to corner, most often on a wizard tower's turrets, and had no frame. A block of wall stays on each side of it now.
- Fixed: a castle's path led to a blank wall where the keep's doorway was in a room to one side. The Keep is the middle room now, in line with the gate, with its doorway as wide as the path.
- Fixed: domes and spires over a tomb's buried rooms came up through the grass. Tombs have none now, and the building on the surface is flat-topped.
- Fixed: a grand hall in a round room cut a hole in that room's own dome. The hall's tower is the room's roof now.
- Outside windows with stairs, a railing or a pillar right behind them are left out.

## 1.36.1 — 2026-12-21
- Free view: no more shimmer and moiré when zoomed out. Far blocks show the average of their texture, and a block's edge no longer picks up the colours of another block's texture. Up close it looks as before.

## 1.36.0 — 2026-12-21
- Pyramid faces: **bands** of the Accent block every 3, 5 or 8 courses, **corner ridges** in the frame block, and a **capstone** glowing or in gold, glass or the accent block, 3, 5 or 7 across.
- **Light slot**: a glazed slot over a pyramid's front doorway, open through to the core, with a lamp in the core's far wall.
- **Sarcophagus** in a tomb's burial chamber or a pyramid's core, and a **serdab**: a closed cell with a statue looking out through a slit.
- Necropolis: the main pyramid **at the back of the plot**, **obelisks in threes** along the avenue, and **Mostly decoration**, where only the main pyramid has rooms and the other buildings are solid landmarks.
- Randomize picks all of these. They start switched off.

## 1.35.0 — 2026-12-21
- **Tomb world** pyramid plan: steep dark faces with glowing channels up the corner ridges and round each floor, a blade on every corner, a deep portal at the front and a glowing crystal on top.
- **Decay**, a new pyramid option: patches of worn blocks on the faces and outside walls, and a slope missing here and there on the steep plans, picked from the seed. The new **Worn blocks** part sets the block.
- **Tomb world** (black metal and obsidian with green light) and **Jungle temple** (limestone, mazestone, mossy stone brick, jungle wood and gold) themes.
- The Blocks list shows the Tower roofs part on pyramids and necropolises, whose faces and capstone use it, and its gradient.
- Randomize picks the new plan, Decay and the themes; a tomb world mostly wears its own theme, with crypt levels under it.

## 1.34.0 — 2026-12-21
- **Ziggurat** pyramid plan: buttressed terraces, a triple stair to a gate on the first terrace, and a shrine on top.
- **Nubian** pyramid plan: faces twice as steep, so more floors fit on a small plot, and a chapel behind a pylon at the front.
- **A triple stair**, a new choice for Outside stairs on any pyramid with terraces: one flight straight out from the front and one along the wall from either side, meeting under a gate.
- **Top**, a new pyramid setting: a capstone, a landing platform with a ladder up to it, a temple room, or a temple room with a roof comb, on any pyramid plan. Old plans keep the top they had.
- A ceiling gradient that runs out from the middle of each room, or floor by floor, now follows the room under the ceiling; with floors above, it followed the floor above.
- Randomize picks the new plans, stairs and tops. It no longer asks for a Grand Gallery in a necropolis, where its flights seldom fit.

## 1.33.0 — 2026-12-21
- **Randomize picks pyramids, tombs and necropolises**, each about as often as any other style, with their plans and options, and often in the Desert tomb theme. Mirrored bases get no tombs, which can't be mirrored.
- Randomize now and then adds the pyramid features to any layout: corbelled ceilings, wall niches, obelisks, talud-tablero, roof combs, ridge lines, the panelled wall, the causeway and crypt levels.
- Tombs with stair halls have stairs on every level; some had a ladder.
- Satellite pyramids are built smaller, down to 9 across, where the full size doesn't fit. A necropolis whose pyramid has outside stairs often had none.
- A mirrored necropolis matches left and right with round rooms, any doorway width and a mortuary temple of several rooms.
- On a pyramid with stairs up each side and a talus, the talus no longer stops open at the passages under the stairs.
- Machine pads keep their walkway clear of the inner corner in L-shaped rooms, where a pad could touch or run into the wall.
- The Rooms list no longer offers room sizes on pyramids, tombs and necropolises, where they never did anything.

## 1.32.0 — 2026-12-21
- **Crypt levels below ground** (Floors), up to 4, for every layout style but the Tomb: under the building, or under its basement, long galleries with rows of small crypts either side, for single machines or storage, with a flight of stairs down to each level. Off by default.
- The earth fill works with crypt levels too.
- Pillars standing on the ground beside a building with a basement no longer count as slopes that stop short, and in districts a dark stair step is now lit from the floor beside it.
- A castle with a moat and a basement no longer has its basement stairs buried in earth.

## 1.31.0 — 2026-12-21
- **Causeway between two buildings** (Details) for the district layout styles other than castles and the Necropolis: a paved way raised a block, with a wall and lamps along each side, from one building's outside doorway to another's. Where it crosses a street the walls stop and steps go up on both sides. Off by default.

## 1.30.0 — 2026-12-21
- **Panelled wall with false doors** (Details, Roof and defences, with the perimeter wall) for every layout style with one: a buttress every 4 blocks, every other one lit, and a false door every 16 blocks along each side. Off by default.
- A perimeter wall with its gate on the east side no longer has a second set of gate posts on the west wall.
- Bases build about 30% faster, block for block the same as before.
- The 3D view draws faster, most of all on large bases, and rooms no longer show faintly through the seams between roof blocks.
- The cut and layer sliders redraw at most once a frame, so they keep up better on large bases.

## 1.29.0 — 2026-12-20
- **Glowing ridge lines** (Lighting) for every layout style: each outside corner of a building glows from the ground to the roof, and the top of every outside wall glows along the roof edge, glowbrushed in their own blocks. Off by default.

## 1.28.0 — 2026-12-20
- **Roof comb on the core room** (Details, Roof and defences) for every layout style: a pierced three-tier crest with glowing top courses on the flat roof of each building's core room (or its largest rooms), along the room's longer side. Off by default; a temple keeps its own Roof comb.

## 1.27.0 — 2026-12-20
- **Talud-tablero plinth** (Details, Roof and defences) for every layout style, in place of the talus: along the outside of the ground floor's outer walls, a sloped course under a framed panel, 4 high, ending in posts at doorways and corners. Off by default.
- A pair of obelisks before a door stands further out where an upper floor overhangs the doorway.

## 1.26.0 — 2026-12-20
- **Obelisks** (Details, Roof and defences) for every layout style: one alone in the middle of each plaza, lawn, yard and open courtyard, three together in a row (the middle one taller), or a pair before each outside door (the plot grows to fit them). A mirrored plan's obelisks mirror with it. Off by default.

## 1.25.0 — 2026-12-20
- **Lit niches in corridor walls** (Lighting) for every layout style: a lamp set into the corridor walls under a frame block, every 4 blocks along a straight wall, never beside a doorway or in a window, light bar or band. Off by default.

## 1.24.0 — 2026-12-20
- **Corbelled corridor ceilings** (Details, Floors and walls) for every layout style: along the walls of each corridor 4 or more high, the top steps in twice on upside-down stairs. Off by default.

## 1.23.0 — 2026-12-20
- **Necropolis** layout style: a pyramid (with the Pyramid settings) with a mortuary temple before it, a causeway (walled, or a plain path) to a valley temple at the plot's south edge, **satellite pyramids** (0 to 3) under pyramid roofs, a **sacred lake**, **mastaba rows** of one-room huts, an **avenue** of statues or obelisks, and an **enclosure wall** (single or double, panelled, with false doors), the valley temple its gate. Parts that don't fit are left out with a note. Not in Randomize yet.

## 1.22.0 — 2026-12-20
- **A stair up each side** for step pyramids and temples (Outside stairs), as on El Castillo, each ground floor doorway behind one kept open by a passage under the foot of the stair. With **Mirror both axes** on, a step pyramid with an outside stair or a temple gets a stair up each side, so the stairs are mirrored too; mirrored front to back, up the front and the back. Inside stairs are unchanged.

## 1.21.0 — 2026-12-20
- **Temple** pyramid plan: a step pyramid with talud-tablero along the foot of each floor's walls (a sloped course under a framed panel), a stair up the front with a glowing serpent head at the foot of each balustrade, and the top floor one temple room. New **Roof comb** setting for a temple: a pierced, three-tier crest on the temple room's roof (which then stays flat, even with Pyramid roofs on). Off by default; Random still picks only a true or a step pyramid.
- A perimeter wall round a pyramid with a stair up the front or an entrance passage stands 6 out from its foot (the plot grows), so you can walk round it and up the stair.

## 1.20.0 — 2026-12-20
- **Tomb** layout style: a building on the surface (a mastaba, a pylon gateway, a rock-cut front in a mound, or a pyramid) over 1 to 4 levels dug into the ground, with earth all round. Each level has a stair hall, a passage with side chambers (or rows of crypts with **Crypt halls**) and a pillared hall; the deepest ends in an antechamber and the burial chamber. **Going down** by **descending corridors** (each level further along the plot, with a way back up from the burial chamber) or **stair halls** (levels stacked under the building). **Plan shape**: straight, bent, or a cross-shaped burial chamber. **Well shafts** across the passages. Not in Randomize yet.

## 1.19.0 — 2026-12-20
- **Pyramid extras** (all off until set): **A stair up the front** of a step pyramid; an **Entrance passage**; the **Grand Gallery**, a great stair through a true pyramid's floors; **Tomb details** (corbelled corridors, lit niches, false doors); a **Hidden chamber** under the core; **Shafts** and **Relieving chambers** in a true pyramid.
- **Randomize** no longer puts bartizans on bases that aren't castles, where they mostly looked out of place. Castles still get them, and you can still tick Bartizans by hand on any building.

## 1.18.0 — 2026-12-20
- **Pyramid** layout style: each floor stands in from the one below. A **true pyramid** has smooth 45° faces (stepped with "Pyramid faces: stepped", or with ArchitectureCraft shapes off) rising from the ground floor's walls to a glowing capstone, with a lit, walkable space under the faces round each floor. A **step pyramid** has open terraces round each floor; **Terrace depth** sets how far each floor steps in. Pick the plan, or leave it on Random to pick it from the seed.
- **Pyramid chambers**: a core in the middle, a corridor round it, passages out to the middle of each side and chambers (or halls and galleries) in the four quarters. **Floor plan** gives every floor these chambers or another room style (Spine, Campus grid, Cross). Each floor above the ground has doorways out onto the space under the faces or the terrace below.
- **Desert tomb** theme: sandstone walls with scribbled bands, gold trim and a gold capstone.
- Randomize does not pick the Pyramid style or the Desert tomb theme yet.

## 1.17.0 — 2026-12-20
- **Room sizes** (Rooms list): give a room its own width × length inside, or pick **Fit a machine** for a multiblock; walls move until the room is that size, and where they can't give enough the plot grows to fit (up to 400 blocks, though the Width and Length boxes stop at 256 and Randomize keeps to 300), on mirrored plans too. A room's mirror images share its size. On an upper floor, the ground floor grows under a sized room that needs it. In a district, each building can be given a size too, and the district grows to fit.
- **All rooms** (top of the Rooms list): one size for every room at once. Smaller rooms grow to it as far as the plot allows, larger rooms keep their size, and the notes say which rooms couldn't reach it. Its padlock keeps it through Randomize.
- **Room sizes:** when the plot is already at its 400-block limit, a sized room may take the place of a room next to it; the Rooms list and the notes say which room was removed.
- **Room sizes:** a sized room grows evenly on both sides where it can, so it stays in line with its doorways and passages and they keep their full width.
- **Room sizes:** a sized room that comes out smaller than set is now listed in the notes under the figures, with what it got and why.
- Fix: an outside entrance on a round room no longer lands on a one-block step of its curved wall, where it came out 1 or 2 blocks wide and off to one side; it goes on a straight stretch of wall wide enough for it.
- **Odd room sizes**: a wall moved to make a room odd no longer takes away a room's doorway or cuts a corridor in two, which could leave a room unreachable.

## 1.16.0 — 2026-12-20
- **Pyramid roofs** (Details, under Roof and defences; None until set): a square pyramid roof on every tower that isn't round (a castle's square and eight-sided towers, stair towers) and on a core room that isn't round, wherever nothing stands above it. **Smooth** is ArchitectureCraft slopes with hip corners; **Stepped** is steps of full blocks. It uses the Tower roofs block. Round towers, and rooms with a floor above them, are as before.
- Randomize gives pyramid roofs to about one castle in four and one other base in ten (picked from the base's seed, so its other picks are as before). Lock the setting to keep your choice.

## 1.15.0 — 2026-12-20
- **Use the planner in game.** The planner now links to the GTNH Base Planner mod, which runs this whole planner inside GT New Horizons, places the base in your world and hands it to Schematica or WorldEdit: in About, at the foot of the page and in the Export dialog. On your first visit a window tells you about it; once you close it, it doesn't come back.

## 1.14.1 — 2026-12-17
- Randomize turns on Odd room sizes for about one base in five (picked from the base's seed, so its other picks are as before). Lock the setting to keep it on or off.
- Fix: on a mirrored plan, a wall shared by two rooms now belongs to the same room as its mirror image (the larger room), so gradients and per-room wall colours mirror too. Plans that aren't mirrored are unchanged.

## 1.14.0 — 2026-12-17
- **Odd room sizes** (Plan, under Shape; off until ticked): every room's floor comes out an odd number of blocks across, both ways, so it has a middle row and column. No other setting changes: an even footprint is made odd (a block bigger), and walls move a block where a room needs it, with corridors keeping their width. Where a wall can't move, the room gives up a block and the wall stays put, a block thicker. Works with every layout style, upper floors and mirrored plans.

## 1.13.1 — 2026-12-17
- Fix: the Randomize message shows in the top left corner of the 3D view, inside it, so it no longer covers the buttons above the view.

## 1.13.0 — 2026-12-17
- **The 3D view fits and centres the build.** Until you zoom, each new plan (from Randomize or a size change) fills the view and sits in its middle, instead of snapping to a whole zoom step that could leave much of the view empty. Once you use − or +, your zoom stays through new plans; the new ⤢ button goes back to fitting.
- **Blocks panel rebuilt around a picture of the build.** A cutaway of your base, drawn in its own blocks, sits above the parts: click a wall, floor, pillar or light in it (or its numbered pin) to choose that part, then **Change block…**, or double-click to go straight to the picker. Parts are sorted into groups (Walls, Floors and ceilings, Lights and glass, Stairs and basement, Slopes and supports, Outdoors, Castle) that fold away and still show their colours. Gradients are added from the part they belong to. The theme shows as one card with its colours; **Change theme…** opens a window of every theme with a strip of its blocks. **Hide picture** folds the cutaway away.
- **New layout and GregTech factory look.** The long sidebar is replaced by an icon rail (Plan, Floors, Blocks, Details, Lighting, Rooms, Materials, About) that opens one section at a time, with groups you can fold. A finder at the top of the panel jumps to any setting. Castle options and per-floor plans open in movable windows, and placement and downloads moved into an Export dialog. Randomize options sit in a menu beside the Randomize button. On phones the rail is a bar along the bottom and each section opens as a sheet. The look is dark slate with steel frames, hazard stripes and a pixel font for headings (light mode is a grey machine GUI). Every setting from the old sidebar is still there; plans, share links and project files are unchanged.
- **Fixes and phone polish for the new layout.** Room names in the Rooms list have room again (the name box was squeezed to a few letters, in the old layout too). The corridor and rooms labels keep their padlock when they switch to road width and buildings. The Plan summary says buildings for district styles. On phones every rail button fits, and padlocks, group headers, checkboxes and the menu button are bigger to tap. Long dropdown text ends in an ellipsis, and block rows in the Blocks panel are more compact. Windows move down out of the way of the Randomize message instead of hiding it.

## 1.12.1 — 2026-12-17
- Grass blocks (and mycelium, podzol, farmland and dirt paths) show their top texture on top in the layer, 3D and free views, not the side texture with its strip of dirt. Their sides are unchanged.

## 1.12.0 — 2026-12-17
- **Water** (Details, off until ticked): still water, 2 deep and flush with the ground, in a coping of the base block: a pool in each plaza and in a walled yard, with a fountain (a column with a lamp on top) in a large one; on a large lawn a canal with a footbridge across the middle, on a smaller one a pond; and a pool filling each open courtyard of the ground floor. Every water block is held in on each side and below, and none comes within 2 of the plot's edge, so nothing spills when the schematic is pasted. With water the schematic goes 2 blocks below the ground.
- **Fill the moat with water** (Castle, with a moat): 2 deep, below the kerb, held in by the banks. The note to fill the moat yourself shows only when it is left dry.
- Randomize gives water to about a quarter of the bases with open ground or a courtyard, and fills about two moats in three.
- The castle plan's shared features are all done (CASTLE-PLAN.md).

## 1.11.0 — 2026-12-17
- **Grand entrance** (Details, off until ticked; not on districts): a pylon 3 × 3 either side of each outside doorway, 3 blocks above the wall, with a lamp on its front and a finial on top, and a lintel across the front between them. Where an upper floor overhangs the doorway, it is left out there. On a castle only the main doors get them: the keep's or great hall's, the outermost gate and a concentric castle's inner gate, never in the moat.
- **Perimeter wall** (Details, off until ticked; not on castles): a wall 4 high along the plot's edge, with taller posts at the corners and every 8 blocks (each with a lamp), and one gate with taller gate posts and a lintel over it when it is 9 or less wide. On a single building the plot grows to make room, the open ground inside becomes a paved yard, and a walk runs from the gate to the entrance. On a district the gate is where a road (or else a path) meets the plot's edge, and street lamps in the gate are taken away.
- **Bent approach** (with the perimeter wall, on single buildings): the gate is moved along the wall away from the entrance, so the walk turns before it reaches the door.
- Randomize gives about one building or castle in six a grand entrance, one base in ten a perimeter wall, and half of those walls a bent approach.

## 1.10.1 — 2026-12-17
- Fix: auto-lighting now lights roofs and terraces too (the open tops of the building, the roofs of lower parts, tower tops and wall-walks), where mobs could spawn before. Like the floors, a roof gets glowbrushed blocks on a diagonal grid 12 apart first, then its darkest spots are filled in; on a mirrored plan each roof light is mirrored. Glass, slopes and the tops of parapets, merlons and bartizans are left alone. Existing plans with auto-lighting on get these roof lights.
- Fix: light is now worked out for the air just above the top of the building, so the highest roof is checked and lit, and light can pass over a parapet.
- The ratchet's dark-roof figure now counts the highest roofs too (they were left out before, about two thirds of all roof). Over its 90 bases, dark roof spots go from 54,370 to 317 (the tops of parapets and merlons); auto-lighting adds about 2,700 more lights for them.

## 1.10.0 — 2026-12-17
- **Eight-sided rooms** (two new choices under Room shape: Eight-sided, and a mix of eight-sided and rectangular): each room 7 or more across has its corners cut off at 45°. Older plans keep their room shape.
- **Lamps in roof parapets** (a new switch under Lighting, off by default): a lamp in the parapet, or in the merlons with battlements, every light spacing, so roofs and terraces are lit from their edge.
- Randomize gives about one base in eight eight-sided rooms and one in three lamps in its parapets.
- Fix: where the top of an outside wall steps down beside a lower one, its 45° cut no longer ends open to the air; that piece is a plain block. This removes 5 of the 16 slope seams on the ratchet's random bases, and changes those plans where it was wrong.
- Fix: machine pads in an eight-sided room (a castle's eight-sided towers too) keep clear of its cut corners, with the walkway round them.
- The ratchet has a new figure: dark spots on roofs and terraces, where mobs can spawn (auto-lighting doesn't light roofs).

## 1.9.0 — 2026-12-17
- **Machicolations, bartizans and talus on every building** (each off by default, so older plans build as before). The three castle details moved from the Castle group to Details, and now work on any style. Machicolations make the parapet jut out on corbels all round the roof. Bartizans put a turret on each square outside corner of the roof. The talus puts a sloped foot along the outer walls. A building that comes right up to the plot's edge gets 1 or 2 blocks of open ground added round it to make room. Castles build as before.
- Randomize gives about one building in eight machicolations, one in eight bartizans and one in six a talus.
- Fix: with shapes off and a gradient over the whole outside, a talus's stair blocks stay stairs instead of turning into full blocks.

## 1.8.0 — 2026-12-17
- **Stair towers** (a new setting, off by default, so older plans build as before): on cross, ring, spine and campus grid buildings of 2 floors or more, the stairs move out into one, two or four towers that stand out from the outer walls, each with a spiral stair and a doorway into the building on every floor. The rooms keep their floor for machines. With stair towers, floors don't overhang.
- Randomize gives about one in four of those buildings stair towers.

## 1.7.1 — 2026-12-17
- Fix: auto-lighting no longer stops after 400 lights, so the largest bases (big castles, rings, warehouses, towns and villages, about one random base in 16) no longer end with dark spots. The most any random base needs is about 750.
- Auto-lighting lights open outdoor ground on a diagonal grid 12 apart first, then fills what is left: about 14% fewer lights on the ratchet's bases. The hidden outdoor lights of an existing plan with outdoor ground move to the grid.

## 1.7.0 — 2026-12-16
- Two new castle plans (pick them under Castle plan; "Picked from the seed" still picks a keep or a quadrangle, so older plans build as before):
  - **Concentric**: two rings of walls. The lower outer ring runs round an outer ward of lawn; the inner ring has its own gatehouse in line with the outer one, and a keep or ranges of rooms inside. Needs a plot about 96 × 96 or more.
  - **Two wards**: a cross wall with waist towers and a Middle Gate splits the bailey across the plot's long side. The gate leads into a working ward with a great hall; the keep stands in the far ward. Needs a plot 84 or more long.
  - On a plot too small for the plan, the castle is a keep and bailey, and the planner says why.
- Randomize now and then picks Concentric for a big castle and Two wards for a long one.
- Fix: a castle no longer shows the note that the atrium needs floor 2 to have its own plan (a castle has no atrium).

## 1.6.0 — 2026-12-16
- Castle towers and details, each off (or Auto) until set, so older plans build as before:
  - **Eight-sided** castle towers.
  - **Tower roofs**: pointed roofs on every tower, square and eight-sided ones too, or battlements on every tower.
  - **Flanking towers** set into long walls.
  - **Machicolations**: overhanging battlements on corbels on the towers and gatehouse.
  - **Bartizans**: small corner turrets on square towers.
  - **Talus**: a sloped foot along the outer walls.
- **Arrow slits** and **Cross slits** for Exterior windows, in any style.
- Randomize gives some castles these details.

## 1.5.0 — 2026-12-16
- Castle gate and moat options, each off until ticked so older plans build as before:
  - **Gatehouse**: a stepped arch over the gate, a half-raised portcullis in the outer doorway, and murder holes in the gate passage's ceiling.
  - **Barbican**: a walled passage in front of the gate.
  - **Dry moat** round the castle, with a lit bed and stone banks. Fill it with water yourself once the castle is built.
  - **Drawbridge** over the moat, with chains to the gate. Without it, an earth causeway crosses the moat.
- New block parts for the portcullis and the drawbridge's deck, beams and chains.
- Randomize gives some castles these parts.

## 1.4.0 — 2026-12-16
- New layout style **Castle**: a curtain wall round a bailey, with corner towers, a gate between two gate towers and, in the Keep and bailey plan, a keep in the yard; the Quadrangle plan puts the ranges round an open courtyard. Wide walls hold rooms, narrow ones a wall passage; the towers open onto the wall-walk. Towers can be round, square or mixed.
- New **Battlements** setting under Heights: crenellations on roof edges, lit by lamps in the merlons. Castles have them by default; other styles only when chosen, so old plans don't change.
- New **Castle** theme: Twilight Forest castle brick.
- Randomize builds a castle about one time in 13, and adds battlements to other styles now and then.

## 1.3.1 — 2026-12-16
- Wall light bars stop under the top band, so the neon trim (or the top accent band) runs unbroken along the wall. The lower accent band still runs behind the bars.
- Service floors have no light bars: from outside they are a plain band of wall between the floors.

## 1.3.0 — 2026-12-16
- Randomize gives buildings of 3 floors or more one of the massing styles about half the time. Other random picks are unchanged.

## 1.2.0 — 2026-12-16
- **Massing** for buildings of 2 floors or more: **Stepped terraces**, **Hero tower** or **Skyline**. The core rises all the floors and the rest less, so a base reads as several volumes with roof terraces. Off by default; old share links build as before.
- **Machines** in the 3D and Free views: outlines of real GregTech multiblocks on machine pads, sized to fit and no later than My progress. Shown only, never exported.
- Fix: a round room with a spire roof now has a roof over the straight passage into it, too (it was open to the sky).
- Fix: when two floors could not be joined at all, the planner now tries other variations of the upper floor, as it already did for floors joined only by a ladder.

## 1.1.0 — 2026-12-16
- **Machine pads** floor design: square pads sized for GregTech multiblocks, framed by a border for hatches and pipes, with walkways between. **Machine pad size**: 3 to 15, or Auto from your My progress stage.
- Multiblock sizes for the whole pack measured from the game (`data/gtnh-2.9.2-multiblocks.json`).

## 1.0.0 — 2026-12-16
The first numbered release: everything in the planner up to today. The dated entries further down came before version numbers.

## 2026-12-16
- Sloped shapes follow wall and tower-wall gradients: roof edges, chamfers and angled corners take the gradient step for their own height, so outsides have no strips of the old colour.
- Angled room corners carry the walls' skirting, accent bands and neon trim round the corner, as the 45° outside corners already did.

## 2026-12-15
- Block list reads every block's texture and details from the game, so every block in the pack can be picked.
- Colour finder in the block picker, and a gradient maker for each part of the build (walls, tower walls, floors, ceilings, domes, spires).
- Palette generator beside the theme presets: a full set of blocks from one colour.
- Illustrated how-to for colours, palettes and gradients (COLOURS.md), linked from the planner.
- Wall gradients can run over the whole outside of the building instead of repeating per floor.
- Progression tiers: each block's tier (Stone Age to UHV+) worked out from the pack's recipes.
- **My progress:** pick your stage; blocks past it are greyed in the picker, themes show their tier, **Adapt to my tier** swaps in blocks you can make, an "I can make it" filter, and the randomizer, warnings and CSV export follow your stage.
- Tier fixes: stripped logs are Stone Age, and planks need their own log.

## 2026-12-11
- Mirrored districts: round rooms no longer empty buildings that cross the mirror line.
- **No light sources** switch for bases with no lights at all.
- Wall light bars spread evenly along each wall panel.

## 2026-12-10
- **Fill around the basement with earth.**
- **Facing:** turn the exported build, slopes, stairs and ladders included.
- Easier README with a quick start, and the full guide in GUIDE.md; CHECKS.md reorganised to be easy to scan.
- Phone layout: pinned view, section chips, one section open at a time.
- Faster auto-lighting, Randomize and spiral stair search, with the same results.
- Free view: a Lighting switch shades the build by block light.
- Tests run on every push, with a ratchet that stops quality figures getting worse.

## 2026-12-09
- **Symmetric** toggle next to Randomize, later split into Mirror one axis and Mirror both axes; mirroring for wizard towers and for Warehouse, Industrial, Cityscape and Town square districts.
- Default footprint of 64×64 on first open.
- Chunk counts in the stats bar, and a Chunk borders toggle in the layer view.
- GitHub source link, a schematic button by the export, and a credits footer.
- Sloped edges made continuous, with a soft seam check; **Allow slope seams** lets Randomize keep bases with breaks.
- Square room corners capped with the bevelled inner corner.
- Thickened Glass for outside windows and courtyard glass in every theme.
- Cut outside corners run flush through floor slabs and carry the wall stripes round them; the base line runs round them on service floors.
- Room floor designs laid in a final pass, with lights on an even grid.
- Outdoor ground lights in districts hidden as glowbrushed blocks; option to leave out light poles. Poles stand only on curbs, evenly spaced and mirrored. No more centre lines on roads.
- Glowpainted lights in domes.
- **Wizard towers** layout with spire roofs on circular rooms, and hanging turrets on upper floors.
- Fixed stairs blocking doorways in round rooms and spirals cut off upstairs.
- New classic and magical themes replace Stone and quartz and Reactor; mossy blocks dropped from theme defaults.
- **Free view** tab: the build in 3D, turned to any angle.
- Overhang pillars spaced evenly along each edge and mirrored with the floors; no half-built plinths under cut corners.

## 2026-12-08
- The browser base planner: layout generator, block picker, lighting check and schematic export.
- Optional service basement and service floors for cables and pipes.
- Multiple floors, each with its own plan, always joined by railed staircases.
- Atriums, overhangs on pillars, usable upper rooms and ArchitectureCraft slopes; roof edges and outside corners cut into the building, capped with the bevelled outer corner.
- Doorway width applies to every doorway.
- **Pavilions** layout: separate rooms joined by hallways, as glass skybridges, and floating skybridges.
- Reordered settings panel and a checked randomizer that can keep locked settings.
- Light and dark mode switch.
- Circular rooms with flat or domed roofs; room shape set per floor.
- Schematics load in WorldEdit as well as Schematica.
- ArchitectureCraft shapes drawn from the mod's own models, and real block textures in the preview, with credits.
- Nine themed block palettes.
- Support pillars under overhangs dressed as columns: plinth, capital, sloped flares, lamp band and a themed cap, with a pillar spacing slider.
- CHECKS.md: a plain-language list of every check and test.
- District layouts: warehouse, industrial, city, village, town and suburb.
