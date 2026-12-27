// Patterns (DETAIL-PLAN.md section 31): drawings of your own, patterns on ceilings and along the outside, their colours,
// and the two uneven gradient blends.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, PLAN_KEYS, adoptSettings, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { randomSettings } from '../docs/js/randomize.js';
import { FLOOR, WALL } from '../docs/js/layout.js';
import { INKS, DRAWN, DRAWINGS, drawingKey, drawingText, drawingPixels, drawingGrid, fromGrid, isDrawing, inkLetter } from '../docs/js/drawing.js';
import { DETAIL_BLOCKS, plainTint } from '../docs/js/detail.js';
import { form, setSetting } from '../docs/js/settings.js';
import { shareCode, readShare } from '../docs/js/codec.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const make = (o = {}) => { const S = { ...DEFAULT(), style: 'ring', width: 64, length: 64, rooms: 10, roomH: 7, hubH: 7, corrH: 7, preset: 'White lab', fineDetail: 'tiles', detailLimit: 0, ...o }; S.palette = { ...presets(cat)[S.preset] }; return compute(S, cat); };
const cells = ({ model: m }, re) => { const out = []; for (let i = 0; i < m.vox.length; i++) { const p = m.pal[m.vox[i]]; if (p && re.test(p.label || '')) out.push([i % m.W, (i / (m.W * m.L)) | 0, ((i / m.W) | 0) % m.L, p]); } return out; };
const volume = (p, y0 = 0, y1 = 16) => p.detail.reduce((n, { box: b }) => n + (b[3] - b[0]) * Math.max(0, Math.min(b[4], y1) - Math.max(b[1], y0)) * (b[5] - b[2]), 0);
// a drawing with every ink, the same on both halves
const all = drawingText(Array.from({ length: 256 }, (_, i) => { const x = i & 15, y = i >> 4; return (Math.min(x, 15 - x) + 8 * (y >> 1)) % 32; }));
const same = (a, b) => a.id === b.id && (a.meta | 0) === (b.meta | 0) && (a.color || '') === (b.color || '');

test('your own pattern: its code holds every ink, a short code still reads, and anything else gives the first drawing', () => {
  let s = 99; const rand = n => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) % n;
  for (let n = 0; n < 200; n++) {
    const px = Array.from({ length: 256 }, () => rand(65536) % (n % 2 ? 32 : 3)), t = drawingText(px);
    assert.equal(t.length, n % 2 ? 215 : 86); assert.ok(isDrawing(t));
    assert.deepEqual(drawingPixels(t), px);
    assert.equal(fromGrid(drawingGrid(t)), t);
  }
  for (const bad of ['', 'abc', 'x'.repeat(85), '|'.repeat(86), undefined]) assert.ok(!isDrawing(bad) && new Set(drawingPixels(bad)).size === 3);
  assert.equal(INKS.length, 32);
  assert.equal(new Set(INKS.map(q => q.name)).size, 32);
  for (let k = 3; k < 32; k++) { const b = DETAIL_BLOCKS[`ink${k}`]; assert.equal(b.color, INKS[k].color); assert.equal(!!(b.flags & 8), INKS[k].glow, INKS[k].name); }
});

test('your own pattern: the mod gets the grid and its inks with the setting, and can give it back as a grid', () => {
  const S = { ...DEFAULT(), fineDetail: 'tiles', ceilingPattern: 'own', ceilingPatternDrawing: all };
  const item = (k = 'ceilingPatternDrawing') => form(S).panels.flatMap(p => p.groups).flatMap(g => g.items).find(i => i.key === k);
  assert.equal(item().drawing, drawingGrid(all)); assert.equal(item().hidden, false);
  assert.equal(item().inks.map(q => q.ink).join(''), Array.from({ length: 32 }, (_, k) => inkLetter(k)).join(''));
  const g = '0'.repeat(255) + 'V';
  assert.ok(setSetting(S, 'ceilingPatternDrawing', g));
  assert.ok(isDrawing(S.ceilingPatternDrawing)); assert.equal(item().drawing, g);
  // (each detail's grid shows with its own choice only, and drawing on one leaves the others)
  for (const k of DRAWN) { assert.equal(item(drawingKey(k)).hidden, k !== 'ceilingPattern', k); if (k !== 'ceilingPattern') assert.equal(S[drawingKey(k)], ''); }
  S.ceilingPattern = 'off'; assert.ok(item().hidden);
});

