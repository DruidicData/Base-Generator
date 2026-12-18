// Bundles entry.mjs into out/planner-core.js (a plain script setting the global `PlannerCore`), copies the block
// catalogue beside it, and writes out/core.json: the planner version and a SHA-256 of each file, for the mod to
// pin. Then checks it with check.mjs.
//   cd tools/core-bundle && npm ci && node build.mjs
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = p => fileURLToPath(new URL(p, import.meta.url));
const { version } = JSON.parse(readFileSync(here('../../package.json'), 'utf8'));
let commit = null;
try { commit = execSync('git rev-parse HEAD', { cwd: here('.') }).toString().trim(); } catch (e) { /* not a checkout */ }
mkdirSync(here('out'), { recursive: true });
await build({
  entryPoints: [here('entry.mjs')], bundle: true, format: 'iife', globalName: 'PlannerCore', target: 'es2022',
  outfile: here('out/planner-core.js'), define: { __PLANNER_VERSION__: JSON.stringify(version) },
  legalComments: 'inline', logLevel: 'warning',
  banner: { js: `// GTNH Base Planner ${version} core${commit ? ` (${commit.slice(0, 12)})` : ''}. MIT licence. Built from docs/js by tools/core-bundle.` },
});
copyFileSync(here('../../docs/blocks.json'), here('out/blocks.json'));
// The page's colours, for the mod to draw its screens like the website: the dark values of the colour variables in
// docs/index.html's :root (light-dark(light, dark) takes the dark one). Only plain #rrggbb values; gradients are skipped.
const root = /:root\{([^}]*)\}/.exec(readFileSync(here('../../docs/index.html'), 'utf8'))?.[1];
if (!root) throw new Error('no :root block in docs/index.html');
const theme = {};
for (const [, name, value] of root.matchAll(/--([a-z-]+):([^;]+)/g)) {
  const v = value.trim(), dark = /^light-dark\(\s*#[0-9a-f]{3,6}\s*,\s*(#[0-9a-f]{3,6})\s*\)$/i.exec(v)?.[1] ?? v;
  if (/^#[0-9a-f]{6}$/i.test(dark)) theme[name] = dark.toLowerCase();
  else if (/^#[0-9a-f]{3}$/i.test(dark)) theme[name] = '#' + [...dark.slice(1)].map(c => c + c).join('').toLowerCase();
}
// and the page's buttons (its last .btn rules, the pixel style): face, edge, text and bevel colours
const html = readFileSync(here('../../docs/index.html'), 'utf8');
const rule = sel => { let m; const re = new RegExp(`(?:^|[}\\s])${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{([^}]*)\\}`, 'gm'); const all = []; while ((m = re.exec(html))) all.push(m[1]); return all.join(';'); };   // the cascade: later rules win
const prop = (body, p) => [...body.matchAll(new RegExp(`(?:^|;)${p}:([^;]+)`, 'g'))].pop()?.[1].trim();
const hex = v => (v && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : v && /^#[0-9a-f]{3}$/i.test(v) ? '#' + [...v.slice(1)].map(c => c + c).join('').toLowerCase() : null);
const colour = v => hex(v) ?? (/^var\(--([a-z-]+)\)$/.exec(v || '')?.[1] in theme ? theme[/^var\(--([a-z-]+)\)$/.exec(v)[1]] : null);
const bevel = body => [...(prop(body, 'box-shadow') || '').matchAll(/#[0-9a-f]{3,6}\b|var\(--[a-z-]+\)/gi)].map(m => colour(m[0]));
for (const [key, sel, hover] of [['btn', '.btn', '.btn:hover'], ['pri', '.btn.pri,.btn.hz', '.btn.pri:hover,.btn.hz:hover']]) {
  const body = rule(sel), [hi, lo] = bevel(body);
  const edge = /border:\S+\s+\S+\s+(#[0-9a-f]{3,6})/i.exec(prop(body, 'border') ? `border:${prop(body, 'border')}` : '')?.[1];
  Object.assign(theme, Object.fromEntries(Object.entries({
    [`${key}-face`]: colour(prop(body, 'background')), [`${key}-ink`]: colour(prop(body, 'color')), [`${key}-edge`]: hex(edge),
    [`${key}-hi`]: hi, [`${key}-lo`]: lo, [`${key}-hover`]: colour(prop(rule(hover), 'background')),
  }).filter(([, v]) => v)));
}
for (const need of ['bg', 'ink', 'panel', 'band', 'glow', 'warn', 'ok', 'btn-face', 'btn-ink', 'pri-face', 'pri-ink']) if (!theme[need]) throw new Error(`theme: --${need} missing`);
writeFileSync(here('out/theme.json'), JSON.stringify(theme, null, 2) + '\n');
const sha = f => createHash('sha256').update(readFileSync(here(`out/${f}`))).digest('hex');
const files = Object.fromEntries(['planner-core.js', 'blocks.json', 'theme.json'].map(f => [f, sha(f)]));
writeFileSync(here('out/core.json'), JSON.stringify({ plannerVersion: version, commit, files }, null, 2) + '\n');
console.log(`built out/planner-core.js for planner ${version}`);
