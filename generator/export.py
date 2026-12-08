"""Export the base as a Schematica .schematic (Alpha + SchematicaMapping) and as setblock commands."""
import sys, nbtlib, numpy as np
from pathlib import Path
from nbtlib import tag
import build

REGISTRY = Path(__file__).resolve().parent / 'data' / 'gtnh-2.9.2-blocks.txt'


def validate(P):
    """Every block name must exist in the GTNH 2.9.2 block registry."""
    known = {l.strip() for l in REGISTRY.read_text().splitlines() if l and not l.startswith('#')}
    bad = sorted({n for n, _ in P.values() if n not in known})
    if bad:
        raise SystemExit(f'not in the GTNH 2.9.2 block registry: {bad}')


def export_schematic(B, path):
    H, L, W = B.shape            # h, row(z), col(x)
    keys = sorted({k for k in B.flatten() if k})
    names = sorted({build.P[k][0] for k in keys})
    local = {n: i + 1 for i, n in enumerate(names)}     # air = 0
    blocks = np.zeros(W * L * H, np.uint8); data = np.zeros(W * L * H, np.uint8)
    tes = []
    for y in range(H):
        for z in range(L):
            for x in range(W):
                k = B[y, z, x]
                if k:
                    i = x + (y * L + z) * W
                    n, m = build.P[k]
                    blocks[i] = local[n]; data[i] = m
                    if k in build.TE:
                        tes.append(tile_entity(build.TE[k], x, y, z))
    root = nbtlib.File({
        'Width': tag.Short(W), 'Height': tag.Short(H), 'Length': tag.Short(L),
        'Materials': tag.String('Alpha'),
        'Blocks': tag.ByteArray(blocks.astype(np.int8)),
        'Data': tag.ByteArray(data.astype(np.int8)),
        'Entities': tag.List[tag.Compound]([]),
        'TileEntities': tag.List[tag.Compound](tes),
        'SchematicaMapping': tag.Compound({n: tag.Int(i) for n, i in local.items()}),
    }, root_name='Schematic')
    root.save(path, gzipped=True)
    return local

def tile_entity(te, x, y, z):
    c = {'x': tag.Int(x), 'y': tag.Int(y), 'z': tag.Int(z)}
    for k, v in te.items():
        c[k] = tag.String(v) if isinstance(v, str) else tag.Int(v)
    return tag.Compound(c)


def te_json(te):
    return '{' + ','.join(f'{k}:"{v}"' if isinstance(v, str) else f'{k}:{v}'
                          for k, v in te.items() if k != 'id') + '}'


def setblock_cmds(B, ox, oy, oz):
    out = []
    H, L, W = B.shape
    for y in range(H):
        for z in range(L):
            for x in range(W):
                k = B[y, z, x]
                if k:
                    n, m = build.P[k]
                    tail = ' ' + te_json(build.TE[k]) if k in build.TE else ''
                    out.append(f'setblock {ox+x} {oy+y} {oz+z} {n} {m} replace{tail}')
    return out

if __name__ == '__main__':
    validate(build.P)
    g, room, B = build.build()
    m = export_schematic(B, sys.argv[1] if len(sys.argv) > 1 else 'schematics/lush_cave_lab_base.schematic')
    print('mapping', m)
