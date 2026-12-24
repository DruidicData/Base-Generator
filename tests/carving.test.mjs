// Carved detail (docs/js/carving.js): room signs, floor borders, pillars, window frames, panels, railings and vents.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { randomSettings } from '../docs/js/randomize.js';
import { schematicNBT } from '../docs/js/schematic.js';
import { formState } from '../docs/js/settings.js';
import { turnModel } from '../docs/js/turn.js';
import { boxAt, volume, depth, along } from '../docs/js/detail.js';
import { cleanName, layOut, textWidth, pixel } from '../docs/js/carving.js';
import { picture, bandKind, bandCount, runsOneWay, BAND_NAMES, PANEL_COUNT, RING_COUNT, COLUMN_COUNT, CREST_COUNT, SMALL_COUNT, LINK_COUNT, LIT, LETTER, board } from '../docs/js/hud.js';
import { roomKey } from '../docs/js/plans.js';
import { FLOOR } from '../docs/js/layout.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const OFF = { roomSigns: 'off', floorBorder: 'off', windowFrames: 'off', pillarCarve: 'plain', wallPanels: 'off', bandPattern: 'off', doorCrest: false, skirtLines: false, thinRails: false, roofVents: false };
const ALL = { roomSigns: 'white', floorBorder: 'lines', windowFrames: 'pointed', pillarCarve: 'bands', wallPanels: 'plain', bandPattern: 'key', doorCrest: true, skirtLines: true, thinRails: true, roofVents: true };
const TECH = { ...ALL, roomSigns: 'lit', floorBorder: 'circuit', windowFrames: 'cross', pillarCarve: 'tech', wallPanels: 'mix', bandPattern: 'mix' };
const NAMES = /tech band|tech panel|tech strip|door crest|room sign|floor border|with a frame|panel moulding|with carving|key pattern|skirting line|Thin railing|Roof vent/;
const rand = seeded(83), names = Object.keys(presets(cat)), plans = [], done = new Map();
while (plans.length < 6) {
  const S = { ...DEFAULT(), ...randomSettings(rand, names, {}), noLights: false, fineDetail: 'tiles', detailLimit: '0' };
  S.palette = { ...presets(cat)[S.preset] };
  if (S.width * S.length < 9000) plans.push(S);
}
const make = (k, o) => { const key = k + JSON.stringify(o); if (!done.has(key)) done.set(key, compute({ ...plans[k], ...o }, cat)); return done.get(key); };
const carved = m => m.pal.map((p, v) => [p, v]).filter(([p, v]) => p && p.detail && NAMES.test(p.label) && m.counts[v]);
// one plain base with rooms on two floors
const base = o => { const S = { ...DEFAULT(), style: 'grid', width: 48, length: 40, floors: 2, fineDetail: 'tiles', detailLimit: '0', ...OFF, ...o }; S.palette = { ...presets(cat)[S.preset] }; return compute(S, cat); };

test('carved detail: off by default, and nothing is carved while Fine detail is off', () => {
  const d = DEFAULT();
  for (const [k, v] of Object.entries(OFF)) assert.equal(d[k], v, k);
  const bytes = o => Buffer.from(schematicNBT(make(0, o).model));
  assert.ok(bytes({ fineDetail: 'off', ...ALL }).equals(bytes({ fineDetail: 'off', ...OFF })));
  const h = q => { const s = formState({ ...d, ...q }).hidden; return Object.keys(OFF).filter(k => s[k + 'F']); };
  assert.deepEqual(h({}), Object.keys(OFF)); assert.deepEqual(h({ fineDetail: 'tiles' }), []);
  assert.equal(formState({ ...d, fineDetail: 'tiles', pillarCarve: 'flutes' }).hidden.pillarLinesF, true);
});

