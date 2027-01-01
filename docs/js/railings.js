// Railings in LittleTiles detail (DETAIL-PLAN.md, section 25): along the flights and spirals, where they follow the steps in place of a wall
// of whole blocks, and round galleries and stairwells. The build notes each staircase's railing blocks and the line its steps' edges make
// (note 'stairs', in build.js). Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { SIDES, depth, whole, dull } from './detail.js';
import { inks, inBlock } from './standing.js';
import { deskFor } from './desks.js';

const { abs, max, floor } = Math;
const OPP = { E: 'W', W: 'E', N: 'S', S: 'N' };
export const railStyle = (theme, style) => /modern factory/i.test(theme || '') ? 'striped' : ({ scribe: 'stone', writing: 'turned', potions: 'turned', bench: 'pipe' })[deskFor(theme, style)] || 'glass';
// The railing's cross-section: t along it (0 to 15), o from its middle (0.5, 1.5 ... either way), q up from the floor or the steps' edges.
// Below 2 it is the kerb, which on a staircase goes down past the steps' ends
function section(kind, t, o, q) {
  o = abs(o);
  if (q > 15 || o > 2) return null;
  if (kind === 'catwalk') return q < 3 ? o < 1 && q >= 0 ? 'ink' : null : o > 1 ? null : q > 13 || q === 8 || q === 9 || abs(t - 7.5) < 1 ? 'accent' : null;      // two pipes on posts over a toe board
  if (q < 2) return kind === 'striped' && (abs(t - 7.5) + q + 63.5) % 8 < 4 ? 'ink' : 'body';     // (hazard stripes, meeting in the middle of each block)
  if (kind === 'turned') {                             // turned balusters under a rounded handrail
    if (q > 12) return q < 15 || o < 1 ? 'body' : null;
    const a = abs(t % 8 - 3.5), r = q === 2 || q === 12 || q > 4 && q < 8 ? 2 : 1;
    return a < r && o < r ? 'ink' : null;
  }
  if (kind === 'stone') return q > 12 ? 'ink' : o < 1 ? q > 3 && q < 11 && t > 1 && t < 14 ? 'accent' : 'body' : q > 4 && q < 10 && t > 2 && t < 13 ? null : 'body';   // a parapet with a coloured panel
  if (kind === 'pipe' || kind === 'striped') return q > 12 && q < 15 || o < 1 && (abs(t - 7.5) < 1 || q === 5 || q === 6 || q === 9 || q === 10) ? q > 12 ? 'ink' : 'body' : null;           // three pipes
  if (q > 13) return 'body';                           // a clear pane under a slim handrail with a line of light
  if (o > 1) return null;
  return q === 13 ? 'line' : t < 1 || t > 14 ? 'ink' : 'glass';
}
const post = (kind, a, b, q, top) => { const r = max(abs(a), abs(b)); return q >= top ? null : q >= top - 2 && kind !== 'glass' ? r < (q >= top - 1 && kind === 'turned' ? 1 : 2) ? 'ink' : null : r < 2 ? kind === 'glass' && q === top - 3 ? 'line' : 'body' : null; };
const ahead = (up, x, z) => 15 - depth(up, x, z);     // how far along towards the side `up`

// A stretch of railing beside a step: { x, z, side (the step's), up (the way it climbs), h0, h1 (the steps' edge line at its two ends, in
// sixteenths), foot: a post at its low end, down to the floor at that height }. Or a post at a corner: { x, z, near: [side, side], h }
const reach = s => s.near ? [s.h - 6, s.h + 19] : [s.foot ?? s.h0 - 6, max(s.h1 + 16, s.foot != null ? s.h0 + 20 : 0)];
// (a catwalk's too: catwalks.js)
export function stretch(kind, s, x, Y, z) {
  if (s.near) return Y < s.h - 6 ? null : post(kind, depth(s.near[0], x, z) - 1.5, depth(s.near[1], x, z) - 1.5, Y, s.h + 19);
  const o = depth(s.side, x, z) - 1.5, t = ahead(s.up, x, z);
  if (o > 2) return null;
  if (s.foot != null && t < 4) return Y < s.foot ? null : post(kind, o, t - 1.5, Y, s.h0 + 20);
  const q = Y - floor(s.h0 + (s.h1 - s.h0) * (t + 0.5) / 16);
  return q < -6 ? null : section(kind, t, o, q);
}
// On a floor. arms: the sides it goes on to
function level(kind, arms, x, y, z) {
  const straight = arms.length === 2 && OPP[arms[0]] === arms[1], a = x - 7.5, b = z - 7.5;
  if (!straight && max(abs(a), abs(b)) < 2) return post(kind, a, b, y, 16);
  for (const s of arms) if (depth(s, x, z) < 8) { const ew = 'EW'.includes(s), k = section(kind, ew ? x : z, ew ? b : a, y); if (k) return k; }
  return null;
}

