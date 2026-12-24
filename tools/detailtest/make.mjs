// Phase 0 of DETAIL-PLAN.md: writes schematics that test LittleTiles and Forge microblocks in game.
//   node tools/detailtest/make.mjs [output folder]      (default: tools/detailtest/out)
// The planner doesn't use this file. README.md beside it says what to look for in each schematic.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { nbtBytes, SQUARE_SE, GLOW_BLOCK } from '../../docs/js/schematic.js';

export const LT = 'littletiles:BlockLittleTiles', FMP = 'ForgeMultipart:block';
const LAMP = 'ExtraUtilities:color_lightgem', NEON = 'chisel:neonite';
const DARK = ['minecraft:coal_block', 0], PALE = ['minecraft:quartz_block', 0], FLOOR = ['minecraft:stone', 0];
const CYAN = 0x00e5ff, AMBER = 0xffa020;

// ---- the two formats ----
// A tile is a box in sixteenths [x0, y0, z0, x1, y1, z1] cut from a block, with an optional 0xRRGGBB colour.
export const tile = (box, [block, meta], color) => ({ box, block, meta, color });
export function tilesTag(tiles) {
  const t = { id: ['string', 'LittleTilesTileEntity'], tilesCount: ['int', tiles.length] };
  tiles.forEach(({ box, block, meta, color }, i) => {
    const c = { tID: ['string', color == null ? 'BlockTileBlock' : 'BlockTileColored'], bSize: ['int', 1] };
    ['minX', 'minY', 'minZ', 'maxX', 'maxY', 'maxZ'].forEach((k, j) => { c['bBox0' + k] = ['int', box[j]]; });
    ['x', 'y', 'z'].forEach((k, j) => { c['cVec' + k] = ['int', box[j]]; });
    c.block = ['string', block]; c.meta = ['int', meta];
    if (color != null) c.color = ['int', color];
    t['t' + i] = ['compound', c];
  });
  return t;
}

export const part = (id, size, slot, [block, meta]) => ({ id, size, slot, material: meta ? `${block}_${meta}` : block });
export const partsTag = parts => ({
  id: ['string', 'savedMultipart'],
  parts: ['list', ['compound', parts.map(p => ({
    id: ['string', p.id], material: ['string', p.material], shape: ['byte', p.size << 4 | p.slot],
  }))]],
});

// The space a microblock should fill, as boxes in sixteenths, following Forge Multipart's *MicroClass$ classes.
const flip = ([a, b], on) => on ? [16 - b, 16 - a] : [a, b];
const boxOf = (x, y, z) => [x[0], y[0], z[0], x[1], y[1], z[1]];
export function partBoxes({ id, size, slot }) {
  const d = [0, size * 2], full = [0, 16];
  const onSide = (u, v, t) => {                       // t: away from the side; u, v: across it
    const n = flip(t, slot & 1);                      // sides: down, up, north, south, west, east
    return slot < 2 ? boxOf(u, n, v) : slot < 4 ? boxOf(u, v, n) : boxOf(n, u, v);
  };
  if (id === 'mcr_face') return [onSide(full, full, d)];
  if (id === 'mcr_hllw') return [onSide([0, 2], full, d), onSide([14, 16], full, d), onSide([2, 14], [0, 2], d), onSide([2, 14], [14, 16], d)];
  if (id === 'mcr_cnr') return [boxOf(flip(d, slot & 4), flip(d, slot & 1), flip(d, slot & 2))];
  if (id === 'mcr_post') {
    const c = [8 - size, 8 + size];
    return [[boxOf(c, full, c), boxOf(c, c, full), boxOf(full, c, c)][slot]];
  }
  const a = flip(d, slot & 2), b = flip(d, slot & 1);  // mcr_edge: upright, along z, along x
  return [[boxOf(a, full, b), boxOf(b, a, full), boxOf(full, b, a)][slot >> 2]];
}

