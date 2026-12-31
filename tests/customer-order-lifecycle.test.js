import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

let server;
let OrderLifecycle;
before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
  ({ OrderLifecycle } = await server.ssrLoadModule('/src/pages/Orders/Orders.jsx'));
});
after(() => server.close());
const render = (order) => renderToStaticMarkup(createElement(OrderLifecycle, { order }));
const date = '2026-12-02T12:00:00Z';

test('older API and unshipped orders omit empty lifecycle section', () => {
  assert.equal(render({}), '');
  assert.equal(render({ trackingNumber: null, shippedAt: null, statusHistory: [] }), '');
});
test('shipped and delivered orders show tracking and dates', () => {
  const shipped = { trackingNumber: 'TRACK-123', trackingCarrier: 'Test carrier', shippedAt: date };
  assert.match(render(shipped), /TRACK-123/);
  assert.match(render(shipped), /Test carrier/);
  assert.match(render(shipped), /Shipped: 2 December 2026/);
  assert.doesNotMatch(render(shipped), /Delivered:/);
  assert.match(render({ ...shipped, deliveredAt: date }), /Delivered: 2 December 2026/);
});
test('cancellation and history display without internal metadata', () => {
  const html = render({ cancelledAt: date, cancellationReason: 'Customer request', statusHistory: [{ fromStatus: 'PENDING_PAYMENT', toStatus: 'CANCELLED', createdAt: date, note: 'PRIVATE NOTE', actorId: 'PRIVATE ACTOR' }] });
  for (const value of ['Cancelled: 2 December 2026', 'Customer request', 'Awaiting payment', 'Status history']) assert.ok(html.includes(value), value);
  assert.doesNotMatch(html, /PRIVATE/);
});
test('cancellation reason is rendered as text, not HTML', () => {
  assert.match(render({ cancellationReason: '<script>alert(1)</script>' }), /&lt;script&gt;/);
});
