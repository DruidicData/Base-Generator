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
  storeyH: int(r, 4, 7), basement: r() < 0.3, service: r() < 0.2, fineDetail: r() < 0.5 ? 'tiles' : 'off', preset: pick(r, ['Modern factory', 'Brick foundry', 'White lab']) });

test('factory: random factories pass every in-app check, by stairs, with nothing standing on a machine pad up to the hall\'s roof', () => {
  const r = seeded(5);
  const list = [factory({ width: 48, length: 64, floors: 4 }), factory({ width: 48, length: 64, floors: 1 }), factory({ symmetric: true }), factory({ symmetric: true, mirror: true, floors: 3 }), ...Array.from({ length: 16 }, (_, n) => some(r, n))];
  for (const S of list) {
    const what = JSON.stringify([S.seed, S.width, S.length, S.floors, S.galleries]), { plan, model: m, stats } = compute(S, cat);
    assert.deepEqual(problems(plan.lays, m, stats, [0, 64, 0], S), [], what);
    const lay = plan.lays[0], h = hall(lay), pads = m.pads.filter(p => p.k === 0 && p.space === h.id), top = m.floorY + (S.floors > 1 ? S.floors * (S.storeyH + 1) : S.hubH) - 1;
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
    const S = factory({ galleries, floors: 3, width: 72, length: 96 }), { plan, model: m } = compute(S, cat), [g, up] = plan.lays, h = hall(g);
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

test('factory: its settings show for it only, those it has no use for are hidden, and Randomize never picks it yet', () => {
  const own = ['factoryF'], not = ['overhangF', 'atriumF', 'upperF', 'roomShapeF', 'pyramidRoofF', 'roofCombsC'];
  for (const style of Object.keys(STYLES)) assert.equal(formState({ ...DEFAULT(), style, floors: 3 }).hidden.factoryF, style !== 'factory', style);
  const h = formState(factory({ floors: 3 })).hidden;
  for (const k of not) assert.ok(h[k], `${k} hidden`);
  for (const k of [...own, 'galleriesF', 'loadingDockC', 'padSizeF']) assert.ok(!h[k], `${k} shown`);
  assert.ok(formState(factory({ floors: 1 })).hidden.galleriesF && formState(factory({ symmetric: true })).hidden.loadingDockC);
  const r = seeded(3);
  for (let n = 0; n < 1500; n++) assert.notEqual(randomSettings(r, Object.keys(themes), {}).style, 'factory');
});
