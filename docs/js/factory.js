// The Factory layout: one tall machine hall down the length of the building, open through every floor, with side bays
// cut into rooms on both sides, galleries along the hall upstairs, a head house with the stairs across the front, and a
// loading dock onto a paved yard at the back. Everything is set out on the hall's frames: a line every few blocks, where
// its columns stand and where the walls between the side bays go, the same on every floor.
// There are four plans: that one (Long hall); Twin halls, two of them with an open court between, a house at the court's front and a passage
// across its back; Saw-tooth works, a wide hall one floor high on rows of pillars, with the floors above over its front only; and Stepped works,
// where floors of offices and labs step back over a hall on the ground floor.
// u runs along the hall from the back to the front (the south end, or the east end on a plot wider than long), v across it.
import { padFor, PADS } from './floors.js';

export const FRAMES = [7, 9, 11];                       // clear blocks between frames
export const FACTORY_PLANS = ['long', 'twin', 'sawtooth', 'stepped'];
const DEEP = 18;                                        // the deepest side bay; past that there is a second row behind it
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), odd = n => n % 2 !== 0;
export const factoryAcross = cfg => (cfg.width | 0) > (cfg.length | 0);        // the hall runs west to east

// Where everything goes on a plot U long and V across: { V, U, ... }, or a plot one block larger that way where the hall
// needs an odd one (a row of machines on its middle line, or a front at both ends)
export function factoryGeom(cfg, W, L) {
  let plan = cfg.factoryPlan === 'random' ? null : FACTORY_PLANS.includes(cfg.factoryPlan) ? cfg.factoryPlan : 'long';
  // (picked from the seed: among those that fit the plot as it was asked for)
  if (!plan) { const fit = FACTORY_PLANS.filter(q => q === 'long' || geomOf(cfg, cfg.width | 0, cfg.length | 0, q)), x = Math.imul((cfg.seed | 0) ^ 0x1f83d9ab, 2654435761) >>> 0; plan = fit[(x >>> 9) % fit.length]; }
  const g = geomOf(cfg, W, L, plan);
  return g || { ...geomOf(cfg, W, L, 'long'), fell: true };
}
// whether a plan fits a plot (for Randomize, which never asks for one that does not)
export const planFits = (cfg, plan) => plan === 'long' || !!geomOf(cfg, cfg.width | 0, cfg.length | 0, plan);
// the same for one plan: null where the plot has no room for it
function geomOf(cfg, W, L, plan) {
  const across = factoryAcross(cfg);
  let U = across ? W : L, V = across ? L : W;
  const both = !!cfg.symmetric, small = U < 44 || V < 34, floors = Math.max(1, cfg.floors | 0), odds = !!cfg.oddRooms;
  const twin = plan === 'twin', low = plan === 'sawtooth' || plan === 'stepped';       // (low: the hall is one floor high, on rows of pillars)
  if (plan !== 'long' && (both || small || twin && (U < 56 || V < 64) || plan === 'stepped' && floors < 2)) return null;
  const rise = Math.max(3, cfg.storeyH | 0 || 6) + 1 + (cfg.service && floors > 1 ? clamp(cfg.serviceH | 0 || 2, 2, 6) + 1 : 0);
  const max = n => n < 400 ? n + 1 : n - 1;
  if (both && !odd(U)) U = max(U);
  // ---- across: rows of machines with walks between, a service strip each side (the galleries over it), the side bays
  const asked = Math.min(padFor(cfg.padSize, cfg.progress), plan === 'sawtooth' && !(+cfg.padSize > 0) ? 9 : 99), fixed = cfg.machineRows === '1' || cfg.machineRows === '2' ? +cfg.machineRows : 0;
  const sizes = PADS.filter(p => p <= Math.max(5, asked)).reverse();
  let best = null;
  for (const pad of sizes) {
    const u = pad + 2;
    // (two halls, each with side bays on its outer side only, and the court between them)
    if (twin) {
      // (odd room sizes: the court is odd only on an odd plot, so an even one comes out a block larger)
      const VV = odds && !odd(V) ? max(V) : V;
      for (let r = fixed || 4; r >= 1 && !best; r--) for (const gw of [4, 3]) {
        let pick = null;
        for (let walk = r > 1 ? 3 : 5; walk <= (r > 1 ? 7 : 5); walk++) for (let d = 5; d <= 16; d++) {
          const hw = 2 * gw + r * u + (r - 1) * walk, court = VV - 2 * (d + 3 + hw);
          if (court < Math.max(11, VV * 0.13) || odds && !(odd(d) && odd(hw) && odd(court))) continue;
          const miss = Math.abs(d - clamp(V * 0.11, 6, 13)) + Math.abs(court - clamp(V * 0.19, 13, 30)) * 0.5 + Math.abs(walk - 5) * 0.6;
          if (!pick || miss < pick.miss) pick = { miss, r, gw, walk: r > 1 ? walk : 0, hw, d, pad, V: VV, court };
        }
        if (pick) { best = pick; break; }
      }
      if (best) break; else continue;
    }
    if (low) {
      for (let r = fixed || 12; r >= 1 && !best; r--) {
        let pick = null;
        for (const VV of odd(V) ? [V] : [V, max(V)]) for (let walk = 5; walk <= 7; walk++) {
          const gw = 3, hw = 2 * gw + r * u + (r - 1) * walk, d2 = VV - 4 - hw;
          if (r === 1 && walk > 5 || odd(d2) || d2 / 2 < 5 || odds && !odd(d2 / 2)) continue;
          const miss = Math.abs(d2 / 2 - clamp(Math.round(VV * (plan === 'stepped' ? 0.2 : 0.13)), 5, plan === 'stepped' ? 14 : 10)) + Math.abs(walk - 5) * 0.6 + (VV !== V ? 0.5 : 0);
          if (!pick || miss < pick.miss) pick = { miss, r, gw, walk: r > 1 ? walk : 0, hw, d: d2 / 2, pad, V: VV };
        }
        best = pick;
      }
      if (best) break; else continue;
    }
    for (let r = fixed || 12; r >= 1 && !best; r--) for (const gw of [4, 3]) {
      const VV = odd(r) && !odd(V) ? max(V) : V;
      if (VV !== V && !fixed && r > 1) continue;
      const least = r > 2 ? 12 : r > 1 ? 7 : 4, aim = clamp(Math.round(VV * 0.2), 7, 14);
      let pick = null;
      for (let walk = 3; walk <= 7; walk++) {
        const hw = 2 * gw + r * u + (r - 1) * walk, d2 = VV - 4 - hw;
        if (r === 1 && walk > 3 || odd(d2) || d2 / 2 < least || odds && !odd(d2 / 2)) continue;
        const miss = Math.abs(d2 / 2 - aim) + Math.abs(walk - 5) * 0.6;
        if (!pick || miss < pick.miss) pick = { miss, r, gw, walk: r > 1 ? walk : 0, hw, d: d2 / 2, pad, V: VV };
      }
      if (pick) { best = pick; break; }
    }
    if (best) break;
  }
  // (a plot too narrow for any of that: a bare hall with side bays 4 deep)
  if (!best && plan !== 'long') return null;
  if (!best) { const VV = odd(V) ? V : max(V), hw = VV - 12; best = { r: 0, gw: 3, walk: 0, hw, d: 4, pad: 0, V: VV }; }
  V = best.V;
  // ---- along: the yard, the hall (an aisle at each end, whole frames between), the head house
  const dock = cfg.loadingDock !== false && !both && !small, ends = both ? 2 : 1;
  let h = small ? 6 : Math.min(Math.max(8, rise + 2), Math.max(6, Math.floor(U * 0.3 / ends)));
  if (odds && !odd(h)) h++;
  const y0 = dock ? odds ? 6 : 7 : 0, need = p => p + 2;
  const pads = c => { if (!best.pad) return { k: 1, g: 0 }; const k = Math.ceil((need(best.pad) + 1) / (c + 1)); return { k }; };
  let along = null;
  for (const c of FRAMES.includes(+cfg.frameSpacing) ? [+cfg.frameSpacing] : FRAMES) for (const a0 of low ? [odds ? 6 : 5] : [4, 3]) {
    // (the hall's length is odd: whole frames and two equal aisles)
    const T = U - 1 - ends * (h + 1) - (y0 + 1), m = Math.floor((T + 1 - 2 * a0) / (c + 1));
    if (m < 1) continue;
    const { k } = pads(c), g = Math.floor(m / k), rem = T - (2 * a0 + m * (c + 1) - 1);
    const q = { c, m, a: a0, k, g, rem, rank: g * 100 - rem - (k * (c + 1) - 1 - need(best.pad)) * (best.pad ? 2 : 0) };
    if (!along || q.rank > along.rank) along = q;
    break;
  }
  if (plan !== 'long' && !(along && along.g)) return null;
  if (!along) { const T = U - 1 - ends * (h + 1) - (y0 + 1); along = { c: Math.max(1, T - 6), m: 1, a: 3, k: 1, g: 0, rem: 0 }; }
  let { a, rem } = along;
  // what is left over: the aisles, then the yard, then the head house (with odd room sizes in twos)
  let yard = y0;
  if (both) { a += rem >> 1; }
  else {
    if (odds) { if (odd(a)) { if (rem >= 2) { a++; rem -= 2; } } const more = Math.min(rem >> 2, 1) * 2; a += more; rem -= 2 * more; } else { const more = Math.min(rem >> 1, 2); a += more; rem -= 2 * more; }
    if (dock) { const more = odds ? Math.min(rem, 2) & ~1 : Math.min(rem, 2); yard += more; rem -= more; }
    h += rem;
  }
  const back = both ? h + 1 : yard, front = U - 2 - h, hall = [back + 1, front - 1], step = along.c + 1;     // (walls at back and front; the hall between them)
  const side = [1, best.d], other = [V - 1 - best.d, V - 2], bay = [best.d + 2, best.d + 1 + best.hw];
  const lines = Array.from({ length: along.m + 1 }, (_, j) => hall[0] + a - 1 + j * step);
  // the galleries: over the service strips, where that leaves a well 5 across at least
  const ask = ['one', 'both', 'round'].includes(cfg.galleries) ? cfg.galleries : 'both', wide = best.hw;
  let sides = ask === 'one' && !both && !cfg.mirror ? 1 : 2;
  if (low) sides = 0;
  else if (wide - 2 * best.gw < 5) sides = both || cfg.mirror ? 0 : 1;
  if (sides === 1 && wide - best.gw < 5) sides = 0;
  const round = ask === 'round' && sides === 2 && !both;
  // the walkways across, on the floors above: each on the line between two groups of machines, 5 wide with its railings, joining the galleries. (a hall
  // the same from both ends needs an even number of groups, to have a line in its middle)
  const cross = ['one', 'few'].includes(cfg.hallWalks) && floors > 1, over = cross && sides === 2;
  if (over && both && along.g > 1 && odd(along.g)) along.g--;
  const first = hall[0] + a + ((along.m - along.g * along.k) * step) / 2, span = along.k * step - 1, lead = (span - best.pad) >> 1, G = best.pad ? along.g : 0, at = [], move = new Array(G).fill(0);
  if (over && G > 1) {
    const n = Math.max(2, Math.ceil(16 / (along.k * step))), b0 = G >> 1;
    for (let j = b0; j > 0; j -= n) { at.unshift(j); if (cfg.hallWalks === 'one') break; }
    if (cfg.hallWalks === 'few') for (let j = b0 + n; j < G; j += n) at.push(j);
    // (the machines beside one stand a block further off it where there is only one between them and the line)
    for (const j of at) { move[j - 1] -= Math.max(0, 2 - (span - best.pad - lead)); move[j] += Math.max(0, 2 - lead); }
  }
  const walks = at.map(j => first + j * along.k * step - 1), spots = [], pits = [];
  // (pits: the machine bays that are open down to the basement, whole groups of them)
  const dig = ['half', 'all'].includes(cfg.hallPits) && !!cfg.basement;
  for (let i = 0; i < G; i++) for (let r = 0; r < best.r; r++) {
    if (dig && (cfg.hallPits === 'all' || G < 2 || (both ? Math.min(i, G - 1 - i) : i) % 2 === (G > 2 ? 1 : 0))) pits.push(spots.length);
    spots.push([first + i * along.k * step + lead + move[i], bay[0] + best.gw + 1 + r * (best.pad + 2 + best.walk)]);
  }
  // ---- the floors over a low hall: [first u, first v, last v] of each, up to the front. Over a saw-tooth roof they stand on its front aisle
  // only; the stepped ones stand back on both sides and at the back, a step for each floor
  let above = null;
  if (low) {
    const [h0, h1] = hall, back2 = plan === 'stepped' ? clamp(Math.floor((h1 - h0 - 20) / Math.max(1, floors - 1)), 0, 6) : 0, D = best.d; let was = 0;
    if (plan === 'stepped' && (h1 - h0 < 22 || best.hw < 17)) return null;
    above = Array.from({ length: floors - 1 }, (_, i) => {
      if (plan === 'sawtooth') return [h1 - 2, 1, V - 2];
      let n = Math.min(Math.round((D + 1) * (i + 1) / (floors - 1)), 6 * (i + 1));
      const most = D - (odds ? 5 : 4); if (odds && odd(n)) n--;
      if (n > most && n <= D) n = most > was ? most : D + 1;                   // (the room beside the landing is 4 across at least, or none)
      was = Math.max(was, n);
      return [h0 + back2 * (i + 1), 1 + was, V - 2 - was];
    });
  }
  if (twin && front - hall[0] < 24) return null;
  return { plan, over: above, court: best.court || 0, across, U, V, both, h, yard: dock ? yard : 0, back, front, hall, bay, side, other, lines, m: along.m, a, c: along.c, gw: best.gw, endW: Math.min(best.gw, a), pad: best.pad, rows: best.r, walk: best.walk, spots,
    walks, pits, noWalk: cross && !walks.length && !low, noPit: ['half', 'all'].includes(cfg.hallPits) && !pits.length, dock, sides, round, fewer: ask !== 'one' && sides < 2 && !low, floors, d: best.d, odds };
}

