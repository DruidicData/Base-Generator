"""Builds the 3D block array for the lush-cave lab base (GTNH 2.9.2).

Layer h=0 is the floor (placed at the water surface, Y=62); rooms have a 14-block
clear height (h1..h14); h15 is the ceiling/roof; h16 is the roof parapet.
"""
import numpy as np
import plan

N, HGT = 88, 17

P = {
    'white':   ('etfuturum:concrete', 0),
    'lgray':   ('etfuturum:concrete', 8),
    'gray':    ('etfuturum:concrete', 7),
    'cyan':    ('etfuturum:concrete', 9),
    'black':   ('etfuturum:concrete', 15),
    'ceiling': ('chisel:laboratoryblock', 5),   # large white lab tile
    'aisle':   ('chisel:laboratoryblock', 7),   # lab floor tile
    'vent':    ('chisel:laboratoryblock', 4),   # wall vents
    'glow':    ('chisel:froglight', 0),         # pale glow block: full cube, light 15 (floor grid, ceiling lamps, link lines)
    'neon':    ('ArchitectureCraft:shapeSE', 0),  # teal neonite cube made glowing with the Architect's Glowbrush
    'glass':   ('ExtraUtilities:decorativeBlock2', 0),  # Thickened Glass
    'tinted':  ('etfuturum:tinted_glass', 0),
}
# Per-room accent colours: concrete for the wall bands and floor aisle lines, neonite
# glow blocks (light 15) for the wall bars. Core and the link corridors keep cyan/teal.
ACCENTS = {   # colour: (concrete meta, neonite meta)
    'blue':    (11, 7),
    'red':     (14, 0),
    'lime':    (5, 4),
    'orange':  (1, 1),
    'purple':  (10, 12),
    'magenta': (2, 13),
    'yellow':  (4, 2),
    'green':   (13, 5),
}
ROOM_ACCENT = {
    'North Hall': 'blue', 'South Hall': 'red', 'West Wing': 'lime', 'East Wing': 'orange',
    'NW Lab': 'purple', 'NE Lab': 'magenta', 'SE Lab': 'yellow', 'SW Lab': 'green',
}
# Wall bars: ArchitectureCraft "Square (Glow)" blocks with a neonite base. Cut neonite into a
# Square on the Architect's Sawbench and use the Architect's Glowbrush on it: it becomes
# ArchitectureCraft:shapeSE, a full cube that keeps the neonite look and emits light 15.
# The shape and material live in the block's tile entity (TE below), written into the schematic.
SQUARE_SE = 113            # Shape id of Square(Glow) in ArchitectureCraft 1.12.19
TE = {'neon': {'id': 'gcewing.shape', 'Shape': SQUARE_SE, 'BaseName': 'chisel:neonite', 'BaseData': 6}}
for _a, (_c, _n) in ACCENTS.items():
    P[_a] = ('etfuturum:concrete', _c)
    P['neon_' + _a] = ('ArchitectureCraft:shapeSE', 0)
    TE['neon_' + _a] = {'id': 'gcewing.shape', 'Shape': SQUARE_SE, 'BaseName': 'chisel:neonite', 'BaseData': _n}
LIGHT = {'glow'} | set(TE)
# atrium roof light accents (NW quadrant; mirrored to all four)
_q = [(33, 38), (38, 33), (35, 35), (29, 35), (35, 29)]
ATRIUM_GLOW = set()
for (r, c) in _q:
    for (a, b) in [(r, c), (c, r)]:
        for rr in (a, 87 - a):
            for cc in (b, 87 - b):
                ATRIUM_GLOW.add((rr, cc))


