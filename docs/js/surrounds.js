// What can run round the whole plot (the ground for it: yardworks.js surroundRing): pylons with arcs of light from one to the next, an ore
// railway with its train and loading tower, or a canal of glowing coolant with weirs, sluice gates and pump houses. All of whole blocks; with
// fine detail the arcs, the rails and the falls are drawn thin (features.js). Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ringAt } from './yardworks.js';

const { abs, max, min, floor, ceil, round, hypot, sin, PI } = Math;
export const PYLON_HIGH = 13;                            // (blocks over the ground, to where the arcs leave it)
export const SURROUND_TOP = { pylons: 18, railway: 12, canal: 8 };
const noise = (i, k) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return (x - floor(x)) * 2 - 1; };

// a side of the ring: how long it is, and the place t along it and d in from the edge
const SIDES = ['N', 'S', 'W', 'E'];
const far = (s, W, L) => s === 'N' || s === 'S' ? W : L;
export const placeOn = (s, W, L, t, d) => s === 'N' ? [t, d] : s === 'S' ? [t, L - 1 - d] : s === 'W' ? [d, t] : [W - 1 - d, t];

// ---- pylons: one in each corner, one either side of every way in, and others between, evenly spaced; alike from both ends of a side
export function pylonsOn(n, gates) {
  const a = 2, b = n - 3, stay = gates.flatMap(([lo, hi]) => [lo - 3, hi + 3]).filter(t => t >= a + 6 && t <= b - 6), fixed = [a, ...stay, b].sort((p, q) => p - q), out = [];
  fixed.forEach((t, i) => {
    out.push(t); const e = fixed[i + 1]; if (e == null || gates.some(([lo, hi]) => t < lo && e > hi)) return;
    let k = max(1, round((e - t) / 15)); if (k % 2 === 0 && (e - t) % 2) k--;       // (one in the middle only where there is a middle)
    for (let j = 1; j < k; j++) out.push(j <= k / 2 ? t + round(j * (e - t) / k) : e - round((k - j) * (e - t) / k));
  });
  return [...new Set(out)].filter(t => !gates.some(([lo, hi]) => t >= lo - 1 && t <= hi + 1)).sort((p, q) => p - q);
}
// how far an arc is above the pylons' tops and to the side of them, s blocks along a span of n (alike from both ends)
export function arcAt(s, n) {
  const m = min(s, n - s), step = 1.6, i = floor(m / step), f = m / step - i, half = n / 2, amp = min(1, m / 2) * min(1, 0.35 + (half - m) / 2);
  const at = k => (1 - f) * noise(i, k + n) + f * noise(i + 1, k + n);
  return [1.9 * sin(PI * m / n) + at(1) * 1.15 * amp, at(2) * 0.9 * amp];
}
function pylon(put, x, z, F, lamps) {
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
    put(x + a, F, z + c, 'base'); put(x + a, F + 1, z + c, 'base'); if (!a || !c) put(x + a, F + 2, z + c, a || c ? 'accent' : 'base');
  }
  for (let y = F + 2; y < F + PYLON_HIGH; y++) put(x, y, z, y > F + 9 ? 'frame' : 'pillar');
  // the coil: discs that get closer together to the top, with a line of light between the upper ones
  for (const y of [5, 7, 9, 10]) for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + a, F + y, z + c, y === 9 ? 'glow' : 'accent');
  // its head: a ring round a bright core
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { if (a || c) put(x + a, F + PYLON_HIGH - 1, z + c, 'frame'); if (!a || !c) put(x + a, F + PYLON_HIGH, z + c, a || c ? 'glow' : lamps ? 'light' : 'glow'); }
  put(x, F + PYLON_HIGH + 1, z, 'frame');
}
function pylons({ W, L, F, c, put, lamps, fine }) {
  const arcs = [], done = new Set(), feet = [];
  for (const s of SIDES) {
    const n = far(s, W, L), ts = pylonsOn(n, c.gates[s]);
    ts.forEach((t, i) => {
      const [x, z] = placeOn(s, W, L, t, 2); if (!done.has(x + W * z)) { done.add(x + W * z); feet.push([x, z]); }
      const e = ts[i + 1]; if (e == null) return;
      arcs.push({ s, from: t, n: e - t });
    });
    // the cable that feeds them: a line of light in the paving between two pylons
    for (let t = 0; t < n; t++) for (let d = 0; d < c.wide; d++) {
      const [x, z] = placeOn(s, W, L, t, d), q = ringAt(c, W, L, x, z); if (!q || q.side !== s) continue;
      put(x, F, z, q.gate ? 'path' : d === 2 ? 'glow' : d === 1 || d === 3 ? 'frame' : 'yard');
    }
  }
  for (const [x, z] of feet) pylon(put, x, z, F, lamps);
  if (!fine) for (const a of arcs) {
    let last = null;
    for (let i = 2; i <= a.n - 2; i++) {
      const [up] = arcAt(i, a.n), y = F + PYLON_HIGH + round(up), lo = last == null ? y : min(y, last + 1), hi = last == null ? y : max(y, last - 1), [x, z] = placeOn(a.s, W, L, a.from + i, 2);
      for (let h = min(lo, hi); h <= max(lo, hi); h++) put(x, h, z, 'glow'); last = y;
    }
  }
  return { arcs, n: feet.length };
}

