// The tanks, silos, water towers, headframe and pipe bridge of a works' yard (yardworks.js), as sculptures. Each in LittleTiles detail (grids for setGrid in
// build.js), and the round ones in whole blocks and ArchitectureCraft's shapes too. All are alike on both sides of their middle, along the row and across it,
// so they may stand on a mirror line. Plain JavaScript, no browser APIs: the in-game mod runs it too.
import { bigGrid, roundBand } from './art-grid.js';
import { fitShapes } from './fitshapes.js';
import { add, ball, bar, bend, block, circle, drum, hoop, lathe, limb, railing as rails, slab, torus, tube, valve, wrap } from './grand-kit.js';
import { SHAPE, orient } from './shapes.js';

const { PI, abs, asin, atan2, cos, floor, hypot, max, min, round, sin } = Math, TAU = 2 * PI;
const Y = j => j * 16 - 8, UP = [0, 1, 0];                    // (the top of j blocks; the ground is at -8)
const polar = (a, r, y) => [cos(a) * r, y, sin(a) * r];

// (a rod 2 thick shows only where its middle is in the middle of a cut: at odd places)
const odd = v => 2 * floor(v / 2) + 1, railing = ([a, b], [c, d], y, h, n, ink) => rails([odd(a), odd(b)], [odd(c), odd(d)], odd(y), h % 4 ? h - h % 4 : h, n, ink).map((q, i) => i === 1 ? bar([odd(a), odd(y + h / 2), odd(b)], [odd(c), odd(y + h / 2), odd(d)], 1, ink) : q);
// ---- what they share. Everything is drawn on the side where x and z are above 0, and twinned
// a stair that winds round something r out, from the turn a0 at y0 to a1 at y1, w deep: treads, both strings, a rail on posts and a bracket now and then
export function windingStair(r, a0, a1, y0, y1, w, rail = 'yellow') {
  const n = round((y1 - y0) / 6), at = (t, q, up = 0) => polar(a0 + (a1 - a0) * t, q, y0 + (y1 - y0) * t + up), run = (q, up, k, ink) => limb(Array.from({ length: 9 }, (_, i) => [...at(i / 8, q, up), k]), ink);
  return [run(r + w - 1, 15, 1.1, rail), run(r + w - 1, 8, 0.9, rail), ...Array.from({ length: floor(n / 3) + 1 }, (_, i) => { const t = min(1, i * 3 / n); return bar(at(t, r + w - 1), at(t, r + w - 1, 15), 1, rail); }),
    ...Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, a = a0 + (a1 - a0) * t; return slab(at(t, r + w / 2), [-sin(a), 0, cos(a)], [cos(a), 0, sin(a)], [4, w / 2, 1], 'iron'); }), run(r + w - 1, -2, 1.7, 'dark'), run(r + 1, -2, 1.5, 'dark'),
    ...[0.35, 0.7].map(t => bar(at(t, r + w - 2, -3), at(t, r - 1, -12), 1.3, 'dark'))];
}
// a part left open for a way through at each end of the row (within `open` of its middle line) and at the front and back (`front`)
const gap = (h, open, front) => open || front ? { ...h, at: (x, b, z) => abs(z) < open || abs(x) < front ? null : h.at(x, b, z) } : h;
// a ring of grating r to r + w out at y, its railing with `posts` posts (open, front: as for gap), and brackets under it
function gallery(r, w, y, posts, { rail = 'yellow', open = 0, front = 0 } = {}) {
  const q = r + w - 1, line = up => gap(torus([0, y + up, 0], UP, q, 1, rail), open, front);
  return [line(14), line(7), ...circle(posts, g => { const p = polar(g + PI / posts, q, y); return abs(p[2]) < open || abs(p[0]) < front ? [] : [bar(p, add(p, UP, 14), 1, rail)]; }),
    hoop([0, y - 1, 0], UP, r + w / 2, w / 2, 1, (g, o, d) => abs(d) > w / 2 - 2 ? 'dark' : wrap(g * posts * 2) < 0.16 ? 'dark' : 'iron'), ...circle(8, g => [bar(polar(g + PI / 8, r + w - 2, y - 3), polar(g + PI / 8, r - 2, y - 13), 1.4, 'dark')])];
}
// plates r out: courses `tall` high with upright seams set off from one to the next, a stripe between y0 and y1
const plates = (many, tall, y0, y1, main = 'body') => (x, y, z, g) => { const row = floor((y + 8) / tall); return y > y0 && y < y1 ? 'accent' : wrap((y + 8) / tall) < 2 / tall || wrap(g * many + (row & 1) / 2) < 0.045 ? 'iron' : main; };
// ribs of even width down a cone: many of them, the place at the turn g and q out from the middle
const rib = (g, many, q) => abs(wrap(g * many) - 0.5) / many * TAU * q < 1.5;
// a caged ladder up the front, z out from the middle
const ladder = (z, y0, y1, cage = 0) => [bar([4, y0, z], [4, y1, z], 1.1, 'yellow'), { lo: [-4, y0, z - 1], hi: [4, y1, z + 1], at: (x, y) => wrap(y / 6) < 0.34 ? 'iron' : null },
  ...(cage ? [...Array.from({ length: floor((y1 - y0 - 30) / 20) + 1 }, (_, i) => { const h = torus([0, y0 + 30 + i * 20, z + 1], UP, 9, 1, 'yellow'); return { ...h, lo: [h.lo[0], h.lo[1], z] }; }), ...[0.5, 1.15].map(a => bar([cos(a) * 9, y0 + 30, z + 1 + sin(a) * 9], [cos(a) * 9, y1, z + 1 + sin(a) * 9], 0.9, 'yellow'))] : [])];
