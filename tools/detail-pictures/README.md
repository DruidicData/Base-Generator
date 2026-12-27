# Example pictures for the galleries

Two pages: `shoot.html` for the Tiles tab, `choices.html` for Details and Plan (last section).

## The Tiles tab

The gallery in the Tiles tab shows each choice as a picture (`docs/img/details/<setting>-<choice>.webp`, 600 × 400).
`tests/detailmenu.test.mjs` fails when a choice has no picture, so a new design needs one:

1. `node tools/detail-pictures/serve.mjs`, and open <http://127.0.0.1:8773/tools/detail-pictures/shoot.html>.
2. In the browser's console: `await run(['medallions'])` draws every choice of that setting on the page, to look over first.
3. `await run(['medallions'], { save: true })` saves them, and names each that looks different from the picture it replaces. Add `only: ['9']` for some of the choices.

A new setting needs a scene in `SC` in `shoot.html`: the plan that shows it best. The camera then finds, by building a small base with and
without the detail, the place where the two differ most. `sun` lights a scene from the side, for shallow relief.

## Details and Plan

The same with <http://127.0.0.1:8773/tools/detail-pictures/choices.html>, which saves to `docs/img/choices`; `tests/choicemenu.test.mjs` checks
that each choice has one. Its scenes can also show a whole base (`fit`), without its roof, cut in half, or below the ground (`earth`).
