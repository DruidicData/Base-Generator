// The black hole as a great monument (DETAIL-PLAN.md, section 33; as figures-grand-a.js).
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ball, limb, block, circle, bend, lathe, hoop, torus, noise, chance, wrap } from './grand-kit.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, PI, sqrt } = Math;

// ---------------------------------------------------------------- a black hole tearing a star apart, held over its well by four claws
const H = 50, TIP = 0.3, R = 8.4, OUT = 22.6, ct = cos(TIP), st = sin(TIP);
const HOT = [[0.1, 'whitelight'], [0.42, 'amberlight'], [0.68, 'orangelight'], [0.86, 'redlight']];
// the fire's colour s of the way out (0 to 1), streaked round the way it turns
const heat = (s, g, q) => { const n = 0.13 * noise(g * 3.2 + q * 0.32, q * 1.7, 2, 3) + 0.05 * (chance(floor(q * 1.9), 3, 7) - 0.5); return (HOT.find(([k]) => s + n < k) || [0, 'plum'])[1]; };
// a spot of the disc, tipped towards you, back where it stands
const onDisc = (g, q, up = 0) => { const x = cos(g) * q, v = sin(g) * q; return [x, H + up * ct - v * st, v * ct + up * st]; };
// the disc: a lip of white fire inside, thinning into separate threads as it goes out
const disc = { lo: [-OUT, H - 9, -OUT], hi: [OUT, H + 9, OUT], at: (x, y, z) => {
  const Y = y - H, up = Y * ct + z * st, v = z * ct - Y * st, q = hypot(x, v); if (q < 11 || q > OUT || abs(up) > 1.7) return null;
  const g = atan2(v, x), s = (q - 11) / (OUT - 11), turn = g / (2 * PI) + q * 0.036, thread = wrap(q * 0.42 - 0.9 * sin(g * 2 + 1) * 0.3), thick = 1.5 - 1.05 * s + 0.25 * noise(g * 4, q, 1, 1);
  if (abs(up) > max(0.42, thick)) return null;
  if (s > 0.62 && (thread < (s - 0.62) * 1.5 || wrap(turn * 5) < (s - 0.62) * 1.1)) return null;
  if (abs(up) < 0.4 && s > 0.3 && thread > 0.86) return 'dark';
  return heat(s, g, q);
} };
// the far side of the disc, its light bent up over the hole and, thinner, under it: a bow standing square to you, leaning back as it goes out
const bow = { lo: [-15.6, H - 13, -6], hi: [15.6, H + 15.6, 2.5], at: (x, y, z) => {
  const Y = y - H, q = hypot(x, Y), over = Y > 0, wide = over ? 14.9 - 1.8 * abs(x) / 15 : 11.9; if (q < 9.6 || q > wide) return null;
  const s = (q - 9.6) / (wide - 9.6), back = -0.2 - s * s * 4.6; if (abs(z - back) > 0.95 - 0.45 * s) return null;
  const g = atan2(Y, x); if (s > 0.6 && wrap(q * 0.8 + sin(g * 3) * 0.2) < (s - 0.6) * 1.1) return null;
  return heat(0.04 + s * 0.8, g, q * 1.4);
} };
// a jet from a pole: a white core, a sheath with gaps, and two strands wound round it
const jet = way => { const far = way > 0 ? 33 : 34, p = d => [0, H + way * d * ct, way * d * st], e = p(far); return { lo: [-4.6, min(H, e[1]) - 2, min(0, e[2]) - 4.6], hi: [4.6, max(H, e[1]) + 2, max(0, e[2]) + 4.6], at: (x, y, z) => {
  const Y = y - H, d = way * (Y * ct + z * st), v = z * ct - Y * st; if (d < 7 || d > far) return null;
  const q = hypot(x, v), g = atan2(v, x) / (2 * PI), t = (d - 7) / (far - 7), w = 0.75 + 2 * sqrt(t), fade = way > 0 && t > 0.7 ? (t - 0.7) / 0.3 : 0;
  if (q < w * 0.42 * (1 - fade)) return 'whitelight';
  for (const o of [0, 0.5]) { const a = 2 * PI * (o + d * 0.085); if (hypot(x - cos(a) * w * 1.25, v - sin(a) * w * 1.25) < 0.55 - 0.2 * fade) return 'purplelight'; }
  return abs(q - w * 0.8) < 0.3 && wrap(g * 5 + d * 0.13) < 0.42 - fade * 0.4 ? 'bluelight' : null;
} }; };
// the star it is pulling to pieces, and the stream that winds from it into the disc
const STAR = [-16.4, H + 15.5, -9.5];
const stream = () => { const pts = [[STAR[0] + 1.5, STAR[1] - 1.5, STAR[2] + 1, 2.3], [-14.6, H + 10.6, -12.4, 1.7]]; for (let i = 0; i < 5; i++) { const g = -2.45 + i * 0.42; pts.push([...onDisc(g, 20.6 - i * 1.5, 5.4 - i * 1.25), 1.35 - i * 0.16]); } return bend(pts, (x, y, z, t) => wrap(t * 9 + x * 0.3) < 0.3 ? 'whitelight' : t < 0.55 ? 'amberlight' : 'orangelight'); };
const hole = { high: 84, parts: () => [
  // the hole: nothing at all, and the thin bright edge of the light that only just gets by
  ball(0, H, 0, R, R, R, 'dark'), hoop([0, H, 0.6], [0, 0, 1], R + 0.55, 0.42, 0.5, 'whitelight'),
  jet(1), jet(-1), disc, bow, ...stream(),
  ball(...STAR, 4.3, 4.3, 4.3, (x, y, z) => { const n = noise((x - STAR[0]) * 0.8, (y - STAR[1]) * 0.8, z * 0.8, 2); return n > 0.55 ? 'whitelight' : n > -0.35 ? 'amberlight' : 'orangelight'; }),
  // sparks and broken rock on their way in
  ...Array.from({ length: 26 }, (_, i) => { const g = chance(i, 1, 5) * 2 * PI, q = 13 + chance(i, 2, 5) * 9.5, p = onDisc(g, q, (chance(i, 3, 5) - 0.5) * 7), r = 0.35 + 0.55 * chance(i, 4, 5); return ball(...p, r * 1.3, r, r, i % 3 ? 'gray' : ['amberlight', 'orangelight'][i % 2]); }),
  // four claws round it: ribbed arms of iron from the rim of the well, each with a line of light, a gold collar and an emitter at its tip
  ...circle(4, a => { const g = a + PI / 4, c = cos(g), s = sin(g), at = (r, y, w) => [c * r, y, s * r, w], arm = [at(18.4, 12, 3), at(23.4, 20, 2.7), at(25.2, 30, 2.3), at(24.6, 38, 1.8), at(22.4, 44, 1.3)], tip = at(21, 45.6), aim = at(17.8, 47.4);
    const off = (x, z) => abs(z * c - x * s);
    return [ball(tip[0], tip[1], tip[2], 1.5, 1.5, 1.5, 'whitelight'), limb([[...tip.slice(0, 3), 0.7], [...aim.slice(0, 3), 0.2]], 'bluelight'), torus(tip.slice(0, 3), [c, -0.4, s], 2.1, 0.6, 'gold'),
      ...bend(arm, (x, y, z, t) => off(x, z) < 0.5 && hypot(x, z) > 21 - max(0, 18 - y) * 0.6 ? 'glow' : wrap(y / 4.4) < 0.13 ? 'gold' : wrap(y / 4.4) < 0.24 ? 'dark' : abs(off(x, z)) > 1.5 ? 'iron' : 'ink'),
      limb([[c * 14, 13, s * 14, 1.5], [c * 23, 25, s * 23, 1]], (x, y) => wrap(y / 1.6) < 0.3 ? 'dark' : 'gray')]; }),
  // the well the lower jet falls into: a funnel of light between stepped rings, with coils round its rim
  lathe(0, -10, [[9.4, 2.4], [12.4, 4.2], [15.4, 7.6]], (x, y, z, g, d) => d < 2.2 ? 'whitelight' : wrap(g * 3 + d * 0.13) < 0.4 ? 'purplelight' : wrap(g * 3 + d * 0.13) < 0.5 ? 'whitelight' : 'bluelight'),
  torus([0, 15.4, -10], [0, 1, 0], 8.6, 1.3, g => wrap(g * 24) < 0.16 ? 'gold' : wrap(g * 24) < 0.6 ? 'copper' : 'brown'),
  lathe(0, 0, [[9, 23.6], [10.6, 23.6], [10.7, 22.6], [12.4, 22.6], [12.5, 21.2], [13.4, 21.2]], (x, y, z, g, d, r) => hypot(x, z + 10) < 7.4 && y > 9.6 ? null : d > r - 0.8 ? y > 10.9 && y < 12 && wrap(g * 32) < 0.55 ? 'glow' : y > 12.7 ? 'gold' : wrap(g * 32) < 0.12 ? 'dark' : 'ink' : y > 12.9 ? wrap(g * 16) < 0.03 * 20 / max(4, d) || abs(d - 16) < 0.35 ? 'glow' : wrap(d / 4.6) < 0.08 ? 'dark' : 'gray' : 'ink'),
] };

export const GRAND_I = { hole };
