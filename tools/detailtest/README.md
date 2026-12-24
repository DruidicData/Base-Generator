# Fine detail: the in-game test (Phase 0)

This checks, before any planner code is written, that LittleTiles and Forge microblocks written by us load, look right and give light in game. See `DETAIL-PLAN.md`, Phases.

Use a throwaway creative world in GTNH-Visual-Lab, superflat if possible.

## Make the files

```powershell
node tools/detailtest/make.mjs
```

The schematics are written to `tools/detailtest/out`. Give the command a folder to write them somewhere else, such as the instance's `.minecraft\config\worldedit\schematics` (WorldEdit) or `.minecraft\schematics` (Schematica).

## Load them

Stand where the north-west corner should go, then for each file:

```
//schematic load detail-1-microblocks
//paste
```

`//undo` takes it away again. Look at everything from the south, facing north.

## What to look for

### 1. `detail-1-microblocks`

Each column has a sign, a microblock (orange) and, above it, the same shape in LittleTiles (cyan).

- Does every orange shape match the cyan one above it?
- In the last rows, each strip is cut from a different light block, named on its sign. Which ones show as a "missing" texture? Those aren't on the pack's microblock list.
- Leave the world and join again. Has anything changed?

### 2. `detail-2-littletiles`

- Does each shape match its sign? Is the glass see-through, and are the tinted ones cyan or amber?
- Does the lettered sign read LIFT the right way round?
- Is the compass on the floor whole, with no gaps between blocks, and smooth to walk over?
- Look up at the small canopy: is there a white light behind three openings in a dark frame?

### 3. `detail-3-light`

Type `/time set 18000` first. There are ten rooms, each with one kind of light on the back wall. Stand in each and read the block light on the F3 screen.

| Room | Light | Expected |
|---|---|---|
| 1 | None | Dark |
| 2 | Full block | Bright; compare the others with this |
| 3, 4 | LittleTiles line, 2/16 and 1/16 | As bright as room 2 |
| 5 | Neonite tiles alone | Dark |
| 6 | Neonite over a hidden lamp | As bright as room 2. Does the neonite itself look lit? |
| 7, 8 | Microblock strips | As bright as room 2; room 8 may show "missing" |
| 9 | Today's glowing ArchitectureCraft neonite | For comparison |
| 10 | Dimmer line, light 7 | 8 levels darker than room 2 |

South of the rooms is the same line cut from every light block, with the full block above it. Which ones look best? Do the lines keep the full block's colour?

### 4. `detail-4-stress-...`

Paste 1000, then 5000, then 20000, each on its own, and `//undo` between them. For each, note the frame rate before and after, how long the paste took, and any stutter. `detail-4-stress-micro-5000` is the same test with microblocks.

## Schematica

Copy the first two files to `.minecraft\schematics` and load them. In 1.12.8, which the instance has, and again in 1.12.9 if you update:

- Do microblocks show in the hologram?
- Do LittleTiles show as empty outlined cubes, as SoulessRaven's notes say?

## The list of microblock materials

`tools/blockdump` now also writes `microblocks.jsonl`: every material microblocks can be cut from. Build it and run it once as the main README describes under Rebuilding the block list, then take the mod out again. Only `microblocks.jsonl` is needed this time.

## Not tested here

**Build now** places what the planner generates, not schematic files, so it is tested in Phase 1 with its fix.
