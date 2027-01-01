// What can run round the whole plot (the ground for it: yardworks.js surroundRing): pylons with arcs of light from one to the next, an ore
// railway with its train and loading tower, or a canal of glowing coolant with weirs, sluice gates and pump houses. All of whole blocks; with
// fine detail the arcs, the rails and the falls are drawn thin (features.js). Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { ringAt } from './yardworks.js';
import { shapesAlong } from './shapes.js';
import { artOf, RIM } from './surround-art.js';

const { abs, max, min, floor, ceil, round, hypot, sin, PI } = Math;
export const PYLON_HIGH = 1 + (RIM >> 4);                // (blocks over the ground, to where the arcs leave it)
export const SURROUND_TOP = { pylons: 18, railway: 13, canal: 13 };
const noise = (i, k) => { const x = sin(i * 127.1 + k * 311.7) * 43758.5453; return (x - floor(x)) * 2 - 1; };

// a side of the ring: how long it is, and the place t along it and d in from the edge
const SIDES = ['N', 'S', 'W', 'E'];
const far = (s, W, L) => s === 'N' || s === 'S' ? W : L;
export const placeOn = (s, W, L, t, d) => s === 'N' ? [t, d] : s === 'S' ? [t, L - 1 - d] : s === 'W' ? [d, t] : [W - 1 - d, t];

// where a piece stands on a side: its block u along from t0 and d in from the edge. turned: running the other way, on the far half of a mirrored plan
const spot = (s, W, L, t0, turned = false) => ({ s, t0, turned, at: (u, d) => placeOn(s, W, L, turned ? far(s, W, L) - 1 - t0 - u : t0 + u, d) });
const cuttersOn = q => shapesAlong(q.s === 'N' || q.s === 'S', q.turned ? -1 : 1, q.s === 'N' || q.s === 'W' ? 1 : -1);

// ---- pylons: one in each corner, one either side of every way in, and others between, evenly spaced; alike from both ends of a side
export function pylonsOn(n, gates) {
  const a = 2, b = n - 3, stay = gates.flatMap(([lo, hi]) => [lo - 3, hi + 3]).filter(t => t >= a + 6 && t <= b - 6).sort((p, q) => p - q), fixed = [a, b], out = [];
  // (of two that would stand in each other, between two ways in close together, one halfway)
  for (let i = 0; i < stay.length; i++) { const t = stay[i], e = stay[i + 1]; if (e != null && e - t < 5) { i++; if ((t + e) % 2 === 0) fixed.push((t + e) / 2); else if (t + e !== n - 1) fixed.push(t + e < n - 1 ? floor((t + e) / 2) : ceil((t + e) / 2)); } else fixed.push(t); }
  fixed.sort((p, q) => p - q).forEach((t, i) => {
    out.push(t); const e = fixed[i + 1]; if (e == null || gates.some(([lo, hi]) => t < lo && e > hi)) return;
    let k = max(1, round((e - t) / 15)); if (k % 2 === 0 && (e - t) % 2) k--;       // (one in the middle only where there is a middle)
    for (let j = 1; j < k; j++) out.push(j <= k / 2 ? t + round(j * (e - t) / k) : e - round((k - j) * (e - t) / k));
  });
  return [...new Set(out)].filter(t => !gates.some(([lo, hi]) => t >= lo - 2 && t <= hi + 2)).sort((p, q) => p - q);
}
// how far an arc is above the pylons' tops and to the side of them, s blocks along a span of n (alike from both ends)
export function arcAt(s, n) {
  const m = min(s, n - s), step = 1.6, i = floor(m / step), f = m / step - i, half = n / 2, on = max(0, m - 2.4), amp = min(1, on / 1.4) * min(1, 0.35 + (half - m) / 2);
  const at = k => (1 - f) * noise(i, k + n) + f * noise(i + 1, k + n);
  return [1.9 * (half > 2.5 ? sin(PI * min(0.5, on / (n - 4.8))) : 0) + at(1) * 1.15 * amp, at(2) * 0.9 * amp];
}
// one of whole blocks: a stepped plinth, four buttresses, a winding between flanges, a neck of discs and a great ring round a bright head
function pylon(p, k, lamps) {
  const each = f => { for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) f(a, c, max(abs(a), abs(c)), min(abs(a), abs(c)), Math.sign(a), Math.sign(c)); };
  each((a, c, r, q, i, j) => {
    if (r === 2) { p(a, 1, c, 'base', k.wedge(abs(a) === 2 ? -i : 0, abs(a) === 2 ? 0 : -j)); if (!q) { for (let y = 1; y <= 4; y++) p(a, y, c, 'dark'); p(a, 5, c, 'dark', k.wedge(-i, -j)); } if (q === 2) { p(a, 1, c, 'base'); p(a, 2, c, 'steel', k.pipe('y')); p(a, 3, c, 'accent', k.pipe('y')); p(a, 4, c, 'steel', k.ball()); } }
    else {
      p(a, 1, c, 'base');
      for (let y = 2; y <= 8; y++) { const flange = y === 2 || y === 5 || y === 8; p(a, y, c, !r ? 'pillar' : flange ? 'dark' : y === 7 && q === 0 ? 'glow' : y % 2 ? 'accent' : 'support', q === 1 ? k.quarter('y', -i, -j) : null); }
    }
    // the ring: hollow underneath and on top, its corners cut
    if (r === 2) { const cut = q === 2, i2 = abs(a) === 2 ? -i : 0, j2 = abs(a) === 2 ? 0 : -j; if (!cut) p(a, 11, c, 'steel', k.wedge(i2, j2, true)); p(a, 12, c, 'steel', cut ? k.prism(-i, -j) : null); if (!cut) p(a, 13, c, 'steel', k.wedge(i2, j2)); }
    else if (r === 1) { p(a, 12, c, q ? 'dark' : 'glow'); p(a, 13, c, q ? 'steel' : 'glow'); }
  });
  p(0, 9, 0, 'accent', k.pipe('y')); p(0, 10, 0, 'steel', k.pipe('y')); p(0, 11, 0, 'dark'); p(0, 12, 0, 'dark'); p(0, 13, 0, lamps ? 'light' : 'dark'); p(0, 14, 0, 'steel', k.ball()); p(0, 15, 0, 'steel', k.pipe('y', 0.125));
}
function pylons({ W, L, F, c, put, lamps, fine, old }) {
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
  const art = [];
  for (const [x, z] of feet) if (fine) art.push({ name: 'pylon', x: x - 2, z: z - 2, old }); else pylon((a, y, b, name, sh) => put(x + a, F + y, z + b, name, sh), cuttersOn({ s: 'N' }), lamps);
  if (!fine) for (const a of arcs) {
    let last = null;
    for (let i = 3; i <= a.n - 3; i++) {
      const [up] = arcAt(i, a.n), y = F + PYLON_HIGH + round(up), lo = last == null ? y : min(y, last + 1), hi = last == null ? y : max(y, last - 1), [x, z] = placeOn(a.s, W, L, a.from + i, 2);
      for (let h = min(lo, hi); h <= max(lo, hi); h++) put(x, h, z, 'glow'); last = y;
    }
  }
  return { arcs, art, n: feet.length };
}

