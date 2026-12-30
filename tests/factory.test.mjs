// The Factory layout (docs/js/factory.js): one tall machine hall with side bays, galleries, a head house and a loading dock.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems, isMirrored } from '../docs/js/check.js';
import { floorLays, floorPlan } from '../docs/js/plans.js';
import { look } from '../tools/oddities/look.mjs';
import { mixOf } from '../tools/oddities/mix.mjs';
import { randomSettings } from '../docs/js/randomize.js';
import { formState } from '../docs/js/settings.js';
import { HALL_ROOFS, hallLook, hallRoofOf } from '../docs/js/halls.js';
import { FEATURES } from '../docs/js/hallworks.js';
import { hallRoom, resultNotes } from '../docs/js/results.js';
import { darkRoof } from './ratchet-metrics.mjs';
import { furnitureFor } from '../docs/js/furniture.js';
import { WORKS_FURNITURE } from '../docs/js/furniture-works.js';
import { DETAIL_BLOCKS } from '../docs/js/detail.js';
import { deskFor } from '../docs/js/desks.js';
import { doorFor } from '../docs/js/works.js';
import { railStyle } from '../docs/js/railings.js';
import { PIECES, suited } from '../docs/js/pieces.js';
import { REDRAWN, monumentName } from '../docs/js/monuments.js';
import { signsFor } from '../docs/js/hangings.js';
import { lanternsFor } from '../docs/js/lanterns.js';
import { FLOOR, OUT, STYLES, VOID, WALL, symAxes, usable } from '../docs/js/layout.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const seeded = n => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const factory = (o = {}) => { const S = { ...DEFAULT(), style: 'factory', width: 64, length: 88, rooms: 10, floors: 2, preset: 'Modern factory', ...o }; S.palette = { ...themes[S.preset] }; return S; };
const hall = lay => lay.spaces.find(s => s.highBay);
// (u along the hall from its back, v across it: a cell of the plot)
const cellOf = (lay, u, v) => { const b = hall(lay).box; return lay.factory.across ? [b.x0 + u, b.z0 + v] : [b.x0 + v, b.z0 + u]; };
const pick = (r, a) => a[Math.floor(r() * a.length)], int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const some = (r, n) => factory({ width: int(r, 48, 110), length: int(r, 64, 110), floors: 1 + n % 4, rooms: int(r, 3, 16), seed: int(r, 1, 99999), oddRooms: n % 3 === 0, mirror: n % 5 === 1,
  padSize: pick(r, ['auto', '5', '7', '9', '15']), frameSpacing: pick(r, ['auto', '7', '9', '11']), machineRows: pick(r, ['auto', '1', '2']), galleries: pick(r, ['both', 'one', 'round']), loadingDock: r() < 0.8,
  storeyH: int(r, 4, 7), basement: r() < 0.3, service: r() < 0.2, fineDetail: r() < 0.5 ? 'tiles' : 'off', preset: pick(r, ['Modern factory', 'Brick foundry', 'White lab']),
  hallRoof: pick(r, ['theme', ...HALL_ROOFS]), hallTrusses: pick(r, ['theme', 'off', 'plain', 'arched']), hallPiers: pick(r, ['theme', 'flat', 'buttress', 'fins', 'corners']), chimneys: pick(r, ['theme', '0', '1', '2', '3', '4']), chimneyLook: pick(r, ['theme', 'square', 'round', 'fluted']),
  hallWalks: pick(r, ['off', 'one', 'few']), hallPits: pick(r, ['off', 'half', 'all']), hallCrane: pick(r, ['0', '1', '2']), grandFeature: pick(r, ['off', 'off', ...FEATURES]) });
// (what the planner says of a walkway, a pit or a crane that has no place)
const faults = list => list.filter(w => !/^The (walkways|pits|travelling crane).* left out/.test(w));