def build():
    g, room = plan.build()
    B = np.full((HGT, N, N), None, dtype=object)   # B[h, row, col] = palette key or None (air)

    def at(r, c):
        return g[r, c] if 0 <= r < N and 0 <= c < N else '.'

    def wallish(k):
        return k in 'WD'

    def owner(r, c):
        """Room a cell belongs to; wall cells take the adjacent room (rooms before links)."""
        if room[r, c] not in ('', 'Atrium'):
            return room[r, c]
        nbs = [room[rr, cc] for rr, cc in [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1),
                                          (r - 1, c - 1), (r - 1, c + 1), (r + 1, c - 1), (r + 1, c + 1)]
               if 0 <= rr < N and 0 <= cc < N and room[rr, cc] not in ('', 'Atrium')]
        rooms = [x for x in nbs if not x.startswith('Link')]
        return (rooms or nbs or [''])[0]

    def accent(r, c):
        a = ROOM_ACCENT.get(owner(r, c))
        return (a, 'neon_' + a) if a else ('cyan', 'neon')

    # exterior entrances at the four arm tips (cols/rows 42..45 on the outer wall line)
    entrance = np.zeros((N, N), bool)
    for c in range(42, 46):
        for (r, cc) in [(0, c), (N - 1, c), (c, 0), (c, N - 1)]:
            entrance[r, cc] = True

    for r in range(N):
        for c in range(N):
            k = g[r, c]
            if k == '.':
                continue
            if k == 'A':                       # atrium: open water below, glass roof
                B[15, r, c] = 'glow' if (r, c) in ATRIUM_GLOW else 'glass'
                continue

            acc, neon = accent(r, c)
            if k in 'FD' or entrance[r, c]:
                # ---------- floor ----------
                f = 'lgray'
                rn, cn = room[r, c], (r, c)
                in_ns_aisle = 42 <= c <= 45 and (r <= 36 or r >= 51)
                in_ew_aisle = 42 <= r <= 45 and (c <= 36 or c >= 51)
                link = str(rn).startswith('Link')
                if rn == 'Core':
                    d = max(abs(r - 43.5), abs(c - 43.5))
                    f = {0.5: 'glow', 4.5: 'cyan', 6.5: 'lgray'}.get(d, 'white')
                    if abs(r - 43.5) == 6.5 and abs(c - 43.5) == 6.5:
                        f = 'glow'          # corner accents (light margin)
                elif link and (in_ns_aisle or in_ew_aisle):
                    edge = (c in (42, 45)) if in_ns_aisle else (r in (42, 45))
                    f = 'glow' if edge else 'aisle'
                elif link:                     # corner connectors: glowing edge lines
                    horiz = 23 <= r <= 26 or 61 <= r <= 64
                    edge = (r in (23, 26, 61, 64)) if horiz else (c in (23, 26, 61, 64))
                    f = 'glow' if edge else 'aisle'
                elif in_ns_aisle:
                    f = acc if c in (42, 45) else 'aisle'
                elif in_ew_aisle:
                    f = acc if r in (42, 45) else 'aisle'
                if k == 'F' and r % 5 == 1 and c % 5 == 1 and rn != 'Core':
                    f = 'glow'
                if k == 'F' and rn == 'Core' and r % 5 == 1 and c % 5 == 1:
                    f = 'glow'
                B[0, r, c] = f
                if k == 'D' or entrance[r, c]:
                    # doorway: open h1..h7 (exterior: h1..h6), header + wall above
                    top = 6 if entrance[r, c] else 7
                    B[top + 1, r, c] = 'black'
                    for h in range(top + 2, 15):
                        B[h, r, c] = acc if h == 13 else 'white'
                    B[15, r, c] = 'gray'
                    if entrance[r, c]:
                        B[16, r, c] = 'gray'
                else:
                    grid = r % 5 == 1 and c % 5 == 1
                    B[15, r, c] = 'glow' if (grid or (link and f == 'glow')) else 'ceiling'
                continue

            # ---------- wall ----------
            nb = [at(r - 1, c), at(r + 1, c), at(r, c - 1), at(r, c + 1)]
            exterior = '.' in nb
            atrium = 'A' in nb
            vert = wallish(nb[0]) or wallish(nb[1])     # wall line runs N-S
            horz = wallish(nb[2]) or wallish(nb[3])     # wall line runs E-W
            corner = vert and horz
            along = r if (vert and not horz) else c
            jamb = any(at(rr, cc) == 'D' or (0 <= rr < N and 0 <= cc < N and entrance[rr, cc])
                       for rr, cc in [(r - 1, c), (r + 1, c), (r, c - 1), (r, c + 1)]) and not entrance[r, c]
            strip = (not corner) and (not jamb) and along % 5 == 1
            mod = along % 5

            B[0, r, c] = 'gray'
            for h in range(1, 15):
                if corner:
                    blk = 'gray'                                   # structural column
                elif jamb and h <= 8:
                    blk = 'black'                                  # door frame
                elif strip and 1 <= h <= 13:
                    blk = neon                                     # vertical glowing neonite bar (light 15)
                elif h == 1:
                    blk = 'gray'                                   # skirting
                elif h in (2, 13):
                    blk = acc                                      # accent bands
                elif atrium and not exterior and 4 <= h <= 11 and mod in (3, 4):
                    blk = 'glass'                                  # views into atriums
                elif exterior and 6 <= h <= 9 and mod in (3, 4):
                    blk = 'tinted'                                 # sleek exterior window slots
                elif exterior and h == 11 and mod in (3, 4):
                    blk = 'vent'
                else:
                    blk = 'white'
                B[h, r, c] = blk
            B[15, r, c] = 'gray'
            if exterior:
                B[16, r, c] = 'gray'
    return g, room, B


if __name__ == '__main__':
    import collections
    g, room, B = build()
    cnt = collections.Counter(x for x in B.flatten() if x)
    for k, v in cnt.most_common():
        base = f"  [{TE[k]['BaseName']}:{TE[k]['BaseData']}]" if k in TE else ''
        print(f'{k:8s} {P[k][0]}:{P[k][1]}{base}  x{v}')
    # 4-fold symmetry check of the geometry (accent colours differ per room)
    norm = {**{a: 'cyan' for a in ACCENTS}, **{'neon_' + a: 'neon' for a in ACCENTS}}
    s = np.vectorize(lambda x: norm.get(x, x or ''))(B)
    assert (s == s[:, ::-1, :]).all() and (s == s[:, :, ::-1]).all() and (s == s.transpose(0, 2, 1)).all()
    print('symmetric OK; total blocks', sum(cnt.values()))
