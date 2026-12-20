// Tombs (tomb phase 3): levels dug into the ground under a building on the surface, with earth round them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { FLOOR, OUT, tombGeom } from '../docs/js/layout.js';
import { randomSettings } from '../docs/js/randomize.js';
import { formState } from '../docs/js/settings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const tomb = (o = {}) => {
  const S = { ...DEFAULT(), style: 'tomb', rooms: 9, width: 48, length: 110, tombLevels: 2, preset: 'Desert tomb', ...o };
  S.palette = { ...presets(cat)[S.preset] };
  return S;
};
// where a player can walk to from a start (one up, three down a step; ladders)
function walker(m, start, region = null) {
  const { W, L, H, vox, pal } = m;
  const lad = new Set(pal.flatMap((p, i) => p && p.id === 'minecraft:ladder' ? [i] : []));
  const v = (x, y, z) => (x < 0 || z < 0 || x >= W || z >= L || y < 0 || y >= H) ? 0 : vox[x + W * (z + L * y)];
  const open = (x, y, z) => { const b = v(x, y, z); return b === 0 || lad.has(b); };
  const stand = (x, y, z) => (!region || region(x, z)) && open(x, y, z) && open(x, y + 1, z) && (lad.has(v(x, y, z)) || (v(x, y - 1, z) && !lad.has(v(x, y - 1, z))) || lad.has(v(x, y - 1, z)));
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

const CASES = [
  ['descending corridors, a mastaba', {}],
  ['stair halls, 4 levels, crypt halls', { tombDescent: 'hall', tombLevels: 4, cryptHalls: true, length: 96 }],
  ['a bent axis, 3 levels, a pylon gateway', { tombAxis: 'bent', tombLevels: 3, length: 150, tombEntrance: 'pylon' }],
  ['a cross-shaped burial chamber, wells and crypts, a rock-cut front', { tombAxis: 'cross', tombWell: true, cryptHalls: true, length: 130, tombEntrance: 'rock' }],
  ['a pyramid entrance, tomb details, along x', { width: 120, length: 52, tombEntrance: 'pyramid', tombDetails: true }],
  ['low levels, wide passages, shapes off', { storeyH: 3, corridor: 5, shapes: false, tombWell: true }],
];
for (const [name, o] of CASES) {
  test(`tomb (${name}): every level reached on foot from the door, buried in earth, passing every check`, () => {
    const S = tomb(o), r = compute(S, cat), m = r.model, lays = r.plan.lays, N = m.storeys.length;
    assert.deepEqual(problems(lays, m, r.stats, S.origin, {}), []);
    assert.equal(m.seams.length, 0);
    const geo = tombGeom(S, m.W, m.L);
    assert.equal(N, geo.D + 1);
    assert.equal(m.tomb.levels, geo.D);
    const { W, L, H, vox, pal } = m, gY = m.floorY, top = lays[N - 1], at = (x, y, z) => vox[x + W * (z + L * y)];
    assert.equal(gY, m.storeys[N - 1].y);
    // the levels lie under the ground, the deepest lowest; only the building on the surface has a way in
    m.storeys.slice(0, -1).forEach((st, k) => { assert.ok(st.y + S.storeyH + 1 < gY, `level ${N - 1 - k} under the ground`); assert.equal(lays[k].entrances.length, 0); });
    assert.equal(top.entrances.length, 1);
    // walking in at the door reaches every room of every level
    const e = top.entrances[0], [ex, ez] = e.cells[0], d = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[e.side];
    const can = walker(m, [ex + d[0], gY + 1, ez + d[1]]);
    m.storeys.forEach(st => {
      for (const sp of st.lay.spaces) {
        if (!sp.area) continue;
        let ok = false;
        for (let i = 0; i < W * L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)) ok = true;
        assert.ok(ok, `${sp.name} (floor ${st.k + 1}) walked to`);
      }
    });
    // the earth: where no level lies, the ground is solid up to grass at the surface, and nothing stands above it
    const grass = pal.findIndex(p => p && p.id === 'minecraft:grass');
    // (the way back's hut stands over its shaft)
    const wbs = lays[0].spaces.find(s => s.wayBack && s.area), nearHut = (x, z) => wbs && Math.abs(x - ((wbs.box.x0 + wbs.box.x1) >> 1)) <= 2 && Math.abs(z - ((wbs.box.z0 + wbs.box.z1) >> 1)) <= 2;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (lays.some(l => l.type[x + z * W] !== OUT)) continue;
      for (let y = 0; y <= gY; y++) assert.ok(at(x, y, z), `earth at ${x},${y},${z}`);
      if (S.tombEntrance !== 'rock' && S.tombEntrance !== 'mastaba') { assert.equal(at(x, gY, z), grass); for (let y = gY + 1; y < H; y++) assert.ok(!at(x, y, z) || nearHut(x, z), `above ground at ${x},${y},${z}`); }
    }
    if (!geo.hall) {
      // descending corridors: each level runs on further along the axis than the one above, and the way back
      // climbs from the burial chamber to a doorway on the surface
      const far = l => { let lo = Infinity; for (let i = 0; i < W * L; i++) if (l.type[i] === FLOOR) lo = Math.min(lo, geo.horiz ? i % W : (i / W) | 0); return lo; };
      for (let k = 0; k < N - 2; k++) assert.ok(far(lays[k]) < far(lays[k + 1]), `level ${N - 1 - k} further along`);
      const wb = lays[0].spaces.find(s => s.wayBack && s.area);
      assert.ok(wb, 'a way back');
      const b = wb.box, cx = (b.x0 + b.x1) >> 1, cz = (b.z0 + b.z1) >> 1, inShaft = (x, z) => Math.abs(x - cx) <= 2 && Math.abs(z - cz) <= 2;
      const ring = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]].map(([dx, dz]) => [cx + dx, m.storeys[0].y + 1, cz + dz]);
      const foot = ring.find(p => walker(m, p, inShaft)(...p));
      const up = walker(m, foot, inShaft);
      let out = false;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) === 2 && up(cx + dx, gY + 1, cz + dz)) out = true;
      assert.ok(out, 'the way back reaches the surface');
    } else {
      // stair halls: every level's stair hall under the one above
      const hallAt = l => l.spaces.find(s => s.tombStair && s.area);
      for (let k = 0; k < N - 2; k++) { const a = hallAt(lays[k]).box, b = hallAt(lays[k + 1]).box; assert.deepEqual([a.x0, a.z0, a.x1, a.z1], [b.x0, b.z0, b.x1, b.z1]); }
    }
    // the parts asked for
    const rooms = l => l.spaces.filter(s => s.area && s.kind !== 'corridor');
    if (S.cryptHalls) for (const l of lays.slice(0, -1)) {
      const c = l.spaces.filter(s => s.area && /^Crypt \d/.test(s.name));
      assert.ok(c.length >= 4, `${c.length} crypts`);
      assert.equal(new Set(c.map(s => s.area)).size, 1, 'the crypts are all one size');
    }
    if (S.tombAxis === 'cross') { const bc = lays[0].spaces.find(s => s.name === 'Burial Chamber'); assert.ok(bc.area < (bc.box.x1 - bc.box.x0 + 1) * (bc.box.z1 - bc.box.z0 + 1), 'a cross'); }
    if (S.tombWell && !geo.hall) {
      // a pit under the walkway in a passage of each level but the deepest
      for (let k = 1; k < N - 1; k++) {
        const st = m.storeys[k], P = lays[k];
        let pit = 0;
        for (let i = 0; i < W * L; i++) if (P.type[i] === FLOOR && P.spaces[P.sid[i]].well && !at(i % W, st.y - 2, (i / W) | 0)) pit++;
        assert.ok(pit >= 3, `a pit on floor ${k + 1}`);
      }
    }
    if (S.tombEntrance === 'pylon') {
      const py = top.spaces.filter(s => s.pylon && s.area);
      assert.equal(py.length, 2);
      const tall = s => { const x = s.box.x0, z = s.box.z0; let y = H - 1; while (y > gY && !at(x, y, z)) y--; return y; };
      const chapel = top.spaces.find(s => s.kind === 'hub');
      assert.ok(py.every(s => tall(s) > tall(chapel) + 4));
    }
    if (S.tombEntrance === 'rock') {
      // earth heaped against the sides of the building, its front open
      const c = top.spaces.find(s => s.kind === 'hub').box, dirt = pal.findIndex(p => p && p.id === 'minecraft:dirt');
      const zMid = (c.z0 + c.z1) >> 1;
      assert.equal(at(c.x0 - 2, gY + 2, zMid), dirt);
      assert.ok(!at((c.x0 + c.x1) >> 1, gY + 2, c.z1 + 2));
    }
    if (S.tombEntrance === 'pyramid' && S.shapes !== false) {
      const c = top.spaces.find(s => s.kind === 'hub').box;
      let slopes = 0;
      for (let y = gY + 1; y < H; y++) for (let z = c.z0; z <= c.z1; z++) for (let x = c.x0; x <= c.x1; x++) if (at(x, y, z) && pal[at(x, y, z)].shape != null) slopes++;
      assert.ok(slopes > 20, `${slopes} slopes in the pyramid`);
    }
    assert.ok(rooms(lays[0]).length >= 2);
  });
}