test('factory: random factories pass every in-app check, by stairs, with nothing standing on a machine pad up to the hall\'s roof', () => {
  const r = seeded(5);
  const list = [factory({ width: 48, length: 64, floors: 4 }), factory({ width: 48, length: 64, floors: 1 }), factory({ symmetric: true }), factory({ symmetric: true, mirror: true, floors: 3 }), ...Array.from({ length: 16 }, (_, n) => some(r, n))];
  for (const S of list) {
    const what = JSON.stringify([S.seed, S.width, S.length, S.floors, S.galleries]), { plan, model: m, stats } = compute(S, cat);
    assert.deepEqual(faults(problems(plan.lays, m, stats, [0, 64, 0], S)), [], what);
    const lay = plan.lays[0], h = hall(lay), pads = m.pads.filter(p => p.k === 0 && p.space === h.id), look = hallLook(S), high = S.floors > 1 ? S.floors * (S.storeyH + 1) : S.hubH;
    // (trusses under a flat roof take the top 2 layers)
    const top = m.floorY + high - (hallRoofOf(look.roof, lay.factory).kind === 'flat' && look.trusses !== 'off' ? 3 : 1);
    assert.deepEqual(m.seams, [], `${what}: no open ends on slopes`);
    assert.equal(pads.length, lay.factory.pads.length, `${what}: every bay is marked`);
    assert.ok(pads.length, `${what}: has pads`);
    for (const p of pads) for (let z = p.z; z < p.z + p.l; z++) for (let x = p.x; x < p.x + p.w; x++) {
      assert.ok(m.vox[x + m.W * (z + m.L * p.y)], `${what}: floor under the pad`);
      for (let y = p.y + 1; y < top; y++) assert.equal(m.vox[x + m.W * (z + m.L * y)], 0, `${what}: ${x} ${y} ${z} over a pad is clear`);
    }
  }
});

test('factory: every floor is reached and usable, from 48 × 64 up, with odd room sizes and mirrored plans kept', () => {
  const r = seeded(9);
  for (let n = 0; n < 150; n++) {
    const S = { ...some(r, n), symmetric: n % 6 === 2 }, { lays } = floorLays(S), what = JSON.stringify([S.seed, S.width, S.length, S.floors]);
    for (const l of lays) {
      assert.deepEqual([l.unreachable, l.W, l.L], [[], lays[0].W, lays[0].L], what);
      for (const s of l.spaces) if (s.area && s.kind !== 'corridor') {
        assert.ok(usable(l, s), `${what}: ${s.name} is usable`);
        if (S.oddRooms && s.kind === 'room' && !(S.symmetric && S.mirror)) for (const w of [s.box.x1 - s.box.x0 + 1, s.box.z1 - s.box.z0 + 1]) assert.equal(w % 2, 1, `${what}: ${s.name} is odd`);
      }
      for (const a of symAxes(S, l.W, l.L) || []) assert.ok(isMirrored(l, a), `${what}: mirrored`);
    }
  }
});

test('factory: the walls between side bays stand on the hall\'s frame lines on every floor, and so do its columns', () => {
  const r = seeded(13);
  for (let n = 0; n < 40; n++) {
    const S = some(r, n), { lays } = floorLays(S), f = lays[0].factory, what = JSON.stringify([S.seed, S.width, S.length]);
    if (S.frameSpacing !== 'auto') assert.equal(f.c, +S.frameSpacing, `${what}: the spacing asked for`);
    f.frames.forEach((u, i) => i && assert.equal(u - f.frames[i - 1], f.c + 1, `${what}: even frames`));
    for (const l of lays) for (const v of [-3, f.wide + 2]) for (let u = 1; u < f.len - 1; u++) {
      const at = q => { const [x, z] = cellOf(lays[0], q, v); return l.type[x + l.W * z]; };
      if (at(u) === WALL && at(u - 1) === FLOOR && at(u + 1) === FLOOR) assert.ok(f.frames.includes(u), `${what}: the wall at ${u} is on a frame line`);
    }
  }
  const S = factory(), { plan, model: m } = compute(S, cat), lay = plan.lays[0], f = lay.factory;
  for (const u of f.frames) for (const v of [f.gw - 1, f.gw]) {
    const [x, z] = cellOf(lay, u, v), full = y => m.vox[x + m.W * (z + m.L * y)];
    if (v === f.gw - 1) assert.ok(Array.from({ length: S.storeyH - 1 }, (_, i) => full(m.floorY + 1 + i)).every(Boolean), `a column at frame ${u}`);
  }
});

