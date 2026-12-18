// docs/js/gradients.js, rooms.js and results.js hold the page's gradient maker, palette generator, Rooms section and
// result notes as data (MOD-PLAN.md phase 5), for the page and the in-game mod.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalogFrom, compute, roomKey } from '../docs/js/pipeline.js';
import { DEFAULT, adoptSettings } from '../docs/js/themes.js';
import { GRADIENT_PARTS } from '../docs/js/build.js';
import { randomSettings } from '../docs/js/randomize.js';
import { catalogJson, lcg } from '../tools/parity/plans.mjs';
import * as G from '../docs/js/gradients.js';
import { roomRows, renameRoom, setRoomBlock, setRoomFloor, recolorRooms, resetRooms, roomsForm, ROOM_FLOORS } from '../docs/js/rooms.js';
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
