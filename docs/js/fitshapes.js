// Fits ArchitectureCraft's shapes to a smooth body of any form: every block on its surface takes the shape that fills it best, but they are chosen
// together, so that what one shows to the next is what that one shows back. A shape picked on its own points whichever way fits it by a hair, and the
// surface comes out as rubble; here a step or a gap between two blocks costs as much as being off the form. Plain JavaScript, no browser APIs: the
// in-game mod runs it too.
import { SHAPE, solidAt } from './shapes.js';

const { abs, exp, max, min } = Math;
const KINDS = [SHAPE.roof, SHAPE.roofOuter, SHAPE.roofInner, SHAPE.bevelOuter, SHAPE.bevelInner, SHAPE.a1, SHAPE.a2, SHAPE.b1, SHAPE.b2, SHAPE.b3, SHAPE.c1, SHAPE.c2, SHAPE.c3, SHAPE.c4, SHAPE.slab];
const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], BITS = new Uint8Array(65536); for (let i = 1; i < 65536; i++) BITS[i] = BITS[i >> 1] + (i & 1);
const count = v => BITS[v & 65535] + BITS[v >>> 16], N = 8, M = 12;
// a form as bits: 512 points in a block, 144 on each of its faces
const volume = test => { const a = new Uint32Array(16); let n = 0; for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++, n++) if (test((x + 0.52) / N - 0.5, (y + 0.47) / N - 0.5, (z + 0.55) / N - 0.5)) a[n >> 5] |= 1 << (n & 31); return a; };
const side = (test, d) => { const a = new Uint32Array(5), ax = d.findIndex(Boolean), p = [0, 0, 0]; p[ax] = d[ax] * 0.497; const [e, f] = [0, 1, 2].filter(q => q !== ax); let n = 0; for (let i = 0; i < M; i++) for (let j = 0; j < M; j++, n++) { p[e] = (i + 0.52) / M - 0.5; p[f] = (j + 0.46) / M - 0.5; if (test(...p)) a[n >> 5] |= 1 << (n & 31); } return a; };
const unlike = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += count(a[i] ^ b[i]); return n; };
// every shape every way round that differs, with nothing and a whole block first; off[f][a][b]: how unlike faces a and b are
let all = null;
function shapes() {
  if (all) return all; const list = [], seen = new Set(), faces = [[], [], []], ids = [new Map(), new Map(), new Map()];
  const add = (shape, test) => { const vol = volume(test), key = vol.join(); if (seen.has(key)) return; seen.add(key); const face = DIRS.map((d, i) => { const s = side(test, d), k = s.join(), m = ids[i >> 1]; if (!m.has(k)) { m.set(k, faces[i >> 1].length); faces[i >> 1].push(s); } return m.get(k); }); list.push({ shape, vol, face }); };
  add(null, () => false); add('full', () => true);
  for (const shape of KINDS) for (let s = 0; s < 6; s++) for (let t = 0; t < 4; t++) { const q = { shape, side: s, turn: t }; add(q, (x, y, z) => solidAt(q, x, y, z)); }
  // (each as it looks in a mirror across x, across z, and with x and z changed over)
  const as = f => list.map((s, n) => { if (n < 2) return n; const v = volume((x, y, z) => solidAt(s.shape, ...f(x, y, z))); let best = n, low = 1e9; list.forEach((o, i) => { const u = i > 1 ? unlike(o.vol, v) : 1e9; if (u < low) { low = u; best = i; } }); return best; });
  const turned = { x: as((x, y, z) => [-x, y, z]), z: as((x, y, z) => [x, y, -z]), d: as((x, y, z) => [z, y, x]) };
  const off = faces.map(l => l.map(a => Float32Array.from(l, b => unlike(a, b) / (M * M)))); return all = { list, off, turned };
}
// inside(x, y, z), in blocks from the corner of block (0, 0, 0); size: [blocks along, up, in]. fold: what it is the same under, any of 'x' and 'z' (from
// both sides of its middle) and 'd' (x and z changed over): one part is worked out and the others are its images. seam: how much a step between two blocks counts against being off the form. Gives { at(i, j, k): null, 'full' or { shape, side, turn }, steps: what steps are left }
export function fitShapes(inside, [w, h, d], { fold = '', seam = 1.2, rounds = 60, keep = 36, seed = 1 } = {}) {
  const { list, off, turned } = shapes(), at = (i, j, k) => i + w * (k + d * j), pick = new Int16Array(w * h * d).fill(-1), cells = [];
  // (the images of a place: [index, the turns its shape takes])
  const flip = { x: ([i, j, k]) => [w - 1 - i, j, k], z: ([i, j, k]) => [i, j, d - 1 - k], d: ([i, j, k]) => [k, j, i] };
  const images = (i, j, k) => { let l = [[[i, j, k], '']]; for (const f of fold) l = l.concat(l.map(([p, t]) => [flip[f](p), t + f])); const had = new Set(); return l.map(([p, t]) => [at(...p), t]).filter(([p]) => !had.has(p) && had.add(p)); };
  const set = (c, n) => { for (const [p, t] of c.all) { let m = n; for (const f of t) m = turned[f][m]; pick[p] = m; } };
  for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) {
    if (pick[at(i, j, k)] >= 0) continue;
    let some = 0; for (const x of [0.02, 0.5, 0.98]) for (const y of [0.02, 0.5, 0.98]) for (const z of [0.02, 0.5, 0.98]) some += inside(i + x, j + y, k + z) ? 1 : 0;
    const all = images(i, j, k); if (!some || some === 27) { set({ all }, some ? 1 : 0); continue; }
    const v = volume((x, y, z) => inside(i + 0.5 + x, j + 0.5 + y, k + 0.5 + z)), c = list.map((s, n) => [unlike(s.vol, v) / 512, n]).sort((a, b) => a[0] - b[0]).slice(0, keep), q = { i, j, k, c, all };
    // (one on a middle line has to be its own image)
    const own = images(i, j, k).length < 2 ** fold.length ? [...fold].filter(f => at(...flip[f]([i, j, k])) === at(i, j, k)) : []; if (own.length) { const l = list.map((s, n) => [unlike(s.vol, v) / 512, n]).filter(([, n]) => own.every(f => turned[f][n] === n)).sort((a, b) => a[0] - b[0]); q.c = l.slice(0, keep); }
    if (q.c[0][0] < 0.012) q.c = q.c.slice(0, 1);      // (a shape that is the form itself: nothing to weigh up)
    cells.push(q); set(q, q.c[0][1]);
  }
  let s = seed; const rand = () => { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((s ^ s >>> 13) >>> 0) / 4294967296; };
  const next = (i, j, k, q) => { const [a, b, c] = DIRS[q], x = i + a, y = j + b, z = k + c; return x < 0 || z < 0 || y < 0 || x >= w || y >= h || z >= d ? y < 0 ? 1 : y >= h && inside(i + 0.5, h + 0.01, k + 0.5) ? 1 : 0 : pick[at(x, y, z)]; };
  const cost = (c, n, fit) => { let e = fit; for (let q = 0; q < 6; q++) { const o = next(c.i, c.j, c.k, q); e += seam * off[q >> 1][list[n].face[q]][list[o].face[q ^ 1]]; } return e; };
  for (let r = 0; r < rounds; r++) {
    const T = r > rounds - 8 ? 0 : 0.35 * (1 - r / (rounds - 8)) ** 2; let moved = 0;
    for (const c of cells) {
      const was = pick[at(c.i, c.j, c.k)]; let best = was, low = 1e9;
      for (const [fit, n] of c.c) { const e = cost(c, n, fit) - (T ? T * Math.log(1 / (1 - rand() * 0.9999)) : 0); if (e < low - 1e-9) { low = e; best = n; } }
      if (best !== was) { set(c, best); moved++; }
    }
    if (!T && !moved) break;
  }
  let steps = 0; for (const c of cells) for (let q = 0; q < 6; q += 2) steps += off[q >> 1][list[pick[at(c.i, c.j, c.k)]].face[q]][list[next(c.i, c.j, c.k, q)].face[q ^ 1]];
  return { at: (i, j, k) => list[pick[at(i, j, k)]].shape, steps, cells: cells.length };
}
