// The Blocks section as data, for the page and the in-game mod (MOD-PLAN.md phase 5): which parts of the base matter
// for a plan, their groups, the themes with the stage each needs, and the changes the section makes (a theme, a
// part's block). blocksForm(S, cat) gives all of it for a plan, ready to draw; materials(model) the blocks to gather.
import { STYLES } from './layout.js';
import { ROLES } from './build.js';
import { presets, presetTier, adaptToTier } from './themes.js';
import { setProgress } from './colour.js';
import { blockInfo, blockKey, progressIndex } from './pipeline.js';

// the eight parts a theme's strip shows
export const THEME_STRIP = ['wall', 'base', 'pillar', 'accent', 'floor', 'aisle', 'ceiling', 'light'];
// the parts in groups, as the Blocks panel lists them; parts in no group go under Other
export const PART_GROUPS = [
  ['Walls', ['wall', 'base', 'pillar', 'skirting', 'accent', 'frame']],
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
  if (r.sub && !S.basement) return false;
  if (r.stairs && !S.basement && S.floors < 2) return false;
  if (r.shapes && !S.shapes) return false;
  if (r.overhang && (S.floors < 2 || !S.overhang)) return false;
  if (r.ground && !STYLES[S.style]?.district && !(S.perimeterWall && !STYLES[S.style]?.castle && ['yard', 'sidewalk'].includes(r.key))) return false;
  if (r.spire && S.roundRoof !== 'spire' && !S.bartizans && !(S.style === 'castle' && S.towerRoof === 'spire')) return false;
  if (r.castle && !(S.style === 'castle' && S[r.castle] && (r.castle !== 'drawbridge' || S.moat))) return false;
  return true;
}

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
// one row per block and shape, most first: slopes facing different ways count together
export function materials(m) {
  const rows = new Map();
  m.pal.forEach((p, i) => {
    if (!p || !m.counts[i]) return;
    const k = `${p.id}|${p.meta}|${p.glow}|${p.shape ?? ''}`;
    if (rows.has(k)) rows.get(k)[1] += m.counts[i]; else rows.set(k, [p, m.counts[i]]);
  });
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
    theme: S.preset || (S.paletteFrom ? `${S.paletteFrom}, new palette` : 'Custom blocks'),
    preset: S.preset || null,
    tier: S.preset ? cat.tiers[tierOf(S.preset)] || '?' : '',
    strip: THEME_STRIP.map(k => shown(cat, S.palette[k], prog)),
    themes: Object.keys(all).map(name => ({ name, tier: tierOf(name), tierName: cat.tiers[tierOf(name)] || '?',
      above: prog >= 0 && tierOf(name) > prog, chosen: name === S.preset, strip: THEME_STRIP.map(k => shown(cat, all[name][k], prog)) })),
    groups: partGroups(S).map(([label, rs]) => ({ label, parts: rs.map(r => ({ key: r.key, label: r.label, hint: r.hint,
      block: shown(cat, S.palette[r.key], prog), none: r.spire ? 'Each room\'s accent colour' : '—' })) })),
  };
}
