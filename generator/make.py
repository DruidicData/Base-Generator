"""Rebuild everything from the design: schematic, planner data, tiles and renders.

    python generator/make.py                       # stylized tiles (what the repo ships)
    python generator/make.py --textures tex-real   # real textures from tools/extract_textures.py
"""
import argparse, base64, collections, json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import build, export, render, tiles  # noqa: E402

NAMES = {
    'white': 'White Concrete', 'lgray': 'Light Gray Concrete', 'gray': 'Gray Concrete',
    'cyan': 'Cyan Concrete', 'black': 'Black Concrete',
    'ceiling': 'Laboratory Block (large tile)', 'aisle': 'Laboratory Block (floor tile)',
    'vent': 'Laboratory Block (wall vents)', 'glow': 'Froglight (pale)', 'neon': 'Glowing neonite, teal (Core)',
    'glass': 'Thickened Glass', 'tinted': 'Tinted Glass',
}
for _a, _rm in {'blue': 'North Hall', 'red': 'South Hall', 'lime': 'West Wing', 'orange': 'East Wing',
                'purple': 'NW Lab', 'magenta': 'NE Lab', 'yellow': 'SE Lab', 'green': 'SW Lab'}.items():
    _t = {'lime': 'Lime', 'magenta': 'Magenta'}.get(_a, _a.capitalize())
    NAMES[_a] = f'{_t} Concrete ({_rm})'
    NAMES['neon_' + _a] = f'Glowing neonite ({_rm})'
NAMES['cyan'] = 'Cyan Concrete (Core, links)'
MODS = {'ArchitectureCraft': 'ArchitectureCraft + Chisel', 'etfuturum': 'Et Futurum Requiem', 'chisel': 'Chisel', 'Ztones': 'Ztones',
        'ExtraUtilities': 'Extra Utilities', 'minecraft': 'Minecraft'}
ORIGIN = [-1238, 62, -974]   # Schematica origin (NW bottom corner) in the seed world


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--textures', help='folder of real 16x16 textures (default: stylized tiles)')
    a = ap.parse_args()

    export.validate(build.P)
    g, room, B = build.build()
    keys = list(build.P)
    used = collections.Counter(x for x in B.flatten() if x)

    out = ROOT / 'schematics' / 'lush_cave_lab_base.schematic'
    out.parent.mkdir(exist_ok=True)
    export.export_schematic(B, out)

    tex = ROOT / 'docs' / 'tex'
    tiles.write_all(keys, tex)
    if a.textures:
        tex = Path(a.textures)

    render.render_all(B, ROOT / 'docs', tex)

    idx = {k: i + 1 for i, k in enumerate(keys)}
    H, L, W = B.shape
    layers = [''.join(chr(48 + idx[B[h, z, x]]) if B[h, z, x] else '.'
                      for z in range(L) for x in range(W)) for h in range(H)]
    def bid(k):
        if k in build.TE:
            return f"{build.P[k][0]} (Square, {build.TE[k]['BaseName']}:{build.TE[k]['BaseData']})"
        return f'{build.P[k][0]}:{build.P[k][1]}'
    pal = [{'k': k, 'name': NAMES.get(k, k), 'id': bid(k),
            'mod': MODS.get(build.P[k][0].split(':')[0], build.P[k][0].split(':')[0]), 'n': used[k],
            'tex': 'data:image/png;base64,' + base64.b64encode((tex / f'{k}.png').read_bytes()).decode()}
           for k in keys]
    (ROOT / 'docs' / 'layers.json').write_text(json.dumps(
        {'layers': layers, 'pal': pal, 'origin': ORIGIN, 'size': [W, H, L]}, separators=(',', ':')))
    print(f'{sum(used.values())} blocks -> {out.relative_to(ROOT)}, docs/layers.json, docs/*.png')


if __name__ == '__main__':
    main()
