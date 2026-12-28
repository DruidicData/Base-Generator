// docs/js/gradients.js, rooms.js and results.js hold the page's gradient maker, palette generator, Rooms section and
// result notes as data (MOD-PLAN.md phase 5), for the page and the in-game mod.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogFrom, compute, roomKey } from '../docs/js/pipeline.js';
import { DEFAULT, adoptSettings, presets } from '../docs/js/themes.js';
import { GRADIENT_PARTS } from '../docs/js/build.js';
import { randomSettings } from '../docs/js/randomize.js';
import { catalogJson, lcg } from '../tools/parity/plans.mjs';
import * as G from '../docs/js/gradients.js';
import { existsSync } from 'node:fs';
import { roomRows, renameRoom, setRoomBlock, setRoomFloor, recolorRooms, resetRooms, roomsForm, ROOM_FLOORS, changeRooms, floorMap, kindOf, MAP, FIT_MACHINES, fitMachine } from '../docs/js/rooms.js';
import { turnPoint } from '../docs/js/turn.js';
import { resultNotes, lightLevels, roomsOf } from '../docs/js/results.js';

const cat = catalogFrom(catalogJson());
const plan = o => adoptSettings({ ...DEFAULT(), ...o }, cat);
const key = r => `${r.id}:${r.meta | 0}`;

test('the gradient maker starts from the part\'s block, keeps steps picked by hand and applies what it shows', () => {
  for (const part of GRADIENT_PARTS) {
    const S = plan({});
    const gd = G.resolveGradient(cat, G.openGradient(S, cat, part), null);
    assert.equal(gd.had, false);
    assert.equal(key(gd.stops[0]), key(S.palette[part.role] || { id: 'etfuturum:concrete', meta: 0 }), part.key);
    assert.equal(gd.steps.length, 6);
    G.setGradientSteps(gd, 40); assert.equal(gd.n, 16);
    G.setGradientSteps(gd, 1); assert.equal(gd.n, 2);
    G.setGradientSteps(gd, 8); G.resolveGradient(cat, gd, null);
    G.addGradientMiddle(gd); assert.equal(gd.stops.length, 3);
    G.resolveGradient(cat, gd, null);
    G.pinGradientStep(gd, 3, { id: 'minecraft:stone', meta: 0 }); G.resolveGradient(cat, gd, null);
    assert.equal(key(gd.steps[3]), 'minecraft:stone:0', 'a step picked by hand stays');
    G.applyGradient(S, gd);
    assert.deepEqual(S.gradients[part.key].steps.map(key), gd.steps.map(key));
    assert.equal(G.gradientLine(S, part).on, true);
    const again = G.resolveGradient(cat, G.openGradient(S, cat, part), null);
    assert.ok(again.had); assert.deepEqual(again.steps.map(key), gd.steps.map(key), 'opened again, it is the same');
    const pv = G.gradientPreview(gd, S.seed);
    assert.equal(pv.cells.length, 16); assert.ok(pv.cells.every(r => r.length === 40 && r.every(k => k >= 0 && k < gd.steps.length)));
    G.removeGradient(S, part.key);
    assert.equal(S.gradients[part.key], undefined); assert.equal(G.gradientLine(S, part).on, false);
  }
});

test('the palette generator gives a block to every ticked part and applies only those', () => {
  const rand = lcg(5150);
  for (let i = 0; i < 6; i++) {
    const S = adoptSettings(randomSettings(rand, ['White lab']), cat);
    const pg = G.resolvePalette(cat, G.openPalette(S, cat), null);
    assert.equal(G.setPaletteHex(pg, 'nope'), false);
    assert.ok(G.setPaletteHex(pg, '#30C060')); assert.equal(pg.hex, '30c060');
    G.togglePalettePart(pg, 'floor'); G.resolvePalette(cat, pg, null);
    const rows = G.paletteRows(S, cat, pg);
    assert.ok(rows.parts.length > 0);
    for (const r of rows.parts) if (r.on) assert.ok(r.block, `${r.key} has a block`);
    assert.equal(rows.parts.find(r => r.key === 'floor')?.on ?? false, false, 'an unticked part is off');
    const before = { ...S.palette };
    G.applyPalette(S, pg);
    assert.deepEqual(S.palette.floor, before.floor, 'the unticked floor keeps its block');
    for (const r of rows.parts) if (r.on && r.key !== 'spire') assert.equal(key(S.palette[r.key]), key(r.block));
    assert.equal(S.preset, null);
    const pv = G.palettePreview(S, cat, pg);
    assert.equal(pv.cells.length, 20); assert.equal(pv.door.length, 4);
  }
});

