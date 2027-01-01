// Free view: the build in WebGL, turned and zoomed freely with the mouse or by touch.
// buildMesh turns the model into triangles (only the faces that can be seen); createFreeView draws them.
import { shapeFaces, isLit } from './render.js';
import { detailFaces } from './detail.js';
import { markUV } from './modblocks.js';
import { groundAt } from './render.js';

// ---------------------------------------------------------------- mesh
// The six faces of a cube: the neighbour it looks towards, its corners (unit cube) with texture
// coordinates (s across, t down the tile) and its shade. The light comes from above, a little from +x.
const CUBE = [
  { d: [0, 1, 0], k: 1.0, c: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]] },
  { d: [0, -1, 0], k: 0.5, c: [[0, 0, 1], [1, 0, 1], [1, 0, 0], [0, 0, 0]] },
  { d: [1, 0, 0], k: 0.82, c: [[1, 1, 1], [1, 1, 0], [1, 0, 0], [1, 0, 1]] },
  { d: [-1, 0, 0], k: 0.68, c: [[0, 1, 0], [0, 1, 1], [0, 0, 1], [0, 0, 0]] },
  { d: [0, 0, 1], k: 0.74, c: [[0, 1, 1], [1, 1, 1], [1, 0, 1], [0, 0, 1]] },
  { d: [0, 0, -1], k: 0.62, c: [[1, 1, 0], [0, 1, 0], [0, 0, 0], [1, 0, 0]] },
];
const ST = [[0, 0], [1, 0], [1, 1], [0, 1]];
const hexRGB = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const GROUND = [36, 71, 74];

// a growing vertex list: per vertex x y z u v (floats) and r g b a (bytes); u < 0 means no texture
function part() {
  let f = new Float32Array(1 << 16), c = new Uint8Array(1 << 14 << 2), n = 0, idx = new Uint32Array(1 << 16), ni = 0;
  const need = (nv, nidx) => {
    if ((n + nv) * 5 > f.length) { const g = new Float32Array(Math.max(f.length * 2, (n + nv) * 5)); g.set(f); f = g; const h = new Uint8Array(g.length / 5 * 4); h.set(c); c = h; }
    if (ni + nidx > idx.length) { const g = new Uint32Array(Math.max(idx.length * 2, ni + nidx)); g.set(idx); idx = g; }
  };
  return {
    // a flat polygon (3 or more corners in order): pts [[x,y,z]], uv [[u,v]] or null, colour [r,g,b,a]
    poly(pts, uv, col) {
      need(pts.length, (pts.length - 2) * 3);
      const b = n;
      for (let i = 0; i < pts.length; i++) {
        const o = n * 5, q = pts[i];
        f[o] = q[0]; f[o + 1] = q[1]; f[o + 2] = q[2];
        f[o + 3] = uv ? uv[i][0] : -1; f[o + 4] = uv ? uv[i][1] : -1;
        c.set(col, n * 4); n++;
      }
      for (let i = 1; i < pts.length - 1; i++) { idx[ni++] = b; idx[ni++] = b + i; idx[ni++] = b + i + 1; }
    },
    done: () => ({ f: f.subarray(0, n * 5), c: c.subarray(0, n * 4), idx: idx.subarray(0, ni), verts: n, tris: ni / 3 }),
  };
}

// the ground plane at height y in rectangles, with none where wet(x, z)
const groundRound = (wet, W, L, y) => {
  const out = [], row = z => { const r = []; for (let x = 0; x < W; x++) if (!wet(x, z)) { if (r.length && r[r.length - 1][1] === x) r[r.length - 1][1]++; else r.push([x, x + 1]); } return r; };
  for (let z = 0; z < L;) { const r = row(z), key = String(r); let e = z + 1; while (e < L && String(row(e)) === key) e++; for (const [a, b] of r) out.push([[a, y, z], [b, y, z], [b, y, e], [a, y, e]]); z = e; }
  return out;
};

