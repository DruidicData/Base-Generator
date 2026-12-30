// A monument before the building (DETAIL-PLAN.md, section 33): one great sculpture on a stepped base with stairs, round or square as its foot is, four pylons at
// its corners and a paved court round it, in line with the way in. It stands in a courtyard, a bailey or a town's square wide enough
// for it, or else in a forecourt added to the plot in front of the main entrance; never on a roof. The base is whole blocks and
// ArchitectureCraft shapes (rounds.js), the sculpture LittleTiles. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { OUT, FLOOR, VOID, COURT, GROUND, STYLES, symAxes, offsetLay } from './layout.js';
import { hallBox } from './factory.js';
import { dull, whole } from './detail.js';
import { SHAPE, matrix } from './shapes.js';
import { roundPlan, roundCut } from './rounds.js';
import { PIECES, PIECE_OPTIONS, figureAt } from './pieces.js';
import { GRAND, GRAND_OPTIONS, finish } from './figures-grand.js';
import { GRAND_A } from './figures-grand-a.js';
import { GRAND_B } from './figures-grand-b.js';
import { GRAND_C } from './figures-grand-c.js';
import { GRAND_D } from './figures-grand-d.js';
import { GRAND_E } from './figures-grand-e.js';
import { GRAND_F } from './figures-grand-f.js';
import { GRAND_G } from './figures-grand-g.js';
import { GRAND_H } from './figures-grand-h.js';
import { GRAND_I } from './figures-grand-i.js';
import { GRAND_J } from './figures-grand-j.js';
import { emblemGrand } from './emblem-grand.js';
import { inBlock, inks, paintedPlain } from './standing.js';
import { ringsAt } from './hallworks.js';
import { ownPiece, ownSculpture, isOwn } from './ownpieces.js';

const { abs, hypot, max, min, floor, ceil, round } = Math;
const PLAIN = PIECE_OPTIONS.filter(([k]) => !/^mix-/.test(k) && !GRAND[k]), SPACE = PLAIN.findIndex(([, l]) => l.startsWith('Space'));
export const MONUMENT_OPTIONS = [...PLAIN.slice(0, SPACE), ...GRAND_OPTIONS, ...PLAIN.slice(SPACE)];
const SUITS = [
  [/tomb$/i, ['sphinx', 'pharaoh', 'obelisk', 'scarab', 'jackal']], [/temple/i, ['idol', 'serpent', 'tree', 'lotus', 'world']], [/castle|keep|timber/i, ['dragon', 'griffin', 'knight', 'lion', 'tree']],
  [/nether/i, ['world', 'dragon', 'phoenix', 'forge', 'lava']], [/end city/i, ['gate', 'dragon', 'galaxy', 'world', 'hole']], [/arcane|alchemist/i, ['gate', 'wizard', 'orrery', 'crystals', 'armillary']],
  [/tomb world/i, ['tesla', 'crystals', 'gate', 'hole', 'forge']], [/steam|brass/i, ['engine', 'gears', 'armillary', 'orrery', 'forge']], [/tidecaller/i, ['whale', 'anchor', 'shell', 'serpent', 'gate']], [/station/i, ['galaxy', 'forge', 'hole', 'world', 'rocket']],
  [/industrial|warehouse|bunker/i, ['forge', 'world', 'gears', 'rocket', 'tesla']], [/brick foundry/i, ['ladle', 'hammer', 'furnace', 'forge', 'engine', 'gears']], [/modern factory/i, ['turbine', 'press', 'still', 'forge', 'rocket', 'tesla']], [/cityscape/i, ['galaxy', 'emblem', 'gate', 'planet', 'knot']], [/./, ['galaxy', 'gate', 'forge', 'world', 'dish']],
];
const suits = cfg => (/tomb world/i.test(cfg.preset || '') ? SUITS.find(([re]) => re.test('tomb world')) : /tomb|pyramid|necropolis/.test(cfg.style || '') ? SUITS[0] : cfg.style === 'castle' ? SUITS[2] : SUITS.find(([re]) => re.test(cfg.preset || 'lab')))[1];
export function monumentName(cfg) {
  if (cfg.fineDetail !== 'tiles' || !cfg.monument || cfg.monument === 'off') return null;
  if (isOwn(cfg.monument)) return ownPiece(cfg, cfg.monument) ? cfg.monument : null;
  if (cfg.monument !== 'theme') return GRAND[cfg.monument] || PIECES.includes(cfg.monument) ? cfg.monument : null;
  const list = suits(cfg);
  return list[(cfg.seed | 0) % list.length] || list[0];
}
// (one of your own is never made smaller than it was built: its base is wide enough for it)
const holds = q => { let n = LEAST; for (let i = LEAST; i <= 35; i++) if (figureWide(i) < max(q.w, q.l)) n = i + 1; return n; };
export const monumentSize = cfg => { const n = max(12, min(35, +cfg.monumentSize || 23)), q = ownPiece(cfg, cfg.monument); return q ? max(n, holds(q)) : n; };      // (one less where the plot's middle asks for it)
const LEAST = 11, GAP = 5;
export const ROUND = 4;      // (ROUND: the way round one in a courtyard. 3 where that makes it possible at all, and 2 where it can't stand out in front either)

