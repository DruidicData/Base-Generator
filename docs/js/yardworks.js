// What stands on the open ground beside a base: a yard of storage tanks, silos, a water tower, a mine's headframe or a pipe bridge, and the
// ground that pylons, a railway or a canal (surrounds.js) take round the plot. The plans grow to make room for them here (plans.js), and the builder
// (build.js) hands in what puts a block down. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { OUT, GROUND, MAX_PLOT, STYLES, offsetLay, symAxes } from './layout.js';
import { featureOf } from './hallworks.js';
import { growsPlot, placeOn } from './giga.js';
import { movedCatwalks } from './catwalks.js';
import { yardReach } from './tank-art.js';

const { abs, max, min, floor, ceil, round, hypot } = Math;
export const YARD_PIECES = ['tanks', 'silos', 'water', 'headframe', 'pipes', 'mix', 'cooling'];
// not where the grounds are laid out a way of their own; in a district, on the yards beside its halls
const plain = S => { const s = STYLES[S.style] || {}; return !s.castle && !s.tomb && !s.pyramid && !s.necropolis; };
export const yardFits = S => plain(S) && (!STYLES[S.style]?.district || ['industrial', 'warehouse', 'campus'].includes(S.style));
export const SURROUNDS = ['pylons', 'railway', 'canal'], WIDE = { pylons: 5, railway: 7, canal: 7 };   // (how wide each is)
export const surroundFits = S => plain(S) && !S.perimeterWall;
export const yardOn = S => yardFits(S) && YARD_PIECES.includes(S.yardPieces);
export const surroundOn = S => surroundFits(S) && SURROUNDS.includes(S.surround) ? S.surround : null;
// A plan that mirrors one way keeps the way it had before the plot grew (which goes by its longer side)
export const keepAxis = S => S.mirror && !S.symmetric && !S.mirrorAxis && !STYLES[S.style]?.factory && (yardOn(S) || surroundOn(S) || growsPlot(S)) ? { ...S, mirrorAxis: (symAxes(S) || [])[0] } : S;
export const STRIP = 11;                                // how deep the yard is
// (cooling towers take as much as suits the building beside them, `long` being its longer side)
export const stripOf = (S, long) => S.yardPieces === 'cooling' ? max(11, min(19, 2 * round(long * 0.1) + 1)) : STRIP;

// a rail siding, on a plot that grew by w on the west side and n on the north
export const movedSiding = (q, w, n) => { const ns = q.s === 'N'; return { ...q, at: q.at + (ns ? n : w), lo: q.lo + (ns ? w : n), hi: q.hi + (ns ? w : n) }; };

// The plans on a plot larger by so much on each side, with all that is counted from the plot's corner
export function growPlot(lays, rise, { w = 0, e = 0, n = 0, s = 0 }) {
  if (!(w || e || n || s)) return { lays, rise };
  const { W, L } = lays[0], W2 = W + w + e, L2 = L + n + s, moved = new Map();
  const shift = a => { const out = new Uint8Array(W2 * L2); for (let i = 0; i < a.length; i++) out[i % W + w + ((i / W | 0) + n) * W2] = a[i]; return out; };
  const out = lays.map(l => { if (!moved.has(l)) moved.set(l, { ...offsetLay(l, W2, L2, w, n), floor: l.floor, ground: l.ground ? shift(l.ground) : null }); return moved.get(l); });
  Object.assign(out, Object.fromEntries(Object.entries(lays).filter(([k]) => !/^\d+$/.test(k))));
  if (lays.monuments) out.monuments = lays.monuments.map(m => ({ ...m, x: m.x + w, z: m.z + n, walk: m.walk.map(([x, z]) => [x + w, z + n]) }));
  if (lays.catwalks) out.catwalks = lays.catwalks.map(q => movedCatwalks(q, w, n));
  if (lays.siding) out.siding = movedSiding(lays.siding, w, n);
  return { lays: out, rise: rise && shift(rise) };
}
// the box of all that is built or paved, on any floor
function usedBox(lays, more = []) {
  const { W, L } = lays[0]; let x0 = W, z0 = L, x1 = -1, z1 = -1;
  const take = (x, z) => { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); };
  for (const l of new Set(lays)) for (let i = 0; i < W * L; i++) if (l.type[i] !== OUT || l.ground?.[i]) take(i % W, i / W | 0);
  for (const [x, z] of more) take(x, z);
  return { x0, z0, x1, z1 };
}

