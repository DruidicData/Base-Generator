// ArchitectureCraft shaped blocks: ids, orientation and geometry.
//
// A shape is stored as a tile entity {Shape, BaseName, BaseData, side, turn}. ArchitectureCraft turns
// the shape's local model by turnRotations[turn] (about Y) and then sideRotations[side]; both tables
// are copied from gcewing.architecture.compat.Matrix3. Rather than work out side and turn by hand for
// every case, orient() tries all 24 and keeps the one whose solid part matches what we want, tested
// on a grid of points in the block.

import { CATALOG } from './accatalog.js';       // (every shape there is; the ones below are those the planner places)

export const SHAPE = {
  roof: 0,            // Roof Tile: a 45° wedge
  roofOuter: 1,       // Roof Outer Corner (hip)
  roofInner: 2,       // Roof Inner Corner (valley)
  pillar: 15,         // Round Pillar
  bevelOuter: 18,     // Bevelled Outer Corner: a tetrahedron, where two edge slopes meet a cut corner
  bevelInner: 19,     // Bevelled Inner Corner: a cube with one corner cut off on the diagonal
  // carved pieces (carved.js), each drawn from its model file
  pillarBase: 20, doricCapital: 21, ionicCapital: 22, corinthianCapital: 23,
  triglyph: 24, triglyphCorner: 25, metope: 26, architrave: 27, architraveCorner: 28,
  // arches 1, 2, 3 and 4 blocks across: a and b stand at the sides (a the lower), c is the crown
  arch1: 61, arch2: 62, arch3a: 63, arch3b: 64, arch3c: 65, arch4a: 66, arch4b: 67, arch4c: 68,
  // round pieces: standing on y, in a full block
  cylinder: 10, halfCylinder: 11, quarterCylinder: 12, roundOuter: 13, roundInner: 14, post: 16, pole: 17,
  stairs: 91,
  sphere: 33, hemisphere: 34, sphereQuarter: 35, sphereEighth: 36, roundOuterCap: 37, roundInnerCap: 38,
  // shallow slopes, one block up over 2 (a), 3 (b) or 4 (c), numbered from the high end
  a1: 94, a2: 95, b1: 96, b2: 97, b3: 98, c1: 99, c2: 100, c3: 101, c4: 102,
  slab: 90,
  roofGlow: 112,      // Roof Tile (Glow)
  squareGlow: 113,    // Square (Glow): a full cube that gives light 15
  slabGlow: 114,
};
// glowing versions (block ArchitectureCraft:shapeSE); shapes without one stay unlit
export const GLOW_OF = { ...Object.fromEntries(CATALOG.filter(s => s.glow).map(s => [s.id, s.glow])), [SHAPE.roof]: SHAPE.roofGlow, [SHAPE.slab]: SHAPE.slabGlow };
export const SHAPE_NAME = { ...Object.fromEntries(CATALOG.map(s => [s.id, s.name.toLowerCase()])), 0: 'slope', 1: 'slope outer corner', 2: 'slope inner corner', 15: 'round pillar', 18: 'bevelled outer corner', 19: 'bevelled inner corner',
  20: 'round pillar base', 21: 'Doric capital', 22: 'Ionic capital', 23: 'Corinthian capital', 24: 'triglyph', 25: 'triglyph corner', 26: 'metope', 27: 'architrave', 28: 'architrave corner',
  61: 'arch diameter 1', 62: 'arch diameter 2', 63: 'arch diameter 3 part A', 64: 'arch diameter 3 part B', 65: 'arch diameter 3 part C', 66: 'arch diameter 4 part A', 67: 'arch diameter 4 part B', 68: 'arch diameter 4 part C', 90: 'slab' };

