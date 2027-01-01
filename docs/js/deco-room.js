// The Art Deco control room of a factory: marble panels of dials along its outer wall, a horseshoe desk before them, a stepped cornice round a ceiling
// of light and an inlaid floor. Sculpted with fine detail (grand-kit.js, art-grid.js), and of blocks and slopes without.
// Its frame: u along the room, v from its outer wall in. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, bar, block, circle, drum, hoop, lathe, limb, mirrored } from './grand-kit.js';
import { bigGrid } from './art-grid.js';
import { shapesAlong } from './shapes.js';

const { abs, atan2, cos, floor, hypot, max, min, round, sin, PI } = Math;
// (a piece K blocks deep, the other way round where the outer wall is at the far side)
const turned = (parts, K, dir) => dir > 0 ? parts : parts.map(q => mirrored(K * 8, [q])[1]);

// the desk: n blocks along (its middle at x = 0), 4 deep, open to the back: a closed fluted front, lamps and dials on its slope, a gold edge
const desk = (n, dir, metal) => bigGrid(`decodesk|${n}|${dir}|${metal}`, () => {
  const A = n * 8 - 3, B = 60, Z = 62, W = 24;
  const body = { lo: [-A, 0, 0], hi: [A, 27, Z], at: (x, y, z) => {
    const v = Z - z, r = hypot(x, v), e = hypot(x / A, v / B); if (e > 1 || e < 0.05) return null;
    const d = r / e - r, g = atan2(x * B / A, v) * (A + B) / 2; if (d > W) return null;
    if (y < 3) return d > 4 && d < W - 6 ? 'dark' : null;
    const top = d < 5 ? 25 : 20 - (d - 5) * 0.34; if (y > top) return null;
    if (d < 5) return y > 23 || y < 5 ? metal : d < 2 ? y > 12 && y < 14 ? metal : abs(g % 8) < 2 ? null : 'pale' : d > 3.6 && y > 20 ? abs(g % 12) < 4 ? 'whitelight' : 'dark' : 'pale';
    if (d > W - 4 && y < top - 4) return null;
    if (y < top - 1.3) return d > W - 2 ? metal : 'brown';
    if (d > W - 2.5 || d < 6.5) return metal;
    const k = floor(g / 4 + 400), row = floor((d - 7) / 3.6), here = abs(g / 4 + 400 - k - 0.5) < 0.3 && (d - 7) / 3.6 - row < 0.62;
    return here && k % 6 > 0 ? ['greenlight', 'pale', 'amberlight', 'pale', 'redlight', 'greenlight', 'pale'][(k * 3 + row * 2) % 7] : 'dark'; } };
  // a chair in the open side
  const chair = [lathe(0, 52, [[0, 6], [1.5, 6], [2, 1.4], [8, 1.4], [9, 5]], metal), block(-6, 6, 9, 12, 46, 58, 'red'), limb([[-5, 11, 59, 1.6], [-5, 24, 61, 1.6]], 'red'), limb([[5, 11, 59, 1.6], [5, 24, 61, 1.6]], 'red'), block(-5, 5, 13, 25, 58.5, 61.5, 'red'), ...[-7, 7].map(x => bar([x, 15, 49], [x, 15, 58], 1, metal))];
  return turned([body, ...chair], 4, dir);
}, { cut: 1, o: [n % 2 ? 8 : 0, 0, 0] });

