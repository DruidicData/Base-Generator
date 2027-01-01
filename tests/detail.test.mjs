// Fine detail (docs/js/detail.js): thin neon lines and slim light bars in LittleTiles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, adoptSettings, presets } from '../docs/js/themes.js';
import { randomSettings } from '../docs/js/randomize.js';
import { formState, PANELS } from '../docs/js/settings.js';
import { schematicNBT, setblockCommands } from '../docs/js/schematic.js';
import { materials } from '../docs/js/parts.js';
import { solidAt } from '../docs/js/shapes.js';
import { turnModel } from '../docs/js/turn.js';
import { buildMesh } from '../docs/js/free.js';
import { TILES_BLOCK, boxesOf, boxAt, volume, tileVolume, detailTag, detailFaces, addLines } from '../docs/js/detail.js';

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
// Fine detail with only the lines asked for: the other details are left out
const ONLY = { ceilStyle: 'full', windowLines: false, fasciaLines: false, openLines: 'off', coveLights: false, pillarLines: false, stairLines: false };
const same = (a, b) => assert.ok(Buffer.from(schematicNBT(a)).equals(Buffer.from(schematicNBT(b))));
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
    if (k < 2) same(make(k, { trimStyle: 'both', barStyle: 'full', ceilStyle: 'slats' }).model, r.model);
    // nor with full blocks chosen for each and the other lines off
    if (k < 2) same(make(k, { fineDetail: 'tiles', trimStyle: 'full', barStyle: 'full', ...ONLY }).model, r.model);
  });
  const h = o => { const q = formState({ ...d, ...o }).hidden; return [q.trimStyleF, q.barStyleF]; };
  assert.deepEqual(h({}), [true, true]);
  assert.deepEqual(h({ fineDetail: 'tiles' }), [false, false]);
  assert.deepEqual(h({ fineDetail: 'tiles', trim: false, wallBars: false }), [true, true]);
});

