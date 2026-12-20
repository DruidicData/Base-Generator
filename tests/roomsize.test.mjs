// Room sizes (docs/js/roomsize.js): a room given a size in the Rooms list is brought to that size by moving
// walls once the plan is laid out. Random bases from the randomizer, single buildings (districts and castles
// come in a later phase).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { floorLays, roomSizes } from '../docs/js/plans.js';
import { randomSettings } from '../docs/js/randomize.js';
import { STYLES, usable, symAxes } from '../docs/js/layout.js';
import { isMirrored } from '../docs/js/check.js';
import { roomRows, setRoomSize, fitMachine, FIT_MACHINES } from '../docs/js/rooms.js';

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
    if (!STYLES[S.style].district && !STYLES[S.style].castle) out.push({ S, rand });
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
  assert.deepEqual(S.roomOverrides['F2|Lab'], { size: { w: 7, l: 300 } }, 'kept by floor, whole blocks, at most 300');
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

test('room sizes: the plot never grows past 300 blocks; a room that can\'t fit is listed short', () => {
  for (const { S, rand } of bases(300, 4, { symmetric: false, mirror: false, width: 290, length: 290 })) {
    const before = floorLays(S).lays[0], list = rooms(before), r = list[Math.floor(rand() * list.length)];
    const ly = floorLays({ ...S, roomOverrides: { [r.name]: { size: { w: 299, l: 0 } } } }).lays[0];
    assert.ok(ly.W <= 300 && ly.L <= 300, `${S.style} (seed ${S.seed}): ${ly.W} × ${ly.L}`);
    assert.ok(ly.sizeShort.some(q => q.name === r.name), `${S.style} (seed ${S.seed}): listed short`);
  }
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

test('room sizes: at the 300-block limit a sized room may take a neighbour\'s place, and says so', () => {
  let seen = 0;
  for (const { S, rand } of bases(1, 20, { symmetric: false, mirror: false, width: 290, length: 290 })) {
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
    assert.match(row.note || '', /Took the place of .*300-block limit/, name);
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
  assert.ok(n && /^1 room removed/.test(n) && n.includes('North Room') && n.includes('Core') && n.includes('300-block limit'), n);
  assert.ok(!notes.some(x => /^Only \d+ of \d+ rooms fit/.test(x)), 'no "only ... rooms fit" note for the room the size took');
});
