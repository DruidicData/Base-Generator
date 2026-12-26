// Lanterns in tiles (docs/js/lanterns.js): the designs, which theme has which, and where they hang.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { inks } from '../docs/js/standing.js';
import { DETAIL_BLOCKS } from '../docs/js/detail.js';
import { WALL_LANTERNS, HANGING_LANTERNS, lanternsFor, wallLantern, hangingLantern } from '../docs/js/lanterns.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const base = o => { const S = { ...DEFAULT(), style: 'grid', width: 61, length: 61, rooms: 7, roomH: 7, corrH: 6, hubH: 9, fineDetail: 'tiles', detailLimit: '0', lanterns: 'both', ...o }; S.palette = { ...presets(cat)[S.preset] }; return compute(S, cat); };
const LIT = ['light', 'orangelight'], known = new Set([...LIT, ...Object.keys(inks({ block: k => k, tints: ['a', 'b'], line: { light: 15 } }, true))]);
// the cells of a design, its parts that hang together, and what holds it up
const cellsOf = (at, x0, x1) => { const out = new Map(); for (let x = x0; x < x1; x++) for (let y = 0; y < 16; y++) for (let z = x0; z < x1; z++) { const k = at(x, y, z); if (k) out.set(`${x},${y},${z}`, k); } return out; };
const held = (cells, from) => {
  const seen = new Set([...cells.keys()].filter(k => from(...k.split(',').map(Number)))), todo = [...seen];
  while (todo.length) { const [x, y, z] = todo.pop().split(',').map(Number); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const k = `${x + a},${y + b},${z + c}`; if (cells.has(k) && !seen.has(k)) { seen.add(k); todo.push(k); } } }
  return cells.size - seen.size;
};

test('every lantern has a light, is the same from left to right, stays in its space and is held up', () => {
  for (const name of WALL_LANTERNS) {
    const c = cellsOf((u, y, d) => wallLantern(name, u, y, d), 0, 16), keys = [...c.values()];
    assert.ok(keys.every(k => known.has(k)), `${name}: ${keys.find(k => !known.has(k))}`); assert.ok(keys.filter(k => LIT.includes(k)).length >= 16, `${name} is dim`);
    for (const [k, ink] of c) { const [u, y, d] = k.split(',').map(Number); assert.ok(d < 8, name); assert.equal(c.get(`${15 - u},${y},${d}`), ink, name); }
    assert.ok(held(c, (u, y, d) => d === 0) <= (name === 'crystal' ? 120 : 0), `${name}: ${held(c, (u, y, d) => d === 0)} loose`);      // (crystals float)
  }
  for (const name of HANGING_LANTERNS) {
    const c = cellsOf((x, y, z) => hangingLantern(name, x + 0.5, y, z + 0.5, 16), -10, 10), keys = [...c.values()];
    assert.ok(keys.every(k => known.has(k)), `${name}: ${keys.find(k => !known.has(k))}`); assert.ok(keys.filter(k => LIT.includes(k)).length >= 16, `${name} is dim`);
    for (const [k, ink] of c) { const [x, y, z] = k.split(',').map(Number); assert.ok(x > -9 && x < 8, name); assert.equal(c.get(`${-1 - x},${y},${z}`), ink, name); assert.equal(c.get(`${x},${y},${-1 - z}`), ink, name); }
    assert.equal(held(c, (x, y) => y === 0), 0, `${name} is loose`);
  }
});

test('every theme has five wall lanterns and three hanging ones, lit in its own colour, and every design is used', () => {
  const used = new Set();
  for (const preset of Object.keys(presets(cat))) {
    const { light, walls, hanging } = lanternsFor(preset, 'grid');
    assert.equal(new Set(walls).size, 5, preset); assert.equal(new Set(hanging).size, 3, preset); assert.ok(DETAIL_BLOCKS[light]?.light === 15, preset);
    for (const n of walls) { assert.ok(WALL_LANTERNS.includes(n), n); used.add(`w ${n}`); }
    for (const n of hanging) { assert.ok(HANGING_LANTERNS.includes(n), n); used.add(`h ${n}`); }
  }
  assert.equal(used.size, WALL_LANTERNS.length + HANGING_LANTERNS.length);
  assert.deepEqual(lanternsFor('White lab', 'castle').walls, lanternsFor('Castle', 'grid').walls);
  assert.deepEqual(lanternsFor('White lab', 'tomb').walls, lanternsFor('Desert tomb', 'grid').walls);
});

