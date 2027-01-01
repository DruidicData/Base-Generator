// What makes a factory (factory.js) look like one from outside: the raised roof over its machine hall, with trusses on
// every frame, piers along its long walls, chimneys, and glass stair towers. Works in the hall's own frame: u along it from the back,
// v across it, both counted from the hall's corner, and y up from the layer of its flat roof (0). The builder (build.js)
// hands in what puts a block there.


export const HALL_ROOFS = ['flat', 'monitor', 'sawtooth', 'gable', 'barrel'];
const LOOKS = {                                   // what "Match the theme" gives
  brick: { roof: 'gable', trusses: 'arched', piers: 'buttress', chimneys: 3, chimney: 'square' },
  steel: { roof: 'sawtooth', trusses: 'plain', piers: 'corners', chimneys: 2, chimney: 'round' },
  modern: { roof: 'monitor', trusses: 'plain', piers: 'fins', chimneys: 0, chimney: 'fluted' },
};
const familyOf = cfg => { const n = cfg.preset || cfg.paletteFrom || ''; return /modern factory/i.test(n) ? 'modern' : /industrial|warehouse|nether/i.test(n) ? 'steel' : /brick|foundry|brass|steam|timber|castle|keep|alchem|arcane|temple|tomb|desert/i.test(n) ? 'brick' : 'modern'; };
export function hallLook(cfg, plan = null) {
  const t = LOOKS[familyOf(cfg)], own = (k, list) => list.includes(cfg[k]) ? cfg[k] : null;
  const n = own('chimneys', ['0', '1', '2', '3', '4']);
  return { roof: own('hallRoof', HALL_ROOFS) || (plan === 'sawtooth' ? plan : t.roof), trusses: own('hallTrusses', ['off', 'plain', 'arched']) || t.trusses,
    piers: own('hallPiers', ['flat', 'buttress', 'fins', 'corners']) || t.piers, chimneys: n == null ? t.chimneys : +n, asked: n != null, chimney: own('chimneyLook', ['square', 'round', 'fluted']) || t.chimney };
}
// how far the piers stand out from the walls (plans.js detailMargin)
export const pierDepth = cfg => ({ buttress: 2, fins: 1, corners: 1 })[hallLook(cfg).piers] || 0;

// ---- the cross section of a roof w wide: the surface over each cell t { y, run, j, side } (run: how many cells it takes to rise one
// layer, 0 where flat; j: how many cells up that run; side: 1 where it rises with t, -1 against it), glass walls `wall` high under it
function section(w, wall, runs, over = 0) {
  const at = new Array(w).fill(null), ys = [];
  let t = 0, y = wall + 1;
  for (const run of runs) { for (let j = 0; j < run; j++, t++) { at[t] = { y, run, j, side: 1 }; at[w - 1 - t] = { y, run, j, side: -1 }; } y++; }
  const flat = Math.max(wall + 1, y - 1);
  for (; t < w - t; t++) { at[t] = { y: flat, run: 0 }; at[w - 1 - t] = { y: flat, run: 0 }; }
  for (const q of at) ys.push(q.y);
  return { w, wall, at, over, rise: Math.max(...ys) };
}
// how a roof w wide is made up, or null where that width can't be
function gable(w) { const rg = w % 4; return rg === 1 || rg === 2 ? section(w, 3, new Array((w - rg) / 4).fill(2)) : null; }
function barrel(w) {
  const half = (w - (w % 2 ? 1 : 2)) / 2, s = Math.max(1, Math.round(half * 0.25)), p = Math.max(0, Math.round(half * 0.4 / 2)), r = half - s - 2 * p >= 5 ? 1 : 0;
  return section(w, 1, [...new Array(s).fill(1), ...new Array(p).fill(2), ...new Array(r).fill(3)]);
}
// places for n of them side by side over a hall `wide` across, each as wide as asked and mirrored about the middle: [first cell, width]
function places(wide, n, want, ok) {
  const out = [], span = (wide - 2) / n;
  for (let w = Math.min(want, Math.floor(span)); w >= 5; w--) {
    if (!ok(w) || n % 2 && (wide - w) % 2) continue;
    for (let i = 0; i < n >> 1; i++) { const a = Math.round(1 + span * (i + 0.5) - w / 2); out.push([a, w]); }
    const left = out.slice().reverse().map(([a]) => [wide - a - w, w]);
    if (n % 2) out.push([(wide - w) / 2, w]);
    out.push(...left);
    if (out.every(([a, q], i) => a >= 1 && a + q <= wide - 1 && (!i || a > out[i - 1][0] + q))) return out;
    out.length = 0;
  }
  return null;
}

