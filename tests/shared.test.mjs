// Shared features (pyramid phase 6): details first made for pyramids and tombs, offered to every layout
// style, each off by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { CHKS } from '../docs/js/settings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const base = (o = {}) => {
  const S = { ...DEFAULT(), rooms: 9, floors: 2, width: 96, length: 96, preset: 'White lab', ...o };
  S.palette = { ...presets(cat)[S.preset] };
  return S;
};
// the blocks a setting adds: [x, y, z, block] for every voxel that differs, with the model off and on
function added(S, on) {
  const a = compute(S, cat), b = compute({ ...S, ...on }, cat);
  assert.equal(a.model.W, b.model.W); assert.equal(a.model.L, b.model.L); assert.equal(a.model.H, b.model.H);
  const { W, L } = b.model, out = [];
  const key = (m, v) => { const p = m.pal[v]; return p ? `${p.id}:${p.meta | 0}:${p.glow ? 1 : 0}:${p.shape ?? ''}:${p.dir ?? ''}` : ''; };
  for (let i = 0; i < b.model.vox.length; i++) if (a.model.vox[i] !== b.model.vox[i] && key(a.model, a.model.vox[i]) !== key(b.model, b.model.vox[i]))
    out.push({ x: i % W, z: ((i / W) | 0) % L, y: (i / (W * L)) | 0, was: a.model.pal[a.model.vox[i]] || null, now: b.model.pal[b.model.vox[i]] || null });
  return { a, b, out, S: { ...S, ...on } };
}
const clean = ({ b, S }) => assert.deepEqual(problems(b.plan.lays, b.model, b.stats, S.origin, {}), []);

test('shared features: each is a setting, off by default, so old plans and share links build as before', () => {
  const D = DEFAULT();
  for (const k of ['corbelCeilings', 'wallNiches']) { assert.ok(CHKS.includes(k), k); assert.equal(D[k], false, k); }
});

for (const [name, o] of [['ring', { style: 'ring', width: 121, length: 145 }], ['grid, 3 floors', { style: 'grid', floors: 3 }], ['castle', { style: 'castle', width: 136, length: 120 }], ['pavilions, low floors', { style: 'pavilion', storeyH: 4 }]]) {
  test(`corbelled corridor ceilings (${name}): only upside-down stairs and base blocks, put into air at the top of corridors, passing every check`, () => {
    const r = added(base(o), { corbelCeilings: true }), { out, b } = r;
    clean(r);
    assert.ok(out.length > 0, 'some corridor is corbelled');
    for (const c of out) {
      // (auto lighting may glowbrush a floor block the corbels shade)
      if (c.was && c.now && c.now.glow && c.was.id === c.now.id && !c.was.glow) continue;
      assert.equal(c.was, null, 'only into air');
      const stairs = /stairs/i.test(c.now.id);
      assert.ok(stairs ? (c.now.meta & 4) === 4 : c.now.id === r.S.palette.base.id, `${c.now.id}:${c.now.meta} at ${c.x},${c.y},${c.z}`);
      // a head's room under it: the two blocks above the floor of its storey are clear
      const st = [...b.model.storeys].reverse().find(s => s.y < c.y);
      assert.ok(c.y >= st.y + 3, 'above head height');
    }
  });
}

for (const [name, o] of [['ring', { style: 'ring', width: 121, length: 145 }], ['castle', { style: 'castle', width: 136, length: 120 }], ['cross, mirrored both ways', { style: 'cross', symmetric: true, width: 121, length: 121 }], ['spine, mirrored, 3 floors', { style: 'spine', mirror: true, floors: 3, width: 81, length: 121 }]]) {
  test(`lit niches in corridor walls (${name}): a lamp under a frame block in plain wall, mirrored with the plan, passing every check`, () => {
    const r = added(base(o), { wallNiches: true }), { out, b, S } = r, { W, L, vox, pal } = b.model;
    clean(r);
    const lamps = out.filter(c => c.now.id === S.palette.light.id), at = (x, y, z) => pal[vox[x + W * (z + L * y)]];
    assert.ok(lamps.length > 4, `${lamps.length} niches`);
    assert.equal(out.length, 2 * lamps.length, 'a lamp and a frame block for each niche, nothing else');
    for (const c of lamps) {
      assert.ok(c.was && c.was.id === S.palette.wall.id, 'set into the wall');
      assert.equal(at(c.x, c.y + 1, c.z).id, S.palette.frame.id, 'a frame block over it');
      // open air in front of it, on one side
      assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !vox[c.x + dx + W * (c.z + dz + L * c.y)]), 'it faces into a corridor');
    }
    const key = new Set(lamps.map(c => `${c.x},${c.y},${c.z}`));
    if (S.symmetric || S.mirror) {
      const fx = lamps.every(c => key.has(`${W - 1 - c.x},${c.y},${c.z}`)), fz = lamps.every(c => key.has(`${c.x},${c.y},${L - 1 - c.z}`));
      assert.ok(S.symmetric ? fx && fz : fx || fz, 'the niches mirror with the plan');
    }
  });
}
test('lit niches: none with No light sources', () => {
  assert.equal(added(base({ style: 'ring', width: 121, length: 145, noLights: true }), { wallNiches: true }).out.length, 0);
});
