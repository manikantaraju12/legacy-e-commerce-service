const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateDiscount } = require('../../src/services/discount');

test('returns original total for zero discount', () => {
  assert.equal(calculateDiscount(100, 0), 100);
});

test('returns zero for full discount', () => {
  assert.equal(calculateDiscount(100, 1), 0);
});

test('returns zero for negative totals', () => {
  assert.equal(calculateDiscount(-10, 0.2), 0);
});
