// Checks the planner's generator, block model, lighting and schematic export.
// Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, STYLES, FLOOR } from '../docs/js/layout.js';
import { build, computeLight, fixDarkSpots, lightStats } from '../docs/js/build.js';
import { schematicNBT, setblockCommands, GLOW_BLOCK } from '../docs/js/schematic.js';

const base = {
  width: 88, length: 88, rooms: 9, corridor: 4, door: 4, center: 'hub', entrances: ['N', 'S', 'E', 'W'], seed: 7,
  roomH: 14, hubH: 14, corrH: 14, doorH: 7, floorStyle: 'aisle', corridorEdges: 'light', windows: 'slots',
  courtyard: 'glass', lightSpacing: 5, floorLights: true, ceilingLights: true, wallBars: true, bands: true,
  courtWindows: true, courtLights: true, parapet: true,
};
const mk = (id, meta, extra = {}) => ({ id, meta, color: '888888', flags: 0, light: 0, ...extra });
const palette = {
  wall: mk('etfuturum:concrete', 0), base: mk('etfuturum:concrete', 7), pillar: mk('etfuturum:concrete', 7),
  skirting: mk('etfuturum:concrete', 7), accent: mk('etfuturum:concrete', 9), frame: mk('etfuturum:concrete', 15),
  floor: mk('etfuturum:concrete', 8), aisle: mk('chisel:laboratoryblock', 7), ceiling: mk('chisel:laboratoryblock', 5),
  light: mk('chisel:froglight', 0, { light: 15 }), bar: mk('chisel:neonite', 6, { glow: true }),
  glass: mk('ExtraUtilities:decorativeBlock2', 0, { flags: 1 }), window: mk('etfuturum:tinted_glass', 0, { flags: 1 }),
  subFloor: mk('etfuturum:concrete', 8), subWall: mk('etfuturum:concrete', 7), stairs: mk('minecraft:quartz_stairs', 0),
};

const cases = [];
for (const style of Object.keys(STYLES))
  for (const [w, l, n] of [[48, 48, 4], [88, 88, 9], [120, 80, 12]]) cases.push({ ...base, style, width: w, length: l, rooms: n });

for (const cfg of cases) {
  const name = `${cfg.style} ${cfg.width}x${cfg.length}, ${cfg.rooms} rooms`;
  test(`${name}: every room connected, no floor at light 7 or less`, () => {
    const lay = generate(cfg);
    assert.deepEqual(lay.unreachable, [], 'unreachable rooms');
    assert.ok(lay.entrances.length > 0, 'has an entrance');
    assert.ok(lay.type.includes(FLOOR));
    const m = build(lay, cfg, palette, []);
    computeLight(m);
    fixDarkSpots(m, lay, palette.light);
    const st = lightStats(m, lay);
    assert.ok(st.min >= 8, `darkest floor light ${st.min}`);
  });
}

for (const style of Object.keys(STYLES)) for (const basementH of [2, 4, 8]) {
  test(`${style} with a ${basementH}-high basement: stairs down, lit, main floor unchanged`, () => {
    const cfg = { ...base, style, basement: true, basementH };
    const lay = generate(cfg);
    const m = build(lay, cfg, palette, []);
    const F = basementH + 1;
    assert.equal(m.floorY, F);
    assert.deepEqual(m.warnings, []);
    // a two-wide flight with one step per layer, from the main floor down to the basement floor
    const st = m.pal.findIndex(p => p && p.fixed);
    assert.ok(st > 0, 'stairs placed');
    assert.ok(m.pal[st].meta >= 0 && m.pal[st].meta <= 3, 'stair faces a direction');
    const ys = new Map();
    for (let i = 0; i < m.vox.length; i++) if (m.vox[i] === st) { const y = Math.floor(i / (m.W * m.L)); ys.set(y, (ys.get(y) || 0) + 1); }
    assert.deepEqual([...ys.keys()].sort((a, b) => a - b), Array.from({ length: F }, (_, i) => i + 1));
    assert.ok([...ys.values()].every(n => n === 2));
    // the main floor is the same as without a basement, apart from the stair opening
    const flat = build(lay, { ...cfg, basement: false }, palette, []);
    let diff = 0;
    for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) {
      const a = m.pal[m.vox[x + m.W * (z + m.L * F)]], b = flat.pal[flat.vox[x + flat.W * z]];
      if ((a && a.id) !== (b && b.id) || (a && a.meta) !== (b && b.meta)) diff++;
    }
    assert.ok(diff <= 2 * F, `${diff} main-floor blocks changed`);
    computeLight(m);
    fixDarkSpots(m, lay, palette.light);
    const ls = lightStats(m, lay);
    assert.ok(ls.sub.n > 0 && ls.sub.min >= 8, `darkest basement light ${ls.sub.min}`);
    assert.ok(ls.min >= 8, `darkest floor light ${ls.min}`);
  });
}

test('generation is repeatable for a seed', () => {
  const a = generate({ ...base, style: 'grid' }), b = generate({ ...base, style: 'grid' });
  assert.deepEqual(Array.from(a.type), Array.from(b.type));
});

test('schematic export: sizes, ids and glowing tile entities', () => {
  const cfg = { ...base, style: 'cross' };
  const lay = generate(cfg);
  const m = build(lay, cfg, palette, []);
  const bytes = schematicNBT(m);
  const s = Buffer.from(bytes).toString('latin1');
  for (const k of ['Width', 'Height', 'Length', 'Blocks', 'Data', 'SchematicaMapping', 'TileEntities', GLOW_BLOCK, 'gcewing.shape'])
    assert.ok(s.includes(k), `missing ${k}`);
  const glow = m.pal.findIndex(p => p && p.glow);
  const nGlow = m.vox.reduce((n, v) => n + (v === glow), 0);
  assert.equal(s.split('gcewing.shape').length - 1, nGlow, 'one tile entity per glowing block');
  const cmds = setblockCommands(m, 0, 64, 0);
  assert.ok(cmds.length > 0 && cmds.every(c => /^setblock -?\d+ \d+ -?\d+ \S+ \d+ replace/.test(c)));
});

test('block catalogue is well formed', () => {
  const cat = JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url)));
  assert.ok(cat.blocks.length > 1000);
  for (const b of cat.blocks) assert.equal(b.length, cat.fields.length);
  for (const id of Object.values(palette).map(p => p.id))
    assert.ok(cat.blocks.some(b => b[0] === id), `${id} in catalogue`);
});
