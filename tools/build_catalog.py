"""Build docs/blocks.json: the block picker catalogue for the web planner.

    python tools/build_catalog.py MODS_DIR CLIENT_JAR [out.json]

MODS_DIR is a GTNH 2.9.2 mods folder and CLIENT_JAR the Minecraft 1.7.10 client jar (for vanilla
textures). Writes names, ids, metas and one average colour per block, and the texture each colour
came from into a 16 x 16-per-block atlas (docs/textures.png) for the 3D preview. The textures belong
to Mojang and the mod authors: the jar each one came from is recorded, and the credits list in
README.md (between the texture-credits markers) is rewritten from it.

Sources, in order of quality:
  * curated vanilla / Et Futurum families (hand-listed metas and labels)
  * every Chisel carvable block, variants read from Chisel's own registration code
  * every Ztones set (16 variants each)
  * GregTech casings, glass, concrete and stone blocks, names from GregTech's lang file
  * every other registered block (meta 0), named from its mod's lang file where possible

Then the game's own data (data/gtnh-2.9.2-game, dumped from a running client by tools/blockdump, see
README.md) corrects every block it covers: the texture the game draws on its side, the colour of that
texture (times the block's tint, for grass and leaves), whether it's a full block, see-through, a tile
entity, or shows different textures on different sides, and its light. It also adds every variant in the
game's creative lists that the sources above miss, named as the game names it.

Then tools/top_tiles.py adds top textures for the few blocks whose top looks unlike their side (grass).

Last, tools/tiers.py adds each block's progression tier (from data/gtnh-2.9.2-recipes, dumped by
tools/recipedump; see README.md, Block tiers).
"""
import io, json, re, subprocess, sys, zipfile, glob, tempfile, os
from collections import defaultdict
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
REG = ROOT / 'data' / 'gtnh-2.9.2-blocks.txt'
DYES = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
        'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black']
DYE_LABEL = [d.replace('_', ' ').title() for d in DYES]
VAN_DYE = [d.replace('light_gray', 'silver') for d in DYES]   # 1.7.10 texture names

GROUPS = ['Concrete & colour', 'Stone & brick', 'Glass', 'Light sources', 'Lab & tech',
          'Metal & machine casings', 'Chisel', 'Ztones', 'Wood', 'Other']
G = {g: i for i, g in enumerate(GROUPS)}
TRANSP, APPROX, PARTIAL, FAKEGLOW, TILE_ENTITY, SIDES = 1, 2, 4, 8, 16, 32
GAME = ROOT / 'data' / 'gtnh-2.9.2-game'
PARTIAL_NAME = re.compile(r'stair|slab|pane|fence|wall$|_wall|door|trapdoor|button|plate|torch|sign|ladder|rail|carpet|flower|sapling|leaves|grass|vine|crop|mushroom|bed|chest|banner|lever|wire|pipe|cable|frame', re.I)


def hue_name(hexc):
    import colorsys
    r, g, b = (int(hexc[i:i + 2], 16) / 255 for i in (0, 2, 4))
    h, l, sat = colorsys.rgb_to_hls(r, g, b)
    if sat < .18 or l < .08 or l > .93:
        return 'black' if l < .2 else 'white' if l > .8 else 'gray'
    names = [(15, 'red'), (40, 'orange'), (65, 'yellow'), (90, 'lime'), (150, 'green'), (185, 'teal'),
             (200, 'cyan'), (250, 'blue'), (280, 'indigo'), (300, 'purple'), (330, 'magenta'), (350, 'pink'), (361, 'red')]
    hd = h * 360
    n = next(nm for lim, nm in names if hd < lim)
    return ('dark ' if l < .3 else 'light ' if l > .7 else '') + n


# blocks the game tints by biome (their textures are grey) or that have no plain texture to sample
COLOR_OVERRIDE = {'minecraft:grass': '6c9a3f', 'etfuturum:grass_path': '94794a', 'minecraft:leaves': '4f7a2a'}
LIGHT_OVERRIDE = {'chisel:lantern': 15, 'chisel:glowstone': 15, 'chisel:froglight': 15}


