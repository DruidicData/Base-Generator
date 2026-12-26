// Futuristic line work for walls, floors, pillars and doorways, as on instrument displays: circuit lines, plates with cut
// corners, hatching, chevrons, gauges, bar graphs and small emblems. Each design is a picture in sixteenths of a block
// that runs over several blocks. Most are the same from the left as from the right; the others run one way, and carving.js
// turns them so that mirrored plans stay mirrored. It also cuts them into the blocks. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { pixel, textWidth } from './lettering.js';
import { drawingPixels, INKS } from './drawing.js';

export const PLATE = 1, LIT = 2;                    // a pixel: 0 the block itself, a plate, or a line that may be lit

export const OWN = 32;                              // (from OWN on: an ink of your own drawing's)
const ownInk = k => k > 2 ? OWN + k : k;
// is there a light behind this pixel?
export const shines = k => k >= OWN ? INKS[k - OWN].glow : k > PLATE;

// A picture W by H, y down from the top. Drawn in halves (u counts out from the middle), or one way (u from its start).
function pen(W, H, way) {
  const px = new Uint8Array(W * H), w = way ? W : W >> 1;
  const set = (u, y, k) => { if (u < 0 || y < 0 || u >= w || y >= H) return; if (way) { px[u + W * y] = k; return; } px[w + u + W * y] = k; px[w - 1 - u + W * y] = k; };
  const rect = (u0, y0, u1, y1, k = PLATE) => { for (let y = y0; y <= y1; y++) for (let u = Math.max(0, u0); u <= u1; u++) set(u, y, k); };
  // a line t thick through points that lie level, upright or at 45° to each other
  const stroke = (pts, t, k = PLATE) => {
    const o = (t - 1) >> 1;
    for (let i = 1; i < pts.length; i++) {
      let [u, y] = pts[i - 1]; const [a, b] = pts[i], n = Math.max(Math.abs(a - u), Math.abs(b - y)), du = Math.sign(a - u), dy = Math.sign(b - y);
      for (let j = 0; j <= n; j++, u += du, y += dy) rect(u - o, y - o, u - o + t - 1, y - o + t - 1, k);
    }
  };
  // a line of light in a dark channel
  const trace = (pts, t = 2) => { stroke(pts, t + 2); stroke(pts, t, LIT); };
  // the round end of a circuit line: 5 across, lit in the middle
  const node = (u, y, k = LIT) => { rect(u - 2, y - 1, u + 2, y + 1); rect(u - 1, y - 2, u + 1, y + 2); set(u, y, k); set(u - 1, y, k); set(u + 1, y, k); set(u, y - 1, k); set(u, y + 1, k); };
  // slanted stripes, leaning towards the middle (or the start)
  const hatch = (u0, y0, u1, y1, step = 6, on = 3, k = PLATE) => { for (let y = y0; y <= y1; y++) for (let u = Math.max(0, u0); u <= u1; u++) if ((((u - u0) - (y1 - y)) % step + step) % step < on) set(u, y, k); };
  // a row of n small squares from u, every other one lit
  const squares = (u, y, n, step = 5) => { for (let i = 0; i < n; i++) { rect(u + i * step, y, u + i * step + 2, y + 2); if (i % 2 === 0) set(u + i * step + 1, y + 1, LIT); } };
  // a plate on the middle, u wide at y0 and one narrower (or wider, grow 1) with each row
  const plate = (u, y0, y1, grow = -1, k = PLATE) => { for (let y = y0; y <= y1; y++) rect(0, y, u + grow * (y - y0), y, k); };
  return { W, H, w, px, set, rect, stroke, trace, node, hatch, squares, plate };
}
const oneWay = f => Object.assign(f, { way: true });
// a height for bar i of a graph, 0 to 1: the same each time
const wave = i => (Math.abs(Math.sin(i * 1.9 + 0.7)) * 0.6 + Math.abs(Math.sin(i * 0.53 + 2)) * 0.4);

