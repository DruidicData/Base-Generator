// Share links: they leave out what a plan has as it first was (themes.js forLink), and never cost you your own plan (keepown.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, randomBase } from '../docs/js/pipeline.js';
import { DEFAULT, FIRST, presets, adoptSettings, forLink, firstSettings, firstThemes } from '../docs/js/themes.js';
import { shareCode, readShare } from '../docs/js/codec.js';
import { openedLink, stillKept, samePlan, KEPT_MOST } from '../docs/js/keepown.js';
import { readModel } from '../docs/js/readmodel.js';
import { addPiece, ownKeyOf } from '../docs/js/ownpieces.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url)))), first = JSON.parse(readFileSync(new URL('link-defaults.json', import.meta.url), 'utf8'));
const plain = x => JSON.parse(JSON.stringify(x)), whole = S => adoptSettings(S, cat);
const through = async S => whole(await readShare(await shareCode(forLink(S, cat))));
const lcg = s => () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 4294967296;
const cube = (n, blocks) => readModel(new TextEncoder().encode(`v 0 0 0\nv ${n} 0 0\nv ${n} 0 2\nv 0 0 2\nv 0 1 0\nf 1 2 3 4\nf 1 2 5\nf 2 3 5\nf 3 4 5\nf 4 1 5\n`), `p${n}.obj`, blocks).piece;

test('short links: a plan comes back whole from one, for every theme and for random plans', async () => {
  for (const preset of [...Object.keys(presets(cat)), null]) { const S = whole({ preset, style: 'castle' }); assert.deepEqual(plain(await through(S)), plain(S), preset); }
  const rand = lcg(31); let S = whole({});
  for (let k = 0; k < 8; k++) {
    S = whole(plain(randomBase(S, cat, rand).S || S)); S.palette.wall = { id: 'minecraft:stone', meta: k % 3 }; S.roomNames = { Hall: 'Süd ⚒' };
    if (k === 5) S.gradients = { wall: { stops: [], steps: [], dir: 'up' } };
    assert.deepEqual(plain(await through(S)), plain(S)); assert.ok((await shareCode(forLink(S, cat))).length < 900);
  }
  assert.ok((await shareCode(forLink(whole({}), cat))).length < 60);
});

test('short links: links from before open as they did, with every setting or only a few', async () => {
  const S = whole({ style: 'ring', preset: 'White lab', seed: 99 });
  assert.deepEqual(plain(whole(await readShare(await shareCode(S)))), plain(S));
  assert.deepEqual(plain(whole({ style: 'ring', seed: 99 })), plain(S));
});

test('short links: pieces of your own go along only when they stand in the plan', async () => {
  const S = whole({ fineDetail: 'tiles' }), a = cube(2, 2), b = cube(3, 2);
  assert.ok(!addPiece(S, a) && !addPiece(S, b)); S.monument = ownKeyOf(a);
  const T = await through(S);
  assert.deepEqual(T.ownPieces.map(p => p.id), [a.id]); assert.equal(T.monument, ownKeyOf(a)); assert.equal(S.ownPieces.length, 2);
  S.monument = 'off'; S.centerpiece = ownKeyOf(b); assert.deepEqual((await through(S)).ownPieces.map(p => p.id), [b.id]);
});

test('short links: what they leave out never changes (tests/link-defaults.json)', () => {
  const now = plain(firstSettings()), themes = plain(firstThemes(cat));
  const say = 'links leave this out, so what it first was must stay: put the old value in FIRST (docs/js/themes.js)', add = 'new: run node tools/link-defaults.mjs';
  for (const [k, v] of Object.entries(first.settings)) assert.deepEqual(now[k], v, `${k}: ${say}`);
  for (const k of Object.keys(now)) assert.ok(k in first.settings, `${k} is ${add}`);
  for (const [n, t] of Object.entries(first.themes)) for (const [k, v] of Object.entries(t)) assert.deepEqual(themes[n]?.[k], v, `${n}, ${k}: ${say}`);
  for (const [n, t] of Object.entries(themes)) for (const k of Object.keys(t)) assert.ok(k in (first.themes[n] || {}), `${n}, ${k} is ${add}`);
});

test('short links: after a default or a theme changes, links from before it and after it both open right', async () => {
  const before = whole({ preset: 'White lab', style: 'ring' }), short = forLink(before, cat);
  FIRST.settings.pillarSpacing = 6; FIRST.themes['White lab'] = { wall: { id: 'minecraft:stone', meta: 0 } };     // (as if they had been these at first)
  try {
    const old = whole(plain(short)); assert.equal(old.pillarSpacing, 6); assert.equal(old.palette.wall.id, 'minecraft:stone');
    const fresh = whole({}); assert.equal(fresh.pillarSpacing, DEFAULT().pillarSpacing); assert.notEqual(fresh.palette.wall.id, 'minecraft:stone');
    assert.deepEqual(plain(await through(fresh)), plain(fresh)); assert.deepEqual(plain(await through(old)), plain(old));
  } finally { delete FIRST.settings.pillarSpacing; delete FIRST.themes['White lab']; }
});

test('your own plan: kept aside when a link opens over it, until you go back to it', () => {
  const mine = whole({ style: 'castle', seed: 5 }), link = whole({ style: 'ring', seed: 8 }), other = whole({ style: 'grid', seed: 9 });
  let r = openedLink(link, mine, [], cat); assert.equal(r.plan, link); assert.deepEqual(r.kept, [mine]); assert.ok(r.shared);
  // the same link once more, your plan not saved over yet: kept once
  assert.deepEqual(openedLink(link, mine, r.kept, cat).kept, [mine]);
  // the link changed (yours now), then another opened: both kept, the later last
  const changed = { ...link, seed: 80 }; r = openedLink(other, changed, r.kept, cat); assert.deepEqual(r.kept, [mine, changed]);
  assert.deepEqual(stillKept(plain(changed), r.kept, cat), [mine]);
  // nobody's plan yet, or one never touched: nothing to keep
  assert.deepEqual(openedLink(link, null, [], cat).kept, []); assert.deepEqual(openedLink(link, whole({}), [], cat).kept, []);
  let many = []; for (let k = 0; k < 9; k++) many = openedLink(link, whole({ seed: 100 + k }), many, cat).kept;
  assert.equal(many.length, KEPT_MOST); assert.equal(many.at(-1).seed, 108);
});

test('your own plan: its own link opens it whole, padlocks and pieces that stand nowhere too', () => {
  const mine = whole({ seed: 5, locks: ['style'] }); addPiece(mine, cube(2, 2));
  const link = whole(plain(forLink({ ...mine, locks: [] }, cat))); assert.equal(link.ownPieces.length, 0);
  const r = openedLink(link, mine, [], cat); assert.equal(r.plan, mine); assert.ok(!r.shared); assert.deepEqual(r.kept, []); assert.ok(samePlan(mine, link, cat));
});
