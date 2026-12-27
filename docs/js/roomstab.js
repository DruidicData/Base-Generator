// The Rooms section: a small map of one floor with the editor of the room or rooms picked under it, or a list of its
// rooms, with search, where a room opens in place. A window (the gallery) shows a room's choices as pictures. The rows and the changes are rooms.js's, which the in-game mod uses too; app.js gives this what it
// needs of the page (initRooms) and calls renderRooms() after every build.
import { roomRows, floorMap, MAP, changeRooms, allRoomsNote, floorChoices, pieceChoices, fitChoices, PIECE_FAMILIES } from './rooms.js';
import { esc, fill, keepInside } from './menukit.js';
import { YARD_LOOKS, yardRows } from './yards.js';
import { MAX_PLOT, roomsSizable } from './layout.js';

let P = null;                              // the page: { S, plan, changed, drawView, openPicker, swatch, colour, openWin, ownPicture }
let groups = [], floor = 0;                // the floors with plans of their own, and the one shown
let picked = new Set(), several = false;   // the rooms picked on it, by first name; clicks add and take away
let copy = null;                           // copying a look: { from: its row, to: Set of 'f|first name' }
let hall = false, shut = false;            // the corridors' line picked in place of rooms; and the line open in the list folded away
let list = false, focusBuilding = false;
let find = '', only = false;               // the list: the words looked for, and whether only changed rooms show
let gal = null, win = null, look = '', fam = '';   // the gallery: what it chooses ('floor', 'piece' or 'fit'), its window, and its search
let map = null;                            // the floor's map, for the clicks on it

const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.filter(k => k !== null && k !== undefined));
  return e;
};
const rooms = () => groups[floor]?.rooms || [];
const halls = () => groups[floor]?.halls;
const chosen = () => hall ? [] : rooms().filter(r => picked.has(r.orig));
const ref = r => ({ f: r.f, name: r.name, orig: r.orig });
const targetKey = r => `${r.f}|${r.orig}`;
const op = o => { if (changeRooms(P.S, o)) P.changed(); };

export function initRooms(page) {
  P = page;
  gallery();
  try { list = localStorage.getItem('gtnh-rooms-list') === '1'; } catch (e) { /* storage blocked */ }
}

// the rooms to outline in the plan view, as { f, name }, and whether to outline their whole building; null when
// the section isn't open
export function roomFocus() {
  if (document.querySelector('.pnl[data-pnl="rooms"]')?.hidden !== false) return null;
  return { rooms: chosen().map(ref), building: focusBuilding };
}
// pick a room by its name and floor (a click in the plan view, or the setting finder); add: with those picked already
export function pickRoom(name, f, add = false) {
  const g = groups.findLastIndex(g => g.f <= f && g.rooms.some(r => r.name === name));
  if (g < 0) return false;
  if (g !== floor) { floor = g; picked = new Set(); }
  find = ''; only = false; shut = true;
  press(rooms().find(r => r.name === name), add);
  document.querySelector('#roomList .rrow[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' });
  return true;
}
// a room pressed on the map, in the list or in the plan view
function press(r, add) {
  // (in the list, a click on the one line open folds it away)
  const same = !hall && !add && !several && picked.size === 1 && picked.has(r.orig);
  shut = list && same && !shut; hall = false;
  if (copy) {
    const k = targetKey(r);
    if (k !== targetKey(copy.from)) copy.to.has(k) ? copy.to.delete(k) : copy.to.add(k);
  } else if (add || several) {
    if (!picked.has(r.orig)) picked.add(r.orig); else if (picked.size > 1) picked.delete(r.orig);
  } else picked = new Set([r.orig]);
  draw(); P.drawView();
}
function pressHalls() {
  if (copy) return;
  shut = list && hall && !shut; hall = true;
  draw(); P.drawView();
}

export function renderRooms() {
  const f = groups[floor]?.f ?? 0;
  groups = roomRows(P.S, P.plan);
  floor = Math.max(0, groups.findLastIndex(g => g.f <= f));
  const there = new Set(groups.flatMap(g => g.rooms.map(targetKey)));
  if (copy && !there.has(targetKey(copy.from))) copy = null;
  if (copy) copy.to = new Set([...copy.to].filter(k => there.has(k)));
  draw();
}

