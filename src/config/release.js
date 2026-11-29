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
export const PURCHASING_DISABLED_MESSAGE =
  "Online ordering isn't available yet. You can keep browsing, save items to your wishlist and add them to your cart — we'll let you know when ordering opens.";
