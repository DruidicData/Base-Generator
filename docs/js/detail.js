// Fine detail: blocks made of smaller boxes, as LittleTiles tiles or Forge microblocks (DETAIL-PLAN.md).
// A palette entry with `detail` is one such block: a list of { box: [x0, y0, z0, x1, y1, z1], block }, the boxes in
// sixteenths of a block and never overlapping, `block` the full block each is cut from ({ id, meta, label, color,
// tile, ... }). `mod` says which mod holds it: 'tiles' or 'micro'. Its id is that mod's own block, and it is marked
// see-through and partial, so light passes it and nothing takes it for a full block.
// The build puts its details in last of all (addLines, from build.js), so every other rule still sees full blocks.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.

import { canCut } from './micromats.js';

export const TILES_BLOCK = 'littletiles:BlockLittleTiles', MICRO_BLOCK = 'ForgeMultipart:block';

// ---------------------------------------------------------------- blocks details are cut from
const b = (id, meta, label, color, more) => ({ id, meta, label, color, flags: 0, light: 0, tile: -1, tier: 0, ...more });
// the blocks details use beside the plan's own; pipeline.js looks them up in the catalogue (paletteInfo)
export const DETAIL_BLOCKS = {
  // hidden behind a line: lights the room, never seen
  lamp: b('ExtraUtilities:color_lightgem', 0, 'Colored Glowstone (White Frequency)', '777778', { light: 15 }),
  // for microblock lights: on Forge Multipart's list of materials
  strip: b('chisel:froglight', 0, 'Froglight', 'c4dcea', { light: 15 }),
  // for walls microblocks can't be cut from, where there is no catalogue to find a like one in
  stone: b('minecraft:stone', 0, 'Stone', '7d7d7d'),
  // the neonites a line takes in place of the dark ones
  neon7: b('chisel:neonite', 7, 'Neonite (blue)', '2b75b7', { flags: 8 }),
  neon12: b('chisel:neonite', 12, 'Neonite (purple)', '6f2a8f', { flags: 8 }),
};
// Neonite 8 to 11 are so dark that a thin line of them looks unlit: the nearest bright one instead
const BRIGHT = { 8: 'neon7', 9: 'neon7', 10: 'neon7', 11: 'neon12' };
// light blocks Forge Multipart can cut (tried in game); it can't cut neonite, so its strips are white or warm
const MICRO_LAMPS = new Set(['minecraft:glowstone', 'chisel:glowstone', 'chisel:lantern', 'chisel:froglight']);
// a plain full block, which tiles can be cut from: not glass, a slab, a shape or a block with a tile entity
const whole = p => !!p && p.shape == null && !p.detail && !((p.flags | 0) & (1 | 4 | 16));
const dull = p => whole(p) && !p.glow && !p.light;

// ---------------------------------------------------------------- boxes
const AXES = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
// a block painted voxel by voxel (at(x, y, z), each 0 to 15, gives a block or null) as few boxes
export function boxesOf(at) {
  const blocks = [null], v = new Uint8Array(4096);
  for (let y = 0; y < 16; y++) for (let z = 0; z < 16; z++) for (let x = 0; x < 16; x++) {
    const q = at(x, y, z);
    if (!q) continue;
    let k = blocks.indexOf(q);
    if (k < 0) k = blocks.push(q) - 1;
    v[x + 16 * z + 256 * y] = k;
  }
  const step = [1, 256, 16];                       // along x, y and z
  let best = null;
  for (const [a, c, d] of AXES) {
    const left = v.slice(), out = [];
    for (let i = 0; i < 4096; i++) {
      const k = left[i];
      if (!k) continue;
      const p = [i & 15, i >> 8, (i >> 4) & 15], n = [1, 1, 1];
      // grown along one axis, then the next, as far as the block goes on
      for (const ax of [a, c, d]) {
        grow: while (p[ax] + n[ax] < 16) {
          const m = n.slice(); m[ax] = 1;
          const o = i + n[ax] * step[ax];
          for (let e = 0; e < m[0]; e++) for (let f = 0; f < m[1]; f++) for (let g = 0; g < m[2]; g++) if (left[o + e + 256 * f + 16 * g] !== k) break grow;
          n[ax]++;
        }
      }
      for (let e = 0; e < n[0]; e++) for (let f = 0; f < n[1]; f++) for (let g = 0; g < n[2]; g++) left[i + e + 256 * f + 16 * g] = 0;
      out.push({ box: [...p, p[0] + n[0], p[1] + n[1], p[2] + n[2]], block: blocks[k] });
    }
    if (!best || out.length < best.length) best = out;
  }
  return best;
}
const overlap = (a, c) => [0, 1, 2].every(i => a[i] < c[i + 3] && c[i] < a[i + 3]);
export const volume = q => (q[3] - q[0]) * (q[4] - q[1]) * (q[5] - q[2]);
// which box holds the voxel at (x, y, z), or null
export const boxAt = (p, x, y, z) => p.detail.find(({ box: q }) => x >= q[0] && x < q[3] && y >= q[1] && y < q[4] && z >= q[2] && z < q[5]) || null;

