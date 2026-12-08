"""Stylized 16x16 tiles for each palette key, drawn in code.

They stand in for the real block textures, which belong to Mojang and the mod authors and are
not redistributed here. Run tools/extract_textures.py to render with the real ones locally.
"""
import random
from pathlib import Path
from PIL import Image

CONCRETE = {'white': (207, 213, 214), 'lgray': (125, 125, 115), 'gray': (54, 57, 61),
            'cyan': (21, 119, 136), 'black': (8, 10, 15),
            'blue': (45, 47, 143), 'red': (142, 33, 33), 'lime': (94, 169, 24), 'orange': (224, 97, 1),
            'purple': (100, 32, 156), 'magenta': (169, 48, 159), 'yellow': (241, 175, 21),
            'green': (73, 91, 36)}
NEON = {'neon': (52, 190, 150), 'neon_blue': (60, 130, 200), 'neon_red': (255, 140, 110),
        'neon_lime': (175, 228, 141), 'neon_orange': (255, 190, 100), 'neon_purple': (130, 60, 165),
        'neon_magenta': (190, 60, 180), 'neon_yellow': (250, 225, 150), 'neon_green': (97, 216, 104)}


def _noise(base, seed, amp=4):
    rnd = random.Random(seed)
    im = Image.new('RGBA', (16, 16))
    for y in range(16):
        for x in range(16):
            d = rnd.randint(-amp, amp)
            im.putpixel((x, y), tuple(max(0, min(255, c + d)) for c in base) + (255,))
    return im


def tile(key):
    if key in CONCRETE:
        return _noise(CONCRETE[key], key)
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    px = im.load()
    for y in range(16):
        for x in range(16):
            edge = x in (0, 15) or y in (0, 15)
            if key == 'ceiling':        # large white lab tile with a fine bevel
                px[x, y] = (201, 208, 211, 255) if edge else ((236, 240, 241, 255) if x + y > 3 else (246, 248, 249, 255))
            elif key == 'aisle':        # four-square lab floor tile
                grout = x in (0, 7, 8, 15) or y in (0, 7, 8, 15)
                px[x, y] = (150, 160, 164, 255) if grout else (196, 203, 206, 255)
            elif key == 'vent':         # wall panel with three slots
                slot = 2 <= x <= 13 and y in (4, 5, 8, 9, 12) and y != 12
                px[x, y] = (196, 202, 205, 255) if edge else ((70, 78, 82, 255) if slot else (228, 232, 234, 255))
            elif key in NEON:           # neonite: flat saturated glow
                c = NEON[key]
                px[x, y] = tuple(int(v * .85) for v in c) + (255,) if edge else c + (255,)
            elif key == 'glow':         # pale cyan glow block
                d = ((x - 7.5) ** 2 + (y - 7.5) ** 2) ** .5 / 10.6
                px[x, y] = (int(236 - 80 * d), int(252 - 30 * d), int(255 - 12 * d), 255)
            elif key == 'glass':        # clear thick glass, light frame and glint
                glint = (x, y) in ((3, 4), (4, 3), (11, 12), (12, 11))
                px[x, y] = (214, 236, 242, 230) if edge else ((255, 255, 255, 220) if glint else (190, 225, 235, 45))
            elif key == 'tinted':       # dark tinted glass
                px[x, y] = (72, 64, 82, 235) if edge else (40, 34, 48, 175)
    return im


def write_all(keys, out_dir):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    for k in keys:
        tile(k).save(out / f'{k}.png')
