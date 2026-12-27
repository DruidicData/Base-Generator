// Glazed tunnels in LittleTiles (DETAIL-PLAN.md, section 33): the hallways between pavilions, and those over the courtyards of a Ring or a Cross (spokes, layout.js), as rounded tunnels of clear glass, in
// one of three looks, with a round bay in the middle of the longer ones. The bay's floor is laid out with the hallway (layout.js,
// bayRects); here its walls and roof, and the hallway's, are redrawn. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, OUT, DOOR, COURT } from './layout.js';
import { dull } from './detail.js';
import { inBlock, inks } from './standing.js';
import { bayPlan, bayAt, roundPlan, roundCut } from './rounds.js';
import { STREET_STYLES } from './streets.js';

const { abs, hypot, max, min, round, sqrt, ceil, floor, atan2, PI } = Math;
export const TUNNELS = ['shell', 'arcade', 'tube'];
// (a district has a choice of its own: tunnels in place of its streets)
const chosen = cfg => (STREET_STYLES.includes(cfg.style) ? cfg.tunnelStreets : cfg.tunnels) || 'off';
export const tunnelsOn = cfg => cfg.fineDetail === 'tiles' && chosen(cfg) !== 'off';
// is this hallway one? (between pavilions, only with the glass skybridges on)
export const isTunnel = (cfg, sp) => !!sp?.bridge && tunnelsOn(cfg) && (cfg.skybridge !== false || !!sp.spoke);
const outdoors = t => t === OUT || t === COURT;
export const tunnelLook = (cfg, theme = cfg.preset || '') => TUNNELS.includes(chosen(cfg)) ? chosen(cfg)
  : /castle|keep|timber|arcane|alchem|steam|brass|temple/i.test(theme) ? 'arcade' : /tidecaller|nether|end city|industrial|warehouse|bunker|tomb/i.test(theme) ? 'tube' : 'shell';
// how high a tunnel w blocks wide is inside: no higher than the hallway would be
export const tunnelHigh = (w, h) => min(h, max(4, min(7, ceil(w / 2) + 3)));

