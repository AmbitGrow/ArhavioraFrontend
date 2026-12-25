import React from 'react';
import { formatMoney } from '../../utils/currency';
import { formatCartMoney, STALE_PERSONALIZATION } from '../../features/cart/cartUtils';
import { describeGiftBoxItem, variantText } from '../../features/giftbox/giftBoxUtils';

// Uses the checkout item-list classes so gift boxes match the surrounding rows.

const Row = ({ title, meta, quantity, lineTotal, divider }) => (
  <li className={`checkout-item-row ${divider ? 'has-divider' : ''}`}>
    <div className="checkout-item-content">
      <p className="checkout-item-title">{title}</p>
      {meta.filter(Boolean).map((m) => (
        <p key={m.key} className="checkout-item-meta" role={m.alert ? 'alert' : undefined}>
          {m.label ? <>{m.label} : <span>{m.value}</span></> : m.value}
        </p>
      ))}
    </div>
    <div className="checkout-item-qty-price">
      <span className="checkout-item-qty">Qty : {quantity}</span>
      <span className="checkout-item-price">{formatCartMoney(lineTotal)}</span>
    </div>
  </li>
);

// Live cart / checkout-summary gift box: { id, giftBoxTemplateId, quantity,
// items: [{ id, giftBoxChoiceId, productVariantId, quantity, personalizationText,
// unitPrice, lineTotal }], boxUnitTotal, boxLineTotal }. Prices come from the
// backend; names come from the live template when it has loaded.
export const LiveGiftBox = ({ box, template, actions = null }) => (
  <div className="checkout-summary-card checkout-items-card">
    <span className="checkout-card-label">
      Gift box{template?.name ? ` · ${template.name}` : ''}
      {box.quantity > 1 ? ` · ×${box.quantity}` : ''}
    </span>
    <ul className="checkout-item-list">
      {box.items.map((item, index) => {
        const d = describeGiftBoxItem(template, item);
        return (
          <Row
            key={item.id}
            title={d.title || 'Selected item'}
            divider={index < box.items.length - 1}
            quantity={item.quantity}
            lineTotal={item.lineTotal}
            meta={[
              d.groupLabel && { key: 'g', label: 'Section', value: d.groupLabel },
              d.variantLabel && { key: 'v', label: 'Option', value: d.variantLabel },
              item.personalizationText && { key: 'p', label: 'Baby name', value: item.personalizationText },
              item.pricingStatus === STALE_PERSONALIZATION && {
                key: 's',
                value: 'This baby name no longer fits this product. Edit the gift box to update it, or remove the box.',
                alert: true,
              },
              d.available === false && { key: 'u', value: 'This item is no longer available. Please edit the gift box.', alert: true },
            ]}
          />
        );
      })}
    </ul>
    <div className="checkout-totals-row checkout-totals-final">
      <span>Gift box total</span>
      <span className="checkout-total-value">{formatCartMoney(box.boxLineTotal)}</span>
    </div>
    {actions}
  </div>
);

// Order history gift box: purchase-time snapshot only ({ templateNameSnapshot,
// quantity, lineTotal, items: [{ groupLabelSnapshot, choiceLabelSnapshot,
// productNameSnapshot, variantAttributesSnapshot, personalizationTextSnapshot,
// quantity, lineTotal, ... }] }). Never looks up the live catalogue.
export const SnapshotGiftBox = ({ box }) => (
  <div className="checkout-summary-card checkout-items-card">
    <span className="checkout-card-label">
      Gift box · {box.templateNameSnapshot}
      {box.quantity > 1 ? ` · ×${box.quantity}` : ''}
    </span>
    <ul className="checkout-item-list">
      {box.items.map((item, index) => {
        const option = variantText(item.variantAttributesSnapshot);
        return (
          <Row
            key={item.id}
            title={item.productNameSnapshot}
            divider={index < box.items.length - 1}
            quantity={item.quantity}
            lineTotal={item.lineTotal}
            meta={[
              { key: 'g', label: 'Section', value: `${item.groupLabelSnapshot} · ${item.choiceLabelSnapshot}` },
              option && { key: 'v', label: 'Option', value: option },
              item.personalizationTextSnapshot && {
                key: 'p',
                label: 'Baby name',
                value:
                  Number(item.personalizationChargeSnapshot) > 0
                    ? `${item.personalizationTextSnapshot} (+${formatMoney(item.personalizationChargeSnapshot)} each)`
                    : item.personalizationTextSnapshot,
              },
            ]}
          />
        );
      })}
    </ul>
    <div className="checkout-totals-row checkout-totals-final">
      <span>Gift box total</span>
      <span className="checkout-total-value">{formatMoney(box.lineTotal)}</span>
    </div>
  </div>
);
