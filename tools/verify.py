"""Read a saved test build back: compare every block with the design and report block light levels.

    python tools/verify.py WORLD_DIR [--origin X Y Z]
"""
import sys, argparse
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'generator'))
import mcw, build, numpy as np, collections
ap=argparse.ArgumentParser(); ap.add_argument('world'); ap.add_argument('--origin',nargs=3,type=int,default=[-1238,62,-974]); a=ap.parse_args()
OX,OY,OZ=a.origin
g,room,B=build.build()
w=mcw.World(a.world)
mism=collections.Counter(); n=0
for h in range(17):
  for z in range(88):
    for x in range(88):
      k=B[h,z,x]
      if not k: continue
      n+=1
      b=w.get(OX+x,OY+h,OZ+z); exp=build.P[k]
      if (b[0],b[1])!=exp: mism[(exp,b[:2])]+=1
print('checked',n,'mismatches',sum(mism.values()), mism.most_common(5))
# light at walking level (h1) over every floor/doorway cell
L=collections.defaultdict(list); worst=[]
for z in range(88):
  for x in range(88):
    if g[z,x] in 'FD' and B[1,z,x] is None:
      bl=w.get(OX+x,OY+1,OZ+z)[2]; L[room[z,x] if not str(room[z,x]).startswith('Link') else 'Links'].append(bl); worst.append((bl,x,z))
allv=[v for vs in L.values() for v in vs]
print('FLOOR light (h1): min',min(allv),'mean %.1f'%np.mean(allv),'cells',len(allv),'cells<8:',sum(v<8 for v in allv))
for k,vs in sorted(L.items()): print(f'  {k:11s} min {min(vs):2d} mean {np.mean(vs):4.1f} max {max(vs):2d}')
print('  darkest', sorted(worst)[:5])
# mid-height (h7) and near-ceiling (h14) air in rooms
for hh in (7,14):
  v=[w.get(OX+x,OY+hh,OZ+z)[2] for z in range(88) for x in range(88) if g[z,x]=='F' and B[hh,z,x] is None]
  print(f'room air h{hh}: min {min(v)} mean {np.mean(v):.1f}')
# roof top (air above roof, h16) for non-wall cells
v=[w.get(OX+x,OY+16,OZ+z)[2] for z in range(88) for x in range(88) if g[z,x] in 'FA' and B[16,z,x] is None]
print(f'roof top h16: min {min(v)} mean {np.mean(v):.1f}  (<8: {sum(a<8 for a in v)})')
