import { STYLES, oddSize } from './layout.js';
import { floorPlan as planOf, floorLays } from './plans.js';
import { stairTowersOn } from './stairtowers.js';
import { chunkSpan, isSeamWarning } from './check.js';
import { build, computeLight, lightStats, fixDarkSpots, ROLES, GRADIENT_PARTS, GRADIENT_DIRS } from './build.js';
import { FILTERS, labHex, dist, tileContrast, sameBlock, SCHEMES, setOtherGroup, setProgress, progress, canMake } from './colour.js';
import { drawLayer, drawIso, loadAtlas, useTextures, atlasInfo } from './render.js';
import { buildMesh, createFreeView } from './free.js';
import { machineList, placeGhosts, withGhosts } from './ghosts.js';
import { turnModel, turnPoint, turnedSize } from './turn.js';
import { schematicNBT, setblockCommands } from './schematic.js';
import { shareCode, readShare } from './codec.js';
import { presets as themePresets, DEFAULT, adoptSettings, presetTier as tierOfPreset, forLink } from './themes.js';
import { openedLink, stillKept } from './keepown.js';
import { catalogFrom, blockInfo, ownInk, blockKey, roomKey, makeFloors as floorsOf, buildGradients as gradientsOf, compute as computeBuild, lightUp as lightUpBuild, randomBase, ACCENT_SEQ } from './pipeline.js';
import { initShell, openWin, setBadge, showPanel, showRoom } from './ui.js';
import { THEME_STRIP, roleShown as shownFor, unsetText, partGroups, useTheme, setPart, adaptTheme, aboveTier as aboveOf, gradientShown, finderFilters, blockTags, pickList, materials, acId, howTo, sawTier as sawOf, needTier as needOf } from './parts.js';
import { recolorRooms, resetRooms } from './rooms.js';
import { initRooms, renderRooms, roomsShown, roomFocus, pickRoom, roomNames } from './roomstab.js';
import { gradientLine, openGradient as openGradientOf, resolveGradient as resolveGradientOf, setGradientStop, removeGradientStop, addGradientMiddle, pinGradientStep, setGradientSteps, applyGradient, removeGradient, gradientPreview, FAMILY, openPalette as openPaletteOf, setPaletteHex, resolvePalette as resolvePaletteOf, paletteRows, palettePreview, paletteFromBlock, pinPalettePart, togglePalettePart, togglePaletteGradient, setPaletteScheme, setPaletteContrast, shufflePalette, applyPalette, paletteApplyLabel } from './gradients.js';
import { resultNotes, lightLevels, roomsOf } from './results.js';
import { initDetailMenu } from './detailmenu.js';
import { addPiece, dropPiece, ownKeyOf, ownOptions, OWN_CHOICES, isOwn, piecePicture } from './ownpieces.js';
import { MODEL_FILES, MODEL_LONGEST } from './readmodel.js';
import { readOwn, readNote } from './readschematic.js';
import { initChoiceMenu } from './choicemenu.js';
import { SET_KEYS, matching, themeDetails, ownDetails } from './themesets.js';
import { INKS, DRAWN, drawingKey, drawingPixels, drawingText, isDrawing } from './drawing.js';
import { formState, oddHintText, LIGHT_SWITCHES, NUMS, SELS, CHKS, TEXTS, LOCKABLE, setSetting, toggleLocks as lockToggle } from './settings.js';

const $ = id => document.getElementById(id);
const STORE = 'gtnh-planner-v1';

// ---------------------------------------------------------------- catalogue
let CAT = null, BYKEY = new Map();
const key = blockKey;
async function loadCatalog() {
  CAT = catalogFrom(await (await fetch('blocks.json')).json());
  BYKEY = CAT.byKey;
}
// the multiblocks for the machine outlines, loaded the first time they are turned on
let MACHINES = null;
async function loadMachines() {
  if (MACHINES) return;
  try { MACHINES = machineList(await (await fetch('multiblocks.json')).json()); } catch (e) { console.error(e); MACHINES = []; }
}
// full block info for a {id, meta, glow} reference
const info = r => blockInfo(CAT, r);
// the themes (themes.js), with blocks the catalogue names by label
const presets = () => themePresets(CAT);

// ---------------------------------------------------------------- progression tiers
// S.progress: the tier the player has reached (a name from blocks.json "tiers"), or null for every block.
// Blocks of later tiers stay in the lists, greyed out, so the player can still choose them.
const progIdx = () => S.progress ? CAT.tiers.indexOf(S.progress) : -1;
const tierName = i => CAT.tiers[i] || '?';
// ArchitectureCraft shapes and glowing blocks are cut on the Architect's Sawbench, so they need its tier too
const sawTier = () => sawOf(CAT);
// the tier a material row needs: its block's, and the Sawbench's for a shape or a glowing block
const needTier = p => needOf(CAT, p);
// the latest tier among a theme's blocks (themes.js)
const presetTier = name => tierOfPreset(CAT, name);
// the blocks of the current choice the player can't make yet (parts.js)
const aboveTier = () => aboveOf(S, CAT);
// Adapt to my tier (themes.js), on the current settings

// ---------------------------------------------------------------- presets
let S = DEFAULT();
let LAY = null, LAYS = [], MODEL = null, STATS = null;
const view = { tab: '3d', rot: 0, cut: 99, scale: 0, level: 1, light: false, freeLight: localStorage.getItem('gtnh-freelight') === '1', labels: true, seams: false, tex: localStorage.getItem('gtnh-tex') !== '0', chunks: localStorage.getItem('gtnh-chunks') === '1', ghosts: localStorage.getItem('gtnh-ghosts') === '1',
  focus: null };   // focus: the room whose size is being typed, { f, name } (outlined in the plan view); building:
                   // true for a district building's size (all its rooms)

// ---------------------------------------------------------------- persistence
// gzip, for the .schematic download (schematic.js gives the bytes before gzip)
async function gzip(bytes) {
  const s = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
const saveLocal = () => { leaveLink(); try { localStorage.setItem(STORE, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } };
function adopt(obj) { S = adoptSettings(obj, CAT); }

// A share link shows its plan without saving it over yours: that happens once you change something, and your own plan is kept aside then too
// (keepown.js). The link leaves the address with the first change, or a reload would open it again over your changes
const KEPT = 'gtnh-planner-kept';
let kept = [];
const readKept = () => { try { const k = JSON.parse(localStorage.getItem(KEPT)); return Array.isArray(k) ? k.map(p => adoptSettings(p, CAT)) : []; } catch (e) { return []; } };
const ownPlan = () => { try { const s = localStorage.getItem(STORE); return s ? adoptSettings(JSON.parse(s), CAT) : null; } catch (e) { return null; } };
const leaveLink = () => { if (location.hash.startsWith('#p=')) history.replaceState(null, '', location.pathname + location.search); };
function keep(list, bad = '') {
  kept = list;
  try { kept.length ? localStorage.setItem(KEPT, JSON.stringify(kept)) : localStorage.removeItem(KEPT); } catch (e) { /* storage full or blocked */ }
  $('shared').hidden = !kept.length && !bad;
  $('sharedNote').textContent = bad || 'You opened a shared plan. Your own plan is kept in this browser.';
  $('bBack').hidden = !kept.length; $('bStay').textContent = bad && !kept.length ? 'Close' : 'Keep this one instead';
}
// the plan in the address, if there is one: true if it is shown now
async function openLink() {
  if (!location.hash.startsWith('#p=')) return false;
  let link; try { link = adoptSettings(await readShare(location.hash), CAT); } catch (e) { keep(kept, 'That share link is not whole. Some apps cut long links short: ask for it again, or for the project file.'); return false; }
  const own = ownPlan(), r = openedLink(link, own, kept, CAT);
  S = r.plan; keep(r.kept);
  if (r.shared && own && r.kept.length) keepUndo(own);
  return true;
}
function show() { markPreset(); syncControls(); summarize(); MENU?.paint(); CHOICES?.paint(); run(); }
function bindShared() {
  $('bBack').addEventListener('click', () => { const was = S; if (!kept.length) return; S = kept[kept.length - 1]; keep(kept.slice(0, -1)); keepUndo(was); show(); saveLocal(); });
  $('bStay').addEventListener('click', () => { const some = kept.length; keep([]); if (some) saveLocal(); });
  addEventListener('hashchange', async () => { if (await openLink()) show(); });
}

// ---------------------------------------------------------------- controls
// districts: separate buildings on outdoor ground; road width comes from the corridor setting, and the
// number of rooms sets roughly how many buildings

// ---------------------------------------------------------------- per-floor plans
// floor k (1 = the floor above the ground) has its own plan unless set to repeat the one below
const floorPlan = k => planOf(S, k);
const styleName = k => k[0].toUpperCase() + k.slice(1);
function renderFloorPlans() {
  const box = $('floorPlans');
  box.textContent = '';
  if (S.floors > 1 && STYLES[S.style] && STYLES[S.style].district) {
    const p = document.createElement('p'); p.className = 'hint';
    p.textContent = 'In a district every building rises as it stands: each floor repeats the plan of the one below, with its own stairs in every building.';
    box.append(p);
    return;
  }
  if (S.floors > 1 && STYLES[S.style]?.factory) {
    const p = document.createElement('p'); p.className = 'hint';
    p.textContent = 'In a factory every floor has the same walls, on the frames of the hall, with rooms of its own round the galleries.';
    box.append(p);
    return;
  }
  for (let k = 1; k < S.floors; k++) {
    const fp = floorPlan(k);
    // keep a floor's room shape only if it set its own: otherwise it goes on following the ground floor
    const set = patch => { const p = { ...floorPlan(k), ...patch }; if (!(S.floorPlans[k - 1] || {}).roomShape) delete p.roomShape; S.floorPlans[k - 1] = p; syncControls(); changed(); };
    const card = document.createElement('div');
    card.className = 'fp';
    const head = document.createElement('div');
    head.className = 'fph';
    const b = document.createElement('b'); b.textContent = `Floor ${k + 1}`;
    const mode = document.createElement('select');
    mode.setAttribute('aria-label', `Plan for floor ${k + 1}`);
    mode.add(new Option('Own plan', 'own')); mode.add(new Option(`Same as floor ${k}`, 'same'));
    mode.value = fp.own ? 'own' : 'same';
    mode.addEventListener('change', () => set({ own: mode.value === 'own' }));
    head.append(b, mode);
    card.append(head);
    if (fp.own) {
      const row = (label, el) => { const g = document.createElement('div'); g.className = 'fpg'; const l = document.createElement('label'); l.textContent = label; g.append(l, el); return g; };
      const st = document.createElement('select');
      // a district's streets are on the ground, so upper floors take a district style only to follow the ground floor's
      for (const key of Object.keys(STYLES)) if (!STYLES[key].district && !STYLES[key].factory || key === S.style) st.add(new Option(styleName(key), key));
      st.value = fp.style; st.setAttribute('aria-label', `Style for floor ${k + 1}`);
      st.addEventListener('change', () => set({ style: st.value }));
      st.style.width = '120px';
      const rooms = document.createElement('input');
      rooms.className = 'num'; rooms.type = 'number'; rooms.min = 1; rooms.max = 40; rooms.value = fp.rooms;
      rooms.setAttribute('aria-label', `Rooms on floor ${k + 1}`);
      rooms.addEventListener('change', () => set({ rooms: Math.max(1, Math.min(40, +rooms.value | 0)) }));
      const shuffle = document.createElement('button');
      shuffle.className = 'chip'; shuffle.type = 'button'; shuffle.textContent = 'Shuffle';
      shuffle.addEventListener('click', () => set({ seed: 1 + Math.floor(Math.random() * 99999) }));
      // room shape: as the ground floor (nothing stored) or one of its own
      const sh = document.createElement('select');
      sh.add(new Option('As floor 1', ''));
      for (const o of $('roomShape').options) sh.add(new Option(o.text, o.value));
      sh.value = (S.floorPlans[k - 1] || {}).roomShape || '';
      sh.setAttribute('aria-label', `Room shape for floor ${k + 1}`);
      sh.addEventListener('change', () => { const p = { ...(S.floorPlans[k - 1] || floorPlan(k)) }; if (sh.value) p.roomShape = sh.value; else delete p.roomShape; S.floorPlans[k - 1] = p; syncControls(); changed(); });
      sh.style.width = '120px';
      const sr = row('Layout', st); sr.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      const shr = row('Room shape', sh); shr.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      const rr = row('Rooms', rooms);
      const vr = row('Variation', shuffle); vr.style.gridTemplateColumns = 'minmax(0,1fr) auto';
      card.append(sr, shr, rr, vr);
    }
    box.append(card);
  }
}

// ---- drawing your own patterns: a grid of 16 by 16 under each one's code (drawing.js), its inks, how it looks side
// by side, and copies of the drawings other details have. The ink and Mirror are the same on every grid.
const pads = [], pen = { ink: 1, both: true };
const padPaint = (g, px, x, y, k) => { for (let i = 0; i < 256; i++) { g.fillStyle = '#' + (INKS[px[i]].color || 'a9adb0'); g.fillRect(x + (i & 15) * k, y + (i >> 4) * k, k, k); } };
function drawPad(p) {
  const { box, key } = p;
  box.hidden = $(key + 'F').hidden;
  if (box.hidden) return;
  if (!p.px || p.of !== S[key] && !p.on) { p.px = drawingPixels(S[key]); p.of = S[key]; }
  const cv = box.querySelector('.padC'), c = cv.getContext('2d'), s = cv.width / 16;
  padPaint(c, p.px, 0, 0, s);
  for (let i = 0; i < 256; i++) if (INKS[p.px[i]].glow) { c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect((i & 15) * s + s / 2 - 1, (i >> 4) * s + s / 2 - 1, 3, 3); }
  c.strokeStyle = 'rgba(0,0,0,.22)'; c.lineWidth = 1; c.beginPath();
  for (let i = 1; i < 16; i++) { const a = i * s + 0.5; c.moveTo(a, 0); c.lineTo(a, 16 * s); c.moveTo(0, a); c.lineTo(16 * s, a); }
  c.stroke(); c.strokeStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.moveTo(8 * s + 0.5, 0); c.lineTo(8 * s + 0.5, 16 * s); c.moveTo(0, 8 * s + 0.5); c.lineTo(16 * s, 8 * s + 0.5); c.stroke();
  const g = box.querySelector('.padT').getContext('2d'); for (let i = 0; i < 4; i++) padPaint(g, p.px, 32 * (i & 1), 32 * (i >> 1), 2);
  box.querySelectorAll('[data-ink]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.ink === pen.ink)));
  box.querySelector('[data-pad=mirror]').setAttribute('aria-pressed', String(pen.both));
  box.querySelector('[data-pad=ink]').textContent = INKS[pen.ink].name;
  const seen = new Set([S[key]]);            // (one button for each different drawing)
  box.querySelectorAll('[data-from]').forEach(b => { const d = S[b.dataset.from]; b.hidden = !isDrawing(d) || seen.has(d); if (!b.hidden) seen.add(d); });
  box.querySelector('[data-pad=copies]').hidden = seen.size < 2;
}
const drawPads = () => pads.forEach(drawPad);
function bindPads() {
  const chip = k => `<button type="button" class="chip" data-ink="${k}" title="${INKS[k].hint}">${INKS[k].name}</button>`;
  const row = glow => `<div class="inks" role="group" aria-label="${glow ? 'Glowing' : 'Plain'} colours">${INKS.map((q, k) => k > 2 && q.glow === glow ? `<button type="button" class="ink${glow ? ' lit' : ''}" data-ink="${k}" style="background:#${q.color}" title="${q.name}" aria-label="${q.name}"></button>` : '').join('')}</div>`;
  const nameOf = k => $(k + 'F').querySelector('span').textContent;
  for (const d of DRAWN) {
    const key = drawingKey(d), box = document.createElement('div'), p = { key, box, px: null, on: false }, name = nameOf(key);
    box.className = 'pad'; box.dataset.drawing = key;
    box.innerHTML = `<div class="padt"><canvas class="padC" width="224" height="224" role="img" aria-label="${name}, 16 by 16: draw on it with the mouse or a finger"></canvas><div class="padr"><canvas class="padT" width="64" height="64" role="img" aria-label="${name} on four blocks"></canvas>`
      + chip(0) + '<button type="button" class="chip" data-pad="mirror" title="Draw both halves at once">Mirror</button><button type="button" class="chip" data-pad="clear">Clear</button><button type="button" class="chip" data-pad="copy" title="Copy its code, to use the drawing in another plan">Copy code</button></div></div>'
      + `<div class="padr2">${chip(1)}${chip(2)}</div><small class="mute">Plain</small>${row(false)}<small class="mute">Glowing</small>${row(true)}<small>Drawing with: <b data-pad="ink"></b> <a class="help" href="https://github.com/DruidicData/Base-Generator/blob/main/GUIDE.md#draw-your-own-pattern" target="_blank" rel="noopener">How to draw one</a></small>`
      + `<div class="padr2" data-pad="copies"><small class="mute">Copy from</small>${DRAWN.filter(o => o !== d).map(o => `<button type="button" class="chip" data-from="${drawingKey(o)}">${nameOf(o)}</button>`).join('')}</div>`;
    $(key + 'F').after(box); pads.push(p);
    const cv = box.querySelector('.padC'), keep = code => { S[key] = p.of = code; p.px = drawingPixels(code); $(key).value = code; drawPads(); changed(); };
    let last = null;
    const put = e => {
      const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 16), y = Math.floor((e.clientY - r.top) / r.height * 16);
      // (a quick stroke skips squares: the line between is filled)
      const [a, b] = last || [x, y], n = Math.max(Math.abs(x - a), Math.abs(y - b), 1); last = [x, y];
      for (let i = 0; i <= n; i++) {
        const X = Math.round(a + (x - a) * i / n), Y = Math.round(b + (y - b) * i / n);
        if (X < 0 || Y < 0 || X > 15 || Y > 15) continue;
        for (const u of pen.both ? [X, 15 - X] : [X]) p.px[u + 16 * Y] = p.rub ? 0 : pen.ink;
      }
      drawPad(p);
    };
    // (the right button erases)
    cv.addEventListener('pointerdown', e => { if (document.activeElement === $(key)) $(key).blur(); p.on = true; p.rub = e.button === 2; last = null; cv.setPointerCapture(e.pointerId); put(e); e.preventDefault(); });
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointermove', e => { if (p.on) put(e); });
    for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { if (p.on) { p.on = false; keep(drawingText(p.px)); } });
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.ink) { pen.ink = +b.dataset.ink; drawPads(); }
      else if (b.dataset.from) keep(S[b.dataset.from]);
      else if (b.dataset.pad === 'mirror') { pen.both = !pen.both; drawPads(); }
      else if (b.dataset.pad === 'clear') keep(drawingText(Array(256).fill(0)));
      else if (b.dataset.pad === 'copy') navigator.clipboard?.writeText(drawingText(p.px)).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy code'; }, 2000); }, () => $(key).select());
    });
  }
}

