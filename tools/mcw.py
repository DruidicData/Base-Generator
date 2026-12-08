"""Minimal Anvil reader for 1.7.10 worlds (with EndlessIDs-style Add/Add2 fallback)."""
import os, zlib, io, struct, nbtlib

class World:
    def __init__(self, path):
        self.path = path; self.cache = {}
        self.reg = {}
        f = nbtlib.load(os.path.join(path, 'level.dat'))
        for e in f['FML']['ItemData']:
            k = str(e['K'])
            if k[0] == '\x01': self.reg[int(e['V'])] = k[1:]
    def chunk(self, cx, cz):
        key = (cx, cz)
        if key in self.cache: return self.cache[key]
        rx, rz = cx >> 5, cz >> 5
        fn = os.path.join(self.path, 'region', f'r.{rx}.{rz}.mca')
        data = None
        if os.path.exists(fn):
            with open(fn, 'rb') as fh:
                buf = fh.read()
            i = 4 * ((cx & 31) + (cz & 31) * 32)
            off = int.from_bytes(buf[i:i+3], 'big')
            if off:
                o = off * 4096
                ln = struct.unpack('>I', buf[o:o+4])[0]
                raw = zlib.decompress(buf[o+5:o+4+ln])
                data = nbtlib.File.parse(io.BytesIO(raw))
        self.cache[key] = data
        return data
    def get(self, x, y, z):
        c = self.chunk(x >> 4, z >> 4)
        if c is None: return None
        lvl = c['Level']
        for s in lvl['Sections']:
            if int(s['Y']) == y >> 4:
                lx, ly, lz = x & 15, y & 15, z & 15
                idx = ly * 256 + lz * 16 + lx
                bid = int(s['Blocks'][idx]) & 0xFF
                def nib(arr):
                    v = int(arr[idx >> 1]) & 0xFF
                    return (v >> 4) if idx & 1 else (v & 15)
                if 'Add' in s: bid |= nib(s['Add']) << 8
                if 'Add2' in s: bid |= nib(s['Add2']) << 12
                if 'Blocks16' in s:
                    b16 = s['Blocks16']; bid = int.from_bytes(bytes([int(b16[idx*2])&255, int(b16[idx*2+1])&255]), 'little')
                meta = nib(s['Data'])
                if 'Data16' in s:
                    d16 = s['Data16']; meta = int.from_bytes(bytes([int(d16[idx*2])&255, int(d16[idx*2+1])&255]), 'little')
                bl = nib(s['BlockLight'])
                return self.reg.get(bid, bid), meta, bl
        return ('minecraft:air', 0, None)
