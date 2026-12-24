// The GT New Horizons emblem as a centrepiece: a globe in a gold ring with six teeth, an N and an H across it.
// Drawn after the modpack's logo (config/txloader/load/mainmenu/textures/logo2.png in
// https://github.com/GTNewHorizons/GT-New-Horizons-Modpack) by the GT New Horizons team, whose licence is Creative Commons
// Attribution-NonCommercial-ShareAlike 4.0 International (https://creativecommons.org/licenses/by-nc-sa/4.0/).
// THIS FILE IS UNDER THAT LICENCE TOO, and not under the MIT licence of the rest of the planner: keep this credit, share
// changes to it under the same licence, and don't use it for anything sold.
import { plinth } from './figures.js';

const { abs, hypot, sin, cos, atan2, PI } = Math;
const MIDDLE = 35;
export function emblem(x, y, z) {
  if (y < 9) return plinth(x, y, z);
  const h = y - MIDDLE, q = hypot(x, h), r = hypot(x, h, z), u = z < 0 ? -x : x;    // (the same way round from behind)
  // the ring, open at the top and the bottom, and its teeth: level ones, and two pairs on the slant
  if (abs(z) < 2.6) {
    if (q > 17.6 && q < 21 && abs(x) > 7.5) return 'yellow';
    for (const g of [0, 0.87, PI - 0.87]) { const s = x * cos(g) + h * sin(g), t = -x * sin(g) + h * cos(g); if (abs(s) > 20 && abs(s) < 24 && abs(t) < 1.9) return 'yellow'; }
  }
  // the letters lie on the globe's face: an upright, the slanted stroke of the N from the ring to its foot, and the bar of the H
  if (r > 14.8 && r < 17 && abs(z) > 0 || q < 19 && q > 15 && abs(z) < 2.6) {
    const slant = abs((u + 14) * 0.79 + (h - 9) * 0.61) < 1.7 && h < 10 && u < 0;
    if (abs(u) < 1.9 || abs(h) < 1.5 && u > 0 || slant) return 'gold';
  }
  if (r < 15) {
    // (land and sea in steps of 2, to keep the number of tiles down)
    const two = v => Math.floor(v / 2) * 2 + 1, lon = atan2(two(z), two(x)), lat = two(h) / 14.5;
    return sin(2 * lon + 0.6) * cos(3 * lat) + 0.8 * sin(3 * lon + 5 * lat) + 0.4 * cos(6 * lon - 6 * lat) > 0.3 ? 'moss' : abs(lat) > 0.86 ? 'pale' : 'sky';
  }
  // what it stands on
  return y < 17 && abs(z) < 4.5 - (y - 9) * 0.2 && abs(x) < 8 - (y - 9) * 0.35 ? y > 11 && y < 12 ? 'line' : 'ink' : null;
}
