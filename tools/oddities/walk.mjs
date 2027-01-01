// A design made step by step: from a press of Randomize or the plain base, settings changed one after another as the menus change them.
import { readFileSync, writeFileSync } from 'node:fs';
import { catalogFrom, compute, buildGradients } from '../../docs/js/pipeline.js';
import { DEFAULT, presets, adoptSettings } from '../../docs/js/themes.js';
import { useTheme } from '../../docs/js/parts.js';
import { form, setSetting } from '../../docs/js/settings.js';
import { STYLES } from '../../docs/js/layout.js';
import { GRADIENT_PARTS } from '../../docs/js/build.js';
import * as G from '../../docs/js/gradients.js';
import { changeRooms, roomRows } from '../../docs/js/rooms.js';
import { rng, pressOf, ITEMS } from './mix.mjs';
import { look } from './look.mjs';
const cat = catalogFrom(JSON.parse(readFileSync(new URL('../../docs/blocks.json', import.meta.url), 'utf8')));
const [, , first, step, secs, out] = process.argv, t0 = Date.now(), found = [], names = Object.keys(presets(cat));
const hash = r => { let h = 0; const m = r.model; for (let i = 0; i < m.vox.length; i++) { const q = m.pal[m.vox[i]]; if (q) { h = (Math.imul(h, 31) + i) | 0; const s = (q.__k ??= (() => { let k = 0; for (const c of `${q.id}|${q.meta}|${q.shape}|${q.side}|${q.turn}|${q.glow}|${q.detail ? q.detail.length : 0}|${q.label}`) k = (Math.imul(k, 31) + c.charCodeAt(0)) | 0; return k; })()); h = (Math.imul(h, 31) + s) | 0; } } return h; };
const clone = S => JSON.parse(JSON.stringify(S));
let steps = 0, walks = 0;
for (let n = +first; +step ? Date.now() - t0 < secs * 1000 : n === +first; n += +step || 1) {
  walks++; const rand = rng(n + 50000), pick = l => l[Math.floor(rand() * l.length)];
  let S = { ...DEFAULT(), width: 48 + Math.floor(rand() * 40), length: 48 + Math.floor(rand() * 40), seed: n }; useTheme(S, pick(names), cat); S.style = pick(Object.keys(STYLES).filter(k => !STYLES[k].later)); if (rand() < 0.7) S.fineDetail = 'tiles'; S.detailLimit = 0;
  let r, had = new Set(), h = null; const log = [`start ${S.style} ${S.preset} ${S.width}x${S.length} ${S.fineDetail}`];
  const say = (kind, what, at) => found.push({ n, log: log.slice(), kind, what, at, S: clone(S) });
  try { r = compute(clone(S), cat); h = hash(r); had = new Set(look(S, r).map(f => `${f.kind}: ${f.what}`)); } catch (e) { say('It crashed', String(e.stack).slice(0, 400)); continue; }
  for (let k = 0; k < 9 && Date.now() - t0 < secs * 1000; k++) {
    const before = clone(S), z = rand(); let what;
    if (z < 0.08) { S.style = pick(Object.keys(STYLES).filter(k => !STYLES[k].later)); what = `style ${S.style}`; }
    else if (z < 0.14) { const t = pick(names); useTheme(S, t, cat); what = `theme ${t}`; }
    else if (z < 0.22) { S.width = 40 + Math.floor(rand() * 60); S.length = 40 + Math.floor(rand() * 60); what = `size ${S.width}x${S.length}`; }
    else if (z < 0.28) { S.floors = 1 + Math.floor(rand() * 4); what = `floors ${S.floors}`; }
    else if (z < 0.32) { S.seed = Math.floor(rand() * 1e5); what = `seed ${S.seed}`; }
    else if (z < 0.36) { S.storeyH = 4 + Math.floor(rand() * 6); what = `storeyH ${S.storeyH}`; }
    else if (z < 0.42) { const p = pick(GRADIENT_PARTS); if (!S.palette[p.role]) continue; const gd = G.openGradient(S, cat, p); gd.dir = pick(p.dirs); gd.blend = pick(Object.keys(G.BLENDS)); G.resolveGradient(cat, gd, null); G.applyGradient(S, gd); what = `gradient ${p.key} ${gd.dir} ${gd.blend}`; }
    else if (z < 0.54) { const all = roomRows(S, r.plan).flatMap(g => g.rooms || g).filter(q => q && q.name); if (!all.length) continue; const q = pick(all), op = pick([{ do: 'floor', value: 'hazard' }, { do: 'piece', value: pick(['none', 'globe', 'tree', 'dragon', 'reactor']) }, { do: 'size', w: 8 + Math.floor(rand() * 9), l: 8 + Math.floor(rand() * 9) }, { do: 'rename', value: `Lab ${k}` }]); try { changeRooms(S, { ...op, f: q.f | 0, name: q.name, orig: q.orig ?? q.name }); } catch (e) { say('It crashed', `changeRooms ${String(e.stack).slice(0, 300)}`); break; } what = `room ${q.name} ${JSON.stringify(op)}`; }
    else { const i = pick(ITEMS), v = i.type === 'check' ? !S[i.key] : i.type === 'range' ? i.min + Math.floor(rand() * (i.max - i.min + 1)) : pick(i.options)[0]; try { setSetting(S, i.key, v); } catch (e) { say('It crashed', `setSetting ${i.key} ${v} ${String(e.stack).slice(0, 300)}`); break; } what = `${i.key} ${v}`; }
    log.push(what); steps++;
    let r2, flags; const given = clone(S);
    try { r2 = compute(S, cat); flags = look(S, r2); } catch (e) { say('It crashed', String(e.stack).slice(0, 500)); break; }
    if (JSON.stringify(S) !== JSON.stringify(given)) say('Building changes the settings', Object.keys(S).filter(q => JSON.stringify(S[q]) !== JSON.stringify(given[q])).join());
    const h2 = hash(r2), now = new Set(flags.map(f => `${f.kind}: ${f.what}`));
    for (const f of flags) if (!had.has(`${f.kind}: ${f.what}`)) say(f.kind, f.what, f.at);
    // saved and opened again, it is the same base
    if (k % 3 === 0) { try { const again = adoptSettings(JSON.parse(JSON.stringify(S)), cat); const h3 = hash(compute(again?.S || again, cat)); if (h3 !== h2) say('Not the same when saved and opened', Object.keys(S).filter(q => JSON.stringify(S[q]) !== JSON.stringify((again?.S || again)[q])).join()); } catch (e) { say('It crashed', `opening ${String(e.stack).slice(0, 300)}`); } }
    // and changed back, the one it was
    if (k % 3 === 1) { const back = hash(compute(before, cat)); if (back !== h) say('Not the same when changed back', what); }
    r = r2; h = h2; had = now;
  }
}
writeFileSync(out, JSON.stringify({ walks, steps, found }));
console.log(walks, 'designs', steps, 'changes', found.length, 'flags');
