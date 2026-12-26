// The Rooms section: a small map of one floor (or a short list of its rooms), and one editor for the room or rooms
// picked there. The rows and the changes are rooms.js's, which the in-game mod uses too; app.js gives this what it
// needs of the page (initRooms) and calls renderRooms() after every build.
import { roomRows, floorMap, MAP, changeRooms, allRoomsNote, ROOM_FLOORS, FIT_MACHINES, fitMachine, fitLabel } from './rooms.js';
import { ROOM_PIECES } from './pieces.js';
import { YARD_LOOKS, yardRows } from './yards.js';
import { MAX_PLOT, roomsSizable } from './layout.js';

let P = null;                              // the page: { S, plan, changed, drawView, openPicker, swatch, colour, allRooms }
let groups = [], floor = 0;                // the floors with plans of their own, and the one shown
let picked = new Set(), several = false;   // the rooms picked on it, by first name; clicks add and take away
let copy = null;                           // copying a look: { from: its row, to: Set of 'f|first name' }
let list = false, focusBuilding = false;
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
const chosen = () => rooms().filter(r => picked.has(r.orig));
const ref = r => ({ f: r.f, name: r.name, orig: r.orig });
const targetKey = r => `${r.f}|${r.orig}`;
const op = o => { if (changeRooms(P.S, o)) P.changed(); };

