"""Work out the earliest progression tier at which each catalogue block can be had, and write it into
docs/blocks.json.

    python tools/tiers.py [--report FILE [--chains]]

Reads the recipe dump in data/gtnh-2.9.2-recipes (made from a running client by tools/recipedump, see
README.md, "Block tiers") and the hand-kept data/tier-overrides.json, then:

  * every recipe needs one of the machines NEI lists for it (the cheapest counts; a machine's own tier is
    solved like any other item's) and gets a floor: for a GregTech recipe its voltage (one tier less for
    multiblocks, which take two energy hatches), steam machines taking up to 32 EU/t at Steam; the coil
    level its heat needs in a blast furnace; a tier the overrides file sets for its handler;
  * a GregTech recipe that names one item takes any item under that item's ore dictionary names;
  * an item's tier is the lowest, over the recipes that make it, of the highest of the recipe's floor, its
    machine and its inputs (an input slot that takes any of several items counts the cheapest);
  * items had without a recipe: ores at the lowest tier of the dimensions their veins are in, world blocks,
    mob drops and the like by the overrides file's rules; an item nothing makes takes its mod's fallback
    there (magic mods are mapped to an approximate GregTech tier), or, when it shares an ore dictionary
    name with an item something makes (a copy GregTech's unification replaced), that item's tier.

The solve is a Knuth-style search (items settle in order of tier; a recipe fires once each of its input
slots has settled), exact for this cost model and fast. The tier is a lower bound of what a player needs:
it ignores research, quests and how much of a thing a recipe needs. tools/tiers.py --report lists every
block with its tier and the step that sets it; checked against the quest book's tier chapters, about nine
in ten quest items come out at or below their chapter.

Each block row gets two fields: `tier` (an index into blocks.json "tiers", which ends at "UHV+": past UV
few building blocks become available) and `via` (an index into blocks.json "vias", a short note on the
step that sets the tier, such as "Assembler, 480 EU/t" or "found in the Nether").
"""
import gzip, heapq, json, math, re, sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DUMP = ROOT / 'data' / 'gtnh-2.9.2-recipes'
OVR = ROOT / 'data' / 'tier-overrides.json'
OUT = ROOT / 'docs' / 'blocks.json'

TIERS = ['Stone Age', 'Steam', 'LV', 'MV', 'HV', 'EV', 'IV', 'LuV', 'ZPM', 'UV', 'UHV', 'UEV', 'UIV', 'UMV', 'UXV', 'MAX']
T = {n: i for i, n in enumerate(TIERS)}
NEVER = len(TIERS)          # not obtainable from the data
# the tiers the planner offers: past UV so few building blocks become available (about 40 of 2900, all
# exotic casings, coils and glass) that UHV and later are one step
OUT_TIERS = TIERS[:T['UV'] + 1] + ['UHV+']
STEAM = re.compile(r'steam', re.I)   # machines named so run on steam, not power


# ore dictionary names for a class of different things, not copies of one material
CLASS_NAME = re.compile(r'(log|plank|slab|stair|tree|sapling|leaves|wood|crop|seed|food|list|record|any|flower|mushroom)[A-Z_]|(log|plank|slab|stair)s?$')


def volt_floor(eut):
    """The tier an electric recipe's voltage needs: LV up to 32 EU/t, MV 128, HV 512 and so on by fours.
    (Recipes up to 32 EU/t also run in steam machines, where their map has them: see load.)"""
    if eut <= 0:
        return 0
    if eut <= 32:
        return T['LV']
    return min(T['MAX'], T['LV'] + math.ceil(math.log(eut / 32, 4) - 1e-9))


raw_note = {}               # item -> how it is had when no recipe makes it (filled by load)


