// How busy each block texture is (docs/js/colour.js tileContrast), for every tile of docs/textures.png: the page
// works it out from the atlas it draws with; the core has no images, so build.mjs gives it this table instead.
// The PNG is decoded here with Node's zlib (8-bit RGBA, not interlaced: the format tools/ writes the atlas in).
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { tileContrast } from '../../docs/js/colour.js';

export function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let p = 8, w = 0, h = 0, depth = 0, type = 0, inter = 0;
  const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), kind = buf.toString('latin1', p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (kind === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9]; inter = data[12]; }
    else if (kind === 'IDAT') idat.push(data);
    else if (kind === 'IEND') break;
    p += 12 + len;
  }
  if (depth !== 8 || type !== 6 || inter) throw new Error(`textures.png: expected 8-bit RGBA, not interlaced (depth ${depth}, type ${type})`);
  const raw = inflateSync(Buffer.concat(idat)), bpp = 4, stride = w * bpp, px = new Uint8Array(w * h * bpp);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, o = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[o + x - bpp] : 0, b = y ? px[o - stride + x] : 0, c = y && x >= bpp ? px[o - stride + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const q = a + b - c, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[o + x] = v & 255;
    }
  }
  return { w, h, px };
}

// the contrast of every tile, in tile order (the catalogue's `tile` numbers), for tiles tiles in all
export function contrastTable(pngPath, tiles) {
  const { w, px } = decodePng(readFileSync(pngPath)), cols = w / 16;
  return Array.from({ length: tiles }, (_, t) => tileContrast(px, w, cols, t));
}
