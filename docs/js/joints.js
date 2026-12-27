// How the glazed tunnels of a district run into each other (DETAIL-PLAN.md, section 41): like the arched ceilings (vaults.js), all of
// them are one shape. Where one meets the side of another both vaults go on to its middle and what stands inside either is left out,
// with a rib along the line where they cross; where two meet at their ends each stops at the diagonal, so the tunnel bends. A way in from
// outside is a portal: a thick ring round the tunnel's own outline, with a fanlight over the way through. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, DOOR, OUT } from './layout.js';

const { abs, max, min, round, floor, hypot, atan2, PI } = Math;

// The tunnels as one net. list: tunnels.js, tunnelsOf, those of streets. Each gets, in sixteenths of a block over the whole plot: c its middle line, lo and hi
// where it starts and stops, ends { lo, hi: 'house' | 'gate' | 'cap' | 'open' }, zones [from, to] where others meet it, and cuts, the diagonals it stops at
export function netOf({ T, SID, list, w, kind, pitch }) {
  const tubes = new Map(), half = 8 * w, reach = 16 * (w / 2 + 1);
  for (const t of list) { const { q, ew } = t; tubes.set(t.r, { t, ew, c: 16 * (ew ? q.z0 : q.x0) + half, lo: 16 * (ew ? q.x0 : q.z0), hi: 16 * ((ew ? q.x1 : q.z1) + 1), flat: t.flat, ends: {}, zones: [], cuts: [], meets: { lo: [], hi: [] } }); }
  const all = [...tubes.values()], cell = (s, u, j) => { const { q } = s.t; return s.ew ? [u, q.z0 + j] : [q.x0 + j, u]; };
  const links = [];
  for (const s of all) for (const e of ['lo', 'hi']) {
    const out = e === 'lo' ? -1 : 1, u = e === 'lo' ? s.lo / 16 - 1 : s.hi / 16, row = k => Array.from({ length: w }, (_, j) => cell(s, u + k * out, j));
    const doors = row(0).filter(q => T(...q) === DOOR).length, next = tubes.get(SID(...row(1)[w >> 1]));
    s.ends[e] = !doors ? 'cap' : next && next !== s && row(1).every(q => T(...q) === FLOOR) ? 'open' : row(1).every(q => T(...q) === OUT) ? 'gate' : 'house';
    if (s.ends[e] === 'gate') s.gates = { ...s.gates, [e]: row(0)[w >> 1] };
    if (s.ends[e] === 'open') links.push([s, e, next]);
  }
  // (a gate in the side of one: a short tunnel of its own)
  for (const s of [...all]) for (const j of [-1, w]) {
    const from = s.lo / 16, to = s.hi / 16; let n = 0;
    for (let u = from; u <= to; u++) {
      const door = u < to && T(...cell(s, u, j)) === DOOR && T(...cell(s, u, j + (j < 0 ? -1 : 1))) === OUT;
      if (door) { n++; continue; }
      if (n >= 3) { const mid = 16 * (u - n / 2), k = { ew: !s.ew, c: mid, flat: s.flat, ends: {}, zones: [], cuts: [], meets: { lo: [], hi: [] }, gate: cell(s, floor(u - n / 2), j) }; if (j < 0) Object.assign(k, { lo: s.c - half, hi: s.c, ends: { lo: 'gate', hi: 'open' } }); else Object.assign(k, { lo: s.c, hi: s.c + half, ends: { lo: 'open', hi: 'gate' } }); all.push(k); s.zones.push([mid - reach, mid + reach]); }
      n = 0;
    }
  }
  for (const [s, e, m] of links) {
    const out = e === 'lo' ? -1 : 1;
    if (m.ew === s.ew) { s[e] += 16 * out; continue; }
    s[e] = m.c; m.zones.push([s.c - reach, s.c + reach]);
    for (const f of ['lo', 'hi']) if (abs(abs(s.c - m[f]) - half) < 9 && (f === 'lo' ? s.c > m.lo - 1 : s.c < m.hi + 1) && m.ends[f] === 'cap') m.meets[f].push([s, e]);
  }
  // the ends of one that others meet it at: a bend with one of them, and with one on either side it stops at their middle
  for (const m of all) for (const f of ['lo', 'hi']) {
    const by = m.meets[f]; if (!by.length) continue;
    m.ends[f] = 'open'; const at = by[0][0].c;
    if (by.length > 1) { m[f] = at; continue; }
    const [s, e] = by[0], a = f === 'lo' ? 1 : -1, b = e === 'lo' ? 1 : -1;                // (the way each goes from the corner)
    const px = m.ew ? at : m.c, pz = m.ew ? m.c : at, side = (x, z) => (m.ew ? (x - px) * a - (z - pz) * b : (z - pz) * a - (x - px) * b);
    m[f] = at - a * reach; s[e] = m.c - b * reach;
    m.cuts.push(side); s.cuts.push((x, z) => -side(x, z));
  }
  // what is left between the places where they meet, each with ribs evenly along it: [from, to, are others there]
  for (const s of all) {
    const z = s.zones.map(([a, b]) => [max(a, s.lo), min(b, s.hi)]).sort((a, b) => a[0] - b[0]), parts = []; let at = s.lo;
    for (const [a, b] of z) { if (a > at) parts.push([at, a, false]); const last = parts[parts.length - 1]; if (b <= at) continue; if (last?.[2] && a < last[1]) last[1] = b; else parts.push([max(a, at), b, true]); at = b; }
    if (at < s.hi) parts.push([at, s.hi, false]);
    s.parts = parts;
    // (half a block at a time, so the same few blocks make up all of them)
    s.ribs = [...new Set(parts.flatMap(([a, b, met]) => { const n = met && kind !== 'arcade' ? 1 : max(1, round((b - a) / pitch)); return Array.from({ length: n + 1 }, (_, i) => i * 2 > n ? b - 8 * round((n - i) * (b - a) / n / 8) : a + 8 * round(i * (b - a) / n / 8)); }))];
  }
  return all;
}

