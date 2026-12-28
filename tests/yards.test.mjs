// Courtyards you can use (DETAIL-PLAN.md section 28): small doorways into them, and a garden, a pool, a monument or machines inside.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems, isSymmetric } from '../docs/js/check.js';
import { floorLays } from '../docs/js/plans.js';
import { randomSettings } from '../docs/js/randomize.js';
import { DOOR } from '../docs/js/layout.js';
import { bays, yardDesign, yardLook } from '../docs/js/yards.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const base = (o = {}) => { const S = { ...DEFAULT(), style: 'ring', width: 112, length: 112, rooms: 20, floors: 2, symmetric: true, preset: 'Castle', ...o }; S.palette = { ...presets(cat)[S.preset] }; return S; };
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

for (const look of ['garden', 'water', 'monument', 'tech']) for (const tiles of [false, true]) test(`courtyards you can use (${look}${tiles ? ', fine detail' : ''}): two ways into each, clear and joined inside, mirrored, lit and passing every check`, () => {
  const S = base({ yards: look, ...(tiles ? { fineDetail: 'tiles', outsideTiles: true, groundPlants: true, potPlants: true, wallPlants: true } : {}) });
  const { plan, model, stats } = compute(S, cat), l = plan.lays[0], { W, L, vox } = model, F = model.floorY;
  assert.deepEqual(problems(plan.lays, model, stats, [0, 64, 0], { symmetric: true }), []);
  assert.ok(isSymmetric(l));
  assert.equal(l.yards.length, 4);
  const v = (x, y, z) => vox[x + W * (z + L * y)], id = (x, y, z) => model.pal[v(x, y, z)]?.id || '';
  for (const y of l.yards) {
    assert.ok(y.doors.length >= 2 && new Set(y.doors.map(d => d.side)).size === y.doors.length);
    // on foot from the first way in: over solid ground with two clear blocks, to all the others
    const own = new Set(y.cells), ends = y.doors.map(d => d.cells[0]), stand = (x, z) => v(x, F, z) && !v(x, F + 1, z) && !v(x, F + 2, z) && !/water/.test(id(x, F, z));
    for (const d of y.doors) { assert.ok(d.cells.length <= 2); for (const [x, z] of d.cells) { assert.equal(l.type[x + z * W], DOOR); assert.ok(stand(x, z)); assert.equal(l.spaces[d.space].kind, 'corridor'); } }
    const seen = new Set([ends[0][0] + ends[0][1] * W]), todo = [ends[0]], goal = new Set(ends.map(([x, z]) => x + z * W));
    while (todo.length) { const [x, z] = todo.pop(); for (const [a, b] of D4) { const c = x + a + (z + b) * W; if (!seen.has(c) && (own.has(c) || goal.has(c)) && stand(x + a, z + b)) { seen.add(c); todo.push([x + a, z + b]); } } }
    for (const c of goal) assert.ok(seen.has(c), 'a way in that cannot be reached from the first');
    for (const c of y.cells) { assert.ok(v(c % W, F, (c / W) | 0), 'every cell has ground'); if (/water/.test(id(c % W, F, (c / W) | 0))) for (const [a, b] of D4) assert.ok(v(c % W + a, F, ((c / W) | 0) + b)); }
  }
  // the floor above is walled where the ways in are
  const up = F + S.storeyH + 1;
  for (const y of l.yards) for (const d of y.doors) for (const [x, z] of d.cells) assert.ok(v(x, up + 1, z));
  const has = re => model.pal.some((p, i) => p && model.counts[i] > 0 && re.test(p.id));
  if (look === 'garden') assert.ok(has(/^minecraft:leaves/) && has(/^minecraft:log/));
  if (look === 'water') assert.ok(model.water.yards === 4 && model.water.pools >= 4 && model.water.fountains >= 4);
  assert.equal(model.pal.some(p => p?.detail) , tiles);
});

