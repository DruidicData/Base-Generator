// Shared features (pyramid phase 6): details first made for pyramids and tombs, offered to every layout
// style, each off by default.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { CHKS, NUMS, SELS, formState } from '../docs/js/settings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const base = (o = {}) => {
  const S = { ...DEFAULT(), rooms: 9, floors: 2, width: 96, length: 96, preset: 'White lab', ...o };
  S.palette = { ...presets(cat)[S.preset] };
  return S;
};
// the blocks a setting adds: [x, y, z, block] for every voxel that differs, with the model off and on
function added(S, on) {
  const a = compute(S, cat), b = compute({ ...S, ...on }, cat);
  const { W, L } = b.model, out = [];
  // (a setting that grows the plot changes every block: then nothing is listed)
  if (a.model.W !== W || a.model.L !== L || a.model.H !== b.model.H) return { a, b, out, S: { ...S, ...on }, grew: true };
  const key = (m, v) => { const p = m.pal[v]; return p ? `${p.id}:${p.meta | 0}:${p.glow ? 1 : 0}:${p.shape ?? ''}:${p.dir ?? ''}` : ''; };
  for (let i = 0; i < b.model.vox.length; i++) if (a.model.vox[i] !== b.model.vox[i] && key(a.model, a.model.vox[i]) !== key(b.model, b.model.vox[i]))
    out.push({ x: i % W, z: ((i / W) | 0) % L, y: (i / (W * L)) | 0, was: a.model.pal[a.model.vox[i]] || null, now: b.model.pal[b.model.vox[i]] || null });
  return { a, b, out, S: { ...S, ...on } };
}
// no problem the base didn't have with the setting off
const clean = ({ a, b, S }) => { const was = new Set(problems(a.plan.lays, a.model, a.stats, S.origin, {})); assert.deepEqual(problems(b.plan.lays, b.model, b.stats, S.origin, {}).filter(p => !was.has(p)), []); };

test('shared features: each is a setting, off by default, so old plans and share links build as before', () => {
  const D = DEFAULT();
  for (const k of ['corbelCeilings', 'wallNiches', 'taludTablero', 'roofCombs', 'ridgeLines', 'panelledWall', 'districtCauseway']) { assert.ok(CHKS.includes(k), k); assert.equal(D[k], false, k); }
  assert.ok(SELS.includes('obelisks')); assert.equal(D.obelisks, 'off');
  assert.ok(NUMS.includes('cryptLevels')); assert.equal(D.cryptLevels, 0);
});

