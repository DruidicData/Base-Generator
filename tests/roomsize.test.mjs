// Room sizes (docs/js/roomsize.js): a room given a size in the Rooms list is brought to that size by moving
// walls once the plan is laid out. Random bases from the randomizer, single buildings (districts and castles
// come in a later phase).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { floorLays, roomSizes, buildingSizes } from '../docs/js/plans.js';
import { randomSettings } from '../docs/js/randomize.js';
import { STYLES, roomsSizable, usable, symAxes, FLOOR, GROUND, MAX_PLOT, generate } from '../docs/js/layout.js';
import { isMirrored } from '../docs/js/check.js';
import { roomRows, roomsForm, setRoomSize, fitMachine, FIT_MACHINES, setBuildingSize, setAllRoomSize } from '../docs/js/rooms.js';
import { setSetting } from '../docs/js/settings.js';
import { stretchRooms } from '../docs/js/roomsize.js';

const lcg = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296; };
const size = s => s.box ? [s.box.x1 - s.box.x0 + 1, s.box.z1 - s.box.z0 + 1] : [0, 0];
// the size a room is brought to: with odd room sizes, an even size is a block larger
const fit = (S, v) => S.oddRooms && v > 0 && !(v % 2) ? v + 1 : v;
const rooms = ly => ly.spaces.filter(s => s.kind !== 'corridor' && s.area > 0 && s.box);
// random single-building ground floors
function bases(seed, n, fixed = {}) {
  const rand = lcg(seed), out = [];
  while (out.length < n) {
    const S = randomSettings(rand, ['White lab'], { floors: 1, ...fixed });
    if (!STYLES[S.style].district && !STYLES[S.style].castle && roomsSizable(S)) out.push({ S, rand });
  }
  return out;
}

test('room sizes: sizes are found by floor, and by a renamed room\'s first name', () => {
  assert.equal(roomSizes({ roomOverrides: {}, roomNames: {} }), null);
  assert.equal(roomSizes({ roomOverrides: { Core: { accent: { id: 'x', meta: 0 } } }, roomNames: {} }), null, 'colours alone are no size');
  const S = { roomOverrides: { Core: { size: { w: 11, l: 9 } }, Lab: { size: { w: 7 } }, 'F2|Core': { size: { w: 5, l: 5 } } }, roomNames: { 'East Wing': 'Lab' } };
  assert.deepEqual(roomSizes(S, 0), { Core: { w: 11, l: 9 }, 'East Wing': { w: 7, l: 0 } });
  assert.deepEqual(roomSizes(S, 1), { Core: { w: 5, l: 5 } });
  assert.equal(roomSizes(S, 2), null);
});

test('room sizes: a size a room already has changes nothing', () => {
  for (const { S } of bases(31, 8)) {
    const before = floorLays(S).lays[0];
    const r = rooms(before)[0];
    const [w, l] = size(r);
    const after = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w, l } } } }).lays[0];
    assert.deepEqual(after.type, before.type, `${S.style} (seed ${S.seed})`);
    assert.deepEqual(after.sizeShort, []);
  }
});

test('room sizes: a room given a size gets it, or is listed short at the size it got; every room is still reachable and usable', () => {
  let exact = 0, all = 0;
  for (const { S, rand } of bases(20261219, 30)) {
    const before = floorLays(S).lays[0];
    const list = rooms(before), r = list[Math.floor(rand() * list.length)];
    const [w0, l0] = size(r), want = { w: Math.max(4, w0 + Math.floor(rand() * 7) - 3), l: Math.max(4, l0 + Math.floor(rand() * 7) - 3) };
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: want } } }).lays[0];
    const name = `${S.style} (seed ${S.seed}) ${r.name} ${w0} × ${l0} to ${want.w} × ${want.l}`;
    const got = size(ly.spaces.find(s => s.name === r.name));
    const short = ly.sizeShort.find(q => q.name === r.name);
    if (got[0] === fit(S, want.w) && got[1] === fit(S, want.l)) { exact++; assert.equal(short, undefined, name); }
    else assert.deepEqual(short && [short.w, short.l], got, `${name}: listed short at the size it got`);
    all++;
    assert.deepEqual(ly.unreachable, before.unreachable, `${name}: every room still reachable`);
    for (const s of rooms(ly)) if (usable(before, before.spaces[s.id])) assert.ok(usable(ly, s), `${name}: ${s.name} still usable`);
  }
  assert.ok(exact >= all * 0.7, `${exact} of ${all} exact`);
});

test('room sizes: a room\'s own width or length alone; the other way is left as laid out', () => {
  for (const { S } of bases(77, 6)) {
    const before = floorLays(S).lays[0];
    const r = rooms(before).find(s => s.kind !== 'hub') || rooms(before)[0];
    const [w0, l0] = size(r);
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w: w0 - 1 } } } }).lays[0];
    const [w, l] = size(ly.spaces.find(s => s.name === r.name));
    assert.equal(l, l0, `${S.style} (seed ${S.seed}): length as laid out`);
    if (!ly.sizeShort.length) assert.equal(w, fit(S, w0 - 1));
  }
});

