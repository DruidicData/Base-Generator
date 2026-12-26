// Round crossings of corridors (DETAIL-PLAN.md section 34).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { formState } from '../docs/js/settings.js';
import { FLOOR, WALL } from '../docs/js/layout.js';
import { evenRooms } from '../docs/js/oddrooms.js';
import { crossingCells } from '../docs/js/crossings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const base = (o = {}) => { const S = { ...DEFAULT(), width: 61, length: 61, style: 'grid', corridor: 4, detailLimit: 0, roundCrossings: true, ...o }; S.palette = { ...themes[S.preset] }; return S; };
const found = (S, r) => problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror }).filter(t => !/tiles, which/.test(t));
const rooms = lay => lay.spaces.filter(s => s.area > 0 && s.kind !== 'corridor'), areaOf = list => list.reduce((n, s) => n + s.area, 0);

test('round crossings: a round space of corridor in a smooth wall, no room lost or left with less floor, on a plot grown to fit', () => {
  for (const o of [{}, { style: 'ring', symmetric: true }, { corridor: 3, floors: 2 }]) {
    const S = base({ preset: 'White lab', ...o }), r = compute(S, cat), lay = r.plan.lays[0], m = r.model, was = compute({ ...S, roundCrossings: false }, cat).plan.lays[0], Y = m.storeys[0].y;
    assert.ok(lay.rounds.length >= 3); assert.equal(rooms(lay).length, rooms(was).length);
    assert.ok(areaOf(rooms(lay)) >= areaOf(rooms(was)), 'as much room as before');
    assert.deepEqual([lay.W - was.W, lay.L - was.L], [lay.grew.w, lay.grew.l]); assert.ok(lay.W * lay.L < 1.6 * was.W * was.L, 'not much larger');
    for (const q of lay.rounds) {
      assert.ok(q.arms.filter(Boolean).length >= 3);
      let cut = 0;
      for (const [x, z, c] of crossingCells(q)) {
        const i = x + lay.W * z, p = m.pal[m.vox[i + lay.W * lay.L * (Y + 2)]];
        if (lay.type[i] === FLOOR) { assert.equal(lay.spaces[lay.sid[i]].kind, 'corridor'); assert.equal(m.vox[i + lay.W * lay.L * (Y + 2)], 0, 'clear to walk through'); }
        else { assert.equal(lay.type[i], WALL); assert.ok(c); assert.equal(p.shape, c.shape); cut++; }
      }
      assert.ok(cut >= 8, `${cut} blocks cut round`);
    }
    assert.deepEqual(found(S, r), []);
  }
});

test('round crossings: a dome under the ceiling, or one of glass on the roof, and a ring in the floor', () => {
  for (const corridorCeiling of ['vault', 'glass']) {
    const S = base({ preset: 'Castle', fineDetail: 'tiles', corridorCeiling }), r = compute(S, cat), m = r.model, q = r.plan.lays[0].rounds[0], at = (x, y, z) => m.pal[m.vox[x + m.W * (z + m.L * y)]]?.label || '';
    const col = Array.from({ length: m.H }, (_, y) => at(Math.floor(q.x), y, Math.floor(q.z)));
    assert.ok(col.includes(corridorCeiling === 'vault' ? 'Vaulted ceiling' : 'Glass ceiling'), 'over its middle');
    assert.match(at(Math.floor(q.x), m.storeys[0].y, Math.floor(q.z)), /Floor of a round crossing$/);
    const top = re => m.vox.reduce((n, v, i) => re.test(m.pal[v]?.label || '') ? Math.max(n, i / (m.W * m.L) | 0) : n, 0);
    if (corridorCeiling === 'glass') assert.ok(top(/^Glass ceiling$/) > (compute({ ...S, roundCrossings: false }, cat).model.storeys[0].y + S.corrH + 2), 'higher than its corridors');
    assert.deepEqual(found(S, r), []);
  }
});

