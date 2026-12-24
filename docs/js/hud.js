// Futuristic line work for walls, pillars and doorways, as on instrument displays: angled lines, plates with cut
// corners, hatching, chevrons, gauges and rings. Each design is a picture in sixteenths of a block that runs over
// several blocks and is the same from the left as from the right, so mirrored plans stay mirrored. carving.js cuts it
// into the blocks. Plain JavaScript, no browser APIs: the in-game mod runs it too.
export const PLATE = 1, LIT = 2;                    // a pixel: 0 the block itself, a plate, or a line that may be lit

// A picture W by H, drawn in halves: u counts out from the middle, y down from the top.
function pen(W, H) {
  const px = new Uint8Array(W * H), w = W >> 1;
  const set = (u, y, k) => { if (u < 0 || y < 0 || u >= w || y >= H) return; px[w + u + W * y] = k; px[w - 1 - u + W * y] = k; };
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
  // slanted stripes, leaning towards the middle
  const hatch = (u0, y0, u1, y1, step = 6, on = 3, k = PLATE) => { for (let y = y0; y <= y1; y++) for (let u = Math.max(0, u0); u <= u1; u++) if ((((u - u0) - (y1 - y)) % step + step) % step < on) set(u, y, k); };
  // a plate on the middle, u wide at y0 and one narrower (or wider, grow 1) with each row
  const plate = (u, y0, y1, grow = -1, k = PLATE) => { for (let y = y0; y <= y1; y++) rect(0, y, u + grow * (y - y0), y, k); };
  return { W, H, w, px, set, rect, stroke, trace, hatch, plate };
}

