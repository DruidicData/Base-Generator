// Monuments, the grand hall and the glazed tunnels between pavilions (DETAIL-PLAN.md section 33).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute, randomBase } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems, isSymmetric } from '../docs/js/check.js';
import { randomSettings } from '../docs/js/randomize.js';
import { formState } from '../docs/js/settings.js';
import { FLOOR, OUT, COURT } from '../docs/js/layout.js';
import { MONUMENT_OPTIONS, REDRAWN, monumentName } from '../docs/js/monuments.js';
import { floorLays } from '../docs/js/plans.js';
import { GRAND } from '../docs/js/figures-grand.js';
import { PIECES } from '../docs/js/pieces.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const base = (o = {}) => { const S = { ...DEFAULT(), width: 48, length: 48, rooms: 5, fineDetail: 'tiles', detailLimit: 0, ...o }; S.palette = { ...themes[S.preset] }; return S; };
const cells = ({ model: m }, re) => { const out = []; m.vox.forEach((n, i) => { if (n && re.test(m.pal[n].label || '')) out.push([i % m.W, (i / (m.W * m.L)) | 0, ((i / m.W) | 0) % m.L]); }); return out; };
const found = (S, r) => problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }).filter(t => !/tiles, which/.test(t));

test('monuments: every centrepiece has a large version of its own, and each theme picks one of them', () => {
  const names = MONUMENT_OPTIONS.map(q => q[0]);
  assert.equal(new Set(names).size, names.length);
  for (const n of PIECES) assert.ok(names.includes(n), `${n} is on the menu`);
  for (const n of names) {
    assert.ok(GRAND[n] || REDRAWN[n], `${n} is drawn anew`);
    if (!REDRAWN[n]) continue;
    const { high, parts } = REDRAWN[n], list = parts();
    assert.ok(high >= 60 && high <= 100 && list.length > 5, n);
    for (const p of list) assert.ok(p.lo.length === 3 && p.lo.every((v, i) => v < p.hi[i]) && typeof p.at === 'function', `${n}: a part with a place and a shape`);
  }
  for (const preset of Object.keys(themes)) for (const seed of [1, 2, 3, 4, 5]) assert.ok(names.includes(monumentName(base({ preset, seed, monument: 'theme' }))), preset);
  assert.equal(monumentName(base({ monument: 'nonsense' })), null);
});

test('monuments: before the entrance or in a courtyard, on open ground, clear of the building, and held up from below', () => {
  for (const o of [{ monument: 'knight' }, { monument: 'cubes', preset: 'Castle', monumentAt: 'front', monumentSize: 17 }, { monument: 'theme', style: 'ring', center: 'courtyard', width: 80, length: 80, monumentAt: 'court' }]) {
    const S = base(o), r = compute(S, cat), m = r.model, lay = r.plan.lays[0], [s] = m.monuments, own = cells(r, /^Monument$/);
    assert.equal(m.monuments.length, 1); assert.equal(s.kind, o.monumentAt === 'court' ? 'court' : 'front');
    assert.ok(own.length > 200);
    for (const [x, , z] of own) { assert.ok(x >= s.x && z >= s.z && x < s.x + s.n && z < s.z + s.n || x >= s.x - s.court && z >= s.z - s.court && x < s.x + s.n + s.court && z < s.z + s.n + s.court); assert.ok([OUT, COURT].includes(lay.type[x + z * m.W]), 'nothing of it on a roof'); }
    // (all of it hangs together: from the ground up, block by block, or touching it at a corner)
    const left = new Set(own.map(String)), solid = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < m.W && y < m.H && z < m.L && m.vox[x + m.W * (z + m.L * y)];
    const todo = own.filter(([x, y, z]) => solid(x, y - 1, z) && !left.has(`${x},${y - 1},${z}`)); todo.forEach(c => left.delete(String(c)));
    while (todo.length) { const [x, y, z] = todo.pop(); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const k = `${x + a},${y + b},${z + c}`; if (left.delete(k)) todo.push([x + a, y + b, z + c]); } }
    if (o.monument !== 'cubes') assert.ok(left.size < own.length * 0.05, `${left.size} of ${own.length} blocks stand free of the rest`);
    assert.deepEqual(found(S, r), []);
  }
});