// Ground for a giga structure that stands off the base (giga.js PLACES): round the plot, beside it, or along the approach to the main door.
// need: { reach: how far out from all that is built and paved it goes, long: how much of a side it takes (beside, approach; the whole side without) }, or
// null. Round: every side has that much free, the plot growing by the same on each. Beside: one side, the back before the others and never the front, on a
// mirrored plan one the mirror line runs through (so it stands on the line). Approach: the side of the main door. A plan that mirrors the way the plot
// grows gets as much on the far side, and stays in the middle. lays.gigaGround: { place, side, x0, z0, x1, z1 (the ground kept for it) }; lays.noGiga: the
// plot would be past its limit
export const GIGA_GROUND = {};       // key -> (S, lays) => need: filled in by what is built (none yet: the accelerator's rings grow with the margin, plans.js)
export const gigaNeed = (S, lays) => { const k = featureOf(S), f = GIGA_GROUND[k]; return f && ['round', 'beside', 'approach'].includes(placeOn(k, S.style)) ? { place: placeOn(k, S.style), ...f(S, lays) } : null; };
export function gigaStrip(S, { lays, rise }, need = gigaNeed(S, lays)) {
  if (!need) return { lays, rise };
  const { W, L } = lays[0], b = usedBox(lays), axes = symAxes(S, W, L) || [], free = { W: b.x0, E: W - 1 - b.x1, N: b.z0, S: L - 1 - b.z1 }, reach = ceil(need.reach), across = { W: 'E', E: 'W', N: 'S', S: 'N' }, ns = s => s === 'N' || s === 'S';
  let add, side = null;
  if (need.place === 'round') { const m = max(0, ...Object.values(free).map(f => reach + 1 - f)); add = { w: m, e: m, n: m, s: m }; }
  else {
    const doors = s => lays[0].entrances.filter(e => e.side === s).length, main = lays[0].entrances[0]?.side || 'S', onLine = s => !axes.length || axes.includes(ns(s) ? 'x' : 'z');
    side = need.place === 'approach' ? main : ['N', 'S', 'E', 'W'].filter(s => s !== main).sort((p, q) => onLine(q) - onLine(p) || doors(p) - doors(q) || (q === across[main]) - (p === across[main]))[0];
    const m = max(0, reach + 1 - free[side]); add = { [side.toLowerCase()]: m }; if (axes.includes(ns(side) ? 'z' : 'x')) add[across[side].toLowerCase()] = max(0, m + free[side] - free[across[side]]);
  }
  if (W + (add.w | 0) + (add.e | 0) > MAX_PLOT || L + (add.n | 0) + (add.s | 0) > MAX_PLOT) { lays.noGiga = true; return { lays, rise }; }
  const got = growPlot(lays, rise, add), X = add.w | 0, Z = add.n | 0, B = { x0: b.x0 + X, z0: b.z0 + Z, x1: b.x1 + X, z1: b.z1 + Z }, g = got.lays[0];
  // (beside and before: in the middle of its side, on the mirror line of a mirrored plan)
  const span = (lo, hi, most) => { const n = min(need.long ? ceil(need.long) : hi - lo + 1, most), a = max(0, min(most - n, round((lo + hi + 1 - n) / 2))); return [a, a + n - 1]; };
  const [u0, u1] = side ? span(ns(side) ? B.x0 : B.z0, ns(side) ? B.x1 : B.z1, ns(side) ? g.W : g.L) : [0, 0];
  const box = !side ? { x0: B.x0 - reach, z0: B.z0 - reach, x1: B.x1 + reach, z1: B.z1 + reach } : side === 'N' ? { x0: u0, x1: u1, z0: B.z0 - reach, z1: B.z0 - 1 } : side === 'S' ? { x0: u0, x1: u1, z0: B.z1 + 1, z1: B.z1 + reach } : side === 'W' ? { z0: u0, z1: u1, x0: B.x0 - reach, x1: B.x0 - 1 } : { z0: u0, z1: u1, x0: B.x1 + 1, x1: B.x1 + reach };
  if (got.lays === lays) got.lays = Object.assign(lays.slice(), Object.fromEntries(Object.entries(lays).filter(([k]) => !/^\d+$/.test(k))));
  got.lays.gigaGround = { place: need.place, side, ...box }; return got;
}

