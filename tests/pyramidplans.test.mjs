// Pyramid phase 7, batch 2: the Ziggurat and Nubian plans, the triple stair and the Top setting.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { catalogFrom, compute } from '../docs/js/pipeline.js';
import { DEFAULT, presets } from '../docs/js/themes.js';
import { problems } from '../docs/js/check.js';
import { FLOOR, OUT, pyramidPlanOf, pyramidTopOf, pyramidTriple, pyramidStairSides } from '../docs/js/layout.js';
import { floorToFloor } from '../docs/js/plans.js';
import { formState } from '../docs/js/settings.js';

const cat = catalogFrom(JSON.parse(readFileSync(new URL('../docs/blocks.json', import.meta.url), 'utf8')));
const plan = (o = {}) => {
  const S = { ...DEFAULT(), style: 'pyramid', floors: 4, rooms: 9, width: 72, length: 72, preset: 'Desert tomb', ...o };
  S.palette = { ...presets(cat)[S.preset] };
  return S;
};
// a build with the helpers the tests share: its blocks, and where a player walks to from a cell
// (one up, three down a step; ladders)
function built(o) {
  const S = plan(o), r = compute(S, cat), m = r.model, { W, L, H, vox, pal } = m;
  const at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= L ? 0 : vox[x + W * (z + L * y)], P = (x, y, z) => { const v = at(x, y, z); return v ? pal[v] : null; };
  const lad = (x, y, z) => P(x, y, z)?.id === 'minecraft:ladder', open = (x, y, z) => !at(x, y, z) || lad(x, y, z);
  const stand = (x, y, z) => open(x, y, z) && open(x, y + 1, z) && (lad(x, y, z) || (at(x, y - 1, z) && !lad(x, y - 1, z)) || lad(x, y - 1, z));
  const walk = start => {
    const key = (x, y, z) => x + W * (z + L * y), seen = new Uint8Array(W * L * (H + 2)), q = [start];
    seen[key(...start)] = 1;
    while (q.length) {
      const [x, y, z] = q.pop(), next = [];
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const dy of [1, 0, -1, -2, -3]) {
        if (dy === 1 && !open(x, y + 2, z)) continue;
        if (dy < 0 && !(open(x + dx, y, z + dz) && open(x + dx, y + 1, z + dz))) continue;
        next.push([x + dx, y + dy, z + dz]);
      }
      if (lad(x, y, z) || lad(x, y - 1, z)) next.push([x, y + 1, z], [x, y - 1, z]);
      for (const n of next) if (n[0] >= 0 && n[2] >= 0 && n[0] < W && n[2] < L && n[1] > 0 && n[1] <= H && stand(...n) && !seen[key(...n)]) { seen[key(...n)] = 1; q.push(n); }
    }
    return (x, y, z) => !!seen[key(x, y, z)];
  };
  return { S, r, m, W, L, H, at, P, walk, lays: r.plan.lays, pyr: r.plan.lays.pyramid, y: k => m.storeys[k].y, found: () => problems(r.plan.lays, m, r.stats, S.origin, { symmetric: S.symmetric, mirror: S.mirror }) };
}
const everyRoom = (b, can) => { for (const st of b.m.storeys) for (const sp of st.lay.spaces) if (sp.area) assert.ok(st.lay.sid.some((s, i) => s === sp.id && st.lay.type[i] === FLOOR && can(i % b.W, st.y + 1, (i / b.W) | 0)), `${sp.name} (floor ${st.k + 1}) walked to`); };

