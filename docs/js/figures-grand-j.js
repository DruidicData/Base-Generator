// The factory's centrepieces as great monuments (DETAIL-PLAN.md, section 33; FACTORY-PLAN.md, section 6; as figures-grand-a.js).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, add, wrap, noise, chance, pair, bend, lathe, hoop, bar, tongue, circle, torus, slab, cog, look, chain, fire, drum, scaled, unit, cross } from './grand-kit.js';
import { hot, brick, hazard, riv, spark, cloud, dial, tipped, lipOf, shell, rotor, still, platform, CUTS } from './figures-works.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI } = Math, TAU = 2 * PI;

// a great ladle on tusks, tipped by wheels, over its pool and moulds
const ladleGrand = () => {
  const o = [0, 60, -5], t = 0.74, R = 14.5, H = 13.5, p = lipOf(o, t, R, H), pool = [0, 13, 13];
  const fall = [[0, p[1] + 2, p[2] - 1.6, 2.9], [0, p[1] - 1.6, p[2] + 2, 2.6], [0, 38, p[2] + 3, 2.1], [0, 24, p[2] + 1.6, 1.9], [0, 13, p[2] + 1, 2.3]];
  return [
    ...bend(fall, (x, y, z) => { const n = wrap((atan2(z - 16, x) / TAU) * 3 + y * 0.06); return n < 0.4 ? 'whitelight' : n < 0.85 ? 'amberlight' : 'orangelight'; }, 6),
    // threads that part from the fall, and what flies off where it lands
    ...[-1, 1].flatMap(s => bend([[s * 2, p[1] - 1, p[2] + 1, 0.8], [s * 4.4, 40, p[2] + 3, 0.6], [s * 6.6, 26, p[2] + 2, 0.5], [s * 9, 14, p[2] - 1, 0.4]], 'orangelight')),
    ...circle(11, (g, i) => bend([[cos(g) * 2.5, 13, p[2] + 1 + sin(g) * 2.5, 1.1], [cos(g) * 5, 17 + (i % 3) * 1.8, p[2] + 1 + sin(g) * 5, 0.75], [cos(g) * 7.6, 16.5 + (i % 3) * 2.4, p[2] + 1 + sin(g) * 7.6, 0.25]], i % 2 ? 'amberlight' : 'whitelight', 3)),
    ...spark(70, [0, 14, p[2]], 4, 15, 19, 5),
    ...tipped(o, t, R, H, (x, y, z, g, q, r) => { const s = shell(H, 1.25)(x, y, z, g, q, r); if (s === 'gray' && abs(y - 3.8) < 3.2 && wrap(g * 12) < 0.62 && abs(y - 3.8) + abs(wrap(g * 12) - 0.31) * 7 < 2.4) return 'glow'; return s; }),
    // the wheels that tip it, each driven by a smaller one, on arms that rise like tusks
    ...[-1, 1].flatMap(s => [cog([s * 18, o[1], o[2]], [1, 0, 0], 11.5, 30, 1.2, (k, g, q) => k === 'tooth' ? 'gold' : k === 'spoke' ? 'iron' : k === 'hub' ? 'dark' : abs(q - 10) < 0.5 ? 'dark' : 'gold', { spokes: 8 }), cog([s * 18, o[1] - 13.5, o[2] - 7.8], [1, 0, 0], 4.6, 12, 1.2, k => k === 'hub' ? 'gold' : 'iron', { spokes: 5 }),
      limb([[s * 13, o[1], o[2], 2.8], [s * 23.5, o[1], o[2], 2.8]], 'iron'), ball(s * 24, o[1], o[2], 1.8, 4, 4, 'gold'), ball(s * 25.4, o[1], o[2], 1, 1.8, 1.8, 'amberlight'),
      ...bend([[s * 19, 9, -17, 4.2], [s * 25, 24, -17.5, 3.4], [s * 25, 42, -13, 2.9], [s * 21.6, 60, -5, 2.6]], (x, y, z, q) => wrap(y / 6) < 0.16 ? 'gold' : wrap(y / 6) < 0.26 ? 'dark' : 'ink', 6),
      ...bend([[s * 15, 9, 6, 2.6], [s * 23, 22, 3, 2.2], [s * 24.5, 42, -5, 1.8], [s * 22, 58, -5, 1.5]], (x, y, z, q) => wrap(y / 4) < 0.25 ? 'dark' : 'gray', 5)]),
    // chains from the back of it to a drum
    ...pair(chain([[7, o[1] + 6, -20], [8, 46, -23], [7, 25, -21], [6, 14, -18]], 1.7, 0.5, 'iron')), limb([[-10, 13.5, -18, 3], [10, 13.5, -18, 3]], (x) => wrap(x / 2) < 0.4 ? 'dark' : 'gold'),
    // the pool, and channels from it to moulds round the front
    drum([0, 11.6, p[2] + 1], [0, 1, 0], 7.4, 1, (q, g) => q > 0.8 && wrap(g * 9 + q) < 0.3 ? 'orangelight' : wrap(q * 3 + g * 2) < 0.35 ? 'whitelight' : 'amberlight'),
    ...[-1, 1].flatMap(s => [...bend([[s * 6, 11.2, 15, 1.4], [s * 12, 11.2, 14, 1.2], [s * 17, 11, 6, 1.1], [s * 18, 11, -4, 1]], (x, y, z) => hot(x, y, z)), cog([s * 13.5, 11.6, 9], [0, 1, 0], 4.4, 10, 0.7, k => k === 'hub' ? 'dark' : 'orangelight', { spokes: 4 }), torus([s * 17.5, 11.6, -5], [0, 1, 0], 3, 1, 'orangelight')]),
    lathe(0, 0, [[9, 23.4], [11.2, 23.4]], (x, y, z, g, q) => z < -6 ? null : q > 22 ? 'dark' : 'sand', 8)];
};


