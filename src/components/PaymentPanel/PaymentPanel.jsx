import { commerceEnabled, orderingUnavailable } from '../../config/commerce';
import React, { useEffect } from 'react';
import { usePayment } from '../../hooks/usePayment';

const note = { marginTop: 12, fontSize: 13 };

// Pay-now control for an existing, unpaid order. Reports exactly what the
// backend and payment widget report; success appears only once the backend
// shows the order as paid. While purchasing is disabled for this release
// (config/release.js) it shows a notice and no pay or retry control.
// onActivityChange(active): true while a payment is starting, open, being
// verified or confirmed, has been submitted but not yet confirmed (pending), or
// the backend reports an existing attempt it will not replace (unresolved; it
// also refuses cancellation then). Lets the page withhold cancellation.
const ActivePaymentPanel = ({ order, onConfirmed, onActivityChange }) => {
  const { state, pay } = usePayment({
    orderId: order.id,
    orderNumber: order.orderNumber,
    onConfirmed,
  });
  const busy = ['starting', 'open', 'verifying', 'confirming'].includes(state.status);
  const active = busy || state.status === 'pending' || state.status === 'unresolved';
  useEffect(() => {
    onActivityChange?.(active);
  }, [active, onActivityChange]);
  useEffect(() => () => onActivityChange?.(false), [onActivityChange]);

  const messages = {
    starting: ['status', 'Starting your payment…', '#7A7770'],
    open: ['status', 'Complete your payment in the payment window.', '#7A7770'],
    verifying: ['status', 'Payment submitted. Verifying…', '#7A7770'],
    confirming: ['status', 'Payment submitted. Waiting for confirmation…', '#7A7770'],
    confirmed: ['status', 'Payment confirmed.', '#2E7D32'],
    pending: [
      'status',
      `${state.message ? `We couldn't verify your payment response: ${state.message} ` : ''}We haven't received confirmation of your payment yet. This can take a few minutes. Your order stays as awaiting payment until it is confirmed — please check your orders shortly.`,
      '#7A7770',
    ],
    disabled: ['status', "Online payment is coming soon, so this order can't be paid here yet.", '#7A7770'],
    unresolved: [
      'status',
      "A new payment can't be started for this order. If you have already paid, it will show as paid once the payment is confirmed — please check your orders shortly. If you haven't been charged, please contact us with your order number.",
      '#7A7770',
    ],
    cancelled: ['status', 'Payment cancelled. Your order is still waiting for payment — you can try again.', '#7A7770'],
    failed: ['alert', `Payment failed${state.message ? `: ${state.message}` : '.'} You can try again.`, '#9A3644'],
    error: ['alert', `We couldn't start your payment: ${state.message}`, '#9A3644'],
  };
  const [role, text, color] = messages[state.status] || [];

  if (state.status === 'confirmed') {
    return (
      <p role="status" className="checkout-payment-unavailable" style={{ ...note, color }}>
        {text}
      </p>
    );
  }

  return (
    <>
      {text && (
        <p role={role} className="checkout-payment-unavailable" style={{ ...note, color }}>
          {text}
        </p>
      )}
      {!['pending', 'unresolved', 'disabled'].includes(state.status) && (
        <button type="button" className="checkout-continue-btn" disabled={busy} onClick={pay}>
          {busy ? 'PLEASE WAIT…' : state.status === 'idle' ? 'PAY NOW' : 'TRY AGAIN'}
        </button>
      )}
    </>
  );
};

export const PaymentPanel = (props) => commerceEnabled ? (
  <ActivePaymentPanel {...props} />
) : (
  <p role="status" className="checkout-payment-unavailable" style={note}>
    {orderingUnavailable}
  </p>
);

export default PaymentPanel;
