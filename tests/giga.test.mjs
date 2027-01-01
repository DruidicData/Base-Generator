// The giga structures' register, the places one can stand and the ground the plot grows for one (docs/js/giga.js, gigasite.js, yardworks.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { compute } from '../docs/js/pipeline.js';
import { formState } from '../docs/js/settings.js';
import { MAX_PLOT, OUT, STYLES, symAxes } from '../docs/js/layout.js';
import { floorLays } from '../docs/js/plans.js';
import { BUILT, GIGA, PLACES, THEMES, gigaFor, placeOn, standsOn } from '../docs/js/giga.js';
import { clearance, largest, openSite, peakSite, roofSite, siteOf } from '../docs/js/gigasite.js';
import { gigaStrip } from '../docs/js/yardworks.js';
import { base, cat, themes } from './gigasite-check.mjs';

const keys = Object.keys(GIGA);

test('giga: every layout has three or more giga structures that can stand on it, two of them no creature', () => {
  for (const style of Object.keys(STYLES)) { const on = keys.filter(k => standsOn(k, style, true)); assert.ok(on.length >= 3 && on.filter(k => !GIGA[k].creature).length >= 2, style); }
  for (const g of Object.values(GIGA)) { assert.ok(g.places.length && g.places.every(p => PLACES[p]), g.key); for (const s of g.only || []) assert.ok(standsOn(g.key, s), `${g.key} on ${s}`); }
});

test('giga: every theme has three or four that suit it, at least one of them no creature', () => {
  assert.deepEqual([...THEMES].sort(), Object.keys(themes).sort());
  for (const t of THEMES) { const on = keys.filter(k => GIGA[k].suits.includes(t)); assert.ok(on.length >= 3 && on.length <= 4 && on.some(k => !GIGA[k].creature), `${t}: ${on}`); }
  for (const g of Object.values(GIGA)) assert.ok(g.suits.length && g.suits.every(t => THEMES.includes(t)), g.key);
});

test('giga: the menu offers the built ones a layout can hold, and marks those that suit the theme', () => {
  for (const style of Object.keys(STYLES)) for (const preset of ['White lab', 'Neo lab', 'Timber hall']) {
    const S = base({ style, preset }), f = formState(S), q = gigaFor(S);
    assert.deepEqual(f.hideOptions.grandFeature, BUILT.filter(k => !standsOn(k, style))); assert.deepEqual(f.marks.grandFeature, q.suited);
    assert.equal(f.hidden.grandFeatureF, q.hidden.length === BUILT.length, style);
    for (const k of q.suited) assert.ok(!q.hidden.includes(k) && GIGA[k].suits.includes(preset));
  }
  assert.deepEqual(gigaFor(base({ style: 'cross', preset: 'White lab' })).suited, ['star']);
  assert.deepEqual(gigaFor(base({ style: 'factory', preset: 'Neo lab' })).suited, ['rings']);
  assert.deepEqual(gigaFor(base({ style: 'cross', preset: 'Timber hall' })).suited, []);
  // (a palette made from a theme goes by that theme)
  assert.deepEqual(gigaFor({ ...base({ style: 'cross', preset: 'Custom' }), paletteFrom: 'White lab, shifted' }).suited, ['star']);
  assert.equal(placeOn('rings', 'factory'), 'round'); assert.equal(placeOn('rings', 'cross'), null); assert.equal(placeOn('star', 'cross'), 'roofs');
});

test('giga: how far a cell is from the nearest that is not free is never put at more than it is', () => {
  const W = 41, L = 33, good = new Uint8Array(W * L).fill(1), bad = []; let n = 7;
  for (let i = 0; i < 40; i++) { n = (n * 1103515245 + 12345) >>> 0; const c = n % (W * L); good[c] = 0; bad.push([c % W, c / W | 0]); }
  const d = clearance(W, L, good);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) { const real = Math.min(x + 1, z + 1, W - x, L - z, ...bad.map(([a, c]) => Math.hypot(a - x, c - z))); assert.ok(d[x + W * z] <= real + 1e-6 && d[x + W * z] >= real * 0.8 - 1.5, `${x},${z}: ${d[x + W * z]} for ${real}`); }
  // (on a mirrored plot the largest place is on the mirror line, or clear of it with an image)
  const open = new Uint8Array(40 * 40).fill(1), q = largest({ W: 40, L: 40, axes: ['x'] }, open, 3);
  assert.equal(q.x, 19.5); assert.equal(q.images.length, 1); assert.ok(q.r > 15);
  for (let z = 0; z < 40; z++) for (let x = 14; x < 26; x++) open[x + 40 * z] = 0;
  const p = largest({ W: 40, L: 40, axes: ['x'] }, open, 3); assert.equal(p.images.length, 2); assert.ok(Math.abs(p.x - 19.5) - p.r >= 1 && p.r >= 5);
});

