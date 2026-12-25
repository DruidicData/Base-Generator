// Lights and signs (DETAIL-PLAN.md section 29): lit edges on every walked stair, ceiling lights two blocks long, lines in
// their own colours, names on the buildings and direction signs where corridors meet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { randomSettings } from '../docs/js/randomize.js';
import { FLOOR, OUT, DOOR } from '../docs/js/layout.js';
import { LINE_COLOURS, lineBlock } from '../docs/js/detail.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const make = (o = {}) => { const S = { ...DEFAULT(), style: 'grid', width: 64, length: 64, rooms: 6, height: 6, preset: 'White lab', fineDetail: 'tiles', detailLimit: 0, ...o }; S.palette = { ...presets(cat)[S.preset] }; return compute(S, cat); };
// the cells of every block whose name matches: [x, y, z, block]
const cells = ({ model: m }, re) => { const out = []; for (let i = 0; i < m.vox.length; i++) { const p = m.pal[m.vox[i]]; if (p && re.test(p.label || '')) out.push([i % m.W, (i / (m.W * m.L)) | 0, ((i / m.W) | 0) % m.L, p]); } return out; };

test('lit stair edges: on spiral stairs, a tomb\'s way back and a pyramid\'s front stair, and none with the setting off', () => {
  for (const o of [{ style: 'tower', width: 40, length: 40, rooms: 3, floors: 3, height: 5 }, { style: 'tomb', width: 72, length: 72, rooms: 8, floors: 2, preset: 'Desert tomb' }, { style: 'pyramid', pyramidPlan: 'step', pyramidStairs: 'front', width: 96, length: 96, rooms: 8, floors: 3, preset: 'Neo lab' }]) {
    const lit = cells(make(o), /with lit edges/), off = make({ ...o, stairLines: false });
    assert.ok(lit.length > 8, `${o.style}: ${lit.length}`);
    assert.equal(cells(off, /with lit edges/).length, 0);
    // each stands where a stair block stood, and is cut like one: nothing in the upper front half
    for (const [x, y, z, p] of lit) {
      const q = off.model.pal[off.model.vox[x + off.model.W * (z + off.model.L * y)]];
      assert.match(q.id, /stairs/i);
      assert.ok(p.detail.reduce((n, { box: b }) => n + (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), 0) <= 3072);
    }
  }
});

test('ceiling lights two blocks long: the light\'s block and half of each beside it, level with the ceiling and as many as the framed ones', () => {
  const r = make({ ceilStyle: 'wide' }), m = r.model, wide = cells(r, /wide ceiling light/), at = new Set(wide.map(q => q.slice(0, 3).join()));
  assert.ok(wide.length > 12);
  for (const [x, y, z, p] of wide) {
    assert.equal(m.vox[x + m.W * (z + m.L * (y - 1))], 0, 'open below');
    for (const { box: b } of p.detail) assert.ok(b[1] >= 0 && b[4] <= 16);
  }
  // (three blocks to a light, the middle one where the framed light is)
  const framed = cells(make({ ceilStyle: 'framed' }), / in a frame$/).map(q => q.slice(0, 3).join());
  assert.equal(framed.filter(k => at.has(k)).length, wide.length / 3);
});

test('line colours: thin lines and slim bars take the colours chosen, full blocks and every other setting stay as they were', () => {
  assert.equal(DEFAULT().lineTint, 'own'); assert.equal(DEFAULT().barTint, 'own'); assert.equal(lineBlock('own'), null);
  for (const [k, [name, c]] of Object.entries(LINE_COLOURS)) { assert.ok(name); const b = lineBlock(k); assert.equal(b.color, c); assert.ok(b.dye >= 0 && b.dye <= 0xffffff); assert.equal(b.light, 0); }
  const own = make({ openLines: 'both' }), r = make({ openLines: 'both', lineTint: 'cyan', barTint: 'magenta' });
  const dyes = q => new Set(q.model.pal.flatMap(p => p?.detail ? p.detail.map(d => d.block.dye) : []));
  assert.ok(!dyes(own).has(lineBlock('cyan').dye) && dyes(r).has(lineBlock('cyan').dye) && dyes(r).has(lineBlock('magenta').dye));
  // the same places have detail, and nothing else moves
  for (let i = 0; i < r.model.vox.length; i++) { const a = own.model.pal[own.model.vox[i]], b = r.model.pal[r.model.vox[i]]; assert.equal(a?.id, b?.id); assert.equal(a?.meta, b?.meta); }
  // unlit, the colours stay and nothing gives light
  assert.ok(make({ lineTint: 'cyan', noLights: true }).model.pal.every(p => !p?.detail || p.detail.every(d => !d.block.light)));
});

