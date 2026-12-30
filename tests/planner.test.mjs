// Checks the planner's generator, block model, lighting and schematic export.
// Run with: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generate, generateUpper, padLay, atriumVoid, usable, symAxes, STYLES, GROUND, FLOOR, VOID, OUT, COURT, WALL, DOOR } from '../docs/js/layout.js';
import { solidAt, SHAPE, wedgeVertical } from '../docs/js/shapes.js';
import { build, computeLight, fixDarkSpots, lightStats, GROUND_GRID } from '../docs/js/build.js';
import { FLOOR_DESIGNS, designAt, axes as fAxes, isSlot as fSlot, lines as fLines, designFor, PADS, STAGE_PAD, padFor, WALK, EDGE } from '../docs/js/floors.js';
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
  slope: mk('etfuturum:concrete', 7), trim: mk('chisel:neonite', 5, { glow: true }), support: mk('etfuturum:concrete', 15),
  supportCap: mk('chisel:laboratoryblock', 11),
};
const isSup = p => !!p && p.id === palette.support.id && p.meta === palette.support.meta;

// indoor places where a player could step off an edge and fall two or more blocks
// Every place a player can reach from the ground floor, walking (stepping or jumping up one block,
// dropping up to three) and climbing ladders. Returns a function (x, y, z) -> reachable.
function walk(m, lay) {
  const { W, L, H, vox, pal } = m;
  const ladders = new Set(pal.flatMap((p, i) => p && p.id === 'minecraft:ladder' ? [i] : []));   // every facing
  const isLad = b => ladders.has(b);
  const v = (x, y, z) => (x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H) ? 0 : vox[x + W * (z + L * y)];
  const open = (x, y, z) => { const b = v(x, y, z); return b === 0 || isLad(b); };
  const stand = (x, y, z) => open(x, y, z) && open(x, y + 1, z) && (isLad(v(x, y, z)) || (v(x, y - 1, z) && !isLad(v(x, y - 1, z))) || isLad(v(x, y - 1, z)));
  const key = (x, y, z) => x + W * (z + L * y);
  const seen = new Uint8Array(W * L * H);
  const F = m.floorY | 0, q = [];
  // start on the first floor cell a player can stand in (a round room's corners are built solid)
  const c0 = lay.sid.findIndex((s, i) => s >= 0 && lay.type[i] === FLOOR && stand(i % W, F + 1, (i / W) | 0));
  q.push([c0 % W, F + 1, (c0 / W) | 0]); seen[key(...q[0])] = 1;
  while (q.length) {
    const [x, y, z] = q.pop();
    const next = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [1, 0, -1, -2, -3]) {
      if (dy === 1 && !open(x, y + 2, z)) continue;              // room to jump
      if (dy < 0 && !(open(x + dx, y, z + dz) && open(x + dx, y + 1, z + dz))) continue;
      next.push([x + dx, y + dy, z + dz]);
    }
    if (isLad(v(x, y, z)) || isLad(v(x, y - 1, z))) next.push([x, y + 1, z], [x, y - 1, z]);
    for (const n of next) if (n[1] > 0 && n[1] < H - 1 && stand(...n) && !seen[key(...n)]) { seen[key(...n)] = 1; q.push(n); }
  }
  return (x, y, z) => !!seen[key(x, y, z)];
}

// (only where a player can get to: walls around a glazed courtyard are not a hazard)
function fallHazards(m, lay) {
  const { W, L, H, vox } = m;
  const can = walk(m, lay);
  const v = (x, y, z) => (x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H) ? 0 : vox[x + W * (z + L * y)];
  const lays = m.storeys.map(st => st.lay || lay);
  const inside = (x, z) => x >= 0 && z >= 0 && x < W && z < L && lays.some(l => l.type[x + z * W] === FLOOR);
  const roofed = (x, y, z) => { for (let yy = y; yy < H; yy++) if (v(x, yy, z)) return true; return false; };
  const rail = m.pal.findIndex(p => p && p.id === palette.rail.id);   // you don't stand on railings
  const out = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (!inside(x, z)) continue;
    for (let y = 0; y < H - 2; y++) {
      if (!v(x, y, z) || v(x, y, z) === rail || v(x, y + 1, z) || v(x, y + 2, z) || !roofed(x, y + 3, z) || !can(x, y + 1, z)) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (!inside(nx, nz)) continue;
        if (y <= (m.floorY | 0) && m.storeys[0].lay.type[nx + nz * W] === OUT) continue;   // outdoors at ground level: the terrain (under an overhang too)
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
    const st = m.pal.findIndex(p => p && /stairs/.test(p.id));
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
    const isStair = m.pal.map(p => !!p && /stairs/.test(p.id));
    const perLayer = new Map();
    for (let i = 0; i < m.vox.length; i++) if (isStair[m.vox[i]]) { const y = Math.floor(i / (m.W * m.L)); perLayer.set(y, (perLayer.get(y) || 0) + 1); }
    const top = m.storeys[floors - 1].y;
    // (a district's buildings each have their own stairs: straight flights, or spirals with a step on
    // every layer between two floors)
    // (wizard towers use spirals too, one step a layer)
    const many = !!STYLES[style].district || !!STYLES[style].spiral, floorYs = new Set(m.storeys.map(s => s.y));
    for (let y = 1; y <= top; y++) {
      const flights = (basement && y <= F ? 1 : 0) + (y > F ? 1 : 0), got = perLayer.get(y) || 0;
      if (many && y > F) { if (!floorYs.has(y)) assert.ok(got >= 1, `stairs on layer ${y}: ${got}`); }
      else assert.equal(got, 2 * flights, `stairs on layer ${y}`);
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

// floors with an atrium and (optionally) overhangs, built the way the app does it
function stack(style, upStyle, floors, { atrium = floors, overhang = 0, basement = false, seed = 7 } = {}) {
  const cfg = { ...base, style, seed, floors, storeyH: 6, basement, basementH: 4, atrium, overhang };
  const lays = [padLay(generate(cfg), overhang)];
  const well = atriumVoid(lays[0]);
  for (let k = 1; k < floors; k++)
    lays.push(generateUpper({ ...cfg, style: upStyle, rooms: Math.max(3, 9 - 2 * k), seed: seed + 1000 * k }, lays[k - 1], 12,
      { ground: lays[0], overhang, atrium: well && k < atrium ? well.void : null }));
  return { cfg, lays, well, m: build(lays, cfg, palette, []) };
}

for (const [s0, s1] of [['cross', 'grid'], ['grid', 'spine'], ['spine', 'ring'], ['ring', 'cross']]) {
  test(`atrium through 3 floors (${s0}, then ${s1}): open well, railed galleries, reachable and lit`, () => {
    const { lays, well, m } = stack(s0, s1, 3, { basement: s0 === 'grid' });
    assert.ok(well, 'the ground floor has a well');
    assert.ok(!m.warnings.some(w => /could not be joined|no way into/i.test(w)), m.warnings.join(' '));
    const cells = [...well.void.keys()].filter(i => well.void[i]);
    for (const k of [1, 2]) assert.ok(cells.every(i => lays[k].type[i] === VOID), `well open on floor ${k + 1}`);
    // open air from the ground floor to a skylight at the top
    const { W, L } = m, top = m.storeys[2];
    const mid = cells[Math.floor(cells.length / 2)], x = mid % W, z = (mid / W) | 0;
    let y = m.storeys[0].y + 1;
    while (y < m.H && !m.vox[x + W * (z + L * y)]) y++;
    assert.ok(y > top.y, `well open up through floor 3 (blocked at ${y})`);
    assert.ok(m.pal[m.vox[x + W * (z + L * y)]].flags & 1, 'glass or light over the well');
    // every gallery cell beside the well has a railing
    for (const k of [1, 2]) {
      const st = m.storeys[k], l = lays[k];
      for (let i = 0; i < W * L; i++) {
        if (l.type[i] !== FLOOR) continue;
        const gx = i % W, gz = (i / W) | 0;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => l.type[gx + dx + (gz + dz) * W] === VOID))
          assert.ok(m.pal[m.vox[gx + W * (gz + L * (st.y + 1))]]?.id === palette.rail.id, `railing at ${gx},${gz} on floor ${k + 1}`);
      }
    }
    const can = walk(m, lays[0]);
    m.storeys.forEach((st, k) => {
      for (const sp of st.lay.spaces) {
        if (!sp.area) continue;
        let ok = false;
        for (let i = 0; i < W * L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)) ok = true;
        assert.ok(ok, `${sp.name} on floor ${k + 1} can be reached`);
      }
    });
    assert.deepEqual(fallHazards(m, lays[0]).slice(0, 5), [], 'no unguarded drops');
    computeLight(m);
    fixDarkSpots(m, lays[0], palette.light);
    assert.ok(lightStats(m, lays[0]).min >= 8);
  });
}

let cutPillars = 0;
const VERT = [['N', 'W'], ['N', 'E'], ['S', 'W'], ['S', 'E']].map(([a, b]) => wedgeVertical(a, b));
for (const style of ['cross', 'ring']) {
  test(`${style}: upper floors overhang by up to 3 and stand on pillars`, () => {
    const { lays, m } = stack(style, 'grid', 3, { atrium: 1, overhang: 3 });
    const { W, L } = m, built = t => t === FLOOR || t === 2 || t === 3;
    let over = 0;
    for (let k = 1; k < 3; k++) {
      const st = m.storeys[k], up = lays[k], lo = lays[k - 1];
      const pillarAt = new Uint8Array(W * L);
      for (let i = 0; i < W * L; i++) {
        const p = m.pal[m.vox[i % W + W * (((i / W) | 0) + L * (st.y - 1))]];
        if (isSup(p) && !built(lo.type[i])) pillarAt[i] = 1;
      }
      for (let i = 0; i < W * L; i++) {
        if (!built(up.type[i]) || built(lo.type[i]) || lo.type[i] === VOID) continue;
        over++;
        // never more than 3 past the ground floor
        let near = false;
        const x = i % W, z = (i / W) | 0;
        for (let dz = -3; dz <= 3 && !near; dz++) for (let dx = -3; dx <= 3; dx++) if (built(lays[0].type[x + dx + (z + dz) * W])) { near = true; break; }
        assert.ok(near, `floor ${k + 1} overhangs more than 3 at ${x},${z}`);
        // within 4 of a pillar or of the floor below
        let held = false;
        for (let dz = -4; dz <= 4 && !held; dz++) for (let dx = -4; dx <= 4; dx++) {
          const j = x + dx + (z + dz) * W;
          if (x + dx >= 0 && z + dz >= 0 && x + dx < W && z + dz < L && (pillarAt[j] || built(lo.type[j]))) { held = true; break; }
        }
        assert.ok(held, `unsupported overhang at ${x},${z} on floor ${k + 1}`);
      }
    }
    assert.ok(over > 0 && m.supports > 0, 'some overhang and pillars');
    assert.ok(!m.pal.some(p => p && p.shape === SHAPE.pillar), 'support pillars are full blocks, not round ArchitectureCraft pillars');
    // a pillar under a corner cut on the diagonal is cut the same way, all the way down
    for (let k = 1; k < 3; k++) for (let i = 0; i < W * L; i++) {
      const x = i % W, z = (i / W) | 0, st = m.storeys[k];
      const held = m.pal[m.vox[x + W * (z + L * st.y)]], below = m.pal[m.vox[x + W * (z + L * (st.y - 1))]];
      if (!isSup(below) || built(lays[k - 1].type[i]) || !held || held.shape !== SHAPE.roof || !VERT.some(w => w.side === held.side && w.turn === held.turn)) continue;
      for (let y = st.y - 1; y >= 0 && !built(lays[0].type[i]); y--) {
        const p = m.pal[m.vox[x + W * (z + L * y)]];
        if (!isSup(p)) break;
        assert.ok(p.shape === held.shape && p.side === held.side && p.turn === held.turn, `pillar at ${x},${y},${z} matches the cut corner above`);
      }
      cutPillars++;
    }
    // pillars reach the ground
    const sup = m.pal.findIndex(p => isSup(p) && p.shape == null);
    for (let i = 0; i < W * L; i++) {
      const x = i % W, z = (i / W) | 0;
      if (m.vox[x + W * (z + L * (m.storeys[1].y - 1))] === sup && !built(lays[0].type[i])) assert.equal(m.vox[x + W * z], sup, `pillar at ${x},${z} reaches the ground`);
    }
  });
}

test('pillars under cut outside corners carry the 45° cut down (seen in the overhang cases above)', () => {
  assert.ok(cutPillars > 0, 'some pillar stands under a cut corner');
});

for (const [style, floors, serviceH, basement, own] of [['cross', 3, 2, false, false], ['ring', 2, 3, true, false], ['grid', 3, 2, false, true], ['spine', 2, 4, false, false], ['pavilion', 3, 2, false, false]]) {
  test(`service floors (${style}, ${floors} floors, ${serviceH} high${basement ? ', basement' : ''}${own ? ', own plans' : ''}): sealed, lit, a hatch in, stairs through, the building's own wall outside`, () => {
    const cfg = { ...base, style, floors, storeyH: 6, service: true, serviceH, basement, basementH: 4 };
    const g = generate(cfg);
    const lays = [g];
    for (let k = 1; k < floors; k++) lays.push(own ? generateUpper({ ...cfg, style: 'ring', seed: 3 + k }, lays[k - 1]) : g);
    const m = build(lays, cfg, palette, []);
    assert.deepEqual(m.warnings, []);
    assert.equal(m.ladders.length, 0, 'stairs, not ladders, between floors');
    const F = basement ? 5 : 0;
    m.storeys.forEach((st, k) => assert.equal(st.y, F + k * (6 + 1 + serviceH + 1)));
    assert.equal(m.services.length, floors - 1);
    const { W, L, vox } = m;
    const v = (x, y, z) => vox[x + W * (z + L * y)];
    const can = walk(m, g);
    for (const sv of m.services) {
      assert.equal(sv.y, m.storeys[sv.k].y + 7);
      assert.equal(sv.h, serviceH);
      assert.ok(sv.hatch, 'a ladder up from the floor below');
      let n = 0, reach = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        if (!sv.walk[x + z * W]) continue;
        n++;
        assert.ok(v(x, sv.y, z), 'floor under the crawl space');
        for (let y = sv.y + 1; y <= sv.y + serviceH; y++) assert.equal(v(x, y, z), 0, 'clear crawl space');
        assert.ok(v(x, sv.y + serviceH + 1, z), 'the floor above closes it');
        // sealed: beside every crawl space cell is crawl space, solid, a rail or the hatch
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, nz = z + dz;
          assert.ok(sv.walk[nx + nz * W] || v(nx, sv.y + 1, nz) || (sv.hatch[0] === nx && sv.hatch[1] === nz) || v(nx, sv.y, nz), `open edge at ${nx},${sv.y + 1},${nz}`);
        }
        if (can(x, sv.y + 1, z)) reach++;
      }
      assert.ok(n > 500, 'a crawl space under most of the floor');
      // outside corners cut at 45° on the floors below and above are cut all the way between them: the
      // wall top of the floor below (the service floor's floor) and the service floor itself
      const P = m.pal, lo = m.storeys[sv.k].y + 3, hi = m.storeys[sv.k + 1].y + 3;
      let cut = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        const a = P[v(x, lo, z)], b = P[v(x, hi, z)];
        if (lays[sv.k].type[x + z * W] !== WALL) continue;      // outside walls, not the angled corners inside rooms
        if (!a || !b || a.shape !== SHAPE.roof || b.shape !== SHAPE.roof || a.side !== b.side || a.turn !== b.turn) continue;
        for (let y = m.storeys[sv.k].y + 1; y < m.storeys[sv.k + 1].y; y++) { const c = P[v(x, y, z)]; assert.ok(c && c.shape === a.shape && c.side === a.side && c.turn === a.turn, `corner slope at ${x},${y},${z}`); }
        cut++;
      }
      assert.ok(cut >= 4, 'outside corners cut through the service floor');
      // seen from outside, the service floor is the building's own wall: the wall block and corner pillars (or
      // the corner cuts), with no light bars, never the basement wall or lamps
      const same = (p, q) => p && q && p.id === q.id && p.meta === q.meta;
      let edge = 0, plain = 0;
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        const i = x + z * W, lo2 = lays[sv.k], up2 = lays[sv.k + 1];
        const outside = (nx, nz) => nx < 0 || nz < 0 || nx >= W || nz >= L || lo2.type[nx + nz * W] === OUT;
        if (lo2.type[i] !== WALL || up2.type[i] === OUT || ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => outside(x + dx, z + dz))) continue;
        for (let y = sv.y + 1; y <= sv.y + serviceH; y++) {
          const c = P[v(x, y, z)];
          assert.ok(c && !c.light && !c.glow && (c.shape != null || same(c, palette.wall) || same(c, palette.pillar)), `outside of the service floor at ${x},${y},${z}: ${c && c.id}:${c && c.meta}`);
          edge++; if (same(c, palette.wall)) plain++;
        }
      }
      assert.ok(edge > 0 && plain / edge > 0.6, `mostly the wall block outside (${plain} of ${edge})`);
      assert.ok(reach / n > 0.97, `crawl space reachable through the hatch (${reach} of ${n})`);
    }
    for (let k = 1; k < floors; k++) {
      const st = m.storeys[k], l = lays[k];
      let n = 0, r = 0;
      for (let i = 0; i < W * L; i++) if (l.type[i] === FLOOR && !v(i % W, st.y + 1, (i / W) | 0)) { n++; if (can(i % W, st.y + 1, (i / W) | 0)) r++; }
      assert.ok(r / n > 0.97, `floor ${k + 1} reachable (${r} of ${n})`);
    }
    assert.deepEqual(fallHazards(m, g).slice(0, 5), [], 'no unguarded drops');
    computeLight(m);
    assert.equal(lightStats(m, g).dark, 0, 'crawl spaces and floors lit without extra lights');
  });
}

test('upper-floor rooms are a usable size (a 4×4 square and 20 cells at least)', () => {
  let rooms = 0;
  // (a factory's floors come as one: tests/factory.test.mjs)
  const styles = Object.keys(STYLES).filter(k => !STYLES[k].factory);
  for (const style of styles) for (const up of styles) for (const seed of [7, 11]) {
    const { lays } = stack(style, up, 3, { seed, atrium: 3 });
    for (const l of lays.slice(1)) for (const s of l.spaces) {
      if (!s.area || s.kind === 'corridor') continue;
      rooms++;
      assert.ok(usable(l, s), `${style}/${up} seed ${seed}: ${s.name} (${s.area} cells) too small`);
    }
  }
  assert.ok(rooms > 50);
});

test('slopes: chamfers lean into the wall, corners and roof edges are ArchitectureCraft shapes', () => {
  const { m, lays: [lays0] } = stack('cross', 'grid', 2);
  const { W, L, H, vox, pal } = m;
  const shapes = pal.map(p => p && p.shape != null);
  assert.ok(pal.some(p => p && p.shape === SHAPE.roof && p.side === 1), 'ceiling chamfers');
  assert.ok(pal.some(p => p && p.shape === SHAPE.roofInner), 'inside-corner chamfers');
  assert.ok(pal.some(p => p && p.shape === SHAPE.roof && p.side >= 2), 'angled corners');
  assert.ok(pal.some(p => p && p.shape === SHAPE.roof && p.side === 0), 'roof edge slopes');
  let checked = 0;
  for (let y = 1; y < H; y++) for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
    const p = pal[vox[x + W * (z + L * y)]];
    if (!p || p.shape !== SHAPE.roof || p.side !== 1) continue;
    // a hanging chamfer: solid at the top on its thick side, open at the bottom away from it, and its
    // thick side against a wall (it may run into a second wall at its end, which hides that end)
    const thick = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dz]) => solidAt(p, dx * 0.45, -0.3, dz * 0.45) && !solidAt(p, -dx * 0.45, 0.3, -dz * 0.45));
    assert.equal(thick.length, 1, `chamfer at ${x},${y},${z} hangs from one side`);
    const [dx, dz] = thick[0], q = pal[vox[x + dx + W * (z + dz + L * y)]];
    assert.ok(q && q.shape == null, `chamfer at ${x},${y},${z} leans into a wall`);
    checked++;
  }
  assert.ok(checked > 50, `${checked} chamfers checked`);
  // roof-edge slopes replace the edge of the roof: level with the roof beside them, nothing on top,
  // and outside corners are cut all the way up
  let edges = 0;
  for (let y = 1; y < H - 1; y++) for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
    const p = pal[vox[x + W * (z + L * y)]];
    if (!p || p.shape !== SHAPE.roof || p.side !== 0) continue;
    edges++;
    assert.equal(vox[x + W * (z + L * (y + 1))], 0, `nothing on the roof-edge slope at ${x},${y},${z}`);
    const level = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => { const q = pal[vox[x + dx + W * (z + dz + L * y)]]; return q && q.shape == null; });
    assert.ok(level, `roof-edge slope at ${x},${y},${z} is level with the roof`);
  }
  assert.ok(edges > 50, `${edges} roof-edge slopes`);
  const g = lays0.type, out = (x, z) => x < 0 || z < 0 || x >= W || z >= L || g[x + z * W] === OUT;
  let corners = 0;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (g[x + z * W] !== 2 || !((out(x - 1, z) || out(x + 1, z)) && (out(x, z - 1) || out(x, z + 1)))) continue;
    corners++;
    for (const y of [1, 3]) { const p = pal[vox[x + W * (z + L * y)]]; assert.ok(p && p.shape === SHAPE.roof && p.side >= 2, `outside corner ${x},${z} cut at layer ${y}`); }
  }
  assert.ok(corners >= 4, `${corners} outside corners`);
  const nbt = Buffer.from(schematicNBT(m)).toString('latin1');
  assert.ok(nbt.includes('ArchitectureCraft:shape') && nbt.includes('side') && nbt.includes('turn'));
  // without shapes, none are placed
  const flat = build(stack('cross', 'grid', 2).lays, { ...base, floors: 2, storeyH: 6, shapes: false }, palette, []);
  assert.ok(!flat.pal.some(p => p && p.shape != null));
});

test('doorway width sets every doorway into a room or the core: one more in a short wall where it could not stand in the middle', () => {
  for (const style of Object.keys(STYLES)) for (const door of [1, 2, 3]) {
    const g = generate({ ...base, style, corridor: 6, door });
    assert.deepEqual(g.unreachable, []);
    for (const d of g.doors) {
      const kinds = [g.spaces[d.a].kind, g.spaces[d.b].kind];
      if (kinds.every(k => k === 'corridor')) continue;          // corridors meeting stay open full width
      assert.ok(d.cells.length <= door + 1, `${style}: ${g.spaces[d.a].name} to ${g.spaces[d.b].name} is ${d.cells.length} wide, set to ${door}`);
    }
  }
});

test('pavilions: separate blocks joined by hallways of the set length, open ground between', () => {
  for (const [w, l, n] of [[64, 64, 5], [96, 72, 9], [120, 120, 12]]) for (const hall of [2, 8, 15]) {
    const cfg = { ...base, style: 'pavilion', width: w, length: l, rooms: n, hall };
    const g = generate(cfg);
    assert.deepEqual(g.unreachable, [], `${w}x${l} hall ${hall}`);
    assert.equal(g.courts.length, 0, 'ground between the blocks opens to the outside');
    const rooms = g.spaces.filter(s => s.area > 0 && s.kind !== 'corridor');
    const halls = g.spaces.filter(s => s.area > 0 && s.name === 'Hallway');
    assert.ok(rooms.length >= 2, `${rooms.length} blocks`);
    assert.equal(halls.length, rooms.length - 1, 'a tree of hallways');
    for (const hw of halls) {
      // along its run it spans exactly the gap between two blocks' walls
      const b = hw.box, dx = b.x1 - b.x0 + 1, dz = b.z1 - b.z0 + 1;
      const t = (x, z) => g.type[x + z * g.W];
      const ew = t(b.x0 - 2, b.z0) === FLOOR && t(b.x1 + 2, b.z0) === FLOOR;
      assert.equal(ew ? dx : dz, hall, `hallway ${dx}x${dz}, set to ${hall}`);
    }
  }
  // stacked: every floor reuses the blocks, joined by stairs, lit
  const cfg = { ...base, style: 'pavilion', width: 96, length: 72, rooms: 9, hall: 8, storeyH: 6 };
  const lays = [generate(cfg)];
  for (let k = 1; k < 3; k++) lays.push(generateUpper(cfg, lays[k - 1]));
  const m = build(lays, cfg, palette, []);
  assert.ok(!m.warnings.some(w => /could not be joined|ladder/i.test(w)), m.warnings.join(' '));
  assert.deepEqual(fallHazards(m, lays[0]).slice(0, 5), []);
  // skybridges: glass side walls on every floor, glass (or lights) overhead on the top one
  const glassShare = model => {
    let glass = 0, all = 0, roof = 0, roofAll = 0;
    model.storeys.forEach((st, k) => st.lay.spaces.filter(sp => sp.bridge && sp.area).forEach(sp => {
      const b = sp.box, ew = st.lay.type[b.x0 - 2 + b.z0 * model.W] === FLOOR && st.lay.type[b.x1 + 2 + b.z0 * model.W] === FLOOR;
      const side = ew ? [[b.x0, b.z0 - 1], [b.x1, b.z1 + 1]] : [[b.x0 - 1, b.z0], [b.x1 + 1, b.z1]];
      for (const [x, z] of side) for (let y = st.y + 2; y < st.y + 5; y++) { all++; if (model.pal[model.vox[x + model.W * (z + model.L * y)]]?.id === palette.glass.id) glass++; }
      if (k === model.storeys.length - 1) for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
        roofAll++; let y = st.y + 1; while (y < model.H && !model.vox[x + model.W * (z + model.L * y)]) y++;
        const q = model.pal[model.vox[x + model.W * (z + model.L * y)]];
        if (q && q.shape == null && (q.id === palette.glass.id || q.light)) roof++;
      }
    }));
    return { glass: glass / all, roof: roof / roofAll };
  };
  const gs = glassShare(m);
  assert.equal(gs.glass, 1, 'bridge side walls are glass');
  assert.equal(gs.roof, 1, 'bridge roofs are glass');
  const solid = glassShare(build(lays, { ...cfg, skybridge: false }, palette, []));
  assert.ok(solid.glass === 0 && solid.roof < 0.5, 'switched off: solid walls and roof');
  computeLight(m); fixDarkSpots(m, lays[0], palette.light);
  assert.ok(lightStats(m, lays[0]).min >= 8);
});

for (const [w, l, n] of [[96, 72, 6], [110, 90, 9]]) test(`pavilions ${w}x${l}: upper-floor bridges float, every block has a door out and stairs up`, () => {
  const cfg = { ...base, style: 'pavilion', width: w, length: l, rooms: n, hall: 10, storeyH: 6 };
  const ground = generate({ ...cfg, noHalls: true }), full = generate(cfg);
  const lays = [ground, generateUpper(cfg, full), null];
  lays[2] = generateUpper(cfg, lays[1]);
  const m = build(lays, cfg, palette, []);
  assert.deepEqual(m.warnings, []);
  const blocks = ground.spaces.filter(s => s.area && s.kind !== 'corridor');
  assert.ok(!ground.spaces.some(s => s.area && s.bridge), 'no hallways on the ground floor');
  assert.deepEqual(ground.unreachable, []);
  for (const b of blocks) assert.ok(ground.entrances.some(e => e.space === b.id), `${b.name} has a door out`);
  // a flight from each block (two steps per layer each), one more for floor 2 to 3
  const st = m.pal.findIndex(p => p && /stairs/.test(p.id));
  const count = y => { let c = 0; for (let i = y * m.W * m.L; i < (y + 1) * m.W * m.L; i++) c += m.vox[i] === st; return c; };
  for (let y = 1; y <= 7; y++) assert.equal(count(y), 2 * blocks.length, `stairs on layer ${y}`);
  // nothing under a floating bridge
  const bridges = lays[1].spaces.filter(s => s.area && s.bridge);
  assert.equal(bridges.length, blocks.length - 1);
  for (const b of bridges) for (let z = b.box.z0; z <= b.box.z1; z++) for (let x = b.box.x0; x <= b.box.x1; x++)
    for (let y = 0; y < m.storeys[1].y; y++) assert.equal(m.vox[x + m.W * (z + m.L * y)], 0, `under the bridge at ${x},${y},${z}`);
  // every room on every floor can be walked to from one block
  const can = walk(m, ground);
  m.storeys.forEach((sto, k) => {
    for (const sp of sto.lay.spaces) {
      if (!sp.area) continue;
      let ok = false;
      for (let i = 0; i < m.W * m.L && !ok; i++) if (sto.lay.sid[i] === sp.id && sto.lay.type[i] === FLOOR && can(i % m.W, sto.y + 1, (i / m.W) | 0)) ok = true;
      assert.ok(ok, `${sp.name} on floor ${k + 1} can be reached`);
    }
  });
  assert.deepEqual(fallHazards(m, ground).slice(0, 5), []);
  computeLight(m); fixDarkSpots(m, ground, palette.light);
  assert.ok(lightStats(m, ground).min >= 8);
});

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
  const ac = m.pal.map(p => !!(p && (p.glow || p.shape != null)));
  const nAC = m.vox.reduce((n, v) => n + ac[v], 0);
  assert.equal(s.split('gcewing.shape').length - 1, nAC, 'one tile entity per glowing or shaped block');
  const cmds = setblockCommands(m, 0, 64, 0);
  assert.ok(cmds.length > 0 && cmds.every(c => /^setblock -?\d+ \d+ -?\d+ \S+ \d+ replace/.test(c)));
});

