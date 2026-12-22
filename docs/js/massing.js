// Massing: how many floors each part of the ground plan rises, so a building reads as a few volumes of
// different heights instead of one box. One space is the hero (the hub, or the largest room): it rises the
// full Floors setting and steps back near the top. The rest rise less, by the massing style:
//   stepped  – terraces of even depth step down floor by floor from the hero to the edges (cut through rooms;
//              the floors above have their own plans);
//   hero     – the hero tower stands over a low podium (a third of its height), with deeper setbacks;
//   skyline  – the largest rooms rise high, mid-sized rooms halfway, small rooms stay low.
// Corridors rise as high as the tallest room they lead to.
// Every part that rises is joined to the hero through parts at least as tall, so each upper floor is one
// connected building and the stairs reach all of it. Returns, per plan cell, the number of floors there
// (0 outside the building), or null when massing does not apply.
import { FLOOR, WALL, DOOR, STYLES } from './layout.js';

export const MASSING = [
  { key: 'none', label: 'None (every floor covers the plan below)' },
  { key: 'stepped', label: 'Stepped terraces (floors step down from the core to the edges)' },
  { key: 'hero', label: 'Hero tower (a tall core over a low podium)' },
  { key: 'skyline', label: 'Skyline (big rooms rise high, small rooms stay low)' },
];

// massing works on buildings whose upper floors have their own plans: not districts or wizard towers
export const massingApplies = S => !!S.massing && S.massing !== 'none' && (S.floors | 0) > 1 && !!STYLES[S.style] && !STYLES[S.style].district && !STYLES[S.style].repeat && !STYLES[S.style].pyramid && !STYLES[S.style].tomb;

// the hero space of a plan: the hub when it is big enough to rise as a tower with stairs inside it (at
// least 11 across and 150 cells of floor), else the largest room
export const side = s => Math.min(s.box.x1 - s.box.x0, s.box.z1 - s.box.z0) + 1;
export function heroOf(lay) {
  const live = lay.spaces.filter(s => s.box && s.area > 0);
  const hub = live.find(s => s.kind === 'hub' && s.area >= 150 && side(s) >= 11);
  return hub || live.filter(s => s.kind !== 'corridor').sort((a, b) => b.area - a.area || a.id - b.id)[0] || live.find(s => s.kind === 'hub') || null;
}
// the least floor a volume needs to rise on: room for a flight of stairs and the landings round it
export const MIN_VOLUME = 160;

// spaces that share a stretch of wall (3 cells or more) or a doorway: the joins a floor above can follow
function joins(lay) {
  const { W, L, type, sid } = lay;
  const count = new Map();
  for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) {
    const t = type[x + z * W];
    if (t !== WALL && t !== DOOR) continue;
    const ids = new Set();
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = x + dx + (z + dz) * W; if (type[j] === FLOOR && sid[j] >= 0) ids.add(sid[j]); }
    const a = [...ids];
    for (let p = 0; p < a.length; p++) for (let q = p + 1; q < a.length; q++) {
      const k = Math.min(a[p], a[q]) + ',' + Math.max(a[p], a[q]);
      count.set(k, (count.get(k) || 0) + (t === DOOR ? 3 : 1));
    }
  }
  const nb = new Map();
  for (const [k, n] of count) {
    if (n < 3) continue;
    const [a, b] = k.split(',').map(Number);
    if (!nb.has(a)) nb.set(a, []);
    if (!nb.has(b)) nb.set(b, []);
    nb.get(a).push(b); nb.get(b).push(a);
  }
  return nb;
}

// floors each space rises (before setbacks), by the style
export function spaceFloors(lay, style, F) {
  const live = lay.spaces.filter(s => s.box && s.area > 0);
  const hero = heroOf(lay);
  const out = new Map();
  if (!hero) return out;
  const nb = joins(lay);
  // rooms from the hero, by doorway and shared wall
  const dist = new Map([[hero.id, 0]]), q = [hero.id];
  while (q.length) { const a = q.shift(); for (const b of nb.get(a) || []) if (!dist.has(b)) { dist.set(b, dist.get(a) + 1); q.push(b); } }
  const rooms = live.filter(s => s !== hero && s.kind !== 'corridor').sort((a, b) => b.area - a.area || a.id - b.id);
  const rank = new Map(rooms.map((s, k) => [s.id, k / Math.max(1, rooms.length)]));
  const podium = Math.max(1, Math.round(F / 3));
  // stepped: how far a space's middle is from the hero's, 0 (the hero) to 1 (the furthest space)
  const mid = s => [(s.box.x0 + s.box.x1) / 2, (s.box.z0 + s.box.z1) / 2], hm = mid(hero);
  const dOf = s => { const [x, z] = mid(s); return Math.hypot(x - hm[0], z - hm[1]); };
  const dMax = Math.max(1, ...live.map(dOf));
  const far = s => dOf(s) / dMax;
  const want = s => {
    if (s === hero || s.kind === 'corridor') return F;   // corridors: see below
    if (style === 'stepped') return F - Math.round((F - 1) * far(s));
    if (style === 'hero') return podium + (s.kind !== 'corridor' && dist.get(s.id) === 1 && rank.get(s.id) < 0.5 && F >= 5 ? 1 : 0);
    // skyline
    const r = rank.get(s.id);
    return r < 0.25 ? F - 1 : r < 0.6 ? Math.round(F * 0.55) : 1;
  };
  // the widest way up from the hero: a space rises no higher than the tallest chain of spaces joining it
  // to the hero, so the floors above stay in one piece
  const best = new Map([[hero.id, F]]);
  const done = new Set();
  for (;;) {
    let a = null;
    for (const [id, v] of best) if (!done.has(id) && (a === null || v > best.get(a) || (v === best.get(a) && id < a))) a = id;
    if (a === null) break;
    done.add(a);
    for (const b of nb.get(a) || []) {
      if (done.has(b)) continue;
      const s = lay.spaces[b];
      if (!s || !s.box || !s.area) continue;
      const v = Math.min(best.get(a), Math.max(1, Math.min(F, want(s))));
      if (!best.has(b) || v > best.get(b)) best.set(b, v);
    }
  }
  for (const s of live) out.set(s.id, Math.max(1, best.get(s.id) || 1));
  // a corridor rises only as high as the tallest room it serves (not the hero), so the way up to that
  // room stays joined while the rest of the corridor stays low
  for (const s of live) if (s.kind === 'corridor' && s !== hero) {
    let r = 1;
    for (const b of nb.get(s.id) || []) { const o = lay.spaces[b]; if (o !== hero && o.kind !== 'corridor' && out.has(b)) r = Math.max(r, out.get(b)); }
    out.set(s.id, Math.min(out.get(s.id), r));
  }
  return out;
}

