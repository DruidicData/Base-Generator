// The Details and Plan panels as pictures: Details has a building to pick a part from, Plan the layout as a picture, and each a short
// list for the part picked. A window (the gallery) shows every choice of a setting as a picture. The settings themselves are the plain
// controls settings.js describes: they stay in the page, out of sight, and app.js sets them; sliders are moved into the lists.
// The pictures are docs/img/choices, made with tools/detail-pictures/choices.html.
import { PANELS, WINDOWS, formState } from './settings.js';
import { STYLES } from './layout.js';
import { esc, fill, lockButton, GALLERY_HEAD, keepInside, zoneKeys } from './menukit.js';

const GROUPS = [...PANELS.filter(p => p.key === 'plan' || p.key === 'details').flatMap(p => p.groups), { ...WINDOWS.castleWin, id: 'castleF' }];
export const ITEMS = Object.fromEntries(GROUPS.flatMap(g => g.items).filter(i => i.key).map(i => [i.key, i]));
// the elements app.js hides when a setting has no use: its own, and those it stands in
const HOLDERS = Object.fromEntries(GROUPS.flatMap(g => g.items.filter(i => i.key).map(i => [i.key, [g.id, i.in, i.id].filter(Boolean)])));

const part = (id, name, keys, more = {}) => ({ id, name, keys: keys.split(' '), ...more });
// Details: the parts of the building in the picture. tiles: the part of the Tiles panel that goes with it, and what is there
export const DETAILS = [
  part('floors', 'Floors', 'floorStyle corridorEdges', { tiles: ['floors', 'Medallions, borders, floor lines'] }),
  part('walls', 'Inside walls', 'bands roomWindows bevel', { tiles: ['walls', 'Wall panels, patterns, wear'] }),
  part('ceilings', 'Ceilings', 'chamfer trim corbelCeilings', { tiles: ['ceilings', 'Ribs, vaults, ceiling lights'] }),
  part('windows', 'Windows', 'windows courtWindows', { tiles: ['openings', 'Frames, stained glass, arches'] }),
  part('roof', 'Roof', 'pyramidRoof roofCombs raisedRoofs roofChimneys roofSlope parapet crenels machicolations bartizans', { tiles: ['outside', 'Roof vents, monuments, giga structures'] }),
  part('outer', 'Outer walls, doors', 'grandEntrance talus taludTablero wallPiers', { tiles: ['outside', 'Patterns, carved bands'] }),
  part('yards', 'Courtyards', 'courtyard yards walkways', { tiles: ['plants', 'Flowers, moss, benches'] }),
  part('grounds', 'Grounds', 'obelisks yardPieces surround perimeterWall districtCauseway water', { tiles: ['outside', 'Monuments, giga structures, tunnels'] }),
];
// Plan: the parts of its list. on: the styles that show it (a setting may be in two parts that never show together)
export const PLAN = [
  part('rooms', 'Rooms', 'roomShape center oddRooms roundCrossings roundRoof hangTurrets'),
  part('castle', 'Castle', 'castlePlan castleTowers towerRoof flankTowers portcullis barbican moat', { on: ['castle'] }),
  part('pyrOut', 'Pyramid: outside', 'pyramidPlan pyramidTop pyramidFaces faceBands cornerRidges capstoneBlock pyramidStairs pyramidEntrance roofComb decay terraceDepth', { on: ['pyramid', 'necropolis'] }),
  part('pyrIn', 'Pyramid: inside', 'pyramidRooms pyramidGallery hiddenChamber lightSlot pyramidShafts relievingChambers tombDetails sarcophagus serdab', { on: ['pyramid', 'necropolis'] }),
  part('tomb', 'Tomb', 'tombEntrance tombDescent tombAxis tombWell cryptHalls tombDetails sarcophagus serdab tombLevels', { on: ['tomb'] }),
  part('necro', 'Necropolis', 'enclosure avenue causeway sacredLake mastabas necroPlace necroDecor necroSats', { on: ['necropolis'] }),
  part('factory', 'Factory', 'factoryPlan frameSpacing machineRows galleries hallWalks hallPits floorMarks controlRoom loadingDock railSiding', { on: ['factory'] }),
  part('hall', 'Factory: hall and outside', 'hallRoof hallTrusses hallPiers chimneys hallCrane conveyorBridge', { on: ['factory'] }),
  part('pav', 'Pavilions', 'skybridge floatBridges hall'),
  part('paths', 'Paths and doors', 'corridor door entrances'),
];
const PARTS = { details: DETAILS, plan: PLAN };
// always in view: the layout and its size, the slopes switch, and the seed (which keeps its own group)
export const HEAD = ['style', 'width', 'length', 'rooms', 'shapes', 'seed'];
// the settings that go with another, shown under its choices
export const SUBS = { walkways: ['catwalkLook'], hallWalks: ['catwalkLook'], chimneys: ['chimneyLook'], floorStyle: ['padSize'], perimeterWall: ['panelledWall', 'bentApproach'], capstoneBlock: ['capstoneSize'], moat: ['moatWater', 'drawbridge'] };
// the layouts, in the gallery's order
export const LAYOUTS = [['One building', 'cross ring spine grid pavilion factory tower'], ['Tombs and pyramids', 'pyramid tomb necropolis'], ['Many buildings', 'castle village town suburb city warehouse industrial campus']].map(([name, keys]) => [name, keys.split(' ')]);
// where a new layout's own settings are
const FIRST = { castle: 'castle', pyramid: 'pyrOut', tomb: 'tomb', necropolis: 'necro', pavilion: 'pav', factory: 'factory' };
// choices that add nothing: they don't count as on
export const NONE = { catwalkLook: ['own'], controlRoom: ['plain'], roofChimneys: ['0'], crenels: ['auto', 'plain'], courtyard: ['open'], corridorEdges: ['none'], windows: ['none'], floorStyle: ['plain'] };