test('factory: the hall is open through every floor under a whole roof with roof lights, with galleries as asked', () => {
  for (const galleries of ['both', 'one', 'round']) {
    const S = factory({ galleries, hallRoof: 'flat', floors: 3, width: 72, length: 96 }), { plan, model: m } = compute(S, cat), [g, up] = plan.lays, h = hall(g);
    let open = 0, glass = 0;
    for (let z = h.box.z0; z <= h.box.z1; z++) for (let x = h.box.x0; x <= h.box.x1; x++) {
      if (up.type[x + up.W * z] !== VOID) continue;
      open++;
      let y = m.H - 1;
      while (y > 0 && !m.vox[x + m.W * (z + m.L * y)]) y--;
      assert.ok(y > m.floorY + 2 * (S.storeyH + 1), `${galleries}: roof over ${x}, ${z}`);
      if (m.pal[m.vox[x + m.W * (z + m.L * y)]].flags & 1) glass++;
    }
    assert.ok(open > h.area / 3 && glass > open / 10, `${galleries}: ${open} open, ${glass} roof light`);
    const f = g.factory;
    assert.deepEqual([f.sides, f.round], [galleries === 'one' ? 1 : 2, galleries === 'round']);
  }
});

test('factory: the loading dock opens onto a paved yard, and is left out when switched off or mirrored both ways', () => {
  const { lays: [l] } = floorLays(factory()), docks = l.entrances.filter(e => e.dock);
  assert.ok(docks.length && l.factory.yard >= 6);
  for (const e of docks) for (const [x, z] of e.cells) {
    const [dx, dz] = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[e.side];
    for (let d = 1; d <= 5; d++) assert.equal(l.type[x + dx * d + l.W * (z + dz * d)], OUT, 'open yard before the door');
    assert.equal(l.type[x - dx + l.W * (z - dz)], FLOOR, 'the hall behind it');
  }
  for (const o of [{ loadingDock: false }, { symmetric: true }]) assert.equal(floorLays(factory(o)).lays[0].entrances.some(e => e.dock), false);
});

test('factory: odd mixes of settings leave no hole, nothing floating and no blocked doorway; a factory is never one floor of another building', () => {
  for (let n = 1; n <= 12; n++) {
    const S = mixOf(n * 7, cat, { style: 'factory' }), bad = look(S, compute(S, cat)).filter(f => ['Room open to the outside', 'Floating in the air', 'Blocked doorway', 'It crashed'].includes(f.kind));
    assert.deepEqual(bad.map(f => `mix ${n * 7}: ${f.kind}, ${f.what} at ${f.at}`), []);
  }
  assert.equal(floorPlan({ ...DEFAULT(), style: 'ring', floors: 2, floorPlans: [{ style: 'factory' }] }, 1).style, 'grid');
});

// how the model's blocks stand over the hall: the highest in each cell of it, from the flat roof up
const tops = (S, r) => {
  const { plan, model: m } = r, lay = plan.lays[0], f = lay.factory, y0 = m.storeys.at(-1).y, out = [];
  for (let u = 0; u < f.len; u++) { out.push([]); for (let v = 0; v < f.wide; v++) { const [x, z] = cellOf(lay, u, v); let y = m.H - 1; while (y > y0 && !m.vox[x + m.W * (z + m.L * y)]) y--; out[u].push(y); } }
  return { out, f, m, lay };
};

test('factory: each hall roof covers the hall without a hole, open to it below, with glass and no open slope ends; by ArchitectureCraft or whole blocks', () => {
  for (const width of [48, 64, 96]) for (const shapes of [true, false]) for (const hallRoof of HALL_ROOFS) {
    const S = factory({ width, length: 100, hallRoof, chimneys: '0', shapes }), r = compute(S, cat), { out, f, m, lay } = tops(S, r), what = `${hallRoof} ${width} ${shapes}`;
    const flat = out[0][1], raised = out.flat().filter(y => y > flat).length;
    assert.deepEqual([problems(r.plan.lays, m, r.stats, [0, 64, 0], S), m.seams], [[], []], what);
    assert.ok(out.flat().every(y => y >= flat - 1), `${what}: a whole roof`);
    if (hallRoof === 'flat') { assert.equal(raised, 0); continue; }
    assert.ok(raised > f.len * f.wide * 0.25, `${what}: raised over ${raised}`);
    let glass = 0, open = 0;
    for (let u = 1; u < f.len - 1; u++) for (let v = 1; v < f.wide - 1; v++) {
      const [x, z] = cellOf(lay, u, v), at = y => m.vox[x + m.W * (z + m.L * y)];
      for (let y = flat + 1; y <= out[u][v]; y++) if (at(y) && m.pal[at(y)].flags & 1) glass++;
      if (out[u][v] > flat + 1 && !at(flat) && !at(flat + 1)) open++;
    }
    assert.ok(glass > 8 && open > raised * 0.3, `${what}: ${glass} glass, ${open} open`);
  }
});

