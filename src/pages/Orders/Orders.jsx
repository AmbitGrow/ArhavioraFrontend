import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusPanel } from '../../components/StatusPanel/StatusPanel';
import { PaymentPanel } from '../../components/PaymentPanel/PaymentPanel';
import { useAuth } from '../../features/auth/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import { getOrder, listOrders } from '../../services/api/orders';
import { formatMoney } from '../../utils/currency';
import '../Checkout/Checkout.css';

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

const OrderDetail = ({ id }) => {
  const state = useAsync(() => getOrder(id), [id]);
  const [paid, setPaid] = useState(false);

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
  const order = state.data.order;
  const pending = order.status === 'PENDING_PAYMENT' && !paid;

  return (
    <section className="checkout-summary-panel" aria-labelledby="order-heading">
      <h1 id="order-heading" className="checkout-summary-heading">Order {order.orderNumber}</h1>

      <div className="checkout-summary-card checkout-delivery-card">
        <span className="checkout-card-label">{formatDate(order.createdAt)} · {paid ? 'Paid' : statusLabel(order.status)}</span>
        <div className="checkout-delivery-body">
          <p className="checkout-delivery-line">Deliver to: {addressText(order.shippingAddressSnapshot)}</p>
          {order.notes && <p className="checkout-delivery-line">Notes: {order.notes}</p>}
        </div>
      </div>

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
        {order.giftBoxes?.length > 0 && (
          <p className="checkout-item-meta">Includes {order.giftBoxes.length} gift box{order.giftBoxes.length > 1 ? 'es' : ''}.</p>
        )}
      </div>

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
        {pending && <PaymentPanel order={order} onConfirmed={() => setPaid(true)} />}
      </div>

      <div className="status-panel-actions" style={{ marginTop: 24 }}>
        <Link to="/orders" className="status-panel-cta is-outline">All orders</Link>
      </div>
    </section>
  );
};

export const Orders = () => {
  const { status } = useAuth();
  const { id } = useParams();
  const from = id ? `/orders/${id}` : '/orders';

  let body;
  if (status === 'loading') body = <StatusPanel>Loading…</StatusPanel>;
  else if (status !== 'authenticated') body = <SignedOut from={from} />;
  else body = id ? <OrderDetail id={id} /> : <OrderList />;

  return <div className="status-page">{body}</div>;
};

export default Orders;
