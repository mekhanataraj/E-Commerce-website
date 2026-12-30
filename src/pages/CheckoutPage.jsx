import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AddressModal from "../components/AddressModal";
import { useLuxe } from "../hooks/useLuxe";
import { luxeApi } from "../services/api";
import { assetUrl, formatINR } from "../utils/format";

export default function CheckoutPage() {
  const { authReady, loggedIn, user, fetchCart, cartItems, cartSubtotal, showToast, refreshSession } =
    useLuxe();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [deliveryType, setDeliveryType] = useState("standard");
  const [paymentType, setPaymentType] = useState("card");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExpiry, setCardExpiry] = useState("08/28");
  const [cardCvv, setCardCvv] = useState("123");
  const [upiId, setUpiId] = useState("john@upi");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);

  const [promo] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("luxe_promo") || "null");
    } catch {
      return null;
    }
  });

  const loadCheckoutData = useCallback(async () => {
    setLoading(true);
    try {
      const [addrRes] = await Promise.all([luxeApi.getAddresses(), fetchCart()]);
      const list = addrRes.items || [];
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      setSelectedAddressId((prev) =>
        prev && list.some((a) => a.id === prev) ? prev : def ? def.id : null
      );
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  }, [fetchCart, showToast]);

  useEffect(() => {
    document.title = "Checkout | LUXE.";
    if (!authReady) return;
    if (!loggedIn) {
      navigate("/login?redirect=/checkout", { replace: true });
      return;
    }
    loadCheckoutData();
  }, [authReady, loggedIn, navigate, loadCheckoutData]);

  async function handleSaveAddress(payload) {
    if (editingAddr) {
      await luxeApi.updateAddress(editingAddr.id, payload);
      setSelectedAddressId(editingAddr.id);
    } else {
      const res = await luxeApi.createAddress(payload);
      setSelectedAddressId(res.id);
    }
    const addrRes = await luxeApi.getAddresses();
    setAddresses(addrRes.items || []);
    setAddrModalOpen(false);
    setEditingAddr(null);
    showToast("Shipping address saved.");
  }

  async function handlePlaceOrder() {
    const activeAddr = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
    if (!activeAddr) {
      showToast("Please select a shipping address.");
      return;
    }
    setPlacing(true);
    const payLabel =
      paymentType === "card"
        ? `Credit Card •••• ${cardNumber.replace(/\D/g, "").slice(-4) || "4242"}`
        : paymentType === "upi"
        ? `UPI (${upiId})`
        : "Cash on Delivery";
    try {
      const res = await luxeApi.placeOrder({
        address: activeAddr,
        deliveryType,
        paymentMethod: payLabel,
        promoCode: promo ? promo.code : ""
      });
      sessionStorage.removeItem("luxe_promo");
      await refreshSession();
      navigate(`/success?order=${encodeURIComponent(res.orderCode)}`);
    } catch (err) {
      setPlacing(false);
      showToast(err.message);
    }
  }

  const activeAddr = addresses.find((a) => a.id === selectedAddressId) || addresses[0];
  const discount = promo ? Math.round((cartSubtotal * (promo.discountPercent || 0)) / 100) : 0;
  const expressFree = cartSubtotal >= 4999;
  const shipping = deliveryType === "express" ? (expressFree ? 0 : 199) : 0;
  const total = Math.max(0, cartSubtotal - discount + shipping);

  const reviewPayLabel =
    paymentType === "card"
      ? `Credit Card (${cardNumber.slice(-4).padStart(4, "•")})`
      : paymentType === "upi"
      ? `UPI (${upiId})`
      : "Cash on Delivery";

  return (
    <>
      <div className="breadcrumb">
        <Link to="/">Home</Link> <span>&rsaquo;</span>
        <Link to="/cart">Cart</Link> <span>&rsaquo;</span>
        <span>Checkout</span>
      </div>

      <ol className="steps" id="checkout-steps" aria-label="Checkout progress">
        <li className={step === 1 ? "on" : step > 1 ? "done" : ""}>
          <span className="step-num">1</span> Shipping
        </li>
        <span className="step-line" aria-hidden="true" />
        <li className={step === 2 ? "on" : step > 2 ? "done" : ""}>
          <span className="step-num">2</span> Payment
        </li>
        <span className="step-line" aria-hidden="true" />
        <li className={step === 3 ? "on" : ""}>
          <span className="step-num">3</span> Review
        </li>
      </ol>

      <div id="checkout-root">
        {loading ? (
          <p className="muted">Loading checkout...</p>
        ) : cartItems.length === 0 ? (
          <div className="box empty-state">
            <h2>Nothing to check out</h2>
            <p>Your cart is empty. Add items from our collection before checking out.</p>
            <Link className="btn" to="/products">
              Shop Collection &rarr;
            </Link>
          </div>
        ) : (
          <div className="split">
            {step === 1 && (
              <section>
                <h3>Shipping Address</h3>
                <button
                  type="button"
                  className="box"
                  id="add-addr-btn"
                  style={{
                    width: "100%",
                    textAlign: "left",
                    cursor: "pointer",
                    fontWeight: 600,
                    borderStyle: "dashed"
                  }}
                  onClick={() => {
                    setEditingAddr(null);
                    setAddrModalOpen(true);
                  }}
                >
                  + Add New Address
                </button>

                {addresses.map((a) => (
                  <label
                    key={a.id}
                    className={`radio-card ${activeAddr && a.id === activeAddr.id ? "selected" : ""}`}
                  >
                    <span className="radio-card-left">
                      <input
                        type="radio"
                        name="addr"
                        value={a.id}
                        checked={Boolean(activeAddr && a.id === activeAddr.id)}
                        onChange={() => setSelectedAddressId(a.id)}
                        style={{ marginTop: "4px" }}
                      />
                      <span>
                        <b>{a.name}</b>
                        <br />
                        <span className="muted">
                          {a.street}, {a.city}, {a.zip}
                        </span>
                        <br />
                        <small className="muted">{a.phone || ""}</small>
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn sm line"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setEditingAddr(a);
                        setAddrModalOpen(true);
                      }}
                    >
                      Edit
                    </button>
                  </label>
                ))}

                <h3 style={{ marginTop: "24px" }}>Delivery Method</h3>
                <label className={`radio-card ${deliveryType === "standard" ? "selected" : ""}`}>
                  <span className="radio-card-left">
                    <input
                      type="radio"
                      name="deliv"
                      value="standard"
                      checked={deliveryType === "standard"}
                      onChange={() => setDeliveryType("standard")}
                      style={{ marginTop: "4px" }}
                    />
                    <span>
                      <b>Standard Delivery</b>
                      <br />
                      <span className="muted">3–5 business days</span>
                    </span>
                  </span>
                  <b>Free</b>
                </label>

                <label className={`radio-card ${deliveryType === "express" ? "selected" : ""}`}>
                  <span className="radio-card-left">
                    <input
                      type="radio"
                      name="deliv"
                      value="express"
                      checked={deliveryType === "express"}
                      onChange={() => setDeliveryType("express")}
                      style={{ marginTop: "4px" }}
                    />
                    <span>
                      <b>Express Delivery</b>
                      <br />
                      <span className="muted">1–2 business days</span>
                    </span>
                  </span>
                  <b>{expressFree ? "Free" : "₹199"}</b>
                </label>
              </section>
            )}

            {step === 2 && (
              <section>
                <h3>Payment Method</h3>
                <label className={`radio-card ${paymentType === "card" ? "selected" : ""}`}>
                  <span className="radio-card-left">
                    <input
                      type="radio"
                      name="pay"
                      value="card"
                      checked={paymentType === "card"}
                      onChange={() => setPaymentType("card")}
                      style={{ marginTop: "4px" }}
                    />
                    <span>
                      <b>Credit / Debit Card</b>
                      <br />
                      <span className="muted">Visa, Mastercard, RuPay</span>
                    </span>
                  </span>
                </label>

                {paymentType === "card" && (
                  <div className="box">
                    <label className="field">
                      <span>Card Number</span>
                      <input
                        type="text"
                        id="pay-card"
                        value={cardNumber}
                        maxLength={19}
                        onChange={(e) => setCardNumber(e.target.value)}
                      />
                    </label>
                    <div className="form-grid">
                      <label className="field">
                        <span>Expiry (MM/YY)</span>
                        <input
                          type="text"
                          value={cardExpiry}
                          maxLength={5}
                          onChange={(e) => setCardExpiry(e.target.value)}
                        />
                      </label>
                      <label className="field">
                        <span>CVV</span>
                        <input
                          type="password"
                          value={cardCvv}
                          maxLength={4}
                          onChange={(e) => setCardCvv(e.target.value)}
                        />
                      </label>
                    </div>
                  </div>
                )}

                <label className={`radio-card ${paymentType === "upi" ? "selected" : ""}`}>
                  <span className="radio-card-left">
                    <input
                      type="radio"
                      name="pay"
                      value="upi"
                      checked={paymentType === "upi"}
                      onChange={() => setPaymentType("upi")}
                      style={{ marginTop: "4px" }}
                    />
                    <span>
                      <b>UPI Instant Pay</b>
                      <br />
                      <span className="muted">Google Pay, PhonePe, Paytm</span>
                    </span>
                  </span>
                </label>

                {paymentType === "upi" && (
                  <div className="box">
                    <label className="field">
                      <span>UPI ID</span>
                      <input
                        type="text"
                        id="pay-upi"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                      />
                    </label>
                  </div>
                )}

                <label className={`radio-card ${paymentType === "cod" ? "selected" : ""}`}>
                  <span className="radio-card-left">
                    <input
                      type="radio"
                      name="pay"
                      value="cod"
                      checked={paymentType === "cod"}
                      onChange={() => setPaymentType("cod")}
                      style={{ marginTop: "4px" }}
                    />
                    <span>
                      <b>Cash on Delivery</b>
                      <br />
                      <span className="muted">Pay by cash or QR upon delivery</span>
                    </span>
                  </span>
                </label>

                <p style={{ marginTop: "16px" }}>
                  <button type="button" className="btn line" id="back-step" onClick={() => setStep(1)}>
                    &larr; Back to Shipping
                  </button>
                </p>
              </section>
            )}

            {step === 3 && (
              <section>
                <h3>Review Your Order</h3>
                <div className="box">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "6px"
                    }}
                  >
                    <b>Shipping To</b>
                    <button type="button" className="btn sm line" onClick={() => setStep(1)}>
                      Change
                    </button>
                  </div>
                  <p className="muted">
                    {activeAddr
                      ? `${activeAddr.name} · ${activeAddr.street}, ${activeAddr.city} ${activeAddr.zip}`
                      : "No address selected"}
                  </p>
                </div>

                <div className="box">
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "6px"
                    }}
                  >
                    <b>Delivery &amp; Payment</b>
                    <button type="button" className="btn sm line" onClick={() => setStep(2)}>
                      Change
                    </button>
                  </div>
                  <p className="muted">
                    {deliveryType === "express"
                      ? "Express Delivery (1–2 days)"
                      : "Standard Delivery (3–5 days)"}{" "}
                    &middot; {reviewPayLabel}
                  </p>
                </div>

                <p>
                  <button type="button" className="btn line" id="back-step" onClick={() => setStep(2)}>
                    &larr; Back to Payment
                  </button>
                </p>
              </section>
            )}

            <aside className="box">
              <h3 style={{ marginTop: 0 }}>Order Summary</h3>
              <div style={{ marginBottom: "12px" }}>
                {cartItems.map((it) => (
                  <div
                    key={it.cartItemId}
                    style={{
                      display: "flex",
                      gap: "10px",
                      alignItems: "center",
                      padding: "8px 0",
                      borderBottom: "1px solid #f0e9e2"
                    }}
                  >
                    <img
                      className="mini"
                      style={{ width: "46px", height: "58px" }}
                      src={assetUrl(it.image)}
                      alt={it.name}
                    />
                    <div style={{ flex: 1, fontSize: "13.5px" }}>
                      <b>{it.name}</b>
                      <div className="muted">
                        Size: {it.size} &middot; Qty {it.qty}
                      </div>
                    </div>
                    <b>{formatINR(it.price * it.qty)}</b>
                  </div>
                ))}
              </div>
              <p className="row">
                <span>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </p>
              {discount > 0 && (
                <p className="row" style={{ color: "var(--success)" }}>
                  <span>Promo ({promo.code})</span>
                  <span>&minus;{formatINR(discount)}</span>
                </p>
              )}
              <p className="row">
                <span>Shipping</span>
                <span>{shipping === 0 ? `Free (${formatINR(0)})` : formatINR(shipping)}</span>
              </p>
              <p className="row total">
                <span>Total</span>
                <span>{formatINR(total)}</span>
              </p>
              <div style={{ marginTop: "14px" }}>
                {step < 3 ? (
                  <button
                    type="button"
                    className="btn full"
                    id="summary-next"
                    onClick={() => {
                      if (step === 1 && !activeAddr) {
                        showToast("Please add a shipping address first.");
                        setEditingAddr(null);
                        setAddrModalOpen(true);
                        return;
                      }
                      setStep((s) => s + 1);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    {step === 1 ? "Continue to Payment →" : "Review Order →"}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn full"
                    id="summary-place"
                    disabled={placing}
                    onClick={handlePlaceOrder}
                  >
                    {placing ? "Placing Order..." : "Place Order →"}
                  </button>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>

      <AddressModal
        open={addrModalOpen}
        existing={editingAddr}
        defaultUser={user}
        onClose={() => {
          setAddrModalOpen(false);
          setEditingAddr(null);
        }}
        onSave={handleSaveAddress}
      />
    </>
  );
}