// ---------------------------------------------------------------- bands, one block high, 2 blocks long or more: families of designs
const BANDS = {
  circuit: [
    // a line that steps up round a plate in the middle, with a stop at each end
    q => {
      const e = q.w - 4, b = Math.round(q.w * 0.42);
      if (q.w < 16) { q.trace([[e, 10], [4, 10], [0, 6]]); return; }
      q.trace([[e, 10], [b + 5, 10], [b, 5], [0, 5]]);
      q.rect(e - 2, 8, e + 2, 12); q.rect(e - 1, 9, e, 11, LIT);
      if (q.w > 20) q.hatch(b + 7, 3, e - 1, 6, 5, 2);
      q.plate(b - 4, 9, 12);
      if (b > 9) q.rect(0, 10, b - 9, 10, LIT);
    },
    // a line that steps up, over a hatched block
    oneWay(q => {
      const e = q.W - 5, a = Math.round(q.W * 0.3);
      q.trace([[4, 11], [a, 11], [a + 6, 5], [e, 5]]); q.node(4, 11); q.node(e, 5);
      q.hatch(a + 11, 9, e, 12, 6, 3);
      if (q.W > 40) q.squares(5, 4, Math.min(4, (a - 5) / 5 | 0));
    }),
    // two lines that pass each other, each stopping short
    oneWay(q => {
      const e = q.W - 5, b = Math.round(q.W * 0.45);
      q.trace([[4, 4], [b - 4, 4], [b + 3, 11], [e, 11]]); q.node(4, 4); q.node(e, 11);
      q.stroke([[3, 11], [b - 6, 11]], 2); q.node(b - 6, 11, PLATE);
      q.stroke([[b + 6, 4], [e - 4, 4]], 2); q.node(b + 6, 4, PLATE);
      if (q.W > 48) q.hatch(e - 13, 3, e - 5, 6, 5, 2);
    }),
    // a line over a heavy slanted plate
    q => {
      const e = q.w - 5, a = Math.max(4, Math.round(q.w * 0.35));
      q.trace([[e, 11], [a + 7, 11], [a, 4], [0, 4]]); q.node(e, 11);
      q.plate(a - 2, 8, 12, 1);
      if (q.w > 26) q.squares(a + 12, 4, Math.min(3, (e - a - 10) / 5 | 0));
      if (a > 6) q.rect(0, 10, a - 5, 10, LIT);
    },
    // three thin lines stepping down together, with staggered ends
    oneWay(q => {
      const a = Math.round(q.W * 0.35), e = q.W - 4;
      for (const i of [0, 1, 2]) {
        const y = 2 + 3 * i, u = a - 2 * i;
        q.stroke([[3 + 5 * i, y], [u, y], [u + 5, y + 5], [e - 5 * (2 - i), y + 5]], 1, i === 1 ? LIT : PLATE);
        q.rect(e - 5 * (2 - i) - 1, y + 4, e - 5 * (2 - i) + 1, y + 6); q.rect(2 + 5 * i, y - 1, 4 + 5 * i, y + 1);
      }
      q.rect(4, 11, a - 8, 13); if (a > 16) q.rect(6, 12, a - 10, 12, LIT);
      if (q.W > 40) q.hatch(a + 14, 1, e - 3, 3, 5, 2);
    }),
    // a chip with its pins, and lines running out of it both ways
    q => {
      const e = q.w - 5;
      q.rect(0, 2, 7, 13); q.rect(0, 5, 4, 10, 0); q.rect(0, 6, 3, 9, LIT);
      if (q.w < 18) { q.rect(8, 7, q.w - 3, 8); return; }
      q.trace([[8, 8], [12, 8], [15, 5], [e, 5]], 1); q.node(e, 5);
      q.stroke([[8, 4], [10, 4], [12, 2], [e - 5, 2]], 1); q.stroke([[8, 11], [13, 11], [15, 13], [e - 3, 13]], 1);
      if (q.w > 28) { q.rect(e - 5, 12, e - 2, 14); q.squares(17, 9, Math.min(3, (e - 20) / 5 | 0)); }
    },
  ],
  hatch: [
    // hatching between two rails, round a lit mark
    q => {
      const e = q.w - 2;
      q.rect(0, 1, e, 1); q.rect(0, 14, e, 14);
      if (q.w > 12) q.hatch(12, 4, e, 11, 8, 4);
      for (let y = 3; y <= 12; y++) q.rect(0, y, Math.min(q.w - 2, 9) - Math.abs(y - 7.5 | 0) + 0, y);
      q.rect(0, 7, 4, 8, LIT);
    },
    // broad slanted blocks, the first few lit
    oneWay(q => { q.rect(2, 1, q.W - 3, 1); q.rect(2, 14, q.W - 3, 14); for (let y = 4; y <= 11; y++) for (let u = 2; u < q.W - 2; u++) { const a = u + y - 4; if (a % 10 < 6 && a > 8 && a - a % 10 + 6 < q.W - 1) q.set(u, y, a < 30 ? (y > 5 && y < 10 && a % 10 > 0 && a % 10 < 5 ? LIT : PLATE) : PLATE); } }),
    // a line that turns into slanted blocks
    oneWay(q => {
      const a = Math.round(q.W * 0.4), e = q.W - 3;
      q.trace([[4, 5], [a - 6, 5], [a, 11], [e, 11]]); q.node(4, 5);
      q.hatch(a + 3, 3, e, 7, 9, 6); q.rect(3, 10, a - 8, 12);
    }),
  ],
  chevrons: [
    // arrowheads pointing out from the middle, the first of each three lit
    q => {
      const e = q.w - 2;
      q.rect(0, 1, e, 1); q.rect(0, 14, e, 14);
      for (let y = 3; y <= 12; y++) for (let u = 0; u <= e; u++) { const a = u + Math.floor(Math.abs(y - 7.5)); if (a > 4 && a % 8 >= 4) q.set(u, y, (a >> 3) % 3 === 1 ? LIT : PLATE); }
      q.rect(0, 7, 1, 8);
    },
    // arrowheads all pointing one way
    oneWay(q => { q.rect(2, 1, q.W - 3, 1); q.rect(2, 14, q.W - 3, 14); for (let y = 3; y <= 12; y++) for (let u = 2; u < q.W - 2; u++) { const a = u + Math.floor(Math.abs(y - 7.5)); if (a > 5 && (a | 7) < q.W - 1 && a % 8 >= 4) q.set(u, y, (a >> 3) % 4 === 1 ? LIT : PLATE); } }),
    // groups of three, with a line that steps between them
    q => {
      const e = q.w - 5, g = Math.max(6, Math.round(q.w * 0.42));
      q.trace([[0, 4], [4, 4], [8, 8], [g + 2, 8]], 1); q.plate(3, 9, 12);
      for (let y = 3; y <= 12; y++) for (let i = 0; i < 3; i++) { const u = g + 6 * i + 5 - Math.floor(Math.abs(y - 7.5)); if (u + 2 < q.w - 1) q.rect(u, y, u + 2, y, i === 1 ? LIT : PLATE); }
      if (e > g + 24) { q.stroke([[g + 22, 8], [e, 8]], 1); q.node(e, 8); }
    },
  ],
  plates: [
    // a heavy plate hung from the top, a thin line stepping round under it
    q => {
      const e = q.w - 2, b = Math.round(q.w * 0.5);
      q.rect(0, 1, e, 1);
      q.plate(b, 1, 6);
      if (b > 8) q.rect(0, 3, b - 6, 4, LIT);
      if (q.w < 16) { q.rect(0, 12, e, 13); return; }
      q.stroke([[e, 7], [b + 5, 7], [b, 12], [0, 12]], 1);
      q.stroke([[e, 13], [b + 7, 13]], 2); 
      if (q.w > 20) q.hatch(b + 7, 3, e, 5, 4, 2);
      q.plate(Math.max(3, b - 9), 14, 15, 1);
    },
    // a slab that narrows to a line
    oneWay(q => {
      const a = Math.round(q.W * 0.45), e = q.W - 3;
      for (let y = 3; y <= 9; y++) q.rect(2, y, a - (y - 3), y); q.rect(5, 5, a - 9, 6, LIT);
      q.stroke([[a - 4, 3], [e, 3]], 2); q.stroke([[3, 13], [a - 4, 13], [a + 2, 7], [e, 7]], 1);
      q.hatch(a + 6, 10, e, 13, 5, 2);
    }),
    // two wings that meet in a point
    q => {
      const e = q.w - 2;
      for (let i = 0; i <= 6; i++) q.rect(i, 3 + i, Math.max(i + 3, e - 6 + i - 4), 3 + i);
      q.rect(e - 3, 3, e, 4); q.stroke([[0, 13], [4, 13], [8, 13], [e, 13]], 1); q.plate(3, 1, 3, -1, LIT);
      if (q.w > 14) q.rect(9, 5, e - 9, 6, LIT);
      if (q.w > 24) q.squares(e - 12, 10, 2);
    },
  ],
  gauge: [
    // a bar with pointed ends, and marks lit along it
    q => {
      const e = q.w - 2;
      for (let y = 2; y <= 13; y++) q.rect(0, y, e - Math.max(0, 5 - Math.min(y - 2, 13 - y)), y);
      if (q.w < 12) { q.rect(0, 7, 2, 8, LIT); return; }
      for (let y = 5; y <= 10; y++) for (let u = 4; u < e - 5; u++) if ((u + (y >> 1)) % 5 < 2) q.set(u, y, u < q.w * 0.6 ? LIT : 0);
      q.rect(0, 5, 1, 10, 0);
    },
    // a bar graph
    q => { const e = q.w - 3; q.rect(0, 14, e, 14); for (let i = 0; 3 * i + 1 <= e; i++) { const h = 2 + Math.round(9 * wave(i)); q.rect(3 * i, 13 - h, 3 * i + 1, 13); if (h > 5) q.rect(3 * i, 13 - h, 3 * i + 1, 14 - h, LIT); } },
    // a loading bar in a frame
    oneWay(q => {
      const e = q.W - 3;
      q.stroke([[6, 3], [e, 3], [e, 9], [e - 4, 13], [2, 13], [2, 7], [6, 3]], 1);
      for (let u = 5, i = 0; u + 2 < e - 4; u += 5, i++) q.rect(u, 6, u + 2, 10, u < q.W * 0.6 ? LIT : PLATE);
    }),
  ],
};
// ---- and two that a mix of tech designs leaves out
// a strand of an interlaced band: over the others where `over` is true, with a gap beside it there
function weave(q, strands, thick = 1.7, gap = 1.3) {
  for (let y = 0; y < q.H; y++) for (let u = 0; u < q.w; u++) {
    const near = strands.map(f => f(u + 0.5, y + 0.5)).filter(s => s.d < thick + gap).sort((a, b) => b.z - a.z);
    if (near.length && near[0].d < thick) q.set(u, y, PLATE); else if (near.length) q.set(u, y, 0);
  }
}
// how far (u, y) is from the curve y = f(u), looking along it
const offCurve = (f, u, y) => { let d = 99; for (let e = -4; e <= 4; e += 0.5) d = Math.min(d, Math.hypot(e, f(u + e) - y)); return d; };
BANDS.knot = [
  // two strands plaited, closed in a point at each end, with a light in every loop
  q => {
    const e = q.w - 2, n = Math.max(0, Math.round(e / 11 - 0.5)), P = e / (n + 0.5), wave = g => u => u > e ? 8 : 8 + g * 5.2 * Math.sign(Math.cos(Math.PI * u / P)) * Math.abs(Math.cos(Math.PI * u / P)) ** 0.75;
    weave(q, [1, -1].map(g => (u, y) => ({ d: offCurve(wave(g), u, y), z: g * (Math.floor(u / P) % 2 ? -1 : 1) })));
    for (let i = 0; i <= n; i++) { const u = Math.round(i * P); q.rect(u ? u - 1 : 0, 7, u, 8, LIT); }
  },
  // rings linked in a chain, a light in each
  q => {
    const s = 9.5, n = Math.max(0, Math.floor((q.w - 8) / s)), c = Array.from({ length: n + 2 }, (_, i) => i - 1).map(i => i * s);
    weave(q, c.map((m, i) => (u, y) => { const a = u - m; return { d: Math.abs(Math.hypot(a, y - 8) - 5.6), z: (y < 8) === (a > 0) ? 1 : 0 }; }), 1.4, 1.1);
    for (const m of c) if (m >= 0) q.rect(Math.max(0, Math.round(m) - 1), 7, Math.round(m), 8, LIT);
  },
  // three strands, between two thin lines
  oneWay(q => {
    const P = Math.max(1, Math.round((q.W - 4) / 21)), k = 2 * Math.PI * P / (q.W - 4), at = j => u => 8 + 4 * Math.sin(k * (u - 2) + 2 * Math.PI * j / 3);
    weave(q, [0, 1, 2].map(j => (u, y) => ({ d: offCurve(at(j), u, y), z: Math.sin(2 * (k * (u - 2) + 2 * Math.PI * j / 3)) })), 1.2, 1);
    for (const [x0, y0, x1, y1] of [[0, 0, q.W - 1, 2], [0, 13, q.W - 1, 15], [0, 0, 2, 15], [q.W - 3, 0, q.W - 1, 15]]) q.rect(x0, y0, x1, y1, 0);
    q.rect(1, 1, q.W - 2, 1); q.rect(1, 14, q.W - 2, 14); q.rect(1, 1, 1, 14); q.rect(q.W - 2, 1, q.W - 2, 14);
  }),
];
// Loading bars, each with how far it is: the number is written last, so it always reads the right way. full: 0 to 1
// (no room for the number on two blocks)
const after = q => q.W < 48 ? 2 : 21, FULL = [12, 27, 34, 41, 53, 59, 66, 72, 85, 90, 97], howFull = q => q.level ? FULL[q.level % FULL.length] / 100 : 0.35 + 0.55 * wave(q.W >> 4);
const loading = f => { oneWay(f); f.after = (q, turn) => { if (q.W < 48) return; const s = `${Math.round(100 * howFull(q))}%`, w = textWidth(s); const x = turn ? q.W - 3 - w : 3; for (let y = 0; y < 5; y++) for (let u = 0; u < w; u++) if (pixel(s, u, y)) q.px[x + u + q.W * (y + 5)] = PLATE; }; return f; };
BANDS.loading = [
  // blocks in a frame
  loading(q => {
    const a = after(q), e = q.W - 3; q.stroke([[a, 3], [e, 3], [e, 12], [a, 12], [a, 3]], 1);
    const n = Math.max(1, Math.floor((e - a - 2) / 4)); for (let i = 0; i < n; i++) q.rect(a + 2 + 4 * i, 5, a + 4 + 4 * i, 10, i < n * howFull(q) ? LIT : 0);
  }),
  // slanted blocks between two lines
  loading(q => {
    const a = after(q), e = q.W - 3; q.rect(a, 2, e, 2); q.rect(a, 13, e, 13);
    for (let y = 4; y <= 11; y++) for (let u = a; u <= e; u++) { const b = u - a + y - 4, i = Math.floor(b / 6); if (b >= 0 && b % 6 < 4 && 6 * i + 4 <= e - a + 1) q.set(u, y, 6 * i < (e - a - 6) * howFull(q) ? LIT : PLATE); }
  }),
  // a thin line with a mark that slides along a scale
  loading(q => {
    const a = after(q) + 1, e = q.W - 4, m = Math.round(a + (e - a) * howFull(q)); q.rect(a, 7, e, 8); q.rect(a, 7, m, 8, LIT);
    q.rect(m - 1, 4, m + 1, 11, LIT); for (let u = a; u <= e; u += 5) q.rect(u, 12, u, 13);
  }),
];
export const BAND_NAMES = Object.keys(BANDS), TECH_BANDS = BAND_NAMES.filter(b => b !== 'knot' && b !== 'loading');
// the design of a family ('mix': of all of them) for this number, as picture() has it
export function bandKind(name, n) {
  const all = name === 'mix' ? TECH_BANDS.flatMap(b => BANDS[b].map((_, i) => [b, i])) : BANDS[name].map((_, i) => [name, i]), [b, i] = all[n % all.length];
  return `band:${b}:${i}`;
}
export const bandCount = name => BANDS[name].length;
// does it run one way? Then its kind takes '<' at the end to run the other way, or '=' to run out from the middle
export const runsOneWay = kind => { const [a, b, c] = kind.split(':'); return a === 'own' || a === 'band' && !!BANDS[b][c].way; };

