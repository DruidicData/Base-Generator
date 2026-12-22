// Pyramid phase 7, batch 3: the tomb-world pyramid, Decay, and the Tomb world and Jungle temple themes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets, presetTier } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { floorToFloor } from '../docs/js/plans.js';
import { formState } from '../docs/js/settings.js';
import { roleShown, unsetText } from '../docs/js/parts.js';
import { ROLES } from '../docs/js/build.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
function built(o) {
  const S = { ...DEFAULT(), style: 'pyramid', pyramidPlan: 'tombworld', floors: 5, rooms: 7, width: 64, length: 64, preset: 'Tomb world', ...o };
  S.palette = { ...presets(cat)[S.preset], ...o.palette };
  const r = compute(S, cat), m = r.model, { W, L, H, vox, pal } = m;
  const P = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L ? null : pal[vox[x + W * (z + L * y)]] || null;
  return { S, r, m, W, L, H, P, lays: r.plan.lays, pyr: r.plan.lays.pyramid, y0: m.storeys[0].y, found: () => problems(r.plan.lays, m, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }) };
}

for (const [name, o] of [['smooth', {}], ['stepped', { pyramidFaces: 'stepped' }], ['shapes off, low floors', { shapes: false, storeyH: 4 }], ['mirrored both ways', { symmetric: true, decay: true }], ['a longer plot', { width: 49, length: 72, decay: true }]]) {
  test(`tomb-world pyramid (${name}): steep faces with glowing ridges and channels, a portal, corner fins and a crystal, passing every check`, () => {
    const b = built(o), { box, inset } = b.pyr, y0 = b.y0, rise = floorToFloor(b.S), xm = (box.x0 + box.x1) >> 1, zm = (box.z0 + box.z1) >> 1;
    assert.deepEqual(b.found(), []);
    assert.equal(b.m.seams.length, 0);
    assert.equal(inset, Math.max(3, Math.ceil(rise / 2)));
    const top = (x, z) => { let y = b.H - 1; while (y > 0 && !b.P(x, y, z)) y--; return y; };
    // a channel round the faces at each floor, and the ridges, in the glowing bar block; dark between them
    const z = zm - 8, glows = c => !!b.P(box.x0 + c, top(box.x0 + c, z), z)?.glow;
    for (let c = 1; c < 3 * inset; c++) assert.equal(glows(c), c % inset === 0, `${c} in from the edge`);
    // (a corner piece has no glowing cut: it is the same block, over the glowing one of its course)
    let lit = 0;
    for (let c = 1; c < 3 * inset; c++) { const x = box.x0 + c, zz = box.z0 + c, y = top(x, zz); assert.equal(b.P(x, y, zz).id, b.S.palette.bar.id, `ridge ${c} in`); if (b.P(x, y, zz).glow || b.P(x, y - 1, zz)?.glow) lit++; }
    assert.ok(lit >= 1.5 * inset, `${lit} lit`);
    // the crystal: glowing full blocks on a dark neck narrower than its middle
    const count = y => { let n = 0, g = 0; for (let zz = box.z0; zz <= box.z1; zz++) for (let x = box.x0; x <= box.x1; x++) { const p = b.P(x, y, zz); if (p) { n++; if (p.glow && p.shape == null) g++; } } return [n, g]; };
    const layers = Array.from({ length: 8 }, (_, i) => count(b.H - 8 + i));
    assert.equal(layers[0][1], 0, 'the neck is dark');
    for (const [n, g] of layers.slice(1)) assert.ok(n && n === g, 'the crystal glows');
    assert.ok(layers[2][0] > layers[0][0] && layers[7][0] < layers[2][0], 'widest in the middle');
    // a fin on each corner, taller than the wall, stepping down outwards
    for (const [x, sx] of [[box.x0, -1], [box.x1, 1]]) for (const [zz, sz] of [[box.z0, -1], [box.z1, 1]]) {
      const h = [1, 2, 3].map(d => top(x + sx * d, zz + sz * d));
      assert.ok(h[0] > y0 + b.S.storeyH + 1 && h[0] > h[1] && h[1] > h[2] && h[2] > y0, `${h}`);
    }
    // the portal: open from the front to the doorway, wider at the front than at the wall, with a glowing edge
    const sides = b.S.symmetric ? 4 : 1, wide = zz => { let n = 0; for (let x = xm - 12; x <= xm + 12; x++) if (!b.P(x, y0 + 1, zz) && b.P(x, y0, zz)) n++; return n; };
    assert.equal(wide(box.z1 + 4), wide(box.z1 + 1) + 6);
    for (let d = -1; d <= 4; d++) for (const y of [1, 2]) assert.ok(!b.P(xm, y0 + y, box.z1 + d), `clear ${d} out`);
    let edge = 0;
    for (let x = xm - 12; x <= xm + 12; x++) for (let y = y0; y < y0 + 14; y++) if (b.P(x, y, box.z1 + 4)?.glow) edge++;
    assert.ok(edge >= 12);
    if (sides === 4) for (const [x, zz] of [[xm, box.z0 - 4], [box.x0 - 4, zm], [box.x1 + 4, zm]]) assert.ok(b.P(x, y0, zz) && !b.P(x, y0 + 1, zz), 'a portal on every side');
  });
}

