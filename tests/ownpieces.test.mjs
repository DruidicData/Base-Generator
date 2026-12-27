// Pieces of your own: read from schematics (docs/js/readschematic.js), kept in the plan and stood in rooms, courtyards and as monuments (docs/js/ownpieces.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute, blockInfo, paletteInfo } from '../docs/js/pipeline.js';
import { DEFAULT, adoptSettings } from '../docs/js/themes.js';
import { schematicNBT, nbtBytes } from '../docs/js/schematic.js';
import { turnModel } from '../docs/js/turn.js';
import { readSchematic, readNBT } from '../docs/js/readschematic.js';
import { readModel } from '../docs/js/readmodel.js';
import { addPiece, dropPiece, ownKeyOf, ownOptions, readPiece, pieceAt, piecePicture, standing, OWN_MOST, OWN_TILES } from '../docs/js/ownpieces.js';
import { boxesOf, boxAt, TILES_BLOCK } from '../docs/js/detail.js';
import { SHAPE, solidAt } from '../docs/js/shapes.js';
import { form } from '../docs/js/settings.js';
import { menuForm } from '../docs/js/menuform.js';
import { roomPieces, setRoomPiece } from '../docs/js/rooms.js';

const CAT = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const B = (id, meta = 0) => blockInfo(CAT, { id, meta });
const tiles = at => ({ id: TILES_BLOCK, meta: 0, detail: boxesOf(at) });
// a model of these blocks: [x, y, z, block]
function model(list) {
  const [W, H, L] = [0, 1, 2].map(i => Math.max(...list.map(q => q[i])) + 1), pal = [null], vox = new Uint16Array(W * H * L);
  for (const [x, y, z, p] of list) { let k = pal.indexOf(p); if (k < 0) k = pal.push(p) - 1; vox[x + W * (z + L * y)] = k; }
  return { W, H, L, pal, vox, floorY: 0 };
}
const red = B('etfuturum:concrete', 14), gold = B('minecraft:gold_block'), quartz = B('minecraft:quartz_block'), dyed = { ...B('etfuturum:concrete'), dye: 0x8040c0 };
// a lopsided statue: a block of quartz, a ball of tiles on it with one gold eye to the south and a purple tail to the east
const ball = tiles((x, y, z) => Math.hypot(x - 7.5, y - 7.5, z - 7.5) < 7.6 ? z > 12 && y > 9 && x < 7 ? gold : red : null), tail = tiles((x, y, z) => y < 5 && x < 12 && Math.abs(z - 7.5) < 3 ? dyed : null);
const statue = model([[0, 0, 0, quartz], [0, 1, 0, ball], [1, 1, 0, tail]]);
const read = (m, name = 'Statue') => readSchematic(schematicNBT(m), name, CAT);
const NAMES = q => !q ? null : `@${q.id}|${q.meta | 0}${q.dye == null ? '' : `|${q.dye}`}`;
// what the model has at a sixteenth
const inModel = (m, x, y, z) => { const p = m.pal[m.vox[(x >> 4) + m.W * ((z >> 4) + m.L * (y >> 4))]]; return !p ? null : NAMES(p.detail ? boxAt(p, x & 15, y & 15, z & 15)?.block : p); };
const same = (q, m) => { for (let y = 0; y < 16 * m.H; y++) for (let z = 0; z < 16 * m.L; z++) for (let x = 0; x < 16 * m.W; x++) if (pieceAt(q, x, y, z) !== inModel(m, x, y, z)) assert.fail(`${x} ${y} ${z}: ${pieceAt(q, x, y, z)} is not ${inModel(m, x, y, z)}`); };

test('own pieces: a schematic of tiles and blocks reads back sixteenth for sixteenth, its blocks and dyes kept', () => {
  const r = read(statue), q = readPiece(r.piece);
  same(q, statue); assert.deepEqual(r.left, []); assert.equal(r.tiles, 1 + ball.detail.length + tail.detail.length);
  assert.deepEqual(readPiece(JSON.parse(JSON.stringify(r.piece))).inks, q.inks);
  assert.equal(read(statue).piece.id, r.piece.id); assert.notEqual(read(turnModel(statue, 1)).piece.id, r.piece.id);
});

