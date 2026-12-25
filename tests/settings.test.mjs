// docs/js/settings.js holds the page's settings controls as data (MOD-PLAN.md §2.2), for the page and the in-game
// mod. These tests read the controls back out of index.html and check the table says the same, so neither can
// change without the other; and that every setting a plan holds has a control or a place it is set.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PANELS, WINDOWS, ELSEWHERE, formState, LIGHT_SWITCHES } from '../docs/js/settings.js';
import { DEFAULT } from '../docs/js/themes.js';

const html = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
const attr = (tag, a) => { const m = tag.match(new RegExp(`\\s${a}="([^"]*)"`)); return m ? m[1] : undefined; };
const has = (tag, a) => new RegExp(`\\s${a}(\\s|=|$)`).test(tag);
const text = s => s.replace(/<a [^>]*>.*?<\/a>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>').replace(/&quot;/g, '"').trim();
const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== false));

// the controls in a stretch of index.html, as settings.js describes them
function items(body) {
  const out = [];
  let wrap = null;
  const texts = /<label class="fld"([^>]*)><span>([^<]*)<\/span><input type="text" id="(\w+)" maxlength="(\d+)" placeholder="([^"]*)"[^>]*><\/label>/g;
  const at = new Map([...body.matchAll(texts)].map(m => [m.index, clean({ type: 'text', key: m[3], id: attr(m[1], 'id'), label: text(m[2]), max: +m[4], placeholder: m[5], help: attr(m[1], 'title') })]));
  const re = /<label class="fld"([^>]*)><span([^>]*)>([^<]*)<\/span><select id="(\w+)"([^>]*)>(.*?)<\/select><\/label>|<div class="fld"([^>]*)><span([^>]*)>([^<]*)<\/span><div class="rng"><input type="range" id="(\w+)R" min="(\d+)" max="(\d+)"[^>]*><input class="num" id="(\w+)" type="number" min="(\d+)" max="(\d+)"><\/div><\/div>|<label class="chk"([^>]*)><input type="checkbox" id="(\w+)">([^<]*)<\/label>|<p class="hint( fold)?"([^>]*)>(.*?)<\/p>|<button class="morebtn" type="button" data-win="(\w+)"><b>([^<]*)<\/b><small>([^<]*)<\/small><\/button>|<div class="grp" id="(\w+)">|(<\/div>)|<div class="fld" id="entrF">|<div class="row"><label for="seed">|<div class="fld tcard">|<div class="cutrow">|<div class="rooms" id="roomList">|<div class="fld" id="allRooms"|<table>|<div class="bars"/gs;
  let m;
  while ((m = re.exec(body))) {
    for (const [i, t] of at) if (i < m.index) { out.push(t); at.delete(i); }
    if (m[4]) {
      const opts = [...m[6].matchAll(/<option value="([^"]*)">([^<]*)<\/option>/g)].map(o => [o[1], text(o[2])]);
      out.push(clean({ type: 'select', key: m[4], id: attr(m[1], 'id'), label: text(m[3]), labelId: attr(m[2], 'id'), options: opts.length ? opts : undefined, help: attr(m[1], 'title') ?? attr(m[5], 'title') }));
    } else if (m[10]) {
      assert.equal(m[13], m[10], `${m[10]}: the slider and the number box set the same setting`);
      out.push(clean({ type: 'range', key: m[10], id: attr(m[7], 'id'), label: text(m[9]), labelId: attr(m[8], 'id'), slider: [+m[11], +m[12]], min: +m[14], max: +m[15], help: attr(m[8], 'title') }));
    } else if (m[17]) out.push(clean({ type: 'check', key: m[17], id: attr(m[16], 'id'), in: wrap ?? undefined, label: text(m[18]), help: attr(m[16], 'title') }));
    else if (m[21] !== undefined) out.push(clean({ type: 'hint', id: attr(m[20], 'id'), for: attr(m[20], 'data-for'), fold: !!m[19], hidden: has(m[20], 'hidden'), text: text(m[21]) || undefined }));
    else if (m[22]) out.push({ type: 'more', win: m[22], label: text(m[23]), sub: text(m[24]) });
    else if (m[25]) wrap = m[25];
    else if (m[26]) wrap = null;
    else {
      const key = Object.entries({ entrF: 'entrances', seed: 'seed', tcard: 'theme', cutrow: 'parts', roomList: 'roomList', allRooms: 'roomAll', '<table>': 'materials', bars: 'lightLevels' }).find(([s]) => m[0].includes(s))[1];
      out.push(key === 'entrances' ? { type: 'custom', key, id: 'entrF', label: 'Outside entrances' } : { type: 'custom', key });
    }
  }
  out.push(...at.values());
  return out;
}

function fromPage() {
  const panels = [];
  for (const p of html.matchAll(/<section class="pnl" data-pnl="(\w+)" aria-label="([^"]+)" hidden>(.*?)\n    <\/section>/gs)) {
    const groups = [];
    for (const g of p[3].matchAll(/<section class="sg( ctx)?( shut)?"(?: id="(\w+)")?(?: data-shut)?><h3 class="sgh"><button[^>]*>([^<]*)<\/button><\/h3><div class="sgb">(.*?)<\/div><\/section>/gs))
      groups.push(clean({ label: text(g[4]), id: g[3], ctx: !!g[1], shut: !!g[2], items: items(g[5]) }));
    panels.push({ key: p[1], label: p[2], groups });
  }
  const windows = {};
  // \r?\n: the page's line endings are CRLF
  for (const w of html.matchAll(/<div class="win" id="(\w+)"[^>]*data-pnl="(\w+)"[^>]*>\s*<div class="wh"><h2[^>]*>([^<]*)<\/h2>.*?<div class="wb">(.*?)\r?\n  <\/div>\r?\n<\/div>/gs))
    windows[w[1]] = { label: text(w[3]), panel: w[2], items: items(w[4]) };
  windows.randPop = { label: 'Randomize', items: items(html.match(/<div class="rsw">(.*?)\n    <\/div>/s)[1]) };
  return { panels, windows };
}

