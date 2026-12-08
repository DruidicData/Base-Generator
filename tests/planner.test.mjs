// Checks the planner's generator, block model, lighting and schematic export.
// Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, generateUpper, STYLES, FLOOR } from '../docs/js/layout.js';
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
  rail: mk('ExtraUtilities:decorativeBlock2', 0, { flags: 1 }),
};

// indoor places where a player could step off an edge and fall two or more blocks
// Every place a player can reach from the ground floor, walking (stepping or jumping up one block,
// dropping up to three) and climbing ladders. Returns a function (x, y, z) -> reachable.
function walk(m, lay) {
  const { W, L, H, vox, pal } = m;
  const lad = pal.findIndex(p => p && p.id === 'minecraft:ladder');
  const v = (x, y, z) => (x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H) ? 0 : vox[x + W * (z + L * y)];
  const open = (x, y, z) => { const b = v(x, y, z); return b === 0 || b === lad; };
  const stand = (x, y, z) => open(x, y, z) && open(x, y + 1, z) && (v(x, y, z) === lad || (v(x, y - 1, z) && v(x, y - 1, z) !== lad) || v(x, y - 1, z) === lad);
  const key = (x, y, z) => x + W * (z + L * y);
  const seen = new Uint8Array(W * L * H);
  const F = m.floorY | 0, q = [];
  const c0 = lay.sid.findIndex((s, i) => s >= 0 && lay.type[i] === FLOOR);
  q.push([c0 % W, F + 1, (c0 / W) | 0]); seen[key(...q[0])] = 1;
  while (q.length) {
    const [x, y, z] = q.pop();
    const next = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [1, 0, -1, -2, -3]) {
      if (dy === 1 && !open(x, y + 2, z)) continue;              // room to jump
      if (dy < 0 && !(open(x + dx, y, z + dz) && open(x + dx, y + 1, z + dz))) continue;
      next.push([x + dx, y + dy, z + dz]);
    }
    if (v(x, y, z) === lad || v(x, y - 1, z) === lad) next.push([x, y + 1, z], [x, y - 1, z]);
    for (const n of next) if (n[1] > 0 && n[1] < H - 1 && stand(...n) && !seen[key(...n)]) { seen[key(...n)] = 1; q.push(n); }
  }
  return (x, y, z) => !!seen[key(x, y, z)];
}

function fallHazards(m, lay) {
  const { W, L, H, vox } = m;
  const v = (x, y, z) => (x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H) ? 0 : vox[x + W * (z + L * y)];
  const lays = m.storeys.map(st => st.lay || lay);
  const inside = (x, z) => x >= 0 && z >= 0 && x < W && z < L && lays.some(l => l.type[x + z * W] === FLOOR);
  const roofed = (x, y, z) => { for (let yy = y; yy < H; yy++) if (v(x, yy, z)) return true; return false; };
  const rail = m.pal.findIndex(p => p && p.id === palette.rail.id);   // you don't stand on railings
  const out = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (!inside(x, z)) continue;
    for (let y = 0; y < H - 2; y++) {
      if (!v(x, y, z) || v(x, y, z) === rail || v(x, y + 1, z) || v(x, y + 2, z) || !roofed(x, y + 3, z)) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!inside(nx, nz)) continue;
        if (!v(nx, y + 1, nz) && !v(nx, y, nz) && !v(nx, y - 1, nz)) out.push([x, y, z, nx, nz]);
      }
    }
  }
  return out;
}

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

for (const style of Object.keys(STYLES)) for (const [floors, basement] of [[2, false], [3, true], [4, false]]) {
  test(`${style}, ${floors} floors${basement ? ' and a basement' : ''}: railed stairs join every floor`, () => {
    const cfg = { ...base, style, floors, storeyH: 6, basement, basementH: 4 };
    const lay = generate(cfg);
    const m = build(lay, cfg, palette, []);
    assert.deepEqual(m.warnings, []);
    assert.equal(m.storeys.length, floors);
    const F = basement ? 5 : 0;
    m.storeys.forEach((st, k) => assert.equal(st.y, F + k * 7));
    // one two-wide flight per pair of floors (and one to the basement), a step on every layer
    const st = m.pal.findIndex(p => p && p.fixed);
    const perLayer = new Map();
    for (let i = 0; i < m.vox.length; i++) if (m.vox[i] === st) { const y = Math.floor(i / (m.W * m.L)); perLayer.set(y, (perLayer.get(y) || 0) + 1); }
    const top = m.storeys[floors - 1].y;
    for (let y = 1; y <= top; y++) {
      const flights = (basement && y <= F ? 1 : 0) + (y > F ? 1 : 0);
      assert.equal(perLayer.get(y) || 0, 2 * flights, `stairs on layer ${y}`);
    }
    // outside doors only on the ground floor
    const [ex, ez] = lay.entrances[0].cells[0];
    assert.equal(m.vox[ex + m.W * (ez + m.L * (F + 1))], 0, 'ground floor entrance open');
    assert.notEqual(m.vox[ex + m.W * (ez + m.L * (m.storeys[1].y + 1))], 0, 'upper floor entrance walled');
    assert.deepEqual(fallHazards(m, lay).slice(0, 5), [], 'no unguarded drops');
    computeLight(m);
    fixDarkSpots(m, lay, palette.light);
    assert.ok(lightStats(m, lay).min >= 8);
  });
}

for (const [s0, s1, s2] of [['cross', 'grid', 'spine'], ['grid', 'cross', 'ring'], ['ring', 'spine', 'grid'], ['spine', 'ring', 'cross']]) for (const basement of [false, true]) {
  test(`own plan per floor: ${s0}, ${s1}, ${s2}${basement ? ', basement' : ''}: every room on every floor can be walked to`, () => {
    const cfg = { ...base, style: s0, storeyH: 6, basement, basementH: 4 };
    const lays = [generate(cfg)];
    lays.push(generateUpper({ ...cfg, style: s1, rooms: 7, seed: 21 }, lays[0]));
    lays.push(generateUpper({ ...cfg, style: s2, rooms: 5, seed: 33 }, lays[1]));
    const m = build(lays, cfg, palette, []);
    assert.ok(!m.warnings.some(w => /could not be joined|no way into/i.test(w)), m.warnings.join(' '));
    lays.forEach((l, k) => assert.deepEqual(l.unreachable, [], `floor ${k + 1} rooms connected`));
    // upper floors stay inside the floor below
    for (let k = 1; k < lays.length; k++) for (let i = 0; i < m.W * m.L; i++)
      if (lays[k].type[i] !== 0 && lays[k].type[i] !== 4) assert.ok([1, 2, 3].includes(lays[k - 1].type[i]), `floor ${k + 1} overhangs at ${i}`);
    const can = walk(m, lays[0]);
    m.storeys.forEach((st, k) => {
      for (const sp of st.lay.spaces) {
        if (!sp.area) continue;
        let ok = false;
        for (let i = 0; i < m.W * m.L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % m.W, st.y + 1, (i / m.W) | 0)) ok = true;
        assert.ok(ok, `${sp.name} on floor ${k + 1} can be reached`);
      }
    });
    if (basement) { let ok = false; for (let i = 0; i < m.W * m.L && !ok; i++) if (m.sub[i] && can(i % m.W, 1, (i / m.W) | 0)) ok = true; assert.ok(ok, 'basement reached'); }
    assert.deepEqual(fallHazards(m, lays[0]).slice(0, 5), [], 'no unguarded drops');
    computeLight(m);
    fixDarkSpots(m, lays[0], palette.light);
    assert.ok(lightStats(m, lays[0]).min >= 8);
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
