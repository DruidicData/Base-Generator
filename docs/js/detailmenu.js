// The Fine detail panel (Tiles): a picture of a room to pick a part of the base from, that part's details under it, and a window (the
// gallery) that shows every choice of a detail as a picture. The settings themselves are the plain controls settings.js describes: they
// stay in the page, out of sight, and app.js sets them. The pictures are docs/img/details, made with tools/detail-pictures.
import { PANELS, formState } from './settings.js';
import { DRAWN, INKS, drawingKey, drawingPixels, isDrawing } from './drawing.js';
import { matching, withDetails } from './themesets.js';
import { ownOptions, OWN_CHOICES, ownKeyOf, OWN_MOST, isOwn } from './ownpieces.js';
import { esc, fill as set, lockButton, GALLERY_HEAD, keepInside, zoneKeys } from './menukit.js';

const GROUPS = PANELS.find(p => p.key === 'tiles').groups;
export const ITEMS = Object.fromEntries(GROUPS.flatMap(g => g.items).filter(i => i.key).map(i => [i.key, i]));
// the settings over the picture, for all of the detail
export const HEAD = ['fineDetail', 'detailSet', 'detailAmount', 'detailLimit'];
// every detail, by the place in the base where you would look for it
export const PLACES = [
  ['walls', 'Walls', 'wallPanels bandPattern skirtLines wear'],
  ['floors', 'Floors', 'medallions floorBorder floorLines'],
  ['ceilings', 'Ceilings', 'ceilingPattern ceilStyle trimStyle coveLights corridorCeiling ribs'],
  ['openings', 'Doors, windows', 'doors windowFrames stainedGlass openLines windowLines arches doorCrest'],
  ['pillars', 'Pillars, stairs', 'columns pillarCarve pillarArches pillarLines stairLines thinRails fineLadders'],
  ['lights', 'Lights, colours', 'barStyle barTint lineTint lanterns patternTint techLit'],
  ['signs', 'Signs, screens', 'roomSigns wayFinding directory buildingSign roofSign nameplates screens'],
  ['inside', 'Furnishings', 'centerpiece furniture desks chairs beds banners chains potPlants insideTiles'],
  ['outside', 'Outside', 'monument grandFeature outsidePattern carvedBand fasciaLines roofVents tunnels tunnelStreets outsideTiles poolTiles castleTiles turretCorbels'],
  ['plants', 'Plants, garden', 'groundPlants wallPlants windowBoxes giantFlowers moss benches'],
].map(([id, name, keys]) => ({ id, name, keys: keys.split(' ') }));
// the settings that go with a detail, shown under its choices
export const SUBS = {
  doors: ['doorLook'], wallPanels: ['wallAmount'], bandPattern: ['wallAmount', 'techLit'], outsidePattern: ['wallAmount'], stainedGlass: ['stainedFill'],
  furniture: ['furnitureLook'], desks: ['furnitureLook'], beds: ['furnitureLook'], centerpiece: ['centerpieceAt'], monument: ['monumentAt', 'monumentSize'], buildingSign: ['signText'], roofSign: ['signText'], barStyle: ['barTint'],
};
// a detail's plain choice, where that isn't "off"; and the settings that only colour or place another detail, so never count as one
export const PLAIN = { pillarCarve: 'plain', columns: 'square', trimStyle: 'full', barStyle: 'full', ceilStyle: 'full' };
export const SIDE = new Set(['barTint', 'lineTint', 'patternTint', 'techLit']);
export const FAMILIES = ['Technology', 'Space', 'Statues', 'Nature and water', 'Gems and art', 'Industry', 'Your own'];
export const FAMILY = new RegExp(`^(${FAMILIES.join('|')}): (?!a mix)`);
// (the settings no theme's set decides: they follow the plan itself)
export const OWN = ['doors', 'doorLook', 'beds', 'furnitureLook', 'monument', 'monumentAt', 'monumentSize', 'grandFeature', 'signText', 'roofSign', 'detailAmount', 'detailLimit'];
const NATIVE = ['range', 'text'];             // (shown as their own controls, not as pictures)

