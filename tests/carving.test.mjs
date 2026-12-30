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
import { boxAt, volume, depth, along, boxesOf, detailFaces, detailTag, DETAIL_BLOCKS } from '../docs/js/detail.js';
import { cleanName, layOut, textWidth, pixel, shorten, fillList, LIST_ROWS, serifFor } from '../docs/js/lettering.js';
import { picture, bandKind, bandCount, runsOneWay, BAND_NAMES, PANEL_COUNT, RING_COUNT, COLUMN_COUNT, CREST_COUNT, SMALL_COUNT, LINK_COUNT, LIT, LETTER, AMBER, TINTS, MEDAL_COUNT, SCREEN_COUNT, SIGN_COUNT, board, marquee, screen, directory, floorMap } from '../docs/js/hud.js';
import { setRoomPiece } from '../docs/js/rooms.js';
import { shineFor } from '../docs/js/standing.js';
import { DESKS, deskFor } from '../docs/js/desks.js';
import { stained, designFor, DESIGN_NAMES, GLASSES, MOTIF_NAMES } from '../docs/js/stained.js';
import { MOTIFS, END_NAMES, signsFor, banner, chain } from '../docs/js/hangings.js';
import { PLANTS, KITS, kitFor } from '../docs/js/plants.js';
import { roomKey } from '../docs/js/plans.js';
import { FLOOR, WALL, DOOR, OUT } from '../docs/js/layout.js';
import { PIECES, figureAt, suited, pieceFor, FAMILIES, ROOM_PIECES, LOOKS } from '../docs/js/pieces.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const OFF = { potPlants: false, wallPlants: false, groundPlants: false, outsideTiles: false, castleTiles: false, insideTiles: false, centerpiece: 'off', desks: 'off', banners: 'off', chains: false, wear: 'off', medallions: 'off', screens: 'off', directory: 'off', buildingSign: 'off', roomSigns: 'off', floorBorder: 'off', windowFrames: 'off', stainedGlass: 'off', pillarCarve: 'plain', wallPanels: 'off', bandPattern: 'off', doorCrest: false, skirtLines: false, thinRails: false, roofVents: false };
const ALL = { roomSigns: 'white', floorBorder: 'lines', windowFrames: 'pointed', pillarCarve: 'bands', wallPanels: 'plain', bandPattern: 'key', doorCrest: true, skirtLines: true, thinRails: true, roofVents: true };
const TECH = { ...ALL, perRoom: true, centerpiece: 'theme', centerpieceAt: 'rooms', desks: 'rooms', banners: 'rooms', chains: true, wear: 'some', medallions: 'mix', screens: 'rooms', directory: 'both', buildingSign: 'lit', signText: 'Our Base', roomSigns: 'lit', floorBorder: 'circuit', windowFrames: 'cross', stainedGlass: 'theme', pillarCarve: 'tech', wallPanels: 'mix', bandPattern: 'mix' };
const NAMES = /tech band|tech panel|tech strip|door crest|room sign|floor border|with a frame|panel moulding|with carving|key pattern|skirting line|Thin railing|Roof vent|floor medallion|with a screen|a floor map|a list of rooms|the building sign|Map sign|Centrepiece|Desk|Banner|Chain|worn edges/;
const rand = seeded(83), names = Object.keys(presets(cat)), plans = [], done = new Map();
while (plans.length < 6) {
  const S = { ...DEFAULT(), ...randomSettings(rand, names, {}), noLights: false, fineDetail: 'tiles', detailLimit: '0' };
  S.palette = { ...presets(cat)[S.preset] };
  if (S.width * S.length < 9000) plans.push(S);
}
const make = (k, o) => { const key = k + JSON.stringify(o); if (!done.has(key)) done.set(key, compute({ ...plans[k], ...o }, cat)); return done.get(key); };
const carved = m => m.pal.map((p, v) => [p, v]).filter(([p, v]) => p && p.detail && NAMES.test(p.label) && m.counts[v]);
// one plain base with rooms on two floors
const base = o => { const S = { ...DEFAULT(), style: 'grid', width: 48, length: 40, floors: 2, fineDetail: 'tiles', detailLimit: '0', ...OFF, ...o }; S.palette = { ...presets(cat)[S.preset], ...o.palette }; return compute(S, cat); };

test('carved detail: off by default, and nothing is carved while Fine detail is off', () => {
  const d = DEFAULT();
  for (const [k, v] of Object.entries(OFF)) assert.equal(d[k], v, k);
  const bytes = o => Buffer.from(schematicNBT(make(0, o).model));
  assert.ok(bytes({ fineDetail: 'off', ...ALL }).equals(bytes({ fineDetail: 'off', ...OFF })));
  const h = q => { const s = formState({ ...d, ...q }).hidden; return Object.keys(OFF).filter(k => s[k + 'F']); };
  assert.deepEqual(h({}), Object.keys(OFF)); assert.deepEqual(h({ fineDetail: 'tiles' }), []);
  assert.equal(formState({ ...d, fineDetail: 'tiles', pillarCarve: 'flutes' }).hidden.pillarLinesF, true);
});