test('the page loads the current scripts (run npm run stamp after changing one)', async () => {
  const { stamped } = await import('../tools/stamp.mjs');
  const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.equal(stamped(html), html, 'docs/index.html has old script stamps');
});

test('block catalogue is well formed', () => {
  const cat = JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url)));
  assert.ok(cat.blocks.length > 1000);
  for (const b of cat.blocks) assert.equal(b.length, cat.fields.length);
  for (const id of Object.values(palette).map(p => p.id))
    assert.ok(cat.blocks.some(b => b[0] === id), `${id} in catalogue`);
});

// ---------------------------------------------------------------- randomizer
import { floorLays, hangFrom } from '../docs/js/plans.js';
import { problems, isSymmetric, isMirrored } from '../docs/js/check.js';
import { randomSettings } from '../docs/js/randomize.js';

const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// the app's compute(), without the retries for ladders
function candidate(S) {
  const { lays } = floorLays(S);
  const m = build(lays, S, palette, []);
  computeLight(m);
  fixDarkSpots(m, lays[0], palette.light);
  return { lays, m, list: problems(lays, m, lightStats(m, lays[0]), S.origin) };
}

test('randomizer: every pick stays in range, and the app finds a usable base within its 15 tries', () => {
  let passed = 0, total = 0;
  for (let run = 1; run <= 8; run++) {
    const rand = seeded(run * 7919);
    let found = null;
    for (let t = 0; t < 15 && !found; t++) {
      const r = randomSettings(rand, ['White lab', 'Neo lab']);
      assert.ok(r.door <= r.corridor && r.doorH < r.corrH && r.hubH >= r.roomH, 'doorways fit corridors, the core is no lower than rooms');
      assert.ok(r.atrium <= r.floors && r.entrances.length >= 2 && r.autoLight);
      const S = { ...base, ...r, origin: [0, 64, 0] };
      const c = candidate(S);
      total++;
      if (!c.list.length) { passed++; found = { S, ...c }; }
    }
    assert.ok(found, `run ${run}: no usable base in 15 tries`);
    // a base that passed: every room on every floor can be walked to, and nothing is dark
    const can = walk(found.m, found.lays[0]);
    const { m, lays } = found;
    lays.forEach((l, k) => {
      const y = m.storeys[k].y + 1;
      for (const s of l.spaces.filter(s => s.area > 0 && s.kind !== 'corridor')) {
        const cells = [];
        for (let i = 0; i < l.sid.length; i++) if (l.sid[i] === s.id && l.type[i] === FLOOR) cells.push(i);
        assert.ok(cells.some(i => can(i % m.W, y, (i / m.W) | 0)), `run ${run}: ${s.name} on floor ${k + 1} can be walked to`);
      }
    });
  }
  assert.ok(passed / total > 0.25, `most random settings should pass (${passed} of ${total})`);
});

test('randomizer picks a room shape per floor, kept when the room shape is locked; each floor is built with its own', () => {
  const rand = seeded(4242);
  let own = 0, differs = 0;
  for (let i = 0; i < 300; i++) {
    const r = randomSettings(rand, ['White lab'], { floors: 3, floorPlans: undefined });
    assert.equal(r.floorPlans.length, 2);
    for (const fp of r.floorPlans) if (fp.roomShape) { own++; if (fp.roomShape !== r.roomShape) differs++; }
    const locked = randomSettings(rand, ['White lab'], { floors: 3, roomShape: 'round' });
    assert.ok(locked.floorPlans.every(fp => !fp.roomShape), 'a locked room shape holds on every floor');
  }
  assert.ok(own > 150 && differs > 80, `floors get their own room shape (${own}, ${differs} unlike the ground floor)`);
  // ground floor rectangular, floor 2 circular, floor 3 following the ground floor; and the other way round
  const roundOn = l => l.spaces.filter(s => s.area > 0 && s.round).length;
  const S = { ...base, style: 'grid', floors: 3, storeyH: 6, roomShape: 'rect', floorPlans: [{ roomShape: 'round' }, {}] };
  const a = floorLays(S).lays;
  assert.equal(roundOn(a[0]), 0); assert.ok(roundOn(a[1]) > 0, 'floor 2 circular'); assert.equal(roundOn(a[2]), 0, 'floor 3 follows the ground floor');
  // (a floor over circular rooms has no whole rectangles left to round, so this stack stops at two floors)
  const b = floorLays({ ...S, floors: 2, roomShape: 'round', floorPlans: [{ roomShape: 'rect' }] }).lays;
  assert.ok(roundOn(b[0]) > 0); assert.equal(roundOn(b[1]), 0, 'floor 2 rectangular');
});

test('usability check catches bad bases: too many rooms for the footprint, and a build above the world', () => {
  // shrink one room to a 3-wide strip: too small to use
  const { lays, m } = candidate({ ...base, style: 'grid', floors: 1, origin: [0, 64, 0] });
  const l = lays[0], room = l.spaces.find(s => s.kind !== 'hub' && s.kind !== 'corridor' && s.area > 0);
  const cells = [...l.sid.keys()].filter(i => l.sid[i] === room.id && l.type[i] === FLOOR);
  const x0 = Math.min(...cells.map(i => i % l.W));
  for (const i of cells) if (i % l.W > x0 + 2) l.type[i] = OUT;
  assert.ok(problems(lays, m, null).some(p => p.includes(`${room.name} is too small`)), 'tiny room flagged');
  l.unreachable = [room.name];
  assert.ok(problems(lays, m, { dark: 3 }).some(p => /cannot be reached/.test(p)) && problems(lays, m, { dark: 3 }).some(p => /dark/.test(p)), 'unreachable and dark flagged');
  const high = { ...base, style: 'cross', floors: 1, origin: [0, 250, 0] };
  assert.ok(candidate(high).list.some(p => /world's height/.test(p)), 'build above Y 255 flagged');
  const ok = { ...base, style: 'cross', floors: 1, origin: [0, 64, 0] };
  assert.deepEqual(candidate(ok).list, [], 'the default base passes');
});

test('randomizer keeps locked settings, and fits the other picks around them', () => {
  const rand = seeded(424242);
  const fixed = { style: 'ring', width: 96, door: 6, hubH: 8, atrium: 3, preset: 'Neo lab', floorPlans: [], palette: { x: 1 } };
  for (let i = 0; i < 40; i++) {
    const r = randomSettings(rand, ['White lab', 'Neo lab', 'Dark industrial'], fixed);
    for (const [k, val] of Object.entries(fixed)) assert.deepEqual(r[k], val, `${k} stays locked`);
    assert.ok(r.corridor >= 6, 'corridors at least as wide as the locked doorway');
    assert.ok(r.roomH <= 8, 'rooms no taller than the locked core');
    assert.ok(r.floors >= 3, 'enough floors for the locked atrium');
  }
  // with a locked footprint and style the app still finds a usable base
  let found = false;
  for (let t = 0; t < 15 && !found; t++) found = !candidate({ ...base, ...randomSettings(rand, ['White lab'], { style: 'pavilion', width: 112, length: 96 }), origin: [0, 64, 0] }).list.length;
  assert.ok(found, 'usable base with locked footprint and style');
});

// ---------------------------------------------------------------- circular rooms
for (const style of ['cross', 'ring', 'spine', 'grid', 'pavilion']) {
  test(`circular rooms (${style}): round, reachable, domed where open above, and usable`, () => {
    const S = { ...base, style, roomShape: 'round', roundRoof: 'dome', floors: 1, origin: [0, 64, 0] };
    const { lays, m, list } = candidate(S);
    const l = lays[0];
    const round = l.spaces.filter(s => s.round && s.area > 0);
    assert.ok(round.length >= 2, 'several rooms are round');
    for (const s of round) {
      // the box corners are no longer floor, the middle still is
      const b = s.box, cell = (x, z) => l.type[x + z * l.W] === FLOOR && l.sid[x + z * l.W] === s.id;
      assert.ok(!cell(b.x0, b.z0) && !cell(b.x1, b.z1), `${s.name}: corners cut`);
      assert.ok(cell((b.x0 + b.x1) >> 1, (b.z0 + b.z1) >> 1), `${s.name}: middle is floor`);
      assert.ok(usable(l, s), `${s.name}: usable`);
    }
    assert.deepEqual(list, [], list.join('; '));
    // every floor cell of a domed room is roofed, and the dome rises above the walls
    const top = m.storeys[0];
    for (const s of round) {
      let highest = 0;
      for (let i = 0; i < l.sid.length; i++) {
        if (l.sid[i] !== s.id || l.type[i] !== FLOOR) continue;
        const x = i % m.W, z = (i / m.W) | 0;
        let y = top.y + 2;
        while (y < m.H && !m.vox[x + m.W * (z + m.L * y)]) y++;
        assert.ok(y < m.H, `${s.name}: roofed at ${x},${z}`);
        highest = Math.max(highest, y);
      }
      assert.ok(highest > top.y + S.roomH + 2, `${s.name}: domed`);
    }
    // the dome shell is closed: no open air in a dome column touches the sky through a gap beside it
    const sky = new Uint8Array(m.W * m.L * m.H);
    const q = [];
    for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) { const i = x + m.W * (z + m.L * (m.H - 1)); if (!m.vox[i]) { sky[i] = 1; q.push([x, m.H - 1, z]); } }
    while (q.length) {
      const [x, y, z] = q.pop();
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
        const nx = x + dx, ny = y + dy, nz = z + dz;
        if (nx < 0 || nz < 0 || ny < 0 || nx >= m.W || nz >= m.L || ny >= m.H) continue;
        const j = nx + m.W * (nz + m.L * ny);
        if (sky[j] || m.vox[j]) continue;
        // outside doorways let the sky in at floor level; only look above the walls
        if (ny <= top.y + S.roomH + 1 && l.type[nx + nz * m.W] !== OUT && l.type[nx + nz * m.W] !== COURT) continue;
        sky[j] = 1; q.push([nx, ny, nz]);
      }
    }
    for (const s of round) for (let i = 0; i < l.sid.length; i++) {
      if (l.sid[i] !== s.id || l.type[i] !== FLOOR) continue;
      const x = i % m.W, z = (i / m.W) | 0;
      assert.ok(!sky[x + m.W * (z + m.L * (top.y + S.roomH + 1))], `${s.name}: dome closed above ${x},${z}`);
    }
  });
}

test('circular rooms: flat roofs when asked, and under an upper floor; stairs still join the floors', () => {
  const flat = candidate({ ...base, style: 'cross', roomShape: 'round', roundRoof: 'flat', floors: 1, origin: [0, 64, 0] });
  assert.ok(flat.m.H <= 3 + base.roomH + 1 + 2, 'no dome rises above a flat roof');
  for (const style of ['cross', 'grid']) {
    const S = { ...base, style, roomShape: 'round', roundRoof: 'dome', floors: 2, storeyH: 6, origin: [0, 64, 0] };
    const { lays, m, list } = candidate(S);
    assert.deepEqual(list, [], `${style}: ${list.join('; ')}`);
    assert.ok(!m.ladders.length, 'stairs, not ladders');
    // a round ground-floor room under floor 2 keeps a flat ceiling at floor 2's level
    const l = lays[0], up = lays[1];
    const s = l.spaces.find(s => s.round && s.area && [...l.sid.keys()].some(i => l.sid[i] === s.id && up.type[i] !== OUT && up.type[i] !== COURT));
    if (s) {
      const i = [...l.sid.keys()].find(i => l.sid[i] === s.id && l.type[i] === FLOOR && up.type[i] === FLOOR);
      assert.ok(m.vox[i % m.W + m.W * (((i / m.W) | 0) + m.L * m.storeys[1].y)], 'covered round room has a flat ceiling');
    }
  }
});

test('roof edges never overhang: every shaped block stands only on solid parts of the block below it', () => {
  for (const style of ['cross', 'ring', 'grid', 'pavilion']) for (const roomShape of ['rect', 'round']) {
    const S = { ...base, style, roomShape, roundRoof: 'flat', floors: 1, shapes: true, roofSlope: true, chamfer: true, bevel: true, origin: [0, 64, 0] };
    const { lays, m } = candidate(S);
    const l = lays[0];
    const solid = (v, x, y, z) => { const p = m.pal[v]; return !!p && (p.shape == null || solidAt(p, x, y, z)); };
    const pts = [-0.4, -0.15, 0.15, 0.4];
    let checked = 0;
    for (let i = 0; i < l.type.length; i++) {
      if (l.type[i] !== WALL && l.type[i] !== DOOR) continue;
      const x = i % m.W, z = (i / m.W) | 0;
      for (let y = 1; y < m.H; y++) {
        const v = m.vox[x + m.W * (z + m.L * y)], below = m.vox[x + m.W * (z + m.L * (y - 1))];
        if (!v || m.pal[v].shape == null || !below) continue;
        checked++;
        for (const a of pts) for (const b of pts)
          if (solid(v, a, -0.45, b)) assert.ok(solid(below, a, 0.45, b), `${style}/${roomShape}: shaped block at ${x},${y},${z} overhangs the block below`);
      }
    }
    assert.ok(checked > 50, 'roof edges were checked');
  }
});

test('cut outside corners are capped with a bevelled corner piece that meets both edge slopes face to face', () => {
  const S = { ...base, style: 'cross', floors: 1, shapes: true, roofSlope: true, origin: [0, 64, 0] };
  const { lays, m } = candidate(S);
  const l = lays[0];
  const solid = (v, x, y, z) => { const p = m.pal[v]; return !!p && (p.shape == null || solidAt(p, x, y, z)); };
  let caps = 0;
  for (let i = 0; i < l.type.length; i++) {
    const x = i % m.W, z = (i / m.W) | 0;
    for (let y = 1; y < m.H; y++) {
      const v = m.vox[x + m.W * (z + m.L * y)];
      if (!v || m.pal[v].shape !== SHAPE.bevelOuter) continue;
      caps++;
      // on each side, the face shared with the neighbour matches it point for point (where the neighbour is a slope)
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= m.W || nz >= m.L) continue;
        const n = m.vox[nx + m.W * (nz + m.L * y)];
        if (!n || m.pal[n].shape !== SHAPE.roof) continue;
        for (const a of [-0.35, 0, 0.35]) for (const b of [-0.35, 0.1, 0.35]) {
          const [px, pz] = dx ? [0.49 * dx, a] : [a, 0.49 * dz];
          assert.equal(solid(v, px, b, pz), solid(n, px - dx * 0.98, b, pz - dz * 0.98), `cap at ${x},${y},${z} meets the slope beside it`);
        }
      }
    }
  }
  assert.ok(caps >= 4, `outside corners capped (${caps})`);
});

// ---------------------------------------------------------------- schematic read back
// a small NBT reader (uncompressed): {type, value}; compounds are plain objects of those
function readNBT(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let o = 0;
  const str = () => { const n = dv.getUint16(o); o += 2; const s = Buffer.from(buf.subarray(o, o + n)).toString('utf8'); o += n; return s; };
  const val = t => {
    switch (t) {
      case 1: return dv.getInt8(o++);
      case 2: { const v = dv.getInt16(o); o += 2; return v; }
      case 3: { const v = dv.getInt32(o); o += 4; return v; }
      case 7: { const n = dv.getInt32(o); o += 4; const v = buf.subarray(o, o + n); o += n; return v; }
      case 8: return str();
      case 9: { const et = dv.getInt8(o++), n = dv.getInt32(o); o += 4; return Array.from({ length: n }, () => ({ type: et, value: val(et) })); }
      case 10: { const c = {}; for (;;) { const ct = dv.getInt8(o++); if (!ct) return c; const k = str(); c[k] = { type: ct, value: val(ct) }; } }
      default: throw new Error(`NBT type ${t} not handled`);
    }
  };
  const t = dv.getInt8(o++); str();
  return val(t);
}

test('schematic works in Schematica and WorldEdit: both block mappings, shape tile entities as ArchitectureCraft saves them, paste offset', () => {
  for (const basement of [false, true]) {
    const S = { ...base, style: 'cross', floors: 1, basement, basementH: 4, shapes: true, roofSlope: true, origin: [0, 64, 0] };
    const { m } = candidate(S);
    const s = readNBT(schematicNBT(m));
    assert.equal(s.Materials.value, 'Alpha');
    // worldedit-gtnh SchematicReader reads BlockMapping (name -> short); Schematica reads SchematicaMapping
    assert.deepEqual(s.BlockMapping, s.SchematicaMapping);
    const ids = Object.values(s.BlockMapping.value);
    assert.ok(ids.length > 3 && ids.every(e => e.type === 2 && e.value >= 1 && e.value <= 255), 'local ids as shorts');
    assert.ok(Object.keys(s.BlockMapping.value).includes('ArchitectureCraft:shape'));
    // every id used in Blocks has a name
    const used = new Set(s.Blocks.value); used.delete(0);
    for (const id of used) assert.ok(ids.some(e => e.value === id), `block id ${id} is named`);
    // //paste: origin = -WEOffset; the main floor (layer floorY) lands on the block under the player's feet
    assert.deepEqual([s.WEOffsetX, s.WEOffsetY, s.WEOffsetZ].map(e => [e.type, e.value]), [[3, 0], [3, -(m.floorY + 1)], [3, 0]]);
    // shape tile entities carry the fields and types TileShape/TileArchitecture.writeToNBT write
    const tes = s.TileEntities.value.map(e => e.value).filter(t => t.id.value === 'gcewing.shape');
    assert.ok(tes.length > 20);
    for (const t of tes) {
      assert.equal(t.Shape.type, 3); assert.equal(t.BaseName.type, 8); assert.equal(t.BaseData.type, 3);
      if (t.side) assert.equal(t.side.type, 1);
      if (t.turn) assert.equal(t.turn.type, 1);
      for (const k of ['x', 'y', 'z']) assert.equal(t[k].type, 3);
    }
  }
});

test('shape geometry agrees with ArchitectureCraft\'s own models (generated acmodels.js)', async () => {
  const { MODELS } = await import('../docs/js/acmodels.js');
  for (const [id, m] of Object.entries(MODELS)) {
    // (the carved pieces are drawn from the models alone: carved.test.mjs; the overhangs and the hollow corner aren't convex)
    if (id >= 20 && id !== '33' && id !== '34' || [7, 8, 9, 14].includes(+id)) continue;
    // inside a convex mesh: behind every face plane, with normals pointing away from the centroid
    const pts = m.tris.flat(), c = [0, 1, 2].map(i => pts.reduce((a, q) => a + q[i], 0) / pts.length);
    const planes = m.tris.map(([a, b, d]) => {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const k = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
      if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] > k) { n = n.map(x => -x); return [n, -k]; }
      return [n, k];
    });
    const inMesh = (x, y, z) => planes.every(([n, k]) => n[0] * x + n[1] * y + n[2] * z < k);
    let checked = 0;
    for (let a = -0.45; a <= 0.45; a += 0.1) for (let b = -0.45; b <= 0.45; b += 0.1) for (let d = -0.45; d <= 0.45; d += 0.1) {
      const mesh = inMesh(a, b, d);
      // skip points within a hair of the surface, where a 24-sided cylinder and a true circle differ
      const near = { [SHAPE.pillar]: Math.hypot(a, d) - 0.375, [SHAPE.cylinder]: Math.hypot(a, d) - 0.5, [SHAPE.post]: Math.hypot(a, d) - 0.25, [SHAPE.pole]: Math.hypot(a, d) - 0.125, [SHAPE.halfCylinder]: Math.hypot(a, d - 0.5) - 0.5,
        [SHAPE.quarterCylinder]: Math.hypot(a + 0.5, d - 0.5) - 0.5, [SHAPE.roundOuter]: Math.hypot(a + 0.5, d - 0.5) - 1, [SHAPE.sphere]: Math.hypot(a, b, d) - 0.5, [SHAPE.hemisphere]: Math.hypot(a, b + 0.5, d) - 0.5 }[id];
      if (Math.abs(near) < 0.03) continue;
      assert.equal(solidAt({ shape: +id, side: 0, turn: 0 }, a, b, d), mesh, `${m.model} at ${a.toFixed(2)},${b.toFixed(2)},${d.toFixed(2)}`);
      checked++;
    }
    assert.ok(checked > 500);
  }
});

test('support pillars get a plinth, a capital and sloped flares, in the pillar cap block', () => {
  for (const shapes of [true, false]) {
    const cfg = { ...base, style: 'cross', seed: 7, floors: 3, storeyH: 6, atrium: 1, overhang: 3, shapes };
    const lays = [padLay(generate(cfg), 3)];
    for (let k = 1; k < 3; k++)
      lays.push(generateUpper({ ...cfg, style: 'grid', rooms: Math.max(3, 9 - 2 * k), seed: 7 + 1000 * k }, lays[k - 1], 12, { ground: lays[0], overhang: 3 }));
    const m = build(lays, cfg, palette, []);
    const { W, L, H } = m, at = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L ? null : m.pal[m.vox[x + W * (z + L * y)]];
    const isCap = p => !!p && p.id === palette.supportCap.id && p.meta === palette.supportCap.meta;
    let flat = 0, sloped = 0;
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const p = at(x, y, z);
      if (!isCap(p)) continue;
      if (p.shape == null) {
        flat++;
        let by = false;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (isSup(at(x + dx, y, z + dz))) by = true;
        assert.ok(by, `plinth or capital block at ${x},${y},${z} sits beside a pillar shaft`);
      } else {
        sloped++;
        assert.ok(shapes, 'no ArchitectureCraft flares when shapes are off');
        assert.ok(p.shape === SHAPE.roof || p.shape === SHAPE.roofOuter, `flare at ${x},${y},${z} is a slope`);
      }
    }
    assert.ok(flat > 0, 'pillars have plinths and capitals');
    if (shapes) assert.ok(sloped > 0, 'tall pillars flare with slopes');
  }
});

test('earth round the basement: dirt below the ground and grass at it outside the building, no air left there, and nothing else changed', () => {
  for (const style of ['spine', 'cross', 'town']) {
    const cfg = { ...base, style, width: 72, length: 56, rooms: 6, basement: true, basementH: 4 };
    const lay = generate(cfg);
    const off = build(lay, { ...cfg, groundFill: false }, palette, []), on = build(lay, { ...cfg, groundFill: true }, palette, []);
    const { W, L } = off, F = off.floorY, inside = i => [FLOOR, WALL, DOOR].includes(lay.type[i % (W * L)]);
    assert.equal(on.H, off.H);
    let added = 0;
    for (let i = 0; i < off.vox.length; i++) {
      const a = off.pal[off.vox[i]], b = on.pal[on.vox[i]], y = (i / (W * L)) | 0;
      if (a) { assert.ok(b && a.id === b.id && a.meta === b.meta && a.shape === b.shape, `${style}: block ${i} changed`); continue; }
      if (inside(i) || y > F) { assert.ok(!b, `${style}: air at ${i % W},${y},${((i / W) | 0) % L} inside the building or above the ground was filled`); continue; }
      assert.ok(b, `${style}: air left at ${i % W},${y},${((i / W) | 0) % L} round the basement`);
      assert.equal(b.id, y === F ? 'minecraft:grass' : 'minecraft:dirt', `${style}: ${y === F ? 'grass at' : 'dirt below'} the ground`);
      added++;
    }
    assert.ok(added > 0 && added === on.earth, `${style}: the model counts the earth it added`);
    // without a basement there is nothing below the ground, and the option adds nothing
    assert.equal(build(lay, { ...cfg, basement: false, groundFill: true }, palette, []).earth, 0);
  }
});

test('pillars: evenly spaced along each overhanging edge, mirrored wherever the floors mirror, no plinth half built', () => {
  // the reported plan: a mirrored spine base under a grid floor of round rooms that overhangs it by 6
  const S = { ...base, style: 'spine', width: 96, length: 64, rooms: 7, corridor: 6, door: 5, entrances: ['N', 'S', 'W'], seed: 20454,
    hall: 6, roomH: 9, hubH: 15, corrH: 9, doorH: 3, basement: true, basementH: 4, floors: 2, storeyH: 8, service: true, serviceH: 2,
    floorPlans: [{ own: true, style: 'grid', rooms: 4, seed: 66178, roomShape: 'mixed' }], symmetric: true, atrium: 2, overhang: 6,
    pillarSpacing: 7, roomShape: 'mixed', roundRoof: 'dome', shapes: true, chamfer: true, trim: true, bevel: true, roofSlope: true };
  const { lays } = floorLays(S);
  const m = build(lays, S, palette, []);
  const { W, L } = m, sp = m.pillarSpots.filter(p => p.k === 1), has = (x, z) => sp.some(p => p.x === x && p.z === z);
  assert.ok(sp.length > 20);
  // no plinth is left half built: each pillar has all 8 blocks of its plinth round its foot, or none
  // (pillars under the round rooms' cut corners move in to where a whole one fits, or stay plain)
  const isCap = p => !!p && p.id === palette.supportCap.id && p.meta === palette.supportCap.meta;
  const blk = (x, y, z) => m.pal[m.vox[x + W * (z + L * y)]];
  for (const p of sp) {
    let y = m.storeys[1].y - 1;
    while (y > 0 && blk(p.x, y - 1, p.z) && !isCap(blk(p.x - 1, y, p.z)) && !isCap(blk(p.x + 1, y, p.z))) y--;
    const n = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]].filter(([dx, dz]) => isCap(blk(p.x + dx, y, p.z + dz))).length;
    assert.ok(n === 0 || n === 8, `pillar at ${p.x},${p.z} has ${n} of its 8 plinth blocks`);
  }
  for (const p of sp) {
    assert.ok(has(W - 1 - p.x, p.z), `pillar at ${p.x},${p.z} has a twin across the east-west mirror line`);
    assert.ok(has(p.x, L - 1 - p.z), `pillar at ${p.x},${p.z} has a twin across the north-south mirror line`);
  }
  // the long west side (cut by a corridor opening, flanked by a pillar each side): every gap between
  // neighbouring pillars is within a block of their average, which is within a block of the spacing
  const west = sp.filter(p => p.x <= 6).map(p => p.z).sort((a, b) => a - b);
  const gaps = west.slice(1).map((z, i) => z - west[i]);
  assert.ok(gaps.length >= 5, `west side has ${west.length} pillars`);
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  assert.ok(gaps.every(g => Math.abs(g - mean) <= 1) && Math.abs(mean - 7) <= 1, `west side gaps ${gaps}`);
});

