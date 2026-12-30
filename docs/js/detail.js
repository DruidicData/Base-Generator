// Fine detail: blocks made of smaller boxes, as LittleTiles tiles (DETAIL-PLAN.md).
// A palette entry with `detail` is one such block: a list of { box: [x0, y0, z0, x1, y1, z1], block }, the boxes in
// sixteenths of a block and never overlapping, `block` the full block each is cut from ({ id, meta, label, color,
// tile, ... }). Its id is LittleTiles' own block, and it is marked see-through and partial, so light passes it and nothing takes it for a full block.
// A tile may be slanted: `foot` holds the four corners [x, z] of its outline seen from above (two may meet, for a
// triangle), in order west-north, east-north, west-south, east-south, and `box` its bounds.
// The build puts its details in last of all (addLines, from build.js), so every other rule still sees full blocks.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.

import { SHAPE, solidAt } from './shapes.js';

export const TILES_BLOCK = 'littletiles:BlockLittleTiles';

// ---------------------------------------------------------------- blocks details are cut from
const b = (id, meta, label, color, more) => ({ id, meta, label, color, flags: 0, light: 0, tile: -1, tier: 0, ...more });
// Botany's Pigmented Glass is flat white with no edge at all, so panes of it join without a line: LittleTiles dyes each tile
const dyed = c => b('Botany:stained', 0, 'Pigmented Glass', c, { flags: 1, dye: parseInt(c, 16) });
// a paint concrete has no colour for: white concrete dyed so that it comes out as c. Sandstone and copper have an edge
// on every block, which shows as lines across a statue; concrete has none
const WHITE = 'e4eaeb', painted = c => b('etfuturum:concrete', 0, 'White Concrete', c, { dye: [0, 2, 4].reduce((n, i) => n * 256 + Math.min(255, Math.round(parseInt(c.substr(i, 2), 16) * 255 / parseInt(WHITE.substr(i, 2), 16))), 0) });
// the blocks details use beside the plan's own; pipeline.js looks them up in the catalogue (paletteInfo)
export const DETAIL_BLOCKS = {
  // hidden behind a line: lights the room, never seen
  lamp: b('ExtraUtilities:color_lightgem', 0, 'Colored Glowstone (White Frequency)', '777778', { light: 15 }),
  // the neonites a line takes in place of the dark ones
  neon7: b('chisel:neonite', 7, 'Neonite (blue)', '2b75b7', { flags: 8 }),
  // the light in a lantern
  amber: b('chisel:froglight', 4, 'Froglight', 'dbc267', { light: 15 }),
  // small lights that shine: a tile is drawn lit only if its own block gives light, which neonite doesn't (standing.js, inks)
  shineRed: b('chisel:froglight', 7, 'Froglight (red)', 'ff735b', { light: 15 }),
  shineOrange: b('chisel:froglight', 9, 'Froglight (orange)', 'e18525', { light: 15 }),
  shineGreen: b('chisel:froglight', 5, 'Froglight (green)', '7ebe6a', { light: 15 }),
  shineTeal: b('chisel:froglight', 6, 'Froglight (teal)', '219a7e', { light: 15 }),
  shineBlue: b('chisel:froglight', 0, 'Froglight (light blue)', 'c4dcea', { light: 15 }),
  shineIndigo: b('chisel:froglight', 3, 'Froglight (indigo)', '9e90dc', { light: 15 }),
  shinePurple: b('chisel:froglight', 1, 'Froglight (light purple)', 'e7c4e9', { light: 15 }),
  shineWhite: b('chisel:froglight', 2, 'Froglight (white)', 'cfcaee', { light: 15 }),
  // a sign's board and its letters, and a floor border where the theme has nothing that stands out
  black: b('etfuturum:concrete', 15, 'Black Concrete', '181717'),
  white: b('etfuturum:concrete', 0, 'White Concrete', WHITE),
  // the trim and the blades of statues, banners and chains
  gold: b('minecraft:gold_block', 0, 'Block of Gold', 'f9ec4e'),
  iron: b('minecraft:iron_block', 0, 'Block of Iron', 'dbdbdb'),
  // what the centrepieces are painted with: earth, plants, metal and water (pieces.js)
  red: b('etfuturum:concrete', 14, 'Red Concrete', '932828'),
  orange: b('etfuturum:concrete', 1, 'Orange Concrete', 'db792e'),
  yellow: b('etfuturum:concrete', 4, 'Yellow Concrete', 'b6a322'),
  lime: b('etfuturum:concrete', 5, 'Lime Concrete', '45ae3d'),
  green: b('etfuturum:concrete', 13, 'Green Concrete', '33441e'),
  moss: b('chisel:moss', 8, 'Moss — Vivid', '2f8139'),
  sky: b('etfuturum:concrete', 3, 'Light Blue Concrete', '5c77c5'),
  blue: b('etfuturum:concrete', 11, 'Blue Concrete', '2c2e8f'),
  purple: b('etfuturum:concrete', 10, 'Purple Concrete', '7548aa'),
  brown: b('etfuturum:concrete', 12, 'Brown Concrete', '523321'),
  gray: b('etfuturum:concrete', 7, 'Gray Concrete', '3d3d3d'),
  ash: b('etfuturum:concrete', 8, 'Light Gray Concrete', '7d7d73'),
  copper: painted('c06b4f'),
  wood: b('minecraft:planks', 1, 'Spruce Planks', '674d2e'),
  sand: painted('dbd3a1'),
  // (blossom, and the End's plants: plants.js)
  pink: painted('e9a9bd'),
  rose: painted('d4708f'),
  lilac: painted('cbb0d6'),
  mauve: painted('7a4f86'),
  plum: painted('5a3766'),
  // (of the clear glasses, the one with no edge and no streaks. bare: EnderIO would draw its frame round every tile, but
  // LittleTiles draws a deformed box itself, with the plain texture, so its tiles are saved as those)
  glass: b('EnderIO:blockFusedQuartz', 1, 'Quite Clear Glass', '818e92', { flags: 1, bare: true }),
  // the panes of centrepieces. Chisel draws its glass itself, cut edges at every block joint and all; LittleTiles leaves those out of this one. It shines, so it is only for a base with lights
  pane: b('Botania:manaGlass', 0, 'Managlass', 'b1bdff', { flags: 1, light: 15 }),
  water: b('minecraft:stained_glass', 3, 'Light Blue Stained Glass', '6699d8', { flags: 1 }),
  // stained glass (stained.js): flat colours, with no streaks
  tintWhite: dyed('f4fbff'),
  tintRed: dyed('d41414'),
  tintOrange: dyed('f07a10'),
  tintYellow: dyed('f7e600'),
  tintLime: dyed('7fe000'),
  tintGreen: dyed('2f9a1e'),
  tintCyan: dyed('1f9fc0'),
  tintLight: dyed('3f95f2'),
  tintBlue: dyed('1c3fd0'),
  tintPurple: dyed('8a1fe0'),
  tintMagenta: dyed('d94bff'),
  tintPink: dyed('ff8fbb'),
  tintBrown: dyed('8a4a12'),
  tintSmoke: dyed('303030'),
  neon12: b('chisel:neonite', 12, 'Neonite (purple)', '6f2a8f', { flags: 8 }),
};
// Some themes have paints of their own in place of those above, so what is drawn once suits them too: a tomb world has steel for sandstone, silver
// for gold, dead wood, and green light; a jungle temple grey stone and jade; the Nether charred wood, and the End purple; a modern factory steel, grey boards and rust. A block's name with the
// look's before it is that look's, with "plain:" the usual one (inksFrom): for a piece of one look in a plan of another
const g = () => DETAIL_BLOCKS.shineGreen;
const LOOK_INKS = {
  world: { sand: painted('566360'), gold: painted('a3b3ad'), copper: painted('6b7b76'), wood: painted('343c3a'), brown: painted('262d2b'), red: painted('1f7a48'), blue: painted('17603a'), sky: painted('4fae7c'), purple: painted('2b5a49'), orange: painted('55c283'), yellow: painted('7fd6a0'),
    pink: painted('8fd8ac'), rose: painted('4fae7c'), lilac: painted('a9d9bd'), mauve: painted('2b5a49'), plum: painted('1c4234'), amber: g(), shineOrange: g(), shineRed: g() },
  jungle: { sand: painted('9d9a84'), blue: painted('2a7f5c') },
  nether: { wood: painted('43201f'), brown: painted('2a1013') },
  end: { wood: painted('7d5a8a'), brown: painted('4a3156') },
  works: { gold: painted('9aa4ac'), copper: painted('8a5a42'), wood: painted('767c80'), brown: painted('3c4043'), sand: painted('a7a9a6') },
};
export const inksOf = theme => (/tomb world|jungle|nether|end city|modern factory/i.exec(theme || '') || [''])[0].toLowerCase().replace('tomb world', 'world').replace('end city', 'end').replace('modern factory', 'works');
export const inksFrom = (look, k) => LOOK_INKS[look]?.[k] ? `${look}:${k}` : Object.values(LOOK_INKS).some(q => q[k]) ? `plain:${k}` : k;
for (const k of new Set(Object.values(LOOK_INKS).flatMap(Object.keys))) DETAIL_BLOCKS[`plain:${k}`] = DETAIL_BLOCKS[k];
for (const [look, q] of Object.entries(LOOK_INKS)) for (const k of Object.keys(q)) DETAIL_BLOCKS[`${look}:${k}`] = q[k];
// The colours a thin line can have in place of its block's: dyed white concrete, lit from behind. [name, colour]
export const LINE_COLOURS = { white: ['White', 'f4fbff'], ice: ['Ice blue', 'b4e6ff'], cyan: ['Cyan', '2fe6ff'], teal: ['Teal', '1fd6b0'], green: ['Green', '35e05a'], lime: ['Lime', 'a8f02a'], yellow: ['Yellow', 'ffe83a'], amber: ['Amber', 'ffb52e'],
  orange: ['Orange', 'ff7a1f'], red: ['Red', 'ff3b30'], pink: ['Pink', 'ff7ac0'], magenta: ['Magenta', 'f03cff'], purple: ['Purple', '9a4dff'], blue: ['Blue', '3f78ff'] };
