// Refund state from the admin payment history (backend refundStatus: null,
// PENDING, SUCCEEDED, FAILED). A pending refund leaves status SUCCEEDED.
export const refundLabel = (refundStatus) =>
  ({ PENDING: 'Refund pending', SUCCEEDED: 'Refund confirmed', FAILED: 'Refund failed' })[refundStatus] || null;

const isRefunded = (p) => p.status === 'REFUNDED' || p.refundStatus === 'SUCCEEDED';

// Fulfilment is not offered while any refund is pending or failed, or when the
// purchase itself has been refunded. A confirmed refund of an extra capture,
// next to an untouched successful payment, does not block.
export const blocksFulfilment = (payments) =>
  payments.some((p) => p.refundStatus === 'PENDING' || p.refundStatus === 'FAILED') ||
  (payments.some(isRefunded) && !payments.some((p) => p.status === 'SUCCEEDED' && !p.refundStatus));
