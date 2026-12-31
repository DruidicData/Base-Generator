// Writes a base as a .schematic to paste in game, without opening the page, and checks it as Randomize does:
//   node tools/test-base.mjs <file.schematic> '{"style":"factory","preset":"Modern factory","width":72,"length":96}' [docs folder]
// The settings go over the defaults. The docs folder is another version's (git archive <commit> docs), to compare old and new in game.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [file, json, docs = fileURLToPath(new URL('../docs', import.meta.url))] = process.argv.slice(2);
if (!file || !json) { console.error('usage: node tools/test-base.mjs <file.schematic> <settings as JSON> [docs folder]'); process.exit(2); }
const load = f => import(pathToFileURL(resolve(docs, 'js', f)).href);
const [{ catalogFrom, compute }, { DEFAULT, presets }, { schematicNBT }, { problems }] = await Promise.all(['pipeline.js', 'themes.js', 'schematic.js', 'check.js'].map(load));
const cat = catalogFrom(JSON.parse(readFileSync(resolve(docs, 'blocks.json'), 'utf8'))), themes = presets(cat);
const given = JSON.parse(json), S = { ...DEFAULT(), ...given };
for (const k of Object.keys(given)) if (!(k in DEFAULT())) throw new Error(`no such setting: ${k}`);
if (!themes[S.preset]) throw new Error(`no such theme: ${S.preset}`);
S.palette = { ...themes[S.preset], ...given.palette };
const { plan, model: m, stats } = compute(S, cat);
writeFileSync(file, gzipSync(schematicNBT(m)));
const tiles = m.pal.reduce((n, p, v) => n + (p?.detail ? p.detail.length * m.counts[v] : 0), 0), bad = problems(plan.lays, m, stats);
console.log(`${file}: ${m.W} x ${m.L}, ${m.H} high, main floor on layer ${m.floorY}, ${tiles} tiles\n  ${bad.length ? bad.join('\n  ') : 'no problems'}`);
