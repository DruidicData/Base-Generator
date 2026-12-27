// The detail sets (docs/js/themesets.js): every theme has one, "Match the theme" builds it, and Randomize keeps to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute, randomBase } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { PANELS, form, setSetting } from '../docs/js/settings.js';
import { setPart, useTheme } from '../docs/js/parts.js';
import { SET_KEYS, SET_THEMES, matching, ownDetails, themeDetails, withDetails } from '../docs/js/themesets.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const items = PANELS.flatMap(p => p.groups.flatMap(g => g.items)), itemOf = k => items.find(i => i.key === k);
const plan = o => { const S = { ...DEFAULT(), style: 'grid', width: 61, length: 61, rooms: 7, hubH: 9, roomH: 7, corrH: 6, fineDetail: 'tiles', detailSet: 'theme', ...o }; return { ...S, palette: { ...presets(cat)[S.preset] } }; };
const vox = r => Buffer.from(r.model.vox.buffer).toString('base64') + JSON.stringify(r.model.pal);
const lcg = s => () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;

test('every theme has a detail set of its own, made of choices its controls have', () => {
  assert.deepEqual([...SET_THEMES].sort(), Object.keys(presets(cat)).sort());
  const seen = new Set();
  for (const preset of SET_THEMES) {
    const set = themeDetails({ ...DEFAULT(), preset });
    assert.deepEqual(Object.keys(set).sort(), [...SET_KEYS].sort(), preset);
    for (const [k, v] of Object.entries(set)) { const i = itemOf(k); assert.ok(i, k); if (i.type === 'select') assert.ok(i.options.some(o => o[0] === v), `${preset}: ${k} ${v}`); else assert.equal(typeof v, 'boolean', k); }
    seen.add(JSON.stringify(set));
  }
  assert.equal(seen.size, SET_THEMES.length);
});

test('Match the theme builds what its set chosen by hand does, and follows the theme', () => {
  const S = plan({ preset: 'Castle' }), hand = { ...S, ...themeDetails(S), detailSet: 'own' };
  const a = vox(compute(S, cat));
  assert.equal(a, vox(compute(hand, cat)));
  assert.notEqual(a, vox(compute({ ...hand, ribs: 'tech', corridorCeiling: 'off' }, cat)));
  assert.equal(themeDetails(S).windowFrames, 'tracery');
  useTheme(S, 'Neo lab', cat);
  assert.equal(withDetails(S).bandPattern, 'circuit');
  // (a part's block changed by hand: still that theme's)
  setPart(S, 'wall', { id: 'minecraft:stone', meta: 0, glow: false });
  assert.equal(S.preset, null); assert.equal(withDetails(S).bandPattern, 'circuit');
  // (off with fine detail off, and with choices made by hand)
  assert.equal(withDetails({ ...S, fineDetail: 'off' }).bandPattern, 'off'); assert.equal(withDetails({ ...S, detailSet: 'own' }).bandPattern, 'off');
});

test('with Match the theme the settings it decides are hidden, and switching to choices by hand starts from its set', () => {
  const S = plan({ preset: 'Steam era' });
  const shown = P => form(P).panels.flatMap(p => p.groups.flatMap(g => g.items)).filter(i => !i.hidden).map(i => i.key);
  for (const k of SET_KEYS) assert.ok(!shown(S).includes(k), k);
  for (const k of ['detailSet', 'detailAmount', 'monument', 'signText']) assert.ok(shown(S).includes(k), k);
  assert.ok(!shown({ ...S, bandPattern: 'own' }).includes('bandPatternDrawing'));
  // (typing a name puts the sign up)
  assert.equal(themeDetails(S).buildingSign, 'off'); assert.equal(themeDetails({ ...S, signText: 'HQ' }).buildingSign, 'lit');
  assert.ok(!ownDetails(S));
  setSetting(S, 'detailSet', 'own');
  assert.ok(!matching(S)); assert.equal(S.bandPattern, 'gauge'); assert.ok(shown(S).includes('bandPattern'));
  // (choices of your own come back)
  setSetting(S, 'bandPattern', 'knot'); setSetting(S, 'detailSet', 'theme'); useTheme(S, 'Neo lab', cat); setSetting(S, 'detailSet', 'own');
  assert.equal(S.bandPattern, 'knot');
});

test('Randomize gives a base its new theme\'s details with Match the theme, and leaves choices by hand alone', () => {
  for (let k = 0; k < 4; k++) {
    const S = plan({ preset: 'White lab', ribs: 'tech' }), g = randomBase(S, cat, lcg(40 + k)), h = randomBase({ ...S, detailSet: 'own' }, cat, lcg(40 + k));
    assert.ok(g.S && h.S);
    for (const q of [g.S, h.S]) { assert.equal(q.fineDetail, 'tiles'); assert.equal(q.ribs, 'tech'); }
    assert.equal(g.S.detailSet, 'theme'); assert.equal(h.S.detailSet, 'own'); assert.equal(h.S.monument, 'off'); assert.equal(h.S.roundCrossings, false);
    assert.ok([...g.result.model.vox].some(v => g.result.model.pal[v]?.detail));
  }
});

test('a centrepiece stands in the core of every theme, whatever its floor and floor lamps are made of', () => {
  for (const preset of SET_THEMES) {
    const m = compute(plan({ preset, centerpiece: 'knight', detailSet: 'own' }), cat, false).model;
    assert.ok([...m.vox].some(v => m.pal[v]?.detail && /Centrepiece/.test(m.pal[v].label)), preset);
  }
});
