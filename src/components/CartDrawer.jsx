import { Link, useNavigate } from "react-router-dom";
import { useLuxe } from "../hooks/useLuxe";
import { assetUrl, formatINR } from "../utils/format";

export default function CartDrawer() {
  const {
    drawerOpen,
    closeCartDrawer,
    cartItems,
    cartCount,
    cartSubtotal,
    loggedIn,
    updateCartItemQty,
    removeCartItem
  } = useLuxe();
  const navigate = useNavigate();

  const freeExpressThreshold = 4999;
  const remaining = Math.max(0, freeExpressThreshold - cartSubtotal);
  const pct = Math.min(100, Math.round((cartSubtotal / freeExpressThreshold) * 100));

  function handleCheckout() {
    closeCartDrawer();
    if (!loggedIn) {
      navigate("/login?redirect=/checkout");
    } else {
      navigate("/checkout");
    }
  }

  return (
    <div
      id="luxe-drawer-backdrop"
      className={`drawer-backdrop ${drawerOpen ? "open" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCartDrawer();
      }}
    >
      <aside className="cart-drawer" id="luxe-cart-drawer" aria-label="Shopping Bag">
        <div className="drawer-header">
          <h2>Your Bag ({cartCount})</h2>
          <button
            type="button"
            className="modal-close"
            id="drawer-close-btn"
            aria-label="Close bag"
            onClick={closeCartDrawer}
          >
            &times;
          </button>
        </div>

        <div className="ship-meter">
          {remaining === 0 ? (
            <span>
              You&apos;ve unlocked <b>Complimentary Express Delivery</b>!
            </span>
          ) : (
            <span>
              Add <b>{formatINR(remaining)}</b> more for free Express Delivery
            </span>
          )}
          <div className="ship-bar">
            <span style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="drawer-body">
          {cartItems.length > 0 ? (
            cartItems.map((it) => (
              <div className="drawer-item" key={it.cartItemId}>
                <img className="mini" src={assetUrl(it.image)} alt={it.name} />
                <div className="drawer-item-info">
                  <Link
                    to={`/product/${encodeURIComponent(it.id)}`}
                    style={{ fontWeight: 600, display: "block" }}
                    onClick={closeCartDrawer}
                  >
                    {it.name}
                  </Link>
                  <div className="muted" style={{ fontSize: "12.5px", margin: "2px 0 8px" }}>
                    Size: {it.size} &middot; {it.color}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "8px"
                    }}
                  >
                    <div className="qty-stepper" style={{ height: "30px" }}>
                      <button
                        type="button"
                        onClick={() => updateCartItemQty(it.cartItemId, it.qty - 1)}
                        aria-label="Decrease quantity"
                      >
                        &minus;
                      </button>
                      <input
                        type="number"
                        value={it.qty}
                        readOnly
                        style={{ width: "32px", fontSize: "13px" }}
                      />
                      <button
                        type="button"
                        onClick={() => updateCartItemQty(it.cartItemId, it.qty + 1)}
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                    <b>{formatINR(it.price * it.qty)}</b>
                  </div>
                </div>
                <button
                  type="button"
                  className="remove-btn"
                  aria-label="Remove item"
                  onClick={() => removeCartItem(it.cartItemId)}
                >
                  &times;
                </button>
              </div>
            ))
          ) : (
            <div className="empty-state" style={{ padding: "40px 12px" }}>
              <h3>Your bag is empty</h3>
              <p>Add curated pieces from our collection.</p>
              <Link className="btn sm" to="/products" onClick={closeCartDrawer}>
                Shop Now
              </Link>
            </div>
          )}
        </div>

        {cartItems.length > 0 && (
          <div className="drawer-footer">
            <p className="row" style={{ marginTop: 0 }}>
              <span>Subtotal</span>
              <b>{formatINR(cartSubtotal)}</b>
            </p>
            <p className="muted" style={{ fontSize: "12.5px", marginBottom: "12px" }}>
              Standard shipping is free on all orders. Promo codes apply in Cart.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <Link className="btn line" to="/cart" onClick={closeCartDrawer}>
                View Cart
              </Link>
              <button
                type="button"
                className="btn"
                id="drawer-checkout-btn"
                onClick={handleCheckout}
              >
                Checkout &rarr;
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
