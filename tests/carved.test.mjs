// The carved ArchitectureCraft pieces (docs/js/carved.js): arches, columns and the band round the roof edge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compute, catalogFrom } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { randomSettings } from '../docs/js/randomize.js';
import { formState } from '../docs/js/settings.js';
import { SHAPE, slopeSeams, matrix } from '../docs/js/shapes.js';
import { shapeFaces } from '../docs/js/render.js';
import { DOOR } from '../docs/js/layout.js';
import { schematicNBT } from '../docs/js/schematic.js';
import { turnModel } from '../docs/js/turn.js';
import { gunzipSync } from 'node:zlib';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url))));
const names = Object.keys(presets(cat)), CAP = ['doric', 'ionic', 'corinthian'];
let seed = 20;
const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const bases = [];
while (bases.length < 14) { const S = { ...DEFAULT(), ...randomSettings(rand, names, {}) }; if (S.width * S.length <= 6400) bases.push(S); }
const make = (S, more) => { const q = { ...S, ...more }; q.palette = { ...presets(cat)[q.preset] || presets(cat)[names[0]] }; return compute(q, cat); };
const ON = k => ({ arches: true, columns: CAP[k % 3], carvedBand: k % 2 ? 'plain' : 'frieze' });
const isCarved = p => !!p && p.shape >= 20 && p.shape < 90;
const built = bases.map((S, k) => make(S, ON(k)));
const cells = (m, f) => { for (let i = 0; i < m.vox.length; i++) f(m.pal[m.vox[i]], i % m.W, (i / (m.W * m.L)) | 0, ((i / m.W) | 0) % m.L); };
const at = (m, x, y, z) => x < 0 || y < 0 || z < 0 || x >= m.W || y >= m.H || z >= m.L ? null : m.pal[m.vox[x + m.W * (z + m.L * y)]];

test('carved shapes: off by default, and nothing is cut while ArchitectureCraft slopes are off', () => {
  for (const [k, S] of bases.slice(0, 4).entries()) {
    assert.ok(!make(S, {}).model.pal.some(isCarved));
    assert.ok(!make(S, { ...ON(k), shapes: false }).model.pal.some(isCarved));
  }
  const h = q => formState({ ...DEFAULT(), ...q }).hidden;
  assert.ok(!h({}).archesF && !h({}).columnsF && !h({}).carvedBandF); assert.ok(h({ shapes: false }).archesF);
  assert.ok(!h({ fineDetail: 'tiles' }).pillarLinesF && h({ fineDetail: 'tiles', columns: 'ionic' }).pillarLinesF);
});

test('carved shapes: random bases have no dark spot with them, and no seam that was not there', () => {
  for (const [k, r] of built.entries()) {
    assert.equal(r.stats.dark, 0);
    assert.ok(slopeSeams(r.model).length <= make(bases[k], {}).model.seams.length, `${bases[k].style} ${k}`);
  }
});

test('carved shapes: every arch stands against its wall and leaves each column of the doorway 2 blocks clear or more', () => {
  let n = 0;
  const sided = [SHAPE.arch2, SHAPE.arch3a, SHAPE.arch3b, SHAPE.arch4a, SHAPE.arch4b];
  for (const { model: m, plans } of built) cells(m, (p, x, y, z) => {
    if (!isCarved(p) || p.shape < SHAPE.arch1) return;
    n++;
    const k = m.storeys.reduce((a, s, i) => s.y < y ? i : a, 0);
    if (plans) assert.equal(plans[k].T(x, z), DOOR);
    let clear = 0;
    while (!at(m, x, y - 1 - clear, z) && clear < 9) clear++;
    const lower = [SHAPE.arch3b, SHAPE.arch4b].includes(p.shape);
    if (lower) assert.ok(isCarved(at(m, x, y - 1, z)));
    else assert.ok(clear >= 2, `${p.label}: ${clear} clear`);
    const over = at(m, x, y + 1, z);
    assert.ok(over && (over.shape == null || isCarved(over)), `${p.label} under ${over?.label}, shape ${over?.shape}, at ${[x, y, z]}`);
    if (sided.includes(p.shape)) { const r = matrix(p.side, p.turn), w = at(m, x + r[0][2], y, z + r[2][2]); assert.ok(w && (w.shape == null || w.detail), 'a wall behind its solid side'); }
  });
  assert.ok(n > 200, String(n));
});

