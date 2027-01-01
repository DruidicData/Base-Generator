// The shared core (docs/js/pipeline.js, codec.js, schematic.js) that the page and the in-game mod both build with.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import { compute, catalogFrom } from '../docs/js/pipeline.js';
import { turnModel } from '../docs/js/turn.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { DOOR, WALL, FLOOR, OUT } from '../docs/js/layout.js';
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
  const files = ['pipeline', 'themes', 'plans', 'layout', 'factory', 'halls', 'factoryparts', 'catwalks', 'yardworks', 'surrounds', 'surround-art', 'modblocks', 'yard-art', 'fitshapes', 'deco-room', 'art-grid', 'bars', 'feature-art', 'roofsign', 'build', 'floors', 'shapes', 'massing', 'stairtowers', 'colour', 'check', 'randomize', 'turn', 'schematic', 'ghosts', 'settings', 'parts', 'rooms', 'results', 'gradients'];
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

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
test('doorways: the two sides of each are alike, and one at the end of a corridor stands in its middle', () => {
  const themes = presets(cat); let seen = 0;
  for (const o of [{ preset: 'Castle', style: 'ring' }, { preset: 'Utopia', style: 'pavilion', skybridge: true }, { preset: 'White lab', style: 'grid', corridor: 4 }, { preset: 'Industrial', style: 'spine' }]) for (const door of [2, 4]) {
    const S = { ...DEFAULT(), width: 90, length: 72, rooms: 9, corridor: 5, floors: 1, seed: 11, wallBars: false, lanterns: 'off', ...o, door, palette: { ...themes[o.preset] } }, { plan, model: m } = compute(S, cat), l = plan.lays[0], { W, L } = m;
    const T = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? OUT : l.type[x + W * z], at = (x, y, z) => m.pal[m.vox[x + W * (z + L * y)]], Y = m.storeys[0].y, done = new Set();
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) for (const [dx, dz] of [[1, 0], [0, 1]]) {
      if (T(x, z) !== DOOR || done.has(x + W * z) || T(x - dx, z - dz) !== WALL || T(x + dz, z + dx) === WALL || T(x - dz, z - dx) === WALL) continue;
      let n = 1; while (T(x + n * dx, z + n * dz) === DOOR) n++;
      for (let i = 0; i < n; i++) done.add(x + i * dx + W * (z + i * dz));
      if (T(x + n * dx, z + n * dz) !== WALL) continue;
      const side = i => [1, 2, 3].map(y => at(x + i * dx, Y + y, z + i * dz)?.id + ':' + at(x + i * dx, Y + y, z + i * dz)?.meta).join();
      assert.equal(side(-1), side(n), `${o.preset} ${o.style}, doorway at ${x},${z}`); seen++;
      for (const s of [1, -1]) {
        const c = i => [x + i * dx + s * dz, z + i * dz + s * dx], sp = l.spaces[l.sid[c(0)[0] + W * c(0)[1]]];
        if (sp?.kind !== 'corridor') continue;
        let a = 0, b = n - 1; while (a > -9 && T(...c(a - 1)) === FLOOR) a--; while (b < 20 && T(...c(b + 1)) === FLOOR) b++;
        if (b - a + 1 <= 6) assert.equal(Math.abs(a), b - n + 1, `${o.preset} ${o.style}: doorway at ${x},${z} in the middle of its corridor`);
      }
    }
  }
  assert.ok(seen > 60, `${seen}`);
});