// one clockwise quarter turn seen from above, as turn.js turns the build: (x, z) goes to (16 - z, x)
const turnBox = ([x0, y0, z0, x1, y1, z1]) => [16 - z1, y0, x0, 16 - z0, y1, x1];
export const turnDetail = (p, turnBlock) => ({ ...p, detail: p.detail.map(d => ({ box: turnBox(d.box), block: turnBlock(d.block) })) });

// ---------------------------------------------------------------- patterns
const SIDES = [['E', 1, 0], ['W', -1, 0], ['S', 0, 1], ['N', 0, -1]];
// how far a voxel lies behind a side's face, and how far along that face
const depth = (s, x, z) => s === 'E' ? 15 - x : s === 'W' ? x : s === 'S' ? 15 - z : z;
const along = (s, x, z) => s === 'E' || s === 'W' ? z : x;
const CUT = 4;                                     // how deep a line is cut: a wall lit on both sides keeps 8 solid

// A wall block with a line of light across the faces in `sides`: 2 high, in a channel 1 deep, a frame 2 wide above and
// below, and the lamp right behind the line. It runs round an outside corner. `bars`: the faces a slim bar comes up
// to from below, which the line then meets.
function lineAt(sides, bars, m) {
  return (x, y, z) => {
    const d = Math.min(...sides.map(s => depth(s, x, z)));
    if (d >= CUT || y > 10) return m.body;
    if (y === 7 || y === 8) return d === 0 ? null : d === 3 ? m.lamp : m.line;
    if (y < 7) for (const s of bars) if (depth(s, x, z) < CUT) { const q = across(along(s, x, z), depth(s, x, z), m); if (q !== m.body) return q; }
    return y >= 5 ? m.frame : m.body;
  };
}
// across a slim bar: the same section, on end
const across = (u, d, m) => u === 7 || u === 8 ? (d === 0 ? null : d === 3 ? m.lamp : m.line) : u >= 5 && u <= 10 ? m.frame : m.body;
function barAt(sides, m) {
  return (x, y, z) => {
    for (const s of sides) if (depth(s, x, z) < CUT) { const q = across(along(s, x, z), depth(s, x, z), m); if (q !== m.body) return q; }
    return m.body;
  };
}
// The same in microblocks, whose parts only sit against the sides, edges and middle of a block. Nothing sticks out of
// the wall, and only strips of the same lamp overlap, at an outside corner. sides: the open ones.
// Across the wall: the top 2 of the block is lamp, so a line shows on each open side. With open space over it the
// lamp would show from above, so there the wall goes on top, and strips of lamp run under it on the open sides.
const EDGES = { E: [14, 0, 0, 16, 2, 16], W: [0, 0, 0, 2, 2, 16], S: [0, 0, 14, 16, 2, 16], N: [0, 0, 0, 16, 2, 2] };
function lineParts(sides, covered, body, lamp) {
  if (covered) return [{ box: [0, 0, 0, 16, 14, 16], block: body }, { box: [0, 14, 0, 16, 16, 16], block: lamp }];
  return [{ box: [0, 2, 0, 16, 16, 16], block: body }, ...sides.map(s => ({ box: EDGES[s], block: lamp }))];
}
// Upright: a column 12 wide, 2 back from the wall's face, with a strip of lamp at both ends of each open side
function barParts(sides, body, lamp) {
  const ends = { E: [[1, 0], [1, 1]], W: [[0, 0], [0, 1]], S: [[0, 1], [1, 1]], N: [[0, 0], [1, 0]] }, at = new Set(sides.flatMap(s => ends[s].map(String)));
  return [{ box: [2, 0, 2, 14, 16, 14], block: body },
    ...[[0, 0], [0, 1], [1, 0], [1, 1]].filter(c => at.has(String(c))).map(([x, z]) => ({ box: [x * 14, 0, z * 14, x * 14 + 2, 16, z * 14 + 2], block: lamp }))];
}

