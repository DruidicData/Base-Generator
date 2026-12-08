// ArchitectureCraft shaped blocks: ids, orientation and geometry.
//
// A shape is stored as a tile entity {Shape, BaseName, BaseData, side, turn}. ArchitectureCraft turns
// the shape's local model by turnRotations[turn] (about Y) and then sideRotations[side]; both tables
// are copied from gcewing.architecture.compat.Matrix3. Rather than work out side and turn by hand for
// every case, orient() tries all 24 and keeps the one whose solid part matches what we want, tested
// on a grid of points in the block.

export const SHAPE = {
  roof: 0,            // Roof Tile: a 45° wedge
  roofOuter: 1,       // Roof Outer Corner (hip)
  roofInner: 2,       // Roof Inner Corner (valley)
  pillar: 15,         // Round Pillar
  bevelOuter: 18,     // Bevelled Outer Corner: a tetrahedron, where two edge slopes meet a cut corner
  slab: 90,
  roofGlow: 112,      // Roof Tile (Glow)
  squareGlow: 113,    // Square (Glow): a full cube that gives light 15
  slabGlow: 114,
};
// glowing versions (block ArchitectureCraft:shapeSE); shapes without one stay unlit
export const GLOW_OF = { [SHAPE.roof]: SHAPE.roofGlow, [SHAPE.slab]: SHAPE.slabGlow };
export const SHAPE_NAME = { 0: 'slope', 1: 'slope outer corner', 2: 'slope inner corner', 15: 'round pillar', 18: 'bevelled outer corner', 90: 'slab' };

// solid part of each shape in its own frame, coordinates centred on the block (-0.5..0.5).
// From gcewing.architecture.client.render.RenderRoof: the Roof Tile's sloped face runs from the
// bottom edge at z = 0 to the top edge at z = 1; the corners are the two hip / valley combinations.
const LOCAL = {
  [SHAPE.roof]: (x, y, z) => y < z,
  [SHAPE.roofOuter]: (x, y, z) => y < Math.min(z, -x),
  [SHAPE.roofInner]: (x, y, z) => y < Math.max(z, -x),
  // models/shape/bevelled_outer_corner.objson: corners (±0.5) at (0.5,-,0.5), (-0.5,-,0.5), (-0.5,-,-0.5)
  // and (-0.5,0.5,0.5); the sloped face is the plane x + y - z = -0.5
  [SHAPE.bevelOuter]: (x, y, z) => y < z - x - 0.5,
  // models/shape/cylinder_r6h16.objson: a cylinder of radius 6/16 standing on y (drawn as 24 sides)
  [SHAPE.pillar]: (x, y, z) => x * x + z * z < 0.375 ** 2,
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
const cache = new Map();

// side and turn that make `shape` solid exactly where want(x, y, z) is true (world axes: x east,
// y up, z south; centred coordinates). key names the wanted geometry for caching.
export function orient(shape, key, want) {
  const k = `${shape}|${key}`;
  if (cache.has(k)) return cache.get(k);
  const solid = LOCAL[shape];
  let found = null;
  for (let side = 0; side < 6 && !found; side++) for (let turn = 0; turn < 4 && !found; turn++) {
    const m = matrix(side, turn);
    // world point -> local point: the inverse of a rotation is its transpose
    if (PTS.every(([x, y, z]) => solid(m[0][0] * x + m[1][0] * y + m[2][0] * z, m[0][1] * x + m[1][1] * y + m[2][1] * z, m[0][2] * x + m[1][2] * y + m[2][2] * z) === want(x, y, z)))
      found = { side, turn };
  }
  if (!found) throw new Error(`no orientation of shape ${shape} matches ${key}`);
  cache.set(k, found);
  return found;
}

const DIRS = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
const dot = (x, z, d) => x * d[0] + z * d[1];

// A wedge standing on the floor, rising towards (high side facing) direction d.
export const wedgeUp = d => ({ shape: SHAPE.roof, ...orient(SHAPE.roof, `up${d}`, (x, y, z) => y < dot(x, z, DIRS[d])) });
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

// solid test in world coordinates for a placed shape (used by the 3D view)
export function solidAt(p, x, y, z) {
  const solid = LOCAL[p.shape];
  if (!solid) return true;
  const m = matrix(p.side | 0, p.turn | 0);
  return solid(m[0][0] * x + m[1][0] * y + m[2][0] * z, m[0][1] * x + m[1][1] * y + m[2][1] * z, m[0][2] * x + m[1][2] * y + m[2][2] * z);
}
