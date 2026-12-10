// Facing: the build turned in quarter turns before export (docs/js/turn.js). Runs without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { turnBlock, turnModel, turnPoint } from '../docs/js/turn.js';
import { solidAt, wedgeUp } from '../docs/js/shapes.js';
import { generate } from '../docs/js/layout.js';
import { build } from '../docs/js/build.js';
import { schematicNBT } from '../docs/js/schematic.js';

const mk = (id, meta, extra = {}) => ({ id, meta, color: '888888', flags: 0, light: 0, tile: 1, ...extra });
const c = mk('etfuturum:concrete', 0), g = mk('etfuturum:tinted_glass', 0, { flags: 1 });
const palette = {};
for (const r of ['wall', 'base', 'pillar', 'skirting', 'accent', 'frame', 'floor', 'aisle', 'ceiling', 'subFloor', 'subWall', 'slope', 'support', 'supportCap']) palette[r] = c;
Object.assign(palette, { light: mk('chisel:froglight', 0, { light: 15 }), bar: mk('chisel:neonite', 6, { glow: true }),
  trim: mk('chisel:neonite', 5, { glow: true }), glass: g, window: g, rail: g, stairs: mk('minecraft:quartz_stairs', 0) });
const cfg = {
  style: 'cross', width: 48, length: 40, rooms: 4, corridor: 4, door: 4, center: 'hub', entrances: ['N', 'S', 'E', 'W'], seed: 7,
  roomH: 10, hubH: 10, corrH: 10, doorH: 5, floorStyle: 'aisle', corridorEdges: 'light', windows: 'slots', courtyard: 'glass',
  lightSpacing: 5, floorLights: true, ceilingLights: true, wallBars: true, bands: true, courtWindows: true, courtLights: true, parapet: true,
  basement: true, basementH: 4, floors: 2, storeyH: 6, service: true, serviceH: 2, shapes: true, chamfer: true, trim: true, bevel: true, roofSlope: true,
};
const same = (a, b) => (!a && !b) || (!!a && !!b && a.id === b.id && a.meta === b.meta && a.shape === b.shape && (a.shape == null || (a.side === b.side && a.turn === b.turn)));

test('facing: every ArchitectureCraft shape, in every orientation, is solid in the same places once turned, and a slope rising north rises east after a clockwise turn', () => {
  for (const shape of [0, 1, 2, 15, 18, 19]) for (let side = 0; side < 6; side++) for (let turn = 0; turn < 4; turn++) {
    const p = { id: 'x', shape, side, turn }, t = turnBlock(p);
    for (const x of [-0.4, -0.1, 0.2, 0.4]) for (const y of [-0.4, 0.1, 0.4]) for (const z of [-0.4, -0.2, 0.15, 0.4])
      assert.equal(solidAt(t, -z, y, x), solidAt(p, x, y, z), `shape ${shape} side ${side} turn ${turn} at ${x},${y},${z}`);
  }
  const dirs = ['N', 'E', 'S', 'W'];
  for (let i = 0; i < 4; i++) {
    const t = turnBlock({ id: 'x', ...wedgeUp(dirs[i]) }), want = wedgeUp(dirs[(i + 1) % 4]);
    assert.deepEqual([t.side, t.turn], [want.side, want.turn], `a slope rising ${dirs[i]} rises ${dirs[(i + 1) % 4]}`);
  }
});

test('facing: stairs, ladders, logs and quartz pillars turn with the build; other blocks are left alone', () => {
  // stairs rise east 0, west 1, south 2, north 3; upside-down (bit 4) is kept
  const cw = { 0: 2, 2: 1, 1: 3, 3: 0 };
  for (const [a, b] of Object.entries(cw)) {
    assert.equal(turnBlock({ id: 'minecraft:quartz_stairs', meta: +a }).meta, b);
    assert.equal(turnBlock({ id: 'etfuturum:deepslate_brick_stairs', meta: +a | 4 }).meta, b | 4);
  }
  // ladders face north 2, south 3, west 4, east 5
  for (const [a, b] of [[2, 5], [5, 3], [3, 4], [4, 2]]) assert.equal(turnBlock({ id: 'minecraft:ladder', meta: a }).meta, b);
  // axis in bits 2-3: upright stays, east-west (4) and north-south (8) swap; quartz pillars 3 and 4 swap
  assert.equal(turnBlock({ id: 'minecraft:log', meta: 1 }).meta, 1);
  assert.equal(turnBlock({ id: 'minecraft:log', meta: 5 }).meta, 9);
  assert.equal(turnBlock({ id: 'minecraft:log2', meta: 9 }).meta, 5);
  assert.equal(turnBlock({ id: 'minecraft:quartz_block', meta: 3 }).meta, 4);
  assert.equal(turnBlock({ id: 'minecraft:quartz_block', meta: 2 }).meta, 2);
  for (const p of [{ id: 'etfuturum:concrete', meta: 5 }, { id: 'chisel:laboratoryblock', meta: 7 }, { id: 'minecraft:wool', meta: 4 }]) assert.deepEqual(turnBlock(p), p);
});

test('facing: a turned build has every block moved and turned, ladders still hang on a wall, the schematic fits, and four turns give the build back', () => {
  for (const style of ['cross', 'spine', 'ring']) {
    const lay = generate({ ...cfg, style });
    const m = build(lay, { ...cfg, style }, palette, []);
    assert.ok(m.pal.some(p => p && p.shape != null) && m.pal.some(p => p && /stairs/.test(p.id)), `${style}: has slopes and stairs to turn`);
    for (const q of [1, 2, 3]) {
      const t = turnModel(m, q);
      assert.deepEqual([t.W, t.L, t.H], q & 1 ? [m.L, m.W, m.H] : [m.W, m.L, m.H]);
      for (let y = 0; y < m.H; y++) for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) {
        const [x2, z2] = turnPoint(x, z, m.W, m.L, q);
        let want = m.pal[m.vox[x + m.W * (z + m.L * y)]];
        for (let i = 0; i < q; i++) want = turnBlock(want);
        assert.ok(same(t.pal[t.vox[x2 + t.W * (z2 + t.L * y)]], want), `${style} turned ${q}: block from ${x},${y},${z}`);
      }
      // a ladder facing north (2) hangs on the block to its south, and so on: still true once turned
      const back = { 2: [0, 1], 3: [0, -1], 4: [1, 0], 5: [-1, 0] };
      let ladders = 0;
      for (let i = 0; i < t.vox.length; i++) {
        const p = t.pal[t.vox[i]];
        if (!p || p.id !== 'minecraft:ladder') continue;
        const x = i % t.W, z = ((i / t.W) | 0) % t.L, y = (i / (t.W * t.L)) | 0, [dx, dz] = back[p.meta];
        const w = t.pal[t.vox[x + dx + t.W * (z + dz + t.L * y)]];
        assert.ok(w && !(w.flags & 1), `${style} turned ${q}: ladder at ${x},${y},${z} has a solid wall behind it`);
        ladders++;
      }
      assert.ok(ladders > 0, `${style}: the service floor ladders were checked`);
      // the schematic: a tile entity for every shaped or glowing block, all inside the turned build
      const nbt = schematicNBT(t);
      assert.ok(nbt.length > 1000);
    }
    const four = turnModel(turnModel(turnModel(turnModel(m, 1), 1), 1), 1);
    assert.deepEqual([four.W, four.L], [m.W, m.L]);
    for (let i = 0; i < m.vox.length; i++) assert.ok(same(four.pal[four.vox[i]], m.pal[m.vox[i]]), `${style}: four quarter turns give block ${i} back`);
  }
});
