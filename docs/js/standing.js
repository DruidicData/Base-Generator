// What stands or hangs in a room, in LittleTiles detail (DETAIL-PLAN.md, section 20): centrepieces, desks, banners and chains,
// and worn stone. carving.js calls planStanding for each floor, last of all, so nothing here covers another detail.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { CHAIRS, BEDS, chairFor, bedFor, whole1, wholeOf } from './works.js';
import { FLOOR, WALL, DOOR, OUT, STYLES } from './layout.js';
import { SIDES, depth, whole, wholeOrLamp, dull, flatOf, inksFrom, inksOf } from './detail.js';
import { signAt, SIGN_COUNT } from './hud.js';
import { figureAt, LOOKS, pieceFor } from './pieces.js';
import { ownPiece, standing, across } from './ownpieces.js';
import { desk, deskFor, deskWork } from './desks.js';
import { banner, chain, signsFor } from './hangings.js';
import { FURNITURE, furnitureFor, furnishedAs } from './furniture.js';

const { abs, hypot, max, min, floor } = Math;

// ---------------------------------------------------------------- worn stone
// The chips out of one face: [from, up, wide, high, deep], as if small bricks had lost their corners and edges
const CHIPS = [
  [[0, 0, 7, 4, 3], [7, 0, 4, 2, 2], [0, 4, 4, 3, 2], [11, 13, 5, 3, 2]],
  [[8, 12, 8, 4, 3], [4, 14, 4, 2, 2], [12, 8, 4, 4, 2], [0, 3, 4, 2, 2]],
  [[2, 5, 8, 3, 2], [5, 8, 8, 3, 2], [4, 6, 5, 4, 3], [12, 0, 4, 4, 2]],
  [[0, 9, 4, 7, 2], [0, 12, 8, 4, 3], [9, 3, 7, 2, 2], [12, 5, 4, 3, 2]],
  [[11, 4, 5, 7, 2], [13, 5, 3, 4, 3], [2, 0, 8, 2, 2], [4, 2, 4, 2, 2]],
];
// (moss: a green crust at the bottom of some of the chips)
const worn = (sides, n, flip, m, moss) => (x, y, z) => {
  if (moss) for (const s of sides) {
    const d = depth(s, x, z), ew = s === 'E' || s === 'W', c = ew ? z : x, u = flip[ew ? 1 : 0] ? 15 - c : c;
    const chip = CHIPS[(n + (ew ? 1 : 0)) % CHIPS.length].find(([a, b, w, h, deep]) => d === deep - 1 && u >= a && u < a + w && y >= b && y < b + h);
    if (chip && y < chip[1] + 2 + (u * 7 + n) % 3) return m.block(['moss', 'moss', 'lime', 'green'][(u * 5 + y * 3 + n) % 4]);
  }
  for (const s of sides) {
    const d = depth(s, x, z), ew = s === 'E' || s === 'W', c = ew ? z : x, u = flip[ew ? 1 : 0] ? 15 - c : c;
    if (CHIPS[(n + (ew ? 1 : 0)) % CHIPS.length].some(([a, b, w, h, deep]) => d < deep && u >= a && u < a + w && y >= b && y < b + h)) return null;
  }
  return m.body;
};

