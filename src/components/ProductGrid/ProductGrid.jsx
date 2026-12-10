import { useState, useEffect, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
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

const SORT_OPTIONS = [
  { key: "featured", label: "Recommended" },
  { key: "newest", label: "Newest" },
  { key: "price_asc", label: "Lowest price" },
  { key: "price_desc", label: "Highest price" },
];

const ProductGrid = ({ selectedCategory, onCategoryChange }) => {
  const [category, setCategory] = useState(selectedCategory ?? "all");
  const [sortBy, setSortBy] = useState("featured");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedColors, setSelectedColors] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [maxPriceLimit, setMaxPriceLimit] = useState(5000);
  const [priceMax, setPriceMax] = useState(5000);

  // H&M View & Filter Drawer States
  const [imageOnlyMode, setImageOnlyMode] = useState(false);
  const [gridSize, setGridSize] = useState("small"); // "large" | "small"
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [expandedSection, setExpandedSection] = useState("price");

  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [poppedId, setPoppedId] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isHomePage = location.pathname === "/";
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
        const list = Array.isArray(data) ? data : [];
        setAllProducts(list);
        const highest = list.reduce((acc, p) => Math.max(acc, Number(p?.price || 0)), 0);
        const roundedMax = highest > 0 ? Math.ceil(highest / 100) * 100 : 5000;
        setMaxPriceLimit(roundedMax);
        setPriceMax(roundedMax);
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

  // Derive available colours and sizes from actual product data
  const { availableColors, availableSizes } = useMemo(() => {
    const colorMap = new Map();
    const sizeSet = new Set();

    allProducts.forEach((p) => {
      if (Array.isArray(p?.colors)) {
        p.colors.forEach((c) => {
          const name = typeof c === "string" ? c : c?.name || c?.value;
          const hex = typeof c === "object" ? c?.hex || c?.value : null;
          if (name && name !== "default") {
            const key = String(name).trim();
            if (!colorMap.has(key.toLowerCase())) {
              colorMap.set(key.toLowerCase(), { name: key, hex: hex || "#222222" });
            }
          }
        });
      }
      if (Array.isArray(p?.sizes)) {
        p.sizes.forEach((s) => {
          const val = typeof s === "string" ? s : s?.name || s?.size;
          if (val) sizeSet.add(String(val).trim().toUpperCase());
        });
      }
    });

    return {
      availableColors: Array.from(colorMap.values()),
      availableSizes: Array.from(sizeSet),
    };
  }, [allProducts]);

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

    if (priceMax < maxPriceLimit) {
      filtered = filtered.filter((p) => Number(p?.price || 0) <= priceMax);
    }

    if (selectedColors.length > 0) {
      filtered = filtered.filter((p) => {
        if (!Array.isArray(p?.colors)) return false;
        return p.colors.some((c) => {
          const name = typeof c === "string" ? c : c?.name || c?.value;
          return name && selectedColors.includes(String(name).trim().toLowerCase());
        });
      });
    }

    if (selectedSizes.length > 0) {
      filtered = filtered.filter((p) => {
        if (!Array.isArray(p?.sizes)) return false;
        return p.sizes.some((s) => {
          const val = typeof s === "string" ? s : s?.name || s?.size;
          return val && selectedSizes.includes(String(val).trim().toUpperCase());
        });
      });
    }

    if (inStockOnly) {
      filtered = filtered.filter((p) => Number(p.stockQuantity ?? 1) > 0);
    }

    const sorted = [...filtered];
    if (sortBy === "newest") {
      sorted.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    } else if (sortBy === "price_asc") {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (sortBy === "price_desc") {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    }

    return sorted;
  }, [allProducts, category, priceMax, maxPriceLimit, selectedColors, selectedSizes, inStockOnly, sortBy]);

  useEffect(() => {
    if (!loading && allProducts.length > 0 && hasScrollPosition()) {
      restoreScrollPosition();
    }
  }, [allProducts, loading]);

  useEffect(() => {
    if (filterDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [filterDrawerOpen]);

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    if (typeof onCategoryChange === "function") {
      onCategoryChange(nextCategory);
    }
  };

  const toggleColor = (colorName) => {
    const key = colorName.toLowerCase();
    setSelectedColors((prev) =>
      prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key]
    );
  };

  const toggleSize = (sizeVal) => {
    const key = sizeVal.toUpperCase();
    setSelectedSizes((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    (priceMax < maxPriceLimit ? 1 : 0) +
    selectedColors.length +
    selectedSizes.length +
    (inStockOnly ? 1 : 0) +
    (sortBy !== "featured" ? 1 : 0);

  const resetAllFilters = () => {
    handleCategoryChange("all");
    setPriceMax(maxPriceLimit);
    setSelectedColors([]);
    setSelectedSizes([]);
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
      {/* H&M Category Tabs (Home page only) */}
      {isHomePage && (
        <div className="hm-plp-tabs">
          {Object.keys(CATEGORY_LABELS).map((key) => (
            <button
              key={key}
              type="button"
              className={`hm-plp-tab ${category === key ? "active" : ""}`}
              onClick={() => handleCategoryChange(key)}
              disabled={loading && allProducts.length === 0}
            >
              {key === "all" ? "VIEW ALL" : CATEGORY_LABELS[key].toUpperCase()}
            </button>
          ))}
        </div>
      )}

      {/* H&M Top Control Bar: Product Count | Grid Toggle | Size Toggle | Filter */}
      <div className="hm-plp-topbar">
        <span className="hm-plp-count">
          {loading ? "Loading..." : `${products.length} Products`}
        </span>

        <div className="hm-plp-actions">
          <button
            type="button"
            className={`hm-icon-btn ${gridSize === "large" ? "active" : ""}`}
            onClick={() => setGridSize((s) => (s === "large" ? "small" : "large"))}
            title={gridSize === "large" ? "Switch to smaller grid" : "Switch to larger grid"}
            aria-label="Toggle grid size"
          >
            {gridSize === "large" ? "L" : "S"}
          </button>

          <button
            type="button"
            className={`hm-icon-btn ${imageOnlyMode ? "active" : ""}`}
            onClick={() => setImageOnlyMode((v) => !v)}
            title={imageOnlyMode ? "Show product details" : "Show images only"}
            aria-label="Toggle image-only grid"
          >
            {imageOnlyMode ? (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2" y="2" width="5.5" height="14" />
                <rect x="10.5" y="2" width="5.5" height="14" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="2" y="2" width="5.5" height="5.5" />
                <rect x="10.5" y="2" width="5.5" height="5.5" />
                <rect x="2" y="10.5" width="5.5" height="5.5" />
                <rect x="10.5" y="10.5" width="5.5" height="5.5" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className={`hm-icon-btn hm-filter-open-btn ${activeFilterCount > 0 ? "active" : ""}`}
            onClick={() => setFilterDrawerOpen(true)}
            aria-label="Open filters"
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="2" y1="5" x2="16" y2="5" />
              <circle cx="6" cy="5" r="1.5" fill="currentColor" />
              <line x1="2" y1="13" x2="16" y2="13" />
              <circle cx="12" cy="13" r="1.5" fill="currentColor" />
            </svg>
            {activeFilterCount > 0 && (
              <span className="hm-filter-badge">{activeFilterCount}</span>
            )}
          </button>
        </div>
      </div>

      {/* Selected Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="hm-active-chips">
          {category !== "all" && (
            <button type="button" className="hm-chip" onClick={() => handleCategoryChange("all")}>
              {CATEGORY_LABELS[category]} ×
            </button>
          )}
          {priceMax < maxPriceLimit && (
            <button type="button" className="hm-chip" onClick={() => setPriceMax(maxPriceLimit)}>
              Up to Rs. {priceMax} ×
            </button>
          )}
          {selectedColors.map((c) => (
            <button key={c} type="button" className="hm-chip" onClick={() => toggleColor(c)}>
              {c} ×
            </button>
          ))}
          {selectedSizes.map((s) => (
            <button key={s} type="button" className="hm-chip" onClick={() => toggleSize(s)}>
              Size: {s} ×
            </button>
          ))}
          {inStockOnly && (
            <button type="button" className="hm-chip" onClick={() => setInStockOnly(false)}>
              In Stock ×
            </button>
          )}
          {sortBy !== "featured" && (
            <button type="button" className="hm-chip" onClick={() => setSortBy("featured")}>
              {SORT_OPTIONS.find((o) => o.key === sortBy)?.label} ×
            </button>
          )}
          <button type="button" className="hm-chip-clear" onClick={resetAllFilters}>
            Clear all
          </button>
        </div>
      )}

      {showLoadingTransition ? (
        <div className="product-grid-loading">
          <div className="loading-logo">GROOMUP</div>
        </div>
      ) : (
        <div
          className={`product-grid ${imageOnlyMode ? "image-only-mode" : ""} ${
            gridSize === "small" ? "grid-small" : "grid-large"
          }`}
        >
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
                    {!imageOnlyMode && product.stockQuantity <= 0 && (
                      <div className="out-of-stock-badge">OUT OF STOCK</div>
                    )}

                    {!imageOnlyMode && (
                      <button
                        type="button"
                        className={`card-favorite-btn ${favorited ? "active" : ""} ${isPopping ? "pop" : ""}`}
                        onClick={(e) => handleHeartClick(e, product)}
                        aria-label={favorited ? "Remove from favorites" : "Save to favorites"}
                      >
                        {favorited ? <FaHeart /> : <FaRegHeart />}
                      </button>
                    )}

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

                  {!imageOnlyMode && (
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
                  )}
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

      {/* H&M-Style Filter Drawer */}
      {filterDrawerOpen && (
        <div
          className="hm-drawer-overlay"
          onClick={() => setFilterDrawerOpen(false)}
        >
          <aside
            className="hm-filter-drawer"
            onClick={(e) => e.stopPropagation()}
            aria-label="Filter and Sort"
          >
            <div className="hm-drawer-header">
              <h2>FILTER</h2>
              <button
                type="button"
                className="hm-drawer-close"
                onClick={() => setFilterDrawerOpen(false)}
                aria-label="Close filter panel"
              >
                ×
              </button>
            </div>

            <div className="hm-drawer-body">
              {/* Price Range */}
              <div className="hm-accordion-item">
                <button
                  type="button"
                  className="hm-accordion-trigger"
                  onClick={() =>
                    setExpandedSection((s) => (s === "price" ? null : "price"))
                  }
                >
                  <span>PRICE RANGE</span>
                  <span>{expandedSection === "price" ? "−" : "+"}</span>
                </button>
                {expandedSection === "price" && (
                  <div className="hm-accordion-content">
                    <div className="hm-price-labels">
                      <span>0.00 Rs</span>
                      <span>{priceMax.toFixed(2)} Rs</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={maxPriceLimit}
                      step={50}
                      value={priceMax}
                      onChange={(e) => setPriceMax(Number(e.target.value))}
                      className="hm-price-slider"
                    />
                  </div>
                )}
              </div>

              {/* Sort By */}
              <div className="hm-accordion-item">
                <button
                  type="button"
                  className="hm-accordion-trigger"
                  onClick={() =>
                    setExpandedSection((s) => (s === "sort" ? null : "sort"))
                  }
                >
                  <span>SORT BY</span>
                  <span>{expandedSection === "sort" ? "−" : "→"}</span>
                </button>
                {expandedSection === "sort" && (
                  <div className="hm-accordion-content hm-option-list">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        className={`hm-option-btn ${sortBy === opt.key ? "selected" : ""}`}
                        onClick={() => setSortBy(opt.key)}
                      >
                        <span>{opt.label}</span>
                        {sortBy === opt.key && <span>✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Type */}
              <div className="hm-accordion-item">
                <button
                  type="button"
                  className="hm-accordion-trigger"
                  onClick={() =>
                    setExpandedSection((s) => (s === "type" ? null : "type"))
                  }
                >
                  <span>PRODUCT TYPE</span>
                  <span>{expandedSection === "type" ? "−" : "→"}</span>
                </button>
                {expandedSection === "type" && (
                  <div className="hm-accordion-content hm-option-list">
                    {Object.keys(CATEGORY_LABELS).map((key) => (
                      <button
                        key={key}
                        type="button"
                        className={`hm-option-btn ${category === key ? "selected" : ""}`}
                        onClick={() => handleCategoryChange(key)}
                      >
                        <span>{CATEGORY_LABELS[key]}</span>
                        {category === key && <span>✓</span>}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Colour (only if supported by product data) */}
              {availableColors.length > 0 && (
                <div className="hm-accordion-item">
                  <button
                    type="button"
                    className="hm-accordion-trigger"
                    onClick={() =>
                      setExpandedSection((s) => (s === "colour" ? null : "colour"))
                    }
                  >
                    <span>COLOUR</span>
                    <span>{expandedSection === "colour" ? "−" : "→"}</span>
                  </button>
                  {expandedSection === "colour" && (
                    <div className="hm-accordion-content hm-color-grid">
                      {availableColors.map((c) => {
                        const isSelected = selectedColors.includes(c.name.toLowerCase());
                        return (
                          <button
                            key={c.name}
                            type="button"
                            className={`hm-color-chip ${isSelected ? "selected" : ""}`}
                            onClick={() => toggleColor(c.name)}
                          >
                            <span
                              className="hm-color-swatch"
                              style={{ backgroundColor: c.hex }}
                            />
                            <span>{c.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Size (only if supported by product data) */}
              {availableSizes.length > 0 && (
                <div className="hm-accordion-item">
                  <button
                    type="button"
                    className="hm-accordion-trigger"
                    onClick={() =>
                      setExpandedSection((s) => (s === "size" ? null : "size"))
                    }
                  >
                    <span>SIZE</span>
                    <span>{expandedSection === "size" ? "−" : "→"}</span>
                  </button>
                  {expandedSection === "size" && (
                    <div className="hm-accordion-content hm-size-grid">
                      {availableSizes.map((s) => {
                        const isSelected = selectedSizes.includes(s);
                        return (
                          <button
                            key={s}
                            type="button"
                            className={`hm-size-chip ${isSelected ? "selected" : ""}`}
                            onClick={() => toggleSize(s)}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Availability */}
              <div className="hm-accordion-item">
                <label className="hm-stock-row">
                  <span>IN STOCK ONLY</span>
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                  />
                </label>
              </div>
            </div>

            <div className="hm-drawer-footer">
              <button
                type="button"
                className="hm-drawer-clear"
                onClick={resetAllFilters}
                disabled={activeFilterCount === 0}
              >
                CLEAR
              </button>
              <button
                type="button"
                className="hm-drawer-apply"
                onClick={() => setFilterDrawerOpen(false)}
              >
                VIEW [{products.length}]
              </button>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
};

export default ProductGrid;