test('courtyards: off to begin with, and then a plan is as it was; small gaps stay closed', () => {
  assert.equal(DEFAULT().yards, 'off'); assert.equal(yardLook({}), null);
  const a = floorLays(base()).lays[0], b = floorLays(base({ yards: 'garden' })).lays[0];
  assert.equal(a.yards, undefined);
  const doors = new Set(b.yards.flatMap(y => y.doors.flatMap(d => d.cells.map(([x, z]) => x + z * b.W))));
  for (let i = 0; i < a.type.length; i++) if (!doors.has(i)) assert.equal(a.type[i], b.type[i]);
  for (const y of b.yards) assert.ok(y.across >= 7);
  assert.ok(!floorLays(base({ style: 'grid', yards: 'garden' })).lays[0].yards);
});

test('courtyards: random ring and cross plans in every look keep their checks', () => {
  let s = 4127, made = 0; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  for (let n = 0; n < 24; n++) {
    const S = { ...DEFAULT(), ...randomSettings(rand, Object.keys(presets(cat)), { style: n % 3 ? 'ring' : 'cross' }) };
    S.palette = { ...presets(cat)[S.preset] };
    if (S.width * S.length > 14000) continue;
    const list = o => { const r = compute({ ...S, ...o }, cat); made += r.plan.lays[0].yards?.length || 0; return problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }); };
    const was = list({ yards: 'off' });
    assert.deepEqual(list({ yards: ['garden', 'water', 'monument', 'tech'][n % 4] }).filter(q => !was.includes(q)), [], `${S.style} ${S.seed}`);
  }
  assert.ok(made > 8);
});

test('courtyards: a design reads the same from both ends, stays off the walls, and beside a large core is split in two or more', () => {
  for (let n = 5; n < 90; n++) { const list = bays(0, n - 1); assert.deepEqual(list, list.map(([a, b]) => [n - 1 - b, n - 1 - a]).reverse()); assert.ok(list[0][0] >= 0 && list.every(([a, b]) => b - a >= 4)); }
  for (const look of ['garden', 'water', 'monument', 'tech']) for (const [w, l] of [[7, 7], [10, 13], [16, 16], [22, 31], [45, 24]]) {
    const cells = []; for (let z = 0; z < l; z++) for (let x = 0; x < w; x++) cells.push([x, z]);
    const box = { x0: 0, z0: 0, x1: w - 1, z1: l - 1 }, across = Math.min(w, l), d = yardDesign({ cells, box, across, look, high: 12 });
    const key = d2 => new Set(d2.map(q => q.join())), all = key(d.blocks), wet = key(d.pools.flatMap(p => p.cells));
    for (const [x, y, z, p] of d.blocks) { assert.ok(all.has([w - 1 - x, y, z, p].join()) && all.has([x, y, l - 1 - z, p].join())); assert.ok(x > 0 && z > 0 && x < w - 1 && z < l - 1); }
    for (const c of wet) { const [x, z] = c.split(',').map(Number); assert.ok(wet.has(`${w - 1 - x},${z}`)); }
    assert.equal(d.ground.length, cells.length);
  }
  const cells = []; for (let z = 0; z < 30; z++) for (let x = 0; x < 30; x++) if (x >= 14 || z >= 14) cells.push([x, z]);
  assert.ok(yardDesign({ cells, box: { x0: 0, z0: 0, x1: 29, z1: 29 }, across: 16, look: 'water', high: 12 }).pools.length > 1);
});

