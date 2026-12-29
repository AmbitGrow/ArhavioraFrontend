import { api } from './client';
import { ApiError } from './errors';
import { PURCHASING_ENABLED } from '../../config/release';

// Admin endpoints (backend develop). Every route below is server-authorized for
// ADMIN / SUPER_ADMIN; the storefront's /admin guard is only a UI convenience.
// Only routes that exist are wrapped here.

const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));

// ── Basic analytics (ADASH) ────────────────────────────────────────────────
// -> { totalRevenue, totalOrders, totalCustomers, ordersByStatus: { STATUS: n } }
export const getDashboardSummary = () => api.get('/admin/dashboard/summary');
// { startDate, endDate (YYYY-MM-DD, <= 366 days), granularity: day|week|month }
// -> { granularity, range, points: [{ period, revenue, orderCount }] }
export const getSalesTrend = (params) => api.get('/admin/dashboard/sales-trend', { params: clean(params) });
// { startDate, endDate, metric: quantity|revenue, limit <= 50 }
// -> { range, metric, products: [{ productId, productName, quantitySold, revenue }] }
export const getTopProducts = (params) => api.get('/admin/dashboard/top-products', { params: clean(params) });
// { threshold?, page, limit } -> { items: [{ productVariantId, productId, sku, stockQuantity }], threshold, pagination }
export const getLowStock = (params) => api.get('/admin/dashboard/low-stock', { params: clean(params) });
// -> { orders, pagination } (same shape as the admin order list)
export const getRecentOrders = (params) => api.get('/admin/dashboard/recent-orders', { params: clean(params) });

// ── Orders (ORDER-007) ─────────────────────────────────────────────────────
// { page, limit, status?, dateFrom?, dateTo?, customerId? }
// -> { orders: [{ id, orderNumber, status, totalAmount, currency, createdAt,
//      customer: { id, email, firstName, lastName } }], pagination }
export const listAdminOrders = (params) => api.get('/admin/orders', { params: clean(params) });
// -> { order: { ...snapshot detail, customer, payments, cancelledAt, cancellationReason, statusHistory } }
export const getAdminOrder = (id) => api.get(`/admin/orders/${id}`);
// Each mutation -> { order } with trackingNumber, trackingCarrier, shippedAt, deliveredAt, updatedAt.
// PAID -> PROCESSING is the only move the status endpoint accepts.
export const markOrderProcessing = (id, note) =>
  api.patch(`/admin/orders/${id}/status`, { status: 'PROCESSING', ...(note ? { note } : {}) });
// PROCESSING -> SHIPPED with manual tracking (both 1-100 chars).
export const shipOrder = (id, { trackingNumber, trackingCarrier }) =>
  api.post(`/admin/orders/${id}/tracking`, { trackingNumber, trackingCarrier });
// SHIPPED -> DELIVERED.
export const deliverOrder = (id) => api.post(`/admin/orders/${id}/deliver`);
// PENDING_PAYMENT / PAID -> CANCELLED (stock released). PAID is refund-first: 200 only after a
// verified full refund, otherwise 409 and the order stays PAID (safe to call again).
// While purchasing is disabled (config/release.js) it rejects without any request.
export const cancelAdminOrder = (id, reason) =>
  !PURCHASING_ENABLED
    ? Promise.reject(new ApiError({ message: 'Order cancellation is disabled while online ordering is off.' }))
    : api.post(`/admin/orders/${id}/cancel`, reason ? { reason } : undefined);
// -> { payments: [{ id, provider, providerPaymentId, amount, currency, status, failureReason, refundStatus, createdAt, updatedAt }] }
export const getOrderPayments = (orderId) => api.get(`/payments/${orderId}`);

