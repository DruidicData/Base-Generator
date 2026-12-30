// The letters on signs, boards and lists, in sixteenths of a block. Five high they are drawn dot by dot; taller ones are drawn
// from strokes, so they keep even strokes and cut corners at any height, plain or with serifs. Plain JavaScript, no browser
// APIs: the in-game mod runs it too.

// ---------------------------------------------------------------- five high: each row's pixels as bits, top first
const SMALL = {};
const small = (w, s) => { for (const g of s.split(' ')) SMALL[g[0]] = { w, rows: w > 3 ? g.slice(2).split(',').map(Number) : [...g.slice(1)].map(Number) }; };
small(3, 'A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 O25552 P65644 Q25563 R65655 S34216 T72222 U55557 V55552 X55255 Y55222 Z71247');
small(3, '075557 126227 271747 371717 455711 574717 674757 771122 875757 975717 -00700 &25253 /11244 (12221 )42224 +02720 ?71202 %51245');
small(4, 'N:9,13,11,9,9'); small(5, 'M:17,27,21,17,17 W:17,17,21,27,17');
small(1, ".00001 '11000 :01010 !11101"); small(2, ',00012');

// ---------------------------------------------------------------- taller: strokes through points, across 0 to 4 and down 0 to 8, * for a corner cut off
// (then the letter's width, as a part of its height; 0 for a single stroke)
const RING = '04,00*,40*,48*,08*,04';
const STROKES = {
  A: ['08,00*,40*,48 04,44'], B: ['00,08 00,40*,44*,04 04,44*,48*,08'], C: ['42,40*,00*,08*,48*,46'], D: ['00,40*,48*,08,00'], E: ['40,00,08,48 04,34', 0.56], F: ['40,00,08 04,34', 0.56],
  G: ['42,40*,00*,08*,48*,44,24'], H: ['00,08 40,48 04,44'], I: ['00,08', 0], J: ['40,48*,08*,06', 0.56], K: ['00,08 40,04,48'], L: ['00,08,48', 0.54], M: ['08,00,25,40,48', 0.86],
  N: ['08,00,48,40', 0.7], O: [RING], P: ['08,00,40*,44*,04'], Q: ['04,00*,40*,48,08*,04 25,48'], R: ['08,00,40*,44*,04 24,48'], S: ['41,40*,00*,04*,44*,48*,08*,07'], T: ['00,40 20,28'], U: ['00,08*,48*,40'],
  V: ['00,28,40', 0.68], W: ['00,08,23,48,40', 0.86], X: ['00,48 40,08'], Y: ['00,24,40 24,28', 0.68], Z: ['00,40,08,48'],
  0: [RING, 0.52], 1: ['02,20,28 08,48', 0.5], 2: ['01,00*,40*,44*,04*,08,48', 0.6], 3: ['01,00*,40*,44*,14 14,44*,48*,08*,07', 0.6], 4: ['00,05,45 40,48', 0.6], 5: ['40,00,04,44*,48*,08*,07', 0.6],
  6: ['41,40*,00*,08*,48*,44*,04', 0.6], 7: ['00,40,42,28', 0.6], 8: ['02,00*,40*,44*,04*,02 06,04*,44*,48*,08*,06', 0.6], 9: ['07,08*,48*,40*,00*,04*,44', 0.6],
  '-': ['04,44', 0.42], '&': ['48,02,00*,30*,32,05,08*,28*,45', 0.7], '/': ['40,08', 0.5], '(': ['40,02,06,48', 0.36], ')': ['00,42,46,08', 0.36], '+': ['04,44 22,26', 0.56], '%': ['40,08 00,01 47,48', 0.6], '?': ['01,00*,40*,44*,24,25 28,28', 0.6],
  '.': ['08,08', 0], "'": ['00,02', 0], ':': ['03,03 07,07', 0], '!': ['00,05 08,08', 0], ',': ['07,08', 0],
};
// (a letter with serifs that is not the plain one with feet)
const SERIF = { A: ['08,20,48 15,35', 0.74], J: ['30,38*,08*,06', 0.56], 1: ['02,20,28', 0.5] };
const NO_FEET = /[^A-PR-Z147]/;
// Ten high, where strokes two thick would fill these in or their feet would meet: drawn dot by dot, a row of each at a time (the first plain, the second with serifs)
const TEN = [
  { G: '..##../.####./######/##..../##..../##.###/##.###/######/.####./..##..', 8: '..##../.####./##..##/##..##/.####./.####./##..##/##..##/.####./..##..' },
  { A: '...###.../...###.../..##.##../..##.##../..##.##../.##...##./.#######./.##...##./.##...##./####.####',
    G: '..###../.##.##./##...##/##...../##...../##..###/##...##/##...##/.##.##./..###..',
    H: '####.####/.##...##./.##...##./.##...##./.#######./.#######./.##...##./.##...##./.##...##./####.####',
    K: '####.####/.##...##./.##..##../.##.##.../.####..../.####..../.##.##.../.##..##../.##...##./####.####',
    R: '#######../.##..###./.##...##./.##..###./.######../.####..../.##.##.../.##..##../.##...##./####.####',
    U: '####.####/.##...##./.##...##./.##...##./.##...##./.##...##./.##...##./.###.###./..#####../...###...' },
];

