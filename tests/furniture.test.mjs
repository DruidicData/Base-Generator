// Furniture along the walls, benches, flowers in boxes, giant flowers and a look for each courtyard (DETAIL-PLAN.md section 32).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems, isSymmetric } from '../docs/js/check.js';
import { randomSettings } from '../docs/js/randomize.js';
import { FLOOR, WALL, DOOR } from '../docs/js/layout.js';
import { FURNITURE, FURNITURE_LOOKS, furnitureFor, furnishedAs } from '../docs/js/furniture.js';
import { DETAIL_BLOCKS, inksFrom, inksOf } from '../docs/js/detail.js';
import { lanternsFor } from '../docs/js/lanterns.js';
import { signsFor } from '../docs/js/hangings.js';
import { suited } from '../docs/js/pieces.js';
import { monumentName } from '../docs/js/monuments.js';
import { designFor as glassFor } from '../docs/js/stained.js';
import { coffin, statue } from '../docs/js/features.js';
import { themeDetails, withDetails } from '../docs/js/themesets.js';
import { changeRooms, roomsForm, turnedName } from '../docs/js/rooms.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const base = (o = {}) => { const S = { ...DEFAULT(), style: 'ring', width: 64, length: 64, rooms: 12, preset: 'Castle', fineDetail: 'tiles', detailLimit: 0, ...o }; S.palette = { ...themes[S.preset] }; return S; };
const cells = ({ model: m }, re) => { const out = []; m.vox.forEach((n, i) => { if (n && re.test(m.pal[n].label || '')) out.push([i % m.W, (i / (m.W * m.L)) | 0, ((i / m.W) | 0) % m.L]); }); return out; };
const ALL = { furniture: 'many', windowBoxes: true, giantFlowers: true, moss: true, benches: true, wear: 'some' };
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

test('furniture: every theme has five or more pieces, and each stays in its blocks', () => {
  for (const t of Object.keys(themes)) { const kit = furnitureFor(t, 'ring', 'Room 1'); assert.ok(new Set(kit).size >= 5, `${t}: ${kit}`); for (const k of kit) assert.ok(FURNITURE[k], k); }
  for (const t of [null, undefined, '']) for (const style of ['ring', 'city', 'castle', 'tomb']) assert.ok(furnitureFor(t, style, 'Room 1').length >= 5, `no theme, ${style}`); // (a plan whose blocks were picked by hand)
  assert.ok(cells(compute({ ...base({ furniture: 'many' }), preset: null }, cat), /^Furniture/).length);
  assert.equal(furnitureFor('White lab', 'ring', 'Server Room')[0], 'rack'); assert.equal(furnitureFor('Castle', 'castle', 'Library')[0], 'books');
  for (const [name, [w, h, at]] of Object.entries(FURNITURE)) {
    const seen = new Set(); let n = 0;
    for (let y = 0.5; y < 16 * h; y++) for (let u = 0.5; u < 16 * w; u++) for (let d = 0.5; d < 16; d++) { const q = at(u, y, d); if (q) { n++; seen.add(`${u >> 4},${y >> 4}`); } }
    assert.ok(n > 300, name); assert.equal(seen.size, w * h, `${name} fills all of its ${w} by ${h} blocks`);
  }
});