// a bay of the instrument wall: 2 blocks along, h high, its back at z = 0. k: what is on it
const dial = (x, y, r, z, g, metal) => [hoop([x, y, z], [0, 0, 1], r, 1.4, 2, metal), drum([x, y, z - 0.8], [0, 0, 1], r, 1.2, 'pale'), ...circle(8, a => a > PI * 1.2 && a < PI * 1.8 ? [] : [block(x + cos(a) * r * 0.72 - 0.5, x + cos(a) * r * 0.72 + 0.5, y + sin(a) * r * 0.72 - 0.5, y + sin(a) * r * 0.72 + 0.5, z, z + 1.6, 'dark')]), bar([x, y, z + 1.6], [x + cos(g) * r * 0.66, y + sin(g) * r * 0.66, z + 1.6], 0.75, 'red')];
const bay = (h, k, dir, metal) => bigGrid(`decobay|${h}|${k}|${dir}|${metal}`, () => {
  const H = h * 16 - 2, face = 7, at = H - 22;
  return turned([
    // fluted pilasters, a stepped head with a fan of gold, and a black foot
    ...[-1, 1].flatMap(s => [block(min(s * 12.5, s * 16), max(s * 12.5, s * 16), 5, H - 8, 0, 9, (x, y, z) => z > 8 && floor(abs(x)) % 2 ? null : metal)]),
    block(-16, 16, 0, 5, 0, 10, 'dark'), block(-16, 16, H - 8, H - 5, 0, 10, metal), block(-12, 12, H - 5, H - 2, 0, 8, 'pale'), block(-8, 8, H - 2, H, 0, 7, metal),
    ...[-2, -1, 0, 1, 2].map(i => bar([0, at + 3, face + 0.6], [i * 4.6, H - 9 - abs(i) * 1.2, face + 0.6], 0.7, metal)), ball(0, at + 3, face, 2.4, 2.4, 2, 'amberlight'),
    ...(k % 2 ? dial(0, at - 9, 8, face + 0.9, 0.9 + k, metal) : [-5.8, 5.8].flatMap((x, i) => dial(x, at - 6, 4.8, face + 0.9, 2.2 - i * 1.3, metal))),
    // lamps in a row, and under them the switches
    ...[-9, -5.4, -1.8, 1.8, 5.4, 9].map((x, i) => block(x - 1, x + 1, 21, 23, face, face + 1.4, ['greenlight', 'greenlight', 'amberlight', 'greenlight', 'redlight', 'greenlight'][(i + k) % 6])),
    ...[-8, 0, 8].flatMap((x, i) => [block(x - 2.5, x + 2.5, 9, 18, face, face + 0.9, 'dark'), bar([x, 11, face + 1.5], [x, 16, face + ((i + k) % 3 ? 2 : 4)], 0.8, 'copper'), ball(x, 16.5, face + ((i + k) % 3 ? 2.2 : 4.4), 1.2, 1.2, 1.2, 'red')]),
    block(-12.5, 12.5, 5, H - 8, 0, face, (x, y, z) => z > face - 1 && (abs(x) > 11.5 || y < 6 || y > H - 9.2 || y > 19 && y < 20) ? metal : 'pale')
  ], 1, dir);
}, { cut: 1, o: [0, 0, 0] });

// the ceiling: n by m blocks and one deep, its middle at 0: a cornice in three steps and panes of light between gold ribs
const ceiling = (n, m, metal) => bigGrid(`decoceiling|${n}|${m}|${metal}`, () => {
  const A = n * 8, B = m * 8, step = (d, y, ink) => ({ lo: [-A, y, -B], hi: [A, 16, B], at: (x, q, z) => min(A - abs(x), B - abs(z)) < d ? ink : null }), a = A - 20, b = B - 20, cx = max(1, round(a / 20)), cz = max(1, round(b / 20)), near = (v, l, c) => { const t = (v + l) / (2 * l / c); return abs(t - round(t)) * 2 * l / c; };
  return [step(4, 6, metal), step(8, 10, 'pale'), step(14, 13, metal),
    { lo: [-a - 2, 10, -b - 2], hi: [a + 2, 16, b + 2], at: (x, y, z) => { const e = min(near(x, a, cx), near(z, b, cz)); return abs(x) > a || abs(z) > b || e < 1.1 ? metal : y > 14 ? 'whitelight' : null; } }];
}, { cut: 2, o: [n % 2 ? 8 : 0, 0, m % 2 ? 8 : 0], twin: 'xz' });

