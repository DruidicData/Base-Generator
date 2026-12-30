// Two pieces of a factory's outside in LittleTiles: a planted canopy round the plot, ribs that arch over a bed of flowers with a line of
// light along their ridge (the ground for it: yardworks.js), and the building's sign as letters that stand on the edge of its roof.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { CANOPY, ringAt } from './yardworks.js';
import { cleanName, pixel, serifFor, textWidth } from './lettering.js';

const { abs, hypot, min, max, ceil } = Math;
export const CANOPY_HIGH = 5;                           // (blocks over the kerb)
export const canopyLook = cfg => cfg.canopy !== 'theme' ? cfg.canopy : /modern factory|white|lab|utopia|space|city|tidecaller|end city/i.test(cfg.preset || cfg.paletteFrom || '') ? 'white' : 'steel';

const HALF = 36, RISE = 66;
const off = (a, y) => { const q = hypot(a / HALF, y / RISE); return q < 0.01 ? -HALF : (q - 1) * q / hypot(a / (HALF * HALF), y / (RISE * RISE)); };
// a: across from the middle of the bed, y: up from the top of the kerb, u: along from the middle of the nearest rib (null: none there),
// hip: on the line where two sides meet in a corner. All in sixteenths of a block
export function canopyAt(look, a, y, u, hip) {
  const D = off(a, y), w = abs(a), v = u == null ? 99 : abs(u);
  if (look === 'white') {
    if (y > RISE - 6 && y < RISE - 3 && w < 3) return 'glow';
    if (y >= RISE - 3 && y < RISE + 4 && w < 4) return 'ink';
    if (v < 5 && y < 3 && abs(D) < 5) return 'ink';
    if ((v < 2.5 || hip) && abs(D) < 3) return 'body';
    return abs(D) < 1 && y > 20 && (abs(w - 16) < 1.2 || abs(w - 29) < 1.2) ? 'body' : null;
  }
  // (steel: each rib two flat bars with lacing between them, a lamp hung under its top)
  if (v < 2 && w < 2 && y > RISE - 13 && y < RISE - 4) return y < RISE - 7 ? 'amberlight' : 'ink';
  if (y >= RISE - 4 && y < RISE + 5 && w < 2) return 'body';
  if (v < 5 && y < 4 && abs(D) < 6) return 'ink';
  if (v < 2.5 || hip) { if (D > -4.5 && D < -2.5 || D > 2.5 && D < 4.5) return 'body'; if (v < 1 && abs(D) <= 2.5 && abs((y + 2 * w) % 14 - 7 - D) < 1.4) return 'ink'; }
  return abs(D) < 1.2 && y > 12 && [12, 24, 33].some(q => abs(w - q) < 1.2) ? 'ink' : null;
}
export function planCanopy({ model, c, F, look, put, mat, ink }) {
  const { W, L } = model; let n = 0;
  const ribs = far => { const m = 8 * far; return (t, gates) => { const k = Math.round((t - m - 32) / 64), at = m + 32 + 64 * k; return at < 16 * CANOPY + 6 || at > 16 * (far - CANOPY) - 6 || gates.some(([a, b]) => at > 16 * a - 4 && at < 16 * (b + 1) + 4) ? null : t - at; }; };
  const across = ribs(W), along = ribs(L);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (!ringAt(c, W, L, x, z)) continue;
    const X = 16 * x, Z = 16 * z, corner = (x < CANOPY || x >= W - CANOPY) && (z < CANOPY || z >= L - CANOPY);
    const draw = (e, b, g) => {
      const px = X + e + 0.5, pz = Z + g + 0.5, w = min(px, 16 * W - px), l = min(pz, 16 * L - pz), side = w < l ? px < 8 * W ? 'W' : 'E' : pz < 8 * L ? 'N' : 'S', d = min(w, l);
      return d > 16 * CANOPY ? null : [d - 8 * CANOPY, side === 'N' || side === 'S' ? across(px, c.gates[side]) : along(pz, c.gates[side]), corner && abs(w - l) < 5, b];
    };
    // (alike wherever they are as far in and as far from the ribs: a cell's own corner says it all, where it is not in a corner of the ring)
    const s = ringAt(c, W, L, x, z), run = s.side === 'N' || s.side === 'S' ? [across(X, c.gates[s.side]), across(X + 16, c.gates[s.side])] : [along(Z, c.gates[s.side]), along(Z + 16, c.gates[s.side])];
    const key = corner ? `c|${min(x, W - 1 - x)}|${min(z, L - 1 - z)}|${x * 2 < W}|${z * 2 < L}` : `${s.side}|${s.d}|${run}`;
    for (let y = 0; y < CANOPY_HIGH; y++) n += +!!put('outside', 'Planted canopy', x, F + 2 + y, z, `canopy|${look}|${key}|${y}`, (e, f, g) => { const q = draw(e, f, g); return q && canopyAt(look, q[0], 16 * y + f + 0.5, q[1], q[2]); }, mat, ink);
  }
  return n;
}

// ---- the roof sign: how large it can be on a stretch of roof edge n blocks long: { high, wide } in blocks, letters `size` sixteenths high
export const signText = cfg => cleanName(cfg.signText) || 'HOME BASE';
export function signSize(cfg, n, most = 5) {
  const s = signText(cfg), serif = serifFor(cfg.preset, cfg.style);
  for (let high = most; high >= 2; high--) { const size = 16 * high - 6, wide = ceil((textWidth(s, size, serif) + 12) / 16); if (wide <= n) return { high, wide, size, serif, s }; }
  return null;
}
// across it from the left as you read it (x), up from the wall (y) and in from its front (d)
export function roofSignAt(q, x, y, d, lit) {
  const { high, wide, size, serif, s } = q, W = 16 * wide, tw = textWidth(s, size, serif), u = x - ((W - tw) >> 1), top = 5 + size;
  if (d >= 5 && d < 8 && u >= 0 && u < tw && y >= 5 && y < top && pixel(s, u, top - 1 - y, size, serif)) return lit && d > 5 ? 'lamp' : 'body';
  // its frame behind: two rails, a post every other block and a foot under each
  const post = abs((x + 0.5 - W / 2) % 32) < 1.5, lo = max(8, (size >> 2) + 4), hi = top - (size >> 2);
  if (x < 1 || x >= W - 1) return null;
  if (d >= 8 && d < 10 && (y >= lo && y < lo + 2 || y >= hi && y < hi + 2)) return 'ink';
  if (d >= 8 && d < 11 && post && y < 16 * high - 1) return 'ink';
  return post && d >= 4 && d < 14 && y < 2 ? 'ink' : null;
}
