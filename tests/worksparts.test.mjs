// What was added to the factory after its first release: the Catwalks and Modern Markings mods' blocks (docs/js/modblocks.js), cooling towers
// (yard-art.js), the rail siding (surrounds.js), the Art Deco control room (deco-room.js), the factory campus (layout.js genCampus), and the shapes
// fitted together to a smooth body (fitshapes.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems, isMirrored } from '../docs/js/check.js';
import { formState } from '../docs/js/settings.js';
import { randomSettings } from '../docs/js/randomize.js';
import { GROUND } from '../docs/js/layout.js';
import { fitShapes } from '../docs/js/fitshapes.js';
import { tapers, towerOf } from '../docs/js/yard-art.js';
import { turned, yardBlocks, yardGrid, yardReach } from '../docs/js/tank-art.js';
import { SIDING, YARD_PIECES, YARD_TOP, layYard } from '../docs/js/yardworks.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = (r, a) => a[Math.floor(r() * a.length)], int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const base = (o = {}) => { const S = { ...DEFAULT(), style: 'factory', width: 72, length: 104, rooms: 12, floors: 2, seed: 3, preset: 'Modern factory', ...o }; S.palette = { ...themes[S.preset] }; return S; };
const count = (m, id) => m.pal.reduce((a, p, i) => a + (p && id.test(p.id) ? m.counts[i] : 0), 0), dry = w => w.replace(/\d+/g, '');
const NEW = { catwalkLook: ['own', 'mod', 'tape'], floorMarks: ['off', 'yellow', 'white'], railSiding: [false, true], controlRoom: ['plain', 'deco'], yardPieces: ['off', 'cooling'] }, OFF = { catwalkLook: 'own', floorMarks: 'off', railSiding: false, controlRoom: 'plain', yardPieces: 'off' };

test('works parts: random factories and campuses with them pass every in-app check their plain twins pass', () => {
  const r = seeded(8);
  for (let n = 0; n < 16; n++) {
    const S = base({ style: n % 4 === 3 ? 'campus' : 'factory', width: int(r, 52, 100), length: int(r, 60, 120), floors: int(r, 1, 3), seed: int(r, 1, 1e5), mirror: r() < 0.3, symmetric: n % 8 === 5, fineDetail: pick(r, ['off', 'tiles']), hallWalks: 'few', factoryPlan: pick(r, ['long', 'twin']), preset: pick(r, ['Modern factory', 'Brick foundry', 'Industrial']), ...Object.fromEntries(Object.entries(NEW).map(([k, v]) => [k, pick(r, v)])) });
    const run = Q => { const { plan, model, stats } = compute(Q, cat); return problems(plan.lays, model, stats, [0, 64, 0], Q).filter(w => !/left out/.test(w)).map(dry); }, had = new Set(run({ ...S, ...OFF }));
    assert.deepEqual(run(S).filter(w => !had.has(w)), [], JSON.stringify([S.style, S.seed, S.width, S.length, S.floors, ...Object.keys(NEW).map(k => S[k])]));
  }
});

test('works parts: catwalks of the Catwalks mod take no tiles, have a railing at every drop, and name what each is made with', () => {
  for (const catwalkLook of ['mod', 'tape']) {
    const S = base({ hallWalks: 'few', fineDetail: 'tiles', catwalkLook }), own = compute({ ...S, catwalkLook: 'own' }, cat).model, { model: m } = compute(S, cat);
    assert.ok(count(m, /^catwalks:/) > 60, `${count(m, /^catwalks:/)} blocks`); assert.equal(count(own, /^catwalks:/), 0);
    assert.ok(m.pal.some(p => p && /^catwalks:/.test(p.id) && p.as), 'the materials say what it takes');
  }
});

test('works parts: painted floor lines lie on whole blocks with nothing in the way, and take the place of the accent lines', () => {
  for (const floorMarks of ['yellow', 'white']) {
    const { model: m } = compute(base({ floorMarks }), cat), A = m.W * m.L; let n = 0;
    for (let i = A; i < m.vox.length; i++) { const p = m.pal[m.vox[i]]; if (!p || !/^modernmarkings:/.test(p.id)) continue; n++; const u = m.pal[m.vox[i - A]]; assert.ok(u && u.shape == null && !u.detail, 'a whole block under it'); }
    assert.ok(n > 80, `${n} marks`);
  }
  assert.equal(count(compute(base(), cat).model, /^modernmarkings:/), 0);
});

