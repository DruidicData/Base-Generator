// Reads a .schematic back (DETAIL-PLAN.md, section 39) as a piece of your own (ownpieces.js): one saved with WorldEdit or Schematica, or made by the
// planner. LittleTiles are read tile by tile, slopes and all, ArchitectureCraft shapes, slabs, stairs, fences and the like as their shapes in sixteenths of
// a block, and everything else that is a full block as that. What has a shape of its own (torches, flowers, machines) is left out, and named.
// It takes the file unzipped: the page and the mod unzip it. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { readModel, MODEL_FILES } from './readmodel.js';
import { packPiece, OWN_WIDE, OWN_HIGH, OWN_TILES } from './ownpieces.js';
import { TILES_BLOCK, boxesOf } from './detail.js';
import { SHAPE_BLOCK, GLOW_BLOCK } from './schematic.js';
import { SHAPE, SHAPE_NAME, GLOW_OF, matrix, solidAt, hasTest } from './shapes.js';
import { MODELS } from './acmodels.js';
import { blockInfo, blockKey } from './pipeline.js';

const { abs, floor, max, min } = Math;

// ---------------------------------------------------------------- NBT
// the bytes as plain values: compounds as objects, lists and arrays as arrays; { name, value }
export function readNBT(u8) {
  let i = 0;
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), need = n => { if (n < 0 || i + n > u8.length) throw new Error('cut short'); };
  const str = () => {
    need(2); const n = v.getUint16(i), end = i + 2 + n; need(2 + n); i += 2; let s = '';
    while (i < end) { const c = u8[i++]; s += String.fromCharCode(c < 0x80 ? c : c < 0xe0 ? (c & 31) << 6 | u8[i++] & 63 : (c & 15) << 12 | (u8[i++] & 63) << 6 | u8[i++] & 63); }
    i = end; return s;
  };
  const take = (n, f) => { need(n); const q = f(); i += n; return q; };
  const len = size => { const n = take(4, () => v.getInt32(i)); need(n * size); return n; };
  const read = (t, deep) => {
    if (deep > 64) throw new Error('too deep');
    switch (t) {
      case 1: return take(1, () => v.getInt8(i));
      case 2: return take(2, () => v.getInt16(i));
      case 3: return take(4, () => v.getInt32(i));
      case 4: return take(8, () => v.getInt32(i) * 4294967296 + v.getUint32(i + 4));
      case 5: return take(4, () => v.getFloat32(i));
      case 6: return take(8, () => v.getFloat64(i));
      case 7: { const n = len(1), q = u8.subarray(i, i + n); i += n; return q; }
      case 8: return str();
      case 9: { const k = take(1, () => u8[i]), n = len(k ? 1 : 0), out = []; if (k) for (let j = 0; j < n; j++) out.push(read(k, deep + 1)); return out; }
      case 10: { const out = Object.create(null); for (;;) { const k = take(1, () => u8[i]); if (!k) return out; const name = str(); out[name] = read(k, deep + 1); } }
      case 11: { const n = len(4), out = new Int32Array(n); for (let j = 0; j < n; j++, i += 4) out[j] = v.getInt32(i); return out; }
      case 12: { const n = len(8); i += 8 * n; return []; }
      default: throw new Error('not NBT');
    }
  };
  const t = take(1, () => u8[i]); if (t !== 10) throw new Error('not NBT');
  const name = str();
  return { name, value: read(10, 0) };
}

