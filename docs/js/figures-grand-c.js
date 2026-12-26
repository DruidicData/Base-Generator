// The third eight of the centrepieces drawn anew as great monuments (as figures-grand-a.js).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, pair, circle, bend, blade, tri, lathe, hoop, torus, shard, bolt, bar, crag, slab, cog, mesh, petal, fish, fork, stone, noise, chance, wrap, add, sub, cross, unit, dot } from './grand-kit.js';
import { signAt, SIGN_COUNT } from './hud.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI, sqrt } = Math;
const oct = (x, z) => max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071);
const sign = (k, u, v) => u >= 0 && u < 8 && v >= 0 && v < 8 && signAt(((k % SIGN_COUNT) + SIGN_COUNT) % SIGN_COUNT, floor(u), 7 - floor(v));

// ---------------------------------------------------------------- a station at the top of its lift, over the curve of a world
const station = { high: 90, parts: () => {
  const O = [0, 56, 0], N = unit([0.2, 1, 0.3]), U = unit(cross(N, [0, 0, 1])), V = cross(N, U), at = (g, r, h = 0) => add(add(add(O, U, cos(g) * r), V, sin(g) * r), N, h);
  const hull = (x, y, z, t) => wrap((t || 0) * 5) < 0.08 ? 'gray' : 'pale';
  return [
    // the great ring: windows along its rim, a line of light round its top, eight rooms bulging from it
    ...circle(8, (g, i) => { const c = at(g, 18.4), e = sub(at(g + 0.01, 18.4), at(g - 0.01, 18.4)); return [slab(c, e, N, [2.4, 3.6, 3.7], (a, b, d) => abs(a) > 1.8 || abs(b) > 3 ? 'gray' : abs(b) < 1.1 && abs(a) < 1.3 ? i & 1 ? 'amberlight' : 'glow' : 'pale'), ball(...at(g, 18.4, 3.9), 0.7, 0.7, 0.7, i & 1 ? 'redlight' : 'greenlight')]; }),
    torus(O, N, 18.4, 3, (g, h) => { const a = min(h, 1 - h); return abs(h - 0.25) < 0.045 || abs(h - 0.75) < 0.045 ? 'glow' : a < 0.075 ? wrap(g * 48) < 0.55 ? 'amberlight' : 'dark' : wrap(g * 24) < 0.1 ? 'gray' : abs(a - 0.12) < 0.03 ? 'accent' : 'pale'; }),
    // spokes: two tubes each, tied
    ...circle(4, g => [bar(at(g, 5, 1.1), at(g, 16, 1.1), 0.95, 'pale'), bar(at(g, 5, -1.1), at(g, 16, -1.1), 0.95, 'gray'), ...[8, 11, 14].map(r => bar(at(g, r, -2), at(g, r, 2), 0.7, 'accent'))]),
    // the hub, a smaller ring above it, and domes of glass-green gardens
    limb([[...at(0, 0, -5), 5.4], [...at(0, 0, 5), 5.4]], (x, y, z, t) => abs(t - 0.5) < 0.1 ? 'glow' : hull(x, y, z, t)), hoop(at(0, 0, 5.4), N, 5, 1, 0.8, 'gold'), hoop(at(0, 0, -5.4), N, 5, 1, 0.8, 'gold'),
    limb([[...at(0, 0, 5), 2.6], [...at(0, 0, 18), 2.2]], hull), torus(at(0, 0, 13), N, 8.6, 1.7, (g, h) => min(h, 1 - h) < 0.09 ? wrap(g * 26) < 0.55 ? 'amberlight' : 'dark' : wrap(g * 12) < 0.12 ? 'gray' : 'pale'), ...circle(3, g => [bar(at(g, 1, 13), at(g, 8, 13), 0.8, 'accent')]),
    // the head: a dish, and masts with a light on each
    limb([[...at(0, 0, 18), 3], [...at(0, 0, 21), 1.2]], 'gray'), { ...lathe(0, 0, [[0, 0.1]], 'pale'), lo: add(at(0, 0, 22), [-7, -4, -7]), hi: add(at(0, 0, 22), [7, 8, 7]), at: (x, y, z) => { const p = sub([x, y, z], at(0, 0, 21.4)), h = dot(p, N), q = hypot(...sub(p, N.map(k => k * h))); return q < 6 && abs(h - q * q * 0.085) < 0.55 ? q > 5.2 ? 'gold' : wrap(q / 1.8) < 0.3 ? 'gray' : 'pale' : null; } }, bar(at(0, 0, 21), at(0, 0, 27), 0.4, 'iron'), ball(...at(0, 0, 27.4), 0.9, 0.9, 0.9, 'redlight'),
    // the wings: blue cells in gold frames, on booms out of the lower hub
    ...[0, 1].flatMap(k => { const g = PI / 4 + k * PI; return [bar(at(g, 3, -9), at(g, 24, -9), 0.6, 'iron'), ...[9.4, 18].map(r => slab(at(g, r, -9), sub(at(g, 2), at(g, 1)), V.map((q, i) => cos(g) * q - sin(g) * U[i]), [3.8, 7, 0.4], (a, b) => abs(a) > 3.3 || abs(b) > 6.5 || abs(b) < 0.5 ? 'gold' : wrap(a / 1.7) < 0.24 || wrap(b / 1.7) < 0.24 ? 'sky' : 'blue'))]; }),
    limb([[...at(0, 0, -5), 3.4], [...at(0, 0, -12), 2]], (x, y, z, t) => abs(t - 0.5) < 0.07 ? 'gold' : 'gray'),
    // a shuttle coming in, its engines lit
    ...(() => { const g = 2.2, c = at(g, 20, 14), d = unit(sub(at(0, 6, 13), c)), s = unit(cross(d, [0, 1, 0])), q = k => add(c, d, k); return [limb([[...q(-3), 1.5], [...q(2), 1.4], [...q(4.6), 0.4]], (x, y, z, t) => t > 0.72 && y > c[1] ? 'dark' : 'pale'), tri(q(1.6), add(q(-3.6), s, 5), add(q(-3.6), s, -5), 0.45, (x, y, z, b) => b[0] < 0.16 ? 'accent' : 'pale'), blade(q(-1.4), add(q(-4), [0, 3.4, 0]), s, 1, 'accent'), ...[-0.8, 0.8].flatMap(k => [limb([[...add(q(-3), s, k), 0.8], [...add(q(-8), s, k), 0.15]], (x, y, z, t) => t < 0.4 ? 'whitelight' : 'bluelight')])]; })(),
    // the lift: a cable from the city below, rings of light up it, two cabins
    bar([0, 20, 0], at(0, 0, -10), 0.75, 'iron'), ...[25, 30, 35, 40].map(y => torus([0, y, 0], [0, 1, 0], 1.9, 0.45, 'bluelight')), ...[27.6, 37.6].map((y, i) => lathe(0, 0, [[y - 1.8, 1.4], [y - 1, 2], [y + 1, 2], [y + 1.8, 1.4]], (x, b) => abs(b - y) < 0.6 ? 'amberlight' : 'accent')),
    // the city at its foot
    ...Array.from({ length: 26 }, (_, i) => { const g = i * 2.4, q = 2.6 + 5 * sqrt(i / 26), h = 6 * (1 - i / 34) * (0.5 + 0.6 * chance(i, 2)), x = cos(g) * q, z = sin(g) * q; return block(x - 0.8, x + 0.8, 18, 22 + h, z - 0.8, z + 0.8, (a, b, c) => b > 21.6 + h ? 'gold' : wrap(b / 1.1) < 0.5 && chance(floor(a * 2), floor(b), floor(c * 2)) > 0.45 ? 'amberlight' : i & 1 ? 'pale' : 'gray'); }),
    // the world: seas, land, clouds, and the edge of its air
    { lo: [-23, 9, -23], hi: [23, 23, 23], at: (x, y, z) => { const q = hypot(x, z), h = 22 - 30 + sqrt(900 - min(q, 23) ** 2); if (q > 23 || y > h + 0.9) return null; if (q > 21.9) return y > 11 && y < 13.4 ? 'bluelight' : y > 13.4 ? 'sky' : 'dark'; const l = noise(x * 0.3, 1, z * 0.3, 5) + 0.35 * noise(x * 0.7, 2, z * 0.7, 1), w = noise(x * 0.26 + z * 0.16, 3, z * 0.42, 9); if (y > h) return w > 0.62 && q > 9 ? 'pale' : null; if (y < h - 1.4) return 'blue'; return l > 0.12 || q < 9 ? l > 0.75 ? 'sand' : chance(floor(x), 1, floor(z)) > 0.94 ? 'amberlight' : l > 0.45 ? 'moss' : 'green' : l > -0.06 ? 'sky' : 'blue'; } },
  ];
} };