test('fine detail: LittleTiles lines are cut into the walls: boxes that never overlap, a solid core, and nothing outside the block', () => {
  for (const style of ['thin', 'both']) each({ fineDetail: 'tiles', trimStyle: style, barStyle: style, ...ONLY }, ({ model: m }, S) => {
    const list = details(m).filter(([p]) => !p.detail.every(d => d.foot));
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
  each({ fineDetail: 'tiles', ...ONLY }, ({ model: m }, S, k) => {
    const o = make(k, {}).model, WL = m.W * m.L;
    assert.equal(m.vox.length, o.vox.length);
    for (let i = 0; i < m.vox.length; i++) {
      assert.equal(!m.vox[i], !o.vox[i], 'a block came or went');
      const p = m.pal[m.vox[i]], q = o.pal[o.vox[i]];
      // (or go on round a corner, over its pillar or its slope)
      if (p && p.detail) assert.ok(q.glow || q.light || p.detail.every(d => d.foot) === (q.shape != null) && /neon line/.test(p.label), `${S.style}: ${p.label} in place of ${q.label}`);
    }
    m.pal.forEach((p, v) => { if (p && p.id === 'minecraft:ladder') for (let i = 0; i < m.vox.length; i++) if (m.vox[i] === v) {
      const [dx, dz] = { 2: [0, 1], 3: [0, -1], 4: [1, 0], 5: [-1, 0] }[p.meta];
      assert.ok(!m.pal[m.vox[i + dx + dz * m.W]].detail, 'a ladder on tiles');
    } });
    void WL;
  });
  // a wall block with a ladder or glass beside it: the ladder's stays as it was, neither a line nor a full glowing block
  const mk = (id, more) => ({ id, meta: 0, label: id, color: '888888', flags: 0, light: 0, ...more });
  const pal = [null, mk('minecraft:stone'), mk('chisel:neonite', { glow: true }), mk('minecraft:ladder', { flags: 5 })];
  const model = { W: 3, L: 3, H: 1, vox: Uint16Array.from([0, 0, 0, 0, 1, 3, 0, 0, 0]), pal };
  assert.equal(addLines(model, new Map([[4, { kind: 'line', line: pal[2], full: 2 }]]), {}), 0);
  assert.equal(model.vox[4], 1);
  // and one a ladder only stands beside, which hangs on another wall, has its line
  const beside = { ...model, vox: Uint16Array.from([0, 0, 0, 0, 1, 3, 0, 0, 0]), pal: [null, pal[1], pal[2], { ...pal[3], meta: 2 }] };
  assert.equal(addLines(beside, new Map([[4, { kind: 'line', line: pal[2], full: 2 }]]), {}), 1);
  assert.ok(beside.pal[beside.vox[4]].detail);
});

test('fine detail: the schematic holds each block\'s tiles as LittleTiles saves them, read back box for box', () => {
  for (const k of [0, 1]) {
    const m = make(k, { fineDetail: 'tiles' }).model, n = readNBT(schematicNBT(m)), id = TILES_BLOCK;
    const at = i => m.pal[m.vox[i]], cell = t => t.x + m.W * (t.z + m.L * t.y);
    const tes = n.TileEntities.filter(t => t.id !== 'gcewing.shape');
    assert.equal(tes.length, m.details);
    assert.equal(n.Blocks.filter(b => b === n.BlockMapping[id]).length, m.details);
    for (const t of tes) {
      const p = at(cell(t));
      assert.ok(p.detail && n.Blocks[cell(t)] === n.SchematicaMapping[id] && !n.Data[cell(t)]);
      assert.equal(t.id, 'LittleTilesTileEntity');
      assert.equal(t.tilesCount, p.detail.length);
      p.detail.forEach(({ box, block }, i) => {
        const q = t[`t${i}`];
        assert.deepEqual([q.bBox0minX, q.bBox0minY, q.bBox0minZ, q.bBox0maxX, q.bBox0maxY, q.bBox0maxZ, q.block, q.meta, q.tID, q.bSize], [...box, block.id, block.meta, 'BlockTileBlock', 1]);
        assert.deepEqual([q.cVecx, q.cVecy, q.cVecz], box.slice(0, 3));
      });
    }
    const cmd = setblockCommands(m, 0, 0, 0).find(c => c.includes(id));
    assert.match(cmd, / 0 replace \{id:"LittleTilesTileEntity",tilesCount:\d+,t0:\{tID:"BlockTileBlock",/);
  }
});

test('fine detail: a turned build turns every line with its wall, still exports, and four turns give it back', () => {
  const m = make(1, { fineDetail: 'tiles' }).model;
  for (const q of [1, 2, 3]) {
    const t = turnModel(m, q);
    assert.ok(schematicNBT(t).length > 1000);
    for (const [p, v] of details(m)) for (const d of p.detail) {
      // a sixteenth in the middle of each tile, turned with the block, is in a tile of the same block
      const mid = j => d.foot ? d.foot.reduce((n, c) => n + c[j], 0) / 4 : (d.box[j ? 2 : 0] + d.box[j ? 5 : 3]) / 2, y = d.box[1];
      let x = Math.floor(mid(0)), z = Math.floor(mid(1));
      if (boxAt(p, x, y, z) !== d) { x = Math.ceil(mid(0)) - 1; z = Math.ceil(mid(1)) - 1; }
      assert.equal(boxAt(p, x, y, z), d);
      for (let i = 0; i < q; i++) [x, z] = [15 - z, x];
      assert.equal(boxAt(t.pal[v], x, y, z)?.block.id, d.block.id);
    }
  }
  const full = turnModel(turnModel(m, 1), 3);
  assert.deepEqual(full.vox, m.vox); assert.deepEqual(full.pal, m.pal);
  // a log in the frame turns its grain too
  const log = { id: TILES_BLOCK, meta: 0, detail: [{ box: [0, 0, 0, 16, 16, 4], block: { id: 'minecraft:log', meta: 5 } }] };
  assert.deepEqual(turnModel({ W: 1, L: 1, H: 1, vox: Uint16Array.of(1), pal: [null, log] }, 1).pal[1].detail, [{ box: [12, 0, 0, 16, 16, 16], block: { id: 'minecraft:log', meta: 9 } }]);
});

test('fine detail: thin lights light the base as full blocks do, and no light sources leaves none lit', () => {
  each({ fineDetail: 'tiles' }, ({ model: m, stats }, S, k) => {
    const o = make(k, {});
    assert.equal(stats.dark, 0);
    assert.ok(m.autoLights - o.model.autoLights <= 3 && Math.abs(make(k, { fineDetail: 'tiles', ...ONLY }).model.autoLights - o.model.autoLights) <= 3, `${m.autoLights} floor lights, ${o.model.autoLights} with full blocks`);
    for (const [p] of details(m)) {
      assert.equal(p.light, 15);
      // the lamp is behind the line: seen from outside the block, none of it shows
      const lamps = p.detail.filter(d => d.block.light === 15 && d.block.id === 'ExtraUtilities:color_lightgem');
      for (const { box } of lamps) assert.ok(box[0] > 0 || box[3] < 16 || box[2] > 0 || box[5] < 16);
    }
  });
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

test('fine detail: with no light sources nothing gives light, in every theme with every detail on (random bases)', () => {
  const rand = seeded(5), on = { shapes: true, chamfer: true, trim: true, wallBars: true, openLines: 'both', coveLights: true, floorLines: true, skirtLines: true, thinRails: true, roofVents: true, outsideTiles: true, castleTiles: true, insideTiles: true,
    potPlants: true, wallPlants: true, groundPlants: true, floorBorder: 'circuit', roomSigns: 'lit', windowFrames: 'pointed', wallPanels: 'mix', bandPattern: 'mix', doorCrest: true, centerpiece: 'theme', centerpieceAt: 'rooms', desks: 'rooms', medallions: 'mix', screens: 'rooms', buildingSign: 'lit' };
  // (their bar blocks give light by themselves, with no glowbrush: lanterns, magma, froglights)
  const themes = names.filter(n => (cat.byKey.get(`${presets(cat)[n].bar.id}|${presets(cat)[n].bar.meta | 0}`) || {}).light > 0);
  assert.ok(themes.length > 2 && themes.includes('Castle'), themes.join());
  for (const n of [...names, 'Castle']) {
    let S;
    do S = { ...DEFAULT(), ...randomSettings(rand, [n], {}) }; while (S.width * S.length > 5000);
    Object.assign(S, on, { preset: n, palette: { ...presets(cat)[n] }, noLights: true, fineDetail: 'tiles', detailLimit: rand() < 0.3 ? '20000' : '0' });
    const m = compute(S, cat).model;
    assert.ok(m.details > 100, n);
    m.pal.forEach((p, v) => { if (p && m.counts[v]) assert.ok(!p.glow && !p.light && !(p.detail || []).some(d => d.block.light), `${n}, ${S.style} seed ${S.seed}: ${p.label}`); });
  }
});

test('fine detail: on a base mirrored both ways the lines are mirrored too', () => {
  const S = { ...DEFAULT(), style: 'ring', width: 65, length: 57, symmetric: true, fineDetail: 'tiles' };
  S.palette = { ...presets(cat)[S.preset] };
  const { W, L, H, vox, pal } = compute(S, cat).model;
  // what is cut out of each detailed block, seen as it is and in the two mirrors. (Not its tiles: a room's stripe in the
  // frame's own block takes fewer.)
  const cutOf = pal.map(p => {
    if (!p || !p.detail) return ['', '', ''];
    const at = f => { let o = ''; for (const y of [0, 7, 8, 15]) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) o += boxAt(p, ...f(x, y, z)) ? 1 : 0; return o; };
    return [at((x, y, z) => [x, y, z]), at((x, y, z) => [15 - x, y, z]), at((x, y, z) => [x, y, 15 - z])];
  });
  const dt = (x, y, z, k = 0) => cutOf[vox[x + W * (z + L * y)]][k];
  let n = 0, off = 0;
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) { const c = dt(x, y, z); if (c) n++; if (c !== dt(W - 1 - x, y, z, 1) || c !== dt(x, y, L - 1 - z, 2)) off++; }
  assert.ok(n > 100); assert.equal(off, 0, `${off} of ${n}`);
});

test('fine detail: materials count the blocks tiles are cut from by their volume, not the mods\' own blocks', () => {
  const m = make(0, { fineDetail: 'tiles' }).model, rows = materials(m), want = new Map();
  m.pal.forEach((p, v) => {
    if (!p || !m.counts[v]) return;
    if (!p.detail) { if (p.shape == null && !p.glow) want.set(`${p.id}|${p.meta}`, (want.get(`${p.id}|${p.meta}`) || 0) + m.counts[v]); return; }
    for (const { block, ...d } of p.detail) want.set(`${block.id}|${block.meta}`, (want.get(`${block.id}|${block.meta}`) || 0) + m.counts[v] * tileVolume({ block, ...d }) / 4096);
  });
  assert.ok(!rows.some(([p]) => p.id === TILES_BLOCK || p.detail));
  for (const [p, n] of rows) if (p.shape == null && !p.glow) assert.equal(n, Math.ceil(want.get(`${p.id}|${p.meta}`) - 1e-6), p.label);
  assert.ok(rows.some(([p]) => p.id === 'ExtraUtilities:color_lightgem'));
});

// boxesOf as it was first written: voxel by voxel, twelve ways, the first with the fewest boxes. The quick one must give the same boxes in the same order
function plainBoxes(v) {
  let best = null;
  for (const back of [false, true]) for (const axes of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
    const left = back ? v.slice().reverse() : v.slice(), out = [], at = (x, y, z) => x + 16 * z + 256 * y;
    for (let i = 0; i < 4096; i++) {
      const k = left[i], lo = [i & 15, i >> 8, i >> 4 & 15], hi = lo.map(q => q + 1);
      if (!k) continue;
      const each = (a, b, f) => { for (let y = a[1]; y < b[1]; y++) for (let z = a[2]; z < b[2]; z++) for (let x = a[0]; x < b[0]; x++) if (f(at(x, y, z)) === false) return false; return true; };
      for (const ax of axes) while (hi[ax] < 16) {
        const a = lo.slice(), b = hi.slice(); a[ax] = hi[ax]; b[ax]++;
        if (!each(a, b, j => left[j] === k)) break;
        hi[ax]++;
      }
      each(lo, hi, j => { left[j] = null; });
      out.push({ box: back ? [...hi.map(q => 16 - q), ...lo.map(q => 16 - q)] : [...lo, ...hi], block: k });
    }
    if (!best || out.length < best.length) best = out;
  }
  return best;
}
test('fine detail: the boxes of a painted block are the ones the plain way of finding them gives', () => {
  const inks = Array.from({ length: 6 }, (_, i) => ({ id: 'ink' + i })), rnd = seeded(11), n = q => Math.floor(rnd() * q);
  for (let k = 0; k < 160; k++) {
    const v = new Array(4096).fill(null), step = k % 4 === 3 ? 2 : 1;
    if (k % 5 === 4) for (let i = 0; i < 4096; i++) v[i] = n(3) ? inks[n(1 + k % 3)] : null;       // (scattered)
    else for (let j = 0; j < 1 + n(12); j++) {
      const w = n(5) ? inks[n(6)] : null, lo = [n(16), n(16), n(16)], hi = lo.map(q => q + 1 + n(16 - q)), round = k % 3 === 0;
      for (let y = lo[1]; y < hi[1]; y++) for (let z = lo[2]; z < hi[2]; z++) for (let x = lo[0]; x < hi[0]; x++) if (!round || (x - 8) ** 2 + (y - 8) ** 2 + (z - 8) ** 2 < 60) v[x + 16 * z + 256 * y] = w;
    }
    // (one drawn in steps of two sixteenths is looked at every other one)
    const at = (x, y, z) => { const q = r => r - r % step; return v[q(x) + 16 * q(z) + 256 * q(y)]; }, all = Array.from({ length: 4096 }, (_, i) => at(i & 15, i >> 8, i >> 4 & 15));
    if (step === 2) at.half = true;
    const want = plainBoxes(all);
    // (twice: found, then remembered; and with other blocks in the same places)
    assert.deepEqual(boxesOf(at), want); assert.deepEqual(boxesOf(at), want);
    const other = new Map(inks.map(q => [q, { id: q.id + '!' }])), swap = (x, y, z) => other.get(at(x, y, z)) || null; if (step === 2) swap.half = true;
    assert.deepEqual(boxesOf(swap), want.map(d => ({ box: d.box, block: other.get(d.block) })));
  }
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

test('fine detail: the trim line goes on round corner pillars and across angled corners, in slanted tiles that fill the slope exactly', () => {
  let wedges = 0, pillars = 0;
  each({ fineDetail: 'tiles', ...ONLY, wallBars: false }, ({ model: m }, S, k) => {
    const o = make(k, { wallBars: false }).model;
    for (let i = 0; i < m.vox.length; i++) {
      const p = m.pal[m.vox[i]], q = o.pal[o.vox[i]];
      if (!p || !p.detail) continue;
      if (q.shape == null) { if (!q.glow && !q.light) pillars++; continue; }
      wedges++;
      assert.equal(p.light, 15);
      assert.ok([2048, 2017].includes(p.detail.reduce((n, d) => n + tileVolume(d), 0)));   // half a block, outdoors less the channel, 2 high
      // each point well inside the slope is in one tile, but for the channel, and none outside it is
      for (let y = 0; y < 16; y += 3) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
        const n = p.detail.filter(d => boxAt({ detail: [d] }, x, y, z)).length, c = [x + 0.5 - 8, z + 0.5 - 8];
        if (Math.abs(Math.abs(c[0]) - Math.abs(c[1])) < 3) continue;   // near the diagonals
        const solid = solidAt(q, c[0] / 16, 0, c[1] / 16);
        assert.equal(n, solid ? 1 : 0, `${x} ${y} ${z}`);
      }
    }
  });
  assert.ok(wedges > 20 && pillars > 20, `${wedges} slopes, ${pillars} pillars`);
});

test('fine detail: slanted tiles are saved as LittleTiles\' deformed boxes, whose corners give back their outline', () => {
  const m = make(0, { fineDetail: 'tiles' }).model;
  let n = 0;
  for (const [p] of details(m)) {
    const t = detailTag(p);
    p.detail.forEach((d, i) => {
      const c = t[`t${i}`][1], v = k => c[k] && c[k][1];
      if (!d.foot) { assert.equal(c.cutoutType, undefined); return; }
      n++;
      assert.deepEqual([v('cutoutType'), v('cutoutOrientation'), v('cutoutPosX'), v('cutoutPosY'), v('cutoutPosZ')], [12, 0, 0, 0, 0]);
      const cs = Array.from({ length: 8 }, (_, j) => ['X', 'Y', 'Z'].map(a => v(`cutoutCorner${j}${a}`)));
      // the corners span the tile's box, as LittleTiles needs to size them, and each one's lower and upper ends match
      for (const a of [0, 1, 2]) assert.deepEqual([Math.min(...cs.map(q => q[a])), Math.max(...cs.map(q => q[a]))], [0, d.box[a + 3] - d.box[a]]);
      for (const j of [0, 1, 4, 5]) { assert.deepEqual([cs[j][0], cs[j][2]], [cs[j + 2][0], cs[j + 2][2]]); assert.ok(cs[j][1] === 0 && cs[j + 2][1] > 0); }
      d.foot.forEach(([x, z], j) => assert.deepEqual([cs[j & 1 | (j & 2) << 1][0] + d.box[0], cs[j & 1 | (j & 2) << 1][2] + d.box[2]], [x, z]));
    });
  }
  assert.ok(n > 5, String(n));
});

test('fine detail: framed ceiling lights take the place of the ceiling\'s light blocks, and light as much', () => {
  for (const ceilStyle of ['framed', 'slats']) each({ fineDetail: 'tiles', ...ONLY, trimStyle: 'full', barStyle: 'full', ceilStyle, ceilingLights: true }, ({ model: m, stats }, S, k) => {
    const o = make(k, { ceilingLights: true }).model, WL = m.W * m.L;
    assert.equal(stats.dark, 0);
    for (let i = 0; i < m.vox.length; i++) {
      const p = m.pal[m.vox[i]];
      if (!p || !p.detail) continue;
      const q = o.pal[o.vox[i]], over = m.pal[m.vox[i + WL]];
      assert.ok(q.glow || q.light); assert.equal(m.vox[i - WL], 0); assert.equal(p.light, 15);
      assert.ok(!over || over.shape == null && !(over.flags & 1), over && over.label);
      // level on top, so the floor over it stays flat
      for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) assert.ok(boxAt(p, x, 15, z));
      assert.ok(p.detail.length <= (ceilStyle === 'slats' ? 20 : 12), String(p.detail.length));
    }
  });
  assert.ok(plans.some((S, k) => make(k, { fineDetail: 'tiles', ...ONLY, trimStyle: 'full', barStyle: 'full', ceilStyle: 'framed', ceilingLights: true }).model.details > 20));
});

test('fine detail: window and roof edge lines show only outdoors, over each window and along the open edge', () => {
  const lit = (p, s) => { for (let u = 4; u < 12; u++) for (let y = 0; y < 16; y++) { const [x, z] = { E: [15, u], W: [0, u], S: [u, 15], N: [u, 0] }[s]; if (!boxAt(p, x, y, z)) return true; } return false; };
  let heads = 0, edges = 0;
  const o = { fineDetail: 'tiles', ...ONLY, windowLines: true, fasciaLines: true, trimStyle: 'full', barStyle: 'full', trim: false, windows: 'slots' };
  each({ ...o, fasciaLines: false }, ({ model: m }) => {
    const WL = m.W * m.L;
    for (let i = 0; i < m.vox.length; i++) { const p = m.pal[m.vox[i]]; if (!p || !p.detail) continue; heads++; assert.match(p.label, /window head line/); const u = m.pal[m.vox[i - WL]]; assert.ok(u && u.shape == null, 'no window under it'); }
  });
  each({ ...o, windowLines: false }, ({ model: m }) => {
    for (const [p, v] of details(m)) { edges += m.counts[v]; assert.match(p.label, /fascia line/); }
    // each side that is cut has open air in front of it
    for (let i = 0; i < m.vox.length; i++) {
      const p = m.pal[m.vox[i]];
      if (!p || !p.detail || p.detail.every(d => d.foot)) continue;
      const x = i % m.W, z = ((i / m.W) | 0) % m.L;
      for (const [s, dx, dz] of [['E', 1, 0], ['W', -1, 0], ['S', 0, 1], ['N', 0, -1]]) if (lit(p, s)) assert.ok(x + dx < 0 || z + dz < 0 || x + dx >= m.W || z + dz >= m.L || !m.vox[i + dx + dz * m.W]);
    }
  });
  assert.ok(heads > 20 && edges > 200, `${heads} ${edges}`);
  const h = q => { const f = formState({ ...DEFAULT(), ...q }).hidden; return [f.ceilStyleF, f.windowLinesF, f.fasciaLinesF]; };
  assert.deepEqual(h({}), [true, true, true]);
  assert.deepEqual(h({ fineDetail: 'tiles' }), [false, false, false]);
  assert.deepEqual(h({ fineDetail: 'tiles', windows: 'none', ceilingLights: false }), [true, true, false]);
});

test('fine detail: a slim light bar is cut into the wall\'s skirting and accent stripes, which run right up to its frame', () => {
  const seen = { skirting: 0, accent: 0 };
  for (const n of ['Neo lab', 'White lab', 'Cityscape', 'Nether fortress']) for (const barStyle of ['thin', 'both']) {
    const S = { ...DEFAULT(), preset: n, palette: { ...presets(cat)[n] }, fineDetail: 'tiles', barStyle, bands: true, width: 40, length: 40, rooms: 4, floors: 1, gradients: [] };
    const frameOf = f => typeof f === 'string' ? { id: f.slice(0, f.lastIndexOf(':')), meta: +f.slice(f.lastIndexOf(':') + 1) } : f;
    const { model: m } = compute(S, cat), Y = m.storeys[0].y, plain = p => p.detail.find(d => boxAt({ detail: [d] }, 8, 8, 8)).block;
    for (const [row, name] of [[1, 'skirting'], [2, 'accent']]) for (let z = 1; z < m.L - 1; z++) for (let x = 1; x < m.W - 1; x++) {
      const i = x + m.W * (z + m.L * (Y + row)), p = m.pal[m.vox[i]];
      if (!p || !p.detail || !/slim light bar/.test(p.label)) continue;
      // the row's own block, met on one side at least by a whole block of it or another bar's
      const b = plain(p), key = q => q && (q.detail ? plain(q) : q), like = q => q && key(q).id === b.id && (key(q).meta | 0) === (b.meta | 0);
      assert.ok([1, -1, m.W, -m.W].some(d => like(m.pal[m.vox[i + d]])), `${n}: ${name} at ${x} ${z}`);
      // on a face with the light, that block up to the frame, and the frame either side of the light
      const f = S.palette.frame, id = q => `${q.id}|${q.meta | 0}`, faces = [u => [u, 0], u => [u, 15], u => [0, u], u => [15, u]].filter(at => !boxAt(p, at(7)[0], 8, at(7)[1]));
      assert.ok(faces.length);
      for (const at of faces) for (let y = 0; y < 16; y++) for (let u = 0; u < 16; u++) if (u !== 7 && u !== 8) assert.equal(id(boxAt(p, at(u)[0], y, at(u)[1]).block), id(u >= 5 && u <= 10 ? frameOf(f) : b));
      seen[name]++;
    }
  }
  assert.ok(seen.skirting > 50 && seen.accent > 50, JSON.stringify(seen));
});

test('fine detail: lines that meet in an inside corner join up, with nothing of the wall between them', () => {
  const row = p => p && p.detail && /(neon|fascia) line/.test(p.label) && !p.detail.every(d => d.foot);
  const end = v => v > 0 ? 15 : 0;
  let n = 0;
  each({ fineDetail: 'tiles' }, ({ model: m }) => {
    const at = (x, y, z) => x < 0 || z < 0 || x >= m.W || z >= m.L ? null : m.pal[m.vox[x + m.W * (z + m.L * y)]];
    for (let y = 0; y < m.H; y++) for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) {
      const p = at(x, y, z);
      if (!row(p)) continue;
      // (dx, dz): the way a face looks; (ex, ez): the way along it to a block that stands out in front of it
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const t of [-1, 1]) {
        const ex = dx ? 0 : t, ez = dx ? t : 0, q = at(x + dx + ex, y, z + dz + ez);
        if (!row(q) || at(x + dx, y, z + dz)) continue;
        for (let h = 0; h < 16; h++) {
          // rows where both faces have their channel, seen a little way along them
          const a = dx ? [end(dx), 8] : [8, end(dz)], b = ex ? [end(-ex), 8] : [8, end(-ez)];
          if (boxAt(p, a[0], h, a[1]) || boxAt(q, b[0], h, b[1])) continue;
          const lp = boxAt(p, end(dx + ex), h, end(dz + ez)), lq = boxAt(q, end(-dx - ex), h, end(-dz - ez));
          for (const [c, l] of [[p, lp], [q, lq]]) { const w = boxAt(c, 8, 8, 8).block; assert.ok(l && (l.block.id !== w.id || (l.block.meta | 0) !== (w.meta | 0)), `${c.label} at ${x} ${y} ${z}`); }   // (a line may be planks of another wood than the wall)
          // brought out by a slant, not a step
          assert.ok(lp.foot && lq.foot);
          n++;
        }
      }
    }
  });
  assert.ok(n > 40, String(n));
});

// every added light on, and none of the lights in place of full blocks
const ADDED = { fineDetail: 'tiles', ...ONLY, trimStyle: 'full', barStyle: 'full', openLines: 'both', coveLights: true, floorLines: true, pillarLines: true, stairLines: true, lanterns: 'both', detailLimit: '0' };

test('fine detail: the added lights keep doorways, walkways and floors clear, and every tile inside its block', () => {
  const seen = {};
  for (const more of [{ chamfer: false, ceilStyle: 'slots', ceilingLights: true }, { barStyle: 'double' }]) each({ ...ADDED, ...more }, ({ model: m, stats }, S, k) => {
    const o = make(k, { ...(more.chamfer === false && { chamfer: false, ceilingLights: true }) }).model, WL = m.W * m.L;
    assert.equal(stats.dark, 0);
    const good = new Map();
    for (let i = 0; i < WL * m.H; i++) {
      const p = m.pal[m.vox[i]];
      if (!p || !p.detail) continue;
      const kind = ['doorway line', 'window line', 'cove light', 'floor line', 'ceiling slot', 'lit edges', 'pillar line', 'Wall lantern', 'Hanging lantern', 'slim light bar', 'in a frame'].find(t => p.label.endsWith(t));
      assert.ok(kind, p.label);
      if (kind === 'in a frame') assert.equal(more.ceilStyle, 'slots');       // (a slot too short to run is a framed light instead)
      seen[kind] = (seen[kind] || 0) + 1;
      const q = i < o.vox.length ? o.pal[o.vox[i]] : null, under = [1, 2].map(n => m.vox[i - n * WL]);
      if (/lantern/.test(kind)) { assert.ok(!q, `${kind} in place of ${q && q.label}`); assert.ok((!under[0] || kind === 'Hanging lantern' && m.pal[under[0]].label === kind) && !under[1], `${kind} below head height`); }
      else assert.ok(q, `${p.label} where nothing stood`);
      if (good.has(p)) continue;
      good.set(p, 1);
      for (const [j, d] of p.detail.entries()) {
        assert.ok(d.box.every((v, n) => v >= 0 && v <= 16) && [0, 1, 2].every(n => d.box[n] < d.box[n + 3]), JSON.stringify(d.box));
        for (const e of p.detail.slice(j + 1)) assert.ok(!overlap(d.box, e.box));
      }
      const all = f => { for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) assert.ok(f(a, b), `${p.label} at ${a} ${b}`); };
      if (kind === 'floor line' || kind === 'ceiling slot' || kind === 'in a frame') all((a, b) => boxAt(p, a, 15, b));       // level on top
      if (/line|cove|bar/.test(kind)) for (let y = 0; y < 16; y++) for (let a = 4; a < 12; a++) for (let b = 4; b < 12; b++) assert.ok(boxAt(p, a, y, b));   // a solid core
      if (kind === 'lit edges') { all((a, b) => boxAt(p, a, 7, b)); let n = 0; all((a, b) => { if (boxAt(p, a, 15, b)) n++; return true; }); assert.equal(n, 128); }   // the shape of a stair
    }
  });
  for (const t of ['doorway line', 'window line', 'cove light', 'floor line', 'ceiling slot', 'lit edges', 'Wall lantern']) assert.ok(seen[t] > 5, `${t}: ${seen[t]}`);
  // the kinds random bases may not have: free-standing pillars, and corridors high enough to hang a lantern in
  const count = (S, re) => { const { model: m } = compute({ ...DEFAULT(), palette: { ...presets(cat)['Stone keep'] }, preset: 'Stone keep', width: 48, length: 48, floors: 2, rooms: 4, ...ADDED, ...S }, cat); return details(m).filter(([p]) => re.test(p.label)).reduce((n, [, v]) => n + m.counts[v], 0); };
  assert.ok(count({ style: 'tomb' }, /pillar line/) > 5); assert.ok(count({ style: 'grid', corrH: 5 }, /Hanging lantern/) > 2);
  assert.equal(count({ style: 'grid', noLights: true }, /lantern/), 0);
});

test('fine detail: the added lights are mirrored on a base mirrored both ways', () => {
  const S = { ...DEFAULT(), style: 'ring', width: 65, length: 57, symmetric: true, ...ADDED, ceilStyle: 'slots', chamfer: false };
  S.palette = { ...presets(cat)[S.preset] };
  const { W, L, H, vox, pal } = compute(S, cat).model, stairs = /lit edges/;       // (the stairs themselves stand on one side)
  const cut = new Map(), cutOf = v => { if (!cut.has(v)) { const p = pal[v]; cut.set(v, !p || !p.detail || stairs.test(p.label) ? ['', '', ''] : [(x, y, z) => [x, y, z], (x, y, z) => [15 - x, y, z], (x, y, z) => [x, y, 15 - z]].map(f => { let s = ''; for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) s += boxAt(p, ...f(x, y, z)) ? 1 : 0; return s; })); } return cut.get(v); };
  const open = i => !vox[i] || !stairs.test(pal[vox[i]].label);
  let n = 0, off = 0;
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = x + W * (z + L * y), a = W - 1 - x + W * (z + L * y), b = x + W * (L - 1 - z + L * y), c = cutOf(vox[i]);
    if (c[0]) n++;
    if (open(a) && c[0] !== cutOf(vox[a])[1] || open(b) && c[0] !== cutOf(vox[b])[2]) off++;
  }
  // (nor is the opening over them, or what the railings round it leave out)
  assert.ok(n > 300); assert.ok(off <= n * 0.02, `${off} of ${n}`);
});