// ---- the railway: how far in from the edge the track is at a place, with the corners rounded
const R = 11;
export function trackAt(W, L, x, z) {
  const a = min(x, W - 1 - x), b = min(z, L - 1 - z); return a < R && b < R ? R - hypot(R - a, R - b) : min(a, b);
}
const TRAIN = 27;                                        // (an engine 7 long and four wagons of 4, a block apart)
function railway({ W, L, F, c, put, lamps, fine, axes, seed }) {
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const q = ringAt(c, W, L, x, z), d = trackAt(W, L, x, z); if (q?.gate && d > 4.5) put(x, F, z, 'path'); if (!q || d < -0.5 || d > 4.5) continue;
    const e = round(d), ns = q.side === 'N' || q.side === 'S', t = abs(q.t - (far(q.side, W, L) - 1) / 2), corner = min(x, W - 1 - x) < R && min(z, L - 1 - z) < R;
    const rail = e === 1 || e === 3;
    if (q.gate) { put(x, F, z, rail ? 'frame' : 'path'); continue; }
    // (sleepers right across under thin rails; between rails of whole blocks without fine detail)
    put(x, F, z, rail && !fine ? 'frame' : e === 0 || e === 4 ? !corner && lamps && floor(t) % 8 === 4 ? 'light' : 'base' : (corner ? min(x, W - 1 - x) + min(z, L - 1 - z) : floor(t)) % 2 ? 'pillar' : 'yard');
  }
  // a signal at each side of a way in, its lamp turned to the track
  for (const s of SIDES) for (const [lo, hi] of c.gates[s]) for (const t of [lo - 1, hi + 1]) {
    const [x, z] = placeOn(s, W, L, t, 0);
    put(x, F, z, 'base'); for (let y = 1; y <= 3; y++) put(x, F + y, z, 'frame'); put(x, F + 4, z, lamps ? 'light' : 'accent'); put(x, F + 5, z, 'frame');
  }
  // the train on the longest straight stretch between two ways in (one on each side of a line the plan mirrors on)
  let best = null;
  for (const s of ['S', 'N', 'E', 'W']) {
    const n = far(s, W, L), ax = s === 'N' || s === 'S' ? 'x' : 'z', end = axes.includes(ax) ? floor(n / 2) - 2 : n - R - 2; let a = R + 1;
    for (const [lo, hi] of [...c.gates[s], [end + 1, end + 1]]) { const z = min(end, lo - 3); if (z - a + 1 > (best ? best.len : 0)) best = { s, a, len: z - a + 1 }; a = max(a, hi + 3); }
  }
  const twin = { N: 'S', S: 'N', W: 'E', E: 'W' }, wagons = best ? max(-1, min(4, floor((best.len - 7) / 5))) : -1; if (wagons < 0) return { train: 0 };
  const long = 7 + 5 * wagons, images = [[best.s, false]], ns = best.s === 'N' || best.s === 'S';
  if (axes.includes(ns ? 'z' : 'x')) images.push([twin[best.s], false]);
  if (axes.includes(ns ? 'x' : 'z')) images.push(...images.map(([s]) => [s, true]));
  const from = best.a + floor((best.len - long) / 2);
  for (const [s, turned] of images) {
    const n = far(s, W, L), p = (u, d, y, name) => { const t = from + u, [x, z] = placeOn(s, W, L, turned ? n - 1 - t : t, d); put(x, F + y, z, name); };
    train(p, wagons, lamps, seed); if (wagons) tower(p, 7 + 5 * (wagons - 1) + 3, lamps, wagons);
  }
  return { train: images.length, wagons };
}
function train(p, wagons, lamps, seed) {
  // the engine: a low body, a cab at the back and a lamp on its nose
  for (let u = 0; u < 7; u++) for (let d = 1; d <= 3; d++) {
    p(u, d, 1, d !== 2 && (u === 1 || u === 5) ? 'pillar' : 'frame');
    if (u < 6) { p(u, d, 2, u === 0 ? d === 2 ? 'frame' : lamps ? 'light' : 'glass' : d === 2 ? 'accent' : 'support'); if (u && u < 4 && d === 2) p(u, d, 3, 'accent'); }
    if (u > 3) { p(u, d, 2, 'accent'); p(u, d, 3, u === 5 && d === 2 ? 'air' : 'glass'); p(u, d, 4, 'frame'); }
  }
  p(2, 2, 4, 'frame');
  for (let w = 0; w < wagons; w++) {
    const a = 8 + 5 * w; p(a - 1, 2, 1, 'frame');
    for (let u = 0; u < 4; u++) for (let d = 1; d <= 3; d++) {
      p(a + u, d, 1, d !== 2 && (u === 0 || u === 3) ? 'pillar' : 'frame');
      const rim = d !== 2 || u === 0 || u === 3; p(a + u, d, 2, rim ? w % 2 ? 'base' : 'accent' : 'yard');
      if (!rim) p(a + u, d, 3, (u + w + seed) % 2 ? 'glow' : 'yard');
    }
  }
}
// the loading tower: a hopper on legs over the last wagon, and a platform with a ladder of lamps beside it
function tower(p, u, lamps, wagons) {
  for (let a = -2; a <= 2; a++) for (let d = 0; d <= 4; d++) {
    const edge = abs(a) === 2 && (d === 0 || d === 4);
    if (edge) for (let y = 1; y <= 5; y++) p(u + a, d, y, 'frame');
    for (const y of [6, 7, 8]) { const wall = abs(a) === 2 || d === 0 || d === 4; if (wall) p(u + a, d, y, y === 7 && (abs(a) === 2 ? d === 2 : a === 0) ? 'accent' : y === 6 ? 'base' : 'wall'); else if (y < 8) p(u + a, d, y, 'yard'); }
    p(u + a, d, 9, 'frame');
  }
  for (let a = -1; a <= 1; a++) for (let d = 1; d <= 3; d++) if (!a || d === 2) p(u + a, d, 5, a || d !== 2 ? 'base' : lamps ? 'light' : 'glow');
  for (let a = -min(9, 5 * wagons - 1); a <= 2; a++) for (let d = 5; d <= 6; d++) { p(u + a, d, 0, 'base'); p(u + a, d, 1, d === 5 ? (a & 3) === 1 && lamps ? 'light' : 'accent' : 'path'); }
}