// ---------------------------------------------------------------- a sentinel: a giant of plated iron, leaning on its sword
const sentinel = { high: 92, parts: () => {
  const plate = (x, y, z) => wrap(y / 5.2) < 0.09 ? 'dark' : 'iron', joint = 'dark';
  const shell = (cx, cy, cz, rx, ry, rz, ink) => ball(cx, cy, cz, rx, ry, rz, ink);
  return [
    // the sword, point down in the stone: a core of light, dark flats, bright edges
    ball(0, 56.6, 15, 1.7, 1.7, 1.7, 'glow'), bar([0, 47, 15], [0, 55, 15], 1.05, (x, y) => wrap(y / 1.6) < 0.4 ? 'gold' : 'dark'), slab([0, 46, 15], [1, 0, 0], [0, 1, 0], [7, 1.2, 1.3], (a, b) => abs(a) > 5.8 ? 'glow' : 'gold'), ...pair([limb([[5, 46, 15, 1.1], [8.4, 48.6, 15, 0.5]], 'gold')]),
    { lo: [-3.4, 11, 13.9], hi: [3.4, 46, 16.1], at: (x, y, z) => { const w = y < 17 ? 3.1 * (y - 11) / 6 : 3.1, a = abs(x); return a > w || abs(z - 15) > 1.05 - a * 0.24 ? null : a < 0.7 && y > 17 ? 'whitelight' : a > w - 0.75 ? 'pale' : y > 20 && y < 44 && sign(floor((y - 20) / 6) * 4 + 3, (x + 2.4) * 1.7, wrap((y - 20) / 6) * 9) ? 'glow' : 'gray'; } },
    // the head: a helm like a wedge, one bar of light for eyes, a tall crest
    blade([0, 78, 1.4], [0, 91, -5], [1, 0, 0], 2.6, (s, u) => abs(u) > 0.62 ? 'gold' : 'accent', { thick: 0.75, point: 0.3 }), ...pair([blade([3.6, 77, 0.6], [7.4, 87, -3], [1, 0, 0], 1.3, (s) => s > 0.72 ? 'glow' : 'iron', { thick: 0.7, point: 0.4 }), ball(4.4, 75, 1, 1.5, 2.2, 2.2, 'gold')]),
    { lo: [-4.6, 69, -4], hi: [4.6, 80, 7], at: (x, y, z) => { const a = abs(x), t = (y - 69) / 11, w = 4.3 - max(0, t - 0.62) * 7 - max(0, 0.4 - t) * 3.4, f = 5.6 - a * 0.62 - max(0, t - 0.6) * 9 - max(0, 0.35 - t) * 4; if (a > w || z > f || z < -3.4 + max(0, t - 0.7) * 6) return null; if (y > 74.4 && y < 75.8 && z > f - 1.2) return a < 3.6 ? 'whitelight' : 'glow'; if (y > 73.8 && y < 76.4 && z > f - 1.5) return 'dark'; return y < 73.4 && z > f - 0.8 && wrap(x / 1.5) < 0.35 ? 'dark' : a < 0.5 ? 'gold' : 'iron'; } },
    limb([[0, 65, -1, 2.6], [0, 71, 0, 2.4]], joint),
    // the chest: two great plates over a burning heart
    ball(0, 58.6, 5.4, 3, 3, 2.6, (x, y, z) => hypot(x, y - 58.6) < 1.9 ? 'whitelight' : 'glow'), hoop([0, 58.6, 7], [0, -0.05, 1], 3.4, 0.7, 0.9, 'gold'),
    { lo: [-12, 48, -8], hi: [12, 68, 8.4], at: (x, y, z) => { const a = abs(x), t = (y - 48) / 20, w = 6.4 + 5 * min(1, t * 1.25) - max(0, t - 0.8) * 9, d = 4.6 + 3 * sin(t * PI * 0.9); if (a > w || hypot(a / (w + 1.4), z / d) > 1) return null; if (z > 0 && hypot(x, y - 58.6) < 4.2) return 'dark'; if (z > 1 && (abs(a - 0.4 - (66 - y) * 0.02) < 0.5 || abs(y - 53 - a * 0.35) < 0.45)) return 'dark'; if (z > 1 && y < 53 + a * 0.35) return wrap(y / 1.7) < 0.3 ? 'dark' : 'gray'; return abs(y - 65.4 + a * 0.1) < 0.6 ? 'gold' : z > 1 && abs(a - 8.6) < 0.4 ? 'glow' : 'iron'; } },
    // shoulders in three lapped plates, a sign lit on each
    ...pair([...[0, 1, 2].map(i => ({ lo: [7, 52, -8], hi: [21, 74, 8], at: (x, y, z) => { const k = i * 2.6, q = hypot((x - 13.6 - i * 0.7) / (6.4 - i * 0.6), (y - 64.4 + k) / (6 - i * 0.3), z / (6.8 - i * 0.7)); if (q > 1 || q < 0.72 || y < 62 - k) return null; return y < 63 - k ? i ? 'gold' : 'glow' : i === 0 && z > 3 && abs(x - 14) < 2.4 && abs(y - 66.6) < 2.4 && sign(9, (x - 11.6) * 1.66, (y - 64.2) * 1.66) ? 'glow' : i & 1 ? 'gray' : 'iron'; } })),
      blade([15, 69.6, 0], [21.4, 78, -2], [0, 0, 1], 1.7, (s) => s > 0.7 ? 'glow' : 'gold', { thick: 0.9, point: 0.2 }),
      // arms to the hilt
      ...bend([[13, 62, 0, 2.7], [16, 53, 2.6, 2.4], [14.6, 48, 5, 2.4]], joint, 3), ball(15, 48, 5.6, 3, 3, 3, 'gold'),
      ...bend([[14.6, 48.6, 6, 3], [9.6, 49.8, 10.6, 3.1], [5, 51.6, 13.6, 2.3]], (x, y, z, t) => wrap(t * 3) < 0.12 ? 'dark' : t > 0.86 ? 'gold' : plate(x, 1, z), 4), slab([10, 52.2, 10.2], [-0.76, 0.18, 0.62], [0, 1, 0], [4, 0.6, 1.2], 'glow'), ball(2.2, 52.4, 15, 2.4, 2.2, 2.4, 'iron'), ...[0, 1, 2, 3].map(i => limb([[2.8, 50.6 + i * 1.15, 17, 0.62], [-0.4, 50.4 + i * 1.15, 17.2, 0.55]], i & 1 ? 'gray' : 'iron'))]),
    // waist, hips and the cloth between
    limb([[0, 42, -1, 4.4], [0, 50, -0.6, 5]], (x, y) => wrap(y / 1.8) < 0.45 ? 'gray' : 'dark'), { lo: [-3.4, 22, 4], hi: [3.4, 44, 8.4], at: (x, y, z) => { const a = abs(x), Z = 5 + (44 - y) * 0.09 + 0.4 * sin(x * 1.4); return abs(z - Z) > 0.6 || a > 3.2 || y < 23.4 + a * 0.7 ? null : a > 2.4 || y < 25.2 + a * 0.7 ? 'gold' : hypot(x, y - 35) < 1.7 ? 'gold' : 'accent'; } },
    { lo: [-8.4, 40, -6], hi: [8.4, 46.6, 6.4], at: (x, y, z) => hypot(x / 8.2, z / 5.8) > 1 - max(0, 42.6 - y) * 0.08 ? null : y > 45 ? 'gold' : hypot(x, y - 43) < 1.8 && z > 0 ? 'glow' : 'iron' },
    ...pair([
      // legs: jointed under great plates, wide feet with three claws
      { lo: [4, 28, -5], hi: [12.4, 43.4, 6.6], at: (x, y, z) => { const t = (43.4 - y) / 15, X = x - 7.4 - t * 0.8, r = 3.6 + 0.7 * sin(t * PI); return hypot(X, z - 0.4) > r ? null : z > 2 && abs(X) < 0.5 ? 'dark' : plate(x, y + 1, z); } },
      ball(8.4, 29, 2.4, 3.7, 3.5, 3.7, (x, y, z) => hypot(x - 8.4, y - 29) < 1.4 ? 'glow' : 'gold'), blade([8.4, 30, 5.4], [8.4, 36.4, 6.4], [0, 0, 1], 2, 'gold', { thick: 0.7, point: 0.2 }),
      { lo: [3, 13, -6], hi: [14, 29, 7.4], at: (x, y, z) => { const t = (y - 13) / 16, X = x - 8.6, r = 3.4 + 1.7 * sin(t * 2.6), q = hypot(X, z - 0.6); return q > r ? null : z > 0 && abs(abs(X) - 1.9) < 0.42 ? 'glow' : y < 15 ? 'gold' : z > 0 && y > 26 - abs(X) ? 'gold' : plate(x, y, z); } },
      { lo: [3.6, 10.6, -7], hi: [14, 16, 11], at: (x, y, z) => { const X = abs(x - 8.8), h = 15.6 - max(0, z - 1) * 0.42, w = 4 + (z > 0 ? 0.4 : 0); if (y > h || X > w || z < -6) return null; if (z > 5.6 && wrap((x - 8.8) / 2.9 + 0.5) < 0.16) return null; return z > 9 - X * 0.4 ? null : z > 7.4 - X * 0.4 ? 'gold' : y > h - 0.8 && abs(z - 3) < 0.5 ? 'dark' : 'iron'; } },
      // its wings: blades of light with iron backs, hanging behind it
      ...[0, 1, 2, 3, 4].flatMap(i => { const a = 1.28 - i * 0.42, l = [27, 26, 23, 19, 14][i], b = [6 + i * 0.5, 62 - i * 2.6, -9 - i * 0.3], e = add(b, [cos(a) * l * 0.76, sin(a) * l, -4]); return [blade(add(b, sub(e, b), 0.14), e, [0, 0, 1], 2.1, (s, u) => u * (i > 3 ? -1 : 1) < -0.35 ? 'whitelight' : abs(u) < 0.5 ? 'glow' : 'iron', { thick: 0.65, point: 0.45 })]; }), ball(6, 60, -7.4, 2.8, 4.6, 2.2, (x, y) => wrap(y / 1.7) < 0.4 ? 'glow' : 'dark'),
    ]),
    // two small watchers that hang about it
    ...[[-18, 40, 14, 0], [18.4, 26, 14, 1]].flatMap(([x, y, z, k]) => [ball(x, y, z + 1.6, 1.3, 1.3, 1.6, 'redlight'), ball(x, y, z, 2.5, 2.3, 2.5, (a, b) => abs(b - y) < 0.4 ? 'glow' : 'iron'), ...[-1, 1].map(s => blade([x + s * 2, y + 0.6, z], [x + s * 5, y + 3, z - 2], [0, 0, 1], 1, 'gold')), limb([[x, y - 2, z, 0.8], [x, y - 4.6, z, 0.1]], 'bluelight')]),
    // the ground it stands on, split by the sword
    { lo: [-23, 9, -23], hi: [23, 13, 23], at: (x, y, z) => { const o = oct(x, z), q = hypot(x, z - 15), g = atan2(z - 15, x), c = abs(sin(g * 2.5 + 0.5 * sin(q * 0.8))) * q; if (o > 22.6) return null; const h = o > 20 ? 11 : 12.4 - 0.7 * chance(floor((x + 40) / 5.4), floor((z + 40) / 5.4)); if (y > h) return null; if (c < 0.85 && q < 17 && y > h - 1.2) return y > h - 0.5 ? null : 'glow'; return o > 21.8 ? 'gold' : wrap(x / 5.4 + 0.41) < 0.07 || wrap(z / 5.4 + 0.41) < 0.07 ? 'dark' : o > 20 ? 'gray' : 'ash'; } },
  ];
} };

