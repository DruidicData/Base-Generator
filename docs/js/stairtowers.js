// Projecting stair towers (castle phase 5, off unless set): the stairs between floors move out of the
// building into towers that stand out from its outer walls, so the rooms keep their floor for machines,
// and a long facade gets a rhythm. Each tower is 7 × 7 inside (9 × 9 with its walls, sharing the
// building's wall), with a doorway 3 wide into the room or passage behind on every floor it stands on.
// The builder puts a spiral stair in each one (build.js, joinFloors).
//
// The towers stand outside the footprint, as overhangs do: every floor's plan moves TOWER_D in from the
// edges of a grid 2 × TOWER_D larger. A tower stands where the ground floor has a straight stretch of outer
// wall 9 long, with no doorway in it or within 2 of it, open ground in front, and floor behind its doorway.
// It rises as long as each floor above keeps the same wall with floor behind and open ground in front (a
// massing setback or an overhang stops it).
import { padLay, OUT, FLOOR, WALL, DOOR, STYLES, symAxes } from './layout.js';

export const TOWER_IN = 7, TOWER_D = TOWER_IN + 1;
// the layout styles that can have them: single buildings with halls (not districts, castles, wizard towers
// or pavilions, which have stairs of their own in each building)
export const STAIR_TOWER_STYLES = ['cross', 'ring', 'spine', 'grid', 'factory'];
export const stairTowersOn = S => STAIR_TOWER_STYLES.includes(S.style) && (S.floors | 0) > 1 && (S.stairTowers | 0) > 0;

