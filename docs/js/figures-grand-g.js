// The seventh eight of the centrepieces drawn anew as great monuments (as figures-grand-a.js).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, pair, circle, bend, blade, lathe, hoop, torus, bar, crag, slab, shard, spin, shift, scaled, posed, cog, drum, look, tongue, bolt, fish, fork, fire, noise, chance, wrap, add, sub, cross, unit, dot, mix } from './grand-kit.js';
import { landAt } from './figures-grand-e.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, asin, PI, sqrt } = Math;
const TAU = 2 * PI, F = PI / 4;                                             // (F: the turn that faces the eye in the planner's first view)

// ---------------------------------------------------------------- a star made by hand: the ring that breeds it, cut open, and the star itself held over it
const plasma = { high: 94, parts: () => {
  const out = [], Y = 33, R = 12.6, S = [0, 80, 0], open = g => abs(wrap((g - F) / TAU + 0.5) - 0.5) * TAU < 1.15;
  // the star in three crossed magnets, lightning from it
  out.push(ball(...S, 6.4, 6.4, 6.4, (x, y, z) => { const n = noise(x * 0.5, (y - S[1]) * 0.5, z * 0.5, 2); return n > 0.5 ? 'whitelight' : n > -0.25 ? 'amberlight' : 'orangelight'; }));
  out.push(...[[[0.3, 1, 0.1], 9.6], [[-0.9, 0.7, 0.6], 11.6]].flatMap(([n, r], i) => [hoop(S, n, r, 0.7, 0.8, g => wrap(g * 12) < 0.14 ? 'gold' : i ? 'copper' : 'iron')]));
  out.push(...circle(3, (g, i) => bolt([cos(g) * 5.6, 77, sin(g) * 5.6], [cos(g) * 13, 47, sin(g) * 13], 20 + i, 5, 0.6, 'bluelight', 0)));
  // the column up the middle: coils of copper, two streams that climb it, claws at its head
  out.push(...[0, PI].map(a => bend(Array.from({ length: 13 }, (_, i) => { const t = i / 12, g = a + t * 3.2 * PI; return [cos(g) * 5, 44 + 29 * t, sin(g) * 5, 1.1 - 0.4 * t]; }), a ? 'purplelight' : 'whitelight', 3)).flat());
  out.push(...circle(4, g => bend([[cos(g) * 2.6, 60, sin(g) * 2.6, 1.2], [cos(g) * 7, 65, sin(g) * 7, 1.2], [cos(g) * 8.6, 71, sin(g) * 8.6, 0.9], [cos(g) * 6.6, 75, sin(g) * 6.6, 0.5]], 'dark', 4)), lathe(0, 0, [[11, 3], [60, 3], [63, 1.4], [68, 0.6]], (x, y) => y > 60 || wrap(y / 6) < 0.2 ? 'gold' : wrap(y / 2) < 0.4 ? 'brown' : 'copper'));
  // the plasma, wound round the ring
  const tube = (x, y, z) => [hypot(hypot(x, z) - R, (y - Y) / 1.25), atan2((y - Y) / 1.25, hypot(x, z) - R), atan2(z, x)];
  out.push({ lo: [-19, Y - 8, -19], hi: [19, Y + 8, 19], at: (x, y, z) => { const [d, p, g] = tube(x, y, z), v = wrap((g * 5 + p * 2) / TAU); return d > 3.6 + 0.7 * sin(g * 5 + p * 2) ? null : v < 0.22 ? 'whitelight' : v < 0.6 ? 'purplelight' : 'redlight'; } });
  // its magnets, each like a D, and the vessel behind them, tiled inside
  out.push(...circle(12, (g0, i) => { if (i < 2 || i > 9) return []; g0 += F + PI / 12; const c = cos(g0), s = sin(g0), e = [R * c, Y, R * s]; return { lo: [e[0] - 9.4, Y - 12, e[2] - 9.4], hi: [e[0] + 9.4, Y + 12, e[2] + 9.4], at: (x, y, z) => { const u = x * c + z * s, v = abs(z * c - x * s); if (v > 1.2 || u < 3) return null; const d = hypot((u - R) * (u < R ? 1.06 : 1), (y - Y) / 1.25); return d < 6.5 || d > 9.1 ? null : d > 8.3 ? 'gold' : 'copper'; } }; }));
  out.push({ lo: [-19, Y - 8, -19], hi: [19, Y + 8, 19], at: (x, y, z) => { const [d, , g] = tube(x, y, z); if (d < 5 || d > 6.2 || open(g)) return null; return d > 5.5 ? 'gray' : wrap((g - F) * 12 / TAU) < 0.12 ? 'dark' : 'ash'; } });
  out.push(hoop([0, Y + 13.4, 0], [0, 1, 0], 11.4, 1.2, 1.2, g => wrap(g * 24) < 0.2 ? 'gold' : 'accent'), hoop([0, Y - 13.4, 0], [0, 1, 0], 11.4, 1.2, 1.2, 'accent'), hoop([0, Y - 9.6, 0], [0, 1, 0], 20, 0.9, 1, 'iron'));
  // legs, tanks of cold gas with their pipes, a desk of screens
  out.push(...circle(6, g => [limb([[cos(g + F) * 12, 21, sin(g + F) * 12, 1.4], [cos(g + F) * 16, 11, sin(g + F) * 16, 2]], 'gray')]), ...circle(6, (g, i) => { const x = cos(g + F + PI / 6) * 19.4, z = sin(g + F + PI / 6) * 19.4; return [...bend([[x, 23, z, 0.8], [x * 0.96, 26, z * 0.96, 0.8], [x * 0.84, 24, z * 0.84, 0.8], [x * 0.72, 21, z * 0.72, 0.8]], 'copper', 3), ball(x, 21.4, z, 2.7, 2.2, 2.7, 'pale'), lathe(x, z, [[11, 3], [12, 3], [12.4, 2.7], [21.4, 2.7]], (a, y) => y < 12.2 ? 'gold' : y > 15 && y < 16.6 ? 'glow' : 'pale')]; }));
  out.push(slab([14.4, 14.6, 14.4], [1, 0, -1], [-0.6, 1, -0.6], [4.4, 1.7, 0.5], (a, b, c) => abs(b) > 1.3 || abs(a) > 4 ? 'dark' : wrap(a / 2.7 + 0.5) < 0.12 ? 'dark' : b < 0.6 * sin(a * 2.2) ? 'greenlight' : 'ink'), slab([14.6, 12.2, 14.6], [1, 0, -1], [0, 1, 0], [4, 1.6, 1.2], 'gray'));
  out.push({ lo: [-23, 9, -23], hi: [23, 12, 23], at: (x, y, z) => { const q = hypot(x, z), g = atan2(z, x); if (q > 22.8) return null; if (q > 21.4) return y > 11 ? wrap(g * 30 / TAU + y * 0.2) < 0.5 ? 'gold' : 'dark' : 'dark'; if (y > 11.2) return null; return abs(q - 8) < 0.6 || q > 8 && q < 21.4 && abs(wrap(g * 6 / TAU + 0.25) - 0.5) * TAU / 6 * q < 0.5 ? 'glow' : q < 8 ? 'gray' : 'ash'; } });
  return out;
} };

