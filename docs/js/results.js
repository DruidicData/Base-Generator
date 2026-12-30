// What the page says about a built base, for the page and the in-game mod (MOD-PLAN.md phase 5): the notes under
// the figures (rooms that don't connect, blocks past the player's progress, dark spots...) and the light levels.
// r is what pipeline.js compute() gives (plan, model, stats).
import { blockInfo, progressIndex } from './pipeline.js';
import { MAX_PLOT } from './layout.js';
import { materials, needTier, sawTier } from './parts.js';

// the rooms of a floor's plan (corridors and empty spaces left out)
export const roomsOf = l => l.spaces.filter(s => s.kind !== 'corridor' && s.area > 0).length;

// how high a machine can be on the pads of a factory's hall: { floor, pit }, the blocks free over every one of them, or null
export function hallRoom(lays, m) {
  const hub = lays[0].factory ? lays[0].spaces.find(s => s.highBay) : null, out = {};
  if (!hub) return null;
  for (const p of m.pads || []) if (p.k === 0 && p.space === hub.id) for (let z = p.z; z < p.z + p.l; z++) for (let x = p.x; x < p.x + p.w; x++) {
    let n = 0; while (p.y + 1 + n < m.H && !m.vox[x + m.W * (z + m.L * (p.y + 1 + n))]) n++;
    const k = p.pit ? 'pit' : 'floor'; out[k] = Math.min(out[k] ?? 999, n);
  }
  return out.floor || out.pit ? out : null;
}

