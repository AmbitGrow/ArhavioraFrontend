import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CHECKOUT_STEP } from '../features/checkout/checkoutUtils';
import {
  clearCheckoutAttempt,
  clearPlacedOrder,
  getCheckoutAttempt,
  loadCheckoutAttempt,
  loadPlacedOrder,
  savePlacedOrder,
  toPlacedOrder,
} from '../features/checkout/orderFlow';
import { createOrder } from '../services/api/checkout';
import { ApiError, toApiError } from '../services/api/errors';
import { useAuth } from '../features/auth/AuthContext';
import { PURCHASING_DISABLED_MESSAGE, PURCHASING_ENABLED } from '../config/release';

const IDLE = { status: 'idle', error: null };

// Checkout state. Addresses, totals and orders all come from the backend; this
// tracks the step, the chosen address, the in-flight order attempt and the
// real order that payment is then taken for (see PaymentPanel).
//
// All of it belongs to the signed-in customer. This hook lives in the app shell,
// which stays mounted across sign-out/sign-in in the same tab, so the state is
// reset whenever the signed-in identity changes and persisted recovery data is
// only restored for its own customer (see orderFlow.js).
export const useCheckout = ({ onOrderPlaced } = {}) => {
  const { user, status } = useAuth();
  const ownerId = status === 'authenticated' ? user?.id ?? null : null;
  const ownerRef = useRef(ownerId);
  ownerRef.current = ownerId;

  const [currentStep, setCurrentStep] = useState(CHECKOUT_STEP.ADDRESS);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [addresses, setAddresses] = useState([]);

  const [placement, setPlacement] = useState(IDLE); // idle | placing | error
  const [placedOrder, setPlacedOrder] = useState(null);
  const [pendingAttempt, setPendingAttempt] = useState(null);

  // New identity (sign-in, sign-out, session ended, different customer): drop
  // everything in memory, then restore only this customer's own recovery data.
  useEffect(() => {
    setCurrentStep(CHECKOUT_STEP.ADDRESS);
    setSelectedAddressId(null);
    setAddresses([]);
    setPlacement(IDLE);
    setPlacedOrder(ownerId ? loadPlacedOrder(ownerId) : null);
    setPendingAttempt(ownerId ? loadCheckoutAttempt(ownerId) : null);
  }, [ownerId]);

  const handleAddressesLoaded = useCallback((list) => {
    setAddresses(list);
    setSelectedAddressId((current) => {
      if (current && list.some((a) => a.id === current)) return current;
      return (list.find((a) => a.isDefaultShipping) || list[0])?.id ?? null;
    });
  }, []);

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) || null,
    [addresses, selectedAddressId]
  );

  const goToAddressStep = useCallback(() => setCurrentStep(CHECKOUT_STEP.ADDRESS), []);
  const goToSummaryStep = useCallback(() => setCurrentStep(CHECKOUT_STEP.ORDER_SUMMARY), []);

  // Sends one attempt. `payload` = { cartId, shippingAddressId, billingAddressId, notes? }.
  // The idempotency key is created once per logical attempt and reused on retries.
  const submit = useCallback(
    async (payload) => {
      const owner = ownerRef.current;
      if (!owner) return;
      // Browsing-only release: no order attempt is created, stored or sent.
      if (!PURCHASING_ENABLED) {
        setPlacement({ status: 'error', error: new ApiError({ message: PURCHASING_DISABLED_MESSAGE }) });
        return;
      }
      const attempt = getCheckoutAttempt(payload, owner);
      setPendingAttempt(attempt);
      setPlacement({ status: 'placing', error: null });
      try {
        const response = await createOrder({ ...attempt.payload, idempotencyKey: attempt.key });
        const order = toPlacedOrder(response);
        // Signed out or switched account while the request was in flight: the
        // order belongs to the previous customer and must not be shown here.
        if (ownerRef.current !== owner) return;
        clearCheckoutAttempt();
        setPendingAttempt(null);
        savePlacedOrder(order, owner);
        setPlacedOrder(order);
        setPlacement(IDLE);
        setCurrentStep(CHECKOUT_STEP.PAYMENT);
        onOrderPlaced?.();
      } catch (e) {
        if (ownerRef.current !== owner) return;
        // The attempt (and its key) is kept so a retry cannot create a second order.
        setPlacement({ status: 'error', error: toApiError(e) });
      }
    },
    [onOrderPlaced]
  );

  const placeOrder = useCallback((payload) => submit(payload), [submit]);
  const retryPendingAttempt = useCallback(
    () => (pendingAttempt ? submit(pendingAttempt.payload) : undefined),
    [pendingAttempt, submit]
  );

  const finishOrder = useCallback(() => {
    clearPlacedOrder();
    setPlacedOrder(null);
    setCurrentStep(CHECKOUT_STEP.ADDRESS);
  }, []);

  return {
    currentStep,
    selectedAddressId,
    selectedAddress,
    addresses,
    selectAddress: setSelectedAddressId,
    handleAddressesLoaded,
    goToAddressStep,
    goToSummaryStep,
    placement,
    placedOrder,
    pendingAttempt,
    placeOrder,
    retryPendingAttempt,
    finishOrder,
  };
};

export default useCheckout;
