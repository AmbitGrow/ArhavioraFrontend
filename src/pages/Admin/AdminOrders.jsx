import React, { useRef, useState } from 'react';
import { useAsync } from '../../hooks/useAsync';
import {
  cancelAdminOrder,
  deliverOrder,
  getOrderPayments,
  listAdminOrders,
  markOrderProcessing,
  shipOrder,
} from '../../services/api/admin';
import { formatMoney } from '../../utils/currency';
import { PURCHASING_ENABLED } from '../../config/release';
import { Loading, Message, ORDER_STATUSES, Pager, customerName, errorText, formatDateTime, statusText } from './adminShared';

// Order Management (ORDER-007). Transitions follow the backend matrix:
// PAID -> PROCESSING (status endpoint), PROCESSING -> SHIPPED (manual tracking),
// SHIPPED -> DELIVERED, PENDING_PAYMENT/PAID -> CANCELLED. There is no admin
// order-detail endpoint, so line items and addresses are not shown here.
//
// Cancelling a PAID order does not start a refund yet (refund-first handling is
// pending under backend #463), so it is not offered; set to true only once that
// is in place and verified.
const PAID_CANCELLATION_ENABLED = false;
// Browsing-only release (config/release.js): no admin cancellation at all,
// whatever the order status. Independent of PAID_CANCELLATION_ENABLED. The
// backend authorizes and enforces this on its own (#505, COMMERCE_ENABLED).
const ADMIN_CANCELLATION_ENABLED = PURCHASING_ENABLED;
const CANCELLABLE_STATUSES = new Set(PAID_CANCELLATION_ENABLED ? ['PENDING_PAYMENT', 'PAID'] : ['PENDING_PAYMENT']);

const Payments = ({ order }) => {
  const state = useAsync(() => getOrderPayments(order.id), [order.id]);
  return (
    <Loading state={state} label="Loading payments…">
      {({ payments }) => {
        if (payments.length === 0) return <p className="admin-muted">No payment attempts.</p>;
        const received = payments.some((p) => p.status === 'SUCCEEDED');
        return (
          <>
            <table className="admin-table">
              <thead><tr><th>Payment</th><th>Status</th><th>Amount</th><th>Updated</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.provider}<br /><span className="admin-muted">{p.providerPaymentId || '—'}</span></td>
                    <td>{statusText(p.status)}{p.failureReason ? <><br /><span className="admin-muted">{p.failureReason}</span></> : null}</td>
                    <td>{formatMoney(p.amount)}</td>
                    <td>{formatDateTime(p.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {order.status === 'CANCELLED' && received && (
              <p className="admin-msg is-error">
                This cancelled order has a received payment with no refund recorded. Cancellation does not start a refund in the current backend.
              </p>
            )}
          </>
        );
      }}
    </Loading>
  );
};

const OrderActions = ({ order, onDone }) => {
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
      onDone({ ok: false, text: errorText(e) }, null);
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
        {order.status === 'PAID' && <button type="button" className="admin-btn" disabled={busy} onClick={() => setMode('processing')}>Mark processing</button>}
        {order.status === 'PROCESSING' && <button type="button" className="admin-btn" disabled={busy} onClick={() => setMode('ship')}>Add tracking &amp; ship</button>}
        {order.status === 'SHIPPED' && (
          <button type="button" className="admin-btn" disabled={busy} onClick={() => run(() => deliverOrder(order.id), `Order ${order.orderNumber} marked delivered.`)}>
            {busy ? 'Saving…' : 'Mark delivered'}
          </button>
        )}
        {cancellable && (
          <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setMode('cancel')}>Cancel order</button>
        )}
      </div>
      {!ADMIN_CANCELLATION_ENABLED && (order.status === 'PENDING_PAYMENT' || order.status === 'PAID') && (
        <p className="admin-muted">
          Order cancellation is disabled while online ordering is off (browsing-only release).
        </p>
      )}
      {ADMIN_CANCELLATION_ENABLED && order.status === 'PAID' && !PAID_CANCELLATION_ENABLED && (
        <p className="admin-muted">
          Paid orders cannot be cancelled here yet: cancellation does not start a refund until refund-first handling is in place (backend #463).
        </p>
      )}

      {mode === 'processing' && (
        <div className="admin-form" style={{ marginTop: 12 }}>
          <label className="admin-span">Note (optional, max 500)<input value={form.note} maxLength={500} onChange={set('note')} /></label>
          <div className="admin-actions admin-span">
            <button type="button" className="admin-btn" disabled={busy} onClick={() => run(() => markOrderProcessing(order.id, form.note.trim()), `Order ${order.orderNumber} is processing.`)}>Confirm</button>
            <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setMode(null)}>Back</button>
          </div>
        </div>
      )}
      {mode === 'ship' && (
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
            Cancel order {order.orderNumber}? Stock is released. A refund is not started automatically{order.status === 'PAID' ? ' — this order is paid' : ''}.
          </p>
          <label className="admin-span">Reason (optional, max 500)<input value={form.reason} maxLength={500} onChange={set('reason')} /></label>
          <div className="admin-actions admin-span">
            <button type="button" className="admin-btn" disabled={busy} onClick={() => cancellable && run(() => cancelAdminOrder(order.id, form.reason.trim()), `Order ${order.orderNumber} cancelled.`)}>Yes, cancel order</button>
            <button type="button" className="admin-btn is-outline" disabled={busy} onClick={() => setMode(null)}>Keep order</button>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminOrders = () => {
  const [filters, setFilters] = useState({ status: '', dateFrom: '', dateTo: '' });
  const [page, setPage] = useState(1);
  const state = useAsync(() => listAdminOrders({ ...filters, page, limit: 20 }), [filters.status, filters.dateFrom, filters.dateTo, page]);
  const [open, setOpen] = useState(null);
  const [updated, setUpdated] = useState({}); // id -> order returned by a mutation
  const [message, setMessage] = useState(null);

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
                                <OrderActions order={o} onDone={handleDone} />
                                <h3 style={{ fontSize: 14, margin: '16px 0 8px' }}>Payments</h3>
                                <Payments key={o.status} order={o} />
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
