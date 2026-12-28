// Temples (pyramid phase 4): a step pyramid with talud-tablero, a stair up the front and a temple room on top.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { FLOOR, OUT, WALL, DOOR, pyramidPlanOf } from '../docs/js/layout.js';

import { formState } from '../docs/js/settings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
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
const temple = (o = {}) => {
  const S = { ...DEFAULT(), style: 'pyramid', pyramidPlan: 'temple', floors: 4, rooms: 9, width: 64, length: 64, preset: 'Desert tomb', ...o };
  S.palette = { ...presets(cat)[S.preset] };
  return S;
};

const CASES = [
  ['pyramid chambers, a roof comb', { roofComb: true }],
  ['cross floors, 5 floors, a longer plot', { pyramidRooms: 'cross', floors: 5, width: 96, length: 80 }],
  ['narrow terraces, odd room sizes, the Castle theme', { terraceDepth: 3, storeyH: 4, floors: 6, width: 72, length: 72, oddRooms: true, preset: 'Castle', roofComb: true }],
  ['mirrored both ways, tall floors', { symmetric: true, storeyH: 9, width: 80, length: 80 }],
  ['ArchitectureCraft shapes off, a roof comb', { shapes: false, roofComb: true }],
  ['a roof comb with pyramid roofs on, the White lab theme', { roofComb: true, pyramidRoof: 'stepped', preset: 'White lab', width: 56, length: 48, floors: 3, rooms: 4, corridor: 5, pyramidRooms: 'cross', storeyH: 5 }],
];
for (const [name, o] of CASES) {
  test(`temple (${name}): a stair up the front to the temple room, talud-tablero on the terraces, every room reached on foot, passing every check`, () => {
    const S = temple(o), r = compute(S, cat), m = r.model, lays = r.plan.lays, N = lays.length;
    assert.deepEqual(problems(lays, m, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror }), []);
    assert.equal(m.seams.length, 0);
    assert.ok(N >= 3, `${N} floors`);
    const { W, L, H, vox, pal } = m, at = (x, y, z) => vox[x + W * (z + L * y)], P = (x, y, z) => { const v = at(x, y, z); return v ? pal[v] : null; };
    // the top floor is the temple room: one room, with one doorway, on the south side (on every side with Mirror both axes)
    const top = lays[N - 1], rooms = top.spaces.filter(s => s.area);
    assert.deepEqual(rooms.map(s => s.name), ['Temple']);
    assert.deepEqual(top.sideDoors.map(e => e.side).sort(), S.symmetric ? ['E', 'N', 'S', 'W'] : ['S']);
    // walking in from the foot of the stair, at the south edge of the plot, reaches every room of every floor,
    // and the temple room by its doorway
    const y0 = m.storeys[0].y, can = walker(m, [W >> 1, y0 + 1, L - 1]);
    assert.ok(can(W >> 1, y0 + 1, L - 1), 'a foothold at the foot of the stair');
    for (const st of m.storeys) for (const sp of st.lay.spaces) {
      if (!sp.area) continue;
      let ok = false;
      for (let i = 0; i < W * L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)) ok = true;
      assert.ok(ok, `${sp.name} (floor ${st.k + 1}) walked to`);
    }
    // the serpent heads: a block of the light bar either side of the stair's foot
    const bar = S.palette.bar.id;
    let heads = 0;
    for (let x = 0; x < W; x++) if (P(x, y0 + 1, L - 1)?.id === bar || P(x, y0 + 1, L - 2)?.id === bar) heads++;
    assert.equal(heads, 2);
    // talud-tablero: along the foot of each floor above the ground, outside its walls, a slope (a stair block
    // with shapes off) on the terrace under a moulding course, and a cornice at the wall's top
    for (const st of m.storeys.slice(1)) {
      const Q = lays[st.k];
      let talud = 0, runs = 0;
      for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
        if (Q.type[x + z * W] !== WALL) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (Q.type[x + dx + (z + dz) * W] !== OUT) continue;
          runs++;
          const t = P(x + dx, st.y + 1, z + dz), f = P(x + dx, st.y + 2, z + dz);
          if (t && (S.shapes === false ? /stairs/.test(t.id) : t.shape != null) && f && f.shape == null) talud++;
        }
      }
      assert.ok(talud > runs * 0.4, `floor ${st.k + 1}: ${talud} of ${runs} cells`);
    }
    // the roof comb: a pierced crest along the middle of the temple room's roof, its top glowing
    const b = rooms[0].box, zc = (b.z0 + b.z1) >> 1, xc = (b.x0 + b.x1) >> 1;
    let roof = H - 1;
    while (roof > 0 && !at(xc, roof, b.z0 + 1)) roof--;
    let comb = 0, holes = 0;
    for (let y = roof + 1; y < H; y++) for (let x = b.x0; x <= b.x1; x++) {
      if (at(x, y, zc)) comb++;
      else if (at(x, y - 1, zc) && [1, 2, 3, 4].some(u => y + u < H && at(x, y + u, zc))) holes++;     // (up to 4 high in a large comb)
    }
    if (S.roofComb) {
      assert.ok(comb > 3 * (b.x1 - b.x0), `${comb} blocks in the comb`);
      assert.ok(holes >= 4, `${holes} openings`);
      let y = H - 1;
      while (!at(xc, y, zc)) y--;
      assert.ok(y >= roof + 7, 'three tiers');
      assert.equal(P(xc, y, zc).id, bar);
      // it stands on a flat roof (no pyramid roof under it), each column resting on the roof
      for (let x = b.x0; x <= b.x1; x++) if (at(x, roof + 1, zc)) assert.ok(at(x, roof, zc), `column ${x} rests on the roof`);
      for (let x = b.x0 + 1; x < b.x1; x++) for (let y = roof + 1; y < H; y++) { const v = at(x, y, zc); if (v) { assert.ok(at(x, y - 1, zc) || at(x - 1, y, zc) || at(x + 1, y, zc), `a block at ${x},${y} hangs in the air`); } }
    } else assert.ok(comb < b.x1 - b.x0, 'no comb');
  });
}

