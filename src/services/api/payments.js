import { api } from './client';

// initiatePayment takes the real order id returned by POST /checkout and resolves
// { paymentId, clientToken }. Payment success is reported only by the backend
// (webhook -> order/payment status), never by this call.
export const initiatePayment = (orderId) => api.post('/payments/initiate', { orderId });

// POST /payments/verify-checkout. Checks the Razorpay Standard Checkout signature
// against the payment attempt created by initiatePayment and resolves
// { paymentId, orderId, paymentStatus, verified }. It does not change payment or
// order state: a verified response is NOT a paid order (the webhook decides that).
export const verifyCheckoutPayment = ({ paymentId, razorpayPaymentId, razorpayOrderId, razorpaySignature }) =>
  api.post('/payments/verify-checkout', { paymentId, razorpayPaymentId, razorpayOrderId, razorpaySignature });

export const getPaymentHistory = (orderId) => api.get(`/payments/${orderId}`);
