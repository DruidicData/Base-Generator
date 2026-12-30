// Desks, in LittleTiles detail: which kind suits a theme, which rooms have one, and what each looks like (standing.js puts them up).
// Each is n blocks wide, its back to a wall: u along it from the left as you sit at it, d from its back, y up. Plain JavaScript, no
// browser APIs: the in-game mod runs it too.
const { abs, hypot, max, min, floor, sin } = Math;

// Tombs and temples have a scribe's table, castles and magic a writing desk, workshops a bench; the rest work at screens
export function deskFor(theme, style) {
  if (/tomb world/i.test(theme || '')) return 'office';                     // (a dark laboratory, not a tomb)
  if (/tomb|temple/i.test(theme || '')) return 'scribe';
  if (/castle|keep|timber|nether|end city|arcane|alchemist|tidecaller/i.test(theme || '')) return /alchemist|arcane/i.test(theme) ? 'potions' : 'writing';
  if (/tomb|pyramid|necropolis/.test(style || '')) return 'scribe';
  if (style === 'castle') return 'writing';
  if (/modern factory/i.test(theme || '')) return 'control';
  return /steam|brass|warehouse|brick foundry/i.test(theme || '') ? 'bench' : 'office';
}
// Is a room with this name one people sit and work in (2), one they don't (0), or could it be either (1)?
export const deskWork = name => /\b(offices?|control|command|study|labs?|laborator\w*|research|librar\w*|archives?|server|computer|reception|lobby|scriptorium|map room|bank|town hall|guildhall|workshops?|engineering)\b/i.test(name || '') ? 2
  : /\b(warehouse|stores?|storage|vault|turret|stairs?|flanking|gate|gatehouse|garage|hangar|garden|greenhouse|farm|bath\w*|bed\w*|kitchen|tavern|chapel|crypt|tomb|burial|boiler|pool)\b/i.test(name || '') ? 0 : 1;

// ---------------------------------------------------------------- with drawers, a keyboard and displays
// screens: with displays of its own (one block higher); without, for one under a wall screen
function office(u, y, d, n, screens) {
  const W = 16 * n, e = min(u, W - 1 - u);
  if (y < 1) return e > 1 && d < 11 ? 'dark' : null;
  if (y < 11) {
    // two stands of drawers and a panel between
    if (e < 13) return d < 13 ? d > 11 && e > 0 && e < 12 && y > 1 && y < 10 && (y === 4 || y === 7) ? null : d > 11 && abs(e - 6) < 1.5 && (y === 3 || y === 6 || y === 9) ? 'ink' : 'body' : null;
    return d < 3 ? 'body' : null;
  }
  if (y < 13) return d < 15 ? y === 11 && d === 14 ? 'line' : y === 11 && d > 12 ? 'lamp' : e < 1 || d > 13 ? 'ink' : 'dark' : null;
  // on top: keys before the middle, and lights at both ends
  if (y === 13 && d > 8 && d < 13) {
    if (abs(u - (W - 1) / 2) < 7) return u % 3 < 2 && d % 2 ? 'pale' : 'iron'; 
    if (e > 3 && e < 10 && d > 9 && d < 12) return e % 3 === 0 ? null : e < 6 ? 'line' : 'accent';
  }
  if (!screens) return null;
  const at = [], c = n > 2 ? [W / 2 - 15, W / 2 + 15] : [W / 2]; for (const m of c) at.push(u + 0.5 - m);
  for (const v of at) {
    if (abs(v) < 5 && y === 13 && d > 1 && d < 7 || abs(v) < 2 && y > 13 && y < 17 && d > 2 && d < 5) return 'dark';
    if (abs(v) < 13.5 && y > 15 && y < 31 && d > 3 && d < 6) {
      if (abs(v) > 12.4 || y < 17 || y > 29) return 'ink';
      if (d < 5) return 'dark';
      // (a curve over a row of bars)
      const w = floor(v + 13), curve = floor(25 + 2.4 * sin(w * 0.55) + 1.2 * sin(w * 1.3));
      return y === curve ? 'line' : y < 22 && y > 17 && w % 4 < 2 && y < 19 + (w * 7 % 4) ? 'accent' : 'dark';
    }
  }
  return null;
}

// ---------------------------------------------------------------- what lies on the others
// a candle in a dish at a, b on a top at height h, tall high
const candle = (u, y, d, a, b, h, tall) => { const q = hypot(u + 0.5 - a, d + 0.5 - b), t = y - h; return t < 0 ? null : t < 1 ? q < 2.3 ? 'iron' : null : t < 1 + tall ? q < 1.2 ? 'pale' : null : t < 3 + tall ? q < 0.8 ? 'amberlight' : null : null; };
// an open book, its middle at c
const book = (u, y, d, c, h) => { const v = abs(u + 0.5 - c), t = y - h; if (d < 3 || d > 11 || v > 8 || t < 0) return null; if (t < 1) return v > 7 || d === 3 || d === 11 ? 'brown' : 'pale'; return t < 2 && v < 6.6 && d > 3 && d < 11 ? v < 1 ? 'sand' : v > 1.6 && v < 5.6 && d % 2 && (floor(v) * 3 + d) % 7 ? 'dark' : 'pale' : null; };
// a round flask, with what is in it alight
const flask = (u, y, d, a, b, h, r, ink) => { const q = hypot(u + 0.5 - a, d + 0.5 - b), t = y + 0.5 - h, w = Math.sqrt(max(0, r * r - (t - r) ** 2)); return t < 0 ? null : t < 1.7 * r && q < w ? ink : t < 2 * r + 2 && q < 1.2 ? t > 2 * r + 1 ? 'wood' : 'pale' : null; };

