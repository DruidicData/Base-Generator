// Blocks of two small mods that GTNH has, as the planner sets them down: the Catwalks mod's gratings and columns, and Modern Markings' floor paint.
// Each is a real block with its way round in its metadata, not fine detail, so it takes no tiles. `look`: the boxes the page draws for it, as detail.js
// has them, since none of them fills its block. Plain JavaScript, no browser APIs: the in-game mod runs it too.

// ---- the Catwalks mod. A catwalk is a grating at the very bottom of its block with a railing on each side that is not open: it stands in the block
// over the one a deck of the planner's own fills. Bits of its metadata: the sides without a railing. Mobs never spawn on one (its top is not solid).
const OPEN = { N: 8, S: 4, W: 2, E: 1 }, STEEL = { color: '34363a', tile: -1, light: 0, flags: 0 }, DARK = { ...STEEL, color: '1e1f22' }, YELLOW = { ...STEEL, color: 'e8b413' }, GLOW = { ...STEEL, color: 'ffe7a6', light: 12 };
// bare: its railings only, without the grating
export const catwalkId = (lit, tape, bare) => `catwalks:catwalk_${lit ? 'lit' : 'unlit'}${bare ? '_nobottom' : ''}${tape ? '_tape' : ''}`;
// railed: the sides that have a railing
export const catwalkMeta = railed => Object.entries(OPEN).reduce((m, [s, b]) => railed.includes(s) ? m : m | b, 0);
export const COLUMN = 'catwalks:support_column';
function catwalkLook(id, meta) {
  const lit = /_lit/.test(id), tape = /_tape/.test(id), out = [], put = (block, ...box) => out.push({ box, block });
  if (!/_nobottom/.test(id)) for (let i = 0; i < 16; i += 3) { put(DARK, i, 0, 0, i + 1, 1, 16); put(STEEL, 0, 0, i, 16, 1, i + 1); }
  for (const s of 'NSWE') {
    if (meta & OPEN[s]) continue;
    const at = (a, b, y0, y1, block) => s === 'N' ? put(block, a, y0, 0, b, y1, 1) : s === 'S' ? put(block, a, y0, 15, b, y1, 16) : s === 'W' ? put(block, 0, y0, a, 1, y1, b) : put(block, 15, y0, a, 16, y1, b);
    at(0, 1, 1, 14, STEEL); at(15, 16, 1, 14, STEEL); at(1, 15, 7, 8, STEEL);
    if (tape) for (let i = 0; i < 16; i += 2) at(i, i + 2, 14, 16, i % 4 ? DARK : YELLOW); else at(0, 16, 14, 16, DARK);
    if (lit) for (const i of [3, 8, 12]) at(i, i + 1, 13, 14, GLOW);
  }
  return out;
}
function columnLook() {
  const out = [], put = (...box) => out.push({ box, block: STEEL });
  for (const a of [4, 11]) for (const b of [4, 11]) put(a, 0, b, a + 1, 16, b + 1);
  for (const y of [0, 8]) for (const e of [4, 11]) { put(5, y, e, 11, y + 1, e + 1); put(e, y, 5, e + 1, y + 1, 11); }
  return out;
}

// ---- Modern Markings: paint on the block under it. Its metadata is the way the top of its picture points
const WAY = { N: 0, E: 1, W: 2, S: 3 }, TURN = [0, 1, 3, 2];
export const markId = name => `modernmarkings:tile.floor_marking_${name}`;
export const markMeta = way => WAY[way] ?? 0;
const isMark = id => id.startsWith('modernmarkings:tile.floor_marking_');