// ---------------------------------------------------------------- a lion roaring from its rock, a cub below
const lion = { high: 84, parts: () => {
  const fur = (x, y, z) => noise(x * 0.7, y * 0.5, z * 0.5, 3) > 1 ? 'copper' : 'sand', C = [0, 63, 13], out = [];
  // the head: brow, eyes, a wide roaring mouth
  out.push(...pair([ball(2.7, 66, 18.3, 0.9, 0.75, 0.9, (x) => abs(x - 2.7) < 0.35 ? 'dark' : 'amberlight'), limb([[1.2, 66.8, 19, 0.75], [4, 67.8, 17, 0.7]], 'brown'), ball(2, 64.6, 21.4, 2.1, 1.6, 2.1, 'pale'), limb([[1.9, 63.4, 22.2, 0.8], [2.1, 59.2, 22, 0.14]], 'whitelight'), limb([[1.6, 53.6, 20, 0.65], [1.8, 56.8, 20.6, 0.14]], 'whitelight'), ...[0.6, 1.2].map(q => ball(q, 53.4, 21, 0.4, 0.6, 0.4, 'whitelight')), ball(5.2, 70.6, 11, 2, 2.3, 1.3, (x, y, z) => z > 11.4 && hypot(x - 5.2, y - 70.4) < 1.3 ? 'brown' : 'sand'), ...[0, 1, 2].map(i => bar([3, 64.4 + i * 0.5, 21.8], [6, 64 + i * 1.2, 21], 0.2, 'pale'))]));
  out.push(ball(0, 66.4, 22.8, 1.6, 1.2, 1.2, 'dark'), limb([[0, 70, 15.4, 2.7], [0, 67, 21.2, 1.9]], fur), ...bend([[0, 57, 13, 1.7], [0, 55.8, 18, 1.5], [0, 57.4, 21.4, 0.9]], 'rose', 3), { lo: [-3.8, 53, 11], hi: [3.8, 64.4, 21], at: (x, y, z) => hypot(x / 3.6, (y - 59) / 5.6) < 1 && z < 20.4 - abs(y - 59) * 0.3 ? z < 14 ? 'dark' : 'red' : null }, limb([[0, 55.4, 12, 3.4], [0, 51.6, 19.4, 2.2]], (x, y, z) => y > 54 - (z - 14) * 0.45 ? 'red' : fur(x, y, z)), ...[-1, 0, 1].map(k => limb([[k, 50.4, 20, 1], [k * 1.4, 46.6, 18.6, 0.2]], 'copper')), ball(0, 65.4, 14, 5.6, 5.6, 5, fur));
  // the mane: lock on lock, dark behind and gold round the face
  [[22, 6.6, 9.4, 13.4, 5, 'copper', 'gold'], [20, 8, 12, 8.6, 9, 'copper', 'brown'], [18, 8.6, 13.6, 4, 12, 'brown', 'copper'], [14, 8, 13, -1, 13, 'brown', 'dark']].forEach(([n, r0, len, z0, back, a, b], k) => { for (let i = 0; i < n; i++) {
    const g = (i + k * 0.5 + 0.5 * chance(i, k, 3)) / n * 2 * PI, c = cos(g), s = sin(g), l = len * (0.8 + 0.45 * chance(i, k)), f = max(0, s), R = [r0, r0 + l * 0.42, r0 + l * 0.6], y = [0, -0.6, -2.4 - 3 * (1 - f)].map((d, j) => 62.6 + s * R[j] * (s < 0 ? 1.15 : 0.8) + d), z = [z0 + 1.5, z0 - back * 0.35 + 1, z0 - back * (0.6 + 0.5 * f)];
    out.push(...bend([[c * R[0] * 0.8, y[0], z[0], 1.8], [c * R[1], y[1], z[1], 2.3], [c * R[2] + 1.6 * sin(i * 2.7), y[2], z[2], 0.3]], (X, Y, Z, t) => t > 0.72 ? b : a, 3));
  } });
  out.push(ball(0, 60, 5, 9, 11.4, 8.6, 'brown'));
  // the body: chest, ribs, flanks, and the legs, one up on the peak of the rock
  out.push(...bend([[0, 52, 6, 8.4], [0, 50, -2, 7.4], [0, 48, -9, 6.6], [0, 48, -15, 7]], (x, y, z) => y < 44.6 ? 'pale' : fur(x, y, z), 4));
  out.push(...pair([ball(6, 50.6, 5, 4, 7.4, 5, fur), ball(5.4, 46.6, -15, 4.6, 7.6, 6, fur)]));
  const paw = (x, y, z) => [ball(x, y, z, 3, 2, 3.6, fur), ...[-1.7, 0, 1.7].flatMap(k => [ball(x + k, y - 0.3, z + 2.8, 1.05, 1.4, 1.5, fur), ball(x + k, y - 0.9, z + 4.2, 0.4, 0.45, 0.8, 'dark')])];
  out.push(...bend([[-6.4, 48, 5, 4.2], [-6.8, 40, 6.4, 3], [-6.6, 32, 6.6, 2.5], [-6.6, 28, 7, 2.4]], fur, 4), ...paw(-6.6, 27, 8.4), ...bend([[6.4, 48, 7, 4.2], [7, 42, 13, 3.1], [6.4, 36.6, 15.4, 2.5], [6.4, 33.6, 15.6, 2.3]], fur, 4), ...paw(6.4, 33, 16.4));
  out.push(...bend([[6, 46, -15, 5], [7.4, 38, -10.6, 3.8], [7.4, 32, -16.6, 2.3], [7.4, 27.6, -15.6, 2.2]], fur, 4), ...paw(7.4, 27, -14), ...bend([[-6, 46, -15, 5], [-7, 38, -13, 3.8], [-7, 32, -20, 2.3], [-7, 27.6, -19, 2.2]], fur, 4), ...paw(-7, 27, -17.6));
  out.push(...bend([[0, 50, -20, 1.8], [1, 46, -22.4, 1.5], [7, 44, -22.4, 1.3], [13, 50, -21, 1.2], [14, 58, -20.6, 1.1]], fur, 4), ...Array.from({ length: 9 }, (_, i) => limb([[14, 57, -20.6, 1], [14 + 2.6 * cos(i * 2.4) * chance(i, 1), 63.6 + 2 * chance(i, 2), -20.6 + 2.6 * sin(i * 2.4) * chance(i, 1), 0.4]], i & 1 ? 'brown' : 'copper')));
  // the cub, looking up
  out.push(...[-1, 1].flatMap(k => [ball(16 + k * 1.6, 25.6, 15.6, 1, 1.1, 0.7, 'sand'), ball(16 + k * 0.9, 23.8, 18.6, 0.4, 0.45, 0.4, 'dark'), limb([[16 + k * 1.2, 18.6, 15.6, 1.1], [16 + k * 1.4, 14.4, 17.6, 1]], 'sand'), ball(16 + k * 2, 15, 13.6, 1.5, 2, 2.4, 'sand')]), ball(16, 22.8, 18.8, 1.1, 0.9, 1, 'pale'), ball(16, 23.2, 19.8, 0.4, 0.35, 0.3, 'dark'), ball(16, 23.6, 16.6, 2.5, 2.4, 2.4, 'sand'), limb([[16, 15.4, 13, 2.3], [16, 20.6, 15.6, 1.9]], (x, y, z) => z > 16.4 ? 'pale' : 'sand'), ...bend([[16, 14.6, 11, 0.6], [19.6, 14.6, 10, 0.55], [21, 17.6, 11.4, 0.55]], 'copper', 3));
  // the rock, in ledges, with what fell before it; grass in its cracks
  const rock = (x, y, z) => noise(x * 0.4, 1, z * 0.4, 8) > 0.35 && wrap(y / 4.4) > 0.66 ? noise(x, y, z, 1) > 0.3 ? 'lime' : 'green' : wrap((y + 0.7 * sin(x * 0.4) + 0.5 * sin(z * 0.5)) / 4.4) < 0.14 ? 'dark' : 'gray';
  out.push(crag(6, 15, 20, 31.4, 7.6, 4.8, 7, rock), crag(0, -4, 9, 25.8, 19, 14, 3, rock), crag(-9, 8, 9, 20, 11, 7.6, 11, rock), crag(12, 12, 9, 13.8, 9.6, 8.6, 4, rock));
  out.push(hoop([-14, 15, 18.6], [-0.3, 0.7, 0.9], 2.2, 2.4, 0.7, (g, o, d) => d > 1.6 ? 'gold' : d < -1.4 ? 'gold' : wrap(g * 4) < 0.5 ? 'red' : 'pale'), bar([-20, 10, 10], [-15, 22, 13], 0.45, 'wood'), blade([-15.6, 20.6, 12.6], [-13.8, 25.4, 13.8], [0, 0, 1], 1.1, 'pale'), slab([3, 11.4, 21], [1, 0.1, 0.2], [0, 1, 0.3], [5, 0.9, 0.35], 'pale'), slab([-2.6, 10.9, 20], [0.2, 0, -1], [0, 1, 0.3], [1.8, 0.6, 0.5], 'gold'));
  out.push({ lo: [-22, 9, -22], hi: [22, 11.6, 22], at: (x, y, z) => { const q = hypot(x, z); return q > 21.8 || y > 10.4 + 0.8 * noise(x * 0.4, 1, z * 0.4, 5) ? null : noise(x * 0.8, 2, z * 0.8, 6) > 0.2 ? 'sand' : noise(x * 0.8, 2, z * 0.8, 6) < -0.7 ? 'lime' : 'moss'; } });
  return out;
} };