// per plan cell: the floors that stand there. The hero steps back near its top (3 cells in for its top
// floor; with the hero style, 3 cells in for the floor below that too and 6 for the top) when it is large
// enough to keep a usable top.
export function massRise(lay, S) {
  if (!massingApplies(S)) return null;
  const F = S.floors | 0, { W, L, type, sid } = lay;
  const fl = spaceFloors(lay, S.massing, F);
  const hero = heroOf(lay);
  const rise = new Uint8Array(W * L);
  const hb = hero && hero.box;
  const side = hb ? Math.min(hb.x1 - hb.x0, hb.z1 - hb.z0) + 1 : 0;
  const steps = S.massing === 'hero' && F >= 4 && side >= 21 ? 2 : F >= 3 && side >= 13 ? 1 : 0;
  // stepped: terraces of even depth (at least 9) step down floor by floor, square round the hero
  const terrace = S.massing === 'stepped' && !!hb;
  const gap = (x, z) => Math.max(hb.x0 - x, x - hb.x1, hb.z0 - z, z - hb.z1, 0);
  let T = 1;
  if (terrace) {
    let far = 0;
    for (let i = 0; i < W * L; i++) if (type[i] === FLOOR) far = Math.max(far, gap(i % W, (i / W) | 0));
    T = Math.max(9, Math.ceil((far + 1) / (F - 1)));
  }
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = x + z * W;
    if (type[i] !== FLOOR || sid[i] < 0) continue;
    let r = fl.get(sid[i]) || 1;
    if (terrace) r = hero && sid[i] === hero.id ? F : Math.max(1, F - Math.ceil(gap(x, z) / T));
    if (hero && sid[i] === hero.id && steps) {
      const e = Math.min(x - hb.x0, hb.x1 - x, z - hb.z0, hb.z1 - z);
      if (e < 3) r -= steps; else if (steps === 2 && e < 6) r -= 1;
      r = Math.max(1, r);
    }
    rise[i] = r;
  }
  // walls and doorways stand as high as the tallest floor beside them
  const out = rise.slice();
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const i = x + z * W, t = type[i];
    if (t === FLOOR || !(t === WALL || t === DOOR)) continue;
    let r = 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, nz = z + dz;
      if (nx >= 0 && nz >= 0 && nx < W && nz < L) r = Math.max(r, rise[nx + nz * W]);
    }
    out[i] = r || 1;
  }
  // a level whose volumes are too small for stairs keeps the volumes of the level below
  for (let k = 1; k < F; k++) {
    let area = 0;
    for (let i = 0; i < W * L; i++) if (out[i] > k && type[i] === FLOOR) area++;
    if (area < MIN_VOLUME) for (let i = 0; i < W * L; i++) if (out[i] === k) out[i] = k + 1;
  }
  // each floor's volumes in one piece: what is cut off from the hero's part at a level comes down to it
  if (hero) {
    const start = lay.sid.findIndex((v, i) => v === hero.id && type[i] === FLOOR && rise[i] === F) ;
    for (let k = 1; k < F && start >= 0; k++) {
      const seen = new Uint8Array(W * L), st = [start];
      seen[start] = 1;
      while (st.length) {
        const i = st.pop(), x = i % W, z = (i / W) | 0;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, nz = z + dz, j = nx + nz * W;
          if (nx >= 0 && nz >= 0 && nx < W && nz < L && !seen[j] && out[j] > k) { seen[j] = 1; st.push(j); }
        }
      }
      for (let i = 0; i < W * L; i++) if (out[i] > k && !seen[i]) out[i] = k;
    }
  }
  return out;
}

// the cells floor k (1 = the floor above the ground) may use, grown by d cells for an overhang
export function massMask(rise, W, L, k, d = 0) {
  const m = new Uint8Array(W * L);
  for (let i = 0; i < W * L; i++) if (rise[i] > k) m[i] = 1;
  if (!d) return m;
  const g = new Uint8Array(W * L);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    if (!m[x + z * W]) continue;
    for (let dz = -d; dz <= d; dz++) for (let dx = -d; dx <= d; dx++) { const nx = x + dx, nz = z + dz; if (nx >= 0 && nz >= 0 && nx < W && nz < L) g[nx + nz * W] = 1; }
  }
  return g;
}

// the first floor (1 = the floor above the ground) on which only the hero rises, or F when none
export function coreOnlyFrom(lay, rise, F) {
  const hero = heroOf(lay);
  if (!hero) return F;
  const { W, L, type, sid } = lay;
  for (let k = 1; k < F; k++) {
    let other = false;
    for (let i = 0; i < W * L && !other; i++) if (rise[i] > k && type[i] === FLOOR && sid[i] !== hero.id) other = true;
    if (!other) return k;
  }
  return F;
}