test('monuments: a grand hall is a core open to the roof, and a base that can have none says so', () => {
  for (const floors of [1, 2]) {
    const S = base({ width: 72, length: 72, floors, monument: 'dragon', monumentAt: 'hall' }), r = compute(S, cat), [s] = r.model.monuments;
    assert.equal(s.kind, 'hall');
    for (let z = s.z; z < s.z + s.n; z++) for (let x = s.x; x < s.x + s.n; x++) assert.equal(r.plan.lays[0].type[x + z * r.model.W], FLOOR);
    assert.ok(cells(r, /^Monument$/).length > 200); assert.deepEqual(found(S, r), []);
  }
  const castle = compute(base({ style: 'castle', preset: 'Castle', width: 72, length: 72, monument: 'dragon', monumentAt: 'hall' }), cat);
  assert.notEqual(castle.model.monuments[0]?.kind, 'hall'); assert.ok(castle.model.warnings.some(w => /^A grand hall does not fit/.test(w)));
  const none = compute(base({ monument: 'dragon', monumentAt: 'court' }), cat);
  assert.equal(none.model.monuments.length, 0); assert.ok(none.model.warnings.some(w => /^There is no room for a monument/.test(w)));
});

test('monuments: the size asked for, a block less where the middle of the plot needs it, and a second only on a very wide base', () => {
  const at = o => compute(base({ monument: 'obelisk', ...o }), cat).model;
  for (const n of [12, 23, 35]) { const s = at({ monumentSize: n }).monuments[0]; assert.ok(s.n === n || s.n === n - 1, `${n}: ${s.n}`); }
  assert.ok(at({ monumentSize: 35 }).H > at({ monumentSize: 17 }).H);
  const two = at({ width: 160, length: 64, rooms: 8 }).monuments;
  assert.equal(two.length, 2); assert.notEqual(two[0].name, two[1].name);
  const [a, b] = two; assert.ok(a.x + a.n < b.x || b.x + b.n < a.x || a.z + a.n < b.z || b.z + b.n < a.z);
});

test('glazed tunnels: over the hallways between pavilions, in three looks, with a bay in the longer ones, and the way through stays open', () => {
  const o = { style: 'pavilion', width: 96, length: 96, rooms: 6, hall: 16 }, plain = compute(base(o), cat), seen = new Set();
  assert.equal(cells(plain, /^Tunnel$/).length, 0);
  for (const tunnels of ['shell', 'arcade', 'tube']) {
    const S = base({ ...o, tunnels }), r = compute(S, cat), list = cells(r, /^Tunnel$/), m = r.model, F = m.floorY;
    assert.ok(list.length > 100, tunnels); assert.deepEqual(found(S, r), [], tunnels);
    seen.add(list.length + ' ' + list.reduce((n, [x, y, z]) => n + m.pal[m.vox[x + m.W * (z + m.L * y)]].detail.length, 0));
    // (no hallway is walled up: every cell of its floor away from the edge has 2 blocks of air over it)
    const lay = r.plan.lays[0], T = (x, z) => lay.type[x + z * m.W];
    for (const [x, , z] of list) if (T(x, z) === FLOOR && [-1, 0, 1].every(a => [-1, 0, 1].every(b => T(x + a, z + b) === FLOOR))) for (const y of [1, 2]) assert.equal(m.vox[x + m.W * (z + m.L * (F + y))], 0, `${tunnels} at ${x},${z}`);
  }
  assert.equal(seen.size, 3, 'three looks');
  assert.equal(cells(compute(base({ ...o, tunnels: 'shell', skybridge: false }), cat), /^Tunnel$/).length, 0);
});