// The looks. Each gives what is at a point: d how far out from the edge of the floor, b how high over the floor, u how far along from
// the middle of the nearest rib; o: { half: half the floor's width, T: the height of the ceiling, flat: with a floor above it, bay }.
// All in sixteenths of a block. And whether the point is in the open space inside.
const LOOKS = {
  // white beams above and below, a line of light along each, and struts in a V outside the glass
  shell: { pitch: 80, at(d, b, u, { half, T, flat, bay }) {
    const a = abs(u);
    if (bay && (b < 18 || b >= T - 6 && b < T - 4)) return d >= 5 && d < 11 ? 'glow' : null;
    if (bay && b >= T - 4) return d >= 6 && d < 12 ? 'ink' : null;
    if (b < 9) return d >= 1 && d < (b > 5 ? 19 - b : 14) ? b < 3 ? 'ink' : 'body' : null;
    if (b < 11) return d >= 4 && d < 11 ? d >= 5 && d < 10 ? 'glow' : 'ink' : null;
    if (b < T - 6) {
      const f = (b - 11) / (T - 17);
      if (d >= 9 && d < 13 && abs(a - 3 - (bay ? floor(f * 8) + 0.5 : f * 8)) < 2) return 'body';
      if (!bay && d >= 8 && d < 11 && a < 1 && f < 0.6) return 'glow';
      return d >= 7 - bay && d < 8 ? 'glass' : null;
    }
    if (b < T - 4) return d >= 3 && d < 12 ? d >= 5 && d < 10 ? 'glow' : 'ink' : null;
    if (flat && b < T) return d >= 0 && d < 15 ? 'body' : null;
    if (b < T + 13 && d >= (b < T + 2 ? 0 : -7) && d < 15) { const e = d - 6, f = b - T - 4; return e > 0 && f > 0 && hypot(e, f) > 9 ? null : 'body'; }
    if (d >= -10 && d < -7) return b >= T + 3 && b < T + 11 ? 'ink' : null;
    if (d < -10 && b >= T + 4 && b < T + 9 && (a < 1.5 || abs(a - 6) < 1.5)) return 'body';
    return d < -10 && b >= T + 6 && b < T + 7 ? 'glass' : null;
  }, inside: (d, b, { T, flat }) => d < 0 && b < T - (flat ? 0 : 6) },
  // an iron arcade: a low wall, ribs of iron, and a pointed head to each window under a vault
  arcade: { pitch: 48, at(d, b, u, o) {
    const a = abs(u), { half, T, flat } = o, foot = T - 26, D = skin.arcade(d, b, o);
    if (o.bay && b < 18) return d >= 3 && d < 13 ? 'ink' : null;
    if (b < 13) return d >= 2 && d < 14 ? b < 3 && d >= 13 ? null : 'body' : null;
    if (b < 15) return d >= 1 && d < 15 ? 'ink' : null;
    if (flat && b >= T - 4) return d >= 4 && d < 14 ? 'ink' : null;
    if (abs(D) < 2.5 && a < (o.bay ? 2.2 : 1.5)) return 'ink';
    if (!flat && half + d < 2 && D > -2 && D < 3) return 'ink';
    if (!flat && a < 2.5 && hypot(u, half + d, b - T - 17.5) < 2.6) return 'gold';
    if (a < 2 && D >= -5 && D < -2.5 && b >= foot - 14 && b < foot - 8) return b < foot - 13 || b >= foot - 9 ? 'ink' : 'amberlight';
    if (abs(D) < 1.2) {
      const w = o.pitch / 2, e = (w - a) / w, head = foot - 4 + 15 * sqrt(max(0, 4 - (1 + e) ** 2)) / 1.732;
      if (abs(b - head) < 1.4 || w - a < (o.bay ? 1.4 : 0.8) && b < head) return 'ink';
      return abs(D) < (o.bay ? 1.2 : 0.6) ? 'glass' : null;
    }
    return null;
  }, inside: (d, b, o) => d < 0 && skin.arcade(d, b, o) < -1 },
  // a tube of glass in steel hoops, with a line of light inside each
  tube: { pitch: 64, at(d, b, u, o) {
    const a = abs(u), { half, flat, T } = o, D = skin.tube(d, b, o);
    if (o.bay && b < 18) return d >= 2 && d < 13 ? d < 6 ? 'glow' : 'ink' : null;
    if (b < 4) return d >= 0 && d < 13 ? 'ink' : null;
    if (b < 6 && d >= 1 && d < 4) return 'glow';
    if (flat && b >= T - 3) return d >= 3 && d < 13 ? 'ink' : null;
    if (a < 3.5 && D > -1.6 && D < 2.6) return a < 1 && D < -0.4 ? 'glow' : D > 1.6 && a > 2.5 ? null : 'body';
    if (!flat && half + d < 1.6 && abs(D) < 1.6) return 'ink';
    return abs(D) < (o.bay ? 1.2 : 0.6) ? 'glass' : null;
  }, inside: (d, b, o) => d < 1 && skin.tube(d, b, o) < -1.6 },
};
// how far a point is out from the glass
const oval = (x, y, A, B) => { const q = hypot(x / A, y / B); return q < 0.01 ? -min(A, B) : (q - 1) * q / hypot(x / (A * A), y / (B * B)); };
const skin = {
  arcade: (d, b, { half, T, flat }) => { const foot = T - 26; return flat || b <= foot ? d - 9 : oval(half + d, b - foot, half + 9, 39); },
  tube: (d, b, { half, T, flat }) => { if (flat) return d - 8; const h0 = T * 0.45, A = half + 13; return oval(half + d, b - h0, A, b > h0 ? T + 13 - h0 : h0 / sqrt(1 - ((half + 2) / A) ** 2)); },
};

