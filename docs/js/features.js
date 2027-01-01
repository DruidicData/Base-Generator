// The planner's plain features redone in LittleTiles detail (DETAIL-PLAN.md, section 23): street lamps, fountains, obelisks,
// statues and streets; a castle's battlements, portcullis and drawbridge; lit niches, the sarcophagus and glass roofs. The build notes where it
// puts each (note, in build.js) and carving.js calls planFeatures first, so the rest keeps clear of them. Each stands in the blocks it stood in.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { deckTile, stepTile } from './catwalks.js';
import { cabTile, hookTile } from './hallworks.js';
import { roofSignAt } from './roofsign.js';
import { planSurround } from './surrounds.js';
import { GROUND } from './layout.js';
import { SIDES, depth, along, whole, dull, isClear } from './detail.js';
import { stretch } from './railings.js';
import { planPools, paneRail } from './pools.js';
import { SHINING, inks, inBlock, painted, paintedPlain } from './standing.js';
import { ownPiece, standing } from './ownpieces.js';
import { ball, limb, both } from './figures-parts.js';
import { MOTIFS, signsFor } from './hangings.js';
import { deskFor } from './desks.js';
import { stained } from './stained.js';
import { figureAt, pieceFor } from './pieces.js';

const { abs, hypot, max, min, floor, sqrt, atan2, sin, PI } = Math;
const eight = (x, z) => max(abs(x), abs(z), (abs(x) + abs(z)) * 0.7071);
// one of a theme's signs, 9 across and up to 9 high: is there anything of it at u (from its left), w (from its top)?
const signed = (k, u, w) => { const q = u >= 0 && u < 9 && w >= 0 ? MOTIFS[k].charm[floor(w)]?.[floor(u)] : null; return q === '#' || q === 'o'; };

// ---------------------------------------------------------------- shapes: x and z from the middle of the foot, y up from it, in sixteenths
// A lantern on a post, and a blade of light in a dark frame: 3 blocks high
export function lamp(kind, x, y, z) {
  const a = abs(x), b = abs(z), r = max(a, b);
  if (kind === 'blade') {
    if (y < 2) return r < 5 ? 'body' : null;
    if (r > 3 || y > 47) return null;
    return y < 20 || y > 45 || a > 2 && b > 2 ? 'body' : r > 2 ? null : r > 1 ? 'glow' : 'lamp';
  }
  if (y < 4) return r < (y < 2 ? 5 : 4) ? 'body' : null;
  if (y < 28) return eight(x, z) < (y < 9 ? 3 : 2) || y > 25 && r < 3 ? 'body' : null;
  if (y < 32) return r < (y < 30 ? 5 : 6) ? 'body' : null;
  if (y < 42) return r > 5 ? null : a > 4 && b > 4 ? 'body' : r > 4 ? 'amberlight' : 'lamp';
  if (y < 47) return r < (y < 43 ? 7 : 6.5 - (y - 43) * 1.4) ? 'body' : null;
  return r < 1 ? 'gold' : null;
}
// Bowls on a stem, one over the other, with water that runs over from each to the next and down to the pool. y from the water. R: how far the lowest
// reaches from the middle (three bowls from 24 on, two below); fountainSize: the blocks it takes to each side of its middle one, and up
const bowls = R => R < 24 ? [[9, R], [27, R * 0.57]] : [[10, R], [10 + R * 0.58, R * 0.62], [10 + R * 1.06, R * 0.34]].map(q => q.map(Math.round));
export const fountainSize = R => { const b = bowls(R); return [Math.ceil((R + 1.5 - 8) / 16), Math.ceil((b[b.length - 1][0] + 8 + R * 0.55) / 16)]; };
export function fountain(x, y, z, R) {
  const b = bowls(R), top = b[b.length - 1][0] + 7, r = hypot(x, z), jet = R * 0.55;
  if (r < 1 && y < top - 1) return 'lamp';
  for (let i = 0; i < b.length; i++) {
    const [h, w] = b[i], k = y - h, foot = i ? b[i - 1][0] + 6 : 0;
    if (k >= 0 && k <= 7 && r <= 4 + (w - 4) * sqrt(k / 7)) return r < w - 2.5 && k > 4 ? k > 6 ? null : k > 5 ? 'still' : 'sky' : k > 6 ? 'ink' : 'body';
    if (y < h && y >= foot && r < (y < foot + 3 ? 0.31 : 0.17) * (i ? b[i - 1][1] * 0.7 : R) + (y > h - 2 ? 1 : 0)) return 'body';
    // the water over its edge: thin streams, more of them round a wide bowl
    const n = w > 28 ? 12 : 8, a = abs(((atan2(z, x) / PI * n / 2 + n + 0.5) % 1) - 0.5);
    if (r > w - 1 && r < w + 1 && y < h + 6 && y >= foot && a * 2 * PI * w / n < 1.6) return 'water';
  }
  return y >= top - 1 && y < top + jet && r < 2.6 - (y - top) * 2.1 / jet ? 'water' : null;
}
// A shaft that narrows to a gold tip, h sixteenths high, with signs down each side
export function obelisk(x, y, z, h, signs, old, sign) {
  const r = max(abs(x), abs(z)), top = h - 14, w = 7.4 - (y - 10) * 2.8 / (top - 10);
  if (y < 10) return r < (y > 3 && y < 8 ? 7 : 8) ? y > 3 && y < 8 ? 'body' : 'ink' : null;
  if (y > top) { const e = 5.4 * (1 - (y - top) / 13.5); return r > e ? null : r < e - 1.6 && r < 2 && y < top + 7 ? 'lamp' : old ? 'gold' : 'glow'; }
  if (r > w) return null;
  const n = floor((top - 14) / 12), k = floor((y - 13) / 12);
  if (r > w - 1 && k >= 0 && k < n && signed(signs[(n - 1 - k) % signs.length], (abs(z) > abs(x) ? x : z) + 4.5, 11 - (y - 13 - k * 12))) return sign;
  return 'body';
}
// A statue on a plinth, 4 blocks high, that looks south: a ram with the sun between its horns
const RAM = [both(limb([[2.4, 21, -0.5, 1.5], [4.6, 23, -2.5, 1.5], [5.6, 20.5, -3.5, 1.4], [5, 18, -1, 1.1], [4.4, 19, 1.4, 0.8]], 'gold')), both(ball(2.2, 20.6, 2.8, 0.8, 0.8, 0.9, 'dark')),
  ball(0, 30, 0, 5, 5, 1.6, (x, y) => hypot(x, y - 30) > 4 ? 'gold' : 'amberlight'), limb([[0, 23, 0, 1], [0, 26, 0, 1]], 'gold'),
  ball(0, 20, 0.5, 3, 3.4, 3.6, 'body'), ball(0, 18, 4, 2, 2, 3, 'body'), limb([[0, 9, -1.5, 3.6], [0, 16, -0.5, 2.8]], 'body'), both(limb([[2.8, 8, 0, 1.6], [2.8, 2, 1.5, 1.5], [2.8, 1.4, 5.5, 1.3]], 'body')),
  both(ball(3.4, 4, -3.4, 2.6, 3.6, 3.6, 'body')), ball(0, 5.5, -3, 4, 4.5, 4, 'body')];
