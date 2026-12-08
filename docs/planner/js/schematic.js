// Schematica .schematic writer (Alpha format + SchematicaMapping), gzip via the browser's CompressionStream.

export const SQUARE_SE = 113;               // ArchitectureCraft "Square (Glow)" shape id
export const GLOW_BLOCK = 'ArchitectureCraft:shapeSE';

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
  const names = [...new Set(pal.slice(1).map(p => p.glow ? GLOW_BLOCK : p.id))].sort();
  if (names.length > 255) throw new Error('More than 255 different block ids: Alpha schematics cannot hold that many.');
  const local = new Map(names.map((n, i) => [n, i + 1]));
  const blockOf = pal.map(p => p ? local.get(p.glow ? GLOW_BLOCK : p.id) : 0);
  const dataOf = pal.map(p => p ? (p.glow ? 0 : p.meta & 15) : 0);
  const N = W * L * H;
  const blocks = new Uint8Array(N), data = new Uint8Array(N);
  const tes = [];
  for (let i = 0; i < N; i++) {
    const v = vox[i];
    if (!v) continue;
    blocks[i] = blockOf[v]; data[i] = dataOf[v];
    const p = pal[v];
    if (p.glow) {
      const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0;
      tes.push({ x: ['int', x], y: ['int', y], z: ['int', z], id: ['string', 'gcewing.shape'],
        Shape: ['int', SQUARE_SE], BaseName: ['string', p.id], BaseData: ['int', p.meta | 0] });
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
  });
}

export function setblockCommands(model, ox, oy, oz) {
  const { W, L, H, vox, pal } = model;
  const out = [];
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = vox[x + W * (z + L * y)];
    if (!v) continue;
    const p = pal[v];
    if (p.glow) out.push(`setblock ${ox + x} ${oy + y} ${oz + z} ${GLOW_BLOCK} 0 replace {Shape:${SQUARE_SE},BaseName:"${p.id}",BaseData:${p.meta | 0}}`);
    else out.push(`setblock ${ox + x} ${oy + y} ${oz + z} ${p.id} ${p.meta | 0} replace`);
  }
  return out;
}
