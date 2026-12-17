# Plan: the planner as an in-game mod

Status: plan only, nothing built yet.

**Goal:** the whole planner runs inside the GTNH 2.9.2 client (Minecraft 1.7.10, Forge). A player opens it with a key, designs a base, sees it as a hologram where it will stand, and hands it to Schematica or WorldEdit, all without leaving the game, opening a browser or following a link. A server-side half is optional and only adds what a client can't do alone (WorldEdit on a dedicated server).

## 1. The main decision: reuse the JavaScript, don't port it

The generator is about 9,000 lines of JavaScript, and it changes several times a day (1.7.0 to 1.9.0 in two days). A Java port would fall behind within a week and give two sets of bugs. The generator is also already free of the browser: `layout`, `plans`, `build`, `check`, `randomize`, `colour`, `turn`, `shapes`, `floors`, `massing`, `stairtowers`, `ghosts` and most of `schematic` run under Node in the tests. Only `app.js` (controls), `render.js` and `free.js` (canvas and WebGL views) and two `CompressionStream` calls need the browser.

So the mod **embeds a JavaScript engine and runs the same generator files**, bundled at build time. The website stays the single source of truth; the mod's Minecraft-side UI is new Java code.

### Java versions: Java 17 and newer only (decided)

GTNH 2.9.x officially runs on Java 8 (its Java 8 build, LWJGL 2) and Java 17 to 26 (its Java 17+ build with lwjgl3ify). **The mod supports Java 17 to 26 only**, from one jar. Java 8 is not supported.

Why:
- GTNH itself pushes players to Java 17+: its wiki strongly recommends the Java 17+ pack (Java 25+ with Prism), and the Java 8 build is the legacy path.
- Java 8 was the one thing limiting the mod: it allowed only frozen Rhino 1.7.15, whose old JavaScript would have held back the shared generator, and so the website too. Without it, current Rhino, GraalJS and Javet are all open.
- One fewer, and the oddest, platform to test (Java 8 on LWJGL 2).
- Modern Java library APIs can be used in the mod.

How it behaves on Java 8:
- A small launch check, compiled so it still loads on Java 8, runs first. On Java 8 the client shows one clear message in game ("Base Planner needs GTNH's Java 17+ build") and disables the mod; the game keeps running. A Java 8 server logs the same and disables the server half. Nothing crashes.
- The jar's mod info and README say Java 17+.

What phase 0 checks:
- Whether the GTNH 2.9 Java 17+ build loads mod classes compiled to Java 17 bytecode, or whether the mod must stay on Java 8 bytecode (GTNH template with Jabel) while using Java 17 library APIs. Either works for players; it only changes the build setup.
- CI runs the parity test (§5) on Java 17, 21, 25 and 26.

### Choosing the engine

| Engine | Java | Size | Language support | Verdict |
|---|---|---|---|---|
| Port to Java | any | small | n/a | No: double maintenance, drifts from the web planner |
| **Mozilla Rhino 1.9 (current)** | 11+ | ~1.5 MB, pure Java | Much better modern JS than 1.7, still maintained; some features may still need down-levelling | **Candidate**: smallest jar, no native code, every OS |
| **GraalJS** | 17+ (recent releases may need 21+: check in phase 0) | ~30–60 MB, pure Java jars | Full, up-to-date modern JS (ES2024+), no down-levelling | **Candidate**. Risks to test: on a stock JDK it runs without the Graal JIT (interpreter only) unless the JVM is started with extra flags players won't add, so it may be slower than Rhino; Minecraft's class loaders (LaunchWrapper / RetroFuturaBootstrap) may clash with Truffle's module and service loading. If current releases need Java 21+, either use the last release for Java 17 or ask the owner whether to require Java 21+ |
| **Javet (V8)** | 8+ | a native library per OS/CPU (Windows, Linux, macOS; x64, arm64), all shipped in the one jar | Full modern JS, fastest | **Candidate**. Cost: a much bigger jar and native code to load on every platform |
| Mozilla Rhino 1.7.15 | 8+ | ~1.5 MB | ES2015-ish with gaps | No: only needed for Java 8, which is not supported; frozen line |
| Nashorn | 8–14 | built in | ES5.1 | No: gone on Java 17+, which most GTNH players now use |
| Embedded Chromium (JCEF/MCEF) | — | 100 MB+ per OS | Whole web page as is | No: MCEF has no 1.7.10 port, LWJGL2 integration is fragile, and it's a huge download |

Phase 0 settles this with numbers (see §6), not guesswork.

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
- Optional, off by default, op/creative only: **Build now**, placing the blocks and tile entities (ArchitectureCraft shapes) directly, spread over ticks so the server doesn't stall. Useful for servers without WorldEdit.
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

## 4. Repository layout

| Path | What |
|---|---|
| `docs/js/pipeline.js`, `settings.js`, `codec.js` | New shared modules (§2) |
| `mod/` | The Forge 1.7.10 mod, built with the GTNH ExampleMod template (RetroFuturaGradle) |
| `mod/src/main/java/.../engine/` | The JS engine wrapper, worker thread, host interface |
| `mod/src/main/java/.../gui/` | Planner screens, generated from `settings.js` |
| `mod/src/main/java/.../render/` | Hologram and map view |
| `mod/src/main/java/.../compat/` | Schematica, WorldEdit, NEI soft dependencies |
| `mod/src/main/java/.../net/` | Upload channel, server hand-off |
| `mod/build.gradle` | A task that bundles `docs/js` with esbuild into `assets/baseplanner/core.js`, and copies `blocks.json` |

