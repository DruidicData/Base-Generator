// Looks over a finished build for things that are probably not meant: look(S, r) returns a list of { kind, what, at, floor }.
// kind is the sort of fault, what tells them apart within it (a label, not a place), at a place to look.
import { problems } from '../../docs/js/check.js';
import { solidAt } from '../../docs/js/shapes.js';
import { STYLES, usable, symAxes } from '../../docs/js/layout.js';

const OUT = 0, FLOOR = 1, WALL = 2, DOOR = 3, COURT = 4;
const LOOSE = /sapling|tall grass|\bvines?\b|\bflower\b|lily pad|\bcrops?\b|wheat|carpet|torch/i;
const NOTE = /room for|had no space|left out|needs floor|needs open ground|^With |too (small|short) for|does not fit|no stair tower fits|No building had|rooms? (is|are) still an even/i;    // the planner saying that something asked for has no place
const FREE = /monument|centrepiece|water|flower|vine|plant|window box|seedling|crop|chain|leaves/i;           // cut on purpose with parts in the air
const FITTED = /furniture|desk|chair|bench|bed|sofa|rack|centrepiece|monument|plant|flower|seedling|tank|lantern|banner|chain|sign|directory|bonsai|crop|tree|leaves|log|wood|statue|pot|screen|emblem|altar|tunnel|sarcoph|serdab|stair|ladder|spiral|step/i;
const PLACED = /stair|ladder|rail|lit edges|spiral|step|street lamp|light pole|name|niche|vent|hatch/i;      // what stands in one place on a mirrored base too: stairs up, signs
const name = p => (p.label || p.id || '?').replace(/^.*?( with an? )/, 'block$1').replace(/\s*[—-]+ (variant|meta).*$/, '').replace(/Glowing /, '');