// (S: the plan, whose own pieces are choices too)
export const choicesOf = (k, S) => ITEMS[k].type === 'check' ? [['false', 'Off'], ['true', 'On']] : OWN_CHOICES.includes(k) ? [...ITEMS[k].options, ...ownOptions(S)] : ITEMS[k].options;
// the picture of a choice, a file in docs/img/details; null for the pattern you draw yourself
const SAME = { 'screens-hub': 'screens-rooms', 'desks-hub': 'desks-rooms', 'monumentAt-auto': 'monumentAt-court' };
export const pictureOf = (k, v) => { const n = `${k}-${v}`; return DRAWN.includes(k) && v === 'own' || isOwn(v) ? null : `${SAME[n] || n}.webp`; };
// The choices that suit the plan's theme (settings.js's marks): which they are, whether one is, and a setting's choices with those first,
// straight after Off, each kind in the order it had. Any choice goes with any theme: the mark is only a hint.
export const SUITS = 'Suits this theme';
export const markedOf = (k, S) => formState(S).marks?.[k] || [];
export const isMarked = (k, v, S) => markedOf(k, S).includes(v);
export const markedFirst = (cs, marked = []) => { const m = c => marked.includes(c[0]), off = c => c[0] === 'off'; return cs.some(m) ? [...cs.filter(off), ...cs.filter(c => m(c) && !off(c)), ...cs.filter(c => !m(c) && !off(c))] : cs; };
export const mainOf = k => PLACES.some(p => p.keys.includes(k)) ? k : Object.keys(SUBS).find(m => SUBS[m].includes(k)) || DRAWN.find(d => drawingKey(d) === k) || null;