test('the Rooms section lists every room, and renames and recolours keep to their room', () => {
  const rand = lcg(77);
  for (let i = 0; i < 6; i++) {
    const S = adoptSettings(randomSettings(rand, ['White lab']), cat);
    const r = compute(S, cat), rows = roomRows(S, r.plan);
    assert.equal(rows[0].rooms.length, roomsOf(r.plan.lays[0]), 'the first floor\'s rooms');
    const room = rows[0].rooms[0];
    renameRoom(S, room.f, room.name, room.orig, 'Smeltery');
    assert.equal(S.roomNames[roomKey(room.f, room.orig)], 'Smeltery');
    setRoomBlock(S, room.f, 'Smeltery', 'accent', { id: 'minecraft:wool', meta: 4 });
    setRoomFloor(S, room.f, 'Smeltery', ROOM_FLOORS[1][0]);
    const again = roomRows(S, compute(S, cat).plan)[0].rooms.find(x => x.name === 'Smeltery');
    assert.ok(again, 'renamed'); assert.equal(key(again.accent), 'minecraft:wool:4'); assert.equal(again.floor, ROOM_FLOORS[1][0]);
    setRoomFloor(S, room.f, 'Smeltery', '');
    renameRoom(S, room.f, 'Smeltery', room.orig, '');
    assert.equal(S.roomNames[roomKey(room.f, room.orig)], undefined, 'an empty name goes back');
    assert.ok(roomsForm(S, cat, compute(S, cat).plan).groups[0].rooms.some(x => x.accent && x.accent.label));
    recolorRooms(S, 2); assert.equal(S.accentShift, 2); assert.deepEqual(S.roomOverrides, {});
    resetRooms(S); assert.equal(S.accentShift, 0); assert.deepEqual(S.roomNames, {});
  }
});

test('the result notes name rooms that don\'t fit and blocks past the progress; light levels cover every height', () => {
  const S = plan({ rooms: 40, width: 21, length: 21 });
  const r = compute(S, cat);
  assert.ok(resultNotes(S, cat, r).some(w => /^Only \d+ of 40 rooms fit/.test(w)));
  const P = plan({ progress: cat.tiers[0] }), rp = compute(P, cat);
  assert.ok(resultNotes(P, cat, rp).some(w => /past your progress/.test(w) || /Sawbench/.test(w)), 'a base at the first stage is told what it cannot make yet');
  const L = lightLevels(r.stats);
  assert.equal(L.bars.length, r.stats.byHeight.length);
  assert.ok(L.bars.every(([, p, low]) => low === p < 90));
  assert.match(L.note, /^Floor light: lowest \d+/);
});

