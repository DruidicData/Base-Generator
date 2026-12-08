// Turns a 2D layout into a 3D block model using palette roles. Port and generalisation of generator/build.py.
import { OUT, FLOOR, WALL, DOOR, COURT } from './layout.js';

export const ROLES = [
  { key: 'wall', label: 'Walls', hint: 'Main wall surface' },
  { key: 'base', label: 'Base, roof edge and parapet', hint: 'Bottom row of walls, top trim, parapet' },
  { key: 'pillar', label: 'Corner pillars', hint: 'Full-height wall corners' },
  { key: 'skirting', label: 'Skirting', hint: 'First block above the floor along walls' },
  { key: 'accent', label: 'Accent (default)', hint: 'Wall bands and floor lines; rooms can override' },
  { key: 'frame', label: 'Door frames', hint: 'Jambs and headers around doorways' },
  { key: 'floor', label: 'Room floors', hint: 'Main floor of rooms' },
  { key: 'aisle', label: 'Aisles and corridor floors', hint: 'Walkway floor tiles' },
  { key: 'ceiling', label: 'Ceilings and roof', hint: 'One layer: ceiling below, roof above' },
  { key: 'light', label: 'Light blocks', hint: 'Floor grid, ceiling grid, core centre' },
  { key: 'bar', label: 'Wall light bars (default)', hint: 'Vertical bars on the light grid; rooms can override' },
  { key: 'glass', label: 'Courtyard glass', hint: 'Windows facing courtyards and courtyard roofs' },
  { key: 'window', label: 'Exterior windows', hint: 'Window slots in outside walls' },
];

export function gridOffset(n, S) {
  for (let c = 0; c < S; c++) if (((2 * c - (n - 1)) % S + S) % S === 0) return c;
  return Math.floor(((n - 1) % S) / 2);
}