// ---------------------------------------------------------------- a machine that thinks in every state at once, hung like a lamp over the wave it makes
const quantum = { high: 92, parts: () => {
  const out = [], G = [[80, 13], [69, 11.4], [58.4, 9.8], [48.6, 8.2], [40, 6.6]];
  // the gantry: four legs that lean in to a ring
  out.push(...circle(4, g => { const c = cos(g), s = sin(g); return [...bend([[c * 21, 11, s * 21, 1.7], [c * 21.4, 40, s * 21.4, 1.5], [c * 19.6, 70, s * 19.6, 1.4], [c * 14, 85, s * 14, 1.4], [c * 6, 89, s * 6, 1.4]], (x, y, z, t) => wrap(t * 9) < 0.08 ? 'glow' : 'dark', 5), lathe(c * 21, s * 21, [[11, 2.6], [13, 2.6], [14, 1.8], [16, 1.8]], 'gold')]; }), lathe(0, 0, [[86.6, 6], [88, 7], [90, 7], [91, 4]], (x, y) => y > 88 && y < 89 ? 'line' : 'dark'));
  // lines looped from its head down to the first plate
  out.push(...circle(8, (g, i) => { g += 0.39; return bend([[cos(g) * 5, 87, sin(g) * 5, 0.6], [cos(g) * 11, 90, sin(g) * 11, 0.6], [cos(g) * 14.4, 87, sin(g) * 14.4, 0.6], [cos(g) * 11.4, 81, sin(g) * 11.4, 0.6]], i & 1 ? 'blue' : 'red', 4); }));
  // the plates, gold, one under another; under each its rods, cans and coiled tubes
  G.forEach(([y, r], i) => {
    const low = G[i + 1] ? G[i + 1][0] + 0.9 : 34, h = y - 0.9 - low, m = 8 - (i > 1) * 2;
    out.push(lathe(0, 0, [[y - 0.9, r], [y + 0.9, r]], (x, b, z, g, d) => d > r - 1 ? 'copper' : abs(d - r * 0.72) < 0.6 && wrap(g * m * 2) < 0.4 ? 'dark' : 'gold'));
    out.push(...circle(m, g => { const q = (G[i + 1] ? G[i + 1][1] : r) - 1.2; return [bar([cos(g) * q, low, sin(g) * q], [cos(g) * q, y - 0.9, sin(g) * q], 0.45, 'gold')]; }));
    if (G[i + 1]) out.push(...circle(m / 2, (g, j) => { g += PI / m; const q = r * 0.62, x = cos(g) * q, z = sin(g) * q; return j & 1 ? bend(Array.from({ length: 13 }, (_, k) => [x + cos(k * 1.57) * 1.3, low + h * k / 12, z + sin(k * 1.57) * 1.3, 0.38]), 'copper', 2) : [lathe(x, z, [[low + h * 0.3, 1.3], [low + h * 0.85, 1.3]], (a, b) => b < low + h * 0.42 ? 'gold' : i & 1 ? 'accent' : 'pale'), bar([x, low, z], [x, y, z], 0.4, 'copper')]; }));
  });
  out.push(lathe(0, 0, [[34, 1.8], [88, 1.8]], (x, y) => wrap(y / 9) < 0.2 ? 'gold' : 'iron'));
  // the chip at the end of it, its light, and the sphere where all its answers lie
  out.push(lathe(0, 0, [[30, 4.4], [31, 5], [34, 5], [35, 3]], (x, y, z, g, d) => y < 31.4 && d < 4.4 ? wrap(x / 2.2) < 0.3 || wrap(z / 2.2) < 0.3 ? 'glow' : 'dark' : wrap(g * 12) < 0.2 ? 'gold' : 'copper'), lathe(0, 0, [[24, 0.4], [30, 1]], 'whitelight'));
  const B = [0, 20.6, 0]; out.push(ball(...B, 2.6, 2.6, 2.6, 'whitelight'), torus(B, [0, 1, 0], 6.4, 0.45, 'glow'), torus(B, [1, 0.2, -1], 6.4, 0.45, 'bluelight'), torus(B, [1, 0.1, 1], 6.4, 0.45, 'purplelight'), bar(B, add(B, unit([1, 0.9, -0.6]), 6.4), 0.5, 'redlight'), ball(...add(B, unit([1, 0.9, -0.6]), 6.6), 1.1, 1.1, 1.1, 'redlight'));
  // the cat in its box, half there and half not
  const c = [12.2, 11.6, 12.2], T = q => shift(spin(scaled(q, 0.95), -F), c), half = (x, y) => x + 0.8 * sin(y * 1.1) > 0 ? 'dark' : wrap(y / 2) < 0.34 ? null : 'whitelight';
  out.push(...[ball(-1, 11.2, 3.3, 0.6, 0.7, 0.6, 'bluelight'), ball(1, 11.2, 3.3, 0.6, 0.7, 0.6, 'greenlight'), ...pair([limb([[1.7, 12.4, 1, 1], [2.4, 15.2, 0.8, 0.2]], half)]), ball(0, 10.6, 1, 2.9, 2.6, 2.6, half), ball(0, 5.6, -0.4, 3.1, 4.4, 2.9, half), block(-4.6, 4.6, 0, 5.4, -4, 4, (x, y, z) => abs(x) > 3.8 || abs(z) > 3.2 || y < 0.7 ? y > 4.6 ? 'brown' : z > 3 && abs(x) < 1.4 && y > 1.4 && y < 3.8 ? 'dark' : 'wood' : null), slab([-6.4, 4.2, 0], [0, 0, 1], [1, 1, 0], [4, 2.2, 0.45], 'wood'), slab([6.4, 4.2, 0], [0, 0, 1], [-1, 1, 0], [4, 2.2, 0.45], 'wood')].map(T));
  // the wave: two sources, bright where they agree
  out.push({ lo: [-23, 9, -23], hi: [23, 15, 23], at: (x, y, z) => { const q = hypot(x, z); if (q > 22.8) return null; if (q > 21.2) return y > 13 ? null : y > 11.4 && y < 12.2 ? 'line' : 'dark'; const a = hypot(x - 6, z + 6), b = hypot(x + 6, z - 6), w = (sin(a * 0.85) + sin(b * 0.85)) / 2, h = 11.6 + 1.3 * w * (1 - (q / 22) ** 4); return y > h ? null : y < h - 1.4 ? 'dark' : w > 0.62 ? 'whitelight' : w > 0.3 ? 'glow' : w > -0.3 ? 'blue' : 'ink'; } });
  return out;
} };

