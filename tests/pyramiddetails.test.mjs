// Pyramid phase 7, batch 4: bands, ridges and capstones on the faces, the light slot, sarcophagus and serdab, and
// the necropolis's choices (the main pyramid at the back, obelisks in threes, mostly decoration).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { formState, CHKS, SELS } from '../docs/js/settings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
function built(o) {
  const S = { ...DEFAULT(), style: 'pyramid', pyramidPlan: 'true', floors: 4, rooms: 7, width: 71, length: 71, preset: 'Desert tomb', ...o };
  S.palette = { ...presets(cat)[S.preset], ...o.palette };
  const r = compute(S, cat), m = r.model, { W, L, H, vox, pal } = m;
  const P = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L ? null : pal[vox[x + W * (z + L * y)]] || null;
  return { S, r, m, W, L, H, P, lays: r.plan.lays, y0: m.storeys[0].y, found: () => problems(r.plan.lays, m, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }) };
}
const necro = o => built({ style: 'necropolis', width: 128, length: 160, floors: 3, ...o });
const is = (p, b) => !!p && p.id === b.id && (p.meta | 0) === (b.meta | 0);
const diff = (a, b) => { let n = 0; assert.equal(a.m.vox.length, b.m.vox.length); for (let y = 0; y < a.H; y++) for (let z = 0; z < a.L; z++) for (let x = 0; x < a.W; x++) { const p = a.P(x, y, z), q = b.P(x, y, z); if (!!p !== !!q || (p && !is(p, q))) n++; } return n; };

test('pyramid details: all are off by default and are settings of the page', () => {
  const d = DEFAULT();
  for (const k of ['cornerRidges', 'lightSlot', 'sarcophagus', 'serdab', 'necroDecor']) { assert.equal(d[k], false, k); assert.ok(CHKS.includes(k), k); }
  assert.deepEqual([d.faceBands, d.capstoneBlock, d.capstoneSize, d.necroPlace], ['off', 'auto', '5', 'middle']);
  for (const k of ['faceBands', 'capstoneBlock', 'capstoneSize', 'necroPlace']) assert.ok(SELS.includes(k), k);
  const h = o => formState({ ...d, style: 'pyramid', floors: 4, ...o }).hidden;
  assert.equal(h({ pyramidPlan: 'true' }).faceBandsF, false);
  assert.equal(h({ pyramidPlan: 'step' }).faceBandsF, true);
  assert.equal(h({ pyramidPlan: 'step', pyramidTop: 'capstone' }).capstoneBlockF, false);
  assert.equal(h({ pyramidPlan: 'tombworld' }).capstoneBlockF, true);
  assert.equal(h({ pyramidPlan: 'temple' }).lightSlotC, true);
});

test('face bands, corner ridges and the capstone: each in its own block, with the shape unchanged', () => {
  for (const base of [{}, { pyramidFaces: 'stepped' }, { pyramidPlan: 'nubian' }]) {
    const a = built(base), b = built({ ...base, faceBands: '5', cornerRidges: true, capstoneBlock: 'gold', capstoneSize: '7' });
    assert.deepEqual(b.found(), []); assert.equal(b.m.seams.length, 0);
    for (let i = 0; i < a.m.vox.length; i++) assert.equal(!!a.m.vox[i], !!b.m.vox[i], 'the shape');
    const n = f => { let c = 0; for (const v of b.m.vox) if (v && f(b.m.pal[v])) c++; return c; };
    // 7, 5, 3 and 1 across: rings of a hollow course or whole, at least their edges
    assert.ok(n(p => p.id === 'minecraft:gold_block') >= 24 + 16 + 8 + 1, 'the capstone');
    const { box } = b.r.plan.lays.pyramid, top = (x, z) => { let y = b.H - 1; while (y > 0 && !b.P(x, y, z)) y--; return b.P(x, y, z); };
    const z = ((box.z0 + box.z1) >> 1) - 8, acc = b.S.palette.accent, frame = b.S.palette.frame;
    let bands = 0; for (let c = 0; c < 20; c++) if (is(top(box.x0 + c, z), acc)) { bands++; assert.equal(c % 5, 4, `${c} in`); }
    assert.equal(bands, 4);
    for (let c = 1; c < 20; c++) assert.ok(is(top(box.x0 + c, box.z0 + c), frame), `ridge ${c} in`);
  }
});

test('light slot: an unbroken line from the front face, over the doorway, to a lamp in the far wall of the core', () => {
  for (const o of [{}, { mirror: true, width: 72 }, { pyramidPlan: 'step', pyramidEntrance: true }, { pyramidPlan: 'tombworld' }]) {
    const b = built({ ...o, lightSlot: true }), where = JSON.stringify(o);
    assert.deepEqual(b.found(), [], where);
    const e = b.lays[0].entrances.find(f => f.side === 'S'), xs = e.cells.map(c => c[0]).sort((p, q) => p - q), x = xs[(xs.length - 1) >> 1], zw = e.cells[0][1];
    const glass = b.S.palette.window || b.S.palette.glass;
    let y = b.y0 + 2; while (y < b.y0 + 12 && !is(b.P(x, y, zw), glass)) y++;
    assert.ok(is(b.P(x, y, zw), glass), `${where}: glazed over the doorway`);
    let z = zw - 1; while (z > 0 && (!b.P(x, y, z) || is(b.P(x, y, z), glass))) z--;
    assert.ok(zw - z > 15, `${where}: open for ${zw - z}`);
    assert.ok(b.P(x, y, z).glow || b.P(x, y, z).light, `${where}: ends in a lamp`);
  }
  assert.ok(built({ width: 95, length: 95, pyramidGallery: true, lightSlot: true }).m.warnings.some(w => /no light slot/.test(w)));

});