test('glazed tunnels: the corridors over the courtyards of a Ring or a Cross, whose glass roofs stay, with every room still reached', () => {
  for (const [o, least, bays] of [[{ style: 'ring', width: 112, length: 112, rooms: 10 }, 4, 4], [{ style: 'ring', width: 72, length: 72, rooms: 8, floors: 2, yards: 'garden' }, 4, 0], [{ style: 'cross', width: 88, length: 88, rooms: 8 }, 4, 0]]) {
    const off = compute(base({ ...o, courtyard: 'glass' }), cat), S = base({ ...o, courtyard: 'glass', tunnels: 'theme' }), r = compute(S, cat), m = r.model, lay = r.plan.lays[0], T = (x, z) => lay.type[x + z * m.W];
    const now = lay.spaces.filter(s => s.spoke); assert.ok(now.length >= least, o.style); assert.ok(now.filter(s => s.rects.length > 1).length >= bays, 'bays');
    assert.ok(!off.plan.lays.some(l => l.spaces.some(s => s.spoke)), 'only with tunnels on');
    assert.deepEqual(found(S, r).filter(t => !found(base({ ...o, courtyard: 'glass' }), off).includes(t)), []); assert.deepEqual(lay.unreachable, []);
    // each is closed in by its own two walls with courtyard beyond them, and joins what lies at its ends through a doorway
    for (const { rects: [q], id } of now) {
      const long = [q.x1 - q.x0, q.z1 - q.z0], ew = [q.x0 - 1, q.x1 + 1].every(x => T(x, q.z0) === 3 || T(x, q.z1) === 3);
      assert.ok(ew || [q.z0 - 1, q.z1 + 1].every(z => T(q.x0, z) === 3 || T(q.x1, z) === 3), JSON.stringify(q)); assert.ok(long[ew ? 0 : 1] >= 3);
      assert.equal(lay.sid[q.x0 + q.z0 * m.W], id);
    }
    // a glass roof over the courtyards beside them where that is set, and none where they are open
    const roofed = m => lay.courts.flat().filter(c => { for (let y = m.floorY + 4; y < m.H; y++) if (m.vox[c + m.W * m.L * y]) return true; return false; }).length;
    assert.equal(roofed(m), lay.courts.flat().length, 'no rain gets in');
    if (!o.floors) assert.ok(roofed(compute({ ...S, courtyard: 'open' }, cat).model) < lay.courts.flat().length / 4, 'open to the sky');
    assert.ok(cells(r, /^Tunnel$/).length > 100);
  }
  // over a tunnel well below them the glass roofs run on
  const low = compute(base({ style: 'ring', width: 112, length: 112, rooms: 10, courtyard: 'glass', tunnels: 'theme', roomH: 8, corrH: 5, storeyH: 8 }), cat), M = low.model, l0 = low.plan.lays[0], glass = i => { let n = 0; for (let y = M.floorY + 8; y < M.H; y++) if (M.pal[M.vox[i + M.W * M.L * y]]?.id === M.pal[M.vox[l0.courts[0][0] + M.W * M.L * y]]?.id && M.vox[i + M.W * M.L * y]) n++; return n; };
  l0.sid.forEach((s, i) => { if (s >= 0 && l0.spaces[s].spoke) assert.ok(glass(i), 'glass over the tunnel'); });
  const twin = compute(base({ style: 'ring', width: 96, length: 96, rooms: 12, symmetric: true, tunnels: 'theme' }), cat); assert.ok(isSymmetric(twin.plan.lays[0]));
});