for (const [name, o] of [
  ['chambers', { pyramidPlan: 'ziggurat' }],
  ['low floors, a longer plot, cross floors', { pyramidPlan: 'ziggurat', storeyH: 4, width: 88, length: 72, pyramidRooms: 'cross' }],
  ['a step pyramid with one, shapes off', { pyramidPlan: 'step', pyramidStairs: 'triple', shapes: false }],
  ['mirrored front to back: one on the front and one on the back', { pyramidPlan: 'ziggurat', mirror: true, width: 72, length: 80 }],
]) {
  test(`triple stair (${name}): three flights meet under a gate on the first terrace, each walked up from its foot, passing every check`, () => {
    const b = built(o), { S, W, pyr } = b, rise = floorToFloor(S), y0 = b.y(0), B = pyr.box;
    assert.deepEqual(b.found(), []);
    assert.equal(b.m.seams.length, 0);
    assert.ok(pyr.inset >= rise + 2, 'a walk 2 wide on the terrace');
    const sides = pyramidStairSides(S, pyr.plan);
    assert.deepEqual(sides, S.mirror ? ['S', 'N'] : ['S']);
    for (const s of sides) {
      const sg = s === 'S' ? 1 : -1, w = s === 'S' ? B.z1 : B.z0;
      // the gate: a roof over the landing, 4 clear under it, the landing level with the first terrace
      const x = W >> 1, zl = w + 2 * sg;
      for (let y = 1; y <= 4; y++) assert.equal(b.at(x, y0 + rise + y, zl), 0);
      assert.ok(b.at(x, y0 + rise, zl) && b.at(x, y0 + rise + 5, zl), 'the landing and the gate\'s roof');
      // the three feet: straight out, and along the wall from the west and the east. With the other two closed
      // off, each still leads up to the landing.
      const rows = (z0, z1, x0, x1) => { const out = []; for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let q = x0; q <= x1; q++) if (/stairs/.test(b.P(q, y0 + 1, z)?.id || '')) out.push([q, z]); return out; };
      const west = rows(w + sg, w + 3 * sg, 0, x - 6), east = rows(w + sg, w + 3 * sg, x + 6, W - 1), front = rows(w + 4 * sg, w + 30 * sg, 0, W - 1);
      assert.equal(west.length, 3); assert.equal(east.length, 3); assert.ok(front.length >= 2);
      const col = new Set(west.map(c => c[0])), row = new Set(front.map(c => c[1]));
      assert.equal(col.size, 1); assert.equal(row.size, 1);
      for (let j = 1; j < rise; j++) {
        assert.match(b.P(west[1][0] + j - 1, y0 + j, w + 2 * sg)?.id || '', /stairs/, `west flight, step ${j}`);
        assert.match(b.P(east[1][0] - j + 1, y0 + j, w + 2 * sg)?.id || '', /stairs/, `east flight, step ${j}`);
        assert.match(b.P(x, y0 + j, front[0][1] - (j - 1) * sg)?.id || '', /stairs/, `front flight, step ${j}`);
      }
      const can = b.walk([front[0][0], y0 + 1, front[0][1] + sg]);
      assert.ok(can(x, y0 + rise + 1, zl), 'the landing walked to');
      assert.ok(can(B.x0 + 2, y0 + rise + 1, w - 2 * sg), 'out onto the first terrace');
      everyRoom(b, can);
    }
  });
}

test('ziggurat: the top floor is the shrine, buttresses stand along the walls below it, and mirrored both ways it has one straight stair up each side', () => {
  const b = built({ pyramidPlan: 'ziggurat' }), N = b.lays.length;
  assert.deepEqual(b.lays[N - 1].spaces.filter(s => s.area).map(s => s.name), ['Shrine']);
  for (const st of b.m.storeys.slice(0, -1)) {
    const T = (x, z) => st.lay.type[x + z * b.W], full = (x, z) => { for (let y = st.y + 1; y < b.m.storeys[st.k + 1].y; y++) if (!b.at(x, y, z)) return false; return true; };
    const n = st.k * b.pyr.inset, z = b.pyr.box.z0 + n - 1;
    let piers = 0;
    for (let x = b.pyr.box.x0 + n; x <= b.pyr.box.x1 - n; x++) if (T(x, z) === OUT && full(x, z)) { piers++; assert.ok(full(b.W - 1 - x, z), 'mirrored about the middle'); }
    assert.ok(piers >= 4, `${piers} buttress columns on floor ${st.k + 1}`);
  }
  const m = built({ pyramidPlan: 'ziggurat', symmetric: true });
  assert.equal(pyramidTriple(m.S, 'ziggurat'), false);
  assert.deepEqual(m.found(), []);
  assert.equal(m.lays[m.lays.length - 1].sideDoors.length, 4);
});

