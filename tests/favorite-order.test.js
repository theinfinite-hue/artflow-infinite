import test from 'node:test';
import assert from 'node:assert/strict';
import { moveFavoriteOrder, normalizeFavoriteOrder } from '../src/favorite-order.js';

test('normalization preserves saved order, removes stale entries, and appends new favorites', () => {
  assert.deepEqual(
    normalizeFavoriteOrder(['pkg.b', 'pkg.removed', 'pkg.a', 'pkg.b'], new Set(['pkg.a', 'pkg.b', 'pkg.c'])),
    ['pkg.b', 'pkg.a', 'pkg.c']
  );
});

test('moving a favorite swaps only one adjacent position without mutating the input', () => {
  const original = ['pkg.a', 'pkg.b', 'pkg.c'];
  assert.deepEqual(moveFavoriteOrder(original, 'pkg.b', -1), ['pkg.b', 'pkg.a', 'pkg.c']);
  assert.deepEqual(moveFavoriteOrder(original, 'pkg.b', 1), ['pkg.a', 'pkg.c', 'pkg.b']);
  assert.deepEqual(original, ['pkg.a', 'pkg.b', 'pkg.c']);
});

test('invalid targets and boundary moves are safe no-ops', () => {
  assert.deepEqual(moveFavoriteOrder(['pkg.a', 'pkg.b'], 'pkg.a', -1), ['pkg.a', 'pkg.b']);
  assert.deepEqual(moveFavoriteOrder(['pkg.a', 'pkg.b'], 'pkg.b', 1), ['pkg.a', 'pkg.b']);
  assert.deepEqual(moveFavoriteOrder(['pkg.a'], 'missing', 1), ['pkg.a']);
  assert.deepEqual(moveFavoriteOrder(['pkg.a'], 'pkg.a', 0), ['pkg.a']);
});
