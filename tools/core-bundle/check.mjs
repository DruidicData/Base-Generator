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
console.log(`${bad ? `${bad} differ` : 'all the same'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(bad ? 1 : 0);
