// Turns a 3D model into a piece of your own (DETAIL-PLAN.md, section 39; ownpieces.js): an .obj (with its .mtl for the colours), an .stl or a MagicaVoxel .vox.
// Its longest side is made as many blocks long as asked, and it is cut from white concrete dyed in its own colours, in sixteenths of a block, or in larger
// steps where that would take too many tiles. Its front is the side it has towards +z (an .stl and a .vox stand on z, and face -y).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { packPiece, OWN_WIDE, OWN_HIGH, OWN_TILES } from './ownpieces.js';
import { boxesOf, DETAIL_BLOCKS } from './detail.js';

const { abs, floor, ceil, max, min, round, hypot } = Math, bad = m => new Error(m);
export const MODEL_FILES = /\.(obj|stl|vox)$/i, MODEL_LONGEST = 24, CORNERS = 400000;
const PLAIN = 'd8d8d4', WHITE = DETAIL_BLOCKS.white.color;
const channel = (c, i) => parseInt(c.substr(2 * i, 2), 16), hex = a => a.map(n => max(0, min(255, round(n))).toString(16).padStart(2, '0')).join('');
// the ink for a colour: concrete dyed so that it comes out as that
const inkFor = c => `etfuturum:concrete|0|${[0, 1, 2].reduce((n, i) => n * 256 + min(255, round(channel(c, i) * 255 / channel(WHITE, i))), 0)}`;

// ---------------------------------------------------------------- the files, as triangles { a: corners x y z x y z x y z ..., of: which colour each has, colours }
const textOf = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode(...u8.subarray(i, i + 8192)); return s; };
// the colours of a .mtl: name -> 'rrggbb'
export function readColours(text) {
  const out = {}; let name = null;
  for (const line of String(text || '').split(/\r?\n/)) { const p = line.trim().split(/\s+/); if (p[0] === 'newmtl') name = p.slice(1).join(' '); else if (p[0] === 'Kd' && name != null && p.length >= 4 && p.slice(1, 4).every(n => isFinite(n))) out[name] = hex(p.slice(1, 4).map(n => 255 * n)); }
  return out;
}
function readObj(text, mtl) {
  const v = [], paint = [], a = [], of = [], known = readColours(mtl), names = ['']; let now = 0;
  for (const line of text.split(/\r?\n/)) {
    const p = line.trim().split(/\s+/);
    if (p[0] === 'v') { v.push([+p[1], +p[2], +p[3]]); paint.push(p.length >= 7 ? hex([4, 5, 6].map(i => 255 * p[i])) : null); }
    else if (p[0] === 'usemtl') { const n = p.slice(1).join(' '); now = names.indexOf(n); if (now < 0) now = names.push(n) - 1; }
    else if (p[0] === 'f') {
      const f = p.slice(1).map(q => { const i = parseInt(q); return i < 0 ? v.length + i : i - 1; });
      if (f.some(i => !v[i])) throw bad('That model has a side with a corner missing.');
      for (let i = 2; i < f.length; i++) { a.push(...v[f[0]], ...v[f[i - 1]], ...v[f[i]]); if (paint[f[0]]) { const c = 'v ' + paint[f[0]]; let k = names.indexOf(c); if (k < 0) k = names.push(c) - 1; of.push(k); } else of.push(now); }
      if (a.length > 9 * CORNERS) throw bad(`That model is too fine: it can have ${CORNERS} triangles.`);
    }
  }
  return { a, of, colours: names.map(n => n.startsWith('v ') ? n.slice(2) : known[n] || PLAIN) };
}
function readStl(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = u8.length >= 84 ? v.getUint32(80, true) : -1, a = [], put = (x, y, z) => a.push(x, z, -y);   // (it stands on z)
  if (n >= 0 && u8.length === 84 + 50 * n) {
    if (n > CORNERS) throw bad(`That model is too fine: it can have ${CORNERS} triangles.`);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const o = 84 + 50 * i + 12 + 12 * c; put(v.getFloat32(o, true), v.getFloat32(o + 4, true), v.getFloat32(o + 8, true)); }
  } else for (const m of textOf(u8).matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)) put(+m[1], +m[2], +m[3]);
  return { a, of: Array(floor(a.length / 9)).fill(0), colours: [PLAIN] };
}

