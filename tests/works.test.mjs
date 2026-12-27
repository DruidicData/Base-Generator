// Doors, chairs, beds and ladders that work (DETAIL-PLAN.md section 38): saved as LittleTiles reads its structures, with room to open and a seat at the
// height of a seat. The rules here are read out of LittleTiles 1.6.67.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { detailTag, HINGE_MARK } from '../docs/js/detail.js';
import { turnModel } from '../docs/js/turn.js';
import { DOORS, CHAIRS, BEDS, LADDERS, doorFor, chairFor, bedFor, ladderFor, doorLayout, doorPart, gateFor, BIG, bigLayout } from '../docs/js/works.js';

const DOTS = process.env.DOTS;                                 // (DOTS=1 prints what each base has)
const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const base = (o = {}) => { const S = { ...DEFAULT(), style: 'ring', width: 64, length: 64, rooms: 12, preset: 'Castle', fineDetail: 'tiles', detailLimit: 0, ...o }; S.palette = { ...themes[S.preset] }; return S; };
const WORK = { doors: 'all', chairs: true, beds: true, fineLadders: true, desks: 'rooms', furniture: 'many', benches: true };

// every tile of every structure in a model, as LittleTiles would load them: finds broken links, and gives the pieces
function pieces(m) {
  const tags = m.pal.map(p => p?.works ? detailTag(p) : null), at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= m.W || y >= m.H || z >= m.L ? 0 : m.vox[x + m.W * (z + m.L * y)], out = [], n = q => q?.[1];
  const tiles = (x, y, z) => { const t = tags[at(x, y, z)]; return t ? Array.from({ length: n(t.tilesCount) }, (_, i) => t['t' + i][1]) : []; }, box = c => ['minX', 'minY', 'minZ', 'maxX', 'maxY', 'maxZ'].map(k => n(c['bBox0' + k]));
  const find = (x, y, z, c, pre) => tiles(x + n(c[pre + 'coordX']), y + n(c[pre + 'coordY']), z + n(c[pre + 'coordZ'])).find(q => ['X', 'Y', 'Z'].every(k => n(q['bBox0min' + k]) === n(c[pre + 'pos' + k.toLowerCase()])));
  let marked = 0, listed = 0;
  m.vox.forEach((v, i) => {
    if (!tags[v]) return;
    const x = i % m.W, z = ((i / m.W) | 0) % m.L, y = (i / (m.W * m.L)) | 0;
    for (const c of tiles(x, y, z)) {
      if (!c.isStructure) continue;
      marked++;
      if (!c.main) { const q = find(x, y, z, c, ''); assert.ok(q?.main, `a tile at ${x},${y},${z} finds its main one`); continue; }
      const list = Array.from({ length: n(c.count) }, (_, j) => { const q = find(x, y, z, c, 'i' + j); assert.ok(q?.isStructure, `${n(c.id)} at ${x},${y},${z} finds tile ${j}`); const b = box(q), o = ['X', 'Y', 'Z'].map(k => n(c[`i${j}coord${k}`]) * 16); return { box: b.map((e, k) => e + o[k % 3]), block: o.map(e => e / 16) }; });
      assert.equal(new Set(list.map(q => String(q.box))).size, list.length, 'each tile once'); assert.ok(c.stack, 'what it drops: without it LittleTiles crashes');
      listed += list.length;
      out.push({ id: n(c.id), x, y, z, list, meta: m.pal[v].meta, hinge: c.avx && [n(c.avx), n(c.avy) - HINGE_MARK, n(c.avz)].map((e, k) => e + box(c)[k]), way: n(c.ndirection), axis: n(c.axis) });
    }
  });
  assert.equal(marked, listed, 'every tile of a structure is in the list of one');
  return out;
}
// where LittleTiles seats a player (LittleChair.getHighestCenterPoint), in sixteenths over the lowest block
const seat = q => { const lo = k => Math.min(...q.list.map(t => t.box[k])), hi = k => Math.max(...q.list.map(t => t.box[k + 3])), cx = Math.floor((lo(0) + hi(0)) / 2), cz = Math.floor((lo(2) + hi(2)) / 2);
  return Math.max(0, ...q.list.filter(({ box: b }) => b[0] <= cx && b[3] > cx && b[2] <= cz && b[5] > cz).map(t => t.box[4])); };
// does an open door meet anything? A quarter turn about the middle of its hinge cell
function opens(m, q) {
  const own = new Set(), full = (X, Y, Z) => { const x = X >> 4, y = Y >> 4, z = Z >> 4; if (x < 0 || y < 0 || z < 0 || x >= m.W || z >= m.L) return false; const p = m.pal[m.vox[x + m.W * (z + m.L * y)]]; if (!p) return false; if (!p.detail) return true; return p.detail.some(({ box: b }) => (X & 15) >= b[0] && (X & 15) < b[3] && (Y & 15) >= b[1] && (Y & 15) < b[4] && (Z & 15) >= b[2] && (Z & 15) < b[5]); };
  const cells = []; for (const { box: b } of q.list) for (let a = b[0]; a < b[3]; a++) for (let e = b[1]; e < b[4]; e++) for (let c = b[2]; c < b[5]; c++) { cells.push([a, e, c]); own.add(`${a},${e},${c}`); }
  const [i, j] = [0, 1, 2].filter(k => k !== q.axis);
  const by = (c, s) => { const t = c.slice(); t[i] = q.hinge[i] - s * (c[j] - q.hinge[j]); t[j] = q.hinge[j] + s * (c[i] - q.hinge[i]); return t; }, home = c => c.every((e, k) => e >> 4 === q.hinge[k] >> 4);
  // (LittleTiles forgets a hinge whose block has no tile of the door in it, shut or open: the door is lost when it next moves)
  return cells.some(home) && [1, -1].some(s => cells.some(c => home(by(c, s))) && cells.every(c => { const t = by(c, s); return own.has(String(t)) || !full(16 * q.x + t[0], 16 * q.y + t[1], 16 * q.z + t[2]); }));
}

