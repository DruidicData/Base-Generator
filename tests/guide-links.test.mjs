// The page's links into the guides: each opens a part that is there (GUIDE.md, COLOURS.md, README.md), and so do the guides' own links and pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const at = f => new URL(`../${f}`, import.meta.url), read = f => readFileSync(at(f), 'utf8');
// a heading's name in a link, as GitHub makes it
const slug = h => h.trim().replace(/<[^>]*>/g, '').toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const parts = f => new Set([...read(f).matchAll(/^#{1,6} (.+)$/gm)].map(m => slug(m[1])));
const DOCS = ['GUIDE.md', 'COLOURS.md', 'README.md', 'CHANGELOG.md'], known = Object.fromEntries(DOCS.map(f => [f, parts(f)]));

test('guide: every link from the planner opens a part of the guide that is there, and each section has one', () => {
  const page = ['docs/index.html', 'docs/js/app.js', 'docs/js/detailmenu.js'].map(read).join('\n');
  const links = [...page.matchAll(/Base-Generator\/blob\/main\/(\w+\.md)(?:#([\w-]+))?/g)];
  assert.ok(links.length > 15);
  for (const [all, file, part] of links) { assert.ok(existsSync(at(file)), all); if (part) assert.ok(known[file].has(part), `${file} has no part #${part}`); }
  for (const head of read('docs/index.html').matchAll(/<header class="ph">.*/g)) if (!head[0].includes('<h2>About<')) assert.match(head[0], /class="help"[^>]*GUIDE\.md#/, head[0].slice(0, 80));
});

test('guide: the links and pictures inside the guides are there', () => {
  for (const f of DOCS) {
    const text = read(f);
    for (const [, file, part] of text.matchAll(/\]\((?!https?:)([\w./-]*)(?:#([\w-]+))?\)/g)) {
      assert.ok(!file || existsSync(at(file)), `${f}: ${file}`);
      if (part && known[file || f]) assert.ok(known[file || f].has(part), `${f}: #${part} in ${file || f}`);
    }
    for (const [, src] of text.matchAll(/<img src="(?!https?:)([^"]+)"/g)) assert.ok(existsSync(at(src)), `${f}: ${src}`);
  }
});
