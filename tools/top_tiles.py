"""Add top textures to docs/blocks.json and docs/textures.png for blocks whose top differs from their side.

    python tools/top_tiles.py CLIENT_JAR [MORE_JARS_OR_DIRS...]

The atlas holds one texture per block, the one the game draws on its side (tools/build_catalog.py). For a
few ground blocks the top looks nothing like the side: a grass block's side is dirt under a green strip,
its top all grass. This adds each of those tops as a tile of its own and lists it in blocks.json "tops"
as [id, meta, tile]; the views draw it on upward faces. Run it after build_catalog.py, which calls it.

CLIENT_JAR is the Minecraft 1.7.10 client jar; the others (jars or folders, such as Et Futurum
Requiem's jar from the mods folder or its source checkout's src/main/resources) are searched for the
textures it lacks. Running it again replaces the tiles it added before.
"""
import io, json, sys, zipfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
# (id, meta, texture as assets/<domain>/textures/blocks/<name>.png, tint): tint is the colour the game
# multiplies a grey texture by (grass is tinted by biome; None for a texture already in colour). Grass is
# tinted to its catalogue colour, so the textured and plain views agree.
TOPS = [
    ('minecraft:grass', 0, 'minecraft:grass_top', 'catalogue'),
    ('minecraft:mycelium', 0, 'minecraft:mycelium_top', None),
    ('minecraft:dirt', 2, 'minecraft:dirt_podzol_top', None),
    ('minecraft:farmland', 0, 'minecraft:farmland_dry', None),
    ('etfuturum:grass_path', 0, 'minecraft:dirt_path_top', None),
]


def finder(sources):
    zips = [zipfile.ZipFile(s) for s in sources if Path(s).is_file()]
    dirs = [Path(s) for s in sources if Path(s).is_dir()]

    def find(tex):
        dom, name = tex.split(':', 1)
        rel = f'assets/{dom}/textures/blocks/{name}.png'
        for z in zips:
            if rel in z.namelist():
                return Image.open(io.BytesIO(z.read(rel))).convert('RGBA')
        for d in dirs:
            for p in (d / rel, *d.glob(f'**/{rel}')):
                if p.is_file():
                    return Image.open(p).convert('RGBA')
        return None
    return find


def pixels(im):
    return list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata())


def tinted(im, hexc):
    """im times a colour chosen so its average comes out as hexc"""
    px = [p for p in pixels(im) if p[3] > 20]
    avg = [sum(p[i] for p in px) / len(px) for i in range(3)]
    want = [int(hexc[i * 2:i * 2 + 2], 16) for i in range(3)]
    k = [want[i] / max(1, avg[i]) for i in range(3)]
    out = Image.new('RGBA', im.size)
    out.putdata([tuple(min(255, round(p[i] * k[i])) for i in range(3)) + (p[3],) for p in pixels(im)])
    return out


def main(sources, out_path=ROOT / 'docs' / 'blocks.json'):
    out_path = Path(out_path)
    data = json.loads(out_path.read_text())
    atlas_path = out_path.parent / 'textures.png'
    atlas = Image.open(atlas_path).convert('RGBA')
    cols = atlas.width // 16
    find = finder(sources)
    colour = {(b[0], b[1]): b[4] for b in data['blocks']}
    # tiles added by an earlier run are reused, so running again doesn't grow the atlas
    old = {(t[0], t[1]): t[2] for t in data.get('tops', [])}
    free = sorted(old.values())
    n = data['tiles']
    if free and free[-1] == n - 1 and free == list(range(n - len(free), n)):
        n -= len(free)                         # they sit at the end: start again from there
    tops = []
    for bid, meta, tex, tint in TOPS:
        if (bid, meta) not in colour:
            continue
        im = find(tex)
        if im is None:
            print('no texture', tex, 'for', f'{bid}:{meta}', '- skipped')
            continue
        if tint == 'catalogue':
            im = tinted(im, colour[(bid, meta)])
        elif tint:
            im = tinted(im, tint)
        tops.append([bid, meta, n])
        rows = -(-(n + 1) // cols)
        if rows * 16 > atlas.height:
            grown = Image.new('RGBA', (atlas.width, rows * 16))
            grown.paste(atlas, (0, 0))
            atlas = grown
        atlas.paste(im.resize((16, 16), Image.NEAREST), ((n % cols) * 16, (n // cols) * 16))
        n += 1
    # clear anything past the last tile (an earlier run's leftovers) and trim empty rows
    rows = -(-n // cols)
    atlas = atlas.crop((0, 0, atlas.width, rows * 16))
    for t in range(n, rows * cols):
        atlas.paste((0, 0, 0, 0), ((t % cols) * 16, (t // cols) * 16, (t % cols) * 16 + 16, (t // cols) * 16 + 16))
    data['tiles'] = n
    data['tops'] = tops
    out_path.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    atlas.save(atlas_path, optimize=True)
    print(len(tops), 'top textures;', n, 'tiles')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1:])