export function build(lay, cfg, palette, roomAccent) {
  const { W, L, type, sid, spaces } = lay;
  const S = Math.max(2, cfg.lightSpacing | 0);
  const spaceH = s => s.kind === 'hub' ? cfg.hubH : s.kind === 'corridor' ? cfg.corrH : cfg.roomH;
  const maxH = Math.max(...spaces.map(spaceH), 3);
  const H = maxH + 3;                       // floor + interior + ceiling + parapet
  const vox = new Uint16Array(W * L * H);
  const pal = [null], palKey = new Map();
  const idx = (x, y, z) => x + W * (z + L * y);
  const at = (x, z) => x + z * W;
  const inb = (x, z) => x >= 0 && z >= 0 && x < W && z < L;
  const ref = (r) => {
    if (!r) return 0;
    const k = `${r.id}|${r.meta | 0}|${r.glow ? 1 : 0}`;
    if (!palKey.has(k)) { palKey.set(k, pal.length); pal.push({ id: r.id, meta: r.meta | 0, glow: !!r.glow, label: r.label, color: r.color, light: r.light | 0, flags: r.flags | 0 }); }
    return palKey.get(k);
  };
  const role = (name, s) => {
    if (s != null && roomAccent && roomAccent[s]) {
      if (name === 'accent' && roomAccent[s].accent) return ref(roomAccent[s].accent);
      if (name === 'bar' && roomAccent[s].bar) return ref(roomAccent[s].bar);
    }
    return ref(palette[name]);
  };
  const set = (x, y, z, v) => { if (y >= 0 && y < H) vox[idx(x, y, z)] = v; };
  const cx = gridOffset(W, S), cz = gridOffset(L, S);
  const onGrid = (x, z) => ((x - cx) % S + S) % S === 0 && ((z - cz) % S + S) % S === 0;
  const prio = { hub: 3, room: 2, corridor: 1 };
  const T = (x, z) => inb(x, z) ? type[at(x, z)] : OUT;
  const SID = (x, z) => inb(x, z) ? sid[at(x, z)] : -1;

  // adjacent spaces (8-neighbourhood) for walls and doors
  const adj = (x, z) => {
    const out = new Set();
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const s = SID(x + dx, z + dz);
      if (s >= 0 && T(x + dx, z + dz) === FLOOR) out.add(s);
    }
    return [...out];
  };
  const owner = list => list.slice().sort((a, b) => (prio[spaces[b].kind] - prio[spaces[a].kind]) || a - b)[0];

  const wallTop = new Int16Array(W * L).fill(-1);
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const t = type[at(x, z)];
    if (t === OUT || t === COURT) continue;
    if (t === FLOOR) {
      const s = sid[at(x, z)], sp = spaces[s], h = spaceH(sp);
      let f = role('floor', s);
      const b = sp.box;
      const nearWall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => T(x + dx, z + dz) === WALL || T(x + dx, z + dz) === DOOR);
      if (sp.kind === 'corridor') {
        f = nearWall && cfg.corridorEdges !== 'none' ? role(cfg.corridorEdges === 'light' ? 'light' : 'accent', s) : role('aisle', s);
      } else if (sp.kind === 'hub') {
        const hx = (b.x0 + b.x1) / 2, hz = (b.z0 + b.z1) / 2;
        const d = Math.floor(Math.max(Math.abs(x - hx), Math.abs(z - hz)));
        f = d === 0 ? role('light', s) : (d % 4 === 0 ? role('accent', s) : role('floor', s));
        if ((x === b.x0 || x === b.x1) && (z === b.z0 || z === b.z1)) f = role('light', s);
      } else if (cfg.floorStyle === 'border') {
        if (x === b.x0 + 1 || x === b.x1 - 1 || z === b.z0 + 1 || z === b.z1 - 1) {
          if (x >= b.x0 + 1 && x <= b.x1 - 1 && z >= b.z0 + 1 && z <= b.z1 - 1) f = role('accent', s);
        }
      } else if (cfg.floorStyle === 'aisle') {
        const long = (b.x1 - b.x0) >= (b.z1 - b.z0) ? 'x' : 'z';
        const width = Math.max(2, Math.min(cfg.corridor, (long === 'x' ? b.z1 - b.z0 : b.x1 - b.x0) - 3));
        const c0 = long === 'x' ? Math.floor((b.z0 + b.z1 - width + 1) / 2) : Math.floor((b.x0 + b.x1 - width + 1) / 2);
        const v = long === 'x' ? z : x;
        if (v === c0 || v === c0 + width - 1) f = role('accent', s);
        else if (v > c0 && v < c0 + width - 1) f = role('aisle', s);
      }
      if (cfg.floorLights && onGrid(x, z) && sp.kind !== 'corridor') f = role('light', s);
      set(x, 0, z, f);
      set(x, h + 1, z, cfg.ceilingLights && onGrid(x, z) ? role('light', s) : role('ceiling', s));
      continue;
    }
    // walls and doors
    const near = adj(x, z);
    const hs = near.map(s => spaceH(spaces[s]));
    const h = hs.length ? Math.max(...hs) : cfg.roomH;
    const own = near.length ? owner(near) : null;
    const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => T(x + dx, z + dz));
    const exterior = n4.includes(OUT), court = n4.includes(COURT);
    wallTop[at(x, z)] = h + 1;
    if (t === DOOR) {
      const dh = Math.max(2, Math.min(cfg.doorH, (hs.length ? Math.min(...hs) : h) - 1));
      const corr = near.find(s => spaces[s].kind === 'corridor');
      set(x, 0, z, role(corr != null ? 'aisle' : 'floor', corr ?? own));
      set(x, dh + 1, z, role('frame', own));
      for (let y = dh + 2; y <= h; y++) set(x, y, z, cfg.bands && h >= 6 && y === h - 1 ? role('accent', own) : role('wall', own));
      set(x, h + 1, z, role('base', own));
      if (exterior && cfg.parapet) set(x, h + 2, z, role('base', own));
      continue;
    }
    const wl = t2 => t2 === WALL || t2 === DOOR;
    const horiz = wl(n4[0]) || wl(n4[1]), vert = wl(n4[2]) || wl(n4[3]);
    const corner = (horiz && vert) || (!horiz && !vert);
    const along = horiz ? x : z;
    const jamb = n4.includes(DOOR);
    const rel = ((along - (horiz ? cx : cz)) % S + S) % S;
    const isBar = cfg.wallBars && !corner && !jamb && rel === 0;
    const winCol = rel >= 2 && rel <= S - 2 && !corner && !jamb;
    const dhJ = Math.max(2, Math.min(cfg.doorH, (hs.length ? Math.min(...hs) : h) - 1));
    const mid = Math.round(h / 2);
    set(x, 0, z, role('base', own));
    for (let y = 1; y <= h; y++) {
      let r;
      if (corner) r = role('pillar', own);
      else if (jamb && y <= dhJ + 1) r = role('frame', own);
      else if (isBar && y <= h - 1) r = role('bar', own);
      else if (y === 1) r = role('skirting', own);
      else if (cfg.bands && h >= 6 && (y === 2 || y === h - 1)) r = role('accent', own);
      else if (court && !exterior && cfg.courtWindows && winCol && y >= 3 && y <= h - 2) r = role('glass', own);
      else if (exterior && winCol && cfg.windows === 'slots' && y >= mid - 1 && y <= mid + 2) r = role('window', own);
      else if (exterior && winCol && cfg.windows === 'tall' && y >= 3 && y <= h - 2) r = role('window', own);
      else r = role('wall', own);
      set(x, y, z, r);
    }
    set(x, h + 1, z, role('base', own));
    if ((exterior || court) && cfg.parapet) set(x, h + 2, z, role('base', own));
  }
  // courtyards: glass roof level with the surrounding wall tops
  if (cfg.courtyard === 'glass') {
    for (const cells of lay.courts) {
      let top = 0;
      for (const c of cells) {
        const x = c % W, z = (c / W) | 0;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inb(x + dx, z + dz)) top = Math.max(top, wallTop[at(x + dx, z + dz)]);
      }
      if (top <= 0) continue;
      for (const c of cells) {
        const x = c % W, z = (c / W) | 0;
        set(x, top, z, cfg.courtLights && onGrid(x, z) ? ref(palette.light) : ref(palette.glass));
      }
    }
  }
  // trim empty top layers
  let topY = H - 1;
  const layerEmpty = y => { for (let i = y * W * L, e = i + W * L; i < e; i++) if (vox[i]) return false; return true; };
  while (topY > 0 && layerEmpty(topY)) topY--;
  const H2 = topY + 1;
  const model = { W, L, H: H2, vox: H2 === H ? vox : vox.slice(0, W * L * H2), pal };
  model.counts = new Uint32Array(pal.length);
  for (const v of model.vox) model.counts[v]++;
  return model;
}