// (and what patterns are drawn in: the same colours, with no light, and black)
export const plainTint = k => k === 'black' ? { ...painted('1c1f22') } : LINE_COLOURS[k] ? painted(LINE_COLOURS[k][1]) : null;
// A block's plain colour, with no texture. A great sculpture is cut from these: an edge or a dark corner on every block of a
// lamp or of gold draws a grid over it. (lit: it stands before a lamp, so it is as bright as one)
export const flatOf = q => { const c = q.light > 0 && q.color !== '777778' ? q.color : q.light > 0 ? 'f4fbff' : q.color; return { ...painted(c), label: q.label, flags: q.light > 0 ? 8 : (q.flags | 0) & 8 }; };
export const OWN_INKS = [];
export const lineBlock = k => LINE_COLOURS[k] ? { ...painted(LINE_COLOURS[k][1]), flags: 8 } : null;
// The colours a drawing of your own can have (drawing.js): each plain, then each lit from behind. Their blocks are ink3, ink4 and so on
for (const [k, name] of [['black', 'Black'], ...Object.entries(LINE_COLOURS).map(([k, q]) => [k, q[0]])]) OWN_INKS.push({ name, color: plainTint(k).color, glow: false, block: plainTint(k) });
for (const [k, [name, color]] of Object.entries(LINE_COLOURS)) OWN_INKS.push({ name, color, glow: true, block: lineBlock(k) });
OWN_INKS.forEach((q, i) => { DETAIL_BLOCKS[`ink${i + 3}`] = q.block; });
// Is it one of the clear glasses? Whole blocks keep theirs; panes made of tiles are cut from the clearest one
export const isClear = p => !!p && /^(clear glass|thickened glass|glass|borderless glass|glass — borderless glass|quite clear glass)$/i.test(p.label || '');
// Neonite 8 to 11 are so dark that a thin line of them looks unlit: the nearest bright one instead
const BRIGHT = { 8: 'neon7', 9: 'neon7', 10: 'neon7', 11: 'neon12' };
// a plain full block, which tiles can be cut from: not glass, a slab, a shape or a block with a tile entity
export const whole = p => !!p && p.shape == null && !p.detail && !((p.flags | 0) & (1 | 4 | 16));
// the same, or a full block that gives light (lamps of glass too): what can stand on it or take its place
export const wholeOrLamp = p => whole(p && { ...p, glow: false, light: 0, flags: p.light > 0 ? p.flags & ~1 : p.flags });
export const dull = p => whole(p) && !p.glow && !p.light;

