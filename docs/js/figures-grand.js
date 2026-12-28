// The monuments (DETAIL-PLAN.md, section 33): sculptures drawn to stand 10 to 25 blocks across on a stepped base before a building
// (monuments.js). Each as figures.js has them: (x, y, z) from the middle of its foot, 48 across, facing south, y from 9 (the top of its
// base) to 64. At that size a step of the drawing is a third of a unit or less, so they carry far finer lines than a centrepiece.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { seg, chance } from './figures.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, log, PI, sqrt, acos } = Math;
const part = (a, n) => ((a / (2 * PI) * n) % 1 + 1) % 1;                                       // which way round a turn, in n parts: how far through one
const lump = (x, y, z, n) => { const r = hypot(x, y, z) || 1, a = x / r, b = y / r, c = z / r; return sin(3 * a + 2 * b + n) * cos(4 * b - c + 2 * n) + 0.6 * sin(7 * a - 5 * c + n) * cos(6 * b + 3) + 0.35 * sin(13 * b + 11 * a + 9 * c); };
const fine = (x, y, z, n) => sin(x * 0.9 + n) * sin(y * 1.1 + 2 * n) * sin(z * 0.8 + 3 * n) + 0.5 * sin(x * 2.1 + y * 1.3 + n) * sin(z * 2.3 - y * 1.7) + 0.3 * sin(x * 4.3 - z * 3.7) * sin(y * 4.1 + n);
// a ring's own frame: how far a point is off its plane (signed), from its middle in the plane, and round it. n: the ring's axis, u: a line in its plane
const frame = (n, u) => { const w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; return (x, y, z) => { const a = x * u[0] + y * u[1] + z * u[2], b = x * w[0] + y * w[1] + z * w[2]; return [x * n[0] + y * n[1] + z * n[2], hypot(a, b), atan2(b, a)]; }; };
const unit = v => { const l = hypot(...v); return v.map(q => q / l); };
const axes = (a, b) => { const n = [sin(a) * cos(b), cos(a), sin(a) * sin(b)], u = unit([cos(b + PI / 2), 0, sin(b + PI / 2)]); return frame(n, u); };