// ---------------------------------------------------------------- where it stands
// The plans with room for it, and lays.monuments, one or two of { x, z: the corner of its square, n: how wide, court: how far the paving
// goes on round it, name, kind: 'court' | 'front' | 'hall', walk: the cells of the walk from the door }. Laid out last of all, so the
// building is as it was. A plot more than TWO blocks across has a second, on the far side where it can be.
const TWO = 150;
export function withMonument(S, lays, rise) {
  const name = monumentName(S);
  if (!name) return { lays, rise };
  const wide = max(lays[0].W, lays[0].L) > TWO, one = place(S, lays, rise, name, null), mine = ownPiece(S, name);
  if (mine && one.m) one.m.own = mine;
  if (!one.m) { one.lays.noMonument = true; return one; }
  one.lays.monuments = [one.m]; if (S.monumentAt === 'hall' && one.m.kind !== 'hall') one.lays.noHall = true;
  if (!wide) return one;
  const list = suits(S), next = list[(list.indexOf(name) + 1) % list.length], two = place(S, one.lays, one.rise, next, one.m);
  if (!two.m) return one;
  const { ox = 0, oz = 0 } = two;
  two.lays.monuments = [{ ...one.m, x: one.m.x + ox, z: one.m.z + oz, walk: one.m.walk.map(([x, z]) => [x + ox, z + oz]) }, two.m];
  if (one.lays.noHall) two.lays.noHall = true;
  return two;
}
// one: the first of two, which this is to stand clear of
function place(S, lays, rise, name, one) {
  const style = STYLES[S.style] || {}, g = lays[0], { W, L } = g, mine = ownPiece(S, name), least = mine ? holds(mine) : LEAST, want = monumentSize(S), sym = symAxes(S, W, L) || [];
  // (an accelerator's rings round a factory: the ground from the first ring's feet to the last's)
  const feet = lays.rings && (() => {
    const FC = g.factory.whole || g.factory, { x0, z0 } = hallBox(g), r = lays.rings, us = ringsAt(FC, r), v = FC.wide - 1, out = ceil(r.A + r.th + 3 - v / 2);
    const [u0, u1, v0, v1] = [us[0] - r.w - 2, us[us.length - 1] + r.w + 2, -out, v + out];
    return FC.across ? { x0: x0 + u0, x1: x0 + u1, z0: z0 + v0, z1: z0 + v1 } : { x0: x0 + v0, x1: x0 + v1, z0: z0 + u0, z1: z0 + u1 };
  })();
  const clear = (x, z) => !(feet && x >= feet.x0 && x <= feet.x1 && z >= feet.z0 && z <= feet.z1) && (!one || x < one.x - one.court - 1 || z < one.z - one.court - 1 || x > one.x + one.n + one.court || z > one.z + one.n + one.court);
  const open = (x, z) => x >= 0 && z >= 0 && x < W && z < L && g.ground?.[x + z * W] !== GROUND.WORKS && lays.every(l => { const t = l.type[x + z * W]; return t === OUT || t === COURT; });
  const keep = out => Object.assign(out, Object.fromEntries(Object.entries(lays).filter(([k]) => !/^\d+$/.test(k))));
  // the widest clear square with the building on three sides of it or more
  const courtyard = () => {
    const tight = style.necropolis || S.perimeterWall || g.ground?.includes(GROUND.MOAT) ? 2 : 3;
    const okay = [GROUND.GREEN, GROUND.YARD, GROUND.PLAZA, GROUND.PATH], size = new Uint8Array(W * L); let best = null;
    const free = (x, z) => open(x, z) && clear(x, z) && (g.type[x + z * W] === COURT || !!g.ground && okay.includes(g.ground[x + z * W]));
    for (let z = L - 1; z >= 0; z--) for (let x = W - 1; x >= 0; x--) if (free(x, z)) size[x + z * W] = 1 + (x + 1 < W && z + 1 < L ? min(size[x + 1 + z * W], size[x + (z + 1) * W], size[x + 1 + (z + 1) * W]) : 0);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const s = size[x + z * W]; if (s < least + 2 * tight) continue;
      const w = max(tight, min(ROUND, s - least >> 1));
      for (const n of [min(want, s - 2 * w), min(want, s - 2 * w) - 1]) {
        if (n < least) continue;
        const X = sym.includes('x') ? (W - n) / 2 : x + (s - n >> 1), Z = sym.includes('z') ? (L - n) / 2 : z + (s - n >> 1);
        if (X % 1 || Z % 1 || X < x + w || Z < z + w || X + n > x + s - w || Z + n > z + s - w) continue;
        if (one && hypot(X + n / 2 - one.x - one.n / 2, Z + n / 2 - one.z - one.n / 2) < 60) continue;       // (two are far apart)
        const cx = X + (n >> 1), cz = Z + (n >> 1), walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => { for (let q = 1; ; q++) { const u = cx + a * q, w = cz + b * q; if (u < 0 || w < 0 || u >= W || w >= L) return false; if (!open(u, w)) return true; } }).length;
        if (walls < 3) continue;
        const rank = n * 10 - hypot(2 * X + n - W, 2 * Z + n - L) * 0.4 + walls;
        if (!best || rank > best.rank + 1e-9) best = { rank, x: X, z: Z, n, court: min(3, w - 1), name, kind: 'court', walk: [] };
        break;
      }
    }
    return best;
  };
  // what the walk to a forecourt can start from. A doorway with nothing standing before it, as wide as the walk is
  const from = (side, a, b) => side === 'S' ? [a, L - 1 - b] : side === 'N' ? [a, b] : side === 'E' ? [W - 1 - b, a] : [b, a];       // (b in from that side)
  const wayOut = e => {
    const ns = /[NS]/.test(e.side), along = e.cells.map(q => q[ns ? 0 : 1]), deep = e.cells[0][ns ? 1 : 0], n = /[SE]/.test(e.side) ? (ns ? L : W) - 1 - deep : deep;
    for (let a = min(...along) - 1; a <= max(...along) + 1; a++) for (let b = 0; b < n; b++) if (!open(...from(e.side, a, b))) return false;
    return true;
  };
  // or, with streets, the end of one: what is paved up to the last buildings, at most 16 wide, or the middle of what is wider
  const streets = side => {
    if (!g.ground) return [];
    const wide = /[NS]/.test(side) ? W : L, long = /[NS]/.test(side) ? L : W, out = [], ends = Array.from({ length: wide }, (_, a) => {
      for (let b = 0; b < long; b++) { const [x, z] = from(side, a, b), i = x + W * z; if (g.type[i] !== OUT) return -1; if (PAVED.has(g.ground[i])) return b; }
      return -1;
    });
    for (let a = 0; a < wide; a++) {
      if (ends[a] < 0) continue;
      let e = a; while (e + 1 < wide && ends[e + 1] === ends[a]) e++;
      let lo = a, hi = e; a = e;
      if (hi - lo < 1) continue;
      if (hi - lo > 15) { const m = max(lo + 2, min(hi - 2, (wide - 1) / 2)); lo = ceil(m) - 2; hi = floor(m) + 2; }
      out.push({ side, street: true, cells: Array.from({ length: hi - lo + 1 }, (_, i) => from(side, lo + i, ends[a])) });
    }
    return out;
  };
  // how far out of the middle it is, and how far in (a street before a doorway beside it)
  const far2 = e => { const ns = /[NS]/.test(e.side), q = e.cells[0][ns ? 1 : 0]; return abs(mid(e) - (ns ? W : L) / 2) + (/[SE]/.test(e.side) ? (ns ? L : W) - 1 - q : q) / 4 - (e.street ? 6 : 0); };
  const forecourt = () => {
    if (style.tomb || style.necropolis || S.perimeterWall || g.ground?.includes(GROUND.MOAT)) return null;
    const door = (one?.side ? [{ S: 'N', N: 'S', E: 'W', W: 'E' }[one.side], ...['S', 'N', 'E', 'W'].filter(s => s !== one.side)] : ['S', 'N', 'E', 'W']).map(s => [...streets(s), ...g.entrances.filter(e => e.side === s && e.cells.length && wayOut(e))]).find(q => q.length)
      ?.reduce((a, e) => far2(e) < far2(a) ? e : a);
    if (!door) return null;
    const ns = /[NS]/.test(door.side), far = /[SE]/.test(door.side), wide = ns ? W : L, long = ns ? L : W, c = mid(door);
    let n = min(want, wide - 2); if ((c * 2 + n) % 2) n--;
    if (n < least) return null;
    const a0 = max(1, min(wide - 1 - n, c - n / 2));
    // (as far out as the building comes on that side, along the whole width of the court)
    let edge = far ? 0 : long - 1;
    for (let a = max(0, a0 - 3); a < min(wide, a0 + n + 3); a++) for (let b = 0; b < long; b++) if (!open(ns ? a : b, ns ? b : a) || !clear(ns ? a : b, ns ? b : a)) edge = far ? max(edge, b) : min(edge, b);
    const need = GAP + n + 4, room = far ? long - 1 - edge : edge, add = max(0, need - room), both = sym.includes(ns ? 'z' : 'x'), before = !far || both ? add : 0, total = long + add * (both ? 2 : 1);
    const W2 = ns ? W : total, L2 = ns ? total : L, ox = ns ? 0 : before, oz = ns ? before : 0, moved = new Map(), b0 = far ? edge + before + 1 + GAP : edge + before - GAP - n;
    // the ground of a plot with a bare rim round it (kept for an overhang or for ledges) reaches out over the rim, so no gap is left
    // between the plot and the forecourt: a street that runs out to the edge goes on, and the rest is lawn
    const edged = l => {
      const at = i => l.ground[i] || l.type[i] !== OUT; let x0 = W, x1 = -1, z0 = L, z1 = -1;
      for (let i = 0; i < W * L; i++) if (at(i)) { const x = i % W, z = (i / W) | 0; x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
      return l.ground.map((q, i) => {
        const x = i % W, z = (i / W) | 0, u = max(x0, min(x1, x)), w = max(z0, min(z1, z));
        if (q || l.type[i] !== OUT || u === x && w === z) return q;
        const code = l.ground[u + w * W], a = Math.sign(u - x), b = Math.sign(w - z);
        if (a && b || !PAVED.has(code)) return GROUND.GREEN;
        for (let k = 1; k <= 12; k++) { const c = u + a * k + (w + b * k) * W; if (l.ground[c] !== code && !(PAVED.has(l.ground[c]) && code !== GROUND.WALK)) return GROUND.GREEN; }
        return code;
      });
    };
    const out = keep(lays.map(l => {
      if (!moved.has(l)) {
        const m = { ...offsetLay(l, W2, L2, ox, oz), floor: l.floor };
        if (l.ground) { const plot = edged(l); m.ground = new Uint8Array(W2 * L2); for (let i = 0; i < W2 * L2; i++) m.ground[i] = m.type[i] === OUT ? GROUND.GREEN : 0; for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) m.ground[x + ox + (z + oz) * W2] = plot[x + z * W]; }
        moved.set(l, m);
      }
      return moved.get(l);
    }));
    if (out.pyramid?.box) { const b = out.pyramid.box; out.pyramid = { ...out.pyramid, box: { x0: b.x0 + ox, z0: b.z0 + oz, x1: b.x1 + ox, z1: b.z1 + oz } }; }
    let up = rise; if (rise) { up = new Uint8Array(W2 * L2); for (let i = 0; i < rise.length; i++) up[(i % W + ox) + ((i / W | 0) + oz) * W2] = rise[i]; }
    // the walk from the door to the foot of the stairs, one wider than the door on each side
    const walk = [], along = door.cells.map(q => q[ns ? 0 : 1]), d0 = door.cells[0][ns ? 1 : 0] + before, step = far ? 1 : -1, end = far ? b0 : b0 + n - 1;
    // (a street goes on as it is)
    if (door.street) for (const l of new Set(out)) { if (l.ground) for (const [x, z] of door.cells) { const code = g.ground[x + W * z]; for (let b = d0 + step; far ? b < end : b > end; b += step) l.ground[ns ? x + ox + W2 * b : b + W2 * (z + oz)] = code === GROUND.LINE ? GROUND.ROAD : code; } }
    else for (let a = min(...along) - 1; a <= max(...along) + 1; a++) for (let b = d0 + step; far ? b < end : b > end; b += step) walk.push(ns ? [a, b] : [b, a]);
    return { lays: out, rise: up, ox, oz, m: { x: ns ? a0 : b0, z: ns ? b0 : a0, n, court: 3, name, kind: 'front', side: door.side, walk } };
  };
  // the widest clear square on the ground floor of a room, open to the sky or to the well of an atrium over all of it
  const hall = () => {
    if (one || style.tomb || style.pyramid || style.castle || style.factory || S.style === 'tower') return null;
    let best = null; const square = squareFoot(name, mine);
    for (const sp of g.spaces) {
      if (!sp?.box || !sp.area || sp.round && S.roundRoof === 'spire' || sp.kind === 'corridor' || sp.bridge) continue;
      const b = sp.box, own = (x, z) => x >= b.x0 && z >= b.z0 && x <= b.x1 && z <= b.z1 && g.type[x + z * W] === FLOOR && g.sid[x + z * W] === sp.id, w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1;
      for (let n = min(want, min(w, l) - 4); n >= least; n--) {
        if (best && n * 10 + (sp.kind === 'hub' ? 60 : 0) <= best.rank) break;
        if ((w - n) % 2 || (l - n) % 2) continue;
        const X = b.x0 + (w - n) / 2, Z = b.z0 + (l - n) / 2, cx = X + n / 2, cz = Z + n / 2; let ok = true;
        for (let z = Z - 2; ok && z < Z + n + 2; z++) for (let x = X - 2; ok && x < X + n + 2; x++) {
          const q = hypot(x + 0.5 - cx, z + 0.5 - cz); if (q > n / 2 + 2) { if (square && max(abs(x + 0.5 - cx), abs(z + 0.5 - cz)) < n / 2 && !own(x, z)) ok = false; continue; }
          if (!own(x, z) || q < n / 2 + 0.6 && lays.some((u, k) => { const t = u.type[x + z * W]; return k && t !== VOID && t !== OUT; })) ok = false;
        }
        if (ok) { best = { rank: n * 10 + (sp.kind === 'hub' ? 60 : 0), x: X, z: Z, n, court: 2, name, kind: 'hall', space: sp.id, walk: [] }; break; }
      }
    }
    return best;
  };
  const indoors = S.monumentAt === 'hall' ? hall() : null;
  if (indoors) return { lays, rise, m: indoors };
  const inside = S.monumentAt === 'front' ? null : courtyard();
  if (inside && (inside.n >= min(want, 15) || S.monumentAt === 'court')) return { lays, rise, m: inside };
  const front = S.monumentAt === 'court' ? null : forecourt();
  if (front) return front;
  const other = inside || courtyard();
  return { lays, rise, m: other };
}
const mid = e => { const a = e.cells.map(q => q[/[NS]/.test(e.side) ? 0 : 1]); return (min(...a) + max(...a) + 1) / 2; };

