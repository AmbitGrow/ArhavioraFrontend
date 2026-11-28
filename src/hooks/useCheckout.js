import { useCallback, useMemo, useState } from 'react';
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
import { toApiError } from '../services/api/errors';

// Checkout state. Addresses, totals and orders all come from the backend; this
// tracks the step, the chosen address, the in-flight order attempt and the
// real order that payment is then taken for (see PaymentPanel).
export const useCheckout = ({ onOrderPlaced } = {}) => {
  const [currentStep, setCurrentStep] = useState(CHECKOUT_STEP.ADDRESS);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [addresses, setAddresses] = useState([]);

  const [placement, setPlacement] = useState({ status: 'idle', error: null }); // idle | placing | error
  const [placedOrder, setPlacedOrder] = useState(loadPlacedOrder);
  const [pendingAttempt, setPendingAttempt] = useState(loadCheckoutAttempt);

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
      const attempt = getCheckoutAttempt(payload);
      setPendingAttempt(attempt);
      setPlacement({ status: 'placing', error: null });
      try {
        const response = await createOrder({ ...attempt.payload, idempotencyKey: attempt.key });
        const order = toPlacedOrder(response);
        clearCheckoutAttempt();
        setPendingAttempt(null);
        savePlacedOrder(order);
        setPlacedOrder(order);
        setPlacement({ status: 'idle', error: null });
        setCurrentStep(CHECKOUT_STEP.PAYMENT);
        onOrderPlaced?.();
      } catch (e) {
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
