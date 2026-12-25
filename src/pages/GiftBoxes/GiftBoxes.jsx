import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { StatusPanel } from '../../components/StatusPanel/StatusPanel';
import { useAuth } from '../../features/auth/AuthContext';
import { useAsync } from '../../hooks/useAsync';
import {
  addCartGiftBoxItem,
  createCartGiftBox,
  getGiftBoxTemplate,
  listGiftBoxTemplates,
  removeCartGiftBox,
  removeCartGiftBoxItem,
  updateCartGiftBoxItem,
} from '../../services/api/giftBoxes';
import { toApiError } from '../../services/api/errors';
import { acceptsBabyName, babyNameLength, normalizeBabyName, variantText } from '../../features/giftbox/giftBoxUtils';
import { formatMoney } from '../../utils/currency';
import '../Checkout/Checkout.css';
import { useSeo } from '../../hooks/useSeo';

const note = { marginTop: 8, fontSize: 13, color: '#7A7770' };
const errorNote = { ...note, color: '#9A3644' };

// ── Template list (/gift-boxes) ─────────────────────────────────────────────

const TemplateList = () => {
  const state = useAsync(() => listGiftBoxTemplates(), []);
  useSeo({
    title: 'Gift Boxes',
    description: 'Build a gift box from Arhaviora: choose at least one product and add an optional baby name where offered.',
  });

  if (state.loading) return <StatusPanel>Loading gift boxes…</StatusPanel>;
  if (state.error) {
    return (
      <StatusPanel role="alert" title="We couldn't load gift boxes" actions={[{ label: 'Try again', onClick: state.reload }]}>
        {state.error.message}
      </StatusPanel>
    );
  }
  const templates = state.data?.templates || [];
  if (templates.length === 0) {
    return (
      <StatusPanel title="No gift boxes yet" actions={[{ label: 'Continue Shopping', to: '/shop' }]}>
        Gift boxes will appear here once they are available.
      </StatusPanel>
    );
  }
  return (
    <div className="status-panel">
      <h1 className="status-panel-title">Build a gift box</h1>
      <p className="status-list-meta" style={{ marginBottom: 16 }}>
        Choose a box, pick at least one product, and add an optional baby name where offered.
      </p>
      <ul className="status-list">
        {templates.map((t) => (
          <li key={t.id} className="status-list-item">
            <span>{t.name}</span>
            <Link to={`/gift-boxes/${t.id}`} className="status-panel-cta is-outline">Build this box</Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

// ── Builder (/gift-boxes/:templateId[?box=cartGiftBoxId]) ───────────────────

const defaultVariantId = (choice) => (choice.variants.find((v) => v.isDefault) || choice.variants[0])?.id ?? null;

// selection: { [choiceId]: { selected, variantId, quantity, name } }
const initialSelection = (template, box) => {
  const byChoice = Object.fromEntries((box?.items || []).map((i) => [i.giftBoxChoiceId, i]));
  const selection = {};
  template.groups.forEach((g) =>
    g.choices.forEach((c) => {
      const existing = byChoice[c.id];
      selection[c.id] = existing
        ? { selected: true, variantId: existing.productVariantId, quantity: existing.quantity, name: existing.personalizationText || '' }
        : { selected: false, variantId: defaultVariantId(c), quantity: 1, name: '' };
    })
  );
  return selection;
};

const ChoiceRow = ({ choice, value, onChange, disabled }) => {
  const { product } = choice;
  const variant = choice.variants.find((v) => v.id === value.variantId) || null;
  const named = acceptsBabyName(product);
  const nameLength = babyNameLength(value.name);
  const tooLong = named && nameLength > product.personalizationMaxCharacters;
  // A saved selection is unusable when its choice is no longer available or its
  // variant is no longer offered.
  const unavailable = value.selected && (!choice.isAvailable || !variant);
  const canChooseAnother = choice.isAvailable && choice.variants.length > 0;
  const baseCharge = Number(product.personalizationBaseCharge) || 0;
  const perCharacter = Number(product.personalizationPricePerCharacter) || 0;
  const inputId = `gb-name-${choice.id}`;

  return (
    <li className="checkout-item-row has-divider">
      <div className="checkout-item-content" style={{ width: '100%' }}>
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', cursor: choice.isAvailable || value.selected ? 'pointer' : 'default' }}>
          <input
            type="checkbox"
            checked={value.selected}
            disabled={disabled || (!choice.isAvailable && !value.selected)}
            onChange={(e) => onChange({ selected: e.target.checked })}
          />
          <span className="checkout-item-title" style={{ margin: 0 }}>{choice.label || product.name}</span>
        </label>
        {choice.label && choice.label !== product.name && <p className="checkout-item-meta">{product.name}</p>}
        {!choice.isAvailable && !value.selected && <p className="checkout-item-meta">Currently unavailable</p>}

        {value.selected && (
          <div style={{ marginTop: 8 }}>
            {unavailable && (
              <p className="checkout-item-meta" role="alert" style={errorNote}>
                Your previous option is no longer available. {canChooseAnother ? 'Choose another option' : 'Remove this item'} to continue.
              </p>
            )}
            {choice.variants.length > 1 && (
              <div role="radiogroup" aria-label={`Option for ${choice.label || product.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '8px 0' }}>
                {choice.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={v.id === value.variantId}
                    disabled={disabled}
                    className="pd-badge-pill"
                    style={{ cursor: 'pointer', borderColor: v.id === value.variantId ? '#D44D60' : undefined, fontWeight: v.id === value.variantId ? 700 : 500 }}
                    onClick={() => onChange({ variantId: v.id })}
                  >
                    {variantText(v.attributes) || v.sku}
                  </button>
                ))}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
              {variant && <span className="checkout-item-price">{formatMoney(variant.effectiveSellingPrice)} each</span>}
              <div className="pd-qty-selector" role="group" aria-label={`Quantity for ${choice.label || product.name}`}>
                <button type="button" className="pd-qty-btn" aria-label="Decrease quantity" disabled={disabled || value.quantity <= 1} onClick={() => onChange({ quantity: Math.max(1, value.quantity - 1) })}>−</button>
                <span className="pd-qty-value" aria-live="polite">{value.quantity}</span>
                <button type="button" className="pd-qty-btn" aria-label="Increase quantity" disabled={disabled} onClick={() => onChange({ quantity: value.quantity + 1 })}>+</button>
              </div>
            </div>
            {!named && value.name && (
              <p className="checkout-item-meta" role="alert" style={errorNote}>
                The saved baby name “{value.name}” is no longer offered for this item. Saving the gift box removes it.
              </p>
            )}
            {named && (
              <div style={{ marginTop: 10 }}>
                <label htmlFor={inputId} style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>Baby's name (optional)</label>
                <input
                  id={inputId}
                  type="text"
                  value={value.name}
                  disabled={disabled}
                  onChange={(e) => onChange({ name: e.target.value })}
                  aria-invalid={tooLong}
                  placeholder="e.g. Vivaan"
                  style={{ width: '100%', maxWidth: 360, height: 40, padding: '0 12px', borderRadius: 8, border: `1px solid ${tooLong ? '#9A3644' : '#ddd'}` }}
                />
                <p className="checkout-item-meta" role={tooLong ? 'alert' : undefined} style={tooLong ? errorNote : note}>
                  {tooLong
                    ? `Please use at most ${product.personalizationMaxCharacters} characters (currently ${nameLength}). `
                    : `${nameLength}/${product.personalizationMaxCharacters} characters. `}
                  {baseCharge > 0 || perCharacter > 0
                    ? `Personalization charge: ${formatMoney(baseCharge)} + ${formatMoney(perCharacter)} per character. `
                    : ''}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
};

// Sends the builder's selections to the backend in an order that never leaves a
// committed box empty: adds first, then updates, then removals.
const saveNewBox = async (selections) => {
  const [first, ...rest] = selections;
  const { cartGiftBox } = await createCartGiftBox({
    giftBoxChoiceId: first.choiceId,
    productVariantId: first.variantId,
    personalizationText: first.name || undefined,
  });
  try {
    if (first.quantity !== 1) {
      await updateCartGiftBoxItem(cartGiftBox.id, cartGiftBox.items[0].id, { quantity: first.quantity });
    }
    for (const s of rest) {
      await addCartGiftBoxItem(cartGiftBox.id, {
        giftBoxChoiceId: s.choiceId,
        productVariantId: s.variantId,
        quantity: s.quantity,
        personalizationText: s.name || undefined,
      });
    }
  } catch (error) {
    // Do not leave a half-built box in the cart.
    const rolledBack = await removeCartGiftBox(cartGiftBox.id).then(() => true, () => false);
    error.partialBoxLeftInCart = !rolledBack;
    throw error;
  }
};

const saveExistingBox = async (box, selections) => {
  const existing = Object.fromEntries(box.items.map((i) => [i.giftBoxChoiceId, i]));
  const selectedIds = new Set(selections.map((s) => s.choiceId));

  for (const s of selections.filter((x) => !existing[x.choiceId])) {
    await addCartGiftBoxItem(box.id, {
      giftBoxChoiceId: s.choiceId,
      productVariantId: s.variantId,
      quantity: s.quantity,
      personalizationText: s.name || undefined,
    });
  }
  for (const s of selections.filter((x) => existing[x.choiceId])) {
    const item = existing[s.choiceId];
    const fields = {};
    if (s.variantId !== item.productVariantId) fields.productVariantId = s.variantId;
    if (s.quantity !== item.quantity) fields.quantity = s.quantity;
    if ((s.name || null) !== (item.personalizationText || null)) fields.personalizationText = s.name || null;
    if (Object.keys(fields).length) await updateCartGiftBoxItem(box.id, item.id, fields);
  }
  for (const item of box.items.filter((i) => !selectedIds.has(i.giftBoxChoiceId))) {
    await removeCartGiftBoxItem(box.id, item.id);
  }
};

const Builder = ({ templateId, boxId, cart, cartLoading, onCartChanged, onToast }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  // Always a fresh read: availability and prices are live.
  const state = useAsync(() => getGiftBoxTemplate(templateId), [templateId]);
  const template = state.data?.template || null;
  useSeo({
    title: template ? `${template.name} Gift Box` : 'Gift Box',
    description: template ? `Build the ${template.name} gift box: choose at least one product and add an optional baby name where offered.` : undefined,
    noindex: Boolean(boxId) || Boolean(state.error), // editing a cart box is private
  });
  const box = boxId ? (cart?.giftBoxes || []).find((b) => b.id === boxId) || null : null;

  const [selection, setSelection] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);

  // Initialise once the template (and, when editing, the cart box) is known.
  const ready = template && (!boxId || box);
  useEffect(() => {
    if (ready && !selection) setSelection(initialSelection(template, box));
  }, [ready, selection, template, box]);

  const choices = useMemo(() => (template ? template.groups.flatMap((g) => g.choices) : []), [template]);

  if (state.loading) return <StatusPanel>Loading gift box…</StatusPanel>;
  if (state.error) {
    const missing = state.error.status === 404;
    return (
      <StatusPanel
        role="alert"
        title={missing ? 'This gift box is not available' : "We couldn't load this gift box"}
        actions={missing ? [{ label: 'All gift boxes', to: '/gift-boxes' }] : [{ label: 'Try again', onClick: state.reload }]}
      >
        {missing ? '' : state.error.message}
      </StatusPanel>
    );
  }
  if (boxId && !box) {
    if (cartLoading || !cart) return <StatusPanel>Loading your gift box…</StatusPanel>;
    return (
      <StatusPanel title="This gift box is no longer in your cart" actions={[{ label: 'Go to cart', to: '/cart' }, { label: 'Build a new box', to: `/gift-boxes/${templateId}`, outline: true }]}>
        It may have been removed or ordered already.
      </StatusPanel>
    );
  }
  if (!selection) return <StatusPanel>Loading gift box…</StatusPanel>;

  const update = (choiceId, patch) =>
    setSelection((prev) => ({ ...prev, [choiceId]: { ...prev[choiceId], ...patch } }));

  const picked = choices
    .filter((c) => selection[c.id]?.selected)
    .map((c) => ({ choice: c, ...selection[c.id] }));
  const problems = [];
  if (picked.length === 0) problems.push('Select at least one product for your gift box.');
  picked.forEach(({ choice, variantId, name }) => {
    const label = choice.label || choice.product.name;
    if (!choice.isAvailable) problems.push(`${label} is no longer available. Remove it to continue.`);
    else if (!choice.variants.some((v) => v.id === variantId)) problems.push(`Choose an available option for ${label}.`);
    if (acceptsBabyName(choice.product) && babyNameLength(name) > choice.product.personalizationMaxCharacters) {
      problems.push(`The baby name for ${label} is too long.`);
    }
  });

  const handleSave = async () => {
    if (inFlight.current || problems.length) return;
    if (!isAuthenticated) {
      onToast?.('Please sign in to build a gift box.');
      navigate('/login', { state: { from: location.pathname + location.search } });
      return;
    }
    inFlight.current = true;
    setSaving(true);
    setError('');
    const selections = picked.map(({ choice, variantId, quantity, name }) => ({
      choiceId: choice.id,
      variantId,
      quantity,
      name: acceptsBabyName(choice.product) ? normalizeBabyName(name) : '',
    }));
    try {
      if (box) await saveExistingBox(box, selections);
      else await saveNewBox(selections);
      await onCartChanged?.();
      onToast?.(box ? 'Gift box updated' : 'Gift box added to your cart');
      navigate('/cart');
    } catch (e) {
      const apiError = toApiError(e);
      const partial = box || e.partialBoxLeftInCart;
      setError(
        `${apiError.message}${partial ? ' Some changes may already be in your cart; your cart shows the current gift box.' : ''}`
      );
      await onCartChanged?.();
      state.reload(); // availability or prices may have changed
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <section className="checkout-summary-panel" aria-labelledby="gb-heading">
      <h1 id="gb-heading" className="checkout-summary-heading">{box ? `Edit gift box · ${template.name}` : template.name}</h1>
      <p className="checkout-item-meta" style={note}>
        Pick at least one product. Sections are only there to help you browse. Prices are confirmed in your cart.
      </p>

      {template.groups.map((group) => (
        <div key={group.id} className="checkout-summary-card checkout-items-card">
          <span className="checkout-card-label">{group.label}</span>
          {group.choices.length === 0 ? (
            <p className="checkout-item-meta">No products in this section yet.</p>
          ) : (
            <ul className="checkout-item-list">
              {group.choices.map((choice) => (
                <ChoiceRow
                  key={choice.id}
                  choice={choice}
                  value={selection[choice.id]}
                  disabled={saving}
                  onChange={(patch) => update(choice.id, patch)}
                />
              ))}
            </ul>
          )}
        </div>
      ))}

      <div className="checkout-summary-card checkout-totals-card">
        <div className="checkout-totals-row">
          <span>Selected products</span>
          <span>{picked.length}</span>
        </div>
        {problems.length > 0 && (
          <p className="checkout-payment-unavailable" role="status" style={note}>{problems[0]}</p>
        )}
        {error && (
          <p className="checkout-payment-unavailable" role="alert" style={errorNote}>{error}</p>
        )}
        <button type="button" className="checkout-continue-btn" disabled={saving || problems.length > 0} onClick={handleSave}>
          {saving ? 'SAVING…' : box ? 'SAVE GIFT BOX' : 'ADD GIFT BOX TO CART'}
        </button>
      </div>

      <div className="status-panel-actions" style={{ marginTop: 24 }}>
        <Link to={box ? '/cart' : '/gift-boxes'} className="status-panel-cta is-outline">{box ? 'Back to cart' : 'All gift boxes'}</Link>
      </div>
    </section>
  );
};

export const GiftBoxes = ({ cart, cartLoading, onCartChanged, onToast }) => {
  const { templateId } = useParams();
  const [params] = useSearchParams();
  const boxId = params.get('box');

  return (
    <div className="status-page">
      {templateId ? (
        <Builder
          key={`${templateId}:${boxId || 'new'}`}
          templateId={templateId}
          boxId={boxId}
          cart={cart}
          cartLoading={cartLoading}
          onCartChanged={onCartChanged}
          onToast={onToast}
        />
      ) : (
        <TemplateList />
      )}
    </div>
  );
};

export default GiftBoxes;