export function look(S, r) {
  const m = r.model, { W, L, H, vox, pal } = m, lays = r.plan.lays, out = [], seen = new Map();
  const flag = (kind, what, at, floor) => { const k = `${kind}|${what}`; if (seen.has(k)) { seen.get(k).n++; return; } const f = { kind, what, at, floor, n: 1 }; seen.set(k, f); out.push(f); };
  const at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L ? null : pal[vox[x + W * (z + L * y)]] || null;

  // how much of a block is there, looked at on a grid of 8 × 8 × 8: the filled cells
  const G = 8, cache = new Map();
  const info = p => {
    let q = cache.get(p); if (q) return q;
    const g = new Uint8Array(G * G * G);
    if (p.detail) {
      for (const { box: b } of p.detail) for (let y = Math.floor(b[1] / 2); y < Math.ceil(b[4] / 2); y++) for (let z = Math.floor(b[2] / 2); z < Math.ceil(b[5] / 2); z++) for (let x = Math.floor(b[0] / 2); x < Math.ceil(b[3] / 2); x++) if (x >= 0 && y >= 0 && z >= 0 && x < G && y < G && z < G) g[x + G * (z + G * y)] = 1;
    } else for (let y = 0; y < G; y++) for (let z = 0; z < G; z++) for (let x = 0; x < G; x++) g[x + G * (z + G * y)] = p.shape == null || solidAt(p, (x + 0.5) / G - 0.5, (y + 0.5) / G - 0.5, (z + 0.5) / G - 0.5) ? 1 : 0;
    const loose = LOOSE.test(p.label || '') && !/carpet block/i.test(p.label) && !p.detail;
    q = { g, loose };
    // the parts of a cut block that don't touch each other: which sides of the block each reaches
    if (p.detail && !FREE.test(p.label || '')) {
      const part = new Int16Array(G * G * G).fill(-1); q.parts = [];
      for (let i = 0; i < g.length; i++) if (g[i] && part[i] < 0) {
        const k = q.parts.length, st = [i], sides = new Set(); part[i] = k; let n = 0;
        while (st.length) { const j = st.pop(), x = j % G, z = ((j / G) | 0) % G, y = (j / G / G) | 0; n++;
          for (const [dx, dy, dz, s] of [[1, 0, 0, 0], [-1, 0, 0, 1], [0, 1, 0, 2], [0, -1, 0, 3], [0, 0, 1, 4], [0, 0, -1, 5]]) { const X = x + dx, Y = y + dy, Z = z + dz; if (X < 0 || Y < 0 || Z < 0 || X >= G || Y >= G || Z >= G) { sides.add(s); continue; } const t = X + G * (Z + G * Y); if (g[t] && part[t] < 0) { part[t] = k; st.push(t); } } }
        q.parts.push({ sides: [...sides], n });
      }
    }
    cache.set(p, q); return q;
  };
  // room to stand: the middle of the block is free
  const clear = p => { if (!p) return true; const q = info(p); if (q.loose || /door/i.test(p.label || '') && p.detail) return true; let n = 0; for (let y = 1; y < G; y++) for (let z = 2; z < 6; z++) for (let x = 2; x < 6; x++) n += q.g[x + G * (z + G * y)]; return n < 12; };

  // ---- what the planner says itself
  for (const w of problems(lays, m, r.stats, [0, 64, 0], { symmetric: S.symmetric, mirror: S.mirror })) if (!/tiles, which/.test(w)) flag(NOTE.test(w) ? 'Note' : 'The planner\'s own check', w.replace(/\d+/g, '#').replace(/: [A-Z][\w' -]*(, [A-Z][\w' -]*)* (cannot|is too)/, ': a room $2').slice(0, 130), null, null);

  // ---- the plan
  const levels = lays.map((l, k) => ({ l, k, y: m.storeys[k]?.y, h: m.storeys[k]?.h, off: 0 })).filter(q => q.y != null && q.l.W === W && q.l.L === L);
  for (const { l, k, y: Y } of levels) {
    const T = (x, z) => x < 0 || z < 0 || x >= W || z >= L ? OUT : l.type[x + z * W], space = (x, z) => T(x, z) === FLOOR ? l.spaces[l.sid[x + z * W]] : null;
    const doors = new Map();
    // doorways: narrower than set, or with something standing in them
    const want = Math.min(S.door, S.corridor, 3);
    for (const [dx, dz] of [[1, 0], [0, 1]]) for (let c = 0; c < (dx ? L : W); c++) {
      let run = [];
      for (let u = 0; u <= (dx ? W : L); u++) {
        const x = dx ? u : c, z = dx ? c : u, d = T(x, z) === DOOR && T(x + dz, z + dx) !== WALL && T(x - dz, z - dx) !== WALL && !(T(x + dz, z + dx) === DOOR && T(x - dz, z - dx) === DOOR);
        if (d) { run.push([x, z]); continue; }
        if (!run.length) continue;
        const [x0, z0] = run[0], ends = T(x0 - dx, z0 - dz) === WALL && T(x, z) === WALL, a = space(x0 + dz, z0 + dx), b = space(x0 - dz, z0 - dx);
        const way = a && b || !k && (a || b);      // (upstairs a doorway to the outside is walled up)
        for (const s of [a, b]) if (s) doors.set(s.id, (doors.get(s.id) || 0) + 1);
        const garden = [T(x0 + dz, z0 + dx), T(x0 - dz, z0 - dx)].includes(COURT);
        if (ends && run.length < want && !garden && way && !STYLES[S.style]?.castle && !STYLES[S.style]?.tomb && !STYLES[S.style]?.pyramid) flag('Narrow doorway', `${run.length} wide where the settings ask for ${want}${k ? ', upstairs' : ''}`, [x0, Y, z0], k);
        const open = run.filter(([px, pz]) => clear(at(px, Y + 1, pz)) && clear(at(px, Y + 2, pz)));
        // a doorway upstairs with nothing to step onto outside
        if (k && !way && (a || b) && !(STYLES[S.style]?.tomb && k === lays.length - 1)) for (const [px, pz] of open) {
          const v = a ? -1 : 1, ox = px + v * dz, oz = pz + v * dx;
          if (T(ox, oz) === OUT && [Y + 1, Y, Y - 1].every(y => clear(at(ox, y, oz)))) { flag('Doorway onto a drop', (a || b).name.replace(/\d+/g, '#'), [px, Y, pz], k); break; }
        }
        if (way && !open.length) { const [px, pz] = run[run.length >> 1], q = [at(px, Y + 1, pz), at(px, Y + 2, pz)].find(p => !clear(p)); flag('Blocked doorway', name(q), [px, Y + 1, pz], k); }
        run = [];
      }
    }
    // rooms and corridors with no way in, corridors that lead nowhere, and rooms of an odd size
    for (const s of l.spaces) if (s.area > 0 && s.box && !s.street && !s.outside && !s.moat) {
      const w = s.box.x1 - s.box.x0 + 1, d = s.box.z1 - s.box.z0 + 1;
      if (s.kind === 'corridor' && !s.spoke && (doors.get(s.id) || 0) === 1 && s.area > 24 && !/gallery|yard|ward|court|passage|dead/i.test(s.name)) { let joins = 0; for (let i = 0; i < W * L; i++) if (l.sid[i] === s.id && l.type[i] === FLOOR) for (const j of [i + 1, i - 1, i + W, i - W]) if (l.type[j] === FLOOR && l.sid[j] !== s.id) joins++; if (!joins) flag('Corridor that leads nowhere', s.name.replace(/\d+/g, '#'), [s.box.x0, Y, s.box.z0], k); }
      if (s.kind !== 'corridor' && usable(l, s) && Math.max(w, d) > 7 * Math.min(w, d)) flag('Very long, thin room', s.name.replace(/\d+/g, '#'), [s.box.x0, Y, s.box.z0], k);
    }
    // a building's front door with a tunnel's or another building's wall across it, or in a yard with no way out
    if (!k && STYLES[S.style]?.district && !STYLES[S.style].necropolis && !STYLES[S.style].castle) {
      const air = new Uint8Array(W * L), st = [], D = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }, go = (x, z) => { if (T(x, z) === OUT && !air[x + W * z]) { air[x + W * z] = 1; st.push([x, z]); } };
      for (let x = 0; x < W; x++) { go(x, 0); go(x, L - 1); } for (let z = 0; z < L; z++) { go(0, z); go(W - 1, z); }
      while (st.length) { const [x, z] = st.pop(); for (const [a, b] of Object.values(D)) if (x + a >= 0 && z + b >= 0 && x + a < W && z + b < L) go(x + a, z + b); }
      for (const e of l.entrances) { const [a, b] = D[e.side]; if (!e.cells.some(([x, z]) => x + a < 0 || z + b < 0 || x + a >= W || z + b >= L || air[x + a + W * (z + b)])) flag('Front door with no way out', STYLES[S.style].label || S.style, [e.cells[0][0], Y, e.cells[0][1]], k); }
    }
    // two corridors side by side with one wall between them (the gallery round an atrium's well may pass one)
    const well2 = (x, z, dx, dz, a, b) => { for (const [s, d] of [[a, -1], [b, 1]]) if (/gallery/i.test(s.name)) for (let t = 1; t < 14; t++) { const v = T(x + d * t * dx, z + d * t * dz); if (v === 5) return true; if (v !== FLOOR) break; } return false; };
    { const pairs = new Map(); for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) if (T(x, z) === WALL) for (const [dx, dz] of [[1, 0], [0, 1]]) { const a = space(x - dx, z - dz), b = space(x + dx, z + dz); if (a && b && a !== b && a.kind === 'corridor' && b.kind === 'corridor' && !a.street && !b.street && !well2(x, z, dx, dz, a, b)) { const q = [a.id, b.id].sort().join(); const e = pairs.get(q) || { n: 0, at: [x, Y, z], names: a.name + b.name }; e.n++; pairs.set(q, e); } } for (const e of pairs.values()) if (e.n >= 10) flag('Two corridors side by side', `on ${S.style}`, e.at, k); }
    // a slot of open ground 1 wide between two walls
    if (!k && !STYLES[S.style]?.tomb) { let best = 0, where = null; for (const [dx, dz] of [[1, 0], [0, 1]]) for (let c = 1; c < (dx ? L : W) - 1; c++) { let n = 0; for (let u = 1; u < (dx ? W : L); u++) { const x = dx ? u : c, z = dx ? c : u; if ((T(x, z) === OUT || T(x, z) === COURT) && T(x + dz, z + dx) === WALL && T(x - dz, z - dx) === WALL) { n++; if (n > best) { best = n; where = [x, Y, z]; } } else n = 0; } } if (best >= 5) flag('Gap 1 wide between two walls', `on ${S.style}`, where, k); }

    // ---- the floor of each room: is it there, is it clear, can it all be walked
    const free = new Uint8Array(W * L);
    for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const t = T(x, z); if (t !== FLOOR && t !== DOOR) continue; const s = space(x, z), a = at(x, Y + 1, z), b = at(x, Y + 2, z);
      if (clear(a) && clear(b)) free[x + W * z] = 1;
      if (t !== FLOOR || !s || s.street || s.outside) continue;
      const under = at(x, Y, z);
      if (!under) { let way = false; for (let dz = -3; dz <= 3 && !way; dz++) for (let dx = -3; dx <= 3 && !way; dx++) for (let y = Y + 1; y > Y - 9 && !way; y--) way = /stair|ladder|step|rail|slab|bars|fence|lit edges/i.test(at(x + dx, y, z + dz)?.label || ''); if (!way) flag('Hole in the floor', s.kind, [x, Y, z], k); }
      // (a railing round a well, and a tomb's steps, belong there)
      let well = false; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) well ||= T(x + dx, z + dz) === 5;
      if (s.kind === 'corridor' && !well && !STYLES[S.style]?.tomb) for (const p of [a, b]) if (p && !clear(p) && !FITTED.test(p.label || '')) flag('Something standing in a corridor', /rail|bars|fence|wall$/i.test(p.label || '') ? 'a railing' : /lit edges/i.test(p.label || '') ? 'stairs' : p.detail ? name(p) : 'a solid block', [x, Y + 1, z], k);
    }
    { const comp = new Int32Array(W * L).fill(-1), size = [], first = []; for (let i = 0; i < W * L; i++) if (free[i] && comp[i] < 0) { const c = size.length, st = [i]; comp[i] = c; let n = 0; while (st.length) { const j = st.pop(); n++; for (const q of [j + 1, j - 1, j + W, j - W]) if (free[q] && comp[q] < 0) { comp[q] = c; st.push(q); } } size.push(n); first.push(i); }
      // (a part of a room cut off from that room's own largest part)
      const most = new Map(); for (let i = 0; i < W * L; i++) if (free[i] && l.type[i] === FLOOR) { const q = `${l.sid[i]}|${comp[i]}`; most.set(q, (most.get(q) || 0) + 1); }
      const by = new Map(); for (const [q, n] of most) { const [s, c] = q.split('|').map(Number); if (!by.has(s)) by.set(s, []); by.get(s).push({ c, n }); }
      for (const [id, list] of by) { list.sort((a, b) => b.n - a.n); for (const e of list.slice(1)) if (e.n >= 6) { const i = first[e.c]; let q = null; for (let z = Math.max(0, ((i / W) | 0) - 3); z < Math.min(L, ((i / W) | 0) + 9); z++) for (let x = Math.max(0, i % W - 3); x < Math.min(W, i % W + 9); x++) if (l.sid[x + W * z] === id && l.type[x + W * z] === FLOOR && !free[x + W * z]) q ??= at(x, Y + 1, z) || at(x, Y + 2, z); flag('Part of a room walled off', `${l.spaces[id].kind}, by ${!q ? 'nothing seen' : /ladder/i.test(q.label) ? 'a ladder' : /rail|bars|fence|wall$/i.test(q.label) ? 'a railing' : /stair|slope|lit edges/i.test(q.label) ? 'stairs' : FITTED.test(q.label) ? 'furniture' : 'a wall'}`, [i % W, Y + 1, (i / W) | 0], k); } } }
  }

  // ---- open to the outside: air that runs from the open sky into a room, with every doorway shut. On a grid of 4 × 4 × 4 to a
  // block, so a thin curved pane counts as closed
  if (!STYLES[S.style]?.castle && !STYLES[S.style]?.tomb) {
    const N = W * L, w = W * 4, l4 = L * 4, h4 = H * 4, n = w * l4, seen4 = new Uint8Array(n * h4), step = [0, 1, -1, w, -w, n, -n], plug = new Uint8Array(N * H), fine = new Map();
    for (const { l, y, h } of levels) for (let i = 0; i < N; i++) if (l.type[i] === DOOR) for (let q = y + 1; q < Math.min(H, y + (h || 6)); q++) plug[i + N * q] = 1;
    // (the mouth of a tunnel is wider than its doorway)
    for (const { l, y, h } of levels) for (let i = W + 1; i < N - W - 1; i++) if (l.type[i] === WALL && [1, -1, W, -W].some(d => l.type[i + d] === DOOR)) for (let q = y + 1; q < Math.min(H, y + (h || 6)); q++) if (pal[vox[i + N * q]]?.label === 'Tunnel') plug[i + N * q] = 1;
    const cells = v => { let q = fine.get(v); if (!q) { const { g, loose } = info(pal[v]); q = new Uint8Array(64); const p = pal[v]; if (!loose && p.shape != null) { const e = [-0.499, -0.25, 0, 0.25, 0.499]; for (let i = 0; i < 64; i++) q[i] = e.some(a => e.some(b => e.some(c => solidAt(p, ((i & 3) + 0.5 + a) / 4 - 0.5, ((i >> 4) + 0.5 + b) / 4 - 0.5, (((i >> 2) & 3) + 0.5 + c) / 4 - 0.5)))) ? 1 : 0; }      // (whatever a slope touches: its thin end closes the way too)
      else if (!loose) for (let i = 0; i < 512; i++) if (g[i]) q[((i % 8) >> 1) + 4 * (((i >> 3) % 8 >> 1) + 4 * (i >> 7))] = 1; fine.set(v, q); } return q; };
    // (8 marks what is filled; 1 to 6 the way the air came; 7 where it started)
    for (let y = 0; y < H; y++) for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) {
      const i = x + W * z + N * y, v = vox[i], shutIn = plug[i] || y <= (m.floorY || 0) && !v; if (!v && !shutIn) continue; const q = shutIn ? null : cells(v), o = 4 * x + w * 4 * z + n * 4 * y;
      for (let c = 0; c < 64; c++) if (!q || q[c]) seen4[o + (c & 3) + w * ((c >> 2) & 3) + n * (c >> 4)] = 8;
    }
    // (one round of the air's spread at a time: on a large plot all of it is too long for one list)
    let st = []; for (let i = 0; i < n; i++) { const j = i + n * (h4 - 1); if (!seen4[j]) { seen4[j] = 7; st.push(j); } }
    for (let y = 0; y < h4; y++) for (let z = 0; z < l4; z++) for (let x = 0; x < w; x += z === 0 || z === l4 - 1 ? 1 : w - 1) { const j = x + w * z + n * y; if (!seen4[j]) { seen4[j] = 7; st.push(j); } }
    for (let next = []; st.length; st = next, next = []) for (const j of st) { const x = j % w, z = ((j / w) | 0) % l4, y = (j / n) | 0;
      for (let d = 1; d < 7; d++) { if (d === 1 ? x === w - 1 : d === 2 ? !x : d === 3 ? z === l4 - 1 : d === 4 ? !z : d === 5 ? y === h4 - 1 : !y) continue; const t = j + step[d]; if (!seen4[t]) { seen4[t] = d; next.push(t); } } }
    const high = new Int16Array(N).fill(-1); for (let i = 0; i < N; i++) for (let y = H - 1; y >= 0; y--) if (vox[i + N * y]) { high[i] = y; break; }
    for (const { l, k, y: Y } of levels) for (const s of l.spaces) {
      if (!s.box || !s.area || s.street || s.outside || s.kind === 'yard') continue; let hit = -1;
      for (let z = s.box.z0; z <= s.box.z1 && hit < 0; z++) for (let x = s.box.x0; x <= s.box.x1 && hit < 0; x++) { const i = x + W * z; if (l.sid[i] !== s.id || l.type[i] !== FLOOR) continue; const j = 4 * x + 1 + w * (4 * z + 1) + n * (4 * Y + 6); if (seen4[j] && seen4[j] < 8) hit = j; }
      if (hit < 0 || S.pyramidGallery) continue;      // (a Grand Gallery has an opening of its own in the south wall)
      // back along the way in, to where it is out of the building
      let j = hit, out4 = false, i = 0, y = 0; for (let g = 0; g < 4e7 && !out4; g++) { const d = seen4[j]; y = (j / n) >> 2; i = ((j % w) >> 2) + W * ((((j / w) | 0) % l4) >> 2); out4 = y > high[i] || l.type[i] === OUT || l.type[i] === COURT || d === 7; if (!out4) j -= step[d]; }
      if (/ladder/i.test([0, 1, 2].map(q => pal[vox[i + N * Math.max(0, y - q)]]?.label).join())) continue;      // (a hatch to the roof)
      const up = levels[k + 1]; if (up && y > up.y && up.l.type[i] === FLOOR) continue;      // (by way of the floor above, which is listed itself)
      flag('Room open to the outside', `${s.kind === 'corridor' ? s.bridge ? 'hallway' : 'corridor' : s.kind}${k ? ' upstairs' : ''}, ${l.type[i] === OUT || l.type[i] === COURT ? y - Y <= 3 ? 'low in the wall' : 'high in the wall' : 'through the roof'}`, [i % W, y, (i / W) | 0], k);
    }
  }

  // ---- blocks joined to nothing, and parts of cut blocks that touch nothing
  {
    const comp = new Uint8Array(W * L * H), st = [], N = W * L, near = (j, f) => { const y = (j / N) | 0, z = ((j % N) / W) | 0, x = j % W; for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, Z = z + dz; if (X >= 0 && Y >= 0 && Z >= 0 && X < W && Y < H && Z < L) f(X + W * (Z + L * Y)); } };
    const fill = i => { st.push(i); comp[i] = 1; const cells = []; while (st.length) { const j = st.pop(); cells.push(j); near(j, t => { if (vox[t] && !comp[t]) { comp[t] = 1; st.push(t); } }); } return cells; };
    for (let j = 0; j < N * Math.min(H, (m.floorY || 0) + 2); j++) if (vox[j] && !comp[j]) fill(j);      // (what stands on the ground, which is as high as the ground floor)
    for (let j = 0; j < vox.length; j++) if (vox[j] && !comp[j]) { const cells = fill(j); if (S.grandFeature === 'star' && (m.giga ? ((j / N) | 0) > m.giga.y : lays[0].factory) && ((j / N) | 0) > (m.giga ? 0 : lays[0].factory.low && lays.length > 1 ? m.storeys[0].y + S.storeyH : m.storeys[m.storeys.length - 1].y + S.hubH) + 4) continue;      /* (a captive star's shell and ring hang round its core) */ const ls = cells.map(c => name(pal[vox[c]])); if (!ls.every(q => FREE.test(q))) flag('Floating in the air', [...new Set(ls)].slice(0, 2).join(' and '), [j % W, (j / N) | 0, ((j % N) / W) | 0], null); }
    const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (let j = 0; j < vox.length; j++) { const p = pal[vox[j]]; if (!p?.detail || p.label === 'Arc' || p.label === 'Captive star') continue; /* (lightning may pass from block to block by a corner) */ const q = info(p); if (!q.parts || q.parts.length < 1) continue; const y = (j / N) | 0, z = ((j % N) / W) | 0, x = j % W;
      for (const e of q.parts) if (!e.sides.some(s => at(x + D[s][0], y + D[s][1], z + D[s][2])) && !(y === (m.floorY || 0) + 1 && e.sides.includes(3))) { flag('A piece touching nothing', name(p), [x, y, z], null); break; } }
  }
  // two different blocks cut into the same space: they flicker in the game
  for (const p of pal) if (p?.detail && !p.detail.some(d => d.foot)) {
    const l = p.detail; let hit = false;
    for (let i = 0; i < l.length && !hit; i++) for (let j = i + 1; j < l.length && !hit; j++) { const a = l[i].box, b = l[j].box; hit = a[0] < b[3] && b[0] < a[3] && a[1] < b[4] && b[1] < a[4] && a[2] < b[5] && b[2] < a[5]; }
    if (hit) flag('Two pieces in the same space', name(p), null, null);
  }
  // a base set to mirror: what is built on one side stands on the other too. Not counted: colours, furniture, sculptures and
  // their courts, stairs with everything round them (they stand in one place), a tomb front to back, and lone slopes under a ceiling
  if (S.symmetric || S.mirror) {
    const up = [], N = W * L, free = p => p && [FREE, FITTED, PLACED, LOOSE, /roots|hedge|basket/i].some(q => q.test(p.label || ''));
    for (let j = 0; j < vox.length; j++) if (/\bstairs?\b|ladder|spiral|lit edges|railing|bars|monument/i.test(pal[vox[j]]?.label || '')) up.push(j);
    const byWay = new Uint8Array(W * L * H); for (const j of up) { const y = (j / N) | 0, z = ((j % N) / W) | 0, x = j % W; for (let b = Math.max(0, y - 1); b <= Math.min(H - 1, y + 1); b++) for (let c = Math.max(0, z - 2); c <= Math.min(L - 1, z + 2); c++) for (let e = Math.max(0, x - 2); e <= Math.min(W - 1, x + 2); e++) byWay[e + W * c + N * b] = 1; }
    for (const ax of symAxes(S) || []) {
      const side = ax === 'x' ? 'left to right' : 'front to back', twin = j => { const y = (j / N) | 0, z = ((j % N) / W) | 0, x = j % W; return (ax === 'x' ? W - 1 - x + W * z : x + W * (L - 1 - z)) + N * y; };
      if (ax === 'z' && (STYLES[S.style]?.tomb || S.style === 'necropolis')) continue;
      const wall = lays[0].wall, edge = j => { const z = ((j % N) / W) | 0, x = j % W; return wall && (x < 2 || z < 2 || x > W - 3 || z > L - 3) || (m.monuments || []).some(q => x >= q.x - 6 && z >= q.z - 6 && x < q.x + q.n + 6 && z < q.z + q.n + 6); };      // (the one gate of a wall round the plot, and a monument's court or hall)
      lays.forEach((l, k) => { for (let i = 0; i < N; i++) if (l.type[i] !== l.type[twin(i)]) flag('Not mirrored', `the plan, ${side}`, [i % W, m.storeys[k].y, (i / W) | 0], k); });
      // the blocks with no twin, in clusters: one that touches a stair or a sculpture belongs to it
      const odd = new Uint8Array(W * L * H); for (let j = N * (m.floorY || 0); j < vox.length; j++) if (vox[j] && !vox[twin(j)] && !free(pal[vox[j]])) odd[j] = 1;
      for (let j = 0; j < odd.length; j++) if (odd[j]) {
        const st = [j], cells = []; odd[j] = 0;
        while (st.length) { const t = st.pop(), y = (t / N) | 0, z = ((t % N) / W) | 0, x = t % W; cells.push(t); for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (let e = -1; e < 2; e++) { const X = x + e, Y = y + b, Z = z + c, q = X + W * Z + N * Y; if (X >= 0 && Y >= 0 && Z >= 0 && X < W && Y < H && Z < L && odd[q]) { odd[q] = 0; st.push(q); } } }
        if (cells.some(t => byWay[t] || byWay[twin(t)] || edge(t) || edge(twin(t)))) continue;
        if (cells.every(t => [1, -1].some(e => vox[twin(t) + e * (ax === 'x' ? 1 : W)]))) continue;      // (one block on the middle of an even width)
        const p = cells.map(t => pal[vox[t]]).find(q => q.shape == null); if (!p) continue;
        flag('Not mirrored', `${p.detail ? name(p) : 'blocks'}, ${side}`, [j % W, (j / N) | 0, ((j % N) / W) | 0], null);
      }
    }
  }
  // windows with a wall right behind them
  for (const { l, k, y: Y } of levels) for (let z = 1; z < L - 1; z++) for (let x = 1; x < W - 1; x++) if (l.type[x + W * z] === WALL) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (l.type[x + dx + W * (z + dz)] !== FLOOR || l.type[x - dx + W * (z - dz)] !== OUT) continue;
    for (let y = Y + 1; y < Y + Math.min(6, m.storeys[k].h || 6); y++) { const p = at(x, y, z), q = at(x + dx, y, z + dz); if (p && /glass|window(?! (head )?line)/i.test(p.label || '') && q && !clear(q) && !q.detail && q.shape == null && !/glass/i.test(q.label || '')) flag('Window with a block behind it', /stair|slab|lit edges|bars|fence/i.test(q.label) ? 'stairs' : 'a solid block', [x, y, z], k); }
  }
  return out;
}