test('tomb: as many levels as fit along the plot, stair halls any length, and a level 1 short plot still builds', () => {
  const lv = o => compute(tomb(o), cat).model.tomb.levels;
  assert.equal(lv({ tombLevels: 4, length: 220 }), 4);
  assert.equal(lv({ tombLevels: 4, length: 80 }), 3);
  assert.equal(lv({ tombLevels: 4, length: 60 }), 2);
  assert.equal(lv({ tombLevels: 4, length: 48, tombDescent: 'hall' }), 4);
  const r = compute(tomb({ tombLevels: 3, length: 40 }), cat);
  assert.deepEqual(problems(r.plan.lays, r.model, r.stats, [0, 64, 0], {}), []);
  assert.ok(r.model.tomb.levels >= 1);
});

test('tomb settings show only for the Tomb style (tomb details for a pyramid too), start as before, and Randomize does not pick the style yet', () => {
  const st = s => formState({ ...DEFAULT(), floors: 3, ...s }).hidden;
  assert.equal(st({ style: 'cross' }).tombF, true);
  assert.equal(st({ style: 'tomb' }).tombF, false);
  assert.equal(st({ style: 'pyramid' }).tombF, false);
  assert.equal(st({ style: 'pyramid' }).tombLevelsF, true);
  assert.equal(st({ style: 'tomb' }).tombLevelsF, false);
  assert.equal(st({ style: 'tomb', tombDescent: 'hall' }).tombWellC, true);
  assert.equal(st({ style: 'tomb' }).tombWellC, false);
  assert.equal(st({ style: 'tomb' }).serviceC, true);
  const d = DEFAULT();
  assert.deepEqual([d.tombLevels, d.tombDescent, d.tombEntrance, d.tombAxis, d.tombWell, d.cryptHalls], [2, 'corridor', 'mastaba', 'straight', false, false]);
  const rand = seeded(11);
  for (let k = 0; k < 300; k++) assert.notEqual(randomSettings(rand, ['White lab']).style, 'tomb');
});
