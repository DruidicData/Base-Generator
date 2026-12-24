// The free view's mesh: buildMesh turns a model into triangles. Runs without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMesh, atlasMips } from '../docs/js/free.js';
import { generate, STYLES } from '../docs/js/layout.js';
import { build } from '../docs/js/build.js';

// a small hand-made model: W x L x H with a palette of stone (1) and glass (2)
function tiny(cells, W = 4, L = 4, H = 4) {
  const vox = new Uint8Array(W * L * H);
  for (const [x, y, z, v] of cells) vox[x + W * (z + L * y)] = v;
  const pal = [null, { id: 'stone', meta: 0, color: '808080', flags: 0, tile: 3 }, { id: 'glass', meta: 0, color: 'c0e0f0', flags: 1, tile: 5 }];
  return { W, L, H, vox, pal, floorY: 0 };
}

test('free view: only faces that can be seen are drawn, the cut is kept, glass is drawn apart and nothing is left out', () => {
  // one block: six faces, two triangles each
  let m = buildMesh(tiny([[1, 1, 1, 1]]));
  assert.equal(m.solid.tris, 12);
  assert.equal(m.glass.tris, 0);
  // two blocks side by side: the face between them is hidden, so 10 faces
  m = buildMesh(tiny([[1, 1, 1, 1], [2, 1, 1, 1]]));
  assert.equal(m.solid.tris, 20);
  // a 2x2x2 cube: 24 outer faces
  const cube = [];
  for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) for (let z = 0; z < 2; z++) cube.push([x, y, z, 1]);
  assert.equal(buildMesh(tiny(cube)).solid.tris, 48);
  // cut at layer 1: only the bottom layer, a 2x2x1 slab with its top open: 16 faces
  assert.equal(buildMesh(tiny(cube), { cut: 1 }).solid.tris, 32);
  // glass goes in its own list, and stone beside it still shows the face towards it
  m = buildMesh(tiny([[1, 1, 1, 1], [2, 1, 1, 2]]));
  assert.equal(m.solid.tris, 12);
  assert.equal(m.glass.tris, 10);
  // textures: off gives u < 0 everywhere, on gives coordinates inside the atlas
  const u = f => { const a = []; for (let i = 3; i < f.length; i += 5) a.push(f[i]); return a; };
  assert.ok(u(buildMesh(tiny([[1, 1, 1, 1]])).solid.f).every(a => a < 0));
  assert.ok(u(buildMesh(tiny([[1, 1, 1, 1]]), { tex: true, cols: 64, size: [1024, 1024] }).solid.f).every(a => a >= 0 && a <= 1));
  // every index points at a real vertex
  for (const p of [m.solid, m.glass]) assert.ok(p.idx.every(i => i < p.verts));

  // a real plan: a mesh with shapes, all coordinates inside the build, every index valid
  const cfg = {
    width: 48, length: 48, rooms: 4, corridor: 4, door: 4, center: 'hub', entrances: ['N', 'S', 'E', 'W'], seed: 7,
    roomH: 14, hubH: 14, corrH: 14, doorH: 7, floorStyle: 'aisle', corridorEdges: 'light', windows: 'slots',
    courtyard: 'glass', lightSpacing: 5, floorLights: true, ceilingLights: true, wallBars: true, bands: true,
    courtWindows: true, courtLights: true, parapet: true, style: Object.keys(STYLES)[0],
  };
  const mk = (id, meta, extra = {}) => ({ id, meta, color: '888888', flags: 0, light: 0, tile: 1, ...extra });
  const c = mk('etfuturum:concrete', 0), g = mk('etfuturum:tinted_glass', 0, { flags: 1 });
  const palette = {};
  for (const r of ['wall', 'base', 'pillar', 'skirting', 'accent', 'frame', 'floor', 'aisle', 'ceiling', 'subFloor', 'subWall',
    'slope', 'support', 'supportCap']) palette[r] = c;
  Object.assign(palette, { light: mk('chisel:froglight', 0, { light: 15 }), bar: mk('chisel:neonite', 6, { glow: true }),
    trim: mk('chisel:neonite', 5, { glow: true }), glass: g, window: g, rail: g, stairs: mk('minecraft:quartz_stairs', 0) });
  const model = build(generate(cfg), cfg, palette, []);
  const mesh = buildMesh(model);
  assert.ok(mesh.solid.tris > 1000);
  for (const p of [mesh.solid, mesh.glass]) {
    assert.ok(p.idx.every(i => i < p.verts));
    for (let i = 0; i < p.verts; i++) {
      const [x, y, z] = [p.f[i * 5], p.f[i * 5 + 1], p.f[i * 5 + 2]];
      assert.ok(x >= 0 && x <= model.W && y >= 0 && y <= model.H && z >= 0 && z <= model.L, `vertex ${i} outside`);
    }
  }
  assert.ok(buildMesh(model, { cut: 3 }).solid.tris < mesh.solid.tris);
});

