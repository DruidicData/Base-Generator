// Vaulted and glass ceilings over corridors, in LittleTiles (DETAIL-PLAN.md, section 34), in the three looks of the glazed tunnels
// (tunnels.js). A vault rises from every wall to the ceiling by how far a point is from the nearest one, so it turns corners and meets
// itself at crossings without a break. With nothing over it, a corridor can have a glass roof of the same shape instead, standing on the
// roof, with a beam wherever the ceiling had lights. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, DOOR, WALL, VOID } from './layout.js';
import { whole, wholeOrLamp, dull } from './detail.js';
import { inBlock, inks } from './standing.js';
import { tunnelLook } from './tunnels.js';
import { crossingCells } from './crossings.js';
import { roundPlan } from './rounds.js';

const { abs, hypot, max, min, round, sqrt, ceil, floor } = Math;
export const vaultsOn = cfg => cfg.fineDetail === 'tiles' && (cfg.corridorCeiling === 'vault' || cfg.corridorCeiling === 'glass');
export const glassOn = cfg => vaultsOn(cfg) && cfg.corridorCeiling === 'glass';
// (always the theme's own look)
export const vaultLook = cfg => tunnelLook({ preset: cfg.preset });
// how high the curve is at a from the middle (0) to the wall (1), as a part of its rise
const CURVE = { round: a => sqrt(max(0, 1 - a * a)), pointed: a => sqrt(max(0, 4 - (1 + a) ** 2)) / 1.7321 };
const curveOf = look => CURVE[look === 'arcade' ? 'pointed' : 'round'];