const PAVED = new Set([GROUND.ROAD, GROUND.LINE, GROUND.WALK, GROUND.PATH, GROUND.PLAZA]);

// ---------------------------------------------------------------- the sculpture
export const REDRAWN = { ...GRAND_A, ...GRAND_B, ...GRAND_C, ...GRAND_D, ...GRAND_E, ...GRAND_F, ...GRAND_G, ...GRAND_H, ...GRAND_I, ...GRAND_J, emblem: emblemGrand }, drawn = new Map(), NAMES = [null];
// Paints a figure's parts into its grid, the first on top; what is 'none' stays empty. Gives the highest row with anything in it
const CUT = 255;
function paint(parts, { a, N, M, layer, unit, mid }) {
  let top = 0, was = null, k = 0;
  for (const p of parts) {
    const [x0, y0, z0] = [p.lo[0] + mid, p.lo[1] - 9, p.lo[2] + mid].map(q => max(0, floor(q / unit))), x1 = min(N - 1, floor((p.hi[0] + mid) / unit)), y1 = min(M - 1, floor((p.hi[1] - 9) / unit)), z1 = min(N - 1, floor((p.hi[2] + mid) / unit));
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0, i = x0 + N * z + layer * y; x <= x1; x++, i++) {
      if (a[i]) continue;
      const q = p.at((x + 0.5) * unit - mid, 9 + (y + 0.5) * unit, (z + 0.5) * unit - mid);
      if (!q) continue;
      if (q === 'none') { a[i] = CUT; continue; }
      if (q !== was) { was = q; k = NAMES.indexOf(q); if (k < 0) k = NAMES.push(q) - 1; }
      a[i] = k; if (y > top) top = y;
    }
  }
  for (let i = 0; i < a.length; i++) if (a[i] === CUT) a[i] = 0;
  return top;
}
// The sculpture n blocks across as a grid of colours, in steps of `cut` sixteenths: { n, rows, cut, C, at(x, y, z), kind(x, y, z) }
const painter = name => {
  if (REDRAWN[name]) { const parts = REDRAWN[name].parts(); return (x, y, z) => { for (const p of parts) if (x >= p.lo[0] && x <= p.hi[0] && y >= p.lo[1] && y <= p.hi[1] && z >= p.lo[2] && z <= p.hi[2]) { const q = p.at(x, y, z); if (q) return q === 'none' ? null : q; } return null; }; }
  return GRAND[name] || ((x, y, z) => { const q = figureAt(name, x, y, z, 0); return q && finish(name, q, x, y, z); });
};
// whether a figure's foot fills the corners of its square: it stands on square steps then, not on round ones
const feet = new Map();
export function squareFoot(name, own) {
  if (own) return !roundFoot(own);
  if (!feet.has(name)) {
    const draw = painter(name); let some = 0, all = 0;
    for (const y of [9.5, 10.5]) for (let x = 15.5; x < 24; x++) for (let z = 15.5; z < 24; z++) { const q = hypot(x, z); if (q > 25.4 && q < 28) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { all++; if (draw(a * x, y, b * z)) some++; } }
    feet.set(name, some > all * 0.4);
  }
  return feet.get(name);
}
// (one of your own: round steps where its foot is round)
const roundFoot = q => { const g = ownSculpture(q, max(q.w, q.l)), N = 16 * g.n, r = N / 2 + 1; for (let y = 0; y < 8; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (hypot(x + 0.5 - N / 2, z + 0.5 - N / 2) > r && g.at(x, y, z)) return false; return true; };
function sculpture(name, n, own) {
  const key = `${name}|${n}`;
  if (drawn.has(key)) return drawn.get(key);
  if (own) { const s = ownSculpture(own, n); if (drawn.size > 3) drawn.clear(); drawn.set(key, s); return s; }
  const cut = 2, C = 8, N = n * C, k = n / 3, big = REDRAWN[name], M = ceil(((big && big.high || 65) - 9) / 48 * n) * C, layer = N * N, a = new Uint8Array(layer * M), draw = big ? null : painter(name); let top = 0;
  if (big) top = paint(big.parts(), { a, N, M, layer, unit: cut / k, mid: 8 * n / k });
  else for (let y = 0; y < M; y++) { const Y = 9 + (y + 0.5) * cut / k; for (let z = 0; z < N; z++) { const Z = ((z + 0.5) * cut - 8 * n) / k; for (let x = 0; x < N; x++) {
    const q = draw(((x + 0.5) * cut - 8 * n) / k, Y, Z);
    if (!q) continue;
    let i = NAMES.indexOf(q); if (i < 0) i = NAMES.push(q) - 1;
    a[x + N * z + layer * y] = i; top = y;
  } } }
  // (nothing of the foot of one on round steps hangs over them)
  if (!squareFoot(name)) { const plan = roundPlan(n / 2); for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (plan.out((x + 0.5) / C - n / 2, (z + 0.5) / C - n / 2) > 0) for (let y = 0; (y + 0.5) * cut / k < 7 && y < M; y++) a[x + N * z + layer * y] = 0; }
  const rows = floor(top / C) + 1, kind = new Uint8Array(n * n * rows), seen = (i, x, y, z) => x === 0 || z === 0 || x === N - 1 || z === N - 1 || y === M - 1 || y > 0 && !a[i - layer] || !a[i - 1] || !a[i + 1] || !a[i - N] || !a[i + N] || !a[i + layer];
  // of each block: 0 nothing in it, 1 some, 2 nothing that shows. What is inside takes the block's commonest colour (of two as common, the first by name, so what was drawn before makes no difference), so it cuts into fewer tiles
  const tally = new Uint16Array(256), hid = [];
  for (let y = 0; y < rows; y++) for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
    let any = 0; tally.fill(0); hid.length = 0;
    for (let j = 0; j < C; j++) for (let l = 0; l < C; l++) for (let i = 0; i < C; i++) { const X = x * C + i, Z = z * C + l, Y = y * C + j, q = X + N * Z + layer * Y; if (!a[q]) continue; if (seen(q, X, Y, Z)) { tally[a[q]]++; any = 1; } else hid.push(q); }
    let best = 0; if (any && hid.length) for (let i = 1; i < NAMES.length; i++) if (tally[i] > tally[best] || tally[i] && tally[i] === tally[best] && NAMES[i] < NAMES[best]) best = i;
    if (any) for (const q of hid) a[q] = best;
    kind[x + n * (z + n * y)] = any ? 1 : hid.length ? 2 : 0;
  }
  const s = { n, rows, cut, C, at: (x, y, z) => NAMES[a[x + N * z + layer * y]], kind: (x, y, z) => kind[x + n * (z + n * y)] };
  if (drawn.size > 3) drawn.clear();
  drawn.set(key, s);
  return s;
}