test('carved detail: tiles stay inside their block without overlapping, walls keep a solid core, and only railings and vents are more than a cut (random bases)', () => {
  for (const set of [ALL, TECH]) plans.forEach((S, k) => {
    const a = make(k, set).model, b = make(k, OFF).model, WL = a.W * a.L;
    const list = carved(a);
    assert.ok(list.length > 5, `${S.style}: ${list.length}`);
    for (const [p] of list) {
      for (const [i, { box: q }] of p.detail.entries()) {
        assert.ok(q.every(v => Number.isInteger(v) && v >= 0 && v <= 16) && volume(q) > 0);
        for (const { box: r } of p.detail.slice(i + 1)) assert.ok(![0, 1, 2].every(j => q[j] < r[j + 3] && r[j] < q[j + 3]), p.label);
      }
      if (!/Thin railing|Roof vent|with a frame/.test(p.label)) for (let y = 0; y < 16; y++) for (let z = 4; z < 12; z++) for (let x = 4; x < 12; x++) if (!/floor border/.test(p.label) || y < 15) assert.ok(boxAt(p, x, y, z), p.label);
      if (/floor border/.test(p.label)) assert.equal(p.detail.reduce((n, d) => n + volume(d.box), 0), 4096);
    }
    // open space stays open, but for the vents on the roofs, and what was there still is
    const vent = new Set(list.filter(([p]) => p.label === 'Roof vent').map(([, v]) => v));
    for (let i = 0; i < a.vox.length; i++) {
      const was = i < b.vox.length ? b.vox[i] : 0;
      if (vent.has(a.vox[i])) assert.ok(!was && a.vox[i - WL]); else assert.equal(!a.vox[i], !was, `${S.style} at ${i}`);
    }
  });
});

test('carved detail: no floor turns dark and no slope seam is added, borders and tight corners included (random bases)', () => {
  for (const set of [ALL, TECH]) plans.forEach((S, k) => {
    const a = make(k, set), b = make(k, OFF);
    assert.ok(a.stats.dark <= b.stats.dark, S.style); assert.equal(a.model.seams.length, b.model.seams.length);
  });
  // where a fence shuts a strip of border off from every other floor, the border gives way to a light
  const r = seeded(9), all = Object.keys(presets(cat));
  let S;
  for (let n = 0; n < 94;) { S = { ...DEFAULT(), ...randomSettings(r, all, {}) }; if (S.width * S.length <= 8100) n++; }
  S.palette = { ...presets(cat)[S.preset] };
  assert.equal(compute({ ...S, fineDetail: 'tiles', detailLimit: '0', floorBorder: 'lines' }, cat).stats.dark, 0);
});

