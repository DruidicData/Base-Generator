// Carved detail in LittleTiles (DETAIL-PLAN.md, section 6): room signs, floor borders, grooved pillars, window frames,
// wall panels, patterns in the accent bands, over doorways and on pillars (hud.js draws them), skirting lines, thin railings and roof vents. planCarving looks at
// the finished build and adds to the list that finelights.js keeps, after the lights, so a block that has a light
// keeps it. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR, OUT } from './layout.js';
import { SIDES, depth, whole, dull } from './detail.js';
import { picture, bandKind, runsOneWay, BAND_NAMES, PANEL_COUNT, RING_COUNT, COLUMN_COUNT, CREST_COUNT, LINK_COUNT, SMALL_COUNT, board, PLATE } from './hud.js';

// what a line is called in the note about the limit, the most important first (finelights.js)
export const CARVED_GROUPS = [['signs', 'room signs'], ['crests', 'crests over doorways'], ['frames', 'window frames'], ['rails', 'thin railings'], ['grooves', 'pillar carving'],
  ['borders', 'floor borders'], ['vents', 'roof vents'], ['keys', 'the accent bands\' patterns'], ['panels', 'wall panels'], ['skirt', 'skirting lines']];

// ---------------------------------------------------------------- lettering
// 5 rows a letter, top first, each row's pixels as bits, and the letter's width
const GLYPHS = {};
const letters = (w, s) => { for (const g of s.split(' ')) GLYPHS[g[0]] = { w, rows: w > 3 ? g.slice(2).split(',').map(Number) : [...g.slice(1)].map(Number) }; };
letters(3, 'A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 O25552 P65644 Q25563 R65655 S34216 T72222 U55557 V55552 X55255 Y55222 Z71247');
letters(3, '075557 126227 271747 371717 455711 574717 674757 771122 875757 975717 -00700 &25253 /11244 (12221 )42224 +02720 ?71202');
letters(4, 'N:9,13,11,9,9'); letters(5, 'M:17,27,21,17,17 W:17,17,21,27,17');
letters(1, ".00001 '11000 :01010 !11101"); letters(2, ',00012');
export const cleanName = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[’‘]/g, "'").replace(/[–—_]/g, '-').replace(/\s+/g, ' ').split('').filter(c => c === ' ' || GLYPHS[c]).join('').trim();
export const textWidth = s => [...s].reduce((n, c) => n + (c === ' ' ? 3 : GLYPHS[c].w + 1), 0) - 1;
export const pixel = (s, x, row) => { for (const c of s) { const w = c === ' ' ? 2 : GLYPHS[c].w; if (x < 0) return false; if (x < w) return c !== ' ' && !!(GLYPHS[c].rows[row] >> (w - 1 - x) & 1); x -= w + 1; } return false; };
// The boards a name can have, the best first: { n, rows (blocks wide and high), emblem (is there one?), lines (hud.js board) }.
// Two high with large letters if it fits on 4 blocks (NORTH-WEST as NW if it must be), else one high, with small letters if need be; a name too long for
// that loses its last words or letters.
export function layOut(name) {
  const words = name.split(' '), out = [], short = name.replace(/\b(NORTH|SOUTH)[- ]?(EAST|WEST)\b/g, (_, a, b) => a[0] + b[0]).split(' ');
  // the name in one line, or two, no wider than `most` pixels: the fewest lines
  const split = (size, most, two = true, words = name.split(' ')) => {
    let best = null;
    for (let k = words.length; k > 0; k--) {
      const l = [words.slice(0, k).join(' '), words.slice(k).join(' ')].filter(Boolean), w = Math.max(...l.map(textWidth)) * size;
      if (w <= most && (l.length === 1 || two) && (!best || l.length < best.l.length || l.length === best.l.length && w < best.w)) best = { l, w };
    }
    return best && best.l;
  };
  const put = (n, rows, emblem, l, size) => {
    const x0 = emblem ? 18 : 4, room = 16 * n - x0 - 3, tall = 5 * size, y0 = rows > 1 ? l.length > 1 ? 8 : 10 : l.length > 1 ? 2 : (16 - tall) >> 1;
    out.push({ n, rows, emblem, lines: l.map((s, i) => ({ s, x: x0 + ((room - textWidth(s) * size) >> 1), y: y0 + i * (tall + 1), size })) });
  };
  const large = split(2, 57) ? words : short;
  for (let n = 2; n <= 4; n++) { const l = split(2, 16 * n - 7, true, large); if (l) { if (n < 4) put(n + 1, 2, true, l, 2); put(n, 2, false, l, 2); break; } }
  for (let n = 2; n <= 4; n++) { const big = split(2, 16 * n - 21, false), l = big || split(1, 16 * n - 21); if (l) { put(n, 1, true, l, big ? 2 : 1); break; } }
  for (let n = 1; n <= 3; n++) { const l = split(1, 16 * n - 7); if (l) { put(n, 1, false, l, 1); break; } }
  return out.length ? out : layOut(words.length > 1 ? words.slice(0, -1).join(' ') : name.slice(0, -1));
}