// ---------------------------------------------------------------- the base
const bright = q => { const n = parseInt(q.color || '8a8f94', 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); };
const tiersOf = n => n >= 15 ? 3 : 2;
// (the bottom step is two deep, for the line of light along it)
const inset = t => t ? t + 1 : 0, figureWide = n => n - 2 * inset(tiersOf(n) - 1);
// The plan of step t (0: the lowest): round, or square with room for the pylons at the lowest one's corners
const stepPlan = (s, t) => {
  const h = s.n / 2 - inset(t); if (!squareFoot(s.name, s.own)) return roundPlan(h);
  const w = t ? 0 : pylonWide(s.n); return { A: h, B: h, square: true, out: (x, z) => { x = abs(x); z = abs(z); return max(x - h, z - h, min(x, z) - h + w); } };
};
const stepCut = (plan, x, z) => plan.square ? plan.out(x, z) < 0 ? 'full' : null : roundCut(plan, x, z);
const classical = cfg => !/tomb world/i.test(cfg.preset || '') && (/castle|keep|timber|temple|tomb|arcane|alchem|tidecaller|brass|steam|desert|brick foundry/i.test(cfg.preset || '') || /castle|pyramid/.test(cfg.style || ''));
const blocksOf = palette => {
  const D = palette.detail, all = [palette.wall, palette.base, palette.pillar, palette.frame].filter(q => q && dull(q) && whole(q)).sort((a, b) => bright(b) - bright(a));
  return { pale: all[0] || D.white, dark: all[all.length - 1] || D.gray, accent: [palette.accent, palette.frame].find(q => q && dull(q)) || D.white };
};
// how high it stands, in blocks over the ground
const pylons = s => s.kind !== 'hall';
export const monumentHigh = s => tiersOf(s.n) + max(sculpture(s.name, figureWide(s.n), s.own).rows, pylons(s) ? pylonHigh(s.n) + 1 : 0);
// a hall: a round tower of windows over it and a dome of glass on that. How high the dome rises, where its foot is, and what the model is to be tall enough for
const domeHigh = s => round((s.n / 2 + 2) * 0.62), drumTop = (s, roof) => max(roof + 4, s.y + monumentHigh(s) + 1);
export const monumentTop = (s, roof) => s.kind === 'hall' ? drumTop(s, roof) + domeHigh(s) + 3 : s.y + 1 + monumentHigh(s);
const pylonHigh = n => round(n * 0.42) + 1;
const pylonWide = n => n >= 15 ? 2 : 1;
// The corners of its square, where the pylons stand: [x, z, dx, dz], dx and dz the way in to the middle
const corners = s => { const w = pylonWide(s.n), f = s.n - w; return [[s.x, s.z, 1, 1], [s.x + f, s.z, -1, 1], [s.x, s.z + f, 1, -1], [s.x + f, s.z + f, -1, -1]]; };

