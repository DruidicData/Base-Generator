// The Fine detail panel's lists and its gallery's pictures (docs/js/detailmenu.js): nothing in settings.js may be missing from them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ITEMS, HEAD, PLACES, SUBS, choicesOf, pictureOf, mainOf, SUITS, markedOf, isMarked, markedFirst } from '../docs/js/detailmenu.js';
import { formState } from '../docs/js/settings.js';
import { DEFAULT } from '../docs/js/themes.js';
import { DRAWINGS, DRAWN, drawingKey } from '../docs/js/drawing.js';

const listed = PLACES.flatMap(p => p.keys);

test('Fine detail panel: every setting has its place, and none is listed twice', () => {
  assert.equal(new Set(listed).size, listed.length, 'a detail is in one place only');
  const got = new Set([...HEAD, ...listed, ...Object.values(SUBS).flat(), ...DRAWINGS]);
  assert.deepEqual([...got].sort(), Object.keys(ITEMS).sort());
  for (const m of [...Object.keys(SUBS), ...DRAWN]) assert.ok(listed.includes(m), `${m} is in a list`);
  for (const k of Object.keys(ITEMS)) if (!HEAD.includes(k)) assert.ok(listed.includes(mainOf(k)), `${k}: the finder has a detail to open for it`);
  for (const k of DRAWN) assert.equal(mainOf(drawingKey(k)), k);
});

test('Fine detail panel: every choice in the gallery has its picture, and no picture is left over', () => {
  const have = new Set(readdirSync(new URL('../docs/img/details/', import.meta.url))), want = new Set();
  for (const k of new Set([...listed, ...Object.values(SUBS).flat()])) {
    if (['range', 'text'].includes(ITEMS[k].type)) continue;
    for (const [v] of choicesOf(k)) { const f = pictureOf(k, v); if (f && k !== 'centerpieceAt') want.add(f); }   // (centerpieceAt: plain buttons)
  }
  assert.deepEqual([...want].filter(f => !have.has(f)), [], 'missing: make them with tools/detail-pictures');
  assert.deepEqual([...have].filter(f => !want.has(f)), [], 'left over');
  // (a WebP file's width and height, less one, are 3 bytes each from byte 24)
  assert.deepEqual([...have].filter(f => { const b = readFileSync(new URL(`../docs/img/details/${f}`, import.meta.url)); return b.readUIntLE(24, 3) !== 599 || b.readUIntLE(27, 3) !== 399; }), [], 'not 600 x 400: take them again');
});

// ---- the choices that suit the plan's theme
const CS = [['off', 'Off'], ['a', 'A'], ['b', 'B'], ['c', 'C'], ['d', 'D']], vals = cs => cs.map(c => c[0]).join(' ');

test('detailmenu: the choices that suit the theme come straight after Off, in their own order', () => {
  assert.equal(vals(markedFirst(CS, ['d', 'b'])), 'off b d a c');
  assert.equal(vals(markedFirst(CS, ['a'])), 'off a b c d');
  assert.equal(vals(markedFirst(CS.slice(1), ['c'])), 'c a b d', 'with no Off they lead');
  assert.equal(vals(markedFirst(CS, ['off', 'c'])), 'off c a b d', 'Off stays first, and once');
  assert.equal(vals(CS), 'off a b c d', 'the list given is left as it was');
});

test('detailmenu: a setting with no marks keeps its order exactly', () => {
  assert.equal(markedFirst(CS, []), CS);
  assert.equal(markedFirst(CS), CS);
  assert.equal(markedFirst(CS, ['gone']), CS, 'a mark for a choice not shown changes nothing');
  const mixed = [['a', 'A'], ['off', 'Off'], ['b', 'B']];
  assert.equal(markedFirst(mixed, []), mixed);
  const S = DEFAULT();
  for (const k of Object.keys(ITEMS)) if (ITEMS[k].type === 'select' && !markedOf(k, S).length) assert.deepEqual(markedFirst(choicesOf(k, S), markedOf(k, S)), choicesOf(k, S), k);
});

test('detailmenu: the mark follows the plan\'s theme, as settings.js gives it', () => {
  const lab = { ...DEFAULT(), style: 'cross', preset: 'White lab' }, timber = { ...lab, preset: 'Timber hall' };
  assert.deepEqual(markedOf('grandFeature', lab), formState(lab).marks.grandFeature);
  assert.ok(isMarked('grandFeature', 'star', lab), 'the Captive star suits a White lab');
  assert.ok(!isMarked('grandFeature', 'star', timber), 'and not a Timber hall');
  assert.ok(!isMarked('grandFeature', 'off', lab), 'Off is never marked');
  assert.deepEqual(markedOf('wallPanels', lab), [], 'a setting without marks has none');
  const cs = markedFirst(choicesOf('grandFeature', lab), markedOf('grandFeature', lab));
  assert.deepEqual(cs.slice(0, 2).map(c => c[0]), ['off', 'star']);
  assert.deepEqual(cs.map(c => c[0]).sort(), choicesOf('grandFeature', lab).map(c => c[0]).sort(), 'none is lost');
  assert.deepEqual(markedFirst(choicesOf('grandFeature', timber), markedOf('grandFeature', timber)), choicesOf('grandFeature', timber));
  assert.equal(SUITS, 'Suits this theme');
});

test('detailmenu: the gallery writes the badge into the button\'s name, and the page styles it', () => {
  const js = readFileSync(new URL('../docs/js/detailmenu.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.match(js, /<span>\$\{esc\(name\(l\)\)\}\$\{mk\.includes\(v\) \? ` <i class="suit">\$\{SUITS\}<\/i>` : ''\}<\/span><\/button>/, 'the badge is text inside the button, after the name');
  assert.match(js, /`[^`\n]*<b><\/b> <i class="suit" hidden>\$\{SUITS\}<\/i>[^`\n]*`/, 'and the one over the gallery has its words too');
  assert.match(css, /\.suit\{[^}]*background:var\(--hz\)/);
});