// ---------------------------------------------------------------- a lotus as wide as a hall, opening over its pool
const lotus = { high: 82, parts: () => {
  const out = [], ink = (a, b, c, tip) => (s, u) => abs(u) < 0.07 && s < 0.8 ? 'glow' : s > 0.8 + abs(u) * 0.12 ? tip : abs(u) > 0.84 ? c : s < 0.4 - abs(u) * 0.2 ? a : b;
  // motes going up from its heart, turning
  for (let i = 0; i < 40; i++) { const t = i / 39, g = t * 11, q = 1.6 + 6.6 * t * (0.5 + 0.5 * chance(i, 1)), y = 55 + 26 * t, r = 0.75 - 0.35 * t; out.push(ball(cos(g) * q, y, sin(g) * q, r, r, r, i % 3 ? 'amberlight' : 'whitelight')); }
  for (let i = 0; i < 7; i++) { const g = i * 2.4, q = 5 + 7 * chance(i, 3), y = 62 + 15 * chance(i, 4); out.push(petal([cos(g) * q, y, sin(g) * q], g * 1.7, 0.3, 3.4, 1.3, (s) => s > 0.6 ? 'rose' : 'pink', { cup: 0.5, thick: 0.4 })); }
  // the heart: a gold pod full of lights, stamens round it
  out.push(...circle(9, (g, i) => [ball(cos(g) * (i % 3 ? 3.3 : 1.2), 51.4, sin(g) * (i % 3 ? 3.3 : 1.2), 0.75, 0.6, 0.75, 'whitelight')]), lathe(0, 0, [[40, 2], [47, 3.4], [50.4, 4.8], [51, 4.6]], (x, y, z, g) => y > 50 ? 'gold' : wrap(g * 14) < 0.3 ? 'orange' : 'yellow'));
  out.push(...circle(30, (g, i) => { const l = 1 + (i % 3) * 0.7; return [...bend([[cos(g) * 4, 42, sin(g) * 4, 0.45], [cos(g) * (6 + l), 48, sin(g) * (6 + l), 0.4], [cos(g) * (6.6 + l), 51.6 + l, sin(g) * (6.6 + l), 0.4]], 'yellow', 2), ball(cos(g) * (6.6 + l), 52 + l, sin(g) * (6.6 + l), 0.65, 0.95, 0.65, 'amberlight')]; }));
  // the petals, in five rounds
  [[6, 0.3, 40, 4.4, 1.2, 15, 4.4, 1.8, 1.6, 'pale', 'pale', 'pink', 'rose'], [8, 0, 38.6, 4.8, 0.98, 20, 5.4, 1.8, 1, 'pale', 'pink', 'pink', 'rose'], [9, 0.4, 37.4, 4.8, 0.7, 23, 6.2, 1.8, 0.4, 'pale', 'pink', 'rose', 'mauve'], [10, 0, 36, 4, 0.38, 23.4, 6.2, 1.5, -1, 'pink', 'pink', 'rose', 'mauve'], [11, 0.5, 34.6, 3, 0.06, 21.4, 5.6, 1.2, -2.6, 'pink', 'mauve', 'mauve', 'purple']].forEach(([n, f, y, r, t, l, w, cup, c, a, b, v, tip]) => out.push(...circle(n, (g, i) => { const G = g + f * 2 * PI / n; return [petal([cos(G) * r, y, sin(G) * r], G, t, l, w, ink(a, b, v, tip), { cup, c })]; })));
  // green sepals, and the stem: three strands wound together
  out.push(...circle(8, g => [petal([cos(g) * 2.6, 33.6, sin(g) * 2.6], g, -0.16, 13, 3.4, (s, u) => abs(u) < 0.14 ? 'lime' : 'moss', { cup: 1, c: -2 })]), lathe(0, 0, [[30, 2.6], [34, 5.4], [37, 5.6]], 'lime'), ...[0, 1, 2].flatMap(k => bend(Array.from({ length: 6 }, (_, i) => { const t = i / 5, g = k * 2.09 + t * 5, r = 3.6 - 2 * t; return [cos(g) * r, 11 + 21 * t, sin(g) * r, 2 - 0.3 * t]; }), (x, y, z) => wrap(y / 3.4 + k * 0.3) < 0.14 ? 'lime' : k ? 'green' : 'moss', 3)));
  // two buds and a young flower on stalks of their own
  [[-16.6, 12, 30, 3.4], [16.8, -11, 26, 3]].forEach(([x, z, y, r]) => out.push(...circle(5, g => [petal([x + cos(g) * 0.8, y, z + sin(g) * 0.8], g, 1.32, r * 2.7, r * 0.72, (s) => s > 0.7 ? 'rose' : s > 0.3 ? 'pink' : 'pale', { cup: 0.8, c: 1.6 })]), ball(x, y + r, z, r * 0.6, r * 1.3, r * 0.6, 'pink'), ...circle(4, g => [petal([x, y - 0.4, z], g + 0.4, 0.8, r * 1.3, 1, 'moss', { cup: 0.4 })]), ...bend([[x * 0.8, 11, z * 0.8, 0.9], [x * 1.06, y * 0.6, z * 1.06, 0.8], [x, y, z, 1]], 'green', 3)));
  // leaves on the water, some with a lamp or a flower on them
  [[-15, -8, 5.8, 1], [13.6, 14.4, 6, 4], [-4, 18, 4.4, 2.4], [18, 2, 4, 5.4], [-19, 2, 3.4, 0.4], [3, -18, 5.4, 3.3], [-13, 17.6, 3.6, 5]].forEach(([x, z, r, t], i) => { out.push(...(i & 1 ? circle(7, g => [petal([x, 12.6, z], g, 0.72, 3, 1.1, (s) => s > 0.6 ? 'pink' : 'pale', { cup: 0.5 })]) : [lathe(x, z, [[12.6, 1.2], [13.4, 1.5], [15, 1.5], [15.6, 0.8]], (a, y) => y < 13.2 || y > 15 ? 'gold' : 'amberlight')])); out.push({ lo: [x - r, 11, z - r], hi: [x + r, 13.4, z + r], at: (a, y, c) => { const q = hypot(a - x, c - z), g = wrap((atan2(c - z, a - x) - t) / (2 * PI)); return q > r || g < 0.07 || y > (q > r - 0.7 ? 13 : 12.4) || y < 11.6 ? null : q > r - 0.7 ? 'moss' : wrap(g * 9) < 0.12 || q < 0.8 ? 'lime' : 'green'; } }); });
  // koi leaping clear, and the water they throw
  const koi = k => (a, b, p) => p === 'fin' ? 'pale' : a > 0.62 && a < 0.76 && b > 0 ? 'dark' : noise(a * 5, b * 2, k, k) > 0 ? k & 1 ? 'red' : 'orange' : 'pale', leap = { tall: 0.42, wide: 0.34, fin: 0.7 };
  out.push(fish([-10, 24, 17.6], 0.5, 5, koi(1), { ...leap, up: 0.75 }), fish([17.6, 21, 14], 2, 4.4, koi(2), { ...leap, up: -0.7 }), fish([9, 17, -19], 3.4, 4, koi(3), { ...leap, up: 0.9 }));
  [[-14, 15], [14, 19.4], [12, -18.6]].forEach(([x, z], k) => out.push(...circle(9, (g, i) => { const r = 2 + chance(i, k); return [...bend([[x + cos(g) * 1.2, 11.4, z + sin(g) * 1.2, 0.7], [x + cos(g) * r, 14 + 2 * chance(i, k, 2), z + sin(g) * r, 0.5], [x + cos(g) * r * 1.5, 14.6 + 3 * chance(i, k, 2), z + sin(g) * r * 1.5, 0.3]], i & 1 ? 'pale' : 'sky', 2)]; })));
  // the pool, rippling, in a rim with lights under it
  out.push({ lo: [-23, 9, -23], hi: [23, 13, 23], at: (x, y, z) => { const o = oct(x, z), q = hypot(x, z); if (o > 22.8) return null; if (o > 20.8) return y > 12.4 ? o < 21.4 ? 'gold' : 'body' : y > 10 && y < 11 && o > 22 ? 'glow' : 'body'; if (y > 11.7) return null; const r = sin(q * 1.25 + 0.5 * sin(atan2(z, x) * 3)); return y > 10.6 ? r > 0.86 ? 'pale' : r > 0.3 ? 'sky' : q < 8 ? 'bluelight' : 'blue' : 'blue'; } });
  return out;
} };