// a hammer under its boiler, at the moment of the blow
const hammerGrand = () => {
  const legs = [-1, 1].flatMap(s => bend([[20.5, 9, s * 8, 4], [20.6, 24, s * 7.4, 3.6], [17, 40, s * 6.4, 3.3], [9, 53, s * 5.4, 3.2]], (x, y, z, q) => { const d = z - s * 7; return abs(d) < 0.6 ? 'glow' : wrap(y / 5) < 0.12 ? 'gold' : wrap(y / 5) < 0.2 ? 'dark' : abs(abs(d) - 2.2) < 0.5 && wrap(y / 1.7) < 0.4 ? 'gold' : 'gray'; }, 7));
  return [
    // the blow: a sheet of sparks and a ring of light out from the anvil
    ...circle(26, (g, i) => { const l = 11 + 8 * chance(i, 4, 1), h = 27 + 9 * chance(i, 5, 1); return bend([[cos(g) * 7, 27, sin(g) * 7, 0.7], [cos(g) * (7 + l) * 0.6, 27 + (h - 27) * 0.8, sin(g) * (7 + l) * 0.6, 0.45], [cos(g) * l * 1.25, h - 4, sin(g) * l * 1.25, 0.12]], i % 3 ? 'amberlight' : 'whitelight', 3); }), ...spark(90, [0, 26, 0], 8, 22, 14, 9),
    block(-9, 9, 25.4, 30, -3.8, 3.8, (x, y, z) => abs(x) > 7.6 ? 'orangelight' : hot(x, y, z)),
    // the ram, and the bright face it strikes with
    block(-7, 7, 30, 32, -7, 7, (x, y) => y < 30.8 ? 'orangelight' : 'dark'), block(-6.4, 6.4, 32, 45, -6.4, 6.4, (x, y, z) => { const u = abs(z) > 5.6 ? x : z, v = y - 38.5, r = hypot(u, v), st = 1.8 + 2.4 * abs(cos(atan2(v, u) * 2)) ** 3; return max(abs(x), abs(z)) > 5.7 && min(abs(x), abs(z)) > 5.4 || y > 43.6 || y < 33.2 ? 'gold' : r < st ? 'amberlight' : r < 5 && r > 4.3 ? 'gold' : 'iron'; }),
    limb([[0, 44, 0, 2.6], [0, 56, 0, 2.6]], (x, y) => wrap(y / 3) < 0.15 ? 'dark' : 'iron'), ...pair([limb([[4.4, 44, 0, 0.9], [4.4, 56, 0, 0.9]], 'gold')]),
    ...pair(legs), ...pair([bar([20.4, 20, -7], [18.6, 36, 6.6], 0.9, 'iron'), bar([20.4, 20, 7], [18.6, 36, -6.6], 0.9, 'iron'), block(15, 26, 9, 12, -13, 13, (x, y, z) => riv(y, z, 10.6) ? 'gold' : 'dark')]),
    block(-13, 13, 51, 56, -9, 9, (x, y, z) => { const e = max(abs(x) - 11, abs(z) - 7); return y > 55 || y < 52 ? 'gold' : e > 1 && riv(y, x + z, 53.5, 2.6) ? 'gold' : 'dark'; }),
    // the cylinder in its jacket, under a dome with a crown of valves
    lathe(0, 0, [[56, 10], [58.4, 10], [58.5, 8], [76, 8], [76.1, 10], [78.4, 10], [80, 8.8], [82.4, 5], [83, 2.4], [85.5, 2.4], [86, 3.2], [87, 3.2]], (x, y, z, g, q, r) => { if (y < 58.4 || y > 76 && y < 78.4) return abs(y - 57.2) < 0.6 || abs(y - 77.2) < 0.6 ? wrap(g * 22) < 0.45 ? 'dark' : 'gold' : 'gold'; if (y > 78.4) return wrap(g * 8) < 0.1 ? 'gold' : 'copper'; for (const b of [62.6, 67.2, 71.8]) if (abs(y - b) < 0.7) return 'gold'; return wrap(g * 26) < 0.2 ? 'brown' : 'copper'; }),
    ...circle(6, g => { const a = g + PI / 6, c = cos(a), s = sin(a); return [limb([[c * 6.5, 79, s * 6.5, 1.1], [c * 10, 83, s * 10, 1.1], [c * 10, 86, s * 10, 1.4]], 'gold')]; }),
    // steam, thrown out on both sides and up
    ...[-1, 1].flatMap(s => [...cloud([s * 14.5, 83, 0], 4, 9, 3 + s), ...cloud([s * 19, 88, -2], 5.4, 12, 5 + s), ...cloud([s * 22, 95, -4], 4.4, 9, 8 + s), limb([[s * 8, 74, 0, 1.7], [s * 12.6, 79, 0, 2.2]], 'gold')]),
    // a pair of great flywheels, their cranks and rods
    ...pair([cog([21.5, 40, -15], [1, 0, 0], 13, 40, 1.4, (k, g, q) => k === 'rim' ? abs(q - 11.6) < 0.5 ? 'gold' : 'ink' : k === 'tooth' ? 'ink' : k === 'hub' ? 'gold' : 'copper', { spokes: 8 }), limb([[17, 40, -15, 2], [25.5, 40, -15, 2]], 'iron'), bar([24, 46, -11], [12, 70, -4], 1.1, 'iron'), ball(24, 46, -11, 1.8, 1.8, 1.8, 'gold'), bar([21, 9, -21], [21, 40, -15], 1.7, 'ink'), bar([21, 9, -9], [21, 40, -15], 1.7, 'ink')]),
    // pipes down from it, a wheel to open them, and dials
    ...pair(bend([[7, 64, 4, 1.7], [15, 65, 7, 1.7], [20.5, 58, 10.5, 1.7], [22.5, 40, 13, 1.7], [22.5, 12, 15, 1.7]], (x, y) => wrap(y / 11) < 0.13 ? 'gold' : 'copper', 6)), ...dial([0, 67, 8.4], [0, 0, 1], 4.4, 1.2), ...pair(dial([4.8, 60.6, 7.2], [0.5, 0, 1], 2.2)),
    // tongs that hold the work from both sides
    ...pair([-1, 1].flatMap(s => bend([[8, 27.6 + s * 1.6, 0, 0.9], [13, 27.6 + s * 2.8, 2, 0.9], [17, 27.4 - s * 0.6, 6, 0.9], [22.5, 26 - s * 2.4, 14, 0.8]], 'iron', 4))),
    lathe(0, 0, [[9, 15], [12, 15], [12.1, 13], [14, 13], [14.1, 9.4], [20, 9.4], [20.1, 12], [25.4, 12]], (x, y, z, g, q, r) => y > 24 ? 'iron' : y > 20 ? y > 21 && y < 22 ? 'gold' : 'gray' : y < 14 ? wrap(g * 24) < 0.3 && y < 12 && y > 10 ? 'gold' : 'dark' : wrap(g * 8) < 0.12 ? 'orangelight' : 'gray', 4)];
};