// opt: cut (layers drawn, from the bottom), tex (use textures), cols and size (atlas tiles a row, atlas
// size in pixels), ground (draw the ground plane at the main floor), light (shade each face by the block light
// in front of it, as the build looks at night: model.light holds block light only, no daylight).
// Returns { solid, glass }: glass holds the see-through blocks, drawn after the rest with blending.
export function buildMesh(model, opt = {}) {
  const { W, L, H, vox, pal } = model;
  const cut = Math.min(H, opt.cut ?? H);
  const cols = opt.cols || 64, aw = opt.size ? opt.size[0] : cols * 16, ah = opt.size ? opt.size[1] : 16;
  const solid = part(), glass = part();
  const transp = pal.map(p => !!p && (p.flags & 1) && !p.dense && p.shape == null && !p.detail && !p.look);
  const shaped = pal.map(p => !!p && (p.shape != null || !!p.detail || !!p.look));
  const bright = pal.map(p => !!p && !!(p.glow || p.light > 0 || (p.flags & 8)));
  const tile = pal.map(p => opt.tex && p && p.tile >= 0 ? p.tile : -1);
  const tileTop = pal.map((p, v) => tile[v] >= 0 && p.top >= 0 ? p.top : tile[v]);   // a block's top texture (grass), else its side's
  const rgb = pal.map(p => p ? hexRGB(p.color || '8a8f94') : null);
  const faces = pal.map(p => p && p.shape != null ? shapeFaces(p, 0) : null);
  const fine = pal.map(p => p && (p.detail || p.look) ? detailFaces(p.detail ? p : { detail: p.look }).filter(f => !f.block.flat || f.n[1] > 0) : null);   // (look: a block of another mod, modblocks.js)
  // the tile's corner and size in atlas units, inset a little so neighbouring tiles never bleed in
  const tuv = (t, s, u) => {
    const e = 0.02;
    return [((t % cols) * 16 + (e + s * (1 - 2 * e)) * 16) / aw, (((t / cols) | 0) * 16 + (e + u * (1 - 2 * e)) * 16) / ah];
  };
  // Lighting: a face takes the light of the air in front of it. Brightness follows Minecraft's curve, with a
  // little ambient so unlit walls stay readable; glowing blocks stay bright.
  const LV = opt.light && model.light ? model.light : null;
  const lit = lv => { const f = lv / 15; return 0.13 + 0.87 * f / (4 - 3 * f); };
  const inside = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < W && z < L && y < H;
  // the light in front of a face of block (x, y, z) looking along (dx, dy, dz). Past the cut the block in front
  // may be solid: the cut face is shown at full light so the cut stays readable.
  const lightAt = (x, y, z, dx, dy, dz) => {
    const nx = x + dx, ny = y + dy, nz = z + dz;
    if (!inside(nx, ny, nz)) return 0;
    const j = nx + W * (nz + L * ny), u = vox[j];
    if (ny >= cut && u && !transp[u] && !shaped[u]) return 15;
    return LV[j];
  };
  const colour = (v, k, lv = 15) => {
    if (bright[v]) k = 0.85 + 0.25 * k;
    else if (LV) k *= lit(lv);
    const a = transp[v] ? 150 : 255;
    if (tile[v] >= 0) { const g = Math.min(255, Math.round(255 * k)); return [g, g, g, a]; }
    const c = rgb[v];
    return [Math.min(255, Math.round(c[0] * k)), Math.min(255, Math.round(c[1] * k)), Math.min(255, Math.round(c[2] * k)), transp[v] ? 110 : 255];
  };
  // a face of a detailed block, in its own block's texture and brightness
  const fineColour = (b, k, lv) => {
    if (isLit(b)) k = 0.85 + 0.25 * k; else if (LV) k *= lit(lv);
    const c = opt.tex && b.tile >= 0 ? [255, 255, 255] : hexRGB(b.color || '8a8f94');
    return [...c.map(q => Math.min(255, Math.round(q * k))), b.flags & 1 && !(opt.tex && b.tile >= 0) ? 110 : 255];
  };
  const at = (x, y, z) => x < 0 || z < 0 || y < 0 || x >= W || z >= L || y >= cut ? 0 : vox[x + W * (z + L * y)];
  const open = v => !v || transp[v] || shaped[v];
  for (let y = 0; y < cut; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = vox[x + W * (z + L * y)];
    if (!v) continue;
    if (fine[v]) {
      for (const { pts, n, block, edge } of fine[v]) {
        if (edge && !open(at(x + n[0], y + n[1], z + n[2]))) continue;
        const ax = Math.abs(n[0]) > 0.8 ? 0 : n[1] ? 1 : 2, k = CUBE.find(f => f.d.every((d, i) => d === n[i]))?.k ?? 0.62 + 0.1 * n[0] - 0.06 * n[2];
        const ft = opt.tex && block.tile >= 0 ? (n[1] > 0 && block.top >= 0 ? block.top : block.tile) : -1;
        const uv = ft >= 0 ? pts.map(q => block.flat ? tuv(ft, ...markUV(q[0], q[2], block.turn)) : tuv(ft, ax === 0 ? q[2] : q[0], ax === 1 ? q[2] : 1 - q[1])) : null;
        (block.flags & 1 && !block.flat ? glass : solid).poly(pts.map(q => [x + q[0], y + q[1], z + q[2]]), uv, fineColour(block, k, !LV ? 15 : edge ? lightAt(x, y, z, ...n) : LV[x + W * (z + L * y)]));
      }
      continue;
    }
    if (faces[v]) {
      for (const fc of faces[v]) {
        const n = fc.n;
        // (as light as a cube's faces where it looks the same way, so the flat end of a slope does not stand out beside a whole block)
        const k = n[0] * n[0] * (n[0] > 0 ? 0.82 : 0.68) + n[1] * n[1] * (n[1] > 0 ? 1 : 0.5) + n[2] * n[2] * (n[2] > 0 ? 0.74 : 0.62);
        const ax = Math.abs(n[0]) >= Math.abs(n[1]) && Math.abs(n[0]) >= Math.abs(n[2]) ? 0 : Math.abs(n[1]) >= Math.abs(n[2]) ? 1 : 2;
        const ft = ax === 1 && n[1] > 0 ? tileTop[v] : tile[v];
        const uv = ft >= 0 ? fc.pts.map(q => tuv(ft, ax === 0 ? q[2] : q[0], ax === 1 ? q[2] : 1 - q[1])) : null;
        // a shape's light: its own cell (light passes through shapes) or the cell its face looks towards
        const d = [0, 0, 0]; d[ax] = Math.sign(n[ax]) || 1;
        const lv = LV ? Math.max(LV[x + W * (z + L * y)], lightAt(x, y, z, d[0], d[1], d[2])) : 15;
        solid.poly(fc.pts.map(q => [x + q[0], y + q[1], z + q[2]]), uv, colour(v, k, lv));
      }
      continue;
    }
    const out = transp[v] ? glass : solid;
    for (const f of CUBE) {
      const nb = at(x + f.d[0], y + f.d[1], z + f.d[2]);
      if (!open(nb) || nb === v) continue;
      const ft = f.d[1] > 0 ? tileTop[v] : tile[v];
      const uv = ft >= 0 ? ST.map(([s, t]) => tuv(ft, s, t)) : null;
      out.poly(f.c.map(q => [x + q[0], y + q[1], z + q[2]]), uv, colour(v, f.k, LV ? lightAt(x, y, z, f.d[0], f.d[1], f.d[2]) : 15));
    }
  }
  const g = groundAt(model.floorY | 0, cut);
  const ground = opt.ground === false ? null : [[0, g, 0], [W, g, 0], [W, g, L], [0, g, L]];
  // (none of it across a pool, whose bed lies under it)
  const holes = ground && g > 0 && pal.some(p => p && /water/.test(p.id)) ? groundRound((x, z) => /water/.test(pal[vox[x + W * (z + L * g)]]?.id || ''), W, L, g) : null;
  return { solid: solid.done(), glass: glass.done(), ground, holes, groundColour: LV ? GROUND.map(c => Math.round(c * 0.45)) : GROUND };
}