// A railway siding along the far edge of a factory's dock yard: 5 blocks of track and a platform 3 deep between it and the yard. lays.siding: { s: the
// side of the plot it is on, at: how far in from there its outer edge is, lo, hi: from where to where it runs, twin: it mirrors about its middle }
export const SIDING = 8;
export const sidingOn = S => !!S.railSiding && !!STYLES[S.style]?.factory && S.loadingDock !== false && !S.symmetric;
export function sidingStrip(S, { lays, rise }) {
  const f = lays[0].factory; if (!sidingOn(S) || !f?.dock) return { lays, rise };
  const { W, L } = lays[0], b = usedBox(lays), ns = !f.across, more = max(0, SIDING - (ns ? b.z0 : b.x0)), long = ns ? b.x1 - b.x0 + 1 : b.z1 - b.z0 + 1, axes = symAxes(S, W, L) || [], twin = axes.includes(ns ? 'x' : 'z');
  if ((ns ? L : W) + more > MAX_PLOT || long < (twin ? 42 : 26)) { lays.noSiding = true; return { lays, rise }; }
  const got = growPlot(lays, rise, ns ? { n: more } : { w: more }), g = got.lays[0], at = (ns ? b.z0 : b.x0) + more - SIDING, lo = ns ? b.x0 : b.z0, hi = ns ? b.x1 : b.z1, ground = g.ground = g.ground.slice();
  for (let t = lo; t <= hi; t++) for (let d = at; d < at + SIDING; d++) ground[ns ? t + g.W * d : d + g.W * t] = GROUND.YARD;
  got.lays.siding = { s: ns ? 'N' : 'W', at, lo, hi, twin }; return got;
}

// A strip of ground along one side of a single building, the one with the fewest ways in (and the side across from it on a mirrored plan)
export function yardStrip(S, { lays, rise }) {
  if (!yardOn(S) || STYLES[S.style]?.district) return { lays, rise };
  const { W, L } = lays[0], b = usedBox(lays), axes = symAxes(S, W, L) || [], gap = 3, deep = stripOf(S, max(b.x1 - b.x0, b.z1 - b.z0) + 1), need = deep + 1 + gap, none = () => { lays.noYard = true; return { lays, rise }; };
  if (lays.rings || featureOf(S) === 'rings' && STYLES[S.style]?.factory && !lays.noRings) return none();
  const free = { W: b.x0, E: W - 1 - b.x1, N: b.z0, S: L - 1 - b.z1 }, doors = s => lays[0].entrances.filter(e => e.side === s).length, twin = { W: 'E', E: 'W', N: 'S', S: 'N' }, pair = s => axes.includes(s === 'W' || s === 'E' ? 'x' : 'z') ? [s, twin[s]] : [s];
  const long = s => s === 'W' || s === 'E' ? b.z1 - b.z0 : b.x1 - b.x0;
  const side = ['E', 'W', 'N', 'S'].sort((p, q) => pair(p).reduce((a, s) => a + doors(s), 0) / pair(p).length - pair(q).reduce((a, s) => a + doors(s), 0) / pair(q).length || long(q) - long(p))[0];
  const add = Object.fromEntries(pair(side).map(s => [s.toLowerCase(), max(0, need - free[s])]));
  if (W + (add.w | 0) + (add.e | 0) > MAX_PLOT || L + (add.n | 0) + (add.s | 0) > MAX_PLOT) return none();
  const got = growPlot(lays, rise, add), g = got.lays[0], X = add.w | 0, Z = add.n | 0, ground = g.ground = g.ground ? g.ground.slice() : new Uint8Array(g.W * g.L);
  for (const s of pair(side)) {
    const ew = s === 'W' || s === 'E', lo = ew ? b.z0 + Z : b.x0 + X, hi = ew ? b.z1 + Z : b.x1 + X, at = { W: b.x0 + X - gap - deep, E: b.x1 + X + gap + 1, N: b.z0 + Z - gap - deep, S: b.z1 + Z + gap + 1 }[s];
    for (let t = lo; t <= hi; t++) for (let q = at; q < at + deep; q++) { const i = ew ? q + g.W * t : t + g.W * q; if (g.type[i] === OUT) ground[i] = GROUND.WORKS; }
  }
  return got;
}