test('room sizes: on a mirrored plan the plan still mirrors; with odd room sizes an even size is made a block larger', () => {
  for (const mode of [{ symmetric: true }, { mirror: true }]) for (const { S, rand } of bases(404, 6, mode)) {
    if (!STYLES[S.style].sym) continue;
    const before = floorLays(S).lays[0], list = rooms(before), r = list[Math.floor(rand() * list.length)];
    const [w0, l0] = size(r);
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w: w0 + 2, l: l0 + 2 } } } }).lays[0];
    for (const a of symAxes(S)) assert.ok(isMirrored(ly, a), `${S.style} (seed ${S.seed}) still mirrors on ${a}`);
  }
  for (const { S } of bases(505, 6, { oddRooms: true, symmetric: false, mirror: false })) {
    const before = floorLays(S).lays[0], r = rooms(before)[0];
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w: 12, l: 10 } } } }).lays[0];
    const got = size(ly.spaces.find(s => s.name === r.name)), short = ly.sizeShort.find(q => q.name === r.name);
    assert.deepEqual(short ? [short.want.w, short.want.l] : got, [13, 11], `${S.style} (seed ${S.seed})`);
  }
});

test('room sizes: the Rooms list sets and clears a room\'s size; Fit a machine leaves room round the multiblock', () => {
  const S = { roomOverrides: { Lab: { floor: 'pads' } }, roomNames: {} };
  setRoomSize(S, 0, 'Lab', '11', '');
  assert.deepEqual(S.roomOverrides.Lab, { floor: 'pads', size: { w: 11, l: 0 } }, 'a width alone, the floor design kept');
  setRoomSize(S, 1, 'Lab', 7.4, 900);
  assert.deepEqual(S.roomOverrides['F2|Lab'], { size: { w: 7, l: 400 } }, 'kept by floor, whole blocks, at most 400');
  setRoomSize(S, 0, 'Lab', '', 0);
  assert.deepEqual(S.roomOverrides.Lab, { floor: 'pads' }, 'both blank clears the size only');
  setRoomSize(S, 1, 'Lab', 0, 0);
  assert.equal(S.roomOverrides['F2|Lab'], undefined, 'an entry left empty goes');
  // a pad, a one-block border for hatches and walkways 3 wide round it (Machine pads)
  for (const [n] of FIT_MACHINES) assert.equal(fitMachine(n), n + 2 + 6);
});

test('room sizes: the Rooms list shows each room\'s size, the size set for it, and a note where odd room sizes makes it a block larger', () => {
  for (const { S } of bases(31, 4)) {
    S.palette = S.palette || { accent: null, bar: null };   // the theme's blocks, not needed here
    const plan = { lays: floorLays(S).lays, accs: [] };
    const rm = roomRows(S, plan)[0].rooms.find(r => r.sizable);
    assert.ok(rm, 'a room that can be sized');
    assert.ok(rm.w > 0 && rm.l > 0 && rm.want === null && rm.note === null, 'its size as laid out, none set');
    S.oddRooms = true;
    setRoomSize(S, 0, rm.name, 10, 0);
    const again = roomRows(S, { lays: floorLays(S).lays, accs: [] })[0].rooms.find(r => r.name === rm.name);
    assert.ok(again, 'the room is still listed by name');
    assert.deepEqual(again.want, { w: 10, l: 0 });
    assert.match(again.note || '', /^Odd room sizes: built 11 × \d+/);
  }
});

test('room sizes: where walls can\'t give a room enough, the plot grows and the room gets its size; every room is still reachable and usable', () => {
  let grew = 0;
  for (const { S, rand } of bases(20261220, 16, { symmetric: false, mirror: false })) {
    const before = floorLays(S).lays[0], list = rooms(before), r = list[Math.floor(rand() * list.length)];
    const [w0, l0] = size(r), want = { w: w0 + 8 + Math.floor(rand() * 8), l: l0 + 8 + Math.floor(rand() * 8) };
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: want } } }).lays[0];
    const name = `${S.style} (seed ${S.seed}) ${r.name} ${w0} × ${l0} to ${want.w} × ${want.l}`;
    assert.deepEqual(size(ly.spaces.find(s => s.name === r.name)), [fit(S, want.w), fit(S, want.l)], name);
    assert.deepEqual(ly.sizeShort, [], name);
    if (ly.grew) { grew++; assert.ok(ly.W === before.W + ly.grew.w && ly.L === before.L + ly.grew.l, `${name}: grown by what it says`); }
    assert.deepEqual(ly.unreachable, before.unreachable, `${name}: every room still reachable`);
    for (const s of rooms(ly)) if (usable(before, before.spaces[s.id])) assert.ok(usable(ly, s), `${name}: ${s.name} still usable`);
  }
  assert.ok(grew > 0, 'some plans grew');
});

test('room sizes: the plot never grows past 400 blocks; a room that can\'t fit is listed short', () => {
  for (const { S, rand } of bases(300, 4, { symmetric: false, mirror: false, width: 390, length: 390 })) {
    const before = floorLays(S).lays[0], list = rooms(before), r = list[Math.floor(rand() * list.length)];
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w: 399, l: 0 } } } }).lays[0];
    // (the plot itself: details that stand outside the walls, such as obelisks, add their margin round it)
    assert.ok(ly.plot[0] <= MAX_PLOT && ly.plot[1] <= MAX_PLOT, `${S.style} (seed ${S.seed}): ${ly.plot}`);
    assert.ok(ly.sizeShort.some(q => q.name === r.name), `${S.style} (seed ${S.seed}): listed short`);
  }
});

