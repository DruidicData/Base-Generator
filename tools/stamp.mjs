// Stamps each script in docs/js with a hash of its contents, so browsers load a new copy whenever a
// script changes instead of running an old one from their cache (GitHub Pages lets them keep files
// for 10 minutes). Run after changing any script: npm run stamp
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const root = new URL('../docs/', import.meta.url);
export function stamps() {
  const out = {};
  for (const f of readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).sort())
    out[f] = createHash('sha1').update(readFileSync(new URL(`js/${f}`, root), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 10);
  return out;
}
export function stamped(html, st = stamps()) {
  const map = { imports: Object.fromEntries(Object.entries(st).map(([f, h]) => [`./js/${f}`, `./js/${f}?v=${h}`])) };
  const block = `<!-- modules: written by tools/stamp.mjs -->\n<script type="importmap">${JSON.stringify(map)}</script>\n<script type="module" src="js/app.js?v=${st['app.js']}"></script>\n<!-- /modules -->`;
  // (the page keeps its own line endings: a Windows checkout may have CRLF)
  return html.replace(/<!-- modules:[\s\S]*?<!-- \/modules -->|<script type="module" src="js\/app\.js[^"]*"><\/script>/, html.includes('\r\n') ? block.replace(/\n/g, '\r\n') : block);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const page = new URL('index.html', root);
  writeFileSync(page, stamped(readFileSync(page, 'utf8')));
  console.log('stamped', stamps());
}
