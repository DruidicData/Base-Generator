// The parts of a factory for every layout (docs/js/factoryparts.js, yardworks.js, surrounds.js, roofsign.js): walkways, raised roofs, chimneys, piers,
// yard pieces, what runs round the plot and the roof sign.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute, randomBase } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems, isMirrored } from '../docs/js/check.js';
import { floorLays } from '../docs/js/plans.js';
import { randomSettings } from '../docs/js/randomize.js';
import { formState } from '../docs/js/settings.js';
import { DOOR, FLOOR, GROUND, OUT } from '../docs/js/layout.js';
import { YARD_PIECES, ringAt } from '../docs/js/yardworks.js';
import { arcAt, pylonsOn } from '../docs/js/surrounds.js';
import { signSize, signText } from '../docs/js/roofsign.js';
import { darkRoof } from './ratchet-metrics.mjs';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const base = (o = {}) => { const S = { ...DEFAULT(), width: 72, length: 80, rooms: 8, preset: 'Industrial', ...o }; S.palette = { ...themes[S.preset] }; return S; };
const pick = (r, a) => a[Math.floor(r() * a.length)], int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const PARTS = { walkways: ['off', 'one', 'few'], raisedRoofs: ['off', 'theme', 'gable', 'sawtooth', 'monitor', 'barrel'], roofChimneys: ['0', '1', '2', '3', '4'], wallPiers: ['off', 'buttress', 'fins'], yardPieces: ['off', ...YARD_PIECES], surround: ['off', 'pylons', 'railway', 'canal'], roofSign: ['off', 'white', 'lit'] };
const OFF = Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, v[0]]));
const some = (r, n) => base({ style: ['cross', 'ring', 'spine', 'grid', 'pavilion', 'village', 'town', 'suburb', 'city', 'warehouse', 'industrial', 'factory'][n % 12], width: int(r, 52, 92), length: int(r, 52, 92), rooms: int(r, 5, 12), floors: 1 + n % 3, seed: int(r, 1, 99999), mirror: n % 5 === 1, fineDetail: n % 4 ? 'tiles' : 'off',
  preset: pick(r, ['Industrial', 'Brick foundry', 'White lab', 'Castle', 'Modern factory']), signText: pick(r, ['', 'Works', 'A']), ...Object.fromEntries(Object.entries(PARTS).map(([k, v]) => [k, pick(r, v)])) });
const at = (m, x, y, z) => m.vox[x + m.W * (z + m.L * y)];
const label = (m, x, y, z) => m.pal[at(m, x, y, z)]?.label || '';

test('factory parts: random bases of every layout with them pass every in-app check their plain twins pass, mirrored and lit as before', () => {
  const r = seeded(21), dry = w => w.replace(/\d+/g, '');
  for (let n = 0; n < 24; n++) {
    const S = some(r, n), T = { ...S, ...OFF }, what = JSON.stringify([S.style, S.seed, S.width, S.length, S.floors, ...Object.keys(PARTS).map(k => S[k])]);
    const run = Q => { const { plan, model, stats } = compute(Q, cat); return { plan, model, list: problems(plan.lays, model, stats, [0, 64, 0], Q).filter(w => !/left out/.test(w)) }; };
    const a = run(S), b = run(T), had = new Set(b.list.map(dry));
    assert.deepEqual(a.list.filter(w => !had.has(dry(w))), [], what);
    assert.deepEqual(a.model.seams, [], `${what}: no open ends on slopes`);
    assert.ok(darkRoof(a.plan.lays, a.model) <= darkRoof(b.plan.lays, b.model), `${what}: no dark spot on a roof`);
    if (S.mirror) for (const x of a.model.sym || []) a.plan.lays.forEach((l, k) => { if (isMirrored(b.plan.lays[k], b.model.sym[0])) assert.ok(isMirrored(l, x), `${what}: floor ${k + 1} still mirrored`); });
  }
});

test('factory parts: with all of them off a base is built block for block as before', () => {
  for (const o of [{}, { style: 'town', floors: 2 }, { style: 'factory', floors: 2 }]) {
    const S = base(o), T = { ...S, ...OFF }; for (const k of Object.keys(PARTS)) { assert.equal(S[k], PARTS[k][0], k); delete S[k]; }
    const a = compute(S, cat).model, b = compute(T, cat).model;
    assert.deepEqual([a.W, a.L, a.H], [b.W, b.L, b.H]); assert.ok(a.vox.every((v, i) => v === b.vox[i]));
  }
});

