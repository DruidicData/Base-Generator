// Canvas renderers: top-down layer plan and isometric 3D view.
import { solidAt, matrix, SHAPE, SLOPES } from './shapes.js';
import { detailFaces, boxAt, isClear } from './detail.js';
import { markUV } from './modblocks.js';

// The height of the ground plane: the main floor, or, with a cut at or below it, under everything, so it never lies
// over the rooms below ground that the cut opens up.
export const groundAt = (floorY, cut) => cut > floorY ? floorY : 0;
import { MODELS } from './acmodels.js';

const hexRGB = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
export const shade = (rgb, k) => `rgb(${Math.round(rgb[0] * k)},${Math.round(rgb[1] * k)},${Math.round(rgb[2] * k)})`;

// a block drawn at full brightness: it gives light, glows, or looks lit (neonite)
export const isLit = p => !!(p.glow || p.light > 0 || (p.flags & 8));
export function palRGB(pal) { return pal.map(p => p ? hexRGB(p.color || '8a8f94') : null); }

// ---------------------------------------------------------------- block textures
// One 16 x 16 tile per block in textures.png (64 a row); a palette entry's `tile` is its index, -1 for none.
// The textures belong to Mojang and the mod authors: see README.md.
const ATLAS = { img: null, px: null, cols: 64, on: true };
export function loadAtlas(url) {
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      ATLAS.img = c; ATLAS.px = x.getImageData(0, 0, c.width, c.height).data; ATLAS.w = c.width;
      res(true);
    };
    img.onerror = () => res(false);
    img.src = url;
  });
}
export function useTextures(on) { ATLAS.on = !!on; }
// the atlas for the free view: its canvas (null until loaded), tiles a row, and whether textures are on
export const atlasInfo = () => ({ img: ATLAS.img, cols: ATLAS.cols, on: ATLAS.on });
const texOf = p => ATLAS.on && ATLAS.img && p && p.tile >= 0 ? p.tile : -1;
// the texture of a block's top: its own top texture where it has one (grass), else its side's
const topOf = p => texOf(p) >= 0 && p.top >= 0 ? p.top : texOf(p);
// the RGBA of pixel (u, v) of a tile, u and v in 0..15
const texel = (t, u, v) => {
  const o = (((t / ATLAS.cols | 0) * 16 + v) * ATLAS.w + (t % ATLAS.cols) * 16 + u) * 4;
  return [ATLAS.px[o], ATLAS.px[o + 1], ATLAS.px[o + 2], ATLAS.px[o + 3]];
};

// ---------------------------------------------------------------- layer view

