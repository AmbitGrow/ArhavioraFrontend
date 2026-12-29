import React, { useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import {
  cancelAdminOrder,
  deliverOrder,
  getAdminOrder,
  getOrderPayments,
  listAdminOrders,
  markOrderProcessing,
  shipOrder,
} from '../../services/api/admin';
import { formatMoney } from '../../utils/currency';
import { PURCHASING_ENABLED } from '../../config/release';
import { blocksFulfilment, refundLabel } from '../../features/admin/refundState';
import { OrderRecord } from '../../features/admin/OrderRecord';
import { Loading, Message, ORDER_STATUSES, Pager, customerName, errorText, formatDateTime, statusText } from './adminShared';

// Order Management (ORDER-007). Transitions follow the backend matrix:
// PAID -> PROCESSING (status endpoint), PROCESSING -> SHIPPED (manual tracking),
// SHIPPED -> DELIVERED, PENDING_PAYMENT/PAID -> CANCELLED. Opening an order
// shows its purchase-time detail (ORDER-009).
//
// Cancelling a PAID order is refund-first (backend #513): the same cancel call
// requests a full refund and answers 200 only once it is verified. Until then it
// answers 409 and the order stays PAID; calling it again later completes the
// cancellation without sending a second refund.
// Browsing-only release (config/release.js): no admin cancellation at all,
// whatever the order status. The
// backend authorizes and enforces this on its own (#505, COMMERCE_ENABLED).
const ADMIN_CANCELLATION_ENABLED = PURCHASING_ENABLED;
const CANCELLABLE_STATUSES = new Set(['PENDING_PAYMENT', 'PAID']);

const Payments = ({ order, state }) => {
  return (
    <Loading state={state} label="Loading payments…">
      {({ payments }) => {
        if (payments.length === 0) return <p className="admin-muted">No payment attempts.</p>;
        const received = payments.some((p) => p.status === 'SUCCEEDED' && !p.refundStatus);
        const has = (refundStatus) => payments.some((p) => p.refundStatus === refundStatus);
        return (
          <>
            <table className="admin-table">
              <thead><tr><th>Payment</th><th>Status</th><th>Amount</th><th>Updated</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.provider}<br /><span className="admin-muted">{p.providerPaymentId || '—'}</span></td>
                    <td>{statusText(p.status)}{refundLabel(p.refundStatus) ? <><br /><strong>{refundLabel(p.refundStatus)}</strong></> : null}{p.failureReason ? <><br /><span className="admin-muted">{p.failureReason}</span></> : null}</td>
                    <td>{formatMoney(p.amount)}</td>
                    <td>{formatDateTime(p.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {has('PENDING') && (
              <p className="admin-msg is-error" role="status">
                A refund is pending provider confirmation.
                {ADMIN_CANCELLATION_ENABLED && order.status === 'PAID' ? ' Use Cancel order to check it again; a second refund is not sent.' : ''}
              </p>
            )}
            {has('FAILED') && (
              <p className="admin-msg is-error" role="alert">
                A refund failed and needs manual review with the payment provider. Cancelling again will not send a new refund.
              </p>
            )}
            {order.status === 'CANCELLED' && received && (
              <p className="admin-msg is-error">
                This cancelled order has a received payment with no refund recorded. Check it with the payment provider.
              </p>
            )}
            {ADMIN_CANCELLATION_ENABLED && order.status === 'PAID' && payments.length === 1 && payments[0].status === 'REFUNDED' && (
              <p className="admin-msg is-error">
                The payment is refunded but the order is not cancelled yet. Use Cancel order to finish.
              </p>
            )}
          </>
        );
      }}
    </Loading>
  );
};

// fulfilment: 'ok' | 'blocked' | 'unknown' (payments not loaded yet or failed).
const OrderActions = ({ order, fulfilment, onDone }) => {
  const canFulfil = fulfilment === 'ok';
  const paid = order.status === 'PAID';
  const [mode, setMode] = useState(null); // processing | ship | cancel
  const [form, setForm] = useState({ note: '', trackingNumber: '', trackingCarrier: '', reason: '' });
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const cancellable = ADMIN_CANCELLATION_ENABLED && CANCELLABLE_STATUSES.has(order.status);

  const run = async (request, okText) => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    try {
      const { order: updated } = await request();
      setMode(null);
      onDone({ ok: true, text: okText }, updated);
    } catch (e) {
      const unresolved = mode === 'cancel' && paid && e.status === 409;
      onDone({
        ok: false,
        text: unresolved
          ? `${errorText(e)}. Order ${order.orderNumber} is not cancelled. Check its payment status; if a refund is pending, cancel again after it is confirmed.`
          : errorText(e),
      }, null);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const tracking = form.trackingNumber.trim() && form.trackingCarrier.trim();

  return (
    <div>
      <div className="admin-actions">
        {canFulfil && order.status === 'PAID' && <button type="button" className="admin-btn" disabled={busy} onClick={() => setMode('processing')}>Mark processing</button>}
        {canFulfil && order.status === 'PROCESSING' && <button type="button" className="admin-btn" disabled={busy} onClick={() => setMode('ship')}>Add tracking &amp; ship</button>}
        {canFulfil && order.status === 'SHIPPED' && (
          <button type="button" className="admin-btn" disabled={busy} onClick={() => run(() => deliverOrder(order.id), `Order ${order.orderNumber} marked delivered.`)}>
            {busy ? 'Saving…' : 'Mark delivered'}
          </button>
        )}
        {cancellable && (
          <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setMode('cancel')}>Cancel order</button>
        )}
      </div>
      {fulfilment === 'blocked' && ['PAID', 'PROCESSING', 'SHIPPED'].includes(order.status) && (
        <p className="admin-muted">Fulfilment is unavailable while this order has an unresolved or completed refund.</p>
      )}
      {!ADMIN_CANCELLATION_ENABLED && (order.status === 'PENDING_PAYMENT' || order.status === 'PAID') && (
        <p className="admin-muted">
          Order cancellation is disabled while online ordering is off (browsing-only release).
        </p>
      )}

      {canFulfil && mode === 'processing' && (
        <div className="admin-form" style={{ marginTop: 12 }}>
          <label className="admin-span">Note (optional, max 500)<input value={form.note} maxLength={500} onChange={set('note')} /></label>
          <div className="admin-actions admin-span">
            <button type="button" className="admin-btn" disabled={busy} onClick={() => run(() => markOrderProcessing(order.id, form.note.trim()), `Order ${order.orderNumber} is processing.`)}>Confirm</button>
            <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setMode(null)}>Back</button>
          </div>
        </div>
      )}
      {canFulfil && mode === 'ship' && (
        <div className="admin-form" style={{ marginTop: 12 }}>
          <label>Tracking number<input value={form.trackingNumber} maxLength={100} onChange={set('trackingNumber')} /></label>
          <label>Carrier<input value={form.trackingCarrier} maxLength={100} onChange={set('trackingCarrier')} /></label>
          <div className="admin-actions admin-span">
            <button
              type="button"
              className="admin-btn"
              disabled={busy || !tracking}
              onClick={() => run(() => shipOrder(order.id, { trackingNumber: form.trackingNumber.trim(), trackingCarrier: form.trackingCarrier.trim() }), `Order ${order.orderNumber} shipped.`)}
            >
              Ship order
            </button>
            <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setMode(null)}>Back</button>
          </div>
        </div>
      )}
      {cancellable && mode === 'cancel' && (
        <div className="admin-form" style={{ marginTop: 12 }} role="alertdialog" aria-label={`Cancel order ${order.orderNumber}`}>
          <p className="admin-span admin-msg is-error">
            Cancel order {order.orderNumber}? {paid
              ? `This order is paid. A full refund of ${formatMoney(order.totalAmount)} is requested first; the order is cancelled and stock released only after the refund is confirmed.`
              : 'Stock is released. This order is unpaid, so there is nothing to refund.'}
          </p>
          <label className="admin-span">Reason (optional, max 500)<input value={form.reason} maxLength={500} onChange={set('reason')} /></label>
          <div className="admin-actions admin-span">
            <button type="button" className="admin-btn" disabled={busy} onClick={() => cancellable && run(() => cancelAdminOrder(order.id, form.reason.trim()), paid ? `Order ${order.orderNumber} cancelled and refunded.` : `Order ${order.orderNumber} cancelled.`)}>Yes, cancel order</button>
            <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setMode(null)}>Keep order</button>
          </div>
        </div>
      )}
    </div>
  );
};

