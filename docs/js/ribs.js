// Arched ribs under corridor ceilings, and arches between free-standing pillars, in LittleTiles (DETAIL-PLAN.md, section 30).
// Each is a thin wall of tiles across the way, right under the ceiling, with the opening cut out of it. Plain JavaScript, no
// browser APIs: the in-game mod runs it too.
import { FLOOR, WALL, DOOR, OUT } from './layout.js';
import { SIDES, whole, dull, isClear } from './detail.js';

export const RIB_STYLES = ['round', 'pointed', 'tech'];
const { abs, sqrt, max, min, ceil } = Math;
// how high the opening is at a from the middle, both as parts of its half width and its height
const CURVE = { round: a => sqrt(max(0, 1 - a * a)), pointed: a => sqrt(max(0, 4 - (1 + a) ** 2)) / sqrt(3), tech: a => a < 0.6 ? 1 : max(0, 1 - (a - 0.6) / 0.4) };

// Block (i, r) of an arch w blocks wide and `rows` high, r counted from the top. ew: it runs along z (you walk through it east and
// west). ramp: this block was a sloped edge of the ceiling, which stays, in steps, on the arch's either side: -1 rising to the
// left, 1 to the right
export function archAt(style, w, rows, i, r, ew, ramp, m) {
  const half = 8 * w, T = 16 * rows, R = half - 3, H = T - 4;
  return (x, y, z) => {
    const u = 16 * i + (ew ? z : x), d = ew ? x : z, a = abs(u + 0.5 - half), h = T - 16 * (r + 1) + y + 0.5;
    const slope = ramp && (ramp < 0 ? 16 - (u % 16) : u % 16 + 1) + y > 15 ? m.body : null;
    if (d < 4 || d > 11) return slope;
    // (how far this is from the edge of the opening: up from the curve, or out from its foot)
    const q = a / R, top = q < 1 ? H * CURVE[style](q) : 0, inside = h < top;
    if (inside) return slope;
    let near = false;
    for (const [e, f] of [[3, 0], [0, 3], [2, 2]]) { const b = max(0, a - e) / R; if (b < 1 && h - f < H * CURVE[style](b)) near = true; }
    if (style === 'tech') {
      if (!near) return d > 5 && d < 10 ? m.body : slope;
      const edge = [[1, 0], [0, 1]].some(([e, f]) => { const b = max(0, a - e) / R; return b < 1 && h - f < H * CURVE.tech(b); });
      return edge && d > 6 && d < 9 ? m.line : d > 4 && d < 11 ? m.frame : slope;
    }
    // a ring of arch stones that stands out from the wall above it, and a keystone
    if (near || a < 3 && h > H) return m.frame;
    return d > 5 && d < 10 ? m.body : slope;
  };
}