// the plot the layout is drawn on, for a plot W by L
export function factoryPlot(cfg, W, L) { const g = factoryGeom(cfg, W, L); return g.across ? [g.U, g.V] : [g.V, g.U]; }

// m frames in n parts, mirrored if asked: how many frames each takes
function share(m, n, rand, even) {
  n = clamp(n, 1, m);
  if (even) {
    if (n % 2 === 0 && odd(m)) n--;
    const half = n >> 1, at = Math.max(1, Math.floor(m / n)), p = Array(half).fill(at);
    let left = m - 2 * at * half;
    if (!odd(n)) { for (let i = 0; left > 0; i = (i + 1) % half) { p[i]++; left -= 2; } return [...p, ...p.slice().reverse()]; }
    while (left > at + 2 && half) { p[Math.floor(rand() * half)]++; left -= 2; }
    return [...p, left, ...p.slice().reverse()];
  }
  const p = Array(n).fill(Math.floor(m / n));
  for (let left = m - n * p[0], i = Math.floor(rand() * n); left > 0; left--, i = (i + 1) % n) p[i]++;
  return p;
}
const WORKS = ['Machine Shop', 'Assembly', 'Ore Processing', 'Boiler House', 'Power House', 'Pattern Shop', 'Fluid Processing', 'Test Bay', 'Stores'];
const LABS = ['Laboratory', 'Drawing Office', 'Test Bay', 'Planning Office', 'Meeting Room', 'Archive', 'Canteen', 'Lockers'];
const mixed = (list, rand) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// The rooms in the front of a hall upstairs, from v0 to v1: a landing at each end and a room between them, or one room where it is narrow
function headRooms(p, k, map, dw, u0, u1, v0, v1, walk, lookout) {
  const wide = v1 - v0 + 1, lw = wide >= 21 ? 7 : wide >= 17 ? 5 : 0, see = lookout ? { lookout: true } : {};
  if (!lw) { const c = p.add('room', k % 2 ? 'Control Room' : 'Drawing Office', [map(u0, u1, v0, v1)], { stairRoom: true, shape: 'rect', ...see }); p.link(c, walk, dw(3)); return [c]; }
  const a = p.add('room', 'Landing', [map(u0, u1, v0, v0 + lw - 1)], { stairRoom: true, shape: 'rect' }), b = p.add('room', 'Landing', [map(u0, u1, v1 - lw + 1, v1)], { stairRoom: true, shape: 'rect' });
  const c = p.add('room', ['Control Room', 'Drawing Office', 'Planning Office'][(k - 1) % 3], [map(u0, u1, v0 + lw + 1, v1 - lw - 1)], { shape: 'rect', ...see });
  // (their doors at the end away from the outer wall, where the stairs stand)
  p.link(a, walk, dw(lw > 5 ? 3 : 2), 'hi'); p.link(b, walk, dw(lw > 5 ? 3 : 2), 'lo'); p.link(a, c, dw(3)); p.link(b, c, dw(3));
  return [a, b];
}

