// The lights of Fine detail that are added to a finished build (DETAIL-PLAN.md, section 5): lines round doorways and
// windows, cove lights, floor edge lines, long ceiling slots, lit pillars and stair edges, and lanterns. planLights
// looks at the finished blocks and adds to the build's list of lines (detail.js puts them in), then leaves out what the
// Amount setting and the block limit don't allow. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR, OUT } from './layout.js';
import { planCarving, CARVED_GROUPS } from './carving.js';
import { inks, inBlock } from './standing.js';
import { lanternsFor, wallLantern, hangingLantern } from './lanterns.js';
import { glassOn, skyOver } from './vaults.js';
import { isTunnel } from './tunnels.js';
import { SIDES, CUT, depth, along, dull, whole, hung, hungOn, ringAcross, endTile, lineBlock } from './detail.js';

// what can be left out, the most important first: a line's group, and its name in the note
const GROUPS = [['bars', 'wall light bars'], ['trim', 'neon trim'], ['ceil', 'ceiling lights'], ['doors', 'doorway lines'], ['lanterns', 'lanterns'],
  ['ways', 'direction signs'], ['stairs', 'stair edges'], ['pillars', 'pillar lines'], ['cove', 'cove lights'], ['windows', 'window lines'], ['roof', 'the roof edge line'], ['floor', 'floor edge lines'], ...CARVED_GROUPS];
export const groupOf = q => q.grp || (q.kind === 'bar' ? 'bars' : q.kind === 'line' ? (q.what === 'window head line' ? 'windows' : q.what === 'fascia line' ? 'roof' : 'trim') : 'ceil');