// how many places for pieces a district's yards have, and how deep the pieces go (for yardSites)
export const sitesOf = S => ({ district: !!STYLES[S.style]?.district, deep: S.yardPieces === 'cooling' ? 19 : S.style === 'campus' ? 44 : undefined, most: S.style === 'campus' ? 4 : undefined, least: S.style === 'campus' ? 11 : undefined });
// Where the pieces stand: rectangles of yard { x0, z0, w, l }, each with its mirror images on a mirrored plan. clear(x, z): free ground
export function yardSites({ W, L, ground, district, axes, clear, deep = STRIP, most = district ? 3 : 2, least = 7 }) {
  // (a campus has a tank yard of its own; the other districts' pieces stand in their storage yards)
  const code = district && !ground.includes(GROUND.WORKS) ? GROUND.YARD : GROUND.WORKS, used = new Uint8Array(W * L), out = [];
  const ok = (x, z) => ground[x + W * z] === code && !used[x + W * z] && clear(x, z);
  const images = r => { const all = [r]; for (const a of axes) for (const q of all.slice()) all.push(a === 'x' ? { ...q, x0: W - q.x0 - q.w } : { ...q, z0: L - q.z0 - q.l }); return all; };
  const same = (p, q) => p.x0 === q.x0 && p.z0 === q.z0, apart = (p, q) => p.x0 > q.x0 + q.w || q.x0 > p.x0 + p.w || p.z0 > q.z0 + q.l || q.z0 > p.z0 + p.l;
  while (out.length < most) {
    // the largest rectangle left, 7 or more each way (no wider than a row of pieces needs)
    const up = new Int32Array(W); let best = null;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      up[x] = ok(x, z) ? up[x] + 1 : 0;
      for (let l = up[x], q = x; q >= 0 && (l = min(l, up[q])) >= least; q--) {
        const w = x - q + 1; if (w < least) continue;
        const rank = min(max(w, l), 60) * min(min(w, l), deep) - 0.01 * max(w, l);
        if (best && rank <= best.rank) continue;
        const r = { rank, x0: q, z0: z - l + 1, w, l }, all = images(r);
        if (all.every((p, i) => all.every((o, j) => j <= i || same(p, o) || apart(p, o)))) best = r;
      }
    }
    if (!best) break;
    out.push(best);
    for (const r of images(best)) for (let z = max(0, r.z0 - 1); z < min(L, r.z0 + r.l + 1); z++) for (let x = max(0, r.x0 - 1); x < min(W, r.x0 + r.w + 1); x++) used[x + W * z] = 1;
  }
  return out;
}

// ---- the pieces. The round ones are in tank-art.js; the headframe in whole blocks, about its middle: put(u, y, v, part), u along the row and y from 1, the first block over the ground
// the winding tower of a mine: a cabin between four legs, raking struts to both sides, and two wheels
function headframe(put) {
  const h = 18;
  for (let y = 1; y <= h; y++) for (const s of [-2, 2]) for (const t of [-2, 2]) put(s, y, t, y === 1 ? 'base' : 'pillar');
  for (let y = 1; y <= 15; y++) for (const s of [-1, 1]) for (const t of [-2, 2]) put(s * (2 + ceil((16 - y) * 5 / 15)), y, t, y === 1 ? 'base' : 'frame');
  for (const y of [9, 13]) for (let i = -1; i <= 1; i++) for (const s of [-2, 2]) { put(i, y, s, 'frame'); put(s, y, i, 'frame'); }
  for (let y = 1; y <= 4; y++) for (let i = -1; i <= 1; i++) for (const s of [-2, 2]) for (const [u, v] of [[i, s], [s, i]]) put(u, y, v, y === 3 ? 'glass' : y === 1 ? 'base' : 'wall');
  put(0, 1, 0, 'light');
  for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { put(u, 5, v, u || v ? 'base' : 'light'); put(u, h, v, abs(u) === 2 && abs(v) === 2 ? 'light' : 'base'); }
  for (const v of [-1, 1]) for (let u = -3; u <= 3; u++) for (let q = -3; q <= 3; q++) { const r = hypot(u, q); if (r > 2.5 && r < 3.5 || r < 0.5 || !u || !q) put(u, h + 4 + q, v, r < 0.5 ? 'accent' : r > 2.5 ? 'accent' : 'frame'); }
}
const SIZE = { tanks: [7, 4], silos: [5, 5], water: [7, 2], headframe: [15, 1], mix: [7, 5], cooling: [19, 3] };       // (how long each is, and the most of them)

