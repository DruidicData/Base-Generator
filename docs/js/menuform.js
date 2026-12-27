// The picture menus of Plan, Details and Tiles as data, for the in-game mod to draw (the page draws them itself: detailmenu.js and
// choicemenu.js, whose lists and rules these are). menuForm(S) gives each tab's picture and parts, and every setting in use with its
// choices and the picture of each; menuPick(S, op) changes one as the page does.
import { PANELS, WINDOWS, formState, setSetting } from './settings.js';
import { DRAWN, drawingKey } from './drawing.js';
import { matching, withDetails, themeDetails, SET_KEYS } from './themesets.js';
import * as D from './detailmenu.js';
import * as C from './choicemenu.js';

const HINTS = [...PANELS.flatMap(p => p.groups.flatMap(g => g.items)), ...Object.values(WINDOWS).flatMap(w => w.items)].filter(i => i.type === 'hint');
const HINT_OF = { oddRooms: 'oddHint', moat: 'moatHint', style: 'styleHint' };

// an outline ("M9 45h202v25H9z") as the corners of each of its shapes, curves as short lines
export function corners(path) {
  const shapes = []; let out, x = 0, y = 0, sx = 0, sy = 0;
  for (const [, c, args] of path.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const n = (args.match(/-?[\d.]+/g) || []).map(Number), rel = c === c.toLowerCase(), size = { m: 2, l: 2, h: 1, v: 1, q: 4, z: 0 }[c.toLowerCase()];
    if (size == null) throw new Error(`outline: ${c}`);
    if (!size) { x = sx; y = sy; continue; }
    if (c.toLowerCase() === 'm') shapes.push(out = []);
    for (let i = 0; i < n.length; i += size) {
      const ox = rel ? x : 0, oy = rel ? y : 0;
      if (size === 1) { if (c.toLowerCase() === 'h') x = n[i] + ox; else y = n[i] + oy; }
      else if (size === 2) { x = n[i] + ox; y = n[i + 1] + oy; if (c.toLowerCase() === 'm' && !i) { sx = x; sy = y; } }
      else {
        const [ax, ay, bx, by] = [n[i] + ox, n[i + 1] + oy, n[i + 2] + ox, n[i + 3] + oy];
        for (let k = 1; k < 6; k++) { const t = k / 6, u = 1 - t; out.push([u * u * x + 2 * u * t * ax + t * t * bx, u * u * y + 2 * u * t * ay + t * t * by].map(v => Math.round(v * 10) / 10)); }
        x = bx; y = by;
      }
      out.push([x, y]);
    }
  }
  return shapes;
}
const zones = (art, over) => over.map(id => { const [, , x, y, line] = art.find(a => a[0] === id); return { id, x, y, shapes: corners(line) }; });
const ART = { details: zones(C.BUILDING, C.OVER), tiles: zones(D.ROOM, D.OVER) };
// the two pictures themselves, for tools that draw them
export const SCENES = { building: C.BUILDING, room: D.ROOM };

function menu(S, tab) {
  const tiles = tab === 'tiles', M = tiles ? D : C, V = tiles ? withDetails(S) : S, st = formState(V), own = tiles && V !== S ? formState(S) : st;
  const isNative = k => tiles ? ['range', 'text'].includes(M.ITEMS[k].type) : C.isNative(k);
  const usable = k => tiles ? !(D.OWN.includes(k) ? own : st).hidden[M.ITEMS[k].id] : k === 'style' || C.usable(S, k, st.hidden);
  const check = k => M.ITEMS[k].type === 'check', value = k => check(k) ? String(!!V[k]) : String(V[k] ?? '');
  const on = k => tiles ? !D.SIDE.has(k) && value(k) !== (check(k) ? 'false' : D.PLAIN[k] || 'off') : check(k) ? !!S[k] : !(C.NONE[k] || ['off', 'random']).includes(value(k));
  const split = l => tiles ? [l.replace(D.FAMILY, ''), ''] : C.halves(l);
  const pic = (k, v) => { const f = k !== 'centerpieceAt' && M.pictureOf(k, v);   // (where a centrepiece stands: plain buttons)
    return f ? `${tiles ? 'details' : 'choices'}/${f.replace(/\.webp$/, '')}` : ''; };
  const group = (k, v, l) => k === 'style' ? C.LAYOUTS.find(g => g[1].includes(v))[0] : tiles && ['centerpiece', 'monument'].includes(k) ? D.FAMILIES.find(f => l.startsWith(f + ':')) || '' : '';
  const no = k => st.hideOptions[k] || [];
  const help = k => [M.ITEMS[k].help, ...HINTS.filter(h => (h.for === k || h.id && h.id === HINT_OF[k]) && !st.hidden[h.id]).map(h => st.texts[h.id] ?? h.text)].filter(Boolean).join('\n\n');
  const items = {};
  const add = k => {
    if (items[k]) return;
    const i = items[k] = { label: tiles ? M.ITEMS[k].label : C.label(k), full: M.ITEMS[k].label, help: help(k), check: check(k), value: value(k), on: on(k), locked: (S.locks || []).includes(k) };
    i.choices = M.choicesOf(k, S).filter(([v]) => !no(k).includes(v)).map(([v, l]) => [v, ...split(l), pic(k, v), group(k, v, l)]);
    if (tiles && DRAWN.includes(k) && V[k] === 'own') i.drawing = drawingKey(k);
    i.subs = (M.SUBS[k] || []).filter(s => usable(s) && (!tiles || on(k) || s === 'signText'));
    for (const s of i.subs) if (!isNative(s)) add(s);
  };
  const parts = (tiles ? D.PLACES : C.partsOf(S, tab, st.hidden)).map(p => {
    const keys = p.keys.filter(k => usable(k) && !isNative(k)), counted = keys.filter(k => !tiles || !D.SIDE.has(k));
    keys.forEach(add);
    return { id: p.id, name: p.name, keys, plain: p.keys.filter(k => usable(k) && isNative(k)), n: counted.filter(on).length, of: counted.length, ...(p.tiles && { tiles: p.tiles }) };
  });
  if (tab === 'plan') add('style');
  return { parts, items, ...(ART[tab] && { art: tiles ? 'room' : 'building', zones: ART[tab] }), ...(tiles && { mode: S.fineDetail !== 'tiles' ? 'off' : matching(S) ? 'theme' : 'own', families: D.FAMILIES }) };
}
export const menuForm = S => ({ plan: menu(S, 'plan'), details: menu(S, 'details'), tiles: menu(S, 'tiles') });

// {key, value}: a choice made (one detail of a theme's set: the rest of the set stays, now chosen by hand), or {mode: 'off' | 'theme' | 'own'}
// for the fine detail. Gives whether the plan took it.
export function menuPick(S, op) {
  if (op.mode) return setSetting(S, 'fineDetail', op.mode === 'off' ? 'off' : 'tiles') && (op.mode === 'off' || setSetting(S, 'detailSet', op.mode));
  if (matching(S) && SET_KEYS.includes(op.key)) Object.assign(S, themeDetails(S), { detailSet: 'own' });
  const i = D.ITEMS[op.key] || C.ITEMS[op.key];
  return !!i && setSetting(S, op.key, i.type === 'check' ? String(op.value) === 'true' : op.value);
}
