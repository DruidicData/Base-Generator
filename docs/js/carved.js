// Carved ArchitectureCraft pieces (DETAIL-PLAN.md, section 17): arches in doorways, round columns with a base and a
// capital, and a carved band along the top of the outside walls. Each pass looks at the finished build and changes
// single blocks: none reaches out of its own block space. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { WALL, DOOR } from './layout.js';
import { SHAPE, matrix } from './shapes.js';
import { whole, hung, hungOn } from './detail.js';

const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const CAPITALS = { doric: SHAPE.doricCapital, ionic: SHAPE.ionicCapital, corinthian: SHAPE.corinthianCapital };
export const BANDS = ['plain', 'frieze'];

// the turn that points a standing shape's +z side (its solid side) towards (dx, dz)
const turned = (shape, f) => { for (let turn = 0; turn < 4; turn++) if (f(matrix(0, turn))) return { shape, side: 0, turn, cut: 'carved' }; throw new Error(`no turn for shape ${shape}`); };
const facing = (shape, dx, dz) => turned(shape, m => m[0][2] === dx && m[2][2] === dz);
// a corner piece, whose arms run to -x and +z, with its arms along a and b
const joining = (shape, a, b) => turned(shape, m => { const p = [-m[0][0], -m[2][0]], q = [m[0][2], m[2][2]], is = (u, v) => u[0] === v[0] && u[1] === v[1]; return is(p, a) && is(q, b) || is(p, b) && is(q, a); });

const grid = model => {
  const { W, L, H, vox, pal } = model, inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < L;
  const idx = (x, y, z) => x + W * (z + L * y), v = (x, y, z) => inside(x, y, z) ? vox[idx(x, y, z)] : 0;
  return { idx, v, p: (x, y, z) => pal[v(x, y, z)], put: (x, y, z, r) => { vox[idx(x, y, z)] = r; } };
};
// a full block that can be cut: solid, not glowing, and nothing hanging on it
const cuttable = (g, x, y, z) => { const q = g.p(x, y, z); return whole(q) && !q.glow && !q.light && !D4.some(([dx, dz]) => hungOn(g.p(x + dx, y, z + dz), dx, dz)) && !hung(g.p(x, y + 1, z)); };

// Arches in the tops of doorways, in the block of the door frame. Every column of the opening keeps 2 blocks or more
// clear below: the wider arches, whose sides come down a block further, only go in doorways 4 or more high.
// Returns how many doorways got one.
export function arches(model, plans, frame, ref) {
  const { W, L } = model, g = grid(model);
  if (!frame || frame.glow || frame.light || !whole(frame)) return 0;
  let n = 0;
  model.storeys.forEach((st, k) => {
    const T = plans[k].T, wallish = (x, z) => T(x, z) === WALL || T(x, z) === DOOR, seen = new Set();
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (T(x, z) !== DOOR || seen.has(x + W * z)) continue;
      const [dx, dz] = wallish(x - 1, z) || wallish(x + 1, z) ? [1, 0] : [0, 1], at = i => [x + dx * i, z + dz * i];
      let w = 0;
      while (T(...at(w)) === DOOR) { const [a, b] = at(w); seen.add(a + W * b); w++; }
      const high = i => { const [a, b] = at(i); let h = 0; while (h < 40 && st.y + h + 1 < model.H && !g.v(a, st.y + h + 1, b)) h++; return h; };
      const h = high(0), y = st.y + h;
      if (g.p(x, y + 1, z)?.label === 'Tunnel') continue;                 // (a glazed tunnel's portal is round already)
      if (h < 3 || T(...at(-1)) !== WALL || T(...at(w)) !== WALL) continue;
      let ok = true;
      for (let i = -1; i <= w && ok; i++) {
        const [a, b] = at(i), full = c => { const q = g.p(a, c, b); return whole(q) || !!q?.detail; };
        ok = i < 0 || i === w ? full(y) && full(y - 1) : high(i) === h && full(y + 1);
      }
      if (!ok) continue;
      const cut = (i, dy, shape, s) => { const [a, b] = at(i); g.put(a, y + dy, b, ref(frame, facing(shape, dx * s, dz * s))); };
      const ends = f => { f(0, 1, -1); f(w - 1, -1, 1); };          // (each side: its first column, the way in, the way to its wall)
      if (w === 1) cut(0, 0, SHAPE.arch1, 1);
      else if (w === 2 || h < 4) ends((i, d, s) => cut(i, 0, SHAPE.arch2, s));
      else if (w === 3) { ends((i, d, s) => { cut(i, 0, SHAPE.arch3b, s); cut(i, -1, SHAPE.arch3a, s); }); cut(1, 0, SHAPE.arch3c, 1); }
      else ends((i, d, s) => { cut(i, 0, SHAPE.arch4b, s); cut(i, -1, SHAPE.arch4a, s); cut(i + d, 0, SHAPE.arch4c, s); });
      n++;
    }
  });
  return n;
}