// The whole of a tunnel as one picture: (t, a, b): along from its start, across from its middle line, and up from its floor. A bay
// (plan: rounds.js) is drawn on a grid half as fine, on straight sides: its kerb and its roof's edge are ArchitectureCraft shapes
function drawing(look, { N, w, h, flat, plan, mid }) {
  const { pitch, at, inside } = LOOKS[look], T = 16 * h, half = 8 * w, long = 16 * N, m = max(1, round(long / pitch)), o = { half, T, flat, pitch: long / m, bay: 0 };
  if (!plan) return (t, a, b) => at(abs(a) - half, b, (t % o.pitch) - o.pitch / 2, o);
  const Rb = 8 * (plan.A + plan.B) - 16.6, n = 4 * max(1, round(2 * PI * Rb / pitch / 4)), B = { half: Rb, T, flat, bay: 1, pitch: 2 * PI * Rb / n }, hole = holeOf(plan);
  return (t, a, b) => {
    const d = abs(a) - half, x = 2 * floor((t - 16 * mid) / 2) + 1, z = 2 * floor(a / 2) + 1, y = 2 * floor(b / 2) + 1, out = 16 * plan.out((t - 16 * mid) / 16, a / 16);
    if (out >= 0) return at(d, b, (t % o.pitch) - o.pitch / 2, o);
    if (inside(d, b, o)) return null;
    if (b < 16) return null;
    if (look === 'shell' && !flat && b >= T) {              // (the raised rim of the window in its roof)
      const e = 16 * hole.out(x / 16, z / 16), f = y - T - 16;
      return f < 0 || f > 10 ? null : e >= -4 && e < 7 ? f > 8 ? e < 1 ? 'ink' : null : f < 2 && e >= 5 ? 'glow' : e < 5 ? 'body' : null : e < -4 && f > 4 && f < 6 ? 'glass' : null;
    }
    const e = 16 * plan.out(x / 16, z / 16) + 16, turn = (atan2(z, x) / (2 * PI) + 1) * n % 1;
    return at(e, y, (turn - 0.5) * B.pitch, B);
  };
}
const holeOf = plan => roundPlan(plan.A - 3, plan.B - 3);

// The tunnels of a floor: { sp, r, q: the hallway itself, ew, N, w, h, flat, plan, x0, z0: where its middle line starts }
function tunnelsOf({ cfg, P, k, plans, st, W, L, heightOf }) {
  const T = P.T, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L, up = plans[k + 1], out = [];
  P.spaces.forEach((sp, r) => {
    if (!isTunnel(cfg, sp) || !sp.area || !sp.rects?.length) return;
    const q = sp.rects[0], bx = sp.box, wide = [q.x1 - q.x0 + 1, q.z1 - q.z0 + 1], own = (x, z) => inb(x, z) && T(x, z) === FLOOR && P.SID(x, z) === r;
    // (it runs from the wall of one pavilion to the next's: along the sides that are doorways at its ends)
    const ends = [0, 1].some(e => { for (let i = 0; i < wide[1]; i++) if (T(e ? q.x1 + 1 : q.x0 - 1, q.z0 + i) === DOOR) return true; return false; });
    const ew = sp.ew ?? ends, [N, w] = ew ? wide : [wide[1], wide[0]], h = heightOf(k, sp);
    for (let z = q.z0; z <= q.z1; z++) for (let x = q.x0; x <= q.x1; x++) if (!own(x, z)) return;
    let flat = !!up && !st.top; if (flat) { flat = false; for (let z = bx.z0; z <= bx.z1; z++) for (let x = bx.x0; x <= bx.x1; x++) if (!outdoors(up.T(x, z))) flat = true; }
    out.push({ sp, r, q, ew, N, w, h, flat, own, mid: sp.mid ?? N / 2, plan: sp.mid ? bayAt(sp.mid, w) : sp.rects.length > 1 ? bayPlan(N, w) : null });
  });
  return out;
}
const bright = q => { const n = parseInt(q.color || '8a8f94', 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); };
// what they are made of: the shell in the theme's lightest block, iron and rims in its darkest
function blocksOf(look, palette) {
  const D = palette.detail, solids = [palette.base, palette.slope, palette.wall, palette.frame, palette.pillar].filter(dull);
  return { mat: look === 'shell' ? solids.reduce((a, q) => bright(q) > bright(a) ? q : a, solids[0] || D.white) : dull(palette.base) ? palette.base : solids[0] || D.white, ink: solids.reduce((a, q) => bright(q) < bright(a) ? q : a, D.gray) };
}

