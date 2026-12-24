// Fine detail (docs/js/detail.js): thin neon lines and slim light bars in LittleTiles or Forge microblocks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute, cutLike } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { randomSettings } from '../docs/js/randomize.js';
import { formState } from '../docs/js/settings.js';
import { schematicNBT, setblockCommands } from '../docs/js/schematic.js';
import { materials } from '../docs/js/parts.js';
import { turnModel } from '../docs/js/turn.js';
import { buildMesh } from '../docs/js/free.js';
import { TILES_BLOCK, MICRO_BLOCK, boxesOf, boxAt, volume, detailFaces, addLines } from '../docs/js/detail.js';
import { canCut } from '../docs/js/micromats.js';
import { partBoxes } from '../tools/detailtest/make.mjs';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
// random bases with neon trim and wall light bars, each built once per set of detail settings
const rand = seeded(41), names = Object.keys(presets(cat)), plans = [], done = new Map();
while (plans.length < 5) {
  const S = { ...DEFAULT(), ...randomSettings(rand, names, {}), shapes: true, chamfer: true, trim: true, wallBars: true, noLights: false };
  S.palette = { ...presets(cat)[S.preset] };
  if (S.width * S.length < 12000) plans.push(S);
}
const make = (k, o) => { const key = k + JSON.stringify(o); if (!done.has(key)) done.set(key, compute({ ...plans[k], ...o }, cat)); return done.get(key); };
const each = (o, f) => plans.forEach((S, k) => f(make(k, o), S, k));
const details = m => m.pal.map((p, v) => [p, v]).filter(([p, v]) => p && p.detail && m.counts[v]);
const overlap = (a, b) => [0, 1, 2].every(i => a[i] < b[i + 3] && b[i] < a[i + 3]);

// a plain NBT reader, so the files are checked by something other than what wrote them
function readNBT(bytes) {
  const d = new DataView(bytes.buffer, bytes.byteOffset), dec = new TextDecoder();
  let o = 0;
  const str = () => { const n = d.getUint16(o); o += 2 + n; return dec.decode(bytes.subarray(o - n, o)); };
  const val = t => {
    if (t === 1) return d.getInt8(o++);
    if (t === 2) { o += 2; return d.getInt16(o - 2); }
    if (t === 3) { o += 4; return d.getInt32(o - 4); }
    if (t === 7) { const n = d.getInt32(o); o += 4 + n; return bytes.subarray(o - n, o); }
    if (t === 8) return str();
    if (t === 9) { const e = d.getUint8(o++), n = d.getInt32(o); o += 4; return Array.from({ length: n }, () => val(e)); }
    if (t === 10) { const c = {}; for (let e; (e = d.getUint8(o++));) { const k = str(); c[k] = val(e); } return c; }
    throw new Error(`tag ${t}`);
  };
  const t = d.getUint8(o++); str();
  return val(t);
}

test('fine detail: off by default, and while it is off its styles change nothing (random bases)', () => {
  const d = DEFAULT();
  assert.equal(d.fineDetail, 'off');
  each({}, (r, S, k) => {
    assert.equal(r.model.details, 0);
    if (k < 2) assert.deepEqual(schematicNBT(make(k, { trimStyle: 'both', barStyle: 'full' }).model), schematicNBT(r.model));
    // nor with full blocks chosen for both, or microblocks with no light sources
    if (k < 2) assert.deepEqual(schematicNBT(make(k, { fineDetail: 'tiles', trimStyle: 'full', barStyle: 'full' }).model), schematicNBT(r.model));
    if (k < 1) assert.equal(make(k, { fineDetail: 'micro', noLights: true }).model.details, 0);
  });
  const h = o => { const q = formState({ ...d, ...o }).hidden; return [q.trimStyleF, q.barStyleF]; };
  assert.deepEqual(h({}), [true, true]);
  assert.deepEqual(h({ fineDetail: 'tiles' }), [false, false]);
  assert.deepEqual(h({ fineDetail: 'tiles', trim: false, wallBars: false }), [true, true]);
  assert.deepEqual(h({ fineDetail: 'micro', noLights: true }), [true, true]);
});