// ---------------------------------------------------------------- small matrix helpers (column-major)
const persp = (fov, asp, n, f) => {
  const t = 1 / Math.tan(fov / 2);
  return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
};
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); };
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const look = (eye, tgt, up) => {
  const z = norm([eye[0] - tgt[0], eye[1] - tgt[1], eye[2] - tgt[2]]), x = norm(crs(up, z)), y = crs(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dt(x, eye), -dt(y, eye), -dt(z, eye), 1];
};
const mul = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
};

// ---------------------------------------------------------------- view
// Smaller copies of the texture atlas, each half the size of the one before, for blocks drawn small: a pixel of a
// far block then shows the average of what it covers, not one texel picked at random (which shimmers). The atlas is
// 16 x 16 tiles on a grid of 16, so four halvings (16 to 1) never mix two tiles. Colours are averaged by their
// alpha, so clear texels don't darken the rest. px: RGBA bytes; returns [{ px, w, h }] from half size down.
export function atlasMips(px, w, h, levels = 4) {
  const out = [];
  for (let l = 0; l < levels; l++) {
    const w2 = w >> 1, h2 = h >> 1, q = new Uint8Array(w2 * h2 * 4);
    for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) {
      const o = (y * 2 * w + x * 2) * 4, p = [o, o + 4, o + w * 4, o + w * 4 + 4], a = px[p[0] + 3] + px[p[1] + 3] + px[p[2] + 3] + px[p[3] + 3], t = (y * w2 + x) * 4;
      if (a) for (let c = 0; c < 3; c++) q[t + c] = Math.round((px[p[0] + c] * px[p[0] + 3] + px[p[1] + c] * px[p[1] + 3] + px[p[2] + c] * px[p[2] + 3] + px[p[3] + c] * px[p[3] + 3]) / a);
      q[t + 3] = Math.round(a / 4);
    }
    out.push({ px: q, w: w2, h: h2 });
    px = q; w = w2; h = h2;
  }
  return out;
}