def avg_color(data):
    try:
        im = Image.open(io.BytesIO(data)).convert('RGBA')
    except Exception:
        return None
    w, h = im.size
    if h > w:
        im = im.crop((0, 0, w, w))          # animated strip: first frame
    im = im.resize((16, 16)) if im.size != (16, 16) else im
    px = [p for p in im.getdata() if p[3] > 20]
    if not px:
        return None
    n = len(px)
    return '%02x%02x%02x' % tuple(sum(p[i] for p in px) // n for i in range(3))


LAST = None          # (jar, path) of the texture the last colour was read from


def tile(data):
    """A texture as one 16 x 16 RGBA tile: the first frame of an animation, scaled with nearest pixels."""
    im = Image.open(io.BytesIO(data)).convert('RGBA')
    w, h = im.size
    if h > w:
        im = im.crop((0, 0, w, w))
    return im.resize((16, 16), Image.NEAREST) if im.size != (16, 16) else im


class Jar:
    def __init__(self, path):
        self.path = path
        self.z = zipfile.ZipFile(path)
        self.names = self.z.namelist()
        self.set = set(self.names)
        self.tex = [n for n in self.names if '/textures/blocks/' in n and n.endswith('.png')]

    def color(self, path):
        global LAST
        c = avg_color(self.z.read(path)) if path in self.set else None
        LAST = (self, path) if c else None
        return c

    def modinfo(self):
        """name, url and authors from mcmod.info, where the jar has one"""
        if 'mcmod.info' not in self.set:
            return {}
        try:
            d = json.loads(self.z.read('mcmod.info').decode('utf-8', 'replace'), strict=False)
        except Exception:
            return {}
        lst = d.get('modList', d) if isinstance(d, dict) else d
        return lst[0] if lst else {}

    def lang(self):
        out = {}
        for n in self.names:
            if n.lower().endswith('lang/en_us.lang'):
                for line in self.z.read(n).decode('utf-8', 'replace').splitlines():
                    if '=' in line and not line.lstrip().startswith(('#', '//')):
                        k, v = line.split('=', 1)
                        out.setdefault(k.strip(), v.strip())
        return out


def javap_strings(classdir, cls):
    r = subprocess.run(['javap', '-c', '-constants', str(cls)], capture_output=True, text=True, cwd=classdir)
    return r.stdout.splitlines()


def chisel_variants(jar_path, lang, registry):
    """Parse Chisel's Features classes: addVariation(desc, meta, texture) ... registerAll(block, name)."""
    tmp = tempfile.mkdtemp()
    with zipfile.ZipFile(jar_path) as z:
        cls = [n for n in z.namelist() if n.startswith('team/chisel/') and n.endswith('.class')]
        z.extractall(tmp, cls)
    out = defaultdict(list)          # name -> [(meta, label, tex)]
    info = {}
    files = [c for c in cls if 'Features' in c]
    for c in files:
        lines = javap_strings(tmp, c)
        pend, light, glow, glass = [], None, False, False
        consts = []
        for ln in lines:
            m = re.search(r'// (String|float|int) (.*)$', ln)
            if m:
                consts.append((m.group(1), m.group(2)))
            m2 = re.search(r'\b(iconst_(\d)|bipush\s+(\d+)|sipush\s+(\d+))', ln)
            if m2 and 'ldc' not in ln:
                v = m2.group(2) or m2.group(3) or m2.group(4)
                consts.append(('int', v))
            if 'BlockCarvableGlowie' in ln:
                glow = True
            if re.search(r'Glass|Pane', ln) and 'invokespecial' in ln:
                glass = True
            if 'func_149715_a' in ln and consts and consts[-1][0] == 'float':   # setLightLevel(float)
                light = round(float(consts[-1][1].rstrip('f')) * 15)
            if 'addVariation:(Ljava/lang/String;ILjava/lang/String;)V' in ln and len(consts) >= 3:
                (t1, desc), (t2, meta), (t3, tex) = consts[-3:]
                if t1 == 'String' and t2 == 'int' and t3 == 'String':
                    pend.append((int(meta), desc, tex))
            if 'registerAll:(Lnet/minecraft/block/Block;Ljava/lang/String;)V' in ln:
                s = [v for t, v in consts if t == 'String']
                if s and pend:
                    name = 'chisel:' + s[-1]
                    if name in registry:
                        out[name] += pend
                        info[name] = (light, glow, glass)
                pend, light, glow, glass = [], None, False, False
            if 'areturn' in ln or 'return' == ln.strip().split(':')[-1].strip():
                consts = consts[-6:]
    return out, info


def main(mods, client_jar, out_path):
    registry = [l.strip() for l in REG.read_text().splitlines() if l.strip() and not l.startswith('#')]
    regset = set(registry)
    jars = {Path(p).name: Jar(p) for p in glob.glob(os.path.join(mods, '*.jar'))}
    van = Jar(client_jar)

    def J(prefix):
        return next(j for n, j in jars.items() if n.lower().startswith(prefix.lower()))

    rows, seen = [], set()
    tiles, tile_of, tex_jar = [], {}, []          # atlas tiles; (jar, path) -> tile index; jar of each tile

    def add(bid, meta, label, grp, color, flags=0, light=0):
        global LAST
        src, LAST = (LAST if color else None), None
        if bid not in regset or (bid, meta) in seen:
            return
        seen.add((bid, meta))
        t = -1
        if src:
            key = (src[0].path, src[1])
            if key not in tile_of:
                try:
                    tiles.append(tile(src[0].z.read(src[1])))
                    tile_of[key] = len(tiles) - 1
                    tex_jar.append(src[0])
                except Exception:
                    tile_of[key] = -1
            t = tile_of[key]
        if bid in COLOR_OVERRIDE:
            color = COLOR_OVERRIDE[bid]
        if not color:
            flags |= APPROX
            color = '8a8f94'
        light = LIGHT_OVERRIDE.get(bid, light)
        if light and grp not in ('Glass',):
            grp = 'Light sources'
        if 'variant' in label and not flags & APPROX:
            label = f'{label} ({hue_name(color)})'
        rows.append([bid, meta, label, G[grp], color, flags, light, t])

    # ---------- vanilla ----------
    vt = lambda n: van.color(f'assets/minecraft/textures/blocks/{n}.png')
    for i, d in enumerate(VAN_DYE):
        add('minecraft:stained_hardened_clay', i, f'{DYE_LABEL[i]} Hardened Clay', 'Concrete & colour', vt(f'hardened_clay_stained_{d}'))
        add('minecraft:wool', i, f'{DYE_LABEL[i]} Wool', 'Concrete & colour', vt(f'wool_colored_{d}'))
        add('minecraft:stained_glass', i, f'{DYE_LABEL[i]} Stained Glass', 'Glass', vt(f'glass_{d}'), TRANSP)
    for bid, meta, label, grp, tex, fl, li in [
        ('minecraft:stone', 0, 'Stone', 'Stone & brick', 'stone', 0, 0),
        ('minecraft:stonebrick', 0, 'Stone Bricks', 'Stone & brick', 'stonebrick', 0, 0),
        ('minecraft:stonebrick', 1, 'Mossy Stone Bricks', 'Stone & brick', 'stonebrick_mossy', 0, 0),
        ('minecraft:stonebrick', 2, 'Cracked Stone Bricks', 'Stone & brick', 'stonebrick_cracked', 0, 0),
        ('minecraft:stonebrick', 3, 'Chiseled Stone Bricks', 'Stone & brick', 'stonebrick_carved', 0, 0),
        ('minecraft:double_stone_slab', 8, 'Smooth Stone (double slab)', 'Stone & brick', 'stone_slab_top', 0, 0),
        ('minecraft:sandstone', 0, 'Sandstone', 'Stone & brick', 'sandstone_normal', 0, 0),
        ('minecraft:sandstone', 1, 'Chiseled Sandstone', 'Stone & brick', 'sandstone_carved', 0, 0),
        ('minecraft:sandstone', 2, 'Smooth Sandstone', 'Stone & brick', 'sandstone_smooth', 0, 0),
        ('minecraft:quartz_block', 0, 'Block of Quartz', 'Stone & brick', 'quartz_block_side', 0, 0),
        ('minecraft:quartz_block', 1, 'Chiseled Quartz Block', 'Stone & brick', 'quartz_block_chiseled', 0, 0),
        ('minecraft:quartz_block', 2, 'Pillar Quartz Block', 'Stone & brick', 'quartz_block_lines', 0, 0),
        ('minecraft:brick_block', 0, 'Bricks', 'Stone & brick', 'brick', 0, 0),
        ('minecraft:nether_brick', 0, 'Nether Brick', 'Stone & brick', 'nether_brick', 0, 0),
        ('minecraft:obsidian', 0, 'Obsidian', 'Stone & brick', 'obsidian', 0, 0),
        ('minecraft:hardened_clay', 0, 'Hardened Clay', 'Concrete & colour', 'hardened_clay', 0, 0),
        ('minecraft:snow', 0, 'Snow Block', 'Stone & brick', 'snow', 0, 0),
        ('minecraft:end_stone', 0, 'End Stone', 'Stone & brick', 'end_stone', 0, 0),
        ('minecraft:glass', 0, 'Glass', 'Glass', 'glass', TRANSP, 0),
        ('minecraft:glowstone', 0, 'Glowstone', 'Light sources', 'glowstone', 0, 15),
        ('minecraft:lit_pumpkin', 0, "Jack o'Lantern", 'Light sources', 'pumpkin_face_on', 0, 15),
        ('minecraft:iron_block', 0, 'Block of Iron', 'Metal & machine casings', 'iron_block', 0, 0),
        ('minecraft:gold_block', 0, 'Block of Gold', 'Metal & machine casings', 'gold_block', 0, 0),
        ('minecraft:diamond_block', 0, 'Block of Diamond', 'Metal & machine casings', 'diamond_block', 0, 0),
        ('minecraft:emerald_block', 0, 'Block of Emerald', 'Metal & machine casings', 'emerald_block', 0, 0),
        ('minecraft:lapis_block', 0, 'Lapis Lazuli Block', 'Metal & machine casings', 'lapis_block', 0, 0),
        ('minecraft:redstone_block', 0, 'Block of Redstone', 'Metal & machine casings', 'redstone_block', 0, 0),
        ('minecraft:coal_block', 0, 'Block of Coal', 'Metal & machine casings', 'coal_block', 0, 0),
        ('minecraft:water', 0, 'Water', 'Other', 'water_still', TRANSP, 0),
    ]:
        add(bid, meta, label, grp, vt(tex), fl, li)
    for i, w in enumerate(['oak', 'spruce', 'birch', 'jungle', 'acacia', 'big_oak']):
        add('minecraft:planks', i, f"{['Oak', 'Spruce', 'Birch', 'Jungle', 'Acacia', 'Dark Oak'][i]} Planks", 'Wood', vt(f'planks_{w}'))

    # ---------- Et Futurum ----------
    ef = J('etfuturum')
    et = lambda n: ef.color(f'assets/minecraft/textures/blocks/{n}.png')
    for i, d in enumerate(DYES):
        add('etfuturum:concrete', i, f'{DYE_LABEL[i]} Concrete', 'Concrete & colour', et(f'{d}_concrete'))
        add('etfuturum:concrete_powder', i, f'{DYE_LABEL[i]} Concrete Powder', 'Concrete & colour', et(f'{d}_concrete_powder'))
        add(f'etfuturum:{d}_glazed_terracotta', 0, f'{DYE_LABEL[i]} Glazed Terracotta', 'Concrete & colour', et(f'{d}_glazed_terracotta'))
    add('etfuturum:tinted_glass', 0, 'Tinted Glass', 'Glass', et('tinted_glass'), TRANSP)
    for bid, label, tex, grp in [('deepslate', 'Deepslate', 'deepslate', 'Stone & brick'),
                                 ('cobbled_deepslate', 'Cobbled Deepslate', 'cobbled_deepslate', 'Stone & brick'),
                                 ('deepslate_bricks', 'Deepslate Bricks', 'deepslate_bricks', 'Stone & brick'),
                                 ('blackstone', 'Blackstone', 'blackstone', 'Stone & brick'),
                                 ('calcite', 'Calcite', 'calcite', 'Stone & brick'),
                                 ('tuff', 'Tuff', 'tuff', 'Stone & brick'),
                                 ('amethyst_block', 'Block of Amethyst', 'amethyst_block', 'Stone & brick'),
                                 ('copper_block', 'Block of Copper', 'copper_block', 'Metal & machine casings'),
                                 ('copper_grate', 'Copper Grate', 'copper_grate', 'Metal & machine casings'),
                                 ('chiseled_copper', 'Chiseled Copper', 'chiseled_copper', 'Metal & machine casings'),
                                 ('crying_obsidian', 'Crying Obsidian', 'crying_obsidian', 'Stone & brick'),
                                 ('smooth_stone', 'Smooth Stone', 'smooth_stone', 'Stone & brick'),
                                 ('smooth_quartz', 'Smooth Quartz', 'quartz_block_bottom', 'Stone & brick'),
                                 ('sea_lantern', 'Sea Lantern', 'sea_lantern', 'Light sources'),
                                 ('shroomlight', 'Shroomlight', 'shroomlight', 'Light sources'),
                                 ('bamboo_block', 'Block of Bamboo', 'bamboo_block', 'Wood'),
                                 ('cherry_planks', 'Cherry Planks', 'cherry_planks', 'Wood')]:
        add('etfuturum:' + bid, 0, label, grp, et(tex), 0, 15 if grp == 'Light sources' else 0)

    # vanilla, Et Futurum and mod blocks for the classic, nether, end and magical themes
    for bid, meta, label, grp, tex in [
        ('minecraft:cobblestone', 0, 'Cobblestone', 'Stone & brick', 'cobblestone'),
        ('minecraft:mossy_cobblestone', 0, 'Mossy Cobblestone', 'Stone & brick', 'cobblestone_mossy'),
        ('minecraft:netherrack', 0, 'Netherrack', 'Stone & brick', 'netherrack'),
        ('minecraft:soul_sand', 0, 'Soul Sand', 'Stone & brick', 'soul_sand'),
        ('minecraft:bookshelf', 0, 'Bookshelf', 'Wood', 'bookshelf'),
        ('minecraft:hay_block', 0, 'Hay Bale', 'Other', 'hay_block_side'),
        ('minecraft:gravel', 0, 'Gravel', 'Stone & brick', 'gravel'),
        ('minecraft:log', 0, 'Oak Log', 'Wood', 'log_oak'), ('minecraft:log', 1, 'Spruce Log', 'Wood', 'log_spruce'),
        ('minecraft:log', 2, 'Birch Log', 'Wood', 'log_birch'), ('minecraft:log', 3, 'Jungle Log', 'Wood', 'log_jungle'),
        ('minecraft:log2', 0, 'Acacia Log', 'Wood', 'log_acacia'), ('minecraft:log2', 1, 'Dark Oak Log', 'Wood', 'log_big_oak'),
    ]:
        add(bid, meta, label, grp, vt(tex))
    for bid, meta, label, grp, tex in [
        ('purpur_block', 0, 'Purpur Block', 'Stone & brick', 'purpur_block'),
        ('purpur_pillar', 0, 'Purpur Pillar', 'Stone & brick', 'purpur_pillar'),
        ('end_bricks', 0, 'End Stone Bricks', 'Stone & brick', 'end_bricks'),
        ('red_netherbrick', 0, 'Red Nether Bricks', 'Stone & brick', 'red_nether_bricks'),
        ('red_netherbrick', 1, 'Cracked Nether Bricks', 'Stone & brick', 'cracked_nether_bricks'),
        ('red_netherbrick', 2, 'Chiseled Nether Bricks', 'Stone & brick', 'chiseled_nether_bricks'),
        ('blackstone', 1, 'Polished Blackstone', 'Stone & brick', 'polished_blackstone'),
        ('blackstone', 2, 'Polished Blackstone Bricks', 'Stone & brick', 'polished_blackstone_bricks'),
        ('blackstone', 3, 'Cracked Polished Blackstone Bricks', 'Stone & brick', 'cracked_polished_blackstone_bricks'),
        ('blackstone', 4, 'Chiseled Polished Blackstone', 'Stone & brick', 'chiseled_polished_blackstone'),
        ('polished_deepslate', 0, 'Polished Deepslate', 'Stone & brick', 'polished_deepslate'),
        ('magma', 0, 'Magma Block', 'Stone & brick', 'magma'),
        ('soul_soil', 0, 'Soul Soil', 'Stone & brick', 'soul_soil'),
        ('nether_wart', 0, 'Nether Wart Block', 'Other', 'nether_wart_block'),
        ('copper_block', 1, 'Exposed Copper', 'Metal & machine casings', 'exposed_copper'),
        ('copper_block', 2, 'Weathered Copper', 'Metal & machine casings', 'weathered_copper'),
        ('copper_block', 3, 'Oxidized Copper', 'Metal & machine casings', 'oxidized_copper'),
        ('copper_block', 4, 'Cut Copper', 'Metal & machine casings', 'cut_copper'),
        ('copper_block', 5, 'Exposed Cut Copper', 'Metal & machine casings', 'exposed_cut_copper'),
        ('copper_block', 6, 'Weathered Cut Copper', 'Metal & machine casings', 'weathered_cut_copper'),
        ('copper_block', 7, 'Oxidized Cut Copper', 'Metal & machine casings', 'oxidized_cut_copper'),
        ('chiseled_copper', 1, 'Exposed Chiseled Copper', 'Metal & machine casings', 'exposed_chiseled_copper'),
        ('chiseled_copper', 2, 'Weathered Chiseled Copper', 'Metal & machine casings', 'weathered_chiseled_copper'),
        ('chiseled_copper', 3, 'Oxidized Chiseled Copper', 'Metal & machine casings', 'oxidized_chiseled_copper'),
    ]:
        add('etfuturum:' + bid, meta, label, grp, et(tex))
    add('etfuturum:coarse_dirt', 0, 'Coarse Dirt', 'Other', et('coarse_dirt'))
    add('minecraft:iron_bars', 0, 'Iron Bars', 'Metal & machine casings', vt('iron_bars'), TRANSP | PARTIAL)
    add('etfuturum:lantern', 0, 'Lantern', 'Light sources', et('lantern'), PARTIAL, 15)
    add('etfuturum:soul_lantern', 0, 'Soul Lantern', 'Light sources', et('soul_lantern'), PARTIAL, 10)
    tc = J('Thaumcraft-')
    tt = lambda n: tc.color(f'assets/thaumcraft/textures/blocks/{n}.png')
    for bid, meta, label, grp, tex in [
        ('blockCosmeticSolid', 0, 'Obsidian Tile', 'Stone & brick', 'obsidiantile'),
        ('blockCosmeticSolid', 2, 'Paving Stone of Travel', 'Stone & brick', 'paving_stone_travel'),
        ('blockCosmeticSolid', 3, 'Paving Stone of Warding', 'Stone & brick', 'paving_stone_warding'),
        ('blockCosmeticSolid', 4, 'Block of Thaumium', 'Metal & machine casings', 'thaumiumblock'),
        ('blockCosmeticSolid', 6, 'Arcane Stone Block', 'Stone & brick', 'pedestal_top'),
        ('blockCosmeticSolid', 7, 'Arcane Stone Bricks', 'Stone & brick', 'arcane_stone'),
        ('blockWoodenDevice', 6, 'Greatwood Planks', 'Wood', 'planks_greatwood'),
        ('blockWoodenDevice', 7, 'Silverwood Planks', 'Wood', 'planks_silverwood'),
        ('blockMagicalLog', 0, 'Greatwood Log', 'Wood', 'greatwoodside'),
        ('blockMagicalLog', 1, 'Silverwood Log', 'Wood', 'silverwoodside'),
    ]:
        add('Thaumcraft:' + bid, meta, label, grp, tt(tex))
    bop = J('BiomesOPlenty-')
    for w, label in [('dark', 'Dark Wood'), ('redwood', 'Redwood'), ('magic', 'Magic Wood'), ('cherry', 'Cherry'), ('fir', 'Fir'), ('pine', 'Pine'),
                     ('mahogany', 'Mahogany'), ('willow', 'Willow'), ('hell_bark', 'Hellbark')]:
        add(f'BiomesOPlenty:{w}Fence', 0, f'{label} Fence', 'Wood', bop.color(f'assets/biomesoplenty/textures/blocks/plank_{w}.png'), PARTIAL)
    wj = J('witchery-')
    for i, w in enumerate(['rowan', 'alder', 'hawthorn']):
        add('witchery:witchwood', i, f'{w.title()} Planks', 'Wood', wj.color(f'assets/witchery/textures/blocks/planks_{w}.png'))
        add('witchery:witchlog', i, f'{w.title()} Log', 'Wood', wj.color(f'assets/witchery/textures/blocks/log_{w}.png'))

    # ---------- Chisel ----------
    cj_path = next(p for p in glob.glob(os.path.join(mods, 'chisel-*.jar')))
    cj = jars[Path(cj_path).name]
    clang = cj.lang()
    variants, info = chisel_variants(cj_path, clang, regset)
    lab_like = re.compile(r'laboratory|technical|tyrian|factory|futura|circuit|hexplating|valentines|warning|neonite|glotek|antiblock|lightstone|voidstone|energizedvoidstone', re.I)
    for name in sorted(variants):
        short = name.split(':')[1]
        light, glow, glass = info.get(name, (None, False, False))
        base = clang.get(f'tile.chisel.{short}.name') or clang.get(f'tile.{short}.name') or short.replace('_', ' ').title()
        for meta, desc, tex in sorted(set(variants[name])):
            label = clang.get(desc, desc.split('.')[-2] if desc.count('.') > 2 else desc)
            col = None
            for cand in (tex, tex + '-ctm', tex + '-side', tex + '-top', tex + '/0'):
                col = cj.color(f'assets/chisel/textures/blocks/{cand}.png')
                if col:
                    break
            fl = (TRANSP if glass or 'glass' in short.lower() else 0) | (FAKEGLOW if glow else 0)
            li = light or 0
            grp = 'Light sources' if li else ('Glass' if fl & TRANSP else ('Lab & tech' if lab_like.search(short) else 'Chisel'))
            add(name, meta, f'{base} — {label}', grp, col, fl, li)
    # numbered texture folders (neonite, froglight, ...) registered in loops
    for name in sorted(n for n in regset if n.startswith('chisel:')):
        short = name.split(':')[1]
        folder = f'assets/chisel/textures/blocks/{short}/'
        nums = sorted({int(m.group(1)) for n in cj.tex if n.startswith(folder) for m in [re.match(re.escape(folder) + r'(\d+)\.png$', n)] if m})
        if not nums:
            continue
        base = clang.get(f'tile.chisel.{short}.name') or short.replace('_', ' ').title()
        light = 15 if short == 'froglight' else 0
        for i in nums:
            if i < 16:
                lbl = f'variant {i}'
                add(name, i, f'{base} — {lbl}', 'Light sources' if light else 'Lab & tech',
                    cj.color(f'{folder}{i}.png'), FAKEGLOW if short in ('neonite', 'glotek', 'antiBlock') else 0, light)

    # ---------- Ztones ----------
    zj = J('Ztones')
    for name in sorted(n for n in regset if n.startswith('Ztones:tile.')):
        s = name.split('tile.')[1].replace('Block', '')
        if s in ('glaxx',):
            fl = TRANSP
        else:
            fl = FAKEGLOW if s in ('zoea', 'korp', 'zion') else 0
        for i in range(16):
            add(name, i, f'Ztones {s.capitalize()} — variant {i}', 'Glass' if fl & TRANSP else 'Ztones',
                zj.color(f'assets/ztones/textures/blocks/sets/{s}/{s}_ ({i}).png'), fl)

    # ---------- GregTech ----------
    gj = J('gregtech-')
    glang = gj.lang()
    icons = {Path(n).stem: n for n in gj.tex if '/iconsets/' in n}

    def gt_color(label):
        toks = [t for t in re.split(r'[^A-Z0-9]+', label.upper()) if t and t not in ('MACHINE', 'CASING', 'BLOCK', 'OF')]
        best, score = None, 0
        for stem, path in icons.items():
            sc = sum(1 for t in toks if t in stem)
            if sc > score or (sc == score and best and len(stem) < len(best)):
                best, score = stem, sc
        return gj.color(icons[best]) if best and score else None

    for name in sorted(n for n in regset if n.startswith('gregtech:gt.block') and re.match(r'gregtech:gt\.block(casings|glass|concretes|stones|granites|metal|reinforced)', n)):
        short = name.split(':')[1]
        for i in range(16):
            label = glang.get(f'{short}.{i}.name')
            if not label:
                continue
            grp = 'Glass' if 'glass' in short else ('Stone & brick' if re.search('concrete|stone|granite', short) else 'Metal & machine casings')
            add(name, i, label, grp, gt_color(label), TRANSP if 'glass' in short else 0)

    # ---------- a few hand-picked extras ----------
    xu = J('extrautilities')
    for meta, label, tex in [(0, 'Thickened Glass', 'ConnectedTextures/glass1'), (1, 'Edged Glass', 'ConnectedTextures/glass2'),
                             (2, 'Carved Glass', 'ConnectedTextures/glass3'), (3, 'Golden Edged Glass', 'ConnectedTextures/glass4'),
                             (4, 'Obsidian Glass', 'ConnectedTextures/glass5'), (5, 'Swirling Glass', 'ConnectedTextures/glass6'),
                             (6, 'Glowstone Glass', 'ConnectedTextures/glass7'), (7, 'Heart Glass', 'ConnectedTextures/glass8'),
                             (8, 'Square Glass', 'ConnectedTextures/glass9'), (9, 'Dark Glass', 'ConnectedTextures/darkglass'),
                             (11, 'Reinforced Dark Glass', 'ConnectedTextures/darkglass')]:
        add('ExtraUtilities:decorativeBlock2', meta, label, 'Glass', xu.color(f'assets/extrautils/textures/blocks/{tex}.png'),
            TRANSP, 15 if meta == 6 else 0)
    ae = J('appliedenergistics2')
    add('appliedenergistics2:tile.BlockQuartzGlass', 0, 'Quartz Glass', 'Glass', ae.color('assets/appliedenergistics2/textures/blocks/BlockQuartzGlass.png'), TRANSP)
    add('appliedenergistics2:tile.BlockQuartzLamp', 0, 'Vibrant Quartz Glass', 'Light sources', ae.color('assets/appliedenergistics2/textures/blocks/BlockQuartzGlass.png'), TRANSP, 15)
    add('appliedenergistics2:tile.BlockQuartz', 0, 'Certus Quartz Block', 'Stone & brick', ae.color('assets/appliedenergistics2/textures/blocks/BlockQuartz.png'))
    add('appliedenergistics2:tile.BlockQuartzPillar', 0, 'Certus Quartz Pillar', 'Stone & brick', ae.color('assets/appliedenergistics2/textures/blocks/BlockQuartzPillarSide.png'))

    # ---------- everything else in the registry ----------
    domain_tex = defaultdict(list)
    langs = {}
    for jn, j in jars.items():
        doms = {n.split('/')[1] for n in j.tex}
        for d in doms:
            domain_tex[d.lower()] += [(j, n) for n in j.tex if n.split('/')[1] == d]
        langs[jn] = None
    all_lang = {}
    for jn, j in jars.items():
        for k, v in j.lang().items():
            all_lang.setdefault(k, v)
    partial = PARTIAL_NAME
    for name in registry:
        if any(r[0] == name for r in rows[-1:]) or (name, 0) in seen:
            continue
        mod, short = name.split(':', 1)
        s = short.replace('tile.', '')
        label = (all_lang.get(f'tile.{short}.name') or all_lang.get(f'{short}.name') or all_lang.get(f'tile.{s}.name')
                 or all_lang.get(f'tile.{mod.lower()}.{s}.name') or all_lang.get(f'tile.{mod.lower()}:{s}.name'))
        if not label:
            label = re.sub(r'(?<=[a-z])(?=[A-Z])', ' ', s.split('.')[-1]).replace('_', ' ').strip().title()
        key = re.sub(r'[^a-z0-9]', '', s.split('.')[-1].lower().replace('block', ''))
        col = None
        cands = domain_tex.get(mod.lower()) or []
        if not cands:
            for d, v in domain_tex.items():
                if d.startswith(mod.lower()[:5]) or mod.lower().startswith(d[:5]):
                    cands = v
                    break
        if key and cands:
            for j, n in cands:
                stem = re.sub(r'[^a-z0-9]', '', Path(n).stem.lower())
                if stem == key or stem == key + 'side' or stem.startswith(key):
                    col = j.color(n)
                    if col:
                        break
        fl = PARTIAL if partial.search(s) else 0
        if re.search(r'glass|pane(?!l)|bars', s, re.I):     # light passes through these
            fl |= TRANSP
        add(name, 0, label, 'Other', col, fl)

    game_data(rows, seen, regset, tiles, tile_of, tex_jar, jars, van)

    # keep only the tiles still in use, in order
    used = sorted({r[7] for r in rows if r[7] >= 0})
    remap = {t: i for i, t in enumerate(used)}
    tiles[:] = [tiles[t] for t in used]
    tex_jar[:] = [tex_jar[t] for t in used]
    for r in rows:
        r[7] = remap.get(r[7], -1)
    rows.sort(key=lambda r: (r[3], r[2].lower()))
    data = {'version': 'GTNH 2.9.2', 'groups': GROUPS,
            'flags': {'transparent': TRANSP, 'approx': APPROX, 'partial': PARTIAL, 'fakeglow': FAKEGLOW, 'tileEntity': TILE_ENTITY, 'sides': SIDES},
            'fields': ['id', 'meta', 'label', 'group', 'color', 'flags', 'light', 'tile'], 'tiles': len(tiles), 'blocks': rows}
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    Path(out_path).write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    # the atlas: 64 tiles a row
    cols = 64
    atlas = Image.new('RGBA', (cols * 16, max(1, -(-len(tiles) // cols)) * 16))
    for i, im in enumerate(tiles):
        atlas.paste(im, ((i % cols) * 16, (i // cols) * 16))
    atlas.save(Path(out_path).parent / 'textures.png', optimize=True)
    write_credits(tex_jar, van)
    # the tops of the few blocks whose top looks unlike their side (grass...): tiles of their own
    sys.path.insert(0, str(Path(__file__).parent))
    import top_tiles
    top_tiles.main([client_jar, *sorted(glob.glob(os.path.join(mods, '*tfuturum*.jar')))], out_path)
    if (ROOT / 'data' / 'gtnh-2.9.2-recipes' / 'recipes.jsonl.gz').exists():   # each block's progression tier
        sys.path.insert(0, str(Path(__file__).parent))
        import tiers
        tiers.main([], out_path)
    from collections import Counter
    print(len(tiles), 'textures;', len(rows), 'entries;', dict(Counter(GROUPS[r[3]] for r in rows)), '; approx colour:', sum(1 for r in rows if r[5] & APPROX))


def game_data(rows, seen, regset, tiles, tile_of, tex_jar, jars, van):
    """Correct and extend the rows with the game's own data (see the module notes). Changes rows, tiles,
    tile_of and tex_jar in place."""
    import gzip
    if not (GAME / 'blocks.jsonl.gz').exists():
        print('no game data in', GAME, '- skipped')
        return
    recs = {}
    for line in gzip.open(GAME / 'blocks.jsonl.gz', 'rt', encoding='utf-8'):
        r = json.loads(line)
        if r['id'] and r['id'] in regset:
            recs.setdefault((r['id'], r['meta']), r)
    sheet = Image.open(GAME / 'sprites.png').convert('RGBA')
    where = {}
    for line in gzip.open(GAME / 'sprites.jsonl.gz', 'rt', encoding='utf-8'):
        sp = json.loads(line)
        where[sp['name']] = sp['i']
    # the jar each texture domain comes from, for the credits
    file_jar, dom_count = {}, defaultdict(lambda: defaultdict(int))
    for j in [van, *jars.values()]:
        for n in j.tex:
            file_jar.setdefault(n.lower(), j)
            dom_count[n.split('/')[1].lower()][j] += 1

    def owner(name):
        dom, path = name.split(':', 1) if ':' in name else ('minecraft', name)
        j = file_jar.get(f'assets/{dom}/textures/blocks/{path}.png'.lower())
        if j:
            return j
        c = dom_count.get(dom.lower())
        return max(c, key=c.get) if c else van

    def sprite(name):
        i = where.get(name)
        if i is None:
            return None
        return sheet.crop(((i % 64) * 16, (i // 64) * 16, (i % 64) * 16 + 16, (i // 64) * 16 + 16))

    def cover(im):
        return sum(1 for p in im.getdata() if p[3] > 20) / 256

    def face(rec):
        """the side texture to show: the side faces first, then top and bottom; the most opaque one, so a
        machine's see-through overlay isn't picked over its casing"""
        best = None
        for side in (2, 3, 4, 5, 1, 0):
            n = rec['icons'][side]
            im = sprite(n) if n else None
            if im is None:
                continue
            c = cover(im)
            if c == 0:
                continue
            if c > 0.98:
                return n, im, c
            if not best or c > best[2]:
                best = (n, im, c)
        return best

    def tint_mul(hexc, tint):
        if tint is None or (tint & 0xffffff) == 0xffffff:
            return hexc
        t = [(tint >> 16) & 255, (tint >> 8) & 255, tint & 255]
        return '%02x%02x%02x' % tuple(int(hexc[i * 2:i * 2 + 2], 16) * t[i] // 255 for i in range(3))

    def apply(row, rec):
        f = face(rec)
        if not f:
            return False
        name, im, c = f
        key = ('game', name)
        if key not in tile_of:
            tiles.append(im)
            tile_of[key] = len(tiles) - 1
            tex_jar.append(owner(name))
        px = [p for p in im.getdata() if p[3] > 20]
        col = '%02x%02x%02x' % tuple(sum(p[i] for p in px) // len(px) for i in range(3))
        row[4] = COLOR_OVERRIDE.get(row[0]) or tint_mul(col, rec.get('tint'))
        row[7] = tile_of[key]
        fl = row[5] & ~APPROX
        b = rec.get('bounds') or []
        full = len(b) == 6 and b[:3] == [0, 0, 0] and b[3:] == [1, 1, 1]
        # not a full block: smaller than a cube, or one of vanilla's other shapes (stairs, fences, panes,
        # chests...: any vanilla render type but the cube's 0, logs' 31 and pillars' 39). A mod's own render
        # type says nothing about shape: a block drawn that way that isn't a normal solid block (connected
        # glass, but also cables) keeps the flag the sources above gave it
        rt = rec.get('render')
        if not full or (rt is not None and 0 < rt <= 41 and rt not in (31, 39)):
            fl |= PARTIAL
        elif rt in (0, 31, 39) or rec.get('normal') or rec.get('opaque'):
            fl &= ~PARTIAL
        # see-through: not an opaque cube, and drawn translucent, with holes, or of a see-through material
        if rec.get('opaque') is False and (rec.get('pass') == 1 or c < 0.95 or rec.get('matOpaque') is False):
            fl |= TRANSP
        if c < 0.5 and not fl & TRANSP:
            fl |= APPROX                      # only an overlay to show: the colour is a guess
        if rec.get('te'):
            fl |= TILE_ENTITY
        if len({n for n in rec['icons']}) > 1:
            fl |= SIDES
        row[5] = fl
        if row[0] not in LIGHT_OVERRIDE and not row[6] and rec.get('light'):
            row[6] = rec['light']
        return True

    fixed = 0
    for row in rows:
        rec = recs.get((row[0], row[1]))
        if rec and apply(row, rec):
            if row[3] == G['Other'] and rec.get('label'):
                row[2] = rec['label']             # the game's own name beats a guess from a lang key
            fixed += 1
    # variants the sources above miss: in the group of the block's other variants
    groups = {}
    for row in rows:
        groups.setdefault(row[0], row[3])
    added = 0
    for (bid, meta), rec in sorted(recs.items()):
        if (bid, meta) in seen or not rec.get('listed') or not rec.get('label') or rec.get('liquid') or rec.get('render') == -1:
            continue
        guess = PARTIAL if PARTIAL_NAME.search(bid.split(':', 1)[1]) or PARTIAL_NAME.search(rec['label']) else 0
        row = [bid, meta, rec['label'], groups.get(bid, G['Other']), '8a8f94', guess, 0, -1]
        if not apply(row, rec):
            continue
        if row[6] >= 8 and bid not in groups:
            row[3] = G['Light sources']           # a lamp, not a block that only glows faintly
        seen.add((bid, meta))
        rows.append(row)
        added += 1
    print(f'game data: {fixed} entries corrected, {added} variants added')


# where each mod's source lives, for mods whose mcmod.info gives no link (or an old one)
SOURCE = {
    'chisel': 'https://github.com/GTNewHorizons/Chisel',
    'etfuturum': 'https://github.com/Roadhog360/Et-Futurum-Requiem',
    'ztones': 'https://github.com/GTNewHorizons/Ztones',
    'gregtech': 'https://github.com/GTNewHorizons/GT5-Unofficial',
    'extrautilities': 'https://github.com/GTNewHorizons/ExtraUtilities',
    'appliedenergistics2': 'https://github.com/GTNewHorizons/Applied-Energistics-2-Unofficial',
}


def write_credits(tex_jar, van):
    """Rewrite the texture credits in README.md: one line per mod (or Minecraft) whose textures are in the atlas."""
    from collections import Counter
    count = Counter(id(j) for j in tex_jar)
    jars = {id(j): j for j in tex_jar}
    lines = []
    for k, n in sorted(count.items(), key=lambda kv: -kv[1]):
        j = jars[k]
        if j is van:
            lines.append(f'- **Minecraft** by Mojang Studios ({n} textures): [minecraft.net](https://www.minecraft.net/), used under the [Minecraft EULA](https://www.minecraft.net/en-us/eula) and [usage guidelines](https://www.minecraft.net/en-us/usage-guidelines)')
            continue
        info = j.modinfo()
        name = info.get('name') or Path(j.path).stem
        authors = ', '.join(a for a in (info.get('authorList') or info.get('authors') or []) if a)
        jn = Path(j.path).name.lower()
        url = next((u for pre, u in SOURCE.items() if jn.startswith(pre)), None) or info.get('url') or ''
        if url and not url.startswith('http'):
            url = 'https://' + url
        link = f'[{url.split("//", 1)[-1].rstrip("/")}]({url})' if url else f'`{Path(j.path).name}`'
        lines.append(f'- **{name}**{f" by {authors}" if authors else ""} ({n} texture{"s" if n != 1 else ""}): {link}')
    readme = ROOT / 'README.md'
    text = readme.read_text()
    a, b = '<!-- texture-credits -->', '<!-- /texture-credits -->'
    if a in text and b in text:
        text = text[:text.index(a) + len(a)] + '\n' + '\n'.join(lines) + '\n' + text[text.index(b):]
        readme.write_text(text)
    print('\n'.join(lines))


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else str(ROOT / 'docs' / 'blocks.json'))