// The hall's roof: { kind, rise, units: [{ along, a, b, t0, s, flip }] }: each unit is a section carried from a to b along the hall
// (along: true) or across it (a tooth of a saw-tooth roof). A hall too small for the roof asked for keeps a flat one
export function hallRoofOf(kind, FC) {
  const flat = { kind: 'flat', rise: 0, units: [] }, { wide, len, c, frames } = FC;
  if (kind === 'flat' || wide < 9 || len < 9) return flat;
  if (kind === 'sawtooth') {
    if (c < 6) return flat;
    // a tooth over every bay between two frames: glass on the frame line, then a curved back down to the next one
    const p = Math.max(0, Math.floor((c - 5) / 2)), cap = c - 4 - 2 * p, rise = 3 + p, at = [{ y: rise, run: 0 }];
    for (let i = 0; i < cap; i++) at.push({ y: rise, run: 0 });
    let y = rise;
    for (const run of [...new Array(p).fill(2), 1, 1, 1, 1]) { for (let j = run - 1; j >= 0; j--) at.push({ y, run, j, side: -1 }); y--; }
    const s = { w: c + 1, wall: rise - 1, at, over: 0, rise, tooth: true }, units = [], m = frames.length - 1;
    for (let i = 0; i < m; i++) {
      if (FC.both && 2 * i + 1 === m) continue;                 // (a mirrored hall's teeth face away from its middle)
      const flip = FC.both && 2 * i + 1 > m;
      units.push({ along: false, a: 1, b: wide - 2, t0: flip ? frames[i + 1] : frames[i], s, flip });
    }
    return units.length ? { kind, rise, units } : flat;
  }
  const make = { gable, barrel, monitor: w => section(w, 3, [], 1) }[kind];
  const most = { gable: 29, barrel: 29, monitor: 15 }[kind], per = { gable: 30, barrel: 30, monitor: 34 }[kind];
  let best = null;
  for (let n = Math.max(1, Math.ceil((wide - 2) / per)), stop = n + 3; n < stop; n++) {
    const got = places(wide, n, kind === 'monitor' ? Math.min(most, Math.max(5, Math.round((wide - 2) / n * 0.45))) : most, w => !!make(w));
    if (!got) continue;
    // (as few as fit, unless more of them cover the hall much better)
    const part = n * got[0][1] / (wide - 2), s = make(got[0][1]);
    if (best && part < best.part + 0.12) continue;
    best = { part, kind, rise: s.rise, units: got.map(([t0]) => ({ along: true, a: 1, b: len - 2, t0, s, flip: false })) };
    if (kind === 'monitor') break;
  }
  return best || flat;
}

