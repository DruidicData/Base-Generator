// The Blocks section as data, for the page and the in-game mod (MOD-PLAN.md phase 5): which parts of the base matter
// for a plan, their groups, the themes with the stage each needs, and the changes the section makes (a theme, a
// part's block). blocksForm(S, cat) gives all of it for a plan, ready to draw; materials(model) the blocks to gather.
import { STYLES } from './layout.js';
import { ROLES, GRADIENT_PARTS } from './build.js';
import { anyRoundRooms } from './settings.js';
import { presets, presetTier, adaptToTier } from './themes.js';
import { setProgress, canMake, nearest, FILTERS } from './colour.js';
import { blockInfo, blockKey, progressIndex } from './pipeline.js';
import { HALLS } from './yards.js';
import { tileVolume } from './detail.js';

// the eight parts a theme's strip shows
export const THEME_STRIP = ['wall', 'base', 'pillar', 'accent', 'floor', 'aisle', 'ceiling', 'light'];
// the parts in groups, as the Blocks panel lists them; parts in no group go under Other
export const PART_GROUPS = [
  ['Walls', ['wall', 'base', 'pillar', 'skirting', 'accent', 'frame', 'worn']],
  ['Floors and ceilings', ['floor', 'aisle', 'ceiling', 'spire']],
  ['Lights and glass', ['light', 'bar', 'trim', 'window', 'glass']],
  ['Stairs and basement', ['stairs', 'rail', 'subFloor', 'subWall']],
  ['Slopes and supports', ['slope', 'support', 'supportCap']],
  ['Outdoors', ['road', 'roadLine', 'sidewalk', 'yard', 'green', 'path', 'plaza', 'lampPost', 'streetLight']],
  ['Castle', ['portcullis', 'bridgeDeck', 'bridgeFrame', 'chain']],
];
const ROLE = Object.fromEntries(ROLES.map(r => [r.key, r]));

// whether a part's block matters for the current settings (the Blocks list shows only those)
export function roleShown(S, r) {
  const below = S.basement || (S.cryptLevels | 0) > 0 && S.style !== 'tomb';
  if (r.sub && !below) return false;
  if (r.stairs && !below && S.floors < 2) return false;
  if (r.shapes && !S.shapes) return false;
  if (r.overhang && (S.floors < 2 || !S.overhang)) return false;
  if (r.ground && !STYLES[S.style]?.district && !(S.perimeterWall && !STYLES[S.style]?.castle && ['yard', 'sidewalk'].includes(r.key)) && !(STYLES[S.style]?.factory && S.loadingDock !== false && !S.symmetric && r.key === 'yard')) return false;
  if (r.worn) return !!S.decay && !!STYLES[S.style]?.pyramid;
  if (r.spire && !STYLES[S.style]?.pyramid && S.roundRoof !== 'spire' && !S.bartizans && !(S.style === 'castle' && S.towerRoof === 'spire') && !['smooth', 'stepped'].includes(S.pyramidRoof)) return false;
  if (r.castle && !(S.style === 'castle' && S[r.castle] && (r.castle !== 'drawbridge' || S.moat))) return false;
  return true;
}

// what a part without a block of its own is built in
export const unsetText = (S, r) => r.worn ? 'The Base block' : !r.spire ? '—' : STYLES[S.style]?.pyramid ? 'The Slopes block' : 'Each room\'s accent colour';

// the shown parts in their groups: [[group name, [role, ...]], ...], empty groups left out
export function partGroups(S) {
  const grouped = new Set(PART_GROUPS.flatMap(([, ks]) => ks));
  const groups = [...PART_GROUPS, ['Other', ROLES.map(x => x.key).filter(k => !grouped.has(k))]];
  return groups.map(([name, keys]) => [name, keys.map(k => ROLE[k]).filter(x => x && roleShown(S, x))]).filter(([, rs]) => rs.length);
}