test('factory: trusses, piers and chimneys come as asked, chimneys are hollow, and "To suit the theme" gives each factory theme its own', () => {
  const solid = o => { const r = compute(factory({ chimneys: '0', hallPiers: 'flat', hallTrusses: 'off', hallRoof: 'flat', ...o }), cat); return { r, n: r.model.vox.reduce((a, b) => a + !!b, 0) }; };
  const none = solid({});
  for (const o of [{ hallTrusses: 'plain' }, { hallTrusses: 'arched' }, { hallPiers: 'buttress' }, { hallPiers: 'fins' }, { hallPiers: 'corners' }]) assert.ok(solid(o).n > none.n + 30, JSON.stringify(o));
  assert.equal(solid({ hallPiers: 'buttress' }).r.model.W, none.r.model.W + 4, 'room for the buttresses');
  for (const chimneyLook of ['square', 'round', 'fluted']) for (const n of [1, 3]) {
    const { r: { model: m, plan } } = solid({ chimneys: String(n), chimneyLook }), W = m.W, y = m.H - 1 - [...Array(m.H).keys()].findIndex(k => m.vox.slice(W * m.L * (m.H - 1 - k), W * m.L * (m.H - k)).some(Boolean));
    // the holes in the top layer: cells of air with a rim all round
    const seen = new Uint8Array(W * m.L), full = i => m.vox[i + W * m.L * y]; let rings = 0;
    const flood = i => { const q = [i]; let edge = false; seen[i] = 1; while (q.length) { const c = q.pop(), x = c % W, z = (c - x) / W; if (!x || !z || x === W - 1 || z === m.L - 1) edge = true; for (const [d, ok] of [[1, x < W - 1], [-1, x], [W, z < m.L - 1], [-W, z]]) if (ok && !seen[c + d] && !full(c + d)) { seen[c + d] = 1; q.push(c + d); } } return edge; };
    for (let i = 0; i < W * m.L; i++) if (!seen[i] && !full(i) && !flood(i)) rings++;
    assert.equal(rings, n, `${chimneyLook}: ${n} flues`);
    assert.ok(y > m.storeys.at(-1).y + 12, 'well above the roof');
    assert.ok(plan.lays.length);
  }
  const a = hallLook({ preset: 'Brick foundry' }), b = hallLook({ preset: 'Modern factory' });
  for (const k of ['roof', 'trusses', 'piers', 'chimneys', 'chimney']) assert.notEqual(a[k], b[k], k);
  assert.equal(hallLook({ preset: 'Brick foundry', hallRoof: 'barrel' }).roof, 'barrel');
});

test('factory: a stair tower stands on its front with a door on every floor, and glass stair towers have more glass on any layout', () => {
  for (const o of [{}, { width: 100, length: 80 }, { style: 'ring', width: 72, length: 64 }]) {
    const count = look => { const S = factory({ floors: 3, stairTowers: '1', stairTowerLook: look, ...o }), { plan, model: m, stats } = compute(S, cat); assert.deepEqual(problems(plan.lays, m, stats, [0, 64, 0], S), []);
      const l = plan.lays[0], t = l.spaces.find(s => s.stairTower && s.area); assert.ok(t, 'a tower'); let g = 0;
      for (let y = m.floorY; y < m.H; y++) for (let z = t.box.z0 - 1; z <= t.box.z1 + 1; z++) for (let x = t.box.x0 - 1; x <= t.box.x1 + 1; x++) { const i = m.vox[x + m.W * (z + m.L * y)]; if (i && m.pal[i].flags & 1) g++; }
      if (l.factory) { const h = hall(l).box; assert.ok(l.factory.across ? t.box.x0 > h.x1 : t.box.z0 > h.z1, 'at the front'); assert.ok(plan.lays.every(q => q.spaces.some(s => s.stairTower && s.area)), 'on every floor'); }
      return g; };
    const [a, b] = [count('solid'), count('glass')];
    assert.ok(b > a + 60, `${a} to ${b}`);
  }
});