// ---------------------------------------------------------------- an hourglass with a green land running out into a desert
const hourglass = { high: 97, parts: () => {
  const M = 49, H = 26, W = y => { const t = min(1, abs(y - M) / H); return 1.7 + 12.8 * sin(t * PI * 0.64) ** 1.2; }, out = [];
  // three rings of days, hours and stars that turn about its waist
  out.push(hoop([0, M, 0], [0.34, 1, 0.1], 14.6, 0.7, 1.7, (g, o) => { if (abs(o) > 1.2) return 'gold'; const c = wrap(g * 12); return c < 0.08 ? 'glow' : sign(floor(g * 12) * 3 + 1, (c - 0.2) * 12, (o + 1.2) * 3.3) ? 'gold' : 'blue'; }), hoop([0, M, 0], [-0.4, 1, 0.3], 18.6, 0.65, 0.65, (g) => wrap(g * 60) < 0.4 ? 'dark' : 'gold'), hoop([0, M, 0], [0.1, 1, -0.5], 11, 0.5, 0.5, 'copper'));
  out.push(...circle(2, g => { const n = unit([-0.4, 1, 0.3]), u = unit(cross(n, [0, 0, 1])), v = cross(n, u), p = add(add([0, M, 0], u, 18.6 * cos(g + 0.6)), v, 18.6 * sin(g + 0.6)); return [ball(...p, 1.9, 1.9, 1.9, g ? (x, y, z) => noise(x, y, z) > 0.2 ? 'pale' : 'ash' : (x, y, z) => noise(x, y, z) > 0 ? 'amberlight' : 'orangelight')]; }));
  // the glass: ribs of gold, hoops at its widest
  for (const y of [M + 17, M - 17]) out.push(hoop([0, y, 0], [0, 1, 0], W(y) + 0.1, 0.5, 0.6, 'gold')); out.push(hoop([0, M, 0], [0, 1, 0], 2.4, 0.9, 1.4, (g) => wrap(g * 8) < 0.3 ? 'glow' : 'gold'));
  out.push({ lo: [-15.4, M - H, -15.4], hi: [15.4, M + H, 15.4], at: (x, y, z) => { const q = hypot(x, z), w = W(y); return q > w - 0.3 && q < w + 0.75 && abs(wrap(atan2(z, x) / (2 * PI) * 10) - 0.5) / 10 * 2 * PI * q < 0.5 ? 'gold' : null; } });
  // above: a land with a castle and trees, its edge falling away
  const T = 62.6, S = 0.62;
  out.push(...[[0, -1, 14.6, 2.7], [-4.6, 1.4, 10, 1.7], [4.4, 1.6, 11.4, 1.7], [0.6, 5, 7, 1.5], [-1.4, -6, 8.6, 1.6]].flatMap(([x, z, h, r]) => [lathe(x, z, [[T, r], [T + h, r], [T + h, r + 0.5], [T + h + 0.8, r + 0.5]], (a, y, c, g) => y > T + h - 0.2 ? wrap(g * 7) < 0.55 || y < T + h ? 'pale' : null : wrap(y / 2.4) > 0.45 && wrap(y / 2.4) < 0.8 && wrap(g * 5) < 0.2 ? 'amberlight' : 'ash'), lathe(x, z, [[T + h, r * 0.9], [T + h + r * 2, 0.1]], 'red')]));
  out.push(...Array.from({ length: 20 }, (_, i) => { const g = i * 2.4, q = 7 + 4 * chance(i, 1), x = cos(g) * q, z = sin(g) * q, h = 1.8 + 1.6 * chance(i, 2); return lathe(x, z, [[T, 0.35], [T + 0.7, 0.35], [T + 0.8, 1.2], [T + 0.8 + h, 0.1]], (a, y) => y < T + 0.8 ? 'brown' : i & 1 ? 'green' : 'moss'); }));
  out.push({ lo: [-14, M, -14], hi: [14, T + 1, 14], at: (x, y, z) => { const q = hypot(x, z), top = T + 0.5 * noise(x * 0.5, 1, z * 0.5, 3) - max(0, 3 - abs(x - 0.6 * z + 6)) * 0.4; if (q > W(y) - 0.7 || y > top) return null; const d = top - y; if (abs(x - 0.6 * z + 6) < 1.3 && d < 0.9) return 'bluelight'; return d < 0.9 ? 'lime' : d < 2.6 ? 'brown' : noise(x * 0.8, y * 0.35, z * 0.8, 2) > 0.1 ? 'amberlight' : 'sand'; } });
  // the sand that falls
  out.push(limb([[0, M + 1, 0, 0.95], [0, 36, 0, 0.8]], (x, y, z) => noise(x, y, z) > 0 ? 'amberlight' : 'yellow'));
  // below: dunes over what stood there before
  const B = (x, z) => 27.4 + 9 * max(0, 1 - hypot(x, z) / 9) ** 1.3 + 0.9 * sin(x * 0.6 + z * 0.3);
  out.push(...[[-7, 4, 6, 0.1], [-3.4, 8, 3.4, -0.1], [6.4, 6, 5, 0.18], [9, -2, 2.6, 0], [-8.4, -4, 4, -0.16]].flatMap(([x, z, h, l]) => [limb([[x, 26, z, 1.1], [x + l * h, 28 + h, z, 1.05]], (a, y, c) => wrap(atan2(c - z, a - x) / PI * 4) < 0.3 ? 'ash' : 'pale')]), limb([[5, 27, -6, 2.2], [7, 33, -7, 2.1]], (x, y, z) => y > 32.4 && wrap(x + z) < 0.5 ? null : 'ash'), limb([[-5, 30, 8.6, 0.6], [-2, 29.4, 9.4, 0.6]], 'pale'), ball(2, 29.6, 9, 1.3, 1.4, 1.2, (x, y, z) => abs(abs(x - 2) - 0.55) < 0.35 && abs(y - 29.7) < 0.4 && z > 9 ? 'dark' : 'pale'));
  out.push({ lo: [-14, M - H, -14], hi: [14, 40, 14], at: (x, y, z) => { const q = hypot(x, z), b = B(x, z); return q > W(y) - 0.7 || y > b ? null : y > b - 1 && q < 2.4 ? 'amberlight' : wrap((x + 0.6 * z + 1.6 * sin(z * 0.4)) / 3) < 0.22 && y > b - 0.8 ? 'copper' : 'sand'; } });
  // four posts: twisted gold and dark, a ringed knot at the middle of each
  out.push(...circle(4, (g, i) => { const c = cos(g), s = sin(g), R = 19; return [...[0, 1].flatMap(k => bend(Array.from({ length: 12 }, (_, j) => { const t = j / 11, a = k * PI + t * 13; return [c * R + cos(a) * 1.15, 21 + 55.6 * t, s * R + sin(a) * 1.15, 1.2]; }), k ? 'gold' : 'dark', 3)), ...[21, 47, 74].map(y => lathe(c * R, s * R, [[y, 2.4], [y + 1, 2.9], [y + 3, 2.9], [y + 4, 2.4]], (x, b) => abs(b - y - 2) < 0.6 ? 'glow' : 'gold'))]; }));
  // the end plates: dials with their hours, dark wood and gold, and eight feet
  const dial = (y0, y1, up) => ({ lo: [-23.6, y0, -23.6], hi: [23.6, y1, 23.6], at: (x, y, z) => { const q = hypot(x, z), g = wrap(atan2(z, x) / (2 * PI)), e = (up ? y1 - y : y - y0), f = up ? y - y0 : y1 - y, r = 23.2 - max(0, 1.6 - e) * 1.1 - max(0, 1 - f); if (q > r) return null; if (e < 0.7 && up || f < 0.7 && !up) { if (abs(q - 20.6) < 0.5 || abs(q - 14.8) < 0.45) return 'gold'; if (q > 15.3 && q < 20) { const c = wrap(g * 12), a = c * 2 * PI / 12 * q; return sign(floor(g * 12) * 5 + 2, (a - q * 0.262 + 2) * 2, (q - 15.6) * 2) ? 'gold' : 'dark'; } return q < 14.4 && wrap(g * 24) < 0.2 ? 'gold' : 'wood'; } return q > r - 0.8 && abs(y - (y0 + y1) / 2) < 0.7 ? wrap(g * 48) < 0.5 ? 'glow' : 'gold' : q > r - 0.8 && abs(y - (y0 + y1) / 2) < 1.3 ? 'gold' : 'wood'; } });
  out.push(dial(16.4, 21, 0), hoop([0, 78, 0], [0, 1, 0], 17.8, 4, 2, (g, o, d) => abs(d) > 3.2 ? 'gold' : o < 1.3 ? wrap(g * 48) < 0.5 && abs(o) < 0.6 ? 'glow' : 'wood' : sign(floor(g * 12) * 5 + 2, (wrap(g * 12) - 0.5) * 2 * PI / 12 * (17.8 + d) * 1.5 + 4, (d + 2.6) * 1.5) ? 'gold' : 'dark'), ...circle(8, g => bend([[cos(g + 0.39) * 14.4, 80, sin(g + 0.39) * 14.4, 0.8], [cos(g + 0.39) * 13, 85.6, sin(g + 0.39) * 13, 0.7], [cos(g + 0.39) * 7.4, 90.4, sin(g + 0.39) * 7.4, 0.7], [0, 92, 0, 0.8]], 'gold', 3)), lathe(0, 0, [[91, 2], [92.4, 2.2], [93.4, 1], [96, 0.2]], (x, y) => y > 93 ? 'glow' : 'gold'), ...circle(8, g => [ball(cos(g) * 18, 13.4, sin(g) * 18, 3.2, 4, 3.2, (x, y) => abs(y - 13) < 0.8 ? 'dark' : 'gold')]));
  out.push({ lo: [-22, 9, -22], hi: [22, 11, 22], at: (x, y, z) => { const q = hypot(x, z), n = noise(x * 0.3, 1, z * 0.3, 4); return q > 21.6 || y > 9.8 + 0.9 * max(0, n) ? null : wrap((x + 0.5 * z + 1.4 * sin(z * 0.35)) / 3.4) < 0.24 ? 'copper' : 'sand'; } });
  return out;
} };

