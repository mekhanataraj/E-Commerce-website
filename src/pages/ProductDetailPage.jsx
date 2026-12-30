import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { useLuxe } from "../hooks/useLuxe";
import { luxeApi } from "../services/api";
import { assetUrl, formatINR } from "../utils/format";

export default function ProductDetailPage() {
  const { id: paramId } = useParams();
  const [searchParams] = useSearchParams();
  const productId = paramId || searchParams.get("id") || "womens-trench-coat";

  const { loggedIn, addToCart, isWishlisted, toggleWishlist, showToast } = useLuxe();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeImage, setActiveImage] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [qty, setQty] = useState(1);

  const [revAuthor, setRevAuthor] = useState("");
  const [revRating, setRevRating] = useState("5");
  const [revComment, setRevComment] = useState("");
  const [submittingRev, setSubmittingRev] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    try {
      let data;
      try {
        data = await luxeApi.getProductById(productId);
      } catch {
        data = await luxeApi.getProductById("womens-trench-coat");
      }
      const p = data.product;
      setProduct(p);
      setReviews(data.reviews || []);
      setRelated(data.related || []);
      const gallery = p.gallery?.length ? p.gallery : [p.image];
      setActiveImage(gallery[0]);
      setSelectedColor(p.colors?.[0]?.name || "Default");
      setSelectedSize(p.sizes?.includes("M") ? "M" : p.sizes?.[0] || "M");
      setQty(1);
      document.title = `${p.name} | LUXE.`;
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [productId, showToast]);

  useEffect(() => {
    loadProduct();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [loadProduct]);

  async function handleAddToCart() {
    if (!product) return;
    try {
      await addToCart(product.id, { size: selectedSize, color: selectedColor, qty });
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleBuyNow() {
    if (!product) return;
    try {
      await addToCart(product.id, {
        size: selectedSize,
        color: selectedColor,
        qty,
        silent: true
      });
      if (!loggedIn) {
        navigate("/login?redirect=/checkout");
      } else {
        navigate("/checkout");
      }
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!product) return;
    setSubmittingRev(true);
    try {
      await luxeApi.submitReview(product.id, {
        author: revAuthor.trim(),
        rating: Number(revRating),
        comment: revComment.trim()
      });
      const refreshed = await luxeApi.getProductById(product.id);
      setProduct(refreshed.product);
      setReviews(refreshed.reviews || []);
      setRevAuthor("");
      setRevRating("5");
      setRevComment("");
      showToast("Thank you! Your review has been saved.");
    } catch (err) {
      showToast(err.message);
    } finally {
      setSubmittingRev(false);
    }
  }

  if (loading || !product) {
    return <p className="muted">Loading product details...</p>;
  }

  const gallery = product.gallery?.length ? product.gallery : [product.image];
  const discountPct =
    product.oldPrice && product.oldPrice > product.price
      ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
      : 0;
  const fullStars = Math.round(product.rating);
  const starStr = "★".repeat(fullStars) + "☆".repeat(5 - fullStars);

  return (
    <>
      <div className="breadcrumb" id="pd-breadcrumb">
        <Link to="/">Home</Link> <span>&rsaquo;</span>
        <Link to="/products">Products</Link> <span>&rsaquo;</span>
        <Link to={`/products?category=${encodeURIComponent(product.category)}`}>
          {product.category}
        </Link>{" "}
        <span>&rsaquo;</span>
        <span>{product.name}</span>
      </div>

      <section className="detail" id="pd-container">
        <div className="thumbs" id="pd-thumbs">
          {gallery.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              className={`thumb-btn ${activeImage === src ? "active" : ""}`}
              aria-label={`View angle ${idx + 1}`}
              onClick={() => setActiveImage(src)}
            >
              <img src={assetUrl(src)} alt={`${product.name} view ${idx + 1}`} />
            </button>
          ))}
        </div>

        <div className="detail-main-img">
          <img id="pd-main-img" src={assetUrl(activeImage)} alt={product.name} />
        </div>

        <div>
          <div style={{ marginBottom: "8px" }}>
            <span className={`stock-pill ${product.stock <= 5 ? "low" : ""}`}>
              {product.stock > 0
                ? product.stock <= 5
                  ? `Only ${product.stock} left in stock`
                  : `In Stock (${product.stock} available)`
                : "Out of Stock"}
            </span>
          </div>

          <h1>{product.name}</h1>

          <div className="rating-row">
            <span className="stars" aria-hidden="true">
              {starStr}
            </span>
            <span id="pd-rating-text">
              <b>{product.rating.toFixed(1)}</b> ({product.reviews} review
              {product.reviews === 1 ? "" : "s"})
            </span>
          </div>

          <div className="price-row">
            <span className="price-now">{formatINR(product.price)}</span>
            {product.oldPrice && <span className="price-old">{formatINR(product.oldPrice)}</span>}
            {discountPct > 0 && <span className="discount-badge">{discountPct}% OFF</span>}
          </div>

          <p className="muted" style={{ marginBottom: "16px" }}>
            {product.description}
          </p>

          <div className="option-block">
            <span className="option-label">
              Color: <span id="pd-color-name">{selectedColor}</span>
            </span>
            <div className="color-dots" id="pd-colors">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`color-dot ${selectedColor === c.name ? "active" : ""}`}
                  style={{ background: c.hex }}
                  title={c.name}
                  aria-label={`Select color ${c.name}`}
                  onClick={() => setSelectedColor(c.name)}
                />
              ))}
            </div>
          </div>

          <div className="option-block">
            <span className="option-label">Size:</span>
            <div id="pd-sizes">
              {product.sizes.map((s) => (
                <label className="size-radio" key={s}>
                  <input
                    type="radio"
                    name="pd-size"
                    value={s}
                    checked={selectedSize === s}
                    onChange={() => setSelectedSize(s)}
                  />
                  <span>{s}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="detail-actions">
            <div className="qty-stepper" aria-label="Quantity selector">
              <button
                type="button"
                id="qty-dec"
                aria-label="Decrease quantity"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                &minus;
              </button>
              <input
                type="number"
                id="pd-qty"
                value={qty}
                min="1"
                max={Math.max(1, product.stock)}
                aria-label="Quantity"
                onChange={(e) =>
                  setQty(
                    Math.min(
                      Math.max(1, product.stock),
                      Math.max(1, parseInt(e.target.value || "1", 10))
                    )
                  )
                }
              />
              <button
                type="button"
                id="qty-inc"
                aria-label="Increase quantity"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn"
              id="pd-add-cart"
              disabled={product.stock <= 0}
              onClick={handleAddToCart}
            >
              Add to Cart
            </button>

            <button
              type="button"
              className={`wish-inline ${isWishlisted(product.id) ? "active" : ""}`}
              data-wish-id={product.id}
              id="pd-wish"
              aria-label="Save to wishlist"
              onClick={() => toggleWishlist(product.id).catch((err) => showToast(err.message))}
            >
              <svg viewBox="0 0 24 24">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className="btn line full"
            id="pd-buy-now"
            disabled={product.stock <= 0}
            onClick={handleBuyNow}
          >
            Buy Now
          </button>

          <div className="accordion">
            <details open>
              <summary>Product Details</summary>
              <p>{product.details}</p>
            </details>
            <details>
              <summary>Shipping &amp; Returns</summary>
              <p>
                Complimentary standard shipping on all orders (3–5 business days). Express shipping
                is free on orders ₹4,999+. Easy 30-day returns.
              </p>
            </details>
            <details>
              <summary>
                Customer Reviews (<span id="pd-rev-count">{reviews.length}</span>)
              </summary>
              <div id="pd-reviews-list">
                {reviews.length === 0 ? (
                  <p className="muted">No reviews yet. Be the first to review this piece!</p>
                ) : (
                  reviews.map((r) => (
                    <div className="review-item" key={r.id}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong>{r.user_name}</strong>
                        <span className="muted" style={{ fontSize: "12px" }}>
                          {r.created_at}
                        </span>
                      </div>
                      <div className="stars" style={{ fontSize: "13px", margin: "2px 0" }}>
                        {"★".repeat(r.rating)}
                        {"☆".repeat(5 - r.rating)}
                      </div>
                      <p style={{ marginTop: "4px" }}>{r.comment}</p>
                    </div>
                  ))
                )}
              </div>

              <form
                id="pd-review-form"
                onSubmit={handleReviewSubmit}
                style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid #eee6de" }}
              >
                <b style={{ display: "block", fontSize: "13.5px", marginBottom: "8px" }}>
                  Write a Review
                </b>
                <div className="form-grid" style={{ marginBottom: "8px" }}>
                  <input
                    type="text"
                    placeholder="Your name"
                    required
                    value={revAuthor}
                    onChange={(e) => setRevAuthor(e.target.value)}
                  />
                  <select value={revRating} onChange={(e) => setRevRating(e.target.value)}>
                    <option value="5">5 Stars — Exceptional</option>
                    <option value="4">4 Stars — Great</option>
                    <option value="3">3 Stars — Good</option>
                    <option value="2">2 Stars — Fair</option>
                    <option value="1">1 Star — Poor</option>
                  </select>
                </div>
                <textarea
                  rows="2"
                  required
                  placeholder="Share how it fits and feels..."
                  style={{ width: "100%", marginBottom: "8px" }}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                />
                <button type="submit" className="btn sm" disabled={submittingRev}>
                  {submittingRev ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            </details>
          </div>
        </div>
      </section>

      <div className="section-head" style={{ marginTop: "48px" }}>
        <h2>You May Also Like</h2>
        <Link to="/products">View Collection &rarr;</Link>
      </div>
      <section className="grid four" id="pd-related">
        {related.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </section>
    </>
  );
}