test('factory: its settings show for it only, those it has no use for are hidden, and Randomize never picks it yet', () => {
  const own = ['factoryF', 'hallsF'], not = ['overhangF', 'atriumF', 'upperF', 'roomShapeF', 'pyramidRoofF', 'roofCombsC'];
  for (const style of Object.keys(STYLES)) assert.equal(formState({ ...DEFAULT(), style, floors: 3 }).hidden.factoryF, style !== 'factory', style);
  for (const [chimneys, off] of [['0', true], ['2', false], ['theme', true]]) assert.equal(formState(factory({ chimneys })).hidden.chimneyLookF, off, `chimney look with ${chimneys}`);
  assert.ok(formState(factory({ stairTowers: '0' })).hidden.stairTowerLookF && !formState(factory({ stairTowers: '1' })).hidden.stairTowerLookF);
  const h = formState(factory({ floors: 3 })).hidden;
  for (const k of not) assert.ok(h[k], `${k} hidden`);
  for (const k of [...own, 'galleriesF', 'loadingDockC', 'padSizeF']) assert.ok(!h[k], `${k} shown`);
  assert.ok(formState(factory({ floors: 1 })).hidden.galleriesF && formState(factory({ symmetric: true })).hidden.loadingDockC);
  const r = seeded(3);
  for (let n = 0; n < 1500; n++) assert.notEqual(randomSettings(r, Object.keys(themes), {}).style, 'factory');
});

// how many tiles of a colour there are in the blocks whose label matches
const painted = (m, re, color) => m.pal.reduce((n, p, i) => n + (p?.detail && m.counts[i] && re.test(p.label || '') ? m.counts[i] * p.detail.filter(d => d.block.color === color).length : 0), 0);
const labelled = (m, re) => m.pal.reduce((n, p, i) => n + (p && m.counts[i] && re.test(p.label || '') ? m.counts[i] : 0), 0);

test('factory themes: furniture, doors, lanterns, signs and rails of their own, and what a room is for picks its furniture', () => {
  const B = 'Brick foundry', M = 'Modern factory', kits = [B, M].map(t => furnitureFor(t, 'factory', 'Room 1'));
  for (const kit of kits) assert.ok(kit.filter(k => WORKS_FURNITURE[k]).length >= 5, String(kit));
  assert.ok(!kits[0].some(k => kits[1].includes(k)));
  assert.equal(furnitureFor(B, 'factory', 'Foundry')[0], 'moulds'); assert.equal(furnitureFor(M, 'factory', 'Control Room')[0], 'cabinet'); assert.equal(furnitureFor(B, 'factory', 'Boiler Room')[0], 'coal');
  assert.notEqual(doorFor(B, 'factory'), doorFor(M, 'factory')); assert.equal(railStyle(M, 'factory'), 'striped'); assert.equal(railStyle(B, 'factory'), 'pipe');
  for (const f of [t => signsFor(t, 'factory').banners, t => signsFor(t, 'factory').ends, t => lanternsFor(t, 'factory').walls, t => lanternsFor(t, 'factory').hanging]) assert.notEqual(f(B)[0], f(M)[0]);
});