// a blast furnace cut open, with its stoves, its skips and two rivers of iron
const furnaceGrand = () => {
  const R = [[9, 11.4], [21, 11.4], [21.1, 12.4], [31, 15.4], [37, 15.4], [66, 9.4], [69, 9.4]], at = y => { let i = 1; while (i < R.length - 1 && y > R[i][0]) i++; const [a, p] = R[i - 1], [b, q] = R[i]; return p + (q - p) * max(0, min(1, (y - a) / (b - a))); };
  const open = (x, z) => abs(atan2(x, z)) < 0.62;
  const burden = (x, y, z) => { const n = noise(x * 0.6, y * 0.3, z * 0.6, 2), w = y + n * 1.1 + hypot(x, z) * 0.22; if (y < 23) return y < 19 ? hot(x, y, z) : n > 0 ? 'whitelight' : 'amberlight'; if (y < 33) return n > 0.35 ? 'whitelight' : n > -0.35 ? 'amberlight' : 'orangelight'; const l = floor(w / 3.4), c = chance(floor(x * 1.1), floor(y * 1.1), floor(z * 1.1)); return l & 1 ? c > (y - 30) / 32 ? 'orangelight' : c > 0.5 ? 'dark' : 'gray' : y < 48 ? c > 0.35 + (y - 33) / 34 ? 'redlight' : 'brown' : c > 0.5 ? 'brown' : 'copper'; };
  return [
    ...[0, 1, 2, 3, 4, 5].flatMap(i => tongue([cos(i * 1.05) * 4, 72, sin(i * 1.05) * 4], i * 1.05, 4.6, 13 + (i % 3) * 4, 2.6, 1.8, fire)), ...tongue([0, 72, 0], 1, 1, 21, 4, 2, fire), ...spark(40, [0, 78, 0], 3, 13, 15, 12),
    // the open side, with the whole of the fire in it
    { lo: [-10, 11, 0], hi: [10, 66, 17], at: (x, y, z) => { if (!open(x, z)) return null; const q = hypot(x, z), r = at(y); return q > r + 1 ? null : q > r - 3.4 ? abs(abs(atan2(x, z)) - 0.6) < 0.035 ? 'gold' : 'none' : burden(x, y, z); } },
    // twin taps: rivers of iron that wind round the front to their moulds
    ...[-1, 1].flatMap(s => [...bend([[s * 7, 15, 10, 1.7], [s * 9, 11.8, 14, 1.6], [s * 6, 11.3, 19, 1.5], [s * 13, 11.3, 20, 1.4], [s * 19, 11.2, 13, 1.3], [s * 21.4, 11.2, 5, 1.3]], hot, 6), block(s < 0 ? -22.6 : 14.6, s < 0 ? -14.6 : 22.6, 10.8, 11.8, 1, 9, (x, y, z) => wrap(z / 2.6) < 0.62 ? 'orangelight' : null)]),
    lathe(0, 0, [[9, 23.6], [11.4, 23.6]], (x, y, z, g, q) => z < 0 ? null : q > 22.2 ? 'dark' : 'sand', 8),
    // the hot blast: a ring main with a copper blowpipe at each of its nozzles
    torus([0, 26, 0], [0, 1, 0], 19, 2.3, (g, t) => wrap(g * 20) < 0.13 ? 'gold' : t < 0.06 ? 'glow' : 'iron'), ...circle(12, (g) => { if (cos(g - PI / 2) > 0.9) return []; const c = cos(g), s = sin(g); return [limb([[c * 18.4, 24, s * 18.4, 1.2], [c * 16.4, 20.4, s * 16.4, 1.1], [c * 12, 18.6, s * 12, 1]], 'copper'), ball(c * 16.4, 20.2, s * 16.4, 1.35, 1.35, 1.35, 'amberlight')]; }),
    lathe(0, 0, [...R, [69.1, 12], [71.4, 12], [71.5, 7], [75, 8.6]], (x, y, z, g, q, r) => { if (y > 69) return y < 71.5 ? wrap(g * 24) < 0.4 ? 'dark' : 'gold' : q < 6.6 ? 'amberlight' : 'dark'; if (y < 21) return wrap(g * 16) < 0.12 || y > 19.6 ? 'gold' : 'dark'; for (const b of [31.4, 37, 43.5, 50, 56.5, 63]) if (abs(y - b) < 0.8) return wrap(g * 26) < 0.34 ? 'gold' : 'dark'; return q > r - 3.6 && wrap(g * 12) < 0.03 ? 'iron' : brick(x, y, z); }),
    // walkways round it, with rails
    ...[44, 57].flatMap(y => { const r = at(y) + 2; return [hoop([0, y, 0], [0, 1, 0], r, 2, 0.5, (g) => abs(wrap(g - 0.25 + 0.5) - 0.5) < 0.1 ? null : 'ink'), hoop([0, y + 3.6, 0], [0, 1, 0], r + 1.6, 0.35, 0.35, g => abs(wrap(g - 0.25 + 0.5) - 0.5) < 0.1 ? null : 'gold'), hoop([0, y + 2, 0], [0, 1, 0], r + 1.6, 0.35, 1.6, g => abs(wrap(g - 0.25 + 0.5) - 0.5) < 0.1 || wrap(g * 20) > 0.12 ? null : 'gold')]; }),
    // three stoves with round heads, and the main that joins them
    ...[[-17, -13, 57], [0, -19.6, 63], [17, -13, 57]].flatMap(([a, c, h]) => [lathe(a, c, [[9, 6], [12, 6], [12.1, 5.2], [h - 6, 5.2], [h - 3, 4.8], [h - 0.8, 3], [h, 0.6]], (x, y, z, g) => { if (y > h - 6) return wrap(g * 8) < 0.12 ? 'gold' : 'copper'; return wrap((y - 12) / 9) < 0.13 ? 'gold' : y < 12 ? 'dark' : abs(wrap((y - 12) / 9) - 0.55) < 0.12 && wrap(g * 10) < 0.3 ? 'amberlight' : 'gray'; }), ball(a, h + 0.6, c, 1.2, 1.2, 1.2, 'gold')]),
    ...bend([[-17, 35, -13, 1.7], [-8, 36, -19, 1.7], [0, 36, -20, 1.7], [8, 36, -19, 1.7], [17, 35, -13, 1.7]], 'copper'),
    // the gas main over the top and down to the dust catcher on the right
    ...pair([limb([[7, 68, -2, 1.8], [10, 78, -4, 1.8]], 'copper')]), ...bend([[-10, 78, -4, 2], [0, 83, -5, 2.2], [10, 79, -4, 2.2], [20, 68, 0, 2.2], [21.6, 46, 2, 2.2]], (x, y) => wrap((x + y) / 7) < 0.14 ? 'gold' : 'copper', 6), lathe(21.4, 2, [[17, 1.4], [23, 1.4], [29, 4.6], [42, 4.6], [47, 2.4]], (x, y, z, g) => abs(y - 29) < 0.8 || abs(y - 42) < 0.8 ? 'gold' : wrap(g * 10) < 0.12 ? 'dark' : 'gray'),
    // two skips on their bridge, up the left side
    ...[-1, 1].map(s => bar([-25.4, 11, 6 + s * 3], [-8, 71, s * 3], 1, 'ink')), ...Array.from({ length: 15 }, (_, i) => { const t = i / 14, x = -25.4 + 17.4 * t, y = 11 + 60 * t, z = 6 * (1 - t); return bar([x, y, z - 3], [x, y, z + 3], 0.6, 'gold'); }), ...[0.32, 0.8].map(t => slab([-25.4 + 17.4 * t - 1.8, 11 + 60 * t + 0.6, 6 * (1 - t)], [17.4, 60, -6], [-60, 17.4, 0], [4, 2.2, 2.7], (a, b) => b > 1.3 && abs(a) < 3.3 ? 'orangelight' : 'red'))];
};