test('carved detail: a room sign spells the room\'s name, from left to right, on every side of a wall', () => {
  assert.equal(cleanName('Café  “Nord” – 2'), 'CAFE NORD - 2');
  const pictures = name => layOut(cleanName(name)).map(t => ({ t, q: board(t.n, t.rows, t.emblem ? 0 : -1, t.lines, pixel) }));
  const ink = q => Array.from({ length: q.H }, (_, y) => Array.from({ length: q.W }, (_, x) => q.px[x + q.W * y] === LETTER ? '#' : '.').join('')).join('\n');
  for (const n of ['UP', 'MAIN HALL', 'SOUTH-WEST ROOM 12', 'A VERY LONG NAME FOR A ROOM INDEED', 'WWWWWWWWWWWWWWWWWWWWWWWW']) for (const { t, q } of pictures(n)) {
    assert.ok(t.n <= 4 && t.rows <= 2 && t.lines.length);
    const rows = ink(q).split('\n');
    for (const l of t.lines) {
      // every letter whole and on the board, clear of the emblem
      assert.ok(l.x >= (t.emblem ? 17 : 3) && l.x + textWidth(l.s) * l.size <= 16 * t.n - 1 && l.y >= 2 && l.y + 5 * l.size <= 16 * t.rows - 1, `${n}: ${JSON.stringify(l)}`);
      for (let r = 0; r < 5 * l.size; r++) for (let u = 0; u < textWidth(l.s) * l.size; u++) assert.equal(rows[l.y + r][l.x + u] === '#', pixel(l.s, Math.floor(u / l.size), Math.floor(r / l.size)), `${n} ${t.rows}`);
    }
  }
  // (large letters when it fits, with a compass name shortened if it must be)
  assert.equal(layOut('MAIN HALL')[0].lines[0].size, 2); assert.equal(layOut('NORTH-WEST ROOM')[0].lines.map(l => l.s).join(' '), 'NW ROOM');
  // every board in the build, as its letters' pixels seen from the front
  const boards = ({ model: m }) => {
    const { W, L, vox, pal } = m, out = [], at = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L ? 0 : vox[x + W * (z + L * y)], seen = new Set();
    const sign = v => v && pal[v].detail && /room sign/.test(pal[v].label);
    for (let i = 0; i < vox.length; i++) if (sign(vox[i])) for (const [s, dx, dz, rx, rz] of [['S', 0, 1, 1, 0], ['N', 0, -1, -1, 0], ['E', 1, 0, 0, -1], ['W', -1, 0, 0, 1]]) {
      const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0;
      const face = (c, r, u, h) => { const w = rx + rz > 0 ? u : 15 - u, [a, b] = dx ? [dx > 0 ? 15 : 0, w] : [w, dz > 0 ? 15 : 0], q = at(x + rx * c, y + r, z + rz * c); assert.ok(!depth(s, a, b) && along(s, a, b) === w); return sign(q) ? boxAt(pal[q], a, h, b).block.label : null; };
      const on = (c, r) => { if (at(x + rx * c + dx, y + r, z + rz * c + dz)) return false; const seen = new Set(); for (let u = 0; u < 16; u++) for (let h = 0; h < 16; h++) seen.add(face(c, r, u, h)); return seen.size > 1 && seen.has('Black Concrete'); };
      if (!on(0, 0) || on(-1, 0) || on(0, -1)) continue;       // (from its lowest left block)
      let n = 1, rows = 1; while (on(n, 0)) n++; while (on(0, rows)) rows++;
      out.push({ s, ink: Array.from({ length: 16 * rows }, (_, r) => Array.from({ length: 16 * n }, (_, u) => face(u >> 4, rows - 1 - (r >> 4), u & 15, 15 - (r & 15)) === 'White Concrete' ? '#' : '.').join('')).join('\n') });
    }
    return out;
  };
  // (on walls that aren't white, so only the letters are)
  const one = base({ roomSigns: 'white', preset: 'Neo lab' }), wanted = new Map(one.plan.lays.flatMap(l => l.spaces).flatMap(s => pictures(s.name).map(({ q }) => [ink(q), s.name]))), found = boards(one), seen = new Set();
  for (const b of found) { const name = wanted.get(b.ink); assert.ok(name, b.s + '\n' + b.ink); seen.add(name); }
  assert.ok(seen.size >= 4, [...seen].join()); assert.ok(new Set(found.map(b => b.s)).size >= 3);
  // a renamed room's sign follows
  const roomNames = Object.fromEntries(one.plan.lays.flatMap((l, k) => l.spaces.map(q => [roomKey(k, q.origName || q.name), 'Zoo 7']))), zoo = new Set(pictures('Zoo 7').map(({ q }) => ink(q)));
  const again = boards(base({ roomSigns: 'white', preset: 'Neo lab', roomNames }));
  assert.ok(again.length > 3 && again.every(b => zoo.has(b.ink)));
});

test('carved detail: a floor border runs along every wall of a room, in one colour, and never in a doorway or corridor', () => {
  const { model: m, plan } = base({ floorBorder: 'lines' }), { W, L, vox, pal } = m, l = plan.lays[0], y = m.floorY | 0;
  let n = 0;
  for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
    const i = x + W * z, p = pal[vox[i + W * L * y]], sp = l.type[i] === FLOOR ? l.spaces[l.sid[i]] : null;
    if (!p || !/floor border/.test(p.label)) continue;
    n++;
    assert.ok(sp && sp.kind !== 'corridor');
    for (let v = 0; v < 15; v++) assert.equal(boxAt(p, 7, v, 7).block.id, p.detail[0].block.id);
  }
  assert.ok(n > 30, String(n));
});

test('carved detail: four turns give the build back, letters and all', () => {
  const { model: m } = base(TECH);
  let t = m;
  for (let i = 0; i < 4; i++) t = turnModel(t, 1);
  assert.ok(Buffer.from(schematicNBT(t)).equals(Buffer.from(schematicNBT(m))));
});