test('room sizes: a plot may grow to 400 blocks, though Width and Length stop at 256', () => {
  const S = { ...randomSettings(lcg(99), ['White lab'], { floors: 1, style: 'cross', width: 256, length: 120, oddRooms: false, machicolations: false, bartizans: false, talus: false, grandEntrance: false, perimeterWall: false }) };
  const r = rooms(floorLays(S).lays[0])[0];
  const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w: 350, l: 0 } } } }).lays[0];
  assert.ok(ly.W > 300 && ly.W <= MAX_PLOT, `cross (seed ${S.seed}): ${ly.W} × ${ly.L}`);
  assert.ok(ly.L <= MAX_PLOT, `cross (seed ${S.seed}): ${ly.W} × ${ly.L}`);
  const T = { ...S };
  assert.ok(setSetting(T, 'width', '300'), 'the width is kept');
  assert.equal(T.width, 256, 'the Width box stops at 256');
});

test('room sizes: Randomize never makes a plot over 300 blocks', async () => {
  const { catalogFrom, randomBase } = await import('../docs/js/pipeline.js');
  const { LOCKABLE } = await import('../docs/js/settings.js');
  const { catalogJson } = await import('../tools/parity/plans.mjs');
  const cat = catalogFrom(catalogJson());
  const S0 = randomSettings(lcg(5), ['White lab'], { floors: 1, style: 'cross', width: 88, length: 88, oddRooms: false });
  const name = rooms(floorLays(S0).lays[0])[0].name;
  // the per-room settings locked: the size stays with every base Randomize makes, and may grow its plot
  // everything that shapes the plan locked as well, so every try has that room and the size grows its plot past 300
  const before = { ...S0, roomOverrides: { [name]: { size: { w: 320, l: 0 } } } };
  before.locks = Object.keys(S0).filter(k => LOCKABLE.includes(k) && k !== 'preset').concat('perRoom');
  const grown = floorLays(before).lays[0];
  assert.ok(Math.max(...grown.plot) > 300 && Math.max(...grown.plot) <= MAX_PLOT, `the size grows the plot itself: ${grown.plot}`);
  const r = randomBase(before, cat, lcg(11));
  assert.equal(r.S, null, 'no base over 300 blocks');
  assert.ok(r.last.includes('The room sizes set grow the plot past 300 blocks, the largest Randomize makes.'), JSON.stringify(r.last));
  for (let i = 0; i < 10; i++) {
    const p = randomBase({ ...S0 }, cat, lcg(100 + i));
    assert.ok(p.S, 'a random base within its 15 tries');
    for (const l of p.result.plan.lays) assert.ok(l.plot && Math.max(...l.plot) <= 300, `${p.S.style} (seed ${p.S.seed}): ${l.plot}`);
  }
});

test('room sizes: each floor records the plot it was laid out at', () => {
  const S = { ...randomSettings(lcg(7), ['White lab'], { floors: 1, style: 'cross', width: 88, length: 88, oddRooms: false, machicolations: false, bartizans: false, talus: false, grandEntrance: false, perimeterWall: false }) };
  const g = generate({ ...S });
  assert.deepEqual(g.plot, [g.W, g.L]);
  const plain = floorLays(S).lays[0];
  assert.deepEqual(plain.plot, [g.W, g.L], 'the floor as laid out');
  const walled = floorLays({ ...S, perimeterWall: true }).lays[0];
  assert.ok(walled.W > g.W, 'the wall stands outside the plot');
  assert.deepEqual(walled.plot, [g.W, g.L], 'the padded floor still carries the plot it was laid out at');
});

test('room sizes: on a mirrored plan the plot grows on both sides, the room gets its size and the plan still mirrors', () => {
  let exact = 0, all = 0;
  for (const mode of [{ symmetric: true }, { mirror: true }]) for (const { S, rand } of bases(2026122, 10, mode)) {
    if (!STYLES[S.style].sym) continue;
    const before = floorLays(S).lays[0], list = rooms(before), r = list[Math.floor(rand() * list.length)];
    const [w0, l0] = size(r), want = { w: w0 + 6 + Math.floor(rand() * 10), l: l0 + 6 + Math.floor(rand() * 10) };
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: want } } }).lays[0];
    const name = `${S.style} (seed ${S.seed}) ${r.name} ${w0} × ${l0} to ${want.w} × ${want.l}`;
    for (const a of symAxes(S)) assert.ok(isMirrored(ly, a), `${name}: still mirrors on ${a}`);
    assert.ok(ly.W <= 300 && ly.L <= 300, name);
    assert.deepEqual(ly.unreachable, before.unreachable, `${name}: every room still reachable`);
    const got = size(ly.spaces.find(s => s.name === r.name));
    if (got[0] === fit(S, want.w) && got[1] === fit(S, want.l)) exact++;
    all++;
  }
  assert.ok(exact >= all * 0.85, `${exact} of ${all} exact`);
});

test('room sizes: on a mirrored plan a room\'s mirror images take its size, and the first room\'s size wins', () => {
  let seen = 0;
  for (const { S } of bases(911, 12, { symmetric: true })) {
    if (!STYLES[S.style].sym) continue;
    const before = floorLays(S).lays[0];
    const r = rooms(before).find(s => s.kind !== 'hub');
    if (!r) continue;
    const [w0, l0] = size(r);
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w: w0 + 2, l: l0 + 2 } } } }).lays[0];
    for (const t of ly.sizeTwins || []) {
      assert.equal(t.of, r.name);
      const a = size(ly.spaces.find(s => s.name === r.name)), b = size(ly.spaces.find(s => s.name === t.name));
      assert.deepEqual(b, a, `${S.style} (seed ${S.seed}): ${t.name} the same size as ${r.name}`);
      seen++;
    }
  }
  assert.ok(seen > 0, 'some mirror images');
});