// pick a theme: its blocks for every part
export function useTheme(S, name, cat) {
  const p = presets(cat)[name];
  if (!p) return false;
  S.preset = name; S.paletteFrom = null; S.palette = p;
  return true;
}

// a part's block chosen by hand: the plan no longer follows a theme
export function setPart(S, key, ref) {
  if (!ROLE[key] || !ref || !ref.id) return false;
  S.palette[key] = ref;
  if (S.preset) S.paletteFrom = S.preset;                 // (what suits the theme still goes by it)
  S.preset = null;
  return true;
}

// the item a material row is gathered as: ArchitectureCraft shapes for shaped and glowing blocks
export const acId = p => p.glow ? 'ArchitectureCraft:shapeSE' : p.shape != null ? 'ArchitectureCraft:shape' : p.id;
// how a shaped or glowing block is made ('' for a plain block)
export const howTo = p => p.shape != null ? `${p.label.replace(/^.*\((.*)\)$/, '$1')} shapes cut from ${p.id}:${p.meta} on the Architect's Sawbench${p.glow ? ', then glowbrushed' : ''}`
  : p.glow ? `Square (Glow) shapes cut from ${p.id}:${p.meta} on the Architect's Sawbench, then glowbrushed` : '';
// ArchitectureCraft shapes and glowing blocks are cut on the Architect's Sawbench, so they need its tier too
export const sawTier = cat => cat.byKey.get(blockKey('ArchitectureCraft:sawbench', 0))?.tier ?? 2;
// the tier a material row needs: its block's, and the Sawbench's for a shape or a glowing block
export const needTier = (cat, p) => Math.max(p.tier ?? 0, p.shape != null || p.glow ? sawTier(cat) : 0);
// whether a gradient's part shows for the current settings
export function gradientShown(S, p) {
  const round = anyRoundRooms(S), roofed = round && !STYLES[S.style]?.tomb;
  if (p.key === 'towerWall') return round;
  if (p.key === 'dome') return roofed && S.roundRoof === 'dome';
  if (p.key === 'spire') return !!STYLES[S.style]?.pyramid || (roofed && S.roundRoof === 'spire') || ['smooth', 'stepped'].includes(S.pyramidRoof);
  return true;
}
// the blocks of the current choice (the parts' blocks, the gradients' steps, the rooms' colours) the player can't
// make yet: [{where, row}], empty when no progress is set. Adapt to my tier shows when there are any.
export function aboveTier(S, cat) {
  const p = progressIndex(S, cat);
  if (p < 0) return [];
  const info = r => blockInfo(cat, r), out = [];
  for (const r of ROLES) {
    if (!roleShown(S, r)) continue;
    const i = info(S.palette[r.key]);
    if (i && i.tier > p) out.push({ where: r.label, row: i });
  }
  for (const g of GRADIENT_PARTS) {
    const gr = S.gradients[g.key];
    if (!gr || !gradientShown(S, g)) continue;
    for (const st of gr.steps || []) { const i = info(st); if (i && i.tier > p) out.push({ where: `${g.label} gradient`, row: i }); }
  }
  for (const [room, ov] of Object.entries(S.roomOverrides || {}))
    for (const k of ['accent', 'bar']) { const i = ov[k] && info(ov[k]); if (i && i.tier > p) out.push({ where: room === HALLS ? 'Corridors' : room, row: i }); }
  return out;
}
// Adapt to my tier: every block past the player's progress swapped for one they can make, and the theme marked as
// adapted; gives the swaps ({from, to}: catalogue rows, to null when nothing stands in) and the note the page shows
export function adaptTheme(S, cat) {
  setProgress(progressIndex(S, cat));
  const swaps = adaptToTier(S, cat);
  if (S.preset) { S.paletteFrom = `${S.preset} for ${S.progress}`; S.preset = null; }
  return { swaps, note: adaptNote(swaps, cat) };
}
export function adaptNote(swaps, cat) {
  const tn = i => cat.tiers[i] || '?';
  const done = swaps.filter(w => w.to), none = swaps.filter(w => !w.to);
  return (done.length ? `Swapped ${done.map(w => `${w.from.label} (${tn(w.from.tier)}) for ${w.to.label} (${tn(w.to.tier)})`).join('; ')}.` : '') +
    (none.length ? ` Nothing you can make yet stands in for ${none.map(w => w.from.label).join(', ')}.` : '') + ' Undo goes back.';
}
// the blocks a detailed block is cut from, with the share of a full block each takes (a block cuts into 4,096 tiles)
const cutFrom = p => p.detail.map(d => [d.block, tileVolume(d) / 4096]);
// one row per block and shape, most first: slopes facing different ways count together, and the blocks that
// LittleTiles are cut from by their volume, added to the whole blocks and rounded up
export function materials(m) {
  const rows = new Map(), cut = new Map();
  m.pal.forEach((p, i) => {
    if (!p || !m.counts[i]) return;
    if (p.detail) {
      for (const [b, v] of cutFrom(p)) { const k = `${b.id}|${b.meta}|false|`, c = cut.get(k) || [{ ...b, ...(b.dye != null && { color: 'ffffff' }), glow: false, shape: null }, 0]; c[1] += v * m.counts[i]; cut.set(k, c); }
      return;
    }
    if (p.as) p = p.as;                              // (a block of another mod, listed as the item it is put down with)
    const k = `${p.id}|${p.meta}|${p.glow}|${p.shape ?? ''}${p.look || p.label?.startsWith('Catwalk') ? p.label : ''}`;
    if (rows.has(k)) rows.get(k)[1] += m.counts[i]; else rows.set(k, [p, m.counts[i]]);
  });
  for (const [k, [b, v]] of cut) { const n = Math.ceil(v - 1e-9); if (rows.has(k)) rows.get(k)[1] += n; else rows.set(k, [b, n]); }
  return [...rows.values()].sort((a, b) => b[1] - a[1]);
}