// A floor over a low hall: a passage behind the front rooms, and on Stepped works another down the middle with labs and offices on both sides
function layOver(p, g, k, n, o, rand, { map, dw, top, offices, works }) {
  const [u0, v0, v1] = g.over[k - 1], h1 = g.hall[1], [b0, b1] = g.bay, cross = h1 - 2, deep = g.plan === 'stepped' && cross - 2 - u0 >= 5, w = v1 - v0 + 1;
  let cw = 3; while ((w - 2 - cw) % 2 || g.odds && !odd((w - 2 - cw) / 2)) cw++;
  const D = (w - 2 - cw) / 2, c0 = v0 + D + 1, labs = mixed(LABS, rand);
  const walk = p.add('corridor', 'Passage', [map(cross, h1, v0, v1), ...(deep ? [map(u0, cross - 1, c0, c0 + cw - 1)] : [])]);
  // (the landings stand one over another, so on a floor that comes out further there is a room beyond each)
  headRooms(p, k, map, dw, g.front + 1, top, b0, b1, walk, false);
  if (b0 - 2 - v0 >= 2) for (const s of [0, 1]) p.link(p.add('room', offices[(2 * k + s) % offices.length], [map(g.front + 1, top, s ? b1 + 2 : v0, s ? v1 : b0 - 2)], { shape: 'rect' }), walk, dw(3));
  if (!deep) return;
  const long = cross - 2 - u0 + 1, rows = Math.max(1, Math.ceil(D / DEEP)), q = clamp(Math.round((n - 3) / 2 / rows), 1, Math.max(1, Math.floor((long + 1) / 7)));
  const cuts = Array.from({ length: q + 1 }, (_, i) => { let u = u0 - 1 + Math.round(i * (long + 1) / q); if (g.odds && i && i < q && odd(u - u0)  === false) u++; return u; });
  for (const s of [0, 1]) for (let i = 0; i < q; i++) for (let r = 0, near = walk, v = 0; r < rows; r++) {
    let d = Math.floor((D - rows + 1) * (r + 1) / rows) - Math.floor((D - rows + 1) * r / rows);
    if (g.odds && rows > 1) { d = 2 * Math.floor((Math.floor((D - rows + 1) / rows) - 1) / 2) + 1; if (r === rows - 1) d = D - rows + 1 - d * (rows - 1); }
    const va = s ? c0 + cw + 1 + v : c0 - 2 - v - d + 1, sp = p.add('room', r ? works[(i + s * q + r + k) % works.length] : labs[(k * 3 + i + s * q) % labs.length], [map(cuts[i] + 1, cuts[i + 1] - 1, va, va + d - 1)], { shape: 'rect' });
    p.link(near, sp, dw(r ? 9 : 3)); near = sp; v += d + 1;
  }
}

