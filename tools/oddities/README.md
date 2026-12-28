# Odd things

Builds many random mixes of settings and lists whatever looks wrong, for a person to go through. It changes nothing.

    node tools/oddities/run.mjs 200          # mixes 1 to 200, about a minute
    node tools/oddities/run.mjs 200 1001     # other mixes
    node tools/oddities/run.mjs 100 1 --style ring
    node tools/oddities/run.mjs 100 1 --randomize   # presses of the Randomize button with fine detail on
    node tools/oddities/run.mjs 100 1 --randomize --mirror both   # with Mirror both axes on (or one)

- `mix.mjs` makes mix number N: always the same settings for the same number, until the menus change.
- `walk.mjs` changes a design step by step, as someone working in the menus would (style, theme, size, floors, gradients, a room, any menu), and lists what each change made worse, and settings lost when saved, opened or changed back: `node tools/oddities/walk.mjs 1 40 60 walks.json` (first number, changes per design, seconds, where to save).
- `look.mjs` looks over the build: narrow or blocked doorways, rooms open to the outside, corridors that lead nowhere or run side by side, parts of a room you can't walk to, holes in the floor, blocks floating in the air, windows with a block behind them, 1-wide gaps between walls, what stands on only one side of a mirrored base (sculptures, furniture, stairs and signs aside), and the planner's own warnings.
- `run.mjs` runs the mixes side by side and groups the flags, with the settings that go with each. All of it is saved in `odd-things.json`. `--notes` also lists the notes where something asked for had no room.

A flag is something to look at, not always a fault. It is not part of `npm test`.