for (const [name, o] of [['ring', { style: 'ring', width: 121, length: 145 }], ['grid, 3 floors', { style: 'grid', floors: 3 }], ['castle', { style: 'castle', width: 136, length: 120 }], ['pavilions, low floors', { style: 'pavilion', storeyH: 4 }]]) {
  test(`corbelled corridor ceilings (${name}): only upside-down stairs and base blocks, put into air at the top of corridors, passing every check`, () => {
    const r = added(base(o), { corbelCeilings: true }), { out, b } = r;
    assert.ok(!r.grew);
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
    assert.ok(!r.grew);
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

// the obelisks a model has: [x, z, height] for each plinth on the ground with a pillar shaft over it
function obelisksOf(m, S) {
  const { W, L, H, vox, pal } = m, F = m.floorY, id = (x, y, z) => y < H ? pal[vox[x + W * (z + L * y)]] : null, out = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const b = id(x, F + 1, z), s = id(x, F + 2, z);
    if (!b || b.id !== S.palette.base.id || !s || s.id !== S.palette.pillar.id || id(x, F + 1, z - 1) || id(x, F + 1, z + 1) || id(x - 1, F + 1, z) || id(x + 1, F + 1, z)) continue;
    let h = 2; while (id(x, F + h + 1, z) && id(x, F + h + 1, z).id === S.palette.pillar.id) h++;
    if (!id(x, F + h + 1, z) || id(x, F + h + 2, z)) continue;
    out.push([x, z, h + 1]);
  }
  return out;
}
for (const [name, o, kind] of [['a town, mirrored, one alone', { style: 'town', mirror: true, width: 104, length: 104 }, 'single'], ['a castle bailey, three together', { style: 'castle', width: 136, length: 120 }, 'threes'], ['an industrial district, three together', { style: 'industrial', width: 102, length: 126 }, 'threes'], ['a cross, a pair before each door', { style: 'cross', width: 81, length: 81 }, 'pairs'], ['a walled spine, mirrored both ways, a pair before each door', { style: 'spine', symmetric: true, perimeterWall: true, width: 81, length: 101 }, 'pairs']]) {
  test(`obelisks (${name}): on open ground, 7 high (9 in the middle of three), mirrored with the plan, passing every check`, () => {
    const r = added(base(o), { obelisks: kind }), S = r.S, m = r.b.model, ob = obelisksOf(m, S), { W, L } = m;
    clean(r);
    const off = obelisksOf(r.a.model, S);
    const key = new Set(ob.map(([x, z]) => `${x},${z}`)), mine = r.grew ? ob : ob.filter(([x, z]) => !off.some(([a, b]) => a === x && b === z));
    assert.ok(mine.length >= 2, `${mine.length} obelisks`);
    for (const [, , h] of mine) assert.ok(h === 7 || (kind === 'threes' && h === 9), `height ${h}`);
    if (kind === 'threes') assert.ok(mine.filter(o => o[2] === 9).length * 2 === mine.filter(o => o[2] === 7).length, 'each 9-high obelisk has two 7-high ones beside it');
    if (kind === 'pairs') {
      const ents = r.b.plan.lays[0].entrances.length;
      assert.ok(mine.length >= 2 && mine.length <= 2 * ents && mine.length % 2 === 0, `${mine.length} for ${ents} doorways`);
    }
    if (S.symmetric || S.mirror) {
      const fx = mine.every(([x, z]) => key.has(`${W - 1 - x},${z}`)), fz = mine.every(([x, z]) => key.has(`${x},${L - 1 - z}`));
      assert.ok(S.symmetric ? fx && fz : fx || fz, 'the obelisks mirror with the plan');
    }
  });
}
test('obelisks: a note when no open ground has room for one', () => {
  const S = base({ style: 'tower', width: 64, length: 64 }), r = compute({ ...S, obelisks: 'single' }, cat);
  assert.ok(r.model.warnings.some(w => /room for an obelisk/.test(w)));
});

for (const [name, o] of [['ring', { style: 'ring', width: 121, length: 145 }], ['castle', { style: 'castle', width: 136, length: 120 }], ['a town', { style: 'town', width: 104, length: 104 }], ['spine, shapes off, with a talus ticked too', { style: 'spine', shapes: false, talus: true, width: 81, length: 101 }]]) {
  test(`talud-tablero plinth (${name}): a sloped course, a moulding, an open panel and a cornice along the outer walls, in place of the talus, passing every check`, () => {
    const r = added(base(o), { taludTablero: true }), { b, S } = r, m = b.model, { W, L, H, vox, pal } = m, F = m.floorY;
    clean(r);
    assert.equal(m.seams.length, r.a.model.seams.length, 'no new slope seams');
    const id = (x, y, z) => (x < 0 || z < 0 || x >= W || z >= L || y >= H) ? null : pal[vox[x + W * (z + L * y)]] || null;
    const frame = (S.palette.frame || S.palette.base).id;
    let runs = 0, posts = 0;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const s = id(x, F + 1, z), f2 = id(x, F + 2, z), f4 = id(x, F + 4, z);
      if (!s || !f2 || !f4 || f2.id !== frame || f4.id !== frame) continue;
      if (!id(x, F + 3, z) && (s.shape != null || /stairs/i.test(s.id))) runs++;
      else if (id(x, F + 3, z) && id(x, F + 3, z).id === S.palette.base.id) posts++;
    }
    assert.ok(runs > 20 && posts > 4, `${runs} sloped cells, ${posts} posts`);
    if (S.talus && !r.grew) assert.ok(r.out.every(c => c.y >= F + 1 && c.y <= F + 4 || (c.now && c.now.glow)), 'no talus as well');
  });
}

for (const [name, o, n] of [['a cross, mirrored both ways', { style: 'cross', symmetric: true, width: 121, length: 121 }, 1], ['a spine, mirrored, 3 floors', { style: 'spine', mirror: true, floors: 3, width: 81, length: 121 }, 1], ['a town', { style: 'town', width: 104, length: 104, floors: 1 }, 5], ['an industrial district, shapes off', { style: 'industrial', shapes: false, width: 102, length: 126 }, 3]]) {
  test(`roof combs (${name}): a three-tier crest with glowing top courses over the core or largest room of each building, mirrored with the plan, passing every check`, () => {
    const S = base(o), a = compute(S, cat), b = compute({ ...S, roofCombs: true }, cat), m = b.model, { W, L, H, vox, pal } = m;
    const was = new Set(problems(a.plan.lays, a.model, a.stats, S.origin, {}));
    assert.deepEqual(problems(b.plan.lays, m, b.stats, S.origin, {}).filter(p => !was.has(p)), []);
    assert.equal(m.seams.length, a.model.seams.length);
    assert.equal(W, a.model.W); assert.equal(L, a.model.L);
    const old = (x, y, z) => y < a.model.H ? a.model.vox[x + W * (z + L * y)] : 0;
    const cap = [], bar = S.palette.bar || S.palette.wall;
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const p = pal[vox[x + W * (z + L * y)]];
      if (p && p.id === bar.id && (p.meta | 0) === (bar.meta | 0) && !old(x, y, z)) cap.push([x, y, z]);
    }
    // each crest's tiers stand on top of each other, so a crest's glowing courses are as far apart: 3, or up to 6 over a large room
    const ys = [...new Set(cap.map(c => c[1]))].sort((p, q) => p - q);
    assert.ok(cap.length >= 10 * n, `${cap.length} glowing crest blocks`);
    assert.ok(ys.some(y => [3, 4, 5, 6].some(h => ys.includes(y + h) && ys.includes(y + 2 * h))), 'three tiers');
    const key = new Set(cap.map(c => c.join(',')));
    if (S.symmetric || S.mirror) {
      const fx = cap.every(([x, y, z]) => key.has(`${W - 1 - x},${y},${z}`)), fz = cap.every(([x, y, z]) => key.has(`${x},${y},${L - 1 - z}`));
      assert.ok(S.symmetric ? fx && fz : fx || fz, 'the crest mirrors with the plan');
    }
    if (o.style === 'town') {
      // more than one building has a crest
      const spots = new Set(cap.map(([x, , z]) => `${x >> 4},${z >> 4}`));
      assert.ok(spots.size >= 2, `${spots.size} places`);
    }
  });
}
test('roof combs: a note when no building has a flat roof for one', () => {
  const r = compute({ ...base({ style: 'tower', width: 64, length: 64 }), roofCombs: true }, cat);
  assert.ok(r.model.warnings.some(w => /roof comb/.test(w)));
});