const PANELS = [
  // thick corners, joined by thin lines, with a hatched foot
  q => {
    const e = q.w - 4, f = q.H - 4, c = 6, l = Math.min(q.w >> 1, 16), v = Math.min(q.H >> 2, 14);
    q.stroke([[0, 3], [e - c, 3], [e, 3 + c], [e, f - c], [e - c, f], [0, f]], 1);
    q.stroke([[e - l, 4], [e - c, 4], [e - 1, 3 + c], [e - 1, 3 + v]], 3);
    q.stroke([[e - 1, f - v], [e - 1, f - c], [e - c, f - 1], [e - l, f - 1]], 3);
    q.trace([[e - l + 2, 4], [e - c, 4]], 1);
    if (q.w > 16) q.hatch(0, f - 6, e - l - 4, f - 3, 5, 2);
  },
  // a plate hung from the top, and one standing at the foot
  q => {
    const e = q.w - 4, f = q.H - 4, b = Math.round(q.w * 0.5), m = q.H >> 1;
    q.stroke([[0, 3], [e, 3], [e, m - 8], [e - 3, m - 5], [e - 3, m + 4], [e, m + 7], [e, f], [0, f]], 1);
    q.plate(b, 3, 8); q.rect(0, 5, b - 6, 6, LIT);
    for (let y = 0; y < 4; y++) q.rect(0, f - y, b - 4 - y, f - y);
    q.rect(e - 1, m - 3, e + 1, m + 2); q.rect(e, m - 2, e, m + 1, LIT);
    q.rect(e - 4, 3, e, 5); q.rect(e - 4, f - 2, e, f);
  },
  // two lines with the corners cut off, meeting in a point at the foot
  q => {
    const e = q.w - 4, f = q.H - 4, c = Math.min(10, q.w >> 1);
    q.stroke([[0, 3], [e - c, 3], [e, 3 + c], [e, f], [6, f], [0, f - 6]], 1);
    q.stroke([[0, 6], [e - c - 1, 6], [e - 3, 4 + c], [e - 3, f - 12]], 1);
    for (let i = 0; i <= c - 3; i++) q.rect(e - i + 1, 3, e, 3 + i > 3 + c - 4 ? 3 + c - 4 : 3 + i);
    q.hatch(e - 5, f - 9, e - 2, f - 3, 4, 2);
    for (let i = 0; i < 5; i++) q.rect(0, f - i, 4 - i, f - i, LIT);
    if (q.w > 16) q.trace([[0, 5], [Math.max(4, e - c - 6), 5]], 1);
  },
  // heavy hatched sides, joined by lines that step in towards the middle
  q => {
    const e = q.w - 3, f = q.H - 4, b = Math.round(q.w * 0.4), k = 8;
    q.stroke([[e - 5, 3], [b + 4, 3], [b, 7], [0, 7]], 2);
    q.stroke([[e - 5, f], [b + 4, f], [b, f - 4], [0, f - 4]], 2);
    q.rect(0, 3, Math.max(2, b - 5), 4); q.rect(0, 3, Math.max(1, b - 7), 3, LIT);
    q.stroke([[e, k], [e, f - k]], 1); q.stroke([[e - 5, 3], [e, k]], 2); q.stroke([[e - 5, f], [e, f - k]], 2);
    q.hatch(e - 4, 14, e - 2, f - 14, 5, 3);
    q.rect(e - 2, 11, e - 1, 12, LIT); q.rect(e - 2, f - 12, e - 1, f - 11, LIT);
  },
  // open corners: lines that stop at a lit mark, and plates half way up
  q => {
    const e = q.w - 4, f = q.H - 4, m = q.H >> 1, l = Math.min(12, q.w >> 1), v = Math.min(12, (q.H >> 2) + 2);
    q.stroke([[e - l, 3], [e - 5, 3], [e, 8], [e, 3 + v]], 2); q.stroke([[e - l, f], [e, f], [e, f - v]], 2);
    q.rect(e - l - 1, 2, e - l + 1, 4); q.rect(e - l, 3, e - l, 3, LIT); q.rect(e - 1, f - v - 1, e + 1, f - v + 1); q.rect(e, f - v, e, f - v, LIT);
    if (q.H > 40) { for (let y = m - 6; y <= m + 5; y++) { const t = Math.min(3, y - m + 6, m + 5 - y); q.rect(e - t + 1, y, e + 1, y); } q.rect(e, m - 3, e, m + 2, LIT); }
    if (q.w > 14) { q.plate(Math.min(8, e - l - 4), f - 3, f, 1); q.rect(0, 3, Math.max(1, e - l - 5), 3); }
  },
];
export const PANEL_COUNT = PANELS.length;
// (a plain double line, for hieroglyphs)
PANELS.push(q => { const e = q.w - 3, f = q.H - 3; q.stroke([[0, 2], [e, 2], [e, f], [0, f]], 2); if (q.H > 32 && q.w > 16) q.stroke([[0, 6], [e - 4, 6], [e - 4, f - 4], [0, f - 4]], 1); });