test('factory themes: six centrepieces of their own, each with a grand monument, and a factory\'s stands in its lobby', () => {
  for (const [preset, own] of [['Brick foundry', ['ladle', 'hammer', 'furnace']], ['Modern factory', ['turbine', 'press', 'still']]]) {
    const inside = Array.from({ length: 6 }, (_, n) => suited(preset, 'factory', n)), outside = Array.from({ length: 6 }, (_, seed) => monumentName(factory({ preset, seed, fineDetail: 'tiles', monument: 'theme' })));
    for (const q of own) { assert.ok(PIECES.includes(q) && REDRAWN[q], q); assert.ok(inside.includes(q) && outside.includes(q), `${preset}: ${q}`); }
    // (nothing of a monument is cut off at the edge of its base)
    for (const q of own) { let all = 0, over = 0; for (const p of REDRAWN[q].parts()) for (let y = p.lo[1]; y < p.hi[1]; y++) for (let z = p.lo[2]; z < p.hi[2]; z++) for (let x = p.lo[0]; x < p.hi[0]; x++) if (p.at(x, y, z)) { all++; if (Math.max(Math.abs(x), Math.abs(z)) > 24 || y > REDRAWN[q].high) over++; } assert.ok(over < all * 0.01, `${q}: ${over} of ${all}`); }
    const { model: m, plan } = compute(factory({ preset, fineDetail: 'tiles', detailLimit: 0, centerpiece: 'theme' }), cat), lay = plan.lays[0]; let n = 0;
    m.vox.forEach((v, i) => { if (m.pal[v]?.label !== 'Centrepiece') return; const c = i % (m.W * m.L); n++; assert.ok(lay.spaces[lay.sid[c]].lobby, preset); });
    assert.ok(n > 15, `${preset}: ${n}`);
  }
});

test('factory: its Control Room has a control desk in any theme, where a foundry\'s other rooms keep the workbench', () => {
  assert.equal(deskFor('Brick foundry', 'factory'), 'bench'); assert.equal(deskFor('Modern factory', 'ring'), 'control');
  for (const preset of ['Brick foundry', 'Modern factory', 'White lab']) {
    const { model: m, plan } = compute(factory({ preset, fineDetail: 'tiles', detailLimit: 0, desks: 'hub' }), cat), k = plan.lays.findIndex(l => l.spaces.some(s => s && /control room/i.test(s.name || ''))), lay = plan.lays[k], room = lay?.spaces.findIndex(s => s && /control room/i.test(s.name || '')), found = [], from = m.W * m.L * m.storeys[Math.max(0, k)].y;
    assert.ok(k >= 0, preset);
    m.vox.forEach((v, i) => { const p = m.pal[v], c = i % (m.W * m.L); if (v && p.label === 'Desk' && lay.type[c] === FLOOR && lay.sid[c] === room && i > from && i < from + m.W * m.L * 4) found.push(p); });
    assert.ok(found.length > 1, `${preset}: no desk`); assert.ok(found.some(p => p.detail.some(d => d.block.color === DETAIL_BLOCKS.yellow.color)), `${preset}: no hazard foot`);
  }
});

test('factory sash, rust panels and riveted steel caps: built when picked, on any layout, and the arch leaves out the corners', () => {
  const make = o => compute({ ...factory({ style: 'ring', width: 64, length: 64, floors: 1, rooms: 8, windows: 'tall', fineDetail: 'tiles', detailLimit: 0, preset: 'White lab', ...o }) }, cat).model, frames = m => m.pal.reduce((n, p, i) => n + (p?.detail && / with a frame$/.test(p.label) ? m.counts[i] * p.detail.length : 0), 0);
  const [plain, sash, arch] = ['plain', 'sash', 'sasharch'].map(windowFrames => make({ windowFrames }));
  assert.ok(frames(sash) > 2 * frames(plain), 'small panes'); assert.notEqual(JSON.stringify(sash.pal), JSON.stringify(arch.pal));
  const none = make({}), rust = make({ wallPanels: 'rust' }), caps = make({ pillarCarve: 'rivets' });
  assert.equal(labelled(none, /rust panel/), 0); assert.ok(labelled(rust, /rust panel/) > 20); assert.ok(painted(rust, /rust panel/, DETAIL_BLOCKS.copper.color) > 20);
  assert.ok(painted(caps, /carving/, DETAIL_BLOCKS.iron.color) > 10);
});