test('own pieces: slabs, stairs, fences, panes, snow and ArchitectureCraft shapes read as their shapes; what has none is left out and named', () => {
  const list = [['minecraft:stone_slab', 0], ['minecraft:stone_slab', 8], ['minecraft:stone_stairs', 0], ['minecraft:stone_stairs', 7], ['minecraft:fence', 0], ['minecraft:glass_pane', 0], ['minecraft:snow_layer', 3], ['minecraft:carpet', 14], ['minecraft:torch', 5]].map(([id, meta]) => B(id, meta));
  const ac = { ...quartz, shape: SHAPE.roof, side: 0, turn: 1 }, column = { ...quartz, shape: SHAPE.corinthianCapital, side: 0, turn: 0 }, r = read(model([...list.map((p, i) => [2 * i, 0, 0, p]), [18, 0, 0, ac], [20, 0, 0, column]])), q = readPiece(r.piece);
  const count = c => { let n = 0; for (let j = 0; j < 4096; j++) if (pieceAt(q, 16 * c + (j & 15), j >> 8, j >> 4 & 15)) n++; return n; };
  assert.deepEqual([0, 2, 4, 6].map(count), [2048, 2048, 3072, 3072]);
  assert.ok(pieceAt(q, 0, 0, 0) && !pieceAt(q, 0, 8, 0)); assert.ok(!pieceAt(q, 32, 0, 0) && pieceAt(q, 32, 8, 0));
  assert.ok(pieceAt(q, 64 + 12, 12, 3) && !pieceAt(q, 64 + 3, 12, 3));            // (stairs that climb to the east)
  assert.equal(count(12), 8 * 256); assert.equal(count(14), 256); assert.equal(count(16), 0); assert.equal(count(8), 16 * 16); assert.ok(count(10) > 0 && count(10) < 1200);
  for (let j = 0; j < 4096; j += 7) { const [x, y, z] = [j & 15, j >> 8, j >> 4 & 15]; assert.equal(!!pieceAt(q, 18 * 16 + x, y, z), solidAt(ac, (x + 0.5) / 16 - 0.5, (y + 0.5) / 16 - 0.5, (z + 0.5) / 16 - 0.5)); }
  assert.ok(count(20) > 800 && count(20) < 4000); assert.equal(r.left.length, 1); assert.match(r.left[0], /^1 × .*torch/i);
});