// the picture: one room cut open, and the ground outside. Each part: its shapes, where its number goes, and its outline.
export const ROOM = [
  ['outside', '<path d="M8 34h204v10H8z" fill="#767b86"/><path d="M8 26h12v8H8zM32 26h12v8H32zM56 26h12v8H56zM80 26h12v8H80zM104 26h12v8h-12zM128 26h12v8h-12zM152 26h12v8h-12zM176 26h12v8h-12zM200 26h12v8h-12z" fill="#676c77"/><path d="M8 40h204v2H8z" fill="#5fe3ff"/><path d="M212 44h12v150h-12z" fill="#5f646f"/><path d="M240 194v-10h40v10zM246 184v-8h28v8z" fill="#8d8f94"/><path d="M257 176l-7-10 10-32 10 32-7 10z" fill="#5fe3ff"/><path d="M260 134l10 32-7 10h-3z" fill="#2fa8c8"/>', 303, 34, 'M8 26h216v18H8zM212 44h12v150h-12zM238 130h44v64h-44z'],
  ['walls', '<path d="M20 60h192v122H20z" fill="#474c57"/><path d="M20 108h192v12H20z" fill="#2f7fd0"/><path d="M24 114h16l4-3h30l4 3h50l4-3h30l4 3h42" stroke="#9fe9ff" fill="none"/><path d="M20 172h192v10H20z" fill="#363a44"/>', 56, 150, 'M21 72h190v109H21z'],
  ['ceilings', '<path d="M8 44h204v16H8z" fill="#8a8f9a"/><path d="M20 60h192l-8 7H28z" fill="#a4a9b4"/><path d="M28 67h176v2H28z" fill="#5fe3ff"/><path d="M50 57h28v5H50zM102 57h28v5h-28zM154 57h28v5h-28z" fill="#fff3c4"/>', 90, 51, 'M9 45h202v25H9z'],
  ['floors', '<path d="M8 182h216v14H8z" fill="#9095a0"/><path d="M20 182h192v3H20z" fill="#c9ccd2"/><path d="M90 182h52v3H90z" fill="#f2c200"/><path d="M8 44h12v138H8z" fill="#5f646f"/>', 116, 190, 'M9 182h214v13H9z'],
  ['openings', '<path d="M28 182v-52q14-16 28 0v52z" fill="#15171c"/><path d="M28 182v-52q14-16 28 0v52" fill="none" stroke="#5fe3ff" stroke-width="2"/><path d="M160 152V96q14-18 28 0v56z" fill="#3b6f9a" stroke="#c9ccd2" stroke-width="3"/><path d="M174 84v68M160 122h28" stroke="#c9ccd2" stroke-width="2"/><circle cx="174" cy="108" r="7" fill="#e8832a"/><path d="M162 124h10v26h-10zM176 124h10v26h-10z" fill="#8038b8"/>', 174, 140, 'M157 82h34v73h-34zM26 120h32v61H26z'],
  ['signs', '<path d="M62 122h30v13H62z" fill="#15161a" stroke="#6b7280"/><path d="M66 126h15M66 130h20" stroke="#fff" stroke-width="2"/>', 77, 144, 'M60 119h34v18H60z'],
  ['pillars', '<path d="M138 67h12v115h-12z" fill="#b4b8c1"/><path d="M135 67h18v6h-18zM135 175h18v7h-18z" fill="#d6d9de"/><path d="M143 74h2v100h-2z" fill="#5fe3ff"/>', 144, 92, 'M134 68h20v113h-20z'],
  ['lights', '<path d="M198 88h5v66h-5z" fill="#fff3c4"/><path d="M194 84h13v4h-13zM194 154h13v4h-13z" fill="#22252c"/>', 200, 76, 'M193 82h15v78h-15z'],
  ['inside', '<path d="M98 182v-6h28v6zM102 176v-5h20v5z" fill="#d6d9de"/><circle cx="112" cy="154" r="13" fill="#e0905a"/><path d="M100 149h24M99 156h26" stroke="#b0603a" stroke-width="3"/><ellipse cx="112" cy="154" rx="22" ry="5" fill="none" stroke="#e8cf9a" stroke-width="2"/>', 112, 133, 'M89 124h46v57H89z'],
  ['plants', '<path d="M224 194h96v30h-96z" fill="#5d4128"/><path d="M224 194h96v5h-96z" fill="#4c9a3a"/><path d="M296 194v-44h6v44z" fill="#7a5530"/><path d="M282 116h34v36h-34zM288 106h22v10h-22z" fill="#4c9a3a"/><path d="M286 188h4v6h-4zM230 187h3v7h-3z" fill="#ee5f8a"/>', 299, 170, 'M280 104h38v90h-38z'],
];
export const OVER = ['outside', 'walls', 'ceilings', 'floors', 'plants', 'openings', 'signs', 'pillars', 'lights', 'inside'];     // (what is clicked first where two overlap: the last)

const $ = id => document.getElementById(id);

