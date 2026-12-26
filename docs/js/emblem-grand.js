// The GT New Horizons emblem as a great monument: the world in its gold ring, an N and an H across it, borne up by the pack's machines.
// Drawn after the modpack's logo (config/txloader/load/mainmenu/textures/logo2.png in
// https://github.com/GTNewHorizons/GT-New-Horizons-Modpack) by the GT New Horizons team, whose licence is Creative Commons
// Attribution-NonCommercial-ShareAlike 4.0 International (https://creativecommons.org/licenses/by-nc-sa/4.0/).
// THIS FILE IS UNDER THAT LICENCE TOO, and not under the MIT licence of the rest of the planner: keep this credit, share
// changes to it under the same licence, and don't use it for anything sold.
import { ball, limb, block, circle, bend, blade, lathe, torus, bar, cog, look, tongue, fire, noise, chance, wrap } from './grand-kit.js';
import { landAt } from './figures-grand-e.js';

const { abs, hypot, max, min, sin, cos, floor, atan2, asin, PI } = Math, TAU = 2 * PI;

export const emblemGrand = { high: 95, parts: () => {
  const out = [], Y = 66, k = 0.94;
  // the ring, open at the top and the bottom, its teeth, and the letters over the face of the globe (the same way round from behind)
  out.push({ lo: [-23, Y - 23, -17], hi: [23, Y + 23, 17], at: (X, y, z) => {
    const x = X / k, h = (y - Y) / k, w = abs(z), q = hypot(x, h), r = hypot(x, h, z / k), u = z < 0 ? -x : x;
    if (w < 3 && q > 17.4 && q < 21.2 && abs(x) > 7.5) return w > 2.4 ? q > 18.2 && q < 20.4 && abs(x) > 8.4 ? null : 'gold' : w > 1.9 ? 'amberlight' : 'yellow';
    if (w < 2.6) for (const g of [0, 0.87, PI - 0.87]) { const s = abs(x * cos(g) + h * sin(g)), t = abs(-x * sin(g) + h * cos(g)); if (s > 20 && s < 24.2 && t < 2.1 - (s - 20) * 0.1) return s > 23.2 || t > 1.5 ? 'gold' : 'yellow'; }
    if (r > 15 && r < 17.4 || q < 19 && q > 15 && w < 2.6) { const n = (u + 14) * 0.79 + (h - 9) * 0.61, d = min(abs(u) - 1.9, u > 0 ? abs(h) - 1.6 : 9, h < 10 && u < 0 ? abs(n) - 1.7 : 9); if (d < 0) return d > -0.45 ? 'yellow' : 'gold'; }
    return null;
  } });
  // the world: seas, lands that stand out, ice, and clouds
  const R = 14.2; out.push({ lo: [-R - 1.4, Y - R - 1.4, -R - 1.4], hi: [R + 1.4, Y + R + 1.4, R + 1.4], at: (x, y, z) => { const h = y - Y, r = hypot(x, h, z); if (r > R + 1.2) return null; const lat = asin(max(-1, min(1, h / r))) * 180 / PI, lon = atan2(x, z) * 180 / PI - 30, m = landAt(lon, lat) - 0.06; if (abs(lat) > 72) return r < R + 0.4 ? 'pale' : null; if (m <= 0) return r < R ? 'sky' : null; return r > R + (m > 0.12 ? 0.8 : 0.3) ? null : m < 0.09 ? 'sand' : m > 0.4 && noise(x * 0.5, h * 0.5, z * 0.5, 3) > 0.3 ? 'lime' : 'moss'; } });
  // a ship on its way round
  const n = [0.42, 1, 0.3];
  out.push(torus([0, Y, 0], n, 19.4, 0.34, g => wrap(g * 30) < 0.5 ? 'whitelight' : 'line'), ...look([limb([[0, 0, -2.6, 1.3], [0, 0, 1.4, 1.4], [0, 0, 4.4, 0.2]], (x, y, z) => z > 2.4 ? 'red' : 'pale'), ...[0, 1, 2].map(i => blade([cos(i * 2.1), sin(i * 2.1), -1.4], [cos(i * 2.1) * 2.8, sin(i * 2.1) * 2.8, -4.4], [-sin(i * 2.1), cos(i * 2.1), 0], 1, 'red', { thick: 0.4 })), limb([[0, 0, -3, 1], [0, 0, -7, 0.2]], fire)], [-12.6, Y + 0.9, 14.7], [0.76, -0.51, 0.65]));
  // the great wheel it rests on, lightning-blue conduits up to it, the machine's block beneath
  out.push(cog([0, 41, 0], [0, 1, 0], 11, 16, 1.6, p => p === 'tooth' || p === 'rim' ? 'copper' : p === 'hub' ? 'gold' : 'iron'), ...[-1, 1].flatMap(s => [...bend([[s * 5, 38, 0, 1.7], [s * 11, 42, 0, 1.6], [s * 14.6, 48, 0, 1.4], [s * 15.6, 53.4, 0, 1]], (x, y, z, t) => wrap(t * 5) < 0.12 ? 'gold' : 'dark', 5), ...bend([[s * 4, 40, 4, 0.7], [s * 5, 45, 5, 0.7], [s * 4, 50, 4, 0.7]], 'bluelight', 3), ...bend([[s * 4, 40, -4, 0.7], [s * 5, 45, -5, 0.7], [s * 4, 50, -4, 0.7]], 'bluelight', 3)]), lathe(0, 0, [[38, 5], [44, 3.4], [47, 3.4], [51.6, 6]], (x, y) => y > 46 && y < 47.4 ? 'glow' : y > 50.6 ? 'gold' : 'dark'));
  const casing = (x, z, w, y0, y1, ink) => block(x - w, x + w, y0, y1, z - w, z + w, (a, y, b) => { const u = abs(a - x), v = abs(b - z), e = w - max(u, v); return ink(u > v ? b - z : a - x, y - y0, e, u, v); });
  const plate = (s, h) => abs(wrap(s / 4 + 0.5) - 0.5) < 0.07 || abs(wrap(h / 4) - 0) < 0.12;
  out.push(casing(0, 0, 8.4, 11, 38, (s, h, e) => h > 25.6 || h < 1.4 ? 'gold' : abs(s) < 3 && h > 8 && h < 17 ? abs(s) > 2.3 || h < 8.8 || h > 16.2 ? e < 0.6 ? 'gold' : 'gold' : e < 0.7 ? null : wrap(h / 2.4) < 0.2 ? 'dark' : h < 9 + 5.4 * chance(floor(s + 9), 3) ? 'amberlight' : 'glow' : plate(s, h) ? 'gray' : 'ash'));
  // four of the pack's machines round it. A blast furnace, its coils white hot
  out.push(...tongue([15.4, 29.4, 15.4], 1, 0.4, 5, 1.6, 1, fire), casing(15.4, 15.4, 5.4, 11, 30, (s, h, e) => h > 14.4 ? e > 3.4 ? null : plate(s, h) ? 'dark' : 'gray' : h < 4.6 ? plate(s, h) ? 'dark' : abs(s) < 1.3 && h > 1 && h < 3.6 ? 'amberlight' : 'gray' : e < 0.8 ? null : wrap(h / 2.4) < 0.4 ? 'orangelight' : 'copper'));
  // a distillation tower with its pipes
  out.push(lathe(15.4, -15.4, [[11, 5.6], [13, 5.6], [13.2, 4.2], [41, 4.2], [42.6, 3.4], [44, 1.4]], (x, y, z, g) => y < 13 ? 'gold' : wrap((y - 13) / 5.6) < 0.16 ? 'gold' : y > 41 ? 'copper' : abs(wrap(g * 4) - 0.5) < 0.09 && wrap((y - 13) / 5.6) > 0.4 && wrap((y - 13) / 5.6) < 0.8 ? 'greenlight' : 'pale'), ...[0, 1, 2].flatMap(i => bend([[15.4, 18 + i * 8, -11.6, 0.9], [15.4, 18 + i * 8, -8.4, 0.9], [13, 16 + i * 5, -6.6, 0.9], [8, 15 + i * 5, -6, 0.9]], ['red', 'gold', 'copper'][i], 3)));
  // a boiler, its two stacks smoking
  out.push(...[-2.4, 2.4].flatMap((d, i) => [lathe(-15.4 + d, 15.4 - d, [[22, 1.6], [36, 1.5], [36.2, 2.1], [37.6, 2.1]], (x, y) => y > 36 ? 'gold' : wrap(y / 5) < 0.16 ? 'dark' : 'copper'), ball(-15.4 + d, 40.6, 15.4 - d, 2.2, 1.9, 2.2, 'ash'), ball(-16.4 + d, 44.4 + i, 16 - d, 2.8, 2.2, 2.8, 'pale')]), limb([[-19.4, 18.6, 15.4, 4.6], [-11.4, 18.6, 15.4, 4.6]], (x) => wrap(x / 4) < 0.18 ? 'gold' : 'copper'), casing(-15.4, 15.4, 5.4, 11, 16.4, (s, h, e) => abs(s) < 1.6 && h > 1 && h < 4 ? 'orangelight' : wrap(h / 1.8) < 0.18 || wrap(s / 3 + 0.5 * (floor(h / 1.8) & 1)) < 0.12 ? 'dark' : 'red'));
  // a ring of fusion on its legs
  out.push(torus([-15, 25, -15], [0, 1, 0], 4.6, 2, (g) => wrap(g * 8) < 0.24 ? 'gold' : wrap(g * 8) < 0.62 ? 'purplelight' : 'accent'), lathe(-15, -15, [[11, 3], [13, 2], [32, 1.6], [34, 0.4]], (x, y) => wrap(y / 4) < 0.24 ? 'gold' : 'dark'), ...circle(4, g => [bar([-15 + cos(g) * 5.4, 11, -15 + sin(g) * 5.4], [-15 + cos(g) * 4.6, 24, -15 + sin(g) * 4.6], 0.8, 'gray')]));
  // cables across the floor, the floor itself
  out.push({ lo: [-23.6, 9, -23.6], hi: [23.6, 11.6, 23.6], at: (x, y, z) => { const a = max(abs(x), abs(z)); if (a > 23.4) return null; if (a > 21.8) return y > 11.2 ? null : 'gold'; const d = abs(abs(x) - abs(z)); if (d < 1 && a > 7) return wrap(a / 3) < 0.3 ? 'glow' : 'dark'; return y > 11 ? null : abs(wrap(x / 5.8 + 0.5) - 0.5) < 0.05 || abs(wrap(z / 5.8 + 0.5) - 0.5) < 0.05 ? 'dark' : 'gray'; } });
  return out;
} };
