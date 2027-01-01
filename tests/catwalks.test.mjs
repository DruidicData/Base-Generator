// Catwalks (docs/js/catwalks.js): through a factory's hall, the wells of atriums, courtyards and the ground between houses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { look } from '../tools/oddities/look.mjs';
import { DIRS, deckTile, dressCatwalks, planCatwalks, stepTile } from '../docs/js/catwalks.js';
import { DOOR, FLOOR, symAxes } from '../docs/js/layout.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const make = (o = {}) => { const S = { ...DEFAULT(), width: 72, length: 96, rooms: 10, floors: 3, preset: 'Modern factory', ...o }; S.palette = { ...themes[S.preset] }; return S; };
const key = (x, z, y) => `${x},${z},${y}`;
// what is true of every set of catwalks in a build: each block can be walked on, with 3 clear over it, each leads to a doorway or a gallery by level steps and
// stairs, every edge has a railing, and mirrored plans stay mirrored
function sound(S, what) {
  const r = compute(S, cat), m = r.model, c = m.catwalks; if (!c) return { r, c };
  const v = (x, z, y) => m.vox[x + m.W * (z + m.L * y)], by = new Map(c.cells.map(q => [key(q.x, q.z, q.y), q])), out = new Set(c.opens.map(q => key(...q)));
  const next = q => { const list = []; DIRS.forEach(([dx, dz], n) => {
    const side = by.get(key(q.x + dx, q.z + dz, q.y)), over = by.get(key(q.x + dx, q.z + dz, q.y + 1)), under = by.get(key(q.x + dx, q.z + dz, q.y - 1));
    if (q.d == null) { if (side && (side.d == null || side.d === (n + 2) % 4)) list.push(side); else if (over && over.d === n) list.push(over); else if (out.has(key(q.x + dx, q.z + dz, q.y))) list.push('out'); else assert.ok(v(q.x, q.z, q.y + 1), `${what}: a railing at ${q.x}, ${q.y + 1}, ${q.z}`); return; }
    if (n % 2 !== q.d % 2) { if (!side || side.d !== q.d) assert.ok(v(q.x, q.z, q.y + 1), `${what}: a railing beside the step at ${q.x}, ${q.y}, ${q.z}`); return; }
    const on = n === q.d ? [over?.d === q.d ? over : null, side?.d == null ? side : null] : [under && (under.d == null || under.d === q.d) ? under : null];
    const to = on.find(Boolean); if (to) list.push(to); else if (n !== q.d && q.y - 1 === m.floorY) list.push('out'); else assert.fail(`${what}: the flight at ${q.x}, ${q.y}, ${q.z} leads on`);
  }); return list; };
  for (const q of c.cells) { assert.ok(v(q.x, q.z, q.y), what); /* (a flight's railing climbs into the block over it) */ for (const h of q.d != null && DIRS.some(([dx, dz]) => !by.has(key(q.x + dx, q.z + dz, q.y)) && !by.has(key(q.x + dx, q.z + dz, q.y + 1)) && !by.has(key(q.x + dx, q.z + dz, q.y - 1))) ? [3] : [2, 3]) assert.equal(v(q.x, q.z, q.y + h), 0, `${what}: clear over ${q.x}, ${q.y}, ${q.z}`); }
  const seen = new Set(), ends = []; let sets = 0;
  for (const q0 of c.cells) { const k0 = key(q0.x, q0.z, q0.y); if (seen.has(k0)) continue; seen.add(k0); sets++; const list = [q0]; let n = 0; for (const q of list) for (const t of next(q)) { if (t === 'out') { n++; continue; } const k = key(t.x, t.z, t.y); if (!seen.has(k)) { seen.add(k); list.push(t); } } ends.push(n); }
  assert.ok(ends.every(n => n >= 6), `${what}: each leads somewhere at both ends (${ends})`);
  for (const [x, z, y] of c.opens) { const k = m.storeys.findIndex(s => s.y === y); assert.ok(k > 0 && [FLOOR, DOOR].includes(r.plan.lays[k].type[x + m.W * z]) && v(x, z, y) && !v(x, z, y + 2), `${what}: one can step off at ${x}, ${y}, ${z}`); }
  // (some layouts of houses are not mirrored whatever the setting)
  const same = a => r.plan.lays.every(l => l.type.every((t, i) => { const x = i % m.W, z = i / m.W | 0; return t === l.type[a === 'x' ? m.W - 1 - x + m.W * z : x + m.W * (m.L - 1 - z)]; }));
  for (const a of (symAxes(S, m.W, m.L) || []).filter(same)) for (const q of c.cells) assert.ok(by.has(a === 'x' ? key(m.W - 1 - q.x, q.z, q.y) : key(q.x, m.L - 1 - q.z, q.y)), `${what}: mirrored`);
  return { r, c, sets };
}
const climbs = c => c.cells.filter(q => q.d != null).length, heights = c => new Set(c.cells.filter(q => q.d == null).map(q => q.y)).size;