// ---------------------------------------------------------------- a scribe's table: a low top on crossed legs, a papyrus, a heap of scrolls and an oil lamp
function scribe(u, y, d, n) {
  const W = 16 * n, e = min(u, W - 1 - u), c = W / 2;
  if (y < 9) return d > 0 && d < 14 && (y === 4 && e > 2 && d > 5 && d < 8 || e > 1 && e < 5 && (d < 4 || d > 10)) ? y < 2 ? 'gold' : 'wood' : null;
  if (y < 11) return d < 15 ? y === 10 ? d === 14 || e < 1 ? 'gold' : 'wood' : d > 12 ? floor(u / 2) % 2 ? 'accent' : 'gold' : 'wood' : null;
  const v = abs(u + 0.5 - c), t = y - 11;
  if (v < 9 && d > 2 && d < 13) {
    if (v > 6.6) return hypot(v - 7.8, t - 0.8) < 1.5 ? 'sand' : null;
    return t === 0 ? d > 3 && d < 12 && v < 6 && d % 2 === 0 && (u * 5 + d * 3) % 7 > 1 ? 'dark' : 'sand' : null;
  }
  for (const [a, h] of [[4.5, 1.7], [8, 1.7], [6.2, 4.6]]) { const q = hypot(u + 0.5 - (c - 16) - a + 3, t + 0.5 - h); if (d > 1 && d < 13 && q < 1.75) return d === 7 ? 'red' : (d === 2 || d === 12) && q < 0.8 ? 'brown' : 'sand'; }
  const q = hypot(u + 0.5 - (c + 13), d + 0.5 - 7);
  return t < 1 ? q < 1.8 ? 'copper' : null : t < 4 ? q < 1.2 + t * 0.5 ? 'copper' : null : t < 7 && q < 1.4 - (t - 4) * 0.35 ? 'amberlight' : null;
}
// ---------------------------------------------------------------- a writing desk of dark wood: an open book, candles, and a row of books, or flasks for the alchemists
function writing(u, y, d, n, potions) {
  const W = 16 * n, e = min(u, W - 1 - u), c = W / 2;
  if (y < 11) {
    if (d > 12) return null;
    if (e < 11) return d < 12 || e > 0 && e < 10 && y > 0 && y % 5 ? d === 12 && abs(e - 5) < 1 && (y === 3 || y === 8) ? 'gold' : d === 12 ? 'wood' : 'brown' : null;
    return d < 2 ? 'brown' : null;
  }
  if (y < 13) return d < 15 ? y === 12 ? e > 1 && d > 1 && d < 13 ? 'wood' : 'brown' : 'brown' : null;
  const m = book(u, y, d, c, 13); if (m) return m;
  for (const [a, b, tall] of [[c + 11, 4, 6], [c + 13.5, 9, 3]]) { const k = candle(u, y, d, a, b, 13, tall); if (k) return k; }
  if (potions) { for (const [a, b, r, ink] of [[c - 12.5, 6, 2.8, 'greenlight'], [c - 10, 11, 2, 'redlight'], [c + 17, 5, 2.6, 'bluelight']]) if (a < c + 16 || n > 2) { const k = flask(u, y, d, a, b, 13, r, ink); if (k) return k; } }
  else if (d > 1 && d < 8) { let a = c - 15; for (const [w, h, ink] of [[2, 9, 'red'], [2, 8, 'green'], [3, 10, 'blue'], [2, 7, 'gold']]) { if (u >= a && u < a + w && y < 13 + h) return d === 7 && (y === 15 || y === 11 + h) && ink !== 'gold' ? 'gold' : y === 12 + h && d < 7 ? 'pale' : ink; a += w; } }
  return null;
}
// ---------------------------------------------------------------- a workbench: a thick top on iron legs, a vice, and tools on a board behind it
const TOOLS = [
  ['.iii.', 'iiiii', '..w..', '..w..', '..w..', '..w..', '..w..', '..w..'],                      // hammer
  ['i...i', 'ii.ii', '.iii.', '..i..', '..i..', '.iii.', 'ii.ii', 'i...i'],                      // spanner
  ['iiiii', '.iiii', '..iii', '...ii', '...ii', '...ww', '..www', '..ww.'],                      // saw
  ['..i..', '..i..', '..i..', '..i..', '..i..', '.rrr.', '.rrr.', '.rrr.'],                      // screwdriver
];
const TOOL = { i: 'iron', w: 'wood', r: 'red' };
function bench(u, y, d, n) {
  const W = 16 * n, e = min(u, W - 1 - u), c = W / 2;
  if (y < 10) {
    if (e < 3 && d < 14 && (d < 3 || d > 10)) return 'ink';
    if (y === 3) return d < 13 ? 'wood' : null;
    return y > 3 && y < 9 && d > 2 && d < 11 && u > 5 && u < 16 ? y === 4 || y === 8 || u === 6 || u === 15 ? 'brown' : 'wood' : null;           // (a crate)
  }
  if (y < 13) return d < 15 ? y === 12 && e < 1 ? 'ink' : 'wood' : null;
  if (d < 1) return y < 30 && e > 0 ? y > 28 || e < 2 ? 'ink' : 'brown' : null;
  if (d < 2) { const k = floor((u - 3) / 8), t = TOOLS[k % 4], x = (u - 3) % 8; return u > 2 && k < n * 2 - 1 && y > 17 && y < 26 && x < 5 ? TOOL[t[25 - y][x]] || null : null; }
  const V = u - (c - 13);
  if (V >= 0 && V < 8 && y < 19 && d > 7) return y < 14 ? d < 14 ? 'ink' : null : (V < 3 || V > 4) && d < 13 ? 'accent' : y === 15 && d > 9 && d < 12 ? 'iron' : null;
  // a wheel in the making
  const X = u + 0.5 - (c + 9), Z = d + 0.5 - 8, q = hypot(X, Z), t = y - 13;
  if (t < 2 && q < 5.4) return q < 1 ? null : q > 4 && cosine(X, Z) < 0 ? null : q < 2 ? 'gold' : 'copper';
  return null;
}
const cosine = (x, z) => Math.cos(8 * Math.atan2(z, x));