// (lab: a crystal adrift between two claws in its place)
export function statue(x, y, z, sign, paint, lab) {
  const r = max(abs(x), abs(z));
  if (y < 26) {
    if (y < 3 || y > 23) return r < 7.8 ? 'ink' : null;
    return r > 7 ? null : r > 6 && signed(sign, (abs(z) > abs(x) ? x : z) + 4.5, 18 - y) ? paint : 'body';
  }
  if (lab) {
    const h = y - 26, c = hypot(x, z), claw = h < 3 ? 5.5 : h < 24 ? 5.5 + 2 * sin((h - 3) / 21 * PI) : 0;
    if (abs(x) + abs(z) < min(4.4, (h - 5) * 0.6, (31 - h) * 0.5)) return x > -0.6 && x < 0.6 ? 'ink' : 'amberlight';
    return h < 3 ? c < 6.4 ? 'body' : null : h < 26 - abs(z) && abs(z) < 1.4 && abs(abs(x) - claw) < 1.2 ? h > 11 && h < 13 ? 'amberlight' : 'ink' : null;
  }
  for (const q of RAM) { const m = q.at(x, y - 26, z); if (m) return m; }
  return null;
}

// ---- the things in the niches: r from their middle, h up from the shelf
const THINGS = {
  urn: (x, h, z) => { const r = hypot(x, z), R = h < 1 ? 2.6 : h < 2 ? 1.6 : h < 10 ? 1.6 + 2.4 * sin((h - 2) / 8 * PI * 0.8) : h < 11 ? 1.8 : h < 12 ? 2.8 : 0; return r < R ? h > 6 && h < 8 ? 'gold' : 'copper' : null; },
  jackal: (x, h, z) => { const r = hypot(x, z); if (h < 9) return r < 2.6 + h * 0.12 ? h > 4 && h < 6 ? 'gold' : 'sand' : null; if (h < 13) return r < 2.4 || abs(x) < 1 && z < 0 && z > -4 && h < 11 ? 'dark' : null; return h < 16 && abs(abs(x) - 1.5) < 0.9 && abs(z) < 0.9 ? 'dark' : null; },
  flask: (x, h, z) => { const r = hypot(x, z), R = h < 7 ? sqrt(max(0, 14 - (h - 3.4) ** 2)) : h < 12 ? 1.2 : 0; return h > 11 && h < 13 && r < 1.6 ? 'wood' : r > R ? null : h < 4.6 && r < R - 0.6 ? 'accent' : 'glass'; },
  crystal: (x, h, z) => h < 2 ? eight(x, z) < 3.4 ? 'ink' : null : abs(x) + abs(z) < min(3.6, (h - 1) * 1.2, (15 - h) * 0.7) ? 'glow' : null,
  books: (x, h, z) => { const k = floor((x + 4) / 2); if (k < 0 || k > 3 || abs(z) > 2.6 || h > [11, 9, 12, 10][k]) return null; return h > 2 && h < 4 && z < 0 ? 'gold' : ['red', 'accent', 'moss', 'brown'][k]; },
  orb: (x, h, z) => h < 1 ? eight(x, z) < 3.4 ? 'ink' : null : h < 4 ? hypot(x, z) < 1.4 ? 'ink' : null : hypot(x, h - 8, z) < 4 ? abs(h - 8) < 1 ? 'pale' : 'accent' : null,
  bust: (x, h, z) => h < 3 ? eight(x, z) < 3 ? 'ink' : null : h < 6 ? hypot(x / 4, z / 2.4) < 1 - (h - 3) * 0.1 ? 'pale' : null : h < 7 ? hypot(x, z) < 1.4 ? 'pale' : null : hypot(x / 2.4, (h - 10) / 3.4, z / 2.6) < 1 || abs(x) < 0.6 && z < -2 && z > -3.4 && abs(h - 9.5) < 1 ? 'pale' : null,
};
const SHELF = { scribe: ['jackal', 'urn', 'bust'], potions: ['flask', 'crystal', 'books'], writing: ['books', 'urn', 'bust'], bench: ['flask', 'orb', 'books'], office: ['crystal', 'orb', 'flask'] };
// An arched niche in a wall, 2 blocks high: u along, y up, d in from the front. The light runs round the arch behind the thing in it
export function niche(what, u, y, d) {
  const off = abs(u - 7.5), arch = y > 20 ? hypot(off, y - 20) : y < 3 ? 99 : off;
  if (arch > 5.5) return d === 0 && (y >= 1 && y < 3 && off < 7.6 || y >= 3 && arch < 7.2) ? 'ink' : 'body';
  if (d > 10) return d > 11 ? 'body' : arch > 4 ? 'amberlight' : 'body';
  return d < 2 ? null : THINGS[what](u - 7.5, y - 2.5, d - 6);
}