test('pillars stand at least half the spacing apart, and a base or capital is whole and wholly under the floor above, or absent', () => {
  const counts = [];
  for (const [style, gap] of [['cross', 5], ['cross', 8], ['cross', 12], ['ring', 8], ['spine', 6]]) {
    const cfg = { ...base, style, seed: 7, floors: 3, storeyH: 7, atrium: 1, overhang: 4, pillarSpacing: gap };
    const lays = [padLay(generate(cfg), 4)];
    for (let k = 1; k < 3; k++)
      lays.push(generateUpper({ ...cfg, style: 'grid', rooms: Math.max(3, 9 - 2 * k), seed: 7 + 1000 * k }, lays[k - 1], 12, { ground: lays[0], overhang: 4 }));
    const m = build(lays, cfg, palette, []);
    const { W, L } = m, built = t => t === FLOOR || t === 2 || t === 3;
    const at = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L ? null : m.pal[m.vox[x + W * (z + L * y)]];
    const isCap = p => !!p && p.id === palette.supportCap.id && p.meta === palette.supportCap.meta;
    let dressed = 0;
    for (let k = 1; k < 3; k++) {
      const st = m.storeys[k], top = st.y - 1, shafts = [];
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++)
        if (isSup(at(x, top, z)) && !isSup(at(x, top + 1, z)) && !built(lays[k - 1].type[x + z * W])) shafts.push([x, z]);   // this floor's own pillars
      // spacing between the pillars of one floor: evenly spaced edges can bring them under the set
      // spacing, but never under half of it (a pillar and its own mirror twin across a mirror line excepted)
      for (let i = 0; i < shafts.length; i++) for (let j = i + 1; j < shafts.length; j++) {
        const [a, b] = [shafts[i], shafts[j]];
        const d = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]));
        const twins = (a[0] === W - 1 - b[0] && a[1] === b[1]) || (a[1] === L - 1 - b[1] && a[0] === b[0]);
        if (!twins) assert.ok(d >= Math.ceil(gap / 2), `${style}: pillars at ${a} and ${b} are ${d} apart, under half the spacing ${gap}`);
      }
      for (const [x, z] of shafts) {
        const ring = [];
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (dx || dz) ring.push([x + dx, z + dz]);
        // the foot of the shaft stands on the ground (y 0) or on a block, and so does its plinth
        let y0 = top;
        const inShaft = p => isSup(p) || (!!p && p.id === palette.bar.id && p.meta === palette.bar.meta);   // the lamp band is part of the shaft
        while (y0 > 0 && inShaft(at(x, y0 - 1, z))) y0--;
        assert.ok(y0 === 0 || at(x, y0 - 1, z), `${style}: pillar at ${x},${z} stands on something`);
        for (const [rx, rz] of ring) {
          if (isCap(at(rx, y0, rz))) assert.ok(y0 === 0 || at(rx, y0 - 1, rz), `${style}: plinth at ${rx},${y0},${rz} stands on something`);
          const above = at(rx, y0 + 1, rz);
          if (isCap(above) && above.shape == null) assert.ok(isCap(at(rx, y0, rz)), `${style}: plinth beside ${x},${z} is at the foot of the shaft, not a block up`);
        }
        const caps = ring.filter(([rx, rz]) => isCap(at(rx, top, rz))).length;
        if (!caps) continue;
        for (const [rx, rz] of ring) assert.ok(isCap(at(rx, y0, rz)), `${style}: a dressed pillar at ${x},${z} has its whole plinth at its foot`);
        assert.equal(caps, 8, `${style}: capital at ${x},${z} is whole`);
        for (const [rx, rz] of ring) assert.ok(built(lays[k].type[rx + rz * W]), `${style}: capital at ${x},${z} is wholly under floor ${k + 1}`);
        // the capital meets the ceiling: a full block over every one of its blocks, no air and no slope
        for (const [rx, rz] of ring) {
          const over = at(rx, top + 1, rz);
          assert.ok(over && over.shape == null && !(over.flags & 1), `${style}: capital block at ${rx},${top},${rz} has ${over ? 'a shaped or see-through block' : 'air'} above it`);
        }
        dressed++;
      }
    }
    if (style === 'cross') counts.push(m.supports);
    assert.ok(m.supports > 0, `${style}: some pillars`);
    if (gap >= 8) assert.ok(dressed > 0, `${style}: some pillars are dressed`);
  }
  assert.ok(counts[0] > counts[1] && counts[1] > counts[2], `wider spacing means fewer pillars (${counts})`);
});

test('capitals meet the ceiling: a full block over every capital block, and a cut piece only under a matching cut', () => {
  let seed = 4242; const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
  const isCap = p => !!p && p.id === palette.supportCap.id && p.meta === palette.supportCap.meta;
  let caps = 0;
  for (let n = 0; n < 40; n++) {
    const r = randomSettings(rand, ['White lab'], { floors: 2 + (n % 3), overhang: 2 + (n % 5) });
    const S = { ...base, ...r, origin: [0, 64, 0] };
    const m = build(floorLays(S).lays, S, palette, []);
    const { W, L } = m, at = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L ? null : m.pal[m.vox[x + W * (z + L * y)]];
    for (const st of m.storeys) if (st.k) {
      const y = st.y - 1;
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        const p = at(x, y, z);
        if (!isCap(p)) continue;
        let shaft = false;
        for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (isSup(at(x + dx, y, z + dz))) shaft = true;
        if (!shaft) continue;
        caps++;
        const o = at(x, y + 1, z);
        if (p.shape == null) assert.ok(o && o.shape == null && !(o.flags & 1), `capital block at ${x},${y},${z} meets a full ceiling block`);
        else assert.ok(o && o.shape === p.shape && o.side === p.side && o.turn === p.turn, `cut capital block at ${x},${y},${z} sits under the same cut`);
      }
    }
  }
  assert.ok(caps > 0, 'some capitals');
});

// a district works: a door each, stairs in every building, paved and lit outside, light poles along the
// curbs only, every room reachable. Returns the plans and the model.
function districtWorks(S) {
  const { lays } = floorLays(S);
  const g = lays[0], m = build(lays, S, palette, []);
  const { W, L } = m, F = m.floorY;
  const v = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L ? 0 : m.vox[x + W * (z + L * y)];
  assert.ok(g.district && g.ground, 'a district plan with outdoor ground');
  assert.equal(g.courts.length, 0, 'no enclosed courtyards between buildings');
  lays.forEach((ly, k) => assert.deepEqual(ly.unreachable, [], `floor ${k + 1}`));
  assert.deepEqual(m.warnings, [], 'stairs (straight or spiral) everywhere, no ladders');
  // each building has its own door out, onto paving
  const blds = new Map();
  for (const sp of g.spaces) if (sp.area > 0 && sp.kind !== 'corridor') blds.set(sp.bld, (blds.get(sp.bld) || []).concat(sp.id));
  assert.ok(blds.size >= 2, `${blds.size} buildings`);
  // every building rises the full height: none is left a hollow shell of walls upstairs
  lays.forEach((ly, k) => { for (const b of blds.keys()) assert.ok(ly.spaces.some(sp => sp.bld === b && sp.area > 0), `building ${b} has floor on floor ${k + 1}`); });
  for (const [b, ids] of blds) {
    const e = g.entrances.find(en => ids.includes(en.space));
    assert.ok(e, `building ${b} has a door`);
  }
  // every outdoor cell is paved (or holds a light pole)
  for (let i = 0; i < W * L; i++) if (g.type[i] === OUT) assert.ok(v(i % W, F, (i / W) | 0), `outdoor cell ${i % W},${(i / W) | 0} paved`);
  // light poles stand only on the curbs (sidewalk beside the road), and every curb has one nearby
  const pb = palette.lampPost || palette.frame, post = m.pal.findIndex(p => p && p.id === pb.id && p.meta === pb.meta);
  const poles = [];
  for (let i = 0; i < W * L; i++) if (g.type[i] === OUT && m.vox[i + W * L * (F + 1)] === post && m.pal[m.vox[i + W * L * (F + 3)]]?.light) poles.push([i % W, (i / W) | 0]);
  assert.equal(poles.length, m.poles, 'every pole stands on the paving, with its lamp on top');
  const G = GROUND, gr = i => g.ground[i];
  const isCurb = (x, z) => { const i = x + z * W; return gr(i) === G.WALK && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => x + dx >= 0 && z + dz >= 0 && x + dx < W && z + dz < L && (gr(i + dx + dz * W) === G.ROAD || gr(i + dx + dz * W) === G.LINE)); };
  const roads = g.ground.some(c => c === G.ROAD);
  assert.equal(poles.length > 0, roads, roads ? 'light poles along the roads' : 'no roads, so no light poles');
  for (const [x, z] of poles) assert.ok(isCurb(x, z), `light pole at ${x},${z} stands on a curb`);
  const nearDoor = (x, z) => { for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (g.type[(x + dx) + (z + dz) * W] === DOOR) return true; return false; };
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (!isCurb(x, z) || nearDoor(x, z)) continue;
    assert.ok(poles.some(([px, pz]) => Math.max(Math.abs(px - x), Math.abs(pz - z)) <= 7), `curb at ${x},${z} has a light pole nearby`);
  }
  // every room on every floor can be walked to, from one building to the next over the paving
  const can = walk(m, g);
  m.storeys.forEach((st, k) => {
    for (const sp of st.lay.spaces) {
      if (!sp.area) continue;
      let ok = false;
      for (let i = 0; i < W * L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)) ok = true;
      assert.ok(ok, `${sp.name} on floor ${k + 1} can be reached`);
    }
  });
  assert.deepEqual(fallHazards(m, g).slice(0, 5), [], 'no unguarded drops (spiral stairs are railed)');
  // nothing indoors or out is dark enough for mobs once auto-lighting has run
  computeLight(m);
  fixDarkSpots(m, g, palette.light);
  const ls = lightStats(m, g);
  assert.ok(ls.min >= 8, `darkest spot, indoors or out: ${ls.min}`);
  return { lays, m };
}
for (const style of Object.keys(STYLES).filter(s => STYLES[s].district && !STYLES[s].castle && !STYLES[s].necropolis)) for (const [w, l, floors, extra] of [[72, 72, 1, {}], [96, 80, 2, { service: true, serviceH: 2 }], [128, 96, 3, { basement: true, basementH: 4 }]]) {
  test(`districts (${style} ${w}x${l}, ${floors} floor${floors > 1 ? 's' : ''}${extra.service ? ', service floors' : ''}${extra.basement ? ', basement' : ''}): a door each, stairs in every building, paved and lit outside, light poles along the curbs`, () => {
    districtWorks({ ...base, style, width: w, length: l, rooms: Math.round(w * l / 700), floors, storeyH: 6, corridor: 4, door: 2, ...extra });
  });
}

// (the street districts: a necropolis's buildings round its pyramid are a floor high, tests/necropolis.test.mjs)
test('districts with round rooms and a basement: no stair flight stands across a doorway (one set in from a round wall checks the strip behind it), so every building can be walked into', () => {
  for (const style of Object.keys(STYLES).filter(s => STYLES[s].district && !STYLES[s].castle && !STYLES[s].necropolis)) for (const seed of [2, 4, 5, 7]) {
    districtWorks({ ...base, style, width: 72, length: 96, rooms: 7, floors: 2, storeyH: 6, lightSpacing: 5, basement: true, basementH: 4, roomShape: 'mixed', seed });
  }
});

// A castle works: the gate has a doorway out and one into the bailey, every space on every floor can be
// walked to, the towers rise above the curtain with a doorway out onto its wall-walk, which can be walked
// to and has battlements (merlons and crenels), stairs (no ladders) everywhere, and nothing is dark.
function castleWorks(S) {
  const { lays } = floorLays(S);
  const g = lays[0], m = build(lays, S, palette, []);
  const { W, L } = m;
  lays.forEach((ly, k) => assert.deepEqual(ly.unreachable, [], `floor ${k + 1}`));
  assert.deepEqual(m.warnings, [], 'stairs (straight or spiral) everywhere, no ladders');
  // (with a barbican, the gate opens into the bailey and the barbican out of the castle; a concentric
  // castle has a gate in each ring, two wards a middle gate, each with a doorway each way)
  const gates = g.spaces.filter(sp => sp.gate).map(sp => sp.id), sides = g.entrances.filter(e => gates.includes(e.space)).map(e => e.side);
  const nN = sides.filter(d => d === 'N').length;
  assert.ok(nN >= 1 && nN === sides.filter(d => d === 'S').length && nN === sides.length / 2, `the gate opens out and into the bailey: ${sides}`);
  const towers = g.spaces.filter(sp => sp.tower && sp.area > 0), curtain = g.spaces.filter(sp => sp.area > 0 && !sp.tower && !sp.gate && !sp.hall && sp.floors < S.floors && !g.spaces.some(o => o.bld === sp.bld && o.name === 'Keep'));
  assert.ok(towers.length >= 4, `${towers.length} towers`);
  const can = walk(m, g);
  m.storeys.forEach((st, k) => {
    for (const sp of st.lay.spaces) {
      if (!sp.area) continue;
      let ok = false;
      for (let i = 0; i < W * L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)) ok = true;
      assert.ok(ok, `${sp.name} on floor ${k + 1} can be reached`);
    }
  });
  if (S.floors > 1) {
    // the curtain's roof: walked to from a tower's doorway, and crenellated along its edges
    const top = Math.max(...curtain.map(sp => sp.floors)), st = m.storeys[top];
    // (each ring's towers above its own curtain: a concentric castle's outer ring is the lower)
    const ringOf = sp => (/^(Outer|Inner) /.exec(sp.name) || [, ''])[1];
    for (const t of towers) assert.ok(t.floors > Math.max(...curtain.filter(c => ringOf(c) === ringOf(t)).map(c => c.floors)), `${t.name} rises above its curtain`);
    let walked = 0, merlons = 0, crenels = 0;
    for (let i = 0; i < W * L; i++) {
      const sp = g.sid[i] >= 0 ? g.spaces[g.sid[i]] : null;
      if (sp && curtain.includes(sp) && sp.floors === top && g.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)) walked++;
    }
    for (let i = 0; i < W * L; i++) {
      if (g.type[i] !== WALL || st.lay.type[i] !== OUT) continue;
      const x = i % W, z = (i / W) | 0;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => g.type[x + dx + (z + dz) * W] === OUT)) continue;
      if (!m.vox[i + W * L * (st.y + 1)]) continue;      // no parapet here (a doorway, a corner cut)
      if (m.vox[i + W * L * (st.y + 2)]) merlons++; else crenels++;
    }
    assert.ok(walked > 0, 'the wall-walk can be walked to');
    assert.ok(merlons > 0 && crenels > 0, `battlements along the wall-walk: ${merlons} merlons, ${crenels} crenels`);
  }
  assert.deepEqual(fallHazards(m, g).slice(0, 5), [], 'no unguarded drops');
  computeLight(m);
  fixDarkSpots(m, g, palette.light);
  const ls = lightStats(m, g);
  assert.ok(ls.min >= 8, `darkest spot, indoors or out: ${ls.min}`);
  return { lays, m };
}
const ALL_GATE = { portcullis: true, barbican: true, moat: true, drawbridge: true };
const ALL_DETAIL = { flankTowers: true, machicolations: true, bartizans: true, talus: true, windows: 'cross' };
for (const [plan, towers, w, l, floors, extra] of [['keep', 'round', 56, 56, 1], ['keep', 'mixed', 72, 72, 2], ['keep', 'square', 96, 80, 3], ['quad', 'square', 72, 64, 2], ['quad', 'round', 96, 96, 3], ['keep', 'round', 128, 112, 4], ['quad', 'mixed', 64, 64, 4],
  ['keep', 'round', 56, 56, 1, ALL_GATE], ['keep', 'mixed', 80, 72, 2, ALL_GATE], ['quad', 'square', 96, 80, 3, { portcullis: true, moat: true }], ['keep', 'square', 72, 72, 3, { barbican: true }],
  ['keep', 'octagon', 96, 80, 3, ALL_DETAIL], ['quad', 'square', 112, 96, 2, { ...ALL_DETAIL, towerRoof: 'spire' }], ['keep', 'round', 112, 96, 3, { ...ALL_DETAIL, ...ALL_GATE, towerRoof: 'battlements' }], ['quad', 'octagon', 64, 64, 4, { ...ALL_DETAIL, towerRoof: 'spire' }],
  ['concentric', 'round', 96, 96, 2], ['concentric', 'square', 112, 120, 3, ALL_GATE], ['concentric', 'octagon', 128, 128, 4, { ...ALL_DETAIL, towerRoof: 'spire' }], ['concentric', 'mixed', 104, 104, 1, { flankTowers: true }],
  ['wards', 'square', 72, 112, 2], ['wards', 'round', 120, 80, 3, ALL_GATE], ['wards', 'mixed', 64, 96, 1, ALL_DETAIL], ['wards', 'octagon', 136, 88, 4, { ...ALL_DETAIL, portcullis: true }]]) {
  const parts = extra ? ` with ${Object.keys(extra).join(', ')}` : '';
  test(`castle (${plan}, ${towers} towers, ${w}x${l}, ${floors} floor${floors > 1 ? 's' : ''}${parts}): a gate in and out, every space reached, towers above a battlemented wall-walk reached from them, stairs everywhere, lit`, () => {
    const { lays } = castleWorks({ ...base, style: 'castle', castlePlan: plan, castleTowers: towers, width: w, length: l, rooms: 8, floors, storeyH: 6, roomH: 8, hubH: 8, corrH: 6, corridor: 4, door: 2, lightSpacing: 5, ...extra });
    assert.equal(lays[0].castleFell, undefined, 'the plan asked for, not a fallback');
  });
}

// the settings of a castle for the gate and moat tests
const castleOf = extra => ({ ...base, style: 'castle', castlePlan: 'keep', castleTowers: 'square', width: 80, length: 72, rooms: 8, floors: 2, storeyH: 6, roomH: 8, hubH: 8, corrH: 6, corridor: 4, door: 2, lightSpacing: 5, ...extra });
const builtCastle = S => { const { lays } = floorLays(S); return { lays, g: lays[0], m: build(lays, S, palette, []) }; };

test('castle moat: a dry ditch 3 deep rings the castle inside the plot, with earth under the rest of the plot, a lit bed and stone banks; the way in crosses it on a causeway', () => {
  const { g, m } = builtCastle(castleOf({ moat: true }));
  const { W, L, vox, pal } = m, F = m.floorY, at = (x, y, z) => vox[x + W * (z + L * y)];
  assert.equal(F, 3, 'the schematic goes 3 below the ground');
  let ditch = 0, causeway = 0;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = x + z * W;
    if (g.ground[i] !== GROUND.MOAT) {
      if (g.type[i] === OUT && (x === 2 || z === 2 || x === W - 3 || z === L - 3)) causeway++;   // a ring cell left as ground
      for (let y = 0; y < F; y++) assert.ok(at(x, y, z), `earth or bank under ${x},${z} at ${y}`);
      continue;
    }
    ditch++;
    assert.ok(x >= 1 && z >= 1 && x <= W - 2 && z <= L - 2, 'inside the plot\'s edge');
    assert.ok(at(x, 0, z), 'a bed');
    for (let y = 1; y <= F; y++) assert.equal(at(x, y, z), 0, `dug out at ${x},${z},${y}`);
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const t = g.type[x + dx + (z + dz) * W]; assert.ok(t === undefined || t === OUT, 'two blocks of berm between the ditch and the walls'); }
  }
  assert.ok(ditch > 2 * (W + L), `${ditch} cells of ditch`);
  assert.ok(causeway > 0, 'a causeway of earth crosses the ditch');
  // the banks: the base block below the ground beside the ditch
  const baseIds = pal.flatMap((p, i) => p && p.id === palette.base.id && p.meta === palette.base.meta ? [i] : []);
  assert.ok(baseIds.includes(at(1 + 3, 1, 30)) || baseIds.includes(at(1 + 4, 1, 30)), 'a stone bank inside the ditch');
  computeLight(m);
  fixDarkSpots(m, g, palette.light);
  let dark = 0;
  for (let i = 0; i < W * L; i++) if (m.moat.bed[i] && m.light[(i % W) + W * (((i / W) | 0) + L * 1)] <= 7) dark++;
  assert.equal(dark, 0, 'nothing in the ditch is dark enough for mobs');
});

test('castle drawbridge: a deck at ground level across the moat in front of the gate, on beams, with chains up to the gate\'s wall; only with a moat', () => {
  const { g, m } = builtCastle(castleOf({ moat: true, drawbridge: true }));
  const { W, L, vox } = m, F = m.floorY, at = (x, y, z) => vox[x + W * (z + L * y)], b = g.bridge;
  assert.ok(b && b.x1 - b.x0 + 1 >= 3, 'a deck as wide as the gate');
  for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
    assert.equal(g.ground[x + z * W], GROUND.MOAT, 'over the ditch');
    assert.ok(at(x, F, z), 'deck');
    assert.equal(at(x, F - 1, z), 0, 'the ditch runs on under it');
  }
  let chains = 0;
  for (let y = F + 2; y < m.H; y++) for (let z = b.front + 1; z < b.z1; z++) if (at(b.x0 - 1, y, z) && at(b.x0 - 1, y, z) === at(b.x1 + 1, y, z)) chains++;
  assert.ok(chains >= 2, `${chains} chain blocks climbing to the wall`);
  const none = builtCastle(castleOf({ drawbridge: true }));
  assert.equal(none.m.floorY, 0, 'no drawbridge without a moat');
  assert.equal(none.g.bridge, undefined);
});

test('castle gatehouse: a stepped arch over the gate\'s doorways, a half-raised portcullis in the outer one with 3 clear below it, murder holes in the passage ceiling', () => {
  const S = castleOf({ portcullis: true }), { g, m } = builtCastle(S);
  const { W, L, vox, pal } = m, at = (x, y, z) => vox[x + W * (z + L * y)];
  const bars = pal.findIndex(p => p && p.id === palette.rail.id);
  const outer = g.entrances.find(e => g.spaces[e.space].gate && e.side === 'S');
  assert.ok(outer, 'the gate has a way in');
  let port = 0;
  for (const [x, z] of outer.cells) {
    for (let y = 1; y <= 3; y++) assert.equal(at(x, y, z), 0, `clear below the portcullis at ${x},${y},${z}`);
    for (let y = 4; y < 9; y++) if (at(x, y, z) === bars) port++;
  }
  assert.ok(port >= outer.cells.length - 2, `${port} bars across the top of the gate`);
  const [ex, ez] = outer.cells[0];
  const top = (x, z) => { let y = 1; while (!at(x, y, z)) y++; return y; };
  assert.ok(top(ex, ez) < top(outer.cells[1][0], outer.cells[1][1]) || at(ex, top(ex, ez), ez) !== bars, 'the arch closes in at the corners');
  const gate = g.spaces.find(sp => sp.gate && !sp.barbican), r = gate.rects[0], mx = (r.x0 + r.x1) >> 1;
  let holes = 0;
  for (let z = r.z0; z <= r.z1; z++) if (at(mx, m.storeys[1].y, z) === bars) holes++;
  assert.ok(holes >= 1, `${holes} murder holes`);
  // without the option, the gate is a plain doorway
  const plain = builtCastle(castleOf({}));
  assert.ok(!plain.m.pal.some(p => p && p.id === palette.rail.id) || ![...plain.m.vox].some((v, i) => v && plain.m.pal[v].id === palette.rail.id && outer.cells.some(([x, z]) => i % (W * L) === x + z * W)), 'no portcullis unless asked for');
});

test('castle barbican: a walled passage in front of the gate, one floor high, the way in through it, its roof reached from the gatehouse', () => {
  const S = castleOf({ barbican: true }), { lays, g, m } = builtCastle(S);
  const bar = g.spaces.find(sp => sp.barbican), gate = g.spaces.find(sp => sp.gate && !sp.barbican);
  assert.ok(bar && bar.area > 0, 'a barbican');
  assert.deepEqual(g.entrances.filter(e => e.space === bar.id).map(e => e.side), ['S'], 'the way in');
  assert.ok(bar.rects[0].z0 > gate.rects[0].z1, 'in front of the gate');
  assert.ok(bar.rects[0].z1 < S.length - 3, 'inside the plot');
  assert.equal(lays[1].spaces[bar.id].area, 0, 'one floor high');
  const can = walk(m, g), st = m.storeys[1];
  let roof = 0;
  for (let i = 0; i < m.W * m.L; i++) if (g.sid[i] === bar.id && can(i % m.W, st.y + 1, (i / m.W) | 0)) roof++;
  assert.ok(roof > 0, 'its roof can be walked to');
});

test('castle eight-sided towers: each tower is a square with its corners cut at 45°, about 0.29 of its side', () => {
  const { g } = builtCastle(castleOf({ castleTowers: 'octagon' }));
  const towers = g.spaces.filter(sp => sp.tower && sp.area);
  assert.ok(towers.length >= 4);
  for (const t of towers) {
    assert.equal(t.round, undefined, `${t.name}: not round`);
    const b = t.rects[0], w = b.x1 - b.x0 + 1, c = Math.round(w * 0.29);
    assert.equal(g.type[b.x0 + b.z0 * g.W], OUT, `${t.name}: corner cut`);
    assert.equal(g.sid[b.x0 + c + b.z0 * g.W], t.id, `${t.name}: side kept from ${c} in`);
    assert.equal(g.sid[((b.x0 + b.x1) >> 1) + ((b.z0 + b.z1) >> 1) * g.W], t.id);
  }
});

test('castle flanking towers: a long wall gets one or two towers set into it, standing out as far as the corner towers; a short one none', () => {
  const { g } = builtCastle(castleOf({ width: 112, length: 96, flankTowers: true }));
  const flank = g.spaces.filter(sp => / Flanking Tower/.test(sp.name) && sp.area);
  assert.ok(flank.length >= 2, `${flank.length} flanking towers`);
  const nw = g.spaces.find(sp => sp.name === 'North-West Tower');
  for (const f of flank.filter(sp => sp.name.startsWith('North'))) assert.equal(f.rects[0].z0, nw.rects[0].z0, `${f.name} stands out as far as the corner towers`);
  assert.ok(flank.every(f => f.tower && f.floors === nw.floors), 'they rise with the towers');
  const small = builtCastle(castleOf({ width: 48, length: 48, flankTowers: true }));
  assert.equal(small.g.spaces.filter(sp => / Flanking Tower/.test(sp.name)).length, 0, 'no room on a small castle');
});

test('castle tower roofs: Pointed gives square and eight-sided towers a pointed roof too; Battlements keeps every tower flat, round ones as well', () => {
  const top = (S, name) => { const { g, m } = builtCastle(S), t = g.spaces.find(sp => sp.name === name), b = t.rects[0];
    let y = m.H - 1; const x = (b.x0 + b.x1) >> 1, z = (b.z0 + b.z1) >> 1; while (y > 0 && !m.vox[x + m.W * (z + m.L * y)]) y--; return y; };
  for (const towers of ['square', 'octagon']) {
    const flat = top(castleOf({ castleTowers: towers }), 'North-West Tower'), spire = top(castleOf({ castleTowers: towers, towerRoof: 'spire' }), 'North-West Tower');
    assert.ok(spire > flat + 8, `${towers}: a pointed roof (${spire}) above the flat top (${flat})`);
  }
  const round = top(castleOf({ castleTowers: 'round', roundRoof: 'spire' }), 'North-West Tower'), battle = top(castleOf({ castleTowers: 'round', roundRoof: 'spire', towerRoof: 'battlements' }), 'North-West Tower');
  assert.ok(battle < round - 8, `round towers keep a flat top (${battle}) under Battlements, not a spire (${round})`);
});

test('castle machicolations, bartizans and talus: the battlements of towers stand out on corbels, square towers get corner turrets, the outer walls a sloped foot', () => {
  const count = m => { let n = 0; for (const v of m.vox) if (v) n++; return n; };
  const plain = builtCastle(castleOf({})).m;
  const machi = builtCastle(castleOf({ machicolations: true })), bart = builtCastle(castleOf({ bartizans: true })), tal = builtCastle(castleOf({ talus: true }));
  assert.ok(count(machi.m) > count(plain) + 50, 'machicolations add blocks');
  assert.ok(count(bart.m) > count(plain) + 4 * 30, 'four corner turrets or more');
  // the talus: slopes on the ground just outside the outer walls, none round the bailey's walls or before a doorway
  const { g, m } = tal, F = m.floorY, { W, L } = m;
  let outer = 0, inner = 0, door = 0;
  for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
    const v = m.vox[x + W * (z + L * (F + 1))];
    if (!v || g.type[x + z * W] !== OUT || m.pal[v].shape == null) continue;
    const plainHere = plain.vox[x + W * (z + L * (F + 1))];
    if (plainHere) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => g.type[x + dx + (z + dz) * W] === DOOR)) door++;
    const bx = x > W * 0.3 && x < W * 0.7 && z > L * 0.3 && z < L * 0.7;
    if (bx) inner++; else outer++;
  }
  assert.ok(outer > 2 * (W + L) * 0.5, `${outer} pieces of talus along the outer walls`);
  assert.equal(inner, 0, 'none in the bailey');
  assert.equal(door, 0, 'doorways left clear');
  assert.equal(m.seams.length, 0, 'the talus meets itself without seams');
});

test('castle slits: arrow slits are one wide and 3 tall; cross slits add a crossbar either side at the middle (any style can use them)', () => {
  for (const windows of ['arrow', 'cross']) {
    const S = { ...base, style: 'cross', width: 48, length: 48, rooms: 4, floors: 1, roomH: 9, windows };
    const lay = generate(S), m = build(lay, S, palette, []);
    const win = m.pal.findIndex(p => p && p.id === palette.window.id);
    const cols = new Map();
    for (let y = 0; y < m.H; y++) for (let i = 0; i < m.W * m.L; i++) if (m.vox[i + m.W * m.L * y] === win) cols.set(i, (cols.get(i) || 0) + 1);
    const heights = [...cols.values()];
    assert.ok(heights.includes(3), `${windows}: slits 3 tall`);
    assert.ok(heights.every(h => h === 3 || h === 1), `${windows}: columns of 3 (and 1 for the crossbar): ${[...new Set(heights)]}`);
    assert.equal(heights.some(h => h === 1), windows === 'cross', `${windows}: crossbars`);
  }
});

