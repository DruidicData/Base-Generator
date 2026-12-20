# Plan: the planner as an in-game mod

Status: phases 0–2 done, phase 3 (placement and hand-off) done in dev, 18 December 2026; the mod is [DruidicData/gtnh-base-planner](https://github.com/DruidicData/gtnh-base-planner). The engine is Javet.

**Goal:** the whole planner runs inside the GTNH 2.9.2 client (Minecraft 1.7.10, Forge). A player opens it with a key, designs a base, sees it as a hologram where it will stand, and hands it to Schematica or WorldEdit, all without leaving the game, opening a browser or following a link. A server-side half is optional and only adds what a client can't do alone (WorldEdit on a dedicated server).

## 1. The main decision: reuse the JavaScript, don't port it

The generator is about 9,000 lines of JavaScript, and it changes several times a day (1.7.0 to 1.9.0 in two days). A Java port would fall behind within a week and give two sets of bugs. The generator is also already free of the browser: `layout`, `plans`, `build`, `check`, `randomize`, `colour`, `turn`, `shapes`, `floors`, `massing`, `stairtowers`, `ghosts` and most of `schematic` run under Node in the tests. Only `app.js` (controls), `render.js` and `free.js` (canvas and WebGL views) and two `CompressionStream` calls need the browser.

So the mod **embeds a JavaScript engine and runs the same generator files**, bundled at build time. The website stays the single source of truth; the mod's Minecraft-side UI is new Java code.

### Java versions: Java 8 and Java 17 to 26 (decided)

GTNH 2.9.x officially runs on Java 8 (its Java 8 build, LWJGL 2) and Java 17 to 26 (its Java 17+ build with lwjgl3ify). **The mod supports all of them, from one jar.**

History: before phase 0 the owner chose Java 17 and newer only, because on Java 8 only frozen Rhino 1.7.15 would run, and its old JavaScript would have held back the shared generator and the website. Phase 0 picked Javet, which runs modern JavaScript on any Java version, so Java 8 support came back:
- Javet's jar is Java 8 bytecode. On Java 8 it built all 24 test bases identical to Node, as fast as on Java 17. That held on Linux x64 and arm64, Windows x64 and macOS Intel in CI, and inside GTNH's Java 8 setup (plain LaunchWrapper, LWJGL 2) on a dev server and a dev client.
- The phase 0 test mod was Java 8 bytecode (the GTNH template's default) and ran unchanged on Java 8, 17, 21 and 25.

What this means for the mod:
- **Java 8 bytecode**, built with the GTNH template's Jabel, so the source can use modern syntax. No Java 9+ library calls (`List.of`, `java.net.http`, `Files.readString`...), the same rule every GTNH mod follows. A build check enforces it, by compiling against Java 8's library.
- **Rendering on both paths**: the GUI and hologram are tested on LWJGL 2 (Java 8) and lwjgl3ify (17+). Both give mods the same LWJGL 2-style API, so little should differ.
- **macOS on Apple silicon** runs GTNH's Java 8 pack as x64 under Rosetta, so it uses the macOS x64 library (tested).
- **Javet versions**: if a future Javet drops Java 8, the mod stays on the last release that supports it, or the owner revisits this.
- CI runs the parity test on Java 8, 17, 21, 25 and 26 (the `Engine spike` workflow already does).

### The engine: Javet (V8), decided by phase 0

Phase 0 (`tools/enginespike/`, full results in its README) ran the real generator on 24 seeded random bases, 4 of them large, in each candidate engine, and checked every `.schematic` byte for byte against Node.

| Engine | Same bases as Node | Whole set (Node: 7.9 s) | Slowest base | Verdict |
|---|---|---|---|---|
| **Javet 6.0.5 (V8)** | 24/24 everywhere | **4.7–5.8 s** | **~1 s** | **Chosen.** Faster than Node in every CI job: Linux x64 and arm64, Windows x64, macOS arm64 and Intel, on Java 8, 17, 21, 25 and 26 (no Java 8 for Apple silicon). Also identical inside GTNH's own Forge: a dev server on Java 8, 17, 21 and 25, and a dev client on Java 8 (LWJGL 2) and on 17 and 25 (lwjgl3ify), loading through Minecraft's class loader |
| GraalJS 25 | 24/24 | 169–189 s | 24–31 s | No. A normal JDK can't use Graal's compiler, so it only interprets. Even on GraalVM with exactly matching versions it took 96 s (42 s warmed up). About 67 MB of jars |
| Rhino 1.9.3 | 24/24 only after a full ES5 rewrite | 303 s | 49 s | No. With only the missing features rewritten it was faster (148 s) but built **23 of 24 bases wrong** |
| Port to Java, Nashorn, Rhino 1.7, embedded Chromium | — | — | — | No, for the reasons in earlier versions of this plan: double maintenance, gone on Java 17+, Java 8 only, no 1.7.10 port and a huge download |

What Javet means for the mod:
- **Speed.** A large base takes about 0.5 s in game, so the planner can rebuild live as settings change, on a worker thread.
- **Native libraries.** Javet needs one per platform: Linux x64 and arm64, Windows x64, macOS x64 and arm64. **All five ship in the one jar as they are, about 78 MB** (decided). The jar's normal compression is all; nothing is repacked or downloaded. At start the mod extracts the library for the player's platform into the instance folder (not the system temp folder), once per Javet version, and loads it from there.
- **No Windows on ARM library.** Those players normally run x64 Java under emulation, which loads the x64 library. On an ARM64 Java the mod shows a message instead of loading.
- Javet's classes are shaded into the mod jar without relocation: its native code finds them by name.
- **Shims.** A bare engine has no browser APIs. In phase 0 the generator needed only `TextEncoder`, which a small shim supplied. Since phase 1 the shared code uses none (a test checks this), so the mod needs no shims.

## 2. Changes to the web planner first (they help both)

These are refactors of `docs/js`, released as normal planner versions, that leave share links and builds unchanged.

1. **`docs/js/pipeline.js`: one DOM-free function from settings to model.** Today `app.js` strings together `floorLays` → `build` → `computeLight` → `fixDarkSpots` → `placeGhosts` → `turnModel`. Move that into `pipeline.js` (`run(S, catalog) → { lays, model, stats, problems }`), and make `app.js` call it. The mod calls the same function, so the two can never build different bases from one plan.
2. **`docs/js/settings.js`: the controls as data.** The ~240 settings, their labels, ranges, choices, help text, groups (the page's sections 1–9) and "shown only when" rules move out of `index.html`/`app.js` into one table. The web page builds its form from it; the mod builds its screens from it. A new setting then appears in game with no Java change. This is the largest refactor and the key to keeping the mod cheap to maintain.
3. **Gzip and deflate at the edges.** `schematic.js` returns raw NBT bytes; the browser gzips with `CompressionStream`, Java with `GZIPOutputStream`. Share links (`deflate-raw` + base64url, `app.js` lines ~351–362) get a small codec module so Java can read and write the same links with `Inflater(nowrap=true)`.
4. **A host interface.** Anything the core needs from outside (block catalogue, random seed, progress callbacks for long builds) goes through arguments, never globals, so it runs the same in Node, the browser and the JVM.
5. **Tests:** a `pipeline.test.mjs` that the web app and pipeline give byte-identical `.schematic`s for the ratchet's random bases; the settings table covered by a test that every setting `S` uses has an entry.

## 3. The mod

One jar, `baseplanner-<version>.jar`, with both sides; `acceptableRemoteVersions = "*"` so a client with the mod works on servers without it, and the reverse.

### 3.1 Client: the planner screen

- **Themed like the website** (owner's requirement, 18 December 2026). Every in-game screen, from the phase 3 placement controls on, looks like the web planner rather than plain Minecraft buttons: the dark band with the yellow (`#f2c200`) rule, steel panels and plates with raised and sunken edges, sunken wells for fields, yellow for the pressed or chosen state, red for warnings, green for passes, hazard stripes where the page has them. The mod's colours are not typed into Java: `tools/core-bundle` copies the page's colour variables (the dark values of `:root` in `docs/index.html`) into `theme.json` beside the core, and the mod draws with them, so a colour change on the site reaches the game with the next core update. Minecraft's own font and item renderer are kept (no fonts ship with the mod).
- **Layout (decided 18 December 2026, from mockups).** Two layouts, switched by the preview's "Map" / "In the world" tabs. *Full screen*, like the website: the section rail on the left, the settings column, a map preview on the right (the Layers view, with a floor slider and chunk lines), the stats along the bottom, and Randomize, Undo, Place here, Paste and Export across the top. *Side panel over the world*: the settings in a panel on the left, the game visible on the right, and the base's hologram in the world as the preview, updating as settings change. The section rail uses Minecraft items as icons (map, ladder, brick, flower pot, torch, door, iron ingot, book, paper), each with its label under it, as the website's rail has.
- **Font (decided: whatever reads best).** Minecraft's own font, full size, for labels, values, buttons and lists. The website's small capitals (group headings, rail labels, stat captions) are drawn at half size where the GUI scale is 2 or more, so each pixel of the font is at least one pixel on screen; at GUI scale 1 they are drawn full size. Long dropdown values shorten with "...".
- **Open with a key** (default `B`, rebindable) or `/baseplanner`. Works in single player and on any server, even one without the mod.
- **Layout**: section tabs down the left (Layout, Floors, Heights, Blocks, Angles, Lighting, Randomize, Placement, Export, the same as the web page), controls on the right, generated from `settings.js`: sliders, dropdowns, toggles, padlocks for Randomize. A preview pane on the right half.
- **Block picker**: the real game items, drawn with Minecraft's own item renderer, so no texture atlas ships with the mod. Search by name, the web planner's groups and tier filters (from `blocks.json`), and "only blocks I can make / have" from the player's progress. NEI integration: hover a block and press `R`/`U` for recipes, or drag from NEI into a block slot.
- **Colour finder, palette generator and gradients**: work as on the web, using the colours already in `blocks.json`. Swatches drawn in the GUI.
- **Previews**, in order of value:
  1. **In-world hologram**: the planned base drawn as translucent blocks where it will stand, using the game's real block renderers (as Schematica does). Layer slider to cut down through floors; dark-spot markers and room labels floating in place. This replaces the web 3D and Free views and is better than them.
  2. **Map view in the GUI**: the Layers view drawn from block colours, with the floor slider, light overlay and chunk lines.
  3. **Small 3D view in the GUI** (later): a rotating render of the model into a framebuffer.
- **Checks and warnings** from `check.js` listed in a panel, as on the web.
- **Generation off the main thread**: the engine runs on a worker thread with a progress bar; the game never freezes, and changing a setting cancels a stale build.

### 3.2 Placement without typing coordinates

- **"Place here"**: the north-west corner snaps to the block you're looking at (or standing on); the hologram follows until you lock it. Arrow keys nudge it.
- **Facing** taken from where the player looks, or picked; the build is turned by the planner's own `turn.js` (never by Schematica's rotate, which breaks ArchitectureCraft slopes).
- The basement offset is handled for you: the hologram, the Schematica position and the WorldEdit paste origin all account for it.
- The chunk grid and claims overlay (if the server runs a claims mod) show the footprint.

### 3.3 Handing over to Schematica

Schematica is client-side, so this works in single player and on every server:
1. Write `schematics/<plan name>.schematic` (the same bytes the web planner downloads).
2. Through a soft dependency (reflection, so the mod loads without Schematica), load it into Schematica and move it to the locked placement, already turned. The player sees Schematica's normal hologram and can print or build by hand at once.
3. If Schematica's internals differ (forks), fall back to saving the file and a chat line: "Saved as *name*; open Schematica's Load menu."
4. ArchitectureCraft slopes: note in the GUI when the stock printer will get them wrong (as the README says), and offer the setblock list as a creative-mode fallback.

What to confirm: the API of the Schematica build in GTNH 2.9.2 (GTNewHorizons' fork): how to load a schematic and set its position and rotation from code.

### 3.4 Handing over to WorldEdit

**WorldEdit isn't part of GTNH.** The pack ships Schematica (GTNH's fork, client side) but not WorldEdit: players and server owners add [WorldEdit for GTNH](https://github.com/GTNewHorizons/worldedit-gtnh/releases) themselves, as it is listed on the GTNH wiki's Additional Mods page. So Schematica is the default hand-off, and everything here only appears when WorldEdit is installed (where it matters: in single player, or on the server).

WorldEdit runs on the server, so where the file must go depends on where the game is:
- **Single player / LAN host**: the integrated server is in the same process. The mod writes to `config/worldedit/schematics/<name>.schematic` and, through WorldEdit's API, loads it straight into the player's clipboard with the right origin. The player types `//paste` (or presses a "Paste with WorldEdit" button that runs it for them). No file names to type.
- **Dedicated server with the mod**: the client sends the schematic to the server over the mod's own network channel, split into packets (1.7.10's custom payload limit) with a size cap and rate limit. The server checks the player may use WorldEdit's clipboard (`worldedit.clipboard.load` or op), then puts it into their WorldEdit clipboard. `//paste` (or the button) does the rest. The server never writes a file unless its config allows it.
- **Dedicated server without the mod**: WorldEdit can't be reached from the client; the GUI says so and offers Schematica instead.

### 3.5 Server: what it adds, and nothing more

- The upload channel and WorldEdit clipboard hand-off above.
- **Build now** (decided: ops and creative mode only): places the blocks and tile entities (ArchitectureCraft shapes) directly, at the locked placement. Useful for servers without WorldEdit.
  - Who: server operators in any game mode, and players in creative mode. Survival players who aren't ops can't use it, and nothing is taken from inventories or chests. In single player it works in creative mode or with cheats on. The server config can narrow it to ops only, or switch it off.
  - On a dedicated server it is off until the server config turns it on, and it only works when the server has the mod.
  - It places a few thousand blocks per tick, so the server doesn't stall, and shows progress to the player.
  - It respects spawn protection and claims: each block is placed as that player would place it, firing Forge's place event, so claim mods can refuse it.
  - **Undo**: the blocks it replaced are kept, so the player's last Build now can be undone.
- Config: on/off per feature, max schematic size, who may use what.
- Nothing is generated on the server: all planning stays on the client.

### 3.6 Saving and sharing in game

- Plans saved as the web planner's project files in `baseplanner/plans/` in the instance folder (beside the autosaved current plan, `baseplanner/plan.json`). A list screen to open, rename, duplicate and delete.
- **Share codes**: "Copy share code" puts the same text the web's share link holds on the clipboard; "Paste share code" accepts either the code or a whole web share link, so plans move both ways between the website and the game, without opening anything.
- Optional: share a plan with another player on the same server through the mod's channel.

### 3.7 The block catalogue

- Ship `blocks.json` (tiers, groups, colours) in the jar.
- At start, intersect it with the live block registry: blocks this instance doesn't have are hidden, so a modified pack never produces a schematic with missing blocks.
- Later: reuse `tools/blockdump`'s logic to rebuild the catalogue from the running game, so the mod works on other pack versions without a new release.

### 3.8 Distribution: GitHub releases, as an optional GTNH add-on (decided)

**GitHub releases.** Every release of the mod is a jar attached to a GitHub release, under the MIT licence, starting with the first usable build (end of phase 3).

**An add-on, not part of the pack.** The mod is not put forward for inclusion in GTNH itself. It is an optional add-on that players drop into their own GTNH 2.9 instance's `mods` folder, listed on the GTNH wiki's [Additional Mods](https://wiki.gtnewhorizons.com/wiki/Additional_Mods) page. That page is a community list of optional mods, "not included with GTNH by default, nor ... officially recommended", with no listing rules beyond that. Each entry is a table row: the name linked to the download, a description, and conflicts and notes (often which side it's needed on and Java caveats). Proposed entry, for phase 8:

| Name | Description | Conflicts / Notes |
|---|---|---|
| [GTNH Base Planner](https://github.com/DruidicData/GTNH-Base-Planner/releases) | Design a base in game: rooms, floors, blocks, lighting and checks, the same planner as the [website](https://druidicdata.github.io/Base-Generator/). Press B to open it. See the plan as a hologram where it will stand, then load it into Schematica or WorldEdit. | Client side. Optional on servers: add it there for the WorldEdit hand-off on a dedicated server and Build now (ops and creative mode). WorldEdit needs WorldEdit for GTNH (also on this page). Works on Java 8 and 17+. The jar is about 78 MB (it carries the V8 JavaScript engine for every platform). |

What being an add-on means:
- **Nothing in the pack changes.** The mod adds no blocks, items or recipes and changes no pack config, so it can be added to or removed from an existing world at any time. It must never break a pack update. It is tested against each GTNH 2.9.x release, and its release notes say which ones.
- **Optional on servers.** The client works on any server (`acceptableRemoteVersions = "*"`). A server owner adds the jar only for the WorldEdit hand-off on a dedicated server and Build now (§3.4, §3.5).
- **Fits the pack's own mods.** Schematica and NEI are soft dependencies, written against the versions GTNH 2.9 ships. WorldEdit is a soft dependency on WorldEdit for GTNH, itself an add-on. Java 8 and 17–26 work, like the pack. No network access. Text in `.lang` files; configs in `config/baseplanner.cfg`.
- **Built on GTNH's template.** GTNH's ExampleMod template and `gtnhconvention` Gradle plugin, as the phase 0 test mod uses: Java 8 bytecode with Jabel, and dev runs on Java 8 and 17+. That is the easiest way to build and test a 1.7.10 mod for GTNH, even outside the pack.
- **Its own repository.** The mod has its own repository, [DruidicData/gtnh-base-planner](https://github.com/DruidicData/gtnh-base-planner), so its releases are only the mod jar. It takes the planner core (the bundled `core.js`, `blocks.json` and the share-link codec) from this repository's releases, pinned by version, so the website stays here, unchanged.
- **Jar size** matters less for an add-on: players choose to download it. It stays one jar of about 78 MB.
- **Install guide** in the mod's README and on its releases: which GTNH versions it works with, where the jar goes, that Java 8 and 17+ both work, and what a server owner gains by adding it too.

## 4. Repository layout

This repository (the website and the shared core):

| Path | What |
|---|---|
| `docs/js/pipeline.js`, `settings.js`, `codec.js` | New shared modules (§2) |
| `tools/core-bundle/` | Builds the core bundle (`core.js`, with the shims), `blocks.json` and a version file; CI attaches them to each planner release for the mod to take |

The mod's own repository (§3.8):

| Path | What |
|---|---|
| (root) | The Forge 1.7.10 mod, built with the GTNH ExampleMod template (RetroFuturaGradle, `gtnhconvention`) |
| `src/main/java/.../engine/` | The Javet wrapper, worker thread, host interface |
| `src/main/java/.../gui/` | Planner screens, generated from `settings.js` |
| `src/main/java/.../render/` | Hologram and map view |
| `src/main/java/.../compat/` | Schematica, WorldEdit, NEI soft dependencies |
| `src/main/java/.../net/` | Upload channel, server hand-off |
| `gradle.properties`, `dependencies.gradle` | The planner core version to use; the Gradle build downloads that release's bundle into `assets/baseplanner/` |

The mod never carries a hand-copied generator: it pins a planner release, and moving to a newer planner is a one-line change plus the parity test.

## 5. Testing and releases

- **Parity test (the most important)**: for the ratchet's random bases, the JVM engine and Node produce byte-identical `.schematic`s. Runs in CI with `./gradlew test`. Any engine quirk shows up here, not in a player's world.
- A headless client test (GTNH's test framework or a launched dev client in CI) that opens the screen, generates a base and saves a schematic.
- CI in the mod's repository (GTNH's workflows): builds the jar, runs the parity test on Java 8, 17, 21, 25 and 26, and attaches the jar to each GitHub release. This repository's CI builds and attaches the core bundle to each planner release.
- **Versions**: the mod has its own semantic version and records the planner version it bundles (shown in the GUI and in the mod info). Plans and share codes from a newer web planner open in an older mod with a "made with a newer planner" warning.
- The mod's repository keeps its own CHANGELOG; this repository's CHANGELOG notes when a planner release changes the core bundle.

## 6. Phases

| Phase | What | Done when |
|---|---|---|
| **0. Engine spike** ✓ | Done (17 December 2026): `tools/enginespike/`, the `Engine spike` workflow, results in §1. **Javet** picked. Settled by it: Java 8 bytecode (works on every Java tested) and Java 8 support (§1). | Large base in ~0.5 s against a target of 5 s; 24/24 identical to Node on 5 platforms × 4 Java versions and in GTNH's Forge. |
| **1. Shared core** ✓ | Done (17 December 2026; merged with planner 1.14.1 on 18 December, checked against recordings of the 1.14.1 page). `docs/js/pipeline.js` (catalogue, floors, gradients, accents, `compute` with its retries and warnings, lighting), `docs/js/codec.js` (share codes), `schematic.js` writes raw NBT and its own UTF-8 (gzip moved to the page). The catalogue and settings are passed in as arguments. `tools/parity/` checks the page in a real browser; `tests/pipeline.test.mjs` checks Node against it. | All 376 tests pass, ratchet unchanged; 40 random plans give the same `.schematic` from Node as from the page, byte for byte, and the same as the page before the change. |
| **2. Mod skeleton** ✓ (in dev) | Done 18 December 2026 in [DruidicData/gtnh-base-planner](https://github.com/DruidicData/gtnh-base-planner): GTNH template, Javet and all five natives shaded (jar about 81 MB), the engine on a worker thread, natives extracted into the instance folder, key B and `/baseplanner`, a bare screen with Randomize, Build again and Save .schematic. The core comes from this repository's `tools/core-bundle` (done 17 December: the themes, defaults and Randomize loop moved into `themes.js` and `pipeline.js randomBase`, so the mod randomizes exactly as the page), pinned in the mod by `core.json`. | Engine tests on Java 8, 17, 21 and 25: 40 plans byte for byte as the page, Randomize as the page. Dev client on Java 8, 17 and 25: randomize, save, and GTNH's Schematica 1.13.4 reads the file back. Still to do by hand: load a saved base with Schematica in a full GTNH 2.9 instance. |
| **3. Placement and hand-off** ✓ (in dev) | Done 18 December 2026: "Place here" (the base follows the crosshair, its front towards the player and its front-centre on the block looked at; Enter locks; arrows, Page Up/Down and R move and turn it), facing applied by the core (`turn.js`), the basement offset from the core's `floorY`, a footprint, main-floor and chunk-line overlay and a key-hints band in the site's colours. Schematica (GTNH fork 1.13.4): loaded by `Schematica.proxy.loadSchematic` and moved by `ClientProxy.moveSchematic`, by reflection, with the file-and-chat fallback. WorldEdit for GTNH 1.0.2 in single player: the file goes to its schematics folder with `WEOrigin` set to the placement, `//schem load` puts it in the clipboard, and Paste (`//paste -o`) puts it in place. The planner screen is themed from the site's CSS (`theme.json` from `tools/core-bundle`). The hologram is Schematica's; a hologram of the mod's own, without Schematica, is left for later. | Dev client on Java 8, 17 and 25, in a flat creative world: placed in all four facings, Schematica shows each at the expected corner, and each WorldEdit paste matches the schematic in every one of 62,208 cells. Still to do by hand: the same in a full GTNH 2.9 instance (where the blocks exist). |
| **4. Settings as data** | `settings.js` (§2.2); web form generated from it; in-game screens generated from it, themed like the site (§3.1). | Every web setting is in game, looking like the web page's controls; a new web setting appears in game with no Java change.  In progress (18 December 2026): `docs/js/settings.js` holds every control, the show-and-hide rules, the change rules (`setSetting`) and the padlocks; the page uses them, `tests/settings.test.mjs` keeps the table the same as index.html, and the core gives the mod `PlannerCore.form`, `set` and `lock`. In the mod (in dev, on its working branch): the full-screen and side-panel layouts of §3.1, every control of the Plan, Floors, Details and Light sections and the Castle and Per-floor windows drawn from the table, Find a setting, padlocks, Undo, and a map of the base by layer; checked by the autotest on Java 8, 17 and 25 with real mouse and key events. Left for phase 5 as planned: themes and blocks, rooms, materials, per-floor plans' own layouts. The mod's part was released in its v0.3.0 (19 December 2026). Still to do here: the page's controls drawn from the table. |
| **5. Blocks and colour** | Block picker with real items, search, tiers, NEI; colour finder, palettes, gradients; map view; checks panel. | Parity with the web's Blocks section. In progress (18 December 2026): `docs/js/parts.js` holds the Blocks section as data (the parts that matter for a plan and their groups, the themes and the stage each needs, choosing a theme or a part's block, Adapt to my tier, the block picker's search by name and by colour, the materials list); the page uses it, `tests/parts.test.mjs` checks it, and the core gives the mod `PlannerCore.blocks`, `useTheme`, `setPart`, `adapt`, `pick` and the materials in `generate`. `docs/js/gradients.js`, `rooms.js` and `results.js` hold the gradient maker, the palette generator, the Rooms section and the notes and light levels under the results; the page uses them (checked identical to the page before over 142 gradient and palette states and 55 rooms states), `tests/gradients.test.mjs` checks them, and the core gives the mod `gradient`, `palette`, their apply and remove, `room`, and the notes, rooms and light levels in `generate`, with a texture-contrast table made from `docs/textures.png` at build time. Room sizes (planner 1.17.0): `roomsForm` rows carry `w`, `l`, `want`, `sizable` and `note`, a district building's first room carries `building` {name, orig, size, w, l, want, note}, and `room` takes `size`, `bsize` and `allsize` changes (the settings carry `allRoomSize`); the mod's Rooms list still has to show the size boxes. In the mod (on its working branch): the theme card with the game's own items, the themes window, the parts list with each part's gradient line, the block picker (by name or colour, groups, filters, Glowing), the gradient maker and palette generator windows, the Rooms list (rename, accent and light-bar blocks, floor design, Reassign colours, Reset), the light levels, the notes under the figures and the Materials list. With NEI installed, its Recipe and Usage keys (or right-click, shift for uses) over any block in the planner open NEI's recipes or uses, and Esc comes back. Dragging a block from NEI's item list is not done: NEI shows its item list only on inventory (container) screens, not on the planner's. Released in the mod's v0.3.0 (19 December 2026), tested by hand in game. |
| **6. Server half** | Upload channel, permissions, WorldEdit clipboard on dedicated servers; optional Build now. | `//paste` works on a dedicated server with the mod; nothing breaks on one without it.  Done (18 December 2026), released in the mod's v0.3.0 (19 December 2026): a network channel; the server tells each client what it offers; a locked base goes to the player's WorldEdit clipboard on the server (WorldEdit's own permission decides); Build now (ops, and creative players unless `config/baseplanner.cfg` says otherwise) builds it as `//paste` would, a few thousand blocks a tick, asking spawn protection and Forge's place and break events, and keeps the player's last build for Undo. Checked by the autotest on Java 8, 17 and 25 in single player, and once against a real dedicated server (`-PautotestServer`): every paste and build matches the schematic block for block, and the undo restores every cell. Pasting tested by hand in single player. Still to do: Build now by hand, testing on a dedicated server, and on one without the mod (not yet tested: the client only asks once what the server offers, and sends a base only after an answer). |
| **7. Saving, sharing, polish** | Plan list, share codes both ways, GUI 3D view, settings for performance. | Release 1.0 of the mod on GitHub.  Done (19 December 2026), released in the mod's v1.0.0 (20 December 2026): a Plans section (save under a name; open, duplicate, rename and delete the saved plans, which are the website's own project files; a plan from a newer planner opens with a note of the settings it doesn't know, using the core's new `keys()`); Copy and Paste share link, the website's own links and codes (checked both ways against the website's codec by the mod's tests); a 3D tab beside Map (the base as cubes in the catalogue's colours, cut by the Layer slider, dragged to turn); and performance settings in About, kept in `config/baseplanner-client.cfg` (rebuild as settings change or only on Build, the wait before building, the 3D view's turning and size limit). Checked by the autotest on Java 8, 17 and 25. Left out of 1.0: sharing a plan with another player through the server (optional; a share code is too long for chat, so it needs the mod on the server). |
| **8. Add-on listing** | Test 1.0 in a full, unmodified GTNH 2.9 instance, client and server, on Java 8 and 17+, with the pack's own Schematica and NEI and with WorldEdit for GTNH added; then add the entry (§3.8) to the wiki's Additional Mods page. | Listed on the GTNH wiki's Additional Mods page, with install notes. |

Phases 0–3 give a useful mod early (randomize, place, paste); 4–5 bring full design control; 6 opens multiplayer WorldEdit.

## 7. Risks

- **Native code.** Javet loads a native library, so a crash there takes the game down with it, and an unsupported platform can't run the planner. Mitigation: the parity workflow on every platform for each release; a clear message where no library fits; Javet's releases pinned and updated deliberately.
- **Jar size.** About 78 MB, chosen over a 55 MB xz-packed jar to keep the jar simple. Most of it is native libraries; the planner itself is well under 2 MB.
- **Two Java paths.** Java 8 (LWJGL 2) and 17+ (lwjgl3ify) can differ in rendering and in which library calls exist. Mitigation: Java 8 bytecode checked against Java 8's library at build time; CI on both; each release tried in game on both.
- **Schematica forks.** Reflection with a file-and-message fallback, tested against the fork GTNH 2.9.2 ships.
- **GUI size.** 240 settings in a 1.7.10 GUI needs scrolling sections and search; generating them from `settings.js` keeps this one piece of work instead of 240.
- **Memory.** A large model plus the hologram's render lists; the hologram renders by chunk section, rebuilt only for changed sections.
- **Pack updates.** The catalogue check (§3.7) keeps schematics valid; a pack version bump means a new `blocks.json`, as today.

## 8. Questions to settle

1. ~~Java versions~~ Decided: Java 8 and Java 17 to 26, one jar (§1).
2. ~~In-game UI~~ Decided: every web control in game (phases 4–5), built from the shared settings table (§2.2), so a new web setting appears in game with no Java change.
3. ~~Server "Build now"~~ Decided: ops and creative mode only, with undo; no survival building (§3.5).
4. ~~Distribution~~ Decided: GitHub releases, as an optional add-on listed on the GTNH wiki's Additional Mods page, not part of the pack (§3.8).
5. ~~Licence~~ Decided: MIT for the planner (this repository, `LICENSE`) and the mod. The MIT licence covers code only: the mod ships no block textures (it draws blocks with the game's own renderer), and the website's textures stay credited to their owners.
6. ~~Jar size~~ Decided: one jar with all five platforms' libraries as they are, about 78 MB.