// ---------------------------------------------------------------- the arm that builds its own kind: a giant half made on the line, the torch at its heart
const arm = { high: 90, parts: () => {
  const out = [], disc = (c, n, R, h, main) => drum(c, n, R, h, (t, g, o) => abs(o) < h - 0.6 ? 'gray' : t < 0.24 ? 'gold' : t > 0.82 ? 'dark' : t > 0.5 && t < 0.72 && wrap(g * 6) < 0.3 ? 'dark' : main);
  // a machine's arm through its joints: base, shoulder, elbow, wrist, tip
  const robot = ([bx, bz], [S, E, W, Q], k, main) => { const n = unit(cross(sub(E, S), sub(W, E))), side = m => n.map(q => q * m); return [
    disc(S, n, 5.4 * k, 4.4 * k, main), disc(E, n, 4.6 * k, 4 * k, main), disc(W, n, 3.2 * k, 3 * k, main),
    ...[-1, 1].map(m => bar(add(add(S, side(m * 2.6 * k)), unit(sub(E, S)), 4 * k), add(add(E, side(m * 2.6 * k)), unit(sub(E, S)), -6 * k), 0.9 * k, 'iron')),
    slab(mix(S, E, 0.5), sub(E, S), n, [hypot(...sub(E, S)) / 2, 2.4 * k, 3 * k], (a, b, c) => abs(b) > 1.7 * k && abs(c) < 1.2 * k ? 'dark' : wrap(a / (9 * k)) < 0.08 ? 'dark' : main),
    limb([[...E, 3.4 * k], [...mix(E, W, 0.6), 2.6 * k], [...W, 2 * k]], (x, y, z, t) => t > 0.3 && t < 0.36 || t > 0.7 && t < 0.76 ? 'dark' : main), bar(add(mix(E, W, 0.1), [0, 1, 0], 4 * k), add(mix(E, W, 0.75), [0, 1, 0], 3 * k), 0.9 * k, 'iron'),
    limb([[...W, 1.8 * k], [...mix(W, Q, 0.55), 1.5 * k]], 'gray'),
    ...bend([[bx, 20 * k, bz - 3 * k, 0.8 * k], [...add(S, [-4 * k, 4 * k, -3 * k]), 0.8 * k], [...add(E, [-3 * k, 4 * k, 0]), 0.8 * k], [...add(mix(E, W, 0.6), [0, 6 * k, 0]), 0.7 * k], [...add(W, [0, 3 * k, 0]), 0.6 * k]], 'dark', 5),
    lathe(bx, bz, [[11, 8 * k], [13, 8 * k], [13.4, 6.8 * k], [S[1] - 5 * k, 6.2 * k], [S[1] - 3 * k, 4.4 * k], [S[1], 3.4 * k]], (x, y, z, g) => y < 13 ? wrap(g * 14) < 0.5 ? 'gold' : 'dark' : y < 14.6 ? 'dark' : main)]; };
  const tip = [6.4, 42, 2.6];
  out.push(...robot([-13, 5], [[-13, 27, 5], [-19, 62, 8], [0, 69, 3], tip], 1, 'orange'));
  // the torch and its sparks
  out.push(limb([[...mix([0, 69, 3], tip, 0.5), 2.2], [...mix([0, 69, 3], tip, 0.62), 1.8], [...mix([0, 69, 3], tip, 0.86), 0.7]], (x, y, z, t) => t < 0.3 ? 'gold' : 'copper'), ball(...tip, 1.9, 1.9, 1.9, 'whitelight'), ...circle(26, (g, i) => { const u = unit([cos(g), 1.6 * chance(i, 1) - 0.7, sin(g)]), l = 3 + 8 * chance(i, 2); return [limb([[...add(tip, u, l * 0.55), 0.35], [...add(add(tip, u, l), [0, -l * l * 0.03, 0]), 0.3]], i % 3 ? 'amberlight' : 'whitelight')]; }));
  // the giant, on its stand, looking at the torch: one side plated, the other all wires
  const A = [8, 0, -7], P = q => shift(spin(q, -0.5), A), plate = 'pale';
  out.push(...[
    limb([[-2.5, 56, 4.3, 0.9], [2.5, 56, 4.3, 0.9]], 'bluelight'), block(-3.8, 3.8, 54.8, 57.2, 3, 4.4, 'dark'), ...pair([bar([4.6, 57, 0], [6, 63, -1], 0.5, 'gold'), drum([4.8, 56, 0], [1, 0, 0], 2, 0.8, 'accent')]), { lo: [-4.6, 50, -4], hi: [4.6, 61, 4.2], at: (x, y, z) => { const a = abs(x), t = (y - 50) / 11; return a > 4.4 - 1.6 * max(0, 0.4 - t) - 2 * max(0, t - 0.7) || z > 4 - 3 * max(0, t - 0.7) || t < 0.24 && z > 3 && a < 1.8 ? null : t < 0.3 ? 'gray' : a < 0.7 && t > 0.6 ? 'accent' : plate; } },
    limb([[0, 46, 0, 2], [0, 51, 0, 2]], (x, y) => wrap(y / 1.4) < 0.4 ? 'dark' : 'gray'),
    drum([0, 40, 5.4], [0, 0, 1], 3, 1.4, (t) => t < 0.62 ? 'bluelight' : 'gold'),
    { lo: [-9, 32, -5], hi: [9, 48, 6], at: (x, y, z) => { const t = (y - 32) / 16, w = 4.8 + 4 * sqrt(max(0, t)) - 1.4 * max(0, t - 0.8) * 5, a = abs(x), d = hypot(z / 5.4, max(0, a - w + 3) / 3.2); if (t > 1 || t < 0 || a > w || d > 1) return null; if (x > 1.4 && t < 0.9) return d > 0.86 ? wrap(y / 4) < 0.24 || wrap(a / 3.4) < 0.2 ? 'gray' : null : d > 0.62 ? wrap(y / 2.6 + 0.3 * sin(x)) < 0.34 ? 'copper' : wrap(y / 2.6) < 0.66 ? 'red' : 'dark' : 'dark'; return d > 0.8 && (abs(y - 44) < 0.4 || abs(a - 5) < 0.3) ? 'dark' : t > 0.9 ? 'accent' : plate; } },
    // the arm it has, its hand open; the shoulder that waits
    ball(-10.6, 45, 0, 3.8, 3.8, 3.8, (x, y) => y > 45 ? 'accent' : plate), limb([[-11.4, 43, 0, 2.2], [-12.4, 35, 1.4, 1.9]], 'gray'), ball(-12.4, 34, 1.6, 2.4, 2.4, 2.4, 'gold'), limb([[-12.2, 32, 2.4, 2], [-10.6, 26, 7.6, 2.9]], (x, y) => y < 27.6 ? 'accent' : plate), ...[-1.8, -0.6, 0.6, 1.8].map(k => limb([[-10.4 + k, 25.4, 8.4, 0.75], [-10 + k * 1.3, 23, 11.4, 0.65], [-9.8 + k * 1.2, 24.4, 13.4, 0.5]], 'gray')),
    drum([9.4, 44.6, 0], [1, 0, 0], 3, 1.4, t => t < 0.5 ? 'amberlight' : 'gold'),
    // its spine, cut off, and lines that hang from it
    ...[0, 1, 2, 3].map(i => lathe(0, 0, [[24 + i * 2.2, 2.4], [25.4 + i * 2.2, 2.4]], i & 1 ? 'gold' : 'iron')), limb([[0, 14, 0, 1.4], [0, 33, 0, 1.4]], 'gray'), ...[[-3.4, 1, 'red'], [3, 2, 'copper'], [-1.6, 4, 'blue'], [2.4, -3, 'gold']].map(([x, z, k], i) => bend([[x, 33, z, 0.6], [x * 1.5, 27 - i, z * 1.4, 0.6], [x * 2.2, 22 - i, z * 1.2, 0.5]], k, 3)).flat(),
    lathe(0, 0, [[11, 6], [12.6, 6], [13, 3], [15, 2.4]], (x, y, z, g) => y < 12.6 && wrap(g * 10) < 0.5 ? 'gold' : 'dark')].map(P));
  // a smaller one that brings the arm it lacks
  const H = [18.4, 62, -13]; out.push(...robot([15, -18], [[15, 24, -18], [20, 52, -20.4], [19, 71, -17.4], H], 0.62, 'blue'), ...[-1, 1].map(m => slab(add(H, [m * 1.9, -1.4, 0]), [0, 1, 0], [0, 0, 1], [3, 1.4, 0.5], 'gold')), limb([[...H, 1.6], [18.2, 54, -12, 2.6]], (x, y) => y > 60 ? 'accent' : plate), limb([[18.2, 54, -12, 1.7], [18, 50, -11.4, 1.7]], 'gray'));
  // the belt, with heads and wheels that wait their turn
  out.push(...[-15, 8].map(x => [block(x - 2.6, x + 2.6, 15.4, 20.6, 15.4, 19.4, (a, y, z) => z > 18.4 && y > 17.4 && y < 18.8 && abs(a - x) < 2 ? 'dark' : y > 20 ? 'accent' : 'pale')]).flat(), cog([-5, 18.6, 17.4], [0.3, 0.2, 1], 3.4, 10, 0.9, k => k === 'hub' ? 'dark' : 'gold'), cog([16, 16.4, 17.4], [0, 1, 0.1], 3.4, 9, 0.9, k => k === 'hub' ? 'dark' : 'copper'), block(-21.6, 21.6, 14, 15.4, 14, 20.6, (x, y, z) => z > 20 || z < 14.6 ? 'gold' : wrap(x / 3) < 0.16 ? 'gray' : 'dark'), ...Array.from({ length: 9 }, (_, i) => drum([-20 + i * 5, 13, 20.4], [0, 0, 1], 0.9, 0.7, 'iron')), ...[-20, -7, 7, 20].map(x => block(x - 0.9, x + 0.9, 11, 14, 14.6, 20, 'gray')));
  out.push({ lo: [-23.6, 9, -23.6], hi: [23.6, 11.4, 23.6], at: (x, y, z) => { const a = max(abs(x), abs(z)); if (a > 23.4) return null; if (a > 21.8) return wrap((x + z) / 5) < 0.5 ? 'gold' : 'dark'; return y > 11 ? null : wrap(x / 7.6 + 0.5) < 0.05 || wrap(z / 7.6 + 0.5) < 0.05 ? 'dark' : 'gray'; } });
  return out;
} };

