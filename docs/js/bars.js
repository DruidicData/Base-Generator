// Slanted bars, trusses and joints out of ArchitectureCraft's 45 degree shapes, smooth from end to end, that run cornerwise across the plan. Every side of
// such a bar is a plane through block corners (x, z or y the same all along, or x - z, x - y or y - z), and the slope and hip blocks fill exactly what those
// planes leave of a block. So a bar may stand up, lie level along the diagonal, or rise one block for each block it goes along and across; no other
// angles are smooth. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { cornerShape, solidAt } from './shapes.js';

const { abs, ceil, floor, max, min } = Math, E = 1e-6;
const key = (x, y, z) => x + 512 + 1024 * (z + 512 + 1024 * (y + 512));
// Whether a bar holds a point, in blocks. at: its start [x, y, z], where blocks meet; way: 'up', 'out' (up, and on along x and z), 'in' (up, and back along
// both) or 'level' (out along both); len: how many blocks; t: half how thick, w: half how wide (across the diagonal), ends: how much longer at each end;
// square: an upright one with its sides along the diagonals. way 'drum': a round joint, its middle line level across the diagonal: r: its radius, w: half
// its length. ink: a colour, or for a drum a function of how far from its middle line (0 to 1)
export function inBar(b, x, y, z) {
  const dx = x - b.at[0], dy = y - b.at[1], dz = z - b.at[2], t = b.t + E, over = (b.ends || 0) + E; if (abs(dx - dz) > b.w + E) return false;
  if (b.way === 'drum') { const s = abs(dx + dz), v = abs(dy); return v <= b.r + E && s <= b.r * 1.42 + E && s + v <= b.r * 1.8 + E; }
  if (b.way === 'up') return dy >= -over && dy <= b.len + over && (b.square ? abs(dx + dz) : max(abs(dx), abs(dz))) <= t;
  if (b.way === 'level') { const s = (dx + dz) / 2; return abs(dy) <= t && s >= -over && s <= b.len + over; }
  const g = b.way === 'out' ? 1 : -1, u = g * dx, v = g * dz, l = (u + v + dy) / 3; return max(u, v) - dy <= t && dy - min(u, v) <= t && l >= -over && l <= b.len + over;
}
// where a bar ends
export const barEnd = ([x, y, z], way, n) => way === 'up' ? [x, y + n, z] : way === 'level' ? [x + n, y, z + n] : way === 'out' ? [x + n, y + n, z + n] : [x - n, y + n, z - n];
// The blocks of some bars, the first on top, as bigBlocks gives them (art-grid.js; give them to it as `more`, or to `sculpt`). They are given for x and z over 0
// and stand on all four sides of the middle, o as for bigGrid; low: nothing under this layer
export function barCells(bars, { o = [0, 0, 0], low = -500 } = {}) {
  const held = new Set(), list = new Map(), cells = [], put = q => held.add(q);
  for (const b of bars) {
    const e = barEnd(b.at, b.way === 'drum' ? 'up' : b.way, b.way === 'drum' ? 0 : b.len), g = (b.way === 'drum' ? b.r * 1.5 + b.w : b.t + b.w + (b.ends || 0)) + 1, lo = b.at.map((q, c) => floor(min(q, e[c]) - g)), hi = b.at.map((q, c) => ceil(max(q, e[c]) + g)); lo[1] = max(lo[1], low);
    const d = b.at[0] - b.at[2]; for (let x = lo[0]; x <= hi[0]; x++) for (let z = max(lo[2], floor(x - d - b.w) - 1); z <= min(hi[2], ceil(x - d + b.w) + 1); z++) for (let y = lo[1]; y <= hi[1]; y++) { if (inBar(b, x, y, z)) put(key(x, y, z)); const q = key(x, y, z), l = list.get(q); if (!l) list.set(q, [x, y, z, [b]]); else if (l[3].at(-1) !== b) l[3].push(b); }
  }
  const corner = (x, y, z, c) => key(x + (c & 1), y + (c >> 1 & 1), z + (c >> 2)), bitsAt = (x, y, z) => { let r = 0; for (let c = 0; c < 8; c++) if (held.has(corner(x, y, z, c))) r |= 1 << c; return r; }, many = q => { let n = 0; for (; q; q &= q - 1) n++; return n; };
  // (where bars meet a block may be left with corners no shape has: one more is filled, for the blocks beside it too)
  for (let pass = 0; pass < 4; pass++) {
    const more = []; for (const [x, y, z] of list.values()) { const n = bitsAt(x, y, z); if (many(n) < 5 || cornerShape(n) !== undefined) continue; let c = 0; while (c < 8 && (n >> c & 1 || !cornerShape(n | 1 << c))) c++; if (c === 8) { c = 0; while (n >> c & 1) c++; } more.push(corner(x, y, z, c)); }
    if (!more.length) break; more.forEach(put);
  }
  for (const [x, y, z, near] of list.values()) {
    if (y < low) continue; const bits = bitsAt(x, y, z); if (!cornerShape(bits)) continue;
    let b = near.find(q => inBar(q, x + 0.5, y + 0.5, z + 0.5)); if (!b) { let best = -1; for (const q of near) { let n = 0; for (let c = 0; c < 8; c++) if (inBar(q, x + (c & 1), y + (c >> 1 & 1), z + (c >> 2))) n++; if (n > best) { best = n; b = q; } } }
    const ink = typeof b.ink === 'function' ? b.ink(Math.hypot(y + 0.5 - b.at[1], (x + z + 1 - b.at[0] - b.at[2]) * 0.707) / b.r) : b.ink;
    // (mirrored by its corners, so each block is again the shape its own corners ask for)
    for (const mx of [0, 1]) for (const mz of [0, 1]) { let r = 0; for (let c = 0; c < 8; c++) if (bits >> c & 1) r |= 1 << (c ^ mx ^ mz << 2); const s = cornerShape(r); cells.push({ i: mx ? o[0] / 8 - 1 - x : x, j: y, k: mz ? o[2] / 8 - 1 - z : z, ink, light: /light$|^glow$|^lamp$/.test(ink), n: 64, shape: s === 'full' ? null : s }); }
  }
  return cells;
}
// Those blocks as parts in fine detail (sixteenths, as grand-kit.js), for where a detail has to share a block with them: put them after it in the list
export const cellParts = (cells, o) => cells.map(c => { const X = c.i * 16 - o[0], Y = c.j * 16 - o[1], Z = c.k * 16 - o[2]; return { lo: [X, Y, Z], hi: [X + 16, Y + 16, Z + 16], at: (x, y, z) => !c.shape || solidAt(c.shape, (x - X) / 16 - 0.5, (y - Y) / 16 - 0.5, (z - Z) / 16 - 0.5) ? c.ink : null }; });
// One straight length of a truss: four rails, and with `braces` a zigzag (upright) or posts (slanting) between them on two sides. half: { t: half how thick a rail is, w and q: from the
// middle to the rails, across the diagonal (in blocks along x less those along z) and the other way }
export function trussBars(at, way, len, { t, w, q }, ink, braces = false) {
  const up = way === 'up', out = [], rail = (a, b, more = {}) => ({ at: [at[0] + (up ? a * q : 0) + b * w / 2, at[1] + (up ? 0 : a * q), at[2] + (up ? a * q : 0) - b * w / 2], way, len, t, w: t, ends: 1, square: up, ink, ...more });
  for (const a of [1, -1]) for (const b of [1, -1]) out.push(rail(a, b));
  if (braces) for (const b of [1, -1]) {
    const to = ([x, y, z]) => [x + b * w / 2, y, z - b * w / 2];
    if (up) for (let y = 0, on = 1; y < len; y += 2 * q, on = -on) out.push({ at: to([at[0] - on * q, at[1] + y, at[2] - on * q]), way: on > 0 ? 'out' : 'in', len: min(2 * q, len - y), t, w: t, ink });
    else for (let n = 0; n + 2 * q <= len + 1; n += 2 * q) { const a = barEnd(at, way, n); out.push({ at: to([a[0], a[1] - q, a[2]]), way: 'up', len: 2 * q, t, w: t, square: true, ink }); }
  }
  return out;
}