test('free view lighting: a face is as bright as the light in front of it, glowing blocks and cut faces stay bright, and off changes nothing', () => {
  // the colour bytes of the top face (the first face drawn) of the block at (1, 1, 1)
  const top = mesh => [...mesh.solid.c.subarray(0, 4)];
  const lit = lv => { const m = tiny([[1, 1, 1, 1]]); m.light = new Uint8Array(m.vox.length); m.light[1 + 4 * (1 + 4 * 2)] = lv; return m; };
  const dark = top(buildMesh(lit(0), { light: true })), mid = top(buildMesh(lit(8), { light: true })), full = top(buildMesh(lit(15), { light: true }));
  assert.ok(dark[0] < mid[0] && mid[0] < full[0], `brightness rises with light: ${dark[0]} < ${mid[0]} < ${full[0]}`);
  assert.ok(dark[0] > 0, 'unlit faces are dim, not black');
  // full light looks the same as lighting off, and lighting off ignores the light array
  assert.deepEqual(full, top(buildMesh(lit(0))));
  // a glowing block stays bright in the dark
  const glow = lit(0); glow.pal[1] = { ...glow.pal[1], glow: true };
  assert.deepEqual(top(buildMesh(glow, { light: true })), top(buildMesh(glow)));
  // a face opened by the cut (solid block above it, past the cut) is shown at full light
  const cutm = tiny([[1, 1, 1, 1], [1, 2, 1, 1]]); cutm.light = new Uint8Array(cutm.vox.length);
  assert.deepEqual(top(buildMesh(cutm, { light: true, cut: 2 })), top(buildMesh(cutm, { cut: 2 })));
});

test('free view textures: the smaller copies for far blocks average each tile on its own, clear texels not darkening the rest', () => {
  // 3 x 2 tiles of 16: a tile of one colour each, but the second a checkerboard and the third half clear
  const w = 48, h = 32, px = new Uint8Array(w * h * 4);
  const flat = { 0: [200, 10, 20, 255], 3: [1, 2, 3, 255], 4: [90, 80, 70, 255], 5: [0, 255, 0, 255] };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = (x >> 4) + 3 * (y >> 4);
    px.set(flat[t] || (t === 1 ? ((x + y) % 2 ? [255, 255, 255, 255] : [0, 0, 0, 255]) : x % 2 ? [40, 120, 200, 255] : [0, 0, 0, 0]), (y * w + x) * 4);
  }
  const mips = atlasMips(px, w, h);
  assert.deepEqual(mips.map(m => [m.w, m.h]), [[24, 16], [12, 8], [6, 4], [3, 2]]);
  for (const m of mips) for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const s = m.w / 3, t = Math.floor(x / s) + 3 * Math.floor(y / s), got = [...m.px.subarray((y * m.w + x) * 4, (y * m.w + x) * 4 + 4)];
    assert.deepEqual(got, flat[t] || (t === 1 ? [128, 128, 128, 255] : [40, 120, 200, 128]), `tile ${t}, ${m.w} wide`);
  }
});

test('free view: with a cut at or below the main floor the ground lies under everything, so the rooms below ground can be seen', () => {
  const m = { ...tiny([[1, 0, 1, 1], [1, 1, 1, 1], [1, 2, 1, 1], [1, 3, 1, 1]]), floorY: 2 }, at = o => buildMesh(m, o).ground.map(p => p[1]);
  assert.deepEqual(at({}), [2, 2, 2, 2]);                   // the whole build: at the main floor
  assert.deepEqual(at({ cut: 3 }), [2, 2, 2, 2]);
  for (const cut of [2, 1]) assert.deepEqual(at({ cut }), [0, 0, 0, 0]);
});
