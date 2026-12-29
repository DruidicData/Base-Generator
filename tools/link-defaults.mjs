// Records what share links rely on: every setting's first default and every theme's first blocks (docs/js/themes.js FIRST, forLink), in
// tests/link-defaults.json. It only ever adds what is new: what is there is what links out in the world leave out. Run it after adding a
// setting, a theme or a part: node tools/link-defaults.mjs
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { catalogFrom } from '../docs/js/pipeline.js';
import { firstSettings, firstThemes } from '../docs/js/themes.js';

const file = new URL('../tests/link-defaults.json', import.meta.url), cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url))));
const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { settings: {}, themes: {} }, themes = {};
const now = firstThemes(cat);
for (const n of new Set([...Object.keys(old.themes), ...Object.keys(now)])) themes[n] = { ...now[n], ...old.themes[n] };
const lines = o => Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
writeFileSync(file, `{"settings": {\n${lines({ ...firstSettings(), ...old.settings })}\n},\n"themes": {\n${lines(themes)}\n}}\n`);
console.log('tests/link-defaults.json written');