// ---- a small world to build in ----
export class Scene {
  constructor(W, H, L) { Object.assign(this, { W, H, L, names: new Map(), cells: new Map(), tes: new Map() }); }
  at(x, y, z) {
    if (![x, y, z].every(Number.isInteger) || x < 0 || y < 0 || z < 0 || x >= this.W || y >= this.H || z >= this.L) throw new Error(`outside the schematic: ${x} ${y} ${z}`);
    return x + this.W * (z + this.L * y);
  }
  set(x, y, z, [block, meta], te) {
    const i = this.at(x, y, z);
    if (!this.names.has(block)) this.names.set(block, this.names.size + 1);
    this.cells.set(i, [this.names.get(block), meta]);
    if (te) this.tes.set(i, { ...te, x: ['int', x], y: ['int', y], z: ['int', z] }); else this.tes.delete(i);
  }
  fill(x0, y0, z0, x1, y1, z1, b) { for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.set(x, y, z, b); }
  tiles(x, y, z, tiles) { this.set(x, y, z, [LT, 0], tilesTag(tiles)); }
  parts(x, y, z, parts) { this.set(x, y, z, [FMP, 0], partsTag(parts)); }
  // a sign on the south face of the block at (x, y, z)
  sign(x, y, z, ...lines) {
    if (lines.length > 4 || lines.some(l => l.length > 15)) throw new Error('sign too long: ' + lines.join('|'));
    const te = { id: ['string', 'Sign'] };
    for (let i = 0; i < 4; i++) te['Text' + (i + 1)] = ['string', lines[i] || ''];
    this.set(x, y, z + 1, ['minecraft:wall_sign', 3], te);
  }
  bytes() {
    const N = this.W * this.H * this.L, blocks = new Uint8Array(N), data = new Uint8Array(N);
    for (const [i, [b, m]] of this.cells) { blocks[i] = b; data[i] = m; }
    const map = {};
    for (const [n, i] of this.names) map[n] = ['short', i];
    return nbtBytes('Schematic', {
      Width: ['short', this.W], Height: ['short', this.H], Length: ['short', this.L], Materials: ['string', 'Alpha'],
      Blocks: ['bytes', blocks], Data: ['bytes', data], Entities: ['list', ['compound', []]],
      TileEntities: ['list', ['compound', [...this.tes.values()]]],
      SchematicaMapping: ['compound', map], BlockMapping: ['compound', map],
      WEOffsetX: ['int', 0], WEOffsetY: ['int', -1], WEOffsetZ: ['int', 0],
    });
  }
}

// ---- pictures: rows of characters become the fewest easy boxes, one block deep ----
export function rowBoxes(rows) {
  const out = [], open = new Map();
  rows.forEach((row, v) => {
    const now = new Map();
    for (let u = 0; u < row.length;) {
      let e = u + 1; while (e < row.length && row[e] === row[u]) e++;
      const k = `${u},${e},${row[u]}`, r = open.get(k) || { u0: u, u1: e, v0: v, c: row[u] };
      r.v1 = v + 1; if (!open.has(k)) out.push(r);
      now.set(k, r); u = e;
    }
    open.clear(); for (const [k, r] of now) open.set(k, r);
  });
  return out;
}
const cut = (rows, bx, by) => rows.slice(by * 16, by * 16 + 16).map(r => r.slice(bx * 16, bx * 16 + 16));

const FONT = {                                         // 5 x 7
  H: '10001 10001 10001 11111 10001 10001 10001', U: '10001 10001 10001 10001 10001 10001 01110',
  B: '11110 10001 10001 11110 10001 10001 11110', L: '10000 10000 10000 10000 10000 10000 11111',
  I: '11111 00100 00100 00100 00100 00100 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  T: '11111 00100 00100 00100 00100 00100 00100',
};
function signRows(text, blocks) {
  const w = blocks * 16, rows = Array.from({ length: 16 }, () => Array(w).fill('.'));
  const x0 = (w - (text.length * 6 - 1)) >> 1;
  [...text].forEach((ch, i) => FONT[ch].split(' ').forEach((r, y) => [...r].forEach((b, x) => { if (b === '1') rows[y + 4][x0 + i * 6 + x] = '#'; })));
  for (let x = 1; x < w - 1; x++) rows[1][x] = rows[14][x] = 'c';
  for (let y = 1; y < 15; y++) rows[y][1] = rows[y][w - 2] = 'c';
  return rows.map(r => r.join(''));
}
// a compass: two rings and a four-pointed star, n blocks across
function compassRows(n) {
  const w = n * 16, c = w / 2, rows = [];
  for (let y = 0; y < w; y++) {
    let r = '';
    for (let x = 0; x < w; x++) {
      const dx = x + .5 - c, dy = y + .5 - c, d = Math.hypot(dx, dy), a = Math.abs(dx), b = Math.abs(dy);
      const lo = Math.min(a, b), hi = Math.max(a, b);
      r += d > c - 3 && d < c - 1 ? '#' : d > c - 9 && d < c - 5 ? '#' : hi < c - 12 && lo < (c - 12 - hi) * .22 ? '#' : d > c - 13 && d < c - 12 ? 'c' : '.';
    }
    rows.push(r);
  }
  return rows;
}

