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
    primary: [
      { label: "NEW IN", to: "/collection" },
      { label: "EVERYDAY ESSENTIALS", to: "/category/tshirts" },
      { label: "SHIRTS | OVERSHIRTS", to: "/category/shirts" },
      { label: "BOTTOMS | DENIM", to: "/category/bottoms" },
    ],
    secondary: [
      { label: "CLOTHING", to: "/collection" },
      { label: "SERUM & GROOMING", to: "/category/serum" },
      { label: "ACCESSORIES", to: "/category/accessories" },
      { label: "FAVOURITES", to: "/favorites" },
      { label: "SALE", to: "/collection", isSale: true },
    ],
    editorial: [
      {
        title: "OUTERWEAR & SHIRTS",
        to: "/category/shirts",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/ms42e7/MS42E7-16x9-top-outerwear-edit.jpg?imwidth=960",
      },
      {
        title: "NEW SEASON BOTTOMS",
        to: "/category/bottoms",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/1032b/1032B-16x9.jpg?imwidth=960",
      },
    ],
  },
  tshirts: {
    primary: [
      { label: "ALL T-SHIRTS", to: "/category/tshirts" },
      { label: "RELAXED & OVERSIZED", to: "/search?q=oversized" },
      { label: "CREW NECK BASICS", to: "/search?q=t-shirt" },
      { label: "GRAPHIC TEES", to: "/search?q=graphic" },
    ],
    secondary: [
      { label: "NEW ARRIVALS", to: "/category/tshirts" },
      { label: "EVERYDAY MULTIPACKS", to: "/category/tshirts" },
      { label: "SALE", to: "/category/tshirts", isSale: true },
    ],
    editorial: [
      {
        title: "EASY T-SHIRTS",
        to: "/category/tshirts",
        img: "https://www.maincharacterindia.com/cdn/shop/files/Artboard_1_2x_2e728aff-0c23-42c7-9ce0-2956f8154cec.jpg?v=1756897634&width=960",
      },
      {
        title: "LAYERING ESSENTIALS",
        to: "/category/shirts",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/ms42e7/MS42E7-16x9-top-outerwear-edit.jpg?imwidth=960",
      },
    ],
  },
  shirts: {
    primary: [
      { label: "ALL SHIRTS", to: "/category/shirts" },
      { label: "LINEN & COTTON", to: "/search?q=shirt" },
      { label: "TAILORED & FORMAL", to: "/search?q=formal" },
      { label: "CASUAL OVERSHIRTS", to: "/search?q=casual" },
    ],
    secondary: [
      { label: "NEW IN SHIRTS", to: "/category/shirts" },
      { label: "SHIRT JACKETS", to: "/category/shirts" },
      { label: "SALE", to: "/category/shirts", isSale: true },
    ],
    editorial: [
      {
        title: "SHIRTS | SHIRT JACKETS",
        to: "/category/shirts",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/ms42e7/MS42E7-16x9-top-outerwear-edit.jpg?imwidth=960",
      },
      {
        title: "PAIR WITH TROUSERS",
        to: "/category/bottoms",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/1032b/1032B-16x9.jpg?imwidth=960",
      },
    ],
  },
  bottoms: {
    primary: [
      { label: "ALL BOTTOMS", to: "/category/bottoms" },
      { label: "TAILORED TROUSERS", to: "/search?q=trouser" },
      { label: "RELAXED CHINOS", to: "/search?q=chino" },
      { label: "DENIM & JEANS", to: "/search?q=jean" },
    ],
    secondary: [
      { label: "SLIM & REGULAR FIT", to: "/category/bottoms" },
      { label: "LOOSE FIT", to: "/category/bottoms" },
      { label: "SALE", to: "/category/bottoms", isSale: true },
    ],
    editorial: [
      {
        title: "JEANS & TROUSERS",
        to: "/category/bottoms",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/1032b/1032B-16x9.jpg?imwidth=960",
      },
      {
        title: "COMPLETE THE LOOK",
        to: "/category/shirts",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/ms42e7/MS42E7-16x9-top-outerwear-edit.jpg?imwidth=960",
      },
    ],
  },
  serum: {
    primary: [
      { label: "ALL SERUMS", to: "/category/serum" },
      { label: "HAIR & BEARD CARE", to: "/search?q=hair" },
      { label: "SKIN GLOW SERUMS", to: "/search?q=skin" },
    ],
    secondary: [
      { label: "DAILY ROUTINES", to: "/category/serum" },
      { label: "GROOMING BESTSELLERS", to: "/category/serum" },
      { label: "SALE", to: "/category/serum", isSale: true },
    ],
    editorial: [
      {
        title: "ADVANCED HAIR SERUMS",
        to: "/category/serum",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/ms42e7/MS42E7-16x9-top-outerwear-edit.jpg?imwidth=960",
      },
      {
        title: "SKIN CARE ESSENTIALS",
        to: "/category/serum",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/1032b/1032B-16x9.jpg?imwidth=960",
      },
    ],
  },
  accessories: {
    primary: [
      { label: "ALL ACCESSORIES", to: "/category/accessories" },
      { label: "CAPS & HEADWEAR", to: "/search?q=cap" },
      { label: "BAGS & CARRY", to: "/search?q=bag" },
    ],
    secondary: [
      { label: "EVERYDAY ADD-ONS", to: "/category/accessories" },
      { label: "GIFT IDEAS", to: "/category/accessories" },
      { label: "SALE", to: "/category/accessories", isSale: true },
    ],
    editorial: [
      {
        title: "EVERYDAY ACCESSORIES",
        to: "/category/accessories",
        img: "https://www.maincharacterindia.com/cdn/shop/files/Artboard_1_2x_2e728aff-0c23-42c7-9ce0-2956f8154cec.jpg?v=1756897634&width=960",
      },
      {
        title: "NEW SEASON EDIT",
        to: "/category/shirts",
        img: "https://image.hm.com/content/dam/global_campaigns/season_02/men/ms42e7/MS42E7-16x9-top-outerwear-edit.jpg?imwidth=960",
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
  const [lastMenu, setLastMenu] = useState("collections");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catalogProducts, setCatalogProducts] = useState([]);

  // Load catalog once so Mega Menu editorial thumbnails always show real loaded product photos
  useEffect(() => {
    let active = true;
    productService
      .getAllProducts()
      .then((data) => {
        if (active && Array.isArray(data)) setCatalogProducts(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const getEditorialCards = useCallback(
    (menuKey) => {
      const defaults = MEGA_MENUS[menuKey]?.editorial || [];
      if (!catalogProducts.length) return defaults;

      const normalize = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const matching =
        menuKey === "collections"
          ? catalogProducts
          : catalogProducts.filter((p) => {
              const cat = normalize(p?.category);
              if (menuKey === "tshirts") return cat.includes("tshirt") || cat.includes("tee");
              if (menuKey === "shirts") return cat.includes("shirt") && !cat.includes("tshirt");
              if (menuKey === "bottoms") return cat.includes("bottom") || cat.includes("pant") || cat.includes("jean") || cat.includes("trouser");
              if (menuKey === "serum") return cat.includes("serum");
              if (menuKey === "accessories") return cat.includes("accessor");
              return true;
            });

      const pool = matching.length > 0 ? matching : catalogProducts;
      return defaults.map((card, idx) => {
        const prod = pool[idx % pool.length];
        const img = getProductImage(prod) || getSearchPlaceholder();
        return {
          ...card,
          img,
        };
      });
    },
    [catalogProducts]
  );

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

  useEffect(() => {
    setSearchOpen(false);
    setActiveMenu(null);
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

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
    setLastMenu(key);
    setActiveMenu(key);
  };

  const handleMenuLeave = () => {
    if (menuCloseTimerRef.current) clearTimeout(menuCloseTimerRef.current);
    menuCloseTimerRef.current = setTimeout(() => {
      setActiveMenu(null);
    }, 180);
  };

  const isTrackOrderPage = location.pathname === "/track-order";
  const isActivePath = (path) => location.pathname === path;

  return (
    <>
      {/* H&M TOP PROMO BAR */}
      {location.pathname === "/" && (
        <div className="hm-promo-bar">
          <span>HOODIES, TEES &amp; SERUMS FROM RS. 499 • FREE SHIPPING ABOVE RS. 999</span>
        </div>
      )}

      {/* DARK BLACK H&M HEADER */}
      <header
        className={`hm-header header-${variant}`}
        onMouseLeave={handleMenuLeave}
      >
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

          {/* Left: Category Links (Home page only) */}
          {location.pathname === "/" ? (
            <nav className="hm-nav-links" aria-label="Primary categories">
              <Link
                to="/collection"
                className={isActivePath("/collection") || activeMenu === "collections" ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("collections")}
              >
                COLLECTIONS
              </Link>
              <Link
                to="/category/tshirts"
                className={isActivePath("/category/tshirts") || activeMenu === "tshirts" ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("tshirts")}
              >
                T-SHIRTS
              </Link>
              <Link
                to="/category/shirts"
                className={isActivePath("/category/shirts") || activeMenu === "shirts" ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("shirts")}
              >
                SHIRTS
              </Link>
              <Link
                to="/category/bottoms"
                className={isActivePath("/category/bottoms") || activeMenu === "bottoms" ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("bottoms")}
              >
                BOTTOMS
              </Link>
              <Link
                to="/category/serum"
                className={isActivePath("/category/serum") || activeMenu === "serum" ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("serum")}
              >
                SERUM
              </Link>
              <Link
                to="/category/accessories"
                className={isActivePath("/category/accessories") || activeMenu === "accessories" ? "active" : ""}
                onMouseEnter={() => handleMenuEnter("accessories")}
              >
                ACCESSORIES
              </Link>
            </nav>
          ) : (
            <div />
          )}

          {/* Center: Bold Red GROOMUP Logo */}
          <Link to="/" className="hm-brand-logo" aria-label="Groomup Home">
            GROOMUP
          </Link>

          {/* Right Action Icons (Search, Account, Favourites, Shopping Bag) */}
          <div className="hm-nav-actions">
            {!isTrackOrderPage && (
              <button
                type="button"
                className="hm-action-btn"
                onClick={() => setSearchOpen(true)}
                aria-label="Search products"
              >
                <FiSearch className="hm-action-icon" />
              </button>
            )}

            {isAuthenticated ? (
              <Link
                to="/profile"
                className={`hm-action-btn ${isActivePath("/profile") ? "active" : ""}`}
                aria-label="Account"
              >
                <FiUserCheck className="hm-action-icon logged-in" />
              </Link>
            ) : (
              <button
                type="button"
                className="hm-action-btn"
                onClick={() => openAuthModal("signin")}
                aria-label="Sign in"
              >
                <FiUser className="hm-action-icon" />
              </button>
            )}

            <Link
              to="/favorites"
              className={`hm-action-btn ${isActivePath("/favorites") ? "active" : ""}`}
              aria-label="Favourites"
            >
              <span className="hm-icon-badge-wrap">
                <FiHeart className="hm-action-icon" />
                {favoritesCount > 0 && (
                  <span className="hm-count-badge">{favoritesCount}</span>
                )}
              </span>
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
            </Link>
          </div>
        </div>

        {/* H&M LEFT-SIDE SLIDE-IN & SLIDE-OUT DARK MEGA MENU */}
        {!isTrackOrderPage && (
          <>
            <div
              className={`hm-mega-backdrop ${activeMenu ? "is-open" : ""}`}
              onMouseEnter={handleMenuLeave}
              onClick={() => setActiveMenu(null)}
            />
            <div
              className={`hm-mega-menu ${activeMenu ? "is-open" : ""}`}
              style={{ zIndex: 900 }}
              aria-hidden={!activeMenu}
              onMouseEnter={() => {
                if (menuCloseTimerRef.current) clearTimeout(menuCloseTimerRef.current);
              }}
            >
              <div className="hm-mega-menu-inner">
                <div className="hm-mega-links-col">
                  <ul className="hm-mega-list">
                    {MEGA_MENUS[lastMenu].primary.map((item) => (
                      <li key={item.label}>
                        <Link to={item.to} onClick={() => setActiveMenu(null)}>
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <ul className="hm-mega-list hm-mega-list-spaced">
                    {MEGA_MENUS[lastMenu].secondary.map((item) => (
                      <li key={item.label}>
                        <Link
                          to={item.to}
                          className={item.isSale ? "hm-sale-link" : ""}
                          onClick={() => setActiveMenu(null)}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <ul className="hm-mega-list hm-mega-list-utility">
                    <li>
                      <Link to="/contact" onClick={() => setActiveMenu(null)}>
                        CUSTOMER SERVICE
                      </Link>
                    </li>
                    <li>
                      <Link to="/store-locator" onClick={() => setActiveMenu(null)}>
                        FIND A STORE
                      </Link>
                    </li>
                    <li>
                      <Link to="/track-order" onClick={() => setActiveMenu(null)}>
                        TRACK ORDER
                      </Link>
                    </li>
                  </ul>
                </div>

                <div className="hm-mega-editorial-grid">
                  {getEditorialCards(lastMenu).map((card) => (
                    <Link
                      key={card.title}
                      to={card.to}
                      className="hm-mega-editorial-card"
                      onClick={() => setActiveMenu(null)}
                    >
                      <div className="hm-mega-editorial-img">
                        <img
                          src={card.img}
                          alt={card.title}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = getSearchPlaceholder();
                          }}
                        />
                      </div>
                      <span>{card.title}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </header>

      {/* FULL-WIDTH SEARCH OVERLAY */}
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

      {/* DARK MOBILE SLIDE-IN DRAWER */}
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
              <Link to="/collection" onClick={() => setMobileMenuOpen(false)}>COLLECTIONS</Link>
              <Link to="/category/tshirts" onClick={() => setMobileMenuOpen(false)}>T-SHIRTS</Link>
              <Link to="/category/shirts" onClick={() => setMobileMenuOpen(false)}>SHIRTS</Link>
              <Link to="/category/bottoms" onClick={() => setMobileMenuOpen(false)}>BOTTOMS</Link>
              <Link to="/category/serum" onClick={() => setMobileMenuOpen(false)}>SERUM</Link>
              <Link to="/category/accessories" onClick={() => setMobileMenuOpen(false)}>ACCESSORIES</Link>
              <div className="hm-mobile-divider" />
              <Link to="/favorites" onClick={() => setMobileMenuOpen(false)}>
                FAVOURITES ({favoritesCount})
              </Link>
              {isAuthenticated ? (
                <Link to="/profile" onClick={() => setMobileMenuOpen(false)}>
                  MY ACCOUNT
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
                  SIGN IN / JOIN
                </button>
              )}
              <Link to="/track-order" onClick={() => setMobileMenuOpen(false)}>TRACK ORDER</Link>
              <Link to="/store-locator" onClick={() => setMobileMenuOpen(false)}>FIND A STORE</Link>
              <Link to="/contact" onClick={() => setMobileMenuOpen(false)}>CUSTOMER SERVICE</Link>
            </nav>
          </aside>
        </div>
      )}
    </>
  );
};

export default Header;