// ---- a sarcophagus: a chest with a carved lid in the shape of whoever lies in it. x across, t along from the feet to the head, both as if the
// chest were 3 blocks by 5; y up; edge: how far in from its sides
// (lab: a sealed capsule in its place, lit within)
export function coffin(x, y, t, edge, lab) {
  const a = abs(x);
  if (y < 3 || y >= 13 && y < 16) return edge < 0 ? null : y >= 14 && y < 15 && edge < 1 ? 'gold' : 'ink';
  if (y < 13) return edge < 1 ? null : edge < 2 && floor((abs(t) + 1) / 3) % 3 === 0 && floor((a + 1) / 3) % 3 !== 1 && y > 4 && y < 12 ? 'gold' : 'body';
  if (lab) {
    const e = abs(t), W = e > 36 ? 0 : e > 28 ? 6 + sqrt(max(0, 64 - (e - 28) ** 2)) : 14;
    if (a >= W) return y < 17 && edge >= 1 ? 'ink' : null;
    const H = 13 * sqrt(1 - (a / 14.5) ** 2) - (e > 28 ? (e - 28) * 0.6 : 0), h = y - 16;
    return h > H ? null : e > 27 ? e < 28.6 ? 'gold' : 'body' : e % 13.5 < 1.6 || a < 1 ? h > H - 1.2 ? 'gold' : 'ink' : h > H - 1.6 ? 'amberlight' : 'body';
  }
  // (narrow at the feet, wide at the shoulders, round at the head)
  const w = t < -36 ? 0 : t < -31 ? 11 : t < 12 ? 9 + (t + 31) * 0.2 : t < 18 ? 17.6 - (t - 12) * 1.2 : t < 36 ? 11 * sqrt(max(0, 1 - ((t - 24) / 13) ** 2)) : 0;
  if (a >= w) return y < 17 && edge >= 1 ? 'ink' : null;
  const H = (t < -30 ? 11 : t > 16 ? 13 : 9) * sqrt(1 - (a / w) ** 2 * 0.8), h = y - 16;
  if (h > H) return null;
  if (t > 16) {                                         // the head: a face in a striped cloth
    if (a < 5 && t > 18 && t < 32) return t > 25 && t < 27 && a > 1 && a < 4 ? 'dark' : 'gold';
    return floor(t / 2) % 2 ? 'gold' : 'blue';
  }
  if (t > 8) return floor(hypot(x, t - 20)) % 3 ? 'gold' : 'blue';     // the collar
  if (t > 1 && abs(a * 0.55 - (t - 2)) < 1.4 && a > 1) return 'gold';     // crossed arms
  if (a < 1.6) return t < -30 ? 'gold' : 'amberlight';                  // a line of light down the middle, as before
  return a < 2.6 ? 'gold' : floor((t + 40 + a * 0.5) / 3) % 3 === 0 ? 'gold' : floor((t + 40 + a * 0.5) / 3) % 3 === 1 ? 'blue' : 'accent';
}

// ---- a chain of links between two points: s along it, a across it in its own plane, b out of that plane. Every other link is turned
const LINK = 10;
const link = (s, a, b) => {
  for (const k of [floor(s / LINK), floor(s / LINK) - 1]) {
    const m = s - (k * LINK + 6), q = abs(k % 2) ? a : b, o = abs(k % 2) ? b : a;           // (each link 13 long, over the next by 3)
    if (abs(o) > 1 || abs(m) > 6.6) continue;
    const e = hypot(max(0, abs(m) - 3), q);
    if (e < 3.6 && e > 1.9) return 'iron';
  }
  return null;
};

// ---------------------------------------------------------------- battlements: open: the sides with nothing beside the block
// The course under the merlons: a moulding along its foot, and a coping where nothing stands on it
const course = (open, capped, m) => (x, y, z) => {
  const d = min(99, ...open.map(s => depth(s, x, z)));
  return y < 3 || capped && y > 13 ? d < 1 && y === 0 ? m.body : m.ink : d < 1 ? null : m.body;
};
// A merlon with a pitched cap and an arrow loop. loop: [axis along the wall, where it is along the block]
const merlon = (open, loop, m) => (x, y, z) => {
  const d = min(99, ...open.map(s => depth(s, x, z)));
  if (y > 10) return y < 12 || d >= (y - 11) * 2 - 1 ? m.ink : null;
  if (d < 1) return null;
  if (loop) { const u = abs((loop[0] === 'x' ? x : z) + 0.5 - loop[1]); if (y > 0 && y < 10 && (u < 1 || y > 4 && y < 7 && u < 3)) return null; }
  return m.body;
};

