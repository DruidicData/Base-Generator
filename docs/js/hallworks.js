// The large things in and over a factory's machine hall (factory.js): the travelling crane under its roof, and the giga structures: a captive star
// held over the hall by four claws, or an accelerator's three rings standing round the building. In the hall's own frame, as halls.js has it: u along
// it, v across it, y up from the layer of its flat roof (0). None of it stands over a machine pad.
import { BUILT } from './giga.js';
import { hallLook, hallRoofOf, slopeOver } from './halls.js';
import { bigBlocks, bigGrid, bigMix } from './art-grid.js';
import { PIPES, beamPipe, jointOf, collectorParts, dressNear, gapOf, housingParts, shaftParts, smallNear, starDress, pipeBands, ringBands, ringNear, ringParts, starBands, starParts } from './feature-art.js';

const { abs, ceil, floor, hypot, max, min, round, sqrt, PI, cos, sin, atan2 } = Math;
const clamp = (v, a, b) => max(a, min(b, v));
export const FEATURES = BUILT;
// how far a walkway's or the crane's cells (u - r to u + r) are from every machine pad
const offPads = (FC, u, r) => FC.pads.every(([p]) => p + FC.pad - 1 < u - r || p > u + r);

// ---------------------------------------------------------------- the crane
// Where the bridges stand: [u, ...], between two machines, clear of the ends and of `clear` ([u, r]: the collector under a star)
export function cranesAt(FC, n, clear = null) {
  const L1 = FC.len - 1, all = [];
  for (let u = 2; u <= L1 - 2; u++) if (offPads(FC, u, 1) && !(clear && abs(clear[0] - u) < clear[1] + 3)) all.push(u);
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
// under: how high the roof stands; pitched: its slopes are as wide as the hall; beside: how much higher floors at an end of the hall stand (0: none). Past 36 blocks from the middle to a claw it grows more slowly, and only as far as leaves the whole of it within 150 blocks
// SMALL: up to this size its claws are curved and all in fine detail (slopes would be too thick for them)
const SMALL = 1.1;
export function starOf(FC, rise, chimneys, under = 0, { pitched = false, beside = 0 } = {}) {
  const mid = (FC.wide - 1) / 2, half = FC.wide / 2 + 1 + FC.d, L1 = FC.len - 1, uc = FC.both ? L1 / 2 : round(L1 / 2);
  const free = u => { if (FC.shut) return 0; let r = 0; for (let q = 1; q <= 4; q++) { if (q > mid - FC.gw - 2 || FC.pads.some(([p, w]) => { for (let a = p; a < p + FC.pad; a++) for (let c = w; c < w + FC.pad; c++) if (hypot(a - u, c - mid) <= q + 0.4) return true; return false; })) break; r = q; } return r; };
  let u = uc, r = free(uc);
  if (!FC.both) { let best = -99; for (let q = -FC.c - 1; q <= FC.c + 1; q++) if (uc + q > FC.a && uc + q < L1 - FC.a) { const f = free(uc + q), rank = f * 3 - abs(q) * 0.5 - (FC.frames.includes(uc + q) ? 1 : 0); if (rank > best + 1e-9) { best = rank; u = uc + q; r = f; } } }
  const across = FC.wide / 2 + 1 + FC.d / 2, full = across <= 35.7 ? max(across / 21, 0.55) : max(1.7, min(1.7 + (across - 35.7) / 75, (150 - under) / 46)), [e0, e1] = FC.ends, room = min(u - e0, e1 - u), [, ou] = middle(u), [, ov] = middle(mid);
  // its claws, for a size k. They run cornerwise, one block along for each across (bars.js): out from the foot, up, and in to the star. s: how far from the
  // middle, across; e: how much further (or less far) they stand along the hall, for the room there and to keep clear of the chimneys
  const plan = (k, force, piers = 0) => {
    const reach = round(30 * k), w0 = 2.4 * k, joint = jointOf(k), g = (joint.r + joint.w) * 0.71, high = round(max(30 * k, max(rise, piers) + 7 + 13 * k)), tip = round(8 * k);
    let cy = high, top = round(cy + 11.5 * k);
    // (over a very wide hall they stand on piers on its roof, not all the way out over the side bays, so they keep their shape: up is how high those are)
    const inner = FC.court ? mid - FC.court[0] + 1 + w0 * 2 : 0, v = round(max(min(reach, FC.wide / 2 - w0 * 1.95 - 1), inner)), inside = across > reach * 1.2 && v + w0 * 1.95 < FC.wide / 2, up = inside || piers ? max(rise, piers) + 1 : 0, y0 = up + round(1.6 * k);
    let s1 = inside ? round(v + 3.5 * k) : max(tip + 2, min(round(across + 3.5 * k), floor(half - g))), near = max(inner, inside || !rise ? 0 : min(FC.wide / 2 + 1.7 * k, s1 - 4 * k)); 
    const rest = () => top - (s1 - tip) - y0 - 8.5 * k; if (inside) while (rest() < 8 * k && s1 > max(tip + 8 * k, inner + 6 * k)) s1--;
    // (on piers the star hangs higher, so there is room for the upright part)
    if (piers) { cy = max(cy, round(y0 + s1 - tip + min(8.5 * k, max(0, s1 - near)) + (9 - 11.5) * k)); top = round(cy + 11.5 * k); }
    let s0 = ceil(max(s1 - 8.5 * k, near));
    while (s0 < s1 - 1 && top - (s1 - tip) - y0 - (s1 - s0) < 3 * k) s0++;
    // (nor in the slopes of a roof over the whole hall)
    if (pitched && rise && !up && s0 - 1.7 * k < FC.wide / 2) return plan(k, force, rise);
    const tall = top - (s1 - tip) - y0 - (s1 - s0), most = floor(room - g - s1);
    // (and never so near along the hall that they stand in the ring that spins round it)
    const clear = 17.6 * k + joint.r + 1, least = max(-floor(tip - g), ceil(sqrt(max(0, clear * clear - s1 * s1)) - s1)); if (!force && (most < least || tall < 2)) return null;
    const hits = e => !chimneys ? 0 : chimneys.at.filter(([x]) => { const d = abs(x - u), w = chimneys.D / 2 + 1 + 2.6 * k; return d > s0 + e - w && d < s1 + e + w; }).length;
    let e = least > most ? most : max(least, min(FC.lean || 0, most)), best = hits(e); for (let d = 1; d <= 6 * k; d++) for (const q of [d, -d]) if (q >= least && q <= most && hits(q) < best) { best = hits(q); e = q; }
    // (floors beside the hall that stand over its roof: the claws go over them too)
    if (beside && up <= beside && s1 + e + g > min(u - e0 > u + 2 ? u : u - e0, e1 > L1 + 2 ? L1 - u : e1 - u)) return plan(k, force, beside);
    return { u, r, k, cy, arm: { at: [s0 + e, y0, s0], runs: [['out', s1 - s0], ['up', max(2, tall)], ['in', s1 - tip]] }, foot: [s0 + e - ou / 16, s0 - ov / 16], up, half, top: cy + ceil(15.5 * k) + 3 };
  };
  // A small one's claws, curved, in fine detail (bentClaws, feature-art.js); legs and arc: where they stand in whole blocks, in line with the blocks, and the ellipse they bend on
  const bent = k => {
    const reach = round(30 * k), w0 = 2.4 * k, far = room - 3, inner = FC.court ? mid - FC.court[0] + 1 + w0 * 2 : 0, v = round(max(min(reach, FC.wide / 2 - w0 * 1.95 - 1), inner)), inside = across > reach * 1.2 && v + w0 * 1.95 < FC.wide / 2, F = inside ? v : across, bow = min(1.5 * F, max(F, (half - w0 - 1.5 - 0.25 * F - 2.4 * k) / 0.5)), hits = q => !chimneys ? 0 : chimneys.at.filter(([x]) => min(abs(x - u - q), abs(x - u + q)) < chimneys.D / 2 + 2 + 2.6 * k).length;
    // (near: how many of them the whole of a curve, which bends out past its foot, would run into)
    const near = q => !chimneys ? 0 : chimneys.at.filter(([x, z]) => Array.from({ length: 13 }, (_, i) => i / 16).some(t => { const p = (1 - t) ** 2, m = 2 * t * (1 - t), w = chimneys.D / 2 + 1.5 + 2.4 * k - 1.35 * k * t; return m * 24.6 * k + t * t * 42 * k < chimneys.high + 2 + w && abs(abs(z - mid) - p * F - m * bow - t * t * 8.5 * k) < w && abs(abs(x - u) - q * (p + m * bow / F) - t * t * 8.5 * k) < w; })).length;
    const base = round(min(F, far, reach)) + (FC.lean || 0); let along = base; for (let d = 0, best = 99; d < base * 0.5; d++) for (const q of [base + d, base - d]) if (q <= far && q > 6 && near(q) < best) { best = near(q); along = q; }
    let legs = round(9 * k); for (let d = 0, best = 99; d < 6 * k; d++) { const q = round(9 * k) + d; if (q <= far && hits(q) < best) { best = hits(q); legs = q; } }
    const over = beside && along + w0 * 1.95 > min(u - e0 > u + 2 ? u : u - e0, e1 > L1 + 2 ? L1 - u : e1 - u), up = over ? max(rise, beside) + 1 : inside ? rise + 1 : 0, cy = round(max(30 * k, max(rise, up) + 7 + 13 * k));
    const top = cy + 12.5 * k, tip = 7 * k, A = max(F + 0.3, min(F * 1.2, inside ? 1e9 : half - w0)), sF = sqrt(1 - (F / A) ** 2), sT = sqrt(1 - (tip / A) ** 2), B = (top - up) / (sF + sT);
    return { u, r, k, cy, legs, arc: { A, B, y: up + B * sF, t0: -Math.asin(sF), t1: Math.asin(sT), top, tip }, bent: { bow }, foot: [along, F], up, half, top: cy + ceil(15.5 * k) + 3 };
  };
  const first = (make, from, to) => { for (let f = from; f > to; f -= 0.04) { const st = make(full * f); if (st && gapOf(st) >= 0.5) return st; } return null; };
  // (where a hall is too short for the claws the star is smaller)
  const st = (full <= SMALL ? null : first(plan, 1, full <= 1.72 ? 0.9 : 0.6)) || first(bent, full <= 1.72 ? 1 : 0.62, 0.3) || plan(full * 0.6, true);
  // (the ring that spins round it leans as far as leaves it clear of the claws)
  return { ...st, tilt: [0.436, 0.35, 0.27, 0.18, 0.09].find(a => gapOf(st, a) >= 0.5) || 0 };
}
// How far all of it reaches from its middle, along the hall and across it (in fine detail or in blocks), and where its claws may stand: [along, across]
export function spreadOf(st) {
  const k = st.k, w0 = 2.4 * k, ring = 17.7 * k; let u = max(ring, st.foot[0] + w0 * 1.7), v = max(ring, st.foot[1] + w0 * 1.7);
  if (!st.bent) { const j = jointOf(k), g = (j.r + j.w) * 0.71 + 0.5, out = st.arm.runs[0][1]; return { u: max(u, st.arm.at[0] + out + g), v: max(v, st.arm.at[2] + out + g), feet: [st.foot] }; }
  const [fu, fv] = st.foot, bow = st.bent.bow; for (let t = 0; t <= 1; t += 0.05) { const p = (1 - t) ** 2, m = 2 * t * (1 - t), e = t * t * 8.5 * k, w = w0 * 1.3; u = max(u, p * fu + m * bow * fu / fv + e + w); v = max(v, p * fv + m * bow + e + w); }
  return { u: max(u, st.legs + w0 * 1.7), v: max(v, st.arc.A + w0), feet: [st.foot, [st.legs, fv]] };
}
// a sculpture as fine detail or as blocks, whichever the plan has
const art = (b, key, make, opt) => b.fine ? bigGrid(key, () => make(false), opt) : bigBlocks(key, () => make(true), opt);
// where a middle is among the blocks: [the block, how many sixteenths into it]
const middle = m => [floor(m + 0.5), m % 1 ? 0 : 8];
// (lift: how much higher than the claws' roof the one is that its beam comes down on. plinth: what stands under a claw on a curved roof is made to be seen. base: over a court there is no roof for its beam to go through: the layer it comes down to, or null where something stands in the way)
// What it looks like is in feature-art.js; b.sculpt (build.js) sets that down, in blocks or in fine detail
export function layStar(b, FC, st, { rise, roof, floorY, single, hung, base, lift = 0, plinth = false }) {
  const { u: U, r, k, cy, half, up } = st, small = b.fine && k <= 1.72, foot = st.bent && !b.fine ? [st.legs, st.foot[1]] : st.foot, mid = (FC.wide - 1) / 2, vs = R => { const a = []; for (let v = ceil(mid - R); v <= mid + R; v++) a.push(v); return a; };
  const beam = (u, v) => hypot(u, v - mid) < 1.2, R2 = max(3, round(4.5 * k)), floorC = floorY + (single ? 5 : 4), low = r ? max(floorC, -9) : 0, from = FC.court ? base ?? 0 : rise + lift + 1, round_ = FC.both || FC.mirrored;
  const [iu, ou] = middle(U), [iv, ov] = middle(mid), key = `${k.toFixed(3)}|${cy}|${foot}|${JSON.stringify(st.arm || st.bent)}|${st.tilt}|${up}|${half}|${from}|${!!round_}`;
  // (a very large one has fine detail only on its claws, beam and collar; a small one all over, but for the rails of its claws)
  const sculpt = (id, parts, free) => { const opt = { o: [ou, 0, ov], twin: 'z', more: () => starBands(st, from, [ou, 0, ov], b.fine ? 'mixed' : '').filter(c => id.includes('air') ? c.j > cy - 13 * k - 1 || hypot(c.i + 0.5 - ou / 16, c.k + 0.5 - ov / 16) > R2 + 2 : true), cut: k > 1.1 ? 4 : 2 }; b.sculpt('Captive star', st.bent ? art(b, id, parts, opt) : small ? bigMix(id, plain => plain ? [] : parts(false), smallNear(st, opt.o), { ...opt, loose: true, more: () => starBands(st, from, opt.o, 'rails') }) : b.fine ? bigMix(id, plain => plain ? parts(true) : starDress(st, from, opt.o), dressNear(st, from, opt.o), { ...opt, loose: true }) : art(b, id, parts, opt), [iu, 0, iv], free); };
  // (under the claws' feet: something solid down to whatever is there, with lamps round it so it doesn't stand in the dark)
  const w0 = 2.4 * k * (up ? 1.95 : 1), solid = [];
  for (const su of [-1, 1]) for (const sv of [-1, 1]) for (let u = ceil(U + su * foot[0] - w0); u <= U + su * foot[0] + w0; u++) for (let v = ceil(mid + sv * foot[1] - w0); v <= mid + sv * foot[1] + w0; v++) if (hypot(u - U - su * foot[0], v - mid - sv * foot[1]) <= w0 - 0.4) { const du = abs(u - U - su * foot[0]), dv = abs(v - mid - sv * foot[1]); solid.push([u, v, hypot(du, dv) > w0 - 1.5 && round(abs(du - dv)) % 3 === 0]); }
  for (const [u, v, lamp] of solid) if (!b.at(u, v, up)) for (let q = up - 1; q > -12 && !b.at(u, v, q); q--) b.put(u, v, q, plinth ? q === up - 1 ? 'frame' : 'pillar' : up > 2 && q === up - 1 ? 'accent' : b.lamps && lamp && up > 2 && (q === up - 2 || q === up - 7) ? 'light' : 'base');
  if (!FC.court) {
    // the plug where the beam goes through the roof
    for (let u = -R2; u <= R2; u++) for (const v of vs(R2)) if (hypot(u, v - mid) <= R2 + 0.3) if (!rise) b.put(U + u, v, lift, 'roof');
    // (over a raised roof the collar stands on a housing that comes down to the slopes, whatever they are; where the two share a block it draws both)
    if (rise) {
      const R = R2 + 0.5, cells = new Map(), rim = []; for (let u = floor(U - R); u <= ceil(U + R); u++) for (let v = floor(mid - R); v <= ceil(mid + R); v++) {
        let y = rise; while (y > 0 && !b.at(u, v, y)) y--;
        const on = hypot(max(0, abs(u - U) - 0.5), max(0, abs(v - mid) - 0.5)) < R && hypot(abs(u - U) + 0.5, abs(v - mid) + 0.5) > R - 1.1, s = on && b.ac && roof ? slopeOver(roof, u, v) : null, shared = s && s.y === y ? s : null;
        cells.set(u + ',' + v, { y, shared }); if (on) rim.push([u, v, y, shared]);
      }
      if (b.fine) {
        const id = rim.filter(q => q[3]).map(([u, v, y, s]) => [u - iu, v - iv, y, s.h(0, 0).toFixed(2), s.h(1, 1).toFixed(2)]).join(), ground = (x, z) => { const a = (x + ou) / 16, c = (z + ov) / 16, i = floor(a), k = floor(c), q = cells.get((iu + i) + ',' + (iv + k)); return !q ? 0 : (q.shared ? max(16 * q.shared.h(a - i, c - k) - 16, 16 * q.y - 14) /* (never so thin that it leaves a slit) */ : 16 * q.y); };
        b.sculpt('Star housing', art(b, `housing|${rise}|${R2}|${ou}|${ov}|${id}|${[...cells.values()].map(q => q.y)}`, () => housingParts(16 * rise, 16 * R2 + 8, ground), { o: [ou, 0, ov] }), [iu, 1, iv], (u, v, y) => { const q = cells.get(u + ',' + v); return !!q && (y > q.y || y === q.y && !!q.shared); });
      } else for (const [u, v, y] of rim) { if (y) b.put(u, v, y, 'roof'); if (hypot(u - U, v - mid) <= R2 + 0.3) for (let q = y + 1; q <= rise; q++) b.put(u, v, q, q === rise || min(abs(u - U), abs(v - mid)) >= R2 * 0.3 ? 'base' : 'glass'); }
    }
    const bot = r && -2 - low >= 1 ? -1 : FC.shut ? 0 : -1;
    // (in fine detail the beam runs on through the roof as it is under and over it, with a plate round it in each layer where the roof is)
    if (b.fine) {
      const X = ou ? 24 : 32, Z = ov ? 24 : 32, spot = (u, v) => abs(u - U) * 16 < X && abs(v - mid) * 16 < Z, cells = []; for (let u = floor(U) - 2; u <= U + 2; u++) for (let v = floor(mid) - 2; v <= mid + 2; v++) if (spot(u, v)) cells.push([u, v]);
      const shut = []; for (let y = max(0, bot); y <= rise; y++) if (!rise || cells.some(([u, v]) => b.at(u, v, y + lift))) shut.push(y);
      b.sculpt('Star collector', art(b, `shaft|${bot}|${rise}|${low}|${shut}|${X}|${Z}`, () => shaftParts(16 * (rise + 1 - bot), 16 * (bot - low), shut.map(y => [16 * (y - bot), 16 * (y - bot + 1)]), X, Z), { o: [ou, 0, ov], twin: 'z' }), [iu, bot + lift, iv], (u, v, y) => spot(u, v) && (shut.includes(y - lift) || !b.at(u, v, y)));
    } else for (let y = bot; y <= rise; y++) for (let u = ceil(-1.2); u <= 1; u++) for (const v of vs(1)) if (beam(u, v)) b.put(U + u, v, y + lift, 'glow');
    if (r && low < -1) {
      const rim = min(-2 - hung, low + 5), H = max(1, rim - low);
      b.sculpt('Star collector', art(b, `collector|${r}|${H}|${-1 - low}`, plain => collectorParts(0, 16 * (H + 1), 16 * (-1 - low), 16 * r + 4, plain), { o: [ou, 0, ov], twin: 'z' }), [iu, low, iv], (u, v, y) => hypot(u - U, v - mid) <= r + 0.4 && (!rise || y < -1 || !b.at(u, v, y)));
    }
  }
  if (FC.court && base == null) sculpt('star|air|' + key, plain => starParts(st, { base: from, round: round_, plain, beam: false, o: [ou, 0, ov] }), (u, v, y) => !b.at(u, v, y));
  else sculpt('star|' + key, plain => starParts(st, { base: from, round: round_, plain, o: [ou, 0, ov] }), (u, v, y) => hypot(u - U, v - mid) <= R2 + 1 && y >= from || !b.at(u, v, y));
  // (where a claw or its pier stands at the end of a roof's slopes, something solid for them to end against)
  const wr = ceil(w0) + 3;
  if (rise) for (const su of [-1, 1]) for (const sv of [-1, 1]) for (let y = 0; y <= rise; y++) for (let du = -wr; du <= wr; du++) for (let dv = -wr; dv <= wr; dv++) { const u = round(U + su * foot[0]) + du, v = round(mid + sv * foot[1]) + dv; if (b.openEnd(u, v, y)) b.put(u, v, y, 'base'); }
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
  // (three, or five or seven so they run the whole length of a long one)
  const side = FC.len * 0.36 <= 48 ? 1 : FC.len * 0.21 <= 45 ? 2 : 3, want = clamp(round(FC.len * [0, 0.36, 0.21, 0.145][side]), 2 * reach + 5, 60); let best = null;
  for (let s = 2 * reach + 3; s <= max(want + 8, 2 * reach + 5); s++) for (let q = FC.both ? 0 : -8; q <= (FC.both ? 0 : 8); q++) {
    const us = Array.from({ length: 2 * side + 1 }, (_, i) => uc + q + (i - side) * s); if (us[0] - reach < FC.ends[0] || us[2 * side] + reach > FC.ends[1]) continue;
    const rank = abs(s - want) + abs(q); if (!best || rank < best.rank) best = { rank, us };
  }
  return best ? best.us : [uc];
}
// ground: the layer of the ground. What it looks like is in feature-art.js
export function layRings(b, FC, g, us, ground) {
  const mid = (FC.wide - 1) / 2, cut = g.A > 42 ? 4 : 2 /* (the largest in quarters of a block, for as many tiles) */, [iv, ov] = middle(mid), foot = -(g.y0 * 16 + 8) + 16, reach = (g.w + 2) * 16, free = (u, v, y) => y > ground && !b.at(u, v, y);
  // (the shell between the magnets is slopes, smoother than tiles and none of them; small rings, seen from nearer by, have straps round it in fine detail)
  // (the smallest, which are seen from close by, are in fine detail all over, and cut finer: no `coarse`)
  const many = us.length * g.A > 150, whole = b.fine && g.A <= 38, draw = (id, make, near, opt) => b.fine && !whole ? bigMix(id, make, near, opt) : art(b, id, make, opt);
  us.forEach((U, i) => {
    const [iu, ou] = middle(U), to = reach + ou;
    b.sculpt('Accelerator ring', draw(`ring|${g.A}|${g.B}|${g.th}|${g.w}|${foot}|${to}`, plain => ringParts(g, { foot, to, plain, joined: b.fine && !plain && !whole ? [ou, 8, ov] : null, straps: !many }), ringNear(g, foot, !many), { more: () => ringBands(g, foot, [ou, 8, ov], to, !b.fine), o: [ou, 8, ov], twin: 'xz', cut }), [iu, ground + g.y0, iv], free);
    // the rest of the beam pipes, from one ring to the next
    if (i < us.length - 1) {
      const D = (us[i + 1] - U) * 16, a = to, e = D - to;
      if (e > a) b.sculpt('Beam pipe', art(b, `pipes|${g.A}|${g.B}|${g.th}|${a}|${e}`, plain => PIPES.flatMap(q => beamPipe(a, e, sin(q * PI / 180) * (g.B + g.th / 2) * 16, cos(q * PI / 180) * (g.A + g.th / 2) * 16, g.th > 5 ? 34 : 24, plain)), { more: () => PIPES.flatMap(q => [1, -1].flatMap(s => pipeBands(a, e, sin(q * PI / 180) * (g.B + g.th / 2) * 16, s * cos(q * PI / 180) * (g.A + g.th / 2) * 16, g.th > 5 ? 34 : 24, [ou, 8, ov]))), o: [ou, 8, ov], twin: 'z', cut }), [iu, ground + g.y0, iv], free);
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
