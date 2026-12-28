// The odd-things test: builds many random mixes of settings and lists whatever looks wrong, for a person to go through.
//   node tools/oddities/run.mjs [how many = 80] [first = 1] [--jobs 8] [--randomize [--mirror one|both]] [--style cross] [--notes] [--out file]
// Each fault is listed once, with how many bases had it, the settings that go with it most, and mixes to open.
// With --randomize each is a press of the Randomize button with the fine detail switch on, instead of any settings mixed.
// It changes nothing. Not part of the tests: a flag is something to look at, not always something to fix.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { cpus } from 'node:os';
import { catalogFrom, compute } from '../../docs/js/pipeline.js';
import { mixOf, pressOf, ITEMS } from './mix.mjs';
import { look } from './look.mjs';

const load = () => catalogFrom(JSON.parse(readFileSync(new URL('../../docs/blocks.json', import.meta.url), 'utf8')));
if (!isMainThread) {
  const cat = load();
  parentPort.on('message', n => {
    const t = Date.now(); let flags, S = {};
    try { S = (workerData.press ? pressOf : mixOf)(n, cat, workerData.only); flags = S.failed ? [{ kind: 'Randomize found nothing', what: String(S.failed[0]).slice(0, 140), at: null, n: 1 }] : look(S, compute(S, cat)); } catch (e) { flags = [{ kind: 'It crashed', what: String(e.message || e).slice(0, 140), at: null, n: 1, stack: String(e.stack).split('\n').slice(1, 4).map(q => q.trim().replace(/file:.*\/docs/, 'docs')).join(' < ') }]; }
    const { palette, ...rest } = S; parentPort.postMessage({ n, ms: Date.now() - t, S: rest, flags });
  });
} else {
  const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
  const jobs = +(opt('--jobs') || Math.max(1, Math.min(8, cpus().length >> 1))), style = opt('--style'), mirror = opt('--mirror'), file = opt('--out') || 'odd-things.json';
  const nums = args.filter(a => /^\d+$/.test(a)), count = +(nums[0] || 80), first = +(nums[1] || 1), list = Array.from({ length: count }, (_, i) => first + i), done = [], start = Date.now();
  await Promise.all(Array.from({ length: Math.min(jobs, count) }, () => new Promise(end => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { press: args.includes('--randomize'), only: { ...(style && { style }), ...(mirror && { mirror }) } }, resourceLimits: { maxOldGenerationSizeMb: 3000 } });
    const next = () => { if (list.length) w.postMessage(w.n = list.shift()); else w.terminate().then(end); };
    w.on('message', q => { done.push(q); next(); }); w.on('error', e => { done.push({ n: w.n, ms: 0, S: null, flags: [{ kind: 'It crashed', what: String(e.message), n: 1 }] }); end(); }); next();
  })));
  const kinds = new Map(), all = done.filter(q => q.S);
  for (const q of done) for (const f of q.flags) { const k = `${f.kind}: ${f.what}`; if (!kinds.has(k)) kinds.set(k, []); kinds.get(k).push({ mix: q.n, ...f, S: q.S }); }
  // the settings that go with a fault: how much more often a choice comes with it than without it
  const goes = hits => { const have = new Set(hits.map(h => h.mix)), res = []; if (have.size < 3) return ''; for (const key of ['style', 'floors', 'preset', ...ITEMS.map(i => i.key)]) { const c = new Map(); for (const q of all) { const v = String(q.S[key]), e = c.get(v) || [0, 0]; e[have.has(q.n) ? 0 : 1]++; c.set(v, e); } for (const [v, [a, b]] of c) { const inn = a / have.size, not = b / Math.max(1, all.length - have.size); if (inn > 0.75 && inn - not > 0.35) res.push([inn - not, `${key} = ${v}`]); } } return res.sort((a, b) => b[0] - a[0]).slice(0, 3).map(q => q[1]).join(', '); };
  const rows = [...kinds].map(([k, h]) => ({ k, h, goes: goes(h) })).sort((a, b) => b.h.length - a.h.length);
  const notes = rows.filter(q => q.k.startsWith('Note')); if (!args.includes('--notes')) for (const q of notes) rows.splice(rows.indexOf(q), 1);
  const ms = done.map(q => q.ms).sort((a, b) => a - b);
  console.log(`${done.length} bases in ${Math.round((Date.now() - start) / 1000)} s (each ${ms[ms.length >> 1]} ms, at most ${ms.at(-1)}), ${done.filter(q => !q.flags.some(f => f.kind !== 'Note')).length} with nothing odd, ${rows.length} kinds of flag, ${notes.length} of note`);
  for (const { k, h, goes: g } of rows) console.log(`${String(h.length).padStart(4)}  ${k}${g ? `\n        with ${g}` : ''}\n        mix ${h.slice(0, 3).map(q => `${q.mix}${q.at ? ` at ${q.at.join(' ')}` : ''} (${q.S?.style})`).join(', ')}`);
  writeFileSync(file, JSON.stringify(rows.map(({ k, h, goes: g }) => ({ fault: k, bases: h.length, with: g, at: h.map(({ S, ...q }) => ({ ...q, style: S?.style })) })), null, 1));
}