test('carved detail: Amount and the limit leave out whole kinds, wall details before the signs', () => {
  const kinds = m => new Set(carved(m).map(([p]) => p.label.match(NAMES)[0]));
  const all = base(ALL).model, few = base({ ...ALL, detailAmount: 'focal' }).model, tiles = m => m.pal.reduce((n, p, i) => n + (p?.detail ? p.detail.length * m.counts[i] : 0), 0), some = base({ ...ALL, detailLimit: String(tiles(all) - 50) }).model;
  assert.ok(few.details < all.details);
  assert.ok(tiles(some) <= tiles(all) - 50 && some.warnings.some(w => /left out: .*skirting lines/.test(w)));
  assert.ok(kinds(some).has('room sign') && !kinds(some).has('skirting line'));
});

test('tech patterns: every design is drawn at every size, the same from left and right or turned round, and keeps clear of its edges', () => {
  const some = n => Array.from({ length: n }, (_, i) => i);
  const bands = BAND_NAMES.flatMap(b => some(bandCount(b)).map(i => `band:${b}:${i}`));
  const kinds = [...bands.map(b => [b, [1, 2, 3, 4, 5], [1]]), ...some(CREST_COUNT).flatMap(i => some(SMALL_COUNT).map(k => [`crest:${i}:${k}`, [3, 4, 5, 6, 8], [1]])), ...some(COLUMN_COUNT).map(i => ['column:' + i, [1], [2, 3, 5, 9, 14]]),
    ...some(PANEL_COUNT).map(i => ['panel:' + i, [1, 2, 3, 4], [2, 3, 4, 7, 12]]), ...some(RING_COUNT).map(i => ['panel:0:emblem:' + i, [3, 4], [3, 5, 8]]), ...some(3).flatMap(i => [['panel:1:circuit:' + i, [2, 3, 4], [3, 4, 5, 9]], ['panel:2:graph:' + i, [3, 4], [3, 5, 8]]])];
  assert.ok(bands.length >= 18 && RING_COUNT >= 10);
  // a wall's design: a panel with lines out of both sides, and two joined
  for (const i of some(PANEL_COUNT)) for (const l of some(LINK_COUNT)) kinds.push([`wall:${i}:${l}:p3-3-emblem-1_l0-3-left_l6-3-right`, [9], [2, 5]], [`wall:${i}:${l}:p0-3--0_l3-4-both_p7-3--0`, [10], [2, 5]]);
  const flip = ({ W, px }) => px.map((_, i) => px[i - i % W + W - 1 - i % W]), seen = new Map();
  for (const [kind, cols, rows] of kinds) for (const c of cols) for (const r of rows) {
    if (c === 1 && r === 2 && kind.startsWith('panel')) continue;                 // (too small for a panel: carving.js leaves it out)
    const q = picture(kind, c, r), { W, H, px } = q, name = `${kind} ${c}x${r}`;
    assert.equal(px.length, W * H); assert.equal(W, 16 * c); assert.equal(H, 16 * r);
    assert.ok(px.filter(Boolean).length > W * H * 0.02, name);
    px.forEach((k, i) => { if (k === LIT) assert.ok(i % W > 0 && i % W < W - 1 && i >= W && i < W * (H - 1), name); });
    if (!runsOneWay(kind) || c === 1) assert.deepEqual(px, flip(q), name);
    else {
      assert.notDeepEqual(px, flip(q), name); assert.deepEqual(picture(kind + '<', c, r).px, flip(q), name);
      const m = picture(kind + '=', c, r); assert.deepEqual(m.px, flip(m), name);
    }
    // no two designs are the same picture
    if (c === 4 && r < 6 && !kind.startsWith('crest')) { const key = r + '|' + px.join(''); assert.ok(!seen.has(key), `${name} is ${seen.get(key)}`); seen.set(key, name); }
  }
  for (const b of ['mix', ...BAND_NAMES]) for (const n of [0, 7, 40]) assert.ok(bands.includes(bandKind(b, n)));
});