// rise (massing, or null): the floors that stand on each cell of the ground plan; returned padded, with the
// towers' cells rising as many floors as each tower stands
export function addStairTowers(S, lays, rise = null) {
  if (!stairTowersOn(S)) return { lays, rise };
  const D = TOWER_D, padded = new Map();
  const out = lays.map(l => { if (!padded.has(l)) padded.set(l, { ...padLay(l, D), floor: l.floor }); return padded.get(l); });
  const g = out[0], { W, L } = g, at = (x, z) => x + z * W, inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  const T = (ly, x, z) => inb(x, z) ? ly.type[at(x, z)] : OUT;
  // local frame of a side: u along the wall, v out from it (v = 0 the building's wall, v = 1..8 the tower)
  const frame = (side, line) => ({
    N: (u, v) => [u, line - v], S: (u, v) => [u, line + v], W: (u, v) => [line - v, u], E: (u, v) => [line + v, u],
  })[side];
  const gap = STYLES[S.style]?.factory ? 1 : 2;
  // does floor ly keep the tower at side/line from u0: its wall, open ground in front, floor behind the doorway
  const fits = (ly, side, line, u0, ground) => {
    const f = frame(side, line);
    for (let u = u0; u < u0 + TOWER_IN + 2; u++) {
      if (T(ly, ...f(u, 0)) !== WALL) return false;
      for (let v = 1; v <= D; v++) if (T(ly, ...f(u, v)) !== OUT || !inb(...f(u, v))) return false;
    }
    const mid = u0 + 1 + (TOWER_IN >> 1);
    for (let u = mid - 1; u <= mid + 1; u++) if (T(ly, ...f(u, -1)) !== FLOOR) return false;
    if (ground) for (let u = u0 - gap; u < u0 + TOWER_IN + 2 + gap; u++) if (T(ly, ...f(u, 0)) === DOOR) return false;   // the building's own doorways stay clear
    return true;
  };
  // (a factory's stand on its front, before the rooms its stairs would be in where there is space, each near the middle of a room)
  const works = STYLES[S.style]?.factory ? g.factory : null, fronts = !works ? null : works.across ? works.both ? ['E', 'W'] : ['E'] : works.both ? ['S', 'N'] : ['S'];
  const off = new Map(), stairs = (ly, side, line, u0) => {
    const f = frame(side, line), mid = u0 + 1 + (TOWER_IN >> 1), sp = ly.spaces[ly.sid[at(...f(mid, -1))]];
    if (!sp) return false;
    if (ly !== g) off.set(`${side}${line},${u0}`, (sp.stairRoom ? 0 : 100) + Math.abs(mid - (side === 'N' || side === 'S' ? sp.box.x0 + sp.box.x1 : sp.box.z0 + sp.box.z1) / 2));
    return true;
  };
  // every place a tower fits on the ground floor, and how many floors it rises
  const cands = [];
  for (const side of fronts || ['N', 'S', 'W', 'E']) {
    const ns = side === 'N' || side === 'S', lines = ns ? L : W, span = ns ? W : L;
    for (let line = 0; line < lines; line++) for (let u0 = 0; u0 + TOWER_IN + 2 <= span; u0++) {
      if (!fits(g, side, line, u0, true) || works && !stairs(g, side, line, u0)) continue;
      let rise = 1;
      while (rise < out.length && fits(out[rise], side, line, u0, false) && (!works || stairs(out[rise], side, line, u0))) rise++;
      if (rise < 2) continue;
      const f = frame(side, line), [ax, az] = f(u0, 0), [bx, bz] = f(u0 + TOWER_IN + 1, D);
      cands.push({ side, line, u0, rise, r: { x0: Math.min(ax, bx), z0: Math.min(az, bz), x1: Math.max(ax, bx), z1: Math.max(az, bz) } });
    }
  }
  const W0 = lays[0].W, pr = rise && new Uint8Array(W * L);
  if (pr) for (let i = 0; i < rise.length; i++) pr[(i % W0 + D) + ((i / W0 | 0) + D) * W] = rise[i];
  if (!cands.length) return { lays: out, rise: pr };
  // the highest-rising ones; the first in the middle of the longest wall, then each as far from the rest as can be
  const top = Math.max(...cands.map(c => c.rise)), best = cands.filter(c => c.rise === top);
  const key = c => `${c.side}${c.r.x0},${c.r.z0}`, byKey = new Map(best.map(c => [key(c), c]));
  const axes = symAxes(S, W, L) || [];
  const flip = { x: { W: 'E', E: 'W', N: 'N', S: 'S' }, z: { N: 'S', S: 'N', W: 'W', E: 'E' } };
  const mirror = (c, ax) => {
    const r = ax === 'x' ? { x0: W - 1 - c.r.x1, x1: W - 1 - c.r.x0, z0: c.r.z0, z1: c.r.z1 } : { x0: c.r.x0, x1: c.r.x1, z0: L - 1 - c.r.z1, z1: L - 1 - c.r.z0 };
    return byKey.get(`${flip[ax][c.side]}${r.x0},${r.z0}`);
  };
  // a mirrored plan takes towers in mirrored sets, each one only where its mirror images fit too
  const group = c => {
    let set = [c];
    for (const ax of axes) { const more = []; for (const d of set) { const m = mirror(d, ax); if (!m) return null; more.push(m); } set = [...new Set([...set, ...more])]; }
    return set;
  };
  const cx = c => (c.r.x0 + c.r.x1) / 2, cz = c => (c.r.z0 + c.r.z1) / 2;
  const len = c => { const ns = c.side === 'N' || c.side === 'S'; let a = c.u0, b = c.u0; while (best.some(d => d.side === c.side && d.line === c.line && d.u0 === a - 1)) a--; while (best.some(d => d.side === c.side && d.line === c.line && d.u0 === b + 1)) b++; return [b - a, Math.abs(c.u0 - (a + b) / 2), ns]; };
  const overlap = (a, b) => a.r.x0 <= b.r.x1 + 2 && b.r.x0 <= a.r.x1 + 2 && a.r.z0 <= b.r.z1 + 2 && b.r.z0 <= a.r.z1 + 2;
  const want = Math.max(1, Math.min(4, S.stairTowers | 0)), chosen = [];
  const first = works ? best.map(c => ({ c, l: [0, off.get(`${c.side}${c.line},${c.u0}`) ?? 0] })).sort((p, q) => p.l[1] - q.l[1] || key(p.c).localeCompare(key(q.c))) : best.map(c => ({ c, l: len(c) })).sort((p, q) => q.l[0] - p.l[0] || p.l[1] - q.l[1] || key(p.c).localeCompare(key(q.c)));
  for (const { c } of first) { const gp = group(c); if (gp && !gp.some((a, i) => gp.some((b, j) => i < j && overlap(a, b)))) { chosen.push(...gp); break; } }
  while (chosen.length && chosen.length < want) {
    let pick = null, far = -1;
    for (const c of best) {
      if (chosen.some(d => overlap(c, d))) continue;
      const gp = group(c);
      if (!gp || gp.some(a => chosen.some(d => overlap(a, d))) || gp.some((a, i) => gp.some((b, j) => i < j && overlap(a, b)))) continue;
      const dist = Math.min(...chosen.map(d => Math.hypot(cx(c) - cx(d), cz(c) - cz(d))));
      if (dist > far + 1e-9) { far = dist; pick = gp; }
    }
    if (!pick || far < 12) break;
    chosen.push(...pick);
  }
  // each tower on every floor it rises to: floor inside, walls round, a doorway 3 wide through the building's wall
  const done = new Set();
  chosen.forEach((c, i) => {
    const f = frame(c.side, c.line), mid = c.u0 + 1 + (TOWER_IN >> 1);
    for (let k = 0; k < c.rise; k++) {
      const ly = out[k];
      if (done.has(`${i}:${out.indexOf(ly)}`)) continue;
      done.add(`${i}:${out.indexOf(ly)}`);
      const id = ly.spaces.length;
      for (let u = c.u0; u <= c.u0 + TOWER_IN + 1; u++) for (let v = 1; v <= D; v++) {
        const [x, z] = f(u, v), edge = u === c.u0 || u === c.u0 + TOWER_IN + 1 || v === D;
        ly.type[at(x, z)] = edge ? WALL : FLOOR;
        ly.sid[at(x, z)] = edge ? -1 : id;
      }
      const cells = [];
      for (let u = c.u0 + 1; u <= c.u0 + TOWER_IN; u++) for (let v = 1; v < D; v++) cells.push(f(u, v));
      const box = { x0: Math.min(...cells.map(p => p[0])), z0: Math.min(...cells.map(p => p[1])), x1: Math.max(...cells.map(p => p[0])), z1: Math.max(...cells.map(p => p[1])) };
      for (let u = mid - 1; u <= mid + 1; u++) { const [x, z] = f(u, 0); ly.type[at(x, z)] = DOOR; }
      const [bx, bz] = f(mid, -1);
      const behind = ly.spaces[ly.sid[at(bx, bz)]];
      ly.spaces.push({ id, kind: 'room', name: `Stair Tower ${i + 1}`, rects: [box], area: TOWER_IN * TOWER_IN, box, stairTower: i + 1, like: behind ? behind.kind : 'room' });
      ly.doors = [...ly.doors, { a: ly.sid[at(bx, bz)], b: id, cells: [mid - 1, mid, mid + 1].map(u => f(u, 0)) }];
    }
  });
  if (pr) for (const c of chosen) for (let z = c.r.z0; z <= c.r.z1; z++) for (let x = c.r.x0; x <= c.r.x1; x++) pr[at(x, z)] = c.rise;
  out.stairTowers = chosen.length;
  return { lays: out, rise: pr };
}