// ---- the railway: how far in from the edge the track is at a place, with the corners rounded
const R = 11;
export function trackAt(W, L, x, z) {
  const a = min(x, W - 1 - x), b = min(z, L - 1 - z); return a < R && b < R ? R - hypot(R - a, R - b) : min(a, b);
}
const ENGINE = 10, WAGON = 6;                            // (blocks along the track, each with the coupling after it)
function railway({ W, L, F, c, put, lamps, fine, old, axes, seed }) {
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const q = ringAt(c, W, L, x, z), d = trackAt(W, L, x, z); if (q?.gate && d > 4.5) put(x, F, z, 'path'); if (!q || d < -0.5 || d > 4.5) continue;
    const e = round(d), ns = q.side === 'N' || q.side === 'S', t = abs(q.t - (far(q.side, W, L) - 1) / 2), corner = min(x, W - 1 - x) < R && min(z, L - 1 - z) < R;
    const rail = e === 1 || e === 3;
    if (q.gate) { put(x, F, z, rail ? 'dark' : 'path'); continue; }
    // (a bed of stone under the thin track; sleepers between rails of whole blocks without fine detail)
    put(x, F, z, rail && !fine ? 'dark' : e === 0 || e === 4 ? !corner && lamps && floor(t) % 8 === 4 ? 'light' : 'base' : !fine && (corner ? min(x, W - 1 - x) + min(z, L - 1 - z) : floor(t)) % 2 ? 'pillar' : 'gravel');
  }
  // a signal at each side of a way in, its lamp turned to the track
  const art = [];
  for (const s of SIDES) for (const [lo, hi] of c.gates[s]) for (const e of [0, 1]) {
    // (the barrier beside its mast, away from the way)
    const n = far(s, W, L), t0 = e ? hi + 1 : n - lo, q = spot(s, W, L, t0, !e), p = (u, d, y, m, sh) => { const [x, z] = q.at(u, d); put(x, F + y, z, m, sh); }, k = cuttersOn(q);
    p(0, 0, 0, 'base'); p(1, 0, 0, 'base'); if (fine) { art.push({ name: 'signal', s, t: t0, turned: !e }); continue; }
    for (let y = 1; y <= 3; y++) p(0, 0, y, 'dark', k.pipe('y', 0.25)); p(0, 0, 4, lamps ? 'light' : 'accent'); p(0, 0, 5, 'accent', k.wedge(1, 0)); p(1, 0, 1, 'dark'); for (let y = 2; y <= 5; y++) p(1, 0, y, y % 2 ? 'steel' : 'accent', k.pipe('y', 0.125));
  }
  // the train on the longest straight stretch between two ways in (one on each side of a line the plan mirrors on)
  let best = null;
  for (const s of ['S', 'N', 'E', 'W']) {
    const n = far(s, W, L), ax = s === 'N' || s === 'S' ? 'x' : 'z', end = axes.includes(ax) ? floor(n / 2) - 2 : n - R - 2; let a = R + 1;
    for (const [lo, hi] of [...c.gates[s], [end + 1, end + 1]]) { const z = min(end, lo - 3); if (z - a + 1 > (best ? best.len : 0)) best = { s, a, len: z - a + 1 }; a = max(a, hi + 3); }
  }
  const twin = { N: 'S', S: 'N', W: 'E', E: 'W' }, wagons = best ? max(-1, min(4, floor((best.len - ENGINE) / WAGON))) : -1; if (wagons < 0) return { train: 0, art };
  const long = ENGINE + WAGON * wagons, images = [[best.s, false]], ns = best.s === 'N' || best.s === 'S';
  if (axes.includes(ns ? 'z' : 'x')) images.push([twin[best.s], false]);
  if (axes.includes(ns ? 'x' : 'z')) images.push(...images.map(([s]) => [s, true]));
  const from = best.a + floor((best.len - long) / 2);
  for (const [s, turned] of images) {
    const place = (u, name, k) => { const q = spot(s, W, L, from + u, turned); if (fine) return art.push({ name, s, t: from + u, turned, old, k }); const p = (a, d, y, m, sh) => { const [x, z] = q.at(a, d); if (x >= 0 && z >= 0 && x < W && z < L) put(x, F + y, z, m, sh); }; ({ steamer, diesel, wagon, tower })[name](p, cuttersOn(q), lamps, k); };
    place(0, old ? 'steamer' : 'diesel', 0); for (let w = 0; w < wagons; w++) place(ENGINE + WAGON * w, 'wagon', (w + seed) & 3);
    // the loading tower over the last wagon, and the platform it stands on
    if (wagons) { place(long - WAGON, 'tower', (wagons - 1 + seed) & 3); for (let u = ENGINE - 1; u < long; u++) for (let d = 5; d <= 6; d++) { const [x, z] = spot(s, W, L, from, turned).at(u, d); put(x, F, z, d === 5 && lamps && u % 5 === 2 ? 'light' : 'base'); } }
  }
  return { train: images.length, wagons, art };
}
// ---- a siding behind a factory (yardworks.js sidingStrip): a straight track, a train at a loading tower, and a raised platform with lamps and goods along the rest
export function laySiding({ W, L, F, c, put, lamps, fine, old, seed }) {
  const { s, at, lo, hi, twin } = c, n = hi - lo + 1, art = [], half = twin ? floor(n / 2) : n, wagons = min(5, floor((half - ENGINE - 5) / WAGON)), long = ENGINE + WAGON * wagons;
  // (t along from its start, d in from its outer edge)
  const cell = (t, d) => placeOn(s, W, L, lo + t, at + d), set = (t, d, y, m, sh) => { const [x, z] = cell(t, d); put(x, F + y, z, m, sh); };
  for (let t = 0; t < n; t++) {
    const m = twin ? min(t, n - 1 - t) : t;
    for (let d = 0; d < 5; d++) set(t, d, 0, d === 0 || d === 4 ? lamps && m % 8 === 4 ? 'light' : 'base' : d !== 2 && !fine ? 'dark' : !fine && m % 2 ? 'pillar' : 'gravel');
  }
  const k0 = shapesAlong(s === 'N', 1, 1);
  for (const turned of twin ? [false, true] : [false]) {
    const spotAt = u => turned ? { s, t0: far(s, W, L) - 1 - (lo + n - 1 - u), turned } : { s, t0: lo + u, turned };   // (art is placed from the near end or, turned, from the far one)
    const place = (u, name, k) => { const q = { ...spotAt(u) }, go = (a, d) => cell(turned ? n - 1 - u - a : u + a, d); if (fine) return art.push({ name, s, t: q.t0, turned, old, k, d: at }); const p = (a, d, y, m, sh) => { const [x, z] = go(a, d); if (x >= 0 && z >= 0 && x < W && z < L) put(x, F + y, z, m, sh); }; (TRAIN[name])(p, cuttersOn({ s, turned }), lamps, k); };
    const from = max(2, min(half - long - 3, floor((half - long) / 2)));
    place(from, old ? 'steamer' : 'diesel', 0); for (let w = 0; w < wagons; w++) place(from + ENGINE + WAGON * w, 'wagon', (w + seed) & 3);
    const tower = from + long - WAGON; place(tower, 'tower', (wagons - 1 + seed) & 3);
    // (the track ends at a buffer stop: behind the last wagon, or in front of the engine on one that runs off the plot in the middle)
    for (const u of twin ? [0] : [0, n - 1]) { const e = u ? -1 : 1, k = cuttersOn({ s, turned }); for (const d of [1, 2, 3]) { const go = (a, y, m, sh) => { const [x, z] = cell(turned ? n - 1 - u - a : u + a, d); put(x, F + y, z, m, sh); }; go(0, 1, 'dark'); go(0, 2, d === 2 ? 'accent' : 'dark'); if (d !== 2) go(e, 1, 'accent', k.wedge(-e, 0)); } }
    // the platform: a raised edge with a bright line, lamps set in it, and a ramp down to the yard all along
    for (let u = 0; u < (twin ? ceil(n / 2) : n); u++) {
      if (u >= tower - 1 && u <= tower + 5) { for (let d = 5; d <= 7; d++) { const [x, z] = cell(turned ? n - 1 - u : u, d); put(x, F, z, 'base'); } continue; }
      for (let d = 5; d <= 7; d++) { const [x, z] = cell(turned ? n - 1 - u : u, d); put(x, F, z, 'base'); put(x, F + 1, z, d === 5 ? 'accent' : d === 6 ? lamps && u % 6 === 3 ? 'light' : 'yard' : 'base', d === 7 ? k0.wedge(0, -1) : null); }
      if (u % 12 === 9 && u < n - 2 && !(u + 1 >= tower - 1 && u <= tower + 5)) { if (fine) art.push({ name: 'goods', ...(q => ({ s, t: q.t0, turned }))(spotAt(u)), old, k: (u / 12 | 0) % 3, d: at + 6, y: 1 }); else { const [x, z] = cell(turned ? n - 1 - u : u, 6); put(x, F + 2, z, 'support'); } }
    }
  }
  return { kind: 'siding', art, n, train: wagons };
}
// of whole blocks: a steam engine, with a round boiler, chimney, domes and a cab with a bunker behind it
function steamer(p, k, lamps) {
  for (let u = 0; u < 9; u++) p(u, 2, 1, 'dark');
  for (const d of [1, 3]) { p(0, d, 1, 'accent', k.wedge(1, 0)); for (const u of [1, 3, 4, 5, 7]) p(u, d, 1, u === 1 || u === 7 ? 'dark' : 'steel', k.pipe('d')); for (const u of [2, 6, 8]) p(u, d, 1, 'pillar'); }
  p(0, 2, 1, 'accent', k.wedge(1, 0));
  for (let u = 1; u <= 5; u++) for (let d = 1; d <= 3; d++) for (let y = 2; y <= 4; y++) p(u, d, y, u === 1 ? d === 2 && y === 3 ? 'steel' : 'dark' : u === 3 || u === 5 ? 'pillar' : 'accent', d !== 2 && y !== 3 ? k.quarter('u', 3 - y, 2 - d) : null);
  p(0, 2, 3, lamps ? 'light' : 'glass'); p(1, 2, 5, 'dark', k.pipe('y')); p(1, 2, 6, 'dark', k.pipe('y')); p(3, 2, 5, 'steel', k.ball()); p(5, 2, 5, 'accent', k.ball());
  for (const u of [6, 7]) for (let d = 1; d <= 3; d++) { if (u === 6 || d !== 2) { p(u, d, 2, 'accent'); p(u, d, 3, 'accent'); p(u, d, 4, d === 2 || u === 7 ? 'glass' : 'pillar'); } }
  p(7, 2, 2, 'dark'); p(6, 2, 2, lamps ? 'light' : 'dark'); for (let u = 5; u <= 8; u++) for (let d = 1; d <= 3; d++) p(u, d, 5, 'dark', u === 5 && d === 2 ? null : d === 2 ? null : k.wedge(0, 2 - d));
  for (let d = 1; d <= 3; d++) { p(8, d, 2, 'accent'); p(8, d, 3, 'coal'); }
}
// a diesel: a long hood in front of the cab and a short one behind, on two trucks
function diesel(p, k, lamps) {
  for (let u = 0; u < 9; u++) { p(u, 2, 1, 'dark'); for (const d of [1, 3]) if ([1, 2, 6, 7].includes(u)) p(u, d, 1, 'steel', k.pipe('d')); else p(u, d, 1, u === 0 || u === 8 ? 'accent' : 'pillar', u === 0 ? k.wedge(1, 0) : u === 8 ? k.wedge(-1, 0) : null); }
  for (let u = 0; u < 9; u++) for (let d = 1; d <= 3; d++) {
    p(u, d, 2, u === 0 && d !== 2 || u === 8 && d !== 2 ? lamps ? 'light' : 'glass' : 'accent');
    if (u > 0 && u < 5 || u === 7) p(u, d, 3, d === 2 ? 'accent' : 'support', d === 2 ? null : k.wedge(0, 2 - d)); if (u === 0 || u === 8) p(u, d, 3, 'accent', d === 2 ? k.wedge(u ? -1 : 1, 0) : k.hip(u ? -1 : 1, 2 - d));
    if (u === 5 || u === 6) { p(u, d, 3, 'accent'); p(u, d, 4, d === 2 && 0 ? 'air' : 'glass'); }
    if (u >= 5 && u <= 6) p(u, d, 5, 'dark', d === 2 ? null : k.wedge(0, 2 - d));
  }
  p(2, 2, 4, 'dark', k.pipe('y')); p(3, 2, 4, 'dark', k.pipe('y', 0.25)); p(5, 2, 6, 'accent', k.ball());
}
// an ore wagon: sides that lean out from its wheels to the rim, and rock heaped in it
function wagon(p, k, lamps, n) {
  for (let u = 0; u < 6; u++) p(u, 2, 1, 'dark', u === 5 ? k.pipe('u', 0.25) : null);
  for (const d of [1, 3]) for (const u of [1, 3]) p(u, d, 1, 'steel', k.pipe('d'));
  const tub = n % 2 ? 'pillar' : 'accent', ore = 'ore' + n;
  for (let u = 0; u < 5; u++) for (let d = 1; d <= 3; d++) {
    const i = u === 0 ? 1 : u === 4 ? -1 : 0, j = 2 - d;
    p(u, d, 2, i && !j ? tub : j ? tub : 'dark', i && j ? k.hip(i, j, true) : i || j ? k.wedge(i, j, true) : null);
    p(u, d, 3, i || j ? u === 2 ? 'dark' : tub : ore);
    if (i || j) { if (!(i && j)) p(u, d, 4, (u * 5 + d * 3) % 4 < 2 ? ore : 'gravel', k.wedge(i, i ? 0 : j)); else p(u, d, 4, 'gravel', k.hip(i, j)); } else p(u, d, 4, u === 2 ? 'gravel' : ore);
  }
}
// the loading tower: a bin house with a pitched roof on braced legs, a hopper under it, and the elevator that fills it
function tower(p, k, lamps, n) {
  const ore = 'ore' + n;
  for (const u of [0, 4]) for (const d of [0, 4]) for (let y = 1; y <= 6; y++) p(u, d, y, 'dark');
  for (const u of [1, 3]) for (const d of [0, 4]) p(u, d, 6, 'dark', k.wedge(u === 1 ? -1 : 1, 0, true)); for (const u of [0, 4]) for (const d of [1, 3]) p(u, d, 6, 'dark', k.wedge(0, d === 1 ? -1 : 1, true));
  for (let u = 0; u < 5; u++) for (let d = 0; d < 5; d++) {
    const a = abs(u - 2), b = abs(d - 2), wall = max(a, b) === 2, post = a === 2 && b === 2, mid = min(a, b) === 0;
    p(u, d, 7, wall ? 'base' : 'dark'); if (wall) { p(u, d, 8, post ? 'dark' : 'accent'); p(u, d, 9, post ? 'dark' : mid ? 'glass' : 'wall'); p(u, d, 10, post ? 'dark' : 'wall'); } else { p(u, d, 8, ore); if (!a && !b) p(u, d, 10, lamps ? 'light' : 'dark'); }
    p(u, d, 11, d === 2 ? 'wall' : b === 1 ? a === 2 ? 'wall' : 'dark' : 'support', b === 2 ? k.wedge(0, 2 - d > 0 ? 1 : -1) : null); if (b < 2) p(u, d, 12, 'support', b ? k.wedge(0, 2 - d) : null); if (!b) p(u, d, 13, a === 1 && lamps ? 'light' : 'support');
  }
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) p(2 + a, 2 + b, 6, a || b ? 'accent' : ore, a && b ? k.hip(-a, -b, true) : a || b ? k.wedge(-a, -b, true) : null);
  p(2, 2, 5, 'steel', k.pipe('y'));
  for (let y = 1; y <= 11; y++) p(2, 5, y, y % 4 === 1 ? 'dark' : y % 4 === 3 ? 'glass' : 'support'); p(2, 5, 12, 'dark', k.wedge(0, -1)); p(3, 5, 11, 'steel', k.pipe('u')); p(1, 5, 11, 'steel', k.pipe('u'));
  for (const u of [0, 1, 3, 4]) for (const d of [5, 6]) p(u, d, 1, u % 3 ? ore : 'gravel', d === 5 && u % 4 ? null : k.wedge(u % 4 ? 0 : u ? -1 : 1, u % 4 ? -1 : 0)); p(2, 6, 1, 'gravel', k.wedge(0, -1));
}

