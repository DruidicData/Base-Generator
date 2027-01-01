// The tools large sculptures are set down with (docs/js/art-grid.js, grand-kit.js) and the factory's giga structures made with them (feature-art.js): see SCULPTING.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { bigBlocks, bigGrid, roundBand } from '../docs/js/art-grid.js';
import { barCells, barEnd, inBar, trussBars } from '../docs/js/bars.js';
import { ball, bolt, girder, hang, hangCells, hangPath, ram } from '../docs/js/grand-kit.js';
import { slopeSeams, solidAt } from '../docs/js/shapes.js';
import { gapOf, ringBands } from '../docs/js/feature-art.js';
import { roundPlan } from '../docs/js/rounds.js';
import { FEATURES, ringsAt, starOf } from '../docs/js/hallworks.js';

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

test('sculpting: in whole blocks every shape fits the ones beside it, so a surface has no gaps and no stray slopes', () => {
  const face = (c, d) => [-0.41, -0.17, 0.08, 0.33].flatMap(a => [-0.37, -0.12, 0.13, 0.38].map(b => { if (!c) return 0; if (!c.shape) return 1; const ax = d.findIndex(Boolean), p = [a, b]; p.splice(ax, 0, d[ax] * 0.4999); return +solidAt(c.shape, ...p); })).join('');
  const parts = () => [ball(0, 0, 0, 90, 80, 100, 'body')], band = axis => roundBand({ axis, mid: [0, 0, 0], half: 40, a: [30.4, 25.2], inner: [26.1, 21.3], o: [8, 8, 8], ink: () => 'body' });
  for (const [cells, along] of [[bigBlocks('test-ball', parts).cells, -1], ...[0, 1, 2].map(x => [band(x), x])]) {
    const all = new Map(cells.map(c => [at(c), c])); let shapes = 0;
    for (const c of cells) { if (c.shape) shapes++; for (const d of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { if (d[along]) continue; const n = all.get(at({ i: c.i + d[0], j: c.j + d[1], k: c.k + d[2] })), p = face(c, d), q = face(n, d.map(v => -v)); if (p !== q) assert.ok(!/1/.test(p) || !/1/.test(q) || !/0/.test(p) || !/0/.test(q), `${at(c)} ${d}`); if (along >= 0 && p !== q && /0/.test(p) && /1/.test(p)) assert.ok(n && !/0/.test(q), `${at(c)} ${d}: an open end`); } }
    assert.ok(shapes > 100, `${along}: ${shapes}`);
  }
});

test('sculpting: slanted bars, trusses and joints are smooth, the same on all four sides, and as thick as asked', () => {
  const o = [8, 8, 8], N = [-0.41, -0.17, 0.08, 0.33], runs = [...['out', 'in', 'up', 'level'].map(way => [way, [{ at: way === 'in' ? [30, 0, 30] : [10, 0, 10], way, len: 12, t: 1, w: 1, ink: 'body' }]]),
    ...['out', 'up'].flatMap(way => [1, 2].map(t => [`${way} truss ${t}`, trussBars([14, 0, 14], way, 16, { t, w: 4, q: 3 }, 'body', true)]))];
  for (const [what, bars] of runs) {
    const cells = barCells(bars, { o }), all = new Map(cells.map(c => [at(c), c])), lone = bars.length === 1; assert.ok(cells.some(c => c.shape), what);
    for (const c of cells) for (const [i, k] of [[-c.i, c.k], [c.i, -c.k], [-c.i, -c.k]]) assert.ok(all.has(at({ i, j: c.j, k })), `${what}: ${at(c)} is not on all four sides`);
    // (each rail is filled from end to end; a bar on its own is filled to its faces and no further)
    for (const b of bars) for (let n = 1; n < b.len; n++) { const [x, y, z] = barEnd(b.at, b.way, n - 0.5), c = all.get(at({ i: Math.floor(x), j: Math.floor(y), k: Math.floor(z) })); assert.ok(c, `${what}: a gap ${n} along`); }
    if (lone) for (const c of cells) if (c.i >= 0 && c.k >= 0) for (const x of N) for (const y of N) for (const z of N) {
      const p = [c.i + 0.5 + x, c.j + 0.52 + y, c.k + 0.55 + z], on = inBar({ ...bars[0], ends: 3 }, ...p); if (on !== inBar({ ...bars[0], ends: -3 }, ...p)) continue; // (its two ends are cut off as the blocks fall)
      assert.equal(!c.shape || !!solidAt(c.shape, x, y + 0.02, z + 0.05), on, `${what}: ${at(c)}`);
    }
  }
});

test('sculpting: the arms of the star stand clear of a saw-tooth roof, or its slopes end against something solid', () => {
  for (const [width, length, floors, preset] of [[50, 150, 2, 'Brick foundry'], [96, 59, 2, 'Modern factory'], [94, 48, 1, 'Modern factory'], [130, 90, 2, 'Brick foundry']]) {
    const m = compute(factory({ width, length, floors, preset, factoryPlan: 'sawtooth', chimneys: '1', rooms: Math.max(6, Math.round(width * length / 600)), grandFeature: 'star', fineDetail: 'off' }), cat).model;
    assert.deepEqual(slopeSeams(m), [], `${width} x ${length}`);
  }
});

test('sculpting: the claws of a star of any size stand clear of its rings and plates, and a small one has curved claws in fine detail', () => {
  for (let wide = 13; wide < 112; wide += 3) for (const d of [5, 9, 15]) for (const long of [0.6, 0.9, 1.4]) for (const both of [false, true]) {
    const len = Math.max(24, Math.round((wide + 2 * d) * long)), st = starOf({ wide, d, len, both, mirrored: both, frames: [], pads: [], pad: 5, gw: 2, a: 4, c: 6, ends: [0, len - 1] }, 0, null, 12), what = `${wide} + 2 x ${d} by ${len}`;
    assert.ok(gapOf(st, st.tilt) >= 0.5, `${what}: ${gapOf(st, st.tilt)}`); if (wide < 31 && d < 9) assert.ok(st.bent, what);
  }
  // (nothing of a small one is slopes: rails a block thick would be too much for it, and its rings are as fine)
  for (const grandFeature of FEATURES) { const m = compute(factory({ grandFeature, width: 48, length: 64, fineDetail: 'tiles' }), cat).model, off = compute(factory({ width: 48, length: 64, fineDetail: 'tiles' }), cat).model, round = q => q.pal.reduce((n, p, v) => n + (p?.cut === 'round' ? q.counts[v] : 0), 0);
    assert.equal(round(m), round(off), grandFeature); }
});

test('sculpting: the beam of the captive star is one stream from the star to its collector, through every kind of roof', () => {
  for (const hallRoof of ['flat', 'monitor', 'gable', 'sawtooth']) for (const mirror of [false, true]) {
    const m = compute(factory({ width: 64, length: 64, floors: 4, rooms: 10, grandFeature: 'star', fineDetail: 'tiles', hallRoof, mirror, symmetric: mirror }), cat).model, S = m.W * m.L, on = new Map(); let n = 0, x = 0, z = 0, low = 1e9;
    m.vox.forEach((v, i) => { if (m.pal[v]?.label !== 'Star collector') return; n++; x += i % m.W; z += ((i / m.W) | 0) % m.L; low = Math.min(low, (i / S) | 0); }); assert.ok(n, hallRoof);
    const mid = Math.floor(x / n + 0.25) + m.W * Math.floor(z / n + 0.25); let y = low, p; // (inside a thick roof, where nothing of it shows, it is a plain block)
    const shut = i => [1, -1, m.W, -m.W, S, -S].every(d => m.vox[i + d]); while ((p = m.pal[m.vox[mid + S * y]]) && (/^(Star collector|Captive star)$/.test(p.label) && p.detail || shut(mid + S * y))) on.set(y++, p);
    assert.ok(on.size > 20, `${hallRoof}, ${mirror}: ${on.size} layers, then ${p?.label}`);
  }
});

test('sculpting: over a raised roof the collar of the captive star stands on a housing that reaches the roof all round', () => {
  const foot = d => d.map(q => q.box).filter(q => q[1] === 0).reduce((t, q) => t + (q[3] - q[0]) * (q[5] - q[2]), 0); // (over the open hall it can only stand on the slope it shares a block with)
  for (const hallRoof of ['monitor', 'gable', 'barrel', 'sawtooth']) for (const size of [64, 96]) { const mirror = (size === 96) === (hallRoof < 'h');
    const m = compute(factory({ width: size, length: size, floors: 4, rooms: 10, grandFeature: 'star', fineDetail: 'tiles', hallRoof, mirror, symmetric: mirror }), cat).model, S = m.W * m.L, is = (i, what) => m.pal[m.vox[i]]?.label === what, low = new Map(); let n = 0;
    m.vox.forEach((v, i) => { if (!is(i, 'Star housing')) return; n++; if (!low.has(i % S)) low.set(i % S, [v, i]); });
    for (const [v, i] of low.values()) if (!m.vox[i - S]) assert.ok(foot(m.pal[v].detail) > 200, `${hallRoof} ${size}: nothing under it`);
    if (n < 20 && ['monitor', 'barrel'].includes(hallRoof)) continue; // (a small collar stands on the top of it)
    assert.ok(n > 20, `${hallRoof} ${size} ${mirror}: ${n} blocks of it`);
    // (under the edge of the collar every column is closed down to the roof by the kerb of the housing or the roof itself)
    let y = 0; for (let i = m.vox.length - 1; !y && i >= 0; i--) if (is(i, 'Star housing')) y = (i / S) | 0;
    let open = 0, rim = 0; for (let i = 0; i < S; i++) if (is(i + S * y, 'Star housing')) { rim++; if (!is(i + S * (y + 1), 'Captive star')) open++; }
    assert.ok(rim > 8 && open <= rim * 0.1, `${hallRoof} ${size}: ${open} of ${rim} not under the collar`);
  }
});

test('sculpting: a large ring in shallow slopes stays within a block and a half of the true curve', () => {
  for (const [A, B] of [[20.5, 20.5], [45.5, 40.5], [104.5, 100], [146.5, 126.5]]) { const p = roundPlan(A, B); for (let g = 0; g <= 90; g++) { const e = p.out(A * Math.cos(g * Math.PI / 180), B * Math.sin(g * Math.PI / 180)); assert.ok(Math.abs(e) < 1.5, `${A} ${B} at ${g}: ${e}`); } }
});

test('sculpting: the giga structures are sculpted in fine detail and in whole blocks, whichever was asked for first, within half of the tiles a base may have', () => {
  for (const grandFeature of FEATURES) {
    const S = factory({ grandFeature }), first = compute({ ...S, fineDetail: 'off' }, cat).model, fine = compute({ ...S, fineDetail: 'tiles' }, cat).model, again = compute({ ...S, fineDetail: 'off' }, cat).model;
    assert.deepEqual(again.vox, first.vox, `${grandFeature}: the same blocks after the fine one`);
    let boxes = 0, slopes = 0; fine.pal.forEach((p, v) => { if (/^(Captive star|Star collector|Star housing|Accelerator ring|Beam pipe)$/.test(p?.label)) boxes += p.detail.length * fine.counts[v]; }); first.pal.forEach((p, v) => { if (p?.cut === 'round') slopes += first.counts[v]; });
    assert.ok(boxes > 20000 && boxes < 250000, `${grandFeature}: ${boxes} tiles`); assert.ok(slopes > 300, `${grandFeature}: ${slopes} slopes`);
  }
});

test('sculpting: a girder, a ram and a bolt run from the one end to the other', () => {
  const on = (list, p) => list.some(q => p.every((v, i) => v >= q.lo[i] && v <= q.hi[i]) && q.at(...p)), a = [0, 0, 0], b = [60, 40, 20], half = t => b.map(v => v * t);
  for (const t of [0.05, 0.3, 0.5, 0.7, 0.95]) { assert.ok(on(girder([a, half(0.5), b], [[6, 6], [5, 5], [4, 4]], [0, 0, 1], 'body'), half(t))); assert.ok(on(ram(a, b, 4), half(t))); }
  assert.ok(on(bolt(a, b, 3, 8, 2, 'whitelight'), a) && on(bolt(a, b, 3, 8, 2, 'whitelight'), b));
});

test('sculpting: a hanging line runs from the one end to the other, sags by what was asked, and hangs straight with no sag or straight down', () => {
  const near = (p, q, e = 1e-9) => p.every((v, i) => Math.abs(v - q[i]) <= e), a = [10, 80, -20], b = [170, 80, 60], p = hangPath(a, b, 24, 16);
  assert.equal(p.length, 17); assert.deepEqual(p[0], a); assert.deepEqual(p[16], b);
  assert.ok(near(p[8], [90, 56, 20]) && Math.abs(Math.min(...p.map(q => q[1])) - 56) < 1e-9, 'lowest in the middle, 24 below');
  for (let i = 0; i < 8; i++) assert.ok(Math.abs(p[i][1] - p[16 - i][1]) < 1e-9 && p[i][1] > p[i + 1][1], 'the same on both sides, falling to the middle');
  const c = [0, 100, 0], d = [64, 20, 32], q = hangPath(c, d, 12), mid = hangPath(c, d, 12, 2)[1];
  assert.equal(q.length, 9); assert.deepEqual(q[0], c); assert.deepEqual(q[8], d); assert.ok(near(mid, [32, 48, 16]), 'uneven ends: 12 below the middle of the straight line');
  hangPath(c, d, 0).forEach((v, i) => assert.ok(near(v, c.map((w, k) => w + (d[k] - w) * i / 8)), 'no sag: straight'));
  hangPath([5, 90, 7], [5, 10, 7], 30).forEach((v, i) => assert.ok(near(v, [5, 90 - 10 * i, 7]), 'straight down'));
});

test('sculpting: a hanging cable and a hanging chain lie along the line, in boxes that hold it, and nowhere else', () => {
  const ask = (list, x, y, z) => list.map(q => x < q.lo[0] || x > q.hi[0] || y < q.lo[1] || y > q.hi[1] || z < q.lo[2] || z > q.hi[2] ? null : q.at(x, y, z)).find(v => v) ?? null;
  const round = (list, [x, y, z], r) => { for (let i = -r; i <= r; i += 0.5) for (let j = -r; j <= r; j += 0.5) for (let k = -r; k <= r; k += 0.5) { const v = ask(list, x + i, y + j, z + k); if (v) return v; } return null; };
  for (const [a, b, sag] of [[[0, 90, 0], [120, 90, 40], 30], [[0, 120, 10], [70, 30, -50], 16], [[8, 100, 8], [8, 0, 8], 20]]) for (const links of [0, 1.2]) {
    const list = hang(a, b, sag, 3, 'iron', { links }), path = hangPath(a, b, sag, 24), lo = [0, 1, 2].map(i => Math.min(...list.map(q => q.lo[i]))), hi = [0, 1, 2].map(i => Math.max(...list.map(q => q.hi[i])));
    assert.ok(list.length > 3 && list.every(q => q.lo.every((v, i) => v < q.hi[i])), `${links}: parts`);
    for (const p of path) { assert.ok(p.every((v, i) => v >= lo[i] && v <= hi[i]), `${links}: ${p} in the boxes`); assert.equal(round(list, p, 3), 'iron', `${links}: something at ${p}`); for (const off of [...(a[0] === b[0] ? [] : [[0, 14, 0], [0, -14, 0]]), [10, 0, 10], [-10, 0, -10]]) assert.equal(ask(list, ...p.map((v, i) => v + off[i])), null, `${links}: nothing off ${p}`); }
    if (!links) for (const p of path) assert.equal(ask(list, ...p), 'iron', `the cable at ${p}`);
  }
  assert.ok(hang([0, 90, 0], [120, 90, 0], 30, 3, 'iron', { links: 1 }).length > hang([0, 90, 0], [120, 90, 0], 0, 3, 'iron', { links: 1 }).length, 'a chain that sags is longer');
  const two = hang([0, 90, 0], [120, 90, 0], 30, 2, (x, y, z, t) => t < 0.5 ? 'gold' : 'dark'); assert.equal(ask(two, 0, 90, 0), 'gold'); assert.equal(ask(two, 120, 90, 0), 'dark');
});

test('sculpting: a hanging line in whole blocks is one unbroken row from the one end to the other, no block twice, the same on both sides when its ends are level', () => {
  const ok = (a, b, sag) => { const c = hangCells(a, b, sag), tag = `${a} to ${b} by ${sag}`;
    assert.ok(c.length && c.every(q => q.length === 3 && q.every(Number.isInteger)), tag); assert.deepEqual(c[0], a.map(Math.floor), tag); assert.deepEqual(c[c.length - 1], b.map(Math.floor), tag);
    assert.equal(new Set(c.map(String)).size, c.length, `${tag}: a block twice`); for (let i = 1; i < c.length; i++) assert.ok(Math.max(...c[i].map((v, k) => Math.abs(v - c[i - 1][k]))) === 1, `${tag}: a gap at ${c[i]}`); return c; };
  for (const sag of [0, 0.4, 2, 4, 9, 30]) { const c = ok([0.5, 8.5, 0.5], [12.5, 8.5, 0.5], sag); c.forEach((q, i) => assert.deepEqual([12 - q[0], q[1], q[2]], c[c.length - 1 - i], `sag ${sag}: not mirrored at ${q}`)); if (sag <= 9) assert.equal(Math.min(...c.map(q => q[1])), Math.floor(8.5 - sag), `sag ${sag}: how low`); }
  for (const sag of [0, 3, 7.3]) { const c = ok([2.5, 20.5, 3.5], [17.5, 20.5, 18.5], sag); c.forEach((q, i) => assert.deepEqual([19 - q[0], q[1], 21 - q[2]], c[c.length - 1 - i], `cornerwise, sag ${sag}`)); }
  for (const [a, b] of [[[0.2, 30.7, -4.1], [21.9, 11.3, 9.6]], [[-7.5, 3.5, 2.5], [6.5, 14.5, -9.5]], [[9.3, 5.1, 2.2], [1.8, 5.9, 2.7]], [[0.5, 10.5, 0.5], [16.5, 10.5, 0.5]], [[3.5, 4.5, 5.5], [11.5, 9.5, 5.5]]]) for (const sag of [0, 1, 2.5, 6, 15, -3]) ok(a, b, sag);
  assert.deepEqual(ok([4.5, 12.5, 4.5], [4.5, 8.5, 4.5], 6), [12, 11, 10, 9, 8].map(y => [4, y, 4]), 'straight down');
  assert.equal(ok([4.5, 8.5, 4.5], [4.5, 10.5, 4.5], 0).length, 3); assert.deepEqual(ok([4.2, 8.5, 4.5], [4.8, 8.6, 4.5], 3), [[4, 8, 4]], 'both ends in one block');
  assert.deepEqual(hangCells([0.5, 8.5, 0.5], [6.5, 8.5, 0.5], 0), [0, 1, 2, 3, 4, 5, 6].map(x => [x, 8, 0]));
});

test('sculpting: on the largest bases the star keeps its shape, the rings run the length of the hall, and both keep their fine detail', () => {
  const box = (m, y0) => { let a = 1e9, b = -1; for (let i = m.W * m.L * y0; i < m.vox.length; i++) if (m.vox[i]) { const x = i % m.W; a = Math.min(a, x); b = Math.max(b, x); } return b - a + 1; };
  for (const [width, length] of [[256, 256], [256, 120]]) for (const grandFeature of FEATURES) {
    const S = factory({ width, length, rooms: 40, grandFeature, fineDetail: 'tiles' }), { model: m, plan } = compute(S, cat), what = `${grandFeature} ${width} x ${length}`; let tiles = 0;
    m.pal.forEach((p, v) => { if (/^(Captive star|Star collector|Star housing|Accelerator ring|Beam pipe)$/.test(p?.label)) tiles += p.detail.length * m.counts[v]; });
    assert.ok(tiles > 40000 && tiles < 250000, `${what}: ${tiles} tiles`); assert.ok(m.H <= 152, `${what}: ${m.H} high`); assert.ok(!m.warnings.some(w => /in whole blocks/.test(w)), what);
    if (grandFeature === 'star') { assert.ok(m.H > 100, `${what}: ${m.H} high`); assert.ok(box(m, 45) < 235, `${what}: ${box(m, 45)} across`); }
    else { const f = plan.lays[0].factory, us = ringsAt(f, plan.lays.rings); assert.ok(us.length >= 5 && us[us.length - 1] - us[0] > f.len * 0.75, `${what}: ${us}`); }
  }
});

test('sculpting: a giga structure with no room for its tiles, or left out by Amount, is the whole-block one with its slopes, and a note says so', () => {
  const slopes = m => { let n = 0; m.pal.forEach((p, v) => { if (p?.cut === 'round') n += m.counts[v]; }); return n; };
  for (const grandFeature of FEATURES) {
    // (shapes are kept from one base to the next, and those of a fine one must not turn up here: so the one to compare with is made after they are forgotten)
    const S = factory({ grandFeature }), tight = compute({ ...S, fineDetail: 'tiles', detailLimit: '60000' }, cat).model, few = compute({ ...S, fineDetail: 'tiles', detailAmount: 'focal' }, cat).model;
    for (let i = 0; i < 9; i++) bigGrid(`forget ${i}`, () => [ball(0, 0, 0, 8, 8, 8, 'body')]);
    const plain = slopes(compute({ ...S, fineDetail: 'off' }, cat).model);
    assert.ok(tight.warnings.some(w => /^The (captive star is|accelerator rings are) in whole blocks/.test(w)), grandFeature);
    for (const m of [tight, few]) { assert.equal(slopes(m), plain, grandFeature); assert.ok(!m.pal.some(p => /^(Captive star|Accelerator ring)$/.test(p?.label)), grandFeature); }
  }
});

test('sculpting: the light along an accelerator ring lies on whole blocks and shares none with its raised edges, so there is no gap beside it', () => {
  for (const [A, B, th, w] of [[30, 30, 5, 2], [42, 42, 7, 3], [48, 48, 8, 4], [75, 75, 8, 4], [101, 96, 8, 4], [130, 118, 8, 4], [139, 112, 8, 4]]) for (const ov of [0, 8]) {
    const cells = ringBands({ A, B, th, w }, -400, [8, 8, ov], 200, false), top = Math.max(...cells.map(c => c.i)), by = i => { const m = new Map(); for (const c of cells) if (c.i === i) { const k = `${c.j},${c.k}`; m.set(k, [...(m.get(k) || []), c]); } return m; }, over = by(top), under = by(top - 1);
    let light = 0;
    for (const [k, list] of over) { assert.equal(new Set(list.map(c => c.ink)).size, 1, `${A}, ${B}: two bands want ${k}`); if (list[0].ink !== 'glow') continue; light++; assert.ok(under.has(k) && !under.get(k)[0].shape, `${A}, ${B}: nothing whole under the light at ${k}`); }
    assert.ok(light > 100);
  }
});