// ---------------------------------------------------------------- block light

export function computeLight(model) {
  const { W, L, H, vox, pal } = model;
  const N = W * L * H;
  const light = new Uint8Array(N);
  const emit = pal.map(p => p ? (p.glow ? 15 : p.light | 0) : 0);
  const passes = pal.map(p => !p || (p.flags & 1) === 1);          // air and glass let light through
  const buckets = Array.from({ length: 16 }, () => []);
  for (let i = 0; i < N; i++) { const e = emit[vox[i]]; if (e) { light[i] = e; buckets[e].push(i); } }
  const WL = W * L;
  for (let lv = 15; lv > 1; lv--) {
    const b = buckets[lv];
    for (let k = 0; k < b.length; k++) {
      const i = b[k];
      if (light[i] !== lv) continue;
      const x = i % W, z = ((i / W) | 0) % L, y = (i / WL) | 0;
      const nb = [];
      if (x > 0) nb.push(i - 1); if (x < W - 1) nb.push(i + 1);
      if (z > 0) nb.push(i - W); if (z < L - 1) nb.push(i + W);
      if (y > 0) nb.push(i - WL); if (y < H - 1) nb.push(i + WL);
      for (const j of nb) {
        if (!passes[vox[j]]) continue;
        if (light[j] < lv - 1) { light[j] = lv - 1; buckets[lv - 1].push(j); }
      }
    }
  }
  model.light = light;
  return light;
}