test('room sizes: a sized room on an upper floor gets its size more often: the ground floor grows under it', () => {
  let exact = 0, all = 0;
  for (const { S, rand } of bases(4242, 16, { floors: 3, symmetric: false, mirror: false })) {
    const lays = floorLays(S).lays, f = 1 + Math.floor(rand() * 2), lay = lays[f];
    if (lay === lays[f - 1]) continue;   // repeats the floor below
    const list = rooms(lay), r = list[Math.floor(rand() * list.length)];
    const [w0, l0] = size(r), want = { w: w0 + 3 + Math.floor(rand() * 6), l: l0 + 3 + Math.floor(rand() * 6) };
    const ly = floorLays({ ...S, roomOverrides: { [`F${f + 1}|${r.name}`]: { size: want } } }).lays[f];
    const s = ly.spaces.find(q => q.name === r.name), got = size(s);
    const short = (ly.sizeShort || []).find(q => q.name === r.name);
    if (got[0] === fit(S, want.w) && got[1] === fit(S, want.l)) exact++;
    else if (s) assert.ok(short, `${S.style} (seed ${S.seed}) floor ${f + 1} ${r.name}: listed short`);
    all++;
  }
  // (about 2 in 10 before the ground floor could grow under them; about 7 in 10 now)
  assert.ok(all > 0 && exact >= all * 0.5, `${exact} of ${all} exact`);
});

test('room sizes: stair towers keep their size (no size boxes)', () => {
  for (const { S } of bases(77, 30, { floors: 3, stairTowers: '1' })) {
    S.palette = S.palette || { accent: null, bar: null };
    const lays = floorLays(S).lays;
    for (const g of roomRows(S, { lays, accs: [] })) for (const rm of g.rooms) if (/^Stair Tower/.test(rm.name)) { assert.equal(rm.sizable, false); return; }
  }
});

test('room sizes: at the 400-block limit a sized room may take a neighbour\'s place, and says so', () => {
  let seen = 0;
  for (const { S, rand } of bases(1, 20, { symmetric: false, mirror: false, width: 390, length: 390 })) {
    S.palette = S.palette || { accent: null, bar: null };
    const before = floorLays(S).lays[0], list = rooms(before).filter(s => s.kind !== 'hub' && !s.stairTower);
    const r = list[Math.floor(rand() * list.length)], [w0, l0] = size(r), want = { w: w0 + 120, l: l0 + 120 };
    const T = { ...S, roomOverrides: { [r.name]: { size: want } } }, lays = floorLays(T).lays, ly = lays[0];
    const rm = ly.sizeRemoved || [];
    if (!rm.length) continue;
    seen++;
    const name = `${S.style} (seed ${S.seed}) ${r.name}`;
    for (const x of rm) {
      assert.equal(x.for, r.name, name);
      assert.ok(!ly.spaces.some(s => s.name === x.name && s.area > 0), `${name}: ${x.name} gone`);
    }
    assert.deepEqual(ly.unreachable, before.unreachable, `${name}: every room still reachable`);
    const got = size(ly.spaces.find(s => s.name === r.name));
    assert.ok(Math.abs(got[0] - want.w) + Math.abs(got[1] - want.l) < Math.abs(w0 - want.w) + Math.abs(l0 - want.l), `${name}: nearer its size`);
    const row = roomRows(T, { lays, accs: [] })[0].rooms.find(q => q.name === r.name);
    assert.match(row.note || '', /Took the place of .*400-block limit/, name);
  }
  assert.ok(seen > 0, 'some bases at the limit remove a room');
});

test('room sizes: while the plot can still grow, no room is removed', () => {
  for (const { S, rand } of bases(3, 20, { width: 120, length: 120 })) {
    const before = floorLays(S).lays[0], list = rooms(before), r = list[Math.floor(rand() * list.length)];
    const [w0, l0] = size(r);
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w: w0 + 20, l: l0 + 20 } } } }).lays[0];
    assert.equal(ly.sizeRemoved, undefined, `${S.style} (seed ${S.seed})`);
  }
});


test('room sizes: the page says which rooms were removed for a room size', async () => {
  const { resultNotes } = await import('../docs/js/results.js');
  const room = name => ({ kind: 'room', name, area: 100 });
  const lay = { unreachable: [], warnings: [], spaces: [room('Core'), room('East Room'), room('West Room')], sizeRemoved: [{ name: 'North Room', for: 'Core' }] };
  const notes = resultNotes({ rooms: 4 }, { tiers: [] }, { plan: { lays: [lay] }, model: { warnings: [] }, stats: {} });
  const n = notes.find(x => /removed/.test(x));
  assert.ok(n && /^1 room removed/.test(n) && n.includes('North Room') && n.includes('Core') && n.includes('400-block limit'), n);
  assert.ok(!notes.some(x => /^Only \d+ of \d+ rooms fit/.test(x)), 'no "only ... rooms fit" note for the room the size took');
});

// random district ground floors (not castles)
function districts(seed, n, fixed = {}) {
  const rand = lcg(seed), out = [];
  while (out.length < n) {
    const S = randomSettings(rand, ['White lab'], { floors: 1, ...fixed });
    if (STYLES[S.style].district && !STYLES[S.style].castle && roomsSizable(S)) out.push({ S, rand });
  }
  return out;
}
// a building's inside size, wall to wall: [w, l, rooms]
const bldSize = (ly, bld) => {
  const rs = ly.spaces.filter(s => s.bld === bld && s.area > 0 && s.box && s.kind !== 'corridor');
  return [Math.max(...rs.map(s => s.box.x1)) - Math.min(...rs.map(s => s.box.x0)) + 1, Math.max(...rs.map(s => s.box.z1)) - Math.min(...rs.map(s => s.box.z0)) + 1, rs.length];
};
const multiRoom = ly => [...new Set(ly.spaces.filter(s => s.bld && s.door && s.area > 0).map(s => s.bld))].filter(b => ly.spaces.filter(s => s.bld === b && s.area > 0).length > 1);

