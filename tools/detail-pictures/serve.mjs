// Serves the repo to this computer only and saves the pictures its two pages send: shoot.html's into docs/img/details, choices.html's into docs/img/choices (and the sheets of its view() into mockups/review, which is not part of the site).
// Run: node tools/detail-pictures/serve.mjs, open http://127.0.0.1:8773/tools/detail-pictures/shoot.html (see README.md)
import http from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PORT = 8773, root = fileURLToPath(new URL('../../', import.meta.url)), out = path.join(root, 'docs', 'img');
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json' };
http.createServer(async (q, r) => {
  try {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname);
    if (q.method === 'POST') {
      const n = u.slice(1), sheet = /^review\/[\w-]+\.jpg$/.test(n), at = /^choices\//.test(n) ? n : `details/${n}`;
      if (q.headers.origin !== `http://127.0.0.1:${PORT}` || !sheet && !/^(details|choices)\/[\w-]+\.webp$/.test(at)) return r.writeHead(403).end();
      const b = []; for await (const c of q) b.push(c);
      await (sheet && mkdir(path.join(root, 'mockups', 'review'), { recursive: true })); await writeFile(sheet ? path.join(root, 'mockups', n) : path.join(out, at), Buffer.concat(b)); return r.end('ok');
    }
    const f = path.join(root, u); if (!f.startsWith(root)) return r.writeHead(403).end();
    const b = await readFile(f);
    r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b);
  } catch { r.writeHead(404).end(); }
}).listen(PORT, '127.0.0.1', () => console.log(['shoot', 'choices'].map(p => `http://127.0.0.1:${PORT}/tools/detail-pictures/${p}.html`).join('\n')));