export function drawLayer(cv, model, y, opt = {}) {
  const { W, L, H, vox, pal } = model;
  const dpr = window.devicePixelRatio || 1;
  const box = cv.getBoundingClientRect();
  const cell = Math.max(1, Math.floor(Math.min(box.width * dpr / W, box.height * dpr / L)));
  cv.width = W * cell; cv.height = L * cell;
  const ctx = cv.getContext('2d');
  const rgb = palRGB(pal);
  const img = ctx.createImageData(W * cell, L * cell);
  const d = img.data;
  const bg = opt.bg || [22, 48, 47];
  const tex = cell >= 6 ? pal.map(topOf) : pal.map(() => -1);   // textures once a block is big enough to show one (seen from above: the top)
  const put = (x, z, c, a = 1, t = -1) => {
    for (let py = 0; py < cell; py++) for (let px = 0; px < cell; px++) {
      const o = ((z * cell + py) * W * cell + x * cell + px) * 4;
      let cc = c, aa = a;
      if (t >= 0) {
        const q = texel(t, px * 16 / cell | 0, py * 16 / cell | 0);
        if (q[3] > 0) { cc = q; aa = a * (q[3] / 255); } else aa = a * 0.15;
      }
      d[o] = d[o] * (1 - aa) + cc[0] * aa; d[o + 1] = d[o + 1] * (1 - aa) + cc[1] * aa; d[o + 2] = d[o + 2] * (1 - aa) + cc[2] * aa; d[o + 3] = 255;
    }
  };
  for (let i = 0; i < d.length; i += 4) { d[i] = bg[0]; d[i + 1] = bg[1]; d[i + 2] = bg[2]; d[i + 3] = 255; }
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = y < H ? vox[x + W * (z + L * y)] : 0;
    if (v) {
      const p = pal[v];
      if (p.detail || p.look) {
        // a detailed block: its boxes cut at mid height, over the layer below (a block of another mod is seen from above)
        const vb = y > 0 ? vox[x + W * (z + L * (y - 1))] : 0, under = vb ? bg.map((c, i) => c * 0.72 + rgb[vb][i] * 0.28) : bg;
        for (let py = 0; py < cell; py++) for (let px = 0; px < cell; px++) {
          const tx = px * 16 / cell | 0, tz = py * 16 / cell | 0, d0 = p.look ? p.look.reduce((a, b) => tx >= b.box[0] && tx < b.box[3] && tz >= b.box[2] && tz < b.box[5] && (!a || b.box[4] > a.box[4]) ? b : a, null) : boxAt(p, tx, 8, tz);
          const o = ((z * cell + py) * W * cell + x * cell + px) * 4, t = d0 && cell >= 6 ? topOf(d0.block) : -1, tq = t >= 0 ? d0.block.flat ? texel(t, ...markUV((tx + 0.5) / 16, (tz + 0.5) / 16, d0.block.turn).map(q => Math.floor(q * 16))) : texel(t, tx, tz) : null;
          const cc = d0?.block.flat && !(tq && tq[3]) ? under : d0 ? (tq && tq[3] ? tq : hexRGB(d0.block.color || '8a8f94')) : under;
          d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; d[o + 3] = 255;
        }
        continue;
      }
      if (p.shape != null && p.shape !== SHAPE.pillar) {
        // a slope: show its cut at mid height, the open part as the layer below
        const vb = y > 0 ? vox[x + W * (z + L * (y - 1))] : 0, mid = WOUND(p.shape) ? midOf(p) : null;
        for (let py = 0; py < cell; py++) for (let px = 0; px < cell; px++) {
          const solid = mid ? mid[(px * 16 / cell | 0) + 16 * (py * 16 / cell | 0)] : solidAt(p, (px + 0.5) / cell - 0.5, 0, (py + 0.5) / cell - 0.5);
          const o = ((z * cell + py) * W * cell + x * cell + px) * 4;
          const tq = solid && tex[v] >= 0 ? texel(tex[v], px * 16 / cell | 0, py * 16 / cell | 0) : null;
          const cc = solid ? (tq && tq[3] ? tq : rgb[v]) : vb ? [bg[0] * 0.72 + rgb[vb][0] * 0.28, bg[1] * 0.72 + rgb[vb][1] * 0.28, bg[2] * 0.72 + rgb[vb][2] * 0.28] : bg;
          d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; d[o + 3] = 255;
        }
        continue;
      }
      put(x, z, rgb[v], 1, tex[v]);
      if (p.flags & 1 && p.shape == null && tex[v] < 0) put(x, z, [255, 255, 255], 0.25);
      if (cell >= 6) {                                   // tile edge for readability
        const e = [0, 0, 0];
        for (let k = 0; k < cell; k++) {
          for (const [px, py] of [[k, 0], [0, k]]) {
            const o = ((z * cell + py) * W * cell + x * cell + px) * 4;
            d[o] = d[o] * .82 + e[0]; d[o + 1] = d[o + 1] * .82; d[o + 2] = d[o + 2] * .82;
          }
        }
      }
    } else if (y > 0) {
      const vb = vox[x + W * (z + L * (y - 1))];
      if (vb) put(x, z, rgb[vb], 0.28, tex[vb]);
      if (opt.light && model.light && vb && !(pal[vb].flags & 1)) {
        const lv = model.light[x + W * (z + L * y)];
        if (lv <= 7) put(x, z, [235, 55, 55], 0.85);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  if (opt.seams) {
    // slope seams on this layer: a ring round the block and a tick on the side that doesn't line up
    ctx.save();
    ctx.strokeStyle = 'rgb(255,64,200)'; ctx.lineWidth = Math.max(2, Math.round(cell / 5));
    for (const q of opt.seams) {
      if (q.y !== y) continue;
      const px = q.x * cell, pz = q.z * cell, r = ctx.lineWidth / 2;
      ctx.strokeRect(px + r, pz + r, cell - 2 * r, cell - 2 * r);
      if (q.d[1] === 0) { ctx.beginPath(); ctx.moveTo(px + cell / 2, pz + cell / 2); ctx.lineTo(px + cell / 2 + q.d[0] * cell * 0.7, pz + cell / 2 + q.d[2] * cell * 0.7); ctx.stroke(); }
    }
    ctx.restore();
  }
  if (opt.chunks) drawChunks(ctx, W, L, cell, opt.chunks, dpr);
  if (opt.focus) {
    // the rooms picked in the Rooms section: a ring just outside each one's floor
    const lw = Math.max(2, Math.round(cell / 4));
    ctx.save();
    ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = lw; ctx.setLineDash([lw * 2, lw]);
    for (const b of opt.focus) ctx.strokeRect(b.x0 * cell - lw / 2, b.z0 * cell - lw / 2, (b.x1 - b.x0 + 1) * cell + lw, (b.z1 - b.z0 + 1) * cell + lw);
    ctx.restore();
  }
  if (opt.labels && opt.spaces) {
    ctx.font = `600 ${Math.max(10, Math.min(15, cell * 2.2))}px "IBM Plex Sans Condensed", sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const s of opt.spaces) {
      if (s.kind === 'corridor' || !s.box) continue;
      const bx = (s.box.x0 + s.box.x1 + 1) / 2 * cell, bz = (s.box.z0 + s.box.z1 + 1) / 2 * cell;
      const wpx = (s.box.x1 - s.box.x0 + 1) * cell;
      if (wpx < 40) continue;
      const t = s.name;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,16,18,.75)'; ctx.fillStyle = '#fff';
      ctx.strokeText(t, bx, bz, wpx - 6); ctx.fillText(t, bx, bz, wpx - 6);
    }
  }
  return cell;
}

// Minecraft chunk borders (every 16 blocks of world X and Z, so they follow the placement), with each
// chunk's coordinates in its corner when there is room to read them. world(x, z) gives the world X and Z
// of plan cell (x, z): with the build turned by Facing, world X can run along the plan's z.
function drawChunks(ctx, W, L, cell, world, dpr = 1) {
  const chunk = (x, z) => world(x, z).map(v => Math.floor(v / 16));
  const differ = (a, b) => a[0] !== b[0] || a[1] !== b[1];
  const xs = [], zs = [];                                 // plan lines where the chunk changes
  for (let x = 1; x < W; x++) if (differ(chunk(x - 1, 0), chunk(x, 0))) xs.push(x);
  for (let z = 1; z < L; z++) if (differ(chunk(0, z - 1), chunk(0, z))) zs.push(z);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,214,64,.9)'; ctx.lineWidth = Math.max(1, Math.round(cell / 5));
  ctx.setLineDash([Math.max(3, cell), Math.max(2, cell / 2)]);
  ctx.beginPath();
  for (const x of xs) { ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, L * cell); }
  for (const z of zs) { ctx.moveTo(0, z * cell); ctx.lineTo(W * cell, z * cell); }
  ctx.stroke();
  if (cell * 16 >= 60 * dpr) {
    ctx.setLineDash([]);
    ctx.font = `600 ${Math.round(12 * dpr)}px "IBM Plex Sans Condensed", sans-serif`;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.lineWidth = 3 * dpr;
    ctx.strokeStyle = 'rgba(8,16,18,.8)'; ctx.fillStyle = 'rgb(255,214,64)';
    const X = [0, ...xs, W], Z = [0, ...zs, L];
    for (let j = 0; j + 1 < Z.length; j++) for (let i = 0; i + 1 < X.length; i++) {
      const x = X[i], z = Z[j];
      if ((X[i + 1] - x) * cell < 44 * dpr || (Z[j + 1] - z) * cell < 18 * dpr) continue;   // too thin a sliver to label
      const t = chunk(x, z).join(', ');
      ctx.strokeText(t, x * cell + 4 * dpr, z * cell + 3 * dpr); ctx.fillText(t, x * cell + 4 * dpr, z * cell + 3 * dpr);
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- isometric view

// faces of each shape in its own frame (0..1 cube): the roof pieces from ArchitectureCraft's RenderRoof,
// shapes with a model file from that model (acmodels.js, generated by tools/build_shapes.mjs)
const sq = (a, b, c, d) => [a, b, c, d];
const FACES = {
  [SHAPE.roof]: [sq([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]), sq([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]),
    sq([0, 0, 0], [1, 0, 0], [1, 1, 1], [0, 1, 1]), [[0, 0, 0], [0, 0, 1], [0, 1, 1]], [[1, 0, 0], [1, 0, 1], [1, 1, 1]]],
  [SHAPE.roofOuter]: [sq([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]), [[0, 0, 0], [0, 0, 1], [0, 1, 1]], [[0, 0, 1], [1, 0, 1], [0, 1, 1]],
    [[0, 0, 0], [1, 0, 0], [0, 1, 1]], [[1, 0, 0], [1, 0, 1], [0, 1, 1]]],
  [SHAPE.roofInner]: [sq([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]), sq([0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]), sq([0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]),
    [[1, 0, 0], [1, 0, 1], [1, 1, 1]], [[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [1, 1, 1], [0, 1, 1]], [[0, 1, 0], [1, 0, 0], [0, 1, 1]]],
};
const CENTRE = { [SHAPE.roof]: [0.5, 0.33, 0.67], [SHAPE.roofOuter]: [0.25, 0.25, 0.75], [SHAPE.roofInner]: [0.42, 0.42, 0.58] };
const prism = (id, front, back) => {                 // a slope from height front at z = 0 to back at z = 1
  FACES[id] = [sq([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]), sq([0, 0, 1], [1, 0, 1], [1, back, 1], [0, back, 1]), sq([0, front, 0], [1, front, 0], [1, back, 1], [0, back, 1]),
    ...(front ? [sq([0, 0, 0], [1, 0, 0], [1, front, 0], [0, front, 0])] : []), ...[0, 1].map(x => front ? sq([x, 0, 0], [x, 0, 1], [x, back, 1], [x, front, 0]) : [[x, 0, 0], [x, 0, 1], [x, back, 1]])];
  CENTRE[id] = [0.5, (front + back) / 4, 0.55];
};
for (const [id, [lo, hi]] of Object.entries(SLOPES)) prism(id, lo, hi);
// a ridge (3, 4) and a valley (5, 6) as each stands with nothing beside it, and the three windows (30 to 32) as their frames
{
  const c = [0.5, 0.5, 0.5], floor = sq([0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]), ring = y => [[0, y, 0], [1, y, 0], [1, y, 1], [0, y, 1]], round = f => [0, 1, 2, 3].map(i => f(i, (i + 1) % 4)), lo = ring(0), hi = ring(1);
  const l = [0, 0.5, 0.5], r = [1, 0.5, 0.5], walls = round((i, j) => sq(lo[i], lo[j], hi[j], hi[i]));
  FACES[3] = [floor, sq(lo[0], lo[1], r, l), sq(lo[3], lo[2], r, l), [lo[0], lo[3], l], [lo[1], lo[2], r]];
  FACES[4] = [floor, ...round((i, j) => [lo[i], lo[j], c])];
  FACES[5] = [floor, walls[0], walls[2], sq(hi[0], hi[1], r, l), sq(hi[3], hi[2], r, l), ...[[0, 3, l], [1, 2, r]].flatMap(([i, j, p]) => [[lo[i], lo[j], p], [lo[i], hi[i], p], [lo[j], hi[j], p]])];
  FACES[6] = [floor, ...walls, ...round((i, j) => [hi[i], hi[j], c])];
  for (const id of [3, 4, 5, 6]) CENTRE[id] = [0.5, 0.2, 0.5];
  const box = (x0, y0, z0, x1, y1, z1) => [sq([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]), sq([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]), sq([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]),
    sq([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]), sq([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]), sq([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1])];
  const a = 13 / 32, b = 19 / 32, e = 1 / 8, side = [...box(0, e, a, e, 1 - e, b), ...box(1 - e, e, a, 1, 1 - e, b)];
  FACES[30] = [...box(0, 0, a, 1, e, b), ...box(0, 1 - e, a, 1, 1, b), ...side];
  FACES[31] = [0, 1 - e].flatMap(y => [...box(0, y, a, b, y + e, b), ...box(a, y, b, b, y + e, 1)]).concat(box(a, e, a, b, 1 - e, b), box(0, e, a, e, 1 - e, b), box(a, e, 1 - e, b, 1 - e, 1));
  FACES[32] = [...FACES[30], ...box(0.5 - e, e, a, 0.5 + e, 1 - e, b)];
  for (const id of [30, 31, 32]) { FACES[id] = FACES[id].flatMap(([p, q, s, t]) => [[p, q, s], [p, s, t]]); CENTRE[id] = c; }
}
for (const [id, m] of Object.entries(MODELS)) {
  FACES[id] = m.tris.map(t => t.map(([x, y, z]) => [x + 0.5, y + 0.5, z + 0.5]));
  const pts = FACES[id].flat();                       // these models are convex: their centroid is inside
  CENTRE[id] = [0, 1, 2].map(i => pts.reduce((a, q) => a + q[i], 0) / pts.length);
}
// whether the point (x, y, z), centred, is inside a carved piece as it is placed: the faces above it, counted by the way
// they face
const FLAT = new Set([SHAPE.pillar, SHAPE.bevelOuter, SHAPE.bevelInner, SHAPE.slab, SHAPE.squareGlow, SHAPE.slabGlow]), WOUND = s => (!!MODELS[s] || s >= 30 && s <= 32) && !FLAT.has(s);
const middles = new Map();
function midOf(p) {
  const k = `${p.shape}|${p.side}|${p.turn}`;
  if (!middles.has(k)) {
    const tris = shapeFaces(p, 0).map(f => f.pts), out = new Uint8Array(256);
    for (let j = 0; j < 256; j++) {
      const x = ((j & 15) + 0.5) / 16 + 0.0013, z = ((j >> 4) + 0.5) / 16 + 0.0017;
      let n = 0;
      for (const [a, b, c] of tris) {
        const e = (u, w) => (w[0] - u[0]) * (z - u[2]) - (w[2] - u[2]) * (x - u[0]), q = e(a, b), r = e(b, c), s = e(c, a), t = q + r + s;
        if (!(q > 0 && r > 0 && s > 0 || q < 0 && r < 0 && s < 0)) continue;
        if ((r * a[1] + s * b[1] + q * c[1]) / t > 0.5) n += Math.sign(t);
      }
      out[j] = n ? 1 : 0;
    }
    middles.set(k, out);
  }
  return middles.get(k);
}
const sub3 = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
// a sprite: the faces of one palette entry drawn once at this zoom, every block of it is then one drawImage.
// polys: [{pts: screen points relative to the block's P(0,0,0), uv: [[u,v]...] in 0..16, k: shade}]
function sprite(t, polys, alpha) {
  const all = polys.flatMap(f => f.pts);
  const x0 = Math.floor(Math.min(...all.map(q => q[0]))), y0 = Math.floor(Math.min(...all.map(q => q[1])));
  const x1 = Math.ceil(Math.max(...all.map(q => q[0]))), y1 = Math.ceil(Math.max(...all.map(q => q[1])));
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, x1 - x0); cv.height = Math.max(1, y1 - y0);
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(-x0, -y0);
  for (const f of polys) {
    const path = () => { ctx.beginPath(); f.pts.forEach((q, j) => j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); };
    ctx.save();
    if (f.a) ctx.globalAlpha = f.a;                   // (glass in a detailed block)
    path(); ctx.clip();
    // the affine map from texture (u, v) to screen through the face's first three corners
    const [A, B, C] = [0, 1, 2].map(i => f.uv[i]), [a, b, c] = [0, 1, 2].map(i => f.pts[i]);
    const det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(det) > 1e-6) {
      const m = i => {           // screen axis i as p = A' + du * U + dv * V
        const U = ((b[i] - a[i]) * (C[1] - A[1]) - (c[i] - a[i]) * (B[1] - A[1])) / det;
        const V = ((c[i] - a[i]) * (B[0] - A[0]) - (b[i] - a[i]) * (C[0] - A[0])) / det;
        return [U, V, a[i] - U * A[0] - V * A[1]];
      };
      const mx = m(0), my = m(1);
      ctx.transform(mx[0], my[0], mx[1], my[1], mx[2], my[2]);
      const ft = f.t ?? t;                     // a face may have its own texture (a grass block's top)
      if (ft >= 0) ctx.drawImage(ATLAS.img, (ft % ATLAS.cols) * 16, (ft / ATLAS.cols | 0) * 16, 16, 16, 0, 0, 16, 16);
      else { ctx.fillStyle = `rgb(${f.rgb})`; ctx.fillRect(-16, -16, 48, 48); }     // (a plain colour: dyed glass)
      ctx.setTransform(1, 0, 0, 1, -x0, -y0);
    }
    if (f.k < 1) { path(); ctx.fillStyle = `rgba(0,0,0,${(1 - f.k).toFixed(3)})`; ctx.globalCompositeOperation = 'source-atop'; ctx.fill(); }
    else if (f.k > 1) { path(); ctx.fillStyle = `rgba(255,255,255,${Math.min(0.5, (f.k - 1) * 1.5).toFixed(3)})`; ctx.globalCompositeOperation = 'source-atop'; ctx.fill(); }
    ctx.restore();
  }
  return { cv, x0, y0, alpha };
}

// a carved piece's sprite, drawn pixel by pixel with the nearest face kept (its hollows can't be drawn face after face):
// polys as for sprite, with d: how near each corner is, rgb: its colour without a texture
function carvedSprite(polys) {
  const all = polys.flatMap(f => f.pts);
  const x0 = Math.floor(Math.min(...all.map(q => q[0]))), y0 = Math.floor(Math.min(...all.map(q => q[1])));
  const w = Math.max(1, Math.ceil(Math.max(...all.map(q => q[0]))) - x0), h = Math.max(1, Math.ceil(Math.max(...all.map(q => q[1]))) - y0);
  const px = new Uint8ClampedArray(w * h * 4), near = new Float32Array(w * h).fill(-1e9);
  for (const { pts: [a, b, c], uv, d, k, t, rgb } of polys) {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-9) continue;
    const xs = [a[0], b[0], c[0]], ys = [a[1], b[1], c[1]];
    for (let y = Math.max(0, Math.floor(Math.min(...ys)) - y0); y < Math.min(h, Math.ceil(Math.max(...ys)) - y0 + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs)) - x0); x < Math.min(w, Math.ceil(Math.max(...xs)) - x0 + 1); x++) {
      const X = x + x0 + 0.5, Y = y + y0 + 0.5;
      const e1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / area, e2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / area, e0 = 1 - e1 - e2;
      if (e0 < -1e-6 || e1 < -1e-6 || e2 < -1e-6) continue;
      const z = e0 * d[0] + e1 * d[1] + e2 * d[2], o = y * w + x;
      if (z <= near[o]) continue;
      near[o] = z;
      const at = n => Math.max(0, Math.min(15, Math.floor(e0 * uv[0][n] + e1 * uv[1][n] + e2 * uv[2][n])));
      const q = t >= 0 ? texel(t, at(0), at(1)) : null, col = q && q[3] ? q : rgb;
      for (let n = 0; n < 3; n++) px[o * 4 + n] = col[n] * k;
      px[o * 4 + 3] = 255;
    }
  }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h);
  img.data.set(px); ctx.putImageData(img, 0, 0);
  return { cv, x0, y0, alpha: 1 };
}

const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
const dot3 = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

// the faces of a placed shape, turned for the view: each {pts, n} in the cell's 0..1 frame
// (the carved pieces, which are hollow in places, are drawn by the way their triangles wind: anticlockwise from outside)
export function shapeFaces(p, rot) {
  const faces = FACES[p.shape];
  if (!faces) return null;
  const m = matrix(p.side | 0, p.turn | 0);
  const view = ([x, y, z]) => rot === 0 ? [x, y, z] : rot === 1 ? [1 - z, y, x] : rot === 2 ? [1 - x, y, 1 - z] : [z, y, 1 - x];
  const tf = q => { const c = [q[0] - 0.5, q[1] - 0.5, q[2] - 0.5]; return view([0, 1, 2].map(i => m[i][0] * c[0] + m[i][1] * c[1] + m[i][2] * c[2] + 0.5)); };
  const ctr = tf(CENTRE[p.shape]);
  return faces.map(f => {
    const pts = f.map(tf);
    let n = cross(sub3(pts[1], pts[0]), sub3(pts[2], pts[0]));
    const fc = pts.reduce((a, q) => [a[0] + q[0] / pts.length, a[1] + q[1] / pts.length, a[2] + q[2] / pts.length], [0, 0, 0]);
    if (!WOUND(p.shape) && dot3(n, sub3(fc, ctr)) < 0) n = n.map(v => -v);
    const len = Math.hypot(...n) || 1;
    return { pts, n: n.map(v => v / len) };
  });
}

// The cells of the isometric view that can't be seen. The block one across, one towards the viewer and one up is
// drawn over exactly the same outline on screen, so a full, solid block there, or further along that line, hides
// all of this one. get(x, z, y): the block in a cell as turned for the view; solid[v]: block v is full and
// opaque. Returns the layer of the nearest block that hides each cell, by x + W * (z + L * y), or 65535 for none: cut
// at a layer, a cell is hidden when that block is still there.
export function hiddenBy(get, solid, W, L, H) {
  const by = new Uint16Array(W * L * H).fill(65535), next = 1 + W + W * L;
  for (let y = H - 2; y >= 0; y--) for (let z = L - 2; z >= 0; z--) for (let x = W - 2; x >= 0; x--) {
    const i = x + W * (z + L * y);
    by[i] = solid[get(x + 1, z + 1, y + 1)] ? y + 1 : by[i + next];
  }
  return by;
}
// 1 for each hidden cell of a whole build
export const hiddenCells = (get, solid, W, L, H) => Uint8Array.from(hiddenBy(get, solid, W, L, H), y => y < H ? 1 : 0);

// what a drawing of a model can keep for the next one at the same turn, size and textures (the cut slider draws many in
// a row): the blocks as turned for the view, their colours and faces, and their pictures
const KITS = new WeakMap();
function kitFor(model, key, make) {
  let k = KITS.get(model);
  if (!k || k.key !== key || k.vox !== model.vox || k.pal !== model.pal || k.n !== model.pal.length) KITS.set(model, k = { key, vox: model.vox, pal: model.pal, n: model.pal.length, ...make() });
  return k;
}

export function drawIso(cv, model, opt = {}) {
  const { W, L, H, vox, pal } = model;
  const rot = ((opt.rot | 0) % 4 + 4) % 4;
  const cut = Math.min(H, opt.cut ?? H);
  const a = opt.scale || 4;                         // half tile width in px
  const b = a;                                     // block height in px
  const Wr = rot % 2 ? L : W, Lr = rot % 2 ? W : L;
  // rotated index → original
  const src = (x, z) => {
    switch (rot) {
      case 0: return [x, z];
      case 1: return [z, L - 1 - x];
      case 2: return [W - 1 - x, L - 1 - z];
      default: return [W - 1 - z, x];
    }
  };
  const kit = kitFor(model, `${rot} ${a} ${ATLAS.on && !!ATLAS.img}`, () => {
    const turned = new vox.constructor(W * L * H);
    for (let z = 0; z < Lr; z++) for (let x = 0; x < Wr; x++) { const [ox, oz] = src(x, z); for (let y = 0; y < H; y++) turned[x + Wr * (z + Lr * y)] = vox[ox + W * (oz + L * y)]; }
    return { turned, sprites: new Map() };
  }), turned = kit.turned;
  const get = (x, z, y) => x < 0 || z < 0 || x >= Wr || z >= Lr || y < 0 || y >= cut ? 0 : turned[x + Wr * (z + Lr * y)];
  const cw = (Wr + Lr) * a + 4, ch = (Wr + Lr) * a / 2 + cut * b + 4;
  cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = opt.bg || '#0f1d1f';
  ctx.fillRect(0, 0, cw, ch);
  const rgb = palRGB(pal);
  const shapedV = pal.map(p => p && (p.shape != null || !!p.detail || !!p.look));
  const transp = pal.map(p => p && (p.flags & 1) && !p.dense && p.shape == null && !p.detail && !p.look);
  const bright = pal.map(p => p && (p.glow || p.light > 0 || (p.flags & 8)));
  const ox = Lr * a + 2, oy = cut * b + 2;
  const P = (x, z, y) => [ox + (x - z) * a, oy + (x + z) * a / 2 - y * b];
  const open = v => !v || transp[v] || shapedV[v];
  // the faces of shapes and detailed blocks (these with their own block's texture and colour, already in painting order)
  const facesOf = kit.faces ||= pal.map(p => p && (p.detail || p.look) ? detailFaces(p.detail ? p : { detail: p.look }, rot).filter(f => !f.block.flat || f.n[1] > 0).map(f => ({ ...f, turn: f.block.flat ? f.block.turn + rot : null, rgb: hexRGB(isClear(f.block) ? 'd7ebee' : f.block.color || '8a8f94'), br: isLit(f.block), a: f.block.flags & 1 && !f.block.flat ? isClear(f.block) || f.block.id === 'Botania:manaGlass' ? 0.22 : 0.6 : 0, t: a >= 3 ? texOf(f.block) : -1 })) : p && p.shape != null ? shapeFaces(p, rot) : null);
  const EYE = [1, 1.15, 1], carvedV = pal.map(p => !!p && WOUND(p.shape));
  // textured sprites, once a block face is big enough (a >= 3) to show its texture
  // (a detailed block's texture is any of its blocks': each face brings its own)
  const tex = a >= 3 ? pal.map(p => p && (p.detail || p.look) ? texOf((p.detail || p.look).find(d => texOf(d.block) >= 0)?.block) : texOf(p)) : pal.map(() => -1), texTop = a >= 3 ? pal.map(topOf) : tex;
  // block corners relative to the block's P(0,0,0); with an odd zoom half the blocks sit half a pixel down,
  // so each sprite comes in two versions (fy 0 or 0.5) and is always drawn at a whole pixel
  let fy = 0;
  const R = (x, z, y) => [(x - z) * a, (x + z) * a / 2 - y * b + fy];
  const sprites = kit.sprites;
  const cubeSprite = (v, mask) => {
    const k = (v * 8 + mask) * 2 + (fy ? 1 : 0);
    if (!sprites.has(k)) {
      const br = bright[v], polys = [];
      const uv = [[0, 0], [16, 0], [16, 16], [0, 16]];
      if (mask & 1) polys.push({ pts: [R(0, 0, 1), R(1, 0, 1), R(1, 1, 1), R(0, 1, 1)], uv, k: br ? 1.1 : 1, t: texTop[v] });
      if (mask & 2) polys.push({ pts: [R(1, 0, 1), R(1, 1, 1), R(1, 1, 0), R(1, 0, 0)], uv, k: br ? 1 : 0.78 });
      if (mask & 4) polys.push({ pts: [R(0, 1, 1), R(1, 1, 1), R(1, 1, 0), R(0, 1, 0)], uv, k: br ? 0.95 : 0.62 });
      sprites.set(k, sprite(tex[v], polys, transp[v] ? 0.75 : 1));
    }
    return sprites.get(k);
  };
  const shapeSprite = v => {
    const k = -(v * 2 + (fy ? 1 : 0)) - 1;
    if (!sprites.has(k)) {
      const polys = [];
      for (const f of facesOf[v]) {
        const br = f.br ?? bright[v];
        if (dot3(f.n, EYE) <= 0.01) continue;
        const ax = Math.abs(f.n[0]) >= Math.abs(f.n[1]) && Math.abs(f.n[0]) >= Math.abs(f.n[2]) ? 0 : Math.abs(f.n[1]) >= Math.abs(f.n[2]) ? 1 : 2;
        const uv = f.pts.map(q => f.turn != null ? markUV(q[0], q[2], f.turn).map(v => v * 16) : ax === 0 ? [q[2] * 16, (1 - q[1]) * 16] : ax === 1 ? [q[0] * 16, q[2] * 16] : [q[0] * 16, (1 - q[1]) * 16]);
        const kk = Math.max(0.45, Math.min(1.1, 0.5 + 0.28 * f.n[0] + 0.5 * f.n[1] + 0.12 * f.n[2] + (br ? 0.12 : 0)));
        polys.push({ pts: f.pts.map(q => R(q[0], q[2], q[1])), uv, k: kk, a: f.a, d: f.pts.map(q => q[0] + q[1] + q[2]), rgb: f.rgb || rgb[v], t: f.t ?? (ax === 1 && f.n[1] > 0 ? texTop[v] : tex[v]) });
      }
      sprites.set(k, !polys.length ? null : carvedV[v] ? carvedSprite(polys) : sprite(tex[v], polys, 1));
    }
    return sprites.get(k);
  };
  const blit = (make, x, z, y) => {
    const o = P(x, z, y);
    fy = o[1] - Math.floor(o[1]);
    const sp = make();
    if (!sp) return;
    ctx.globalAlpha = sp.alpha;
    ctx.drawImage(sp.cv, Math.round(o[0]) + sp.x0, Math.floor(o[1]) + sp.y0);
  };
  if (opt.ground) {
    ctx.fillStyle = opt.ground;
    const g = groundAt(opt.groundY | 0, cut);
    const p0 = P(0, 0, g), p1 = P(Wr, 0, g), p2 = P(Wr, Lr, g), p3 = P(0, Lr, g);
    ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.lineTo(...p2); ctx.lineTo(...p3); ctx.fill();
  }
  const hid = kit.hid ||= hiddenBy((x, z, y) => turned[x + Wr * (z + Lr * y)], pal.map((p, v) => !open(v)), Wr, Lr, H);
  // the blocks from back to front: by how near the viewer their column is, then from the bottom up
  const cells = kit.cells ||= (() => {
    let n = 0; for (let i = 0; i < turned.length; i++) if (turned[i]) n++;
    const out = new Int32Array(n); n = 0;
    for (let s = 0; s < Wr + Lr - 1; s++) for (let y = 0; y < H; y++) for (let x = Math.max(0, s - Lr + 1), x1 = Math.min(Wr - 1, s); x <= x1; x++) { const i = x + Wr * (s - x + Lr * y); if (turned[i]) out[n++] = i; }
    return out;
  })();
  for (const i of cells) {
    const y = Math.floor(i / (Wr * Lr));
    if (y >= cut || hid[i] < cut) continue;
    const v = turned[i], x = i % Wr, z = Math.floor(i / Wr) % Lr;
    if (facesOf[v] && (tex[v] >= 0 || carvedV[v])) {
      blit(() => shapeSprite(v), x, z, y);
      continue;
    }
    if (facesOf[v]) {
      ctx.globalAlpha = 1;
      for (const f of facesOf[v]) {
        const c = f.rgb || rgb[v], br = f.br ?? bright[v];
        if (dot3(f.n, EYE) <= 0.01) continue;
        const k = Math.max(0.45, Math.min(1.1, 0.5 + 0.28 * f.n[0] + 0.5 * f.n[1] + 0.12 * f.n[2] + (br ? 0.12 : 0)));
        ctx.fillStyle = shade(c, k); ctx.globalAlpha = f.a ? 0.4 : 1;
        ctx.beginPath();
        f.pts.forEach((q, j) => { const pt = P(x + q[0], z + q[2], y + q[1]); if (j) ctx.lineTo(...pt); else ctx.moveTo(...pt); });
        ctx.closePath(); ctx.fill();
      }
      continue;
    }
    const top = y === cut - 1 || open(get(x, z, y + 1)) && get(x, z, y + 1) !== v;
    const right = open(get(x + 1, z, y)) && get(x + 1, z, y) !== v;
    const left = open(get(x, z + 1, y)) && get(x, z + 1, y) !== v;
    if (!top && !right && !left) continue;
    if (tex[v] >= 0) { blit(() => cubeSprite(v, (top ? 1 : 0) | (right ? 2 : 0) | (left ? 4 : 0)), x, z, y); continue; }
    const c = rgb[v], tr = transp[v], br = bright[v];
    ctx.globalAlpha = tr ? 0.38 : 1;
    if (top) {
      ctx.fillStyle = shade(c, br ? 1.1 : 1);
      const p0 = P(x, z, y + 1), p1 = P(x + 1, z, y + 1), p2 = P(x + 1, z + 1, y + 1), p3 = P(x, z + 1, y + 1);
      ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.lineTo(...p2); ctx.lineTo(...p3); ctx.fill();
    }
    if (right) {
      ctx.fillStyle = shade(c, br ? 1 : 0.78);
      const p0 = P(x + 1, z, y + 1), p1 = P(x + 1, z + 1, y + 1), p2 = P(x + 1, z + 1, y), p3 = P(x + 1, z, y);
      ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.lineTo(...p2); ctx.lineTo(...p3); ctx.fill();
    }
    if (left) {
      ctx.fillStyle = shade(c, br ? 0.95 : 0.62);
      const p0 = P(x, z + 1, y + 1), p1 = P(x + 1, z + 1, y + 1), p2 = P(x + 1, z + 1, y), p3 = P(x, z + 1, y);
      ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.lineTo(...p2); ctx.lineTo(...p3); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}