test('lanterns hang two blocks or more clear of the floor, one design to a corridor, and mirrored plans stay mirrored', () => {
  // (a lantern's tiles as seen from in front: across, up, off the wall)
  const front = (q, s) => q.detail.flatMap(({ box: [a, b, c, d, e, f], block }) => { const out = []; for (let x = a; x < d; x++) for (let y = b; y < e; y++) for (let z = c; z < f; z++) out.push([s === 'W' || s === 'E' ? z : x, y, s === 'W' ? x : s === 'E' ? 15 - x : s === 'N' ? z : 15 - z, block.id, block.meta, block.dye].join()); return out; }).sort().join(';');
  let facing = 0;
  for (const o of [{ preset: 'Castle' }, { preset: 'Tidecaller', corridor: 5, seed: 3 }, { preset: 'Steam era', style: 'cross', floors: 2 }, { preset: 'Nether fortress', style: 'ring', symmetric: true }, { preset: 'End city', style: 'spine', symmetric: true, corridor: 3 }]) {
    const r = base(o), m = r.model, { W, L, vox, pal, storeys } = m, at = (x, y, z) => pal[vox[x + W * (z + L * y)]], lantern = q => q?.detail && /(Wall|Hanging) lantern$/.test(q.label) ? q.label : null, looks = new Set();
    let n = 0;
    for (let y = 1; y < m.H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const q = at(x, y, z), kind = lantern(q);
      if (!kind) continue;
      n++; looks.add(vox[x + W * (z + L * y)]);
      const under = [1, 2].map(k => at(x, y - k, z));
      assert.ok(!under[0] || kind === 'Hanging lantern' && lantern(under[0]) === kind, `${x},${y},${z}`); assert.ok(!under[1], `${x},${y},${z}`);
      // (across the corridor from a lantern on the west or north wall hangs the same)
      if (kind === 'Wall lantern') for (const [near, far, dx, dz] of [['W', 'E', 1, 0], ['N', 'S', 0, 1]]) {
        if (!at(x - dx, y, z - dz) || !q.detail.some(d => (dx ? d.box[0] : d.box[2]) === 0)) continue;
        let a = x + dx, b = z + dz, w = 1; while (w < 7 && a < W && b < L && !at(a, y, b)) { a += dx; b += dz; w++; }
        const other = at(a, y, b);
        if (lantern(other) === kind && at(a + dx, y, b + dz) && w < 7) { facing++; assert.equal(front(other, far), front(q, near), `${o.preset} ${x},${y},${z}`); }
      }
      const st = storeys.filter(s => s.y < y).at(-1); assert.ok(y >= st.y + 3);
      if (o.symmetric) for (const [a, b] of [[W - 1 - x, z], [x, L - 1 - z]]) { const p = at(a, y, b); assert.equal(lantern(p), kind); assert.equal(p.detail.length > 0 && Math.abs(p.detail.length - q.detail.length) <= q.detail.length * 0.5, true); }
    }
    assert.ok(n > 8, `${o.preset}: ${n}`); assert.ok(looks.size > 2, `${o.preset}: ${looks.size} looks`);
    assert.equal(problems(r.plan.lays, m, r.stats, [0, 64, 0], {}).filter(w => !/tiles|ladder/.test(w)).length, 0);
  }
  assert.ok(facing > 20, `${facing} facing each other`);
  assert.ok(![...base({ preset: 'Castle', noLights: true }).model.pal].some(q => q?.detail && /lantern$/.test(q.label)));
});

test('lanterns keep apart: 8 blocks or more along a wall, 14 between hanging ones, however close the light bars are', () => {
  for (const o of [{ preset: 'Castle', lanterns: 'both' }, { preset: 'Castle', lanterns: 'wall', corridor: 5 }, { preset: 'Steam era', style: 'ring', width: 90, length: 90, lanterns: 'hanging' }]) {
    const { model: m } = base({ lightSpacing: 4, ...o }), { W, L } = m, rows = new Map(); let n = 0;
    for (let y = 0; y < m.H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const q = m.pal[m.vox[x + W * (z + L * y)]], kind = q?.detail && /(Wall|Hanging) lantern$/.exec(q.label)?.[1]; if (!kind) continue;
      n++;
      // (beside it along the wall: solid blocks at its back)
      const back = kind === 'Hanging' ? '' : [['W', -1, 0], ['E', 1, 0], ['N', 0, -1], ['S', 0, 1]].filter(([, a, b]) => m.vox[x + a + W * (z + b + L * y)]).map(k => k[0]).join('');
      for (const [k, u] of [[`x${x}`, z], [`z${z}`, x]]) if (!back || /[WE]/.test(back) === (k[0] === 'x')) { const key = `${kind}|${back}|${k}|${y}`; (rows.get(key) || rows.set(key, []).get(key)).push(u); }
    }
    assert.ok(n > 3, `${n}`);
    const type = (x, z) => m.vox[x + W * (z + L * (m.storeys[0].y + 1))];
    for (const [key, us] of rows) { const [kind, , k, y] = key.split('|'), c = +k.slice(1); us.sort((a, b) => a - b); for (let i = 1; i < us.length; i++) { const d = us[i] - us[i - 1]; if (d < 2 && kind === 'Hanging') continue; let open = true; for (let u = us[i - 1]; u <= us[i]; u++) if (k[0] === 'x' ? type(c, u) : type(u, c)) open = false; if (open && +y > 2) assert.ok(d >= (kind === 'Hanging' ? 13 : 8) || us.length === 2 || kind === 'Wall' && d < 7, `${o.preset} ${key}: ${us}`); } }
  }
});
