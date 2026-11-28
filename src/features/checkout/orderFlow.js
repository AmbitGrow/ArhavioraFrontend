// Order-creation helpers: the checkout attempt (idempotency key) and the real
// order handed back by POST /checkout. Nothing here fabricates an order id.

const ATTEMPT_KEY = 'arhaviora_checkout_attempt_v1';
const PLACED_KEY = 'arhaviora_placed_order_v1';

const read = (key) => {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(key) || 'null');
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
};

const write = (key, value) => {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {
    /* storage unavailable: the key then lives only for this page load */
  }
};

const uuidv4 = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
};

const fingerprintOf = ({ cartId, shippingAddressId, billingAddressId, notes }) =>
  JSON.stringify([cartId, shippingAddressId, billingAddressId, notes || '']);

// One logical checkout attempt = one idempotency key. The same inputs always
// get the same key back (retries after a timeout or network failure); a key is
// only generated when there is no attempt yet or the inputs changed. It lives
// in sessionStorage so a page reload mid-request cannot lose it. Cleared only
// once the backend has returned the real order.
export const getCheckoutAttempt = (payload) => {
  const existing = read(ATTEMPT_KEY);
  const fingerprint = fingerprintOf(payload);
  if (existing?.key && existing.fingerprint === fingerprint) return existing;
  const attempt = { key: uuidv4(), fingerprint, payload };
  write(ATTEMPT_KEY, attempt);
  return attempt;
};

export const loadCheckoutAttempt = () => {
  const a = read(ATTEMPT_KEY);
  return a?.key && a.payload ? a : null;
};

export const clearCheckoutAttempt = () => write(ATTEMPT_KEY, null);

// Only a real backend order id may move on to payment. Throws otherwise, so a
// missing id can never be papered over with a generated one.
export const toPlacedOrder = (checkoutResponse) => {
  const order = checkoutResponse?.order;
  if (!order || typeof order.id !== 'string' || !order.id) {
    throw new Error('Checkout response did not include an order id');
  }
  return {
    id: order.id,
    orderNumber: order.orderNumber ?? null,
    status: order.status ?? null,
    totalAmount: order.totalAmount != null ? String(order.totalAmount) : null,
    currency: order.currency ?? null,
  };
};

export const loadPlacedOrder = () => {
  const o = read(PLACED_KEY);
  return o && typeof o.id === 'string' ? o : null;
};
export const savePlacedOrder = (order) => write(PLACED_KEY, order);
export const clearPlacedOrder = () => write(PLACED_KEY, null);

// Billing falls back to the shipping address when no default billing address exists.
export const resolveBillingAddressId = (addresses = [], shippingAddressId) =>
  addresses.find((a) => a.isDefaultBilling)?.id ?? shippingAddressId;

// User-facing explanation for a failed createOrder call.
export const describeCheckoutError = (error) => {
  if (!error) return '';
  if (error.isNetworkError) {
    return "We couldn't confirm whether your order was placed. Please try again — you will not be charged twice or get a duplicate order.";
  }
  if (error.status === 404) return error.message || 'Your cart or address could not be found. Please review your cart.';
  if (error.status === 409) return error.message || 'Something in your cart is no longer available. Please review your cart.';
  if (error.status >= 500) return 'Something went wrong on our side. Please try again — it will not create a duplicate order.';
  return error.message;
};
