// Carved detail in LittleTiles (DETAIL-PLAN.md, section 6): room signs, floor borders, grooved pillars, window frames,
// wall panels, patterns in the accent bands, over doorways and on pillars (hud.js draws them), skirting lines, thin railings and roof vents. planCarving looks at
// the finished build and adds to the list that finelights.js keeps, after the lights, so a block that has a light
// keeps it. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR, OUT, COURT, GROUND } from './layout.js';
import { SIDES, depth, whole, wholeOrLamp, dull, isClear, plainTint } from './detail.js';
import { planStanding, planWear, stairWays, SLEEPS } from './standing.js';
import { planWorks } from './works.js';
import { planFeatures } from './features.js';
import { planRailings } from './railings.js';
import { planPlants } from './plants.js';
import { waySigns } from './waysigns.js';
import { planRibs } from './ribs.js';
import { planCorbels } from './corbels.js';
import { planTunnels } from './tunnels.js';
import { planVaults } from './vaults.js';
import { planCrossings } from './crossings.js';
import { planMonument } from './monuments.js';
import { planCeilings } from './patterns.js';
import { ownKind } from './drawing.js';
import { stained, glassMedal, designFor, DESIGN_NAMES } from './stained.js';
import { picture, bandKind, runsOneWay, BAND_NAMES, TECH_BANDS, PANEL_COUNT, RING_COUNT, COLUMN_COUNT, CREST_COUNT, LINK_COUNT, SMALL_COUNT, MEDAL_COUNT, SCREEN_COUNT, TINTS, LETTER, board, marquee, screen, directory, floorMap, PLATE, OWN, shines } from './hud.js';
import { cleanName, layOut, textWidth, serifFor, fillList, listWidth, LIST_ROWS } from './lettering.js';

// what a line is called in the note about the limit, the most important first (finelights.js)
export const CARVED_GROUPS = [['name', 'the building sign'], ['signs', 'room signs'], ['guide', 'maps and room lists'], ['tunnels', 'glazed tunnels'], ['vaults', 'corridor ceilings'], ['monument', 'the monument'], ['grand', 'the giga structure'], ['leaves', 'doors that open'], ['ladders', 'ladders'], ['pieces', 'centrepieces'], ['outside', 'street lamps, fountains and statues'], ['castle', 'battlements, portcullis and drawbridge'], ['inside', 'niches, the sarcophagus and glass roofs'], ['desks', 'desks'], ['sleep', 'beds'], ['seats', 'chairs'], ['furniture', 'furniture'], ['banners', 'banners'], ['medals', 'floor medallions'], ['screens', 'screens'], ['crests', 'crests over doorways'], ['frames', 'window frames'], ['ribs', 'arches and ribs'], ['rails', 'thin railings'], ['grooves', 'pillar carving'],
  ['borders', 'floor borders'], ['vents', 'roof vents'], ['keys', 'the accent bands\' patterns'], ['panels', 'wall panels'], ['ceilings', 'ceiling patterns'], ['frieze', 'patterns outside'], ['skirt', 'skirting lines'], ['chains', 'chains'], ['streets', 'kerbs and road lines'], ['benches', 'benches'], ['pots', 'potted plants'], ['boxes', 'window boxes and planters'], ['climb', 'climbing and hanging plants'], ['beds', 'flower beds, grass and pool plants'], ['fallen', 'fallen leaves'], ['wear', 'worn stone']];

// ---------------------------------------------------------------- patterns: each gives the block at a voxel, from
// m: { body, frame, line, lamp, block(name) } (addLines in detail.js)
// how far along a face, from the left as you look at it
const across = (s, x, z) => s === 'S' ? x : s === 'N' ? 15 - x : s === 'E' ? 15 - z : z;
// (letters and thin lines cut from glowstone or a lantern break up into its pattern: they take the plain light instead)
const legible = m => m.line && m.line.light > 0 && /glowstone|lantern|lamp/i.test(m.line.id) ? { ...m, line: m.block('amber'), lamp: m.lamp === m.line ? m.block('amber') : m.lamp } : m;
// block (c, r) of a room's sign on side s: q is its picture
function sign(s, c, r, q, lit, m) {
  m = legible(m);
  const ink = [m.body, m.block('black'), m.line, lit ? m.line : m.block('white')];
  return (x, y, z) => {
    const d = depth(s, x, z), u = across(s, x, z);
    if (d > 6 && d < 9 && u > 6 && u < 9 && y > 6 && y < 9) return m.lamp === m.line && !lit ? m.body : m.lamp;
    return d ? m.body : ink[q.px[16 * c + u + q.W * (16 * r + 15 - y)]];
  };
}
// block (c, r) of a board, a screen or a map on side s: q is its picture, with pixels as hud.js has them for screens
function shown(s, c, r, q, m) {
  m = legible(m);
  const amber = m.lamp === m.line ? m.line : m.block('amber'), ink = [m.body, m.block('black'), m.line, m.block('white'), amber, m.ink, ...m.tints];
  return (x, y, z) => {
    const d = depth(s, x, z);
    if (d > 6 && d < 9 && y > 6 && y < 9 && across(s, x, z) > 6 && across(s, x, z) < 9) return m.lamp === m.line ? m.body : m.lamp;
    return d ? m.body : ink[q.px[16 * c + across(s, x, z) + q.W * (16 * r + 15 - y)]];
  };
}
// a map sign's block: column c from the west or north, row y from the ground: two posts under a thin board with a picture on each side
function standing(faces, c, y, n, rows, m) {
  m = legible(m);
  const amber = m.lamp === m.line ? m.line : m.block('amber'), ink = [null, m.block('black'), m.line, m.block('white'), amber, m.ink, ...m.tints], one = Object.values(faces).find(Boolean);
  return (x, h, z) => {
    const ew = !!('E' in faces), d = ew ? x : z, u = 16 * c + (ew ? z : x), W = 16 * n, row = 16 * (rows - y) + 15 - h;
    if (!y) return d > 5 && d < 10 && (u > 5 && u < 10 || u > W - 11 && u < W - 6) ? m.body : null;
    if (d < 6 || d > 9) return null;
    const flip = s => s === 'S' || s === 'W' ? u : W - 1 - u, at = s => faces[s].px[flip(s) + W * row], s = Object.keys(faces).find(q => faces[q] === one);
    if (!at(s)) return null;                                             // (its corners are cut off)
    const front = d === 9 ? (ew ? 'E' : 'S') : d === 6 ? (ew ? 'W' : 'N') : null;
    if (front) return faces[front] ? ink[at(front)] : m.body;
    return m.lamp !== m.line && u % 16 > 6 && u % 16 < 9 && h > 6 && h < 9 ? m.lamp : m.body;
  };
}
// a border in the top of a floor block, D from the walls round it: a thick line, a thin one, and a square in the corners
// (hazard: slanted stripes between two thin lines, leaning the other way past the middle of the plot: flip)
// (circuit: only the marker in a corner, and a line round an outside one: the circuit lines run between)
function border(walls, m, style, flip) {
  const hazard = style === 'hazard';
  const reach = (x, z) => walls.map(([a, b]) => Math.max(a < 0 ? x : a > 0 ? 15 - x : 0, b < 0 ? z : b > 0 ? 15 - z : 0));
  const ew = walls.find(w => !w[1]), ns = walls.find(w => !w[0]);
  return (x, y, z) => {
    if (y < 15) return m.body;
    if (ew && ns) {
      const a = ew[0] < 0 ? x : 15 - x, b = ns[1] < 0 ? z : 15 - z;
      if (Math.max(a, b) < 11 && Math.min(a, b) > 1) { const r = Math.max(Math.abs(a - 6), Math.abs(b - 6)); if (r < 5) return r < 2 || r === 4 ? m.line : m.body; }
    }
    const D = Math.min(...reach(x, z));
    if (style === 'circuit') return !(ew && ns) && (D === 7 || D === 8) ? m.line : m.body;
    if (hazard) return D === 2 || D === 9 || D > 3 && D < 8 && ((flip[0] ? 15 - x : x) + (flip[1] ? 15 - z : z)) % 8 < 4 ? m.line : m.body;
    return D > 2 && D < 6 || D === 8 ? m.line : m.body;
  };
}
// a pillar cut on the faces in `sides`. end: -1 at its foot, 1 at its head, 2 both
function pillar(style, sides, end, m) {
  if (style === 'rivets') {                              // a steel shoe and cap: a plate with a rim at each edge and two rows of rivets
    const plate = m.block('ash'), rivet = m.block('iron'), dark = m.block('black');
    return (x, y, z) => {
      const h = end === 1 || end === 2 && y > 7 ? 15 - y : end ? y : 99, high = end === -1 ? 9 : end === 2 ? 7 : 13;
      if (h > high) return m.body;
      for (const s of sides) {
        const d = depth(s, x, z), u = s === 'E' || s === 'W' ? z : x;
        if (d > 1) continue;
        if (h === high || h === 2) return d ? dark : null;
        if (d) continue;
        return h < 2 ? rivet : (h === 4 || h === high - 2) && [2, 3, 7, 8, 12, 13].includes(u) ? rivet : plate;
      }
      return m.body;
    };
  }
  return (x, y, z) => {
    for (const s of sides) {
      const d = depth(s, x, z), u = s === 'E' || s === 'W' ? z : x;
      if (d > 2) continue;
      if (style === 'bands') {
        const h = end === 1 || end === 2 && y > 7 ? 15 - y : end ? y : 99;
        if (h < 10) { if (!d && (h === 2 || h === 8)) return null; if (!d && h > 3 && h < 7) return m.frame; continue; }
      }
      if (style === 'groove') { if (u > 5 && u < 10) return d < 2 ? null : m.frame; } else if (d < 1 && [2, 3, 7, 8, 12, 13].includes(u)) return null;
    }
    return m.body;
  };
}
// A window's own block: a frame round the opening with the glass in the middle of it. near: the neighbours that are not
// window, [step along, step up]; style: 'cross' has glazing bars, 'pointed' a pointed head (head: how wide the window
// is there, and which block of it this is)
// pic: stained glass: the piece at (u, y) of this block; with no style, its rim is of lead
// arch: a round or a traceried head over the whole window: { style, n (blocks across), i (this one), rows, r (this row, from the top) }
function frame(axis, near, style, head, m, pic, arch) {
  if (pic && !style) m = { ...m, frame: m.block('black') };
  const R = head ? 16 * head[1] - 4 : 0, mid = head ? 8 * head[1] - 0.5 - 16 * head[0] : 0;
  return (x, y, z) => {
    const u = axis === 'x' ? x : z, d = axis === 'x' ? z : x, thick = style ? d > 4 && d < 11 : d > 5 && d < 10;
    const D = Math.min(99, ...near.map(([a, b]) => Math.max(a < 0 ? u : a > 0 ? 15 - u : 0, b < 0 ? y : b > 0 ? 15 - y : 0)));
    if (thick && D < 2) return m.frame;
    if (thick && head) {                              // two arcs that meet in a point, R from the opposite side
      const h = y - Math.max(0, 13 - R * 0.87), off = Math.abs(u - mid);
      if (h > 0 && off > Math.sqrt(Math.max(0, R * R - h * h)) - R / 2) return m.frame;
    }
    if (thick && arch && !opening(arch, u, y)) return m.frame;
    if (d < 6 || d > 9) return null;
    if (style === 'cross' && !pic && (u === 7 || u === 8 || y === 7 || y === 8)) return m.frame;
    if (style === 'sash' && !pic && (u === 4 || u === 11 || y % 8 === 7)) return m.frame;                     // (small panes)
    if (pic && (d === 7 || d === 8)) { const q = pic(u, y); if (q === 'lead') return m.block('black'); if (q !== 'clear') return m.block(`tint${q[0].toUpperCase()}${q.slice(1)}`); }
    return d === 7 || d === 8 ? isClear(m.body) ? m.block('glass') : m.body : null;
  };
}
// is there glass at (u, y) of this block? Round: half a circle over the window (flatter where it is wide). Tracery: a pointed head
// over lights with pointed tops of their own, and round eyes in the stone between them
function opening({ style, n, i, rows, r }, u, y) {
  const w = 8 * n - 2, a = 16 * i + u + 0.5 - 8 * n, h = 16 * (rows - r) - 16 + y + 0.5, top = 16 * rows - 2;      // (h: up from the foot of the head's lowest row)
  const lights = n < 2 ? 1 : n, half = (w - lights + 1) / lights;
  if (style === 'mullions') { for (let j = 0; j < lights; j++) if (Math.abs(a - (2 * j + 1 - lights) * (half + 1)) < half) return true; return Math.abs(a) > w; }
  if (style === 'round') { const rise = Math.min(w, top), k = h - (top - rise); return k < 0 || (a / w) ** 2 + (k / rise) ** 2 < 1; }
  const rise = Math.min(w * 1.73, top), foot = top - rise, point = (c, half, at, high) => { const k = (h - at) / high; return Math.abs(a - c) < half && (k < 0 || k < 1 && Math.abs(a - c) / half + 1 < Math.sqrt(4 - 3 * k * k)); };
  if (!point(0, w, foot, rise)) return false;
  if (lights < 2) return true;                         // (a window one block wide is a single light)
  const high = Math.min(half * 1.73, rise * 0.6), at = foot - (n < 2 ? 3 : 2);
  for (let j = 0; j < lights; j++) if (point((2 * j + 1 - lights) * (half + 1), half, at, high)) return true;
  if (lights === 2) return Math.hypot(a, h - (foot + rise * 0.6)) < Math.max(1.8, w * 0.31);
  const e = Math.hypot(a, h - (foot + rise * 0.56)), R = w * 0.27;
  return e < R && e > R * 0.32 && (Math.abs(a) > 1 && Math.abs(h - (foot + rise * 0.56)) > 1);
}
// a sunken moulding 3 in from the edge of a panel: faces: [side, near]
function panel(faces, m) {
  return (x, y, z) => {
    for (const [s, near] of faces) {
      const d = depth(s, x, z), u = s === 'E' || s === 'W' ? z : x;
      if (d > 1) continue;
      const D = Math.min(99, ...near.map(([a, b]) => Math.max(a < 0 ? u : a > 0 ? 15 - u : 0, b < 0 ? y : b > 0 ? 15 - y : 0)));
      if (D === 3 || D === 4) return d ? m.frame : null;
    }
    return m.body;
  };
}
// a sheet of rusted iron in a dark frame, with ribs down it and rivets round it, 2 in from the edge of its bay
function rusted(faces, m) {
  const rust = m.block('copper'), dark = m.block('black'), steel = m.block('iron');
  return (x, y, z) => {
    for (const [s, near] of faces) {
      const d = depth(s, x, z), u = s === 'E' || s === 'W' ? z : x;
      if (d > 1) continue;
      const D = Math.min(99, ...near.map(([a, b]) => Math.max(a < 0 ? u : a > 0 ? 15 - u : 0, b < 0 ? y : b > 0 ? 15 - y : 0)));
      if (D < 2) continue;
      if (D < 5) return d ? m.body : (D === 3 && (D === y || D === 15 - y ? u % 5 === 2 || u % 5 === 3 && u > 8 : y % 5 === 2)) ? steel : dark;
      return u % 4 === 1 || u % 4 === 2 ? d ? dark : null : d ? m.body : rust;
    }
    return m.body;
  };
}
const KEY = ['.######.', '.#....#.', '.#.#..#.', '.#.#..#.', '.#.####.', '.#......', '########'];
function key(sides, m) {
  return (x, y, z) => {
    const s = sides.find(q => !depth(q, x, z));
    if (!s || y < 1 || y > 14 || KEY[(14 - y) >> 1][across(s, x, z) >> 1] !== '#') return m.body;
    return m.frame;
  };
}
// part of a picture (hud.js) on each of `faces`: [side, kind, cols, rows, col, row, floor], the block's place counted from its
// top left. floor: set into the top of a floor block instead, the picture's top towards the wall whose side it is
function drawn(faces, m, lamp) {
  const f = faces.map(([s, kind, cols, rows, c, r, floor], i) => ({ s, floor, ink: m.tints[2 * i], line: m.tints[2 * i + 1], q: picture(kind, cols, rows), c: 16 * c, r: 16 * r }));
  const pixel = ({ s, q, c, r, floor }, x, y, z) => q.px[c + across(s, x, z) + q.W * (r + (floor ? 15 - depth(s, x, z) : 15 - y))];
  // (a lamp behind, where any of it is a line, or where there was one: lamp)
  const lit = lamp || m.lamp !== m.line && f.some(({ q, c, r }) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (shines(q.px[c + x + q.W * (r + y)])) return true; return false; });
  return (x, y, z) => {
    for (const e of f) if (e.floor ? y === 15 : !depth(e.s, x, z)) { const k = pixel(e, x, y, z); if (k) return k === PLATE ? e.ink : k < OWN ? e.line : m.block(`ink${k - OWN}`); }
    return lit && x > 6 && x < 9 && y > 6 && y < 9 && z > 6 && z < 9 ? m.lamp : m.body;
  };
}
// has the block's part of the picture anything in it?
const inked = ([, kind, cols, rows, c, r]) => { const q = picture(kind, cols, rows); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (q.px[16 * c + x + q.W * (16 * r + y)]) return true; return false; };
const skirting = (sides, m) => (x, y, z) => { const d = Math.min(...sides.map(s => depth(s, x, z))); return d < 2 && (y === 12 || y === 13) ? (d ? m.frame : null) : m.body; };
// Block (c, r) of a roof unit w by d blocks: a housing with slatted sides, and one or two fans under a guard on top
const vent = (w, d, c, r, m) => {
  const X = 16 * w, Z = 16 * d, R = Math.min(X, Z) / 2 - 7, long = Math.max(X, Z), fans = long >= 80 ? [long / 2 - 18, long / 2 + 18].map(a => X >= Z ? [a, Z / 2] : [X / 2, a]) : [[X / 2, Z / 2]];
  const reach = fans.length > 1 ? Math.min(R, 16.5) : R;
  return (x, y, z) => {
    x += 16 * c; z += 16 * r;
    const ex = Math.min(x, X - 1 - x) - 2, ez = Math.min(z, Z - 1 - z) - 2, e = Math.min(ex, ez);
    if (e < (y > 13 ? y - 13 : 0)) return null;                          // (the top edge is cut back)
    if (y < 2) return m.ink;
    if (y < 12) return ex < 4 && ez < 4 ? m.body : e > 1 ? m.ink : y % 3 === 2 ? null : m.body;
    if (y < 14) return m.body;
    for (const [a, b] of fans) {
      const u = Math.abs(x + 0.5 - a), v = Math.abs(z + 0.5 - b), n = Math.hypot(u, v);
      if (n >= reach) continue;
      return n > reach - 2 || n < 3.5 || u < 1 || v < 1 || Math.abs(n - reach * 0.55) < 1 ? m.body : y === 14 ? m.ink : null;
    }
    return m.body;
  };
};

