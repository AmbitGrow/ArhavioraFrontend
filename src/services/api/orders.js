import { api } from './client';
import { ApiError } from './errors';
import { PURCHASING_ENABLED } from '../../config/release';

const CANCELLATION_DISABLED_MESSAGE =
  "Online order cancellation isn't available yet. If you need to cancel this order, please contact us with your order number.";

// -> { orders, pagination }
export const listOrders = (params) => api.get('/orders', { params });
export const getOrder = (id) => api.get(`/orders/${id}`);

// POST /orders/:id/cancel (no body; the optional `reason` is not collected).
// Allowed only while PENDING_PAYMENT or PAID; resolves { order } with the base snapshot.
// Re-read getOrder for tracking and lifecycle history. 409 when the order can no longer be cancelled, 404
// for an unknown or foreign order. It does not start a refund.
// While purchasing is disabled (config/release.js) it rejects without any request.
export const cancelOrder = (id) =>
  !PURCHASING_ENABLED
    ? Promise.reject(new ApiError({ message: CANCELLATION_DISABLED_MESSAGE }))
    : api.post(`/orders/${id}/cancel`);