// ---- 1: every microblock part, with the same shape in LittleTiles above it ----
export function microblockList() {
  const S = ['minecraft:stained_hardened_clay', 1], out = [];
  const sides = ['down', 'up', 'north', 'south', 'west', 'east'];
  const add = (label, id, size, slot) => out.push({ label, part: part(id, size, slot, S) });
  sides.forEach((s, i) => add(['panel', s], 'mcr_face', 2, i));
  for (const n of [1, 3, 4, 5, 6, 7]) add(['panel', 'down'], 'mcr_face', n, 0);
  sides.forEach((s, i) => add(['hollow', s], 'mcr_hllw', 2, i));
  for (const n of [1, 4]) for (let i = 0; i < 12; i++) add(['strip', ['upright', 'along z', 'along x'][i >> 2]], 'mcr_edge', n, i);
  for (const n of [2, 4]) for (let i = 0; i < 8; i++) add(['corner', ''], 'mcr_cnr', n, i);
  for (const n of [2, 4, 6]) for (let i = 0; i < 3; i++) add(['post', ['upright', 'along z', 'along x'][i]], 'mcr_post', n, i);
  return out;
}
function microblocks() {
  const list = microblockList(), per = 16, rows = Math.ceil(list.length / per), mats = lights();
  const s = new Scene(per * 2 + 1, 6, (rows + 2) * 4 + 1);
  s.fill(0, 0, 0, s.W - 1, 0, s.L - 1, FLOOR);
  list.forEach(({ label, part: p }, i) => {
    const x = 1 + (i % per) * 2, z = 1 + ((i / per) | 0) * 4;
    s.set(x, 1, z, PALE);
    s.sign(x, 1, z, label[0], label[1], `size ${p.size}`, `slot ${p.slot}`);
    s.parts(x, 2, z, [p]);
    s.tiles(x, 4, z, partBoxes(p).map(b => tile(b, ['minecraft:stained_hardened_clay', 9])));
  });
  // which light blocks are on Forge Multipart's list: the others show as its "missing" material
  mats.forEach(({ name, b }, i) => {
    const x = 1 + (i % per) * 2, z = 1 + (rows + ((i / per) | 0)) * 4;
    s.set(x, 1, z, PALE); s.sign(x, 1, z, 'material', ...name);
    s.parts(x, 2, z, [part('mcr_edge', 2, 8, b)]);
  });
  // two parts and two materials in one block space
  const x = 1 + (mats.length % per) * 2, z = 1 + (rows + ((mats.length / per) | 0)) * 4;
  s.set(x, 1, z, PALE); s.sign(x, 1, z, 'two materials', 'stone panel', 'lamp strip');
  s.parts(x, 2, z, [part('mcr_face', 2, 2, ['minecraft:stone', 0]), part('mcr_edge', 1, 11, ['minecraft:glowstone', 0])]);
  return s;
}

// The blocks to cut light from. `tint` recolours the block, which only LittleTiles can do.
function lights() {
  return [
    { name: ['glowstone'], b: ['minecraft:glowstone', 0] },
    { name: ['lamp white'], b: [LAMP, 0] }, { name: ['lamp orange'], b: [LAMP, 1] },
    { name: ['lamp lt blue'], b: [LAMP, 3] }, { name: ['lamp cyan'], b: [LAMP, 9] }, { name: ['lamp red'], b: [LAMP, 14] },
    { name: ['chisel', 'glowstone 1'], b: ['chisel:glowstone', 1] }, { name: ['chisel', 'glowstone 15'], b: ['chisel:glowstone', 15] },
    { name: ['chisel', 'lantern 0'], b: ['chisel:lantern', 0] }, { name: ['froglight 0'], b: ['chisel:froglight', 0] },
    { name: ['sea lantern'], b: ['Botania:seaLamp', 0] },
    { name: ['futura', 'light 7'], b: ['chisel:futuraCircuit', 0] }, { name: ['hex plating', 'light 7'], b: ['chisel:hexPlating', 0] },
    { name: ['neonite 9', 'light 0'], b: [NEON, 9] },
  ];
}