test('courtyards: a large one is one design over the whole of it: the same from every end, joined up on foot, and not one small design again and again', () => {
  for (const look of ['garden', 'water', 'monument', 'tech']) for (const [w, l] of [[34, 34], [41, 36], [55, 90], [72, 79], [111, 60]]) for (const high of [3, 5, 8, 14]) {
    const cells = []; for (let z = 0; z < l; z++) for (let x = 0; x < w; x++) cells.push([x, z]);
    const name = `${look} ${w}x${l}, ${high} high`, d = yardDesign({ cells, box: { x0: 0, z0: 0, x1: w - 1, z1: l - 1 }, across: Math.min(w, l), look, high });
    const all = new Set(d.blocks.map(String)), wet = new Set(d.pools.flatMap(p => p.cells.map(String)));
    assert.equal(wet.size, d.pools.reduce((n, p) => n + p.cells.length, 0), `${name}: water in one pool only`);
    for (const [x, y, z, p] of d.blocks) { assert.ok(all.has(String([w - 1 - x, y, z, p])) && all.has(String([x, y, l - 1 - z, p])), `${name}: ${p} at ${x},${y},${z} has no mirror image`); assert.ok(y >= 1 && y <= high && !(y < 2 && wet.has(`${x},${z}`)), `${name}: ${p} at ${x},${y},${z}`); }
    // on foot from the middle of one side: to the other three, and right round the centre
    const shut = new Set([...wet, ...d.blocks.filter(q => q[1] < 3).map(q => `${q[0]},${q[2]}`)]), seen = new Set([`${w >> 1},0`]), todo = [[w >> 1, 0]];
    while (todo.length) { const [x, z] = todo.pop(); for (const [a, b] of D4) { const p = x + a, q = z + b, k = `${p},${q}`; if (p >= 0 && q >= 0 && p < w && q < l && !shut.has(k) && !seen.has(k)) { seen.add(k); todo.push([p, q]); } } }
    for (const k of [[w >> 1, l - 1], [0, l >> 1], [w - 1, l >> 1]]) assert.ok(seen.has(String(k)), `${name}: no way to ${k}`);
    const near = [...seen].filter(k => { const [x, z] = k.split(',').map(Number); return Math.hypot(x - (w - 1) / 2, z - (l - 1) / 2) < Math.min(w, l) * 0.36 + 2.5; }).length;
    assert.ok(near > 20, `${name}: the centre is shut off`);
    if (look !== 'tech') assert.ok(d.pieces.length <= 1);
  }
});

test('courtyards: To suit the theme, and Randomize gives ring and cross plans one now and then', () => {
  assert.equal(yardLook({ yards: 'theme', preset: 'Castle' }), 'garden'); assert.equal(yardLook({ yards: 'theme', preset: 'Neo lab' }), 'tech');
  assert.equal(yardLook({ yards: 'theme', preset: 'Desert tomb' }), 'monument'); assert.equal(yardLook({ yards: 'theme', preset: 'Castle', water: true }), 'water');
  let s = 9; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296, seen = new Set();
  for (let n = 0; n < 120; n++) seen.add(randomSettings(rand, ['Castle'], { style: 'ring' }).yards);
  assert.equal(seen.size, 6);
  for (let n = 0; n < 40; n++) assert.equal(randomSettings(rand, ['Castle'], { style: 'city' }).yards, 'off');

});

test('courtyards: trees have trunks one block thick, and crops and flowers grow in the beds with fine detail', () => {
  for (const look of ['garden', 'water', 'tech']) for (const [w, l] of [[12, 13], [23, 23], [24, 24], [48, 12], [30, 20]]) {
    const cells = []; for (let z = 0; z < l; z++) for (let x = 0; x < w; x++) cells.push([x, z]);
    const d = yardDesign({ cells, box: { x0: 0, z0: 0, x1: w - 1, z1: l - 1 }, across: Math.min(w, l), look, high: 12, tiles: true }), logs = new Set(d.blocks.filter(q => q[3] === 'yardLog' && q[1] === 1).map(q => `${q[0]},${q[2]}`));
    for (const k of logs) { const [x, z] = k.split(',').map(Number); assert.ok(!logs.has(`${x + 1},${z}`) && !logs.has(`${x},${z + 1}`), `${look} ${w}x${l}: a trunk 2 thick at ${k}`); }
    assert.ok(d.sown.length > 3, `${look} ${w}x${l}`);
    assert.equal(new Set(d.blocks.map(q => q.slice(0, 3).join())).size, d.blocks.length, 'one block in a place');
  }
  // (giant flowers: some in a garden of any shape, one round the corner of the core too)
  for (const cut of [0, 9, 14]) {
    const cells = []; for (let z = 0; z < 23; z++) for (let x = 0; x < 23; x++) if (x < 23 - cut || z < 23 - cut) cells.push([x, z]);
    const d = yardDesign({ cells, box: { x0: 0, z0: 0, x1: 22, z1: 22 }, across: 14, look: 'garden', high: 12, tiles: true, giant: true });
    assert.ok(d.sown.some(q => q[3] === 'giant'), `a corner of ${cut} cut off`);
  }
  const { model: m } = compute(base({ yards: 'tech', preset: 'Space station', fineDetail: 'tiles' }), cat);
  for (const what of ['Crop', 'Growing lamp']) assert.ok(m.pal.some((p, i) => p?.label === what && m.counts[i] > 0), what);
});

