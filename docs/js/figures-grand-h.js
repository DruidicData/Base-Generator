// The last of the centrepieces drawn anew as great monuments (as figures-grand-a.js); the emblem has a file of its own, emblem-grand.js, under another licence.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, circle, bend, lathe, hoop, torus, bar, mast, slab, shard, spin, shift, pine, brazier, noise, chance, wrap, add, sub, cross, unit, dot } from './grand-kit.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI, sqrt } = Math;
const TAU = 2 * PI, F = PI / 4;

// ---------------------------------------------------------------- the mind that the machines think: towers of servers, their lines drawn up into a brain
const racks = { high: 92, parts: () => {
  const out = [], C = [0, 73, 0], T = q => shift(spin(q, -0.5), C), LED = ['greenlight', 'greenlight', 'bluelight', 'amberlight', 'greenlight', 'redlight'];
  // the brain: two halves in folds, light down between them, the small one behind it
  out.push({ lo: [-13, -11, -15], hi: [13, 12, 15], at: (x, y, z) => { const a = abs(x), q = hypot((a - 5.4) / 7.4, (y - 0.6 + 0.016 * z * z) / 10, z / 14.4); if (q > 1.02 || y < -7.4) return null; if (a < 0.8) return q < 0.86 ? 'whitelight' : null; const n = sin(y * 0.95 + 2 * sin(z * 0.5 + a * 0.45) + a * 0.5) + 0.9 * sin(z * 0.8 + 1.9 * sin(y * 0.5 - a * 0.5)); return abs(n) < 0.36 ? q > 0.92 ? null : 'plum' : q > 0.97 + 0.03 * abs(n) ? null : abs(n) < 0.62 ? 'rose' : 'pink'; } });
  out.push({ lo: [-7, -12, -15], hi: [7, -4, -4], at: (x, y, z) => hypot(x / 7, (y + 8) / 4, (z + 9.4) / 5) < 1 ? wrap(y / 1.8) < 0.3 ? 'purplelight' : 'rose' : null });
  const brain = out.splice(0).map(T); out.push(...brain);
  // thoughts that go round it
  out.push(torus(C, [0.3, 1, -0.24], 18, 0.35, g => wrap(g * 26) < 0.5 ? 'whitelight' : 'line'), ...circle(5, g => { const n = unit([0.3, 1, -0.24]), u = unit(cross(n, [0, 0, 1])), v = cross(n, u); return [ball(...add(add(C, u, cos(g) * 18), v, sin(g) * 18), 1.4, 1.4, 1.4, 'whitelight')]; }));
  // the stem of light it stands on, in a cage of rings
  out.push(lathe(0, 0, [[11, 6], [13, 6], [14, 4.4], [16, 3.2], [58, 3.2], [62, 5], [66, 6.4]], (x, y, z, g, d, r) => y < 14 ? wrap(g * 12) < 0.3 ? 'gold' : 'dark' : y > 59 ? 'dark' : wrap(y / 11) < 0.14 ? 'gold' : wrap(g * 3 + y / 16) < 0.4 ? 'line' : 'dark'));
  // the towers: a frame, and servers in rows, each with its lights
  const tower = (x0, z0, w, d, h, k) => block(x0, x0 + w, 11, 11 + h, z0, z0 + d, (x, y, z) => {
    const u = x - x0, v = z - z0, Y = y - 13, fx = min(u, w - u), fz = min(v, d - v); if (Y < 0 || y > 9.6 + h) return Y > -0.9 && Y < -0.2 ? 'line' : 'dark'; if (fx < 0.9 && fz < 0.9) return 'dark';
    const side = fz < fx, s = side ? u : v, S = side ? w : d, near = min(fx, fz), row = floor(Y / 2.7), t = Y - row * 2.7, n = floor(chance(row, k, side ? 1 : 2) * 5); if (s < 1.2 || s > S - 1.2) return near < 0.4 ? null : 'dark';
    if (t < 0.7) return near < 0.8 ? null : 'dark'; if (near > 0.9) return 'dark';
    if (t > 1.2 && t < 2.2) { const c = floor((s - 1.2) / 1); if (c < 2) return LED[floor(chance(row, k, c + (side ? 5 : 9)) * 6)]; if (n === 1 && c > 2 && s < S - 2) return 'line'; if (n === 2 && c > 2 && c & 1) return 'dark'; if (n === 3 && s > S - 3.4) return 'bluelight'; }
    return n === 4 ? 'ash' : 'gray';
  });
  const towers = [[-19, -19, 12, 12, 46], [7, -20, 12, 11, 36], [-20, 7, 11, 12, 36], [-19, -5.4, 9, 10.4, 30], [-5, -20, 10.4, 9, 26], [11, -7, 9, 11, 21], [-7, 11, 11, 9, 21]];
  out.push(...towers.map(([a, b, w, d, h], i) => tower(a, b, w, d, h, i)));
  // the lines: up out of every tower and in to the foot of the brain
  towers.forEach(([a, b, w, d, h], i) => { for (let j = 0; j < 3; j++) { const x = a + w * (0.25 + 0.25 * j), z = b + d * (0.25 + 0.25 * j), y = 11 + h, g = atan2(z, x) + (j - 1) * 0.2; out.push(...bend([[x, y - 1, z, 0.75], [x, y + 5, z, 0.75], [x * 0.66, min(58, y + 14), z * 0.66, 0.75], [cos(g) * 5.4, 62, sin(g) * 5.4, 0.7]], (p, q, r, t) => abs(wrap(t * 2 + i * 0.3) - 0.5) < 0.05 ? 'whitelight' : ['blue', 'orange', 'dark'][j], 5)); } });
  // in front: a table of light with the shape of a thought on it, the one who looks after it all
  out.push(lathe(13, 13, [[11, 3], [12, 2], [14.6, 2], [15.6, 4.6], [16.6, 4.6]], (x, y, z, g, d) => y > 16 && d < 3.8 ? 'glow' : 'dark'), torus([13, 21, 13], [0.3, 1, 0], 3.4, 0.35, 'line'), torus([13, 21, 13], [-0.8, 0.6, 0.4], 3.4, 0.35, 'bluelight'), ball(13, 21, 13, 1.5, 1.5, 1.5, 'whitelight'));
  out.push(...[ball(0, 8.8, 0, 1.3, 1.4, 1.3, 'sand'), ball(0, 9.6, -0.2, 1.4, 1, 1.4, 'brown'), limb([[0, 7, 0, 1.4], [0, 3.4, 0, 1.6]], 'pale'), limb([[1.6, 6.8, 0, 0.6], [2, 5, 2, 0.6]], 'pale'), limb([[-1.6, 6.8, 0, 0.6], [-1.2, 5, 2, 0.6]], 'pale'), slab([0.4, 5.4, 2.8], [1, 0, 0], [0, 1, 0.6], [1.6, 1.1, 0.35], 'bluelight'), limb([[0.7, 3, 0, 0.7], [0.7, 0, 0, 0.7]], 'dark'), limb([[-0.7, 3, 0, 0.7], [-0.7, 0, 0, 0.7]], 'dark')].map(q => shift(spin(q, -1.5), [6.4, 11, 17.4])));
  out.push({ lo: [-23.6, 9, -23.6], hi: [23.6, 11.4, 23.6], at: (x, y, z) => { const a = max(abs(x), abs(z)); if (a > 23.4) return null; if (a > 21.8) return y > 10 && y < 10.8 ? 'line' : 'dark'; if (y > 11) return null; const u = abs(wrap(x / 5 + 0.5) - 0.5) * 5, v = abs(wrap(z / 5 + 0.5) - 0.5) * 5; return min(u, v) < 0.3 ? 'dark' : abs(hypot(x, z) - 9) < 0.5 || abs(x - z) < 0.6 && hypot(x, z) > 9 ? 'glow' : 'ash'; } });
  return out;
} };

