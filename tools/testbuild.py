"""Write setblock commands that build the base into a server world (pipe them into the server console).

    python tools/testbuild.py WORLD_DIR [--origin X Y Z] [--out cmds.txt]

Also clears natural blocks inside the building volume, as a player would before printing.
"""
import sys, argparse
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent)); sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'generator'))
import mcw, build, export
ap=argparse.ArgumentParser(); ap.add_argument('world'); ap.add_argument('--origin',nargs=3,type=int,default=[-1238,62,-974]); ap.add_argument('--out',default='cmds.txt'); a=ap.parse_args()
OX,OY,OZ=a.origin
g,room,B=build.build()
w=mcw.World(a.world)
clear=[]
for z in range(88):
  for x in range(88):
    if g[z,x]=='.': continue
    for h in range(1,17):
      if B[h,z,x] is None:
        b=w.get(OX+x,OY+h,OZ+z)
        if b and b[0] not in ('minecraft:air',): clear.append(f'setblock {OX+x} {OY+h} {OZ+z} air 0 replace')
# also wipe the dungeon/mound above water fully (within footprint region rows/cols) handled above
cmds=clear+export.setblock_cmds(B,OX,OY,OZ)
open(a.out,'w').write('\n'.join(cmds)+'\n')
print(len(clear),'clears',len(cmds),'total')