// One yard of `n` along and `w` across: put(u, y, v, part) from its corner. sym: it stands across a mirror line, so both ends must be
// alike. Gives how many pieces stand there. tower(u, v, D) and link(u0, u1, v): set down a cooling tower about a place, and the pipe between two
// (or two tanks). sculpt(what, [its measures], u, v, turned): a sculpture of tank-art.js about a place; false where it has none in whole blocks. cap(u, v, du, dv, r): closes
// the end of a catwalk that goes no further from a piece that is r blocks out there. fine: whether it is all in fine detail
export function layYard(kind, n, w, seed, sym, put, { tower, link, sculpt, cap, fine }) {
  const mid = floor((w - 1) / 2), across = sym.v && w % 2 === 0;
  // the middles of the rows, and of what stands in one: `many` of them `step` apart over `far` blocks, alike from both ends
  const spread = (far, many, step) => { const c = (far - 1) / 2, at = Array.from({ length: many }, (_, i) => floor(c - (many - 1) / 2 * step) + i * step); return at.map((q, i) => many > 1 && i >= many / 2 ? far - 1 - at[many - 1 - i] : q); };
  const rowsOf = (deep, gap) => { let m = max(1, floor((w - deep) / (deep + gap)) + 1); if (across && m % 2) m--; return m ? spread(w, m, m > 1 ? min(deep + gap + 5, floor((w - deep) / (m - 1))) : 0) : []; };
  if (across && w < 28) return 0;
  if (kind === 'pipes') {
    if (n < 13) return 0;
    const legs = max(2, round((n - 3) / 7) + 1), at = Array.from({ length: legs }, (_, i) => { const t = 1 + i * (n - 3) / (legs - 1); return i < legs / 2 ? floor(t) : n - 1 - floor(1 + (legs - 1 - i) * (n - 3) / (legs - 1)); }), rows = rowsOf(7, 13);
    for (const mid of rows) {
      if (sculpt('bridge', [n, at], n >> 1, mid)) continue;
      for (const u of at) { for (const v of [-2, 2]) for (let y = 1; y <= 5; y++) put(u, y, mid + v, y === 1 ? 'base' : 'pillar'); for (let v = -2; v <= 2; v++) put(u, 6, mid + v, 'frame'); }
      for (const [v, part] of [[-2, 'wall'], [0, 'accent'], [2, 'wall']]) for (let u = 1; u < n - 1; u++) { put(u, 7, mid + v, part); if (u === 1 || u === n - 2) for (let y = 1; y < 7; y++) if (y !== 6) put(u, y, mid + v, y === 1 ? 'base' : part); }
      for (const u of at) for (const v of [-1, 1]) put(u, 7, mid + v, 'light');
    }
    return rows.length;
  }
  // a narrow yard (roomy: wide enough for catwalks) has smaller tanks, closer together
  const tight = w < 9, roomy = w >= 11 && n >= 11, use = (kind === 'water' || kind === 'cooling') && tight ? 'tanks' : kind, [size0, most] = SIZE[use], size = use === 'cooling' ? min(size0, w - 1 + w % 2, n - 2 - (n + 1) % 2) : tight && size0 === 7 ? 5 : size0;
  const edge = use === 'cooling' || use === 'headframe' || !roomy ? size + 2 : 11, pitch = use === 'cooling' ? size + 3 : roomy ? max(15, size + 7) : size + 5;
  let k = min(most, floor((n - edge) / pitch) + 1);
  if (sym.u && k % 2 && n % 2 === 0) k--;
  if (k < 1) return 0;
  const at = spread(n, k, k > 1 ? min(pitch + 5, floor((n - edge) / (k - 1))) : 0), rows = use === 'cooling' ? across ? [] : [mid] : rowsOf(use === 'headframe' ? 7 : 11, use === 'headframe' ? 13 : 6), m = rows.length; if (!m) return 0;
  if (use === 'cooling') { const r = (size - 1) / 2; for (const u of at) tower(u, mid, size); for (let i = 1; i < k; i++) link(at[i - 1] + r + 1, at[i] - r - 1, mid); return k; }
  // what stands where: in a mix each kind beside the others, among tanks a gas holder every second one; alike from both ends of a row, and of several only on a mirror line
  const list = kind === 'mix' ? [['tank', 'silo', 'water'], ['silo', 'water', 'tank'], ['water', 'tank', 'silo']][(seed >>> 0) % 3] : [{ tanks: 'tank', silos: 'silo' }[use] || use], odd = (seed >>> 0) % 2;
  const what = at.map((_, i) => rows.map((_, j) => { const e = m > 1 && !sym.u ? i : min(i, k - 1 - i), d = sym.v ? min(j, m - 1 - j) : j, q = list[(e + 2 * d) % list.length]; return tight && q === 'water' ? 'tank' : q === 'tank' && (k > 2 || m > 1 || kind === 'mix') && (e + d + odd) % 2 ? 'sphere' : q; }));
  // the catwalks: along each row, and across from one to the next at the first place where both can take one (and the same from the other end)
  const walks = roomy && use !== 'silos' && use !== 'headframe', over = new Set();
  if (walks) for (let j = 1; j < m; j++) { const ok = i => what[i][j - 1] !== 'silo' && what[i][j] !== 'silo', from = sym.v ? 0 : (j + odd) % 2 * (k - 1), i = [...Array(k).keys()].sort((a, b) => abs(a - from) - abs(b - from)).find(ok); if (i != null) for (const q of sym.u ? [i, k - 1 - i] : [i]) if (ok(q)) over.add(q + '|' + j); }
  at.forEach((u, i) => rows.forEach((v, j) => {
    const it = what[i][j], ends = walks && k > 1, up = over.has(i + '|' + j), down = over.has(i + '|' + (j + 1)), front = up || down, R = tight ? 2 : 3;
    if (it === 'headframe') { if (!sculpt(it, [], u, v)) headframe((a, y, c, part) => put(u + a, y, v + c, part)); return; }
    sculpt(it, it === 'silo' ? [ends] : it === 'water' ? [ends, front] : [R, ends, front], u, v);
    const r = yardReach(it, fine), to = (a, b) => b - a > 0 && sculpt('walk', [b - a, false], a + (b - a >> 1), v);
    if (ends) { if (i) { const a = at[i - 1] + yardReach(what[i - 1][j], fine) + 1; to(a, u - r); } else cap(u, v, -1, 0, r); if (i === k - 1) cap(u, v, 1, 0, r); }
    if (front) { if (!up) cap(u, v, 0, -1, r); if (!down) cap(u, v, 0, 1, r); else { const a = v + r + 1, b = rows[j + 1] - yardReach(what[i][j + 1], fine); sculpt('walk', [b - a, false], u, a + (b - a >> 1), true); } }
    if (!i) return;
    // a pipe from each tank to the next, a gangway from the head of one silo to the next
    if (use === 'tanks') { const a = at[i - 1] + R + 1, b = u - R - 1; if (!sculpt('pipe', [b - a + 1], a + (b - a + 1 >> 1), v)) link(a, b, v); }
    if (use === 'silos') { const a = at[i - 1] + 3, b = u - 3; if (!sculpt('walk', [b - a - 1, true] /* (a landing of each silo's reaches a block out) */, a + 1 + (b - a - 1 >> 1), v)) for (let p = a; p <= b; p++) { put(p, 14, v, 'frame'); for (const q of [-1, 1]) put(p, 15, v + q, 'rail'), put(p, 14, v + q, 'frame'); } }
  }));
  return k * m;
}
export const YARD_TOP = 27;                             // (the highest any of them stands over the ground)

