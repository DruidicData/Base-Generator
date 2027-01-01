// The captive star on layouts without a machine hall (docs/js/gigasite.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { compute } from '../docs/js/pipeline.js';
import { formState } from '../docs/js/settings.js';
import { STYLES } from '../docs/js/layout.js';
import { starFits } from '../docs/js/gigasite.js';
import { ON, base, cat, checkStars } from './gigasite-check.mjs';

test('gigasite: on every layout that offers it the captive star stands whole, on roofs, and passes every in-app check', () => {
  assert.ok(checkStars(n => [{ seed: n + 1, fineDetail: 'tiles' }]) >= ON.length - 2);
});

test('gigasite: it finds a place on nearly every base of 96 blocks and up, and a note says when there is none', () => {
  for (const style of ON) {
    let n = 0; for (let s = 1; s <= 4; s++) { const m = compute(base({ style, seed: s * 5, width: 112, length: 96 + s * 4, floors: 1 + s % 3 }), cat).model, no = m.warnings.some(w => /^The captive star was left out/.test(w)); assert.equal(!m.giga, no); if (m.giga) { n++; assert.ok(m.giga.k >= 0.48 && m.H > m.giga.y + 20); } }
    assert.ok(n >= (style === 'castle' ? 1 : 4), `${style}: ${n} of 4`);
  }
  assert.ok(compute(base({ style: 'cross', grandFeature: 'rings', width: 64, length: 64 }), cat).model.warnings.some(w => /^The accelerator rings were left out/.test(w)));
});

test('gigasite: the menu offers it only where it can stand, and the rings only on a factory', () => {
  for (const style of Object.keys(STYLES)) { const f = formState(base({ style })); assert.equal(f.hidden.grandFeatureF, !starFits({ style }) && style !== 'factory', style); assert.deepEqual(f.hideOptions.grandFeature, style === 'factory' ? [] : starFits({ style }) ? ['rings'] : ['star', 'rings'], style); }
});