for (const [name, o] of [['a cross, mirrored both ways', { style: 'cross', symmetric: true, width: 121, length: 121 }], ['a castle', { style: 'castle', width: 136, length: 120 }], ['a town', { style: 'town', width: 104, length: 104 }], ['stepped massing, shapes off', { style: 'grid', massing: 'stepped', floors: 3, shapes: false, width: 116, length: 140 }]]) {
  test(`glowing ridge lines (${name}): outside corners and roof edges glowbrushed in their own blocks, mirrored with the plan, passing every check`, () => {
    const r = added(base(o), { ridgeLines: true }), { out, b, S } = r, { W, L } = b.model;
    assert.ok(!r.grew);
    clean(r);
    assert.equal(b.model.seams.length, r.a.model.seams.length);
    // (auto lighting, with more light about, may glowbrush fewer floor blocks: a glow taken away)
    for (const c of out) {
      assert.ok(c.was && c.now && c.now.glow !== c.was.glow, `glowbrushed at ${c.x},${c.y},${c.z}`);
      // (a light in a lawn is a paving stone: where one goes or comes, the grass comes or goes)
      if ([c.now, c.was].some(q => q.id === 'minecraft:grass' && !q.glow)) continue;
      assert.equal(c.now.id, c.was.id); assert.equal(c.now.meta | 0, c.was.meta | 0); assert.equal(c.now.shape, c.was.shape);
    }
    const lit = out.filter(c => c.now.glow);
    assert.ok(lit.length > 100 && lit.length > 5 * (out.length - lit.length), `${lit.length} glowing blocks, ${out.length - lit.length} glows taken away`);
    // a corner glows the whole way up: some column has 5 or more glowing blocks over each other
    const cols = new Map();
    for (const c of lit) cols.set(`${c.x},${c.z}`, (cols.get(`${c.x},${c.z}`) || 0) + 1);
    assert.ok([...cols.values()].some(n => n >= 5), 'a corner column');
    if (S.symmetric || S.mirror) {
      const key = new Set(lit.map(c => `${c.x},${c.y},${c.z}`));
      const fx = lit.every(c => key.has(`${W - 1 - c.x},${c.y},${c.z}`)), fz = lit.every(c => key.has(`${c.x},${c.y},${L - 1 - c.z}`));
      assert.ok(fx && fz, 'the ridge lines mirror with the plan');
    }
  });
}
test('glowing ridge lines: none with No light sources', () => {
  assert.equal(added(base({ style: 'cross', width: 81, length: 81, noLights: true }), { ridgeLines: true }).out.length, 0);
});