// a file as the game itself would write it: tags with numbers over 255, tiles with slopes
const tile = (box, more) => ['compound', { tID: ['string', 'BlockTileBlock'], bSize: ['int', 1], ...Object.fromEntries(['minX', 'minY', 'minZ', 'maxX', 'maxY', 'maxZ'].map((k, i) => ['bBox0' + k, ['int', box[i]]])), block: ['string', 'minecraft:stone'], meta: ['int', 0], ...more }];
const cut = (type, turn, size, more) => ({ cutoutType: ['byte', type], cutoutOrientation: ['byte', turn], ...Object.fromEntries(['X', 'Y', 'Z'].flatMap((k, i) => [['cutoutSize' + k, ['int', size[i]]], ['cutoutPos' + k, ['int', 0]]])), ...more });
function saved({ ids, mapping, extra, te = [], W = ids.length, key = 'BlockMapping' }) {
  return nbtBytes('Schematic', { Width: ['short', W], Height: ['short', 1], Length: ['short', 1], Materials: ['string', 'Alpha'], Blocks: ['bytes', Uint8Array.from(ids, i => i & 255)], Data: ['bytes', new Uint8Array(ids.length)], Entities: ['list', ['compound', []]], TileEntities: ['list', ['compound', te]],
    [key]: ['compound', Object.fromEntries(Object.entries(mapping).map(([k, v]) => [k, [v > 32767 ? 'int' : 'short', v]]))], ...extra });
}
test('own pieces: block numbers over 255 are read as WorldEdit and as Schematica write them', () => {
  const ids = [0x123, 0x456, 0x789], mapping = { 'minecraft:stone': 0x123, 'minecraft:gold_block': 0x456, 'minecraft:iron_block': 0x789 }, inks = ['@minecraft:stone|0', '@minecraft:gold_block|0', '@minecraft:iron_block|0'];
  const check = bytes => { const q = readPiece(readSchematic(bytes, 'x', CAT).piece); assert.deepEqual([0, 16, 32].map(x => pieceAt(q, x, 0, 0)), inks); };
  check(saved({ ids, mapping, extra: { AddBlocks: ['bytes', Uint8Array.of(0x41, 0x07)] } }));                                    // (the first in the low half)
  check(saved({ ids, mapping, key: 'SchematicaMapping', extra: { AddBlocks: ['bytes', Uint8Array.of(0x14, 0x70)] } }));             // (the first in the high half)
  check(saved({ ids: [0x5123, 0x5456, 0x5789], mapping: { 'minecraft:stone': 0x5123, 'minecraft:gold_block': 0x5456, 'minecraft:iron_block': 0x5789 }, key: 'SchematicaMapping', extra: { BlockIdBytes: ['byte', 2], AddBlocks: ['bytes', Uint8Array.of(0x51, 0x54, 0x57)] } }));
  check(saved({ ids: [0x35123, 0x35456, 0x35789], mapping: { 'minecraft:stone': 0x35123, 'minecraft:gold_block': 0x35456, 'minecraft:iron_block': 0x35789 }, extra: { AddBlocks: ['bytes', Uint8Array.of(0x41, 0x07)], AddBlocks2: ['bytes', Uint8Array.of(0x55, 0x05)], AddBlocks3: ['bytes', Uint8Array.of(3, 3, 3)] } }));
});

test('own pieces: LittleTiles\' slopes, posts and pulled boxes are read as they look', () => {
  const at = (t, box = [0, 0, 0, 16, 16, 16]) => { const q = readPiece(readSchematic(saved({ ids: [7], mapping: { [TILES_BLOCK]: 7 }, te: [{ id: ['string', 'LittleTilesTileEntity'], x: ['int', 0], y: ['int', 0], z: ['int', 0], tilesCount: ['int', 1], t0: tile(box, t) }] }), 'x', CAT).piece); return (x, y, z) => !!pieceAt(q, x, y, z); };
  const all = f => { let n = 0; for (let j = 0; j < 4096; j++) if (f(j & 15, j >> 8, j >> 4 & 15)) n++; return n; };
  const slope = at(cut(1, 0, [16, 16, 16])); assert.ok(slope(3, 14, 0) && slope(3, 0, 14) && !slope(3, 9, 9)); assert.equal(all(slope), 16 * 120);
  const over = at(cut(1, 0, [16, 16, 16], { cutoutInverted: ['byte', 1] })); assert.equal(all(over), 16 * 136);
  const small = at(cut(1, 0, [8, 8, 8]), [4, 0, 4, 12, 8, 12]); assert.equal(all(small), 8 * 28); assert.ok(small(4, 6, 4) && !small(4, 6, 11));
  const turns = new Set(); for (let n = 0; n < 48; n++) { const f = at(cut(9, n, [16, 16, 16])); let s = ''; for (let j = 0; j < 4096; j += 5) s += +f(j & 15, j >> 8, j >> 4 & 15); turns.add(s); assert.ok(all(f) > 400 && all(f) < 800, `turn ${n}`); }
  assert.ok(turns.size >= 24);
  const corner = (list, more) => Object.fromEntries(list.flatMap((p, j) => ['X', 'Y', 'Z'].map((k, i) => [`cutoutCorner${j}${k}`, ['int', p[i]]])));
  const wedge = at(cut(12, 0, [16, 16, 16], corner([[0, 0, 0], [16, 0, 0], [0, 16, 0], [8, 16, 0], [0, 0, 16], [16, 0, 16], [0, 16, 16], [8, 16, 16]]))); assert.ok(wedge(14, 0, 5) && !wedge(14, 14, 5) && wedge(3, 14, 5)); assert.ok(Math.abs(all(wedge) - 3072) < 140);
  const post = at(cut(2, 0, [16, 16, 4], { cutoutThickness: ['int', 4], cutoutFaceStart: ['byte', 1], cutoutFaceEnd: ['byte', 0] }), [0, 0, 0, 16, 16, 4]); assert.ok(post(1, 0, 1) && post(14, 15, 1) && !post(14, 0, 1));
});

