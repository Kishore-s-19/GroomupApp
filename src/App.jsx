import { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import RouteLoader from "./components/RouteLoader/RouteLoader";
import AuthModal from "./components/AuthModal/AuthModal";

// Contexts
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { FavoritesProvider } from "./contexts/FavoritesContext";

// Pages
import Home from "./pages/Home";
import ShoppingBag from "./pages/ShoppingBag";
import TrackOrder from "./pages/TrackOrder";
import StoreLocator from "./pages/StoreLocator";
import ContactUs from "./pages/ContactUs";
import Profile from "./pages/Profile";
import ProductDetail from "./pages/ProductDetail";
import SearchResults from "./pages/SearchResults";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import OrderFailure from "./pages/OrderFailure";
import Orders from "./pages/Orders";
import Favorites from "./pages/Favorites";

// Admin Pages
import AdminLogin from "./admin/pages/AdminLogin";
import AdminDashboard from "./admin/pages/AdminDashboard";
import AdminProducts from "./admin/pages/AdminProducts";
import AdminRoute from "./admin/components/AdminRoute";

// Layouts
import MainLayout from "./layouts/MainLayout";

// Global styles
import "./assets/styles/variables.css";
import "./assets/styles/global.css";
import "./assets/styles/store-locator.css";

const App = () => {
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  });

  useEffect(() => {
    if (!showSplash) return;
    const timer = setTimeout(() => setShowSplash(false), 1450);
    return () => clearTimeout(timer);
  }, [showSplash]);

  return (
    <AuthProvider>
      {showSplash && (
        <div className="pwa-splash-overlay" aria-hidden="true">
          <div className="pwa-splash-logo">GM</div>
          <div className="pwa-splash-spinner" />
        </div>
      )}
      <CartProvider>
        <FavoritesProvider>
          <Router>
            <AuthModal />
            <RouteLoader>
              <Routes>

                {/* ADMIN ROUTES (COMPLETELY SEPARATE) */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                <Route path="/admin/products" element={<AdminRoute><AdminProducts /></AdminRoute>} />
                <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />

                {/* MAIN ROUTES (WITH HEADER / FOOTER) */}
              <Route element={<MainLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/collection" element={<Home />} />
                <Route path="/category/:category" element={<Home />} />
                <Route path="/cart" element={<ShoppingBag />} />
                <Route path="/favorites" element={<Favorites />} />
                <Route path="/track-order" element={<TrackOrder />} />
                <Route path="/store-locator" element={<StoreLocator />} />
                <Route path="/contact" element={<ContactUs />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/product/:productId" element={<ProductDetail />} />
                <Route path="/search" element={<SearchResults />} />
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/order-success" element={<OrderSuccess />} />
                <Route path="/order-failure" element={<OrderFailure />} />
              </Route>

            </Routes>
          </RouteLoader>
        </Router>
        </FavoritesProvider>
      </CartProvider>
    </AuthProvider>
  );
};

export default App;
