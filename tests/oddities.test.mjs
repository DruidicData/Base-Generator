// Bases the odd-things test (tools/oddities) found faults in, once fixed: none of them comes back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute, randomBase } from '../docs/js/pipeline.js';
import { mixOf, pressOf, rng } from '../tools/oddities/mix.mjs';
import { look } from '../tools/oddities/look.mjs';
import { generate, GROUND } from '../docs/js/layout.js';
import { floorLays } from '../docs/js/plans.js';
import { DEFAULT, presets } from '../docs/js/themes.js';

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

test('odd things: a corridor that runs into a higher core has a wall above its roof, and the glass tower of a grand hall stands on the roof over it', () => {
  for (const n of [7076, 7067]) clean(mixOf(n, cat), `mix ${n}`, 'Room open to the outside', 'Floating in the air');
});

test('odd things: no front door has a tunnel across it, and an opening onto an atrium is one doorway', () => {
  for (const n of [7056, 7129, 7182]) clean(mixOf(n, cat), `mix ${n}`, 'Front door with no way out', 'Blocked doorway');
  clean(pressOf(9104, cat), 'Randomize 9104', 'Narrow doorway');
});

test('odd things: a stairwell leaves a way past it on the gallery upstairs', () => {
  const { model: m } = compute(pressOf(9320, cat), cat), y = m.storeys[1].y, solid = (x, h, z) => !!m.vox[x + m.W * (z + m.L * h)];
  // the corner of the gallery the stairs came up in: from one side of it to the other without going round the atrium
  const free = (x, z) => x > 34 && x < 60 && z > 0 && z < 17 && solid(x, y, z) && !solid(x, y + 1, z) && !solid(x, y + 2, z), seen = new Set(['36,14']), q = [[36, 14]];
  assert.ok(free(36, 14) && free(50, 1));
  while (q.length) { const [x, z] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + a},${z + b}`; if (!seen.has(k) && free(x + a, z + b)) { seen.add(k); q.push([x + a, z + b]); } } }
  assert.ok(seen.has('50,1'), 'the gallery is shut by the stairs');
});

test('odd things: every front door in a district can be reached from its streets', () => {
  const D = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
  for (const [width, length, seed, rooms, corridor, door, roomShape, symmetric] of [[120, 131, 27894, 5, 2, 4, 'rect'], [86, 95, 22439, 5, 2, 4, 'rect'], [111, 116, 62996, 4, 6, 3, 'round'], [99, 122, 26493, 6, 4, 1, 'octagon'], [120, 131, 27894, 5, 2, 4, 'rect', true]]) {
    const S = { ...DEFAULT(), style: 'town', width, length, seed, rooms, corridor, door, roomShape, symmetric: !!symmetric, floors: 1 }, l = floorLays(S).lays[0], t = (x, z) => x < 0 || z < 0 || x >= l.W || z >= l.L ? 0 : l.type[x + l.W * z];
    // (from the streets and squares, without leaving the plot)
    const G = GROUND, out = new Set(), q = []; for (let i = 0; i < l.W * l.L; i++) if (l.type[i] === 0 && [G.ROAD, G.LINE, G.WALK, G.PATH, G.PLAZA].includes(l.ground[i])) { out.add(i); q.push(i); }
    while (q.length) { const i = q.pop(), x = i % l.W, z = (i / l.W) | 0; for (const [a, b] of Object.values(D)) { const X = x + a, Z = z + b, j = X + l.W * Z; if (X >= 0 && Z >= 0 && X < l.W && Z < l.L && !out.has(j) && t(X, Z) === 0) { out.add(j); q.push(j); } } }
    for (const e of l.entrances) { const [a, b] = D[e.side]; assert.ok(e.cells.some(([x, z]) => out.has(x + a + l.W * (z + b))), `${seed}: ${e.side} ${e.cells[0]}`); }
  }
});

test('odd things: a pyramid one floor high has no lamp or pane hanging in its open doorways', () => {
  for (const o of [{ pyramidShafts: true, doorH: 5 }, { lightSlot: true, doorH: 7, storeyH: 6, corrH: 14, roomH: 14 }]) for (const style of ['pyramid', 'necropolis'])
    clean({ ...DEFAULT(), style, floors: 1, width: 77, length: 82, seed: 160, palette: { ...presets(cat).Castle }, ...o }, `${style} ${JSON.stringify(o)}`, 'Floating in the air');
});

test('odd things: the core of a small ring with wide corridors has a way in', () => {
  for (const [size, corridor] of [[40, 5], [40, 6], [44, 6], [48, 7], [52, 8]]) for (const rooms of [6, 12]) assert.deepEqual(generate({ ...DEFAULT(), style: 'ring', width: size, length: size, corridor, rooms, floors: 1, seed: 1 }).unreachable, [], `${size}, corridors ${corridor}`);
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

test('odd things: a tomb\'s pillared halls have one row of pillars round an open middle, and none before a doorway', () => {
  let halls = 0, wide = 0;
  for (const [i, tombAxis] of ['straight', 'bent', 'cross', 'bent'].entries()) for (const size of [48, 80, 120]) {
    const r = compute({ ...pressOf(25, cat), style: 'tomb', tombAxis, fineDetail: 'off', monument: 'off', sarcophagus: false, wallBars: false, seed: 31 * i + size, width: size, length: size, rooms: 5 + 2 * i, tombLevels: 1 + i % 3, tombDetails: false, noLights: true, roomShape: 'rect' }, cat, false), { W, L, vox, storeys } = r.model;
    r.plan.lays.forEach((g, k) => g.spaces.filter(s => s.pillared && s.area).forEach(s => {
      const T = (x, z) => g.type[x + W * z], arms = s.rects.length > 1 ? s.rects : [s.box], y = storeys[k].y + 3; let n = 0;
      for (let z = s.box.z0; z <= s.box.z1; z++) for (let x = s.box.x0; x <= s.box.x1; x++) {
        if (T(x, z) !== 1 || g.sid[x + W * z] !== s.id || !vox[x + W * (z + L * y)] || !vox[x + W * (z + L * (y + 1))]) continue;
        const wall = Math.min(...arms.filter(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1).map(b => Math.min(x - b.x0, b.x1 - x, z - b.z0, b.z1 - z)));
        n++; assert.ok(wall <= 5, `${tombAxis} ${size}: a pillar ${wall} in from the wall of ${s.name}, at ${x} ${z}`);
        for (let e = 1; e <= wall + 1; e++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (wall > 1) assert.notEqual(T(x + e * dx, z + e * dz), 3, `${tombAxis} ${size}: before a doorway of ${s.name}`);
      }
      halls++; if (Math.min(s.box.x1 - s.box.x0, s.box.z1 - s.box.z0) > 18) { wide++; assert.ok(n >= 6, `${s.name}: ${n} pillars`); }
    }));
  }
  assert.ok(halls > 12 && wide > 5, `${halls} halls, ${wide} wide`);
});

test('odd things: a forecourt monument stands at the end of a street or before a doorway, with nothing in the way', () => {
  let streets = 0, doors = 0;
  for (const style of ['town', 'city', 'village', 'suburb', 'industrial', 'warehouse', 'cross', 'ring']) for (let i = 0; i < 10; i++) {
    const S = { ...pressOf(25, cat), style, monument: 'galaxy', monumentAt: 'auto', monumentSize: 23, seed: 77 * i + 3, width: 48 + i % 5 * 16, length: 48 + i % 4 * 18, rooms: 4 + i % 9, corridor: 2 + i % 6, mirror: i % 2 === 0, symmetric: false, perimeterWall: false, tunnels: 'off', tunnelStreets: 'off' };
    const { lays } = floorLays(S), g = lays[0], at = (x, z) => x + g.W * z;
    for (const m of lays.monuments || []) {
      if (m.kind !== 'front') continue;
      const ns = /[NS]/.test(m.side), far = /[SE]/.test(m.side), mid = m[ns ? 'x' : 'z'] + m.n / 2, row = far ? m[ns ? 'z' : 'x'] - 1 : m[ns ? 'z' : 'x'] + m.n;
      for (const [x, z] of m.walk) assert.ok(lays.every(l => l.type[at(x, z)] === 0), `${style} ${i}: the walk meets a building at ${x} ${z}`);
      if (m.walk.length) { doors++; continue; }
      // the street: paved in line with the monument, from its steps back to the buildings
      streets++;
      for (let b = row, n = 0; n < 3; n++, b += far ? -1 : 1) { const a = Math.floor(mid), code = g.ground[ns ? at(a, b) : at(b, a)]; assert.ok(code && code !== GROUND.GREEN && code !== GROUND.YARD, `${style} ${i}: no street at ${a} ${b}`); }
    }
  }
  assert.ok(streets > 20 && doors > 10, `${streets} streets, ${doors} doorways`);
});

test('odd things: the corbel under a hanging turret is one carved shape, not a cone of small pillars', () => {
  for (const pillarCarve of ['plain', 'tech', 'flutes']) for (const width of [40, 56, 96]) {
    const S = { ...pressOf(25, cat), style: 'tower', width, length: width, floors: 5, storeyH: 7, hangTurrets: true, fineDetail: 'tiles', detailSet: 'own', turretCorbels: true, pillarCarve, monument: 'off', perimeterWall: false, seed: 51473, mirror: true };
    const { model: M } = compute(S, cat), at = (x, y, z) => M.pal[M.vox[x + M.W * (z + M.L * y)]], b = [99, 99, 99, 0, 0, 0];
    M.vox.forEach((v, i) => { if (/Turret corbel/.test(M.pal[v]?.label)) [i % M.W, i / M.W / M.L | 0, (i / M.W | 0) % M.L].forEach((n, k) => { b[k] = Math.min(b[k], n); b[k + 3] = Math.max(b[k + 3], n); }); });
    assert.ok(b[3] > b[0], `${pillarCarve} ${width}: no corbel`);
    // nothing hangs beside it, and none of its blocks is carved as a pillar
    for (let y = b[1]; y <= b[4]; y++) for (let z = b[2]; z <= b[5]; z++) for (let x = b[0]; x <= b[3]; x++) {
      const q = at(x, y, z), out = !at(x, 1, z) || at(x, 1, z).flags & 1 || y > M.floorY;
      const alone = q && !/Turret corbel/.test(q.label) && [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([i, j, k]) => { const p = at(x + i, y + j, z + k); return !p || /Turret corbel/.test(p.label); });
      if (alone && out) assert.ok(!/tech strip|carving/.test(q.label), `${pillarCarve} ${width}: ${q.label} at ${x} ${y} ${z}`);
    }
    // it reads the same from both sides
    for (let y = b[1]; y <= b[4]; y++) for (let x = 0; x < M.W / 2; x++) for (let z = b[2]; z <= b[5]; z++) assert.equal(/Turret corbel/.test(at(x, y, z)?.label), /Turret corbel/.test(at(M.W - 1 - x, y, z)?.label), `${width}: ${x} ${y} ${z}`);
  }
});

test('odd things: courtyards are open to the sky by default and with Randomize, unless their glass roof is locked', () => {
  assert.equal(DEFAULT().courtyard, 'open');
  for (let n = 1; n <= 8; n++) assert.equal(pressOf(n, cat).courtyard, 'open', `Randomize ${n}`);
  const S = { ...DEFAULT(), courtyard: 'glass', locks: ['courtyard'] };
  S.palette = { ...presets(cat)[S.preset] };
  for (let i = 1; i <= 3; i++) assert.equal(randomBase(S, cat, rng(i)).S.courtyard, 'glass');
});

test('detailed pools: every stretch of water gets a rim, a bed and an edge, off by default, the same on both sides of a mirrored plan', () => {
  assert.equal(DEFAULT().poolTiles, false);
  let mirrored = 0;
  const part = /^.*(Pool (?:rim|edge|lamp|bed|jet))/;
  for (const [preset, style] of [['Castle', 'town'], ['Space station', 'suburb'], ['Cityscape', 'city'], ['Tidecaller', 'courtyard']]) {
    const S = { ...DEFAULT(), preset, style, width: 112, length: 112, water: true, courtyard: 'open', mirror: true, fineDetail: 'tiles', detailSet: 'own', seed: 5, palette: { ...presets(cat)[preset] } };
    const off = compute({ ...S, poolTiles: false }, cat).model, { model: M } = compute({ ...S, poolTiles: true }, cat), WL = M.W * M.L, F = M.floorY | 0;
    assert.ok(!off.pal.some(p => part.test(p?.label || '')), `${preset}: pool detail with the switch off`);
    const of = i => part.exec(M.pal[M.vox[i]]?.label || '')?.[1] || '', wet = i => /water/.test(M.pal[M.vox[i]]?.id || ''), seen = new Set();
    let n = 0;
    for (let c = 0; c < WL; c++) {
      if (of(c + WL * (F + 1))) seen.add(of(c + WL * (F + 1)));
      if (!wet(c + WL * F)) continue;
      n++;
      assert.equal(of(c + WL * (F - 2)), 'Pool bed', `${preset}: no bed at ${c % M.W} ${c / M.W | 0}`);
      for (const ax of M.sym || []) {
        const x = c % M.W, z = c / M.W | 0, m = ax === 'x' ? M.W - 1 - x + z * M.W : x + (M.L - 1 - z) * M.W;
        // (a canal 3 wide on the middle line of an even plot is half a block off it, so its water is not mirrored)
        const same = [-2, -1, 0, 1, 2].every(a => [-2, -1, 0, 1, 2].every(b => wet(c + a + b * M.W + WL * F) === wet(m + (ax === 'x' ? -a : a) + (ax === 'x' ? b : -b) * M.W + WL * F)));
        if (!same) continue;
        mirrored++;
        assert.equal(of(c + WL * (F + 1)), of(m + WL * (F + 1)), `${preset}: over the water at ${x} ${z}`);
      }
    }
    assert.ok(n && seen.has('Pool rim'), `${preset}: ${n} water, ${[...seen]}`);
  }
  assert.ok(mirrored, 'no mirrored plan had water');
});

test('free view: the ground is open over water, so the bed of a pool can be seen', async () => {
  const { buildMesh } = await import('../docs/js/free.js');
  const W = 5, L = 4, H = 4, pal = [null, { id: 'stone', color: '888888' }, { id: 'minecraft:water', color: '3f76e4', flags: 5 }], vox = new Uint16Array(W * L * H).fill(1, 0, 3 * W * L);
  for (const y of [1, 2]) for (const [x, z] of [[1, 1], [2, 1], [2, 2]]) vox[x + W * (z + L * y)] = 2;
  const { holes, ground } = buildMesh({ W, L, H, vox, pal, floorY: 2 });
  const over = (x, z) => holes.some(q => { const X = q.map(p => p[0]), Z = q.map(p => p[2]); return Math.min(...X) <= x && Math.max(...X) > x && Math.min(...Z) <= z && Math.max(...Z) > z; });
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) assert.equal(over(x, z), vox[x + W * (z + 2 * L)] !== 2, `${x} ${z}`);
  assert.equal(ground.length, 4);
  vox.fill(1); assert.equal(buildMesh({ W, L, H, vox, pal: pal.slice(0, 2), floorY: 2 }).holes, null);
});

test('odd things: a roof comb stands on a flat roof, over a round temple room too, and suits its size', () => {
  for (const [width, length, least] of [[72, 80, 9], [120, 144, 15]]) for (const roundRoof of ['spire', 'dome', 'flat']) {
    const S = { ...DEFAULT(), style: 'pyramid', width, length, rooms: 12, floors: 3, storeyH: 8, corridor: 3, floorPlans: [{ roomShape: 'rect' }, { roomShape: 'mixed' }, { roomShape: 'round' }], mirror: true, pyramidPlan: 'ziggurat', pyramidTop: 'comb', roundRoof, monument: 'off', bands: false, seed: 64762 };
    S.palette = { ...presets(cat)[S.preset] };
    const { model: M, plan } = compute(S, cat), b = plan.lays.at(-1).spaces.find(s => s.temple).box, at = (x, y, z) => M.vox[x + M.W * (z + M.L * y)];
    const topOf = (x, z) => { let y = M.H - 1; while (y > 0 && !at(x, y, z)) y--; return y; };
    const zc = (b.z0 + b.z1) >> 1, xc = (b.x0 + b.x1) >> 1, quarter = b.z0 + ((b.z1 - b.z0) >> 2), roof = topOf(xc, quarter), name = `${width}, ${roundRoof}`;
    // the roof beside the comb is flat from end to end, and the comb rises above it by its own height only
    for (let x = b.x0 + 2; x <= b.x1 - 2; x++) assert.ok(Math.abs(topOf(x, quarter) - roof) <= 1, `${name}: the roof is ${topOf(x, quarter)} high at ${x}, ${roof} in the middle`);
    const rise = topOf(xc, zc) - roof;
    assert.ok(rise >= least && rise <= 18, `${name}: the comb is ${rise} high`);
  }
});

test('odd things: a light hidden in a lawn is a paving stone or a garden light, never a copy of the street beside it', () => {
  let lights = 0;
  for (const style of ['suburb', 'city', 'town']) for (const fineDetail of ['tiles', 'off']) for (const seed of [1, 2]) {
    const S = { ...DEFAULT(), style, width: 96, length: 96, seed, fineDetail, detailSet: 'theme' };
    S.palette = { ...presets(cat)[S.preset] };
    const { model: M, plan } = compute(S, cat), WL = M.W * M.L, road = S.palette.road;
    for (let i = 0; i < WL; i++) {
      const p = M.pal[M.vox[i + WL * (M.floorY | 0)]];
      if (plan.lays[0].ground?.[i] !== GROUND.GREEN || !p) continue;
      assert.ok(p.id !== road.id || (p.meta | 0) !== (road.meta | 0), `${style} ${seed}: a road block in the lawn at ${i % M.W} ${i / M.W | 0}`);
      if (p.glow || p.light) lights++;
    }
  }
  assert.ok(lights > 20, `${lights} lights in the lawns`);
});

test('odd things: the roads of mirrored warehouse districts and cities are whole: one network, never two roads side by side', () => {
  let made = 0;
  for (const style of ['warehouse', 'city']) for (const [width, length] of [[104, 72], [72, 105], [128, 112], [121, 144], [56, 64]]) for (const how of [{ symmetric: true }, { mirror: true }]) for (const seed of [3, 96048]) {
    const l = floorLays({ ...DEFAULT(), style, width, length, rooms: 12, corridor: 5, door: 4, seed, floors: 1, ...how }).lays[0], { W, L, ground: g } = l, name = `${style} ${width}x${length} ${JSON.stringify(how)} ${seed}`;
    const road = i => g[i] === 1 || g[i] === 2, first = g.findIndex((_, i) => road(i)), seen = new Set([first]), todo = [first];
    while (todo.length) { const i = todo.pop(), x = i % W, z = i / W | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = i + a + b * W; if (x + a < 0 || z + b < 0 || x + a >= W || z + b >= L || seen.has(j) || !road(j)) continue; seen.add(j); todo.push(j); } }
    if (style === 'warehouse') assert.equal(seen.size, g.reduce((n, q) => n + (q === 1 || q === 2), 0), `${name}: a road joined to no other`);
    // (across the plot from one side to the other: between two roads that run its whole length there is a building somewhere)
    for (const ax of [0, 1]) {
      const [N, M] = ax ? [L, W] : [W, L], at = (t, u) => ax ? u + t * W : t + u * W, full = [];
      for (let t = 0; t < N; t++) { let all = true; for (let u = 0; u < M && all; u++) if (!road(at(t, u))) all = false; full.push(all); }
      for (let t = 1, end = -1; t < N; t++) if (full[t - 1] && !full[t]) end = t; else if (full[t] && !full[t - 1] && end > 0) { let built = false; for (let a = end; a < t && !built; a++) for (let u = 0; u < M; u++) if (l.type[at(a, u)] === 1) { built = true; break; } assert.ok(built || t - end >= 12, `${name}: two roads ${t - end} apart with nothing between them`); made++; }
    }
  }
  assert.ok(made > 10);
});
