import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AddressModal from "../components/AddressModal";
import { useLuxe } from "../hooks/useLuxe";
import { luxeApi } from "../services/api";
import { assetUrl, formatINR, getInitials } from "../utils/format";

const VALID_TABS = ["profile", "orders", "addresses", "wishlist"];

export default function AccountPage() {
  const {
    authReady,
    loggedIn,
    user,
    refreshSession,
    addToCart,
    toggleWishlist,
    openConfirm,
    promptLogout,
    showToast
  } = useLuxe();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const tabFromUrl = searchParams.get("tab") || "orders";
  const activeTab = VALID_TABS.includes(tabFromUrl) ? tabFromUrl : "orders";

  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loadingTab, setLoadingTab] = useState(false);

  const [profileName, setProfileName] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profilePhone, setProfilePhone] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [addrModalOpen, setAddrModalOpen] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);

  useEffect(() => {
    document.title = "Account | LUXE.";
    if (!authReady) return;
    if (!loggedIn) {
      navigate("/login?redirect=/account", { replace: true });
    }
  }, [authReady, loggedIn, navigate]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name || "");
      setProfileEmail(user.email || "");
      setProfilePhone(user.phone || "");
    }
  }, [user]);

  const loadTabData = useCallback(async () => {
    if (!loggedIn) return;
    if (activeTab === "profile") return;
    setLoadingTab(true);
    try {
      if (activeTab === "orders") {
        const res = await luxeApi.getOrders();
        setOrders(res.items || []);
      } else if (activeTab === "addresses") {
        const res = await luxeApi.getAddresses();
        setAddresses(res.items || []);
      } else if (activeTab === "wishlist") {
        const res = await luxeApi.getWishlist();
        setWishlistItems(res.items || []);
      }
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoadingTab(false);
    }
  }, [activeTab, loggedIn, showToast]);

  useEffect(() => {
    loadTabData();
  }, [loadTabData]);

  function selectTab(tab) {
    setSearchParams({ tab });
  }

  async function handleProfileSubmit(e) {
    e.preventDefault();
    try {
      await luxeApi.updateProfile({
        name: profileName.trim(),
        email: profileEmail.trim(),
        phone: profilePhone.trim()
      });
      await refreshSession();
      showToast("Profile updated.");
    } catch (err) {
      showToast(err.message);
    }
  }

  async function handleSaveAddress(payload) {
    if (editingAddr) {
      await luxeApi.updateAddress(editingAddr.id, payload);
    } else {
      await luxeApi.createAddress(payload);
    }
    setAddrModalOpen(false);
    setEditingAddr(null);
    showToast("Address saved to database.");
    await loadTabData();
  }

  if (!authReady || !loggedIn || !user) {
    return null;
  }

  return (
    <>
      <div className="breadcrumb">
        <Link to="/">Home</Link> <span>&rsaquo;</span> <span>Account</span>
      </div>

      <div className="split side" id="account-layout">
        <aside>
          <div
            className="box"
            style={{ display: "flex", alignItems: "center", gap: "12px", padding: "14px", marginBottom: "12px" }}
            id="account-user-card"
          >
            <span className="avatar-circle" style={{ width: "40px", height: "40px", fontSize: "14px" }}>
              {getInitials(user.name)}
            </span>
            <div style={{ overflow: "hidden" }}>
              <b
                style={{
                  display: "block",
                  fontSize: "14.5px",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis"
                }}
              >
                {user.name}
              </b>
              <small
                className="muted"
                style={{
                  display: "block",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis"
                }}
              >
                {user.email}
              </small>
            </div>
          </div>

          <nav className="account-nav" aria-label="Account sections">
            <button
              type="button"
              className={activeTab === "profile" ? "on" : ""}
              onClick={() => selectTab("profile")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              My Profile
            </button>
            <button
              type="button"
              className={activeTab === "orders" ? "on" : ""}
              onClick={() => selectTab("orders")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
              </svg>
              My Orders
            </button>
            <button
              type="button"
              className={activeTab === "addresses" ? "on" : ""}
              onClick={() => selectTab("addresses")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              Addresses
            </button>
            <button
              type="button"
              className={activeTab === "wishlist" ? "on" : ""}
              onClick={() => selectTab("wishlist")}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              Wishlist
            </button>
            <button
              type="button"
              className="logout-btn"
              id="account-logout-btn"
              onClick={() => promptLogout(() => navigate("/login"))}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Logout
            </button>
          </nav>
        </aside>

        <section id="account-content">
          {activeTab === "orders" && (
            <>
              <div style={{ marginBottom: "16px" }}>
                <h1>My Orders</h1>
                <p className="muted">Track your orders and view details.</p>
              </div>
              {loadingTab ? (
                <p className="muted">Loading orders...</p>
              ) : orders.length > 0 ? (
                orders.map((o) => (
                  <div className="box order-card" key={o.id}>
                    <div className="order-left">
                      <img
                        className="mini"
                        src={assetUrl(o.items[0]?.image)}
                        alt={o.items[0]?.name || "Order item"}
                      />
                      <div>
                        <b>#{o.id}</b>
                        <div className="muted" style={{ fontSize: "13px" }}>
                          Placed on {o.date} &middot; {o.items.length} item
                          {o.items.length === 1 ? "" : "s"}
                        </div>
                      </div>
                    </div>
                    <span className={`status-pill ${o.status === "Delivered" ? "delivered" : "confirmed"}`}>
                      {o.status}
                    </span>
                    <b>{formatINR(o.total)}</b>
                    <button
                      type="button"
                      className="btn sm line"
                      onClick={() => setSelectedOrder(o)}
                    >
                      View Details &rarr;
                    </button>
                  </div>
                ))
              ) : (
                <div className="box empty-state">
                  <h3>No orders yet</h3>
                  <p>Orders you place will appear here.</p>
                  <Link className="btn" to="/products">
                    Start Shopping &rarr;
                  </Link>
                </div>
              )}
            </>
          )}

          {activeTab === "profile" && (
            <>
              <div style={{ marginBottom: "16px" }}>
                <h1>My Profile</h1>
                <p className="muted">Manage your personal details and contact preferences.</p>
              </div>
              <form className="box" id="profile-form" style={{ maxWidth: "540px" }} onSubmit={handleProfileSubmit}>
                <label className="field">
                  <span>Full Name</span>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Email Address</span>
                  <input
                    type="email"
                    required
                    value={profileEmail}
                    onChange={(e) => setProfileEmail(e.target.value)}
                  />
                </label>
                <label className="field">
                  <span>Phone Number</span>
                  <input
                    type="tel"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                  />
                </label>
                <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "16px" }}>
                  <button type="submit" className="btn">
                    Save Changes
                  </button>
                  <button
                    type="button"
                    className="btn line"
                    id="profile-logout-btn"
                    style={{ color: "var(--danger)", borderColor: "#e8c7c4" }}
                    onClick={() => promptLogout(() => navigate("/login"))}
                  >
                    Logout
                  </button>
                </div>
              </form>
            </>
          )}

          {activeTab === "addresses" && (
            <>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-end",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "16px"
                }}
              >
                <div>
                  <h1>Saved Addresses</h1>
                  <p className="muted">Manage delivery addresses for faster checkout.</p>
                </div>
                <button
                  type="button"
                  className="btn"
                  id="acct-add-addr"
                  onClick={() => {
                    setEditingAddr(null);
                    setAddrModalOpen(true);
                  }}
                >
                  + Add Address
                </button>
              </div>
              {loadingTab ? (
                <p className="muted">Loading addresses...</p>
              ) : addresses.length > 0 ? (
                addresses.map((a) => (
                  <div
                    className="box"
                    key={a.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "16px",
                      flexWrap: "wrap",
                      alignItems: "center"
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <b>{a.name}</b>
                        {a.isDefault && <span className="status-pill delivered">Default</span>}
                      </div>
                      <p className="muted" style={{ fontSize: "14px" }}>
                        {a.street}, {a.city}, {a.zip}
                      </p>
                      <small className="muted">{a.phone || ""}</small>
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {!a.isDefault && (
                        <button
                          type="button"
                          className="btn sm line"
                          onClick={async () => {
                            await luxeApi.setDefaultAddress(a.id);
                            showToast("Default address updated.");
                            await loadTabData();
                          }}
                        >
                          Set Default
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn sm line"
                        onClick={() => {
                          setEditingAddr(a);
                          setAddrModalOpen(true);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn sm line"
                        style={{ color: "var(--danger)" }}
                        onClick={() =>
                          openConfirm({
                            title: "Delete address?",
                            message: "Are you sure you want to remove this saved shipping address?",
                            confirmText: "Delete",
                            danger: true,
                            onConfirm: async () => {
                              await luxeApi.deleteAddress(a.id);
                              showToast("Address deleted.");
                              await loadTabData();
                            }
                          })
                        }
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="box empty-state">
                  <h3>No saved addresses</h3>
                  <p>Add a shipping address for quick checkout.</p>
                </div>
              )}
            </>
          )}

          {activeTab === "wishlist" && (
            <>
              <div style={{ marginBottom: "16px" }}>
                <h1>My Wishlist</h1>
                <p className="muted">Pieces you have saved for later.</p>
              </div>
              {loadingTab ? (
                <p className="muted">Loading wishlist...</p>
              ) : wishlistItems.length > 0 ? (
                <div className="grid three">
                  {wishlistItems.map((p) => (
                    <div className="product-card" key={p.id}>
                      <div className="product-thumb">
                        <Link to={`/product/${encodeURIComponent(p.id)}`}>
                          <img src={assetUrl(p.image)} alt={p.name} />
                        </Link>
                      </div>
                      <div className="card-body">
                        <span className="card-meta">{p.category}</span>
                        <Link className="card-title" to={`/product/${encodeURIComponent(p.id)}`}>
                          {p.name}
                        </Link>
                        <div className="card-price">
                          <span>{formatINR(p.price)}</span>
                        </div>
                        <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                          <button
                            type="button"
                            className="btn sm"
                            style={{ flex: 1 }}
                            onClick={() => addToCart(p.id)}
                          >
                            Add to Cart
                          </button>
                          <button
                            type="button"
                            className="btn sm line"
                            onClick={async () => {
                              await toggleWishlist(p.id);
                              await loadTabData();
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="box empty-state">
                  <h3>Your wishlist is empty</h3>
                  <p>Tap the heart icon on any piece to save it here.</p>
                  <Link className="btn" to="/products">
                    Explore Collection &rarr;
                  </Link>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {selectedOrder && (
        <div
          className="modal-backdrop open"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
        >
          <div className="modal-dialog wide">
            <div className="modal-head">
              <div>
                <h2 className="modal-title" style={{ marginBottom: "2px" }}>
                  Order #{selectedOrder.id}
                </h2>
                <p className="muted" style={{ fontSize: "13.5px" }}>
                  Placed on {selectedOrder.date}
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => setSelectedOrder(null)}
              >
                &times;
              </button>
            </div>
            <div style={{ margin: "14px 0" }}>
              <span
                className={`status-pill ${
                  selectedOrder.status === "Delivered" ? "delivered" : "confirmed"
                }`}
              >
                {selectedOrder.status}
              </span>
            </div>
            <div
              style={{
                borderTop: "1px solid #eee6de",
                borderBottom: "1px solid #eee6de",
                padding: "12px 0",
                marginBottom: "14px"
              }}
            >
              {selectedOrder.items.map((it, idx) => (
                <div
                  key={`${it.id}-${idx}`}
                  style={{ display: "flex", gap: "12px", alignItems: "center", padding: "6px 0" }}
                >
                  <img
                    className="mini"
                    style={{ width: "50px", height: "62px" }}
                    src={assetUrl(it.image)}
                    alt={it.name}
                  />
                  <div style={{ flex: 1 }}>
                    <b>{it.name}</b>
                    <div className="muted" style={{ fontSize: "13px" }}>
                      Size: {it.size} &middot; {it.color} &middot; Qty {it.qty}
                    </div>
                  </div>
                  <b>{formatINR(it.price * it.qty)}</b>
                </div>
              ))}
            </div>
            <p className="row">
              <span>Delivery Method</span>
              <span>{selectedOrder.deliveryMethod || "Standard Delivery"}</span>
            </p>
            <p className="row">
              <span>Payment</span>
              <span>{selectedOrder.paymentMethod || "Card"}</span>
            </p>
            {selectedOrder.discount > 0 && (
              <p className="row" style={{ color: "var(--success)" }}>
                <span>Discount</span>
                <span>&minus;{formatINR(selectedOrder.discount)}</span>
              </p>
            )}
            <p className="row total">
              <span>Order Total</span>
              <span>{formatINR(selectedOrder.total)}</span>
            </p>
            <div className="modal-actions">
              {selectedOrder.status === "Confirmed" && (
                <button
                  type="button"
                  className="btn line"
                  style={{ color: "var(--danger)", borderColor: "#e8c7c4" }}
                  onClick={() => {
                    const orderToCancel = selectedOrder;
                    setSelectedOrder(null);
                    openConfirm({
                      title: `Cancel order #${orderToCancel.id}?`,
                      message: "Are you sure you want to cancel this order? This action cannot be undone.",
                      confirmText: "Yes, Cancel Order",
                      cancelText: "Keep Order",
                      danger: true,
                      onConfirm: async () => {
                        await luxeApi.cancelOrder(orderToCancel.id);
                        showToast(`Order #${orderToCancel.id} cancelled.`);
                        await loadTabData();
                      }
                    });
                  }}
                >
                  Cancel Order
                </button>
              )}
              <button
                type="button"
                className="btn line"
                onClick={() => setSelectedOrder(null)}
              >
                Close
              </button>
              <Link
                className="btn"
                to={`/product/${encodeURIComponent(selectedOrder.items[0]?.id || "womens-trench-coat")}`}
                onClick={() => setSelectedOrder(null)}
              >
                Buy Again
              </Link>
            </div>
          </div>
        </div>
      )}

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