// the materials list as the Export section shows it: each row's item, count, stacks and the stage it needs
export function materialRows(m, S, cat) {
  const prog = progressIndex(S, cat), rows = materials(m);
  return {
    total: rows.reduce((a, [, n]) => a + n, 0), stacks: Math.ceil(rows.reduce((a, [, n]) => a + n / 64, 0)),
    rows: rows.map(([p, n]) => { const t = needTier(cat, p); return { label: p.label, id: p.id, meta: p.meta | 0, glow: !!p.glow, shape: p.shape ?? null,
      item: acId(p), color: p.color, count: n, stacks: +(n / 64).toFixed(1), tier: t, tierName: cat.tiers[t] || '?', above: prog >= 0 && t > prog, note: howTo(p) }; }),
  };
}
// a block as the Blocks section shows it: its name, stage, colour, and whether the player can make it yet
function shown(cat, ref, prog) {
  const i = blockInfo(cat, ref);
  if (!i) return null;
  return { id: i.id, meta: i.meta | 0, glow: !!i.glow, label: i.label, color: i.color, tier: i.tier | 0,
    tierName: cat.tiers[i.tier | 0] || '?', above: prog >= 0 && (i.tier | 0) > prog };
}

// the Blocks section for a plan, ready to draw: the theme in use and its strip, every theme with the stage its
// blocks need (above: past the player's progress), and the shown parts in their groups with their blocks
export function blocksForm(S, cat) {
  const prog = progressIndex(S, cat), all = presets(cat);
  const tierOf = name => presetTier(cat, name);
  return {
    theme: S.preset || (S.paletteFrom ? `${S.paletteFrom}, changed` : 'Custom blocks'),
    preset: S.preset || null,
    tier: S.preset ? cat.tiers[tierOf(S.preset)] || '?' : '',
    strip: THEME_STRIP.map(k => shown(cat, S.palette[k], prog)),
    themes: Object.keys(all).map(name => ({ name, tier: tierOf(name), tierName: cat.tiers[tierOf(name)] || '?',
      above: prog >= 0 && tierOf(name) > prog, chosen: name === S.preset, strip: THEME_STRIP.map(k => shown(cat, all[name][k], prog)) })),
    adapt: (above => above.length ? { blocks: new Set(above.map(a => `${a.row.id}:${a.row.meta}`)).size,
      labels: [...new Set(above.map(a => `${a.row.label} (${cat.tiers[a.row.tier] || '?'})`))] } : null)(aboveTier(S, cat)),
    groups: partGroups(S).map(([label, rs]) => ({ label, parts: rs.map(r => ({ key: r.key, label: r.label, hint: r.hint,
      block: shown(cat, S.palette[r.key], prog), none: unsetText(S, r) })) })),
  };
}

