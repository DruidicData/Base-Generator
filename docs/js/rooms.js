// The Rooms section as data, for the page and the in-game mod (MOD-PLAN.md phase 5): every room of the built plan
// with its size, colours and floor design, floor by floor, and the changes the section makes. Names and colours
// are kept by name; on a floor with its own plan the key carries the floor (pipeline.js roomKey).
import { roomKey as rk, ACCENT_SEQ, blockInfo } from './pipeline.js';
import { FLOOR_DESIGNS } from './floors.js';
import { ROOM_PIECES } from './pieces.js';
import { ownOptions } from './ownpieces.js';
import { YARD_LOOKS, yardKey, yardRows, HALLS } from './yards.js';
import { withDetails } from './themesets.js';
import { FAMILY, FAMILIES } from './detailmenu.js';
import { MAX_PLOT, roomsSizable, OUT, WALL, DOOR, COURT } from './layout.js';
import { turnPoint, turnedSize } from './turn.js';

// the floor designs a room can have instead of the building's
export const ROOM_FLOORS = [['', 'Floor: as building'], ...FLOOR_DESIGNS.filter(d => d.key !== 'mixed').map(d => [d.key, d.label])];

// the rooms of a built plan (compute()'s plan: lays and accs), floor by floor; a floor repeating the one below
// is left out and the label of the one it repeats says so. Each room: f (its floor), name, orig (its first name),
// size, core, its accent and light-bar blocks (the room's own, or the theme's) and its floor design, its inside
// size as numbers (w, l), the size set for it (want), whether it can be sized and a note on its size. In a
// district, a building of two rooms or more has its own row before its rooms' (building: { name, orig, size, w, l,
// want, note }, on its first room): its inside size, wall to wall, and the size set for it. Also: sid (its number in
// the floor's plan), kind (its first name without a number or a side of the plan, for picking every room like it),
// changed (named or set apart from the base's settings) and, in a district, front (the first name of its building's
// front room, whose row has the building's size)
export function roomRows(S, plan) {
  const LAYS = plan.lays, out = [];
  LAYS.forEach((lay, f) => {
    if (f && lay === LAYS[f - 1]) return;                  // repeats the floor below
    let label = null;
    if (LAYS.length > 1) {
      let last = f; while (last + 1 < LAYS.length && LAYS[last + 1] === lay) last++;
      label = last > f ? `Floors ${f + 1}–${last + 1}` : `Floor ${f + 1}`;
    }
    const acc = plan.accs[f] || [], rooms = [];
    // a district's rooms building by building, each building's front room first
    const bldRooms = new Map();
    if (lay.district) for (const s of lay.spaces) if (s.bld && s.area && s.box && s.kind !== 'corridor' && !s.tower) {
      if (!bldRooms.has(s.bld)) bldRooms.set(s.bld, []);
      bldRooms.get(s.bld).push(s);
    }
    const order = lay.district ? [...lay.spaces].sort((a, b) => (a.bld && bldRooms.has(a.bld) ? lay.spaces.indexOf(bldRooms.get(a.bld)[0]) : lay.spaces.indexOf(a)) - (b.bld && bldRooms.has(b.bld) ? lay.spaces.indexOf(bldRooms.get(b.bld)[0]) : lay.spaces.indexOf(b)) || (!!b.door - !!a.door) || lay.spaces.indexOf(a) - lay.spaces.indexOf(b)) : lay.spaces;
    const headed = new Set(), fronts = new Map();
    for (const s of order) {
      if (s.kind === 'corridor' || !s.area) continue;
      const b = s.box, a = acc[s.id] || {}, ov = S.roomOverrides[rk(f, s.name)] || {};
      const sz = ov.size || {}, W = sz.w | 0, L = sz.l | 0, want = (W || L) ? { w: W, l: L } : null;
      const w = b.x1 - b.x0 + 1, l = b.z1 - b.z0 + 1, notes = [];
      if (want && S.oddRooms && ((want.w > 0 && !(want.w % 2)) || (want.l > 0 && !(want.l % 2)))) {
        const ww = want.w > 0 ? (want.w % 2 ? want.w : want.w + 1) : w, ll = want.l > 0 ? (want.l % 2 ? want.l : want.l + 1) : l;
        notes.push(`Odd room sizes: built ${ww} × ${ll}`);
      }
      const tw = (lay.sizeTwins || []).find(t => t.name === (s.origName || s.name));
      if (tw) notes.push(`Mirror image of ${tw.of}: same size`);
      const e = (lay.sizeShort || []).find(e => e.name === (s.origName || s.name) && (want || tw || e.all));
      if (e) notes.push(e.all ? `Came out ${e.w} × ${e.l}: short of the size for all rooms` : `Came out ${e.w} × ${e.l}: the plot can't grow to fit it here`);
      const took = (lay.sizeRemoved || []).filter(x => x.for === (s.origName || s.name)).map(x => x.name);
      if (took.length) notes.push(`Took the place of ${took.join(', ')}: the plot is at its ${MAX_PLOT}-block limit`);
      let building = null;
      const br = s.bld && bldRooms.get(s.bld);
      if (br && br.length > 1 && roomsSizable(S) && !headed.has(s.bld)) {
        headed.add(s.bld);
        const main = br.find(q => q.door) || br[0], bov = S.roomOverrides[rk(f, main.name)] || {}, bz = bov.bsize || {};
        const bW = bz.w | 0, bL = bz.l | 0, bwant = (bW || bL) ? { w: bW, l: bL } : null;
        const w = Math.max(...br.map(q => q.box.x1)) - Math.min(...br.map(q => q.box.x0)) + 1;
        const l = Math.max(...br.map(q => q.box.z1)) - Math.min(...br.map(q => q.box.z0)) + 1, bn = [];
        const orig = main.origName || main.name;
        if (bwant && S.oddRooms && ((bW > 0 && !(bW % 2)) || (bL > 0 && !(bL % 2)))) bn.push(`Odd room sizes: built ${bW > 0 ? (bW % 2 ? bW : bW + 1) : w} × ${bL > 0 ? (bL % 2 ? bL : bL + 1) : l}`);
        const btw = (lay.bldTwins || []).find(t => t.name === orig);
        if (btw) bn.push(`Mirror image of ${btw.of}'s building: same size`);
        const bs = (bwant || btw) && (lay.bldShort || []).find(e => e.name === orig);
        if (bs) bn.push(`Came out ${bs.w} × ${bs.l}: there isn't room for it here`);
        fronts.set(s.bld, s.origName || s.name);
        building = { name: main.name, orig, size: `${w} × ${l} inside · ${br.length} rooms`, w, l, want: bwant, note: bn.length ? bn.join(' · ') : null };
      }
      rooms.push({ f, name: s.name, orig: s.origName || s.name, ...(building ? { building } : {}), size: `${w} × ${l} inside${s.kind === 'hub' ? ' · core' : ''}`,
        accent: a.accent || S.palette.accent, bar: a.bar || S.palette.bar, floor: ov.floor || '', ...(S.fineDetail === 'tiles' && { piece: ov.piece || '' }),
        sid: lay.spaces.indexOf(s), kind: kindOf(s.origName || s.name), changed: (s.origName || s.name) !== s.name || Object.keys(ov).some(k => k !== 'bsize'),
        ...(fronts.has(s.bld) ? { front: fronts.get(s.bld) } : {}),
        w, l, want, sizable: !s.tower && !s.stairTower && roomsSizable(S), note: notes.length ? notes.join(' · ') : null });
    }
    out.push({ f, label, rooms, halls: hallRow(S, lay, acc) });
  });
  return out;
}