// the notes under the figures, in the page's order
export function resultNotes(S, cat, r) {
  const m = r.model, st = r.stats, LAYS = r.plan.lays, tn = i => cat.tiers[i] || '?';
  const w = [];
  LAYS.forEach((l, k) => {
    if (k && l === LAYS[k - 1]) return;
    const on = LAYS.length > 1 ? ` on floor ${k + 1}` : '';
    if (l.unreachable.length) w.push(`Not connected${on}: ${l.unreachable.join(', ')}. Try another variation or fewer rooms.`);
    for (const x of l.warnings) w.push(x + on);
    const rm = l.sizeRemoved || [];
    // sized rooms and buildings left smaller than set (a mirror image sharing a size counts once, as its original)
    const twin = new Set([...(l.sizeTwins || []), ...(l.bldTwins || [])].map(t => t.name));
    const all = [...(l.sizeShort || [])].filter(e => e.all && !twin.has(e.name));
    const short = [...(l.sizeShort || []).filter(e => !e.all), ...(l.bldShort || []).map(e => ({ ...e, bld: true }))].filter(e => !twin.has(e.name));
    const atLimit = e => (e.want.w > e.w && l.plot && l.plot[0] >= MAX_PLOT - 1) || (e.want.l > e.l && l.plot && l.plot[1] >= MAX_PLOT - 1);
    // the size set for all rooms: how many rooms didn't reach it, and what each got (each grew as far as it could)
    if (all.length) {
      const a = all[0].want, n = l.spaces.filter(s => s.kind !== 'corridor' && s.area > 0 && !s.tower && !s.stairTower && !twin.has(s.origName || s.name)).length;
      const at = all.some(atLimit), list = all.map(e => `${e.name} ${e.w} × ${e.l}`).join(', ');
      w.push(`${all.length} of ${n} rooms${on} couldn't reach the size set for all rooms (${a.w || 'any'} × ${a.l || 'any'}), so each grew as far as it could: ${list}. ${at ? `The plot is at its ${MAX_PLOT}-block limit, so it can't grow further` : "This plan can't make more room"}. Set a smaller size for all rooms, ${at ? 'or use fewer rooms' : 'or try another style or variation'}.`);
    }
    if (short.length) {
      const at = short.some(e => (e.want.w > e.w && l.plot && l.plot[0] >= MAX_PLOT - 1) || (e.want.l > e.l && l.plot && l.plot[1] >= MAX_PLOT - 1));
      const one = short.length === 1, list = short.map(e => `${e.name}${e.bld ? "'s building" : ''} ${e.w} × ${e.l} (set ${e.want.w || e.w} × ${e.want.l || e.l})`).join(', ');
      w.push(`${short.length} sized room${one ? '' : 's'} came out smaller than set${on}: ${list}. ${at ? `The plot is at its ${MAX_PLOT}-block limit, so it can't grow to fit ${one ? 'it' : 'them'}` : `This plan can't make room for ${one ? 'it' : 'them'}`}. Make the size${one ? '' : 's'} smaller, ${at ? 'or use fewer rooms' : 'or try another style or variation'}.`);
    }
    if (rm.length) w.push(`${rm.length} room${rm.length > 1 ? 's' : ''} removed${on} to make space for room sizes you set (${[...new Set(rm.map(x => x.for))].join(', ')}): ${rm.map(x => x.name).join(', ')}. The plot is already at its ${MAX_PLOT}-block limit, so it can't grow instead. Make those sizes smaller to get the room${rm.length > 1 ? 's' : ''} back.`);
  });
  if (m.warnings && m.warnings.length) w.push(...m.warnings);
  // (a tomb's rooms are spread over its levels)
  const asked = S.rooms, got = m.tomb ? LAYS.reduce((n, l) => n + roomsOf(l), 0) : roomsOf(LAYS[0]);
  if (got + (LAYS[0].sizeRemoved || []).length < asked) w.push(`Only ${got} of ${asked} rooms fit at this size and style. Make the footprint bigger or the corridors narrower.`);
  if (m.moat && !m.water?.moat) w.push('The moat is dry: fill it with water yourself once the castle is built.');
  if (m.autoLights) w.push(`Added ${m.autoLights} extra floor light${m.autoLights > 1 ? 's' : ''}${m.roofLights ? ` (${m.roofLights} of them on roofs and terraces)` : ''} where the floor would otherwise be dark enough for mobs to spawn. They hide in the floor: the floor block there, glowbrushed, wherever it can be.`);
  const hall = hallRoom(LAYS, m);
  if (hall) w.push(`Machines up to ${hall.floor || hall.pit} blocks high fit on the pads ${hall.floor ? 'of the machine hall' : 'in the machine hall\'s pits'}${hall.floor && hall.pit ? `, and up to ${hall.pit} in its pits` : ''}.${m.crane ? ' The crane hangs lower, but only between the pads.' : ''}`);
  const p = progressIndex(S, cat);
  if (p >= 0) {
    const late = materials(m).filter(([b]) => needTier(cat, b) > p);
    // the blocks themselves (a block's shapes and glowing version count once)
    const blocks = [...new Map(late.filter(([b]) => (b.tier ?? 0) > p).map(([b]) => [`${b.id}:${b.meta}`, blockInfo(cat, { id: b.id, meta: b.meta })])).values()];
    if (blocks.length) w.push(`${blocks.length} block${blocks.length > 1 ? 's' : ''} in this build ${blocks.length > 1 ? 'are' : 'is'} past your progress (${S.progress}): ${blocks.slice(0, 6).map(b => `${b.label} (${tn(b.tier)})`).join(', ')}${blocks.length > 6 ? ` and ${blocks.length - 6} more` : ''}. Adapt to my tier, in Blocks, swaps them for ones you can make.`);
    if (late.some(([b]) => (b.tier ?? 0) <= p)) w.push(`Sloped shapes and glowing blocks${m.autoLights ? ' (the extra floor lights too)' : ''} are cut on the Architect's Sawbench, which needs ${tn(sawTier(cat))}. Until then, turn off Angled edges, untick Glowing on your blocks and use lights you can make.`);
  }
  if (st.dark && S.noLights) w.push(`No light sources: ${st.dark} floor spots are at light 7 or less, so mobs can spawn there. Turn on "Dark spots" in the Layers view to see them.`);
  else if (st.dark) w.push(`${st.dark} floor spots are dark enough for mobs to spawn. Turn on "Dark spots" in the Layers view to see them.`);
  return w;
}

// the light levels: a line of figures, and for each height above the floor the share of indoor air at light 8 or
// more ([height, percent, low]: low under 90)
export function lightLevels(st) {
  return {
    note: `Floor light: lowest ${st.min}, average ${st.mean.toFixed(1)}${st.sub ? ` (basement lowest ${st.sub.min})` : ''}. Mobs spawn at light 7 or less. Bars show the share of indoor air at light 8 or more, by height above the floor.`,
    bars: st.byHeight.map(([y, p]) => [y, p, p < 90]),
    min: st.min, dark: st.dark,
  };
}