test('names on the buildings: over their doors, outside, level with the wall, and none on a base of one building', () => {
  for (const o of [{ style: 'town', preset: 'Castle' }, { style: 'industrial', preset: 'Neo lab' }]) {
    const r = make({ ...o, width: 96, length: 96, rooms: 12, nameplates: 'white' }), lay = r.plan.lays[0], W = r.model.W, L = r.model.L;
    const names = cells(r, /a building's name/);
    assert.ok(names.length > 12);
    for (const [x, y, z] of names) {
      assert.ok(y > r.model.floorY + 2);
      let out = false, door = false;
      for (let a = -9; a <= 9; a++) for (const [u, w] of [[x + a, z], [x, z + a]]) if (u >= 0 && w >= 0 && u < W && w < L && lay.type[u + w * W] === DOOR) door = true;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (lay.type[x + a + (z + b) * W] === OUT) out = true;
      assert.ok(out && door);
    }
  }
  assert.equal(cells(make({ nameplates: 'white' }), /a building's name/).length, 0);
});

test('direction signs: whole boards hung over corridors under the ceiling, 3 blocks or more to walk under, mirrored on a mirrored plan', () => {
  for (const o of [{}, { height: 14 }, { height: 4 }]) {
    const r = make({ style: 'ring', width: 96, length: 96, rooms: 14, corridor: 4, symmetric: true, chamfer: false, wayFinding: 'white', ...o }), m = r.model, { W, L } = m, lay = r.plan.lays[0];
    const signs = cells(r, /Direction sign/), at = new Set(signs.map(q => q.slice(0, 3).join()));
    assert.ok(signs.length >= 12, `${signs.length}`);
    for (const [x, y, z] of signs) {
      assert.equal(lay.type[x + z * W], FLOOR); assert.equal(lay.spaces[lay.sid[x + z * W]].kind, 'corridor');
      assert.ok(y >= m.floorY + 4, 'room to walk under');
      let h = y; while (at.has(`${x},${h - 1},${z}`)) h--;
      for (let q = m.floorY + 1; q < h; q++) assert.equal(m.vox[x + W * (z + L * q)], 0);
      assert.ok(at.has(`${W - 1 - x},${y},${z}`) && at.has(`${x},${y},${L - 1 - z}`));
      // it hangs from something: up its board and rods, along the board, to the ceiling
      const seen = new Set([`${x},${y},${z}`]), todo = [[x, y, z]]; let held = false;
      while (todo.length) { const [a, b, c] = todo.pop(); if (!at.has(`${a},${b + 1},${c}`) && m.vox[a + W * (c + L * (b + 1))]) held = true; for (const [d, e, f] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const k = `${a + d},${b + e},${c + f}`; if (at.has(k) && !seen.has(k)) { seen.add(k); todo.push([a + d, b + e, c + f]); } } }
      assert.ok(held);
    }
  }
  assert.equal(cells(make({ style: 'ring', width: 96, length: 96, rooms: 14, corridor: 4 }), /Direction sign/).length, 0);
});

test('lights and signs: random bases with all of it on have no problem they did not have without', () => {
  let s = 8123; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296, names = Object.keys(presets(cat));
  for (let n = 0; n < 16; n++) {
    const S = { ...DEFAULT(), ...randomSettings(rand, names), fineDetail: 'tiles' };
    if (S.width * S.length > 11000) continue;
    S.palette = { ...presets(cat)[S.preset] };
    const list = o => { const r = compute({ ...S, ...o }, cat); return problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }); };
    const was = list({ stairLines: false });
    assert.deepEqual(list({ ceilStyle: 'wide', nameplates: 'lit', wayFinding: 'lit', lineTint: 'cyan', barTint: 'red' }).filter(q => !was.includes(q)), [], `${S.style} ${S.seed}`);
  }
});
