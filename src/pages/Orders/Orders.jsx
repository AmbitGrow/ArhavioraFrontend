import React, { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusPanel } from '../../components/StatusPanel/StatusPanel';
import { PaymentPanel } from '../../components/PaymentPanel/PaymentPanel';
import { useAuth } from '../../features/auth/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { cancelOrder, getOrder, listOrders } from '../../services/api/orders';
import { PURCHASING_ENABLED } from '../../config/release';
import { getPaymentHistory } from '../../services/api/payments';
import { toApiError } from '../../services/api/errors';
import { formatMoney } from '../../utils/currency';
import { SnapshotGiftBox } from '../../components/GiftBoxLines/GiftBoxLines';
import '../Checkout/Checkout.css';
import { useSeo } from '../../hooks/useSeo';

// The backend order-status matrix allows PENDING_PAYMENT and PAID to move to
// CANCELLED, but cancelling a paid order does not yet start a refund
// (refund-first handling is pending under backend #463). Paid orders are therefore
// not offered self-service cancellation; set this to true only once refunds are
// in place and verified.
const PAID_CANCELLATION_ENABLED = false;
const CANCELLABLE_STATUSES = new Set(PAID_CANCELLATION_ENABLED ? ['PENDING_PAYMENT', 'PAID'] : ['PENDING_PAYMENT']);
// Browsing-only release (config/release.js): no customer cancellation at all,
// whatever the order status. The implementation below is kept for when
// purchasing is authorized; the backend refuses cancellation independently.
const CANCELLATION_ENABLED = PURCHASING_ENABLED;

const note = { marginTop: 12, fontSize: 13 };

const statusLabel = (status) =>
  status === 'PENDING_PAYMENT'
    ? 'Awaiting payment'
    : String(status || '')
        .toLowerCase()
        .replace(/_/g, ' ')
        .replace(/^\w/, (c) => c.toUpperCase());

const formatDate = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