test('catwalks: in a factory\'s hall long level runs cross from gallery to gallery, joined by whole flights of stairs, with railings, headroom and legs, over no machine bay', () => {
  for (const [o, least] of [[{}, 2], [{ hallWalks: 'one' }, 2], [{ floors: 2, mirror: true }, 1], [{ symmetric: true, length: 112, fineDetail: 'tiles' }, 2], [{ width: 112, length: 112, factoryPlan: 'twin', mirror: true }, 2], [{ galleries: 'one', padSize: '9' }, 2], [{ hallCrane: '2', grandFeature: 'star', length: 120, padSize: '7', floors: 4 }, 3], [{ oddRooms: true, shapes: false }, 2], [{ width: 192, length: 256, floors: 4, seed: 7 }, 3]]) {
    const S = make({ style: 'factory', hallWalks: 'few', ...o }), what = JSON.stringify(o), { r, c } = sound(S, what); assert.ok(c, what);
    assert.deepEqual(problems(r.plan.lays, r.model, r.stats, [0, 64, 0], S), [], what);
    assert.ok(climbs(c) >= 9 && heights(c) >= least, `${what}: ${heights(c)} heights, ${climbs(c)} steps`);
    // (level for the most part: no more than one block in four is a step, and every deck lies on a floor's level but for landings and the one high run)
    assert.ok(climbs(c) * 4 <= c.cells.length, `${what}: ${climbs(c)} steps of ${c.cells.length}`);
    const onFloor = c.cells.filter(q => q.d == null && r.model.storeys.some(s => s.y === q.y)).length, top = Math.max(...r.model.storeys.map(s => s.y)), high = c.cells.filter(q => q.d == null && q.y > top).length; assert.ok(c.cells.length - climbs(c) - onFloor - high <= 9 * 2 * c.runs.length, what);
    for (const p of r.model.pads) assert.ok(!c.cells.some(q => q.x >= p.x && q.z >= p.z && q.x < p.x + p.w && q.z < p.z + p.l), `${what}: none over a machine bay`);
    for (const p of r.model.pads) assert.ok(!c.legs.some(([x, z]) => x >= p.x - 1 && z >= p.z - 1 && x <= p.x + p.w && z <= p.z + p.l), `${what}: no leg in a bay or its border`);
    assert.deepEqual(look(S, r).filter(q => !/Note/.test(q.kind) && /atwalk|Floating|touching nothing|Not mirrored/.test(q.kind + q.what)), [], what);
  }
  const off = compute(make({ style: 'factory' }), cat).model; assert.ok(!off.catwalks);
  assert.ok(compute(make({ style: 'factory', hallWalks: 'few', factoryPlan: 'sawtooth', width: 96 }), cat).model.catwalks === undefined);
});