// ---------------------------------------------------------------- bands, one block high
const BANDS = {
  // a line that steps up round a plate in the middle, with a stop at each end
  circuit(q) {
    const e = q.w - 4, b = Math.round(q.w * 0.42);
    if (q.w < 16) { q.trace([[e, 10], [4, 10], [0, 6]]); return; }
    q.trace([[e, 10], [b + 5, 10], [b, 5], [0, 5]]);
    q.rect(e - 2, 8, e + 2, 12); q.rect(e - 1, 9, e, 11, LIT);
    if (q.w > 20) q.hatch(b + 7, 3, e - 1, 6, 5, 2);
    q.plate(b - 4, 9, 12);
    if (b > 9) q.rect(0, 10, b - 9, 10, LIT);
  },
  // hatching between two rails, round a lit mark
  hatch(q) {
    const e = q.w - 2;
    q.rect(0, 1, e, 1); q.rect(0, 14, e, 14);
    if (q.w > 12) q.hatch(12, 4, e, 11, 8, 4);
    for (let y = 3; y <= 12; y++) q.rect(0, y, Math.min(q.w - 2, 9) - Math.abs(y - 7.5 | 0) + 0, y);
    q.rect(0, 7, 4, 8, LIT);
  },
  // arrowheads pointing out from the middle, the first of each three lit
  chevrons(q) {
    const e = q.w - 2;
    q.rect(0, 1, e, 1); q.rect(0, 14, e, 14);
    for (let y = 3; y <= 12; y++) for (let u = 0; u <= e; u++) { const a = u + Math.floor(Math.abs(y - 7.5)); if (a > 4 && a % 8 >= 4) q.set(u, y, (a >> 3) % 3 === 1 ? LIT : PLATE); }
    q.rect(0, 7, 1, 8);
  },
  // a heavy plate hung from the top, a thin line stepping round under it
  plates(q) {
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
  // a gauge: a bar with pointed ends, and marks lit along it
  gauge(q) {
    const e = q.w - 2;
    for (let y = 2; y <= 13; y++) q.rect(0, y, e - Math.max(0, 5 - Math.min(y - 2, 13 - y)), y);
    if (q.w < 12) { q.rect(0, 7, 2, 8, LIT); return; }
    for (let y = 5; y <= 10; y++) for (let u = 4; u < e - 5; u++) if ((u + (y >> 1)) % 5 < 2) q.set(u, y, u < q.w * 0.6 ? LIT : 0);
    q.rect(0, 5, 1, 10, 0);
  },
};
export const BAND_NAMES = Object.keys(BANDS);

// ---------------------------------------------------------------- panels: a frame round a bay of wall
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
// rings for the middle of a large panel: r out from the middle, a along the ring (0 to 1 from level to upright)
const RINGS = [
  (r, a, R) => r < 2.2 ? LIT : r > R - 1.2 ? PLATE : r > R - 5 && r < R - 2 ? (a > 0.62 || a < 0.38 ? PLATE : 0) : r > R * 0.42 && r < R * 0.42 + 1.8 ? LIT : 0,
  (r, a, R) => r < 1.5 ? LIT : r > R - 3 ? (a > 0.3 && a < 0.8 ? PLATE : r > R - 1.2 ? PLATE : 0) : r > R - 6.5 && r < R - 4.6 ? LIT : r > R * 0.3 && r < R * 0.55 ? (a * 6 % 1 < 0.5 ? PLATE : 0) : 0,
  (r, a, R) => r > R - 4 ? (a * 9 % 1 < 0.55 ? PLATE : 0) : r > R - 7.5 && r < R - 5.6 ? (a > 0.2 ? LIT : 0) : r < R * 0.36 && r > R * 0.36 - 3 ? PLATE : r < 1.5 ? LIT : 0,
];
function ring(q, k) {
  const R = Math.min(q.w - 12, (q.H >> 1) - 14, 22), m = q.H / 2;
  if (R < 9) return;
  for (let y = 0; y < q.H; y++) for (let u = 0; u < q.w; u++) {
    const v = Math.abs(y + 0.5 - m), r = Math.hypot(u + 0.5, v), c = r <= R ? RINGS[k](r, Math.atan2(v, u + 0.5) * 2 / Math.PI, R) : 0;
    if (c) q.set(u, y, c); else if (r > R && r < R + 4 && (u < 1 || v < 1)) q.set(u, y, PLATE);    // (a tick at each quarter)
  }
}

// ---------------------------------------------------------------- pillars and doorways
// a face of a pillar: a channel of light that opens into a plate at the head, the foot and between
function column(q) {
  const f = q.H - 1, n = Math.max(1, Math.round(q.H / 40)), mid = Array.from({ length: n - 1 }, (_, i) => Math.round((i + 1) * q.H / n));
  q.rect(0, 2, 1, f - 2);
  for (const [y0, y1] of [[2, 11], [f - 11, f - 2], ...mid.map(y => [y - 7, y + 6])]) for (let y = y0; y <= y1; y++) q.rect(0, y, Math.min(5, 1 + Math.min(y0 < 3 ? 9 : y - y0, y1 > f - 3 ? 9 : y1 - y)), y);
  q.rect(0, 5, 0, f - 5, LIT);
  for (let i = 0; i < n; i++) { const a = i ? mid[i - 1] + 9 : 14, b = i < n - 1 ? mid[i] - 10 : f - 14; if (b - a > 6) q.hatch(4, a, 5, b, 4, 2); q.rect(6, a - 1, 6, b + 1); }
}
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

const made = new Map();
// The picture of this kind, `cols` by `rows` blocks: { W, H, px }. 'band:<name>', 'panel:<n>', 'panel:<n>:<ring>', 'column' or 'crest'.
export function picture(kind, cols, rows) {
  const key = `${kind}|${cols}|${rows}`;
  if (!made.has(key)) {
    if (made.size > 400) made.clear();
    const q = pen(16 * cols, 16 * rows), [a, b, c] = kind.split(':');
    if (a === 'band') BANDS[b](q);
    else if (a === 'panel') { PANELS[b % PANELS.length](q); if (c != null) ring(q, c % RINGS.length); }
    else (a === 'column' ? column : crest)(q);
    made.set(key, q);
  }
  return made.get(key);
}
