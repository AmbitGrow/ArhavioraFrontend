import { useCallback, useEffect, useRef, useState } from 'react';
import { getOrder } from '../services/api/orders';
import { initiatePayment, verifyCheckoutPayment } from '../services/api/payments';
import { openRazorpayCheckout } from '../services/razorpay';
import { toApiError } from '../services/api/errors';
import { PURCHASING_ENABLED } from '../config/release';

// Order statuses that mean the backend has recorded the payment.
const PAID_STATUSES = new Set(['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED']);

const POLL_INTERVAL_MS = 3000;
const POLL_ATTEMPTS = 20;

// While in one of these, a new pay() call is ignored.
const BUSY = new Set(['starting', 'open', 'verifying', 'confirming']);

// idle | starting | open | verifying | confirming | confirmed | pending | cancelled | failed | error | unresolved | disabled
// 'disabled': purchasing is off for this release (config/release.js); pay() does nothing.
export const usePayment = ({ orderId, orderNumber, onConfirmed }) => {
  const initial = PURCHASING_ENABLED ? 'idle' : 'disabled';
  const [state, setState] = useState({ status: initial, message: '' });
  const alive = useRef(true);
  const statusRef = useRef(initial);
  // The backend payment attempt opened for this order: { paymentId, clientToken }.
  // Every retry in this page session (after a dismissal OR a failed try) reopens
  // the same attempt, i.e. the same Razorpay order, instead of initiating a new
  // chargeable one. This ref is memory-only: after a reload "Pay now" calls
  // /payments/initiate again. Backend develop (#494) allows one attempt per
  // order: initiate answers 409 once any attempt exists (or when the order is no
  // longer awaiting payment), and no resume endpoint exists yet. A 409 therefore
  // ends in 'unresolved', which offers no retry.
  const attemptRef = useRef(null);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const set = useCallback((status, message = '') => {
    statusRef.current = status;
    if (alive.current) setState({ status, message });
  }, []);

  // Payment is confirmed solely when the backend reports the order as paid (it
  // is updated by the payment webhook). `note` is shown if confirmation does
  // not arrive in time.
  const confirm = useCallback(
    async (note = '') => {
      set('confirming');
      for (let i = 0; i < POLL_ATTEMPTS; i += 1) {
        if (!alive.current) return;
        try {
          const { order } = await getOrder(orderId);
          if (PAID_STATUSES.has(order.status)) {
            attemptRef.current = null;
            set('confirmed');
            onConfirmed?.(order);
            return;
          }
        } catch {
          /* transient: keep polling */
        }
        await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
      }
      set('pending', note);
    },
    [orderId, onConfirmed, set]
  );

  // Widget success callback: have the backend verify the signed response for
  // this payment attempt, then wait for the authoritative order status. A
  // verified signature alone is never shown as a successful payment.
  // (paymentStatus in the verification result is the attempt's current state,
  // which can still reflect an earlier failed try in the same window, so it is
  // not used to decide the outcome.)
  const submit = useCallback(
    async (paymentId, response) => {
      set('verifying');
      let note = '';
      try {
        await verifyCheckoutPayment({ paymentId, ...response });
      } catch (e) {
        // Keep checking the order anyway: the webhook remains authoritative.
        note = toApiError(e).message;
      }
      await confirm(note);
    },
    [confirm, set]
  );

  // Starts (or retries) payment for the real order: initiate, then open Razorpay.
  const pay = useCallback(async () => {
    if (!PURCHASING_ENABLED) {
      set('disabled');
      return;
    }
    if (BUSY.has(statusRef.current) || statusRef.current === 'pending' || statusRef.current === 'unresolved') return;
    set('starting');

    let attempt = attemptRef.current;
    if (!attempt) {
      try {
        const { paymentId, clientToken } = await initiatePayment(orderId);
        attempt = { paymentId, clientToken };
        attemptRef.current = attempt;
      } catch (e) {
        const error = toApiError(e);
        // 409: the backend will not start another attempt for this order, so
        // retrying cannot help (its message is operator-facing, not shown).
        if (error.status === 409) set('unresolved');
        else set('error', error.message);
        return;
      }
    }

    // Razorpay keeps its window open after a failed try and lets the customer
    // retry inside it, so the success callback may follow a failure. It is
    // acted on at most once per window.
    let submitted = false;
    try {
      set('open');
      await openRazorpayCheckout(attempt.clientToken, {
        description: orderNumber ? `Order ${orderNumber}` : 'Arhaviora order',
        handlers: {
          onSubmitted: (response) => {
            if (submitted) return;
            submitted = true;
            submit(attempt.paymentId, response);
          },
          onDismiss: () => {
            if (statusRef.current === 'open') set('cancelled');
          },
          onFailed: (message) => {
            set('failed', message); // keep the attempt: "Try again" reuses it
          },
        },
      });
    } catch (e) {
      set('error', e.message || 'Could not open the payment window.');
    }
  }, [orderId, orderNumber, submit, set]);

  return { state, pay };
};

export default usePayment;