// ---------------------------------------------------------------- boxes
const AXES = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
// a block painted voxel by voxel (at(x, y, z), each 0 to 15, gives a block or null) as few boxes
export function boxesOf(at) {
  const blocks = [null], v = new Uint8Array(4096);
  let was = null, k = 0;
  for (let i = 0; i < 4096; i++) {
    // (one drawn in steps of two sixteenths: the odd ones are as the ones before them)
    if (at.half) { if (i & 256) { v.copyWithin(i, i - 256, i); i += 255; continue; } if (i & 16) { v.copyWithin(i, i - 16, i); i += 15; continue; } if (i & 1) { v[i] = v[i - 1]; continue; } }
    const q = at(i & 15, i >> 8, i >> 4 & 15);
    if (!q) continue;
    if (q !== was) { was = q; k = blocks.indexOf(q); if (k < 0) k = blocks.push(q) - 1; }
    v[i] = k;
  }
  const { back, list } = fewest(v, blocks.length), out = [];
  for (let j = 0; j < list.length; j += 2) {
    const i = list[j], s = list[j + 1], x = i & 15, y = i >> 8, z = i >> 4 & 15, X = x + (s & 15) + 1, Y = y + (s >> 4 & 15) + 1, Z = z + (s >> 8) + 1;
    out.push({ box: back ? [16 - X, 16 - Y, 16 - Z, 16 - x, 16 - y, 16 - z] : [x, y, z, X, Y, Z], block: blocks[v[back ? 4095 - i : i]] });
  }
  return out;
}
// The same few patterns come back in every base, and again each time a setting changes: their boxes are kept, by two
// hashes of the pattern (64 bits between them). { back: counted from the highest corner, list: of each box its first voxel, then its size }
const KEPT = new Map();
function fewest(v, kinds) {
  const w = new Int32Array(v.buffer);
  let h = 1, g = 2;
  for (let i = 0; i < 1024; i++) { h = Math.imul(h ^ w[i], 0x5bd1e995); h ^= h >>> 15; g = Math.imul(g ^ w[i], 0x1b873593); g ^= g >>> 13; }
  const key = (h >>> 0) * 0x200000 + (g & 0x1fffff), low = g >>> 21, had = KEPT.get(key);
  if (had && had.low === low) return had;
  if (KEPT.size >= 20000) KEPT.clear();
  const got = merge(v, kinds); got.low = low;
  KEPT.set(key, got);
  return got;
}
const ctz = n => 31 - Math.clz32(n & -n);
// Each kind of block as 256 rows of 16 voxels along x, a bit for each, by z + 16 * y
function merge(v, kinds) {
  let best = null, most = Infinity;
  const rows = new Uint16Array(256 * kinds), left = new Uint16Array(256 * kinds), found = new Uint16Array(4096), size = new Uint16Array(4096);
  // (from the lowest corner up and from the highest down: which takes fewer depends on where the cuts are)
  for (const back of [false, true]) {
    if (back) v = v.slice().reverse();
    // (rows of kind 0: every voxel that is filled)
    rows.fill(0);
    for (let i = 0; i < 4096; i++) if (v[i]) { rows[256 * v[i] + (i >> 4)] |= 1 << (i & 15); rows[i >> 4] |= 1 << (i & 15); }
    for (const order of AXES) {
      left.set(rows);
      let n = 0;
      for (let r = 0; r < 256 && n < most; r++) while (left[r]) {
        if (n >= most) break;                      // (no fewer than the best so far)
        const x = ctz(left[r]), z = r & 15, y = r >> 4, K = 256 * v[16 * r + x];
        let nx = 1, ny = 1, nz = 1, M = 1 << x;
        // grown along one axis, then the next, as far as the block goes on
        for (const ax of order) {
          if (ax === 0) {
            let all = 65535;
            for (let f = 0; f < ny; f++) for (let g = 0; g < nz; g++) all &= left[K + r + 16 * f + g];
            nx = ctz(~(all >> x)); M = (1 << nx) - 1 << x;
          } else if (ax === 1) {
            grow: for (; y + ny < 16; ny++) for (let g = 0; g < nz; g++) if ((left[K + r + 16 * ny + g] & M) !== M) break grow;
          } else {
            grow: for (; z + nz < 16; nz++) for (let f = 0; f < ny; f++) if ((left[K + r + 16 * f + nz] & M) !== M) break grow;
          }
        }
        for (let f = 0; f < ny; f++) for (let g = 0; g < nz; g++) { const q = r + 16 * f + g; left[q] &= ~M; left[K + q] &= ~M; }
        found[n] = 16 * r + x; size[n++] = nx - 1 | ny - 1 << 4 | nz - 1 << 8;
      }
      if (n >= most) continue;
      most = n; best = { back, list: new Uint16Array(2 * n) };
      for (let j = 0; j < n; j++) { best.list[2 * j] = found[j]; best.list[2 * j + 1] = size[j]; }
      if (n < kinds) return best;                  // (one box for each kind: no way takes fewer)
    }
  }
  return best;
}
const overlap = (a, c) => [0, 1, 2].every(i => a[i] < c[i + 3] && c[i] < a[i + 3]);
export const volume = q => (q[3] - q[0]) * (q[4] - q[1]) * (q[5] - q[2]);
// a slanted tile's outline as a ring of its different corners
const ring = f => [f[0], f[1], f[3], f[2]].filter((p, i, a) => { const q = a[(i + 3) % 4]; return p[0] !== q[0] || p[1] !== q[1]; });
const area2 = r => r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0);
const inRing = (r, x, z) => { const s = Math.sign(area2(r)); return r.every((p, i) => { const q = r[(i + 1) % r.length]; return s * ((q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0])) >= 0; }); };
export const tileVolume = d => d.foot ? Math.abs(area2(ring(d.foot))) / 2 * (d.box[4] - d.box[1]) : volume(d.box);
// which tile holds the voxel at (x, y, z), or null (a slanted one, if it holds the voxel's middle)
export const boxAt = (p, x, y, z) => p.detail.find(({ box: q, foot }) => x >= q[0] && x < q[3] && y >= q[1] && y < q[4] && z >= q[2] && z < q[5] && (!foot || inRing(ring(foot), x + 0.5, z + 0.5))) || null;

// one clockwise quarter turn seen from above, as turn.js turns the build: (x, z) goes to (16 - z, x)
const turnBox = ([x0, y0, z0, x1, y1, z1]) => [16 - z1, y0, x0, 16 - z0, y1, x1];
export const turnDetail = (p, turnBlock) => ({ ...p, detail: p.detail.map(d => ({ ...d, box: turnBox(d.box), block: turnBlock(d.block), ...(d.foot && { foot: d.foot.map(([x, z]) => [16 - z, x]) }) })),
  ...(p.works && { works: p.works.map(turnWork), meta: p.works.some(w => w.id === 'bed') ? p.meta + 1 & 3 : p.meta }) });

