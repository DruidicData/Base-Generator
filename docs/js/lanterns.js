// Lanterns in LittleTiles, on the walls and hung from the ceiling (DETAIL-PLAN.md section 36): about five of each for every kind of theme.
// Each gives the ink at a sixteenth of a block (standing.js, inks), or null; 'light' is the light in the theme's colour. All are the same
// from left to right, so mirrored corridors match. finelights.js says where they go. Plain JavaScript, no browser APIs: the in-game mod runs it too.
const { abs, max, min, hypot, floor, atan2, PI } = Math;

// a five-armed star: how far its edge is in the direction of (a, y), for arms R long that start r from the middle
const star = (a, y, R, r) => { const t = abs(((atan2(a, y) / (2 * PI) * 5 + 5.5) % 1) - 0.5) * 2; return r + (R - r) * (1 - t) ** 1.4; };
// a flame w wide at its foot, k of the way up (0 to 1): bright in the middle as you look at it, a across and q off its middle line
const flame = (a, q, k, w) => k < 0 || q > w * (1 - k * k * 0.9) + 0.2 ? null : a < w * 0.62 * (1 - k * 1.3) ? 'light' : 'orangelight';

// ---------------------------------------------------------------- on a wall
// a: across from the middle (0.5 to 7.5), y up (0 to 15), D: off the wall (0.5 to 8)
const back = (a, y, D, w, y0, y1, k = 'body') => D < 1 && a < w && y >= y0 && y <= y1 ? k : null;
const WALLS = {
  // ---- factories
  bracket(a, y, D) {                                   // a caged lamp under a copper shade, on an iron arm
    const q = hypot(a, D - 4.5);
    if (y > 13) return a < 1 && D < 5.5 ? 'dark' : back(a, y, D, 2, 10, 15, 'dark');
    if (y > 10) return q < [4, 3, 1.4][y - 11] ? 'copper' : back(a, y, D, 2, 10, 15, 'dark') || (a < 1 && D < 3 - (13 - y) ? 'dark' : null);
    if (y === 10 && a < 2 && D < 1) return 'dark';
    if (y > 3) return q < 2.2 ? 'light' : q < 3.7 && q > 2.4 && (q > 2.9 && abs(a - abs(D - 4.5)) < 0.6 || y === 6) ? 'dark' : null;
    return y === 3 && q < 2.4 ? 'dark' : null;
  },
  bulkhead(a, y, D) {                                  // an oval lamp flat on the wall, behind two bars
    const e = hypot(a / 5.4, (y - 7.5) / 6.8);
    if (D < 1) return e < 1.06 ? 'gray' : null;
    if (D < 3) return e < 1 ? e > 0.76 ? 'iron' : 'light' : null;
    if (D < 4) return e < 0.62 ? 'light' : e < 1 && (e > 0.76 || a < 1 || abs(y - 7.5) < 1) ? 'iron' : null;
    return D < 5 && e < 0.86 && (a < 1 || abs(y - 7.5) < 1) ? 'iron' : null;
  },
  tube(a, y, D) {                                      // a tube in a wire guard, on a pale back
    const q = hypot(a, D - 3);
    if (D < 1) return a < 3 ? y === 0 || y === 15 ? 'gray' : 'pale' : null;
    if (y < 2 || y > 13) return q < 2.6 ? 'gray' : null;
    if (q < 1.7) return 'light';
    return q > 2.2 && q < 3.6 && (y % 4 === 3 || a < 1 && D > 4) ? 'dark' : null;
  },
  // ---- halls and castles
  cage(a, y, D) {
    const m = max(a, abs(D - 4.5)), arm = a < 1 && (y === 14 && D < 6 || D < 4 && abs(y - 10 - D) < 1);
    if (arm) return 'dark';
    if (y === 13) return m < 1 ? 'dark' : null;
    if (y === 12 || y === 11) return m < (y === 12 ? 2 : 3.1) ? 'dark' : null;
    if (y === 3 || y === 2) return m < (y === 3 ? 3.1 : 1) ? 'dark' : null;
    if (y > 3 && y < 11) return m < 2 ? 'light' : m < 3 && min(a, abs(D - 4.5)) > 2 ? 'dark' : m < 3 && y === 7 ? 'dark' : null;
    return back(a, y, D, 2, 8, 15, 'dark');
  },
  torch(a, y, D) {
    const c = 2.2 + y * 0.22, q = hypot(a, D - c);
    if (y < 9) return q < 1.3 ? 'wood' : (y === 6 || y === 3) && a < 2 && D < c + 1.8 ? 'dark' : back(a, y, D, 2, 2, 7, 'dark');
    if (y < 11) return max(a, abs(D - c)) < (y === 9 ? 1.6 : 2.6) ? 'dark' : null;
    return flame(a, q, (y - 11) / 5, 2.7);
  },
  candles(a, y, D) {
    if (y < 3) return a < 1 && D < 2 + y ? 'gold' : null;
    if (y === 3) return a < 6.6 && D > 1 && D < 6 && (a < 2 || D > 2 && D < 5) || a < 1 && D < 6 ? 'gold' : null;
    for (const [c, h] of [[0, 9], [5, 7]]) { const m = max(abs(a - c), abs(D - 3.5)); if (y === 4 && m < 1.6) return 'gold'; if (y > 3 && y <= h && m < 1) return 'pale'; if (y > h && y < h + 4 && m < (y > h + 2 ? 0.6 : 1)) return 'light'; }
    return y < 14 && D < 1 && a < (y < 12 ? 2 : 1) ? 'gold' : null;
  },
  shield(a, y, D) {
    const w = y > 7 ? 5.6 : 5.6 - (7 - y) ** 2 * 0.12;
    if (y < 1 || y > 14) return null;
    if (D < 2) return a < w - (D < 1 ? 1 : 0) ? 'light' : null;
    if (D < 3) return a < w - 1.2 && y > 2 && y < 14 ? 'body' : null;
    if (D > 4 || a > w - 0.4 || y < 2 || y > 13) return D < 5 && D > 4 && hypot(a, y - 8.5) < 1.7 ? 'gold' : null;
    return a > w - 1.5 || y > 12 || y < 3 ? 'gold' : a < 1 || y === 8 || y === 9 ? 'pale' : 'accent';
  },
  antler(a, y, D) {
    if (D < 1.1 && a < 3 && y > 1 && y < 7 && a + abs(y - 4) < 4.2) return 'wood';
    const h = 4 + (a / 6.6) ** 2 * 6, c = 2 + a * 0.35;
    if (a > 5.4 && a < 7.4 && abs(D - 4.4) < 1.1 && y > 9) return y === 10 ? 'dark' : y < 14 ? 'light' : null;
    if (a < 7 && abs(y - h) < 1 && abs(D - c) < 1) return 'sand';
    if (abs(a - 3.5) < 0.6 && y > 5 && y < 10 && abs(D - 3.4) < 0.7) return 'sand';
    return a < 1 && D < 4 && y > 4 && y < 9 ? y > 5 && D > 1.9 ? 'light' : 'dark' : null;
  },
  // ---- fire and bone
  firebowl(a, y, D) {
    const r = 1.8 + (y - 2) * 0.95, q = hypot(a, D);
    if (y < 2) return a < 1 && D < 2 ? 'body' : null;
    if (y < 7) return q < r ? y === 6 && q < r - 1.2 ? 'orangelight' : y === 6 ? 'gold' : 'body' : null;
    return flame(a, hypot(a, D - 2.8), (y - 7) / 9, 3.6 + (y % 3 === 1 ? 0.6 : 0));
  },
  skull(a, y, D) {
    if (y < 1 || y > 14) return null;
    if (a > 4.4 && y > 9 && abs(a - 5.2 - (y - 10) * 0.45) < 0.8 && abs(D - 2.5) < 1.1) return 'dark';      // (its horns)
    if (y < 5) { if (a > 2.8 || D > (y < 2 ? 4 : 5)) return null; return y === 3 ? D > 4 ? null : 'dark' : D > 3 && y !== 1 && (a > 0.9 && a < 1.9) ? 'dark' : 'pale'; }   // (its teeth)
    if (hypot(a / 5, (y - 9.2) / 5, max(0, D - 2.2) / 4) > 1 || y < 7 && a > 3.4) return null;
    if (y > 6 && y < 10 && a > 0.9 && a < 3.6 && !(y === 9 && a > 2.9)) return D > 4 ? null : D > 2 ? 'light' : 'pale';
    return (y === 5 || y === 6) && a < 1 && D > 4 ? 'dark' : 'pale';
  },
  ember(a, y, D) {
    const e = D - 4.2, s = hypot(a, y - 6, e);
    if (y === 15) return a < 1 && D < 5.5 ? 'dark' : null;
    if (y > 11) return a < 1 && abs(e) < 1 && (y % 2 || a < 0.6 && abs(e) < 0.6) ? 'dark' : back(a, y, D, 2, 12, 15, 'dark');
    if (s < 3.3) return a < 1.6 && abs(y - 6) < 1.6 || a > 2 && y > 6 ? 'light' : 'orangelight';
    if (s > 5 || s < 3.7) return null;
    return abs(a - abs(e)) < 0.7 || y === 6 || hypot(a, e) < 1.6 ? 'dark' : null;                            // (its bars, and a band round it)
  },
  grate(a, y, D) {
    if (y < 1 || y > 14 || a > 5) return null;
    const top = y > 10 ? 5 - (y - 10) * 1.05 : 5;                                                          // (a pointed top)
    if (a > top) return null;
    if (D < 1) return 'body';
    const rim = a > top - 1.2 || y === 1;
    if (D < 2) return rim ? 'dark' : 'light';
    return D < 3 && (rim || floor(a) === 1 || y === 6) ? 'dark' : null;
  },
  // ---- brass and steam
  gaslamp(a, y, D) {
    const e = D - 4.6, q = hypot(a, e);
    if (y === 2 || y === 3) return a < 1 && D < 5.5 && y === 2 || y === 3 && q < 1.7 ? 'gold' : null;
    if (y === 4) return q < 2.4 ? 'gold' : null;
    if (y > 4 && y < 13) { const r = 2.2 + 1.5 * Math.sin((y - 4) / 9 * PI); return y > 4 && y < 11 && q < 1.2 ? 'light' : q < r && q > r - 1 ? 'glass' : null; }
    if (y > 12) return q < (y === 13 ? 2.7 : y === 14 ? 1.6 : 0.8) ? 'gold' : null;
    return back(a, y, D, 2, 0, 5, 'gold');
  },
  bulb(a, y, D) {
    const r = hypot(a, y - 7.5), s = hypot(r, D * 0.95);
    if (D < 2) return r < 6.2 ? r > 4.4 ? D < 1 ? 'body' : 'gold' : 'light' : null;
    if (s < 4.6) return 'light';
    return s < 5.7 && (a > 1.9 && a < 3 || abs(abs(y - 7.5) - 2) < 0.6) || r > 4.6 && r < 5.7 && D < 3 ? 'dark' : null;
  },
  gauge(a, y, D) {
    const r = hypot(a, y - 8.5);
    if (y < 3 && a < 1 && D < 3) return 'copper';
    if (y < 2) return a < 2 && D < 3 && y === 1 ? 'copper' : null;
    if (r > 6.4 || D > 4) return null;
    if (r > 5) return D < 4 ? 'gold' : null;
    if (D < 2) return 'body';
    if (D > 3) return a < 0.6 && y > 7 && y < 13 || r < 1.4 ? 'red' : null;
    return r > 3.8 && (a < 0.6 || abs(y - 8.5) < 0.6 || abs(a - abs(y - 8.5)) < 0.6) && y > 5 ? 'dark' : 'light';
  },
  valve(a, y, D) {
    const e = D - 2.6, q = hypot(a, e), w = hypot(a, y - 7.5);
    if (D > 5 && D < 6 && (w < 5.2 && w > 4.1 || w < 4.4 && (a < 0.6 || abs(y - 7.5) < 0.6))) return 'red';
    if (D > 3 && D < 6 && w < 0.8) return 'iron';
    if (y === 1 || y === 2 || y === 13 || y === 14) return q < 2.9 ? 'gold' : null;
    return q < 2.4 ? y > 2 && y < 13 ? 'light' : 'copper' : null;
  },
  cog(a, y, D) {
    const r = hypot(a, y - 7.5), t = ((atan2(a, y - 7.5) / PI * 5 + 10.25) % 1) < 0.5 ? 7.4 : 5.8;
    if (D < 1) return r < 5 ? 'light' : null;
    if (D < 3) return r > t ? null : r > 4 ? 'gold' : r < 2.6 ? 'light' : D < 2 ? 'light' : a < 1 || abs(y - 7.5) < 1 ? 'copper' : null;
    return D < 4 && r < 2.6 ? r > 1.4 ? 'gold' : 'light' : null;
  },
  // ---- magic
  crystal(a, y, D) {
    const e = abs(D - 4), n = a + e;
    if (y < 2) return a < 1 && D < 3 ? 'gold' : null;
    if (y < 5) return a < 1 && D < 5 || y > 2 && max(a, e) < y - 1.3 && max(a, e) > y - 2.6 ? 'gold' : back(a, y, D, 2, 0, 5, 'gold');
    const r = y < 8 ? 0.6 + (y - 5) * 1.05 : 3.7 - (y - 8) * 0.5;
    return n < r ? n > r - 1.3 && a > e && a > 1 ? 'accent' : 'light' : a > 4.4 && a < 6 && e < 0.8 && abs(y - 9) < 2 - (a > 5 ? 1 : 0) ? 'light' : null;     // (and two small ones floating beside it)
  },
  flask(a, y, D) {
    const e = D - 4.4, s = hypot(a, y - 6, e), q = hypot(a, e);
    if (y === 9 && (q > 2.6 && q < 3.8 || a < 1 && D < 2)) return 'iron';
    if (s < 4.1 && y < 11) return s > 3.3 ? 'glass' : y < 8 ? y === 7 && floor(a * 2) % 3 === 1 ? 'pale' : 'light' : null;
    if (y > 9 && y < 14) return q < 1.7 && q > 0.8 ? 'glass' : null;
    if (y > 13) return q < 1.4 ? 'wood' : null;
    return back(a, y, D, 2, 6, 12, 'iron');
  },
  moon(a, y, D) {
    const r = hypot(a, y - 7.5), out = hypot(a, y - 10.6), up = star(a, y - 11.5, 3.6, 1.2) > hypot(a, y - 11.5);
    if (D < 1) return r < 7 ? 'body' : null;
    if (D > 4) return null;
    if (up && D < 3) return 'light';
    return r < 6.9 && out > 5.2 ? D < 3 ? 'light' : r < 5.9 && out > 6.2 ? 'light' : 'gold' : null;
  },
  rune(a, y, D) {
    const r = hypot(a, y - 7.5), n = a + abs(y - 7.5);
    if (r > 7.3 || D > 3) return null;
    if (D < 2) return r < 6.6 || D < 1 ? r > 4.6 && r < 5.6 || n > 2.4 && n < 3.6 || a < 0.6 && n > 3 && r < 5 || r < 0.8 ? 'light' : 'body' : 'body';
    return r > 5.7 && r < 6.7 ? 'gold' : null;
  },
  // ---- the sea
  shell(a, y, D) {
    const r = hypot(a, y - 2), t = atan2(a, y - 2), rib = floor(t * 4 + 0.5) % 2;
    if (hypot(a, y - 4.5, D - 3.6) < 2.1) return 'light';
    if (y < 2) return a < 2.4 && D < 2 ? 'gold' : null;
    if (t > 1.25 || r > 11.4 + (rib ? 0 : 0.8)) return null;
    const lift = 0.6 + r * 0.24;
    return D < lift && D > lift - 1.6 ? r > 10 ? 'pale' : rib ? 'rose' : 'pink' : D < lift - 1.5 ? 'light' : null;
  },
  float(a, y, D) {
    const e = D - 4.3, s = hypot(a, y - 6.5, e), t = floor((atan2(a, e) + 8) * 2.6), k = floor(y);
    if (y > 10) return y < 15 ? a < 0.6 && abs(e) < 0.6 ? 'sand' : null : a < 1 && D < 5.5 ? 'wood' : null;
    if (s < 2.7) return 'light';
    if (s > 4.6 || s < 3.6) return back(a, y, D, 2, 12, 15, 'wood');
    return (t + k) % 4 === 0 || (k - t + 80) % 4 === 0 ? 'sand' : 'glass';
  },
  ship(a, y, D) {
    const e = D - 4.6, q = hypot(a, e);
    if (y > 12) return abs(e) < 0.6 && q < 2.4 && (y < 15 ? a > 1.4 : true) && D < 8 ? 'gold' : null;
    if (y > 9) return q < 4 - (y - 10) * 1.1 ? 'copper' : null;
    if (y < 3) return y > 0 && q < (y === 2 ? 3.6 : 2.6) ? 'copper' : y === 1 && a < 1 && D < 2 ? 'dark' : null;
    if (q < 2.5) return 'light';
    if (q < 3.6 && (y === 6 || a > 2 && abs(e) > 2)) return 'gold';
    return a < 1 && D < 2 ? 'dark' : back(a, y, D, 2, 3, 9, 'dark');
  },
  starfish(a, y, D) {
    const r = hypot(a, y - 7), w = star(a, y - 7, 7.8, 2.8);
    if (D < 1) return r < w + 0.5 ? 'light' : null;
    if (r > w || D > 3.6 - r * 0.25) return null;
    return D > 1.8 && (r < 1.2 || floor(r) % 2 === 0 && w - r > 1.6 && r > 2) ? 'light' : 'orange';
  },
  drop(a, y, D) {
    const e = D - 4, q = hypot(a, e), r = y < 6 ? Math.sqrt(max(0, 12.5 - (y - 5) ** 2 * 0.62)) : 3.5 * (1 - (y - 5) / 9);
    if (y > 12) return y < 15 && a < 1 && D < 5 && (y === 14 || abs(e) < 1) ? 'gold' : back(a, y, D, 2, 10, 15, 'gold');
    if (y > 0 && q < r) return q < r - 1 || y > 9 ? 'light' : 'glass';
    return back(a, y, D, 2, 10, 15, 'gold');
  },
  // ---- tombs and temples
  oil(a, y, D) {
    const q = hypot(a * 0.72, D - 3.6);
    if (y < 4) return a < 1 && D < y * 0.8 + 1.5 ? 'copper' : null;
    if (y < 8) return q < 1.6 + (y - 4) * 0.75 && D > 0 ? y === 7 ? q < 2.6 ? 'orangelight' : 'gold' : 'copper' : null;
    return flame(a, hypot(a, D - 3.6), (y - 8) / 7, 2.3);
  },
  wingsun(a, y, D) {
    const r = hypot(a, y - 7.5);
    if (r < 3.1) return D < 3 ? r > 2.2 ? 'gold' : 'light' : D < 4 && r < 1.7 ? 'light' : null;
    if (D < 1 && r < 4.1) return 'light';
    const down = 9.5 + a * 0.55 - y;                                                                          // (its wings, in three rows of feathers)
    if (D > 2 || a > 8 || down < 0 || down > 7 - a * 0.42) return null;
    return down < 1.6 ? 'gold' : down < 3.4 ? 'sky' : floor(a) % 2 && down > 5 ? null : 'red';
  },
  scarab(a, y, D) {
    const ball = hypot(a, y - 12, D - 2.6);
    if (ball < 2.7) return 'light';
    if (y > 9 && y < 14 && D < 2 && abs(a - 3.6 + (y - 10) * 0.25) < 0.7) return 'gold';                     // (its forelegs hold the sun)
    const q = hypot(a / 4.4, (y - 5) / 5);
    if (q < 1 && D < 4.4 - q * 2) return y > 7 ? y === 8 ? 'gold' : 'dark' : a < 0.6 ? 'gold' : D > 2.6 ? 'sky' : 'blue';
    return D < 1.1 && a < 7 && a > 3.6 && (abs(y - 6 - (a - 4) * 0.6) < 0.7 || abs(y - 2.6 + (a - 4) * 0.5) < 0.7) ? 'gold' : null;
  },
  face(a, y, D) {
    if (a > 6 || y > 15 || D > 6) return null;
    const front = y > 12 ? 3 : y < 2 ? 3 : 4;
    if (y > 9 && y < 12 && D < 5 && a > 0.6 && a < 5.4) return 'ink';                                          // (its brow)
    if (y > 6 && y < 10 && a > 1.2 && a < 4.6) return D < front - 1 ? D > 1 ? 'light' : 'ink' : null;
    if (a < 1.3 && y > 4 && y < 11 && D < 6 - (y > 7 ? 1 : 0)) return 'ink';                                   // (its nose)
    if (y > 1 && y < 4 && a < 4) return D < front - 1 ? 'light' : D < front && floor(a) % 2 ? 'ink' : null;    // (its teeth, lit from behind)
    return D < front ? y > 12 ? floor(a) % 3 === 1 && D > 2 ? 'gold' : 'ink' : a > 5 && y > 4 && y < 9 ? 'gold' : 'ink' : null;
  },
  lotus(a, y, D) {
    const e = D - 3.8, q = hypot(a, e), t = abs(((atan2(a, e) / PI * 4 + 8) % 1) - 0.5) * 2;
    if (y < 4) return a < 1 && D < 2 + y ? 'green' : null;
    const r = 1.4 + (y - 4) * 0.42;
    if (y > 5 && y < 13 && q < min(r - 1, 1.9)) return 'light';
    return y < 13 - t * 4 && q < r && q > r - 1.2 ? y < 6 ? 'moss' : y > 10 ? 'pale' : 'pink' : null;
  },
  // ---- labs and space
  blade(a, y, D) {
    if (y < 1 || y > 14) return a < 2 && D < 3 ? 'body' : null;
    if (y < 3 || y > 12) return a < 2 && D < 4 ? 'body' : null;
    return a < 1 ? D < 1 ? 'body' : D < 4 ? 'light' : null : a < 2 && D < 3 ? 'body' : null;
  },
  ring(a, y, D) {
    const r = hypot(a, y - 7.5);
    if (D < 2) return r < 1.7 || r > 4 && r < 6 && D < 1 || abs(a - abs(y - 7.5)) < 0.9 && r < 5.6 ? 'body' : null;
    if (D > 4) return null;
    return r > 6.2 && r < 7.2 && D < 3 ? 'body' : r > 4.4 && r < 6.3 ? 'light' : r > 3.4 && r < 4.5 && D < 3 ? 'body' : null;
  },
  hex(a, y, D) {
    const h = max(a, a * 0.5 + abs(y - 7.5) * 0.87), k = max(abs(a), 0);
    if (h > 6.6 || D > 3 || k > 7) return null;
    if (h > 5.4) return 'body';
    if (D < 1) return 'body';
    return h > 3.7 ? D < 2 ? 'light' : null : h > 2.7 ? 'body' : D < 2 ? 'light' : null;
  },
  slats(a, y, D) {
    const k = floor((y - 1) / 5), f = (y - 1) % 5, w = k === 1 ? 6.6 : 4.6;
    if (y < 1 || y > 14) return null;
    if (D < 1) return a < 2 ? 'body' : f < 3 && a < w ? 'body' : null;
    if (f > 2 || a > w || D > 4) return null;
    return f === 2 || a > w - 1 ? 'body' : f === 1 ? D < 3 ? 'light' : null : D < 3 ? 'light' : null;
  },
  capsule(a, y, D) {
    const e = D - 3.6, q = hypot(a, e);
    if (y < 1 || y > 14) return q < 1.7 ? 'body' : null;
    if (y < 3 || y > 12) return q < 3.1 || a < 1 && D < 2 ? 'body' : null;
    if (y === 7 || y === 8) return q > 2.3 && q < 3.1 ? 'accent' : q < 1.2 ? 'light' : a < 1 && D < 1.5 ? 'body' : null;
    return q < 1.2 ? 'light' : q < 2.9 && q > 2 ? 'glass' : null;
  },
  // ---- works and streets
  work(a, y, D) {
    const e = D - 3.2, q = hypot(a, e);
    if (y < 2 || y > 13) return q < 2.9 || a < 1 && D < 1 ? 'dark' : null;
    if (q < 1.9) return 'light';
    if (y % 4 === 3 && q > 2 && q < 3.3) return 'orange';
    return q > 2 && q < 3.3 && abs(a - abs(e)) < 0.6 ? 'dark' : a < 2 && D < 1 ? 'body' : null;
  },
  beacon(a, y, D) {
    const e = D - 4, q = hypot(a, e);
    if (y < 4) return y > 1 && a < 3.6 && D < 7.6 ? 'dark' : y < 2 && a < 1 && D < 5 - (1 - y) * 2 ? 'dark' : null;
    if (y === 4) return q < 3.4 ? 'iron' : null;
    const r = y < 9 ? 2.9 : Math.sqrt(max(0, 8.4 - (y - 8.4) ** 2 * 0.95));
    return y < 12 && q < r ? q < 1.4 ? 'light' : 'orangelight' : back(a, y, D, 3, 1, 8);
  },
  hood(a, y, D) {
    const e = D - 4.6, q = hypot(a, e);
    if (y > 12) return a < 1 && (y === 14 && D < 5.6 || y === 13 && abs(e) < 1) ? 'dark' : back(a, y, D, 2, 11, 15, 'dark');
    if (y > 10) return q < 1.7 ? 'dark' : back(a, y, D, 2, 11, 15, 'dark');
    if (y > 5) { const r = 1.8 + (10 - y) * 0.52; return q < r ? q < r - 1 && y < 9 ? 'light' : 'accent' : null; }
    return y === 5 ? q < 4 && q > 3 ? 'pale' : q < 2 ? 'light' : null : y === 4 && q < 1.4 ? 'light' : null;
  },
  globe(a, y, D) {
    const e = D - 4.2, s = hypot(a, y - 8.6, e), q = hypot(a, e);
    if (s < 3.9) return 'light';
    if (y > 2 && y < 6) return q < (y === 5 ? 2.4 : 1.4) ? 'body' : null;
    if (y < 3) return a < 1 && D < 5.2 && y === 2 || back(a, y, D, 2, 0, 5) ? 'body' : null;
    return y > 11 && y < 14 && q < (y === 12 ? 1.6 : 0.8) ? 'gold' : back(a, y, D, 2, 0, 5);
  },
  // ---- the End
  endrod(a, y, D) {
    const q = max(a, abs(D - 3));
    if (y < 3) return a < 3 && D < 5.6 && y > 0 ? 'mauve' : y === 0 && a < 2 && D < 3 ? 'mauve' : null;
    return q < 1 ? y > 13 ? 'pale' : 'light' : y === 3 && q < 2 ? 'mauve' : null;
  },
  eye(a, y, D) {
    const e = D - 3.6, s = hypot(a, y - 7.5, e), r = hypot(a, y - 7.5);
    if (s < 4.3) return e < 1.6 ? s > 3.2 ? 'lime' : 'light' : a < 0.7 && abs(y - 7.5) < 3 ? 'dark' : r < 2.6 ? 'light' : 'lime';
    return r > 4.9 && r < 6.6 && D < 2 && (a < 1.2 || abs(y - 7.5) < 1.2 || r > 5.6) ? 'mauve' : D < 1 && r < 5 ? 'plum' : null;
  },
  box(a, y, D) {
    if (a > 5 || D > 6 || y < 2 || y > 13) return null;
    const edge = a > 4 || D > 5;
    if (y > 5 && y < 9) return a < 3 && D < 4 ? 'light' : null;
    return y === 5 || y === 9 ? edge ? 'lilac' : 'mauve' : (y === 2 || y === 13) && edge && a > 4 && D > 5 ? null : a < 2 && D > 5 || y === 13 && a < 2 && D > 2 ? 'lilac' : 'mauve';
  },
};

