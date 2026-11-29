import { api } from './client';
import { ApiError } from './errors';
import { PURCHASING_DISABLED_MESSAGE, PURCHASING_ENABLED } from '../../config/release';

// Backend totals are authoritative; the client never computes them.
export const getCheckoutSummary = ({ cartId, shippingAddressId }) =>
  api.get('/checkout/summary', { params: { cartId, shippingAddressId } });

// POST /checkout. The caller must supply one idempotencyKey per logical attempt
// and reuse it unchanged on retries (see features/checkout/orderFlow.js).
// Resolves { order } on 201; the real order id is order.id.
// While purchasing is disabled (config/release.js) it rejects without any request.
export const createOrder = ({ cartId, shippingAddressId, billingAddressId, idempotencyKey, notes }) =>
  !PURCHASING_ENABLED
    ? Promise.reject(new ApiError({ message: PURCHASING_DISABLED_MESSAGE }))
    : api.post(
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