// Whole blocks and shapes, laid before the tiles go in. put(x, y, z, block | undefined to clear it, shape)
export function layMonument({ model, s, cfg, palette, lights, put }) {
  const { W, L, H, vox, pal } = model, { pale, dark, accent } = blocksOf(palette), n = s.n, cx = s.x + n / 2, cz = s.z + n / 2, F = s.y, cuts = cfg.shapes !== false, T = tiersOf(n);
  const v = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L ? 0 : vox[x + W * (z + L * y)], paving = roundPlan(n / 2 + s.court), square = squareFoot(s.name, s.own), lamp = lights && palette.light;
  const facing = (shape, dx, dz) => { for (let turn = 0; turn < 4; turn++) { const m = matrix(0, turn); if (m[0][2] === dx && m[2][2] === dz) return { shape, side: 0, turn, cut: 'round' }; } };
  // the paved court: rings of paving, with lamps let into it, and the walk to the door
  for (const [x, z] of s.walk) if (!v(x, F + 1, z)) put(x, F, z, pale);
  for (let z = s.z - s.court; z < s.z + n + s.court; z++) for (let x = s.x - s.court; x < s.x + n + s.court; x++) {
    if (x < 0 || z < 0 || x >= W || z >= L || !s.open(x, z)) continue;
    const a = x + 0.5 - cx, b = z + 0.5 - cz, c = roundCut(paving, a, b), foot = square && abs(a) < n / 2 && abs(b) < n / 2, corner = foot || pylons(s) && abs(a) > n / 2 - pylonWide(n) - 1 && abs(b) > n / 2 - pylonWide(n) - 1 && abs(a) < n / 2 + 1 && abs(b) < n / 2 + 1;
    if (!c && !corner) continue;
    for (let y = F + 1; y < (s.kind !== 'hall' ? H : !c ? F + T + 3 : F + s.high + (hypot(a, b) < n / 2 + 0.6 ? 1 : 0)); y++) if (v(x, y, z)) put(x, y, z, undefined);
    const q = hypot(a, b) - n / 2, spoke = abs(min(abs(a), abs(b)) / max(abs(a), abs(b)) - 0.42) < 0.05, bare = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([g, h]) => !v(x + g, F, z + h));
    put(x, F, z, q > s.court - 1.2 ? dark : lamp && q > 0.3 && q < 1.5 && spoke && min(abs(a), abs(b)) > n / 5 ? lamp : pale, c && c !== 'full' && cuts && bare && !corner ? c : null);
  }
  // the steps, round, with a flight of stairs up each side
  const flight = n % 2 ? 1.5 : n >= 16 ? 2 : 1;
  for (let t = 0; t < T; t++) {
    const plan = stepPlan(s, t);
    for (let z = s.z - 1; z <= s.z + n; z++) for (let x = s.x - 1; x <= s.x + n; x++) {
      const a = x + 0.5 - cx, b = z + 0.5 - cz, onX = abs(b) < flight, onZ = abs(a) < flight, c = onX && abs(a) < plan.A || onZ && abs(b) < plan.B ? 'full' : stepCut(plan, a, b), Y = F + 1 + t;
      if (c) put(x, Y, z, t === 1 ? dark : pale, c !== 'full' && cuts ? c : null);
      else if (onX && abs(a) < plan.A + 1) put(x, Y, z, accent, cuts ? facing(SHAPE.stairs, -Math.sign(a), 0) : null);
      else if (onZ && abs(b) < plan.B + 1) put(x, Y, z, accent, cuts ? facing(SHAPE.stairs, 0, -Math.sign(b)) : null);
    }
  }
  // (whole blocks of one of your own are blocks here too)
  if (s.own) {
    const w = figureWide(n), g = sculpture(s.name, w, s.own), x0 = s.x + (n - w) / 2, z0 = s.z + (n - w) / 2;
    for (let y = 0; y < g.rows; y++) for (let z = 0; z < w; z++) for (let x = 0; x < w; x++) { const q = g.kind(x, y, z) === 1 && g.whole(x, y, z), b = q && palette.detail[q]; if (b && b.dye == null && (lights || !b.light)) put(x0 + x, F + 1 + T + y, z0 + z, b); }
  }
  if (s.kind === 'hall') layHall({ s, model, palette, lamp, put, v, pale, dark, accent, cuts });
  // the pylons: columns in an old building's court
  else if (classical(cfg)) for (const [x, z] of corners(s)) {
    const w = pylonWide(n), h = pylonHigh(n);
    for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) put(x + a, F + 1, z + b, dark);
    if (w > 1) continue;
    for (let y = 2; y <= h; y++) put(x, F + y, z, pale, cuts ? { shape: y === 2 ? SHAPE.pillarBase : y === h ? SHAPE.corinthianCapital : SHAPE.pillar, side: 0, turn: 0, cut: 'round' } : null);
  }
}

