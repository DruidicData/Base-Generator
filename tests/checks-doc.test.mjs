// CHECKS.md lists, in plain language, every check the planner makes on a base and every automated
// test. This keeps it in step with the code: each test title and each in-app check or warning message
// must be named in a hidden `<!-- test: ... -->` or `<!-- check: ... -->` line in CHECKS.md, and
// every such line must still match something in the code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');

// the literal text of the first argument of every call to `fn(` in a source file, quotes and
// backticks alike, with escaped quotes unescaped
function literals(src, fn) {
  const re = new RegExp(`\\b${fn.replace('.', '\\.')}\\(\\s*(['\`])((?:\\\\.|(?!\\1)[^\\\\])*)\\1`, 'g');
  const out = [];
  for (const m of src.matchAll(re)) out.push(m[2].replace(/\\(['`])/g, '$1'));
  return out;
}

const doc = read('CHECKS.md');
const listed = kind => [...doc.matchAll(new RegExp(`<!-- ${kind}: (.*?) -->`, 'g'))].map(m => m[1]);

const tests = readdirSync(new URL('tests/', root)).filter(f => f.endsWith('.test.mjs'))
  .flatMap(f => literals(read(`tests/${f}`), 'test'));
const checks = [...literals(read('docs/js/check.js'), 'out.push'), ...literals(read('docs/js/build.js'), 'warnings.push')];

const HOW = 'Describe it in CHECKS.md under the right heading, in plain language, and add the hidden marker line there.';

test('CHECKS.md describes every automated test, and lists none that are gone', () => {
  assert.ok(tests.length > 20, `found the tests (${tests.length})`);
  const have = new Set(listed('test'));
  const missing = tests.filter(t => !have.has(t));
  assert.deepEqual(missing, [], `tests not in CHECKS.md:\n${missing.map(t => `  <!-- test: ${t} -->`).join('\n')}\n${HOW}`);
  const real = new Set(tests);
  const stale = [...have].filter(t => !real.has(t));
  assert.deepEqual(stale, [], `CHECKS.md lists tests that no longer exist; update or remove them:\n${stale.join('\n')}`);
});

test('CHECKS.md describes every check the planner makes in the app, and lists none that are gone', () => {
  assert.ok(checks.length > 5, `found the checks (${checks.length})`);
  const have = new Set(listed('check'));
  const missing = checks.filter(c => !have.has(c));
  assert.deepEqual(missing, [], `checks not in CHECKS.md:\n${missing.map(c => `  <!-- check: ${c} -->`).join('\n')}\n${HOW}`);
  const real = new Set(checks);
  const stale = [...have].filter(c => !real.has(c));
  assert.deepEqual(stale, [], `CHECKS.md lists checks that no longer exist; update or remove them:\n${stale.join('\n')}`);
});