test('monuments and tunnels: off to begin with, their menus show only where they do something, and random bases bring no new problems', () => {
  const D = DEFAULT(); assert.deepEqual([D.monument, D.monumentSize, D.monumentAt, D.tunnels], ['off', 23, 'auto', 'off']);
  const gone = o => { const h = formState({ ...D, fineDetail: 'tiles', ...o }).hidden; return ['monumentF', 'monumentSizeF', 'monumentAtF', 'tunnelsF'].map(k => !!h[k]); };
  assert.deepEqual(gone({ fineDetail: 'off', monument: 'theme', style: 'pavilion' }), [true, true, true, true]);
  assert.deepEqual(gone({}), [false, true, true, false]);
  assert.equal(gone({ style: 'grid' })[3], true);
  assert.deepEqual(gone({ monument: 'theme', style: 'pavilion' }), [false, false, false, false]);
  assert.equal(gone({ style: 'pavilion', skybridge: false })[3], true);
  let s = 70429, n = 0, stood = 0; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  while (n < 10) {
    const S = { ...DEFAULT(), ...randomSettings(rand, Object.keys(themes)), fineDetail: 'tiles', detailLimit: 0 };
    if (S.width * S.length > 9000) continue;
    n++; S.palette = { ...themes[S.preset] };
    const more = { monument: MONUMENT_OPTIONS[Math.floor(rand() * MONUMENT_OPTIONS.length)][0], monumentSize: 12 + Math.floor(rand() * 16), monumentAt: ['auto', 'front', 'court', 'hall'][n % 4], tunnels: 'theme' };
    const was = compute(S, cat), now = compute({ ...S, ...more }, cat), old = found(S, was); stood += now.model.monuments.length;
    assert.deepEqual(found(S, now).filter(t => !old.includes(t) && !/^A grand hall does not fit|^There is no room for a monument/.test(t)), [], `${S.style} ${S.seed} ${JSON.stringify(more)}`);
  }
  assert.ok(stood >= 5);
  const twin = compute(base({ style: 'ring', width: 96, length: 96, rooms: 12, symmetric: true, monument: 'galaxy' }), cat), { W } = twin.model, [q] = twin.model.monuments;
  assert.equal(q.x * 2 + q.n, W, 'in line with the middle of a mirrored plan'); assert.ok(isSymmetric(twin.plan.lays[0]) || q.kind === 'front');
});

test('monuments: Randomize takes a base with the monument outside when no grand hall fits after a few tries', () => {
  let n = 0;
  for (const seed of [977, 1954]) {
    let s = seed; const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    const S = { ...DEFAULT(), style: 'castle', width: 64, length: 64, locks: ['style', 'width', 'length'], fineDetail: 'tiles', monument: 'galaxy', monumentAt: 'hall', palette: { ...themes['White lab'] } }, g = randomBase(S, cat, rand);
    assert.ok(g.result, g.last[0]); assert.ok(g.tried >= 4, 'looks for a hall first');   // (a castle has none)
    assert.ok(g.result.stats, 'lit and checked'); if (g.result.model.warnings.some(w => /^A grand hall/.test(w))) n++;
    assert.deepEqual(found(g.S, g.result).filter(w => !/^A grand hall|^There is no room for a monument/.test(w)), [], 'nothing else is wrong');
  }
  assert.ok(n, 'and the note says so');
  // with the layout free, it picks ones a hall fits in
  let s = 31, halls = 0; const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296, free = { ...DEFAULT(), width: 88, length: 88, locks: ['width', 'length'], fineDetail: 'tiles', monument: 'galaxy', monumentAt: 'hall' };
  for (let k = 0; k < 3; k++) { const g = randomBase(free, cat, rand); assert.ok(g.result, g.last[0]); assert.ok(['cross', 'pavilion', 'ring', 'grid', 'spine'].includes(g.S.style)); if (g.result.model.monuments[0]?.kind === 'hall') halls++; }
  assert.ok(halls >= 2, `${halls} halls of 3`);
});

test('monuments: the slopes along a wall that its court cuts short end in a full block', () => {
  for (const o of [{ style: 'suburb', width: 136, length: 104, seed: 53983, preset: 'Cityscape', talus: true }, { style: 'pyramid', width: 144, length: 120, corridor: 3, seed: 9950, floors: 2, storeyH: 5, preset: 'Jungle temple', pyramidPlan: 'ziggurat', pyramidRooms: 'grid', pyramidStairs: 'front' }]) {
    const { rooms, ...rest } = base(o), S = { ...rest, rooms: DEFAULT().rooms, monument: 'galaxy' }, r = compute(S, cat);
    assert.ok(r.model.monuments.length, o.style);
    assert.equal(r.model.seams.length, 0, o.style);
  }
});