test('furniture style: any look in any theme, in its own colours, for desks, chairs and beds too; the theme\'s own to begin with', () => {
  assert.equal(DEFAULT().furnitureLook, 'theme'); assert.deepEqual(furnishedAs({ preset: 'Castle', style: 'tomb', furnitureLook: 'theme' }), ['Castle', 'tomb']); assert.deepEqual(furnishedAs({ preset: 'Castle', style: 'tomb' }), ['Castle', 'tomb']);
  const kits = FURNITURE_LOOKS.map(([look, , theme]) => { assert.ok(themes[theme] || /^(Arcane|Brass)$/.test(theme), theme); const kit = furnitureFor(...furnishedAs({ preset: 'White lab', style: 'tomb', furnitureLook: look }), 'Room 1'); assert.ok(kit.length >= 5); return kit.join(); });
  assert.ok(new Set(kits).size >= 13, 'the looks differ');
  const RE = /^(Furniture|Desk|Chair|Bed)$/, used = (o, re = RE) => { const { model: m } = compute(base({ furniture: 'many', desks: 'rooms', chairs: true, beds: true, ...o }), cat), s = new Set(); m.pal.forEach((p, i) => { if (p?.detail && m.counts[i] && re.test(p.label)) for (const d of p.detail) s.add(d.block.color); }); return s; };
  const sand = DETAIL_BLOCKS.sand.color, steel = DETAIL_BLOCKS['world:sand'].color, silver = DETAIL_BLOCKS['world:gold'].color;
  assert.ok(!used({ preset: 'Tomb world' }).has(sand)); assert.ok(used({ preset: 'Tomb world', furnitureLook: 'desert' }).has(sand) && !used({ preset: 'Tomb world', furnitureLook: 'desert' }).has(silver));
  assert.ok(!used({ preset: 'Desert tomb', furnitureLook: 'world' }).has(sand)); assert.ok(used({ preset: 'Desert tomb' }).has(sand));
  // it stays as picked while the rest follows the theme
  assert.equal(withDetails({ ...base({ detailSet: 'theme', furnitureLook: 'steam' }) }).furnitureLook, 'steam'); assert.ok(steel);
});

test('a tomb world is a dark laboratory: nothing Egyptian in what suits it, a lit capsule for the mummy and a crystal for the ram', () => {
  const T = 'Tomb world', no = /scarab|sphinx|pharaoh|jackal|sarcophagus|idol|obelisk|cat$|ankh|eye|wingsun|lotus|face|skull|glyph|sun$/;
  for (const style of ['ring', 'tomb', 'pyramid', 'necropolis', 'castle']) {
    const l = lanternsFor(T, style), s = signsFor(T, style);
    for (const q of [...l.walls, ...l.hanging, ...s.banners, ...s.ends, glassFor(T, style), ...Array.from({ length: 12 }, (_, n) => suited(T, style, n)), ...Array.from({ length: 5 }, (_, seed) => monumentName({ fineDetail: 'tiles', monument: 'theme', preset: T, style, seed }))]) assert.doesNotMatch(q, no, style);
  }
  for (const v of Object.values(themeDetails({ ...DEFAULT(), preset: T }))) assert.doesNotMatch(String(v), no);
  const inksIn = f => { const s = new Set(); for (let y = 0; y < 64; y++) for (let a = -24; a < 24; a++) for (let b = -40; b < 40; b++) s.add(f(a + 0.5, y, b + 0.5)); return s; };
  for (const lab of [false, true]) {
    const c = inksIn((x, y, t) => coffin(x, y, t, 9, lab)), r = inksIn((x, y, z) => statue(x, y, z, 'gem', 'line', lab));
    assert.equal(c.has('blue'), !lab); assert.ok(c.has('amberlight')); assert.equal(r.has('dark'), !lab); assert.ok(r.has('amberlight') && r.has('body'));
  }
});

