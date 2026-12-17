# Compares engine runs (results/*.jsonl from Spike.java) with the Node reference (first argument), base by base.
#   python3 compare.py [--strict] NODE.jsonl results/*.jsonl
# --strict: exit 1 unless every run finished with every base identical to the reference.
import json, sys
args = sys.argv[1:]
strict = '--strict' in args
args = [a for a in args if a != '--strict']
sys.argv = [sys.argv[0]] + args
failed = False
ref = {r['i']: r for r in map(json.loads, open(sys.argv[1]))}
KEYS = ['hash', 'nbtBytes', 'blocks', 'problems', 'autoLights', 'size']
nodeMs = sum(r['ms'] for r in ref.values())
print(f"{'run':34} {'parity':>8} {'pass 1 s':>9} {'pass 2 s':>9} {'worst base s':>12} {'load s':>7} {'heap MB':>8}  (Node: {nodeMs/1000:.1f} s)")
for f in sys.argv[2:]:
    rows, summ = [], None
    for line in open(f):
        line = line.strip()
        if not line.startswith('{'): continue
        r = json.loads(line)
        if r.get('summary'): summ = r
        else: rows.append(r)
    first = [r for r in rows if r.get('pass', 1) == 1]
    ok = sum(1 for r in first if all(r[k] == ref[r['i']][k] for k in KEYS))
    bad = [r['i'] for r in first if not all(r[k] == ref[r['i']][k] for k in KEYS)]
    name = f.split('/')[-1].replace('.jsonl', '')
    if not summ and not any('engine' in r for r in rows):    # another Node reference: parity only
        if bad or ok != len(ref): failed = True
        print(f"{name:34} {ok:>3}/{len(ref):<4} (Node reference)" + (f"  mismatch: {bad}" if bad else '')); continue
    if not summ or bad or ok != len(ref): failed = True
    if not summ:
        print(f"{name:34} {ok:>3}/{len(ref):<4} did not finish ({len(first)} bases ran)"); continue
    pm = summ['passMs'] + [None]
    print(f"{name:34} {ok:>3}/{len(ref):<4} {pm[0]/1000:>9.1f} {(pm[1]/1000 if pm[1] is not None else float('nan')):>9.1f} {summ['worstFirstPassMs']/1000:>12.1f} {summ['loadMs']/1000:>7.1f} {summ['heapPeakMB']:>8}" + (f"  mismatch: {bad}" if bad else ''))
if strict and failed:
    sys.exit('parity check failed')