const box = sps => ({ x0: Math.min(...sps.map(s => s.rects[0].x0)), x1: Math.max(...sps.map(s => s.rects[0].x1)), z0: Math.min(...sps.map(s => s.rects[0].z0)), z1: Math.max(...sps.map(s => s.rects[0].z1)) });
test('castle concentric: an outer ring round an outer ward 8 or more wide, the inner ring higher, the two gates in line; too small a plot gets a keep and bailey and says so', () => {
  for (const [w, l, F, extra] of [[112, 112, 3, {}], [104, 120, 2, { moat: true, barbican: true }], [128, 112, 4, { castleTowers: 'octagon' }]]) {
    const { g } = builtCastle(castleOf({ castlePlan: 'concentric', width: w, length: l, floors: F, ...extra }));
    const ring = pre => g.spaces.filter(sp => sp.area && sp.name.startsWith(pre));
    const outer = ring('Outer '), inner = ring('Inner '), oc = outer.filter(sp => / Tower$/.test(sp.name) && /-/.test(sp.name)), ic = inner.filter(sp => / Tower$/.test(sp.name) && /-/.test(sp.name));
    assert.equal(oc.length, 4, 'four outer corner towers'); assert.equal(ic.length, 4, 'four inner corner towers');
    const ob = box(oc), ib = box(ic);
    // the ward: from each outer corner tower's inside face to the inner ring, 8 or more of lawn
    const T = oc[0].rects[0].x1 - oc[0].rects[0].x0 + 1;
    for (const [a, b] of [[ib.x0, ob.x0 + T], [ob.x1 - T, ib.x1], [ib.z0, ob.z0 + T], [ob.z1 - T, ib.z1]]) assert.ok(a - b >= 8, `a ward ${a - b} wide`);
    assert.ok(Math.max(...outer.filter(sp => sp.tower).map(sp => sp.floors)) <= Math.min(...inner.filter(sp => sp.tower).map(sp => sp.floors)), 'the outer ring no higher than the inner');
    const og = g.spaces.find(sp => sp.name === 'Outer Gate Passage'), ig = g.spaces.find(sp => sp.name === 'Inner Gate Passage');
    assert.ok(og && ig && og.rects[0].x0 === ig.rects[0].x0 && og.rects[0].x1 === ig.rects[0].x1, 'the gates in line');
    assert.ok(g.spaces.some(sp => sp.name === 'Keep') || inner.some(sp => / Range/.test(sp.name)), 'a keep or ranges inside');
    if (extra.barbican) assert.ok(g.spaces.some(sp => sp.barbican) && g.moat, 'the barbican and moat go on the outer ring');
    assert.equal(g.castleFell, undefined);
  }
  const small = builtCastle(castleOf({ castlePlan: 'concentric', width: 80, length: 80 })).g;
  assert.ok(small.castleFell === 'concentric' && small.spaces.some(sp => sp.name === 'Keep') && !small.spaces.some(sp => /^(Outer|Inner) /.test(sp.name)), 'a keep and bailey instead');
});

test('castle two wards: a cross wall with waist towers and a middle gate across the long side; the keep in the far ward, a hall in the working ward; too short a plot gets a keep and bailey and says so', () => {
  // a long north-south plot: the cross wall runs east-west, the middle gate in line with the gate
  const ns = builtCastle(castleOf({ castlePlan: 'wards', width: 72, length: 112 })).g, at = (g, n) => g.spaces.find(sp => sp.name === n);
  assert.ok(at(ns, 'West Waist Tower') && at(ns, 'East Waist Tower'), 'waist towers on the long sides');
  const mg = at(ns, 'Middle Gate'), gate = at(ns, 'Gate Passage'), keep = at(ns, 'Keep');
  assert.ok(mg.gate && mg.rects[0].x0 === gate.rects[0].x0 && mg.rects[0].x1 === gate.rects[0].x1, 'the middle gate in line with the gate');
  assert.deepEqual(ns.entrances.filter(e => e.space === mg.id).map(e => e.side).sort(), ['N', 'S']);
  assert.ok(keep.rects[0].z1 < mg.rects[0].z0, 'the keep in the far (north) ward');
  assert.ok(ns.spaces.some(sp => sp.hall && sp.area && sp.rects[0].z0 > mg.rects[0].z1), 'a hall in the working ward');
  // a wide plot: the cross wall runs north-south, the gate in the west ward
  const ew = builtCastle(castleOf({ castlePlan: 'wards', width: 120, length: 80 })).g;
  assert.ok(at(ew, 'North Waist Tower') && at(ew, 'South Waist Tower'), 'waist towers on the long sides');
  const mg2 = at(ew, 'Middle Gate'), g2 = at(ew, 'Gate Passage'), k2 = at(ew, 'Keep');
  assert.deepEqual(ew.entrances.filter(e => e.space === mg2.id).map(e => e.side).sort(), ['E', 'W']);
  assert.ok(g2.rects[0].x1 < mg2.rects[0].x0 && k2.rects[0].x0 > mg2.rects[0].x1, 'the gate west of the cross wall, the keep east of it');
  assert.ok(ew.spaces.some(sp => sp.hall && sp.area && sp.rects[0].x1 < mg2.rects[0].x0), 'a hall in the working ward');
  const short = builtCastle(castleOf({ castlePlan: 'wards', width: 72, length: 72 })).g;
  assert.ok(short.castleFell === 'wards' && short.spaces.some(sp => sp.name === 'Keep') && !short.spaces.some(sp => sp.name === 'Middle Gate'), 'a keep and bailey instead');
});

test('castle plans: Picked from the seed still picks a keep or a quadrangle; Randomize picks Concentric now and then on a big plot and Two wards on a long one, never on other styles', () => {
  const seen = new Set();
  for (let seed = 0; seed < 40; seed++) seen.add(builtCastle(castleOf({ castlePlan: 'random', seed })).g.spaces.some(sp => sp.name === 'Keep') ? 'keep' : 'quad');
  assert.deepEqual([...seen].sort(), ['keep', 'quad']);
  const n = { concentric: 0, wards: 0, castles: 0 };
  for (let i = 0; i < 400; i++) {
    const r = randomSettings(seeded(6000 + i), ['White lab'], { style: 'castle' });
    n.castles++;
    if (r.castlePlan === 'concentric') { n.concentric++; assert.ok(Math.min(r.width, r.length) >= 96, `concentric on ${r.width}x${r.length}`); }
    if (r.castlePlan === 'wards') { n.wards++; const lo = Math.min(r.width, r.length), hi = Math.max(r.width, r.length); assert.ok(hi >= 88 && hi >= lo * 1.25, `wards on ${r.width}x${r.length}`); }
    assert.ok(['random', 'concentric', 'wards'].includes(r.castlePlan));
    assert.equal(randomSettings(seeded(6000 + i), ['White lab'], { style: 'cross' }).castlePlan, 'random', 'other styles keep the default');
  }
  assert.ok(n.concentric > 10 && n.wards > 10 && n.concentric + n.wards < n.castles * 0.6, JSON.stringify(n));
  for (let i = 0; i < 4; i++) {
    const S = randomSettings(seeded(6500 + i), ['White lab'], { style: 'castle', castlePlan: i % 2 ? 'wards' : 'concentric', width: i % 2 ? 128 : 112, length: i % 2 ? 80 : 112 });
    const r = candidate(S);
    assert.deepEqual(problems(r.lays, r.m, null), [], `castle ${i} (${S.castlePlan}, ${S.width}x${S.length}, ${S.floors} floors)`);
  }
});

test('castle gate and moat options start off (old plans build as before), and Randomize switches them on for some castles only', () => {
  const S = castleOf({}), { g, m } = builtCastle(S);
  assert.ok(!g.spaces.some(sp => sp.barbican) && !g.moat && m.floorY === 0, 'none of them unless asked for');
  assert.ok(!g.spaces.some(sp => / Flanking Tower/.test(sp.name)), 'no flanking towers unless asked for');
  let n = 0;
  const on = { portcullis: 0, barbican: 0, moat: 0, drawbridge: 0, flankTowers: 0, machicolations: 0, bartizans: 0, talus: 0 };
  for (let i = 0; i < 200; i++) {
    const r = randomSettings(seeded(4000 + i), ['White lab'], { style: 'castle' });
    n++;
    for (const k of Object.keys(on)) if (r[k]) on[k]++;
    const o = randomSettings(seeded(4000 + i), ['White lab'], { style: 'cross' });
    for (const k of ['portcullis', 'barbican', 'moat', 'drawbridge', 'flankTowers']) assert.ok(!o[k], `${k} stays off on a cross`);
  }
  for (const k of Object.keys(on)) assert.ok(on[k] > n * 0.15 && on[k] < n * 0.85, `${k} on ${on[k]} castles of ${n}`);
  assert.ok(on.drawbridge <= on.moat);
  for (let i = 0; i < 6; i++) {
    const S = randomSettings(seeded(4100 + i), ['White lab'], { style: 'castle', moat: true, barbican: true, portcullis: true, drawbridge: i % 2 === 0 });
    const r = candidate(S);
    assert.deepEqual(problems(r.lays, r.m, null), [], `castle ${i} (${S.width}x${S.length}, ${S.floors} floors)`);
  }
});

test('castle: the randomizer builds one now and then, and castles from it pass the usability check; battlements stay off elsewhere unless picked', () => {
  const rand = seeded(777);
  let castles = 0, crenOther = 0, other = 0;
  for (let i = 0; i < 400; i++) {
    const r = randomSettings(rand, ['White lab'], {});
    if (r.style === 'castle') castles++;
    else { other++; if (r.crenels !== 'auto') crenOther++; }
  }
  assert.ok(castles > 10 && castles < 60, `${castles} castles in 400`);
  assert.ok(crenOther > 10 && crenOther < other * 0.25, `${crenOther} of ${other} other bases with battlements`);
  // old settings (no castle or battlement keys) build with a plain parapet
  const old = build(floorLays({ ...base, style: 'cross', floors: 1 }).lays, { ...base, style: 'cross' }, palette, []);
  const plain = build(floorLays({ ...base, style: 'cross', floors: 1 }).lays, { ...base, style: 'cross', crenels: 'auto' }, palette, []);
  assert.deepEqual([...old.vox], [...plain.vox], 'no battlements on a cross unless asked for');
  for (let i = 0; i < 6; i++) {
    const S = randomSettings(seeded(900 + i), ['White lab'], { style: 'castle' });
    const r = candidate(S);
    assert.deepEqual(problems(r.lays, r.m, null), [], `castle ${i} (${S.width}x${S.length}, ${S.floors} floors)`);
  }
});

test('districts of three and four floors: a spiral never relies on the floor of an angled room corner to be reached, so every upstairs room can be walked to', () => {
  for (const [style, w, l, seed, floors] of [['industrial', 96, 72, 2, 3], ['industrial', 96, 72, 4, 4], ['industrial', 96, 72, 5, 3], ['city', 96, 72, 4, 3], ['city', 128, 96, 4, 4], ['city', 128, 96, 5, 3], ['warehouse', 128, 96, 5, 3]]) {
    districtWorks({ ...base, style, width: w, length: l, rooms: Math.round(w * l / 700), floors, seed, storeyH: 6, corridor: 4, door: 2, lightSpacing: 5 });
  }
});

// a plan's outdoor ground mirrors as its buildings do
const groundMirrored = (g, ax) => { const { W, L } = g; for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (g.ground[x + z * W] !== g.ground[ax === 'x' ? W - 1 - x + z * W : x + (L - 1 - z) * W]) return false; return true; };
// (not a necropolis: one floor round its pyramid, mirrored side to side only; tests/necropolis.test.mjs)
for (const style of Object.keys(STYLES).filter(s => STYLES[s].sym && STYLES[s].district && !STYLES[s].necropolis)) for (const [w, l, floors, seed, extra] of [[128, 96, 2, 3, {}], [72, 96, 2, 7, { basement: true, basementH: 4 }], [104, 104, 3, 8, { service: true, serviceH: 2 }], [96, 72, 1, 13, {}]]) for (const [label, mode] of [['one axis', { mirror: true }], ['both axes', { symmetric: true }]]) {
  test(`mirrored districts (${style} ${w}x${l}, ${floors} floor${floors > 1 ? 's' : ''}${extra.basement ? ', basement' : ''}${extra.service ? ', service floors' : ''}, ${label}): buildings, roads, walks, yards and light poles all mirror, and the district still works`, () => {
    const S = { ...base, style, width: w, length: l, rooms: Math.round(w * l / 700), floors, seed, storeyH: 6, corridor: 4, door: 2, lightSpacing: 5, ...extra, ...mode };
    const { lays, m } = districtWorks(S);
    const spots = new Set(m.poleSpots.map(([x, z]) => `${x},${z}`));
    for (const ax of symAxes(S, w, l)) {
      lays.forEach((ly, k) => {
        assert.ok(isMirrored(ly, ax), `floor ${k + 1} mirrors on ${ax}`);
        if (ly.ground) assert.ok(groundMirrored(ly, ax), `floor ${k + 1}: the outdoor ground mirrors on ${ax}`);
      });
      for (const [x, z] of m.poleSpots) assert.ok(spots.has(ax === 'x' ? `${m.W - 1 - x},${z}` : `${x},${m.L - 1 - z}`), `the light pole at ${x},${z} has a twin across the ${ax} mirror`);
    }
  });
}

test('district roads have no centre line: the only road markings are parking bay lines, runs of four across a lot', () => {
  for (const style of Object.keys(STYLES).filter(s => STYLES[s].district)) for (const [w, l, seed] of [[96, 72, 1], [128, 96, 3], [104, 104, 5]]) {
    const g = generate({ ...base, style, width: w, length: l, rooms: Math.round(w * l / 700), seed, corridor: 6 });
    const { W, L } = g, line = (x, z) => x >= 0 && z >= 0 && x < W && z < L && g.ground[x + z * W] === GROUND.LINE;
    const run = (x, z, dx, dz) => { let n = 1; for (let k = 1; line(x + k * dx, z + k * dz); k++) n++; for (let k = 1; line(x - k * dx, z - k * dz); k++) n++; return n; };
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (line(x, z)) assert.ok(Math.max(run(x, z, 1, 0), run(x, z, 0, 1)) >= 4, `${style} ${w}x${l}: a marking at ${x},${z} is a dash, not a parking bay line`);
  }
});

test('only districts have outdoor ground and light poles (and a factory its dock yard)', () => {
  for (const style of Object.keys(STYLES)) {
    const g = generate({ ...base, style });
    assert.equal(!!g.ground, !!(STYLES[style].district || STYLES[style].factory), style);
    if (!STYLES[style].district) assert.equal(build(g, base, palette, []).poles, 0);
  }
});

// a symmetric base still works: every floor mirrors on its plane(s), every room is reachable, no warnings,
// no unguarded drops
function symmetricWorks(style, w, l, rooms, floors, extra, mode) {
  const S = { ...base, style, width: w, length: l, rooms, floors, storeyH: 6, lightSpacing: 5, ...extra, ...mode };
  const { lays } = floorLays(S);
  lays.forEach((ly, k) => {
    for (const ax of symAxes(S)) assert.ok(isMirrored(ly, ax), `floor ${k + 1} mirrors on ${ax}`);
    assert.deepEqual(ly.unreachable, [], `floor ${k + 1}`);
    assert.deepEqual(ly.warnings, [], `floor ${k + 1}`);
    // mirrored doors are doorways of their own, and entrances stay outside doors
    for (const e of ly.entrances) for (const [x, z] of e.cells) assert.equal(ly.type[x + z * ly.W], DOOR);
  });
  const m = build(lays, S, palette, []);
  assert.deepEqual(m.warnings, []);
  const can = walk(m, lays[0]);
  m.storeys.forEach((st, k) => {
    for (const sp of st.lay.spaces) {
      if (!sp.area) continue;
      let ok = false;
      for (let i = 0; i < m.W * m.L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % m.W, st.y + 1, (i / m.W) | 0)) ok = true;
      assert.ok(ok, `${sp.name} on floor ${k + 1} can be reached`);
    }
  });
  assert.deepEqual(fallHazards(m, lays[0]).slice(0, 5), []);
}
const SYM_SIZES = [[88, 88, 9, 1, {}], [72, 96, 7, 2, { roomShape: 'mixed', basement: true, basementH: 4 }], [97, 81, 12, 3, { atrium: 3 }], [104, 104, 10, 2, { overhang: 2 }]];
const symName = (style, w, l, rooms, floors, extra) => `${style} ${w}x${l}, ${rooms} rooms, ${floors} floor${floors > 1 ? 's' : ''}${extra.roomShape ? ', round rooms' : ''}${extra.basement ? ', basement' : ''}${extra.atrium ? ', atrium' : ''}${extra.overhang ? ', overhang' : ''}`;
for (const style of Object.keys(STYLES).filter(s => STYLES[s].sym && !STYLES[s].district)) for (const [w, l, rooms, floors, extra] of SYM_SIZES) {
  test(`symmetric (${symName(style, w, l, rooms, floors, extra)}): every floor mirrors left to right and front to back, and still works`, () => symmetricWorks(style, w, l, rooms, floors, extra, { symmetric: true }));
  test(`mirror one axis (${symName(style, w, l, rooms, floors, extra)}): every floor mirrors on its axis, and still works`, () => symmetricWorks(style, w, l, rooms, floors, extra, { mirror: true }));
}

test('wizard towers can be symmetric: one axis mirrors the turrets left to right, both axes twin the hanging turret front and back; still reachable, no pillars', () => {
  for (const [rooms, floors, seed] of [[1, 3, 1], [4, 4, 3], [4, 5, 6], [8, 4, 2], [9, 2, 5]]) for (const mode of [{ mirror: true }, { symmetric: true }]) {
    const extra = { seed, roomH: 6, storeyH: 6, roundRoof: 'spire', floorPlans: [] };
    symmetricWorks('tower', 56, 56, rooms, floors, extra, mode);
    const S = { ...base, style: 'tower', width: 56, length: 56, rooms, floors, lightSpacing: 5, ...extra, ...mode };
    const { lays } = floorLays(S);
    const top = lays[floors - 1], hanging = top.spaces.filter(s => s.hanging && s.area).length;
    assert.equal(hanging, mode.symmetric ? 2 : 1, `${hanging} hanging turrets (${JSON.stringify(mode)})`);
    // turrets come in pairs, either side of the main tower
    const turrets = top.spaces.filter(s => /Turret/.test(s.name) && !s.hanging && s.area).length;
    assert.equal(turrets % 2, 0, `${turrets} side turrets`);
    assert.equal(build(lays, S, palette, []).supports, 0, 'no pillars');
  }
});

test('Mirror one axis: left to right on a wide plot, front to back on a long one, either on a square one (by seed), wizard towers left to right; Mirror both axes both ways, also with both switches on', () => {
  assert.deepEqual(symAxes({ style: 'cross', mirror: true }, 100, 80), ['x']);
  assert.deepEqual(symAxes({ style: 'cross', mirror: true }, 80, 100), ['z']);
  assert.deepEqual(new Set([0, 4, 8, 12].map(seed => symAxes({ style: 'ring', mirror: true, seed }, 90, 90)[0])), new Set(['x', 'z']));
  assert.deepEqual(symAxes({ style: 'tower', mirror: true }, 60, 90), ['x']);
  assert.deepEqual(symAxes({ style: 'cross', symmetric: true }, 80, 100), ['x', 'z']);
  assert.deepEqual(symAxes({ style: 'cross', symmetric: true, mirror: true }, 80, 100), ['x', 'z']);
  assert.equal(symAxes({ style: 'cross' }, 80, 100), null);
  assert.ok(isMirrored(generate({ ...base, style: 'spine', width: 96, length: 72, rooms: 7, seed: 5, mirror: true }), 'x'), 'wide plot mirrors left to right');
  assert.ok(isMirrored(generate({ ...base, style: 'spine', width: 72, length: 96, rooms: 7, seed: 5, mirror: true }), 'z'), 'long plot mirrors front to back');
});

test('mirroring is ignored by styles that cannot be mirrored (pavilions, village, suburb): their plans are unchanged', () => {
  for (const style of Object.keys(STYLES).filter(s => !STYLES[s].sym)) {
    const a = generate({ ...base, style });
    for (const mode of [{ symmetric: true }, { mirror: true }]) assert.deepEqual([...generate({ ...base, style, ...mode }).type], [...a.type], style);
  }
});

for (const [label, mode, ok] of [['Mirror both axes on', { symmetric: true }, isSymmetric], ['Mirror one axis on', { mirror: true }, ly => isMirrored(ly, 'x') || isMirrored(ly, 'z')]]) test(`randomizer with ${label}: only styles that mirror, an odd light spacing, and a usable symmetric base within 15 tries`, () => {
  for (let run = 1; run <= 5; run++) {
    const rand = seeded(run * 104729);
    let found = null;
    for (let t = 0; t < 15 && !found; t++) {
      const r = randomSettings(rand, ['White lab', 'Neo lab'], {}, mode);
      assert.ok(STYLES[r.style].sym, `${r.style} can be mirrored`);
      assert.equal(r.lightSpacing % 2, 1, 'odd light spacing, so the light grid is centred');
      const S = { ...base, ...r, ...mode, origin: [0, 64, 0] };
      const { lays } = floorLays(S);
      const m = build(lays, S, palette, []);
      computeLight(m);
      fixDarkSpots(m, lays[0], palette.light);
      if (!problems(lays, m, lightStats(m, lays[0]), S.origin, mode).length) found = lays;
    }
    assert.ok(found, `run ${run}: no usable symmetric base in 15 tries`);
    found.forEach((ly, k) => assert.ok(ok(ly), `run ${run}: floor ${k + 1} symmetric`));
  }
});

import { chunkSpan } from '../docs/js/check.js';
test('chunk count: footprint span and chunks holding blocks, at any placement', () => {
  // a 40×20 model with blocks only in its first and last columns
  const W = 40, L = 20, H = 2, vox = new Uint16Array(W * L * H);
  for (let z = 0; z < L; z++) { vox[0 + W * z] = 1; vox[W - 1 + W * z] = 1; }
  const m = { W, L, H, vox };
  assert.deepEqual(chunkSpan(m, 0, 0), { x: 3, z: 2, total: 4 });     // X 0..39, Z 0..19; middle column empty
  assert.deepEqual(chunkSpan(m, 8, 0), { x: 3, z: 2, total: 4 });     // X 8..47
  assert.deepEqual(chunkSpan(m, 9, 13), { x: 4, z: 3, total: 6 });    // X 9..48 and Z 13..32 each cross into one more chunk
  assert.deepEqual(chunkSpan(m, -16, -20), { x: 3, z: 2, total: 4 }); // X -16..23, Z -20..-1
  // a real default-sized base fills every chunk it spans
  const cfg = { ...cases[0], style: 'cross', width: 64, length: 64, rooms: 9, seed: 7 };
  const mod = build(generate(cfg), cfg, palette, []);
  assert.deepEqual(chunkSpan(mod, 0, 0), { x: 4, z: 4, total: 16 });
});

import { slopeSeams, bevelInDown, wedgeDown } from '../docs/js/shapes.js';
// a build from settings the way the app makes one (floor plans per floor, atrium, overhang)
const buildOf = S => { const r = floorLays(S); return build(r.lays, S, palette, []); };
const SLOPE_CASES = [];
for (const style of ['cross', 'ring', 'spine', 'grid', 'pavilion']) for (const roomShape of ['rect', 'round', 'hub', 'mixed'])
  SLOPE_CASES.push({ style, roomShape, floors: 1 + (SLOPE_CASES.length % 3), atrium: SLOPE_CASES.length % 4 === 1 ? 2 : 1, overhang: SLOPE_CASES.length % 5 === 2 ? 2 : 0 });

test('sloped edges run on: almost no slope seams across styles, room shapes, floors, atriums and overhangs', () => {
  let total = 0, clean = 0;
  const worst = [];
  for (const c of SLOPE_CASES) {
    const S = { ...base, ...c, width: 88, length: 88, rooms: 9, storeyH: 6, floorPlans: [], seed: 11 };
    const m = buildOf(S);
    const n = m.seams.length;
    assert.equal(n, slopeSeams(m).length, 'the model carries its seams');
    total += n; if (!n) clean++;
    if (n) worst.push(`${c.style}/${c.roomShape}/${c.floors}f: ${n}`);
  }
  // a soft rule: nearly every build is seamless and none has more than a handful
  assert.ok(clean >= SLOPE_CASES.length * 0.85, `${clean} of ${SLOPE_CASES.length} seamless (${worst.join(', ')})`);
  assert.ok(total <= SLOPE_CASES.length, `${total} seams in all (${worst.join(', ')})`);
});

test('a 45° room corner under a chamfered ceiling is capped by a bevelled inner corner that meets the chamfers', () => {
  // the build from the report that showed the problem: round rooms on two floors, mirrored
  const S = { ...base, style: 'cross', roomShape: 'round', width: 96, length: 96, rooms: 9, door: 3, floors: 2, storeyH: 5, roomH: 8, hubH: 8, corrH: 6, symmetric: true, floorPlans: [], seed: 98050 };
  const m = buildOf(S), { W, L, H, vox, pal } = m;
  let caps = 0;
  for (let y = 1; y < H - 1; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const p = pal[vox[x + W * (z + L * y)]];
    if (!p || p.shape !== SHAPE.bevelInner) continue;
    caps++;
    const below = pal[vox[x + W * (z + L * (y - 1))]], above = pal[vox[x + W * (z + L * (y + 1))]];
    assert.ok(below && below.shape === SHAPE.roof && below.side >= 2, `cap at ${x},${y},${z} stands on a 45° corner`);
    assert.ok(above && above.shape == null, `cap at ${x},${y},${z} meets the ceiling`);
  }
  assert.ok(caps >= 12, `${caps} bevelled caps`);
  assert.equal(m.seams.length, 0, 'no seams');
  // the shape itself: its bottom is the 45° wedge's top and its open sides are the chamfers' ends
  const B = bevelInDown('N', 'W');
  for (const [px, py, pz] of [[-0.4, -0.45, -0.4], [0.3, -0.45, -0.4], [0.4, 0.45, 0.4], [-0.4, 0, 0.4]]) assert.ok(solidAt(B, px, py, pz), `solid at ${px},${py},${pz}`);
  assert.ok(!solidAt(B, 0.4, -0.45, 0.4), 'open at the bottom corner facing the room');
  const V = wedgeVertical('N', 'W');
  for (const pz of [-0.27, 0.07, 0.33]) for (const px of [-0.31, 0.04, 0.29]) assert.equal(solidAt(B, px, -0.499, pz), solidAt(V, px, 0.499, pz), 'bottom matches the wedge top');
});

test('slope seams: a slope that stops short in the air, and two that meet at different angles, are found; flush ends are not', () => {
  const pal = [null, { id: 'stone', meta: 0 }, { id: 'stone', meta: 0, ...wedgeDown('N') }, { id: 'stone', meta: 0, ...wedgeDown('W') }];
  const W = 5, L = 3, H = 3, vox = new Uint16Array(W * L * H), set = (x, y, z, v) => { vox[x + W * (z + L * y)] = v; };
  for (let x = 0; x < W; x++) { set(x, 2, 0, 1); set(x, 2, 1, 1); set(x, 2, 2, 1); set(x, 1, 0, 1); }   // ceiling and a north wall
  set(1, 1, 1, 2); set(2, 1, 1, 2);                                     // a chamfer along the wall, two long
  let s = slopeSeams({ W, L, H, vox, pal });
  assert.deepEqual(s.map(q => `${q.x}${q.kind}${q.d}`).sort(), ['1open-1,0,0', '2open1,0,0'], 'both ends stop short');
  set(3, 1, 1, 3);                                                      // a chamfer at another angle beside it
  s = slopeSeams({ W, L, H, vox, pal });
  assert.ok(s.some(q => q.kind === 'mismatch' && q.x === 2 && q.d[0] === 1), 'meeting at another angle');
  set(3, 1, 1, 1);                                                      // a full block ends it: hidden
  set(0, 1, 1, 1);
  assert.deepEqual(slopeSeams({ W, L, H, vox, pal }), [], 'ends against full blocks are hidden');
});

test('square room corners: the 45° column stops under a bevelled cap, never bare against the ceiling between corner pieces', () => {
  for (const [style, floors, seed] of [['cross', 1, 7], ['cross', 2, 5], ['ring', 2, 4], ['spine', 2, 9]]) {
    const S = { ...base, style, roomShape: 'rect', width: 80, length: 64, rooms: 9, floors, storeyH: 5, roomH: 8, hubH: 10, corrH: 6, floorPlans: [], seed };
    const m = buildOf(S), { W, L, H, vox, pal } = m;
    const P = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H ? null : pal[vox[x + W * (z + L * y)]];
    const full = q => q && q.shape == null;
    let caps = 0;
    for (let y = 1; y < H - 1; y++) for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      const p = P(x, y, z);
      if (p && p.shape === SHAPE.bevelInner) caps++;
      if (!p || p.shape !== SHAPE.roof || p.side < 2 || !full(P(x, y + 1, z))) continue;
      // a plain square corner: walls on two sides that both run on past the room-side cells
      for (const [ax, az] of [[-1, 0], [1, 0]]) for (const [bx, bz] of [[0, -1], [0, 1]]) {
        if (!full(P(x + ax, y, z + az)) || !full(P(x + bx, y, z + bz))) continue;
        if (!full(P(x + ax - bx, y, z + az - bz)) || !full(P(x + bx - ax, y, z + bz - az))) continue;
        // ...with slopes hanging beside it on the room side (a corner with no chamfers is fine bare)
        const beside = [P(x - ax, y, z - az), P(x - bx, y, z - bz)];
        if (!beside.some(q => q && q.shape != null)) continue;
        assert.fail(`${style}, ${floors} floor(s): the 45° corner at ${x},${y},${z} runs bare up to the ceiling`);
      }
    }
    assert.ok(caps > 0, `${style}: bevelled caps placed`);
  }
});