test('working pieces: every theme has a design for each, and each drawing stays in its blocks', () => {
  for (const t of [...Object.keys(themes), '', null]) for (const [of, list] of [[doorFor, DOORS], [chairFor, CHAIRS], [bedFor, BEDS], [ladderFor, LADDERS]]) assert.ok(list[of(t, 'ring')], `${t}: ${of(t, 'ring')}`);
  for (const [name, at] of Object.entries(LADDERS)) { let front = 0; for (let y = 0.5; y < 16; y++) for (let u = 0.5; u < 16; u++) for (let d = 0.5; d < 16; d++) if (at(u, y, d)) front = Math.max(front, d + 0.5); assert.equal(front, 5, `${name}: its front is where a climber touches it`); }
  for (const kind of Object.keys(DOORS)) for (const [n, high] of [[1, 2], [1, 3], [2, 3], [3, 4], [4, 5], [5, 4], [7, 7], [8, 6]]) {
    const q = doorLayout(n, high), seen = new Set(); assert.ok(q.leaves.every(l => l.w <= 32), 'a leaf is 2 blocks wide at most');
    for (let y = 0; y < 16 * high; y++) for (let u = 0; u < 16 * n; u++) for (let d = 0; d < 16; d++) { const r = doorPart(kind, n, high, u, y, d); if (r) seen.add(r.leaf); }
    assert.deepEqual([...seen].filter(e => e != null).sort(), q.leaves.map((_, i) => i), `${kind} ${n} by ${high}`);
  }
  for (const t of Object.keys(themes)) assert.ok(gateFor(t) === null || BIG[gateFor(t)], t);
});

test('doors: outside, inside, or both', () => {
  const n = Object.fromEntries(['outside', 'inside', 'all'].map(doors => [doors, pieces(compute(base({ doors }), cat).model).length]));
  assert.ok(n.outside && n.inside); assert.equal(n.outside + n.inside, n.all);
});

test('working pieces: off at first, and LittleTiles finds every tile of each, whichever way the base is turned', () => {
  const D = DEFAULT(); assert.deepEqual([D.doors, D.doorLook, D.chairs, D.beds, D.fineLadders], ['off', 'theme', false, false, false]);
  assert.equal(pieces(compute(base({ desks: 'rooms', furniture: 'many', benches: true }), cat).model).length, 0);
  for (const [preset, o] of [['Warehouse', { doorLook: 'garage', door: 4, doorH: 4 }], ['Research lab', { style: 'cross', width: 46, length: 73, rooms: 8, floors: 2, doorLook: 'vault', door: 4, doorH: 5 }], ['White lab', {}], ['Castle', { floors: 2 }], ['Desert tomb', {}], ['Steam era', { style: 'city' }], ['Dark industrial', { door: 4, doorH: 5 }], ['Deep bunker', { doorLook: 'vault', door: 5, doorH: 5 }], ['Tidecaller', { style: 'pavilions', noLights: true }], ['Industrial', { style: 'cross', basement: true, floors: 2, width: 36, length: 36 }]]) {
    const { model } = compute(base({ preset, ...WORK, ...o }), cat), all = pieces(model), of = id => all.filter(q => q.id === id);
    if (DOTS) console.log(preset, ['door', 'chair', 'bed', 'ladder'].map(id => `${id} ${of(id).length}`).join(', '), 'of them large', of('door').filter(q => q.list.length > 150 || q.axis !== 1).length);
    assert.ok(of('door').length > 4 && (preset === 'Industrial' ? of('ladder').length > 2 && !model.vox.some(n => model.pal[n]?.id === 'minecraft:ladder') : of('chair').length && of('bed').length), preset);
    for (const q of of('chair')) assert.ok(seat(q) >= 6 && seat(q) <= 10, `${preset}: a seat ${seat(q)} high at ${q.x},${q.y},${q.z}: ${JSON.stringify(q.list.slice(0, 40).map(t => t.box))}`);
    for (const q of all) assert.ok(q.list.length <= 1024, `${preset}: ${q.id} of ${q.list.length} tiles: LittleTiles has no item for so many`);
    for (const q of of('door')) { assert.ok(q.hinge.every(e => e > -80 && e < 80), `hinge ${q.hinge}`); assert.ok(opens(model, q), `${preset}: the door at ${q.x},${q.y},${q.z} can open`); }
    for (const q of of('bed')) assert.equal(new Set(q.list.map(t => String(t.block))).size, 2);
    if (preset !== 'White lab') continue;
    const turned = turnModel(model, 1), t = pieces(turned); assert.equal(t.length, all.length);
    for (const q of t) if (q.id === 'door') assert.ok(opens(turned, q));
  }
});