// plan(): the plan's settings; pick(key, value): set a detail; mode('off' | 'theme' | 'own'); lock(keys): their padlocks;
// own: pieces read from schematics { add(key), drop(id), blocks(key), resize(key, blocks): how long a 3D model is made, picture(piece): a picture's address, note(): what to say about the last one };
// padlock(open): the padlock's picture; openWin(id): open a window (ui.js)
export function initDetailMenu({ plan, pick, mode, lock, padlock, openWin, own }) {
  const panel = document.querySelector('.pnl[data-pnl="tiles"]');
  let at = 'walls', shownKey = null, fam = '', D = null, hidden = {}, hiddenOwn = {};
  // the plain controls, out of sight: each setting's field, by its key
  const tip = $('fineHint'), store = document.createElement('div'); store.hidden = true; store.id = 'detailForm';
  const field = Object.fromEntries(Object.keys(ITEMS).map(k => [k, $(k).closest('.fld,.chk')]));
  store.append(...panel.querySelectorAll('.sg'));
  const menu = document.createElement('div'); menu.className = 'dmenu';
  menu.innerHTML = '<div class="dset"><div class="dmode"></div><div class="duo"></div></div><div class="dpic"></div><div class="dlist"></div>';
  const [modeBox, duo, picBox, list] = ['.dmode', '.duo', '.dpic', '.dlist'].map(q => menu.querySelector(q));
  duo.append(field.detailAmount, field.detailLimit); duo.before(tip);
  panel.append(menu, store);
  const win = document.createElement('div');
  win.className = 'win dgal'; win.id = 'detailWin'; win.dataset.pnl = 'tiles'; win.hidden = true;
  win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', 'Choices for a detail');
  win.innerHTML = GALLERY_HEAD
    + `<div class="dgf" hidden><input type="search" placeholder="Find…" aria-label="Find a choice">${['', ...FAMILIES].map(f => `<button type="button" class="chip" data-fam="${f}">${f || 'All'}</button>`).join('')}</div>`
    + `<div class="wb"><div class="hero"><img class="ex" alt=""><div><h3></h3><b></b> <i class="suit" hidden>${SUITS}</i><p></p></div></div>`
    + '<div class="shots"></div><p class="hint" hidden>No choice by that name.</p><div class="dgs"></div></div>';
  document.body.append(win);
  const q = s => win.querySelector(s), body = q('.wb'), hero = q('.hero img'), heroName = q('.hero b'), heroSuit = q('.hero .suit'), shotBox = q('.shots'), slot = q('.dgs'), search = q('.dgf input');

  // what the plan has: with its theme's set the details that come from it are the set's
  const read = () => { const S = plan(); D = withDetails(S); hidden = formState(D).hidden; hiddenOwn = D === S ? hidden : formState(S).hidden; };
  const usable = k => { const h = matching(plan()) && OWN.includes(k) ? hiddenOwn : hidden; return !h[ITEMS[k].id]; };
  const plain = k => ITEMS[k].type === 'check' ? 'false' : PLAIN[k] || 'off';
  const value = k => ITEMS[k].type === 'check' ? String(!!D[k]) : String(D[k] ?? '');
  const on = k => !SIDE.has(k) && value(k) !== plain(k);
  const name = l => l.replace(FAMILY, '');
  const word = k => name((choicesOf(k, plan()).find(([v]) => v === value(k)) || ['', ''])[1]);
  const mains = p => p.keys.filter(usable), place = id => PLACES.find(p => p.id === id);
  const counts = p => { const ks = mains(p).filter(k => !SIDE.has(k)); return [ks.filter(on).length, ks.length]; };

  // your own pattern on 3 by 2 blocks, as a picture
  const drawn = new Map();
  const ownPicture = k => {
    const code = D[drawingKey(k)];
    if (!isDrawing(code) && D[k] !== 'own') return null;
    if (!drawn.has(code)) {
      const c = document.createElement('canvas'), px = drawingPixels(code); c.width = 48; c.height = 32;
      const g = c.getContext('2d');
      for (let y = 0; y < 32; y++) for (let x = 0; x < 48; x++) { g.fillStyle = '#' + (INKS[px[(x & 15) + 16 * (y & 15)]].color || 'a9adb0'); g.fillRect(x, y, 1, 1); }
      if (drawn.size > 60) drawn.clear();
      drawn.set(code, c.toDataURL());
    }
    return drawn.get(code);
  };
  const picture = (k, v) => { const mine = isOwn(v) && (plan().ownPieces || []).find(p => ownKeyOf(p) === v); if (mine) return own.picture(mine); const f = pictureOf(k, v); return f ? `img/details/${f}` : ownPicture(k); };
  const img = (k, v) => { const u = picture(k, v); return u ? `<img class="ex" src="${u}" alt="" loading="lazy" decoding="async">` : ''; };
  const lk = lockButton(plan, padlock);

  // ---- the panel
  function paintPanel() {
    const S = plan(), m = S.fineDetail !== 'tiles' ? 'off' : matching(S) ? 'theme' : 'own', more = tip.classList.contains('open');
    set(modeBox, `<div class="dhd"><span title="${esc(ITEMS.fineDetail.help)}">Fine detail</span><button type="button" class="info" data-f="info" aria-controls="fineHint" aria-expanded="${more}" aria-label="More about fine detail" title="More about fine detail">i</button>${lk(['fineDetail', 'detailSet'], 'Fine detail')}</div>`
      + `<div class="tabs dseg" role="group" aria-label="Fine detail">${[['off', 'Off', 'Full blocks only'], ['theme', 'Match theme', ITEMS.detailSet.help], ['own', 'By hand', 'Choose every detail yourself']].map(([v, l, t]) => `<button type="button" data-mode="${v}" data-f="mode-${v}" aria-pressed="${m === v}" title="${esc(t)}">${l}</button>`).join('')}</div>`);
    duo.hidden = m === 'off';
    const any = PLACES.some(p => mains(p).length);
    set(picBox, any ? `<svg viewBox="0 0 320 206" role="group" aria-label="Pick a part of the base"><path d="M0 0h320v206H0z" fill="#101a22"/><path d="M0 194h224v12H0z" fill="#5d4128"/>${ROOM.map(r => r[1]).join('')}${OVER.map(id => {
      const [, , x, y, line] = ROOM.find(r => r[0] === id), p = place(id), [n, of] = counts(p), none = !mains(p).length;
      return `<g class="zone${n ? '' : ' none'}${none ? ' unused' : ''}" tabindex="0" role="button" data-zone="${id}" data-f="zone-${id}" aria-pressed="${at === id}" aria-label="${p.name}: ${n} of ${of} on"><title>${p.name}: ${none ? 'nothing to choose with these settings' : `${n} of ${of} on`}</title><path class="hl" d="${line}"/><circle class="pin" cx="${x}" cy="${y}" r="7.5"/><text class="pt" x="${x}" y="${y + 3.2}">${n}</text></g>`;
    }).join('')}</svg>` : '');
    const p = place(at), [n, of] = counts(p), ks = mains(p);
    const note = m === 'off' ? `<p class="hint">Fine detail is off: the base is built in full blocks.${any ? ' The details here are cut from blocks, so they work without it.' : ''}</p>` : m === 'theme' ? '<p class="hint">These come from the theme. Change one and the rest stay as they are, chosen by hand.</p>' : '';
    set(list, note + (any ? `<div class="dphd"><b>${p.name}</b><small>${ks.length ? `${n} of ${of} on` : ''}</small></div>${ks.map(row).join('') || '<p class="hint">Nothing to choose here with these settings.</p>'}` : ''));
  }
  const row = k => {
    const i = ITEMS[k], check = i.type === 'check';
    return `<div class="dr${on(k) ? ' on' : ''}"><button type="button" class="rl" data-gal="${k}" data-f="gal-${k}" aria-current="${!win.hidden && shownKey === k}" title="${esc(i.help)}">${img(k, value(k)) || '<span class="ex"></span>'}<span class="nm">${esc(i.label)}<small>${esc(word(k))}</small></span></button>${lk([k], i.label)}`
      + (check ? `<button type="button" class="tg" data-tog="${k}" data-f="tog-${k}" role="switch" aria-checked="${!!D[k]}" aria-label="${esc(i.label)}"><span class="swt"></span></button>` : '<i aria-hidden="true">›</i>') + '</div>';
  };

  // ---- the gallery
  const shots = (k, box, keep = () => true) => {
    const st = formState(plan()), no = st.hideOptions[k] || [], mk = st.marks?.[k] || [];     // (the badge is in the name, so it is read out with it)
    set(box, markedFirst(choicesOf(k, plan()).filter(c => !no.includes(c[0])), mk).filter(keep).map(([v, l]) => `<button type="button" class="shot" data-pick="${k}" data-v="${esc(v)}" data-f="${k}-${esc(v)}">${img(k, v) || '<span class="no">Draw it yourself</span>'}<span>${esc(name(l))}${mk.includes(v) ? ` <i class="suit">${SUITS}</i>` : ''}</span></button>`).join(''));
    for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.v === value(k)));
  };
  const ownBox = Object.assign(document.createElement('div'), { className: 'sub2' });
  const subBox = {};
  function sub(k) {
    if (NATIVE.includes(ITEMS[k].type)) return field[k];
    const b = subBox[k] ||= Object.assign(document.createElement('div'), { className: 'sub2', innerHTML: '<h4></h4><div></div>' }), [h, c] = b.children;
    set(h, `<span>${esc(ITEMS[k].label)}</span>${lk([k], ITEMS[k].label)}`);
    if (k === 'centerpieceAt') { c.className = 'presets'; set(c, choicesOf(k, plan()).map(([v, l]) => `<button type="button" class="chip" data-pick="${k}" data-v="${v}" data-f="${k}-${v}" aria-pressed="${v === value(k)}">${esc(l)}</button>`).join('')); }
    else { c.className = 'shots'; shots(k, c); }
    return b;
  }
  const look = (k, v) => {                      // the large picture: the choice pointed at, or else the one chosen
    const u = picture(k, v) || picture(k, plain(k)); if (hero.getAttribute('src') !== u) hero.src = u;
    heroName.textContent = name((choicesOf(k, plan()).find(c => c[0] === v) || ['', ''])[1]); heroSuit.hidden = !isMarked(k, v, plan());
  };
  function paintGallery() {
    const k = shownKey, p = place(at), i = ITEMS[k], many = ['centerpiece', 'monument'].includes(k), w = search.value.trim().toLowerCase();
    q('.wh h2').textContent = p.name;
    win.querySelectorAll('[data-step]').forEach(b => { b.disabled = mains(p).length < 2; });
    q('.dgf').hidden = !many;
    win.querySelectorAll('[data-fam]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fam === fam)));
    set(q('.hero h3'), `<span>${esc(i.label)}</span>${lk([k], i.label)}`); q('.hero p').textContent = i.help || '';
    look(k, value(k));
    shots(k, shotBox, many ? ([, l]) => l.startsWith(fam) && l.toLowerCase().includes(w) : undefined);
    q('.wb>.hint').hidden = !!shotBox.children.length || many && fam === 'Your own' && !w;
    // your own pieces, read from schematics
    ownBox.hidden = !many;
    if (many) { const list = plan().ownPieces || []; set(ownBox, `<h4><span>Your own</span></h4><p class="hint">Build something in the game, LittleTiles or whole blocks, save it with WorldEdit or Schematica, and add the file here: it stands as large as you built it, in its own blocks, its south side to the front. Or add a 3D model (.obj with its .mtl, .stl or .vox), which is cut from dyed concrete. <a class="help" href="https://github.com/DruidicData/Base-Generator/blob/main/GUIDE.md#add-your-own-sculpture-or-3d-model" target="_blank" rel="noopener">How to add one</a></p><div class="presets"><button type="button" class="btn" data-own="add" data-f="own-add"${list.length < OWN_MOST ? '' : ' disabled'}>Add a file…</button><label class="own3d">3D models: <input type="number" min="1" max="24" value="${own.blocks(k)}" data-ownsize data-f="own-size" aria-label="Size of a 3D model, in blocks along its longest side"> blocks long</label>${list.map(p => `<button type="button" class="chip" data-own="${p.id}" data-f="own-${p.id}" title="Take ${esc(p.name)} out of this plan">${esc(p.name)} ×</button>`).join('')}</div>${own.note() ? `<p class="hint" role="status">${esc(own.note())}</p>` : ''}`); }
    // what goes with it: the grid of a pattern you draw, and its other settings
    const want = many ? [ownBox] : DRAWN.includes(k) && D[k] === 'own' ? [field[drawingKey(k)], document.querySelector(`.pad[data-drawing="${drawingKey(k)}"]`)] : [];
    for (const s of SUBS[k] || []) if (usable(s) && (on(k) || s === 'signText')) want.push(sub(s));
    if (want.length !== slot.children.length || want.some((e, n) => e !== slot.children[n])) {
      for (const e of [...slot.children]) if (!want.includes(e) && !e.classList.contains('sub2')) store.append(e);    // (a plain control goes back)
      slot.replaceChildren(...want);
    }
  }
  const fit = keepInside(win);
  function paint() {
    if (panel.hidden && win.hidden) return;
    read();
    if (!win.hidden && !usable(shownKey)) { const n = mains(place(at))[0]; if (n) shownKey = n; else win.hidden = true; }
    if (!win.hidden) { paintGallery(); fit(); }
    paintPanel();
  }
  function open(k) {
    const other = k !== shownKey;
    shownKey = k; at = PLACES.find(p => p.keys.includes(k)).id;
    if (other) { fam = ''; search.value = ''; }
    read(); paintGallery();
    if (win.hidden) openWin(win.id);
    if (other) body.scrollTop = 0;
    paint();
  }
  const zone = id => {
    at = id; read();
    const first = mains(place(id))[0];
    if (!win.hidden && first) open(first); else { if (!win.hidden) win.hidden = true; paint(); }
  };

  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && !win.contains(e.target)) return;
    const t = e.target.closest('[data-mode],[data-zone],[data-gal],[data-tog],[data-pick],[data-fam],[data-step],[data-own],.info,.lk'); if (!t || t.closest('.fld')) return;
    const d = t.dataset;
    if (t.matches('.lk')) lock(d.lock ? [d.lock] : d.keys.split(' '));
    else if (t.matches('.info')) tip.classList.toggle('open');
    else if (d.own) d.own === 'add' ? own.add(shownKey) : own.drop(d.own);
    else if (d.mode) mode(d.mode);
    else if (d.zone) zone(d.zone);
    else if (d.gal) open(d.gal);
    else if (d.tog) pick(d.tog, !D[d.tog]);
    else if ('fam' in d) fam = d.fam;
    else if (d.step) { const ks = mains(place(at)); open(ks[(ks.indexOf(shownKey) + +d.step + ks.length) % ks.length]); }
    else if (d.pick) {
      pick(d.pick, ITEMS[d.pick].type === 'check' ? d.v === 'true' : d.v);
      if (d.v === 'own' && DRAWN.includes(d.pick)) slot.firstElementChild?.scrollIntoView({ block: 'nearest' }), slot.children[1]?.scrollIntoView({ block: 'nearest' });
    }
    paint();
  });
  zoneKeys(menu, z => zone(z.dataset.zone));
  ownBox.addEventListener('change', e => { if ('ownsize' in e.target.dataset) own.resize(shownKey, e.target.value); });
  search.addEventListener('input', paint);
  win.addEventListener('mouseover', e => { const t = e.target.closest('.shot'); t ? look(t.dataset.pick, t.dataset.v) : look(shownKey, value(shownKey)); });
  win.addEventListener('mouseleave', () => look(shownKey, value(shownKey)));
  // closed with its button or Escape (ui.js): the row is no longer marked
  new MutationObserver(() => { if (win.hidden && !panel.hidden) paint(); }).observe(win, { attributes: true, attributeFilter: ['hidden'] });

  const keyOf = el => Object.keys(field).find(k => field[k] === el);
  return {
    paint,
    panel: () => 'tiles',
    // show a part's details (from the Details tab)
    zone,
    // the panel shown changed: the gallery goes with this one
    shown() { if (panel.hidden) win.hidden = true; else paint(); },
    // for the setting finder: a setting's field here, whether it can be set now, the words to find it by, and showing it
    has: el => !!keyOf(el),
    usable(el) { read(); const k = keyOf(el); return HEAD.slice(0, 2).includes(k) || usable(k) && (k === mainOf(k) || !mainOf(k) || usable(mainOf(k))); },
    words: el => (ITEMS[keyOf(el)].options || []).map(o => o[1]).join(' '),
    where: el => { const m = mainOf(keyOf(el)); return m ? `Fine detail › ${PLACES.find(p => p.keys.includes(m)).name}` : 'Fine detail'; },
    open(el) { const k = keyOf(el), m = mainOf(k); if (!m) return HEAD.slice(0, 2).includes(k) ? modeBox : el; open(m); return m === k ? q('.hero') : NATIVE.includes(ITEMS[k].type) ? el : subBox[k]; },
  };
}