test('monuments: cut from plain colours, so no block edge draws a grid over them, and lit from inside', () => {
  const EDGED = /froglight|gold_block|iron_block|glowstone|lightgem/;
  for (const [monument, preset] of [['hole', 'Steam era'], ['pharaoh', 'Desert tomb'], ['plasma', 'White lab'], ['dragon', 'Castle'], ['gears', 'Steam era'], ['idol', 'Jungle temple']]) for (const noLights of [false, true]) {
    if (!themes[preset]) continue;
    const r = compute(base({ width: 64, length: 64, monument, preset, monumentSize: 25, noLights }), cat); let lit = 0;
    for (const q of r.model.pal) if (q?.label === 'Monument' && q.detail) {
      const spots = q.detail.filter(d => EDGED.test(d.block.id) && d.block.dye == null), size = spots.reduce((n, { box: b }) => n + (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), 0);
      assert.ok(size <= 8, `${monument}: ${spots[0]?.block.label}`); lit += spots.length; if (noLights) assert.equal(q.light, 0);
    }
    if (monument === 'hole' && !noLights) assert.ok(lit > 50);
  }
});
test('a grand hall: in a cross or between pavilions the plot grows and nothing else is squeezed, so its doorways keep their width', () => {
  for (const [style, seed] of [['cross', 11], ['cross', 3], ['pavilion', 7], ['pavilion', 11]]) {
    const o = { ...base({ style, seed, width: 124, length: 96, rooms: 13, corridor: 5, door: 4, monument: 'hole', monumentSize: 25 }) }, lays = floorLays({ ...o, monumentAt: 'hall' }).lays, l = lays[0], was = floorLays({ ...o, monumentAt: 'front' }).lays[0];
    assert.ok(lays.monuments[0].kind === 'hall' && l.W >= 124); let doors = 0;
    for (const d of l.doors) { doors++; assert.ok(d.cells.length >= 4, `${style} ${seed}: ${JSON.stringify(d.cells)}`); }
    assert.ok(doors > 5);
    const rooms = q => q.spaces.filter(s => s.kind === 'room' && s.area).map(s => s.area).sort((a, b) => a - b);
    if (style === 'cross') assert.ok(rooms(l)[0] >= rooms(was)[0] * 0.8, 'no room shrinks');
  }
  // upstairs too, where the blocks stand on the ones below; a block even one way and odd the other; and a corridor that met the wall between two rooms
  for (const o of [{ style: 'pavilion', seed: 11, width: 124, length: 96, rooms: 13, corridor: 5, door: 4, floors: 2, monumentSize: 31 }, { style: 'pavilion', seed: 2, width: 124, length: 96, rooms: 13, corridor: 5, door: 4, floors: 2, monumentSize: 17 },
    { style: 'cross', seed: 90210, width: 170, length: 170, rooms: 22, corridor: 3, door: 3, floors: 2, monumentSize: 31 }, { style: 'cross', seed: 2, width: 110, length: 130, rooms: 16, corridor: 3, door: 3, floors: 2, monumentSize: 17 }]) {
    const lays = floorLays(base({ ...o, monument: 'hole', monumentAt: 'hall' })).lays; assert.equal(lays.monuments[0].kind, 'hall', o.style);
    for (const l of new Set(lays)) for (const d of l.doors) assert.ok(d.cells.length >= 3, `${o.style} ${o.seed}, floor ${l.floor}: ${JSON.stringify(d.cells)}`);
  }
});

