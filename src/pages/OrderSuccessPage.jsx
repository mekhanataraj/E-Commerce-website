import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { luxeApi } from "../services/api";
import { assetUrl, formatINR } from "../utils/format";

export default function OrderSuccessPage() {
  const [searchParams] = useSearchParams();
  const orderCode = searchParams.get("order");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = "Order Success | LUXE.";
    let active = true;
    async function load() {
      try {
        if (orderCode) {
          const res = await luxeApi.getOrderByCode(orderCode);
          if (active) setOrder(res.order || null);
        } else {
          const res = await luxeApi.getOrders();
          if (active) setOrder((res.items || [])[0] || null);
        }
      } catch {
        if (active) setOrder(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [orderCode]);

  if (loading) {
    return (
      <div className="box auth-card" style={{ maxWidth: "540px" }}>
        <p className="muted">Loading order details...</p>
      </div>
    );
  }

  return (
    <div className="box auth-card" style={{ maxWidth: "540px", textAlign: "left" }} id="success-card">
      {!order ? (
        <div style={{ textAlign: "center" }}>
          <h1>Order Placed!</h1>
          <p className="subtitle">Thank you for shopping with LUXE.</p>
          <Link className="btn" to="/products">
            Continue Shopping &rarr;
          </Link>
        </div>
      ) : (
        <>
          <div style={{ textAlign: "center", marginBottom: "20px" }}>
            <div
              className="modal-icon"
              style={{
                margin: "0 auto 14px",
                background: "var(--success-bg)",
                borderColor: "#bfe3cc",
                color: "var(--success)"
              }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h1>Order Placed!</h1>
            <p className="subtitle" style={{ marginBottom: "6px" }}>
              Thank you for shopping with LUXE.
            </p>
            <span className="status-pill confirmed">Order #{order.id}</span>
          </div>

          <div
            style={{
              borderTop: "1px solid #ece5de",
              borderBottom: "1px solid #ece5de",
              padding: "14px 0",
              marginBottom: "16px"
            }}
          >
            <p className="row">
              <span>Placed on</span>
              <b>{order.date}</b>
            </p>
            <p className="row">
              <span>Delivery</span>
              <b>{order.deliveryMethod || "Standard Delivery (3–5 days)"}</b>
            </p>
            <p className="row">
              <span>Payment</span>
              <b>{order.paymentMethod || "Paid"}</b>
            </p>
            {order.address && (
              <p className="row" style={{ alignItems: "flex-start" }}>
                <span>Ship to</span>
                <span style={{ textAlign: "right" }}>
                  {order.address.name}
                  <br />
                  {order.address.street}, {order.address.city}
                </span>
              </p>
            )}
          </div>

          <div style={{ marginBottom: "16px" }}>
            {order.items.map((it, idx) => (
              <div
                key={`${it.id}-${idx}`}
                style={{ display: "flex", gap: "12px", alignItems: "center", marginBottom: "10px" }}
              >
                <img
                  className="mini"
                  style={{ width: "48px", height: "60px" }}
                  src={assetUrl(it.image)}
                  alt={it.name}
                />
                <div style={{ flex: 1 }}>
                  <b>{it.name}</b>
                  <div className="muted" style={{ fontSize: "13px" }}>
                    Size: {it.size} &middot; Qty {it.qty}
                  </div>
                </div>
                <b>{formatINR(it.price * it.qty)}</b>
              </div>
            ))}
            {order.discount > 0 && (
              <p className="row" style={{ color: "var(--success)" }}>
                <span>Discount</span>
                <span>&minus;{formatINR(order.discount)}</span>
              </p>
            )}
            <p className="row total">
              <span>Total Paid</span>
              <span>{formatINR(order.total)}</span>
            </p>
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <Link className="btn" style={{ flex: 1 }} to="/account?tab=orders">
              View My Orders
            </Link>
            <Link className="btn line" style={{ flex: 1 }} to="/products">
              Continue Shopping
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