const { abs, round, max, min, hypot } = Math, made = new Map();
function glyph(c, h, serif) {
  serif = serif && /[A-Z0-9]/.test(c);
  const key = `${c}${h}${serif}`;
  if (made.has(key)) return made.get(key);
  const dots = h === 10 && TEN[serif ? 1 : 0][c];
  if (dots) { const rows = dots.split('/'), g = { w: rows[0].length, on: new Set(rows.flatMap((r, y) => [...r].flatMap((q, x) => q === '#' ? [x * 128 + y] : []))) }; made.set(key, g); return g; }
  const [paths, part = 0.62] = serif && SERIF[c] || STROKES[c], t = max(2, round(h * 0.17)), th = serif ? max(1, round(t * 0.6)) : t, w = part ? max(t + 2, round(h * part)) : t, cut = max(1, round(h * 0.15)), corners = [];
  const e = serif && !NO_FEET.test(c) ? max(1, t >> 1) : 0, on = new Set(), put = (x, y) => { if (y >= 0 && y < h) on.add(`${x},${y}`); };
  const fill = (x0, y0, x1, y1) => { for (let y = round(y0); y < round(y1); y++) for (let x = round(x0); x < round(x1); x++) put(x, y); };
  for (const path of paths.split(' ')) {
    const pts = path.split(',').map(q => ({ x: round(q[0] / 4 * (w - t)) + t / 2, y: round(q[1] / 8 * (h - th)) + th / 2, cut: q[2] === '*', q })), n = pts.length;
    const upright = (a, b) => b && a.x === b.x && a.y !== b.y;
    // (a cut corner is always a square one: its outside is cut off, and its inside filled to match)
    pts.forEach((a, i) => { if (a.cut) { const near = [pts[i - 1], pts[i + 1]]; corners.push([a.x, a.y, Math.sign(near.reduce((m, b) => m + b.x - a.x, 0)), Math.sign(near.reduce((m, b) => m + b.y - a.y, 0))]); } });
    for (let i = 1; i < n; i++) {
      const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y, l = hypot(dx, dy);
      if (abs(dx) < 1e-9) { const [u, d] = dy < 0 ? [b, a] : [a, b]; fill(a.x - t / 2, u.y - th / 2, a.x + t / 2, d.y + th / 2); continue; }
      if (abs(dy) < 1e-9) { const [u, d] = dx < 0 ? [b, a] : [a, b]; fill(u.x - t / 2, a.y - th / 2, d.x + t / 2, a.y + th / 2); continue; }
      const half = (t * abs(dy) + th * abs(dx)) / l / 2;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x + 0.5 - a.x, v = y + 0.5 - a.y, along = (u * dx + v * dy) / l; if (abs(u * dy - v * dx) / l <= half + 0.05 && along > -0.4 - t / 2 && along < l + 0.4 + t / 2) put(x, y); }
    }
    // feet: at the top and bottom of each upright stroke, and of a slanted one that ends there
    if (e) pts.forEach((a, i) => {
      const loose = i === 0 || i === n - 1, foot = a.q[1] === '0' || a.q[1] === '8', beside = [pts[i - 1], pts[i + 1]].filter(Boolean);
      if (!a.cut && foot && beside.some(b => upright(a, b) || loose && a.y !== b.y)) fill(a.x - t / 2 - e, a.y - th / 2, a.x + t / 2 + e, a.y + th / 2);
      // (and a short stroke down from the end of a level one)
      if (loose && foot && beside.some(b => a.y === b.y)) { const x = a.x + (a.q[0] === '0' ? -t / 2 : t / 2 - th), l = round(h * 0.2), up = a.q[1] === '8'; fill(x, up ? h - l : 0, x + th, up ? h : l); }
    });
  }
  for (const [x, y, dx, dy] of corners) for (let i = 0; i < cut; i++) for (let j = 0; i + j < cut; j++) on.delete(`${dx > 0 ? x - t / 2 + i : x + t / 2 - 1 - i},${dy > 0 ? y - th / 2 + j : y + th / 2 - 1 - j}`);
  for (const [x, y, dx, dy] of corners) for (let i = 0; i < cut - 1; i++) for (let j = 0; i + j < cut - 1; j++) put(dx > 0 ? x + t / 2 + i : x - t / 2 - 1 - i, dy > 0 ? y + th / 2 + j : y - th / 2 - 1 - j);
  const cells = [...on].map(q => q.split(',').map(Number)), x0 = min(...cells.map(q => q[0])), x1 = max(...cells.map(q => q[0])), g = { w: x1 - x0 + 1, on: new Set(cells.map(([x, y]) => (x - x0) * 128 + y)) };
  made.set(key, g);
  return g;
}