// ---------------------------------------------------------------- where they go
const filled = new Map();                                    // is there anything of this piece in this block?
export const inBlock = (key, at) => {
  if (!filled.has(key)) { if (filled.size > 20000) filled.clear(); let any = false; for (let i = 0; i < 4096 && !any; i++) any = !!at(i & 15, i >> 8, (i >> 4) & 15); filled.set(key, any); }
  return filled.get(key);
};
const PAINTS = ['red', 'orange', 'yellow', 'lime', 'green', 'moss', 'sky', 'blue', 'purple', 'brown', 'gray', 'ash', 'copper', 'wood', 'sand', 'water', 'pink', 'rose', 'lilac', 'mauve', 'plum'];
// The light nearest a colour by hue, and what stands in for each when the base has no lights of its own
const HUES = [[7, 'shineRed'], [31, 'shineOrange'], [47, 'amber'], [106, 'shineGreen'], [163, 'shineTeal'], [205, 'shineBlue'], [251, 'shineIndigo'], [297, 'shinePurple'], [367, 'shineRed']];
export function shineFor(color) {
  const [r, g, b] = [0, 2, 4].map(i => parseInt((color || 'ffffff').slice(i, i + 2), 16)), hi = max(r, g, b), d = hi - min(r, g, b);
  if (d < hi * 0.15) return 'shineWhite';
  const h = 60 * (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) % 360;
  return HUES.reduce((a, q) => abs(q[0] - h) < abs(a[0] - h) ? q : a)[1];
}
const LIGHTS = { redlight: ['shineRed', 'red'], orangelight: ['shineOrange', 'orange'], amberlight: ['amber', 'yellow'], greenlight: ['shineGreen', 'lime'], bluelight: ['shineBlue', 'sky'], purplelight: ['shinePurple', 'purple'], whitelight: ['shineWhite', 'white'] };
export const inks = (m, lit) => ({ ...Object.fromEntries(Object.entries(LIGHTS).map(([k, q]) => [k, m.block(q[lit ? 0 : 1])])), glow: !lit || m.line.light >= 14 ? m.line : m.block(inksFrom('', shineFor(m.line.color))), ...Object.fromEntries(PAINTS.map(k => [k, m.block(k)])), body: m.body, ink: m.ink, line: m.line, lamp: lit ? m.lamp : m.line, glass: m.block(lit ? 'pane' : 'glass'), /* (a wide sheet of water: glass with no edge, or paint) */ still: m.block(lit ? 'pane' : 'sky'), dark: m.block('black'), pale: m.block('white'), gold: m.block('gold'), iron: m.block('iron'), accent: m.tints[0], bar: m.tints[1] });

// what a piece is painted with: its inks (a piece of your own brings its own blocks: '@...')
export const painted = (m, lit, at) => { const k = inks(m, lit); return { at: (a, b, c) => { const q = at(a, b, c); return q ? k[q] ||= q[0] === '@' ? m.block(q) : null : null; } }; };
// The same for a great sculpture, in plain colours (flatOf): what shines is lit by one spot of the real lamp in each block,
// inside the figure if it can be (`deep`), else the spot nearest the middle of the block, where a lamp's texture is plain too
const PLAIN = new Set(['body', 'ink', 'line', 'glow', 'lamp', 'gold', 'iron', 'accent', 'bar', ...Object.keys(LIGHTS)]);
const inBody = at => (x, y, z) => min(x, y, z) > 1 && max(x, y, z) < 14 && [[2, 0, 0], [-2, 0, 0], [0, 2, 0], [0, -2, 0], [0, 0, 2], [0, 0, -2]].every(([a, b, c]) => at(x + a, y + b, z + c));
// (only: the inks that lose their texture)
export const SHINING = new Set(['glow', 'lamp', 'line', 'bar', ...Object.keys(LIGHTS)]);
export const paintedPlain = (m, lit, at, deep, only = PLAIN) => {
  const own = painted(m, lit, at), k = inks(m, lit), flat = new Map(), plain = q => { if (!flat.has(q)) flat.set(q, only.has(q) && k[q].dye == null ? flatOf(k[q]) : null); return flat.get(q); };
  let best = null, far = 1e9;
  if (lit) for (let y = 1; y < 16; y += 2) for (let z = 1; z < 16; z += 2) for (let x = 1; x < 16; x += 2) {
    const q = at(x, y, z); if (!q || !PLAIN.has(q) || !(k[q].light > 0)) continue;
    const d = max(abs(x - 8), abs(y - 8), abs(z - 8)) + (deep(x, y, z) ? 0 : 100);
    if (d < far) { far = d; best = [x >> 1, y >> 1, z >> 1]; }
  }
  const all = (x, y, z) => { const q = at(x, y, z); return !q ? null : best && x >> 1 === best[0] && y >> 1 === best[1] && z >> 1 === best[2] ? own.at(x, y, z) : plain(q) || own.at(x, y, z); };
  if (at.half) all.half = true;
  return { at: all };
};

