// Release mode: the single switch for online purchasing (order creation and
// payment initiation).
//
// Purchasing is OFF unless the build sets VITE_PURCHASING_ENABLED=true exactly.
// The value is fixed into the bundle at build time, so nothing in the browser
// (storage, cookies, query string, devtools) can turn it on.
//
// This is UI containment only, not a security boundary: the backend must
// refuse order creation and payment initiation on its own while purchasing is
// not authorized.
export const PURCHASING_ENABLED = import.meta.env.VITE_PURCHASING_ENABLED === 'true';

export const PURCHASING_DISABLED_TITLE = 'Online ordering is coming soon';
// Shown above policy pages that describe ordering, payment, cancellation or
// refunds, so their (approved, unchanged) wording is not read as an offer that is
// currently available.
export const PURCHASING_POLICY_NOTICE =
  "Online ordering and payment are not available on this website yet. This policy describes how orders will be handled once ordering opens; it does not mean an order can be placed, paid for or cancelled here today.";

export const PURCHASING_DISABLED_MESSAGE =
  "Online ordering isn't available yet. You can keep browsing, save items to your wishlist and add them to your cart — we'll let you know when ordering opens.";
