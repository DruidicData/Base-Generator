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

// The same for something of any size, a block at a time, so only what holds something takes room. o: where its middle is in the block (0, 0, 0), in
// sixteenths; twin: 'z', 'x' or 'xz': it is the same on both sides of z = 0, x = 0 or both, so only one is worked out. Gives { cut, cells: [{ i, j, k, ink: its commonest colour, light: whether it
// shines, n: how many of its 64 parts are full, mask, at(x, y, z) }] }, with hid: true where none of it shows. A part with coarse: true is cut in fours, for large plain surfaces: it takes far fewer tiles
const giants = new Map(), LIT = /light$|^glow$|^lamp$/;
export function bigGrid(key, make, { cut = 2, o = [8, 8, 8], twin = '' } = {}) {
  const id = `${key}|${cut}|${o}`; if (giants.has(id)) return giants.get(id);
  const C = 16 / cut, N3 = C * C * C, B = 512, W = max(1, 4 / cut) - 1, S = cut >> 1 /* (cut 1, 2 or 4) */, tx = twin.includes('x'), tz = twin.includes('z'), at3 = (i, j, k) => i + 256 + B * (k + 256 + B * (j + 256)), all = new Map(), hold = [];
  for (const p of make()) {
    const lo = p.lo.map((q, i) => floor((q + o[i]) / 16)), hi = p.hi.map((q, i) => floor((q + o[i]) / 16)); if (tz) { if (p.hi[2] < 0) continue; lo[2] = max(lo[2], 0); } if (tx) { if (p.hi[0] < 0) continue; lo[0] = max(lo[0], 0); }
    for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) for (let i = lo[0]; i <= hi[0]; i++) {
      const id = at3(i, j, k); let c = all.get(id); if (c && c.left <= 0) continue;
      const X = i * 16 - o[0], Y = j * 16 - o[1], Z = k * 16 - o[2];
      const x0 = max(0, ceil((p.lo[0] - X) / cut - 0.5)), x1 = min(C - 1, floor((p.hi[0] - X) / cut - 0.5)), y0 = max(0, ceil((p.lo[1] - Y) / cut - 0.5)), y1 = min(C - 1, floor((p.hi[1] - Y) / cut - 0.5)), z0 = max(0, ceil((p.lo[2] - Z) / cut - 0.5)), z1 = min(C - 1, floor((p.hi[2] - Z) / cut - 0.5));
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const n = x + C * (z + C * y); if (c && c.a[n]) continue; const pz = Z + (z + 0.5) * cut; if (tz && pz < 0 || tx && X + (x + 0.5) * cut < 0) continue;
        const q = p.coarse ? p.at(X + (x & ~W) * cut + 2, Y + (y & ~W) * cut + 2, Z + (z & ~W) * cut + 2) : p.at(X + (x + 0.5) * cut, Y + (y + 0.5) * cut, pz); if (!q) continue;
        let m = q === 'none' ? 255 : NAMES.indexOf(q); if (m < 0) m = NAMES.push(q) - 1;
        if (!c) { c = { i, j, k, a: new Uint8Array(N3), left: N3 }; all.set(id, c); } c.a[n] = m; c.left--;
      }
    }
  }
  // (the other half. o is 0 or 8 there, so a block's twin is a whole block)
  for (const ax of [tz && 2, tx && 0]) if (ax !== false) for (const c of [...all.values()]) {
    const f = ax ? 'k' : 'i', q = (o[ax] ? 0 : -1) - c[f], same = q === c[f], t = same ? c : { ...c, [f]: q, a: new Uint8Array(N3) };
    for (let y = 0; y < C; y++) for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) { const v = c.a[x + C * (z + C * y)]; if (v && (!same || (ax ? z : x) >= C / 2)) t.a[ax ? x + C * (C - 1 - z + C * y) : C - 1 - x + C * (z + C * y)] = v; }
    if (!same) all.set(at3(t.i, t.j, t.k), t);
  }
  for (const c of all.values()) for (let n = 0; n < N3; n++) if (c.a[n] === 255) c.a[n] = 0;
  // (a scrap in the corner of a block that nothing beside it carries on is left out)
  for (const [id, c] of all) { if (N3 - c.left > N3 / 16) continue; let on = false; for (let n = 0; n < N3 && !on; n++) { if (!c.a[n]) continue; const x = n % C, z = floor(n / C) % C, y = floor(n / C / C); on = [[x === 0, -1, 0, 0, n + C - 1], [x === C - 1, 1, 0, 0, n - C + 1], [z === 0, 0, 0, -1, n + C * (C - 1)], [z === C - 1, 0, 0, 1, n - C * (C - 1)], [y === 0, 0, -1, 0, n + C * C * (C - 1)], [y === C - 1, 0, 1, 0, n - C * C * (C - 1)]].some(([at, a, b, d, m]) => at && all.get(at3(c.i + a, c.j + b, c.k + d))?.a[m]); } if (!on) all.delete(id); }
  const tally = new Uint16Array(256), full = new Map(), cells = [];
  const solid = c => { if (!c) return false; if (!full.has(c)) full.set(c, c.a.every(Boolean)); return full.get(c); };
  for (const c of all.values()) {
    const nb = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]].map(([a, b, d]) => all.get(at3(c.i + a, c.j + b, c.k + d))), a = c.a, hid = []; tally.fill(0); let any = 0, count = 0;
    if (solid(c) && nb.every(solid)) { cells.push({ i: c.i, j: c.j, k: c.k, hid: true, n: 64 }); continue; }
    const get = (x, y, z) => x < 0 ? nb[0]?.a[C - 1 + C * (z + C * y)] : x >= C ? nb[1]?.a[C * (z + C * y)] : y < 0 ? nb[2]?.a[x + C * (z + C * (C - 1))] : y >= C ? nb[3]?.a[x + C * z] : z < 0 ? nb[4]?.a[x + C * (C - 1 + C * y)] : z >= C ? nb[5]?.a[x + C * C * y] : a[x + C * (z + C * y)];
    for (let y = 0, n = 0; y < C; y++) for (let z = 0; z < C; z++) for (let x = 0; x < C; x++, n++) { if (!a[n]) continue; count++; if (get(x - 1, y, z) && get(x + 1, y, z) && get(x, y - 1, z) && get(x, y + 1, z) && get(x, y, z - 1) && get(x, y, z + 1)) hid.push(n); else { tally[a[n]]++; any++; } }
    if (!count) continue; if (!any) { cells.push({ i: c.i, j: c.j, k: c.k, hid: true, n: 64 }); continue; }
    let best = 1, shine = 0; for (let n = 1; n < NAMES.length; n++) { if (tally[n] > tally[best]) best = n; if (tally[n] && LIT.test(NAMES[n])) shine += tally[n]; }
    hold.push([hid, a, best]);
    const h = C / 4, m = new Uint8Array(64); let n = 0; for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) for (let x = 0; x < 4; x++) { let s = 0; for (let e = 0; e < h; e++) for (let f = 0; f < h; f++) for (let g = 0; g < h; g++) if (a[x * h + g + C * (z * h + f + C * (y * h + e))]) s++; if (s * 2 >= h * h * h) { m[x + 4 * (z + 4 * y)] = 1; n++; } }
    cells.push({ i: c.i, j: c.j, k: c.k, key: `${id}|${c.i},${c.j},${c.k}`, ink: NAMES[best], light: shine > any * 0.3, n, mask: m, at: (x, y, z) => NAMES[a[(x >> S) + C * ((z >> S) + C * (y >> S))]] });
  }
  for (const [hid, a, best] of hold) for (const n of hid) a[n] = best;
  const s = { cut, cells }; if (giants.size > 7) giants.clear(); giants.set(id, s); return s;
}
// The same in whole blocks: what fills half a block or more is a block, and where two of them meet in a step a slope fills the corner, so the slopes all follow
// the surface. Draw it plain: what is thinner than a block is lost, and colours should go in bands a block wide or more.
// Gives [{ i, j, k, ink, light, sides: null, or the two sides its slope fills }]
export function bigBlocks(key, make, opt = {}) {
  const id = `blocks|${key}|${opt.o}`; if (giants.has(id)) return giants.get(id);
  const { cells } = bigGrid(id, make, { ...opt, cut: 4 }), at = (i, j, k) => i + 256 + 512 * (k + 256 + 512 * (j + 256)), full = new Set(cells.filter(c => c.n >= 32).map(c => at(c.i, c.j, c.k))), out = [], D = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (const c of cells) {
    if (c.n >= 32) { out.push({ ...c, sides: null }); continue; }
    if (c.n < 6) continue;
    const has = d => full.has(at(c.i + d[0], c.j + d[1], c.k + d[2])), one = D.map(d => { const a = has(d), b = has(d.map(q => -q)); return a !== b ? a ? d : d.map(q => -q) : null; });
    // (of three sides the two the sculpture itself leans on most)
    const lean = d => { let s = 0; for (let n = 0; n < 64; n++) if (c.mask[n]) s += d[0] * ((n & 3) - 1.5) + d[1] * ((n >> 4) - 1.5) + d[2] * ((n >> 2 & 3) - 1.5); return s; };
    const two = one.filter(Boolean).sort((a, b) => lean(b) - lean(a)).slice(0, 2); if (two.length === 2) out.push({ ...c, sides: two });
  }
  giants.set(id, { cells: out }); return giants.get(id);
}