export const isNative = k => !['check', 'select'].includes(ITEMS[k].type);        // (shown as its own control, not as pictures)
export const choicesOf = k => k === 'style' ? Object.entries(STYLES).map(([v, s]) => [v, s.label]) : ITEMS[k].type === 'check' ? [['false', 'Off'], ['true', 'On']] : ITEMS[k].options;
// the picture of a choice, a file in docs/img/choices; none for "Picked from the seed"
export const pictureOf = (k, v) => v === 'random' ? null : `${k}-${v}.webp`;
// (one that goes with either of two: the one this plan has)
export const mainOf = (k, can = () => true) => Object.keys(SUBS).find(m => SUBS[m].includes(k) && can(m)) || Object.keys(SUBS).find(m => SUBS[m].includes(k)) || k;
export const usable = (S, k, hidden = formState(S).hidden) => !HOLDERS[k].some(id => hidden[id]);
// the parts a plan has, with something to set in them
export function partsOf(S, tab, hidden = formState(S).hidden) {
  return PARTS[tab].filter(p => (!p.on || p.on.includes(S.style)) && (tab === 'details' || p.keys.some(k => usable(S, k, hidden))));
}
// "Name (what it is)" as its two halves
export const halves = l => { const m = /^(.*?) \((.*)\)$/.exec(l) || /^(.*?): (.*)$/.exec(l); return m ? [m[1], m[2]] : [l, '']; };
export const label = k => k === 'style' ? 'Layout' : halves(ITEMS[k].label)[0];