// ---------------------------------------------------------------- putting them in
const HUNG = /ladder|torch|sign|vine|lever|button|tripwire/i;    // blocks that hang on the block beside them
// lines: cell index -> { kind: 'line' (across the wall) or 'bar' (upright), line: the block of the line,
// full: the palette index of the full glowing block it stands in for, or 0 where it is an addition }.
// o: { mode: 'tiles' or 'micro', noLights, frame, blocks (DETAIL_BLOCKS as the catalogue has them), lamp (the plan's
// light block), like (gives the block nearest in colour that microblocks can be cut from) }. Changes model.vox and adds to model.pal; gives the number of blocks with detail.
// A block that can't take its line (glass, a ladder on it) gets the full glowing block back.
export function addLines(model, lines, o) {
  const { W, L, H, vox, pal } = model, WL = W * L, made = new Map(), blocks = { ...DETAIL_BLOCKS, ...o.blocks };
  const next = (i, dx, dz) => { const x = i % W + dx, z = ((i / W) | 0) % L + dz; return x < 0 || z < 0 || x >= W || z >= L ? -1 : i + dx + dz * W; };
  const plain = ({ id, meta, label, color, light, tile, top, tier, flags }) => ({ id, meta: meta | 0, label: (label || id).replace(/^Glowing /, ''), color, light: light | 0, tile: tile ?? -1, top: top ?? -1, tier: tier ?? 0, flags: flags | 0 });
  const seen = new Map();                          // one object per block, so painted blocks compare by identity
  const one = r => { const k = `${r.id}|${r.meta | 0}`; if (!seen.has(k)) seen.set(k, plain(r)); return seen.get(k); };
  const entry = (key, make) => {
    if (!made.has(key)) {
      const { label, color, detail } = make();
      pal.push({ id: o.mode === 'micro' ? MICRO_BLOCK : TILES_BLOCK, meta: 0, glow: false, label, color, light: Math.max(...detail.map(d => d.block.light)),
        flags: 1 | 4, tile: -1, top: -1, tier: 0, fixed: true, mod: o.mode, detail });
      made.set(key, pal.length - 1);
    }
    return made.get(key);
  };
  // the open sides of each block a line goes on, before any is changed (the line itself may be see-through)
  const open = new Map();
  for (const [i, q] of lines) {
    const p = pal[vox[i]], near = SIDES.map(([s, dx, dz]) => [s, next(i, dx, dz)]);
    const ok = dull(p) && !near.some(([, j]) => j >= 0 && vox[j] && HUNG.test(pal[vox[j]].id)) && (o.mode === 'micro' ? !o.noLights : !!q.line && !((q.line.flags | 0) & (4 | 16)));
    if (ok) open.set(i, Object.assign(near.filter(([, j]) => j < 0 || !vox[j]), { covered: i + WL < vox.length && whole(pal[vox[i + WL]]) }));
    else if (q.full && p && !p.glow && !p.light && p.shape == null) vox[i] = q.full;
  }
  let n = 0;
  if (o.mode === 'tiles') {
    for (const [i, near] of open) {
      if (!near.length) continue;
      const q = lines.get(i), sides = near.map(([s]) => s), v = vox[i], neon = q.line.id === 'chisel:neonite' && BRIGHT[q.line.meta];
      const line = one(neon ? blocks[neon] : q.line), below = i - WL;
      const bars = q.kind === 'line' && lines.get(below)?.kind === 'bar' && open.has(below) ? sides.filter(s => open.get(below).some(e => e[0] === s)) : [];
      vox[i] = entry(`${q.kind}|${sides}|${bars}|${v}|${line.id}|${line.meta}`, () => {
        const body = one(pal[v]), frame = o.frame && dull(o.frame) ? one(o.frame) : body;
        // (a line of a lamp block needs none behind it, nor does an unlit one, with no light sources)
        const m = { body, frame, line, lamp: o.noLights || line.light >= 14 ? line : one(blocks.lamp) };
        return { label: `${pal[v].label || body.id} with a ${q.kind === 'line' ? 'thin neon line' : 'slim light bar'}`, color: q.kind === 'line' ? body.color : line.color,
          detail: boxesOf(q.kind === 'line' ? lineAt(sides, bars, m) : barAt(sides, m)) };
      });
      n++;
    }
  } else if (!o.noLights) {
    const lamp = one(canCut(o.lamp) && MICRO_LAMPS.has(o.lamp.id) ? o.lamp : blocks.strip);
    // (a log on its side is cut as an upright one: only that is on the list)
    const cuttable = p => canCut(p) ? p : /^minecraft:log2?$/.test(p.id) ? { ...p, meta: p.meta & 3 } : o.like ? o.like(p) : blocks.stone;
    for (const [i, near] of open) {
      if (!near.length) continue;
      const { kind } = lines.get(i), sides = near.map(([s]) => s), v = vox[i];
      vox[i] = entry(`${kind}|${sides}|${near.covered}|${v}`, () => {
        const body = one(cuttable(pal[v]));
        return { label: `${body.label || body.id} with a ${kind === 'line' ? 'thin light line' : 'slim light bar'} (microblocks)`, color: kind === 'line' ? body.color : lamp.color,
          detail: kind === 'line' ? lineParts(sides, near.covered, body, lamp) : barParts(sides, body, lamp) };
      });
      n++;
    }
  }
  return n;
}