// ---------------------------------------------------------------- emblems, by distance from the middle
// u, v: across and up and down (without sign), y: down from the middle, r and a as a ring has them (a: 0 level to 1 upright)
const RINGS = [
  ({ r, a, R }) => r < 2.2 ? LIT : r > R - 1.2 ? PLATE : r > R - 5 && r < R - 2 ? (a > 0.62 || a < 0.38 ? PLATE : 0) : r > R * 0.42 && r < R * 0.42 + 1.8 ? LIT : 0,
  ({ r, a, R }) => r < 1.5 ? LIT : r > R - 3 ? (a > 0.3 && a < 0.8 ? PLATE : r > R - 1.2 ? PLATE : 0) : r > R - 6.5 && r < R - 4.6 ? LIT : r > R * 0.3 && r < R * 0.55 ? (a * 6 % 1 < 0.5 ? PLATE : 0) : 0,
  ({ r, a, R }) => r > R - 4 ? (a * 9 % 1 < 0.55 ? PLATE : 0) : r > R - 7.5 && r < R - 5.6 ? (a > 0.2 ? LIT : 0) : r < R * 0.36 && r > R * 0.36 - 3 ? PLATE : r < 1.5 ? LIT : 0,
  // hexagons: with heavy sides, round a cross, and three inside each other
  ({ u, v, R }) => { const h = Math.max(v, 0.87 * u + 0.5 * v) + R * 0.12; return h > R ? 0 : h > R - 1.4 ? PLATE : h > R - 5 && h < R - 2.4 && v < R * 0.45 ? PLATE : h > R * 0.45 && h < R * 0.45 + 1.8 ? LIT : h < R * 0.24 ? PLATE : 0; },
  ({ u, v, r, R }) => { const h = Math.max(u, 0.87 * v + 0.5 * u) + R * 0.12; return h > R ? 0 : h > R - 3 ? PLATE : r > R * 0.32 && r < R * 0.32 + 1.8 ? LIT : (u < 1 || v < 1) && r > R * 0.32 ? PLATE : r < 1.5 ? LIT : 0; },
  ({ u, v, R }) => { const h = Math.max(v, 0.87 * u + 0.5 * v) + R * 0.12; return h > R ? 0 : h > R - 1.6 ? PLATE : h > R - 5.4 && h < R - 3.4 ? (v > 2 ? PLATE : 0) : h > R - 9 && h < R - 7.2 ? LIT : 0; },
  // a sight: four corners round a ring
  ({ u, v, r, R }) => { const m = Math.max(u, v) + R * 0.12; return m <= R && m > R - 2.6 && Math.min(u, v) > R * 0.42 ? PLATE : r > R * 0.5 && r < R * 0.5 + 1.8 ? LIT : (u < 1 || v < 1) && r > R * 0.5 && r < R * 0.8 ? PLATE : r < 1.5 ? LIT : 0; },
  // a triangle in a triangle
  ({ u, y, R }) => { const w = y + R * 0.18, d = Math.max(w, 0.87 * u - 0.5 * w), n = R * 0.52; return d > n ? 0 : d > n - 2 ? PLATE : d < n - 4.4 && d > n - 6.2 ? LIT : d > n - 4.4 && w > n - 4.4 && u > R * 0.35 ? PLATE : 0; },
  // an orbit with three small planets
  ({ u, y, r, R }) => { const o = R - 3.4, p = Math.min(Math.hypot(u, y + o), Math.hypot(u - o * 0.87, y - o * 0.5)); return p < 1.7 ? LIT : p < 3.4 ? PLATE : p < 4.6 ? 0 : Math.abs(r - o) < 0.7 ? PLATE : r < R * 0.32 ? (r < R * 0.32 - 2 ? LIT : PLATE) : r > R * 0.52 && r < R * 0.52 + 1.2 ? PLATE : 0; },
  // a ring held at the sides, with an arc above and one below
  ({ u, v, r, a, R }) => r > R - 1.3 ? PLATE : r > R - 4 && a < 0.35 ? PLATE : r > R - 6 && r < R - 4.2 && a > 0.55 ? LIT : v < 1 && u < R * 0.4 ? PLATE : r < 2.6 ? PLATE : 0,
  // a dial
  ({ u, y, r, a, R }) => y > R * 0.55 ? 0 : r > R - 2 ? PLATE : r > R - 5.5 && r < R - 2.8 && a * 7 % 1 < 0.35 ? PLATE : u < 1 && y < 0 && r < R - 6 ? LIT : r < 2.6 ? PLATE : 0,
];
export const RING_COUNT = RINGS.length;
function ring(q, k, m, R) {
  for (let y = Math.floor(m - R - 5); y < m + R + 5; y++) for (let u = 0; u < q.w; u++) {
    const w = y + 0.5 - m, v = Math.abs(w), r = Math.hypot(u + 0.5, v), c = r <= R ? RINGS[k]({ r, a: Math.atan2(v, u + 0.5) * 2 / Math.PI, R, u: u + 0.5, v, y: w }) : 0;
    if (c) q.set(u, y, c); else if (k < 3 && r > R && r < R + 4 && (u < 1 || v < 1)) q.set(u, y, PLATE);    // (a tick at each quarter)
  }
}
// small ones, for one block: rows of a half, from the middle out. o a plate, * a line
const SMALL = [
  ['', 'ooooo', '....oo', '.....oo', '.**...oo', '.***...o', '.*o*...o'],                              // hexagon
  ['o', 'o', 'oooo', '...oo', '.....o', '.**..o', 'o**..ooo'],                                         // cross-hair
  ['', '..oooo', '.....o', '.....o', '***..o', '...*', '*..*'],                                         // corners
  ['', 'ooo', '...oo', '**...o', '..*..o', '...*..o', 'o..*..o'],                                      // rings
  ['', 'o', 'oo', '*oo', '**oo', '***oo', '****oo'],                                                  // diamond
  ['', 'oooooo', 'o....o', '......', '***..o', '***..o', '***..o'],                                   // chip
];
function small(q, k, y0 = 1) { SMALL[k].concat([...SMALL[k]].reverse()).forEach((row, y) => [...row].forEach((c, u) => { if (c !== '.') q.set(u, y0 + y, c === '*' ? LIT : PLATE); })); }
export const SMALL_COUNT = SMALL.length;

// hieroglyphs: 8 rows of 8 pixels each, as bits
const SIGNS = ['3c4242243c08083e08', '003c42995a24183c', '00006699996600ff', '1010387c10101010', '183c66c3c3663c18', '00183c7effff00ff', '0c1e1a0e0c1c3c7e', '3c3c18183c7e7e3c',
  '00003048848403fe', '10387cfe7cfe7c10', '66667e3c3c3c3c3c', '1818247e42427e00', '7e8181ff8181817e', '08183878183c7eff', '40e04048548850f0', '003c7e7e7e3c0000', '2070d85c0e071f3e', '1038541010101038']
  .map(h => h.slice(0, 16).match(/../g).map(b => parseInt(b, 16)));
export const SIGN_COUNT = SIGNS.length;
export const signAt = (n, u, y) => !!(SIGNS[n][y] >> u & 1);     // is this pixel of a sign inked? y from its top