for (const [name, o] of [['a cross, mirrored both ways', { style: 'cross', symmetric: true, width: 81, length: 81 }], ['a spine, a bent approach', { style: 'spine', bentApproach: true, width: 96, length: 72 }], ['a town', { style: 'town', width: 104, length: 104 }], ['a village, an even plot', { style: 'village', width: 96, length: 88 }]]) {
  test(`panelled perimeter wall (${name}): buttresses every 4 blocks and whole false doors between them, the gate left as it was, passing every check`, () => {
    const r = added(base({ perimeterWall: true, ...o }), { panelledWall: true }), { b, S } = r, m = b.model, { W, L, vox, pal } = m, F = m.floorY;
    assert.equal(r.a.model.W, W); assert.equal(r.a.model.L, L);
    clean(r);
    assert.equal(m.seams.length, r.a.model.seams.length);
    const wall = b.plan.lays[0].wall, gate = new Set(wall.gate), P = S.palette;
    const id = (x, y, z, M = m) => M.pal[M.vox[x + W * (z + L * (F + y))]] || null, is = (p, q) => !!p && p.id === q.id && (p.meta | 0) === (q.meta | 0);
    assert.deepEqual(wall.gate, r.a.plan.lays[0].wall.gate);
    let doors = 0, posts = 0;
    for (const [n, cell] of [[W, t => [t, 0]], [W, t => [t, L - 1]], [L, t => [0, t]], [L, t => [W - 1, t]]]) {
      const byGate = t => [t - 1, t, t + 1].some(u => { const [x, z] = cell(u); return gate.has(x + z * W); });
      for (let t = 1; t < n - 1; t++) {
        const [x, z] = cell(t), d = Math.floor(Math.abs(t - (n - 1) / 2));
        if (gate.has(x + z * W)) { assert.ok(!id(x, 1, z) && !id(x, 2, z), 'the gate is open'); continue; }
        if (byGate(t)) continue;
        for (let y = 1; y <= 5; y++) assert.ok(id(x, y, z), `the wall is whole at ${x},${y},${z}`);
        assert.equal(!!id(x, 6, z), d % 4 === 0, `a buttress stands a block higher at ${x},${z}`);
        if (d % 4 === 0) posts++;
        // the middle of a false door: an accent panel with frame posts and a frame lintel
        if (d % 16 === 10 && is(id(x, 4, z), P.frame)) {
          doors++;
          for (const u of [t - 1, t + 1]) { const [a, c] = cell(u); for (let y = 2; y <= 4; y++) assert.ok(is(id(a, y, c), P.frame), 'a whole false door'); }
          assert.ok(!is(id(x, 2, z), P.frame) && !is(id(x, 3, z), P.frame), 'a panel between its posts');
        }
      }
    }
    assert.ok(doors >= 4 && posts > 20, `${doors} false doors, ${posts} buttresses`);
    if (S.symmetric) for (let y = 1; y <= 4; y++) for (let x = 0; x < W; x++) if (!gate.has(x + (L - 1) * W) && !gate.has(W - 1 - x + (L - 1) * W)) assert.equal(is(id(x, y, L - 1), P.frame), is(id(W - 1 - x, y, L - 1), P.frame), 'the panels mirror');
  });
}
test('perimeter wall: gate posts only beside the gate, not on the wall across from it', () => {
  const m = compute(base({ style: 'spine', bentApproach: true, perimeterWall: true, width: 96, length: 72 }), cat).model, { W, L, vox } = m;
  // (a gate post is the only part of the wall 7 high; the gate is on the east side, the west has none)
  const high = x => Array.from({ length: L }, (_, z) => z).filter(z => vox[x + W * (z + L * (m.floorY + 7))]).length;
  assert.ok(high(W - 1) >= 2); assert.equal(high(0), 0);
});
test('panelled perimeter wall: only with a perimeter wall, and the setting shows only then', () => {
  assert.equal(added(base({ style: 'cross', width: 81, length: 81 }), { panelledWall: true }).out.length, 0);
  const hid = o => formState({ ...base(o) }).hidden.panelledWallF;
  assert.ok(hid({ style: 'cross' })); assert.ok(!hid({ style: 'cross', perimeterWall: true })); assert.ok(hid({ style: 'castle', perimeterWall: true })); assert.ok(hid({ style: 'necropolis', perimeterWall: true }));
});

