// The tools large sculptures are set down with (docs/js/art-grid.js, grand-kit.js) and the factory's grand features made with them (feature-art.js): see SCULPTING.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { bigBlocks, bigGrid } from '../docs/js/art-grid.js';
import { ball, bolt, girder, ram } from '../docs/js/grand-kit.js';
import { solidAt, wedgeTo } from '../docs/js/shapes.js';
import { FEATURES } from '../docs/js/hallworks.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const factory = (o = {}) => { const S = { ...DEFAULT(), style: 'factory', width: 72, length: 96, rooms: 10, floors: 2, preset: 'Modern factory', ...o }; S.palette = { ...themes[S.preset] }; return S; };
const at = c => `${c.i},${c.j},${c.k}`;

test('sculpting: a sculpture worked out on one side and mirrored is the one worked out whole', () => {
  const parts = () => [ball(0, 20, 0, 30, 22, 26, (x, y, z) => Math.abs(x) > 12 ? 'gold' : Math.abs(z) > 9 ? 'copper' : 'body'), ...[1, -1].flatMap(a => [1, -1].flatMap(b => girder([[0, 0, 0], [a * 50, 30, b * 40]], [[7, 9], [4, 5]], [a * 40, 0, -b * 50], 'dark')))];
  for (const o of [[8, 8, 8], [0, 0, 0], [0, 8, 8]]) for (const cut of [2, 4]) {
    const whole = bigGrid('test-whole', parts, { o, cut }).cells, half = new Map(bigGrid('test-half', parts, { o, cut, twin: 'xz' }).cells.map(c => [at(c), c]));
    assert.equal(half.size, whole.length);
    for (const c of whole) { const t = half.get(at(c)); assert.ok(t && t.n === c.n && !!t.hid === !!c.hid, at(c)); }
  }
});

test('sculpting: in whole blocks every slope fills a step between two solid blocks, and fine detail and blocks are kept apart', () => {
  const parts = () => [ball(0, 0, 0, 90, 90, 90, 'body')], fine = bigGrid('test-ball', parts, { cut: 4 }).cells, { cells } = bigBlocks('test-ball', parts), full = new Set(cells.filter(c => !c.sides).map(at)), slopes = cells.filter(c => c.sides);
  assert.ok(slopes.length > 50 && full.size > 500); assert.ok(fine.every(c => c.sides === undefined));
  for (const c of slopes) for (const d of c.sides) { assert.ok(full.has(at({ i: c.i + d[0], j: c.j + d[1], k: c.k + d[2] })), at(c)); assert.ok(d[0] * c.i + d[1] * c.j + d[2] * c.k < 0, `${at(c)}: it leans on the ball`); }
  // (and the shape is solid on those two sides)
  for (const c of slopes.slice(0, 40)) { const p = wedgeTo(...c.sides), [a, b] = c.sides, q = [0, 1, 2].map(i => 0.3 * (a[i] + b[i])); assert.ok(solidAt(p, ...q) && !solidAt(p, ...q.map(v => -v)), at(c)); }
});

test('sculpting: the grand features are sculpted in fine detail and in whole blocks, whichever was asked for first, within half of the tiles a base may have', () => {
  for (const grandFeature of FEATURES) {
    const S = factory({ grandFeature }), first = compute({ ...S, fineDetail: 'off' }, cat).model, fine = compute({ ...S, fineDetail: 'tiles' }, cat).model, again = compute({ ...S, fineDetail: 'off' }, cat).model;
    assert.deepEqual(again.vox, first.vox, `${grandFeature}: the same blocks after the fine one`);
    let boxes = 0, slopes = 0; fine.pal.forEach((p, v) => { if (/^(Captive star|Star collector|Accelerator ring|Beam pipe)$/.test(p?.label)) boxes += p.detail.length * fine.counts[v]; }); first.pal.forEach((p, v) => { if (p?.cut === 'round') slopes += first.counts[v]; });
    assert.ok(boxes > 20000 && boxes < 250000, `${grandFeature}: ${boxes} tiles`); assert.ok(slopes > 300, `${grandFeature}: ${slopes} slopes`);
  }
});

test('sculpting: a girder, a ram and a bolt run from the one end to the other', () => {
  const on = (list, p) => list.some(q => p.every((v, i) => v >= q.lo[i] && v <= q.hi[i]) && q.at(...p)), a = [0, 0, 0], b = [60, 40, 20], half = t => b.map(v => v * t);
  for (const t of [0.05, 0.3, 0.5, 0.7, 0.95]) { assert.ok(on(girder([a, half(0.5), b], [[6, 6], [5, 5], [4, 4]], [0, 0, 1], 'body'), half(t))); assert.ok(on(ram(a, b, 4), half(t))); }
  assert.ok(on(bolt(a, b, 3, 8, 2, 'whitelight'), a) && on(bolt(a, b, 3, 8, 2, 'whitelight'), b));
});