// ---------------------------------------------------------------- a galaxy in a great dish, tipped towards you in a yoke
const TIP = 0.95, GH = 38;
const galaxy = (x, y, z) => {
  const Y = y - GH, up = Y * cos(TIP) + z * sin(TIP), v = z * cos(TIP) - Y * sin(TIP), q = hypot(x, v), g = atan2(v, x), a = abs(x);
  if (q < 21.6 && up > -5.5 && up < 6) {
    const s = ((4 * (g + 2.3 * log(q + 1.5)) / (2 * PI)) % 1 + 1) % 1, off = abs(s - 0.5) * 2, arm = max(0, 1 - off * (1.55 + q * 0.015)), thick = arm * arm;
    if (q > 19.2) {                                                                       // the rim: a ring of iron with gold studs and a scale of marks
      if (up > 1.4 || up < -3.4) return null;
      const stud = part(g, 12);
      if (abs(stud - 0.5) < 0.085 && q > 19.7 && q < 21.2) return up > 0.8 ? 'gold' : up > -3 ? 'ink' : null;
      if (up > 0.9) return null;
      return q > 21.1 && up > -2 && up < -1.1 ? 'glow' : q < 19.75 ? up > 0.2 ? 'glow' : 'ink' : 'ink';
    }
    const well = q < 5.2 ? -4.6 + q * 0.75 : -0.7, lift = well + (q > 5 ? 1.7 * thick * min(1, (19 - q) / 4) : 0);   // (the arms stand up from the dish, and it sinks to the eye)
    if (up > lift) {
      // stars above it: a few bright ones, thickest over the arms
      const c = [floor(x / 1.5), floor(up / 1.5), floor(v / 1.5)], r = chance(c[0] * 3 + c[1], c[2], c[1]);
      return q > 6 && q < 18.5 && up > 1.2 && up < 4.6 && r > 0.994 - thick * 0.012 && abs(x / 1.5 - c[0] - 0.5) < 0.3 && abs(up / 1.5 - c[1] - 0.5) < 0.3 && abs(v / 1.5 - c[2] - 0.5) < 0.3 ? r > 0.997 ? 'whitelight' : 'amberlight' : null;
    }
    if (up > -2.6 - (q < 6 ? 2.6 : 0) && up > lift - 1.6) {
      if (q < 2.6) return 'dark';
      if (q < 3.4) return 'whitelight';
      if (q < 4.3) return 'amberlight';
      const h = arm + 0.05 * fine(x * 0.5, 1, v * 0.5, 2), r = chance(floor(x * 1.8), floor(v * 1.8), 7);
      if (r > 0.992) return r > 0.996 ? 'whitelight' : 'amberlight';
      if (q < 6.5) return h > 0.35 ? 'whitelight' : 'amberlight';
      return h > 0.74 ? 'whitelight' : h > 0.52 ? 'bluelight' : h > 0.36 ? 'sky' : h > 0.2 ? 'blue' : h > 0.03 ? 'purple' : 'dark';
    }
    // the back of the dish: ribs out from a hub
    if (up < -2.6) return q < 6.2 ? up > -5 ? 'ink' : null : abs(part(g, 16) - 0.5) < 0.09 * (12 / q) && up > -3.6 ? 'ink' : null;
    return abs(q - 12.5) < 0.6 && up < -2 ? 'glow' : 'dark';
  }
  // the yoke: two arms rising in a curve to the pins at its sides, and the block they stand on
  const e = hypot(a - 1, y - GH), on = y < GH + 3.5 && y > 9;
  if (hypot(Y, z) < 2.9 && a > 21.4 && a < 24) return hypot(Y, z) < 1.4 ? 'amberlight' : a > 23.3 ? 'gold' : 'ink';
  if (on && e > 21.7 && e < 23.9 - max(0, Y) * 0.2 && abs(z) < 2.6 - (Y > 0 ? Y * 0.4 : 0) + max(0, 22 - y) * 0.16) return abs(z) < 0.7 && e > 23.2 ? 'glow' : abs(abs(z) - 1.7) < 0.35 && e > 23.2 ? 'gold' : 'ink';
  if (y < 17 && a < 15 - (y - 9) * 0.45 && abs(z) < 7 - (y - 9) * 0.4) return y < 10.4 || y > 15.8 && y < 16.6 ? 'gold' : abs(z) > 6.1 - (y - 9) * 0.4 && y > 11.4 && y < 14.6 && a < 11 && floor(a / 2.2) % 2 === 0 ? 'glow' : 'ink';
  return null;
};