test('the Rooms section: a change goes to every room picked, a look is copied whole, and a room can be reset by itself', () => {
  const S = plan({ style: 'cross', rooms: 9, seed: 3, fineDetail: 'tiles' }), rows = () => roomRows(S, compute(S, cat).plan)[0].rooms;
  const [a, b, c] = rows().filter(r => r.sizable && !/core/i.test(r.name)), pickd = [b, c].map(r => ({ f: r.f, name: r.name, orig: r.orig }));
  const now = r => rows().find(q => q.orig === r.orig);
  assert.ok(!now(a).changed && !now(b).changed);
  const wool = { id: 'minecraft:wool', meta: 4 }, design = ROOM_FLOORS[2][0];
  assert.ok(changeRooms(S, { do: 'floor', value: design, rooms: pickd }));
  for (const r of [b, c]) { assert.equal(now(r).floor, design); assert.ok(now(r).changed); }
  assert.equal(now(a).floor, '', 'a room not picked keeps its floor');
  // one side of the size for several: each keeps its other side
  changeRooms(S, { do: 'size', f: b.f, name: b.name, l: 15 });
  changeRooms(S, { do: 'size', w: 13, rooms: pickd });
  assert.deepEqual([now(b).want, now(c).want], [{ w: 13, l: 15 }, { w: 13, l: 0 }]);
  // a look: the blocks as they show, the floor and the centrepiece, but not the size or the name
  changeRooms(S, { do: 'block', which: 'accent', ref: wool, rooms: [pickd[0]] });
  changeRooms(S, { do: 'piece', value: 'none', rooms: [pickd[0]] });
  const from = now(b);
  assert.ok(changeRooms(S, { do: 'look', rooms: [{ f: a.f, name: a.name, orig: a.orig }], accent: from.accent, bar: from.bar, floor: from.floor, piece: from.piece }));
  const to = now(a);
  assert.deepEqual([key(to.accent), key(to.bar), to.floor, to.piece, to.want, to.name], [key(from.accent), key(from.bar), design, 'none', null, a.name]);
  // new colours for all: sizes, floors and centrepieces stay
  changeRooms(S, { do: 'recolor', rot: 4 });
  assert.deepEqual([now(b).want, now(b).floor, now(b).piece], [{ w: 13, l: 15 }, design, 'none']);
  assert.notEqual(key(now(b).accent), 'minecraft:wool:4');
  // one room reset, its name too; its building's size and the other rooms stay
  changeRooms(S, { do: 'rename', f: b.f, name: b.name, orig: b.orig, value: 'Smeltery' });
  changeRooms(S, { do: 'bsize', f: b.f, name: 'Smeltery', w: 30, l: 25 });
  changeRooms(S, { do: 'clear', rooms: [{ f: b.f, name: 'Smeltery', orig: b.orig }] });
  assert.deepEqual([now(b).name, now(b).floor, now(b).want, now(b).changed], [b.orig, '', null, false]);
  assert.deepEqual(S.roomOverrides[roomKey(b.f, b.orig)], { bsize: { w: 30, l: 25 } });
  assert.equal(now(c).floor, design);
  assert.equal(changeRooms(S, { do: 'nothing' }), false);
  assert.equal(changeRooms(S, { do: 'block', which: 'wall', ref: wool, rooms: pickd }), false, 'only the accent and light bars');
  assert.deepEqual(['Lobby 3', 'North-West Room 2', 'South Hall', 'Core', 'East Wing'].map(kindOf), ['Lobby', 'Room', 'Hall', 'Core', 'Wing']);
});

test('the corridors and tunnels are one row in the Rooms section: a pair of colours for all of them, on every floor, and back to the core\'s', () => {
  const S = plan({ style: 'ring', rooms: 7, seed: 3, floors: 2, fineDetail: 'tiles', tunnels: 'shell', yards: 'garden' }), at = () => { const p = compute(S, cat).plan; return [p, roomRows(S, p)]; };
  const [p0, g0] = at(), h = g0[0].halls, halls = p => p.lays.flatMap((l, f) => l.spaces.filter(s => s.kind === 'corridor' && s.area > 0).map(s => p.accs[f][s.id]));
  assert.equal(h.n, p0.lays[0].spaces.filter(s => s.kind === 'corridor' && s.area > 0).length);
  assert.ok(h.n > 1 && !h.changed); assert.match(h.name, /^Corridors/);
  const core = g0[0].rooms.find(r => r.orig === 'Core'), wool = { id: 'minecraft:wool', meta: 4 };
  assert.equal(key(h.accent), key(core.accent), 'the core\'s, until others are chosen');
  assert.ok(changeRooms(S, { do: 'halls', which: 'accent', ref: wool }));
  const [p1, g1] = at();
  assert.ok(halls(p1).length > h.n && halls(p1).every(a => key(a.accent) === 'minecraft:wool:4' && key(a.bar) === key(core.bar)), 'every one, upstairs too');
  assert.ok(g1.every(g => g.halls.changed)); assert.equal(key(g1[0].rooms.find(r => r.orig === 'Core').accent), key(core.accent), 'the core keeps its own');
  assert.equal(roomsForm(S, cat, p1).groups[0].halls.accent.id, 'minecraft:wool');
  changeRooms(S, { do: 'halls' });
  assert.deepEqual(S.roomOverrides, {}); assert.equal(key(at()[1][0].halls.accent), key(core.accent));
  // a plan without any has no such row
  const T = plan({ style: 'village', rooms: 6, seed: 3 }), v = compute(T, cat).plan;
  if (!v.lays[0].spaces.some(s => s.kind === 'corridor' && s.area > 0)) assert.equal(roomRows(T, v)[0].halls, null);
});

test('every choice for a room has its picture: floors, centrepieces and machines', () => {
  const S = plan({ fineDetail: 'tiles', floorStyle: 'mixed' }), { choices, families } = roomsForm(S, cat, compute(S, cat).plan);
  for (const k of ['floor', 'piece', 'fit']) for (const [v, name, , pic, family] of choices[k]) {
    assert.ok(name && !name.startsWith('Floor:'), `${k} ${v} has a name`);
    assert.ok(existsSync(new URL(`../docs/img/${pic}.webp`, import.meta.url)), `${k} ${v || '(as the building)'}: ${pic}`);
    assert.ok(!family || families.includes(family));
  }
  assert.deepEqual([choices.floor.length, choices.fit.map(c => c[0])], [ROOM_FLOORS.length, FIT_MACHINES.map(([n]) => String(fitMachine(n)))]);
  assert.deepEqual([choices.floor[0][3], choices.piece[1][3]], ['choices/floorStyle-mixed', 'details/centerpiece-off'], 'as the building shows what the building has');
});