// ---------------------------------------------------------------- the first city on the moon, under glass in its greatest crater
const moon = { high: 93, parts: () => {
  const out = [], O = [0, 47, 0], R = 21.4, U = unit([0.26, 0.93, 0.26]), X = unit([1, 0, -1]), Z = cross(X, U), D = 14.4, on = (a, b, h = 0) => add(add(add(O, U, D + h), X, a), Z, b), city = (q, a, b, h = 0) => posed(q, on(a, b, h), X, U, Z);
  // (a dome of glass in a gold frame; a house; a street)
  const dome = (a, b, r, ribs) => city({ lo: [-r - 0.6, 0, -r - 0.6], hi: [r + 0.6, r + 0.6, r + 0.6], at: (x, y, z) => { const d = hypot(x, y, z), g = atan2(z, x); if (y < 1.2) return hypot(x, z) < r + 0.6 && hypot(x, z) > r - 0.8 ? 'gold' : null; if (d > r + 0.3 || d < r - 0.5) return null; return abs(wrap(g * ribs / TAU + 0.5) - 0.5) / ribs * TAU * hypot(x, z) < 0.36 ? 'gold' : d < r ? 'glass' : null; } }, a, b);
  // under the great one a garden and its tree; a tower beside it; a ship on its pad
  out.push(dome(-1, 3, 7.4, 6), ...[ball(0, 4.6, 0, 3, 2.2, 3, 'lime'), ball(-2, 3.4, 1.6, 1.8, 1.4, 1.8, 'green'), limb([[0, 0, 0, 0.8], [0, 4, 0, 0.6]], 'brown'), lathe(0, 0, [[0, 6.6], [0.7, 6.6]], (x, y, z) => abs(hypot(x, z) - 4.6) < 0.5 ? 'sky' : 'green')].map(q => city(q, -1, 3)));
  const tower = (a, b, h, r, k) => [city(lathe(0, 0, [[0, r * 1.2], [1, r], [h, r * 0.8], [h + 0.2, r * 1.3], [h + 1.6, r * 1.3], [h + 2.4, r * 0.5], [h + 7, 0.2]], (x, y, z, g) => y > h && y < h + 1.7 ? k : y > h + 1.7 ? 'gold' : wrap(y / 2) < 0.4 && wrap(g * 5) < 0.6 && y > 1 ? 'amberlight' : 'pale'), a, b)];
  out.push(...tower(-8.2, -5.6, 17, 2.3, 'glow'), ...tower(-3.6, -9.6, 11, 1.9, 'orangelight'), ...tower(9.6, -4.4, 12, 1.9, 'glow'), ...[[9.2, 3.4, 2.9], [-10.6, 2.6, 2.6], [7.4, 9.4, 2.2], [-8, 9.6, 2]].map(([a, b, r], i) => city(ball(0, 0, 0, r, r * 1.05, r, (x, y, z) => y > 0.9 && y < 2 && wrap(atan2(z, x) * 6 / TAU) < 0.55 ? 'amberlight' : i & 1 ? 'copper' : 'pale'), a, b)));
  out.push(...[...circle(3, g => [blade([cos(g), 3.4, sin(g)], [cos(g) * 3, 0.4, sin(g) * 3], [-sin(g), 0, cos(g)], 1, 'red', { thick: 0.4 })]), lathe(0, 0, [[0.8, 0.9], [2, 1.5], [6, 1.6], [8.6, 0.9], [10, 0.1]], (x, y) => y > 7.6 ? 'red' : y > 5 && y < 6 ? 'bluelight' : 'pale'), lathe(0, 0, [[0, 3.8], [0.8, 3.8]], (x, y, z, g, d) => d > 3 ? wrap(g * 8) < 0.5 ? 'gold' : 'dark' : 'gray')].map(q => city(q, 3, -7.6)));
  // the rock: its great crater, small ones in every size, dark seas, a mine with light in it
  const pits = Array.from({ length: 34 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 34, r = sqrt(1 - y * y), g = i * 2.4 + chance(i, 1); return [cos(g) * r, y, sin(g) * r, i % 7 === 0 ? 0.27 : i % 3 === 0 ? 0.17 : 0.1]; }), M = unit([0.95, -0.2, 0.25]);
  out.push({ lo: sub(O, [R + 1.4, R + 1.4, R + 1.4]), hi: add(O, [R + 1.4, R + 1.4, R + 1.4]), at: (x, y, z) => {
    const p = sub([x, y, z], O), r = hypot(...p); if (r > R + 1.4 || r < 9) return r < 9 ? 'gray' : null; const h = dot(p, U), w = sqrt(max(0, r * r - h * h));
    if (h > D && w < 15.2) return null; if (h > D - 1.2 && w < 14.6) return abs(w - 12.6) < 0.5 || abs(dot(p, X) - 3.6) < 0.5 && w < 12.6 ? 'glow' : 'ash'; if (h > D && r < R + 1.4 && w < 17) return 'pale';
    const u = p.map(q => q / r), m = hypot(...sub(u, M)); if (m < 0.2) return r > R - 4 ? null : r > R - 5.4 ? wrap(p[1] / 2.6) < 0.5 ? 'amberlight' : 'orangelight' : 'gray'; if (m < 0.25) return r < R + 0.8 ? 'gold' : null;
    for (const [a, b, c, s] of pits) { const far = s + 0.046; if (abs(u[0] - a) > far || abs(u[1] - b) > far || abs(u[2] - c) > far) continue; const d = hypot(u[0] - a, u[1] - b, u[2] - c); if (d < s) return r < R - 1.6 * (1 - (d / s) ** 2) - 0.3 ? 'gray' : null; if (d < s + 0.045) return r < R + 0.6 ? 'pale' : null; }
    return r > R ? null : noise(u[0] * 2.6, u[1] * 2.6, u[2] * 2.6, 3) > 0.42 ? 'gray' : 'ash';
  } });
  // home, far off, on its thread; a lander coming down
  const E = [13, 82, -15]; out.push(ball(...E, 4.6, 4.6, 4.6, (x, y, z) => { const p = sub([x, y, z], E); return landAt(atan2(p[0], p[2]) * 180 / PI - 40, asin(max(-1, min(1, p[1] / 4.7))) * 180 / PI) > 0 ? 'moss' : abs(p[1]) > 4 || noise(x, y * 1.6, z, 3) > 0.75 ? 'pale' : 'blue'; }));
  const L = [-15, 74, 13]; out.push(...tongue(add(L, [0, -3, 0]), 1, 0, -6, 1.2, 0, fire), lathe(L[0], L[2], [[L[1] - 3, 1.4], [L[1] - 2, 2.6], [L[1], 2.6]], 'gold'), lathe(L[0], L[2], [[L[1], 2], [L[1] + 3, 2.2], [L[1] + 4.4, 1]], (x, y, z, g) => y > L[1] + 1 && y < L[1] + 2.4 && wrap(g * 4) < 0.5 ? 'bluelight' : 'pale'), ...circle(4, g => [bar(add(L, [cos(g + 0.4) * 2, 0, sin(g + 0.4) * 2]), add(L, [cos(g + 0.4) * 4.4, -5, sin(g + 0.4) * 4.4]), 0.4, 'gold'), ball(...add(L, [cos(g + 0.4) * 4.4, -5, sin(g + 0.4) * 4.4]), 0.9, 0.5, 0.9, 'gold')]));
  // three arms that carry it, and its faces round the floor, new to full and back
  out.push(...circle(3, g => { g += F + PI / 3; return bend([[cos(g) * 5, 12, sin(g) * 5, 2.4], [cos(g) * 13, 16, sin(g) * 13, 2], [cos(g) * 18, 24, sin(g) * 18, 1.6], [cos(g) * 19.4, 35, sin(g) * 19.4, 0.9]], (x, y, z, t) => wrap(t * 6) < 0.12 ? 'gold' : 'dark', 6); }), lathe(0, 0, [[11, 7], [12.4, 7], [13.6, 4], [20, 3], [26, 6], [30, 10]], (x, y) => y < 12.4 || y > 19 && y < 20.4 ? 'gold' : 'dark'));
  out.push(...circle(8, (g, i) => { g += F; const c = [cos(g) * 18, 15.4, sin(g) * 18], t = [-sin(g), 0, cos(g)], f = cos(i / 8 * TAU); return [ball(...c, 2.9, 2.9, 2.9, (x, y, z) => { const p = sub([x, y, z], c), a = dot(p, t) / 2.9, w = sqrt(max(0, 1 - (p[1] / 2.9) ** 2)); return (i === 0 ? true : i === 4 ? false : i < 4 ? a > -f * w : a < f * w) ? 'amberlight' : 'dark'; }), lathe(c[0], c[2], [[11, 1.6], [12, 1.2], [13, 1]], 'gold')]; }));
  out.push({ lo: [-23, 9, -23], hi: [23, 12, 23], at: (x, y, z) => { const q = hypot(x, z); if (q > 22.8) return null; if (q > 21.4) return 'gold'; if (y > 11.2) return null; return chance(floor(x / 1.5), floor(z / 1.5), 5) > 0.95 ? 'whitelight' : 'blue'; } });
  return out;
} };