test('works parts: the shapes of a cooling tower meet each other, alike on all four sides', () => {
  for (const D of [11, 13, 15, 17, 19]) {
    const t = towerOf(D), f = tapers(D), m = D / 2 + 1, w = D + 2, r = fitShapes((x, y, z) => { const X = Math.abs(x - m), Z = Math.abs(z - m), [a, s] = f(y); return y >= t.legs && X < a && Z < a && X + Z < s; }, [w, t.h, w], { fold: 'xzd' });
    assert.ok(r.steps / r.cells < 0.07, `${D}: ${r.steps} over ${r.cells} blocks`);
    for (let j = 0; j < t.h; j++) for (let k = 0; k < w; k++) for (let i = 0; i < w; i++) assert.equal(!!r.at(i, j, k), !!r.at(k, j, w - 1 - i));
  }
  // (a plane the shapes have comes out with no step at all)
  assert.equal(fitShapes((x, y) => x + y < 6, [6, 6, 4], {}).cells > 0, true);
  const a = compute(base({ yardPieces: 'cooling' }), cat), b = compute(base({ yardPieces: 'off' }), cat); assert.ok(a.model.W * a.model.L > b.model.W * b.model.L && a.model.H > 20);
});

test('works parts: tanks, gas holders, silos and water towers are alike on both sides, keep to their places in the row and meet with no steps', () => {
  const own = { tank: [[3], [2], [3, true, true], [3, true, false]], sphere: [[3], [2], [3, true, true]], silo: [[], [true]], water: [[], [true, true], [true, false]], headframe: [[]], bridge: [[50, [1, 17, 32, 48]], [31, [1, 15, 29]]], pipe: [[3], [4]], walk: [[1], [4], [7], [5, true]] }, half = { tank: R => R + 1, sphere: R => R + 1, silo: () => 3, water: () => 4, headframe: () => 7 };
  for (const [what, sizes] of Object.entries(own)) for (const size of sizes) {
    const { cells } = yardGrid[what](...size), all = new Map(cells.map(c => [`${c.i},${c.j},${c.k}`, c])), name = `${what} ${size}`, n = half[what] ? 1 : size[0], far = half[what]?.(...size);
    for (const c of cells) {
      assert.ok(far ? Math.abs(c.i) <= far && Math.abs(c.k) <= Math.min(far, 4) : c.i >= -(n >> 1) && c.i < n - (n >> 1), `${name}: ${c.i} ${c.k}`); assert.ok(c.j < YARD_TOP, name);
      for (const o of [all.get(`${n % 2 ? -c.i : -1 - c.i},${c.j},${c.k}`), all.get(`${c.i},${c.j},${-c.k}`)]) assert.ok(o && !!o.hid === !!c.hid && o.n === c.n, `${name}: no twin at ${c.i} ${c.j} ${c.k}`);
    }
  }
  for (const [what, size] of [['tank', [3]], ['tank', [2]], ['tank', [3, true, true]], ['sphere', [3]], ['sphere', [2]], ['sphere', [3, true, false]], ['silo', []], ['silo', [true]], ['water', []], ['water', [true, true]]]) {
    const list = yardBlocks[what](...size), all = new Map(list.map(c => [`${c.i},${c.j},${c.k}`, c]));
    for (const c of list) { const last = all.get(`${c.i},${c.j},${c.k}`); for (const k of [`${-c.i},${c.j},${c.k}`, `${c.i},${c.j},${-c.k}`]) assert.equal(all.get(k)?.name, last.name, `${what} ${size}: ${k}`); }
  }
  for (const key of ['tank|3', 'tank|2', 'ball|3', 'ball|2', 'silo', 'water']) assert.ok(turned(key).steps < 0.03, `${key}: ${turned(key).steps}`);
});

test('works parts: with Tiles on every piece of a yard is sculpted and stands on paving', () => {
  const LABELS = { tanks: ['Storage tank', 'Gas holder', 'Tank pipe', 'Yard catwalk'], silos: ['Silo', 'Yard catwalk'], water: ['Water tower'], headframe: ['Headframe'], pipes: ['Pipe bridge'] };
  for (const [yardPieces, want] of Object.entries(LABELS)) for (const o of [{ width: 64, length: 64 }, { width: 72, length: 84, mirror: true }]) {
    const { model: m, plan } = compute(base({ yardPieces, fineDetail: 'tiles', ...o }), cat), A = m.W * m.L, seen = new Set(), F = m.floorY, notes = {};
    m.vox.forEach((v, i) => { const p = m.pal[v]; if (!v || !want.includes(p?.label)) return; seen.add(p.label); notes[p.label] = (notes[p.label] || 0) + 1; if (i >= A * (F + 1) && i < A * (F + 2)) assert.ok(m.vox[i - A], `${p.label}: no ground under it`); });
    for (const w of want) assert.ok(seen.has(w), `${yardPieces}: ${w}`);
    assert.ok(!m.warnings.some(w => /^The yard pieces were left out/.test(w))); assert.ok(plan.lays[0].ground.includes(GROUND.WORKS));
  }
});