// ---------------------------------------------------------------- as cubes: { n: [x, y, z], v: a colour from 1 for each, x first, then z, then y, colours }
// The triangles in cubes, the longest side `long` of them: every one a side goes through, and what is inside, as seen along two of the three axes at least
function cubesOf({ a, of, colours }, long) {
  if (a.length < 9 || a.some(n => !isFinite(n))) throw bad('There is no shape in that model.');
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < a.length; i++) { const k = i % 3; if (a[i] < lo[k]) lo[k] = a[i]; if (a[i] > hi[k]) hi[k] = a[i]; }
  const size = hi.map((q, i) => q - lo[i]), scale = long / max(...size); if (!(max(...size) > 0) || !isFinite(scale)) throw bad('There is no shape in that model.');
  const n = size.map(q => max(1, min(long, ceil(q * scale - 1e-6)))), [X, Y, Z] = n, at = [0, 1, 2].map(i => (n[i] - size[i] * scale) / 2), p = Float64Array.from(a, (q, i) => (q - lo[i % 3]) * scale + at[i % 3]);
  const v = new Uint16Array(X * Y * Z), step = [1, X * Z, X], votes = new Uint8Array(v.length), faces = new Uint8Array(v.length);
  for (let t = 0; t < of.length; t++) {
    // its surface: points no more than half a cube apart, its edges drawn in a little (one on the line between cubes is in neither); and which way it faces
    const c3 = [0, 1, 2].map(i => (p[9 * t + i] + p[9 * t + 3 + i] + p[9 * t + 6 + i]) / 3), [q, r, s] = [0, 3, 6].map(i => { const u = p.subarray(9 * t + i, 9 * t + i + 3), g = min(0.5, 0.02 / max(1e-9, hypot(c3[0] - u[0], c3[1] - u[1], c3[2] - u[2]))); return [0, 1, 2].map(k => u[k] + (c3[k] - u[k]) * g); });
    const a1 = [0, 1, 2].map(k => r[k] - q[k]), a2 = [0, 1, 2].map(k => s[k] - q[k]), nn = [0, 1, 2].map(k => abs(a1[(k + 1) % 3] * a2[(k + 2) % 3] - a1[(k + 2) % 3] * a2[(k + 1) % 3])), way = 1 << nn.indexOf(max(...nn)), m = max(1, ceil(2 * max(hypot(r[0] - q[0], r[1] - q[1], r[2] - q[2]), hypot(s[0] - q[0], s[1] - q[1], s[2] - q[2]), hypot(s[0] - r[0], s[1] - r[1], s[2] - r[2]))));
    for (let i = 0; i <= m; i++) for (let j = 0; i + j <= m; j++) { let o = 0; for (let k = 0; k < 3; k++) o += step[k] * max(0, min(n[k] - 1, floor(q[k] + (r[k] - q[k]) * i / m + (s[k] - q[k]) * j / m))); v[o] = of[t] + 1; faces[o] |= way; }
  }
  for (let w = 0; w < 3; w++) {
    // along this axis: each line of cubes is turned inside out from where it meets a side
    const [e, f] = [0, 1, 2].filter(k => k !== w), flip = new Uint8Array(v.length);
    for (let t = 0; t < of.length; t++) {
      const [q, r, s] = [0, 3, 6].map(i => p.subarray(9 * t + i, 9 * t + i + 3)), area = (r[e] - q[e]) * (s[f] - q[f]) - (r[f] - q[f]) * (s[e] - q[e]); if (abs(area) < 1e-12) continue;
      const from = k => max(0, floor(min(q[k], r[k], s[k]) - 0.5)), to = k => min(n[k] - 1, ceil(max(q[k], r[k], s[k])));
      for (let i = from(e); i <= to(e); i++) for (let j = from(f); j <= to(f); j++) {
        const x = i + 0.5 + 1.1e-4, y = j + 0.5 + 0.7e-4, b = ((x - q[e]) * (s[f] - q[f]) - (y - q[f]) * (s[e] - q[e])) / area, c = ((r[e] - q[e]) * (y - q[f]) - (r[f] - q[f]) * (x - q[e])) / area; if (b < 0 || c < 0 || b + c > 1) continue;
        const h = max(0, ceil(q[w] + b * (r[w] - q[w]) + c * (s[w] - q[w]) - 0.5)); if (h < n[w]) flip[i * step[e] + j * step[f] + h * step[w]] ^= 1;
      }
    }
    for (let i = 0; i < n[e]; i++) for (let j = 0; j < n[f]; j++) { let on = 0; for (let h = 0, o = i * step[e] + j * step[f]; h < n[w]; h++, o += step[w]) { on ^= flip[o]; votes[o] += on; } }
  }
  // what is inside, in the colour of the side it is at; and of the sides themselves only what is thinner than a cube (nothing inside before or behind
  // it), so nothing swells; that, up to what is inside
  const out = new Uint16Array(v.length), near = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], thin = new Uint8Array(v.length);
  const cell = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z ? -1 : x + X * (z + Z * y), inside = o => o >= 0 && votes[o] > 1;
  const each = f => { for (let y = 0, o = 0; y < Y; y++) for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++, o++) if (v[o] || votes[o] > 1) f(o, x, y, z); };
  const beside = (x, y, z, f) => { for (const [i, j, k] of near) { const o = cell(x + i, y + j, z + k), q = o >= 0 && f(o); if (q) return q; } return 0; };
  each((o, x, y, z) => {
    if (inside(o)) { out[o] = v[o] || beside(x, y, z, q => v[q]) || 65535; return; }
    for (let w = 0; w < 3 && !thin[o]; w++) if (faces[o] >> w & 1) { let clear = 1; for (const h of [-1, 1]) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const d = [i, j]; d.splice(w, 0, h); if (inside(cell(x + d[0], y + d[1], z + d[2]))) clear = 0; } thin[o] = clear; }
    if (thin[o]) out[o] = v[o];
  });
  each((o, x, y, z) => { if (!out[o] && beside(x, y, z, inside) && beside(x, y, z, q => thin[q])) out[o] = v[o]; });
  return { n, v: out, colours };
}
function readVox(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), tag = i => String.fromCharCode(...u8.subarray(i, i + 4)); let size = null, points = null, colours = null;
  if (u8.length < 20 || tag(0) !== 'VOX ') throw bad('That file is not a 3D model that can be read.');
  for (let i = 20; i + 12 <= u8.length;) {
    const k = tag(i), len = v.getUint32(i + 4, true), at = i + 12; if (at + len > u8.length) break;
    if (k === 'SIZE' && !size) size = [0, 4, 8].map(o => v.getUint32(at + o, true));
    if (k === 'XYZI' && !points) points = u8.subarray(at + 4, at + 4 + 4 * v.getUint32(at, true));
    if (k === 'RGBA') colours = Array.from({ length: 256 }, (_, j) => hex([0, 1, 2].map(o => u8[at + 4 * j + o])));
    i = at + len;
  }
  if (!size || !points?.length || size.some(q => q < 1 || q > 256)) throw bad('There is no shape in that model.');
  const [X, Z, Y] = size, out = new Uint16Array(X * Y * Z);
  for (let i = 0; i + 3 < points.length; i += 4) if (points[i] < X && points[i + 1] < Z && points[i + 2] < Y) out[points[i] + X * (Z - 1 - points[i + 1] + Z * points[i + 2])] = points[i + 3] || 1;
  // (with no colours of its own: greys)
  return { n: [X, Y, Z], v: out, colours: colours || Array.from({ length: 256 }, (_, j) => hex([80 + j * 0.6, 80 + j * 0.6, 80 + j * 0.6])) };
}
// the same cubes on a grid whose longest side is `long`
function resized({ n, v, colours }, long) {
  const k = long / max(...n), m = n.map(q => max(1, round(q * k))), out = new Uint16Array(m[0] * m[1] * m[2]), to = m.map((q, i) => Array.from({ length: q }, (_, j) => min(n[i] - 1, floor((j + 0.5) * n[i] / q))));
  for (let y = 0, o = 0; y < m[1]; y++) for (let z = 0; z < m[2]; z++) for (let x = 0; x < m[0]; x++, o++) out[o] = v[to[0][x] + n[0] * (to[2][z] + n[2] * to[1][y])];
  return { n: m, v: out, colours };
}