// ---------------------------------------------------------------- export: the two mods' tile entities
// Forge Multipart's parts by their box: strips (edges) 2/16 thick, panels (faces), and the upright post 12/16 thick.
// A part's shape is its size in eighths and its slot.
const PARTS = new Map([[String([2, 0, 2, 14, 16, 14]), ['mcr_post', 6 << 4]]]);
for (let s = 0; s < 12; s++) {
  const f = on => on ? [14, 16] : [0, 2], p = f(s & 2), q = f(s & 1), all = [0, 16];
  const [x, y, z] = [[p, all, q], [q, p, all], [all, q, p]][s >> 2];
  PARTS.set(String([x[0], y[0], z[0], x[1], y[1], z[1]]), ['mcr_edge', 1 << 4 | s]);
}
for (let s = 0; s < 6; s++) for (let n = 1; n < 8; n++) {       // down, up, north, south, west, east
  const box = [0, 0, 0, 16, 16, 16], ax = [1, 2, 0][s >> 1];
  if (s & 1) box[ax] = 16 - 2 * n; else box[ax + 3] = 2 * n;
  PARTS.set(String(box), ['mcr_face', n << 4 | s]);
}
// the tile entity of a detailed block, in schematic.js's typed NBT, without its place
export function detailTag(p) {
  if (p.mod === 'micro') return { id: ['string', 'savedMultipart'], parts: ['list', ['compound', p.detail.map(({ box, block }) => {
    const part = PARTS.get(String(box));
    if (!part) throw new Error(`not a microblock part: ${box}`);
    return { id: ['string', part[0]], material: ['string', block.meta ? `${block.id}_${block.meta}` : block.id], shape: ['byte', part[1]] };
  })]] };
  const t = { id: ['string', 'LittleTilesTileEntity'], tilesCount: ['int', p.detail.length] };
  p.detail.forEach(({ box, block }, i) => {
    const c = { tID: ['string', 'BlockTileBlock'], bSize: ['int', 1] };
    ['minX', 'minY', 'minZ', 'maxX', 'maxY', 'maxZ'].forEach((k, j) => { c['bBox0' + k] = ['int', box[j]]; });
    ['x', 'y', 'z'].forEach((k, j) => { c['cVec' + k] = ['int', box[j]]; });
    c.block = ['string', block.id]; c.meta = ['int', block.meta | 0];
    t['t' + i] = ['compound', c];
  });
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
// The faces of a detailed block, each { pts (0..1), n, block, edge }: edge: on the outside of the block, where a full
// block beside it hides it. Faces wholly against another box are left out. rot: quarter turns of the view, as
// render.js turns it. In the order to paint them from the isometric view's corner, what is behind first.
export function detailFaces(p, rot = 0) {
  const view = q => { const c = [q[0], q[2], q[3], q[5]], [x0, z0, x1, z1] = rot === 0 ? c : rot === 1 ? [16 - c[3], c[0], 16 - c[1], c[2]] : rot === 2 ? [16 - c[2], 16 - c[3], 16 - c[0], 16 - c[1]] : [c[1], 16 - c[2], c[3], 16 - c[0]]; return [x0, q[1], z0, x1, q[4], z1]; };
  const left = p.detail.map(d => ({ q: view(d.box), block: d.block })), order = [], fill = new Uint8Array(4096);
  for (const { q } of left) for (let y = q[1]; y < q[4]; y++) for (let z = q[2]; z < q[5]; z++) for (let x = q[0]; x < q[3]; x++) fill[x + 16 * z + 256 * y] = 1;
  while (left.length) {
    // one with nothing left behind it: no other box lies wholly to its west, north or below while reaching beside it
    const behind = (a, c) => [0, 1, 2].some(i => c[i + 3] <= a[i]) && ![0, 1, 2].some(i => a[i + 3] <= c[i]);
    let k = left.findIndex(a => !left.some(c => c !== a && behind(a.q, c.q)));
    if (k < 0) k = 0;
    order.push(...left.splice(k, 1));
  }
  const out = [];
  for (const { q, block } of order) for (const [n, pts] of FACE) {
    const ax = n.findIndex(v => v), at = n[ax] > 0 ? q[ax + 3] : q[ax] - 1, edge = at < 0 || at > 15;
    let shown = edge;
    if (!edge) {
      const lo = [q[0], q[1], q[2]], hi = [q[3], q[4], q[5]]; lo[ax] = at; hi[ax] = at + 1;
      for (let y = lo[1]; y < hi[1]; y++) for (let z = lo[2]; z < hi[2]; z++) for (let x = lo[0]; x < hi[0]; x++) if (!fill[x + 16 * z + 256 * y]) shown = true;
    }
    if (shown) out.push({ pts: pts(q).map(c => c.map(v => v / 16)), n, block, edge });
  }
  return out;
}
