# Engine spike (mod plan phase 0)

Which JavaScript engine should the in-game mod (see `MOD-PLAN.md`) use to run the planner's generator? This
folder runs the real generator (`docs/js`) in each candidate engine from Java and checks the results against Node.

**Result (17 December 2026): Javet (V8).** It is the only candidate that is both correct and fast. It built every
test base byte-identical to Node on every platform and Java version tried, and inside a real GTNH dev server and client.
Rhino and GraalJS are far too slow, and Rhino also builds wrong bases unless the code is fully rewritten into ES5.

## What is tested

`js/entry.mjs` makes 24 seeded random bases (20 as the randomizer makes them, and 4 large 144 × 144 ones of 3 or 4 floors),
each built the way the app builds it (ladder retries, light, auto-lighting, checks), turned to a facing, and written as
a `.schematic`. For each base it reports a 64-bit hash of the schematic's NBT bytes. A run passes when every hash is
the same as Node's (`reference-node.jsonl`, recorded with `node node-run.mjs`; re-recorded for planner 1.14.1, as the generator builds some bases differently since 1.9.0). Times are for the generator only, on the engine's thread.

## Results

All figures are seconds for the whole set of 24 bases. "Pass 1" is a cold start. "Pass 2" repeats the set, so the
engine is warmed up. "Worst" is the slowest single base in pass 1. Node runs the same set in 7.9 s here.

### On this Linux x86_64 container (4 cores)

| Engine | Java | Identical to Node | Pass 1 | Pass 2 | Worst base | Notes |
|---|---|---|---|---|---|---|
| **Javet 6.0.5 (V8)** | 17 | 24/24 | 5.3 | 4.3 | 1.0 | |
| **Javet** | 21 | 24/24 | 5.0 | 3.9 | 0.9 | |
| **Javet** | 25 | 24/24 | 5.8 | 4.1 | 1.2 | |
| **Javet** | 26 | 24/24 | 4.7 | 3.9 | 0.9 | |
| GraalJS 25.6 | 21 | 24/24 | 189 | 178 | 27 | Interpreter only: a normal JDK can't run Graal's compiler |
| GraalJS 25.6 + Graal compiler jars, JVMCI flags | 25 | 24/24 | 169 | 160 | 24 | Still interpreted: "non-JVMCI version" (Temurin) |
| GraalJS 25.6 on Oracle GraalVM 25.0.4 | 25 | 24/24 | 181 | 167 | 31 | Still interpreted: GraalJS must match the GraalVM version exactly |
| GraalJS 25.0.4 on Oracle GraalVM 25.0.4 (best case) | 25 | 24/24 | 96 | 42 | 22 | Compiled; still 10–20 × slower than Javet |
| Rhino 1.9.3, full ES5 rewrite (Babel preset-env) | 21 | 24/24 | 303 | — | 49 | Compiled and interpreted mode alike |
| Rhino 1.9.3, only classes, `let`/`const` and spread rewritten | 21 | **1/24** | 148 | — | 27 | Builds different bases: Rhino's own ES2015 features don't behave as specified |
| GraalJS 25.6 | 17 | (starts) | — | — | — | Runs, interpreter only |

GraalJS needs about 67 MB of jars, against about 16 MB for one platform of Javet and 1.6 MB for Rhino.

### Javet on every platform (GitHub Actions, `.github/workflows/engine-spike.yml`)

Every job: 24/24 identical to Node on that machine, and to `reference-node.jsonl`.

| Platform | Java 8 | Java 17 | Java 21 | Java 25 | Java 26 | Node (Java 21 runner) |
|---|---|---|---|---|---|---|
| Linux x86_64 | 6.8 | 7.4 | 7.1 | 5.2 | 4.0 | 10.9 |
| Linux arm64 | 4.8 | 3.2 | 5.0 | 3.4 | 3.3 | 7.5 |
| Windows x86_64 | 7.8 | 5.8 | 5.3 | 7.6 | 7.5 | 9.0 |
| macOS arm64 | — | 6.8 | 6.2 | 5.6 | 5.5 | 10.5 |
| macOS x86_64 (Intel) | 15.2 | 13.1 | 18.5 | 12.9 | 11.1 | 25.9 |