// ---------------------------------------------------------------- patterns: each gives the block at a voxel, from
// m: { body, frame, line, lamp, block(name) } (addLines in detail.js)
// how far along a face, from the left as you look at it
const across = (s, x, z) => s === 'S' ? x : s === 'N' ? 15 - x : s === 'E' ? 15 - z : z;
// block (c, r) of a room's sign on side s: q is its picture
function sign(s, c, r, q, lit, m) {
  const ink = [m.body, m.block('black'), m.line, lit ? m.line : m.block('white')];
  return (x, y, z) => {
    const d = depth(s, x, z), u = across(s, x, z);
    if (d > 6 && d < 9 && u > 6 && u < 9 && y > 6 && y < 9) return m.lamp === m.line && !lit ? m.body : m.lamp;
    return d ? m.body : ink[q.px[16 * c + u + q.W * (16 * r + 15 - y)]];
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
function frame(axis, near, style, head, m) {
  const R = head ? 16 * head[1] - 4 : 0, mid = head ? 8 * head[1] - 0.5 - 16 * head[0] : 0;
  return (x, y, z) => {
    const u = axis === 'x' ? x : z, d = axis === 'x' ? z : x, thick = d > 4 && d < 11;
    const D = Math.min(99, ...near.map(([a, b]) => Math.max(a < 0 ? u : a > 0 ? 15 - u : 0, b < 0 ? y : b > 0 ? 15 - y : 0)));
    if (thick && D < 2) return m.frame;
    if (thick && head) {                              // two arcs that meet in a point, R from the opposite side
      const h = y - Math.max(0, 13 - R * 0.87), off = Math.abs(u - mid);
      if (h > 0 && off > Math.sqrt(Math.max(0, R * R - h * h)) - R / 2) return m.frame;
    }
    if (d < 6 || d > 9) return null;
    if (style === 'cross' && (u === 7 || u === 8 || y === 7 || y === 8)) return m.frame;
    return d === 7 || d === 8 ? m.body : null;
  };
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
function drawn(faces, m) {
  const f = faces.map(([s, kind, cols, rows, c, r, floor], i) => ({ s, floor, ink: m.tints[2 * i], line: m.tints[2 * i + 1], q: picture(kind, cols, rows), c: 16 * c, r: 16 * r }));
  const pixel = ({ s, q, c, r, floor }, x, y, z) => q.px[c + across(s, x, z) + q.W * (r + (floor ? 15 - depth(s, x, z) : 15 - y))];
  // (a lamp behind, where any of it is a line)
  const lit = m.lamp !== m.line && f.some(({ q, c, r }) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (q.px[c + x + q.W * (r + y)] > PLATE) return true; return false; });
  return (x, y, z) => {
    for (const e of f) if (e.floor ? y === 15 : !depth(e.s, x, z)) { const k = pixel(e, x, y, z); if (k) return k === PLATE ? e.ink : e.line; }
    return lit && x > 6 && x < 9 && y > 6 && y < 9 && z > 6 && z < 9 ? m.lamp : m.body;
  };
}
// has the block's part of the picture anything in it?
const inked = ([, kind, cols, rows, c, r]) => { const q = picture(kind, cols, rows); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (q.px[16 * c + x + q.W * (16 * r + y)]) return true; return false; };
const skirting = (sides, m) => (x, y, z) => { const d = Math.min(...sides.map(s => depth(s, x, z))); return d < 2 && (y === 12 || y === 13) ? (d ? m.frame : null) : m.body; };
// a railing: a handrail and a lower rail on thin bars, with a post where it ends or turns. arms: the sides it goes on to
function railing(arms, m) {
  const straight = arms.length === 2 && ('EW'.includes(arms[0]) === 'EW'.includes(arms[1])), on = (s, x, z) => depth(s, x, z) < 8;
  return (x, y, z) => {
    const a = Math.abs(x - 7.5), b = Math.abs(z - 7.5);
    if (!straight && a < 2 && b < 2) return m.frame;
    for (const s of arms) if (on(s, x, z)) {
      const w = 'EW'.includes(s) ? b : a, l = 'EW'.includes(s) ? x : z;
      if (y > 13 ? w < 2 : y > 1 && y < 4 && w < 1) return m.frame;
      if (y > 3 && y < 14 && w < 1 && [3, 4, 7, 8, 11, 12].includes(l)) return m.frame;
    }
    return null;
  };
}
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
// c: what planLights works with: { model, cfg, palette, plans, roleBlock, onFloor, noLights, v, p, is, isHung, solid, add, has, inside }
// (no fans on tombs)
export const hasVents = cfg => !!cfg.roofVents && cfg.style !== 'tomb' && cfg.style !== 'necropolis';
export function planCarving({ model, cfg, palette, plans, roleBlock, onFloor, noLights, v, p, is, isHung, solid, add, has, inside }) {
  const { W, L, H, storeys } = model, near8 = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b])).filter(([a, b]) => a || b);
  const signs = cfg.roomSigns === 'white' || cfg.roomSigns === 'lit' && !noLights ? cfg.roomSigns : cfg.roomSigns === 'lit' ? 'white' : null;
  const lit = cfg.techLit !== false && !noLights;
  const openSides = (x, y, z) => SIDES.filter(([, dx, dz]) => inside(x + dx, y, z + dz) ? !v(x + dx, y, z + dz) : true).map(([s]) => s);
  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], Y = st.y, T = P.T, sid = (x, z) => T(x, z) === FLOOR ? P.SID(x, z) : -1, room = (x, z) => P.spaces[sid(x, z)] || null;
    const cells = f => { for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) f(x, z, T(x, z)); };
    const wallish = (x, z) => T(x, z) === WALL || T(x, z) === DOOR, top = (storeys[k + 1]?.y ?? H) - 1;
    // is the wall block at (x, y, z) in one of these parts, as any space beside it has them (each has its own accent)? A block like the wall's own is only wall.
    const partOf = (x, y, z, names) => { const q = p(x, y, z); if (is(q, roleBlock('wall'))) return false; if (names[0] === 'accent' && is(q, palette.pillar)) return false; const near = near8.map(([a, b]) => sid(x + a, z + b)).filter(s => s >= 0); return names.some(r => (near.length ? near : [null]).some(s => is(q, roleBlock(r, s)))); };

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
    // what a picture's plates are made of: the first of these that stands out from the block it is on
    const inkOn = (q, s) => [palette.frame, roleBlock('accent', s), palette.pillar].find(r => dull(r) && Math.abs(bright(r) - bright(q)) > 40) || palette.detail[bright(q) > 110 ? 'black' : 'white'];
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
      for (const { x, y, z, grp, what, sps, faces } of made.values()) if (!has(x, y, z)) {
        const inks = sps.map(sp => grp === 'borders' ? lineOf(sp).find((q, i) => i || !is(p(x, y, z), q)) : inkOn(p(x, y, z), sp)), lines = sps.map(sp => roleBlock(grp === 'grooves' ? 'trim' : 'bar', sp));
        add(x, y, z, grp, what, `${faces.map(f => f.join()).join(';')}|${lit}`, m => ({ at: drawn(faces, lit ? m : { ...m, lamp: m.line }) }), { ink: inks[0], line: lines[0], tints: sps.flatMap((_, i) => [inks[i], lines[i]]) });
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
            if (!solid(X, h, Z) || has(X, h, Z) || v(X + fx, h, Z + fz) || (over ? !wallish(X, Z) || h >= top : T(X, Z) !== WALL || room(X + fx, Z + fz) !== from)) return false;
          }
          return true;
        };
        const boards = layOut(name), places = [
          ...boards.flatMap(b => [w + 1, -1 - b.n, w, -b.n].map(a => [b, a, Y + 2, false])),
          ...boards.flatMap(b => [Y + h + 2, Y + h + 1].map(y => [b, (w - b.n) >> 1, y, true]))];
        const ok = places.find(q => fits(...q));
        if (!ok) continue;
        const [{ n, rows, emblem, lines }, a, y] = ok, to = P.spaces.indexOf(into), mark = emblem ? design(to) % SMALL_COUNT : -1, q = board(n, rows, mark, lines, pixel);
        for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
          const c = right > 0 ? i : n - 1 - i;                  // which block of the board, from its left
          add(x + dx * (a + i), y + rows - 1 - r, z + dz * (a + i), 'signs', 'a room sign', `${s}|${c}|${r}|${n}|${rows}|${mark}|${signs}|${name}`, m => ({ at: sign(s, c, r, q, signs === 'lit', m) }), { line: roleBlock('bar', to), sign: name });
        }
      }
    });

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
    const style = cfg.floorBorder, borders = ['lines', 'hazard', 'circuit'].includes(style);
    const floors = new Map(), lines = new Map();
    if (borders) cells((x, z) => { const s = sid(x, z), q = p(x, Y, z); if (s < 0 || !solid(x, Y, z)) return; const m = floors.get(s) || new Map(), b = `${q.id}|${q.meta}`; m.set(b, { q, n: (m.get(b)?.n || 0) + 1 }); floors.set(s, m); });
    const lineOf = s => {
      if (!lines.has(s)) {
        const { q } = [...floors.get(s).values()].reduce((a, c) => c.n > a.n ? c : a), b = bright(q);
        // (the first of these that stands out from the floor)
        lines.set(s, [[roleBlock('accent', s), palette.frame, palette.pillar].find(r => dull(r) && Math.abs(bright(r) - b) > 45) || palette.detail[b > 110 ? 'black' : 'white'], q]);
      }
      return lines.get(s);
    };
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
      add(x, Y, z, 'borders', 'a floor border', `${walls.join(';')}|${style}|${style === 'hazard' && `${2 * x >= W}|${2 * z >= L}`}`, m => ({ at: border(walls, m, style, [2 * x >= W, 2 * z >= L]) }), { line: lineOf(P.SID(x, z)).find((r, i) => i || !is(p(x, Y, z), r)) });
    });

    // ---- window frames
    if (['plain', 'cross', 'pointed'].includes(cfg.windowFrames)) cells((x, z, t) => {
      if (t !== WALL) return;
      const outs = SIDES.filter(([, dx, dz]) => T(x + dx, z + dz) === OUT);
      if (outs.length !== 1) return;
      const axis = outs[0][1] ? 'z' : 'x', step = a => axis === 'x' ? [x + a, z] : [x, z + a];
      const win = (a, y) => { const [X, Z] = step(a); return T(X, Z) === WALL && is(p(X, y, Z), palette.window); };
      for (let y = Y + 1; y <= top; y++) {
        if (!win(0, y) || has(x, y, z)) continue;
        const near = near8.filter(([a, b]) => !win(a, y + b));
        let head = null;
        if (cfg.windowFrames === 'pointed' && !win(0, y + 1)) {
          let l = 0, r = 0;
          while (win(-l - 1, y)) l++; while (win(r + 1, y)) r++;
          const n = l + r + 1;
          if (n < 3 && [...Array(n).keys()].every(i => !win(i - l, y + 1) && win(i - l, y - 1))) head = [l, n];
        }
        add(x, y, z, 'frames', 'a frame', `${axis}|${near.join(';')}|${cfg.windowFrames}|${head}`, m => ({ at: frame(axis, near, cfg.windowFrames, head, m) }), { any: true, outside: true });
      }
    });

    // ---- wall panels: on the plain wall inside, from above the skirting to under the bands
    if (['plain', 'tech', 'rings', 'circuits', 'mix'].includes(cfg.wallPanels)) {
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
        return hi - lo > (cfg.wallPanels === 'plain' ? 1 : 0) ? [lo, hi, r].join() : null;
      };
      // what is in the frame: a mix goes from emblem to circuits to bar graph (nothing in a small one, which would look crowded)
      const fillOf = (n, rows, i) => {
        const f = rows < 3 || n * rows < 8 ? null : cfg.wallPanels === 'mix' ? n < 3 ? 'circuit' : ['emblem', 'circuit', 'graph'][i % 3] : { rings: 'emblem', circuits: 'circuit' }[cfg.wallPanels];
        return f && (n > 2 || f === 'circuit') ? [f, f === 'emblem' ? i % RING_COUNT : Math.floor(i / 3) % 6] : null;
      };
      // one design for each wall, by its size: a panel or a few, joined by lines that pass behind the lights, and plain wall round them
      if (cfg.wallPanels !== 'plain' && spread !== 'all') walls((s, list, r, dx, dz) => {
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
        const reach = spread === 'few' ? 4 : 3, open = (a, b) => { let k = 0; while (a + b * k >= 0 && a + b * k < n && free[a + b * k]) k++; return k; };
        at.forEach(([a, w], i) => {
          const next = at[i + 1], end = a + w, go = open(end, 1), gap = next ? next[0] - end : 0;
          if (next && go >= gap && gap <= 8) parts.push(`l${end}-${gap}-both`);
          else if (Math.min(reach, go - 1) > 0) parts.push(`l${end}-${Math.min(reach, go - 1)}-right`);
          const back = open(a - 1, -1), before = at[i - 1], was = before ? a - before[0] - before[1] : 0, k = Math.min(reach, back - 1);
          if (!(before && back >= was && was <= 8) && k > 0) parts.push(`l${a - k}-${k}-left`);
        });
        draw('panels', 'a tech panel', s, list, hi, rows, `wall:${design(r) % PANEL_COUNT}:${design(r) % LINK_COUNT}:${parts.join('_')}`, r, false, plain);
      });
      else bays(column, 4, (s, list, t) => {
        const [lo, hi, r] = t.split(',').map(Number), n = list.length;
        if (cfg.wallPanels !== 'plain') {
          if (n < 2 && hi - lo < 2) return;
          const rows = hi - lo + 1, fill = fillOf(n, rows, design(r) + placeOf(s, list).far);
          draw('panels', 'a tech panel', s, list, hi, rows, `panel:${design(r) % PANEL_COUNT}${fill ? ':' + fill.join(':') : ''}`, r);
          return;
        }
        list.forEach(([x, z], c) => {
          for (let y = lo; y <= hi; y++) {
            const u = s === 'S' || s === 'W' ? c : n - 1 - c, near = near8.filter(([a, b]) => u + a < 0 || u + a >= n || y + b < lo || y + b > hi), k = `${x},${y},${z}`;
            if (!near.length) continue;
            if (!faces.has(k)) faces.set(k, { x, y, z, faces: [] });
            faces.get(k).faces.push([s, near]);
          }
        });
      });
      for (const e of faces.values()) if (!made.has(`${e.x},${e.y},${e.z}`)) add(e.x, e.y, e.z, 'panels', 'a panel moulding', e.faces.map(f => f.join(':')).join('|'), m => ({ at: panel(e.faces, m) }));
      place();
    }

    // ---- patterns in the accent bands
    const pattern = cfg.bandPattern, tech = pattern === 'mix' || BAND_NAMES.includes(pattern);
    if (tech) {
      const inBand = (x, y, z, dx, dz) => { const r = sid(x + dx, z + dz); return r >= 0 && T(x, z) === WALL && solid(x, y, z) && !has(x, y, z) && !v(x + dx, y, z + dz) && partOf(x, y, z, ['accent']) ? String(r) : null; };
      // under the wall's designs, or spread along the wall the same way
      if (spread !== 'all') walls((s, list, r, dx, dz) => {
        const n = list.length, goals = chosen.get(`${s}|${list[0]}`) || goalsOf(n, i => T(...list[i]) === WALL), big = Math.max(2, Math.min(5, ...goals.slice(1).map((g, i) => Math.floor(g[0] - goals[i][0]) - 1)));
        for (let y = Y + 2; y <= top; y++) {
          const free = list.map(([x, z]) => inBand(x, y, z, dx, dz) != null);
          for (const [a, w] of free.includes(true) ? spots(n, goals, big, (a, b) => { for (let i = a; i <= b; i++) if (!free[i]) return false; return true; }) : []) {
            // (one that runs one way starts from the wall's end, or runs out from the wall's middle)
            const off = 2 * a + w - n, kind = bandKind(pattern === 'mix' ? BAND_NAMES[design(r) % BAND_NAMES.length] : pattern, design(r) + Math.abs(off));
            draw('keys', 'a tech band', s, list.slice(a, a + w), y, 1, kind + (runsOneWay(kind) ? !off ? '=' : off < 0 ? '' : '<' : ''), r);
          }
        }
      });
      else for (let y = Y + 2; y <= top; y++) bays((x, z, dx, dz) => inBand(x, y, z, dx, dz), 5, (s, list, r) => {
        // (a room keeps to one family, and its designs take turns along the wall)
        const { far, way } = placeOf(s, list), kind = bandKind(pattern === 'mix' ? BAND_NAMES[design(r) % BAND_NAMES.length] : pattern, design(r) + far);
        draw('keys', 'a tech band', s, list, y, 1, kind + (runsOneWay(kind) ? way : ''), +r);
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
    if (['groove', 'flutes', 'bands', 'tech'].includes(cfg.pillarCarve)) cells((x, z) => {
      const carvable = y => (is(p(x, y, z), palette.pillar) || is(p(x, y, z), palette.support)) && solid(x, y, z) && !has(x, y, z) && openSides(x, y, z).length > 0;
      for (let y = Y + 1; y <= top; y++) {
        if (!carvable(y)) continue;
        const y0 = y; while (y < top && carvable(y + 1)) y++;
        if (y - y0 < 1) continue;
        if (cfg.pillarCarve === 'tech') {
          const n = y - y0 + 1, sp = SIDES.map(([, dx, dz]) => sid(x + dx, z + dz)).filter(q => q >= 0).sort((a, b) => design(a) - design(b))[0] ?? null;   // (of the rooms beside it, the same one on a mirrored plan)
          for (let c = y0; c <= y; c++) for (const q of openSides(x, c, z)) { const k = `${x},${c},${z}`; if (!made.has(k)) made.set(k, { x, y: c, z, grp: 'grooves', what: 'a tech strip', sps: [], faces: [] }); made.get(k).sps.push(sp); made.get(k).faces.push([q, `column:${sp == null ? 0 : design(sp) % COLUMN_COUNT}`, 1, n, 0, y - c]); }
          continue;
        }
        for (let c = y0; c <= y; c++) { const sides = openSides(x, c, z), end = c === y0 ? -1 : c === y ? 1 : 0; add(x, c, z, 'grooves', 'carving', `${cfg.pillarCarve}|${sides}|${end}`, m => ({ at: pillar(cfg.pillarCarve, sides, end, m) }), { outside: T(x, z) === OUT }); }
      }
    });

    place();

    // ---- thin railings
    if (cfg.thinRails && palette.rail) {
      const y = Y + 1, rail = (x, z) => T(x, z) !== WALL && is2(p(x, y, z), palette.rail) && !v(x, y + 1, z) && v(x, Y, z);
      cells((x, z) => {
        if (!rail(x, z) || has(x, y, z) || isHung(x, y, z)) return;
        const arms = SIDES.filter(([, dx, dz]) => rail(x + dx, z + dz) || whole(p(x + dx, y, z + dz))).map(([s]) => s);
        add(x, y, z, 'rails', 'Thin railing', `${arms}`, m => ({ at: railing(arms, m) }), { any: true, air: 'cut' });
      });
    }
  });

  // ---- roof units: a few on each large flat roof, at the same places on its mirror images
  if (hasVents(cfg)) {
    // the height of each column's roof, where a unit could stand on it, and which stretch of flat roof it is in
    const roof = new Int16Array(W * L).fill(-1), part = new Int32Array(W * L).fill(-1), areas = [], boxes = [];
    for (let i = 0; i < W * L; i++) {
      if (model.crest[i] || plans.every(P => P.T(i % W, (i / W) | 0) === OUT)) continue;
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
      if (area < 60) return;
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
    const left = areas.map(a => Math.max(1, Math.min(4, Math.round(a / 350)))), units = [];
    for (const [, x, z, w, d, n] of spots) {
      if (!left[n]) continue;
      let set = [[x, z]];
      for (const ax of model.sym) for (const [a, b] of set.slice()) { const o = ax === 'x' ? [W - w - a, b] : [a, L - d - b]; if (!set.some(q => q[0] === o[0] && q[1] === o[1])) set.push(o); }
      const need = new Map(); let ok = true;
      for (const [a, b] of set) { const k = on(a, b, w, d); if (k < 0) { ok = false; break; } need.set(k, (need.get(k) || 0) + 1); }
      // (6 blocks or more between two units)
      const near = ([a, b], [c, e, f, g]) => a < c + f + 6 && c < a + w + 6 && b < e + g + 6 && e < b + d + 6;
      if (!ok || [...need].some(([k, c]) => c > left[k]) || set.some((q, i) => units.some(o => near(q, o)) || set.some((o, j) => j < i && near(q, [...o, w, d])))) continue;
      for (const q of set) units.push([...q, w, d]);
      for (const [k, c] of need) left[k] -= c;
    }
    const ink = [palette.frame, palette.pillar].find(r => dull(r) && Math.abs(bright(r) - bright(palette.base)) > 40) || palette.detail[bright(palette.base) > 110 ? 'black' : 'white'];
    for (const [x, z, w, d] of units) for (let r = 0; r < d; r++) for (let c = 0; c < w; c++)
      add(x + c, roof[x + W * z] + 1, z + r, 'vents', 'Roof vent', `${w}|${d}|${c}|${r}`, m => ({ at: vent(w, d, c, r, m) }), { outside: true, air: true, mat: palette.base, ink });
  }
  function is2(q, r) { return !!q && q.id === r.id && (q.meta | 0) === (r.meta | 0) && q.shape == null && !q.detail; }
}
