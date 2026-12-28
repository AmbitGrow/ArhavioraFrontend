import test from 'node:test';
import assert from 'node:assert/strict';
import { blocksFulfilment, refundLabel } from '../src/features/admin/refundState.js';

const p = (status, refundStatus = null) => ({ status, refundStatus });

test('refund states are labelled from backend enum values', () => {
  assert.equal(refundLabel('PENDING'), 'Refund pending');
  assert.equal(refundLabel('SUCCEEDED'), 'Refund confirmed');
  assert.equal(refundLabel('FAILED'), 'Refund failed');
  assert.equal(refundLabel(null), null);
});

test('pending, failed and refunded purchases block fulfilment', () => {
  assert.equal(blocksFulfilment([p('SUCCEEDED', 'PENDING')]), true);
  assert.equal(blocksFulfilment([p('SUCCEEDED', 'FAILED')]), true);
  assert.equal(blocksFulfilment([p('REFUNDED', 'SUCCEEDED')]), true);
});

test('paid orders and confirmed extra-capture refunds stay fulfillable', () => {
  assert.equal(blocksFulfilment([p('SUCCEEDED')]), false);
  assert.equal(blocksFulfilment([p('SUCCEEDED'), p('REFUNDED', 'SUCCEEDED')]), false);
  assert.equal(blocksFulfilment([p('SUCCEEDED'), p('SUCCEEDED', 'PENDING')]), true);
});
