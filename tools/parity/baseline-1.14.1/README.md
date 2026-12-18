Recordings from the planner page at 1.14.1 (main at c786076), before the shared core is redone on top of it:
`page-schematics.jsonl` (40 plans opened as share links, the .schematic downloaded) and `page-randomize.jsonl`
(12 presses of Randomize with seeded random numbers). Made with `node tools/parity/web-schematics.mjs 40` and
`--randomize-record 12`, and checked to repeat exactly. Once the shared core is merged with 1.14.1, they replace
`../page-schematics.jsonl`, and the page is checked against them with `--check` and `--randomize-check`.