for (const [name, o] of [['a village', { style: 'village', width: 104, length: 104 }], ['a village in a perimeter wall', { style: 'village', perimeterWall: true, width: 112, length: 112, seed: 2 }], ['an industrial estate, mirrored both ways', { style: 'industrial', symmetric: true, width: 101, length: 125, seed: 1 }], ['a town', { style: 'town', width: 112, length: 96, seed: 3 }]]) {
  test(`district causeway (${name}): a raised, walled way from one building's doorway to another's, mirrored with the plan, passing every check`, () => {
    const r = added(base({ rooms: 14, ...o }), { districtCauseway: true }), { a, b, S } = r, m = b.model, { W, L, vox } = m, F = m.floorY, c = m.causeway;
    assert.ok(c, 'there is a causeway');
    assert.equal(a.model.W, W); assert.equal(a.model.L, L);
    clean(r);
    assert.equal(m.seams.length, a.model.seams.length);
    const lay = b.plan.lays[0], at = (x, y, z) => vox[x + W * (z + L * (F + y))], deck = new Set(c.deck), walls = new Set(c.walls);
    for (const i of deck) { const x = i % W, z = (i / W) | 0; assert.ok(at(x, 1, z), 'the deck is a block up'); for (let y = 2; y <= 4; y++) assert.ok(!at(x, y, z), `clear over the deck at ${x},${z}`); }
    for (const i of walls) { const x = i % W, z = (i / W) | 0; for (let y = 1; y <= 3; y++) assert.ok(at(x, y, z), `the wall is 3 high at ${x},${z}`); assert.ok(!deck.has(i)); }
    // walk from the first doorway to the other: over the deck, or the level ground and steps just before a doorway
    const key = ([x, z]) => x + z * W, ends = [c.from, c.to].map(key), ent = i => lay.entrances.find(e => e.cells.some(p => key(p) === i));
    assert.ok(ent(ends[0]) && ent(ends[1]));
    const bld = i => { const s = lay.spaces.find(q => q.id === ent(i).space); return s.bld ?? `s${s.id}`; };
    assert.notEqual(bld(ends[0]), bld(ends[1]), 'two buildings');
    const near = (x, z) => ends.some(e => ent(e).cells.some(([p, q]) => Math.abs(p - x) + Math.abs(q - z) <= 3));
    const seen = new Set([ends[0]]), q = [ends[0]];
    while (q.length) {
      const i = q.pop(), x = i % W, z = (i / W) | 0;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = i + dx + dz * W;
        if (seen.has(j) || walls.has(j) || !(deck.has(j) || (near(x + dx, z + dz) && lay.ground[j] && !at(x + dx, 2, z + dz)) || j === ends[1])) continue;
        seen.add(j); q.push(j);
      }
    }
    assert.ok(seen.has(ends[1]), 'the way joins the two doorways');
    assert.ok(c.walls.length >= 4);
    for (const i of [...c.deck, ...c.walls, ...c.steps]) assert.ok(![1, 2, 3].includes(lay.ground[i]), 'clear of the streets');
    if (!S.noLights) assert.ok(c.walls.some(i => (m.pal[at(i % W, 2, (i / W) | 0)] || {}).light > 0 || (m.pal[at(i % W, 2, (i / W) | 0)] || {}).glow), 'a lamp in the walls');
    if (S.symmetric) for (const set of [deck, walls]) for (const i of set) {
      const x = i % W, z = (i / W) | 0;
      assert.ok(set.has(W - 1 - x + z * W) && set.has(x + (L - 1 - z) * W), 'it mirrors');
    }
  });
}
test('district causeway: only on districts other than castles and the Necropolis, and the setting shows only there', () => {
  for (const [style, on] of [['cross', false], ['castle', false], ['necropolis', false], ['village', true], ['town', true], ['city', false], ['suburb', false], ['warehouse', false]]) assert.equal(!formState(base({ style })).hidden.districtCausewayF, on, style);
  for (const o of [{ style: 'cross', width: 81, length: 81 }, { style: 'castle', width: 136, length: 120 }, { style: 'city', width: 96, length: 96 }, { style: 'warehouse', width: 128, length: 112, symmetric: true }]) assert.ok(!compute(base({ ...o, districtCauseway: true }), cat).model.causeway);
});