test('cut outside corners: the 45° face runs flush through the floor slab between storeys and carries the wall stripes', () => {
  let cols = 0, striped = 0;
  for (const style of ['cross', 'ring']) {
    const S = { ...base, style, roomShape: 'round', floors: 2, width: 80, length: 80, rooms: 9, storeyH: 6, roomH: 8, bands: true, floorPlans: [], seed: 7 };
    const lays = floorLays(S).lays, m = build(lays, S, palette, []);
    const { W, L, H, vox, pal } = m;
    const g = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H ? null : pal[vox[x + W * (z + L * y)]];
    const isV = p => p && p.shape === SHAPE.roof && p.side >= 2;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!lays.every(l => l.type[x + z * W] === WALL)) continue;            // a wall on every floor
      for (let y = 1; y < H - 1; y++) {
        const p = g(x, y, z), a = g(x, y - 1, z), b = g(x, y + 1, z);
        if (isV(a) && isV(b) && a.side === b.side && a.turn === b.turn) {
          cols++;
          assert.ok(isV(p), `${style}: a full block sticks out of the cut corner at ${x},${y},${z}`);
        }
        if (isV(p) && p.id === palette.accent.id && p.meta === (palette.accent.meta | 0)) striped++;
      }
    }
  }
  assert.ok(cols > 20, `only ${cols} cut corner cells checked`);
  assert.ok(striped > 0, 'no accent stripe runs round a cut corner');
});

// ------------------------------------------------ room floor designs

test('floor designs: every design is mirrored about the middle of the room both ways, and its lights are an even grid', () => {
  const boxes = [{ x0: 0, z0: 0, x1: 16, z1: 12 }, { x0: 3, z0: 5, x1: 16, z1: 18 }, { x0: 0, z0: 0, x1: 6, z1: 21 }, { x0: 0, z0: 0, x1: 4, z1: 4 }];
  // the designs that repeat across the room (stripes, bricks, chevrons) run on rather than mirror
  const repeat = new Set(['chess', 'dots', 'chevron', 'bond', 'spiral', 'banded']);
  assert.ok(FLOOR_DESIGNS.length >= 20, `${FLOOR_DESIGNS.length} designs`);
  for (const S of [4, 5, 7]) for (const box of boxes) {
    const at = (key, x, z) => designAt(key, fAxes(box, x, z, S), { S, corridor: 4 });
    for (const { key } of FLOOR_DESIGNS) {
      if (key === 'mixed') continue;
      for (let z = box.z0; z <= box.z1; z++) for (let x = box.x0; x <= box.x1; x++) {
        const v = at(key, x, z);
        assert.ok(['floor', 'aisle', 'accent'].includes(v), `${key}: ${v}`);
        if (repeat.has(key)) continue;
        const mx = box.x0 + box.x1 - x, mz = box.z0 + box.z1 - z;
        assert.equal(at(key, mx, z), v, `${key} mirrors across x at ${x},${z} in ${JSON.stringify(box)}`);
        assert.equal(at(key, x, mz), v, `${key} mirrors across z at ${x},${z}`);
      }
    }
    // the light grid: mirrored, no two lines more than S apart, none more than half a step from a wall,
    // and an even wall has no doubled line at its middle
    for (const n of [box.x1 - box.x0 + 1, box.z1 - box.z0 + 1]) {
      const ps = [...fLines(n, S)].sort((a, b) => a - b);
      for (const p of ps) assert.ok(ps.includes(n - 1 - p), `line ${p} of ${n} mirrored`);
      for (let k = 1; k < ps.length; k++) assert.ok(ps[k] - ps[k - 1] <= S && ps[k] - ps[k - 1] > 1, `lines ${ps} of ${n} at spacing ${S}`);
      assert.ok(ps[0] <= Math.ceil(S / 2), `first line ${ps[0]} of ${n} at spacing ${S}`);
    }
  }
  // a mixed building deals designs out per room, the same every time
  const seen = new Set();
  for (let s = 0; s < 40; s++) seen.add(designFor('mixed', null, 7, 0, s));
  assert.ok(seen.size >= 8 && !seen.has('mixed') && !seen.has('plain'), [...seen].join(' '));
  assert.equal(designFor('mixed', null, 7, 1, 3), designFor('mixed', null, 7, 1, 3));
  assert.equal(designFor('mixed', 'spiral', 7, 1, 3), 'spiral');
});

// Runs along one line of a pads floor: [kind, length] for each stretch of the same part.
const runs = row => row.reduce((o, v) => (o.length && o[o.length - 1][0] === v ? o[o.length - 1][1]++ : o.push([v, 1]), o), []);
test('machine pads: every pad is the size asked (one more only on the middle of an even side), framed by a one-block border, with walkways of 3 between pads and 2 at the walls; mirrored', () => {
  let pads = 0;
  for (const p of PADS) for (let n = 5; n <= 70; n++) for (const bias of [0, 1, -1]) {
    // the middle row and column of a square room n wide: the pads along one side
    const box = { x0: 0, z0: 0, x1: n - 1, z1: n - 1 };
    const kind = x => { const v = designAt('pads', fAxes(box, x, n >> 1, 5), { S: 5, pad: p, bias: [bias, bias] }); return v; };
    const row = Array.from({ length: n }, (_, x) => kind(x));
    if (!row.includes('aisle')) continue;
    const r = runs(row);
    // walkway, border, pad, border, walkway, border, pad, border ... walkway
    assert.equal(r[0][0], 'floor', `n ${n} pad ${p}: starts with a walkway`);
    assert.ok(r[0][1] >= EDGE && r[r.length - 1][1] >= EDGE && r[r.length - 1][0] === 'floor', `n ${n} pad ${p}: ${EDGE} or more at the walls: ${JSON.stringify(r)}`);
    for (let i = 1; i < r.length - 1; i += 4) {
      assert.deepEqual([r[i][0], r[i][1], r[i + 2][0], r[i + 2][1]], ['accent', 1, 'accent', 1], `n ${n} pad ${p}: a border each side ${JSON.stringify(r)}`);
      const side = r[i + 1][1], mid = Math.abs(2 * (i + 1 === 1 ? 0 : r.slice(0, i + 1).reduce((a, q) => a + q[1], 0)) + side - n) <= 1;
      assert.ok(r[i + 1][0] === 'aisle' && (side === p || (side === p + 1 && n % 2 === 0 && mid)), `n ${n} pad ${p} bias ${bias}: a pad of ${side}`);
      if (i + 3 < r.length - 1) assert.ok(r[i + 3][1] >= WALK, `n ${n} pad ${p}: walkway ${r[i + 3][1]} between pads`);
      pads++;
    }
    // mirrored: about the middle with no bias, and the two biases mirror each other
    const flip = b => Array.from({ length: n }, (_, x) => designAt('pads', fAxes(box, n - 1 - x, n >> 1, 5), { S: 5, pad: p, bias: [b, b] }));
    if (!bias) assert.deepEqual(flip(0), row, `n ${n} pad ${p}: mirrored`);
    else assert.deepEqual(flip(-bias), row, `n ${n} pad ${p}: the two sides of a mirrored plan match`);
  }
  assert.ok(pads > 1000, `${pads} pads`);
  // a size that does not fit (no shrinking): the accent border design instead
  const small = { x0: 0, z0: 0, x1: 8, z1: 8 };
  assert.ok(!Array.from({ length: 9 }, (_, x) => designAt('pads', fAxes(small, x, 4, 5), { S: 5, pad: 15 })).includes('aisle'));
  // auto: a pad for each stage of My progress, growing with it
  const stages = Object.keys(STAGE_PAD);
  assert.equal(padFor('auto', null), 7);
  assert.equal(padFor('9', 'LV'), 9, 'a size picked by hand wins');
  for (let i = 1; i < stages.length; i++) assert.ok(PADS.includes(STAGE_PAD[stages[i]]));
  assert.ok(STAGE_PAD.ZPM > STAGE_PAD.MV && STAGE_PAD.MV <= STAGE_PAD.EV);
});

test('machine pads in the build (random bases): pads square and framed, never against a wall or under a light, bigger with later progress, mirrored plans stay mirrored', () => {
  let s = 5150;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  const aisle = palette.aisle, accent = palette.accent;
  const is = (p, b) => p && p.id === b.id && (p.meta | 0) === (b.meta | 0) && p.shape == null;
  let checked = 0, grew = 0;
  for (let t = 0; t < 10; t++) {
    const R = randomSettings(rand, ['White lab'], t % 2 ? { symmetric: true } : {});
    const sizes = {};
    for (const progress of ['LV', 'ZPM']) {
      const S = { ...R, floors: 1, basement: false, floorStyle: 'pads', padSize: 'auto', progress, perRoom: false };
      const { lays } = floorLays(S, [0]);
      const m = build(lays, S, palette, lays.map(() => []));
      const W = m.W, L = m.L, lay = lays[0], where = `${S.style} seed ${S.seed} at ${progress}`;
      const at = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? null : m.pal[m.vox[x + W * z]];
      const roomCell = (x, z, sid) => x >= 0 && z >= 0 && x < W && z < L && lay.sid[x + W * z] === sid && lay.type[x + W * z] === FLOOR;
      const seen = new Set();
      sizes[progress] = 0;
      for (const sp of lay.spaces) if (sp.kind === 'room' && sp.area && !sp.round) {
        for (let z = sp.box.z0; z <= sp.box.z1; z++) for (let x = sp.box.x0; x <= sp.box.x1; x++) {
          if (seen.has(x + W * z) || !roomCell(x, z, sp.id) || !is(at(x, z), aisle) || !is(at(x - 1, z), accent) || !is(at(x, z - 1), accent)) continue;
          // the top left corner of a pad: measure it
          let w = 0, d = 0;
          while (roomCell(x + w, z, sp.id) && is(at(x + w, z), aisle)) w++;
          while (roomCell(x, z + d, sp.id) && is(at(x, z + d), aisle)) d++;
          assert.ok(PADS.some(p => w === p || w === p + 1) && PADS.some(p => d === p || d === p + 1) && Math.abs(w - d) <= 1, `${where}: a pad ${w} x ${d} at ${x},${z}`);
          for (let dz = -1; dz <= d; dz++) for (let dx = -1; dx <= w; dx++) {
            const inside = dx >= 0 && dz >= 0 && dx < w && dz < d, X = x + dx, Z = z + dz;
            seen.add(X + W * Z);
            assert.ok(roomCell(X, Z, sp.id), `${where}: the pad at ${x},${z} stays in its room`);
            assert.ok(is(at(X, Z), inside ? aisle : accent), `${where}: pad at ${x},${z}: ${inside ? 'pad' : 'border'} at ${X},${Z}`);
          }
          // a walkway round it: nothing but the room's floor for EDGE cells beyond the border
          for (let dz = -1 - EDGE; dz <= d + EDGE; dz++) for (let dx = -1 - EDGE; dx <= w + EDGE; dx++) {
            const X = x + dx, Z = z + dz;
            assert.ok(lay.type[X + W * Z] === FLOOR, `${where}: the pad at ${x},${z} keeps ${EDGE} clear of the walls (${X},${Z})`);
          }
          sizes[progress] = Math.max(sizes[progress], Math.min(w, d));
          checked++;
        }
      }
      if (progress === 'ZPM' && S.symmetric) {
        // a mirrored plan: the pads mirror too
        const ax = symAxes(S, W, L) || [];
        for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
          if (!is(at(x, z), aisle) || lay.type[x + W * z] !== FLOOR || lay.spaces[lay.sid[x + W * z]]?.kind !== 'room') continue;
          if (ax.includes('x')) assert.ok(is(at(W - 1 - x, z), aisle), `${where}: pad at ${x},${z} mirrored across x`);
          if (ax.includes('z')) assert.ok(is(at(x, L - 1 - z), aisle), `${where}: pad at ${x},${z} mirrored across z`);
        }
      }
    }
    assert.ok(sizes.ZPM >= sizes.LV, `bigger pads at ZPM than LV: ${JSON.stringify(sizes)}`);
    if (sizes.ZPM > sizes.LV) grew++;
  }
  assert.ok(checked > 100 && grew >= 3, `${checked} pads; bigger at ZPM in ${grew} bases`);
});

test('final floor pass: room lights only on the room\'s even grid; a ceiling light of the room below that falls elsewhere is hidden as a glowbrushed block of the design; the floors stay lit', () => {
  for (const floorStyle of ['medallion', 'tiles', 'mixed']) {
    const S = { ...base, floorStyle, floors: 2, roomH: 8, hubH: 10, corrH: 6, storeyH: 6, rooms: 9, roomShape: 'rect', floorPlans: [], seed: 4 };
    const { lays } = floorLays(S);
    const m = build(lays, S, palette, []);
    const { W, L, vox, pal } = m;
    let lights = 0, hidden = 0;
    for (const st of m.storeys) {
      const l = st.lay;
      for (const sp of l.spaces) {
        if (sp.kind !== 'room' || !sp.area || sp.round) continue;
        for (let z = sp.box.z0; z <= sp.box.z1; z++) for (let x = sp.box.x0; x <= sp.box.x1; x++) {
          if (l.sid[x + z * W] !== sp.id || l.type[x + z * W] !== FLOOR) continue;
          const p = pal[vox[x + W * (z + L * st.y)]];
          if (!p || p.shape != null) continue;
          const slot = fSlot(fAxes(sp.box, x, z, S.lightSpacing));
          if (p.id === palette.light.id) { lights++; assert.ok(slot, `${floorStyle}: a light off the room's grid at ${x},${st.y},${z}`); }
          if (p.glow) { hidden++; assert.ok(!slot && st.k > 0, `${floorStyle}: a glowbrushed floor block at ${x},${st.y},${z}`); }
        }
      }
    }
    assert.ok(lights > 20, `${floorStyle}: ${lights} room lights`);
    assert.ok(hidden > 0, `${floorStyle}: no hidden light on the upper floor`);
    computeLight(m);
    assert.equal(lightStats(m, lays[0]).dark, 0, `${floorStyle}: dark floor`);
  }
});

test('auto lights hide in the floor: a dark spot is fixed by glowbrushing the floor block there, not by a light block', () => {
  const S = { ...base, floorLights: false, ceilingLights: false, lightSpacing: 9, floorStyle: 'checker', floors: 1, floorPlans: [] };
  const { lays } = floorLays(S);
  const m = build(lays, S, palette, []);
  computeLight(m);
  const n = fixDarkSpots(m, lays[0], palette.light);
  assert.ok(n > 0, 'some dark spots fixed');
  const glowing = m.pal.reduce((s, p, i) => s + (p && p.glow && p.shape == null && p.id !== palette.bar.id && p.id !== palette.trim.id ? m.counts[i] : 0), 0);
  assert.ok(glowing >= n * 0.8, `${glowing} of ${n} hidden`);
  assert.equal(lightStats(m, lays[0]).dark, 0);
});

test('a room\'s own floor design overrides the building\'s', () => {
  const S = { ...base, floorStyle: 'plain', floorLights: false, floors: 1, floorPlans: [] };
  const { lays } = floorLays(S);
  const room = lays[0].spaces.find(s => s.kind === 'room' && s.area > 40 && !s.round);
  const accs = [[]]; accs[0][room.id] = { floor: 'tiles' };
  const m = build(lays, S, palette, accs);
  const { W, L, vox, pal } = m;
  let acc = 0, other = 0;
  for (const sp of lays[0].spaces) if (sp.kind === 'room') for (let z = sp.box.z0; z <= sp.box.z1; z++) for (let x = sp.box.x0; x <= sp.box.x1; x++) {
    if (lays[0].sid[x + z * W] !== sp.id || lays[0].type[x + z * W] !== FLOOR) continue;
    const p = pal[vox[x + W * (z + L * m.floorY)]];
    if (p && p.id === palette.accent.id && p.meta === palette.accent.meta) { if (sp.id === room.id) acc++; else other++; }
  }
  assert.ok(acc > 10, `${acc} accent cells in the tiled room`);
  assert.equal(other, 0, 'plain rooms stay plain');
});

test('service floors: the dark base lines above and below the crawl space run round the cut outside corners', () => {
  const pal2 = { ...palette, slope: mk('etfuturum:concrete', 0) };          // slopes unlike the base block
  const S = { ...base, style: 'cross', floors: 3, service: true, serviceH: 3, storeyH: 6, roomH: 8, width: 72, length: 72, floorPlans: [] };
  const m = build(floorLays(S).lays, S, pal2, []);
  const { W, L, vox, pal } = m;
  let n = 0;
  for (const y of [...m.storeys.slice(1).map(s => s.y), ...m.services.map(s => s.y)])
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const p = pal[vox[x + W * (z + L * y)]];
      if (!(p && p.shape === SHAPE.roof && p.side >= 2)) continue;
      n++;
      assert.ok(p.id === pal2.base.id && p.meta === pal2.base.meta, `corner at ${x},${y},${z} is ${p.id}:${p.meta}, not the base block`);
    }
  assert.ok(n > 20, `${n} corner cells`);
});

// the auto-lights on a large plot: added on top of the planned ones, and where they went
const BIG = { seed: 1, rooms: 8, storeyH: 6, roomH: 8, hubH: 8, corrH: 6, corridor: 4, door: 2, castlePlan: 'keep', castleTowers: 'square', lightSpacing: 4 };
const autoLit = S => {
  const { lays } = floorLays(S), m = build(lays, S, palette, []);
  computeLight(m);
  const before = m.vox.slice(), n = fixDarkSpots(m, lays[0], palette.light), st = lightStats(m, lays[0]);
  const { W, L } = m, y = m.floorY | 0, onGrid = [], off = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const f = x + W * (z + L * y);
    if (!m.outdoor || !m.outdoor[x + z * W] || before[f] === m.vox[f]) continue;
    const a = Math.min(x, W - 1 - x) % GROUND_GRID, b = Math.min(z, L - 1 - z) % GROUND_GRID;
    (a === b && (!a || a === GROUND_GRID / 2) ? onGrid : off).push([x, z]);
  }
  return { n, st, onGrid, off, W, L };
};
// Projecting stair towers (castle phase 5): settings for a base with them, and the stair steps inside the
// towers and elsewhere (a basement's flight aside)
const towerOf = extra => ({ ...base, rooms: 9, corridor: 4, door: 3, storeyH: 6, roomH: 8, hubH: 8, corrH: 6, ...extra });
const stepsIn = (m, g) => {
  const { W, L, H, vox, pal } = m; let inT = 0, out = 0;
  for (let y = m.floorY | 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const p = pal[vox[x + W * (z + L * y)]];
    if (!p || !/stairs/.test(p.id) || !p.fixed) continue;
    const s = g.sid[x + z * W]; if (s >= 0 && g.spaces[s].stairTower) inT++; else out++;
  }
  return { inT, out };
};
for (const [style, w, l, floors, n, extra] of [['cross', 96, 96, 2, 1], ['ring', 72, 64, 3, 2], ['spine', 104, 80, 4, 4], ['grid', 88, 96, 3, 2],
  ['ring', 88, 88, 3, 4, { symmetric: true }], ['spine', 112, 80, 2, 2, { mirror: true }], ['cross', 96, 88, 3, 2, { basement: true, basementH: 4, service: true, serviceH: 2 }], ['ring', 96, 80, 3, 2, { overhang: 3 }]]) {
  const parts = extra ? ` with ${Object.keys(extra).join(', ')}` : '';
  test(`stair towers (${style}, ${w}x${l}, ${floors} floors, ${n} asked${parts}): towers 7 × 7 inside stand out from the outer walls with a doorway on each floor, a spiral in each joins every floor, no stairs in the rooms, all reached and lit`, () => {
    const S = towerOf({ style, width: w, length: l, floors, stairTowers: String(n), ...extra });
    const { lays, m, list } = candidate(S);
    assert.deepEqual(list, [], 'passes the in-app checks');
    const g = lays[0], towers = g.spaces.filter(sp => sp.stairTower);
    assert.ok(towers.length >= 1 && towers.length <= Math.max(n, 4), `${towers.length} towers`);
    assert.equal(lays.stairTowers, towers.length);
    for (const t of towers) {
      const b = t.box;
      assert.equal((b.x1 - b.x0 + 1) * (b.z1 - b.z0 + 1), 49, 'inside 7 × 7');
      // walls round it, and a doorway 3 wide in exactly one side, into floor behind (the building)
      const ring = [];
      for (let x = b.x0 - 1; x <= b.x1 + 1; x++) ring.push([x, b.z0 - 1], [x, b.z1 + 1]);
      for (let z = b.z0; z <= b.z1; z++) ring.push([b.x0 - 1, z], [b.x1 + 1, z]);
      const doors = ring.filter(([x, z]) => g.type[x + z * g.W] === DOOR);
      assert.equal(doors.length, 3, `${t.name}: a doorway 3 wide`);
      assert.ok(ring.every(([x, z]) => [WALL, DOOR].includes(g.type[x + z * g.W])), `${t.name}: walled round`);
      // it stands outside the building: the side across from the doorway faces open ground
      const [dx, dz] = doors[1], nx = Math.sign(dx - (b.x0 + b.x1) / 2) * (Math.abs(dx - (b.x0 + b.x1) / 2) > 3 ? 1 : 0), nz = Math.sign(dz - (b.z0 + b.z1) / 2) * (Math.abs(dz - (b.z0 + b.z1) / 2) > 3 ? 1 : 0);
      assert.equal(g.type[dx + nx + (dz + nz) * g.W], FLOOR, `${t.name}: floor behind its doorway`);
    }
    // every floor pair the towers reach is joined in them, and the rooms have no stairs of their own
    const top = Math.max(...towers.map(t => lays.findLastIndex(ly => ly.spaces.some(u => u.stairTower === t.stairTower))));
    assert.ok(top >= 1, 'a tower rises at least two floors');
    const { inT, out } = stepsIn(m, g);
    assert.ok(inT > 0, 'steps in the towers');
    if (top === floors - 1 && !S.basement) assert.equal(out, 0, 'no stairs in the rooms');
    if (S.symmetric) for (const ly of lays) assert.ok(isSymmetric(ly), 'mirrored both ways, towers too');
    if (S.overhang) assert.ok(!lays.some(ly => ly.pad && ly.pad !== 8), 'no overhang with stair towers');
  });
}

test('stair towers start off (old plans build as before), only suit cross, ring, spine, grid and factory of 2 floors or more, and Randomize gives them to about one in four of those', () => {
  const S = towerOf({ style: 'ring', width: 72, length: 64, floors: 3 });
  const a = floorLays(S).lays, b = floorLays({ ...S, stairTowers: '0' }).lays;
  assert.ok(!a[0].spaces.some(sp => sp.stairTower) && a[0].W === b[0].W && a[0].W === 72, 'none, and the grid is the footprint');
  for (const style of ['pavilion', 'tower', 'village', 'castle']) assert.ok(!floorLays({ ...S, style, stairTowers: '2' }).lays[0].spaces.some(sp => sp.stairTower), `none on ${style}`);
  assert.ok(!floorLays({ ...S, floors: 1, stairTowers: '2' }).lays[0].spaces.some(sp => sp.stairTower), 'none on one floor');
  let fit = 0, on = 0;
  for (let i = 0; i < 300; i++) {
    const r = randomSettings(seeded(7000 + i), ['White lab']);
    const ok = r.floors > 1 && ['cross', 'ring', 'spine', 'grid'].includes(r.style);
    if (ok) fit++;
    if (r.stairTowers !== '0') { assert.ok(ok, `${r.style}, ${r.floors} floors`); on++; assert.equal(r.overhang, 0, 'no overhang with them'); }
  }
  assert.ok(on > fit * 0.12 && on < fit * 0.4, `${on} of ${fit}`);
  for (let i = 0, n = 0; n < 4 && i < 200; i++) {
    const S2 = randomSettings(seeded(7400 + i), ['White lab']);
    if (S2.stairTowers === '0') continue;
    n++;
    const r = candidate(S2);
    assert.deepEqual(r.list, [], `${S2.style} ${S2.width}x${S2.length}, ${S2.floors} floors, ${S2.stairTowers} towers`);
  }
});

// Machicolations, bartizans and a talus on buildings other than castles (phase 5)
const detailOf = extra => ({ ...base, rooms: 8, corridor: 4, door: 3, storeyH: 6, roomH: 8, hubH: 8, corrH: 6, ...extra });
const blocks = m => { let n = 0; for (const v of m.vox) if (v) n++; return n; };
const outside = ({ m, lays }) => {
  const g = lays[0], F = m.floorY | 0; let n = 0;
  for (let y = F + 2; y < m.H; y++) for (let i = 0; i < m.W * m.L; i++) if (g.type[i] === OUT && m.vox[i + m.W * m.L * y]) n++;
  return n;
};
for (const [style, w, l, floors, extra] of [['spine', 80, 64, 2], ['cross', 72, 72, 3], ['warehouse', 80, 96, 1], ['pavilion', 96, 104, 2], ['city', 96, 96, 2],
  ['ring', 88, 80, 3, { overhang: 2 }], ['grid', 96, 96, 2, { symmetric: true }], ['spine', 104, 80, 3, { stairTowers: '2' }], ['cross', 64, 64, 2, { crenels: '2-1' }]]) {
  const parts = extra ? ` with ${Object.keys(extra).join(', ')}` : '';
  test(`machicolations, bartizans and talus on a ${style} (${w}x${l}, ${floors} floors${parts}): the parapet juts out on corbels, square corners get turrets, the walls a sloped foot, and the plot grows to fit them`, () => {
    const S = detailOf({ style, width: w, length: l, floors, ...extra });
    const plain = candidate(S), all = candidate({ ...S, machicolations: true, bartizans: true, talus: true });
    assert.deepEqual(all.list, [], 'passes the in-app checks');
    assert.equal(all.m.seams.length, 0, 'no slope seams');
    // the plan stays the same, with room round it for what stands outside the walls
    const g0 = plain.lays[0], g = all.lays[0], d = (g.W - g0.W) / 2;
    assert.ok(d >= 0 && d <= 2 && g.L - g0.L === 2 * d, `padded by ${d}`);
    for (let z = 0; z < g0.L; z++) for (let x = 0; x < g0.W; x++) assert.equal(g.type[x + d + (z + d) * g.W], g0.type[x + z * g0.W]);
    let edge = 2;
    for (let i = 0; i < g.W * g.L; i++) if (g.type[i] !== OUT) { const x = i % g.W, z = (i / g.W) | 0; edge = Math.min(edge, x, z, g.W - 1 - x, g.L - 1 - z); }
    assert.ok(edge >= 2, 'two cells of open ground at least round the building');
    // each adds blocks outside the walls, above the ground: machicolations a ring round the roof, bartizans
    // 30 or more a corner
    const one = k => candidate({ ...S, [k]: true }), n0 = outside(plain);
    assert.ok(outside(one('machicolations')) > n0 + (g0.W + g0.L), 'machicolations add a ring of corbels and parapet');
    if (style !== 'city') assert.ok(outside(one('bartizans')) >= n0 + 4 * 30, 'four corner turrets or more');
    // the talus: shaped pieces on the ground against the outer walls, none before a doorway
    const m = all.m, F = m.floorY, { W, L } = m;
    let tal = 0, door = 0;
    for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
      const v = m.vox[x + W * (z + L * (F + 1))];
      if (!v || g.type[x + z * W] !== OUT || m.pal[v].shape == null) continue;
      if (![[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].some(([dx, dz]) => g.type[x + dx + (z + dz) * W] === WALL)) continue;
      tal++;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => g.type[x + dx + (z + dz) * W] === DOOR)) door++;
    }
    assert.ok(tal > g0.W + g0.L, `${tal} pieces of talus`);
    assert.equal(door, 0, 'doorways left clear');
    if (S.symmetric) for (const ly of all.lays) assert.ok(isSymmetric(ly), 'still mirrored both ways');
  });
}

test('machicolations, bartizans and talus start off on every building (old plans build as before), and Randomize switches machicolations and talus on for some others than castles, bartizans never', () => {
  const S = detailOf({ style: 'spine', width: 80, length: 64, floors: 2 });
  const a = candidate(S).m, b = candidate({ ...S, machicolations: false, bartizans: false, talus: false }).m;
  assert.equal(a.W, 80, 'no padding');
  assert.deepEqual([a.W, a.L, a.H, blocks(a)], [b.W, b.L, b.H, blocks(b)], 'builds as before');
  const on = { machicolations: 0, bartizans: 0, talus: 0 };
  let n = 0;
  for (let i = 0; i < 300; i++) {
    const r = randomSettings(seeded(7800 + i), ['White lab']);
    if (r.style === 'castle') continue;
    n++;
    for (const k of Object.keys(on)) if (r[k]) on[k]++;
    const locked = randomSettings(seeded(7800 + i), ['White lab'], { machicolations: false, bartizans: true });
    assert.ok(!locked.machicolations && locked.bartizans, 'a locked choice is kept');
  }
  for (const k of ['machicolations', 'talus']) assert.ok(on[k] > n * 0.05 && on[k] < n * 0.3, `${k} on ${on[k]} of ${n}`);
  assert.equal(on.bartizans, 0, 'no bartizans on a random base that is not a castle');
});

