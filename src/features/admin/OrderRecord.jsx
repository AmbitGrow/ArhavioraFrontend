import React from 'react';
import { SnapshotGiftBox } from '../../components/GiftBoxLines/GiftBoxLines';
import { variantText } from '../giftbox/giftBoxUtils';
import { formatDateTime, statusText } from '../../pages/Admin/adminShared';
import { formatMoney } from '../../utils/currency';
import '../../pages/Checkout/Checkout.css';

// ORDER-009 admin order detail. Everything shown is the purchase-time snapshot
// on the order; the live catalogue is never consulted. Payments are listed by
// the payments panel beside this one.

const addressText = (a) =>
  a
    ? [a.recipientName, a.addressLine1, a.addressLine2, a.city, a.state, a.postalCode, a.country, a.phone]
        .filter(Boolean)
        .join(', ')
    : '—';

const TOTALS = [
  ['Subtotal', 'subtotal'],
  ['Shipping', 'shippingFee'],
  ['Tax', 'taxAmount'],
  ['Discount', 'discountAmount'],
  ['Total', 'totalAmount'],
];

const Heading = ({ children }) => <h3 style={{ fontSize: 14, margin: '16px 0 8px' }}>{children}</h3>;

export const OrderRecord = ({ order }) => (
  <div>
    <p>
      <strong>Customer:</strong>{' '}
      {[order.customer.firstName, order.customer.lastName].filter(Boolean).join(' ') || '—'} · {order.customer.email}
    </p>
    <p><strong>Deliver to:</strong> {addressText(order.shippingAddressSnapshot)}</p>
    <p><strong>Bill to:</strong> {addressText(order.billingAddressSnapshot)}</p>
    {order.notes && <p><strong>Notes:</strong> {order.notes}</p>}
    {order.cancelledAt && (
      <p className="admin-msg is-error">
        Cancelled {formatDateTime(order.cancelledAt)}
        {order.cancellationReason ? ` · ${order.cancellationReason}` : ''}
      </p>
    )}

    {order.items.length > 0 && (
      <>
        <Heading>Items</Heading>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Item</th><th>Unit price</th><th>Qty</th><th>Line total</th></tr></thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td>
                    {item.productNameSnapshot}
                    <br />
                    <span className="admin-muted">
                      {[item.skuSnapshot, variantText(item.variantAttributesSnapshot)].filter(Boolean).join(' · ')}
                    </span>
                    {item.personalizationTextSnapshot && (
                      <>
                        <br />
                        Baby name: {item.personalizationTextSnapshot}
                        {Number(item.personalizationChargeSnapshot) > 0 &&
                          ` (+${formatMoney(item.personalizationChargeSnapshot)} each)`}
                      </>
                    )}
                  </td>
                  <td>{formatMoney(item.unitPrice)}</td>
                  <td>{item.quantity}</td>
                  <td>{formatMoney(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    )}
    {order.giftBoxes.map((box) => <SnapshotGiftBox key={box.id} box={box} />)}

    <p className="admin-muted">
      {TOTALS.map(([label, key]) => `${label} ${formatMoney(order[key])}`).join(' · ')}
    </p>

    <Heading>Status history</Heading>
    {order.statusHistory.length === 0 ? (
      <p className="admin-muted">No status changes recorded.</p>
    ) : (
      <ul>
        {order.statusHistory.map((entry) => (
          <li key={`${entry.createdAt}-${entry.toStatus}`}>
            {formatDateTime(entry.createdAt)}: {statusText(entry.fromStatus)} → {statusText(entry.toStatus)}
            {entry.note ? ` · ${entry.note}` : ''}
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default OrderRecord;