// ---------------------------------------------------------------- doors, chairs, beds and ladders that work (works.js)
// LittleTiles makes a door of tiles in one or more blocks. One of them, the main one, keeps the list; the others say where it is.
// In a palette entry: detail[i].part, the number of the piece the tile is part of, and works[part]: { id, tiles: every tile
// of it as [x, y, z, box] (the block, counted from this one), the main one first; own: the main one is in this block; a door has
// hinge [x, y, z], the sixteenth it turns about, counted from the main one's block, axis (0 x, 1 y, 2 z), and way [x, y, z]: from the hinge
// to its edge, or, about a level line, through the wall }
const spin = ([x, y, z]) => [0 - z, y, x], turnWork = w => ({ ...w, tiles: w.tiles.map(([x, y, z, q]) => [0 - z, y, x, turnBox(q)]), ...(w.hinge && { hinge: [15 - w.hinge[2], w.hinge[1], w.hinge[0]], way: spin(w.way), axis: w.axis === 1 ? 1 : 2 - w.axis }) });
// parts: as works.js gives them: { id, at, blocks: [{ at, off }] or none, me, hinge, way, meta }. Gives the tiles in this block and what is known of each piece
export function workParts(parts) {
  const detail = [], works = [];
  for (const { id, at, blocks, me, hinge, axis, way } of parts) {
    const own = boxesOf(at); if (!own.length) continue;
    const list = blocks.length ? blocks.map((b, i) => ({ off: b.off, boxes: i === me ? own : boxesOf(b.at) })) : [{ off: [0, 0, 0], boxes: own }], here = blocks.length ? blocks[me].off : [0, 0, 0];
    const first = list.findIndex(b => b.boxes.length), [x0, y0, z0] = list[first].off;
    detail.push(...own.map(d => ({ ...d, part: works.length })));
    works.push({ id, own: first === me, tiles: [...list.slice(first), ...list.slice(0, first)].flatMap(({ off, boxes }) => boxes.map(d => [off[0] - here[0], off[1] - here[1], off[2] - here[2], d.box])),
      ...(hinge && { hinge: [hinge[0] - 16 * x0, hinge[1] - 16 * y0, hinge[2] - 16 * z0], axis, way }) });
  }
  return { detail, works };
}
// LittleTiles saves a door's hinge by its place in the world, which a file can't know: it is saved from the main block, this far
// down, where no door can turn, and the mod puts it right as the door is placed (WorkingTiles.java)
export const HINGE_MARK = -1600000;
// what breaking one gives, where the mod isn't there to give the piece itself
const DROPS = { door: 324, chair: 53, ladder: 65, bed: 355 };
function workTags(p, tags) {
  p.works.forEach((w, n) => {
    const at = q => ['posx', 'posy', 'posz'].map((k, j) => [k, ['int', q[3][j]]]), coord = (q, s = 1) => ['X', 'Y', 'Z'].map((k, j) => ['coord' + k, ['int', s * q[j] + 0]]);
    p.detail.forEach((d, i) => {
      if (d.part !== n) return;
      const c = tags[i], main = w.own && d.box.every((v, j) => v === w.tiles[0][3][j]);
      c.isStructure = ['byte', 1];
      if (!main) { for (const [k, v] of [...coord(w.tiles[0]), ...at(w.tiles[0])]) c[k] = v; return; }
      c.main = ['byte', 1]; c.id = ['string', w.id]; c.count = ['int', w.tiles.length];
      c.stack = ['compound', { id: ['short', DROPS[w.id]], Count: ['byte', 1], Damage: ['short', 0] }];
      w.tiles.forEach((q, j) => { for (const [k, v] of [...coord(q), ...at(q)]) c['i' + j + k] = v; });
      if (w.hinge) {
        ['avx', 'avy', 'avz'].forEach((k, j) => { c[k] = ['int', w.hinge[j] - d.box[j] + (j === 1 ? HINGE_MARK : 0)]; });
        c.axis = ['int', w.axis]; /* (a level hinge: the way that opens it away from whoever clicks, tried in the game) */ c.ndirection = ['int', w.axis === 0 ? 2 : w.axis === 2 ? 5 : w.way[0] ? (w.way[0] > 0 ? 5 : 4) : w.way[1] ? (w.way[1] > 0 ? 1 : 0) : w.way[2] > 0 ? 3 : 2];
      }
    });
  });
}

// ---------------------------------------------------------------- patterns
export const SIDES = [['E', 1, 0], ['W', -1, 0], ['S', 0, 1], ['N', 0, -1]];
// how far a voxel lies behind a side's face, and how far along that face
export const depth = (s, x, z) => s === 'E' ? 15 - x : s === 'W' ? x : s === 'S' ? 15 - z : z;
export const along = (s, x, z) => s === 'E' || s === 'W' ? z : x;
export const CUT = 4;                                     // how deep a line is cut: a wall lit on both sides keeps 8 solid