const TRAIN = { steamer, diesel, wagon, tower };

// ---- the canal: water over a bed of light, held 2 over the ground round the corners and let down to a block under it along the middle of each side.
// Its walls, its bed and the weirs hold it in, so nothing spills
export function weirsOn(n, gates, wide) {
  const at = max(wide + 5, round(n / 4)), clash = t => gates.some(([lo, hi]) => t >= lo - 3 && t <= hi + 3);
  for (let k = 0; at + k < n / 2 - 3 || at - k > wide + 2; k++) for (const t of [at + k, at - k]) if (t > wide + 2 && t < n / 2 - 3 && !clash(t) && !clash(n - 1 - t)) return t;
  return null;
}
function canal({ W, L, F, c, put, lamps, fine, old }) {
  const D = c.wide - 1, art = [], weirs = Object.fromEntries(SIDES.map(s => [s, weirsOn(far(s, W, L), c.gates[s], c.wide)])); let wet = 0;
  // the upper water, 2 over the ground, round each corner where both its sides have a weir to end it; the ends of a side: [the side it meets there, near its start]
  const meets = s => s === 'N' || s === 'S' ? ['W', 'E'] : ['N', 'S'], raised = (s, end) => weirs[s] != null && weirs[meets(s)[end]] != null;
  for (const s of SIDES) {
    const n = far(s, W, L);
    for (let t = 0; t < n; t++) for (let d = 0; d <= D; d++) {
      const [x, z] = placeOn(s, W, L, t, d), q = ringAt(c, W, L, x, z); if (!q || q.side !== s) continue;
      const m = min(t, n - 1 - t), end = t < n / 2 ? 0 : 1, up = raised(s, end), high = up && m < weirs[s], dam = up && weirs[s] === m, kerb = d === 0 || d === D;
      put(x, F - 2, z, kerb || dam || high ? 'base' : 'glow');
      if (kerb) {
        put(x, F - 1, z, 'base'); put(x, F, z, q.gate ? 'path' : !high && lamps && m % 7 === 3 ? 'light' : 'base');
        // (the upper water's walls: a pier of the frame every 4, lamps let into the top)
        if (high || dam) { put(x, F + 1, z, m % 4 === 2 ? 'pillar' : 'base'); put(x, F + 2, z, m % 4 === 2 && lamps ? 'light' : 'frame'); }
      } else if (high || dam) {
        put(x, F - 1, z, 'base'); put(x, F, z, dam ? 'base' : 'glow'); put(x, F + 1, z, dam ? 'base' : 'water'); put(x, F + 2, z, dam ? d === D / 2 ? 'base' : d < D / 2 ? 'accent' : 'spill' : 'water'); if (!dam) wet += 2;
      } else { put(x, F - 1, z, 'water'); wet++; put(x, F, z, q.gate ? 'path' : 'air'); }
    }
    // (handrails along a bridge)
    for (const [lo, hi] of c.gates[s]) for (const t of [lo, hi]) for (let d = 1; d < D; d++) { const [x, z] = placeOn(s, W, L, t, d); put(x, F + 1, z, 'rail'); }
    for (const end of [0, 1]) if (raised(s, end)) {
      const q = spot(s, W, L, weirs[s] - 1, !!end); if (fine) { art.push({ name: 'sluice', s, t: weirs[s] - 1, turned: !!end, old }); continue; }
      sluice((u, d, y, m, sh) => { const [x, z] = q.at(u, d); put(x, F + y, z, m, sh); }, cuttersOn(q), lamps);
    }
  }
  // the pump houses, on a pier in the water of each corner
  for (const [s, end] of [['N', 0], ['N', 1], ['S', 0], ['S', 1]]) {
    const up = raised(s, end) ? 2 : 0, q = spot(s, W, L, 0, !!end);
    for (let a = 2; a <= 4; a++) for (let b = 2; b <= 4; b++) for (let y = -1; y <= up; y++) { const [x, z] = q.at(a, b); put(x, F + y, z, 'base'); }
    if (fine) art.push({ name: 'pump', s, t: 1, turned: !!end, d: 1, y: up, old }); else pump((u, d, y, m, sh) => { const [x, z] = q.at(u, d); put(x, F + up + y, z, m, sh); }, cuttersOn(q), lamps);
  }
  return { art, wet };
}
// of whole blocks: two gates between three piers, one down and one up with the water pouring under it, and the bridge that works them
function sluice(p, k, lamps) {
  for (const d of [0, 3, 6]) for (let u = 0; u < 3; u++) { for (let y = d === 3 ? 0 : 1; y <= 6; y++) if (y > 2 || u !== 1 || d !== 3) p(u, d, y, y === 6 ? 'dark' : u === 1 ? 'pillar' : 'base'); if (d === 3) p(3, d, 0, 'base', k.prism(-1, 0)); }
  for (const d of [0, 3, 6]) for (let y = 1; y <= 5; y++) p(3, d, y, y === 5 ? 'base' : 'base', y === 5 ? k.wedge(-1, 0) : null);
  for (const d of [1, 2]) { for (let y = 0; y <= 3; y++) p(2, d, y, y % 2 ? 'dark' : 'accent'); p(2, d, 4, 'steel', k.pipe('y', 0.125)); p(2, d, 5, 'steel', k.pipe('y', 0.125)); }
  for (const d of [4, 5]) { for (let y = 3; y <= 5; y++) p(2, d, y, y % 2 ? 'accent' : 'dark'); p(2, d, 2, 'spill'); p(2, d, 1, 'spill'); p(3, d, 1, 'spill', k.wedge(-1, 0)); p(3, d, 0, 'spill'); p(2, d, 0, 'spill'); p(4, d, 0, 'foam', k.wedge(-1, 0)); }
  // the bridge: a deck across the piers, a gearbox and a wheel over each gate, rails and lamps
  for (let d = 0; d <= 6; d++) { p(0, d, 7, 'dark', k.wedge(1, 0, true)); for (const u of [1, 2]) p(u, d, 7, 'base'); if (d % 3 === 0) { p(1, d, 8, 'dark'); p(1, d, 9, lamps ? 'light' : 'dark'); } }
  for (const d of [1, 4]) { for (const e of [d, d + 1]) { p(1, e, 8, 'accent', k.wedge(1, 0)); p(2, e, 8, 'accent'); p(2, e, 9, 'steel', k.pipe('d')); } }
}
// a round house with windows, a stepped roof with a lantern, and four pipes that bend down into the water
function pump(p, k, lamps) {
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    const r = max(abs(a), abs(b)), q = min(abs(a), abs(b)), i = -Math.sign(a), j = -Math.sign(b), P = (y, m, sh) => p(3 + a, 3 + b, y, m, sh);
    if (r < 2) for (let y = 1; y <= 4; y++) if (r) P(y, y === 4 ? 'dark' : q ? 'wall' : y === 1 ? 'accent' : 'glass', q ? k.quarter('y', i, j) : null); else P(y, y === 3 && lamps ? 'light' : 'pillar');
    if (r < 2) { if (r) P(5, 'accent', q ? k.hip(i, j) : k.wedge(i, j)); else { P(5, 'accent'); P(6, lamps ? 'light' : 'dark'); P(7, 'accent', k.pipe('y', 0.25)); } }
  }
  for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { p(3 + a, 3 + b, 3, 'steel', k.ball()); p(3 + a, 3 + b, 2, 'steel', k.pipe('y')); p(3 + a, 3 + b, 1, 'steel', k.pipe('y')); }
}