// ---------------------------------------------------------------- a core of raw power, held in the air by eight claws
const energy = { high: 94, parts: () => {
  const Y = 51, out = [], D = (g, r, y, ...w) => [cos(g) * r, y, sin(g) * r, ...w];
  // the crystal: two points, faces of white and the line's colour, splinters round it
  const face = (k, s, e) => e ? 'whitelight' : (k + (s > 0.45 ? 1 : 0)) % 2 ? 'glow' : 'line';
  out.push(shard([0, Y - 0.4, 0], [0, Y + 23, 0], 9.4, 8, face, { tip: 0.82, foot: 0.92 }), shard([0, Y + 0.4, 0], [0, Y - 23, 0], 9.4, 8, face, { tip: 0.82, foot: 0.92 }), hoop([0, Y, 0], [0, 1, 0], 9.2, 0.8, 0.8, 'gold'));
  for (let i = 0; i < 9; i++) { const g = i * 2.4, r = 11.4 + 2.4 * chance(i, 1), y = Y + (chance(i, 2) - 0.5) * 26, l = 1.2 + 1.4 * chance(i, 3); out.push(shard(D(g, r, y - l), D(g, r, y + l), 0.95, 4, (k) => k & 1 ? 'whitelight' : 'glow', { tip: 0.5, foot: 0.15 })); }
  // three rings about it, each broken into plates
  [[[0.2, 1, 0.12], 15.4, 1.1, 9], [[0.8, 0.7, -0.9], 17.6, 0.8, 11]].forEach(([n, r, h, k]) => out.push(hoop([0, Y, 0], n, r, 0.85, h, (g, o, d) => { const c = wrap(g * k); return c < 0.12 ? abs(o) < 0.4 && abs(d) < 0.4 ? 'glow' : null : c < 0.2 || c > 0.92 ? 'gold' : abs(o) < 0.4 && d > 0.2 ? 'glow' : 'dark'; })));
  // the claws: plated, a vein of light inside, a spark leaping from each tip
  for (const up of [0, 1]) { const y = v => up ? 2 * Y - v : v; out.push(...circle(4, (g, i) => { const a = g, F = up ? 0.8 : 0.84; return [
    ...bolt(D(a, 11, y(41.6)), D(a + 0.3, 6.6, y(44)), 7 * i + up, 2.4, 0.42, 'whitelight', 1), ball(...D(a, 11.6, y(41.4)), 1.1, 1.1, 1.1, 'whitelight'),
    ...bend([D(a, 20.9 * F, y(15), 0.7), D(a, 23 * F, y(24), 0.7), D(a, 19.8 * F, y(34), 0.6), D(a, 13, y(39), 0.4)], 'glow', 4),
    ...bend([D(a, 23.6 * F, y(12), 2.9), D(a, 25.4 * F, y(23), 2.4), D(a, 22 * F, y(35), 1.8), D(a, 12.4, y(41), 0.4)], (x, b, z, t) => wrap(t * 6) < 0.1 ? 'dark' : wrap(t * 6) < 0.2 ? 'gold' : 'gray', 5),
    ...[0.2, 0.45, 0.68].map((t, j) => { const p = D(a, [27, 27, 22.6][j] * F, y([19, 27, 35][j])); return limb([[...D(a, [24.6, 23.8, 20][j] * F, y([17, 25, 33.4][j])), 1.4], [...p, 0.15]], 'gold'); }),
    ...(up ? [] : [lathe(...[cos(a) * 19.6, sin(a) * 19.6], [[11, 4.2], [13, 4.2], [14.4, 3.6]], (x, b, z, h) => b < 12.4 && b > 11.6 ? 'glow' : wrap(h * 8) < 0.16 ? 'dark' : 'gray')])]; })); }
  // the crown the upper claws hang from
  out.push(hoop([0, 2 * Y - 12, 0], [0, 1, 0], 18.6, 1.6, 1.7, (g, o, d) => abs(o) < 0.5 && abs(d) > 1.3 ? 'glow' : wrap(g * 16) < 0.12 ? 'gold' : 'gray'), ...circle(4, g => [bar(D(g, 4, 2 * Y - 12), D(g, 17.4, 2 * Y - 12), 1, 'gray')]), lathe(0, 0, [[2 * Y - 16, 1], [2 * Y - 14, 4.4], [2 * Y - 10, 4.4], [2 * Y - 8.4, 2.4]], (x, y, z, g) => abs(y - 2 * Y + 12) < 0.7 ? 'glow' : wrap(g * 8) < 0.16 ? 'gold' : 'iron'));
  // beams from the floor and the crown into its points
  out.push(limb([[0, 14, 0, 1.5], [0, Y - 21, 0, 0.7]], 'whitelight'), limb([[0, 2 * Y - 15, 0, 1.3], [0, Y + 21, 0, 0.7]], 'whitelight'), ...[17, 21, 25].map((y, i) => torus([0, y, 0], [0, 1, 0], 4.4 - i, 0.5, 'glow')));
  // the floor: a dais, channels of light in to the middle, signs between
  out.push(lathe(0, 0, [[12, 9], [13.4, 9], [13.5, 6.6], [15, 5.4]], (x, y, z, g, d) => y > 14.4 && d < 3 ? 'whitelight' : y < 13.4 && y > 12.7 ? 'glow' : wrap(g * 8) < 0.12 ? 'gold' : 'iron'));
  out.push({ lo: [-23.6, 9, -23.6], hi: [23.6, 12, 23.6], at: (x, y, z) => { const o = oct(x, z), q = hypot(x, z), a = atan2(z, x), g = wrap(a / (2 * PI)); if (max(abs(x), abs(z)) > 23.4 || o > 27) return null; if (o > 25.8 || max(abs(x), abs(z)) > 22.4) return y > 11 ? 'gold' : 'gray'; if (y < 11) return 'gray'; const f = abs(sin(2 * a)), c = abs(cos(2 * a)) * q; if (c < 1.3 && q > 9 || abs(q - 20.6) < 0.45 || abs(q - 13.4) < 0.45) return y > 11.6 ? null : 'glow'; if (q > 14 && q < 20) { const k = wrap(g * 16), w = k * 2 * PI / 16 * q; if (sign(floor(g * 16) * 3 + 4, (w - q * 0.196 + 2) * 2, (q - 15) * 2)) return 'accent'; } return f > 2 ? 'dark' : wrap(q / 6.9) < 0.06 ? 'gray' : 'dark'; } });
  return out;
} };