// lays it out. b: the builder's kit in the room's frame (build.js kitAt), its v from the side of the box; n, m, high: the room's size; alongX: u is the
// world's x; dir: 1 where the outer wall is at v = 0, or -1; free(u, v, h): h layers over the floor are empty and clear of doors; backed(u): whole wall behind
export function layDeco(b, { n, m, high, alongX, dir, free, backed, tint }) {
  const V = v => dir > 0 ? v : m - 1 - v, c = (n - 1) / 2, k = shapesAlong(alongX, 1, dir), got = { desk: 0, bays: 0 }, all = (u0, u1, v0, v1, h) => { for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) if (u < 0 || v < 0 || u >= n || v >= m || !free(u, V(v), h)) return false; return true; };
  const shape = s => b.ac ? s : null, set = (u, v, y, name, s) => b.put(u, V(v), y, name, null, shape(s));
  // the floor
  for (let u = 0; u < n; u++) for (let v = 0; v < m; v++) { const e = min(u, v, n - 1 - u, m - 1 - v), q = abs(u - c) + abs(v - (m - 1) / 2); tint(u, v, e === 0 ? 'frame' : e === 1 ? 'accent' : floor(q + 0.5) % 3 === 0 ? 'accent' : 'base'); }
  // the instrument wall: bays of two in pairs about the middle, wherever the wall behind is whole
  const h = min(4, high - 1), bays = [];
  if (h >= 3) for (let i = 0; i < n / 4; i++) { const r = floor(n / 2) - 2 - 2 * i; if (r < 1) break; const pairs = [r, n - 2 - r]; if (pairs.every(u => all(u, u + 1, 0, 0, h) && backed(u) && backed(u + 1))) for (const u of new Set(pairs)) bays.push([u, i]); }
  const metal = b.old ? 'gold' : 'copper';
  for (const [u, i] of bays) {
    got.bays++;
    if (b.fine) { b.sculpt('Instrument panel', bay(h, i % 4, dir, metal), [u + 1, 1, V(0)], () => true); continue; }
    // (a round pilaster at the outer side of each, and a panel with a round dial)
    for (const s of [0, 1]) { const post = (s === 0) === u + 0.5 < c; set(u + s, 0, 1, 'dark'); for (let y = 2; y < h; y++) set(u + s, 0, y, post ? 'accent' : y === 2 ? 'dark' : i % 2 ? 'glow' : 'steel', k.pipe(post ? 'y' : 'd') && (post || y > 2) ? k.pipe(post ? 'y' : 'd') : null); set(u + s, 0, h, 'steel', k.wedge(0, -1)); }
  }
  // the desk, in the middle
  const wide = min(n % 2 ? 11 : 12, n - 6), v0 = 3, d0 = (n - wide) / 2;
  if (wide >= 7 && m >= 8 && all(d0, d0 + wide - 1, v0, v0 + 3, 2)) {
    got.desk = 1;
    if (b.fine) b.sculpt('Control desk', desk(wide, dir, metal), [n % 2 ? c : n / 2, 1, dir > 0 ? v0 : m - v0 - 4], () => true);
    else for (let u = d0; u < d0 + wide; u++) for (let v = v0; v < v0 + 4; v++) {
      const e = min(u - d0, d0 + wide - 1 - u), i = u < c ? -1 : 1, r = v - v0; if (e > 0 && r > 0) continue;
      if (e === 0 && r === 0) { set(u, v, 1, 'steel', k.prism(-i, 1)); set(u, v, 2, 'accent', k.prism(-i, 1)); continue; }
      if (!r) { set(u, v, 1, 'steel'); set(u, v, 2, abs(u - c) < 1 || round(abs(u - c)) % 3 === 0 ? 'glow' : 'dark', k.wedge(0, -1)); } else { set(u, v, 1, 'steel'); set(u, v, 2, 'dark', k.wedge(i, 0)); }
    }
  }
  // the ceiling
  if (high >= 5) {
    if (b.fine) b.sculpt('Ceiling of light', ceiling(n, m, metal), [n % 2 ? c : n / 2, high, m % 2 ? (m - 1) / 2 : m / 2], (u, v, y) => !b.at(u, v, y));
    else for (let u = 0; u < n; u++) for (let v = 0; v < m; v++) { const e = min(u, v, n - 1 - u, m - 1 - v); if (b.at(u, V(v), high)) continue; if (e === 0) { const i = u === 0 ? -1 : u === n - 1 ? 1 : 0, j = v === 0 ? -1 : v === m - 1 ? 1 : 0; set(u, v, high, 'accent', i && j ? null : k.wedge(i, j, true)); } }
  }
  return got;
}