// ---------------------------------------------------------------- a crystal the height of a tower, burst and held together by four who will not let go
const shards = { high: 98, parts: () => {
  const out = [], small = k => ['accent', 'glow', 'bar', 'glow'][k & 3], tone = (k, e) => e ? 'pale' : ['accent', 'glow', 'bar', 'accent', 'glow', 'bar'][k % 6];
  // the great crystal in five pieces, each a little out of its place, and the light that shows between them
  const R = y => y < 38 ? 9.6 * (y - 24) / 14 : y < 66 ? 9.6 + (y - 38) * 0.04 : 10.7 * (96 - y) / 30, cuts = [[24, 0, 0], [39, 0.35, 0.2], [51, -0.4, 0.25], [64, 0.3, -0.4], [77, -0.3, -0.3], [99, 0, 0]];
  const off = [[0, -2, 0, 0], [2, -0.6, -2, 0.16], [-2, 0.4, 1.8, -0.2], [1.8, 1.4, -1.4, 0.24], [-1.2, 2.4, 1.2, -0.3]];
  off.forEach(([dx, dy, dz, turn], i) => { const ways = Array.from({ length: 6 }, (_, j) => { const g = j / 6 * TAU + 0.26 + turn; return [cos(g), sin(g)]; }); out.push({ lo: [-14, 22, -14], hi: [14, 98, 14], at: (X, Y, Z) => {
    const x = X - dx, y = Y - dy, z = Z - dz, [a, b, c] = cuts[i], [d, e, f] = cuts[i + 1], jag = 0.7 * sin(x * 1.3 + i) + 0.6 * sin(z * 1.1 + 2 * i); if (y < a + b * x + c * z + jag + 1.4 || y > d + e * x + f * z + 0.7 * sin(x * 1.3 + i + 1) + 0.6 * sin(z * 1.1 + 2 * i + 2) - 1.4) return null;
    const r = R(y); if (r <= 0) return null; let m = -9, m2 = -9, k = 0; for (let j = 0; j < 6; j++) { const q = x * ways[j][0] + z * ways[j][1]; if (q > m) { m2 = m; m = q; k = j; } else if (q > m2) m2 = q; }
    return m > r ? null : m < r - 3 ? 'whitelight' : tone(k, m - m2 < 0.55);
  } }); });
  out.push(lathe(0, 0, [[28, 0.6], [40, 6], [66, 6], [92, 0.4]], 'whitelight'));
  // splinters in two rings about it
  out.push(...circle(11, (g, i) => { const n = unit([0.34, 1, -0.2]), u = unit(cross(n, [0, 0, 1])), v = cross(n, u), r = 17.6 + 2 * chance(i, 1), p = add(add([0, 47, 0], u, cos(g) * r), v, sin(g) * r), l = 3.4 + 3.6 * chance(i, 2), d = unit([0.5 * (chance(i, 3) - 0.5), 1, 0.5 * (chance(i, 4) - 0.5)]); return [shard(p, add(p, d, l), 1.9, 5, (k, s, e) => e && s > 0.5 ? 'whitelight' : small(k + i), { tip: 0.6, foot: 0.6 }), shard(p, add(p, d, -l), 1.6, 5, (k, s, e) => e && s > 0.5 ? 'whitelight' : small(k + i), { tip: 0.8, foot: 0.9 })]; }));
  out.push(...circle(8, (g, i) => { const n = unit([-0.4, 1, 0.3]), u = unit(cross(n, [0, 0, 1])), v = cross(n, u), r = 14.4 + 2 * chance(i, 6), p = add(add([0, 73, 0], u, cos(g) * r), v, sin(g) * r), l = 2.4 + 2.4 * chance(i, 7); return [shard(p, add(p, [0.3, l, 0.2]), 1.4, 5, (k, s, e) => e && s > 0.5 ? 'whitelight' : small(k + i), { tip: 0.6, foot: 0.6 }), shard(p, add(p, [-0.2, -l, 0]), 1.2, 5, (k, s, e) => e && s > 0.5 ? 'whitelight' : small(k + i), { tip: 0.8, foot: 0.9 })]; }));
  // the four: stone figures in hoods, arms up, light from their hands to the crystal
  const keeper = [
    limb([[-5.4, 28.6, 5, 0.45], [0, 33, 12, 0.45]], 'whitelight'), limb([[5.4, 28.6, 5, 0.45], [0, 33, 12, 0.45]], 'whitelight'), ...[-1, 1].flatMap(k => [ball(k * 5.4, 28.4, 4.8, 1.6, 1.6, 1.6, 'whitelight'), limb([[k * 5.4, 26.6, 4.2, 1.1], [k * 5.4, 24.4, 3, 1]], 'sand'), limb([[k * 5.4, 25, 3.2, 2.1], [k * 4.6, 20.6, 1, 1.9], [k * 2.6, 18.4, -0.4, 1.7]], (x, y) => y > 24 ? 'gold' : 'accent'), limb([[k * 5.4, 24, 2.4, 1.5], [k * 5.6, 18.6, 0.6, 0.5]], 'accent')]),
    ball(-0.9, 23.4, 3.2, 0.5, 0.5, 0.6, 'whitelight'), ball(0.9, 23.4, 3.2, 0.5, 0.5, 0.6, 'whitelight'), ball(0, 23.2, 2, 1.9, 2.4, 1.5, 'dark'), ball(0, 23.6, 0, 3, 3.6, 3.2, (x, y, z) => z > 1.6 ? 'gold' : 'accent'), limb([[0, 25.6, -1.2, 1.8], [0, 27, -3.6, 0.5]], 'accent'),
    ...[1, -1].map(k => slab([0, 11, k * 4.5], [1, 0, 0], [0, 1, k * -0.18], [1.2, 7.6, 0.7], a => abs(a) > 0.7 ? 'gold' : 'dark')), lathe(0, 0, [[0, 5.6], [2, 5.2], [12, 3.4], [18, 3], [21, 1.8]], (x, y, z, g) => y < 1.6 ? 'gold' : wrap(g * 9) < 0.2 && y < 15 ? 'dark' : 'accent')];
  for (let i = 0; i < 4; i++) { const g = i * PI / 2; out.push(...keeper.map(q => shift(spin(q, PI / 2 + g), [cos(g) * 16.8, 11.6, sin(g) * 16.8]))); }
  // the circle on the floor, its signs alight, a stump of the crystal still rooted there
  out.push(...circle(7, (g, i) => { const r = i ? 3.4 : 0; return [shard([cos(g) * r, 11, sin(g) * r], [cos(g) * r * 1.9, 15 + 6 * chance(i, 9), sin(g) * r * 1.9], 1.9, 6, (k, s, e) => e && s > 0.5 ? 'whitelight' : small(k + i), { tip: 0.5 })]; }));
  out.push({ lo: [-23, 9, -23], hi: [23, 12.4, 23], at: (x, y, z) => { const q = hypot(x, z), g = atan2(z, x); if (q > 22.7) return null; if (q > 21) return y > 12 ? null : wrap(g * 24 / TAU) < 0.12 ? 'gold' : 'gray'; if (y > 11.6) return null; const star = max(...[0, 1, 2].map(i => cos(((g + i * TAU / 3) % TAU + TAU) % TAU) * q)), st2 = max(...[0, 1, 2].map(i => cos(((g + PI + i * TAU / 3) % TAU + TAU) % TAU) * q)); if (abs(q - 19.6) < 0.5 || abs(q - 15) < 0.5) return 'glow'; if (q > 15 && q < 19.4) { const k = wrap(g * 20 / TAU), v = (q - 15.6) / 3.4, s = floor(g * 20 / TAU + 40) % 4; return k > 0.25 && k < 0.75 && v > 0 && v < 1 && (s === 0 ? abs(k - 0.5) < 0.09 || abs(v - 0.5) < 0.13 : s === 1 ? k < 0.36 || v > 0.74 : s === 2 ? abs(k - 0.25 - v * 0.5) < 0.09 : abs(v - 0.2) < 0.13 || abs(v - 0.8) < 0.13) ? 'line' : 'dark'; } return q < 15 && (abs(star - 7.4) < 0.45 || abs(st2 - 7.4) < 0.45) ? 'glow' : 'dark'; } });
  return out;
} };