// A block of vault. c: { look, A: how far from the wall it reaches the ceiling, B: its rise, walls: the solid cells near by, [dx, dz], ribs: [across x?,
// the rib's middle], ridge: the line of light, [along x?, its middle, does it end at either end], cross: the middle and reach of a crossing near by, light: cover: does it hide the ceiling }, all in sixteenths from this
// block's corner. b: up from the foot of the vault
const away = (walls, x, z, most) => { let d = most; for (const [a, b] of walls) { const u = max(16 * a - x, 0, x - 16 * a - 16), v = max(16 * b - z, 0, z - 16 * b - 16); if (u < d && v < d) d = min(d, u && v ? hypot(u, v) : u + v); } return d; };
const ribAt = (c, x, z) => {                                           // how far from the middle of the nearest rib
  let n = 99; for (const [ew, m] of c.ribs) n = min(n, abs((ew ? x : z) - m));
  if (c.cross) { const [X, Z, R, S] = c.cross, a = abs(x - X), b = abs(z - Z); if (a < R + 1 && b < S + 1) n = min(n, abs(a * S - b * R) / hypot(R, S)); }
  return n;
};
function vaultAt(c) {
  const { look, A, B } = c, curve = curveOf(look), top = e => B * curve(1 - min(1, max(0, e) / A));
  const wide = look === 'arcade' ? 3.4 : 2.6, drop = look === 'arcade' ? 4 : 3;
  return (x, b, z) => {
    const e = away(c.walls, x, z, A + 8), n = ribAt(c, x, z), h = top(e);
    if (c.cross) {                                                     // the boss over the middle of a crossing
      const q = hypot(x - c.cross[0], z - c.cross[1]), u = B - b;
      if (q < 9 && u < (look === 'arcade' ? 7 - q * 0.45 : 3.5)) return look === 'arcade' ? q < 3 && u > 4 ? 'amberlight' : q > 6.6 ? 'ink' : 'gold' : q < 5.6 ? 'glow' : 'ink';
    }
    if (n < wide && (b > h - drop && (b < h + 1 || b >= 0) || b > top(e - drop) - 1)) {
      const under = b < h - drop + 1.4;
      if (look === 'arcade') return n > 2 && b < h - 2.4 ? null : 'ink';
      return under && n < 1 ? 'glow' : look === 'tube' ? 'ink' : 'rib';
    }
    if (b < 5 && e < 4.5) {                                            // the moulding it springs from, with a line of light
      if (look === 'arcade') return e < (b < 1 ? 1.6 : b < 3 ? 3 : 4.5) ? 'ink' : null;
      return b < 1 || b >= 4 ? 'ink' : e < 3.6 ? 'glow' : null;
    }
    if (c.ridge && b > B - 2) {                                        // the line of light along its top
      const [ew, m, lo, hi] = c.ridge, q = abs((ew ? z : x) - m), u = ew ? x : z, end = min(lo ? u : 9, hi ? 16 - u : 9);
      if (q < 4 && end > 1) return q < 2.6 && end > 2.4 ? b > B - 1 ? 'top' : null : 'ink';
    }
    if (c.cover && b > B - 1) return 'body';                           // (the ceiling's own lights are covered, and any other colour in it)
    return b > h ? look === 'tube' && b < h + 2 && abs(e - A * 0.55) < 0.8 ? 'ink' : 'body' : null;
  };
}
// A round crossing (crossings.js): the vaults of its corridors run in under a dome, which goes flat inside a ring, with ribs from its walls
// to a boss in the middle. d: { X, Z: its middle from this block's corner, plan, w, l: half the width of the corridors, arms }
const domed = (d, x, z) => {
  const a = x - d.X, b = z - d.Z, out = -16 * d.plan.out(a / 16, b / 16);          // (in from its wall)
  return [out, max(d.arms[a > 0 ? 0 : 1] ? d.l - abs(b) : -99, d.arms[b > 0 ? 2 : 3] ? d.w - abs(a) : -99), hypot(a, b), min(abs(abs(a) - abs(b)) / 1.4142, abs(a), abs(b)), abs(abs(a) - abs(b)) / 1.4142];
};
function domeAt(c) {
  const { look, A, B, d } = c, curve = curveOf(look), top = (e, a = A) => e <= 0 ? -99 : B * curve(1 - min(1, e / a)), deep = look === 'arcade' ? 4 : 3, wide = look === 'arcade' ? 3.4 : 2.6, ring = d.ring;
  return (x, b, z) => {
    const [e, g, q, n, m] = domed(d, x, z), h0 = top(e), h1 = top(g), h = max(h0, h1), u = B - b;
    if (e <= 0 && g <= 0) return 'body';
    if (q < 13 && u < (look === 'arcade' ? 10 - q * 0.5 : 5)) return look === 'arcade' ? q < 4 && u > 6 ? 'amberlight' : q > 10 ? 'ink' : 'gold' : q > 7 && q < 10 && u > 3 ? 'glow' : q > 3 || u < 4 ? 'ink' : 'glow';
    if (abs(q - ring) < 4.5 && u < deep + 1) return u > deep ? abs(q - ring) < 1.5 && look !== 'arcade' ? 'glow' : abs(q - ring) < 3 ? 'ink' : null : 'ink';
    if (q < ring && n < wide - 0.6 && u < deep - 0.5) return look === 'shell' ? 'rib' : 'ink';
    if (q > ring && h0 > h1 - 2 && m < wide && (b > h0 - deep || b > top(e - deep) - 1) && b >= 0) return look !== 'arcade' && b < h0 - deep + 1.4 && m < 1 ? 'glow' : look === 'shell' ? 'rib' : 'ink';
    const w = max(e, g);
    if (b < 5 && w < 4.5) { if (look === 'arcade') return w < (b < 1 ? 1.6 : b < 3 ? 3 : 4.5) ? 'ink' : null; return b < 1 || b >= 4 ? 'ink' : w < 3.6 ? 'glow' : null; }
    if (c.cover && u < 1) return 'body';
    return b > h ? 'body' : null;
  };
}
// and the same out of glass, higher than its corridors' roofs
function glassDome(c) {
  const { look, A, B, d } = c, curve = curveOf(look), R = 8 * (d.plan.A + d.plan.B), low = e => e <= 2 ? -99 : 16 + B * curve(1 - min(1, (e - 2) / A)), up = e => e <= 2 ? -99 : 16 + d.rise * curve(1 - min(1, (e - 2) / (R - 2)));
  return (x, b, z) => {
    const [e, g, q, n, m] = domed(d, x, z), h0 = up(e), h1 = low(g), h = max(h0, h1), w = max(e, g);
    if (w <= 0) return b < 16 ? 'body' : null;
    if (w < 4 && b < 17.5) { if (b >= 16) return 'ink'; if (w < 2) return 'body'; return b < 1 || b >= 5 && b < 6 ? 'ink' : b < 5 && w < 3 ? 'glow' : b < 6 ? null : w < 3 ? 'body' : null; }
    if (w < 2) return null;
    if (q < 9 && b > h - 4 && b < h + 3) return look === 'arcade' ? q < 5 && b < h - 1 ? 'amberlight' : 'gold' : q < 5 && b < h - 1 ? 'glow' : 'ink';
    const sheet = (f, k) => abs(b - f) < 1.1 || b < f && b > k - 0.6, near = h0 > h1 ? sheet(h0, up(e - 3)) : sheet(h1, low(g - 3));
    if (h0 > h1 - 1 && m < 2 && b > h0 - 2.6 && b < h0 + 1.6 || h0 > h1 - 1 && m < 2 && b < h0 && b > up(e - 4.6)) return look !== 'arcade' && m < 1 && b < h0 - 1 ? 'glow' : look === 'shell' ? 'rib' : 'ink';
    if (h0 > h1 && abs(q - R * 0.55) < 1.6 && abs(b - h0) < 1.8) return look === 'shell' ? 'rib' : 'ink';
    if (abs(h0 - h1) < 2.4 && abs(b - h) < 1.8) return look === 'shell' ? 'rib' : 'ink';                  // (where a corridor's roof meets it)
    return near && b > 15 ? 'glass' : null;
  };
}
// A block of glass roof: b up from the ceiling's underside, half: how far from the wall its top is
function glassAt(c) {
  const { look, A, B } = c, curve = curveOf(look), top = e => 16 + B * curve(1 - min(1, max(0, e) / A));
  return (x, b, z) => {
    const e = away(c.walls, x, z, A + 8), n = ribAt(c, x, z), h = top(e - 2);
    if (e < 4 && b < 17.5) {                                           // the kerb, and a line of light round the opening
      if (b >= 16) return e < 5 ? 'ink' : null;
      if (e < 2) return 'body';
      return b < 1 || b >= 5 && b < 6 ? 'ink' : b < 5 && e < 3 ? 'glow' : b < 6 ? null : e < 3 ? 'body' : null;
    }
    if (e < 2) return null;
    for (const [ew, m] of c.beams) {                                   // a beam, with a line of light under it, where the ceiling had lights
      const q = abs((ew ? x : z) - m);
      if (q < 3 && b > 5 && b < 15) return b < 6 ? q < 1 ? null : 'ink' : q < 2 && b < 8 ? 'top' : look === 'shell' ? 'rib' : 'ink';
    }
    const near = abs(b - h) < 1.1 || b < h && b > top(e - 3) - 0.6;    // (steep near the wall: a sheet as thick there)
    if (n < (look === 'arcade' ? 1.6 : 2) && b > h - 2.6 && b < h + 1.6 || n < 2 && b < h && b > top(e - 4.6)) return look !== 'arcade' && n < 1 && b < h - 1 ? 'glow' : look === 'shell' ? 'rib' : 'ink';
    if (e > A - 1.2 && abs(b - h) < 1.6) return look === 'shell' ? 'rib' : 'ink';      // the ridge
    return near && b > 15 ? 'glass' : null;
  };
}