test('fine detail: a plan saved with a limit in blocks gets the one in tiles that goes with it', () => {
  const of = detailLimit => adoptSettings({ ...DEFAULT(), detailLimit }, cat).detailLimit;
  assert.deepEqual(['5000', '10000', '20000', '40000', '0', '250000'].map(of), ['100000', '250000', '500000', '1000000', '0', '250000']);
  assert.equal(of(DEFAULT().detailLimit), '500000');
});

test('fine detail: Amount and the tile limit leave out whole kinds of light, and full blocks stay where a line is left out', () => {
  const P = { fineDetail: 'tiles', trimStyle: 'thin', barStyle: 'thin', detailLimit: '0' }, lit = m => { let n = 0; for (const v of m.vox) if (v && m.pal[v].glow) n++; return n; };
  let less = 0;
  each({ ...P }, ({ model: all }, S, k) => {
    const [rooms, focal] = ['rooms', 'focal'].map(detailAmount => make(k, { ...P, detailAmount }));
    assert.ok(focal.model.details <= rooms.model.details && rooms.model.details <= all.details);
    assert.equal(focal.stats.dark, 0); assert.equal(rooms.stats.dark, 0);
    if (focal.model.details < all.details && lit(focal.model) > lit(all)) less++;
    const tiles = m => m.pal.reduce((n, p, i) => n + (p?.detail ? p.detail.length * m.counts[i] : 0), 0), limit = Math.max(1, tiles(all) >> 1), { model: m } = make(k, { ...P, detailLimit: String(limit) }), kinds = q => new Set(details(q).map(([p]) => p.label.replace(/^.* with (a )?|^.* in (a )?/, '')));
    assert.ok(tiles(m) <= limit, `${tiles(m)} of ${limit}`);
    assert.ok(m.warnings.some(w => /Fine detail went past/.test(w))); assert.ok(!all.warnings.some(w => /Fine detail went past/.test(w)));
    const [a, b] = [kinds(all), kinds(m)];
    assert.ok(b.size < a.size && [...b].every(t => a.has(t)));
    // a kind that is there is there in full
    const n = (q, t) => details(q).filter(([p]) => p.label.endsWith(t)).reduce((c, [, v]) => c + q.counts[v], 0);
    for (const t of ['slim light bar', 'doorway line']) if (b.has(t)) assert.equal(n(m, t), n(all, t), t);
  });
  assert.ok(less > 2, String(less));
});