test('tech patterns: on a base mirrored both ways they are mirrored too', () => {
  for (const o of [{}, { wallAmount: 'all' }, { floorBorder: 'hazard', wallPanels: 'rings', bandPattern: 'circuit', wallAmount: 'few' }]) {
  const { model: { W, L, H, vox, pal } } = base({ ...TECH, ...o, roomSigns: 'off', style: 'ring', width: 65, length: 57, symmetric: true, perRoom: false });
  const cuts = pal.map(p => {
    if (!p || !p.detail || !/tech|crest|border/.test(p.label)) return null;
    const body = p.label.split(' with ')[0];           // (mirrored rooms may have colours of their own)
    return [(x, z) => [x, z], (x, z) => [15 - x, z], (x, z) => [x, 15 - z]].map(f => { let s = ''; for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) { const [a, b] = f(x, z); if (x % 15 && z % 15 && y < 15) continue; s += boxAt(p, a, y, b).block.label === body ? '.' : '#'; } return s; });
  });
  let n = 0, off = 0;
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = x + W * (z + L * y), c = cuts[vox[i]], a = cuts[vox[W - 1 - x + W * (z + L * y)]], b = cuts[vox[x + W * (L - 1 - z + L * y)]];
    if (!c) continue;
    n++;
    if (c[0] !== a?.[1] || c[0] !== b?.[2]) off++;
  }
  assert.ok(n > 300, String(n)); assert.ok(off <= n * 0.03, `${off} of ${n}`);     // (the stairs stand on one side, and the middle row has no mirror of its own)
  }
});

test('tech patterns: their lines give light or not as asked, and a very heavy base gets a warning', () => {
  const light = o => carved(base({ ...OFF, wallPanels: 'circuits', bandPattern: 'circuit', floorBorder: 'circuit', doorCrest: true, ...o }).model).some(([p]) => /tech|crest|border/.test(p.label) && p.light > 0);
  assert.equal(light({}), true); assert.equal(light({ techLit: false }), false); assert.equal(light({ noLights: true }), false);
  const h = q => formState({ ...DEFAULT(), fineDetail: 'tiles', ...q }).hidden.techLitF;
  assert.equal(h({}), true); assert.equal(h({ bandPattern: 'key' }), true); assert.equal(h({ bandPattern: 'mix' }), false); assert.equal(h({ floorBorder: 'circuit' }), false); assert.equal(h({ wallPanels: 'rings', noLights: true }), true);
  const heavy = o => base({ ...TECH, wallAmount: 'all', width: 104, length: 104, floors: 3, rooms: 20, ...o }).model.warnings.some(w => /made of about [\d,]+,000 tiles/.test(w));
  assert.equal(heavy({}), true); assert.equal(heavy(OFF), false);
});

test('tech patterns: how much of the walls they take: plain wall is left between designs, one on a wall takes the least, and small walls still get one', () => {
  const count = (o, re) => { const { counts, pal } = base({ ...OFF, wallPanels: 'mix', bandPattern: 'mix', wallBars: false, ...o }).model; return pal.reduce((n, p, i) => n + (p && re.test(p.label) ? counts[i] : 0), 0); };
  for (const S of [{ style: 'grid', width: 64, length: 48, rooms: 4 }, { style: 'ring', width: 65, length: 57 }]) for (const re of [/tech panel/, /tech band/]) {
    const [few, some, all] = ['few', 'some', 'all'].map(wallAmount => count({ ...S, wallAmount }, re));
    assert.ok(few > 0 && few < some && some < all * 0.75, `${S.style} ${re}: ${few} ${some} ${all}`);
  }
});

