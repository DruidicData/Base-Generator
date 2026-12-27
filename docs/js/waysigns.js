// Direction signs over corridors (DETAIL-PLAN.md, section 29): where a corridor meets others, a thin board hangs across it under
// the ceiling, with an arrow to the nearest rooms each way. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { FLOOR, DOOR, WALL } from './layout.js';
import { SIDES, whole } from './detail.js';
import { cleanName, shorten } from './lettering.js';
import { pointers } from './hud.js';

const OPP = { E: 'W', W: 'E', N: 'S', S: 'N' }, STEP = Object.fromEntries(SIDES.map(([s, dx, dz]) => [s, [dx, dz]]));
// to the right as you walk towards a side
const RIGHT = { N: 'E', E: 'S', S: 'W', W: 'N' };
const RODS = m => (x, y, z, ew, c, n) => { const d = ew ? x : z, u = 16 * c + (ew ? z : x); return d > 6 && d < 9 && (u > 5 && u < 8 || u > 16 * n - 9 && u < 16 * n - 6) ? m.frame : null; };

// c: { P (the floor's plan), Y, W, L, high(space): the air over its floor, v, p, has, add, standing, lit, mat, ink }
export function waySigns({ P, Y, W, L, high, low, v, p, has, add, standing, lit, mat, ink }) {
  const inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L, T = P.T, room = (x, z) => inb(x, z) && T(x, z) === FLOOR ? P.spaces[P.SID(x, z)] : null;
  const hall = (x, z) => { const s = room(x, z); return !!s && s.kind === 'corridor' && (!s.bridge || !!s.spoke); };
  const wallish = (x, z) => !inb(x, z) || T(x, z) === WALL || T(x, z) === DOOR;
  const key = (x, z) => x + W * z;
  // is this cell empty, or was a slope there that a glass ceiling took away?
  const free = (x, y, z) => !v(x, y, z) && !has(x, y, z) || !!low?.gone.has(key(x, z)) && y === low.get(key(x, z)) - 1;
  // every room that can be reached from these cells without crossing `shut`, with how far its doorway is
  const reach = (cells, shut, found = new Map()) => {
    let ring = cells.filter(([x, z]) => hall(x, z) || inb(x, z) && T(x, z) === DOOR); const seen = new Set(ring.map(([x, z]) => key(x, z)));
    for (let d = 1; ring.length && d < 90; d++) {
      const next = [];
      for (const [x, z] of ring) for (const [, dx, dz] of SIDES) {
        const a = x + dx, b = z + dz, i = key(a, b);
        if (!inb(a, b) || seen.has(i) || shut.has(i)) continue;
        const sp = room(a, b);
        if (hall(a, b) || T(a, b) === DOOR) { seen.add(i); next.push([a, b]); } else if (sp && sp.box && !sp.bridge && T(x, z) === DOOR && !found.has(sp)) found.set(sp, d);
      }
      ring = next;
    }
    return found;
  };
  for (const to of ['E', 'S', 'W', 'N']) {
    const [ax, az] = STEP[to], [rx, rz] = STEP[RIGHT[to]];
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      // a line across the corridor from its left wall: a wall at both ends here, and an opening to a side one step on
      if (!hall(x, z) || !wallish(x - rx, z - rz)) continue;
      let w = 1; while (w < 8 && hall(x + rx * w, z + rz * w)) w++;
      if (w < 3 || w > 7 || !wallish(x + rx * w, z + rz * w)) continue;
      const cell = (a, d) => [x + rx * a + ax * d, z + rz * a + az * d], line = d => Array.from({ length: w }, (_, a) => cell(a, d));
      if (!line(1).every(c => hall(...c)) || !line(-1).every(c => hall(...c)) || !line(-2).every(c => hall(...c)) || [-1, w].some(a => !wallish(...cell(a, -1)))) continue;
      const deep = a => { let d = 1; while (d < 9 && hall(...cell(a, d)) && hall(...cell(a + Math.sign(a - 0.5) * 2, d))) d++; return d - 1; };
      const left = deep(-1), right = deep(w), D = Math.max(left, right);
      if (!D) continue;
      const box = Array.from({ length: D }, (_, i) => line(i + 1)).flat(), shut = new Set([...box, ...line(0)].map(c => key(...c)));
      const side = a => Array.from({ length: D }, (_, i) => cell(a, i + 1)), ways = [line(D + 1), side(w), null, side(-1)];
      if (ways.filter(q => q && q.some(c => hall(...c))).length < 2) continue;
      const finds = ways.map(q => q && reach(q, shut)), best = new Map();
      finds.forEach((f, dir) => f && f.forEach((d, sp) => { if (!best.has(sp) || d < best.get(sp)[0]) best.set(sp, [d, dir]); }));
      const list = [...best].map(([sp, [d, dir]]) => ({ s: cleanName(sp.name), d, dir, hub: sp.kind === 'hub' })).filter(q => q.s).sort((a, b) => a.d - b.d);
      // (the way out again: along this corridor)
      const back = [...reach(line(-1), new Set(line(0).map(c => key(...c))))].map(([sp, d]) => ({ s: cleanName(sp.name), d, dir: 0, hub: sp.kind === 'hub' })).filter(q => q.s).sort((a, b) => a.d - b.d);
      if (list.length < 2) continue;
      // the board: up to 6 above the floor (on rods from a higher ceiling), as wide as the corridor, or 1 in from both walls where the ceiling slopes there
      const under = Math.min(...line(0).map(c => low?.get(key(...c)) ?? Infinity)), vault = under < Infinity, sky = vault && under > Y + high(room(x, z)), top = vault ? under - 1 : Y + high(room(x, z));
      let ok = null;
      for (const y1 of top - Y > 7 ? [Y + 6] : [top, top - 1]) for (const rows of [2, 1]) for (const e of sky ? [0] : w > 5 ? [1, 0] : [0, 1]) {      // (nothing to hang from under glass: from wall to wall)
        const n = w - 2 * e;
        if (ok || n < 3 || y1 - rows - Y < 3) continue;
        const cells = Array.from({ length: n }, (_, i) => cell(e + i, 0));
        if (cells.every(([a, b]) => { for (let r = 0; r < rows; r++) if (!free(a, y1 - r, b)) return false; for (let y = y1 + 1; y <= top; y++) if (!free(a, y, b)) return false; return vault || whole(p(a, top + 1, b)); })) ok = { n, rows, y1, cells };
      }
      if (!ok) continue;
      const { n, rows, y1, cells } = ok, most = rows * 2, wide = 16 * n - 12 - 4;
      // each way's nearest first, then the next nearest; read from ahead round to the left
      const pick = all => {
        const got = []; for (const only of [true, false]) for (const q of all) if (got.length < most && !got.some(o => o.s === q.s || only && o.dir === q.dir)) got.push(q);
        const core = all.find(q => q.hub); if (core && !got.includes(core)) { const same = got.findLastIndex ? got.findLastIndex(q => q.dir === core.dir) : got.length - 1; if (same >= 0) got[same] = core; }
        const seen = new Set();
        return got.sort((a, b) => [1, 2, 0, 0][a.dir] - [1, 2, 0, 0][b.dir] || a.d - b.d).map(q => ({ ...q, s: shorten(q.s, wide) })).filter(q => !seen.has(q.s + q.dir) && seen.add(q.s + q.dir));
      };
      const ew = ax !== 0, near = pick(list), far = pick(back), faces = { [OPP[to]]: pointers(n, rows, near, lit), [to]: far.length ? pointers(n, rows, far, lit) : null };
      const order = ew ? cells.slice().sort((a, b) => a[1] - b[1]) : cells.slice().sort((a, b) => a[0] - b[0]), id = [to, ew, n, rows, lit, ...near.map(q => q.s + q.dir), '', ...far.map(q => q.s)].join();
      order.forEach(([a, b], i) => {
        low?.gone.delete(key(a, b));
        for (let r = 0; r < rows; r++) add(a, y1 - r, b, 'ways', 'Direction sign', `${id}|${i}|${r}`, m => ({ at: standing(faces, i, rows - r, n, rows, m) }), { air: true, mat, ink });
        if (!sky) for (let y = y1 + 1; y <= top; y++) if (i === 0 || i === n - 1) add(a, y, b, 'ways', 'Direction sign', `rod|${ew}|${i}|${n}`, m => { const f = RODS(m); return { at: (X, y, Z) => f(X, y, Z, ew, i, n) }; }, { air: true, mat, ink });
      });
    }
  }
}
