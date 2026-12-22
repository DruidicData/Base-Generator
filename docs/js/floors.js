// Room floor designs. Each design is laid out from the middle of the room, mirrored on both axes, so a
// room's floor reads as one composed pattern and not as tiles that run on from the building's corner.
// A design names, for every floor cell, which of the room's blocks goes there: 'floor' (main),
// 'aisle' (second tone) or 'accent' (lines and inlays). Light slots are an even grid, also from the
// middle of the room, spaced by the light spacing; the final floor pass puts the room's lights there.

export const FLOOR_DESIGNS = [
  { key: 'aisle', label: 'Centre aisle with accent lines' },
  { key: 'border', label: 'Accent border' },
  { key: 'tiles', label: 'Framed tiles (lights at the crossings)' },
  { key: 'checker', label: 'Large checkerboard with border' },
  { key: 'chess', label: 'Fine checkerboard' },
  { key: 'bosses', label: 'Framed lights' },
  { key: 'lattice', label: 'Crossing straps' },
  { key: 'brackets', label: 'Corner brackets' },
  { key: 'plaid', label: 'Plaid' },
  { key: 'dots', label: 'Dotted' },
  { key: 'stripes', label: 'Stripes' },
  { key: 'chevron', label: 'Chevrons' },
  { key: 'bond', label: 'Brick bond' },
  { key: 'spiral', label: 'Square spiral' },
  { key: 'star', label: 'Compass star' },
  { key: 'rosette', label: 'Rosette' },
  { key: 'banded', label: 'Checker band border' },
  { key: 'cross', label: 'Cross inlay' },
  { key: 'medallion', label: 'Woven medallion' },
  { key: 'rings', label: 'Concentric squares' },
  { key: 'diamond', label: 'Concentric diamonds' },
  { key: 'weave', label: 'Basket weave' },
  { key: 'pads', label: 'Machine pads (squares sized for multiblocks)' },
  { key: 'plain', label: 'Plain' },
  { key: 'mixed', label: 'Mixed: a design per room' },
];
export const DESIGN_KEYS = FLOOR_DESIGNS.map(d => d.key);
// the designs a 'mixed' building deals out to its rooms
const MIX = ['tiles', 'checker', 'chess', 'cross', 'medallion', 'rings', 'diamond', 'weave', 'border', 'bosses', 'lattice', 'brackets', 'plaid', 'dots', 'chevron', 'bond', 'spiral', 'star', 'rosette', 'banded'];