// ---------------------------------------------------------------- a star held in three turning rings
const FH = 37, RINGS = [[22.8, 1.35, 0.12, 2.6], [18.9, 0.62, 2.2, 2.2], [15.4, 1.05, 4.1, 1.8]].map(([R, a, b, w]) => ({ R, w, at: axes(a, b) }));
const LOOPS = [[0.4, 0.7, 2.5], [2.1, -0.3, 2], [3.6, 0.5, 2.8], [5.1, -0.8, 2.1], [1.2, -0.95, 1.7]].map(([g, u, r]) => { const c = sqrt(1 - u * u), d = [cos(g) * c, u, sin(g) * c]; return { d, r, at: axes(acos(max(-1, min(1, cos(g * 3) * 0.9))), g + 1.3) }; });
const forge = (x, y, z) => {
  const Y = y - FH, r = hypot(x, Y, z);
  if (r < 10.6) {
    if (r < 8.6) return 'amberlight';
    const n = fine(x * 0.75, Y * 0.75, z * 0.75, 1) + 0.45 * lump(x, Y, z, 2);
    if (r > 10.1 && n < 0.5) return null;                                                     // (the bright cells stand a little out from its face)
    return n > 0.62 ? 'whitelight' : n > 0.05 ? 'amberlight' : n > -0.5 ? 'orangelight' : 'redlight';
  }
  // arcs of fire standing out from its face
  if (r < 14) for (const { d, r: q, at } of LOOPS) { const p = [x - d[0] * 10.2, Y - d[1] * 10.2, z - d[2] * 10.2]; if (hypot(...p) > q + 1) continue; const [o, m] = at(...p); if (hypot(o, m - q) < 0.55) return m > q ? 'orangelight' : 'amberlight'; }
  for (const [i, { R, w, at }] of RINGS.entries()) {
    if (abs(r - R) > w + 1) continue;
    const [o, q, g] = at(x, Y, z), d = q - R;
    // each hangs in the one outside it from two pins
    if (i && abs(d - 1.9) < 1.3 && abs(o) < 0.9 && abs(sin(g)) * q < 0.9) return 'gold';
    if (abs(d) > 1.05 || abs(o) > w) continue;
    const s = part(g, 24 - i * 4), e = w - abs(o), out = d > 0.35, face = abs(d) > 0.35;
    if (part(g, 6) < 0.05) return 'gold';                                                      // bands across
    if (e < 0.4) return i === 1 ? 'gold' : 'gray';
    if (face && s > 0.16 && s < 0.84 && e > 1) return out ? s > 0.3 && s < 0.7 && abs(o) < 0.6 ? 'glow' : abs(d) > 0.75 ? null : 'ink' : abs(o) < 0.5 ? 'amberlight' : 'ink';   // sunk panels, a lit slot in each
    return 'ink';
  }
  // four claws up from the base, each with a beam into the star
  if (y < 34) {
    const a = abs(x), b = abs(z), h = hypot(x, z), t = (y - 9) / 23, lean = 22.6 - 7 * sin(t * PI * 0.62) + t * 1.6, k = abs(a - b) * 0.7071;
    if (t < 1 && abs(h - lean) < 2.3 - 1.4 * t && k < 2 - 1.1 * t) return k < 0.5 && h < lean && t > 0.12 ? 'glow' : 'ink';
    if (y < 24 && y > 13 && seg(a, y, b, [11.6, 13, 11.6], [5, 28.5, 5])[0] < 0.5) return 'amberlight';
    if (h < 9 && y < 14) { const l = 9 - floor((y - 9) / 1.6) * 1.9; return h < l ? y > 13.2 && h < 3.4 ? 'orangelight' : h > l - 0.8 && floor((y - 9) / 1.6) % 2 ? 'glow' : 'ink' : null; }
  }
  return null;
};