// ---------------------------------------------------------------- hung from the ceiling
// [how tall, what is at x, z off its middle, y up from its foot]; above it a rod or a chain
const HANGING = {
  pendant: [13, (a, b, y) => { const q = hypot(a, b); if (y > 7) return q < [4.8, 3.6, 2.4, 1.3, 1.3][y - 8] ? 'copper' : null; if (y < 1) return q < 2.6 ? 'dark' : null; return q < 2.3 ? 'light' : q > 2.5 && q < 3.8 && (abs(a - b) < 0.6 || y === 4) ? 'dark' : null; }, 'chain'],
  highbay: [13, (a, b, y) => { const m = max(a, b); if (y < 4) return m < 7 ? y > 0 && y < 3 || m > 5.6 ? y === 3 || m > 5.6 ? 'gray' : 'light' : y ? 'gray' : null : null; if (y < 5) return m < 5 ? 'gray' : null; if (y > 11) return m < 1.6 ? 'iron' : null; const s = 4.5 - floor((y - 5) * 0.62); return abs(a - s) < 1.1 && abs(b - s) < 1.1 ? 'iron' : null; }, 'rod'],
  tubes: [9, (a, b, y) => { if (a > 7.6) return null; if (y < 3) { const q = hypot(abs(b - 2.5), y - 1); return q < 1.2 ? a > 6.6 ? 'gray' : 'light' : a > 6.6 && b < 4 && y > 0 ? 'gray' : null; } if (y < 5) return a < 7.6 && b < (y < 4 ? 4.6 : 3) ? 'pale' : null; return y < 8 ? a > 4 && a < 5 && b < 1 || y === 7 && a < 5 && b < 1 ? 'iron' : null : max(a, b) < 1 ? 'iron' : null; }, 'rod'],
  cage: [11, (a, b, y) => { const m = max(a, b); return y === 0 ? m < 1 ? 'dark' : null : y === 1 || y === 8 ? m < 3.6 ? 'dark' : null : y > 8 ? m < 3.4 - (y - 8) * 1.1 ? 'dark' : null : m < 2.4 ? 'light' : m < 3.4 && (min(a, b) > 2.4 || y === 5) ? 'dark' : null; }, 'chain'],
  wheel: [10, (a, b, y) => { const q = hypot(a, b), c = min(hypot(a - 6, b), hypot(a, b - 6), hypot(a - 4.4, b - 4.4)); return y < 3 ? q < 6.9 && q > 5.2 || y === 1 && (q < 6 && min(a, b) < 1 || q < 1.7) || y === 2 && q < 0.9 ? y === 1 ? 'dark' : 'wood' : null : y < 7 && c < 0.95 ? y < 5 ? 'pale' : 'light' : q < 0.9 && y > 1 ? 'dark' : null; }, 'chain'],
  bowl: [12, (a, b, y) => { const q = hypot(a, b), r = 2 + y * 1.05; if (y < 5) return q < r ? y === 4 && q < r - 1.3 ? 'orangelight' : y === 4 ? 'gold' : 'body' : null; const f = flame(min(a, b), q, (y - 5) / 6, 3.3); if (f) return f; const s = 5.6 - (y - 5) * 0.8; return abs(max(a, b) - s) < 0.6 && min(a, b) < 0.6 ? 'dark' : null; }, 'chain'],
  ember: [11, (a, b, y) => { const s = hypot(a, b, y - 5); return s < 3.4 ? min(a, b) < 1.6 && abs(y - 5) < 1.6 || y > 6 ? 'light' : 'orangelight' : s > 3.9 && s < 5.1 && (abs(a - b) < 0.7 || y === 5 || hypot(a, b) < 1.7) ? 'dark' : y > 9 && max(a, b) < 1 ? 'dark' : null; }, 'chain'],
  gas: [12, (a, b, y) => { const q = hypot(a, b); if (y < 2) return q < 0.8 + y ? 'gold' : null; if (y < 10) { const r = 2.4 + 1.5 * Math.sin((y - 1) / 9 * PI); return y > 1 && y < 8 && q < 1.4 ? 'light' : q < r && q > r - 1 ? 'glass' : null; } return q < (y === 10 ? 3 : 1.6) ? 'gold' : null; }, 'rod'],
  gear: [7, (a, b, y) => { const q = hypot(a, b), t = ((atan2(a, b) / PI * 5 + 10.25) % 1) < 0.5 ? 7.6 : 6.2, c = min(hypot(a - 4.6, b), hypot(a, b - 4.6)); return y < 2 ? c < 1.3 || q < 1.3 ? 'light' : null : y < 4 ? q < t && q > 4 || q < 2 || q < 5 && min(a, b) < 1 ? y === 2 ? 'copper' : 'gold' : null : q < 1.6 - (y - 4) * 0.3 ? 'gold' : null; }, 'rod'],
  bulb: [9, (a, b, y) => { const q = hypot(a, b), s = hypot(q, y - 3.4); return s < 3 && y < 7 ? 'light' : y > 5 ? q < 1.7 ? 'copper' : null : s < 4.2 && s > 3.2 && min(a, b) < 0.6 ? 'dark' : null; }, 'rod'],
  crystal: [12, (a, b, y) => { const n = a + b, r = y < 8 ? 0.7 + y * 0.52 : 4.8 - (y - 7) * 0.9; return y > 10 ? max(a, b) < 1.6 ? 'gold' : null : n < r ? n > r - 1.3 && abs(a - b) > 1 ? 'accent' : 'light' : y > 7 && y < 10 && n < r + 1.4 && min(a, b) < 0.6 ? 'gold' : null; }, 'chain'],
  flask: [12, (a, b, y) => { const q = hypot(a, b), s = hypot(q, y - 4); return y < 8 && s < 4.3 ? s > 3.5 ? 'glass' : y < 6 ? 'light' : null : y < 11 ? y === 8 && q < 2.6 && q > 1.6 ? 'iron' : q < 1.7 && q > 0.8 ? 'glass' : null : q < 1.6 ? 'wood' : null; }, 'chain'],
  star: [13, (a, b, y) => { const c = abs(y - 6), l = [a, b, c].sort((p, q) => p - q), n = l[0] + l[1] - (l[2] === c ? 0.5 : 0); return l[2] < 6.7 && n < 3.4 * (1 - l[2] / 6.8) ** 1.5 + 0.55 ? l[2] > 5.2 ? 'gold' : 'light' : null; }, 'chain'],
  jelly: [13, (a, b, y) => { const q = hypot(a, b), d = hypot(q, (y - 8) * 1.15); if (y > 7) return d < 4.9 ? d > 3.8 ? 'glass' : d < 3 ? 'light' : null : null; if (y === 7) return q < 5.2 && q > 3.8 ? 'pink' : q < 3 ? 'light' : null; const c = min(hypot(a - 3.4, b), hypot(a, b - 3.4)), e = hypot(a - 2, b - 2); return c < 0.8 && y > 1 && (y + (a > b ? 1 : 0)) % 5 ? 'pink' : e < 0.8 && y > 3 ? 'pale' : null; }, 'rod'],
  float: [11, (a, b, y) => { const s = hypot(a, b, y - 4.6), t = floor((atan2(a, b) + 8) * 2.6); return s < 2.9 ? 'light' : s < 4.9 && s > 3.9 ? (t + y) % 4 === 0 || (y - t + 80) % 4 === 0 ? 'sand' : 'glass' : y > 8 && hypot(a, b) < 1 ? 'sand' : null; }, 'rod'],
  ship: [13, (a, b, y) => { const q = hypot(a, b); return y < 2 ? q < 3 + y * 0.8 ? 'copper' : null : y < 8 ? q < 2.7 ? 'light' : q < 3.8 && (y === 5 || min(a, b) > 1.8) ? 'gold' : null : y < 11 ? q < 4.2 - (y - 8) * 1.1 ? 'copper' : null : b < 0.6 && (y === 12 ? a < 2 : a > 1 && a < 2) ? 'gold' : null; }, 'chain'],
  oil: [12, (a, b, y) => { const q = hypot(a, b); if (y < 4) return q < 2.4 + y * 1.1 ? y === 3 ? q < 4 ? 'orangelight' : 'gold' : 'copper' : null; const f = flame(min(a, b), q, (y - 4) / 5, 2.3); if (f) return f; const s = 5.2 - (y - 4) * 0.7; return abs(max(a, b) - s) < 0.6 && min(a, b) < 0.6 ? 'gold' : null; }, 'chain'],
  lotus: [11, (a, b, y) => { const q = hypot(a, b), t = abs(((atan2(a, b) / PI * 4 + 8.5) % 1) - 0.5) * 2, r = 5.8 - y * 0.5; return y < 7 && q < min(2.4, r - 1) ? 'light' : y > t * 4 && q < r && q > r - 1.3 ? y > 7 ? 'moss' : y < 3 ? 'pale' : 'pink' : y > 8 && q < 1.6 ? 'moss' : null; }, 'rod'],
  halo: [5, (a, b, y) => { const q = hypot(a, b); if (y < 2) return q > 5 && q < 7 ? 'light' : null; if (y === 2) return q > 4.6 && q < 7.4 || min(a, b) < 0.6 && q < 5 || q < 1.7 ? 'body' : null; return q < 1.7 - (y - 3) * 0.5 ? 'body' : null; }, 'rod'],
  capsule: [12, (a, b, y) => { const q = hypot(a, b); return y < 1 || y === 11 ? q < 1.7 ? 'body' : null : y < 2 || y > 9 ? q < 3.4 ? 'body' : null : y === 5 || y === 6 ? q < 1.4 ? 'light' : q > 2.4 && q < 3.4 ? 'accent' : null : q < 1.4 ? 'light' : q > 2.1 && q < 3.1 ? 'glass' : null; }, 'rod'],
  globe: [10, (a, b, y) => { const q = hypot(a, b); return hypot(q, y - 4) < 4.4 && y < 8 ? 'light' : y > 6 && q < (y === 7 ? 2.8 : 1.6) ? 'gold' : null; }, 'rod'],
  planet: [10, (a, b, y) => { const q = hypot(a, b), s = hypot(q, y - 4.5); return s < 3.7 ? abs(y - 4.5) < 1 ? 'accent' : 'light' : y === 4 && q > 4.9 && q < 7.3 ? q < 6 ? 'pale' : 'gold' : y > 8 && q < 1.6 ? 'body' : null; }, 'rod'],
  hood: [10, (a, b, y) => { const q = hypot(a, b), r = 7 - (y - 2) * 0.95; return y < 2 ? q < 2 + y * 0.6 ? 'light' : null : y < 7 ? q < r ? q < r - 1.2 && y < 6 ? y < 4 && q < 3 ? 'light' : null : y === 2 ? 'pale' : 'accent' : null : q < 1.7 ? 'dark' : null; }, 'rod'],
  box: [11, (a, b, y) => { const m = max(a, b), n = min(a, b); return y > 3 && y < 7 ? m < 3 ? 'light' : null : m > 4.8 || m > 4 && n > 4 && (y === 0 || y === 10) ? null : m > 4 && (n < 1.6 || y === 3 || y === 7) ? 'lilac' : 'mauve'; }, 'rod'],
  eye: [10, (a, b, y) => { const s = hypot(a, b, y - 4.5), m = min(hypot(a, y - 4.5), hypot(b, y - 4.5)); return s < 4.6 ? s > 3.6 ? (b < a ? b : a) < 0.7 && abs(y - 4.5) < 2.6 ? 'dark' : m < 2.8 ? 'light' : 'lime' : 'light' : null; }, 'chain'],
  rods: [13, (a, b, y) => { const n = min(a, b), m = max(a, b); return y > 4 && y < 8 && m < 1.6 ? 'mauve' : n < 0.9 && m < 6.8 && abs(y - 6) < 0.9 || m < 0.9 && y < 13 ? m > 5.6 || y < 1 || y > 11 ? 'pale' : 'light' : null; }, 'rod'],
};