// One payment-history read drives both the payments table and the actions.
const OrderDetail = ({ order, onDone }) => {
  const detail = useAsync(() => getAdminOrder(order.id), [order.id]);
  const state = useAsync(() => getOrderPayments(order.id), [order.id]);
  const fulfilment =
    state.loading || !state.data ? 'unknown' : blocksFulfilment(state.data.payments) ? 'blocked' : 'ok';
  return (
    <>
      <OrderActions order={order} fulfilment={fulfilment} onDone={onDone} />
      <Loading state={detail} label="Loading order…">
        {(d) => <OrderRecord order={d.order} />}
      </Loading>
      <h3 style={{ fontSize: 14, margin: '16px 0 8px' }}>Payments</h3>
      <Payments order={order} state={state} />
    </>
  );
};

export const AdminOrders = () => {
  const [filters, setFilters] = useState({ status: '', dateFrom: '', dateTo: '' });
  const [page, setPage] = useState(1);
  const state = useAsync(() => listAdminOrders({ ...filters, page, limit: 20 }), [filters.status, filters.dateFrom, filters.dateTo, page]);
  const [open, setOpen] = useState(null);
  const [updated, setUpdated] = useState({}); // id -> order returned by a mutation
  const [message, setMessage] = useState(null);
  const [attempt, setAttempt] = useState(0); // refetches payments after a failed action

  // Mutation results only overlay the current list; any refetch replaces them.
  const setFilter = (k) => (e) => {
    setFilters((f) => ({ ...f, [k]: e.target.value }));
    setUpdated({});
    setPage(1);
  };
  const goToPage = (p) => {
    setUpdated({});
    setPage(p);
  };

  const handleDone = (msg, order) => {
    setMessage(msg);
    if (order) {
      setUpdated((u) => ({ ...u, [order.id]: order }));
    } else {
      setUpdated({});
      setAttempt((n) => n + 1);
      state.reload(); // the status may have changed underneath
    }
  };

  return (
    <div className="admin-card">
      <h2>Orders</h2>
      <div className="admin-filters">
        <label>Status
          <select value={filters.status} onChange={setFilter('status')}>
            <option value="">All</option>
            {ORDER_STATUSES.map((s) => <option key={s} value={s}>{statusText(s)}</option>)}
          </select>
        </label>
        <label>From<input type="date" value={filters.dateFrom} onChange={setFilter('dateFrom')} /></label>
        <label>To<input type="date" value={filters.dateTo} onChange={setFilter('dateTo')} /></label>
      </div>
      <Message value={message} />
      <Loading state={state}>
        {(d) =>
          d.orders.length === 0 ? (
            <p className="admin-muted">No orders match these filters.</p>
          ) : (
            <>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>Status</th><th>Total</th><th /></tr></thead>
                  <tbody>
                    {d.orders.map((listed) => {
                      const o = { ...listed, ...(updated[listed.id] || {}) };
                      const isOpen = open === o.id;
                      return (
                        <React.Fragment key={o.id}>
                          <tr>
                            <td>{o.orderNumber}</td>
                            <td>{formatDateTime(o.createdAt)}</td>
                            <td>{customerName(o.customer)}<br /><span className="admin-muted">{o.customer?.email}</span></td>
                            <td><span className="admin-badge">{statusText(o.status)}</span></td>
                            <td>{formatMoney(o.totalAmount)}</td>
                            <td><button type="button" className="admin-btn is-outline" onClick={() => setOpen(isOpen ? null : o.id)}>{isOpen ? 'Close' : 'Manage'}</button></td>
                          </tr>
                          {isOpen && (
                            <tr>
                              <td colSpan={6}>
                                {o.trackingNumber && (
                                  <p className="admin-muted">Tracking: {o.trackingCarrier} · {o.trackingNumber}{o.shippedAt ? ` · shipped ${formatDateTime(o.shippedAt)}` : ''}{o.deliveredAt ? ` · delivered ${formatDateTime(o.deliveredAt)}` : ''}</p>
                                )}
                                <OrderDetail key={`${o.id}-${o.status}-${attempt}`} order={o} onDone={handleDone} />
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pager pagination={d.pagination} onPage={goToPage} />
            </>
          )
        }
      </Loading>
    </div>
  );
};

export default AdminOrders;