test('stairs: each leads on, from the ground floor doorways to nearly all of every room upstairs', () => {
  const tower = { style: 'pavilion', width: 96, length: 104, rooms: 9, corridor: 6, door: 2, center: 'hub', entrances: ['N', 'W'], hall: 10, roomH: 13, hubH: 13, corrH: 10, doorH: 3, floors: 2, storeyH: 6, service: true, serviceH: 2, floorPlans: [{ roomShape: 'rect' }], atrium: 2, roomShape: 'round', seed: 44273 };
  for (const o of [tower, 
    {style: 'town',width: 115,length: 68,corridor: 6,door: 2,seed: 11,basement: true,floors: 2,mirror: true}, {style: 'grid',width: 92,length: 105,rooms: 6,corridor: 3,door: 3,seed: 758,floors: 3,storeyH: 5,service: true,atrium: 1,roomShape: 'round'}, {style: 'suburb',width: 108,length: 61,rooms: 12,seed: 162,floors: 3,storeyH: 5,service: true,symmetric: true,atrium: 3,roomShape: 'round'}, {style: 'suburb',width: 112,length: 65,rooms: 6,corridor: 3,door: 2,seed: 26,floors: 3,service: true,mirror: true,atrium: 3,roomShape: 'round'},]) {
    const S = base({ noLights: false, fineDetail: 'off', ...o }), { plan, model: m } = compute(S, cat), { W, L } = m, WL = W * L, name = `${S.style} ${S.seed}`;
    const g = plan.lays[0], door = g.type.findIndex((t, c) => t === 3 && !m.vox[c + WL * (m.storeys[0].y + 1)]), seen = walkFrom(m, S, door + WL * (m.storeys[0].y + 1));
    plan.lays.forEach((l, k) => l.spaces.forEach(sp => {
      let all = 0, got = 0; const y = m.storeys[k].y + 1;
      for (let c = 0; c < WL; c++) if (l.type[c] === 1 && l.sid[c] === sp.id && !m.vox[c + WL * y] && m.vox[c + WL * (y - 1)]) { all++; if (seen.has(c + WL * y)) got++; }
      assert.ok(all < 20 || got > all * 0.7, `${name}: ${sp.name || sp.kind} on floor ${k + 1}: ${got} of ${all} blocks can be walked to`);
    }));
  }
});