// The round tower over a hall: the ceilings under it opened, a wall of windows between piers, and a ribbed dome of glass
function layHall({ s, model, palette, lamp, put, v, pale, dark, accent, cuts }) {
  const { H } = model, n = s.n, cx = s.x + n / 2, cz = s.z + n / 2, outer = roundPlan(n / 2 + 2), roof = s.roof, top = drumTop(s, roof), rise = domeHigh(s), R = n / 2 + 1.6, cells = [];
  for (let z = s.z - 2; z < s.z + n + 2; z++) for (let x = s.x - 2; x < s.x + n + 2; x++) { const a = x + 0.5 - cx, b = z + 0.5 - cz, c = roundCut(outer, a, b); if (c) cells.push([x, z, a, b, c, hypot(a, b)]); }
  const has = new Map(cells.map(q => [q[0] + ',' + q[1], q])), rim = q => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => !has.has(q[0] + a + ',' + (q[1] + b))) || q[4] !== 'full';
  const lift = q => max(0, round(rise * Math.sqrt(max(0, 1 - (q[5] / R) ** 2))));
  for (const q of cells) {
    const [x, z, a, b, c] = q, edge = rim(q), piece = c !== 'full' && cuts ? c : null, A = abs(a), B = abs(b), pier = abs(A - B) < 1.1 || c !== 'full' && min(A, B) > n * 0.2;
    for (let y = edge ? roof + 1 : s.y + 1 + s.high; y < H; y++) if (v(x, y, z)) put(x, y, z, undefined);
    if (edge) { for (let y = roof + 1; y <= top; y++) put(x, y, z, y === roof + 1 ? dark : y === top ? accent : pier ? pale : palette.glass, y === roof + 1 || y === top || pier ? piece : null); continue; }
    // the dome: from its lowest neighbour's height up to its own, so there are no gaps
    const h = lift(q), lo = min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([g, f]) => { const o = has.get(x + g + ',' + (z + f)); return o && !rim(o) ? lift(o) : 0; })), rib = min(A, B) < 0.8 || abs(A - B) < 0.6;
    for (let y = min(h, lo + 1); y <= h; y++) put(x, top + y, z, q[5] < 1.2 ? lamp || accent : rib ? dark : palette.glass, null);
  }
}