def load(dump=DUMP, ovr_path=OVR, extra=()):
    """extra: item keys to give a node even if no recipe names them (the catalogue's blocks)."""
    ovr = json.loads(Path(ovr_path).read_text())
    ids, names = {}, []

    def node(s):
        i = ids.get(s)
        if i is None:
            i = ids[s] = len(names)
            names.append(s)
        return i

    filled = {}                # filled container -> its fluid
    for line in open(dump / 'fluids.jsonl'):
        f = json.loads(line)
        filled[f['filled']] = f['fluid']
    recipes = []             # (floor, slots: [[node]], outs: [node], via)
    produced = set()         # items some real recipe makes (not one that gives back an input: chisel, unpacking...)

    def add(floor, slots, outs, via, cat=None, own=None):
        """own: the inputs as the recipe names them, when slots widened them (ore dictionary): a recipe that
        gives back one of its own inputs (chisel, unpacking, containers) doesn't count as making it."""
        own = [{node(a) for a in alts} for alts in (own or slots)]
        slots = [sorted({node(a) for a in alts}) for alts in slots if alts]
        outs = sorted({node(o) for o in outs if o})
        if not outs:
            return
        poured = {node(filled[names[a]]) for alts in own for a in alts if names[a] in filled}
        if via not in ('Filling', 'Emptying') and not any(a & set(outs) for a in own) and not poured & set(outs):
            produced.update(outs)       # (emptying a cell doesn't make its fluid)
        if cat:
            slots.append(sorted({node(a) for a in cat}))
        recipes.append((floor, slots, outs, via))

    labels = {}
    if (dump / 'names.jsonl.gz').exists():
        for line in gzip.open(dump / 'names.jsonl.gz', 'rt', encoding='utf-8'):
            n = json.loads(line)
            labels[n['item']] = n['label']
    # a GregTech recipe names one item where it takes any item of that item's ore dictionary names
    ore_names, ore_items = defaultdict(list), {}
    if (dump / 'oredict.jsonl.gz').exists():
        for line in gzip.open(dump / 'oredict.jsonl.gz', 'rt', encoding='utf-8'):
            o = json.loads(line)
            ore_items[o['name']] = o['items']
            for it in o['items']:
                ore_names[it].append(o['name'])

    same_cache = {}

    def same(it):
        if it in same_cache:
            return same_cache[it]
        alts = {it}
        # an ore block stays itself: oreEmerald lists the ore in every stone, and a recipe for the end
        # stone one (which also gives end stone dust) must not be fed the overworld one
        # Nor does a name for a whole class of things (logWood, plankWood, treeSapling ...): a recipe
        # for Barnarda C planks takes a Barnarda C log, not any log
        for n in () if it.startswith('gregtech:gt.blockores') else ore_names.get(it, ()):
            if not CLASS_NAME.match(n):
                alts.update(ore_items[n])
        same_cache[it] = sorted(alts)
        return same_cache[it]
    machines = [json.loads(l) for l in open(dump / 'machines.jsonl')]
    map_cat, map_name = defaultdict(set), {}
    for m in machines:
        if m.get('map'):
            map_cat[m['map']].update(m.get('cat') or [])
            nm = (m.get('name') or m['map']).replace('§9', '')
            # a map can have several NEI pages; name it after the plain one, not "Macerator Recycling"
            if m['map'] not in map_name or re.search(r'Recycling|Molding|TiC|Non-Alloy', map_name[m['map']]):
                map_name[m['map']] = nm
    coils = [json.loads(l) for l in open(dump / 'coils.jsonl')]
    handler_tier = ovr.get('handlers', {})
    skip_maps = set(ovr.get('skipMaps', []))
    world_maps = ovr.get('worldMaps', {})
    world_out = {}

    def coil_floor(heat):
        """the tier of the first coil level hot enough (cupronickel, the LV level, is the first coil)"""
        for c in coils:
            if c['heat'] >= heat:
                return 0 if c['level'] == 'None' else T.get(c['level'], T['LV'])
        return T['MAX']

    anyseen = set()
    for line in gzip.open(dump / 'recipes.jsonl.gz', 'rt', encoding='utf-8'):
        r = json.loads(line)
        if r['src'] == 'gt':
            mp = r['map']
            if mp in skip_maps or not (r['out'] or r['fout']):
                continue
            if mp in world_maps:
                for o in r['out']:
                    world_out[o] = min(world_out.get(o, NEVER), T[world_maps[mp]])
                continue
            name = map_name.get(mp, mp)
            floor = T[handler_tier[name]] if name in handler_tier else 0
            if r.get('heat') and 'blast' in mp:
                floor = max(floor, coil_floor(r['heat']))
            own = r['in'] + [[f] for f in r['fin']]
            slots = [same(s[0]) if len(s) == 1 else s for s in r['in']] + [[f] for f in r['fin']]
            cat = map_cat.get(mp, set())
            steam = sorted(c for c in cat if STEAM.search(labels.get(c, '')))
            electric = sorted(cat - set(steam))
            via = f"{name}, {r['eut']} EU/t" if r['eut'] > 0 else name
            if r.get('heat') and 'blast' in mp:
                via += f", {r['heat']} K"
            out = r['out'] + r['fout']
            if r['eut'] <= 0:
                add(floor, slots, out, via, sorted(cat), own)
                continue
            if r['eut'] <= 32 and steam:          # the steam machines' route
                add(max(floor, T['Steam']), slots, out, via + ' (steam)', steam, own)
            if electric or not cat:               # the electric route: needs power, LV at least
                v = volt_floor(r['eut'])
                # multiblocks take two energy hatches (4 amps), so run a recipe one voltage tier up; maps
                # with only a few machines are multiblock maps, and past UV only multiblocks are left
                if v > T['LV'] and (len(electric) < 5 or v > T['UV']):
                    v -= 1
                add(max(floor, v), slots, out, via, electric, own)
        else:
            m = machines[r['hi']]
            name = (m.get('name') or '?').replace('§9', '').strip()
            if name in handler_tier and handler_tier[name] is None:
                continue
            floor = T[handler_tier[name]] if name in handler_tier else 0
            slots = list(r['in'])
            for alts in slots:      # "Any LV Circuit" and the like stand for the real items listed beside them
                if len(alts) > 1:
                    for a in alts:
                        if labels.get(a, '').startswith('Any ') and (a, len(alts)) not in anyseen:
                            anyseen.add((a, len(alts)))
                            recipes.append((0, [[node(b) for b in alts if b != a]], [node(a)], None))
            for o in r['out']:     # NEI pages show a fluid input as a tank, not an item: add it back
                f = filled.get(o)
                if f and not any(o in a or f in a for a in slots):
                    slots.append([f])
            add(floor, slots, r['out'], name, m.get('cat'))

    for line in open(dump / 'chisel.jsonl'):
        g = json.loads(line)
        group = g['items'] + [o for o in g.get('oreItems', []) if o not in g['items']]
        if len(group) > 1:
            add(0, [group], group, 'Chisel', ['chisel:chisel:0'])
    for line in open(dump / 'fluids.jsonl'):
        f = json.loads(line)
        add(0, [[f['fluid']], [f['empty']]], [f['filled']], 'Filling')
        add(0, [[f['filled']]], [f['fluid']], 'Emptying')

    # wildcards: "mod:name:*" is settled by the first meta of that item to settle
    wild = defaultdict(list)
    for s, i in list(ids.items()):
        if s.endswith(':*'):
            wild[s[:-2]].append(i)
    for s, i in list(ids.items()):
        if not s.endswith(':*') and not s.startswith('fluid:'):
            base = s.rsplit(':', 1)[0]
            if base in wild:
                for w in wild[base]:
                    recipes.append((0, [[i]], [w], None))

    # links the recipe lists miss, from the overrides: an item had from another in the world
    for out_rx, src, note in ovr.get('world', []):
        rx = re.compile(out_rx)
        for k in list(ids) + list(extra):
            m = rx.fullmatch(k)
            if m:
                add(0, [[m.expand(src)]], [k], note)

    # raw sources
    for k in extra:
        node(k)
    dims = ovr['dims']
    raw = {}
    # A vein lists its ore in every stone, for all its dimensions; but an ore in netherrack (1000+) is only
    # found in the Nether, one in end stone (2000+) only in the End
    ore_rx = re.compile(r'gregtech:gt\.blockores\d*:(\d+)')
    stone_floor = {1: T[dims['Nether']], 2: T[dims['The End']]}
    def floor(o):
        m = ore_rx.fullmatch(o)
        return stone_floor.get(int(m[1]) // 1000 % 16, 0) if m else 0
    for line in open(dump / 'ores.jsonl'):
        v = json.loads(line)
        t = min((T[dims[d]] for d in v['dims'] if d in dims), default=NEVER)
        for o in v['ores']:
            if o:
                i = node(o)
                raw[i] = min(raw.get(i, NEVER), max(t, floor(o)))
    # an ore in a stone no vein lists (tuff, ...) is found where the same ore is
    by_mat = defaultdict(lambda: NEVER)
    for i, t in raw.items():
        m = ore_rx.fullmatch(names[i])
        if m:
            by_mat[int(m[1]) % 1000] = min(by_mat[int(m[1]) % 1000], t)
    for s, i in ids.items():
        m = ore_rx.fullmatch(s)
        if m and raw.get(i, NEVER) >= NEVER and int(m[1]) % 1000 in by_mat:
            raw[i] = max(by_mat[int(m[1]) % 1000], floor(s))
    for mat, t in by_mat.items():          # mining an ore drops its raw ore
        k = f'gregtech:gt.metaitem.03:{5000 + mat}'
        if k in ids:
            raw[ids[k]] = min(raw.get(ids[k], NEVER), t)
    note = {i: 'mined (ore vein)' for i in raw}

    def rule_list(d):
        out = []
        for k, v in d.items():
            t, n = (v, None) if not isinstance(v, list) else v
            out.append((re.compile(k), T[t] if t is not None else NEVER, n))
        return out
    world_rules, mod_rules = rule_list(ovr['raw']), rule_list(ovr.get('rawMod', {}))

    def give(i, t, n):
        if t < raw.get(i, NEVER):
            raw[i], note[i] = t, n

    def dup(s):
        """an item nothing makes that shares an ore dictionary name with an item something makes: a copy
        GregTech's unification replaced (another mod's steel ingot, say), not a thing of its own"""
        return any(n in made_names for n in ore_names.get(s, ()))
    made_names = {n for n, its in ore_items.items() if any(ids.get(o) in produced for o in its)}
    for s, i in ids.items():
        if s.endswith(':*'):
            continue
        hit = next(((t, n) for rx, t, n in world_rules if rx.fullmatch(s)), None)
        if hit is not None:
            give(i, hit[0], hit[1] or 'found in the world')
        elif s in world_out:
            give(i, world_out[s], 'found in the world')
        elif i not in produced and i not in raw and not ore_rx.fullmatch(s) and dup(s):
            for n in ore_names.get(s, ()):
                recipes.append((0, [[ids[o] for o in ore_items[n] if o != s and o in ids]], [i], None))
        elif i not in produced and i not in raw:
            hit = next(((t, n) for rx, t, n in mod_rules if rx.fullmatch(s)), None)
            if hit is not None:
                give(i, hit[0], hit[1] or 'no recipe found: tier guessed from its mod')
    raw_note.update({names[i]: n for i, n in note.items()})
    return names, ids, recipes, raw, ovr, labels


def solve(names, recipes, raw):
    n = len(names)
    uses = defaultdict(list)
    left = []
    rt = []
    for ri, (floor, slots, outs, via) in enumerate(recipes):
        for si, alts in enumerate(slots):
            for a in alts:
                uses[a].append((ri, si))
        left.append(len(slots))
        rt.append(floor)
    done_slot = [set() for _ in recipes]
    tier = [NEVER] * n
    via = [None] * n          # the recipe that settled each item, -1 for a raw one
    pq = [(t, i, -1) for i, t in raw.items() if t < NEVER]
    for ri, (floor, slots, outs, _) in enumerate(recipes):
        if not slots:
            for o in outs:
                pq.append((floor, o, ri))
    heapq.heapify(pq)
    settled = [False] * n
    order, order_list = [0] * n, []
    while pq:
        t, i, ri = heapq.heappop(pq)
        if settled[i]:
            continue
        settled[i] = True
        tier[i], via[i] = t, ri
        order[i] = len(order_list)
        order_list.append(i)
        for r, s in uses[i]:
            if s in done_slot[r]:
                continue
            done_slot[r].add(s)
            if t > rt[r]:
                rt[r] = t
            left[r] -= 1
            if left[r] == 0:
                for o in recipes[r][2]:
                    if not settled[o]:
                        heapq.heappush(pq, (rt[r], o, r))
    solve.order = order       # when each item settled: the input that fired a recipe settled before its outputs
    return tier, via


def chain(names, recipes, tier, via, i, depth=12):
    """The steps that set an item's tier, for the report: the recipe that made it, then the input that
    fired that recipe (the one that settled last), and so on down to something raw."""
    out = []
    for _ in range(depth):
        r = via[i]
        t = TIERS[tier[i]] if tier[i] < NEVER else 'never'
        if r is None or r == -1:
            out.append(f'{names[i]} [{t}] {raw_note.get(names[i], "raw")}')
            break
        floor, slots, outs, v = recipes[r]
        firsts = [min(a, key=lambda x: solve.order[x] if tier[x] < NEVER else len(names)) for a in slots]
        out.append(f'{names[i]} [{t}] <- {v or "(same item)"}')
        if not firsts:
            break
        i = max(firsts, key=lambda x: solve.order[x])
    return out


def via_text(names, recipes, via, tier, i):
    for _ in range(len(names)):
        r = via[i]
        if r == -1:
            return raw_note.get(names[i], 'found in the world')
        v = recipes[r][3]
        if v is not None:
            return v
        # a link ("Any ...", wildcard, ore dictionary): follow it to the item that settled first
        i = min(recipes[r][1][0], key=lambda a: solve.order[a] if tier[a] < NEVER else len(names))
    return 'found in the world'


def main(argv, out=OUT):
    out = Path(out)
    data = json.loads(out.read_text())
    names, ids, recipes, raw, ovr, labels = load(extra=[f'{r[0]}:{r[1]}' for r in data['blocks']])
    tier, via = solve(names, recipes, raw)
    fields = data['fields']
    for f in ('tier', 'via'):
        if f in fields:
            k = fields.index(f)
            fields.pop(k)
            for row in data['blocks']:
                row.pop(k)
    force = [(re.compile(k), T[v]) for k, v in ovr.get('force', {}).items()]
    vias, via_i = [], {}
    rep = []
    # a block nothing makes or finds takes the tier of its other variants, when some are made: variants of
    # the same block and name (Chisel's "Cobblestone — ..."), not whatever else shares its id (GregTech
    # keeps unrelated casings under one id)
    fam = lambda row: (row[0], row[2].split(' — ')[0])
    variant = defaultdict(lambda: NEVER)
    for row in data['blocks']:
        i = ids.get(f'{row[0]}:{row[1]}')
        if i is not None and tier[i] < NEVER and via[i] != -1:
            variant[fam(row)] = min(variant[fam(row)], tier[i])
    for row in data['blocks']:
        key = f'{row[0]}:{row[1]}'
        i = ids.get(key)
        t, v = (tier[i], via_text(names, recipes, via, tier, i)) if i is not None and tier[i] < NEVER else (None, None)
        if (t is None or 'guessed' in v) and variant[fam(row)] < NEVER:
            t, v = variant[fam(row)], 'like its other variants'
        hit = next((ft for rx, ft in force if rx.fullmatch(key)), None)
        if hit is not None:
            t, v = hit, 'set by hand'
        if t is None:
            t, v = T[ovr['unknownDefault']], 'no recipe found: tier guessed'
        if v not in via_i:
            via_i[v] = len(vias)
            vias.append(v)
        row.extend([min(t, len(OUT_TIERS) - 1), via_i[v]])
        rep.append((row, row[-2], i))
    fields.extend(['tier', 'via'])
    data['tiers'] = OUT_TIERS
    data['vias'] = vias
    out.write_text(json.dumps(data, separators=(',', ':'), ensure_ascii=False))
    from collections import Counter
    c = Counter(t for _, t, _ in rep)
    print('blocks by tier:', {OUT_TIERS[k]: c[k] for k in sorted(c)})
    print('guessed:', sum(1 for row, _, _ in rep if 'guessed' in vias[row[-1]]))
    if '--report' in argv:
        p = Path(argv[argv.index('--report') + 1])
        with p.open('w') as f:
            for row, t, i in sorted(rep, key=lambda x: (x[1], x[0][2])):
                f.write(f'{OUT_TIERS[t]:9} | {row[2]} | {row[0]}:{row[1]} | {vias[row[-1]]}\n')
                if i is not None and '--chains' in argv:
                    for s in chain(names, recipes, tier, via, i):
                        f.write(f'            {s}\n')
        print('report:', p)


if __name__ == '__main__':
    main(sys.argv[1:])