for (const [name, o] of [['smooth faces', {}], ['stepped faces, a small plot', { width: 40, length: 40, pyramidFaces: 'stepped', rooms: 4 }], ['mirrored both ways', { symmetric: true }], ['the lowest floors, odd room sizes', { storeyH: 3, oddRooms: true }]]) {
  test(`nubian (${name}): faces twice as steep, more floors on the plot, a chapel behind a pylon at the front, passing every check`, () => {
    const b = built({ pyramidPlan: 'nubian', floors: 5, ...o }), t = built({ pyramidPlan: 'true', floors: 5, ...o }), { box, inset } = b.pyr, rise = floorToFloor(b.S);
    assert.deepEqual(b.found(), []);
    assert.equal(b.m.seams.length, 0);
    assert.equal(inset, Math.max(3, Math.ceil(rise / 2)));
    assert.ok(b.lays.length >= t.lays.length);
    if (b.S.width === 40) assert.ok(b.lays.length > t.lays.length, 'more floors than a true pyramid');
    // nothing of the floors stands out through the faces: each column in from the edge is topped no lower than its
    // neighbour further out, one inset higher by a floor to floor
    const top = (x, z) => { let y = b.H - 1; while (y > 0 && !b.at(x, y, z)) y--; return y; }, xm = (box.x0 + box.x1) >> 1, base = top(box.x0, box.z0 + 8);
    for (let c = 0; c <= Math.min(20, ((box.x1 - box.x0) >> 1) - 5); c++) {
      const want = Math.floor(c / inset) * rise + Math.ceil(((c % inset) + 1) * rise / inset) - 1;
      const z = box.z0 + 1 + ((box.z1 - box.z0) >> 1) + 3;
      assert.equal(top(box.x0 + c, z), base + want - (Math.ceil(rise / inset) - 1), `${c} in from the edge`);
    }
    // the chapel: a roofed room in front of the south doorway, the pylon taller than its roof, walked through
    const y0 = b.y(0), zc = box.z1 + 3;
    assert.ok(b.at(xm, y0, zc) && !b.at(xm, y0 + 1, zc) && !b.at(xm, y0 + 2, zc));
    const roof = y => { let q = y; while (!b.at(xm, q, zc)) q++; return q; }, yR = roof(y0 + 1);
    let towers = 0;
    for (let x = xm - 12; x <= xm + 12; x++) if (b.at(x, yR + 2, box.z1 + 7)) towers++;
    assert.equal(towers, 8, 'two towers 4 wide');
    const can = b.walk([xm, y0 + 1, box.z1 + 7]);
    assert.ok(can(xm, y0 + 1, box.z1 - 1), 'in through the chapel');
    everyRoom(b, can);
    if (b.S.symmetric) for (const [x, z] of [[xm, box.z0 - 7], [box.x0 - 7, xm], [box.x1 + 7, xm]]) assert.ok(b.at(x, y0, z) && !b.at(x, y0 + 1, z), 'a chapel on every side');
  });
}

