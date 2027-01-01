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

To look something over while it is being made, `await view([{ label, s: { preset: 'Brick foundry', … }, w: { yaw: 0.4, pitch: 0.2, at: [0.5, 0.9], up: 4, size: 24, k: 1 } }, …], { width: 480 })`
draws any plans from any place, side by side, and saves nothing unless `save: 'a-name'` is given: then one sheet of them goes to `mockups/review`. `at` is the place looked at in parts of the plot, `size` how many blocks fit across.

`await howto([…])`, with the same list, saves each picture as `mockups/review/howto-<label>.jpg`, 600 × 400: move the good ones to `docs/img/howto` for the guide.

After a change to what a new plan starts with, take every picture again (`run([…all keys], { save: true })`) and keep those it says differ: `git checkout` the rest.