test('fine detail: LittleTiles lines are cut into the walls: boxes that never overlap, a solid core, and nothing outside the block', () => {
  for (const style of ['thin', 'both']) each({ fineDetail: 'tiles', trimStyle: style, barStyle: style }, ({ model: m }, S) => {
    const list = details(m);
    assert.ok(m.details > 100 && list.length, `${S.style}: ${m.details}`);
    for (const [p] of list) {
      assert.equal(p.id, TILES_BLOCK);
      for (const [i, { box }] of p.detail.entries()) {
        assert.ok(box.every(v => Number.isInteger(v) && v >= 0 && v <= 16) && volume(box) > 0, String(box));
        for (const q of p.detail.slice(i + 1)) assert.ok(!overlap(box, q.box), `${box} and ${q.box}`);
      }
      // the middle half of the block is all there, and at most an eighth of it is cut away
      for (let y = 0; y < 16; y++) for (let z = 4; z < 12; z++) for (let x = 4; x < 12; x++) assert.ok(boxAt(p, x, y, z));
      assert.ok(p.detail.reduce((n, d) => n + volume(d.box), 0) >= 4096 * 7 / 8);
      assert.ok(p.detail.length <= 40, `${p.detail.length} boxes`);
    }
  });
});

test('fine detail: thin lines stand where the full blocks did, and open space, doorways and what hangs on a wall stay as they were', () => {
  each({ fineDetail: 'tiles' }, ({ model: m }, S, k) => {
    const o = make(k, {}).model, WL = m.W * m.L;
    assert.equal(m.vox.length, o.vox.length);
    for (let i = 0; i < m.vox.length; i++) {
      assert.equal(!m.vox[i], !o.vox[i], 'a block came or went');
      const p = m.pal[m.vox[i]], q = o.pal[o.vox[i]];
      if (p && p.detail) assert.ok(q.glow || q.light, `${S.style}: ${p.label} in place of ${q.label}`);
    }
    m.pal.forEach((p, v) => { if (p && p.id === 'minecraft:ladder') for (let i = 0; i < m.vox.length; i++) if (m.vox[i] === v) {
      const [dx, dz] = { 2: [0, 1], 3: [0, -1], 4: [1, 0], 5: [-1, 0] }[p.meta];
      assert.ok(!m.pal[m.vox[i + dx + dz * m.W]].detail, 'a ladder on tiles');
    } });
    void WL;
  });
  // a wall block with a ladder or glass beside it: the ladder's keeps its full block
  const mk = (id, more) => ({ id, meta: 0, label: id, color: '888888', flags: 0, light: 0, ...more });
  const pal = [null, mk('minecraft:stone'), mk('chisel:neonite', { glow: true }), mk('minecraft:ladder', { flags: 5 })];
  const model = { W: 3, L: 3, H: 1, vox: Uint16Array.from([0, 0, 0, 0, 1, 3, 0, 0, 0]), pal };
  assert.equal(addLines(model, new Map([[4, { kind: 'line', line: pal[2], full: 2 }]]), { mode: 'tiles' }), 0);
  assert.equal(model.vox[4], 2);
});

