// The factories' furniture in LittleTiles detail (FACTORY-PLAN.md, section 6): five pieces for a foundry and five for a modern factory, drawn
// as those of furniture.js are: u along the wall from the left as you look at it, y up, d out from the wall, all in sixteenths.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
const { abs, hypot, max, min, floor, sin, atan2, PI } = Math;
const chance = (x, y, z) => { let n = floor(x) * 374761393 + floor(y) * 668265263 + floor(z) * 1274126177 | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const box = (u, y, d, u0, u1, y0, y1, d0, d1) => u > u0 && u < u1 && y > y0 && y < y1 && d > d0 && d < d1;
// a toothed wheel seen from the front: is (x, y) from its middle in it?
const toothed = (x, y, r, n) => hypot(x, y) < (sin(atan2(y, x) * n) > 0 ? r : r - 1.3);
// a handwheel seen from the front, r its radius
const wheel = (x, y, r) => { const q = hypot(x, y); return q < r && (q > r - 1.1 || q < 1 || abs(x) < 0.6 || abs(y) < 0.6); };
// a dial facing you: a rim, a pale face and a red hand
const dial = (x, y, r) => { const q = hypot(x, y); return q > r ? null : q > r - 0.9 ? 'gold' : x > -0.6 && y > -0.6 && abs(x - y) < 0.8 ? 'red' : 'pale'; };

// ---------------------------------------------------------------- a foundry
// a bed of sand with castings still glowing in it, moulding boxes behind and a hand ladle on the rim
function moulds(u, y, d) {
  const e = min(u - 0.5, 47.5 - u);
  if (e < 0) return null;
  if (y < 9) {
    if (d > 14.5) return null;
    if (y < 1) return e > 2 && d < 13 ? 'dark' : null;
    const rim = e < 1.4 || d < 1.4 || d > 13.1;
    if (rim) return y > 7.4 || y < 2 || e % 11.7 < 1 && d > 13 ? 'gray' : 'dark';
    if (y < 7) return y > 5 ? 'sand' : 'dark';
    if (y > 8) return null;
    // the castings, in the top of the sand: a gear, a row of bars and a ring, and the runner that feeds them
    const x = u - 11, z = d - 7.3, q = hypot(x, z), r = hypot(u - 38, z);
    if (toothed(x, z, 5.2, 4) && q > 1.6) return q > 2.8 && q < 3.8 ? 'amberlight' : 'orangelight';
    if (r < 4.9 && r > 2.6) return r > 3.4 && r < 4.2 ? 'amberlight' : 'orangelight';
    if (u > 19 && u < 31 && d > 3 && d < 12) return (u - 19) % 4 < 2.4 ? 'orangelight' : 'sand';
    return abs(z) < 0.6 ? 'orangelight' : 'sand';
  }
  // two moulding boxes on the back rim, one on the other, with their handles
  for (const [a, b, w, h, dd] of [[2.5, 9, 15, 7, 6.6], [4.5, 16, 11, 6, 6], [31, 9, 14, 7, 6.6], [33, 16, 10, 6, 6]]) if (box(u, y, d, a, a + w, b, b + h, 0, dd)) {
    const x = min(u - a, a + w - u), t = min(y - b, b + h - y);
    return abs(y - b - h / 2) < 0.6 ? null : x < 1.2 || t < 1 ? 'dark' : d > dd - 1 ? x < 2.4 ? 'iron' : null : 'gray';
  }
  if (y > 11.4 && y < 12.8 && d > 2.6 && d < 4 && (u > 1 && u < 2.6 || u > 45 && u < 46.6)) return 'iron';
  // the ladle, its long handle against the wall
  const q = hypot(u - 24, d - 8);
  if (y < 14) return q < 3.4 && (q > 2.3 || y < 10) ? 'iron' : q < 2.3 && y < 13 ? 'orangelight' : null;
  return abs(u - 24) < 0.8 && y < 31 && abs(d - 4.6 + (y - 14) * 0.22) < 0.9 || abs(u - 24) < 0.8 && y < 15 && d > 4 && d < 8 ? 'wood' : abs(y - 30) < 0.9 && abs(u - 24) < 2.6 && d < 2 ? 'wood' : null;
}
// an anvil on a stump with a bar glowing on it and a hammer, and tongs on a board behind
function anvil(u, y, d) {
  const x = u - 16, z = d - 8.2;
  if (d < 1) return u > 3 && u < 29 && y > 17 && y < 31 ? min(u - 3, 29 - u, y - 17, 31 - y) < 1.2 ? 'dark' : 'brown' : null;
  // tongs, a hammer and a chisel on their hooks
  if (d < 2.4 && y > 17) {
    const t = 30 - y;
    if (abs(u - 9) < 3 && t > 0 && t < 12) { const w = t < 3 ? 1.6 - abs(t - 1.5) * 0.5 : t < 4 ? 0.3 : (t - 4) * 0.3; return abs(abs(u - 9) - w) < 0.8 ? 'iron' : null; }
    if (abs(u - 17.5) < 0.7 && t > 1 && t < 12) return t > 3.6 ? 'wood' : 'iron';
    if (abs(u - 17.5) < 2.8 && t > 1.4 && t < 4) return 'iron';
    if (abs(u - 24) < (t < 8 ? 0.8 : 1.4) && t > 1 && t < 11) return t < 8 ? 'iron' : 'red';
    return null;
  }
  if (y < 8) { const q = hypot(x, z), R = 5.6 - (y > 2 ? 0.5 : 0); return q < R ? (abs(y - 2.5) < 0.6 || abs(y - 6.5) < 0.6) && q > R - 1 ? 'iron' : q > R - 1 && floor((atan2(z, x) + PI) * 3) % 3 ? 'brown' : 'wood' : null; }
  if (y < 9.5) return abs(x) < 4.6 && abs(z) < 3.6 ? 'gray' : null;
  if (y < 12) return abs(x) < 2.6 && abs(z) < 2.2 ? 'gray' : null;
  if (y < 15.6) {                                      // (its face, a horn on the left and a heel on the right)
    if (x > -5 && x < 8) return abs(z) < 3 && !(x > 6 && y < 13.4) ? y > 14.6 ? 'iron' : 'gray' : null;
    const h = (x + 11.5) / 6.5; return x < 0 && h > 0 && hypot(z / 2.6, (y - 14.4) / 2) < h && y < 15.6 ? 'iron' : null;
  }
  if (y < 17) return x > -4 && x < 9.6 && abs(z + 0.9) < 0.9 ? x > 3.4 ? 'dark' : x > 1.4 ? 'redlight' : 'orangelight' : box(x, y, z, 2.8, 6.2, 15.6, 17.6, 0.6, 2.6) ? 'iron' : null;
  return null;
}
// wooden patterns for castings on open shelves: wheels, gears, a pipe bend, cones and blocks
function patterns(u, y, d) {
  const e = min(u - 0.5, 31.5 - u);
  if (e < 0 || d > 12 || y > 46) return null;
  if (e < 1.5) return d < 11 && (d < 1.6 || d > 9.4 || abs(y % 15 - 3) < 0.8) ? 'dark' : null;
  const r = floor(y / 15), t = y - 15 * r - 3;
  if (r > 2) return null;
  if (t > -1.4 && t <= 0) return d < 11.4 ? d > 10.4 ? 'brown' : 'wood' : null;
  if (t <= 0) return null;
  if (d < 1) return abs((e + t) % 13 - 6) < 0.8 ? 'dark' : null;
  const z = d - 6;
  if (r === 0) {                                        // (a core box, and pipe flanges in a pile)
    if (box(u, t, d, 3, 15, 0, 7.4, 2, 10)) return t > 6 && hypot(u - 9, z) < 2.6 ? null : abs(u - 9) < 0.5 || abs(t - 3.6) < 0.5 && d > 9 ? 'brown' : 'wood';
    const q = hypot(u - 23, z), k = floor(t / 2.6); return k < 3 && q < 5.4 - k * 0.9 && q > 1.6 ? t % 2.6 < 0.7 ? 'brown' : ['wood', 'red', 'wood'][k] : null;
  }
  if (r === 1) {                                        // (a gear and a spoked wheel, standing)
    const x = u - 9, v = t - 5.6, q = hypot(x, v);
    if (d > 3 && d < 6 && toothed(x, v, 5.6, 9) && q > 1.2) return q < 2.4 || q > 3.8 ? 'wood' : d < 5 ? 'brown' : null;
    const X = u - 22.5, Q = hypot(X, v); return d > 3 && d < 5.6 && Q < 5.5 && (Q > 4.2 || Q < 1.6 || min(abs(X), abs(v)) < 0.7) ? Q > 4.2 ? 'red' : 'wood' : null;
  }
  // (a bend, a cone and a stepped pulley)
  const x = u - 5, v = t - 0.2, q = hypot(x - 0.4, v);
  if (u < 13 && abs(z) < 2.2 && q > 3.4 && q < 7.4 && x > 0) return abs(q - 5.4) < 2 ? v < 1.2 || x < 1.2 ? 'brown' : 'wood' : null;
  if (hypot(u - 18, z) < 3.6 - t * 0.36 && t < 9) return abs(t - 4.4) < 0.7 ? 'red' : 'wood';
  const p = hypot(u - 26, z); return t < 8.4 && p < (t < 3 ? 3.4 : t < 5.6 ? 2.6 : 1.8) ? t % 2.8 < 0.7 ? 'brown' : 'wood' : null;
}
// a steel bunker with coal heaped up to its rim, a hatch at its foot, embers there, and a shovel
function coal(u, y, d) {
  const e = min(u - 0.5, 39 - u);
  // (the shovel, leaning on the wall beside it)
  if (u > 40) { const x = u - 43.6, at = 8 - y * 0.23; return y < 8 ? abs(x) < 3 - (y < 2 ? 1 - y * 0.5 : 0) && abs(d - at) < 0.9 ? 'iron' : null : y < 27 ? abs(x) < 0.8 && abs(d - at) < 0.9 ? 'wood' : null : y < 29 && abs(x) < 2.4 && abs(d - 1.6) < 0.9 ? 'wood' : null; }
  if (e < 0) return null;
  const front = y < 13 ? 11 : 11 + (y - 13) * 0.5;       // (it leans out towards the top)
  if (y > 19) {
    const h = 20 + 7.2 * (1 - ((u - 19.5) / 19) ** 2) * (1 - max(0, d - 4) * 0.08) + chance(u / 2, 3, d / 2) * 1.6;
    if (e > 1.2 && d < 12.6 && y < h) { const k = chance(u / 2, y / 2, d / 2); return k > 0.86 ? 'gray' : 'dark'; }
    return y < 20.4 && (e < 1.4 || d < 1 || d > 12.6) && d < 14.5 ? 'iron' : null;
  }
  if (abs(u - 19.7) < 7 && y < 10 && y > 1 && d > 6) {   // (the hatch, and what has run out of it)
    if (abs(u - 19.7) > 5.8 || y > 8.8) return d < 13 ? 'iron' : null;
    const h = 7.4 - (d - 6) * 0.72; return y < h + chance(u / 2, 1, d / 2) * 1.4 && d < 15 ? chance(u / 2, y / 2, d / 2) > 0.8 ? 'orangelight' : 'dark' : null;
  }
  if (d > front + 0.8) return null;
  if (y < 1) return e > 1.5 && d < 10 ? 'dark' : null;
  const rib = abs((u - 0.5) % 9.6 - 4.8) > 4, seam = abs(y - 13) < 0.7;
  return d > front ? rib || seam ? 'iron' : null : seam || e < 1 ? 'iron' : d > front - 1.2 && (abs(y - 11.6) < 0.5 || abs(y - 14.6) < 0.5) && u % 2.4 < 1 ? 'gold' : 'gray';
}
// pipes up the wall with red handwheels, a main along the foot, and two dials
function valves(u, y, d) {
  const z = d - 5;
  if (y < 11) { const q = hypot(y - 5.6, z); return (u % 23 < 1.6 || u > 46) && q < 5 ? 'gold' : q < 3.8 ? 'copper' : [6, 24, 42].some(a => abs(u - a) < 1.4) && y < 3 && d < 8 ? 'dark' : tee(u, y, z); }
  if (y > 47) return null;
  for (const [i, a] of [8, 24, 40].entries()) {
    const q = hypot(u - a, z), b = [24, 31, 20][i];
    // (the wheel on its stem, and the valve's body)
    if (d > 9.6 && d < 11 && wheel(u - a, y - b, 5.4)) return 'red';
    if (d > 7 && d < 11.8 && hypot(u - a, y - b) < 0.9) return 'iron';
    if (hypot(u - a, y - b, z) < 3.6) return 'gold';
    if (q < 3.1 && (y > 44 && y < 46 || abs(abs(y - b) - 4.4) < 0.8)) return 'gold';
    if (q < 2.2) return i === 1 ? 'iron' : 'copper';
  }
  // (a cross pipe between them, with the dials on it)
  if (hypot(y - 39, z) < 1.3 && u > 8 && u < 40) return 'copper';
  for (const a of [16, 32]) { if (d > 4 && d < 7.4 && hypot(u - a, y - 39) < 3.7) return d > 6.4 ? dial(u - a, y - 39, 3.7) : 'gold'; }
  return d < 1 && (abs(y - 39) < 1 || abs(y - 15) < 1) && u > 2 && u < 46 ? 'dark' : null;
}
const tee = (u, y, z) => y > 8 && [8, 24, 40].some(a => hypot(u - a, z) < 3) ? 'gold' : null;

// ---------------------------------------------------------------- a modern factory
// a control cabinet: a slanted panel of lit switches, a screen and two dials over a door with a hazard foot
function cabinet(u, y, d) {
  const e = min(u - 1, 31 - u);
  if (e < 0 || y > 45) return null;
  if (y < 1) return e > 1 && d < 11 ? 'dark' : null;
  const front = y > 20 && y < 29 ? 12 - (y - 20) * 0.34 : y >= 29 ? 9 : 12, t = d - front + 1;
  if (d > front + 1) return null;
  const edge = e < 1.2 || y > 43.8;
  if (y < 4.6) return t > 0 && t < 1 ? (u + y) % 5 < 2.5 ? 'yellow' : 'dark' : t < 0 ? 'gray' : null;
  if (y < 20) {                                          // (two doors, with slots and a handle each)
    if (t > 1) return abs(abs(u - 16) - 2) < 0.7 && y > 10 && y < 15 ? 'iron' : null;
    return t > 0 && (abs(u - 16) < 0.5 || y > 19.2) ? null : t > 0 && y > 16 && floor(y) % 2 && abs(abs(u - 16) - 8) < 4 ? 'dark' : 'ash';
  }
  if (y < 29) {                                          // (the slope: rows of switches, some of them lit)
    if (t < 1) return edge ? 'ash' : 'gray';
    const c = floor((u - 3) / 3.3), r = floor((y - 21) / 2.6), a = (u - 3) % 3.3, b = (y - 21) % 2.6;
    if (c < 0 || c > 7 || r < 0 || r > 2 || a > 2.1 || b > 1.6 || y < 21) return null;
    return ['greenlight', 'pale', 'amberlight', 'pale', 'pale', 'redlight', 'bluelight', 'pale'][(c * 3 + r * 5) % 8];
  }
  if (t < 0) return 'ash';
  if (t > 1) return edge || y > 41 ? null : hypot(u - 25, y - 37.6) < 2.6 || hypot(u - 25, y - 31.8) < 2.6 ? dial(u - 25, y - (y > 34.6 ? 37.6 : 31.8), 2.6) : null;
  if (u > 4 && u < 20.6 && y > 30 && y < 41) {           // (a curve on the screen)
    if (min(u - 4, 20.6 - u, y - 30, 41 - y) < 1) return 'dark';
    const w = floor(u - 5), h = floor(35.4 + 2.8 * sin(w * 0.75) + sin(w * 1.7)); return floor(y) === h ? 'line' : (floor(y) === 32 || w % 5 === 4) ? 'gray' : 'dark';
  }
  return y > 41.6 && y < 43 && abs(u - 16) < 10 ? 'accent' : 'ash';
}
// a conveyor with parts on it, running through a lit scanner
function conveyor(u, y, d) {
  const z = d - 7.5;
  if (y < 8) { if ([5, 24, 43].some(a => abs(u - a) < 1.1) && abs(abs(z) - 5) < 1.1) return y < 1 ? 'dark' : 'ash'; return y > 3 && y < 4.4 && abs(abs(z) - 5) < 0.7 && u > 5 && u < 43 ? 'ash' : null; }
  if (y < 12.4) {
    if (abs(z) > 5.4) return abs(z) < 6.6 && y > 8.6 ? y > 10 && y < 11 && z > 0 ? (floor(u / 3) % 2 ? 'yellow' : 'dark') : 'ash' : null;
    for (const a of [2.6, 45.4]) if (hypot(u - a, y - 10) < 2.2) return hypot(u - a, y - 10) < 0.9 ? 'iron' : 'dark';
    if (u < 2.6 || u > 45.4) return null;
    return y > 11.2 || y < 8.8 ? 'dark' : hypot(u % 5 - 2.5, y - 10) < 1.1 ? 'iron' : null;
  }
  // (the scanner's arch over the middle)
  const x = abs(u - 24);
  if (x < 5 && y < 28 && (abs(z) > 5.4 && abs(z) < 7 || y > 24.6 && abs(z) < 7)) return x > 3.8 || abs(z) > 6 || y > 27 ? y > 25.4 && y < 26.6 && z > 6 ? 'greenlight' : 'pale' : 'line';
  if (x < 5 && y < 30 && y > 28 && abs(z) < 2 && x < 2) return 'amberlight';
  // (the parts: a gear blank, two housings and a block)
  const t = y - 12.4, q = hypot(u - 10, z);
  if (t < 6 && q < 4.2 && q > 1.3) return t > 2 && q > 2.8 ? null : 'copper';
  if (box(u, t, z, 20.6, 27.4, 0, 5, -3.2, 3.2)) return t > 4 && hypot(u - 24, z) < 2 ? 'dark' : min(u - 20.6, 27.4 - u) < 1 ? 'iron' : 'accent';
  if (box(u, t, z, 34, 41, 0, 5, -3.2, 3.2)) return t > 4 && hypot(u - 37.5, z) < 2 ? 'dark' : min(u - 34, 41 - u) < 1 ? 'iron' : 'accent';
  return null;
}
// a tool trolley: drawers in the accent colour on four castors, tools in its tray, and a pegboard behind
function trolley(u, y, d) {
  const e = min(u - 3, 29 - u);
  if (y > 21 && d < 1) return e > 0 && y < 31.5 ? min(e, 31.5 - y) < 1 ? 'dark' : floor(u) % 3 === 1 && floor(y) % 3 === 1 ? 'dark' : 'ash' : null;
  if (y > 21 && d < 2.4) {                               // (a spanner, a square and pliers on the board)
    const a = u - 9, t = y - 23.4;
    if (abs(a) < 0.8 && t > 1 && t < 5.4 || hypot(a, t) < 1.7 && !(abs(a) < 0.6 && t < 0.4) || hypot(a, t - 6) < 1.7 && !(abs(a) < 0.6 && t > 5.6)) return 'iron';
    if (u > 14 && u < 15.4 && y > 23 && y < 30 || u > 14 && u < 19 && y > 23 && y < 24.4) return 'iron';
    const p = abs(u - 23.4), s = 30 - y; return s > 0 && s < 7.4 && abs(p - (s < 2.6 ? 0.7 : (s - 2.6) * 0.45 + 0.3)) < 0.7 ? s < 2.8 ? 'iron' : 'red' : null;
  }
  if (e < 0 || d < 1 || d > 13.4) return null;
  if (y < 3) return hypot(abs(u - 16) - 10.4, y - 1.5) < 1.5 && (d < 4 || d > 9.4 && d < 12) ? 'dark' : null;
  if (y < 18) {
    if (y < 4 || e < 1) return d < 12.4 ? 'gray' : null;
    if (d < 11.4) return 'gray';
    const r = [4, 9.4, 13, 15.6, 18], i = r.findIndex((q, k) => y >= q && y < r[k + 1]), t = y - r[i], h = r[i + 1] - r[i];
    return t < 0.6 ? null : d < 12.4 ? 'accent' : abs(t - h + 0.9) < 0.6 && abs(u - 16) < 8 ? 'iron' : null;
  }
  if (y < 20.4) return min(e, d - 1, 12.4 - d) < 1 && d < 12.4 ? 'gray' : y < 19 && d < 12.4 ? 'dark' : d > 5 && d < 6.4 && u > 6 && u < 18 ? 'iron' : hypot(u - 23, d - 7) < 2 ? 'orange' : d > 8.4 && d < 9.8 && u > 8 && u < 16 ? u < 11 ? 'red' : 'iron' : null;
  return y < 22.4 && hypot(u - 23, d - 7) < 2 ? y > 21.6 ? 'pale' : 'orange' : null;
}
// four gas bottles chained in a rack
function bottles(u, y, d) {
  const e = min(u - 0.5, 31.5 - u);
  if (e < 0) return null;
  if (y < 1.6) return d < 12.5 ? d > 11.4 ? (floor(u / 2) % 2 ? 'yellow' : 'dark') : 'gray' : null;
  if (e < 1.2 && d < 11.6) return y < 34 && (d < 1.4 || d > 10.2 || abs(y - 32.6) < 1.2 || abs(y - 14) < 0.8) ? 'gray' : null;
  if (d < 1) return abs(y - 14) < 1.2 || abs(y - 32.6) < 1.2 ? 'gray' : null;
  const i = floor((u - 1.6) / 7.2), x = u - 1.6 - 7.2 * i - 3.6, q = hypot(x, d - 5);
  if (i < 0 || i > 3) return null;
  // (the chain across, and a label on each)
  if (d > 7.6 && d < 9.4 && abs(y - 20 + (1 - (x / 3.6) ** 2) * 1.2) < 1) return u % 2 < 1.2 ? 'iron' : 'dark';
  const R = y < 28 ? 3.3 : y < 32 ? 3.3 * Math.sqrt(max(0, 1 - ((y - 28) / 4.6) ** 2)) : y < 34 ? 1.1 : 0;
  if (q < R) return y > 26 && y < 32 ? ['red', 'sky', 'lime', 'orange'][i] : y > 32 ? 'gold' : d > 7.4 && abs(x) < 1.6 && y > 9 && y < 14 ? 'yellow' : ['ash', 'pale', 'gray', 'ash'][i];
  if (y > 34 && y < 35.4 && q < 2.1) return 'dark';                       // (its tap)
  return i === 1 && y > 32.6 && y < 33.8 && d > 5 && d < 9 && abs(x) < 0.6 ? 'gold' : i === 1 && d > 7.6 && d < 9.4 && hypot(x, y - 34.6) < 2.2 ? dial(x, y - 34.6, 2.2) : null;
}
// pipes in rows: two mains with flanges and coloured bands, three drops with levers, and a small pump
function manifold(u, y, d) {
  const z = d - 4.6;
  for (const [b, ink] of [[42, 'bluelight'], [34, 'greenlight']]) {
    const q = hypot(y - b, z);
    if (q < 3.6) { if ([1, 16, 32, 47].some(a => abs(u - a) < 1)) return 'gray'; if (q < 2.6) return abs(u - 24) < 1.4 ? ink : [8.6, 39.4].some(a => abs(u - a) < 1.2) ? ink === 'bluelight' ? 'sky' : 'lime' : 'pale'; }
  }
  for (const [i, a] of [8, 24, 40].entries()) {
    const q = hypot(u - a, z), top = i === 1 ? 34 : 42, b = 24;
    if (y > 8 && y < top) {
      if (q < 3 && (abs(y - 29.4) < 0.8 || abs(y - 18.6) < 0.8 || y < 9.6)) return 'gray';
      if (hypot(u - a, (y - b) * 0.9, z) < 3.2) return 'accent';
      if (q < 1.9) return 'ash';
    }
    // (the lever of its valve, open or shut)
    if (d > 7 && d < 8.8 && (i === 1 ? abs(y - b) < 0.9 && u > a - 1 && u < a + 6 : abs(u - a) < 0.9 && y > b - 1 && y < b + 6)) return 'yellow';
    if (d > 6 && d < 8.8 && hypot(u - a, y - b) < 0.9) return 'iron';
  }
  // (the pump they run down to, on its foot, with a gauge)
  if (y < 1.4) return u > 3 && u < 45 && d < 13 ? 'dark' : null;
  if (y < 9) {
    const q = hypot(y - 5.4, z);
    if (u > 4 && u < 44 && q < 3.6) return [5, 16, 32, 43].some(a => abs(u - a) < 1) ? 'gray' : q < 3 ? u > 17 && u < 31 ? 'accent' : 'ash' : u > 18 && u < 30 && u % 2 < 1 ? 'accent' : null;
    return y < 3 && [10, 38].some(a => abs(u - a) < 2) && d < 9 ? 'gray' : null;
  }
  return d > 6 && d < 8 && hypot(u - 16, y - 13.6) < 3 ? dial(u - 16, y - 13.6, 3) : hypot(u - 16, z) < 0.9 && y < 12 || y > 12.8 && y < 14.2 && abs(u - 16) < 0.8 && d < 7 ? 'iron' : null;
}

export const WORKS_FURNITURE = { moulds: [3, 2, moulds], anvil: [2, 2, anvil], patterns: [2, 3, patterns], coal: [3, 2, coal], valves: [3, 3, valves],
  cabinet: [2, 3, cabinet], conveyor: [3, 2, conveyor], trolley: [2, 2, trolley], bottles: [2, 3, bottles], manifold: [3, 3, manifold] };
// what comes first in a factory's rooms, by their names: [in a foundry, in a modern factory]
export const WORKS_ROOMS = [[/boiler/i, ['coal', 'boiler', 'valves'], ['manifold', 'cabinet']], [/pattern|drawing/i, ['patterns'], ['cabinet', 'trolley']], [/cast|foundry|forge|smelt|ore/i, ['moulds', 'anvil'], ['conveyor', 'bottles']], [/power|control|test/i, ['gauges', 'valves'], ['cabinet']],
  [/fluid|process|pump|chem/i, ['valves', 'boiler'], ['manifold', 'vats']], [/stor|warehouse|loading/i, ['crates', 'patterns'], ['crates', 'bottles']], [/assembl|machine|shop|repair/i, ['anvil', 'tools'], ['trolley', 'conveyor']], [/locker/i, ['lockers'], ['lockers']]];
