// Windows and arches (DETAIL-PLAN.md section 30): windows inside, round and traceried window heads, frames onto courtyards,
// ribs across corridors, arches between pillars and stained glass floors.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { randomSettings } from '../docs/js/randomize.js';
import { FLOOR, WALL, DOOR, COURT } from '../docs/js/layout.js';
import { archAt, RIB_STYLES } from '../docs/js/ribs.js';
import { glassMedal, DESIGN_NAMES } from '../docs/js/stained.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const make = (o = {}) => { const S = { ...DEFAULT(), style: 'ring', width: 80, length: 80, rooms: 14, roomH: 7, hubH: 7, corrH: 7, preset: 'White lab', fineDetail: 'tiles', detailLimit: 0, ...o }; S.palette = { ...presets(cat)[S.preset] }; return compute(S, cat); };
const cells = ({ model: m }, re) => { const out = []; for (let i = 0; i < m.vox.length; i++) { const p = m.pal[m.vox[i]]; if (p && re.test(p.label || '')) out.push([i % m.W, (i / (m.W * m.L)) | 0, ((i / m.W) | 0) % m.L, p]); } return out; };

test('windows inside: glass only in walls between the two kinds of space chosen, open on both sides, clear of doorways, and none when off', () => {
  assert.equal(DEFAULT().roomWindows, 'off');
  for (const style of ['ring', 'grid', 'spine']) for (const roomWindows of ['corridors', 'rooms', 'both']) {
    const r = make({ style, roomWindows, fineDetail: 'off', floors: 2, height: 6 }), off = make({ style, fineDetail: 'off', floors: 2, height: 6 }), m = r.model, { W, L } = m;
    assert.equal(off.model.panes, null);
    for (const i of m.panes) {
      const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0, k = m.storeys.findLastIndex(s => s.y < y), lay = r.plan.lays[k], T = (a, b) => lay.type[a + b * W];
      assert.equal(T(x, z), WALL); assert.ok(m.pal[m.vox[i]].flags & 1, 'glass');
      assert.ok(y >= m.storeys[k].y + 2);
      const [dx, dz] = T(x + 1, z) === FLOOR && T(x - 1, z) === FLOOR ? [1, 0] : [0, 1], sides = [1, -1].map(s => lay.spaces[lay.sid[x + s * dx + (z + s * dz) * W]]);
      assert.ok(sides[0] !== sides[1] && sides.every(s => s && !/vault|treasur/i.test(s.name)));
      const halls = sides.filter(s => s.kind === 'corridor').length;
      assert.ok(halls < 2 && (roomWindows !== 'rooms' || !halls) && (roomWindows !== 'corridors' || halls));
      for (const s of [1, -1]) assert.equal(m.vox[i + s * (dx + dz * W)], 0, 'nothing against it');
      for (let e = -4; e <= 4; e++) { const a = x + e * dz, b = z + e * dx; if (a >= 0 && b >= 0 && a < W && b < L) assert.notEqual(T(a, b), DOOR); }
    }
    if (roomWindows === 'both') assert.ok(m.panes.size > 40, `${style}: ${m.panes.size}`);
  }
  // sealed or underground: none, whatever the setting
  for (const o of [{ style: 'tomb', preset: 'Desert tomb' }, { style: 'pyramid' }]) assert.equal(make({ ...o, roomWindows: 'both' }).model.panes, null);
});

test('windows inside: mirrored on a mirrored plan, and with frames and stained glass like the outside ones', () => {
  const r = make({ roomWindows: 'both', symmetric: true, windowFrames: 'round', stainedGlass: 'church' }), m = r.model, { W, L } = m;
  assert.ok(m.panes.size > 40);
  for (const i of m.panes) {
    const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0;
    assert.ok(m.panes.has(W - 1 - x + W * (z + L * y)) && m.panes.has(x + W * (L - 1 - z + L * y)));
    assert.match(m.pal[m.vox[i]].label, /stained glass/);
  }
});

test('window frames: courtyard windows have them too, and round and traceried heads close the corners and leave glass below', () => {
  for (const windowFrames of ['round', 'tracery']) {
    const r = make({ windows: 'tall', windowFrames, courtyard: 'open' }), lay = r.plan.lays[0], W = r.model.W, list = cells(r, /with a frame$/), at = new Map(list.map(q => [q.slice(0, 3).join(), q[3]]));
    const court = list.filter(([x, , z]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => lay.type[x + a + (z + b) * W] === COURT));
    assert.ok(court.length > 8, `${court.length}`);
    const glass = p => p.detail.filter(d => d.block.flags & 1).reduce((n, { box: b }) => n + (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), 0);
    let heads = 0;
    for (const [x, y, z, p] of list) if (!at.has(`${x},${y + 1},${z}`) && at.has(`${x},${y - 1},${z}`)) { heads++; assert.ok(glass(p) < glass(at.get(`${x},${y - 1},${z}`)), 'more stone in the head'); assert.ok(glass(at.get(`${x},${y - 1},${z}`)) > 0); }
    assert.ok(heads > 8);
  }
});