// a floor's corridors and tunnels, all of them as one row: how many, their two colours, and whether those are their own
// (else the core's); null for a floor with none
function hallRow(S, lay, acc) {
  const all = lay.spaces.filter(s => s.kind === 'corridor' && s.area > 0), a = acc[all[0]?.id] || {}, own = S.roomOverrides[HALLS] || {};
  const tubes = all.filter(s => s.bridge && s.spoke).length;
  return all.length ? { name: tubes === all.length ? 'Tunnels' : tubes ? 'Corridors and tunnels' : 'Corridors', n: all.length, accent: a.accent || S.palette.accent, bar: a.bar || S.palette.bar, changed: !!(own.accent || own.bar) } : null;
}

// what a room's first name says it is: "Lobby 3" a Lobby, "North-West Room 2" a Room
export const kindOf = name => name.replace(/ \d+$/, '').replace(/^(North|South|East|West)(-(East|West))? (?=.)/, '');

// a floor's plan as rectangles, for the small map in the Rooms section: { w, l, rects, at }. rects: [what, x, z, w, l]
// one after another, what being a room's place in `rooms` (a group's of roomRows) or one of MAP; at: a point of each
// room for its number. Cut down to what is built, whose corner is (x, z) of the plan. q: turned that many quarters
// clockwise, as the base is placed
export const MAP = { wall: -1, door: -2, floor: -3, court: -4 };
export function floorMap(lay, rooms, q = 0) {
  const { W, L, type, sid } = lay, of = new Map(rooms.map((r, i) => [r.sid, i]));
  let x0 = W, x1 = -1, z0 = L, z1 = -1;
  for (let i = 0; i < W * L; i++) if (type[i] !== OUT) {
    const x = i % W, z = (i / W) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  if (x1 < 0) return { x: 0, z: 0, w: 0, l: 0, rects: [], at: [] };
  const what = (x, z) => {
    const i = x + z * W, t = type[i];
    return t === OUT ? null : t === WALL ? MAP.wall : t === DOOR ? MAP.door : of.get(sid[i]) ?? (t === COURT ? MAP.court : MAP.floor);
  };
  // runs along each row, joined to the same run of the row before
  const out = [];
  let above = new Map();
  for (let z = z0; z <= z1; z++) {
    const row = new Map();
    for (let x = x0; x <= x1;) {
      const c = what(x, z), s = x;
      while (x <= x1 && what(x, z) === c) x++;
      if (c === null) continue;
      const k = `${c},${s},${x}`;
      let r = above.get(k);
      if (r) r[4]++; else out.push(r = [c, s - x0, z - z0, x - s, 1]);
      row.set(k, r);
    }
    above = row;
  }
  // the middle of a room's box, or its nearest block to that
  const at = rooms.map((r, n) => {
    const b = lay.spaces[r.sid].box, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
    if (what(Math.floor(cx), Math.floor(cz)) === n) return [cx - x0 + .5, cz - z0 + .5];
    let best = null, d = Infinity;
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      const q = (x - cx) ** 2 + (z - cz) ** 2;
      if (q < d && what(x, z) === n) { d = q; best = [x - x0 + .5, z - z0 + .5]; }
    }
    return best || [cx - x0 + .5, cz - z0 + .5];
  });
  const w = x1 - x0 + 1, l = z1 - z0 + 1;
  // a box after the turn: its corner is the least of two opposite corners'
  const turned = (x, z, bw, bl, W, L) => {
    const [ax, az] = turnPoint(x, z, W, L, q), [bx, bz] = turnPoint(x + bw - 1, z + bl - 1, W, L, q);
    return [Math.min(ax, bx), Math.min(az, bz), ...turnedSize(bw, bl, q)];
  };
  const [x, z, tw, tl] = turned(x0, z0, w, l, W, L);
  return { x, z, w: tw, l: tl, rects: out.flatMap(([c, ...b]) => [c, ...turned(...b, w, l)]),
    at: at.map(([a, b]) => turnPoint(a - .5, b - .5, w, l, q).map(v => v + .5)) };
}