// Floor k's plan (k 0: the ground floor), drawn into the empty plan p
export function layFactory(p, g, k, n, o, rand) {
  const map = (u0, u1, v0, v1) => g.across ? { x0: u0, x1: u1, z0: v0, z1: v1 } : { x0: v0, x1: v1, z0: u0, z1: u1 };
  const dw = w => Math.max(1, Math.min(o.door, w)), [h0, h1] = g.hall, [b0, b1] = g.bay;
  const top = g.U - 2, low = g.both ? 1 : h0, twin = g.plan === 'twin';
  // the halls: where each lies across the plot, its side bays (0: before it, 1: past it), and whether a gallery runs along either side of it
  const halls = twin ? [{ b: [b0, b1], bays: [0], gal: [g.sides > 0, g.sides > 1] }, { b: [g.V - 1 - b1, g.V - 1 - b0], bays: [1], gal: [g.sides > 1, g.sides > 0] }] : [{ b: [b0, b1], bays: [0, 1], gal: [g.sides > 0, g.sides > 1] }];
  // ---- the side bays' walls: on the frame lines, the same on every floor
  const rows = Math.max(1, Math.ceil(g.d / DEEP)), want = clamp(Math.round((n - 2) / rows / 2), 1, g.m), mirrored = !!o.sym;
  const left = share(g.m, want, rand, g.both), right = mirrored ? left : share(g.m, clamp(Math.floor((n - 2) / rows) - want, 1, g.m), rand, g.both);
  const works = mixed(WORKS, rand), offices = mixed(['Lockers', 'Canteen', 'Drawing Office', 'Archive', 'Meeting Room', 'Workshop Office'], rand);
  if (k && g.over) { layOver(p, g, k, n, o, rand, { map, dw, top, offices, works }); finish(); return; }
  // ---- the hall, or upstairs its well and galleries
  if (!k) p.pits = []; else p.voids = [];
  for (const q of halls) {
    const [v0, v1] = q.b;
    if (!k) { q.hub = p.add('hub', 'Machine Hall', [map(h0, h1, v0, v1)], { highBay: true, shape: 'rect' }); for (const i of g.pits) { const [u, v] = g.spots[i]; p.pits.push(map(u, u + g.pad - 1, v - b0 + v0, v - b0 + v0 + g.pad - 1)); } }
    else {
      const e = g.endW, r = [map(h1 - e + 1, h1, v0, v1)];
      if (q.gal[0]) r.push(map(h0, h1, v0, v0 + g.gw - 1));
      if (q.gal[1]) r.push(map(h0, h1, v1 - g.gw + 1, v1));
      if (g.round || g.both || twin) r.push(map(h0, h0 + e - 1, v0, v1));
      for (const u of g.walks) r.push(map(u - 2, u + 2, v0, v1));
      q.walk = p.add('corridor', 'Gallery', r, { like: 'hub', gallery: true });
      p.voids.push(map(h0, h1, v0, v1));
    }
  }
  // ---- the head house: the lobby with the stairs; upstairs a landing at each end and the control room between them
  const heads = g.both ? [1, -1] : [1], hu = s => s > 0 ? [g.front + 1, top] : [1, g.back - 1];
  for (const q of halls) for (const s of heads) {
    const [u0, u1] = hu(s);
    q.head = !k ? [p.add('room', twin ? 'Stair Hall' : 'Lobby', [map(u0, u1, q.b[0], q.b[1])], { stairRoom: true, ...(!twin && { lobby: true }), shape: 'rect' })] : headRooms(p, k, map, dw, u0, u1, q.b[0], q.b[1], q.walk, true);
    if (!k) p.link(q.head[0], q.hub, dw(5));
  }
  // ---- twin halls: the house at the front of the court between them, two floors high, and the passage across its back
  if (twin) {
    const [v0, v1] = [halls[0].b[1] + 2, halls[1].b[0] - 2], [a, b] = halls, last = q => q[q.length - 1];
    if (k < 2) { const c = p.add('room', k ? 'Meeting Room' : 'Lobby', [map(g.front + 1, top, v0, v1)], { shape: 'rect', ...(!k && { lobby: true }) }); p.link(last(a.head), c, dw(k ? 3 : 5)); p.link(c, b.head[0], dw(k ? 3 : 5)); }
    const c = p.add('corridor', 'Passage', [map(h0, h0 + g.endW - 1, v0, v1)], { shape: 'rect' }); p.link(k ? a.walk : a.hub, c, dw(3)); p.link(c, k ? b.walk : b.hub, dw(3));
  }
  // ---- the side bays
  for (const q of halls) for (const s of q.bays) {
    const parts = s ? right : left, { hub, walk } = q;
    const chain = [], [v0, v1] = s ? g.other : g.side, open = !k || q.gal[s];
    let at = 0;
    parts.forEach((q, i) => {
      const lo = i ? g.lines[at] + 1 : low; at += q;
      const hi = i < parts.length - 1 ? g.lines[at] - 1 : top;
      const ends = i === 0 ? 'back' : i === parts.length - 1 ? 'front' : '';
      const j = k * 5 + i + s * parts.length;
      const name = g.both || parts.length < 2 ? works[j % works.length] : ends === 'back' && !k && g.dock ? s ? 'Stores' : 'Loading Bay' : ends === 'front' ? offices[(2 * k + s) % offices.length] : works[j % works.length];
      // the bays behind the first, where they are very deep: each reached through the one before it
      let near = null;
      for (let r = 0, cells = g.d - (rows - 1), v = 0; r < rows; r++) {
        let deep = Math.floor(cells * (r + 1) / rows) - Math.floor(cells * r / rows);
        if (g.odds && rows > 1) { deep = 2 * Math.floor((Math.floor(cells / rows) - 1) / 2) + 1; if (r === rows - 1) deep = cells - deep * (rows - 1); }
        const va = s ? v0 + v : v1 - v - deep + 1, sp = p.add('room', r ? works[(j + r * 3 + 1) % works.length] : name, [map(lo, hi, va, va + deep - 1)], { shape: 'rect' });
        if (r) p.link(near, sp, dw(9)); else chain.push(sp);
        near = sp; v += deep + 1;
      }
    });
    if (open) for (const sp of chain) p.link(k ? walk : hub, sp, dw(9));
    else {
      // no gallery on this side: in from the gallery across the front, and on from room to room
      p.link(walk, chain[chain.length - 1], dw(3));
      if (g.both || g.round) p.link(walk, chain[0], dw(3));
      for (let i = 1; i < chain.length; i++) p.link(chain[i - 1], chain[i], dw(9));
    }
  }
  finish();
  function finish() {
  if (k) p.entranceSides = [];
  else {
    const front = g.across ? 'E' : 'S', far = g.across ? 'W' : 'N';
    p.entranceSides = [front, ...(o.entrances || []).filter(e => e !== front && !(g.dock && e === far) && !(g.across && String(o.entrances) === 'S'))];
    if (g.dock) {
      // the dock: a large doorway behind every row of machines (up to four), onto a yard paved all across the back
      const vs = g.rows ? Array.from({ length: g.rows }, (_, r) => b0 + g.gw + 1 + r * (g.pad + 2 + g.walk) + (g.pad >> 1)) : [(b0 + b1) >> 1];
      const at = vs.length > 4 ? [vs[0], vs[1], vs[vs.length - 2], vs[vs.length - 1]] : vs;
      p.docks = halls.flatMap(({ b }) => at.map(v => v - b0 + b[0])).map(v => { const w = 2; return { side: far, cells: Array.from({ length: 2 * w + 1 }, (_, i) => g.across ? [g.back, v - w + i] : [v - w + i, g.back]) }; });
      p.ground = new Uint8Array(p.W * p.L);
      const r = map(0, g.back - 1, 0, g.V - 1);
      for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) p.ground[x + z * p.W] = 4;      // (GROUND.YARD)
    }
  }
  // what the builder needs, counted from the hall's corner, so it holds wherever the plan is moved to
  const f = { d: g.d, ends: [(g.both ? 0 : g.back) - h0, g.U - 1 - h0], mirrored: !!o.sym, across: g.across, c: g.c, gw: g.gw, len: h1 - h0 + 1, wide: b1 - b0 + 1, frames: g.lines.map(u => u - h0), pad: g.pad, pads: g.spots.map(([u, v]) => [u - h0, v - b0]), pits: g.pits, walks: g.walks.map(u => u - h0), noWalk: g.noWalk, noPit: g.noPit, dock: g.dock, yard: g.yard, sides: g.sides, round: g.round, both: g.both, fewer: g.fewer, walk: g.walk, rows: g.rows, a: g.a, plan: g.plan };
  if (g.fell) f.fell = true;
  // (a low hall: rows of pillars down its walks too, and what stands over it: where its raised roof ends, and the floors above)
  if (g.over) {
    const mids = []; for (let r = 1; r < g.rows; r++) { const e = g.gw + r * (g.pad + 2 + g.walk), m = e - (g.walk + 1) / 2; mids.push(...new Set([Math.floor(m), Math.ceil(m)])); }
    Object.assign(f, { low: true, mids, over: g.over.map(([u, v0, v1]) => [u - h0, v0 - b0, v1 - b0]) });
  }
  // (two halls: each in its own frame, from its own corner; the side bays are on one side only. And both of them as one, for what stands over it all)
  if (twin) {
    const off = halls[1].b[0] - b0, one = { ...f };
    f.halls = [{ ...one, no: 0, off: [0, 0], ds: [g.d, -1] }, { ...one, no: 1, off: [0, off], ds: [-1, g.d] }];
    f.whole = { ...one, off: [0, 0], wide: off + f.wide, pads: [], pits: [], walks: [], court: [f.wide + 1, off - 2, g.endW + 1, g.front - 1 - h0] };       // (its court: first and last across, then along)
  }
  p.factory = f;
  }
}

