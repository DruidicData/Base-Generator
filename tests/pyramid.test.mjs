// Pyramids (pyramid phase 1): the Pyramid style's floors, faces, terraces, chambers and its theme.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute, randomBase } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems, isSymmetric } from '../docs/js/check.js';
import { generate, OUT, PYRAMID_ROOMS, pyramidPlanOf, STYLES } from '../docs/js/layout.js';
import { pyramidInset, floorToFloor } from '../docs/js/plans.js';
import { randomSettings } from '../docs/js/randomize.js';
import { formState } from '../docs/js/settings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pyramid = (o = {}) => {
  const S = { ...DEFAULT(), style: 'pyramid', floors: 5, rooms: 9, width: 80, length: 80, ...o };
  S.palette = { ...presets(cat)[S.preset] };
  return S;
};
// the distance of each plan cell from the outside of the ground floor (0 on its outer walls), counted square
const edgeDist = l => {
  const d = new Int32Array(l.W * l.L).fill(-1);
  for (let z = 0; z < l.L; z++) for (let x = 0; x < l.W; x++) {
    const i = x + z * l.W;
    if (l.type[i] === OUT) continue;
    let r = 0;
    for (;; r++) {
      let out = false;
      for (let dz = -r - 1; dz <= r + 1 && !out; dz++) for (let dx = -r - 1; dx <= r + 1; dx++) {
        const nx = x + dx, nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= l.W || nz >= l.L || l.type[nx + nz * l.W] === OUT) { out = true; break; }
      }
      if (out) break;
    }
    d[i] = r;
  }
  return d;
};

const CASES = [
  ['true pyramid, pyramid chambers', { pyramidPlan: 'true' }],
  ['true pyramid, stepped faces, 13 chambers', { pyramidPlan: 'true', pyramidFaces: 'stepped', rooms: 13, width: 96, length: 96, floors: 6 }],
  ['true pyramid, campus grid floors, a longer plot', { pyramidPlan: 'true', pyramidRooms: 'grid', width: 96, length: 72 }],
  ['step pyramid, pyramid chambers, an atrium', { pyramidPlan: 'step', terraceDepth: 7, floors: 6, width: 96, length: 96, atrium: 3, parapet: true }],
  ['step pyramid, spine floors', { pyramidPlan: 'step', pyramidRooms: 'spine', terraceDepth: 5, floors: 4, width: 72, length: 88 }],
  ['true pyramid, cross floors, mirrored both ways', { pyramidPlan: 'true', pyramidRooms: 'cross', symmetric: true, width: 88, length: 88 }],
  ['true pyramid, odd room sizes', { pyramidPlan: 'true', oddRooms: true, width: 72, length: 72 }],
  ['true pyramid, ArchitectureCraft shapes off', { pyramidPlan: 'true', shapes: false }],
];

for (const [name, o] of CASES) {
  test(`pyramid (${name}): each floor stands in from the one below, nothing pokes out through the faces, and it passes every check`, () => {
    const S = pyramid(o), r = compute(S, cat), m = r.model, lays = r.plan.lays;
    assert.deepEqual(problems(lays, m, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror }), []);
    assert.equal(m.seams.length, 0);
    assert.ok(lays.length >= 3, `${lays.length} floors`);
    const inset = pyramidInset(S), g = lays[0];
    // the ground floor fills its whole footprint
    for (let i = 0; i < g.W * g.L; i++) assert.notEqual(g.type[i], OUT);
    // floor k lies within its square, k insets in from every side, and is built to its edge
    lays.forEach((l, k) => {
      const n = k * inset;
      for (let z = 0; z < l.L; z++) for (let x = 0; x < l.W; x++) {
        const inside = x >= n && z >= n && x < l.W - n && z < l.L - n;
        assert.equal(l.type[x + z * l.W] !== OUT, inside, `floor ${k + 1} at ${x},${z}`);
      }
    });
    const d = edgeDist(g), { W, L, H, vox, pal } = m, B = m.storeys[0].y + Math.max(3, S.storeyH) + 1;
    if (pyramidPlanOf(S) === 'true') {
      assert.equal(inset, floorToFloor(S));
      // nothing stands above the faces: a block at B + h lies at least h in from the outside
      let shapes = 0, top = 0;
      for (let y = B; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        const v = vox[x + W * (z + L * y)];
        if (!v) continue;
        assert.ok(d[x + z * W] >= y - B, `block at ${x},${y},${z} out through the face`);
      }
      // every column has its face block on top, a slope wherever slopes are on (the capstone aside)
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
        let y = H - 1; while (y > 0 && !vox[x + W * (z + L * y)]) y--;
        assert.ok(y - B === d[x + z * W] || y - B === Math.max(...d) , `top of ${x},${z} at ${y}`);
        if (pal[vox[x + W * (z + L * y)]].shape != null) shapes++;
        top = Math.max(top, y);
      }
      if (S.shapes !== false && S.pyramidFaces !== 'stepped') assert.ok(shapes > 0.9 * W * L, `${shapes} of ${W * L} columns topped by a slope`);
      else assert.equal(shapes, 0);
      // the space under the faces is walked on, and lit
      assert.ok(m.wedges.length === lays.length - 1 && m.wedges.every(w => w.walk.some(Boolean)));
    } else {
      // a step pyramid has open terraces: the roof of each floor round the one above is walkable roof
      assert.equal(m.wedges.length, 0);
      assert.equal(inset, S.terraceDepth);
    }
    // each floor above the ground has doorways out onto the roof below: one on each side with pyramid chambers,
    // at least two (opposite ends of its main line) with another room style
    for (const l of lays.slice(1)) {
      const sides = new Set(l.sideDoors.map(e => e.side));
      if ((S.pyramidRooms || 'chambers') === 'chambers') assert.equal(sides.size, 4);
      else assert.ok(sides.size >= 2, [...sides].join());
    }
    if (S.symmetric) for (const l of lays) assert.ok(isSymmetric(l));
  });
}

