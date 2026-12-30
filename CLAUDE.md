# Notes for working on this repo

- After changing any file in `docs/js/` or `docs/index.html`, run `node tools/stamp.mjs`; a test fails otherwise.
- Run `npm test` before committing.
- Before drawing anything new (a machine, a monument, a piece of a building), read `SCULPTING.md`: it lists the shared shapes and tools. Put
  anything another design could use in those modules, and add it to that list.
- With every user-facing change, add a brief line to `CHANGELOG.md` (newest first). Releases follow semantic versioning as
  CHANGELOG.md's "Version numbers" section defines it: when releasing, add a `## X.Y.Z — YYYY-MM-DD` heading and set the
  same version in `package.json` and the footer of `docs/index.html` (`id="version"`); `tests/version.test.mjs` checks they agree.
- `CHECKS.md` is the plain-language list of every check and test. When you add, rename or remove a test
  (`tests/*.test.mjs`), a check in `docs/js/check.js` or a warning in `docs/js/build.js`, describe it in
  `CHECKS.md` under the right heading and update its hidden `<!-- test: ... -->` or `<!-- check: ... -->`
  line. `tests/checks-doc.test.mjs` fails until you do, and prints the marker line to add.
- For ad-hoc checks (profiling, screenshots, before/after comparisons), use random bases from the randomizer
  (`randomSettings` in Node, or the Randomize button in the browser), several of them, not one fixed plan or
  share link, so problems on other plans are caught.
- The ratchet (`tests/ratchet.test.mjs`, figures in `tests/ratchet-metrics.mjs`, baseline `tests/ratchet.json`)
  guards quality figures over a fixed set of random bases. With every code change:
  - run `npm run ratchet` before committing and include its table in your report to the user;
  - if a figure improved, commit the tightened `tests/ratchet.json` with the change;
  - if a figure got worse, fix it; only if the trade-off is deliberate and worth it, ask the user, then run
    `npm run ratchet -- --accept` and say why in the commit message;
  - when a change adds or improves something measurable that the ratchet doesn't track yet, consider adding a
    figure to `FIGURES` and `measure()` (keep it deterministic: counts, not timings), and describe it in CHECKS.md.
