// Vaulted and glass ceilings over corridors (DETAIL-PLAN.md section 34).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { randomSettings } from '../docs/js/randomize.js';
import { formState } from '../docs/js/settings.js';
import { FLOOR, DOOR } from '../docs/js/layout.js';
import { vaultLook } from '../docs/js/vaults.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const base = (o = {}) => { const S = { ...DEFAULT(), width: 60, length: 60, style: 'grid', corridor: 4, fineDetail: 'tiles', detailLimit: 0, ...o }; S.palette = { ...themes[S.preset] }; return S; };
const cells = ({ model: m }, re) => { const out = []; m.vox.forEach((n, i) => { if (n && re.test(m.pal[n].label || '')) out.push([i % m.W, (i / (m.W * m.L)) | 0, ((i / m.W) | 0) % m.L, m.pal[n]]); }); return out; };
const found = (S, r) => problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }).filter(t => !/tiles, which/.test(t));
const floorOf = (m, y) => m.storeys.reduce((n, st, k) => st.y < y ? k : n, 0), SIDE = [[1, 0], [-1, 0], [0, 1], [0, -1]];

test('vaulted corridors: over corridors alone, 3 blocks to walk under, no lower than the doorways, and lit along the top', () => {
  for (const preset of ['White lab', 'Castle', 'Tidecaller']) for (const o of [{}, { floors: 2, corridor: 3 }, { corrH: 5, corridor: 5, chamfer: false }]) {
    const S = base({ preset, corridorCeiling: 'vault', ...o }), r = compute(S, cat), m = r.model, list = cells(r, /^Vaulted ceiling$/);
    assert.ok(list.length > 100, `${preset}: ${list.length}`); assert.equal(cells(r, /^Glass ceiling$/).length, 0);
    for (const [x, y, z] of list) {
      const k = floorOf(m, y), lay = r.plan.lays[k], i = x + m.W * z, Y = m.storeys[k].y;
      assert.equal(lay.type[i], FLOOR); assert.equal(lay.spaces[lay.sid[i]].kind, 'corridor');
      assert.ok(y > Y + 3, `${y - Y} above the floor`);
      for (const [a, b] of SIDE) if (lay.type[x + a + m.W * (z + b)] === DOOR && m.vox[i + a + m.W * b + m.W * m.L * (Y + 1)] === 0) assert.ok(m.vox[i + a + m.W * b + m.W * m.L * y], 'not across a doorway');
    }
    assert.ok(list.some(q => q[3].light > 9), 'it gives light'); assert.deepEqual(found(S, r), []);
  }
});

test('glass corridors: a roof of glass where there is only sky above, and a vault on the floors below', () => {
  const S = base({ floors: 2, corridorCeiling: 'glass' }), r = compute(S, cat), m = r.model, glass = cells(r, /^Glass ceiling$/), top = m.storeys[1].y;
  assert.ok(glass.length > 100); assert.ok(cells(r, /^Vaulted ceiling$/).length > 100);
  assert.ok(glass.some(q => q[3].detail.some(d => d.block.flags & 1)), 'see-through');
  const own = new Set(glass.map(([x, y, z]) => `${x},${y},${z}`));
  for (const [x, y, z] of glass) { assert.ok(y > top); for (let h = y + 1; h < m.H; h++) assert.ok(!m.vox[x + m.W * (z + m.L * h)] || own.has(`${x},${h},${z}`), 'open to the sky'); }
  assert.deepEqual(found(S, r), []);
});

test('glass corridors: no lanterns hang where the ceiling is glass, and they still do under a vault', () => {
  const glass = o => cells(compute(base({ corridorCeiling: 'glass', corrH: 6, ...o }), cat), /^Glass ceiling$/).length, hung = o => cells(compute(base({ corridorCeiling: 'vault', corrH: 6, ...o }), cat), /^Hanging lantern$/).length;
  assert.equal(glass({ lanterns: 'hanging' }), glass({}));
  assert.equal(cells(compute(base({ corridorCeiling: 'glass', corrH: 6, lanterns: 'hanging' }), cat), /^Hanging lantern$/).length, 0);
  assert.ok(hung({ lanterns: 'hanging' }) > 0);
});

test('corridor ceilings: direction signs and room signs stay, and mirrored plans stay mirrored', () => {
  // (the blocks of the boards, without the rods they hang on)
  const n = (o, re) => cells(compute(base({ wayFinding: 'lit', roomSigns: 'lit', ...o }), cat), re).filter(q => q[3].detail.length > 2).length;
  for (const o of [{ corridor: 5 }, { corridor: 3 }, { corridor: 5, corrH: 6 }]) for (const re of [/^Direction sign$/, /a room sign$/]) {
    const flat = n(o, re); assert.ok(flat > 0 || o.corridor === 3 && /D/.test(re));
    for (const corridorCeiling of ['vault', 'glass']) { const now = n({ ...o, corridorCeiling }, re); assert.ok(now > 0 && now >= flat, `${re} ${JSON.stringify(o)} ${corridorCeiling}: ${flat} to ${now}`); }
  }
  for (const corridorCeiling of ['vault', 'glass']) {
    const S = base({ style: 'ring', width: 72, length: 72, symmetric: true, corridorCeiling }), r = compute(S, cat), m = r.model, list = cells(r, /^(Vaulted|Glass) ceiling$/), at = new Set(list.map(q => q.slice(0, 3).join()));
    assert.ok(list.length > 100);
    for (const [x, y, z] of list) { assert.ok(at.has([m.W - 1 - x, y, z].join()), 'left and right'); assert.ok(at.has([x, y, m.L - 1 - z].join()), 'front and back'); }
  }
});

test('corridor ceilings: flat to begin with, a menu with Fine detail only, a look by theme, and no new problems on random bases', () => {
  const D = DEFAULT(), gone = o => !!formState({ ...D, ...o }).hidden.corridorCeilingF;
  assert.equal(D.corridorCeiling, 'off'); assert.equal(gone({ fineDetail: 'off' }), true); assert.equal(gone({ fineDetail: 'tiles' }), false);
  assert.equal(cells(compute(base({ corridorCeiling: 'vault', fineDetail: 'off' }), cat), /ceiling$/).length, 0);
  assert.equal(new Set(Object.keys(themes).map(preset => vaultLook({ preset }))).size, 3);
  let s = 5207, n = 0, on = 0; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  while (n < 10) {
    const S = { ...DEFAULT(), ...randomSettings(rand, Object.keys(themes)), fineDetail: 'tiles', detailLimit: 0 };
    if (S.width * S.length > 9000) continue;
    n++; S.palette = { ...themes[S.preset] };
    const old = found(S, compute(S, cat)), now = compute({ ...S, corridorCeiling: n % 2 ? 'vault' : 'glass' }, cat);
    if (cells(now, /^(Vaulted|Glass) ceiling$/).length) on++;
    assert.deepEqual(found(S, now).filter(t => !old.includes(t)), [], `${S.style} ${S.seed}`);
  }
  assert.ok(on >= 2, `${on} of ${n}`);
});
