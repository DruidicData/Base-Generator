// Canvas renderers: top-down layer plan and isometric 3D view.

const hexRGB = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
export const shade = (rgb, k) => `rgb(${Math.round(rgb[0] * k)},${Math.round(rgb[1] * k)},${Math.round(rgb[2] * k)})`;

export function palRGB(pal) { return pal.map(p => p ? hexRGB(p.color || '8a8f94') : null); }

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
  const put = (x, z, c, a = 1) => {
    for (let py = 0; py < cell; py++) for (let px = 0; px < cell; px++) {
      const o = ((z * cell + py) * W * cell + x * cell + px) * 4;
      d[o] = d[o] * (1 - a) + c[0] * a; d[o + 1] = d[o + 1] * (1 - a) + c[1] * a; d[o + 2] = d[o + 2] * (1 - a) + c[2] * a; d[o + 3] = 255;
    }
  };
  for (let i = 0; i < d.length; i += 4) { d[i] = bg[0]; d[i + 1] = bg[1]; d[i + 2] = bg[2]; d[i + 3] = 255; }
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const v = y < H ? vox[x + W * (z + L * y)] : 0;
    if (v) {
      const p = pal[v];
      put(x, z, rgb[v], 1);
      if (p.flags & 1) put(x, z, [255, 255, 255], 0.25);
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
      if (vb) put(x, z, rgb[vb], 0.28);
      if (opt.light && model.light && vb && !(pal[vb].flags & 1)) {
        const lv = model.light[x + W * (z + L * y)];
        if (lv <= 7) put(x, z, [235, 55, 55], 0.85);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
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

// ---------------------------------------------------------------- isometric view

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
  const get = (x, z, y) => {
    if (x < 0 || z < 0 || x >= Wr || z >= Lr || y < 0 || y >= cut) return 0;
    const [ox, oz] = src(x, z);
    return vox[ox + W * (oz + L * y)];
  };
  const cw = (Wr + Lr) * a + 4, ch = (Wr + Lr) * a / 2 + cut * b + 4;
  cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = opt.bg || '#0f1d1f';
  ctx.fillRect(0, 0, cw, ch);
  const rgb = palRGB(pal);
  const transp = pal.map(p => p && (p.flags & 1));
  const bright = pal.map(p => p && (p.glow || p.light > 0 || (p.flags & 8)));
  const ox = Lr * a + 2, oy = cut * b + 2;
  const P = (x, z, y) => [ox + (x - z) * a, oy + (x + z) * a / 2 - y * b];
  const open = v => !v || transp[v];
  if (opt.ground) {
    ctx.fillStyle = opt.ground;
    const g = Math.min(opt.groundY | 0, cut);       // ground level: the main floor, above any basement
    const p0 = P(0, 0, g), p1 = P(Wr, 0, g), p2 = P(Wr, Lr, g), p3 = P(0, Lr, g);
    ctx.beginPath(); ctx.moveTo(...p0); ctx.lineTo(...p1); ctx.lineTo(...p2); ctx.lineTo(...p3); ctx.fill();
  }
  for (let s = 0; s < Wr + Lr - 1; s++) {
    for (let y = 0; y < cut; y++) {
      const x0 = Math.max(0, s - Lr + 1), x1 = Math.min(Wr - 1, s);
      for (let x = x0; x <= x1; x++) {
        const z = s - x;
        const v = get(x, z, y);
        if (!v) continue;
        const top = y === cut - 1 || open(get(x, z, y + 1)) && get(x, z, y + 1) !== v;
        const right = open(get(x + 1, z, y)) && get(x + 1, z, y) !== v;
        const left = open(get(x, z + 1, y)) && get(x, z + 1, y) !== v;
        if (!top && !right && !left) continue;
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
    }
  }
  ctx.globalAlpha = 1;
}