// The floor to keep clear for stairs: 3 blocks before the lowest step of a flight and 3 past its highest, and 2 to each side of that, and 2 round a ladder.
// steps: the stair blocks of the flights; notes: a spiral's ways in and out, which are at its side. Gives (x, z, y) => whether that spot of the floor at height y is one
export function stairWays({ W, L, vox, pal }, steps, notes = []) {
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], keep = new Set(), key = (x, y, z) => x + W * (z + L * y);
  const clear = (x, y, z, dx, dz) => { for (let n = 1; n <= 3; n++) for (let a = -2; a <= 2; a++) { const i = x + n * dx + a * dz, j = z + n * dz + a * dx; if (i >= 0 && j >= 0 && i < W && j < L) keep.add(key(i, y, j)); } };
  for (const i of steps) {
    const q = pal[vox[i]], x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0; if (!q) continue;
    // (a step on the floor is a flight's foot; one level with it, its head. Steps in other blocks have no side they face)
    for (const [dx, dz] of /stairs/i.test(q.id) ? [D4[q.meta & 3]] : D4) { clear(x, y - 1, z, -dx, -dz); clear(x, y, z, dx, dz); }
  }
  for (const n of notes) if (n.kind === 'stairs') for (const [x, y, z, dx, dz] of n.ways || []) { clear(x - dx, y, z - dz, dx, dz); clear(x, y, z, dx, dz); }
  const rungs = new Set(pal.flatMap((q, n) => q?.id === 'minecraft:ladder' ? [n] : []));
  if (rungs.size) vox.forEach((n, i) => { if (!rungs.has(n)) return; const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (x + a >= 0 && z + b >= 0 && x + a < W && z + b < L) { keep.add(key(x + a, y, z + b)); keep.add(key(x + a, y - 1, z + b)); } });
  return (x, z, y) => keep.has(key(x, y, z));
}