// ---------------------------------------------------------------- frost and fire: two worlds that draw each other in, their streams wound into one
const twins = { high: 88, parts: () => {
  const out = [], A = [-9.6, 65, 9.6], B = [10, 52, -10], a = 11, b = 10.4, flow = (x, y, z) => noise(x * 0.55, y * 0.3, z * 0.55, 3), ice = (x, y, z) => { const n = flow(x, y, z); return n > 0.35 ? 'whitelight' : n > -0.25 ? 'bluelight' : 'sky'; }, hot = (x, y, z) => { const n = flow(x, y, z); return n > 0.4 ? 'amberlight' : n > -0.3 ? 'orangelight' : 'redlight'; };
  // the frozen one: sheets of ice over blue seas, light down in its cracks, spires on its far side
  const V = unit([-0.75, 0.55, 0.45]);
  for (let i = 0; i < 22; i++) { const g = i * 2.4, w = 0.16 + 0.72 * sqrt(i / 22), u = unit(add(add(V, unit(cross(V, [0, 1, 0])), cos(g) * w), cross(V, unit(cross(V, [0, 1, 0]))), sin(g) * w)), l = (7.4 - 4.4 * w) * (0.7 + 0.5 * chance(i, 3)); out.push(shard(add(A, u, a - 1), add(A, u, a + l), 1.9 - w * 0.7, 6, (k, s, e) => s > 0.8 ? 'whitelight' : e ? 'pale' : k & 1 ? 'sky' : 'bluelight', { tip: 0.45 })); }
  const cells = Array.from({ length: 26 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 26, r = sqrt(1 - y * y), g = i * 2.4 + chance(i, 4); return [cos(g) * r, y, sin(g) * r]; }), edge = u => { let p = 9, q = 9, k = 0; cells.forEach((c, i) => { const d = hypot(u[0] - c[0], u[1] - c[1], u[2] - c[2]); if (d < p) { q = p; p = d; k = i; } else if (d < q) q = d; }); return [q - p, k]; };
  const globe = (c, r, ink) => ({ lo: sub(c, [r + 1, r + 1, r + 1]), hi: add(c, [r + 1, r + 1, r + 1]), at: (x, y, z) => { const p = sub([x, y, z], c), d = hypot(...p); return d > r + 1 ? null : ink(d - r, p.map(q => q / d)); } });
  out.push(globe(A, a, (d, u) => { const [e, k] = edge(u); return e < 0.09 ? d > -0.8 ? null : 'bluelight' : d > (k % 3 === 0 ? 0.7 : 0) ? null : k % 3 === 0 ? 'pale' : k % 3 === 1 ? 'sky' : 'water'; }));
  // the burning one: black plates on a sea of fire, and what breaks out of it
  out.push(...[[0.7, 0.7, -0.2], [0.9, 0.1, -0.6], [0.3, 0.95, -0.3], [0.75, 0.2, 0.62], [0.2, 0.5, -0.85], [0.8, -0.45, -0.1]].flatMap((v, i) => { const u = unit(v), s = unit(cross(u, [0.2, 1, 0.1])), h = 5 + 3 * chance(i, 6), q = (k, w, r) => [...add(add(B, u, b - 1 + k), s, w), r]; return [...bend([q(0, 0, 2), q(h * 0.5, 0.3, 1.8), q(h, 1.8, 1.1), q(h * 1.25, 4.2, 0.2)], fire, 3), limb([q(0, 0, 3), q(2, 0, 1.9)], 'dark')]; }));
  out.push(globe(B, b, (d, u) => { const [e, k] = edge(u); return e < 0.15 ? d > -0.7 ? null : e < 0.07 ? 'amberlight' : 'orangelight' : d > (k & 1 ? 0.6 : 0) ? null : k % 4 === 1 ? 'gray' : k % 4 === 2 ? 'brown' : 'dark'; }));
  // the streams: up from the floor wound about each other, one to each world
  const strand = (g0, end, k) => bend([...Array.from({ length: 9 }, (_, i) => { const t = i / 8, g = g0 + t * 2.7 * PI, r = 7.4 - 3.4 * sin(t * PI * 0.8); return [cos(g) * r, 11 + 27 * t, sin(g) * r, 2.2 - 0.5 * t]; }), ...end], k ? hot : ice, 5);
  out.push(...strand(0.6, [[-4, 44, 4, 1.8], [-8, 50, 8, 2.2], [-9.6, 55, 9.6, 3]], 0), ...strand(0.6 + PI, [[4.6, 39.6, -4, 1.7], [8.6, 41, -8, 2.2], [10, 43, -10, 3]], 1));
  // and across from one to the other, over and under, meeting in the middle
  const over = [[-4, 74.4, 8, 1.2], [2, 77, 4, 1.3], [8, 75, -2, 1.2], [12, 69, -7, 1.1], [12.6, 63, -9, 1.6]], under = [[6, 44.6, -2, 1.3], [2, 45, 6, 1.3], [-3, 48.6, 11, 1.2], [-7, 53.6, 12, 1.6]]; out.push(...bend(over, ice, 6), ...bend(under, hot, 6));
  out.push(ball(0, 58.6, 0, 2.2, 2.2, 2.2, 'whitelight'), torus([0, 58.6, 0], [0.5, 1, 0.2], 4.4, 0.42, 'gold'), ...Array.from({ length: 20 }, (_, i) => { const t = (i + 0.5) / 20, p = mix(mix(A, B, 0.28), mix(A, B, 0.72), t), k = 0.6 + 0.8 * chance(i, 8); return slab(add(p, [4 * (chance(i, 1) - 0.5), 9 * (chance(i, 2) - 0.5), 4 * (chance(i, 3) - 0.5)]), [chance(i, 4), 1, 0.3], [1, 0, chance(i, 5)], [k, k, k * 0.7], t < 0.5 ? i & 1 ? 'pale' : 'sky' : i & 1 ? 'dark' : 'orangelight'); }));
  // the floor: half ice, half lava, each with a spot of the other in it
  const half = (x, z) => { const u = (x + z) * 0.7071, v = (z - x) * 0.7071, R = 20.8; return hypot(u - R / 2, v) < R / 2 ? 1 : hypot(u + R / 2, v) < R / 2 ? 0 : v > 0 ? 0 : 1; }, eye = (x, z, k) => hypot((x + z) * 0.7071 - k * 10.4, (z - x) * 0.7071);
  out.push(...Array.from({ length: 34 }, (_, i) => { const g = i * 2.4, r = 9 + 11 * chance(i, 11), x = cos(g) * r, z = sin(g) * r; if (eye(x, z, 1) < 5 || eye(x, z, -1) < 5) return []; const cold = !half(x, z), h = 3 + 6 * chance(i, 12) * (1 - max(0, (x + z)) / 40); return cold ? [shard([x, 11, z], [x + 2 * (chance(i, 13) - 0.5), 12 + h, z + 2 * (chance(i, 14) - 0.5)], 1.3, 6, (k, s, e) => s > 0.75 ? 'whitelight' : e ? 'pale' : k & 1 ? 'sky' : 'bluelight', { tip: 0.45 })] : i % 2 ? tongue([x, 11, z], g, 0.6, h * 1.1, 1.2, 1, fire) : [shard([x, 11, z], [x, 11 + h * 0.7, z], 1.8, 5, k => k & 1 ? 'dark' : 'gray', { tip: 0.6 })]; }).flat());
  out.push({ lo: [-23, 9, -23], hi: [23, 12.4, 23], at: (x, y, z) => { const q = hypot(x, z); if (q > 22.6) return null; if (q > 20.8) return y > 12 ? null : 'gold'; if (y > 11.6) return null; const p = eye(x, z, 1), c = eye(x, z, -1), e = min(p, c), hotHere = e < 3.4 ? c < p : half(x, z); if (abs(e - 3.4) < 0.5) return 'gold'; const n = noise(x * 0.42, 1, z * 0.42, 5); return hotHere ? abs(n) < 0.09 ? 'amberlight' : abs(n) < 0.2 ? 'orangelight' : 'dark' : abs(n) < 0.1 ? 'bluelight' : n > 0 ? 'pale' : 'sky'; } });
  return out;
} };