test('glazed tunnels: a round bay is closed all over, its dome run into the tunnel, with nothing of the plain wall left', () => {
  for (const tunnels of ['tube', 'arcade', 'shell']) {
    const r = compute(base({ style: 'pavilion', preset: 'Space station', width: 90, length: 90, rooms: 9, corridor: 5, door: 4, seed: 7, hall: 14, roomH: 7, corrH: 6, tunnels }), cat), m = r.model, l = r.plan.lays[0], Y = m.storeys[0].y; let bays = 0;
    const at = (x, y, z) => m.pal[m.vox[x + m.W * (z + m.L * y)]];
    for (const s of l.spaces) if (s.bridge && s.rects.length > 1) {
      bays++; const b = s.box;
      for (let z = b.z0 - 1; z <= b.z1 + 1; z++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
        const i = x + l.W * z, own = l.type[i] === FLOOR && l.sid[i] === s.id, col = Array.from({ length: 9 }, (_, y) => at(x, Y + 2 + y, z)).filter(Boolean);
        if (own) for (let k = 0; k < 16; k++) { const u = (k & 3) * 4 + 2, w = (k >> 2) * 4 + 2; assert.ok(col.some(q => q.detail?.some(({ box: c }) => c[0] <= u && c[3] > u && c[2] <= w && c[5] > w)), `${tunnels}: a hole over ${x} ${z}`); }
        const inner = x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([c, d]) => l.sid[i + c + l.W * d] === s.id && l.type[i + c + l.W * d] === FLOOR) && l.type[i] === 2 && (s.ew ?? b.x1 - b.x0 > b.z1 - b.z0 ? x >= b.x0 && x <= b.x1 : z >= b.z0 && z <= b.z1);
        if (inner && l.type[i] === 2) assert.ok(col.every(q => q.label === 'Tunnel'), `${tunnels}: ${col.map(q => q.label).join()} at ${x} ${z}`);
      }
    }
    assert.ok(bays > 2, tunnels);
  }
});

test('monuments: no bare strip between a district and the forecourt laid out before it, with overhangs or ledges', () => {
  let made = 0;
  for (const style of ['town', 'suburb', 'city', 'village']) for (const how of [{ overhang: 2 }, { overhang: 5, mirror: true }, { overhang: 0, taludTablero: true }]) {
    const { lays } = floorLays({ ...DEFAULT(), style, width: 104, length: 96, rooms: 10, floors: 2, storeyH: 5, atrium: 1, fineDetail: 'tiles', monument: 'theme', monumentAt: 'auto', seed: 13201, ...how }), g = lays[0];
    if (!lays.monuments?.some(m => m.kind === 'front')) continue;
    made++;
    assert.ok(!g.type.some((t, i) => !t && !g.ground[i]), `${style} ${JSON.stringify(how)}: bare ground`);
  }
  assert.ok(made >= 6, String(made));
});

test('monuments: a way round every one in a courtyard, at least 2 wide outside and in from the buildings, in a necropolis too', () => {
  const base = { rooms: 10, atrium: 1, monument: 'theme', monumentAt: 'auto', fineDetail: 'tiles', castlePlan: 'random', center: 'courtyard', mastabas: true };
  let courts = 0;
  const look = (S, name) => {
    const lays = floorLays(S).lays, g = lays[0], k = lays.monuments?.[0];
    if (!k || k.kind !== 'court') return null;
    courts++;
    for (let x = k.x - 2; x < k.x + k.n + 2; x++) for (let z = k.z - 2; z < k.z + k.n + 2; z++) assert.ok(x >= 0 && z >= 0 && x < g.W && z < g.L && lays.every(l => l.type[x + z * g.W] !== 1 && l.type[x + z * g.W] !== 2), `${name}: a building at ${x} ${z}, monument at ${k.x} ${k.z}, ${k.n} wide`);
    return k;
  };
  for (const style of ['necropolis', 'ring', 'castle', 'suburb', 'village']) for (let s = 1; s <= 8; s++) look({ ...DEFAULT(), ...base, style, width: 72 + (s * 37) % 80, length: 72 + (s * 53) % 80, floors: 1 + s % 2, symmetric: s % 3 === 0, perimeterWall: s % 4 === 0, seed: s }, `${style} ${s}`);
  assert.ok(courts >= 20, `${courts} in courtyards`);
  const k = look({ ...DEFAULT(), ...base, style: 'necropolis', width: 128, length: 144, rooms: 20, floors: 3, necroPlace: 'back', causeway: false, avenue: 'threes', sacredLake: false, seed: 82767 }, 'the wide necropolis');
  assert.ok(k && k.n >= 17, `in the wide necropolis: ${k?.n}`);
});