// c: { model, cfg, palette, plans, roleBlock, onFloor, noLights, heightOf, v, p, has, add, inside }. Returns, for each floor, the
// lowest cell taken over each column of a corridor (for what hangs there later); gone: where glass took the slope below the ceiling away
// whether a corridor (its cells, its ceiling at y) lies under the sky with whole blocks over it, so that ceiling can be glass
export const skyOver = ({ model, inside, v, p }, cells, y) => cells.every(([x, z]) => { if (!inside(x, y + 3, z)) return false; for (let h = y + 2; h < model.H; h++) if (v(x, h, z)) return false; return wholeOrLamp(p(x, y + 1, z)); });

export function planVaults({ model, cfg, palette, plans, roleBlock, onFloor, noLights, heightOf, v, p, has, add, inside }) {
  const { W, L, storeys } = model, look = vaultLook(cfg), lit = !noLights, D = palette.detail, low = storeys.map(() => Object.assign(new Map(), { gone: new Set() }));
  if (!vaultsOn(cfg)) return low;
  const bright = q => { const n = parseInt(q.color || '8a8f94', 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); };
  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], T = P.T, Y = st.y, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L, at = (x, z) => x + W * z;
    P.spaces.forEach((sp, r) => {
      if (!sp || sp.kind !== 'corridor' || sp.bridge || !sp.box) return;
      const { x0, z0, x1, z1 } = sp.box, high = heightOf(k, sp), y = Y + high, own = (x, z) => inb(x, z) && T(x, z) === FLOOR && P.SID(x, z) === r;
      if (high < 4) return;
      const domes = (k ? [] : P.lay.rounds || []).filter(q => own(floor(q.x), floor(q.z))).map(q => ({ q, all: crossingCells(q), plan: roundPlan(q.A, q.B) })), inDome = new Map(domes.flatMap(d => d.all.map(([x, z]) => [at(x, z), d])));
      const cells = []; for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (own(x, z)) cells.push([x, z]);
      // (an atrium's well has its own skylight level with the ceiling: a glass roof round it comes down to that all round)
      const well = glassOn(cfg) && skyOver({ model, inside, v, p }, cells, y);
      const wallish = (x, z) => !inb(x, z) || T(x, z) === WALL || T(x, z) === DOOR || well && T(x, z) === VOID;
      // ---- how wide it is, most of the way: the lines across it from wall to wall, and the stretches they make
      const runs = [], tally = new Map(), inRun = new Set();
      for (const ew of [true, false]) {
        const cell = (u, c) => ew ? [u, c] : [c, u], [u0, u1, c0, c1] = ew ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
        const width = (u, c) => { if (u < u0 || u > u1 || !own(...cell(u, c)) || inDome.has(at(...cell(u, c))) || !wallish(...cell(u, c - 1))) return 0; let w = 1; while (own(...cell(u, c + w))) w++; return w < 12 && wallish(...cell(u, c + w)) ? w : 0; };
        for (let c = c0; c <= c1; c++) for (let u = u0; u <= u1; u++) {
          const w = width(u, c); if (!w || width(u - 1, c) === w) continue;
          let n = 1; while (width(u + n, c) === w) n++;
          if (n < 3 || n < w && !wallish(...cell(u - 1, c)) && !wallish(...cell(u + n, c))) continue;
          runs.push({ ew, u, c, w, n, cell }); tally.set(w, (tally.get(w) || 0) + n);
          for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) inRun.add(at(...cell(u + i, c + j)));
        }
      }
      if (!runs.length) return;
      const w = [...tally].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0]; if (w < 2) return;
      // ---- the highest doorway off it: the vault starts above that
      let head = 0; for (const [x, z] of cells) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inb(x + a, z + b) && T(x + a, z + b) === DOOR) { let n = 0; while (n < high && !v(x + a, Y + n + 1, z + b)) n++; if (n < high) head = max(head, n); }
      const signs = cfg.wayFinding === 'white' || cfg.wayFinding === 'lit';      // (they hang below it, 1 high or more)
      const rows = min(ceil(w / 2), max(1, high - (signs ? 4 : 3)), high - 3, 3, max(1, high - head)), over = (x, z) => p(x, y + 1, z), light = q => !!q && (!!q.glow || q.light > 0);
      if (rows < 1) return;
      const slope = (x, h, z) => { const q = p(x, h, z); return h === y && !!q && q.shape != null && !q.glow && !q.light && !q.detail; };
      const clear = (x, z, to) => { for (let h = to; h <= y; h++) if (has(x, h, z) || v(x, h, z) && !slope(x, h, z)) return false; return true; };
      const sound = (x, z) => { const q = over(x, z); return wholeOrLamp(q); };
      // ---- under the sky: glass, if all of it can have it
      const sky = glassOn(cfg) && skyOver({ model, inside, v, p }, cells, y) && cells.every(([x, z]) => clear(x, z, y));
      const good = new Set(cells.filter(([x, z]) => sound(x, z) && clear(x, z, sky ? y : y - rows + 1)).map(q => at(...q)));
      if (good.size < cells.length * 0.5) return;
      const A = 8 * min(w, 8), B = sky ? min(A, 28) : 16 * rows, R = ceil(A / 16) + 1;
      // ---- ribs: halfway between the ceiling's lights, or evenly; one at each end that opens on a crossing
      const ribs = new Map(), ridge = new Map(), beams = new Map(), beam = (x, z, ew) => { const i = at(x, z); if (!beams.has(i)) beams.set(i, []); if (!beams.get(i).some(q => q[0] === ew)) beams.get(i).push([ew, 8]); }, mark = (x, z, e) => { const i = at(x, z); if (!ribs.has(i)) ribs.set(i, []); ribs.get(i).push(e); };
      for (const q of runs) {
        const { ew, u, c, n, cell } = q, line = i => Array.from({ length: q.w }, (_, j) => cell(u + i, c + j)), lamps = [];
        for (let i = 0; i < n; i++) if (line(i).some(([x, z]) => light(over(x, z)))) lamps.push(i);
        const spots = [], open = e => !line(e < 0 ? -1 : n).every(([x, z]) => wallish(x, z));
        const even = (a, b) => { const m = max(1, round((b - a) / 5)); for (let i = 1; i < m; i++) spots.push(a + (b - a) * i / m); };
        if (lamps.length > 1 && n / lamps.length > 2.4) lamps.forEach((l, i) => { if (i) { const a = lamps[i - 1] + 0.5, b = l + 0.5; if (b - a > 7) even(a, b); else spots.push((a + b) / 2); } }); else even(0, n);
        if (!sky) for (const l of lamps) for (let j = 0; j < q.w; j++) { const m = 8 * q.w - 16 * j; if (m > -4 && m < 20 && !ridge.has(at(...line(l)[j]))) ridge.set(at(...line(l)[j]), [ew, m, !lamps.includes(l - 1), !lamps.includes(l + 1)]); }
        if (sky) for (const l of lamps) { spots.push(l + 0.5); line(l).forEach(([x, z]) => beam(x, z, ew)); }
        for (const e of [-1, 1]) { const s = e < 0 ? 0.17 : n - 0.17; if (open(e) && !spots.some(q => abs(q - s) < 1)) spots.push(s); }
        for (const s of spots) for (let i = max(0, floor(s - 0.3)); i <= min(n - 1, floor(s + 0.3)); i++) line(i).forEach(([x, z]) => mark(x, z, [ew, 16 * (s - i)]));
      }
      // ---- crossings: the cells in no stretch, taken together where they make up a square
      const crosses = [], seen = new Set();
      for (const [x, z] of cells) {
        if (inRun.has(at(x, z)) || seen.has(at(x, z)) || inDome.has(at(x, z))) continue;
        const todo = [[x, z]], b = [x, z, x, z]; let n = 0; seen.add(at(x, z));
        while (todo.length) { const [a, c] = todo.pop(); n++; b[0] = min(b[0], a); b[1] = min(b[1], c); b[2] = max(b[2], a); b[3] = max(b[3], c); for (const [e, f] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (own(a + e, c + f) && !inRun.has(at(a + e, c + f)) && !seen.has(at(a + e, c + f))) { seen.add(at(a + e, c + f)); todo.push([a + e, c + f]); } }
        const X = b[2] - b[0] + 1, Z = b[3] - b[1] + 1;
        if (n === X * Z && X > 1 && Z > 1 && max(X, Z) < 1.7 * min(X, Z) && max(X, Z) < 11) crosses.push({ x: (b[0] + b[2] + 1) * 8, z: (b[1] + b[3] + 1) * 8, R: 8 * X, S: 8 * Z, b });
      }
      // ---- and the blocks of it
      const body = [roleBlock('ceiling', r), palette.ceiling, palette.base].find(dull) || D.white, solids = [palette.frame, palette.pillar, palette.base, palette.slope].filter(dull);
      const ink = solids.sort((a, b) => abs(bright(b) - bright(body)) - abs(bright(a) - bright(body)))[0] || D.gray, line = roleBlock('bar', r) || palette.bar || body, light0 = [palette.slope, palette.wall, palette.base].filter(dull).sort((a, b) => bright(b) - bright(a))[0] || D.white;
      const top = roleBlock('light', r) || palette.light || line;
      for (const { all } of domes) for (const [x, z] of all) if (!own(x, z) && (sky || model.rounds)) { cells.push([x, z]); good.add(at(x, z)); }      // (its wall's blocks, cut round)
      for (const [x, z] of cells) {
        if (!good.has(at(x, z))) continue;
        const walls = [], dome = inDome.get(at(x, z)), curved = !own(x, z); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (inb(x + a, z + b) ? wallish(x + a, z + b) || sky && own(x + a, z + b) && !good.has(at(x + a, z + b)) : true) if (max(abs(a) - 1, 0) * 16 < A + 1 && max(abs(b) - 1, 0) * 16 < A + 1) walls.push([a, b]);
        const cross = crosses.find(q => x >= q.b[0] && x <= q.b[2] && z >= q.b[1] && z <= q.b[3]);
        // (only the walls that reach it count, so that most of a corridor is the same few blocks)
        const near = walls.filter(([a, b]) => hypot(max(abs(a) - 1, 0), max(abs(b) - 1, 0)) * 16 < A).filter(([a, b], _, all) => !(abs(a) + abs(b) > 1 && [[Math.sign(a), 0], [0, Math.sign(b)]].some(([e, f]) => (e || f) && all.some(q => q[0] === a - e && q[1] === b - f) && hypot(max(abs(a - e) - (abs(a - e) > 0), 0), max(abs(b - f) - (abs(b - f) > 0), 0)) <= hypot(max(abs(a) - 1, 0), max(abs(b) - 1, 0)) && (a - e === 0) === (a === 0) && (b - f === 0) === (b === 0))));
        const c = { look, A, B, walls: dome ? [] : near, ribs: dome ? [] : ribs.get(at(x, z)) || [], cross: cross ? [cross.x - 16 * x, cross.z - 16 * z, cross.R, cross.S] : null, ...(dome && { d: { X: 16 * (dome.q.x - x), Z: 16 * (dome.q.z - z), A: dome.q.A, B: dome.q.B, w: 8 * (dome.q.x1 - dome.q.x0 + 1), l: 8 * (dome.q.z1 - dome.q.z0 + 1), arms: dome.q.arms, ring: max(20, 8 * (dome.q.A + dome.q.B) - A - 4), rise: 40 } }), cover: !sky && (light(over(x, z)) || over(x, z).id !== body.id || (over(x, z).meta | 0) !== (body.meta | 0)), ridge: ridge.get(at(x, z)) || null, ...(sky && { beams: beams.get(at(x, z)) || [] }) };
        const id = `vault|${sky}|${JSON.stringify(c)}`, draw = (dome ? sky ? glassDome : domeAt : sky ? glassAt : vaultAt)(dome ? { ...c, d: { ...c.d, plan: dome.plan } } : c);
        const put = (h, f, more) => {
          const key = `${id}|${h - y}`, was = v(x, h, z);
          if (!inBlock(key, f)) { if (was) add(x, h, z, 'vaults', 'Vaulted ceiling', 'none', () => ({ at: () => null }), { clear: true }); return; }
          add(x, h, z, 'vaults', sky ? 'Glass ceiling' : 'Vaulted ceiling', `${key}|${lit}`, m => { const q = { ...inks(m, lit), rib: m.tints[2], top: m.tints[3] }; return { at: (a, b, e) => q[f(a, b, e)] || null }; }, { air: true, mat: body, ink, tints: [line, line, light0, top], line, outside: sky });
        };
        if (sky) {
          if (v(x, y, z) && !curved) { add(x, y, z, 'vaults', 'Glass ceiling', 'none', () => ({ at: () => null }), { clear: true }); low[k].gone.add(at(x, z)); }
          for (let h = 0; h < (dome ? 4 : 3); h++) put(y + 1 + h, (a, b, e) => draw(a + 0.5, 16 * h + b + 0.5, e + 0.5));
          low[k].set(at(x, z), y + 1);
        } else {
          for (let h = 0; h < rows; h++) put(y - rows + 1 + h, (a, b, e) => draw(a + 0.5, 16 * h + b + 0.5, e + 0.5));
          low[k].set(at(x, z), y - rows + 1);
        }
      }
    });
  });
  return low;
}
