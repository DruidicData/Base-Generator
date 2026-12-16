// Machine outlines: wireframes of real GregTech multiblocks standing on the machine pads, to show their
// scale. They are drawn in the views only and never exported. The machines come from
// multiblocks.json (each controller's "Dimensions: L×W×H" tooltip in GTNH 2.9.2, with the stage its
// controller can first be made), chosen to fit each pad and its headroom, and no later than My progress.

// rows of multiblocks.json as objects: {name, L, W, H, tier}
export function machineList(data) {
  if (!data || !data.rows) return [];
  const f = data.fields;
  return data.rows.map(r => Object.fromEntries(f.map((k, i) => [k, r[i]])))
    .map(o => ({ name: o.name, L: o.L[0], W: o.W[0], H: o.H[0], tier: o.tier }))
    .filter(o => o.L > 0 && o.W > 0 && o.H > 0);
}

// One machine per pad: footprint at most the pad and no more than 2 smaller (so the pad suits it), height
// within the headroom, and a stage up to progress (any stage when progress is unset; machines whose stage
// is unknown only then). Pads of one size take turns through the machines that fit, so a room shows a
// mix. Returns [{x0, z0, w, l, y, h, name, pad}] where (x0, z0) is the machine's corner, y its floor layer.
export function placeGhosts(model, machines, tiers = [], progress = null, seed = 0) {
  const { W, L, H, vox } = model;
  const si = progress ? tiers.indexOf(progress) : -1;
  const ok = o => si < 0 ? true : !!o.tier && tiers.indexOf(o.tier) >= 0 && tiers.indexOf(o.tier) <= si;
  const turn = new Map(), out = [];
  for (const p of model.pads || []) {
    // headroom: the least air above any cell of the pad (a stairwell or light well over part of it
    // does not count as room)
    let room = H;
    for (let z = p.z; z < p.z + p.l; z++) for (let x = p.x; x < p.x + p.w; x++) {
      let r = 0;
      while (r < room && p.y + 1 + r < H && !vox[x + W * (z + L * (p.y + 1 + r))]) r++;
      room = r;
    }
    const side = Math.min(p.w, p.l);
    const fits = machines.filter(o => ok(o) && o.H <= room && Math.max(o.L, o.W) <= side && Math.max(o.L, o.W) >= side - 2);
    if (!fits.length) continue;
    const key = `${side}|${room}`, k = turn.get(key) || 0;
    turn.set(key, k + 1);
    const o = fits[(k * 7 + (seed | 0)) % fits.length];
    // the longer side of the machine along the longer side of the pad
    const [w, l] = (p.w >= p.l) === (o.W >= o.L) ? [o.W, o.L] : [o.L, o.W];
    out.push({ x0: p.x + ((p.w - w) >> 1), z0: p.z + ((p.l - l) >> 1), w, l, y: p.y + 1, h: o.H, name: o.name, pad: side });
  }
  return out;
}

export const GHOST_COLOR = '29b6f6';

// A copy of the model with the machines' edges drawn in a ghost block, in the air only (never over a
// block of the build). The build itself is unchanged.
export function withGhosts(model, ghosts) {
  if (!ghosts.length) return model;
  const { W, L, H } = model;
  const vox = model.vox.slice(), pal = model.pal.concat([{ id: 'ghost', meta: 0, label: 'Machine outline', color: GHOST_COLOR, flags: 0, light: 0, tile: -1, ghost: true }]);
  const g = pal.length - 1;
  for (const m of ghosts) for (let y = m.y; y < m.y + m.h && y < H; y++) for (let dz = 0; dz < m.l; dz++) for (let dx = 0; dx < m.w; dx++) {
    const ex = dx === 0 || dx === m.w - 1, ez = dz === 0 || dz === m.l - 1, ey = y === m.y || y === m.y + m.h - 1;
    if (!((ex && ez) || (ex && ey) || (ez && ey))) continue;
    const i = (m.x0 + dx) + W * ((m.z0 + dz) + L * y);
    if (!vox[i]) vox[i] = g;
  }
  return { ...model, vox, pal, ghosts };
}