test('the map in the Rooms section has every room, at its size, with a point inside it', () => {
  const rand = lcg(91);
  for (let i = 0; i < 12; i++) {
    const S = adoptSettings(randomSettings(rand, ['White lab']), cat);
    S.facing = i & 3; // (turned as the base is placed)
    const r = compute(S, cat), p = r.plan;
    for (const g of roomsForm(S, cat, p, r.model.storeys).groups) {
      const lay = p.lays[g.f ?? g.rooms[0].f], { w, l, rects, at } = g.map, seen = new Int32Array(w * l).fill(-9), area = g.rooms.map(() => 0);
      for (let q = 0; q < rects.length; q += 5) {
        const [n, x, z, rw, rl] = rects.slice(q, q + 5);
        assert.ok(x >= 0 && z >= 0 && x + rw <= w && z + rl <= l, 'inside the map');
        if (n >= 0) area[n] += rw * rl;
        for (let zz = z; zz < z + rl; zz++) for (let xx = x; xx < x + rw; xx++) { assert.equal(seen[xx + zz * w], -9, 'no overlap'); seen[xx + zz * w] = n; }
      }
      g.rooms.forEach((r, n) => {
        let cells = 0;
        for (let q = 0; q < lay.sid.length; q++) if (lay.sid[q] === r.sid && ![0, 2, 3].includes(lay.type[q])) {
          const [x, z] = turnPoint(q % lay.W, (q / lay.W) | 0, lay.W, lay.L, S.facing);
          if (seen[x - g.map.x + (z - g.map.z) * w] !== n) assert.fail(`${S.style}, turned ${S.facing}: ${r.name} is out of place`);
          cells++;
        }
        assert.equal(area[n], cells, `${S.style}: ${r.name}`);
        assert.equal(seen[Math.floor(at[n][0]) + Math.floor(at[n][1]) * w], n, `${S.style}: the number of ${r.name} is inside it`);
      });
      assert.ok(rects.includes(MAP.wall));
      assert.equal(g.y, r.model.storeys[g.rooms[0].f].y);
    }
  }
  assert.deepEqual(floorMap({ W: 2, L: 1, type: [0, 0], sid: [-1, -1], spaces: [] }, []), { x: 0, z: 0, w: 0, l: 0, rects: [], at: [] });
});

test('gradients and fine detail: pillars, walls and floors keep the same details when a gradient repaints them', () => {
  const list = m => { const o = {}; m.vox.forEach(n => { const q = m.pal[n], l = q?.detail && (q.label || ''); if (l) { const k = l.lastIndexOf(' with '), w = k > 0 ? l.slice(k + 6) : l; o[w] = (o[w] || 0) + 1; } }); return o; };
  let worn = 0;
  for (const [style, preset, carve, dir] of [['tower', 'White lab', 'tech', 'storey'], ['ring', 'Stone keep', 'flutes', 'up'], ['warehouse', 'Industrial', 'tech', 'outside'], ['castle', 'Castle', 'groove', 'outside']]) {
    const S = { ...DEFAULT(), style, preset, palette: { ...presets(cat)[preset] }, width: 64, length: 64, rooms: 8, floors: 2, seed: 11, fineDetail: 'tiles', detailSet: 'own', wear: 'many', pillarCarve: carve, pillarLines: true, skirtLines: true, floorBorder: 'lines', detailLimit: 0 };
    const T = { ...S, gradients: {} };
    for (const p of GRADIENT_PARTS) { const gd = G.openGradient(T, cat, p); gd.dir = p.dirs.includes(dir) ? dir : p.dirs[0]; gd.blend = 'noise'; G.resolveGradient(cat, gd, 0); G.applyGradient(T, gd); }
    const a = list(compute(S, cat).model), b = list(compute(T, cat).model);
    assert.deepEqual(b, a, `${style} ${preset} ${dir}`);
    worn += Object.entries(a).reduce((n, [k, q]) => n + (/worn/.test(k) ? q : 0), 0);
  }
  assert.ok(worn > 100, `${worn} worn blocks`);
});