// ---------------------------------------------------------------- patterns
// Each gives the block at a voxel, from m: { body, frame, line, lamp }.
// Round an opening: the line 2 off its edge, in a frame 6 wide, on the faces in `sides`. axis: the way the wall runs;
// near: the neighbours that are open, [step along the wall, step up].
function ring(sides, axis, near, m) {
  const plain = { ...m, lamp: m.line };               // (one lamp lights the block: behind the first side)
  return (x, y, z) => {
    const s = sides.find(q => depth(q, x, z) < CUT);
    if (!s) return m.body;
    const u = axis === 'x' ? x : z;
    const D = Math.min(...near.map(([a, b]) => Math.max(a < 0 ? u : a > 0 ? 15 - u : 0, b < 0 ? y : b > 0 ? 15 - y : 0)));
    return ringAcross(D, depth(s, x, z), s === sides[0] ? m : plain);
  };
}
// A cove at the top of the wall: a lip 3 high, and behind it a trough of light that shines on the ceiling.
function cove(sides, m) {
  return (x, y, z) => {
    const d = Math.min(...sides.map(s => depth(s, x, z)));
    if (d >= CUT || y < 10) return m.body;
    if (y > 12) return d < 2 ? null : d === 2 ? m.line : m.lamp;
    return d === 0 || y === 10 ? m.frame : m.line;
  };
}
// A line in the top of a floor block, 3 off the walls: walls: the neighbours that are wall, [dx, dz].
function floorEdge(walls, m) {
  return (x, y, z) => {
    if (y < 14) return m.body;
    const D = Math.min(...walls.map(([a, b]) => Math.max(a < 0 ? x : a > 0 ? 15 - x : 0, b < 0 ? z : b > 0 ? 15 - z : 0)));
    return D === 3 || D === 4 ? (y === 15 ? m.line : m.lamp) : y === 15 && (D === 2 || D === 5) ? m.frame : m.body;
  };
}
// Part of a slot in the ceiling, 4 wide in a frame, sunk 1: it runs along axis from u0 to u1 in this block. wide: a panel's width, 12
function slot(axis, u0, u1, m, wide) {
  const e = wide ? 2 : 6;
  return (x, y, z) => {
    const u = axis === 'x' ? x : z, v = axis === 'x' ? z : x, out = Math.max(e - v, v - 15 + e, u0 - u, u - u1);
    if (y > 3 || out > 2) return m.body;
    return out > 0 ? m.frame : y === 0 ? null : y === 3 ? m.lamp : m.line;
  };
}
// A stair with a line in the front of both its steps. up: the side it rises towards.
function step(up, m) {
  return (x, y, z) => {
    const d = 15 - depth(up, x, z), back = d - 8;       // from the front of the lower step, and of the upper
    if (y > 7 && back < 0) return null;
    const e = y > 7 ? back : d, h = y & 7;
    if (e < CUT && h > 3 && h < 7) return h === 5 ? (e === 0 ? null : e === 3 ? m.lamp : m.line) : m.frame;
    return m.body;
  };
}
// ---------------------------------------------------------------- where they go
const DIRS = SIDES;                                 // [side, dx, dz]
const OPP = { E: 'W', W: 'E', N: 'S', S: 'N' };
const FOCAL = /throne|burial|treasur/i;
// c: { model, thin (cell -> line, see addLines), cfg, palette, plans, roleBlock, onFloor(k): the accents of a floor,
// heightOf(k, space), spacing, steps (the stair blocks of the flights), noLights }
export function planLights({ unpainted, model, thin, cfg, palette, plans, roleBlock, onFloor, heightOf, spacing, steps, noLights, pieceOf, notes }) {
  const { W, L, H, vox, pal, storeys } = model;
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < L;
  const idx = (x, y, z) => x + W * (z + L * y), v = (x, y, z) => inside(x, y, z) ? vox[idx(x, y, z)] : 0, p = (x, y, z) => pal[v(x, y, z)];
  // (the same, but for a block a gradient repainted the one it was: what part of the build it is)
  const was = (x, y, z) => inside(x, y, z) ? unpainted(idx(x, y, z)) : pal[0];
  const is = (q, r) => !!q && !!r && q.id === r.id && (q.meta | 0) === (r.meta | 0) && q.shape == null;
  const isHung = (x, y, z) => DIRS.some(([, dx, dz]) => hungOn(p(x + dx, y, z + dz), dx, dz)) || hung(p(x, y + 1, z));
  const solid = (x, y, z) => inside(x, y, z) && dull(p(x, y, z)) && !isHung(x, y, z);
  const add = (x, y, z, grp, what, key, paint, more) => { thin.set(idx(x, y, z), { kind: 'paint', grp, what, key: `${grp}|${key}`, paint, line: roleBlock('trim'), full: 0, was: v(x, y, z), ...more }); };
  const has = (x, y, z) => thin.has(idx(x, y, z));
  // evenly spaced places along a side of the plot n long, the same from both ends
  const spaced = (a, n) => { const P = Math.max(4, spacing), d = Math.abs(2 * a - (n - 1)); return d % (2 * P) === (P % 2 === (n - 1) % 2 ? P : P + 1) % (2 * P); };
  // of places along a line n long (in order), those to keep so they are `least` blocks apart or more: from both ends in, so it reads the same from either
  const thinOut = (us, least, n) => {
    const keep = new Set(); let lo = -1e9, hi = 1e9, i = 0, j = us.length - 1;
    while (i <= j) {
      const a = us[i], b = us[j], ok = [a - lo >= least && hi - a >= least, hi - b >= least && b - lo >= least];
      if (i === j) { if (ok[0]) keep.add(a); break; }
      if (!ok[0] || !ok[1]) { if (!ok[0]) i++; if (!ok[1]) j--; continue; }
      if (b - a >= least) { keep.add(a); keep.add(b); lo = a; hi = b; i++; j--; continue; }
      // (two too near each other: the one nearer the plot's middle, or a place between them. A pair as near as each other hangs only where nothing else does)
      if (j - i > 1) { i++; j--; continue; }
      const d = Math.abs(2 * a - n + 1) - Math.abs(2 * b - n + 1); if (d || !keep.size) { if (d <= 0) keep.add(a); if (d >= 0) keep.add(b); } break;
    }
    return keep;
  };
  const pillarLines = cfg.pillarLines !== false && (cfg.pillarCarve || 'plain') === 'plain';   // (carved pillars have no lines)
  const lines = cfg.openLines || 'off', lanterns = noLights || !palette.detail ? 'off' : cfg.lanterns || 'off';
  const kit = lanternsFor(cfg.preset, cfg.style), hangs = [];                 // (this theme's lanterns, and where they go)

  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], Y = st.y, T = P.T, room = (x, z) => T(x, z) === FLOOR ? P.spaces[P.SID(x, z)] : null, bridge = sp => !!(sp && sp.bridge);
    const cells = f => { for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) f(x, z, T(x, z)); };
    const wallish = (x, z) => T(x, z) === WALL || T(x, z) === DOOR;

    // ---- round doorways and windows
    const rings = new Map();
    const open = (cx, y, cz, axis, faces, grp, isOpen, more) => {
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) {
        const x = cx + (axis === 'x' ? a : 0), z = cz + (axis === 'z' ? a : 0), h = y + b;
        if (!a && !b || h <= Y || !inside(x, h, z) || isOpen(x, h, z)) continue;
        const i = idx(x, h, z), r = rings.get(i) || rings.set(i, { x, y: h, z, axis, grp, more, faces: new Set(), near: new Map() }).get(i);
        if (r.axis !== axis || r.grp !== grp) continue;
        for (const s of faces) r.faces.add(s);
        r.near.set(`${-a},${-b}`, [-a, -b]);
      }
    };
    if (lines === 'doors' || lines === 'both') {
      const isDoor = (x, y, z) => T(x, z) === DOOR && !v(x, y, z);
      cells((x, z, t) => {
        if (t !== DOOR) return;
        const axis = wallish(x - 1, z) || wallish(x + 1, z) ? 'x' : 'z', faces = axis === 'x' ? ['N', 'S'] : ['W', 'E'];
        const entry = DIRS.some(([, dx, dz]) => T(x + dx, z + dz) === OUT);
        for (let y = Y + 1; isDoor(x, y, z) && y < H; y++) open(x, y, z, axis, faces, 'doors', isDoor, { entry });
      });
    }
    if (lines === 'windows' || lines === 'both') {
      const isWin = (x, y, z) => T(x, z) === WALL && is(p(x, y, z), palette.window);
      cells((x, z, t) => {
        if (t !== WALL) return;
        const faces = DIRS.filter(([, dx, dz]) => T(x + dx, z + dz) === OUT);
        if (faces.length !== 1 || DIRS.some(([, dx, dz]) => bridge(room(x + dx, z + dz)))) return;
        for (let y = Y + 2; y <= Y + 40 && y < H && v(x, y, z); y++) if (isWin(x, y, z)) open(x, y, z, faces[0][1] ? 'z' : 'x', [faces[0][0]], 'windows', isWin, { outside: true });
      });
    }
    for (const r of rings.values()) {
      const i = idx(r.x, r.y, r.z), was = thin.get(i), near = [...r.near.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const sides = DIRS.filter(([s, dx, dz]) => r.faces.has(s) && !v(r.x + dx, r.y, r.z + dz)).map(([s]) => s);
      if (!sides.length) continue;
      // (a line over the window gives way to the one round it)
      if (was && was.what !== 'window head line') {
        // under a line along the wall the sides run on up to it
        const posts = near.filter(([a, b]) => a && b < 0).map(([a]) => a);
        if (was.kind === 'line' && !was.up && posts.length && !near.some(([a, b]) => !a || b >= 0)) was.posts = [...(was.posts || []), ...sides.flatMap(s => posts.map(a => [s, a]))];
        continue;
      }
      thin.delete(i);
      if (solid(r.x, r.y, r.z)) add(r.x, r.y, r.z, r.grp, r.grp === 'doors' ? 'a doorway line' : 'a window line', `${sides}|${r.axis}|${near.join(';')}`, m => ({ at: ring(sides, r.axis, near, m) }), r.more);
    }

    // ---- cove lights: where the ceiling meets the wall squarely
    if (cfg.coveLights !== false) {
      const coves = new Map();
      cells((x, z) => {
        const sp = room(x, z);
        if (!sp || bridge(sp)) return;
        const y = Y + heightOf(k, sp);
        if (v(x, y, z) || !v(x, y + 1, z)) return;
        for (const [s, dx, dz] of DIRS) {
          const a = x + dx, b = z + dz;
          if (T(a, b) !== WALL || has(a, y, b) || !solid(a, y, b)) continue;
          const i = idx(a, y, b), c = coves.get(i) || coves.set(i, { x: a, y, z: b, sides: [], ends: [] }).get(i);
          c.sides.push(OPP[s]);
          for (const t of [-1, 1]) c.ends.push([OPP[s], t > 0 ? 15 : 0, idx(x + (dx ? 0 : t), y, z + (dx ? t : 0))]);
        }
      });
      for (const [, c] of coves) {
        // (two that meet in an inside corner join on a slant, as the lines do)
        const sides = DIRS.map(d => d[0]).filter(s => c.sides.includes(s)), ends = c.ends.filter(([, , j]) => coves.has(j)).map(([s, u]) => [s, u]).sort();
        add(c.x, c.y, c.z, 'cove', 'a cove light', `${sides}|${ends}`, m => ({ at: cove(sides, m), more: ends.map(e => endTile(e, m, 13, 16, 2)) }));
      }
    }

    // ---- floor edge lines: corridors and halls
    // (not a corner by itself, between strips of floor lights)
    const edge = (x, z) => { const sp = room(x, z); return !!sp && sp.kind !== 'room' && !bridge(sp) && !has(x, Y, z) && solid(x, Y, z) && !whole(p(x, Y + 1, z)); };
    const beside = (x, z) => [-1, 0, 1].some(a => [-1, 0, 1].some(b => wallish(x + a, z + b)));
    const runs = new Set();
    if (cfg.floorLines) cells((x, z) => { if (edge(x, z) && beside(x, z) && DIRS.some(([, a, b]) => edge(x + a, z + b) && beside(x + a, z + b))) runs.add(idx(x, Y, z)); });
    if (cfg.floorLines) cells((x, z) => {
      if (!runs.has(idx(x, Y, z))) return;
      const walls = [];
      for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if ((a || b) && wallish(x + a, z + b)) walls.push([a, b]);
      if (walls.length) add(x, Y, z, 'floor', 'a floor line', walls.join(';'), m => ({ at: floorEdge(walls, m) }));
    });

    // ---- pillars standing free in a room: a slim bar down each face
    if (pillarLines) cells((x, z) => {
      const sp = room(x, z);
      if (sp) shaft(x, z, Y + 1, Y + heightOf(k, sp), P.SID(x, z));
    });

    // ---- lanterns
    // (which corridor the cell (x, z) beside a wall is in, by its middle line: the one most of the cells along that wall nearby have, the narrower of two alike. Mirrored corridors count as one)
    const hall = (x, z, dx) => {
      const at = (i, c) => T(dx ? c : i, dx ? i : c) === FLOOR && room(dx ? c : i, dx ? i : c).kind === 'corridor', [i0, c0] = dx ? [z, x] : [x, z];
      const mids = new Map();
      for (const step of [1, -1]) for (let t = step > 0 ? 0 : -1; Math.abs(t) < 9 && at(i0 + t, c0); t += step) {
        let lo = c0, hi = c0; while (hi - c0 < 20 && at(i0 + t, hi + 1)) hi++; while (c0 - lo < 20 && at(i0 + t, lo - 1)) lo--;
        const q = mids.get(lo + hi) || mids.set(lo + hi, { mid: lo + hi, n: 0, wide: 99 }).get(lo + hi); q.n++; q.wide = Math.min(q.wide, hi - lo);
      }
      const off = q => Math.abs(q.mid - (dx ? W : L) + 1), best = [...mids.values()].reduce((a, q) => (q.n - a.n || a.wide - q.wide || off(a) - off(q)) > 0 ? q : a);
      return `${!!dx}|${off(best)}`;
    };
    if (lanterns === 'wall' || lanterns === 'both') {
      const hang = (x, z, s, dx, dz, more) => {              // in the open cell (x, z), on the wall at side s
        const y = Y + 3;
        if (v(x, y, z) || v(x, y - 1, z) || !inside(x, y, z) || has(x, y, z) || !whole(p(x + dx, y, z + dz)) || has(x + dx, y, z + dz)) return;
        hangs.push({ x, y, z, s, line: more ? '' : hall(x, z, dx), more, row: more ? null : `${s}|${dx ? x : z}`, u: dx ? z : x, n: dx ? L : W });
        thin.set(idx(x, y, z), { grp: 'lanterns' });              // (its place is taken)
      };
      cells((x, z, t) => {
        if (t === FLOOR) {
          if (room(x, z).kind !== 'corridor' || isTunnel(cfg, room(x, z))) return;              // (nor on the glass of a tunnel)
          for (const [s, dx, dz] of DIRS) if (T(x + dx, z + dz) === WALL && spaced(dx ? z : x, dx ? L : W)
            && ![-1, 1].some(a => T(x + dx + (dx ? 0 : a), z + dz + (dx ? a : 0)) === DOOR)) hang(x, z, s, dx, dz);
        } else if (t === DOOR) for (const [s, dx, dz] of DIRS) {
          // either side of a way in
          if (T(x + dx, z + dz) !== OUT || T(x - dx, z - dz) === FLOOR && isTunnel(cfg, room(x - dx, z - dz))) continue;
          for (const a of [-1, 1]) {
            const ax = dx ? 0 : a, az = dx ? a : 0;
            if (T(x + ax, z + az) !== WALL) continue;
            const n = T(x + 2 * ax, z + 2 * az) === WALL && T(x + 2 * ax + dx, z + 2 * az + dz) === OUT ? 2 : 1;
            hang(x + n * ax + dx, z + n * az + dz, OPP[s], -dx, -dz, { entry: true });
          }
        }
      });
    }
    // (none where the corridor has a glass ceiling)
    const glazed = new Map(), underGlass = sp => {
      if (!glassOn(cfg) || heightOf(k, sp) < 4) return false;
      if (!glazed.has(sp)) { const list = []; cells((x, z) => { if (room(x, z) === sp) list.push([x, z]); }); glazed.set(sp, skyOver({ model, inside, v, p }, list, Y + heightOf(k, sp))); }
      return glazed.get(sp);
    };
    if (lanterns === 'hanging' || lanterns === 'both') cells((x, z) => {
      const sp = room(x, z);
      if (!sp || sp.kind !== 'corridor' || bridge(sp) || underGlass(sp)) return;
      const y = Y + heightOf(k, sp), run = (dx, dz) => { let n = 0; while (n < 12 && room(x + dx * (n + 1), z + dz * (n + 1)) === sp) n++; return n; };
      const [e, w, s, n] = [run(1, 0), run(-1, 0), run(0, 1), run(0, -1)], ew = e + w < s + n;
      const [a, b] = ew ? [w, e] : [n, s];                  // to the walls either side
      if (y < Y + 4 || a + b > 8 || e + w === s + n || Math.abs(a - b) > 1 || !spaced(ew ? z : x, ew ? L : W)) return;
      // (over an even width it hangs between the two middle blocks)
      const off = 8 * (b - a);
      if (v(x, y, z) || !whole(p(x, y + 1, z)) || has(x, y, z)) return;
      if (off && (v(x + (ew ? b - a : 0), y, z + (ew ? 0 : b - a)) || !whole(p(x + (ew ? b - a : 0), y + 1, z + (ew ? 0 : b - a))))) return;
      // (with a block to spare it hangs lower)
      const ax = off && ew ? b - a : 0, az = off && !ew ? b - a : 0, low = y > Y + 4 && ![[0, 0], [ax, az]].some(([c, d]) => v(x + c, y - 1, z + d) || has(x + c, y - 1, z + d));
      hangs.push({ x, y, z, ew, off, low, row: `${ew}|${2 * (ew ? x : z) + b - a}`, u: ew ? z : x, n: ew ? L : W, line: `${ew}|${Math.abs((ew ? 2 * x - W + 1 : 2 * z - L + 1) + b - a)}` });
    });
    // (not at every one of those places: 8 blocks or more between two on a wall, 14 between two hanging ones, or between any where a corridor has both)
    const rows = new Map();
    for (const q of hangs) if (q.row) (rows.get(q.row) || rows.set(q.row, []).get(q.row)).push(q);
    for (const list of rows.values()) {
      const us = [...new Set(list.map(q => q.u))].sort((a, b) => a - b), least = list[0].s && lanterns !== 'both' ? 8 : 14;
      // (a wall's places past a break in the corridor are a row of their own)
      for (let i = 0; i < us.length;) {
        let j = i; while (j + 1 < us.length && us[j + 1] - us[j] <= 24) j++;
        const keep = thinOut(us.slice(i, j + 1), least, list[0].n);
        for (const q of list) if (q.u >= us[i] && q.u <= us[j] && !keep.has(q.u)) { q.out = true; if (q.s) thin.delete(idx(q.x, q.y, q.z)); }
        i = j + 1;
      }
    }
    hangs.splice(0, hangs.length, ...hangs.filter(q => !q.out));
    if (!hangs.length) return;
    // each corridor has the next of the theme's designs; the ways in all have the first
    const rank = q => { const [e, c] = q.split('|'); return 2 * c + (e === 'true' ? 1 : 0); }, halls = [...new Set(hangs.map(q => q.line).filter(Boolean))].sort((a, b) => rank(a) - rank(b)), first = Math.abs(cfg.seed | 0);
    const mat = [palette.pillar, palette.frame, palette.base].find(dull) || palette.detail.black, ink = [palette.frame, palette.pillar, palette.trim, palette.detail.white].find(q => dull(q) && !is(q, mat)) || palette.detail.white;
    const accent = [palette.accent, palette.trim].find(dull) || palette.detail.white, line = palette.detail[kit.light];
    for (const q of hangs.splice(0)) {
      const n = first + (q.line ? k + halls.indexOf(q.line) : 0), name = q.s ? kit.walls[n % kit.walls.length] : kit.hanging[n % kit.hanging.length];
      const put = (y, key, at) => {
        if (!inBlock(`lantern|${key}`, at)) { if (thin.get(idx(q.x, y, q.z))?.grp === 'lanterns') thin.delete(idx(q.x, y, q.z)); return; }
        add(q.x, y, q.z, 'lanterns', q.s ? 'Wall lantern' : 'Hanging lantern', key, m => {
          const c = { ...inks(m, true), light: m.line }; if (kit.light !== 'amber') c.orangelight = m.line;      // (fire burns in the theme's colour)
          return { at: (e, f, g) => c[at(e, f, g)] || null };
        }, { air: true, mat, ink, tints: [accent, accent], line, ...q.more });
      };
      if (q.s) { put(q.y, `w|${name}|${q.s}`, (e, f, g) => wallLantern(name, along(q.s, e, g), f, depth(q.s, e, g))); continue; }
      const ox = 7.5 + (q.ew ? q.off : 0), oz = 7.5 + (q.ew ? 0 : q.off), len = q.low ? 24 : 16;
      for (const h of q.low ? [0, 1] : [0]) put(q.y - h, `h|${name}|${q.ew}|${q.off}|${len}|${h}`, (e, f, g) => hangingLantern(name, e - ox, 16 * h + 15 - f, g - oz, len));
    }
  });

  // a column of the pillar block at (x, z), 3 or more high and open all round: lit from y0 to y1
  function shaft(x, z, y0, y1, s, more) {
    const run = [], free = y => (is(was(x, y, z), palette.pillar) || is(was(x, y, z), palette.support)) && solid(x, y, z) && !has(x, y, z) && DIRS.every(([, dx, dz]) => !v(x + dx, y, z + dz));
    for (let y = y0; y <= y1; y++) if (free(y)) run.push(y);
    if (run.length >= 3) for (const y of run) thin.set(idx(x, y, z), { kind: 'bar', grp: 'pillars', what: 'pillar line', line: roleBlock('bar', s), full: 0, was: v(x, y, z), ...more });
  }
  if (pillarLines) for (const c of model.pillarSpots) shaft(c.x, c.z, model.floorY + 1, storeys[c.k]?.y ?? H - 1, null, { outside: true });

  // ---- long slots in the ceiling: the light's block and one either side of it, along the room
  for (const [i, q] of [...thin]) {
    if (q.kind !== 'slot' && q.kind !== 'wide') continue;
    const wide = q.kind === 'wide';
    const x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0, b = q.space.box, P = plans[q.k], ew = b.x1 - b.x0 >= b.z1 - b.z0;
    const ok = (a, c) => P.T(a, c) === FLOOR && P.spaces[P.SID(a, c)] === q.space && solid(a, y, c) && !v(a, y - 1, c) && !has(a, y, c) && (!v(a, y + 1, c) || whole(p(a, y + 1, c)));
    const [lo, hi] = [-1, 1].map(d => ok(x + (ew ? d : 0), z + (ew ? 0 : d)));
    const over = v(x, y + 1, z);
    if ((wide ? !lo || !hi : !lo && !hi) || !whole(pal[vox[i]]) || v(x, y - 1, z) || over && !whole(pal[over]) || isHung(x, y, z)) { q.kind = 'panel'; continue; }
    const axis = ew ? 'x' : 'z', put = (d, u0, u1, more) => add(x + (ew ? d : 0), y, z + (ew ? 0 : d), 'ceil', wide ? 'a wide ceiling light' : 'a ceiling slot', `${axis}|${u0}|${u1}|${wide}`, m => ({ at: slot(axis, u0, u1, m, wide) }), { line: q.line, ...more });
    const side = lo ? -1 : 1;
    put(0, lo ? 0 : 3, hi ? 15 : 12, { body: v(x + (ew ? side : 0), y, z + (ew ? 0 : side)), any: true });
    // (a wide panel is 2 blocks long: the light's block and half of each beside it)
    if (lo) put(-1, wide ? 10 : 5, 15); if (hi) put(1, 0, wide ? 5 : 10);
  }

  // ---- stair edges: the blocks of the flights, in tiles of the block their stairs are made of
  if (cfg.stairLines !== false && palette.detail?.step) for (const i of steps) {
    const q = pal[vox[i]], x = i % W, z = ((i / W) | 0) % L, y = (i / (W * L)) | 0;
    if (!q || q.id !== palette.stairs?.id || !/stairs/i.test(q.id) || q.meta & 4 || isHung(x, y, z)) continue;
    const up = 'EWSN'[q.meta & 3];
    add(x, y, z, 'stairs', 'lit edges', up, m => ({ at: step(up, m) }), { mat: palette.detail.step, any: true });
  }

  planCarving({ was, model, thin, cfg, palette, plans, roleBlock, onFloor, noLights, v, p, is, isHung, solid, add, has, inside, heightOf, pieceOf, notes, idx, steps });

  // ---- slim bars in a colour of their own
  const tint = lineBlock(cfg.barTint);
  if (tint) for (const q of thin.values()) if (q.kind === 'bar') q.line = tint;

  // ---- how much of it: the Amount setting
  const amount = cfg.detailAmount || 'all';
  if (amount !== 'all') for (const [i, q] of thin) {
    if (q.entry) continue;
    const x = i % W, z = ((i / W) | 0) % L, y = ((i / (W * L)) | 0) - (groupOf(q) === 'ceil' ? 1 : 0);
    const near = new Set(), k = storeys.reduce((n, st, j) => st.y <= y ? j : n, 0), P = plans[k];
    let front = !!q.outside || q.what === 'window head line' || q.what === 'fascia line';
    if (!front) {
      if (P.T(x, z) === FLOOR) near.add(P.spaces[P.SID(x, z)]);
      else for (const diagonal of [false, true]) if (!near.size) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if ((a || b) && !!(a && b) === diagonal) {
        const t = P.T(x + a, z + b);
        if (t === FLOOR) near.add(P.spaces[P.SID(x + a, z + b)]); else if (t === OUT) front = true;
      }
    }
    const list = [...near];
    if (!(amount === 'rooms' ? front || list.some(s => s.kind !== 'corridor') : list.some(s => s.kind === 'hub' || FOCAL.test(s.name)))) q.skip = true;
  }
  // (a door or a bed is left out whole)
  const less = new Set(); for (const q of thin.values()) if (q.piece && q.skip) less.add(q.piece);
  if (less.size) for (const q of thin.values()) if (less.has(q.piece)) q.skip = true;
}

// The limit: whole kinds of detail are left out, so none stops halfway. tiles: how many each kind has, by group; the most
// important first, each stays if there is still room for all of it. Marks what goes in `lines`, and returns the kinds' names.
export function overLimit(lines, tiles, limit) {
  let left = limit;
  const out = GROUPS.filter(([g]) => { const c = tiles.get(g) || 0; if (c <= left) { left -= c; return false; } return true; }), gone = new Set(out.map(g => g[0]));
  for (const q of lines.values()) if (gone.has(groupOf(q))) q.skip = true;
  return out.map(g => g[1]);
}
