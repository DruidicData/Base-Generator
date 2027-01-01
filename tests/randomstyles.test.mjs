// Pyramid phase 7: Randomize picks pyramids, tombs and necropolises and the pyramid features for any layout, and the
// problems found on the way (stair halls, mirrored necropolises, satellites that did not fit).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute, randomBase } from '../docs/js/pipeline.js';
import { DEFAULT, RANDOM_TOMBS, RANDOM_WORKS, adoptSettings, presets } from '../docs/js/themes.js';
import { randomSettings } from '../docs/js/randomize.js';
import { PLACED } from '../docs/js/check.js';
import { STYLES, roomsSizable } from '../docs/js/layout.js';
import { roomRows } from '../docs/js/rooms.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const seeded = seed => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; };
const make = o => { const S = adoptSettings({ ...DEFAULT(), ...o }, cat); return { S, ...compute(S, cat) }; };
const NEW = ['pyramid', 'tomb', 'necropolis'];

test('Randomize picks pyramids, tombs and necropolises about as often as each other style; mirrored bases get no tombs', () => {
  const count = opts => { const rand = seeded(5), c = {}; for (let i = 0; i < 6000; i++) { const s = randomSettings(rand, ['White lab'], {}, opts).style; c[s] = (c[s] || 0) + 1; } return c; };
  const c = count({}), mean = 6000 / Object.keys(c).length;
  assert.equal(Object.keys(c).length, 18);
  for (const k of NEW) assert.ok(c[k] > mean * 0.7 && c[k] < mean * 1.4, `${k}: ${c[k]}, an even share is ${Math.round(mean)}`);
  const m = count({ symmetric: true });
  assert.ok(m.pyramid && m.necropolis && !m.tomb, JSON.stringify(m));
});

test('Randomize: pyramid and tomb options vary on their own styles, keep the defaults on others, and locks hold', () => {
  const rand = seeded(11), seen = {}, d = DEFAULT();
  const note = (k, v) => (seen[k] ??= new Set()).add(v);
  for (let i = 0; i < 4000; i++) {
    const r = randomSettings(rand, ['White lab']), pyr = r.style === 'pyramid' || r.style === 'necropolis';
    if (pyr) for (const k of ['pyramidPlan', 'pyramidRooms', 'pyramidFaces', 'pyramidStairs', 'pyramidGallery', 'roofComb', 'hiddenChamber']) note(k, r[k]);
    if (r.style === 'tomb') for (const k of ['tombLevels', 'tombDescent', 'tombEntrance', 'tombAxis', 'tombWell', 'cryptHalls']) note(k, r[k]);
    if (r.style === 'necropolis') { note('avenue', r.avenue); assert.ok(r.width >= 104 && r.length >= 120); }
    if (pyr) assert.ok(r.floors >= 2 && r.floorPlans.length === r.floors - 1);
    if (!pyr && r.style !== 'tomb') for (const k of ['pyramidRooms', 'pyramidStairs', 'pyramidGallery', 'roofComb', 'hiddenChamber', 'tombDetails', 'tombLevels', 'cryptHalls', 'necroSats']) assert.equal(r[k], d[k], `${r.style}: ${k}`);
    if (pyr || r.style === 'tomb') assert.ok(!r.service && !r.overhang && r.massing === 'none' && !r.bartizans && !r.machicolations && r.pyramidRoof === 'off');
  }
  for (const [k, v] of Object.entries(seen)) assert.ok(v.size >= 2, `${k} varies`);
  for (let i = 0; i < 100; i++) {
    const fixed = { style: 'pyramid', pyramidPlan: 'step', pyramidStairs: 'four', cryptLevels: 2, wallNiches: true, floors: 1, preset: 'Neo lab' };
    const r = randomSettings(rand, ['White lab'], fixed, { later: ['Desert tomb'] });
    for (const [k, v] of Object.entries(fixed)) assert.equal(r[k], v, k);
  }
});