// ---------------------------------------------------------------- where they go
// c: what planCarving works with, and notes: what the build has put where: { kind, x, y, z, id (of its first block), ... }
export function planFeatures({ model, thin, cfg, palette, roleBlock, v, p, is, add, has, inside, idx, notes, noLights, fits }) {
  const { W, L } = model, lit = !noLights, D = palette.detail, kind = deskFor(cfg.preset, cfg.style), modern = ['office', 'control'].includes(kind), old = !modern;
  const signs = signsFor(cfg.preset, cfg.style).banners;
  const pick = (...list) => list.find(dull);
  const other = (mat, ...list) => list.find(q => dull(q) && !is(q, mat)) || D.ash;
  const accentOf = r => pick(roleBlock('accent', r), palette.accent) || D.sky, lineOf = r => roleBlock('trim', r) || roleBlock('bar', r) || accentOf(r);
  // the same number for a place and its mirror images
  const place = (x, z) => min(x, W - 1 - x) + min(z, L - 1 - z);
  const still = (n, x = n.x, y = n.y, z = n.z, id = n.id) => { const q = p(x, y, z); return !!q && !q.detail && q.id === id; };
  // at(x, y, z) in sixteenths of the block says what is there: a name of inks (standing.js), or null
  const put = (grp, what, x, y, z, key, at, mat, ink, r, more) => {
    if (!inBlock(`f|${key}`, at)) { if (v(x, y, z)) add(x, y, z, grp, what, 'none', () => ({ at: () => null }), { clear: true, outside: true }); return; }
    add(x, y, z, grp, what, `f|${key}|${lit}`, m => painted(m, lit, at), { air: true, mat, ink, tints: [accentOf(r), accentOf(r)], line: lineOf(r), outside: true, ...more });
  };
  // a figure in the round on the block (x, y, z): r blocks to each side of it, h high
  // (two: 1 where its middle is not this block's but the edge between it and the next, across and along)
  const stand = (grp, what, x, y, z, r, h, key, at, mat, ink, two = [0, 0]) => { for (let b = 0; b < h; b++) for (let c = -r; c <= r + two[1]; c++) for (let a = -r; a <= r + two[0]; a++) put(grp, what, x + a, y + b, z + c, `${key}|${two}|${a}|${b}|${c}`, (e, f, g) => at(16 * a + e - 7.5 - 8 * two[0], 16 * b + f + 0.5, 16 * c + g - 7.5 - 8 * two[1]), mat, ink); };
  const of = k => notes.filter(n => n.kind === k);

  if (cfg.outsideTiles) {
    const post = pick(palette.lampPost, palette.frame, palette.pillar) || D.black;
    for (const n of of('lamp')) if (still(n)) stand('outside', 'Street lamp', n.x, n.y, n.z, 0, 3, `lamp|${old}`, (x, y, z) => lamp(old ? 'lantern' : 'blade', x, y, z), post, D.black);
    const stone = pick(palette.pillar, palette.base, palette.frame) || D.ash, edge = other(stone, palette.frame, palette.base, palette.trim);
    // (in one flat colour: a patterned block would hide the carving)
    const plain = kind === 'scribe' ? D.sand : old ? D.ash : stone, rim = other(plain, edge, D.gray), paint = !old ? 'line' : plain === D.sand ? 'blue' : 'gold';
    // (as wide as suits its pool; a smaller one where something is in the way)
    for (const n of of('fountain')) for (const R of n.side ? [18] : [5 * n.wide, 21]) {
      const [e, h] = fountainSize(R), two = n.two || [0, 0], mid = (a, b, y) => a >= 0 && a <= two[0] && b >= 0 && b <= two[1] && (y < 3 || !!n.two);
      let ok = n.side ? !v(n.x, n.y, n.z) : still(n);
      for (let y = 0; y < h && ok; y++) for (let a = -e; a <= e + two[0] && ok; a++) for (let b = -e; b <= e + two[1]; b++) if (!mid(a, b, y) && (!inside(n.x + a, n.y + y, n.z + b) || v(n.x + a, n.y + y, n.z + b) || has(n.x + a, n.y + y, n.z + b))) { ok = false; break; }
      if (ok) { stand('outside', 'Fountain', n.x, n.y, n.z, e, h, `fountain|${R}`, (x, y, z) => fountain(x, y, z, R), plain, modern ? pick(lineOf()) || rim : rim, two); break; }
    }
    for (const n of of('obelisk')) if (still(n)) { const t = place(n.x, n.z) % signs.length, own = [0, 1, 2, 3].map(i => signs[(i + t) % signs.length]); stand('outside', 'Obelisk', n.x, n.y, n.z, 0, n.h, `obelisk|${n.h}|${own}|${old}`, (x, y, z) => obelisk(x, y, z, 16 * n.h, own, old, paint), plain, rim); }
    for (const n of of('statue')) if (still(n)) {
      const sign = signs[place(n.x, n.z) % signs.length], turn = { S: (x, z) => [x, z], N: (x, z) => [-x, -z], E: (x, z) => [-z, x], W: (x, z) => [z, -x] }[n.face];
      stand('outside', 'Statue', n.x, n.y, n.z, 0, 4, `statue|${sign}|${n.face}|${old}`, (x, y, z) => { const [a, b] = turn(x, z); return statue(a, y, b, sign, paint, modern); }, plain, rim);
    }
    // the middle of a courtyard (yards.js): one of the centrepieces, the same in every courtyard: the plan's own choice, else a statue or a machine
    for (const n of of('piece')) if (still(n)) {
      const own = cfg.centerpiece && cfg.centerpiece !== 'off' ? cfg.centerpiece : n.what === 'tech' ? 'mix-tech' : old ? 'theme' : 'mix-statues';
      const name = pieceFor(own, { theme: cfg.preset || '', style: cfg.style, name: '', n: abs(cfg.seed | 0), own: cfg.ownPieces }), mine = ownPiece(cfg, name), k = min(min(n.a, n.b) / 3, (n.high - 1) / 4), rows = Math.ceil(4 * k - 1e-9);
      if (!name || k < 0.6) continue;
      // (it looks at the middle of the plot; mirrored courtyards have mirrored pieces)
      const cx = 2 * n.x + n.a - W, cz = 2 * n.z + n.b - L, s = cz > 0 ? 'N' : 'S', hand = name === 'emblem' ? 1 : (cx > 2 ? -1 : 1) * (cz > 2 ? -1 : 1);
      if (mine) {
        const ok = mine.w <= n.a && mine.l <= n.b && mine.h <= n.high - 1, at = standing(mine, n.a, n.b, s, hand); fits?.(mine, ok);
        if (ok) for (let i = 0; i < n.b; i++) for (let c = 0; c < n.a; c++) for (let y = 0; y < max(mine.h, min(9, n.high)); y++) put('outside', 'Courtyard piece', n.x + c, n.y + y, n.z + i, `yard|${name}|${n.a}|${n.b}|${c}|${i}|${y}|${s}|${hand}`, (e, f, g) => at(16 * c + e, 16 * y + f, 16 * i + g), post, other(post, palette.frame, palette.pillar, D.white), null, { tints: [accentOf(), lineOf()] });
        continue;
      }
      for (let i = 0; i < n.b; i++) for (let c = 0; c < n.a; c++) for (let y = 0; y < max(rows, min(9, n.high)); y++) put('outside', 'Courtyard piece', n.x + c, n.y + y, n.z + i, `yard|${name}|${n.a}|${n.b}|${k.toFixed(3)}|${c}|${i}|${y}|${s}|${hand}`,
        (e, f, g) => { const x = (16 * c + e + 0.5 - 8 * n.a) / k, z = (16 * i + g + 0.5 - 8 * n.b) / k; return y < rows ? figureAt(name, hand * (s === 'S' ? x : -x), (16 * y + f + 0.5) / k, s === 'S' ? z : -z, 0) : null; }, post, other(post, palette.frame, palette.pillar, D.white), null, { tints: [accentOf(), lineOf()] });
    }
  }
  if (cfg.outsideTiles || cfg.poolTiles) {
    const post = pick(palette.lampPost, palette.frame, palette.pillar) || D.black;
    for (const n of of('footrail')) if (still(n)) put('outside', 'Footbridge railing', n.x, n.y, n.z, `footrail|${modern}|${n.axis}|${n.end}`, modern ? paneRail(n) : (x, y, z) => {
      const u = n.axis === 'x' ? x : z, w = abs((n.axis === 'x' ? z : x) - 7.5), e = n.end < 0 ? u : n.end > 0 ? 15 - u : 99;
      if (e < 3) return w < 2 && y < 15 || w < 1 && y < 16 ? 'body' : null;
      return y > 10 && y < 13 ? w < 2 ? 'body' : null : y > 1 && y < 11 && w < 1 && (u % 4 === 1 || y < 4) ? 'body' : null;
    }, !modern && pick(palette.bridgeFrame) || post, modern ? other(post, D.ash) : D.black);
    if (cfg.poolTiles) planPools({ notes, F: model.floorY | 0, v, p, has, put, stand, other, palette, D, modern, inside });
  }
  if (cfg.outsideTiles) streets();

  // Kerb stones along the sidewalks; in modern themes drains in the gutter, a dashed line down the middle of each road and a manhole here and there. All
  // level with the ground
  function streets() {
    const g = notes.ground, Y = model.floorY | 0;
    if (!g) return;
    const on = (x, z) => x >= 0 && z >= 0 && x < W && z < L ? g[x + W * z] : 0, road = (x, z) => on(x, z) === GROUND.ROAD || on(x, z) === GROUND.LINE;
    const asphalt = pick(palette.road, palette.base) || D.gray, bright = parseInt((asphalt.color || '808080').slice(2, 4), 16) > 150, paint = bright ? D.gray : D.white;
    const flat = (x, z) => dull(p(x, Y, z)) && !has(x, Y, z);
    const top = (what, x, z, key, at, more) => add(x, Y, z, 'streets', what, key, m => { const k = { ...inks(m, lit), body: m.body }; return { at: (a, b, c) => b < 14 ? m.body : k[at(a, c)] || m.body }; }, { outside: true, ground: true, ...more });
    const reach = (x, z, dx, dz) => { let n = 0; while (n < 99 && road(x + dx * (n + 1), z + dz * (n + 1))) n++; return n; };
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!road(x, z)) {
        if (on(x, z) !== GROUND.WALK || !flat(x, z)) continue;
        const by = SIDES.filter(([, dx, dz]) => road(x + dx, z + dz)).map(([s]) => s), b = p(x, Y, z);
        if (by.length) top('a kerb', x, z, `kerb|${by}`, (a, c) => by.some(s => depth(s, a, c) < 4) ? 'ink' : null, { ink: other(b, palette.frame, palette.pillar, D.ash) });
        continue;
      }
      if (on(x, z) === GROUND.LINE) {                    // the lines of the parking bays
        const ax = on(x - 1, z) === GROUND.LINE || on(x + 1, z) === GROUND.LINE ? 'x' : 'z';
        if (flat(x, z)) top('a road line', x, z, `bay|${ax}`, (a, c) => { const w = ax === 'x' ? c : a; return w === 7 || w === 8 ? 'ink' : null; }, { mat: asphalt, ink: paint });
        continue;
      }
      if (old || !flat(x, z)) continue;
      const e = reach(x, z, 1, 0), w = reach(x, z, -1, 0), s = reach(x, z, 0, 1), n = reach(x, z, 0, -1), nx = e + w + 1, nz = s + n + 1, wide = min(nx, nz);
      if (wide < 3 || wide > 11 || max(nx, nz) < 2 * wide) continue;
      const ax = nx > nz ? 'x' : 'z', o = ax === 'x' ? n : w, t = ax === 'x' ? x : z, M = ax === 'x' ? W : L, far = abs(2 * t - (M - 1)), odd = (M - 1) % 2;
      // (the manholes: in the lane further from the plot's middle, so a mirrored plan's match; none in a road along the middle)
      const start = (ax === 'x' ? z : x) - o, N = (ax === 'x' ? L : W) - 1, lean = 2 * start + wide - 1 - N, hole = lean < 0 ? 1 : lean > 0 ? wide - 2 : -1;
      const near = o === 0 ? ax === 'x' ? 'N' : 'W' : o === wide - 1 ? ax === 'x' ? 'S' : 'E' : '';
      const mid = [(wide - 1) >> 1, wide >> 1].includes(o), kerb = near && on(x + { N: 0, S: 0, W: -1, E: 1 }[near], z + { N: -1, S: 1, W: 0, E: 0 }[near]) === GROUND.WALK;
      if (kerb && far % 24 === 12 + odd) top('a drain', x, z, `drain|${near}`, (a, c) => { const d = depth(near, a, c), u = along(near, a, c); return d > 4 || u < 2 || u > 13 ? null : d === 0 || d === 4 || u === 2 || u === 13 ? 'gray' : u % 2 ? 'dark' : 'gray'; });
      else if (mid && floor(far / 2) % 2 === 0) top('a road line', x, z, `line|${ax}|${wide % 2 ? 0 : 2 * o < wide - 1 ? 1 : -1}`, (a, c) => { const u = ax === 'x' ? a : c, q = ax === 'x' ? c : a; return u > 1 && u < 14 && (wide % 2 ? q === 7 || q === 8 : 2 * o < wide - 1 ? q === 15 : q === 0) ? 'ink' : null; }, { ink: paint });
      else if (wide > 4 && o === hole && far % 48 === 6 + odd) top('a manhole', x, z, 'manhole', (a, c) => { const X = a - 7.5, Z = c - 7.5, r = hypot(X, Z); return r > 7 ? null : r > 5.6 ? 'ash' : r < 4.6 && (floor(a / 2) + floor(c / 2)) % 2 ? 'dark' : 'gray'; });
    }
  }

  if (cfg.castleTiles) {
    const iron = D.gray, wall = new Map(of('merlon').concat(of('course')).map(n => [idx(n.x, n.y, n.z), n]));
    for (const n of wall.values()) {
      const b = p(n.x, n.y, n.z), { x, y, z } = n;
      if (!dull(b) || has(x, y, z) && thin.get(idx(x, y, z)).kind !== 'line') continue;
      const open = SIDES.filter(([, dx, dz]) => !v(x + dx, y, z + dz)).map(([s]) => s), ink = other(b, palette.frame, palette.pillar, palette.trim);
      if (!open.length) continue;
      if (n.kind === 'course') { const capped = !v(x, y + 1, z); add(x, y, z, 'castle', 'a moulding', `course|${open}|${capped}`, m => ({ at: course(open, capped, m) }), { ink, outside: true }); continue; }
      // the loop goes through the wall: in the middle of one merlon, between the two blocks of a wide one, in the middle one of three
      const part = (dx, dz) => wall.has(idx(x + dx, y - 1, z + dz)) || wall.has(idx(x + dx, y, z + dz)), ew = part(1, 0) || part(-1, 0), ns = part(0, 1) || part(0, -1);
      let loop = null;
      if (ew !== ns) { const ax = ew ? 'x' : 'z', shut = q => !open.includes(q), lo = shut(ew ? 'W' : 'N'), hi = shut(ew ? 'E' : 'S'), thru = !shut(ew ? 'N' : 'W') && !shut(ew ? 'S' : 'E'); if (thru) loop = [ax, lo === hi ? 8 : hi ? 16 : 0]; }
      add(x, y, z, 'castle', 'a cap', `merlon|${open}|${loop}`, m => ({ at: merlon(open, loop, m) }), { ink, outside: true });
    }
    // the portcullis: a grid of bars across the gate, with iron points along its foot
    for (const n of of('port')) if (still(n)) put('castle', 'Portcullis', n.x, n.y, n.z, `port|${n.low}`, (x, y, z) => {
      const w = abs(z - 7.5), a = abs((x % 8) - 3.5);
      if (n.low && y < 5) return a < 0.4 + y * 0.4 && w < 0.4 + y * 0.4 ? 'iron' : null;
      return y % 8 > 4 && y % 8 < 7 ? w < 2 ? a < 1 && w > 1 ? 'iron' : 'body' : null : a < 1 && w < 1 ? 'body' : null;
    }, iron, D.iron);
    for (const n of of('hole')) if (still(n)) put('castle', 'Murder hole', n.x, n.y, n.z, 'hole', (x, y, z) => { const e = min(x, z, 15 - x, 15 - z); return e < 2 ? 'ink' : y > 11 && (x % 5 < 1 || z % 5 < 1) ? 'body' : null; }, iron, other(iron, palette.frame, palette.base));
    // the drawbridge: boards with nails, straps round its beams, and chains of links up to the wall
    for (const n of of('board')) {
      const b = p(n.x, n.y, n.z);
      if (dull(b) && !has(n.x, n.y, n.z)) add(n.x, n.y, n.z, 'castle', 'boards', `board|${n.axis}|${n.end}`, m => ({ at: (x, y, z) => {
        const [u, w] = n.axis === 'x' ? [x, z] : [z, x], e = n.end < 0 ? u : n.end > 0 ? 15 - u : 99;
        return y === 15 && w % 8 === 7 ? null : y > 13 && (e === 2 || e === 3) && (w % 8 === 3 || w % 8 === 2) ? m.block('gray') : m.body;
      } }), { outside: true });
    }
    for (const n of of('beam')) { const b = p(n.x, n.y, n.z); if (dull(b) && !has(n.x, n.y, n.z) && n.strap) add(n.x, n.y, n.z, 'castle', 'an iron strap', 'beam', m => ({ at: (x, y, z) => z > 5 && z < 10 && (y > 13 || min(x, 15 - x) < 2) ? m.block('gray') : m.body }), { outside: true }); }
    for (const n of of('chain')) {
      // (from the middle of the deck's far corner to the middle of the wall's face)
      const len = 16 * n.dz + 8, up = 16 * n.rise, l = hypot(len, up), c = len / l, s = up / l, cells = new Set(n.cells.map(q => q.join()));
      for (const q of n.cells) for (const [dy, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const y = q[1] + dy, z = q[2] + dz; if (y > n.y - 1 && z > n.front && z <= n.z && !v(n.x, y, z)) cells.add([n.x, y, z].join()); }
      if (!n.cells.every(q => still(n, ...q))) continue;
      for (const q of cells) { const [x, y, z] = q.split(',').map(Number); put('castle', 'Drawbridge chain', x, y, z, `chain|${n.dz}|${n.rise}|${y - n.y}|${n.z - z}`, (a, b, e) => {
        const X = a - 7.5, U = 16 * (n.z - z) + 7.5 - e, V = 16 * (y - n.y) + b + 0.5 - 4;       // (a staple holds its foot)
        if (V < 0 && abs(U) < 2 && abs(X) < 2) return 'iron';
        const t = U * c + V * s;
        return t < -5 || t > l ? null : link(t + 5, V * c - U * s, X);
      }, iron, D.iron); }
    }
  }

  // the thin parts of what runs round the plot (surrounds.js), and the building's sign on the edge of its roof
  const steel = D?.ash || palette.frame || palette.pillar, dark = D?.black || palette.pillar || palette.frame;
  for (const n of of('surround')) planSurround({ q: n.q, c: n.c, W: model.W, L: model.L, F: n.y, draw: (what, x, y, z, key, at) => { if (!has(x, y, z) && !v(x, y, z)) put('outside', what, x, y, z, `around|${key}`, at, what === 'Rail' ? steel : pick(palette.base, palette.pillar, palette.wall) || steel, dark); } });
  for (const n of of('roofsign')) n.cells.forEach(([x, z], i) => { for (let b = 0; b < n.high; b++) if (!v(x, n.y + b, z) && !has(x, n.y + b, z)) {
    const glow = cfg.roofSign === 'lit' && lit;
    put('outside', 'Roof sign', x, n.y + b, z, `roofsign|${n.q.s}|${n.q.size}|${n.side}|${i}|${b}|${glow}`, (e, f, g) => roofSignAt(n.q, 16 * i + (n.side === 'S' ? e : n.side === 'N' ? 15 - e : n.side === 'E' ? 15 - g : g), 16 * b + f, n.side === 'S' ? 15 - g : n.side === 'N' ? g : n.side === 'E' ? 15 - e : e, glow), D.white, D.black);
  } });

  // the large sculptures of a factory (feature-art.js), each block in the place of the one that stood in for it
  for (const n of of('sculpture')) for (const [x, y, z, was, c] of n.cells) {
    if (v(x, y, z) !== was || has(x, y, z)) continue;
    const at = n.swap ? (e, f, g) => c.at(g, f, e) : c.at;
    add(x, y, z, 'grand', n.what, `art|${n.what}|${c.key}|${n.swap}|${lit}`, m => { at.half = n.half; return paintedPlain(m, lit, at, () => true, SHINING); }, { air: true, mat: n.what === 'Star housing' && (palette.spire || palette.slope) || palette.wall, ink: dark, tints: [accentOf(), accentOf()], line: lineOf(), outside: n.what !== 'Star collector' });
  }

  // catwalks (catwalks.js): the decks' open grating and the treads of their flights
  for (const n of of('catwalk')) if (still(n)) put('rails', 'Catwalk', n.x, n.y, n.z, `catwalk|${n.open}|${n.d}|${n.lamp}|${n.foot}`, n.d == null ? (x, y, z) => deckTile(n.open, n.lamp, n.foot, x, y, z) : (x, y, z) => stepTile(n.d, n.open, x, y, z), pick(palette.pillar, palette.frame) || D.gray, pick(palette.frame, palette.pillar) || D.black, null, { any: true });
  // (their railings go up past the block on a flight, into the one over it)
  for (const n of of('catrail')) if (still(n)) for (let b = 0; b < (n.runs.some(r => r.h1 > 0) ? 2 : 1); b++) if (!b || !v(n.x, n.y + b, n.z) && !has(n.x, n.y + b, n.z)) put('rails', 'Catwalk railing', n.x, n.y + b, n.z, `catrail|${b}|${JSON.stringify(n.runs)}`, (x, y, z) => { for (const r of n.runs) { const q = stretch('catwalk', r, x, y + 16 * b, z); if (q) return q; } return null; }, accentOf(), pick(palette.frame, palette.pillar) || D.black, null, { any: true });

  // a factory's travelling crane: its hook on two cables, and the driver's cab
  for (const n of of('cranehook')) if (still(n)) for (let b = 0; b < n.h; b++) put('inside', 'Crane hook', n.x, n.y + b, n.z, `hook|${b < 2 ? b : 2}|${n.across}`, (x, y, z) => { const [q, t] = n.across ? [z, x] : [x, z]; return hookTile(q - 7.5, 16 * b + y + 0.5, t - 7.5); }, accentOf(), D.black, null, { outside: false });
  for (const n of of('cranecab')) if (still(n)) for (let d = -1; d <= 1; d++) for (let i = 0; i < 2; i++) for (let b = 0; b < 2; b++) {
    const c = i * n.dv, [x, z] = n.across ? [n.x + d, n.z + c] : [n.x + c, n.z + d];
    put('inside', 'Crane cab', x, n.y + b, z, `cab|${d}|${c}|${b}|${n.across}`, (e, f, g) => { const [q, t] = n.across ? [e, g] : [g, e]; return cabTile(16 * d + q - 7.5, 16 * b + f + 0.5, 16 * i + (n.dv > 0 ? t : 15 - t) + 0.5); }, accentOf(), D.black, null, { outside: false });
  }
  if (cfg.insideTiles) {
    const kinds = SHELF[kind];
    for (const n of of('niche')) if (still(n) && !(has(n.x, n.y, n.z) && thin.get(idx(n.x, n.y, n.z)).grp)) {
      const [side, dx, dz] = SIDES.find(q => q[1] === n.dx && q[2] === n.dz), wall = [p(n.x + dz, n.y, n.z + dx), p(n.x - dz, n.y, n.z - dx), p(n.x, n.y - 1, n.z)].find(dull) || pick(palette.wall, palette.base) || D.ash;
      const what = kinds[floor(place(n.x, n.z) / 4) % kinds.length];
      for (let y = 0; y < 2; y++) put('inside', 'Niche', n.x, n.y + y, n.z, `niche|${what}|${side}|${y}`, (a, b, c) => niche(what, along(side, a, c), 16 * y + b, depth(side, a, c)), wall, other(wall, palette.frame, palette.pillar, palette.trim), n.r, { outside: false });
      void dx; void dz;
    }
    for (const n of of('coffin')) {
      const { sx, sz } = n, w = 8 * (n.alongX ? sz : sx), l = 8 * (n.alongX ? sx : sz), mat = pick(roleBlock('wall', n.r), palette.base) || D.sand, ink = other(mat, roleBlock('frame', n.r), palette.pillar);
      if (!still(n)) continue;
      for (let y = 0; y < 2; y++) for (let c = 0; c < sz; c++) for (let a = 0; a < sx; a++) put('inside', 'Sarcophagus', n.x + a, n.y + y, n.z + c, `coffin|${sx}|${sz}|${n.alongX}|${a}|${y}|${c}`, (e, f, g) => {
        const X = 16 * a + e + 0.5 - 8 * sx, Z = 16 * c + g + 0.5 - 8 * sz, [q, t] = n.alongX ? [Z, -X] : [X, -Z];
        return coffin(q * 24 / w, 16 * y + f, t * 40 / l, floor(min(w - abs(q), l - abs(t))), modern);
      }, mat, ink, n.r, { outside: false });
    }
    roofs();
  }

  // Glass roofs: thin ribs round the edge and every 4 blocks, with clear panes between them, or one picture over the whole of a small roof when the windows have
  // stained glass
  function roofs() {
    const cells = new Map(of('glass').filter(n => still(n) && !has(n.x, n.y, n.z)).map(n => [idx(n.x, n.y, n.z), n])), seen = new Set(), pics = new Map();
    const glass = !palette.glass || isClear(palette.glass) ? D.glass : palette.glass, rib = pick(palette.frame, palette.pillar) || D.black, design = cfg.glassDesign;
    for (const [i, first] of cells) {
      if (seen.has(i)) continue;
      const list = [first]; seen.add(i);
      for (const n of list) for (const [, dx, dz] of SIDES) { const x = n.x + dx, z = n.z + dz, j = idx(x, n.y, z); if (x >= 0 && z >= 0 && x < W && z < L && cells.has(j) && !seen.has(j)) { seen.add(j); list.push(cells.get(j)); } }
      const x0 = min(...list.map(n => n.x)), z0 = min(...list.map(n => n.z)), w = max(...list.map(n => n.x)) - x0 + 1, h = max(...list.map(n => n.z)) - z0 + 1, all = list.length === w * h;
      const at = (b, n) => abs(2 * b - n) % 8 === (n % 2 ? 3 : 4), small = design && min(w, h) > 1 && max(w, h) <= 24, pic = small && `${design}|${w}|${h}|${all}`;
      if (pic && !pics.has(pic)) pics.set(pic, stained(design, w, h, 0, cfg.stainedFill === 'full', all));
      for (const n of list) {
        const a = n.x - x0, b = n.z - z0, mine = (dx, dz) => list.includes(cells.get(idx(n.x + dx, n.y, n.z + dz)));
        const ribs = SIDES.filter(([, dx, dz]) => !mine(dx, dz) || !pic && (dx ? at(a + (dx > 0), w) : at(b + (dz > 0), h))).map(([s, dx, dz]) => [s, !mine(dx, dz)]), open = SIDES.filter(([, dx, dz]) => !mine(dx, dz) && !v(n.x + dx, n.y, n.z + dz)).map(([s]) => s);
        const draw = pic && pics.get(pic);
        add(n.x, n.y, n.z, 'inside', 'Glass roof', `roof|${ribs}|${open}|${pic}${pic ? `|${a}|${b}` : ''}`, m => ({ at: (x, y, z) => {
          if (y > 9 && ribs.some(([s, edge]) => depth(s, x, z) < (edge ? 2 : 1))) return m.ink;
          if (y < 10 && open.some(s => depth(s, x, z) === 1)) return m.body;
          if (y !== 12 && y !== 13) return null;
          const q = draw ? draw(16 * a + x, 16 * b + 15 - z) : 'clear';
          return q === 'clear' ? m.body : q === 'lead' ? m.block('black') : m.block(`tint${q[0].toUpperCase()}${q.slice(1)}`);
        } }), { air: true, mat: glass, ink: rib, outside: true });
      }
    }
  }
}