test('themes with paints of their own: no desert sandstone or gold in a tomb world, no sandstone in a jungle temple, no spruce in the Nether or the End, no gold or wood in a modern factory', () => {
  assert.deepEqual(['Tomb world', 'Jungle temple', 'Nether fortress', 'End city', 'Modern factory', 'Desert tomb', 'Castle', null].map(inksOf), ['world', 'jungle', 'nether', 'end', 'works', '', '', '']);
  assert.equal(inksFrom('', 'sand'), 'plain:sand'); assert.equal(inksFrom('world', 'sand'), 'world:sand'); assert.equal(inksFrom('nether', 'sand'), 'plain:sand'); assert.equal(inksFrom('world', 'white'), 'white');
  for (const [preset, not] of [['Tomb world', ['sand', 'gold', 'wood', 'copper']], ['Jungle temple', ['sand']], ['Nether fortress', ['wood']], ['End city', ['wood']], ['Modern factory', ['gold', 'wood', 'copper']]]) for (const style of ['ring', 'pyramid', 'castle']) {
    const S = base({ preset, style, width: 72, length: 72, floors: 2, furniture: 'many', desks: 'rooms', chairs: true, beds: true, doors: 'all', lanterns: 'both', banners: 'rooms', chains: true, thinRails: true, centerpiece: 'theme', centerpieceAt: 'rooms', insideTiles: true, fineLadders: true, benches: true }), { model: m } = compute(S, cat);
    // (a room's own colours are its accents, and a block the theme itself is made of may be one of these)
    const own = new Set(Object.values(themes[preset]).map(r => r.id + ':' + r.meta)), bad = not.map(k => DETAIL_BLOCKS[k]).filter(q => q.dye != null || !own.has(q.id + ':' + q.meta)).map(q => q.id + ':' + q.meta + ':' + q.dye);
    m.pal.forEach((p, i) => { if (p?.detail && m.counts[i] && !/ with | in a frame/.test(p.label)) for (const d of p.detail) assert.ok(!bad.includes(d.block.id + ':' + d.block.meta + ':' + (d.block.dye ?? undefined)), `${preset}, ${style}: ${p.label} has ${d.block.label}`); });
  }
});

test('furniture: against walls, on the floor, clear of doors, with room to walk before it', () => {
  for (const preset of ['White lab', 'Castle', 'Desert tomb', 'Steam era']) {
    const some = compute(base({ preset, furniture: 'some' }), cat), many = compute(base({ preset, furniture: 'many' }), cat), { W, L } = many.model, lay = many.plan.lays[0], F = many.model.floorY;
    const T = (x, z) => lay.type[x + z * W], at = (x, y, z) => many.model.vox[x + W * (z + L * y)], list = cells(many, /^Furniture/);
    assert.ok(cells(some, /^Furniture/).length > 20 && list.length > cells(some, /^Furniture/).length, preset);
    const own = new Set(list.map(String));
    for (const [x, y, z] of list) {
      assert.equal(T(x, z), FLOOR);
      assert.ok(D4.some(([a, b]) => T(x + a, z + b) === WALL && at(x - a, y, z - b) === 0), 'a wall behind it and nothing before it');
      assert.ok(y === F + 1 ? at(x, F, z) : own.has(`${x},${y - 1},${z}`), 'it stands on the floor');
      for (const [a, b] of D4) assert.notEqual(T(x + a, z + b), DOOR);
    }
  }
});

test('furniture and plants: all off to begin with; on random bases they bring no new problems and mirrored plans stay mirrored', () => {
  const D = DEFAULT(); assert.deepEqual([D.furniture, D.windowBoxes, D.giantFlowers, D.moss, D.benches], ['off', false, false, false, false]);
  assert.equal(cells(compute(base(), cat), /^(Furniture|Window box|Planter|Hanging garden|Giant flower|Bench|Fallen leaves)/).length, 0);
  let s = 90211, n = 0; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
  while (n < 14) {
    const S = { ...DEFAULT(), ...randomSettings(rand, Object.keys(themes)), fineDetail: 'tiles', detailLimit: 0 };
    if (S.width * S.length > 9000) continue;
    n++; S.palette = { ...themes[S.preset] };
    const list = o => { const r = compute({ ...S, ...o }, cat); return problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }).filter(t => !/tiles, which/.test(t)); };
    const was = list({});
    assert.deepEqual(list(ALL).filter(t => !was.includes(t)), [], `${S.style} ${S.seed}`);
  }
  const r = compute(base({ ...ALL, symmetric: true, yards: 'garden', width: 96, length: 96 }), cat), { W, L } = r.model;
  for (const re of [/^Furniture/, /^Bench/, /^Window box/, /^Giant flower/]) {
    const list = cells(r, re), foot = new Set(list.map(([x, y, z]) => `${x},${y},${z}`)); assert.ok(list.length, String(re));
    if (!/Giant/.test(re)) for (const [x, y, z] of list) assert.ok(foot.has(`${W - 1 - x},${y},${z}`) || foot.has(`${x},${y},${L - 1 - z}`) || foot.has(`${W - 1 - x},${y},${L - 1 - z}`), `${re} at ${x},${y},${z} has a mirror image`);
  }
});

