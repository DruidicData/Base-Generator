# Planner core for the in-game mod

The in-game mod (see `MOD-PLAN.md`) runs this website's own generator, so the website and the game can never build
different bases from one plan. This folder bundles it into one plain script with no imports.

```bash
cd tools/core-bundle && npm ci && node build.mjs && node check.mjs
```

`out/` then holds:

- `planner-core.js`: sets the global `PlannerCore`. It needs only a JavaScript engine (the mod uses Javet's V8):
  no browser, no Node, no file or network access. Its functions are listed at the top of `entry.mjs`.
  `PlannerCore.form(settings)` gives the settings controls for a plan from `docs/js/settings.js`, with the page's
  rules for which show already applied, so the mod's screens draw them without knowing any setting.
  `PlannerCore.set(settings, key, value)` changes one setting as the page's control does, and `PlannerCore.lock` toggles padlocks.
  `PlannerCore.blocks(settings)` gives the Blocks section from `docs/js/parts.js` (the theme, every theme with the
  stage it needs, the parts that matter in their groups); `useTheme`, `setPart` and `adapt` make its changes, `pick` lists blocks for the block picker, and
  `generate` adds the materials list, the notes under the results and the light levels (`docs/js/results.js`) and the
  rooms (`docs/js/rooms.js`), which `room` changes. `gradient` and `palette` run the gradient maker and the palette
  generator (`docs/js/gradients.js`): the mod keeps what is being edited and sends it back with each change, as the
  page keeps it while its window is open; `applyGradient`, `removeGradient` and `applyPalette` change the plan. How
  busy each block's texture is, which both use, comes from `docs/textures.png` (`contrast.mjs`, into `gen/` at build time).
- `blocks.json`: the block catalogue, the same file the page loads.
- `theme.json`: the page's colours (the dark values of its `:root` colour variables), so the mod's screens look
  like the website. A colour changed on the page reaches the game with the next core.
- `core.json`: the planner version, the commit, and a SHA-256 of each file, for the mod to pin.

`check.mjs` runs the bundle in a bare context and checks it builds the 40 plans in
`tools/parity/page-schematics.jsonl` byte for byte as the page does, that its Randomize matches the page's, and that its gradients, palettes, rooms and
notes match the page's shared code over random plans.

The `Core bundle` workflow does all this on every change to `docs/`. Pushing a tag `core-vX.Y.Z`, where X.Y.Z is the
planner version in `package.json`, also publishes `out/` as a GitHub release, which the mod's repository takes.
Publishing a core changes nothing on the website.
