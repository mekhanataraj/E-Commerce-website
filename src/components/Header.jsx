import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLuxe } from "../hooks/useLuxe";
import { getInitials } from "../utils/format";

export default function Header() {
  const { loggedIn, user, cartCount, promptLogout } = useLuxe();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const accountSlotRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    function handleOutsideClick(e) {
      if (accountSlotRef.current && !accountSlotRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, []);

  const path = location.pathname.toLowerCase();
  const activeKey =
    path === "/" || path === "/index.html"
      ? "home"
      : path.startsWith("/products") || path.startsWith("/product")
      ? "products"
      : path.startsWith("/cart") || path.startsWith("/checkout") || path.startsWith("/success")
      ? "cart"
      : path.startsWith("/account")
      ? "account"
      : "";

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchText.trim();
    setSearchOpen(false);
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  }

  return (
    <header className="site-header" id="site-header">
      <div className="nav-bar">
        <Link className="logo" to="/">
          LUXE.
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <Link to="/" className={activeKey === "home" ? "on" : ""}>
            Home
          </Link>
          <Link to="/products" className={activeKey === "products" ? "on" : ""}>
            Products
          </Link>
          <Link to="/cart" className={activeKey === "cart" ? "on" : ""}>
            Cart
          </Link>
          <Link to="/account" className={activeKey === "account" ? "on" : ""}>
            Account
          </Link>
        </nav>

        <div className="nav-actions">
          <button
            type="button"
            className="icon-btn"
            id="hdr-search-toggle"
            aria-label="Search products"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((prev) => !prev)}
          >
            <svg viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </button>

          <Link className="icon-btn" to="/cart" id="hdr-cart-link" aria-label="Shopping cart">
            <svg viewBox="0 0 24 24">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {cartCount > 0 && (
              <span className="badge-count" id="hdr-cart-count">
                {cartCount}
              </span>
            )}
          </Link>

          <div id="hdr-account-slot" ref={accountSlotRef} style={{ position: "relative" }}>
            {loggedIn && user ? (
              <>
                <button
                  type="button"
                  className="avatar-pill"
                  id="hdr-user-btn"
                  aria-haspopup="true"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((prev) => !prev)}
                >
                  <span className="avatar-circle">{getInitials(user.name)}</span>
                  <span>{user.name.split(" ")[0]}</span>
                </button>
                <div
                  className={`account-dropdown ${menuOpen ? "open" : ""}`}
                  id="hdr-user-menu"
                  role="menu"
                >
                  <div className="dropdown-head">
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </div>
                  <Link
                    to="/account?tab=profile"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    My Profile
                  </Link>
                  <Link
                    to="/account?tab=orders"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    My Orders
                  </Link>
                  <Link
                    to="/account?tab=addresses"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    Addresses
                  </Link>
                  <Link
                    to="/account?tab=wishlist"
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                  >
                    Wishlist
                  </Link>
                  <button
                    type="button"
                    className="logout-item"
                    id="hdr-logout-btn"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      promptLogout(() => navigate("/login"));
                    }}
                  >
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <Link
                className="icon-btn"
                to="/login"
                aria-label="Login or create account"
                title="Login"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className={`header-search ${searchOpen ? "open" : ""}`} id="hdr-search-drawer">
        <form id="hdr-search-form" onSubmit={handleSearchSubmit}>
          <input
            type="search"
            id="hdr-search-input"
            placeholder="Search trench coats, hoodies, bags, sunglasses..."
            aria-label="Search catalog"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            autoFocus={searchOpen}
          />
          <button type="submit" className="btn sm">
            Search
          </button>
        </form>
      </div>
    </header>
  );
}