test('flowers and benches: boxes under windows, planters by railings with leaves over the edge, moss in worn stone, none of the boxes in dry themes', () => {
  const r = compute(base({ ...ALL, floors: 3, atrium: 3, width: 80, length: 80, yards: 'garden' }), cat), { W, L, vox, pal } = r.model, at = (x, y, z) => pal[vox[x + W * (z + L * y)]];
  const boxes = cells(r, /^Window box/); assert.ok(boxes.length);
  for (const [x, y, z] of boxes) assert.ok(D4.some(([a, b]) => [0, 1].some(h => (at(x + a, y + h, z + b)?.flags | 0) & 1)), 'a window beside each box');
  assert.ok(cells(r, /^Planter/).length && cells(r, /^Hanging garden/).length && cells(r, /^Bench/).length && cells(r, /^Fallen leaves/).length);
  for (const [x, y, z] of cells(r, /^Hanging garden/)) assert.ok(!at(x, y - 3, z), 'nothing below it');
  const plain = compute(base({ wear: 'many' }), cat), moss = compute(base({ wear: 'many', moss: true }), cat), tiles = q => q.model.pal.reduce((n, p, i) => n + (p?.detail && q.model.counts[i] ? p.detail.length : 0), 0);
  assert.ok(tiles(moss) > tiles(plain), 'moss adds tiles to the worn stone');
  for (const preset of ['Desert tomb', 'Nether fortress', 'End city']) assert.equal(cells(compute(base({ preset, windowBoxes: true }), cat), /^(Window box|Planter|Hanging garden)/).length, 0);
});

test('a look for each courtyard: named by where it lies, changed one at a time from the Rooms tab, and back to the building\'s', () => {
  const S = base({ yards: 'garden', width: 96, length: 96, symmetric: true, fineDetail: 'off' }), go = () => compute(S, cat), looks = r => Object.fromEntries(r.plan.lays[0].yards.map(y => [y.name, y.look]));
  const a = go(); assert.deepEqual(looks(a), { 'North-West': 'garden', 'North-East': 'garden', 'South-West': 'garden', 'South-East': 'garden' });
  assert.ok(changeRooms(S, { do: 'yard', name: 'North-East', value: 'water' }) && changeRooms(S, { do: 'yard', name: 'South-West', value: 'tech' }));
  const b = go(); assert.deepEqual(looks(b), { 'North-West': 'garden', 'North-East': 'water', 'South-West': 'tech', 'South-East': 'garden' });
  assert.ok(!a.model.water.pools && b.model.water.pools > 0, 'only the water court has pools'); assert.ok(isSymmetric(b.plan.lays[0]));
  assert.deepEqual(problems(b.plan.lays, b.model, b.stats, [0, 64, 0], { symmetric: true }), []);
  const f = roomsForm(S, cat, b.plan, b.model.storeys).yards;
  assert.deepEqual(f.list.map(y => y.look), ['', 'water', 'tech', '']); assert.equal(f.looks[0][0], '');
  // on the mod's map, which is turned as the base is placed, the labels turn too
  assert.deepEqual(f.list.map(y => y.label), f.list.map(y => y.name)); assert.equal(turnedName('North-West 2', 2), 'South-East 2'); assert.equal(turnedName('Middle', 1), 'Middle');
  for (const n of ['North', 'East', 'South-West']) assert.equal(new Set([0, 1, 2, 3].map(q => turnedName(n, q))).size, 4);
  // Reassign colours keeps them; the building's look, and anything that isn't a look, clears them
  changeRooms(S, { do: 'recolor', rot: 0 }); assert.equal(Object.keys(S.roomOverrides).length, 2); S.accentShift = 0;
  changeRooms(S, { do: 'yard', name: 'North-East', value: '' }); changeRooms(S, { do: 'yard', name: 'South-West', value: 'nonsense' });
  assert.deepEqual(S.roomOverrides, {});
  assert.deepEqual(Buffer.from(go().model.vox.buffer), Buffer.from(a.model.vox.buffer));
  assert.deepEqual(roomsForm({ ...S, yards: 'off' }, cat, compute({ ...S, yards: 'off' }, cat).plan, []).yards.list, []);
});

