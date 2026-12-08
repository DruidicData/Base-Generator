"""Copy the real block textures for the palette out of your own GTNH 2.9.2 mods folder.

    python tools/extract_textures.py /path/to/GTNH/mods
    python generator/make.py --textures tex-real

Writes tex-real/ (git-ignored), so the renders and planner use the real textures locally.
"""
import sys, zipfile, glob
from pathlib import Path

SRC = {  # key: (jar glob, path inside jar)
    'white':   ('etfuturum-*.jar', 'assets/minecraft/textures/blocks/white_concrete.png'),
    'lgray':   ('etfuturum-*.jar', 'assets/minecraft/textures/blocks/light_gray_concrete.png'),
    'gray':    ('etfuturum-*.jar', 'assets/minecraft/textures/blocks/gray_concrete.png'),
    'cyan':    ('etfuturum-*.jar', 'assets/minecraft/textures/blocks/cyan_concrete.png'),
    'black':   ('etfuturum-*.jar', 'assets/minecraft/textures/blocks/black_concrete.png'),
    'tinted':  ('etfuturum-*.jar', 'assets/minecraft/textures/blocks/tinted_glass.png'),
    'ceiling': ('chisel-*.jar', 'assets/chisel/textures/blocks/laboratory/largetile.png'),
    'aisle':   ('chisel-*.jar', 'assets/chisel/textures/blocks/laboratory/floortile.png'),
    'vent':    ('chisel-*.jar', 'assets/chisel/textures/blocks/laboratory/wallvents-top.png'),
    'glow':    ('chisel-*.jar', 'assets/chisel/textures/blocks/froglight/0.png'),
    'neon':    ('chisel-*.jar', 'assets/chisel/textures/blocks/neonite/6.png'),
    'glass':   ('extrautilities-*.jar', 'assets/extrautils/textures/blocks/ConnectedTextures/glass1.png'),
}
_C = {'blue': ('blue', 7), 'red': ('red', 0), 'lime': ('lime', 4), 'orange': ('orange', 1),
      'purple': ('purple', 12), 'magenta': ('magenta', 13), 'yellow': ('yellow', 2), 'green': ('green', 5)}
for _k, (_tex, _n) in _C.items():
    SRC[_k] = ('etfuturum-*.jar', f'assets/minecraft/textures/blocks/{_tex}_concrete.png')
    SRC['neon_' + _k] = ('chisel-*.jar', f'assets/chisel/textures/blocks/neonite/{_n}.png')

def main(mods, out='tex-real'):
    o = Path(out); o.mkdir(exist_ok=True)
    for key, (pat, inner) in SRC.items():
        jars = glob.glob(str(Path(mods) / pat))
        if not jars:
            sys.exit(f'no jar matching {pat} in {mods}')
        with zipfile.ZipFile(jars[0]) as z:
            (o / f'{key}.png').write_bytes(z.read(inner))
        print(f'{key:8s} <- {Path(jars[0]).name}:{inner}')

if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(*sys.argv[1:3])