test('factory parts: walkways join two walls on the floors above the ground, 3 wide with a doorway at each end, over open ground; two houses joined by a bridge get none', () => {
  let made = 0;
  for (const [i, style] of ['ring', 'grid', 'pavilion', 'town', 'city', 'industrial'].entries()) for (const seed of [11, 12, 13]) {
    const S = base({ style, seed, width: 80, length: 88, floors: 2 + i % 2, walkways: 'few' }), { lays } = floorLays(S);
    assert.ok(!lays[0].spaces.some(s => s.walkway), 'none on the ground');
    lays.forEach((l, k) => { if (k && l === lays[k - 1]) return; for (const s of l.spaces.filter(s => s.walkway)) {
      made++; const { x0, z0, x1, z1 } = s.box, ew = s.ew, joins = l.doors.filter(d => d.b === s.id);
      assert.equal(ew ? z1 - z0 : x1 - x0, 2); assert.equal(joins.length, 2);
      for (const d of joins) for (const [x, z] of d.cells) assert.equal(l.type[x + l.W * z], DOOR);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { assert.equal(l.type[x + l.W * z], FLOOR); assert.notEqual(lays[0].type[x + l.W * z], FLOOR); }
      const pair = joins.map(d => d.a).sort().join(); assert.ok(!l.spaces.some(b => b.bridge && !b.walkway && l.doors.filter(d => d.a === b.id || d.b === b.id).map(d => d.a === b.id ? d.b : d.a).sort().join() === pair));
    } });
    const one = floorLays({ ...S, walkways: 'one' }).lays; assert.ok((one.walkways || 0) <= (lays.walkways || 0));
  }
  assert.ok(made > 12, `${made} walkways`);
  const S = base({ style: 'ring', width: 96, length: 96, floors: 3, atrium: 3, walkways: 'one' }), a = floorLays({ ...S, walkways: 'off' }).lays, b = floorLays(S).lays;
  assert.ok(b.walkways > 0 && !a.walkways, 'an atrium is crossed or a court');
});

test('factory parts: a walkway never costs a house its stairs', () => {
  const S = base({ style: 'town', width: 71, length: 61, rooms: 6, seed: 25606, basement: true, floors: 2, mirror: true, walkways: 'one', massing: 'random', stairTowers: '2', perimeterWall: true, preset: 'Tomb world' }), { model } = compute(S, cat);
  assert.ok(!model.ladders.some(k => k >= 0)); assert.ok(model.warnings.some(w => /walkways were left out: one of their doors/.test(w)));
});

test('factory parts: raised roofs stand over the core and the largest rooms, chimneys on a roof beside them, piers on the walls', () => {
  const S = base({ style: 'cross', width: 96, length: 96, rooms: 5 }), plain = compute(S, cat).model, high = (m, f) => { let n = 0; for (let y = m.H - 1; y > f; y--) for (let i = 0; i < m.W * m.L; i++) if (m.vox[i + m.W * m.L * y]) n++; return n; }, roof = plain.floorY + S.hubH + 3;
  for (const raisedRoofs of PARTS.raisedRoofs.slice(1)) assert.ok(high(compute({ ...S, raisedRoofs }, cat).model, roof) > 150, raisedRoofs);
  let last = 0; for (const roofChimneys of ['1', '2', '4']) { const n = high(compute({ ...S, roofChimneys }, cat).model, roof); assert.ok(n > last, `${roofChimneys} chimneys`); last = n; }
  for (const wallPiers of ['buttress', 'fins']) { const m = compute({ ...S, wallPiers }, cat).model; assert.ok(m.W > plain.W && m.L > plain.L, `${wallPiers}: the plot grows for them`); assert.ok(!m.warnings.some(w => /piers were left out/.test(w))); }
});

