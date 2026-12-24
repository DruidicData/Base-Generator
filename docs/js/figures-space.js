// Centrepieces: space (figures.js has the shapes and how a figure is given). Worlds have their own colours; their stands and trim take the room's. Plain JavaScript, no browser APIs.
import { plinth, seg, tilted, tube, turned, chance } from './figures.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, asin, PI } = Math;
// a cradle under a ball of radius r at height h: a short column, and a ring it lies in
const cradle = (x, y, z, h, r) => {
  const q = hypot(x, z), low = h - r * 0.86, w = r * 0.51 + 1.4;
  if (y < low - 3) return q < (y < 11 ? 7 : y < 13 ? 5 : 2.6) ? y >= 11 && y < 12 ? 'line' : 'ink' : null;
  return y < low + 1 && q < w && q > w - 3 - max(0, low - 1 - y) * 3 ? y > low ? 'line' : 'ink' : null;
};
// points spread evenly over a ball
export const spread = (n, k) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + 0.9 * (chance(i, k) - 0.5), r = Math.sqrt(1 - y * y); return [cos(a) * r, y, sin(a) * r]; });
const CRACKS = spread(26, 3), CRATERS = spread(24, 8).map((p, i) => [...p, 0.13 + 0.27 * chance(i, 4) ** 2]);
const land = (u, y, w, r) => { const lon = atan2(w, u), lat = y / r; return sin(2 * lon + 0.4) * cos(2.4 * lat) + 0.8 * sin(3 * lon - 4 * lat + 1) + 0.45 * cos(5 * lon + 6 * lat) + 0.25 * sin(9 * lon - 8 * lat); };