// ---- the Fine detail panel (detailmenu.js): its picture, lists and gallery set the plain controls' settings
// pieces of your own, read from schematics (ownpieces.js, readschematic.js)
let ownNote = '', ownFor = '', ownLast = null, ownBlocks = { centerpiece: 3, monument: 12 };
const ownPics = new Map();
const OWN = {
  note: () => ownNote,
  // a 3D model can be made any size: how large, for this setting, and the one read last made anew
  blocks: k => ownBlocks[k],
  resize(k, n) { ownBlocks[k] = Math.max(1, Math.min(MODEL_LONGEST, Math.round(+n) || ownBlocks[k])); ownFor = k; if (ownLast && isOwn(S[k]) && ownLast.id === S[k]) OWN.read(ownLast.files); else MENU.paint(); },
  add(k) { ownFor = k; $('ownIn').click(); },
  drop(id) { keepUndo(); dropPiece(S, id); ownNote = ''; syncControls(); changed(); },
  picture(p) {
    if (!ownPics.has(p.id)) {
      const w = 192, h = 128, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d');
      piecePicture(p, q => ownInk(CAT, q.slice(1)).color, w, h).forEach((q, i) => { if (q) { g.fillStyle = '#' + q; g.fillRect(i % w, i / w | 0, 1, 1); } });
      ownPics.set(p.id, c.toDataURL());
    }
    return ownPics.get(p.id);
  },
  async read(files) {
    try {
      const file = files.find(f => !/\.mtl$/i.test(f.name)); if (!file) throw new Error('Pick the .obj along with its .mtl.');
      const mtl = files.find(f => /\.mtl$/i.test(f.name)); ownLast = null;
      let u8 = new Uint8Array(await file.arrayBuffer());
      if (u8[0] === 0x1f && u8[1] === 0x8b) u8 = new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
      const r = readOwn(u8, file.name, CAT, ownBlocks[ownFor], mtl && await mtl.text()), was = JSON.parse(JSON.stringify(S)), wrong = addPiece(S, r.piece);
      ownNote = wrong || readNote(r) + (/\.obj$/i.test(file.name) && !mtl ? ' For its colours, pick its .mtl file with it.' : ''); if (!wrong && MODEL_FILES.test(file.name)) ownLast = { id: ownKeyOf(r.piece), files };
      if (!wrong) { if (!matching(S)) keepUndo(was); pickDetail(ownFor, ownKeyOf(r.piece)); return; }
    } catch (e) { ownNote = e.message; }
    MENU.paint();
  },
};
function keepUndo(was = JSON.parse(JSON.stringify(S))) { undoStack.push(was); if (undoStack.length > 20) undoStack.shift(); $('bUndo').disabled = false; }
let MENU = null, CHOICES = null;                  // the picture menus: Tiles, and Details and Plan
function pickDetail(k, v) {
  // changing one detail of a theme's set: the rest of the set stays, now chosen by hand
  if (matching(S) && SET_KEYS.includes(k)) {
    undoStack.push(JSON.parse(JSON.stringify(S))); if (undoStack.length > 20) undoStack.shift();
    $('bUndo').disabled = false;
    if (ownDetails(S)) $('randNote').textContent = 'Details are now chosen by hand, starting from the theme\'s. Undo brings back the ones you had chosen before.';
    Object.assign(S, themeDetails(S), { detailSet: 'own' });
  }
  setSetting(S, k, v); syncControls(); changed();
}
function detailMode(m) {
  setSetting(S, 'fineDetail', m === 'off' ? 'off' : 'tiles');
  if (m !== 'off') setSetting(S, 'detailSet', m);
  syncControls(); changed();
}

function syncControls() {
  const st = $('style');
  if (!st.options.length) for (const [k, v] of Object.entries(STYLES)) st.add(new Option(v.label, k));
  for (const k of NUMS) { $(k).value = S[k]; if ($(k + 'R')) $(k + 'R').value = S[k]; }
  for (const k of OWN_CHOICES) { [...$(k).options].forEach(o => { if (isOwn(o.value)) o.remove(); }); for (const [v, l] of ownOptions(S)) $(k).add(new Option(l, v)); }
  for (const k of SELS) $(k).value = S[k];
  for (const k of TEXTS) $(k).value = S[k] || '';
  for (const k of CHKS) $(k).checked = !!S[k];
  $('allowSeams').checked = !!S.allowSeams;
  $('noLights').checked = !!S.noLights;
  const fs = formState(S);   // which controls show, and what they say (settings.js)
  for (const k of LIGHT_SWITCHES) { $(k).disabled = fs.off[k]; $(k).closest('label').classList.toggle('off', fs.off[k]); }
  document.querySelectorAll('[data-dir]').forEach(c => c.checked = S.entrances.includes(c.dataset.dir));
  $('seed').value = S.seed;
  syncProgress();
  [$('ox').value, $('oy').value, $('oz').value] = S.origin;
  $('facing').value = String(S.facing | 0);
  $('styleHint').textContent = fs.texts.styleHint;
  for (const [id, hide] of Object.entries(fs.hidden)) $(id).hidden = hide;
  drawPads();
  for (const [id, text] of Object.entries(fs.labels)) setLabel($(id), text);
  $('atrium').max = $('atriumR').max = fs.max.atrium;
  renderFloorPlans();
  for (const [k, no] of Object.entries(fs.hideOptions)) [...$(k).options].forEach(o => o.hidden = no.includes(o.value));
  renderRoles();
  summarize();
  syncLocks();
  MENU?.paint(); CHOICES?.paint();
}

