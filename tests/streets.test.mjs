// Tunnels in place of streets (DETAIL-PLAN.md section 41).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems, isSymmetric } from '../docs/js/check.js';
import { formState } from '../docs/js/settings.js';
import { FLOOR, WALL, DOOR, GROUND, generate } from '../docs/js/layout.js';
import { STREET_STYLES } from '../docs/js/streets.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8'))), themes = presets(cat);
const base = (o = {}) => { const S = { ...DEFAULT(), width: 90, length: 80, rooms: 10, corridor: 3, seed: 7, fineDetail: 'tiles', detailLimit: 0, ...o }; S.palette = { ...themes[S.preset] }; return S; };
const found = (S, r) => problems(r.plan.lays, r.model, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror, noLights: S.noLights }).filter(t => !/tiles, which|room for a tunnel/.test(t));
// every cell that can be walked to from the first tunnel without going outside
const walk = l => { const seen = new Set(), s = l.spaces.find(q => q.street && q.area), st = [s.rects[0].x0 + l.W * s.rects[0].z0]; while (st.length) { const i = st.pop(); if (seen.has(i) || l.type[i] !== FLOOR && l.type[i] !== DOOR) continue; seen.add(i); st.push(i + 1, i - 1, i + l.W, i - l.W); } return seen; };

test('tunnels in place of streets: from one front door to every other under glass, the roads gone, floors above without them', () => {
  assert.equal(DEFAULT().tunnelStreets, 'off');
  const shown = o => !formState({ ...DEFAULT(), fineDetail: 'tiles', ...o }).hidden.tunnelStreetsF;
  for (const style of STREET_STYLES) assert.ok(shown({ style }), style);
  assert.ok(!shown({ style: 'ring' }) && !shown({ style: 'castle' }) && !shown({ style: 'city', fineDetail: 'off' }));
  for (const [i, style] of STREET_STYLES.entries()) {
    const o = { style, floors: 1 + i % 2, storeyH: 6, preset: ['White lab', 'Castle', 'Tidecaller'][i % 3] }, S = base({ ...o, tunnelStreets: 'theme' }), r = compute(S, cat), [l, up] = r.plan.lays, off = compute(base(o), cat);
    const tubes = l.spaces.filter(s => s.street && s.area), seen = walk(l), rooms = l.spaces.filter(s => s.bld != null && s.area), left = new Set(l.entrances.filter(e => !e.gate).map(e => l.spaces[e.space].bld));
    assert.ok(tubes.length > 2, style); assert.ok(left.size <= rooms.length / 5, `${style}: ${left.size} left out`);
    for (const s of [...tubes, ...rooms]) if (!left.has(s.bld)) assert.ok(seen.has(l.sid.findIndex((q, j) => q === s.id && l.type[j] === FLOOR)), `${style}: ${s.name}`);
    assert.ok(![...l.ground].some(g => g === GROUND.ROAD || g === GROUND.LINE), 'lawn'); assert.ok(l.entrances.some(e => e.gate), 'a way in');
    if (up) assert.ok(!up.spaces.some(s => s.street && s.area) && rooms.every(s => up.spaces[s.id].area === s.area), 'upstairs');
    assert.ok(r.model.pal.reduce((a, q, n) => a + (q?.label === 'Tunnel' ? r.model.counts[n] : 0), 0) > 200); assert.ok(!off.plan.lays[0].spaces.some(s => s.street));
    const was = found(base(o), off); assert.deepEqual(found(S, r).filter(t => !was.includes(t)), [], style);
  }
});

