# Notes for working on this repo

- After changing any file in `docs/js/` or `docs/index.html`, run `node tools/stamp.mjs`; a test fails otherwise.
- Run `npm test` before committing.
- `CHECKS.md` is the plain-language list of every check and test. When you add, rename or remove a test
  (`tests/*.test.mjs`), a check in `docs/js/check.js` or a warning in `docs/js/build.js`, describe it in
  `CHECKS.md` under the right heading and update its hidden `<!-- test: ... -->` or `<!-- check: ... -->`
  line. `tests/checks-doc.test.mjs` fails until you do, and prints the marker line to add.
- For ad-hoc checks (profiling, screenshots, before/after comparisons), use random bases from the randomizer
  (`randomSettings` in Node, or the Randomize button in the browser), several of them, not one fixed plan or
  share link, so problems on other plans are caught.