test('carved shapes: a round column has a base at its foot, a capital under what it carries, and only shaft between', () => {
  let n = 0;
  for (const [k, { model: m }] of built.concat([0, 1, 2].map(k => make({ ...DEFAULT(), style: ['grid', 'cross', 'grid'][k], width: 56, length: 48, floors: 2, rooms: 6, overhang: 4 }, ON(k)))).entries()) cells(m, (p, x, y, z) => {
    if (!p || p.shape !== SHAPE.pillarBase) return;
    n++;
    assert.ok(at(m, x, y - 1, z)); assert.ok(at(m, x, y - 1, z).shape == null, `${k} ${at(m, x, y - 1, z).label}`);
    let q = y + 1, r;
    while ((r = at(m, x, q, z)) && (r.shape === SHAPE.pillar || r.shape == null && (r.glow || r.light))) q++;
    assert.ok([SHAPE.doricCapital, SHAPE.ionicCapital, SHAPE.corinthianCapital].includes(r?.shape), `${k}: ${r?.label}`);
    assert.ok(at(m, x, q + 1, z) && at(m, x, q + 1, z).shape == null);
  });
  assert.ok(n > 15, String(n));
});

test('carved shapes: the band and the arches are mirrored on a base mirrored both ways', () => {
  const { model: m } = make({ ...DEFAULT(), style: 'ring', width: 65, length: 57, symmetric: true }, { arches: true, carvedBand: 'frieze' });
  const kind = p => isCarved(p) ? p.shape : 0;
  let n = 0;
  cells(m, (p, x, y, z) => { if (!isCarved(p)) return; n++; assert.equal(kind(at(m, m.W - 1 - x, y, z)), p.shape); assert.equal(kind(at(m, x, y, m.L - 1 - z)), p.shape); });
  assert.ok(n > 200, String(n));
});

test('carved shapes: their models turn the way the game turns them, with the solid side where the wall is', () => {
  // the Arch Diameter 2 at turn t: its back face, on the wall, is full, and nothing of it is at the foot of the open side
  for (let turn = 0; turn < 4; turn++) {
    const m = matrix(0, turn), d = [m[0][2], m[2][2]], pts = shapeFaces({ shape: SHAPE.arch2, side: 0, turn }, 0).flatMap(f => f.pts);
    const far = pts.filter(q => (q[0] - 0.5) * d[0] + (q[2] - 0.5) * d[1] < -0.49);
    assert.ok(far.length && far.every(q => q[1] > 0.9)); assert.ok(pts.some(q => (q[0] - 0.5) * d[0] + (q[2] - 0.5) * d[1] > 0.49 && q[1] < 0.01));
  }
  // outward faces: the signed volume of each piece as it is drawn is above 0
  for (const shape of [...Array(9).keys()].map(i => i + 20).concat([...Array(8).keys()].map(i => i + 61))) for (const [side, turn] of [[0, 0], [0, 1], [1, 2]]) {
    const v = shapeFaces({ shape, side, turn }, 0).reduce((s, { pts: [a, b, c] }) => s + (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0);
    assert.ok(v > 0.05 && v < 1, `${shape}: ${v}`);
  }
});

test('carved shapes: four turns give the build back, and the schematic names each shape', async () => {
  const { model: m } = built[0];
  let t = m;
  for (let i = 0; i < 4; i++) t = turnModel(t, 1);
  cells(m, (p, x, y, z) => { if (isCarved(p)) { const q = at(t, x, y, z); assert.deepEqual([q.shape, q.side, q.turn], [p.shape, p.side, p.turn]); } });
  const raw = schematicNBT(m), bytes = Buffer.from(raw), out = bytes[0] === 0x1f ? gunzipSync(bytes) : bytes;
  const tag = n => { const b = Buffer.alloc(4); b.writeInt32BE(n); return Buffer.concat([Buffer.from([3, 0, 5]), Buffer.from('Shape'), b]); };
  for (const s of new Set(m.pal.filter((p, i) => isCarved(p) && m.counts[i]).map(p => p.shape))) assert.ok(out.includes(tag(s)), `shape ${s}`);
});
