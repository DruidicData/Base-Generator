// The plans the page-parity check builds (tools/parity/web-schematics.mjs in the browser, tests/pipeline.test.mjs
// in Node), and the page's own defaults and themes, read from app.js as tests/ratchet-metrics.mjs does.
import { readFileSync } from 'node:fs';
import { randomSettings } from '../../docs/js/randomize.js';

const root = new URL('../../docs/', import.meta.url);
export const catalogJson = () => JSON.parse(readFileSync(new URL('blocks.json', root), 'utf8'));

// DEFAULT() and presets() from app.js, so a plan can be completed as the page's adopt() completes it
export function pageSettings(cat = catalogJson()) {
  const src = readFileSync(new URL('js/app.js', root), 'utf8');
  const B = (id, meta = 0, glow = false) => ({ id, meta, glow });
  const byLabel = (label, fallback) => { const b = cat.blocks.find(x => x[2] === label); return b ? B(b[0], b[1]) : fallback; };
  const presets = new Function('B', 'byLabel', `${src.slice(src.indexOf('function presets()'), src.indexOf('const DEFAULT ='))}; return presets;`)(B, byLabel);
  const d = src.slice(src.indexOf('const DEFAULT = () => ('), src.indexOf('\n});\n', src.indexOf('const DEFAULT =')) + 4);
  const DEFAULT = new Function(`${d}; return DEFAULT;`)();
  // as app.js adopt(): defaults under the plan, and theme blocks under its palette
  const adopt = obj => { const S = { ...DEFAULT(), ...obj }; S.palette = { ...(presets()[S.preset] || presets()['White lab']), ...(S.palette || {}) }; return S; };
  return { DEFAULT, presets, adopt };
}

function lcg(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; }

// random plans with a random theme, facing and progress tier, so the catalogue, room accents, progress stand-ins
// and turning are all exercised; every fifth plan a castle or a cross, which random picks rarely give
export function parityPlans(count, cat = catalogJson()) {
  const themes = Object.keys(pageSettings(cat).presets()).sort();
  const rand = lcg(20261218);
  const plans = [];
  for (let i = 0; i < count; i++) {
    const S = randomSettings(rand, themes, i % 5 === 4 ? { style: ['castle', 'cross'][(i / 5 | 0) % 2] } : {});
    S.facing = i & 3;
    S.progress = i % 3 === 0 ? null : cat.tiers[Math.floor(rand() * cat.tiers.length)];
    plans.push(S);
  }
  return plans;
}