// ---------------------------------------------------------------- the lost world under glass, and the one that has outgrown it
const terrarium = { high: 96, parts: () => {
  const out = [], R = 20.4, top = 52, hide = (x, y, z) => { const n = noise(x * 0.5, y * 0.4, z * 0.5, 4); return n > 0.5 ? 'brown' : 'orange'; }, skin = (x, y, z, t) => hide(x, y, z), S = q => spin(q, F);
  // the long neck, out through the roof, a branch in its mouth
  out.push(...[
    ...pair([ball(1.7, 87.2, 9.4, 0.7, 0.9, 0.9, 'dark'), ball(1.5, 88.4, 8.6, 1, 0.8, 1.2, 'orange')]), ...[[3.4, 1, 2], [-3.2, 0.4, 2.6], [2, -1.6, 3], [-1.6, 1.8, 3]].map(([x, y, z]) => blade([0, 83.4, 13], [x * 1.5, 82.4 + y * 1.4, 13 + z], [0, 1, 0.3], 1.2, 'lime', { thick: 0.5 })), bar([-3, 83.4, 13], [3.4, 83, 13], 0.5, 'brown'),
    limb([[0, 86.4, 7.4, 2.5], [0, 85.6, 11, 1.9], [0, 84.8, 14, 1.6]], (x, y) => y < 84.4 ? 'sand' : 'orange'), ...bend([[0, 37, 7, 5.4], [0, 44, 9.4, 3.9], [0, 54, 7.4, 3], [0, 66, 3.6, 2.5], [0, 77, 3, 2.2], [0, 85.4, 6.4, 2.3]], (x, y, z, t) => wrap(y / 6.4) < 0.24 && z < 9.4 - t * 4 ? 'brown' : 'orange', 6),
    ...bend([[0, 30, -8, 5.4], [0, 33, -2, 7], [0, 35, 4, 6.4], [0, 37.4, 7.4, 5]], (x, y, z) => y < 29.4 ? 'sand' : hide(x, y, z), 5), ...bend([[0, 31, -8, 5], [1, 28, -12.4, 3.4], [5, 25, -15, 2.2], [10, 23, -13.6, 1.4], [13.4, 22, -9.6, 0.6]], skin, 4), ...pair([limb([[4, 32, 5, 3.1], [4.6, 25, 6, 2.2], [4.6, 18, 5.6, 2.3]], (x, y) => y < 19.4 ? 'sand' : 'orange'), limb([[4.2, 30, -5.6, 3.4], [5, 24, -6.6, 2.4], [5, 18, -6, 2.4]], (x, y) => y < 19.4 ? 'sand' : 'orange')]),
  ].map(S));
  // the fire mountain at the back, its lava and its smoke
  out.push(...bend([[-9, 40, -9, 2], [-8, 34, -4, 1.7], [-9.6, 27, -1, 1.8], [-8.6, 21, 2, 2.2]], fire, 4), ...[[-10, 46, -10, 3], [-12, 50, -9, 2.4]].map(([x, y, z, r]) => ball(x, y, z, r, r * 0.8, r, 'ash')), lathe(-10, -10, [[40, 2.6], [42.4, 2]], 'orangelight'), crag(-10, -10, 17, 42, 9.4, 3, 3, (x, y, z) => noise(x * 0.5, y, z * 0.5, 2) > 0.6 ? 'brown' : 'gray'));
  // palms, ferns, a three-horned one by the water, a nest
  const palm = (x, z, h, lean, k) => { const T = [x + lean, 17 + h, z + lean * 0.4]; return [...circle(7, (g, i) => bend([[...T, 0.8], [T[0] + cos(g + k) * 3.4, T[1] + 1.6, T[2] + sin(g + k) * 3.4, 0.9], [T[0] + cos(g + k) * 6, T[1] - 1.6, T[2] + sin(g + k) * 6, 0.5]], i & 1 ? 'lime' : 'green', 3)), ...bend([[x, 17, z, 1.2], [x + lean * 0.4, 17 + h * 0.5, z, 0.9], [...T, 0.8]], (a, y) => wrap(y / 2) < 0.3 ? 'brown' : 'wood', 3)]; };
  out.push(...palm(12, -12, 21, -1, 0), ...palm(-15, 6, 15, 1, 1), ...palm(4, -16, 17, 1.6, 2), ...palm(16.4, 1, 13, -1.4, 0.4), ...[[-4, 17], [17, 6], [-17, -2], [-12, 13], [9, -7]].flatMap(([x, z], i) => circle(6, h => [blade([x, 17.4, z], [x + cos(h + i) * 3.4, 21.6, z + sin(h + i) * 3.4], [0, 1, 0], 0.9, i & 1 ? 'lime' : 'moss', { thick: 0.45, c: -1.4 })])));
  out.push(...[...pair([limb([[1.3, 6, 6.4, 0.6], [2, 8.4, 9, 0.2]], 'pale'), ball(1.7, 4.8, 6, 0.5, 0.5, 0.5, 'dark'), limb([[1.9, 2.4, 2, 1], [1.9, 0, 2, 1]], 'plum'), limb([[2, 2.6, -3, 1.2], [2, 0, -3, 1.1]], 'plum')]), limb([[0, 4.6, 7.4, 0.5], [0, 6, 8.4, 0.2]], 'pale'), limb([[0, 4.4, 4.4, 1.9], [0, 3.4, 7.8, 1]], 'plum'), { lo: [-4, 3, 2], hi: [4, 10, 4.6], at: (x, y, z) => hypot(x / 3.4, (y - 5) / 3.4) < 1 && abs(z - 3.6 + (y - 5) * 0.24) < 0.6 ? hypot(x / 3.9, (y - 5.4) / 4) > 0.8 ? 'gold' : 'rose' : null }, limb([[0, 3.8, 1.4, 2.8], [0, 4, -2.4, 3.1], [0, 3, -6, 1.6], [0, 1.6, -9, 0.4]], 'plum')].map(q => shift(spin(q, 0.5), [12.4, 17.2, 10])));
  out.push(lathe(1.4, 16, [[17, 2.8], [18.4, 3], [18.6, 2]], 'wood'), ...[[0.4, 15.4], [2.4, 15.8], [1.2, 17]].map(([x, z]) => ball(x, 19, z, 1, 1.4, 1, 'pale')));
  // one that flies, over the open roof
  out.push(...look([limb([[0, 0, -3, 0.9], [0, 0.4, 0, 1.4], [0, 1.4, 3, 0.9], [0, 1.2, 7, 0.3]], 'plum'), limb([[0, 1.8, 2.6, 0.7], [0, 3.4, -0.6, 0.2]], 'red'), ...pair([blade([0.6, 0.6, 0.6], [9.6, 3.4, -2.6], [0, 1, 0], 2.8, (s, u) => abs(u) > 0.7 ? 'plum' : 'mauve', { thick: 0.5, c: -1.6 })])], [13, 78, -11], [-1, 0.1, 0.7], 1.05));
  // the glass: eight sides in a gold frame, its roof thrown open
  const side = (x, z) => { const n = 8, g = atan2(z, x), h = wrap(g * n / TAU + 0.5) - 0.5; return [hypot(x, z) * cos(h * TAU / n) / cos(PI / n), (0.5 - abs(h)) * TAU / n * hypot(x, z)]; };
  out.push({ lo: [-22, 17, -22], hi: [22, 64, 22], at: (x, y, z) => { const [d, e] = side(x, z), r = y < top ? R : R - (y - top) * 0.86; if (y > 63 || d > r + 0.7 || d < r - 0.7 || y > 62.4 && d < 9) return null; if (e < 0.9 || y < 18.4 || abs(y - top) < 0.8 || y > 61.6 || abs(y - 35) < 0.5) return 'gold'; return d < r && d > r - 0.5 ? 'glass' : null; } });
  out.push(...circle(4, g => { g += PI / 8 + PI / 4 * 1; const c = [cos(g), 0, sin(g)]; return [slab([c[0] * 16.4, 66.6, c[2] * 16.4], [-c[2], 0, c[0]], [c[0], 0.75, c[2]], [3.9, 5.6, 0.45], (a, b) => abs(a) > 3.1 || abs(b) > 4.8 ? 'gold' : 'glass')]; }));
  // the ground, its river, and the brass foot of the case
  out.push({ lo: [-21, 14, -21], hi: [21, 21, 21], at: (x, y, z) => { const [d] = side(x, z); if (d > R - 0.6) return null; const w = abs(x - z * 0.9 - 7 + 3 * sin((x + z) * 0.16)), h = 17.4 + 0.8 * sin(x * 0.3) * cos(z * 0.26) - (w < 3 ? 1.4 : 0); if (y > h) return null; return w < 3 ? wrap((x + z) / 6) < 0.16 ? 'pale' : 'sky' : w < 4.2 ? 'sand' : y < h - 1.2 ? 'brown' : noise(x * 0.4, 1, z * 0.4, 3) > 0.35 ? 'lime' : 'moss'; } });
  out.push({ lo: [-23, 9, -23], hi: [23, 17, 23], at: (x, y, z) => { const [d, e] = side(x, z), r = y < 11 ? 22.6 : y < 15.4 ? 21 : 22; if (d > r) return null; if (y > 15.4 && d < R - 1) return 'brown'; if (y > 15.4 || y < 11) return 'gold'; return e < 1.2 ? 'gold' : abs(y - 13.2) < 0.6 ? 'line' : 'brown'; } });
  return out;
} };

