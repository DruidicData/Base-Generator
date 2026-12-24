// What stands or hangs in a room, in LittleTiles detail (DETAIL-PLAN.md, section 20): centrepieces, desks, banners and chains,
// and worn stone. carving.js calls planStanding for each floor, last of all, so nothing here covers another detail.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR, OUT } from './layout.js';
import { SIDES, depth, whole, dull } from './detail.js';
import { signAt, SIGN_COUNT } from './hud.js';
import { figureAt, LOOKS, pieceFor } from './pieces.js';

const { abs, hypot, max, min, floor, sin } = Math;

// ---------------------------------------------------------------- desks, banners, chains
// A desk n blocks wide, its back to a wall: u along it from the left as you sit at it, d from its back, y up. screens: with displays
// of its own (one block higher); without, for one under a wall screen
export function desk(u, y, d, n, screens) {
  const W = 16 * n, e = min(u, W - 1 - u);
  if (y < 1) return e > 1 && d < 11 ? 'dark' : null;
  if (y < 11) {
    // two stands of drawers and a panel between
    if (e < 13) return d < 13 ? d > 11 && e > 0 && e < 12 && y > 1 && y < 10 && (y === 4 || y === 7) ? null : d > 11 && abs(e - 6) < 1.5 && (y === 3 || y === 6 || y === 9) ? 'ink' : 'body' : null;
    return d < 3 ? 'body' : null;
  }
  if (y < 13) return d < 15 ? y === 11 && d === 14 ? 'line' : y === 11 && d > 12 ? 'lamp' : e < 1 || d > 13 ? 'ink' : 'dark' : null;
  // on top: keys before the middle, and lights at both ends
  if (y === 13 && d > 8 && d < 13) {
    if (abs(u - (W - 1) / 2) < 7) return u % 3 < 2 && d % 2 ? 'pale' : 'iron'; 
    if (e > 3 && e < 10 && d > 9 && d < 12) return e % 3 === 0 ? null : e < 6 ? 'line' : 'accent';
  }
  if (!screens) return null;
  const at = [], c = n > 2 ? [W / 2 - 15, W / 2 + 15] : [W / 2]; for (const m of c) at.push(u + 0.5 - m);
  for (const v of at) {
    if (abs(v) < 5 && y === 13 && d > 1 && d < 7 || abs(v) < 2 && y > 13 && y < 17 && d > 2 && d < 5) return 'dark';
    if (abs(v) < 13.5 && y > 15 && y < 31 && d > 3 && d < 6) {
      if (abs(v) > 12.4 || y < 17 || y > 29) return 'ink';
      if (d < 5) return 'dark';
      // (a curve over a row of bars)
      const w = floor(v + 13), curve = floor(25 + 2.4 * sin(w * 0.55) + 1.2 * sin(w * 1.3));
      return y === curve ? 'line' : y < 22 && y > 17 && w % 4 < 2 && y < 19 + (w * 7 % 4) ? 'accent' : 'dark';
    }
  }
  return null;
}
// A banner 2 blocks wide and h high, hung from the ceiling on two chains: u across, y down from the ceiling, d through (0 to 15)
export function banner(u, y, d, h, emblem) {
  const v = u - 15.5, a = abs(v), low = 16 * h;
  if (y < 4) return abs(a - 11) < (y % 2 ? 0.6 : 1.6) && d > 6 && d < 9 ? 'ink' : null;
  if (y < 6) return a < 14 && d > 6 && d < 9 ? a > 12.5 ? 'gold' : 'ink' : null;
  if (d < 7 || d > 8 || a > 12) return null;
  const cut = low - 2 - a * 0.5;                                                      // (longest in the middle)
  if (y > cut) return null;
  if (a > 10.5 || y > cut - 2) return 'gold';
  const m = (6 + low - 6) / 2 - y, q = hypot(v, m);
  if (emblem === 0) return q < 8 && q > 6.4 || a + abs(m) < 5 ? 'pale' : 'accent';              // a ring and a diamond
  if (emblem === 1) return abs(abs(m) - a * 0.8 + 2) < 1.3 && a < 8 ? 'pale' : q < 2.2 ? 'gold' : 'accent';
  return a < 1 && abs(m) < 9 || abs(m - 3) < 1 && a < 6 || q < 8.6 && q > 7.2 && m < 0 ? 'pale' : 'accent';
}
// Links of a chain down the middle of a block, y counted from the ceiling, len long; a weight at its end
export function chain(x, y, z, len) {
  const a = abs(x - 7.5), b = abs(z - 7.5), left = len - 1 - y;
  if (left < 0) return null;
  if (left < 6) { const r = left > 3 ? 1.6 : left > 0 ? 2.6 : 1.6; return max(a, b) < r ? left === 2 ? 'gold' : 'ink' : null; }
  if (y < 2) return max(a, b) < 2.6 - y ? 'ink' : null;
  // (links 6 wide and 8 high, each hooked 2 into the next, which is turned a quarter)
  const n = floor((y - 2) / 6);
  for (const k of [n, n - 1]) {
    const q = y - 2 - 6 * k, [p, t] = k % 2 ? [b, a] : [a, b];
    if (k >= 0 && q < 8 && t < 1 && (q === 0 || q === 7 ? p < 2 : p > 2 && p < 3)) return 'iron';
  }
  return null;
}

