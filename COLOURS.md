# Colours, palettes and gradients: quick how-to

Three tools in the **4 · Blocks** section help you choose the blocks of your base:

| Tool | Use it to |
|---|---|
| **Colour finder** | find a block close to a colour you have in mind |
| **Palette generator** | recolour a whole theme from one colour |
| **Gradients** | blend a part of the build (walls, floors, ceilings, domes, spires) from one block to another |

<img src="docs/img/howto/before.jpg" width="49%" alt="A base in the Deep bunker theme"> <img src="docs/img/howto/after.jpg" width="49%" alt="The same base after a blue complementary palette with a wall gradient">

*The same base before and after: the Deep bunker theme, then a blue complementary palette with a wall gradient.*

---

## 1. Find a block by colour

1. In **Blocks**, click any block (for example **Walls**).
2. Switch the picker to **By colour**.
3. Pick a colour, type a hex code, or click **Use the current block's colour**.
4. The closest blocks come first, each tagged with how close it is: *same colour*, *very close*, *close*, *near* or *far*.
5. Use the filter chips to narrow the list. **Full blocks**, **Building blocks** and **Same on all sides** are the most useful for walls and floors.
6. Click a block to use it.

<img src="docs/img/howto/finder.png" width="520" alt="The block picker searching by colour">

---

## 2. Make a palette for the whole theme

1. Click a theme preset, then click **Palette generator…** at the end of the preset row.

   <img src="docs/img/howto/presets.png" width="300" alt="Theme presets with the Palette generator button">

2. Under **Start from**, pick a colour or type a hex code. You can also click **Use the walls' colour**, or **Start from a block…** to keep a block you like on the walls.
3. Choose a **Scheme**:

   | Scheme | What you get |
   |---|---|
   | **Shades** | one hue, lighter and darker |
   | **Analogous** | the hue and its neighbours |
   | **Complementary** | the opposite hue for the accents |
   | **Triad** | three hues spaced round the colour wheel |

   **Contrast** sets how far apart the parts are in lightness.
4. Check the blocks the generator chose:
   - **Untick** a part to keep the theme's own block for it.
   - **Click** a part to pick another block. It is marked *picked* and stays when you change other settings.
   - **Try other blocks** swaps in other blocks that are nearly as close to each colour.

   <img src="docs/img/howto/palette.png" width="520" alt="The palette generator">

5. Optionally, under **Gradients**, tick a part to blend it from its new block toward the accent.
6. Check the **Preview** (a two-storey wall with a doorway), then click **Apply to *(theme)***.

   <img src="docs/img/howto/palette-preview.png" width="520" alt="Gradient options and the preview">

Lights, light bars, glass, railings, trim and the ground keep the theme's blocks. The Blocks summary then shows, for example, *Deep bunker, new palette*. **Undo** (under Randomize) brings back the blocks you had before.

---

## 3. Add or fine-tune a gradient

1. Under **Gradients** in the Blocks section, click a part.

   <img src="docs/img/howto/gradients.png" width="320" alt="The Gradients list">

   Walls, Floors and Ceilings are always listed. Tower walls, Domes and Tower roofs appear only when the plan has round rooms with that kind of roof.
2. **Blend between:** the start block is the part's current block. Click the start or end block to change it; the picker opens by colour. **+ Middle block** adds up to two blocks in between.
3. **Steps:** choose 2–16 steps. The planner fills them with the closest blocks and never uses a block twice. Click a step to choose its block yourself.
4. **Runs:** choose the direction, for example up each storey, up the whole build, one step per floor, out from the middle of each room, or west to east.
   For walls, **Over the whole outside** runs one gradient from the ground to the roof over the entire outside of the building, including the base, skirting, corner pillars and parapet, so it isn't broken up floor by floor.
5. **Blend:** choose one of three:
   - **Bands:** even stripes.
   - **Dither:** a fine, even mix of neighbouring steps.
   - **Noise:** a random mix, the same every time for the same seed.
6. Click **Apply**. To go back to a single block, open the gradient again and click **Remove gradient**.

<img src="docs/img/howto/gradient.png" width="520" alt="The gradient maker">

A gradient changes only the plain blocks of its part. Stripes, light bars, trim, sloped shapes and lights stay as they are, and mirrored plans stay mirrored.

---

## Good to know
- Palettes and gradients are saved in projects and share links.
- **Randomize** picks a new theme and clears the gradients. Lock the theme (the padlock beside *Preset and blocks*) to keep both your blocks and your gradients.
- The generator remembers your last colour, scheme and choices the next time you open it.
- More detail: [GUIDE.md, section 4 Blocks and themes](GUIDE.md#4-blocks-and-themes).