// a turbine taken apart along its shaft, in a cradle
const turbineGrand = () => {
  const d = unit([-0.26, 0.74, 0.62]), o = [1, 49, -1], k = 0.78;
  // taken apart along its shaft: every stage floats clear of the next, with a ring of light in each gap
  const list = [
    ball(0, 0, 33, 4.8, 4.8, 7, (x, y, z) => wrap(atan2(y, x) / TAU + z * 0.07) < 0.14 ? 'accent' : 'pale'), hoop([0, 0, 28.6], [0, 0, 1], 5, 0.6, 1, 'line'),
    rotor(26, 2.6, 4.6, 19.4, 22, 0.55, 0.34, (q, t) => q > 0.94 ? 'accent' : t < 0.16 ? 'pale' : 'iron'), drum([0, 0, 26], [0, 0, 1], 5, 2.6, 'gray'),
    hoop([0, 0, 25.4], [0, 0, 1], 20.8, 1.2, 4.6, (g, z) => z > 3.4 ? 'pale' : z < -3.6 ? 'accent' : wrap(g * 32) < 0.5 && abs(z) < 0.7 ? 'line' : wrap(g * 16) < 0.05 ? 'dark' : 'pale'),
    ...[[17, 14], [12.4, 12.8], [8, 11.6], [3.8, 10.6]].flatMap(([z, r], i) => [rotor(z, 1.2, 4, r, 24 - i * 2, 0.45, 0.42, (q) => q > 0.92 ? 'dark' : 'iron'), drum([0, 0, z], [0, 0, 1], 4.4, 1.2, 'gray'), hoop([0, 0, z], [0, 0, 1], r + 1.1, 0.7, 0.9, (g) => wrap(g * 12) < 0.12 ? 'accent' : 'ash'), hoop([0, 0, z - 2.2], [0, 0, 1], r - 1.4, 0.32, 0.32, 'line')]),
    // the fire: ten burners round the shaft, in a cage
    ...circle(10, g => { const c = cos(g) * 8.6, s = sin(g) * 8.6; return [limb([[c, s, -1, 1], [c, s, -4, 2.6], [c, s, -9.6, 2.4], [c * 0.94, s * 0.94, -12.6, 1.2]], (x, y, z) => { const k = wrap(z / 2.4); return z > -3 ? 'gold' : z < -11 ? 'whitelight' : k < 0.3 ? 'dark' : k < 0.65 ? 'amberlight' : 'orangelight'; })]; }),
    ...[-2, -10.6].map(z => hoop([0, 0, z], [0, 0, 1], 11.6, 0.9, 0.9, g => wrap(g * 20) < 0.3 ? 'dark' : 'accent')),
    ...[[-16, 11], [-20.4, 12.4], [-25, 13.8]].flatMap(([z, r], i) => [rotor(z, 1.3, 4, r, 26, -0.5, 0.42, (q) => q > 0.92 ? 'orangelight' : 'copper'), drum([0, 0, z], [0, 0, 1], 4.4, 1.3, 'gray'), hoop([0, 0, z], [0, 0, 1], r + 1, 0.7, 0.9, (g) => wrap(g * 12) < 0.12 ? 'dark' : 'ash'), hoop([0, 0, z + 2.3], [0, 0, 1], r - 1.4, 0.32, 0.32, 'orangelight')]),
    limb([[0, 0, 30, 2], [0, 0, -28, 2]], (x, y, z) => wrap(z / 2) < 0.22 ? 'dark' : 'iron'),
    limb([[0, 0, -28, 5.4], [0, 0, -37, 0.8]], (x, y, z) => wrap(z / 3) < 0.2 ? 'orangelight' : 'gray'), hoop([0, 0, -30], [0, 0, 1], 13.4, 1, 1.8, (g, z) => z > 1 ? 'accent' : wrap(g * 16) < 0.5 ? 'dark' : 'ash'),
    // four rails the stages ride on
    ...[0.13, 0.37, 0.63, 0.87].map(g => { const c = cos(g * TAU), s = sin(g * TAU); return limb([[c * 21, s * 21, 25, 0.8], [c * 17.4, s * 17.4, 10, 0.8], [c * 15, s * 15, -6, 0.8], [c * 14.4, s * 14.4, -30, 0.8]], (x, y, z) => wrap(z / 5) < 0.16 ? 'accent' : 'iron'); }),
  ];
  const on = (z, g, r) => { const Z = d, X = unit(cross([0, 1, 0], Z)), Y = cross(Z, X); return add(add(add(o, Z, z * k), X, cos(g) * r * k), Y, sin(g) * r * k); };
  return [...look(list, o, d, k),
    // the cradle: arms from the base to its rails, a line of light up each
    ...[-19, 6].flatMap(z => [0, 0.5].map(g => [z, g * TAU, z < 0 ? 14.8 : 16.6])).flatMap(([z, g, r]) => { const e = on(z, g, r), h = on(z, g, 24), D = hypot(h[0], h[2]), f = [h[0] / D * 18.4, 9, h[2] / D * 18.4], m = [h[0] / D * 23.6, 9 + (e[1] - 9) * 0.5, h[2] / D * 23.6]; return [ball(...e, 2.3, 2.3, 2.3, 'accent'), ...bend([[...f, 3.2], [...m, 2.3], [...e, 1.5]], (x, y, c) => wrap(y / 8) < 0.12 ? 'accent' : wrap(y / 8) < 0.2 ? 'line' : 'ink', 8), block(f[0] - 4, f[0] + 4, 9, 11, f[2] - 4, f[2] + 4, (x, y, c) => max(abs(x - f[0]), abs(c - f[2])) > 3 ? hazard(x, 0, c) : 'gray')]; }),
    // what it blows on: a sunk ring that glows
    ...[[5.4, 'amberlight'], [8, 'orangelight'], [10.8, 'line']].map(([r, k]) => hoop([2, 9.7, -4], [0, 1, 0], r, 0.6, 0.7, k)).filter(q => q.lo[0] > -24)];
};


