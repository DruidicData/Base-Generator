// Furniture in LittleTiles detail (DETAIL-PLAN.md, section 32): what stands along the walls of rooms, the benches outside, and what
// suits which theme and room. Each piece has its back to a wall: u along it from the left as you look at it, y up, d out from the
// wall, all in sixteenths. standing.js and plants.js put them up. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { WORKS_FURNITURE, WORKS_ROOMS } from './furniture-works.js';

const { abs, hypot, max, min, floor, sin, cos, atan2, PI } = Math;
const chance = (x, y, z) => { let n = floor(x) * 374761393 + floor(y) * 668265263 + floor(z) * 1274126177 | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
// a round thing: its middle, the radius at height t
const turned = (u, d, a, b, r, ink) => hypot(u - a, d - b) < r ? ink : null;
// a row of books on a shelf: which one is at u, how high it is, and its colour
const BOOKS = ['red', 'blue', 'green', 'brown', 'purple', 'sand', 'orange', 'gray'];
function books(u, t, d, seed) {
  if (d > 9 || u < 0) return null;
  const g = floor(u / 7), k = chance(g, seed, 5), cuts = k < 0.35 ? [2, 4, 7] : k < 0.7 ? [3, 5, 7] : [2, 5, 7], i = cuts.findIndex(c => u - g * 7 < c), n = chance(g, seed, i + 9);
  if (k > 0.86 && i === 2) return null;                                // (a gap)
  return t < 6 + n * 3.4 ? d > 8 && k < 0.6 && i === floor(k * 5) && t > 1.5 && t < 2.6 ? 'gold' : t > 5 + n * 3.4 && d < 8 ? 'pale' : BOOKS[floor(n * 97) % 8] : null;
}

// ---------------------------------------------------------------- machines
// two cabinets with rows of drawers behind a mesh door, and small lights that differ from row to row
function rack(u, y, d) {
  const c = floor(u / 16), x = u - 16 * c, e = min(x, 16 - x), t = 31 - y;
  if (e < 0.6 || t < 0 || d > 13) return null;
  if (y < 1) return e > 1.5 && d < 12 ? 'dark' : null;
  if (e < 2 || y < 2 || t < 1.5) return d < 13 ? t < 1 && e > 3 && d > 3 && d < 10 && floor(d) % 2 ? null : 'body' : null;
  if (d < 11) return 'dark';
  const r = floor((y - 2) / 3), q = (y - 2) % 3, k = chance(c, r, 4);
  if (d < 12) return q > 2 ? 'dark' : x > 11 ? (k < 0.4 ? 'greenlight' : k < 0.7 ? 'line' : k < 0.82 ? 'amberlight' : 'dark') : q < 1 || k > 0.8 ? 'gray' : 'iron';
  return null;
}
// two glass vessels between plates, filled to different heights, with lit bands and a gauge between them
function vats(u, y, d) {
  const W = 48, e = min(u, W - u);
  if (y < 4) return e > 1 && d < 15 ? y > 2 && d > 13.9 ? 'line' : 'body' : null;
  if (y > 44) return null;
  for (const [i, a] of [12.5, 35.5].entries()) {
    const q = hypot(u - a, d - 7.5);
    if (y < 7 || y > 38) { if (q < 7.3 && y < 42) return (y > 5 && y < 6 || y > 39 && y < 40) && q > 6.4 ? 'line' : 'ink'; if (y > 38 && q < 2.4) return 'iron'; continue; }
    const full = i ? 21 : 31;
    if (abs(y - 15) < 0.6 || abs(y - 23) < 0.6 || abs(y - 31) < 0.6) { if (q < 7.1 && q > 6.1) return 'iron'; }
    if (q < 6.2 && q > 5.1) return 'glass';
    if (q < 5.1 && y < full) return i ? chance(u / 2, y / 2, d / 2) > 0.94 ? 'pale' : 'orangelight' : chance(u / 2, y / 2, d / 2) > 0.94 ? 'pale' : 'bluelight';
  }
  // the pipe over the top, and between them a post with a dial and a level
  if (y > 41 && y < 44 && u > 11 && u < 37 && abs(d - 7.5) < 1.3) return 'iron';
  if (abs(u - 24) < 3 && d < 7) return d > 6 && y > 24 && y < 30 ? hypot(u - 24, y - 27) < 2.7 ? abs(u - 24 - (y - 27)) < 0.8 && y > 26.5 ? 'red' : 'pale' : 'dark' : d > 6 && y > 9 && y < 21 && abs(u - 24) < 1 ? y < 16 ? 'greenlight' : 'dark' : y < 41 ? 'body' : null;
  return null;
}
// a boiler lying on its cradle, with bands, rivets, two dials and a pipe up the wall
function boiler(u, y, d) {
  const v = y - 13, q = hypot(v, d - 7.5), e = min(u - 3, 45 - u);
  if (y < 8 && [9, 24, 39].some(a => abs(u - a) < 2) && d > 1 && d < 14 && q > 6.5) return 'dark';
  if (e > 0 && q < 7.4) { const band = [9, 24, 39].some(a => abs(u - a) < 1.2); return q > 6.7 ? band ? 'gold' : null : q > (e < 2 ? 5.4 - 0 : 6.8) ? null : 'copper'; }
  if (abs(u - 14) < 1.7 && y > 19 && y < 32 && abs(d - 5) < 1.7) return y > 28 && y < 30 ? 'gold' : 'copper';
  for (const a of [28, 35]) { const r = hypot(u - a, y - 25.5); if (r < 3.2 && d > 4 && d < 8) return r > 2.4 ? 'gold' : d > 7 ? abs(u - a - (y - 25.5) * (a > 30 ? -0.7 : 0.7)) < 0.6 && y > 25 ? 'red' : 'pale' : 'gold'; if (abs(u - a) < 0.8 && y > 19 && y < 23 && abs(d - 6) < 0.8) return 'gold'; }
  // a red wheel on the end
  const w = hypot(y - 13, d - 7.5); if (u > 45 && u < 46.6 && w < 3.8) return w > 2.7 || abs(y - 13) < 0.6 || abs(d - 7.5) < 0.6 ? 'red' : null;
  return null;
}
// a glass case on a cabinet: a wild garden, or water with fish
const FISH = [[9, 17, 6, 'orangelight', 'orange'], [22, 22, 9, 'x', 'yellow'], [35, 16, 5, 'x', 'red'], [30, 25, 10, 'x', 'orange']];
function vivarium(u, y, d, sea) {
  const e = min(u - 1, 47 - u, d, 14 - d);
  if (e < 0 || y > 31) return null;
  if (y < 11) return y < 1 ? e > 1 ? 'dark' : null : d > 13 && (abs(u - 24) < 0.6 || abs(u - 24) > 1.6 && abs(u - 24) < 3 && y > 6 && y < 9) ? abs(u - 24) < 1 ? null : 'accent' : 'body';
  if (y > 29) return e > 1 && y < 30 && d > 3 && d < 11 ? 'lamp' : 'ink';
  if (y < 12) return e < 1 ? 'ink' : sea ? 'sand' : 'brown';
  if (min(u - 1, 47 - u) < 1 && (d < 1 || d > 13)) return 'ink';
  if (e < 1) return d < 1 ? sea ? 'blue' : 'dark' : 'glass';
  if (sea) {
    if (y < 13) return chance(u / 2, 1, d / 2) > 0.8 ? 'pale' : 'sand';
    for (const [a, b, c, , ink] of FISH) { const x = u - a, z = d - c, t = y - b; if (hypot(x / 2.6, t / 1.5, z / 1.1) < 1) return x > 1.4 && t > 0 ? 'dark' : abs(x) < 0.6 ? 'pale' : ink; if (x < -2 && x > -4.4 && abs(z) < 0.6 && abs(t) < (-x - 1.6) * 0.8) return ink; }
    for (const [a, c, h, ink] of [[5, 4, 13, 'lime'], [13, 9, 8, 'moss'], [16, 4, 11, 'lime'], [41, 5, 14, 'moss'], [43, 9, 8, 'lime']]) if (y < 12 + h && abs(u - a - 1.1 * sin(y * 0.7 + a)) < 0.9 && abs(d - c) < 0.9) return ink;
    const q = hypot(u - 28, (y - 11) * 1.3, d - 5); if (q < 4.4) return q > 3.4 && chance(u, y, d) > 0.6 ? 'rose' : 'pink';
    return null;
  }
  const hill = 13 + 2.4 * sin(u * 0.18) + (d < 6 ? 2 : 0);
  if (y < hill) return y > hill - 1.4 ? chance(u / 2, 2, d / 2) > 0.75 ? 'lime' : 'moss' : 'brown';
  if (hypot(u - 30, (y - hill) * 1.4, d - 8) < 3.6) return 'gray';
  for (const [a, c, h] of [[9, 6, 11], [20, 9, 7], [39, 6, 10]]) { const t = y - 14, q = hypot(u - a, d - c); if (q < 0.8 && t < h) return 'wood'; if (hypot(q, (t - h) * 1.5) < 4) return chance(u / 2, y / 2, d / 2) > 0.75 ? 'lime' : 'green'; }
  return hypot(u - 14.5, y - 15, d - 10) < 1.4 ? 'red' : null;
}
// ---------------------------------------------------------------- stores
// steel lockers, four doors with slots and a handle
function lockers(u, y, d) {
  const x = u % 8, n = floor(u / 8);
  if (d > 11 || y > 30 || u < 0.5 || u > 31.5) return null;
  if (y < 1.5) return d < 10 ? 'dark' : null;
  if (d < 10) return 'body';
  if (x < 0.8 || x > 7.2 || y > 29.4 || y < 2.5) return null;
  return y > 23 && y < 28 && floor(y) % 2 && x > 2 && x < 6 ? null : x > 5.6 && y > 13 && y < 17 ? 'dark' : n === 1 && y > 18.5 && y < 21 && x > 2 && x < 5 ? 'pale' : 'accent';
}
// two crates with a third on top, a barrel beside them
function crates(u, y, d) {
  const crate = (a, b, s, f) => { const x = u - a, t = y - b, e = min(x, s - x), g = min(t, s - t), z = f + s - d, h = min(z, d - f); if (e < 0 || g < 0 || h < 0) return null; const edge = (e < 2) + (g < 2) + (h < 2) > 1; return edge ? 'brown' : min(e, g, h) < 0.8 ? null : (h < 1.6 ? abs(x - t) < 1.6 : false) ? 'brown' : 'wood'; };
  const one = crate(1, 0, 14, 0.5) || crate(16.5, 0, 13, 1) || crate(7, 14, 11, 1.5); if (one) return one;
  const q = hypot(u - 39, d - 7.5), R = 5.6 + 1.6 * sin(min(1, y / 19) * PI);
  if (y > 19 || q > R) return null;
  return y > 17.4 ? q > R - 1.3 ? 'wood' : y < 18 ? 'brown' : null : (y > 3 && y < 5 || y > 13.5 && y < 15.5) && q > R - 1.1 ? 'iron' : floor((atan2(d - 7.5, u - 39) + PI) * 3.8) % 2 ? 'wood' : 'brown';
}
// a chest with a curved lid, bands and a lock
function chest(u, y, d, rich) {
  const e = min(u - 4, 28 - u), z = min(d - 1, 13 - d), lid = y - 8, r = lid > 0 ? hypot(lid, d - 7) : 0;
  if (e < 0 || z < 0 || y > 14 || r > 6) return null;
  const band = e < 1.2 || abs(u - 10) < 1.1 || abs(u - 22) < 1.1;
  if (abs(u - 16) < 1.8 && d > 11.5 && y > 5 && y < 10) return hypot(u - 16, y - 7) < 0.8 ? 'dark' : 'gold';
  if (z < 0.7 && !band) return null;
  return y > 7.4 && y < 8.2 ? 'dark' : band || y < 1 ? rich ? 'gold' : 'iron' : rich ? floor(u / 2 + y / 2) % 4 ? 'blue' : 'sand' : 'wood';
}
// ---------------------------------------------------------------- shelves: books, scrolls, flasks or jars of the dead
function shelves(u, y, d, kind, h = 46) {
  const W = 32, e = min(u, W - u), wood = kind === 'jars' ? 'sand' : 'brown', gap = kind === 'jars' ? 15 : 11, rows = floor((h - 4) / gap);
  if (d > 11 || y > h) return null;
  if (e < 1.5 || y > h - 1.5) return d < 11 ? kind === 'jars' && y > h - 1.5 && d > 10 ? 'gold' : wood : null;
  if (y < 2) return d < 10 ? wood : null;
  if (d < 1) return kind === 'jars' ? 'sand' : 'wood';
  const r = floor((y - 2) / gap), t = (y - 2) - r * gap;
  if (t < 1 || r >= rows) return d < 10.4 ? wood : null;
  const x = u - 2, s = t - 1;
  if (kind === 'books') return x < 27 ? books(x + (r % 2 ? 2 : 0), s, d, r + 3) : null;
  if (kind === 'scrolls') { const g = floor(x / 3.4), n = floor(s / 3.2), a = (g + 0.5) * 3.4, b = (n + 0.5) * 3.2, q = hypot(x - a, s - b), k = chance(g, n, r); return n < 3 && k > n * 0.22 && q < 1.65 && d < 8 + k * 2 ? q < 0.7 ? 'brown' : k > 0.8 ? 'red' : 'sand' : null; }
  if (kind === 'flasks') {
    for (const [i, a] of [4, 11, 17.5, 24].entries()) {
      const k = chance(i, r, 8), R = 2 + k * 1.1, q = hypot(x - a, d - 6), ink = ['greenlight', 'redlight', 'bluelight', 'purplelight', 'amberlight'][floor(k * 53) % 5];
      if (s < 2 * R && q < Math.sqrt(max(0, R * R - (s - R) ** 2))) return s < 1.4 * R ? ink : 'pale';
      if (s < 2 * R + 2 && s >= 2 * R - 0.6 && q < 0.9) return s > 2 * R + 1 ? 'wood' : 'pale';
    }
    return null;
  }
  // four jars, each with another head
  for (const [i, a] of [4, 10.7, 17.3, 24].entries()) {
    const q = hypot(x - a, d - 6), H = r ? 6 : 7;
    if (s < H) { if (q < 2 + 0.9 * sin(s / H * PI * 0.8)) return s > 3 && s < 4 ? ['blue', 'red'][r % 2] : 'pale'; }
    else if (s < H + 3.2 && q < 1.9) return ['gold', 'dark', 'copper', 'blue'][(i + r) % 4];
    else if (s < H + 4.6 && (i + r) % 4 !== 0 && abs(d - 6) < 0.7 && abs(abs(x - a) - 1.1) < 0.6) return ['gold', 'dark', 'copper', 'blue'][(i + r) % 4];
  }
  return null;
}
// ---------------------------------------------------------------- arms: a shield over two crossed swords on a board, with a shelf below
function arms(u, y, d) {
  const W = 32, x = u - 16, e = min(u - 1, 31 - u);
  if (e < 0 || y > 31) return null;
  if (y < 5) return d < 8 ? y < 1.4 || y > 3.6 || e < 1.5 ? 'brown' : 'wood' : null;
  if (d < 1.2) return y > 7 ? y > 29.5 || y < 8.5 || e < 1.5 ? 'brown' : 'wood' : e > 2 && e < 5 ? 'brown' : null;
  const q = hypot(x, y - 18.5);
  if (q < 5.6 && d < 4.2 - (q / 5.6) ** 2 * 1.6) return q > 4.7 ? 'gold' : q < 1.4 ? 'gold' : (x > 0) === (y > 18.5) ? 'accent' : 'pale';
  for (const s of [1, -1]) {
    // crossed behind the shield, points up
    const a = s * x * 0.707 + (y - 18.5) * 0.707, b = -s * x * 0.707 + (y - 18.5) * 0.707;
    if (d < 2.6 && abs(b) < 1 && a > -10 && a < 13) return a < -7 ? a < -9 ? 'gold' : 'brown' : a > 12 && abs(b) > 0.5 ? null : 'iron';
    if (d < 2.8 && a > -7.4 && a < -6 && abs(b) < 3) return 'gold';
  }
  return null;
}
// ---------------------------------------------------------------- a glass case of crystals on a pale stand
function showcase(u, y, d) {
  const e = min(u - 2, 30 - u, d - 1, 14 - d);
  if (e < 0 || y > 30) return null;
  if (y < 12) return y < 1.4 || y > 10.4 ? 'ink' : e < 0.8 ? null : y > 5 && y < 6 && e < 1.8 ? 'line' : 'body';
  if (y > 29) return e < 1 ? 'gold' : 'glass';
  if (e < 1) return min(u - 2, 30 - u) < 1 && min(d - 1, 14 - d) < 1 ? 'gold' : 'glass';
  if (y < 13) return 'plum';
  for (const [a, b, h, r, lean, ink, light] of [[16, 7.5, 14, 2.6, 0, 'purple', 'purplelight'], [10.5, 6, 9, 1.9, -0.14, 'sky', 'bluelight'], [21.5, 6.4, 10, 2, 0.14, 'pink', 'purplelight'], [12.6, 10, 5, 1.4, -0.1, 'purple', 'purplelight'], [20, 10, 6, 1.5, 0.1, 'sky', 'bluelight']]) {
    const t = y - 13, X = abs(u - a - lean * t), Z = abs(d - b), R = t > h * 0.65 ? r * (h - t) / (h * 0.35) : r;
    if (t < h && X + Z * 0.8 < R * 1.25 && max(X, Z) < R) return u - a - lean * t < -R * 0.2 ? light : ink;
  }
  return null;
}
// ---------------------------------------------------------------- a sofa with cushions
function sofa(u, y, d) {
  const e = min(u - 1, 47 - u);
  if (e < 0 || d > 15) return null;
  if (y < 2) return e > 2 && e < 5 && (d < 4 || d > 11 && d < 14) ? 'iron' : null;
  if (e < 4) return y < 10.5 && d < 15 && !(y > 9.5 && (e < 1 || d > 14)) ? 'body' : null;
  if (y < 6) return d < 14 ? 'body' : null;
  if (y < 9) return d < 14.4 && abs(u - 24) > 0.5 ? d > 13.6 && y > 8 ? null : 'accent' : null;
  if (y > 16) return null;
  if (d < 5 - (y - 9) * 0.15 && abs(u - 24) > (d > 2.5 ? 0.5 : -1)) return d < 2.5 ? 'body' : y > 15 && d > 3.6 ? null : 'accent';
  const c = [10.5, 38].find(a => abs(u - a) < 3.6); return c && y < 15.4 && d > 4 && d < 7.4 - (y - 9) * 0.3 ? 'pale' : null;
}
// ---------------------------------------------------------------- brass and steam
const wheel = (u, y, a, b, R, n, turn = 0) => { const q = hypot(u - a, y - b), g = atan2(y - b, u - a) + turn, t = abs(((g / PI * n / 2) % 1 + 1) % 1 - 0.5) < 0.26; return q > R + (t ? 1.7 : 0) ? 0 : q > R - 2 ? 1 : q < 1.6 ? 3 : q < 2.6 || abs(sin(g * 2)) < 1.5 / max(q, 1) ? 2 : 0; };
// a board of dials over pipes with two valve wheels
function gauges(u, y, d) {
  const e = min(u - 1, 47 - u);
  if (e < 0 || y > 31) return null;
  for (const [a, b, r] of [[10, 22, 5.4], [24, 24, 4.2], [38, 22, 5.4]]) {
    const q = hypot(u - a, y - b); if (q > r) continue;
    if (d < 3) return 'gold';
    if (d < 4) return q > r - 1.1 ? 'gold' : abs(u - a - (y - b) * (a < 20 ? 0.6 : a > 30 ? -0.6 : 0)) < 0.7 && y > b - 0.5 ? 'red' : q > r - 2.2 && abs(sin(atan2(y - b, u - a) * 4)) < 0.3 ? 'dark' : 'pale';
  }
  if (d < 1.4 && y > 14) return y > 30 || y < 15 || e < 1 ? 'gold' : 'wood';
  for (const a of [10, 38]) { const q = hypot(u - a, y - 9); if (d > 6 && d < 7.4 && q < 4.2 && (q > 3 || abs(u - a) < 0.7 || abs(y - 9) < 0.7)) return 'red'; if (q < 1 && d < 8) return 'gold'; }
  for (const a of [6, 10, 24, 38, 42]) if (y < 17 && hypot(u - a, d - 2.8) < (y % 8 < 1.4 ? 2 : 1.4)) return y % 8 < 1.4 ? 'gold' : 'copper';
  return hypot(y - 3.4, d - 2.8) < 1.4 && e > 4 ? 'copper' : null;
}
// clockwork: wheels that mesh, before a dark frame
function gears(u, y, d) {
  const e = min(u - 1, 47 - u, y, 31 - y);
  if (e < 0) return null;
  if (d < 1) return e < 1.6 ? 'gold' : 'dark';
  if (e < 1.6) return d < 6 ? 'brown' : null;
  if (d > 5.4) return null;
  for (const [a, b, R, n, t, z, ink] of [[14.5, 14, 9, 12, 0, 2, 'gold'], [29.6, 20.6, 5, 7, 0.4, 2, 'copper'], [38.5, 12.6, 5, 7, 0.1, 2, 'gold'], [27.4, 8.2, 3.4, 5, 0.3, 4, 'iron'], [40, 24.5, 3.2, 5, 0, 4, 'iron']]) {
    const w = wheel(u, y, a, b, R, n, t);
    if (w === 3 && d < 5.4) return 'dark';
    if (w && d >= z && d < z + 1.6) return ink;
  }
  return null;
}
// an iron stove: a door with fire behind the bars, a kettle, a pipe up the wall
function stove(u, y, d) {
  const e = min(u - 3, 29 - u, d - 1, 14 - d);
  if (hypot(u - 23, d - 5) < 1.8 && y > 17 && y < 32) return y > 20 && y < 21.5 || y > 30 ? 'gold' : 'iron';
  if (y > 17) { const q = hypot(u - 11, d - 8), R = 3.4 - (y - 17) * 0.35; if (y < 22 && q < R) return 'copper'; if (y < 23 && y > 21 && q < 0.8) return 'gold'; return abs(d - 8) < 0.7 && abs(hypot(u - 11, y - 21) - 3.6) < 0.6 && y > 21 || abs(d - 8) < 0.8 && y > 18 && y < 21 && abs(u - 15 - (y - 18) * 0.6) < 0.8 ? 'dark' : null; }
  if (e < 0) return null;
  if (y < 3) return e < 3 && min(u - 3, 29 - u) < 3 && min(d - 1, 14 - d) < 3 ? 'dark' : null;
  if (y > 15.5) return 'iron';
  if (min(u - 3, 29 - u) < 1 || y < 4) return 'dark';
  const w = u > 7 && u < 20 && y > 5.4 && y < 13.4;
  if (d > 13) return w ? (floor(u - 7) % 3 === 0 || y < 6.4 || y > 12.4) ? 'gold' : null : 'dark';
  if (w && d > 7) return d > 12 ? null : y < 7 + chance(u / 2, 1, 1) * 5 ? chance(u, y, 3) > 0.5 ? 'orangelight' : 'amberlight' : null;
  return 'dark';
}
// ---------------------------------------------------------------- tombs
// a painted case standing against the wall, with a gold face and crossed arms
function mummy(u, y, d) {
  const x = abs(u - 16);
  if (y < 3) return x < 9 && d < 12 ? y > 2 ? 'gold' : 'sand' : null;
  const t = y - 3, R = t < 3 ? 4.6 : t < 22 ? 4.6 + (t - 3) * 0.17 : t < 27 ? 7.8 - (t - 22) * 0.75 : t < 38 ? 4.6 * Math.sqrt(max(0, 1 - ((t - 32) / 6.4) ** 2)) + 0.4 : 0, z = (d - 1) / 9.4;
  if (x > R || d < 1 || (x / (R + 0.01)) ** 2 + z ** 2 > 1.05) return null;
  if (t > 27) return x < 2.7 && t < 35 && d > 6 ? t > 31 && t < 32.3 && x > 0.8 && x < 2.2 ? 'dark' : t > 29 && t < 29.8 && x < 1.2 ? 'red' : 'gold' : floor(t / 1.5) % 2 ? 'blue' : 'gold';
  if (t < 28 && t > 24 && x < 1 && d > 7) return 'blue';
  if (t > 17 && t < 24 && abs(t - 17.5 - (5 - x) * 0.75) < 1) return 'gold';
  if (t > 13 && t < 16) return floor(u / 1.6) % 2 ? 'red' : 'blue';
  if (t < 13 && x < 1.6) return floor(t / 2) % 2 ? 'dark' : 'sand';
  return floor(t / 2.4) % 3 === 0 ? 'gold' : floor(t / 2.4) % 3 === 1 ? 'blue' : 'pale';
}
// a table of gifts: a bowl of fruit, bread, a jug and two flames
function offerings(u, y, d) {
  const e = min(u - 1, 47 - u, d - 1, 14 - d);
  if (y < 12) return e < 0 ? null : y > 10 ? d > 13 - 0.4 && floor(u / 2) % 2 ? 'blue' : 'gold' : min(u - 1, 47 - u) < 5 || y < 2 ? 'sand' : d < 11 && y < 10 ? y > 4 && y < 7 && d > 10 ? floor(u / 2) % 3 ? null : 'red' : 'sand' : null;
  const t = y - 12;
  for (const a of [5, 43]) { const q = hypot(u - a, d - 7.5); if (t < 5 && q < (t < 1 ? 2.2 : t < 3 ? 0.9 : 2.4)) return t > 4 && q < 1.5 ? 'orangelight' : 'gold'; if (t >= 5 && t < 9 && q < 1.5 - (t - 5) * 0.35) return t < 7 ? 'orangelight' : 'amberlight'; }
  const q = hypot(u - 24, d - 7.5);
  if (t < 4 && q < 2.4 + t * 0.9 && (t < 1 || q > 1.2 + t * 0.9)) return 'copper';
  for (const [a, b, c, ink] of [[22, 4.2, 6, 'red'], [26, 4.2, 6.4, 'purple'], [24, 4.4, 10, 'lime'], [24, 6.4, 7.6, 'orange']]) if (hypot(u - a, t - b, d - c) < 1.9) return ink;
  for (const [a, c] of [[13, 5], [14.5, 10]]) if (hypot((u - a) / 3, t / 2, (d - c) / 1.8) < 1) return t > 1 && floor(u) % 3 === 0 ? 'brown' : 'wood';
  const j = hypot(u - 34.5, d - 7); return t < 10 && j < (t < 6 ? 1.8 + 1.4 * sin(t / 6 * PI) : t < 9 ? 1.2 : 1.9) ? t > 3 && t < 4 ? 'red' : 'pale' : abs(d - 7) < 0.7 && abs(hypot(u - 37, t - 6) - 2) < 0.6 && u > 36.5 ? 'pale' : null;
}
// ---------------------------------------------------------------- a tomb world: a dark gothic laboratory, of black metal and steel with green light in it
// a gothic frame like a church window, with tubes of light behind its bars and a rose of it above
function tubes(u, y, d) {
  const a = abs(u - 24), in_ = s => a < 17 - s && (y < 22 || hypot(a + 9, y - 22) < 26 - s);
  if (y < 4) return a < 23 && d < 13 ? y > 1.6 && y < 2.6 && d > 12 && a < 22 ? 'line' : 'body' : null;
  if (a > 17 && d < 10) { const w = y < 32 ? 2 : 2 - (y - 32) * 0.17; if (abs(a - 19) < w && abs(d - 6) < 2 * w) return y > 20 && y < 21.4 || y > 32 && y < 33 ? 'iron' : 'body'; }
  if (!in_(0) || d > 11) return null;
  if (!in_(2.2)) return d > 10 ? 'iron' : 'body';
  if (!in_(3)) return d > 7 && d < 8.4 ? 'line' : d < 7 ? 'body' : null;
  if (d < 2) return 'dark';
  const r = hypot(a, y - 32.4);
  if (r < 5.8 && r > 4.6 && d < 9) return 'iron';
  if (r < 4.6 && d < 4) return a < 0.6 || abs(y - 32.4) < 0.6 ? 'dark' : 'greenlight';
  if (abs(a - 5.7) < 0.8 && y < 26 && d > 6 && d < 9) return 'iron';
  if (y > 24 && y < 26 && d > 6 && d < 9) return 'iron';
  const q = hypot(a < 5.7 ? a : a - 10, d - 5);
  return y < 23 && q < 2.6 ? y < 6 || y > 21 ? 'iron' : y % 5 < 0.9 ? q > 1.6 ? 'gray' : 'greenlight' : q < 2 ? 'greenlight' : null : null;
}
// a slab of lit signs over a sloping desk of keys
function glyphs(u, y, d) {
  const e = min(u - 1, 47 - u) - max(0, y - 22) * 0.6;
  if (e < 0 || y > 31) return null;
  if (d < 3 && y > 10) {
    if (e < 1.4 || y > 29.6) return 'iron';
    if (d < 2) return 'body';
    const g = floor((u - 3) / 6), r = floor((y - 14.6) / 7), a = u - 3 - 6 * g - 3, b = y - 14.6 - 7 * r - 3.4, k = floor(chance(g, r, 11) * 5), q = hypot(a, b);
    if (y < 14.6 || r > 1 || u > 45) return null;
    return (k === 0 ? abs(q - 2) < 0.6 || q < 0.8 : k === 1 ? abs(q - 1.7) < 0.6 && b > -0.6 || abs(a) < 0.6 && b < 0 && b > -3 : k === 2 ? abs(a) < 0.6 && abs(b) < 3 || abs(b - 1) < 0.6 && abs(a) < 2.4 : k === 3 ? abs(q - 2) < 0.6 && a > -0.6 || abs(b) < 0.6 && a < 0.6 && a > -2.6 : abs(abs(a) + abs(b) - 2.4) < 0.7) ? 'greenlight' : null;
  }
  const t = 14 - d * 0.32;                                                 // (the top of the desk, sloping to you)
  if (y > t || d > 14.4) return null;
  if (y > t - 1.6) return e < 1.4 || d > 13.4 ? 'iron' : y > t - 0.9 && d > 4 ? floor(u / 2) % 3 && floor(d) % 3 ? chance(floor(u / 2), 4, floor(d / 3)) > 0.5 ? 'greenlight' : 'gray' : 'dark' : 'dark';
  return d < 11 - (10 - y) * 0.3 && e > 2 ? abs(u - 24) < 7 && abs(abs(u - 24) - 6) < 0.6 && d > 7 ? 'line' : 'body' : null;
}
// a power core: a ball of light held in a beam between two toothed coils
function powercore(u, y, d) {
  const a = abs(u - 24), z = d - 7.6, r = hypot(y - 18, z), g = atan2(y - 18, z);
  if (y < 5) return a < 23 - (y > 3.6 ? 1.4 : 0) && d < 14.6 - (y > 3.6 ? 1.4 : 0) ? y > 1.6 && y < 2.6 && d > 13.6 && a < 22 ? 'line' : 'body' : null;
  if (hypot(a, r) < 5.4) return 'greenlight';
  if (r > 5.8 && r < 7.4 && a < 0.9) return 'iron';                        // (a ring round the ball)
  const c = abs(a - 17.4);
  if (c < 2.6) { if (r < 7.4 && r > 4.4) return c < 0.9 ? r > 6.2 ? 'line' : 'dark' : r > 6.4 && floor((g / PI + 1) * 8) % 2 ? null : r > 6 ? 'iron' : 'gray'; if (r < 4.4) return r < 1.8 ? 'greenlight' : c < 1.4 ? 'dark' : null; }
  if (abs(a - 10.4) < 0.9 && r < 4 && r > 2.4) return 'gray';
  if (a < 17 && r < 1.3) return 'greenlight';
  if (c < 1.8 + (12 - y) * 0.2 && y < 12.6 && abs(z) < 4) return y > 8 && y < 9 && z > 3 ? 'line' : 'body';
  return a < 1.4 && y < 12 && abs(z) < 1.4 ? 'iron' : null;
}
// a dark needle cut with lit channels, its point adrift on a spark
function pylon(u, y, d) {
  const x = abs(u - 16), z = d - 7.6, a = max(x, abs(z));
  if (y < 5) { const s = y < 2.6 ? 0 : 1, w = 13 - 3 * s, n = 7 - s; return x < w && abs(z) < n ? y > 1.2 && y < 2 && z > n - 1 ? 'line' : 'body' : null; }
  if (y < 35.4) {
    const w = 7 - (y - 5) * 0.1, t = y - 5; if (a > w) return null;
    const edge = min(x, abs(z)) > w - 1.1;                                  // (its four corners)
    if (edge) return floor(t / 7.6) % 2 ? 'gray' : 'iron';
    if (a > w - 0.9) { const s = z > 0 && abs(z) > x ? x : 9, q = t % 10; if (s < 0.6) return q < 8.4 ? 'greenlight' : 'dark'; if (s < 3.6 && (abs(q - 2 - s * 0.5) < 0.55 || abs(q - 6 + s * 0.5) < 0.55)) return 'greenlight'; if (t % 10 > 9.2) return null; }
    return t > 29.4 ? 'iron' : 'body';
  }
  if (y < 38.4) return hypot(x, z) < 1.5 ? 'greenlight' : null;
  const w = 5 - (y - 38.4) * 0.53; return w > 0 && a < w ? y < 39.6 ? 'line' : min(x, abs(z)) > w - 0.9 ? 'iron' : 'body' : null;
}
// a great green crystal between claws, on three steps
function crystal(u, y, d) {
  const x = abs(u - 24), z = abs(d - 8);
  if (y < 12) { const s = floor(y / 4), w = [21, 15, 9.6][s], n = [7, 6, 5][s]; return x < w && z < n ? y % 4 > 2.6 && y % 4 < 3.6 && (z > n - 1 || x > w - 1) ? 'line' : 'body' : null; }
  const o = (x + z) / 6.4 + abs(y - 28) / 12.5;
  if (o < 1) return min(x, z) < 0.6 && o > 0.86 ? 'pale' : 'greenlight';
  if (y < 17 && hypot(x, z) < max(1.2, 4.6 - (y - 12) * 0.8)) return 'iron';        // (its point stands on a knob)
  const c = 11.6 - ((y - 26) / 14.5) ** 2 * 6;
  if (y < 41 && abs(x - c) < (y > 36 ? 0.8 : 1.4) && z < (y > 36 ? 0.8 : 1.5)) return abs(y - 26) < 1.4 ? 'greenlight' : floor(y / 3) % 3 ? 'iron' : 'gray';
  return null;
}
// ---------------------------------------------------------------- a temple in the jungle: grey stone, moss, jade, feathers and gold
// a round calendar stone with a face in the middle, leaning on the wall
function sunstone(u, y, d) {
  const x = u - 24, b = y - 25.6, r = hypot(x, b), g = atan2(b, x);
  if (y < 5) return abs(x) < 17 - (y > 3 ? 1.6 : 0) && d < 10 ? y > 4 && chance(u / 2, 1, d / 2) > 0.5 ? 'moss' : 'ash' : null;
  if (r > 21.6) return null;
  if (d < 3) return r > 20 && chance(floor(g * 6), 2, 3) > 0.7 && y < 24 ? 'moss' : 'ash';
  if (r < 5.6) return d > 6 ? null : d > 5 ? abs(b - 1.4) < 0.9 && abs(abs(x) - 2.2) < 1 ? 'dark' : abs(b + 2.4) < 0.9 && abs(x) < 1.8 ? 'red' : 'gold' : 'gold';
  if (d > 5) return null;
  const s = (g / PI * 4 + 8) % 1, t = abs(s - 0.5) * 2;                     // (eight rays)
  if (r < 11.4) return d < 4.4 && 1 - t > (r - 5.6) / 6 ? 'gold' : null;
  if (r < 12.6) return 'gray';
  if (r < 17.4) { const n = floor(g / PI * 10 + 20), w = (g / PI * 10 + 20) % 1; return d > 4 || w < 0.16 || w > 0.84 || r < 13.4 || r > 16.6 ? null : ['red', 'lime', 'pale', 'sky'][n % 4]; }
  return r > 18.4 ? r < 20.8 && floor(g / PI * 14 + 28) % 2 ? d < 4.4 ? 'gold' : null : 'gray' : null;
}
// an altar with a feathered serpent's head at each end and a fire in the middle
function serpents(u, y, d) {
  const e = min(u - 1, 47 - u), a = e - 7, k = u < 24 ? 1 : -1, z = d - 8;
  if (e < 0) return null;
  if (y < 10) return e < 2 || d > 13 ? null : y < 2 || d < 12 ? 'ash' : y > 3 && y < 9 && (floor(u / 6) % 2 ? y > 7.4 || u % 6 < 1.6 : y < 4.6 || u % 6 < 1.6) ? 'moss' : 'gray';
  if (y < 12) return d < 14.6 ? y > 11 && chance(u / 2, 7, d / 2) > 0.76 ? 'moss' : 'ash' : null;
  if (abs(z + 3) < 1) { const g = atan2(y - 17, a), r = hypot(a, y - 17); if (r > 4 && r < 12.4 - (floor(g * 3 + 20) % 2) * 1.4 && y > 13) return r > 10.4 ? 'gold' : ['red', 'lime', 'sky'][floor(g * 3 + 20) % 3]; }
  if (hypot(a / 5, (y - 17) / 4.6, z / 4.4) < 1) return z > 1.4 && y > 18 && y < 20.4 && abs(abs(a) - 2.4) < 1.1 ? 'amberlight' : (floor(a + 20) + floor(y)) % 3 ? 'lime' : 'moss';
  if (z > 2 && z < 6.4 && abs(a) < 3.6) return y > 15.6 && y < 18 ? 'moss' : y > 12.4 && y < 14 ? 'moss' : y < 15.6 && y > 14.4 && z > 5 && floor(abs(a)) % 2 ? 'pale' : y > 13.8 && y < 15 && z < 5 ? 'red' : null;
  const q = hypot(u - 24, z);
  if (y < 16 && q < 2.6 + (y - 12) * 0.8) return y > 14.6 && q < 3.6 ? 'orangelight' : k ? 'copper' : null;
  return y < 23 && q < 3.2 - (y - 16) * 0.44 ? y < 19 ? 'orangelight' : 'amberlight' : null;
}
// three drums of different height, carved and painted, with their skins laced on
function drums(u, y, d) {
  for (const [a, h, R, ink] of [[8.4, 19, 6.6, 'red'], [24, 27, 6.8, 'sky'], [39.6, 22, 6.6, 'orange']]) {
    const q = hypot(u - a, d - 7.6), g = atan2(d - 7.6, u - a); if (q > 7.4) continue;
    if (y > h) return y < h + 1 && q < R ? 'pale' : a > 30 && y < h + 2.2 && abs(d - 7 - (u - a) * 0.4) < 0.8 && q < 6 ? 'wood' : null;
    const r = y < 3 ? R - 1 : R - 0.8 * sin(y / h * PI);
    if (y > h - 1.6) return q < R + 0.5 ? 'gold' : null;
    if (y < 3 && floor(g * 2.4 + 9) % 2) return null;
    if (q > r) return null;
    if (q > r - 0.8 && y > h - 7) return abs(((g / PI * 6 + 12) % 1) - (floor(g / PI * 6 + 12) % 2 ? (h - y) / 7 : 1 - (h - y) / 7)) < 0.16 ? 'pale' : 'wood';
    return y > 4 && y < h - 8 && q > r - 0.8 ? floor(y / 2) % 2 ? ink : (floor(g * 3 + 12)) % 2 ? 'gold' : 'brown' : y > 3 && y < 4 ? 'gold' : 'wood';
  }
  return null;
}
// two masks of jade on a board of bound poles
function masks(u, y, d) {
  const x = abs(u - 16);
  if (y < 2) return x < 13 && d < 9 ? 'ash' : null;
  if (abs(x - 11) < 1.3 && hypot(x - 11, d - 2) < 1.4) return [6, 24, 43].some(q => abs(y - q) < 1.4) ? 'pale' : 'wood';
  if ([6, 24, 43].some(q => abs(y - q) < 1) && d < 2.6 && x < 14.6) return 'brown';
  for (const [c, kind] of [[14.6, 0], [33.6, 1]]) {
    const b = y - c, R = hypot(x / 7, b / 8.2), out = 7.6 - 4.6 * R * R;
    if (hypot(x - 8.6, b + 1) < 2.2 && d < 5 && d > 2) return hypot(x - 8.6, b + 1) < 1 ? 'red' : 'gold';
    if (kind && b > 6 && b < 12.6 && d > 2 && d < 4 && x < 7.4) return b > 11.4 - x * 0.3 ? null : ['red', 'gold', 'sky'][floor(x + 0.5) % 3];
    if (R > 1 || d > out + (x < 1.3 && b < 2 && b > -3 ? 1.8 : 0) || d < 2) continue;
    if (d > out - 1.4) { if (abs(b - 2) < 0.9 && abs(x - 3.2) < 1.8) return abs(x - 3) < 0.7 ? 'dark' : 'gold'; if (abs(b + 4.6) < 0.7 && x < 2.4) return 'dark'; if (b > 5 && b < 6.2) return 'gold'; }
    return chance(floor(u / 2), floor(y / 2), kind) > 0.62 ? 'lime' : 'moss';
  }
  return null;
}
// a basket of maize, one of cocoa, and a painted jar as tall as both
function harvest(u, y, d) {
  for (const [a, R, h, ink] of [[8.6, 6.8, 13, 'yellow'], [39, 7, 14, 'orange']]) {
    const q = hypot(u - a, d - 7.6);
    if (q < 7.4 && y < h) { const r = R - 1.6 + 1.6 * y / h; if (q > r) continue; return y > h - 1.4 ? 'brown' : q < r - 1.2 && y > h - 3 ? null : (floor(atan2(d - 7.6, u - a) * 4 + 20) + floor(y / 1.6)) % 2 ? 'wood' : 'copper'; }
    if (y >= h - 3) for (let i = 0; i < 6; i++) { const t = i * 1.05 + 0.3, s = i < 5 ? 3.4 : 0, x = u - a - s * cos(t), z = d - 7.6 - s * sin(t), up = y - h - 0.4 - i * 0.3; if (hypot(x / 1.5, z / 1.5, up / (a < 20 ? 4.6 : 2.4)) < 1) return a < 20 ? up < -1 ? 'lime' : ink : (i % 2 ? ink : 'brown'); }
  }
  const q = hypot(u - 24, d - 7.6), r = y < 2 ? 4 : y < 18 ? 4 + 3 * sin((y - 2) / 16 * PI * 0.8) : y < 24 ? 3.2 : y < 27 ? 3.2 + (y - 24) * 0.8 : 0;
  if (q < r) return y > 25 && q < r - 1.4 ? 'dark' : y > 8 && y < 13 ? floor(atan2(d - 7.6, u - 24) * 3 + y / 1.6 + 20) % 2 ? 'pale' : 'red' : abs(y - 15) < 0.8 || abs(y - 6) < 0.8 ? 'dark' : 'copper';
  return y > 19 && y < 25 && abs(d - 7.6) < 0.8 && abs(hypot(abs(u - 24) - 3.4, y - 22) - 2.2) < 0.7 && abs(u - 24) > 3 ? 'copper' : null;
}
// ---------------------------------------------------------------- the End
// two shell boxes, one on the other, the upper one's lid lifted on a glow
function shells(u, y, d) {
  for (const [a, b, open] of [[15, 0, 0], [17, 15, 3]]) {
    const x = abs(u - a), z = abs(d - 7.4), t = y - b, r = max(x, z); if (t < 0 || t > 14 + open || r > 7.2 + (a < 16 ? 1 : 0) && x > 13) continue;
    const w = b ? 9 : 12, e = min(w - x, 7 - z); if (e < 0) continue;
    if (t < 6) return t < 1 && e < 1 ? null : e < 1.6 || t < 1.4 ? min(x > w - 3 ? 0 : 9, z > 4 ? 0 : 9) || t > 4.6 ? 'mauve' : 'plum' : null;
    if (t < 6 + open) return x < 3 && z < 3 ? 'pale' : e > 1.4 && t < 7.4 ? 'purplelight' : null;
    const l = t - 6 - open; if (e < max(0, l - 5) * 0.9) return null;
    return l < 1.2 && x < w - 3 ? 'plum' : x < 3 && l > 5.6 ? 'plum' : l > 5 && floor(u / 3) % 2 ? 'purple' : 'mauve';
  }
  return null;
}
// a pair of folded wings on a stand of pale stone, a pearl over them
function wings(u, y, d) {
  const x = abs(u - 16), z = d - 7;
  if (y < 4) return x < 10 - (y > 2 ? 2 : 0) && abs(z) < 6 - (y > 2 ? 1.4 : 0) ? y > 2 ? 'gold' : 'body' : null;
  if (x < 1.2 && abs(z + 2) < 1.2 && y < 40) return 'plum';
  if (hypot(x, y - 42.6, z + 1) < 3.2) return 'purplelight';
  if (hypot(x, z + 1) < 3 && y > 38.4 && y < 40.4) return 'gold';
  const t = (39 - y) / 31, W = t < 0 || t > 1 ? -1 : t < 0.25 ? 4 + 32 * t : 12 + 3 * sin((t - 0.25) / 0.75 * PI) - 7 * (t - 0.25), c = x - 1.4;
  if (c > 0 && x < W && abs(z - 0.4 + (x / 8) ** 2) < 1.1) { const f = floor((x + (39 - y) * 0.36) / 2.4); return x > W - 1.2 ? 'plum' : f % 3 === 0 ? 'mauve' : f % 3 === 1 ? 'lilac' : 'purple'; }
  return null;
}
// ---------------------------------------------------------------- a bunker
// a field radio on a steel desk: dials, a lit band, a microphone, an aerial and a map on the wall
function radio(u, y, d) {
  const e = min(u - 1, 47 - u);
  if (e < 0) return null;
  if (y < 12) return y > 10.4 ? d < 14 ? 'gray' : null : e < 11 && d < 12.6 ? d > 11.6 && y % 5 < 0.9 ? 'dark' : d > 11.6 && y % 5 > 2 && y % 5 < 3 && abs(e - 5.5) < 2 ? 'iron' : 'body' : d < 1.4 ? 'dark' : null;
  if (u > 30 && d < 1.2 && y > 15 && y < 30) return u > 45 || u < 31.4 || y < 16.2 || y > 28.8 ? 'dark' : abs(u - 38 - 3 * sin(y * 0.7)) < 0.6 ? 'red' : chance(u / 4, y / 4, 6) > 0.55 ? 'moss' : 'sand';
  if (abs(u - 5) < 0.6 && abs(d - 4) < 0.6 && y < 31.6) return 'iron';
  if (u > 2 && u < 28 && y < 25 && d > 1 && d < 10) {
    if (d < 9) return min(u - 2, 28 - u, 25 - y) < 1 ? 'dark' : 'green';
    for (const [a, b, r] of [[7, 20, 2.6], [23, 20, 2.6], [7, 15, 1.4], [11, 15, 1.4], [23, 15, 1.4]]) { const q = hypot(u - a, y - b); if (q < r) return r > 2 ? q > 1.9 ? 'iron' : abs(u - a - (y - b)) < 0.7 ? 'red' : 'pale' : 'iron'; }
    return u > 11 && u < 19 && y > 18 && y < 22 ? floor(u) % 3 === 0 ? 'amberlight' : 'yellow' : u > 14 && u < 20 && y < 17 && y > 13 && floor(y) % 2 ? 'dark' : null;
  }
  const q = hypot(u - 34, d - 9); return y < 13 && q < 2.6 ? 'dark' : y < 18 && q < 0.7 ? 'iron' : hypot(q, y - 19.4) < 1.8 ? 'iron' : u > 39 && u < 45 && d > 5 && d < 11 && y < 14.6 ? y > 13.8 ? 'pale' : 'brown' : null;
}
// steel shelves of tins, water and a lamp
function rations(u, y, d) {
  const x = abs(u - 16), e = 15 - x;
  if (e < 0 || d > 11) return null;
  const s = floor(y / 15), t = y - 15 * s;
  if (e < 1.4 && (d < 1.4 || d > 9.6)) return y < 46 ? 'iron' : null;
  if (t < 1.2 && y < 47) return 'gray';
  if (s > 2 || d < 1) return s < 3 && x + (t - 7) < 1 && x + (t - 7) > -0.6 ? 'iron' : null;
  if (s === 0) { for (const [a, ink] of [[8.6, 'green'], [22.6, 'red']]) if (abs(u - a) < 5 && d > 2 && d < 9.4) return t < 10 ? abs(abs(u - a) - (t - 5.6)) < 0.7 && d > 8.6 ? null : ink : t < 12 && abs(u - a + 2.6) < 1.2 && abs(d - 5.6) < 1.2 ? 'dark' : t < 12.6 && abs(u - a - 1) < 2.6 && abs(d - 5.6) < 0.8 && (t > 11.6 || abs(abs(u - a - 1) - 2) < 0.6) ? ink : null; return null; }
  if (s === 1) { const g = floor((u - 2) / 4.7), r = floor((t - 1.2) / 4.4), a = u - 2 - g * 4.7 - 2.35, b = t - 1.2 - r * 4.4; if (g < 0 || g > 5 || r > 1 || r && chance(g, 4, 8) > 0.7) return null; for (const c of [3.4, 7.8]) if (hypot(a, d - c) < 2) return b < 0.6 || b > 3.6 ? b > 4.2 ? null : 'iron' : ['red', 'yellow', 'pale', 'green', 'orange'][floor(chance(g, r, 3) * 5)]; return null; }
  for (const a of [7, 13]) { const q = hypot(u - a, d - 6); if (q < 2.7 && t < 8) return q < 2 && t > 2 ? 'water' : 'glass'; if (q < 1.4 && t < 9.4) return 'sky'; }
  const q = hypot(u - 23.5, d - 6); return t < 3.6 && q < 3.4 ? 'red' : t < 8.4 && q < 2.4 ? q < 1.3 ? 'amberlight' : 'glass' : t < 10 && q < 3 ? 'red' : t < 13 && abs(d - 6) < 0.6 && abs(hypot(u - 23.5, t - 9.6) - 3) < 0.5 ? 'iron' : null;
}
// ---------------------------------------------------------------- the Nether
// a black trough of fire on a stepped foot
function forge(u, y, d) {
  const e = min(u - 1, 47 - u), z = min(d - 1, 14 - d);
  if (e < 0) return null;
  if (y > 14) { const h = 15 + 9 * chance(u / 3, 5, d / 3) * (1 - abs(u - 24) / 24); return z > 3 && e > 6 && y < h ? y > h - 2.5 ? 'amberlight' : 'orangelight' : null; }
  if (z < 0 || y < 9 && z < (9 - y) * 0.3) return null;
  if (y < 2) return 'dark';
  if (e > 3 && z > 2 && y > 11) return y < 13 ? 'orangelight' : null;
  return y > 12 ? 'body' : floor(u / 6) % 2 && y > 4 && y < 9 && z < 3.4 && abs(u % 6 - 3) < 1 ? 'redlight' : 'red';
}
// skulls on two shelves, their eyes lit
function skulls(u, y, d) {
  const e = min(u - 1, 31 - u);
  if (e < 0 || d > 11 || y > 31) return null;
  if (e < 1.6 && d < 10 || y < 2 || y > 14.6 && y < 16.4 || y > 29.6) return y < 2 || y > 29.6 || e < 1.6 ? 'dark' : 'brown';
  if (d < 1) return 'dark';
  const r = y > 16 ? 1 : 0, t = y - (r ? 16.4 : 2);
  for (const a of r ? [8.5, 23.5] : [16]) {
    const x = abs(u - a), h = hypot(x / 4.4, (t - 6) / 4, (d - 5.4) / 4.6);
    if (h < 1) { if (d > 8 && t > 4.6 && t < 6.8 && x > 0.9 && x < 3) return d > 8.4 ? null : 'redlight'; return d > 8 && x < 0.6 && t > 3 && t < 4.4 ? 'dark' : 'pale'; }
    if (t < 3.6 && x < 2.8 && d > 3 && d < 9) return d > 8 && t > 1 && t < 2.6 && floor(x + 0.5) % 2 ? 'dark' : 'pale';
  }
  for (const a of r ? [16] : [6, 26]) { const q = hypot(u - a, d - 6); if (t < 7 && q < 1.4) return 'red'; if (t >= 7 && t < 9.6 && q < 1.1 - (t - 7) * 0.3) return 'amberlight'; }
  return null;
}
// ---------------------------------------------------------------- magic
// a cauldron on a fire, its brew glowing, with a hook and a spoon
function cauldron(u, y, d, ink = 'greenlight') {
  const q = hypot(u - 16, d - 7.5), R = y < 5 ? 0 : 6.9 * Math.sqrt(max(0, 1 - ((y - 12) / 7.6) ** 2)) + (y > 16 ? 1.2 : 0);
  if (y < 4) { if (q < 5 && y < 1 + chance(u / 2, 2, d / 2) * 3.5) return chance(u, y, d) > 0.4 ? 'orangelight' : 'redlight'; }
  if (y < 7) for (const [a, c] of [[11, 4], [21, 4], [11, 11], [21, 11]]) if (abs(u - a) < 1 && abs(d - c) < 1) return 'dark';
  if (y < 3 && q > 5 && q < 7.4) return floor(atan2(d - 7.5, u - 16) * 2.2 + 9) % 2 ? 'gray' : 'ash';
  if (y > 4 && y < 18.4 && q < min(R, 7.4)) return y > 15 && q < R - 1.6 ? y < 16.6 ? chance(u / 2, 3, d / 2) > 0.75 ? 'pale' : ink : null : y > 17 ? 'iron' : 'dark';
  for (const [a, b, c, r] of [[14, 18.4, 6, 1.3], [18, 20.6, 8, 1], [15.4, 23, 7.6, 0.8]]) if (hypot(u - a, y - b, d - c) < r) return ink;
  return abs(u - 19 - (y - 16) * 0.35) < 0.7 && abs(d - 5) < 0.7 && y > 14 && y < 27 ? 'wood' : null;
}
// a globe of rings round a small sun, with worlds on the middle one
function orrery(u, y, d) {
  const x = u - 16, b = y - 20.5, z = d - 8, q = hypot(x, z);
  if (y < 9) return q < (y < 1.6 ? 6.4 : y < 3 ? 4.6 : y > 7 ? 3 : 1.6) ? y < 1.6 || y > 7 ? 'body' : 'gold' : null;
  if (hypot(x, b, z) < 3.4) return 'amberlight';
  for (const [a, ink, s] of [[0.5, 'red', 1.7], [2.5, 'sky', 2.1], [1.45, 'lime', 1.4]]) if (hypot(x - 8 * cos(a), b, z - 6.2 * sin(a)) < s) return ink;
  if (abs(hypot(x, b) - 10.6) < 0.9 && abs(z) < 0.8) return 'gold';                          // (upright)
  if (abs(hypot(x / 8, z / 6.2) - 1) < 0.1 && abs(b) < 0.6) return 'copper';                 // (level)
  return abs(x) < 0.6 && abs(z) < 0.6 && abs(b) < 11 ? 'gold' : null;
}
// lit pearls in claws, on three stands of different height
function pearls(u, y, d) {
  for (const [a, h, R, ink] of [[8, 11, 3.4, 'purplelight'], [24, 18, 4.6, 'purplelight'], [40, 14, 3.4, 'bluelight']]) {
    const q = hypot(u - a, d - 7.5), t = y - h; if (q > 6.4) continue;
    if (y < 2) return max(abs(u - a), abs(d - 7.5)) < 5 ? 'ink' : null;
    if (t < -R * 0.1) { if (q < (t > -2 ? 3 : 2 + (y < 4 ? 1.4 : 0))) return y > 4 && floor(y) % 5 === 0 ? 'gold' : 'sand'; }
    const c = y - h - R; if (hypot(q, c) < R) return ink;
    if (c < R * 0.4 && c > -R && abs(hypot(q, c) - R - 0.5) < 0.6 && min(abs(u - a), abs(d - 7.5)) < 0.8) return 'plum';
  }
  return null;
}
// ---------------------------------------------------------------- halls
// a suit of armour on a stand, with a plume and a sword before it
function armour(u, y, d) {
  const x = u - 16, X = abs(x), z = d - 6;
  if (y < 2.4) return X < 8 && d < 13 ? 'brown' : null;
  if (X < 0.8 && d > 10.4 && d < 11.8 && y < 19) return y > 14 ? y > 17.4 ? 'gold' : 'brown' : 'iron';
  if (X < 3 && d > 10.4 && d < 11.8 && y > 13 && y < 14.4) return 'gold';
  if (y < 14) return X > 0.9 && hypot(X - 2.8, z) < (y < 4.4 || y > 8 && y < 10 ? 2.1 : 1.7) + (y < 4 && z > 0 ? 0.8 : 0) ? y > 8 && y < 9 ? 'gold' : 'iron' : null;
  if (y < 26) { const w = y < 17 ? 3.6 + (17 - y) * 0.7 : 3.4 + (y - 17) * 0.22; if ((X / w) ** 2 + (z / 3.4) ** 2 < 1) return y > 16 && y < 17.2 ? 'gold' : z > 1.4 && y > 18 && y < 24 && X < 2.2 ? 'accent' : 'iron'; }
  if (hypot(X - 6.6, (y - 24) * 0.9, z) < 2.4) return 'gold';
  if (y > 13.6 && y < 24 && hypot(X - 6.9 + (24 - y) * 0.16, z - (24 - y) * 0.3) < 1.4) return 'iron';
  if (y >= 26 && y < 32) { if (hypot(x, (y - 28.6) * 0.9, z) < 2.9) return z > 1 && y > 28 && y < 29.2 ? 'dark' : 'iron'; }
  return X < 0.8 && y > 30 && y < 34.6 && z < 1.6 && z > -4.6 && y < 34 - abs(z + 1) * 0.5 ? 'red' : null;
}
// a stone hearth with a log fire, tools of iron and a clock on the mantel
function hearth(u, y, d) {
  const x = abs(u - 24);
  if (x > 23 || y > 47) return null;
  if (y < 2) return d < 15 ? 'ash' : null;
  if (y > 25 && y < 28) return d < 13 ? 'brown' : null;
  if (y >= 28) { if (y < 34 && hypot(u - 24, max(0, y - 31)) < 3 && d > 4 && d < 8) return hypot(u - 24, y - 31) < 2 && d > 7 ? abs(u - 24) < 0.6 && y > 30.6 || abs(y - 31) < 0.6 && u > 24 ? 'dark' : 'pale' : 'brown'; for (const a of [8, 40]) { const q = hypot(u - a, d - 6.5); if (y < 29 ? q < 1.8 : y < 33 ? q < 0.9 : y < 35 && q < 0.7) return y < 29 ? 'gold' : y < 33 ? 'pale' : 'amberlight'; } return x < 15 - (y - 28) * 0.15 && d < 6 ? floor(y / 4) % 2 === floor((u + 1) / 7) % 2 ? 'gray' : 'ash' : null; }
  const open = x < 11 && y < 13 + Math.sqrt(max(0, 121 - x * x)) * 0.6;
  if (!open) return d < 11 && !(d > 10 && (floor(y / 4) * 4 + 0.4 > y - 0.6 || floor((u + (floor(y / 4) % 2) * 4) % 8) < 1)) ? chance(floor((u + (floor(y / 4) % 2) * 4) / 8), floor(y / 4), 2) > 0.6 ? 'ash' : 'gray' : null;
  if (d < 1.4) return 'dark';
  for (const [a, b, c, l] of [[24, 3.6, 5, 8], [23, 3.6, 9, 7.4], [25, 6.4, 7, 6.4]]) if (hypot(y - b, d - c) < 1.6 && abs(u - a) < l) return abs(u - a) > l - 1 ? 'wood' : 'brown';
  const h = 5 + (1 - x / 9) * 10 * (0.55 + 0.45 * chance(u / 2, 4, d / 3)); return x < 8 && d > 3 && d < 10 && y > 4 && y < h ? y > h - 2.6 ? 'amberlight' : 'orangelight' : null;
}
// ---------------------------------------------------------------- the sea
// an open shell with a lit pearl, among coral
function clam(u, y, d) {
  const x = u - 16, g = abs(sin(atan2(x, 5) * 7)) * 1.3;
  for (const [a, h, ink] of [[3.5, 12, 'rose'], [28.5, 15, 'orange'], [26, 8, 'purple']]) if (y < h && hypot(u - a - sin(y * 0.6 + a) * 1.2, d - 5) < 1.3 || y > h * 0.5 && y < h * 0.8 && abs(d - 5) < 0.9 && abs(abs(u - a) - (y - h * 0.5) * 0.7 - 0.6) < 0.8) return ink;
  if (hypot(x, y - 7.6, d - 8.4) < 3.3) return 'whitelight';
  const low = hypot(x / 11, (d - 7.5) / 7.2); if (y < 6 && low < 0.55 + y * 0.075 + g * 0.05) return y > 4 && low < 0.86 ? 'pink' : 'pale';
  const up = hypot(x / (11 + g * 0.6), (y - 5) / (15 + g)); if (y >= 5 && up < 1 && d < 4.4 - (up * 2.2) ** 2 * 0.3 + (y - 5) * 0.06 && d > 0.6) return d > 2.4 && up < 0.88 ? 'pink' : 'pale';
  return y < 1.4 && hypot(x / 14, (d - 7.5) / 7.4) < 1 ? 'sand' : null;
}
// a ship's wheel over an anchor, on boards
function helm(u, y, d) {
  const e = min(u - 1, 31 - u), x = u - 16, b = y - 20, q = hypot(x, b), g = atan2(b, x);
  if (e < 0 || y > 31.9) return null;
  if (d < 1.6) return e < 1.4 || y > 30.4 || y < 1.4 ? 'brown' : floor(y / 5) % 2 ? 'pale' : 'sand';
  if (d > 3 && d < 5) { if (q < 2.2) return 'gold'; if (q < 11 && (q > 6.4 && q < 8.4 || abs(sin(g * 4)) < 0.9 / max(1, q) * 1.6)) return q > 6.4 && q < 8.4 ? abs(sin(g * 4)) < 0.3 ? 'gold' : 'brown' : 'brown'; }
  if (q < 1.4 && d < 5) return 'iron';
  if (d < 6 || d > 8 || y > 13) return null;
  return abs(x) < 0.9 && y < 11 || abs(x) < 3.4 && y > 8 && y < 9.6 || abs(hypot(x, y - 7) - 6) < 1 && y < 5 || abs(hypot(x, y - 11.6) - 1.4) < 0.7 || abs(abs(x) - 5.6) < 1.5 && y > 4 && y < 6 ? 'dark' : null;
}
// ---------------------------------------------------------------- workshops, ships, towns
// a bench with drawers and a vice, tools on the board behind it
function tools(u, y, d) {
  const e = min(u - 1, 47 - u);
  if (e < 0 || y > 31) return null;
  if (y < 12) return y > 10 ? d < 14 ? 'wood' : null : u > 28 ? d < 12.6 && y > 0.6 ? 'accent' : d < 13.4 && y > 1 && y % 5 > 2.4 && y % 5 < 3.4 && abs(u - 37.5) < 3 ? 'iron' : null : e < 2 && d < 13 || y > 3 && y < 4.4 && d < 12 ? 'dark' : y < 9 && y > 4.4 && u > 8 && u < 20 && d > 3 && d < 11 ? 'red' : null;
  if (d < 1) return y > 13 ? e < 0.8 || y > 30 ? 'dark' : floor(u) % 3 === 0 && floor(y) % 3 === 0 ? 'dark' : 'ash' : null;
  if (y < 17 && u > 38 && u < 44 && d > 6) return y < 13.4 || d > 11 || d < 8.4 ? 'blue' : y > 14 && y < 15.4 && abs(u - 41) < 0.8 ? 'iron' : null;
  if (y < 15 && u > 5 && u < 13 && d > 6 && d < 10) return y > 14 && abs(u - 9) > 2 ? null : 'red';
  if (d > 2.4) return null;
  if (abs(u - 7) < 0.8 && y > 17 && y < 27) return 'wood'; if (abs(u - 7) < 3 && y > 25 && y < 28) return 'iron';                                    // hammer
  if (abs(u - 15) < 0.9 && y > 18 && y < 25) return 'iron'; if (hypot(u - 15, y - 26.4) < 2.4) return y > 26 && abs(u - 15) < 0.9 ? null : 'iron';          // spanner
  if (abs(u - 21.5) < (y < 22 ? 1.2 : 0.6) && y > 17 && y < 28) return y < 22 ? 'yellow' : 'iron';                                                       // screwdriver
  if (u > 26 && u < 37 && y > 21 && y < 21 + (u - 25) * 0.55) return 'iron'; return u >= 37 && u < 41 && y > 20 && y < 28 && !(u > 38 && u < 40 && y > 22 && y < 26) ? 'orange' : null;   // saw
}
// two space suits in lit bays
function suits(u, y, d) {
  const c = u < 16 ? 0 : 1, x = u - 16 * c - 8, X = abs(x), z = d - 6.5;
  if (y > 39) return null;
  if (X > 6.8 || y < 2 || y > 37) return d < 12 ? X > 7.4 && d > 11 ? 'line' : 'body' : null;
  if (d < 1) return X > 5.8 ? 'whitelight' : 'dark';
  if (y > 36) return X < 4 && d > 3 && d < 9 ? 'whitelight' : 'body';
  const t = y - 2;
  if (t < 12) return X > 0.4 && hypot(X - 2.2, z) < (t < 2.4 ? 2.1 : 1.8) ? t < 2.4 ? 'dark' : t > 6 && t < 7 ? 'accent' : 'pale' : null;
  if (t < 23) { if (hypot(X / 4, z / 3.2) < 1) return z > 2 && t > 16 && t < 20 && X < 2 ? (t > 18.4 ? x > 0 ? 'greenlight' : 'redlight' : 'dark') : t < 13.2 ? 'accent' : 'pale'; if (hypot(X - 5, z) < 1.6 && t > 12.6) return t < 14.4 ? 'dark' : t > 20 && t < 21 ? 'accent' : 'pale'; return X < 3 && z < -2 && d > 1 ? 'gray' : null; }
  const q = hypot(x, t - 26.6, z); return q < 4.3 ? z > 1.6 && X < 2.9 && abs(t - 26.6) < 2.2 ? 'orange' : 'pale' : null;
}
// a drinks machine, its window lit
function vending(u, y, d) {
  const e = min(u - 5, 27 - u);
  if (e < 0 || y > 31.9 || d > 13) return null;
  if (y < 1) return e > 1 && d < 12 ? 'dark' : null;
  const w = u > 7 && u < 20 && y > 9 && y < 27;
  if (w && d > 5) { if (d > 12) return u < 8 || u > 19 || y < 10 || y > 26 ? 'dark' : null; if (d < 6) return 'whitelight'; const t = (y - 10) % 5.4, g = floor((u - 8) / 2.8); return t < 0.8 ? 'gray' : t < 4.4 && hypot(u - 8 - g * 2.8 - 1.4, d - 9.4) < 1.2 && g < 4 ? t > 3.6 ? 'iron' : ['red', 'blue', 'lime', 'orange', 'purple'][(g + floor((y - 10) / 5.4) * 2) % 5] : null; }
  if (d < 12) return u > 7 && u < 20 && y > 3 && y < 7 && d > 8 ? null : 'accent';
  if (u > 7 && u < 20 && y > 3 && y < 7) return null;
  if (u > 21 && u < 25.6) return y > 19 && y < 24 ? 'bluelight' : y > 12 && y < 18 && floor(y) % 2 ? 'pale' : y > 9 && y < 10.4 ? 'dark' : 'accent';
  return y > 28 && y < 31 && e > 2 ? 'pale' : 'accent';
}
// a counter with a sink, cups and a coffee machine under a shelf
function kitchen(u, y, d) {
  const e = min(u - 1, 47 - u);
  if (e < 0 || y > 31) return null;
  if (y < 12) return y < 1.4 ? d < 11 ? 'dark' : null : y > 10.6 ? u > 28 && u < 41 && d > 4 && d < 11 && y > 11.2 ? 'iron' : d < 14 ? 'pale' : null : d < 12 ? 'accent' : d < 12.8 && u % 15.4 > 0.8 ? 'accent' : d < 13.6 && y > 8 && y < 9 && abs(u % 15.4 - 8) < 2.6 ? 'iron' : null;
  if (abs(u - 34.5) < 0.7 && (d > 2 && d < 3.4 && y < 18 || y > 16.8 && y < 18 && d > 2 && d < 7.4 || d > 6.2 && d < 7.4 && y > 15.6 && y < 18)) return 'iron';
  if (u > 5 && u < 14 && d > 2 && d < 10 && y < 22) return y > 13.4 && y < 18.4 && d > 5.4 ? hypot(u - 9.5, d - 7.6) < 1.5 && y < 16 ? 'pale' : null : d > 9 && y > 19.4 && y < 21 && abs(u - 9.5) < 2.4 ? u < 9 ? 'redlight' : 'iron' : 'dark';
  for (const [a, ink] of [[18, 'orange'], [22, 'sky']]) if (y < 14.6 && hypot(u - a, d - 8) < 1.6) return y > 14 && hypot(u - a, d - 8) < 0.9 ? 'brown' : ink;
  if (y > 25 && y < 26.2) return d < 7 ? 'wood' : null;
  if (y > 24 && y <= 25 && d > 4 && d < 5.4 && e > 3) return 'lamp';
  if (y >= 26.2) for (const [a, h, r, ink] of [[6, 3.6, 1.8, 'pale'], [11, 3.6, 1.8, 'sky'], [30, 4.4, 2, 'orange'], [35, 4.4, 2, 'red'], [40, 4.4, 2, 'yellow']]) if (y < 26.2 + h && hypot(u - a, d - 3.6) < r) return y > 25.4 + h && a > 20 ? 'brown' : ink;
  return y > 26 && y < 28.4 && hypot(u - 20.5, d - 3.6) < 1.6 ? 'copper' : y >= 28 && y < 31 && hypot(u - 20.5, y - 29, d - 3.6) < 2.1 ? 'green' : null;
}

export const FURNITURE = {
  rack: [2, 2, rack], vats: [3, 3, vats], boiler: [3, 2, boiler], garden: [3, 2, (u, y, d) => vivarium(u, y, d, false)], aquarium: [3, 2, (u, y, d) => vivarium(u, y, d, true)],
  lockers: [2, 2, lockers], crates: [3, 2, crates], chest: [2, 1, (u, y, d) => chest(u, y, d, false)], coffer: [2, 1, (u, y, d) => chest(u, y, d, true)],
  books: [2, 3, (u, y, d) => shelves(u, y, d, 'books')], scrolls: [2, 2, (u, y, d) => shelves(u, y, d, 'scrolls', 31)], flasks: [2, 2, (u, y, d) => shelves(u, y, d, 'flasks', 31)], jars: [2, 3, (u, y, d) => shelves(u, y, d, 'jars', 35)],
  arms: [2, 2, arms], showcase: [2, 2, showcase], sofa: [3, 1, sofa],
  gauges: [3, 2, gauges], gears: [3, 2, gears], stove: [2, 2, stove], mummy: [2, 3, mummy], offerings: [3, 2, offerings], forge: [3, 2, forge], skulls: [2, 2, skulls],
  cauldron: [2, 2, cauldron], orrery: [2, 2, orrery], pearls: [3, 2, pearls], armour: [2, 3, armour], hearth: [3, 3, hearth], clam: [2, 2, clam], helm: [2, 2, helm],
  tubes: [3, 3, tubes], glyphs: [3, 2, glyphs], powercore: [3, 2, powercore], pylon: [2, 3, pylon], crystal: [3, 3, crystal],
  sunstone: [3, 3, sunstone], serpents: [3, 2, serpents], drums: [3, 2, drums], masks: [2, 3, masks], harvest: [3, 2, harvest],
  shells: [2, 2, shells], wings: [2, 3, wings], radio: [3, 2, radio], rations: [2, 3, rations],
  ...WORKS_FURNITURE,
  tools: [3, 2, tools], suits: [2, 3, suits], vending: [2, 2, vending], kitchen: [3, 2, kitchen],
};

// ---------------------------------------------------------------- what suits a theme, and a room by its name
export const KITS = [                                                  // (5 or 6 each)
  [/tomb$/i, ['mummy', 'jars', 'offerings', 'coffer', 'scrolls']],
  [/nether/i, ['forge', 'skulls', 'arms', 'cauldron', 'chest']],
  [/end city/i, ['pearls', 'wings', 'showcase', 'shells', 'orrery']],
  [/arcane|alchemist/i, ['cauldron', 'flasks', 'books', 'orrery', 'showcase']],
  [/castle|keep|timber/i, ['hearth', 'arms', 'books', 'armour', 'crates', 'chest']],
  [/brass/i, ['orrery', 'gears', 'books', 'gauges', 'boiler']],
  [/steam/i, ['boiler', 'gears', 'stove', 'gauges', 'crates', 'books']],
  [/tidecaller/i, ['clam', 'aquarium', 'helm', 'showcase', 'chest']],
  [/bunker/i, ['radio', 'rations', 'lockers', 'tools', 'crates']],
  [/industrial|warehouse/i, ['vats', 'tools', 'crates', 'gauges', 'lockers', 'rack']],
  [/station/i, ['suits', 'rack', 'vats', 'garden', 'lockers']],
  [/cityscape|utopia/i, ['sofa', 'kitchen', 'garden', 'vending', 'books', 'aquarium']],
  [/tomb world/i, ['glyphs', 'crystal', 'powercore', 'pylon', 'tubes']],
  [/temple/i, ['sunstone', 'masks', 'serpents', 'drums', 'harvest']],
  [/brick foundry/i, ['moulds', 'anvil', 'patterns', 'coal', 'valves', 'forge']],
  [/modern factory/i, ['cabinet', 'conveyor', 'trolley', 'bottles', 'manifold', 'lockers']],
  [/(?:)/, ['vats', 'rack', 'garden', 'lockers', 'vending', 'sofa']],
];
const OLD = /tomb|temple|nether|end city|arcane|alchemist|castle|keep|timber|tidecaller/i;
// (new: only where there are machines; old: only where there are none)
const ROOMS = [[/server|computer/i, ['rack'], ['books']], [/librar|archive|study|scriptorium/i, ['books'], ['books', 'scrolls']], [/armou?r|guard|barrack|security/i, ['lockers'], ['arms']], [/vault|treasur/i, ['chest'], ['coffer', 'chest']], [/stor|warehouse|loading/i, ['crates'], ['crates', 'chest']], [/lounge|lobby|reception|quarters|living/i, ['sofa', 'aquarium', 'vending'], ['hearth', 'books']], [/kitchen|canteen|mess|dining/i, ['kitchen', 'vending'], ['hearth', 'crates']], [/workshop|repair|assembl|machine/i, ['tools'], ['crates']], [/lab|chem|fluid|process/i, ['vats', 'garden', 'rack'], ['flasks', 'books']]];
// The looks to pick from in place of the theme's own, for furniture, desks, chairs and beds: [choice, name, a theme with that look]
export const FURNITURE_LOOKS = [['lab', 'Laboratory', 'White lab'], ['station', 'Space station', 'Space station'], ['home', 'Modern home', 'Cityscape'], ['workshop', 'Workshop', 'Dark industrial'], ['bunker', 'Bunker', 'Deep bunker'], ['foundry', 'Foundry', 'Brick foundry'], ['works', 'Modern factory', 'Modern factory'], ['steam', 'Steam', 'Steam era'], ['brass', 'Brass and clockwork', 'Brass'],
  ['castle', 'Castle', 'Castle'], ['magic', 'Magic', 'Arcane'], ['nether', 'Nether', 'Nether fortress'], ['end', 'The End', 'End city'], ['sea', 'Under the sea', 'Tidecaller'], ['desert', 'Desert tomb', 'Desert tomb'], ['world', 'Tomb world', 'Tomb world'], ['jungle', 'Jungle temple', 'Jungle temple']];
// the theme and layout a plan's furniture is made to suit: with a look of its own, that one's, whatever the layout
export const furnishedAs = cfg => { const q = FURNITURE_LOOKS.find(l => l[0] === cfg.furnitureLook); return q ? [q[2], ''] : [cfg.preset, cfg.style]; };
export function furnitureFor(theme, style, name) {
  const tomb = /tomb|pyramid|necropolis/.test(style || ''), key = theme || '', plain = !KITS.slice(0, -1).some(q => q[0].test(key));
  const kit = plain && tomb ? KITS[0][1] : plain && style === 'castle' ? KITS[4][1] : KITS.find(q => q[0].test(key))[1], old = OLD.test(key) || plain && (tomb || style === 'castle');
  const works = tomb ? 0 : /brick foundry/i.test(key) ? 1 : /modern factory/i.test(key) ? 2 : 0, shop = works && WORKS_ROOMS.find(q => q[0].test(name || ''));
  if (shop) return [...new Set([...shop[works], ...kit])];
  const own = /tomb|temple/i.test(key) || tomb ? null : ROOMS.find(q => q[0].test(name || ''));
  return own ? [...new Set([...own[old ? 2 : 1], ...kit])] : kit;
}

// ---------------------------------------------------------------- benches outside, 3 blocks wide: planks on iron, a stone slab, or a white shell with a line of light
export function bench(u, y, d, kind) {
  const e = min(u - 2, 46 - u);
  if (e < 0) return null;
  if (kind === 'stone') return y < 6 ? e > 3 && e < 9 && d > 3 && d < 12 && !(y > 1.4 && y < 4.6 && (e < 4 || e > 8)) ? 'body' : null : y < 8.6 ? d > 1 && d < 14 && !(y > 7.8 && (e < 1 || d < 2 || d > 13)) ? 'body' : null : null;
  if (kind === 'modern') return y < 2 ? e > 3 && d > 3 && d < 11 ? 'dark' : null : y < 3 ? e > 1.5 && d > 2 && d < 13 ? d > 11.8 ? 'line' : 'pale' : null : y < 6.5 ? d < 14 ? 'pale' : null : y < 7.5 ? e > 1.4 && d > 4 && d < 13 ? 'accent' : d < 14 ? 'pale' : null : y < 15 && d < 4 - (y - 7) * 0.2 ? 'pale' : null;
  if (y < 7) return e > 2 && e < 4 && (d > 2 && d < 4 || d > 11 && d < 13 || y > 5.6 && d > 2 && d < 13) ? 'dark' : null;
  if (y < 8.2) return d > 3 && d < 14 && d % 3 < 2.2 ? 'wood' : null;
  if (e > 2 && e < 4 && d < 2 && y < 16) return 'dark';
  if (e > 1 && e < 3 && y > 11 && y < 12.4 && d > 2 && d < 13 || e > 1 && e < 3 && y < 12 && d > 11 && d < 13) return 'dark';
  return d > 1.4 && d < 3 && (y > 9.4 && y < 11.4 || y > 12.6 && y < 15) ? 'wood' : null;
}
export const benchFor = theme => /tomb$|temple|nether|end city|castle|keep|arcane|tidecaller/i.test(theme || '') ? 'stone' : /lab|station|utopia|cityscape|tomb world|modern factory/i.test(theme || '') ? 'modern' : 'wood';

// ---------------------------------------------------------------- flowers in boxes: under a window, hanging on the wall, and along a railing, standing. n blocks long
const FLOWERS = { any: ['red', 'yellow', 'pink', 'pale'], green: ['lime', 'moss', 'green', 'lime'] };
export function flowers(u, y, d, W, deep, kind) {                      // (y up from the earth)
  const g = floor(u / 4), r = floor(d / 4), x = u - g * 4 - 2, z = d - r * 4 - 2, k = chance(g, 1, r), h = 2.5 + chance(g, 3, r) * 3.6;
  if (u < 1 || u > W - 1 || d < 1 || d > deep - 1) return null;
  if (y > h) return y < h + 1.8 && hypot(x, z) < 1.7 ? hypot(x, z) < 0.7 && y > h + 0.8 ? 'gold' : FLOWERS[kind][floor(k * 4) % 4] : null;
  return y < 2.6 ? chance(u / 1.5, y, d / 1.5) > 0.3 ? k > 0.6 ? 'lime' : 'moss' : null : hypot(x, z) < 0.7 ? 'lime' : null;
}
// y up from the bottom of the block under the window; trail: leaves hang from its front
export function windowBox(u, y, d, n, box, trail) {
  const W = 16 * n, e = min(u - 1, W - 1 - u);
  if (y > 8 && y < 15) return e < 0 || d > 8 ? trail && d > 8 && d < 10 && e > 0 && trailing(u, 15 - y, 1) || null : y > 14 ? min(e, d, 8 - d) < 1.2 ? box : null : y > 13 && min(e, 8 - d) > 1.2 ? 'brown' : y > 13 || y < 12 || e > 0.8 && d < 7.2 ? box : null;
  if (y > 14) return e > 0.6 && d < 8 ? flowers(u, y - 14, d, W, 8, 'any') : null;
  if (y > 5 && [4, W - 4].some(a => abs(u - a) < 0.9) && d < (y - 4) * 1.7) return 'dark';
  return trail && d > 7 && d < 10 && e > 0 ? trailing(u, 15 - y, 1) : null;
}
// strands of leaves, t down from the edge
const trailing = (u, t, seed) => { const g = floor(u / 3.2), l = 4 + chance(g, seed, 7) * 13, x = u - g * 3.2 - 1.6; return t < l && abs(x + sin(t * 0.8 + g)) < 1.5 - t / l * 0.6 ? floor(t / 2 + g) % 3 ? 'moss' : 'lime' : null; };
// leaves and flowers that hang over the edge of an opening, t down from the floor, on the side of it at d = 0. n blocks long
export function cascade(u, t, d, n) {
  const g = floor(u / 4), k = chance(g, 5, 2), l = 12 + k * 32, x = u - g * 4 - 2, out = 1.5 + 2.4 * (1 - t / l) + 0.7 * sin(t * 0.5 + g * 2);
  if (t > l || u < 0.5 || u > 16 * n - 0.5 || abs(x + sin(t * 0.45 + g * 1.7)) > 2.4 - 1.5 * t / l || d > out + 0.8) return null;
  if (d < out - 2.2 && t > 3) return null;
  const q = chance(u / 2, t / 2, d); return q > 0.93 ? ['pink', 'pale', 'lilac'][g % 3] : q > 0.6 ? 'lime' : 'moss';
}
export function planter(u, y, d, n, box, line) {
  const W = 16 * n, e = min(u - 0.5, W - 0.5 - u, d - 2, 13 - d);
  if (e < 0) return null;
  if (y < 8) return y < 1 ? e > 1 ? 'dark' : null : y > 7 && e > 1.4 ? null : y > 6 && e > 1.4 ? 'brown' : y > 4 && y < 5 && e < 0.9 ? line : box;
  return flowers(u, y - 7, d - 2, W, 11, 'any');
}
