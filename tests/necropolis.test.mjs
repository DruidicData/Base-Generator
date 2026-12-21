// The Necropolis (pyramid phase 5): a district round a main pyramid, with temples, a causeway, satellite pyramids,
// a sacred lake, mastaba rows, an avenue and an enclosure wall.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { FLOOR, OUT, STYLES } from '../docs/js/layout.js';
import { formState } from '../docs/js/settings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
// where a player can walk to from a start (one up, three down a step; ladders)
function walker(m, start) {
  const { W, L, H, vox, pal } = m;
  const lad = new Set(pal.flatMap((p, i) => p && p.id === 'minecraft:ladder' ? [i] : []));
  const v = (x, y, z) => (x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H) ? 0 : vox[x + W * (z + L * y)];
  const open = (x, y, z) => { const b = v(x, y, z); return b === 0 || lad.has(b) || pal[b]?.id === 'minecraft:water'; };
  const stand = (x, y, z) => open(x, y, z) && open(x, y + 1, z) && (lad.has(v(x, y, z)) || (v(x, y - 1, z) && !lad.has(v(x, y - 1, z)) && pal[v(x, y - 1, z)]?.id !== 'minecraft:water') || lad.has(v(x, y - 1, z)));
  const key = (x, y, z) => x + W * (z + L * y), seen = new Uint8Array(W * L * H), q = [start];
  seen[key(...start)] = 1;
  while (q.length) {
    const [x, y, z] = q.pop(), next = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [1, 0, -1, -2, -3]) {
      if (dy === 1 && !open(x, y + 2, z)) continue;
      if (dy < 0 && !(open(x + dx, y, z + dz) && open(x + dx, y + 1, z + dz))) continue;
      next.push([x + dx, y + dy, z + dz]);
    }
    if (lad.has(v(x, y, z)) || lad.has(v(x, y - 1, z))) next.push([x, y + 1, z], [x, y - 1, z]);
    for (const n of next) if (n[1] > 0 && n[1] < H - 1 && stand(...n) && !seen[key(...n)]) { seen[key(...n)] = 1; q.push(n); }
  }
  return (x, y, z) => !!seen[key(x, y, z)];
}
const necropolis = (o = {}) => {
  const S = { ...DEFAULT(), style: 'necropolis', pyramidPlan: 'step', pyramidStairs: 'front', floors: 4, rooms: 9, width: 160, length: 200, preset: 'Desert tomb', ...o };
  S.palette = { ...presets(cat)[S.preset] };
  return S;
};