// a six-column press squeezing a white-hot gear
const pressGrand = () => {
  const six = f => circle(6, (g) => f(cos(g + PI / 6), sin(g + PI / 6))), hex = (y0, y1, r, ink) => lathe(0, 0, [[y0, r], [y1, r]], ink, 6);
  return [
    // the work: a white-hot gear, spreading as it is squeezed, its light escaping all round
    cog([0, 28.4, 0], [0, 1, 0], 13.4, 16, 3, (k, g, q, o) => abs(o) < 0.8 ? 'whitelight' : k === 'tooth' ? 'orangelight' : noise(q * 0.5, g * 20, o, 2) > -0.1 ? 'amberlight' : 'orangelight', { rim: 0.99, hub: 0.01 }),
    ...circle(20, (g, i) => { const r = 19 + 4.4 * chance(i, 1, 3), h = 27 + 11 * chance(i, 2, 3); return [limb([[cos(g) * 14.6, 28.4, sin(g) * 14.6, 0.55], [cos(g) * r, h, sin(g) * r, 0.1]], i % 3 ? 'amberlight' : 'whitelight')]; }), ...spark(70, [0, 26, 0], 14, 24, 9, 21),
    // six columns, their nuts and collars
    ...six((c, s) => [limb([[c * 20.4, 9, s * 20.4, 2.9], [c * 20.4, 80, s * 20.4, 2.9]], (x, y) => y > 33 && y < 58 ? wrap(y / 12) < 0.05 ? 'line' : 'pale' : 'ash'), ...[17.6, 57, 72].map(y => lathe(c * 20.4, s * 20.4, [[y, 4.5], [y + 3, 4.5]], (x, b) => abs(b - y - 1.5) < 0.4 ? 'dark' : 'accent', 6)), ball(c * 20.4, 80, s * 20.4, 2.9, 2, 2.9, 'accent'), ball(c * 20.4, 82, s * 20.4, 1.2, 1.2, 1.2, 'line')]),
    lathe(0, 0, [[21, 14.6], [25.2, 13]], (x, y, z, g) => y > 24.4 ? 'orangelight' : wrap(g * 18) < 0.3 ? 'dark' : 'ash'), hex(9, 18, 25, (x, y, z, g, q) => y > 11 && y < 13.4 ? hazard(x, y, z) : y > 15 && y < 16.4 && wrap(g * 30) < 0.6 ? 'line' : y > 17 ? 'dark' : 'gray'), hex(18, 21, 17.4, 'ash'),
    // the moving beam: its die, a wedge of ribs, and hazard round its edge
    lathe(0, 0, [[31.6, 13], [35.6, 14.6]], (x, y, z, g) => y < 32.4 ? 'orangelight' : wrap(g * 18) < 0.3 ? 'dark' : 'ash'),
    { lo: [-25, 35.6, -25], hi: [25, 44, 25], at: (x, y, z) => { for (let i = 0; i < 6; i++) { const g = (i + 0.5) / 6 * TAU; if (hypot(x - cos(g) * 20.4, z - sin(g) * 20.4) < 3.1) return null; } const g = wrap(atan2(z, x) / TAU * 6) - 0.5, r = 24.6 * cos(PI / 6) / cos(g * TAU / 6), q = hypot(x, z), t = y - 35.6; if (q > r - (t > 6 ? (t - 6) * 2.4 : 0)) return null; return t < 1.6 ? hazard(x, 0, z) : t > 1.6 && t < 2.4 ? 'dark' : q > r - 1.2 && abs(t - 4.2) < 0.5 ? 'line' : 'accent'; } },
    // five rams and the shrouds they come out of
    ...[[0, 0, 6.4], ...[0, 1, 2, 3].map(i => [cos(i * PI / 2 + PI / 4) * 12, sin(i * PI / 2 + PI / 4) * 12, 3])].flatMap(([a, c, r]) => [limb([[a, 43, c, r], [a, 60, c, r]], (x, y) => wrap(y / 8) < 0.06 ? 'line' : 'pale'), lathe(a, c, [[54, r + 2.4], [61, r + 2.4]], (x, y, z, g) => y < 55.4 ? 'accent' : wrap(g * 14) < 0.35 ? 'dark' : 'ash')]),
    // the crown: a slab with a lit front, and accumulators on top like organ pipes
    hex(60, 72, 25.4, (x, y, z, g, q) => { const h = wrap(g * 6) - 0.5, r = 25.4 * cos(PI / 6) / cos(h * TAU / 6); if (y > 70.8 || y < 61.2) return 'accent'; if (q > r - 1) { const u = h * 26, v = y - 66; if (abs(u) < 7.4 && abs(v) < 3.2) return abs(u) > 6.7 || abs(v) > 2.6 ? 'dark' : abs(v - 1.8 * sin(u * 1.1)) < 0.6 || abs(v) < 0.2 ? 'line' : 'dark'; return riv(v, u, 4) || riv(v, u, -4) ? 'dark' : 'ash'; } return 'ash'; }),
    ...circle(8, (g, i) => { const c = cos(g) * 11, s = sin(g) * 11, h = i % 2 ? 84 : 88; return [lathe(c, s, [[72, 3], [h - 2, 3], [h, 1.4]], (x, y) => abs(y - 76) < 0.6 || abs(y - h + 4) < 0.6 ? 'dark' : y > h - 3 ? 'accent' : 'pale'), limb([[c, h - 0.4, s, 0.8], [c * 0.5, h + 2, s * 0.5, 0.8], [0, h + 1, 0, 0.8]], 'iron')]; }), lathe(0, 0, [[72, 5], [92, 5], [94, 3], [96, 3]], (x, y, z, g) => y > 92 ? 'accent' : wrap((y - 72) / 4) < 0.18 ? 'dark' : wrap(g * 6) < 0.2 ? 'line' : 'ash'),
    ...[0.6, 2.54, 3.74, 5.68].flatMap(g => { const c = cos(g), s = sin(g); return bend([[c * 9, 76, s * 9, 1.1], [c * 20, 77.6, s * 20, 1.1], [c * 26, 68, s * 26, 1.1], [c * 26, 50, s * 26, 1.1], [c * 21, 41, s * 21, 1.1]], (x, y) => wrap(y / 1.8) < 0.35 ? 'gray' : 'dark', 7); }),];
};