// ---------------------------------------------------------------- where they go
const bright = p => { const n = parseInt(p.color || '8a8f94', 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); };
// c: what planLights works with: { model, thin, cfg, palette, plans, roleBlock, onFloor, noLights, v, p, is, isHung, solid, add, has, inside }
// (no fans on tombs)
export const hasVents = cfg => !!cfg.roofVents && cfg.style !== 'tomb' && cfg.style !== 'necropolis';
export function planCarving({ was, model, thin, cfg, palette, plans, roleBlock, onFloor, noLights, v, p, is, isHung, solid, add, has, inside, heightOf, pieceOf = () => '', notes, idx, steps = [] }) {
  const stairWay = stairWays(model, steps, notes), corbels = planCorbels({ notes, cfg, palette, v, add, inside, idx, is });
  const { W, L, H, storeys } = model, near8 = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b])).filter(([a, b]) => a || b);
  const signs = cfg.roomSigns === 'white' || cfg.roomSigns === 'lit' && !noLights ? cfg.roomSigns : cfg.roomSigns === 'lit' ? 'white' : null;
  const lit = cfg.techLit !== false && !noLights;
  const tinted = plainTint(cfg.patternTint), own = k => ownKind(cfg, k);
  // what a picture's plates are made of: the colour chosen, or the first of these that stands out from the block it is on
  const inkOn = (q, s) => tinted || [palette.frame, roleBlock('accent', s), palette.pillar].find(r => dull(r) && Math.abs(bright(r) - bright(q)) > 40) || palette.detail[bright(q) > 110 ? 'black' : 'white'];
  const openSides = (x, y, z) => SIDES.filter(([, dx, dz]) => inside(x + dx, y, z + dz) ? !v(x + dx, y, z + dz) : true).map(([s]) => s);
  const serif = serifFor(cfg.preset, cfg.style);              // (the letters of large signs)
  const rimOf = r => [roleBlock('accent', r), palette.pillar, palette.frame].find(q => dull(q) && bright(q) > 50) || palette.detail.white;
  let signsOut = 0;
  const glassDesign = cfg.stainedGlass === 'theme' ? designFor(cfg.preset, cfg.style) : DESIGN_NAMES.includes(cfg.stainedGlass) ? cfg.stainedGlass : '';
  for (const s of model.monuments) planMonument({ s, cfg, palette, roleBlock, noLights, v, has, add, inside });
  planTunnels({ model, cfg, palette, plans, roleBlock, onFloor, noLights, v, add, inside, heightOf });
  planCrossings({ model, onFloor, v, has, add });
  const vaults = planVaults({ model, cfg, palette, plans, roleBlock, onFloor, noLights, heightOf, v, p, has, add, inside });
  // (where a piece of your own had room, and where not)
  const stood = new Map(), fits = (q, ok) => { const e = stood.get(q.id) || { name: q.name, in: 0, out: 0 }; e[ok ? 'in' : 'out']++; stood.set(q.id, e); };
  planFeatures({ model, thin, cfg: { ...cfg, glassDesign }, palette, roleBlock, v, p, is, add, has, inside, idx, notes, noLights, fits });
  if (cfg.thinRails && palette.rail) planRailings({ cfg, palette, plans, storeys, roleBlock, noLights, v, p, is, isHung, add, has, inside, notes, W, L, WALL });
  // Map signs outside, where roads or paths cross or turn, and between the buildings of an open yard: a board on two posts
  // with the map or the list on both sides, or one on each. Returns how many there are.
  const mapSigns = (guide, { Y, T, on, isRoad, isPath, buildings, drawMap, drawList }) => {
    if (buildings.length < 2) return 0;
    const clear = (x, z, high) => { if (!on(x, z) || on(x, z) === GROUND.MOAT || !inside(x, Y + high, z)) return false; for (let y = Y + 1; y <= Y + high; y++) if (v(x, y, z) || has(x, y, z)) return false; return true; };
    const nearDoor = (x, z) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (T(x + a, z + b) === DOOR) return true; return false; };
    // the inside corners of the ways: open along two sides for a few blocks, so not the steps of a round path
    const open = (x, z) => on(x, z) === GROUND.YARD, corners = [], D = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) for (const [dx, dz] of D) {
      const arms = t => { if (t(x, z)) return false; for (let i = -1; i < 3; i++) if (!t(x + dx, z - dz * i) || !t(x - dx * i, z + dz)) return false; return true; };
      if (arms(isRoad) || arms(isPath)) corners.push([x, z, 0]);
      else if (T(x, z) === WALL && arms(open)) corners.push([x, z, 1]);
    }
    if (!corners.length) return 0;
    // (a crossroads has four corners by it, a turn one: crossroads first, then those nearest the middle)
    const far = ([a, b], [c, d]) => Math.max(Math.abs(a - c), Math.abs(b - d)), score = new Map(corners.map(c => [c, Math.min(4, corners.filter(q => far(c, q) < 12).length) - c[2] * 5]));
    corners.sort((a, b) => score.get(b) - score.get(a) || Math.hypot(2 * a[0] - W, 2 * a[1] - L) - Math.hypot(2 * b[0] - W, 2 * b[1] - L) || a[1] - b[1] || a[0] - b[0]);
    const apart = Math.max(26, Math.round(Math.max(W, L) / 4)), sizes = Math.max(W, L) > 90 ? [[5, 5], [5, 4], [4, 4], [4, 3]] : [[4, 3], [3, 3]], stood = [];
    // (the map shows the buildings, a little ground round them and the sign itself)
    const built = [W, L, 0, 0]; for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (T(x, z) !== OUT) { built[0] = Math.min(built[0], x); built[1] = Math.min(built[1], z); built[2] = Math.max(built[2], x); built[3] = Math.max(built[3], z); }
    const cost = { [GROUND.GREEN]: 0, [GROUND.YARD]: 0, [GROUND.PLAZA]: 3, [GROUND.WALK]: 4 };
    for (const c of corners) {
      if (stood.some(q => far(q, c) < apart)) continue;
      let best = null;
      for (const [n, rows] of sizes) {
        for (const alongX of [true, false]) for (let b = -7; b <= 7; b++) for (let a = -7 - n; a <= 7; a++) {
          const list = Array.from({ length: n }, (_, i) => alongX ? [c[0] + a + i, c[1] + b] : [c[0] + b, c[1] + a + i]);
          if (!list.every(([x, z]) => cost[on(x, z)] !== undefined && clear(x, z, rows + 1) && solid(x, Y, z) && !p(x, Y, z).glow && !(p(x, Y, z).light > 0) && !nearDoor(x, z) && !stairWay(x, z, Y))) continue;
          // which of its sides can be read: two blocks of open ground in front
          const sides = (alongX ? ['S', 'N'] : ['E', 'W']).filter(s => { const [, dx, dz] = SIDES.find(q => q[0] === s); return list.every(([x, z]) => clear(x + dx, z + dz, 3) && clear(x + 2 * dx, z + 2 * dz, 2)); });
          if (!sides.length) continue;
          const mid = [(list[0][0] + list[n - 1][0]) / 2, (list[0][1] + list[n - 1][1]) / 2];
          const d = Math.hypot(mid[0] - c[0], mid[1] - c[1]) + Math.max(...list.map(([x, z]) => cost[on(x, z)])) + (sides.length < 2 && !c[2] ? 2 : 0);
          if (!best || d < best.d - 1e-9) best = { d, list, sides, n, rows, mid, alongX };
        }
        if (best) break;
      }
      if (!best) continue;
      const { list, n, rows, mid, sides, alongX } = best, tints = [], ink = rimOf(null), faces = {}, about = [0, 1].map(j => Math.max(0, Math.min(built[j], Math.floor(mid[j])) - 2)).concat([0, 1].map(j => Math.min((j ? L : W) - 1, Math.max(built[j + 2], Math.ceil(mid[j])) + 2)));
      for (const [i, s] of (alongX ? ['S', 'N'] : ['E', 'W']).entries()) {
        const [, dx, dz] = SIDES.find(q => q[0] === s), right = s === 'S' ? [1, 0] : s === 'N' ? [-1, 0] : s === 'E' ? [0, -1] : [0, 1];
        const what = guide === 'both' && sides.length > 1 ? ['map', 'list'][i] : guide === 'list' ? 'list' : 'map';
        faces[s] = !sides.includes(s) ? null : what === 'map' ? drawMap(n, rows, right, dx, dz, mid, about, () => true, tints, true) : drawList(n, rows, right, dx, dz, mid, buildings, 'BUILDINGS', true);
      }
      const id = `site|${guide}|${list[0]}`;
      list.forEach(([x, z], i) => { for (let y = 0; y <= rows; y++) if (y || i === 0 || i === n - 1) add(x, Y + 1 + y, z, 'guide', 'Map sign', `${id}|${i}|${y}|${lit}`, m => ({ at: standing(faces, i, y, n, rows, lit ? m : { ...m, lamp: m.line }) }), { outside: true, air: true, mat: palette.lampPost && dull(palette.lampPost) ? palette.lampPost : palette.pillar, ink, tints }); });
      stood.push(c);
    }
    return stood.length;
  };

  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], Y = st.y, T = P.T, sid = (x, z) => T(x, z) === FLOOR ? P.SID(x, z) : -1, room = (x, z) => P.spaces[sid(x, z)] || null;
    const cells = f => { for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) f(x, z, T(x, z)); };
    const wallish = (x, z) => T(x, z) === WALL || T(x, z) === DOOR, top = (storeys[k + 1]?.y ?? H) - 1;
    // is the wall block at (x, y, z) in one of these parts, as any space beside it has them (each has its own accent)? A block like the wall's own is only wall.
    const partOf = (x, y, z, names) => { const q = was(x, y, z); if (is(q, roleBlock('wall'))) return false; if (names[0] === 'accent' && is(q, palette.pillar)) return false; const near = near8.map(([a, b]) => sid(x + a, z + b)).filter(s => s >= 0); return names.some(r => (near.length ? near : [null]).some(s => is(q, roleBlock(r, s)))); };

    // The runs of wall blocks that take a picture together: for each side of the walls, blocks in a row for which run(x, z, dx, dz)
    // gives the same text, in bays up to `most` wide and as even as they go: f(side, [[x, z], …] from its left, that text)
    const bays = (run, most, f) => {
      for (const [s, dx, dz] of SIDES) {
        const N = dx ? L : W, M = dx ? W : L;
        for (let c = 0; c < M; c++) {
          const at = u => dx ? [c, u] : [u, c], of = u => u < N ? run(...at(u), dx, dz) : null;
          for (let u = 0; u < N; u++) {
            const r = of(u);
            if (r == null) continue;
            let n = 1; while (of(u + n) === r) n++;
            // (cut at the same places from both ends, and where it can't be, counted from the plot's outside)
            const parts = Math.ceil(n / most), to = i => { const t = i * n / parts; return t <= n / 2 ? Math.ceil(t - 0.5) : Math.floor(t + 0.5); };
            const cut = Array.from({ length: parts + 1 }, (_, i) => u + (2 * u + n > N ? n - to(parts - i) : to(i)));
            for (let i = 0; i < parts; i++) { const list = Array.from({ length: cut[i + 1] - cut[i] }, (_, j) => at(cut[i] + j)); f(s, s === 'S' || s === 'W' ? list : list.reverse(), r); }
            u += n - 1;
          }
        }
      }
    };
    // which design a room has, by its size and place: the same for rooms that mirror each other
    const design = r => { const { area, box: b } = P.spaces[r]; return (area | 0) + (b ? 3 * Math.min(b.x0, W - 1 - b.x1) + 7 * Math.min(b.z0, L - 1 - b.z1) : 0); };
    // the pictures of this floor, by block: one block may have one on each side
    const made = new Map();
    // Where a bay lies along its wall: how far its middle is from the plot's, and how its picture runs: a design that runs one
    // way starts from the outside, or runs out from the middle if the bay is on the plot's middle line, so mirrored plans stay mirrored.
    const placeOf = (s, list) => {
      const k = s === 'S' || s === 'N' ? 0 : 1, off = list[0][k] + list[list.length - 1][k] - (k ? L : W) + 1;
      return { far: Math.abs(off) >> 3, way: !off ? '=' : off < 0 === (s === 'S' || s === 'W') ? '' : '<' };
    };
    const draw = (grp, what, s, list, y1, rows, kind, sp, floor, ok) => list.forEach(([x, z], c) => {
      for (let r = 0; r < rows; r++) {
        if (ok && !ok(x, y1 - r, z)) continue;
        const y = y1 - r, k = `${x},${y},${z}`, face = [s, kind, list.length, rows, c, r, ...(floor ? [1] : [])];
        if (!inked(face)) continue;
        if (!made.has(k)) made.set(k, { x, y, z, grp, what, sps: [], faces: [] });
        made.get(k).faces.push(face); made.get(k).sps.push(sp);
      }
    });
    const place = () => {
      // (a block with a picture on two sides has each in the colours of the room it looks into)
      for (const { x, y, z, grp, what, sps, faces, mat } of made.values()) if (!has(x, y, z)) {
        const inks = sps.map(sp => grp === 'medals' ? medalInk(sp) : grp === 'borders' ? lineOf(sp).find((q, i) => i || !is(mat || p(x, y, z), q)) : inkOn(p(x, y, z), sp)), lines = sps.map(sp => roleBlock(grp === 'grooves' ? 'trim' : 'bar', sp));
        add(x, y, z, grp, what, `${faces.map(f => f.join()).join(';')}|${lit}|${!!mat}`, m => ({ at: drawn(faces, lit ? m : { ...m, lamp: m.line }, !!mat) }), { ...(mat && { mat, any: true }), ink: inks[0], line: lines[0], tints: sps.flatMap((_, i) => [inks[i], lines[i]]) });
      }
      made.clear();
    };

    // Each whole wall of a room, over its doors and windows: f(side, its cells from the left, the room, the way out of the wall)
    const walls = f => {
      for (const [s, dx, dz] of SIDES) for (let c = 0; c < (dx ? W : L); c++) {
        const N = dx ? L : W, at = u => dx ? [c, u] : [u, c], of = u => { if (u >= N) return -1; const [x, z] = at(u); return wallish(x, z) ? sid(x + dx, z + dz) : -1; };
        for (let u = 0; u < N; u++) {
          const r = of(u);
          if (r < 0 || P.spaces[r].bridge) continue;
          const list = []; while (of(u) === r) list.push(at(u++));
          u--; f(s, s === 'S' || s === 'W' ? list : list.reverse(), r, dx, dz);
        }
      }
    };
    // Places for designs on a wall of n columns, about `big` wide and as near as can be to the middles in `goals`, [middle, how far
    // off it may be]: [[from, columns], …] from the left, the same from the right. same(a, b): may columns a to b hold one design?
    const spots = (n, goals, big, same) => {
      const out = [], all = [];
      for (let a = 0; a < n; a++) if (same(a, a)) {
        let b = a; while (b + 1 < n && same(a, b + 1)) b++;
        // (in a narrow stretch between lights or windows: in its middle)
        for (let i = a; i <= b; i++) for (let w = Math.min(big, b - i + 1); w >= Math.min(3, b - a + 1, big); w--) all.push([i, w, (big - w) * 0.3 + (b - a < big + 2 ? 2 * Math.abs(2 * i + w - a - b - 1) : 0)]);
        a = b;
      }
      for (const [g, reach] of goals) {
        const cost = q => Math.abs(q[0] + q[1] / 2 - g) + q[2], near = all.filter(q => q[1] > 1 && Math.abs(q[0] + q[1] / 2 - g) <= reach);
        const best = Math.min(...near.map(cost)), mid = q => Math.abs(q[0] + q[1] / 2 - n / 2);
        for (const q of near.filter(q => cost(q) < best + 1e-6).sort((a, b) => mid(a) - mid(b) || a[0] - b[0])) if (!out.some(o => q[0] < o[0] + o[1] + 1 && o[0] < q[0] + q[1] + 1)) out.push(q);
      }
      return out.sort((a, b) => a[0] - b[0]).map(q => q.slice(0, 2));
    };
    // The middles to aim for: each stretch of the wall between doors and windows (open(i): column i is in one) has its designs
    // evenly along it, by its length
    const spread = cfg.wallAmount || 'some', goalsOf = (n, open) => {
      let list = [];
      for (let a = 0; a < n; a++) if (open(a)) { let b = a; while (b + 1 < n && open(b + 1)) b++; if (b - a > 1) list.push([a, b - a + 1]); a = b; }
      const off = ([a, w]) => Math.abs(2 * a + w - n);
      if (spread === 'few') { const most = Math.max(...list.map(q => q[1])), near = Math.min(...list.filter(q => q[1] === most).map(off)); return n < 6 ? [] : list.filter(q => q[1] === most && off(q) === near).map(([a, w]) => [a + w / 2, w / 2]); }
      // (many short ones, between windows: every other one, from the middle out)
      if (list.length > 2 && list.length > n / 9) { const far = [...new Set(list.map(off))].sort((a, b) => a - b); list = list.filter(q => q[1] > 7 || far.indexOf(off(q)) % 2 === 0); }
      return list.flatMap(([a, w]) => { const c = Math.max(1, Math.round(w / 11)); return Array.from({ length: c }, (_, i) => [a + (i + 0.5) * w / c, w / c / 2]); });
    };
    const chosen = new Map();                                  // the middles of the designs on a wall, for the band below them

    // ---- room signs: on the wall beside a room's door, at eye height, or over the door
    if (signs) cells((x, z, t) => {
      if (t !== DOOR) return;
      const axis = wallish(x - 1, z) || wallish(x + 1, z) ? 'x' : 'z', [dx, dz] = axis === 'x' ? [1, 0] : [0, 1];
      if (T(x - dx, z - dz) === DOOR) return;                 // (once a doorway, from its first block)
      let w = 1, h = 0;
      while (T(x + dx * w, z + dz * w) === DOOR) w++;
      while (h < 40 && inside(x, Y + h + 1, z) && !v(x, Y + h + 1, z)) h++;
      if (h < 2) return;
      for (const s of axis === 'x' ? ['S', 'N'] : ['E', 'W']) {
        const [, fx, fz] = SIDES.find(q => q[0] === s), into = room(x - fx, z - fz), from = room(x + fx, z + fz);
        if (!into || !from || into === from || into.kind === 'corridor' || into.bridge) continue;
        const name = cleanName(into.name);
        if (!name) continue;
        const right = s === 'S' || s === 'W' ? 1 : -1;          // (the way its letters run)
        // may a board stand here, from block a along the wall, its lowest row at y? Over the door the wall stands on the doorway's blocks.
        const fits = ({ n, rows }, a, y, over) => {
          for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
            const X = x + dx * (a + i), Z = z + dz * (a + i), h = y + r;
            if (!solid(X, h, Z) || has(X, h, Z) || v(X + fx, h, Z + fz) || has(X + fx, h, Z + fz) || (over ? !wallish(X, Z) || h >= top : T(X, Z) !== WALL || room(X + fx, Z + fz) !== from)) return false;
          }
          return true;
        };
        const boards = layOut(name, serif), places = [
          ...boards.flatMap(b => [w + 1, -1 - b.n, w, -b.n].map(a => [b, a, Y + 2, false])),
          ...boards.flatMap(b => [Y + h + 2, Y + h + 1].map(y => [b, (w - b.n) >> 1, y, true]))];
        const ok = places.find(q => fits(...q));
        if (!ok) continue;
        const [{ n, rows, emblem, lines }, a, y] = ok, to = P.spaces.indexOf(into), mark = emblem ? design(to) % SMALL_COUNT : -1, q = board(n, rows, mark, lines);
        for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
          const c = right > 0 ? i : n - 1 - i;                  // which block of the board, from its left
          add(x + dx * (a + i), y + rows - 1 - r, z + dz * (a + i), 'signs', 'a room sign', `${s}|${c}|${r}|${n}|${rows}|${mark}|${signs}|${name}`, m => ({ at: sign(s, c, r, q, signs === 'lit', m) }), { line: roleBlock('bar', to), sign: name });
        }
      }
    });

    // Boards, screens and maps: list, blocks of wall from the left as you look at side s, open in front and nothing else on them
    // (over: a large sign takes the place of a light bar or a line of neon)
    const standsOn = (s, list, y, rows, over) => { const [, dx, dz] = SIDES.find(q => q[0] === s); return list.every(([x, z]) => { for (let r = 0; r < rows; r++) if (!solid(x, y + r, z) || has(x, y + r, z) && !(over && ['bar', 'line'].includes(thin.get(x + W * (z + L * (y + r))).kind)) || v(x + dx, y + r, z + dz)) return false; return true; }); };
    // (the frame round a dark board: the room's accent, unless that is dark too)
    const rim = rimOf;
    const mount = (grp, what, s, list, y, rows, q, key, more) => list.forEach(([x, z], c) => {
      for (let r = 0; r < rows; r++) add(x, y + rows - 1 - r, z, grp, what, `${s}|${c}|${r}|${list.length}|${rows}|${lit}|${key}`, m => ({ at: shown(s, c, r, q, lit ? m : { ...m, lamp: m.line }) }), more);
    });

    // The buildings on this floor: rooms joined by doors, each by its hall or its largest room
    const buildingsOf = () => {
      const part = new Int32Array(W * L).fill(-1), list = new Map(), into = (x, z) => x >= 0 && z >= 0 && x < W && z < L && T(x, z) !== OUT && T(x, z) !== WALL;
      let id = 0;
      cells((x, z) => {
        if (!into(x, z) || part[x + W * z] >= 0) return;
        const todo = [[x, z]]; part[x + W * z] = id;
        while (todo.length) {
          const [a, b] = todo.pop(), sp = room(a, b), size = q => (q.kind === 'hub' ? 1e6 : 0) + (q.area | 0);
          if (sp && sp.box && sp.kind !== 'corridor' && !sp.bridge && cleanName(sp.name) && (!list.has(id) || size(sp) > size(list.get(id)))) list.set(id, sp);
          for (const [, dx, dz] of SIDES) { const c = a + dx, d = b + dz; if (into(c, d) && part[c + W * d] < 0) { part[c + W * d] = id; todo.push([c, d]); } }
        }
        id++;
      });
      return { list, partOf: (x, z) => part[x + W * z] };
    };

    // ---- the building sign: the base's name in large letters over the ways in, outside
    const named = cfg.buildingSign === 'white' || cfg.buildingSign === 'lit' ? cleanName(cfg.signText) || 'HOME BASE' : '';
    const ways = [];                                         // (in a district, only the ways in nearest its middle)
    if (named && !k) cells((x, z, t) => { if (t === DOOR) for (const [, a, b] of SIDES) if (T(x + a, z + b) === OUT && T(x - (a ? 0 : 1), z - (a ? 1 : 0)) !== DOOR) ways.push(Math.hypot(2 * x - W + 1, 2 * z - L + 1)); });
    const most = ways.length > 4 ? Math.min(...ways) + 4 : Infinity;
    if (named && !k) cells((x, z, t) => {
      if (t !== DOOR || Math.hypot(2 * x - W + 1, 2 * z - L + 1) > most) return;
      for (const [s, fx, fz] of SIDES) {
        const dx = fx ? 0 : 1, dz = fx ? 1 : 0;
        if (T(x + fx, z + fz) !== OUT || T(x - dx, z - dz) === DOOR) continue;
        let w = 1, h = 0;
        while (T(x + dx * w, z + dz * w) === DOOR) w++;
        while (h < 40 && inside(x, Y + h + 1, z) && !v(x, Y + h + 1, z)) h++;
        if (h < 2) continue;
        let done = false;
        for (const [size, rows] of [[24, 3], [20, 3], [16, 2], [13, 2], [10, 2]]) {
          const tw = textWidth(named, size, serif);
          let n = Math.ceil((tw + 26) / 16); if ((n - w) % 2) n++;
          if (size > 20 && n > 8) continue;
          const row = a => { const l = Array.from({ length: n }, (_, i) => [x + dx * (a + i), z + dz * (a + i)]); return s === 'S' || s === 'W' ? l : l.reverse(); };
          for (const y of Array.from({ length: Math.max(0, H - Y - h - rows - 1) }, (_, i) => Y + h + 2 + i)) {
            const list = row((w - n) / 2);
            if (!standsOn(s, list, y, rows, true)) continue;
            const q = marquee(n, rows, { s: named, x: (16 * n - tw) >> 1, y: 8 * rows - (size >> 1), h: size, serif }), white = cfg.buildingSign === 'white' || noLights;
            if (!white) q.px.forEach((p, i) => { if (p === LETTER) q.px[i] = 2; });
            mount('name', 'the building sign', s, list, y, rows, q, `${size}|${white}|${named}`, { entry: true, outside: true, sign: named });
            done = true; break;
          }
          if (done) break;
        }
      }
    });

    // ---- direction signs over the corridors
    if (cfg.wayFinding === 'white' || cfg.wayFinding === 'lit') waySigns({ P, Y, W, L, high: sp => heightOf(k, sp), low: vaults[k], v, p, has, add, standing, lit: cfg.wayFinding === 'lit' && !noLights, mat: palette.detail.black, ink: rimOf(null) });

    // ---- a building's own name over its doors, where the base has several
    if (!k && (cfg.nameplates === 'white' || cfg.nameplates === 'lit')) {
      const { list, partOf } = buildingsOf(), glow = cfg.nameplates === 'lit' && !noLights;
      if (list.size > 1) cells((x, z, t) => {
        if (t === DOOR) for (const [s, fx, fz] of SIDES) {
          const dx = fx ? 0 : 1, dz = fx ? 1 : 0;
          if (T(x + fx, z + fz) !== OUT || T(x - dx, z - dz) === DOOR) continue;
          const sp = list.get(partOf(x, z)), name = sp && cleanName(sp.name); if (!name) continue;
          let w = 1, h = 0; while (T(x + dx * w, z + dz * w) === DOOR) w++;
          while (h < 40 && inside(x, Y + h + 1, z) && !v(x, Y + h + 1, z)) h++;
          if (h < 2) continue;
          const to = P.spaces.indexOf(sp), row = (a, n) => { const l = Array.from({ length: n }, (_, i) => [x + dx * (a + i), z + dz * (a + i)]); return s === 'S' || s === 'W' ? l : l.reverse(); };
          const large = [13, 10].map(size => { const tw = textWidth(name, size, serif); let n = Math.ceil((tw + 26) / 16); if ((n - w) % 2) n++; return { n, rows: 2, draw: () => marquee(n, 2, { s: name, x: (16 * n - tw) >> 1, y: 16 - (size >> 1), h: size, serif }) }; });
          const some = [...large, ...layOut(name, serif).map(b => ({ n: b.n, rows: b.rows, draw: () => board(b.n, b.rows, b.emblem ? design(to) % SMALL_COUNT : -1, b.lines) }))].filter(q => (q.n - w) % 2 === 0);
          const at = some.flatMap(q => [2, 1, 3, 4].map(u => [q, Y + h + u])).find(([q, y]) => y + q.rows < H && standsOn(s, row((w - q.n) / 2, q.n), y, q.rows, true));
          if (!at) continue;
          const [q, y] = at, pic = q.draw(); if (glow) pic.px.forEach((c, i) => { if (c === LETTER) pic.px[i] = 2; });
          mount('signs', 'a building\'s name', s, row((w - q.n) / 2, q.n), y, q.rows, pic, `own|${glow}|${name}`, { entry: true, outside: true, line: roleBlock('bar', to), sign: name });
        }
      });
    }

    // ---- maps and lists of rooms: beside the ways in, and on other floors by the middle
    const guide = ['map', 'list', 'both'].includes(cfg.directory) ? cfg.directory : '';
    if (guide) {
      // the buildings on this floor: rooms joined by doors
      const part = new Int32Array(W * L).fill(-1), inside = (x, z) => { const t = T(x, z); return t !== OUT && t !== WALL; }, sizes = [];
      const partOf = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? -1 : part[x + W * z];
      cells((x, z) => {
        if (!inside(x, z) || partOf(x, z) >= 0) return;
        const id = sizes.length, todo = [[x, z]], met = new Set(); part[x + W * z] = id;
        while (todo.length) {
          const [a, b] = todo.pop(), sp = room(a, b); if (sp && sp.box && sp.kind !== 'corridor' && !sp.bridge) met.add(sp);
          for (const [, dx, dz] of SIDES) { const c = a + dx, d = b + dz; if (inside(c, d) && c >= 0 && d >= 0 && c < W && d < L && part[c + W * d] < 0) { part[c + W * d] = id; todo.push([c, d]); } }
        }
        sizes.push(met.size);
      });
      let from = [];
      cells((x, z, t) => { if (t === DOOR) for (const [, dx, dz] of SIDES) if (T(x + dx, z + dz) === OUT && room(x - dx, z - dz) && !from.some(([a, b]) => Math.abs(a - x) + Math.abs(b - z) < 14)) from.push([x - dx, z - dz]); });
      if (!from.length) {
        // (where most people pass: the open floor of a corridor or hall nearest the plot's middle)
        let best = null;
        cells((x, z) => { const sp = room(x, z); if (!sp || sp.bridge || sp.kind === 'room') return; const d = Math.hypot(2 * x - W + 1, 2 * z - L + 1); if (!best || d < best[0]) best = [d, x, z]; });
        if (best) from.push(best.slice(1));
      }
      // (a small building needs no map: where none has four rooms, one building near the middle gets a map of them all)
      const big = from.filter(([x, z]) => sizes[partOf(x, z)] >= 4), whole = !big.length, off = ([x, z]) => Math.hypot(2 * x - W + 1, 2 * z - L + 1);
      from = whole ? from.sort((a, b) => off(a) - off(b)).slice(0, 1) : big;
      const allRooms = P.spaces.map((sp, i) => ({ sp, i })).filter(({ sp }) => sp && sp.box && sp.kind !== 'corridor' && !sp.bridge && cleanName(sp.name));
      const extent = own => { let x0 = W, z0 = L, x1 = 0, z1 = 0; cells((x, z, t) => { if (t !== OUT && (whole || partOf(x, z) === own || t === WALL && SIDES.some(([, dx, dz]) => partOf(x + dx, z + dz) === own))) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }); return [x0, z0, x1, z1]; };
      // the plot's roads and paths: what is laid outside, where it has any
      const laid = k ? null : P.lay.ground, on = (x, z) => laid && x >= 0 && z >= 0 && x < W && z < L && T(x, z) === OUT ? laid[x + W * z] : 0;
      const isRoad = (x, z) => on(x, z) === GROUND.ROAD || on(x, z) === GROUND.LINE, isPath = (x, z) => on(x, z) === GROUND.PATH || on(x, z) === GROUND.PLAZA, isWay = (x, z) => isRoad(x, z) || isPath(x, z);
      // the rooms from mid, nearest first, with the way to each: f is ahead, right to the right
      const nearest = (rooms, right, dx, dz, mid) => rooms.map(({ sp }) => {
        const a = (sp.box.x0 + sp.box.x1) / 2 - mid[0], b = (sp.box.z0 + sp.box.z1) / 2 - mid[1], f = -a * dx - b * dz, r = a * right[0] + b * right[1];
        return { s: cleanName(sp.name), d: Math.hypot(a, b), dir: Math.abs(f) >= Math.abs(r) ? f > 0 ? 0 : 2 : r > 0 ? 1 : 3 };
      }).sort((a, b) => a.d - b.d).filter((q, i, l) => l.findIndex(o => o.s === q.s) === i);
      const drawList = (n, rows, right, dx, dz, mid, rooms, title, one) => directory(n, rows, title, fillList(nearest(rooms, right, dx, dz, mid), n, one ? Math.floor((16 * rows - 20) / 7) : LIST_ROWS, !one));
      const drawMap = (n, rows, right, dx, dz, mid, box, shownIn, tints, ways) => {
        const [x0, z0, x1, z1] = box, w = right[0] ? x1 - x0 + 1 : z1 - z0 + 1, l = right[0] ? z1 - z0 + 1 : x1 - x0 + 1, tint = i => { const b = roleBlock('bar', i); let j = tints.findIndex(q => is(q, b)); if (j < 0) j = tints.push(b) - 1; return TINTS + j; };
        // across the map and down it, as cells of the plan and back
        const cell = (a, b) => [right[0] ? right[0] > 0 ? x0 + a : x1 - a : dx > 0 ? x0 + b : x1 - b, right[0] ? dz > 0 ? z0 + b : z1 - b : right[1] > 0 ? z0 + a : z1 - a];
        const at = (a, b) => { if (a < 0 || b < 0 || a >= w || b >= l) return null; const [x, z] = cell(a, b), sp = room(x, z); return sp && shownIn(sid(x, z)) ? { id: sid(x, z), k: sp.kind === 'corridor' || sp.bridge ? LETTER : tint(sid(x, z)) } : ways && isWay(x, z) ? { id: -2, k: LETTER } : null; };
        const here = [right[0] ? (right[0] > 0 ? mid[0] - x0 : x1 - mid[0]) + 0.5 : (right[1] > 0 ? mid[1] - z0 : z1 - mid[1]) + 0.5, right[0] ? (dz > 0 ? mid[1] + dz - z0 : z1 - mid[1] - dz) + 0.5 : (dx > 0 ? mid[0] + dx - x0 : x1 - mid[0] - dx) + 0.5];
        return floorMap(n, rows, w, l, at, here);
      };
      const listSizes = (rooms, x, z) => {
        const near = nearest(rooms, [1, 0], 0, 1, [x, z]).map(q => q.s), need = Math.ceil(listWidth(near.slice(0, LIST_ROWS + 1)) / 16), two = near.length > LIST_ROWS && fillList(near.map(s => ({ s })), 5, LIST_ROWS, true).length > LIST_ROWS;
        return [two ? [5, 4, 3].filter(n => n >= need) : [3, 4, 5].filter(n => n >= need), [5, 4, 3].filter(n => n < need)].map(l => l.map(n => [n, 3]));
      };
      // (a building goes by its hall's name, or its largest room's)
      const inPart = new Map(), named = new Map(); cells((x, z) => { if (sid(x, z) >= 0) inPart.set(sid(x, z), partOf(x, z)); });
      for (const { sp, i } of allRooms) { const was = named.get(inPart.get(i)), w = q => (q.kind === 'hub' ? 1e6 : 0) + (q.area | 0); if (!was || w(sp) > w(was)) named.set(inPart.get(i), sp); }
      const buildings = [...named.values()].map(sp => ({ sp: P.lay.necro && sp.kind === 'hub' ? { ...sp, name: 'Great Pyramid' } : sp }));
      if (laid) signsOut = mapSigns(guide, { Y, T, on, isRoad, isPath, buildings, drawMap, drawList });
      if (signsOut && whole) from = [];
      for (const [ax, az] of from) for (const what of guide === 'both' ? ['map', 'list'] : [guide]) {
        const own = partOf(ax, az), shownIn = i => whole || mine.has(i), mine = new Set(); cells((x, z) => { if (partOf(x, z) === own) mine.add(sid(x, z)); });
        const rooms = allRooms.filter(({ i }) => shownIn(i)); if (rooms.length < 2) continue;
        // (a list goes where its names fit whole, if it can: the narrowest such board first)
        // the nearest stretch of wall it fits on, the largest first, and only then one with a light bar on it
        let best = null;
        const sizes = what === 'map' ? [[[5, 4], [4, 4], [5, 3], [4, 3], [3, 3], [3, 2]]] : listSizes(rooms, ax, az);
        for (const [some, over] of sizes.flatMap(l => [[l, false], [l, true]])) for (const [n, rows] of best ? [] : some) {
          for (const [s, dx, dz] of SIDES) cells((x, z, t) => {
            if (t !== WALL || Math.abs(x - ax) + Math.abs(z - az) > 18) return;
            const list = Array.from({ length: n }, (_, i) => dx ? [x, z + i] : [x + i, z]), sp = room(x + dx, z + dz);
            if (!sp || sp.bridge || partOf(x + dx, z + dz) !== own || sp.kind === 'room' && sp !== room(ax, az) || !list.every(([a, b]) => T(a, b) === WALL && room(a + dx, b + dz) === sp)) return;
            const d = Math.hypot(x + (dx ? 0 : (n - 1) / 2) - ax, z + (dx ? (n - 1) / 2 : 0) - az);
            if (best && best.d <= d) return;
            for (const y of rows > 3 ? [Y + 1, Y + 2] : [Y + 2, Y + 1]) if (standsOn(s, list, y, rows, over)) { best = { d, s, dx, dz, n, rows, y, list: s === 'S' || s === 'W' ? list : list.reverse() }; break; }
          });
          if (best) break;
        }
        if (!best) continue;
        const { s, dx, dz, n, rows, y, list } = best, mid = [0, 1].map(j => (list[0][j] + list[n - 1][j]) / 2), id = `${what}|${k}|${list[0]}`;
        // as you look at it: right along the wall, and ahead through it
        const right = [list[1][0] - list[0][0], list[1][1] - list[0][1]], ink = rim(sid(list[0][0] + dx, list[0][1] + dz)), more = { entry: true, ink };
        if (what === 'list') {
          mount('guide', 'a list of rooms', s, list, y, rows, drawList(n, rows, right, dx, dz, mid, rooms, storeys.length > 1 ? `FLOOR ${k + 1}` : 'ROOMS'), id, more);
          continue;
        }
        const tints = [], q = drawMap(n, rows, right, dx, dz, mid, extent(own), shownIn, tints);
        mount('guide', 'a floor map', s, list, y, rows, q, id, { ...more, tints });
      }
    }

    const screenAt = new Map();                                // where a room's screens are: a desk may stand under them
    // ---- screens: in the middle of a room's longest free wall
    if (cfg.screens === 'hub' || cfg.screens === 'rooms') {
      const best = new Map();
      walls((s, list, r, dx, dz) => {
        if (P.spaces[r].kind === 'corridor' || cfg.screens === 'hub' && P.spaces[r].kind !== 'hub') return;
        const N = list.length, rows = standsOnAny(s, list, 3) ? 3 : 2;
        const free = list.map(q => T(...q) === WALL && standsOn(s, [q], Y + 2, rows) && !partOf(q[0], Y + 3, q[1], ['pillar', 'support', 'frame']));
        for (let a = 0; a < N; a++) if (free[a]) {
          let e = a; while (e + 1 < N && free[e + 1]) e++;
          const len = e - a + 1, n = Math.min(len, 5 - (len % 2 ? 0 : 1)), from = a + ((len - n) >> 1), cells = list.slice(from, from + n);
          if (n >= 3) {
            // (the widest; of those alike, the one in the middle of its wall, and then the one farthest out)
            const mid = [0, 1].map(j => cells[0][j] + cells[n - 1][j]), out = Math.abs(mid[0] - W + 1) + Math.abs(mid[1] - L + 1), rank = [n * rows, -Math.abs(a + e - N + 1), out], was = best.get(r);
            const more = was ? rank.map((q, i) => q - was[0].rank[i]).find(q => q) || 0 : 1;
            if (more > 0) best.set(r, [{ rank, s, cells, rows }]); else if (!more) was.push({ rank, s, cells, rows });
          }
          a = e;
        }
      });
      for (const [r, list] of best) for (const { s, cells, rows } of list) {
        screenAt.set(r, [...(screenAt.get(r) || []), { s, cells }]);
        const { far, way } = placeOf(s, cells), i = (design(r) * 5 + far * 3 >> 1) % SCREEN_COUNT[way === '=' ? 1 : 0];
        mount('screens', 'a screen', s, cells, Y + 2, rows, screen(cells.length, rows, i, way), `${i}|${way}`, { line: roleBlock('bar', r), ink: rim(r) });
      }
    }
    function standsOnAny(s, list, rows) { let n = 0; for (const q of list) { n = T(...q) === WALL && standsOn(s, [q], Y + 2, rows) ? n + 1 : 0; if (n > 2) return true; } return false; }

    // ---- a crest over each doorway, on both sides
    if (cfg.doorCrest) {
      cells((x, z, t) => {
        if (t !== DOOR) return;
        const axis = wallish(x - 1, z) || wallish(x + 1, z) ? 'x' : 'z', [dx, dz] = axis === 'x' ? [1, 0] : [0, 1];
        if (T(x - dx, z - dz) === DOOR) return;
        let w = 1, h = 0;
        while (T(x + dx * w, z + dz * w) === DOOR) w++;
        while (h < 40 && inside(x, Y + h + 1, z) && !v(x, Y + h + 1, z)) h++;
        if (h < 2) return;
        for (const s of axis === 'x' ? ['S', 'N'] : ['E', 'W']) {
          const [, fx, fz] = SIDES.find(q => q[0] === s), sp = sid(x + fx, z + fz);
          if (sp < 0) continue;
          const list = Array.from({ length: w + 2 }, (_, i) => [x + dx * (i - 1), z + dz * (i - 1)]);
          const free = y => y <= top && list.every(([a, b]) => wallish(a, b) && solid(a, y, b) && !has(a, y, b) && !v(a + fx, y, b + fz));
          const y = [Y + h + 1, Y + h + 2, Y + h + 3].find(free);
          if (y) draw('crests', 'a door crest', s, s === 'S' || s === 'W' ? list : list.reverse(), y, 1, `crest:${design(sp) % CREST_COUNT}:${design(sp)}`, sp);
        }
      });
      place();
    }

    // ---- floor borders: rooms, and the core unless it has floor edge lines
    // (one colour a room, by what most of its floor is made of)
    const style = cfg.floorBorder, borders = ['lines', 'hazard', 'circuit', 'own'].includes(style);
    const floors = new Map(), lines = new Map();
    const medals = ['mix', ...Array.from({ length: MEDAL_COUNT }, (_, i) => String(i)), 'glass', 'own'].includes(cfg.medallions), window = cfg.medallions === 'glass' && (glassDesign || designFor(cfg.preset, cfg.style));
    if (borders || medals) cells((x, z) => { const s = sid(x, z), q = p(x, Y, z); if (s < 0 || !solid(x, Y, z)) return; const m = floors.get(s) || new Map(), b = `${q.id}|${q.meta}`; m.set(b, { q, n: (m.get(b)?.n || 0) + 1 }); floors.set(s, m); });
    const lineOf = s => {
      if (!lines.has(s)) {
        const { q } = [...floors.get(s).values()].reduce((a, c) => c.n > a.n ? c : a), b = bright(q);
        // (the first of these that stands out from the floor)
        lines.set(s, [tinted || [roleBlock('accent', s), palette.frame, palette.pillar].find(r => dull(r) && Math.abs(bright(r) - b) > 45) || palette.detail[b > 110 ? 'black' : 'white'], q]);
      }
      return lines.get(s);
    };
    // (their plates stand out from the floor and from the room's stripes across it)
    const medalInk = s => {
      if (tinted) return tinted;
      const a = bright(lineOf(s)[1]), b = bright(roleBlock('accent', s)), all = [palette.frame, palette.pillar, palette.detail.black, palette.detail.white].filter(r => dull(r));
      const far = r => Math.min(Math.abs(bright(r) - a), Math.abs(bright(r) - b));
      return all.find(r => far(r) > 40) || all.reduce((m, r) => far(r) > far(m) ? r : m);
    };
    // ---- floor medallions: a picture in the middle of a room's floor
    if (medals) P.spaces.forEach((sp, r) => {
      if (!sp || !sp.box || sp.kind === 'corridor' || sp.bridge || !floors.has(r)) return;
      const { x0, z0, x1, z1 } = sp.box, w = x1 - x0 + 1, l = z1 - z0 + 1;
      const kind = `medal:${cfg.medallions === 'own' ? own('medallions') : cfg.medallions === 'mix' ? design(r) % MEDAL_COUNT : cfg.medallions}`;
      for (let n = Math.min(cfg.medallions === 'own' ? 5 : sp.kind === 'hub' ? 11 : 9, Math.floor(Math.min(w, l) * 0.72)); n > 2; n--) {
        // (as odd or even as the room is, each way)
        const a = n - (n + w) % 2, b = n - (n + l) % 2, X = x0 + (w - a) / 2, Z = z0 + (l - b) / 2, list = [];
        if (Math.min(a, b) < 3) break;
        let bad = 0;
        for (let i = 0; i < b; i++) for (let c = 0; c < a; c++) {
          const face = ['S', kind, a, b, c, i, 1], x = X + c, z = Z + i;
          if (window ? !glassMedal(window, a, b, c, i) : !inked(face)) continue;
          const q = p(x, Y, z), light = lit && !!q && (q.glow || q.light > 0) && wholeOrLamp(q) && !isHung(x, Y, z);
          if (sid(x, z) !== r || !solid(x, Y, z) && !light || has(x, Y, z) || v(x, Y + 1, z)) { bad++; continue; }
          // (a floor light gives way to a lamp under the picture, in the floor as it is beside it)
          const by = light && SIDES.map(([, dx, dz]) => [x + dx, z + dz]).find(([e, f]) => sid(e, f) === r && solid(e, Y, f));
          if (light && !by) bad++; else list.push([x, z, face, by && p(by[0], Y, by[1])]);
        }
        if (bad) continue;
        if (window) for (const [x, z, [, , , , c, i], mat] of list) add(x, Y, z, 'medals', 'a stained glass floor', `${window}|${a}|${b}|${c}|${i}|${!!mat}|${noLights}`, m => { const at = glassMedal(window, a, b, c, i), glow = noLights ? m.block('white') : m.lamp; return { at: (x, y, z) => { const g = at(x, z); return !g ? m.body : g === 'rim' ? m.frame : g === 'lead' ? y > 12 ? m.block('black') : glow : y > 13 ? m.block(`tint${g[0].toUpperCase()}${g.slice(1)}`) : glow; } }; }, { ...(mat && { mat, any: true }), ink: medalInk(r) });
        else for (const [x, z, face, mat] of list) made.set(`${x},${Y},${z}`, { x, y: Y, z, mat, grp: 'medals', what: 'a floor medallion', sps: [r], faces: [face] });
        break;
      }
    });
    place();
    // (circuit lines run along each straight stretch, set into the floor beside the wall)
    const straight = (x, z) => { const n = near8.filter(([a, b]) => wallish(x + a, z + b)), o = n.filter(([a, b]) => !a || !b); return o.length === 1 && n.every(([a, b]) => o[0][0] ? a === o[0][0] : b === o[0][1]); };
    if (style === 'circuit') {
      bays((x, z, dx, dz) => {
        const a = x + dx, b = z + dz, sp = room(a, b);
        return wallish(x, z) && sp && sp.kind !== 'corridor' && !sp.bridge && !has(a, Y, b) && solid(a, Y, b) && !whole(p(a, Y + 1, b)) && straight(a, b) ? String(sid(a, b)) : null;
      }, 5, (s, list, r) => {
        const [, dx, dz] = SIDES.find(q => q[0] === s), { far, way } = placeOf(s, list), kind = bandKind('circuit', design(r) + far);
        draw('borders', 'a floor border', s, list.map(([x, z]) => [x + dx, z + dz]), Y, 1, kind + (runsOneWay(kind) ? way : ''), +r, true);
      });
      place();
    }
    // (across a strip of the line's own block, the floor's colour takes its place)
    if (borders) cells((x, z) => {
      const sp = room(x, z);
      if (!sp || sp.kind === 'corridor' || sp.bridge || has(x, Y, z) || !solid(x, Y, z) || whole(p(x, Y + 1, z))) return;
      const walls = near8.filter(([a, b]) => wallish(x + a, z + b));
      if (!walls.length || style === 'circuit' && straight(x, z)) return;
      if (style === 'own') {
        const s = (SIDES.find(([, dx, dz]) => walls.some(([a, b]) => a === -dx && b === -dz)) || SIDES.find(([, , dz]) => dz && walls.some(([, b]) => b === -dz)))[0];
        draw('borders', 'a floor border', s, [[x, z]], Y, 1, own('floorBorder') + (placeOf(s, [[x, z]]).way === '<' ? '<' : ''), P.SID(x, z), true); return;
      }
      add(x, Y, z, 'borders', 'a floor border', `${walls.join(';')}|${style}|${style === 'hazard' && `${2 * x >= W}|${2 * z >= L}`}`, m => ({ at: border(walls, m, style, [2 * x >= W, 2 * z >= L]) }), { line: lineOf(P.SID(x, z)).find((r, i) => i || !is(p(x, Y, z), r)) });
    });

    place();
    // ---- window frames, and stained glass in them: one picture over each window
    const arched = cfg.windowFrames === 'sasharch', framed = arched ? 'sash' : ['plain', 'cross', 'pointed', 'round', 'tracery', 'sash'].includes(cfg.windowFrames) ? cfg.windowFrames : '', glassKind = glassDesign;
    if (framed || glassKind) {
      const indoors = new Set(); for (const i of model.panes || []) if (i >= Y * W * L && i <= top * W * L + W * L) indoors.add(i % (W * L));
      const panes = [], groups = new Map(), // (which way it runs, and its glass: a window outside, one onto a courtyard, or one inside)
      pane = (x, z) => { if (T(x, z) !== WALL) return null; if (indoors.has(x + W * z)) return { axis: T(x + 1, z) === FLOOR && T(x - 1, z) === FLOOR ? 'z' : 'x', glass: palette.glass || palette.window, t: 'in' }; for (const [t, glass] of [[OUT, palette.window], [COURT, palette.glass]]) { const outs = SIDES.filter(([, dx, dz]) => T(x + dx, z + dz) === t); if (outs.length === 1) return t === COURT && SIDES.some(([, dx, dz]) => room(x + dx, z + dz)?.bridge) ? null : { axis: outs[0][1] ? 'z' : 'x', glass, t }; if (outs.length) return null; } return null; };
      cells((x, z) => {
        const of = pane(x, z);
        if (!of) return;
        const { axis, glass, t } = of;
        const step = a => axis === 'x' ? [x + a, z] : [x, z + a], win = (a, y) => { const [X, Z] = step(a); return T(X, Z) === WALL && is(p(X, y, Z), glass) && pane(X, Z)?.t === t; };
        for (let y = Y + 1; y <= top; y++) if (win(0, y) && !has(x, y, z)) panes.push({ x, y, z, axis, win, t });
      });
      if (glassKind) {
        // the blocks of each window: from its left end and its foot; a window that is no full rectangle gets a plain pattern
        const at = new Map(panes.map(q => [`${q.x},${q.y},${q.z}`, q])), far = new Map();
        for (const q of panes) if (!groups.has(q)) {
          const g = { list: [q] }, of = c => c.axis === 'x' ? c.x : c.z; groups.set(q, g);
          for (const c of g.list) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at.get(c.axis === 'x' ? `${c.x + a},${c.y + b},${c.z}` : `${c.x},${c.y + b},${c.z + a}`); if (n && n.axis === q.axis && !groups.has(n)) { groups.set(n, g); g.list.push(n); } }
          const us = g.list.map(of), ys = g.list.map(c => c.y);
          g.of = of; g.u0 = Math.min(...us); g.y0 = Math.min(...ys); g.w = Math.max(...us) - g.u0 + 1; g.h = Math.max(...ys) - g.y0 + 1; g.whole = g.list.length === g.w * g.h;
          g.off = Math.abs(2 * g.u0 + g.w - (q.axis === 'x' ? W : L)); g.wall = `${q.axis}${q.axis === 'x' ? Math.min(q.z, L - 1 - q.z) : Math.min(q.x, W - 1 - q.x)}`;
          if (!far.has(g.wall)) far.set(g.wall, new Set()); far.get(g.wall).add(g.off);
        }
        // (its colours and motif: the next ones along its wall, counted from the wall's middle, so a mirrored plan's windows match)
        for (const q of panes) { const g = groups.get(q); g.look ??= ([...far.get(g.wall)].filter(o => o < g.off).length + k) % 6; }
      }
      const pictures = new Map();
      for (const q of panes) {
        const { x, y, z, axis, win, t } = q, near = near8.filter(([a, b]) => !win(a, y + b)), g = groups.get(q);
        let head = null;
        if (framed === 'pointed' && !win(0, y + 1)) {
          let l = 0, r = 0;
          while (win(-l - 1, y)) l++; while (win(r + 1, y)) r++;
          const n = l + r + 1;
          if (n < 3 && [...Array(n).keys()].every(i => !win(i - l, y + 1) && win(i - l, y - 1))) head = [l, n];
        }
        // (over the window's top rows, if they are all as wide)
        let arch = null;
        if (arched || framed === 'round' || framed === 'tracery') {
          const ends = h => { let l = 0, r = 0; while (l < 12 && win(-l - 1, h)) l++; while (r < 12 && win(r + 1, h)) r++; return [l, r]; };
          let up = 0; while (win(0, y + up + 1)) up++;
          let down = 0; while (win(0, y - down - 1)) down++;
          const [l, r] = ends(y + up), n = l + r + 1, tall = up + down + 1, rise = arched || framed === 'round' ? 8 * n - 2 : (8 * n - 2) * 1.73, rows = Math.min(Math.ceil((rise + 2 + (framed === 'tracery' ? 3 : 0)) / 16), Math.max(1, tall - 1));
          const same = Array.from({ length: Math.min(rows, tall) }, (_, i) => ends(y + up - i)).every(q => q[0] === l && q[1] === r);
          if (same && tall > 1) arch = up < rows ? { style: arched ? 'round' : framed, n, i: l, rows, r: up } : framed === 'tracery' ? { style: 'mullions', n, i: l, rows, r: up } : null;
        }
        let pic = null, key = '';
        if (g) {
          const full = cfg.stainedFill === 'full', id = `${glassKind}|${g.w}|${g.h}|${g.look}|${full}|${g.whole}`, c = 16 * (g.of(q) - g.u0), r = 16 * (y - g.y0);
          if (!pictures.has(id)) pictures.set(id, stained(glassKind, g.w, g.h, g.look, full, g.whole));
          const draw = pictures.get(id); pic = (u, v) => draw(c + u, r + v); key = `|${id}|${c}|${r}`;
        }
        add(x, y, z, 'frames', g ? 'stained glass' : 'a frame', `${axis}|${near.join(';')}|${framed}|${head}|${arch ? `${arch.style}${arch.n},${arch.i},${arch.rows},${Math.min(arch.r, arch.rows)}` : ''}${key}`, m => ({ at: frame(axis, near, framed, head, m, pic, arch) }), { any: true, outside: t !== 'in' });
      }
    }

    // ---- wall panels: on the plain wall inside, from above the skirting to under the bands
    if (['plain', 'rust', 'tech', 'rings', 'circuits', 'mix', 'glyphs', 'own'].includes(cfg.wallPanels)) {
      const rust = cfg.wallPanels === 'rust', plainly = rust || cfg.wallPanels === 'plain', glyphs = cfg.wallPanels === 'glyphs', frameOf = r => glyphs ? PANEL_COUNT : design(r) % PANEL_COUNT;
      const not = ['skirting', 'pillar', 'base', 'frame', 'accent', 'trim', 'support'], faces = new Map();
      const plain = (x, y, z) => T(x, z) === WALL && solid(x, y, z) && !has(x, y, z) && !partOf(x, y, z, not);
      const lantern = (x, z) => { for (let y = Y + 1; y <= top; y++) if (has(x, y, z) && !v(x, y, z)) return true; return false; };     // (in the open cell (x, z))
      const column = (x, z, dx, dz) => {                         // the plain blocks of this column, from and to, and the room
        const r = sid(x + dx, z + dz);
        if (r < 0 || T(x, z) !== WALL || P.spaces[r].bridge || lantern(x + dx, z + dz)) return null;
        const ok = y => y <= top && plain(x, y, z) && !v(x + dx, y, z + dz);
        let lo = Y + 2;
        if (!ok(lo)) lo++;
        if (!ok(lo)) return null;
        let hi = lo; while (ok(hi + 1)) hi++;
        return hi - lo > (plainly ? 1 : 0) ? [lo, hi, r].join() : null;
      };
      // what is in the frame: a mix goes from emblem to circuits to bar graph (nothing in a small one, which would look crowded)
      const fillOf = (n, rows, i) => {
        if (glyphs) return n > 1 ? ['glyphs', i % 18] : null;
        if (cfg.wallPanels === 'own') return n > 1 && rows > 1 ? ['own', own('wallPanels').slice(4)] : null;
        const f = rows < 3 || n * rows < 8 ? null : cfg.wallPanels === 'mix' ? n < 3 ? 'circuit' : ['emblem', 'circuit', 'graph'][i % 3] : { rings: 'emblem', circuits: 'circuit' }[cfg.wallPanels];
        return f && (n > 2 || f === 'circuit') ? [f, f === 'emblem' ? i % RING_COUNT : Math.floor(i / 3) % 6] : null;
      };
      // one design for each wall, by its size: a panel or a few, joined by lines that pass behind the lights, and plain wall round them
      if (!plainly && spread !== 'all') walls((s, list, r, dx, dz) => {
        const n = list.length, cols = list.map(([x, z]) => column(x, z, dx, dz)), tall = q => q ? q.split(',')[1] - q.split(',')[0] + 1 : 0, rows = Math.max(...cols.map(tall));
        if (rows < 2) return;
        const main = cols.find(q => tall(q) === rows), [lo, hi] = main.split(',').map(Number);
        const light = ([x, z]) => { if (T(x, z) !== WALL) return false; const hung = lantern(x + dx, z + dz); for (let y = lo; y <= hi; y++) if (!hung && plain(x, y, z) || !solid(x, y, z) && !has(x, y, z) || v(x + dx, y, z + dz)) return false; return true; };
        const free = cols.map((q, i) => q === main ? 1 : light(list[i]) ? 2 : 0);
        const at = spots(n, goalsOf(n, i => free[i]), Math.max(3, Math.min(6, rows + 1, n >> 1)), (a, b) => { for (let i = a; i <= b; i++) if (free[i] !== 1) return false; return true; });
        if (!at.length) return;
        chosen.set(`${s}|${list[0]}`, at.map(([a, w]) => [a + w / 2, 4]));
        const i0 = design(r) + placeOf(s, list).far, parts = [], order = [...new Set(at.map(([a, w]) => Math.abs(2 * a + w - n)))].sort((a, b) => a - b);
        for (const [a, w] of at) { const f = fillOf(w, rows, i0 + order.indexOf(Math.abs(2 * a + w - n))); parts.push(['p' + a, w, ...(f || ['', 0])].join('-')); }
        if (!glyphs) { const reach = spread === 'few' ? 4 : 3, open = (a, b) => { let k = 0; while (a + b * k >= 0 && a + b * k < n && free[a + b * k]) k++; return k; };
        at.forEach(([a, w], i) => {
          const next = at[i + 1], end = a + w, go = open(end, 1), gap = next ? next[0] - end : 0;
          if (next && go >= gap && gap <= 8) parts.push(`l${end}-${gap}-both`);
          else if (Math.min(reach, go - 1) > 0) parts.push(`l${end}-${Math.min(reach, go - 1)}-right`);
          const back = open(a - 1, -1), before = at[i - 1], was = before ? a - before[0] - before[1] : 0, k = Math.min(reach, back - 1);
          if (!(before && back >= was && was <= 8) && k > 0) parts.push(`l${a - k}-${k}-left`);
        }); }
        draw('panels', 'a tech panel', s, list, hi, rows, `wall:${frameOf(r)}:${design(r) % LINK_COUNT}:${parts.join('_')}`, r, false, plain);
      });
      else bays(column, 4, (s, list, t) => {
        const [lo, hi, r] = t.split(',').map(Number), n = list.length;
        if (rust && n < 2) return;
        if (!plainly) {
          if (n < 2 && hi - lo < 2) return;
          const rows = hi - lo + 1, fill = fillOf(n, rows, design(r) + placeOf(s, list).far);
          draw('panels', 'a tech panel', s, list, hi, rows, `panel:${frameOf(r)}${fill ? ':' + fill.join(':') : ''}`, r);
          return;
        }
        list.forEach(([x, z], c) => {
          for (let y = lo; y <= hi; y++) {
            const u = s === 'S' || s === 'W' ? c : n - 1 - c, near = near8.filter(([a, b]) => u + a < 0 || u + a >= n || y + b < lo || y + b > hi), k = `${x},${y},${z}`;
            if (!near.length && !rust) continue;
            if (!faces.has(k)) faces.set(k, { x, y, z, faces: [] });
            faces.get(k).faces.push([s, near]);
          }
        });
      });
      for (const e of faces.values()) if (!made.has(`${e.x},${e.y},${e.z}`)) add(e.x, e.y, e.z, 'panels', rust ? 'a rust panel' : 'a panel moulding', (rust ? 'rust|' : '') + e.faces.map(f => f.join(':')).join('|'), m => ({ at: (rust ? rusted : panel)(e.faces, m) }));
      place();
    }

    // ---- patterns in the accent bands
    const pattern = cfg.bandPattern, tech = pattern === 'mix' || pattern === 'own' || BAND_NAMES.includes(pattern);
    const bandOf = (pattern, r, n) => pattern === 'own' ? own('bandPattern') : bandKind(pattern === 'mix' ? TECH_BANDS[design(r) % TECH_BANDS.length] : pattern, design(r) + n);
    // (one that runs one way; your own drawing is only turned round)
    const turned = (kind, way) => runsOneWay(kind) && !(kind.startsWith('own:') && way === '=') ? way : '';
    // how full a loading bar is: another number wherever it hangs, the same for its mirror images
    const full = (kind, list, y) => {
      if (!kind.startsWith('band:loading')) return kind;
      const [a, b] = [list[0], list[list.length - 1]], u = Math.abs(a[0] + b[0] - W + 1), t = Math.abs(a[1] + b[1] - L + 1);
      return `${kind}:${1 + ((u * 7 + t * 13 + (u >> 3) * 5 + (t >> 3) * 3 + y * 17) % 11)}`;
    };
    if (tech) {
      const inBand = (x, y, z, dx, dz) => { const r = sid(x + dx, z + dz); return r >= 0 && T(x, z) === WALL && solid(x, y, z) && !has(x, y, z) && !v(x + dx, y, z + dz) && partOf(x, y, z, ['accent']) ? String(r) : null; };
      // under the wall's designs, or spread along the wall the same way
      if (spread !== 'all') walls((s, list, r, dx, dz) => {
        const n = list.length, goals = chosen.get(`${s}|${list[0]}`) || goalsOf(n, i => T(...list[i]) === WALL), big = Math.max(2, Math.min(5, ...goals.slice(1).map((g, i) => Math.floor(g[0] - goals[i][0]) - 1)));
        for (let y = Y + 2; y <= top; y++) {
          const free = list.map(([x, z]) => inBand(x, y, z, dx, dz) != null);
          for (const [a, w] of free.includes(true) ? spots(n, goals, big, (a, b) => { for (let i = a; i <= b; i++) if (!free[i]) return false; return true; }) : []) {
            // (one that runs one way starts from the wall's end, or runs out from the wall's middle)
            const off = 2 * a + w - n, kind = full(bandOf(pattern, r, Math.abs(off)), list.slice(a, a + w), y);
            draw('keys', 'a tech band', s, list.slice(a, a + w), y, 1, kind + turned(kind, !off ? '=' : off < 0 ? '' : '<'), r);
          }
        }
      });
      else for (let y = Y + 2; y <= top; y++) bays((x, z, dx, dz) => inBand(x, y, z, dx, dz), 5, (s, list, r) => {
        // (a room keeps to one family, and its designs take turns along the wall)
        const { far, way } = placeOf(s, list), kind = full(bandOf(pattern, r, far), list, y);
        draw('keys', 'a tech band', s, list, y, 1, kind + turned(kind, way), +r);
      });
      place();
    }
    // ---- a frieze outside: along the top of each outer wall, on its highest plain row
    const frieze = cfg.outsidePattern;
    if (frieze === 'key' || frieze === 'own' || BAND_NAMES.includes(frieze)) {
      // (it takes the place of the short lines over the windows, where they are in its row)
      const overWindow = (x, y, z) => thin.get(idx(x, y, z))?.what === 'window head line';
      const highest = (x, z, dx, dz) => {
        if (T(x, z) !== WALL || T(x + dx, z + dz) !== OUT || plans[k + 1] && plans[k + 1].T(x, z) !== OUT) return null;
        for (let y = top; y > Y + 3; y--) if (solid(x, y, z) && (!has(x, y, z) || overWindow(x, y, z)) && !(inside(x + dx, y, z + dz) && v(x + dx, y, z + dz)) && !partOf(x, y, z, ['base', 'pillar', 'frame', 'trim', 'support', 'bar'])) return String(y);
        return null;
      };
      bays(highest, 999, (s, list, h) => {
        const n = list.length, y = +h, put = (a, w) => {
          let i = a, e = a + w; const line = j => j >= 0 && j < n && overWindow(list[j][0], y, list[j][1]);
          while (line(i - 1)) i--; while (line(e)) e++;
          for (const [x, z] of list.slice(i, e)) if (overWindow(x, y, z)) thin.delete(idx(x, y, z));
          const part = list.slice(a, a + w), off = 2 * a + w - n, kind = frieze === 'own' ? own('outsidePattern') : full(bandKind(frieze, (n >> 1) + Math.abs(off)), part, y);
          draw('frieze', 'a frieze', s, part, y, 1, kind + turned(kind, !off ? '=' : off < 0 ? '' : '<'), null);
        };
        if (n < 2) return;
        if (frieze === 'key') { for (const [x, z] of list) { if (overWindow(x, y, z)) thin.delete(idx(x, y, z)); add(x, y, z, 'frieze', 'a frieze', `key|${s}`, m => ({ at: key([s], m) }), tinted ? { ink: tinted } : {}); } return; }
        if (spread !== 'all' && frieze !== 'own') { for (const [a, w] of spots(n, goalsOf(n, () => true), Math.min(5, n), () => true)) put(a, w); return; }
        const parts = Math.ceil(n / 5), at = i => { const t = i * n / parts; return t <= n / 2 ? Math.ceil(t - 0.5) : Math.floor(t + 0.5); };
        for (let i = 0; i < parts; i++) put(at(i), at(i + 1) - at(i));
      });
      place();
    }
    // ---- a Greek key there, and a line along the top of the skirting
    if (pattern === 'key' || cfg.skirtLines) cells((x, z, t) => {
      if (t !== WALL) return;
      for (let y = Y + 1; y <= top; y++) {
        if (has(x, y, z) || !solid(x, y, z)) continue;
        const band = pattern === 'key' && y > Y + 1 && partOf(x, y, z, ['accent']), foot = cfg.skirtLines && y === Y + 1 && partOf(x, y, z, ['skirting']);
        if (!band && !foot) continue;
        const sides = openSides(x, y, z);
        if (!sides.length) continue;
        if (foot) add(x, y, z, 'skirt', 'a skirting line', `${sides}`, m => ({ at: skirting(sides, m) }));
        else add(x, y, z, 'keys', 'a key pattern', `${sides}`, m => ({ at: key(sides, m) }));
      }
    });

    // ---- pillars: those that stand free, and the ones in the walls' corners
    // (not where a corner is cut off in steps, or sloped: there every step is a pillar, and carving them all is a jumble:
    // inside a room only the middle step is carved)
    const pillarish = q => is(q, palette.pillar) || is(q, palette.support);
    const stepped = (x, y, z) => T(x, z) === WALL && near8.some(([a, b]) => { const q = was(x + a, y, z + b); return T(x + a, z + b) === WALL && !!q && (q.shape != null || pillarish(q)); });
    const middle = (x, y, z) => {
      const sees = (a, b) => T(a, b) === WALL && pillarish(was(a, y, b)) && SIDES.some(([, dx, dz]) => sid(a + dx, b + dz) >= 0 && !v(a + dx, y, b + dz));
      return sees(x, z) && !SIDES.some(([, dx, dz]) => T(x + dx, z + dz) === OUT) && [1, -1].some(b => sees(x + 1, z + b) && sees(x - 1, z - b));
    };
    // (tech strips are for rooms: none on the outside of a wall)
    const carvedSides = (x, y, z) => openSides(x, y, z).filter(s => { if (cfg.pillarCarve !== 'tech' || T(x, z) !== WALL) return true; const [, dx, dz] = SIDES.find(q => q[0] === s); return sid(x + dx, z + dz) >= 0; });
    if (['groove', 'flutes', 'bands', 'tech', 'rivets'].includes(cfg.pillarCarve)) cells((x, z) => {
      const carvable = y => pillarish(was(x, y, z)) && solid(x, y, z) && !has(x, y, z) && !corbels.has(idx(x, y, z)) && carvedSides(x, y, z).length > 0 && (!stepped(x, y, z) || middle(x, y, z));
      for (let y = Y + 1; y <= top; y++) {
        if (!carvable(y)) continue;
        const y0 = y; while (y < top && carvable(y + 1)) y++;
        if (y - y0 < 1) continue;
        if (cfg.pillarCarve === 'tech') {
          const n = y - y0 + 1, sp = SIDES.map(([, dx, dz]) => sid(x + dx, z + dz)).filter(q => q >= 0).sort((a, b) => design(a) - design(b))[0] ?? null;   // (of the rooms beside it, the same one on a mirrored plan)
          for (let c = y0; c <= y; c++) for (const q of carvedSides(x, c, z)) { const k = `${x},${c},${z}`; if (!made.has(k)) made.set(k, { x, y: c, z, grp: 'grooves', what: 'a tech strip', sps: [], faces: [] }); made.get(k).sps.push(sp); made.get(k).faces.push([q, `column:${sp == null ? 0 : design(sp) % COLUMN_COUNT}`, 1, n, 0, y - c]); }
          continue;
        }
        for (let c = y0; c <= y; c++) { const sides = carvedSides(x, c, z), end = c === y0 ? -1 : c === y ? 1 : 0; add(x, c, z, 'grooves', 'carving', `${cfg.pillarCarve}|${sides}|${end}`, m => ({ at: pillar(cfg.pillarCarve, sides, end, m) }), { outside: T(x, z) === OUT }); }
      }
    });

    place();

    // ---- what stands and hangs in the rooms
    planStanding({ fits, model, cfg, palette, P, Y, roleBlock, heightOf: sp => heightOf(k, sp), lit, v, p, is, add, has, inside, rim, screens: screenAt, hasCore: plans.some(q => q.spaces.some(sp => sp && sp.kind === 'hub')), pieceOf: r => pieceOf(k, r), grpAt: (x, y, z) => { const q = thin.get(idx(x, y, z)); return q ? q.grp || 'light' : ''; }, stairWay, sleeps: plans.some(q => q.spaces.some(sp => sp && SLEEPS(sp.name))) });
  });

  // ---- worn stone, on what is still plain
  planCeilings({ cfg, W, L, storeys, plans, T_FLOOR: FLOOR, v: (x, y, z) => inside(x, y, z) ? v(x, y, z) : -1, p, solid, add, has, thin, idx, onFloor, roleBlock, inkOn, lit });
  if (cfg.ribs && cfg.ribs !== 'off' || cfg.pillarArches && cfg.pillarArches !== 'off') planRibs({ model, cfg, palette, plans, roleBlock, onFloor, noLights, heightOf, v, p, is, has, add, inside });
  planPlants({ model, thin, idx, cfg, palette, plans, roleBlock, onFloor, noLights, heightOf, v, p, is, add, has, inside, notes, W, L, stairWay });
  planWear({ model, cfg, palette, plans, v, was, is, solid, add, has, inside });

  // ---- roof units: a few on each large flat roof, at the same places on its mirror images
  if (hasVents(cfg)) {
    // the height of each column's roof, where a unit could stand on it, and which stretch of flat roof it is in
    const roof = new Int16Array(W * L).fill(-1), part = new Int32Array(W * L).fill(-1), areas = [], boxes = [];
    // (over rooms, and the walls between them: not over corridors, crossings, courtyards or a grand hall, whose roofs are glass or domes)
    const halls = (model.monuments || []).filter(m => m.kind === 'hall').map(m => m.space);
    const under = (x, z) => { for (let k = plans.length - 1; k >= 0; k--) { const t = plans[k].T(x, z); if (t === OUT) continue; const sp = t === FLOOR ? plans[k].spaces[plans[k].SID(x, z)] : null; return t === WALL || t === DOOR || !!sp && sp.kind !== 'corridor' && !sp.bridge && !sp.round && !(k === 0 && halls.includes(sp.id)); } return false; };
    for (let i = 0; i < W * L; i++) {
      if (model.crest[i] || !under(i % W, (i / W) | 0)) continue;
      let y = H - 1; while (y >= 0 && !v(i % W, y, (i / W) | 0)) y--;
      if (y >= storeys[0].y + 2 && y + 1 < H && whole(p(i % W, y, (i / W) | 0))) roof[i] = y;
    }
    for (let i = 0; i < W * L; i++) if (roof[i] >= 0 && part[i] < 0) {
      const n = areas.length, todo = [i], b = [W, L, 0, 0]; let area = 0;
      part[i] = n;
      while (todo.length) {
        const j = todo.pop(), x = j % W, z = (j / W) | 0;
        area++; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z);
        for (const [, dx, dz] of SIDES) { const o = j + dx + dz * W; if (x + dx >= 0 && x + dx < W && z + dz >= 0 && z + dz < L && part[o] < 0 && roof[o] === roof[i]) { part[o] = n; todo.push(o); } }
      }
      areas.push(area); boxes.push(b);
    }
    // the stretch a unit at (x, z) would stand on, with a clear block all round, or -1
    const on = (x, z, w, d) => {
      if (x < 1 || z < 1 || x + w >= W || z + d >= L) return -1;
      const n = part[x + W * z];
      if (n < 0) return -1;
      for (let b = z - 1; b <= z + d; b++) for (let a = x - 1; a <= x + w; a++) if (part[a + W * b] !== n) return -1;
      return n;
    };
    const spots = [];
    areas.forEach((area, n) => {
      if (area < 90) return;
      const [x0, z0, x1, z1] = boxes[n], big = area >= 160, sizes = [];
      for (const a of big ? [5, 6] : [3, 4]) for (const b of [3, 4]) { sizes.push([a, b]); if (big) sizes.push([b, a]); }
      const cx = (x0 + x1 + 1) / 2, cz = (z0 + z1 + 1) / 2, qx = (x1 - x0 + 1) / 4, qz = (z1 - z0 + 1) / 4;
      for (const [w, d] of sizes) for (let z = z0 + 1; z + d <= z1; z++) for (let x = x0 + 1; x + w <= x1; x++) {
        // (best a quarter of the way in, its long side along the roof's)
        const far = Math.abs(Math.abs(x + w / 2 - cx) - qx) + Math.abs(Math.abs(z + d / 2 - cz) - qz) + (w % 2 + d % 2 === 2 || !big && w % 2 && d % 2 ? 0 : 0.6) + (w > d !== qx >= qz && w !== d ? 2 : 0);
        if (on(x, z, w, d) === n) spots.push([far, x, z, w, d, n]);
      }
    });
    spots.sort((a, b) => a[0] - b[0]);
    // (one or two on a roof, and about one for each 1500 blocks of roof in all)
    const left = areas.map(a => a >= 1200 ? 2 : 1), units = [], most = Math.max(1, Math.round(areas.reduce((a, b) => a + b, 0) / 1500));
    for (const [, x, z, w, d, n] of spots) {
      if (!left[n] || units.length >= most) continue;
      let set = [[x, z]];
      for (const ax of model.sym) for (const [a, b] of set.slice()) { const o = ax === 'x' ? [W - w - a, b] : [a, L - d - b]; if (!set.some(q => q[0] === o[0] && q[1] === o[1])) set.push(o); }
      const need = new Map(); let ok = true;
      for (const [a, b] of set) { const k = on(a, b, w, d); if (k < 0) { ok = false; break; } need.set(k, (need.get(k) || 0) + 1); }
      // (16 blocks or more between two units, less for one and its mirror image)
      const near = ([a, b], [c, e, f, g], gap = 16) => a < c + f + gap && c < a + w + gap && b < e + g + gap && e < b + d + gap;
      if (!ok || [...need].some(([k, c]) => c > left[k]) || set.some((q, i) => units.some(o => near(q, o)) || set.some((o, j) => j < i && near(q, [...o, w, d], 8)))) continue;
      for (const q of set) units.push([...q, w, d]);
      for (const [k, c] of need) left[k] -= c;
    }
    const ink = [palette.frame, palette.pillar].find(r => dull(r) && Math.abs(bright(r) - bright(palette.base)) > 40) || palette.detail[bright(palette.base) > 110 ? 'black' : 'white'];
    for (const [x, z, w, d] of units) for (let r = 0; r < d; r++) for (let c = 0; c < w; c++)
      add(x + c, roof[x + W * z] + 1, z + r, 'vents', 'Roof vent', `${w}|${d}|${c}|${r}`, m => ({ at: vent(w, d, c, r, m) }), { outside: true, air: true, mat: palette.base, ink });
  }
  for (const q of stood.values()) if (q.out) model.warnings.push(`${q.name} ${q.in ? `has no room in ${q.out} of the ${q.in + q.out} places for it` : 'has no room anywhere it was to stand'}, so it was left out there. It needs its own size and a block to walk on all round it, clear of stairs, and that height.`);
  // ---- doors and ladders, last: what else there is keeps clear of plain ones
  planWorks({ model, cfg, palette, plans, roleBlock, onFloor, noLights, v, p, add, has });
  function is2(q, r) { return !!q && q.id === r.id && (q.meta | 0) === (r.meta | 0) && q.shape == null && !q.detail; }
}