// Round columns in place of the square pillars that stand free: a base at the foot, a capital under what they carry,
// and a round shaft between. same(p): whether a block is one the pillars are made of; band(p): whether it is a lamp
// band in one, which stays as it is. Returns how many columns were cut.
export function columns(model, capital, same, band, ref) {
  const { W, L, H } = model, g = grid(model);
  const free = (x, y, z) => D4.every(([dx, dz]) => !g.v(x + dx, y, z + dz));
  let n = 0;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) for (let y = 1; y < H - 1; y++) {
    const part = c => { const q = g.p(x, c, z); return !!q && (same(q) || band(q)) && free(x, c, z); };
    if (!part(y)) continue;
    const y0 = y;
    while (part(y + 1)) y++;
    // it stands on something and carries something, and is 3 or more high
    if (y - y0 < 2 || !whole(g.p(x, y0 - 1, z)) || !whole(g.p(x, y + 1, z)) || ![y0, y].every(c => same(g.p(x, c, z)))) continue;
    for (let c = y0; c <= y; c++) {
      const q = g.p(x, c, z);
      if (same(q) && cuttable(g, x, c, z)) g.put(x, c, z, ref(q, facing(c === y0 ? SHAPE.pillarBase : c === y ? capital : SHAPE.pillar, 0, 1)));
    }
    n++;
  }
  return n;
}

// The carved band: the top course of the outside walls, spots: [[x, y, z]]. 'plain' is an architrave; 'frieze'
// alternates triglyphs and panels, the same from both ends of a wall. A block keeps its full shape where the band
// can't run through it (over a cut corner, beside a slope, or where three walls meet). Returns the number of blocks cut.
export function carvedBand(model, spots, kind, ref) {
  const g = grid(model), set = new Set(spots.map(([x, y, z]) => g.idx(x, y, z)).filter(i => i < model.vox.length)), out = [];
  const on = (x, y, z) => x >= 0 && z >= 0 && x < model.W && z < model.L && set.has(g.idx(x, y, z));
  for (const [x, y, z] of spots) {
    if (!cuttable(g, x, y, z) || !whole(g.p(x, y - 1, z))) continue;
    // (nor beside a slope, such as the eaves of a tower's roof, whose end a full block hides)
    if ([...D4, [0, 0]].some(([dx, dz]) => g.p(x + dx, dx || dz ? y : y + 1, z + dz)?.shape != null)) continue;
    const arms = D4.filter(([dx, dz]) => on(x + dx, y, z + dz));
    if (arms.length === 1 || arms.length === 2 && arms[0][0] === -arms[1][0] && arms[0][1] === -arms[1][1]) {
      const [dx, dz] = arms[0], ew = dx !== 0, run = s => { let n = 0; while (on(x + (ew ? s * (n + 1) : 0), y, z + (ew ? 0 : s * (n + 1)))) n++; return n; };
      const third = Math.abs(run(1) - run(-1)) >> 1 & 1;
      out.push([x, y, z, facing(kind === 'plain' ? SHAPE.architrave : third ? SHAPE.metope : SHAPE.triglyph, ew ? 0 : 1, ew ? 1 : 0)]);
    } else if (arms.length === 2) out.push([x, y, z, joining(kind === 'plain' ? SHAPE.architraveCorner : SHAPE.triglyphCorner, arms[0], arms[1])]);
  }
  for (const [x, y, z, sh] of out) g.put(x, y, z, ref(g.p(x, y, z), sh));
  return out.length;
}