// ---------------------------------------------------------------- as a piece
// cubes cut/16 of a block wide, as { size, kinds, cells, inks, tiles } or null where that takes more than `most` tiles
function pieceOf({ n, v, colours }, cut, most) {
  const [X, Y, Z] = n, C = 16 / cut, size = [ceil(X / C), ceil(Y / C), ceil(Z / C)], [w, h, l] = size, ox = floor((w * C - X) / 2), oz = floor((l * C - Z) / 2), inks = [], ink = new Map(), kinds = [], seen = new Map(), cells = new Uint16Array(w * h * l); let tiles = 0, all = 0;
  const at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z ? 0 : v[x + X * (z + Z * y)];
  for (let b = 0; b < h; b++) for (let c = 0; c < l; c++) for (let a = 0; a < w; a++) {
    const g = new Uint16Array(C * C * C), tally = new Map(); let some = false;
    for (let j = 0, o = 0; j < C; j++) for (let k = 0; k < C; k++) for (let i = 0; i < C; i++, o++) {
      const x = a * C + i - ox, y = b * C + j, z = c * C + k - oz; let q = at(x, y, z); if (!q) continue;
      some = true;
      // (what doesn't show takes the commonest colour round it, so it cuts into fewer tiles)
      if (q === 65535 || at(x - 1, y, z) && at(x + 1, y, z) && at(x, y - 1, z) && at(x, y + 1, z) && at(x, y, z - 1) && at(x, y, z + 1)) q = 65535;
      else { if (!ink.has(q)) { const t = inkFor(colours[q - 1] || PLAIN); let e = inks.indexOf(t); if (e < 0) e = inks.push(t) - 1; ink.set(q, e + 1); } q = ink.get(q); tally.set(q, (tally.get(q) || 0) + 1); }
      g[o] = q;
    }
    if (!some) continue;
    if (!inks.length) inks.push(inkFor(PLAIN));
    const best = [...tally].reduce((q, e) => e[1] > q[1] || e[1] === q[1] && e[0] < q[0] ? e : q, [1, 0])[0]; for (let o = 0; o < g.length; o++) if (g[o] === 65535) g[o] = best;
    const text = String.fromCharCode(...g);
    if (!seen.has(text)) {
      const boxes = boxesOf((x, y, z) => g[floor(x / cut) + C * (floor(z / cut) + C * floor(y / cut))]); tiles += boxes.length; if (tiles > most) return null;
      seen.set(text, kinds.push(boxes.map(({ box, block }) => [box, block - 1])));
    }
    cells[a + w * (c + l * b)] = seen.get(text); all += kinds[seen.get(text) - 1].length;
  }
  return { size, kinds, cells, inks, tiles: all };
}
// near colours made one, so a painted model keeps to `most` of them
function fewer(colours, used, most) {
  const list = [...used].sort((a, b) => b[1] - a[1]).map(q => q[0]), kept = [], to = new Map(), far = (a, b) => [0, 1, 2].reduce((n, i) => n + (channel(a, i) - channel(b, i)) ** 2, 0);
  for (const limit of [300, 900, 2000, 4500, 1e6]) { kept.length = 0; for (const k of list) { const c = colours[k - 1] || PLAIN, o = kept.find(q => far(colours[q - 1] || PLAIN, c) < limit); if (o == null) kept.push(k); to.set(k, o ?? k); } if (kept.length <= most) break; }
  return to;
}

