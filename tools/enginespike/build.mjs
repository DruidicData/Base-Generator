// Bundles js/entry.mjs into one plain script per target (out/spike-<target>.js) that sets a global `Spike`.
//   node tools/enginespike/build.mjs [target ...]     (default: es2022)
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
const shims = readFileSync(new URL('js/shims.js', import.meta.url), 'utf8');
const targets = process.argv.slice(2).length ? process.argv.slice(2) : ['es2022'];
for (const target of targets) {
  await build({
    entryPoints: [new URL('js/entry.mjs', import.meta.url).pathname], bundle: true, format: 'iife', globalName: 'Spike',
    target, outfile: new URL(`out/spike-${target}.js`, import.meta.url).pathname, logLevel: 'warning', banner: { js: shims },
  });
  console.log(`built out/spike-${target}.js`);
}