test('Randomize: the pyramid features for any layout come up now and then, only where they can stand', () => {
  const rand = seeded(17), n = {}, KEYS = ['corbelCeilings', 'wallNiches', 'taludTablero', 'ridgeLines', 'panelledWall', 'districtCauseway'];
  for (let i = 0; i < 4000; i++) {
    const r = randomSettings(rand, ['White lab']);
    for (const k of KEYS) if (r[k]) n[k] = (n[k] || 0) + 1;
    if (r.obelisks !== 'off') n.obelisks = (n.obelisks || 0) + 1;
    if (r.cryptLevels) n.cryptLevels = (n.cryptLevels || 0) + 1;
    assert.ok(!r.panelledWall || r.perimeterWall);
    assert.equal(r.roofCombs, false, 'roof combs only on temples, which have their own');
    assert.ok(!r.roofComb || STYLES[r.style].pyramid);
    assert.ok(!r.cryptLevels || (r.style !== 'tomb' && !r.hiddenChamber));
    assert.ok(!r.taludTablero || (!r.talus && r.style !== 'castle'));
  }
  for (const k of [...KEYS, 'obelisks', 'cryptLevels']) assert.ok(n[k] > 40 && n[k] < 800, `${k}: ${n[k]} of 4000`);
});

test('Randomize gives a usable pyramid, tomb or necropolis when the style is locked, some in their own themes', () => {
  const themes = new Set();
  for (const style of NEW) for (let i = 0; i < 4; i++) {
    const g = randomBase({ ...DEFAULT(), style, locks: ['style'], palette: { ...presets(cat)['White lab'] } }, cat, seeded(900 + i * 31 + style.length * 977));
    assert.ok(g.S && g.S.style === style, `${style} ${i}: ${g.last.join('; ')}`);
    themes.add(g.S.preset);
  }
  assert.ok(['Desert tomb', 'Tomb world', 'Jungle temple'].some(t => themes.has(t)), [...themes].join());
});

test('Randomize: the factory themes come up on other bases than tombs and pyramids, and change nothing else about any base but the factory parts that suit them', () => {
  const n = {}, one = seeded(29), two = seeded(29);
  for (let i = 0; i < 1500; i++) {
    const a = randomSettings(one, ['White lab', 'Castle'], {}, { later: RANDOM_TOMBS }), b = randomSettings(two, ['White lab', 'Castle'], {}, { later: RANDOM_TOMBS, works: RANDOM_WORKS });
    if (RANDOM_WORKS.includes(b.preset)) { n[b.preset] = (n[b.preset] || 0) + 1; assert.ok(!STYLES[b.style].pyramid && !STYLES[b.style].tomb); assert.ok(!RANDOM_TOMBS.includes(a.preset)); a.preset = b.preset; for (const [k] of PLACED) if (k in b) a[k] = b[k]; }   // (the parts of a factory go by the theme)
    assert.deepEqual(a, b);
  }
  for (const t of RANDOM_WORKS) assert.ok(n[t] > 25 && n[t] < 140, `${t}: ${n[t]} of 1500`);
});

test('tomb stair halls have stairs on every level, whatever the room shape and plan shape', () => {
  for (const roomShape of ['rect', 'round', 'mixed', 'octagon']) for (const tombAxis of ['straight', 'bent', 'cross']) for (const [width, length] of [[64, 56], [80, 72]]) {
    const { model } = make({ style: 'tomb', tombDescent: 'hall', tombLevels: 3, roomShape, tombAxis, width, length, corridor: 5, seed: 7 });
    assert.deepEqual(model.ladders, [], `${roomShape} ${tombAxis} ${width}x${length}: ${model.warnings.join('; ')}`);
  }
});

