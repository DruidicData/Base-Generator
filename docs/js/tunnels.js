// Glazed tunnels in LittleTiles (DETAIL-PLAN.md, section 33): the hallways between pavilions, and those over the courtyards of a Ring or a Cross (spokes, layout.js), as rounded tunnels of clear glass, in
// one of three looks, with a round bay in the middle of the longer ones. The bay's floor is laid out with the hallway (layout.js,
// bayRects); here its walls and roof, and the hallway's, are redrawn. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, OUT, DOOR, COURT } from './layout.js';
import { dull, whole } from './detail.js';
import { inBlock, inks } from './standing.js';
import { bayPlan, bayAt, roundPlan, roundCut } from './rounds.js';
import { STREET_STYLES } from './streets.js';
import { netOf, drawNet, nearCell } from './joints.js';

const { abs, hypot, max, min, round, sqrt, ceil, floor, sin, atan2, PI } = Math;
export const TUNNELS = ['shell', 'arcade', 'tube'];
// (a district has a choice of its own: tunnels in place of its streets)
const chosen = cfg => (STREET_STYLES.includes(cfg.style) ? cfg.tunnelStreets : cfg.tunnels) || 'off';
export const tunnelsOn = cfg => cfg.fineDetail === 'tiles' && chosen(cfg) !== 'off';
// is this hallway one? (between pavilions, only with the glass skybridges on)
export const isTunnel = (cfg, sp) => !!sp?.bridge && tunnelsOn(cfg) && (cfg.skybridge !== false || !!sp.spoke);
const outdoors = t => t === OUT || t === COURT;
export const tunnelLook = (cfg, theme = cfg.preset || '') => TUNNELS.includes(chosen(cfg)) ? chosen(cfg)
  : /castle|keep|timber|arcane|alchem|steam|brass|temple|brick foundry/i.test(theme) ? 'arcade' : /modern factory/i.test(theme) ? 'shell' : /tidecaller|nether|end city|industrial|warehouse|bunker|tomb/i.test(theme) ? 'tube' : 'shell';
// how high a tunnel w blocks wide is inside: no higher than the hallway would be
export const tunnelHigh = (w, h) => min(h, max(4, min(7, ceil(w / 2) + 3)));