test('stairs: nothing stands in the 3 blocks before a flight or past its top, and from both ends you can walk to a doorway or about the room', () => {
  let ends = 0, stood = 0;
  for (const o of [{ preset: 'Neo lab', style: 'city', width: 100, length: 90, rooms: 10, seed: 7 }, { preset: 'Jungle temple', style: 'pyramid', width: 80, length: 80, rooms: 16, floors: 4 }, { preset: 'Castle', style: 'grid', floors: 3, basement: true }, { preset: 'Steam era', style: 'tower', floors: 4, rooms: 5 }]) {
    const { model: m, plan } = compute(base({ floors: 2, atrium: 0, roomH: 7, corrH: 6, hubH: 9, furniture: 'many', potPlants: true, desks: 'rooms', centerpiece: 'theme', centerpieceAt: 'rooms', stairLines: false, ...o }), cat), { W, L } = m;
    const at = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L ? null : m.pal[m.vox[x + W * (z + L * y)]], STANDS = /^(Furniture|Potted plant|Desk|Centrepiece|Planter|Seedling tank)$/;
    stood += cells({ model: m }, STANDS).length;
    for (const [x, y, z] of cells({ model: m }, /./).filter(q => /stairs/i.test(at(...q).id) && !(at(...q).meta & 4))) for (const k of m.storeys.keys()) for (const s of [-1, 1]) {
      const Y = m.storeys[k].y; if (s < 0 ? y !== Y + 1 : y !== Y) continue;      // (its foot is on this floor, or its top is level with it)
      const [dx, dz] = D4[at(x, y, z).meta & 3], l = plan.lays[k], T = (a, b) => a < 0 || b < 0 || a >= W || b >= L ? null : l.type[a + W * b];
      const l0 = l.sid[x + W * z]; if (T(x, z) !== FLOOR) continue;
      for (let n = 1; n <= 3; n++) for (const h of [1, 2]) assert.ok(!STANDS.test(at(x + s * n * dx, Y + h, z + s * n * dz)?.label || ''), `${o.style}: ${at(x + s * n * dx, Y + h, z + s * n * dz)?.label} by the stairs at ${x},${y},${z}`);
      const go = (a, b) => (T(a, b) === FLOOR || T(a, b) === DOOR) && [1, 2].every(h => { const q = at(a, Y + h, b); return !q || q.flags & 1 && !STANDS.test(q.label || ''); }), seen = new Set(), todo = D4.map(([i, j]) => [x + i, z + j]); let out      // (off to the side at a spiral's foot) = false;
      while (todo.length && !out) { const [a, b] = todo.pop(), key = a + W * b; if (seen.has(key) || !go(a, b)) continue; seen.add(key); if (T(a, b) === DOOR) out = true; for (const [i, j] of D4) todo.push([a + i, b + j]); }
      // (a floor of one room, as in the city's buildings, has no doorway upstairs)
      assert.ok(out || seen.size > l.spaces[l0].area / 2, `${o.style}, floor ${k}: a way on from the stairs at ${x},${y},${z}`); ends++;
    }
  }
  assert.ok(ends > 40 && stood > 200, `${ends} ends, ${stood} blocks`);
});