test('factory parts: the yard pieces stand on a paved yard of their own beside the building, and in the yards of an industrial zone', () => {
  for (const yardPieces of YARD_PIECES) {
    const S = base({ width: 64, length: 64, yardPieces }), { plan, model: m } = compute(S, cat), l = plan.lays[0], F = m.floorY; let on = 0;
    assert.ok(m.W * m.L > 64 * 64, 'the plot grows');
    for (let i = 0; i < m.W * m.L; i++) if (l.ground?.[i] === GROUND.WORKS) { assert.equal(l.type[i], OUT); if (m.vox[i + m.W * m.L * (F + 2)] || m.vox[i + m.W * m.L * (F + 8)]) on++; }
    assert.ok(on > 8, `${yardPieces}: ${on}`);
  }
  const S = base({ style: 'industrial', width: 112, length: 112 }), n = m => m.vox.reduce((a, v) => a + !!v, 0), a = compute(S, cat).model, b = compute({ ...S, yardPieces: 'tanks' }, cat).model;
  assert.equal(b.W, a.W); assert.ok(n(b) > n(a) + 60);
});

test('factory parts: arc pylons, an ore railway or a coolant canal run round the plot, open at every way in, and grow it; not with a perimeter wall', () => {
  for (const [n, surround] of ['pylons', 'railway', 'canal'].entries()) for (const fineDetail of ['tiles', 'off']) {
    const S = base({ fineDetail, surround, preset: n % 2 ? 'Industrial' : 'White lab' }), plain = compute({ ...S, surround: 'off' }, cat).model, { plan, model: m } = compute(S, cat), F = m.floorY, c = plan.lays.surround, seen = {};
    assert.ok(m.W >= plain.W + 10 && m.L >= plain.L + 10, surround);
    for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) for (let y = 0; y < m.H; y++) { const l = label(m, x, y, z); if (l && ringAt(c, m.W, m.L, x, z)) { seen[l] = (seen[l] | 0) + 1; if (y > F) seen.up = (seen.up | 0) + 1; } }
    assert.ok(seen.up > 60, `${surround}: ${seen.up}`);
    if (surround === 'canal') assert.ok(seen.Water > 200, `${seen.Water} water`);
    if (fineDetail === 'tiles') assert.ok(seen[{ pylons: 'Arc', railway: 'Rail', canal: 'Coolant fall' }[surround]] > 5, surround);
    for (const e of plan.lays[0].entrances) for (const [x, z] of e.cells) { const [dx, dz] = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] }[e.side]; for (let d = 1, a = x + dx, b = z + dz; a >= 0 && b >= 0 && a < m.W && b < m.L; d++, a += dx, b += dz) { for (const h of [F + 1, F + 2]) assert.ok(!at(m, a, h, b), `${surround}: the way in is clear, ${d} out`); if (ringAt(c, m.W, m.L, a, b)) assert.ok(at(m, a, F, b), `${surround}: and has a floor`); } }
  }
  const S = base({ surround: 'canal', perimeterWall: true }), a = compute(S, cat).model, b = compute({ ...S, surround: 'off' }, cat).model; assert.deepEqual([a.W, a.L], [b.W, b.L]);
});

test('factory parts: the canal is held in on every side and below, and the pylons and their arcs are alike from both ends of a side', () => {
  for (const o of [{ seed: 5 }, { style: 'village', seed: 8, width: 96, length: 80 }, { symmetric: true, floors: 2 }, { style: 'pavilion', lights: 'none', seed: 3 }]) {
    const m = compute(base({ surround: 'canal', ...o }), cat).model; let wet = 0;
    for (let y = 0; y < m.H; y++) for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) if (label(m, x, y, z) === 'Water') { wet++; for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) { assert.ok(x + a >= 0 && x + a < m.W && z + c >= 0 && z + c < m.L && y + b >= 0 && at(m, x + a, y + b, z + c), `${JSON.stringify(o)}: ${[x, y, z]}`); } }
    assert.ok(wet > 200);
  }
  for (const n of [40, 61, 88, 131]) { const lo = Math.ceil(n / 2) - 3, gates = [[lo, n - 1 - lo]], p = pylonsOn(n, gates); assert.deepEqual(p.map(t => n - 1 - t).reverse(), p); assert.ok(p.every(t => t < lo - 1 || t > n - lo)); }
  for (const n of [9, 14, 15.5]) for (let s = 0; s <= n; s += 0.5) assert.deepEqual(arcAt(s, n), arcAt(n - s, n));
});

