// Facing: the finished build turned a number of quarter turns clockwise (seen from above) before it is
// exported, so it can be pasted already facing the right way. Schematica's own rotation moves
// ArchitectureCraft shapes without turning them (they keep their facing in a tile entity, and the
// shape block has no rotateBlock), so turning here, where every slope's side and turn is known, is the
// way to get a turned build in Schematica.
//
// Clockwise from above with x east and z south: north becomes east, east south, south west, west north.
// A block at (x, z) in a W × L plan goes to (L - 1 - z, x) in the L × W plan, and a direction (dx, dz)
// to (-dz, dx).

import { matrix } from './shapes.js';
import { turnDetail } from './detail.js';
import { turnMod } from './modblocks.js';

export const FACINGS = [0, 1, 2, 3];   // quarter turns clockwise

// where plan cell (x, z) of a W × L plan ends up after q quarter turns, and the turned plan's size
export function turnPoint(x, z, W, L, q) {
  for (let i = 0; i < (q & 3); i++) { [x, z] = [L - 1 - z, x]; [W, L] = [L, W]; }
  return [x, z];
}
export const turnedSize = (W, L, q) => (q & 1 ? [L, W] : [W, L]);

// one clockwise quarter turn about the vertical, as a matrix on [x, y, z]
const R = [[0, 0, -1], [0, 1, 0], [1, 0, 0]];
const mul = (a, b) => a.map((row, i) => [0, 1, 2].map(j => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
const same = (a, b) => a.every((row, i) => row.every((v, j) => v === b[i][j]));
const shapeTurn = new Map();
// the side and turn of an ArchitectureCraft shape after one quarter turn: the orientation whose matrix
// is the old one turned (ArchitectureCraft's 6 sides × 4 turns are all 24 rotations of the cube)
function turnShape(side, turn) {
  const k = side * 4 + turn;
  if (!shapeTurn.has(k)) {
    const want = mul(R, matrix(side, turn));
    let found = null;
    for (let s = 0; s < 6 && !found; s++) for (let t = 0; t < 4 && !found; t++) if (same(matrix(s, t), want)) found = { side: s, turn: t };
    if (!found) throw new Error(`no ArchitectureCraft orientation for side ${side}, turn ${turn} turned`);
    shapeTurn.set(k, found);
  }
  return shapeTurn.get(k);
}

// blocks that keep a direction or an axis in their metadata
const STAIRS = /stairs/i;                                  // low 2 bits: 0 east, 1 west, 2 south, 3 north (rising towards)
const STAIR_CW = [2, 3, 1, 0];
const LADDER_CW = { 2: 5, 5: 3, 3: 4, 4: 2 };              // faces: 2 north, 3 south, 4 west, 5 east
// pillar-like blocks with the axis in bits 2-3: 0 up, 4 east-west, 8 north-south
const AXIS = /(^|:)(log2?|logs?\d|witchlog|blockMagicalLog|hay_block|purpur_pillar|bone_block|basalt|polished_basalt)$/i;

// a palette entry after one clockwise quarter turn
export function turnBlock(p) {
  if (!p) return p;
  if (p.detail) return turnDetail(p, turnBlock);
  if (p.look) return turnMod(p);
  if (p.shape != null) return { ...p, ...turnShape(p.side | 0, p.turn | 0) };
  const m = p.meta | 0;
  if (STAIRS.test(p.id)) return { ...p, meta: (m & ~3) | STAIR_CW[m & 3] };
  if (p.id === 'minecraft:ladder' && LADDER_CW[m]) return { ...p, meta: LADDER_CW[m] };
  if (p.id === 'minecraft:quartz_block' && (m === 3 || m === 4)) return { ...p, meta: 7 - m };   // 3 east-west, 4 north-south
  if (AXIS.test(p.id) && (m & 12) && (m & 12) !== 12) return { ...p, meta: (m & 3) | ((m & 12) ^ 12) };
  return p;
}

// the model turned q quarter turns clockwise: blocks moved and every palette entry turned to match.
// Everything else on the model (floor height, counts, warnings) is kept.
export function turnModel(model, q) {
  q &= 3;
  if (!q) return model;
  const { W, L, H, vox } = model;
  const pal = model.pal.map(p => { let t = p; for (let i = 0; i < q; i++) t = turnBlock(t); return t; });
  const [W2, L2] = turnedSize(W, L, q);
  const out = new vox.constructor(vox.length);
  for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = vox[x + W * (z + L * y)];
    if (!v) continue;
    const [x2, z2] = turnPoint(x, z, W, L, q);
    out[x2 + W2 * (z2 + L2 * y)] = v;
  }
  return { ...model, W: W2, L: L2, vox: out, pal, facing: q };
}