test('catwalks: on other layouts they cross atriums and the open ground between walls, from doorways on the floors above', () => {
  let made = 0, stairs = 0;
  for (const [i, o] of [{ style: 'ring', center: 'courtyard', width: 88, length: 88 }, { style: 'ring', center: 'courtyard', width: 64, length: 64, fineDetail: 'tiles', symmetric: true }, { style: 'cross', atrium: 3, width: 96 }, { style: 'town', width: 90 }, { style: 'pavilion', width: 90, length: 90, mirror: true }, { style: 'ring', center: 'courtyard', width: 80, length: 80, mirror: true, surround: 'railway' }, { style: 'city', width: 62, length: 72, surround: 'pylons' }, { style: 'city', width: 110, length: 100, floors: 2 }, { style: 'industrial', width: 110, length: 100 }].entries()) {
    const S = make({ walkways: 'few', seed: 7 + i, ...o }), what = JSON.stringify(o), plain = compute({ ...S, walkways: 'off' }, cat), { r, c } = sound(S, what); if (!c) continue;
    made++; stairs += climbs(c);
    assert.deepEqual(problems(r.plan.lays, r.model, r.stats, [0, 64, 0], S), problems(plain.plan.lays, plain.model, plain.stats, [0, 64, 0], S), what);
    assert.ok(r.plan.lays[0].type.every((t, n) => t === plain.plan.lays[0].type[n]), `${what}: no doorway on the ground floor`);
  }
  assert.ok(made >= 5 && stairs > 60, `${made} with catwalks, ${stairs} steps`);
});

test('catwalks: the route finder joins two sides of any open space, keeps clear of what it is told to, and finds nothing where there is no room', () => {
  const W = 40, L = 24, pole = (x, z) => x > 16 && x < 20 && z > 5 && z < 20, free = (x, z, y) => x >= 0 && z >= 0 && x < W && z < L && y < 20 && !pole(x, z);
  const levels = [{ y: 6, floor: 1 }, { y: 9, floor: null }, { y: 12, floor: 2 }], port = (x, z, y) => (x === -1 || x === W) && z >= 0 && z < L && y !== 9;
  const ask = { W, L, box: { x0: 0, z0: 0, x1: W - 1, z1: L - 1 }, free, levels, port };
  for (let seed = 0; seed < 30; seed++) {
    const one = planCatwalks({ ...ask, net: false, seed }), net = planCatwalks({ ...ask, seed }); assert.ok(one && net, `seed ${seed}`);
    for (const r of [one, net]) for (const q of r.cells) assert.ok(free(q.x, q.z, q.y)); assert.ok(net.cells.length >= one.cells.length);
    const d = dressCatwalks(net, { empty: (x, z, y) => free(x, z, y) && y > 0 }); assert.ok(d.cells.some(q => q.lamp) && d.cells.every(q => !q.lamp || !q.open.length)); assert.ok(d.legs.length);
  }
  const routes = new Set(Array.from({ length: 12 }, (_, seed) => JSON.stringify(planCatwalks({ ...ask, net: false, seed }).cells))); assert.ok(routes.size > 4, `${routes.size}: seeds differ`);
  assert.equal(planCatwalks({ ...ask, port: () => false }), null); assert.equal(planCatwalks({ ...ask, free: (x, z) => z === 3 }), null);
});

test('catwalks: in fine detail a deck is an open grating and a flight open treads, with something in every block', () => {
  const count = at => { let n = 0; for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) if (at(x, y, z)) n++; return n; };
  for (const open of [[], ['E'], ['N', 'W'], ['E', 'W']]) { const n = count((x, y, z) => deckTile(open, false, false, x, y, z)); assert.ok(n > 200 && n < 1600, `${open}: ${n}`); assert.ok(!deckTile(open, false, false, 8, 2, 8)); }
  for (let d = 0; d < 4; d++) { const n = count((x, y, z) => stepTile(d, d % 2 ? ['E'] : ['N'], x, y, z)); assert.ok(n > 300 && n < 1600, `${n}`); }
});