// Eight-sided rooms and lamps in parapets (phase 5)
import { darkRoof } from './ratchet-metrics.mjs';
// a room cut to eight sides: its box's four corner cells are not its floor, but the middle of each side is
const eightSided = (g, sp) => {
  const b = sp.box, T = (x, z) => g.type[x + z * g.W], mine = (x, z) => T(x, z) === FLOOR && g.sid[x + z * g.W] === sp.id;
  const cx = (b.x0 + b.x1) >> 1, cz = (b.z0 + b.z1) >> 1;
  return ![[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1]].some(([x, z]) => mine(x, z)) && mine(cx, b.z0 + 1) && mine(b.x0 + 1, cz);
};
const boxed = (g, sp) => {
  let x0 = 1e9, z0 = 1e9, x1 = -1, z1 = -1;
  for (let i = 0; i < g.W * g.L; i++) if (g.sid[i] === sp.id && g.type[i] === FLOOR) { const x = i % g.W, z = (i / g.W) | 0; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  return { ...sp, box: { x0, z0, x1, z1 } };
};
for (const [style, w, l, floors, shape, extra] of [['cross', 72, 72, 2, 'octagon'], ['ring', 88, 80, 2, 'octmixed'], ['spine', 96, 72, 3, 'octagon'], ['grid', 88, 64, 2, 'octagon'],
  ['pavilion', 96, 96, 2, 'octmixed'], ['city', 96, 96, 1, 'octagon'], ['grid', 96, 96, 2, 'octmixed', { symmetric: true }], ['spine', 104, 80, 2, 'octagon', { mirror: true }]]) {
  const parts = extra ? ` with ${Object.keys(extra).join(', ')}` : '';
  test(`eight-sided rooms (${style}, ${w}x${l}, ${floors} floors, ${shape}${parts}): rooms 7 or more across lose their corners at 45°, a mix keeps some rectangular, no domes, all reached and lit, no slope seams`, () => {
    const S = detailOf({ style, width: w, length: l, floors, roomShape: shape, ...extra });
    const { lays, m, list } = candidate(S);
    assert.deepEqual(list, [], 'passes the in-app checks');
    assert.equal(m.seams.length, 0, 'no slope seams');
    const g = lays[0], rooms = g.spaces.filter(sp => sp.kind !== 'corridor' && sp.area > 0).map(sp => boxed(g, sp)).filter(sp => sp.box.x1 - sp.box.x0 >= 6 && sp.box.z1 - sp.box.z0 >= 6);
    const cut = rooms.filter(sp => eightSided(g, sp));
    assert.ok(cut.length >= 1, `${cut.length} of ${rooms.length} rooms eight-sided`);
    if (shape === 'octagon') assert.ok(cut.length >= rooms.length * 0.6, `most rooms eight-sided (${cut.length} of ${rooms.length})`);
    assert.ok(!g.spaces.some(sp => sp.round), 'no circular rooms, so no domes');
    if (S.symmetric) for (const ly of lays) assert.ok(isSymmetric(ly), 'still mirrored both ways');
    if (S.mirror) for (const ly of lays) for (const ax of symAxes(S)) assert.ok(isMirrored(ly, ax), `still mirrored on ${ax}`);
  });
}

test('lamps in parapets: a lamp in the parapet every light spacing (in the merlons with battlements), fewer automatic lights on roofs and terraces, none without a parapet or with no light sources', () => {
  let dark0 = 0, dark1 = 0;
  const lamps = m => { const li = new Set(m.pal.map((p, i) => p && p.id === palette.light.id ? i : -1).filter(i => i >= 0)); let n = 0; for (const v of m.vox) if (li.has(v)) n++; return n; };
  for (const [style, extra] of [['spine', {}], ['grid', { massing: 'stepped', floors: 3 }], ['cross', { crenels: '2-1' }], ['warehouse', { machicolations: true }]]) {
    const S = detailOf({ style, width: 88, length: 72, floors: 2, parapet: true, roofSlope: false, ceilingLights: false, ...extra });
    const off = candidate(S), on = candidate({ ...S, parapetLamps: true });
    assert.deepEqual(on.list, [], `${style}: passes the in-app checks`);
    const per = 2 * (on.m.W + on.m.L) / S.lightSpacing;
    // with battlements every third merlon has a lamp already: the option puts them closer
    const added = lamps(on.m) - lamps(off.m);
    assert.ok(S.crenels ? added > 0 : added > per * 0.5, `${style}: ${added} lamps added (a ring of about ${Math.round(per)})`);
    const d0 = darkRoof(off.lays, off.m), d1 = darkRoof(on.lays, on.m);
    assert.deepEqual([d0, d1], [0, 0], `${style}: no dark roof spots, with or without them`);
    dark0 += off.m.roofLights; dark1 += on.m.roofLights;
  }
  assert.ok(dark1 < dark0 * 0.9, `fewer automatic roof lights in all (${dark0} -> ${dark1})`);
  const S = detailOf({ style: 'spine', width: 88, length: 72, floors: 2, parapetLamps: true });
  assert.equal(lamps(candidate({ ...S, parapet: false }).m), lamps(candidate({ ...S, parapet: false, parapetLamps: false }).m), 'none without a parapet');
  assert.equal(lamps(candidate({ ...S, noLights: true }).m), 0, 'none with no light sources');
});

test('eight-sided rooms and lamps in parapets start off (old plans build as before), and Randomize gives about one base in eight eight-sided rooms and one in three lamps', () => {
  const S = detailOf({ style: 'cross', width: 72, length: 72, floors: 2 });
  const a = candidate(S).m, b = candidate({ ...S, roomShape: 'rect', parapetLamps: false }).m;
  assert.deepEqual([a.W, a.L, a.H, blocks(a)], [b.W, b.L, b.H, blocks(b)], 'builds as before');
  let n = 0, oct = 0, lit = 0;
  for (let i = 0; i < 300; i++) {
    const r = randomSettings(seeded(8200 + i), ['White lab']);
    n++;
    if (/^oct/.test(r.roomShape)) { oct++; assert.notEqual(r.style, 'tower', 'wizard towers keep circular rooms'); }
    if (r.parapetLamps) lit++;
    const locked = randomSettings(seeded(8200 + i), ['White lab'], { roomShape: 'rect', parapetLamps: false });
    assert.ok(locked.roomShape === 'rect' && !locked.parapetLamps, 'a locked choice is kept');
  }
  assert.ok(oct > n * 0.05 && oct < n * 0.2, `eight-sided rooms on ${oct} of ${n}`);
  assert.ok(lit > n * 0.2 && lit < n * 0.45, `lamps on ${lit} of ${n}`);
});

// auto-lighting on roofs and terraces
import { roofTops, LIGHT_HEADROOM } from '../docs/js/build.js';
test('auto-lighting lights roofs and terraces: every roof spot ends lit by glowbrushed roof blocks, some on the grid, parapets and merlons too, mirrored on a mirrored plan', () => {
  let before = 0, after = 0;
  for (const [style, extra] of [['spine', { parapet: false }], ['grid', { massing: 'stepped', floors: 3 }], ['cross', { crenels: '2-1', parapetLamps: true }],
    ['castle', { castlePlan: 'keep' }], ['grid', { symmetric: true, parapet: false }], ['spine', { mirror: true, width: 104, length: 80 }]]) {
    const S = detailOf({ style, width: 88, length: 72, floors: 2, ceilingLights: false, ...extra });
    const { lays } = floorLays(S), m = build(lays, S, palette, []);
    const { W, L } = m, WL = W * L, name = `${style}${Object.keys(extra).length ? ` with ${Object.keys(extra).join(', ')}` : ''}`;
    computeLight(m);
    assert.equal(m.light.length, WL * (m.H + LIGHT_HEADROOM), 'light is worked out for the air above the top block');
    const d0 = darkRoof(lays, m), old = m.vox.slice(), roof0 = roofTops(m, lays[0]);
    const n = fixDarkSpots(m, lays[0], palette.light);
    const d1 = darkRoof(lays, m);
    before += d0; after += d1;
    assert.ok(d0 > 50, `${name}: dark roof before (${d0})`);
    assert.ok(m.roofLights > 0 && m.roofLights <= n, `${name}: ${m.roofLights} of ${n} lights on roofs`);
    assert.deepEqual(problems(lays, m, lightStats(m, lays[0]), S.origin), [], `${name}: passes the in-app checks`);
    // every roof spot is lit; roof lights are glowbrushed roof blocks; so are those in parapets and merlons
    const rt = roofTops(m, lays[0]), top = roofTops(m, lays[0], true);
    let grid = 0;
    const lit = [];
    for (let c = 0; c < WL; c++) {
      if (rt[c] >= 0) assert.ok(m.light[rt[c] + WL] >= 8, `${name}: roof spot ${c % W},${(c / W) | 0} lit`);
      const f = roof0[c];
      if (f < 0 || old[f] === m.vox[f]) continue;
      const p = m.pal[m.vox[f]];
      assert.ok(p.glow && p.shape == null && p.id === m.pal[old[f]].id, `${name}: a glowbrushed roof block at ${c % W},${(c / W) | 0}`);
      lit.push(c);
      const x = c % W, z = (c / W) | 0, a = Math.min(x, W - 1 - x) % GROUND_GRID, b = Math.min(z, L - 1 - z) % GROUND_GRID;
      if (a === b && (!a || a === GROUND_GRID / 2)) grid++;
    }
    assert.ok(grid > 0, `${name}: roof lights on the grid (${grid} of ${lit.length})`);
    let crests = 0;
    for (let c = 0; c < WL; c++) if (m.crest[c]) {
      let y = m.H - 1;
      while (y > 0 && !old[c + WL * y]) y--;
      const f = c + WL * y, p = m.pal[m.vox[f]], q = m.pal[old[f]];
      if (m.vox[f] !== old[f]) assert.ok(p.glow && p.shape == null && p.id === q.id && p.meta === q.meta, `${name}: a parapet's light is its own block, glowbrushed`);
      if (top[c] >= 0) assert.ok(m.light[top[c] + WL] >= 8, `${name}: parapet top ${c % W},${(c / W) | 0} lit`);
      crests++;
    }
    if (extra.crenels || style === 'castle') assert.ok(crests > 0, `${name}: has battlements`);
    // a roof light has its mirror image wherever the roof there is the same
    const axes = symAxes(S, W, L) || [];
    let pairs = 0;
    for (const c of lit) for (const ax of axes) {
      const x = c % W, z = (c / W) | 0, o = ax === 'x' ? W - 1 - x + z * W : x + (L - 1 - z) * W;
      if (roof0[o] < 0 || (roof0[o] / WL | 0) !== (roof0[c] / WL | 0) || old[roof0[o]] !== old[roof0[c]]) continue;
      assert.ok(m.pal[m.vox[roof0[o]]].glow, `${name}: the roof light at ${x},${z} is mirrored on ${ax}`);
      pairs++;
    }
    if (axes.length) assert.ok(pairs > lit.length * 0.8, `${name}: ${pairs} mirrored pairs checked of ${lit.length} roof lights`);
  }
  assert.ok(after < before * 0.05, `dark roof spots ${before} -> ${after}`);
});

// A grand entrance, a perimeter wall and a bent approach (phase 5)
const solidAtXYZ = (m, x, y, z) => !!m.vox[x + m.W * (z + m.L * y)];
const OUTV = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };
for (const [style, w, l, floors, extra] of [['cross', 72, 72, 2], ['ring', 80, 72, 3], ['spine', 96, 72, 2], ['grid', 80, 80, 1], ['pavilion', 88, 72, 2], ['tower', 48, 48, 3], ['spine', 96, 80, 2, { symmetric: true }]]) {
  const parts = extra ? ` with ${Object.keys(extra).join(', ')}` : '';
  test(`grand entrance (${style}, ${w}x${l}, ${floors} floors${parts}): a pylon 3 × 3 either side of an outside doorway, 3 above the wall, with a lamp, a lintel across the front, the doorway clear, all reached and lit`, () => {
    const S = detailOf({ style, width: w, length: l, floors, grandEntrance: true, ...extra });
    const { lays, m, list } = candidate(S);
    assert.deepEqual(list, [], 'passes the in-app checks');
    assert.equal(m.seams.length, 0, 'no slope seams');
    const g = lays[0], F = m.floorY | 0, lit = new Set(m.pal.map((p, i) => p && p.id === palette.light.id ? i : -1).filter(i => i >= 0));
    let built = 0;
    for (const e of g.entrances) {
      const [ox, oz] = OUTV[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0, ts = e.cells.map(([x, z]) => x * tx + z * tz);
      const t0 = Math.min(...ts), t1 = Math.max(...ts), [wx, wz] = e.cells[0];
      const at = (t, d) => [tx ? t : wx + ox * d, tz ? t : wz + oz * d];
      const col = (t, d) => { const [x, z] = at(t, d); let n = 0; for (let y = F + 1; y < m.H && solidAtXYZ(m, x, y, z); y++) n++; return n; };
      if (col(t0 - 2, 2) < 6 || col(t1 + 2, 2) < 6) continue;
      built++;
      for (const t of [t0 - 2, t1 + 2]) {
        assert.equal(col(t, 1), col(t, 3), 'the pylon is square: as tall at its front as at its back');
        const [x, z] = at(t, 3);
        let lamp = false; for (let y = F + 1; y < F + 12; y++) if (lit.has(m.vox[x + m.W * (z + m.L * y)])) lamp = true;
        assert.ok(lamp || S.noLights, 'a lamp in the front of each pylon');
      }
      // the doorway and the way out of it stay open up to the lintel
      for (let t = t0; t <= t1; t++) for (const d of [1, 2, 3]) for (let y = F + 1; y <= F + 3; y++) { const [x, z] = at(t, d); assert.ok(!solidAtXYZ(m, x, y, z), `the way out of the doorway is clear (${x},${y},${z})`); }
      const [lx, lz] = at(t0, 3);
      let y = F + 4; while (y < m.H && !solidAtXYZ(m, lx, y, lz)) y++;
      assert.ok(y < m.H, 'a lintel over the way in');
    }
    assert.ok(built >= 1, `${built} of ${g.entrances.length} doorways have pylons`);
  });
}

for (const [plan, w, l, extra] of [['keep', 80, 72, {}], ['keep', 96, 88, { portcullis: true, moat: true, drawbridge: true }], ['quad', 80, 72, { barbican: true, portcullis: true }], ['concentric', 128, 128, { moat: true }], ['wards', 96, 112, { portcullis: true }]]) {
  const parts = Object.keys(extra).length ? ` with ${Object.keys(extra).join(', ')}` : '';
  test(`grand entrance on a castle (${plan}, ${w}x${l}${parts}): pylons at the main doors only (keep, great hall, gates), none in the moat, the way in clear, all reached and lit`, () => {
    const S = castleOf({ castlePlan: plan, width: w, length: l, grandEntrance: true, ...extra });
    const { lays, m, list } = candidate(S);
    assert.deepEqual(list, [], 'passes the in-app checks');
    assert.equal(m.seams.length, 0, 'no slope seams');
    const g = lays[0], F = m.floorY | 0, nameOf = e => (g.spaces.find(s => s.id === e.space) || {}).name || '';
    const before = candidate({ ...S, grandEntrance: false }).m;
    const changed = new Set();
    for (let i = 0; i < m.vox.length; i++) if (m.vox[i] !== before.vox[i]) changed.add(i % (m.W * m.L));
    assert.ok(changed.size >= 18, `pylons built (${changed.size} columns changed)`);
    for (const c of changed) assert.notEqual(g.ground?.[c], GROUND.MOAT, 'nothing in the moat');
    let built = 0;
    for (const e of g.entrances) {
      const [ox, oz] = OUTV[e.side], tx = oz ? 1 : 0, tz = ox ? 1 : 0, ts = e.cells.map(([x, z]) => x * tx + z * tz);
      const t0 = Math.min(...ts), t1 = Math.max(...ts), [wx, wz] = e.cells[0];
      const at = (t, d) => [tx ? t : wx + ox * d, tz ? t : wz + oz * d];
      const [px, pz] = at(t0 - 2, 2);
      if (px < 0 || pz < 0 || px >= m.W || pz >= m.L || !changed.has(px + pz * m.W)) continue;
      built++;
      assert.match(nameOf(e), /^(Keep|Great Hall|Barbican|(Outer |Inner )?Gate Passage)/, `pylons only at a main door, not at ${nameOf(e)}`);
      for (let t = t0; t <= t1; t++) for (const d of [1, 2, 3]) for (let y = F + 1; y <= F + 3; y++) { const [x, z] = at(t, d); assert.ok(!solidAtXYZ(m, x, y, z), `the way in is clear (${x},${y},${z})`); }
    }
    assert.ok(built >= 1 && built <= 4, `${built} main doors of ${g.entrances.length} have pylons`);
  });
}

for (const [style, w, l, floors, extra] of [['cross', 72, 72, 2, {}], ['spine', 96, 72, 2, { bentApproach: true }], ['grid', 80, 80, 1, { bentApproach: true, grandEntrance: true }], ['ring', 72, 64, 2, { overhang: 2 }],
  ['tower', 48, 48, 3, {}], ['city', 96, 96, 1, {}], ['village', 96, 88, 1, {}], ['warehouse', 104, 96, 1, {}], ['suburb', 88, 88, 1, { bentApproach: true }]]) {
  const parts = Object.keys(extra).length ? ` with ${Object.keys(extra).join(', ')}` : '';
  test(`perimeter wall (${style}, ${w}x${l}, ${floors} floors${parts}): a wall on the plot's edge with posts and one gate, a paved yard or streets inside, a walk from the gate to the door, all reached and lit`, () => {
    const S = detailOf({ style, width: w, length: l, floors, perimeterWall: true, ...extra });
    const { lays, m, list } = candidate(S);
    assert.deepEqual(list, [], 'passes the in-app checks (the yard lit too)');
    assert.equal(m.seams.length, 0, 'no slope seams');
    const g = lays[0], F = m.floorY | 0, { W, L } = m, wall = g.wall, district = !!STYLES[style].district;
    assert.ok(wall && wall.gate.length >= 3, `a gate ${wall && wall.gate.length} wide`);
    const gate = new Set(wall.gate);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (x && z && x < W - 1 && z < L - 1) continue;
      const open = [1, 2, 3].every(y => !solidAtXYZ(m, x, F + y, z));
      if (gate.has(x + z * W)) assert.ok(open, `the gate is open (${x},${z})`);
      else assert.ok([1, 2, 3, 4].every(y => solidAtXYZ(m, x, F + y, z)), `the wall stands 4 high (${x},${z})`);
    }
    // the building stands well inside the wall
    let edge = 99;
    for (let i = 0; i < W * L; i++) if (g.type[i] !== OUT) { const x = i % W, z = (i / W) | 0; edge = Math.min(edge, x, z, W - 1 - x, L - 1 - z); }
    assert.ok(edge >= (district ? 2 : 10), `${edge} clear inside the wall`);
    if (district) return;
    // a walk from the gate to a doorway, along walk cells
    const seen = new Set(wall.gate), q = [...wall.gate];
    let door = false;
    while (q.length && !door) {
      const i = q.pop(), x = i % W, z = (i / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = x + dx + (z + dz) * W;
        if (x + dx < 0 || z + dz < 0 || x + dx >= W || z + dz >= L || seen.has(j)) continue;
        if (g.type[j] === DOOR) { door = true; break; }
        if (g.ground[j] === GROUND.WALK) { seen.add(j); q.push(j); }
      }
    }
    assert.ok(door, 'a walk leads from the gate to a doorway');
    if (S.bentApproach) {
      const e = g.entrances.find(en => en.side === wall.side), along = ([x, z]) => wall.side === 'N' || wall.side === 'S' ? x : z;
      const mid = c => c.reduce((a, cc) => a + along(cc), 0) / c.length;
      assert.ok(wall.bent && Math.abs(mid(wall.gate.map(i => [i % W, (i / W) | 0])) - mid(e.cells)) >= e.cells.length + 6, 'the gate is set off to one side of the door');
    }
  });
}

test('grand entrance, perimeter wall and bent approach start off (old plans build as before), no wall on castles, and Randomize gives them to some bases', () => {
  const S = detailOf({ style: 'cross', width: 72, length: 72, floors: 2 });
  const a = candidate(S).m, b = candidate({ ...S, grandEntrance: false, perimeterWall: false, bentApproach: false }).m;
  assert.deepEqual([a.W, a.L, a.H, blocks(a)], [b.W, b.L, b.H, blocks(b)], 'builds as before');
  const castle = castleOf({ perimeterWall: true, grandEntrance: true });
  assert.ok(!floorLays(castle).lays[0].wall, 'no perimeter wall on a castle');
  let n = 0, ge = 0, pw = 0, bent = 0, cn = 0, cge = 0;
  for (let i = 0; i < 300; i++) {
    const r = randomSettings(seeded(8600 + i), ['White lab']);
    n++;
    if (r.style === 'castle') { assert.ok(!r.perimeterWall && !r.bentApproach, 'no wall on castles'); cge += !!r.grandEntrance; cn++; }
    else if (STYLES[r.style].district) assert.ok(!r.grandEntrance && !r.bentApproach, 'no grand entrance or bent approach on other districts');
    if (r.bentApproach) assert.ok(r.perimeterWall, 'a bent approach only with a wall');
    ge += !!r.grandEntrance; pw += !!r.perimeterWall; bent += !!r.bentApproach;
    const locked = randomSettings(seeded(8600 + i), ['White lab'], { perimeterWall: false, grandEntrance: false });
    assert.ok(!locked.perimeterWall && !locked.grandEntrance && !locked.bentApproach, 'a locked choice is kept');
  }
  assert.ok(ge > n * 0.05 && ge < n * 0.2, `grand entrance on ${ge} of ${n}`);
  assert.ok(pw > n * 0.04 && pw < n * 0.18, `perimeter wall on ${pw} of ${n}`);
  assert.ok(bent > 0 && bent < pw, `bent approach on ${bent}`);
  assert.ok(cn < 10 || cge > 0, `grand entrance on ${cge} of ${cn} castles`);
});

// Water (phase 5e): pools, fountains, canals and footbridges, and a filled moat
const waterIn = m => { const out = []; for (let i = 0; i < m.vox.length; i++) if (m.vox[i] && m.pal[m.vox[i]].id === 'minecraft:water') out.push(i); return out; };
// every water block is held in: water or a block on each side and below, inside the plot, `margin` or more from its edge
const assertHeld = (m, margin, name) => {
  const { W, L, vox } = m, WL = W * L;
  for (const i of waterIn(m)) {
    const x = i % W, z = ((i / W) | 0) % L, y = (i / WL) | 0;
    assert.ok(x >= margin && z >= margin && x < W - margin && z < L - margin, `${name}: water at ${x},${y},${z} is ${margin} or more from the plot's edge`);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) assert.ok(y + dy >= 0 && vox[(x + dx) + W * ((z + dz) + L * (y + dy))], `${name}: the water at ${x},${y},${z} is held in (${dx},${dy},${dz})`);
  }
};
for (const [style, w, l, floors, extra, want] of [['town', 112, 112, 1, {}, 'canals'], ['suburb', 96, 112, 1, {}, 'pools'], ['warehouse', 120, 120, 1, {}, 'canals'], ['spine', 72, 64, 2, { perimeterWall: true }, 'fountains'],
  ['ring', 96, 88, 2, { center: 'courtyard' }, 'courts'], ['cross', 96, 96, 1, { perimeterWall: true, symmetric: true }, 'pools'], ['castle', 88, 88, 2, { castlePlan: 'keep', castleTowers: 'square' }, 'canals']]) {
  const parts = Object.keys(extra).length ? ` with ${Object.keys(extra).join(', ')}` : '';
  test(`water (${style}, ${w}x${l}, ${floors} floors${parts}): pools, fountains and canals with footbridges, 2 deep and flush with the ground, held in on every side and 2 or more from the plot's edge, all reached and lit`, () => {
    const S = detailOf({ style, width: w, length: l, floors, water: true, seed: 7, ...extra });
    const { lays, m, list } = candidate(S);
    assert.deepEqual(list, [], 'passes the in-app checks');
    assert.equal(m.seams.length, 0, 'no slope seams');
    assert.ok(m.water[want] > 0, `some ${want}: ${JSON.stringify(m.water)}`);
    assert.ok(m.floorY >= 2, 'the schematic goes 2 or more below the ground');
    assertHeld(m, 2, style);
    const F = m.floorY, { W, L } = m, WL = W * L;
    for (const i of waterIn(m)) { const y = (i / WL) | 0; assert.ok(y === F || y === F - 1, 'water only in the 2 layers up to the ground'); }
    if (S.symmetric) {
      const wet = new Set(waterIn(m));
      for (const i of wet) { const x = i % W, r = (i - x) + (W - 1 - x), z = ((i / W) | 0) % L, y = (i / WL) | 0, r2 = x + W * ((L - 1 - z) + L * y); assert.ok(wet.has(r) && wet.has(r2), `the water at ${x},${z} is mirrored`); }
    }
    // a footbridge's deck is ground to walk on, with water under it
    if (m.water.bridges) {
      let over = 0;
      for (let c = 0; c < WL; c++) { const top = m.pal[m.vox[c + WL * F]]; if (top && top.id !== 'minecraft:water' && m.pal[m.vox[c + WL * (F - 1)]]?.id === 'minecraft:water') over++; }
      assert.ok(over >= 12 * m.water.bridges, `footbridge decks over the water (${over} cells for ${m.water.bridges} bridges)`);
    }
  });
}

test('castle moat filled with water: 2 deep in the ditch, its top block open, held in by the banks, under the drawbridge, and no note to fill it', () => {
  const S = castleOf({ moat: true, drawbridge: true, moatWater: true });
  const { m, list } = candidate(S);
  assert.deepEqual(list, [], 'passes the in-app checks');
  assert.ok(m.water.moat > 0, 'the moat is filled');
  assertHeld(m, 1, 'moat');
  const { W, L } = m, WL = W * L, F = m.floorY;
  for (let c = 0; c < WL; c++) if (m.moat.bed[c]) {
    assert.equal(m.pal[m.vox[c + WL * (m.moat.y + 1)]]?.id, 'minecraft:water', 'water above the bed');
    assert.equal(m.pal[m.vox[c + WL * (m.moat.y + 2)]]?.id, 'minecraft:water', 'water 2 deep');
    assert.notEqual(m.pal[m.vox[c + WL * F]]?.id, 'minecraft:water', 'the top block of the ditch stays open');
  }
  assert.ok(!m.warnings.some(w => /moat is dry/.test(w)), 'no note to fill it');
  const dry = candidate({ ...S, moatWater: false }).m;
  assert.equal(waterIn(dry).length, 0, 'a dry moat has no water');
});

test('water and a filled moat start off (old plans build as before), and Randomize gives water to some bases with open ground and fills two moats in three', () => {
  const S = detailOf({ style: 'town', width: 112, length: 112, floors: 1 });
  const a = candidate(S).m, b = candidate({ ...S, water: false, moatWater: false }).m;
  assert.deepEqual([a.W, a.L, a.H, a.floorY, blocks(a)], [b.W, b.L, b.H, b.floorY, blocks(b)], 'builds as before');
  assert.equal(waterIn(a).length, 0, 'no water');
  let n = 0, wet = 0, moats = 0, filled = 0;
  for (let i = 0; i < 600; i++) {
    const r = randomSettings(seeded(9100 + i), ['White lab']);
    const open = !!STYLES[r.style].district || r.perimeterWall || r.center === 'courtyard';
    if (!open) assert.ok(!r.water, 'water only where there is open ground or a courtyard');
    else { n++; wet += !!r.water; }
    if (r.moat) { moats++; filled += !!r.moatWater; } else assert.ok(!r.moatWater, 'no water without a moat');
    const locked = randomSettings(seeded(9100 + i), ['White lab'], { water: false, moatWater: false });
    assert.ok(!locked.water && !locked.moatWater, 'a locked choice is kept');
  }
  assert.ok(wet > n * 0.12 && wet < n * 0.4, `water on ${wet} of ${n}`);
  assert.ok(moats < 5 || (filled > moats * 0.4 && filled < moats * 0.9), `${filled} of ${moats} moats filled`);
});

test('auto-lighting has no low cap: large bases that need hundreds of lights (a ring, a warehouse, a castle) end with no dark spot', () => {
  let most = 0;
  for (const [style, w, l, F] of [['ring', 144, 144, 3], ['warehouse', 136, 144, 3], ['castle', 144, 144, 2]]) {
    const { n, st } = autoLit({ ...BIG, style, width: w, length: l, floors: F });
    assert.equal(st.dark, 0, `${style}: ${st.dark} dark spots left after ${n} lights`);
    most = Math.max(most, n);
  }
  assert.ok(most > 400, `the largest needed ${most} (more than the old limit of 400)`);
});