// The way two marks turn a corner: `turn` has its lines along the top of its picture and the side before it, going clockwise
const BEFORE = { N: 'W', E: 'N', S: 'E', W: 'S' };
export const cornerWay = (a, b) => BEFORE[a] === b ? a : b;
// The paint on a factory's hall floor, in the hall's own frame (f: what the builder knows of it, docks: the first cells across of its loading
// doorways): put(u, v, mark, way, way2), the ways being 'u+', 'u-', 'v+', 'v-'. Lines round every machine bay, hazard lines round a pit, a dashed lane with
// arrows down each walk, and at a loading doorway a keep-clear patch inside and a lane across the yard
export function hallMarks(f, docks, put) {
  const n = f.pad, c = f.paint;
  f.pads.forEach(([u0, v0], i) => {
    const pit = f.pits.includes(i), e = pit ? 2 : 1, line = pit ? 'yellow_hazardline' : `${c}_singleline`, lo = -e, hi = n - 1 + e;
    for (let q = pit ? lo + 1 : 0; q < n + (pit ? 1 : 0); q++) { const [a, b] = pit ? ['u+', 'u-'] : ['u-', 'u+'], [d, g] = pit ? ['v+', 'v-'] : ['v-', 'v+']; put(u0 + lo, v0 + q, line, a); put(u0 + hi, v0 + q, line, b); put(u0 + q, v0 + lo, line, d); put(u0 + q, v0 + hi, line, g); }
    if (!pit) for (const [u, a] of [[lo, 'u-'], [hi, 'u+']]) for (const [v, b] of [[lo, 'v-'], [hi, 'v+']]) put(u0 + u, v0 + v, `${c}_turn`, a, b);
  });
  const a = f.frames[0], b = f.frames[f.frames.length - 1];
  for (let r = 1; r < f.rows; r++) { const v = f.gw + r * (n + 2 + f.walk), m = v - (f.walk + 1) / 2; if (m % 1) continue; for (let u = a + 1; u < b; u++) { const k = Math.min(u - a, b - u); if (k % 12 === 2) put(u, m, `${c}_arrow`, r % 2 ? 'u+' : 'u-'); else if (k % 3) put(u, m, `${c}_lane`, 'u+'); } }
  for (const v of docks) {
    for (let u = 0; u < 2; u++) for (let q = 0; q < 5; q++) put(u, v + q, 'yellow_stripes', 'u+');
    for (let u = -3; u >= -f.yard; u--) { put(u, v, `${c}_singleline`, 'v-'); put(u, v + 4, `${c}_singleline`, 'v+'); if (u === -4) put(u, v + 2, `${c}_arrow`, 'u+'); }
  }
}

// how a block of these looks with this metadata, or null for any other block
export function lookOf(p) {
  if (!p?.id) return null; const m = p.meta | 0;
  if (p.id.startsWith('catwalks:catwalk_')) return catwalkLook(p.id, m);
  if (p.id === COLUMN) return columnLook();
  return isMark(p.id) ? [{ box: [0, 0, 0, 16, 1, 16], block: { color: p.color, tile: p.tile ?? -1, light: 0, flags: 1, flat: true, turn: TURN[m & 3] } }] : null;
}
// one of them, ready to set down: row: its line of the block list
export const modBlock = (row, meta = 0) => { const p = { ...row, meta, label: row.label.replace(/ \(meta \d+\)$/, ''), flags: (row.flags | 0) | 5, fixed: true };
  // (a lit or taped catwalk is a plain one with a rope light or caution tape put on it by hand)
  const more = [/_lit/.test(p.id) && 'a Rope Light', /_tape/.test(p.id) && 'Caution Tape', /_nobottom/.test(p.id) && 'its floor cut out with a Blowtorch'].filter(Boolean);
  if (p.id.startsWith('catwalks:catwalk_')) p.as = { id: catwalkId(), meta: 0, label: `Catwalk${more.length ? ` (with ${more.join(' and ')})` : ''}`, color: row.color, tier: 2, flags: 0, light: 0 };
  return { ...p, look: lookOf(p) }; };
// turned a quarter clockwise from above
const CW = { 8: 1, 1: 4, 4: 2, 2: 8 }, MARK_CW = [1, 3, 0, 2];
export function turnMod(p) {
  const m = p.meta | 0, meta = p.id.startsWith('catwalks:catwalk_') ? [8, 4, 2, 1].reduce((a, b) => m & b ? a | CW[b] : a, 0) : isMark(p.id) ? MARK_CW[m & 3] : p.id === COLUMN && m ? 3 - m : m;
  const q = { ...p, meta }; return { ...q, look: lookOf(q) };
}
// all of them the builder may ask for
export const MOD_BLOCKS = [...[0, 1].flatMap(tape => [catwalkId(0, tape), catwalkId(1, tape), catwalkId(0, tape, 1)]), COLUMN,
  ...['yellow', 'white'].flatMap(c => ['singleline', 'turn', 'arrow', 'lane'].map(k => markId(`${c}_${k}`))), markId('yellow_hazardline'), markId('yellow_stripes')];
// where the picture of a mark lies on its block: a point (x, z) of it as the picture's own (0 to 1), turned by `turn` quarter turns
export const markUV = (x, z, turn) => { for (let i = 0; i < (turn & 3); i++) [x, z] = [z, 1 - x]; return [x, z]; };
