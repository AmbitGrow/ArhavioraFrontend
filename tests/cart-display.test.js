import test from 'node:test';
import assert from 'node:assert/strict';
import { toCartView, rememberDisplay, clearDisplay, formatCartMoney } from '../src/features/cart/cartUtils.js';

const storage = new Map();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
  removeItem: (key) => storage.delete(key),
};
const item = {
  id: 'item', productVariantId: 'variant', quantity: 2, unitPrice: '1599.00', lineTotal: '3198.00',
  productName: 'Nursing Pillow', productSlug: 'nursing-pillow', imageUrl: 'https://example.com/pillow.jpg',
};

test('fresh session uses API identity and preserves authoritative pricing', () => {
  clearDisplay();
  const view = toCartView({ items: [item], total: '3198.00' });
  assert.equal(view.items[0].title, item.productName);
  assert.equal(view.items[0].productSlug, item.productSlug);
  assert.equal(view.items[0].imageUrl, item.imageUrl);
  assert.equal(view.items[0].quantity, 2);
  assert.equal(view.items[0].unitPrice, '1599.00');
  assert.equal(view.total, '3198.00');
});

test('server metadata overrides stale cached presentation, including null image', () => {
  rememberDisplay('variant', { title: 'Stale', productSlug: 'stale', imageUrl: 'https://example.com/stale.jpg' });
  const view = toCartView({ items: [{ ...item, imageUrl: null }] });
  assert.equal(view.items[0].title, item.productName);
  assert.equal(view.items[0].productSlug, item.productSlug);
  assert.equal(view.items[0].imageUrl, null);
  clearDisplay();
});

test('old API remains compatible with remembered metadata', () => {
  rememberDisplay('variant', { title: 'Remembered', productSlug: 'remembered', imageUrl: 'https://example.com/old.jpg' });
  const { productName, productSlug, imageUrl, ...legacy } = item;
  const view = toCartView({ items: [legacy] });
  assert.equal(view.items[0].title, 'Remembered');
  assert.equal(view.items[0].productSlug, 'remembered');
  assert.equal(view.items[0].imageUrl, 'https://example.com/old.jpg');
  clearDisplay();
});

test('stale pricing keeps nulls, identity and text; never coerced to zero', () => {
  const view = toCartView({
    items: [{ ...item, personalizationText: 'Vivaan', pricingStatus: 'STALE_PERSONALIZATION', unitPrice: null, lineTotal: null }],
    giftBoxes: [{ id: 'box', quantity: 1, pricingStatus: 'STALE_PERSONALIZATION', boxLineTotal: null, items: [] }],
    itemsSubtotal: null,
    giftBoxesSubtotal: null,
    total: null,
    hasStalePersonalization: true,
  });
  assert.equal(view.hasStalePersonalization, true);
  assert.equal(view.items[0].isStale, true);
  assert.equal(view.items[0].personalization, 'Vivaan');
  assert.equal(view.items[0].quantity, 2);
  for (const value of [view.items[0].unitPrice, view.items[0].lineTotal, view.itemsSubtotal, view.giftBoxesSubtotal, view.total]) {
    assert.equal(value, null);
    assert.equal(formatCartMoney(value), 'Unavailable');
  }
});

test('mixed cart keeps the valid subtotal and no total; empty cart stays zero', () => {
  const mixed = toCartView({
    items: [{ ...item, pricingStatus: 'VALID' }],
    itemsSubtotal: '3198.00', giftBoxesSubtotal: null, total: null, hasStalePersonalization: true,
  });
  assert.equal(mixed.items[0].isStale, false);
  assert.equal(mixed.itemsSubtotal, '3198.00');
  assert.equal(mixed.total, null);
  const empty = toCartView(null);
  assert.equal(empty.total, '0.00');
  assert.equal(empty.hasStalePersonalization, false);
});