// ---- the canal: water over a bed of light, high near the corners and a block lower along the middle of each side, a weir and a sluice gate
// where it steps, and a pump house over each corner. held in by its kerbs, its bed and the weirs, so nothing spills
export function weirsOn(n, gates, wide) {
  const at = max(wide + 5, round(n / 4)), clash = t => gates.some(([lo, hi]) => t >= lo - 3 && t <= hi + 3);
  for (let k = 0; at + k < n / 2 - 3 || at - k > wide + 2; k++) for (const t of [at + k, at - k]) if (t > wide + 2 && t < n / 2 - 3 && !clash(t) && !clash(n - 1 - t)) return t;
  return null;
}
function canal({ W, L, F, c, put, lamps }) {
  const D = c.wide - 1, falls = []; let wet = 0;
  for (const s of SIDES) {
    const n = far(s, W, L), weir = weirsOn(n, c.gates[s], c.wide);
    for (let t = 0; t < n; t++) for (let d = 0; d <= D; d++) {
      const [x, z] = placeOn(s, W, L, t, d), q = ringAt(c, W, L, x, z); if (!q || q.side !== s) continue;
      const m = min(t, n - 1 - t), kerb = d === 0 || d === D, low = weir != null && m > weir, dam = weir === m;
      if (kerb) { put(x, F - 2, z, 'base'); put(x, F - 1, z, 'base'); put(x, F, z, q.gate ? 'path' : lamps && m % 7 === 3 ? 'light' : 'base'); continue; }
      put(x, F - 2, z, 'glow');
      if (dam) { put(x, F - 1, z, 'base'); put(x, F, z, 'frame'); continue; }
      put(x, F - 1, z, 'water'); wet++;
      if (q.gate) put(x, F, z, 'path'); else if (low) put(x, F, z, 'air'); else { put(x, F, z, 'water'); wet++; }
    }
    // (handrails along a bridge)
    for (const [lo, hi] of c.gates[s]) for (const t of [lo, hi]) for (let d = 1; d < D; d++) { const [x, z] = placeOn(s, W, L, t, d); put(x, F + 1, z, 'rail'); }
    if (weir != null) for (const t of [weir, n - 1 - weir]) {
      // the sluice: posts on the kerbs, a beam with its winding gear, and the gate drawn half up
      for (const d of [0, D]) for (let y = 0; y <= 5; y++) { const [x, z] = placeOn(s, W, L, t, d); put(x, F + y, z, y === 0 ? 'base' : 'frame'); }
      for (let d = 0; d <= D; d++) { const [x, z] = placeOn(s, W, L, t, d); put(x, F + 5, z, 'frame'); if (d && d < D) { put(x, F + 4, z, 'accent'); if (d === D / 2) put(x, F + 6, z, lamps ? 'light' : 'accent'); if (d === D / 2 - 1 || d === D / 2 + 1) put(x, F + 6, z, 'base'); } }
      falls.push({ s, t, to: t < n / 2 ? 1 : -1 });
    }
  }
  // the pump houses
  for (const X of [0, W - c.wide]) for (const Z of [0, L - c.wide]) for (let a = 0; a <= D; a++) for (let b = 0; b <= D; b++) {
    const x = X + a, z = Z + b, ea = a === 0 || a === D, eb = b === 0 || b === D, mid = a === D / 2 && b === D / 2, near = max(abs(a - D / 2), abs(b - D / 2));
    if (ea && eb) for (let y = 0; y <= 4; y++) put(x, F + y, z, 'pillar');
    else if (ea || eb) { put(x, F + 4, z, 'accent'); }
    put(x, F + 5, z, near === D / 2 ? 'frame' : 'base'); if (near < D / 2) put(x, F + 6, z, near === D / 2 - 1 ? 'base' : 'accent');
    if (near <= 1 && !(ea || eb)) for (let y = -1; y <= 4; y++) if (mid || y < 1 === false && (a === D / 2 || b === D / 2) && (y === 1 || y === 3)) put(x, F + y, z, mid ? 'pillar' : y === 3 && lamps ? 'light' : 'accent');
    if (mid) put(x, F + 7, z, lamps ? 'light' : 'accent');
  }
  return { falls, wet };
}

