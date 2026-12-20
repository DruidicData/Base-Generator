// The planner tells players about the in-game mod: a link that stays in About (and the footer and the Export
// dialog), and a window shown once, on the first visit, that is never shown again once it has been closed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const MOD = 'https://github.com/DruidicData/GTNH-Base-Planner';

test('mod link: About, the footer and the Export dialog link to the in-game mod', () => {
  const html = read('docs/index.html');
  const about = html.slice(html.indexOf('data-pnl="about"'), html.indexOf('</section>', html.indexOf('data-pnl="about"')));
  assert.ok(about.includes(`href="${MOD}#readme"`), 'About links to the mod');
  assert.ok(about.includes(`href="${MOD}/releases/latest"`), 'About links to the mod download');
  const credits = about.slice(about.indexOf('<footer class="credits">'));
  assert.ok(credits.includes(`href="${MOD}#readme"`), 'the footer links to the mod');
  const exp = html.slice(html.indexOf('<dialog id="exportDlg"'), html.indexOf('</dialog>', html.indexOf('<dialog id="exportDlg"')));
  assert.ok(exp.includes(`href="${MOD}#readme"`), 'the Export dialog links to the mod');
});

test('mod link: the one-time window links to the mod, and once closed is not shown again', () => {
  const html = read('docs/index.html');
  const dlg = html.slice(html.indexOf('<dialog id="modDlg"'), html.indexOf('</dialog>', html.indexOf('<dialog id="modDlg"')));
  assert.ok(dlg, 'the page has the window');
  assert.ok(dlg.includes(`href="${MOD}/releases/latest"`) && dlg.includes(`href="${MOD}#readme"`), 'the window links to the mod');
  assert.ok(/data-close/.test(dlg), 'the window has a Close button');
  const ui = read('docs/js/ui.js');
  assert.match(ui, /md\.addEventListener\('close', \(\) => store\.set\(MOD_SEEN, true\)\)/, 'closing it, any way, remembers that');
  assert.match(ui, /if \(!store\.get\(MOD_SEEN, false\)\) md\.showModal\(\)/, 'it opens only while it has not been closed');
  assert.match(ui, /#modDlg \[data-close\]/, 'Close closes it');
});