test('room sizes: in a district a sized room gets its size, and the district grows to fit', () => {
  let exact = 0, all = 0, grew = 0;
  for (const { S, rand } of districts(51, 30, { symmetric: false, mirror: false })) {
    const before = floorLays(S).lays[0], list = rooms(before), r = list[Math.floor(rand() * list.length)];
    const [w0, l0] = size(r), want = { w: w0 + Math.floor(rand() * 12), l: l0 + Math.floor(rand() * 12) };
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: want } } }).lays[0];
    const name = `${S.style} (seed ${S.seed}) ${r.name}`;
    assert.deepEqual(ly.unreachable, before.unreachable, `${name}: every room still reachable`);
    const got = size(ly.spaces.find(s => s.name === r.name));
    if (got[0] === fit(S, want.w) && got[1] === fit(S, want.l)) exact++;
    if (ly.grew) grew++;
    all++;
  }
  assert.ok(exact >= all * 0.9, `${exact} of ${all} exact`);
  assert.ok(grew > 0, 'some districts grew');
});

test('room sizes: a district building given a size comes out that size, and the plan still mirrors', () => {
  let exact = 0, all = 0;
  for (const mode of [{ symmetric: false, mirror: false }, { symmetric: true }]) for (const { S, rand } of districts(52, 25, mode)) {
    const before = floorLays(S).lays[0], multi = multiRoom(before);
    if (!multi.length) continue;
    const b = multi[Math.floor(rand() * multi.length)], main = before.spaces.find(s => s.bld === b && s.door);
    const [w0, l0] = bldSize(before, b), want = { w: w0 + Math.floor(rand() * 12), l: l0 + Math.floor(rand() * 12) };
    const ly = floorLays({ ...S, roomOverrides: { [main.name]: { bsize: want } } }).lays[0];
    const name = `${S.style} (seed ${S.seed}) ${main.name}`;
    assert.deepEqual(ly.unreachable, before.unreachable, `${name}: every room still reachable`);
    if (STYLES[S.style].sym) for (const a of symAxes(S) || []) assert.ok(isMirrored(ly, a), `${name}: still mirrors on ${a}`);
    const m2 = ly.spaces.find(s => s.name === main.name), [w, l] = bldSize(ly, m2.bld);
    if (w === fit(S, want.w) && l === fit(S, want.l)) exact++;
    else assert.ok((ly.bldShort || []).some(e => e.name === main.name), `${name}: listed off its size`);
    all++;
  }
  assert.ok(all > 10 && exact >= all * 0.85, `${exact} of ${all} exact`);
});

test('room sizes: a smaller district building takes length off its largest rooms, none under 5 blocks', () => {
  let exact = 0, all = 0;
  for (const { S, rand } of districts(53, 25, { symmetric: false, mirror: false })) {
    const before = floorLays(S).lays[0], multi = multiRoom(before);
    if (!multi.length) continue;
    const b = multi[Math.floor(rand() * multi.length)], main = before.spaces.find(s => s.bld === b && s.door);
    const [w0, l0] = bldSize(before, b), want = { w: w0 - Math.floor(rand() * 4), l: l0 - Math.floor(rand() * 4) };
    const ly = floorLays({ ...S, roomOverrides: { [main.name]: { bsize: want } } }).lays[0];
    const m2 = ly.spaces.find(s => s.name === main.name), [w, l] = bldSize(ly, m2.bld);
    for (const s of ly.spaces.filter(q => q.bld === m2.bld && q.area > 0 && q.box)) assert.ok(Math.min(...size(s)) >= 4, `${S.style} (seed ${S.seed}) ${s.name}: ${size(s)}`);
    if (w === fit(S, want.w) && l === fit(S, want.l)) exact++;
    all++;
  }
  assert.ok(all > 10 && exact >= all * 0.7, `${exact} of ${all} exact`);
});

test('room sizes: a stretch line never runs along a road', () => {
  // a 40 × 30 plot: a road (sidewalks and asphalt) along x across rows 12 to 18, and a room above it
  const W = 40, L = 30, type = new Uint8Array(W * L), sid = new Int16Array(W * L).fill(-1), ground = new Uint8Array(W * L);
  for (let z = 12; z <= 18; z++) for (let x = 0; x < W; x++) ground[x + z * W] = z === 12 || z === 18 ? GROUND.WALK : GROUND.ROAD;
  for (let z = 3; z <= 9; z++) for (let x = 10; x <= 20; x++) { type[x + z * W] = FLOOR; sid[x + z * W] = 0; }
  const spaces = [{ id: 0, kind: 'room', name: 'Room', area: 77, rects: [{ x0: 10, z0: 3, x1: 20, z1: 9 }] }];
  const st = stretchRooms({ W, L, type, sid, spaces, sym: [], ground }, new Map([[0, { w: 0, l: 12 }]]));
  assert.ok(st, 'the plot grew');
  const roadRows = [];
  for (let z = 0; z < st.L; z++) if (st.ground[5 + z * st.W] === GROUND.ROAD) roadRows.push(z);
  assert.equal(roadRows.length, 5, `the road is still 5 blocks of asphalt across: rows ${roadRows}`);
});