// a catwalk between two places along the row: its deck from a to b at y, and its railings
const walkway = (a, b, y) => block(a, b, y - 2, y, -12, 12, (x, h, z) => abs(z) > 9 ? 'dark' : wrap(x / 4) < 0.5 ? 'iron' : 'dark');
// the first stretch of one, from a piece's rim at `a` to the end of its own blocks at `b`: along the row, and to the front
const turn = q => ({ lo: [q.lo[2], q.lo[1], q.lo[0]], hi: [q.hi[2], q.hi[1], q.hi[0]], at: (x, y, z) => q.at(z, y, x) });
const stub = (a, b, y) => [...railing([a, 10], [b - 2, 10], y, 14, 1, 'yellow'), walkway(a, b, y)];
export const LEVEL = 6, DECK = Y(LEVEL);               // (how high the catwalks between the pieces run: the tanks' rims, the gas holders' galleries)
// a lamp on a post: [x, y, z] is its foot
const lamp = ([x, y, z], h = 12) => (x = x && odd(x), z = z && odd(z), [ball(x, y + h + 3, z, 3.4, 3.6, 3.4, 'whitelight'), drum([x, y + h + 7, z], UP, 4, 1, 'dark'), bar([x, y, z], [x, y + h, z], x ? 1.2 : 1.5, 'dark')]);
const flange = (c, n, R) => [drum(c, n, R, 1.6, (q, g) => q > 0.72 && wrap(g * 10) < 0.35 ? 'pale' : 'dark')];
// a round manhole in the front of something r out
const hatch = (y, r) => [drum([0, y, r + 4], [0, 0, 1], 10, 2, (q, g) => q > 0.74 ? wrap(g * 12) < 0.4 ? 'pale' : 'dark' : q < 0.2 ? 'dark' : 'ash'), drum([0, y, r], [0, 0, 1], 11.5, 4, 'iron')];
const X = [1, 0, 0], Z = [0, 0, 1];

// the landing at the head of two stairs, over the front: open where a catwalk goes on from it, or with a railing across
const landing = (r, y, open) => [...(open ? [] : railing([14, r + 17], [-14, r + 17], y, 14, 2, 'yellow')), ...(open && r + 18 < 72 ? [turn(walkway(r + 17, 72, y))] : []), block(-14, 14, y - 2, y, r - 1, r + 18, (x, h, z) => wrap(x / 4) < 0.5 || z > r + 15 ? 'iron' : 'dark')];

// ---- a storage tank: a cylinder of plates under a low cone, two stairs on each side winding up to a landing over its manhole, a gauge board and its valves
export const tankSize = R => ({ R, r: R * 16 + 3, H: LEVEL });
function tankParts(R, ends, front) {
  const { r, H } = tankSize(R), top = Y(H), a0 = asin(20 / (r + 8)), a1 = PI / 2 - asin(13 / (r + 8));
  return [
    // its roof: a vent, a hatch, ribs; a rail round it
    lathe(0, 0, [[top + 20, 3], [top + 24, 8], [top + 28, 7], [top + 30, 2]], 'accent'), lathe(0, 0, [[top + 10, 5], [top + 22, 4]], 'iron'),
    ...(R > 2 ? [drum([16, top + 11, 16], UP, 6, 4, 'dark')] : []), ...circle(4, g => lamp(polar(g + PI / 4, r - 3, top + 1))),
    ...[14, 7].map(up => gap(torus([0, top + up, 0], UP, r - 2, 1, 'yellow'), ends ? 12 : 0, 12)), ...circle(R * 6, g => abs(sin(g + PI / R / 6) * r) < (ends ? 12 : 0) || abs(cos(g + PI / R / 6) * r) < 12 ? [] : [bar(polar(g + PI / R / 6, r - 2, top), polar(g + PI / R / 6, r - 2, top + 14), 1, 'yellow')]),
    ...(ends ? stub(r - 4, 72, top) : []), lathe(0, 0, [[top, r - 15], [top + 14, 6]], (x, y, z, g, q) => rib(g, 8, q) ? 'iron' : 'ash'),
    // the landing at the head of the stairs
    ...landing(r, top, front), bar([11, top - 3, r + 15], [11, top - 20, r - 1], 1.6, 'dark'),
    ...windingStair(r + 2, a0, a1, -6, top - 1, 14),
    // the gauge at each end of the row, over the pipe's nozzle
    { lo: [r - 3, 34, -4], hi: [r + 4, top - 8, 4], at: (x, y, z) => hypot(x, z) < r - 1 ? null : abs(y - (34 + (top - 42) * 0.62)) < 2.5 ? 'red' : z > 0 && wrap(y / 6) < 0.34 ? 'dark' : 'pale' },
    ...flange([r + 3, 20, 0], X, 15), drum([r, 20, 0], X, 11, 4, 'copper'),
    // at the front the manhole, and a valve to each side of it
    ...hatch(16, r), ...valve([25, 27, sqrtOut(r, 25) + 10], Z, 6, 1.1), ...bend([[25, 14, sqrtOut(r, 25) - 4, 4], [25, 14, sqrtOut(r, 25) + 7, 4], [25, 5, sqrtOut(r, 25) + 10, 4], [25, -8, sqrtOut(r, 25) + 10, 4]], 'copper', 4), bar([25, 14, sqrtOut(r, 25) + 9], [25, 27, sqrtOut(r, 25) + 9], 1.4, 'iron'),
    // the shell, with a stiffening ring under its rim, on a footing
    hoop([0, top - 2, 0], UP, r, 3, 2, 'iron'), hoop([0, top - 20, 0], UP, r, 2, 1, 'iron'),
    lathe(0, 0, [[-2, r], [top, r]], plates(10, 16, top - 52, top - 36)),
    lathe(0, 0, [[-8, r + 4], [-2, r + 4]], (x, y, z, g) => y > -4 && wrap(g * 24) < 0.3 ? 'dark' : 'ash'),
  ];
}
function sqrtOut(r, x) { return Math.sqrt(r * r - x * x); }