// One change in the Rooms section, by the page and the mod alike: op = { do, ... }, false if there is no such change.
//   to one room (f, name) or to several (rooms: [{ f, name, orig }]):
//     block { which: 'accent'|'bar', ref } · floor { value } · piece { value } · size { w, l } (either left out: that side
//     stays as set for each room; 0: as laid out) · look { accent, bar, floor, piece } (another room's look, whole)
//     · clear (back to the base's settings and the first name; a building's size stays)
//   to one room: rename { orig, value } · bsize { w, l } (its building's size)
//   to the corridors and tunnels: halls { which: 'accent'|'bar', ref } (no ref: both back to the core's colours)
//   to all: allsize { w, l } · recolor { rot } · reset
//   to a courtyard (name): yard { value } (its own look, '' for the building's)
export function changeRooms(S, op) {
  const list = op.rooms?.length ? op.rooms : [{ f: op.f, name: op.name, orig: op.orig }];
  const own = r => S.roomOverrides[rk(r.f | 0, r.name)] || {}, size = now => [op.w ?? now?.w, op.l ?? now?.l];
  const each = fn => { for (const r of list) fn(r.f | 0, r.name, r); return true; };
  switch (op.do) {
    case 'rename': renameRoom(S, op.f | 0, op.name, op.orig, op.value); return true;
    case 'block': return (op.which === 'accent' || op.which === 'bar') && !!op.ref?.id && each((f, n) => setRoomBlock(S, f, n, op.which, op.ref));
    case 'floor': return each((f, n) => setRoomFloor(S, f, n, op.value || ''));
    case 'piece': return each((f, n) => setRoomPiece(S, f, n, op.value || ''));
    case 'size': return each((f, n, r) => setRoomSize(S, f, n, ...size(own(r).size)));
    case 'look': return !!(op.accent?.id && op.bar?.id) && each((f, n) => {
      setRoomBlock(S, f, n, 'accent', op.accent); setRoomBlock(S, f, n, 'bar', op.bar);
      setRoomFloor(S, f, n, op.floor || ''); if (op.piece !== undefined) setRoomPiece(S, f, n, op.piece);
    });
    case 'clear': return each((f, n, r) => {
      const { bsize } = own(r), orig = r.orig ?? n;
      delete S.roomOverrides[rk(f, n)]; delete S.roomNames[rk(f, orig)];
      if (bsize) S.roomOverrides[rk(f, orig)] = { bsize };
    });
    case 'bsize': setBuildingSize(S, op.f | 0, op.name, ...size(own(op).bsize)); return true;
    case 'allsize': setAllRoomSize(S, ...size(S.allRoomSize)); return true;
    case 'halls':
      if (op.ref?.id && (op.which === 'accent' || op.which === 'bar')) S.roomOverrides[HALLS] = { ...S.roomOverrides[HALLS], [op.which]: op.ref }; else delete S.roomOverrides[HALLS];
      return true;
    case 'yard': setYardLook(S, op.name, op.value || ''); return true;
    case 'recolor': recolorRooms(S, 1 + (Math.abs(op.rot | 0) % recolorTurns)); return true;
    case 'reset': resetRooms(S); return true;
    default: return false;
  }
}