test('fine detail: its settings have a tab of their own, and are hidden while it is off', () => {
  const tab = PANELS.find(s => s.key === 'tiles'), keys = tab.groups.flatMap(g => g.items).map(i => i.key).filter(Boolean);
  assert.equal(tab.label, 'Fine detail'); assert.equal(keys[0], 'fineDetail'); assert.ok(keys.includes('trimStyle') && keys.includes('lanterns') && keys.includes('detailLimit'));
  for (const s of PANELS) if (s !== tab) for (const g of s.groups) for (const i of g.items) assert.ok(!keys.includes(i.key), `${i.key} in ${s.key}`);
  const shown = q => { const h = formState({ ...DEFAULT(), ...q }).hidden; return keys.filter(k => !['fineDetail', 'arches', 'columns', 'carvedBand', 'grandFeature'].includes(k) && !h[k + 'F']); };   // (the carved shapes and the giga structures work without it)
  assert.deepEqual(shown({}), []);
  const on = shown({ fineDetail: 'tiles' });
  assert.ok(on.includes('openLines') && on.includes('lanterns') && !on.includes('coveLights'));   // (the default has ceiling chamfers)
  assert.ok(shown({ fineDetail: 'tiles', chamfer: false }).includes('coveLights')); assert.ok(!shown({ fineDetail: 'tiles', noLights: true }).includes('lanterns'));
});