// ---------------------------------------------------------------- text
// what of a name can be written: capitals, digits and common marks
export const cleanName = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[’‘]/g, "'").replace(/[–—_]/g, '-').replace(/\s+/g, ' ').split('').filter(c => c === ' ' || SMALL[c]).join('').trim();
const gap = (h, serif) => h < 6 ? 1 : max(1, round(h * (serif ? 0.1 : 0.17))), space = h => h < 6 ? 2 : round(h * 0.3);
const wide = (c, h, serif) => c === ' ' ? space(h) : h < 6 ? SMALL[c].w : glyph(c, h, serif).w;
export const textWidth = (s, h = 5, serif = false) => [...s].reduce((n, c) => n + wide(c, h, serif) + gap(h, serif), 0) - gap(h, serif);
// is there ink in column x, row y (from the top) of a text h high?
export const pixel = (s, x, y, h = 5, serif = false) => {
  for (const c of s) {
    const w = wide(c, h, serif);
    if (x < 0) return false;
    if (x < w) return c !== ' ' && (h < 6 ? !!(SMALL[c].rows[y] >> (w - 1 - x) & 1) : glyph(c, h, serif).on.has(x * 128 + y));
    x -= w + gap(h, serif);
  }
  return false;
};
// serifs suit stone, timber and magic; the rest gets plain letters
export const serifFor = (theme, style) => /tomb$|temple|castle|keep|timber|nether|arcane|alchemist|brass|steam|brick foundry/i.test(theme || '') || /^(castle|pyramid|necropolis)$/.test(style || '');