// the picture: a building with one room cut open, a courtyard, and the ground round it. Each part: its shapes, where its number goes, and its outline.
export const BUILDING = [
  ['grounds', '<path d="M0 182h70v24H0zM250 182h70v24h-70z" fill="#4c7a3a"/><path d="M262 184h32v7h-32z" fill="#2f7fd0"/><path d="M260 182h36v3h-36z" fill="#b4b8c1"/><path d="M302 146h16v36h-16z" fill="#676c77"/><path d="M301 140h5v6h-5zM308 140h5v6h-5zM315 140h5v6h-5z" fill="#8a8f9a"/><path d="M270 182v-6h12v6zM272 176l2-40 2-6 2 6 2 40z" fill="#c9b27c"/><path d="M274 136l2-7 2 7z" fill="#ffe27a"/>', 290, 122, 'M252 114h67v82h-67z'],
  ['yards', '<path d="M190 78h54v104h-54z" fill="#1d3a46"/><path d="M190 182h54v14h-54z" fill="#4c7a3a"/><path d="M188 72h58v6h-58z" fill="#9fd4ea"/><path d="M205 72v6M222 72v6" stroke="#5a7f91"/><path d="M214 182v-30h5v30z" fill="#7a5530"/><path d="M202 124h30v30h-30zM208 115h18v9h-18z" fill="#4c9a3a"/><path d="M196 182v-7h10v7zM230 182v-7h10v7z" fill="#5fae48"/><path d="M244 72h8v124h-8z" fill="#5f646f"/>', 217, 98, 'M191 71h52v124h-52z'],
  ['outer', '<path d="M20 86h56v96H20z" fill="#7b808b"/><path d="M12 182l8-10h56v10z" fill="#5f646f"/><path d="M38 182v-34h20v34z" fill="#15171c"/><path d="M28 182v-48h9v48zM59 182v-48h9v48z" fill="#b4b8c1"/><path d="M28 134h40v6H28z" fill="#d6d9de"/><path d="M31 144h3v5h-3zM62 144h3v5h-3z" fill="#ffe27a"/>', 48, 160, 'M12 128h63v54H12z'],
  ['windows', '<path d="M28 98h9v24h-9zM44 98h9v24h-9zM60 98h9v24h-9z" fill="#7fd0ee" stroke="#33373f" stroke-width="2"/>', 48, 110, 'M22 92h53v34H22z'],
  ['walls', '<path d="M76 74h112v108H76z" fill="#474c57"/><path d="M76 160h112v6H76zM76 92h112v5H76z" fill="#2f7fd0"/><path d="M112 112h40v28h-40z" fill="#7fb7cc" stroke="#22252c" stroke-width="3"/><path d="M132 112v28" stroke="#22252c" stroke-width="2"/>', 90, 126, 'M78 90h109v82H78z'],
  ['ceilings', '<path d="M76 66h112v8H76z" fill="#8a8f9a"/><path d="M76 74h112l-12 12H88z" fill="#a4a9b4"/><path d="M88 86h88v3H88z" fill="#5fe3ff"/>', 132, 79, 'M77 68h110v20H77z'],
  ['floors', '<path d="M76 182h112v14H76z" fill="#9095a0"/><path d="M76 173h112v9H76z" fill="#c9ccd2"/><path d="M84 173h12v9H84zM108 173h12v9h-12zM132 173h12v9h-12zM156 173h12v9h-12z" fill="#b83a3a"/>', 132, 188, 'M77 172h110v23H77z'],
  ['roof', '<path d="M12 78h64v8H12z" fill="#676c77"/><path d="M12 70h9v8h-9zM28 70h9v8h-9zM44 70h9v8h-9zM60 70h9v8h-9z" fill="#8a8f9a"/><path d="M76 58h112v8H76z" fill="#676c77"/><path d="M94 58l38-40 38 40z" fill="#b06a3c"/><path d="M132 18l38 40h-38z" fill="#8f5430"/><path d="M129 12h6v7h-6z" fill="#ffe27a"/>', 132, 42, 'M10 66V56h66l56-46 56 46v10H77v20H10z'],
];
export const OVER = ['roof', 'grounds', 'yards', 'outer', 'windows', 'walls', 'ceilings', 'floors'];
const $ = id => document.getElementById(id);