// the footprint the plan builds: with odd room sizes an odd one, and grown where room sizes needed it
function footprintText() {
  const w = S.oddRooms ? oddSize(S.width | 0) : S.width | 0, l = S.oddRooms ? oddSize(S.length | 0) : S.length | 0;
  const g = LAY && LAY.grew;
  return g ? `${w + g.w}×${l + g.l} (grown ${g.w} × ${g.l} ${S.roundCrossings && LAY.rounds ? 'for round crossings' : 'to fit room sizes'})` : `${w}×${l}`;
}

// short summary of each section's settings, shown in its header so closed sections still say what they hold
function summarize() {
  $('oddHint').hidden = !S.oddRooms;
  $('oddHint').textContent = oddHintText(S);
  const on = (k, t) => S[k] ? [t] : [];
  const style = (STYLES[S.style]?.label || S.style).split(' (')[0];
  const sums = {
    sumLayout: `${style}, ${footprintText()}, ${S.rooms} ${STYLES[S.style]?.district ? 'buildings' : `${{ round: 'round ', mixed: '', hub: '', octagon: 'eight-sided ', octmixed: '' }[STYLES[S.style]?.factory ? '' : S.roomShape] ?? ''}${S.oddRooms ? 'odd-sized ' : ''}rooms`}`,
    sumFloors: [S.floors < 2 ? '1 floor' : `${S.floors} floors`, ...(S.floors > 1 && (S.atrium | 0) > 1 ? [`atrium ×${S.atrium}`] : []), ...(S.floors > 1 && S.overhang && !stairTowersOn(S) ? [`overhang ${S.overhang}`] : []), ...(stairTowersOn(S) ? [`${S.stairTowers} stair tower${S.stairTowers > 1 ? 's' : ''}`] : []), ...(S.floors > 1 && S.massing && S.massing !== 'none' && !STYLES[S.style]?.district && !STYLES[S.style]?.repeat ? [`massing: ${S.massing === 'hero' ? 'hero tower' : S.massing}`] : []), ...(S.basement ? [`basement ${S.basementH}`] : []), ...(S.cryptLevels > 0 && S.style !== 'tomb' ? [`${S.cryptLevels} crypt level${S.cryptLevels > 1 ? 's' : ''}`] : []), ...(S.floors > 1 && S.service ? ['service floors'] : [])].join(', '),
    sumHeights: `rooms ${S.roomH}, core ${S.hubH}, corridors ${S.corrH}`,
    sumBlocks: (S.preset || (S.paletteFrom ? `${S.paletteFrom}, changed` : 'custom')) + (S.progress ? ` · ${S.progress}` : ''),
    sumAngles: S.shapes ? [...on('chamfer', 'chamfers'), ...on('bevel', 'corners'), ...on('roofSlope', 'roof edges')].join(', ') || 'on' : 'off',
    sumDetails: [`${S.windows === 'none' ? 'no' : S.windows} windows`, ...on('parapet', 'parapet'), ...on('machicolations', 'machicolations'), ...on('bartizans', 'bartizans'), ...(['smooth', 'stepped'].includes(S.pyramidRoof) ? [`${S.pyramidRoof} pyramid roofs`] : []), ...on('talus', 'talus'), ...(S.grandEntrance && (!STYLES[S.style]?.district || S.style === 'castle') ? ['grand entrance'] : []), ...on('water', 'water'), ...(S.perimeterWall && S.style !== 'castle' ? [S.bentApproach && !STYLES[S.style]?.district ? 'perimeter wall, bent approach' : 'perimeter wall'] : [])].join(', '),
    sumLight: S.noLights ? 'no light sources' : `every ${S.lightSpacing}${S.autoLight ? ', no dark spots' : ''}`,
    sumRooms: S.perRoom ? 'own colours' : 'one accent',
    sumPlace: S.origin.join(' ') + (S.facing & 3 ? ` · turned ${['', '90° clockwise', '180°', '90° anticlockwise'][S.facing & 3]}` : ''),
  };
  for (const [id, t] of Object.entries(sums)) if ($(id)) $(id).textContent = t;
}

// ---------------------------------------------------------------- randomizer
// try random settings until a candidate passes check.js, so every random base is usable
let undoStack = [];

// ---------------------------------------------------------------- locks
const PADLOCK = open => `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.5" fill="currentColor"/><path d="${open ? 'M5 7V5a3 3 0 0 1 5.8-1' : 'M5 7V5a3 3 0 0 1 6 0v2'}" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`;
function lockHost(k) {
  if (k === 'entrances') return document.querySelector('.dirs').closest('.fld').querySelector(':scope>span');
  if (k === 'seed') return document.querySelector('label[for=seed]');
  if (k === 'preset') return $('presetLbl');
  if (k === 'allRoomSize') return $('allRooms').querySelector(':scope>span');
  const el = $(k);
  return el.type === 'checkbox' ? el.closest('label') : el.closest('.fld').querySelector(':scope>span');
}
// change a label's words but keep the buttons inside it (its padlock and info button)
function setLabel(el, text) {
  const t = [...el.childNodes].find(n => n.nodeType === 3);
  if (t) t.data = text; else el.prepend(text);
}
function addLocks() {
  for (const k of LOCKABLE) {
    const host = lockHost(k);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lk'; b.dataset.lock = k;
    b.setAttribute('aria-label', `Lock "${host.textContent.trim()}" when randomizing`);
    b.title = 'Lock: Randomize keeps this setting';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); toggleLocks([k]); });
    host.classList.add('haslk'); host.append(b);
  }
  // a padlock in each panel's header locks or unlocks every setting in it, and in the windows it opens
  document.querySelectorAll('.ctl .pnl[data-pnl]').forEach(d => {
    const keys = [...new Set([...document.querySelectorAll(`[data-pnl="${d.dataset.pnl}"] .lk[data-lock]`)].map(b => b.dataset.lock))];
    if (!keys.length) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lk sect'; b.dataset.keys = keys.join(' ');
    b.setAttribute('aria-label', `Lock every setting in ${d.querySelector('.ph h2').textContent} when randomizing`);
    b.title = 'Lock or unlock this whole section';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); toggleLocks(keys); });
    d.querySelector('.ph').append(b);
  });
  $('bUnlock').addEventListener('click', () => { S.locks = []; syncLocks(); saveLocal(); });
}
// lock all of keys, or unlock them if they are all locked already
function toggleLocks(keys) {
  lockToggle(S, keys);
  syncLocks(); saveLocal();
}
function syncLocks() {
  S.locks = (S.locks || []).filter(k => LOCKABLE.includes(k));
  document.querySelectorAll('.lk').forEach(b => {
    const keys = b.dataset.lock ? [b.dataset.lock] : b.dataset.keys.split(' ');
    const n = keys.filter(k => S.locks.includes(k)).length;
    const state = n === keys.length ? 'true' : n ? 'mixed' : 'false';
    b.setAttribute('aria-pressed', state);
    b.innerHTML = PADLOCK(state === 'false');
  });
  const n = S.locks.length;
  $('lockNote').hidden = !n;
  $('lockCount').textContent = `${n} setting${n === 1 ? '' : 's'} locked`;
}
function randomize() {
  const before = JSON.parse(JSON.stringify(S));
  $('busy').classList.add('on');
  setTimeout(() => {
    // the Randomize loop itself is pipeline.js randomBase, shared with the in-game mod
    const { S: next, result: found, tried, last } = randomBase(before, CAT, Math.random);
    const seamOnly = isSeamWarning;
    if (!found) {
      S = before;
      $('randNote').textContent = `No usable base in ${tried} tries (last problem: ${last[0]}). Try again${seamOnly(last[0] || '') ? ', or turn on "Allow slope seams" to keep bases whose sloped edges don\'t all line up' : ''}.`;
      $('busy').classList.remove('on');
      return;
    }
    S = next;
    undoStack.push(before); if (undoStack.length > 20) undoStack.shift();
    $('bUndo').disabled = false;
    $('randNote').textContent = `Base ${tried === 1 ? 'passed' : `found in ${tried} tries, passed`} the check: every room reachable and usable${S.noLights ? '' : ', no dark spots'}${found.model.seams.length ? `; ${found.model.seams.length} slope seam${found.model.seams.length > 1 ? 's' : ''} allowed` : ''}. Undo goes back to your previous settings.`;
    markPreset();
    syncControls(); run(found); saveLocal();
  }, 20);
}
function undo() {
  if (!undoStack.length) return;
  S = { ...undoStack.pop(), locks: S.locks };                       // undo changes settings, not locks
  $('bUndo').disabled = !undoStack.length;
  markPreset();
  keep(stillKept(S, kept, CAT));
  syncControls(); changed();
}

let timer = 0;
function changed(rebuild = true) {
  saveLocal();
  summarize();
  MENU?.paint(); CHOICES?.paint();
  if (!rebuild) return;
  clearTimeout(timer);
  $('busy').classList.add('on');
  timer = setTimeout(run, 30);
}