// a room renamed (an empty name, or its first name, goes back to that); its colours follow it
export function renameRoom(S, f, name, orig, value) {
  const v = String(value ?? '').trim() || orig;
  if (v === orig) delete S.roomNames[rk(f, orig)]; else S.roomNames[rk(f, orig)] = v;
  const ov = S.roomOverrides[rk(f, name)]; if (ov) { delete S.roomOverrides[rk(f, name)]; S.roomOverrides[rk(f, v)] = ov; }
}
// a room's accent ('accent') or light bars ('bar') block
export function setRoomBlock(S, f, name, which, ref) {
  S.roomOverrides[rk(f, name)] = { ...(S.roomOverrides[rk(f, name)] || {}), [which]: ref };
}
// a room's own floor design ('' for the building's)
export function setRoomFloor(S, f, name, design) {
  const ov = { ...(S.roomOverrides[rk(f, name)] || {}) };
  if (design) ov.floor = design; else delete ov.floor;
  if (Object.keys(ov).length) S.roomOverrides[rk(f, name)] = ov; else delete S.roomOverrides[rk(f, name)];
}
export const roomPieces = S => [...ROOM_PIECES, ...ownOptions(S)];
// The choices of a floor design, a centrepiece and a machine to fit, with pictures: [value, name, picture, family]. A picture is a file
// in docs/img without its ending, or the key of a piece of your own; "As the building" has the picture of what the building has
const AS = 'As the building';
export const floorChoices = S => ROOM_FLOORS.map(([v, l]) => [v, v ? l : AS, `choices/floorStyle-${v || S.floorStyle}`, '']);
export const pieceChoices = S => {
  const all = withDetails(S).centerpiece, pic = v => /^own-/.test(v) ? v : `details/centerpiece-${v === 'none' ? 'off' : v}`;
  return roomPieces(S).map(([v, l]) => [v, v ? l.replace(FAMILY, '') : AS, pic(v || all || 'off'), FAMILIES.find(f => l.startsWith(`${f}:`)) || '']);
};
export const PIECE_FAMILIES = FAMILIES;
export const fitChoices = () => FIT_MACHINES.map(([n, ex]) => [String(fitMachine(n)), `${ex}: ${fitMachine(n)} × ${fitMachine(n)}`, `choices/padSize-${n}`, '']);
// a room's own centrepiece (LittleTiles only): a piece, a family's mix, 'none', or '' for the building's
export function setRoomPiece(S, f, name, piece) {
  const ov = { ...(S.roomOverrides[rk(f, name)] || {}) };
  if (roomPieces(S).some(([v]) => v && v === piece)) ov.piece = piece; else delete ov.piece;
  if (Object.keys(ov).length) S.roomOverrides[rk(f, name)] = ov; else delete S.roomOverrides[rk(f, name)];
}
// a courtyard's own look ('' for the building's)
export function setYardLook(S, name, look) {
  if (YARD_LOOKS.some(([v]) => v && v === look)) S.roomOverrides[yardKey(name)] = { yard: look }; else delete S.roomOverrides[yardKey(name)];
}
// "Fit a machine" in the Rooms list: a multiblock size (Machine pad size) and the inside size of a room that
// holds it with a one-block border for hatches and walkways 3 wide round it, as Machine pads lays them
export const FIT_MACHINES = [[3, 'Coke Oven, EBF'], [5, 'Pyrolyse Oven'], [7, 'Chemical Plant'], [9, 'Mega Chemical Reactor'], [11, 'Coolant Tower'], [15, 'Fusion Reactor']];
export const fitMachine = n => (n | 0) + 8;
export const fitLabel = ([n, ex]) => `${n} × ${n} (${ex}): ${fitMachine(n)} × ${fitMachine(n)}`;
// the All rooms row's note: how many rooms fell short of the size for all rooms (the notes under the figures list
// them), or null
export function allRoomsNote(S, lays) {
  const short = [...new Set(lays)].reduce((n, l) => n + (l.sizeShort || []).filter(e => e.all).length, 0);
  return S.allRoomSize && short ? `${short} room${short > 1 ? 's' : ''} couldn't reach it, so grew as far as ${short > 1 ? 'they' : 'it'} could: see the notes under the figures` : null;
}
// a room's own size, width × length inside (0 or blank: that way as laid out); both blank clears it
export function setRoomSize(S, f, name, w, l) {
  const v = x => Math.max(0, Math.min(MAX_PLOT, Math.round(+x) || 0));
  const ov = { ...(S.roomOverrides[rk(f, name)] || {}) };
  const W = v(w), L = v(l);
  if (W || L) ov.size = { w: W, l: L }; else delete ov.size;
  if (Object.keys(ov).length) S.roomOverrides[rk(f, name)] = ov; else delete S.roomOverrides[rk(f, name)];
}
// the size for all rooms, width × length inside, on every floor: a least size (a room smaller than it is brought up
// to it, as far as the plot allows; a larger room keeps its size). A room's own size comes first. Both blank clears it
export function setAllRoomSize(S, w, l) {
  const v = x => Math.max(0, Math.min(MAX_PLOT, Math.round(+x) || 0));
  const W = v(w), L = v(l);
  S.allRoomSize = W || L ? { w: W, l: L } : null;
}
// a district building's own size, width × length inside wall to wall (kept on its front room; both blank clears it)
export function setBuildingSize(S, f, name, w, l) {
  const v = x => Math.max(0, Math.min(MAX_PLOT, Math.round(+x) || 0));
  const ov = { ...(S.roomOverrides[rk(f, name)] || {}) };
  const W = v(w), L = v(l);
  if (W || L) ov.bsize = { w: W, l: L }; else delete ov.bsize;
  if (Object.keys(ov).length) S.roomOverrides[rk(f, name)] = ov; else delete S.roomOverrides[rk(f, name)];
}
// Reassign colours: the rooms' accents start further along the colour list (rot from 1 to its length). Colours set
// by hand go; sizes, floors and centrepieces stay
export function recolorRooms(S, rot) {
  S.accentShift = rot;
  for (const [k, { accent, bar, ...rest }] of Object.entries(S.roomOverrides)) if (Object.keys(rest).length) S.roomOverrides[k] = rest; else delete S.roomOverrides[k];
}
export const recolorTurns = ACCENT_SEQ.length;
// Reset all rooms: names, colours, sizes and the rest
export function resetRooms(S) { S.roomOverrides = {}; S.roomNames = {}; S.accentShift = 0; }

