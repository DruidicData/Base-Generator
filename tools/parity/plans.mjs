// The plans the page-parity check builds (tools/parity/web-schematics.mjs in the browser, tests/pipeline.test.mjs
// in Node), and the page's own defaults and themes. Works on the page as it is now (themes.js) and on a page from
// before the shared core (the themes and defaults read out of app.js), so baselines can be recorded from either.
import { readFileSync, existsSync } from 'node:fs';
import { randomSettings } from '../../docs/js/randomize.js';

const root = new URL('../../docs/', import.meta.url);
export const catalogJson = () => JSON.parse(readFileSync(new URL('blocks.json', root), 'utf8'));
const shared = existsSync(new URL('js/themes.js', root));
const themesMod = shared ? await import(new URL('js/themes.js', root)) : null;
const pipelineMod = shared ? await import(new URL('js/pipeline.js', root)) : null;

// the page's defaults and themes, and adopt() as the page completes a plan
export function pageSettings(json = catalogJson()) {
  if (shared) {
    const cat = pipelineMod.catalogFrom(json);
    return { DEFAULT: themesMod.DEFAULT, presets: () => themesMod.presets(cat), adopt: obj => themesMod.adoptSettings(obj, cat) };
  }
  // before the shared core: DEFAULT() and presets() evaluated out of app.js
  const src = readFileSync(new URL('js/app.js', root), 'utf8');
  const B = (id, meta = 0, glow = false) => ({ id, meta, glow });
  const byLabel = (label, fallback) => { const b = json.blocks.find(x => x[2] === label); return b ? B(b[0], b[1]) : fallback; };
  const presets = new Function('B', 'byLabel', `${src.slice(src.indexOf('function presets()'), src.indexOf('const DEFAULT ='))}; return presets;`)(B, byLabel);
  const d = src.slice(src.indexOf('const DEFAULT = () => ('), src.indexOf('\n});\n', src.indexOf('const DEFAULT =')) + 4);
  const DEFAULT = new Function(`${d}; return DEFAULT;`)();
  const adopt = obj => {
    if (obj && String(obj.origin) === '-1238,62,-974') obj = { ...obj, origin: DEFAULT().origin };
    const S = { ...DEFAULT(), ...obj };
    S.palette = { ...(presets()[S.preset] || presets()['White lab']), ...(S.palette || {}) };
    return S;
  };
  return { DEFAULT, presets, adopt };
}

export function lcg(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; }

// random plans with a random theme, facing and progress tier, so the catalogue, room accents, progress stand-ins
// and turning are all exercised; every fifth plan a castle or a cross, which random picks rarely give
export function parityPlans(count, cat = catalogJson()) {
  // themes Randomize leaves out for now are left out here too, so the recorded plans stay the same
  const later = new Set(themesMod?.RANDOM_LATER || []);
  const themes = Object.keys(pageSettings(cat).presets()).filter(t => !later.has(t)).sort();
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

// where Randomize starts from in the Randomize checks: the page's defaults, every third with a progress tier
export const randomizeStart = (k, json = catalogJson()) => (k % 3 ? { progress: json.tiers[(k * 7) % json.tiers.length] } : {});
export const randomizeSeed = k => 5000 + k;