test('tunnels in place of streets: mirrored plans stay mirrored, every base keeps a way in, and random towns bring no new problems', () => {
  let s = 20261; const rnd = n => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) % n; let built = 0, left = 0, twins = 0;
  for (let n = 0; n < 150; n++) {
    const S = { style: STREET_STYLES[n % 6], width: 60 + rnd(110), length: 60 + rnd(110), seed: 1 + rnd(99999), rooms: 4 + rnd(24), corridor: 2 + rnd(5), door: 1 + rnd(4), floors: 1 + n % 3, storeyH: 6, symmetric: n % 5 === 3, fineDetail: 'tiles' };
    const off = generate(S), l = generate({ ...S, tunnelStreets: 'theme' }), what = JSON.stringify(S), tubes = l.spaces.filter(q => q.street && q.area);
    assert.deepEqual(l.unreachable, off.unreachable, what); if (S.symmetric && isSymmetric(off)) assert.ok(isSymmetric(l), what);
    if (!tubes.length) { assert.ok(!l.entrances.some(e => e.gate)); if (off.entrances.length > 1) assert.ok(l.warnings.some(w => /no room for tunnels/.test(w)), what); continue; }
    assert.ok(l.entrances.length > 0, what); twins += S.symmetric ? 1 : 0; built += off.entrances.length; left += l.entrances.filter(e => !e.gate).length;
    // (and no front door has a tunnel's wall across it)
    for (const e of l.entrances) { const [a, b] = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }[e.side]; assert.ok(e.cells.some(([x, z]) => l.type[x + a + l.W * (z + b)] !== WALL), `${what}: ${e.cells[0]}`); }
    const seen = walk(l); for (const q of tubes) assert.ok(seen.has(q.rects[0].x0 + l.W * q.rects[0].z0), `${what}: every tunnel joined`);
  }
  assert.ok(twins > 8); assert.ok(left < built * 0.12, `${left} of ${built} left out`);
});

test('tunnels run into each other: the floor of each is all its own, the crossings stay open, and a way in from outside is a portal', () => {
  for (const style of STREET_STYLES) for (const seed of [1, 7, 11]) for (const o of [{}, { symmetric: true }]) {
    const l = generate({ ...base({ style, seed, width: 124, length: 96, rooms: 13, corridor: 5, ...o }), tunnelStreets: 'tube' });
    for (const s of l.spaces) if (s.street && s.area) { const [q] = s.rects; for (let z = q.z0; z <= q.z1; z++) for (let x = q.x0; x <= q.x1; x++) assert.equal(l.sid[x + l.W * z], s.id, `${style} ${seed}: ${JSON.stringify(q)}`); }
  }
  for (const tunnelStreets of ['tube', 'arcade', 'shell']) {
    const S = base({ lanterns: 'both', style: 'city', seed: 11, width: 124, length: 96, rooms: 13, corridor: 5, door: 4, floors: 1, tunnelStreets }), r = compute(S, cat), m = r.model, l = r.plan.lays[0], Y = m.storeys[0].y, at = (x, y, z) => m.pal[m.vox[x + m.W * (z + m.L * y)]];
    const street = i => l.type[i] === FLOOR && l.spaces[l.sid[i]]?.street; let met = 0, gates = 0, glass = 0;
    for (let z = 1; z < l.L - 1; z++) for (let x = 1; x < l.W - 1; x++) {
      const i = x + l.W * z; if (l.type[i] !== DOOR) continue;
      const pair = [[1, l.W], [l.W, 1]].find(([d]) => street(i - d) && street(i + d)); if (!pair) continue;
      // (in the middle of the way from one to the other: nothing up to the glass, and no whole block above it)
      if ([-2, -1, 1, 2].every(k => l.type[i + k * pair[1]] === DOOR)) { met++; for (let y = 1; y <= 3; y++) assert.ok(!at(x, Y + y, z), `${tunnelStreets}: open at ${x} ${z}`); }
      for (let y = 1; y < 9; y++) { const q = at(x, Y + y, z); assert.ok(!q || q.detail, `${tunnelStreets}: ${q?.label} over the way through`); if (q) glass++; }
    }
    for (const e of l.entrances) if (e.gate) { gates++; const [x, z] = e.cells[e.cells.length >> 1]; assert.ok(!at(x, Y + 1, z) && !at(x, Y + 2, z), 'the way in'); assert.ok([4, 5, 6, 7, 8].some(y => at(x, Y + y, z)?.label === 'Tunnel'), 'its fanlight'); }
    for (let i = 0; i < l.type.length; i++) if (street(i)) for (let y = 1; y < 6; y++) assert.ok(at(i % l.W, Y + y, (i / l.W) | 0)?.label !== 'Wall lantern', 'no lantern on the glass');
    assert.ok(met > 5 && gates > 0 && glass > 20, tunnelStreets);
    assert.ok(new Set(m.pal.filter(q => q?.label === 'Tunnel').map(q => JSON.stringify(q.detail.map(d => [d.box, d.block.id, d.block.meta, d.block.dye])))).size === m.pal.filter(q => q?.label === 'Tunnel').length, 'what is alike is one entry');
  }
});
