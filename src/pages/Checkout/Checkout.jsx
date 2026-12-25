import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusPanel } from '../../components/StatusPanel/StatusPanel';
import { AddressManager } from '../../components/AddressManager/AddressManager';
import { useAsync } from '../../hooks/useAsync';
import { getCheckoutSummary } from '../../services/api/checkout';
import { PaymentPanel } from '../../components/PaymentPanel/PaymentPanel';
import { describeCheckoutError, resolveBillingAddressId } from '../../features/checkout/orderFlow';
import { Input } from '../../components/Input/Input';
import { formatMoney } from '../../utils/currency';
import { CHECKOUT_STEP } from '../../features/checkout/checkoutUtils';
import { LiveGiftBox } from '../../components/GiftBoxLines/GiftBoxLines';
import { describeGiftBoxItem, useGiftBoxTemplates } from '../../features/giftbox/giftBoxUtils';
import {
  PURCHASING_DISABLED_MESSAGE,
  PURCHASING_DISABLED_TITLE,
  PURCHASING_ENABLED,
} from '../../config/release';
import './Checkout.css';
import { useSeo } from '../../hooks/useSeo';

const CheckoutStepper = ({ steps, activeStep = 1 }) => (
  <nav className="checkout-stepper" aria-label="Checkout progress">
    <div className="checkout-stepper-inner">
      <ol className="checkout-stepper-track">
        {steps.map((step, index) => {
          const isActive = step.id === activeStep;
          const isComplete = step.id < activeStep;

          return (
            <React.Fragment key={step.id}>
              <li
                className={`checkout-step ${isActive ? 'is-active' : ''} ${isComplete ? 'is-complete' : ''}`}
              >
                <span className="checkout-step-marker" aria-hidden="true">
                  <span className="checkout-step-number">{step.id}</span>
                </span>
                <span className="checkout-step-label">{step.label}</span>
              </li>
              {index < steps.length - 1 ? (
                <li
                  className={`checkout-step-connector ${index < activeStep - 1 ? 'is-after-active' : ''}`}
                  aria-hidden="true"
                >
                  <span className="checkout-step-line" />
                  <span className="checkout-step-dot" />
                </li>
              ) : null}
            </React.Fragment>
          );
        })}
      </ol>
    </div>
    <div className="checkout-stepper-rule" aria-hidden="true" />
  </nav>
);

const UNAVAILABLE_TEXT = {
  inactive_product: 'No longer available',
  inactive_variant: 'No longer available',
  variant_unavailable: 'No longer available',
  inventory_unavailable: 'Out of stock',
  insufficient_stock: 'Not enough stock',
};

const hasAmount = (value) => Number(value) > 0;

const addressOptionLabel = (a) =>
  [a.label || a.fullName, [a.line1, a.city].filter(Boolean).join(', ')].filter(Boolean).join(' — ');

