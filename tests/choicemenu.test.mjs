// The Details and Plan panels' lists and their gallery's pictures (docs/js/choicemenu.js): nothing in settings.js may be missing from them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ITEMS, DETAILS, PLAN, HEAD, SUBS, LAYOUTS, choicesOf, pictureOf, isNative, mainOf, usable, partsOf } from '../docs/js/choicemenu.js';
import { PLACES } from '../docs/js/detailmenu.js';
import { formState } from '../docs/js/settings.js';
import { STYLES } from '../docs/js/layout.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { catalogFrom } from '../docs/js/pipeline.js';
import { randomSettings } from '../docs/js/randomize.js';

const CAT = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url))));
const names = Object.keys(presets(CAT)), seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const listed = [...DETAILS, ...PLAN].flatMap(p => p.keys), subs = Object.values(SUBS).flat();

test('Details and Plan panels: every setting has its place', () => {
  assert.deepEqual([...new Set([...HEAD, ...listed, ...subs])].sort(), Object.keys(ITEMS).sort());
  for (const k of [...HEAD, ...subs]) assert.ok(!listed.includes(k), `${k} is in one place`);
  for (const m of Object.keys(SUBS)) assert.ok(listed.includes(m), `${m} is in a list`);
  assert.deepEqual(LAYOUTS.flatMap(l => l[1]).sort(), Object.keys(STYLES).sort(), 'the gallery has every layout once');
  for (const p of DETAILS) assert.ok(PLACES.some(q => q.id === p.tiles[0]), `${p.id}: its part of the Tiles panel`);
});

test('Details and Plan panels: a setting the plan can use is shown once, and no other', () => {
  const rand = seeded(41), plans = Object.keys(STYLES).flatMap(style => [1, 3].map(floors => ({ ...DEFAULT(), style, floors })));
  for (let n = 0; n < 60; n++) plans.push({ ...DEFAULT(), ...randomSettings(rand, names, {}) });
  for (const S of plans) {
    const hidden = formState(S).hidden, shown = ['details', 'plan'].flatMap(t => partsOf(S, t).flatMap(p => p.keys)).filter(k => usable(S, k, hidden));
    assert.equal(new Set(shown).size, shown.length, `${S.style}: none twice`);
    for (const k of Object.keys(ITEMS)) if (!HEAD.includes(k)) {
      if (usable(S, k, hidden)) assert.ok(shown.includes(mainOf(k, m => usable(S, m, hidden))), `${S.style}: ${k} can be reached`);
    }
  }
});

test('Details and Plan panels: every choice in the gallery has its picture, and no picture is left over', () => {
  const have = new Set(readdirSync(new URL('../docs/img/choices/', import.meta.url))), want = new Set();
  for (const k of new Set(['style', ...listed, ...subs])) if (!isNative(k)) for (const [v] of choicesOf(k)) { const f = pictureOf(k, v); if (f) want.add(f); }
  assert.deepEqual([...want].filter(f => !have.has(f)), [], 'missing: make them with tools/detail-pictures/choices.html');
  assert.deepEqual([...have].filter(f => !want.has(f)), [], 'left over');
  // (a WebP file's width and height, less one, are 3 bytes each from byte 24)
  assert.deepEqual([...have].filter(f => { const b = readFileSync(new URL(`../docs/img/choices/${f}`, import.meta.url)); return b.readUIntLE(24, 3) !== 599 || b.readUIntLE(27, 3) !== 399; }), [], 'not 600 x 400: take them again');
});