test('room sizes: district buildings have a row with their size in the Rooms list', () => {
  assert.equal(buildingSizes({ style: 'cross', roomOverrides: { Core: { bsize: { w: 9, l: 9 } } }, roomNames: {} }), null, 'not a district');
  for (const { S } of districts(54, 10)) {
    S.palette = S.palette || { accent: null, bar: null };
    const lays = floorLays(S).lays, multi = multiRoom(lays[0]);
    if (!multi.length) continue;
    const g = roomRows(S, { lays, accs: [] })[0];
    const heads = g.rooms.filter(r => r.building);
    assert.equal(heads.length, multi.length, `${S.style} (seed ${S.seed}): one building row for each building of 2+ rooms`);
    const b = heads[0].building;
    assert.ok(b.w > 0 && b.l > 0 && /inside/.test(b.size), JSON.stringify(b));
    setBuildingSize(S, 0, b.name, b.w + 4, b.l + 2);
    assert.deepEqual(S.roomOverrides[b.name].bsize, { w: b.w + 4, l: b.l + 2 });
    assert.deepEqual(buildingSizes(S)[b.name], { w: b.w + 4, l: b.l + 2 });
    setBuildingSize(S, 0, b.name, '', '');
    assert.ok(!S.roomOverrides[b.name] || !S.roomOverrides[b.name].bsize, 'both blank clears it');
    return;
  }
  assert.fail('no district with a building of 2+ rooms');
});

test('room sizes: a room left short at the plot limit gets a note under the figures', async () => {
  const { resultNotes } = await import('../docs/js/results.js');
  const { compute, catalogFrom } = await import('../docs/js/pipeline.js');
  const { pageSettings, catalogJson } = await import('../tools/parity/plans.mjs');
  const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
  const S = adopt({ style: 'cross', width: 256, length: 120, rooms: 10, seed: 4242, floors: 1, roomOverrides: { Core: { size: { w: 330, l: 0 } } } });
  const notes = resultNotes(S, cat, compute(S, cat));
  const n = notes.find(x => x.includes('came out smaller than set'));
  assert.ok(n && n.startsWith('1 sized room came out smaller than set: Core'), n);
  assert.ok(n.includes('400-block limit'), n);
  // the same settings, with a size the plot can grow to: no such note
  const T = adopt({ style: 'cross', width: 120, length: 120, rooms: 10, seed: 4242, floors: 1, roomOverrides: { Core: { size: { w: 150, l: 0 } } } });
  assert.ok(!resultNotes(T, cat, compute(T, cat)).some(x => x.includes('came out smaller than set')), 'a size that fits says nothing');
});

test('room sizes: a room the plan can\'t make room for gets a note that doesn\'t blame the limit', async () => {
  const { resultNotes } = await import('../docs/js/results.js');
  const rand = lcg(20261221);
  const room = name => ({ kind: 'room', name, area: 100 });
  // a castle never grows, so a room given a size it can't reach comes out short under the limit
  let lay = null;
  for (let i = 0; i < 40 && !lay; i++) {
    const S = randomSettings(rand, ['White lab'], { floors: 1, style: 'castle' });
    const list = rooms(floorLays(S).lays[0]), r = list[Math.floor(rand() * list.length)];
    if (!r) continue;
    const [w0, l0] = size(r), want = { w: w0 + 20 + Math.floor(rand() * 41), l: l0 + 20 + Math.floor(rand() * 41) };
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: want } } }).lays[0];
    if ((ly.sizeShort || []).some(q => q.name === r.name) && Math.max(...ly.plot) < 399) lay = ly;
  }
  if (!lay) {
    // a plan under the limit that can't make room for the size, by hand
    lay = { unreachable: [], warnings: [], spaces: [room('Core'), room('East Room'), room('West Room')], sizeShort: [{ name: 'Core', w: 90, l: 10, want: { w: 120, l: 14 } }], plot: [120, 120] };
  }
  const notes = resultNotes({ rooms: 4 }, { tiers: [] }, { plan: { lays: [lay] }, model: { warnings: [] }, stats: {} });
  const n = notes.find(x => x.includes('came out smaller than set'));
  assert.ok(n, 'a note about the room left short');
  assert.ok(n.includes('This plan can\'t make room for'), n);
  assert.ok(!n.includes('400-block limit'), n);
});

test('room sizes: a mirror image of a short room isn\'t listed twice', async () => {
  const { resultNotes } = await import('../docs/js/results.js');
  const room = name => ({ kind: 'room', name, area: 100 });
  const lay = {
    unreachable: [], warnings: [], spaces: [room('Core'), room('Lab'), room('Hall')],
    sizeShort: [{ name: 'Core', w: 90, l: 10, want: { w: 120, l: 14 } }, { name: 'Lab', w: 90, l: 10, want: { w: 120, l: 14 } }],
    sizeTwins: [{ name: 'Lab', of: 'Core' }], plot: [120, 120],
  };
  const notes = resultNotes({ rooms: 4 }, { tiers: [] }, { plan: { lays: [lay] }, model: { warnings: [] }, stats: {} });
  const n = notes.find(x => x.includes('came out smaller than set'));
  assert.ok(n && n.startsWith('1 sized room came out smaller than set: Core'), n);
  assert.ok(!n.includes('Lab'), n);
});