function draw() {
  const box = document.getElementById('roomList'), rs = rooms();
  picked = new Set(rs.filter(r => picked.has(r.orig)).map(r => r.orig));
  if (!picked.size && rs.length) picked.add(rs[0].orig);
  // what has the keyboard keeps it through the redraw (a size typed, then Tab to the next box)
  const had = box.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  hall = hall && !!halls();
  allRooms();
  if (only && !rs.some(r => r.changed) && !halls()?.changed) only = false;
  const caret = had === 'find' ? document.activeElement.selectionStart : null;
  box.replaceChildren(...[floors(), modes(), ...(list ? [copy && copyBar(), search(), copy ? null : picks(), rows()] : [canvas(), copy ? copyBar() : picks(), copy ? null : editor()]), copy ? null : courtyards()].filter(Boolean));
  if (map) paint();
  paintGallery();
  if (had) box.querySelector(`[data-k="${CSS.escape(had)}"]`)?.focus({ preventScroll: true });
  if (caret !== null) box.querySelector('[data-k=find]')?.setSelectionRange(caret, caret);
}

// ---------------------------------------------------------------- the floor, and its rooms
const tab = (text, on, k, onclick, title) => el('button', { type: 'button', className: 'chip', textContent: text, 'aria-pressed': String(on), 'data-k': k, onclick, title });
function floors() {
  if (groups.length < 2) return groups[0]?.label ? el('p', { className: 'hint', textContent: `${groups[0].label} are alike: a change here goes to all of them.` }) : null;
  return el('div', { className: 'presets', role: 'group', 'aria-label': 'Floor' }, ...groups.map((g, i) => tab(g.label, i === floor, `floor${i}`, () => {
    if (i === floor) return;
    floor = i; picked = new Set(); hall = false; draw(); P.drawView();
  })));
}
function modes() {
  const set = v => () => { list = v; try { localStorage.setItem('gtnh-rooms-list', v ? '1' : '0'); } catch (e) { /* storage blocked */ } draw(); };
  const n = rooms().filter(r => r.changed).length + (halls()?.changed ? 1 : 0);
  return el('div', { className: 'rmodes' },
    el('div', { className: 'presets', role: 'group', 'aria-label': 'Show the rooms as' }, tab('Map', !list, 'map', set(false)), tab('List', list, 'list', set(true))),
    list ? el('button', { type: 'button', className: 'chip', textContent: `Only changed · ${n}`, disabled: !n, 'aria-pressed': String(only), 'data-k': 'only', title: 'Rooms with a name, colour, floor, centrepiece or size of their own', onclick: () => { only = !only; draw(); } })
      : el('small', { textContent: n ? `● ${n} changed` : '', title: 'Rooms with a name, colour, floor, centrepiece or size of their own' }));
}
const search = () => el('input', { type: 'search', className: 'rfind', value: find, placeholder: 'Find a room…', 'aria-label': 'Find a room by its name', 'data-k': 'find', oninput: e => { find = e.target.value; draw(); } });
const marked = r => copy ? copy.to.has(targetKey(r)) : !hall && picked.has(r.orig);
const said = r => `${r.name}, ${r.w} × ${r.l}${r.changed ? ', changed' : ''}`;
function rows() {
  map = null;
  const want = find.trim().toLowerCase(), h = halls(), on = chosen(), out = [];
  const shown = r => (!only || r.changed) && r.name.toLowerCase().includes(want);
  // the editor stands under the last of the lines picked
  const under = !copy && !shut && on.filter(shown).at(-1);
  rooms().forEach((r, i) => {
    if (!shown(r)) return;
    const b = el('button', { type: 'button', className: 'rrow', 'aria-pressed': String(marked(r)), 'aria-expanded': copy ? undefined : String(r === under), 'aria-label': said(r), 'data-k': `row:${r.orig}`, onclick: e => press(r, e.ctrlKey || e.metaKey || e.shiftKey) },
      el('i', { textContent: i + 1 }), P.swatch(r.accent), el('span', { textContent: r.name }), el('b', { textContent: r.changed ? '●' : '' }), el('small', { textContent: `${r.w} × ${r.l}` }));
    if (copy && targetKey(copy.from) === targetKey(r)) b.disabled = true;
    out.push(b);
    if (r === under) out.push(editor());
  });
  if (h && !copy && shown(h)) {
    out.push(el('button', { type: 'button', className: 'rrow', 'aria-pressed': String(hall), 'aria-expanded': String(hall && !shut), 'data-k': 'halls', onclick: pressHalls },
      el('i'), P.swatch(h.accent), el('span', { textContent: h.name }), el('b', { textContent: h.changed ? '●' : '' }), el('small', { textContent: `${h.n} together` })));
    if (hall && !shut) out.push(editor());
  }
  return el('div', { className: 'rrows', role: 'group', 'aria-label': 'Rooms' }, ...(out.length ? out : [el('p', { className: 'hint', textContent: want ? `No ${only ? 'changed ' : ''}room by that name on this floor.` : 'No rooms.' })]));
}
function canvas() {
  const g = groups[floor];
  if (!g) { map = null; return null; }
  const c = el('canvas', { className: 'rmap', role: 'img', 'aria-label': `Map of the floor: ${rooms().length} rooms. Use List to pick them with the keyboard.` });
  map = { ...floorMap(P.plan.lays[g.f], g.rooms), c };
  if (!map.w) { map = null; return null; }
  const at = e => {
    const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * map.w, z = (e.clientY - b.top) / b.height * map.l, q = map.rects;
    for (let i = 0; i < q.length; i += 5) if ((q[i] >= 0 || q[i] === MAP.floor) && x >= q[i + 1] && x < q[i + 1] + q[i + 3] && z >= q[i + 2] && z < q[i + 2] + q[i + 4]) return q[i];
    return -1;
  };
  const onHalls = i => i === MAP.floor && halls() && !copy;
  c.addEventListener('click', e => { const i = at(e), r = rooms()[i]; if (onHalls(i)) pressHalls(); else if (r) press(r, e.ctrlKey || e.metaKey || e.shiftKey); });
  c.addEventListener('pointermove', e => { const i = at(e), r = rooms()[i]; c.title = r ? `${i + 1}. ${said(r)}` : onHalls(i) ? halls().name : ''; c.style.cursor = c.title ? 'pointer' : ''; });
  return c;
}
const MAPC = { [MAP.wall]: '#6b7382', [MAP.door]: '#b0964a', [MAP.floor]: '#343a46', [MAP.court]: '#274030' };
function paint() {
  const { c, w, l, rects, at } = map, rs = rooms();
  // tall plans are drawn narrower, so the editor stays near
  const dpr = window.devicePixelRatio || 1, wide = c.parentElement.clientWidth || 300, css = Math.min(wide, 340 * w / l);
  const k = Math.max(2, Math.ceil(css * dpr / w)), x = c.getContext('2d');
  c.width = w * k; c.height = l * k; c.style.width = `${css}px`;
  const each = fn => { for (let i = 0; i < rects.length; i += 5) fn(rects[i], rects[i + 1] * k, rects[i + 2] * k, rects[i + 3] * k, rects[i + 4] * k); };
  const px = c.width / css, on = new Set(hall ? [] : rs.flatMap((r, i) => marked(r) ? [i] : []));   // canvas dots to a page pixel
  // the picked rooms' outline: their shape a little larger, in yellow, under everything
  each((n, a, b, cw, ch) => { if (n < 0) { x.fillStyle = hall && n === MAP.floor ? '#ffd84a' : MAPC[n]; x.fillRect(a, b, cw, ch); } });
  const ring = Math.max(k, 3 * px);
  x.fillStyle = '#ffd84a'; each((n, a, b, cw, ch) => { if (on.has(n)) x.fillRect(a - ring, b - ring, cw + 2 * ring, ch + 2 * ring); });
  const from = copy ? rs.findIndex(r => targetKey(r) === targetKey(copy.from)) : -1;
  if (from >= 0) x.fillStyle = '#ffffff', each((n, a, b, cw, ch) => { if (n === from) x.fillRect(a - ring, b - ring, cw + 2 * ring, ch + 2 * ring); });
  const col = rs.map(r => P.colour(r.accent));
  each((n, a, b, cw, ch) => { if (n >= 0) { x.fillStyle = `#${col[n]}`; x.fillRect(a, b, cw, ch); } });
  x.textAlign = 'center'; x.textBaseline = 'middle';
  rs.forEach((r, i) => {
    const small = Math.min(r.w, r.l) * k / px, [cx, cz] = at[i], named = nameLines(x, px, r, k);
    const size = named ? named.size : Math.max(9, Math.min(15, small * .7)), text = named ? named.lines : [String(i + 1)];
    const n = parseInt(col[i], 16), dark = .3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255) > 140;
    x.font = `600 ${size * px}px "Chakra Petch",sans-serif`;
    x.lineWidth = 2.5 * px; x.lineJoin = 'round'; x.strokeStyle = dark ? '#ffffff90' : '#000000b0'; 
    const y = n => cz * k + (n - (text.length - 1) / 2) * size * 1.1 * px;
    text.forEach((t, n) => x.strokeText(t, cx * k, y(n)));
    x.fillStyle = dark ? '#111' : '#fff'; text.forEach((t, n) => x.fillText(t, cx * k, y(n)));
    if (r.changed) {
      const half = x.measureText(text[0]).width / 2;
      x.beginPath(); x.arc(cx * k + half + 4 * px, y(0) - size * px * .45, 2.6 * px, 0, 7); x.fillStyle = '#ffd84a'; x.fill();
      x.lineWidth = px; x.strokeStyle = '#000'; x.stroke();
    }
  });
}
// a room's name on the map, on as many lines as it takes at 11 pixels down to 9; null where it doesn't fit (it has its number, then)
function nameLines(x, px, r, k) {
  const wide = r.w * k - 5 * px, high = r.l * k - 3 * px, words = r.name.split(' ');
  for (const size of [12, 11, 10, 9]) {
    x.font = `600 ${size * px}px "Chakra Petch",sans-serif`;
    const lines = [words[0]];
    for (const w of words.slice(1)) { const t = `${lines.at(-1)} ${w}`; if (x.measureText(t).width <= wide) lines[lines.length - 1] = t; else lines.push(w); }
    if (lines.every(l => x.measureText(l).width <= wide) && lines.length * size * 1.1 * px <= high) return { size, lines };
  }
  return null;
}
// buttons that pick more than one room; of: the room whose kind counts
function more(of, all, mark) {
  const like = of ? rooms().filter(r => r.kind === of.kind) : [];
  return [tab('Whole floor', false, 'whole', () => { mark(all); draw(); P.drawView(); }, 'Every room of this floor'),
    like.length > 1 ? tab(`Same kind (${like.length})`, false, 'kind', () => { mark(like); draw(); P.drawView(); }, `Every ${of.kind} on this floor`) : null];
}
function picks() {
  const r = chosen()[0]; if (!rooms().length) return null;
  return el('div', { className: 'presets' }, tab('Pick several', several, 'several', () => { several = !several; if (!several && r) picked = new Set([r.orig]); draw(); P.drawView(); }, 'Clicks add rooms and take them away (or hold Ctrl)'),
    ...more(r, rooms(), rs => { picked = new Set(rs.map(q => q.orig)); hall = shut = false; }));
}