test('temple: picked only when set (old plans as before); its settings show only for it; the roof comb starts off and changes nothing elsewhere', () => {
  const picks = new Set();
  for (let seed = 1; seed <= 60; seed++) picks.add(pyramidPlanOf({ seed }));
  assert.deepEqual([...picks].sort(), ['step', 'true']);
  assert.equal(pyramidPlanOf({ pyramidPlan: 'temple' }), 'temple');
  assert.equal(DEFAULT().roofComb, false);
  const st = s => formState({ ...DEFAULT(), style: 'pyramid', floors: 3, ...s }).hidden;
  assert.equal(st({ pyramidPlan: 'temple' }).roofCombC, false);
  assert.equal(st({ pyramidPlan: 'step' }).roofCombC, true);
  assert.equal(st({ pyramidPlan: 'temple' }).terraceDepthF, false);
  for (const k of ['pyramidFacesF', 'pyramidGalleryC', 'pyramidEntranceC']) assert.equal(st({ pyramidPlan: 'temple' })[k], true, k);
  assert.equal(st({ pyramidPlan: 'temple' }).pyramidStairsF, false);
  assert.equal(st({ pyramidPlan: 'step', pyramidStairs: 'four' }).pyramidEntranceC, true);
  // the roof comb on a step pyramid changes nothing
  const S = temple({ pyramidPlan: 'step', pyramidStairs: 'front' }), a = compute(S, cat).model, b = compute({ ...S, roofComb: true }, cat).model;
  assert.ok(a.vox.length === b.vox.length && a.vox.every((v, i) => (v ? a.pal[v].id + ':' + a.pal[v].meta : '') === (b.vox[i] ? b.pal[b.vox[i]].id + ':' + b.pal[b.vox[i]].meta : '')));
});

test('temple with a perimeter wall (and a bent approach): the plot grows so the wall stands 6 out from the foot of the stair, and the temple room is walked to from inside the gate', () => {
  for (const o of [{}, { bentApproach: true, storeyH: 8, hubH: 18, width: 64, length: 48, pyramidRooms: 'cross', rooms: 3, corridor: 5, roofComb: true }, { pyramidPlan: 'step', pyramidStairs: 'front' }]) {
    const S = temple({ perimeterWall: true, ...o }), r = compute(S, cat), m = r.model, { W, L, vox } = m;
    assert.deepEqual(problems(r.plan.lays, m, r.stats, S.origin, {}), []);
    const y0 = m.storeys[0].y, x = W >> 1;
    let foot = -1;
    for (let z = L - 2; z > 0 && foot < 0; z--) if (vox[x + W * (z + L * (y0 + 1))]) foot = z;
    assert.equal(L - 1 - foot, 6, 'the wall 6 out from the foot');
    const can = walker(m, [x, y0 + 1, L - 2]), top = m.storeys[m.storeys.length - 1];
    let up = false;
    for (let i = 0; i < W * L && !up; i++) if (top.lay.type[i] === FLOOR && top.lay.sid[i] >= 0 && can(i % W, top.y + 1, (i / W) | 0)) up = true;
    assert.ok(up, 'the top floor walked to');
  }
});