// a courtyard's name as it lies on the mod's map, which is turned as the base is placed: "North-West" turned half round is "South-East"
export function turnedName(name, q) {
  const [, ns = '', ew = '', rest] = /^(North|South)?-?(West|East)?(.*)$/.exec(name);
  if (!ns && !ew) return name;
  const [x, z] = turnPoint(ew === 'West' ? 0 : ew ? 2 : 1, ns === 'North' ? 0 : ns ? 2 : 1, 3, 3, q);
  return [['North', '', 'South'][z], ['West', '', 'East'][x]].filter(Boolean).join('-') + rest;
}

// the rooms ready to draw in the mod: each room's blocks with their names and colours, and what the size boxes
// need (choices: the floor designs, centrepieces and machines as the picture menus have theirs (menuform.js), [value, name, what it is,
// picture, family]; yards: the ground floor's courtyards with a way in, and the looks they can have): the size for all rooms and its note (all: null where rooms can't be sized), the machines to fit as
// [label, inside size], and the largest size. Each floor has its map (floorMap)
export function roomsForm(S, cat, plan, storeys) {
  const show = r => { const i = blockInfo(cat, r); return i && { id: i.id, meta: i.meta | 0, glow: !!i.glow, label: i.label, color: i.color }; };
  return { floors: ROOM_FLOORS, pieces: roomPieces(S), choices: Object.fromEntries([['floor', floorChoices(S)], ['piece', pieceChoices(S)], ['fit', fitChoices()]].map(([k, of]) => [k, of.map(([v, l, pic, fam]) => [v, l, '', pic, fam])])), families: PIECE_FAMILIES, yards: { looks: YARD_LOOKS, list: yardRows(S, plan.lays[0]).map(y => ({ ...y, label: turnedName(y.name, S.facing & 3) })) }, perRoom: !!S.perRoom, maxSize: MAX_PLOT,
    fits: FIT_MACHINES.map(m => [fitLabel(m), fitMachine(m[0])]),
    all: roomsSizable(S) ? { want: S.allRoomSize || null, note: allRoomsNote(S, plan.lays) } : null,
    groups: roomRows(S, plan).map(g => ({ label: g.label, y: storeys?.[g.f]?.y | 0, map: floorMap(plan.lays[g.f], g.rooms, S.facing & 3), halls: g.halls && { ...g.halls, accent: show(g.halls.accent), bar: show(g.halls.bar) }, rooms: g.rooms.map(r => ({ ...r, accent: show(r.accent), bar: show(r.bar) })) })) };
}
