import { Link } from "react-router-dom";
import { useLuxe } from "../hooks/useLuxe";
import { assetUrl, formatINR } from "../utils/format";

export default function ProductCard({ product }) {
  const { isWishlisted, toggleWishlist, showToast } = useLuxe();
  const wishlisted = isWishlisted(product.id);
  const discountPct =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;

  async function handleWishClick(e) {
    e.preventDefault();
    e.stopPropagation();
    try {
      await toggleWishlist(product.id);
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <article className="product-card" data-product-id={product.id}>
      <div className="product-thumb">
        <Link to={`/product/${encodeURIComponent(product.id)}`}>
          <img src={assetUrl(product.image)} alt={product.name} />
        </Link>
        {discountPct > 0 ? (
          <span className="card-tag">{discountPct}% OFF</span>
        ) : product.isNew ? (
          <span className="card-tag">NEW</span>
        ) : null}
        <button
          type="button"
          className={`wish-btn ${wishlisted ? "active" : ""}`}
          data-wish-id={product.id}
          aria-label={`Save ${product.name} to wishlist`}
          onClick={handleWishClick}
        >
          <svg viewBox="0 0 24 24">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </div>

      <Link className="card-body" to={`/product/${encodeURIComponent(product.id)}`}>
        <span className="card-meta">{product.category}</span>
        <span className="card-title">{product.name}</span>
        <div className="card-price">
          <span>{formatINR(product.price)}</span>
          {product.oldPrice && <s>{formatINR(product.oldPrice)}</s>}
        </div>
      </Link>
    </article>
  );
}