test('tomb-world pyramid: every top, a necropolis on the smallest plot, and no lights', () => {
  for (const o of [{ pyramidTop: 'platform' }, { pyramidTop: 'temple' }, { pyramidTop: 'comb' }, { noLights: true }, { style: 'necropolis', width: 104, length: 120, floors: 3 }]) {
    const b = built(o);
    assert.deepEqual(b.found(), [], JSON.stringify(o));
    assert.equal(b.m.seams.length, 0);
    assert.ok(!b.m.warnings.some(w => /portal|satellite/.test(w)));
    if (o.noLights) assert.ok(!b.m.vox.some(v => v && (b.m.pal[v].glow || b.m.pal[v].light)));
  }
});

test('Decay: worn blocks and missing slopes on the faces and outside walls only, no hole, the same each time, mirrored on a mirrored plan', () => {
  for (const [o, chips] of [[{}, true], [{ pyramidPlan: 'nubian', preset: 'Desert tomb', mirror: true }, true], [{ pyramidPlan: 'true', preset: 'Desert tomb', floors: 4 }, false],
    [{ pyramidPlan: 'temple', preset: 'Jungle temple', floors: 4, width: 72, length: 72 }, false], [{ pyramidPlan: 'step', preset: 'Desert tomb', palette: { worn: null }, floors: 3 }, false]]) {
    const a = built(o), b = built({ ...o, decay: true }), c = built({ ...o, decay: true }), { box } = a.pyr, where = JSON.stringify(o);
    assert.ok(b.m.vox.every((v, i) => v === c.m.vox[i]), 'the same each time');
    assert.deepEqual(b.found(), [], where);
    assert.equal(b.m.seams.length, a.m.seams.length, where);
    let worn = 0, gone = 0, plain = 0, off = 0;
    const key = p => p ? `${p.id}:${p.meta}` : '';
    for (let y = 0; y < a.H; y++) for (let z = 0; z < a.L; z++) for (let x = 0; x < a.W; x++) {
      const p = a.P(x, y, z), q = b.P(x, y, z);
      if (p) plain++;
      if (key(p) === key(q)) continue;
      assert.ok(p, 'nothing added');
      assert.ok(!p.glow && !p.light, 'no glowing block worn');
      assert.ok(x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1);
      if (!q) { gone++; const u = b.P(x, y - 1, z); assert.ok(p.shape != null && u && u.shape == null, 'a full block behind each missing slope'); } else { worn++; assert.equal(q.shape, p.shape); }
      if (b.S.mirror && !(b.m.sym.includes('x') ? [b.P(b.W - 1 - x, y, z)] : [b.P(x, y, b.L - 1 - z)]).some(v => key(v) === key(q))) off++;
    }
    assert.ok(worn > 40 && worn < plain / 8, `${where}: ${worn} worn of ${plain}`);
    assert.equal(gone > 5, chips, `${where}: ${gone} missing`);
    assert.ok(off <= worn * 0.02, `${where}: ${off} not mirrored`);
  }
  // nothing on a layout without a pyramid
  const x = built({ style: 'cross', floors: 1 }), y = built({ style: 'cross', floors: 1, decay: true });
  assert.ok(x.m.vox.every((v, i) => v === y.m.vox[i]));
});

test('Tomb world and Jungle temple themes: every block in the catalogue, made by MV; the settings and parts show where they apply', () => {
  for (const n of ['Tomb world', 'Jungle temple']) {
    const t = presets(cat)[n];
    for (const [k, b] of Object.entries(t)) assert.ok(cat.byKey.has(`${b.id}|${b.meta | 0}`), `${n} ${k}: ${b.id}:${b.meta}`);
    for (const r of ROLES) if (!r.spire) assert.ok(t[r.key], `${n} has ${r.key}`);
    assert.ok(presetTier(cat, n) <= 3);
  }
  const st = s => formState({ ...DEFAULT(), floors: 3, style: 'pyramid', pyramidPlan: 'tombworld', ...s }).hidden;
  for (const k of ['terraceDepthF', 'pyramidStairsF', 'pyramidGalleryC', 'pyramidEntranceC']) assert.equal(st()[k], true, k);
  assert.ok(!st().pyramidFacesF && !st().pyramidShaftsC && !st().pyramidTopF);
  const role = k => ROLES.find(r => r.key === k), S = { ...DEFAULT(), style: 'pyramid' };
  assert.ok(!roleShown(S, role('worn')) && roleShown({ ...S, decay: true }, role('worn')) && !roleShown({ ...DEFAULT(), decay: true }, role('worn')));
  assert.ok(roleShown(S, role('spire')) && /Slopes/.test(unsetText(S, role('spire'))) && !roleShown(DEFAULT(), role('spire')));
});