test('courtyards: one with a monument in it is open to the sky, the others keep their glass roofs', () => {
  const S = base({ style: 'ring', width: 116, length: 92, rooms: 8, corridor: 4, floors: 1, seed: 7, symmetric: false, preset: 'Space station', fineDetail: 'tiles', monument: 'rocket', monumentAt: 'court', monumentSize: 19, yards: 'theme', courtyard: 'glass' });
  const { plan, model: m } = compute(S, cat), l = plan.lays[0], [s] = m.monuments, mid = s.x + (s.n >> 1) + m.W * (s.z + (s.n >> 1)); let roofed = 0;
  assert.equal(s.kind, 'court');
  for (const cells of l.courts) {
    const glass = cells.filter(c => { for (let y = m.storeys[0].y + 5; y < m.H; y++) if (m.pal[m.vox[c + m.W * m.L * y]]?.id === S.palette.glass.id) return true; return false; }).length;
    if (cells.includes(mid)) assert.equal(glass, 0); else if (glass > cells.length * 0.8) roofed++;
  }
  assert.ok(roofed > 0);
});

test('castle squares: the paved square of a castle without a keep is laid out in the courtyard design of its theme, the same on both sides, with a way through it', () => {
  for (const [preset, width, yards] of [['Castle', 120, 'off'], ['White lab', 88, 'off'], ['Tidecaller', 120, 'off'], ['Nether fortress', 120, 'off'], ['Castle', 120, 'tech'], ['Castle', 170, 'garden']]) {
    const S = { ...DEFAULT(), preset, style: 'castle', castlePlan: 'quad', width, length: width, floors: 2, storeyH: 5, atrium: 1, seed: 29470, yards, palette: { ...presets(cat)[preset] } };
    const { plan, model: m, stats } = compute(S, cat), g = plan.lays[0].ground, { W, L } = m, WL = W * L, F = m.floorY | 0, name = `${preset} ${width} ${yards}`;
    const cells = []; g.forEach((q, i) => { if (q === 7) cells.push(i); });
    assert.ok(cells.length > 60, name);
    assert.deepEqual(problems(plan.lays, m, stats, [0, 64, 0], {}).filter(q => !/symmetric/.test(q)), [], name);
    const at = (c, y) => m.vox[c + WL * (F + y)], kinds = new Set(cells.map(c => at(c, 0)));
    assert.ok(kinds.size >= 3 && cells.some(c => at(c, 1)), `${name}: bare paving`);
    const x0 = Math.min(...cells.map(c => c % W)), x1 = Math.max(...cells.map(c => c % W));
    for (const c of cells) { const o = x0 + x1 - c % W + W * (c / W | 0); assert.equal(!!at(o, 1), !!at(c, 1), `${name}: mirrored at ${c % W} ${c / W | 0}`); }
    // from the path outside it, a way leads into the square
    const open = c => g[c] && !at(c, 1) && !at(c, 2) && at(c, 0) && !/water/.test(m.pal[at(c, 0)].id), from = cells.find(c => g[c + W] === 6 && open(c)), seen = new Set([from]), q = [from];
    while (q.length) { const c = q.pop(); for (const j of [c + 1, c - 1, c + W, c - W]) if (g[j] === 7 && open(j) && !seen.has(j)) { seen.add(j); q.push(j); } }
    assert.ok(from != null && seen.size >= cells.filter(open).length * 0.5, `${name}: ${seen.size} of ${cells.filter(open).length} walked to`);
  }
});