// plan(): the plan's settings; pick(key, value): set one; lock(keys): their padlocks; padlock(open): the padlock's picture;
// openWin(id): open a window (ui.js); tiles(part): show a part of the Tiles panel
export function initChoiceMenu({ plan, pick, lock, padlock, openWin, tiles }) {
  const at = { details: 'floors', plan: 'rooms' }, ui = {}, field = {}, tips = {};
  let shownKey = null, S = null, hidden = {};
  for (const k of Object.keys(ITEMS)) field[k] = $(ITEMS[k].type === 'custom' && ITEMS[k].id || k).closest('.fld,.chk,.row');
  for (const tab of ['details', 'plan']) {
    const panel = document.querySelector(`.pnl[data-pnl="${tab}"]`), store = document.createElement('div'), menu = document.createElement('div');
    store.hidden = true; menu.className = 'dmenu';
    menu.innerHTML = tab === 'details' ? '<div class="chead"></div><div class="dpic"></div>' : '<div class="chead"></div><div class="csize"></div><div class="cparts"></div>';
    menu.insertAdjacentHTML('beforeend', '<div class="dlist"><div class="dphd"></div><div></div><div class="cslot"></div><div></div></div>');
    const seed = tab === 'plan' && field.seed.closest('.sg');
    store.append(...[...panel.querySelectorAll('.sg')].filter(s => s !== seed));
    if (seed) { store.append(...document.querySelectorAll('#castleWin .wb>*')); store.querySelector('[data-win="castleWin"]').remove(); panel.append(menu, seed, store); }
    else panel.append(menu, store);
    // each setting's longer explanation
    for (const t of store.querySelectorAll('.hint[data-for]')) { tips[t.dataset.for] = t; t.id ||= `hint-${t.dataset.for}`; }
    const [title, rows, slot, more] = menu.querySelector('.dlist').children;
    ui[tab] = { panel, menu, store, title, rows, slot, more, head: menu.children[0], second: menu.children[1], parts: menu.querySelector('.cparts') };
  }
  Object.assign(tips, { oddRooms: $('oddHint'), moat: $('moatHint') });
  ui.plan.second.append(field.width, field.length, field.rooms);
  const win = document.createElement('div');
  win.className = 'win dgal'; win.id = 'choiceWin'; win.dataset.pnl = 'plan'; win.hidden = true;
  win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', 'Choices for a setting');
  win.innerHTML = GALLERY_HEAD + '<div class="wb"><div class="hero"><img class="ex" alt=""><div><h3></h3><b></b><small></small><p></p></div></div><div class="cmain"></div><div class="dgs"></div></div>';
  document.body.append(win);
  const q = s => win.querySelector(s), body = q('.wb'), hero = q('.hero img'), fit = keepInside(win), lk = lockButton(plan, padlock);

  const read = () => { S = plan(); hidden = formState(S).hidden; };
  const can = k => usable(S, k, hidden);
  const value = k => ITEMS[k].type === 'check' ? String(!!S[k]) : String(S[k] ?? '');
  const on = k => ITEMS[k].type === 'check' ? !!S[k] : !(NONE[k] || ['off', 'random']).includes(value(k));
  const offered = k => { const no = formState(S).hideOptions[k] || []; return choicesOf(k).filter(([v]) => !no.includes(v)); };
  const words = (k, v = value(k)) => halves((choicesOf(k).find(c => c[0] === v) || ['', ''])[1]);
  const homeTab = k => k === 'style' || PLAN.some(p => p.keys.includes(k)) ? 'plan' : 'details';
  // the part a setting is in, for this plan
  const home = k => partsOf(S, homeTab(k), hidden).find(p => p.keys.includes(k)) || PARTS[homeTab(k)].find(p => p.keys.includes(k));
  const current = tab => { const ps = partsOf(S, tab, hidden), p = ps.find(p => p.id === at[tab]) || ps[0]; at[tab] = p.id; return p; };
  const pictured = p => p.keys.filter(k => can(k) && !isNative(k));
  const img = (k, v) => { const f = pictureOf(k, v); return f ? `<img class="ex" src="img/choices/${f}" alt="" loading="lazy" decoding="async">` : ''; };
  const toggle = k => `<button type="button" class="tg" data-tog="${k}" data-f="tog-${k}" role="switch" aria-checked="${!!S[k]}" aria-label="${esc(label(k))}"><span class="swt"></span></button>`;

  // ---- the panels
  const row = k => `<div class="dr${on(k) ? ' on' : ''}"><button type="button" class="rl" data-gal="${k}" data-f="gal-${k}" aria-current="${!win.hidden && shownKey === k}" title="${esc(ITEMS[k].help)}">${img(k, value(k)) || '<span class="ex seed" aria-hidden="true">?</span>'}<span class="nm">${esc(label(k))}<small>${esc(words(k)[0])}</small></span></button>${lk([k], label(k))}`
    + (ITEMS[k].type === 'check' ? toggle(k) : '<i aria-hidden="true">›</i>') + '</div>'
    + (k === 'oddRooms' && S.oddRooms ? `<p class="hint">${tips.oddRooms.innerHTML}</p>` : '');
  function paintList(tab) {
    const u = ui[tab], p = current(tab), ks = pictured(p);
    fill(u.title, `<b>${p.name}</b><small>${tab === 'details' && ks.length ? `${ks.filter(on).length} of ${ks.length} on` : ''}</small>`);
    fill(u.rows, ks.map(row).join('') || (p.keys.some(can) ? '' : '<p class="hint">Nothing to choose here with this plan.</p>'));
    const want = p.keys.filter(k => can(k) && isNative(k)).flatMap(k => tips[k] ? [field[k], tips[k]] : [field[k]]);
    if (want.length !== u.slot.children.length || want.some((e, n) => e !== u.slot.children[n])) {
      u.store.append(...[...u.slot.children].filter(e => !want.includes(e)));                 // (a slider not used here goes back)
      u.slot.replaceChildren(...want);
    }
    fill(u.more, p.tiles ? `<button type="button" class="calso" data-tiles="${p.tiles[0]}" data-f="tiles"><span>More in Tiles<small>${p.tiles[1]}</small></span><i aria-hidden="true">›</i></button>` : '');
  }
  function paintDetails() {
    const u = ui.details;
    fill(u.head, `<div class="dr${S.shapes ? ' on' : ''}"><span class="nm">Use ArchitectureCraft slopes<small>Sloped roof edges, ceilings and corners</small></span><button type="button" class="info" data-tip="shapes" data-f="tip-shapes" aria-controls="${tips.shapes.id}" aria-expanded="${tips.shapes.classList.contains('open')}" aria-label="More about slopes" title="More about slopes">i</button>${lk(['shapes'], 'Use ArchitectureCraft slopes')}${toggle('shapes')}</div>`);
    if (tips.shapes.previousElementSibling !== u.head) u.head.after(tips.shapes);
    const sel = current('details').id;
    fill(u.second, `<svg viewBox="0 0 320 206" role="group" aria-label="Pick a part of the building"><path d="M0 0h320v206H0z" fill="#101a22"/><path d="M0 182h320v24H0z" fill="#5d4128"/>${BUILDING.map(b => b[1]).join('')}${OVER.map(id => {
      const [, , x, y, line] = BUILDING.find(b => b[0] === id), p = DETAILS.find(p => p.id === id), ks = pictured(p), n = ks.filter(on).length;
      return `<g class="zone${n ? '' : ' none'}${ks.length ? '' : ' unused'}" tabindex="0" role="button" data-zone="${id}" data-f="zone-${id}" aria-pressed="${sel === id}" aria-label="${p.name}: ${n} of ${ks.length} on"><title>${p.name}: ${ks.length ? `${n} of ${ks.length} on` : 'nothing to choose with this plan'}</title><path class="hl" d="${line}"/><circle class="pin" cx="${x}" cy="${y}" r="7.5"/><text class="pt" x="${x}" y="${y + 3.2}">${n}</text></g>`;
    }).join('')}</svg>`);
    paintList('details');
  }
  function paintPlan() {
    const u = ui.plan, [name, about] = words('style'), ps = partsOf(S, 'plan', hidden), sel = current('plan').id;
    fill(u.head, `<div class="cstyle"><button type="button" data-gal="style" data-f="gal-style" aria-current="${!win.hidden && shownKey === 'style'}" title="Choose another layout">${img('style', S.style)}<span class="nm"><b>${esc(name)}</b><small>${esc(about)}</small></span><span class="chg">Change</span></button>${lk(['style'], 'Layout')}</div>`);
    fill(u.parts, ps.length > 1 ? ps.map(p => `<button type="button" class="chip" data-zone="${p.id}" data-f="zone-${p.id}" aria-pressed="${p.id === sel}">${p.name}</button>`).join('') : '');
    paintList('plan');
  }

  // ---- the gallery
  const card = (k, [v, l]) => { const [a, b] = halves(l); return `<button type="button" class="shot" data-pick="${k}" data-v="${esc(v)}" data-f="${k}-${esc(v)}">${img(k, v) || '<span class="no">Each seed picks one</span>'}<span>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</span></button>`; };
  const look = (k, v) => {                      // the large picture: the choice pointed at, or else the one chosen
    const f = pictureOf(k, v) || pictureOf(k, choicesOf(k).find(c => pictureOf(k, c[0]))[0]), u = `img/choices/${f}`, [a, b] = words(k, v);
    if (hero.getAttribute('src') !== u) hero.src = u;
    q('.hero b').textContent = a; q('.hero small').textContent = b;
  };
  function paintGallery() {
    const k = shownKey, layout = k === 'style';
    win.dataset.pnl = homeTab(k);
    q('.wh h2').textContent = layout ? 'Plan' : home(k).name;
    win.querySelectorAll('[data-step]').forEach(b => { b.hidden = layout; b.disabled = layout || pictured(home(k)).length < 2; });
    fill(q('.hero h3'), `<span>${esc(label(k))}</span>${lk([k], label(k))}`);
    const tip = tips[k] && !tips[k].hidden && tips[k].innerHTML, help = esc(ITEMS[k].help);
    fill(q('.hero p'), [help, tip].filter(Boolean).join('<br><br>'));
    look(k, value(k));
    const cards = offered(k);
    fill(q('.cmain'), layout ? LAYOUTS.map(([h, vs]) => `<h4>${h}</h4><div class="shots">${vs.map(v => card(k, cards.find(c => c[0] === v))).join('')}</div>`).join('') : `<div class="shots">${cards.map(c => card(k, c)).join('')}</div>`);
    fill(q('.dgs'), (SUBS[k] || []).filter(can).map(s => `<div class="sub2" data-sub="${s}"><h4><span>${esc(label(s))}</span>${lk([s], label(s))}</h4><div class="shots">${offered(s).map(c => card(s, c)).join('')}</div></div>`).join(''));
    for (const b of win.querySelectorAll('.shot')) b.setAttribute('aria-pressed', String(b.dataset.v === value(b.dataset.pick)));
  }
  function paint() {
    const panelsShut = ui.details.panel.hidden && ui.plan.panel.hidden;
    if (panelsShut && win.hidden) return;
    read();
    if (!win.hidden && shownKey !== 'style' && (!can(shownKey) || !partsOf(S, homeTab(shownKey), hidden).includes(home(shownKey)))) {      // (what it showed is not in this plan)
      const next = pictured(current(homeTab(shownKey)))[0]; if (next) shownKey = next; else win.hidden = true;
    }
    if (!win.hidden) { paintGallery(); fit(); }
    if (!ui.details.panel.hidden) paintDetails();
    if (!ui.plan.panel.hidden) paintPlan();
  }
  function open(k) {
    const other = k !== shownKey;
    shownKey = k; read();
    if (k !== 'style') at[homeTab(k)] = home(k).id;
    paintGallery();
    if (win.hidden) openWin(win.id);
    if (other) body.scrollTop = 0;
    paint();
  }
  function zone(tab, id) {
    at[tab] = id; read();
    const first = pictured(PARTS[tab].find(p => p.id === id))[0];
    if (!win.hidden && first) open(first); else { win.hidden = true; paint(); }
  }

  document.addEventListener('click', e => {
    const tab = ['details', 'plan'].find(t => ui[t].menu.contains(e.target));
    if (!tab && !win.contains(e.target)) return;
    const t = e.target.closest('[data-zone],[data-gal],[data-tog],[data-pick],[data-step],[data-tiles],[data-tip],.lk'); if (!t || t.closest('.fld')) return;
    const d = t.dataset;
    if (t.matches('.lk')) lock([d.lock]);
    else if (d.tip) tips[d.tip].classList.toggle('open');
    else if (d.zone) zone(tab, d.zone);
    else if (d.gal) open(d.gal);
    else if (d.tog) pick(d.tog, !S[d.tog]);
    else if (d.tiles) { tiles(d.tiles); return; }
    else if (d.step) { const ks = pictured(home(shownKey)); open(ks[(ks.indexOf(shownKey) + +d.step + ks.length) % ks.length]); }
    else if (d.pick) { if (d.pick === 'style' && d.v !== S.style) at.plan = FIRST[d.v] || 'rooms'; pick(d.pick, ITEMS[d.pick].type === 'check' ? d.v === 'true' : d.v); }
    paint();
  });
  for (const tab of ['details', 'plan']) zoneKeys(ui[tab].menu, z => zone(tab, z.dataset.zone));
  win.addEventListener('mouseover', e => { const t = e.target.closest('.shot'); t ? look(t.dataset.pick, t.dataset.v) : look(shownKey, value(shownKey)); });
  win.addEventListener('mouseleave', () => look(shownKey, value(shownKey)));
  // closed with its button or Escape (ui.js): the row is no longer marked
  new MutationObserver(() => { if (win.hidden) paint(); }).observe(win, { attributes: true, attributeFilter: ['hidden'] });

  const keyOf = el => Object.keys(field).find(k => field[k] === el && k !== 'seed');
  return {
    paint,
    // the panel shown changed: the gallery goes with the one it belongs to
    shown() { if (!win.hidden && ui[homeTab(shownKey)].panel.hidden) win.hidden = true; paint(); },
    // for the setting finder: a setting's panel, whether it can be set now, the words to find it by, where it is, and showing it
    has: el => !!keyOf(el),
    panel: el => { const k = keyOf(el); return k === 'shapes' ? 'details' : HEAD.includes(k) ? 'plan' : homeTab(mainOf(k, can)); },
    usable(el) { read(); const k = keyOf(el); return HEAD.includes(k) || can(k) && can(mainOf(k, can)) && partsOf(S, homeTab(mainOf(k, can)), hidden).includes(home(mainOf(k, can))); },
    words: el => { const k = keyOf(el); return isNative(k) ? '' : (k === 'style' ? 'Layout ' : '') + choicesOf(k).map(c => c[1]).join(' '); },
    where(el) { read(); const k = keyOf(el), tab = this.panel(el); return `${tab === 'plan' ? 'Plan' : 'Details'}${HEAD.includes(k) ? '' : ` › ${home(mainOf(k, can)).name}`}`; },
    open(el) {
      read(); const k = keyOf(el), m = mainOf(k, can);
      if (k === 'style') { open(k); return q('.hero'); }
      if (k === 'shapes') return ui.details.head;
      if (HEAD.includes(k)) return el;
      if (isNative(k)) { zone(homeTab(k), home(k).id); return el; }
      open(m);
      return m === k ? q('.hero') : q(`[data-sub="${k}"]`);
    },
  };
}