// ---- the ground a surround takes: lays.surround, { kind, wide, gates: { N, S, W, E: [[from, to]] } }, the ways through it
export function surroundRing(S, { lays, rise }) {
  const kind = surroundOn(S), wide = WIDE[kind];
  if (!kind) return { lays, rise };
  const g0 = lays[0], district = !!STYLES[S.style]?.district, gap = district ? 1 : 2, axes = symAxes(S, g0.W, g0.L) || [];
  const b = usedBox(lays, (lays.monuments || []).filter(m => m.kind !== 'hall').flatMap(m => [[m.x - m.court, m.z - m.court], [m.x + m.n + m.court - 1, m.z + m.n + m.court - 1]])), need = wide + gap;
  const add = { w: need - b.x0, e: need - (g0.W - 1 - b.x1), n: need - b.z0, s: need - (g0.L - 1 - b.z1) };
  for (const k in add) add[k] = max(0, add[k]);
  if (axes.includes('x')) add.w = add.e = max(add.w, add.e);
  if (axes.includes('z')) add.n = add.s = max(add.n, add.s);
  if (g0.W + add.w + add.e > MAX_PLOT || g0.L + add.n + add.s > MAX_PLOT) return { lays, rise };
  const got = growPlot(lays, rise, add), g = got.lays[0], { W, L } = g, gates = { N: [], S: [], W: [], E: [] }, WAY = [GROUND.ROAD, GROUND.LINE, GROUND.WALK, GROUND.PATH];
  const from = (s, t, d) => s === 'N' ? [t, d] : s === 'S' ? [t, L - 1 - d] : s === 'W' ? [d, t] : [W - 1 - d, t], far = s => s === 'N' || s === 'S' ? W : L, deep = s => s === 'N' || s === 'S' ? L : W;
  const way = (s, lo, hi) => { const n = far(s); lo = max(wide + 2, lo); hi = min(n - wide - 3, hi); if (hi - lo >= 2) gates[s].push([lo, hi]); };
  // (in a district a verge a block wide, for the footings of houses at its edge: the streets and lawns beside it go on over it)
  if (district && g.ground) {
    const was = g.ground, more = g.ground = was.slice(), clamp = (t, n) => max(wide + 1, min(n - wide - 2, t));
    for (let z = wide; z < L - wide; z++) for (let x = wide; x < W - wide; x++) { const i = x + W * z, j = clamp(x, W) + W * clamp(z, L); if (i !== j && !was[i] && g.type[i] === OUT && g.type[j] === OUT) more[i] = was[j]; }
  }
  if (district && g.ground) for (const s of 'NSWE') {
    // (a street that leads on in, not one along the edge)
    const on = t => { for (let d = wide + gap; d < min(wide + 14, deep(s)); d++) { const [x, z] = from(s, t, d); if (!WAY.includes(g.ground[x + W * z])) return false; } return true; };
    for (let t = 0, a = -1; t <= far(s); t++) { const q = t < far(s) && on(t); if (q && a < 0) a = t; if (!q && a >= 0) { if (t - a <= 20) way(s, a, t - 1); a = -1; } }
  } else for (const e of g.entrances) if (gates[e.side] && e.cells.length) { const at = e.cells.map(q => q[e.side === 'N' || e.side === 'S' ? 0 : 1]); way(e.side, min(...at) - 1, max(...at) + 1); }
  if (!Object.values(gates).some(q => q.length)) for (const s of axes.includes('z') ? 'SN' : 'S') { const n = far(s); way(s, ceil(n / 2) - 3, floor(n / 2) + 2); }
  // (a mirrored plan's doors can be listed a block off its middle: each way counts on both sides of the line)
  const twin = { N: 'S', S: 'N', W: 'E', E: 'W' }, add2 = f => { for (const [s, a, b] of Object.entries(gates).flatMap(([s, q]) => q.map(([a, b]) => f(s, a, b)))) gates[s].push([a, b]); };
  for (const ax of axes) add2((s, a, b) => (s === 'N' || s === 'S') === (ax === 'x') ? [s, far(s) - 1 - b, far(s) - 1 - a] : [twin[s], a, b]);
  for (const s in gates) gates[s] = gates[s].sort((p, q) => p[0] - q[0]).reduce((a, q) => { const o = a[a.length - 1]; if (o && q[0] <= o[1] + 6) o[1] = max(o[1], q[1]); else a.push(q.slice()); return a; }, []);
  got.lays.surround = { kind, wide: WIDE[kind], gates };
  return got;
}
// where a cell of the ring is: { side, d: how far in from the plot's edge, t: along that side, gate }, or null inside it
export function ringAt(c, W, L, x, z) {
  const q = [['N', z, x], ['S', L - 1 - z, x], ['W', x, z], ['E', W - 1 - x, z]].reduce((a, b) => b[1] < a[1] ? b : a);
  return q[1] >= c.wide ? null : { side: q[0], d: q[1], t: q[2], gate: c.gates[q[0]].some(([a, b]) => q[2] >= a && q[2] <= b) };
}
