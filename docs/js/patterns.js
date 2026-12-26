// Patterns on ceilings (DETAIL-PLAN.md section 31). Plain JavaScript, no browser APIs: the
// in-game mod runs it too.
import { SIDES, depth } from './detail.js';
import { drawingOf } from './drawing.js';
import { picture, bandKind, runsOneWay, PLATE, OWN, shines } from './hud.js';

// ---------------------------------------------------------------- ceilings
// which of a row of w blocks a coffer takes: 2 wide, and 3 in the middle of an odd row; the same from both ends
const coffer = (i, w) => { const o = i - (w - 1) / 2, q = Math.abs(o), g = w % 2 ? q < 1.5 ? 0 : 1 + Math.floor((q - 2) / 2) : q < 1 ? 0 : 1 + Math.floor((q - 1) / 2); return o < 0 ? -g : g; };
// a square sunk into the underside of a ceiling block. near: the neighbours that are not in it
const sunk = (near, m) => (x, y, z) => {
  if (y > 2) return m.body;
  const D = Math.min(99, ...near.map(([a, b]) => Math.max(a < 0 ? x : a > 0 ? 15 - x : 0, b < 0 ? z : b > 0 ? 15 - z : 0)));
  return D < 2 ? m.body : y < 2 ? null : D < 4 ? m.ink : m.body;
};
// a thick and a thin line along the edge, with a square in the corners
const edge = (walls, ink) => (x, z) => {
  const ew = walls.find(w => !w[1]), ns = walls.find(w => !w[0]);
  if (ew && ns) { const r = Math.max(Math.abs((ew[0] < 0 ? x : 15 - x) - 6), Math.abs((ns[1] < 0 ? z : 15 - z) - 6)); if (r < 5) return r < 2 || r === 4 ? ink : null; }
  const D = Math.min(...walls.map(([a, b]) => Math.max(a < 0 ? x : a > 0 ? 15 - x : 0, b < 0 ? z : b > 0 ? 15 - z : 0)));
  return D > 2 && D < 6 || D === 8 ? ink : null;
};
// Each room's ceiling, where it is flat and open below. c: what planCarving works with, and its colours: inkOn(block, room), lit
export function planCeilings({ cfg, W, L, storeys, plans, T_FLOOR, v, p, solid, add, has, thin, idx, onFloor, roleBlock, inkOn, lit }) {
  const style = cfg.ceilingPattern;
  if (!['coffers', 'lines', 'circuit', 'own'].includes(style)) return;
  const near8 = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b])).filter(([a, b]) => a || b), own = `own:${drawingOf(cfg.ownPattern)}`;
  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], rooms = new Map();
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (P.T(x, z) === T_FLOOR) { const r = P.SID(x, z); if (!rooms.has(r)) rooms.set(r, []); rooms.get(r).push([x, z]); }
    for (const [r, cells] of rooms) {
      const sp = P.spaces[r];
      if (!sp || !sp.box || sp.kind === 'corridor' || sp.bridge) continue;
      // the ceiling's height: the commonest over its floor
      const high = new Map(), count = new Map();
      for (const [x, z] of cells) { let y = st.y + 1; while (y < st.y + 48 && v(x, y, z) === 0) y++; if (y < st.y + 4 || y > st.y + 47) continue; high.set(`${x},${z}`, y); count.set(y, (count.get(y) || 0) + 1); }
      if (!count.size) continue;
      const Y = [...count].reduce((a, c) => c[1] > a[1] ? c : a)[0], on = (x, z) => high.get(`${x},${z}`) === Y;
      const { x0, z0, x1, z1 } = sp.box;
      // (over a floor with a border or a medallion of its own, both are cut into the block)
      const put = (x, z, key, ink, line, paint) => {
        const i = idx(x, Y, z), was = thin.get(i);
        if (!was) { if (solid(x, Y, z)) add(x, Y, z, 'ceilings', 'a ceiling pattern', key, m => ({ at: paint(m) }), { ink, line, tints: [ink, line] }); return; }
        if (was.kind !== 'paint' || !['borders', 'medals'].includes(was.grp) || was.air || was.both) return;
        const n = (was.tints || []).length, old = was.paint;
        thin.set(i, { ...was, both: true, key: `${was.key}|under|${key}`, tints: [...(was.tints || []), ink, line], paint: m => {
          const a = old(m), b = paint({ ...m, ink: m.tints[n], line: m.tints[n + 1] });
          return { ...a, at: (x, y, z) => y < 3 ? b(x, y, z) : a.at(x, y, z) };
        } });
      };
      for (const [x, z] of cells) {
        if (!on(x, z)) continue;
        const q = p(x, Y, z), ink = inkOn(q, r), line = roleBlock('bar', r);
        if (style === 'coffers') {
          const a = coffer(x - x0, x1 - x0 + 1), b = coffer(z - z0, z1 - z0 + 1), same = (c, d) => on(c, d) && coffer(c - x0, x1 - x0 + 1) === a && coffer(d - z0, z1 - z0 + 1) === b;
          const near = near8.filter(([c, d]) => !same(x + c, z + d)), out = (c, d) => near.some(([e, f]) => e === c && f === d);
          if (out(1, 0) && out(-1, 0) || out(0, 1) && out(0, -1)) continue;
          put(x, z, `coffer|${near.join(';')}`, ink, line, m => sunk(near, m));
          continue;
        }
        const walls = near8.filter(([a, b]) => !on(x + a, z + b));
        if (!walls.length) continue;
        const flat = walls.filter(([a, b]) => !a || !b);
        if (style === 'lines' || style === 'circuit' && flat.length !== 1) { put(x, z, `edge|${walls.join(';')}`, ink, line, m => { const at = edge(walls, m.ink); return (x, y, z) => y ? m.body : at(x, z) || m.body; }); continue; }
        // a picture along it, its top to the wall
        const side = SIDES.find(([, dx, dz]) => flat.some(([a, b]) => a === -dx && b === -dz)) || SIDES.find(([, dx, dz]) => dz && walls.some(([, b]) => b === -dz)), [s, dx, dz] = side;
        const ax = dx ? 1 : 0, N = ax ? L : W, u = ax ? z : x;
        let kind = own, cols = 1, c = 0;
        if (style === 'circuit') {
          const straight = q => { const [a, b] = ax ? [x, q] : [q, z]; return on(a, b) && !on(a - dx, b - dz) && on(a + (ax ? 0 : 1), b + (ax ? 1 : 0)) && on(a - (ax ? 0 : 1), b - (ax ? 1 : 0)); };
          let a = u, e = u; while (straight(a - 1)) a--; while (straight(e + 1)) e++;
          const n = e - a + 1, parts = Math.ceil(n / 5), cut = Array.from({ length: parts + 1 }, (_, i) => { const t = i * n / parts; return t <= n / 2 ? Math.ceil(t - 0.5) : Math.floor(t + 0.5); }), j = cut.findIndex((q, i) => u - a >= q && u - a < cut[i + 1]);
          cols = cut[j + 1] - cut[j]; const off = 2 * (a + cut[j]) + cols - N, left = s === 'S' || s === 'W';
          c = left ? u - a - cut[j] : cut[j + 1] - 1 - (u - a);
          kind = bandKind('circuit', ((sp.area | 0) + (Math.abs(off) >> 3))); if (runsOneWay(kind)) kind += !off ? '=' : off < 0 === left ? '' : '<';
        } else if (2 * u - N + 1 < 0 !== (s === 'S' || s === 'W')) kind += '<';
        const pic = picture(kind, cols, 1), across = (x, z) => s === 'S' ? x : s === 'N' ? 15 - x : s === 'E' ? 15 - z : z;
        const drawn = Array.from({ length: 256 }, (_, i) => pic.px[16 * c + (i & 15) + pic.W * (i >> 4)]);
        if (!drawn.some(Boolean)) continue;
        const lamp = lit && drawn.some(shines);
        put(x, z, `${kind}|${s}|${cols}|${c}|${lamp}`, ink, line, m => (x, y, z) => { if (lamp && m.lamp !== m.line && x > 6 && x < 9 && y > 6 && y < 9 && z > 6 && z < 9) return m.lamp; const q = y ? 0 : pic.px[16 * c + across(x, z) + pic.W * depth(s === 'S' ? 'N' : s === 'N' ? 'S' : s === 'E' ? 'W' : 'E', x, z)]; return !q ? m.body : q === PLATE ? m.ink : q < OWN ? m.line : m.block(`ink${q - OWN}`); });
      }
    }
  });
}