// A wall block with a line of light across the faces in `sides`: 2 high, in a channel 1 deep, a frame 2 wide above and
// below, and the lamp right behind the line. It runs round an outside corner. `bars`: the faces a slim bar comes up
// to from below, which the line then meets. up: how much higher or lower than the middle of the block it runs.
// posts: [side, end] where a line round a window comes up to it from below, at that end of the block (-1 or 1).
function lineAt(sides, bars, m, up = 0, posts = []) {
  const plain = { ...m, lamp: m.line }, lit = sides[0];     // (one lamp lights the block: behind the first side)
  return (x, h, z) => {
    const y = h - up;
    const d = Math.min(...sides.map(s => depth(s, x, z)));
    if (d >= CUT || y > 10) return m.body;
    if (y === 7 || y === 8) return d === 0 ? null : d === 3 && depth(lit, x, z) === 3 ? m.lamp : m.line;
    if (y < 7) for (const s of bars) if (depth(s, x, z) < CUT) { const q = across(along(s, x, z), depth(s, x, z), plain); if (q !== m.body) return q; }
    if (y < 5) for (const [s, a] of posts) if (depth(s, x, z) < CUT) { const q = ringAcross(a < 0 ? along(s, x, z) : 15 - along(s, x, z), depth(s, x, z), plain); if (q !== m.body) return q; }
    if (y < 7) for (const [s, a] of posts) if (depth(s, x, z) < CUT && ((a < 0 ? along(s, x, z) : 15 - along(s, x, z)) >> 1) === 1) return ringAcross(2, depth(s, x, z), plain);
    return y >= 5 ? m.frame : m.body;
  };
}
// across the line round an opening, D from its edge
export const ringAcross = (D, d, m) => D === 2 || D === 3 ? (d === 0 ? null : d === 3 ? m.lamp : m.line) : D < 6 ? m.frame : m.body;
// Where a line meets another in an inside corner, or one across an angled room corner, the channels alone would leave a gap
// between them: a slanted tile brings it out to the face over its last sixteenth. The two of a square corner lie in
// one plane, and so do one and the line across an angled corner. end: [side, how far along it: 0 or 15]; from y0 to y1,
// in a channel n deep.
export function endTile([s, u], m, y0, y1, n = 1) {
  const at = v => v ? 16 - n : 0, x = at(s === 'E' ? 1 : s === 'W' ? 0 : u), z = at(s === 'S' ? 1 : s === 'N' ? 0 : u);
  const foot = [[x, z], [x + n, z], [x, z + n], [x + n, z + n]];
  // the corner at the face and away from the end is left out
  const e = s === 'E' || s === 'W' ? (s === 'E' ? 1 : 0) + (u ? 0 : 2) : (s === 'S' ? 2 : 0) + (u ? 0 : 1);
  foot[e] = foot[e ^ 1];
  return { box: [x, Math.max(0, y0), z, x + n, Math.min(16, y1), z + n], block: m.line, foot };
}
// across a slim bar: the same section, on end
const across = (u, d, m) => m.twin ? (u === 5 || u === 6 || u === 9 || u === 10 ? (d === 0 ? null : d === 3 ? m.lamp : m.line) : u > 2 && u < 13 ? m.frame : m.body) : u === 7 || u === 8 ? (d === 0 ? null : d === 3 ? m.lamp : m.line) : u >= 5 && u <= 10 ? m.frame : m.body;
function barAt(sides, m) {
  const plain = { ...m, lamp: m.line };               // (one lamp lights the block: behind the first side)
  return (x, y, z) => {
    for (const s of sides) if (depth(s, x, z) < CUT) { const q = across(along(s, x, z), depth(s, x, z), s === sides[0] ? m : plain); if (q !== m.body) return q; }
    return m.body;
  };
}
// The same line across a block cut on the diagonal (an angled corner), solid towards the corner c ([x, z], each 0 or
// 16): slanted tiles, so its face is as smooth as the slopes above and below it.
// inner: a room's corner, where the line is level with the slope and so meets the walls' lines.
function wedgeLine(c, m, up = 0, inner = false) {
  const pt = (u, v) => [Math.abs(c[0] - u), Math.abs(c[1] - v)], out = [];
  // the part from `a` to `b` of the way out from the corner to the diagonal, from y0 to y1
  const add = (y0, y1, a, b, block) => {
    if (y0 + up < 0) y0 = -up; if (y1 + up > 16) y1 = 16 - up;
    if (y1 <= y0) return;
    const last = out[out.length - 1];
    if (!a && last && !last.in && last.block === block && last.box[4] === y0 + up) { last.box[4] = y1 + up; return; }
    const foot = a ? [pt(0, a), pt(a, 0), pt(0, b), pt(b, 0)] : [pt(0, 0), pt(b, 0), pt(0, b), pt(b, 0)];
    const xs = foot.map(p => p[0]), zs = foot.map(p => p[1]);
    out.push({ box: [Math.min(...xs), y0 + up, Math.min(...zs), Math.max(...xs), y1 + up, Math.max(...zs)], block, foot, in: b < 16 });
  };
  add(-16, 5, 0, 16, m.body); add(5, 7, 0, 16, m.frame);
  add(7, 9, 0, 12, m.lamp); add(7, 9, 12, inner ? 16 : 15, m.line);
  add(9, 11, 0, 16, m.frame); add(11, 32, 0, 16, m.body);
  return out.map(({ box, block, foot }) => ({ box, block, foot }));
}
// the solid corner of a slope standing on end, or null for any other block
function wedgeCorner(p) {
  if (!p || p.shape !== SHAPE.roof) return null;
  const at = (x, z) => [-0.4, 0.4].filter(y => solidAt(p, x, y, z)).length;
  const full = [[0, 0], [16, 0], [0, 16], [16, 16]].filter(([x, z]) => at(x / 20 - 0.4, z / 20 - 0.4) === 2);
  // (the two corners on the diagonal may count as solid or not: the one opposite an empty corner is meant)
  return full.find(([x, z]) => at((16 - x) / 20 - 0.4, (16 - z) / 20 - 0.4) === 0) || null;
}
// A ceiling light: a panel of light in a frame 2 wide, sunk 1 into the ceiling, level with the floor above. slats: two
// bars of the frame across it. Light of its own under 14 gets a lamp in the middle.
function panelAt(slats, m) {
  return (x, y, z) => x < 2 || x > 13 || z < 2 || z > 13 ? m.frame
    : y === 0 ? (slats && (z === 5 || z === 10) ? m.frame : null)
    : y > 3 && y < 12 && x > 2 && x < 13 && z > 2 && z < 13 ? m.lamp : m.line;
}