// ---- detail patterns, on a block whose south face is seen ----
// a lit line h sixteenths high at the back of a dark channel
const neonLine = (body, light, color, h = 2) => [
  tile([0, 0, 0, 16, 16, 12], body), tile([0, 0, 12, 16, 6 - h, 16], body), tile([0, 10 + h, 12, 16, 16, 16], body),
  tile([0, 6 - h, 12, 16, 8 - h / 2, 14], DARK), tile([0, 8 + h / 2, 12, 16, 10 + h, 14], DARK),
  tile([0, 8 - h / 2, 12, 16, 8 + h / 2, 14], light, color),
];
const hidden = (body, light) => [                       // neonite in front of a light nobody can see
  tile([0, 0, 0, 16, 16, 12], body), tile([0, 0, 12, 16, 7, 16], body), tile([0, 9, 12, 16, 16, 16], body),
  tile([0, 7, 13, 16, 9, 14], [NEON, 9]), tile([0, 7, 12, 16, 9, 13], light),
];
const lightBar = (body, light, color) => neonLine(body, light, color).map(t => ({ ...t, box: [t.box[1], t.box[0], t.box[2], t.box[4], t.box[3], t.box[5]] }));
const ceilingLight = [                                   // slats in a dark frame, seen from below
  tile([0, 2, 0, 16, 16, 16], DARK), tile([0, 0, 0, 16, 2, 2], DARK), tile([0, 0, 14, 16, 2, 16], DARK),
  tile([0, 0, 2, 2, 2, 14], DARK), tile([14, 0, 2, 16, 2, 14], DARK),
  tile([2, 0, 5, 14, 2, 6], DARK), tile([2, 0, 10, 14, 2, 11], DARK),
  tile([2, 1, 2, 14, 2, 5], [LAMP, 0]), tile([2, 1, 6, 14, 2, 10], [LAMP, 0]), tile([2, 1, 11, 14, 2, 14], [LAMP, 0]),
];