test('sarcophagus and serdab: in the burial chamber or core and against a chamber wall, the floor still all reachable', () => {
  for (const o of [{}, { symmetric: true, width: 72, length: 72 }, { pyramidPlan: 'step' }, { style: 'tomb', width: 48, length: 96, floors: 1, tombLevels: 2 }, { style: 'tomb', width: 48, length: 96, floors: 1, tombLevels: 2, tombDescent: 'hall', mirror: true }]) {
    const a = built(o), b = built({ ...o, sarcophagus: true }), c = built({ ...o, serdab: true }), where = JSON.stringify(o);
    const had = o.style === 'tomb' ? a.found() : [];      // (a tomb's way back up is on one side, mirrored or not)
    assert.deepEqual(b.found(), had, where); assert.deepEqual(c.found(), had, where);
    assert.ok(diff(a, b) >= 12, `${where}: a sarcophagus`);
    assert.ok(diff(a, c) >= 12, `${where}: a serdab`);
    // the slit: one open block at eye level between two walls, a glowing head behind it
    let slits = 0;
    const y = c.y0 + 2, lit = p => !!p && p.id === c.S.palette.bar.id;
    for (let z = 2; z < c.L - 2; z++) for (let x = 2; x < c.W - 2; x++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (!c.P(x, y, z) && c.P(x + dz, y, z + dx) && c.P(x - dz, y, z - dx) && lit(c.P(x + dx, y, z + dz)) && !lit(a.P(x + dx, y, z + dz)) && c.P(x, y + 1, z) && c.P(x, y - 1, z) && !c.P(x - dx, y, z - dz)) slits++;
    assert.ok(slits >= 1, `${where}: ${slits} slits`);
    if (o.symmetric) assert.ok(slits >= 2, 'and its mirror images');
  }
});

test('necropolis: the main pyramid at the back, and obelisks in threes along the avenue', () => {
  const a = necro({}), b = necro({ necroPlace: 'back', avenue: 'threes' });
  assert.deepEqual(b.found(), []);
  assert.ok(b.lays.pyramid.box.z0 < a.lays.pyramid.box.z0 && b.lays.pyramid.box.z0 <= 8, `${b.lays.pyramid.box.z0}`);
  const g = b.lays[0].necro, len = q => q.causeway.z1 - q.causeway.z0;
  assert.ok(len(g) > len(a.lays[0].necro), 'a longer causeway');
  assert.ok(g.lake.z0 > b.lays.pyramid.box.z1, 'the lake beside it');
  assert.ok(g.avenue.length >= 6 && g.avenue.length % 6 === 0);
  const col = g.avenue.filter(([x]) => x === g.avenue[0][0]);
  col.forEach(([x, z, h], i) => { assert.equal(h, i % 3 === 1 ? 9 : 7); if (i % 3) assert.equal(z - col[i - 1][1], 3); assert.ok(b.P(x, b.y0 + h, z) && !b.P(x, b.y0 + h + 1, z)); });
});

test('mostly decoration: only the pyramid has rooms, and the way in leads through the solid temples to its door', () => {
  for (const o of [{}, { symmetric: true }, { necroPlace: 'back', enclosure: 'double', pyramidPlan: 'step' }, { shapes: false, pyramidFaces: 'stepped' }]) {
    const b = necro({ ...o, necroDecor: true }), where = JSON.stringify(o), g = b.lays[0].necro, { box } = b.lays.pyramid;
    assert.deepEqual(b.found(), [], where);
    for (const s of b.lays[0].spaces) if (s.area > 0) assert.ok(s.box.x0 >= box.x0 && s.box.x1 <= box.x1 && s.box.z0 >= box.z0 && s.box.z1 <= box.z1, `${where}: ${s.name}`);
    const kinds = new Set(g.solids.map(s => s.kind));
    assert.deepEqual([...kinds].sort(), ['mastaba', 'mortuary', 'satellite', 'valley'], where);
    // solid but for the way through, right up from the ground
    for (const s of g.solids) for (let z = s.z0; z <= s.z1; z++) for (let x = s.x0; x <= s.x1; x++) assert.equal(!!b.P(x, b.y0 + 1, z), !(s.gate && x >= s.gate[0] && x <= s.gate[1]), `${where}: ${s.kind} at ${x},${z}`);
    // on foot from the south edge to the pyramid's front door
    const { W, L } = b, seen = new Uint8Array(W * L), q = [[W >> 1, L - 1]], open = (x, z) => x >= 0 && z >= 0 && x < W && z < L && [1, 2].every(d => { const p = b.P(x, b.y0 + d, z); return !p || /door|plant|flower|tallgrass/i.test(p.id); });
    seen[(W >> 1) + W * (L - 1)] = 1;
    while (q.length) { const [x, z] = q.pop(); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz; if (open(nx, nz) && !seen[nx + W * nz]) { seen[nx + W * nz] = 1; q.push([nx, nz]); } } }
    const e = b.lays[0].entrances.filter(f => f.side === 'S' && f.cells.every(([x, z]) => x >= box.x0 && x <= box.x1 && z <= box.z1 + 1));
    assert.ok(e.some(f => f.cells.some(([x, z]) => seen[x + W * (z + 1)])), `${where}: reached on foot`);
  }
});