// a light set in a paving stone, flush with the ground: a round lamp in a dark ring (the auto-lighting puts them in lawns)
export function gardenLight(r, blocks) {
  const b = { ...DETAIL_BLOCKS, ...blocks }, cut = q => ({ id: q.id, meta: q.meta | 0, label: q.label || q.id, color: q.color, light: q.light | 0, tile: q.tile ?? -1, top: q.top ?? -1, tier: q.tier ?? 0, flags: q.flags | 0 });
  const body = cut(r), ring = cut(b.gray), lamp = cut(b.amber);
  const at = (x, y, z) => { const d = Math.hypot(x - 7.5, z - 7.5); return y < 14 || d > 5.6 ? body : d > 4.2 ? ring : lamp; };
  return { id: TILES_BLOCK, meta: 0, glow: false, label: `${body.label} with a garden light`, color: body.color, light: lamp.light, flags: 1 | 4, tile: -1, top: -1, tier: 0, fixed: true, detail: boxesOf(at) };
}
// ---------------------------------------------------------------- putting them in
// the paints that take the place of a block that gives light by itself (a lantern, magma, a froglight) with no light
// sources: the nearest in colour. Clear blocks become clear glass
const PAINTS = ['white', 'black', 'red', 'orange', 'yellow', 'lime', 'green', 'sky', 'blue', 'purple', 'brown', 'gray', 'ash', 'copper', 'sand'];
const rgb = c => [0, 2, 4].map(i => parseInt(c.slice(i, i + 2), 16));
const unlit = (r, blocks) => {
  if ((r.flags | 0) & 1) return blocks.glass;
  const c = rgb(r.color || '7d7d7d'), far = k => rgb(blocks[k].color).reduce((n, v, i) => n + (v - c[i]) ** 2, 0);
  return blocks[PAINTS.reduce((a, k) => far(k) < far(a) ? k : a)];
};
const HUNG = /ladder|torch|sign|vine|lever|button|tripwire/i;    // blocks that hang on the block beside them
export const hung = p => !!p && HUNG.test(p.id);
// does p, one step (dx, dz) from a block, hang on that block? A ladder hangs on one of the blocks beside it only
const LADDER = { 2: '0,-1', 3: '0,1', 4: '-1,0', 5: '1,0' };
export const hungOn = (p, dx, dz) => hung(p) && !(p.id === 'minecraft:ladder' && LADDER[p.meta] && LADDER[p.meta] !== `${dx},${dz}`);
// lines: cell index -> { kind: 'line' (across the wall), 'bar' (upright), 'panel' or 'slats' (a ceiling light, in place of
// the light block there), line: the block of the line, up: a line's height off the middle, sides: the only sides it may
// show on, inner: across the angled corner of a room, what: its name for the materials,
// or 'paint' (finelights.js): paint(m) gives { at, more }, the block at each voxel and any slanted tiles beside, in
// place of a plain block, of nothing (air; 'cut': made of the frame alone, in place of what was there) or of any whole block (any); key: a name for its pattern, line: its light,
// body: the palette index it is cut from, if not the block there, or mat: that block.
// skip: left out by the Amount setting or the limit: the full glowing block goes there, if there is one (alt: cut to
// the shape there),
// full: the palette index of the full glowing block it stands in for, or 0 where it is an addition }.
// o: { noLights, frame, blocks (DETAIL_BLOCKS as the catalogue has them) }. Changes model.vox and adds to model.pal;
// gives the number of blocks with detail.
// A block that can't take its line (glass, a ladder on it) gets the full glowing block back, unless it gives light and
// there are to be no light sources.
export function addLines(model, lines, o) {
  const { W, L, H, vox, pal } = model, WL = W * L, made = new Map(), blocks = { ...DETAIL_BLOCKS, ...o.blocks };
  const next = (i, dx, dz) => { const x = i % W + dx, z = ((i / W) | 0) % L + dz; return x < 0 || z < 0 || x >= W || z >= L ? -1 : i + dx + dz * W; };
  // (a block that has been cut to a shape is meant whole again: tiles are cut from the full block)
  const plain = ({ id, meta, label, color, light, tile, top, tier, flags, shape, dye, bare }) => ({ id, meta: meta | 0, label: (label || id).replace(/^Glowing /, '').replace(shape != null ? / \([^()]*\)$/ : /^$/, ''), color, light: light | 0, tile: tile ?? -1, top: top ?? -1, tier: tier ?? 0, flags: shape != null ? flags & ~5 : flags | 0, ...(dye != null && { dye }), ...(bare && { bare }) });
  const alike = new Map(), seen = new Map();       // (alike: what is cut alike is one entry). One object per block, so painted blocks compare by identity
  const ones = new Map(), one = r => { let q = ones.get(r); if (!q) ones.set(r, q = first(r)); return q; };
  const first = r => { const k = `${r.id}|${r.meta | 0}|${r.dye ?? ''}`; if (!seen.has(k)) seen.set(k, plain(o.noLights && r.light > 0 ? unlit(r, blocks) : r)); return seen.get(k); };
  const may = v => v && !(o.noLights && (pal[v].light > 0 || pal[v].glow));      // may this full block be placed?
  const entry = (key, make) => {
    if (!made.has(key)) {
      const { label, color, detail: cut, under, works, meta } = make(), detail = o.noLights ? cut.map(d => d.block.light > 0 ? { ...d, block: one(d.block) } : d) : cut;
      const same = works?.length || under ? null : `${meta | 0}|${label}|${color}|${detail.map(({ box, foot, block, ...rest }) => Object.keys(rest).length ? key : `${box}|${foot || ''}|${block.id}|${block.meta | 0}|${block.dye ?? ''}`).join(';')}`;
      if (same && alike.has(same)) { made.set(key, alike.get(same)); return alike.get(same); }
      pal.push({ id: TILES_BLOCK, meta: meta | 0, glow: false, label, color, light: Math.max(...detail.map(d => d.block.light)),
        flags: 1 | 4, tile: -1, top: -1, tier: 0, fixed: true, detail, ...(under && { under }), ...(works?.length && { works }) });
      made.set(key, pal.length - 1);
      if (same) alike.set(same, pal.length - 1);
    }
    return made.get(key);
  };
  // the open sides of each block a line goes on, before any is changed (the line itself may be see-through)
  const open = new Map(), meets = new Map(), wedges = new Set();
  for (const [i, q] of [...lines]) {
    if (q.skip) {
      const v = pal[vox[i]];
      if (may(q.alt)) vox[i] = q.alt; else if (may(q.full) && v && !v.glow && !v.light && v.shape == null) vox[i] = q.full;
      lines.delete(i);
    }
  }
  for (const [i, q] of lines) {
    if (q.kind === 'paint') { open.set(i, []); continue; }
    const p = pal[vox[i]], near = SIDES.map(([s, dx, dz]) => [s, next(i, dx, dz)]);
    // (what a ladder hangs on stays as it was: neither a line nor the full block)
    const held = near.some(([, j], n) => j >= 0 && vox[j] && hungOn(pal[vox[j]], SIDES[n][1], SIDES[n][2])), free = !held && !!q.line && !((q.line.flags | 0) & (4 | 16));
    if (q.kind === 'panel' || q.kind === 'slats') {
      // open below, and nothing on top but air or a full block
      const over = vox[i + WL], under = vox[i - WL];
      if (free && whole(p) && !under && (!over || whole(pal[over]))) open.set(i, near);
      continue;
    }
    const c = q.kind === 'line' && wedgeCorner(p);
    if (c) {
      // an angled corner: its line shows if either cell in front of the cut is open
      if (free && !p.glow && !p.light && near.some(([s, j]) => (s === (c[0] ? 'W' : 'E') || s === (c[1] ? 'N' : 'S')) && (j < 0 || !vox[j]))) {
        open.set(i, near); wedges.add(i);
        // the wall blocks beside it whose lines it meets: one step towards one wall, one away from the other
        const dx = c[0] ? 1 : -1, dz = c[1] ? 1 : -1;
        if (q.inner) for (const [j, end] of [[next(i, dx, -dz), [dx > 0 ? 'W' : 'E', dz > 0 ? 15 : 0]], [next(i, -dx, dz), [dz > 0 ? 'N' : 'S', dx > 0 ? 15 : 0]]]) meets.set(j, [...(meets.get(j) || []), end]);
      }
      continue;
    }
    if (dull(p) && free) open.set(i, near.filter(([s, j]) => (j < 0 || !vox[j]) && (!q.sides || q.sides.includes(s))));
    else if (!held && may(q.full) && p && !p.glow && !p.light && p.shape == null) vox[i] = q.full;
  }
  let n = 0;
  for (const [i, near] of open) {
    if (lines.get(i).clear) { vox[i] = 0; n++; continue; }      // (nothing of the piece is in this block)
    if (!near.length && lines.get(i).kind !== 'paint') continue;
    const q = lines.get(i), v = vox[i], up = q.up || 0, panel = q.kind === 'panel' || q.kind === 'slats', corner = panel ? null : wedgeCorner(pal[v]);
    const sides = panel || corner ? [] : near.map(([s]) => s), neon = q.line.id === 'chisel:neonite' && BRIGHT[q.line.meta];
    const line = one(neon ? blocks[neon] : q.line), below = i - WL;
    const tints = (q.tints || []).map(r => one(r.id === 'chisel:neonite' && BRIGHT[r.meta] ? blocks[BRIGHT[r.meta]] : r));     // (the colours of each face's own room)
    if (q.kind === 'paint') {
      const from = q.mat || pal[q.body || v];
      vox[i] = entry(`${q.key}|${q.air && !q.mat ? '' : `${from.id}|${from.meta}`}|${line.id}|${line.meta}|${q.ink ? `${q.ink.id}|${q.ink.meta}` : ''}|${tints.map(r => `${r.id}|${r.meta}`)}`, () => {
        const body = q.air && !q.mat ? null : one(from), frame = o.frame && dull(o.frame) ? one(o.frame) : body || line;
        const { at, more, parts } = q.paint({ body, frame, line, tints, block: k => one(blocks[k]), ink: q.ink ? one(q.ink) : frame, lamp: o.noLights || line.light >= 14 ? line : one(blocks.lamp) });
        let made = null;
        return { label: q.air ? q.what : `${body.label || body.id} with ${q.what}`, color: q.air || q.grp === 'ceil' ? line.color : body.color, ...(parts ? { works: (made = workParts(parts)).works, meta: q.meta } : null), detail: [...boxesOf(at), ...(more || []), ...(made ? made.detail : [])],
          under: q.ground || q.grp === 'borders' || q.grp === 'medals' || q.grp === 'ceilings' ? pal[v] : null };       // (what an extra floor light may bring back: fixDarkSpots)
      });
      n++;
      continue;
    }
    const bars = q.kind === 'line' && !corner && !up && lines.get(below)?.kind === 'bar' && open.has(below) ? sides.filter(s => open.get(below).some(e => e[0] === s)) : [];
    const ends = (meets.get(i) || []).filter(([s]) => sides.includes(s));
    // an inside corner: the block in front and one along has a line at this height on the face that looks this way
    if (q.kind === 'line' && !corner) for (const [s, dx, dz] of SIDES) if (sides.includes(s)) for (const t of [-1, 1]) {
      const j = next(i, dx || t, dz || t), r = lines.get(j), back = dx ? (t > 0 ? 'N' : 'S') : t > 0 ? 'W' : 'E';
      if (r && r.kind === 'line' && (r.up || 0) === up && open.has(j) && !wedges.has(j) && open.get(j).some(e => e[0] === back)
        && !sides.includes(dx ? (t > 0 ? 'S' : 'N') : t > 0 ? 'E' : 'W')) ends.push([s, t > 0 ? 15 : 0]);
    }
    ends.sort();
    vox[i] = entry(`${q.kind}|${ends}|${!!q.inner}|${q.posts || ''}|${up}|${q.what}|${sides}|${bars}|${v}|${line.id}|${line.meta}`, () => {
      const body = one(pal[v]), frame = o.frame && dull(o.frame) ? one(o.frame) : body;
      // (a line of a lamp block needs none behind it, nor does an unlit one, with no light sources)
      const m = { body, frame, line, twin: o.twin && q.kind !== 'panel' && !q.grp, lamp: o.noLights || line.light >= 14 ? line : one(blocks.lamp) };
      if (panel) return { label: `${line.label || line.id} in a frame`, color: line.color, detail: boxesOf(panelAt(q.kind === 'slats', m)) };
      return { label: `${body.label || body.id} with a ${q.what || (q.kind === 'line' ? 'thin neon line' : 'slim light bar')}`, color: q.kind === 'line' ? body.color : line.color,
        detail: corner ? wedgeLine(corner, m, up, q.inner) : q.kind === 'line' ? [...boxesOf(lineAt(sides, bars, m, up, q.posts)), ...ends.map(e => endTile(e, m, 7 + up, 9 + up))] : boxesOf(barAt(sides, m)) };
    });
    n++;
  }
  return n;
}