// ---- a gas holder: a ball of plates on braced legs, a gallery round its middle with two stairs up to it on each side, ladders over the top, and a pipe below
export const sphereSize = R => ({ R, r: R * 16 + 3, mid: DECK });
function sphereParts(R, ends, front) {
  const { r, mid } = sphereSize(R), n = 8, leg = i => (i + 0.5) / n * TAU, L = r - 3, over = t => [5, mid + (r + 4) * cos(t), (r + 4) * sin(t)], g0 = asin(20 / (r + 8)), g1 = PI / 2 - asin(13 / (r + 8));
  return [
    // the crown: relief valves inside a rail
    ...[0].flatMap(() => [lathe(8, 0, [[mid + r, 2.4], [mid + r + 12, 2.4], [mid + r + 12, 4], [mid + r + 16, 4]], 'accent'), ...lamp([0, mid + r, 0], 14)]), torus([0, mid + r + 11, 0], UP, 15, 1, 'yellow'), ...circle(8, g => [bar(polar(g, 15, mid + r - 4), polar(g, 15, mid + r + 11), 1, 'yellow')]),
    lathe(0, 0, [[mid + r - 4, 17], [mid + r, 17]], 'iron'),
    // the ladder over each side of the ball
    limb(Array.from({ length: 9 }, (_, i) => [...over(0.28 + i / 8 * (PI / 2 - 0.3)), 1.1]), 'yellow'), ...Array.from({ length: R * 6 }, (_, i) => { const p = over(0.3 + (i + 0.5) / R / 6 * (PI / 2 - 0.34)); return bar([0, p[1], p[2]], p, 0.9, 'iron'); }),
    ...landing(r + 1, mid, front), ...(ends ? stub(r + 15, 72, mid) : []), ...gallery(r + 1, 15, mid, R * 6, { open: ends ? 12 : 0, front: 15 }), ...windingStair(r + 2, g0, g1, -6, mid - 1, 14), ...[0].flatMap(() => lamp(polar(PI / 4, r + 13, mid), 14)),
    // legs, their feet and the rods between them
    ...circle(n, (g, i) => { const a = leg(i), b = leg(i + 1); return [drum(polar(a, L, -6), UP, 7, 2, 'ash'), limb([[...polar(a, L, -6), 4.4], [...polar(a, L, mid - 6), 4.4]], (x, y) => y < 6 ? 'yellow' : 'iron'), bar(polar(a, L, 2), polar(b, L, mid - 18), 1.1, 'dark'), bar(polar(b, L, 2), polar(a, L, mid - 18), 1.1, 'dark'), bar(polar(a, L, mid - 16), polar(b, L, mid - 16), 1.8, 'dark')]; }),
    // the pipe under it
    ...flange([53, 20, 0].map((q, i) => i ? q : R * 16 + 5), X, 14), tube(-R * 16 - 7, R * 16 + 7, 20, 0, 10, 'copper'), lathe(0, 0, [[20, 10], [mid - r + 6, 10]], 'copper'), ...flange([0, 31, 0], UP, 13), block(12, 20, -8, 14, -6, 6, 'ash'),
    ball(0, mid, 0, r, r, r, (x, y, z) => { const t = (y - mid) / r, g = wrap(atan2(z, x) / TAU), row = t > 0.72 ? 3 : t > 0.28 ? 2 : t > -0.28 ? 1 : t > -0.72 ? 0 : 3; return abs(t - 0.5) < 0.14 ? 'accent' : [0.72, 0.28, -0.28, -0.72].some(q => abs(t - q) < 1.1 / r) || row < 3 && wrap(g * 10 + (row & 1) / 2) < 0.045 ? 'iron' : 'body'; }),
  ];
}

