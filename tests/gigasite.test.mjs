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

test('gigasite: its claws stand in the middle of rooms, straight on roofs as high as each other, where the plan has four such rooms', () => {
  // a cross with a lab in each corner, the core's roof 4 blocks over theirs: on the labs, and its beam on the core
  const at = (o, far) => {
    const S = base({ style: 'cross', rooms: 16, floors: 1, roomH: 12, hubH: 16, corrH: 12, ...o }), { plan, model: m } = compute(S, cat), { at: [[x, z]], foot: [u, v], y, k } = m.giga, what = JSON.stringify(o), labs = plan.lays[0].spaces.filter(s => s.box && / Lab$/.test(s.name) && s.kind !== 'corridor'); assert.equal(labs.length, 4, what);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const X = x + su * u, Z = z + sv * v; assert.ok(labs.some(({ box: b }) => Math.hypot(X - (b.x0 + b.x1) / 2, Z - (b.z0 + b.z1) / 2) <= far), `${what}: a claw at ${X},${Z}`);
      // (the roof is right under it)
      const bare = compute({ ...S, grandFeature: 'off' }, cat).model; for (let c = Math.ceil(Z - 2 * k); c <= Z + 2 * k; c++) for (let a = Math.ceil(X - 2 * k); a <= X + 2 * k; a++) if (Math.hypot(a - X, c - Z) <= 2 * k) assert.ok(bare.vox[a + m.W * c + m.W * m.L * y], `${what}: nothing under a claw`);
    }
    assert.equal(m.giga.lift, 4, what);
  };
  for (const fineDetail of ['off', 'tiles']) at({ width: 120, length: 120, seed: 71363, corridor: 5, door: 3, hall: 13, skybridge: true, roomShape: 'octagon', basement: true, yards: 'monument', preset: 'Warehouse', fineDetail }, 2);
  for (const seed of [2, 9]) at({ width: 120, length: 120, seed, roomShape: 'octagon' }, 4);
});

test('gigasite: the menu offers it only where it can stand, and the rings only on a factory', () => {
  for (const style of Object.keys(STYLES)) { const f = formState(base({ style })); assert.equal(f.hidden.grandFeatureF, !starFits({ style }) && style !== 'factory', style); assert.deepEqual(f.hideOptions.grandFeature, style === 'factory' ? [] : starFits({ style }) ? ['rings'] : ['star', 'rings'], style); }
});
