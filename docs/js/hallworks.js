// The large things in and over a factory's machine hall (factory.js): the travelling crane under its roof, and the grand features: a captive star
// held over the hall by four claws, or an accelerator's three rings standing round the building. In the hall's own frame, as halls.js has it: u along
// it, v across it, y up from the layer of its flat roof (0). None of it stands over a machine pad.
import { hallLook, hallRoofOf } from './halls.js';

const { abs, ceil, floor, hypot, max, min, round, sqrt, PI, cos, sin, atan2 } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
export const FEATURES = ['star', 'rings'];
// how far a walkway's or the crane's cells (u - r to u + r) are from every machine pad
const offPads = (FC, u, r) => FC.pads.every(([p]) => p + FC.pad - 1 < u - r || p > u + r);

// ---------------------------------------------------------------- the crane
// Where the bridges stand: [u, ...], between two machines, clear of the walkways across, of the ends and of `clear` ([u, r]: the collector under a star)
export function cranesAt(FC, n, clear = null) {
  const L1 = FC.len - 1, all = [];
  for (let u = 2; u <= L1 - 2; u++) if (offPads(FC, u, 1) && FC.walks.every(w => abs(w - u) > 4) && !(clear && abs(clear[0] - u) < clear[1] + 3)) all.push(u);
  const near = (t, ok = () => true) => all.filter(ok).sort((a, b) => abs(a - t) - abs(b - t) || a - b)[0];
  if (FC.both) {
    if (n === 1 && all.includes(L1 / 2)) return [L1 / 2];
    const u = near(L1 * 0.28, q => q < L1 / 2 - 2 && all.includes(L1 - q)); return u == null ? [] : [u, L1 - u];
  }
  const a = near(L1 * (n > 1 ? 0.25 : 0.66)); if (a == null || n < 2) return a == null ? [] : [a];
  const b = near(L1 * 0.75, q => abs(q - a) > 5); return b == null ? [a] : [a, b].sort((x, y) => x - y);
}
// The layers it takes: beam: its bridge, right under the girders or the trusses; rail: what it runs on; null where the top floor of the hall is too
// low. floorY: the highest floor in the hall (a gallery's, or the hall's own)
export function craneLevels(hung, floorY, single) { const beam = -2 - hung, rail = beam - 1; return rail - floorY < (single ? 5 : 3) ? null : { beam, rail, bracket: rail - 1 - floorY >= 3 }; }
export function layCrane(b, FC, us, { beam, rail, bracket }, ground, floorY) {
  const v0 = FC.gw, v1 = FC.wide - 1 - FC.gw, mid = (FC.wide - 1) / 2, out = [];
  for (let u = 0; u < FC.len; u++) for (const v of [v0, v1]) b.put(u, v, rail, 'frame');
  if (bracket) for (const u of FC.frames) for (const v of [v0, v1]) b.put(u, v, rail - 1, 'frame');
  for (const u of us) {
    for (let v = v0; v <= v1; v++) for (const d of [-1, 1]) b.put(u + d, v, beam, b.lamps && floor(abs(v - mid)) % 5 === 2 ? 'light' : 'accent');
    for (const v of [v0, v1]) for (let d = -2; d <= 2; d++) b.put(u + d, v, beam, 'frame');
    // (over the gallery at an end of the hall everything stays above head height)
    const foot = u + 1 > FC.len - 1 - FC.gw || u - 1 < FC.gw ? max(ground, floorY - 1) : ground;
    // the trolley, over the walk or to one side of the middle, and its hook
    const at = FC.mirrored ? [floor(mid), ceil(mid)] : [clamp(round(mid - (v1 - v0) * 0.22), v0 + 4, v1 - 2)];
    for (let v = at[0] - 1; v <= at[at.length - 1] + 1; v++) b.put(u, v, beam, 'base');
    const deep = clamp(round((beam - ground) * 0.4), 2, 12), low = max(beam - deep, foot + 5);
    for (const v of at) if (low < beam) { for (let y = beam - 1; y > low; y--) b.put(u, v, y, 'rail'); b.put(u, v, low, 'frame'); out.push({ kind: 'cranehook', u, v, y: low, h: beam - low, wide: at.length }); }
    // the driver's cab, under one end of it
    if (v1 - v0 < 8 || beam - 2 < foot + 5) continue;
    for (const s of FC.mirrored ? [0, 1] : [0]) {
      const c = [0, 1].map(i => s ? v1 - 1 - i : v0 + 1 + i);
      for (let d = -1; d <= 1; d++) for (const v of c) { b.put(u + d, v, beam - 1, 'glass'); b.put(u + d, v, beam - 2, 'accent'); }
      out.push({ kind: 'cranecab', u, v: c[0], y: beam - 2, dv: s ? -1 : 1 });
    }
  }
  return out;
}