// ---- a silo: a ribbed bin over a hopper on braced legs, a caged ladder up each side to the walk round its head
const BIN = 34;
function siloParts(ends) {
  const r = BIN, top = Y(14), low = Y(4);
  return [
    // the head: a cone with its filler and a bag filter, inside the rail of the walk
    lathe(0, 0, [[top + 20, 4], [top + 26, 9], [top + 29, 9], [top + 32, 3]], 'accent'), lathe(0, 0, [[top + 12, 7], [top + 22, 5]], 'iron'),
    lathe(0, 0, [[top, r - 2], [top + 18, 7]], (x, y, z, g, q) => rib(g, 8, q) ? 'iron' : 'ash'), ...gallery(r, 11, top + 1, 16, { open: 11 }), ...circle(4, g => lamp(polar(g + PI / 4, r + 8, top + 1), 14)),
    // (a landing at each end of the row, which the gangway to the next one starts from)
    ...railing([r + 9, 10], [54, 10], top + 1, 14, 1, 'yellow'), walkway(r + 8, 56, top + 1), bar([54, top - 1, 9], [r - 2, top - 14, 9], 1.4, 'dark'),
    ...(ends ? [...stub(r + 9, 56, DECK), ...gallery(r, 11, DECK, 14, { open: 12 })] : []),
    ...ladder(r + 7, -8, top + 14, 1), ...[3, 7, 11].map(j => bar([4, Y(j + 2), r + 7], [4, Y(j + 2), r - 2], 1.2, 'dark')),
    // the bin: bands round it over upright ribs, its level shown up the ends
    { lo: [r - 2, low + 22, -3], hi: [r + 3, top - 14, 3], at: (x, y, z) => wrap((y - low) / 20) < 0.25 ? 'dark' : y < low + (top - low) * 0.66 ? 'glow' : 'pale' },
    ...Array.from({ length: 6 }, (_, i) => hoop([0, low + 12 + i * (top - low - 16) / 5, 0], UP, r, 2, 1.6, 'iron')),
    lathe(0, 0, [[low, r], [top, r]], (x, y, z, g, q) => y > top - 46 && y < top - 24 ? 'accent' : wrap(g * 16 + 0.5) < 0.12 ? 'ash' : 'body'),
    // the hopper, its slide gate and the lamp over what it fills
    drum([0, Y(1.5) + 1, 0], UP, 4, 1.4, 'whitelight'), block(-11, 11, Y(1.5) + 4, Y(1.5) + 9, -9, 9, 'dark'), ...valve([15, Y(1.5) + 6, 0], X, 6, 1.1),
    lathe(0, 0, [[Y(1.5) + 2, 7], [Y(1.5) + 9, 8], [low, r - 1]], (x, y, z, g, q) => rib(g, 8, q) ? 'dark' : 'iron'),
    // legs, a ring beam and braces
    hoop([0, low, 0], UP, r - 2, 4, 3.5, 'dark'), ...circle(4, g => { const a = g + PI / 4, b = a + PI / 2, q = r - 2; return [block(...[cos(a), sin(a)].flatMap((c, i) => i ? [] : [c * q - 6, c * q + 6]), -8, -4, sin(a) * q - 6, sin(a) * q + 6, 'ash'), limb([[...polar(a, q, -4), 4.6], [...polar(a, q, low), 4.6]], (x, y) => y < 8 ? 'yellow' : 'iron'), bar(polar(a, q, 0), polar(b, q, low - 4), 1.3, 'dark'), bar(polar(b, q, 0), polar(a, q, low - 4), 1.3, 'dark')]; }),
  ];
}

// ---- a water tower: a round tank with a bowl for a floor, on four raking legs tied and braced, a riser up the middle
const BOWL = Y(12);
function waterParts(ends, front) {
  const r = 51, top = Y(16), leg = y => 62 - 27 * (y + 8) / (BOWL + 8), stage = ends || front, ties = stage ? [DECK - 4, Y(9.2)] : [Y(4), Y(7.6)], foot = [0, ...ties, BOWL - 20];   // (nothing crosses where one walks on the stage)
  const face = (a, b, s, k, ink) => [bar([a[0], a[1], s], [b[0], b[1], k], 1.5, ink), bar([s, a[1], a[0]], [k, b[1], b[0]], 1.5, ink)];
  return [
    ...lamp([0, top + 34, 0], 8).map(q => q), lathe(0, 0, [[top + 28, 8], [top + 36, 6], [top + 36, 3]], 'accent'),
    hoop([0, top, 0], UP, r, 4, 2, 'iron'), lathe(0, 0, [[top, r + 3], [top + 30, 7]], (x, y, z, g, q) => rib(g, 12, q) ? 'dark' : 'iron'),
    ...gallery(r, 16, BOWL + 4, 20), ...circle(4, g => lamp(polar(g + PI / 4, r + 13, BOWL + 4), 14)),
    ...ladder(r + 3, BOWL + 4, top + 4), ...Array.from({ length: 3 }, (_, i) => hoop([0, BOWL + 20 + i * 16, 0], UP, r, 2, 1.2, 'iron')),
    lathe(0, 0, [[BOWL, r], [top, r]], plates(12, 64, top - 30, top - 14)),
    lathe(0, 0, [[BOWL - 34, 8], [BOWL - 26, 20], [BOWL - 14, 38], [BOWL, r]], (x, y, z, g, q) => rib(g, 12, q) ? 'dark' : 'ash'),
    // the riser with its collars and valve, a ladder up it
    ...valve([0, 22, 15], Z, 8, 1.2), ...[Y(2), ties[0], ties[1]].map(y => hoop([0, y, 0], UP, 9, 3, 2, 'dark')), lathe(0, 0, [[-8, 14], [0, 14], [0, 9], [BOWL - 28, 9]], (x, y) => y < 0 ? 'ash' : 'copper'), ...ladder(17, -8, BOWL - 20),
    // the stage half way up, at the height of the catwalks, and the way from it to the ladder
    ...(stage ? [...(ends ? stub(54, 72, DECK) : []), ...(front ? stub(54, 72, DECK).map(turn) : []), ...[[ends, q => q], [front, turn]].flatMap(([o, t]) => (o ? [[55, 12]] : [[55, 0]]).flatMap(([e, a]) => railing([e, a], [e, e], DECK, 14, 3, 'yellow').map(t))), { lo: [0, DECK - 2, 0], hi: [56, DECK, 56], at: (x, y, z) => { const m = max(x, z); return m < 34 && !(x < 8 && z > 17) ? null : m > 53 || m < 36 && m > 34 ? 'dark' : wrap(x / 4) < 0.5 ? 'iron' : 'dark'; } }] : []),
    // legs, ties and rods
    block(55, 69, -8, -2, 55, 69, 'ash'), limb([[62, -4, 62, 5], [35, BOWL - 2, 35, 5]], (x, y) => y < 12 ? 'yellow' : 'iron'),
    ...ties.flatMap(y => face([-leg(y), y], [leg(y), y], leg(y), leg(y), 'iron').map(q => q)), ...ties.map(y => bar([0, y, 0], [leg(y), y, leg(y)], 1.4, 'dark')),
    ...foot.slice(1).flatMap((y, i) => { if (stage && i === 1) return []; const a = foot[i], p = leg(a), q = leg(y); return [...face([-p, a], [q, y], p, q, 'dark'), ...face([p, a], [-q, y], p, q, 'dark')]; }),
  ];
}

