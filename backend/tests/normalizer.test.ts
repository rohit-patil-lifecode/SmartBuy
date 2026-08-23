import test from 'node:test';
import assert from 'node:assert';
import { Normalizer } from '../src/services/Normalizer.js';

test('Normalizer: calculates effective price correctly', () => {
  const effective = Normalizer.calculateEffectivePrice(450, 40, 5, 40);
  assert.strictEqual(effective, 455);
});

test('Normalizer: normalizes 500g to 0.5kg with unit price ₹480/kg for ₹240', () => {
  const { normalizedValue, normalizedUnit } = Normalizer.normalizeQuantity(500, 'g');
  assert.strictEqual(normalizedValue, 0.5);
  assert.strictEqual(normalizedUnit, 'kg');

  const { unitPrice, unitPriceDisplay } = Normalizer.calculateUnitPrice(240, normalizedValue, normalizedUnit);
  assert.strictEqual(unitPrice, 480);
  assert.strictEqual(unitPriceDisplay, '₹480.00 / kg');
});

test('Normalizer: normalizes 5kg atta at ₹379 to ₹75.80/kg', () => {
  const { normalizedValue, normalizedUnit } = Normalizer.normalizeQuantity(5, 'kg');
  assert.strictEqual(normalizedValue, 5);
  assert.strictEqual(normalizedUnit, 'kg');

  const { unitPrice, unitPriceDisplay } = Normalizer.calculateUnitPrice(379, normalizedValue, normalizedUnit);
  assert.strictEqual(unitPrice, 75.8);
  assert.strictEqual(unitPriceDisplay, '₹75.80 / kg');
});