// ---------------------------------------------------------------- a slice of the world, cut open from the grass to the fire, with the rig that drills it
const ore = { high: 96, parts: () => {
  const out = [], N = 3, top = (x, z) => 52 + 1.4 * sin(x * 0.2 + 1) + 1.2 * sin(z * 0.24), cut = (x, z) => x > N && z > N;
  // the rig on its deck over the pit: a derrick, its drill all the way down to the fire
  const D = [12, 12]; out.push(...mast(...D, 57, 88, 7, 2.2, 7.6, 0.75, 'orange', 'gray'), block(D[0] - 3.4, D[0] + 3.4, 87, 89.4, D[1] - 3.4, D[1] + 3.4, (x, y) => y > 88.4 ? 'gold' : 'dark'), bar([D[0], 89, D[1]], [D[0], 94, D[1]], 0.4, 'gray'), ball(D[0], 94.4, D[1], 1, 1, 1, 'redlight'), lathe(...D, [[72, 1.8], [77, 2.4], [80, 1.6]], (x, y) => y > 74 && y < 75.6 ? 'gold' : 'dark'), bar([D[0], 80, D[1]], [D[0], 87, D[1]], 0.5, 'iron'));
  out.push(lathe(...D, [[15, 0.2], [19, 2.6], [21, 3.2], [22, 1.4], [24, 1.4]], (x, y, z, g) => y > 21 ? 'gray' : wrap(g * 3 + y / 5) < 0.4 ? 'whitelight' : 'gold'), lathe(...D, [[23, 1.3], [73, 1.3]], (x, y, z, g) => wrap(g + y / 5) < 0.3 ? 'gold' : 'iron'), ...circle(9, (g, i) => [ball(D[0] + cos(g) * 4, 16 + 4 * chance(i, 1), D[1] + sin(g) * 4, 0.7, 0.7, 0.7, 'amberlight')]));
  out.push(block(3, 21.6, 55, 57, 3, 21.6, (x, y, z) => { const a = max(abs(x - D[0]), abs(z - D[1])); return a < 2.6 ? null : a > 8.8 ? 'gold' : wrap(x / 3) < 0.1 ? 'dark' : 'gray'; }), ...[[21, 21], [21, 4], [4, 21]].map(([x, z]) => bar([x, 13, z], [x, 55, z], 0.9, 'orange')), ...[[[21, 13, 21], [21, 34, 4]], [[21, 34, 21], [21, 55, 4]], [[21, 13, 21], [4, 34, 21]], [[21, 34, 21], [4, 55, 21]]].map(([a, b]) => bar(a, b, 0.45, 'gray')));
  // what stands on the grass: a hut, firs, a heap of ore with its belt, a tank
  out.push(...[[-18, -17, 15], [-12, -19, 12], [-19, -9, 13], [-3, -19, 14], [17, -18, 12], [-20, 17, 11]].flatMap(([x, z, h]) => pine(x, z, top(x, z) - 0.6, h, 'lime', 'moss')));
  out.push({ lo: [-19, 50, -1], hi: [-7, 66, 11], at: (x, y, z) => { const a = abs(x + 13), b = abs(z - 5), h = y - 52; if (h > 7) return a < 6 - (h - 7) * 0.95 && b < 6 ? wrap(h / 1.7) < 0.24 ? 'brown' : 'copper' : null; return a < 5 && b < 5 ? b > 4.2 && abs(x + 13) < 1.3 && h < 5.4 ? 'brown' : (a > 4 || b > 4) && h > 2.6 && h < 5 && abs(min(a, b) - 2.7) < 1 ? 'amberlight' : wrap(h / 1.7) < 0.2 ? 'brown' : 'wood' : null; } });
  out.push(...bend([[8, 58, 3, 1], [5, 60, -3, 1], [2, 60, -9, 1]], (x, y, z, t) => wrap(t * 9) < 0.4 ? 'gold' : 'dark', 4), ...Array.from({ length: 16 }, (_, i) => { const g = i * 2.4, r = 5.4 * sqrt(i / 16); return ball(4 + cos(g) * r, 53.4 + (5.4 - r) * 0.8, -12 + sin(g) * r, 1.7, 1.5, 1.7, ['copper', 'gold', 'red', 'gray', 'sky'][i % 5]); }), lathe(16, -8, [[52, 3.6], [61, 3.6], [63, 1.6]], (x, y) => y > 55 && y < 56.4 ? 'orange' : 'pale'));
  // veins in the rock, each a cloud of lumps; bones; a cave of crystals; a gallery with rails and lamps; water under the ground
  const veins = [[-14, 40, 23, 6, 4, 'copper'], [-3, 30, 23, 6, 3.4, 'gold'], [-16, 22, 23, 5, 3.4, 'redlight'], [23, 41, -3, 6, 3.6, 'orange'], [23, 27, -15, 6, 3.6, 'greenlight'], [23, 19, -3, 5, 3, 'bluelight'], [3, 37, 14, 6, 4, 'gold'], [14, 27, 3, 6, 4, 'bluelight'], [3, 21, 17, 5, 3, 'redlight'], [18, 44, 3, 5, 3, 'copper'], [-23, 38, 8, 6, 4, 'gold'], [-23, 25, -4, 6, 3.6, 'bluelight'], [-23, 36, -13, 5, 3.4, 'redlight'], [-10, 24, -23, 6, 3.6, 'copper'], [2, 38, -23, 6, 4, 'greenlight'], [13, 22, -23, 5, 3.4, 'orange'], [-13, 39, -23, 4, 3, 'gold']];
  const cell = v => floor(v / 1.7), lump = (x, y, z) => { for (const [a, b, c, r, h, k] of veins) { if (abs(x - a) > r || abs(z - c) > r || abs(y - b) > h) continue; const q = hypot((x - a) / r, (y - b) / h, (z - c) / r); if (q < 1 && chance(cell(x), cell(y), cell(z) + b) > 0.25 + q * 0.5) return k; } return null; };
  const cave = (x, y, z) => { const a = hypot((x - 23) / 6, (y - 33) / 4.4, (z + 13) / 7), b = hypot((x + 3) / 7.4, (y - 18.6) / 3.8, (z - 23) / 7); return a < 1 ? 1 : b < 1 && z > 14 ? 2 : abs(y - 46.4) < 2.7 && x > 14 && z < -4 && z > -22 ? 3 : 0; };
  out.push(...Array.from({ length: 11 }, (_, i) => shard([18.4 + 2 * chance(i, 1), 29.6 + (i & 1) * 7, -18 + i], [21 + 1.6 * chance(i, 2), 33 + (i & 1 ? 0.4 : 1.6) + chance(i, 3), -18.4 + i * 1.06], 1, 5, (k, s, e) => e ? 'whitelight' : k & 1 ? 'purplelight' : 'purple', { tip: 0.5 })), block(-10, 4, 15, 17.4, 16, 22.2, (x, y, z) => y > 16.4 ? wrap(x / 4 + z / 6) < 0.2 ? 'pale' : 'sky' : 'blue'));
  out.push(...[-18.4, -8.4].map(z => ball(17, 47.4, z, 0.9, 1.1, 0.9, 'amberlight')), block(18.6, 22, 44.8, 47.6, -15, -10, (x, y, z) => y > 46.8 ? 'gold' : 'copper'), bar([22, 44, -21.6], [22, 44, -4], 0.4, 'iron'), ...[-20, -13, -6].map(z => block(21.4, 22.8, 43.6, 49.4, z - 0.6, z + 0.6, 'wood')));
  const rib = i => bend([[-19 + i * 1.7, 34.4, 22.4, 0.5], [-19.4 + i * 1.7, 32, 23, 0.5], [-18.6 + i * 1.7, 29.4 + abs(i - 2) * 0.4, 22.6, 0.4]], 'pale', 3); out.push(...[0, 1, 2, 3, 4].flatMap(rib), ...bend([[-21.4, 33, 22.4, 0.5], [-17, 35, 22.4, 0.8], [-12, 35, 22.4, 0.8], [-9.4, 37, 22.4, 0.7]], 'pale', 4), limb([[-9, 37.4, 22.2, 1.6], [-6, 36.4, 22.4, 0.9]], 'pale'), ball(-8.8, 37.8, 23.4, 0.6, 0.6, 0.6, 'dark'));
  // the ground itself: grass, earth, stone, deep stone, the fire at the bottom
  out.push({ lo: [-23, 9, -23], hi: [23, 56, 23], at: (x, y, z) => {
    const a = max(abs(x), abs(z)), pit = cut(x, z), w = 1.1 * sin(x * 0.4 + z * 0.3) + 0.8 * sin(z * 0.5 - x * 0.2), T = top(x, z); if (a > 22.6 || y > T) return null;
    if (pit) return y > 14.6 ? null : a > 21.4 ? 'dark' : noise(x * 0.4, 1, z * 0.4, 2) > 0.35 ? 'dark' : noise(x * 0.4, 1, z * 0.4, 2) > -0.1 ? 'orangelight' : 'amberlight';
    if (a > 22 - 0.5 * chance(cell(x), cell(y), cell(z)) && y > 13 && y < 48 && chance(cell(x) + 3, cell(y), cell(z)) > 0.6) return null; if (cave(x, y, z)) return null;
    if (y > T - 2.2) return y > T - 0.9 ? noise(x * 0.3, 1, z * 0.3, 4) > 0.3 ? 'lime' : 'green' : 'green'; if (y > 44.6 + w) return chance(cell(x), cell(y), cell(z), 2) > 0.93 ? 'ash' : 'brown'; if (y < 13.6 + w * 0.5) return 'dark'; const v = lump(x, y, z); if (v) return v; return y > 29.4 + w ? wrap((y + w * 1.6) / 7.4) < 0.14 ? 'gray' : 'ash' : wrap((y + w * 1.6) / 7.4) < 0.14 ? 'dark' : 'gray';
  } });
  return out;
} };