// ---- a mine's headframe: braced legs over a shaft house, raking struts to both sides, two spoked wheels with their ropes, a stage round them
function headParts() {
  const top = Y(18), hub = top + 34, W = 36, s = 30, rake = t => [[116 + (s - 116) * t, -4 + (top - 30) * t, W]];
  const wheel = z => [hoop([0, hub, z], Z, W, 3, 2.4, 'accent'), ...circle(8, g => [bar([cos(g) * 5, hub + sin(g) * 5, z], [cos(g) * W, hub + sin(g) * W, z], 1.2, 'iron')]), drum([0, hub, z], Z, 7, 4, 'dark')];
  return [
    ...wheel(16), bar([0, hub, -28], [0, hub, 28], 3, 'iron'), limb([[W + 1, hub, 16, 1.1], [14, Y(5), 16, 1.1]], 'dark'),
    // the bearings and the stage
    limb([[22, top, 28, 3], [3, hub + 2, 28, 3]], 'iron'), block(-8, 8, hub - 5, hub + 5, 25, 31, 'dark'),
    ...railing([40, 40], [-40, 40], top, 14, 5, 'yellow'), ...railing([40, 40], [40, -40], top, 14, 5, 'yellow'), ...lamp([40, top, 40], 14),
    { ...block(-42, 42, top - 3, top, -42, 42, (x, y, z) => max(abs(x), abs(z)) > 39 ? 'dark' : wrap(x / 8) < 0.3 ? 'dark' : 'iron'), at: (x, y, z) => abs(x) < 24 && abs(z) < 21 ? null : max(abs(x), abs(z)) > 39 || wrap(x / 8) < 0.3 ? 'dark' : 'iron' },
    // the raking struts, laced together
    limb([[116, -6, W, 4.5], [s, top - 30, W, 4]], (x, y) => y < 10 ? 'yellow' : 'iron'), ...Array.from({ length: 7 }, (_, i) => { const [a] = rake(i / 7), [b] = rake((i + 1) / 7); return [bar(a, [b[0], b[1], -W], 1.3, 'dark'), bar(b, [b[0], b[1], -W], 1.6, 'iron')]; }).flat(), block(108, 119, -8, -3, W - 8, W + 8, 'ash'),
    ...[0.3, 0.6].map(t => { const [a] = rake(t); return bar(a, [s, a[1], W], 1.6, 'iron'); }),
    // the legs and their braces
    limb([[s, -8, W, 4.4], [s, top, W, 4.4]], 'iron'), ...[5, 9, 13, 17].map(j => [bar([-s, Y(j), W], [s, Y(j), W], 2, 'iron'), bar([s, Y(j), -W], [s, Y(j), W], 2, 'iron')]).flat(),
    ...[5, 9, 13].flatMap(j => [[1, 0], [0, 1]].flatMap(([a, b]) => [bar([-s, Y(j + 4 * a), W], [s, Y(j + 4 * b), W], 1.3, 'dark'), bar([s, Y(j + 4 * a), -W], [s, Y(j + 4 * b), W], 1.3, 'dark')])),
    // the shaft house: a pitched roof, windows lit from inside, a gate
    { lo: [-44, Y(4), -46], hi: [44, Y(5) + 4, 46], at: (x, y, z) => { const h = Y(4) + (46 - abs(z)) * 0.42, d = h - y; return d < 0 || abs(x) > 44 ? null : d < 4 ? wrap(x / 8) < 0.25 ? 'dark' : 'iron' : 'ash'; } },
    block(-15, 15, -8, 28, 38, 43, (x, y) => abs(x) > 12 || y > 25 ? 'dark' : wrap(x / 6) < 0.3 || wrap(y / 12) < 0.18 ? 'yellow' : 'dark'),
    { lo: [-41, -8, -42], hi: [41, Y(4), 42], at: (x, y, z) => { const side = abs(x) > 38, u = side ? z : x, win = y > 14 && y < 38 && (side ? abs(u) < 26 : abs(u) > 20 && abs(u) < 34); if (!side && abs(z) < 38) return 'body'; return win ? wrap(u / 7 + 0.5) < 0.24 || abs(y - 26) < 1.2 ? 'dark' : 'glow' : y < 2 ? 'ash' : max(abs(x), abs(z) - 1) > 40 && abs(u) > 36 ? 'iron' : 'body'; } },
  ];
}