test('ribs across corridors: from wall to wall under the ceiling, 3 blocks clear in the middle, mirrored, in every style', () => {
  for (const ribs of RIB_STYLES) for (const o of [{}, { chamfer: false }, { corrH: 5 }]) {
    const r = make({ ribs, symmetric: true, ...o }), m = r.model, { W, L } = m, lay = r.plan.lays[0], list = cells(r, /^Arched rib$/), at = new Set(list.map(q => q.slice(0, 3).join()));
    assert.ok(list.length > 40, `${ribs}: ${list.length}`);
    for (const [x, y, z] of list) {
      assert.equal(lay.type[x + z * W], FLOOR); assert.equal(lay.spaces[lay.sid[x + z * W]].kind, 'corridor');
      assert.ok(y > m.floorY + 3, 'room to walk under');
      let up = y; while (at.has(`${x},${up + 1},${z}`)) up++;
      assert.ok(m.vox[x + W * (z + L * (up + 1))], 'it meets the ceiling');
      assert.ok(at.has(`${W - 1 - x},${y},${z}`) && at.has(`${x},${y},${L - 1 - z}`));
    }
  }
  assert.equal(cells(make(), /^Arched rib$/).length, 0);
});

test('arches: every size is the same from both ends, joins up from block to block and is open in the middle', () => {
  const m = { body: 'body', frame: 'frame', line: 'line' };
  for (const style of RIB_STYLES) for (let w = 2; w <= 9; w++) for (let rows = 1; rows <= Math.min(3, Math.ceil(w / 2)); rows++) {
    const block = Array.from({ length: w }, (_, i) => Array.from({ length: rows }, (_, r) => archAt(style, w, rows, i, r, true, 0, m)));
    const solid = (u, h) => !!block[u >> 4][rows - 1 - (h >> 4)](7, h & 15, u & 15);
    for (let u = 0; u < 16 * w; u++) {
      for (let h = 0; h < 16 * rows; h++) { assert.equal(solid(u, h), solid(16 * w - 1 - u, h)); if (h && solid(u, h - 1)) assert.ok(solid(u, h), 'no gap above stone'); }
      assert.ok(solid(u, 16 * rows - 1), 'whole along the top');
    }
    assert.ok(!solid(8 * w, 0) && solid(0, 0));
  }
});

test('arches between pillars: in pillared tomb halls and under floors on pillars, each held at both ends', () => {
  for (const o of [{ style: 'tomb', width: 72, length: 72, rooms: 9, cryptHalls: true, preset: 'Desert tomb' }, { style: 'grid', width: 64, length: 64, rooms: 9, floors: 2, overhang: 4 }]) for (const pillarArches of RIB_STYLES) {
    const r = make({ ...o, pillarArches }), off = make(o), m = r.model, { W, L } = m, list = cells(r, /^Arch between pillars$/), at = new Set(list.map(q => q.slice(0, 3).join()));
    assert.ok(list.length > 60, `${o.style}: ${list.length}`);
    for (const [x, y, z] of list) {
      assert.equal(off.model.vox[x + W * (z + L * y)], 0, 'it stood empty');
      let up = y; while (at.has(`${x},${up + 1},${z}`)) up++;
      assert.ok(m.vox[x + W * (z + L * (up + 1))], 'something above');
    }
  }
});

test('stained glass floors: level with the floor, the same from all four sides, lit from below unless lights are off', () => {
  for (const kind of DESIGN_NAMES) for (const n of [3, 4, 7]) {
    const at = (x, z) => glassMedal(kind, n, n, x >> 4, z >> 4)?.(x & 15, z & 15) ?? null, N = 16 * n - 1, seen = new Set();
    for (let z = 0; z <= N; z += 3) for (let x = 0; x <= N; x += 2) { const g = at(x, z); seen.add(g); for (const q of [at(N - x, z), at(x, N - z), at(z, x)]) assert.equal(q === 'lead', g === 'lead'); }
    assert.ok(seen.has('rim') && seen.has(null) && seen.size > 4, `${kind} ${n}`);
  }
  for (const noLights of [false, true]) {
    const list = cells(make({ medallions: 'glass', noLights }), /a stained glass floor/);
    assert.ok(list.length > 100);
    for (const [, , , p] of list) { assert.ok(p.detail.every(({ box: b }) => b[4] <= 16)); assert.equal(p.detail.reduce((n, { box: b }) => n + (b[3] - b[0]) * (b[4] - b[1]) * (b[5] - b[2]), 0), 4096); if (noLights) assert.ok(p.detail.every(d => !d.block.light)); }
    if (!noLights) assert.ok(list.some(([, , , p]) => p.detail.some(d => d.block.light > 0)));
  }
});

test('windows and arches: random bases with all of it on have no problem they did not have without', () => {
  let s = 4711; const rand = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296, names = Object.keys(presets(cat));
  for (let n = 0; n < 16; n++) {
    const S = { ...DEFAULT(), ...randomSettings(rand, names), fineDetail: 'tiles', detailLimit: 0 };
    if (S.width * S.length > 11000) continue;
    S.palette = { ...presets(cat)[S.preset] };
    const list = o => { const r = compute({ ...S, ...o }, cat); return problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }); };
    const was = list({ roomWindows: 'off' });
    assert.deepEqual(list({ roomWindows: 'both', windowFrames: 'tracery', stainedGlass: 'theme', ribs: RIB_STYLES[n % 3], pillarArches: RIB_STYLES[(n + 1) % 3], medallions: 'glass' }).filter(q => !was.includes(q) && !/tiles, which may slow/.test(q)), [], `${S.style} ${S.seed}`);
  }
});