// a pylon w blocks wide and h high at (x, y, z) sixteenths from the middle of its foot; old: a fluted column with a bowl of fire
const pylon = (x, y, z, w, h, old) => {
  const R = 8 * w, T = 16 * h, a = abs(x), b = abs(z), o = max(a, b, (a + b) * 0.7071), r = hypot(x, z);
  if (old) {
    if (y < 6) return max(a, b) < R - 2 ? y > 4 && max(a, b) > R - 4 ? null : 'body' : null;
    if (y < 14) return r < R - 4 - abs(y - 10) * 0.4 ? y > 8 && y < 11 ? 'gold' : 'body' : null;
    if (y < T - 34) return r < R - 6 - (y / T) * 1.5 - (abs(((Math.atan2(z, x) / Math.PI * 8) % 1 + 1) % 1 - 0.5) < 0.24 ? 1.4 : 0) ? 'body' : null;
    if (y < T - 22) { const t = (y - T + 34) / 12; return r < R - 7.5 + t * 5 ? t < 0.2 || t > 0.8 ? 'gold' : ((Math.atan2(z, x) / Math.PI * 4 + t * 0.4) % 1 + 1) % 1 < 0.5 ? 'body' : 'pale' : null; }
    if (y < T - 18) return max(a, b) < R - 2 ? 'body' : null;
    if (y < T - 10) { const t = (y - T + 18) / 8; return r < 5 + t * (R - 8) ? t > 0.75 ? r < R - 6 ? 'orangelight' : 'gold' : 'iron' : null; }
    const t = (y - T + 10) / 16; return t < 1 && r < (R - 8) * (1 - t) * (0.8 + 0.35 * Math.sin(Math.atan2(z, x) * 3 + y * 0.5)) + 0.8 ? t < 0.35 ? 'whitelight' : t < 0.7 ? 'amberlight' : 'orangelight' : null;
  }
  const t = y / T, q = (R - 2) * (1 - 0.62 * t ** 0.8);
  if (y > T) return y < T + 12 && a + b + abs(y - T - 6) < 6.5 ? 'glow' : null;
  if (y < 4) return o < R - 1 ? 'body' : null;
  const band = abs(y - T * 0.24) < 2 || abs(y - T * 0.58) < 2 || y > T - 4;
  if (band) return o < q + 1.2 ? 'gold' : null;
  if (o > q) return null;
  return min(a, b) < 1.2 && o > q - 1.6 ? 'glow' : min(a, b) < 2.6 && o > q - 1.6 ? null : 'ink';
};

