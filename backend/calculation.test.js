import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateServer, validateRule } from './calculation.js';
const products = [{ id: 'p', basePrice: 450000, isActive: true }];
const rule = { witel: 40, regional: 20, dws: 25, hq: 15 };
const item = { product_id: 'p', bandwidth: 100, durasi_kontrak: 24, sla: 99 };
test('ignores forged totals and uses negotiated price', () => {
  const result = calculateServer([{ ...item, custom_price: 405000, tarif_total: 1 }], products, rule, 2e9);
  assert.equal(result.split.total_contract, 1166400000);
  assert.equal(result.items[0].tarif_total, 1166400000);
  assert.equal(['witel', 'regional', 'dws', 'hq'].reduce((sum, unit) => sum + result.split['nominal_' + unit], 0), 1166400000);
});
test('rejects invalid rules and missing active rule', () => {
  for (const value of [null, { ...rule, hq: 20 }, { ...rule, witel: -1 }, { ...rule, witel: NaN }]) assert.throws(() => validateRule(value));
});
test('rejects invalid inputs and inactive products', () => {
  for (const patch of [{ bandwidth: -1 }, { bandwidth: 1.5 }, { sla: 100 }, { durasi_kontrak: 0 }, { custom_price: -10 }, { discount_percent: 101 }, { custom_price: '5' }, { product_id: 'missing' }]) {
    assert.throws(() => calculateServer([{ ...item, ...patch }], products, rule, 2e9));
  }
  assert.throws(() => calculateServer([item], [{ ...products[0], isActive: false }], rule, 2e9));
});
test('allocates rounding remainder without losing cents', () => {
  const { split } = calculateServer([{ ...item, bandwidth: 1, durasi_kontrak: 1, sla: 95, custom_price: 1.01 }], products, rule, 10);
  assert.equal(Math.round(['witel', 'regional', 'dws', 'hq'].reduce((sum, unit) => sum + split['nominal_' + unit], 0) * 100), 101);
});
