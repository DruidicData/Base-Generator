// Bases the odd-things test (tools/oddities) found faults in, once fixed: none of them comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { mixOf, pressOf } from '../tools/oddities/mix.mjs';
import { look } from '../tools/oddities/look.mjs';
import { generate, GROUND } from '../docs/js/layout.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const clean = (S, name, ...kinds) => {
  const r = compute(S, cat), bad = look(S, r).filter(f => kinds.includes(f.kind));
  assert.deepEqual(bad.map(f => `${name}: ${f.kind}, ${f.what} at ${f.at}`), []);
  return r;
};

test('odd things: no doorway is blocked by a tunnel\'s glass or a pyramid\'s stair', () => {
  for (const n of [283, 272, 200, 302]) clean(mixOf(n, cat), `mix ${n}`, 'Blocked doorway');
  for (const n of [1003, 1050]) clean(pressOf(n, cat), `Randomize ${n}`, 'Blocked doorway');
});

test('odd things: atrium skylights, glass roofs and tunnels leave no hole to the outside', () => {
  for (const n of [58, 136, 237, 273, 307]) clean(mixOf(n, cat), `mix ${n}`, 'Room open to the outside', 'Floating in the air');
});

test('odd things: upstairs corridors lead somewhere, and none runs beside the atrium\'s gallery', () => {
  for (const n of [81, 93, 98, 366]) clean(mixOf(n, cat), `mix ${n}`, 'Corridor that leads nowhere', 'Two corridors side by side');
  for (const n of [28, 176]) clean(pressOf(n, cat), `Randomize ${n}`, 'Corridor that leads nowhere', 'Two corridors side by side');
});

test('odd things: buildings stand against each other or 2 blocks apart, never 1', () => {
  for (const n of [69, 5, 10, 2, 66]) clean(mixOf(n, cat), `mix ${n}`, 'Gap 1 wide between two walls');
});

test('odd things: upper floors keep the wings that narrow corridors and floating bridges lead to', () => {
  const area = (l, n) => l.spaces.reduce((a, s) => a + s.area, 0) / n;
  // (before the fix less than half of each of these floors was left)
  for (const n of [4, 206, 65]) { const l = compute(mixOf(n, cat), cat, false).plan.lays; assert.ok(area(l[1], 1) > 0.5 * area(l[0], 1), `mix ${n}: ${area(l[1], 1)} of ${area(l[0], 1)}`); }
});

test('odd things: with either symmetry option on, what is built on one side stands on the other', () => {
  for (const [mirror, list] of [['one', [2, 22]], ['both', [9, 15, 18, 25]]]) for (const n of list) clean(pressOf(n, cat, { mirror }), `Randomize ${n}, ${mirror}`, 'Not mirrored');
});

test('odd things: no outside window has stairs, a railing or a pillar right behind it', () => {
  for (const n of [1, 2, 24, 26, 113]) clean(mixOf(n, cat), `mix ${n}`, 'Window with a block behind it');
});

test('odd things: a tomb has no domes or spires, over its buried rooms or its building on the surface', () => {
  for (const roundRoof of ['dome', 'spire']) for (const tombEntrance of ['mastaba', 'pylon']) {
    const S = { ...pressOf(19, cat), roomShape: 'round', roundRoof, tombEntrance }, all = roof => compute({ ...S, roundRoof: roof }, cat, false).model;
    assert.equal(S.style, 'tomb');
    const m = all(roundRoof), flat = all('flat');
    assert.equal(m.H, flat.H, `${roundRoof}, ${tombEntrance}`);
    assert.ok(Buffer.from(m.vox.buffer, m.vox.byteOffset, m.vox.byteLength).equals(Buffer.from(flat.vox.buffer, flat.vox.byteOffset, flat.vox.byteLength)), `${roundRoof}, ${tombEntrance}: not as with flat roofs`);
  }
});

test('odd things: no doorway upstairs in a castle opens onto a drop', () => {
  const S = { ...pressOf(25, cat), castlePlan: 'keep', barbican: true, floors: 4, width: 136, length: 144, floorPlans: [] };
  assert.equal(S.style, 'castle');
  clean(S, 'a castle with a barbican', 'Doorway onto a drop');
  // (the barbican's roof is still reached from the floor above it)
  const { lays } = compute(S, cat, false).plan, g = lays[0], bar = g.spaces.findIndex(s => s.barbican && s.area), way = g.doors.find(d => d.a === bar || d.b === bar), at = ([x, z]) => x + z * g.W;
  assert.ok(way.cells.every(c => lays[1].type[at(c)] === 3) && way.cells.every(c => lays[2].type[at(c)] !== 3));
});

test('odd things: the way into a castle\'s keep is in the middle of the path to it', () => {
  let seen = 0;
  for (const castlePlan of ['keep', 'concentric', 'wards']) for (let i = 0; i < 24; i++) {
    const S = { ...pressOf(25, cat), castlePlan, seed: 37 * i + 1, width: 88 + (i * 7) % 60, length: 88 + (i * 11) % 60, floors: 1 + i % 4, roomShape: ['rect', 'round', 'octagon', 'mixed'][i % 4], corridor: 3 + i % 3, floorPlans: [] };
    const g = generate(S), k = g.spaces.findIndex(s => s.area && s.name === 'Keep'), e = g.entrances.find(q => q.space === k);
    if (k < 0) continue;
    seen++; assert.ok(e, `${castlePlan} ${i}: a way in`);
    const south = e.side === 'S', u = e.cells.map(c => c[south ? 0 : 1]).sort((a, b) => a - b), row = e.cells[0][south ? 1 : 0] + (south ? 1 : -1);
    const path = v => g.ground[south ? v + row * g.W : row + v * g.W] === GROUND.PATH;
    let lo = u[0], hi = u[0]; while (path(lo - 1)) lo--; while (path(hi + 1)) hi++;
    assert.ok(u.every(path) && lo + hi === u[0] + u[u.length - 1], `${castlePlan} ${i}: doorway ${u}, path ${lo} to ${hi}`);
  }
  assert.ok(seen > 60);
});

test('odd things: a room with a grand hall in it has the hall\'s tower for a roof, with no hole beside it', () => {
  for (const n of [8, 180, 1100]) clean(pressOf(n, cat), `Randomize ${n}`, 'Room open to the outside');
  clean(pressOf(204, cat, { mirror: 'both' }), 'Randomize 204, both', 'Room open to the outside');
});

test('odd things: a way into a round tower leaves straight wall on both sides of it for its frame', () => {
  const IN = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] };
  let seen = 0;
  for (let i = 0; i < 30; i++) {
    const S = { ...pressOf(25, cat), style: 'tower', roomShape: 'round', seed: 77 * i + 3, width: 44 + i % 5 * 14, length: 44 + i % 4 * 16, rooms: 3 + i % 9, corridor: 2 + i % 6, entrances: ['N', 'E', 'S', 'W'], symmetric: i % 3 === 0 };
    const g = generate(S), at = (x, z) => g.type[x + g.W * z];
    for (const e of g.entrances) {
      if (g.spaces[e.space].kind === 'corridor') continue;
      seen++;
      const [dx, dz] = IN[e.side], u = [Math.abs(dz), Math.abs(dx)], own = e.cells.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1]), a = own[0], b = own[own.length - 1];
      for (const [x, z] of [[a[0] - u[0], a[1] - u[1]], [b[0] + u[0], b[1] + u[1]]]) assert.ok(at(x, z) >= 2 && at(x + dx, z + dz) === 1, `${i}, ${e.side}: wall at ${x} ${z}`);
    }
  }
  assert.ok(seen > 60);
});