export function initRooms(page) {
  P = page;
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
  press(rooms().find(r => r.name === name), add);
  return true;
}
// a room pressed on the map, in the list or in the plan view
function press(r, add) {
  if (copy) {
    const k = targetKey(r);
    if (k !== targetKey(copy.from)) copy.to.has(k) ? copy.to.delete(k) : copy.to.add(k);
  } else if (add || several) {
    if (!picked.has(r.orig)) picked.add(r.orig); else if (picked.size > 1) picked.delete(r.orig);
  } else picked = new Set([r.orig]);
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
  const top = box.querySelector('.rrows')?.scrollTop || 0;
  allRooms();
  box.replaceChildren(...[floors(), modes(), list ? rows() : canvas(), ...(copy ? [copyBar()] : [picks(), editor(), courtyards()])].filter(Boolean));
  if (map) paint();
  const listed = box.querySelector('.rrows');
  if (listed) {
    listed.scrollTop = top;
    // the first room picked in sight (one picked in the plan view, or found by name)
    const on = listed.querySelector('[aria-pressed=true]');
    if (on && ![...listed.querySelectorAll('[aria-pressed=true]')].some(b => b.offsetTop >= listed.scrollTop + listed.offsetTop && b.offsetTop + b.offsetHeight <= listed.scrollTop + listed.offsetTop + listed.clientHeight)) listed.scrollTop = on.offsetTop - listed.offsetTop - 60;
  }
  if (had) box.querySelector(`[data-k="${CSS.escape(had)}"]`)?.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- the floor, and its rooms
const tab = (text, on, k, onclick, title) => el('button', { type: 'button', className: 'chip', textContent: text, 'aria-pressed': String(on), 'data-k': k, onclick, title });
function floors() {
  if (groups.length < 2) return groups[0]?.label ? el('p', { className: 'hint', textContent: `${groups[0].label} are alike: a change here goes to all of them.` }) : null;
  return el('div', { className: 'presets', role: 'group', 'aria-label': 'Floor' }, ...groups.map((g, i) => tab(g.label, i === floor, `floor${i}`, () => {
    if (i === floor) return;
    floor = i; picked = new Set(); draw(); P.drawView();
  })));
}
function modes() {
  const set = v => () => { list = v; try { localStorage.setItem('gtnh-rooms-list', v ? '1' : '0'); } catch (e) { /* storage blocked */ } draw(); };
  const n = rooms().filter(r => r.changed).length;
  return el('div', { className: 'rmodes' },
    el('div', { className: 'presets', role: 'group', 'aria-label': 'Show the rooms as' }, tab('Map', !list, 'map', set(false)), tab('List', list, 'list', set(true))),
    el('small', { textContent: n ? `● ${n} changed` : '', title: 'Rooms with a name, colour, floor, centrepiece or size of their own' }));
}
const marked = r => copy ? copy.to.has(targetKey(r)) : picked.has(r.orig);
const said = r => `${r.name}, ${r.w} × ${r.l}${r.changed ? ', changed' : ''}`;
function rows() {
  map = null;
  return el('div', { className: 'rrows', role: 'group', 'aria-label': 'Rooms' }, ...rooms().map((r, i) => {
    const b = el('button', { type: 'button', className: 'rrow', 'aria-pressed': String(marked(r)), 'aria-label': said(r), 'data-k': `row:${r.orig}`, onclick: e => press(r, e.ctrlKey || e.metaKey || e.shiftKey) },
      el('i', { textContent: i + 1 }), P.swatch(r.accent), el('span', { textContent: r.name }), el('b', { textContent: r.changed ? '●' : '' }), el('small', { textContent: `${r.w} × ${r.l}` }));
    if (copy && targetKey(copy.from) === targetKey(r)) b.disabled = true;
    return b;
  }));
}
function canvas() {
  const g = groups[floor];
  if (!g) { map = null; return null; }
  const c = el('canvas', { className: 'rmap', role: 'img', 'aria-label': `Map of the floor: ${rooms().length} rooms. Use List to pick them with the keyboard.` });
  map = { ...floorMap(P.plan.lays[g.f], g.rooms), c };
  if (!map.w) { map = null; return null; }
  const at = e => {
    const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * map.w, z = (e.clientY - b.top) / b.height * map.l, q = map.rects;
    for (let i = 0; i < q.length; i += 5) if (q[i] >= 0 && x >= q[i + 1] && x < q[i + 1] + q[i + 3] && z >= q[i + 2] && z < q[i + 2] + q[i + 4]) return q[i];
    return -1;
  };
  c.addEventListener('click', e => { const r = rooms()[at(e)]; if (r) press(r, e.ctrlKey || e.metaKey || e.shiftKey); });
  c.addEventListener('pointermove', e => { const i = at(e), r = rooms()[i]; c.title = r ? `${i + 1}. ${said(r)}` : ''; c.style.cursor = r ? 'pointer' : ''; });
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
  const px = c.width / css, on = new Set(rs.flatMap((r, i) => marked(r) ? [i] : []));   // canvas dots to a page pixel
  // the picked rooms' outline: their shape a little larger, in yellow, under everything
  each((n, a, b, cw, ch) => { if (n < 0) { x.fillStyle = MAPC[n]; x.fillRect(a, b, cw, ch); } });
  const ring = Math.max(k, 3 * px);
  x.fillStyle = '#ffd84a'; each((n, a, b, cw, ch) => { if (on.has(n)) x.fillRect(a - ring, b - ring, cw + 2 * ring, ch + 2 * ring); });
  const from = copy ? rs.findIndex(r => targetKey(r) === targetKey(copy.from)) : -1;
  if (from >= 0) x.fillStyle = '#ffffff', each((n, a, b, cw, ch) => { if (n === from) x.fillRect(a - ring, b - ring, cw + 2 * ring, ch + 2 * ring); });
  const col = rs.map(r => P.colour(r.accent));
  each((n, a, b, cw, ch) => { if (n >= 0) { x.fillStyle = `#${col[n]}`; x.fillRect(a, b, cw, ch); } });
  x.textAlign = 'center'; x.textBaseline = 'middle';
  rs.forEach((r, i) => {
    const small = Math.min(r.w, r.l) * k / px, size = Math.max(9, Math.min(15, small * .7)), [cx, cz] = at[i];
    const n = parseInt(col[i], 16), dark = .3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255) > 140;
    x.font = `600 ${size * px}px "Chakra Petch",sans-serif`;
    x.lineWidth = 2.5 * px; x.lineJoin = 'round'; x.strokeStyle = dark ? '#ffffff90' : '#000000b0'; x.strokeText(i + 1, cx * k, cz * k);
    x.fillStyle = dark ? '#111' : '#fff'; x.fillText(i + 1, cx * k, cz * k);
    if (r.changed) {
      const half = x.measureText(String(i + 1)).width / 2;
      x.beginPath(); x.arc(cx * k + half + 4 * px, cz * k - size * px * .45, 2.6 * px, 0, 7); x.fillStyle = '#ffd84a'; x.fill();
      x.lineWidth = px; x.strokeStyle = '#000'; x.stroke();
    }
  });
}
// buttons that pick more than one room; of: the room whose kind counts
function more(of, all, mark) {
  const like = rooms().filter(r => r.kind === of.kind);
  return [tab('Whole floor', false, 'whole', () => { mark(all); draw(); P.drawView(); }, 'Every room of this floor'),
    like.length > 1 ? tab(`Same kind (${like.length})`, false, 'kind', () => { mark(like); draw(); P.drawView(); }, `Every ${of.kind} on this floor`) : null];
}
function picks() {
  const r = chosen()[0]; if (!r) return null;
  return el('div', { className: 'presets' }, tab('Pick several', several, 'several', () => { several = !several; if (!several) picked = new Set([r.orig]); draw(); P.drawView(); }, 'Clicks add rooms and take them away (or hold Ctrl)'),
    ...more(r, rooms(), rs => { picked = new Set(rs.map(q => q.orig)); }));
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
  const select = (k, label, opts) => {
    const one = same(q => q[k]);
    const s = el('select', { 'aria-label': `${label} ${what}`, 'data-k': k, onchange: () => { if (s.value !== '~') op({ do: k, value: s.value, rooms: to }); } },
      one ? null : new Option('Mixed', '~'), ...opts.map(([v, l]) => new Option(v ? l : 'As the building', v)));
    s.value = one ? r[k] : '~';
    return line(label, s);
  };
  const size = rs.filter(q => q.sizable), out = [];
  if (size.length) {
    const q0 = size[0], eq = fn => size.every(q => fn(q) === fn(q0)) ? fn(q0) : '', szTo = size.map(ref);
    const want = size.some(q => q.want) ? { w: eq(q => q.want?.w || 0), l: eq(q => q.want?.l || 0) } : null;
    const fit = el('select', { 'aria-label': `Fit a machine ${what}`, 'data-k': 'fit', title: 'A size that holds the multiblock with room for hatches and walkways',
      onchange: () => { if (fit.value) { const v = fitMachine(fit.value); op({ do: 'size', w: v, l: v, rooms: szTo }); } } }, new Option('A machine…', ''), ...FIT_MACHINES.map(m => new Option(fitLabel(m), String(m[0]))));
    out.push(line('Size inside', sizeBoxes('s', what, want, eq(q => q.w) || '…', eq(q => q.l) || '…', 3, v => op({ do: 'size', ...v, rooms: szTo }))), line('Or fit', fit));
    if (!many) out.push(note(r.note));
  } else out.push(line('Size inside', el('span', { textContent: many ? 'As laid out' : `${r.w} × ${r.l}` })));
  // the building it is in, whose size its front room keeps
  const b = !many && r.front && rooms().find(q => q.orig === r.front)?.building;
  if (b) out.push(line('Its building', sizeBoxes('b', `for building ${b.name}`, b.want, b.w, b.l, 5, v => op({ do: 'bsize', f: r.f, name: b.name, ...v }))), el('small', { textContent: b.size }), note(b.note));
  return el('div', { className: 'red' },
    many ? el('b', { textContent: `${rs.length} rooms` }) : el('input', { className: 'rname', value: r.name, maxLength: 60, 'aria-label': 'Room name', 'data-k': 'name', title: 'Click to rename; empty goes back to its first name', onchange: e => op({ do: 'rename', f: r.f, name: r.name, orig: r.orig, value: e.target.value }) }),
    block('accent', 'Accent'), block('bar', 'Light bars'), select('floor', 'Floor', ROOM_FLOORS),
    r.piece !== undefined ? select('piece', 'Centrepiece', ROOM_PIECES) : null, ...out,
    el('div', { className: 'presets' },
      el('button', { type: 'button', className: 'chip', textContent: many ? 'Reset these rooms' : 'Reset this room', disabled: !rs.some(q => q.changed), 'data-k': 'clear', title: 'Back to the building\'s settings and the first name', onclick: () => op({ do: 'clear', rooms: to }) }),
      many ? null : tab('Copy look to…', false, 'copy', () => { copy = { from: r, to: new Set() }; draw(); P.drawView(); }, 'Give other rooms its colours, floor and centrepiece')));
}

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