test('the mod\'s Rooms changes set and clear a room\'s size', async () => {
  // the bundle replaces __PLANNER_VERSION__ at build time (tools/core-bundle/build.mjs); here it stands in for it
  globalThis.__PLANNER_VERSION__ = 'test';
  // and writes gen/contrast.js, which is not checked in: make it here where the bundle has not been built (CI)
  const { existsSync, mkdirSync, writeFileSync, readFileSync: rd } = await import('node:fs');
  const gen = new URL('../tools/core-bundle/gen/contrast.js', import.meta.url);
  if (!existsSync(gen)) {
    const { contrastTable } = await import('../tools/core-bundle/contrast.mjs');
    const tiles = JSON.parse(rd(new URL('../docs/blocks.json', import.meta.url), 'utf8')).tiles;
    mkdirSync(new URL('.', gen), { recursive: true });
    writeFileSync(gen, `export default ${JSON.stringify(contrastTable((await import('node:url')).fileURLToPath(new URL('../docs/textures.png', import.meta.url)), tiles))};\n`);
  }
  const { init, room } = await import('../tools/core-bundle/entry.mjs');
  const { catalogJson } = await import('../tools/parity/plans.mjs');
  init(JSON.stringify(catalogJson()));
  const S = JSON.stringify({ style: 'cross', seed: 1 });
  const set = room(S, JSON.stringify({ do: 'size', f: 0, name: 'Core', w: 20, l: 15 }));
  assert.deepEqual(JSON.parse(set).roomOverrides.Core.size, { w: 20, l: 15 }, 'the size is set');
  const clear = room(set, JSON.stringify({ do: 'size', f: 0, name: 'Core', w: 0, l: 0 }));
  assert.ok(!JSON.parse(clear).roomOverrides.Core?.size, '0 and 0 clears it');
  const b = room(clear, JSON.stringify({ do: 'bsize', f: 0, name: 'Core', w: 30, l: 25 }));
  assert.deepEqual(JSON.parse(b).roomOverrides.Core.bsize, { w: 30, l: 25 }, 'a district building\'s size is set');
  const all = room(b, JSON.stringify({ do: 'allsize', w: 30, l: 30 }));
  assert.deepEqual(JSON.parse(all).allRoomSize, { w: 30, l: 30 }, 'the size for all rooms is set');
  const off = room(all, JSON.stringify({ do: 'allsize', w: 0, l: 0 }));
  assert.equal(JSON.parse(off).allRoomSize, null, '0 and 0 clears it');
  // one side alone keeps the other (two boxes typed in quickly, before the rooms list is built again)
  const w = room(set, JSON.stringify({ do: 'size', f: 0, name: 'Core', w: 24 }));
  assert.deepEqual(JSON.parse(w).roomOverrides.Core.size, { w: 24, l: 15 }, 'a room\'s length is kept');
  assert.deepEqual(JSON.parse(room(b, JSON.stringify({ do: 'bsize', f: 0, name: 'Core', l: 40 }))).roomOverrides.Core.bsize, { w: 30, l: 40 }, 'a building\'s width is kept');
  assert.deepEqual(JSON.parse(room(all, JSON.stringify({ do: 'allsize', l: 12 }))).allRoomSize, { w: 30, l: 12 }, 'the width for all rooms is kept');
  assert.deepEqual(JSON.parse(room(S, JSON.stringify({ do: 'size', f: 1, name: 'Core', w: 24 }))).roomOverrides['F2|Core'].size, { w: 24, l: 0 }, 'upstairs, one side alone');
});