The bundle is built from `docs/js` on every mod build, so the mod never carries a hand-copied generator.

## 5. Testing and releases

- **Parity test (the most important)**: for the ratchet's random bases, the JVM engine and Node produce byte-identical `.schematic`s. Runs in CI with `./gradlew test`. Any engine quirk shows up here, not in a player's world.
- A headless client test (GTNH's test framework or a launched dev client in CI) that opens the screen, generates a base and saves a schematic.
- CI: a second job in `.github/workflows/test.yml` builds the jar and runs the parity test; release jars attached to GitHub releases.
- **Versions**: the mod's version is the planner version it bundles, plus a mod patch number (`1.9.0-1`). `tests/version.test.mjs` grows to check the mod agrees. Plans and share codes from a newer web planner open in an older mod with a "made with a newer planner" warning.
- Each mod release gets a CHANGELOG line; mod-only checks go into CHECKS.md.

## 6. Phases

| Phase | What | Done when |
|---|---|---|
| **0. Engine spike** | Bundle the core with esbuild. Run it in **Rhino 1.9, GraalJS and Javet**, each on Java 17, 21, 25 and 26, on Windows, Linux and macOS: first from a plain Java program, then inside a GTNH 2.9 Java 17+ dev client (to catch class-loader problems). For each: parity with Node on 20 random bases, time for a large base (big castle) and a typical one, memory, jar size, and how much the generator must be down-levelled. Also: Java 17 vs Java 8 bytecode for the mod (§1), and the Java 8 launch check. | A table of the results for the owner and a pick of engine. Target: a large base in under ~5 s. |
| **1. Shared core** | `pipeline.js`, `codec.js`, raw NBT in `schematic.js` (§2.1, 2.3, 2.4). Web planner unchanged to users. | All tests and ratchet unchanged; pipeline test passes. |
| **2. Mod skeleton** | Gradle project, engine on a worker thread, key binding, a bare screen: Randomize + Generate + "Save .schematic". | A random base saved from inside the game loads in Schematica by hand. |
| **3. Placement and hand-off** | Hologram, "Place here", facing, Schematica auto-load, WorldEdit in single player. | Single player: open, randomize, place, `//paste` or print, with no typing of file names or coordinates. |
| **4. Settings as data** | `settings.js` (§2.2); web form generated from it; in-game screens generated from it. | Every web setting is in game; a new web setting appears in game with no Java change. |
| **5. Blocks and colour** | Block picker with real items, search, tiers, NEI; colour finder, palettes, gradients; map view; checks panel. | Parity with the web's Blocks section. |
| **6. Server half** | Upload channel, permissions, WorldEdit clipboard on dedicated servers; optional Build now. | `//paste` works on a dedicated server with the mod; nothing breaks on one without it. |
| **7. Saving, sharing, polish** | Plan list, share codes both ways, GUI 3D view, settings for performance. | Release 1.0 of the mod. |

Phases 0–3 give a useful mod early (randomize, place, paste); 4–5 bring full design control; 6 opens multiplayer WorldEdit.

## 7. Risks

- **Engine speed.** Big bases with auto-lighting are heavy, and GraalJS without its JIT may be slow. Mitigation: phase 0 measures first; the worker thread keeps the game smooth either way.
- **Language gaps** (if Rhino is picked). Down-levelling at build time and the parity test catch them; a lint rule in `tests/` keeps the generator to what the chosen engine handles.
- **Players on Java 8.** They can't use the mod. Mitigation: the in-game message names the fix (GTNH's Java 17+ build), and the README says so up front.
- **Schematica forks.** Reflection with a file-and-message fallback, tested against the fork GTNH 2.9.2 ships.
- **GUI size.** 240 settings in a 1.7.10 GUI needs scrolling sections and search; generating them from `settings.js` keeps this one piece of work instead of 240.
- **Memory.** A large model plus the hologram's render lists; the hologram renders by chunk section, rebuilt only for changed sections.
- **Pack updates.** The catalogue check (§3.7) keeps schematics valid; a pack version bump means a new `blocks.json`, as today.

## 8. Questions to settle

1. ~~Java versions~~ Decided: Java 17 to 26 only, one jar; Java 8 gets a clear message, not a crash (§1).
2. **In-game UI ambition**: full parity with every web control (phase 4–5), or a lighter in-game set (Randomize with padlocks, themes, placement) with the full planner kept on the web?
3. **Server "Build now"**: wanted at all, and for whom (ops, creative only, or survival with materials taken from a chest)?
4. **Distribution**: GitHub releases only, CurseForge/Modrinth, or aiming for inclusion in the GTNH pack (which would mean following GTNH's code style, licence and review process, and building under their organisation's template)?
5. **Licence** for the mod jar, given the bundled ArchitectureCraft meshes (MIT) and the engine's licence (Rhino MPL 2.0, Javet Apache 2.0).