test('factory: walkways across the hall join the galleries on every floor above, 3 clear between railings, and cross no machine pad', () => {
  const none = floorLays(factory()).lays[0].factory;
  for (const o of [{ hallWalks: 'one' }, { hallWalks: 'few', length: 112 }, { hallWalks: 'one', floors: 4, frameSpacing: '7' }, { hallWalks: 'few', symmetric: true, length: 112 }, { hallWalks: 'few', width: 112, length: 72, oddRooms: true }]) {
    const S = factory({ padSize: '7', ...o }), what = JSON.stringify(o), { plan, model: m, stats } = compute(S, cat), lay = plan.lays[0], f = lay.factory;
    assert.deepEqual(problems(plan.lays, m, stats, [0, 64, 0], S), [], what);
    assert.ok(o.hallWalks === 'one' ? f.walks.length === 1 : f.walks.length > 1, `${what}: ${f.walks.length} walkways`);
    for (const u of f.walks) {
      for (const [p] of f.pads) assert.ok(p + f.pad - 1 < u - 2 || p > u + 2, `${what}: the walkway at ${u} is clear of the pad at ${p}`);
      for (let k = 1; k < S.floors; k++) for (let v = 0; v < f.wide; v++) for (const d of [-1, 0, 1]) {
        const [x, z] = cellOf(lay, u + d, v), y = m.storeys[k].y, at = h => m.vox[x + m.W * (z + m.L * (y + h))];
        assert.ok(plan.lays[k].type[x + m.W * z] === FLOOR && at(0) && !at(1) && !at(2), `${what}: floor ${k + 1} can be walked at ${u + d}, ${v}`);
      }
    }
  }
  assert.deepEqual([none.walks, none.pits], [[], []]);
  assert.ok(compute(factory({ hallWalks: 'one', galleries: 'one' }), cat).model.warnings.some(w => /^The walkways .* left out/.test(w)));
});

test('factory: pits open the machine bays down to a lit basement, with a railing all round, and need the basement', () => {
  for (const o of [{ hallPits: 'half' }, { hallPits: 'all' }, { hallPits: 'all', floors: 1, padSize: '5' }, { hallPits: 'half', symmetric: true }, { hallPits: 'all', width: 100, length: 72 }]) {
    const S = factory({ basement: true, ...o }), what = JSON.stringify(o), { plan, model: m, stats } = compute(S, cat), lay = plan.lays[0], f = lay.factory;
    assert.deepEqual(problems(plan.lays, m, stats, [0, 64, 0], S), [], what);
    assert.ok(f.pits.length && (o.hallPits === 'all') === (f.pits.length === f.pads.length), `${what}: ${f.pits.length} of ${f.pads.length}`);
    assert.equal(m.pads.filter(p => p.pit).length, f.pits.length);
    const at = (u, v, y) => { const [x, z] = cellOf(lay, u, v); return m.vox[x + m.W * (z + m.L * y)]; };
    for (const i of f.pits) {
      const [u0, v0] = f.pads[i];
      for (let a = 0; a < f.pad; a++) {
        for (let b = 0; b < f.pad; b++) { assert.ok(at(u0 + a, v0 + b, m.subY), `${what}: a floor under the pit`); for (let y = m.subY + 1; y <= m.floorY + 3; y++) assert.equal(at(u0 + a, v0 + b, y), 0, `${what}: the pit is open`); }
        for (const [u, v] of [[u0 + a, v0 - 1], [u0 + a, v0 + f.pad], [u0 - 1, v0 + a], [u0 + f.pad, v0 + a]]) assert.ok(at(u, v, m.floorY) && at(u, v, m.floorY + 1), `${what}: a railing at ${u}, ${v}`);
      }
    }
    const room = hallRoom(plan.lays, m);
    if (room.floor) assert.equal(room.pit, room.floor + m.floorY - m.subY, `${what}: a machine in a pit can be taller`);
  }
  assert.ok(compute(factory({ hallPits: 'all' }), cat).model.warnings.some(w => /^The pits .* left out/.test(w)));
});

test('factory: the travelling crane hangs under the roof between the machines, with its hook and cab in tiles, and the notes say how high a machine fits', () => {
  for (const o of [{}, { floors: 1, hubH: 12 }, { symmetric: true }, { hallRoof: 'flat', hallTrusses: 'plain', hubH: 10 }]) for (const hallCrane of ['1', '2']) {
    const S = factory({ fineDetail: 'tiles', padSize: '7', ...o, hallCrane }), what = JSON.stringify([o, hallCrane]), a = compute({ ...S, hallCrane: '0' }, cat), b = compute(S, cat);
    assert.ok(o.symmetric ? b.model.crane > 0 : b.model.crane === +hallCrane, `${what}: ${b.model.crane} cranes`);
    assert.deepEqual(hallRoom(b.plan.lays, b.model), hallRoom(a.plan.lays, a.model), `${what}: as much room over the pads`);
    const labels = b.model.pal.filter(Boolean).map(p => p.label).join('|');
    assert.match(labels, /Crane hook/i, what); assert.match(labels, /Crane cab/i, what);
    const n = hallRoom(b.plan.lays, b.model).floor;
    assert.ok(resultNotes(S, cat, b).some(w => w.startsWith(`Machines up to ${n} blocks high fit`)), `${what}: the note`);
  }
  assert.ok(compute(factory({ hallCrane: '1', hubH: 5, hallRoof: 'flat' }), cat).model.warnings.some(w => /^The travelling crane .* left out/.test(w)));
});

