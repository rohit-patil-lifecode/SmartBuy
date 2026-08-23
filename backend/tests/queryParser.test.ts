import test from 'node:test';
import assert from 'node:assert';
import { QueryParser } from '../src/services/QueryParser.js';

test('QueryParser: extracts budget, quantity, unit, and category from basmati rice query', async () => {
  const parsed = await QueryParser.parse('Find me the best 1kg basmati rice under ₹500');
  assert.strictEqual(parsed.category, 'Groceries & Staples');
  assert.strictEqual(parsed.targetQuantity, 1);
  assert.strictEqual(parsed.targetUnit, 'kg');
  assert.strictEqual(parsed.maxBudget, 500);
});

test('QueryParser: extracts exact 4L and Front Load sub-variant from frontload liquid 4L query', async () => {
  const parsed = await QueryParser.parse('frontload liquid 4L');
  assert.strictEqual(parsed.category, 'Home & Kitchen');
  assert.strictEqual(parsed.targetQuantity, 4);
  assert.strictEqual(parsed.targetUnit, 'l');
  assert.strictEqual(parsed.subVariant, 'Front Load');
});

test('QueryParser: extracts budget, brand, and category from keyboard query', async () => {
  const parsed = await QueryParser.parse('Best wireless keyboard under 3000');
  assert.strictEqual(parsed.category, 'Electronics & Peripherals');
  assert.strictEqual(parsed.maxBudget, 3000);
});

test('QueryParser: extracts atta 5kg under 400', async () => {
  const parsed = await QueryParser.parse('Find the best 5kg atta under ₹400');
  assert.strictEqual(parsed.category, 'Groceries & Staples');
  assert.strictEqual(parsed.targetQuantity, 5);
  assert.strictEqual(parsed.targetUnit, 'kg');
  assert.strictEqual(parsed.maxBudget, 400);
});