// ---------------------------------------------------------------- by theme
// [the theme, the colour of its light, its wall lanterns, its hanging ones]
const THEMES = [
  [/tomb world/i, 'shineGreen', ['cage', 'crystal', 'capsule', 'grate', 'blade'], ['cage', 'crystal', 'capsule']],
  [/desert/i, 'amber', ['wingsun', 'scarab', 'oil', 'lotus', 'face'], ['oil', 'lotus', 'bowl']],
  [/temple/i, 'shineOrange', ['face', 'oil', 'skull', 'lotus', 'torch'], ['bowl', 'oil', 'lotus']],
  [/castle|keep|timber/i, 'amber', ['cage', 'shield', 'torch', 'candles', 'antler'], ['wheel', 'cage', 'bowl']],
  [/nether/i, 'amber', ['firebowl', 'skull', 'ember', 'grate', 'torch'], ['ember', 'bowl', 'cage']],
  [/end city/i, 'shinePurple', ['endrod', 'box', 'eye', 'crystal', 'rune'], ['box', 'rods', 'eye']],
  [/alchemist/i, 'shineGreen', ['flask', 'crystal', 'candles', 'moon', 'rune'], ['flask', 'crystal', 'star']],
  [/arcane/i, 'shinePurple', ['crystal', 'moon', 'rune', 'flask', 'candles'], ['crystal', 'star', 'flask']],
  [/steam/i, 'amber', ['gauge', 'valve', 'bulb', 'gaslamp', 'cog'], ['gear', 'bulb', 'gas']],
  [/brass/i, 'amber', ['gaslamp', 'cog', 'moon', 'gauge', 'valve'], ['gas', 'gear', 'planet']],
  [/tidecaller/i, 'shineTeal', ['shell', 'float', 'ship', 'starfish', 'drop'], ['jelly', 'float', 'ship']],
  [/bunker/i, 'shineBlue', ['work', 'bulb', 'grate', 'beacon', 'slats'], ['bulb', 'hood', 'cage']],
  [/station/i, 'shineBlue', ['blade', 'ring', 'capsule', 'hex', 'slats'], ['planet', 'halo', 'capsule']],
  [/industrial|warehouse/i, 'amber', ['work', 'beacon', 'bulb', 'hood', 'grate'], ['hood', 'bulb', 'gear']],
  [/cityscape/i, 'amber', ['globe', 'gaslamp', 'hood', 'blade', 'ring'], ['globe', 'hood', 'gas']],
  [/utopia/i, 'shineWhite', ['lotus', 'globe', 'drop', 'ring', 'blade'], ['lotus', 'globe', 'halo']],
  [/brick foundry/i, 'amber', ['bracket', 'gaslamp', 'hood', 'valve', 'work'], ['pendant', 'hood', 'bulb']],
  [/modern factory/i, 'shineWhite', ['bulkhead', 'tube', 'blade', 'slats', 'beacon'], ['highbay', 'tubes', 'hood']],
  [/./, 'shineWhite', ['blade', 'capsule', 'ring', 'hex', 'slats'], ['halo', 'capsule', 'globe']],
];
export const WALL_LANTERNS = Object.keys(WALLS), HANGING_LANTERNS = Object.keys(HANGING);
// (a plain theme built as a tomb or a castle has that shape's lanterns)
export function lanternsFor(theme, style) {
  const own = THEMES.find(q => q[0].test(theme || '')), plain = !own || own === THEMES[THEMES.length - 1], old = /tomb|pyramid|necropolis/.test(style || '') ? 'desert' : style === 'castle' ? 'castle' : '';
  const [, light, walls, hanging] = plain ? THEMES.find(q => q[0].test(old || 'lab')) : own;
  return { light, walls, hanging };
}
// what is u along a wall (0 to 15), y up, and d off it
export const wallLantern = (name, u, y, d) => d > 7 ? null : WALLS[name](abs(u - 7.5), y, d + 0.5) || null;
// what is x, z off its middle and y down from the ceiling, hung len down
export function hangingLantern(name, x, y, z, len) {
  const [h, at, by] = HANGING[name], a = abs(x), b = abs(z), up = len - 1 - y;
  if (up < 0) return null;
  if (up < h) return at(a, b, up) || null;
  if (y < 1) return max(a, b) < 2 ? 'dark' : null;
  return by === 'rod' ? max(a, b) < 1 ? 'dark' : null : (y % 4 < 2 ? a < 1.6 && b < 0.6 && (y % 4 || a > 0.6) : b < 1.6 && a < 0.6) || max(a, b) < 0.6 ? 'dark' : null;
}