// what the chimneys are: how far across, how high over the hall's flat roof, and where: [u, v] of their middles. boiler: [u0, u1, side]
// of the boiler house, which they stand over if there is one. count and sides: how many, and over which side bays, where that isn't all of them
export function chimneysOf(look, FC, rise, boiler, count = look.chimneys, sides = null) {
  if (!count) return null;
  const D = FC.d >= 11 ? 7 : FC.d >= 7 ? 5 : 3, step = (FC.c + 1) * Math.ceil((D + 3) / (FC.c + 1)), [e0, e1] = FC.ends, r = D >> 1;
  const lo = Math.max(e0, -1) + r + 2, hi = e1 - r - 3, per = FC.mirrored && !sides ? Math.ceil(count / 2) : count, n = Math.min(per, Math.floor((hi - lo) / step) + 1);
  if (n < 1) return null;
  const mid = FC.both ? (e0 + e1) / 2 : boiler ? (boiler[0] + boiler[1]) / 2 : lo + (hi - lo) * 0.4, wide = (n - 1) * step;
  const first = Math.max(lo, Math.min(hi - wide, Math.floor(mid - wide / 2))), us = Array.from({ length: n }, (_, i) => first + i * step);
  if (FC.both) for (let i = 0; i < n; i++) if (i >= n / 2) us[i] = e0 + e1 - us[n - 1 - i];
  const v0 = -2 - ((FC.d + 1) >> 1) + (FC.d % 2 ? 0 : 1), side = sides ? sides : FC.mirrored ? [0, 1] : [boiler ? boiler[2] : 1];
  return { D, look: look.chimney, high: Math.max(14, rise + 8) + (D >> 1), at: side.flatMap(q => us.map(u => [u, q ? FC.wide - 1 - v0 : v0])), short: n < per };
}

// the slope over the block (u, v) of such a roof: { y: its layer, h(du, dv): how high it stands over the flat roof's foot at a place in that block (0 to 1
// each way) }, or null where there is none
export function slopeOver(roof, u, v) {
  for (const { along, a, b, t0, s, flip } of roof.units) {
    const q = along ? u : v, p = along ? v : u, t = flip ? t0 - p : p - t0, c = q >= a && q <= b && s.at[t]; if (!c || !c.run) continue;
    return { y: c.y, h: (du, dv) => { const f = along ? dv : flip ? 1 - du : du; return c.y + (c.j + (c.side > 0 ? f : 1 - f)) / c.run; } };
  }
  return null;
}