const VS = `#version 300 es
in vec3 aPos; in vec2 aUv; in vec4 aCol;
uniform mat4 uMvp; uniform vec2 uSize;
out highp vec2 vPx; flat out highp vec2 vTile; out vec4 vCol; out highp float vY;
void main() {
  vY = aPos.y;
  vPx = aUv * uSize;                                     // in texels
  vTile = aUv.x < 0.0 ? vec2(-1.0) : floor(vPx / 16.0) * 16.0;   // the tile's corner (every corner of a face is in its tile)
  vCol = aCol; gl_Position = uMvp * vec4(aPos, 1.0);
}`;
// The texture's size on screen picks the smaller copy of the atlas (its level); a face seen at a slant takes up to 4
// samples along its longer way, so it is neither blurred nor shimmering. Every sample is held inside its own tile:
// at a face's edge the pixel's middle can lie outside the face, where the next tile of the atlas would show.
const FS = `#version 300 es
precision highp float;
in vec2 vPx; flat in vec2 vTile; in vec4 vCol; in float vY;
uniform float uClip;                                     // nothing above this height is drawn
uniform sampler2D uTex; uniform float uCutout; uniform vec2 uSize;
out vec4 o;
vec4 tap(vec2 p, float lod) {
  float h = 0.5 * exp2(ceil(lod));
  return textureLod(uTex, (vTile + clamp(p - vTile, h, 16.0 - h)) / uSize, lod);
}
void main() {
  vec2 dx = dFdx(vPx), dy = dFdy(vPx);
  if (vY > uClip) discard;
  if (vTile.x < 0.0) { o = vCol; return; }
  float a = length(dx), b = length(dy), hi = max(max(a, b), 1e-4), lo = max(min(a, b), hi / 4.0);
  float lod = clamp(log2(lo), 0.0, 4.0), n = lod >= 4.0 || hi <= 1.0 ? 1.0 : ceil(hi / max(lo, 1.0));
  vec2 along = a > b ? dx : dy;
  vec4 t = vec4(0.0);
  for (float i = 0.0; i < n; i++) { vec4 s = tap(vPx + along * ((i + 0.5) / n - 0.5), lod); t += vec4(s.rgb * s.a, s.a); }
  t = vec4(t.rgb / max(t.a, 1e-4), t.a / n);
  if (uCutout > 0.0) {
    // holes: sharp up close; far off, the share of the pixel that is filled (alpha to coverage)
    float c = mix(step(uCutout, t.a), t.a, clamp(log2(hi), 0.0, 1.0));
    if (c < 0.02) discard;
    o = vec4(t.rgb * vCol.rgb, c);
  } else o = vec4(t.rgb * vCol.rgb, clamp(max(t.a, 0.3) * vCol.a * 1.3, 0.0, 1.0));
}`;