// ---- 2: LittleTiles boxes, materials, a sign and a floor picture ----
function littletiles() {
  const s = new Scene(35, 7, 19);
  s.fill(0, 0, 0, s.W - 1, 0, s.L - 1, FLOOR);
  const clay = c => ['minecraft:stained_hardened_clay', c];
  const show = [
    [['1/16 cube', 'low, north-west'], [tile([0, 0, 0, 1, 1, 1], clay(14))]],
    [['1/16 cube', 'top, south-east'], [tile([15, 15, 15, 16, 16, 16], clay(14))]],
    [['1/16 sheet', 'on the floor'], [tile([0, 0, 0, 16, 1, 16], clay(14))]],
    [['8 colours', 'in one block'], Array.from({ length: 8 }, (_, i) => tile([(i & 1) * 8, (i >> 2) * 8, (i >> 1 & 1) * 8, (i & 1) * 8 + 8, (i >> 2) * 8 + 8, (i >> 1 & 1) * 8 + 8], clay(i)))],
    [['glass in', 'a dark frame'], [tile([0, 0, 7, 16, 2, 9], DARK), tile([0, 14, 7, 16, 16, 9], DARK), tile([0, 2, 7, 2, 14, 9], DARK), tile([14, 2, 7, 16, 14, 9], DARK), tile([2, 2, 7, 14, 14, 9], ['minecraft:glass', 0])]],
    [['blue glass'], [tile([0, 0, 7, 16, 16, 9], ['minecraft:stained_glass', 3])]],
    [['white quartz', 'tinted cyan'], [tile([2, 0, 2, 14, 12, 14], PALE, CYAN)]],
    [['64 posts'], Array.from({ length: 64 }, (_, i) => tile([(i & 7) * 2, 0, (i >> 3) * 2, (i & 7) * 2 + 1, 8 + (i % 5), (i >> 3) * 2 + 1], clay(i % 16)))],
    [['neon line', 'lamp cyan'], neonLine(PALE, [LAMP, 9])],
    [['neon line', 'lamp white', 'tinted cyan'], neonLine(PALE, [LAMP, 0], CYAN)],
    [['light bar', 'tinted amber'], lightBar(PALE, [LAMP, 0], AMBER)],
    [['neonite over', 'hidden lamp'], hidden(PALE, [LAMP, 0])],
  ];
  show.forEach(([label, tiles], i) => {
    const x = 1 + i * 2;
    s.set(x, 1, 1, PALE); s.sign(x, 1, 1, ...label); s.tiles(x, 2, 1, tiles);
  });
  // a lettered sign, three blocks wide
  const count = {}, word = signRows('LIFT', 3);
  count.sign = [];
  s.fill(27, 1, 1, 29, 1, 1, PALE); s.sign(28, 1, 1, 'should read', 'LIFT', 'cyan border');
  for (let b = 0; b < 3; b++) {
    const boxes = rowBoxes(cut(word, b, 0)).map(r => tile([r.u0, 16 - r.v1, 0, r.u1, 16 - r.v0, r.c === '.' ? 14 : 15],
      r.c === '.' ? DARK : r.c === '#' ? PALE : [LAMP, 0], r.c === 'c' ? CYAN : undefined));
    count.sign.push(boxes.length); s.tiles(27 + b, 2, 1, boxes);
  }
  // framed ceiling lights on a small canopy
  s.fill(31, 1, 1, 31, 4, 1, PALE); s.fill(31, 5, 1, 33, 5, 3, PALE);
  s.tiles(32, 5, 2, ceilingLight); s.sign(31, 2, 1, 'look up:', 'ceiling light', 'three slats');
  // the floor picture, flush with the floor
  const n = 9, map = compassRows(n); count.floor = [];
  for (let bz = 0; bz < n; bz++) for (let bx = 0; bx < n; bx++) {
    const boxes = rowBoxes(cut(map, bx, bz)).map(r => tile([r.u0, 0, r.v0, r.u1, 16, r.v1], r.c === '.' ? PALE : r.c === '#' ? DARK : [LAMP, 0], r.c === 'c' ? CYAN : undefined));
    count.floor.push(boxes.length); s.tiles(6 + bx, 0, 7 + bz, boxes);
  }
  s.set(5, 1, 6, PALE); s.sign(5, 1, 6, 'floor picture', 'compass 9 x 9', 'flat to walk on');
  s.count = count;
  return s;
}