// Backend-authoritative summary for the real cart and the chosen shipping
// address, plus the "Place order" action (POST /checkout via onPlaceOrder).
const SummaryStep = ({ cartId, cartItems = [], address, addresses, placement, onPlaceOrder, onChangeAddress, onReloadCart }) => {
  // The summary lines do not carry the baby name; it comes from the backend
  // cart line with the same id.
  const personalizationById = Object.fromEntries(cartItems.map((i) => [i.id, i.personalization]));
  const [billingChoice, setBillingChoice] = useState(null);
  const [notes, setNotes] = useState('');
  const state = useAsync(
    () => getCheckoutSummary({ cartId, shippingAddressId: address.id }),
    [cartId, address.id]
  );
  // Summary gift boxes carry ids and backend prices; names come from the live template.
  const giftBoxTemplates = useGiftBoxTemplates((state.data?.giftBoxes || []).map((b) => b.giftBoxTemplateId));

  // A rejected summary or order may mean the cart changed (e.g. personalization
  // went stale): re-read it so the backend's current state is shown.
  const rejected = Boolean(state.error) || placement.status === 'error';
  useEffect(() => {
    if (rejected) onReloadCart?.();
  }, [rejected, onReloadCart]);

  if (state.loading) return <StatusPanel>Loading your order summary…</StatusPanel>;
  if (state.error) {
    return (
      <StatusPanel
        role="alert"
        title="We couldn't load your order summary"
        actions={[
          { label: 'Try again', onClick: state.reload },
          { label: 'Change address', onClick: onChangeAddress, outline: true },
        ]}
      >
        {state.error.message}
      </StatusPanel>
    );
  }

  const summary = state.data;
  const billingAddressId =
    billingChoice && addresses.some((a) => a.id === billingChoice)
      ? billingChoice
      : resolveBillingAddressId(addresses, address.id);
  const placing = placement.status === 'placing';
  // Ordinary lines carry `available` from the backend; gift-box selections are
  // purchasable only when the live template confirms every selection.
  const giftBoxItemsAvailable = (summary.giftBoxes || []).every((box) =>
    box.items.every((item) => describeGiftBoxItem(giftBoxTemplates[box.giftBoxTemplateId], item).available === true)
  );
  const allAvailable = summary.items.every((item) => item.available) && giftBoxItemsAvailable;
  const addressLine = [address.line1, address.line2, address.city, address.state, address.postalCode]
    .filter(Boolean)
    .join(', ');

  const handlePlaceOrder = () => {
    if (placing || !allAvailable) return;
    onPlaceOrder({
      cartId,
      shippingAddressId: address.id,
      billingAddressId,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
  };

  return (
    <section className="checkout-summary-panel" aria-labelledby="checkout-summary-heading">
      <h1 id="checkout-summary-heading" className="checkout-summary-heading">Order Summary</h1>

      <div className="checkout-summary-card checkout-delivery-card">
        <div className="checkout-delivery-header">
          <span className="checkout-card-label">Delivery Address</span>
          <button type="button" className="checkout-delivery-edit-btn" onClick={onChangeAddress} aria-label="Change delivery address">
            <img src="/assets/icons/address-edit.svg" alt="" width={18} height={18} />
          </button>
        </div>
        <div className="checkout-delivery-body">
          <p className="checkout-delivery-name">{address.fullName}</p>
          {address.phone && <p className="checkout-delivery-line">{address.phone}</p>}
          <p className="checkout-delivery-line">{addressLine}</p>
        </div>
      </div>

      <div className="checkout-summary-card">
        <div className="input-field-group">
          <label className="input-field-label" htmlFor="checkout-billing">Billing address</label>
          <div className="input-field-wrapper">
            <select
              id="checkout-billing"
              className="input-native-control"
              value={billingAddressId}
              onChange={(e) => setBillingChoice(e.target.value)}
              disabled={placing}
            >
              {addresses.map((a) => (
                <option key={a.id} value={a.id}>{addressOptionLabel(a)}</option>
              ))}
            </select>
          </div>
        </div>
        <Input
          label="Order notes (optional)"
          value={notes}
          maxLength={500}
          onChange={(e) => setNotes(e.target.value)}
          disabled={placing}
        />
      </div>

      {summary.items.length > 0 && (
      <div className="checkout-summary-card checkout-items-card">
        <ul className="checkout-item-list">
          {summary.items.map((item, index) => (
            <li key={item.id} className={`checkout-item-row ${index < summary.items.length - 1 ? 'has-divider' : ''}`}>
              <div className="checkout-item-content">
                <p className="checkout-item-title">{item.productNameSnapshot}</p>
                {personalizationById[item.id] && (
                  <p className="checkout-item-meta">Personalization : <span>{personalizationById[item.id]}</span></p>
                )}
                {!item.available && (
                  <p className="checkout-item-meta" role="alert">
                    {UNAVAILABLE_TEXT[item.reason] || 'Unavailable'}
                  </p>
                )}
              </div>
              <div className="checkout-item-qty-price">
                <span className="checkout-item-qty">Qty : {item.quantity}</span>
                <span className="checkout-item-price">{formatMoney(item.lineTotal)}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      )}
      {(summary.giftBoxes || []).map((box) => (
        <LiveGiftBox key={box.id} box={box} template={giftBoxTemplates[box.giftBoxTemplateId]} />
      ))}

      <div className="checkout-summary-card checkout-totals-card">
        <div className="checkout-totals-rows">
          <div className="checkout-totals-row checkout-totals-subtotal">
            <span>Subtotal</span>
            <span>{formatMoney(summary.subtotal)}</span>
          </div>
          <div className="checkout-totals-row">
            <span>Shipping</span>
            <span>{hasAmount(summary.shippingFee) ? formatMoney(summary.shippingFee) : 'Free'}</span>
          </div>
          {hasAmount(summary.taxAmount) && (
            <div className="checkout-totals-row">
              <span>Tax</span>
              <span>{formatMoney(summary.taxAmount)}</span>
            </div>
          )}
          {hasAmount(summary.discountAmount) && (
            <div className="checkout-totals-row">
              <span>Discount</span>
              <span className="checkout-discount-value">-{formatMoney(summary.discountAmount)}</span>
            </div>
          )}
        </div>
        <div className="checkout-totals-row checkout-totals-final">
          <span>Total</span>
          <span className="checkout-total-value">{formatMoney(summary.totalAmount)}</span>
        </div>

        {placement.status === 'error' && (
          <p className="checkout-payment-unavailable" role="alert" style={{ marginTop: 12, fontSize: 13, color: '#9A3644' }}>
            {describeCheckoutError(placement.error)}
          </p>
        )}

        <button
          type="button"
          className="checkout-continue-btn"
          disabled={placing || !allAvailable}
          onClick={handlePlaceOrder}
        >
          {placing ? 'PLACING ORDER…' : placement.status === 'error' ? 'TRY AGAIN' : 'PLACE ORDER'}
        </button>
        {!allAvailable && (
          <p className="checkout-payment-unavailable" role="status" style={{ marginTop: 12, fontSize: 13, color: '#7A7770' }}>
            Some items are unavailable. Please update your cart to continue.
          </p>
        )}
      </div>
    </section>
  );
};

// Shown only after the backend has returned a real order. Payment is taken
// with PaymentPanel and is confirmed only when the backend reports it.
const PlacedOrder = ({ order, onFinish }) => {
  const [paid, setPaid] = useState(false);
  const statusLabel = paid
    ? 'Paid'
    : order.status === 'PENDING_PAYMENT'
      ? 'Awaiting payment'
      : order.status || 'Created';

  return (
    <section className="checkout-summary-panel" aria-labelledby="checkout-placed-heading">
      <h1 id="checkout-placed-heading" className="checkout-summary-heading">
        {order.orderNumber ? `Order ${order.orderNumber}` : 'Your order'}
      </h1>

      <div className="checkout-summary-card checkout-totals-card">
        <div className="checkout-totals-rows">
          <div className="checkout-totals-row">
            <span>Order status</span>
            <span>{statusLabel}</span>
          </div>
          {order.totalAmount && (
            <div className="checkout-totals-row checkout-totals-final">
              <span>Total</span>
              <span className="checkout-total-value">{formatMoney(order.totalAmount)}</span>
            </div>
          )}
        </div>
        <PaymentPanel order={order} onConfirmed={() => setPaid(true)} />
      </div>

      <div className="status-panel-actions" style={{ marginTop: 24 }}>
        <Link to="/orders" className="status-panel-cta is-outline">View my orders</Link>
        <button type="button" className="status-panel-cta is-outline" onClick={onFinish}>
          Continue Shopping
        </button>
      </div>
    </section>
  );
};

export const Checkout = ({
  steps = [],
  activeStep = CHECKOUT_STEP.ADDRESS,
  authStatus,
  cart,
  cartLoading,
  cartError,
  onReloadCart,
  selectedAddressId,
  selectedAddress,
  addresses,
  onSelectAddress,
  onAddressesLoaded,
  onContinue,
  onChangeAddress,
  placement,
  placedOrder,
  pendingAttempt,
  onPlaceOrder,
  onRetryPendingAttempt,
  onFinish,
}) => {
  useSeo({ title: 'Checkout', noindex: true });
  // Browsing-only release: direct /checkout visits get the notice only — no
  // stepper, address step, order summary, saved order or pending-attempt retry.
  if (!PURCHASING_ENABLED) {
    return (
      <div className="checkout-page">
        <div className="checkout-body">
          <StatusPanel
            title={PURCHASING_DISABLED_TITLE}
            actions={[
              { label: 'Continue Shopping', to: '/shop' },
              { label: 'Back to Cart', to: '/cart', outline: true },
            ]}
          >
            {PURCHASING_DISABLED_MESSAGE}
          </StatusPanel>
        </div>
        <div className="checkout-footer-separator" />
      </div>
    );
  }

  // A cart with only gift boxes is not empty.
  const cartIsEmpty = !cart || (cart.items.length === 0 && (cart.giftBoxes || []).length === 0);
  let body;
  if (authStatus === 'loading') {
    body = <StatusPanel>Loading…</StatusPanel>;
  } else if (authStatus !== 'authenticated') {
    body = (
      <StatusPanel
        title="Sign in to continue"
        actions={[
          { label: 'Sign in', to: '/login', state: { from: '/checkout' } },
          { label: 'Back to Cart', to: '/cart', outline: true },
        ]}
      >
        Checkout needs an account.
      </StatusPanel>
    );
  } else if (placedOrder) {
    body = <PlacedOrder order={placedOrder} onFinish={onFinish} />;
  } else if (cartLoading && !cart) {
    body = <StatusPanel>Loading your cart…</StatusPanel>;
  } else if (cartError && !cart) {
    body = (
      <StatusPanel role="alert" title="We couldn't load your cart" actions={[{ label: 'Try again', onClick: onReloadCart }]}>
        {cartError.message}
      </StatusPanel>
    );
  } else if (cartIsEmpty && pendingAttempt) {
    // A previous attempt was sent but never confirmed. Retrying reuses its key,
    // so the backend returns the existing order instead of creating another.
    body = (
      <StatusPanel
        role={placement.status === 'error' ? 'alert' : 'status'}
        title="Confirming your previous order"
        actions={[{ label: placement.status === 'placing' ? 'Checking…' : 'Check again', onClick: onRetryPendingAttempt }]}
      >
        {placement.status === 'error'
          ? describeCheckoutError(placement.error)
          : "We're not sure your last order went through. Check again — this will not create a duplicate."}
      </StatusPanel>
    );
  } else if (cartIsEmpty) {
    body = (
      <StatusPanel title="Your cart is empty" actions={[{ label: 'Continue Shopping', to: '/shop' }]}>
        Add something to your cart to begin checkout.
      </StatusPanel>
    );
  } else if (cart.hasStalePersonalization) {
    body = (
      <StatusPanel
        role="alert"
        title="Update your personalization"
        actions={[{ label: 'Back to Cart', to: '/cart' }]}
      >
        Some personalization in your cart needs correcting or removing before you can check out.
      </StatusPanel>
    );
  } else if (activeStep === CHECKOUT_STEP.ORDER_SUMMARY && selectedAddress) {
    body = (
      <SummaryStep
        cartId={cart.id}
        cartItems={cart.items}
        address={selectedAddress}
        addresses={addresses}
        placement={placement}
        onPlaceOrder={onPlaceOrder}
        onChangeAddress={onChangeAddress}
        onReloadCart={onReloadCart}
      />
    );
  } else {
    body = (
      <section className="checkout-address-panel" aria-labelledby="checkout-address-heading">
        <h1 id="checkout-address-heading" className="checkout-address-heading">Select Address</h1>
        <AddressManager
          selectable
          selectedId={selectedAddressId}
          onSelect={onSelectAddress}
          onLoaded={onAddressesLoaded}
        />
        <div className="status-panel-actions" style={{ marginTop: 24 }}>
          <button type="button" className="status-panel-cta" disabled={!selectedAddress} onClick={onContinue}>
            Continue to Order Summary
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="checkout-page">
      <CheckoutStepper steps={steps} activeStep={activeStep} />
      <div className="checkout-body">{body}</div>
      <div className="checkout-footer-separator" />
    </div>
  );
};

export default Checkout;
