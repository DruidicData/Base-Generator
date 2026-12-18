// The shared core (docs/js/pipeline.js, codec.js, schematic.js) that the page and the in-game mod both build with.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import { compute, catalogFrom } from '../docs/js/pipeline.js';
import { turnModel } from '../docs/js/turn.js';
import { schematicNBT, utf8 } from '../docs/js/schematic.js';
import { shareCode, readShare, codeIn } from '../docs/js/codec.js';
import { parityPlans, pageSettings, catalogJson } from '../tools/parity/plans.mjs';

const root = new URL('../', import.meta.url);

test('pipeline builds the same .schematic as the page, byte for byte, for every plan in tools/parity/page-schematics.jsonl', () => {
  // the page's hashes come from tools/parity/web-schematics.mjs, which presses the download button in a real browser
  const expected = readFileSync(new URL('tools/parity/page-schematics.jsonl', root), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
  const plans = parityPlans(expected.length, json);
  const differ = [];
  plans.forEach((plan, i) => {
    const S = adopt(plan);
    const nbt = schematicNBT(turnModel(compute(S, cat).model, S.facing & 3));
    const sha = createHash('sha256').update(nbt).digest('hex');
    if (sha !== expected[i].sha256) differ.push(`${i} (${S.style}, seed ${S.seed}, ${S.preset})`);
  });
  assert.deepEqual(differ, [], `plans that build differently from the page: ${differ.join(', ')}. If the page changed on purpose, run node tools/parity/web-schematics.mjs 40 > tools/parity/page-schematics.jsonl`);
});

test('shared core: no browser APIs in the modules the mod runs', () => {
  const files = ['pipeline', 'themes', 'plans', 'layout', 'build', 'floors', 'shapes', 'massing', 'stairtowers', 'colour', 'check', 'randomize', 'turn', 'schematic', 'ghosts', 'settings', 'parts', 'rooms', 'results', 'gradients'];
  // the API in use (a name followed by . or ( or new), not the word inside a string
  const BROWSER = /\b(document|window|localStorage|sessionStorage|navigator|location|performance)\s*\.|\b(fetch|requestAnimationFrame|atob|btoa)\s*\(|\bnew\s+(TextEncoder|TextDecoder|CompressionStream|DecompressionStream|Blob|Response|Image|Worker)\b/;
  const found = [];
  for (const f of files) {
    const lines = readFileSync(new URL(`docs/js/${f}.js`, root), 'utf8').split('\n');
    lines.forEach((l, n) => { const code = l.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, "''").replace(/\/\/.*$/, ''); if (BROWSER.test(code)) found.push(`${f}.js:${n + 1}: ${l.trim().slice(0, 80)}`); });
  }
  assert.deepEqual(found, []);
});

test('share codes: written and read back, read from a whole link, and the same as raw DEFLATE made elsewhere', async () => {
  const S = { style: 'castle', seed: 123, roomNames: { 'North Hall': 'Smeltery ⚒ Süd' }, palette: { wall: { id: 'etfuturum:concrete', meta: 3 } } };
  const code = await shareCode(S);
  assert.match(code, /^[\w-]+$/);
  assert.deepEqual(await readShare(code), S);
  assert.deepEqual(await readShare(`https://example.org/Base-Generator/#p=${code}`), S);
  // a code from another DEFLATE (Node's zlib here, Java's Inflater in the mod) reads the same
  const other = deflateRawSync(Buffer.from(JSON.stringify(S))).toString('base64url');
  assert.deepEqual(await readShare(other), S);
  assert.equal(codeIn('not a code!'), null);
  await assert.rejects(readShare('nope nope'));
});

test('schematic strings: UTF-8 exactly as TextEncoder writes it', () => {
  for (const s of ['abc', 'Glowing Lab Block (meta 3)', 'ü€𝄞', 'a\ud800b', '\udc00', '\ud83d\ude00x', 'é'.repeat(300)])
    assert.deepEqual([...utf8(s)], [...new TextEncoder().encode(s)], JSON.stringify(s));
});