test('carved detail: tiles stay inside their block without overlapping, walls keep a solid core, and only railings, vents and map signs are more than a cut (random bases)', () => {
  for (const set of [ALL, TECH]) plans.forEach((S, k) => {
    const a = make(k, set).model, b = make(k, OFF).model, WL = a.W * a.L;
    const list = carved(a);
    assert.ok(list.length > 5, `${S.style}: ${list.length}`);
    for (const [p] of list) {
      for (const [i, { box: q }] of p.detail.entries()) {
        assert.ok(q.every(v => Number.isInteger(v) && v >= 0 && v <= 16) && volume(q) > 0);
        for (const { box: r } of p.detail.slice(i + 1)) assert.ok(![0, 1, 2].every(j => q[j] < r[j + 3] && r[j] < q[j + 3]), p.label);
      }
      if (!/Thin railing|Stair railing|Roof vent|Map sign|Centrepiece|Desk|Banner|Chain|with a frame/.test(p.label)) for (let y = 0; y < 16; y++) for (let z = 4; z < 12; z++) for (let x = 4; x < 12; x++) if (!/floor border|medallion/.test(p.label) || y < 15) assert.ok(boxAt(p, x, y, z), p.label);
      if (/floor border|medallion|screen|floor map|list of rooms|building sign/.test(p.label)) assert.equal(p.detail.reduce((n, d) => n + volume(d.box), 0), 4096);
    }
    // open space stays open, but for the vents on the roofs and the map signs outside, and what was there still is
    const vent = new Set(list.filter(([p]) => p.label === 'Roof vent').map(([, v]) => v)), post = new Set(list.filter(([p]) => /^(Map sign|Centrepiece|Desk|Banner|Chain)$/.test(p.label)).map(([, v]) => v));
    for (let i = 0; i < a.vox.length; i++) {
      const was = i < b.vox.length ? b.vox[i] : 0;
      if (/^Stair railing$/.test(a.pal[a.vox[i]]?.label) || !a.vox[i] && was && b.pal[was].id === S.palette.rail.id) continue;      // (a staircase's railing follows its steps: see railings below)
      if (vent.has(a.vox[i])) assert.ok(!was && a.vox[i - WL]); else if (post.has(a.vox[i])) assert.ok(!was); else assert.equal(!a.vox[i], !was, `${S.style} at ${i}`);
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
  const pictures = name => layOut(cleanName(name)).map(t => ({ t, q: board(t.n, t.rows, t.emblem ? 0 : -1, t.lines) }));
  const ink = q => Array.from({ length: q.H }, (_, y) => Array.from({ length: q.W }, (_, x) => q.px[x + q.W * y] === LETTER ? '#' : '.').join('')).join('\n');
  for (const n of ['UP', 'MAIN HALL', 'SOUTH-WEST ROOM 12', 'A VERY LONG NAME FOR A ROOM INDEED', 'WWWWWWWWWWWWWWWWWWWWWWWW']) for (const { t, q } of pictures(n)) {
    assert.ok(t.n <= 4 && t.rows <= 2 && t.lines.length);
    const rows = ink(q).split('\n');
    for (const l of t.lines) {
      // every letter whole and on the board, clear of the emblem
      assert.ok(l.x >= (t.emblem ? 17 : 3) && l.x + textWidth(l.s, l.h, l.serif) <= 16 * t.n - 1 && l.y >= 2 && l.y + l.h <= 16 * t.rows - 1, `${n}: ${JSON.stringify(l)}`);
      for (let r = 0; r < l.h; r++) for (let u = 0; u < textWidth(l.s, l.h, l.serif); u++) assert.equal(rows[l.y + r][l.x + u] === '#', pixel(l.s, u, r, l.h, l.serif), `${n} ${t.rows}`);
    }
  }
  // (large letters when it fits, with a compass name shortened if it must be)
  assert.equal(layOut('MAIN HALL')[0].lines[0].h, 10); assert.equal(layOut('NORTH-WEST ROOM')[0].lines.map(l => l.s).join(' '), 'NW ROOM');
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
    else if (kind.startsWith('band:loading')) {          // (its number always reads from the left, so only its bar is turned round, and it never runs out from the middle)
      const t = picture(kind + '<', c, r), W2 = c < 3 ? 0 : 21; assert.deepEqual(picture(kind + '=', c, r).px, px, name);
      for (let y = 0; y < H; y++) for (let x = W2; x < W; x++) assert.equal(t.px[W - 1 - x + W * y], px[x + W * y], name);
    } else {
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
  const { model: { W, L, H, vox, pal } } = base({ ...TECH, ...o, roomSigns: 'off', directory: 'off', buildingSign: 'off', centerpiece: 'off', desks: 'off', style: 'ring', width: 65, length: 57, symmetric: true, perRoom: false });
  const cuts = pal.map(p => {
    if (!p || !p.detail || !/tech|crest|border|medallion|screen/.test(p.label)) return null;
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
  assert.ok(n > 300, String(n)); assert.ok(off <= n * 0.05, `${off} of ${n}`);     // (the stairs stand on one side, where the room's screen hangs elsewhere, or where a window was left out, and the middle row has no mirror of its own)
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

test('showpieces: every medallion is the same from all four sides and fills its circle, and no two are alike', () => {
  const seen = new Set();
  for (let k = 0; k < MEDAL_COUNT; k++) for (const n of [3, 4, 7, 11]) {
    const { W, H, px } = picture(`medal:${k}`, n, n), at = (x, y) => px[x + W * y];
    let ink = 0, lit = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = at(x, y); if (c) ink++; if (c === LIT) lit++;
      assert.ok(c === at(W - 1 - x, y) && c === at(x, H - 1 - y) && c === at(y, x), `${k} at ${n}`);
      if (Math.hypot(x + 0.5 - W / 2, y + 0.5 - H / 2) > W / 2 * 1.09) assert.equal(c, 0);
    }
    assert.ok(ink > W * H * 0.1 && ink < W * H * 0.6 && lit > 8, `${k} at ${n}: ${ink / W / H} ${lit}`);
    const key = n + px.join(''); assert.ok(!seen.has(key)); seen.add(key);
  }
});

test('showpieces: medallions lie in the middle of a room, whole, and the lights they cover still light the floor', () => {
  const S = { style: 'grid', width: 64, length: 48, floors: 1, rooms: 6 }, a = base({ ...S, medallions: 'mix' }), b = base(S), { W, L, vox, pal } = a.model, y = a.model.storeys[0].y;
  let n = 0;
  for (const sp of a.plan.lays[0].spaces) {
    const cells = []; if (!sp.box || sp.kind === 'corridor') continue;
    for (let z = sp.box.z0; z <= sp.box.z1; z++) for (let x = sp.box.x0; x <= sp.box.x1; x++) if (/floor medallion/.test(pal[vox[x + W * (z + L * y)]]?.label)) cells.push([x, z]);
    if (!cells.length) continue;
    n++;
    const has = new Set(cells.map(String));
    for (const [x, z] of cells) assert.ok(has.has(String([sp.box.x0 + sp.box.x1 - x, z])) && has.has(String([x, sp.box.z0 + sp.box.z1 - z])), sp.name);
  }
  assert.ok(n > 3, String(n)); assert.equal(a.stats.dark, 0); assert.equal(b.stats.dark, 0);
});

test('showpieces: screens turned the other way round are mirrored, and those for the middle of a wall are the same both ways', () => {
  for (const [n, rows] of [[3, 2], [4, 3], [5, 3]]) {
    const flip = q => q.px.map((_, i) => q.px[i - i % q.W + q.W - 1 - i % q.W]);
    for (let k = 0; k < SCREEN_COUNT[0]; k++) assert.deepEqual(screen(n, rows, k, '<').px, flip(screen(n, rows, k, '')));
    for (let k = 0; k < SCREEN_COUNT[1]; k++) { const q = screen(n, rows, k, '='); assert.deepEqual(q.px, flip(q)); }
  }
});

test('showpieces: the floor map shows the rooms where they are, turned the way you look, and the arrows in the list point to them', () => {
  // a floor 40 by 20 with a room in its top left corner, and the board at the foot
  const q = floorMap(5, 3, 40, 20, (x, y) => x < 0 || y < 0 || x >= 40 || y >= 20 ? null : x < 10 && y < 8 ? { id: 1, k: TINTS } : { id: 2, k: LETTER }, [20, 19]);
  const spot = k => { const l = []; q.px.forEach((p, i) => { if (p === k) l.push([i % q.W, Math.floor(i / q.W)]); }); return [0, 1].map(j => l.reduce((s, c) => s + c[j], 0) / l.length); };
  const [x, y] = spot(TINTS), [hx, hy] = spot(AMBER);
  assert.ok(x < q.W * 0.3 && y < q.H / 2, `${x} ${y}`); assert.ok(Math.abs(hx - q.W / 2) < 3 && hy > q.H / 2);
  // in a build: the room colours on each map, read from the front, lie as the rooms do
  // (one room far from the middle has light bars of its own block)
  const S = { style: 'grid', width: 64, length: 48, floors: 1, rooms: 6, directory: 'map' }, first = base(S).plan.lays[0].spaces, off = sp => sp.box && sp.kind === 'room' ? Math.min(Math.abs(sp.box.x0 + sp.box.x1 - 63), Math.abs(sp.box.z0 + sp.box.z1 - 47)) : -1;
  const mine = first.reduce((a, b) => off(b) > off(a) ? b : a), { model: m } = base({ ...S, roomOverrides: { [roomKey(0, mine.origName || mine.name)]: { bar: { id: 'minecraft:glowstone', meta: 0 } } } }), { W, L, vox, pal } = m;
  const at = (a, b, c) => a < 0 || c < 0 || a >= W || c >= L ? null : pal[vox[a + W * (c + L * b)]];
  let maps = 0;
  for (const [s, dx, dz, rx, rz] of [['S', 0, 1, 1, 0], ['N', 0, -1, -1, 0], ['E', 1, 0, 0, -1], ['W', -1, 0, 0, 1]]) for (let i = 0; i < vox.length; i++) {
    const X = i % W, Z = ((i / W) | 0) % L, Y = (i / (W * L)) | 0, on = (c, r) => /a floor map/.test(at(X + rx * c, Y + r, Z + rz * c)?.label || '') && !at(X + rx * c + dx, Y + r, Z + rz * c + dz);
    if (!on(0, 0) || on(-1, 0) || on(0, -1)) continue;
    let n = 1, rows = 1; while (on(n, 0)) n++; while (on(0, rows)) rows++;
    if (n < 3) continue;
    let u0 = 0, r0 = 0, c = 0, dark = 0;
    for (let r = 0; r < 16 * rows; r++) for (let u = 0; u < 16 * n; u++) {
      const p = at(X + rx * (u >> 4), Y + rows - 1 - (r >> 4), Z + rz * (u >> 4)), w = rx + rz > 0 ? u & 15 : 15 - (u & 15), [a, b] = dx ? [dx > 0 ? 15 : 0, w] : [w, dz > 0 ? 15 : 0];
      const q = boxAt(p, a, 15 - (r & 15), b).block;
      if (q.label === 'Black Concrete') dark++;
      if (q.id === 'minecraft:glowstone') { u0 += u + 0.5 - 8 * n; r0 += r + 0.5 - 8 * rows; c++; }
    }
    if (!dark) continue;                                     // (the back of its wall)
    maps++;
    // (right along the wall is right on the map, and through the wall is up)
    const A = (mine.box.x0 + mine.box.x1 - 63) / 2, B = (mine.box.z0 + mine.box.z1 - 47) / 2;
    assert.ok(c > 4, s); assert.equal(Math.sign(u0), Math.sign(A * rx + B * rz), s); assert.equal(Math.sign(r0), Math.sign(A * dx + B * dz), s);
  }
  assert.ok(maps > 1, String(maps));
  // (where the way in opens straight into a room, it hangs there)
  for (const style of ['cross', 'spine', 'ring']) assert.ok(carved(base({ style, width: 61, length: 61, floors: 1, directory: 'both' }).model).some(([p]) => /a floor map/.test(p.label)), style);
});

test('showpieces: the building sign spells the base\'s name over the ways in, larger when it is short, and a district has it only near its middle', () => {
  const sign = o => { const m = base({ style: 'ring', width: 65, length: 57, buildingSign: 'white', ...o }).model, list = []; m.pal.forEach((p, v) => { if (p?.detail && /the building sign/.test(p.label)) list.push(m.counts[v]); }); return { m, n: list.reduce((a, b) => a + b, 0) }; };
  assert.ok(sign({ signText: 'Astra Base' }).n >= 12); assert.equal(sign({ buildingSign: 'off' }).n, 0);
  assert.equal(schematicNBT(sign({ signText: '' }).m).length, schematicNBT(sign({ signText: 'Home Base' }).m).length);
  const letters = q => q.px.filter(p => p === LETTER).length, one = (s, h, serif) => { const tw = textWidth(s, h, serif), n = Math.ceil((tw + 26) / 16); return marquee(n, h > 16 ? 3 : 2, { s, x: (16 * n - tw) >> 1, y: 9, h, serif }); };
  for (const h of [10, 13, 16, 20, 24]) for (const serif of [false, true]) { let dots = 0; for (let r = 0; r < h; r++) for (let x = 0; x < textWidth('ASTRA', h, serif); x++) if (pixel('ASTRA', x, r, h, serif)) dots++; assert.equal(letters(one('ASTRA', h, serif)), dots); }
  assert.ok(sign({ style: 'city', width: 90, length: 90 }).n < 200);
  const h = q => formState({ ...DEFAULT(), fineDetail: 'tiles', ...q }).hidden.signTextF;
  assert.equal(h({}), true); assert.equal(h({ buildingSign: 'lit' }), false);
});

test('showpieces: hieroglyphs fill a panel\'s height, those of one half facing the other\'s, and never glow', () => {
  for (const [n, rows] of [[2, 2], [3, 3], [5, 4]]) for (let k = 0; k < SIGN_COUNT; k++) {
    const q = picture(`panel:${PANEL_COUNT}:glyphs:${k}`, n, rows);
    assert.ok(!q.px.includes(LIT)); for (let y = 0; y < q.H; y++) for (let x = 0; x < q.W; x++) assert.equal(q.px[x + q.W * y], q.px[q.W - 1 - x + q.W * y]);
    // (signs on both sides of the middle line, in narrow panels too)
    let ink = 0; for (let y = 9; y < q.H - 9; y++) for (let x = q.W / 2 + 2; x < q.W / 2 + 10; x++) ink += !!q.px[x + q.W * y];
    assert.ok(ink > 15, `${n} by ${rows}: ${ink}`);
  }
  assert.ok(carved(base({ wallPanels: 'glyphs' }).model).some(([p]) => /tech panel/.test(p.label)));
});

test('carved detail: pillars in a corner cut off in steps are left plain but for the middle step in a room, and tech strips stay off the outside walls', () => {
  for (const shapes of [false, true]) for (const pillarCarve of ['tech', 'groove', 'bands']) {
    const S = { style: 'city', roomShape: 'octagon', width: 72, length: 80, floors: 2, shapes }, a = base({ ...S, pillarCarve }), { W, L, vox, pal } = a.model, was = base(S).model;
    let seen = 0, sideBySide = 0;
    for (let i = 0; i < vox.length; i++) {
      const q = pal[vox[i]]; if (!q?.detail || !/with (carving|a tech strip)/.test(q.label)) continue;
      const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0, lay = a.plan.lays[a.model.storeys.reduce((m, st, k) => st.y <= y ? k : m, 0)];
      const T = (c, d) => c < 0 || d < 0 || c >= W || d >= L ? OUT : lay.type[c + W * d];
      if (T(x, z) !== WALL) continue;
      const own = was.pal[was.vox[i]], outside = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([c, d]) => T(x + c, z + d) === OUT);
      if (/with (carving|a tech strip)/.test(pal[vox[i + 1]]?.label || '') || /with (carving|a tech strip)/.test(pal[vox[i + W]]?.label || '')) sideBySide++;
      seen++;
      if (outside) for (const c of [-1, 0, 1]) for (const d of [-1, 0, 1]) if ((c || d) && T(x + c, z + d) === WALL) { const o = was.pal[was.vox[i + c + d * W]]; assert.ok(!o || o.shape == null && !(o.id === own.id && o.meta === own.meta), `${pillarCarve} at ${x},${y},${z}`); }
      if (pillarCarve === 'tech') for (const [s, c, d] of [['E', 1, 0], ['W', -1, 0], ['S', 0, 1], ['N', 0, -1]]) if (T(x + c, z + d) === OUT) for (let h = 0; h < 16; h++) for (let u = 0; u < 16; u++) assert.equal(boxAt(q, c > 0 ? 15 : c < 0 ? 0 : u, h, d > 0 ? 15 : d < 0 ? 0 : u).block.id, own.id, s);
    }
    if (!shapes) assert.ok(seen > 20 && sideBySide < seen * 0.1, `${pillarCarve}: ${sideBySide} of ${seen}`);
  }
});

test('showpieces: small buildings get no floor map of their own', () => {
  const count = o => { const { W, L, vox, pal } = base({ directory: 'map', floors: 1, ...o }).model, on = new Set(); let n = 0;
    vox.forEach((v, i) => { if (/a floor map/.test(pal[v]?.label || '')) on.add(i); });
    // (maps: groups of blocks that touch)
    while (on.size) { n++; const todo = [on.values().next().value]; on.delete(todo[0]); while (todo.length) { const i = todo.pop(); for (const d of [1, -1, W, -W, W * L, -W * L]) if (on.delete(i + d)) todo.push(i + d); } }
    return n; };
  assert.ok(count({ style: 'necropolis', width: 128, length: 144 }) <= 4);
  assert.equal(count({ style: 'city', width: 72, length: 80 }), 0);
});

test('showpieces: layouts with roads, paths or open yards have map signs outside, spaced out, off the roads and clear of the doors', () => {
  for (const [style, width, length] of [['city', 72, 80], ['village', 72, 72], ['necropolis', 128, 144]]) for (const directory of ['map', 'list', 'both']) {
    const { model: { W, L, vox, pal, storeys }, plan } = base({ style, width, length, floors: 1, directory }), lay = plan.lays[0], Y = storeys[0].y, on = new Set(), signs = [];
    vox.forEach((v, i) => { if (pal[v]?.label === 'Map sign') { on.add(i); } });
    for (const i of on) {
      const c = i % (W * L), x = c % W, z = (c / W) | 0;
      assert.equal(lay.type[c], OUT); assert.ok(![1, 2, 6, 8].includes(lay.ground[c]), `${style}: on a way at ${x}, ${z}`);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (x + a >= 0 && z + b >= 0 && x + a < W && z + b < L) assert.notEqual(lay.type[c + a + W * b], DOOR, style);
      // (nothing hangs in the air: the board is on its posts)
      if (((i / (W * L)) | 0) > Y + 2) assert.ok(on.has(i - W * L));
    }
    while (on.size) { const first = on.values().next().value, todo = [first]; on.delete(first); signs.push([first % W, ((first / W) | 0) % L]); while (todo.length) { const i = todo.pop(); for (const d of [1, -1, W, -W, W * L, -W * L]) if (on.delete(i + d)) todo.push(i + d); } }
    assert.ok(signs.length > 0 && signs.length <= 16, `${style}: ${signs.length}`);
    for (const a of signs) for (const b of signs) if (a !== b) assert.ok(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) > 8, style);
  }
  assert.ok(!carved(base({ style: 'grid', directory: 'both' }).model).some(([p]) => /Map sign/.test(p.label)));
});

const STAND = { style: 'grid', width: 64, length: 50, floors: 1, rooms: 8, roomH: 7, hubH: 7 };
const cellsOf = (m, re) => { const out = []; m.vox.forEach((v, i) => { if (re.test(m.pal[v]?.label || '')) out.push([i % m.W, (i / (m.W * m.L)) | 0, ((i / m.W) | 0) % m.L]); }); return out; };

test('standing pieces: every figure stands on its foot, inside 3 by 3 blocks and 4 high, and suits its theme', () => {
  for (const name of PIECES) {
    let foot = 0, top = 0;
    for (let y = -2; y < 70; y++) for (let z = -30; z < 30; z++) for (let x = -30; x < 30; x++) if (figureAt(name, x + 0.5, y + 0.5, z + 0.5)) {
      assert.ok(y < 64 && x >= -24 && x < 24 && z >= -24 && z < 24, `${name} at ${x}, ${y}, ${z}`);
      if (y === 0) foot++; top = Math.max(top, y);
    }
    assert.ok(foot > 500 && top > 45, `${name}: ${foot}, ${top}`);
  }
  assert.equal(suited('Castle', 'grid', 0), 'knight'); assert.ok(['jackal', 'sarcophagus', 'pharaoh', 'obelisk'].includes(suited('Desert tomb', 'tomb', 1))); assert.ok(['quantum', 'terrarium', 'racks'].includes(suited('White lab', 'grid', 2)));
});

test('centrepieces: every piece in every look keeps to 5,000 tiles at 3 blocks across and 300 in one block, and none are the same twice', () => {
  const looks = new Set();
  for (const name of PIECES) for (let t = 0; t < Math.min(3, LOOKS[name] || 1); t++) {
    let all = 0, most = 0, sum = '';
    for (let Y = 0; Y < 4; Y++) for (let Z = 0; Z < 3; Z++) for (let X = 0; X < 3; X++) {
      const b = boxesOf((x, y, z) => figureAt(name, 16 * X + x - 23.5, 16 * Y + y + 0.5, 16 * Z + z - 23.5, t) || null);
      all += b.length; most = Math.max(most, b.length); sum += b.length + ',';
    }
    assert.ok(all <= 5000 && most <= 300, `${name} ${t}: ${all} tiles, ${most} in one block`); assert.ok(!looks.has(sum), name); looks.add(sum);
  }
});

test('centrepieces: to suit the theme, a mix, a piece by name and a room\'s own choice', () => {
  const at = { theme: 'White lab', style: 'grid', n: 0 };
  // a room's name comes first, whole words only
  for (const [name, piece] of [['Server room', 'racks'], ['Greenhouse 2', 'terrarium'], ['REACTOR', 'reactor'], ['Throne Room', 'knight'], ['Launch control', 'rocket']]) assert.equal(pieceFor('theme', { ...at, name }), piece, name);
  assert.equal(pieceFor('theme', { ...at, name: 'Something' }), suited('White lab', 'grid', 0));
  for (const theme of Object.keys(presets(cat))) { const some = new Set(); for (let n = 0; n < 24; n++) { const q = suited(theme, 'grid', n); assert.ok(PIECES.includes(q), `${theme}: ${q}`); some.add(q); } assert.ok(some.size > 3, theme); }
  for (const [key] of FAMILIES) { const some = new Set(); for (let n = 0; n < 20; n++) some.add(pieceFor(`mix-${key}`, { ...at, name: 'Server room', n })); assert.ok(some.size > 1 && [...some].every(q => PIECES.includes(q)), key); }
  assert.equal(pieceFor('jackal', { ...at, name: 'Server room' }), 'jackal'); for (const q of ['mix-nothing', 'toString', '', undefined]) assert.equal(pieceFor(q, at), null);
  // the choices of the setting and of a room are the same pieces
  const own = [...readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8').match(/<select id="centerpiece">(.*?)<\/select>/)[1].matchAll(/value="([^"]+)"/g)].map(q => q[1]), room = ROOM_PIECES.map(q => q[0]); assert.deepEqual(own.slice(2), room.slice(2)); for (const q of PIECES) assert.ok(room.includes(q), q);
  // one room with its own piece, one without any, the others as the building
  const plain = base({ ...STAND, centerpiece: 'planet', centerpieceAt: 'rooms' }), lay = plain.plan.lays[0], W = plain.model.W;
  const cells = q => { const out = {}; for (const [x, y, z] of cellsOf(q.model, /^Centrepiece$/)) { const n = lay.spaces[lay.sid[x + W * z]].name; (out[n] ||= []).push(q.model.pal[q.model.vox[x + W * (z + q.model.L * y)]].detail.map(d => d.block.label).join()); } return out; };
  const was = cells(plain), names = Object.keys(was); assert.ok(names.length > 4);
  const S = { ...DEFAULT(), roomOverrides: {}, roomNames: {} }; setRoomPiece(S, 0, names[0], 'racks'); setRoomPiece(S, 0, names[1], 'none'); setRoomPiece(S, 0, names[2], 'no such piece');
  assert.equal(Object.keys(S.roomOverrides).length, 2);
  const now = cells(base({ ...STAND, centerpiece: 'planet', centerpieceAt: 'rooms', roomOverrides: S.roomOverrides }));
  assert.ok(/Froglight/.test(now[names[0]].join()) && !now[names[1]]); for (const n of names.slice(2)) assert.deepEqual(now[n], was[n]);
  assert.deepEqual(Object.keys(cells(base({ ...STAND, roomOverrides: S.roomOverrides }))), [names[0]]);
  setRoomPiece(S, 0, names[0], ''); setRoomPiece(S, 0, names[1], ''); assert.deepEqual(S.roomOverrides, {});
});

test('centrepieces: their lights shine and take the room\'s colour, without lights they are plain, and their glass has no edge', () => {
  for (const [color, light] of [['ab2aa3', 'shinePurple'], ['2b75b7', 'shineBlue'], ['61d868', 'shineGreen'], ['ff9072', 'shineRed'], ['f0f0f0', 'shineWhite'], ['', 'shineWhite'], [undefined, 'shineWhite']]) { assert.equal(shineFor(color), light, color); assert.ok(DETAIL_BLOCKS[light].light >= 14); }
  const parts = more => { const { model: m } = base({ ...STAND, centerpieceAt: 'rooms', ...more }); return cellsOf(m, /^Centrepiece$/).map(([x, y, z]) => m.pal[m.vox[x + m.W * (z + m.L * y)]].detail.map(d => d.block)); };
  // every server front has its points of light, in more than one colour
  const lit = parts({ centerpiece: 'racks' }).flat().filter(b => b.id === 'chisel:froglight'); assert.ok(new Set(lit.map(b => b.meta)).size > 2);
  for (const q of ['racks', 'plasma', 'reactor']) for (const off of [{ noLights: true }, { techLit: false }]) assert.ok(!parts({ centerpiece: q, ...off }).flat().some(b => b.id === 'chisel:froglight'), q);
  for (const off of [{}, { noLights: true }]) assert.ok(!parts({ centerpiece: 'lotus', ...off }).flat().some(b => b.id === 'minecraft:stained_glass'), 'the pond has no glass edges');
  for (const [off, id] of [[{}, 'Botania:manaGlass'], [{ noLights: true }, 'EnderIO:blockFusedQuartz']]) for (const q of ['terrarium', 'reactor', 'reef', 'column']) { const panes = parts({ centerpiece: q, ...off }).flat().filter(b => b.flags & 1 && b.id !== 'minecraft:stained_glass'); /* (that is water) */ assert.ok(panes.length && panes.every(b => b.id === id), `${q}: ${id}`); }
  // the paints for large surfaces have no edge on every block, which would show as lines
  for (const k of ['black', 'white', 'red', 'orange', 'yellow', 'lime', 'green', 'sky', 'blue', 'purple', 'brown', 'gray', 'ash', 'copper', 'sand']) assert.equal(DETAIL_BLOCKS[k].id, 'etfuturum:concrete', k);
  // window frames: clear glass is cut from the one with no edge, coloured glass stays
  const pane = window => { const S = base({ ...STAND, centerpiece: 'off', windowFrames: 'plain', palette: { window } }).model; return new Set(cellsOf(S, /frame/i).flatMap(([x, y, z]) => S.pal[S.vox[x + S.W * (z + S.L * y)]].detail.map(d => d.block)).filter(b => b.flags & 1).map(b => `${b.id}:${b.meta | 0}`)); };
  assert.deepEqual([...pane({ id: 'ExtraUtilities:decorativeBlock2', meta: 0 })], ['EnderIO:blockFusedQuartz:1']); assert.deepEqual([...pane({ id: 'minecraft:stained_glass', meta: 14 })], ['minecraft:stained_glass:14']);
});

test('glass tiles: what is behind the glass shows, a pane has no seams between blocks, and no theme has streaked windows', () => {
  const glass = { id: 'g', label: 'Clear Glass', color: 'ffffff', flags: 1 }, stone = { id: 's', label: 'Stone', color: '777777', flags: 0 };
  const faces = detailFaces({ detail: [{ box: [0, 0, 0, 16, 16, 8], block: stone }, { box: [0, 0, 8, 16, 16, 10], block: glass }] });
  assert.ok(faces.some(f => f.block === stone && f.n[2] === 1)); assert.ok(!faces.some(f => f.block === glass && (f.n[0] || f.n[1] || f.n[2] === -1))); assert.ok(faces.some(f => f.block === glass && f.n[2] === 1));
  for (const [name, p] of Object.entries(presets(cat))) for (const k of ['glass', 'window']) assert.notEqual(p[k].id, 'minecraft:glass', name);
});

test('standing pieces: a centrepiece stands in the middle of its room with a clear way round, a desk against a wall and clear of doors', () => {
  const a = base({ ...STAND, centerpiece: 'theme', centerpieceAt: 'rooms', desks: 'rooms' }), { model: m } = a, lay = a.plan.lays[0], Y = m.storeys[0].y, { W, L } = m, at = (x, y, z) => m.vox[x + W * (z + L * y)];
  const pieces = cellsOf(m, /^Centrepiece$/), desks = cellsOf(m, /^Desk$/), feet = new Set(pieces.map(([x, , z]) => x + W * z));
  assert.ok(pieces.length > 40 && desks.length > 10);
  assert.ok(cellsOf(base({ style: 'city', width: 72, length: 80, desks: 'hub' }).model, /^Desk$/).length > 1);
  lay.spaces.forEach((sp, r) => {
    const own = pieces.filter(([x, , z]) => lay.type[x + W * z] === FLOOR && lay.sid[x + W * z] === r); if (!own.length) return;
    const lo = Math.min(...own.map(q => q[0])), hi = Math.max(...own.map(q => q[0])), zo = Math.min(...own.map(q => q[2])), zi = Math.max(...own.map(q => q[2]));
    assert.equal(lo + hi, sp.box.x0 + sp.box.x1); assert.equal(zo + zi, sp.box.z0 + sp.box.z1);
    for (let z = zo - 1; z <= zi + 1; z++) for (let x = lo - 1; x <= hi + 1; x++) if (!feet.has(x + W * z)) { assert.equal(lay.sid[x + W * z], r); assert.ok(x >= lo && x <= hi && z >= zo && z <= zi || !at(x, Y + 1, z) && !at(x, Y + 2, z)); }
  });
  for (const [x, y, z] of desks) {
    assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([c, d]) => lay.type[x + c + W * (z + d)] === WALL && !at(x - c, Y + 1, z - d) && !at(x - 2 * c, Y + 1, z - 2 * d)), `${x}, ${y}, ${z}`);
    for (let c = -2; c <= 2; c++) for (let d = -2; d <= 2; d++) assert.notEqual(lay.type[x + c + W * (z + d)], DOOR);
  }
});

test('standing pieces: a statue looks at its room\'s main doorway, the first you come to from outside, and planets are turned different ways', () => {
  const sides = [['S', 0, 1], ['N', 0, -1], ['E', 1, 0], ['W', -1, 0]];
  let seen = 0, alone = 0; const ways = new Set();
  for (const [style, width, length] of [['grid', 64, 50], ['ring', 65, 57], ['city', 72, 80], ['castle', 72, 72], ['spine', 60, 60]]) {
    const { model: m, plan } = base({ ...STAND, style, width, length, centerpiece: 'jackal', centerpieceAt: 'rooms' }), lay = plan.lays[0], { W, L } = m, Y = m.storeys[0].y, T = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? OUT : lay.type[x + W * z];
    const all = cellsOf(m, /^Centrepiece$/);
    lay.spaces.forEach((sp, r) => {
      const own = all.filter(([x, , z]) => lay.type[x + W * z] === FLOOR && lay.sid[x + W * z] === r); if (!own.length) return;
      // the gold on its eyes, ears and collar is on the side it looks to
      const mid = [sp.box.x0 + sp.box.x1 + 1, sp.box.z0 + sp.box.z1 + 1].map(q => q / 2), top = Math.max(...own.map(q => q[1])), sum = [0, 0]; let n = 0;
      for (const [x, y, z] of own) if (y === top || y === top - 1) for (const d of m.pal[m.vox[x + W * (z + L * y)]].detail) if (/Black Concrete/.test(d.block.label)) { const [a, , c, e, , g] = d.box; sum[0] += x + (a + e) / 32 - mid[0]; sum[1] += z + (c + g) / 32 - mid[1]; n++; }
      if (!n) return;
      const face = Math.abs(sum[0]) > Math.abs(sum[1]) ? sum[0] > 0 ? 'E' : 'W' : sum[1] > 0 ? 'S' : 'N', doors = new Set(), out = new Set();
      for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (T(x, z) === DOOR) for (const [s, a, b] of sides) if (T(x - a, z - b) === FLOOR && lay.sid[x - a + W * (z - b)] === r) { doors.add(s); if (T(x + a, z + b) === OUT) out.add(s); }
      if (!doors.size) return;
      assert.ok((out.size ? out : doors).has(face), `${style} ${sp.name}: looks ${face}, doors ${[...doors]}, ways out ${[...out]}`); seen++; if (doors.size === 1) alone++; ways.add(face);
    });
  }
  assert.ok(seen > 15 && alone > 4 && ways.size === 4, `${seen} ${alone} ${[...ways]}`);
  // no two planets of a row alike
  const { model: m } = base({ ...STAND, centerpiece: 'planet', centerpieceAt: 'rooms' }), one = base({ ...STAND }).plan.lays[0], at = (x, z) => one.sid[x + m.W * z], looks = new Map();
  for (const [x, y, z] of cellsOf(m, /^Centrepiece$/)) { const s = at(x, z); looks.set(s, (looks.get(s) || '') + '|' + m.vox[x + m.W * (z + m.L * y)]); }
  assert.ok(looks.size > 4 && new Set(looks.values()).size >= looks.size / 2);
  for (let t = 1; t < 16; t++) { let n = 0; for (let y = 10.5; y < 64; y += 3) for (let z = -23.5; z < 24; z += 3) for (let x = -23.5; x < 24; x += 3) if (figureAt('planet', x, y, z, t) !== figureAt('planet', x, y, z, 0)) n++; assert.ok(n > 20, String(t)); }
});

test('standing pieces: banners and chains hang from the ceiling, three blocks or more above the floor', () => {
  for (const roomH of [5, 7, 14]) {
    const { model: m } = base({ ...STAND, roomH, hubH: roomH, banners: 'rooms', chains: true }), Y = m.storeys[0].y, list = cellsOf(m, /^(Banner|Chain)$/);
    if (roomH > 5) assert.ok(list.length > 20, String(roomH));
    for (const [x, y, z] of list) { assert.ok(y > Y + 3, `${roomH}: ${y - Y}`); assert.ok(m.vox[x + m.W * (z + m.L * (y + 1))]); }
  }
});

test('stained glass: every design fits every window, the same on both halves, in colours there are blocks for', () => {
  assert.ok(MOTIF_NAMES.length > 12);
  for (const q of GLASSES) { const b = DETAIL_BLOCKS[`tint${q[0].toUpperCase()}${q.slice(1)}`]; assert.ok(b && b.flags & 1 && cat.byKey.has(`${b.id}|${b.meta}`), q); }
  const drawn = new Set();
  for (const k of DESIGN_NAMES) for (const full of [false, true]) for (const [w, h] of [[1, 1], [1, 2], [1, 4], [1, 9], [2, 1], [2, 2], [2, 4], [3, 4], [4, 4], [2, 10]]) for (const look of [0, 1]) {
    const at = stained(k, w, h, look, full); let t = '', clear = 0, lead = 0, n = 0;
    for (let y = 2; y < 16 * h - 2; y++) for (let u = 2; u < 16 * w - 2; u++) { const q = at(u, y); assert.ok(q === 'lead' || q === 'clear' || GLASSES.includes(q), q); assert.equal(q, at(16 * w - 1 - u, y)); t += q + ' '; n++; clear += q === 'clear'; lead += q === 'lead'; }
    assert.ok(lead / n < 0.5, `${k} ${w}x${h}: ${lead / n}`); if (full) assert.equal(clear, 0); else if (h > 2 && w < 4 && k !== 'church') assert.ok(clear / n > 0.1, `${k} ${w}x${h}: ${clear / n}`);
    if (w * h > 3 && !look) { assert.ok(!drawn.has(t), k); drawn.add(t); }
  }
  for (const theme of Object.keys(presets(cat))) assert.ok(DESIGN_NAMES.includes(designFor(theme, 'ring')), theme);
  assert.equal(designFor('White lab', 'castle'), 'church'); assert.equal(designFor('White lab', 'pyramid'), 'sun');
});

test('stained glass: it fills the outside windows, one picture over each, and mirrored windows match', () => {
  const lone = o => base({ ...STAND, style: 'ring', width: 65, length: 57, symmetric: true, perRoom: false, centerpiece: 'off', windows: 'tall', ...o }).model, glass = m => cellsOf(m, /stained glass$/), was = lone({ windowFrames: 'plain' }), framed = cellsOf(was, /with a frame$/).map(String).sort();
  for (const o of [{}, { windowFrames: 'pointed' }, { stainedFill: 'full' }]) {
    const m = lone({ stainedGlass: 'theme', ...o }), list = glass(m); assert.ok(list.length > 20); assert.deepEqual(list.map(String).sort(), framed);
    const of = (x, y, z) => m.pal[m.vox[x + m.W * (z + m.L * y)]].detail;
    assert.ok(list.every(q => of(...q).length <= 120)); assert.ok(list.some(q => of(...q).some(d => d.block.dye != null))); assert.ok(list.every(q => of(...q).every(d => !(d.block.flags & 1) || d.block.dye != null || d.block.id === 'EnderIO:blockFusedQuartz')), 'only glass with no edge or streak');
    // (a dyed tile is saved as LittleTiles' own coloured tile)
    { const p = list.map(([x, y, z]) => m.pal[m.vox[x + m.W * (z + m.L * y)]]).find(p => p.detail.some(d => d.block.dye != null)), t = detailTag(p); p.detail.forEach(({ block }, i) => { const c = t['t' + i][1]; assert.deepEqual([c.tID[1], c.color?.[1]], block.dye != null ? ['BlockTileColored', block.dye] : ['BlockTileBlock', undefined]); if (block.flags & 1) assert.equal(!!c.cutoutType, block.dye == null, 'clear glass is saved so that no frame is drawn round it'); }); }
    // seen from the front, each block's mirror image has the same pieces in its mirrored places
    const face = (d, flip) => d.map(({ box: [a, b, c, e, f, g], block }) => [...(flip ? [16 - e, b, c, 16 - a, f, g] : [a, b, c, e, f, g]), block.id, `${block.meta | 0} ${block.dye ?? ''}`]), cut = l => { const s = new Map(); for (const [a, b, c, e, f, g, id, meta] of l) for (let x = a; x < e; x++) for (let y = b; y < f; y++) for (let z = c; z < g; z++) s.set(`${x},${y},${z}`, `${id}:${meta}`); return s; };
    if (o.stainedFill) for (const [x, y, z] of list.filter(q => q[2] === Math.max(...list.map(c => c[2]))).slice(0, 12)) assert.deepEqual(new Map([...cut(face(of(m.W - 1 - x, y, z), true))].sort()), new Map([...cut(face(of(x, y, z)))].sort()));
  }
  assert.equal(glass(lone({})).length, 0); assert.equal(glass(lone({ stainedGlass: 'theme', windows: 'none', courtWindows: false })).length, 0);
  const h = o => formState({ ...DEFAULT(), fineDetail: 'tiles', windows: 'tall', ...o }).hidden;
  assert.equal(h({}).stainedFillF, true); assert.equal(h({ stainedGlass: 'gears' }).stainedFillF, false); assert.equal(h({ windows: 'none', courtWindows: false }).stainedGlassF, true); assert.equal(h({ windows: 'none', courtWindows: false, roomWindows: 'both' }).stainedGlassF, false);
});

test('standing pieces: desks, banners and chains suit the theme, and only some rooms have a desk', () => {
  for (const o of [{}, { style: 'city', width: 72, length: 80 }, { style: 'castle', width: 72, length: 80 }]) {
    const { model: m, plan } = base({ ...STAND, desks: 'rooms', ...o }), lay = plan.lays[0], Y = m.storeys[0].y;
    const rooms = lay.spaces.filter(sp => sp && sp.box && sp.kind !== 'corridor' && !sp.bridge).length, sat = new Set(cellsOf(m, /^Desk$/).filter(q => q[1] === Y + 1).map(([x, , z]) => lay.sid[x + m.W * z]));
    assert.ok(sat.size && (rooms < 4 || sat.size < rooms / 2), `${sat.size} of ${rooms}`);
    const boxes = [...sat].map(i => lay.spaces[i].box);
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => assert.ok(Math.max(a.x0 - b.x1, b.x0 - a.x1) > 3 || Math.max(a.z0 - b.z1, b.z0 - a.z1) > 3 || a.x0 + a.x1 + b.x0 + b.x1 === 2 * m.W - 2 || a.z0 + a.z1 + b.z0 + b.z1 === 2 * m.L - 2)));
  }
  assert.equal(deskFor('Desert tomb', 'ring'), 'scribe'); assert.equal(deskFor('White lab', 'pyramid'), 'scribe'); assert.equal(deskFor('Castle', 'castle'), 'writing'); assert.equal(deskFor('White lab', 'ring'), 'office');
  const looks = new Set();
  for (const [k, f] of Object.entries(DESKS)) for (const n of [2, 3]) { let t = ''; for (let y = 0; y < 32; y++) for (let d = 0; d < 16; d++) for (let u = 0; u < 16 * n; u++) t += (f(u, y, d, n, true) || '.') + ' '; assert.ok(!looks.has(t), k); looks.add(t); }
  for (const theme of Object.keys(presets(cat))) for (const style of ['ring', 'castle', 'pyramid']) {
    const { banners, ends } = signsFor(theme, style);
    assert.ok(new Set(banners).size > 2 && new Set(ends).size > 2, theme); assert.ok(banners.every(k => MOTIFS[k]) && ends.every(k => END_NAMES.includes(k)), theme);
  }
  const drawn = new Set();
  for (const k of Object.keys(MOTIFS)) { let t = ''; for (let y = 0; y < 48; y++) for (let u = 0; u < 32; u++) { const q = banner(u, y, 7, 3, k); assert.equal(q, banner(31 - u, y, 8, 3, k)); t += q + ' '; } assert.ok(!drawn.has(t), k); drawn.add(t); }
  const hung = new Set();
  for (const k of END_NAMES) { let t = ''; for (let y = 0; y < 28; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) t += (chain(x, y, z, 28, k) || '.') + ' '; assert.ok(!hung.has(t), k); hung.add(t); }
});

test('standing pieces: worn stone only cuts into walls, more of them on Many, and stays the same on both halves of a mirrored plan', () => {
  const n = o => cellsOf(base({ ...STAND, ...o }).model, /worn edges/).length;
  assert.equal(n({}), 0); assert.ok(n({ wear: 'some' }) > 20); assert.ok(n({ wear: 'many' }) > 1.6 * n({ wear: 'some' }));
  const { model: m } = base({ style: 'ring', width: 65, length: 57, symmetric: true, perRoom: false, floors: 1, wear: 'many' }), list = cellsOf(m, /worn edges/), on = new Set(list.map(String));
  const off = list.filter(([x, y, z]) => !on.has(String([m.W - 1 - x, y, z]))).length;
  assert.ok(off <= list.length * 0.04, `${off} of ${list.length}`);
  assert.equal(formState({ ...DEFAULT(), fineDetail: 'tiles' }).hidden.centerpieceAtF, true); assert.equal(formState({ ...DEFAULT(), fineDetail: 'tiles', centerpiece: 'theme' }).hidden.centerpieceAtF, false);
});

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-&/()+?.\':!,', inkOf = (c, h, serif) => Array.from({ length: h }, (_, y) => Array.from({ length: textWidth(c, h, serif) }, (_, x) => pixel(c, x, y, h, serif) ? '#' : '.').join('')).join('/');
test('lettering: every letter, digit and mark can be told from the others at every height, plain and with serifs', () => {
  for (const h of [5, 10, 13, 16, 20, 24]) for (const serif of [false, true]) {
    const seen = new Map();
    for (const c of CHARS) { const q = inkOf(c, h, serif); assert.ok(q.includes('#')); if (!seen.has(q)) seen.set(q, c); else assert.fail(`${c} is ${seen.get(q)} at ${h}`); if (h > 5 && /[A-Z0-9]/.test(c)) { const l = q.split('/'); assert.ok(l[0].includes('#') && l[h - 1].includes('#'), `${c} at ${h}`); } }
  }
  assert.notEqual(inkOf('A', 16, true), inkOf('A', 16, false)); assert.ok(serifFor('Castle', 'grid') && serifFor('White lab', 'castle') && serifFor('Desert tomb', 'grid') && !serifFor('White lab', 'grid') && !serifFor('Tomb world', 'grid'));
});

test('lettering: letters stay open: each closes round as many gaps as it should at every height signs use', () => {
  const HOLES = { A: 1, B: 2, D: 1, O: 1, P: 1, R: 1, 0: 1, 6: 1, 8: 2, 9: 1 };
  // (without Q, whose tail makes one of its own, K, whose arm may meet its foot, and 4, which is open or closed)
  for (const h of [5, 10, 13, 16, 20, 24]) for (const serif of h > 5 ? [false, true] : [false]) for (const c of 'ABCDEFGHIJLMNOPRSTUVWXYZ012356789' + (h < 16 ? 'K' : '')) {
    const w = textWidth(c, h, serif) + 2, ink = (x, y) => y >= 0 && y < h && x >= 0 && x < w - 2 && pixel(c, x, y, h, serif), met = new Set(); let gaps = -1;
    for (let y = -1; y <= h; y++) for (let x = -1; x < w - 1; x++) {
      if (ink(x, y) || met.has(`${x},${y}`)) continue;
      gaps++; const todo = [[x, y]]; met.add(`${x},${y}`);
      while (todo.length) { const [a, b] = todo.pop(); for (const [p, q] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) if (p >= -1 && p < w - 1 && q >= -1 && q <= h && !ink(p, q) && !met.has(`${p},${q}`)) { met.add(`${p},${q}`); todo.push([p, q]); } }
    }
    assert.equal(gaps, HOLES[c] || 0, `${c} at ${h}${serif ? ' with serifs' : ''}`);
  }
});

test('lettering: nothing on a sign touches its name, and the name keeps clear of the board\'s edge and cut corners', () => {
  for (const n of ['WEST ROOM', 'OFFICE BLOCK', 'LOBBY 3', 'MAIN HALL', 'SW TOWER', 'EAST GATEHOUSE', 'WORKSHOP', 'MMMM WWWW', 'LAB']) for (const serif of [false, true]) for (const t of layOut(n, serif)) {
    const q = board(t.n, t.rows, t.emblem ? 1 : -1, t.lines);
    for (let y = 0; y < q.H; y++) for (let x = 0; x < q.W; x++) if (q.px[x + q.W * y] === LETTER) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = q.px[x + a + q.W * (y + b)]; assert.ok(k === LETTER || k === 1, `${n} ${t.n} by ${t.rows} at ${x}, ${y}: ${k}`); }
  }
});

test('lettering: a list never cuts a name inside a word, and has a second column only where the names in both fit whole', () => {
  assert.equal(shorten('MAIN HALL', 33), 'MAIN'); assert.equal(shorten('NORTH-WEST ROOM', 33), 'NW ROOM'); assert.equal(shorten('SOUTH-WEST TOWER', 33), 'SW');
  const names = ['WEST GATEHOUSE', 'SOUTH-WEST TOWER', 'EAST GATEHOUSE', 'MAIN HALL', 'NORTH TOWER', 'CORE'], words = new Set([...names.flatMap(n => n.split(/[ -]/)), 'SW']), of = (l, n, two) => fillList(l.map(s => ({ s, dir: 0 })), n, 4, two);
  for (const n of [3, 4, 5]) for (const two of [false, true]) {
    const got = of(names, n, two); assert.ok(got.length >= 3 && got.length <= 8);
    for (const q of got) { for (const w of q.s.split(' ')) assert.ok(words.has(w), q.s); assert.ok(q.x + 7 + textWidth(q.s) <= 16 * n - 4); }
  }
  assert.equal(of(names, 5, true).length, 4);
  const short = of(['CORE', 'SOUTH', 'WEST', 'EAST', 'NORTH', 'LAB 2'], 5, true); assert.equal(short.length, 6);
  for (const a of short) for (const b of short) if (a.row === b.row && a.x < b.x) assert.ok(a.x + 7 + textWidth(a.s) + 3 < b.x);
});

test('lettering: names on signs never take glowstone or a lantern, which breaks their letters up', () => {
  const { model: m } = base({ preset: 'Castle', style: 'castle', width: 72, length: 72, roomSigns: 'lit', directory: 'both', buildingSign: 'lit' }); let n = 0;
  m.pal.forEach((p, v) => { if (p?.detail && m.counts[v] && /room sign|list of rooms|building sign/.test(p.label)) { n++; for (const d of p.detail) if (/glowstone|lantern/i.test(d.block.id)) assert.ok(/lightgem/.test(d.block.id), d.block.id); } });
  assert.ok(n > 10);
});

test('a floor design picked for one room in the Rooms list reaches the build', () => {
  const S = { ...DEFAULT(), style: 'grid', width: 64, length: 50, floors: 1, rooms: 8 }; S.palette = { ...presets(cat)[S.preset] };
  const a = compute(S, cat), room = a.plan.lays[0].spaces.find(s => s.kind === 'room'), b = compute({ ...S, roomOverrides: { [room.name]: { floor: 'pads' } } }, cat);
  const other = [...a.model.vox].map((v, i) => a.model.pal[v]?.label === b.model.pal[b.model.vox[i]]?.label ? -1 : i).filter(i => i >= 0), { W, L } = a.model;
  assert.ok(other.length > 5); for (const i of other) assert.equal(a.plan.lays[0].sid[i % (W * L)], room.id);
});

test('views: no tile is painted over by one behind it', () => {
  let lines = 0;
  for (const name of ['hourglass', 'cat', 'owl', 'giant', 'lotus']) for (let c = 0; c < 18; c++) {
    const X = c % 3, Z = Math.floor(c / 3) % 3, Y = 2 * Math.floor(c / 9), at = (x, y, z) => figureAt(name, 16 * X + x - 23.5, 16 * Y + y + 0.5, 16 * Z + z - 23.5) || null;
    const faces = detailFaces({ detail: boxesOf(at).map(b => ({ ...b, block: { id: b.block, flags: 0 } })) }, c % 4).filter(f => f.n[0] + f.n[1] + f.n[2] > 0)
      .map(f => ({ ax: f.n.findIndex(v => v), lo: [0, 1, 2].map(i => 16 * Math.min(...f.pts.map(p => p[i]))), hi: [0, 1, 2].map(i => 16 * Math.max(...f.pts.map(p => p[i]))) }));
    // along a sight line the face painted last is the one nearest the eye
    for (let i = 0; i < 40; i++) {
      const o = [(i * 7.31 + 0.37) % 16, (i * 3.77 + 0.61) % 16, (i * 11.13 + 0.23) % 16]; let last = null, near = null, best = -99;
      for (const f of faces) { const s = f.lo[f.ax] - o[f.ax]; if ([0, 1, 2].every(k => k === f.ax || o[k] + s > f.lo[k] && o[k] + s < f.hi[k])) { last = f; if (s > best) { best = s; near = f; } } }
      if (last) lines++; assert.equal(last, near, `${name}, block ${X}, ${Y}, ${Z}`);
    }
  }
  assert.ok(lines > 1000, `${lines}`);
});

// ---------------------------------------------------------------- the plain features redone in tiles (features.js)
const DONE = { outsideTiles: true, castleTiles: true, insideTiles: true };
const KINDS = /^(Street lamp|Fountain|Obelisk|Statue|Footbridge railing|Portcullis|Murder hole|Drawbridge chain|Niche|Sarcophagus|Glass roof)$|with (a kerb|a road line|a drain|a manhole|a moulding|a cap|boards|an iron strap)$/;
const BASES = [
  { style: 'city', seed: 3, width: 80, length: 80, floors: 2, water: true, preset: 'Cityscape' },
  { style: 'village', seed: 7, width: 80, length: 80, water: true, preset: 'Timber hall' },
  { style: 'castle', seed: 3, width: 80, length: 80, floors: 2, moat: true, drawbridge: true, portcullis: true, wallNiches: true, preset: 'Castle' },
  { style: 'necropolis', width: 84, length: 110, avenue: 'statues', sarcophagus: true, wallNiches: true, preset: 'Desert tomb' },
  { style: 'ring', width: 64, length: 64, obelisks: 'pairs', courtyard: 'glass', wallNiches: true, preset: 'Neo lab' },
];
const kindsOf = m => { const c = {}; m.pal.forEach((p, v) => { if (p?.detail && m.counts[v] && KINDS.test(p.label)) { const k = p.label.replace(/^.* with (an? )?/, ''); c[k] = (c[k] || 0) + m.counts[v]; } }); return c; };

test('features: every kind is redone somewhere, each in the blocks it stood in, with no floor darker and no slope seam more', () => {
  const all = {};
  for (const b of BASES) {
    const one = compute({ ...DEFAULT(), ...OFF, fineDetail: 'tiles', detailLimit: '0', ...b, ...DONE, palette: { ...presets(cat)[b.preset] } }, cat), two = compute({ ...DEFAULT(), ...OFF, fineDetail: 'tiles', detailLimit: '0', ...b, palette: { ...presets(cat)[b.preset] } }, cat);
    const m = one.model, o = two.model, found = kindsOf(m);
    assert.deepEqual(kindsOf(o), {});
    for (const k in found) all[k] = (all[k] || 0) + found[k];
    assert.ok(one.stats.dark <= two.stats.dark, b.style); assert.equal(m.seams.length, o.seams.length);
    for (let i = 0; i < o.vox.length; i++) {
      const p = m.pal[m.vox[i]], q = o.pal[o.vox[i]];
      if (!q) assert.ok(!p || /^(Fountain|Drawbridge chain)$/.test(p.label), `${b.style}: ${p?.label} where nothing stood`);
      else if (!p) assert.ok(!q.detail);                       // (a statue is smaller than the blocks it stands for)
      if (p?.detail && KINDS.test(p.label)) for (const [j, { box: r }] of p.detail.entries()) {
        assert.ok(r.every(n => Number.isInteger(n) && n >= 0 && n <= 16) && volume(r) > 0);
        for (const { box: t } of p.detail.slice(j + 1)) assert.ok(![0, 1, 2].every(a => r[a] < t[a + 3] && t[a] < r[a + 3]), p.label);
      }
    }
  }
  assert.deepEqual(Object.keys(all).sort(), ['Drawbridge chain', 'Footbridge railing', 'Fountain', 'Glass roof', 'Murder hole', 'Niche', 'Obelisk', 'Portcullis', 'Sarcophagus', 'Statue', 'Street lamp', 'boards', 'cap', 'drain', 'iron strap', 'kerb', 'manhole', 'moulding', 'road line']);
});

test('features: lamps, niches and the sarcophagus still give light, streets stay full blocks, and past the limit the plain blocks are back', () => {
  const of = (b, more) => compute({ ...DEFAULT(), ...OFF, fineDetail: 'tiles', detailLimit: '0', ...b, ...DONE, ...more, palette: { ...presets(cat)[b.preset] } }, cat).model;
  for (const [b, re, tall] of [[BASES[0], /^Street lamp$/, 3], [BASES[2], /^Niche$/, 2], [BASES[3], /^Statue$/, 4]]) {
    const m = of(b), WL = m.W * m.L, is = i => m.pal[m.vox[i]]?.detail && re.test(m.pal[m.vox[i]].label);
    let n = 0;
    for (let i = WL; i < m.vox.length; i++) if (is(i) && !is(i - WL)) { n++; assert.ok(Array.from({ length: tall }, (_, k) => is(i + k * WL) ? m.pal[m.vox[i + k * WL]].light : 0).some(l => l >= 14), `${re} ${i}`); }
    assert.ok(n > 3, `${re}: ${n}`);
  }
  const city = of(BASES[0]);
  for (const p of city.pal) if (p?.detail && /with (a kerb|a road line|a drain|a manhole)$/.test(p.label)) assert.equal(p.detail.reduce((n, d) => n + volume(d.box), 0), 4096);
  // (a medieval town has kerbs, but no drains or manholes)
  const town = kindsOf(of({ ...BASES[0], preset: 'Timber hall' })); assert.ok(town.kerb && !town.drain && !town.manhole);
  const none = of(BASES[3], { detailLimit: '1' }), plain = compute({ ...DEFAULT(), ...OFF, fineDetail: 'tiles', detailLimit: '1', ...BASES[3], palette: { ...presets(cat)[BASES[3].preset] } }, cat).model;
  assert.deepEqual(kindsOf(none), {}); assert.ok(none.warnings.some(w => /street lamps, fountains and statues/.test(w)));
  for (let i = 0; i < plain.vox.length; i++) assert.equal(none.pal[none.vox[i]]?.id, plain.pal[plain.vox[i]]?.id);
});

test('railings: along a flight or a spiral they follow the steps, with none of the old blocks left beside them, and every floor stays lit', () => {
  for (const [style, preset] of [['city', 'White lab'], ['castle', 'Castle'], ['tower', 'Steam era'], ['tower', 'Desert tomb'], ['grid', 'Warehouse']]) {
    const S = { ...DEFAULT(), ...OFF, fineDetail: 'tiles', detailLimit: '0', style, preset, seed: 3, width: 72, length: 72, floors: 3, palette: { ...presets(cat)[preset], rail: { id: 'minecraft:iron_bars', meta: 0 } } };
    const a = compute(S, cat), b = compute({ ...S, thinRails: true }, cat), m = b.model, WL = m.W * m.L, rail = S.palette.rail, is = (q, i) => /^Stair railing$/.test(q.pal[q.vox[i]]?.label || '');
    let n = 0, left = 0;
    for (let i = WL; i < m.vox.length; i++) {
      if (is(m, i)) { n++; assert.ok(m.pal[m.vox[i]].detail.length <= 300); const was = a.model.pal[a.model.vox[i]]; assert.ok(!was || was.id === rail.id, `${style}: only air or a railing block gives way`); }
      const p = m.pal[m.vox[i]], q = m.pal[m.vox[i + WL]], y = i / WL | 0;
      if (p && q && p.id === rail.id && q.id === rail.id && (p.meta | 0) === (rail.meta | 0) && y + 1 < m.H) left++;
    }
    assert.ok(n > 5, `${style}: ${n}`); assert.equal(left, 0, `${style}: railing blocks on top of each other`); assert.ok(b.stats.dark <= a.stats.dark, `${style}: dark ${b.stats.dark}`);
  }
});

// ---------------------------------------------------------------- plant life (plants.js)
const GREENERY = /^(Potted plant|Seedling tank|Climbing plant|Hanging basket|Roots|Flower bed|Hedge|Garden plant|Water plant)$/;
test('plants: every kind grows somewhere, only where there was air, clear of the ways through, and no floor is darker', () => {
  for (const [, kit] of KITS) for (const k of [...kit.room, ...kit.door, ...kit.wild]) assert.ok(PLANTS[k], k);
  for (const k of [...KITS.flatMap(q => q[1].door)]) assert.equal(PLANTS[k][0], 0, `${k} fits beside a door`);
  assert.notEqual(kitFor('White lab', 'necropolis'), kitFor('White lab', 'grid')); assert.equal(kitFor('Nether fortress', 'castle'), kitFor('Nether fortress', 'grid'));
  const all = {}, ON = { potPlants: true, wallPlants: true, groundPlants: true };
  for (const [preset, style] of [['White lab', 'city'], ['Desert tomb', 'necropolis'], ['Castle', 'castle'], ['Timber hall', 'village'], ['Nether fortress', 'grid'], ['End city', 'ring'], ['Arcane sanctum', 'village'], ['Steam era', 'grid'], ['Warehouse', 'grid']]) {
    const S = { ...DEFAULT(), ...OFF, fineDetail: 'tiles', detailLimit: '0', style, preset, seed: 3, width: 80, length: 80, floors: 1, rooms: 14, roomH: 6, hubH: 7, water: true, palette: { ...presets(cat)[preset] } };
    const a = compute(S, cat), b = compute({ ...S, ...ON }, cat), m = b.model, o = a.model, WL = m.W * m.L, lay = b.plan.lays[0], F = m.floorY | 0, name = `${preset} ${style}`;
    assert.ok(b.stats.dark <= a.stats.dark, `${name}: dark ${b.stats.dark}, ${a.stats.dark} without`);
    let n = 0; const pots = [];
    for (let i = 0; i < m.vox.length; i++) {
      const p = m.pal[m.vox[i]], q = o.pal[o.vox[i]];
      if (!p?.detail || !GREENERY.test(p.label)) { assert.ok(p?.label === q?.label || p && q && (p.glow || p.light || q.glow || q.light), `${name}: ${p?.label}, ${q?.label}`); continue; }      // (auto-lighting may move a light)
      n++; all[p.label] = (all[p.label] || 0) + 1;
      assert.ok(!q, `${name}: ${p.label} in place of ${q?.label}`); assert.ok(p.detail.length <= 300, `${name}: ${p.label} of ${p.detail.length} tiles`);
      if (p.label === 'Water plant' && i / WL - F < 2) assert.ok(/water/.test(o.pal[o.vox[i - WL]]?.id), name);
      if (p.label === 'Potted plant' && (i / WL | 0) === F + 1) pots.push(i % WL);
    }
    assert.ok(n > 20, `${name}: ${n}`);
    for (const c of pots) assert.notEqual(lay.type?.[c], DOOR, name);
    // each group by itself, and none when over the limit
    const few = compute({ ...S, ...ON, detailLimit: '1' }, cat).model; assert.ok(!few.pal.some((p, v) => p?.detail && few.counts[v] && GREENERY.test(p.label)), name);
  }
  assert.deepEqual(Object.keys(all).sort(), ['Climbing plant', 'Flower bed', 'Garden plant', 'Hanging basket', 'Hedge', 'Potted plant', 'Roots', 'Seedling tank', 'Water plant']);
});

test('loading bars: how full one is varies from place to place, and is the same for its mirror image', () => {
  const seen = new Set();
  for (const n of [1, 4, 7, 10]) { const a = picture(`band:loading:0:${n}`, 4, 1), b = picture(`band:loading:0:${n}`, 4, 1); assert.deepEqual([...a.px], [...b.px]); seen.add([...a.px].join('')); }
  assert.equal(seen.size, 4);
  const S = { ...DEFAULT(), style: 'ring', width: 80, length: 80, rooms: 10, symmetric: true, fineDetail: 'tiles', detailLimit: '0', bandPattern: 'loading' }; S.palette = { ...presets(cat)['Space station'] };
  const { model: m } = compute(S, cat), looks = new Set(m.pal.filter((p, i) => p?.detail && m.counts[i] && /tech band/.test(p.label)).map(p => JSON.stringify(p.detail)));
  assert.ok(looks.size > 24, `${looks.size} different blocks`);
});

test('roof vents: few, and only over rooms: none on a corridor, a crossing, a courtyard or a dome', () => {
  for (const o of [{ style: 'ring', width: 116, length: 92, rooms: 8, roundCrossings: true, corridorCeiling: 'glass', yards: 'theme' }, { style: 'grid', width: 96, length: 96, rooms: 12, floors: 2 }]) {
    const S = { ...DEFAULT(), corridor: 4, roomH: 7, corrH: 6, hubH: 9, fineDetail: 'tiles', detailLimit: '0', roofVents: true, ...o }; S.palette = { ...presets(cat)['Space station'] };
    const { model: m, plan } = compute(S, cat), { W, L } = m, cells = new Set(); let units = 0;
    for (let i = 0; i < m.vox.length; i++) if (m.pal[m.vox[i]]?.label === 'Roof vent') cells.add(i);
    for (const i of cells) { if (!cells.has(i - 1) && !cells.has(i - W)) units++; const c = i % (W * L), l = plan.lays[plan.lays.length - 1]; if (l.type[c] === FLOOR) assert.notEqual(l.spaces[l.sid[c]].kind, 'corridor'); else assert.ok(l.type[c] === WALL || l.type[c] === DOOR); }
    assert.ok(units > 0 && units <= Math.max(1, Math.round(W * L / 1500)), `${units} units`);
  }
});