// three stills and all that runs from them
const columnGrand = () => {
  const A = [0, -4, 9], B = [-15.4, 3, 6], C = [15.4, 3, 6];
  const coil = (cx, cz, R, y0, y1, turns, g0, ink, r = 1) => bend(Array.from({ length: turns * 8 + 1 }, (_, i) => { const t = i / (turns * 8), g = g0 + t * turns * TAU; return [cx + cos(g) * R, y0 + (y1 - y0) * t, cz + sin(g) * R, r]; }), ink, 3);
  return [
    still(0, -4, 17, 80, 9, 7, 0, 0.95), still(-15.4, 3, 15, 55, 6, 5, 2, 0.9), still(15.4, 3, 15, 43, 6, 4, 0, 0.9),
    ...[[A, 17, 80], [B, 15, 55], [C, 15, 43]].flatMap(([[x, z, r], a, b]) => [lathe(x, z, [[9, r + 2.4], [11, r + 2.4], [a, r]], (X, y, Z, g) => y < 11 ? 'dark' : wrap(g * 10) < 0.2 ? 'dark' : 'gray'), lathe(x, z, [[b, r + 0.8], [b + 2, r + 0.8], [b + r * 0.6, r * 0.74], [b + r, r * 0.3], [b + r + 2.6, r * 0.24]], (X, y, Z, g) => y < b + 2 ? wrap(g * 20) < 0.35 ? 'dark' : 'accent' : 'pale')]),
    // ribbons of glass pipe wound round the tall one, each alight with what it carries
    ...coil(0, -4, 12.4, 20, 76, 3, PI * 0.9, (x, y, z, t) => wrap(t * 30) < 0.12 ? 'dark' : CUTS[min(6, floor(t * 7))], 1.05), ...coil(0, -4, 12.4, 20, 76, 3, PI * 1.9, (x, y, z, t) => wrap(t * 30) < 0.14 ? 'accent' : 'iron', 0.9),
    ...platform(0, -4, 72, 9), ...platform(-15.4, 3, 47, 6, 1), ...platform(15.4, 3, 36, 6, 1),
    // vapour lines from head to head
    ...bend([[0, 90, -4, 2], [-5, 94, -4, 2], [-14, 88, -2, 1.9], [-16, 70, 3, 1.8], [-15.4, 62, 3, 1.6]], (x, y) => wrap(y / 8) < 0.14 ? 'accent' : 'pale', 7), ...bend([[0, 90, -4, 2], [5, 94, -4, 2], [14.4, 84, -2, 1.9], [16.4, 60, 3, 1.8], [15.4, 50, 3, 1.6]], (x, y) => wrap(y / 8) < 0.14 ? 'accent' : 'pale', 7),
    // the flare, at the back
    ...[0, 1, 2, 3].flatMap(i => tongue([-13 + (i - 1.5) * 0.8, 87, -17], i * 1.6, 2.6, 13 + (i % 2) * 5, 1.9, 2, fire)), lathe(-13, -17, [[9, 2.4], [60, 1.5], [84, 1.3], [84.1, 2.4], [87.4, 3]], (x, y) => y > 84 ? 'dark' : wrap(y / 12) < 0.5 ? 'pale' : 'accent'), ...[-1, 1].map(s => bar([-13 + s * 7, 9, -20], [-13, 58, -17], 0.7, 'ink')),
    // round tanks at the back right, and the still's furnace at the foot
    ...[[13, -16, 6.6]].flatMap(([x, z, r]) => [ball(x, 11 + r + 3, z, r, r, r, (X, y, Z) => abs(y - 14 - r) < 0.8 ? 'accent' : 'pale'), ...circle(5, g => [limb([[x + cos(g) * r * 0.9, 9, z + sin(g) * r * 0.9, 0.8], [x + cos(g) * r * 0.9, 14 + r, z + sin(g) * r * 0.9, 0.8]], 'ink')])]),
    // the row of tall jars across the front that everything runs down to
    ...[0, 1, 2, 3, 4, 5, 6].flatMap(i => { const x = (i - 3) * 5.2, z = 17.4 - abs(i - 3) * 1.1, h = 20 + (3 - abs(i - 3)) * 1.6; return [lathe(x, z, [[9, 2.4], [10.6, 2.4], [10.7, 2], [h, 2], [h + 0.1, 2.4], [h + 1.4, 2.4], [h + 2.4, 1]], (X, y) => y < 10.6 || y > h ? 'dark' : wrap((y - 10) / 3.4) < 0.09 ? 'pale' : CUTS[i]), ...bend([[x, h + 2, z, 0.75], [x, h + 6, z - 1, 0.75], [x * 0.55, h + 6 + i * 0.6, z - 7, 0.75], [x * 0.35, 20 + i * 2, 5, 0.75]], 'iron', 5)]; }),];
};

// drawn a little wider than their base: each made to fit it, about the middle of its foot
const fit = (k, high, parts, z = 0) => ({ high: Math.ceil(9 + (high - 9) * k), parts: () => parts().map(q => scaled(q, k, [0, 9 * (1 - k), z])) });
export const GRAND_J = { ladle: fit(0.88, 84, ladleGrand, -1.4), hammer: fit(0.87, 101, hammerGrand), furnace: fit(0.9, 94, furnaceGrand), turbine: fit(0.92, 79, turbineGrand), press: fit(0.9, 97, pressGrand), still: fit(0.92, 107, columnGrand) };