// ---------------------------------------------------------------- the block picker
// the filters the picker starts with in its colour search (the page keeps the player's choice while it is open)
export const finderFilters = () => ({ ...Object.fromEntries(FILTERS.map(f => [f.key, false])), known: true, tier: true });
// how close a colour match is, in words a player can use
export const closeness = d => d < 0.02 ? 'same colour' : d < 0.045 ? 'very close' : d < 0.08 ? 'close' : d < 0.14 ? 'near' : 'far';
// a block's tags in the picker: [text, kind], kind m (match), t (stage), l (light) or ''
export function blockTags(cat, r, d) {
  const tn = i => cat.tiers[i] || '?', out = [];
  if (d != null) out.push([closeness(d), 'm']);
  out.push(canMake(r) ? [tn(r.tier), 't'] : [`needs ${tn(r.tier)}`, 't above']);
  if (r.light) out.push([`light ${r.light}`, 'l']);
  if (r.flags & 1) out.push(['glass', '']);
  if (r.flags & 8) out.push(['looks lit, no light', '']);
  if (r.flags & 4) out.push(['not a full block', '']);
  if (r.flags & 2) out.push(['colour approx.', '']);
  if (r.flags & 16) out.push(['tile entity', '']);
  if (r.flags & 32) out.push(['sides differ', '']);
  return out;
}
// the picker's list: blocks whose name, mod or id has every word looked for, or the nearest to a colour that pass
// the filters; group -1 for every group. Gives the rows shown ({row, d}), how many in all, and the count line.
export function pickList(S, cat, { mode = 'name', q = '', group = -1, hex = '15808f', on = finderFilters(), limit = 200 } = {}) {
  setProgress(progressIndex(S, cat));
  let res, count;
  if (mode === 'colour') {
    const rows = group < 0 ? cat.rows : cat.rows.filter(r => r.group === group);
    res = nearest(hex, rows, limit + 1, on);
    count = `nearest to #${hex}`;
  } else {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    res = cat.rows.filter(r => (group < 0 || r.group === group) && words.every(w => r.q.includes(w))).map(row => ({ row }));
    count = `${res.length.toLocaleString()} blocks`;
  }
  return { shown: res.slice(0, limit), total: res.length, count };
}
// the picker's list for the mod, ready to draw: the groups, the filters, and each row's stage and tags
export function pickForm(S, cat, opts = {}) {
  const { shown, total, count } = pickList(S, cat, opts), tn = i => cat.tiers[i] || '?';
  return {
    count, total, more: Math.max(0, total - (opts.limit ?? 200)), groups: cat.groups, on: opts.on || finderFilters(),
    filters: FILTERS.filter(f => f.key !== 'tier' || progressIndex(S, cat) >= 0).map(f => ({ key: f.key, label: f.label, hint: f.hint })),
    rows: shown.map(({ row: r, d }) => ({ id: r.id, meta: r.meta, label: r.label, color: r.color, light: r.light | 0, glass: !!(r.flags & 1),
      tier: r.tier, can: canMake(r), title: `${tn(r.tier)}${r.via ? `: ${r.via}` : ''}${canMake(r) ? '' : ` (past your progress, ${S.progress})`}`,
      tags: blockTags(cat, r, d) })),
  };
}