function bindControls() {
  addLocks();
  for (const k of NUMS) {
    const n = $(k), r = $(k + 'R');
    const set = v => { if (!setSetting(S, k, v)) return; n.value = S[k]; if (r) r.value = S[k]; if (k === 'floors' || k === 'overhang' || k === 'cryptLevels') syncControls(); changed(); };
    n.addEventListener('change', () => set(n.value));
    if (r) r.addEventListener('input', () => set(r.value));
  }
  for (const k of SELS) $(k).addEventListener('change', () => {
    setSetting(S, k, $(k).value);
    syncControls(); changed();
  });
  for (const k of TEXTS) $(k).addEventListener('change', () => { setSetting(S, k, $(k).value); $(k).value = S[k]; drawPads(); changed(); });
  bindPads();
  MENU = initDetailMenu({ plan: () => S, pick: pickDetail, mode: detailMode, lock: toggleLocks, padlock: PADLOCK, openWin, own: OWN });
  CHOICES = initChoiceMenu({ plan: () => S, pick: (k, v) => { setSetting(S, k, v); syncControls(); changed(); }, lock: toggleLocks, padlock: PADLOCK, openWin, tiles: part => { showPanel('tiles'); MENU.zone(part); } });
  for (const k of CHKS) $(k).addEventListener('change', () => {
    setSetting(S, k, $(k).checked);
    for (const o of ['symmetric', 'mirror']) $(o).checked = !!S[o];
    if (['basement', 'service', 'shapes', 'portcullis', 'moat', 'moatWater', 'drawbridge', 'bartizans', 'perimeterWall'].includes(k)) syncControls(); changed(); });
  document.querySelectorAll('[data-dir]').forEach(c => c.addEventListener('change', () => {
    setSetting(S, 'entrances', [...document.querySelectorAll('[data-dir]')].filter(x => x.checked).map(x => x.dataset.dir)); changed();
  }));
  $('seed').addEventListener('change', () => { setSetting(S, 'seed', $('seed').value); changed(); });
  // colour theme: a setting of this browser, not of the plan, so it is kept apart from saved plans and share links
  const themeBtns = [...document.querySelectorAll('[data-theme]')];
  const setTheme = t => {
    document.documentElement.style.colorScheme = t === 'auto' ? '' : t;
    themeBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.theme === t)));
    try { t === 'auto' ? localStorage.removeItem('gtnh-theme') : localStorage.setItem('gtnh-theme', t); } catch (e) { /* storage blocked */ }
  };
  let saved = 'auto'; try { saved = localStorage.getItem('gtnh-theme') || 'auto'; } catch (e) { /* storage blocked */ }
  setTheme(saved);
  themeBtns.forEach(b => b.addEventListener('click', () => setTheme(b.dataset.theme)));
  $('bRandom').addEventListener('click', randomize);
  $('allowSeams').addEventListener('change', () => { setSetting(S, 'allowSeams', $('allowSeams').checked); saveLocal(); });
  $('noLights').addEventListener('change', () => { setSetting(S, 'noLights', $('noLights').checked); syncControls(); changed(); });
  $('bUndo').addEventListener('click', undo);
  $('bShuffle').addEventListener('click', () => { S.seed = 1 + Math.floor(Math.random() * 99999); $('seed').value = S.seed; changed(); });
  for (const [i, k] of ['ox', 'oy', 'oz'].entries()) $(k).addEventListener('change', () => { S.origin[i] = +$(k).value | 0; changed(false); drawView(); renderResults(); });
  $('facing').addEventListener('change', () => { S.facing = (+$('facing').value | 0) & 3; syncControls(); changed(false); drawView(); renderResults(); });
  initRooms({ get S() { return S; }, get plan() { return { lays: LAYS, accs: FLOORACC }; }, changed: () => changed(), drawView, openPicker, swatch, label: b => info(b)?.label || '', colour: b => info(b)?.color || '888888', openWin, ownPicture: k => { const p = (S.ownPieces || []).find(p => ownKeyOf(p) === k); return p && OWN.picture(p); } });
  $('bRecolor').addEventListener('click', () => {
    const rot = 1 + Math.floor(Math.random() * ACCENT_SEQ.length);
    recolorRooms(S, rot); changed();
  });
  $('bResetRooms').addEventListener('click', () => { resetRooms(S); changed(); });
  // presets, each with the tier its blocks need
  const pr = $('presets');
  for (const name of Object.keys(presets())) {
    const b = document.createElement('button');
    b.className = 'chip'; b.type = 'button'; b.dataset.name = name;
    b.innerHTML = '<span></span> <small class="tier"></small><span class="tstrip"></span>';
    b.firstChild.textContent = name;
    for (const k of THEME_STRIP) b.lastChild.append(swatch(presets()[name][k]));
    b.setAttribute('aria-pressed', String(S.preset === name));
    b.addEventListener('click', () => { useTheme(S, name, CAT); markPreset(); renderRoles(); changed(); });
    pr.append(b);
  }
  // the cutaway: click a block to choose its part; it can be hidden for a shorter panel
  const cv = $('cutCv');
  const cellAt = e => { const r = cv.getBoundingClientRect(), rows = cv._rows || []; const y = Math.floor((e.clientY - r.top) / r.height * rows.length), c = Math.floor((e.clientX - r.left) / r.width * (rows[0] || []).length); const k = rows[y]?.[c]; return k && k !== 'soil' ? k : null; };
  cv.addEventListener('click', e => { const k = cellAt(e); if (k) pickPart(k); });
  cv.addEventListener('dblclick', e => { const k = cellAt(e); if (k) changeBlock(ROLE[k]); });
  cv.addEventListener('mousemove', e => { const k = cellAt(e); cv.title = k ? ROLE[k].label : ''; cv.style.cursor = k ? 'pointer' : 'default'; });
  const cutShown = on => {
    $('cutBox').hidden = !on; $('bCut').textContent = on ? 'Hide picture' : 'Show picture';
    $('bCut').setAttribute('aria-expanded', String(on)); localStorage.setItem('gtnh-cut', on ? '1' : '0');
  };
  cutShown(localStorage.getItem('gtnh-cut') !== '0');
  $('bCut').addEventListener('click', () => { cutShown($('cutBox').hidden); renderRoles(); });
  // My progress
  const sel = $('progress');
  sel.add(new Option('Not set: every block', ''));
  for (const t of CAT.tiers) sel.add(new Option(t, t));
  sel.addEventListener('change', () => { S.progress = sel.value || null; syncProgress(); renderRoles(); changed(); });   // rooms' colours keep to it too
  $('bAdapt').addEventListener('click', () => {
    undoStack.push(JSON.parse(JSON.stringify(S))); if (undoStack.length > 20) undoStack.shift();
    $('bUndo').disabled = false;
    const { note } = adaptTheme(S, CAT);
    $('adaptNote').hidden = false;
    $('adaptNote').textContent = note;
    markPreset(); renderRoles(); changed();
  });
}
// the preset buttons: which is chosen, and the tier each needs (marked when it's past the player's)
function markPreset() {
  const p = progIdx();
  const name = S.preset || (S.paletteFrom ? `${S.paletteFrom}, changed` : 'Custom blocks');
  $('themeName').textContent = name;
  $('themeTier').textContent = S.preset ? tierName(presetTier(S.preset)) : '';
  if (S.preset) $('themeTier').dataset.tier = presetTier(S.preset); else delete $('themeTier').dataset.tier;
  $('themeStrip').replaceChildren(...THEME_STRIP.map(k => swatch(S.palette[k])));
  $('presets').querySelectorAll('.chip').forEach(c => {
    c.setAttribute('aria-pressed', String(c.dataset.name === S.preset));
    const t = presetTier(c.dataset.name);
    c.querySelector('.tier').textContent = tierName(t); c.dataset.tier = t;
    c.classList.toggle('above', p >= 0 && t > p);
    c.title = p >= 0 && t > p ? `Needs ${tierName(t)}: some of its blocks are past your progress (${S.progress})` : `Every block can be made by ${tierName(t)}`;
  });
}
// the progress setting, and what depends on it: the filters, the preset badges, the Adapt button
function syncProgress() {
  setProgress(progIdx());
  $('progress').value = S.progress || '';
  $('tierLine').textContent = S.progress ? `progress: ${S.progress}` : '';
  markPreset();
  syncAdapt();
}
function syncAdapt() {
  const above = aboveTier();
  $('bAdapt').hidden = !above.length;
  const n = new Set(above.map(a => `${a.row.id}:${a.row.meta}`)).size;
  $('bAdapt').textContent = `Adapt to my tier (${n} block${n > 1 ? 's' : ''})`;
  $('bAdapt').title = `Swap the blocks you can't make yet at ${S.progress} for the nearest in colour you can: ${[...new Set(above.map(a => `${a.row.label} (${tierName(a.row.tier)})`))].join(', ')}`;
}

function swatch(r, cls = 'sw') {
  const i = info(r);
  const d = document.createElement('span');
  d.className = cls + (i && i.glow ? ' glow' : '') + (i && i.flags & 1 ? ' glass' : '');
  paint(d, i);
  return d;
}
// a swatch's look: the block's texture over its average colour. Each texture is cut from the atlas into
// its own small image (cached), so a swatch of any size shows just its tile, never a sliver of the next.
const TILE_URL = new Map();
function tileURL(t) {
  if (TILE_URL.has(t)) return TILE_URL.get(t);
  const { img, cols } = atlasInfo();
  if (!img) return null;
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  c.getContext('2d').drawImage(img, (t % cols) * 16, Math.floor(t / cols) * 16, 16, 16, 0, 0, 16, 16);
  const u = c.toDataURL();
  TILE_URL.set(t, u);
  return u;
}
function paint(el, r) {
  el.style.background = `#${r ? r.color : '000'}`;
  delete el.dataset.tile;
  if (!r || !(r.tile >= 0)) return;
  const u = tileURL(r.tile);
  if (!u) { el.dataset.tile = r.tile; return; }          // painted once the atlas arrives
  el.style.backgroundImage = `url(${u})`;
  el.style.backgroundSize = '100% 100%';
}
// swatches drawn before the atlas arrived
function paintWaiting() {
  for (const el of document.querySelectorAll('[data-tile]')) {
    const u = tileURL(+el.dataset.tile);
    if (u) { el.style.backgroundImage = `url(${u})`; el.style.backgroundSize = '100% 100%'; delete el.dataset.tile; }
  }
}

// whether a part's block matters for the current settings (parts.js)
const roleShown = r => shownFor(S, r);
// the Blocks panel's parts: a cutaway of the build, the chosen part, and every part in groups
const ROLE = Object.fromEntries(ROLES.map(r => [r.key, r]));
let selPart = localStorage.getItem('gtnh-part') || 'wall';
const partOpen = new Set();                    // groups the user opened besides the chosen part's
const gradsOf = k => GRADIENT_PARTS.filter(p => p.role === k && partShown(p));
// the cutaway: rows of part keys from the roof down ('' is air, 'soil' the ground under a plain base)
function cutCells() {
  const W = 20, rows = [];
  const on = k => ROLE[k] && roleShown(ROLE[k]);
  const or = (k, d) => on(k) ? k : d;
  const row = f => { const r = []; for (let c = 0; c < W; c++) r.push(f(c)); rows.push(r); };
  const edge = c => c < 2 || c > W - 3;
  row(c => S.parapet ? (edge(c) || c % 3 === 0 ? 'base' : '') : '');
  row(c => S.ceilingLights && c % 6 === 3 && !edge(c) ? 'light' : 'ceiling');
  const stairs = on('stairs') && S.floors > 1;
  const storey = (top, door) => {
    const H = 7;
    for (let y = 0; y < H; y++) row(c => {
      if (edge(c)) return 'pillar';
      if (y === 0 && (c === 2 || c === W - 3) && on('slope') && S.chamfer) return 'slope';
      if (y === 0 && on('trim') && S.trim && c > 2 && c < W - 3 && c % 4 === 1) return 'trim';
      if (y === 1 && S.bands) return 'accent';
      if (y === H - 1) return 'skirting';
      if (door && c >= 7 && c <= 10 && y >= 2) return c === 7 || c === 10 || y === 2 ? 'frame' : '';
      if (door && stairs && y >= 1) { const st = 12 + (H - 1 - y); if (c === st) return 'stairs'; if (c === st - 1 && y > 1 && on('rail')) return 'rail'; }
      if (!door && S.windows !== 'none' && (c === 5 || c === 14) && y >= 2 && y <= H - 3) return 'window';
      if (!door && S.wallBars && (c === 9 || c === 10) && y >= 2) return 'bar';
      return 'wall';
    });
  };
  const floor = lights => row(c => edge(c) ? 'pillar' : c >= 8 && c <= 11 ? 'aisle' : lights && S.floorLights && c % 5 === 2 ? 'light' : 'floor');
  if (S.floors > 1) { storey(rows.length, false); floor(true); }
  storey(rows.length, true); floor(false);
  if (on('subFloor')) {
    for (let y = 0; y < 3; y++) row(c => edge(c) ? 'subWall' : '');
    row(c => edge(c) ? 'subWall' : 'subFloor');
  }
  row(c => on('green') ? (c >= 7 && c <= 10 ? or('path', 'green') : c > 14 ? or('sidewalk', 'green') : 'green') : 'soil');
  return rows;
}
function drawCut() {
  const cv = $('cutCv'), rows = cutCells(), W = rows[0].length, px = 20;
  cv.width = W * px; cv.height = rows.length * px;
  const x = cv.getContext('2d');
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0c0e12'; x.fillRect(0, 0, cv.width, cv.height);
  const { img, cols } = atlasInfo();
  const order = [], at = {};
  rows.forEach((r, y) => r.forEach((k, c) => {
    if (!k) return;
    if (k === 'soil') { x.fillStyle = y === rows.length - 1 ? '#5b7f35' : '#6b4f33'; x.fillRect(c * px, y * px, px, px); return; }
    if (!order.includes(k)) { order.push(k); }
    (at[k] = at[k] || []).push([y, c]);
    const b = info(S.palette[k]) || (k === 'spire' ? info(S.palette.accent) : null);
    x.fillStyle = '#' + (b ? b.color : '555555'); x.fillRect(c * px, y * px, px, px);
    if (img && b && b.tile >= 0) x.drawImage(img, (b.tile % cols) * 16, Math.floor(b.tile / cols) * 16, 16, 16, c * px, y * px, px, px);
  }));
  // the chosen part: every one of its blocks outlined
  x.strokeStyle = '#f2c200'; x.lineWidth = 2;
  for (const [y, c] of at[selPart] || []) x.strokeRect(c * px + 1, y * px + 1, px - 2, px - 2);
  cv._rows = rows;
  // a numbered pin on a typical block of each part
  const pins = $('cutPins'); pins.textContent = '';
  const nums = {};
  const placed = [];
  order.forEach((k, i) => {
    nums[k] = i + 1;
    // the block of the part farthest from the pins already placed, nearer the part's middle on a tie
    const cells = at[k], mid = cells[Math.floor(cells.length / 2)];
    let best = mid, score = -1e9;
    for (const [y, c] of cells) {
      const d = placed.length ? Math.min(...placed.map(([py, pc]) => Math.hypot(py - y, pc - c))) : 9;
      const sc = Math.min(d, 3) * 10 - Math.hypot(y - mid[0], c - mid[1]) * .1;
      if (sc > score) { score = sc; best = [y, c]; }
    }
    placed.push(best);
    const [y, c] = best;
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = i + 1; b.title = ROLE[k].label;
    b.setAttribute('aria-label', `${ROLE[k].label} (${i + 1})`); b.setAttribute('aria-pressed', String(k === selPart));
    b.style.left = `${(c + .5) / W * 100}%`; b.style.top = `${(y + .5) / rows.length * 100}%`;
    b.addEventListener('click', () => pickPart(k));
    pins.append(b);
  });
  return nums;
}
function pickPart(k, open = true) {
  selPart = k; localStorage.setItem('gtnh-part', k);
  renderRoles();
  if (open) $('roles').querySelector(`.ptile[data-part="${k}"]`)?.scrollIntoView({ block: 'nearest' });
}
function changeBlock(r) {
  openPicker(`Block for: ${r.label}`, S.palette[r.key], ref => {
    setPart(S, r.key, ref);
    markPreset();
    renderRoles(); changed();
  });
}
// a part's block, its name and whether the player can make it yet
function partText(r) {
  const i = info(S.palette[r.key]);
  let t = i ? i.label : unsetText(S, r), above = false;
  if (i && !canMake(i)) { above = true; t += ` · needs ${tierName(i.tier)}`; }
  return { i, t, above };
}
function renderRoles() {
  const shown = ROLES.filter(roleShown);
  if (!shown.some(r => r.key === selPart)) selPart = shown[0].key;
  const nums = $('cutBox').hidden ? {} : drawCut();
  // the chosen part
  const r = ROLE[selPart], { t, above } = partText(r);
  const box = $('psel'); box.textContent = '';
  const b = document.createElement('b');
  if (nums[r.key]) { const n = document.createElement('span'); n.className = 'pnum'; n.textContent = nums[r.key]; b.append(n); }
  b.append(r.label);
  const sm = document.createElement('small'); sm.textContent = t; sm.title = r.hint;
  const acts = document.createElement('div'); acts.className = 'presets';
  const ch = document.createElement('button'); ch.type = 'button'; ch.className = 'chip'; ch.id = 'bPart'; ch.textContent = 'Change block…';
  ch.title = above ? `${r.hint}. Needs ${tierName(info(S.palette[r.key]).tier)}; your progress is ${S.progress}.` : r.hint;
  ch.addEventListener('click', () => changeBlock(r));
  acts.append(ch);
  box.append(swatch(S.palette[r.key]), b, sm, acts);
  const gs = gradsOf(r.key);
  if (gs.length) {
    const g = document.createElement('div'); g.className = 'pgr';
    for (const p of gs) g.append(gradButton(p));
    box.append(g);
  }
  // every part, in groups
  const list = $('roles'); list.textContent = '';
  for (const [name, rs] of partGroups(S)) {
    const cat = document.createElement('div');
    const open = rs.some(x => x.key === selPart) || partOpen.has(name);
    cat.className = 'pcat' + (open ? '' : ' shut');
    const hd = document.createElement('button');
    hd.type = 'button'; hd.className = 'pcath'; hd.setAttribute('aria-expanded', String(open));
    hd.innerHTML = '<span></span> <span class="n"></span><span class="tstrip"></span>';
    hd.firstChild.textContent = name; hd.children[1].textContent = rs.length;
    hd.lastChild.append(...rs.map(x => swatch(S.palette[x.key])));
    hd.addEventListener('click', () => {
      const now = cat.classList.toggle('shut');
      hd.setAttribute('aria-expanded', String(!now));
      now ? partOpen.delete(name) : partOpen.add(name);
    });
    const tiles = document.createElement('div'); tiles.className = 'ptiles';
    for (const x of rs) {
      const { t, above } = partText(x);
      const tb = document.createElement('button');
      const hasG = gradsOf(x.key);
      tb.type = 'button'; tb.className = 'sbtn ptile' + (above ? ' above' : '') + (hasG.length ? ' hasg' : '');
      tb.dataset.part = x.key; tb.setAttribute('aria-pressed', String(x.key === selPart));
      tb.title = `${x.hint}${hasG.length ? '. Can take a gradient' : ''}. Double-click to change its block.`;
      const sw = document.createElement('span'); sw.className = 'swb'; sw.append(swatch(S.palette[x.key]));
      if (nums[x.key]) { const n = document.createElement('i'); n.textContent = nums[x.key]; sw.append(n); }
      const tx = document.createElement('span');
      tx.innerHTML = '<b></b><small></small>';
      tx.firstChild.textContent = x.label.replace(' (default)', ''); tx.lastChild.textContent = t;
      tb.append(sw, tx);
      if (hasG.length) { const g = document.createElement('span'); g.className = 'gb' + (hasG.some(p => S.gradients[p.key]) ? ' on' : ''); tb.append(g); }
      tb.addEventListener('click', () => { if (selPart !== x.key) pickPart(x.key, false); });
      tb.addEventListener('dblclick', () => changeBlock(x));
      tiles.append(tb);
    }
    cat.append(hd, tiles);
    list.append(cat);
  }
  syncAdapt();
}