// c: { model, cfg, palette, plans, roleBlock, onFloor, noLights, heightOf, v, p, is, has, add, inside }
export function planRibs({ model, cfg, palette, plans, roleBlock, onFloor, noLights, heightOf, v, p, has, add, inside }) {
  const { W, L, H, storeys } = model, across = RIB_STYLES.includes(cfg.ribs) ? cfg.ribs : '', between = RIB_STYLES.includes(cfg.pillarArches) ? cfg.pillarArches : '';
  const wild = new Set(), free = (x, y, z) => inside(x, y, z) && !v(x, y, z) && !has(x, y, z);
  const bright = q => { const n = parseInt(q.color || '8a8f94', 16); return 0.3 * (n >> 16) + 0.59 * (n >> 8 & 255) + 0.11 * (n & 255); };
  const looks = s => {
    const mat = [roleBlock('pillar', s), palette.frame, palette.base].find(dull);
    const ink = mat && ([palette.frame, roleBlock('accent', s), palette.base].find(q => dull(q) && abs(bright(q) - bright(mat)) > 25) || mat);
    return mat && { mat, ink, line: roleBlock('bar', s) || palette.bar };
  };
  // puts one up: cells from one end to the other, y its top row
  const put = (what, style, cells, y, rows, ew, look, ramps, more, taken = []) => {
    const w = cells.length;
    cells.forEach(([x, z], i) => { for (let r = 0; r < rows; r++) {
      if (taken.includes(`${i},${r}`)) continue;
      const ramp = r ? 0 : ramps?.[i] || 0, id = `${style}|${w}|${rows}|${i}|${r}|${ew}|${ramp}`;
      // (a block of the arch with nothing in it: under the middle)
      if (r && !ramp && 16 * (rows - r) <= (16 * rows - 4) * min(...[0.5, 15.5].map(e => { const a = abs(16 * i + e - 8 * w) / (8 * w - 3); return a < 1 ? CURVE[style](a) : 0; }))) continue;
      add(x, y - r, z, 'ribs', what, id, m => ({ at: archAt(style, w, rows, i, r, ew, ramp, m) }), { air: true, ...look, ...(ramp && { mat: ramps.mat, any: true }), ...more });
    } });
  };

  storeys.forEach((st, k) => {
    onFloor(k);
    const P = plans[k], Y = st.y, T = P.T, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L, room = (x, z) => inb(x, z) && T(x, z) === FLOOR ? P.spaces[P.SID(x, z)] : null;
    if (across) for (const ew of [true, false]) {
      // the lines across each corridor that can take one: along(u) from wall to wall
      const N = ew ? W : L, M = ew ? L : W, cell = (u, c) => ew ? [u, c] : [c, u], hall = (u, c) => { const s = room(...cell(u, c)); return s && s.kind === 'corridor' && !s.bridge ? s : null; };
      const wall = (u, c) => { const [x, z] = cell(u, c); return !inb(x, z) || T(x, z) === WALL || T(x, z) === DOOR; };
      for (let c = 0; c < M; c++) for (let u = 0; u < N; u++) {
        const width = q => { const s = hall(q, c); if (!s || !wall(q, c - 1)) return 0; let w = 1; while (w < 10 && hall(q, c + w) === s) w++; return w > 1 && w < 10 && wall(q, c + w) ? w : 0; };
        const w = width(u);
        if (!w || width(u - 1) === w) continue;
        let n = 1; while (u + n < N && width(u + n) === w) n++;
        if (n < 4) continue;                         // (a crossing's own walls, or a short end)
        const sp = hall(u, c), high = heightOf(k, sp), y = Y + high, rows = min(ceil(w / 2), high - 3, 3), look = looks(P.SID(...cell(u, c)));
        if (rows < 1 || !look || w * 8 < 16 * rows - 4 && rows > 1) continue;
        // which can stand at q: free under a whole ceiling, both feet on plain wall; a slope along the wall becomes part of it
        const fits = q => {
          const ramps = []; let ok = true;
          for (let i = 0; i < w && ok; i++) {
            const [x, z] = cell(q, c + i), over = p(x, y + 1, z);
            for (let r = 0; r < rows && ok; r++) {
              const b = p(x, y - r, z);
              if (!r && (i === 0 || i === w - 1) && b && b.shape != null && !b.glow && !b.light && !b.detail && !has(x, y, z)) { ramps[i] = i ? 1 : -1; ramps.mat ||= v(x, y, z); } else ok = free(x, y - r, z);
            }
            ok = ok && (whole(over) || !!over?.detail && !isClear(over)) && !over.glow && !(over.light > 0) && !v(x, Y + 1, z) && !v(x, Y + 2, z);
          }
          for (const e of [c - 1, c + w]) for (let r = 0; r < rows && ok; r++) { const [x, z] = cell(q, e); ok = T(x, z) === WALL && !!v(x, y - r, z) && [-1, 1].every(g => T(...cell(q + g, e)) !== DOOR || y - rows > Y + (cfg.doorH || 3)); }
          return ok && ramps;
        };
        // every 5 or so, the same from both ends
        let m = max(1, Math.round(n / 5)); if (m % 2 && !(n % 2)) m += m > 1 ? -1 : 1;
        const gap = n / m, taken = new Set();
        // (past a mirror line, counted from the far end, so both sides choose the same places)
        const turned = (model.sym || []).includes(ew ? 'x' : 'z') && 2 * u + n > N;
        for (let i = 0; i < m; i++) {
          const j = min(i, m - 1 - i), back = i !== j, near = m % 2 && i === m >> 1 ? (n - 1) / 2 : Math.floor(gap / 2 + j * gap);
          for (const s of [0, 1, -1]) {
            const from = back ? n - 1 - near - s : near + s, q = turned ? n - 1 - from : from;
            if (q < 0 || q >= n || [-2, -1, 0, 1, 2].some(e => taken.has(q + e))) continue;
            const ramps = fits(u + q);
            if (!ramps) continue;
            taken.add(q);
            put('Arched rib', across, Array.from({ length: w }, (_, e) => cell(u + q, c + e)), y, rows, ew, look, ramps.length ? Object.assign(ramps, { mat: model.pal[ramps.mat] }) : null);
            break;
          }
        }
      }
    }
  });

  // ---- between pillars: the next one along, up to 9 blocks off
  if (between) {
    const posts = new Map(), key = (x, z) => x + W * z;
    const pillarish = q => !!q && ['pillar', 'support'].some(r => palette[r] && palette[r].id === q.id && (palette[r].meta | 0) === (q.meta | 0));
    // (a whole column from the floor to the ceiling)
    const post = (x, z, lo, top, s, outside) => {
      let shaft = 0; for (let y = lo; y <= top; y++) { if (!v(x, y, z)) return; const q = p(x, y, z); if (pillarish(q) || q.detail || q.shape != null) shaft++; }
      if (top - lo > 1 && shaft > 1 && !posts.has(`${x},${z},${top}`)) posts.set(`${x},${z},${top}`, { x, z, top, lo, s, outside });
    };
    storeys.forEach((st, k) => { const Pk = plans[k]; for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) { const sp = Pk.T(x, z) === FLOOR && Pk.spaces[Pk.SID(x, z)]; if (sp && !sp.bridge && sp.kind !== 'corridor' && SIDES.every(([, dx, dz]) => !v(x + dx, st.y + 3, z + dz))) post(x, z, st.y + 1, st.y + heightOf(k, sp), Pk.SID(x, z), false); } });
    for (const c of model.pillarSpots || []) if (!c.cut) post(c.x, c.z, model.floorY + 1, (storeys[c.k]?.y ?? 0) - 1, null, true);
    onFloor(0);
    for (const a of posts.values()) for (const ew of [true, false]) for (let g = 2; g < 11; g++) {
      const x = a.x + (ew ? g : 0), z = a.z + (ew ? 0 : g), b = posts.get(`${x},${z},${a.top}`);
      if (!b) { if (free(a.x + (ew ? g : 0), a.top - 2, a.z + (ew ? 0 : g))) continue; break; }
      // (beside a capital, the arch goes on under it)
      const cells = Array.from({ length: g - 1 }, (_, e) => ew ? [a.x + e + 1, a.z] : [a.x, a.z + e + 1]), w = g - 1, rows = min(ceil(w / 2), a.top - a.lo - 2, 3), look = looks(a.s), taken = [0, w - 1].flatMap(e => [0, 1].filter(r => r < rows - 1 && v(cells[e][0], a.top - r, cells[e][1])).map(r => `${e},${r}`));
      if (w < 2 || rows < 1 || !look) break;
      if (cells.every(([e, f], i) => { for (let r = 0; r < rows; r++) if (!taken.includes(`${i},${r}`) && !free(e, a.top - r, f)) return false; return whole(p(e, a.top + 1, f)); })) put('Arch between pillars', between, cells, a.top, rows, !ew, look, null, a.outside && { outside: true }, taken);
      break;
    }
  }
}