Pass 1 seconds; runner speeds vary from run to run by about ±40%. Java 8 runs `src/java8/spike/Java8Spike.java`
(Spike.java itself needs Java 17 for GraalJS). There is no Temurin Java 8 for Apple silicon; GTNH's Java 8 pack runs
on those Macs as x64 under Rosetta, which the Intel job covers. The slowest base was 0.6–1.4 s everywhere, and 2.2–2.9 s on the (slow) Intel Mac runners. Javet was
faster than Node on every runner.

### Inside GTNH's Forge (the `forge/` test mod)

The `forge/` mod, built on GTNH's ExampleMod template, loads Javet and the bundle through Minecraft's class loader
(`LaunchClassLoader`, under RetroFuturaBootstrap and lwjgl3ify with Hodgepodge, as GTNH's Java 17+ pack runs), builds
bases 3, 14, 1 and 20 (the large one), and quits. All four hashes matched Node in every run:

| Side | Java 8 (LWJGL 2, plain LaunchWrapper) | Java 17 | Java 21 | Java 25 |
|---|---|---|---|---|
| Dedicated server (`runServer`, `runServer17/21/25`) | ✓ 0.61 s for the large base | ✓ 0.57 s | ✓ 0.50 s | ✓ 0.51 s |
| Client, on the client thread (`runClient`, `runClient17/25`, Xvfb + Mesa) | ✓ 0.53 s | ✓ 0.48 s | — | ✓ 0.56 s |

The bundle loads in about 0.4 s. GTNH's template has no Java 26 run task; Java 26 is covered by the plain-Java runs above.

## Findings for the mod

- **Engine: Javet.** It is correct everywhere and faster than Node. A whole large base takes under about 0.6 s on a
  normal machine, so the in-game planner can rebuild while you change settings, as the website does.
- **Shims.** A bare engine has no browser APIs. The generator needed only `TextEncoder` (in `schematic.js`); `js/shims.js`
  supplies it. Phase 1 (`pipeline.js`) should keep browser APIs out of the shared code.
- **Native libraries.** Javet needs one per platform (MB, compressed in a jar): Linux x86_64 16.7, Linux arm64 15.4,
  macOS x86_64 17.8, macOS arm64 16.5, Windows x86_64 11.9. That is **about 78 MB for one jar with all five**, or
  about 55 MB with xz compression, unpacked on first start (the Linux library is 50.6 MB unpacked, 10.9 MB as xz).
- **Java 8 works.** Javet's jar is Java 8 bytecode (class version 52) and it gave identical results on Java 8 in every
  test above, so the engine is no reason to drop Java 8.
- **No Windows on ARM build** of Javet. Players there usually run x64 Java under emulation, which would load the x64 library.
- Javet's classes must not be relocated when they are shaded into the mod jar: the native library looks them up by name.
- GraalJS is ruled out for players: its compiler only runs on a JVMCI JDK (GraalVM) with the exact same version as the
  GraalJS jars, which a mod can't control. Without it, GraalJS is 30–40 × slower than Javet.

## Running it

Node 20+ and Java 17+, from `tools/enginespike`:

```bash
npm ci
```

```bash
node build.mjs es2022
```

```bash
node node-run.mjs > node.jsonl
```

```bash
mvn -B -q package
```

```bash
java -cp 'target/classes:target/lib/*' spike.Spike javet out/spike-es2022.js 2 > results/javet.jsonl
```

```bash
python3 compare.py --strict node.jsonl results/javet.jsonl
```

The engines are `javet`, `graal`, `rhino` and `rhino-interp`. Rhino needs the rewritten bundle: `node babel-rhino.mjs
out/spike-es2022.js out/spike-rhino.js`, or, for the partial rewrite, add `classes,block-scoping,spread` and give it the
`es2015` bundle. On other platforms, pass `-Djavet.native=javet-v8-<os>-<arch>` to `mvn`.

The Forge test: copy `out/spike-es2022.js` to `forge/src/main/resources/assets/enginespike/spike.js`, then in `forge/`, with
a Java 25 JDK for Gradle, run `./gradlew runServer17` (or `runClient17`, `runServer21`, `runServer25`, ..., and
`runServer` or `runClient` for Java 8). Headless, the client needs Xvfb, Mesa's EGL (Java 17+) and `xrandr` (Java 8).