// The solid parts of the bays, laid in whole blocks and shapes before the tiles go in: the kerb the glass stands on, the edge of the
// floor under it, and in the shell the roof, a ring round its window. put(x, y, z, block, shape)
export function layBays({ model, cfg, palette, plans, heightOf, put }) {
  if (!tunnelsOn(cfg)) return;
  const { W, L, H, vox, pal, storeys } = model, look = tunnelLook(cfg), { mat, ink } = blocksOf(look, palette), v = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L ? 0 : vox[x + W * (z + L * y)], cuts = cfg.shapes !== false;
  storeys.forEach((st, k) => { for (const t of tunnelsOf({ cfg, P: plans[k], k, plans, st, W, L, heightOf })) {
    const { q, ew, N, w, h, flat, plan, own, mid } = t; if (!plan) continue;
    const T = plans[k].T, along = (p, a, b, out) => ew ? roundCut(p, a, b, out) : roundCut(roundPlan(p.B, p.A), b, a, out), hole = holeOf(plan), reach = ceil(plan.B - w / 2);
    for (let i = 0; i < N; i++) for (let j = -reach; j < w + reach; j++) {
      const x = ew ? q.x0 + i : q.x0 + j, z = ew ? q.z0 + j : q.z0 + i, a = i + 0.5 - mid, b = j + 0.5 - w / 2, floor = own(x, z);
      if (!floor && T(x, z) !== WALL) continue;
      const c = along(plan, a, b), beside = j === -1 || j === w; if (!c) continue;
      const piece = c !== 'full' && cuts && !beside ? c : null, lay = (y, r, s) => put(x, y, z, r, s);
      if (!floor) {
        const Y = st.y, open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([g, f]) => outdoors(T(x + g, z + f)));
        if (v(x, Y, z) && piece && open.length && open.every(([g, f]) => !v(x + g, Y, z + f))) lay(Y, null, piece);
        lay(Y + 1, look === 'tube' ? ink : mat, piece);
      }
      if (look !== 'shell' || flat) continue;
      const g = along(hole, a, b, true), roof = piece || (g === null ? undefined : g === 'full' || !cuts ? null : g);
      put(x, st.y + h + 1, z, roof === undefined ? undefined : mat, roof || null);
    }
  } });
}

export function planTunnels({ model, cfg, palette, plans, roleBlock, onFloor, noLights, v, add, inside, heightOf }) {
  if (!tunnelsOn(cfg)) return 0;
  const { W, L, pal, storeys } = model, look = tunnelLook(cfg), lit = !noLights, D = palette.detail, { mat, ink } = blocksOf(look, palette);
  let made = 0;
  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], T = P.T, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
    for (const { sp, r, q, ew, N, w, h, flat, plan, own, mid } of tunnelsOf({ cfg, P, k, plans, st, W, L, heightOf })) {
      const at = drawing(look, { N, w, h, flat, plan, mid }), reach = plan ? ceil(plan.B - w / 2) : 1, lo = -reach, hi = w + reach - 1;
      const accent = [roleBlock('accent', r), palette.accent].find(dull) || D.white, line = roleBlock('bar', r) || palette.bar || accent;
      // (in a district it runs on through the doorway where it ends on another one, in place of the wall over that)
      const joins = i => { const e = i < 0 ? -2 : N + 1; for (let j = 0; j < w; j++) { const c = (n, m) => ew ? [q.x0 + n, q.z0 + m] : [q.x0 + m, q.z0 + n]; if (T(...c(i, j)) !== DOOR || T(...c(e, j)) !== FLOOR || !P.spaces[P.SID(...c(e, j))]?.street) return false; } return true; };
      const from = sp.street && joins(-1) ? -1 : 0, to = sp.street && joins(N) ? N : N - 1;
      for (let i = from; i <= to; i++) for (let j = lo; j <= hi; j++) {
        const x = ew ? q.x0 + i : q.x0 + j, z = ew ? q.z0 + j : q.z0 + i, over = i < 0 || i === N;
        if (!inb(x, z) || over && (j < 0 || j >= w)) continue;
        const floor = own(x, z), wall = over || T(x, z) === WALL; if (!floor && !wall && !outdoors(T(x, z))) continue;
        for (let y = 1; y <= h + (flat ? 0 : 2); y++) {
          const Y = st.y + y, was = v(x, Y, z);
          if (model.bays.has(x + W * (z + L * Y))) continue;             // (a kerb or a roof laid already)
          if (!inside(x, Y, z) || was && (floor && y <= h || !floor && !wall || y > h + 1)) continue;
          const key = `tunnel|${look}|${N}|${w}|${h}|${flat}|${plan ? mid : ''}|${ew}|${i}|${j}|${y}`, f = (a, b, c) => at(16 * i + (ew ? a : c) + 0.5, 16 * j + (ew ? c : a) + 0.5 - 8 * w, 16 * (y - 1) + b + 0.5);
          if (!inBlock(key, f)) { if (was) add(x, Y, z, 'tunnels', 'Tunnel', 'none', () => ({ at: () => null }), { clear: true, outside: true }); continue; }
          add(x, Y, z, 'tunnels', 'Tunnel', `${key}|${lit}`, m => { const c = inks(m, lit); return { at: (a, b, e) => c[f(a, b, e)] || null }; }, { air: true, mat, ink, tints: [accent, line], line, outside: true });
        }
      }
      made++;
    }
  });
  return made;
}