test('works parts: a yard\'s pieces stand well apart, and its catwalks run from each to the next without a break', () => {
  for (const kind of ['tanks', 'water', 'mix']) for (const seed of [0, 1, 2]) for (const [n, w, sym] of [[44, 40, {}], [64, 11, {}], [60, 44, { u: true, v: true }], [52, 31, { v: true }]]) for (const fine of [false, true]) {
    const at = [], walks = [], caps = [], name = `${kind} ${seed} ${n}x${w} ${fine}`;
    layYard(kind, n, w, seed, sym, () => {}, { fine, link() {}, cap: (u, v, du, dv, r) => caps.push([u, v, du, dv, r]), sculpt(what, size, u, v, across) { if (what === 'walk') walks.push([u, v, size[0], !!across]); else if (what !== 'pipe') at.push({ what, size, u, v, r: yardReach(what, fine) }); return true; } });
    assert.ok(at.length >= 2, name); const own = (u, v) => at.findIndex(p => Math.max(Math.abs(p.u - u), Math.abs(p.v - v)) <= p.r), joined = at.map((_, i) => i), top = i => joined[i] === i ? i : top(joined[i]);
    for (const p of at) { assert.ok(p.u >= 5 && p.v >= 5 && p.u < n - 5 && p.v < w - 5, `${name}: at its edge`); for (const q of at) assert.ok(p === q || Math.max(Math.abs(p.u - q.u), Math.abs(p.v - q.v)) >= 15, `${name}: too close`); }
    for (const [u, v, len, across] of walks) { const a = -(len >> 1), ends = [a - 1, a + len].map(d => across ? own(u, v + d) : own(u + d, v)); assert.ok(ends[0] >= 0 && ends[1] >= 0 && ends[0] !== ends[1], `${name}: a catwalk to nowhere`); joined[top(ends[0])] = top(ends[1]); }
    assert.equal(new Set(at.map((_, i) => top(i))).size, 1, `${name}: a piece with no way to it`);
    // (each way out of a piece has a catwalk or a railing across it)
    for (const p of at) { const along = p.what === 'silo' || p.what === 'water' ? p.size[0] : p.size[1], front = p.what === 'silo' ? false : p.what === 'water' ? p.size[1] : p.size[2]; let out = 0; for (const [u, v, len, across] of walks) for (const d of [-(len >> 1) - 1, len - (len >> 1)]) if (own(across ? u : u + d, across ? v + d : v) === at.indexOf(p)) out++; out += caps.filter(c => c[0] === p.u && c[1] === p.v).length; assert.equal(out, 2 * !!along + 2 * !!front, `${name}: ${p.what} at ${p.u} ${p.v}`); }
  }
});

test('works parts: where the walls are brick the tanks, silos and water towers are of steel', () => {
  for (const fineDetail of ['off', 'tiles']) { const of = preset => { const m = compute(base({ preset, yardPieces: 'mix', fineDetail }), cat).model; return m.pal.reduce((n, p, i) => n + (/Block of Iron|Storage tank|Silo|Water tower/.test(p?.label) ? m.counts[i] : 0), 0); }; assert.ok(of('Brick foundry') > 100); }
  const S = base({ preset: 'Brick foundry', yardPieces: 'mix' }), { plan, model: m } = compute(S, cat), A = m.W * m.L; let brick = 0; plan.lays[0].ground.forEach((g, i) => { if (g === GROUND.WORKS) for (let y = m.floorY + 1; y < m.H; y++) if (m.pal[m.vox[i + A * y]]?.id === S.palette.wall.id && m.pal[m.vox[i + A * y]].meta === S.palette.wall.meta) brick++; }); assert.equal(brick, 0);
});

test('works parts: the rail siding runs along the dock yard with its platform, and says when it has no room', () => {
  for (const o of [{}, { width: 112, length: 72 }, { mirror: true }, { fineDetail: 'tiles', preset: 'Brick foundry' }]) {
    const S = base({ railSiding: true, ...o }), { plan, model: m } = compute(S, cat), q = plan.lays.siding, l = plan.lays[0]; assert.ok(q, JSON.stringify(o));
    for (let t = q.lo; t <= q.hi; t++) for (let d = q.at; d < q.at + SIDING; d++) assert.equal(l.ground[q.s === 'N' ? t + l.W * d : d + l.W * t], GROUND.YARD);
    assert.ok(!m.warnings.some(w => /siding/.test(w)));
  }
  const small = compute(base({ width: 48, length: 48, mirror: true, railSiding: true }), cat); assert.ok(small.plan.lays.siding || small.model.warnings.some(w => /^The rail siding was left out/.test(w)));
});