const compass = s => s.replace(/\b(NORTH|SOUTH)[- ]?(EAST|WEST)\b/g, (_, a, b) => a[0] + b[0]);
// a name no wider than `most`, five high: whole if it fits, then with NW for NORTH-WEST, then without its last words; only a single long word is cut
export function shorten(name, most) {
  let s = name;
  if (textWidth(s) > most) s = compass(s);
  while (textWidth(s) > most && s.includes(' ')) s = s.slice(0, s.lastIndexOf(' ')).replace(/[ ,&/(+-]+$/, '');
  while (textWidth(s) > most && s.length > 1) s = s.slice(0, -1);
  return s;
}
// The names a list of `cols` blocks shows, nearest first, in one column or two: [{ s, x (of its arrow), row, …}]. A second column only where every
// name in both fits whole.
export const LIST_ROWS = 4;
const EDGE = 5, RIGHT = 6, ARROW = 7, BETWEEN = 5;
export const listWidth = names => EDGE + ARROW + max(0, ...names.map(s => textWidth(compass(s)))) + RIGHT;
export function fillList(list, cols, down, two) {
  const W = 16 * cols, once = l => l.filter((q, i) => l.findIndex(o => o.s === q.s) === i), all = once(list.map(q => ({ ...q, s: compass(q.s) })));
  if (two && all.length > down) for (let n = min(all.length, 2 * down); n > down; n--) {
    const x = EDGE + ARROW + max(...all.slice(0, down).map(q => textWidth(q.s))) + BETWEEN;
    if (x + ARROW + max(...all.slice(down, n).map(q => textWidth(q.s))) + RIGHT <= W) return all.slice(0, n).map((q, i) => ({ ...q, x: i < down ? EDGE : x, row: i % down }));
  }
  // (NW for NORTH-WEST in all of them or in none)
  const room = W - EDGE - ARROW - RIGHT, whole = once(list).slice(0, down).every(q => textWidth(q.s) <= room);
  return once(list.map(q => ({ ...q, s: shorten(whole ? q.s : compass(q.s), room) }))).slice(0, down).map((q, row) => ({ ...q, x: EDGE, row }));
}
// The boards a name can have, the best first: { n, rows (blocks wide and high), emblem (is there one?), lines (hud.js board): { s, x, y, h, serif } }.
// Two high with large letters if it fits on 4 blocks (NORTH-WEST as NW if it must be), else one high, with small letters if need be; a name too long for
// that loses its last words or letters.
export function layOut(name, serif = false) {
  const words = name.split(' '), out = [], short = compass(name).split(' ');
  // the name in one line, or two, no wider than `most` pixels: the fewest lines
  const split = (h, most, two = true, words = name.split(' ')) => {
    let best = null;
    for (let k = words.length; k > 0; k--) {
      const l = [words.slice(0, k).join(' '), words.slice(k).join(' ')].filter(Boolean), w = max(...l.map(s => textWidth(s, h, serif)));
      if (w <= most && (l.length === 1 || two) && (!best || l.length < best.l.length || l.length === best.l.length && w < best.w)) best = { l, w };
    }
    return best && best.l;
  };
  const put = (n, rows, emblem, l, h) => {
    const x0 = emblem ? 18 : 4, room = 16 * n - x0 - 4;
    if (rows > 1 && l.length < 2 && textWidth(l[0], 13, serif) <= room) h = 13;
    const y0 = rows > 1 ? l.length > 1 ? 8 : h > 10 ? 9 : 10 : l.length > 1 ? 2 : (16 - h) >> 1;
    out.push({ n, rows, emblem, lines: l.map((s, i) => ({ s, x: x0 + ((room - textWidth(s, h, serif)) >> 1), y: y0 + i * (h + 1), h, serif })) });
  };
  const large = split(10, 56) ? words : short;
  for (let n = 2; n <= 4; n++) { const l = split(10, 16 * n - 8, true, large); if (l) { if (n < 4) put(n + 1, 2, true, l, 10); put(n, 2, false, l, 10); break; } }
  for (let n = 2; n <= 4; n++) { const big = split(10, 16 * n - 22, false), l = big || split(5, 16 * n - 22); if (l) { put(n, 1, true, l, big ? 10 : 5); break; } }
  for (let n = 1; n <= 3; n++) { const l = split(5, 16 * n - 8); if (l) { put(n, 1, false, l, 5); break; } }
  return out.length ? out : layOut(words.length > 1 ? words.slice(0, -1).join(' ') : name.slice(0, -1), serif);
}
