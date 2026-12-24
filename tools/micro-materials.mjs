// Writes docs/js/micromats.js: the catalogue's full blocks that Forge microblocks can be cut from. Forge Multipart
// only takes blocks on its list, which is made of
//   - its own blocks of the plain game (DefaultContent in ForgeMultipart 1.7.18),
//   - the pack's config/microblocks.cfg, where a line names a block by its registry name,
//   - every solid Chisel block (its CarvableHelper registers them), except the glowing ones (class
//     BlockCarvableGlowie, such as neonite), which it registers under another name.
// A block that isn't on the list shows in game as "missing".
//   node tools/micro-materials.mjs <instance>/.minecraft/config/microblocks.cfg
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const at = p => new URL(`../${p}`, import.meta.url), cfg = process.argv[2];
if (!cfg) { console.error('give the path of the pack\'s microblocks.cfg'); process.exit(1); }
const metas = s => s.split(',').flatMap(r => { const [a, b = a] = r.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); });
const list = new Map(), add = (id, ms) => list.set(id, new Set([...(list.get(id) || []), ...ms]));
for (const q of ('stone cobblestone sponge lapis_block gold_block iron_block brick_block bookshelf mossy_cobblestone obsidian diamond_block snow clay netherrack soul_sand '
  + 'glowstone nether_brick end_stone emerald_block redstone_block quartz_block hardened_clay coal_block packed_ice dirt:0-2 planks:0-5 log:0-3 log2:0-1 sandstone:0-2 '
  + 'wool:0-15 stonebrick:0-3 stained_hardened_clay:0-15').split(' ')) { const [id, m = '0'] = q.split(':'); add(`minecraft:${id}`, metas(m)); }
for (const l of readFileSync(cfg, 'utf8').split(/\r?\n/)) { const m = l.match(/^"([^"]+)"(?::([\d,-]+))?\s*$/); if (m) add(m[1].includes(':') || m[1].includes('.') ? m[1] : `minecraft:${m[1]}`, metas(m[2] || '0')); }
const game = new Map(gunzipSync(readFileSync(at('data/gtnh-2.9.2-game/blocks.jsonl.gz'))).toString().trim().split('\n').map(l => JSON.parse(l)).map(b => [`${b.id}|${b.meta}`, b]));

const cat = JSON.parse(readFileSync(at('docs/blocks.json'), 'utf8')), F = Object.fromEntries(cat.fields.map((k, i) => [k, i])), out = new Map();
for (const r of cat.blocks) {
  const id = r[F.id], meta = r[F.meta], g = game.get(`${id}|${meta}`);
  if (r[F.flags] & (1 | 4 | 16) || !g || !g.opaque || g.te) continue;
  if (list.get(id)?.has(meta) || id.startsWith('chisel:') && !/Glowie/.test(g.cls)) out.set(id, [...(out.get(id) || []), meta]);
}
const ranges = ms => { const s = []; for (const m of ms.sort((a, b) => a - b)) { const l = s.at(-1); if (l && l[1] === m - 1) l[1] = m; else s.push([m, m]); } return s.map(([a, b]) => a === b ? a : `${a}-${b}`).join(','); };
const rows = [...out].sort(([a], [b]) => a < b ? -1 : 1).map(([id, ms]) => `${id} ${ranges(ms)}`);
writeFileSync(at('docs/js/micromats.js'), `// The full blocks Forge microblocks can be cut from, with their metas. Written by tools/micro-materials.mjs; don't edit.
const LIST = \`
${rows.join('\n')}
\`;
const CUT = new Set();
for (const row of LIST.trim().split('\\n')) {
  const [id, ms] = row.split(' ');
  for (const r of ms.split(',')) { const [a, b = a] = r.split('-'); for (let m = +a; m <= +b; m++) CUT.add(\`\${id}|\${m}\`); }
}
export const canCut = b => !!b && CUT.has(\`\${b.id}|\${b.meta | 0}\`);
`);
console.log(`${rows.length} blocks, ${[...out.values()].reduce((n, m) => n + m.length, 0)} with their metas`);
