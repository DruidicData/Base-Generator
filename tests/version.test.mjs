// The version number agrees everywhere it is written: package.json, the planner's footer and the
// newest numbered heading of CHANGELOG.md, and it is a semantic version (MAJOR.MINOR.PATCH).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = f => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('version: package.json, the page footer and the newest CHANGELOG.md release agree, and it is MAJOR.MINOR.PATCH', () => {
  const pkg = JSON.parse(read('package.json')).version;
  assert.match(pkg, /^\d+\.\d+\.\d+$/, 'package.json has a semantic version');
  const page = read('docs/index.html').match(/id="version">Version (\d+\.\d+\.\d+)</);
  assert.ok(page, 'the footer shows the version');
  assert.equal(page[1], pkg, 'the footer shows the package version');
  const log = read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+) — \d{4}-\d{2}-\d{2}$/m);
  assert.ok(log, 'CHANGELOG.md has a numbered release heading');
  assert.equal(log[1], pkg, 'the newest release in CHANGELOG.md is the package version');
});