test('factory: the grand features stand clear of the pads and the doorways, light their own tops, and only the rings make the plot larger', () => {
  for (const preset of ['Brick foundry', 'Modern factory']) for (const o of [{}, { floors: 1, width: 48, length: 64 }, { symmetric: true, floors: 3 }, { width: 110, length: 80 }]) {
    const S = factory({ preset, ...o }), base = compute(S, cat), b0 = hall(base.plan.lays[0]).box;
    for (const grandFeature of FEATURES) {
      const what = JSON.stringify([preset, o, grandFeature]), T = { ...S, grandFeature }, r = compute(T, cat), { plan, model: m } = r, d = (m.W - base.model.W) / 2;
      assert.deepEqual(problems(plan.lays, m, r.stats, [0, 64, 0], T), [], what);
      assert.equal(darkRoof(plan.lays, m), 0, `${what}: no dark spot on it`);
      assert.ok(m.H > base.model.H + 5, `${what}: it stands over the roof`);
      assert.deepEqual(hallRoom(plan.lays, m), hallRoom(base.plan.lays, base.model), `${what}: as much room over the pads`);
      assert.ok(grandFeature === 'rings' ? d >= 6 && (m.L - base.model.L) / 2 === d : !d, `${what}: ${d} more ground`);
      assert.deepEqual(hall(plan.lays[0]).box, { x0: b0.x0 + d, z0: b0.z0 + d, x1: b0.x1 + d, z1: b0.z1 + d }, `${what}: the same plan`);
      const bad = preset === 'Brick foundry' ? [] : look(T, r).filter(f => ['Room open to the outside', 'Floating in the air', 'Blocked doorway', 'Front door with no way out'].includes(f.kind));
      assert.deepEqual(bad.map(f => `${f.kind}, ${f.what} at ${f.at}`), [], what);
    }
  }
  // (a monument out in front, and the second one of a large plot, stand clear of the rings' feet)
  for (const o of [{ width: 103, length: 75, seed: 90589, floors: 4, storeyH: 6 }, { width: 120, length: 90 }, { width: 64, length: 100, floors: 1 }]) {
    const S = factory({ fineDetail: 'tiles', monument: 'theme', grandFeature: 'rings', ...o }), { model: m, plan } = compute(S, cat), what = JSON.stringify(o), alone = compute({ ...S, monument: 'off' }, cat).model;
    assert.ok(m.monuments?.length, `${what}: a monument`);
    const count = q => q.vox.reduce((n, v, i) => n + (v && ((i / q.W / q.L) | 0) > q.floorY + 40 ? 1 : 0), 0);
    assert.equal(count(m), count(alone), `${what}: the rings are whole`);
    assert.deepEqual(look(S, { model: m, plan }).filter(f => f.kind === 'Floating in the air'), [], what);
  }
  // (the rings go over the chimneys: a chimney is as it is without them)
  { const S = factory({ preset: 'Brick foundry', chimneys: '3' }), a = compute(S, cat).model, b = compute({ ...S, grandFeature: 'rings' }, cat).model, d = (b.W - a.W) / 2; let n = 0;
    for (let i = 0; i < a.vox.length; i++) if (a.vox[i]) { const x = i % a.W, z = ((i / a.W) | 0) % a.L, y = (i / a.W / a.L) | 0, q = b.pal[b.vox[x + d + b.W * (z + d + b.L * y)]]; if (y > a.H - 12 && q?.id !== a.pal[a.vox[i]].id) n++; }
    assert.equal(n, 0); }
  // (on the largest plot the rings have no ground to stand in)
  assert.equal(floorLays(factory({ width: 380, length: 390, grandFeature: 'rings' })).lays.noRings, true);
});