// ---- 3: ten dark rooms, each with one kind of light, and a wall of strips ----
function light() {
  const rooms = [
    [['no light'], () => {}],
    [['full block', 'lamp white'], s => (x, y, z) => s.set(x, y, z, [LAMP, 0])],
    [['LittleTiles', 'line 2/16', 'lamp white'], s => (x, y, z) => s.tiles(x, y, z, neonLine(PALE, [LAMP, 0]))],
    [['LittleTiles', 'line 1/16', 'lamp white'], s => (x, y, z) => s.tiles(x, y, z, neonLine(PALE, [LAMP, 0], undefined, 1).map(fixHalf))],
    [['LittleTiles', 'neonite alone'], s => (x, y, z) => s.tiles(x, y, z, neonLine(PALE, [NEON, 9]))],
    [['LittleTiles', 'neonite over', 'hidden lamp'], s => (x, y, z) => s.tiles(x, y, z, hidden(PALE, [LAMP, 0]))],
    [['microblock', 'strip', 'glowstone'], s => (x, y, z) => s.parts(x, y, z, [part('mcr_face', 4, 2, PALE), part('mcr_edge', 1, 11, ['minecraft:glowstone', 0])])],
    [['microblock', 'strip', 'lamp white'], s => (x, y, z) => s.parts(x, y, z, [part('mcr_face', 4, 2, PALE), part('mcr_edge', 1, 11, [LAMP, 0])])],
    [['today: glowing', 'ArchitectureCr.', 'neonite'], s => (x, y, z) => s.set(x, y, z, [GLOW_BLOCK, 0], { id: ['string', 'gcewing.shape'], Shape: ['int', SQUARE_SE], BaseName: ['string', NEON], BaseData: ['int', 9] })],
    [['LittleTiles', 'line, light 7', 'futura'], s => (x, y, z) => s.tiles(x, y, z, neonLine(PALE, ['chisel:futuraCircuit', 0]))],
  ];
  const step = 8, D = 10, strips = lights();
  const s = new Scene(rooms.length * step + 1, 6, D + 7);
  s.fill(0, 0, 0, s.W - 1, 0, s.L - 1, FLOOR);
  s.fill(0, 5, 0, s.W - 1, 5, D, FLOOR);
  s.fill(0, 1, 0, s.W - 1, 4, 0, PALE); s.fill(0, 1, D, s.W - 1, 4, D, PALE);
  for (let i = 0; i <= rooms.length; i++) s.fill(i * step, 1, 0, i * step, 4, D, PALE);
  rooms.forEach(([label, put], i) => {
    const x0 = i * step, set = put(s);
    for (let y = 1; y <= 2; y++) { s.cells.delete(s.at(x0 + 4, y, D)); }
    if (set) for (let x = x0 + 3; x <= x0 + 5; x++) set(x, 3, 0);
    s.sign(x0 + 2, 2, D, `room ${i + 1}`, ...label);
  });
  // the same line cut from every light block, on the outside wall above the doors' level
  strips.forEach(({ name, b }, i) => {
    const x = 2 + i * 3, z = D + 4;
    s.set(x, 1, z, PALE); s.sign(x, 1, z, ...name);
    s.tiles(x, 2, z, neonLine(PALE, b)); s.set(x, 3, z, b);
  });
  [['tinted cyan', CYAN], ['tinted amber', AMBER], ['tinted red', 0xff2030], ['tinted green', 0x30ff60]].forEach(([name, c], i) => {
    const x = 2 + (strips.length + i) * 3, z = D + 4;
    s.set(x, 1, z, PALE); s.sign(x, 1, z, 'lamp white', name); s.tiles(x, 2, z, neonLine(PALE, [LAMP, 0], c));
  });
  return s;
}
// a 1/16 line can't sit in the exact middle, so its half sixteenths move up
const fixHalf = t => ({ ...t, box: t.box.map(v => Math.ceil(v)) });

// ---- 4: walls of detailed blocks, one block in five lit ----
export function stress(n, micro) {
  const W = 100, H = 5, rows = n / (W * H), s = new Scene(W, H + 1, rows * 4);
  if (!Number.isInteger(rows)) throw new Error('not a whole number of walls');
  s.fill(0, 0, 0, W - 1, 0, s.L - 1, FLOOR);
  for (let r = 0; r < rows; r++) for (let y = 1; y <= H; y++) for (let x = 0; x < W; x++) {
    const lit = y === 4, z = r * 4 + 1;
    if (micro) s.parts(x, y, z, [part('mcr_face', 4, 2, PALE), part('mcr_edge', 2, 11, lit ? ['minecraft:glowstone', 0] : ['minecraft:coal_block', 0]), part('mcr_edge', 2, 10, PALE)]);
    else s.tiles(x, y, z, hidden(PALE, lit ? [LAMP, 0] : DARK).map(t => t.block === NEON && !lit ? { ...t, block: DARK[0], meta: 0 } : t));
  }
  return s;
}

export const TESTS = {
  'detail-1-microblocks': microblocks,
  'detail-2-littletiles': littletiles,
  'detail-3-light': light,
  'detail-4-stress-1000': () => stress(1000),
  'detail-4-stress-5000': () => stress(5000),
  'detail-4-stress-20000': () => stress(20000),
  'detail-4-stress-micro-5000': () => stress(5000, true),
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), 'out'));
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, make] of Object.entries(TESTS)) {
    const s = make(), raw = s.bytes(), gz = gzipSync(raw);
    fs.writeFileSync(path.join(dir, name + '.schematic'), gz);
    console.log(`${name}: ${s.W} x ${s.H} x ${s.L}, ${s.tes.size} tile entities, ${(raw.length / 1e6).toFixed(1)} MB, ${(gz.length / 1e3).toFixed(0)} KB zipped`);
    if (s.count) for (const [k, v] of Object.entries(s.count)) console.log(`  ${k}: ${v.reduce((a, b) => a + b)} boxes in ${v.length} blocks, ${Math.max(...v)} at most in one`);
  }
  console.log('written to ' + dir);
}
