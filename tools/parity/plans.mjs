// The plans the page-parity check builds (tools/parity/web-schematics.mjs in the browser, tests/pipeline.test.mjs
// in Node), and the page's own defaults and themes.
import { readFileSync } from 'node:fs';
import { randomSettings } from '../../docs/js/randomize.js';
import { catalogFrom } from '../../docs/js/pipeline.js';
import { DEFAULT, presets, adoptSettings } from '../../docs/js/themes.js';

const root = new URL('../../docs/', import.meta.url);
export const catalogJson = () => JSON.parse(readFileSync(new URL('blocks.json', root), 'utf8'));

// the page's defaults and themes (themes.js), and adopt() as the page completes a plan
export function pageSettings(json = catalogJson()) {
  const cat = catalogFrom(json);
  return { DEFAULT, presets: () => presets(cat), adopt: obj => adoptSettings(obj, cat) };
}

export function lcg(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; }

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