// ---- a pipe bridge n blocks long: trestles at `at` (blocks from its first), a lattice girder, three pipes with their collars and a loop in the middle one
const HIGH = Y(6);
function bridgeParts(n, at) {
  const end = n * 8 - 24, xs = at.map(u => (u + 0.5) * 16 - n * 8).filter(x => x > -8), bay = 24, bays = max(1, round(end / bay)), loops = xs.map((x, i) => i + 1 < xs.length ? (x + xs[i + 1]) / 2 : null).filter(x => x != null && x > 30 && x < end - 30), loop = loops.find((_, i) => i === (loops.length - 1 >> 1));
  const pipe = (z, r, y, ink) => [limb([[end + 8, -8, z, r], [end + 8, y - r, z, r]], ink), ball(end + 8, y, z, r * 1.15, r * 1.15, r * 1.15, 'dark'), tube(-end - 8, end + 8, y, z, r, ink), ...Array.from({ length: bays + 1 }, (_, i) => (i + 0.5) * 48).filter(x => x < end).flatMap(x => flange([x, y, z], X, r + 3)), ...flange([end + 8, 10, z], UP, r + 3)];
  const p0 = HIGH + 14;
  return [
    ...(loop ? [limb([[loop - 18, p0, 0, 10], [loop - 18, p0 + 26, 0, 10], [loop + 18, p0 + 26, 0, 10], [loop + 18, p0, 0, 10]], 'copper'), { ...block(loop - 8, loop + 8, p0 - 10, p0 + 10, -10, 10, 'none') }] : []),
    ...pipe(32, 8, HIGH + 12, 'body'), ...pipe(0, 10, p0, 'copper'), ...valve([end - 20, HIGH + 30, 32], UP, 7, 1.2), bar([end - 20, HIGH + 12, 32], [end - 20, HIGH + 30, 32], 1.5, 'iron'),
    // (the small lines along the top of the girder)
    tube(-end, end, HIGH + 5, 16, 2.4, 'accent'), tube(-end, end, HIGH + 5, 21, 1.6, 'yellow'),
    // the girder: chords, laced sides, cross ties
    block(-end, end, HIGH, HIGH + 3, 36, 42, 'iron'), block(-end, end, HIGH - 20, HIGH - 17, 37, 41, 'iron'), ...Array.from({ length: bays }, (_, i) => { const a = i * end / bays, b = (i + 1) * end / bays; return [bar([a, HIGH - 18, 39], [(a + b) / 2, HIGH, 39], 1.4, 'dark'), bar([(a + b) / 2, HIGH, 39], [b, HIGH - 18, 39], 1.4, 'dark'), block(b - 2, b + 2, HIGH, HIGH + 2, -40, 40, 'dark')]; }).flat(),
    // the trestles
    ...xs.flatMap(x => [...lamp([x, HIGH - 30, 0], 2).slice(0, 1), block(x - 5, x + 5, HIGH - 24, HIGH - 19, -44, 44, 'iron'), drum([x, HIGH - 26, 0], UP, 5, 2, 'dark'), limb([[x, -6, 46, 4.4], [x, HIGH - 20, 38, 4.4]], (a, y) => y < 8 ? 'yellow' : 'iron'), bar([x, 2, 45], [x, HIGH - 26, -39], 1.4, 'dark'), bar([x, 2, -45], [x, HIGH - 26, 39], 1.4, 'dark'), block(x - 7, x + 7, -8, -3, 39, 53, 'ash')]),
  ];
}

// ---- what joins two in a row, n blocks long: a pipe between tanks, a gangway between the heads of silos
const pipeParts = n => { const e = n * 8; return [...flange([e - 2, 20, 0], X, 14), ...flange([0, 20, 0], X, 14), ...valve([0, 40, 0], UP, 8, 1.3), bar([0, 20, 0], [0, 40, 0], 1.8, 'iron'), drum([0, 29, 0], UP, 6, 3, 'dark'), tube(-e, e, 20, 0, 10, 'copper'), block(e - 12, e - 5, -8, 14, -7, 7, (x, y) => y < -4 ? 'dark' : 'ash')]; };
const walkParts = (n, high) => { const e = n * 8, y = high ? Y(14) + 1 : DECK; return [...railing([-e, 10], [e, 10], y, 14, n, 'yellow'), walkway(-e, e, y), bar([-e, y - 13, 9], [e, y - 13, 9], 1.5, 'iron'), ...Array.from({ length: n }, (_, i) => bar([-e + i * 16 + (i & 1) * 16, y - 13, 9], [-e + i * 16 + (i & 1 ? 0 : 16), y - 2, 9], 1.1, 'dark')), block(-1.5, 1.5, y - 14, y - 11, -9, 9, 'iron'),
  // (a pair of legs under the middle of a long one)
  ...(!high && n > 5 ? [limb([[0, -6, 14, 3], [0, y - 13, 9, 3]], (x, h) => h < 8 ? 'yellow' : 'iron'), block(-5, 5, -8, -5, 9, 19, 'ash'), bar([0, 2, 13], [0, y - 20, -9], 1.2, 'dark')] : [])]; };