// ---------------------------------------------------------------- the sea in a tower of glass, its hunter breaking out at the top
const column = { high: 97, parts: () => {
  const out = [], R = 15.6, y0 = 20, y1 = 70, spot = (y, r, g) => [cos(g) * r, y, sin(g) * r];
  // the shark, up out of the water after its supper
  out.push(...look([
    ...pair([ball(2, 1.4, 6.6, 0.6, 0.7, 0.7, 'dark'), ...[0, 1, 2].map(i => slab([3.1, 0, 2.4 - i * 1.1], [0, 1, 0.3], [0, 0, 1], [1.3, 0.25, 0.7], 'dark')), blade([2.6, -0.8, 1], [9, -3.4, -4], [0.2, 1, 0], 2, 'gray', { thick: 0.6, c: -1 })]),
    blade([0, 2.6, -0.6], [0, 8.6, -4.4], [1, 0, 0], 2.8, 'gray', { thick: 0.7, point: 0.3 }), blade([0, 0, -13], [0, 7, -17.6], [1, 0, 0], 1.8, 'gray', { thick: 0.6 }), blade([0, 0, -13], [0, -4.6, -16.4], [1, 0, 0], 1.5, 'gray', { thick: 0.6 }),
    // (its mouth: jaws, red between them, teeth in rows)
    ...pair([0, 1, 2, 3].map(i => limb([[0.5 + i * 0.62, 0.6 + i * 0.1, 9.6 - i * 1.1, 0.5], [0.5 + i * 0.6, -0.9, 9.4 - i * 1.1, 0.1]], 'pale'))), ...pair([0, 1, 2].map(i => limb([[0.5 + i * 0.6, -3.4 + i * 0.3, 7.8 - i, 0.5], [0.5 + i * 0.55, -2, 8 - i, 0.1]], 'pale'))),
    { lo: [-3, -3, 3], hi: [3, 0.7, 10.6], at: (x, y, z) => y < 0.6 - (z - 4) * 0.02 && y > -0.4 - (z - 4) * 0.42 && hypot(x / 2.7, (z - 4) / 5) < 1 ? 'red' : null },
    limb([[0, 1.6, 4, 3], [0, 1.8, 8, 2.1], [0, 1.9, 11, 0.8]], (x, y) => y < 0.4 ? 'pale' : 'gray'), limb([[0, -1.8, 3, 2.6], [0, -3, 7.6, 1.3]], 'pale'), limb([[0, 0, 4, 3.6], [0, 0, -2, 4], [0, 0, -8, 2.6], [0, 0, -13.4, 1]], (x, y) => y < -1 ? 'pale' : 'gray'),
  ], [1, 82, -1], [-0.5, 0.95, 0.5], 1.06), fish([-14, 92, 11], 2.2, 2.6, (a, b, p) => p === 'fin' ? 'gold' : wrap(a * 2) < 0.34 ? 'pale' : 'orange', { up: 0.5 }));
  // the water it breaks, over the lip and down four falls to the basin
  out.push(...circle(14, (g, i) => bend([[...spot(69, 6.4, g), 1.6], [...spot(74 + 3 * chance(i, 1), 9, g + 0.2), 1.2], [...spot(76 + 5 * chance(i, 2), 12.4, g + 0.3), 0.7], [...spot(73, 15, g + 0.36), 0.3]], (x, y, z, t) => t > 0.55 || wrap(t * 6 + i * 0.3) < 0.3 ? 'pale' : i & 1 ? 'sky' : 'water', 3)), ...circle(9, (g, i) => [ball(...spot(78 + 7 * chance(i, 3), 12 + 5 * chance(i, 4), g), 0.8, 0.8, 0.8, i & 1 ? 'pale' : 'sky')]));
  out.push(...circle(4, g => [...bend([[...spot(71, 13, g), 1.8], [...spot(71.4, 16.4, g), 1.8], [...spot(66, 18.6, g), 1.5], [...spot(44, 19.2, g), 1.4], [...spot(14, 19.6, g), 1.7]], (x, y, z, t) => { const n = noise(x * 0.7, y * 0.16, z * 0.7, 3); return n > 0.3 ? 'pale' : n > -0.3 ? 'sky' : 'water'; }, 5), ...circle(6, h => [ball(...add(spot(14, 19.4, g), [cos(h) * 2.2, 0, sin(h) * 2.2]), 1.1, 0.9, 1.1, 'pale')])]));
  // the tower: rings of gold and glass
  out.push(lathe(0, 0, [[y1 - 1, R + 0.4], [y1, R + 1.6], [y1 + 1.4, R + 1.6]], (x, y, z, g, d) => d < R - 1 ? y > y1 + 0.6 ? null : 'sky' : wrap(g * 24) < 0.3 ? 'blue' : 'gold'), hoop([0, 45, 0], [0, 1, 0], R, 0.8, 0.8, 'gold'), lathe(0, 0, [[14, 19], [15, 18.4], [18, 16.6], [y0, R + 0.8]], (x, y, z, g, d) => y > 18.6 ? d < R - 0.8 ? 'sand' : 'gold' : y > 16.4 && y < 17.4 ? 'glow' : wrap(g * 16) < 0.12 ? 'gold' : 'blue'));
  out.push({ lo: [-R, y0, -R], hi: [R, y1, R], at: (x, y, z) => { const d = hypot(x, z); return d < R && d > R - 0.6 ? 'glass' : null; } });
  // in it: a spire of rock and coral
  const inks = [['red', 'orange'], ['pink', 'rose'], ['orange', 'gold'], ['purple', 'lilac'], ['lime', 'yellow']];
  out.push(...Array.from({ length: 13 }, (_, i) => { const g = i * 2.4 + 0.6, y = 22 + i * 2.9, r = 5.4 - i * 0.28, [a, b] = inks[i % 5]; return i % 4 === 3 ? [ball(...spot(y, r, g), 2.4, 1.8, 2.4, a), ...circle(6, h => [limb([[...add(spot(y, r, g), [0, 1, 0]), 0.6], [...add(spot(y + 3.4, r + 1, g), [cos(h) * 2.2, 0, sin(h) * 2.2]), 0.4]], b)])] : fork(spot(y, r - 0.6, g), [cos(g), 0.9, sin(g)], 3, 0.95, 2, i + 3, a, b); }).flat(), lathe(0, 0, [[y0, 9], [24, 6.6], [40, 4.6], [58, 2], [62, 0.6]], (x, y, z) => noise(x * 0.6, y * 0.4, z * 0.6, 2) > 0.45 ? 'moss' : 'ash'));
  // a shoal that winds up round it, a ray, a turtle, jellies full of light
  out.push(...Array.from({ length: 17 }, (_, i) => { const t = i / 16, g = 0.3 + t * 11.4, r = 11 + 0.8 * sin(i * 2.1), k = i % 3; return fish(spot(24 + 32 * t, r, g), g + PI / 2, 2.6 + 0.5 * chance(i, 5), (a, b, p) => p === 'fin' ? ['yellow', 'gold', 'purple'][k] : wrap(a * 1.4 + 0.2) < 0.3 ? 'pale' : ['blue', 'orange', 'yellow'][k], { up: 0.14 }); }));
  const jelly = (p, r, k, l) => [{ lo: [p[0] - r, p[1] - r * 0.3, p[2] - r], hi: [p[0] + r, p[1] + r, p[2] + r], at: (x, y, z) => { const q = hypot(x - p[0], z - p[2]) / r, h = (y - p[1]) / r; return h < -0.24 || hypot(q, h) > 1 || h < 0 && q < 0.75 ? null : wrap(atan2(z - p[2], x - p[0]) * 8 / TAU) < 0.24 ? 'whitelight' : k; } }, ...circle(5, (g, i) => bend([[p[0] + cos(g) * r * 0.6, p[1], p[2] + sin(g) * r * 0.6, 0.5], [p[0] + cos(g + 0.5) * r * 0.8, p[1] - l * 0.5, p[2] + sin(g + 0.5) * r * 0.8, 0.4], [p[0] + cos(g) * r * 0.5, p[1] - l + i % 3, p[2] + sin(g) * r * 0.5, 0.3]], i & 1 ? 'whitelight' : k, 3))];
  out.push(...jelly([7.4, 62, 6.6], 3.4, 'purplelight', 9), ...jelly([-5, 58, 9.4], 2.8, 'bluelight', 8), ...jelly([9.4, 50, -4.4], 2.6, 'redlight', 7), ...jelly([-9, 63, -3], 2.8, 'purplelight', 8));
  out.push(...look([...pair([blade([0.6, 0, 0], [6.6, 1.6, -1.6], [0, 1, 0], 2.9, (s, u) => abs(u) > 0.8 ? 'sky' : 'blue', { thick: 0.6, c: 1.2 }), limb([[0.8, 0, 3, 0.5], [1, 0, 4.6, 0.4]], 'blue')]), limb([[0, 0, 3, 1.4], [0, 0, -3, 1.4], [0, 0.6, -9, 0.2]], (x, y) => y < -0.3 ? 'pale' : 'blue')], [8, 38, 9], [-0.6, 0.35, 0.9], 0.9), ...look([ball(0, 0.4, 5, 1.2, 1.1, 1.6, 'lime'), ball(0, 0.4, 0, 3.4, 1.9, 4, (x, y, z) => y < 0 ? 'sand' : wrap(x / 2.4 + 0.5) < 0.2 || wrap(z / 2.6) < 0.2 ? 'dark' : 'moss'), ...pair([blade([2.4, 0, 2], [7, 1.4, -0.6], [0, 1, 0], 1.3, 'lime', { thick: 0.5 }), blade([2, 0, -2.6], [4.4, -0.4, -5.4], [0, 1, 0], 1, 'lime', { thick: 0.5 })])], [-3, 33, 11.4], [-1, 0.3, 0.2], 0.95));
  // the basin
  out.push({ lo: [-23, 9, -23], hi: [23, 14.6, 23], at: (x, y, z) => { const q = hypot(x, z), g = atan2(z, x); if (q > 22.8) return null; if (q > 21.2) return y > 14 ? null : y > 13 ? 'gold' : wrap(g * 20 / TAU) < 0.5 === y > 11.4 ? 'blue' : 'pale'; return y > 12.6 + 0.4 * sin(q * 1.4) ? null : wrap(q / 4.6 + 0.2 * sin(g * 4)) < 0.24 ? 'pale' : 'sky'; } });
  return out;
} };