// room names and colours are keyed by name; on floors with their own plan the key carries the floor
let FLOORACC = [];

// plans, names and accents for every floor (pipeline.js). bump[f] picks another variation of floor f's plan.
const makeFloors = bump => floorsOf(S, CAT, bump);

// ---------------------------------------------------------------- picker
// Find a block by name, or by colour: the blocks nearest a colour (the current block's to start with, so
// it lists similar blocks), with filters for the kind of block. The filters are the gradient maker's too.
let pick = null;
const FINDER_FILTERS = finderFilters;
let finderOn = FINDER_FILTERS();
function openPicker(title, current, onPick, opts = {}) {
  const dlg = $('picker');
  const cur = info(current);
  pick = { onPick, group: -1, q: '', limit: 200, current, mode: opts.mode || pick?.mode || 'name', hex: cur ? cur.color : (pick?.hex || '15808f'), on: opts.on || finderOn };
  $('pkTitle').textContent = title;
  $('pkQ').value = '';
  $('pkGlow').checked = !!(current && current.glow);
  $('pkCustom').value = '';
  $('pkFromCur').hidden = !cur;
  setHex(pick.hex);
  const gc = $('pkGroups');
  gc.textContent = '';
  const groups = [[-1, 'All'], ...CAT.groups.map((g, i) => [i, g])];
  for (const [i, g] of groups) {
    const c = document.createElement('button');
    c.className = 'chip'; c.type = 'button'; c.textContent = g;
    c.setAttribute('aria-pressed', String(i === -1));
    c.addEventListener('click', () => { pick.group = i; pick.limit = 200; gc.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', String(x === c))); listPicker(); });
    gc.append(c);
  }
  filterChips($('pkFilters'), pick.on, () => { pick.limit = 200; listPicker(); });
  setPickMode(pick.mode);
  dlg.showModal();
  (pick.mode === 'colour' ? $('pkHex') : $('pkQ')).focus();
}
// the filter chips: each switches one filter of `on` (changed in place)
function filterChips(box, on, onChange, extra = []) {
  box.textContent = '';
  for (const f of [...FILTERS, ...extra]) {
    if (f.key === 'tier' && progress() < 0) continue;           // no progress set: every block counts
    const c = document.createElement('button');
    c.className = 'chip'; c.type = 'button'; c.textContent = f.label; c.title = f.hint;
    c.setAttribute('aria-pressed', String(!!on[f.key]));
    c.addEventListener('click', () => { on[f.key] = !on[f.key]; c.setAttribute('aria-pressed', String(!!on[f.key])); onChange(); });
    box.append(c);
  }
}
function setPickMode(mode) {
  pick.mode = mode;
  $('pkByName').setAttribute('aria-selected', String(mode === 'name'));
  $('pkByColour').setAttribute('aria-selected', String(mode === 'colour'));
  $('pkNamePane').hidden = mode !== 'name';
  $('pkColourPane').hidden = $('pkFilters').hidden = mode !== 'colour';
  pick.limit = 200;
  listPicker();
}
function setHex(h) {
  h = String(h).replace('#', '').toLowerCase();
  if (!/^[0-9a-f]{6}$/.test(h)) return false;
  if (pick) pick.hex = h;
  $('pkColour').value = '#' + h;
  if ($('pkHex').value.replace('#', '').toLowerCase() !== h) $('pkHex').value = h;
  return true;
}
function listPicker() {
  const list = $('pkList');
  list.textContent = '';
  const { shown, total, count } = pickList(S, CAT, { mode: pick.mode, q: $('pkQ').value, group: pick.group, hex: pick.hex, on: pick.on, limit: pick.limit });
  $('pkCount').textContent = count;
  for (const { row: r, d } of shown) {
    const b = document.createElement('button');
    b.className = 'pi' + (canMake(r) ? '' : ' above'); b.type = 'button'; b.setAttribute('role', 'option');
    b.title = `${tierName(r.tier)}${r.via ? `: ${r.via}` : ''}${canMake(r) ? '' : ` (past your progress, ${S.progress})`}`;
    const sel = pick.current && pick.current.id === r.id && (pick.current.meta | 0) === r.meta;
    b.setAttribute('aria-selected', String(!!sel));
    const sw = document.createElement('span');
    sw.className = 'sw' + (r.flags & 1 ? ' glass' : ''); paint(sw, r);
    const t = document.createElement('span');
    t.innerHTML = '<b></b><small></small>';
    t.querySelector('b').textContent = r.label;
    t.querySelector('small').textContent = `${r.id}:${r.meta}`;
    const tags = document.createElement('span');
    const tg = (txt, cls = '') => { const e = document.createElement('span'); e.className = 'tag ' + cls; e.textContent = txt; tags.append(e); };
    for (const [txt, cls] of blockTags(CAT, r, d)) tg(txt, cls);
    b.append(sw, t, tags);
    b.addEventListener('click', () => choose({ id: r.id, meta: r.meta, glow: $('pkGlow').checked && !r.light && !(r.flags & 1) }));
    list.append(b);
  }
  if (total > pick.limit) {
    const m = document.createElement('button');
    m.className = 'more'; m.type = 'button';
    m.textContent = pick.mode === 'colour' ? 'Show more' : `Show more (${(total - pick.limit).toLocaleString()} left)`;
    m.addEventListener('click', () => { pick.limit += 400; listPicker(); });
    list.append(m);
  }
}
function choose(ref) { const p = pick; $('picker').close(); p.onPick(ref); }
function bindPicker() {
  let t = 0;
  $('pkQ').addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { pick.limit = 200; listPicker(); }, 120); });
  $('pkByName').addEventListener('click', () => { setPickMode('name'); $('pkQ').focus(); });
  $('pkByColour').addEventListener('click', () => { setPickMode('colour'); $('pkHex').focus(); });
  let tc = 0;
  $('pkColour').addEventListener('input', () => { setHex($('pkColour').value); clearTimeout(tc); tc = setTimeout(() => { pick.limit = 200; listPicker(); }, 60); });
  $('pkHex').addEventListener('input', () => { if (setHex($('pkHex').value)) { pick.limit = 200; listPicker(); } });
  $('pkFromCur').addEventListener('click', () => { const c = info(pick.current); if (c && setHex(c.color)) listPicker(); });
  $('pkClose').addEventListener('click', () => $('picker').close());
  $('pkUse').addEventListener('click', () => {
    const v = $('pkCustom').value.trim();
    const m = v.match(/^(.+?):(.+?)(?::(\d+))?$/);
    if (!m) { $('pkCustom').setCustomValidity('Use mod:block or mod:block:meta'); $('pkCustom').reportValidity(); return; }
    $('pkCustom').setCustomValidity('');
    choose({ id: `${m[1]}:${m[2]}`, meta: +(m[3] || 0), glow: $('pkGlow').checked });
  });
}

// ---------------------------------------------------------------- gradients
// A gradient blends one part of the build (GRADIENT_PARTS: walls, tower walls, floors, ceilings, domes,
// tower roofs) through blocks between two or more chosen ones. S.gradients[part] keeps what was chosen
// (stops, steps, direction, blend, filters, pinned steps) and the steps worked out from them, so the build
// stays the same for a share link whatever the catalogue does later.
const partShown = p => gradientShown(S, p);
// the gradients as the build takes them: full block info for every step
const buildGradients = () => gradientsOf(S, CAT);
// a small swatch of a gradient: its steps stacked, the last on top (as most gradients run upward)
function gradSwatch(steps) {
  const d = document.createElement('span');
  d.className = 'gsw'; d.style.setProperty('--n', steps.length);
  for (const r of [...steps].reverse()) d.append(swatch(r));
  return d;
}
function renderGrads() { renderRoles(); }
// a gradient's button under the chosen part: its steps, or the plain block and an offer to add one
function gradButton(p) {
  const g = S.gradients[p.key];
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'sbtn' + (g ? ' on' : ''); b.title = p.hint; b.dataset.grad = p.key;
  const t = document.createElement('span');
  t.innerHTML = '<b></b><small></small>';
  const line = gradientLine(S, p);
  t.querySelector('b').textContent = line.title;
  t.querySelector('small').textContent = line.sub;
  b.append(g ? gradSwatch(g.steps) : swatch(S.palette[p.role] || null), t);
  b.addEventListener('click', () => openGradient(p));
  return b;
}