// your own drawing (drawing.js) in the middle of a picture, each of its pixels k by k
function stamp(q, text, k) {
  const px = drawingPixels(text), x0 = (q.W - 16 * k) >> 1, y0 = (q.H - 16 * k) >> 1;
  for (let y = 0; y < 16 * k; y++) for (let x = 0; x < 16 * k; x++) { const c = px[Math.floor(x / k) + 16 * Math.floor(y / k)]; if (c) q.px[x0 + x + q.W * (y0 + y)] = ownInk(c); }
}
// ---------------------------------------------------------------- what else a panel may hold
const FILLS = {
  // your own drawing, as large as fits
  own(q, k) { stamp(q, k, Math.floor((Math.min(q.W, q.H) - 14) / 16)); },
  emblem(q, k) { const R = Math.min(q.w - 12, (q.H >> 1) - 14, 28); if (R >= 9) ring(q, k % RINGS.length, q.H / 2, R); },
  // circuit lines
  circuit(q, k) {
    const e = q.w - 12, t = 12, f = q.H - 13;
    if (q.w < 24) { q.stroke([[0, t], [0, f]], 1, LIT); q.node(0, t + 1); q.node(0, f - 1); return; }   // (too narrow for more)
    const n = Math.min(5, Math.floor(e / 6) + 1), y = i => Math.round(t + (f - t) * i);
    if (k % 3 === 0) {                                // rising from the foot, turning outwards, each to its own height
      for (let i = 0; i < n; i++) { const u = 1 + 4 * i, o = Math.min(e, 2 + 7 * i), b = y(0.72 - 0.08 * i), h = y([0.05, 0.4, 0.15, 0.5, 0.25][i]); q.stroke([[u, f], [u, b], [o, b - (o - u)], [o, Math.min(h, b - (o - u) - 3)]], 1, i % 2 ? PLATE : LIT); q.node(o, Math.min(h, b - (o - u) - 3), i % 2 ? PLATE : LIT); }
      q.rect(0, f, Math.min(e, 4 * n), f + 2);
    } else if (k % 3 === 1) {                         // a chip in the middle, lines running to the sides
      const m = q.H >> 1, c = Math.min(7, e - 6 < 5 ? 4 : 7);
      q.rect(0, m - c, c, m + c - 1); q.rect(0, m - c + 3, c - 3, m + c - 4, 0); q.rect(0, m - 2, Math.max(1, c - 5), m + 1, LIT);
      for (const [i, d] of [[0, 1], [1, 3]]) for (const g of [-1, 1]) {
        const a = m + g * (2 + 3 * i) - (g < 0 ? 1 : 0), r = Math.max(0, Math.min(3 + 4 * d, Math.min(e - c - 3, (q.H >> 1) - 18)));
        q.stroke([[c + 1, a], [c + 2, a], [c + 2 + r, a + g * r], [e, a + g * r]], 1, i ? PLATE : LIT); q.node(e, a + g * r, i ? PLATE : LIT);
      }
      if (q.H > 60) for (const g of [-1, 1]) { const a = g < 0 ? m - c - 1 : m + c; q.stroke([[2, a], [2, a + g * 6], [6, a + g * 10], [6, a + g * Math.max(12, (q.H >> 1) - c - 14)]], 1); q.node(6, a + g * Math.max(12, (q.H >> 1) - c - 14), PLATE); }
    } else {                                          // hanging from the top and standing on the foot, passing in the middle
      for (let i = 0; i < n; i++) { const u = 3 + 6 * i, d = i % 2, a = d ? f : t, b = y(d ? 0.35 + 0.05 * i : 0.62 - 0.05 * i), g = d ? -1 : 1, s = Math.min(3, Math.abs(b - a) >> 1), h = a + g * (Math.abs(b - a) >> 1); q.stroke([[u, a], [u, h], [u + (d ? -s : s), h + g * s], [u + (d ? -s : s), b]], 1, d ? PLATE : LIT); q.node(u + (d ? -s : s), b, d ? PLATE : LIT); q.rect(u - 1, a - 1, u + 1, a + 1); }
    }
  },
  // hieroglyphs in columns between thin lines, those of one half facing the other's
  glyphs(q, k) {
    const n = Math.max(1, Math.floor((q.w - 7) / 10)), rows = Math.floor((q.H - (q.H > 32 ? 14 : 10)) / 10), y0 = (q.H - 10 * rows + 2) >> 1;
    for (let i = 0; i < n; i++) {
      for (let r = 0; r < rows; r++) { const g = SIGNS[(k * 7 + i * 5 + r * 11 + (i * r) % 3) % SIGNS.length]; g.forEach((b, y) => { for (let u = 0; u < 8; u++) if (b >> u & 1) q.set(2 + 10 * i + u, y0 + 10 * r + y, PLATE); }); }
      if (i < n - 1) q.rect(10 * i + 10, y0, 10 * i + 10, y0 + 10 * rows - 3);
    }
    q.rect(0, y0, 0, y0 + 10 * rows - 3);
  },
  // a bar graph: whole bars, or stacks of short marks
  graph(q, k) {
    const e = q.w - 11, f = q.H - 12, h = Math.min(q.H - 26, 40);
    if (e < 8 || h < 10) return;
    q.rect(0, f + 1, e, f + 1);
    for (let i = 0; 5 * i + 3 <= e; i++) { const t = Math.round(h * (0.25 + 0.75 * wave(i + 3 * k))); for (let y = 0; y < t; y++) if (k % 2 || y % 3 < 2) q.rect(5 * i, f - y - 1, 5 * i + 3, f - y - 1, y > t - 4 ? LIT : PLATE); }
  },
};

// ---------------------------------------------------------------- pillars and doorways
// a face of a pillar: a channel of light that opens into a plate at the head, the foot and between
function column(q) {
  const f = q.H - 1, n = Math.max(1, Math.round(q.H / 40)), mid = Array.from({ length: n - 1 }, (_, i) => Math.round((i + 1) * q.H / n));
  q.rect(0, 2, 1, f - 2);
  for (const [y0, y1] of [[2, 11], [f - 11, f - 2], ...mid.map(y => [y - 7, y + 6])]) for (let y = y0; y <= y1; y++) q.rect(0, y, Math.min(5, 1 + Math.min(y0 < 3 ? 9 : y - y0, y1 > f - 3 ? 9 : y1 - y)), y);
  q.rect(0, 5, 0, f - 5, LIT);
  for (let i = 0; i < n; i++) { const a = i ? mid[i - 1] + 9 : 14, b = i < n - 1 ? mid[i] - 10 : f - 14; if (b - a > 6) q.hatch(4, a, 5, b, 4, 2); q.rect(6, a - 1, 6, b + 1); }
}
const COLUMNS = [column,
  // circuit lines that part and meet again, with a stop where they do
  q => {
    const f = q.H - 3, n = Math.max(1, Math.round(q.H / 28)), at = i => Math.round(2 + (f - 2) * i / n);
    for (let i = 0; i < n; i++) { const a = at(i), b = at(i + 1); if (b - a < 16) { q.trace([[0, a], [0, b]], 1); continue; } q.trace([[0, a + 2], [4, a + 6], [4, b - 6], [0, b - 2]], 1); if (b - a > 22) { q.rect(0, a + 9, 0, b - 9); } }
    for (let i = 0; i <= n; i++) { const y = Math.max(3, Math.min(q.H - 4, at(i))); q.plate(2, y - 2, y + 2, 0); q.rect(0, y - 1, 1, y + 1, LIT); }
  },
  // arrowheads rising between two rails
  q => { q.rect(6, 2, 6, q.H - 3); for (let y = 3; y < q.H - 3; y++) for (let u = 0; u < 5; u++) { const a = q.H - y + 40 - u; if (a % 7 < 3) q.set(u, y, Math.floor(a / 7) % 3 === 0 ? LIT : PLATE); } },
  // small emblems one above another, joined by a line
  q => {
    const n = Math.max(1, Math.floor(q.H / 32)), at = i => Math.round((i + 0.5) * q.H / n) - 7;
    q.rect(0, 2, 0, q.H - 3); q.rect(0, 2, 4, 3); q.rect(0, q.H - 4, 4, q.H - 3);
    for (let i = 0; i < n; i++) { q.rect(0, at(i) - 2, 7, at(i) + 15, 0); small(q, (i + n) % SMALL.length, at(i)); }
  },
];
export const COLUMN_COUNT = COLUMNS.length;
// over a doorway: wings that rise to a crest in the middle
function crest(q) {
  const e = q.w - 2, b = Math.round(q.w * 0.4);
  q.stroke([[e, 13], [b + 6, 13], [b, 7], [0, 7]], 2);
  q.plate(b - 4, 9, 13);
  q.rect(0, 11, Math.max(2, b - 10), 11, LIT);
  q.hatch(b + 7, 8, e - 1, 10, 4, 2);
  q.plate(2, 3, 5, 1);
  q.stroke([[e, 5], [b + 1, 5], [b - 2, 2], [5, 2]], 1);
}

const CRESTS = [crest,
  // a line with a peak
  q => { const e = q.w - 2; q.stroke([[e, 12], [9, 12], [0, 3]], 2); q.plate(2, 9, 13, 1); q.rect(0, 11, 3, 12, LIT); q.stroke([[e - 4, 9], [12, 9]], 1); q.rect(e - 2, 8, e, 9); },
  // a small emblem between two circuit lines
  (q, k) => { const e = q.w - 5; small(q, k % SMALL.length); q.trace([[10, 8], [Math.max(12, e - 12), 8], [Math.max(12, e - 12) + 4, 12], [e, 12]], 1); q.node(e, 12); q.stroke([[11, 4], [e - 3, 4]], 1); q.hatch(Math.max(13, e - 9), 2, e - 1, 5, 4, 2); },
];
export const CREST_COUNT = CRESTS.length;