// ── Customers (CUST) ───────────────────────────────────────────────────────
// { page, limit, search?, status?: ACTIVE|INACTIVE, sortBy?, sortOrder? }
// -> { customers: [{ id, email, firstName, lastName, phone, status, createdAt }], pagination }
export const listCustomers = (params) => api.get('/customers', { params: clean(params) });
export const getCustomer = (id) => api.get(`/customers/${id}`); // -> { customer }
export const suspendCustomer = (id) => api.patch(`/customers/${id}/suspend`); // -> { customer }
export const reactivateCustomer = (id) => api.patch(`/customers/${id}/reactivate`); // -> { customer }

// ── Catalogue (PROD / CAT) ─────────────────────────────────────────────────
// Product create/update body: { sku, name, description, categoryId, price,
// compareAtPrice?, isFeatured?, isPersonalizable?, personalizationMaxCharacters?,
// personalizationBaseCharge?, personalizationPricePerCharacter?, metaTitle?,
// metaDescription? } (update is partial). -> { product }
// Includes inactive products, products without an active variant and out-of-stock ones.
// { page, limit, search? (name or SKU), categoryId?, isActive? } -> { products: [{ ..., category, primaryImageUrl }], pagination }
export const listAdminProducts = (params) => api.get('/admin/products', { params: clean(params) });
// -> { product: { ..., category, variants: [all, with isActive and stockQuantity], images } }
export const getAdminProduct = (productId) => api.get(`/admin/products/${productId}`);
export const createProduct = (body) => api.post('/products', body);
export const updateProduct = (id, body) => api.patch(`/products/${id}`, body);
// Variant: { sku, attributes: { name: value }, priceOverride?, compareAtPriceOverride? } -> { variant }
// No body -> { product: { id, isActive } }. Repeating a call succeeds.
export const deactivateProduct = (id) => api.patch(`/products/${id}/deactivate`);
export const reactivateProduct = (id) => api.patch(`/products/${id}/reactivate`);
export const createVariant = (productId, body) => api.post(`/products/${productId}/variants`, body);
export const updateVariant = (variantId, body) => api.patch(`/products/variants/${variantId}`, body);
export const deactivateVariant = (variantId) => api.patch(`/products/variants/${variantId}/deactivate`);
export const reactivateVariant = (variantId) => api.patch(`/products/variants/${variantId}/reactivate`);
// ── Product images (PROD-016) ──────────────────────────────────────────────
// Upload stores the file -> { media: { url, ... } }; attach links it to a product.
export const uploadMedia = (file) => {
  const form = new FormData();
  form.append('file', file);
  return api.post('/media/upload', form);
};
export const attachProductImage = (productId, body) => api.post(`/products/${productId}/images`, body);
export const removeProductImage = (imageId) => api.delete(`/products/images/${imageId}`);
// imageIds must be the product's complete current set, in the new order.
export const reorderProductImages = (productId, imageIds) =>
  api.patch(`/products/${productId}/images/reorder`, { imageIds });
export const setPrimaryProductImage = (productId, imageId) =>
  api.patch(`/products/${productId}/images/${imageId}/primary`);
// ── Inventory (INV) ────────────────────────────────────────────────────────
// Both take a ProductVariant id -> { productVariantId, stockQuantity, inventoryLog }
export const restockVariant = (variantId, { quantity, note }) =>
  api.post(`/inventory/variants/${variantId}/restock`, { quantity, ...(note ? { note } : {}) });
// Signed, non-zero correction; the server rejects a change that would leave stock negative.
export const adjustStock = (variantId, { changeQuantity, note }) =>
  api.post(`/inventory/variants/${variantId}/adjust`, { changeQuantity, ...(note ? { note } : {}) });
// Active and inactive categories. { page, limit <= 100, isActive? } -> { categories, pagination }
export const listAdminCategories = (params) => api.get('/admin/categories', { params: clean(params) });
// Category: create { name, description?, parentId?, displayOrder? }; update { name?, description? }. -> { category }
export const createCategory = (body) => api.post('/categories', body);
export const updateCategory = (id, body) => api.patch(`/categories/${id}`, body);
// -> { category }. No cascade: products and subcategories keep their own state.
export const setCategoryActive = (id, isActive) => api.patch(`/categories/${id}/status`, { isActive });