// canvas: the <canvas> to draw in. Returns null without WebGL 2.
export function createFreeView(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.bindAttribLocation(prog, 0, 'aPos'); gl.bindAttribLocation(prog, 1, 'aUv'); gl.bindAttribLocation(prog, 2, 'aCol');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  const uMvp = gl.getUniformLocation(prog, 'uMvp'), uTex = gl.getUniformLocation(prog, 'uTex'), uCut = gl.getUniformLocation(prog, 'uCutout'), uSize = gl.getUniformLocation(prog, 'uSize'), uClip = gl.getUniformLocation(prog, 'uClip');
  let clip = 1e6;
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 0);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let atlasImg = null, atlasSize = [1, 1];
  const parts = { solid: null, glass: null, ground: null };
  const upload = (old, m) => {
    if (old) { gl.deleteVertexArray(old.vao); old.bufs.forEach(b => gl.deleteBuffer(b)); }
    if (!m || !m.tris) return null;
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, m.f, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
    const bc = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bc); gl.bufferData(gl.ARRAY_BUFFER, m.c, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0);
    const bi = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, bufs: [bf, bc, bi], count: m.idx.length };
  };
  // the camera orbits a target point: yaw round the vertical, pitch above the horizon, distance
  const cam = { yaw: Math.PI / 4, pitch: 0.6, dist: 100, tgt: [0, 0, 0] };
  let size = null, home = null, queued = false;
  const reset = () => { if (home) Object.assign(cam, { ...home, tgt: [...home.tgt] }); draw(); };
  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  function frame() {
    queued = false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(15 / 255, 29 / 255, 31 / 255, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!size) return;
    const cp = Math.cos(cam.pitch);
    const eye = [cam.tgt[0] + cam.dist * cp * Math.sin(cam.yaw), cam.tgt[1] + cam.dist * Math.sin(cam.pitch), cam.tgt[2] + cam.dist * cp * Math.cos(cam.yaw)];
    const span = Math.hypot(...size);
    const mvp = mul(persp(0.75, w / h, Math.max(0.05, cam.dist * 0.01), cam.dist + span * 2), look(eye, cam.tgt, [0, 1, 0]));
    gl.useProgram(prog);
    gl.uniformMatrix4fv(uMvp, false, mvp); gl.uniform1f(uClip, clip + 0.001);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(uTex, 0); gl.uniform2f(uSize, ...atlasSize);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    if (parts.ground) {
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 4);
      gl.uniform1f(uCut, 0.5); gl.bindVertexArray(parts.ground.vao); gl.drawElements(gl.TRIANGLES, parts.ground.count, gl.UNSIGNED_INT, 0);
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    if (parts.solid) { gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.uniform1f(uCut, 0.5); gl.bindVertexArray(parts.solid.vao); gl.drawElements(gl.TRIANGLES, parts.solid.count, gl.UNSIGNED_INT, 0); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
    if (parts.glass) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      gl.uniform1f(uCut, 0.0); gl.bindVertexArray(parts.glass.vao); gl.drawElements(gl.TRIANGLES, parts.glass.count, gl.UNSIGNED_INT, 0);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }
  // ---- input: drag to orbit, right-drag or Shift-drag to pan, wheel or pinch to zoom, double-click resets
  const pts = new Map();
  let last = null;
  const pan = (dx, dy) => {
    const s = cam.dist * 0.0016;
    const r = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)];
    const u = [-Math.sin(cam.pitch) * Math.sin(cam.yaw), Math.cos(cam.pitch), -Math.sin(cam.pitch) * Math.cos(cam.yaw)];
    for (let i = 0; i < 3; i++) cam.tgt[i] += (-dx * r[i] + dy * u[i]) * s;
  };
  const zoom = f => { cam.dist = Math.max(3, Math.min(home ? home.dist * 6 : 4000, cam.dist * f)); };
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.button === 1 || e.shiftKey });
    last = null;
    canvas.style.cursor = 'grabbing';
  });
  const up = e => { pts.delete(e.pointerId); last = null; if (!pts.size) canvas.style.cursor = ''; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (p.pan) pan(dx, dy);
      else { cam.yaw -= dx * 0.008; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch + dy * 0.008)); }
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()].map(q => (q === p ? { x: e.clientX, y: e.clientY } : q));
      const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (last) { zoom(last.d / Math.max(1, d)); pan(mid[0] - last.mid[0], mid[1] - last.mid[1]); }
      last = { mid, d };
    }
    p.x = e.clientX; p.y = e.clientY;
    draw();
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.deltaMode ? 0.05 : 0.0015))); draw(); }, { passive: false });
  canvas.addEventListener('dblclick', reset);
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  new ResizeObserver(draw).observe(canvas);

  return {
    // a new mesh (from buildMesh) for a model W x H x L; the camera resets only when the size changes
    setMesh(mesh, W, H, L) {
      clip = 1e6;
      parts.solid = upload(parts.solid, mesh.solid);
      parts.glass = upload(parts.glass, mesh.glass);
      let gm = null;
      if (mesh.ground) { const p = part(); for (const q of mesh.holes || [mesh.ground]) p.poly(q, null, [...mesh.groundColour, 255]); gm = p.done(); }
      parts.ground = upload(parts.ground, gm);
      const ns = [W, H, L];
      if (!size || ns.some((v, i) => v !== size[i])) {
        size = ns;
        home = { yaw: Math.PI / 4, pitch: 0.6, dist: Math.max(W, L, H * 1.5) * 1.55 + 8, tgt: [W / 2, Math.min(H, 20) * 0.35, L / 2] };
        Object.assign(cam, { ...home, tgt: [...home.tgt] });
      }
      draw();
    },
    // hides everything above layer y until the next mesh (while the cut slider moves: a mesh takes too long for that)
    setClip(y) { clip = y; draw(); },
    // the texture atlas canvas (once loaded)
    setAtlas(img) {
      if (!img || img === atlasImg) return;
      atlasImg = img;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      atlasSize = [img.width, img.height];
      const mips = atlasMips(img.getContext('2d').getImageData(0, 0, img.width, img.height).data, img.width, img.height);
      mips.forEach((m, i) => gl.texImage2D(gl.TEXTURE_2D, i + 1, gl.RGBA, m.w, m.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, m.px));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, mips.length);
      draw();
    },
    atlasReady: () => !!atlasImg,
    reset, draw,
    camera: () => ({ ...cam, tgt: [...cam.tgt] }),
  };
}