// b: { put(u, v, y, name, piece), take(u, v, y), at(u, v, y), lamps, ac }. put lays the block of a part of the palette, cut to a piece where
// given ({ run, j, du, dv }: a slope rising towards that way)
export function layHallRoof(b, FC, roof, trusses) {
  const frames = new Set(FC.frames), mid = (FC.wide - 1) / 2;
  for (const { along, a, b: e, t0, s, flip } of roof.units) {
    const cell = (t, q) => { const p = flip ? t0 - t : t0 + t; return along ? [q, p] : [p, q]; };
    const piece = (q) => !q.run || !b.ac ? null : { run: q.run, j: q.j, ...(along ? { du: 0, dv: q.side } : { du: q.side * (flip ? -1 : 1), dv: 0 }) };
    const last = s.w - 1, tc = last / 2;
    for (let q = a; q <= e; q++) {
      const end = q === a || q === e, rib = along && frames.has(q);
      for (let t = 0; t < s.w; t++) {
        const [u, v] = cell(t, q), c = s.at[t], side = t === 0 || !s.tooth && t === last, dt = Math.abs(t - tc), dq = Math.abs(along ? 0 : q - mid);
        // the surface: glass over the middle of a barrel between two frames, with lamps along ridges and flat tops
        const ribbon = roof.kind === 'barrel' && !c.run && !rib && !end && !side;
        const lamp = !c.run && !ribbon && b.lamps && (s.tooth ? t === 0 && Math.round(dq) % 6 === 3 : roof.kind === 'barrel' ? (rib || end) && dt >= 1 && dt < 2 : roof.kind === 'monitor' ? (t === 1 || t === last - 1) && (q - a) % 6 === 3 || dt < 1 && (q - a) % 6 === 0 : (q - a) % 8 === 4);
        b.put(u, v, c.y, ribbon ? 'glass' : lamp ? 'light' : rib && !c.run ? 'frame' : 'roof', piece(c));
        for (let y = side ? 1 : 0; y < c.y; y++) {
          if (end) {
            if (!y) continue;                                    // (the flat roof's own block)
            // the wall at each end, with a round window under a gable, a fan of panes under an arch
            const cy = Math.ceil(c.y / 2), h = s.rise / 2, r = Math.min(3, Math.floor((s.rise - 2) / 2));
            const pane = side ? false : roof.kind === 'gable' ? s.rise >= 6 && (t - tc) ** 2 + (y - h) ** 2 <= (r + 0.3) ** 2 : roof.kind === 'barrel' ? y > 1 && c.y - y > 1 && Math.round(dt) % 4 !== 2 : roof.kind === 'monitor' ? Math.round(dt) % 4 !== 2 : false;
            b.put(u, v, y, pane && cy ? 'glass' : 'wall');
          } else if (side) {
            const bar = rib || !along && (trusses === 'plain' ? Math.round(dq + y) % 5 === 0 : trusses === 'arched' ? Math.round(dq) % 4 === 0 || y === c.y - 1 : Math.round(dq) % 6 === 0);
            b.put(u, v, y, bar ? 'frame' : roof.kind === 'barrel' ? 'wall' : 'glass');
          } else if (rib && trusses !== 'off' && y && (trusses === 'plain' ? dt < 1 || Math.round(dt + y) % 5 === 0 : y === c.y - 1 || Math.floor(dt) % 4 === 0)) b.put(u, v, y, 'frame');
          else b.take(u, v, y);
        }
      }
      if (s.over) for (const t of [-1, s.w]) { const [u, v] = cell(t, q); b.put(u, v, s.wall + 1, 'roof'); }
    }
    if (s.over) for (let t = -1; t <= s.w; t++) for (const q of [a - 1, e + 1]) { const [u, v] = cell(t, q); b.put(u, v, s.wall + 1, 'roof'); }
  }
  // lamps in the flat strips beside and between vaults, gables or monitors, which stand in their shade
  if (!b.lamps || !roof.units.length || !roof.units[0].along) return;
  const w = roof.units[0].s.w, at = roof.units.map(q => q.t0).sort((p, q) => p - q), gaps = [[0, at[0] - 1], ...at.map((t, i) => [t + w, i + 1 < at.length ? at[i + 1] - 1 : FC.wide - 1])];
  for (const [p, q] of gaps) if (q >= p && q - p < 4) for (let u = 1; u < FC.len - 1; u++) if (Math.floor(Math.abs(u - (FC.len - 1) / 2)) % 8 === 4) for (const v of new Set([(p + q) >> 1, (p + q + 1) >> 1])) if (!frames.has(u)) b.put(u, v, 0, 'light');
}

// Under a flat roof the trusses hang below the girders, between the columns: a lower chord and webs. Only where clear (the blocks between
// the machine floor and the girder) leaves a machine 7 high
export const TRUSS = 2;
export function hangTrusses(b, FC, kind, clear) {
  if (kind === 'off' || clear < 7 + TRUSS) return 0;
  const v0 = FC.gw, v1 = FC.wide - 1 - FC.gw, mid = (v0 + v1) / 2, half = (v1 - v0) / 2;
  for (const u of FC.frames) for (let v = v0; v <= v1; v++) {
    const d = Math.abs(v - mid), flat = kind === 'arched' && d < half * 0.55;
    if (flat) b.put(u, v, -2, 'frame');
    else { b.put(u, v, -3, 'frame'); if (Math.round(half - d) % 3 === 0 || kind === 'arched' && d < half * 0.55 + 1) b.put(u, v, -2, 'frame'); }
  }
  return TRUSS;
}