test('round crossings: mirrored plans stay mirrored, odd rooms stay odd, and rooms with a size of their own keep it', () => {
  for (const o of [{ style: 'ring' }, { style: 'grid', width: 90, length: 80 }]) {
    const lay = compute(base({ symmetric: true, ...o }), cat).plan.lays[0]; assert.ok(lay.rounds.length);
    for (let z = 0; z < lay.L; z++) for (let x = 0; x < lay.W; x++) { const t = lay.type[x + lay.W * z]; assert.equal(t, lay.type[lay.W - 1 - x + lay.W * z]); assert.equal(t, lay.type[x + lay.W * (lay.L - 1 - z)]); }
  }
  for (const seed of [3, 4, 5]) for (const style of ['grid', 'ring']) { const lay = compute(base({ oddRooms: true, seed, style }), cat).plan.lays[0]; assert.ok(lay.rounds.length); assert.deepEqual(evenRooms(lay), [], `${style} ${seed}`); }
  const name = rooms(compute(base({ roundCrossings: false }), cat).plan.lays[0]).find(s => s.kind === 'room').name;
  const lay = compute(base({ roomOverrides: { [name]: { size: { w: 21, l: 19 } } } }), cat).plan.lays[0], own = lay.spaces.find(s => s.name === name);
  assert.ok(lay.rounds.length); assert.deepEqual([own.box.x1 - own.box.x0 + 1, own.box.z1 - own.box.z0 + 1, own.area], [21, 19, 21 * 19]);
});

test('round crossings: off to begin with, only for Ring and Grid with rectangular rooms, and no new problems on random bases', () => {
  const D = DEFAULT(), gone = o => !!formState({ ...D, ...o }).hidden.roundCrossingsF;
  assert.equal(D.roundCrossings, false); assert.equal(gone({ style: 'grid', roomShape: 'rect' }), false); assert.equal(gone({ style: 'cross' }), true); assert.equal(gone({ style: 'ring', roomShape: 'round' }), true);
  const same = o => { const a = compute(base({ ...o, roundCrossings: false }), cat).model.vox, b = compute(base(o), cat).model.vox; assert.deepEqual(a, b); };
  same({ style: 'cross' }); same({ style: 'grid', roomShape: 'round' });
  let s = 811; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296, pick = a => a[Math.floor(rand() * a.length)];
  let on = 0;
  for (let n = 0; n < 14; n++) {
    const S = base({ style: pick(['ring', 'grid']), width: 40 + Math.floor(rand() * 50), length: 40 + Math.floor(rand() * 50), rooms: 4 + Math.floor(rand() * 10), floors: pick([1, 2]), corridor: pick([2, 3, 4, 5, 6]), seed: Math.floor(rand() * 1e6), preset: pick(Object.keys(themes)), symmetric: rand() < 0.3, oddRooms: rand() < 0.3, basement: rand() < 0.3, fineDetail: pick(['tiles', 'off']), corridorCeiling: pick(['off', 'vault', 'glass']) });
    const now = compute(S, cat), none = !now.plan.lays[0].rounds, old = found(S, compute({ ...S, roundCrossings: false }, cat)), extra = found(S, now).filter(t => !old.includes(t));
    if (none) { assert.equal(extra.length, 1); assert.match(extra[0], /has space to be round/); } else { on++; assert.deepEqual(extra, [], `${S.style} ${S.seed}`); }
  }
  assert.ok(on >= 7, `${on}`);
});

test('round crossings: they move with the building when monuments make the plot grow', () => {
  const o = { preset: 'Castle', style: 'ring', width: 78, length: 70, rooms: 7, symmetric: true, corridorCeiling: 'vault', fineDetail: 'tiles', monumentAt: 'front', monumentSize: 14 };
  const a = compute(base({ ...o, monument: 'off' }), cat), b = compute(base({ ...o, monument: 'lion' }), cat), p = a.plan.lays[0], q = b.plan.lays[0];
  const oz = q.entrances[0].cells[0][1] - p.entrances[0].cells[0][1], m = a.model, n = b.model;
  assert.ok(oz > 10 && p.rounds.length === 4);
  assert.deepEqual(q.rounds.map(r => [r.x, r.z, r.x0, r.z0, r.x1, r.z1]), p.rounds.map(r => [r.x, r.z + oz, r.x0, r.z0 + oz, r.x1, r.z1 + oz]));
  let domes = 0;
  for (let y = 0; y < m.H; y++) for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) {
    const u = m.pal[m.vox[x + m.W * (z + m.L * y)]], v = n.pal[n.vox[x + n.W * (z + oz + n.L * y)]], is = t => t?.label === 'Vaulted ceiling';
    assert.equal(is(v), is(u), `${x},${y},${z}`); if (is(u)) { domes++; assert.equal(v.detail.length, u.detail.length); }
  }
  assert.ok(domes > 200);
  // two monuments, one on each side of a plot more than 150 blocks across
  const two = compute(base({ preset: 'Castle', width: 144, length: 80, rooms: 14, corridor: 5, corrH: 6, seed: 11, detailSet: 'theme', fineDetail: 'tiles', monument: 'dragon', monumentSize: 27 }), cat);
  assert.equal(two.model.monuments.length, 2); assert.ok(two.plan.lays[0].rounds.length > 0);
});