// ---------------------------------------------------------------- one design for a whole wall: panels, and lines that run out of them
// Each runs from a panel's side (u 0) for n sixteenths, m the middle line. joined: on to the line of the next panel, else it stops.
const LINKS = [
  // a circuit line that steps down, and a shorter one above
  (q, n, m, joined) => {
    const a = Math.round(n * 0.35);
    if (joined) { q.trace([[0, m], [a, m], [a + 5, m + 5], [n, m + 5]]); q.stroke([[0, m - 4], [a, m - 4], [a + 3, m - 1], [n, m - 1]], 1); return; }
    q.trace([[0, m], [a, m], [a + 6, m + 6], [n - 4, m + 6]]); q.node(n - 4, m + 6);
    if (n > 24) { const b = Math.round(n * 0.7); q.stroke([[0, m - 4], [a, m - 4], [a + 4, m - 8], [b, m - 8]], 1); q.node(b, m - 8, PLATE); q.squares(a + 8, m - 1, Math.min(3, (b - a - 8) / 5 | 0)); }
  },
  // three thin lines that part, each to its own length
  (q, n, m, joined) => {
    const a = Math.max(4, Math.round(n * 0.25));
    for (const i of [-1, 0, 1]) {
      const y = m + 3 * i, e = joined ? n : n - 4 - (i ? Math.round(n * (i < 0 ? 0.35 : 0.18)) : 0), k = i ? PLATE : LIT;
      q.stroke(i ? [[0, y], [a, y], [a + 4, y + 4 * i], [Math.max(a + 4, e), y + 4 * i]] : [[0, y], [e, y]], 1, k);
      if (!joined) q.node(Math.max(a + 4, e), y + 4 * i, k);
    }
  },
  // a heavy plate that narrows to a lit line
  (q, n, m, joined) => {
    const a = Math.round(n * 0.45), e = joined ? n : n - 4;
    for (let y = -4; y <= 4; y++) q.rect(0, m + y, a - Math.abs(y), m + y);
    q.rect(2, m, a - 6, m, LIT); q.trace([[a, m], [e, m]], 1);
    if (!joined) q.node(e, m);
    if (n > 28) q.hatch(a + 4, m - 7, e - 6, m - 4, 5, 2);
  },
];
export const LINK_COUNT = LINKS.length;
// parts: 'p<col>-<cols>-<fill>-<n>' a panel (fill may be empty), 'l<col>-<cols>-<dir>' lines from a panel on its left (1), on its right (-1) or both (0)
function wall(q, frame, link, parts) {
  const m = q.H >> 1, put = (r, at, w, back) => { for (let y = 0; y < q.H; y++) for (let u = 0; u < w; u++) { const k = r.px[u + r.W * y]; if (k) q.px[(back ? at - 1 - u : at + u) + q.W * y] = k; } };
  for (const s of parts.split('_')) {
    const [c, n, a, k] = s.slice(1).split('-');
    if (s[0] === 'l') {
      const w = 16 * n, half = a === 'both' ? w >> 1 : w, r = pen(half, q.H, true);
      LINKS[link](r, half, m, a === 'both');
      if (a !== 'left') put(r, 16 * c, half);
      if (a !== 'right') put(r, 16 * (+c + +n), half, true);
      continue;
    }
    const r = pen(16 * n, q.H);
    PANELS[frame](r); if (a) FILLS[a](r, a === 'own' ? k : +k);
    // (where the lines leave it)
    for (const t of parts.split('_')) if (t[0] === 'l') { const [d, l, way] = t.slice(1).split('-'); if (way !== 'right' && +d + +l === +c || way !== 'left' && +d === +c + +n) { r.rect(r.w - 8, m - 4, r.w - 3, m + 4); r.rect(r.w - 2, m - 2, r.w - 1, m + 2); r.rect(r.w - 6, m - 2, r.w - 5, m + 2, LIT); break; } }
    put(r, 16 * c, 16 * n);
  }
}

// ---------------------------------------------------------------- a room's sign
export const LETTER = 3;                            // a pixel of its name
// A board `cols` by `rows` blocks (1 or 2 high) with cut corners. emblem: which small one fills its first block, or -1.
// lines: the name, [{ s, x, y (down to its top row), h (how high), serif }]
export function board(cols, rows, emblem, lines) {
  const ink = []; for (const { s, x, y, h, serif } of lines) for (let r = 0; r < h; r++) for (let u = 0; u < 16 * cols - x; u++) if (pixel(s, u, r, h, serif)) ink.push([x + u, y + r]);
  // (its cut corners stay clear of the name)
  const q = pen(16 * cols, 16 * rows, true), { W, H } = q, from = emblem < 0 ? 0 : 16;
  let cut = rows > 1 ? 6 : 4;
  while (cut > 1 && ink.some(([x, y]) => x + 2 > W - 2 - Math.max(0, cut - (y - 2)) || x - 2 < 1 + Math.max(0, cut - (H - 3 - y)))) cut--;
  for (let y = 1; y < H - 1; y++) q.rect(1 + Math.max(0, cut - (H - 2 - y)), y, W - 2 - Math.max(0, cut - (y - 1)), y);
  if (emblem >= 0) {
    const top = (H >> 1) - 7;
    SMALL[emblem % SMALL.length].concat([...SMALL[emblem % SMALL.length]].reverse()).forEach((row, y) => [...row].forEach((c, u) => { if (c !== '.') { q.set(9 + u, top + y, LIT); q.set(8 - u, top + y, LIT); } }));
    if (rows > 1) { q.rect(3, 3, 14, 3, LIT); q.rect(3, 5, 7, 5, LIT); q.rect(9, H - 4, 14, H - 4, LIT); q.rect(12, H - 6, 14, H - 6, LIT); }
  }
  if (rows > 1) {
    // the head: a bar with a slanted end, a thin line and small marks
    const a = from + 3, b = Math.round(from + (W - from) * 0.45), e = W - 10;
    for (let y = 0; y < 3; y++) q.rect(a, 3 + y, b - y, 3 + y, LIT);
    q.rect(b + 2, 3, e - 7, 3, LIT);
    for (const u of [e - 5, e - 1]) q.rect(u, 3, u + 1, 4, LIT);
    if (lines.length < 2) {
      // the foot: a circuit line that steps up, and hatching
      const f = Math.max(from + 4, cut + 3), m = Math.round((f + W) / 2);
      q.stroke([[f, 28], [m - 2, 28], [m + 2, 24], [W - 7, 24]], 1, LIT);
      for (const [u, y] of [[f, 28], [W - 6, 24]]) q.rect(u - 1, y - 1, u + 1, y + 1, LIT);
      q.hatch(m + 4, 27, W - 5, 28, 4, 2, LIT);
    }
  } else {
    if (emblem >= 0) q.rect(from, 3, from, 12, LIT); else q.rect(1, 1, 2, H - 2 - cut, LIT);
  }
  for (const [x, y] of ink) q.set(x, y, LETTER);
  return q;
}

// The base's name in large letters, in a frame with a line that may be lit. line: { s, x, y, h, serif }
export function marquee(cols, rows, line) {
  const q = pen(16 * cols, 16 * rows, true), { W, H } = q, cut = 7;
  const inset = (d, k) => { const c = cut - (d >> 1); for (let y = d; y < H - d; y++) q.rect(d + Math.max(0, c - (y - d)), y, W - 1 - d - Math.max(0, c - (H - 1 - d - y)), y, k); };
  inset(0, PLATE); inset(2, LIT); inset(3, PLATE);
  // short marks beside the name, and plates on the frame's cut corners
  const m = H >> 1;
  for (const i of [-1, 0, 1]) { const l = i ? 2 : 4; q.rect(6, m + 4 * i - 1, 5 + l, m + 4 * i, LIT); q.rect(W - 6 - l, m + 4 * i - 1, W - 7, m + 4 * i, LIT); }
  for (let i = 0; i < 6; i++) { q.rect(W - 7 - (5 - i), 5 + i, W - 7, 5 + i, i > 3 ? PLATE : LIT); q.rect(6, H - 6 - i, 6 + 5 - i, H - 6 - i, i > 3 ? PLATE : LIT); }
  const { s, x, y, h, serif } = line;
  for (let r = 0; r < h; r++) for (let u = 0; u < W - x; u++) if (pixel(s, u, r, h, serif)) q.set(x + u, y + r, LETTER);
  return q;
}

