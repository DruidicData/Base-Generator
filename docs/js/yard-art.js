// What stands in a works' yard, as a sculpture: a hyperbolic cooling tower on its raking legs over a basin of water, and the pipe that joins two of them.
// Written once and given two ways (SCULPTING.md): as grids of LittleTiles detail, and in whole blocks and ArchitectureCraft's curves. Plain JavaScript, no
// browser APIs: the in-game mod runs it too.
import { bigGrid, roundBand } from './art-grid.js';
import { fitShapes } from './fitshapes.js';
import { block, circle, drum, hoop, lathe, limb, tube, wrap } from './grand-kit.js';

const { PI, abs, cos, hypot, max, min, round, sin, sqrt } = Math, TAU = 2 * PI;

// ---- a cooling tower D blocks across its foot (odd), its middle in the block (0, 0, 0), which is the first layer over the ground
// its measures in blocks: R: of the foot, legs: how high the shell starts, h: where it ends, at(y): how far out it stands y blocks up
export function towerOf(D) {
  const R = (D - 1) / 2 + 0.5, legs = D > 13 ? 4 : 3, h = round(1.34 * D), neck = 0.6 * (R - 0.6), yn = legs + (h - legs) * 0.74, c = (yn - legs) / sqrt(((R - 0.6) / neck) ** 2 - 1);
  return { D, R, legs, h, at: y => neck * sqrt(1 + ((y - yn) / c) ** 2) };
}
// fine: its basin's rim, legs, shell, gallery and ladders
function towerParts(t) {
  const { R, legs, h, at } = t, u = 16, Y = y => y * u - 8, prof = (off, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const y = legs + (h - legs) * i / n; return [Y(y), at(y) * u + off]; }), foot = at(legs) * u, top = at(h) * u, n = 2 * round(R * 1.35);
  const r = y => at((y + 8) / u) * u;
  return [
    // the gallery round the top, its railing and its lamps
    ...circle(8, g => { const a = g + PI / 8, x = cos(a), z = sin(a), q = top + 5; return [drum([x * q, Y(h) + 9, z * q], [0, 1, 0], 2.2, 2, 'redlight')]; }),
    hoop([0, Y(h) + 6, 0], [0, 1, 0], top + 6, 1, 1, 'accent'), ...circle(n, a => { return [limb([[cos(a) * (top + 6), Y(h) - 6, sin(a) * (top + 6), 1], [cos(a) * (top + 6), Y(h) + 6, sin(a) * (top + 6), 1]], 'iron')]; }),
    hoop([0, Y(h) - 7, 0], [0, 1, 0], top + 3, 5, 1.5, (g, o, q) => q > 3.4 ? 'dark' : 'iron'),
    // a ladder up each end, standing off the shell
    ...[1, -1].flatMap(s => [-4, 4].map(z => limb(Array.from({ length: 11 }, (_, i) => { const y = Y(legs - 2.4 + (h - legs + 2) * i / 10); return [s * (r(max(y, Y(legs))) + 8), y, z, 1.7]; }), 'dark'))),
    ...[1, -1].map(s => ({ lo: [s > 0 ? 0 : -foot - 11, Y(legs - 2.4), -4], hi: [s > 0 ? foot + 11 : 0, Y(h) - 8, 4], at: (x, y, z) => abs(z) < 4 && wrap(y / 8) < 0.26 && abs(abs(x) - r(max(y, Y(legs))) - 8) < 2 ? 'iron' : null })),
    // what shows down the top and through the legs: the packing with its light
    { ...lathe(0, 0, [[Y(legs) + 10, foot - 9], [Y(legs) + 18, foot - 9]], (x, y, z) => wrap(x / 16) < 0.3 || wrap(z / 16) < 0.3 ? 'dark' : hypot(x, z) < foot * 0.5 && wrap(x / 64 + 0.5) < 0.3 && wrap(z / 64 + 0.5) < 0.3 ? 'glow' : 'iron'), coarse: true },
    lathe(0, 0, prof(-9), 'none'),
    // the shell: rings where one pour of it meets the next, fine ribs, a band of the accent under the rim
    lathe(0, 0, [[Y(h) - 10, top + 2], [Y(h), top + 2]], 'ash'), lathe(0, 0, [[Y(legs), foot + 4], [Y(legs) + 12, foot + 3]], (x, y, z, g) => wrap(g * n) < 0.12 ? 'dark' : 'ash'),
    lathe(0, 0, prof(0), (x, y) => { const d = Y(h) - y; return d > 20 && d < 44 || d > 62 && d < 74 ? 'accent' : d > 90 && wrap(d / 48) < 0.05 ? 'ash' : 'body'; }),
    // the legs, in pairs that lean together, on the basin's rim
    ...circle(n, g => [-1, 1].map(s => { const a = g + PI / n, b = a + s * TAU / n / 2; return limb([[cos(b) * (R * u - 9), 0, sin(b) * (R * u - 9), 4], [cos(a) * (foot - 4), Y(legs) + 2, sin(a) * (foot - 4), 3.6]], 'ash'); })),
    { lo: [-R * u, -8, -R * u], hi: [R * u, 6, R * u], at: (x, y, z) => { const q = hypot(x, z); return q > R * u || q < R * u - 16 ? null : y > 3 ? 'dark' : wrap(y / 8) < 0.2 ? 'ash' : 'pale'; } },
  ];
}
// The same tower in whole blocks, with eight flat sides and no step anywhere: sides and corners both lean one in for one up, which the shapes meet in exactly, close together at the foot and further
// apart above, with a lip that flares out again
export function tapers(D) {
  const { legs, h, at } = towerOf(D), foot = round(at(legs) - 0.5) + 0.5, neck = round(at(h * 0.8) - 0.5) + 0.5, drop = foot - neck, wide = round((foot + neck) / 2 * 0.414 - 0.5) + 0.5, room = h - 6 - legs - drop;
  const gap = Array.from({ length: drop }, (_, i) => i * (i + 1) / 2), sum = gap.reduce((a, b) => a + b, 0) + drop, lean = new Set(); let y = legs, g = 0;
  for (let i = 0; i < drop; i++) { g += gap[i]; lean.add(legs + i + round(room * g / sum)); }
  const a = [foot]; for (; y < h; y++) a.push(a[a.length - 1] - (lean.has(y) ? 1 : 0) + (y === h - 2 ? 1 : 0));
  return q => { const j = max(0, min(a.length - 2, Math.floor(q) - legs)), e = a[j] + (a[j + 1] - a[j]) * max(0, min(1, q - legs - j)); return [e, e + wide]; };
}
export const towerGrid = D => bigGrid(`cooling|${D}`, () => towerParts(towerOf(D)), { cut: 2, twin: 'xz' });
// in blocks: [{ i, j, k, name, shape }], the parts being the palette's
export function towerBlocks(D) {
  const { R, legs, h } = towerOf(D), out = [], o = [8, 8, 8], band = (a, inner, j, name) => { for (const c of roundBand({ a: [a, a], inner: inner && [inner, inner], axis: 1, mid: [0, 0, 0], half: 8, o, ink: () => 'body' })) out.push({ i: c.i, j, k: c.k, name: typeof name === 'function' ? name(c.i, c.k) : name, shape: c.shape }); }, half = v => round(v * 2) / 2;
  band(R, R - 1, 0, 'base');
  const f = tapers(D), [foot, edge] = f(legs), e = foot - 0.5, u = edge - foot - 0.5, mid = round((e + u) / 2), posts = new Set();
  for (const [p, q] of [[e, u], [u, e], [e, 0], [0, e], ...(e - u > 3 ? [[mid, mid]] : [])]) for (const s of [1, -1]) for (const c of [1, -1]) posts.add(`${s * p}|${c * q}`);
  for (const p of posts) { const [i, k] = p.split('|').map(Number); for (let j = 1; j < legs; j++) out.push({ i: i || 0, j, k: k || 0, name: 'pillar', shape: null }); }
  const m = (D + 1) / 2, w = D + 2, r = fitShapes((x, y, z) => { const X = abs(x - m - 0.5), Z = abs(z - m - 0.5), [a, s] = f(y); return y >= legs && X < a && Z < a && X + Z < s; }, [w, h, w], { fold: 'xzd' }), inner = (i, j, k) => r.at(i, j, k) === 'full' && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => r.at(i + a, j, k + b) === 'full');
  for (let j = legs; j < h; j++) for (let k = 0; k < w; k++) for (let i = 0; i < w; i++) {
    const s = r.at(i, j, k); if (!s) continue; const x = i - m, z = k - m;
    if (!inner(i, j, k)) out.push({ i: x, j, k: z, name: j === legs || j === h - 1 ? 'base' : j === h - 3 || j === h - 5 ? 'accent' : 'wall', shape: s === 'full' ? null : s });
    else if (j === legs) out.push({ i: x, j, k: z, name: x % 4 === 0 && z % 4 === 0 ? 'light' : 'frame', shape: null });
  }
  return out;
}
// the water in its basin: how far out it goes
export const basinOf = D => { const R = (D - 1) / 2; return (i, k) => hypot(i, k) < R - 0.6; };

// ---- the pipe between two towers, n blocks along x
export const linkGrid = n => bigGrid(`coolpipe|${n}`, () => { const a = -8, b = n * 16 - 8; return [
  ...[a + 3, b - 3, ...(n > 4 ? [(a + b) / 2] : [])].flatMap(x => [drum([x, 20, 0], [1, 0, 0], 13, 2, 'dark'), ...circle(8, g => [limb([[x - 3, 20 + 11 * sin(g), 11 * cos(g), 1.2], [x + 3, 20 + 11 * sin(g), 11 * cos(g), 1.2]], 'iron')])]),
  tube(a, b, 20, 0, 10, x => abs(x - (a + b) / 2) < 6 && n < 5 ? 'accent' : 'copper'), ...[a + 10, b - 10].map(x => block(x - 4, x + 4, -8, 12, -8, 8, (p, y) => y < -4 ? 'dark' : 'ash')) ]; }, { cut: 2, twin: 'z' });
