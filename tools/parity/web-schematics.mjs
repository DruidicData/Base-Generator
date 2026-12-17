// The live page's own output, for checking a refactor changes nothing a user gets: builds a fixed set of random
// plans in Node, opens each as a share link in headless Chromium against a local copy of docs/, presses the
// .schematic download, and prints one JSON line per plan with a hash of the schematic's NBT.
//   node tools/parity/web-schematics.mjs [count] > out.jsonl          (default 30)
//   node tools/parity/web-schematics.mjs --check expected.jsonl        (exit 1 unless every hash matches)
//   node tools/parity/web-schematics.mjs --randomize [count]           (default 12)
// --randomize presses the page's Randomize button with Math.random replaced by a seeded generator, and checks the
// base it keeps against pipeline.js randomBase in Node given the same numbers (exit 1 unless every one matches).
// The plans are tools/parity/plans.mjs's; tests/pipeline.test.mjs builds the same ones in Node and must match.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { deflateRawSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parityPlans, catalogJson, pageSettings, lcg } from './plans.mjs';
import { catalogFrom, compute, randomBase } from '../../docs/js/pipeline.js';
import { turnModel } from '../../docs/js/turn.js';
import { schematicNBT } from '../../docs/js/schematic.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('../../docs/', import.meta.url));
const args = process.argv.slice(2);
const check = args[0] === '--check' ? args[1] : null;
const randomizing = args[0] === '--randomize';
const expected = check ? readFileSync(check, 'utf8').trim().split('\n').map(l => JSON.parse(l)) : null;
const count = expected ? expected.length : Number((randomizing ? args[1] : args[0]) || (randomizing ? 12 : 30));

const plans = randomizing ? [] : parityPlans(count);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try { const f = join(ROOT, p.endsWith('/') ? p + 'index.html' : p); res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); }
  catch (e) { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch();
let bad = 0;

// what Randomize starts from: the page's defaults, every third with a progress tier (so themes get adapted)
const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
const startOf = k => k % 3 ? { progress: json.tiers[(k * 7) % json.tiers.length] } : {};
async function download(page) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.evaluate(() => document.getElementById('bSchem').click())]);
  return gunzipSync(readFileSync(await dl.path()));
}
if (randomizing) try {
  for (let k = 0; k < count; k++) {
    const start = startOf(k), seed = 5000 + k;
    const g = randomBase(adopt(start), cat, lcg(seed));
    const want = g.S ? sha(schematicNBT(turnModel(compute(g.S, cat).model, g.S.facing & 3))) : null;
    const ctx = await browser.newContext({ acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    const link = Buffer.from(deflateRawSync(Buffer.from(JSON.stringify(start)))).toString('base64url');
    await page.goto(`http://localhost:${port}/#p=${link}`);
    await page.waitForFunction(() => +document.getElementById('lv').max > 0, null, { timeout: 120000 });
    const note = await page.evaluate(() => document.getElementById('randNote').textContent);
    await page.evaluate(seed => {
      let s = seed >>> 0;
      Math.random = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
      document.getElementById('bRandom').click();
    }, seed);
    await page.waitForFunction(n => document.getElementById('randNote').textContent !== n && !document.getElementById('busy').classList.contains('on'), note, { timeout: 300000 });
    const got = g.S ? sha(await download(page)) : null;
    await ctx.close();
    const ok = got === want && !errors.length;
    if (!ok) bad++;
    console.log(`${ok ? 'same' : 'DIFFERENT'}  ${k} ${g.S ? `${g.S.style} seed ${g.S.seed} (${g.S.preset || g.S.paletteFrom}, ${g.tried} tr${g.tried > 1 ? 'ies' : 'y'})` : 'no base found'}, from ${start.progress || 'no progress'}${errors.length ? '  errors: ' + errors.join(' | ') : ''}`);
  }
} finally { await browser.close(); server.close(); }
if (randomizing) { console.log(bad ? `${bad} of ${count} random bases differ` : `all ${count} random bases are the same as the page's`); process.exit(bad ? 1 : 0); }

try {
  for (let i = 0; i < plans.length; i++) {
    const S = plans[i];
    const link = Buffer.from(deflateRawSync(Buffer.from(JSON.stringify(S)))).toString('base64url');
    const ctx = await browser.newContext({ acceptDownloads: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/textures\.png|favicon/.test(m.text())) errors.push(m.text()); });
    await page.goto(`http://localhost:${port}/#p=${link}`);
    await page.waitForFunction(() => +document.getElementById('lv').max > 0, null, { timeout: 120000 });
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.evaluate(() => document.getElementById('bSchem').click())]);
    const gz = readFileSync(await dl.path());
    const nbt = gunzipSync(gz);
    const row = { i, style: S.style, seed: S.seed, theme: S.preset, facing: S.facing, progress: S.progress, nbtBytes: nbt.length,
      sha256: createHash('sha256').update(nbt).digest('hex'), errors };
    await ctx.close();
    if (expected) {
      const e = expected[i];
      const ok = e.sha256 === row.sha256 && !errors.length;
      if (!ok) bad++;
      console.log(`${ok ? 'same' : 'DIFFERENT'}  ${i} ${S.style} seed ${S.seed} (${S.preset}, facing ${S.facing}, ${S.progress || 'no progress'})${errors.length ? '  errors: ' + errors.join(' | ') : ''}`);
    } else console.log(JSON.stringify(row));
  }
} finally { await browser.close(); server.close(); }
if (expected) { console.log(bad ? `${bad} of ${plans.length} plans differ` : `all ${plans.length} plans give the same schematic`); process.exit(bad ? 1 : 0); }
