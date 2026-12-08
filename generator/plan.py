"""Symmetric 88x88 cell plan derived from the user's floorplan (1 cell = 1 block).
Cell codes: '.' outside, 'W' wall, 'F' room floor, 'D' doorway (wall-line opening),
'A' atrium floor. Room ids returned separately."""
import numpy as np
N = 88
def m(i): return N - 1 - i

def build():
    g = np.full((N, N), '.', dtype='<U1')
    room = np.full((N, N), '', dtype=object)
    def rect(r0, r1, c0, c1, name):  # interior inclusive; walls around
        g[r0-1:r1+2, c0-1:c1+2] = np.where(g[r0-1:r1+2, c0-1:c1+2] == '.', 'W', g[r0-1:r1+2, c0-1:c1+2])
        g[r0:r1+1, c0:c1+1] = 'F'
        room[r0:r1+1, c0:c1+1] = name
    # arms + hub (interior 37..50 across, i.e. 14 wide)
    rect(1, 30, 37, 50, 'North Hall')
    rect(57, 86, 37, 50, 'South Hall')
    rect(37, 50, 1, 30, 'West Wing')
    rect(37, 50, 57, 86, 'East Wing')
    rect(37, 50, 37, 50, 'Core')
    # corner rooms, interior 21..33 (walls 20/34) and mirrors
    for (rr, cc, nm) in [((21, 33), (21, 33), 'NW Lab'), ((21, 33), (54, 66), 'NE Lab'),
                         ((54, 66), (21, 33), 'SW Lab'), ((54, 66), (54, 66), 'SE Lab')]:
        rect(rr[0], rr[1], cc[0], cc[1], nm)
    def corridor(r0, r1, c0, c1, name):  # passage incl. through walls, with side walls
        for r in range(r0, r1+1):
            for c in range(c0, c1+1):
                g[r, c] = 'D' if g[r, c] == 'W' else 'F'
                if room[r, c] == '': room[r, c] = name
    def side_walls(r0, r1, c0, c1):
        for r in range(r0, r1+1):
            for c in range(c0, c1+1):
                if g[r, c] == '.': g[r, c] = 'W'
    # hub links: 4-wide (42..45), gap rows 32..35 between arm wall 31 and hub wall 36
    corridor(31, 36, 42, 45, 'Link N'); side_walls(31, 36, 41, 41); side_walls(31, 36, 46, 46)
    corridor(51, 56, 42, 45, 'Link S'); side_walls(51, 56, 41, 41); side_walls(51, 56, 46, 46)
    corridor(42, 45, 31, 36, 'Link W'); side_walls(41, 41, 31, 36); side_walls(46, 46, 31, 36)
    corridor(42, 45, 51, 56, 'Link E'); side_walls(41, 41, 51, 56); side_walls(46, 46, 51, 56)
    # corner connectors: corner wall 34 / gap 35 / arm wall 36 (and mirrors), openings 23..26
    for a, b, gap in [(34, 36, 35), (m(36), m(34), m(35))]:
        for (o0, o1) in [(23, 26), (m(26), m(23))]:
            # horizontal connector (to N/S halls): rows o0..o1, cols a..b
            corridor(o0, o1, a, b, 'Link'); side_walls(o0-1, o0-1, gap, gap); side_walls(o1+1, o1+1, gap, gap)
            # vertical connector (to E/W wings): cols o0..o1, rows a..b
            corridor(a, b, o0, o1, 'Link'); side_walls(gap, gap, o0-1, o0-1); side_walls(gap, gap, o1+1, o1+1)
    # atriums: enclosed void pockets. Seal the outer ends of the 1-wide gaps first.
    for r in range(N):
        for c in range(N):
            if g[r, c] != '.': continue
            # outer gap cells adjacent (4-neigh) to two parallel walls -> seal if they reach outside
    # flood fill outside from border; any '.' not reached is atrium
    def flood(gg):
        seen = np.zeros((N, N), bool); st = [(r, c) for r in range(N) for c in (0, N-1)] + [(r, c) for c in range(N) for r in (0, N-1)]
        while st:
            r, c = st.pop()
            if not (0 <= r < N and 0 <= c < N) or seen[r, c] or gg[r, c] != '.': continue
            seen[r, c] = True
            st += [(r+1, c), (r-1, c), (r, c+1), (r, c-1)]
        return seen
    # seal 1-wide gaps between corner rooms and arms on their outer stretch
    for gap in (35, m(35)):
        for r in list(range(20, 23)) + list(range(m(22), m(20)+1)):
            if g[r, gap] == '.': g[r, gap] = 'W'
            if g[gap, r] == '.': g[gap, r] = 'W'
    out = flood(g)
    g[(g == '.') & ~out] = 'A'
    room[g == 'A'] = 'Atrium'
    return g, room

if __name__ == '__main__':
    g, room = build()
    for r in range(N): print(''.join(g[r]).replace('.', ' '))
    # symmetry checks
    assert (g == g[::-1, :]).all() and (g == g[:, ::-1]).all() and (g == g.T).all(), 'not symmetric'
    print('symmetric OK', {k: int((g == k).sum()) for k in 'WFDA'})