// ---------------------------------------------------------------- copying a look
function copyBar() {
  const n = copy.to.size, other = rs => rs.filter(r => targetKey(r) !== targetKey(copy.from));
  const go = () => {
    const c = copy, to = groups.flatMap(g => g.rooms).filter(r => c.to.has(targetKey(r)));
    copy = null;
    op({ do: 'look', rooms: to.map(ref), accent: c.from.accent, bar: c.from.bar, floor: c.from.floor, piece: c.from.piece });
  };
  return el('div', { className: 'red' }, el('b', { textContent: `Copy the look of ${copy.from.name}` }),
    el('small', { textContent: `Its colours, floor${copy.from.piece !== undefined ? ' and centrepiece' : ''}. Click the rooms that should have it, on any floor.` }),
    el('div', { className: 'presets' }, ...more(copy.from, rooms(), rs => { for (const r of other(rs)) copy.to.add(targetKey(r)); })),
    el('div', { className: 'presets' }, el('button', { type: 'button', className: 'chip go', textContent: n ? `Copy to ${n} room${n > 1 ? 's' : ''}` : 'Copy', disabled: !n, 'data-k': 'copygo', onclick: go }),
      tab('Cancel', false, 'copyno', () => { copy = null; draw(); P.drawView(); })));
}

// ---------------------------------------------------------------- the editor
const line = (label, ...x) => el('div', { className: 'rln' }, el('span', { textContent: label }), ...x);
function sizeBoxes(k, what, want, w, l, least, save) {
  const num = (side, cur, label) => el('input', { type: 'number', min: String(least), max: String(MAX_PLOT), step: '1', className: 'rszn', value: want?.[side] || '', placeholder: String(cur), 'aria-label': `${label} ${what}`, 'data-k': `${k}${side}`,
    onchange: e => save({ [side]: Math.max(0, +e.target.value || 0) }),
    onfocus: () => { if ((k === 'b') !== focusBuilding) { focusBuilding = k === 'b'; P.drawView(); } },
    onblur: () => { if (focusBuilding) { focusBuilding = false; P.drawView(); } } });
  return el('div', { className: 'rsz' }, num('w', w, 'Width inside'), '×', num('l', l, 'Length inside'),
    want ? el('button', { type: 'button', className: 'rszx', textContent: '↺', title: k === 'a' ? 'No size for all rooms' : 'Size as laid out', 'aria-label': `${k === 'a' ? 'No size' : 'Size as laid out'} ${what}`, 'data-k': `${k}x`, onclick: () => save({ w: 0, l: 0 }) }) : null);
}
const note = t => t ? el('small', { className: 'rsznote', textContent: t }) : null;
function editor() {
  if (hall) return hallEditor();
  const rs = chosen(), r = rs[0]; if (!r) return null;
  const many = rs.length > 1, to = rs.map(ref), what = many ? `for ${rs.length} rooms` : `for ${r.name}`;
  const same = fn => rs.every(q => fn(q) === fn(r));
  const key = b => b && `${b.id}:${b.meta | 0}:${b.glow ? 1 : 0}`;
  const block = (which, label) => {
    const one = same(q => key(q[which]));
    return line(label, el('button', { type: 'button', className: 'rbk', 'aria-label': `${label} ${what}`, 'data-k': which, title: one ? P.label(r[which]) : 'Different blocks',
      onclick: () => P.openPicker(`${label}: ${many ? `${rs.length} rooms` : r.name}`, r[which], b => op({ do: 'block', which, ref: b, rooms: to })) },
      ...(one ? [P.swatch(r[which])] : rs.slice(0, 3).map(q => P.swatch(q[which]))), el('span', { textContent: one ? P.label(r[which]) : 'Mixed' })));
  };
  const size = rs.filter(q => q.sizable), out = [];
  if (size.length) {
    const q0 = size[0], eq = fn => size.every(q => fn(q) === fn(q0)) ? fn(q0) : '', szTo = size.map(ref);
    const want = size.some(q => q.want) ? { w: eq(q => q.want?.w || 0), l: eq(q => q.want?.l || 0) } : null;
    out.push(line('Size inside', sizeBoxes('s', what, want, eq(q => q.w) || '…', eq(q => q.l) || '…', 3, v => op({ do: 'size', ...v, rooms: szTo }))));
    if (!many) out.push(note(r.note));
  } else out.push(line('Size inside', el('span', { textContent: many ? 'As laid out' : `${r.w} × ${r.l}` })));
  // the building it is in, whose size its front room keeps
  const b = !many && r.front && rooms().find(q => q.orig === r.front)?.building;
  if (b) out.push(line('Its building', sizeBoxes('b', `for building ${b.name}`, b.want, b.w, b.l, 5, v => op({ do: 'bsize', f: r.f, name: b.name, ...v }))), el('small', { textContent: b.size }), note(b.note));
  return el('div', { className: 'red' },
    many ? el('b', { textContent: `${rs.length} rooms` }) : el('input', { className: 'rname', value: r.name, maxLength: 60, 'aria-label': 'Room name', 'data-k': 'name', title: 'Click to rename; empty goes back to its first name', onchange: e => op({ do: 'rename', f: r.f, name: r.name, orig: r.orig, value: e.target.value }) }),
    el('div', { className: 'rpics' }, ...['floor', 'piece', 'fit'].filter(usable).map(k => {
      const now = value(k), c = choices(k).find(c => c[0] === now), word = now === '~' ? 'Mixed' : !c ? 'Pick one…' : now ? c[1] : 'As building';
      return el('button', { type: 'button', className: 'rpic', 'data-k': k, 'aria-label': `${GAL[k]} ${what}: ${word}`, 'aria-current': String(!win.hidden && gal === k), title: c ? c[1] : '', onclick: () => openGallery(k) },
        picture(c || (k === 'fit' ? ['', '', 'choices/padSize-auto'] : null)), el('span', { textContent: k === 'fit' ? 'Machine' : GAL[k] }), el('small', { textContent: word }));
    })),
    block('accent', 'Accent'), block('bar', 'Light bars'), ...out,
    el('div', { className: 'presets' },
      el('button', { type: 'button', className: 'chip', textContent: many ? 'Reset these rooms' : 'Reset this room', disabled: !rs.some(q => q.changed), 'data-k': 'clear', title: 'Back to the building\'s settings and the first name', onclick: () => op({ do: 'clear', rooms: to }) }),
      many ? null : tab('Copy look to…', false, 'copy', () => { copy = { from: r, to: new Set() }; draw(); P.drawView(); }, 'Give other rooms its colours, floor and centrepiece')));
}