test('auto-lighting outdoors starts from a grid: open ground gets lights on a diagonal grid counted from the plot\'s nearest edges, so a mirrored plan gets mirrored ones', () => {
  const S = { ...BIG, style: 'castle', width: 144, length: 136, floors: 2 };
  const { onGrid, off, st, W, L } = autoLit(S);
  assert.equal(st.dark, 0);
  assert.ok(onGrid.length > 50 && onGrid.length * 2 > off.length, `${onGrid.length} grid lights, ${off.length} others outdoors`);
  // the grid itself is the same seen from either side of the plot
  const key = new Set(onGrid.map(([x, z]) => x + ',' + z));
  const gridAt = (x, z) => { const a = Math.min(x, W - 1 - x) % GROUND_GRID, b = Math.min(z, L - 1 - z) % GROUND_GRID; return a === b && (!a || a === GROUND_GRID / 2); };
  for (const [x, z] of onGrid) assert.ok(gridAt(W - 1 - x, z) && gridAt(x, L - 1 - z), `the grid point ${x},${z} mirrors onto the grid`);
  assert.ok(key.size === onGrid.length);
});

test('districts: auto-lighting outdoors leaves no light block on the ground, even on grass paths and gravel; each light is a glowbrushed ground block', () => {
  const ground = {
    road: mk('minecraft:cobblestone', 0, { flags: 2 }), roadLine: mk('minecraft:double_stone_slab', 8), sidewalk: mk('minecraft:brick_block', 0),
    yard: mk('minecraft:gravel', 0, { flags: 2 }), green: mk('minecraft:grass', 0, { flags: 4 }), path: mk('etfuturum:grass_path', 0, { flags: 4 }),
    plaza: mk('minecraft:stonebrick', 0), lampPost: mk('minecraft:nether_brick_fence', 0, { flags: 4 }), streetLight: mk('minecraft:glowstone', 0, { light: 15 }),
  };
  for (const style of ['village', 'suburb', 'industrial']) {
    const S = { ...base, style, width: 96, length: 96, floors: 1, floorPlans: [] };
    const { lays } = floorLays(S);
    const m = build(lays, S, { ...palette, ...ground }, []);
    computeLight(m);
    const n = fixDarkSpots(m, lays[0], palette.light);
    const { W, L, vox, pal } = m;
    let hidden = 0;
    for (let i = 0; i < W * L; i++) {
      if (!m.outdoor[i]) continue;
      const p = pal[vox[i + W * L * m.floorY]];
      assert.ok(!p || p.id !== palette.light.id, `${style}: a light block on the ground at ${i % W},${(i / W) | 0}`);
      assert.ok(!p || !p.glow || !(p.flags & 4) && p.id !== 'minecraft:grass', `${style}: a glowbrushed partial block, or grass (its side would show on top)`);
      if (p && p.glow) hidden++;
    }
    assert.ok(n > 0 && hidden > 0, `${style}: ${n} lights added, ${hidden} hidden`);
    assert.equal(lightStats(m, lays[0]).dark, 0, `${style}: dark ground`);
  }
});

test('districts without light poles: no poles; the paving at each pole spot is glowbrushed instead, and with auto-lighting nothing outside is dark or a light block', () => {
  for (const style of ['city', 'town', 'warehouse']) {
    const S = { ...base, style, width: 96, length: 96, floors: 1, floorPlans: [], streetLamps: false };
    const { lays } = floorLays(S);
    const m = build(lays, S, palette, []);
    const { W, L, vox, pal } = m, F = m.floorY;
    assert.equal(m.poles, 0, `${style}: no poles`);
    assert.ok(m.groundLights > 0, `${style}: hidden ground lights`);
    let posts = 0, glow = 0;
    for (let i = 0; i < W * L; i++) {
      if (!m.outdoor[i]) continue;
      const above = pal[vox[i + W * L * (F + 1)]];
      if (above && above.id === (palette.lampPost || palette.pillar).id && pal[vox[i + W * L * (F + 3)]]?.light) posts++;
      if (pal[vox[i + W * L * F]]?.glow) glow++;
    }
    assert.equal(posts, 0, `${style}: a light pole`);
    assert.ok(glow >= m.groundLights, `${style}: ${glow} glowbrushed ground blocks`);
    computeLight(m);
    fixDarkSpots(m, lays[0], palette.light);
    for (let i = 0; i < W * L; i++) if (m.outdoor[i]) assert.notEqual(pal[vox[i + W * L * F]]?.id, palette.light.id, `${style}: a light block on the ground`);
    assert.equal(lightStats(m, lays[0]).dark, 0, `${style}: dark ground`);
  }
});

test('"Allow slope seams": the randomizer can tell the slope seam warning from every other problem', async () => {
  const { isSeamWarning } = await import('../docs/js/check.js');
  const src = readFileSync(new URL('../docs/js/build.js', import.meta.url), 'utf8');
  const line = src.split('\n').find(l => l.includes('model.seams.length') && l.includes('warnings.push'));
  assert.ok(line && isSeamWarning(line), 'the builder\'s slope seam warning is recognised');
  const others = src.split('\n').filter(l => l.includes('warnings.push') && l !== line);
  assert.ok(others.length > 3);
  for (const l of others) assert.ok(!isSeamWarning(l), `not a seam warning: ${l.trim().slice(0, 80)}`);
});

test('glowpainted dome lights: glowbrushed ceiling blocks on the inside of each dome, facing the room, and much brighter domes; none with the option off', () => {
  const res = {};
  for (const domeGlow of [false, true]) {
    const S = { ...base, style: 'cross', roomShape: 'round', roundRoof: 'dome', floors: 1, roomH: 8, width: 88, length: 88, floorPlans: [], domeGlow };
    const { lays } = floorLays(S); const m = build(lays, S, palette, []); computeLight(m);
    const { W, L, H, vox, pal, light } = m, l = lays[0], WL = W * L;
    let n = 0, sum = 0, glow = 0;
    for (let i = 0; i < WL; i++) {
      const sp = l.spaces[l.sid[i]]; if (!sp || !sp.round || l.type[i] !== FLOOR) continue;
      for (let y = 9; y < H; y++) {
        const j = i + WL * y, p = pal[vox[j]];
        if (p) {
          if (p.glow) {
            glow++;
            assert.ok(p.id === palette.ceiling.id && p.meta === palette.ceiling.meta, 'the ceiling block, glowbrushed');
            assert.ok(!vox[j - WL] || pal[vox[j - WL]].shape != null, 'it faces the room below (air, or a ceiling chamfer that lets light through)');
          }
          continue;
        }
        let roofed = false; for (let yy = y + 1; yy < H && !roofed; yy++) if (vox[i + WL * yy]) roofed = true;
        if (roofed) { n++; sum += light[j]; }
      }
    }
    res[domeGlow] = { glow, avg: sum / n };
  }
  assert.equal(res.false.glow, 0, 'no glowpainted blocks with the option off');
  assert.ok(res.true.glow > 50, `${res.true.glow} glowpainted dome blocks`);
  assert.ok(res.true.avg > res.false.avg + 1.5, `dome air light ${res.false.avg.toFixed(1)} → ${res.true.avg.toFixed(1)}`);
});

// ------------------------------------------------ wizard towers
test('wizard towers: a round tower and its turrets rise floor on floor, joined by 3 × 3 spiral stairs only; every room reachable and lit', () => {
  for (const [rooms, floors, w, l] of [[1, 3, 40, 40], [4, 4, 56, 48], [9, 5, 72, 64]]) {
    const S = { ...base, style: 'tower', rooms, floors, width: w, length: l, roomH: 6, storeyH: 6, roundRoof: 'spire', domeGlow: true, floorPlans: [] };
    const { lays } = floorLays(S);
    // every floor repeats the one below, but for the floor a hanging turret starts on
    for (let k = 1; k < floors; k++) if (k !== hangFrom(S)) assert.equal(lays[k], lays[k - 1], `floor ${k + 1} repeats the floor below`);
    const rs = lays[0].spaces.filter(s => s.kind === 'room' && s.area);
    assert.ok(rs.length >= 1 && rs.every(s => s.round), `${rooms} rooms: every tower is round`);
    if (rooms >= 4) assert.ok(rs.length >= 2, 'turrets beside the main tower');
    assert.deepEqual(lays[0].unreachable, []);
    const m = build(lays, S, palette, []);
    assert.deepEqual(m.warnings, [], `${rooms} rooms: ${m.warnings[0]}`);
    assert.equal(m.stairs.spiral, floors - 1, 'a spiral between every pair of floors');
    assert.equal(m.stairs.flight, 0, 'no straight flights');
    const can = walk(m, lays[0]);
    for (const st of m.storeys) for (const sp of rs) {
      const ok = [...Array(m.W * m.L).keys()].some(i => lays[0].sid[i] === sp.id && lays[0].type[i] === FLOOR && can(i % m.W, st.y + 1, (i / m.W) | 0));
      assert.ok(ok, `${sp.name} on floor ${st.k + 1} can be reached`);
    }
    computeLight(m); fixDarkSpots(m, lays[0], palette.light);
    assert.equal(lightStats(m, lays[0]).dark, 0);
  }
});

test('wizard tower spires: a steep cone over each top-floor round room, flaring past the walls, closed, with a glowing finial; in the room\'s accent unless a tower roof block is set', () => {
  for (const spireBlock of [null, mk('minecraft:nether_brick', 0)]) {
    const pal2 = spireBlock ? { ...palette, spire: spireBlock } : palette;
    const S = { ...base, style: 'cross', roomShape: 'round', roundRoof: 'spire', floors: 1, roomH: 8, width: 88, length: 88, floorPlans: [] };
    const { lays } = floorLays(S);
    const accs = [[]];
    const rooms = lays[0].spaces.filter(s => s.round && s.area);
    rooms.forEach((s, k) => { accs[0][s.id] = { accent: mk('etfuturum:concrete', 1 + k) }; });
    const m = build(lays, S, pal2, accs);
    const { W, L, H, vox, pal } = m, WL = W * L, l = lays[0];
    assert.equal(m.seams.length, 0, 'no slope seams');
    for (const sp of rooms) {
      const roof = spireBlock || accs[0][sp.id].accent;
      const isRoof = p => p && p.id === roof.id && p.meta === roof.meta && p.shape == null;
      let wallTop = 0, peak = 0, brim = 0, cells = 0;
      for (let i = 0; i < WL; i++) {
        if (l.sid[i] !== sp.id || l.type[i] !== FLOOR) continue;
        cells++;
        let top = -1, covered = false;
        for (let y = 0; y < H; y++) { const p = pal[vox[i + WL * y]]; if (isRoof(p)) { top = y; covered = true; } }
        assert.ok(covered, `${sp.name}: the spire covers every cell`);
        peak = Math.max(peak, top);
      }
      wallTop = m.storeys[0].y + 8 + 1;
      assert.ok(peak - wallTop >= Math.round(sp.round.r * 1.5), `${sp.name}: spire ${peak - wallTop} tall over radius ${sp.round.r}`);
      // the brim: roof blocks outside the walls
      for (let i = 0; i < WL; i++) if (l.type[i] === OUT && isRoof(pal[vox[i + WL * (wallTop + 1)]])) brim++;
      if (sp.kind === 'room') assert.ok(brim > 0, `${sp.name}: a brim past the walls`);   // the core is ringed by corridors
      // the finial's tip glows
      let tip = false;
      for (let i = 0; i < WL && !tip; i++) if (l.sid[i] === sp.id) for (let y = peak; y < H; y++) { const p = pal[vox[i + WL * y]]; if (p && (p.glow || p.light)) tip = true; }
      assert.ok(tip, `${sp.name}: a glowing finial`);
    }
  }
});

test('wizard towers: a hanging turret juts out from the second floor from the top or the top floor up, on a pointed corbel with nothing under it (no pillars), reachable, with its own spire; none with the option off', () => {
  // seed 3 starts it a floor below the top, seed 1 on the top floor
  for (const [rooms, floors, seed] of [[1, 3, 3], [4, 4, 3], [4, 4, 1], [4, 2, 3], [1, 6, 1]]) {
    const S = { ...base, style: 'tower', rooms, floors, width: 56, length: 56, roomH: 6, storeyH: 6, roundRoof: 'spire', floorPlans: [], seed };
    const { lays } = floorLays(S);
    const from = hangFrom(S);
    assert.equal(from, Math.max(1, floors - (seed === 3 ? 2 : 1)), `starts on floor ${from + 1} of ${floors}`);
    const hangOf = l => l.spaces.find(s => s.hanging && s.area);
    lays.forEach((l, k) => assert.equal(!!hangOf(l), k >= from, `floor ${k + 1}: hanging turret ${k >= from ? 'there' : 'absent'}`));
    const ht = hangOf(lays[from]);
    assert.ok(ht.round, 'the turret is round');
    const m = build(lays, S, palette, []);
    assert.deepEqual(m.warnings, []);
    assert.equal(m.supports, 0, 'no pillars');
    const { W, L, vox, pal } = m, WL = W * L, Y = m.storeys[from].y;
    // nothing below it on the floor under it, and the ground under it stays clear
    let cells = 0, deepest = 0;
    for (let i = 0; i < WL; i++) {
      if (lays[from].sid[i] !== ht.id || lays[from].type[i] !== FLOOR) continue;
      assert.equal(lays[from - 1].type[i], OUT, 'nothing built under the turret');
      cells++;
      let n = 0; while (vox[i + WL * (Y - 1 - n)] && Y - 1 - n > 0) n++;
      deepest = Math.max(deepest, n);
      assert.equal(vox[i + WL * m.floorY], 0, 'no pillar or anything else down at the ground');
    }
    assert.ok(cells > 20 && deepest >= Math.min(Math.round(ht.round.r), Y - m.floorY - 6), `a corbel ${deepest} deep under a turret of radius ${ht.round.r}`);
    assert.ok(deepest <= Y - m.floorY - 4, 'the corbel and its pendant stay clear of the ground');
    // reachable on every floor it is on, and a spire on top
    const can = walk(m, lays[0]);
    for (const st of m.storeys.slice(from)) assert.ok([...Array(WL).keys()].some(i => st.lay.sid[i] === ht.id && st.lay.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)), `turret on floor ${st.k + 1} reachable`);
    const c = [...Array(WL).keys()].find(i => lays[floors - 1].sid[i] === ht.id && Math.abs((i % W) + 0.5 - ht.round.ax) < 1 && Math.abs(((i / W) | 0) + 0.5 - ht.round.az) < 1);
    let roofed = 0;
    for (let y = m.storeys[floors - 1].y + 2; y < m.H; y++) if (vox[c + WL * y]) roofed++;
    assert.ok(roofed >= 5, `a spire over the turret (${roofed} blocks above its middle)`);
    assert.deepEqual(fallHazards(m, lays[0]).slice(0, 3), [], 'no unguarded drops');
    computeLight(m); fixDarkSpots(m, lays[0], palette.light);
    assert.equal(lightStats(m, lays[0]).dark, 0);
  }
  const off = floorLays({ ...base, style: 'tower', rooms: 4, floors: 4, width: 56, length: 56, storeyH: 6, floorPlans: [], hangTurrets: false }).lays;
  assert.ok(off.every(l => !l.spaces.some(s => s.hanging)), 'no hanging turret with the option off');
});

// Random mirrored districts with round rooms: when the plan is mirrored again after rooms are rounded, no
// building is left out, so no walls are left standing round an empty plot
test('mirrored districts with round rooms (random bases): every building keeps its floor, so no wall stands with no floor, doorway or opening beside it', () => {
  let s = 4242;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  const styles = Object.keys(STYLES).filter(k => STYLES[k].sym && STYLES[k].district);
  for (let t = 0; t < 40; t++) {
    const mode = t % 2 ? { mirror: true, symmetric: false } : { symmetric: true, mirror: false };
    const S = { ...randomSettings(rand, ['White lab'], { style: styles[t % styles.length], roomShape: t % 4 < 2 ? 'round' : 'mixed' }), ...mode };
    const { lays } = floorLays(S, new Array(S.floors).fill(0));
    // (a necropolis's pyramid fills the corners round its rooms with wall, so its faces rise from the whole square)
    const pb = lays.pyramid?.box, inPyr = (x, z) => pb && x >= pb.x0 && x <= pb.x1 && z >= pb.z0 && z <= pb.z1;
    lays.forEach((ly, k) => {
      const { W, L, type } = ly;
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        if (type[x + z * W] !== WALL || inPyr(x, z)) continue;
        // (the gap 1 wide between two buildings is filled with wall)
        const wall = (u, v) => u >= 0 && v >= 0 && u < W && v < L && type[u + v * W] === WALL;
        let ok = wall(x - 1, z) && wall(x + 1, z) || wall(x, z - 1) && wall(x, z + 1);
        for (let dz = -1; dz <= 1 && !ok; dz++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, zz = z + dz;
          if (xx >= 0 && zz >= 0 && xx < W && zz < L && [FLOOR, DOOR, VOID].includes(type[xx + zz * W])) { ok = true; break; }
        }
        assert.ok(ok, `${S.style} seed ${S.seed} (${mode.mirror ? 'one axis' : 'both axes'}), floor ${k + 1}: the wall at ${x},${z} has nothing inside it`);
      }
    });
  }
});

// No light sources: nothing in the build gives light, whatever the settings and the theme ask for
test('no light sources (random bases): no block gives light or glows, nothing is lit, the names say plain blocks, dark spots are not a problem, and the build keeps its shape but for light poles', () => {
  let s = 31337;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  const pal = { ...palette, streetLight: mk('chisel:glowstone', 0, { light: 15 }), lampPost: mk('minecraft:fence', 0),
    bar: mk('chisel:neonite', 6, { glow: true, label: 'Glowing Neonite' }), wall: mk('chisel:glowstone', 1, { light: 15 }) };   // even a wall that glows
  for (let t = 0; t < 16; t++) {
    const S = randomSettings(rand, ['White lab'], {});
    const { lays } = floorLays(S, new Array(S.floors).fill(0));
    const lit = build(lays, { ...S }, pal, lays.map(() => []));
    const m = build(lays, { ...S, noLights: true }, pal, lays.map(() => []));
    const name = `${S.style} seed ${S.seed}`;
    for (let i = 0; i < m.vox.length; i++) {
      const p = m.pal[m.vox[i]];
      if (!p) continue;
      assert.ok(!p.glow && !(p.light > 0), `${name}: ${p.label || p.id} at ${i} gives light`);
      assert.ok(!/^Glowing /.test(p.label || ''), `${name}: ${p.label} is named as glowing`);
    }
    computeLight(m);
    assert.equal(m.light.reduce((a, b) => Math.max(a, b), 0), 0, `${name}: nothing is lit`);
    // the same blocks are filled, except light poles, which are not built (and a temple's talud-tablero, which
    // makes way for the terrace lamps, so without them it is longer)
    if (!lit.poles && !(STYLES[S.style].pyramid && S.pyramidPlan === 'temple')) for (let i = 0; i < m.vox.length; i++) assert.equal(!!m.vox[i], !!lit.vox[i], `${name}: block ${i} filled alike`);
    assert.equal(m.poles, 0, `${name}: no light poles`);
    const st = lightStats(m, lays[0]);
    assert.ok(!problems(lays, m, st, S.origin, { noLights: true }).some(p => /dark/.test(p)), `${name}: dark spots are not a problem with no light sources`);
  }
});

test('wall light bars (random bases): on every straight wall panel the bars are spread evenly, mirrored about its middle and at most the light spacing apart', () => {
  let s = 2718;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  const wl = t => t === WALL || t === DOOR;
  let panels = 0;
  for (let t = 0; t < 20; t++) {
    const S = { ...randomSettings(rand, ['White lab'], {}), wallBars: true };
    const { lays } = floorLays(S, new Array(S.floors).fill(0));
    const m = build(lays, { ...S }, palette, lays.map(() => []));
    const { W, L, vox, pal } = m, Y = m.storeys[0].y, T = lays[0].type, sp = Math.max(2, S.lightSpacing | 0);
    const Tt = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? OUT : T[x + W * z];
    const blk = (x, z) => pal[vox[x + W * (z + L * (Y + 2))]];
    const isBar = p => !!p && p.id === palette.bar.id && p.meta === palette.bar.meta && p.shape == null;
    // 1: a plain wall running along x, 2: along z
    const dir = (x, z) => {
      if (Tt(x, z) !== WALL) return 0;
      const n4 = [Tt(x + 1, z), Tt(x - 1, z), Tt(x, z + 1), Tt(x, z - 1)];
      if (n4.includes(DOOR)) return 0;
      const h = wl(n4[0]) || wl(n4[1]), v = wl(n4[2]) || wl(n4[3]);
      return h && !v ? 1 : v && !h ? 2 : 0;
    };
    const check = cells => {
      if (cells.length < 3) return;
      const ps = cells.map(([x, z]) => blk(x, z));
      if (ps.some(p => !p || p.flags & 1 || p.shape != null)) return;       // glass skybridge sides, cut corners
      const n = cells.length, at = ps.flatMap((p, i) => isBar(p) ? [i] : []);
      const where = `${S.style} seed ${S.seed}: panel from ${cells[0]} (${n} long), bars at ${at}`;
      assert.ok(at.length > 0, `${where}: has bars`);
      for (const i of at) assert.ok(at.includes(n - 1 - i), `${where}: mirrored`);
      for (let k = 1; k < at.length; k++) assert.ok(at[k] - at[k - 1] <= sp, `${where}: at most ${sp} apart`);
      assert.ok(at[0] <= Math.ceil(sp / 2), `${where}: the end bars about half a step in`);
      panels++;
    };
    for (let z = 0; z < L; z++) { let c = []; for (let x = 0; x <= W; x++) { if (x < W && dir(x, z) === 1) c.push([x, z]); else { check(c); c = []; } } }
    for (let x = 0; x < W; x++) { let c = []; for (let z = 0; z <= L; z++) { if (z < L && dir(x, z) === 2) c.push([x, z]); else { check(c); c = []; } } }
  }
  assert.ok(panels > 200, `checked ${panels} panels`);
});

test('block catalogue from the game: real textures for nearly every block, and the game\'s own flags on known blocks', () => {
  const cat = JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url)));
  const F = cat.flags, at = new Map(cat.blocks.map(b => [`${b[0]}:${b[1]}`, b]));
  assert.ok(cat.blocks.length > 12000, `${cat.blocks.length} entries`);
  const approx = cat.blocks.filter(b => b[5] & F.approx).length;
  assert.ok(approx / cat.blocks.length < 0.03, `${approx} colours are guesses`);
  for (const b of cat.blocks) assert.ok(b[7] < cat.tiles, `${b[0]}:${b[1]} texture ${b[7]} is in the atlas`);
  const has = (k, f) => !!(at.get(k)[5] & f);
  assert.ok(at.get('minecraft:stone:0')[7] >= 0, 'stone has its texture');
  assert.ok(!has('minecraft:stone:0', F.partial | F.transparent | F.tileEntity | F.sides), 'stone: a plain full block');
  assert.ok(has('minecraft:glass:0', F.transparent) && !has('minecraft:glass:0', F.partial), 'glass: see-through, full');
  assert.ok(has('minecraft:quartz_stairs:0', F.partial), 'stairs: not a full block');
  assert.ok(has('minecraft:grass:0', F.sides) && !has('minecraft:grass:0', F.partial), 'grass: a full block, its sides differ');
  assert.ok(has('minecraft:chest:0', F.tileEntity), 'a chest is a tile entity');
  assert.ok(!has('chisel:lavastone:0', F.transparent), 'lavastone is solid, though drawn in the translucent pass');
  // a block named only in the game's creative list, not by the hand-written sources
  assert.ok(cat.blocks.filter(b => b[0] === 'minecraft:wool').length === 16, 'every wool colour');
});

import { buildMesh } from '../docs/js/free.js';
test('top textures: grass and the other ground blocks show their own top texture on upward faces, their side texture elsewhere', () => {
  const cat = JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url)));
  const tops = new Map((cat.tops || []).map(([id, meta, t]) => [`${id}:${meta}`, t]));
  const side = new Map(cat.blocks.map(b => [`${b[0]}:${b[1]}`, b[7]]));
  for (const k of ['minecraft:grass:0', 'minecraft:mycelium:0', 'minecraft:dirt:2', 'minecraft:farmland:0', 'etfuturum:grass_path:0']) {
    assert.ok(tops.has(k), `${k} has a top texture`);
    assert.ok(tops.get(k) >= 0 && tops.get(k) < cat.tiles, `${k}: its top texture is in the atlas`);
    assert.notEqual(tops.get(k), side.get(k), `${k}: its top is not its side`);
  }
  assert.equal(new Set(tops.values()).size, tops.size, 'each top is a texture of its own');
  // one grass block in the free view: the top face takes the top texture, the other five the side's
  const grass = { id: 'minecraft:grass', meta: 0, color: '6c9a3f', flags: 0, light: 0, tile: 5, top: 9 };
  const model = { W: 1, L: 1, H: 1, vox: new Uint8Array([1]), pal: [null, grass], floorY: 0 };
  const m = buildMesh(model, { tex: true, cols: 64, size: [1024, 1024], ground: false });
  const tileOf = i => Math.floor(m.solid.f[i * 5 + 3] * 1024 / 16);
  const byFace = new Map();
  for (let i = 0; i < m.solid.verts; i++) {
    const up = m.solid.f[i * 5 + 1] === 1, face = Math.floor(i / 4);
    if (!byFace.has(face)) byFace.set(face, { up: true, tiles: new Set() });
    const f = byFace.get(face); f.up = f.up && up; f.tiles.add(tileOf(i));
  }
  assert.equal(byFace.size, 6, 'six faces');
  for (const f of byFace.values()) assert.deepEqual([...f.tiles], [f.up ? 9 : 5], f.up ? 'the top face: the top texture' : 'a side or the bottom: the side texture');
});

import { hexLab, labHex, nearest, gradient as colourGradient, defaultFilters, dist as labDist } from '../docs/js/colour.js';
import { GRADIENT_PARTS, gradientStep } from '../docs/js/build.js';
const catRows = () => JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url))).blocks
  .map(b => ({ id: b[0], meta: b[1], label: b[2], group: b[3], color: b[4], flags: b[5], light: b[6], tile: b[7] ?? -1 }));

test('colour finder: hex to OKLab and back, nearest blocks closest first, exact colour first', () => {
  for (const h of ['000000', 'ffffff', '15808f', 'c0392b', '7a7b7a']) assert.equal(labHex(hexLab(h)), h);
  const rows = catRows();
  const white = rows.find(r => r.id === 'etfuturum:concrete' && r.meta === 0);
  const res = nearest(white.color, rows, 40);
  assert.equal(res[0].d, 0, 'an exact colour match comes first');
  for (let i = 1; i < res.length; i++) assert.ok(res[i].d >= res[i - 1].d, 'closest first');
  const on = defaultFilters();
  for (const { row } of res) assert.ok(!(row.flags & 4) && !(row.flags & 1) && !row.light, `${row.label}: passes the default filters`);
});

test('gradient maker: the stops stay at the ends, steps are all different and run evenly from one colour to the other', () => {
  const rows = catRows();
  const at = (id, meta) => rows.find(r => r.id === id && r.meta === meta);
  for (const [a, b] of [[at('etfuturum:concrete', 0), at('etfuturum:concrete', 15)], [at('etfuturum:concrete', 14), at('etfuturum:concrete', 4)]]) {
    for (const n of [3, 6, 10]) {
      const st = colourGradient([a, b], n, rows);
      assert.equal(st.length, n);
      assert.ok(st[0] === a && st[n - 1] === b, 'stops at the ends');
      const keys = st.map(r => `${r.id}:${r.meta}`);
      // repeats only next to each other (a step with no close block widens its neighbour's band)
      for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (keys[i] === keys[j]) assert.ok(keys.slice(i, j + 1).every(k => k === keys[i]), `${keys}: no jump back`);
      // each step is nearer its own place on the line than the stops' distance over the steps, give or take
      const A = hexLab(a.color), B = hexLab(b.color), D = labDist(A, B);
      for (let k = 1; k < n - 1; k++) {
        const t = k / (n - 1), want = A.map((v, i) => v + (B[i] - v) * t);
        assert.ok(labDist(hexLab(st[k].color), want) <= Math.max(0.04, D / (n - 1)) + 1e-9, `${a.label} → ${b.label}, ${n} steps: step ${k} ${st[k].label} close to its colour`);
      }
    }
  }
});