// the railing across the end of a catwalk that goes no further, on a block of deck: towards the plot's (dx, dz)
const capParts = (dx, dz) => { const w = railing([5, -10], [5, 10], DECK, 14, 2, 'yellow').concat(railing([-8, 10], [5, 10], DECK, 14, 1, 'yellow'), railing([-8, -10], [5, -10], DECK, 14, 1, 'yellow'), [walkway(-8, 7, DECK)]), flip = q => ({ lo: [-q.hi[0], q.lo[1], q.lo[2]], hi: [-q.lo[0], q.hi[1], q.hi[2]], at: (x, y, z) => q.at(-x, y, z) }); return w.map(q => dx + dz < 0 ? flip(q) : q).map(q => dz ? turn(q) : q); };

// The grids. A piece's middle is in its block (0, 0, 0); what runs along the row starts at block -floor(n / 2)
const long = (key, n, make) => { const g = bigGrid(key, make, { cut: 2, twin: 'xz', o: [n % 2 ? 8 : 0, 8, 8] }), a = -(n >> 1); return { ...g, cells: g.cells.filter(c => c.i >= a && c.i < a + n) }; };   // (nothing past its ends: what it joins stands there)
export const yardGrid = { tank: (R, e, f) => bigGrid(`yardtank|${R}|${e}|${f}`, () => tankParts(R, e, f), { cut: 2, twin: 'xz' }), sphere: (R, e, f) => bigGrid(`yardball|${R}|${e}|${f}`, () => sphereParts(R, e, f), { cut: 2, twin: 'xz' }), silo: e => bigGrid(`yardsilo|${e}`, () => siloParts(e), { cut: 2, twin: 'xz' }), water: (e, f) => bigGrid(`yardwater|${e}|${f}`, () => waterParts(e, f), { cut: 2, twin: 'xz' }),
  headframe: () => bigGrid('yardhead', headParts, { cut: 2, twin: 'xz' }), bridge: (n, at) => long(`yardbridge|${n}|${at}`, n, () => bridgeParts(n, at)), pipe: n => long(`yardpipe|${n}`, n, () => pipeParts(n)), walk: (n, high) => long(`yardwalk|${n}|${high}`, n, () => walkParts(n, high)), cap: (dx, dz) => bigGrid(`yardcap|${dx}|${dz}`, () => capParts(dx, dz), { cut: 2 }) };