// the corridors and tunnels: a pair of colours for all of them, on every floor
function hallEditor() {
  const h = halls(), block = (which, label) => line(label, el('button', { type: 'button', className: 'rbk', 'aria-label': `${label} for ${h.name.toLowerCase()}`, 'data-k': which, title: P.label(h[which]),
    onclick: () => P.openPicker(`${label}: ${h.name}`, h[which], b => op({ do: 'halls', which, ref: b })) }, P.swatch(h[which]), el('span', { textContent: P.label(h[which]) })));
  return el('div', { className: 'red' }, el('b', { textContent: h.name }), el('small', { textContent: h.changed ? 'All of them, on every floor.' : 'All of them, on every floor. They have the core\'s colours until you choose others.' }),
    block('accent', 'Accent'), block('bar', 'Light bars'),
    el('div', { className: 'presets' }, el('button', { type: 'button', className: 'chip', textContent: 'Reset', disabled: !h.changed, 'data-k': 'clear', title: 'Back to the core\'s colours', onclick: () => op({ do: 'halls' }) })));
}

// ---------------------------------------------------------------- the gallery: a floor, a centrepiece or a machine to fit, as pictures
const GAL = { floor: 'Floor', piece: 'Centrepiece', fit: 'Fit a machine' };
const HELP = { floor: 'The floor design of the rooms picked.', piece: 'What stands in the middle of the rooms picked.', fit: 'A size that holds the multiblock with room for hatches and walkways.' };
const choices = k => k === 'floor' ? floorChoices(P.S) : k === 'piece' ? pieceChoices(P.S) : fitChoices();
const sizable = () => chosen().filter(r => r.sizable);
const usable = k => k === 'fit' ? sizable().length > 0 : k === 'piece' ? chosen()[0]?.piece !== undefined : chosen().length > 0;
// what the rooms picked share, or '~'
function value(k) {
  const vs = k === 'fit' ? sizable().map(r => r.want && r.want.w === r.want.l ? String(r.want.w) : '') : chosen().map(r => r[k]);
  return vs.every(v => v === vs[0]) ? vs[0] : '~';
}
const address = c => c && (c[2].startsWith('own-') ? P.ownPicture(c[2]) : `img/${c[2]}.webp`);
const picture = c => { const u = address(c); return u ? el('img', { className: 'ex', src: u, alt: '', loading: 'lazy', decoding: 'async' }) : el('span', { className: 'ex' }); };
function gallery() {
  win = el('div', { className: 'win dgal', id: 'roomWin', role: 'dialog', 'aria-label': 'Choices for a room', hidden: true });
  win.dataset.pnl = 'rooms';
  win.innerHTML = '<div class="wh"><h2></h2><button type="button" class="x" data-close aria-label="Close">×</button></div>'
    + `<div class="dgf" hidden><input type="search" placeholder="Find…" aria-label="Find a centrepiece">${['', ...PIECE_FAMILIES].map(f => `<button type="button" class="chip" data-fam="${f}">${f || 'All'}</button>`).join('')}</div>`
    + '<div class="wb"><p class="hint"></p><div class="shots"></div><p class="hint" hidden>No choice by that name.</p></div>';
  document.body.append(win);
  win.fit = keepInside(win);
  win.querySelector('.dgf input').addEventListener('input', e => { look = e.target.value; paintGallery(); });
  win.addEventListener('click', e => {
    const b = e.target.closest('[data-v],[data-fam]'); if (!b) return;
    if ('fam' in b.dataset) { fam = b.dataset.fam; paintGallery(); return; }
    const v = b.dataset.v;
    if (gal === 'fit') op({ do: 'size', w: +v, l: +v, rooms: sizable().map(ref) }); else op({ do: gal, value: v, rooms: chosen().map(ref) });
  });
  new MutationObserver(() => { if (win.hidden) for (const b of document.querySelectorAll('.rpic')) b.setAttribute('aria-current', 'false'); }).observe(win, { attributes: true, attributeFilter: ['hidden'] });
}
function openGallery(k) {
  if (gal !== k) { look = fam = ''; win.querySelector('.dgf input').value = ''; win.querySelector('.wb').scrollTop = 0; }
  gal = k;
  if (win.hidden) P.openWin(win.id);
  draw();
}
function paintGallery() {
  if (!win || win.hidden) return;
  if (copy || !usable(gal)) { win.hidden = true; return; }
  const rs = gal === 'fit' ? sizable() : chosen(), now = value(gal), many = gal === 'piece', w = look.trim().toLowerCase(), [about, none] = win.querySelectorAll('.hint'), box = win.querySelector('.shots');
  win.querySelector('.wh h2').textContent = `${GAL[gal]}: ${rs.length > 1 ? `${rs.length} rooms` : rs[0].name}`;
  win.querySelector('.dgf').hidden = !many;
  for (const b of win.querySelectorAll('[data-fam]')) b.setAttribute('aria-pressed', String(b.dataset.fam === fam));
  about.textContent = HELP[gal];
  fill(box, choices(gal).filter(c => !many || (!fam || c[3] === fam || c[1].startsWith(fam)) && `${c[3]} ${c[1]}`.toLowerCase().includes(w))
    .map(c => `<button type="button" class="shot" data-v="${esc(c[0])}" data-f="${esc(c[0])}"><img class="ex" src="${esc(address(c))}" alt="" loading="lazy" decoding="async"><span>${esc(c[1])}</span></button>`).join(''));
  for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.v === now));
  none.hidden = !!box.children.length;
  win.fit();
}
// another panel is shown: the gallery goes with this one
export function roomsShown() { if (win && document.querySelector('.pnl[data-pnl="rooms"]').hidden) win.hidden = true; }