// ---------------------------------------------------------------- a control desk: a sloped panel of lit buttons, dials and levers, on a closed foot with a hazard edge
function control(u, y, d, n, screens) {
  const W = 16 * n, e = min(u, W - 1 - u), c = (W - 1) / 2, v = abs(u - c);
  if (y < 1) return e > 1 && d < 10 ? 'dark' : null;
  if (y < 10) {
    if (y < 3) return d < 11 ? d === 10 ? (u + y) % 6 < 3 ? 'yellow' : 'dark' : 'gray' : null;
    if (e < 2) return d < 13 ? 'ash' : null;
    return d < 10 ? 'ash' : d === 10 && v % 14 > 2 && v % 14 < 12 && y > 3 && y < 9 ? y === 7 && v % 14 > 5 && v % 14 < 9 ? 'iron' : 'gray' : null;       // (doors for the knees' sake set back)
  }
  // the slope, from 11 at its front edge to 17 at the back
  const top = d > 13 ? 11 : 11 + floor((14 - d) * 0.5), t = y - top;
  if (d > 14 || t > 2) return screens && d < 4 ? board(u, y, d, W, e) : null;
  if (t < 0) return y === 10 && d === 14 ? 'accent' : e < 1 ? 'pale' : 'ash';
  if (t === 0) return e < 1 || d === 14 ? 'pale' : 'gray';
  if (e < 2 || d < 3 || d > 12) return null;
  // on it: in the middle two dials and keys, then lit buttons, and a lever at each end
  if (e > 3 && e < 6 && d > 5 && d < 10) return t === 1 ? d === 6 || d === 9 || e !== 4 ? 'dark' : 'iron' : d === 7 && e === 4 ? 'red' : null;
  if (t > 1) return null;
  if (v < 8) { const q = hypot(v - 4, d - 5.5); return d < 9 ? q < 2.9 ? q > 2 ? 'gold' : v > 3.6 && d < 6 && v < 4.8 ? 'red' : 'pale' : null : floor(v) % 2 && d % 2 ? 'pale' : null; }
  const a = floor((v - 8) / 3), b = floor((d - 3) / 3); return e > 7 && (v - 8) % 3 < 2 && (d - 3) % 3 < 2 ? ['greenlight', 'pale', 'amberlight', 'bluelight', 'pale', 'redlight'][(a * 2 + b * 3 + 1) % 6] : null;
}
// the upright behind it: a wide screen with a plan of the works, and a row of lamps
function board(u, y, d, W, e) {
  if (y > 30 || e < 1) return null;
  if (d < 2) return e < 3 || y > 28 ? 'pale' : 'ash';
  if (d > 2 || y < 19 || y > 28 || e < 4) return null;
  if (y > 26) return u % 4 < 2 && y === 28 ? ['greenlight', 'greenlight', 'amberlight', 'greenlight', 'redlight'][floor(u / 4) % 5] : null;
  if (e < 5 || y === 19 || y === 26) return 'dark';
  const x = u % 12; return y === 22 || x === 5 && y > 20 ? 'line' : x > 7 && x < 11 && y > 22 && y < 25 ? 'accent' : x > 0 && x < 4 && y === 24 ? 'pale' : 'dark';
}

export const DESKS = { control, office, scribe, writing: (u, y, d, n) => writing(u, y, d, n), potions: (u, y, d, n) => writing(u, y, d, n, true), bench };
export const desk = (u, y, d, n, screens, kind = 'office') => DESKS[kind](u, y, d, n, screens);
