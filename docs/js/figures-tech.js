// Centrepieces: technology. Machines are bare metal, with the room's colours in their lines and trim (figures.js has the shapes and how a figure is given). Plain JavaScript, no browser APIs.
import { box, plinth, seg, tube, turned, chance } from './figures.js';

const { abs, hypot, max, min, sin, cos, floor, sqrt, atan2, PI } = Math;
// a point of light on a server: green mostly, some in the room's colour, now and then amber or red
const LED = ['greenlight', 'greenlight', 'glow', 'amberlight', 'greenlight', 'glow', 'redlight', 'greenlight'];

export const TECH = {
  // four cabinets back to back on a low floor, their cables going up into a tray
  racks(x, y, z) {
    const a = abs(x), b = abs(z);
    if (y < 3) return a < 19 && b < 18 ? y > 1 && (a > 18 || b > 17) ? 'line' : 'body' : null;
    if (y < 46) {
      if (a < 1 || a > 16 || b < 1.5 || b > 15) return null;
      const u = a - 1, d = 15 - b, v = y - 4, row = floor(v / 5), h = v - 5 * row;
      if (y < 4 || y > 45 || u < 1 || u > 14) return d < 6 && d > 5 && y > 8 && y < 41 && u > 14 ? 'glow' : 'dark';
      if (d > 1.5) return 'dark';
      // a server five high: a gap, then a front with lights, a slot or drives
      const side = (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0), kind = floor(chance(row, side) * 4);
      if (h < 1) return null;
      if (d < 1 && h > 2 && h < 4) {
        if (u > 2 && u < 4) return LED[floor(chance(row, side, 1) * 8)];
        if (u > 5 && u < 6 && kind) return LED[floor(chance(row, side, 2) * 8)];
        if (kind === 1 && u > 8 && u < 13) return 'line';
        if (kind > 1 && u > 7 && u < 13 && floor(u) % 2) return 'dark';
      }
      return kind === 3 ? 'iron' : 'gray';
    }
    // the cables: up out of each cabinet and over into the tray between them
    for (const [q, c] of [[5, 'bar'], [8.5, 'accent'], [12, 'dark']]) if (abs(a - q) < 1.2) { const r = hypot(b - 5.5, y - 46); if (r > 3.6 && r < 6 && y < 52) return c; }
    return a < 16 && b < 2.6 && y > 46 && y < 51 ? y < 47.5 || b > 1.6 ? 'dark' : null : null;
  },
  // a globe of light over a projector
  globe(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const q = hypot(x, z), r = hypot(x, y - 40, z);
    if (y < 17) return q < 12 - (y - 9) * 0.6 ? y > 15 ? q < 6 ? 'glow' : 'ink' : y > 11 && y < 13 ? 'line' : 'ink' : null;
    if (r < 15 && r > 13.4) {
      const [u, w] = turned(x, z, turn), lon = atan2(w, u), lat = (y - 40) / 14.5;
      if (sin(2 * lon + 1) * cos(3 * lat) + 0.7 * sin(3 * lon - 5 * lat) + 0.4 * cos(5 * lon + 7 * lat) > 0.45 && abs(lat) < 0.86) return 'line';
      if (r < 14.4 && (abs(y - 40) < 0.7 || abs(abs(y - 40) - 9) < 0.7 || min(abs(u), abs(w)) < 0.7)) return 'glow';
      return null;
    }
    // four thin rays up to it, and a ring round its middle
    if (abs(r - 18.5) < 0.8 && abs(y - 40) < 1.1) return floor((atan2(z, x) + PI) * 8 / PI) % 4 ? 'ink' : 'glow';
    return y < 28 && min(abs(x), abs(z)) < 0.6 && abs(max(abs(x), abs(z)) - 4 - (y - 17) * 0.5) < 0.8 ? 'glow' : null;
  },
  // a glowing core behind four panes, held by three heavy rings
  reactor(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    const q = hypot(x, z), o = max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071);
    if (y > 54) return y < 58 && o < 13 - (y - 54) ? 'gray' : y >= 58 && y < 62 && q < 4 ? y > 60 ? 'glow' : 'iron' : null;
    for (const h of [11.5, 31.5, 51.5]) if (abs(y - h) < 2.6 && o < 13 && q > 7) return abs(y - h) < 0.6 && o > 12 ? 'line' : o > 11.6 && abs(abs(x) - abs(z)) < 1.4 ? 'accent' : 'gray';
    for (const [u, w] of [[abs(x), abs(z)]]) if (hypot(u - 9, w - 9) < 2) return y % 10 < 1.5 ? 'dark' : 'iron';
    if (max(abs(x), abs(z)) > 8 && max(abs(x), abs(z)) < 9 && min(abs(x), abs(z)) < 8) return 'glass';
    if (q < 3.4) return floor(y) % 5 < 2 ? 'glow' : 'line';
    return q < 5 && floor(y - 9) % 7 < 1.5 ? 'pale' : null;
  },
  // a ring of coils cut open at the front, with the plasma showing
  plasma(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    // (its shell in steps of 2, to keep the number of tiles down)
    const two = v => floor(v / 2) * 2 + 1, i = tube(x, y, z, 29, 15.5), o = tube(two(x), two(y), two(z), 29, 15.5), q = hypot(x, z), a = abs(atan2(x, z));
    if (i < 2.6 && a < 0.8) { const n = floor(atan2(x, z) * 9 + atan2(y - 29, q - 15.5) * 1.3 + 40) % 4; return n > 1 ? 'glow' : n ? 'line' : 'whitelight'; }
    if (o < 8.4 && q > 7) for (const g of [0.785, 1.571, 2.356, 3.1416]) { const u = abs(two(x)), w = two(z); if (u * sin(g) + w * cos(g) > 0 && abs(u * cos(g) - w * sin(g)) < 2.2) return 'accent'; }
    if (o < 7) { return a < 0.7 ? null : 'gray'; }
    if (q < 5 && y < 48) return y > 46 || abs(y - 29) < 9 && floor(y) % 3 === 0 && q > 4 ? 'glow' : 'gray';
    if (q < 8 && (abs(y - 14) < 1.5 || abs(y - 44) < 1.5)) return 'gray';
    return y < 24 && hypot(abs(x) - 11, abs(z) - 11) < 2 ? 'dark' : null;
  },
  // an industrial arm bent over the part it works on
  arm(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    const a = abs(x), Z = z + 7, joint = (h, w, r) => hypot(y - h, Z - w) < r && a < 4.5 ? a > 3.4 ? 'dark' : hypot(y - h, Z - w) < r - 2 ? 'line' : 'gray' : null;
    if (y < 14 && hypot(x, Z) < 9.5) return y > 12 && hypot(x, Z) > 8 ? null : y > 11 && y < 12 ? 'line' : 'dark';
    if (a < 4.8 && a > 2.6 && y < 22 && abs(Z) < 5.5 - (y - 14) * 0.25) return 'yellow';
    const j = joint(20, 0, 4) || joint(42, -5, 3.8) || joint(47, 17, 3.2);
    if (j) return j;
    if (seg(0, y, Z, [0, 20, 0], [0, 42, -5])[0] < 3 && a < 2.8) return a < 1 && abs(y - 31) < 8 ? 'dark' : 'yellow';
    if (seg(0, y, Z, [0, 42, -5], [0, 47, 17])[0] < 2.6 && a < 2.4) return a < 0.8 && Z > 0 && Z < 12 ? 'dark' : 'yellow';
    // the hand, and the part
    if (hypot(x, Z - 18) < 2 && y > 34 && y < 45) return y < 38 ? 'dark' : 'iron';
    if (y > 27 && y < 35 && abs(Z - 18) < 1.6 && a > 2.6 && a < 4.2 || y > 33 && y < 35 && abs(Z - 18) < 2 && a < 4.2) return 'iron';
    if (box(x, y, Z, -2.6, 2.6, 25, 30.5, 15.4, 20.6)) return abs(y - 27.8) < 0.8 ? 'glow' : 'accent';
    return y < 13 && a < 7 && abs(Z - 18) < 6 ? y > 12 && (a > 6 || abs(Z - 18) > 5) ? 'glow' : 'gray' : null;
  },
  // a coil with a ring on top, throwing sparks
  tesla(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    const q = hypot(x, z);
    if (y < 17) { const w = 14 - (y - 9) * 0.55; return q < w && q > w - 2 ? floor(y) % 2 ? 'copper' : 'dark' : q < 7 && y < 12 ? 'gray' : q < 5 ? 'gray' : null; }
    if (tube(x, y, z, 51, 8) < 3.6) return tube(x, y, z, 51, 8) > 2.8 && abs(y - 51) < 0.6 ? 'line' : 'iron';
    if (hypot(x, y - 57, z) < 3.4) return y > 58 ? 'whitelight' : 'line';
    if (q < 7 && abs(y - 51) < 1) return 'iron';
    if (y < 48 && q < 4.6) return y < 20 || y > 45 ? 'gray' : floor(y) % 2 ? 'copper' : 'gold';
    if (y >= 48 && y < 54 && q < 2.4) return 'gray';
    // three sparks, each a crooked line from the ring to the plinth
    for (const [w, k] of [[0.4, 1], [2.6, 2], [4.5, 3]]) {
      let p = [cos(w) * 11, 50, sin(w) * 11];
      for (let i = 1; i < 6; i++) { const r = 11 + 7 * sin(i * 0.62) + 2.4 * (chance(k, i) - 0.5), t = w + 0.34 * (chance(k, i, 5) - 0.5), n = [cos(t) * r, 50 - i * (4 + 2.6 * chance(k, 9)), sin(t) * r]; if (seg(x, y, z, p, n)[0] < 0.75) return i > 4 ? 'whitelight' : 'glow'; p = n; }
    }
    return null;
  },
  // a dish on a mast, looking up and ahead
  dish(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    // (t along where it looks, w across)
    const c = 0.64, d = 0.77, t = (y - 33) * c + (z + 3) * d, w = (y - 33) * d - (z + 3) * c, r = hypot(x, w), bowl = r * r / 34;
    if (r < 19.5 && t > bowl - 1 && t < bowl + 0.9) return r > 18.2 ? 'gray' : t < bowl - 0.2 ? 'iron' : abs(r - 11) < 0.6 ? 'accent' : 'pale';
    if (r < 13 && t < bowl && t > bowl - 3 && min(abs(x), abs(w)) < 1) return 'gray';
    if (r < 2.4 && t > 14 && t < 19) return t > 17.6 ? 'redlight' : t < 15.5 ? 'glow' : 'pale';
    for (const g of [0.52, 2.62, 4.71]) { const u = cos(g) * 15, v = sin(g) * 15; if (seg(x, w, t, [u, v, 6.6], [0, 0, 18])[0] < 0.8) return 'gray'; }
    if (hypot(x, y - 31, z + 4.5) < 4) return 'gray';
    if (y < 31 && hypot(x, z + 4.5) < 2.6) return abs(y - 22) < 1 ? 'line' : 'iron';
    for (const g of [1.571, 3.665, 5.76]) if (seg(x, y, z, [cos(g) * 12, 9, sin(g) * 12 - 4.5], [0, 23, -4.5])[0] < 1.1) return 'gray';
    return box(abs(x), y, z, 0, 4, 9, 15, 11, 16) ? y > 13.5 && z > 12 ? 'glow' : 'gray' : null;
  },
  // a rocket on its pad beside the tower that holds it
  rocket(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    const X = x - 3, q = hypot(X, z), w = y < 20 ? 5.2 + (y - 14) * 0.1 : y < 44 ? 5.8 : 5.8 * sqrt(max(0, 1 - ((y - 44) / 18.5) ** 2));
    if (y > 11 && y < 15 && q < 4.4 - (y - 11) * 0.35) return y < 12 ? 'orangelight' : 'dark';
    if (y > 14 && q < w) {
      if (z > 0 && hypot(X, y - 41) < 2.6) return hypot(X, y - 41) < 1.6 ? 'glow' : 'gray';
      return y > 50 || abs(y - 24) < 1.5 || abs(y - 33) < 0.8 ? 'accent' : y < 17 ? 'dark' : 'pale';
    }
    // four fins, on the slant between front and side
    const f = min(abs(X), abs(z)), g = max(abs(X), abs(z));
    if (f < 0.9 && g < 11.5 && y > 10 && y < 27 && g < 5 + (28 - y) * 0.62 && y > 10 + (11 - g) * 0.7) return 'accent';
    // the tower: four posts, braces and two arms
    const u = x + 14, a = abs(u), b = abs(z);
    if (y < 50 && a < 3.6 && b < 3.6) {
      if (a > 2.3 && b > 2.3) return 'gray';
      const h = (y - 9) % 8;
      if (h < 1.2) return 'gray';
      if ((a > 2.6 || b > 2.6) && abs((a > 2.6 ? z : u) * 1.6 + 4 - h) < 0.9) return 'gray';
    }
    if (y >= 50 && y < 53 && a < 1 && b < 1) return y > 51 ? 'redlight' : 'gray';
    return b < 1 && x > -11 && x < -2 && (abs(y - 27) < 1 || abs(y - 45) < 1) ? 'iron' : null;
  },
  // a crystal of energy hanging between two sets of claws
  energy(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    const a = abs(x), b = abs(z), h = abs(y - 34), s = max(a, b, (a + b) * 0.7071);
    if (s < 6.6 - max(0, h - 5) * 0.62) return a < 1 && b < 6 || b < 1 ? 'whitelight' : (x > 0) === (z > 0) ? 'line' : 'accent';
    // the claws, four below and four above
    for (const v of [y, 68 - y]) if (v > 9 && v < 26) {
      const m = max(a, b), l = min(a, b);
      if (v < 13 && s < 8) return v > 11 ? s > 6.6 ? 'glow' : 'line' : 'gray';
      if (l < 1.7 - (v - 13) * 0.05 && abs(m - 9.5 + (v - 17) * (v - 17) * 0.05) < 1.8 - (v - 13) * 0.06) return v > 23 ? 'gold' : 'iron';
    }
    // the frame that carries the upper ones
    if (y > 55 && y < 59 && b < 3 && a < 20) return abs(y - 57) < 0.6 && b > 2 ? 'line' : 'gray';
    return a > 17 && a < 20 && b < 3 && y < 57 ? b > 2 && abs(a - 18.5) < 0.8 && abs(y - 33) < 18 ? 'glow' : 'gray' : null;
  },
  // a quantum computer: gold plates hanging one under another, narrower and narrower
  quantum(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    const a = abs(x), b = abs(z), q = hypot(x, z);
    if (a > 15.5 && a < 18 && b > 15.5 && b < 18) return y < 60 ? 'gray' : null;
    if (y > 57 && y < 61) { const m = max(a, b); return m < 18 && (m > 14 || min(a, b) < 1.8 || q < 5) ? m > 16.8 && abs(y - 59) < 0.7 ? 'line' : 'gray' : null; }
    const plates = [[52, 14], [44, 12], [36, 10], [29, 8], [23, 6]];
    for (const [h, r] of plates) if (abs(y - h) < 1 && q < r) return q > r - 1.2 ? 'copper' : 'gold';
    if (y < 57 && y > 23) {
      const i = plates.findIndex(([h]) => y > h), r = plates[max(0, i)][1] - (y > 52 ? 2 : 0.5), n = 8, t = atan2(z, x) * n / (2 * PI), w = (t - floor(t) - 0.5) * 2 * PI / n;
      // rods round the edge of each step, and coiled lines inside them
      if (abs(q - r + 2) < 0.8 && abs(w) * q < 0.8) return 'gold';
      if (i > 0 && abs(q - r * 0.5) < 0.7 && abs(((t + y * 0.16) % 2 + 2) % 2 - 1) < 0.24) return 'copper';
      if (q < 1.4) return 'iron';
    }
    if (y > 12 && y < 22 && q < 4) return y > 20.5 || y < 13.5 ? 'copper' : abs(y - 17) < 1.4 ? 'glow' : 'iron';
    return null;
  },
};