// ---------------------------------------------------------------- a great ring standing on end, with the way through it lit
const RH = 32, OR = 22.6;
const gate = (x, y, z) => {
  const Y = y - RH, q = hypot(x, Y), g = atan2(x, Y), a = abs(z);
  if (q < 17.4) {
    // the light in it: ripples, drawn in towards the middle
    const w = 0.5 + 1.6 * max(0, 1 - q / 7) + 0.35 * sin(q * 1.9), swirl = sin(5 * g + q * 0.75) + 0.5 * sin(3 * g - q * 1.4);
    if (a > w) return null;
    return q < 2.2 ? 'whitelight' : swirl > 0.95 ? 'whitelight' : swirl > 0.1 ? 'bluelight' : swirl > -0.75 ? 'sky' : 'blue';
  }
  if (q < OR + 1.6 && a < 4.2) {
    const s = part(g, 18), k = part(g + PI / 9, 9), kk = abs(k - 0.5) * 2 * PI * q / 9;                  // (nine locks round it, one at the top)
    // the locks: a gold wedge clasping the ring, an amber stone in it
    const wide = 1.5 + (q - 18) * 0.34;
    if (kk < wide && q > 18.6) return kk < wide - 1.15 && a > 2.9 && q > 19.6 && q < 22.8 ? a > 3.7 ? null : 'orangelight' : a < 4 && q < OR + 1.4 ? kk > wide - 0.6 || q > OR + 0.6 ? 'gold' : 'ink' : null;
    if (q > OR || a > 3.2) return null;
    if (q < 18.1) return a < 2.4 ? 'gold' : null;
    if (q < 20.2) { const m = part(g, 54), n = floor((g + PI) / (2 * PI) * 54); if (a > 2.7) return null; return a > 2.1 && abs(m - 0.5) < 0.3 && q > 18.6 && q < 19.8 && chance(n, floor(q * 2.6), floor(m * 5)) > 0.42 ? 'pale' : 'dark'; }   // the inner track, with a mark in each part
    if (q < 20.7) return a > 2.8 ? 'glow' : 'ink';
    return a > 2.6 && (s < 0.05 || s > 0.95) ? null : abs(q - 21.7) < 0.28 && a > 2.8 ? 'dark' : 'gray';
  }
  // what holds it: stepped shoulders on both sides, with lit slots, and steps up through it
  const b = abs(x);
  if (y < 27 && a < 6.6 && b > 8 && q > OR - 0.2) { const t = floor((y - 9) / 4.5), l = 23.6 - t * 1.1; if (b < l && a < 6.4 - t * 0.9) return (y - 9) % 4.5 > 3.9 ? 'gold' : a > 5.6 - t * 0.9 && abs((b % 3.2) - 1.6) < 0.45 && (y - 9) % 4.5 > 1 && (y - 9) % 4.5 < 3.2 ? 'glow' : 'ink'; }
  if (b < 9.4 && y < 14.8) { const t = floor((y - 9) / 1.15); return a < 9.6 - t * 1.25 ? b > 8.4 ? 'gold' : a > 9.6 - t * 1.25 - 0.35 && b < 7.6 ? 'glow' : 'ink' : null; }
  return null;
};