// a slope from height hi at the back of the block (z = 1) down to lo at the front
export const SLOPES = { [SHAPE.a1]: [0.5, 1], [SHAPE.a2]: [0, 0.5], [SHAPE.b1]: [2 / 3, 1], [SHAPE.b2]: [1 / 3, 2 / 3], [SHAPE.b3]: [0, 1 / 3], [SHAPE.c1]: [0.75, 1], [SHAPE.c2]: [0.5, 0.75], [SHAPE.c3]: [0.25, 0.5], [SHAPE.c4]: [0, 0.25] };
const sloped = ([lo, hi]) => (x, y, z) => y + 0.5 < lo + (hi - lo) * (z + 0.5);
// solid part of each shape in its own frame, coordinates centred on the block (-0.5..0.5).
// From gcewing.architecture.client.render.RenderRoof: the Roof Tile's sloped face runs from the
// bottom edge at z = 0 to the top edge at z = 1; the corners are the two hip / valley combinations.
const LOCAL = {
  ...Object.fromEntries(Object.entries(SLOPES).map(([k, q]) => [k, sloped(q)])),
  [SHAPE.roof]: (x, y, z) => y < z,
  [SHAPE.slab]: (x, y) => y < 0,      // the lower half
  [SHAPE.roofOuter]: (x, y, z) => y < Math.min(z, -x),
  [SHAPE.roofInner]: (x, y, z) => y < Math.max(z, -x),
  // models/shape/bevelled_outer_corner.objson: corners (±0.5) at (0.5,-,0.5), (-0.5,-,0.5), (-0.5,-,-0.5)
  // and (-0.5,0.5,0.5); the sloped face is the plane x + y - z = -0.5
  [SHAPE.bevelOuter]: (x, y, z) => y < z - x - 0.5,
  // models/shape/bevelled_inner_corner.objson: the cube less the corner at (0.5, 0.5, -0.5), cut by x + y - z = 0.5
  [SHAPE.bevelInner]: (x, y, z) => x + y - z < 0.5,
  // models/shape/cylinder_r6h16.objson: a cylinder of radius 6/16 standing on y (drawn as 24 sides)
  [SHAPE.pillar]: (x, y, z) => x * x + z * z < 0.375 ** 2,
  [SHAPE.cylinder]: (x, y, z) => x * x + z * z < 0.25, [SHAPE.post]: (x, y, z) => x * x + z * z < 0.0625, [SHAPE.pole]: (x, y, z) => x * x + z * z < 0.015625,
  [SHAPE.halfCylinder]: (x, y, z) => x * x + (z - 0.5) ** 2 < 0.25, [SHAPE.quarterCylinder]: (x, y, z) => x < 0 && (x + 0.5) ** 2 + (z - 0.5) ** 2 < 0.25,
  [SHAPE.roundOuter]: (x, y, z) => (x + 0.5) ** 2 + (z - 0.5) ** 2 < 1, [SHAPE.roundInner]: (x, y, z) => (x - 0.5) ** 2 + (z + 0.5) ** 2 > 1,
  [SHAPE.sphere]: (x, y, z) => x * x + y * y + z * z < 0.25, [SHAPE.hemisphere]: (x, y, z) => x * x + (y + 0.5) ** 2 + z * z < 0.25,
};