test('factory parts: the roof sign spells the base\'s name on the edge of a roof, in smaller letters where a long name needs it', () => {
  assert.equal(signText({}), 'HOME BASE'); assert.equal(signSize({ signText: 'IRON WORKS' }, 200).high, 5); assert.equal(signSize({ signText: 'IRON WORKS' }, 5), null);
  const short = signSize({ signText: 'IRON WORKS' }, 26); assert.ok(short.high < 5 && short.wide <= 26);
  for (const roofSign of ['white', 'lit']) {
    const S = base({ style: 'factory', width: 64, length: 88, preset: 'Modern factory', fineDetail: 'tiles', signText: 'Works', roofSign }), m = compute(S, cat).model, cells = [];
    for (let y = 0; y < m.H; y++) for (let z = 0; z < m.L; z++) for (let x = 0; x < m.W; x++) if (label(m, x, y, z) === 'Roof sign') cells.push([x, y, z]);
    assert.ok(cells.length > 10, `${roofSign}: ${cells.length}`); const y0 = Math.min(...cells.map(c => c[1]));
    assert.ok(cells.some(([x, y, z]) => y === y0 && at(m, x, y - 1, z)), 'it stands on the roof');
  }
});

test('factory parts: Randomize drops a part that finds no place and keeps the base, but not one that is locked', () => {
  let on = 0;
  for (let i = 0; i < 16; i++) { const { S, result } = randomBase(base({ fineDetail: 'tiles', detailSet: 'theme' }), cat, seeded(300 + i)); assert.ok(S && !result.model.warnings.some(w => /^The (walkways|raised roofs|chimneys|outside piers|yard pieces|roof sign) (was|were) left out|^What runs round/.test(w)), `${i}`); for (const k of Object.keys(PARTS)) on += S[k] !== OFF[k]; }
  assert.ok(on > 2, `${on} parts`);
  const long = 'THE LONGEST NAME ANYONE EVER GAVE A BASE', { S, tried } = randomBase(base({ fineDetail: 'tiles', roofSign: 'lit', signText: long, style: 'cross', width: 56, length: 56, locks: ['roofSign', 'style', 'width', 'length'] }), cat, seeded(4));
  assert.equal(S.roofSign, 'lit'); assert.ok(tried < 10);
});

test('factory parts: a setting shows only where it does something, and Randomize gives them to the themes and layouts they suit', () => {
  const hid = o => formState(base({ fineDetail: 'tiles', ...o })).hidden;
  for (const [o, gone] of [[{ floors: 2 }, []], [{ floors: 1 }, ['walkwaysF']], [{ style: 'factory', floors: 2 }, ['walkwaysF', 'raisedRoofsF', 'roofChimneysF', 'wallPiersF']], [{ style: 'castle', floors: 2 }, ['walkwaysF', 'raisedRoofsF', 'roofChimneysF', 'wallPiersF', 'yardPiecesF', 'surroundF']], [{ style: 'town', floors: 2 }, ['yardPiecesF']], [{ floors: 2, perimeterWall: true }, ['surroundF']], [{ floors: 2, fineDetail: 'off' }, ['roofSignF']]])
    for (const k of Object.keys(PARTS)) assert.equal(!!hid(o)[k + 'F'], gone.includes(k + 'F'), `${JSON.stringify(o)}: ${k}`);
  assert.ok(!hid({ buildingSign: 'off', roofSign: 'white' }).signTextF && hid({ buildingSign: 'off', roofSign: 'off' }).signTextF);
  const r = seeded(9), seen = Object.fromEntries(Object.keys(PARTS).map(k => [k, new Set()]));
  for (let i = 0; i < 3000; i++) { const S = randomSettings(r, ['White lab', 'Industrial', 'Brick foundry', 'Castle'], {}, { details: true }); for (const k of Object.keys(PARTS)) { assert.ok(PARTS[k].includes(S[k]), `${k}: ${S[k]}`); seen[k].add(S[k]); if (S.style === 'castle' || S.style === 'pyramid' || S.style === 'tomb') assert.equal(S[k], OFF[k], `${S.style}: ${k}`); } }
  for (const k of Object.keys(PARTS)) assert.equal(seen[k].size, PARTS[k].length, k);
});