// ---------------------------------------------------------------- the captive star
// Its measures: k: its size; cy: the height of the core over the flat roof; foot: how far from the middle of the hall the claws stand, along and
// across; u: where its beam comes down; r: how wide the collector under the roof can be without standing over a pad (0: none)
export function starOf(FC, rise, chimneys) {
  const mid = (FC.wide - 1) / 2, half = FC.wide / 2 + 1 + FC.d, L1 = FC.len - 1, uc = FC.both ? L1 / 2 : round(L1 / 2);
  const free = u => { if (FC.shut) return 0; let r = 0; for (let q = 1; q <= 4; q++) { if (q > mid - FC.gw - 2 || FC.pads.some(([p, w]) => { for (let a = p; a < p + FC.pad; a++) for (let c = w; c < w + FC.pad; c++) if (hypot(a - u, c - mid) <= q + 0.4) return true; return false; })) break; r = q; } return r; };
  let u = uc, r = free(uc);
  if (!FC.both) { let best = -99; for (let q = -FC.c - 1; q <= FC.c + 1; q++) if (uc + q > FC.a && uc + q < L1 - FC.a) { const f = free(uc + q), rank = f * 3 - abs(q) * 0.5 - (FC.frames.includes(uc + q) ? 1 : 0); if (rank > best + 1e-9) { best = rank; u = uc + q; r = f; } } }
  const across = FC.wide / 2 + 1 + FC.d / 2, k = clamp(across / 21, 0.55, 1.7), [e0, e1] = FC.ends, room = min(u - e0, e1 - u) - 3;
  const base = round(min(across, room)), hits = q => !chimneys ? 0 : chimneys.at.filter(([x]) => min(abs(x - u - q), abs(x - u + q)) < chimneys.D / 2 + 2 + 2.6 * k).length;
  let along = base; for (let d = 0, best = 99; d < base * 0.5; d++) for (const q of [base + d, base - d]) if (q <= room && q > 6 && hits(q) < best) { best = hits(q); along = q; }
  const cy = round(max(30 * k, rise + 7 + 13 * k));
  return { u, r, k, cy, foot: [along, across], half, top: cy + ceil(15 * k) + 3 };
}
// (base: over a court there is no roof for its beam to go through: the layer it comes down to, or null where something stands in the way)
export function layStar(b, FC, st, { rise, floorY, single, hung, base }) {
  const { u: U, r, k, cy, foot, half } = st, mid = (FC.wide - 1) / 2, vs = R => { const a = []; for (let v = ceil(mid - R); v <= mid + R; v++) a.push(v); return a; };
  // ---- the claws: from the roof beside the hall, out, up and in over the star
  const [fu, fv] = foot, w0 = 2.4 * k, most = max(fv, (half - w0 - 1.5 - 0.25 * fv - 2.4 * k) / 0.5), bow = min(1.5 * fv, most), bu = fu * bow / fv, tip = 8.5 * k;
  const at = t => { const q = 1 - t; return [q * q * fu + 2 * q * t * bu + t * t * tip, q * q * fv + 2 * q * t * bow + t * t * tip, 2 * q * t * cy * 0.82 + t * t * (cy + 12 * k), w0 - 1.6 * k * t]; };
  const n = ceil(cy * 8), cells = (t, f) => { const [a, c, y, w] = at(t); for (const su of [-1, 1]) for (const sv of [-1, 1]) f(U + su * a, mid + sv * c, y, w, su, sv); };
  for (let i = 0; i <= n; i++) {
    const t = i / n, name = t > 0.95 ? 'glow' : abs(t - 0.3) < 0.02 || abs(t - 0.62) < 0.02 ? 'accent' : t < 0.06 ? 'base' : 'wall';
    cells(t, (cu, cv, y, w) => { for (let u = ceil(cu - w); u <= cu + w; u++) for (let v = ceil(cv - w); v <= cv + w; v++) for (let q = max(0, round(y - 1)); q <= round(y + 1); q++) { if (t < 0.06 && b.at(u, v, q)) continue; b.put(u, v, q, name); if (t < 0.03) for (let g = q - 1; g > -12 && !b.at(u, v, g); g--) b.put(u, v, g, 'base'); } });
  }
  // (lamps along the back of each, or it would be dark enough up there for mobs)
  if (b.lamps) for (let i = 0, last = null; i < n * 0.95; i++) { const [a, c, y] = at(i / n); if (i < n * 0.05 || last && hypot(a - last[0], c - last[1], y - last[2]) < 4.5) continue; last = [a, c, y]; cells(i / n, (cu, cv, h) => { const u = round(cu), v = cv < mid ? ceil(cv - 0.5) : floor(cv + 0.5); let q = round(h + 1); while (b.at(u, v, q + 1)) q++; b.put(u, v, q, 'light'); }); }
  // ---- the core, its shell, split into eight, and the ring round it
  const R = ceil(17.5 * k), rc = 8.4 * k, s0 = 10.6 * k, s1 = s0 + max(1.6, 2 * k), o0 = 15.2 * k, o1 = o0 + max(1.5, 2 * k), g = max(1.5, 4 * k), tilt = 0.436;
  for (let y = -R; y <= R; y++) for (let u = -R; u <= R; u++) for (const v of vs(R)) {
    const w = v - mid, d = hypot(u, w, y); let m = null;
    if (d < rc) m = sin(floor(abs(u)) * 1.7 + 1) + sin(floor(abs(w)) * 1.3 + y * 0.9) + sin(y * 1.1 - floor(abs(u)) * 0.8) > 0.9 ? 'light' : 'glow';
    else if (d >= s0 && d < s1 && min(abs(u), abs(w)) >= g && abs(y) >= g * 0.75) m = min(abs(u), abs(w)) < g + 1 || abs(y) < g * 0.75 + 1 ? 'accent' : d < s0 + 1 ? 'base' : 'wall';
    else if (d >= o0 && d < o1 && abs(y * cos(tilt) - (FC.both || FC.mirrored ? 0 : u * sin(tilt))) < max(0.8, 1.1 * k)) m = (atan2(abs(w), abs(u)) * 180 / PI) % 30 < 12 ? 'glow' : 'wall';
    if (m) b.put(U + u, v, cy + y, m);
  }
  // ---- the beam, the collar where it goes through the roof, and the collector under it
  const beam = hypot, inBeam = (u, v) => beam(u, v - mid) < 1.2, R2 = max(3, round(4.5 * k)), floorC = floorY + (single ? 5 : 4), low = r ? max(floorC, -9) : 0;
  if (FC.court) {
    if (base == null) return true;
    for (let u = -R2; u <= R2; u++) for (const v of vs(R2)) { const d = hypot(u, v - mid); for (let q = 0; q < 3; q++) if (d <= R2 + 0.3 - q * 0.8) b.put(U + u, v, base + q, inBeam(u, v) ? 'glow' : q === 1 ? 'accent' : b.lamps && !q && d > R2 - 1 && (u === 0 || abs(v - mid) < 1) ? 'light' : 'base'); }
    for (let y = base + 3; y <= cy - ceil(rc) + 1; y++) for (let u = -1; u <= 1; u++) for (const v of vs(1)) if (inBeam(u, v)) b.put(U + u, v, y, 'glow');
    return true;
  }
  for (let u = -R2; u <= R2; u++) for (const v of vs(R2)) { const d = hypot(u, v - mid); if (d <= R2 + 0.3) for (let y = 0; y <= rise + 3; y++) if (y >= rise + 1 - (d > R2 - 1 ? 1 : 0) || y === 0 && !rise) { const q = y - rise; if (q > 0 && d > R2 + 0.3 - q * 0.6) continue; b.put(U + u, v, y, y === 0 ? 'roof' : q === 2 ? 'accent' : b.lamps && q === 1 && d > R2 - 1 && (u === 0 || abs(v - mid) < 1) ? 'light' : 'base'); } }
  const top = cy - ceil(rc) + 1, bot = r && -2 - low >= 1 ? low + 1 : FC.shut ? 0 : -1;
  for (let y = bot; y <= top; y++) for (let u = -1; u <= 1; u++) for (const v of vs(1)) if (inBeam(u, v)) b.put(U + u, v, y, 'glow');
  if (bot < -1 || r && low < -1) {
    // a funnel, open at the top, with a glowing foot
    const rim = min(-2 - hung, low + 5), H = max(1, rim - low);
    for (let y = low; y <= rim; y++) { const o = max(1.2, (r + 0.4) * (0.45 + 0.55 * (y - low) / H)); for (let u = -r; u <= r; u++) for (const v of vs(r)) { const d = hypot(u, v - mid); if (d > o || y > low && inBeam(u, v)) continue; if (d > o - 1 || y === low) b.put(U + u, v, y, y === low ? 'glow' : y === rim ? 'wall' : y === rim - 1 ? 'accent' : 'base'); } }
    for (const s of [-1, 1]) for (let y = rim + 1; y < -1; y++) for (const v of vs(0.5)) b.put(U + s * r, v, y, 'rail');
  }
  return true;
}