const all = [...PANELS.flatMap(p => p.groups.flatMap(g => g.items)), ...Object.values(WINDOWS).flatMap(w => w.items)];

test('settings.js describes the settings panels exactly as index.html has them', () => {
  const page = fromPage();
  assert.equal(page.panels.length, 9);
  assert.deepEqual(PANELS, page.panels);
});

test('settings.js describes the settings windows and the Randomize switches exactly as index.html has them', () => {
  assert.deepEqual(WINDOWS, fromPage().windows);
});

test('every setting a plan holds has a control in settings.js, or a place it is set', () => {
  const keys = new Set(all.map(i => i.key));
  const missing = Object.keys(DEFAULT()).filter(k => !keys.has(k) && !(k in ELSEWHERE));
  assert.deepEqual(missing, [], `settings with no control: add them to settings.js, or to ELSEWHERE`);
  for (const i of all.filter(i => ['select', 'range', 'check', 'text'].includes(i.type)))
    assert.ok(i.key in DEFAULT() || i.key === 'allowSeams', `${i.key}: a control for a setting the plan doesn't hold`);
  for (const k of Object.keys(ELSEWHERE)) assert.ok(k in DEFAULT() && !keys.has(k), `ELSEWHERE.${k}`);
});

test('every element formState shows or hides, or relabels, is in index.html', () => {
  const st = formState(DEFAULT());
  for (const id of [...Object.keys(st.hidden), ...Object.keys(st.labels)]) assert.match(html, new RegExp(`\\sid="${id}"`), id);
  for (const k of [...LIGHT_SWITCHES, ...Object.keys(st.max), ...Object.keys(st.hideOptions)]) assert.ok(all.some(i => i.key === k), k);
});

test('form gives each control for a plan with the rules applied and the plan\'s values', async () => {
  const { form } = await import('../docs/js/settings.js');
  const { STYLES } = await import('../docs/js/layout.js');
  for (const style of Object.keys(STYLES)) for (const floors of [1, 3]) {
    const S = { ...DEFAULT(), style, floors, noLights: floors > 1 };
    const f = form(S, ['Stone Age', 'Steam']), st = formState(S);
    const items = [...f.panels.flatMap(p => p.groups.flatMap(g => g.items)), ...Object.values(f.windows).flatMap(w => w.items)];
    assert.equal(items.length, all.length);
    for (const i of items) {
      if (i.id in st.hidden) assert.equal(i.hidden, st.hidden[i.id], `${style}: ${i.id}`);
      if (i.in) assert.equal(i.hidden, st.hidden[i.in], `${style}: ${i.key}`);
      if (i.type === 'check') { assert.equal(i.value, !!S[i.key], i.key); assert.equal(i.off, LIGHT_SWITCHES.includes(i.key) && floors > 1, i.key); }
      if (i.type === 'range') assert.equal(i.value, S[i.key], i.key);
      if (i.type === 'select') assert.ok(i.options.some(([v]) => v === i.value) || i.key === 'progress', `${style}: ${i.key} = ${i.value} is one of its choices`);
    }
    const sel = k => items.find(i => i.key === k);
    assert.deepEqual(sel('style').options.map(o => o[0]), Object.keys(STYLES));
    assert.deepEqual(sel('progress').options.map(o => o[0]), ['', 'Stone Age', 'Steam']);
    assert.equal(sel('atrium').max, floors);
    assert.equal(sel('rooms').label, STYLES[style].district ? 'Number of buildings (about)' : 'Number of rooms (including the core or main hall)');
    assert.equal(f.panels[0].groups.find(g => g.id === 'castleF').hidden, style !== 'castle');
  }
});

test('setSetting changes a plan as the page\'s controls do', async () => {
  const { setSetting, toggleLocks, sectionLocks } = await import('../docs/js/settings.js');
  const S = { ...DEFAULT(), floors: 3, atrium: 1 };
  assert.ok(setSetting(S, 'width', '300.4')); assert.equal(S.width, 256);        // kept in the number box's range
  assert.ok(setSetting(S, 'rooms', 6.6)); assert.equal(S.rooms, 7);
  assert.equal(setSetting(S, 'rooms', 'many'), false); assert.equal(S.rooms, 7);
  assert.ok(setSetting(S, 'atrium', 8)); assert.equal(S.atrium, 3);             // no more than the floors
  S.roundRoof = 'dome'; setSetting(S, 'style', 'tower'); assert.equal(S.roundRoof, 'spire');
  setSetting(S, 'stairTowers', 2); assert.equal(S.stairTowers, '2');
  setSetting(S, 'mirror', true); setSetting(S, 'symmetric', true); assert.deepEqual([S.mirror, S.symmetric], [false, true]);
  setSetting(S, 'entrances', ['E', 'N']); assert.deepEqual(S.entrances, ['N', 'E']);
  setSetting(S, 'seed', '-4'); assert.equal(S.seed, 1);
  S.locks = []; toggleLocks(S, sectionLocks('plan'));
  assert.ok(['style', 'width', 'castlePlan', 'towerRoof', 'entrances', 'seed'].every(k => S.locks.includes(k)));
  toggleLocks(S, sectionLocks('plan')); assert.deepEqual(S.locks, []);
  assert.deepEqual(sectionLocks('blocks'), ['preset']);
});