// Machine pads: square pads sized for GregTech multiblocks, each framed by a one-block service border
// (hatches, cables and pipes), with walkways between them and round the walls.
// PADS: the pad sides offered. 3, 5, 7, 9, 11 and 15 fit 88% of the pack's 329 multiblocks (the sizes their
// tooltips declare; data/gtnh-2.9.2-multiblocks.json).
export const PADS = [3, 5, 7, 9, 11, 15];
// The pad side that suits each stage of My progress: the side three in four of the multiblocks first made
// at that stage fit (from the same data; ZPM and later capped at 15). No progress set: 7, which fits two
// thirds of the pack.
export const STAGE_PAD = { 'Stone Age': 5, Steam: 7, LV: 5, MV: 5, HV: 7, EV: 9, IV: 9, LuV: 11, ZPM: 15, UV: 15, 'UHV+': 15 };
export const padFor = (size, progress) => PADS.includes(+size) ? +size : (STAGE_PAD[progress] || 7);
// Walkways at least WALK wide between pads, and at least EDGE between the pads and the walls.
export const WALK = 3, EDGE = 2;
// The pads along one side of a room of n cells: how many (k), the walkway between them (g), and for each
// distance a from the middle (as axes() counts it, the two middle cells of an even side both 0) 'pad',
// 'border' or null (walkway), with far[a] the outer edge of that pad. Mirrored like every design: on an odd
// side a pad can sit on the middle; on an even side pads come in pairs either side of an even walkway, or a
// pad on the middle is one cell wider than asked (slack 1: the machine has a spare row). The most pads that
// fit, exact ones first, then the widest walkway up to 7 that leaves nearly as much between the pads and
// the walls. null when not one pad fits.
const PAD_LAYOUT = new Map();
export function padLayout(n, p) {
  const key = `${n}|${p}`;
  if (PAD_LAYOUT.has(key)) return PAD_LAYOUT.get(key);
  const A = (n - 1) >> 1, even = n % 2 === 0, u = p + 2;
  let best = null;
  for (let k = Math.floor(n / u); k >= 1; k--) {
    let found = null;
    for (let g = 7; g >= WALK && !found; g--) {
      const units = [];                                          // [first a, last a] of each pad with its border
      if (k % 2 && !even) { units.push([-(u - 1) / 2, (u - 1) / 2]); for (let j = 1; j <= (k - 1) / 2; j++) units.push([j * (u + g) - (u - 1) / 2, j * (u + g) + (u - 1) / 2]); }
      else if (k % 2) { const h = (u + 1) / 2; units.push([-h, h - 1]); for (let j = 0; j < (k - 1) / 2; j++) units.push([h + g + j * (u + g), h + g + j * (u + g) + u - 1]); }
      else {
        if (even ? g % 2 : g % 2 === 0) continue;                // pairs about the middle: g cells between them
        const s0 = even ? g / 2 : (g + 1) / 2;
        for (let j = 0; j < k / 2; j++) units.push([s0 + j * (u + g), s0 + j * (u + g) + u - 1]);
      }
      const end = units[units.length - 1][1], margin = A - end;
      if (margin < Math.max(EDGE, k > 1 ? g - 1 : EDGE)) continue;
      const kind = new Array(A + 1).fill(null), far = new Array(A + 1).fill(0);
      for (const [s0, s1] of units) for (let a = Math.max(0, s0); a <= s1; a++) { kind[a] = a === s0 || a === s1 ? 'border' : 'pad'; far[a] = s1; }
      found = { k, g, margin, kind, far, end, slack: even && k % 2 ? 1 : 0 };
    }
    if (found && (!best || (best.slack && !found.slack && found.k === best.k))) best = found;
    if (best && !best.slack) break;
    if (best && k < best.k) break;
  }
  PAD_LAYOUT.set(key, best);
  return best;
}
// The pads along one side of n cells, for a cell at signed offset u from the middle (as axes() counts it):
// { kind, far } where kind is 'pad', 'border' or null and far the outer edge of its pad, counted from the
// middle of the pads; or null when no pad fits. An even side whose pads would come in pairs about its two
// middle cells can instead take the layout of the odd side one cell shorter, its spare cell a walkway on the
// side bias points to (+1 or -1). bias comes from where the room lies in the building, so a mirrored
// plan stays mirrored; a room on the mirror line (bias 0) keeps the even layout.
function padAxis(n, p, bias) {
  const even = padLayout(n, p);
  if (n % 2 === 0 && bias) {
    const odd = padLayout(n - 1, p);
    if (odd && (!even || odd.k > even.k || (odd.k === even.k && even.slack))) return { lay: odd, odd: true, shift: bias > 0 ? 0 : 1 };
  }
  return even && { lay: even, odd: false, shift: 0 };
}
function padCell(n, u, p, bias) {
  const ax = padAxis(n, p, bias);
  // distance from the middle: of the odd layout centred one cell over, or mirrored about the middle
  const a = ax.odd ? Math.abs(u - ax.shift) : n % 2 ? Math.abs(u) : (u <= 0 ? -u : u - 1);
  return a < ax.lay.kind.length ? { kind: ax.lay.kind[a], far: ax.lay.far[a] } : { kind: null, far: 0 };
}
// The largest pad, no bigger than p, of which at least one fits a room of n by m cells (auto shrinks to fit;
// a size chosen by hand does not), or 0. bx, bz: the biases of padAxis.
export function padFits(n, m, p, shrink, bx = 0, bz = 0) {
  for (const q of [...PADS].reverse()) if (q <= p && (q === p || shrink) && padAxis(n, q, bx) && padAxis(m, q, bz)) return q;
  return 0;
}