// ---------------------------------------------------------------- export: the tile entity
// the tile entity of a detailed block, in schematic.js's typed NBT, without its place
export function detailTag(p) {
  const t = { id: ['string', 'LittleTilesTileEntity'], tilesCount: ['int', p.detail.length] };
  p.detail.forEach(({ box, block, foot }, i) => {
    if (block.bare && !foot) foot = [[box[0], box[2]], [box[3], box[2]], [box[0], box[5]], [box[3], box[5]]];
    const c = { tID: ['string', 'BlockTileBlock'], bSize: ['int', 1] };
    ['minX', 'minY', 'minZ', 'maxX', 'maxY', 'maxZ'].forEach((k, j) => { c['bBox0' + k] = ['int', box[j]]; });
    ['x', 'y', 'z'].forEach((k, j) => { c['cVec' + k] = ['int', box[j]]; });
    // a slanted tile is LittleTiles' "deformed box": its eight corners from the box's lowest one, x first, then y, then z
    if (foot) {
      c.cutoutType = ['byte', 12]; c.cutoutOrientation = ['byte', 0];
      ['X', 'Y', 'Z'].forEach((k, j) => { c['cutoutSize' + k] = ['int', box[j + 3] - box[j]]; c['cutoutPos' + k] = ['int', 0]; });
      for (let j = 0; j < 8; j++) { const [x, z] = foot[j & 1 | j >> 1 & 2], n = 'cutoutCorner' + j; c[n + 'X'] = ['int', x - box[0]]; c[n + 'Y'] = ['int', j & 2 ? box[4] - box[1] : 0]; c[n + 'Z'] = ['int', z - box[2]]; }
    }
    c.block = ['string', block.id]; c.meta = ['int', block.meta | 0];
    if (block.dye != null) { c.tID = ['string', 'BlockTileColored']; c.color = ['int', block.dye]; }
    t['t' + i] = ['compound', c];
  });
  if (p.works) workTags(p, p.detail.map((d, i) => t['t' + i][1]));
  return t;
}

