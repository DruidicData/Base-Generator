// Rewrites a bundle into the older JavaScript Rhino runs (Rhino 1.9 has no class syntax, among other gaps).
//   node babel-rhino.mjs IN OUT                       full rewrite to ES5 (preset-env, IE 11): correct but slow
//   node babel-rhino.mjs IN OUT classes,block-scoping,spread   only these transforms (@babel/plugin-transform-*)
import { transformSync } from '@babel/core';
import { readFileSync, writeFileSync } from 'node:fs';
const [inp, out, only] = process.argv.slice(2);
const opts = only
  ? { plugins: only.split(',').map(p => '@babel/plugin-transform-' + p) }
  : { presets: [['@babel/preset-env', { targets: { ie: '11' }, modules: false, useBuiltIns: false }]] };
const { code } = transformSync(readFileSync(inp, 'utf8'), { babelrc: false, configFile: false, compact: false, sourceType: 'script', ...opts });
writeFileSync(out, code);
console.log(`wrote ${out}`);