// the stair blocks of the stairs up the outside, by side: the cells beyond the ground floor's walls holding a stair block
const outsideStairs = (m, lay) => {
  const { W, L, H, vox, pal } = m, by = { S: [], N: [], E: [], W: [] };
  let x0 = W, x1 = -1, z0 = L, z1 = -1;
  for (let i = 0; i < W * L; i++) if (lay.type[i] !== OUT) { const x = i % W, z = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = vox[x + W * (z + L * y)];
    if (!v || !/stairs/.test(pal[v].id)) continue;
    const side = z > z1 ? 'S' : z < z0 ? 'N' : x > x1 ? 'E' : x < x0 ? 'W' : null;
    if (side) by[side].push([x, y, z]);
  }
  return by;
};
for (const [name, o, sides] of [
  ['a temple mirrored both axes', { symmetric: true }, 'ENSW'],
  ['a temple with a stair up each side, a longer plot, low floors', { pyramidStairs: 'four', width: 72, length: 56, storeyH: 3 }, 'ENSW'],
  ['a step pyramid with a stair up each side', { pyramidPlan: 'step', pyramidStairs: 'four', floors: 5, width: 80, length: 80 }, 'ENSW'],
  ['a step pyramid with a stair up the front, mirrored both axes, a perimeter wall', { pyramidPlan: 'step', pyramidStairs: 'front', symmetric: true, perimeterWall: true }, 'ENSW'],
  ['a temple mirrored front to back', { mirror: true, width: 56, length: 72 }, 'NS'],
]) {
  test(`pyramid stairs up the sides (${name}): a stair up the middle of each side, walked up from its foot, the ground floor's doorways kept open, passing every check`, () => {
    const S = temple(o), r = compute(S, cat), m = r.model, lays = r.plan.lays, N = lays.length;
    assert.deepEqual(problems(lays, m, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror }), []);
    assert.equal(m.seams.length, 0);
    const by = outsideStairs(m, lays[0]);
    assert.equal(Object.keys(by).filter(k => by[k].length).sort().join(''), sides);
    const { W, L } = m, y0 = m.storeys[0].y;
    // mirrored both axes: the stairs are mirror images, both ways
    if (S.symmetric) {
      const all = new Set(Object.values(by).flat().map(([x, y, z]) => `${x},${y},${z}`));
      for (const k of all) { const [x, y, z] = k.split(',').map(Number); assert.ok(all.has(`${W - 1 - x},${y},${z}`) && all.has(`${x},${y},${L - 1 - z}`), `stair at ${k} mirrored`); }
    }
    // from the foot of each stair (the outermost step, a cell further out) every room of every floor is walked to
    for (const s of sides) {
      const steps = by[s], far = s === 'S' ? (a, b) => b[2] - a[2] : s === 'N' ? (a, b) => a[2] - b[2] : s === 'E' ? (a, b) => b[0] - a[0] : (a, b) => a[0] - b[0];
      const [fx, , fz] = steps.slice().sort(far)[0], out = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[s];
      const can = walker(m, [fx + out[0], y0 + 1, fz + out[1]]);
      for (const st of m.storeys) for (const sp of st.lay.spaces) {
        if (!sp.area) continue;
        let ok = false;
        for (let i = 0; i < W * L && !ok; i++) if (st.lay.sid[i] === sp.id && st.lay.type[i] === FLOOR && can(i % W, st.y + 1, (i / W) | 0)) ok = true;
        assert.ok(ok, `${sp.name} (floor ${st.k + 1}) walked to from the ${s} stair`);
      }
    }
    // no ground floor doorway is walled up by a stair (with stairs up more than one side, each keeps a way in)
    if (sides.length === 4) for (const e of lays[0].entrances) for (const [x, z] of e.cells) assert.equal(m.vox[x + W * (z + L * (y0 + 1))], 0, `doorway ${e.side} open`);
    assert.ok(N >= 3);
  });
}
