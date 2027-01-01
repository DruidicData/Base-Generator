// The captive star on larger bases without a machine hall, in whole blocks, mirrored ones and ones with a factory's roofs and chimneys too
import test from 'node:test';
import assert from 'node:assert/strict';
import { ON, checkStars } from './gigasite-check.mjs';

test('gigasite: the same on larger bases, mirrored, and beside raised roofs and chimneys', () => {
  assert.ok(checkStars(n => [{ seed: n + 9, width: 128, length: 112, floors: 1 + n % 3, mirror: n % 2 === 0, symmetric: n % 4 === 1, raisedRoofs: 'theme', roofChimneys: '2' }]) >= ON.length - 2);
});