test('giga: a place is found on the layouts that have one: a level roof, the top of the tallest part, open ground', () => {
  const found = { roofs: 0, open: 0 };
  for (const style of Object.keys(STYLES)) for (const seed of [2, 7]) {
    const S = base({ style, seed, grandFeature: 'off', mirror: seed === 7 }), { plan, model: m } = compute(S, cat), A = m.W * m.L, what = `${style} ${seed}`;
    const site = { ...siteOf({ W: m.W, L: m.L, H: m.H, F: m.floorY, vox: m.vox, pal: m.pal, lays: plan.lays }), axes: symAxes(S, m.W, m.L) || [] };
    const disc = (q, f) => { for (let z = Math.ceil(q.z - q.r); z <= q.z + q.r; z++) for (let x = Math.ceil(q.x - q.r); x <= q.x + q.r; x++) if (Math.hypot(x - q.x, z - q.z) <= q.r) assert.ok(x >= 0 && z >= 0 && x < m.W && z < m.L && f(x, z), `${what}: ${x},${z}`); };
    const roof = roofSite(site), peak = peakSite(site), open = openSite(site);
    if (roof) { disc(roof, (x, z) => site.flat(x, z) && site.tops[x + m.W * z] === roof.y); assert.ok(roof.r >= 5); }
    if (open) { disc(open, (x, z) => site.tops[x + m.W * z] < 0 && !site.road[x + m.W * z]); assert.ok(open.r >= 6 && open.x >= site.box.x0 && open.x <= site.box.x1 && open.z >= site.box.z0 && open.z <= site.box.z1); }
    // (an image on a mirrored plan stands clear of the place itself)
    for (const q of [roof, open]) if (q && q.images.length > 1) assert.ok(q.images.every(([ix, iz]) => (!ix || Math.abs(q.x - (m.W - 1) / 2) > q.r) && (!iz || Math.abs(q.z - (m.L - 1) / 2) > q.r)), what);
    if (PLACES.roofs.includes(style) && roof) found.roofs++;
    if (PLACES.open.includes(style) && open) found.open++;
    if (PLACES.crown.includes(style) || PLACES.apex.includes(style)) {
      assert.ok(peak && peak.r >= 3, what); let top = 0; for (let i = 0; i < A; i++) if (site.here[i] && site.tops[i] < m.H) top = Math.max(top, site.tops[i]);
      assert.equal(peak.y, top); assert.ok(site.tops[Math.round(peak.x) + m.W * Math.round(peak.z)] >= top - 3, what);
    }
  }
  assert.ok(found.roofs >= 2 * PLACES.roofs.length - 3, `roofs: ${found.roofs}`); assert.ok(found.open >= 2 * PLACES.open.length - 2, `open: ${found.open}`);
});

test('giga: the plot grows for one that stands round, beside or before a base, and the ground kept for it is empty', () => {
  for (const style of Object.keys(STYLES)) for (const seed of [2, 7]) for (const need of [{ place: 'round', reach: 9 }, { place: 'beside', reach: 14, long: 20 }, { place: 'approach', reach: 12 }]) {
    const S0 = base({ style, seed, grandFeature: 'off', mirror: seed === 7 }), S = { ...S0, mirrorAxis: S0.mirrorAxis || (S0.mirror && !STYLES[style].factory ? (symAxes(S0) || [])[0] : undefined) }, p = floorLays(S), { W, L } = p.lays[0], axes = symAxes(S, W, L) || [], what = `${style} ${seed} ${need.place}`;
    const got = gigaStrip(S, { lays: p.lays, rise: p.rise }, need), g = got.lays[0], q = got.lays.gigaGround, ns = q.side === 'N' || q.side === 'S';
    assert.ok(q && !got.lays.noGiga, what); assert.ok(got.lays.every(l => l.W === g.W && l.L === g.L) && g.W >= W && g.L >= L, what);
    assert.deepEqual(symAxes(S, g.W, g.L) || [], axes, what);
    assert.ok(q.x0 >= 0 && q.z0 >= 0 && q.x1 < g.W && q.z1 < g.L, `${what}: on the plot`);
    const ring = (x, z) => need.place !== 'round' || x < q.x0 + need.reach || x > q.x1 - need.reach || z < q.z0 + need.reach || z > q.z1 - need.reach;
    for (let z = q.z0; z <= q.z1; z++) for (let x = q.x0; x <= q.x1; x++) if (ring(x, z)) for (const l of new Set(got.lays)) assert.ok(l.type[x + g.W * z] === OUT && !l.ground?.[x + g.W * z], `${what}: ${x},${z}`);
    if (need.place === 'round') { assert.equal(q.side, null); assert.equal(g.W - W, g.L - L); assert.equal((g.W - W) % 2, 0); }
    else {
      assert.equal(ns ? g.W : g.L, ns ? W : L, what); assert.equal((ns ? q.z1 - q.z0 : q.x1 - q.x0) + 1, need.reach);
      const main = p.lays[0].entrances[0]?.side || 'S'; if (need.place === 'approach') assert.equal(q.side, main); else { assert.notEqual(q.side, main); assert.equal((ns ? q.x1 - q.x0 : q.z1 - q.z0) + 1, need.long); if (axes.length === 1) assert.equal(ns, axes[0] === 'x', `${what}: on the mirror line`); }
      // (a plan that mirrors the way it grows stays in the middle of its plot)
      if (axes.includes(ns ? 'z' : 'x')) assert.equal(((ns ? g.L - L : g.W - W)) % 2, 0, what);
    }
    // (what is built is where it was, moved with the plot)
    if (g.W === W && g.L === L) assert.deepEqual([...g.type], [...p.lays[0].type]);
    let n0 = 0, n1 = 0; for (const t of p.lays[0].type) if (t !== OUT) n0++; for (const t of g.type) if (t !== OUT) n1++; assert.equal(n1, n0, what);
  }
  const S = base({ style: 'cross', grandFeature: 'off', width: MAX_PLOT, length: MAX_PLOT }), p = floorLays(S), got = gigaStrip(S, { lays: p.lays, rise: p.rise }, { place: 'round', reach: 30 });
  assert.ok(got.lays.noGiga && !got.lays.gigaGround && got.lays[0].W === p.lays[0].W);
  assert.equal(gigaStrip(S, { lays: p.lays, rise: p.rise }, null).lays, p.lays);
});