test('own pieces: a file that is no schematic, has no names, is empty or too large says so', () => {
  const says = (bytes, re) => assert.throws(() => readSchematic(bytes, 'x', CAT), re);
  says(new Uint8Array(0), /not a schematic/); says(Uint8Array.of(1, 2, 3), /not a schematic/); says(schematicNBT(statue).slice(0, 300), /not a schematic/); says(nbtBytes('x', { a: ['int', 1] }), /not a schematic/);
  says(saved({ ids: [1], mapping: {}, key: 'Other' }), /no block names/); says(saved({ ids: [0, 0], mapping: { 'minecraft:stone': 1 } }), /no blocks/);
  says(schematicNBT(model([[0, 0, 0, quartz], [40, 0, 0, quartz]])), /41 × 1 blocks and 1 high.*up to 29/); says(schematicNBT(model([[0, 0, 0, B('minecraft:torch', 5)]])), /Nothing.*torch/i);
  assert.equal(readNBT(schematicNBT(statue)).value.Materials, 'Alpha');
  let n = 0; says(schematicNBT(model(Array.from({ length: 24 }, (_, i) => [i, 0, 0, tiles((x, y, z) => (x + y + z + (i >> (x & 3) & 1) * (z & 1)) % 2 ? red : ++n && null)]))), /too much detail/);
});

const plan = (more, m = statue, name = 'Statue') => { const S = adoptSettings({ ...DEFAULT(), fineDetail: 'tiles', detailSet: 'own', ...more }, CAT); assert.equal(addPiece(S, read(m, name).piece), ''); return S; };
const cells = (r, re) => { const { W, L, vox, pal } = r.model, out = []; vox.forEach((v, i) => { const p = pal[v]; if (p?.detail && re.test(p.label)) out.push([i % W, i / (W * L) | 0, (i / W | 0) % L, p]); }); return out; };

test('own pieces: kept in the plan, offered as a choice everywhere a centrepiece or a monument is, and gone everywhere when taken out', () => {
  const S = plan({ centerpieceAt: 'rooms' }), k = ownKeyOf(S.ownPieces[0]);
  S.centerpiece = S.monument = k; setRoomPiece(S, 0, 'Core', k);
  const T = adoptSettings(JSON.parse(JSON.stringify(S)), CAT); assert.deepEqual(T, S);
  assert.deepEqual(ownOptions(S), [[k, 'Your own: Statue']]); assert.ok(roomPieces(S).some(q => q[0] === k));
  const items = form(S).panels.flatMap(p => p.groups).flatMap(g => g.items); for (const key of ['centerpiece', 'monument']) assert.ok(items.find(i => i.key === key).options.some(q => q[0] === k), key);
  const menu = menuForm(S).tiles.items.centerpiece.choices.find(q => q[0] === k); assert.deepEqual(menu, [k, 'Statue', '', '', 'Your own']);
  // (the same name again: the new one takes its place)
  assert.equal(addPiece(S, read(turnModel(statue, 1)).piece), ''); assert.equal(S.ownPieces.length, 1); assert.notEqual(S.centerpiece, k); assert.equal(S.centerpiece, S.monument); assert.equal(Object.values(S.roomOverrides)[0].piece, S.centerpiece);
  dropPiece(S, S.ownPieces[0].id); assert.deepEqual([S.ownPieces, S.centerpiece, S.monument], [[], 'off', 'off']); assert.ok(!Object.values(S.roomOverrides).some(o => o.piece));
  for (let i = 0; i < OWN_MOST; i++) assert.equal(addPiece(S, read(statue, `P${i}`).piece), i ? '' : ''), S.ownPieces[i] && (S.ownPieces[i] = { ...S.ownPieces[i], id: `abcd${i}` });
  assert.match(addPiece(S, read(turnModel(statue, 1), 'One more').piece), /holds 8/);
  // (what isn't a piece, in a plan from elsewhere, is dropped)
  const p = read(statue).piece; for (const wrong of [{ size: [2, 2, 99] }, { cells: p.cells.slice(2) }, { tiles: p.tiles + 'A' }, { inks: ['x'] }, { inks: ['minecraft:stone"|0'] }, { id: '../x' }, { cells: '~~' + p.cells.slice(2) }]) assert.deepEqual(adoptSettings({ ownPieces: [{ ...p, ...wrong }, null, 7], centerpiece: ownKeyOf(p) }, CAT).ownPieces, [], JSON.stringify(wrong));
});