test('the mod\'s rooms list has the machines to fit, the size for all rooms and its note', async () => {
  const { compute, catalogFrom } = await import('../docs/js/pipeline.js');
  const { pageSettings, catalogJson } = await import('../tools/parity/plans.mjs');
  const cat = catalogFrom(catalogJson()), { adopt } = pageSettings(catalogJson());
  const of = S => { const A = adopt({ width: 120, length: 100, rooms: 10, seed: 4242, floors: 1, ...S }); return roomsForm(A, cat, compute(A, cat, false).plan); };
  const f = of({ style: 'cross', allRoomSize: { w: 120, l: 120 } });
  assert.deepEqual(f.fits[0], ['3 × 3 (Coke Oven, EBF): 11 × 11', 11]);
  assert.equal(f.maxSize, MAX_PLOT);
  assert.deepEqual(f.all.want, { w: 120, l: 120 });
  assert.match(f.all.note, /^\d+ rooms? couldn't reach it, so grew as far as (they|it) could: see the notes under the figures$/);
  assert.deepEqual(of({ style: 'cross' }).all, { want: null, note: null });
  assert.equal(of({ style: 'pyramid' }).all, null, 'a pyramid\'s rooms can\'t be sized');
});

test('room sizes: a size for all rooms brings every smaller room up to it, and larger rooms keep their size', () => {
  for (const { S } of bases(31, 8, { oddRooms: false })) {
    const before = floorLays(S).lays[0], old = new Map(rooms(before).map(r => [r.name, size(r)]));
    const ly = floorLays({ ...S, allRoomSize: { w: 24, l: 24 } }).lays[0];
    const short = new Map((ly.sizeShort || []).map(e => [e.name, e]));
    const name = `${S.style} (seed ${S.seed})`;
    assert.deepEqual(ly.unreachable, [], `${name}: every room still reachable`);
    for (const r of rooms(before)) {
      if (r.tower || r.stairTower) continue;
      const got = size(ly.spaces.find(s => s.name === r.name)), sh = short.get(r.name), [w0, l0] = old.get(r.name);
      if (got[0] < 24 || got[1] < 24) assert.ok(sh && sh.all === true, `${name} ${r.name}: ${got[0]} × ${got[1]}, not listed short for all rooms`);
      if (w0 > 24) assert.ok(got[0] >= w0, `${name} ${r.name}: was ${w0} wide, now ${got[0]}`);
      if (l0 > 24) assert.ok(got[1] >= l0, `${name} ${r.name}: was ${l0} long, now ${got[1]}`);
    }
  }
});

test('room sizes: a room\'s own size comes before the size for all rooms', () => {
  for (const { S } of bases(77, 4, { oddRooms: false })) {
    const r = rooms(floorLays(S).lays[0])[0];
    const ly = floorLays({ ...S, allRoomSize: { w: 24, l: 24 }, roomOverrides: { [r.name]: { size: { w: 14, l: 14 } } } }).lays[0];
    const got = size(ly.spaces.find(s => s.name === r.name)), sh = (ly.sizeShort || []).find(e => e.name === r.name);
    const name = `${S.style} (seed ${S.seed}) ${r.name}`;
    if (got[0] !== 14 || got[1] !== 14) assert.ok(sh && !sh.all, `${name}: ${got[0]} × ${got[1]}, not its own size and not listed without all`);
  }
});

test('room sizes: rooms short of the size for all rooms get a note saying how many', async () => {
  const { resultNotes } = await import('../docs/js/results.js');
  const { compute, catalogFrom } = await import('../docs/js/pipeline.js');
  const { pageSettings, catalogJson } = await import('../tools/parity/plans.mjs');
  const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
  const S = adopt({ style: 'cross', width: 120, length: 100, rooms: 10, seed: 4242, floors: 1, allRoomSize: { w: 120, l: 120 } });
  const notes = resultNotes(S, cat, compute(S, cat));
  const n = notes.find(x => /couldn't reach the size set for all rooms/.test(x));
  assert.ok(n && /^\d+ of \d+ rooms couldn't reach the size set for all rooms \(120 × 120\)/.test(n), n);
  assert.ok(n.includes('400-block limit'), n);
  // the same settings with a size every room already reaches: no such note
  const T = adopt({ style: 'cross', width: 120, length: 100, rooms: 10, seed: 4242, floors: 1, allRoomSize: { w: 20, l: 20 } });
  assert.ok(!resultNotes(T, cat, compute(T, cat)).some(x => /couldn't reach the size set for all rooms/.test(x)), 'a size every room reaches says nothing');
});

test('room sizes: the All rooms size has its own padlock for Randomize', async () => {
  const { catalogFrom, randomBase } = await import('../docs/js/pipeline.js');
  const { catalogJson } = await import('../tools/parity/plans.mjs');
  const { LOCKABLE, sectionLocks } = await import('../docs/js/settings.js');
  const cat = catalogFrom(catalogJson());
  assert.ok(LOCKABLE.includes('allRoomSize') && sectionLocks('rooms').includes('allRoomSize'), 'a padlock of its own, and the Rooms section padlock covers it');
  const S0 = { ...randomSettings(lcg(5), ['White lab'], { floors: 1 }), allRoomSize: { w: 20, l: 18 } };
  const kept = randomBase({ ...S0, locks: ['allRoomSize'] }, cat, lcg(3));
  assert.ok(kept.S, 'a base within its tries');
  assert.deepEqual(kept.S.allRoomSize, { w: 20, l: 18 }, 'locked: kept');
  const kept2 = randomBase({ ...S0, locks: ['perRoom'] }, cat, lcg(3));
  assert.ok(kept2.S);
  assert.equal(kept2.S.allRoomSize, null, 'the per-room colours padlock does not lock it');
  const gone = randomBase({ ...S0, locks: [] }, cat, lcg(3));
  assert.ok(gone.S);
  assert.equal(gone.S.allRoomSize, null, 'unlocked: Randomize clears it');
});

test('room sizes: a sized room grows evenly about its middle, so its doorways keep their width', () => {
  // wizard towers with round rooms, mirrored, all rooms 32 × 32: the turrets grow from 9 to 33 across. They stay
  // centred on the passages between them, so the entrances in line with the passages are whole doorways
  const S = { ...randomSettings(lcg(9), ['White lab'], { floors: 1 }), style: 'tower', width: 48, length: 48, rooms: 3, corridor: 3, door: 3,
    seed: 46939, entrances: ['N', 'S', 'E'], mirror: true, symmetric: false, roomShape: 'round', oddRooms: true, overhang: 0, atrium: 1,
    roomOverrides: {}, roomNames: {}, allRoomSize: { w: 32, l: 32 } };
  const before = floorLays({ ...S, allRoomSize: null }).lays[0], l = floorLays(S).lays[0];
  const mid = q => (q.box.z0 + q.box.z1) / 2;
  for (const q of l.spaces.filter(q => q.round && q.box)) {
    const was = before.spaces.find(p => p.name === q.name);
    assert.ok(Math.abs(mid(q) - mid(was)) <= 1, `${q.name} stays centred: z ${mid(was)} -> ${mid(q)}`);
  }
  for (const e of l.entrances) assert.equal(e.cells.length, 3, `the ${e.side} entrance is 3 wide: ${JSON.stringify(e.cells)}`);
});

test('room sizes: Rooms list keeps one size for all rooms', () => {
  const S = {};
  setAllRoomSize(S, '30', 25.6);
  assert.deepEqual(S.allRoomSize, { w: 30, l: 26 }, 'whole blocks');
  setAllRoomSize(S, 900, 0);
  assert.deepEqual(S.allRoomSize, { w: MAX_PLOT, l: 0 }, 'at most the plot limit');
  setAllRoomSize(S, '', 0);
  assert.equal(S.allRoomSize, null, 'both blank clears it');
});