// The design a room gets: its own override, else the building's choice ('mixed' picks one per room,
// the same one every time for the same seed, floor and room).
export function designFor(style, override, seed, floor, sid) {
  const k = override && DESIGN_KEYS.includes(override) && override !== 'mixed' ? override : style;
  if (k !== 'mixed') return DESIGN_KEYS.includes(k) ? k : 'plain';
  let h = (seed | 0) * 2654435761 ^ (floor + 1) * 40503 ^ (sid + 1) * 2246822519;
  h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13;
  return MIX[(h >>> 0) % MIX.length];
}

// Distances from the middle of a box, mirrored: a and b count cells out from the middle (the two
// middle cells of an even width both have 0), A and B are the largest. even: the width has two middles.
// u, v: signed offsets from a middle cell, for the designs that repeat across the room.
// la, lb: the cell is on a line of the light grid along that axis; da, db: how far it is from one.
export function axes(box, x, z, S) {
  const ax = Math.abs(2 * x - (box.x0 + box.x1)), bz = Math.abs(2 * z - (box.z0 + box.z1));
  const n = box.x1 - box.x0 + 1, m = box.z1 - box.z0 + 1;
  const i = x - box.x0, j = z - box.z0, Lx = lineDist(n, S), Lz = lineDist(m, S);
  const da = Lx[i] ?? toLine(n, S, i), db = Lz[j] ?? toLine(m, S, j);     // (a cell outside the box is worked out on its own)
  return { a: ax >> 1, b: bz >> 1, A: (n - 1) >> 1, B: (m - 1) >> 1, ea: n % 2 === 0, eb: m % 2 === 0, long: n >= m ? 'x' : 'z',
    u: i - ((n - 1) >> 1), v: j - ((m - 1) >> 1), n, m, la: da === 0, lb: db === 0, da, db };
}

// The light grid along one wall of n cells: as few lines as keep them at most S apart, spread evenly and
// mirrored about the middle, so the outer lines are about half a step from the walls.
const LINES = new Map();
export function lines(n, S) {
  const k = `${n}|${S}`;
  if (LINES.has(k)) return LINES.get(k);
  let count = Math.max(1, Math.ceil(n / S));
  if (n % 2 === 0 && count % 2 === 1 && n > 2) count++;          // an even wall has no middle cell: pairs only
  const out = new Set();
  for (let i = 0; i < Math.ceil(count / 2); i++) {
    const p = Math.floor((i + 0.5) * n / count);
    out.add(p); out.add(n - 1 - p);
  }
  LINES.set(k, out);
  return out;
}
// how far cell i of a wall of n is from the nearest light grid line, and that for every cell of the wall (kept)
const toLine = (n, S, i) => Math.min(...[...lines(n, S)].map(p => Math.abs(p - i)));
const DISTS = new Map();
function lineDist(n, S) {
  const k = `${n}|${S}`;
  let d = DISTS.get(k);
  if (!d) DISTS.set(k, d = Array.from({ length: n }, (_, i) => toLine(n, S, i)));
  return d;
}
export function isSlot(ax) { return ax.la && ax.lb; }