// ---------------------------------------------------------------- a world breaking apart round its burning heart
const WH = 37, WR = 15.6;
const SHARDS = Array.from({ length: 15 }, (_, i) => { const u = 1 - (i + 0.5) * 2 / 15, g = i * 2.39996 + 0.4, c = sqrt(1 - u * u); return { s: [cos(g) * c, u, sin(g) * c], d: 1.6 + 4.4 * chance(i, 3) * (u < -0.6 ? 0.2 : 1) }; });
const CRUMBS = Array.from({ length: 46 }, (_, i) => { const g = i * 2.4, u = (chance(i, 1) - 0.5) * 1.5, q = 15 + 8 * chance(i, 2), c = sqrt(max(0, 1 - u * u)); return [cos(g) * c * q, u * q, sin(g) * c * q, 0.45 + 1.1 * chance(i, 4) ** 2, i % 4 ? 'gray' : 'brown']; });
const world = (x, y, z) => {
  const Y = y - WH, r = hypot(x, Y, z);
  if (r < 6.4) { const n = fine(x, Y, z, 3); return r > 5.9 && n < 0.1 ? null : n > 0.35 ? 'whitelight' : n > -0.35 ? 'amberlight' : 'orangelight'; }
  if (r < WR + 6.4) for (const { s, d } of SHARDS) {
    const a = x - s[0] * d, b = Y - s[1] * d, c = z - s[2] * d, q = hypot(a, b, c);
    if (q > WR + 0.8 || q < 7.2) continue;
    const lean = a * s[0] + b * s[1] + c * s[2]; if (lean + 0.64 < q * 0.55) continue;       // (fine is never over 1.8)
    let mine = true; for (const o of SHARDS) if (o.s !== s && a * o.s[0] + b * o.s[1] + c * o.s[2] > lean + 0.4) { mine = false; break; }
    if (!mine) continue; const own = lean + 0.35 * fine(a, b, c, 5); if (own < q * 0.55) continue;
    for (const o of SHARDS) if (o.s !== s && a * o.s[0] + b * o.s[1] + c * o.s[2] > own - 0.25) { mine = false; break; }
    if (!mine) continue;
    // sea, shore, land and mountains on it, and the layers of rock down through it
    const n = lump(a, b, c, 0.6) + 0.45 * fine(a * 0.7, b * 0.7, c * 0.7, 4), pole = abs(b) / q > 0.86 + 0.05 * n, top = WR - 0.5 + (n > 0.15 ? min(1, (n - 0.15) * 0.9) : 0);
    if (q > top) return null;
    if (q > top - 0.9) return pole ? 'pale' : n < -0.05 ? n < -0.75 ? 'blue' : 'water' : n < 0.12 ? 'sand' : n < 0.62 ? 'moss' : n < 0.95 ? 'green' : 'ash';
    if (q > WR - 2.4) return 'brown';
    const layer = q + 0.5 * fine(a, b, c, 8);
    return q < 8.3 ? 'orangelight' : layer < 9.4 ? 'red' : abs(fine(a * 1.2, b * 1.2, c * 1.2, 9)) < 0.05 && q < 13 ? 'orangelight' : layer < 11.4 ? 'dark' : layer < 12.3 ? 'gray' : 'dark';
  }
  for (const [a, b, c, s, ink] of CRUMBS) if (abs(x - a) < 2 && abs(Y - b) < 2 && abs(z - c) < 2 && abs(x - a) + abs(Y - b) * 1.2 + abs(z - c) < s * 1.5) return ink;
  // the ring it stands in and the three struts of light that hold it up
  const h = hypot(x, z), g = atan2(z, x);
  if (abs(y - 14.5) < 1.5 && abs(h - 18.6) < 2) return abs(y - 14.5) > 1 && abs(h - 18.6) > 1.3 ? null : part(g, 24) < 0.1 ? 'gold' : h > 20 && abs(y - 14.5) < 0.5 ? 'glow' : y > 15.5 && abs(h - 18.6) < 0.5 ? 'glow' : 'ink';
  if (y < 14 && abs(h - 18.6 - (14 - y) * 0.5) < 1.5 && abs(part(g + PI / 6, 6) - 0.5) * h < 1.6) return 'ink';
  if (y < 26 && h < 19) { const k = ((g / (2 * PI) * 3 + 0.25) % 1 + 1) % 1, w = (k - 0.5) * 2 * PI / 3 * h, p = seg(h, y, w, [17.4, 15.4, 0], [7.5, 27, 0]); if (p[0] < 0.42) return 'bluelight'; if (y < 18.4 && abs(h - 17.6) < 1.3 - (y - 15) * 0.2 && abs(w) < 1.2 - (y - 15) * 0.2) return 'gold'; }
  if (h < 7.6 && y < 12.5) return h < 7.6 - floor((y - 9) / 1.2) * 1.7 ? y > 11.6 ? 'amberlight' : 'ink' : null;
  return null;
};

export const GRAND = { galaxy, forge, gate, world };
export const GRAND_OPTIONS = [['galaxy', 'Space: Galaxy'], ['forge', 'Space: Star forge'], ['gate', 'Space: Great gate'], ['world', 'Space: Shattered world']];

// A finer finish on a centrepiece made large: scales, feathers and joints that would be lost at its usual size. Gives the ink back, or another
const SCALED = new Set(['dragon', 'serpent', 'whale']);
export function finish(name, ink, x, y, z) {
  if (name === 'dragon' && (ink === 'dark' || ink === 'gray') || SCALED.has(name) && ink === 'moss') {
    const row = floor((y * 0.8 + z * 0.6) / 0.95), u = (abs(x) * 0.9 + (y * 0.6 - z * 0.8) * 0.7) / 1.15 + (row & 1) * 0.5, a = abs(((u % 1) + 1) % 1 - 0.5), b = ((y * 0.8 + z * 0.6) / 0.95 % 1 + 1) % 1;
    return b < 0.2 + a * 0.5 && b > a * 0.5 - 0.02 ? ink === 'gray' ? 'ash' : 'gray' : ink;
  }
  return ink;
}