// rooms people sleep in, by their names
export const SLEEPS = name => /bed|sleep|dorm|barrack|quarters|cabin|crew|bunk|guest/i.test(name || '') && !/headquarter|bedrock/i.test(name);
export function planStanding({ model, cfg, palette, P, Y, roleBlock, heightOf, lit, v, p, is, add, has, inside, rim, screens, hasCore, pieceOf, grpAt, stairWay, sleeps, fits }) {
  const { W, L } = model, T = P.T, sid = (x, z) => T(x, z) === FLOOR ? P.SID(x, z) : -1, wide = at => at === 'hub' || at === 'rooms';
  const rooms = P.spaces.map((sp, r) => ({ r, sp })).filter(({ sp }) => sp && sp.box && sp.kind !== 'corridor' && !sp.bridge);
  // the core; in a layout without one (a city, a castle), the largest room of the ground floor
  const largest = hasCore || Y !== model.storeys[0].y ? null : rooms.reduce((a, q) => !a || (q.sp.area | 0) > (a.sp.area | 0) ? q : a, null), core = sp => sp.lobby || sp.kind === 'hub' && !sp.highBay || sp === largest?.sp;       // (a factory's is its lobby: machines stand in the hall)
  const taken = new Set(), col = (x, z) => x + W * z;
  const free = (r, x, z, y0, y1) => { if (sid(x, z) !== r || taken.has(col(x, z))) return false; for (let y = y0; y <= y1; y++) if (!inside(x, y, z) || v(x, y, z) || has(x, y, z)) return false; return true; };
  const ground = (x, z) => { const q = p(x, Y, z); return !!q && q.shape == null && !q.detail && (wholeOrLamp(q) || !((q.flags | 0) & 5)); };   // (any full block bears a piece, a floor of planks with a tile entity too)
  const doorBy = (x, z, n) => { for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (T(x + a, z + b) === DOOR) return true; return false; };
  // (work: makes it a piece that works, see works.js)
  const [asTheme, asStyle] = furnishedAs(cfg), own = inksOf(asTheme) === inksOf(cfg.preset) ? null : inksOf(asTheme);        // (furniture of another look keeps that look's colours)
  const put = (grp, what, x, y, z, key, at, r, more, work) => {
    if (!inBlock(key, at)) return;
    const other = own !== null && ['furniture', 'desks', 'seats', 'sleep'].includes(grp);
    const mat = [palette.pillar, palette.frame, palette.base].find(dull) || palette.detail.black, ink = [rim(r), palette.frame, palette.pillar, palette.detail.white].find(q => dull(q) && !is(q, mat)) || palette.detail.white;
    const accent = [roleBlock('accent', r), palette.accent].find(dull) || palette.detail.white, bar = roleBlock('bar', r) || accent;
    add(x, y, z, grp, what, `${key}|${lit}${work ? '|works' : ''}${other ? `|${own}` : ''}`, m0 => { const m = other ? { ...m0, block: k => m0.block(inksFrom(own, k)) } : m0; return work ? work(inks(m, lit)) : grp === 'pieces' ? paintedPlain(m, lit, at, inBody(at)) : painted(m, lit, at); }, { air: true, mat, ink, tints: [accent, bar], line: bar, ...more });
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
    const cx = x0 + x1 - W + 1, cz = z0 + z1 - L + 1, n0 = numberOf(sp), name = pieceFor(choice, { theme: cfg.preset || '', style: cfg.style, name: sp.name, n: n0, own: cfg.ownPieces }), mine = ownPiece(cfg, name);
    if (!name) continue;
    // one of your own stands as large as it was built, where there is room
    if (mine) {
      const s = looks(r, sp), hand = (cx > 2 ? -1 : 1) * (cz > 2 ? -1 : 1), [e, f] = across(mine, s), a = e + (e + w) % 2, b = f + (f + l) % 2, X = x0 + (w - a) / 2, Z = z0 + (l - b) / 2, rows = mine.h;
      let ok = min(w - a, l - b) >= 2 && rows <= high;
      for (let i = -1; i <= b && ok; i++) for (let c = -1; c <= a && ok; c++) { const edge = i < 0 || c < 0 || i === b || c === a; ok = free(r, X + c, Z + i, Y + 1, Y + (edge ? 2 : rows)) && (edge || ground(X + c, Z + i) && !stairWay(X + c, Z + i, Y)); }
      fits?.(mine, ok);
      if (!ok) continue;
      const at = standing(mine, a, b, s, hand);
      for (let i = 0; i < b; i++) for (let c = 0; c < a; c++) { taken.add(col(X + c, Z + i)); for (let y = 0; y < rows; y++) put('pieces', 'Centrepiece', X + c, Y + 1 + y, Z + i, `piece|${name}|${a}|${b}|${c}|${i}|${y}|${s}|${hand}`, (e, f, g) => at(16 * c + e, 16 * y + f, 16 * i + g), r); }
      continue;
    }
    for (let n = min(5, floor((min(w, l) - 3) / 2)); n > 1; n--) {
      const a = n + (n + w) % 2, b = n + (n + l) % 2, k = min(n / 3, high / 4), X = x0 + (w - a) / 2, Z = z0 + (l - b) / 2, rows = Math.ceil(4 * k - 1e-9);
      if (k < 0.6) break;
      let ok = true;
      for (let i = -1; i <= b && ok; i++) for (let c = -1; c <= a && ok; c++) { const edge = i < 0 || c < 0 || i === b || c === a; ok = free(r, X + c, Z + i, Y + 1, Y + (edge ? 2 : rows)) && (edge || ground(X + c, Z + i) && !stairWay(X + c, Z + i, Y)); }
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

  // ---- desks: under the room's screen, or on its longest free wall. In about one room in three: first where people sit and work, by the room's
  // name, then the largest, and not in two next to each other (rooms that mirror each other both have one or neither)
  const suited = deskFor(asTheme, asStyle), works = /brick foundry|modern factory/i.test(asTheme || '') || !!STYLES[cfg.style]?.factory, runs = sp => works && /control room/i.test(sp.name || '');
  const seat = ({ r, sp }) => {
    const kind = runs(sp) ? 'control' : suited, modern = ['office', 'control'].includes(kind);   // (a factory is run from a control desk)
    const under = modern && screens.get(r) || [], tries = [];
    const fits = (s, cells, own) => { const [, dx, dz] = SIDES.find(q => q[0] === s); return cells.every(([x, z]) => T(x, z) === WALL && free(r, x + dx, z + dz, Y + 1, Y + (own ? 3 : 2)) && ground(x + dx, z + dz) && !doorBy(x + dx, z + dz, 2) && !stairWay(x + dx, z + dz, Y) && free(r, x + 2 * dx, z + 2 * dz, Y + 1, Y + 2) && free(r, x + 3 * dx, z + 3 * dz, Y + 1, Y + 2)); };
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
    const best = max(...tries.map(q => q.rank)), put1 = tries.filter(q => q.rank > best - 1e-6); let any = false;
    for (const { s, cells, own } of put1) {
      const [, dx, dz] = SIDES.find(q => q[0] === s), n = cells.length;
      if (!fits(s, cells, own)) continue;
      any = true;
      cells.forEach(([x, z], c) => {
        taken.add(col(x + dx, z + dz));
        for (let y = 0; y < (own ? 2 : 1); y++) put('desks', 'Desk', x + dx, Y + 1 + y, z + dz, `desk|${kind}|${s}|${n}|${own}|${c}|${y}`,
          (e, f, g) => desk(16 * c + (s === 'S' ? e : s === 'N' ? 15 - e : s === 'E' ? 15 - g : g), 16 * y + f, s === 'S' ? g : s === 'N' ? 15 - g : s === 'E' ? e : 15 - e, n, own, kind), r);
      });
      // a chair at it, in the middle: over two blocks at a desk 2 wide
      const seats = (n === 3 ? [cells[1]] : cells).map(([x, z]) => [x + 2 * dx, z + 2 * dz]), chair = chairFor(asTheme, asStyle);
      if (cfg.chairs && seats.every(([x, z]) => ground(x, z) && !doorBy(x, z, 1) && !stairWay(x, z, Y))) {
        const at = c => (e, f, g) => CHAIRS[chair]((n === 3 ? 0 : 16 * c - 8) + (s === 'S' ? e : s === 'N' ? 15 - e : s === 'E' ? 15 - g : g) + 0.5, f + 0.5, 15.5 - (s === 'S' ? g : s === 'N' ? 15 - g : s === 'E' ? e : 15 - e));
        const blocks = seats.map(([x, z], c) => ({ at: at(c), off: [x - seats[0][0], 0, z - seats[0][1]] }));
        seats.forEach(([x, z], c) => { taken.add(col(x, z)); put('seats', 'Chair', x, Y + 1, z, `chair|${chair}|${s}|${n}|${c}`, at(c), r, null, wholeOf('chair', blocks, c)); });
      }
    }
    return any;
  };
  if (cfg.desks === 'hub') rooms.filter(({ sp }) => core(sp) || runs(sp)).forEach(seat);
  if (cfg.desks === 'rooms') {
    const groups = new Map(); for (const q of rooms) { const n = numberOf(q.sp), k = `${n}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(q); }
    const beside = (a, b) => max(a.x0 - b.x1, b.x0 - a.x1) < 4 && max(a.z0 - b.z1, b.z0 - a.z1) < 4, sat = [];
    const list = [...groups.values()].map(g => ({ g, work: max(...g.map(q => deskWork(q.sp.name))), area: max(...g.map(q => q.sp.area | 0)), n: numberOf(g[0].sp) })).filter(q => q.work);
    let left = Math.ceil(groups.size / 4);
    for (const { g } of list.sort((a, b) => b.work - a.work || b.area - a.area || a.n - b.n)) {
      if (!left) break;
      if (sat.some(b => g.some(q => beside(q.sp.box, b)))) continue;
      const some = g.filter(seat); if (some.length) { left--; sat.push(...some.map(q => q.sp.box)); }
    }
  }

  // ---- beds, their heads in a corner: one in a bedroom, up to four where a crew sleeps, and in the smallest room of the ground floor where no room is named for it
  if (cfg.beds) {
    const bed = bedFor(asTheme, asStyle);
    const lay = ({ r, sp }) => {
      const { x0, z0, x1, z1 } = sp.box, w = x1 - x0 + 1, l = z1 - z0 + 1, goal = /dorm|barrack|crew|bunk/i.test(sp.name || '') ? 4 : 1, mine = [];
      for (let i = 0; i < goal; i++) {
        const tries = [];
        for (const [s, dx, dz] of SIDES) {
          const line = dx ? Array.from({ length: l }, (_, j) => [dx > 0 ? x0 - 1 : x1 + 1, z0 + j]) : Array.from({ length: w }, (_, j) => [x0 + j, dz > 0 ? z0 - 1 : z1 + 1]), list = s === 'S' || s === 'W' ? line : line.reverse(), N = list.length;
          for (let a = 0; a + 2 <= N; a++) {
            const cells = list.slice(a, a + 2), mx = cells[0][0] + cells[1][0], mz = cells[0][1] + cells[1][1], end = min(a, N - 2 - a);
            if (!cells.every(([x, z]) => T(x, z) === WALL && free(r, x + dx, z + dz, Y + 1, Y + 2) && ground(x + dx, z + dz) && !doorBy(x + dx, z + dz, 2) && !stairWay(x + dx, z + dz, Y) && free(r, x + 2 * dx, z + 2 * dz, Y + 1, Y + 2))) continue;
            if (mine.some(q => abs(q[0] - mx) + abs(q[1] - mz) < 8)) continue;
            tries.push({ s, dx, dz, cells, mx, mz, foot: a > N - 2 - a || a === N - 2 - a && mx > W - 1 !== mz > L - 1, rank: -2 * end + (abs(mx - W + 1) + abs(mz - L + 1)) * 0.03 + (dx ? 0.01 : 0) });
          }
        }
        const best = max(...tries.map(q => q.rank));
        for (const { s, dx, dz, cells, mx, mz, foot, rank } of tries) {
          if (rank < best - 1e-6 || mine.some(q => abs(q[0] - mx) + abs(q[1] - mz) < 8)) continue;
          mine.push([mx, mz]);
          const at = c => (e, f, g) => { const u = 16 * c + (s === 'S' ? e : s === 'N' ? 15 - e : s === 'E' ? 15 - g : g) + 0.5; return BEDS[bed](foot ? 32 - u : u, f + 0.5, (s === 'S' ? g : s === 'N' ? 15 - g : s === 'E' ? e : 15 - e) + 0.5); };
          const spots = cells.map(([x, z]) => [x + dx, z + dz]), blocks = spots.map(([x, z], c) => ({ at: at(c), off: [x - spots[0][0], 0, z - spots[0][1]] }));
          // (which way it lies, foot to head, as the game counts them: south, west, north, east)
          const meta = ({ S: 1, E: 0, N: 3, W: 2 }[s] + (foot ? 2 : 0)) % 4;
          spots.forEach(([x, z], c) => { taken.add(col(x, z)); put('sleep', 'Bed', x, Y + 1, z, `bed|${bed}|${s}|${foot}|${c}`, at(c), r, { meta, piece: `bed|${spots[0]}|${Y}` }, wholeOf('bed', blocks, c)); });
        }
      }
      return mine.length;
    };
    if (sleeps) rooms.filter(({ sp }) => SLEEPS(sp.name)).forEach(lay);
    // (and rooms that mirror each other both have one)
    else if (Y === model.storeys[0].y) {
      const list = rooms.filter(({ sp }) => !core(sp)).sort((a, b) => (a.sp.area | 0) - (b.sp.area | 0));
      for (const { sp } of list) { const n = numberOf(sp); if (list.filter(q => numberOf(q.sp) === n).map(lay).some(Boolean)) break; }
    }
  }

  // ---- furniture along the walls (furniture.js): one or two pieces in most rooms, or as many as fit with a gap between. It stands on plain wall, between
  // the light bars, clear of doors, stairs, signs, screens and windows, with two blocks free before it
  const most = { some: 1, many: 3 }[cfg.furniture];
  if (most) for (const { r, sp } of rooms) {
    const { x0, z0, x1, z1 } = sp.box, w = x1 - x0 + 1, l = z1 - z0 + 1, n0 = numberOf(sp), kit = furnitureFor(asTheme, asStyle, sp.name);
    if (min(w, l) < 5 || most < 2 && !core(sp) && n0 % 4 === 3) continue;
    const plain = (x, y, z) => whole(p(x, y, z)) && ['', 'keys', 'skirt'].includes(grpAt(x, y, z));
    const fits = (s, dx, dz, cells, h) => cells.every(([x, z]) => {
      if (T(x, z) !== WALL || !free(r, x + dx, z + dz, Y + 1, Y + h) || !ground(x + dx, z + dz) || doorBy(x + dx, z + dz, 2) || stairWay(x + dx, z + dz, Y)) return false;
      for (let y = 1; y <= h; y++) if (!plain(x, Y + y, z)) return false;
      return [2, 3].every(i => free(r, x + i * dx, z + i * dz, Y + 1, Y + 2));
    });
    const mine = [], quads = Math.max(1, Math.round((w + l) / 14)), goal = most < 2 ? min(2, quads) : 2 * quads;
    for (let i = 0; mine.length < goal && i < goal + kit.length; i++) {
      const name = kit[(n0 + i) % kit.length], [len, h, at] = FURNITURE[name], tries = [];
      if (h > heightOf(sp) - 1) continue;
      for (const [s, dx, dz] of SIDES) {
        const line = dx ? Array.from({ length: l }, (_, j) => [dx > 0 ? x0 - 1 : x1 + 1, z0 + j]) : Array.from({ length: w }, (_, j) => [x0 + j, dz > 0 ? z0 - 1 : z1 + 1]), list = s === 'S' || s === 'W' ? line : line.reverse(), N = list.length;
        for (let a = 0; a + len <= N; a++) {
          const cells = list.slice(a, a + len), mx = cells[0][0] + cells[len - 1][0], mz = cells[0][1] + cells[len - 1][1];
          if (!fits(s, dx, dz, cells, h) || mine.some(q => abs(q[0] - mx) + abs(q[1] - mz) < 2 * len + 6)) continue;
          // (the far walls first: away from the plot's middle, near the middle of the wall)
          tries.push({ s, cells, mx, mz, rank: N * 0.2 - abs(2 * a + len - N) * 0.4 + (abs(mx - W + 1) + abs(mz - L + 1)) * 0.03 - mine.filter(q => q[2] === s).length * 6 });
        }
      }
      const best = max(...tries.map(q => q.rank));
      for (const { s, cells, mx, mz, rank } of tries) {
        if (rank < best - 1e-6 || mine.some(q => abs(q[0] - mx) + abs(q[1] - mz) < 2 * len + 6)) continue;
        const [, dx, dz] = SIDES.find(q => q[0] === s), flip = mx > W - 1 !== mz > L - 1;       // (its mirror image in the other half of the plot)
        mine.push([mx, mz, s]);
        cells.forEach(([x, z], c) => {
          taken.add(col(x + dx, z + dz));
          for (let y = 0; y < h; y++) { const own = (e, f, g) => { const u = 16 * c + (s === 'S' ? e : s === 'N' ? 15 - e : s === 'E' ? 15 - g : g) + 0.5; return at(flip ? 16 * len - u : u, 16 * y + f + 0.5, (s === 'S' ? g : s === 'N' ? 15 - g : s === 'E' ? e : 15 - e) + 0.5); };
            put('furniture', 'Furniture', x + dx, Y + 1 + y, z + dz, `furniture|${name}|${s}|${c}|${y}|${flip}`, own, r, null, cfg.chairs && name === 'sofa' ? whole1('chair', own) : null); }
        });
      }
    }
  }

  // ---- banners, hung over the ends of a room, and chains in its corners: always three blocks clear of the floor
  const roofed = (x, y, z) => whole(p(x, y + 1, z)) && !has(x, y + 1, z);
  const signs = signsFor(cfg.preset, cfg.style), nth = (list, n) => list[n % list.length];   // (each room has the next of its theme's signs)
  if (wide(cfg.banners)) for (const { r, sp } of rooms) {
    if (cfg.banners === 'hub' && !core(sp)) continue;
    const { x0, z0, x1, z1 } = sp.box, w = x1 - x0 + 1, l = z1 - z0 + 1, top = Y + heightOf(sp), h = min(5, floor((top - Y) * 0.5), top - Y - 3), alongX = w >= l, [N, M] = alongX ? [w, l] : [l, w];
    if (h < 2 || N < 9 || M < 6) continue;
    const inset = max(2, Math.round(N / 5)), across = M >= 12 || M % 2 && M > 8 ? [Math.round(M / 4) - 1, M - Math.round(M / 4) - 1] : M % 2 ? [] : [M / 2 - 1], sign = nth(signs.banners, numberOf(sp)), cut = numberOf(sp) % 3;
    for (const a of [inset, N - 1 - inset]) for (const b of across) {
      const cells = [0, 1].map(i => alongX ? [x0 + a, z0 + b + i] : [x0 + b + i, z0 + a]);
      if (!cells.every(([x, z]) => sid(x, z) === r && !taken.has(col(x, z)) && roofed(x, top, z) && Array.from({ length: h }, (_, y) => !v(x, top - y, z) && !has(x, top - y, z)).every(Boolean))) continue;
      cells.forEach(([x, z], c) => { for (let y = 0; y < h; y++) put('banners', 'Banner', x, top - y, z, `banner|${alongX}|${c}|${y}|${h}|${sign}|${cut}`, (e, f, g) => banner(16 * c + (alongX ? g : e), 16 * y + 15 - f, alongX ? e : g, h, sign, cut), r); });
    }
  }
  if (cfg.chains) for (const { r, sp } of rooms) {
    const { x0, z0, x1, z1 } = sp.box, top = Y + heightOf(sp), h = min(5, floor((top - Y) * 0.4) + 1, top - Y - 3);
    if (h < 1 || x1 - x0 < 6 || z1 - z0 < 6) continue;
    // two lengths by each corner, the longer one nearer to it, with two of the theme's shapes at their ends
    const first = nth(signs.ends, numberOf(sp)), other = nth(signs.ends, numberOf(sp) + 1);
    for (const cx of [0, 1]) for (const cz of [0, 1]) for (const [a, b, len, end] of [[1, 1, 16 * h - 4, first], [2, 1, 16 * h - 12, other], [1, 2, 16 * h - 12, other]]) {
      const x = cx ? x1 - a : x0 + a, z = cz ? z1 - b : z0 + b;
      if (len < 10 || sid(x, z) !== r || taken.has(col(x, z)) || !roofed(x, top, z)) continue;
      let ok = true; for (let y = 0; y < h; y++) ok = ok && !v(x, top - y, z) && !has(x, top - y, z);
      if (ok) for (let y = 0; y < h; y++) put('chains', 'Chain', x, top - y, z, `chain|${y}|${len}|${end}`, (e, f, g) => chain(e, 16 * y + 15 - f, g, len, end), r);
    }
  }
}

// Worn stone: chips out of a few of the walls' plain blocks, inside and out, the same on both halves of a mirrored plan
export function planWear({ model, cfg, palette, plans, v, was, is, solid, add, has, inside }) {
  const every = { some: 14, many: 6 }[cfg.wear];
  if (!every) return;
  const { W, L, H, vox, storeys } = model, parts = ['wall', 'base', 'pillar', 'skirting', 'support'].map(k => palette[k]).filter(dull);
  for (let i = 0; i < vox.length; i++) {
    if (!vox[i]) continue;
    const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0, fx = min(x, W - 1 - x), fz = min(z, L - 1 - z);
    let h = Math.imul(fx + 1, 73856093) ^ Math.imul(fz + 1, 19349663) ^ Math.imul(y + 1, 83492791); h = Math.imul(h ^ h >>> 15, 2246822519); h = (h ^ h >>> 13) >>> 0;
    if (h % every || y >= H - 1 || has(x, y, z) || !solid(x, y, z) || !parts.some(q => is(q, was(x, y, z)))) continue;
    const k = storeys.reduce((n, st, j) => st.y < y ? j : n, 0);
    if (plans[k].T(x, z) !== WALL) continue;
    const mossy = !!cfg.moss && (h >>> 12) % 3 > 0;
    const sides = SIDES.filter(([, dx, dz]) => !inside(x + dx, y, z + dz) || !v(x + dx, y, z + dz)).map(([s]) => s);
    if (!sides.length) continue;
    const n = (h >>> 8) % CHIPS.length, flip = [2 * x >= W, 2 * z >= L];
    add(x, y, z, 'wear', 'worn edges', `${sides}|${n}|${flip}|${mossy}`, m => ({ at: worn(sides, n, flip, m, mossy) }), { outside: sides.length > 0 && [1, -1].some(a => plans[k].T(x + a, z) === 0 || plans[k].T(x, z + a) === 0) });
  }
}