test('tech patterns: on a wall between two rooms each side keeps its own room\'s colours, no panel lies behind a wall lantern, and floor lines have no lone corners', () => {
  const { model: m, plan } = base({ ...TECH, wallAmount: 'all', lanterns: 'wall', floorLines: true, width: 72, length: 56, rooms: 10 }), { W, L, vox, pal } = m, lay = plan.lays[0], used = new Map();
  const at = (x, y, z) => pal[vox[x + W * (z + L * y)]], step = { S: [0, 1], N: [0, -1], E: [1, 0], W: [-1, 0] };
  // the blocks seen on the face of p that looks along (a, b)
  const face = (p, a, b) => { const out = new Set(); for (let u = 0; u < 16; u++) for (let h = 0; h < 16; h++) out.add(boxAt(p, a > 0 ? 15 : a < 0 ? 0 : u, h, b > 0 ? 15 : b < 0 ? 0 : u)?.block.label); return out; };
  let lanterns = 0, both = 0;
  for (let y = 1; y < m.storeys[1].y; y++) for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
    const p = at(x, y, z);
    if (p?.label === 'Wall lantern') { lanterns++; for (const [a, b] of Object.values(step)) if (face(p, a, b).size > 1 && /tech panel/.test(at(x + a, y, z + b)?.label)) assert.equal(face(at(x + a, y, z + b), -a, -b).size, 1, `panel behind the lantern at ${x},${y},${z}`); }
    if (/with a floor line/.test(p?.label)) assert.ok(Object.values(step).some(([a, b]) => /with a floor line/.test(at(x + a, y, z + b)?.label)), `lone corner at ${x},${y},${z}`);
    if (!/tech band/.test(p?.label)) continue;
    let sides = 0;
    for (const [s, [a, b]] of Object.entries(step)) {
      const room = lay.sid[x + a + W * (z + b)];
      if (at(x + a, y, z + b) || room < 0) continue;
      sides++;
      if (!used.has(room)) used.set(room, new Set());
      for (const q of face(p, a, b)) if (/Neonite/.test(q)) used.get(room).add(q);
    }
    both += sides > 1;
  }
  assert.ok(lanterns > 5 && both > 5 && used.size > 4, `${lanterns} ${both} ${used.size}`);
  for (const [room, set] of used) assert.equal(set.size, 1, `${lay.spaces[room].name}: ${[...set].join(', ')}`);       // (one colour of line in each)
  assert.ok(new Set([...used.values()].map(q => [...q][0])).size > 3);
});

test('carved detail: roof units are whole, 3 blocks or more each way, few to a roof and well apart, and mirrored with the plan', () => {
  // every unit of a build, as { x, z, y, w, d }: blocks of 'Roof vent' that touch
  const units = ({ W, L, vox, pal }) => {
    const is = i => pal[vox[i]]?.label === 'Roof vent', seen = new Set(), out = [];
    for (let i = 0; i < vox.length; i++) if (is(i) && !seen.has(i)) {
      const todo = [i], u = [W, L, 0, 0]; let n = 0;
      seen.add(i);
      while (todo.length) { const j = todo.pop(), x = j % W, z = ((j / W) | 0) % L; n++; u[0] = Math.min(u[0], x); u[1] = Math.min(u[1], z); u[2] = Math.max(u[2], x); u[3] = Math.max(u[3], z); for (const o of [j + 1, j - 1, j + W, j - W]) if (is(o) && !seen.has(o)) { seen.add(o); todo.push(o); } }
      const w = u[2] - u[0] + 1, d = u[3] - u[1] + 1;
      assert.equal(n, w * d); assert.ok(Math.min(w, d) >= 3 && Math.max(w, d) <= 6, `${w} x ${d}`);
      out.push({ x: u[0], z: u[1], y: (i / (W * L)) | 0, w, d });
    }
    return out;
  };
  let some = 0;
  plans.forEach((S, k) => {
    const m = make(k, ALL).model, list = units(m);
    some += list.length > 0;
    assert.ok(list.length <= Math.max(4, m.W * m.L / 60), `${S.style}: ${list.length}`);
    list.forEach((a, i) => list.slice(i + 1).forEach(b => assert.ok(a.y !== b.y || a.x + a.w + 1 < b.x || b.x + b.w + 1 < a.x || a.z + a.d + 1 < b.z || b.z + b.d + 1 < a.z)));
  });
  assert.ok(some > 0);
  const one = units(base({ ...OFF, roofVents: true }).model);
  assert.ok(one.length >= 1 && one.length <= 4, String(one.length));
  // none on tombs, and no setting for them there
  for (const style of ['tomb', 'necropolis']) {
    assert.equal(units(base({ ...OFF, roofVents: true, style, width: 60, length: 60 }).model).length, 0, style);
    assert.equal(formState({ ...DEFAULT(), fineDetail: 'tiles', style }).hidden.roofVentsF, true, style);
  }
  const m = base({ ...OFF, roofVents: true, style: 'ring', width: 65, length: 57, symmetric: true }).model, list = units(m), at = new Set(list.map(u => [u.x, u.z, u.w, u.d].join()));
  assert.ok(list.length);
  for (const u of list) assert.ok(at.has([m.W - u.w - u.x, u.z, u.w, u.d].join()) && at.has([u.x, m.L - u.d - u.z, u.w, u.d].join()));
});