for (const p of ['true', 'step', 'nubian', 'temple', 'ziggurat']) {
  test(`pyramid top (${p}): a capstone, a landing platform with a ladder up to it, a temple room, a roof comb, passing every check`, () => {
    for (const pyramidTop of ['capstone', 'platform', 'temple', 'comb']) {
      const b = built({ pyramidPlan: p, pyramidTop, floors: 3 }), N = b.lays.length, last = b.lays[N - 1], { box, inset } = b.pyr, n = (N - 1) * inset;
      assert.deepEqual(b.found(), [], pyramidTop);
      assert.equal(b.m.seams.length, 0);
      assert.equal(b.pyr.top, pyramidTop);
      const xm = (box.x0 + box.x1) >> 1, zm = (box.z0 + box.z1) >> 1, bar = b.S.palette.bar.id;
      const top = (x, z) => { let y = b.H - 1; while (y > 0 && !b.at(x, y, z)) y--; return y; };
      const room = pyramidTop === 'temple' || pyramidTop === 'comb' || p === 'temple' || p === 'ziggurat';
      assert.equal(last.spaces.filter(s => s.area).length === 1 && !!last.spaces.find(s => s.temple), room, `${pyramidTop}: one temple room`);
      const edge = top(box.x0 + n, zm - 4);
      if (pyramidTop === 'capstone') {
        assert.ok(top(xm, zm) >= edge + 6, 'rises to a point over the top floor');
        assert.equal(b.P(xm, top(xm, zm), zm).id, bar);
      } else if (pyramidTop === 'platform') {
        // flat from edge to edge, lit in the middle, reached from the ground floor's front
        const y = top(xm, zm);
        for (let z = box.z0 + n + 1; z < box.z1 - n; z++) for (let x = box.x0 + n + 1; x < box.x1 - n; x++) assert.equal(top(x, z), y, `flat at ${x},${z}`);
        assert.equal(b.P(xm, y, zm).id, bar);
        const st = b.m.storeys[0].lay, i = st.type.findIndex((t, q) => t === FLOOR && st.spaces[st.sid[q]].kind === 'corridor' && !b.at(q % b.W, b.y(0) + 1, (q / b.W) | 0));
        assert.ok(b.walk([i % b.W, b.y(0) + 1, (i / b.W) | 0])(xm, y + 1, zm), 'the platform walked to from the ground floor');
      } else {
        // open round the temple: its floor is the terrace the faces stop at, and its doorway leads out onto it
        const y = b.y(N - 1), e = last.sideDoors.find(d => d.side === 'S');
        assert.ok(e, 'a doorway to the front');
        const [x, z] = e.cells[0];
        assert.ok(b.at(x, y, z + 1) && !b.at(x, y + 1, z + 1), 'the terrace in front of it');
        assert.equal(top(box.x0 + n - 1, zm + 6), y + (p === 'temple' ? top(box.x0 + n - 1, zm + 6) - y : 0), 'open to the sky');
        const crest = top(xm, zm) - top(xm, box.z0 + n + 2);
        assert.ok(pyramidTop === 'comb' ? crest >= 7 : crest < 7, `${pyramidTop}: a crest ${crest} high`);
      }
    }
  });
}

test('landing platform over round rooms: the ladder stands free where no straight wall takes it', () => {
  for (const o of [{ pyramidPlan: 'temple', width: 96, length: 96, floors: 2 }, { pyramidPlan: 'nubian', width: 48, length: 48, floors: 4 }]) {
    const b = built({ pyramidTop: 'platform', roomShape: 'round', ...o });
    assert.ok(!b.m.warnings.some(w => /landing platform/.test(w)), b.m.warnings.join(' '));
    assert.deepEqual(b.found(), []);
  }
});