// ---------------------------------------------------------------- a reef: an arch of coral, an old turtle over it, fish in their hundreds
const reef = { high: 84, parts: () => {
  const out = [], skin = (x, y, z) => noise(x * 1.1, y * 1.1, z * 1.1, 2) > 0.45 ? 'dark' : noise(x * 1.1, y * 1.1, z * 1.1, 2) > -0.1 ? 'moss' : 'lime';
  // the turtle: scutes on its back, flippers out like wings
  const T = [0, 68, 1];
  out.push(...pair([ball(1.7, 71.6, 17.6, 0.6, 0.7, 0.7, 'dark'), blade([6.4, 67, 7], [20.6, 71.4, -1], [-0.3, 1, 0], 3.1, (s, u) => abs(u) > 0.72 ? 'pale' : noise(s * 9, u * 3, 1, 4) > 0.1 ? 'moss' : 'green', { thick: 0.95, c: -1.6, point: 0.35 }), blade([5, 66, -8], [11, 64, -16], [0, 1, 0], 2.2, (s, u) => abs(u) > 0.7 ? 'pale' : 'moss', { thick: 0.8, point: 0.4 })]));
  out.push(limb([[0, 68, 9, 2.4], [0, 70, 14, 2.5], [0, 70.4, 17.6, 1.9]], (x, y, z) => y < 68.8 + (z - 12) * 0.1 ? 'pale' : skin(x, y, z)), limb([[0, 67, -11, 1.1], [0, 66.4, -14, 0.2]], 'moss'));
  out.push({ lo: [-11, 61, -13], hi: [11, 77, 13], at: (x, y, z) => { const a = x / 9.8, c = (z - T[2] + (z < 0 ? 0 : 0)) / 11.6, r = hypot(a, c); if (r > 1) return null; const top = T[1] + 6.4 * sqrt(1 - r * r) + 0.16 * (z), low = T[1] - 2.4 * sqrt(1 - r * r) + 0.1 * z; if (y > top || y < low) return null; if (y < T[1] - 0.2 + 0.1 * z) return wrap(z / 3.4) < 0.14 || abs(x) < 0.3 ? 'gold' : 'pale'; if (r > 0.9) return wrap(atan2(c, a) / (2 * PI) * 22) < 0.16 ? 'dark' : 'gold'; const row = floor((z + 20) / 4.4), k = wrap((z + 20) / 4.4), u = abs(x), seam = u < 3.1 ? abs(u - 3.1) < 0.4 || k < 0.1 : wrap((z + 22 + u * 0.4) / 4.8) < 0.1 || abs(u - 3.2) < 0.4 || abs(u - 7.6) < 0.35; return seam ? 'dark' : 'brown'; } });
  // fish: a great turning shoal, and others among the coral
  const plain = (body, back, fin) => (a, b, p) => p === 'fin' ? fin : a > 0.55 && a < 0.72 && b > 0 ? 'dark' : b > 0.2 ? back : body, clown = (a, b, p) => p === 'fin' ? 'orange' : a > 0.7 && a < 0.8 && b > 0 ? 'dark' : abs(a - 0.4) < 0.13 || abs(a + 0.2) < 0.13 || a < -0.85 ? 'pale' : 'orange', tang = (a, b, p) => p === 'fin' ? 'yellow' : a > 0.68 && b > 0 ? 'dark' : abs(b - 0.35) < 0.2 ? 'dark' : 'blue';
  for (let i = 0; i < 30; i++) { const t = i / 30, g = t * 4 * PI + 0.3 * chance(i, 1), r = 17 + 4 * chance(i, 2), y = 40 + 17 * t + 4 * (chance(i, 3) - 0.5); out.push(fish([cos(g) * r, y, sin(g) * r], g + PI / 2, 2 + 0.6 * chance(i, 4), i % 7 ? plain('yellow', 'gold', 'orange') : plain('pale', 'sky', 'blue'), { up: 0.16, wide: 0.3 })); }
  out.push(fish([4, 37, 13], 0.4, 4, clown), fish([-5, 33, 16], 0.1, 3.2, clown), fish([15.6, 30, 12], 2.5, 4.2, tang, { tall: 0.6 }), fish([-16.4, 37, 8], 1.2, 3.8, tang, { tall: 0.6 }), fish([12, 44, -12], 3.6, 4, plain('red', 'plum', 'rose')), fish([-13, 46, -10], 5.6, 3.6, plain('purple', 'mauve', 'yellow'), { tall: 0.62 }));
  // an octopus let down over the arch
  out.push(...pair([ball(1.7, 53.4, 7.7, 0.95, 0.95, 0.8, (x, y) => abs(y - 53.4) < 0.3 ? 'dark' : 'amberlight')]), ball(0, 56, 3.4, 4, 4.8, 4.4, (x, y, z) => noise(x * 1.2, y * 1.2, z * 1.2, 5) > 0.6 ? 'orange' : 'red'), ball(0, 52, 5, 3.4, 2.6, 3.2, 'red'), ...circle(8, (g, i) => { const c = cos(g + 0.3), s = sin(g + 0.3), k = i & 1 ? 1 : -1, l = 7 + 4 * chance(i, 2); return bend([[c * 2, 51.4, 4 + s * 2, 1.5], [c * l, 50.6 - (i % 3), 4 + s * 5.6, 1.2], [c * (l + 2.4), 44 - (i % 3) * 2, 4 + s * 6.6, 0.9], [c * (l + 1) + k * 1.4, 40.4 - (i % 3) * 2, 4 + s * 7.4, 0.6], [c * (l - 0.6) + k * 2, 42 - (i % 3) * 2, 4 + s * 8.4, 0.3]], (x, y, z, t) => wrap(t * 14) < 0.3 ? 'pink' : 'red', 3); }));
  // corals: forked, fans, tables, tubes and brains
  [[-13, 14, 12, 5.6, 1.4, 'red', 'pink'], [13.6, 13, 13.6, 5, 1.25, 'purple', 'lilac'], [-17, 13, -6, 5.4, 1.3, 'orange', 'yellow'], [17, 13, -5, 5.6, 1.3, 'pink', 'whitelight'], [5, 48.6, -1, 4, 1, 'mauve', 'purplelight'], [-7.4, 47, -3, 4, 1.05, 'yellow', 'pale'], [2, 13, -18, 6, 1.4, 'blue', 'bluelight']].forEach(([x, y, z, l, r, a, b], i) => out.push(...fork([x, y, z], [0, 1, 0], l, r, 3, i + 2, a, b)));
  const fan = (x, y, z, R, g, a, b) => ({ lo: [x - R, y, z - R], hi: [x + R, y + R * 1.9, z + R], at: (X, Y, Z) => { const u = (X - x) * cos(g) + (Z - z) * sin(g), v = Y - y, o = -(X - x) * sin(g) + (Z - z) * cos(g) - 0.5 * sin(u * 0.4); if (abs(o) > 0.55) return null; if (v < R * 0.4 && abs(u) < 0.8) return a; const q = hypot(u, v - R * 0.95), h = atan2(u, v); if (q > R * (0.93 + 0.06 * sin(h * 9)) || v < 1) return null; const d = hypot(u, v); return abs(wrap(h * 4.4 + 0.25 * sin(d)) - 0.5) < 0.09 + 0.7 / (d + 1) ? a : wrap(d / 1.7) < 0.36 ? b : null; } });
  out.push(fan(-6, 12.6, 18, 5.4, 0.3, 'purple', 'mauve'), fan(20, 12.6, 5, 5, 1.3, 'orange', 'yellow'), fan(-20.4, 12.6, 6, 5.4, 1.7, 'red', 'rose'), fan(9, 42, 6, 4.6, 0.7, 'plum', 'pink'));
  [[-9, 6.4, 24, 5.6], [10.6, 8, 27, 5], [-11.6, 5, 32, 4], [9, -10, 25, 6]].forEach(([x, z, y, r], i) => out.push(lathe(x, z, [[y - 5, 1.2], [y - 1.4, 1.8], [y, r], [y + 0.9, r]], (a, b, c, g, d) => b > y ? d > r - 0.9 ? 'pale' : wrap(d / 1.5) < 0.4 ? ['lilac', 'sky', 'pink', 'lime'][i] : ['mauve', 'blue', 'rose', 'green'][i] : 'brown')));
  [[8, 18, 9], [10, 19.6, 6.4], [6, 20, 5], [-19, -14, 12], [-16.6, -16, 8.6], [-20.4, -17, 7]].forEach(([x, z, h], i) => out.push(lathe(x, z, [[12, 1.3], [12 + h, 1.9]], (a, y, c, g, d, r) => d < r - 0.75 && y > 9 + h ? y < 10 + h ? 'amberlight' : 'none' : y > 11.4 + h ? 'pale' : wrap(y / 1.8) < 0.3 ? 'copper' : 'yellow')));
  out.push(ball(-2, 14, 15, 4, 3.4, 3.8, (x, y, z) => sin(x * 2.2 + sin(z * 1.7) * 1.7 + y) > 0.2 ? 'lime' : 'green'), ball(15, 13.6, -15, 4.6, 4, 4.6, (x, y, z) => sin(x * 2 + sin(z * 1.8) * 1.6 + y) > 0.2 ? 'pink' : 'rose'));
  // anemones, their tips alight
  [[3, 13.4, 20.4, 0], [-15.6, 13, 18, 1], [19.4, 13, 17, 2], [0, 47.4, 9.4, 3]].forEach(([x, y, z, k]) => out.push(...circle(11, (g, i) => { const r = 1 + 1.6 * (i % 3) * 0.6; return [...bend([[x + cos(g) * r * 0.4, y - 1, z + sin(g) * r * 0.4, 0.55], [x + cos(g) * r, y + 1.6, z + sin(g) * r, 0.5], [x + cos(g + 0.5) * r * 1.4, y + 3.4 + chance(i, k), z + sin(g + 0.5) * r * 1.4, 0.4]], ['sky', 'mauve', 'lime', 'rose'][k], 2), ball(x + cos(g + 0.5) * r * 1.4, y + 3.8 + chance(i, k), z + sin(g + 0.5) * r * 1.4, 0.55, 0.55, 0.55, ['bluelight', 'purplelight', 'greenlight', 'whitelight'][k])]; })));
  // weed, tall at the back, and bubbles
  [[-20, -20, 44], [-15, -21, 36], [20.4, -19, 48], [21, -13, 34], [13, -21.4, 40], [-21, 14, 22]].forEach(([x, z, h], i) => { const pt = t => [x + 1.6 * sin(t * 7 + i), 11 + h * t, z + 1.2 * cos(t * 6 + i * 2)]; out.push(...bend(Array.from({ length: 8 }, (_, j) => [...pt(j / 7), 0.6 - 0.3 * j / 7]), 'moss', 2)); for (let j = 1; j < h / 2.6; j++) { const p = pt(j * 2.6 / h), g = j * 2.4 + i; out.push(blade(p, add(p, [cos(g) * 3.4, 2.4, sin(g) * 3.4]), [0, 1, 0], 0.95, j & 1 ? 'green' : 'moss', { thick: 0.4 })); } });
  for (let i = 0; i < 22; i++) { const k = i % 3, t = floor(i / 3) / 7, r = 0.5 + 0.6 * chance(i, 5); out.push(ball([15, -9, 4][k] + 1.4 * sin(i * 2), 22 + 40 * t, [17, 20, -17][k] + 1.4 * cos(i * 1.7), r, r, r, i & 1 ? 'pale' : 'sky')); }
  // a chest under the arch, open and full
  out.push(...Array.from({ length: 14 }, (_, i) => ball(-3 + 6 * chance(i, 1), 18.4 + chance(i, 2), 5 + 3 * chance(i, 3), 0.9, 0.7, 0.9, i % 4 ? 'gold' : ['redlight', 'greenlight', 'bluelight', 'purplelight'][i >> 2])), slab([0, 21, 2.6], [1, 0, 0], [0, 1, -0.5], [4.4, 2.6, 0.9], (a) => abs(abs(a) - 2.8) < 0.5 ? 'gold' : 'wood'), block(-4.4, 4.4, 12, 18.4, 3.4, 9, (x, y, z) => abs(abs(x) - 2.8) < 0.5 || y > 17.6 || abs(x) < 0.8 && y > 15 && z > 8 ? 'gold' : 'wood'));
  // the arch and the rocks, crusted over
  const crust = (x, y, z) => { const n = noise(x * 0.5, y * 0.5, z * 0.5, 7); return n > 0.72 ? 'moss' : n < -0.75 ? 'dark' : 'gray'; };
  out.push(...bend([[-13, 9, 1, 8], [-12.4, 22, 1, 5.6], [-9, 34, 1.4, 4.8], [-2, 43, 2, 4.6], [6, 42, 2, 4.6], [11.6, 32, 1, 5], [13, 20, 0, 5.6], [13.6, 9, -1, 7.6]], crust, 4), ball(-15, 10, -13, 7, 6, 7, crust), ball(4, 9, -17, 8, 5, 6, crust), ball(16, 10, 9, 6, 4.4, 6, crust), ball(-12, 10, 13, 6, 5, 6, crust));
  out.push({ lo: [-22.6, 9, -22.6], hi: [22.6, 14, 22.6], at: (x, y, z) => { const o = oct(x, z), h = 11.8 + 0.7 * sin(x * 0.4 + 1) + 0.6 * sin(z * 0.5 + 0.4 * x); return o > 22.4 ? null : o > 21 ? y > 11.4 ? y > 12.4 ? null : 'gold' : 'body' : y > h ? null : wrap((z + 0.4 * x + sin(x * 0.7)) / 2.4) < 0.24 ? 'copper' : 'sand'; } });
  return out;
} };

