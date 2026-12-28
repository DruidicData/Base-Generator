// The 3D view (render.js drawIso) leaves out blocks that are completely hidden. Runs without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hiddenBy, hiddenCells } from '../docs/js/render.js';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { randomSettings } from '../docs/js/randomize.js';
import { adoptSettings, presets } from '../docs/js/themes.js';
import { rng } from '../docs/js/layout.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));

// what each small triangle of the screen shows, drawing back to front as drawIso does: a block's outline is a
// hexagon of six triangles, two for each face towards the viewer. A solid block replaces what was there;
// glass and cut shapes (counted as filling their whole outline) go on top of it.
const CORNERS = [[0, -2], [1, -1], [1, 1], [0, 2], [-1, 1], [-1, -1]], FACE = ['top', 'right', 'right', 'left', 'left', 'top'];
function picture(get, solid, W, L, H, hid) {
  const out = new Map();
  let drawn = 0;
  for (let s = 0; s < W + L - 1; s++) for (let y = 0; y < H; y++) for (let x = Math.max(0, s - L + 1); x <= Math.min(W - 1, s); x++) {
    const z = s - x, v = get(x, z, y);
    if (!v || (hid && hid[x + W * (z + L * y)])) continue;
    drawn++;
    for (let i = 0; i < 6; i++) {
      const a = CORNERS[i], b = CORNERS[(i + 1) % 6];
      const k = (3 * (x - z) + a[0] + b[0]) * 100000 + 3 * (x + z - 2 * y) + a[1] + b[1];
      const at = `${v} ${FACE[i]}`;
      out.set(k, solid[v] ? at : `${out.get(k) || ''}, ${at}`);
    }
  }
  return { out, drawn };
}

test('3D view: a block is left out only where nothing of it could be seen, so the picture stays the same (random bases, all four sides)', () => {
  let all = 0, left = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const S = adoptSettings(randomSettings(rng(seed), Object.keys(presets(cat)), { width: 48, length: 56 }), cat);
    const { W, L, H, vox, pal } = compute(S, cat, false).model;
    const solid = pal.map(p => !!p && !(p.flags & 1) && p.shape == null);
    for (let rot = 0; rot < 4; rot++) {
      const w = rot % 2 ? L : W, l = rot % 2 ? W : L, cut = rot === 3 ? H >> 1 : H;
      const src = (x, z) => rot === 0 ? [x, z] : rot === 1 ? [z, L - 1 - x] : rot === 2 ? [W - 1 - x, L - 1 - z] : [W - 1 - z, x];
      const get = (x, z, y) => { const [a, b] = src(x, z); return vox[a + W * (b + L * y)]; };
      // (the view works out once, for the whole build, what hides each cell: right for every cut)
      const by = hiddenBy(get, solid, w, l, H), at = hiddenCells(get, solid, w, l, cut);
      for (let i = 0; i < w * l * cut; i++) if ((by[i] < cut) !== !!at[i]) assert.fail(`seed ${seed}, side ${rot}: cell ${i} cut at ${cut}`);
      const full = picture(get, solid, w, l, cut), less = picture(get, solid, w, l, cut, hiddenCells(get, solid, w, l, cut));
      assert.equal(less.out.size, full.out.size, `seed ${seed}, side ${rot}: as much of the screen is drawn`);
      for (const [k, a] of full.out) if (less.out.get(k) !== a) assert.fail(`seed ${seed}, side ${rot}: ${a} became ${less.out.get(k)}`);
      all += full.drawn; left += less.drawn;
    }
  }
  assert.ok(left < all * 0.7, `a good part of the blocks is left out (${left} of ${all} drawn)`);
});
