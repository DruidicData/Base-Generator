// The Rooms section as data, for the page and the in-game mod (MOD-PLAN.md phase 5): every room of the built plan
// with its size, colours and floor design, floor by floor, and the changes the section makes. Names and colours
// are kept by name; on a floor with its own plan the key carries the floor (pipeline.js roomKey).
import { roomKey as rk, ACCENT_SEQ, blockInfo } from './pipeline.js';
import { FLOOR_DESIGNS } from './floors.js';

// the floor designs a room can have instead of the building's
export const ROOM_FLOORS = [['', 'Floor: as building'], ...FLOOR_DESIGNS.filter(d => d.key !== 'mixed').map(d => [d.key, d.label])];

// the rooms of a built plan (compute()'s plan: lays and accs), floor by floor; a floor repeating the one below
// is left out and the label of the one it repeats says so. Each room: f (its floor), name, orig (its first name),
// size, core, its accent and light-bar blocks (the room's own, or the theme's) and its floor design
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
    for (const s of lay.spaces) {
      if (s.kind === 'corridor' || !s.area) continue;
      const b = s.box, a = acc[s.id] || {};
      rooms.push({ f, name: s.name, orig: s.origName || s.name, size: `${b.x1 - b.x0 + 1} × ${b.z1 - b.z0 + 1} inside${s.kind === 'hub' ? ' · core' : ''}`,
        accent: a.accent || S.palette.accent, bar: a.bar || S.palette.bar, floor: (S.roomOverrides[rk(f, s.name)] || {}).floor || '' });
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
// Reassign colours: the rooms' accents start further along the colour list (rot from 1 to its length)
export function recolorRooms(S, rot) { S.accentShift = rot; S.roomOverrides = {}; }
export const recolorTurns = ACCENT_SEQ.length;
// Reset names and colours
export function resetRooms(S) { S.roomOverrides = {}; S.roomNames = {}; S.accentShift = 0; }

// the rooms ready to draw in the mod: each room's blocks with their names and colours
export function roomsForm(S, cat, plan) {
  const show = r => { const i = blockInfo(cat, r); return i && { id: i.id, meta: i.meta | 0, glow: !!i.glow, label: i.label, color: i.color }; };
  return { floors: ROOM_FLOORS, perRoom: !!S.perRoom,
    groups: roomRows(S, plan).map(g => ({ label: g.label, rooms: g.rooms.map(r => ({ ...r, accent: show(r.accent), bar: show(r.bar) })) })) };
}