const rot = (deg, i, j) => {
  const r = deg * Math.PI / 180, s = Math.round(Math.sin(r)), c = Math.round(Math.cos(r));
  const m = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  m[i][i] = c; m[i][j] = -s; m[j][i] = s; m[j][j] = c;
  return m;
};
const mul = (a, b) => a.map((row, i) => [0, 1, 2].map(j => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
const rotX = d => rot(d, 1, 2), rotY = d => rot(d, 2, 0), rotZ = d => rot(d, 0, 1);
const I = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const TURN = [0, 90, 180, 270].map(rotY);
const SIDE = [I, rotX(180), rotX(90), mul(rotX(-90), rotY(180)), mul(rotZ(-90), rotY(90)), mul(rotZ(90), rotY(-90))];
export const matrix = (side, turn) => mul(SIDE[side], TURN[turn]);

const PTS = [];
for (const a of [-0.4, -0.2, 0.03, 0.2, 0.4]) for (const b of [-0.4, -0.2, 0.03, 0.2, 0.4]) for (const c of [-0.4, -0.2, 0.03, 0.2, 0.4]) PTS.push([a, b, c]);
// (points off the lines the shallow slopes run along)
const FINE = []; for (let i = 0; i < 160; i++) FINE.push([0.618034, 0.754878, 0.569840].map((g, k) => ((i + 1) * g + k * 0.137) % 1 * 0.96 - 0.48));
const cache = new Map();

// side and turn that make `shape` solid exactly where want(x, y, z) is true (world axes: x east,
// y up, z south; centred coordinates). key names the wanted geometry for caching.
// maybe: null where no way round fits, rather than an error.
export function orient(shape, key, want, maybe = false) {
  const k = `${shape}|${key}`;
  if (cache.has(k)) return cache.get(k);
  const solid = LOCAL[shape], pts = SLOPES[shape] || maybe ? FINE : PTS;
  let found = null;
  for (let side = 0; side < 6 && !found; side++) for (let turn = 0; turn < 4 && !found; turn++) {
    const m = matrix(side, turn);
    // world point -> local point: the inverse of a rotation is its transpose
    if (pts.every(([x, y, z]) => solid(m[0][0] * x + m[1][0] * y + m[2][0] * z, m[0][1] * x + m[1][1] * y + m[2][1] * z, m[0][2] * x + m[1][2] * y + m[2][2] * z) === want(x, y, z)))
      found = { side, turn };
  }
  if (!found && maybe) { cache.set(k, null); return null; }
  if (!found) throw new Error(`no orientation of shape ${shape} matches ${key}`);
  cache.set(k, found);
  return found;
}

const DIRS = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
const dot = (x, z, d) => x * d[0] + z * d[1];

// A wedge standing on the floor, rising towards (high side facing) direction d.
export const wedgeUp = d => ({ shape: SHAPE.roof, ...orient(SHAPE.roof, `up${d}`, (x, y, z) => y < dot(x, z, DIRS[d])) });
// Cell j (0: the lowest) of a slope that rises one layer over `run` cells (1 to 4) towards direction d.
const RUNS = { 1: [SHAPE.roof], 2: [SHAPE.a2, SHAPE.a1], 3: [SHAPE.b3, SHAPE.b2, SHAPE.b1], 4: [SHAPE.c4, SHAPE.c3, SHAPE.c2, SHAPE.c1] };
export const shallowUp = (d, run, j) => run === 1 ? wedgeUp(d) : { shape: RUNS[run][j], ...orient(RUNS[run][j], `run${d}`, (x, y, z) => y + 0.5 < (j + dot(x, z, DIRS[d]) + 0.5) / run) };
// A wedge hanging from the ceiling, thick against direction d (a ceiling chamfer along a wall at d).
export const wedgeDown = d => ({ shape: SHAPE.roof, ...orient(SHAPE.roof, `down${d}`, (x, y, z) => y > -dot(x, z, DIRS[d])) });
// A full-height wedge cut on the diagonal, solid towards the corner between directions a and b
// (for example N and W): the angled wall of an octagonal room.
export const wedgeVertical = (a, b) => ({ shape: SHAPE.roof, ...orient(SHAPE.roof, `vert${a}${b}`, (x, y, z) => dot(x, z, DIRS[a]) + dot(x, z, DIRS[b]) > 0) });
// Hip corner on the floor: the solid rises towards both a and b (the outside corner of a bevelled edge).
export const cornerOutUp = (a, b) => ({ shape: SHAPE.roofOuter, ...orient(SHAPE.roofOuter, `oup${a}${b}`, (x, y, z) => y < Math.min(dot(x, z, DIRS[a]), dot(x, z, DIRS[b]))) });
// Valley corner on the floor: the solid rises towards a or b (the inside corner of a bevelled edge).
export const cornerInUp = (a, b) => ({ shape: SHAPE.roofInner, ...orient(SHAPE.roofInner, `iup${a}${b}`, (x, y, z) => y < Math.max(dot(x, z, DIRS[a]), dot(x, z, DIRS[b]))) });
// The cap of a cut outside corner, solid towards the inside corner between a and b: it stands on the
// half of the block a vertical wedge leaves (wedgeVertical(a, b)) and rises to a point over the inside
// corner, so its two upright faces match the ends of the edge slopes on either side (wedgeUp(a), wedgeUp(b)).
export const cornerCap = (a, b) => ({ shape: SHAPE.bevelOuter, ...orient(SHAPE.bevelOuter, `cap${a}${b}`, (x, y, z) => y < dot(x, z, DIRS[a]) + dot(x, z, DIRS[b]) - 0.5) });
// Hip corner hanging from the ceiling: thick only towards the corner between a and b (the diagonal
// piece of a flare under a pillar's capital; cornerOutUp turned upside down).
export const cornerOutDown = (a, b) => ({ shape: SHAPE.roofOuter, ...orient(SHAPE.roofOuter, `odn${a}${b}`, (x, y, z) => y > -Math.min(dot(x, z, DIRS[a]), dot(x, z, DIRS[b]))) });
// Ceiling chamfer in a room's inside corner, thick against the walls at a and b.
export const cornerInDown = (a, b) => ({ shape: SHAPE.roofInner, ...orient(SHAPE.roofInner, `idn${a}${b}`, (x, y, z) => y > Math.min(-dot(x, z, DIRS[a]), -dot(x, z, DIRS[b]))) });

// Bevelled inner corner hanging from the ceiling, thick towards the corner between walls a and b: it
// caps a vertical wedge (wedgeVertical(a, b)) under a ceiling, so its bottom matches the wedge's top and
// its two open sides match the ends of the ceiling chamfers along a and b (wedgeDown(a), wedgeDown(b)).
export const bevelInDown = (a, b) => ({ shape: SHAPE.bevelInner, ...orient(SHAPE.bevelInner, `bidn${a}${b}`, (x, y, z) => dot(x, z, DIRS[a]) + dot(x, z, DIRS[b]) + y > -0.5) });
// Bevelled outer corner hanging from the ceiling: a small point tucked into the top corner between a
// and b, where a diagonal chamfer meets two straight ones.
export const bevelOutDown = (a, b) => ({ shape: SHAPE.bevelOuter, ...orient(SHAPE.bevelOuter, `bodn${a}${b}`, (x, y, z) => dot(x, z, DIRS[a]) + dot(x, z, DIRS[b]) + y > 0.5) });
// Every way a slope can hang from a ceiling, for the pass that picks the piece that best carries the
// slopes around it on (build.js smoothCeiling).
export const HANGING = (() => {
  const out = [], P = [['N', 'E'], ['E', 'S'], ['S', 'W'], ['W', 'N']];
  for (const d of ['N', 'E', 'S', 'W']) out.push({ kind: 'chamfer', a: d, sh: wedgeDown(d) });
  for (const [a, b] of P) out.push({ kind: 'in', a, b, sh: cornerInDown(a, b) }, { kind: 'out', a, b, sh: cornerOutDown(a, b) },
    { kind: 'bevelIn', a, b, sh: bevelInDown(a, b) }, { kind: 'bevelOut', a, b, sh: bevelOutDown(a, b) });
  return out;
})();

// The face of a block towards d ([dx, dy, dz], one of the six), sampled on a 4×4 grid just inside it:
// a 16-bit mask, 0 for air and 0xffff for a full block. s = -1 samples the face on the far side instead,
// so a block's face towards d and its neighbour's face back towards it compare bit for bit.
// the two axes use slightly different points so none lies on a 45° slope's face, where shapes
// that meet exactly could still read differently
const FU = [-0.36, -0.12, 0.13, 0.37], FW = [-0.38, -0.14, 0.11, 0.35];
const faceCache = new WeakMap();                  // palette entry -> its 12 face masks, worked out once
const dirIndex = d => d[0] ? (d[0] > 0 ? 0 : 1) : d[1] ? (d[1] > 0 ? 2 : 3) : d[2] > 0 ? 4 : 5;
export function faceMask(p, d, s = 1) {
  if (!p) return 0;
  if (p.shape == null) return 0xffff;
  let t = faceCache.get(p);
  if (!t) { t = new Int32Array(12).fill(-1); faceCache.set(p, t); }
  const k = dirIndex(d) * 2 + (s > 0 ? 0 : 1);
  if (t[k] >= 0) return t[k];
  let m = 0;
  const ax = d.findIndex(c => c !== 0), [u, w] = [0, 1, 2].filter(i => i !== ax);
  let i = 0;
  for (const a of FU) for (const b of FW) {
    const q = [0, 0, 0]; q[ax] = d[ax] * 0.4999 * s; q[u] = a; q[w] = b;
    if (solidAt(p, q[0], q[1], q[2])) m |= 1 << i;
    i++;
  }
  return (t[k] = m);
}
// Whether the faces of two neighbouring blocks leave a seam in a sloped surface: one of them is only
// partly solid there and the other neither matches it nor hides it behind a full block.
const carved = p => !!p && p.shape >= SHAPE.pillarBase && p.shape < SHAPE.slab;
export function seamBetween(pa, pb, d) {
  // (a column's round shaft goes on in its base and its capital)
  if (carved(pa) && pb && pb.shape === SHAPE.pillar || carved(pb) && pa && pa.shape === SHAPE.pillar) return false;
  const a = faceMask(pa, d, 1), b = faceMask(pb, d, -1);
  if (a === b) return false;
  const part = m => m !== 0 && m !== 0xffff;
  return (part(a) && !(pb && pb.shape == null)) || (part(b) && !(pa && pa.shape == null));
}

// A seam on the face between block (x, y, z) and its neighbour towards d, with P(x, y, z) giving the
// palette entry there (null for air). A slope whose end is open to the air is still fine when it is
// flush: a full block beside it ends on the same plane (the triangle under an overhang's cut corner
// lies in the floor's flat underside; a chamfer stopping with its wall at a doorway).
const PERP = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export function faceSeam(P, x, y, z, d) {
  const pa = P(x, y, z), pb = P(x + d[0], y + d[1], z + d[2]);
  if (!seamBetween(pa, pb, d)) return false;
  const flush = (cx, cy, cz, dd) => PERP.some(e => {
    if (e[0] * dd[0] + e[1] * dd[1] + e[2] * dd[2]) return false;
    const n = P(cx + e[0], cy + e[1], cz + e[2]);
    return n && n.shape == null && !P(cx + e[0] + dd[0], cy + e[1] + dd[1], cz + e[2] + dd[2]);
  });
  if (!pb) return !flush(x, y, z, d);
  if (!pa) return !flush(x + d[0], y + d[1], z + d[2], d.map(c => -c));
  return true;
}

// Seams in the sloped surfaces: faces where a shaped block's cross-section is only partly solid (the
// triangular end of a slope, say) and the block beyond does not carry it on: air ('open', a slope
// that stops short and shows its end) or a shape with a different cross-section there ('mismatch',
// two slopes that meet at different angles). Full blocks beyond a slope end hide it, so they count
// as continuous, as does an end flush with a full block beside it and the ground under the bottom layer. Each seam is { x, y, z, d, kind } in
// model coordinates, counted once per face.
const FACE = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export function slopeSeams(model) {
  const { W, L, H, vox, pal } = model;
  const out = [];
  const at = (x, y, z) => x < 0 || z < 0 || y < 0 || x >= W || z >= L || y >= H ? 0 : vox[x + W * (z + L * y)];
  const P = (x, y, z) => { const v = at(x, y, z); return v ? pal[v] : null; };
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = vox[x + W * (z + L * y)];
    if (!v || pal[v].shape == null || pal[v].cut === 'round') continue;      // (a round wall's top and foot are meant to show: rounds.js)
    for (const d of FACE) {
      const n = at(x + d[0], y + d[1], z + d[2]);
      if (d[1] < 0 && (y === 0 || (y === model.floorY && !n))) continue;   // standing on the ground (with a basement, the model goes on below it)
      if (n && pal[n].cut === 'round') continue;
      if (n && pal[n].shape != null && d[0] + d[1] + d[2] < 0) continue;   // a pair of shapes: once
      if (!faceSeam(P, x, y, z, d)) continue;
      out.push({ x, y, z, d, kind: n ? 'mismatch' : 'open' });
    }
  }
  return out;
}

export const hasTest = shape => !!LOCAL[shape];
// solid test in world coordinates for a placed shape (used by the 3D view)
export function solidAt(p, x, y, z) {
  const solid = LOCAL[p.shape];
  if (!solid) return true;
  const m = matrix(p.side | 0, p.turn | 0);
  return solid(m[0][0] * x + m[1][0] * y + m[2][0] * z, m[0][1] * x + m[1][1] * y + m[2][1] * z, m[0][2] * x + m[1][2] * y + m[2][2] * z);
}

// The shapes for a piece built along a wall or a side, turned with it, so it is written once for all four ways round: u runs along it and d in
// from its front. alongX: whether u runs along the world's x; a, b: 1 or -1, which way u and d run. Each gives { shape, side, turn } for ref (build.js)
export function shapesAlong(alongX, a = 1, b = 1) {
  const sh = (shape, name, want) => { const o = orient(shape, `along|${name}|${alongX}|${a}|${b}`, (x, y, z) => want(a * (alongX ? x : z), y, b * (alongX ? z : x)), true); return o && { shape, ...o }; };
  const flat = { u: (u, y, d) => [y, d], y: (u, y, d) => [u, d], d: (u, y, d) => [u, y] };
  return {
    // a slope that is high towards (u, d) and stands on its foot, or hangs (down); the corner of two of them
    wedge: (i, k, down = false) => sh(SHAPE.roof, `w${i}${k}${down}`, (u, y, d) => (down ? -y : y) < i * u + k * d), hip: (i, k, down = false) => sh(SHAPE.roofOuter, `h${i}${k}${down}`, (u, y, d) => (down ? -y : y) < Math.min(i * u, k * d)),
    // an upright wedge that fills the side towards (u, d)
    prism: (i, k) => sh(SHAPE.roof, `p${i}${k}`, (u, y, d) => i * u + k * d > 0),
    pipe: (axis, r = 0.5) => sh(r > 0.4 ? SHAPE.cylinder : r > 0.2 ? SHAPE.post : SHAPE.pole, axis, (u, y, d) => Math.hypot(...flat[axis](u, y, d)) < r), ball: () => ({ shape: SHAPE.sphere, side: 0, turn: 0 }),
    // a quarter of a round 2 blocks across, its middle towards (i, k) of the two ways across the axis
    quarter: (axis, i, k) => sh(SHAPE.roundOuter, `${axis}${i}${k}`, (u, y, d) => { const [p, q] = flat[axis](u, y, d); return Math.hypot(p - i / 2, q - k / 2) < 1; }),
  };
};


// The shape whose corners are just those corners of a block that are in `bits` (bit x + 2 y + 4 z, each 0 or 1), so what it shows to a neighbour is what
// the neighbour, cut from the same corners, shows to it: a surface pieced together this way has no gaps and no stray slopes. 'full'; null: nothing;
// a slope (an edge gone), bevelled corners in and out, or a hip; undefined where no shape has those corners
const byBits = new Array(256);
export function cornerShape(bits) {
  if (bits in byBits) return byBits[bits];
  const c = b => [b & 1 ? 1 : -1, b & 2 ? 1 : -1, b & 4 ? 1 : -1], inn = [], out = []; for (let b = 0; b < 8; b++) (bits >> b & 1 ? inn : out).push(c(b));
  const on = (x, y, z) => [x, y, z], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sum = l => l.reduce((a, b) => a.map((q, i) => q + b[i]), [0, 0, 0]), make = (shape, want) => { const o = orient(shape, `bits${bits}`, (x, y, z) => want(on(x, y, z)), true); return o ? { shape, ...o } : undefined; };
  let r; const n = inn.length;
  if (n === 8) r = 'full'; else if (n < 4) r = null;
  else if (n === 7) r = make(SHAPE.bevelInner, p => dt(p, out[0]) < 0.5);
  else if (n === 6) { if (dt(out[0], out[1]) === 1) { const e = sum(out).map(q => q / 2); r = make(SHAPE.roof, p => dt(p, e) < 0); } }
  else if (n === 5) { const s3 = sum(out), ax = s3.findIndex(q => Math.abs(q) === 3); if (ax >= 0) { const N = [0, 0, 0]; N[ax] = Math.sign(s3[ax]); const top = inn.find(q => q[ax] === N[ax]), [i, k] = [0, 1, 2].filter(q => q !== ax); r = make(SHAPE.roofOuter, p => N[ax] * p[ax] < Math.min(top[i] * p[i], top[k] * p[k])); } }
  else { const flat = sum(inn); if (flat.some(q => Math.abs(q) === 4)) r = null; else { const m = inn.find(q => inn.filter(w => dt(q, w) === 1).length === 3); if (m) r = make(SHAPE.bevelOuter, p => dt(p, m) > 0.5); } }
  return byBits[bits] = r;
}
// a shape with the world's x and z changed over
export const swapped = p => ({ ...p, ...orient(p.shape, `swap${p.side}|${p.turn}`, (x, y, z) => solidAt(p, z, y, x), true) });
// whether a shape fills half of its block or more: where there are no shapes it is a whole block then, and nothing otherwise
const share = new Map();
export function halfFull(p) { if (!share.has(p.shape)) { let n = 0; for (let i = 0; i < 512; i++) if (solidAt(p, ((i & 7) + 0.5) / 8 - 0.5, ((i >> 3 & 7) + 0.47) / 8 - 0.5, ((i >> 6) + 0.53) / 8 - 0.5)) n++; share.set(p.shape, n > 215); } return share.get(p.shape); }