// ---- in whole blocks: eight flat sides, and cones and bowls that lean one in for one up, which the shapes meet in exactly
// A body turned out of [height, how far out] from the bottom up, in blocks about its middle; name(j): what each layer is of. Gives [{ i, j, k, name, shape }]; it is
// hollow, with a light on its floor
const made = new Map();
export function turned(key, prof, name) {
  if (made.has(key)) return made.get(key);
  const y0 = prof[0][0], h = prof[prof.length - 1][0] - y0, R = max(...prof.map(q => q[1])), m = round(R + 0.5), w = 2 * m + 1, out = [], at = y => { let i = 1; while (i < prof.length - 1 && y > prof[i][0]) i++; const [a, p] = prof[i - 1], [b, q] = prof[i]; return p + (q - p) * max(0, min(1, (y - a) / (b - a))); };
  const r = fitShapes((x, y, z) => { if (y < 0 || y > h) return false; const X = abs(x - m - 0.5), Z = abs(z - m - 0.5), a = at(y + y0); return X < a && Z < a && X + Z < a + 1.5; }, [w, h, w], { fold: 'xzd' });
  const full = (i, j, k) => r.at(i, j, k) === 'full', inside = (i, j, k) => j > 0 && j < h - 1 && full(i, j, k) && [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].every(([a, b, c]) => r.at(i + a, j + b, k + c)) && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, c]) => full(i + a, j, k + c)); let lit = false;
  for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) for (let i = 0; i < w; i++) { const s = i < w && r.at(i, j, k); if (!s) continue; if (inside(i, j, k)) { if (!lit && i === m && k === m) { lit = true; out.push({ i: 0, j: j + y0, k: 0, name: 'light', shape: null }); } continue; } out.push({ i: i - m, j: j + y0, k: k - m, name: name(j + y0), shape: s === 'full' ? null : s }); }
  const all = { cells: out, steps: r.steps / r.cells }; if (made.size > 20) made.clear(); made.set(key, all); return all;
}
const box = (list, name) => list.map(([i, j, k]) => ({ i, j, k, name, shape: null })), four = (i, k) => [[i, k], [-i, k], [i, -k], [-i, -k]].filter(([a, b], n, l) => l.findIndex(q => q[0] === a && q[1] === b) === n).map(q => q.map(v => v || 0));
const ring = (R, j, name) => roundBand({ a: [R, R], inner: [R - 1, R - 1], axis: 1, mid: [0, 0, 0], half: 8, o: [8, 8, 8], ink: () => 'body' }).map(c => ({ i: c.i, j, k: c.k, name, shape: c.shape }));
const column = (i, k, j0, j1, name) => Array.from({ length: j1 - j0 }, (_, n) => ({ i, j: j0 + n, k, name, shape: null }));
let post = null; const round1 = list => { post ||= { shape: SHAPE.cylinder, ...orient(SHAPE.cylinder, 'pipe|y', (x, y, z) => hypot(x, z) < 0.5) }; return list.map(c => ({ ...c, shape: post })); };
const cap = (j, name = 'accent') => [...round1([{ i: 0, j, k: 0, name }]), { i: 0, j: j + 1, k: 0, name: 'light', shape: null }];
// the ring a catwalk comes to, round something R blocks to each side: a lane to walk in and a railing round that, open at the ends of the row (e) and the front and back (f)
const round2 = (R, e, f) => { const a = R + 2, s = R + 4, out = []; for (let i = -a; i <= a; i++) for (let k = -a; k <= a; k++) { const p = abs(i), q = abs(k), m = max(p, q); if (p + q > s || m <= R && p + q <= R + 2) continue; out.push({ i, j: LEVEL - 1, k, name: 'frame', shape: null }); if ((m === a || p + q === s) && !(e && !k) && !(f && !i)) out.push({ i, j: LEVEL, k, name: 'rail', shape: null }); } return out; };
// how far out a piece goes at that height, in blocks: a catwalk starts at the next one
export const yardReach = (what, fine) => (what === 'silo' ? 3 : 4) + (fine ? 0 : 1);
export const yardBlocks = {
  // (a stretch of catwalk n long: its deck, its railings, and a pair of legs under a long one)
  walk: (n, high) => high ? null : Array.from({ length: n }, (_, t) => t - (n >> 1)).flatMap(i => [-1, 0, 1].flatMap(k => [{ i, j: LEVEL - 1, k, name: 'frame', shape: null }, ...(k ? [{ i, j: LEVEL, k, name: 'rail', shape: null }] : [])])).concat(n > 5 ? [-1, 1].flatMap(k => [...new Set([0, n % 2 ? 0 : -1])].flatMap(i => column(i, k, 0, LEVEL - 1, 'pillar'))) : []),
  tank(R, e, f) {
    const { H } = tankSize(R), h = H + 1, t = turned(`tank|${R}`, [[0, R + 0.5], [h, R + 0.5], [h + R - 1, 1.5]], j => j === 0 || j >= h ? 'base' : j === h - 2 ? 'accent' : 'wall');
    return [...t.cells, ...cap(h + R - 1), ...(e || f ? round2(R, e, f) : []), ...[1, -1].flatMap(s => [...round1(column(0, s * (R + 1), 0, h - 2, 'pillar')), ...box([[1, 0, s * (R + 1)], [-1, 0, s * (R + 1)]], 'base')])];
  },
  sphere(R, e, f) {
    const y = 2, t = turned(`ball|${R}`, [[y, 1.5], [y + R - 1, R + 0.5], [y + R + 2, R + 0.5], [y + 2 * R + 1, 1.5]], j => j === y + R ? 'accent' : j === y || j === y + 2 * R ? 'base' : 'wall');
    return [...t.cells, ...four(2, 2).flatMap(([i, k]) => column(i, k, 0, 4, 'pillar')), ...(e || f ? round2(R, e, f) : []), ...round1(column(0, 0, 0, y, 'pillar')), ...cap(y + 2 * R + 1)];
  },
  silo(e) {
    const t = turned('silo', [[2, 0.5], [4, 2.5], [14, 2.5], [16, 0.5]], j => j < 5 || j > 12 ? 'base' : j === 11 || j === 7 ? 'accent' : 'wall');
    return [...t.cells, ...four(2, 2).flatMap(([i, k]) => column(i, k, 0, 5, 'pillar')), ...(e ? round2(2, e, false) : []), ...cap(16), ...box([[0, 0, 0]], 'base')];
  },
  water(e, f) {
    const t = turned('water', [[10, 1.5], [12, 3.5], [16, 3.5], [18, 1.5]], j => j < 12 || j > 15 ? 'base' : j === 14 ? 'accent' : 'wall'), legs = four(3, 3).flatMap(([i, k]) => column(i, k, 0, 12, 'pillar')), at = e || f ? [9] : [4, 8], tie = at.flatMap(j => [-2, -1, 1, 2].flatMap(i => [[i, j, 3], [i, j, -3], [3, j, i], [-3, j, i]]));
    return [...legs, ...box(tie, 'frame'), ...(e || f ? round2(2, e, f) : []), ...at.flatMap(j => four(0, 3).concat(four(3, 0)).map(([i, k]) => ({ i, j, k, name: 'light', shape: null }))), ...ring(4.5, 12, 'frame'), ...ring(4.5, 13, 'rail').map(c => ({ ...c, shape: null })), ...t.cells, ...round1(column(0, 0, 0, 10, 'pillar')), ...cap(18)];
  },
};