// how busy each texture is, from the atlas (cached per tile)
const CONTRAST = new Map();
let atlasPx = null;
function contrastOf(r) {
  if (!r || !(r.tile >= 0)) return 0;
  if (CONTRAST.has(r.tile)) return CONTRAST.get(r.tile);
  const { img, cols } = atlasInfo();
  if (!img) return 0;
  if (!atlasPx) atlasPx = img.getContext('2d').getImageData(0, 0, img.width, img.height).data;
  const c = tileContrast(atlasPx, img.width, cols, r.tile);
  CONTRAST.set(r.tile, c);
  return c;
}

// the gradient being edited
let gd = null;
function openGradient(part) {
  const g = S.gradients[part.key];
  gd = openGradientOf(S, CAT, part);
  $('gdTitle').textContent = `Gradient for: ${part.label}`;
  $('gdHint').textContent = part.hint + '.';
  const sel = $('gdDir');
  sel.textContent = '';
  for (const d of part.dirs) sel.append(new Option(GRADIENT_DIRS[d], d));
  sel.value = gd.dir;
  $('gdN').value = $('gdNn').value = gd.n;
  filterChips($('gdFilters'), gd.on, () => { gd.pins = {}; resolveGradient(); }, [FAMILY]);
  $('gdRemove').hidden = !g;
  resolveGradient();
  $('gradDlg').showModal();
}
const busyOf = () => atlasInfo().img ? contrastOf : null;
function resolveGradient() {
  resolveGradientOf(CAT, gd, busyOf());
  renderGradient();
}
function renderGradient() {
  // the chosen blocks
  const st = $('gdStops');
  st.textContent = '';
  gd.stops.forEach((ref, i) => {
    if (i) { const a = document.createElement('span'); a.className = 'arr'; a.textContent = '→'; a.setAttribute('aria-hidden', 'true'); st.append(a); }
    const r = info(ref);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'stop';
    b.title = 'Choose another block';
    const t = document.createElement('span');
    t.innerHTML = '<b></b><small></small>';
    t.querySelector('b').textContent = r ? r.label : '—';
    t.querySelector('small').textContent = i === 0 ? 'Start' : i === gd.stops.length - 1 ? 'End' : 'Middle';
    b.append(swatch(ref), t);
    b.addEventListener('click', () => openPicker(`${gd.part.label}: ${i === 0 ? 'start' : i === gd.stops.length - 1 ? 'end' : 'middle'} block`, ref, nr => { setGradientStop(gd, i, nr); resolveGradient(); }, { mode: 'colour', on: { ...gd.on } }));
    const wrap = document.createElement('span');
    wrap.className = 'stopw';
    wrap.append(b);
    if (gd.stops.length > 2) {
      const x = document.createElement('button');
      x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.title = 'Remove this block'; x.setAttribute('aria-label', `Remove ${r ? r.label : 'block'}`);
      x.addEventListener('click', () => { removeGradientStop(gd, i); resolveGradient(); });
      wrap.append(x);
    }
    st.append(wrap);
  });
  if (gd.stops.length < 4) {
    const add = document.createElement('button');
    add.type = 'button'; add.className = 'chip'; add.textContent = '+ Middle block';
    add.title = 'Blend through another block on the way';
    add.addEventListener('click', () => {
      addGradientMiddle(gd); $('gdN').value = $('gdNn').value = gd.n;
      resolveGradient();
    });
    st.append(add);
  }
  // the steps
  const sp = $('gdSteps');
  sp.textContent = '';
  gd.steps.forEach((r, k) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = gd.pins[k] ? 'pin' : '';
    b.title = `${r.label}${gd.pins[k] ? ' (picked by hand)' : ''}`;
    const n = document.createElement('small');
    n.textContent = k + 1;
    b.append(swatch(r), n);
    b.addEventListener('click', () => openPicker(`${gd.part.label}: step ${k + 1}`, r, nr => { pinGradientStep(gd, k, nr); resolveGradient(); }, { mode: 'colour', on: { ...gd.on } }));
    sp.append(b);
  });
  $('gdBlend').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === gd.blend)));
  drawGradientPreview();
}
// the preview: a wall face (upright parts) or a floor seen from above (flat ones), each cell a block
function drawGradientPreview() {
  const cv = $('gdPrev'), x = cv.getContext('2d');
  const C = 40, R = 16, px = cv.width / C;
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0f1d1f'; x.fillRect(0, 0, cv.width, cv.height);
  const { img, cols } = atlasInfo();
  const { cells, bars } = gradientPreview(gd, S.seed, C, R);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const b = gd.steps[cells[r][c]];
    x.fillStyle = '#' + (b ? b.color : '888888');
    x.fillRect(c * px, r * px, px, px);
    if (img && b && b.tile >= 0) x.drawImage(img, (b.tile % cols) * 16, Math.floor(b.tile / cols) * 16, 16, 16, c * px, r * px, px, px);
  }
  for (const f of bars) { x.fillStyle = 'rgba(15,29,31,.85)'; x.fillRect(0, cv.height * f - 1, cv.width, 2); }
}
function bindGradients() {
  const setN = v => { setGradientSteps(gd, v); $('gdN').value = $('gdNn').value = gd.n; resolveGradient(); };
  $('gdN').addEventListener('input', () => setN($('gdN').value));
  $('gdNn').addEventListener('change', () => setN($('gdNn').value));
  $('gdDir').addEventListener('change', () => { gd.dir = $('gdDir').value; drawGradientPreview(); });
  $('gdBlend').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { gd.blend = b.dataset.v; renderGradient(); }));
  const close = () => $('gradDlg').close();
  $('gdClose').addEventListener('click', close);
  $('gdCancel').addEventListener('click', close);
  $('gdApply').addEventListener('click', () => {
    applyGradient(S, gd);
    close(); renderGrads(); changed();
  });
  $('gdRemove').addEventListener('click', () => {
    removeGradient(S, gd.part.key);
    close(); renderGrads(); changed();
  });
}

// ---------------------------------------------------------------- palette generator
// One colour and a scheme give a block for every structural part (see makePalette in colour.js), applied to
// the selected theme: ticked parts take the new blocks, the theme's lights, glass, railings and ground stay.
// Parts that take gradients can get one from their new block toward the accent. S.paletteGen keeps the
// last choices, so reopening the generator carries on where it was left.
let pg = null;
function openPalette() {
  pg = openPaletteOf(S, CAT);
  filterChips($('pgFilters'), pg.on, () => resolvePalette());
  setPgHex(pg.hex, false);
  $('pgApply').textContent = paletteApplyLabel(S);
  resolvePalette();
  $('palDlg').showModal();
}
function setPgHex(h, re = true) {
  const was = pg.hex, pins = pg.pins, seed = pg.seed;
  if (!setPaletteHex(pg, h)) return false;
  $('pgHex').value = pg.hex; $('pgColour').value = '#' + pg.hex;
  if (!re) { pg.pins = pins; pg.seed = seed; }                 // only the colour shown changes
  else if (pg.hex !== was) resolvePalette();
  return true;
}
function resolvePalette() {
  resolvePaletteOf(CAT, pg, busyOf());
  renderPalette();
}
function renderPalette() {
  $('pgScheme').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === pg.scheme)));
  $('pgContrast').querySelectorAll('button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === pg.contrast)));
  const rows = paletteRows(S, CAT, pg);
  // the parts
  const box = $('pgRoles');
  box.textContent = '';
  for (const pr of rows.parts) {
    const r = pg.res[pr.key], on = pr.on;
    const row = document.createElement('div');
    row.className = 'prow' + (on ? '' : ' off');
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = on; cb.disabled = !pr.can; cb.setAttribute('aria-label', `Give ${pr.label} the new block`);
    cb.addEventListener('change', () => { togglePalettePart(pg, pr.key); renderPalette(); });
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sbtn'; b.title = on ? 'Choose another block' : 'Keeps the theme\'s block';
    const t = document.createElement('span');
    t.innerHTML = '<b></b><small></small>';
    t.querySelector('b').textContent = pr.label;
    t.querySelector('small').textContent = pr.text;
    if (pr.picked) { const i = document.createElement('i'); i.textContent = ' · picked'; t.querySelector('small').append(i); }
    b.append(swatch(on ? r : S.palette[pr.key] || null), t);
    b.addEventListener('click', () => openPicker(`Palette: ${pr.label}`, r || S.palette[pr.key], nr => {
      pinPalettePart(CAT, pg, pr.key, nr); resolvePalette();
    }, { mode: 'colour', on: { ...pg.on } }));
    row.append(cb, b);
    box.append(row);
  }
  // the gradients
  const gb = $('pgGrads');
  gb.textContent = '';
  for (const p of rows.grads) {
    const on = p.on;
    const row = document.createElement('div');
    row.className = 'prow' + (on ? '' : ' off');
    const cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = on; cb.setAttribute('aria-label', `Gradient for ${p.label}`);
    const flip = () => { togglePaletteGradient(pg, p.key); renderPalette(); };
    cb.addEventListener('change', flip);
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'sbtn'; b.title = p.hint;
    const t = document.createElement('span');
    t.innerHTML = '<b></b><small></small>';
    t.querySelector('b').textContent = p.label;
    t.querySelector('small').textContent = p.text;
    b.append(gradSwatch(p.steps), t);
    b.addEventListener('click', flip);
    row.append(cb, b);
    gb.append(row);
  }
  gb.closest('.fld').hidden = !gb.childElementCount;
  drawPalettePreview();
}
// the preview: a wall of two storeys seen from outside, with a doorway, pillars, the accent band, the floor
// in front and the roof on top, in the blocks each part will have
function drawPalettePreview() {
  const cv = $('pgPrev'), x = cv.getContext('2d');
  const C = 40, R = 20, px = cv.width / C;
  x.imageSmoothingEnabled = false;
  x.fillStyle = '#0f1d1f'; x.fillRect(0, 0, cv.width, cv.height);
  const { img, cols } = atlasInfo();
  const { cells, door } = palettePreview(S, CAT, pg, C, R);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const b = cells[r][c];
    if (!b) continue;
    x.fillStyle = '#' + b.color;
    x.fillRect(c * px, r * px, px, px);
    if (img && b.tile >= 0) x.drawImage(img, (b.tile % cols) * 16, Math.floor(b.tile / cols) * 16, 16, 16, c * px, r * px, px, px);
  }
  // the doorway, dark
  x.fillStyle = 'rgba(8,14,15,.9)'; x.fillRect(door[0] * px, door[1] * px, door[2] * px, door[3] * px);
}
function bindPalette() {
  $('bPalette').addEventListener('click', openPalette);
  $('pgColour').addEventListener('input', () => setPgHex($('pgColour').value));
  $('pgHex').addEventListener('change', () => { if (!setPgHex($('pgHex').value)) $('pgHex').value = pg.hex; });
  $('pgFromWall').addEventListener('click', () => { const w = info(S.palette.wall); if (w) setPgHex(w.color); });
  $('pgPick').addEventListener('click', () => openPicker('Start the palette from a block', S.palette.wall, nr => {
    if (!info(nr)) return;
    paletteFromBlock(CAT, pg, nr); setPgHex(pg.hex, false); resolvePalette();
  }));
  // the scheme buttons, made once (rebuilding them while a click is under way would lose the click)
  for (const [v, o] of Object.entries(SCHEMES)) {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.v = v; b.textContent = o.label; b.title = o.hint;
    b.addEventListener('click', () => { setPaletteScheme(pg, v); resolvePalette(); });
    $('pgScheme').append(b);
  }
  $('pgContrast').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { setPaletteContrast(pg, b.dataset.v); resolvePalette(); }));
  $('pgShuffle').addEventListener('click', () => { shufflePalette(pg); resolvePalette(); });
  const close = () => $('palDlg').close();
  $('pgClose').addEventListener('click', close);
  $('pgCancel').addEventListener('click', close);
  $('pgApply').addEventListener('click', () => {
    undoStack.push(JSON.parse(JSON.stringify(S))); if (undoStack.length > 20) undoStack.shift();
    $('bUndo').disabled = false;
    applyPalette(S, pg);
    markPreset();
    close(); renderRoles(); changed();
  });
}