// (cut in steps of two sixteenths: boxesOf need only look at every other one. One of your own is in single ones)
const halves = (cut, at) => Object.assign(at, { half: cut === 2 });
export function planMonument({ s, cfg, palette, roleBlock, noLights, v, has, add, inside }) {
  const w = figureWide(s.n), T = tiersOf(s.n), g = sculpture(s.name, w, s.own), lit = !noLights, { pale, dark, accent } = blocksOf(palette), bar = roleBlock('bar') || palette.bar || accent, { C, cut } = g;
  const more = { air: true, mat: pale, ink: dark, tints: [accent, bar], line: bar, outside: true, entry: true }, put = (x, y, z, key, at, what, deep = () => false) => {
    if (inside(x, y, z) && !v(x, y, z) && !has(x, y, z)) add(x, y, z, 'monument', what, `${key}|${lit}`, m => paintedPlain(m, lit, at, deep), more);
  };
  const x0 = s.x + (s.n - w) / 2, z0 = s.z + (s.n - w) / 2, Y0 = s.y + 1 + T;
  for (let y = 0; y < g.rows; y++) for (let z = 0; z < w; z++) for (let x = 0; x < w; x++) if (g.kind(x, y, z) === 1)
    put(x0 + x, Y0 + y, z0 + z, `${s.name}|${w}|${x}|${y}|${z}`, halves(cut, (a, b, c) => g.at(x * C + floor(a / cut), y * C + floor(b / cut), z * C + floor(c / cut))), 'Monument',
      (a, b, c) => { const i = x * C + floor(a / cut), j = y * C + floor(b / cut), k = z * C + floor(c / cut), end = w * C - 1; return i > 0 && k > 0 && i < end && k < end && !!(g.at(i - 1, j, k) && g.at(i + 1, j, k) && g.at(i, j, k - 1) && g.at(i, j, k + 1) && g.at(i, j + 1, k) && (!j || g.at(i, j - 1, k))); });
  // a line of light along the edge of the bottom step, between the stairs
  const cx = s.x + s.n / 2, cz = s.z + s.n / 2;
  for (let t = 0; t < 1; t++) {
    const plan = stepPlan(s, 0);
    for (let z = s.z; z < s.z + s.n; z++) for (let x = s.x; x < s.x + s.n; x++) {
      const key = `step|${plan.square ? 'square' : 'round'}|${s.n}|${t}|${x - s.x}|${z - s.z}`, at = (a, b, c) => { if (b > 1) return null; const e = 16 * plan.out(x + (2 * floor(a / 2) + 1) / 16 - cx, z + (2 * floor(c / 2) + 1) / 16 - cz); return e < -3 && e > -6 && min(abs(x + a / 16 - cx), abs(z + c / 16 - cz)) > (s.n % 2 ? 1.6 : s.n >= 16 ? 2.1 : 1.1) ? 'glow' : null; };
      if (inBlock(key, at)) put(x, s.y + 2 + t, z, key, at, 'Monument');
    }
  }
  const pw = pylonWide(s.n), ph = pylonHigh(s.n), old = classical(cfg);
  if (pylons(s)) for (const [x, z] of corners(s)) for (let y = 0; y <= ph + 1; y++) for (let a = 0; a < pw; a++) for (let b = 0; b < pw; b++) {
    const small = old && pw === 1, key = `pylon|${pw}|${ph}|${old}|${a}|${b}|${y}`;
    const at = (i, j, k) => { i = 2 * floor(i / 2) + 1; j = 2 * floor(j / 2) + 1; k = 2 * floor(k / 2) + 1; return small ? y === ph && hypot(i - 8, k - 8) < 7 - j * 0.35 ? j < 3 ? 'gold' : j < 8 ? 'amberlight' : 'orangelight' : null : pylon(16 * a + i - 8 * pw, 16 * y + j, 16 * b + k - 8 * pw, pw, ph, old); };
    if (inBlock(key, at)) put(x + a, s.y + 1 + (old && pw > 1 ? 1 : 0) + y, z + b, key, at, 'Monument');
  }
}
