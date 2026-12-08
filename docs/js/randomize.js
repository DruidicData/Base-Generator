// Random settings for a new, unique base. Values stay inside ranges that make sense together (rooms
// that fit the footprint, doorways no wider than corridors, heights that leave headroom); the app then
// builds each candidate and keeps the first that passes check.js.
import { STYLES } from './layout.js';

export function randomSettings(rand, presets) {
  const pick = a => a[Math.floor(rand() * a.length)];
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const chance = p => rand() < p;
  const style = pick(Object.keys(STYLES));
  const width = int(6, 18) * 8;                                             // 48 … 144
  const length = Math.max(48, Math.min(144, Math.round(width * (0.7 + rand() * 0.6) / 8) * 8));
  // about one room per 650–1100 square blocks; pavilions need space for hallways
  const per = style === 'pavilion' ? int(900, 1400) : int(650, 1100);
  const rooms = Math.max(3, Math.min(20, Math.round(width * length / per)));
  const corridor = int(3, 6);
  const floors = pick([1, 1, 2, 2, 2, 3, 3, 4]);
  const roomH = int(6, 14), corrH = int(5, roomH), hubH = int(roomH, roomH + 6);
  const centers = style === 'ring' ? ['hub', 'courtyard'] : style === 'spine' ? ['hub', 'none'] : ['hub'];
  const dirs = ['N', 'S', 'E', 'W'].filter(() => chance(0.7));
  return {
    style, width, length, rooms, corridor,
    door: int(2, Math.min(corridor, 5)),
    hall: int(4, 14), skybridge: chance(0.85), floatBridges: style === 'pavilion' && floors > 1 && chance(0.4),
    center: pick(centers),
    entrances: dirs.length >= 2 ? dirs : ['N', 'S'],
    seed: int(1, 99999),
    floors, storeyH: int(5, 8), floorPlans: [],
    atrium: floors > 1 && chance(0.6) ? int(2, floors) : 1,
    overhang: floors > 1 && chance(0.3) ? int(1, 3) : 0,
    roomH, hubH, corrH, doorH: int(3, Math.max(3, Math.min(6, corrH - 1))),
    basement: chance(0.3), basementH: int(3, 6),
    floorStyle: pick(['aisle', 'border', 'plain']), corridorEdges: pick(['light', 'accent', 'none']),
    windows: pick(['slots', 'tall', 'none']), courtyard: chance(0.75) ? 'glass' : 'open',
    lightSpacing: int(4, 7),
    autoLight: true,                                   // always: no spot may be left dark
    floorLights: chance(0.7), ceilingLights: chance(0.85), wallBars: chance(0.7), bands: chance(0.7),
    courtWindows: chance(0.7), courtLights: chance(0.7), parapet: chance(0.8),
    shapes: chance(0.85), chamfer: chance(0.8), trim: chance(0.8), bevel: chance(0.6), roofSlope: chance(0.8),
    preset: pick(presets), perRoom: chance(0.8), accentShift: int(0, 14),
    roomOverrides: {}, roomNames: {},
  };
}