// the courtyards with a way in, on the ground floor: a look of its own for each
function courtyards() {
  const list = groups[floor]?.f ? [] : yardRows(P.S, P.plan.lays[0]);
  if (!list.length) return null;
  return el('div', { className: 'red' }, el('b', { textContent: 'Courtyards' }), ...list.map(y => {
    const s = el('select', { 'aria-label': `Look of the ${y.name} courtyard`, 'data-k': `yard:${y.name}`, onchange: () => op({ do: 'yard', name: y.name, value: s.value }) }, ...YARD_LOOKS.map(([v, l]) => new Option(l, v)));
    s.value = y.look;
    return line(y.name, s);
  }));
}

// one size for all rooms: a least size (smaller rooms grow to it, as far as the plot allows; larger ones keep theirs;
// a room's own size comes first), in the settings for all rooms
function allRooms() {
  const row = document.getElementById('allRooms');
  row.hidden = !roomsSizable(P.S);
  if (row.hidden) return;
  const box = row.querySelector('.rall'), had = box.contains(document.activeElement) ? document.activeElement.dataset.k : null;
  box.replaceChildren(...[sizeBoxes('a', 'for all rooms', P.S.allRoomSize, 'any', 'any', 3, v => op({ do: 'allsize', ...v })), note(allRoomsNote(P.S, P.plan.lays))].filter(Boolean));
  if (had) box.querySelector(`[data-k="${had}"]`)?.focus({ preventScroll: true });
}
// the rooms' names for the setting finder
export const roomNames = () => groups.flatMap(g => g.rooms.map(r => ({ name: r.name, f: r.f, floor: groups.length > 1 ? g.label : '' })));