// A chimney D across, from the roof under it up to `high`: hollow, with a lamp at the foot of its flue, bands, and a wider rim
export function layChimney(b, { D, look, high }, u0, v0, foot) {
  const r = D >> 1, round = look !== 'square' && D > 3, inn = (du, dv, R) => round ? du * du + dv * dv <= (R + 0.35) ** 2 : Math.max(Math.abs(du), Math.abs(dv)) <= R;
  for (let y = foot; y <= high; y++) for (let du = -r - 1; du <= r + 1; du++) for (let dv = -r - 1; dv <= r + 1; dv++) {
    const plinth = y < foot + 2, rim = y === high - 1 || y === high - 2, R = plinth || rim ? r + 1 : r, m = Math.max(Math.abs(du), Math.abs(dv));
    if (plinth ? m > R : !inn(du, dv, R)) continue;
    const flue = D > 3 ? inn(du, dv, r - 1) : !m;
    if (flue && y > foot) { if (y === foot + 1) b.put(u0 + du, v0 + dv, y, 'light'); else b.take(u0 + du, v0 + dv, y); continue; }
    const lamp = b.lamps && rim && y === high - 1 && (!du || !dv) && m === R, band = (high - y) % 6 === 4;
    b.put(u0 + du, v0 + dv, y, lamp ? 'light' : plinth || rim ? 'base' : y === high ? 'base' : band && look !== 'fluted' ? 'accent' : look === 'fluted' ? (Math.abs(du) + Math.abs(dv)) % 2 ? 'wall' : 'pillar' : 'wall');
  }
}

// Piers on the long outside walls, on the frame lines, which run on past the hall to the front. top(u, v): the layer the wall there
// ends at; open(u, v): whether the ground there is free, clear of doorways; ground: the lowest layer they stand on
export function layPiers(b, FC, kind, { top, open, ground }) {
  if (kind === 'flat') return 0;
  const step = FC.c + 1, [e0, e1] = FC.ends, lines = FC.frames.slice(), [d0, d1] = FC.ds || [FC.d, FC.d], V = [[-2 - d0, -1], [FC.wide + 1 + d1, 1]];
  let n = 0;
  for (let u = lines[0] - step; u >= e0 + 3; u -= step) lines.push(u);
  for (let u = FC.frames[FC.frames.length - 1] + step; u <= e1 - 3; u += step) lines.push(u);
  if (kind === 'corners') {
    for (const [v, o] of V) for (const [u, q] of [[e0, -1], [e1, 1]]) {
      const cells = []; for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) if (i < 1 || j < 1) cells.push([u - q * i, v - o * j, i < 0 || j < 0]);
      if (!cells.every(([x, y, out]) => !out || open(x, y))) continue;
      const t = top(u - 3 * q, v); n++;
      for (const [x, y] of cells) for (let h = ground; h <= t + 1; h++) b.put(x, y, h, h === ground || h === t - 1 || h === t + 1 ? 'base' : 'pillar');
    }
    return n;
  }
  for (const [v, o] of V) for (const u of lines) if (layPier(b, kind, u, v, o, { top, open, ground })) n++;
  return n;
}
// one pier (a buttress or a pair of fins) on the wall at (u, v), standing out from it towards o
export function layPier(b, kind, u, v, o, { top, open, ground }) {
  {
    const t = top(u, v), deep = kind === 'buttress' ? 2 : 1, us = kind === 'buttress' ? [u - 1, u, u + 1] : [u - 1, u + 1];
    if (t < ground + 4 || ![-2, -1, 0, 1, 2].every(i => { for (let d = 1; d <= deep; d++) if (!open(u + i, v + o * d)) return false; return true; })) return false;
    const low = ground + Math.round((t - ground) * 0.55);
    for (const x of us) {
      if (kind === 'fins') { for (let h = ground; h <= t + 1; h++) b.put(x, v + o, h, h === ground || h === t + 1 ? 'base' : 'pillar'); continue; }
      const cap = { run: 1, j: 0, du: 0, dv: -o };
      for (let h = ground; h <= t - 2; h++) b.put(x, v + o, h, h === ground ? 'base' : 'wall');
      for (let h = ground; h < low; h++) b.put(x, v + 2 * o, h, h === ground ? 'base' : 'wall');
      if (b.ac) { b.put(x, v + 2 * o, low, 'roof', cap); b.put(x, v + o, t - 1, 'roof', cap); }
    }
  }
  return true;
}