// raise light around one new emitter (light only ever increases)
function spread(model, start, lv) {
  const { W, L, H, vox, pal, light } = model;
  const WL = W * L;
  const passes = pal.map(p => !p || (p.flags & 1) === 1);
  light[start] = Math.max(light[start], lv);
  let front = [start];
  while (front.length) {
    const next = [];
    for (const i of front) {
      const v = light[i] - 1;
      if (v <= 0) continue;
      const x = i % W, z = ((i / W) | 0) % L, y = (i / WL) | 0;
      const nb = [];
      if (x > 0) nb.push(i - 1); if (x < W - 1) nb.push(i + 1);
      if (z > 0) nb.push(i - W); if (z < L - 1) nb.push(i + W);
      if (y > 0) nb.push(i - WL); if (y < H - 1) nb.push(i + WL);
      for (const j of nb) if (passes[vox[j]] && light[j] < v) { light[j] = v; next.push(j); }
    }
    front = next;
  }
}

// put a floor light under every remaining dark walkable spot, darkest first
export function fixDarkSpots(model, lay, lightRef, maxAdd = 400) {
  const { W, L, vox, light } = model;
  let li = model.pal.findIndex(p => p && p.id === lightRef.id && p.meta === (lightRef.meta | 0) && !p.glow);
  if (li < 0) { li = model.pal.length; model.pal.push({ ...lightRef, glow: false }); model.counts = Object.assign(new Uint32Array(model.pal.length), model.counts); }
  const lv = lightRef.light || 15;
  let added = 0;
  for (let pass = 0; pass < maxAdd; pass++) {
    let worst = -1, wl = 8;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const t = lay.type[x + z * W];
      if (t !== FLOOR) continue;
      const i1 = x + W * (z + L);
      if (vox[i1] || light[i1] >= 8) continue;
      if (light[i1] < wl) { wl = light[i1]; worst = x + z * W; }
    }
    if (worst < 0) break;
    const old = vox[worst];
    model.counts[old]--; model.counts[li]++;
    vox[worst] = li;
    spread(model, worst, lv);
    added++;
  }
  return added;
}

// light statistics for walkable floor (air above a floor block inside the building)
export function lightStats(model, lay) {
  const { W, L, H, vox, light } = model;
  const per = new Map();
  let dark = 0, total = 0, min = 15, sum = 0;
  const darkCells = [];
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
    const t = lay.type[x + z * W];
    if (t !== FLOOR && t !== DOOR) continue;
    if (H < 2) continue;
    const i1 = x + W * (z + L * 1);
    if (vox[i1]) continue;
    const lv = light[i1];
    total++; sum += lv; min = Math.min(min, lv);
    if (lv <= 7) { dark++; darkCells.push([x, z]); }
    const s = lay.sid[x + z * W];
    if (s >= 0) {
      const e = per.get(s) || { min: 15, sum: 0, n: 0, dark: 0 };
      e.min = Math.min(e.min, lv); e.sum += lv; e.n++; if (lv <= 7) e.dark++;
      per.set(s, e);
    }
  }
  // share of open air at light >= 8 by height above the floor
  const byHeight = [];
  for (let y = 1; y < H; y++) {
    let n = 0, ok = 0;
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      if (lay.type[x + z * W] !== FLOOR) continue;
      const i = x + W * (z + L * y);
      if (vox[i]) continue;
      // only count air that is inside (below this column's ceiling)
      let roofed = false;
      for (let yy = y + 1; yy < H; yy++) if (vox[x + W * (z + L * yy)]) { roofed = true; break; }
      if (!roofed) continue;
      n++; if (light[i] >= 8) ok++;
    }
    if (n) byHeight.push([y, Math.round(1000 * ok / n) / 10]);
  }
  return { total, dark, min: total ? min : 0, mean: total ? sum / total : 0, per, darkCells, byHeight };
}