// ---------------------------------------------------------------- run
// build the base for the current settings, without drawing anything (pipeline.js): {plan, model, pal, stats}
// light = false leaves the lighting out, for Randomize to check everything else first (see lightUp)
const compute = (light = true) => computeBuild(S, CAT, light);
// the lighting simulation, auto-lighting and light statistics for a computed build
const lightUp = r => lightUpBuild(S, r);

function run(result = null) {
  const t0 = performance.now();
  const oldF = MODEL ? MODEL.floorY : 0;
  const cutWasFull = !MODEL || view.cut >= MODEL.H;
  const r = result || compute();
  ({ lays: LAYS, accs: FLOORACC } = r.plan);
  LAY = LAYS[0];
  MODEL = r.model;
  STATS = r.stats;
  $('ghostsL').hidden = $('ghostsL2').hidden = !(MODEL.pads && MODEL.pads.length);   // machine outlines: only with machine pads
  view.level = Math.max(0, view.level + MODEL.floorY - oldF);      // stay on the same storey when the basement changes
  renderRooms();
  summarize();   // the footprint may have grown
  $('cut').max = $('cut2').max = MODEL.H; if (view.cut > MODEL.H || cutWasFull) view.cut = MODEL.H;
  $('cut').value = $('cut2').value = view.cut;
  $('lv').max = MODEL.H - 1; view.level = Math.min(view.level, MODEL.H - 1); $('lv').value = view.level;
  drawView();
  renderResults();
  $('busy').classList.remove('on');
  console.debug(`plan built in ${Math.round(performance.now() - t0)} ms`);
}

// the build as placed: turned by Facing for the downloads, the chunk figures and world coordinates
// (the views stay as planned, north up). Cached per model and facing.
let PLACED = null;
function placed() {
  if (!PLACED || PLACED.src !== MODEL || PLACED.q !== (S.facing & 3)) PLACED = { src: MODEL, q: S.facing & 3, m: turnModel(MODEL, S.facing & 3) };
  return PLACED.m;
}
// world X and Z of plan cell (x, z)
function worldXZ(x, z) {
  const [px, pz] = turnPoint(x, z, MODEL.W, MODEL.L, S.facing & 3);
  return [S.origin[0] + px, S.origin[2] + pz];
}

// the free view: made on first use; its mesh is rebuilt only when the model, cut or textures change
let FREE = null, freeKey = null, freeAll = null, sliding = 0;        // sliding: the timer that runs while the cut slider moves
// the model as shown: with the machine outlines on the pads when they are turned on (never exported)
let SHOWN = null;
function shown() {
  if (!view.ghosts || !MODEL.pads || !MODEL.pads.length || !MACHINES) return MODEL;
  if (!SHOWN || SHOWN.src !== MODEL || SHOWN.progress !== S.progress) SHOWN = { src: MODEL, progress: S.progress, m: withGhosts(MODEL, placeGhosts(MODEL, MACHINES, CAT.tiers, S.progress, S.seed)) };
  return SHOWN.m;
}
function drawFree() {
  $('iso').hidden = true; $('plan').hidden = true;
  if (FREE === null) {
    try { FREE = createFreeView($('free')) || false; } catch (e) { console.error(e); FREE = false; }
  }
  $('free').hidden = !FREE; $('noGL').hidden = !!FREE;
  $('cutV2').textContent = view.cut >= MODEL.H ? 'full' : `layer ${view.cut}`;
  if (!FREE) return;
  const at = atlasInfo();
  if (at.img) FREE.setAtlas(at.img);
  const tex = view.tex && !!at.img;
  const M = shown();
  if (freeKey && freeKey.m === M && freeKey.cut === view.cut && freeKey.tex === tex && freeKey.light === view.freeLight) { FREE.draw(); return; }
  // while the cut slider moves the build is only clipped, from a mesh of all of it; it is built with its cut faces once the slider rests
  const cut = sliding ? MODEL.H : view.cut;
  if (sliding && freeKey && freeKey.m === M && freeKey.cut >= view.cut && freeKey.tex === tex && freeKey.light === view.freeLight) { FREE.setClip(view.cut); return; }
  freeKey = { m: M, cut, tex, light: view.freeLight };
  // (the mesh of all of it is kept: every slide starts from it)
  const same = q => q && q.m === M && q.tex === tex && q.light === view.freeLight, whole = cut >= MODEL.H;
  const mesh = whole && same(freeAll) ? freeAll.mesh : buildMesh(M, { cut, tex, cols: at.cols, light: view.freeLight, size: at.img ? [at.img.width, at.img.height] : null });
  if (whole) freeAll = { m: M, tex, light: view.freeLight, mesh }; else if (!same(freeAll)) freeAll = null;
  FREE.setMesh(mesh, MODEL.W, MODEL.H, MODEL.L);
  if (sliding) FREE.setClip(view.cut);
}

// for the sliders: draw once on the next frame, however many steps the slider takes before it. Drawing at once
// (drawView) takes the place of a draw that is waiting.
let drawQ = 0;
function drawSoon() { if (!drawQ) drawQ = requestAnimationFrame(drawView); }
function drawView() {
  cancelAnimationFrame(drawQ); drawQ = 0;
  if (!MODEL) return;
  $('free').hidden = view.tab !== 'free'; $('noGL').hidden = true;
  if (view.tab === 'free') { drawFree(); return; }
  if (view.tab === '3d') {
    $('iso').hidden = false; $('plan').hidden = true;
    // Until the player zooms, the whole build fills the view: drawn at the next whole zoom up (blocks need
    // whole pixels) and shown shrunk to the exact fit. Once they zoom, their zoom stays through new plans.
    const vb = $('view').getBoundingClientRect(), cv = $('iso');
    view.fit = Math.min(16, Math.max(0.25, Math.min((vb.width - 24) / (MODEL.W + MODEL.L), (vb.height - 24) / ((MODEL.W + MODEL.L) / 2 + MODEL.H))));
    const a = view.scale || Math.max(1, Math.ceil(view.fit - 0.05));
    drawIso(cv, shown(), { rot: view.rot, cut: view.cut, scale: a, ground: '#24474a', groundY: MODEL.floorY });
    const k = view.scale ? 1 : view.fit / a;
    cv.style.width = `${cv.width * k}px`; cv.style.height = `${cv.height * k}px`;
    $('zFit').disabled = !view.scale;
    $('cutV').textContent = view.cut >= MODEL.H ? 'full' : `layer ${view.cut}`;
  } else {
    $('iso').hidden = true; $('plan').hidden = false;
    drawLayer($('plan'), MODEL, view.level, { light: view.light, seams: view.seams ? MODEL.seams : null, chunks: view.chunks ? worldXZ : null, labels: view.labels && MODEL.storeys.some(st => view.level >= st.y && view.level <= st.y + 2), spaces: storeyAt(view.level).lay.spaces, focus: focusBox() });
    $('lvName').innerHTML = `Layer ${view.level} <span>Y ${worldY(view.level)} · ${layerName(view.level)}</span>`;
  }
}
// the plan of the floor a layer belongs to
function storeyAt(y) {
  const sts = MODEL.storeys;
  let k = sts.length - 1;
  while (k > 0 && y < sts[k].y) k--;
  return sts[k];
}
// the outlines of the rooms picked in the open Rooms section, on the layer shown, or null
function focusBox() {
  const want = roomFocus();
  if (!want) return null;
  const k = MODEL.storeys.indexOf(storeyAt(view.level));
  const lay = storeyAt(view.level).lay;
  const here = want.rooms.filter(r => LAYS[r.f] === lay || k === r.f).map(r => lay.spaces.find(q => q.kind !== 'corridor' && q.name === r.name)).filter(s => s?.box);
  const s = here[0];
  if (!s) return null;
  if (!want.building || !s.bld) return here.map(q => q.box);
  // a building: the outline round all its rooms
  const bs = lay.spaces.filter(q => q.bld === s.bld && q.area && q.box && q.kind !== 'corridor');
  return [{ x0: Math.min(...bs.map(q => q.box.x0)), x1: Math.max(...bs.map(q => q.box.x1)), z0: Math.min(...bs.map(q => q.box.z0)), z1: Math.max(...bs.map(q => q.box.z1)) }];
}
// model layer → world Y. The Placement Y is the main floor, so a basement sits below it.
const worldY = y => S.origin[1] - (MODEL ? MODEL.floorY : 0) + y;
function layerName(y) {
  const F = MODEL.floorY;
  const cr = (MODEL.crypts || []).findIndex(c => y >= c.y && y <= c.y + c.h);
  if (cr >= 0) return `crypt level ${cr + 1}${y === MODEL.crypts[cr].y ? ' floor' : ''}`;
  if (y === (MODEL.subY | 0) && F) return 'basement floor';
  if (y < F) return 'basement';
  const sts = MODEL.storeys, many = sts.length > 1;
  let k = sts.length - 1;
  while (k > 0 && y < sts[k].y) k--;
  const sv = (MODEL.services || []).find(s => y > s.y && y <= s.y + s.h);
  if (sv) return `service floor between floors ${sv.k + 1} and ${sv.k + 2}`;
  const st = sts[k], r = y - st.y, pre = many ? `floor ${k + 1}, ` : '';
  if (!st.top && MODEL.services?.length && r === st.h + 1) return `${pre}ceiling (service floor below floor ${k + 2})`;
  if (r === 0) return k === 0 ? (F ? `${pre}floor (basement ceiling)` : `${pre}floor`) : `${pre}floor (ceiling of floor ${k})`;
  if (st.top && r === S.roomH + 1) return pre + 'room ceilings';
  if (r === S.doorH + 1) return pre + 'door headers';
  if (st.top && r > Math.max(S.roomH, S.hubH, S.corrH) + 1) return 'roof parapet';
  return pre + (r === 1 ? 'skirting' : 'walls');
}

function renderResults() {
  const m = MODEL, st = STATS;
  $('cornerNote').hidden = !m.floorY;
  $('cornerNote').textContent = m.floorY ? `With the ${m.tomb ? 'tomb\'s levels below ground' : m.crypts?.length ? `${S.basement ? 'basement and ' : ''}crypt levels` : S.basement ? 'basement' : m.moat ? 'moat' : 'pools'}, the schematic's bottom corner is ${m.floorY} blocks lower, at Y ${worldY(0)}. Place it there in Schematica. WorldEdit's //paste allows for this already.` : '';
  const total = m.counts.reduce((a, b, i) => a + (i ? b : 0), 0);
  const allRooms = LAYS.reduce((n, l) => n + roomsOf(l), 0);
  const fig = (n, l, tip, cls) => `<div${cls ? ` class="${cls}"` : ''}${tip ? ` title="${tip}"` : ''}><span class="fig-n">${n}</span><small>${l}</small></div>`;
  const ch = chunkSpan(placed(), S.origin[0], S.origin[2]), [pw, pl] = turnedSize(m.W, m.L, S.facing & 3);
  $('figs').innerHTML = fig(`${pw} × ${pl} <span class="fig-sub">(${ch.x} × ${ch.z})</span>`, 'footprint (in chunks)', `${ch.x} × ${ch.z} chunks along X and Z at its placement`, 'fig-wide') + fig(m.H, 'layers tall') + (m.storeys.length > 1 ? fig(m.storeys.length, 'floors') : '') + fig(allRooms, 'rooms') + fig(total.toLocaleString(), 'blocks') +
    fig(ch.total, ch.total === 1 ? 'chunk' : 'chunks', ch.total < ch.x * ch.z ? `${ch.x * ch.z - ch.total} of the ${ch.x * ch.z} chunks it spans hold none of its blocks` : 'Minecraft chunks (16 × 16) the build sits in, at its placement') +
    fig(st.min, 'darkest floor light') + fig(st.dark.toLocaleString(), 'floor spots at light 7 or less', '', st.dark ? 'bad' : '');
  setBadge('light', st.dark ? (st.dark > 99 ? '99+' : String(st.dark)) : '');
  const w = resultNotes(S, CAT, { plan: { lays: LAYS }, model: m, stats: st });
  $('warn').innerHTML = w.map(t => `<div>${t.replace(/</g, '&lt;')}</div>`).join('');
  const lv = lightLevels(st);
  $('lightNote').textContent = lv.note;
  $('bars').innerHTML = lv.bars.map(([y, p, lo]) => `<div><span>+${y}</span><i class="${lo ? 'lo' : ''}" style="width:${p}%"></i><span>${p}%</span></div>`).join('');
  const rows = materials(m);
  $('sumMats').textContent = `${total.toLocaleString()} blocks of ${rows.length} kinds, ${Math.ceil(rows.reduce((a, [, n]) => a + n / 64, 0)).toLocaleString()} stacks`;
  const tb = $('mats');
  tb.textContent = '';
  for (const [p, n] of rows) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.append(swatch(p));
    const lb = document.createElement('span'); lb.textContent = p.label; td.append(lb);
    const code = document.createElement('div'); code.innerHTML = `<code></code>`; code.querySelector('code').textContent = acId(p) !== p.id ? `${acId(p)} · ${p.id}:${p.meta}` : `${p.id}:${p.meta}`;
    td.append(code);
    tr.append(td);
    tr.insertAdjacentHTML('beforeend', `<td class="n">${n.toLocaleString()}</td><td class="n">${(n / 64).toFixed(1)}</td>`);
    const nt = needTier(p);
    code.insertAdjacentHTML('beforeend', ` <span class="tag t${progIdx() >= 0 && nt > progIdx() ? ' above' : ''}">${tierName(nt)}</span>`);
    tb.append(tr);
  }
}

