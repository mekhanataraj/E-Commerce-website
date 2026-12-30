import { useState } from "react";
import { Link } from "react-router-dom";
import { useLuxe } from "../hooks/useLuxe";
import { luxeApi } from "../services/api";

const SUPPORT_CONTENT = {
  faqs: {
    title: "Frequently Asked Questions",
    body: "Orders ship within 24 business hours. You can track every order under Account → My Orders, and size exchanges are complimentary within 30 days."
  },
  contact: {
    title: "Contact LUXE Concierge",
    body: "Email us anytime at concierge@luxe.com or reach our styling team Monday–Saturday, 9:00 AM – 7:00 PM IST at +91 11 4000 8800."
  },
  returns: {
    title: "Hassle-Free 30-Day Returns",
    body: "Unworn items with original tags may be returned or exchanged within 30 days of delivery with complimentary doorstep pickup."
  },
  shipping: {
    title: "Shipping Information",
    body: "Standard Delivery (3–5 business days) is free on all orders. Express 1–2 day delivery is ₹199 (free on orders ₹4,999+)."
  }
};

export default function Footer() {
  const { showToast } = useLuxe();
  const [email, setEmail] = useState("");
  const [supportModal, setSupportModal] = useState(null);

  async function handleNewsletter(e) {
    e.preventDefault();
    try {
      await luxeApi.subscribeNewsletter(email.trim());
      showToast(`Subscribed ${email} to LUXE updates!`);
      setEmail("");
    } catch (err) {
      showToast(err.message);
    }
  }

  return (
    <>
      <footer className="site-footer-wrap" id="site-footer">
        <div className="site-footer">
          <div>
            <span className="logo">LUXE.</span>
            <p className="muted" style={{ color: "#b8b0a8", fontSize: "13.5px" }}>
              Fashion for a better you. Crafted in warm, timeless essentials.
            </p>
            <div className="social-icons" aria-label="Social links">
              {["IG", "FB", "PI", "YT"].map((label) => (
                <a
                  key={label}
                  href={`#${label.toLowerCase()}`}
                  onClick={(e) => {
                    e.preventDefault();
                    showToast("Following LUXE editorial feed.");
                  }}
                >
                  {label}
                </a>
              ))}
            </div>
          </div>

          <div>
            <b>Quick Links</b>
            <Link to="/">Home</Link>
            <Link to="/products">Products</Link>
            <Link to="/cart">Cart</Link>
            <Link to="/account">Account</Link>
          </div>

          <div>
            <b>Support</b>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setSupportModal(SUPPORT_CONTENT.faqs)}
            >
              FAQs
            </button>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setSupportModal(SUPPORT_CONTENT.contact)}
            >
              Contact Us
            </button>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setSupportModal(SUPPORT_CONTENT.returns)}
            >
              Returns
            </button>
            <button
              type="button"
              className="footer-link-btn"
              onClick={() => setSupportModal(SUPPORT_CONTENT.shipping)}
            >
              Shipping
            </button>
          </div>

          <div>
            <b>Newsletter</b>
            <p style={{ color: "#bcb4ac", fontSize: "13.5px" }}>
              Get the latest drops and seasonal offers.
            </p>
            <form className="newsletter-form" id="footer-newsletter-form" onSubmit={handleNewsletter}>
              <input
                type="email"
                required
                placeholder="Your email"
                aria-label="Email address for newsletter"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" aria-label="Subscribe">
                &rarr;
              </button>
            </form>
          </div>
        </div>
      </footer>

      {supportModal && (
        <div
          className="modal-backdrop open"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSupportModal(null);
          }}
        >
          <div className="modal-dialog">
            <div className="modal-head">
              <h2 className="modal-title">{supportModal.title}</h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => setSupportModal(null)}
              >
                &times;
              </button>
            </div>
            <p className="modal-desc">{supportModal.body}</p>
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setSupportModal(null)}>
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
