import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { FaHeart, FaRegHeart } from "react-icons/fa";
import { productService } from "../../services/api";
import { useFavorites } from "../../contexts/FavoritesContext";
import { getProductPlaceholder } from "../../utils/imageUtils";
import { saveScrollPosition, restoreScrollPosition, hasScrollPosition } from "../../utils/scrollRestore";
import "../../assets/styles/homepage.css";
import "../../assets/styles/product-grid.css";

const CATEGORY_LABELS = {
  all: "All Products",
  tshirts: "T-Shirts",
  shirts: "Shirts",
  bottoms: "Bottoms",
  serum: "Serum",
  accessories: "Accessories",
};

const PRICE_RANGES = [
  { key: "all", label: "All Prices" },
  { key: "under999", label: "Under Rs. 999" },
  { key: "1000to1999", label: "Rs. 1,000 – Rs. 1,999" },
  { key: "2000plus", label: "Rs. 2,000+" },
];

const SORT_OPTIONS = [
  { key: "featured", label: "Sort: Featured" },
  { key: "price_asc", label: "Price: Low to High" },
  { key: "price_desc", label: "Price: High to Low" },
  { key: "name_asc", label: "Name: A–Z" },
];

const ProductGrid = ({ selectedCategory, onCategoryChange }) => {
  const [category, setCategory] = useState(selectedCategory ?? "all");
  const [priceRange, setPriceRange] = useState("all");
  const [sortBy, setSortBy] = useState("featured");
  const [inStockOnly, setInStockOnly] = useState(false);

  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [poppedId, setPoppedId] = useState(null);
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useFavorites();

  const showLoadingTransition = loading && allProducts.length === 0;

  useEffect(() => {
    if (!selectedCategory) return;
    if (selectedCategory === category) return;
    setCategory(selectedCategory);
  }, [selectedCategory, category]);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const data = await productService.getAllProducts();
        setAllProducts(Array.isArray(data) ? data : []);
        setError(null);
      } catch (err) {
        console.error("Error fetching products:", err);
        setError("Failed to load products. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  const products = useMemo(() => {
    const normalize = (s) =>
      String(s ?? "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

    const detectCategory = (raw) => {
      const pc = normalize(raw);
      if (!pc) return null;
      if (pc.includes("tshirt") || pc.includes("tee")) return "tshirts";
      if (pc.includes("shirt")) return "shirts";
      if (
        pc.includes("bottom") ||
        pc.includes("pant") ||
        pc.includes("trouser") ||
        pc.includes("jean")
      ) {
        return "bottoms";
      }
      if (pc.includes("serum")) return "serum";
      if (pc.includes("accessor")) return "accessories";
      return pc;
    };

    let filtered = allProducts;

    if (category !== "all") {
      filtered = filtered.filter((p) => detectCategory(p?.category) === category);
    }

    if (priceRange === "under999") {
      filtered = filtered.filter((p) => Number(p.price || 0) < 1000);
    } else if (priceRange === "1000to1999") {
      filtered = filtered.filter((p) => {
        const pr = Number(p.price || 0);
        return pr >= 1000 && pr <= 1999;
      });
    } else if (priceRange === "2000plus") {
      filtered = filtered.filter((p) => Number(p.price || 0) >= 2000);
    }

    if (inStockOnly) {
      filtered = filtered.filter((p) => Number(p.stockQuantity ?? 1) > 0);
    }

    const sorted = [...filtered];
    if (sortBy === "price_asc") {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (sortBy === "name_asc") {
      sorted.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    }

    return sorted;
  }, [allProducts, category, priceRange, inStockOnly, sortBy]);

  useEffect(() => {
    if (!loading && allProducts.length > 0 && hasScrollPosition()) {
      restoreScrollPosition();
    }
  }, [allProducts, loading]);

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    if (typeof onCategoryChange === "function") {
      onCategoryChange(nextCategory);
    }
  };

  const hasActiveFilters =
    category !== "all" || priceRange !== "all" || inStockOnly || sortBy !== "featured";

  const resetAllFilters = () => {
    handleCategoryChange("all");
    setPriceRange("all");
    setSortBy("featured");
    setInStockOnly(false);
  };

  const goToProductDetail = (product) => {
    const idNum = Number(product?.id);
    const dbId = Number.isFinite(idNum) ? idNum : null;
    if (dbId) {
      saveScrollPosition();
      navigate(`/product/${dbId}`);
    }
  };

  const handleHeartClick = (e, product) => {
    e.stopPropagation();
    setPoppedId(product.id);
    setTimeout(() => setPoppedId(null), 320);
    toggleFavorite(product);
  };

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  return (
    <section className="product-grid-wrapper" id="product-grid">
      <div className="section-header">
        <div className="breadcrumb">
          <span>Home</span> / <span>Collection</span> /{" "}
          <span className="active">{CATEGORY_LABELS[category]}</span>
        </div>

        <div className="section-title-right">
          <span className="section-title-text">
            {CATEGORY_LABELS[category]}
          </span>
          <span className="product-count">
            {loading ? "..." : `${products.length} items`}
          </span>
        </div>
      </div>

      {/* Category Filter Tabs + Rich Controls */}
      <div className="hm-filter-toolbar">
        <div className="product-filters">
          {Object.keys(CATEGORY_LABELS).map((key) => (
            <button
              key={key}
              className={`product-filter-btn ${category === key ? "active" : ""}`}
              onClick={() => handleCategoryChange(key)}
              disabled={loading && allProducts.length === 0}
            >
              {key === "all" ? "All" : CATEGORY_LABELS[key]}
            </button>
          ))}
        </div>

        <div className="hm-filter-controls">
          <select
            className="hm-filter-select"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
            aria-label="Filter by price"
          >
            {PRICE_RANGES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>

          <select
            className="hm-filter-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort products"
          >
            {SORT_OPTIONS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`hm-stock-toggle ${inStockOnly ? "active" : ""}`}
            onClick={() => setInStockOnly((v) => !v)}
          >
            In Stock Only
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              className="hm-reset-filters-btn"
              onClick={resetAllFilters}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {showLoadingTransition ? (
        <div className="product-grid-loading">
          <div className="loading-logo">GROOMUP</div>
        </div>
      ) : (
        <div className="product-grid">
          {products.length > 0 ? (
            products.map((product, index) => {
              const primaryImg = product.images?.[0] || getProductPlaceholder();
              const secondaryImg = product.images?.[1] || null;
              const favorited = isFavorite(product.id);
              const isPopping = poppedId === product.id;

              return (
                <article
                  className={`product-card ${product.stockQuantity <= 0 ? "out-of-stock" : ""}`}
                  key={product.id ?? `${product.name ?? "product"}-${index}`}
                  onClick={() => goToProductDetail(product)}
                >
                  <div className={`product-image ${secondaryImg ? "has-secondary" : ""}`}>
                    {product.stockQuantity <= 0 && (
                      <div className="out-of-stock-badge">OUT OF STOCK</div>
                    )}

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

                    {Array.isArray(product.colors) && product.colors.length > 0 && (
                      <div className="product-swatches">
                        {product.colors.slice(0, 4).map((c, idx) => (
                          <span
                            key={idx}
                            className="swatch-dot"
                            title={c.name || c}
                            style={{
                              backgroundColor:
                                c.hex || (c.value && c.value !== "default" ? c.value : "#222222"),
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <div className="no-products">
              No products match your selected filters.
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default ProductGrid;
