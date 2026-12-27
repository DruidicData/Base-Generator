// The picture menus as data for the in-game mod (docs/js/menuform.js): they must offer what the page's menus and the plain controls do.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { menuForm, menuPick, corners } from '../docs/js/menuform.js';
import { PANELS, WINDOWS, form, setSetting } from '../docs/js/settings.js';
import { STYLES } from '../docs/js/layout.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { catalogFrom } from '../docs/js/pipeline.js';
import { randomSettings } from '../docs/js/randomize.js';
import { themeDetails, matching } from '../docs/js/themesets.js';

const CAT = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url))));
const names = Object.keys(presets(CAT)), seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647, rand = seeded(77);
const plans = [...Object.keys(STYLES).flatMap(style => [1, 3].map(floors => ({ ...DEFAULT(), style, floors }))),
  ...Array.from({ length: 60 }, () => ({ ...DEFAULT(), ...randomSettings(rand, names, {}) }))];
for (const [n, S] of plans.entries()) if (n % 3) Object.assign(S, { fineDetail: 'tiles', detailSet: 'own' });

test('Picture menus for the mod: every setting the plan can use is in them, with the values and choices the plain controls have', () => {
  const HEAD = ['shapes', 'width', 'length', 'rooms', 'seed', 'fineDetail', 'detailSet', 'detailAmount', 'detailLimit'];
  for (const S of plans) {
    const M = menuForm(S), f = form(S, CAT.tiers);
    const plain = new Map([...f.panels.filter(p => M[p.key]).flatMap(p => p.groups.filter(g => !g.hidden).flatMap(g => g.items)), ...f.windows.castleWin.items].filter(i => i.key).map(i => [i.key, i]));
    const reach = new Map(Object.values(M).flatMap(m => Object.entries(m.items)));
    const others = new Set(Object.values(M).flatMap(m => [...m.parts.flatMap(p => p.plain), ...Object.values(m.items).flatMap(i => [...i.subs, i.drawing])]));
    for (const [k, i] of plain) if (!i.hidden && !HEAD.includes(k) && !(WINDOWS.castleWin.items.some(w => w.key === k) && S.style !== 'castle')) assert.ok(reach.has(k) || others.has(k) || /^(wallAmount|barTint|techLit|stainedFill|centerpieceAt|monument(At|Size)|.*Drawing)$/.test(k), `${S.style}: ${k} can be reached`);
    for (const [k, i] of reach) {
      assert.equal(i.choices.filter(c => c[0] === i.value).length, 1, `${S.style}: ${k} has one choice in use`);
      if (plain.has(k) && !i.check) assert.deepEqual(i.choices.map(c => c[0]), plain.get(k).options.map(o => o[0]), k);
    }
  }
});

test('Picture menus for the mod: every picture they name is there', () => {
  const large = { ...DEFAULT(), width: 160, length: 160, fineDetail: 'tiles', detailSet: 'own', centerpiece: 'theme', monument: 'theme' };
  assert.deepEqual(menuForm(large).tiles.items.centerpieceAt.choices.map(c => c[3]).filter(Boolean), [], 'plain buttons');
  const seen = new Set([...plans, large].flatMap(S => Object.values(menuForm(S)).flatMap(m => Object.values(m.items).flatMap(i => i.choices.map(c => c[3])))).filter(Boolean));
  for (const f of seen) assert.ok(existsSync(new URL(`../docs/img/${f}.webp`, import.meta.url)), f);
  assert.ok(seen.size > 500);
  assert.equal(menuForm(plans[0]).details.items.floorStyle.help, '', 'only its own explanations');
});

test('Picture menus for the mod: a choice changes the plan as the page does', () => {
  const S = { ...DEFAULT(), preset: names[3], fineDetail: 'tiles', detailSet: 'theme' }, set = themeDetails(S);
  assert.ok(matching(S) && menuPick(S, { key: 'wear', value: 'true' }) !== null);
  assert.equal(S.detailSet, 'own'); assert.equal(S.medallions, set.medallions);
  const A = DEFAULT(), B = DEFAULT();
  menuPick(A, { key: 'parapet', value: 'false' }); setSetting(B, 'parapet', false); assert.deepEqual(A, B);
  assert.equal(menuPick(A, { key: 'nothing', value: '1' }), false);
  menuPick(A, { mode: 'theme' }); assert.ok(matching(A)); menuPick(A, { mode: 'off' }); assert.equal(A.fineDetail, 'off');
});

test('Picture menus for the mod: the outlines of the parts keep their shape as corners', () => {
  assert.deepEqual(corners('M9 45h2v3H9z'), [[[9, 45], [11, 45], [11, 48], [9, 48]]]);
  assert.deepEqual(corners('M0 0h2v2zM5 5h1v1z'), [[[0, 0], [2, 0], [2, 2]], [[5, 5], [6, 5], [6, 6]]], 'two shapes stay apart');
  for (const m of [menuForm(plans[0]).details, menuForm(plans[0]).tiles]) for (const z of m.zones) {
    const line = z.shapes.flat(), xs = line.map(p => p[0]), ys = line.map(p => p[1]);
    assert.ok(z.shapes.every(s => s.length > 3) && Math.min(...xs) >= 0 && Math.max(...xs) <= 320 && Math.min(...ys) >= 0 && Math.max(...ys) <= 206, z.id);
    assert.ok(m.parts.some(p => p.id === z.id), z.id);
  }
});