const where = { floorBorder: /a floor border/, medallions: /medallion/, wallPanels: /panel/, bandPattern: /a tech band/, ceilingPattern: /a ceiling pattern/, outsidePattern: /a frieze/ };
test('your own pattern: every colour of it is in the floor border, the medallions, the panels, the bands, the ceiling and the outside', () => {
  for (const [key, re] of Object.entries(where)) {
    const list = cells(make({ [key]: 'own', [drawingKey(key)]: all, wallAmount: 'all' }), re), blocks = list.flatMap(q => q[3].detail.map(d => d.block));
    assert.ok(list.length > 8, `${key}: ${list.length}`);
    // (a medallion or a panel draws it larger or cuts some of it off)
    const got = INKS.filter((q, k) => k > 2 && blocks.some(b => same(b, DETAIL_BLOCKS[`ink${k}`]))).length;
    assert.ok(got >= (key === 'wallPanels' ? 20 : 29), `${key}: ${got} colours`);
  }
});

test('your own patterns: each detail shows its own drawing and no other', () => {
  // one plain colour for each detail
  const inks = Object.fromEntries(DRAWN.map((k, n) => [k, 4 + n])), S = { wallAmount: 'all', roomH: 12, hubH: 12, corrH: 12 };
  for (const k of DRAWN) Object.assign(S, { [k]: 'own', [drawingKey(k)]: drawingText(Array(256).fill(inks[k])) });
  const r = make(S);
  for (const [key, re] of Object.entries(where)) {
    const blocks = cells(r, re).filter(q => key !== 'wallPanels' || !/medallion/.test(q[3].label)).flatMap(q => q[3].detail.map(d => d.block)), has = k => blocks.some(b => same(b, DETAIL_BLOCKS[`ink${inks[k]}`]));
    assert.ok(has(key), key);
    for (const o of DRAWN) if (o !== key) assert.ok(!has(o), `${key} shows the drawing of ${o}`);
  }
});

test('your own patterns: a plan from when all details shared one drawing opens with it in all of them, from its link too', async () => {
  const own = Object.fromEntries(DRAWN.map(k => [k, 'own'])), old = { ...DEFAULT(), ...own, width: 48, length: 48, fineDetail: 'tiles', ownPattern: all };
  for (const k of DRAWINGS) delete old[k];
  const S = adoptSettings(await readShare(await shareCode(old)), cat);
  assert.ok(!('ownPattern' in S)); for (const k of DRAWINGS) assert.equal(S[k], all, k);
  assert.ok(PLAN_KEYS().includes('ownPattern'), 'an old plan is not taken for one of a newer planner');
  // (a new link keeps them apart, and emptying one does not bring the old drawing back)
  S.medallionsDrawing = ''; const back = adoptSettings(await readShare(await shareCode(S)), cat);
  assert.equal(back.medallionsDrawing, ''); assert.equal(back.floorBorderDrawing, all);
  // (one with nothing drawn yet starts with the first drawing, as before)
  assert.ok(DRAWINGS.every(k => adoptSettings({ ...own, ownPattern: '' }, cat)[k] === ''));
});

test('ceiling patterns: in the ceilings of rooms only, open below, closed above, mirrored, and off at first', () => {
  assert.equal(DEFAULT().ceilingPattern, 'off');
  for (const ceilingPattern of ['coffers', 'lines', 'circuit', 'own']) {
    for (const floors of [1, 2]) {
    const r = make({ ceilingPattern, symmetric: true, floors, height: 6 }), m = r.model, { W, L } = m, list = cells(r, /a ceiling pattern/), at = new Set(list.map(q => q.slice(0, 3).join()));
    assert.ok(list.length > 200, `${ceilingPattern}: ${list.length}`);
    for (const [x, y, z, p] of list) {
      const k = m.storeys.findLastIndex(s => s.y < y - 2), lay = r.plan.lays[k], i = x + z * W;
      assert.equal(lay.type[i], FLOOR); assert.notEqual(lay.spaces[lay.sid[i]].kind, 'corridor');
      assert.equal(m.vox[i + W * L * (y - 1)], 0, 'open below');
      assert.equal(volume(p, 3), 256 * 13, 'whole above the pattern');
      if (floors < 2) assert.ok(at.has(`${W - 1 - x},${y},${z}`) && at.has(`${x},${y},${L - 1 - z}`), 'mirrored');   // (the stairs are not)
    }
    }
  }
});

