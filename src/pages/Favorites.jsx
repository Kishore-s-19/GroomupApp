import { Link, useNavigate } from "react-router-dom";
import { FiHeart, FiShoppingBag, FiTrash2 } from "react-icons/fi";
import { useFavorites } from "../contexts/FavoritesContext";
import { useCart } from "../contexts/CartContext";
import { getProductImage, getProductPlaceholder } from "../utils/imageUtils";
import "../assets/styles/favorites.css";

const Favorites = () => {
  const { favorites, loading, removeFavorite } = useFavorites();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const handleMoveToBag = (product) => {
    const defaultSize = Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes[0] : "M";
    const defaultColor =
      Array.isArray(product.colors) && product.colors.length > 0
        ? product.colors[0].name || product.colors[0]
        : "Default";

    addToCart(
      {
        ...product,
        images: product.images?.length ? product.images : [getProductImage(product) || getProductPlaceholder()],
      },
      defaultColor,
      defaultSize,
      1
    );
    navigate("/cart");
  };

  return (
    <main className="hm-favorites-page">
      <div className="hm-favorites-header">
        <div className="hm-favorites-breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span className="active">Favorites</span>
        </div>
        <div className="hm-favorites-title-row">
          <h1>FAVOURITES</h1>
          <span className="hm-favorites-count">
            {loading ? "..." : `${favorites.length} ${favorites.length === 1 ? "item" : "items"}`}
          </span>
        </div>
      </div>

      {favorites.length === 0 ? (
        <section className="hm-favorites-empty">
          <div className="hm-favorites-empty-icon">
            <FiHeart />
          </div>
          <h2>SAVE YOUR FAVOURITE ITEMS</h2>
          <p>
            Want to save the items that you love? Just click on the heart symbol beside the item and it will show up here.
          </p>
          <Link to="/" className="hm-btn-primary">
            EXPLORE COLLECTIONS
          </Link>
        </section>
      ) : (
        <section className="hm-favorites-grid">
          {favorites.map((product) => {
            const img = getProductImage(product) || getProductPlaceholder();
            const price = Number(product.price || 0);
            const originalPrice = product.originalPrice ? Number(product.originalPrice) : null;
            const outOfStock = typeof product.stockQuantity === "number" && product.stockQuantity <= 0;

            return (
              <article className="hm-fav-card" key={product.id}>
                <div
                  className="hm-fav-media"
                  onClick={() => navigate(`/product/${product.id}`)}
                >
                  <img
                    src={img}
                    alt={product.name}
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = getProductPlaceholder();
                    }}
                  />
                  {outOfStock && <span className="hm-fav-badge">OUT OF STOCK</span>}
                  <button
                    type="button"
                    className="hm-fav-remove-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFavorite(product.id);
                    }}
                    aria-label={`Remove ${product.name} from favorites`}
                    title="Remove from favorites"
                  >
                    <FiTrash2 />
                  </button>
                </div>

                <div className="hm-fav-body">
                  <div className="hm-fav-brand">{product.brand || "GROOMUP"}</div>
                  <h2
                    className="hm-fav-title"
                    onClick={() => navigate(`/product/${product.id}`)}
                  >
                    {product.name}
                  </h2>
                  <div className="hm-fav-price-row">
                    <span className="hm-fav-price">
                      Rs. {price.toLocaleString("en-IN")}.00
                    </span>
                    {originalPrice && originalPrice > price && (
                      <span className="hm-fav-original">
                        Rs. {originalPrice.toLocaleString("en-IN")}.00
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="hm-fav-bag-btn"
                    disabled={outOfStock}
                    onClick={() => handleMoveToBag(product)}
                  >
                    <FiShoppingBag />
                    <span>{outOfStock ? "OUT OF STOCK" : "ADD TO BAG"}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
};

export default Favorites;
