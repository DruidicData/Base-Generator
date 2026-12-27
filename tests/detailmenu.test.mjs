// The Fine detail panel's lists and its gallery's pictures (docs/js/detailmenu.js): nothing in settings.js may be missing from them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ITEMS, HEAD, PLACES, SUBS, choicesOf, pictureOf, mainOf } from '../docs/js/detailmenu.js';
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