// ---------------------------------------------------------------- view interaction
function bindView() {
  const tab = t => {
    view.tab = t;
    $('t3d').setAttribute('aria-selected', String(t === '3d')); $('tPlan').setAttribute('aria-selected', String(t === 'plan')); $('tFree').setAttribute('aria-selected', String(t === 'free'));
    $('tools3d').hidden = t !== '3d'; $('toolsPlan').hidden = t !== 'plan'; $('toolsFree').hidden = t !== 'free';
    $('read').textContent = '';
    drawView();
  };
  $('t3d').addEventListener('click', () => tab('3d'));
  $('tPlan').addEventListener('click', () => tab('plan'));
  $('tFree').addEventListener('click', () => tab('free'));
  $('freeHome').addEventListener('click', () => FREE && FREE.reset());
  $('rotL').addEventListener('click', () => { view.rot = (view.rot + 3) % 4; drawView(); });
  $('rotR').addEventListener('click', () => { view.rot = (view.rot + 1) % 4; drawView(); });
  // zoom by whole steps from what's shown, keeping the middle of the view in the middle
  const zoomTo = sc => {
    const v = $('view'), cx = (v.scrollLeft + v.clientWidth / 2) / Math.max(1, v.scrollWidth), cy = (v.scrollTop + v.clientHeight / 2) / Math.max(1, v.scrollHeight);
    view.scale = sc; drawView();
    v.scrollLeft = cx * v.scrollWidth - v.clientWidth / 2; v.scrollTop = cy * v.scrollHeight - v.clientHeight / 2;
  };
  $('zIn').addEventListener('click', () => zoomTo(Math.min(16, view.scale ? view.scale + 1 : Math.floor(view.fit) + 1)));
  $('zOut').addEventListener('click', () => { if (view.scale ? view.scale > 1 : view.fit > 1) zoomTo(Math.max(1, view.scale ? view.scale - 1 : Math.ceil(view.fit) - 1)); });
  $('zFit').addEventListener('click', () => { view.scale = 0; drawView(); });
  for (const id of ['cut', 'cut2']) $(id).addEventListener('input', () => { view.cut = +$(id).value; $('cut').value = $('cut2').value = view.cut;
    clearTimeout(sliding); sliding = setTimeout(() => { sliding = 0; drawSoon(); }, 200); drawSoon(); });
  const setLv = v => { view.level = Math.max(0, Math.min(MODEL.H - 1, v)); $('lv').value = view.level; drawSoon(); };
  $('lv').addEventListener('input', () => setLv(+$('lv').value));
  $('lvUp').addEventListener('click', () => setLv(view.level + 1));
  $('lvDn').addEventListener('click', () => setLv(view.level - 1));
  $('showLight').addEventListener('change', () => { view.light = $('showLight').checked; drawView(); });
  $('freeLight').checked = view.freeLight;
  for (const id of ['ghosts', 'ghosts2']) {
    $(id).checked = view.ghosts;
    $(id).addEventListener('change', () => {
      view.ghosts = $(id).checked; $('ghosts').checked = $('ghosts2').checked = view.ghosts;
      try { localStorage.setItem('gtnh-ghosts', view.ghosts ? '1' : '0'); } catch (e) { /* ignore */ }
      if (view.ghosts && !MACHINES) loadMachines().then(drawView); else drawView();
    });
  }
  if (view.ghosts) loadMachines().then(() => MODEL && drawView());
  $('freeLight').addEventListener('change', () => { view.freeLight = $('freeLight').checked; try { localStorage.setItem('gtnh-freelight', view.freeLight ? '1' : '0'); } catch (e) { /* ignore */ } drawView(); });
  $('showLabels').addEventListener('change', () => { view.labels = $('showLabels').checked; drawView(); });
  $('showSeams').addEventListener('change', () => { view.seams = $('showSeams').checked; drawView(); });
  $('showChunks').checked = view.chunks;
  $('showChunks').addEventListener('change', () => {
    view.chunks = $('showChunks').checked; drawView();
    try { localStorage.setItem('gtnh-chunks', view.chunks ? '1' : '0'); } catch (e) { /* storage blocked */ }
  });
  for (const id of ['showTex', 'showTex2', 'showTex3']) $(id).addEventListener('change', () => {
    view.tex = $(id).checked; $('showTex').checked = $('showTex2').checked = $('showTex3').checked = view.tex;
    try { localStorage.setItem('gtnh-tex', view.tex ? '1' : '0'); } catch (e) { /* ignore */ }
    useTextures(view.tex); drawView();
  });
  const plan = $('plan');
  const readAt = e => {
    if (!MODEL) return;
    const r = plan.getBoundingClientRect();
    // the canvas is letterboxed by object-fit: contain
    const sc = Math.min(r.width / plan.width, r.height / plan.height);
    const offX = (r.width - plan.width * sc) / 2, offY = (r.height - plan.height * sc) / 2;
    const cell = plan.width / MODEL.W;
    const x = Math.floor((e.clientX - r.left - offX) / sc / cell), z = Math.floor((e.clientY - r.top - offY) / sc / cell);
    if (x < 0 || z < 0 || x >= MODEL.W || z >= MODEL.L) { $('read').textContent = ''; return; }
    const y = view.level;
    const v = MODEL.vox[x + MODEL.W * (z + MODEL.L * y)];
    const p = MODEL.pal[v];
    const sl = storeyAt(y).lay;
    const s = sl.sid[x + z * MODEL.W];
    const lv = MODEL.light[x + MODEL.W * (z + MODEL.L * y)];
    const room = s >= 0 ? sl.spaces[s].name + (MODEL.storeys.length > 1 && y >= MODEL.floorY ? ` (floor ${storeyAt(y).k + 1})` : '') : '';
    const [wx, wz] = worldXZ(x, z);
    $('read').textContent = `X ${wx}  Y ${worldY(y)}  Z ${wz} · chunk ${Math.floor(wx / 16)}, ${Math.floor(wz / 16)} · ${p ? p.label + ` (${p.glow ? 'ArchitectureCraft:shapeSE' : p.id + ':' + p.meta})` : `air, light ${lv}`}${room ? ' · ' + room : ''}`;
  };
  plan.addEventListener('pointermove', readAt);
  plan.addEventListener('pointerdown', readAt);
  plan.addEventListener('pointerleave', () => $('read').textContent = '');
  plan.title = 'Double-click a room to change it';
  // the room at a click, given to fn as (name, floor)
  const roomAt = (e, fn) => {
    if (!MODEL) return;
    const r = plan.getBoundingClientRect(), sc = Math.min(r.width / plan.width, r.height / plan.height), cell = plan.width / MODEL.W;
    const x = Math.floor((e.clientX - r.left - (r.width - plan.width * sc) / 2) / sc / cell), z = Math.floor((e.clientY - r.top - (r.height - plan.height * sc) / 2) / sc / cell);
    if (x < 0 || z < 0 || x >= MODEL.W || z >= MODEL.L) return;
    const sy = storeyAt(view.level), s = sy.lay.sid[x + z * MODEL.W];
    if (s >= 0 && sy.lay.spaces[s].kind !== 'corridor') fn(sy.lay.spaces[s].name, sy.k);
  };
  plan.addEventListener('dblclick', e => roomAt(e, (name, k) => { if (pickRoom(name, k)) showRoom(); }));
  // with the Rooms section open, one click picks a room there
  plan.addEventListener('click', e => { if (roomFocus() && e.detail < 2) roomAt(e, (name, k) => pickRoom(name, k, e.ctrlKey || e.metaKey || e.shiftKey)); });
  let rz = 0;
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(drawView, 150); });
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,select,textarea,dialog')) return;
    if (view.tab === 'plan' && (e.key === 'PageUp' || e.key === ']')) setLv(view.level + 1);
    if (view.tab === 'plan' && (e.key === 'PageDown' || e.key === '[')) setLv(view.level - 1);
  });
}

// ---------------------------------------------------------------- export
function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const fileBase = () => `gtnh_${S.style}_${MODEL.W}x${MODEL.L}_${LAYS.reduce((n, l) => n + l.spaces.filter(s => s.kind !== 'corridor' && s.area > 0).length, 0)}rooms${MODEL.storeys.length > 1 ? `_${MODEL.storeys.length}floors` : ''}`;
function bindExport() {
  const schem = async () => {
    try { download(fileBase() + '.schematic', await gzip(schematicNBT(placed())), 'application/octet-stream'); }
    catch (e) { alert(e.message); }
  };
  $('bSchem').addEventListener('click', schem);
  $('bCmds').addEventListener('click', () => download(fileBase() + '_setblock.txt', setblockCommands(placed(), S.origin[0], worldY(0), S.origin[2]).join('\n') + '\n', 'text/plain'));
  $('bCsv').addEventListener('click', () => {
    const rows = [['Block', 'Id', 'Meta', 'Count', 'Stacks', 'Tier', 'Note']];
    for (const [p, n] of materials(MODEL))
      rows.push([p.label, acId(p), acId(p) !== p.id ? 0 : p.meta, n, (n / 64).toFixed(1), tierName(needTier(p)), howTo(p)]);
    download(fileBase() + '_materials.csv', rows.map(r => r.map(c => /[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c).join(',')).join('\n') + '\n', 'text/csv');
  });
  $('bSave').addEventListener('click', () => download(fileBase() + '.json', JSON.stringify(S, null, 1), 'application/json'));
  $('bLoad').addEventListener('click', () => $('fileIn').click());
  $('fileIn').addEventListener('change', async () => {
    const f = $('fileIn').files[0];
    if (!f) return;
    try { adopt(JSON.parse(await f.text())); syncControls(); changed(); } catch (e) { alert('That file is not a planner project.'); }
    $('fileIn').value = '';
  });
  $('ownIn').addEventListener('change', () => { const f = [...$('ownIn').files]; $('ownIn').value = ''; if (f.length) OWN.read(f); });
  $('bShare').addEventListener('click', async () => {
    const h = await shareCode(forLink(S, CAT));
    const url = `${location.origin}${location.pathname}#p=${h}`;
    history.replaceState(null, '', `#p=${h}`);
    try { await navigator.clipboard.writeText(url); $('bShare').textContent = 'Link copied'; } catch (e) { $('bShare').textContent = 'Link in address bar'; }
    setTimeout(() => $('bShare').textContent = 'Copy share link', 2200);
  });
}

// ---------------------------------------------------------------- start
(async function start() {
  await loadCatalog();
  keep(stillKept(ownPlan(), readKept(), CAT));
  let loaded = await openLink();
  if (!loaded) { try { const s = localStorage.getItem(STORE); if (s) { adopt(JSON.parse(s)); loaded = true; } } catch (e) { /* ignore */ } }
  if (!loaded) adopt({});
  bindControls(); bindPicker(); bindGradients(); bindPalette(); bindView(); bindExport(); bindShared(); initShell({ onResize: drawView, onPanel: () => { MENU.shown(); CHOICES.shown(); roomsShown(); drawView(); }, rooms: { names: roomNames, pick: pickRoom }, menus: [MENU, CHOICES] });
  syncControls();
  $('showTex').checked = $('showTex2').checked = $('showTex3').checked = view.tex;
  useTextures(view.tex);
  run();
  if (await loadAtlas('textures.png')) { drawView(); paintWaiting(); if (!$('cutBox').hidden) drawCut(); }      // the textures arrive after the first, plain-colour draw
})();
