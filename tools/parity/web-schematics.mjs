// The live page's own output, for checking a refactor changes nothing a user gets: builds a fixed set of random
// plans in Node, opens each as a share link in headless Chromium against a local copy of docs/, presses the
// .schematic download, and prints one JSON line per plan with a hash of the schematic's NBT.
//   node tools/parity/web-schematics.mjs [count] > out.jsonl          (default 30)
//   node tools/parity/web-schematics.mjs --check expected.jsonl        (exit 1 unless every hash matches)
// The plans are tools/parity/plans.mjs's; tests/pipeline.test.mjs builds the same ones in Node and must match.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { deflateRawSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parityPlans } from './plans.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('../../docs/', import.meta.url));
const args = process.argv.slice(2);
const check = args[0] === '--check' ? args[1] : null;
const expected = check ? readFileSync(check, 'utf8').trim().split('\n').map(l => JSON.parse(l)) : null;
const count = expected ? expected.length : Number(args[0] || 30);

const plans = parityPlans(count);

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' };
const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  try { const f = join(ROOT, p.endsWith('/') ? p + 'index.html' : p); res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f)); }
  catch (e) { res.writeHead(404); res.end(); }
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch();
let bad = 0;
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
