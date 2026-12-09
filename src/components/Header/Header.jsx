import { useEffect, useRef, useState, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FiSearch,
  FiUser,
  FiUserCheck,
  FiHeart,
  FiShoppingBag,
  FiX,
  FiMenu,
} from "react-icons/fi";
import "./Header.css";
import { productService } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useCart } from "../../contexts/CartContext";
import { useFavorites } from "../../contexts/FavoritesContext";
import { getSearchPlaceholder, getProductImage } from "../../utils/imageUtils";

const MEGA_MENUS = {
  collections: {
    title: "Collections",
    columns: [
      {
        heading: "New & Featured",
        links: [
          { label: "New Arrivals", to: "/" },
          { label: "Best Sellers", to: "/category/tshirts" },
          { label: "Grooming Essentials", to: "/category/serum" },
          { label: "Everyday Basics", to: "/category/shirts" },
        ],
      },
      {
        heading: "Shop by Department",
        links: [
          { label: "T-Shirts", to: "/category/tshirts" },
          { label: "Shirts", to: "/category/shirts" },
          { label: "Bottoms", to: "/category/bottoms" },
          { label: "Serum & Skincare", to: "/category/serum" },
          { label: "Accessories", to: "/category/accessories" },
        ],
      },
    ],
  },
  tshirts: {
    title: "T-Shirts",
    columns: [
      {
        heading: "Styles",
        links: [
          { label: "All T-Shirts", to: "/category/tshirts" },
          { label: "Relaxed & Oversized", to: "/search?q=oversized" },
          { label: "Crew Neck Basics", to: "/search?q=t-shirt" },
          { label: "Graphic Tees", to: "/search?q=graphic" },
        ],
      },
    ],
  },
  shirts: {
    title: "Shirts",
    columns: [
      {
        heading: "Styles",
        links: [
          { label: "All Shirts", to: "/category/shirts" },
          { label: "Linen & Cotton", to: "/search?q=shirt" },
          { label: "Formal & Tailored", to: "/search?q=formal" },
          { label: "Casual Overshirts", to: "/search?q=casual" },
        ],
      },
    ],
  },
  bottoms: {
    title: "Bottoms",
    columns: [
      {
        heading: "Fits",
        links: [
          { label: "All Bottoms", to: "/category/bottoms" },
          { label: "Tailored Trousers", to: "/search?q=trouser" },
          { label: "Relaxed Chinos", to: "/search?q=chino" },
          { label: "Denim & Jeans", to: "/search?q=jean" },
        ],
      },
    ],
  },
  serum: {
    title: "Serum & Grooming",
    columns: [
      {
        heading: "Personal Care",
        links: [
          { label: "All Serums", to: "/category/serum" },
          { label: "Hair & Beard Care", to: "/search?q=hair" },
          { label: "Skin Glow Serums", to: "/search?q=skin" },
        ],
      },
    ],
  },
  accessories: {
    title: "Accessories",
    columns: [
      {
        heading: "Finishing Touches",
        links: [
          { label: "All Accessories", to: "/category/accessories" },
          { label: "Caps & Bags", to: "/search?q=cap" },
          { label: "Everyday Carry", to: "/search?q=accessories" },
        ],
      },
    ],
  },
};

const TRENDING_SEARCHES = ["T-Shirts", "Serum", "Shirts", "Bottoms", "Accessories"];