// ---------------------------------------------------------------- the great jet: dolphins climbing it, a flower of water at its head, a light of every colour round it
const jet = { high: 96, parts: () => {
  const out = [], at = (r, y, g) => [cos(g) * r, y, sin(g) * r], run = (x, y, z, t) => { const n = noise(x * 0.6, y * 0.16, z * 0.6, 3); return n > 0.3 ? 'pale' : n > -0.3 ? 'sky' : 'water'; };
  const dolphin = [...pair([ball(1.5, 0.7, 7.2, 0.45, 0.5, 0.5, 'dark'), blade([1.7, -0.6, 3.4], [5.6, -3.4, 0.6], [0.3, 1, 0], 1.2, 'blue', { thick: 0.5 }), blade([0.3, -2.2, -10.4], [4, -2.9, -13], [0, 1, -0.2], 1.6, 'blue', { thick: 0.5 })]), blade([0, 2, 0.6], [0, 6.4, -2.6], [1, 0, 0], 1.8, 'blue', { thick: 0.55, point: 0.3 }), limb([[0, -0.6, 8.4, 0.95], [0, -1, 11.4, 0.6]], (x, y) => y < -0.9 ? 'pale' : 'blue'), ...bend([[0, -0.2, 8.4, 1.7], [0, 0.3, 5, 2.5], [0, 0.4, 0.6, 2.8], [0, -0.3, -4.6, 2], [0, -1.6, -8.4, 1.1], [0, -2.4, -10.8, 0.7]], (x, y, z) => y < -0.9 + abs(z) * -0.05 ? 'pale' : y < 0.1 - abs(z) * 0.05 ? 'ash' : 'blue', 4)];
  // five of them, one above another round the jet, each with the water it pulls after it
  Array.from({ length: 5 }, (_, i) => { const g = F + 1.15 - i * 1.5, y = 27 + i * 9.4, r = 13.4 - i * 0.7, p = at(r, y, g), t = [-sin(g) * -1, 0.62, cos(g) * -1]; out.push(...look(dolphin, p, t, 0.98 - i * 0.05), ...bend([[...at(r, y - 6, g + 0.62), 1], [...at(r - 1.4, y - 11, g + 1), 1.4], [...at(r - 5, y - 15, g + 1.3), 1.7], [...at(4, y - 17, g + 1.6), 1.8]], run, 4), ...[0, 1, 2, 3].map(k => ball(...add(at(r + 1, y - 7 - k, g + 0.6 + k * 0.1), [2 * chance(i, k) - 1, 2 * chance(k, i), 0]), 0.7, 0.7, 0.7, 'pale'))); });
  // the jet, and the flower it opens into
  out.push(...circle(12, (g, i) => bend([[...at(1.4, 74, g), 1.5], [...at(4, 84, g), 1.3], [...at(9, 88 - (i & 1) * 2, g), 1.1], [...at(13.6, 82 - (i & 1) * 3, g), 0.9], [...at(15.4, 74 - (i & 1) * 5, g), 0.35]], (x, y, z, t) => t > 0.72 ? 'pale' : t < 0.3 ? 'whitelight' : wrap(t * 5) < 0.3 ? 'pale' : i & 1 ? 'sky' : 'water', 4)), ...circle(6, g => bend([[...at(1, 80, g), 1.2], [...at(2.4, 89, g), 1], [...at(5, 93, g), 0.6], [...at(6.6, 91, g), 0.3]], 'pale', 3)), ...circle(3, (g, i) => bend(Array.from({ length: 11 }, (_, k) => { const t = k / 10, h = g + t * 7; return [...at(3.2 - t * 1.4, 13 + 66 * t, h), 1.5 - 0.5 * t]; }), i ? 'pale' : 'whitelight', 3)), lathe(0, 0, [[12, 5], [16, 3.4], [40, 2.8], [80, 2.4], [86, 1.6]], run));
  // eight arches of coloured water from the rim, a lamp at the foot of each
  const hues = ['redlight', 'orangelight', 'amberlight', 'greenlight', 'bluelight', 'purplelight', 'redlight', 'purplelight'];
  out.push(...circle(8, (g, i) => { g += F + PI / 8; return [...bend([[...at(19.4, 14, g), 0.75], [...at(17.4, 23, g), 0.75], [...at(13, 27, g), 0.8], [...at(8.4, 23, g), 0.9], [...at(5.6, 14, g), 1.1]], (x, y, z, t) => t > 0.8 || wrap(t * 8) < 0.2 ? 'pale' : hues[i], 5), lathe(cos(g) * 19.4, sin(g) * 19.4, [[12, 1.9], [13, 1.9], [13.4, 1.1], [14.6, 1.3]], 'gold')]; }));
  // lilies with light in them
  out.push(...circle(8, (g, i) => { g += F; const p = at(15.4, 12.6, g); return [...circle(7, h => [blade(add(p, [0, 0.2, 0]), add(p, [cos(h) * 2.6, 1.9, sin(h) * 2.6]), [0, 1, 0], 0.95, i & 1 ? 'pink' : 'pale', { thick: 0.45, c: 0.5 })]), ball(p[0], 13.6, p[2], 1, 1, 1, 'amberlight'), ball(p[0], 12.4, p[2], 3.4, 0.5, 3.4, 'green')]; }));
  // the pool, its rim of tiles
  out.push({ lo: [-23, 9, -23], hi: [23, 14.6, 23], at: (x, y, z) => { const q = hypot(x, z), g = atan2(z, x) / TAU; if (q > 22.8) return null; if (q > 20.8) return y > 14 ? null : y > 13 ? 'gold' : y < 10 ? 'blue' : wrap(g * 32) < 0.5 ? 'sky' : 'blue'; return y > 12.2 + 0.4 * sin(q * 1.5) ? null : abs(q - 7.4) < 0.7 ? 'glow' : wrap(q / 4.2 + 0.12 * sin(g * TAU * 6)) < 0.22 ? 'pale' : wrap(q / 4.2) < 0.6 ? 'sky' : 'blue'; } });
  return out;
} };

export const GRAND_G = { plasma, quantum, arm, moon, twins, terrarium, column, jet };
