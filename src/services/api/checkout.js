import { api } from './client';

// Backend totals are authoritative; the client never computes them.
export const getCheckoutSummary = ({ cartId, shippingAddressId }) =>
  api.get('/checkout/summary', { params: { cartId, shippingAddressId } });

// POST /checkout. The caller must supply one idempotencyKey per logical attempt
// and reuse it unchanged on retries (see features/checkout/orderFlow.js).
// Resolves { order } on 201; the real order id is order.id.
export const createOrder = ({ cartId, shippingAddressId, billingAddressId, idempotencyKey, notes }) =>
  api.post(
    '/checkout',
    {
      cartId,
      shippingAddressId,
      billingAddressId,
      idempotencyKey,
      ...(notes ? { notes } : {}),
    },
    { timeout: 30000 }
  );