export function planRailings({ cfg, palette, plans, storeys, roleBlock, noLights, v, p, is, isHung, add, has, inside, notes, W, L, WALL }) {
  const kind = railStyle(cfg.preset, cfg.style), lit = !noLights, D = palette.detail, pick = (...list) => list.find(dull);
  // (flat colours for a parapet and for pipes: a patterned block would hide their shape)
  const steam = /steam|brass|brick foundry/i.test(cfg.preset || ''), sandy = !/jungle/i.test(cfg.preset || '');
  // (a glass railing's frame is dark or pale where the theme's own would be lost against its steps; balusters stand out from their handrail)
  const bright = q => { const n = parseInt(q?.color || '808080', 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); }, back = bright(palette.stairs || palette.wall);
  const own = pick(palette.frame, palette.pillar), plain = own && (kind === 'turned' || abs(bright(own) - back) > 45) ? own : back > 90 ? D.gray : /tomb world/i.test(cfg.preset || '') ? D.sand : D.white;      // (steel in a tomb world)
  const pipes = kind === 'pipe' || kind === 'striped', mat = kind === 'stone' ? sandy ? D.sand : D.ash : pipes ? D.gray : plain, ink = pipes ? steam ? D.copper : D.yellow : [palette.pillar, palette.trim, palette.frame, palette.base, D.ash].find(q => dull(q) && !is(q, mat) && (kind !== 'turned' || abs(bright(q) - bright(mat)) > 45)) || D.ash;
  const accent = kind === 'stone' ? sandy ? D.blue : D.gold : pick(roleBlock('accent'), palette.accent) || D.gold, line = roleBlock('trim') || roleBlock('bar') || accent, rail = palette.rail;
  const put = (x, y, z, what, key, at) => add(x, y, z, 'rails', what, `${kind}|${key}|${lit}`, m => { const k = inks(m, lit); return { at: (a, b, c) => k[at(a, b, c)] || null }; }, { air: true, mat, ink, tints: [accent, accent], line, any: true, outside: true });

  // the staircases: each cell's stretches together, and the rest of their old railing blocks taken away
  const cells = new Map(), old = new Set(), id = (x, y, z) => `${x},${y},${z}`, catwalk = new Set(notes.filter(n => n.kind === 'catrail').map(n => id(n.x, n.y, n.z)));      // (the catwalks', drawn already)
  for (const n of notes) if (n.kind === 'stairs') {
    for (const [x, y, z] of n.cells) if (is(p(x, y, z), rail)) old.add(id(x, y, z));
    for (const s of n.runs) { const [a, b] = reach(s); for (let y = floor(a / 16); y * 16 < b && y < n.top; y++) { const k = id(s.x, y, s.z); if (cells.has(k)) cells.get(k).push(s); else cells.set(k, [s]); } }
  }
  for (const [k, list] of cells) {
    const [x, y, z] = k.split(',').map(Number);
    if (!inside(x, y, z) || !old.has(k) && v(x, y, z) || has(x, y, z)) continue;
    const mine = list.map(s => s.near ? { near: s.near, h: s.h - 16 * y } : { side: s.side, up: s.up, h0: s.h0 - 16 * y, h1: s.h1 - 16 * y, foot: s.foot == null ? null : max(-16, s.foot - 16 * y) });
    const at = (a, b, c) => { for (const s of mine) { const q = stretch(kind, s, a, b, c); if (q) return q; } return null; }, key = JSON.stringify(mine);
    if (!inBlock(`rail|${kind}|${key}`, at)) continue;
    put(x, y, z, 'Stair railing', key, at); old.delete(k);
  }
  for (const k of old) { const [x, y, z] = k.split(',').map(Number); if (!has(x, y, z)) add(x, y, z, 'rails', 'Stair railing', 'none', () => ({ at: () => null }), { clear: true, any: true, outside: true }); }

  // on the floors: round stairwells, galleries and the like
  storeys.forEach((st, i) => {
    const Y = st.y, y = Y + 1, T = plans[i].T, on = (x, z) => T(x, z) !== WALL && is(p(x, y, z), rail) && !v(x, y + 1, z) && v(x, Y, z) && !cells.has(id(x, y, z));
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (!on(x, z) || catwalk.has(id(x, y, z)) || has(x, y, z) || isHung(x, y, z)) continue;
      const arms = SIDES.filter(([, dx, dz]) => on(x + dx, z + dz) || whole(p(x + dx, y, z + dz))).map(([s]) => s);
      put(x, y, z, 'Thin railing', `${arms}`, (a, b, c) => level(kind, arms, a, b, c));
    }
  });

}
