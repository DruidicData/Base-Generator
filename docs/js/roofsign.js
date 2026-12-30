// The building's sign as letters that stand on the edge of its roof, in LittleTiles. Plain JavaScript, no browser APIs: the in-game mod runs
// it too.
import { cleanName, pixel, serifFor, textWidth } from './lettering.js';

const { abs, max, ceil } = Math;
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