test('pyramid chambers: a core in the middle, a corridor round it and passages along the centre lines, chambers in the four quarters, mirrored both ways', () => {
  for (const [n, rooms] of [[13, 12], [9, 8], [5, 4]]) {
    const l = generate({ ...DEFAULT(), style: 'pyramid', width: 81, length: 81, rooms: n, symmetric: true });
    const live = l.spaces.filter(s => s.area > 0);
    const core = live.find(s => s.kind === 'hub');
    assert.equal(core.box.x0 + core.box.x1, l.W - 1);
    assert.equal(core.box.z0 + core.box.z1, l.L - 1);
    assert.equal(live.filter(s => s.kind === 'room').length, rooms);
    assert.ok(isSymmetric(l));
    assert.deepEqual(l.unreachable, []);
    assert.deepEqual(l.entrances.map(e => e.side).sort(), ['E', 'N', 'S', 'W']);
  }
  // a floor too small for chambers is one chamber; a narrow ground floor takes the campus grid's rooms
  const top = generate({ ...DEFAULT(), style: 'pyramid', width: 20, length: 20, rooms: 5, pyramidFloor: true });
  assert.equal(top.spaces.filter(s => s.area > 0).length, 1);
  const narrow = generate({ ...DEFAULT(), style: 'pyramid', width: 32, length: 72, rooms: 6, corridor: 6 });
  assert.ok(narrow.spaces.filter(s => s.area > 0 && s.kind !== 'corridor').length >= 2);
  assert.deepEqual(PYRAMID_ROOMS, ['chambers', 'spine', 'grid', 'cross']);
});

test('pyramid: the floors stop before one is too small for stairs, a true pyramid\'s top floor is as high as the rest, and its plan is picked from the seed when not set', () => {
  const S = pyramid({ pyramidPlan: 'true', floors: 8, width: 64, length: 64 });
  const r = compute(S, cat);
  assert.equal(r.plan.lays.length, 4);              // 64, 50, 36, 22 across; the next would be 8
  const ys = r.model.storeys.map(s => s.h);
  assert.ok(ys.every(h => h === S.storeyH));
  const picks = new Set();
  for (let seed = 1; seed <= 40; seed++) picks.add(pyramidPlanOf({ seed }));
  assert.deepEqual([...picks].sort(), ['step', 'true']);
  // no service floors in a pyramid
  assert.equal(floorToFloor({ ...S, service: true, serviceH: 3 }), floorToFloor(S));
  assert.equal(formState({ ...S, floors: 3 }).hidden.serviceC, true);
});

test('pyramid settings show only for the Pyramid style; Randomize does not pick the style or the Desert tomb theme yet', () => {
  const st = s => formState({ ...DEFAULT(), floors: 3, ...s }).hidden;
  assert.equal(st({ style: 'cross' }).pyrF, true);
  assert.equal(st({ style: 'pyramid' }).pyrF, false);
  assert.equal(st({ style: 'pyramid', pyramidPlan: 'true' }).terraceDepthF, true);
  assert.equal(st({ style: 'pyramid', pyramidPlan: 'step' }).pyramidFacesF, true);
  assert.equal(st({ style: 'pyramid' }).massingF, true);
  assert.ok(STYLES.pyramid.pyramid);
  const rand = seeded(5);
  for (let k = 0; k < 300; k++) assert.notEqual(randomSettings(rand, ['White lab']).style, 'pyramid');
  const g = randomBase({ ...DEFAULT(), palette: { ...presets(cat)['White lab'] } }, cat, seeded(9));
  assert.notEqual(g.S && g.S.preset, 'Desert tomb');
  // the theme's blocks are all in the catalogue
  const t = presets(cat)['Desert tomb'];
  for (const [k, b] of Object.entries(t)) assert.ok(cat.byKey.has(`${b.id}|${b.meta | 0}`), `${k}: ${b.id}:${b.meta}`);
});