// ---------------------------------------------------------------- LittleTiles' cut shapes
// its 48 turns, in its own order: quarter turns about x, then y, then z, each kept the first time it comes up; then the same mirrored along x
const mul = (a, b) => a.map(row => [0, 1, 2].map(j => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
const TURNS = (() => {
  const C = [1, 0, -1, 0], S = [0, 1, 0, -1], X = n => [[1, 0, 0], [0, C[n], -S[n]], [0, S[n], C[n]]], Y = n => [[C[n], 0, S[n]], [0, 1, 0], [-S[n], 0, C[n]]], Z = n => [[C[n], -S[n], 0], [S[n], C[n], 0], [0, 0, 1]], out = new Map();
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) { const m = mul(mul(X(a), Y(b)), Z(c)), k = String(m.flat().map(q => q + 0)); if (!out.has(k)) out.set(k, m); }
  const all = [...out.values()]; return [...all, ...all.map(m => [m[0].map(q => -q), m[1], m[2]])];
})();
// solid in the unit cube, by its number (LittleTileShapeMode)
const near = (a, b) => a * a + b * b < 1, away = (a, b) => !near(1 - a, 1 - b);
export const CUTS = {
  1: (x, y, z) => y + z < 1, 3: (x, y, z) => away(y, z), 4: (x, y, z) => near(y, z),
  5: (x, y, z) => y + z < x, 6: (x, y, z) => x - y - z + 1 > 0, 7: (x, y, z) => y + z < 1 && z < x, 8: (x, y, z) => y + z < 1 || z < x, 9: (x, y, z) => x < z && y + z < 1,
  10: (x, y, z) => near(y, z) || near(x, y), 11: (x, y, z) => near(y, z) && near(x, y), 13: (x, y, z) => away(y, z) || away(x, y), 14: (x, y, z) => away(y, z) && away(x, y),
};
// is a point inside a closed mesh ([[a, b, c], ...])? By how often lines from it, along y and along x, come out of it
function inMesh(tris, p) {
  const hits = (u, v, w) => { let n = 0; for (const [a, b, c] of tris) {
    const s = (e, f) => (f[u] - e[u]) * (p[v] - e[v]) - (f[v] - e[v]) * (p[u] - e[u]), i = s(a, b), j = s(b, c), k = s(c, a);
    if (!(i >= 0 && j >= 0 && k >= 0 || i <= 0 && j <= 0 && k <= 0)) continue;
    const t = i + j + k; if (abs(t) < 1e-12) continue;
    if ((c[w] * i + a[w] * j + b[w] * k) / t > p[w]) n++;
  } return n & 1; };
  return hits(0, 2, 1) + hits(1, 2, 0) + hits(0, 1, 2) > 1;
}
const FACES = [[0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6], [0, 1, 3, 2], [4, 6, 7, 5]], OUTWARD = [[1, -1], [1, 1], [2, -1], [2, 1], [0, -1], [0, 1]];
// a cut as a test of sixteenths of the block: q is the box of its tile
function cutTest(t, q) {
  const vec = k => ['X', 'Y', 'Z'].map(a => t[k + a] | 0), size = vec('cutoutSize').map(n => n || 1), pos = vec('cutoutPos'), type = t.cutoutType | 0, from = [0, 1, 2].map(i => q[i] + pos[i]);
  let solid = null;
  if (type === 12) {
    // eight corners: x first, then y, then z
    const c = Array.from({ length: 8 }, (_, j) => vec('cutoutCorner' + j)), wide = [0, 1, 2].map(i => max(...c.map(p => p[i])) - min(...c.map(p => p[i])) || 1), at = c.map(p => p.map((n, i) => from[i] + n * size[i] / wide[i]));
    const far = (a, b) => (c[a][0] - c[b][0]) ** 2 + (c[a][1] - c[b][1]) ** 2 + (c[a][2] - c[b][2]) ** 2;
    const tris = FACES.flatMap(([a, b, e, f]) => (far(a, e) <= far(b, f) ? [[a, b, e], [a, e, f]] : [[b, e, f], [b, f, a]]).map(k => k.map(j => at[j])));
    solid = (x, y, z) => inMesh(tris, [x + 0.0011, y + 0.0007, z + 0.0013]);
  } else if (type === 2) {
    // a post from one side to another: a square, moving over as it goes
    const [ax] = OUTWARD[t.cutoutFaceStart | 0] || [1], w = max(1, t.cutoutThickness | 0), neg = [t.cutoutNegX, t.cutoutNegY, t.cutoutNegZ], a = [0, 1, 2].map(i => from[i] + (neg[i] ? size[i] - w / 2 : w / 2)), b = [0, 1, 2].map(i => from[i] + (neg[i] ? w / 2 : size[i] - w / 2));
    solid = (...p) => { const d = b[ax] - a[ax], k = d ? max(0, min(1, (p[ax] - a[ax]) / d)) : 0; return [0, 1, 2].every(i => abs(p[i] - a[i] - k * (b[i] - a[i])) <= w / 2); };
  } else if (CUTS[type]) {
    const m = TURNS[t.cutoutOrientation | 0] || TURNS[0], f = CUTS[type];
    solid = (x, y, z) => { const p = [x, y, z].map((n, i) => (n - from[i]) / size[i]); if (p.some(n => n < 0 || n > 1)) return false; const u = p.map(n => n - 0.5); return f(...[0, 1, 2].map(i => m[0][i] * u[0] + m[1][i] * u[1] + m[2][i] * u[2] + 0.5)); };
  }
  if (!solid) return null;
  const more = (t.cutoutFurtherShapes || []).map(o => cutTest(o, q)).filter(Boolean), inv = !!t.cutoutInverted;
  return (x, y, z) => solid(x, y, z) !== inv && more.every(o => o(x, y, z));
}

// ---------------------------------------------------------------- ArchitectureCraft's shapes, and those of the game itself
const PLAIN_OF = Object.fromEntries(Object.entries(GLOW_OF).map(([k, g]) => [g, +k]));
const RIDGES = { 3: (x, y, z) => y < -abs(z), 4: (x, y, z) => y < -max(abs(x), abs(z)), 5: (x, y, z) => y < abs(z), 6: (x, y, z) => y < max(abs(x), abs(z)) };
function shapeTest(p) {
  if (p.shape === SHAPE.squareGlow || hasTest(p.shape)) return (x, y, z) => solidAt(p, x, y, z);
  const m = matrix(p.side, p.turn), turned = f => (x, y, z) => f(...[0, 1, 2].map(i => m[0][i] * x + m[1][i] * y + m[2][i] * z));
  if (RIDGES[p.shape]) return turned(RIDGES[p.shape]);
  if (!MODELS[p.shape]) return null;
  const { tris } = MODELS[p.shape];
  return turned((x, y, z) => inMesh(tris, [x + 0.00011, y + 0.00007, z + 0.00013]));
}
const name = p => `${p.id} ${p.label}`;
// the shape of one of the game's own blocks, or null; joins(dx, dz): does the block on that side join it?
function plainShape(i, meta, joins) {
  const s = name(i);
  if (/stairs/i.test(s)) {
    // a half, and a quarter on the side it climbs to (0 east, 1 west, 2 south, 3 north)
    const up = meta & 4, d = meta & 3;
    return (x, y, z) => (y < 8) !== !!up || (d === 0 ? x >= 8 : d === 1 ? x < 8 : d === 2 ? z >= 8 : z < 8);
  }
  if (/snow_layer/.test(i.id)) return (x, y) => y < 2 * ((meta & 7) + 1);
  if (/carpet/i.test(i.id)) return (x, y) => y < 1;
  if (/slab/i.test(s) && !/double/i.test(s)) return (x, y) => (y < 8) !== !!(meta & 8);
  const arm = (half, low, high, post) => { const sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => joins(a, b)); return (x, y, z) => { const a = abs(x - 7.5), b = abs(z - 7.5); return max(a, b) < post || y >= low && y < high && sides.some(([e, f]) => e ? b < half && (x - 7.5) * e > 0 : a < half && (z - 7.5) * f > 0); }; };
  if (/fence/i.test(s) && !/gate/i.test(s)) { const lo = arm(1, 6, 9, 2), hi = arm(1, 12, 15, 2); return (x, y, z) => lo(x, y, z) || hi(x, y, z); }
  if (/_wall\b|\bwall$/i.test(i.id)) return arm(3, 0, 13, 4);
  if (/pane|iron_bars/i.test(s)) { const some = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => joins(a, b)); return some ? arm(1, 0, 16, 1) : (x, y, z) => abs(x - 7.5) < 1 || abs(z - 7.5) < 1; }
  return null;
}