test('ceiling gradients follow the rooms under them, not the floor above', () => {
  const steps = [0, 1, 2, 3, 4].map(i => ({ id: 'grad:ceiling', meta: i, label: `g${i}`, color: '808080', flags: 0, light: 0 }));
  const g = dir => built({ style: 'grid', floors: 3, atrium: 1, gradients: { ceiling: { steps, dir, blend: 'bands' } } });
  // floor by floor: each floor's ceilings take that floor's step, the lowest first
  const b = g('floor');
  b.m.storeys.forEach((st, k) => {
    const got = new Set(), y = k < 2 ? b.y(k + 1) : null;
    if (y != null) for (let i = 0; i < b.W * b.L; i++) { const p = b.P(i % b.W, y, (i / b.W) | 0); if (p?.id === 'grad:ceiling') got.add(p.meta); }
    if (y != null) assert.deepEqual([...got], [k * 2]);
  });
  // out from the middle of each room: the middle of a ground floor room's ceiling is no further along than its corners
  const c = g('out'), lay = c.lays[0], y = c.y(1);
  let rooms = 0;
  for (const sp of lay.spaces) {
    if (!sp.area || sp.kind !== 'room') continue;
    const { x0, x1, z0, z1 } = sp.box, near = [], far = [], cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, R = Math.hypot(x1 - x0, z1 - z0) / 2;
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const p = c.P(x, y, z), d = Math.hypot(x - cx, z - cz) / R; if (p?.id === 'grad:ceiling') (d < 0.2 ? near : d > 0.85 ? far : []).push(p.meta); }
    if (!near.length || !far.length) continue;
    rooms++; assert.ok(Math.max(...near) <= 1 && Math.min(...far) >= 3, `${sp.name}: ${near} in the middle, ${far} at the corners`);
  }
  assert.ok(rooms >= 1, `${rooms} rooms`);
});

test('necropolis round a Nubian pyramid or a ziggurat: both satellite pyramids and the chapel or triple stair fit on the smallest plot Randomize gives one', () => {
  for (const [p, o] of [['nubian', {}], ['nubian', { pyramidRooms: 'spine', pyramidTop: 'comb' }], ['ziggurat', { storeyH: 5 }], ['ziggurat', { mirror: true, storeyH: 5 }]]) {
    const b = built({ style: 'necropolis', width: 104, length: 120, floors: 3, pyramidPlan: p, ...o });
    assert.deepEqual(b.found(), [], p);
    assert.equal(b.lays[0].spaces.filter(s => s.satellite && s.area).length, b.S.mirror ? 4 : 2);
  }
});

test('pyramid plans and tops: old plans build as before; the seed still picks only True or Step; settings show where they apply', () => {
  assert.equal(DEFAULT().pyramidTop, 'auto');
  const picks = new Set();
  for (let seed = 1; seed <= 60; seed++) picks.add(pyramidPlanOf({ seed }));
  assert.deepEqual([...picks].sort(), ['step', 'true']);
  assert.deepEqual(['true', 'nubian', 'step', 'temple', 'ziggurat'].map(p => pyramidTopOf({}, p)), ['capstone', 'capstone', 'flat', 'temple', 'temple']);
  assert.equal(pyramidTopOf({ roofComb: true }, 'temple'), 'comb');
  const st = s => formState({ ...DEFAULT(), style: 'pyramid', floors: 3, ...s }).hidden;
  for (const [s, shown, hid] of [
    [{ pyramidPlan: 'ziggurat' }, ['terraceDepthF', 'pyramidStairsF', 'pyramidTopF'], ['pyramidFacesF', 'pyramidEntranceC', 'pyramidGalleryC', 'pyramidShaftsC', 'relievingChambersC', 'roofCombC']],
    [{ pyramidPlan: 'nubian' }, ['pyramidFacesF', 'pyramidShaftsC', 'relievingChambersC', 'pyramidTopF'], ['terraceDepthF', 'pyramidStairsF', 'pyramidEntranceC', 'pyramidGalleryC']],
    [{ pyramidPlan: 'step', pyramidTop: 'capstone' }, ['pyramidFacesF'], []],
    [{ pyramidPlan: 'true', pyramidTop: 'comb' }, ['pyramidEntranceC'], ['pyramidShaftsC', 'relievingChambersC']],
    [{ pyramidPlan: 'temple', pyramidTop: 'platform' }, [], ['roofCombC']],
    [{ pyramidPlan: 'true', floors: 1 }, [], ['pyramidTopF']],
  ]) { const h = st(s); for (const k of shown) assert.ok(!h[k], `${JSON.stringify(s)} shows ${k}`); for (const k of hid) assert.ok(h[k], `${JSON.stringify(s)} hides ${k}`); }
});