// lays it with put(x, y, z, name), where name is a part of the palette, 'glow', 'water' or 'air'; gives what fine detail draws on it
export const laySurround = q => ({ kind: q.c.kind, ...(q.c.kind === 'pylons' ? pylons : q.c.kind === 'railway' ? railway : canal)(q) });

// ---- the thin parts, cell by cell: draw(what, x, y, z, key, f(e, b, g)) with e, b, g in sixteenths across, up and along the cell
export function planSurround({ q, c, W, L, F, draw }) {
  if (q.kind === 'pylons') {
    // an arc with a thinner one twisted round it, in steps of 2 for fewer tiles. at(n, u): the middles near u sixteenths along a span of n: [up, aside, how thick]
    const seen = new Map(), at = (n, u) => {
      let of = seen.get(n), r; if (!of) seen.set(n, of = []); if (r = of[u]) return r; r = of[u] = [];
      for (const du of [-1.5, 0, 1.5]) { const s = (u + du) / 16; if (s < 1.2 || s > n - 1.2) continue; const [up, side] = arcAt(s, n); r.push([16 * up, 16 * side, 2.1], [16 * (up * 0.55 - 0.2), -16 * side, 1.5]); }
      return r;
    };
    for (const a of q.arcs) for (let i = 1; i < a.n; i++) {
      const ns = a.s === 'N' || a.s === 'S', out = a.s === 'S' || a.s === 'E', all = Array.from({ length: 8 }, (_, e) => at(a.n, 16 * i + 2 * e - 7)).flat();
      for (let y = -2; y <= 3; y++) for (let w = -1; w <= 1; w++) {
        if (!all.some(([h, l, r]) => abs(h - 16 * y) < 8 + r && abs(l - 16 * w) < 8 + r)) continue;
        const [x, z] = placeOn(a.s, W, L, a.from + i, 2 + w);
        draw('Arc', x, F + PYLON_HIGH + y, z, `arc|${a.s}|${a.n}|${i}|${y}|${w}`, (e0, b0, g0) => {
          const [e, b, g] = [e0, b0, g0].map(q => (q & ~1) - 7), Y = 16 * y + b, V = (out ? -1 : 1) * (ns ? g : e) + 16 * w;
          for (const [h, l, r] of at(a.n, 16 * i + (ns ? e : g))) if ((Y - h) ** 2 + (V - l) ** 2 < r * r) return 'glow';
          return null;
        });
      }
    }
  }
  if (q.kind === 'railway') for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const s = ringAt(c, W, L, x, z), d0 = trackAt(W, L, x, z); if (!s || s.gate || d0 < 0 || d0 > 4.4) continue;
    const corner = min(x, W - 1 - x) < R && min(z, L - 1 - z) < R, ns = s.side === 'N' || s.side === 'S', e0 = round(d0);
    if (!corner && e0 !== 1 && e0 !== 3) continue;
    const r = 16 * R + 8;
    draw('Rail', x, F + 1, z, corner ? `rail|${x * 2 < W}|${z * 2 < L}|${min(x, W - 1 - x)}|${min(z, L - 1 - z)}` : `rail|${ns}`, (e, b, g) => {
      const px = min(16 * x + e + 0.5, 16 * W - 16 * x - e - 0.5), pz = min(16 * z + g + 0.5, 16 * L - 16 * z - g - 0.5), v = corner ? 16 * R + 8 - hypot(max(0, r - px), max(0, r - pz)) : ns ? pz : px, o = min(abs(v - 24), abs(v - 56));
      return b < 1 && o < 3 || b >= 1 && b < 3 && o < 1 || b === 3 && o < 2 ? 'body' : null;
    });
  }
  if (q.kind === 'canal') for (const f of q.falls) for (let d = 1; d < c.wide - 1; d++) {
    const [x, z] = placeOn(f.s, W, L, f.t + f.to, d), ns = f.s === 'N' || f.s === 'S';
    draw('Coolant fall', x, F, z, `fall|${ns}|${f.to}|${d % 2}`, (e, b, g) => { const u = f.to > 0 ? (ns ? e : g) : 15 - (ns ? e : g), w = ns ? g : e, bow = [5, 5, 4, 2][b >> 2]; return u >= bow && u < bow + 2 ? w > 5 && w < 10 ? 'glow' : 'water' : null; });
  }
}
