// .schematic writer (MCEdit Alpha format), gzip via the browser's CompressionStream. One file works in both
// Schematica and GTNH's WorldEdit (worldedit-gtnh): block ids in the file are local (1..255) and both mods map
// them to this world's blocks by name, Schematica through SchematicaMapping and WorldEdit through BlockMapping
// (same layout: name -> short). Tile entities (ArchitectureCraft shapes) are pasted by both. WEOffset makes
// //paste put the north-west corner of the main floor in place of the block under the player's feet.

import { GLOW_OF } from './shapes.js';

export const SQUARE_SE = 113;               // ArchitectureCraft "Square (Glow)" shape id
export const GLOW_BLOCK = 'ArchitectureCraft:shapeSE';
export const SHAPE_BLOCK = 'ArchitectureCraft:shape';

// ArchitectureCraft blocks keep their look in a tile entity: shape id, the block it is cut from, and
// its orientation. Glowing blocks are the glowing block with the glowing version of the shape.
const isAC = p => p.glow || p.shape != null;
const blockName = p => p.glow ? GLOW_BLOCK : p.shape != null ? SHAPE_BLOCK : p.id;
function shapeTag(p) {
  const shape = p.shape == null ? SQUARE_SE : p.glow ? GLOW_OF[p.shape] : p.shape;
  const t = { Shape: ['int', shape], BaseName: ['string', p.id], BaseData: ['int', p.meta | 0] };
  if (p.shape != null) { t.side = ['byte', p.side | 0]; t.turn = ['byte', p.turn | 0]; }
  return t;
}

class W {
  constructor() { this.buf = new Uint8Array(1 << 16); this.n = 0; }
  need(k) { if (this.n + k > this.buf.length) { let m = this.buf.length * 2; while (m < this.n + k) m *= 2; const b = new Uint8Array(m); b.set(this.buf.subarray(0, this.n)); this.buf = b; } }
  u8(v) { this.need(1); this.buf[this.n++] = v & 255; }
  i16(v) { this.need(2); this.buf[this.n++] = (v >> 8) & 255; this.buf[this.n++] = v & 255; }
  i32(v) { this.need(4); for (let s = 24; s >= 0; s -= 8) this.buf[this.n++] = (v >> s) & 255; }
  str(s) { const b = new TextEncoder().encode(s); this.i16(b.length); this.bytes(b); }
  bytes(b) { this.need(b.length); this.buf.set(b, this.n); this.n += b.length; }
  out() { return this.buf.slice(0, this.n); }
}

// tiny typed NBT model: ['byte'|'short'|'int'|'string'|'bytes'|'list'|'compound', value]
const TAG = { byte: 1, short: 2, int: 3, bytes: 7, string: 8, list: 9, compound: 10 };
function payload(w, t, v) {
  switch (t) {
    case 'byte': w.u8(v); break;
    case 'short': w.i16(v); break;
    case 'int': w.i32(v); break;
    case 'string': w.str(v); break;
    case 'bytes': w.i32(v.length); w.bytes(v); break;
    case 'list': { const [et, items] = v; w.u8(items.length ? TAG[et] : 0); w.i32(items.length); for (const it of items) payload(w, et, it); break; }
    case 'compound': for (const [k, [tt, vv]] of Object.entries(v)) { w.u8(TAG[tt]); w.str(k); payload(w, tt, vv); } w.u8(0); break;
  }
}
export function nbtBytes(rootName, compound) {
  const w = new W();
  w.u8(10); w.str(rootName); payload(w, 'compound', compound);
  return w.out();
}

export async function gzip(bytes) {
  const cs = new CompressionStream('gzip');
  const s = new Blob([bytes]).stream().pipeThrough(cs);
  return new Uint8Array(await new Response(s).arrayBuffer());
}

// model: {W, L, H, vox (x + W*(z + L*y)), pal: [null, {id, meta, glow}]}
export function schematicNBT(model) {
  const { W, L, H, vox, pal } = model;
  const names = [...new Set(pal.slice(1).map(blockName))].sort();
  if (names.length > 255) throw new Error('More than 255 different block ids: Alpha schematics cannot hold that many.');
  const local = new Map(names.map((n, i) => [n, i + 1]));
  const blockOf = pal.map(p => p ? local.get(blockName(p)) : 0);
  const dataOf = pal.map(p => p ? (isAC(p) ? 0 : p.meta & 15) : 0);
  const N = W * L * H;
  const blocks = new Uint8Array(N), data = new Uint8Array(N);
  const tes = [];
  for (let i = 0; i < N; i++) {
    const v = vox[i];
    if (!v) continue;
    blocks[i] = blockOf[v]; data[i] = dataOf[v];
    const p = pal[v];
    if (isAC(p)) {
      const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0;
      tes.push({ x: ['int', x], y: ['int', y], z: ['int', z], id: ['string', 'gcewing.shape'], ...shapeTag(p) });
    }
  }
  const mapping = {};
  for (const [n, i] of local) mapping[n] = ['short', i];
  return nbtBytes('Schematic', {
    Width: ['short', W], Height: ['short', H], Length: ['short', L],
    Materials: ['string', 'Alpha'],
    Blocks: ['bytes', blocks], Data: ['bytes', data],
    Entities: ['list', ['compound', []]],
    TileEntities: ['list', ['compound', tes]],
    SchematicaMapping: ['compound', mapping],
    BlockMapping: ['compound', mapping],
    // WorldEdit: origin = -WEOffset, and //paste puts the origin at the player. Layer floorY is the main floor.
    WEOffsetX: ['int', 0], WEOffsetY: ['int', -((model.floorY | 0) + 1)], WEOffsetZ: ['int', 0],
  });
}

export function setblockCommands(model, ox, oy, oz) {
  const { W, L, H, vox, pal } = model;
  const out = [];
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = vox[x + W * (z + L * y)];
    if (!v) continue;
    const p = pal[v];
    if (isAC(p)) {
      const t = shapeTag(p);
      const tag = Object.entries(t).map(([k, [ty, v]]) => `${k}:${ty === 'string' ? `"${v}"` : ty === 'byte' ? `${v}b` : v}`).join(',');
      out.push(`setblock ${ox + x} ${oy + y} ${oz + z} ${blockName(p)} 0 replace {${tag}}`);
    }
    else out.push(`setblock ${ox + x} ${oy + y} ${oz + z} ${p.id} ${p.meta | 0} replace`);
  }
  return out;
}