test('gradients in the build (random bases): every part gets its steps, the shape never changes, bands rise steadily, mirrored plans stay mirrored, and no gradients changes nothing', () => {
  let s = 31337;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  const steps = key => [0, 1, 2, 3, 4].map(i => mk('grad:' + key, i));
  const seen = new Set();
  let shapesFollowed = 0;
  for (let t = 0; t < 8; t++) {
    const S = randomSettings(rand, ['White lab'], t % 2 ? { symmetric: true } : {});
    const { lays } = floorLays(S, new Array(S.floors).fill(0));
    const blend = ['bands', 'dither', 'noise'][t % 3];
    const gradients = Object.fromEntries(GRADIENT_PARTS.map(p => [p.key, { steps: steps(p.key), dir: p.dirs[0], blend }]));
    const m0 = build(lays, { ...S }, palette, lays.map(() => []));
    const mE = build(lays, { ...S, gradients: {} }, palette, lays.map(() => []));
    assert.deepEqual(Array.from(mE.vox, v => mE.pal[v] && `${mE.pal[v].id}:${mE.pal[v].meta}`), Array.from(m0.vox, v => m0.pal[v] && `${m0.pal[v].id}:${m0.pal[v].meta}`), 'no gradients: the same build');
    const m = build(lays, { ...S, gradients }, palette, lays.map(() => []));
    const W = m.W, L = m.L, where = `${S.style} seed ${S.seed} (${blend})`;
    const isG = p => !!p && p.id.startsWith('grad:');
    const roles = new Set(['wall', 'floor', 'ceiling', 'accent'].map(k => palette[k] && `${palette[k].id}:${palette[k].meta}`));
    let mis = 0, mis0 = 0;
    const ax = (symAxes(S, W, L) || []).filter(a => a === 'x' || S.style !== 'necropolis');   // (a necropolis mirrors side to side only)
    for (let i = 0; i < m.vox.length; i++) {
      const p = m.pal[m.vox[i]], o = m0.pal[m0.vox[i]];
      assert.equal(!!p, !!o, `${where}: the same shape`);
      if (isG(p)) {
        seen.add(p.id);
        if (o.shape != null) {
          // a slope, or a shape cut for the part's own block, beside an upright gradient takes its step and
          // keeps its shape; floors and ceilings leave their chamfers to the walls
          assert.equal(p.shape, o.shape, `${where}: a shape keeps its shape`);
          assert.ok(o.cut === 'slope' || roles.has(`${o.id}:${o.meta}`), `${where}: only slopes and the parts' own shapes follow, not ${o.cut} (${p.id})`);
          assert.ok(!/^grad:(floor|ceiling)$/.test(p.id), `${where}: floor and ceiling gradients leave shapes alone (${p.id})`);
          shapesFollowed++;
        // (a pyramid's faces are of the Slopes block, their capstone of the light bar block, where no Tower roofs block is set)
        } else assert.ok(roles.has(`${o.id}:${o.meta}`) || (p.id === 'grad:spire' && m.wedges && STYLES[S.style].pyramid && [palette.slope, palette.base, palette.bar].some(b => b && b.id === o.id && (b.meta | 0) === (o.meta | 0))), `${where}: only the parts' own blocks change, not ${o.id}:${o.meta} (${p.id})`);
        const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0;
        for (const a of ax) {
          const j = a === 'x' ? (W - 1 - x) + W * (z + L * y) : x + W * ((L - 1 - z) + L * y);
          const q = m.pal[m.vox[j]], q0 = m0.pal[m0.vox[j]];
          if (!q || q.id !== p.id || q.meta !== p.meta) { mis++; if (!q0 || q0.id !== o.id || q0.meta !== o.meta) mis0++; }
        }
      }
    }
    // (a slope between two differently stepped blocks takes one of them, not always the mirrored one: a few, more on a pyramid's many edges)
    assert.ok(mis - mis0 <= (STYLES[S.style].pyramid ? 48 : 16), `${where}: mirrored plans stay mirrored (${mis - mis0} new mismatches)`);
  }
  for (const p of ['wall', 'floor', 'ceiling']) assert.ok(seen.has('grad:' + p), `${p} gradient used`);
  assert.ok(shapesFollowed > 200, `${shapesFollowed} slopes took their gradient's step`);
  // bands up each storey: going up a wall, the step never goes back
  for (let t = 0; t < 4; t++) {
    const S = randomSettings(rand, ['White lab'], {});
    const { lays } = floorLays(S, new Array(S.floors).fill(0));
    const m = build(lays, { ...S, gradients: { wall: { steps: steps('wall'), dir: 'up', blend: 'bands' } } }, palette, lays.map(() => []));
    const W = m.W, L = m.L;
    let cols = 0;
    for (let c = 0; c < W * L; c++) {
      let last = -1, any = false;
      for (let y = 0; y < m.vox.length / (W * L); y++) {
        const p = m.pal[m.vox[c + W * L * y]];
        if (p && p.id === 'grad:wall') { assert.ok(p.meta >= last, `${S.style} seed ${S.seed}: wall bands rise steadily`); last = p.meta; any = true; }
      }
      cols += any;
    }
    assert.ok(cols > 20, `${cols} wall columns`);
  }
  // the step picker: bands cover every step once, in order; dither and noise only mix neighbouring steps
  for (const blend of ['bands', 'dither', 'noise']) {
    const got = new Set();
    for (let k = 0; k <= 100; k++) for (let x = 0; x < 4; x++) {
      const t = k / 100, st = gradientStep(t, 5, blend, x, k, 3, false, 99);
      got.add(st);
      assert.ok(Math.abs(st - t * 4) <= 1, `${blend}: step ${st} at ${t}`);
    }
    assert.equal(got.size, 5, `${blend}: every step used`);
  }
});

import { makePalette, paletteTargets, gradientEnd, PALETTE_ROLES, SCHEMES, passes as colourPasses, setOtherGroup } from '../docs/js/colour.js';
test('palette generator: a block for every part from one colour, in the scheme\'s hues, details stepping the right way, picks by hand kept', () => {
  const cat = JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url)));
  setOtherGroup(cat.groups.indexOf('Other'));
  const rows = catRows();
  const on = { ...defaultFilters(), same: true, build: true };
  const L = r => hexLab(r.color)[0], hue = lab => Math.atan2(lab[2], lab[1]) * 180 / Math.PI;
  const angle = (a, b) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; };
  for (const hex of ['e4eaeb', '15808f', '8b5a2b', '2a2a30', '6a3d9a', 'b03a2e']) {
    for (const scheme of Object.keys(SCHEMES)) {
      const p = makePalette(hex, rows, { scheme, on });
      const where = `#${hex} ${scheme}`;
      for (const { key } of PALETTE_ROLES) {
        const r = p[key];
        assert.ok(r, `${where}: ${key} has a block`);
        if (key === 'stairs') assert.ok(/stairs/i.test(r.label), `${where}: stairs are stairs (${r.label})`);
        else assert.ok(colourPasses(r, on), `${where}: ${key} ${r.label} passes the filters`);
      }
      assert.deepEqual(makePalette(hex, rows, { scheme, on }), p, `${where}: the same every time`);
      // details: darker than the walls on pale walls, lighter on dark ones
      const dark = hexLab(hex)[0] < 0.4;
      for (const k of ['frame', 'subFloor']) assert.ok(dark ? L(p[k]) > L(p.wall) : L(p[k]) < L(p.wall), `${where}: ${k} steps ${dark ? 'lighter' : 'darker'} than the walls`);
      // the accent stands out from the walls
      assert.ok(labDist(hexLab(p.accent.color), hexLab(p.wall.color)) > 0.08, `${where}: the accent stands out`);
    }
    // complementary: the accent's target hue is opposite the walls'
    const t = paletteTargets(hex, 'complementary');
    if (Math.hypot(t.wall[1], t.wall[2]) > 0.03) assert.ok(angle(hue(t.accent), hue(t.wall)) > 170, `#${hex}: complementary accent opposite`);
  }
  // a block picked by hand stays; parts not asked for are left out; other seeds stay close
  const rows2 = rows;
  const pin = rows2.find(r => r.id === 'etfuturum:concrete' && r.meta === 0);
  const p = makePalette('15808f', rows2, { on, pins: { wall: pin }, roles: ['wall', 'floor', 'accent'] });
  assert.equal(p.wall, pin);
  assert.deepEqual(Object.keys(p).sort(), ['accent', 'floor', 'wall']);
  const want = paletteTargets('15808f');
  for (let seed = 1; seed < 6; seed++) {
    const q = makePalette('15808f', rows2, { on, seed });
    const q0 = makePalette('15808f', rows2, { on });
    for (const k of ['wall', 'floor', 'ceiling']) assert.ok(labDist(hexLab(q[k].color), want[k]) <= labDist(hexLab(q0[k].color), want[k]) + 0.05, `seed ${seed}: ${k} close to its colour`);
  }
  // a gradient end is another block, clearly lighter or darker
  for (const k of ['wall', 'floor']) {
    const pp = makePalette('8b5a2b', rows, { on });
    const e = gradientEnd(pp[k], pp.accent, rows, { on });
    assert.ok(e && !(e.id === pp[k].id && e.meta === pp[k].meta), 'another block');
    assert.ok(Math.abs(L(e) - L(pp[k])) > 0.1, `${k}: the end ${e.label} is clearly lighter or darker`);
  }
});

test('gradients and slopes (random bases): no slope beside a wall or tower gradient is left in the old block, and each takes the step for its own height', () => {
  let s = 777;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  let checked = 0;
  for (let t = 0; t < 12; t++) {
    const S = randomSettings(rand, ['White lab'], t % 3 === 1 ? { symmetric: true } : t % 3 === 2 ? { style: 'tower' } : {});
    const { lays } = floorLays(S, new Array(S.floors).fill(0));
    const dir = ['storey', 'up', 'outside'][t % 3], blend = t % 2 ? 'bands' : 'dither';
    const gradients = { wall: { steps: [0, 1, 2, 3, 4].map(i => mk('grad:wall', i)), dir, blend }, towerWall: { steps: [0, 1, 2, 3].map(i => mk('grad:towerWall', i)), dir: 'each', blend } };
    const m = build(lays, { ...S, gradients }, palette, lays.map(() => []));
    const W = m.W, L = m.L, H = m.vox.length / (W * L), where = `${S.style} seed ${S.seed} (${dir}, ${blend})`;
    const at = (x, y, z) => x < 0 || z < 0 || y < 0 || x >= W || z >= L || y >= H ? null : m.pal[m.vox[x + W * (z + L * y)]];
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const p = at(x, y, z);
      if (!p || p.shape == null || p.cut !== 'slope' || p.glow) continue;
      let beside = false;
      for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const q = at(x + dx, y + dy, z + dz);
        if (q && q.shape == null && q.id.startsWith('grad:')) beside = true;
      }
      if (!beside) continue;
      checked++;
      assert.ok(p.id.startsWith('grad:'), `${where}: the slope at ${x},${y},${z} takes the gradient, not ${p.id}:${p.meta}`);
    }
    // bands: up a wall, slopes and plain blocks together never step back
    if (blend === 'bands' && dir !== 'outside') for (let c = 0; c < W * L; c++) {
      let last = -1;
      for (let y = 0; y < H; y++) {
        const p = m.pal[m.vox[c + W * L * y]];
        if (p && p.id === 'grad:wall') { if (dir === 'up') assert.ok(p.meta >= last, `${where}: slopes keep the bands rising`); last = p.meta; }
      }
    }
  }
  assert.ok(checked > 1000, `${checked} slopes beside a gradient`);
});

test('angled room corners (random bases): the skirting, accent bands and trim of the walls run on through the corner slopes, inside as outside', () => {
  let s = 9090;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  // stripes in blocks of their own, so a band is told apart from the pillars and the slopes
  const pal = { ...palette, skirting: mk('stripe:skirting', 0), accent: mk('stripe:accent', 0), trim: mk('stripe:trim', 0, { glow: true }), slope: mk('cut:slope', 0) };
  const key = p => p && `${p.id}:${p.meta}:${p.glow ? 1 : 0}`;
  let carried = 0, plain = 0;
  for (let t = 0; t < 12; t++) {
    const S = { ...randomSettings(rand, ['White lab'], {}), bands: true, bevel: true, shapes: true, ridgeLines: false };   // (ridge lines glow the outside corners)
    const { lays } = floorLays(S, new Array(S.floors).fill(0));
    const m = build(lays, S, pal, lays.map(() => []));
    const W = m.W, L = m.L, H = m.vox.length / (W * L), where = `${S.style} seed ${S.seed}`;
    const at = (x, y, z) => x < 0 || z < 0 || y < 0 || x >= W || z >= L || y >= H ? null : m.pal[m.vox[x + W * (z + L * y)]];
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const p = at(x, y, z);
      if (!p || p.shape !== SHAPE.roof || !(p.side >= 2)) continue;   // an upright corner cut
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => at(x + dx, y, z + dz)).filter(q => q && q.shape == null);
      const stripe = n.filter(q => q.id.startsWith('stripe:'));
      if (stripe.length >= 2 && key(stripe[0]) === key(stripe[1])) {
        assert.equal(key(p), key(stripe[0]), `${where}: the corner cut at ${x},${y},${z} carries the band beside it`);
        carried++;
      } else if (p.id === 'cut:slope') plain++;
    }
  }
  assert.ok(carried > 1000 && plain > 1000, `${carried} corner cuts carry a band, ${plain} are plain slope`);
});

test('wall gradient over the whole outside (random bases): the outside base, skirting and pillars join the walls, one run from ground to roof, shapes kept, mirrored plans stay mirrored', () => {
  let s = 4242;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  const steps = [0, 1, 2, 3, 4, 5, 6, 7].map(i => mk('grad:wall', i));
  const key = p => p && `${p.id}:${p.meta}:${p.shape ?? ''}`;
  const allowed = new Set(['wall', 'base', 'skirting', 'pillar'].map(k => key(palette[k])));
  let joined = 0, mirrored = 0;
  for (let t = 0; t < 10; t++) {
    const S = randomSettings(rand, ['White lab'], { floors: 2 + t % 3, ...(t % 2 ? { symmetric: true } : {}) });
    const { lays } = floorLays(S, new Array(S.floors).fill(0));
    const m0 = build(lays, { ...S }, palette, lays.map(() => []));
    const m = build(lays, { ...S, gradients: { wall: { steps, dir: 'outside', blend: 'bands' } } }, palette, lays.map(() => []));
    const W = m.W, L = m.L, H = m.vox.length / (W * L), where = `${S.style} seed ${S.seed}`;
    const storeyOf = y => { let k = 0; for (const st of m.storeys) if (y >= st.y) k = st.k; return k; };
    const outNear = (x, z, k) => k >= 0 && k < lays.length && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => {
      const X = x + dx, Z = z + dz;
      return X < 0 || Z < 0 || X >= W || Z >= L || lays[k].type[X + W * Z] === OUT;
    });
    for (let i = 0; i < m.vox.length; i++) {
      const p = m.pal[m.vox[i]], o = m0.pal[m0.vox[i]];
      assert.equal(!!p, !!o, `${where}: the same shape`);
      if (!p || !p.id.startsWith('grad:')) continue;
      if (o.shape != null) {
        assert.equal(p.shape, o.shape, `${where}: a shape keeps its shape`);
        assert.ok(['slope', 'wall', 'base', 'skirting', 'pillar'].includes(o.cut), `${where}: only slopes and the outside's own shapes follow, not ${o.cut}`);
        continue;
      }
      assert.ok(allowed.has(key(o)), `${where}: only plain wall, base, skirting and pillar blocks change, not ${key(o)}`);
      if (o.meta !== palette.wall.meta) {
        const x = i % W, z = ((i / W) | 0) % L, k = storeyOf((i / (W * L)) | 0);
        assert.ok(outNear(x, z, k) || outNear(x, z, k - 1), `${where}: base, skirting and pillars join only on the outside (${x},${z})`);
        joined++;
      }
    }
    // one run from ground to roof: going up any column the step never goes back, and the steps span the range
    const seen = new Set();
    for (let c = 0; c < W * L; c++) {
      let last = -1;
      for (let y = 0; y < H; y++) {
        const p = m.pal[m.vox[c + W * L * y]];
        if (p && p.id === 'grad:wall') { assert.ok(p.meta >= last, `${where}: steps rise steadily up the outside`); last = p.meta; seen.add(p.meta); }
      }
    }
    assert.ok(seen.has(0) && seen.has(7), `${where}: the run covers every step (${[...seen]})`);
    // mirrored plans stay mirrored (beyond what the plain build already has); a plan only mirrored in part
    // (pavilion hallways) has outsides that differ from side to side
    if (lays.every(isSymmetric)) mirrored++;
    for (const a of lays.every(isSymmetric) ? symAxes(S, W, L) || [] : []) {
      let extra = 0;
      for (let i = 0; i < m.vox.length; i++) {
        const p = m.pal[m.vox[i]];
        if (!p || !p.id.startsWith('grad:')) continue;
        const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0;
        const j = a === 'x' ? (W - 1 - x) + W * (z + L * y) : x + W * ((L - 1 - z) + L * y);
        const q = m.pal[m.vox[j]], o = m0.pal[m0.vox[i]], q0 = m0.pal[m0.vox[j]];
        if (key(q) !== key(p) && key(q0) === key(o)) extra++;
      }
      assert.ok(extra <= (STYLES[S.style].pyramid ? 48 : 16), `${where}: mirrored (${extra} new mismatches)`);
    }
  }
  assert.ok(joined > 500, `${joined} outside base, skirting and pillar blocks joined the gradient`);
  assert.ok(mirrored >= 2, `${mirrored} mirrored bases checked`);
});

// ---------------------------------------------------------------- odd room sizes
import { oddSize } from '../docs/js/layout.js';
import { evenRooms } from '../docs/js/oddrooms.js';

test('odd room sizes: the footprint is made odd (a block bigger, or smaller at the largest); off, nothing changes', () => {
  assert.deepEqual([64, 65, 88, 299, 300, 399, 400].map(oddSize), [65, 65, 89, 299, 301, 399, 399]);
  const on = generate({ ...base, width: 88, length: 64, oddRooms: true });
  assert.deepEqual([on.W, on.L], [89, 65]);
  const off = generate({ ...base, width: 88, length: 64 }), off2 = generate({ ...base, width: 88, length: 64, oddRooms: false });
  assert.deepEqual([off.W, off.L], [88, 64]);
  assert.deepEqual(off.type, off2.type);
  assert.ok(evenRooms(off).length > 0, 'the plain plan has even rooms to fix');
  assert.deepEqual(evenRooms(on), []);
});

test('odd room sizes: every room of every style comes out an odd number of blocks across, both ways, and every room is still reachable', () => {
  let s = 4242;
  const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  let rooms = 0;
  // (not a tomb: its levels keep the plot, so they line up along its axis, and odd room sizes don't apply)
  for (const style of Object.keys(STYLES).filter(k => !STYLES[k].tomb)) for (let k = 0; k < 3; k++) {
    const S = { ...randomSettings(rand, ['White lab'], { style }), oddRooms: true, pyramidRooms: 'chambers' };   // (a pyramid's other floor plans can leave narrow rooms even; the page says so)
    const { lays } = floorLays(S);
    for (const ly of new Set(lays)) {
      const name = `${style} (seed ${S.seed}), floor ${ly.floor + 1}`;
      assert.deepEqual(evenRooms(ly).map(id => ly.spaces[id].name), [], name);
      assert.deepEqual(ly.unreachable, [], name);
      rooms += ly.spaces.filter(sp => sp.area && sp.kind !== 'corridor').length;
    }
  }
  assert.ok(rooms > 300, `${rooms} rooms checked`);
});

for (const style of ['cross', 'ring', 'spine', 'grid']) for (const [w, l, rooms, floors, extra] of [[88, 88, 9, 2, { roomShape: 'mixed' }], [96, 72, 10, 3, { atrium: 2 }]]) {
  for (const [label, mode] of [['symmetric', { symmetric: true }], ['mirror one axis', { mirror: true }]]) {
    test(`odd room sizes, ${label} (${symName(style, w, l, rooms, floors, extra)}): every room odd, every floor still mirrors and works`, () => {
      symmetricWorks(style, w, l, rooms, floors, { ...extra, oddRooms: true }, mode);
      const { lays } = floorLays({ ...base, style, width: w, length: l, rooms, floors, storeyH: 6, lightSpacing: 5, ...extra, oddRooms: true, ...mode });
      for (const ly of new Set(lays)) assert.deepEqual(evenRooms(ly).map(id => ly.spaces[id].name), [], `floor ${ly.floor + 1}`);
    });
  }
}

test('randomizer: about one base in five gets odd room sizes, picked from the seed so every other pick stays the same; a locked setting is kept', () => {
  const run = fixed => { let s = 99; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; return Array.from({ length: 400 }, () => randomSettings(rand, ['White lab'], fixed)); };
  const free = run({}), off = run({ oddRooms: false }), on = run({ oddRooms: true });
  const n = free.filter(r => r.oddRooms).length;
  assert.ok(n > 50 && n < 120, `${n} of 400 with odd room sizes`);
  assert.ok(off.every(r => r.oddRooms === false) && on.every(r => r.oddRooms === true));
  free.forEach((r, k) => assert.deepEqual({ ...r, oddRooms: null }, { ...off[k], oddRooms: null }, `base ${k}: only odd room sizes differs`));
});

// Pyramid roofs (pyramid phase 0)
const pyrPalette = { ...palette, spire: mk('minecraft:brick_block', 0) };
const pyrBuild = S => {
  const { lays } = floorLays(S);
  const m = build(lays, S, pyrPalette, []);
  computeLight(m);
  fixDarkSpots(m, lays[0], pyrPalette.light);
  return { lays, m, list: problems(lays, m, lightStats(m, lays[0]), S.origin, { symmetric: S.symmetric, mirror: S.mirror }) };
};
// the roof's blocks: every block of the Tower roofs block, and the slopes cut from it
const roofCount = m => {
  let full = 0, cut = 0;
  for (const v of m.vox) { const p = v && m.pal[v]; if (p && p.id === pyrPalette.spire.id) { if (p.shape != null) cut++; else full++; } }
  return { full, cut };
};
for (const [name, S] of [
  ['cross, square core', detailOf({ style: 'cross', width: 80, length: 80, floors: 1, hubH: 10, roomShape: 'rect' })],
  ['castle, square towers', castleOf({})],
  ['castle, eight-sided towers', castleOf({ castleTowers: 'octagon', towerRoof: 'battlements' })],
  ['spine with stair towers', detailOf({ style: 'spine', width: 104, length: 80, floors: 3, stairTowers: '2' })],
  ['grid, mirrored', detailOf({ style: 'grid', width: 96, length: 96, floors: 2, symmetric: true })],
]) {
  test(`pyramid roofs (${name}): smooth and stepped roofs over the towers and the core, no new seams, within the room and its walls, passing every check`, () => {
    const off = pyrBuild({ ...S, pyramidRoof: 'off' });
    assert.equal(roofCount(off.m).cut, 0, 'no pyramid slopes when off');
    for (const mode of ['smooth', 'stepped']) {
      const on = pyrBuild({ ...S, pyramidRoof: mode });
      assert.deepEqual(on.list, [], `${mode}: passes the in-app checks`);
      assert.equal(on.m.seams.length, off.m.seams.length, `${mode}: no new seams in the sloped surfaces`);
      const c = roofCount(on.m);
      assert.ok(c.full + c.cut > roofCount(off.m).full, `${mode}: roof blocks are built (${c.full} full, ${c.cut} slopes)`);
      if (mode === 'smooth') assert.ok(c.cut > c.full * 0.5, `smooth: mostly slopes (${c.cut} slopes, ${c.full} full)`);
      else assert.equal(c.cut, 0, 'stepped: no slopes');
      // every roof block stands over a room or wall of the top floor below it (nothing hangs out over open ground)
      const g = on.lays[0], WL = on.m.W * on.m.L;
      for (let i = 0; i < on.m.vox.length; i++) {
        const p = on.m.vox[i] && on.m.pal[on.m.vox[i]];
        if (!p || p.id !== pyrPalette.spire.id) continue;
        assert.notEqual(g.type[i % WL], OUT, `${mode}: a roof block over open ground at ${i % on.m.W},${Math.floor(i / WL)},${Math.floor((i % WL) / on.m.W)}`);
      }
      // on a plan mirrored both ways, the roofs are too: a roof block's mirror images are roof blocks
      if (S.symmetric) {
        const { W, L, vox, pal } = on.m, roofAt = (x, y, z) => { const p = pal[vox[x + W * (z + L * y)]]; return !!p && p.id === pyrPalette.spire.id; };
        let odd = 0;
        for (let i = 0; i < vox.length; i++) {
          const x = i % W, z = Math.floor((i % WL) / W), y = Math.floor(i / WL);
          if (roofAt(x, y, z) && !(roofAt(W - 1 - x, y, z) && roofAt(x, y, L - 1 - z))) odd++;
        }
        assert.equal(odd, 0, `${mode}: the roofs mirror both ways`);
      }
    }
  });
}

test('pyramid roofs keep round towers and rooms with floors above them as they were, and fall back to stepped with ArchitectureCraft shapes off', () => {
  const S = detailOf({ style: 'cross', width: 80, length: 80, floors: 1, roomShape: 'round', roundRoof: 'dome' });
  const a = pyrBuild({ ...S, pyramidRoof: 'off' }).m, b = pyrBuild({ ...S, pyramidRoof: 'smooth' }).m;
  assert.deepEqual([a.H, blocks(a)], [b.H, blocks(b)], 'round rooms and a round core keep their domes');
  // a square core with a floor over it keeps its ceiling: only the top floor's core gets a roof
  const two = detailOf({ style: 'cross', width: 80, length: 80, floors: 2, roomShape: 'rect', massing: 'none' });
  const t = pyrBuild({ ...two, pyramidRoof: 'stepped' });
  assert.deepEqual(t.list, [], 'two floors: passes the in-app checks');
  assert.ok(roofCount(t.m).full > 0, 'two floors: the top floor gets the roof');
  const sq = detailOf({ style: 'cross', width: 80, length: 80, floors: 1, hubH: 10, roomShape: 'rect' });
  const flat = pyrBuild({ ...sq, pyramidRoof: 'smooth', shapes: false });
  assert.equal(roofCount(flat.m).cut, 0, 'no slopes with shapes off');
  assert.deepEqual(flat.list, [], 'passes the in-app checks');
});

test('pyramid roofs start off (old plans build as before), and Randomize gives them to about one castle in four and one other base in ten, half smooth and half stepped', () => {
  const S = detailOf({ style: 'cross', width: 72, length: 72, floors: 2 });
  const a = candidate(S).m, b = candidate({ ...S, pyramidRoof: 'off' }).m;
  assert.deepEqual([a.W, a.L, a.H, blocks(a)], [b.W, b.L, b.H, blocks(b)], 'builds as before');
  let castles = 0, castleOn = 0, others = 0, otherOn = 0, smooth = 0;
  for (let i = 0; i < 1200; i++) {
    const r = randomSettings(seeded(9100 + i), ['White lab']);
    assert.ok(['off', 'smooth', 'stepped'].includes(r.pyramidRoof));
    if (r.style === 'castle') { castles++; if (r.pyramidRoof !== 'off') castleOn++; } else { others++; if (r.pyramidRoof !== 'off') otherOn++; }
    if (r.pyramidRoof === 'smooth') smooth++;
    if (i < 200) {
      const locked = randomSettings(seeded(9100 + i), ['White lab'], { pyramidRoof: 'stepped' });
      assert.equal(locked.pyramidRoof, 'stepped', 'a locked choice is kept');
      assert.deepEqual({ ...locked, pyramidRoof: null, roofCombs: null }, { ...r, pyramidRoof: null, roofCombs: null }, 'its other picks are as before (but no roof comb under a pyramid roof)');
    }
  }
  assert.ok(castleOn > castles * 0.1 && castleOn < castles * 0.45, `${castleOn} of ${castles} castles`);
  assert.ok(otherOn > others * 0.05 && otherOn < others * 0.16, `${otherOn} of ${others} other bases`);
  assert.ok(smooth > (castleOn + otherOn) * 0.3 && smooth < (castleOn + otherOn) * 0.7, `${smooth} smooth`);
});

test('outside entrances are as wide as a passage, also on round rooms (never on a one-block step of a curved wall)', () => {
  // an outside entrance goes on a straight run of wall wide enough for it, where there is one: a round room's
  // curve has steps a block or two wide that can sit nearer the middle of the plot than its flat side
  const rand = (s => () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296)(5);
  let n = 0;
  for (let i = 0; i < 40; i++) {
    const S = randomSettings(rand, ['White lab'], { floors: 1 + (i % 2) });
    if (i % 2) S.roomShape = 'round';
    for (const l of new Set(floorLays(S).lays)) for (const e of l.entrances) {
      n++;
      assert.ok(e.cells.length >= Math.min(S.door | 0, 3, S.corridor | 0), `${S.style} (seed ${S.seed}, ${S.roomShape}): the ${e.side} entrance is ${e.cells.length} wide`);
    }
  }
  assert.ok(n > 100, `${n} entrances looked at`);
});