// ---------------------------------------------------------------- worn stone
// The chips out of one face: [from, up, wide, high, deep], as if small bricks had lost their corners and edges
const CHIPS = [
  [[0, 0, 7, 4, 3], [7, 0, 4, 2, 2], [0, 4, 4, 3, 2], [11, 13, 5, 3, 2]],
  [[8, 12, 8, 4, 3], [4, 14, 4, 2, 2], [12, 8, 4, 4, 2], [0, 3, 4, 2, 2]],
  [[2, 5, 8, 3, 2], [5, 8, 8, 3, 2], [4, 6, 5, 4, 3], [12, 0, 4, 4, 2]],
  [[0, 9, 4, 7, 2], [0, 12, 8, 4, 3], [9, 3, 7, 2, 2], [12, 5, 4, 3, 2]],
  [[11, 4, 5, 7, 2], [13, 5, 3, 4, 3], [2, 0, 8, 2, 2], [4, 2, 4, 2, 2]],
];
const worn = (sides, n, flip, m) => (x, y, z) => {
  for (const s of sides) {
    const d = depth(s, x, z), ew = s === 'E' || s === 'W', c = ew ? z : x, u = flip[ew ? 1 : 0] ? 15 - c : c;
    if (CHIPS[(n + (ew ? 1 : 0)) % CHIPS.length].some(([a, b, w, h, deep]) => d < deep && u >= a && u < a + w && y >= b && y < b + h)) return null;
  }
  return m.body;
};

// ---------------------------------------------------------------- where they go
const filled = new Map();                                    // is there anything of this piece in this block?
const inBlock = (key, at) => {
  if (!filled.has(key)) { if (filled.size > 20000) filled.clear(); let any = false; for (let i = 0; i < 4096 && !any; i++) any = !!at(i & 15, i >> 8, (i >> 4) & 15); filled.set(key, any); }
  return filled.get(key);
};
const PAINTS = ['red', 'orange', 'yellow', 'lime', 'green', 'moss', 'sky', 'blue', 'purple', 'brown', 'gray', 'ash', 'copper', 'wood', 'sand', 'water'];
// The light nearest a colour by hue, and what stands in for each when the base has no lights of its own
const HUES = [[7, 'shineRed'], [31, 'shineOrange'], [47, 'amber'], [106, 'shineGreen'], [163, 'shineTeal'], [205, 'shineBlue'], [251, 'shineIndigo'], [297, 'shinePurple'], [367, 'shineRed']];
export function shineFor(color) {
  const [r, g, b] = [0, 2, 4].map(i => parseInt((color || 'ffffff').slice(i, i + 2), 16)), hi = max(r, g, b), d = hi - min(r, g, b);
  if (d < hi * 0.15) return 'shineWhite';
  const h = 60 * (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) % 360;
  return HUES.reduce((a, q) => abs(q[0] - h) < abs(a[0] - h) ? q : a)[1];
}
const LIGHTS = { redlight: ['shineRed', 'red'], orangelight: ['shineOrange', 'orange'], amberlight: ['amber', 'yellow'], greenlight: ['shineGreen', 'lime'], bluelight: ['shineBlue', 'sky'], whitelight: ['shineWhite', 'white'] };
const inks = (m, lit) => ({ ...Object.fromEntries(Object.entries(LIGHTS).map(([k, q]) => [k, m.block(q[lit ? 0 : 1])])), glow: !lit || m.line.light >= 14 ? m.line : m.block(shineFor(m.line.color)), ...Object.fromEntries(PAINTS.map(k => [k, m.block(k)])), body: m.body, ink: m.ink, line: m.line, lamp: lit ? m.lamp : m.line, glass: m.block(lit ? 'pane' : 'glass'), /* (a wide sheet of water: glass with no edge, or paint) */ still: m.block(lit ? 'pane' : 'sky'), dark: m.block('black'), pale: m.block('white'), gold: m.block('gold'), iron: m.block('iron'), accent: m.tints[0], bar: m.tints[1] });