test('patterns along the outside: one row, on outer walls only, level with them, mirrored, and taking the place of the lines over the windows', () => {
  assert.equal(DEFAULT().outsidePattern, 'off');
  for (const outsidePattern of ['circuit', 'plates', 'hatch', 'chevrons', 'gauge', 'loading', 'knot', 'key', 'own']) for (const wallAmount of ['some', 'all']) {
    const r = make({ outsidePattern, symmetric: true, wallAmount, roomH: 12, hubH: 12, corrH: 12 }), m = r.model, { W, L } = m, lay = r.plan.lays[0], list = cells(r, /a frieze/), at = new Set(list.map(q => q.slice(0, 3).join()));
    assert.ok(list.length > 40, `${outsidePattern}: ${list.length}`);
    assert.equal(new Set(list.map(q => q[1])).size, 1);
    for (const [x, y, z, p] of list) {
      assert.equal(lay.type[x + z * W], WALL);
      assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const c = x + a, d = z + b; return c < 0 || d < 0 || c >= W || d >= L || !m.vox[c + W * (d + L * y)]; }), 'on the outside');
      assert.equal(volume(p), 4096, 'level with the wall');
      assert.ok(at.has(`${W - 1 - x},${y},${z}`) && at.has(`${x},${y},${L - 1 - z}`), 'mirrored');
    }
  }
});

test('colour of the patterns: the plates and strands take it, and the lines that glow keep their room\'s', () => {
  const o = { floorBorder: 'lines', bandPattern: 'knot', ceilingPattern: 'coffers', outsidePattern: 'plates', medallions: '1', roomH: 12, hubH: 12, corrH: 12 };
  for (const k of ['black', 'red', 'blue']) {
    const list = cells(make({ ...o, patternTint: k }), /a floor border|a tech band|a ceiling pattern|a frieze|medallion/), has = q => q[3].detail.some(d => same(d.block, plainTint(k)));
    for (const re of [/a floor border/, /a tech band/, /a ceiling pattern/, /a frieze/, /medallion/]) assert.ok(list.some(q => re.test(q[3].label) && has(q)), `${k} ${re}`);
    assert.ok(!cells(make(o), /a floor border/).some(has));
  }
  const lit = r => new Set(cells(r, /a frieze/).flatMap(q => q[3].detail.filter(d => d.block.light > 0 || d.block.flags & 8).map(d => `${d.block.id}:${d.block.meta}:${d.block.color}`)));
  assert.deepEqual(lit(make({ ...o, patternTint: 'red' })), lit(make(o)));
});

test('gradient blends: waves and patches use every step, change only blocks, and stay mirrored', () => {
  const alike = (a, b) => a.id === b.id && (a.meta | 0) === (b.meta | 0);
  const pal = presets(cat)['White lab'], steps = [pal.wall, pal.pillar, pal.base, pal.floor].filter((q, i, a) => q && a.findIndex(w => alike(w, q)) === i);
  assert.ok(steps.length > 2);
  const run = blend => make({ symmetric: true, fineDetail: 'off', roomH: 12, corrH: 12, hubH: 12, gradients: { wall: { steps, dir: 'storey', blend } } }).model, bands = run('bands');
  for (const blend of ['waves', 'patches']) {
    const m = run(blend), { W, L } = m, on = i => steps.findIndex(q => m.pal[m.vox[i]] && alike(q, m.pal[m.vox[i]]));
    let moved = 0; const seen = new Set();
    for (let i = 0; i < m.vox.length; i++) {
      assert.equal(!m.vox[i], !bands.vox[i]);
      const x = i % W, a = m.pal[m.vox[i]], b = m.pal[m.vox[i - x + W - 1 - x]];
      if (on(i) >= 0 && b && alike(bands.pal[bands.vox[i]], bands.pal[bands.vox[i - x + W - 1 - x]])) assert.ok(alike(a, b), `${blend} at ${i}`);
      if (on(i) >= 0) { seen.add(on(i)); const c = bands.pal[bands.vox[i]]; if (!alike(a, c)) moved++; }
    }
    assert.equal(seen.size, steps.length); assert.ok(moved > 100, `${blend}: ${moved}`);
    assert.deepEqual(run(blend).vox, m.vox, 'the same each time');
  }
});

test('patterns: random bases with all of it on have no problem they did not have without', () => {
  let s = 2512; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296, names = Object.keys(presets(cat)), pick = (a, n) => a[n % a.length];
  for (let n = 0; n < 16; n++) {
    const S = { ...DEFAULT(), ...randomSettings(rand, names), fineDetail: 'tiles', detailLimit: 0 };
    if (S.width * S.length > 11000) continue;
    S.palette = { ...presets(cat)[S.preset] };
    const list = o => { const r = compute({ ...S, ...o }, cat); return problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }); };
    const was = list({});
    assert.deepEqual(list({ ...Object.fromEntries(DRAWINGS.map(k => [k, all])), ceilingPattern: pick(['coffers', 'lines', 'circuit', 'own'], n), outsidePattern: pick(['knot', 'loading', 'own'], n), bandPattern: pick(['loading', 'own', 'knot'], n), floorBorder: 'own', medallions: 'own', wallPanels: 'own', patternTint: pick(['own', 'red', 'black'], n) }).filter(q => !was.includes(q) && !/tiles, which may slow/.test(q)), [], `${S.style} ${S.seed}`);
  }
});
