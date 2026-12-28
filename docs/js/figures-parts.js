// What the modelled centrepieces are put together from: balls, limbs, blocks and thin sheets, the first in a list on top.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { turned } from './figures.js';

const { abs, hypot, max, min } = Math;
// ---------------------------------------------------------------- parts: { at(x, y, z) gives what it is made of or null, lo, hi: the corners it fits in }
// (what it is made of is a name, or a function of the place; both: once on each side)
const made = (ink, x, y, z, t) => typeof ink === 'function' ? ink(x, y, z, t) : ink;
export const ball = (cx, cy, cz, rx, ry, rz, ink) => ({ lo: [cx - rx, cy - ry, cz - rz], hi: [cx + rx, cy + ry, cz + rz], at: (x, y, z) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2 < 1 ? made(ink, x, y, z, 0) : null });
// a limb through points [x, y, z, thickness]
export const limb = (p, ink) => { const segs = p.slice(1).map((b, i) => { const a = p[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return { a, b, d, dd: d[0] * d[0] + d[1] * d[1] + d[2] * d[2], near: (max(a[3], b[3]) * 1.001) ** 2 }; }); return {
  lo: [0, 1, 2].map(i => min(...p.map(q => q[i] - q[3]))), hi: [0, 1, 2].map(i => max(...p.map(q => q[i] + q[3]))),
  at: (x, y, z) => {
    for (let i = 1; i < p.length; i++) {
      const { a, b, d, dd, near } = segs[i - 1], t = max(0, min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / dd)), X = x - a[0] - d[0] * t, Y = y - a[1] - d[1] * t, Z = z - a[2] - d[2] * t;
      if (X * X + Y * Y + Z * Z <= near && hypot(X, Y, Z) < a[3] + (b[3] - a[3]) * t) return made(ink, x, y, z, (i - 1 + t) / (p.length - 1));
    }
    return null;
  },
}; };
export const block = (x0, x1, y0, y1, z0, z1, ink) => ({ lo: [x0, y0, z0], hi: [x1, y1, z1], at: (x, y, z) => made(ink, x, y, z, 0) });
// a thin sheet: an outline of [across, up], at the depth z that deep(across, up) gives
export const sheet = (p, deep, thick, ink) => ({
  lo: [min(...p.map(q => q[0])), min(...p.map(q => q[1])), -24], hi: [max(...p.map(q => q[0])), max(...p.map(q => q[1])), 24],
  at: (x, y, z) => {
    if (abs(z - deep(x, y)) > thick) return null;
    let on = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on;
    return on ? made(ink, x, y, z, 0) : null;
  },
});
export const both = q => ({ lo: [-q.hi[0], q.lo[1], q.lo[2]], hi: q.hi, at: (x, y, z) => { const a = abs(x); return a >= q.lo[0] ? q.at(a, y, z) : null; } });
const first = (parts, x, y, z) => {
  for (const q of parts) if (x >= q.lo[0] && x <= q.hi[0] && y >= q.lo[1] && y <= q.hi[1] && z >= q.lo[2] && z <= q.hi[2]) { const m = q.at(x, y, z); if (m) return m; }
  return null;
};
// (a figure with no front may be turned on its foot; what is in `bed` stays square to the foot)
export const figure = (foot, parts, bed = []) => (x, y, z, turn = 0) => y < 9 ? foot(x, y, z) : first(parts, ...at(x, y, z, turn)) || first(bed, x, y, z);
const at = (x, y, z, turn) => { if (!turn) return [x, y, z]; const [a, b] = turned(x, z, turn); return [a, y, b]; };