// ---------------------------------------------------------------- a cube of more sides than there are, coming apart about its heart
const cubes = { high: 97, parts: () => {
  const out = [], O = [0, 60, 0], up = [0, 1, 0], r3 = sqrt(1 / 3), r23 = sqrt(2 / 3), axes = turn => [0, 1, 2].map(i => { const g = turn + i * TAU / 3; return [cos(g) * r23, r3, sin(g) * r23]; });
  // a cube on its corner: a frame of beams; plates on its sides that have come loose the higher they are
  const frame = (A, w, ax, ink) => ({ lo: sub(O, [A * 1.75, A * 1.75, A * 1.75]), hi: add(O, [A * 1.75, A * 1.75, A * 1.75]), at: (x, y, z) => { const p = sub([x, y, z], O), u = ax.map(q => abs(dot(p, q))); if (max(u[0], u[1], u[2]) > A) return null; const s = u.slice().sort((a, b) => b - a); return s[1] < A - w ? null : ink(s, u); } });
  const X = axes(F + 0.5), A = 13.6, cells = 5, S = (A - 1.8) * 2 / cells, kept = (i, s, a, b) => chance(i * 2 + (s > 0 ? 1 : 0), a, b) > min(0.92, 0.3 + ((X[(i + 1) % 3][1] * (a - 2) + X[(i + 2) % 3][1] * (b - 2)) * S + X[i][1] * s * A) / 20);
  const tile = (i, a, b, k) => k ? 'glow' : (a + b + i) & 1 ? 'accent' : 'bar';
  out.push(frame(A, 2.2, X, s => s[2] > A - 2.2 ? 'gold' : s[1] < A - 0.7 && s[1] > A - 1.5 ? 'glow' : 'pale'));
  out.push({ lo: sub(O, [22, 22, 22]), hi: add(O, [22, 22, 22]), at: (x, y, z) => { const p = sub([x, y, z], O), u = [dot(p, X[0]), dot(p, X[1]), dot(p, X[2])]; for (let i = 0; i < 3; i++) { const h = abs(u[i]); if (h > A - 0.4 || h < A - 1.5) continue; const v = u[(i + 1) % 3], w = u[(i + 2) % 3]; if (abs(v) > A - 1.8 || abs(w) > A - 1.8) continue; const a = floor((v + A - 1.8) / S), b = floor((w + A - 1.8) / S), e = max(abs(wrap((v + A - 1.8) / S) - 0.5), abs(wrap((w + A - 1.8) / S) - 0.5)); if (kept(i, u[i], a, b)) return e > 0.39 ? null : tile(i, a, b, 0); } return null; } });
  // the plates that have left, each a cube of its own by now, drawn up in a turning stream
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (let a = 0; a < cells; a++) for (let b = 0; b < cells; b++) { if (kept(i, s, a, b)) continue; const c = chance(i + 3 * s, a, b, 5), base = add(add(add(O, X[i], s * A), X[(i + 1) % 3], (a - 2) * S), X[(i + 2) % 3], (b - 2) * S); if (c < 0.5) continue; const h = 3 + 9 * c, g = 0.5 * c, q = [base[0] * cos(g) - base[2] * sin(g), base[1] + h * 0.7 * (base[1] > 56 ? 1 : 0.3), base[0] * sin(g) + base[2] * cos(g)], l = hypot(q[0], q[2]), m = min(1.25, 21 / max(1, l)), k = S * (0.52 - 0.22 * c); q[0] *= m; q[2] *= m; const y = q[1] + 0; if (y > 93 || y < 30) continue; out.push(slab(q, add(X[0], [c - 0.5, 0, 0.3]), X[1], [k, k, k], tile(i, a, b, c > 0.84 ? 1 : 0))); }
  // the cube inside it, turned the other way, and the one inside that, which is light
  const M = axes(F - 0.35); out.push(frame(7.8, 1.3, M, s => s[2] > 6.5 ? 'copper' : 'gold'), frame(3.6, 3.6, axes(F + 0.5), s => s[1] > 2.8 ? 'gold' : s[0] > 3.2 ? 'amberlight' : 'whitelight'), ...X.flatMap(q => [-1, 1].map(k => bar(add(O, q, k * 3.6), add(O, q, k * 11.6), 0.35, 'whitelight'))));
  // its corner over a socket: a beam, four arms, steps with lines of light that run in
  out.push(lathe(0, 0, [[20, 1.8], [30, 0.6], [36.6, 0.5]], 'whitelight'), torus([0, 30, 0], up, 5, 0.45, 'glow'), torus([0, 25, 0], up, 7, 0.45, 'glow'), ...[0, 1, 2, 3].flatMap(i => { const g = i * PI / 2; return [...bend([[cos(g) * 12, 13, sin(g) * 12, 1.9], [cos(g) * 14.4, 21, sin(g) * 14.4, 1.7], [cos(g) * 12, 29, sin(g) * 12, 1.3], [cos(g) * 7.4, 33.6, sin(g) * 7.4, 0.6]], (x, y, z, t) => t > 0.92 ? 'whitelight' : wrap(t * 5) < 0.12 ? 'glow' : 'dark', 5)]; }));
  const lines = (x, z) => { const a = abs(x), b = abs(z), m = max(a, b), n = min(a, b); return n < 0.5 || abs(n - 4) < 0.45 && m > 9 || abs(n - m + 5) < 0.6 && m > 11 && m < 15 || abs(n - 9) < 0.45 && m > 14; };
  [[11, 23.4, 9], [14, 17, 11], [17, 11, 14], [20, 6, 17]].forEach(([y1, w, y0], i) => out.push({ lo: [-w, y0, -w], hi: [w, y1, w], at: (x, y, z) => { const m = max(abs(x), abs(z)); return y > y1 - 0.6 && m < w - 1 && lines(x, z) ? 'glow' : m > w - 1 && y > y1 - 1 ? 'pale' : y < y1 - 1 && lines(x, z) && m > w - 1 ? 'line' : 'dark'; } }));
  out.push(...[[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([a, b], i) => [slab([a * 19.4, 13.4, b * 19.4], [1, 0, 0.4], [0, 1, 0], [2.4, 2.4, 2.4], (u, v, w) => { const e = [abs(u), abs(v), abs(w)].sort((n, o) => o - n); return e[1] > 1.8 ? 'gold' : e[1] < 1 ? 'glow' : 'accent'; }), slab([a * 19 + 0.6, 17.4, b * 19 - 0.4], [1, 0, -0.5 - i * 0.2], [0, 1, 0], [1.5, 1.5, 1.5], (u, v, w) => [abs(u), abs(v), abs(w)].sort((n, o) => o - n)[1] > 1.1 ? 'pale' : 'dark')]));
  return out;
} };

// ---------------------------------------------------------------- the knot that has no end, three cords laid in one, held up in two hands of stone
const knot = { high: 88, parts: () => {
  const out = [], K = 6, O = [0, 61, 0], at = t => [O[0] + (sin(t) + 2 * sin(2 * t)) * K, O[1] - (cos(t) - 2 * cos(2 * t)) * K, O[2] - sin(3 * t) * 7.4], S = q => spin(q, -F), n = 180, inks = [(x, y, z, t) => 'gold', (x, y, z, t) => 'accent', (x, y, z, t) => 'glow'];
  const cords = [0, 1, 2].flatMap(j => { const p = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * TAU, a = at(t), d = unit(sub(at(t + 0.01), a)), u = unit(cross(d, [0, 0, 1])), v = cross(d, u), f = t * 13 + j * TAU / 3; return [...add(add(a, u, cos(f) * 2), v, sin(f) * 2), 1.95]; }), list = []; for (let i = 0; i < n; i += 3) list.push(limb(p.slice(i, i + 4), inks[j])); return list; });
  // clasps of gold where it turns; a light at its heart and one in each of its loops
  const clasps = [PI, PI / 3, -PI / 3].map(t => { const a = at(t), d = sub(at(t + 0.01), a); return hoop(a, d, 3.6, 1.2, 1.5, (g, o) => abs(o) > 0.9 ? 'gold' : wrap(g * 8) < 0.4 ? 'redlight' : 'gold'); });
  const loops = [0, 1, 2].map(i => { const g = PI / 2 + i * TAU / 3; return add(O, [cos(g) * 11.4, sin(g) * 11.4, 0]); });
  out.push(...[...clasps, ...cords, ball(...O, 2.6, 2.6, 2.6, 'whitelight'), ...loops.flatMap(p => [ball(...p, 2, 2, 2, 'whitelight')])].map(S));
  // the hands: palms up under its two lower loops, cuffs of gold, arms out of the ground
  const skin = 'pale', hand = k => { const f = (p, r) => bend(p.map(([x, y, z], i) => [k * x, y, z, r * [1, 0.95, 0.9, 0.7][i]]), (x, y, z, t) => abs(t - 0.36) < 0.03 || abs(t - 0.68) < 0.03 ? 'gray' : skin, 4); return [
    ...[-5.2, -1.8, 1.6, 5].flatMap((d, i) => f([[14 + d * 0.8, 38, -4], [14 + d * 1.15, 44, -7.4], [14 + d * 1.3, 49.6 + [0, 2.4, 2, -1][i], -7], [14 + d * 1.3, 53 + [0, 2.8, 2.2, -1.6][i], -4.6]], 1.7)), ...f([[10, 36, 2], [7.4, 38, 5.4], [7, 42, 7], [8, 45.4, 6.6]], 1.8),
    limb([[k * 10.4, 38, -2.6, 3], [k * 17.4, 38, -2.6, 3]], skin), limb([[k * 11, 37, 1.6, 2.6], [k * 16.6, 37, 1.6, 2.6]], skin), limb([[k * 13.6, 36, 0, 4.4], [k * 13, 30, 0, 3.2], [k * 12.6, 26, 0, 3.4]], skin), hoop([k * 12.6, 27, 0], [k * 0.08, 1, 0], 3.2, 1.4, 1.6, (g, o) => abs(o) > 1 ? 'gold' : wrap(g * 8) < 0.36 ? 'glow' : 'gold'),
    limb([[k * 12.6, 26, 0, 3.8], [k * 12, 10, 0, 6]], (x, y, z) => wrap(atan2(z, x - k * 12) * 7 / TAU + 0.1 * sin(y * 0.6)) < 0.2 ? 'dark' : 'accent')]; };
  out.push(...[-1, 1].flatMap(hand).map(S));
  // fires, and a braid laid in the floor
  out.push(...[F, F + PI].flatMap(g => brazier(cos(g) * 14, sin(g) * 14, 11.4, 6)));
  out.push({ lo: [-23, 9, -23], hi: [23, 12.4, 23], at: (x, y, z) => { const q = hypot(x, z), g = atan2(z, x); if (q > 22.7) return null; if (q > 21.6) return y > 12 ? null : 'gold'; if (y > 11.8) return null; const s = [0, 1, 2].map(i => q - 17.6 - 2.3 * sin(g * 8 + i * TAU / 3)), c = [0, 1, 2].map(i => cos(g * 8 + i * TAU / 3 + 0.8)), k = [0, 1, 2].filter(i => abs(s[i]) < 0.95).sort((a, b) => c[b] - c[a])[0]; if (k !== undefined) return abs(s[k]) > 0.68 ? 'dark' : ['gold', 'accent', 'glow'][k]; if (y > 11) return q < 14 ? null : null; return abs(q - 13.4) < 0.5 || abs(q - 7) < 0.5 ? 'gold' : q < 7 ? wrap(g * 6 / TAU + q * 0.05) < 0.5 ? 'gray' : 'dark' : q > 13.4 ? 'dark' : 'gray'; } });
  return out;
} };

export const GRAND_H = { racks, shards, ore, cubes, knot };