// ---------------------------------------------------------------- a clockwork as tall as a tower: wheels that mesh, a dial, a swinging weight, a bell
const gears = { high: 90, parts: () => {
  const K = 0.573, out = [], Z = [0, 0, 1], metal = (m, d, l = 'gold') => (k, g, q, o) => k === 'tooth' ? m : k === 'rim' ? wrap(g * 24) < 0.08 ? 'dark' : abs(o) > 0.6 && wrap(q / 1.7) < 0.3 ? l : m : k === 'hub' ? l : d;
  const G = [[0, 42, -2], 30, 0], train = [[G, 'gold', 'copper', 6], [mesh(G, 0.135, 14, K), 'copper', 'brown', 5], [mesh(G, 0.372, 12, K), 'iron', 'gray', 4], [mesh(G, 0.7, 16, K), 'iron', 'gray', 6], [mesh(G, 0.824, 12, K), 'copper', 'brown', 5]];
  // the dial, with its hours and hands, before the great wheel
  const c = G[0], hand = (g, l, w, ink) => blade([c[0], c[1], 7.6], [c[0] + cos(g) * l, c[1] + sin(g) * l, 7.6], Z, w, ink, { thick: 0.5, point: 0.3 });
  out.push(ball(c[0], c[1], 8, 1.8, 1.8, 1.6, 'glow'), hand(2.3, 8.4, 1.3, 'dark'), hand(0.75, 12.4, 0.95, 'dark'), hoop([c[0], c[1], 5.4], Z, 12.4, 2.5, 0.9, (g, o, d) => { if (abs(d) > 1.9) return 'gold'; const k = wrap(g * 12 + 0.5), a = (k - 0.5) * 2 * PI / 12 * 12.4; return abs(a) < 0.45 || floor(g * 12 + 0.5) % 3 === 0 && abs(abs(a) - 1.1) < 0.4 ? 'dark' : o > 0 ? 'pale' : 'gold'; }), hoop([c[0], c[1], 5.4], Z, 8.6, 0.5, 0.6, 'glow'), ...circle(4, g => [bar([c[0] + cos(g + 0.78) * 2, c[1] + sin(g + 0.78) * 2, 5], [c[0] + cos(g + 0.78) * 10, c[1] + sin(g + 0.78) * 10, 5], 0.7, 'gold')]));
  // the train, and smaller wheels before and behind on the same axles
  for (const [[p, t, f], a, b, s] of train) out.push(cog(p, Z, t * K, t, 1.9, metal(a, b), { spokes: s, phase: f, rim: t > 20 ? 0.2 : 0.26 }));
  const [, B, C, E, F] = train.map(q => q[0]), fore = (q, t, z, a, b, s = 5) => { const p = [q[0][0], q[0][1], z]; return cog(p, Z, t * K, t, 1.2, metal(a, b), { spokes: s, rim: 0.3 }); };
  out.push(fore(B, 9, 2.6, 'gold', 'copper', 4), fore(C, 8, 2.6, 'copper', 'brown', 4), fore(E, 10, 2.6, 'gold', 'copper', 5), fore(F, 8, 2.6, 'iron', 'gray', 4));
  out.push(cog([4, 47, -9.4], Z, 34 * K, 34, 1.3, metal('copper', 'brown', 'iron'), { spokes: 8, rim: 0.16 }), cog([-14, 25, -9.4], Z, 12 * K, 12, 1.3, metal('gold', 'copper'), { spokes: 5 }));
  for (const [p] of train.map(q => q[0])) out.push(limb([[p[0], p[1], -15, 1.5], [p[0], p[1], 5, 1.5]], 'iron'), ball(p[0], p[1], 5, 1.7, 1.7, 1.2, 'gold'));
  // the pendulum, at the end of its swing
  { const q = [0, 42, 10], e = [9, 17, 10.4]; out.push(hoop(e, Z, 3.6, 1.2, 0.9, 'gold'), hoop(e, Z, 1.6, 1.6, 1.1, (g, o, d) => d < -0.6 ? 'glow' : wrap(g * 8) < 0.2 ? 'gold' : 'copper'), bar(q, e, 0.75, 'gold'), bar([0, 44, 10], [0, 44, 6], 0.8, 'dark'), ball(...q, 1.4, 1.4, 1.2, 'gold')); }
  // the frame: two iron towers with braces, beams that carry the axles, a top like a gable
  out.push(...pair([-14.6].map(z => ({ lo: [18.4, 11, z - 2], hi: [22.6, 74, z + 2], at: (x, y, w) => { const a = abs(x - 20.5), b = abs(w - z), k = wrap((y - 11) / 8); return y > 73 || y < 13 ? 'gold' : a > 1.3 && b > 1.2 ? 'dark' : abs(a > b ? abs(k - 0.5) * 8 - 2 - b : abs(k - 0.5) * 8 - 2 - a) < 0.5 || k < 0.1 ? 'iron' : null; } }))), ...[18, 42, 64].map(y => block(-20, 20, y - 1.3, y + 1.3, -15.6, -13.6, (x, b) => abs(b - y) > 0.8 ? 'gold' : wrap(x / 3) < 0.2 ? 'gold' : 'dark')), ...pair([bar([20.5, 73, -14.6], [6, 78, -10], 1.4, 'dark'), bar([20.5, 73, -14.6], [6, 71, -6], 1, 'iron')]));
  // the bell and its hammer
  out.push(lathe(0, -7, [[66, 6.4], [67, 6.2], [69, 4.8], [73, 4], [76, 3], [77, 0.6]], (x, y, z, g, d, r) => d < r - 1 && y < 75 ? y < 67.6 ? 'none' : 'dark' : y < 67.2 || abs(y - 74) < 0.5 ? 'copper' : abs(y - 71) < 0.7 && wrap(g * 12) < 0.4 ? 'dark' : 'gold'), ball(0, 66, -7, 1.5, 1.7, 1.5, 'iron'), bar([-6, 78, -7], [6, 78, -7], 1.2, 'dark'), ball(0, 78, -7, 1.8, 1.8, 1.8, 'gold'), limb([[0, 79, -7, 0.9], [0, 87, -7, 0.3]], 'gold'), blade([0, 84, -7], [5.4, 84, -7], Z, 1.7, 'accent', { thick: 0.5, point: 0.95 }), limb([[-13, 66, -7, 0.7], [-8.4, 71, -7, 0.7]], 'iron'), limb([[-9.6, 72, -7, 1.7], [-6.6, 69.4, -7, 1.7]], 'dark'));
  // weights on chains, down from the top beam
  out.push(...[[-17, 34], [16.6, 26]].flatMap(([x, y]) => [...Array.from({ length: floor((63 - y - 5) / 1.9) }, (_, i) => torus([x, y + 7 + i * 1.9, -12], i & 1 ? [1, 0, 0] : Z, 0.85, 0.35, 'gold')), lathe(x, -12, [[y - 5, 0.4], [y - 3.6, 2.5], [y + 4, 2.5], [y + 5.4, 0.8], [y + 6.6, 0.8]], (a, b, d, g) => abs(b - y) < 1 ? 'glow' : wrap(b / 2.6) < 0.2 ? 'dark' : 'gold')]));
  // steam from two valves, a workbench of spare wheels, and the bed it all stands on
  out.push(...pair([lathe(20, 8, [[13, 2.2], [14, 1.6], [21, 1.6], [22, 2.4], [23, 2.4]], (x, y) => y < 14 || y > 22 ? 'gold' : wrap(y / 2.6) < 0.2 ? 'dark' : 'copper'), ...[0, 1, 2, 3].map(i => ball(20 - i * 0.7 + sin(i * 2), 24.6 + i * 2.6, 8 + cos(i * 2), 1.2 + i * 0.4, 1.2 + i * 0.3, 1.2 + i * 0.4, i & 1 ? 'pale' : 'ash'))]));
  out.push(cog([-15.6, 14.6, 16], [0.2, 1, 0.1], 4.6, 8, 1, metal('copper', 'brown')), cog([-11, 17.4, 18.6], [-0.5, 0.6, 0.7], 3.5, 7, 0.8, metal('iron', 'gray')), cog([15.6, 14.4, 17], [0, 1, 0.12], 5.2, 9, 1, metal('gold', 'copper')), bar([13, 15.8, 21], [20, 15.8, 13], 0.55, 'iron'));
  out.push({ lo: [-23.6, 9, -21], hi: [23.6, 13, 22], at: (x, y, z) => { const a = abs(x); if (a > 23.4 || z < -20.6 || z > 21.6 || a > 21 && z > 19.2) return null; const e = min(23.4 - a, z + 20.6, 21.6 - z); return e < 1 ? y > 10.4 && y < 11.4 ? 'glow' : y > 12 ? 'gold' : 'dark' : y > 12 ? wrap(x / 4) < 0.08 || wrap(z / 4) < 0.08 ? 'dark' : wrap(x / 4 + 0.08) < 0.2 && wrap(z / 4 + 0.08) < 0.2 ? 'gold' : 'gray' : 'dark'; } });
  return out;
} };

export const GRAND_C = { station, sentinel, lion, lotus, hourglass, energy, reef, gears };
