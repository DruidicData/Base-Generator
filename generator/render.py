"""Isometric preview renderer using the real block textures (16px) from the GTNH 2.9.2 jars."""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
import build
from pathlib import Path
TEX = Path(__file__).resolve().parent.parent / 'docs' / 'tex'

S = 10
TRANSP = {'glass', 'tinted'}
BRIGHT = {'glow', 'neon'} | {'neon_' + a for a in ('blue', 'red', 'lime', 'orange', 'purple', 'magenta', 'yellow', 'green')}


def face_sprite(tex, quad, shade, size):
    """Map a 16x16 texture onto a parallelogram given by origin o and edge vectors a (u) and b (v)."""
    o, a, b = (np.array(p, float) for p in quad)
    out = np.zeros((size[1], size[0], 4), np.uint8)
    t = np.array(tex.convert('RGBA'))
    M = np.linalg.inv(np.array([a, b]).T)
    ys, xs = np.mgrid[0:size[1], 0:size[0]]
    p = np.stack([xs + 0.5 - o[0], ys + 0.5 - o[1]], -1) @ M.T
    u, v = p[..., 0], p[..., 1]
    m = (u >= 0) & (u < 1) & (v >= 0) & (v < 1)
    tu = np.clip((u * 16).astype(int), 0, 15); tv = np.clip((v * 16).astype(int), 0, 15)
    px = t[tv, tu].astype(float)
    px[..., :3] *= shade
    out[m] = np.clip(px[m], 0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')


def sprites(key):
    tex = Image.open(TEX / f'{key}.png')
    w, h = 2 * S, 2 * S
    sh = (1.0, 1.0, 1.0) if key in BRIGHT else (1.0, 0.82, 0.66)
    top = face_sprite(tex, ((S, 0), (S, S / 2), (-S, S / 2)), sh[0], (w, h))
    south = face_sprite(tex, ((0, S / 2), (S, S / 2), (0, S)), sh[1], (w, h))
    east = face_sprite(tex, ((S, S), (S, -S / 2), (0, S)), sh[2], (w, h))
    return top, south, east


def render(B, path, hmax=16, title=None):
    H, L, W = B.shape
    keys = {k for k in B.flatten() if k}
    SP = {k: sprites(k) for k in keys}
    water = face_sprite(Image.new('RGBA', (16, 16), (40, 90, 150, 255)), ((S, 0), (S, S / 2), (-S, S / 2)), 1.0, (2 * S, 2 * S))
    pad = 6
    cw = (W + L) * S + 2 * pad * S
    ch = (W + L) * S // 2 + (hmax + 2) * S + 2 * pad * S
    img = Image.new('RGBA', (cw, ch), (18, 28, 24, 255))
    ox = L * S + pad * S
    oy = (hmax + 1) * S + pad * S

    def get(y, z, x):
        if 0 <= y <= hmax and 0 <= z < L and 0 <= x < W:
            return B[y, z, x]
        return None

    for d in range(-pad, W + L + pad):
        for x in range(-pad, W + pad):
            z = d - x
            if not (-pad <= z < L + pad):
                continue
            sx = ox + (x - z) * S - S
            if not (0 <= z < L and 0 <= x < W) or B[0, z, x] is None and not any(B[h, z, x] for h in range(hmax + 1)):
                img.alpha_composite(water, (sx, oy + (x + z) * S // 2 - 0 * S))
                if not (0 <= z < L and 0 <= x < W):
                    continue
            for y in range(0, hmax + 1):
                k = B[y, z, x]
                if not k:
                    continue
                sy = oy + (x + z) * S // 2 - y * S
                top, south, east = SP[k]
                def open_(n):
                    return n is None or (n in TRANSP and n != k)
                if open_(get(y + 1, z, x)): img.alpha_composite(top, (sx, sy))
                if open_(get(y, z + 1, x)): img.alpha_composite(south, (sx, sy))
                if open_(get(y, z, x + 1)): img.alpha_composite(east, (sx, sy))
    if title:
        d = ImageDraw.Draw(img)
        try:
            f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', max(14, S + 6))
        except OSError:
            f = None
        d.text((pad * S // 2, pad * S // 2), title, fill=(220, 240, 240), font=f)
    img.convert('RGB').save(path)


def render_all(B, out_dir, tex_dir=None):
    global TEX
    if tex_dir:
        TEX = Path(tex_dir)
    out = Path(out_dir)
    render(B, out / 'exterior.png', 16, 'Exterior (glow-berry ceiling not shown)')
    C = B.copy(); C[6:] = None
    render(C, out / 'cutaway.png', 16, 'Cutaway at 5 blocks: floors, doorways, light bars')