// The file (bytes) as a piece `blocks` blocks along its longest side: { piece, tiles, size, left, cut: how many sixteenths its steps are }; mtl: the text of an .obj's .mtl
export function readModel(bytes, file, blocks, mtl) {
  const kind = (MODEL_FILES.exec(file) || [])[1]?.toLowerCase(); if (!kind) throw bad('That file is not a 3D model that can be read.');
  blocks = max(1, min(MODEL_LONGEST, round(+blocks || 4)));
  const raw = kind === 'vox' ? readVox(bytes) : kind === 'stl' ? readStl(bytes) : readObj(textOf(bytes), mtl);
  for (const cut of [1, 2, 4]) {
    const long = blocks * 16 / cut; if (long > 256) continue;
    const c = kind === 'vox' ? resized(raw, long) : cubesOf(raw, long), used = new Map(); for (const q of c.v) if (q && q !== 65535) used.set(q, (used.get(q) || 0) + 1);
    const to = fewer(c.colours, used, 24); for (let i = 0; i < c.v.length; i++) if (c.v[i] && c.v[i] !== 65535) c.v[i] = to.get(c.v[i]);
    const p = pieceOf(c, cut, OWN_TILES); if (!p) continue;
    const [w, h, l] = p.size; if (w > OWN_WIDE || l > OWN_WIDE || h > OWN_HIGH) throw bad('That model is too large.');
    return { piece: packPiece(file.replace(/\.[^.]*$/, ''), p.size, p.inks, p.kinds, p.cells), tiles: p.tiles, size: `${w} × ${l} blocks and ${h} high`, left: [], cut };
  }
  throw bad('That model is too fine to make of tiles at that size. Try a smaller one.');
}