// ---------------------------------------------------------------- the file
const bad = m => new Error(m), size3 = (w, h, l) => `${w} × ${l} blocks and ${h} high`;
// the block ids of a file saved by Schematica (12 bits, or up to 24 in whole bytes) or WorldEdit (up to 24 bits, the first 8 of the rest in halves): see each mod's own reader
function blockIds(s) {
  const { Blocks: B, AddBlocks: A, AddBlocks2: A2, AddBlocks3: A3, AddBlocksHigh: H, SchematicaMapping: M } = s, n = B.length, out = new Int32Array(n), bytes = +s.BlockIdBytes || (A && n > 1 && A.length === n ? 2 : 1);
  for (let i = 0; i < n; i++) {
    const half = (a, big) => a && a.length > i >> 1 ? a[i >> 1] >> ((i & 1) !== +big ? 4 : 0) & 15 : 0;
    out[i] = B[i] & 255 | (bytes > 1 ? (A ? (A[i] & 255) << 8 : 0) | (H ? (H[i] & 255) << 16 : 0) : half(A, !!M) << 8 | half(A2, false) << 12 | (A3 && A3.length > i ? (A3[i] & 255) << 16 : 0));
  }
  return out;
}

// The file (unzipped bytes) as a piece: { piece, tiles, size, left: ['3 × Torch', ...] }; throws an Error that says what is wrong with it
export function readSchematic(bytes, called, cat) {
  let s;
  try { const r = readNBT(bytes); s = r.value; } catch (e) { throw bad('That file is not a schematic.'); }
  const W = s.Width | 0, H = s.Height | 0, L = s.Length | 0, map = s.SchematicaMapping || s.BlockMapping, N = W * H * L;
  if (!s.Blocks || !s.Data || !(N > 0) || s.Blocks.length < N || s.Data.length < N) throw bad('That file is not a schematic.');
  if (!map) throw bad('That schematic has no block names in it, so its blocks can\'t be told. Save it again with WorldEdit or Schematica in GTNH.');
  const names = new Map(Object.entries(map).map(([k, v]) => [typeof v === 'number' ? v & 0xffffff : -1, k])), ids = blockIds(s), idAt = i => names.get(ids[i]) || (ids[i] ? `?:${ids[i]}` : 'minecraft:air'), air = id => /^minecraft:air$/.test(id);
  let x0 = W, y0 = H, z0 = L, x1 = -1, y1 = -1, z1 = -1;
  for (let i = 0; i < N; i++) if (ids[i] && !air(idAt(i))) { const x = i % W, z = (i / W | 0) % L, y = i / (W * L) | 0; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); z0 = min(z0, z); z1 = max(z1, z); }
  if (x1 < 0) throw bad('There are no blocks in that schematic.');
  const w = x1 - x0 + 1, h = y1 - y0 + 1, l = z1 - z0 + 1;
  if (w > OWN_WIDE || l > OWN_WIDE || h > OWN_HIGH) throw bad(`That schematic is ${size3(w, h, l)}: a piece can be up to ${size3(OWN_WIDE, OWN_HIGH, OWN_WIDE)}. Save only the piece itself.`);
  const tags = new Map(); for (const t of s.TileEntities || []) tags.set((t.x | 0) + W * ((t.z | 0) + L * (t.y | 0)), t);

  const inks = [], left = new Map(), kinds = [], seen = new Map(), cells = new Uint16Array(w * h * l);
  const leave = p => { left.set(p.label, (left.get(p.label) || 0) + 1); };
  const info = (id, meta) => blockInfo(cat, { id, meta });
  // (a tile is cut from the full block a slab or stairs are made of, where there is one with the same texture)
  const full = i => (i.flags & 4) && i.tile >= 0 && cat.rows.find(r => r.tile === i.tile && !(r.flags & 21) && !/slab|stairs|monster_egg/i.test(r.id)) || i;
  const ink = (id, meta, dye) => { const q = `${id}|${meta | 0}${dye == null ? '' : `|${dye >>> 0 & 0xffffff}`}`; if (/["\\\s|]/.test(id)) return 0; let k = inks.indexOf(q); if (k < 0) k = inks.push(q) - 1; return k + 1; };
  const inkOf = i => { const f = full(i), slab = f === i && i.flags & 4; return ink(f.id, slab ? /stairs/i.test(i.id) ? 0 : f.meta & 7 : f.meta); };
  const solidBlock = i => !(i.flags & 20) || !cat.byKey.has(blockKey(i.id, 0)) && !cat.byKey.has(blockKey(i.id, i.meta));
  const at = (x, y, z) => x < 0 || z < 0 || x >= W || z >= L ? null : (() => { const i = x + W * (z + L * y), id = idAt(i); return air(id) ? null : info(id, s.Data[i] & 15); })();
  // one block: gives a key and what fills it, or null
  const block = (i, x, y, z) => {
    const id = idAt(i), meta = s.Data[i] & 15, t = tags.get(i);
    if (id === TILES_BLOCK || t && /littletile/i.test(t.id || '')) {
      if (!t || !(t.tilesCount > 0)) return null;
      const list = [];
      for (let n = 0; n < t.tilesCount; n++) {
        const u = t['t' + n]; if (!u) continue;
        const k = ink(String(u.block || ''), u.meta, /colored/i.test(u.tID || '') && u.color != null && (u.color & 0xffffff) !== 0xffffff ? u.color : null);
        if (!k || !u.block) continue;
        for (let b = 0; b < max(1, u.bSize | 0); b++) { const q = ['minX', 'minY', 'minZ', 'maxX', 'maxY', 'maxZ'].map(e => max(0, min(16, u[`bBox${b}${e}`] | 0))); if (q[3] > q[0] && q[4] > q[1] && q[5] > q[2]) list.push([q, k, u.cutoutType ? cutTest(u, q) : null]); }
      }
      return { key: null, paint: v => { for (const [q, k, cut] of list) for (let b = q[1]; b < q[4]; b++) for (let c = q[2]; c < q[5]; c++) for (let a = q[0]; a < q[3]; a++) if (!cut || cut(a + 0.5, b + 0.5, c + 0.5)) v[a + 16 * c + 256 * b] = k; } };
    }
    if (id === SHAPE_BLOCK || id === GLOW_BLOCK || t && t.id === 'gcewing.shape') {
      if (!t || !t.BaseName) return null;
      const n = t.Shape | 0, p = { shape: PLAIN_OF[n] ?? n, side: t.side | 0, turn: t.turn | 0 }, solid = shapeTest(p), k = ink(String(t.BaseName), t.BaseData | 0);
      if (!solid) { leave({ label: `ArchitectureCraft ${SHAPE_NAME[p.shape] || 'shape'}` }); return null; }
      return { key: `ac|${p.shape}|${p.side}|${p.turn}|${k}`, paint: v => { for (let j = 0; j < 4096; j++) if (solid(((j & 15) + 0.5) / 16 - 0.5, ((j >> 8) + 0.5) / 16 - 0.5, ((j >> 4 & 15) + 0.5) / 16 - 0.5)) v[j] = k; } };
    }
    const q = info(id, meta), joins = (a, b) => { const o = at(x + a, y, z + b); return !!o && (o.id === id || solidBlock(o)); }, partial = q.flags & 4 || /snow_layer|carpet/.test(id);
    const shape = partial || /stairs|slab|fence|pane|_wall\b|iron_bars/i.test(id) ? plainShape(q, meta, joins) : null;
    if (shape) { const k = inkOf(q); return k ? { key: `s|${id}|${meta}|${[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => +joins(a, b))}`, paint: v => { for (let j = 0; j < 4096; j++) if (shape(j & 15, j >> 8, j >> 4 & 15)) v[j] = k; } } : null; }
    if (!solidBlock(q) || t && !(q.flags & 32)) { leave(q); return null; }
    const k = ink(id, meta); return k ? { key: `f|${k}`, paint: v => { v.fill(k); } } : null;
  };
  let tiles = 0, all = 0;
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const i = x + W * (z + L * y), id = idAt(i); if (air(id)) continue;
    const b = block(i, x, y, z); if (!b) continue;
    let k = b.key == null ? undefined : seen.get(b.key);
    if (k === undefined) {
      const v = new Uint16Array(4096); b.paint(v);
      const text = b.key == null ? String.fromCharCode(...v) : null; k = text == null ? undefined : seen.get(text);
      if (k === undefined) {
        const boxes = boxesOf((a, c, e) => v[a + 16 * e + 256 * c]);
        k = boxes.length ? kinds.push(boxes.map(({ box, block: n }) => [box, n - 1])) : 0;
        tiles += boxes.length;
        if (tiles > OWN_TILES) throw bad(`There is too much detail in that schematic: a piece can have ${OWN_TILES} different tiles.`);
        if (text != null) seen.set(text, k);
      }
      if (b.key != null) seen.set(b.key, k);
    }
    if (k) { cells[x - x0 + w * (z - z0 + l * (y - y0))] = k; all += kinds[k - 1].length; }
  }
  const missed = [...left].sort((a, b) => b[1] - a[1]).map(([n, c]) => `${c} × ${n}`);
  if (!all) throw bad(`Nothing in that schematic can be made of tiles${missed.length ? ` (${missed.slice(0, 3).join(', ')})` : ''}.`);
  // (the blocks nothing was read from are taken off its sides)
  const used = { x: [w, -1], y: [h, -1], z: [l, -1] }; cells.forEach((k, i) => { if (!k) return; const p = { x: i % w, z: (i / w | 0) % l, y: i / (w * l) | 0 }; for (const e of ['x', 'y', 'z']) { used[e][0] = min(used[e][0], p[e]); used[e][1] = max(used[e][1], p[e]); } });
  const [w2, h2, l2] = ['x', 'y', 'z'].map(e => used[e][1] - used[e][0] + 1), cut = new Uint16Array(w2 * h2 * l2);
  for (let i = 0; i < cut.length; i++) cut[i] = cells[i % w2 + used.x[0] + w * ((i / w2 | 0) % l2 + used.z[0] + l * ((i / (w2 * l2) | 0) + used.y[0]))];
  return { piece: packPiece(called, [w2, h2, l2], inks, kinds, cut), tiles: all, size: size3(w2, h2, l2), left: missed };
}
// any file a piece of your own can come from: a schematic, or a 3D model made `blocks` blocks along its longest side (mtl: the text of its .mtl)
export const readOwn = (bytes, file, cat, blocks, mtl) => MODEL_FILES.test(file) ? readModel(bytes, file, blocks, mtl) : readSchematic(bytes, file.replace(/\.[^.]*$/, ''), cat);
// what to say about a piece just read
export const readNote = r => `${r.piece.name}: ${r.size}, ${r.tiles} tiles.${r.cut > 1 ? ` Made in steps of ${r.cut} sixteenths of a block, to keep the tiles down.` : ''}${r.left.length ? ` Left out, as they have a shape of their own: ${r.left.slice(0, 6).join(', ')}${r.left.length > 6 ? ` and ${r.left.length - 6} more` : ''}.` : ''}`;
