import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar/Navbar';
import { Footer } from './components/Footer/Footer';
import { Home } from './pages/Home/Home';
import { Shop } from './pages/Shop/Shop';
import { ProductDetails } from './pages/ProductDetails/ProductDetails';
import { Cart } from './pages/Cart/Cart';
import { Checkout } from './pages/Checkout/Checkout';
import { useCart } from './hooks/useCart';
import { useCheckout } from './hooks/useCheckout';
import { CHECKOUT_STEPS } from './features/checkout/checkoutUtils';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { Login } from './pages/Auth/Login';
import { Register } from './pages/Auth/Register';
import { NotFound } from './pages/NotFound/NotFound';
import { Wishlist } from './pages/Wishlist/Wishlist';
import { Account } from './pages/Account/Account';
import { Orders } from './pages/Orders/Orders';
import { GiftBoxes } from './pages/GiftBoxes/GiftBoxes';
import { Contact } from './pages/Contact/Contact';
import { ContentPage } from './pages/Content/ContentPage';
import { AdminPortal } from './pages/Admin/AdminPortal';
import { useWishlist } from './hooks/useWishlist';
import { PURCHASING_DISABLED_TITLE, PURCHASING_ENABLED } from './config/release';

function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { status: authStatus, isAuthenticated } = useAuth();

  const {
    cart,
    loading: cartLoading,
    error: cartError,
    busy: cartBusy,
    cartCount,
    reload: reloadCart,
    addToCart,
    updateQuantity,
    removeItem,
    removeGiftBox,
  } = useCart();

  const checkout = useCheckout({ onOrderPlaced: reloadCart });

  const [notification, setNotification] = useState(null);

  const showToast = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3000);
  };

  const { productIds: wishlist, toggle: toggleWishlist } = useWishlist({ onMessage: showToast });

  // Resolves true when the backend accepted the item. Only variant-backed lines
  // (from the product page) can be added, and only by a signed-in user.
  const handleAddToCart = async (product) => {
    if (!product?.productVariantId) return false;
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart.');
      navigate('/login', { state: { from: location.pathname } });
      return false;
    }
    const result = await addToCart(product);
    showToast(result.ok ? `"${product.title}" added to your cart!` : result.error.message);
    return result.ok;
  };

  const handleUpdateQuantity = async (cartItemId, quantity) => {
    const result = await updateQuantity(cartItemId, quantity);
    if (!result.ok) showToast(result.error.message);
  };

  const handleRemoveItem = async (cartItemId) => {
    const result = await removeItem(cartItemId);
    showToast(result.ok ? 'Item removed from cart' : result.error.message);
  };

  const handleRemoveGiftBox = async (cartGiftBoxId) => {
    const result = await removeGiftBox(cartGiftBoxId);
    showToast(result.ok ? 'Gift box removed from cart' : result.error.message);
  };

  const handleToggleWishlist = (productId, isAdded) => toggleWishlist(productId, isAdded);

  const handleProceedToCheckout = () => {
    if (!PURCHASING_ENABLED) {
      showToast(`${PURCHASING_DISABLED_TITLE}.`);
      return;
    }
    checkout.goToAddressStep();
    navigate('/checkout');
  };

  return (
    <div className="app-container">
      {notification && (
        <div
          className="app-toast"
          role="status"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: '#2E2B28',
            color: '#FFFFFF',
            padding: '12px 24px',
            borderRadius: '30px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            zIndex: 9999,
            fontFamily: 'var(--font-ui)',
            fontSize: '14px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            animation: 'fadeIn 0.3s ease',
          }}
        >
          <span>{notification}</span>
        </div>
      )}

      <Navbar cartCount={cartCount} wishlistCount={wishlist.length} />

      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={<Home onToggleWishlist={handleToggleWishlist} wishlist={wishlist} />}
          />
          <Route
            path="/shop"
            element={<Shop onToggleWishlist={handleToggleWishlist} wishlist={wishlist} />}
          />
          <Route
            path="/product/:slug"
            element={
              <ProductDetails
                onAddToCart={handleAddToCart}
                onToggleWishlist={handleToggleWishlist}
                wishlist={wishlist}
              />
            }
          />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/cart"
            element={
              <Cart
                authStatus={authStatus}
                cart={cart}
                loading={cartLoading}
                error={cartError}
                busy={cartBusy}
                onReload={reloadCart}
                onUpdateQuantity={handleUpdateQuantity}
                onRemoveItem={handleRemoveItem}
                onRemoveGiftBox={handleRemoveGiftBox}
                onProceedToCheckout={handleProceedToCheckout}
              />
            }
          />
          <Route
            path="/checkout"
            element={
              <Checkout
                steps={CHECKOUT_STEPS}
                activeStep={checkout.currentStep}
                authStatus={authStatus}
                cart={cart}
                cartLoading={cartLoading}
                cartError={cartError}
                onReloadCart={reloadCart}
                selectedAddressId={checkout.selectedAddressId}
                selectedAddress={checkout.selectedAddress}
                onSelectAddress={checkout.selectAddress}
                onAddressesLoaded={checkout.handleAddressesLoaded}
                onContinue={checkout.goToSummaryStep}
                onChangeAddress={checkout.goToAddressStep}
                addresses={checkout.addresses}
                placement={checkout.placement}
                placedOrder={checkout.placedOrder}
                pendingAttempt={checkout.pendingAttempt}
                onPlaceOrder={checkout.placeOrder}
                onRetryPendingAttempt={checkout.retryPendingAttempt}
                onFinish={checkout.finishOrder}
              />
            }
          />
          <Route
            path="/gift-boxes"
            element={<GiftBoxes cart={cart} cartLoading={cartLoading} onCartChanged={reloadCart} onToast={showToast} />}
          />
          <Route
            path="/gift-boxes/:templateId"
            element={<GiftBoxes cart={cart} cartLoading={cartLoading} onCartChanged={reloadCart} onToast={showToast} />}
          />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<ContentPage key="about" page="about" />} />
          <Route path="/shipping" element={<ContentPage key="shipping" page="shipping" />} />
          <Route path="/cancellation" element={<ContentPage key="cancellation" page="cancellation" />} />
          <Route path="/returns" element={<ContentPage key="returns" page="returns" />} />
          <Route path="/privacy" element={<ContentPage key="privacy" page="privacy" />} />
          <Route path="/terms" element={<ContentPage key="terms" page="terms" />} />
          <Route path="/admin/*" element={<AdminPortal />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/account" element={<Account />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<Orders />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />
    </div>
  );
}

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <AppLayout />
      </AuthProvider>
    </Router>
  );
}

export default App;
