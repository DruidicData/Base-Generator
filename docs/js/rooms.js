// The Rooms section as data, for the page and the in-game mod (MOD-PLAN.md phase 5): every room of the built plan
// with its size, colours and floor design, floor by floor, and the changes the section makes. Names and colours
// are kept by name; on a floor with its own plan the key carries the floor (pipeline.js roomKey).
import { roomKey as rk, ACCENT_SEQ, blockInfo } from './pipeline.js';
import { FLOOR_DESIGNS } from './floors.js';
import { ROOM_PIECES } from './pieces.js';
import { MAX_PLOT, roomsSizable } from './layout.js';

// the floor designs a room can have instead of the building's
export const ROOM_FLOORS = [['', 'Floor: as building'], ...FLOOR_DESIGNS.filter(d => d.key !== 'mixed').map(d => [d.key, d.label])];

// the rooms of a built plan (compute()'s plan: lays and accs), floor by floor; a floor repeating the one below
// is left out and the label of the one it repeats says so. Each room: f (its floor), name, orig (its first name),
// size, core, its accent and light-bar blocks (the room's own, or the theme's) and its floor design, its inside
// size as numbers (w, l), the size set for it (want), whether it can be sized and a note on its size. In a
// district, a building of two rooms or more has its own row before its rooms' (building: { name, orig, size, w, l,
// want, note }, on its first room): its inside size, wall to wall, and the size set for it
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
    const headed = new Set();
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
        building = { name: main.name, orig, size: `${w} × ${l} inside · ${br.length} rooms`, w, l, want: bwant, note: bn.length ? bn.join(' · ') : null };
      }
      rooms.push({ f, name: s.name, orig: s.origName || s.name, ...(building ? { building } : {}), size: `${w} × ${l} inside${s.kind === 'hub' ? ' · core' : ''}`,
        accent: a.accent || S.palette.accent, bar: a.bar || S.palette.bar, floor: ov.floor || '', ...(S.fineDetail === 'tiles' && { piece: ov.piece || '' }),
        w, l, want, sizable: !s.tower && !s.stairTower && roomsSizable(S), note: notes.length ? notes.join(' · ') : null });
    }
    out.push({ label, rooms });
  });
  return out;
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
// a room's own centrepiece (LittleTiles only): a piece, a family's mix, 'none', or '' for the building's
export function setRoomPiece(S, f, name, piece) {
  const ov = { ...(S.roomOverrides[rk(f, name)] || {}) };
  if (ROOM_PIECES.some(([v]) => v && v === piece)) ov.piece = piece; else delete ov.piece;
  if (Object.keys(ov).length) S.roomOverrides[rk(f, name)] = ov; else delete S.roomOverrides[rk(f, name)];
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
// Reassign colours: the rooms' accents start further along the colour list (rot from 1 to its length)
export function recolorRooms(S, rot) { S.accentShift = rot; S.roomOverrides = {}; }
export const recolorTurns = ACCENT_SEQ.length;
// Reset names and colours
export function resetRooms(S) { S.roomOverrides = {}; S.roomNames = {}; S.accentShift = 0; }

// the rooms ready to draw in the mod: each room's blocks with their names and colours, and what the size boxes
// need: the size for all rooms and its note (all: null where rooms can't be sized), the machines to fit as
// [label, inside size], and the largest size
export function roomsForm(S, cat, plan) {
  const show = r => { const i = blockInfo(cat, r); return i && { id: i.id, meta: i.meta | 0, glow: !!i.glow, label: i.label, color: i.color }; };
  return { floors: ROOM_FLOORS, pieces: ROOM_PIECES, perRoom: !!S.perRoom, maxSize: MAX_PLOT,
    fits: FIT_MACHINES.map(m => [fitLabel(m), fitMachine(m[0])]),
    all: roomsSizable(S) ? { want: S.allRoomSize || null, note: allRoomsNote(S, plan.lays) } : null,
    groups: roomRows(S, plan).map(g => ({ label: g.label, rooms: g.rooms.map(r => ({ ...r, accent: show(r.accent), bar: show(r.bar) })) })) };
}