// Optional fields keep the page compatible with the earlier browsing-only API.
export const OrderLifecycle = ({ order }) => {
  const fields = [
    ['Tracking number', order.trackingNumber],
    ['Carrier', order.trackingCarrier],
    ['Shipped', order.shippedAt ? formatDate(order.shippedAt) : null],
    ['Delivered', order.deliveredAt ? formatDate(order.deliveredAt) : null],
    ['Cancelled', order.cancelledAt ? formatDate(order.cancelledAt) : null],
    ['Cancellation reason', order.cancellationReason],
  ].filter(([, value]) => value);
  const history = Array.isArray(order.statusHistory) ? order.statusHistory : [];
  if (!fields.length && !history.length) return null;

  return (
    <section className="checkout-summary-card checkout-delivery-card" aria-labelledby="order-lifecycle-heading">
      <h2 id="order-lifecycle-heading" className="checkout-card-label">Order updates</h2>
      <div className="checkout-delivery-body" style={{ overflowWrap: 'anywhere' }}>
        {fields.map(([label, value]) => (
          <p key={label} className="checkout-delivery-line">{label}: {value}</p>
        ))}
        {history.length > 0 && (
          <>
            <h3 className="checkout-card-label">Status history</h3>
            <ul className="status-list">
              {history.map((entry, index) => (
                <li key={index} className="checkout-delivery-line">
                  {statusLabel(entry.fromStatus)} → {statusLabel(entry.toStatus)}
                  {entry.createdAt && <> · {formatDate(entry.createdAt)}</>}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
};

const SignedOut = ({ from }) => (
  <StatusPanel
    title="Sign in to see your orders"
    actions={[
      { label: 'Sign in', to: '/login', state: { from } },
      { label: 'Create an account', to: '/register', outline: true },
    ]}
  >
    Your orders are saved to your account.
  </StatusPanel>
);

const OrderList = () => {
  const state = useAsync(() => listOrders(), []);

  if (state.loading) return <StatusPanel>Loading your orders…</StatusPanel>;
  if (state.error) {
    return (
      <StatusPanel role="alert" title="We couldn't load your orders" actions={[{ label: 'Try again', onClick: state.reload }]}>
        {state.error.message}
      </StatusPanel>
    );
  }
  const orders = state.data?.orders || [];
  if (orders.length === 0) {
    return (
      <StatusPanel title="No orders yet" actions={[{ label: 'Continue Shopping', to: '/shop' }]}>
        When you place an order it will appear here.
      </StatusPanel>
    );
  }
  return (
    <div className="status-panel">
      <h1 className="status-panel-title">Your orders</h1>
      <ul className="status-list">
        {orders.map((o) => (
          <li key={o.id} className="status-list-item">
            <span>
              <Link to={`/orders/${o.id}`}>{o.orderNumber}</Link>
              <br />
              <span className="status-list-meta">{formatDate(o.createdAt)} · {statusLabel(o.status)}</span>
            </span>
            <span className="status-list-meta">{formatMoney(o.totalAmount)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const addressText = (a) =>
  a ? [a.recipientName, a.addressLine1, a.addressLine2, a.city, a.state, a.postalCode].filter(Boolean).join(', ') : '';

// Refund state is owned by Payment records (GET /payments/:orderId), never
// inferred from the order being cancelled. Shows nothing unless a payment was
// actually received for this order.
const RefundStatus = ({ orderId }) => {
  const state = useAsync(() => getPaymentHistory(orderId), [orderId]);
  const payments = state.data?.payments || [];
  const refunded = payments.find((p) => p.status === 'REFUNDED');
  const partial = payments.find((p) => p.status === 'PARTIALLY_REFUNDED');
  const received = payments.find((p) => p.status === 'SUCCEEDED');

  let text = '';
  // Payment history exposes the payment amount, not a refunded amount, so a
  // partial refund is reported by status only.
  if (refunded) text = `Refund recorded for your payment of ${formatMoney(refunded.amount)}.`;
  else if (partial) text = 'Part of your payment has been refunded.';
  else if (received) text = `Payment of ${formatMoney(received.amount)} received. A refund has not been recorded for this order yet.`;
  if (!text) return null;

  return <p className="checkout-delivery-line" role="status">{text}</p>;
};

const CANCEL_COPY = {
  PENDING_PAYMENT:
    "This order hasn't been paid. If you have just completed a payment for it, please wait for the payment to be confirmed before cancelling.",
  PAID: 'This order has been paid. After cancelling, its refund status will appear on this page once our payment system records it.',
};

// Cancel action for an eligible order: confirm, submit once, report the
// backend's answer. The parent re-reads the authoritative order afterwards.
const CancelOrderControl = ({ order, onCancelled, onRejected }) => {
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inFlight = useRef(false);

  const submit = async () => {
    if (!CANCELLATION_ENABLED || inFlight.current) return;
    inFlight.current = true;
    setSubmitting(true);
    try {
      const { order: cancelled } = await cancelOrder(order.id);
      onCancelled(cancelled);
    } catch (e) {
      const error = toApiError(e);
      let message;
      if (error.isNetworkError) {
        message = "We couldn't confirm whether your order was cancelled. Its current status is shown above.";
      } else if (error.status === 409) {
        // The backend's 409 reason is safe to show (5xx messages are masked in
        // toApiError) and tells the customer why, e.g. the order's current status.
        const reason = error.message ? ` ${error.message.replace(/\.?$/, '.')}` : '';
        message = `We couldn't cancel this order.${reason} Its current status is shown above.`;
      } else if (error.status === 404) {
        message = "We couldn't find this order.";
      } else {
        message = error.message;
      }
      onRejected(message);
    } finally {
      inFlight.current = false;
      setSubmitting(false);
      setConfirming(false);
    }
  };

  if (!confirming) {
    return (
      <button type="button" className="status-panel-cta is-outline" onClick={() => setConfirming(true)}>
        Cancel order
      </button>
    );
  }

  return (
    <div role="alertdialog" aria-labelledby="cancel-order-title" aria-describedby="cancel-order-desc" style={{ width: '100%' }}>
      <p id="cancel-order-title" className="checkout-card-label">Cancel order {order.orderNumber}?</p>
      <p id="cancel-order-desc" className="checkout-item-meta" style={note}>
        {CANCEL_COPY[order.status]} Cancelling cannot be undone.
      </p>
      <div className="status-panel-actions" style={{ marginTop: 12 }}>
        <button type="button" className="status-panel-cta" disabled={submitting} onClick={submit}>
          {submitting ? 'Cancelling…' : 'Yes, cancel order'}
        </button>
        <button type="button" className="status-panel-cta is-outline" disabled={submitting} onClick={() => setConfirming(false)}>
          Keep order
        </button>
      </div>
    </div>
  );
};

const OrderDetail = ({ id }) => {
  const state = useAsync(() => getOrder(id), [id]);
  const [paid, setPaid] = useState(false);
  // Latest authoritative order returned by payment confirmation or cancellation.
  const [latest, setLatest] = useState(null);
  const [cancelResult, setCancelResult] = useState(null); // { ok, message }
  // True while an in-page payment is in progress or awaiting confirmation.
  const [paymentActive, setPaymentActive] = useState(false);

  if (state.loading) return <StatusPanel>Loading your order…</StatusPanel>;
  if (state.error) {
    const missing = state.error.status === 404;
    return (
      <StatusPanel
        role="alert"
        title={missing ? "We couldn't find that order" : "We couldn't load your order"}
        actions={missing ? [{ label: 'My orders', to: '/orders' }] : [{ label: 'Try again', onClick: state.reload }]}
      >
        {missing ? '' : state.error.message}
      </StatusPanel>
    );
  }
  const order = latest ?? state.data.order;
  const pending = order.status === 'PENDING_PAYMENT' && !paid;
  const cancellable = CANCELLATION_ENABLED && CANCELLABLE_STATUSES.has(order.status);
  // Would be offered cancellation if this release allowed it.
  const cancellationWithheld = !CANCELLATION_ENABLED && CANCELLABLE_STATUSES.has(order.status);
  const showRefundStatus = order.status === 'CANCELLED' || order.status === 'REFUNDED';

  const handleCancelled = (cancelled) => {
    setPaid(false);
    setLatest(null);
    state.reload();
    setCancelResult({ ok: true, message: `Order ${cancelled.orderNumber} has been cancelled.` });
  };
  // On any failure the status may have changed (or the request may have gone
  // through), so re-read the order from the backend.
  const handleRejected = (message) => {
    setLatest(null);
    setCancelResult({ ok: false, message });
    state.reload();
  };

  return (
    <section className="checkout-summary-panel" aria-labelledby="order-heading">
      <h1 id="order-heading" className="checkout-summary-heading">Order {order.orderNumber}</h1>

      <div className="checkout-summary-card checkout-delivery-card">
        <span className="checkout-card-label">{formatDate(order.createdAt)} · {paid ? 'Paid' : statusLabel(order.status)}</span>
        <div className="checkout-delivery-body">
          <p className="checkout-delivery-line">Deliver to: {addressText(order.shippingAddressSnapshot)}</p>
          {order.notes && <p className="checkout-delivery-line">Notes: {order.notes}</p>}
          {showRefundStatus && <RefundStatus orderId={order.id} />}
        </div>
      </div>

      <OrderLifecycle order={order} />

      {cancelResult && (
        <p
          role={cancelResult.ok ? 'status' : 'alert'}
          className="checkout-payment-unavailable"
          style={{ ...note, color: cancelResult.ok ? '#2E7D32' : '#9A3644' }}
        >
          {cancelResult.message}
        </p>
      )}

      {order.items.length > 0 && (
      <div className="checkout-summary-card checkout-items-card">
        <ul className="checkout-item-list">
          {order.items.map((item, index) => (
            <li key={item.id} className={`checkout-item-row ${index < order.items.length - 1 ? 'has-divider' : ''}`}>
              <div className="checkout-item-content">
                <p className="checkout-item-title">{item.productNameSnapshot}</p>
                {item.personalizationTextSnapshot && (
                  <p className="checkout-item-meta">
                    Personalization : <span>{item.personalizationTextSnapshot}</span>
                    {Number(item.personalizationChargeSnapshot) > 0 && (
                      <> (+{formatMoney(item.personalizationChargeSnapshot)} each)</>
                    )}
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
      {/* Purchase-time snapshots only; never the live catalogue. */}
      {(order.giftBoxes || []).map((box) => (
        <SnapshotGiftBox key={box.id} box={box} />
      ))}

      <div className="checkout-summary-card checkout-totals-card">
        <div className="checkout-totals-rows">
          <div className="checkout-totals-row checkout-totals-subtotal"><span>Subtotal</span><span>{formatMoney(order.subtotal)}</span></div>
          <div className="checkout-totals-row">
            <span>Shipping</span>
            <span>{Number(order.shippingFee) > 0 ? formatMoney(order.shippingFee) : 'Free'}</span>
          </div>
          {Number(order.taxAmount) > 0 && (
            <div className="checkout-totals-row"><span>Tax</span><span>{formatMoney(order.taxAmount)}</span></div>
          )}
          {Number(order.discountAmount) > 0 && (
            <div className="checkout-totals-row"><span>Discount</span><span>-{formatMoney(order.discountAmount)}</span></div>
          )}
        </div>
        <div className="checkout-totals-row checkout-totals-final">
          <span>Total</span>
          <span className="checkout-total-value">{formatMoney(order.totalAmount)}</span>
        </div>
        {pending && (
          <PaymentPanel
            order={order}
            onActivityChange={setPaymentActive}
            onConfirmed={(confirmed) => {
              setPaid(true);
              if (confirmed?.id === order.id) setLatest(confirmed); // backend order, now PAID or later
            }}
          />
        )}
      </div>

      <div className="status-panel-actions" style={{ marginTop: 24 }}>
        <Link to="/orders" className="status-panel-cta is-outline">All orders</Link>
        {cancellable && !paymentActive && (
          <CancelOrderControl order={order} onCancelled={handleCancelled} onRejected={handleRejected} />
        )}
      </div>
      {cancellable && paymentActive && (
        // UI containment only: it does not make cancellation and payment
        // settlement atomic (backend #463).
        <p className="checkout-item-meta" style={note} role="status">
          Cancellation is unavailable while a payment for this order is in progress or awaiting confirmation.
        </p>
      )}
      {cancellationWithheld && (
        <p className="checkout-item-meta" style={note} role="status">
          Online order cancellation isn't available yet. If you need to cancel this order, please{' '}
          <Link to="/contact">contact us</Link> with your order number.
        </p>
      )}
      {order.status === 'PAID' && !PAID_CANCELLATION_ENABLED && (
        <p className="checkout-item-meta" style={note}>
          To cancel a paid order, please <Link to="/contact">contact us</Link>.
        </p>
      )}
    </section>
  );
};

export const Orders = () => {
  useSeo({ title: 'Your orders', noindex: true });
  const { status } = useAuth();
  const { id } = useParams();
  const from = id ? `/orders/${id}` : '/orders';

  let body;
  if (status === 'loading') body = <StatusPanel>Loading…</StatusPanel>;
  else if (status !== 'authenticated') body = <SignedOut from={from} />;
  else body = id ? <OrderDetail key={id} id={id} /> : <OrderList />;

  return <div className="status-page">{body}</div>;
};

export default Orders;
