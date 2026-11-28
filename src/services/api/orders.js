import { api } from './client';

// -> { orders, pagination }
export const listOrders = (params) => api.get('/orders', { params });
export const getOrder = (id) => api.get(`/orders/${id}`);

// POST /orders/:id/cancel (no body; the optional `reason` is not collected).
// Allowed only while PENDING_PAYMENT or PAID; resolves { order } with the same
// projection as getOrder. 409 when the order can no longer be cancelled, 404
// for an unknown or foreign order. It does not start a refund.
export const cancelOrder = (id) => api.post(`/orders/${id}/cancel`);
