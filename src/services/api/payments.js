import { api } from './client';
import { ApiError } from './errors';
import { PURCHASING_DISABLED_MESSAGE, PURCHASING_ENABLED } from '../../config/release';

const purchasingDisabled = () => Promise.reject(new ApiError({ message: PURCHASING_DISABLED_MESSAGE }));

// initiatePayment takes the real order id returned by POST /checkout and resolves
// { paymentId, clientToken }. Payment success is reported only by the backend
// (webhook -> order/payment status), never by this call.
// While purchasing is disabled (config/release.js) it rejects without any request.
export const initiatePayment = (orderId) =>
  !PURCHASING_ENABLED ? purchasingDisabled() : api.post('/payments/initiate', { orderId });

// POST /payments/verify-checkout. Checks the Razorpay Standard Checkout signature
// against the payment attempt created by initiatePayment and resolves
// { paymentId, orderId, paymentStatus, verified }. It does not change payment or
// order state: a verified response is NOT a paid order (the webhook decides that).
export const verifyCheckoutPayment = ({ paymentId, razorpayPaymentId, razorpayOrderId, razorpaySignature }) =>
  !PURCHASING_ENABLED
    ? purchasingDisabled()
    : api.post('/payments/verify-checkout', { paymentId, razorpayPaymentId, razorpayOrderId, razorpaySignature });

export const getPaymentHistory = (orderId) => api.get(`/payments/${orderId}`);