const Header = ({ variant = "default" }) => {
  const { isAuthenticated, openAuthModal } = useAuth();
  const { cart } = useCart();
  const { favoritesCount } = useFavorites();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeMenu, setActiveMenu] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const inputRef = useRef(null);
  const searchRequestIdRef = useRef(0);
  const searchDebounceRef = useRef(null);
  const menuCloseTimerRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const loadInitialProducts = useCallback(async () => {
    try {
      setIsSearching(true);
      const allProducts = await productService.getAllProducts();
      if (Array.isArray(allProducts) && allProducts.length > 0) {
        setSearchResults(allProducts.slice(0, 8));
      } else {
        setSearchResults([]);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    if (searchOpen) {
      document.body.style.overflow = "hidden";
      if (inputRef.current) inputRef.current.focus();
      if (!searchQuery.trim()) {
        loadInitialProducts();
      }
    } else {
      document.body.style.overflow = "";
      setSearchResults([]);
      setSearchQuery("");
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [searchOpen, loadInitialProducts]);

  // Close overlays on route change
  useEffect(() => {
    setSearchOpen(false);
    setActiveMenu(null);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  // Close search on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setActiveMenu(null);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const performSearch = async (query) => {
    const requestId = ++searchRequestIdRef.current;
    const q = String(query ?? "").trim();
    if (!q) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    try {
      const results = await productService.searchProducts(q);
      if (requestId !== searchRequestIdRef.current) return;
      setSearchResults(results.slice(0, 8));
    } catch {
      setSearchResults([]);
    } finally {
      if (requestId === searchRequestIdRef.current) {
        setIsSearching(false);
      }
    }
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    const q = String(query ?? "").trim();

    if (!q) {
      searchRequestIdRef.current += 1;
      loadInitialProducts();
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      return;
    }

    setIsSearching(true);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      performSearch(query);
    }, 180);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      if (inputRef.current) inputRef.current.focus();
      return;
    }
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setSearchOpen(false);
  };

  const handleResultClick = (productId) => {
    const idNum = Number(productId);
    const dbId = Number.isFinite(idNum) ? idNum : productId;
    navigate(`/product/${dbId}`);
    setSearchOpen(false);
  };

  const handleMenuEnter = (key) => {
    if (menuCloseTimerRef.current) clearTimeout(menuCloseTimerRef.current);
    setActiveMenu(key);
  };

  const handleMenuLeave = () => {
    menuCloseTimerRef.current = setTimeout(() => {
      setActiveMenu(null);
    }, 120);
  };

  const isTrackOrderPage = location.pathname === "/track-order";
  const isActivePath = (path) => location.pathname === path;

  return (
    <>
      {/* TOP PROMO STRIP */}
      {location.pathname === "/" && (
        <div className="hm-promo-bar">
          <div className="hm-promo-track">
            <span>MEMBERSHIP: 10% OFF YOUR FIRST ORDER</span>
            <span className="hm-promo-dot">•</span>
            <span>FREE SHIPPING ABOVE RS. 999</span>
            <span className="hm-promo-dot">•</span>
            <span>DISPATCHED WITHIN 2 HOURS</span>
          </div>
        </div>
      )}

      {/* MAIN H&M-STYLE HEADER */}
      <header
        className={`hm-header header-${variant}`}
        onMouseLeave={handleMenuLeave}
      >
        {/* TOP UTILITY BAR */}
        <div className="hm-utility-bar">
          <div className="hm-utility-left">
            <Link to="/contact">Customer Service</Link>
            <Link to="/store-locator">Find a store</Link>
            <Link
              to="/track-order"
              className={isTrackOrderPage ? "active" : ""}
            >
              Track Order
            </Link>
          </div>
          <div className="hm-utility-right">
            <span>Groomup India (INR ₹)</span>
          </div>
        </div>

        {/* MAIN NAV ROW */}
        <div className="hm-nav-row">
          {/* Mobile Menu Trigger */}
          <button
            type="button"
            className="hm-mobile-menu-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
          >
            <FiMenu />
          </button>

          {/* Left Category Links (Desktop) */}
          {!isTrackOrderPage && (
            <nav className="hm-nav-links" aria-label="Primary categories">
              <Link
                to="/"
                className={isActivePath("/") ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("collections")}
              >
                Collections
              </Link>
              <Link
                to="/category/tshirts"
                className={isActivePath("/category/tshirts") ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("tshirts")}
              >
                T-Shirts
              </Link>
              <Link
                to="/category/shirts"
                className={isActivePath("/category/shirts") ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("shirts")}
              >
                Shirts
              </Link>
              <Link
                to="/category/bottoms"
                className={isActivePath("/category/bottoms") ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("bottoms")}
              >
                Bottoms
              </Link>
              <Link
                to="/category/serum"
                className={isActivePath("/category/serum") ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("serum")}
              >
                Serum
              </Link>
              <Link
                to="/category/accessories"
                className={isActivePath("/category/accessories") ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("accessories")}
              >
                Accessories
              </Link>
            </nav>
          )}

          {/* Centered Iconic H&M-Style Red Brand Logo */}
          <Link to="/" className="hm-brand-logo" aria-label="Groomup Home">
            GROOMUP
          </Link>

          {/* Right Action Icons (Search, Account, Favorites, Shopping Bag) */}
          <div className="hm-nav-actions">
            {!isTrackOrderPage && (
              <button
                type="button"
                className="hm-action-btn"
                onClick={() => setSearchOpen(true)}
                aria-label="Search products"
              >
                <FiSearch className="hm-action-icon" />
                <span className="hm-action-label">Search</span>
              </button>
            )}

            {isAuthenticated ? (
              <Link
                to="/profile"
                className={`hm-action-btn ${isActivePath("/profile") ? "active" : ""}`}
                aria-label="Account"
              >
                <FiUserCheck className="hm-action-icon logged-in" />
                <span className="hm-action-label">Account</span>
              </Link>
            ) : (
              <button
                type="button"
                className="hm-action-btn"
                onClick={() => openAuthModal("signin")}
                aria-label="Sign in"
              >
                <FiUser className="hm-action-icon" />
                <span className="hm-action-label">Sign in</span>
              </button>
            )}

            <Link
              to="/favorites"
              className={`hm-action-btn ${isActivePath("/favorites") ? "active" : ""}`}
              aria-label="Favorites"
            >
              <span className="hm-icon-badge-wrap">
                <FiHeart className="hm-action-icon" />
                {favoritesCount > 0 && (
                  <span className="hm-count-badge">{favoritesCount}</span>
                )}
              </span>
              <span className="hm-action-label">Favourites</span>
            </Link>

            <Link
              to="/cart"
              className={`hm-action-btn ${isActivePath("/cart") ? "active" : ""}`}
              aria-label="Shopping bag"
            >
              <span className="hm-icon-badge-wrap">
                <FiShoppingBag className="hm-action-icon" />
                {cart.length > 0 && (
                  <span className="hm-count-badge">{cart.length}</span>
                )}
              </span>
              <span className="hm-action-label">Shopping bag</span>
            </Link>
          </div>
        </div>

        {/* DESKTOP MEGA MENU DROPDOWN */}
        {activeMenu && MEGA_MENUS[activeMenu] && !isTrackOrderPage && (
          <div
            className="hm-mega-menu"
            onMouseEnter={() => handleMenuEnter(activeMenu)}
            onMouseLeave={handleMenuLeave}
          >
            <div className="hm-mega-menu-inner">
              {MEGA_MENUS[activeMenu].columns.map((col) => (
                <div className="hm-mega-col" key={col.heading}>
                  <h4>{col.heading}</h4>
                  <ul>
                    {col.links.map((item) => (
                      <li key={item.label}>
                        <Link to={item.to} onClick={() => setActiveMenu(null)}>
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
              <div className="hm-mega-col hm-mega-editorial">
                <h4>Quick Access</h4>
                <ul>
                  <li>
                    <Link to="/favorites" onClick={() => setActiveMenu(null)}>
                      My Favourites ({favoritesCount})
                    </Link>
                  </li>
                  <li>
                    <Link to="/track-order" onClick={() => setActiveMenu(null)}>
                      Track Order
                    </Link>
                  </li>
                  <li>
                    <Link to="/store-locator" onClick={() => setActiveMenu(null)}>
                      Find a Store
                    </Link>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* H&M FULL-WIDTH SEARCH OVERLAY */}
      {searchOpen && (
        <div
          className="hm-search-overlay"
          onClick={() => setSearchOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Search Groomup"
        >
          <div
            className="hm-search-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <form className="hm-search-form" onSubmit={handleSearchSubmit}>
              <FiSearch className="hm-search-input-icon" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search products, categories, serums..."
                value={searchQuery}
                onChange={handleSearchChange}
                aria-label="Search products"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="hm-search-clear"
                  onClick={() => {
                    setSearchQuery("");
                    loadInitialProducts();
                    inputRef.current?.focus();
                  }}
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                className="hm-search-close"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
              >
                <FiX />
              </button>
            </form>

            {/* Trending Quick Pills */}
            <div className="hm-search-trending">
              <span className="hm-trending-label">TRENDING SEARCHES</span>
              <div className="hm-trending-pills">
                {TRENDING_SEARCHES.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="hm-trending-pill"
                    onClick={() => {
                      navigate(`/search?q=${encodeURIComponent(term)}`);
                      setSearchOpen(false);
                    }}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Search Results */}
            <div className="hm-search-results-area">
              {isSearching ? (
                <div className="hm-search-status">Searching products...</div>
              ) : searchResults.length > 0 ? (
                <>
                  <div className="hm-search-meta">
                    <span>
                      {searchQuery.trim()
                        ? `Results for "${searchQuery.trim()}"`
                        : "Popular Products"}
                    </span>
                    {searchQuery.trim() && (
                      <button
                        type="button"
                        className="hm-view-all-link"
                        onClick={() => {
                          navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
                          setSearchOpen(false);
                        }}
                      >
                        VIEW ALL RESULTS
                      </button>
                    )}
                  </div>
                  <div className="hm-search-grid">
                    {searchResults.map((product) => {
                      const img = getProductImage(product) || getSearchPlaceholder();
                      return (
                        <div
                          key={product.id || product.productId}
                          className="hm-search-card"
                          onClick={() => handleResultClick(product.id || product.productId)}
                        >
                          <div className="hm-search-card-img">
                            <img
                              src={img}
                              alt={product.name || "Product"}
                              loading="lazy"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = getSearchPlaceholder();
                              }}
                            />
                          </div>
                          <div className="hm-search-card-title">{product.name}</div>
                          {product.price && (
                            <div className="hm-search-card-price">
                              Rs. {Number(product.price).toLocaleString("en-IN")}.00
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="hm-search-status">
                  No products found for "{searchQuery}".
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MOBILE DRAWER MENU */}
      {mobileMenuOpen && (
        <div
          className="hm-mobile-drawer-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="hm-mobile-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hm-mobile-drawer-head">
              <span className="hm-brand-logo">GROOMUP</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
              >
                <FiX />
              </button>
            </div>
            <nav className="hm-mobile-drawer-links">
              <Link to="/" onClick={() => setMobileMenuOpen(false)}>Collections</Link>
              <Link to="/category/tshirts" onClick={() => setMobileMenuOpen(false)}>T-Shirts</Link>
              <Link to="/category/shirts" onClick={() => setMobileMenuOpen(false)}>Shirts</Link>
              <Link to="/category/bottoms" onClick={() => setMobileMenuOpen(false)}>Bottoms</Link>
              <Link to="/category/serum" onClick={() => setMobileMenuOpen(false)}>Serum</Link>
              <Link to="/category/accessories" onClick={() => setMobileMenuOpen(false)}>Accessories</Link>
              <div className="hm-mobile-divider" />
              <Link to="/favorites" onClick={() => setMobileMenuOpen(false)}>
                Favourites ({favoritesCount})
              </Link>
              {isAuthenticated ? (
                <Link to="/profile" onClick={() => setMobileMenuOpen(false)}>
                  My Account
                </Link>
              ) : (
                <button
                  type="button"
                  className="hm-mobile-auth-link"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal("signin");
                  }}
                >
                  Sign in / Join
                </button>
              )}
              <Link to="/track-order" onClick={() => setMobileMenuOpen(false)}>Track Order</Link>
              <Link to="/store-locator" onClick={() => setMobileMenuOpen(false)}>Find a Store</Link>
              <Link to="/contact" onClick={() => setMobileMenuOpen(false)}>Customer Service</Link>
            </nav>
          </aside>
        </div>
      )}
    </>
  );
};

export default Header;