export function planStanding({ model, cfg, palette, P, Y, roleBlock, heightOf, lit, v, p, is, add, has, inside, rim, screens, hasCore, pieceOf }) {
  const { W, L } = model, T = P.T, sid = (x, z) => T(x, z) === FLOOR ? P.SID(x, z) : -1, wide = at => at === 'hub' || at === 'rooms';
  const rooms = P.spaces.map((sp, r) => ({ r, sp })).filter(({ sp }) => sp && sp.box && sp.kind !== 'corridor' && !sp.bridge);
  // the core; in a layout without one (a city, a castle), the largest room of the ground floor
  const largest = hasCore || Y !== model.storeys[0].y ? null : rooms.reduce((a, q) => !a || (q.sp.area | 0) > (a.sp.area | 0) ? q : a, null), core = sp => sp.kind === 'hub' || sp === largest?.sp;
  const taken = new Set(), col = (x, z) => x + W * z;
  const free = (r, x, z, y0, y1) => { if (sid(x, z) !== r || taken.has(col(x, z))) return false; for (let y = y0; y <= y1; y++) if (!inside(x, y, z) || v(x, y, z) || has(x, y, z)) return false; return true; };
  const ground = (x, z) => { const q = p(x, Y, z); return whole(q && { ...q, glow: false, light: 0 }); };
  const doorBy = (x, z, n) => { for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (T(x + a, z + b) === DOOR) return true; return false; };
  const put = (grp, what, x, y, z, key, at, r, more) => {
    if (!inBlock(key, at)) return;
    const mat = [palette.pillar, palette.frame, palette.base].find(dull) || palette.detail.black, ink = [rim(r), palette.frame, palette.pillar, palette.detail.white].find(q => dull(q) && !is(q, mat)) || palette.detail.white;
    const accent = [roleBlock('accent', r), palette.accent].find(dull) || palette.detail.white, bar = roleBlock('bar', r) || accent;
    add(x, y, z, grp, what, `${key}|${lit}`, m => { const k = inks(m, lit); return { at: (a, b, c) => k[at(a, b, c)] || null }; }, { air: true, mat, ink, tints: [accent, bar], line: bar, ...more });
  };

  // Steps on foot from the ways in (upstairs, from the core or the corridors) to every spot of the floor
  const steps = () => {
    const far = new Int32Array(W * L).fill(-1), T4 = SIDES.map(q => [q[1], q[2]]), walk = (x, z) => x >= 0 && z >= 0 && x < W && z < L && T(x, z) !== WALL && T(x, z) !== OUT;
    let todo = [];
    const from = f => { if (!todo.length) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (walk(x, z) && f(x, z)) { far[col(x, z)] = 0; todo.push([x, z]); } };
    if (Y === model.storeys[0].y) from((x, z) => T(x, z) === DOOR && T4.some(([a, b]) => T(x + a, z + b) === OUT));
    from((x, z) => P.spaces[sid(x, z)]?.kind === 'hub'); from((x, z) => P.spaces[sid(x, z)]?.kind === 'corridor');
    for (let n = 1; todo.length; n++) { const next = []; for (const [x, z] of todo) for (const [a, b] of T4) if (walk(x + a, z + b) && far[col(x + a, z + b)] < 0) { far[col(x + a, z + b)] = n; next.push([x + a, z + b]); } todo = next; }
    return far;
  };
  // Which way a piece in room r looks: at its main doorway, the one you come to first from outside. Of those alike, a way out, then the widest, then the
  // one nearest the middle of the plot, so mirrored rooms look mirrored ways.
  let far = null;
  const looks = (r, sp) => {
    far ||= steps();
    const doors = [];
    for (const [s, dx, dz] of SIDES) { const N = dx ? L : W, M = dx ? W : L; for (let c = 0; c < M; c++) for (let u = 0; u < N; u++) {
      const at = i => dx ? [c, i] : [i, c], open = i => i < N && T(...at(i)) === DOOR && sid(at(i)[0] - dx, at(i)[1] - dz) === r;
      if (!open(u)) continue;
      let e = u; while (open(e + 1)) e++;
      const cells = Array.from({ length: e - u + 1 }, (_, i) => at(u + i)), mid = [0, 1].map(j => cells[0][j] + cells[cells.length - 1][j]), way = cells.map(q => far[col(...q)]).filter(q => q >= 0);
      doors.push({ s, rank: [way.length ? min(...way) : 1e6, cells.some(([x, z]) => T(x + dx, z + dz) === OUT) ? 0 : 1, -cells.length, hypot(mid[0] - W + 1, mid[1] - L + 1)] });
      u = e;
    } }
    const best = doors.reduce((a, q) => { const d = a && q.rank.map((n, i) => n - a.rank[i]).find(n => abs(n) > 1e-6); return !a || d < 0 ? q : a; }, null);
    if (best) return best.s;
    const a = W - 1 - sp.box.x0 - sp.box.x1, b = L - 1 - sp.box.z0 - sp.box.z1;
    return abs(a) > abs(b) ? a > 0 ? 'E' : 'W' : b < 0 ? 'N' : 'S';
  };
  // (a room's number among those with a piece, the same for rooms that mirror each other: neighbours get other pieces, turned other ways)
  const off = sp => [abs(sp.box.z0 + sp.box.z1 - L + 1), abs(sp.box.x0 + sp.box.x1 - W + 1)], places = [...new Set(rooms.map(({ sp }) => off(sp)).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(String))], numberOf = sp => places.indexOf(String(off(sp))) + 3 * model.storeys.findIndex(q => q.y === Y);

  // ---- a centrepiece in the middle of the room, with a clear way round it
  // (a room's own choice comes before the building's)
  for (const { r, sp } of rooms) {
    const own = pieceOf(r) || '', choice = own || (cfg.centerpieceAt === 'rooms' || core(sp) ? cfg.centerpiece : 'off');
    if (own === 'none' || !choice || choice === 'off') continue;
    const { x0, z0, x1, z1 } = sp.box, w = x1 - x0 + 1, l = z1 - z0 + 1, high = heightOf(sp) - 1;
    const cx = x0 + x1 - W + 1, cz = z0 + z1 - L + 1, n0 = numberOf(sp), name = pieceFor(choice, { theme: cfg.preset || '', style: cfg.style, name: sp.name, n: n0 });
    if (!name) continue;
    for (let n = min(5, floor((min(w, l) - 3) / 2)); n > 1; n--) {
      const a = n + (n + w) % 2, b = n + (n + l) % 2, k = min(n / 3, high / 4), X = x0 + (w - a) / 2, Z = z0 + (l - b) / 2, rows = Math.ceil(4 * k - 1e-9);
      if (k < 0.6) break;
      let ok = true;
      for (let i = -1; i <= b && ok; i++) for (let c = -1; c <= a && ok; c++) { const edge = i < 0 || c < 0 || i === b || c === a; ok = free(r, X + c, Z + i, Y + 1, Y + (edge ? 2 : rows)) && (edge || ground(X + c, Z + i)); }
      if (!ok) continue;
      // (on a mirrored plan its mirror image stands in the mirrored room: hand)
      const s = looks(r, sp), hand = name === 'emblem' ? 1 : (cx > 2 ? -1 : 1) * (cz > 2 ? -1 : 1), turn = LOOKS[name] ? n0 * (LOOKS[name] > 7 ? 7 : 1) % LOOKS[name] : 0;
      for (let i = 0; i < b; i++) for (let c = 0; c < a; c++) {
        taken.add(col(X + c, Z + i));
        for (let y = 0; y < rows; y++) put('pieces', 'Centrepiece', X + c, Y + 1 + y, Z + i, `piece|${name}|${a}|${b}|${k.toFixed(3)}|${c}|${i}|${y}|${s}|${hand}|${turn}`,
          (e, f, g) => { const x = (16 * c + e + 0.5 - 8 * a) / k, z = (16 * i + g + 0.5 - 8 * b) / k, [u, d] = s === 'S' ? [x, z] : s === 'N' ? [-x, -z] : s === 'E' ? [-z, x] : [z, -x]; return figureAt(name, hand * u, (16 * y + f + 0.5) / k, d, turn); }, r);
      }
      break;
    }
  }

  // ---- desks: under the room's screen, or on its longest free wall with displays of their own
  if (wide(cfg.desks)) for (const { r, sp } of rooms) {
    if (cfg.desks === 'hub' && !core(sp)) continue;
    const under = screens.get(r) || [], tries = [];
    const fits = (s, cells, own) => { const [, dx, dz] = SIDES.find(q => q[0] === s); return cells.every(([x, z]) => T(x, z) === WALL && free(r, x + dx, z + dz, Y + 1, Y + (own ? 3 : 2)) && ground(x + dx, z + dz) && !doorBy(x + dx, z + dz, 2) && free(r, x + 2 * dx, z + 2 * dz, Y + 1, Y + 2) && free(r, x + 3 * dx, z + 3 * dz, Y + 1, Y + 2)); };
    for (const { s, cells } of under) for (const n of [3, 2]) { const a = (cells.length - n) / 2; if (a >= 0 && a === floor(a) && fits(s, cells.slice(a, a + n), false)) { tries.push({ s, cells: cells.slice(a, a + n), own: false, rank: 100 }); break; } }
    if (!tries.length) for (const [s, dx, dz] of SIDES) {
      const { x0, z0, x1, z1 } = sp.box, line = dx ? Array.from({ length: z1 - z0 + 1 }, (_, i) => [dx > 0 ? x0 - 1 : x1 + 1, z0 + i]) : Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, dz > 0 ? z0 - 1 : z1 + 1]);
      const list = s === 'S' || s === 'W' ? line : line.reverse(), N = list.length;
      for (const n of [3, 2]) for (let a = 0; a + n <= N; a++) if (fits(s, list.slice(a, a + n), true)) {
        const mid = list[a].map((q, j) => q + list[a + n - 1][j]);
        // (the widest, near the middle of its wall, on the longest wall, and then the side farthest out)
        tries.push({ s, cells: list.slice(a, a + n), own: true, rank: 10 * n + N * 0.2 - abs(2 * a + n - N) * 0.5 + (abs(mid[0] - W + 1) + abs(mid[1] - L + 1)) * 0.001 });
      }
    }
    const best = max(...tries.map(q => q.rank)), put1 = tries.filter(q => q.rank > best - 1e-6);
    for (const { s, cells, own } of put1) {
      const [, dx, dz] = SIDES.find(q => q[0] === s), n = cells.length;
      if (!fits(s, cells, own)) continue;
      cells.forEach(([x, z], c) => {
        taken.add(col(x + dx, z + dz));
        for (let y = 0; y < (own ? 2 : 1); y++) put('desks', 'Desk', x + dx, Y + 1 + y, z + dz, `desk|${s}|${n}|${own}|${c}|${y}`,
          (e, f, g) => desk(16 * c + (s === 'S' ? e : s === 'N' ? 15 - e : s === 'E' ? 15 - g : g), 16 * y + f, s === 'S' ? g : s === 'N' ? 15 - g : s === 'E' ? e : 15 - e, n, own), r);
      });
    }
  }

  // ---- banners, hung over the ends of a room, and chains in its corners: always three blocks clear of the floor
  const roofed = (x, y, z) => whole(p(x, y + 1, z)) && !has(x, y + 1, z);
  if (wide(cfg.banners)) for (const { r, sp } of rooms) {
    if (cfg.banners === 'hub' && !core(sp)) continue;
    const { x0, z0, x1, z1 } = sp.box, w = x1 - x0 + 1, l = z1 - z0 + 1, top = Y + heightOf(sp), h = min(5, floor((top - Y) * 0.5), top - Y - 3), alongX = w >= l, [N, M] = alongX ? [w, l] : [l, w];
    if (h < 2 || N < 9 || M < 6) continue;
    const inset = max(2, Math.round(N / 5)), across = M >= 12 ? [Math.round(M / 4) - 1, M - Math.round(M / 4) - 1] : M % 2 ? [] : [M / 2 - 1], emblem = (sp.area | 0) % 3;
    for (const a of [inset, N - 1 - inset]) for (const b of across) {
      const cells = [0, 1].map(i => alongX ? [x0 + a, z0 + b + i] : [x0 + b + i, z0 + a]);
      if (!cells.every(([x, z]) => sid(x, z) === r && !taken.has(col(x, z)) && roofed(x, top, z) && Array.from({ length: h }, (_, y) => !v(x, top - y, z) && !has(x, top - y, z)).every(Boolean))) continue;
      cells.forEach(([x, z], c) => { for (let y = 0; y < h; y++) put('banners', 'Banner', x, top - y, z, `banner|${alongX}|${c}|${y}|${h}|${emblem}`, (e, f, g) => banner(16 * c + (alongX ? g : e), 16 * y + 15 - f, alongX ? e : g, h, emblem), r); });
    }
  }
  if (cfg.chains) for (const { r, sp } of rooms) {
    const { x0, z0, x1, z1 } = sp.box, top = Y + heightOf(sp), h = min(5, floor((top - Y) * 0.4) + 1, top - Y - 3);
    if (h < 1 || x1 - x0 < 6 || z1 - z0 < 6) continue;
    // two lengths by each corner, the longer one nearer to it
    for (const cx of [0, 1]) for (const cz of [0, 1]) for (const [a, b, len] of [[1, 1, 16 * h - 4], [2, 1, 16 * h - 12], [1, 2, 16 * h - 12]]) {
      const x = cx ? x1 - a : x0 + a, z = cz ? z1 - b : z0 + b;
      if (len < 10 || sid(x, z) !== r || taken.has(col(x, z)) || !roofed(x, top, z)) continue;
      let ok = true; for (let y = 0; y < h; y++) ok = ok && !v(x, top - y, z) && !has(x, top - y, z);
      if (ok) for (let y = 0; y < h; y++) put('chains', 'Chain', x, top - y, z, `chain|${y}|${len}`, (e, f, g) => chain(e, 16 * y + 15 - f, g, len), r);
    }
  }
}

