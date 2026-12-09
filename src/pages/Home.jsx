import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { FaHeart, FaRegHeart } from "react-icons/fa";

import HeroSlider from "../components/HeroSlider/HeroSlider";
import ProductGrid from "../components/ProductGrid/ProductGrid";
import NewsletterPopup from "../components/NewsletterPopup/NewsletterPopup";
import { productService } from "../services/api";
import { useFavorites } from "../contexts/FavoritesContext";
import { getProductPlaceholder } from "../utils/imageUtils";
import { hasScrollPosition, saveScrollPosition } from "../utils/scrollRestore";

import "../assets/styles/homepage.css";
import "../assets/styles/product-grid.css";

const Home = () => {
  const { category: categoryParam } = useParams();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [showPopup, setShowPopup] = useState(false);
  const [subscriberEmail, setSubscriberEmail] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(categoryParam ?? "all");
  const [categoryChangeSource, setCategoryChangeSource] = useState(null);
  const [isRestoring, setIsRestoring] = useState(hasScrollPosition());
  const [allProducts, setAllProducts] = useState([]);
  const [loadingShowcase, setLoadingShowcase] = useState(false);
  const [poppedId, setPoppedId] = useState(null);

  const isCategoryView = Boolean(categoryParam);

  useEffect(() => {
    setSelectedCategory(categoryParam ?? "all");
  }, [categoryParam]);

  useEffect(() => {
    if (isCategoryView) return;
    let active = true;
    const loadShowcase = async () => {
      setLoadingShowcase(true);
      try {
        const data = await productService.getAllProducts();
        if (active && Array.isArray(data)) {
          setAllProducts(data);
        }
      } catch {
        // Keep empty gracefully
      } finally {
        if (active) setLoadingShowcase(false);
      }
    };
    loadShowcase();
    return () => {
      active = false;
    };
  }, [isCategoryView]);

  useEffect(() => {
    if (isRestoring) {
      const interval = setInterval(() => {
        if (!hasScrollPosition()) {
          setIsRestoring(false);
          clearInterval(interval);
        }
      }, 50);
      return () => clearInterval(interval);
    }
  }, [isRestoring]);

  const { newArrivals, trendingNow } = useMemo(() => {
    if (!Array.isArray(allProducts) || allProducts.length === 0) {
      return { newArrivals: [], trendingNow: [] };
    }
    const arrivals = allProducts.slice(0, 4);
    const arrivalIds = new Set(arrivals.map((p) => p.id));
    const remaining = allProducts.filter((p) => !arrivalIds.has(p.id));
    const trending = (remaining.length >= 4 ? remaining : allProducts).slice(0, 4);
    return { newArrivals: arrivals, trendingNow: trending };
  }, [allProducts]);

  const handleCategoryChange = (nextCategory, source = "filters") => {
    setCategoryChangeSource(source);
    if (nextCategory && nextCategory !== "all" && !isCategoryView) {
      navigate(`/category/${nextCategory}`);
      return;
    }
    setSelectedCategory(nextCategory || "all");
  };

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    if (email) {
      setSubscriberEmail(email);
      setShowPopup(true);
      e.target.reset();
    }
  };

  const handleHeartClick = (e, product) => {
    e.stopPropagation();
    setPoppedId(product.id);
    setTimeout(() => setPoppedId(null), 320);
    toggleFavorite(product);
  };

  const renderShowcaseRow = (items) => (
    <div className="product-grid hm-showcase-grid">
      {items.map((product, index) => {
        const primaryImg = product.images?.[0] || getProductPlaceholder();
        const secondaryImg = product.images?.[1] || null;
        const favorited = isFavorite(product.id);
        const isPopping = poppedId === product.id;

        return (
          <article
            className="product-card"
            key={product.id ?? `showcase-${index}`}
            onClick={() => {
              saveScrollPosition();
              navigate(`/product/${product.id}`);
            }}
          >
            <div className={`product-image ${secondaryImg ? "has-secondary" : ""}`}>
              <button
                type="button"
                className={`card-favorite-btn ${favorited ? "active" : ""} ${isPopping ? "pop" : ""}`}
                onClick={(e) => handleHeartClick(e, product)}
                aria-label={favorited ? "Remove from favorites" : "Save to favorites"}
              >
                {favorited ? <FaHeart /> : <FaRegHeart />}
              </button>

              <img
                className="img-primary"
                src={primaryImg}
                alt={product.name}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = getProductPlaceholder();
                }}
              />

              {secondaryImg && (
                <img
                  className="img-secondary"
                  src={secondaryImg}
                  alt={`${product.name} alternate view`}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              )}
            </div>

            <div className="product-info">
              <h3 className="product-title">{product.name}</h3>
              <div className="product-price">
                <span className="current-price">
                  Rs. {Number(product.price || 0).toLocaleString("en-IN")}.00
                </span>
                {product.originalPrice && (
                  <span className="original-price">
                    Rs. {Number(product.originalPrice).toLocaleString("en-IN")}.00
                  </span>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );

  return (
    <main className={`home-page ${isRestoring ? "restoring-scroll" : ""}`}>
      {!isCategoryView ? (
        <>
          <HeroSlider onCategoryChange={(c) => handleCategoryChange(c, "hero")} />

          {/* NEW ARRIVALS (CURATED 4 ITEMS) */}
          <section className="hm-home-section">
            <div className="hm-home-section-head">
              <div>
                <span className="hm-section-kicker">JUST LANDED</span>
                <h2>NEW ARRIVALS</h2>
              </div>
              <Link to="/category/tshirts" className="hm-section-link">
                VIEW ALL →
              </Link>
            </div>
            {loadingShowcase ? (
              <div className="hm-showcase-loading">
                <span className="loading-logo">GROOMUP</span>
              </div>
            ) : (
              renderShowcaseRow(newArrivals)
            )}
          </section>

          {/* EDITORIAL CAMPAIGN BANNER */}
          <section className="hm-campaign-banner">
            <div className="hm-campaign-content">
              <span className="hm-campaign-kicker">SEASONAL EDIT</span>
              <h2>THE MINIMALIST ESSENTIALS</h2>
              <p>
                Sharp silhouettes, breathable cottons, and daily grooming staples built for effortless style.
              </p>
              <div className="hm-campaign-actions">
                <Link to="/category/shirts" className="hm-campaign-btn">
                  SHOP SHIRTS
                </Link>
                <Link to="/category/serum" className="hm-campaign-btn outline">
                  SHOP SERUMS
                </Link>
              </div>
            </div>
          </section>

          {/* TRENDING NOW (CURATED 4 ITEMS) */}
          <section className="hm-home-section">
            <div className="hm-home-section-head">
              <div>
                <span className="hm-section-kicker">MOST LOVED</span>
                <h2>TRENDING NOW</h2>
              </div>
              <Link to="/category/bottoms" className="hm-section-link">
                EXPLORE MORE →
              </Link>
            </div>
            {!loadingShowcase && renderShowcaseRow(trendingNow)}
          </section>
        </>
      ) : (
        <ProductGrid
          selectedCategory={selectedCategory}
          onCategoryChange={(c) => handleCategoryChange(c, "filters")}
          categoryChangeSource={categoryChangeSource}
        />
      )}

      {/* Minimalist H&M Service Highlights */}
      <section className="services">
        <div className="services-container">
          <div className="service-item">
            <i className="fas fa-shipping-fast" aria-hidden="true"></i>
            <h3>FREE SHIPPING</h3>
            <p>ON ORDERS ABOVE RS. 999</p>
          </div>

          <div className="service-item">
            <i className="fas fa-clock" aria-hidden="true"></i>
            <h3>2-HOUR DISPATCH</h3>
            <p>EXPRESS FULFILLMENT</p>
          </div>

          <div className="service-item">
            <i className="fas fa-users" aria-hidden="true"></i>
            <h3>TRUSTED BY 2M+</h3>
            <p>CUSTOMERS ACROSS INDIA</p>
          </div>
        </div>
      </section>

      {/* H&M Membership & Newsletter Band */}
      <section className="newsletter" id="newsletter">
        <span className="hm-newsletter-kicker">GROOMUP MEMBERSHIP</span>
        <h2>Become a member &amp; get 10% off</h2>
        <p>
          Sign up for exclusive drops, member-only pricing, and early access to seasonal edits.
        </p>

        <form className="newsletter-form" onSubmit={handleNewsletterSubmit}>
          <input
            type="email"
            name="email"
            placeholder="Enter your email address"
            required
            aria-label="Email address for newsletter"
          />
          <button type="submit">JOIN NOW</button>
        </form>
      </section>

      {showPopup && (
        <NewsletterPopup email={subscriberEmail} onClose={() => setShowPopup(false)} />
      )}
    </main>
  );
};

export default Home;