// The looks. Each gives what is at a point: d how far out from the edge of the floor, b how high over the floor, u how far along from
// the middle of the nearest rib; o: { half: half the floor's width, T: the height of the ceiling, flat: with a floor above it, bay }.
// All in sixteenths of a block. And whether the point is in the open space inside.
const LOOKS = {
  // white beams above and below, a line of light along each, and struts in a V outside the glass
  shell: { pitch: 80, at(d, b, u, { half, T, flat, bay }) {
    const a = abs(u);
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
// (worked out once for each point across a tunnel of one size)
const kept = new Map(), SPAN = 512;
const once = (name, f) => (d, b, o) => {
  const u = 2 * (d + 64), v = 2 * b;
  if (u !== floor(u) || v !== floor(v) || u < 0 || v < 0 || u >= SPAN || v >= SPAN) return f(d, b, o);
  if (!o.kept || o.keptT !== o.T || o.keptH !== o.half) { const k = `${name}|${o.half}|${o.T}|${!!o.flat}`; if (!kept.has(k)) { if (kept.size > 24) kept.clear(); kept.set(k, new Float64Array(SPAN * SPAN).fill(NaN)); } o.kept = kept.get(k); o.keptT = o.T; o.keptH = o.half; }
  const i = u + SPAN * v, was = o.kept[i]; return was === was ? was : (o.kept[i] = f(d, b, o));
};
const skin = {
  arcade: once('arcade', (d, b, { half, T, flat }) => { const foot = T - 26; return flat || b <= foot ? d - 9 : oval(half + d, b - foot, half + 9, 39); }),
  tube: once('tube', (d, b, { half, T, flat }) => { if (flat) return d - 8; const h0 = T * 0.45, A = half + 13; return oval(half + d, b - h0, A, b > h0 ? T + 13 - h0 : h0 / sqrt(1 - ((half + 2) / A) ** 2)); }),
  shell: (d, b, { T }) => max(d - 7.5, b - T - 7),
};

// The whole of a tunnel as one picture: (t, a, b): along from its start, across from its middle line, and up from its floor. A bay
// (plan: rounds.js) is drawn on a grid half as fine, on straight sides: its kerb and its roof's edge are ArchitectureCraft shapes
function drawing(look, { N, w, h, flat, plan, mid }, ribs = null) {
  const { pitch, at, inside } = LOOKS[look], T = 16 * h, half = 8 * w, long = 16 * N, m = max(1, round(long / pitch)), o = { half, T, flat, pitch: long / m, bay: 0 };
  if (!plan) return (t, a, b) => at(abs(a) - half, b, (t % o.pitch) - o.pitch / 2, o);
  const Rb = 8 * (plan.A + plan.B) - 16.6, n = 4 * max(1, round(2 * PI * Rb / pitch / 4)), B = { half: Rb, T, flat, bay: 1, pitch: 2 * PI * Rb / n };
  return (t, a, b) => {
    const d = abs(a) - half, x = 2 * floor((t - 16 * mid) / 2) + 1, z = 2 * floor(a / 2) + 1, y = 2 * floor(b / 2) + 1, out = 16 * plan.out((t - 16 * mid) / 16, a / 16);
    const straight = () => at(d, b, ribs ? ribs(t) : (t % o.pitch) - o.pitch / 2, o); if (out >= 0) return straight();
    if (inside(d, b, o)) return null;
    const e = 16 * plan.out(x / 16, z / 16) + 16, turn = (atan2(z, x) / (2 * PI) + 1) * n % 1;
    // (the beams and the skylight of the shell run on round the bay in one piece: whatever is nearer the edge of the two together)
    if (look === 'shell') {
      if (d < e) return straight();
      if (flat || e >= -10 || b < T) return at(e, b, (turn - 0.5) * B.pitch, B);
      const r = hypot(x, z), f = y - T, s = (atan2(z, x) / (2 * PI) * 8 + 8.5) % 1 - 0.5;                    // (eight beams from a ring in the middle)
      if (r >= 17 && r < 23 && f > 2 && f < 12) return f < 4 ? 'glow' : 'ink';
      return r >= 22 && r * abs(sin(s * PI / 4)) < 2 && f > 4 && f < 10 ? 'body' : f > 6 && f < 8 ? 'glass' : null;
    }
    if (b < 16) return null;
    // (where the dome comes down inside the tunnel's own glass, that glass goes on until the dome is over it)
    return at(e, y, (turn - 0.5) * B.pitch, B) || (inside(e, y, B) ? null : straight());
  };
}

// The tunnels of a floor: { sp, r, q: the hallway itself, ew, N, w, h, flat, plan, x0, z0: where its middle line starts }
function tunnelsOf({ cfg, P, k, plans, st, W, L, heightOf }) {
  const T = P.T, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L, up = plans[k + 1], out = [];
  P.spaces.forEach((sp, r) => {
    if (!isTunnel(cfg, sp) || !sp.area || !sp.rects?.length) return;
    const q = sp.rects[0], bx = sp.box, wide = [q.x1 - q.x0 + 1, q.z1 - q.z0 + 1], own = (x, z) => inb(x, z) && T(x, z) === FLOOR && P.SID(x, z) === r;
    // (it runs from the wall of one pavilion to the next's: along the sides that are doorways at its ends)
    // (a way in from outside can be in its side, so a doorway into a pavilion counts for more, and one at each end for most)
    const doors = along => [0, 1].reduce((n, e) => { let best = 0; for (let i = 0; i < wide[along ? 1 : 0]; i++) { const [x, z, a, b] = along ? [e ? q.x1 + 1 : q.x0 - 1, q.z0 + i, e ? 1 : -1, 0] : [q.x0 + i, e ? q.z1 + 1 : q.z0 - 1, 0, e ? 1 : -1]; if (T(x, z) === DOOR) best = max(best, T(x + a, z + b) === FLOOR ? 3 : 1); } return n + best; }, 0), X = doors(true), Z = doors(false);
    const ew = sp.ew ?? (X === Z ? X > 0 && wide[0] >= wide[1] : X > Z), [N, w] = ew ? wide : [wide[1], wide[0]], h = heightOf(k, sp);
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
// floor under it. put(x, y, z, block, shape)
export function layBays({ model, cfg, palette, plans, heightOf, put }) {
  if (!tunnelsOn(cfg)) return;
  const { W, L, H, vox, pal, storeys } = model, look = tunnelLook(cfg), { mat, ink } = blocksOf(look, palette), v = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L ? 0 : vox[x + W * (z + L * y)], cuts = cfg.shapes !== false;
  storeys.forEach((st, k) => { for (const t of tunnelsOf({ cfg, P: plans[k], k, plans, st, W, L, heightOf })) {
    const { q, ew, N, w, h, flat, plan, own, mid } = t; if (!plan) continue;
    const T = plans[k].T, along = (p, a, b, out) => ew ? roundCut(p, a, b, out) : roundCut(roundPlan(p.B, p.A), b, a, out), reach = ceil(plan.B - w / 2);
    for (let i = 0; i < N; i++) for (let j = -reach; j < w + reach; j++) {
      const x = ew ? q.x0 + i : q.x0 + j, z = ew ? q.z0 + j : q.z0 + i, a = i + 0.5 - mid, b = j + 0.5 - w / 2, floor = own(x, z);
      if (!floor && T(x, z) !== WALL) continue;
      const c = along(plan, a, b), beside = j === -1 || j === w; if (!c) continue;
      const piece = c !== 'full' && cuts && !beside ? c : null, lay = (y, r, s) => put(x, y, z, r, s);
      if (!floor) {
        const Y = st.y, open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([g, f]) => outdoors(T(x + g, z + f)));
        if (v(x, Y, z) && piece && open.length && open.every(([g, f]) => !v(x + g, Y, z + f))) lay(Y, null, piece);
        // (on a lawn its corners are grass: the kerb covers the rest of that block)
        else if (c !== 'full' && open.length && open.every(([g, f]) => whole(pal[v(x + g, Y, z + f)]))) lay(Y, pal[v(x + open[0][0], Y, z + open[0][1])], null);
        if (look !== 'shell') lay(Y + 1, look === 'tube' ? ink : mat, piece);
      }
    }
  } });
}

export function planTunnels({ model, cfg, palette, plans, roleBlock, onFloor, noLights, v, add, inside, heightOf }) {
  if (!tunnelsOn(cfg)) return 0;
  const { W, L, pal, storeys } = model, look = tunnelLook(cfg), lit = !noLights, D = palette.detail, { mat, ink } = blocksOf(look, palette);
  let made = 0;
  // all one shape where they meet (joints.js)
  const runTogether = (list, { P, T, st }) => {
    const { w, h } = list[0], pad = look === 'shell' ? 16 : 9, net = netOf({ T, SID: P.SID, list, w, kind: look, pitch: LOOKS[look].pitch }), inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L, done = new Set();
    const gate = net.flatMap(s => [s.gate, ...Object.values(s.gates || {})]).find(Boolean);
    // (a wall that a house stands behind is the house's, and a doorway in it: a tunnel beside it stops at it)
    const housed = (x, z) => { for (let f = -1; f <= 1; f++) for (let g = -1; g <= 1; g++) if (inb(x + g, z + f) && T(x + g, z + f) === FLOOR && !isTunnel(cfg, P.spaces[P.SID(x + g, z + f)])) return true; return false; };
    const ids = new Set(list.map(q => q.r)), street = (x, z) => T(x, z) === FLOOR && ids.has(P.SID(x, z));
    const tall = (x, z) => { let y = 1; while (y <= h && !v(x, st.y + y, z)) y++; return y - 1; }, high0 = gate ? tall(...gate) : 0;
    for (const { r, q, ew, N, flat, plan, own, mid } of list) {
      const accent = [roleBlock('accent', r), palette.accent].find(dull) || D.white, line = roleBlock('bar', r) || palette.bar || accent, me = net.find(s => s.t?.r === r), from = ew ? q.x0 : q.z0;
      const bay = plan && me.parts.find(([a, b]) => 16 * (from + mid) > a && 16 * (from + mid) < b), step = bay && (bay[1] - bay[0]) / max(1, round((bay[1] - bay[0]) / LOOKS[look].pitch));
      const off = bay && bay[0] - 16 * from, old = bay && drawing(look, { N, w, h, flat, plan, mid }, t => { const u = ((t - off) % step + step) % step; return min(u, step - u); }), reach = bay ? ceil(plan.B - w / 2) : 0;
      for (let i = -2; i <= N + 1; i++) for (let j = -max(2, reach); j < w + max(2, reach); j++) {
        const x = ew ? q.x0 + i : q.x0 + j, z = ew ? q.z0 + j : q.z0 + i, id = x + W * z; if (!inb(x, z) || done.has(id)) continue;
        const round = bay && abs(i + 0.5 - mid) < plan.A + 1, type = T(x, z), end = i < 0 ? 'lo' : i >= N ? 'hi' : null, edge = j < 0 || j >= w;
        if (!round && (j < -2 || j > w + 1) || end && me.ends[end] === 'house') continue;
        // (its own floor and walls, the ways through into another or out, and the ground by a portal)
        const floor = street(x, z), wall = type === WALL && (i >= -1 && i <= N && (round || j >= -1 && j <= w)) || type === DOOR && (end ? (i === -1 || i === N) && !edge : j === -1 || j === w);
        if (floor && !own(x, z) || !floor && !wall && !outdoors(type) || (type === WALL || type === DOOR && !end) && housed(x, z)) continue;
        const near = nearCell(net, x, z, w); if (!near.length && !round) continue;
        done.add(id);
        // (a house whose own wall stands against it opens straight into it: that doorway stays open, up to its lintel)
        const o = j < 0 ? -1 : 1, hatch = type === DOOR && !end && (ew ? T(x, z + o) : T(x + o, z)) === DOOR;
        const X = 16 * x, Z = 16 * z;
        const doorH = near.some(s => s.ends.lo === 'gate' || s.ends.hi === 'gate') ? high0 : 0;
        const pic = round ? null : drawNet(near, { kind: look, look: LOOKS[look], skin: skin[look], w, h, doorH });
        // (alike wherever they look alike from this block: where each one is, where it stops and how its ribs fall)
        const here = round ? `bay|${N}|${flat}|${mid}|${off}|${step}|${ew}|${i}|${j}` : near.map(s => { const t = s.ew ? X : Z, near = look === 'arcade' ? s.ribs.filter((q, i) => (s.ribs[i + 1] ?? q) > t && (s.ribs[i - 1] ?? q) < t + 16) : s.ribs.filter(q => q > t - pad && q < t + 16 + pad);
          return [s.ew ? 'x' : 'z', s.c - (s.ew ? Z : X), s.lo > t - 17 ? s.lo - t : '', s.hi < t + 33 ? s.hi - t : '', s.flat ? 1 : 0, s.lo > t - 17 ? s.ends.lo : '', s.hi < t + 33 ? s.ends.hi : '', s.cuts.map(c => { const q = [c(X, Z), c(X + 16, Z), c(X, Z + 16), c(X + 16, Z + 16)]; return min(...q) > 8 ? '' : q.join('/'); }).join(), near.map(q => q - t)].join(':'); }).sort().join('|') + `|${doorH}`;
        for (let y = 1; y <= h + (flat ? 0 : 2); y++) {
          const Y = st.y + y, was = v(x, Y, z);
          if (model.bays.has(x + W * (z + L * Y)) || hatch && !was) continue;
          if (!inside(x, Y, z) || was && (floor && y <= h || !floor && !wall || y > h + 1)) continue;
          const key = `net|${look}|${w}|${h}|${here}|${y}`, f = round ? (a, b, c) => old(16 * i + (ew ? a : c) + 0.5, 16 * j + (ew ? c : a) + 0.5 - 8 * w, 16 * (y - 1) + b + 0.5) : (a, b, c) => pic(X + a + 0.5, 16 * (y - 1) + b + 0.5, Z + c + 0.5);
          if (!inBlock(key, f)) { if (was || type === DOOR) add(x, Y, z, 'tunnels', 'Tunnel', 'none', () => ({ at: () => null }), { clear: true, outside: true }); continue; }
          add(x, Y, z, 'tunnels', 'Tunnel', `${key}|${lit}`, m => { const c = inks(m, lit); return { at: (a, b, e) => c[f(a, b, e)] || null }; }, { air: true, mat, ink, tints: [accent, line], line, outside: true });
        }
      }
    }
    return list.length;
  };
  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], T = P.T;
    // (those of one width and height together)
    const alike = new Map();
    for (const q of tunnelsOf({ cfg, P, k, plans, st, W, L, heightOf })) { const key = `${q.w}|${q.h}`; if (!alike.has(key)) alike.set(key, []); alike.get(key).push(q); }
    for (const list of alike.values()) made += runTogether(list, { P, T, st });
  });
  return made;
}