// ---------------------------------------------------------------- floor medallions, the same from all four sides
// f: { u, v (across and along, without sign), r, a (0 on one axis to 1 on the other), R }
const between = (r, a, b) => r >= a && r < b;
const MEDALS = [
  // rings with ticks round a hub
  ({ u, v, r, a, R }) => r < 2 ? LIT : r < 5 ? PLATE : between(r, R - 3, R) ? PLATE : between(r, R - 8, R - 5) ? (Math.abs(a * Math.round(R / 5) % 1 - 0.5) < 0.26 ? PLATE : 0) : between(r, R * 0.68 - 1, R * 0.68 + 1) ? LIT
    : between(r, R * 0.68 - 4, R * 0.68 - 3) ? PLATE : between(r, R * 0.32 - 2, R * 0.32) ? PLATE : between(r, R * 0.32, R * 0.68 - 4) && Math.min(u, v) < 1 ? PLATE : between(r, R * 0.32, R * 0.5) && Math.abs(u - v) < 1.5 ? LIT : 0,
  // a compass rose
  ({ u, v, r, a, R }) => {
    const L = R * 0.8, m = Math.max(u, v), n = Math.min(u, v), w = R * 0.17, p = (u + v) * 0.7071, o = Math.abs(u - v) * 0.7071, K = R * 0.52;
    if (r < 1.8) return LIT;
    if (n < w * (1 - m / L) && m > n) return n < 1 && m < L - 5 ? LIT : PLATE;
    if (o < w * 0.85 * (1 - p / K)) return o > w * 0.85 * (1 - p / K) - 1.5 ? PLATE : 0;
    return between(r, R - 2, R) ? PLATE : between(r, R - 6, R - 4) ? (Math.abs(a * Math.max(4, Math.round(R / 6)) % 1 - 0.5) < 0.31 ? PLATE : 0) : between(r, R * 0.62, R * 0.62 + 2) ? LIT : 0;
  },
  // planets on their orbits
  ({ u, v, r, R }) => {
    const s = 2 + R * 0.05;
    for (const [d, px, py] of [[0.38, 1, 0], [0.38, 0, 1], [0.64, 0.7071, 0.7071], [0.9, 1, 0], [0.9, 0, 1]]) { const c = Math.hypot(u - px * d * R, v - py * d * R); if (c < s - 1.5) return LIT; if (c < s) return PLATE; if (c < s + 1.6) return 0; }
    return r < R * 0.13 ? LIT : r < R * 0.13 + 2 ? PLATE : between(r, R * 0.38 - 0.7, R * 0.38 + 0.7) || between(r, R * 0.9 - 1, R * 0.9 + 1) ? PLATE : between(r, R * 0.64 - 1, R * 0.64 + 1) ? LIT : 0;
  },
  // squares set in each other, with cut corners
  ({ u, v, r, R }) => {
    const h = Math.max(u, v, (u + v) * 0.72) + R * 0.04, d = u + v;
    return r < 2 ? LIT : between(h, R - 2, R) ? PLATE : between(h, R - 6, R - 4) ? (Math.min(u, v) < R * 0.3 ? PLATE : 0) : between(d, R * 0.86 - 1.4, R * 0.86 + 1.4) ? LIT : between(d, R * 0.7 - 1, R * 0.7 + 1) ? PLATE
      : between(Math.max(u, v), R * 0.26 - 2, R * 0.26) ? PLATE : Math.max(u, v) < R * 0.12 ? PLATE : 0;
  },
  // a sun: rays between two rings
  ({ r, a, R }) => { const k = Math.max(3, Math.round(R / 14)), t = Math.abs((a * k) % 1 - 0.5) * 2, f = (r - R * 0.34) / (R * 0.48); return r < R * 0.16 ? PLATE : between(r, R * 0.22, R * 0.22 + 2) ? LIT : between(r, R * 0.34 - 2, R * 0.34) ? PLATE : f > 0 && f < 1 && t < 0.85 * (1 - f) ? PLATE : between(r, R * 0.86, R * 0.86 + 1.6) ? LIT : between(r, R - 2.5, R) ? PLATE : 0; },
];
// circuit lines running out of a chip in the middle: drawn in one quarter, and turned
function chipMedal(q, R) {
  const e = Math.round(R) - 4, c = Math.max(5, Math.round(R * 0.2)), cx = q.w, cy = q.H >> 1, n = Math.max(1, Math.min(4, Math.floor(R / 14))), t = pen(2 * (e + 4), e + 4);
  t.rect(0, 0, c, c); t.rect(0, 0, c - 3, c - 3, 0); t.rect(0, 0, 1, 1, LIT);
  for (let i = 0; i < n; i++) {
    const o = 1 + 3 * i, a = c + 3 + 3 * (n - i), s = Math.min(3 + 4 * i, Math.round(R * 0.4)), far = Math.round(Math.min(e, Math.sqrt(Math.max(0, e * e - (o + s) ** 2)))), k = i % 2 ? PLATE : LIT;
    if (far < a + s + 3) continue;
    t.stroke([[c + 2, o], [a, o], [a + s, o + s], [far, o + s]], 1, k); t.node(far, o + s, k);
  }
  for (let v = 0; v < e + 4; v++) for (let u = 0; u < e + 4; u++) {
    const p = (a, b) => t.px[t.w + a + t.W * b], k = p(u, v) || p(v, u) || (between(Math.hypot(u, v), R - 1.6, R) ? PLATE : 0);
    if (k) for (const x of [cx + u, cx - 1 - u]) for (const y of [cy + v, cy - 1 - v]) if (x >= 0 && y >= 0 && x < q.W && y < q.H) q.px[x + q.W * y] = k;
  }
}
export const MEDAL_COUNT = MEDALS.length + 1;
function medal(q, k) {
  const R = Math.min(q.W, q.H) / 2 - 1;
  if (k === MEDALS.length) { chipMedal(q, R); return; }
  for (let y = 0; y < q.H; y++) for (let u = 0; u < q.w; u++) { const v = Math.abs(y + 0.5 - q.H / 2), r = Math.hypot(u + 0.5, v); if (r < R + 1) q.set(u, y, MEDALS[k]({ u: u + 0.5, v, r, a: Math.atan2(v, u + 0.5) * 2 / Math.PI, R })); }
}