test('own pieces: a centrepiece stands in the core at its own size, in its own blocks, with room to walk round it; mirrored rooms have it mirrored', () => {
  const S = plan({ centerpieceAt: 'rooms' }); S.centerpiece = ownKeyOf(S.ownPieces[0]);
  const r = compute(S, CAT), list = cells(r, /Centrepiece/); assert.ok(list.length >= 3); assert.equal(list.length % 1, 0);
  const inks = new Set(list.flatMap(q => q[3].detail.map(d => NAMES(d.block)))); assert.deepEqual([...inks].sort(), ['@etfuturum:concrete|0|8405184', '@etfuturum:concrete|14', '@minecraft:gold_block|0', '@minecraft:quartz_block|0']);
  const volume = a => list.flatMap(q => q[3].detail).filter(d => NAMES(d.block) === a).reduce((n, d) => n + (d.box[3] - d.box[0]) * (d.box[4] - d.box[1]) * (d.box[5] - d.box[2]), 0), one = a => { let n = 0; const q = readPiece(S.ownPieces[0]); for (let y = 0; y < 32; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 32; x++) if (pieceAt(q, x, y, z) === a) n++; return n; };
  const n = volume('@minecraft:quartz_block|0') / 4096; assert.ok(n >= 1 && n % 1 === 0, 'whole statues'); for (const a of inks) assert.equal(volume(a), n * one(a), a);
  // turned the other ways, and mirrored
  const q = readPiece(S.ownPieces[0]); for (const s of 'NSEW') for (const hand of [1, -1]) { const f = standing(q, 2, 2, s, hand); let v = 0; for (let y = 0; y < 32; y++) for (let z = 0; z < 32; z++) for (let x = 0; x < 32; x++) if (f(x, y, z)) v++; assert.equal(v, [...inks].reduce((t, a) => t + one(a), 0), s + hand); }
});

test('own pieces: one that fits nowhere is left out, with a note', () => {
  const big = model(Array.from({ length: 21 }, (_, i) => [i, 0, 0, quartz])), S = plan({}, big, 'Long wall'); S.centerpiece = ownKeyOf(S.ownPieces[0]);
  const r = compute(S, CAT); assert.equal(cells(r, /Centrepiece/).length, 0); assert.ok(r.model.warnings.some(w => /^Long wall has no room/.test(w)), r.model.warnings.join());
});