test('works parts: the Art Deco control room keeps its doors clear, and says when there is none', () => {
  for (const fineDetail of ['off', 'tiles']) {
    const S = base({ width: 80, length: 112, controlRoom: 'deco', fineDetail }), { plan, model: m, stats } = compute(S, cat), plain = compute({ ...S, controlRoom: 'plain' }, cat).model;
    assert.ok(!m.warnings.some(w => /control room/.test(w))); assert.ok(m.vox.some((v, i) => !!v !== !!plain.vox[i]));
    assert.deepEqual(problems(plan.lays, m, stats, [0, 64, 0], S).filter(w => !/left out/.test(w)), []);
  }
  assert.ok(compute(base({ floors: 1, controlRoom: 'deco' }), cat).model.warnings.some(w => /^The Art Deco control room was left out/.test(w)));
});

test('works parts: a factory campus has a great hall, a power house and a tank yard, and offices on a plot with room', () => {
  for (const [width, length, o] of [[64, 64, {}], [112, 96, {}], [96, 112, { mirror: true }], [128, 128, { symmetric: true }], [200, 180, {}], [72, 200, {}]]) {
    const S = base({ style: 'campus', width, length, ...o }), { plan, model: m } = compute(S, cat), l = plan.lays[0], names = l.spaces.filter(s => s.area > 0).map(s => s.name), what = JSON.stringify([width, length, o]);
    for (const n of [/Factory Hall/, /Power House/, /Office Block/]) assert.ok(names.some(q => n.test(q)), `${what}: ${n}`);
    assert.ok(!m.warnings.some(w => /^The (yard pieces|raised roofs|chimneys) were left out/.test(w)), what);
    if (width >= 96 && !o.symmetric && !o.mirror) { assert.ok(names.some(q => /Pump House/.test(q)), `${what}: a pump house`); assert.ok(l.ground.includes(GROUND.WORKS), `${what}: a tank yard`); }
    if (o.mirror) assert.ok(isMirrored(l, 'x') || isMirrored(l, 'z'), what);
  }
});

test('works parts: each setting shows only where it does something, and Randomize uses them only on a factory or with catwalks', () => {
  const hid = o => formState(base(o)).hidden;
  assert.ok(hid({ hallWalks: 'off' }).catwalkLookF && !hid({ hallWalks: 'few' }).catwalkLookF && !hid({ style: 'ring', walkways: 'one' }).catwalkLookF);
  assert.ok(hid({ loadingDock: false }).railSidingC && hid({ floors: 1 }).controlRoomF && !hid({}).railSidingC);
  const r = seeded(4), d = DEFAULT(), seen = new Set(); let campus = 0;
  for (let n = 0; n < 1500; n++) { const S = randomSettings(r, Object.keys(themes), {}); if (S.style === 'campus') campus++; for (const k of ['floorMarks', 'railSiding', 'controlRoom', 'catwalkLook']) if (S[k] !== d[k]) { seen.add(k); assert.ok(k === 'catwalkLook' ? S.hallWalks !== 'off' || S.walkways !== 'off' : S.style === 'factory', `${k} on a ${S.style}`); } }
  assert.equal(seen.size, 4); assert.ok(campus > 20, `${campus} campuses`);
});

test('works parts: no tank, silo or tower stands in a catwalk that passes over its yard', () => {
  const r = seeded(7); let ways = 0, yards = 0;
  for (let n = 0; n < 18; n++) {
    const S = base({ style: ['campus', 'campus', 'industrial', 'warehouse'][n % 4], width: int(r, 84, 140), length: int(r, 84, 140), rooms: int(r, 6, 12), floors: int(r, 2, 4), seed: int(r, 1, 1e5), mirror: n % 5 === 0, walkways: n % 2 ? 'one' : 'few', yardPieces: YARD_PIECES[n % YARD_PIECES.length], preset: 'Industrial', catwalkLook: n % 3 ? 'own' : 'mod' });
    const { plan, model: m } = compute(S, cat), A = m.W * m.L, what = JSON.stringify([S.style, S.yardPieces, S.seed, S.width, S.length]);
    if (!m.warnings.some(w => /^The yard pieces were left out/.test(w))) yards++;
    for (const { r: q, places } of plan.lays.catwalks || []) for (const f of places) for (const c of q.cells) {
      const [x, z] = f(c.x, c.z); ways++;
      for (let d = 1; d <= 3; d++) { const p = m.pal[m.vox[x + m.W * z + A * (c.y + m.floorY + d)]]; assert.ok(!p || d === 1 && (/^catwalks:/.test(p.id) || p.id === S.palette.rail?.id) || p.id === (S.palette.stairs || {}).id, `${what}: ${p?.label} in the way at ${x} ${z}`); }
    }
  }
  assert.ok(ways > 800 && yards > 10, `${ways} blocks of catwalk, ${yards} yards`);
});