// ---------------------------------------------------------------- screens: a dark display in a frame
// The pixels of a board or a screen: PLATE its dark ground, LIT the room's colour, LETTER white, and
export const AMBER = 4, FRAME = 5, TINTS = 6;       // (from TINTS on: the colours its place gives)
// what is on it, drawn from the left inside [0, w) by [0, h)
const SCREENS = [
  // a curve over a grid, and a column of status lights
  (q, X, Y, w, h) => {
    const g = w - 11;
    for (let y = h - 1; y >= 0; y -= 6) for (let x = 0; x < g; x += 3) q.set(X + x, Y + y, FRAME);
    let was = null;
    for (let x = 0; x < g; x++) { const y = Math.round((h - 3) * (0.5 - 0.3 * Math.sin(x * 0.17) - 0.17 * Math.sin(x * 0.41 + 1))); for (let t = Math.min(was ?? y, y); t <= Math.max(was ?? y, y) + 1; t++) q.set(X + x, Y + t, LIT); was = y; }
    for (let y = 0, i = 0; y + 3 <= h; y += 5, i++) { q.rect(X + w - 8, Y + y, X + w - 6, Y + y + 2, i % 4 === 2 ? AMBER : LIT); q.rect(X + w - 4, Y + y + 1, X + w - 1 - i % 2, Y + y + 1, LETTER); }
  },
  // lines of text beside a bar graph
  (q, X, Y, w, h) => {
    const a = Math.round(w * 0.48);
    for (let y = 0, i = 0; y + 1 < h; y += 4, i++) { q.rect(X, Y + y, X + 1, Y + y + 1, i % 5 === 3 ? AMBER : LIT); const l = Math.round((a - 8) * (0.45 + 0.55 * wave(i))); q.rect(X + 4, Y + y, X + 4 + l, Y + y + 1, LETTER); if (l > 8) q.rect(X + 4 + (l >> 1), Y + y, X + 5 + (l >> 1), Y + y + 1); }
    q.rect(X + a + 1, Y + h - 1, X + w - 1, Y + h - 1, FRAME);
    for (let x = a + 2, i = 0; x + 3 <= w; x += 5, i++) { const t = Math.round((h - 3) * (0.25 + 0.75 * wave(i + 4))); q.rect(X + x, Y + h - 2 - t, X + x + 2, Y + h - 3, i % 4 === 1 ? AMBER : LIT); }
  },
  // tanks, each filled to its own height, over a row of status lights
  (q, X, Y, w, h) => {
    const n = Math.max(2, Math.floor((w + 3) / 12)), t = (w - 3 * (n - 1)) / n, b = h - 5;
    for (let i = 0; i < n; i++) {
      const a = X + Math.round(i * (t + 3)), e = X + Math.round(i * (t + 3) + t) - 1, top = Y + Math.round((b - 5) * (1 - 0.25 - 0.65 * wave(i * 2 + 1))) + 2;
      q.rect(a, Y, e, Y + b - 1, LETTER); q.rect(a + 1, Y + 1, e - 1, Y + b - 2); q.rect(a + 2, top, e - 2, Y + b - 3, i % 3 === 1 ? AMBER : LIT);
      for (let y = Y + 5; y < Y + b - 4; y += 4) q.set(e - 1, y, LETTER);
      q.rect(a, Y + h - 3, a + 1, Y + h - 2, i % 3 === 1 ? AMBER : LIT); q.rect(a + 3, Y + h - 3, e, Y + h - 3, FRAME);
    }
  },
];
// (the same from the left as from the right: these two hang in the middle of a wall)
const EVEN = [
  // a radar
  (q, X, Y, w, h) => {
    const R = Math.min(w, h) / 2, cx = X + w / 2, cy = Y + h / 2;
    for (let y = Y; y < Y + h; y++) for (let x = X; x < X + w; x++) { const u = Math.abs(x + 0.5 - cx), v = y + 0.5 - cy, r = Math.hypot(u, v), k = r < 1.6 ? LETTER : r > R - 1.3 && r <= R ? LIT : Math.abs(r - R * 0.55) < 0.6 ? FRAME : r < R && (u < 1 && v < 0 || Math.abs(u + v) < 0.8 && v < 0) ? LIT : Math.hypot(u - R * 0.55, v - R * 0.35) < 1.5 ? AMBER : 0; if (k) q.set(x, y, k); }
    const side = Math.floor((w - 2 * R) / 2) - 3;
    if (side > 4) for (let y = 1, i = 0; y + 1 < h; y += 4, i++) { const l = Math.max(3, Math.round(side * (0.4 + 0.6 * wave(i + 2)))), k = i % 4 === 2 ? AMBER : i % 2 ? LETTER : LIT; q.rect(X, Y + y, X + l - 1, Y + y + 1, k); q.rect(X + w - l, Y + y, X + w - 1, Y + y + 1, k); }
  },
  // a reactor: a hexagon fed by pipes from both sides
  (q, X, Y, w, h) => {
    const R = h / 2, cx = X + w / 2, cy = Y + h / 2;
    for (let y = Y; y < Y + h; y++) for (let x = X; x < X + w; x++) {
      const u = Math.abs(x + 0.5 - cx), v = Math.abs(y + 0.5 - cy), d = Math.max(v, 0.87 * u + 0.5 * v), e = w / 2;
      let k = d > R ? 0 : d > R - 1.6 ? LETTER : d < R * 0.32 ? AMBER : d > R * 0.55 && d < R * 0.55 + 1.6 ? LIT : 0;
      if (d > R + 1 && u < e) { if (Math.abs(v - 1) < 1 && u < e - 5) k = LIT; else if (u > e - 6 && v < 4) k = u > e - 5 && u < e - 1 && v < 3 ? AMBER : FRAME; else if (Math.abs(v - R * 0.7) < 1 && u > R * 1.2) k = LETTER; }
      if (k) q.set(x, y, k);
    }
  },
];
export const SCREEN_COUNT = [SCREENS.length, EVEN.length];
// the dark ground of a display with cut corners, in a frame
function display(q) {
  const { W, H } = q, cut = 5;
  for (const [d, k] of [[0, FRAME], [2, PLATE]]) for (let y = d; y < H - d; y++) { const c = Math.max(0, cut - (d >> 1) - Math.min(y, H - 1 - y) + d); q.rect(d + c, y, W - 1 - d - c, y, k); }
  return q;
}
// A screen `cols` by `rows` blocks. way: '' or '<' (the other way round), or '=' for one in the middle of its wall
export function screen(cols, rows, n, way) {
  const q = display(pen(16 * cols, 16 * rows, true)), { W, H, px } = q, list = way === '=' ? EVEN : SCREENS;
  q.rect(7, 4, 12, 4, LIT); q.rect(W - 13, 4, W - 8, 4, LIT);
  list[n % list.length](q, 6, 8, W - 12, H - 14);
  if (way === '<') { const was = px.slice(); for (let i = 0; i < px.length; i++) { const x = i % W; px[i] = was[i - x + W - 1 - x]; } }
  return q;
}
// an arrow on a board, 5 by 5: ahead, right, back or left
const ARROW = ['..#..', '.###.', '#.#.#', '..#..', '..#..'];
const arrow = (q, x, y, dir) => { for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) if (ARROW[[v, 4 - u, 4 - v, u][dir]][[u, v, u, v][dir]] === '#') q.set(x + u, y + v, AMBER); };
// The list of rooms: title, and `list` of { s (its name), dir (0 ahead, 1 right, 2 back, 3 left), x (of its arrow), row } (lettering.js fillList)
export function directory(cols, rows, title, list) {
  const q = display(pen(16 * cols, 16 * rows, true)), { W } = q;
  const write = (s, x, y, k) => { for (let r = 0; r < 5; r++) for (let u = 0; u < W - x - 2; u++) if (pixel(s, u, r)) q.set(x + u, y + r, k); };
  write(title, 8, 5, LIT); q.rect(6, 12, W - 7, 12, LIT);
  list.forEach(({ s, dir, x, row }) => { const y = 16 + 7 * row; arrow(q, x, y, dir); write(s, x + 7, y, LETTER); });
  return q;
}
// A direction sign: up to two names on each block of its height, { s, dir }, each after its arrow. lit: the names in the line's light
export function pointers(cols, rows, list, lit) {
  const q = pen(16 * cols, 16 * rows, true), { W, H } = q, step = 7, y0 = (H - (step * list.length - 2)) >> 1;
  for (const [d, k] of [[0, FRAME], [1, PLATE]]) for (let y = d; y < H - d; y++) { const c = Math.max(0, 2 - Math.min(y, H - 1 - y) + d); q.rect(d + c, y, W - 1 - d - c, y, k); }
  list.forEach(({ s, dir }, i) => { const y = y0 + step * i; arrow(q, 4, y, dir); for (let r = 0; r < 5; r++) for (let u = 0; u < W - 15; u++) if (pixel(s, u, r)) q.set(12 + u, y + r, lit ? LIT : LETTER); });
  return q;
}
// The map of a floor: at(x, y): what is there, x and y from 0 to 1 across the board's face: 0 nothing, else the pixel.
// w, l: how wide and high the floor is, as the board shows it. here: [x, y] of the board itself
export function floorMap(cols, rows, w, l, at, here) {
  const q = display(pen(16 * cols, 16 * rows, true)), { W, H } = q, s = Math.min((W - 10) / w, (H - 10) / l), x0 = (W - w * s) / 2, y0 = (H - l * s) / 2;
  const cell = (x, y) => at(Math.floor((x + 0.5 - x0) / s), Math.floor((y + 0.5 - y0) / s));
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
    const a = cell(x, y), b = cell(x - 1, y), c = cell(x, y - 1);
    // (where the walls are too thin to show, a gap between two rooms stands for them)
    if (a && (a.id === (b?.id ?? a.id) && a.id === (c?.id ?? a.id))) q.set(x, y, a.k);
  }
  const hx = Math.round(x0 + here[0] * s), hy = Math.round(y0 + here[1] * s);
  q.rect(hx - 2, hy - 2, hx + 2, hy + 2, PLATE); q.rect(hx - 1, hy - 1, hx + 1, hy + 1, AMBER);
  return q;
}

const made = new Map();
// The picture of this kind, `cols` by `rows` blocks: { W, H, px }. 'band:<family>:<n>' (one block long: a small emblem), with '<' or '=' after it
// (runsOneWay; a loading bar may have a third number, for how full it is), 'own:<drawing>' (drawing.js, again on every block), 'medal:<n>', 'panel:<n>', 'panel:<n>:<fill>:<n>', 'column:<n>', 'crest:<n>:<emblem>' or 'wall:<panel>:<lines>:<parts>' (wall).
export function picture(kind, cols, rows) {
  const key = `${kind}|${cols}|${rows}`;
  if (!made.has(key)) {
    if (made.size > 400) made.clear();
    let turn = /[<=]$/.test(kind) ? kind.slice(-1) : ''; const [a, b, c, d] = kind.replace(/[<=]$/, '').split(':');
    const f = a === 'band' && (cols > 1 || b === 'knot') ? BANDS[b][cols > 1 ? c : c % 2] : null, q = pen(16 * cols, 16 * rows, !!f && f.way);
    q.level = +d || 0;                                                     // (which number a loading bar shows)
    if (turn === '=' && f && f.after) turn = '';                          // (a bar with a number runs one way, wherever it is)
    if (f) f(q);
    else if (a === 'band') small(q, (BAND_NAMES.indexOf(b) + +c) % SMALL.length);
    else if (a === 'panel') { PANELS[b % PANELS.length](q); if (c) FILLS[c](q, c === 'own' ? d : +d); }
    else if (a === 'own') { const p = drawingPixels(b); for (let i = 0; i < q.px.length; i++) q.px[i] = ownInk(p[(i % q.W & 15) + 16 * ((i / q.W | 0) & 15)]); }
    else if (a === 'medal' && b === 'own') stamp(q, c, Math.floor(Math.min(q.W, q.H) / 16));
    else if (a === 'wall') wall(q, b % PANELS.length, c % LINKS.length, d);
    else if (a === 'medal') medal(q, b % MEDAL_COUNT);
    else if (a === 'column') COLUMNS[b % COLUMNS.length](q);
    else CRESTS[b % CRESTS.length](q, +c || 0);
    if (turn && (a === 'own' || f && f.way)) { const { W, px } = q, was = px.slice(); for (let i = 0; i < px.length; i++) { const x = i % W; if (turn === '<' || x >= W / 2) px[i] = was[i - x + W - 1 - x]; } }
    if (f && f.after) f.after(q, turn);
    made.set(key, q);
  }
  return made.get(key);
}