test('a mirrored necropolis is the same left and right: round rooms, doorways and the mortuary temple', () => {
  for (const roomShape of ['rect', 'round', 'mixed']) for (const door of [3, 4, 5]) for (const seed of [3, 24329, 9773]) {
    const l = make({ style: 'necropolis', symmetric: true, floors: 2, width: 128, length: 144, roomShape, door, seed, necroSats: 1, lightSpacing: 5 }).plan.lays[0];
    let off = 0;
    for (let z = 0; z < l.L; z++) for (let x = 0; x < l.W; x++) if (l.type[x + z * l.W] !== l.type[l.W - 1 - x + z * l.W]) off++;
    assert.equal(off, 0, `${roomShape}, doorway ${door}, seed ${seed}`);
  }
});

test('satellite pyramids are built smaller, down to 9 across, where the full size does not fit', () => {
  const sizes = new Set();
  for (const pyramidPlan of ['step', 'temple']) for (const [width, length, floors] of [[104, 120, 2], [128, 144, 4], [144, 144, 2]]) {
    const { plan } = make({ style: 'necropolis', pyramidPlan, pyramidStairs: 'front', terraceDepth: 6, floors, storeyH: 7, width, length, necroSats: 2, seed: 5 });
    const sats = plan.lays[0].spaces.filter(s => s.satellite && s.area);
    assert.equal(sats.length, 2, `${pyramidPlan} ${width}x${length}, ${floors} floors`);
    for (const s of sats) { const w = s.box.x1 - s.box.x0 + 1; assert.ok(w >= 9); sizes.add(w); }
    assert.equal(new Set(sats.map(s => s.box.x1 - s.box.x0)).size <= 1, true, 'all of one plan the same size');
  }
  assert.ok(sizes.size >= 2, [...sizes].join());
});

test('stairs up each side: a talus along the wall ends in a full block at the passage under the stair', () => {
  for (const [pyramidPlan, pyramidRooms, length, seed] of [['step', 'cross', 56, 99192], ['step', 'grid', 64, 65294], ['temple', 'grid', 64, 99254]]) {
    const { model } = make({ style: 'pyramid', pyramidPlan, pyramidRooms, pyramidStairs: 'four', talus: true, floors: 2, length, seed });
    assert.equal(model.seams.length, 0, `${pyramidPlan} ${pyramidRooms} ${seed}: ${JSON.stringify(model.seams[0])}`);
  }
});

test('the Rooms list offers no room sizes on pyramids, tombs and necropolises, which keep their own', () => {
  for (const style of [...NEW, 'cross', 'town']) {
    const { S, plan } = make({ style, floors: 2, width: 104, length: 120 }), on = !NEW.includes(style);
    const list = roomRows(S, { ...plan, accs: plan.accs || [] }).flatMap(f => f.rooms);
    assert.equal(roomsSizable(S), on, style);
    assert.equal(list.some(r => r.sizable), on, style);
    if (!on) assert.ok(!list.some(r => r.building), `${style}: no building sizes`);
  }
});

test('machine pads in L-shaped rooms keep the walkway clear of the inner corner', () => {
  let pads = 0;
  for (const seed of [66089, 5, 77]) for (const pyramidRooms of ['cross', 'chambers']) for (const progress of ['LV', 'EV', 'ZPM']) {
    const { model: m, plan } = make({ style: 'pyramid', pyramidPlan: 'true', pyramidRooms, floors: 1, width: 144, length: 144, rooms: 6, door: 3, seed, floorStyle: 'pads', padSize: 'auto', progress });
    const l = plan.lays[0];
    for (const p of m.pads) {
      if (l.spaces[p.space].round) continue;
      for (let z = p.z - 3; z < p.z + p.l + 3; z++) for (let x = p.x - 3; x < p.x + p.w + 3; x++) assert.equal(l.type[x + z * l.W], 1, `${pyramidRooms} ${seed} ${progress}: pad at ${p.x},${p.z}, wall at ${x},${z}`);
      pads++;
    }
  }
  assert.ok(pads > 20, `${pads} pads`);
});