// The block of a design at one cell: 'floor', 'aisle' or 'accent'. opts: { S, corridor, round }
export function designAt(key, ax, opts) {
  const { a, b, A, B } = ax, S = opts.S;
  const edge = a === A || b === B;
  const ring1 = (a === A - 1 && b <= B - 1) || (b === B - 1 && a <= A - 1);      // one in from the walls
  switch (key) {
    case 'border':
      return ring1 ? 'accent' : 'floor';
    case 'aisle': {
      // a walkway down the long axis, edged with accent lines
      const [v, V, ev] = ax.long === 'x' ? [b, B, ax.eb] : [a, A, ax.ea];
      const width = Math.max(2, Math.min(opts.corridor | 0 || 3, 2 * V - 2));
      const half = ev ? (width >> 1) - 1 : (width - 1) >> 1;         // cells either side of the middle
      if (v === half) return 'accent';
      return v < half ? 'aisle' : 'floor';
    }
    case 'tiles': {
      // accent lines through the light grid: square tiles framed in accent, a light at every crossing
      if (edge) return 'accent';
      if (ax.la || ax.lb) return 'accent';
      return 'floor';
    }
    case 'checker': {
      if (edge) return 'accent';
      return ((a >> 1) + (b >> 1)) & 1 ? 'aisle' : 'floor';
    }
    case 'cross': {
      // a band through the middle both ways, aisle edged in accent, in a field with an accent border
      if (a <= 1 && b <= 1) return 'aisle';                          // the crossing
      if ((a === 1 && b > 1) || (b === 1 && a > 1)) return 'accent';   // the edges of the bands
      if (a === 0 || b === 0) return 'aisle';
      return ring1 ? 'accent' : 'floor';
    }
    case 'medallion': {
      // after a woven floor: a dark field with interlaced diagonal straps, square bosses where the straps
      // cross, a frame round it and a light at the middle; plain floor between the frame and the walls
      const R = Math.min(A, B) - 1;
      if (R < 3) return ring1 ? 'accent' : 'floor';
      const m = Math.max(a, b);
      if (m > R) return 'floor';
      if (m === R) return 'accent';
      const s = a + b, d = Math.abs(a - b);
      if (s % 4 === 0 && d % 4 === 0) return 'accent';               // bosses where the straps cross
      if (s % 4 === 0 || d % 4 === 0) return 'floor';                // the straps
      return 'aisle';                                                // the field
    }
    case 'chess': {
      if (edge) return 'accent';
      return (ax.u + ax.v) & 1 ? 'aisle' : 'floor';
    }
    case 'bosses': {
      // every light set in a square frame of accent, on a plain field with a border of the second tone
      if (edge) return 'aisle';
      if (ax.da <= 1 && ax.db <= 1) return 'accent';
      return 'floor';
    }
    case 'lattice': {
      // three-wide straps of the second tone along the light grid, crossing in accent squares
      if (edge) return 'accent';
      const sa = ax.da <= 1, sb = ax.db <= 1;
      if (sa && sb) return 'accent';
      return sa || sb ? 'aisle' : 'floor';
    }
    case 'brackets': {
      // 5 × 5 squares on a dark field, each with four L-shaped corner pieces and a boss in the middle
      const ca = (a + 2) % 5, cb = (b + 2) % 5;
      const ra = ca === 0 || ca === 4, rb = cb === 0 || cb === 4;
      if ((ra && rb) || (ra && (cb === 1 || cb === 3)) || (rb && (ca === 1 || ca === 3))) return 'floor';
      if (ca === 2 && cb === 2) return 'accent';
      return 'aisle';
    }
    case 'plaid': {
      // two-wide bands both ways, their crossings in accent
      const ba = a % 5 >= 3, bb = b % 5 >= 3;
      if (ba && bb) return 'accent';
      return ba || bb ? 'aisle' : 'floor';
    }
    case 'dots': {
      if (edge) return 'aisle';
      return (ax.u & 1) === 0 && (ax.v & 1) === 0 ? 'accent' : 'floor';
    }
    case 'stripes': {
      // stripes down the long axis, mirrored about the middle
      const t = ax.long === 'x' ? b : a;
      return t % 2 ? 'aisle' : 'floor';
    }
    case 'chevron': {
      // V-shaped bands, two wide, pointing down the long axis
      const [s1, l1] = ax.long === 'x' ? [b, ax.u] : [a, ax.v];
      return ((s1 + l1) % 4 + 4) % 4 < 2 ? 'aisle' : 'floor';
    }
    case 'bond': {
      // running bond: bricks four long, each row shifted by half a brick
      const [r, p] = ax.long === 'x' ? [ax.v, ax.u] : [ax.u, ax.v];
      return (Math.floor((p + (r & 1 ? 2 : 0)) / 4) + r) & 1 ? 'aisle' : 'floor';
    }
    case 'spiral':
      return spiral(ax.n, ax.m).has(`${ax.u},${ax.v}`) ? 'accent' : 'floor';
    case 'star': {
      // an eight-pointed star out from the middle, in a border
      const R = Math.min(A, B) - 1;
      if (ring1) return 'accent';
      if (R < 2) return 'floor';
      const r = Math.max(a, b);
      if (r <= 1) return 'accent';
      if ((a === 0 || b === 0) && r <= R - 1) return 'accent';
      if (a === b && r <= Math.round(R * 0.7)) return 'accent';
      if ((a <= 1 || b <= 1) && r <= R - 2) return 'aisle';
      return 'floor';
    }
    case 'rosette': {
      // a flower at the middle: an accent heart, a ring of petals in the second tone, in a border
      if (ring1) return 'accent';
      const d = a + b;
      if (d <= 1) return 'accent';
      if (d <= 3 || (Math.max(a, b) <= 3 && Math.min(a, b) <= 1 && d <= 4)) return 'aisle';
      if (d === 5 && Math.min(a, b) >= 1) return 'accent';
      return 'floor';
    }
    case 'banded': {
      // a two-wide checker band round the room, a line inside it and a small diamond at the middle
      if (a >= A - 1 || b >= B - 1) return (ax.u + ax.v) & 1 ? 'aisle' : 'floor';
      if (a === A - 2 || b === B - 2) return 'accent';
      return a + b <= 1 ? 'accent' : 'floor';
    }
    case 'rings': {
      const k = Math.min(A - a, B - b) % 4;                           // frames counted in from the walls
      return k === 1 ? 'accent' : k === 3 ? 'aisle' : 'floor';
    }
    case 'diamond': {
      if (edge) return 'accent';
      const k = (a + b) % 4;
      return k === 0 ? 'accent' : k === 2 ? 'aisle' : 'floor';
    }
    case 'weave': {
      // 3 × 3 squares, each with a strip of the second tone across it, the strips turning a quarter from
      // square to square
      if (edge) return 'accent';
      const across = (Math.floor(a / 3) + Math.floor(b / 3)) & 1;
      return (across ? a % 3 === 1 : b % 3 === 1) ? 'aisle' : 'floor';
    }
    case 'pads': {
      // opts.pad: the pad side; opts.shrink: a smaller one where it does not fit; opts.r: a round room's
      // radius, inside which every pad and its border must lie; opts.cut: an eight-sided room's corner cut. No pad fits: an accent border instead.
      const bx = opts.bias ? opts.bias[0] : 0, bz = opts.bias ? opts.bias[1] : 0;
      const p = padFits(ax.n, ax.m, opts.pad || 7, opts.shrink, bx, bz);
      if (!p) return ring1 ? 'accent' : 'floor';
      const ca = padCell(ax.n, ax.u, p, bx), cb = padCell(ax.m, ax.v, p, bz);
      if (!ca.kind || !cb.kind) return 'floor';
      // a round room: only pads whose far corner, from the middle, keeps a walkway inside the wall
      if (opts.r && Math.hypot(ca.far + 1, cb.far + 1) > opts.r - WALK) return 'floor';
      // an eight-sided room (opts.cut: how far each corner is cut): only pads whose border and the walkway
      // round it stay clear of the cut corners (one cell spare for the odd layout's shift)
      if (opts.cut && (ax.A - ca.far - EDGE) + (ax.B - cb.far - EDGE) < opts.cut + 1) return 'floor';
      return ca.kind === 'pad' && cb.kind === 'pad' ? 'aisle' : 'accent';
    }
    default:
      return 'floor';
  }
}

// Round rooms: rings out from the middle instead of a square frame (the border design), else the square
// design clipped to the circle
export function roundDesignAt(key, d, r) {
  if (key === 'border' || key === 'rings') return d >= r - 2 && d < r - 1 ? 'accent' : key === 'rings' && Math.floor(d) % 4 === 1 ? 'aisle' : 'floor';
  return null;
}

// A square spiral out from the middle cell, one cell wide with one cell between its turns.
const SPIRALS = new Map();
function spiral(n, m) {
  const k = `${n}|${m}`;
  if (SPIRALS.has(k)) return SPIRALS.get(k);
  const out = new Set(['0,0']), lim = Math.max(n, m);
  const D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  let x = 0, z = 0;
  for (let seg = 0, len = 2; len <= lim + 2; seg++) {
    const [dx, dz] = D[seg % 4];
    for (let s = 0; s < len; s++) { x += dx; z += dz; out.add(`${x},${z}`); }
    if (seg % 2 === 1) len += 2;
  }
  SPIRALS.set(k, out);
  return out;
}
