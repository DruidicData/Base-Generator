// The reference: runs every spike base in Node straight from docs/js and prints one JSON line per base.
import { spikeCount, spikeBase } from './js/entry.mjs';
for (let i = 0; i < spikeCount(); i++) {
  const t = performance.now();
  const r = JSON.parse(spikeBase(i));
  console.log(JSON.stringify({ ...r, ms: Math.round(performance.now() - t) }));
}
