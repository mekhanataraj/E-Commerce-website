import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLuxe } from "../hooks/useLuxe";
import { luxeApi } from "../services/api";
import { assetUrl, formatINR } from "../utils/format";

export default function CartPage() {
  const {
    loggedIn,
    fetchCart,
    cartItems,
    cartSubtotal,
    updateCartItemQty,
    removeCartItem,
    showToast
  } = useLuxe();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("luxe_promo") || "null");
    } catch {
      return null;
    }
  });

  const refreshCartAndPromo = useCallback(async () => {
    const data = await fetchCart();
    if (!data.items || data.items.length === 0) {
      sessionStorage.removeItem("luxe_promo");
      setAppliedPromo(null);
      return;
    }
    const saved = sessionStorage.getItem("luxe_promo");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const validated = await luxeApi.validatePromo(parsed.code, data.subtotal || 0);
        setAppliedPromo(validated);
        setPromoCodeInput(validated.code);
      } catch {
        sessionStorage.removeItem("luxe_promo");
        setAppliedPromo(null);
      }
    }
  }, [fetchCart]);

  useEffect(() => {
    document.title = "Your Cart | LUXE.";
    refreshCartAndPromo().finally(() => setLoading(false));
  }, [refreshCartAndPromo]);

  async function handleQtyChange(cartItemId, nextQty) {
    await updateCartItemQty(cartItemId, nextQty);
    await refreshCartAndPromo();
  }

  async function handleRemove(cartItemId) {
    await removeCartItem(cartItemId);
    await refreshCartAndPromo();
  }

  async function handlePromoSubmit(e) {
    e.preventDefault();
    const code = promoCodeInput.trim().toUpperCase();
    try {
      const res = await luxeApi.validatePromo(code, cartSubtotal);
      setAppliedPromo(res);
      setPromoCodeInput(res.code);
      sessionStorage.setItem("luxe_promo", JSON.stringify(res));
      showToast(`Promo ${res.code} applied (${res.discountPercent}% off)!`);
    } catch (err) {
      showToast(err.message);
    }
  }

  function handleRemovePromo() {
    setAppliedPromo(null);
    setPromoCodeInput("");
    sessionStorage.removeItem("luxe_promo");
  }

  function handleCheckout() {
    if (!loggedIn) {
      navigate("/login?redirect=/checkout");
    } else {
      navigate("/checkout");
    }
  }

  const discount = appliedPromo ? Number(appliedPromo.discount || 0) : 0;
  const shipping = 0;
  const total = Math.max(0, cartSubtotal - discount + shipping);

  return (
    <>
      <div className="breadcrumb">
        <Link to="/">Home</Link> <span>&rsaquo;</span> <span>Cart</span>
      </div>
      <h1>Your Cart</h1>

      <div id="cart-root">
        {loading ? (
          <p className="muted" style={{ marginTop: "18px" }}>
            Loading your cart...
          </p>
        ) : cartItems.length === 0 ? (
          <div className="box empty-state" style={{ marginTop: "18px" }}>
            <h2>Your cart is currently empty</h2>
            <p>Explore our curated collection of timeless wardrobe essentials and accessories.</p>
            <Link className="btn" to="/products">
              Browse Collection &rarr;
            </Link>
          </div>
        ) : (
          <div className="split">
            <section>
              <div className="box scroll" style={{ padding: "8px 18px" }}>
                <table>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Price</th>
                      <th>Quantity</th>
                      <th>Total</th>
                      <th aria-label="Remove" />
                    </tr>
                  </thead>
                  <tbody>
                    {cartItems.map((item) => (
                      <tr key={item.cartItemId}>
                        <td>
                          <div className="item-cell">
                            <Link to={`/product/${encodeURIComponent(item.id)}`}>
                              <img className="mini" src={assetUrl(item.image)} alt={item.name} />
                            </Link>
                            <div>
                              <Link to={`/product/${encodeURIComponent(item.id)}`}>
                                <b>{item.name}</b>
                              </Link>
                              <div className="muted" style={{ fontSize: "13px" }}>
                                Size: {item.size} &middot; {item.color}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{formatINR(item.price)}</td>
                        <td>
                          <div className="qty-stepper" style={{ height: "34px" }}>
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() => handleQtyChange(item.cartItemId, item.qty - 1)}
                            >
                              &minus;
                            </button>
                            <input
                              type="number"
                              min="1"
                              max="10"
                              value={item.qty}
                              aria-label={`Quantity for ${item.name}`}
                              onChange={(e) =>
                                handleQtyChange(
                                  item.cartItemId,
                                  parseInt(e.target.value || "1", 10)
                                )
                              }
                            />
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() => handleQtyChange(item.cartItemId, item.qty + 1)}
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td>
                          <b>{formatINR(item.price * item.qty)}</b>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="remove-btn"
                            aria-label={`Remove ${item.name}`}
                            title="Remove item"
                            onClick={() => handleRemove(item.cartItemId)}
                          >
                            <svg
                              width="17"
                              height="17"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                              <path d="M10 11v6" />
                              <path d="M14 11v6" />
                              <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                <Link to="/products" style={{ fontWeight: 600 }}>
                  &larr; Continue Shopping
                </Link>
              </p>
            </section>

            <aside className="box">
              <h3 style={{ marginTop: 0 }}>Order Summary</h3>
              <p className="row">
                <span>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </p>
              {appliedPromo && (
                <p className="row" style={{ color: "var(--success)" }}>
                  <span>
                    Promo ({appliedPromo.code}){" "}
                    <button
                      type="button"
                      id="remove-promo"
                      onClick={handleRemovePromo}
                      style={{
                        border: "none",
                        background: "none",
                        color: "var(--danger)",
                        cursor: "pointer",
                        fontSize: "12px",
                        textDecoration: "underline"
                      }}
                    >
                      Remove
                    </button>
                  </span>
                  <span>&minus;{formatINR(discount)}</span>
                </p>
              )}
              <p className="row">
                <span>Shipping</span>
                <span>Free ({formatINR(shipping)})</span>
              </p>

              <form
                id="promo-form"
                onSubmit={handlePromoSubmit}
                style={{ display: "flex", gap: "8px", margin: "14px 0 6px" }}
              >
                <input
                  type="text"
                  id="promo-input"
                  placeholder="Promo: LUXE10 or WELCOME15"
                  style={{ flex: 1 }}
                  value={promoCodeInput}
                  disabled={Boolean(appliedPromo)}
                  onChange={(e) => setPromoCodeInput(e.target.value)}
                />
                <button type="submit" className="btn sm line" disabled={Boolean(appliedPromo)}>
                  {appliedPromo ? "Applied" : "Apply"}
                </button>
              </form>

              <p className="row total">
                <span>Total</span>
                <span>{formatINR(total)}</span>
              </p>

              <button
                type="button"
                className="btn full"
                style={{ marginTop: "14px" }}
                id="proceed-checkout-btn"
                onClick={handleCheckout}
              >
                Proceed to Checkout &rarr;
              </button>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