// ---------------------------------------------------------------- the accelerator's rings
// Their measures, before anything is built: A, B: the inside of a ring, across and up; y0: the height of its middle over the ground; th: how thick; w: how
// deep; margin: how much ground they need beside the building. hf: from the ground to the hall's flat roof
const roofHigh = (S, floorToFloor) => (max(1, S.floors | 0) - 1) * floorToFloor + max(S.hubH | 0, S.roomH | 0, S.corrH | 0, 3) + 1;
export function ringsOf(S, FC, floorToFloor) {
  const hf = roofHigh(S, floorToFloor), f0 = FC.halls ? FC.halls[0] : FC, under = FC.low ? (max(1, S.floors | 0) - 1) * floorToFloor : 0, roof = max(0, hallRoofOf(FC.plan === 'stepped' ? 'flat' : hallLook(S, FC.plan).roof, f0).rise - under), hw = FC.wide / 2 + 1 + FC.d + 1, y0 = max(3, round(hf * 0.3)), CAP = 140;
  const pts = [[hw + 1, hf + 3 - y0], [FC.wide / 2, hf + roof + 2 - y0], [hw + 4, y0]];
  // (and room under them for the chimneys, on the roof beside the hall)
  if (hallLook(S).chimneys) pts.push([FC.wide / 2 + 5 + FC.d / 2, hf + max(14, roof + 8) + 5 - y0]);
  let A = max(...pts.map(([a, c]) => hypot(a, c))) + 2, B = A; const th = clamp(round(A * 0.17), 4, 8);
  if (y0 + B + th > CAP) { B = max(CAP - y0 - th, hf + roof + 22 - y0); A = max(...pts.map(([a, c]) => a / sqrt(1 - min(0.95, (c / B) ** 2)))) + 2; }
  return { A, B, y0, th, w: clamp(round(A * 0.08), 2, 4), margin: ceil(A + th + 2 - hw + 1), top: y0 + ceil(B) + th + 2 };
}
export const featureOf = cfg => FEATURES.includes(cfg.grandFeature) ? cfg.grandFeature : 'off';
// where they stand along the hall
export function ringsAt(FC, g) {
  const L1 = FC.len - 1, uc = FC.both ? L1 / 2 : round(L1 / 2), reach = g.w + 1;
  const want = clamp(round(FC.len * 0.36), 2 * reach + 5, 60); let best = null;
  for (let s = 2 * reach + 3; s <= max(want + 8, 2 * reach + 5); s++) for (let q = FC.both ? 0 : -8; q <= (FC.both ? 0 : 8); q++) {
    const us = [uc + q - s, uc + q, uc + q + s]; if (us[0] - reach < FC.ends[0] || us[2] + reach > FC.ends[1]) continue;
    const rank = abs(s - want) + abs(q); if (!best || rank < best.rank) best = { rank, us };
  }
  return best ? best.us : [uc];
}
// ground: the layer of the ground
export function layRings(b, FC, g, us, ground) {
  const { A, B, th } = g, mid = (FC.wide - 1) / 2, cy = ground + g.y0, X = ceil(A + th + 2), free = (u, v, y, name) => { if (y <= ground || !b.at(u, v, y)) b.put(u, v, y, name); };
  // the pipes of light from ring to ring
  for (const a of [28, 60]) {
    const pv = cos(a * PI / 180) * (A + th / 2), py = round(cy + sin(a * PI / 180) * (B + th / 2)), r = th > 5 ? 2.3 : 1.5;
    for (let u = us[0]; u <= us[us.length - 1]; u++) for (let v = ceil(mid - X); v <= mid + X; v++) for (let y = py - 3; y <= py + 3; y++) {
      const d = hypot(abs(v - mid) - round(pv) + (mid % 1 ? 0.5 : 0), y - py); if (d >= r) continue;
      const q = ((u - us[0]) % 7 + 7) % 7; free(u, v, y, d < 0.8 ? 'glow' : FC.both ? q % 7 === 3 ? 'accent' : 'glass' : q === 4 ? 'accent' : q < 2 ? 'base' : 'glass');
    }
  }
  us.forEach((U, i) => {
    const w = us.length < 3 || i === 1 ? g.w : max(1, g.w - 1);
    for (let y = ground; y <= cy + B + th + 2; y++) for (let v = ceil(mid - X); v <= mid + X; v++) {
      const a = abs(v - mid), c = y - cy, inn = hypot(a / A, c / B), out = hypot(a / (A + th), c / (B + th)), angle = atan2(c, a) * 180 / PI + 90;
      const wide = (angle + 4) % 22.5 < (g.w > 3 ? 7 : 8) || y <= ground + 2;       // (a clamp round it)
      const i2 = hypot(a / (A - 1), c / (B - 1)), o2 = hypot(a / (A + th + 1), c / (B + th + 1));
      if (i2 < 1 || o2 > 1) continue;
      const q = th * (inn - 1) / max(1e-6, inn - 1 + 1 - out), rim = out > 1, lip = inn < 1;
      for (let d = -w - 1; d <= w + 1; d++) {
        let m = null;
        if (wide) m = rim && !d && b.lamps && y > ground + 2 ? 'light' : abs(d) === w + 1 ? 'base' : rim || lip ? 'accent' : 'base';
        else if (rim || lip || abs(d) > w) m = null;
        else if (q < 1.2) m = d === 0 || g.w > 3 && w === g.w && abs(d) < 2 ? 'glow' : 'base';
        else if (abs(d) === w && abs(q - th / 2) < 0.6) m = 'glow';
        else m = 'wall';
        if (m) free(U + d, v, y, m);
      }
    }
    // (lamps along the top of it between two clamps)
    if (b.lamps) for (let t = 0; t < 180; t += 90 / max(6, A * PI / 2 / 4)) for (const s of [-1, 1]) {
      const v = s < 0 ? ceil(mid - cos(t * PI / 180) * (A + th - 0.5) - 0.5) : floor(mid + cos(t * PI / 180) * (A + th - 0.5) + 0.5); if (t > 90) continue;
      let y = round(cy + sin(t * PI / 180) * (B + th)) + 2; while (y > ground + 2 && !b.at(U, v, y)) y--;
      if (y > cy) b.put(U, v, y, 'light');
    }
  });
}

