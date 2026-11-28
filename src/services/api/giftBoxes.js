import { api } from './client';

// Public, published templates only.
// -> { templates: [{ id, name }] }
export const listGiftBoxTemplates = () => api.get('/gift-box-templates');

// -> { template: { id, name, groups: [{ id, label, choices: [{ id, label, productId,
//      isAvailable, product: { id, name, slug, isPersonalizable, personalizationMaxCharacters,
//      personalizationBaseCharge, personalizationPricePerCharacter },
//      variants: [{ id, sku, attributes, isDefault, effectiveSellingPrice, effectiveCompareAtPrice }] }] }] } }
export const getGiftBoxTemplate = (templateId) => api.get(`/gift-box-templates/${templateId}`);

const withName = (personalizationText) => (personalizationText ? { personalizationText } : {});

// Cart Gift Box operations (authenticated). Each resolves { cartGiftBox } (not the
// whole cart), except removeCartGiftBox which resolves null.
//
// POST /cart/gift-boxes creates a box with its first selection. Its `quantity` is
// the BOX quantity; the first selection is always created with quantity 1, and no
// endpoint changes the box quantity later, so the storefront always sends 1.
export const createCartGiftBox = ({ giftBoxChoiceId, productVariantId, personalizationText }) =>
  api.post('/cart/gift-boxes', { giftBoxChoiceId, productVariantId, quantity: 1, ...withName(personalizationText) });

// Adds another selection (one per choice per box). `quantity` is the item quantity.
export const addCartGiftBoxItem = (cartGiftBoxId, { giftBoxChoiceId, productVariantId, quantity, personalizationText }) =>
  api.post(`/cart/gift-boxes/${cartGiftBoxId}/items`, {
    giftBoxChoiceId,
    productVariantId,
    quantity,
    ...withName(personalizationText),
  });

// Partial update: any of { productVariantId, quantity, personalizationText }
// (personalizationText: null removes the name).
export const updateCartGiftBoxItem = (cartGiftBoxId, itemId, fields) =>
  api.patch(`/cart/gift-boxes/${cartGiftBoxId}/items/${itemId}`, fields);

// Removing a box's last selection deletes the box on the backend.
export const removeCartGiftBoxItem = (cartGiftBoxId, itemId) =>
  api.delete(`/cart/gift-boxes/${cartGiftBoxId}/items/${itemId}`);

export const removeCartGiftBox = (cartGiftBoxId) => api.delete(`/cart/gift-boxes/${cartGiftBoxId}`);