export const SPACE = {
  // a world of cloud in bands, with a great storm and a small moon
  giant(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const h = 40, r = hypot(x, y - h, z);
    if (r < 20) {
      if (r < 17.8) return 'sand';
      const [u, w] = turned(x, z, turn), a = 0.22, v = (y - h) * cos(a) + u * sin(a), lon = atan2(w, u * cos(a) - (y - h) * sin(a));
      const s = hypot((lon - 1.3) * 11, (v + 5.5) * 1.3);
      if (s < 5.6) return s < 1.6 ? 'orange' : s < 4 ? 'red' : 'pale';
      const b = floor((v + 0.8 * sin(4 * lon) + 0.4 * sin(9 * lon + v) + 20) / 2.6);
      return ['brown', 'orange', 'brown', 'sand', 'brown', 'pale', 'orange', 'sand', 'pale', 'sand', 'orange', 'pale', 'brown', 'sand', 'orange', 'brown'][max(0, b) % 16];
    }
    const [u, w] = turned(x, z, turn); if (hypot(u - 17, y - 57, w - 9) < 2.7) return 'pale';
    if (seg(u, y, w, [10, 50, 5], [17, 57, 9])[0] < 0.7) return 'iron';
    return cradle(x, y, z, h, 20);
  },
  // a grey moon full of craters, with a lander and a flag on top
  moon(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const h = 34, R = 18, [u, w] = turned(x, z, turn), r = hypot(x, y - h, z);
    if (r < R) {
      const v = y - h;
      if (r > R - 2.6) for (const [a, b, c, s] of CRATERS) {
        if (b > 0.93) continue;
        const d = hypot(u / r - a, v / r - b, w / r - c);
        if (d < s) return r > R - 1.6 ? null : 'gray';
        if (d < s + 0.07) return 'pale';
      }
      return 'ash';
    }
    // the lander: four legs, a gold foot, a cabin with a lit window
    if (y >= 51) {
      const X = u + 1.5, Z = w, a = abs(X), b = abs(Z), t = y - 51;
      if (t < 5 && abs(max(a, b) - 4.4 + t * 0.35) < 0.7 && min(a, b) < 0.8) return 'iron';
      if (t >= 2 && t < 5 && a < 2.6 && b < 2.6) return 'gold';
      if (t >= 5 && t < 9 && hypot(X, Z) < 2.4) return Z > 1.2 && t > 6 && t < 8 && a < 1 ? 'amberlight' : 'pale';
      if (t >= 9 && t < 10.5 && a < 0.6 && b < 0.6) return 'redlight';
      if (hypot(u - 6.5, w - 2) < 0.6 && y < 60) return 'iron';
      if (abs(w - 2) < 0.6 && u > 6.9 && u < 11 && y > 56 && y < 60) return y > 57 && y < 59 ? 'pale' : 'accent';
    }
    return cradle(x, y, z, h, R);
  },
  // a world with seas, ice and clouds; its night side has the lights of towns
  earth(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const h = 40, R = 19, r = hypot(x, y - h, z), [u, w] = turned(x, z, turn), Y = y - h;
    if (r < R + 1.2) {
      const lon = atan2(w, u), lat = Y / R, night = u * 0.8 - w * 0.6 < -4;
      if (r >= R) return abs(lat) < 0.75 && sin(2 * lon + 5 * lat + 2) + 0.7 * sin(5 * lon - 7 * lat) + 0.3 * sin(11 * lon + 4 * lat) > 1.15 ? night ? 'ash' : 'pale' : null;
      if (r < R - 2.5) return 'blue';
      if (abs(Y) > 16 + sin(3 * lon) * 0.7) return 'pale';
      const g = land(u, Y, w, R);
      if (g > 0.42) return night ? r > R - 1.5 && chance(floor(u / 1.5), floor(Y / 1.5), floor(w / 1.5)) > 0.84 ? 'amberlight' : 'green' : g > 1.25 ? 'sand' : 'moss';
      return night ? 'blue' : 'sky';
    }
    return cradle(x, y, z, h, R);
  },
  // a burnt crust with fire in its cracks, and a piece broken out so its core shows
  lava(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const h = 40, R = 20, r = hypot(x, y - h, z), [u, w] = turned(x, z, turn), Y = y - h;
    // (the piece that is missing, at the front, and bits of it still hanging there)
    const cut = Y > -3 && u > -2 && w > 0;
    if (r < R) {
      if (r < 9) return Y > 3 || u + w > 9 ? 'amberlight' : 'orangelight';
      if (cut) { for (const [a, b, c, s] of [[10.5, 7, 10.5, 2.6], [6, 13, 7, 1.9], [14, 1.5, 7, 1.8], [5, 4, 14.5, 1.4]]) if (abs(u - a) + abs(Y - b) + abs(w - c) < s * 1.6) return 'dark'; return null; }
      // (its layers only where they can be seen)
      const deep = Y > -5 && u > -4 && w > -2;
      if (r < 16.5) return !deep ? 'dark' : r < 12.5 ? 'orange' : 'red';
      let p = 9, q = 9;
      for (const [a, b, c] of CRACKS) { const d = hypot(u / r - a, Y / r - b, w / r - c); if (d < p) { q = p; p = d; } else if (d < q) q = d; }
      if (q - p < 0.07) return r > R - 1 ? null : 'orangelight';
      return 'dark';
    }
    return cradle(x, y, z, h, R);
  },
  // two worlds going round each other, one drawing a stream of light from the other
  twins(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const [u, w] = turned(x, z, turn), h = 37;
    const A = [-9, h + 4, -2], B = [12.5, h - 4.5, 3], a = hypot(u - A[0], y - A[1], w - A[2]), b = hypot(u - B[0], y - B[1], w - B[2]);
    if (a < 11) { const v = y - A[1] + (u - A[0]) * 0.35; return a < 8.5 ? 'accent' : abs(v) > 9.6 ? 'pale' : abs(v - 3) < 1 || abs(v + 4) < 1.5 ? 'bar' : 'accent'; }
    if (b < 6.5) { const v = y - B[1] - (u - B[0]) * 0.3; return b < 4.5 ? 'orange' : v > 4.4 ? 'pale' : abs(v) < 1 ? 'sand' : 'orange'; }
    // the stream: off the small one, up over the large one and down behind it, thinner and closer all the way
    for (let i = 0, p = null; i < 15; i++) { const t = i / 14, g = 0.1 + 4.4 * t, e = 21 - 9 * Math.sqrt(t), n = [A[0] + cos(g) * e, A[1] - 6 * (1 - t) ** 2 + sin(g) * e * 0.34, A[2] + 4 * (1 - t) - sin(g) * e * 0.94]; if (p && seg(u, y, w, p, n)[0] < 1.7 - t * 0.9) return i % 4 ? 'glow' : 'whitelight'; p = n; }
    // an arm to each from the column
    if (seg(u, y, w, [0, 20, 0], [A[0], A[1] - 9, A[2]])[0] < 1.4 || seg(u, y, w, [0, 20, 0], [B[0], B[1] - 5, B[2]])[0] < 1.2) return 'ink';
    const q = hypot(x, z); return y < 22 && q < (y < 11 ? 7 : y < 13 ? 5 : y > 18 ? 3.2 : 2.4) ? y >= 11 && y < 12 ? 'line' : 'ink' : null;
  },
  // a hole in the light: a black ball, the disc of fire round it, and the far side of that disc bent up over it
  hole(x, y, z) {
    if (y < 9) return plinth(x, y, z);
    const h = 37, r = hypot(x, y - h, z), [d, q] = tilted(x, y, z, h, 0.2, 1.571);
    if (r < 8.6) return 'dark';
    if (d < 0.9 && q > 10.4 && q < 23) {
      // (streaks that wind outwards, the disc thinner towards its edge)
      const s = ((atan2(z, x) + q * 0.16) * 5 / PI % 2 + 2) % 2;
      if (q > 19 && s < 1 || q > 21 && s < 1.5) return null;
      return q < 12.4 ? 'whitelight' : q < 15.5 ? 'amberlight' : q < 19 ? s < 0.5 ? 'amberlight' : 'orangelight' : 'orangelight';
    }
    const o = hypot(x, y - h); if (abs(z) < 0.9 && o > 10.2 && o < 13) return o < 11.4 ? 'whitelight' : 'amberlight';
    // three claws hold it from below
    for (const g of [0.524, 2.618, 4.712]) { const p = [cos(g), sin(g)]; if (seg(x, y, z, [p[0] * 15, 9, p[1] * 15], [p[0] * 10.5, 22, p[1] * 10.5])[0] < 1.6 || seg(x, y, z, [p[0] * 10.5, 22, p[1] * 10.5], [p[0] * 4.6, 29.5, p[1] * 4.6])[0] < 1.3) return y > 20.5 && y < 23 ? 'line' : 'ink'; }
    return y < 12 && hypot(x, z) < 8 ? y > 11 ? 'glow' : 'ink' : null;
  },
  // a spiral of stars, tipped to show its face
  galaxy(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const h = 39, a = 0.72, up = (y - h) * cos(a) + z * sin(a), W = z * cos(a) - (y - h) * sin(a), q = hypot(x, W), r = hypot(x, up * 1.35, W);
    if (r < 5.4) return abs(up) < 1.6 ? 'amberlight' : 'whitelight';
    if (q < 23) {
      const t = atan2(W, x) + turn * PI / 8, s = ((t - 2.6 * Math.log(q)) / PI % 1 + 1) % 1, m = abs(s - 0.5) * 2, thick = 1.7 - q * 0.045;
      // (two arms, bright along the middle; stars stand a little above and below them)
      if (abs(up) < thick && m < 0.5 - q * 0.004) return m < 0.14 ? chance(floor(x / 2), floor(W / 2)) > 0.55 ? 'whitelight' : 'bluelight' : m < 0.32 ? 'sky' : q > 15 ? 'purple' : 'blue';
      if (abs(up) < 2.6 && q > 7 && m < 0.6 && chance(floor(x / 1.5), floor(W / 1.5), floor(up / 1.5)) > 0.965) return 'whitelight';
      if (abs(up) < 0.7 && q < 9) return 'purple';
    }
    const c = hypot(x, z); return y < 34 && c < (y < 11 ? 7 : y < 13 ? 5 : y < 30 ? 1.8 : 3) ? y >= 11 && y < 12 ? 'line' : 'ink' : null;
  },
  // rings of brass round a small world, as sky watchers used
  armillary(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const h = 40, r = hypot(x, y - h, z), [u, w] = turned(x, z, turn), Y = y - h;
    if (r < 5) return land(u * 3, Y * 3, w * 3, 15) > 0.3 ? 'moss' : 'sky';
    // the axis, tipped, with a point at each end
    const n = [sin(0.41), cos(0.41)], along = u * n[0] + Y * n[1], off = hypot(u - along * n[0], Y - along * n[1], w);
    if (off < 0.8 && abs(along) < 21) return 'iron';
    if (off < 1.8 && abs(along) > 18.6 && abs(along) < 21.4) return 'copper';
    // the ring of the sky's equator, the band of the zodiac with its marks, and two rings through the poles
    const q = Math.sqrt(max(0, r * r - along * along));
    if (abs(along) < 1 && q > 15.6 && q < 17.4) return 'gold';
    const [d, p, s] = tilted(u, y, w, h, 0.02, 0); if (d < 2 && p > 13 && p < 14.6) return abs(s) < 1 && floor((atan2(w, u) + PI) * 12 / PI) % 2 ? 'glow' : 'copper';
    if (r > 15.6 && r < 17.4 && (abs(w) < 0.9 || abs(u * n[1] - Y * n[0]) < 0.9)) return 'gold';
    // the wide level ring it hangs in, on four curved legs
    if (abs(Y) < 1.1 && hypot(x, z) > 18.6 && hypot(x, z) < 22) return y > h && hypot(x, z) > 20 && floor((atan2(z, x) + PI) * 18 / PI) % 3 === 0 ? 'dark' : 'wood';
    if (Y < 0) { const m = max(abs(x), abs(z)), l = min(abs(x), abs(z)); if (l < 1.3 && abs(m - 20 + ((y - h) / 31) ** 2 * 15) < 1.5) return 'wood'; }
    return y < 13 && hypot(x, z) < 6 ? y > 12 ? 'gold' : 'wood' : null;
  },
  // a wheel turning about its mast, with a dish, wings of solar cells and lit windows
  station(x, y, z, turn = 0) {
    if (y < 9) return plinth(x, y, z);
    const a = 0.26, h = 40, [u, w] = turned(x, z, turn), up = (y - h) * cos(a) + w * sin(a), W = w * cos(a) - (y - h) * sin(a), q = hypot(u, W), t = atan2(W, u);
    const o = hypot(q - 16.5, up * 0.9);
    if (o < 2.9) return abs(up) < 0.8 && q > 18 ? floor((t + PI) * 20 / PI) % 4 ? 'amberlight' : 'gray' : abs(up) > 1.9 ? 'accent' : floor((t + PI) * 4 / PI + 0.06) !== floor((t + PI) * 4 / PI) && o > 2 ? 'gray' : 'pale';
    // the hub, four spokes, and the mast through it
    if (q < 4.6 && abs(up) < 3) return abs(up) < 0.8 && q > 3.8 ? 'glow' : 'pale';
    if (q < 15 && abs(up) < 1 && min(abs(u), abs(W)) < 1.1) return 'iron';
    if (q < 1.7 && up > 0 && up < 14 || q < 2.6 && up < 0 && up > -13) return floor(up) % 5 === 0 ? 'gray' : 'pale';
    if (up > 10 && up < 15 && q < 5.5 && abs(up - 10.6 - q * q / 11) < 0.8) return 'iron';
    if (q < 0.8 && up >= 14 && up < 16.5) return up > 15.4 ? 'redlight' : 'iron';
    // (the wings: blue cells in an iron grid)
    if (abs(up + 9.5) < 0.6 && abs(W) < 5 && abs(u) > 3.4 && abs(u) < 17) return abs(W) > 4 || abs(W) < 0.6 || floor(abs(u) - 3.4) % 4 === 0 ? 'iron' : 'blue';
    if (abs(up + 9.5) < 0.9 && abs(W) < 0.9 && abs(u) < 4) return 'iron';
    const c = hypot(x, z); return y < 30 && c < (y < 11 ? 7 : y < 13 ? 5 : 1.6) ? y >= 11 && y < 12 ? 'line' : 'ink' : null;
  },
};
