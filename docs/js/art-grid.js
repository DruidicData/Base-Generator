// Paints a sculpture's parts (grand-kit.js) into blocks of LittleTiles detail, of any size and shape. Each is painted once and remembered, so
// many of it cost little. (The great monuments have their own, which scales a figure to its square: monuments.js.)
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
const { floor, ceil, max, min } = Math;
const drawn = new Map(), NAMES = [null];
// key: what it is remembered by; make(): its parts (grand-kit.js), the first on top; then how many blocks it takes along x, up and along z, how
// many of them lie before its own zero, and how finely it is cut in sixteenths (2 for most; 1 for what is small and looked at closely)
// Gives { size, from: its first block, cut, any(block): does anything of it show there, at(block, sixteenth of it): a name of inks (standing.js) }
export function artGrid(key, make, [w, h, d, i0 = 0, j0 = 0, k0 = 0, cut = 2]) {
  if (drawn.has(key)) return drawn.get(key);
  const C = 16 / cut, X = w * C, Y = h * C, Z = d * C, a = new Uint8Array(X * Y * Z), o = [i0 * 16, j0 * 16, k0 * 16];
  for (const p of make()) {
    const lo = p.lo.map((q, i) => max(0, floor((q + o[i]) / cut))), hi = p.hi.map((q, i) => min([X, Y, Z][i] - 1, ceil((q + o[i]) / cut)));
    for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) for (let x = lo[0]; x <= hi[0]; x++) {
      const i = x + X * (z + Z * y); if (a[i]) continue;
      const px = (x + 0.5) * cut - o[0], py = (y + 0.5) * cut - o[1], pz = (z + 0.5) * cut - o[2]; if (px < p.lo[0] || px > p.hi[0] || py < p.lo[1] || py > p.hi[1] || pz < p.lo[2] || pz > p.hi[2]) continue;
      const q = p.at(px, py, pz); if (!q) continue;
      let n = q === 'none' ? 255 : NAMES.indexOf(q); if (n < 0) n = NAMES.push(q) - 1; a[i] = n;
    }
  }
  for (let i = 0; i < a.length; i++) if (a[i] === 255) a[i] = 0;
  // what does not show takes the commonest colour of its block, so it cuts into fewer tiles; a block none of which shows is left out
  const full = (x, y, z) => x < 0 || z < 0 || y < 0 || x >= X || z >= Z || y >= Y ? 0 : a[x + X * (z + Z * y)], some = new Uint8Array(w * h * d), fills = [], tally = new Uint16Array(256);
  for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) {
    tally.fill(0); const hid = []; let any = 0;
    for (let y = j * C; y < (j + 1) * C; y++) for (let z = k * C; z < (k + 1) * C; z++) for (let x = i * C; x < (i + 1) * C; x++) { const v = full(x, y, z); if (!v) continue; if (full(x - 1, y, z) && full(x + 1, y, z) && full(x, y - 1, z) && full(x, y + 1, z) && full(x, y, z - 1) && full(x, y, z + 1)) hid.push(x + X * (z + Z * y)); else { tally[v]++; any = 1; } }
    if (!any) continue; some[i + w * (k + d * j)] = 1; let best = 1; for (let n = 2; n < NAMES.length; n++) if (tally[n] > tally[best]) best = n;
    fills.push([hid, best]);
  }
  for (const [hid, best] of fills) for (const i of hid) a[i] = best;
  const s = { size: [w, h, d], from: [-i0, -j0, -k0], cut, any: (i, j, k) => some[i + w * (k + d * j)], at: (i, j, k, x, y, z) => NAMES[a[i * C + floor(x / cut) + X * (k * C + floor(z / cut) + Z * (j * C + floor(y / cut)))]] };
  if (drawn.size > 24) drawn.clear(); drawn.set(key, s); return s;
}