test('own pieces: as a monument it stands on its base as large as fits, its whole blocks as blocks, its base wide enough', () => {
  const S = plan({ width: 96, length: 96, monumentSize: 15 }); S.monument = ownKeyOf(S.ownPieces[0]);
  const r = compute(S, CAT), m = r.model.monuments[0]; assert.ok(m, r.model.warnings.join());
  const at = (x, y, z) => r.model.pal[r.model.vox[x + r.model.W * (z + r.model.L * y)]], own = []; for (let y = m.y + 4; y < r.model.H; y++) for (let z = m.z + 3; z < m.z + m.n - 3; z++) for (let x = m.x + 3; x < m.x + m.n - 3; x++) { const p = at(x, y, z); if (p) own.push(p); }
  // (9 across: four times as large. Its quartz block is 4 × 4 × 4, half a block over, or whole blocks)
  const kinds = new Set(own.flatMap(p => p.detail ? p.detail.map(d => NAMES(d.block)) : [NAMES(p)])); assert.ok(kinds.has('@minecraft:quartz_block|0') && kinds.has('@minecraft:gold_block|0'), [...kinds].join());
  const wide = model([[0, 0, 0, quartz], [19, 0, 19, gold], [10, 5, 10, red]]), T = plan({ width: 96, length: 96, monumentSize: 12 }, wide, 'Wide'); T.monument = ownKeyOf(T.ownPieces[0]);
  const w = compute(T, CAT).model; assert.ok(w.monuments[0].n >= 26, String(w.monuments[0]?.n)); assert.ok(w.vox.some(v => w.pal[v] && NAMES(w.pal[v]) === '@etfuturum:concrete|14'));
});

test('own pieces: with no light sources one that shines goes dark, and its picture shows it', () => {
  const lamp = B('minecraft:glowstone'), S = plan({ noLights: true }, model([[0, 0, 0, lamp], [0, 1, 0, ball]]), 'Lamp'); S.centerpiece = ownKeyOf(S.ownPieces[0]);
  const r = compute(S, CAT); for (const p of new Set([...r.model.vox].map(v => r.model.pal[v]))) if (p) assert.ok(!(p.light > 0), p.label);
  const pic = piecePicture(read(statue).piece, () => 'ffffff'); assert.equal(pic.length, 2400); const n = pic.filter(Boolean).length; assert.ok(n > 300 && n < 2000, String(n));
  assert.ok(paletteInfo(S, CAT).detail['@minecraft:glowstone|0'].light > 0);
});

// ---------------------------------------------------------------- 3D models
const box = (x0, y0, z0, x1, y1, z1, n) => { const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]; return { v, f: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].map(q => q.map(i => i + n)) }; };
const obj = parts => { let n = 1, s = ''; for (const [m, ...b] of parts) { const { v, f } = box(...b, n); n += 8; s += `usemtl ${m}\n${v.map(q => `v ${q.join(' ')}`).join('\n')}\n${f.map(q => `f ${q.map(i => `${i}/1/1`).join(' ')}`).join('\n')}\n`; } return new TextEncoder().encode(s); };
const filled = q => { let n = 0; for (let y = 0; y < 16 * q.h; y++) for (let z = 0; z < 16 * q.l; z++) for (let x = 0; x < 16 * q.w; x++) if (pieceAt(q, x, y, z)) n++; return n; };

test('own pieces: a 3D model becomes tiles at the size asked, its inside filled, in its colours, its front to the front', () => {
  // two cubes on a slab, in two colours; the red one at the front (+z)
  const file = obj([['grey', 0, 0, 0, 4, 1, 4], ['red', 0, 1, 3, 1, 2, 4], ['blue', 3, 1, 0, 4, 3, 1]]), mtl = 'newmtl red\nKd 0.8 0.1 0.1\nnewmtl blue\nKd 0.1 0.1 0.8\nnewmtl grey\nKd 0.5 0.5 0.5\n';
  for (const blocks of [1, 2, 4]) {
    const r = readModel(file, 'thing.obj', blocks, mtl), q = readPiece(r.piece), u = 4 * blocks; assert.deepEqual([q.w, q.h, q.l], [blocks, Math.ceil(3 * blocks / 4), blocks]); assert.equal(filled(q), (16 + 1 + 2) * u ** 3);
    const dye = (x, y, z) => +pieceAt(q, x, y, z).split('|').pop(), red = dye(u / 2 | 0, u + 1, 4 * u - 1), blue = dye(3 * u + 1, 2 * u + 1, 0); assert.ok((red >> 16) > 3 * (red & 255) && (blue & 255) > 3 * (blue >> 16), `${red} ${blue}`);
  }
  assert.equal(readPiece(readModel(file, 'a.obj', 2, '').piece).inks.length, 1);
});

