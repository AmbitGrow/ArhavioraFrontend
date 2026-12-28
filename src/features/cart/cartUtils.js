import { formatMoney } from '../../utils/currency.js';

export const DEFAULT_CART_THUMB = '/assets/images/products/bestseller_1.png';

// Prefer current server-side presentation metadata. The local display cache
// remains a compatibility fallback for older API responses and optional fields.
export const DISPLAY_STORAGE_KEY = 'arhaviora_cart_display_v1';

const loadDisplay = () => {
  try {
    const parsed = JSON.parse(localStorage.getItem(DISPLAY_STORAGE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

export const rememberDisplay = (productVariantId, details) => {
  try {
    const all = loadDisplay();
    all[productVariantId] = {
      title: details.title || '',
      imageUrl: details.imageUrl || '',
      productSlug: details.productSlug || '',
      option: details.variantLabel || '',
      category: details.category || '',
      categorySlug: details.categorySlug || '',
    };
    localStorage.setItem(DISPLAY_STORAGE_KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
};

export const clearDisplay = () => {
  try {
    localStorage.removeItem(DISPLAY_STORAGE_KEY);
  } catch {
    /* storage unavailable */
  }
};

export const STALE_PERSONALIZATION = 'STALE_PERSONALIZATION';

// The backend sends null for a price it cannot compute (stale personalization).
// Null must never be shown or counted as zero.
export const formatCartMoney = (value) => (value === null ? 'Unavailable' : formatMoney(value));

// Backend cart -> view model. Prices stay as the backend's decimal strings.
export const toCartView = (cart) => {
  const display = loadDisplay();
  const items = (cart?.items || []).map((item) => {
    const d = display[item.productVariantId] || {};
    return {
      id: item.id,
      productVariantId: item.productVariantId,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      isStale: item.pricingStatus === STALE_PERSONALIZATION,
      title: item.productName || d.title || 'Product',
      imageUrl: item.imageUrl === undefined ? d.imageUrl || DEFAULT_CART_THUMB : item.imageUrl,
      productSlug: item.productSlug || d.productSlug || null,
      option: d.option || '',
      category: d.category || '',
      categorySlug: d.categorySlug || '',
      personalization: item.personalizationText || '',
    };
  });
  return {
    id: cart?.id ?? null,
    items,
    // Backend gift boxes as returned (ids, quantities, backend prices).
    giftBoxes: cart?.giftBoxes || [],
    giftBoxCount: (cart?.giftBoxes || []).length,
    hasStalePersonalization: cart?.hasStalePersonalization === true,
    itemsSubtotal: cart?.itemsSubtotal === undefined ? '0.00' : cart.itemsSubtotal,
    giftBoxesSubtotal: cart?.giftBoxesSubtotal === undefined ? '0.00' : cart.giftBoxesSubtotal,
    total: cart?.total === undefined ? '0.00' : cart.total,
  };
};

export const getCartCount = (items = []) =>
  items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
