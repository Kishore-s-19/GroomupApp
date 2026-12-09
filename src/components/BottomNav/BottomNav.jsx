import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { FiHome, FiSearch, FiHeart, FiUser, FiUserCheck, FiShoppingBag, FiX } from "react-icons/fi";
import "./BottomNav.css";
import { useCart } from "../../contexts/CartContext";
import { useAuth } from "../../contexts/AuthContext";
import { useFavorites } from "../../contexts/FavoritesContext";
import { productService } from "../../services/api";
import { getProductImage, getSearchPlaceholder } from "../../utils/imageUtils";

const BottomNav = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { cart } = useCart();
  const { isAuthenticated, openAuthModal } = useAuth();
  const { favoritesCount } = useFavorites();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef(null);
  const searchRequestIdRef = useRef(0);
  const searchDebounceRef = useRef(null);

  const isActive = (path) => location.pathname === path;

  useEffect(() => {
    if (searchOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [searchOpen]);

  const performSearch = async (q) => {
    const requestId = ++searchRequestIdRef.current;
    if (!q.trim()) {
      setResults([]);
      return;
    }
    setIsLoading(true);
    try {
      const r = await productService.searchProducts(q);
      if (requestId !== searchRequestIdRef.current) return;
      setResults(r.slice(0, 8));
    } catch {
      setResults([]);
    } finally {
      if (requestId === searchRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  };

  const onQueryChange = (e) => {
    const q = e.target.value;
    setQuery(q);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      performSearch(q);
    }, 180);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery("");
    setResults([]);
    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    closeSearch();
  };

  return (
    <>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        <Link to="/" className={`bn-item ${isActive("/") ? "active" : ""}`} aria-label="Home">
          <FiHome />
        </Link>

        <button className="bn-item bn-button" onClick={() => setSearchOpen(true)} aria-label="Search">
          <FiSearch />
        </button>

        <Link to="/favorites" className={`bn-item ${isActive("/favorites") ? "active" : ""}`} aria-label="Favorites">
          <div className="bn-cart">
            <FiHeart />
            {favoritesCount > 0 && <span className="bn-badge">{favoritesCount}</span>}
          </div>
        </Link>

        {isAuthenticated ? (
          <Link to="/profile" className={`bn-item ${isActive("/profile") ? "active" : ""}`} aria-label="Profile">
            <FiUserCheck />
          </Link>
        ) : (
          <button
            type="button"
            className="bn-item bn-button"
            onClick={() => openAuthModal("signin")}
            aria-label="Sign in"
          >
            <FiUser />
          </button>
        )}

        <Link to="/cart" className={`bn-item ${isActive("/cart") ? "active" : ""}`} aria-label="Bag">
          <div className="bn-cart">
            <FiShoppingBag />
            {cart.length > 0 && <span className="bn-badge">{cart.length}</span>}
          </div>
        </Link>
      </nav>

      {searchOpen && (
        <div className="mobile-search-overlay" onClick={closeSearch}>
          <div className="mobile-search-sheet" onClick={(e) => e.stopPropagation()}>
            <form className="mobile-search-bar" onSubmit={onSubmit}>
              <FiSearch className="ms-icon" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search products..."
                value={query}
                onChange={onQueryChange}
              />
              <button type="button" className="ms-close" onClick={closeSearch} aria-label="Close">
                <FiX />
              </button>
            </form>

            <div className="mobile-search-results">
              {isLoading ? (
                <p className="ms-status">Searching...</p>
              ) : results.length > 0 ? (
                results.map((item) => (
                  <div
                    key={item.id}
                    className="ms-result-row"
                    onClick={() => {
                      navigate(`/product/${item.id}`);
                      closeSearch();
                    }}
                  >
                    <img
                      src={getProductImage(item) || getSearchPlaceholder()}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = getSearchPlaceholder();
                      }}
                    />
                    <div>
                      <div className="ms-result-name">{item.name}</div>
                      {item.price && (
                        <div className="ms-result-price">
                          Rs. {Number(item.price).toLocaleString("en-IN")}.00
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : query.trim() ? (
                <p className="ms-status">No products found.</p>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BottomNav;
