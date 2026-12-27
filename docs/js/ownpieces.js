// Pieces of your own (DETAIL-PLAN.md, section 39): something built in the game, saved as a .schematic and read back (readschematic.js), that
// stands wherever a centrepiece or a monument can. It is kept in the plan (S.ownPieces) as text, in its own blocks:
//   id: from its contents; name; size: [w, h, l] in blocks; inks: its blocks, "id|meta" or "id|meta|dye";
//   tiles: each different block of it, joined by commas, its boxes 6 letters each (corner, size and ink); cells: 2 letters for each block of it, x first, then z,
//   then y: 0 for nothing, else which of those it is.
// Its front is its south side. Plain JavaScript, no browser APIs: the in-game mod runs it too.
const { abs, max, min, floor } = Math;
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.~', NUM = Object.fromEntries([...ABC].map((c, i) => [c, i]));
const two = n => ABC[n >> 6] + ABC[n & 63], num = (s, i) => NUM[s[i]] << 6 | NUM[s[i + 1]];

export const OWN_MOST = 8, OWN_WIDE = 29, OWN_HIGH = 48, OWN_TILES = 16000;
export const isOwn = name => typeof name === 'string' && name.startsWith('own-');
export const ownKeyOf = p => `own-${p.id}`;

// kinds: [[box, ink]...] of each different block; cells: for each block, 0 or which kind it is, from 1. Gives the piece as the plan keeps it.
export function packPiece(name, size, inks, kinds, cells) {
  const tiles = kinds.map(list => list.map(([q, k]) => two(q[0] << 8 | q[1] << 4 | q[2]) + two(q[3] - q[0] - 1 << 8 | q[4] - q[1] - 1 << 4 | q[5] - q[2] - 1) + two(k)).join('')).join(',');
  const p = { name: cleanName(name), size, inks, tiles, cells: Array.from(cells, two).join('') };
  return { id: hash(JSON.stringify([size, inks, tiles, p.cells])), ...p };
}
const cleanName = s => String(s || '').replace(/[^A-Za-z0-9 _.'()&+\-\u00a1-\ud7ff\uf900-\uffef]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 32) || 'My piece';
function hash(s) {
  let a = 0x811c9dc5, b = 0x1b873593;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 0x5bd1e995) ^ b >>> 13; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

// A piece ready to be looked at: { id, name, w, h, l, inks: ['@id|meta', ...], kinds: [Uint16Array(4096): 0 or an ink from 1], full: [is the whole block one ink?], cells, count }; null if the text is not one
function unpack(p) {
  const text = /^[0-9A-Za-z.~]*$/;
  if (!p || !Array.isArray(p.size) || p.size.length !== 3 || !Array.isArray(p.inks) || typeof p.tiles !== 'string' || typeof p.cells !== 'string') return null;
  const [w, h, l] = p.size, list = p.tiles.split(',');
  if (![w, h, l].every(n => Number.isInteger(n) && n > 0) || w > OWN_WIDE || l > OWN_WIDE || h > OWN_HIGH || p.cells.length !== 2 * w * h * l || !text.test(p.cells) || p.tiles.length > 7 * OWN_TILES || !p.inks.length || p.inks.length > 4095 || !p.inks.every(q => /^[^|"\\\s]+:[^|"\\]+\|\d+(\|\d+)?$/.test(q))) return null;
  const kinds = [], full = [], many = [];
  for (const s of list) {
    if (!s.length || s.length % 6 || !text.test(s)) return null;
    const a = new Uint16Array(4096);
    for (let i = 0; i < s.length; i += 6) {
      const o = num(s, i), d = num(s, i + 2), k = num(s, i + 4), [x, y, z] = [o >> 8, o >> 4 & 15, o & 15], [e, f, g] = [d >> 8, d >> 4 & 15, d & 15];
      if (k >= p.inks.length || x + e > 15 || y + f > 15 || z + g > 15) return null;
      for (let j = 0; j <= f; j++) for (let c = 0; c <= g; c++) for (let b = 0; b <= e; b++) a[x + b + 16 * (z + c) + 256 * (y + j)] = k + 1;
    }
    kinds.push(a); full.push(a.every(q => q)); many.push(s.length / 6);
  }
  const cells = new Uint16Array(w * h * l); let count = 0;
  for (let i = 0; i < cells.length; i++) { const k = cells[i] = num(p.cells, 2 * i); if (k > kinds.length) return null; if (k) count += many[k - 1]; }
  return { id: p.id, name: p.name, w, h, l, inks: p.inks.map(q => '@' + q), kinds, full, cells, count };
}
const known = new Map();
export function readPiece(p) {
  if (!p) return null;
  const from = known.get(p.id);
  if (!from || from.tiles !== p.tiles || from.cells !== p.cells || String(from.size) !== String(p.size) || String(from.inks) !== String(p.inks)) { if (known.size > 40) known.clear(); known.set(p.id, { tiles: p.tiles, cells: p.cells, size: p.size, inks: p.inks, q: unpack(p) }); }
  const q = known.get(p.id).q;
  return q && { ...q, name: p.name };
}
// the plan's own piece with this choice (own-…), or null
export const ownPiece = (cfg, name) => isOwn(name) ? readPiece((cfg.ownPieces || []).find(p => ownKeyOf(p) === name)) : null;

// the plan's pieces as they should be: those that can be read, each once. Changes S (themes.js, adoptSettings)
export function tidyPieces(S) {
  const seen = new Set();
  S.ownPieces = (Array.isArray(S.ownPieces) ? S.ownPieces : []).filter(p => p && typeof p.id === 'string' && /^\w{4,16}$/.test(p.id) && !seen.has(p.id) && seen.add(p.id) && readPiece(p)).slice(0, OWN_MOST)
    .map(({ id, name, size, inks, tiles, cells }) => ({ id, name: cleanName(name), size, inks, tiles, cells }));
  const gone = v => isOwn(v) && !S.ownPieces.some(p => ownKeyOf(p) === v);
  for (const k of OWN_CHOICES) if (gone(S[k])) S[k] = 'off';
  if (S.roomOverrides && Object.values(S.roomOverrides).some(o => o && gone(o.piece))) S.roomOverrides = Object.fromEntries(Object.entries(S.roomOverrides).map(([k, o]) => { if (!o || !gone(o.piece)) return [k, o]; const { piece, ...rest } = o; return [k, rest]; }));
}
// Puts a piece in the plan (one with the same name takes its place, wherever it was chosen), or takes one out. Changes S; add gives what was wrong, or ''
export function addPiece(S, p) {
  const list = S.ownPieces || [], old = list.findIndex(q => q.id === p.id || q.name === p.name);
  if (old < 0 && list.length >= OWN_MOST) return `A plan holds ${OWN_MOST} pieces of your own. Remove one first.`;
  const was = old >= 0 && ownKeyOf(list[old]), now = ownKeyOf(p);
  S.ownPieces = old < 0 ? [...list, p] : list.map((q, i) => i === old ? p : q);
  if (was && was !== now) {
    for (const k of OWN_CHOICES) if (S[k] === was) S[k] = now;
    S.roomOverrides = Object.fromEntries(Object.entries(S.roomOverrides || {}).map(([k, o]) => [k, o?.piece === was ? { ...o, piece: now } : o]));
  }
  return '';
}
export function dropPiece(S, id) { S.ownPieces = (S.ownPieces || []).filter(p => p.id !== id); tidyPieces(S); }
// their choices, as PIECE_OPTIONS has the planner's, and the settings that have them
export const OWN_CHOICES = ['centerpiece', 'monument'];
export const ownOptions = S => (S?.ownPieces || []).map(p => [ownKeyOf(p), `Your own: ${p.name}`]);

// ---------------------------------------------------------------- standing somewhere
// what is at a sixteenth of the piece: '@id|meta', or null
export function pieceAt(q, x, y, z) {
  const a = x >> 4, b = y >> 4, c = z >> 4;
  if (a < 0 || b < 0 || c < 0 || a >= q.w || b >= q.h || c >= q.l) return null;
  const k = q.cells[a + q.w * (c + q.l * b)], v = k && q.kinds[k - 1][(x & 15) + 16 * (z & 15) + 256 * (y & 15)];
  return v ? q.inks[v - 1] : null;
}
// The piece, `times` as large, in the middle of a place a by b blocks, its front to side s ('N', 'S', 'E' or 'W'), mirrored where hand is -1:
// at(x, y, z) in sixteenths of the place, from its north-west corner
export const standing = (q, a, b, s, hand, times = 1) => (x, y, z) => {
  const X = x + 0.5 - 8 * a, Z = z + 0.5 - 8 * b, [u, d] = s === 'S' ? [X, Z] : s === 'N' ? [-X, -Z] : s === 'E' ? [-Z, X] : [Z, -X];
  return pieceAt(q, floor(hand * u / times + 8 * q.w), floor(y / times), floor(d / times + 8 * q.l));
};
// how wide and long it stands with its front to that side
export const across = (q, s) => s === 'E' || s === 'W' ? [q.l, q.w] : [q.w, q.l];

// As a monument on a base w blocks across: the grid monuments.js builds from ({ n, rows, cut, C, at, kind }), and whole(x, y, z), the ink of a block that is one all through
export const ownTimes = (q, w) => max(1, min(floor(w / max(q.w, q.l)), floor(1.6 * w / q.h)));
export function ownSculpture(q, n) {
  const f = ownTimes(q, n), at = standing(q, n, n, 'S', 1, f), rows = q.h * f;
  // the blocks of the piece that a block of the sculpture reaches, one sixteenth more on each side
  const x0 = 8 * n - 8 * q.w * f, z0 = 8 * n - 8 * q.l * f, span = (v, from, far) => [max(0, floor((16 * v - from - 1) / 16 / f)), min(far - 1, floor((16 * v - from + 16) / 16 / f)), 16 * v - from - 1 < 0 || 16 * v - from + 16 >= 16 * far * f];
  const kind = (x, y, z) => {
    const [a, b, o] = span(x, x0, q.w), [c, d, e] = span(z, z0, q.l), [g, h, i] = span(y, 0, q.h); let some = false, all = !(o || e || i);
    for (let j = g; j <= h; j++) for (let l = c; l <= d; l++) for (let k = a; k <= b; k++) { const v = q.cells[k + q.w * (l + q.l * j)]; if (v) some = true; if (!v || !q.full[v - 1]) all = false; }
    if (all) return 2;
    if (!some) return 0;
    for (let j = 0; j < 4096; j++) if (at(16 * x + (j & 15), 16 * y + (j >> 8), 16 * z + (j >> 4 & 15))) return 1;
    return 0;
  };
  const whole = (x, y, z) => { const v = at(16 * x, 16 * y, 16 * z); if (!v) return null; for (let j = 1; j < 4096; j++) if (at(16 * x + (j & 15), 16 * y + (j >> 8), 16 * z + (j >> 4 & 15)) !== v) return null; return v; };
  return { n, rows, cut: 1, C: 16, at, kind, whole };
}

// ---------------------------------------------------------------- its picture
// w by h pixels, 'rrggbb' or '', seen from the south-east above; color(ink): its block's colour
const drawn = new Map();
export function piecePicture(p, color, w = 60, h = 40) {
  const key = `${p.id}|${w}`;
  if (drawn.has(key)) return drawn.get(key);
  const q = readPiece(p), out = Array(w * h).fill(''); if (!q) return out;
  // (looking along (-1, -0.8, -1.5): right is (1.5, 0, -1), up is square to both)
  const D = [-1, -0.75, -1.6], len = Math.hypot(...D), d = D.map(v => v / len), rl = Math.hypot(d[0], d[2]), r = [-d[2] / rl, 0, d[0] / rl], up = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
  const S = [16 * q.w, 16 * q.h, 16 * q.l], mid = S.map(v => v / 2), half = v => S.reduce((n, s, i) => n + s * abs(v[i]) / 2, 0), step = max(2 * half(r) / (w - 3), 2 * half(up) / (h - 3)), far = half(d) + 2;
  const shade = (c, k) => [0, 2, 4].map(i => min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join(''), light = [0.78, 1.12, 0.95];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = (i - (w - 1) / 2) * step, b = ((h - 1) / 2 - j) * step, o = [0, 1, 2].map(n => mid[n] + r[n] * a + up[n] * b - d[n] * far);
    // to the box, then sixteenth by sixteenth (block by block where there is nothing)
    let t = 0, end = 2 * far, ax = 1;
    for (let n = 0; n < 3; n++) { const t0 = (S[n] - o[n]) / d[n], t1 = (0 - o[n]) / d[n]; if (t0 > t) { t = t0; ax = n; } end = min(end, t1); }
    while (t < end) {
      const v = [0, 1, 2].map(n => min(S[n] - 1, max(0, floor(o[n] + d[n] * (t + 1e-4))))), c = v.map(n => n >> 4), empty = !q.cells[c[0] + q.w * (c[2] + q.l * c[1])], ink = empty ? null : pieceAt(q, ...v);
      if (ink) { out[i + w * j] = shade(color(ink), light[ax]); break; }
      let next = Infinity; for (let n = 0; n < 3; n++) { const edge = empty ? 16 * c[n] : v[n], q1 = (edge - o[n]) / d[n]; if (q1 < next) { next = q1; ax = n; } }
      t = max(next, t + 1e-3);
    }
  }
  if (drawn.size > 40) drawn.clear();
  drawn.set(key, out);
  return out;
}
