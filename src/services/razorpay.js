// Razorpay Standard Checkout launcher. The client configuration comes entirely
// from POST /payments/initiate ({ keyId, orderId, amount, currency }); nothing
// is hard-coded. Callbacks from the widget are UI signals only: payment success
// is established by the backend (webhook -> order/payment status).
const SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let loading = null;

export const loadRazorpay = () => {
  if (typeof window !== 'undefined' && window.Razorpay) return Promise.resolve(window.Razorpay);
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SCRIPT_URL;
      script.async = true;
      script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay unavailable')));
      script.onerror = () => {
        loading = null;
        reject(new Error('Could not load the payment window'));
      };
      document.body.appendChild(script);
    });
  }
  return loading;
};

// handlers: { onSubmitted({ razorpayPaymentId, razorpayOrderId, razorpaySignature }), onDismiss, onFailed(message) }
// onSubmitted receives the widget's success response unchanged (only renamed to
// camelCase) so it can be verified by the backend.
export const openRazorpayCheckout = async (clientToken, { description, handlers }) => {
  const Razorpay = await loadRazorpay();
  const instance = new Razorpay({
    key: clientToken.keyId,
    amount: clientToken.amount,
    currency: clientToken.currency,
    order_id: clientToken.orderId,
    name: 'Arhaviora',
    description,
    handler: (response) =>
      handlers.onSubmitted({
        razorpayPaymentId: response?.razorpay_payment_id,
        razorpayOrderId: response?.razorpay_order_id,
        razorpaySignature: response?.razorpay_signature,
      }),
    modal: { ondismiss: () => handlers.onDismiss() },
  });
  instance.on('payment.failed', (response) => handlers.onFailed(response?.error?.description || 'The payment failed.'));
  instance.open();
};