// ---------------------------------------------------------------- the crane's hook and cab in LittleTiles (features.js), in sixteenths of a block
// x, z from the middle of the hook, y from the foot of its lowest block
export function hookTile(x, y, z) {
  if (y >= 27) return abs(x) < 1 && abs(abs(z) - 3) < 1 ? 'iron' : null;
  if (y >= 16) { const w = hypot(y - 21.5, z); return abs(x) < 5 && abs(z) < 5.6 && (abs(x) > 2.4 || w < 5) ? abs(x) > 3.9 && w < 2 ? 'iron' : abs(x) > 2.4 ? (y + z + 32) % 6 < 3 ? 'body' : 'ink' : 'gray' : null; }
  if (y > 10.6) return hypot(x, z) < 1.8 ? 'iron' : null;
  const r = hypot(z, y - 6), t = atan2(y - 6, z) * 180 / PI;
  return abs(x) < 1.6 && abs(r - 4) < 1.7 && !(t > 5 && t < 70) ? 'iron' : null;
}
// u along the hall from the middle of the cab, v across it from the side by the wall, y up from its floor: 48 × 32 × 32
export function cabTile(u, y, v) {
  const a = 24 - abs(u), c = min(v, 32 - v), e = min(a, c), post = a < 2.5 && c < 2.5;
  if (y < 3) return 'ink';
  if (y > 28) return a < 1 || c < 1 ? 'ink' : 'body';
  if (y > 27) return abs(u) < 10 && abs(v - 16) < 2 ? 'whitelight' : null;
  if (post) return 'ink';
  if (e < 1.6) return y < 13 ? y > 5 && y < 11 && (floor(u + v + y + 96) % 8 < 4) ? 'ink' : 'body' : y < 14 || y > 26 || abs(u) < 1 && c < 1.6 ? 'ink' : null;
  // the driver's seat and two levers
  if (abs(u) < 4 && abs(v - 12) < 4) return y < 6 ? abs(u) < 1.5 && abs(v - 12) < 1.5 ? 'gray' : null : y < 8 ? 'gray' : y < 18 && v < 10 ? 'gray' : null;
  if (abs(abs(u) - 6) < 1 && abs(v - 21) < 1) return y < 11 ? 'iron' : y < 13 ? 'red' : null;
  return null;
}