test('fine detail: microblock lights sit level with the wall: nothing in open space, every open side lit, and only parts and blocks Forge Multipart takes', () => {
  const sides = [[1, 0, q => q[3] === 16], [-1, 0, q => q[0] === 0], [0, 1, q => q[5] === 16], [0, -1, q => q[2] === 0]];
  const kinds = new Set();
  for (const style of ['thin', 'both']) each({ fineDetail: 'micro', trimStyle: style, barStyle: style }, ({ model: m }, S, k) => {
    const o = make(k, {}).model, WL = m.W * m.L;
    assert.ok(m.details > 100);
    for (const [p] of details(m)) {
      assert.equal(p.id, MICRO_BLOCK);
      for (const [i, d] of p.detail.entries()) {
        assert.ok(canCut(d.block), `${d.block.id}:${d.block.meta}`);
        assert.ok(d.box.every(v => v >= 0 && v <= 16));
        // (two strips of lamp may meet at an outside corner)
        for (const q of p.detail.slice(i + 1)) assert.ok(!overlap(d.box, q.box) || d.block === q.block && d.block.light);
      }
    }
    for (let i = 0; i < m.vox.length; i++) {
      assert.equal(!m.vox[i], !o.vox[i], 'a block came or went');
      const p = m.pal[m.vox[i]];
      if (!p || !p.detail) continue;
      const lamps = p.detail.filter(d => d.block.light === 15).map(d => d.box), above = m.pal[m.vox[i + WL]];
      for (const [dx, dz, on] of sides) if (!m.vox[i + dx + dz * m.W]) assert.ok(lamps.some(on), `${p.label}: an open side with no light`);
      // the lamp over a line is never left open to the sky, or to a walkway, as a glowing floor
      if (lamps.some(q => q[4] === 16 && q[3] - q[0] === 16 && q[5] - q[2] === 16)) assert.ok(above && above.shape == null && (above.detail || !(above.flags & 1)), `${p.label} under ${above?.label}`);
      kinds.add(p.detail.length === 2 ? 'line' : p.detail[0].box[0] === 2 ? 'bar' : 'edge');
    }
  });
  assert.ok(kinds.has('line') && kinds.has('bar'), [...kinds].join());
  // a wall block that can't be cut: the nearest in colour that can, and a block that can keeps its own
  const like = cutLike(cat), brown = like({ id: 'x:y', meta: 0, color: '4a3018' });
  assert.ok(canCut(brown) && !canCut({ id: 'chisel:neonite', meta: 6 }) && canCut({ id: 'chisel:froglight', meta: 0 }));
  assert.equal(like({ id: 'x:y', meta: 0, color: cat.byKey.get('etfuturum:concrete|14').color }).id, 'etfuturum:concrete');
  // with open space over it, the wall goes on top and the light under it
  const mk = (id, more) => ({ id, meta: 0, label: id, color: '888888', flags: 0, light: 0, ...more });
  const model = { W: 3, L: 3, H: 2, vox: Uint16Array.from([0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), pal: [null, mk('minecraft:stone')] };
  assert.equal(addLines(model, new Map([[4, { kind: 'line', line: mk('chisel:neonite'), full: 0 }]]), { mode: 'micro' }), 1);
  assert.deepEqual(model.pal[model.vox[4]].detail.map(d => d.box[4]), [16, 2, 2, 2, 2]);
});

test('fine detail: the schematic holds each block\'s tiles or strips as the two mods save them, read back box for box', () => {
  for (const mod of ['tiles', 'micro']) for (const k of [0, 1]) {
    const m = make(k, { fineDetail: mod }).model, n = readNBT(schematicNBT(m)), id = mod === 'tiles' ? TILES_BLOCK : MICRO_BLOCK;
    const at = i => m.pal[m.vox[i]], cell = t => t.x + m.W * (t.z + m.L * t.y);
    const tes = n.TileEntities.filter(t => t.id !== 'gcewing.shape');
    assert.equal(tes.length, m.details);
    assert.equal(n.Blocks.filter(b => b === n.BlockMapping[id]).length, m.details);
    for (const t of tes) {
      const p = at(cell(t));
      assert.ok(p.detail && n.Blocks[cell(t)] === n.SchematicaMapping[id] && !n.Data[cell(t)]);
      if (mod === 'tiles') {
        assert.equal(t.id, 'LittleTilesTileEntity');
        assert.equal(t.tilesCount, p.detail.length);
        p.detail.forEach(({ box, block }, i) => {
          const q = t[`t${i}`];
          assert.deepEqual([q.bBox0minX, q.bBox0minY, q.bBox0minZ, q.bBox0maxX, q.bBox0maxY, q.bBox0maxZ, q.block, q.meta, q.tID, q.bSize], [...box, block.id, block.meta, 'BlockTileBlock', 1]);
          assert.deepEqual([q.cVecx, q.cVecy, q.cVecz], box.slice(0, 3));
        });
      } else {
        assert.equal(t.id, 'savedMultipart');
        t.parts.forEach((q, i) => {
          assert.deepEqual(partBoxes({ id: q.id, size: q.shape >> 4, slot: q.shape & 15 }), [p.detail[i].box]);
          const b = p.detail[i].block;
          assert.equal(q.material, b.meta ? `${b.id}_${b.meta}` : b.id);
        });
      }
    }
    const cmd = setblockCommands(m, 0, 0, 0).find(c => c.includes(id));
    assert.match(cmd, mod === 'tiles' ? / 0 replace \{id:"LittleTilesTileEntity",tilesCount:\d+,t0:\{tID:"BlockTileBlock",/ : / 0 replace \{id:"savedMultipart",parts:\[\{id:"mcr_(face|post)",material:"[^"]+",shape:\d+b\}/);
  }
});

test('fine detail: a turned build turns every line with its wall, still exports, and four turns give it back', () => {
  for (const mod of ['tiles', 'micro']) {
    const m = make(1, { fineDetail: mod }).model;
    for (const q of [1, 2, 3]) {
      const t = turnModel(m, q);
      assert.ok(schematicNBT(t).length > 1000);
      for (const [p, v] of details(m)) for (const { box, block } of p.detail) {
        // the middle of each box, turned about the middle of the block, is in a box of the same block
        let x = (box[0] + box[3]) / 2, z = (box[2] + box[5]) / 2;
        for (let i = 0; i < q; i++) [x, z] = [16 - z, x];
        assert.equal(boxAt(t.pal[v], x, (box[1] + box[4]) / 2, z)?.block.id, block.id);
      }
    }
    const full = turnModel(turnModel(m, 1), 3);
    assert.deepEqual(full.vox, m.vox); assert.deepEqual(full.pal, m.pal);
  }
  // a log in the frame turns its grain too
  const log = { id: TILES_BLOCK, meta: 0, detail: [{ box: [0, 0, 0, 16, 16, 4], block: { id: 'minecraft:log', meta: 5 } }] };
  assert.deepEqual(turnModel({ W: 1, L: 1, H: 1, vox: Uint16Array.of(1), pal: [null, log] }, 1).pal[1].detail, [{ box: [12, 0, 0, 16, 16, 16], block: { id: 'minecraft:log', meta: 9 } }]);
});

test('fine detail: thin lights light the base as full blocks do, and no light sources leaves none lit', () => {
  each({ fineDetail: 'tiles' }, ({ model: m, stats }, S, k) => {
    const o = make(k, {});
    assert.equal(stats.dark, 0);
    assert.ok(Math.abs(m.autoLights - o.model.autoLights) <= 3, `${m.autoLights} floor lights, ${o.model.autoLights} with full blocks`);
    for (const [p] of details(m)) {
      assert.equal(p.light, 15);
      // the lamp is behind the line: seen from outside the block, none of it shows
      const lamps = p.detail.filter(d => d.block.light === 15 && d.block.id === 'ExtraUtilities:color_lightgem');
      for (const { box } of lamps) assert.ok(box[0] > 0 || box[3] < 16 || box[2] > 0 || box[5] < 16);
    }
  });
  each({ fineDetail: 'micro' }, r => { assert.equal(r.stats.dark, 0); for (const [p] of details(r.model)) assert.equal(p.light, 15); });
  // in every theme each line gives full light, whatever its block: magma (light 3) and a copper grate too
  for (const n of names) {
    const S = { ...DEFAULT(), preset: n, palette: { ...presets(cat)[n] }, fineDetail: 'tiles', width: 40, length: 40, rooms: 4 }, m = compute(S, cat).model;
    assert.ok(m.details > 100 && details(m).every(([p]) => p.light === 15), `${n}: ${m.details}`);
    assert.ok(details(m).some(([p]) => /slim light bar/.test(p.label)) && details(m).some(([p]) => /thin neon line/.test(p.label)), n);
  }
  const dark = make(0, { fineDetail: 'tiles', noLights: true }).model;
  assert.ok(dark.details > 100);
  dark.pal.forEach((p, v) => { if (p && dark.counts[v]) assert.ok(!p.glow && !p.light, p.label); });
  // the darkest neonites, which look unlit as a thin line, are changed for the nearest bright ones
  each({ fineDetail: 'tiles' }, ({ model: m }) => { for (const [p] of details(m)) for (const { block: b } of p.detail) assert.ok(b.id !== 'chisel:neonite' || b.meta < 8 || b.meta > 11 ); });
});

test('fine detail: on a base mirrored both ways the lines are mirrored too', () => {
  for (const mod of ['tiles', 'micro']) {
    const S = { ...DEFAULT(), style: 'ring', width: 65, length: 57, symmetric: true, fineDetail: mod };
    S.palette = { ...presets(cat)[S.preset] };
    const { W, L, H, vox, pal } = compute(S, cat).model;
    const dt = (x, y, z) => { const p = pal[vox[x + W * (z + L * y)]]; return p && p.detail ? p.detail.length : 0; };
    let n = 0, off = 0;
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) { const c = dt(x, y, z); if (c) n++; if (c !== dt(W - 1 - x, y, z) || c !== dt(x, y, L - 1 - z)) off++; }
    assert.ok(n > 100); assert.equal(off, 0, `${mod}: ${off} of ${n}`);
  }
});

test('fine detail: materials count the blocks tiles are cut from by their volume, not the mods\' own blocks', () => {
  const m = make(0, { fineDetail: 'tiles' }).model, rows = materials(m), want = new Map();
  m.pal.forEach((p, v) => {
    if (!p || !m.counts[v]) return;
    if (!p.detail) { if (p.shape == null && !p.glow) want.set(`${p.id}|${p.meta}`, (want.get(`${p.id}|${p.meta}`) || 0) + m.counts[v]); return; }
    for (const { box, block } of p.detail) want.set(`${block.id}|${block.meta}`, (want.get(`${block.id}|${block.meta}`) || 0) + m.counts[v] * volume(box) / 4096);
  });
  assert.ok(!rows.some(([p]) => p.id === TILES_BLOCK || p.detail));
  for (const [p, n] of rows) if (p.shape == null && !p.glow) assert.equal(n, Math.ceil(want.get(`${p.id}|${p.meta}`) - 1e-6), p.label);
  assert.ok(rows.some(([p]) => p.id === 'ExtraUtilities:color_lightgem'));
});

test('fine detail: a painted block comes out as few boxes with the same shape, and the views draw only the faces that can be seen', () => {
  const a = { id: 'a' }, b = { id: 'b' }, rnd = seeded(5);
  for (let k = 0; k < 20; k++) {
    // a few random boxes painted over one another
    const v = new Array(4096).fill(null);
    for (const w of [a, b, null, a, b]) {
      const lo = [0, 1, 2].map(() => Math.floor(rnd() * 12)), hi = lo.map(q => q + 1 + Math.floor(rnd() * (16 - q)));
      for (let y = lo[1]; y < hi[1]; y++) for (let z = lo[2]; z < hi[2]; z++) for (let x = lo[0]; x < hi[0]; x++) v[x + 16 * z + 256 * y] = w;
    }
    const p = { detail: boxesOf((x, y, z) => v[x + 16 * z + 256 * y]) };
    for (let i = 0; i < 4096; i++) assert.equal(boxAt(p, i & 15, i >> 8, (i >> 4) & 15)?.block || null, v[i]);
  }
  assert.equal(boxesOf(() => a).length, 1);
  // two halves of a block: the faces between them are left out, and every other is there once
  const two = { detail: [{ box: [0, 0, 0, 16, 8, 16], block: a }, { box: [0, 8, 0, 16, 16, 16], block: b }] };
  for (const rot of [0, 1, 2, 3]) assert.equal(detailFaces(two, rot).length, 10);
  // in the free view a full block beside it hides its face on that side, and tiles never hide a neighbour
  const full = { id: 's', color: '888888', flags: 0 }, fine = { id: TILES_BLOCK, flags: 5, color: '888888', detail: two.detail.map(d => ({ ...d, block: { id: 'x', color: '888888', flags: 0 } })) };
  const tris = (pal, ...v) => buildMesh({ W: v.length, L: 1, H: 1, vox: Uint16Array.from(v), pal: [null, ...pal] }, { ground: false }).solid.tris;
  assert.equal(tris([fine], 1), 20);
  assert.equal(tris([fine, full], 1, 2), 20 - 4 + 12);
});
