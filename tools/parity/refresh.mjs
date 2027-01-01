// Brings tools/parity/page-schematics.jsonl and page-randomize.jsonl up to date without a browser, after a change made on purpose (a new choice that
// Randomize now picks, say): node tools/parity/refresh.mjs. The page builds with the same shared code, which web-schematics.mjs checks where there is a
// browser to run. Only the lines that differ are written anew, and each is named with what its plan has now: look them over before committing.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parityPlans, catalogJson, pageSettings, lcg, randomizeStart, randomizeSeed } from './plans.mjs';
import { catalogFrom, compute, randomBase } from '../../docs/js/pipeline.js';
import { turnModel } from '../../docs/js/turn.js';
import { schematicNBT } from '../../docs/js/schematic.js';

const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json), nbt = S => schematicNBT(turnModel(compute(S, cat).model, S.facing & 3)), sha = b => createHash('sha256').update(b).digest('hex');
const each = (name, redo) => { const f = new URL(name, import.meta.url), old = readFileSync(f, 'utf8').trim().split(/\r?\n/).map(l => JSON.parse(l)); let n = 0;
  const now = old.map((l, i) => { const q = redo(l, i, old.length); if (q.sha256 === l.sha256) return l; n++; console.log(`${name} ${i}: ${q.what}`); delete q.what; return { ...l, ...q }; });
  if (n) writeFileSync(f, now.map(l => JSON.stringify(l)).join('\n') + '\n'); console.log(`${name}: ${n} of ${old.length} written anew`); };
let plans = null;
each('page-schematics.jsonl', (l, i, n) => { const S = adopt((plans ||= parityPlans(n, json))[i]), b = nbt(S); return { style: S.style, seed: S.seed, theme: S.preset, nbtBytes: b.length, sha256: sha(b), what: `${S.style}, seed ${S.seed}, ${S.preset}` }; });
each('page-randomize.jsonl', l => { const r = randomBase(adopt(randomizeStart(l.k, json)), cat, lcg(randomizeSeed(l.k))), S = r.S; return { found: r.found ?? true, tried: r.tries ?? r.tried ?? l.tried, sha256: sha(nbt(S)), what: `${S.style}, seed ${S.seed}, ${S.preset}` }; });