// lays it with put(x, y, z, name), where name is a part of the palette, 'glow', 'water' or 'air'; gives what fine detail draws on it
const ART_NAMES = { signal: 'Signal', pylon: 'Coil tower', steamer: 'Engine', diesel: 'Engine', wagon: 'Ore wagon', tower: 'Loading tower', sluice: 'Sluice gate', pump: 'Pump house', goods: 'Goods on the platform' };
export const laySurround = q => ({ kind: q.c.kind, ...(q.c.kind === 'pylons' ? pylons : q.c.kind === 'railway' ? railway : canal)(q) });

// ---- the thin parts, cell by cell: draw(what, x, y, z, key, f(e, b, g)) with e, b, g in sixteenths across, up and along the cell
export function planSurround({ q, c, W, L, F, draw }) {
  // the sculptures (surround-art.js), each turned to its side
  for (const a of q.art || []) {
    const g = artOf(a.name, { old: a.old, k: a.k }), s = a.s || 'N', at = a.s ? spot(s, W, L, a.t, a.turned).at : (u, d) => [a.x + u, a.z + d], ns = s === 'N' || s === 'S', back = s === 'S' || s === 'E', [w, h, d] = g.size;
    for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) {
      if (!g.any(i, j, k)) continue; const [x, z] = at(i + g.from[0], k + g.from[2] + (a.d | 0)); if (x < 0 || z < 0 || x >= W || z >= L) continue;
      draw(ART_NAMES[a.name], x, F + 1 + (a.y | 0) + j + g.from[1], z, `art|${a.name}|${a.k | 0}|${!!a.old}|${s}|${!!a.turned}|${i}|${j}|${k}`, Object.assign((e, b, f) => { const u = ns ? e : f, v = ns ? f : e; return g.at(i, j, k, a.turned ? 15 - u : u, b, back ? 15 - v : v); }, { half: g.cut === 2 }));
    }
  }
  if (q.kind === 'pylons') {
    // an arc with a thinner one twisted round it, in steps of 2 for fewer tiles. at(n, u): the middles near u sixteenths along a span of n: [up, aside, how thick]
    // (short forks leave it on the way and die out, the same from both ends)
    const forks = (m, n) => [0, 1, 2, 3].flatMap(j => { const from = 2.6 + j * 2 + noise(j, n) * 0.5, long = 1.5 + 0.7 * abs(noise(j + 7, n)), o = m - from; if (o < 0 || o > long || from + long > n / 2) return []; const [up, side] = arcAt(from, n), v = j % 2 ? -1 : 1; return [[up + v * o * 0.75 + 0.22 * sin(o * 6 + j), side + o * 0.5 * (j < 2 ? 1 : -1)]]; });
    const cells = new Map(), seen = new Map(), at = (n, u) => {
      let of = seen.get(n), r; if (!of) seen.set(n, of = []); if (r = of[u]) return r; r = of[u] = [];
      for (const du of [-1.5, 0, 1.5]) { const s = (u + du) / 16; if (s < 1.9 || s > n - 1.9) continue; const [up, side] = arcAt(s, n); r.push([16 * up, 16 * side, 2.3], [16 * up * 0.45, -16 * side, 1.5]); for (const [h, l] of forks(min(s, n - s), n)) r.push([16 * h, 16 * l, 1.5]); }
      return r;
    };
    for (const a of q.arcs) for (let i = 1; i < a.n; i++) {
      const ns = a.s === 'N' || a.s === 'S', out = a.s === 'S' || a.s === 'E', all = Array.from({ length: 8 }, (_, e) => at(a.n, 16 * i + 2 * e - 7)).flat();
      for (let y = -3; y <= 4; y++) for (let w = -1; w <= 1; w++) {
        if (!all.some(([h, l, r]) => abs(h - 16 * y) < 8 + r && abs(l - 16 * w) < 8 + r)) continue;
        // (not a scrap of one that only nicks the corner of a block)
        const id = `${a.n}|${i}|${y}|${w}`; if (!cells.has(id)) { let n = 0; for (let e = -7; e < 9; e += 2) for (const [h, l, r] of at(a.n, 16 * i + e)) for (let b = -7; b < 9; b += 2) for (let v = -7; v < 9; v += 2) if ((16 * y + b - h) ** 2 + (16 * w + v - l) ** 2 < r * r) n++; cells.set(id, n > 9); } if (!cells.get(id)) continue;
        const [x, z] = placeOn(a.s, W, L, a.from + i, 2 + w);
        draw('Arc', x, F + PYLON_HIGH + y, z, `arc|${a.s}|${a.n}|${i}|${y}|${w}`, (e0, b0, g0) => {
          const [e, b, g] = [e0, b0, g0].map(q => (q & ~1) - 7), Y = 16 * y + b, V = (out ? -1 : 1) * (ns ? g : e) + 16 * w;
          for (const [h, l, r] of at(a.n, 16 * i + (ns ? e : g))) if ((Y - h) ** 2 + (V - l) ** 2 < r * r) return 'glow';
          return null;
        });
      }
    }
  }
  // (thin rails on sleepers: v across the track, its middle at 40, along in blocks)
  const railTile = (v, along, b) => { const o = min(abs(v - 24), abs(v - 56)); if (b < 2) return abs(v - 40) < 26 && abs(along - floor(along) - 0.5) < 0.26 ? 'wood' : null; return b === 2 && o < 3 || b === 3 && o < 2 ? 'body' : null; };
  if (q.kind === 'siding') for (let t = c.lo; t <= c.hi; t++) for (let d = 1; d <= 3; d++) { const [x, z] = placeOn(c.s, W, L, t, c.at + d), ns = c.s === 'N'; draw('Rail', x, F + 1, z, `siding|${ns}|${d}`, (e, b, g) => railTile(16 * d + (ns ? g : e) + 0.5, ((ns ? e : g) + 0.5) / 8, b)); }
  if (q.kind === 'railway') for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const s = ringAt(c, W, L, x, z), d0 = trackAt(W, L, x, z); if (!s || s.gate || d0 < 0 || d0 > 4.4) continue;
    const corner = min(x, W - 1 - x) < R && min(z, L - 1 - z) < R, ns = s.side === 'N' || s.side === 'S', e0 = round(d0);
    if (!corner && (e0 < 1 || e0 > 3)) continue;
    const r = 16 * R + 8;
    draw('Rail', x, F + 1, z, corner ? `rail|${x * 2 < W}|${z * 2 < L}|${min(x, W - 1 - x)}|${min(z, L - 1 - z)}` : `rail|${ns}|${ns ? min(z, L - 1 - z) : min(x, W - 1 - x)}|${ns ? z * 2 < L : x * 2 < W}`, (e, b, g) => {
      const px = min(16 * x + e + 0.5, 16 * W - 16 * x - e - 0.5), pz = min(16 * z + g + 0.5, 16 * L - 16 * z - g - 0.5), v = corner ? 16 * R + 8 - hypot(max(0, r - px), max(0, r - pz)) : ns ? pz : px;
      return railTile(v, corner ? Math.atan2(max(0, r - pz), max(0, r - px)) * 152 / 8 : ((ns ? e : g) + 0.5) / 8, b);
    });
  }
}
