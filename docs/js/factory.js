// The Factory layout: one tall machine hall down the length of the building, open through every floor, with side bays
// cut into rooms on both sides, galleries along the hall upstairs, a head house with the stairs across the front, and a
// loading dock onto a paved yard at the back. Everything is set out on the hall's frames: a line every few blocks, where
// its columns stand and where the walls between the side bays go, the same on every floor.
// u runs along the hall from the back to the front (the south end, or the east end on a plot wider than long), v across it.
import { padFor, PADS } from './floors.js';

export const FRAMES = [7, 9, 11];                       // clear blocks between frames
const DEEP = 18;                                        // the deepest side bay; past that there is a second row behind it
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), odd = n => n % 2 !== 0;
export const factoryAcross = cfg => (cfg.width | 0) > (cfg.length | 0);        // the hall runs west to east

// Where everything goes on a plot U long and V across: { V, U, ... }, or a plot one block larger that way where the hall
// needs an odd one (a row of machines on its middle line, or a front at both ends)
export function factoryGeom(cfg, W, L) {
  const across = factoryAcross(cfg);
  let U = across ? W : L, V = across ? L : W;
  const both = !!cfg.symmetric, small = U < 44 || V < 34, floors = Math.max(1, cfg.floors | 0), odds = !!cfg.oddRooms;
  const rise = Math.max(3, cfg.storeyH | 0 || 6) + 1 + (cfg.service && floors > 1 ? clamp(cfg.serviceH | 0 || 2, 2, 6) + 1 : 0);
  const max = n => n < 400 ? n + 1 : n - 1;
  if (both && !odd(U)) U = max(U);
  // ---- across: rows of machines with walks between, a service strip each side (the galleries over it), the side bays
  const asked = padFor(cfg.padSize, cfg.progress), fixed = cfg.machineRows === '1' || cfg.machineRows === '2' ? +cfg.machineRows : 0;
  const sizes = PADS.filter(p => p <= Math.max(5, asked)).reverse();
  let best = null;
  for (const pad of sizes) {
    const u = pad + 2;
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
  if (!best) { const VV = odd(V) ? V : max(V), hw = VV - 12; best = { r: 0, gw: 3, walk: 0, hw, d: 4, pad: 0, V: VV }; }
  V = best.V;
  // ---- along: the yard, the hall (an aisle at each end, whole frames between), the head house
  const dock = cfg.loadingDock !== false && !both && !small, ends = both ? 2 : 1;
  let h = small ? 6 : Math.min(Math.max(8, rise + 2), Math.max(6, Math.floor(U * 0.3 / ends)));
  if (odds && !odd(h)) h++;
  const y0 = dock ? odds ? 6 : 7 : 0, need = p => p + 2;
  const pads = c => { if (!best.pad) return { k: 1, g: 0 }; const k = Math.ceil((need(best.pad) + 1) / (c + 1)); return { k }; };
  let along = null;
  for (const c of FRAMES.includes(+cfg.frameSpacing) ? [+cfg.frameSpacing] : FRAMES) for (const a0 of [4, 3]) {
    // (the hall's length is odd: whole frames and two equal aisles)
    const T = U - 1 - ends * (h + 1) - (y0 + 1), m = Math.floor((T + 1 - 2 * a0) / (c + 1));
    if (m < 1) continue;
    const { k } = pads(c), g = Math.floor(m / k), rem = T - (2 * a0 + m * (c + 1) - 1);
    const q = { c, m, a: a0, k, g, rem, rank: g * 100 - rem - (k * (c + 1) - 1 - need(best.pad)) * (best.pad ? 2 : 0) };
    if (!along || q.rank > along.rank) along = q;
    break;
  }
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
  const side = [1, best.d], other = [V - 1 - best.d, V - 2], bay = [best.d + 2, V - 3 - best.d];
  const lines = Array.from({ length: along.m + 1 }, (_, j) => hall[0] + a - 1 + j * step);
  // the galleries: over the service strips, where that leaves a well 5 across at least
  const ask = ['one', 'both', 'round'].includes(cfg.galleries) ? cfg.galleries : 'both', wide = best.hw;
  let sides = ask === 'one' && !both && !cfg.mirror ? 1 : 2;
  if (wide - 2 * best.gw < 5) sides = both || cfg.mirror ? 0 : 1;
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
  return { across, U, V, both, h, yard: dock ? yard : 0, back, front, hall, bay, side, other, lines, m: along.m, a, c: along.c, gw: best.gw, endW: Math.min(best.gw, a), pad: best.pad, rows: best.r, walk: best.walk, spots,
    walks, pits, noWalk: cross && !walks.length, noPit: ['half', 'all'].includes(cfg.hallPits) && !pits.length, dock, sides, round, fewer: ask !== 'one' && sides < 2, floors, d: best.d, odds };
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
const mixed = (list, rand) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Floor k's plan (k 0: the ground floor), drawn into the empty plan p
export function layFactory(p, g, k, n, o, rand) {
  const map = (u0, u1, v0, v1) => g.across ? { x0: u0, x1: u1, z0: v0, z1: v1 } : { x0: v0, x1: v1, z0: u0, z1: u1 };
  const dw = w => Math.max(1, Math.min(o.door, w)), [h0, h1] = g.hall, [b0, b1] = g.bay;
  const top = g.U - 2, low = g.both ? 1 : h0;
  // ---- the side bays' walls: on the frame lines, the same on every floor
  const rows = Math.max(1, Math.ceil(g.d / DEEP)), want = clamp(Math.round((n - 2) / rows / 2), 1, g.m), mirrored = !!o.sym;
  const left = share(g.m, want, rand, g.both), right = mirrored ? left : share(g.m, clamp(Math.floor((n - 2) / rows) - want, 1, g.m), rand, g.both);
  const works = mixed(WORKS, rand), offices = mixed(['Lockers', 'Canteen', 'Drawing Office', 'Archive', 'Meeting Room', 'Workshop Office'], rand);
  // ---- the hall, or upstairs its well and galleries
  let hub = null, walk = null;
  if (!k) { hub = p.add('hub', 'Machine Hall', [map(h0, h1, b0, b1)], { highBay: true, shape: 'rect' }); p.pits = g.pits.map(i => { const [u, v] = g.spots[i]; return map(u, u + g.pad - 1, v, v + g.pad - 1); }); }
  else {
    const e = g.endW, r = [map(h1 - e + 1, h1, b0, b1)];
    if (g.sides) r.push(map(h0, h1, b0, b0 + g.gw - 1));
    if (g.sides > 1) r.push(map(h0, h1, b1 - g.gw + 1, b1));
    if (g.round || g.both) r.push(map(h0, h0 + e - 1, b0, b1));
    for (const u of g.walks) r.push(map(u - 2, u + 2, b0, b1));
    walk = p.add('corridor', 'Gallery', r, { like: 'hub', gallery: true });
    p.voids = [map(h0, h1, b0, b1)];
  }
  // ---- the head house: the lobby with the stairs; upstairs a landing at each end and the control room between them
  const heads = g.both ? [1, -1] : [1], hu = s => s > 0 ? [g.front + 1, top] : [1, g.back - 1];
  for (const s of heads) {
    const [u0, u1] = hu(s), wide = b1 - b0 + 1;
    if (!k) p.link(p.add('room', 'Lobby', [map(u0, u1, b0, b1)], { stairRoom: true, lobby: true, shape: 'rect' }), hub, dw(5));
    else {
      const lw = wide >= 21 ? 7 : wide >= 17 ? 5 : 0;
      if (!lw) p.link(p.add('room', k % 2 ? 'Control Room' : 'Drawing Office', [map(u0, u1, b0, b1)], { stairRoom: true, shape: 'rect', lookout: true }), walk, dw(3));
      else {
        const a = p.add('room', 'Landing', [map(u0, u1, b0, b0 + lw - 1)], { stairRoom: true, shape: 'rect' }), b = p.add('room', 'Landing', [map(u0, u1, b1 - lw + 1, b1)], { stairRoom: true, shape: 'rect' });
        const c = p.add('room', ['Control Room', 'Drawing Office', 'Planning Office'][(k - 1) % 3], [map(u0, u1, b0 + lw + 1, b1 - lw - 1)], { shape: 'rect', lookout: true });
        // (their doors at the end away from the outer wall, where the stairs stand)
        p.link(a, walk, dw(lw > 5 ? 3 : 2), 'hi'); p.link(b, walk, dw(lw > 5 ? 3 : 2), 'lo'); p.link(a, c, dw(3)); p.link(b, c, dw(3));
      }
    }
  }
  // ---- the side bays
  for (const [s, parts] of [[0, left], [1, right]]) {
    const chain = [], [v0, v1] = s ? g.other : g.side, open = !k || g.sides > s;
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
  if (k) p.entranceSides = [];
  else {
    const front = g.across ? 'E' : 'S', far = g.across ? 'W' : 'N';
    p.entranceSides = [front, ...(o.entrances || []).filter(e => e !== front && !(g.dock && e === far) && !(g.across && String(o.entrances) === 'S'))];
    if (g.dock) {
      // the dock: a large doorway behind every row of machines (up to four), onto a yard paved all across the back
      const vs = g.rows ? Array.from({ length: g.rows }, (_, r) => b0 + g.gw + 1 + r * (g.pad + 2 + g.walk) + (g.pad >> 1)) : [(b0 + b1) >> 1];
      const at = vs.length > 4 ? [vs[0], vs[1], vs[vs.length - 2], vs[vs.length - 1]] : vs;
      p.docks = at.map(v => { const w = 2; return { side: far, cells: Array.from({ length: 2 * w + 1 }, (_, i) => g.across ? [g.back, v - w + i] : [v - w + i, g.back]) }; });
      p.ground = new Uint8Array(p.W * p.L);
      const r = map(0, g.back - 1, 0, g.V - 1);
      for (let z = r.z0; z <= r.z1; z++) for (let x = r.x0; x <= r.x1; x++) p.ground[x + z * p.W] = 4;      // (GROUND.YARD)
    }
  }
  // what the builder needs, counted from the hall's corner, so it holds wherever the plan is moved to
  p.factory = { d: g.d, ends: [(g.both ? 0 : g.back) - h0, g.U - 1 - h0], mirrored: !!o.sym, across: g.across, c: g.c, gw: g.gw, len: h1 - h0 + 1, wide: b1 - b0 + 1, frames: g.lines.map(u => u - h0), pad: g.pad, pads: g.spots.map(([u, v]) => [u - h0, v - b0]), pits: g.pits, walks: g.walks.map(u => u - h0), noWalk: g.noWalk, noPit: g.noPit, dock: g.dock, yard: g.yard, sides: g.sides, round: g.round, both: g.both, fewer: g.fewer, walk: g.walk, rows: g.rows, a: g.a };
}