// What is at a point of the net: (x, y, z) in sixteenths, y over the floor. near: the tubes by it. look: { pitch, at, inside }, skin: how far out
// from its glass; o: { w, h }
const RIB = { tube: 'body', arcade: 'ink', shell: 'body' };
export function drawNet(near, { kind, look, skin, w, h, doorH }) {
  const half = 8 * w, T = 16 * h, rib = RIB[kind];
  // what there is over each spot of the floor, whatever the height: the tubes that run there, or the end of one
  const spots = new Map(), spot = (x, z) => {
    const key = floor(x) + 65536 * floor(z); let r = spots.get(key); if (r) return r;
    spots.set(key, r = { bend: 9, run: [], end: null });
    for (const s of near) {
      const o = { half, T, flat: s.flat, pitch: look.pitch, bay: 0 }, t = s.ew ? x : z, a = abs((s.ew ? z : x) - s.c), lo = t < s.lo, hi = t >= s.hi, past = lo ? s.lo - t : t - s.hi, e = s.ends[lo ? 'lo' : 'hi'];
      if ((lo || hi) && (past > 16 || e !== 'gate' && e !== 'cap')) continue;
      let ok = true; for (const c of s.cuts) { const v = c(x, z) / Math.SQRT2; if (v < 0) { ok = false; break; } if (v < r.bend) r.bend = v; }
      if (!ok) continue;
      if (lo || hi) { r.end = { a, past, o, way: e === 'gate' ? 16 * doorH : 0 }; continue; }
      let from = s.ribs[0], to = from; for (const q of s.ribs) { to = q; if (q > t) break; from = q; }
      o.pitch = max(16, to - from);
      r.run.push({ o, d: a - half, u: min(t - from, abs(to - t)), D: 0, edge: s.ends.lo === 'house' && t - s.lo < 4 || s.ends.hi === 'house' && s.hi - t <= 4 });
    }
    return r;
  };
  return (x, y, z) => {
    const { bend, run, end } = spot(x, z);
    // (a portal has its place to itself, and whatever runs by there goes round it)
    if (end) { const q = endAt(kind, skin, end.a, y, end.past, end.o, end.way); if (q !== undefined) return q; }
    if (!run.length) return null;
    if (kind === 'shell') { let q = run[0]; for (const g of run) if (g.d < q.d) q = g; return look.at(q.d, y, q.u, q.o); }
    let onto = 0, within = false;
    for (const g of run) { g.D = skin(g.d, y, g.o); if (abs(g.D) < 2.4) onto++; if (look.inside(g.d, y, g.o)) within = true; }
    if (onto > 1 && y > 5) return rib;
    if (within) return run.length > 1 ? null : look.at(run[0].d, y, run[0].u, run[0].o);
    for (const g of run) {
      if (bend < 2.2 && g.D > -1.6 && g.D < 2.6 && y > 5) return rib;
      if (g.edge && g.D > -1.2 && g.D < 4) return rib;
      const q = look.at(g.d, y, g.u, g.o); if (q) return q;
    }
    return null;
  };
}

// The end of one, `past` beyond its floor (0 to 16): a portal, open to `way` high with a fanlight over that, or (way 0) a wall of glass
function endAt(kind, skin, a, y, past, o, way) {
  const d = a - o.half, D = skin(d, y, o), deep = past > 12 ? 4.5 : past < 3 ? 5 : 7, frame = kind === 'arcade' ? 'ink' : 'body', trim = kind === 'arcade' ? 'body' : 'ink';
  if (y < 12 && d > 0 && d < 20 && (y < 10 || d < 18) && D > -3) return y < 2 || y > 9 ? trim : frame;                      // (a foot each side)
  if (D >= -1.6 && D < deep) return past > 3 && past <= 12 && D > 5.4 ? trim : past > 14.5 && D > 0.4 && D < 2.4 ? 'glow' : frame;
  if (D >= 0) return undefined;
  if (D > -4 && past > 4 && past < 12) return trim;
  if (y < way) return null;
  if (way && y < way + 4) return past > 3 && past < 13 ? y < way + 1 && past > 6 && past < 10 ? 'glow' : frame : null;
  if (past < 6 || past > 10) return null;
  // the glass, its bars spread from the middle of the beam, or of the floor
  const v = y - (way ? way + 4 : 0), r = hypot(a, v), turn = atan2(v, a) / (PI / 2) * 4 % 1, bar = min(turn, 1 - turn) * (PI / 8) * r;
  if (r < 9) return r > 7 ? trim : past > 7 && past < 9 ? 'glow' : null;
  if (bar < 1 || abs(D + (way ? 14 : 22)) < 1) return trim;
  return past > 7 && past < 8.5 ? 'glass' : null;
}
// those of them by the block at (x, z)
export const nearCell = (all, x, z, w) => all.filter(s => { const t = 16 * (s.ew ? x : z), a = 16 * (s.ew ? z : x) + 8; return t + 32 > s.lo && t - 16 < s.hi && abs(a - s.c) < 8 * w + 32; });