const CASES = [
  ['a step pyramid with a stair up the front, everything on', {}],
  ['a true pyramid, a double enclosure, obelisks, an entrance passage', { pyramidPlan: 'true', enclosure: 'double', avenue: 'obelisks', pyramidEntrance: true, necroSats: 3 }],
  ['a temple, mirrored side to side, three satellites', { pyramidPlan: 'temple', mirror: true, necroSats: 3, roofComb: true }],
  ['Mirror both axes, stairs up each side', { symmetric: true, pyramidStairs: 'four', width: 176, length: 208 }],
  ['only the temples (everything else off), an open causeway', { enclosure: 'off', necroSats: 0, causeway: false, sacredLake: false, mastabas: false, avenue: 'off' }],
  ['a small plot, odd room sizes, the White lab theme', { width: 96, length: 112, floors: 3, pyramidStairs: 'inside', oddRooms: true, preset: 'White lab', necroSats: 1 }],
];
for (const [name, o] of CASES) {
  test(`necropolis (${name}): its buildings round the pyramid, every room reached on foot from the gate, passing every check`, () => {
    const S = necropolis(o), r = compute(S, cat), m = r.model, lays = r.plan.lays, g0 = lays[0], ng = g0.necro;
    assert.deepEqual(problems(lays, m, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror }), []);
    assert.equal(m.seams.length, 0);
    const { W, L, H, vox, pal } = m, at = (x, y, z) => vox[x + W * (z + L * y)], P = (x, y, z) => { const v = at(x, y, z); return v ? pal[v] : null; };
    const y0 = m.storeys[0].y, names = g0.spaces.filter(s => s.area).map(s => s.name.replace(/ \d+$/, ''));
    // the pyramid, on the middle line from west to east, its floors above the ground its own
    const box = lays.pyramid.box;
    assert.equal(box.x0 + box.x1, W - 1, 'centred west to east');
    assert.ok(lays.length >= 3, `${lays.length} floors`);
    for (const l of lays.slice(1)) for (let i = 0; i < W * L; i++) if (l.type[i] !== OUT) { const x = i % W, z = (i / W) | 0; assert.ok(x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1); }
    // the temples, on the middle line south of it, and the other buildings asked for
    assert.ok(names.includes('Mortuary Temple') && names.includes('Valley Temple'), names.join(', '));
    const mort = g0.spaces.find(s => s.name === 'Mortuary Temple'), valley = g0.spaces.find(s => s.name === 'Valley Temple');
    assert.ok(mort.box.z0 > box.z1 && valley.box.z0 > mort.box.z1, 'south of the pyramid, the valley temple furthest');
    const sats = names.filter(n => n === 'Satellite Pyramid').length;
    assert.equal(sats, (S.necroSats | 0) * (S.mirror || S.symmetric ? 2 : 1), `${sats} satellite pyramids`);
    assert.equal(names.includes('Mastaba'), !!S.mastabas);
    // each satellite has a pyramid roof: its middle rises above the top of its walls
    for (const s of g0.spaces.filter(q => q.satellite && q.area)) {
      const b = s.box, xc = (b.x0 + b.x1) >> 1, zc = (b.z0 + b.z1) >> 1;
      let y = H - 1; while (y > 0 && !at(xc, y, zc)) y--;
      let w = H - 1; while (w > 0 && !at(b.x0 - 1, w, zc)) w--;
      assert.ok(y >= w + 3, `${s.name}: a roof ${y - w} above its walls`);
    }
    // walking in from outside the valley temple's south door (the gate) reaches every room of every floor
    const door = g0.entrances.find(e => e.space === valley.id && e.side === 'S');
    assert.ok(door, 'the valley temple opens south');
    const [dx] = door.cells[0], can = walker(m, [dx, y0 + 1, L - 1]);
    for (const st of m.storeys) for (const sp of st.lay.spaces) {
      if (!sp.area) continue;
      let ok = false;
      for (let i = 0; i < W * L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)) ok = true;
      assert.ok(ok, `${sp.name} (floor ${st.k + 1}) walked to`);
    }
    // the enclosure: a ring (or two) a block in from the edge, closed but for the buildings in it
    const rings = S.enclosure === 'double' ? [1, 4] : S.enclosure === 'single' ? [1] : [];
    assert.deepEqual(ng.enclosure ? ng.enclosure.rings : [], rings);
    for (const r of rings) for (let x = r; x <= W - 1 - r; x++) for (const z of [r, L - 1 - r]) {
      if (g0.type[x + z * W] !== OUT) continue;
      for (let y = y0 + 1; y <= y0 + 4; y++) assert.ok(at(x, y, z), `the wall at ${x},${z}`);
    }
    if (!rings.length) for (let x = 0; x < W; x++) assert.ok(!at(x, y0 + 1, 1) || g0.type[x + W] !== OUT, 'no wall');
    // the causeway: walls along it, or a plain path
    const cw = ng.causeway;
    assert.ok(cw && cw.z1 - cw.z0 >= 2, 'a causeway');
    for (let z = cw.z0; z <= cw.z1; z++) for (const x of [cw.x0 - 1, cw.x1 + 1]) assert.equal(!!at(x, y0 + 1, z), S.causeway !== false, `the causeway's side at ${x},${z}`);
    for (let z = cw.z0; z <= cw.z1; z++) for (let x = cw.x0; x <= cw.x1; x++) assert.ok(!at(x, y0 + 1, z) && at(x, y0, z), 'its path clear and paved');
    // the avenue: a statue or obelisk at each of its spots
    assert.equal(ng.avenue.length > 0, S.avenue !== 'off');
    for (const [x, z] of ng.avenue) {
      const tall = S.avenue === 'obelisks' ? 7 : 4;
      for (let y = y0 + 1; y <= y0 + tall; y++) assert.ok(at(x, y, z), `${S.avenue} at ${x},${z}`);
      assert.ok(!at(x, y0 + tall + 1, z));
    }
    // the sacred lake: water, held in
    assert.equal(!!ng.lake, !!S.sacredLake);
    if (S.sacredLake) {
      assert.ok(m.water.lake > 20, `${m.water.lake} blocks of water`);
      const l = ng.lake;
      assert.equal(P((l.x0 + l.x1) >> 1, y0, (l.z0 + l.z1) >> 1)?.id, 'minecraft:water');
    }
    // mirrored: the ground floor's plan mirrors side to side
    if (S.mirror || S.symmetric) for (let z = 0; z < L; z++) for (let x = 0; x < W >> 1; x++) {
      const a = g0.type[x + z * W], b = g0.type[W - 1 - x + z * W];
      assert.equal(a === OUT, b === OUT, `mirrored at ${x},${z}`);
    }
  });
}

test('necropolis: what does not fit is left out, with a warning saying so', () => {
  const S = necropolis({ width: 80, length: 96, floors: 3, necroSats: 3 }), r = compute(S, cat), w = r.model.warnings;
  const sats = r.plan.lays[0].spaces.filter(s => s.satellite && s.area).length;
  assert.ok(sats < 3);
  assert.ok(w.includes(`There is room for only ${sats} of the 3 satellite pyramids: make the plot wider.`), w.join(' ;; '));
});

test('necropolis: its settings show only for it, with the Pyramid settings for its pyramid; not in Randomize', () => {
  const st = o => formState({ ...DEFAULT(), ...o }).hidden;
  assert.equal(st({ style: 'necropolis' }).necF, false);
  assert.equal(st({ style: 'necropolis' }).pyrF, false);
  assert.equal(st({ style: 'necropolis' }).perimeterWallF, true);
  assert.equal(st({ style: 'necropolis' }).entrF, false);
  assert.equal(st({ style: 'pyramid' }).necF, true);
  assert.equal(st({ style: 'city' }).necF, true);
  const d = DEFAULT();
  assert.deepEqual([d.necroSats, d.causeway, d.enclosure, d.avenue, d.sacredLake, d.mastabas], [2, true, 'single', 'statues', true, true]);
  assert.ok(STYLES.necropolis.pyramid && STYLES.necropolis.district, 'kept out of Randomize with the pyramids');
});

test('necropolis: the Pyramid style builds as before (its own square, no district round it)', () => {
  const S = { ...DEFAULT(), style: 'pyramid', pyramidPlan: 'step', pyramidStairs: 'front', floors: 3, width: 64, length: 64, preset: 'Desert tomb', necroSats: 3, enclosure: 'double' };
  S.palette = { ...presets(cat)[S.preset] };
  const r = compute(S, cat), lays = r.plan.lays;
  assert.equal(lays[0].necro, undefined);
  const b = lays.pyramid.box, pad = lays.pyramid.pad | 0;
  assert.deepEqual(b, { x0: pad, z0: pad, x1: lays[0].W - 1 - pad, z1: lays[0].L - 1 - pad });
});
