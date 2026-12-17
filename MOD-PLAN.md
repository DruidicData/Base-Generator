# Plan: the planner as an in-game mod

Status: phase 0 (engine spike) done; the engine is Javet. Nothing of the mod itself built yet.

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
- **Shims.** A bare engine has no browser APIs. The generator needed only `TextEncoder`, which a small shim supplies. Phase 1 keeps browser APIs out of the shared code.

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

- Plans saved as the web planner's project files in `config/baseplanner/plans/`, with an autosaved current plan. A list screen to open, rename, duplicate and delete.
- **Share codes**: "Copy share code" puts the same text the web's share link holds on the clipboard; "Paste share code" accepts either the code or a whole web share link, so plans move both ways between the website and the game, without opening anything.
- Optional: share a plan with another player on the same server through the mod's channel.

### 3.7 The block catalogue

- Ship `blocks.json` (tiers, groups, colours) in the jar.
- At start, intersect it with the live block registry: blocks this instance doesn't have are hidden, so a modified pack never produces a schematic with missing blocks.
- Later: reuse `tools/blockdump`'s logic to rebuild the catalogue from the running game, so the mod works on other pack versions without a new release.

### 3.8 Distribution: GitHub releases, aiming for the GTNH pack (decided)

**Track 1: GitHub releases.** Every release of the mod is a jar attached to a GitHub release. This starts with the first usable build (end of phase 3).

**Track 2: inclusion in the GTNH pack.** How the pack is put together (from GTNH's DreamAssemblerXXL repository, December 2026): its mod list holds 318 mods. 286 of them live in the **GTNewHorizons GitHub organisation**, and the pack takes each one's jar from its GitHub releases. A few come from CurseForge or outside repositories. A new mod gets in by agreement with the GTNH team, usually by moving or forking its repository into their organisation. Acceptance is GTNH's decision; this plan makes it as easy as possible:
- **Built to GTNH's standards from the start.** GTNH's ExampleMod template and its `gtnhconvention` Gradle plugin, as the phase 0 test mod already uses: their formatting (Spotless) and CI, Java 8 bytecode with Jabel, and their dev run tasks for Java 8 and 17+. No surprises when it moves.
- **Its own repository.** The pack's tooling expects one mod per repository, with the jar on each GitHub release. So the mod gets its own repository (for example `DruidicData/GTNH-Base-Planner`), which can move into GTNewHorizons if they accept it. It takes the planner core (the bundled `core.js`, `blocks.json` and the share-link codec) from this repository's releases, pinned by version, so the website stays here, unchanged.
- **An open licence** compatible with the pack: most of its mods are LGPL-3.0 (72) or MIT (84). See question 5.
- **Fits the pack:** client-only use works on servers without the mod (`side: BOTH`, optional on servers); Schematica, WorldEdit and NEI are soft dependencies, written against the versions GTNH 2.9 ships; no network access at all; text in `.lang` files, so GTNH's translation work can cover it; configs in `config/`.
- **Talk to the GTNH team early**, on their Discord, before phase 2 and again before 1.0. Show them the plan and the phase 0 results, and ask about what could block it. Above all: a 78 MB jar that is mostly V8 native libraries (they may prefer one shared library mod for Javet, or the 55 MB packed option); native code in the pack at all; and hosting in their organisation. Their answers may change decisions in this plan, and the owner decides on any change.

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
| **1. Shared core** | `pipeline.js`, `codec.js`, raw NBT in `schematic.js` (§2.1, 2.3, 2.4). Web planner unchanged to users. | All tests and ratchet unchanged; pipeline test passes. |
| **2. Mod skeleton** | First, talk to the GTNH team (§3.8). The mod's own repository on the GTNH template; the core bundle published from this repository. Gradle project, engine on a worker thread, key binding, a bare screen: Randomize + Generate + "Save .schematic". | A random base saved from inside the game loads in Schematica by hand. |
| **3. Placement and hand-off** | Hologram, "Place here", facing, Schematica auto-load, WorldEdit in single player. | Single player: open, randomize, place, `//paste` or print, with no typing of file names or coordinates. |
| **4. Settings as data** | `settings.js` (§2.2); web form generated from it; in-game screens generated from it. | Every web setting is in game; a new web setting appears in game with no Java change. |
| **5. Blocks and colour** | Block picker with real items, search, tiers, NEI; colour finder, palettes, gradients; map view; checks panel. | Parity with the web's Blocks section. |
| **6. Server half** | Upload channel, permissions, WorldEdit clipboard on dedicated servers; optional Build now. | `//paste` works on a dedicated server with the mod; nothing breaks on one without it. |
| **7. Saving, sharing, polish** | Plan list, share codes both ways, GUI 3D view, settings for performance. | Release 1.0 of the mod on GitHub. |
| **8. GTNH pack** | Propose the mod to the GTNH team with 1.0; make the changes they ask for; move or fork the repository into GTNewHorizons if they want it; test it in a full GTNH 2.9 instance (client and server) with the pack's own Schematica, WorldEdit and NEI. | Accepted into the pack's mod list, or a clear answer on what it would take. |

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
4. ~~Distribution~~ Decided: GitHub releases, and aim for inclusion in the GTNH pack (§3.8). The mod gets its own repository for that.
5. **Licence**: the pack needs an open licence; most of its mods are LGPL-3.0 or MIT. This repository has **no licence file** today, and the mod bundles its code, so both need one. Which: MIT for both (simplest; matches the bundled ArchitectureCraft meshes and works with Javet's Apache 2.0 and V8's BSD licences), or LGPL-3.0 for the mod (the most common in the pack)?
6. ~~Jar size~~ Decided: one jar with all five platforms' libraries as they are, about 78 MB.