// The frames that what stands over a factory of n floors is set out in: its halls, the part of a hall a raised roof covers, and what the
// chimneys and a captive star stand on: the roof round the hall, all of Twin halls, or the top floor of Stepped works (atop)
export function framesOf(f, n) {
  const halls = f.halls || [f];
  if (!f.low || n < 2) return { halls, roofs: halls, top: f.whole ? { ...f.whole, shut: true } : f, atop: false };
  if (f.plan === 'sawtooth') { const len = f.frames[f.frames.length - 1] + 1, r = { ...f, len, ends: [f.ends[0], len - 4] }; return { halls, roofs: [r], top: r, atop: false }; }
  const [u, v0, v1] = f.over[n - 2], d = 5;
  return { halls, roofs: [], atop: true, top: { ...f, shut: true, off: [u, v0 + d + 1], wide: v1 - v0 - 2 * d - 1, d, len: f.len - u, ends: [-1, f.ends[1] - u], frames: f.frames.filter(q => q > u + 2).map(q => q - u), pads: [], pits: [], walks: [], mids: [] } };
}
// the box of a laid out factory's hall (the first of two), which everything in it is counted from
export const hallBox = lay => lay.spaces.filter(s => s.highBay && s.area && s.box).reduce((a, s) => !a || s.box.x0 + s.box.z0 < a.x0 + a.z0 ? s.box : a, null);
