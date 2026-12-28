// The corbel under a hanging turret, turned like a finial: a smooth cone of little tiles in
// place of the stepped one, with ribs that run together at its point, rings round it, and a glowing drop under it.
// Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { dull } from './detail.js';

const { abs, hypot, max, min, atan2, PI } = Math;
const RINGS = [0.02, 0.36, 0.66], RIBS = 8;
// What is at (x, z) from the middle and h below the turret's floor, in blocks: 'body', 'ink', 'line' or null.
// R: how wide it is under the turret's edge, D: how deep, tech: its rings are lit
export function corbelAt(x, h, z, R, D, tech) {
  const r = hypot(x, z), g = h - D;
  if (g > -0.5) {                                        // the drop: a neck, a ball of light in a collar, and a point
    if (g > 1.75) return null;
    if (g < 0.25) return r < 0.3 ? 'body' : null;
    if (g < 0.5) return r < 0.5 ? 'ink' : null;
    if (g < 1.375) return hypot(r, g - 0.875) < 0.52 ? 'line' : null;
    return r < 0.14 + (1.75 - g) * 0.2 ? 'ink' : null;
  }
  const t = (h - 1) / (D - 1.5), wide = 0.28 + (R - 0.28) * max(0, 1 - t) ** 0.85;
  // the rings: an edge above and below, and between them light, or a round of the same
  for (const q of RINGS) {
    const a = 1 + q * (D - 1.5), e = h - a;
    if (e < 0 || e >= 0.5 || q && D < 5 && q > 0.5) continue;
    const mid = e >= 0.125 && e < 0.375;
    if (r < wide + (mid && tech ? 0.14 : 0.26)) return r > wide - 0.3 ? (mid && tech ? 'line' : 'ink') : 'body';
    return null;
  }
  // the ribs, one to each eighth of the way round, half a step from the plot's axes
  const turn = (abs(atan2(abs(z), abs(x))) / (2 * PI)) * RIBS, off = abs(turn - 0.5 - Math.round(turn - 0.5)) * (2 * PI / RIBS) * r;
  if (off < 0.14 + wide * 0.03 && r < wide + 0.14) return r > wide - 0.2 ? 'ink' : 'body';
  return r < wide ? 'body' : null;
}

// notes: 'corbel': { x, z: its middle, floor: the turret's floor layer, R, D, blocks: its blocks' indices, ok(x, z): may it be here, mat, line }
// Gives the blocks of every corbel, which are not pillars.
export function planCorbels({ notes, cfg, palette, v, add, inside, idx, is }) {
  const all = new Set();
  for (const q of notes || []) {
    if (q.kind !== 'corbel') continue;
    for (const i of q.blocks) all.add(i);
    // (too short for a shape: the stepped one stays)
    if (!cfg.turretCorbels || q.D < 4) continue;
    // its rings are lit with the bases that have lines of light outside, or tech strips on their pillars
    const tech = cfg.pillarCarve === 'tech' || !!cfg.fasciaLines, ink = [palette.frame, palette.supportCap, palette.pillar, palette.wall].find(p => p && dull(p) && !is(p, q.mat)) || q.mat, reach = Math.ceil(q.R + 1);
    const x0 = Math.floor(q.x) - reach, z0 = Math.floor(q.z) - reach;
    for (let h = 1; h <= q.D + 2; h++) for (let z = z0; z <= z0 + 2 * reach + 1; z++) for (let x = x0; x <= x0 + 2 * reach + 1; x++) {
      const y = q.floor - 1 - h, i = idx(x, y, z);
      if (!inside(x, y, z) || !q.ok(x, z) || v(x, y, z) && !q.blocks.has(i)) continue;
      // (two sixteenths a step)
      const at = (a, b, c) => corbelAt(x + ((a >> 1) + 0.5) / 8 - q.x, h + (7 - (b >> 1) + 0.5) / 8, z + ((c >> 1) + 0.5) / 8 - q.z, q.R, q.D, tech);
      let some = false, full = true;
      for (let n = 0; n < 512; n++) { const c = at((n & 7) * 2, (n >> 6) * 2, (n >> 3 & 7) * 2); if (c) some = true; if (c !== 'body') full = false; }
      if (!some) { if (v(x, y, z)) add(x, y, z, 'grooves', 'a corbel', 'none', null, { clear: true }); continue; }
      if (full && v(x, y, z)) continue;
      add(x, y, z, 'grooves', 'Turret corbel', `corbel|${tech}|${q.R}|${q.D}|${x - q.x}|${h}|${z - q.z}`, m => {
        // (a lantern breaks up into its pattern when it is cut: the plain light instead)
        const lit = m.line.light > 0 && /glowstone|lantern|lamp|light/i.test(m.line.id) ? m.block('amber') : m.line;
        const f = (a, b, c) => { const k = at(a, b, c); return k === 'body' ? m.body : k === 'ink' ? m.ink : k ? lit : null; }; f.half = true;
        return { at: f };
      }, { air: true, mat: q.mat, ink, line: q.line, outside: true });
    }
  }
  return all;
}
