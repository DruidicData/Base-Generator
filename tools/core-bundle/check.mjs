// Runs out/planner-core.js in a bare JavaScript context (node:vm: no browser, no Node globals, no require), as the
// mod's engine will, and checks it builds every plan in tools/parity/page-schematics.jsonl byte for byte as the page
// does, and that Randomize gives what the page's shared code gives from the same seed.
//   node check.mjs              (exit 1 on any difference)
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parityPlans, catalogJson, pageSettings, lcg } from '../parity/plans.mjs';
import { catalogFrom, compute, randomBase } from '../../docs/js/pipeline.js';
import { turnModel } from '../../docs/js/turn.js';
import { schematicNBT } from '../../docs/js/schematic.js';
import * as G from '../../docs/js/gradients.js';
import { GRADIENT_PARTS } from '../../docs/js/build.js';
import { setProgress } from '../../docs/js/colour.js';
import { progressIndex } from '../../docs/js/pipeline.js';
import { menuForm } from '../../docs/js/menuform.js';
import { roomsForm, recolorRooms } from '../../docs/js/rooms.js';
import { resultNotes, lightLevels } from '../../docs/js/results.js';
import TILES from './gen/contrast.js';

const here = p => fileURLToPath(new URL(p, import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const ctx = vm.createContext({});
vm.runInContext(readFileSync(here('out/planner-core.js'), 'utf8'), ctx, { filename: 'planner-core.js' });
const Core = ctx.PlannerCore;
const leaked = ['TextEncoder', 'CompressionStream', 'window', 'document', 'fetch'].filter(n => vm.runInContext(`typeof ${n}`, ctx) !== 'undefined');
let bad = 0;
const say = (ok, line) => { if (!ok) bad++; console.log(`${ok ? 'same' : 'DIFFERENT'}  ${line}`); };
if (leaked.length) say(false, `the bare context has ${leaked.join(', ')}`);

const t0 = Date.now();
const rows = Core.init(readFileSync(here('out/blocks.json'), 'utf8'));
console.log(`planner ${Core.version}, ${rows} blocks, ${Core.themes().length} themes`);

const expected = readFileSync(here('../parity/page-schematics.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
parityPlans(expected.length).forEach((S, i) => {
  const g = Core.generate(JSON.stringify(S));
  say(sha(g.nbt) === expected[i].sha256, `plan ${i} ${S.style} seed ${S.seed}: ${g.width}×${g.height}×${g.length}, ${g.warnings.length} warnings`);
});

const json = catalogJson(), cat = catalogFrom(json), { adopt } = pageSettings(json);
for (let k = 0; k < 6; k++) {
  const start = k % 2 ? { progress: json.tiers[k] } : {};
  const r = Core.randomize(JSON.stringify(start), 900 + k);
  const want = randomBase(adopt(start), cat, lcg(900 + k));
  const got = r.settings && sha(Core.generate(r.settings).nbt);
  const exp = want.S && sha(schematicNBT(turnModel(compute(want.S, cat).model, want.S.facing & 3)));
  say(got === exp && r.tried === want.tried, `randomize ${k} from ${start.progress || 'no progress'}: ${r.tried} tries`);
}
const share = JSON.parse(Core.adopt('{"style":"castle"}'));
say(share.style === 'castle' && share.palette && share.palette.wall, 'adopt fills the defaults and the theme');
const set = JSON.parse(Core.set(Core.adopt('{"floors":2}'), 'atrium', '9'));
say(set.atrium === 2 && Core.set('{}', 'rooms', '"x"') === null, 'set keeps a setting in its range and refuses what is not a value');
const fm = JSON.parse(Core.form(Core.lock(Core.adopt('{}'), '["width"]')));
say(fm.panels[0].groups[0].items.find(i => i.key === 'width').locked === true && fm.panels[0].locks === 'some', 'form shows a padlock locked');
const pm = JSON.parse(Core.pickMenu(Core.adopt('{}'), '{"key":"windows","value":"tall"}'));
say(pm.windows === 'tall' && Core.menus(JSON.stringify(pm)) === JSON.stringify(menuForm(pm)) && Core.pickMenu('{}', '{"key":"nope"}') === null, 'the picture menus: a choice made, and the same data as the page\'s code');
const own = JSON.parse(Core.addOwn(Core.adopt('{"fineDetail":"tiles"}'), 'centerpiece', 'wedge.obj', Buffer.from('v 0 0 0\nv 2 0 0\nv 2 0 2\nv 0 0 2\nv 0 2 0\nv 2 2 0\nf 1 2 3 4\nf 1 2 6 5\nf 5 6 3 4\nf 1 4 5\nf 2 3 6\n').toString('base64'), 2, '')), ownS = JSON.parse(own.settings), ownM = JSON.parse(Core.menus(own.settings)).own;
say(ownS.centerpiece === 'own-' + ownS.ownPieces[0].id && ownM[0].name === 'wedge' && ownM[0].dots.length === ownM[0].w * ownM[0].h && ownM[0].dots.trim() && JSON.parse(Core.addOwn('{}', 'centerpiece', 'a.schematic', 'AAAA', 0, '')).settings === null && !JSON.parse(Core.dropOwn(own.settings, ownM[0].id)).ownPieces.length, 'a piece of your own: read, pictured and taken out; a broken file is refused');
const th = Core.themes()[1], used = JSON.parse(Core.useTheme(Core.adopt('{}'), JSON.stringify(th).slice(1, -1)));
const bf = JSON.parse(Core.blocks(JSON.stringify(used)));
say(bf.preset === th && bf.themes.some(t => t.chosen && t.name === th) && bf.groups[0].parts[0].block && Core.useTheme('{}', 'no such theme') === null, 'useTheme and blocks give the theme chosen');
const parted = JSON.parse(Core.setPart(JSON.stringify(used), 'wall', '{"id":"minecraft:stone","meta":0,"glow":false}'));
say(parted.palette.wall.id === 'minecraft:stone' && parted.preset === null && Core.setPart('{}', 'nope', '{"id":"minecraft:stone"}') === null, 'setPart changes a part and leaves the theme');
const ad = Core.adapt(Core.adopt('{"progress":' + JSON.stringify(JSON.parse(Core.form('{}')).panels.flatMap(p => p.groups.flatMap(g => g.items)).find(i => i.key === 'progress').options[1][0]) + '}'));
const mats = JSON.parse(Core.generate(ad.settings).materials);
say(/Undo goes back\.$/.test(ad.note) && mats.rows.length > 0 && mats.rows.every(r => !r.above || r.shape != null || r.glow), 'adapt swaps blocks past the progress; materials list the build');
const pk = JSON.parse(Core.pick('{}', '{"q":"black concrete","limit":5}')), pc = JSON.parse(Core.pick('{}', '{"mode":"colour","hex":"ff0000","limit":3}'));
say(pk.rows.length > 0 && pk.rows.every(r => /black/i.test(r.label + r.id)) && pc.rows.length === 3 && pc.rows[0].tags[0][1] === 'm', 'pick finds blocks by name and by colour');

// the gradient maker, the palette generator, the rooms and the results notes over random plans: the core against
// the page's shared code, step by step
const key = r => (r ? `${r.id}:${r.meta | 0}` : '-');
const busy = r => (r && r.tile >= 0 ? TILES[r.tile] || 0 : 0);
parityPlans(8).forEach((S0, i) => {
  const S = adopt(S0), sj = JSON.stringify(S);
  setProgress(progressIndex(S, cat));
  const part = GRADIENT_PARTS[i % GRADIENT_PARTS.length];
  const ops = [{ open: part.key }, { n: 9 }, { blend: 'dither' }, { middle: true }, { filter: 'build', on: true }, { pin: 2, ref: { id: 'minecraft:stone', meta: 0 } }, { remove: 1 }];
  let gd = null, want = null, same = true, view;
  for (const op of ops) {
    const out = JSON.parse(Core.gradient(sj, JSON.stringify(gd), JSON.stringify(op)));
    gd = out.gd; view = out.view;
    setProgress(progressIndex(S, cat));
    if (op.open) want = G.openGradient(S, cat, part);
    else if (op.n) G.setGradientSteps(want, op.n);
    else if (op.blend) want.blend = op.blend;
    else if (op.middle) G.addGradientMiddle(want);
    else if (op.filter) G.setGradientFilter(want, op.filter, op.on);
    else if (op.pin != null) G.pinGradientStep(want, op.pin, op.ref);
    else if (op.remove != null) G.removeGradientStop(want, op.remove);
    G.resolveGradient(cat, want, busy);
    same = same && view.steps.map(key).join() === want.steps.map(key).join() && JSON.stringify(view.preview) === JSON.stringify(G.gradientPreview(want, S.seed));
  }
  const applied = JSON.parse(Core.applyGradient(sj, JSON.stringify(gd)));
  const S2 = adopt(S0); G.applyGradient(S2, want);
  say(same && JSON.stringify(applied.gradients) === JSON.stringify(S2.gradients), `gradient ${i} for ${part.key}: ${view.steps.length} steps`);

  const pops = [{ open: true }, { scheme: JSON.parse(Core.palette(sj, null, '{"open":true}')).view.schemes[i % 3].key }, { contrast: 'strong' }, { shuffle: true }, { hex: 'c03030' }, { part: 'floor' }, { gradient: 'wall' }, { filter: 'same', on: false }, { from: { id: 'minecraft:planks', meta: 1 } }];
  let pg = null, pw = null, pv; same = true;
  for (const op of pops) {
    const out = JSON.parse(Core.palette(sj, JSON.stringify(pg), JSON.stringify(op)));
    pg = out.pg; pv = out.view;
    setProgress(progressIndex(S, cat));
    if (op.open) pw = G.openPalette(S, cat);
    else if (op.scheme) G.setPaletteScheme(pw, op.scheme);
    else if (op.contrast) G.setPaletteContrast(pw, op.contrast);
    else if (op.shuffle) G.shufflePalette(pw);
    else if (op.hex) G.setPaletteHex(pw, op.hex);
    else if (op.part) G.togglePalettePart(pw, op.part);
    else if (op.gradient) G.togglePaletteGradient(pw, op.gradient);
    else if (op.filter) G.setPaletteFilter(pw, op.filter, op.on);
    else if (op.from) G.paletteFromBlock(cat, pw, op.from);
    G.resolvePalette(cat, pw, busy);
    const rows = G.paletteRows(S, cat, pw);
    same = same && pv.parts.map(r => key(r.block) + r.on).join() === rows.parts.map(r => key(r.block) + r.on).join()
      && pv.grads.map(g => g.steps.map(key).join('/')).join() === rows.grads.map(g => g.steps.map(key).join('/')).join();
  }
  const pa = JSON.parse(Core.applyPalette(sj, JSON.stringify(pg)));
  const S3 = adopt(S0); setProgress(progressIndex(S3, cat)); G.applyPalette(S3, pw);
  say(same && JSON.stringify(pa.palette) === JSON.stringify(S3.palette) && JSON.stringify(pa.gradients) === JSON.stringify(S3.gradients), `palette ${i}: ${pv.parts.filter(p => p.on).length} parts`);

  const g = Core.generate(sj), r = compute(S, cat);
  const re = JSON.parse(Core.room(sj, '{"do":"recolor","rot":2}')), S4 = adopt(S0); recolorRooms(S4, 3);
  say(JSON.stringify(g.notes) === JSON.stringify(resultNotes(S, cat, r)) && g.rooms === JSON.stringify(roomsForm(S, cat, r.plan, r.model.storeys)) && g.light === JSON.stringify(lightLevels(r.stats))
    && re.accentShift === S4.accentShift, `plan ${i}: notes, rooms and light levels`);
});
console.log(`${bad ? `${bad} differ` : 'all the same'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(bad ? 1 : 0);