// ---------------------------------------------------------------- drawing
const FACE = [                                     // normal, and the corners, of each side of a box
  [[1, 0, 0], q => [[q[3], q[4], q[5]], [q[3], q[4], q[2]], [q[3], q[1], q[2]], [q[3], q[1], q[5]]]],
  [[-1, 0, 0], q => [[q[0], q[4], q[2]], [q[0], q[4], q[5]], [q[0], q[1], q[5]], [q[0], q[1], q[2]]]],
  [[0, 1, 0], q => [[q[0], q[4], q[2]], [q[3], q[4], q[2]], [q[3], q[4], q[5]], [q[0], q[4], q[5]]]],
  [[0, -1, 0], q => [[q[0], q[1], q[5]], [q[3], q[1], q[5]], [q[3], q[1], q[2]], [q[0], q[1], q[2]]]],
  [[0, 0, 1], q => [[q[0], q[4], q[5]], [q[3], q[4], q[5]], [q[3], q[1], q[5]], [q[0], q[1], q[5]]]],
  [[0, 0, -1], q => [[q[3], q[4], q[2]], [q[0], q[4], q[2]], [q[0], q[1], q[2]], [q[3], q[1], q[2]]]],
];
// the faces of a slanted tile, as FACE has them: its top and bottom, and one for each side of its outline
function slanted(r, q) {
  if (area2(r) < 0) r = r.slice().reverse();         // clockwise seen from above
  const out = [[[0, 1, 0], () => r.map(([x, z]) => [x, q[4], z])], [[0, -1, 0], () => r.slice().reverse().map(([x, z]) => [x, q[1], z])]];
  r.forEach((p, i) => {
    const o = r[(i + 1) % r.length], dx = o[0] - p[0], dz = o[1] - p[1], l = Math.hypot(dx, dz);
    out.push([[dz / l || 0, 0, -dx / l || 0], () => [[o[0], q[4], o[1]], [p[0], q[4], p[1]], [p[0], q[1], p[1]], [o[0], q[1], o[1]]]]);
  });
  return out;
}
// The faces of a detailed block, each { pts (0..1), n, block, edge }: edge: on the outside of the block, where a full
// block beside it hides it. Faces wholly against another box are left out. rot: quarter turns of the view, as
// render.js turns it. In the order to paint them from the isometric view's corner, what is behind first.
export function detailFaces(p, rot = 0) {
  const turned = ([x, z]) => rot === 0 ? [x, z] : rot === 1 ? [16 - z, x] : rot === 2 ? [16 - x, 16 - z] : [z, 16 - x];
  const view = q => { const c = [q[0], q[2], q[3], q[5]], [x0, z0, x1, z1] = rot === 0 ? c : rot === 1 ? [16 - c[3], c[0], 16 - c[1], c[2]] : rot === 2 ? [16 - c[2], 16 - c[3], 16 - c[0], 16 - c[1]] : [c[1], 16 - c[2], c[3], 16 - c[0]]; return [x0, q[1], z0, x1, q[4], z1]; };
  const left = p.detail.map(d => ({ q: view(d.box), block: d.block, r: d.foot && ring(d.foot.map(turned)) })), order = [], fill = new Uint8Array(4096);
  const clear = k => (k.flags | 0) & 1;               // (glass: what is behind it still shows)
  for (const { q, r, block } of left) for (let y = q[1]; y < q[4]; y++) for (let z = q[2]; z < q[5]; z++) for (let x = q[0]; x < q[3]; x++) if (!r || inRing(r, x + 0.5, z + 0.5)) fill[x + 16 * z + 256 * y] = clear(block) ? 2 : 1;
  // Painted from the back: each after every box that lies wholly to its west, north or below while reaching beside it, and that it
  // covers some of on the screen, where a sight line goes one up for each one south and east. Boxes in a ring each wait for the
  // next: the longest of those is then cut in two, which opens it.
  const across = q => [q[0] - q[5], q[3] - q[2], q[0] - q[4], q[3] - q[1], q[2] - q[4], q[5] - q[1]];
  const waits = (a, c) => {
    const p = a.q, o = c.q; if (!(o[3] <= p[0] || o[4] <= p[1] || o[5] <= p[2]) || p[3] <= o[0] || p[4] <= o[1] || p[5] <= o[2]) return false;
    const s = a.s ||= across(p), t = c.s ||= across(o); return s[0] < t[1] && t[0] < s[1] && s[2] < t[3] && t[2] < s[3] && s[4] < t[5] && t[4] < s[5];
  };
  for (const a of left) { a.wait = 0; a.next = []; }
  const link = (a, c) => { if (waits(a, c)) { c.next.push(a); a.wait++; } };
  for (const a of left) for (const c of left) if (a !== c) link(a, c);
  const open = new Set(left), ready = left.filter(a => !a.wait);
  while (open.size) {
    let a = ready.pop();
    if (!a) {
      // (one that is in the ring itself, not only behind it: go from one to what it waits for until one comes round again)
      const been = new Set(); for (a = [...open][0]; !been.has(a);) { been.add(a); a = [...open].find(c => c.next.includes(a)); }
      const ring = [a]; for (let c = [...open].find(b => b.next.includes(a)); c !== a; c = [...open].find(b => b.next.includes(c))) ring.push(c);
      const long = c => Math.max(...[0, 1, 2].filter(k => k === 1 || !c.r).map(k => c.q[k + 3] - c.q[k])); a = ring.reduce((b, c) => long(c) > long(b) ? c : b);
      const k = [0, 1, 2].find(k => (k === 1 || !a.r) && a.q[k + 3] - a.q[k] === long(a)), m = a.q[k] + (long(a) >> 1);
      if (long(a) > 1) {
        open.delete(a); for (const c of open) if (c.next.includes(a)) c.next.splice(c.next.indexOf(a), 1); for (const c of a.next) if (open.has(c) && !--c.wait) ready.push(c);
        const parts = [0, 1].map(h => { const q = a.q.slice(); q[k + (h ? 0 : 3)] = m; return { q, block: a.block, r: a.r, wait: 0, next: [] }; });
        for (const b of parts) { for (const c of open) { link(b, c); if (waits(c, b)) { b.next.push(c); c.wait++; const i = ready.indexOf(c); if (i >= 0) ready.splice(i, 1); } } }
        link(parts[0], parts[1]); link(parts[1], parts[0]); for (const b of parts) { open.add(b); if (!b.wait) ready.push(b); }
        continue;
      }
    }
    open.delete(a); order.push(a); for (const c of a.next) if (open.has(c) && !--c.wait) ready.push(c);
  }
  const out = [];
  for (const { q, block, r } of order) for (const [n, pts] of r ? slanted(r, q) : FACE) {
    if (n.filter(v => v).length > 1) {               // a slanted face: hidden where another tile lies against all of it
      const e = pts(q), hid = [0.1, 0.5, 0.9].every(t => order.some(o => o.q[1] <= q[1] && o.q[4] >= q[4] && o.r && inRing(o.r, e[0][0] + (e[1][0] - e[0][0]) * t + n[0] * 0.2, e[0][2] + (e[1][2] - e[0][2]) * t + n[2] * 0.2)));
      if (!hid) out.push({ pts: e.map(c => c.map(v => v / 16)), n, block, edge: false });
      continue;
    }
    const ax = n.findIndex(v => v), at = n[ax] > 0 ? q[ax + 3] : q[ax] - 1, edge = at < 0 || at > 15;
    let shown = edge;
    if (!edge) {
      const lo = [q[0], q[1], q[2]], hi = [q[3], q[4], q[5]]; lo[ax] = at; hi[ax] = at + 1;
      for (let y = lo[1]; y < hi[1]; y++) for (let z = lo[2]; z < hi[2]; z++) for (let x = lo[0]; x < hi[0]; x++) if ((!r || !n[1] || inRing(r, x + 0.5, z + 0.5)) && (!fill[x + 16 * z + 256 * y] || fill[x + 16 * z + 256 * y] === 2 && !clear(block))) shown = true;
    }
    // (the ends of a pane at the edge of the block, where the next block's goes on)
    if (shown && edge && clear(block) && q[ax + 3] - q[ax] > 4) continue;
    if (shown) out.push({ pts: pts(q).map(c => c.map(v => v / 16)), n, block, edge });
  }
  return out;
}