// Worn stone: chips out of a few of the walls' plain blocks, inside and out, the same on both halves of a mirrored plan
export function planWear({ model, cfg, palette, plans, v, p, is, solid, add, has, inside }) {
  const every = { some: 14, many: 6 }[cfg.wear];
  if (!every) return;
  const { W, L, H, vox, storeys } = model, parts = ['wall', 'base', 'pillar', 'skirting', 'support'].map(k => palette[k]).filter(dull);
  for (let i = 0; i < vox.length; i++) {
    if (!vox[i]) continue;
    const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0, fx = min(x, W - 1 - x), fz = min(z, L - 1 - z);
    let h = Math.imul(fx + 1, 73856093) ^ Math.imul(fz + 1, 19349663) ^ Math.imul(y + 1, 83492791); h = Math.imul(h ^ h >>> 15, 2246822519); h = (h ^ h >>> 13) >>> 0;
    if (h % every || y >= H - 1 || has(x, y, z) || !solid(x, y, z) || !parts.some(q => is(q, p(x, y, z)))) continue;
    const k = storeys.reduce((n, st, j) => st.y < y ? j : n, 0);
    if (plans[k].T(x, z) !== WALL) continue;
    const sides = SIDES.filter(([, dx, dz]) => !inside(x + dx, y, z + dz) || !v(x + dx, y, z + dz)).map(([s]) => s);
    if (!sides.length) continue;
    const n = (h >>> 8) % CHIPS.length, flip = [2 * x >= W, 2 * z >= L];
    add(x, y, z, 'wear', 'worn edges', `${sides}|${n}|${flip}`, m => ({ at: worn(sides, n, flip, m) }), { outside: sides.length > 0 && [1, -1].some(a => plans[k].T(x + a, z) === 0 || plans[k].T(x, z + a) === 0) });
  }
}