// every spot a player can walk to from a spot, one block up or down at a time, never onto a railing
function walkFrom(m, S, start) {
  const { W, L, H, vox, pal } = m, WL = W * L, rail = S.palette.rail || S.palette.glass;
  const stand = i => i >= WL && i + WL < WL * H && !vox[i] && !vox[i + WL] && vox[i - WL] && pal[vox[i - WL]].id !== rail.id;
  const seen = new Set([start]), q = [start];
  while (q.length) {
    const i = q.pop(), x = i % W, z = ((i / W) | 0) % L;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (x + dx < 0 || z + dz < 0 || x + dx >= W || z + dz >= L) continue;
      const j = i + dx + dz * W;
      for (const k of [j, j + WL, j - WL]) if (!seen.has(k) && stand(k) && !(k > j && vox[i + 2 * WL]) && !(k < j && vox[j + WL])) { seen.add(k); q.push(k); }
    }
  }
  return seen;
}
for (const [name, o, levels] of [['a cross, mirrored both ways', { style: 'cross', symmetric: true, width: 81, length: 81 }, 2], ['a ring over a basement', { style: 'ring', basement: true, basementH: 4, floors: 2, width: 88, length: 80 }, 3], ['a pyramid', { style: 'pyramid', width: 81, length: 81, floors: 2 }, 1], ['a castle with a moat', { style: 'castle', moat: true, width: 136, length: 120 }, 2]]) {
  test(`crypt levels (${name}): ${levels} below ground, every one reached by stairs, lit, with rows of small crypts, passing every check`, () => {
    const S = base({ ...o, cryptLevels: levels }), a = compute({ ...S, cryptLevels: 0 }, cat), b = compute(S, cat), m = b.model, { W, L, vox } = m, WL = W * L;
    const was = new Set(problems(a.plan.lays, a.model, a.stats, S.origin, {}));
    assert.deepEqual(problems(b.plan.lays, m, b.stats, S.origin, {}).filter(p => !was.has(p)), []);
    assert.equal(m.seams.length, a.model.seams.length);
    assert.equal(m.crypts.length, levels);
    assert.equal(m.floorY, levels * 6 + (S.basement ? S.basementH + 1 : 0));
    assert.deepEqual(m.crypts.map(c => c.y), m.crypts.map((_, k) => (levels - 1 - k) * 6), 'the levels lie one under another');
    const lay = b.plan.lays[0];
    // from a stretch of open floor on the ground floor
    let start = -1;
    for (let i = 0; i < WL && start < 0; i++) if (lay.type[i] === 1 && [0, 1, 2].every(y => (y ? !vox[i + WL * (m.floorY + y)] : vox[i + WL * m.floorY]))) start = i + WL * (m.floorY + 1);
    const seen = walkFrom(m, S, start);
    for (const c of m.crypts) {
      let n = 0;
      for (let i = 0; i < WL; i++) if (c.walk[i] && !vox[i + WL * (c.y + 1)]) { n++; if (lay.noHalls) continue; assert.ok(seen.has(i + WL * (c.y + 1)), `level at ${c.y}: ${i % W},${(i / W) | 0} can be walked to`); }
      assert.ok(n > 100 && c.cells >= 8, `${n} cells, ${c.cells} crypts`);
      if (lay.noHalls) assert.ok([...seen].some(i => i >= WL * (c.y + 1) && i < WL * (c.y + 2)), 'reached');
      // nothing open at the sides: every open cell has a solid block or another open cell beside it, up to the ceiling
      for (let i = 0; i < WL; i++) if (c.walk[i]) for (let y = 1; y <= c.h; y++) for (const d of [1, -1, W, -W]) if (!vox[i + WL * (c.y + y)] && !vox[i + d + WL * (c.y + y)]) assert.ok([1, 2, 3].includes(lay.type[i + d]), 'closed in under the building');
    }
  });
}
test('crypt levels: earth fills round them and under buildings without them, and the basement stairs of a castle with a moat are not buried', () => {
  const S = base({ style: 'town', width: 104, length: 104, cryptLevels: 2, groundFill: true }), m = compute(S, cat).model, { W, L, vox } = m, WL = W * L;
  const lay = compute(S, cat).plan.lays[0];
  assert.ok(m.crypts.length && m.earth !== 0);
  for (let i = 0; i < WL; i++) if (!lay.type[i]) for (let y = 0; y < m.floorY; y++) assert.ok(vox[i + WL * y], 'no air below the open ground');
  for (const moat of [false, true]) {
    const C = base({ style: 'castle', moat, basement: true, basementH: 5, width: 120, length: 120 }), c = compute(C, cat).model;
    let steps = 0;
    for (let y = 1; y < c.floorY; y++) for (let i = 0; i < c.W * c.L; i++) {
      const p = c.pal[c.vox[i + c.W * c.L * y]];
      if (p && p.fixed && p.id === C.palette.stairs.id) { steps++; for (const u of [1, 2]) if (y + u < c.floorY) assert.ok(!c.vox[i + c.W * c.L * (y + u)], 'headroom over the basement stairs'); }
    }
    assert.ok(steps >= 10);
  }
});
test('crypt levels: pillars standing on the ground are no slope seams, and a dark step by the way down is lit from the floor beside it', () => {
  for (const under of [{ cryptLevels: 2 }, { basement: true, basementH: 4 }]) for (const style of ['pavilion', 'ring', 'spine']) {
    const o = { style, floors: 2, overhang: 2, width: 96, length: 88 }, was = compute(base(o), cat).model, m = compute(base({ ...o, ...under }), cat).model;
    assert.ok(m.pal.some(p => p && p.shape != null) && m.floorY > 0);
    assert.equal(m.seams.length, was.seams.length, `${style}: the same seams as on the ground`);
  }
  for (const seed of [1, 2, 3, 4]) for (const cryptLevels of [1, 2]) assert.equal(compute(base({ style: 'warehouse', width: 112, length: 104, floors: 2, seed, lightSpacing: 6, floorLights: false, cryptLevels }), cat).stats.dark, 0);
});
test('crypt levels: none on a tomb, a note when no stairs fit, and the settings that go with them', () => {
  assert.equal(compute(base({ style: 'tomb', cryptLevels: 3 }), cat).model.crypts.length, 0);
  const r = compute(base({ style: 'village', width: 88, length: 80, floors: 1, cryptLevels: 4 }), cat).model;
  assert.ok(r.crypts.length === 4 || r.warnings.some(w => /crypt levels/.test(w)));
  const h = o => formState(base(o)).hidden;
  assert.ok(h({ style: 'tomb' }).cryptLevelsF); assert.ok(!h({ style: 'cross' }).cryptLevelsF);
  assert.ok(h({ style: 'cross' }).groundFillL); assert.ok(!h({ style: 'cross', cryptLevels: 1 }).groundFillL);
  assert.ok(h({ style: 'pyramid', cryptLevels: 1 }).hiddenChamberC);
});

test('ground floor: under an outside corner cut at 45° the floor stays whole, so there is no hole in the lawn beside it', () => {
  for (const preset of ['Castle', 'White lab']) {
    const { model: m } = compute(base({ preset, fineDetail: 'off' }), cat), A = m.W * m.L;
    const cut = i => m.pal[m.vox[i]]?.shape != null;
    let corners = 0;
    for (let c = 0; c < A; c++) {
      if (!cut(m.floorY * A + c + A)) continue;
      corners++;
      assert.ok(!cut(m.floorY * A + c), `${preset}: the floor is cut at ${c % m.W}, ${(c / m.W) | 0}`);
    }
    assert.ok(corners >= 4, `${preset}: no cut corners to look at`);
  }
});
