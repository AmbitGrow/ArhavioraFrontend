import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let OrderRecord;

before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
  ({ OrderRecord } = await server.ssrLoadModule('/src/features/admin/OrderRecord.jsx'));
});

after(() => server.close());

const line = {
  id: 'i1', productNameSnapshot: 'Snapshot Blanket', skuSnapshot: 'SKU-1', variantAttributesSnapshot: { size: 'M' },
  personalizationTextSnapshot: 'Asha', personalizationChargeSnapshot: '50.00', unitPrice: '549.00', quantity: 2, lineTotal: '1098.00',
};
const order = {
  customer: { firstName: 'Test', lastName: 'Buyer', email: 'buyer@example.com' },
  shippingAddressSnapshot: { recipientName: 'Ship To', city: 'Chennai' },
  billingAddressSnapshot: { recipientName: 'Bill To', city: 'Madurai' },
  notes: null, cancelledAt: null, cancellationReason: null,
  subtotal: '1098.00', shippingFee: '0.00', taxAmount: '0.00', discountAmount: '0.00', totalAmount: '1098.00',
  items: [line],
  giftBoxes: [{ id: 'g1', templateNameSnapshot: 'Welcome Box', quantity: 1, lineTotal: '300.00', items: [{ ...line, id: 'gi', productNameSnapshot: 'Boxed Rattle', groupLabelSnapshot: 'Toys', choiceLabelSnapshot: 'Rattle' }] }],
  statusHistory: [{ fromStatus: 'PAID', toStatus: 'PROCESSING', note: 'Packing', createdAt: '2026-12-01T10:00:00.000Z' }],
};
const render = (value) => renderToStaticMarkup(createElement(OrderRecord, { order: value }));

test('shows the purchase snapshot, addresses, gift box and history', () => {
  const html = render(order);
  for (const text of ['buyer@example.com', 'Ship To, Chennai', 'Bill To, Madurai', 'Snapshot Blanket', 'SKU-1', 'Baby name: Asha', 'Welcome Box', 'Boxed Rattle', 'Packing']) {
    assert.ok(html.includes(text), text);
  }
  assert.doesNotMatch(html, /Cancelled /);
});

test('shows cancellation, and copes with a gift-box-only order without history', () => {
  const html = render({ ...order, items: [], statusHistory: [], cancelledAt: '2026-12-02T10:00:00.000Z', cancellationReason: 'Customer request' });
  assert.match(html, /Cancelled [^<]*(<!-- -->)? · Customer request|Customer request/);
  assert.match(html, /No status changes recorded/);
  assert.doesNotMatch(html, /Snapshot Blanket/);
});
