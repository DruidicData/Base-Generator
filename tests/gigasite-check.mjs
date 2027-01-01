// What gigasite.test.mjs and gigasite-large.test.mjs share: the captive star on layouts without a machine hall (docs/js/gigasite.js)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { STYLES } from '../docs/js/layout.js';
import { starFits } from '../docs/js/gigasite.js';
import { darkRoof } from './ratchet-metrics.mjs';
import { look } from '../tools/oddities/look.mjs';

export const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
export const ON = Object.keys(STYLES).filter(style => starFits({ style }));
export const base = (o = {}) => { const S = { ...DEFAULT(), width: 96, length: 96, rooms: 12, floors: 2, seed: 3, preset: 'Industrial', grandFeature: 'star', ...o }; S.palette = { ...themes[S.preset] }; return S; };

// every layout that offers it, built as `settings(n)` says for the n-th: what is wrong with the star there, and how many have one
export function checkStars(settings) {
  let many = 0; const bad = [], ok = (is, said) => { if (!is) bad.push(said); };
  ON.forEach((style, n) => {
    for (const o of settings(n)) {
      const S = base({ style, ...o }), r = compute(S, cat), { plan, model: m } = r, what = JSON.stringify([style, o]), plainly = compute({ ...S, grandFeature: 'off' }, cat), dry = w => w.replace(/\d+/g, ''), run = q => problems(q.plan.lays, q.model, q.stats, [0, 64, 0], S).filter(w => !/left out/.test(w)).map(dry), had = new Set(run(plainly));
      if (!m.giga) continue; many++;
      for (const w of run(r)) ok(had.has(w), `${what}: ${w}`);
      ok(darkRoof(plan.lays, m) <= darkRoof(plainly.plan.lays, plainly.model), `${what}: ${darkRoof(plan.lays, m)} dark spots`);
      assert.equal(m.W * 1000 + m.L, plainly.model.W * 1000 + plainly.model.L, `${what}: no larger plot`);
      // (all of it on the plot: it never touches the edge, where a part of it would be cut off)
      const A = m.W * m.L; let cut = 0, odd = 0; for (let y = m.giga.y + 4; y < m.H; y++) for (let i = 0; i < A; i++) if ((i < m.W || i >= A - m.W || i % m.W === 0 || i % m.W === m.W - 1) && m.vox[i + A * y]) if (!plainly.model.vox[i + A * y]) cut++;
      ok(!cut, `${what}: cut off at the edge in ${cut} blocks`);
      if (o.mirror || o.symmetric) for (let y = m.giga.y + 1; y < m.H; y++) for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) { if ([[x, z], [m.W - 1 - x, z], [x, m.L - 1 - z]].some(([a, c]) => plainly.model.vox[a + m.W * c + A * y])) continue; const here = !!m.vox[x + m.W * z + A * y]; if (here !== !!m.vox[m.W - 1 - x + m.W * z + A * y] && here !== !!m.vox[x + m.W * (m.L - 1 - z) + A * y]) odd++; }
      ok(!odd, `${what}: ${odd} blocks not mirrored`);
      const seen = q => look(S, q).filter(f => ['Floating in the air', 'Blocked doorway', 'Front door with no way out', 'Room open to the outside'].includes(f.kind)).map(f => `${f.kind}, ${f.what}`), was = seen(plainly);
      for (const f of seen(r)) ok(was.includes(f), `${what}: ${f}`);
    }
  });
  assert.deepEqual(bad, []); return many;
}