test('own pieces: .stl and .vox models stand on z and face -y; what is no model, or empty, says so', () => {
  // an L: a slab with a wall at its back (y large)
  const tri = (v, f) => f.flatMap(q => [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]).map(t => t.map(i => v[i])), parts = [[0, 0, 0, 2, 2, 1], [0, 1, 1, 2, 2, 2]].map(b => box(...b, 0)), all = parts.flatMap(({ v, f }) => tri(v, f));
  const text = `solid a\n${all.map(t => `facet normal 0 0 0\nouter loop\n${t.map(p => `vertex ${p.join(' ')}`).join('\n')}\nendloop\nendfacet`).join('\n')}\nendsolid a\n`, bin = new DataView(new ArrayBuffer(84 + 50 * all.length)); bin.setUint32(80, all.length, true); all.forEach((t, i) => t.flat().forEach((n, k) => bin.setFloat32(84 + 50 * i + 12 + 4 * k, n, true)));
  const a = readModel(new TextEncoder().encode(text), 'l.stl', 1), b = readModel(new Uint8Array(bin.buffer), 'l.stl', 1), q = readPiece(a.piece); assert.deepEqual(a.piece, b.piece); assert.equal(filled(q), 3 * 8 ** 3 * 2); assert.ok(pieceAt(q, 8, 12, 2) && !pieceAt(q, 8, 12, 13));
  const chunk = (id, ...n) => { const o = new Uint8Array(12 + n.length); o.set(new TextEncoder().encode(id)); new DataView(o.buffer).setUint32(4, n.length, true); o.set(n, 12); return [...o]; }, int = n => [n, 0, 0, 0], head = [...new TextEncoder().encode('VOX '), ...int(150)], rgba = Array(1024).fill(0); rgba.splice(4, 3, 200, 20, 20);
  const vox = new Uint8Array([...head, ...chunk('MAIN'), ...chunk('SIZE', ...int(2), ...int(2), ...int(2)), ...chunk('XYZI', ...int(5), 0, 0, 0, 2, 1, 0, 0, 2, 0, 1, 0, 2, 1, 1, 0, 2, 0, 1, 1, 2), ...chunk('RGBA', ...rgba)]), v = readPiece(readModel(vox, 'l.vox', 1).piece); assert.equal(filled(v), 5 * 8 ** 3); assert.ok(pieceAt(v, 2, 12, 2) && !pieceAt(v, 2, 12, 13) && !pieceAt(v, 12, 12, 2)); assert.equal(v.inks.length, 1);
  for (const [name, bytes] of [['a.vox', new Uint8Array(40)], ['a.stl', new Uint8Array(4)], ['a.obj', new TextEncoder().encode('v 1 1 1\n')], ['a.fbx', vox]]) assert.throws(() => readModel(bytes, name, 2), /no shape|can be read/);
});

test('own pieces: a model with too much detail is cut in larger steps, and never takes more tiles than a piece may', () => {
  let s = '', n = 1; for (let i = 0; i < 40; i++) for (let k = 0; k < 40; k++, n += 5) s += [[i, 0, k], [i + 1, 0, k], [i + 1, 0, k + 1], [i, 0, k + 1], [i + 0.5, 3 + (i * k) % 7, k + 0.5]].map(q => `v ${q.join(' ')}\n`).join('') + [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]].map(q => `f ${q.map(c => c + n).join(' ')}\n`).join('');
  const small = readModel(new TextEncoder().encode(s), 'a.obj', 2), large = readModel(new TextEncoder().encode(s), 'a.obj', 16);
  assert.ok(small.cut === 1 && large.cut > 1, `${small.cut} ${large.cut}`); for (const r of [small, large]) { assert.ok(readPiece(r.piece) && r.piece.tiles.replace(/,/g, '').length / 6 <= OWN_TILES); }
});
