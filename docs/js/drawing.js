// The pattern you draw yourself (DETAIL-PLAN.md section 31): 16 by 16 pixels, each one of 32 inks, and how it is written as text.
import { OWN_INKS } from './detail.js';

// the details that can show a drawing (their choice 'own'), each with one of its own: floorBorder's is the setting floorBorderDrawing
export const DRAWN = ['floorBorder', 'medallions', 'wallPanels', 'bandPattern', 'ceilingPattern', 'outsidePattern'];
export const drawingKey = k => `${k}Drawing`;
export const DRAWINGS = DRAWN.map(drawingKey);
// plans once had one drawing for all of them (ownPattern): each of them gets it. Changes S.
export function splitDrawing(S) {
  if (isDrawing(S.ownPattern)) for (const k of DRAWINGS) if (!S[k]) S[k] = S.ownPattern;
  delete S.ownPattern;
}
// ink 0 is the block itself, 1 the patterns' colour (from the theme), 2 the room's light colour, and from 3 on the colours of its own
export const INKS = [
  { name: 'Erase', hint: 'Back to the block itself', color: '', glow: false },
  { name: 'Theme', hint: "A block of the theme's, or the Colour of the patterns", color: '1c1f22', glow: false },
  { name: 'Room light', hint: "Glows in the colour of each room's light bars", color: '38d8f0', glow: true },
  ...OWN_INKS.map(({ name, color, glow }) => ({ name: glow ? `${name}, glowing` : name, hint: '', color, glow })),
];
// As text: 3 pixels a letter while it has only the first inks (86 letters), else 6 pixels to 5 letters (215).
// None of the letters means anything in a picture's name (hud.js).
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.~', SHORT = 86, LONG = 215;
const at = (px, i) => px[i] || 0;
export function drawingText(px) {
  let s = '';
  if (!px.some(k => k > 2)) { for (let i = 0; i < 256; i += 3) s += ABC[at(px, i) | at(px, i + 1) << 2 | at(px, i + 2) << 4]; return s; }
  for (let i = 0; i < 256; i += 6) { let n = 0; for (let j = 5; j >= 0; j--) n = n << 5 | at(px, i + j); for (let j = 0; j < 5; j++) s += ABC[n >> 6 * j & 63]; }
  return s;
}
// (the one there is before anything is drawn: a diamond in a frame)
const START = Array.from({ length: 256 }, (_, i) => { const u = Math.abs((i & 15) - 7.5), v = Math.abs((i >> 4) - 7.5), d = u + v, m = Math.max(u, v); return d < 3 || d > 5 && d < 8 && m < 6 ? (d < 3 ? 2 : 1) : m > 6 && m < 7 && Math.min(u, v) > 3 ? 1 : 0; });
export const isDrawing = s => typeof s === 'string' && (s.length === SHORT || s.length === LONG) && /^[0-9A-Za-z.~]+$/.test(s);
export function drawingPixels(s) {
  if (!isDrawing(s)) return START.slice();
  if (s.length === SHORT) return Array.from({ length: 256 }, (_, i) => (ABC.indexOf(s[(i / 3) | 0]) >> 2 * (i % 3) & 3) % 3);
  return Array.from({ length: 256 }, (_, i) => { let n = 0; for (let j = 4; j >= 0; j--) n = n << 6 | ABC.indexOf(s[5 * ((i / 6) | 0) + j]); return n >> 5 * (i % 6) & 31; });
}
// its name in a picture's kind
export const ownKind = (cfg, k) => `own:${drawingOf(cfg[drawingKey(k)])}`;
export const drawingOf = s => isDrawing(s) ? s : drawingText(START);
// a letter for each pixel, as the mod's grid has it, and back: a setting may be given either way
export const drawingGrid = s => drawingPixels(s).map(k => ABC[k]).join('');
export const fromGrid = s => /^[0-9A-V]{256}$/.test(s) ? drawingText([...s].map(c => ABC.indexOf(c))) : s;
export const inkLetter = k => ABC[k];
