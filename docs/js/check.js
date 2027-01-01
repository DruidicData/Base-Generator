// Is a generated base usable? Used by the randomizer to throw away settings that make a poor base,
// and by the tests. Returns a list of plain-language problems; an empty list means usable.
import { usable } from './layout.js';
import { slopeSeams } from './shapes.js';

// a plan that reads the same mirrored left to right ('x') or front to back ('z')
export function isMirrored(l, ax) {
  const { W, L, type } = l;
  for (let z = 0; z < L; z++) for (let x = 0; x < W; x++) if (type[x + z * W] !== type[ax === 'x' ? W - 1 - x + z * W : x + (L - 1 - z) * W]) return false;
  return true;
}
// a plan that reads the same mirrored left to right and front to back
export const isSymmetric = l => isMirrored(l, 'x') && isMirrored(l, 'z');
// opts.symmetric: every floor's plan must be mirrored both ways (Mirror both axes); opts.mirror: at least
// one way (Mirror one axis); opts.noLights: the base was asked to have no light sources, so dark spots are expected
// (a part of a factory that finds no place on a random base is dropped from it, and the base kept)
export const PLACED = [['walkways', 'off', /^The catwalks were left out: (no atrium|one of)/], ['raisedRoofs', 'off', /^The raised roofs were left out/], ['roofChimneys', '0', /^The chimneys were left out: no room beside/], ['wallPiers', 'off', /^The outside piers were left out: no outside/], ['yardPieces', 'off', /^The yard pieces were left out/], ['surround', 'off', /^What runs round the plot was left out/], ['roofSign', 'off', /^The roof sign was left out/], ['railSiding', false, /^The rail siding was left out/], ['controlRoom', 'plain', /^The Art Deco control room was left out/], ['grandFeature', 'off', /^The (captive star was|accelerator rings were) left out: (no roofs|they go)/]];
// turns the ones that found no place off in S (but not a locked one); true if there were any
export function dropUnplaced(S, warnings, lock = []) {
  const gone = PLACED.filter(([k, , said]) => !lock.includes(k) && warnings.some(w => said.test(w)));
  for (const [k, off] of gone) S[k] = off;
  return gone.length > 0;
}

export function problems(lays, model, stats, origin = [0, 64, 0], opts = {}) {
  const out = [];
  lays.forEach((l, k) => {
    const name = `floor ${k + 1}`;
    // (a necropolis mirrors side to side only: its temples stand south of the pyramid)
    if (opts.symmetric && !lays.pyramid?.necropolis ? !isSymmetric(l) : (opts.mirror || opts.symmetric) && !isMirrored(l, 'x') && !isMirrored(l, 'z')) out.push(`${name} is not symmetric`);
    if (l.unreachable.length) out.push(`${name}: ${l.unreachable.join(', ')} cannot be reached`);
    const rooms = l.spaces.filter(s => s.area > 0 && s.kind !== 'corridor');
    if (!rooms.length) out.push(`${name} has no rooms`);
    for (const s of rooms) if (!usable(l, s)) out.push(`${name}: ${s.name} is too small to use`);
  });
  if (lays[0].spaces.filter(s => s.area > 0 && s.kind !== 'corridor').length < 2) out.push('the ground floor has fewer than two rooms');
  for (const w of model.warnings) out.push(w);
  if (model.ladders.length) out.push('a floor is reached only by ladder');
  if (stats && stats.dark && !opts.noLights) out.push(`${stats.dark} floor spots are dark enough for mobs to spawn`);
  // the whole build has to fit between bedrock and the build limit
  const bottom = origin[1] - model.floorY, top = bottom + model.H - 1;
  if (bottom < 1 || top > 255) out.push(`the build runs from Y ${bottom} to Y ${top}, outside the world's height`);
  return out;
}

// Minecraft chunks (16×16 columns) the build covers, placed with its corner at world X ox, Z oz.
// x and z count the chunks its footprint spans along each axis; total counts the chunks holding at
// least one of its blocks (a cross or ring can leave a corner chunk empty).
export function chunkSpan(model, ox, oz) {
  const { W, L, H, vox } = model;
  const c0x = Math.floor(ox / 16), c0z = Math.floor(oz / 16);
  const x = Math.floor((ox + W - 1) / 16) - c0x + 1, z = Math.floor((oz + L - 1) / 16) - c0z + 1;
  const used = new Uint8Array(x * z);
  for (let lz = 0; lz < L; lz++) for (let lx = 0; lx < W; lx++) {
    const c = (Math.floor((ox + lx) / 16) - c0x) + (Math.floor((oz + lz) / 16) - c0z) * x;
    if (used[c]) continue;
    for (let y = 0; y < H; y++) if (vox[lx + W * (lz + L * y)]) { used[c] = 1; break; }
  }
  return { x, z, total: used.reduce((a, b) => a + b, 0) };
}

// slopeSeams lives with the shapes (the builder uses it too); the check reports it
export { slopeSeams };
// the warning the builder gives for slope seams; Randomize skips bases with it unless slope seams are allowed
export const isSeamWarning = w => /sloped edges don't line up/.test(w);
