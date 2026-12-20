// The live page's own output, for checking a refactor changes nothing a user gets. Serves docs/ locally, opens the
// page in headless Chromium, and presses its buttons:
//   node tools/parity/web-schematics.mjs [count] > page-schematics.jsonl      record: plans opened as share links,
//                                                                             .schematic downloaded (default 40)
//   node tools/parity/web-schematics.mjs --check page-schematics.jsonl       the page against a recording
//   node tools/parity/web-schematics.mjs --randomize-record [count] > page-randomize.jsonl
//        record: Randomize pressed with Math.random replaced by a seeded generator (default 12)
//   node tools/parity/web-schematics.mjs --randomize-check page-randomize.jsonl
//   node tools/parity/web-schematics.mjs --randomize [count]                 the page's Randomize against the shared
//                                                                             code (pipeline.js randomBase) in Node
// Exit 1 on any difference or page error. The plans are tools/parity/plans.mjs's.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { deflateRawSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parityPlans, catalogJson, pageSettings, lcg, randomizeStart, randomizeSeed } from './plans.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('../../docs/', import.meta.url));
const [mode, arg] = process.argv.slice(2);
const sha = b => createHash('sha256').update(b).digest('hex');
const readJsonl = f => readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l));
const code = S => Buffer.from(deflateRawSync(Buffer.from(JSON.stringify(S)))).toString('base64url');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try { const f = join(ROOT, /[/\\]$/.test(p) ? p + 'index.html' : p); const body = readFileSync(f); res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(body); }
  catch (e) { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch();

// open a page (optionally with settings as a share link) and wait for its first build
async function open(S) {
  const ctx = await browser.newContext({ acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/textures\.png|favicon/.test(m.text())) errors.push(m.text()); });
  await page.goto(`http://localhost:${port}/${S ? `#p=${code(S)}` : ''}`);
  await page.waitForFunction(() => +document.getElementById('lv').max > 0, null, { timeout: 120000 });
  return { ctx, page, errors };
}
async function download(page) {
  const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 120000 }), page.evaluate(() => document.getElementById('bSchem').click())]);
  return gunzipSync(readFileSync(await dl.path()));
}
// press Randomize with seeded random numbers; the base it kept, as the page's .schematic
async function randomizeOnPage(start, seed) {
  const { ctx, page, errors } = await open(start);
  const note = await page.evaluate(() => document.getElementById('randNote').textContent);
  await page.evaluate(seed => {
    let s = seed >>> 0;
    Math.random = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
    document.getElementById('bRandom').click();
  }, seed);
  await page.waitForFunction(n => document.getElementById('randNote').textContent !== n && !document.getElementById('busy').classList.contains('on'), note, { timeout: 300000 });
  const text = await page.evaluate(() => document.getElementById('randNote').textContent);
  const found = /passed the check/.test(text);
  const tried = +((text.match(/in (\d+) tries/) || [0, found ? 1 : 15])[1]);
  const nbt = found ? await download(page) : null;
  await ctx.close();
  return { found, tried, sha256: nbt && sha(nbt), errors };
}

let bad = 0;
const say = (ok, line) => { if (!ok) bad++; console.log(`${ok ? 'same' : 'DIFFERENT'}  ${line}`); };
try {
  if (mode === '--randomize-record' || mode === '--randomize-check' || mode === '--randomize') {
    const expected = mode === '--randomize-check' ? readJsonl(arg) : null;
    const count = expected ? expected.length : Number(arg || 12);
    let shared = null;
    if (mode === '--randomize') {
      const json = catalogJson(), { catalogFrom, compute, randomBase } = await import('../../docs/js/pipeline.js');
      const { turnModel } = await import('../../docs/js/turn.js'), { schematicNBT } = await import('../../docs/js/schematic.js');
      const cat = catalogFrom(json), { adopt } = pageSettings(json);
      shared = k => { const g = randomBase(adopt(randomizeStart(k)), cat, lcg(randomizeSeed(k))); return { found: !!g.S, tried: g.tried, sha256: g.S && sha(schematicNBT(turnModel(compute(g.S, cat).model, g.S.facing & 3))) }; };
    }
    for (let k = 0; k < count; k++) {
      const start = randomizeStart(k), seed = randomizeSeed(k);
      const got = await randomizeOnPage(start, seed);
      const row = { k, start, seed, found: got.found, tried: got.tried, sha256: got.sha256 };
      const want = expected ? expected[k] : shared ? shared(k) : null;
      if (!want) { console.log(JSON.stringify({ ...row, errors: got.errors })); if (got.errors.length) bad++; continue; }
      say(want.sha256 === got.sha256 && want.tried === got.tried && !got.errors.length,
        `randomize ${k} from ${start.progress || 'no progress'}: ${got.found ? `${got.tried} tr${got.tried > 1 ? 'ies' : 'y'}` : 'no base'}${got.errors.length ? '  errors: ' + got.errors.join(' | ') : ''}`);
    }
    if (expected || shared) console.log(bad ? `${bad} of ${count} random bases differ` : `all ${count} random bases are the same`);
  } else {
    const expected = mode === '--check' ? readJsonl(arg) : null;
    const plans = parityPlans(expected ? expected.length : Number(mode || 40));
    for (let i = 0; i < plans.length; i++) {
      const S = plans[i];
      const { ctx, page, errors } = await open(S);
      const nbt = await download(page);
      await ctx.close();
      const row = { i, style: S.style, seed: S.seed, theme: S.preset, facing: S.facing, progress: S.progress, nbtBytes: nbt.length, sha256: sha(nbt), errors };
      if (!expected) { console.log(JSON.stringify(row)); if (errors.length) bad++; continue; }
      say(expected[i].sha256 === row.sha256 && !errors.length, `${i} ${S.style} seed ${S.seed} (${S.preset}, facing ${S.facing}, ${S.progress || 'no progress'})${errors.length ? '  errors: ' + errors.join(' | ') : ''}`);
    }
    if (expected) console.log(bad ? `${bad} of ${plans.length} plans differ` : `all ${plans.length} plans give the same schematic`);
  }
} finally { await browser.close(); server.close(); }
process.exit(bad ? 1 : 0);
