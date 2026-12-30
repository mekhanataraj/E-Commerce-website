import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLuxe } from "../hooks/useLuxe";

function normalizeRedirect(raw) {
  if (!raw) return "/account";
  if (raw === "checkout.html") return "/checkout";
  if (raw === "account.html") return "/account";
  return raw.startsWith("/") ? raw : `/${raw.replace(/\.html$/, "")}`;
}

export default function LoginPage() {
  const { loginWithPassword, loginDemo, loginSocial, showToast } = useLuxe();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawRedirect = searchParams.get("redirect");
  const redirectTo = normalizeRedirect(rawRedirect);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");

  useEffect(() => {
    document.title = "Login | LUXE.";
  }, []);

  function onSuccess(res) {
    const first = (res.user?.name || "Member").split(" ")[0];
    showToast(`Welcome back, ${first}!`);
    navigate(redirectTo);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await loginWithPassword(email.trim(), password);
      onSuccess(res);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <form className="box auth-card" id="login-form" onSubmit={handleSubmit}>
        <h1>Login</h1>
        <p className="subtitle" id="login-subtitle">
          {redirectTo.includes("checkout")
            ? "Sign in to complete your checkout — your bag is saved."
            : "Welcome back!"}
        </p>

        {error && (
          <p
            id="login-error"
            style={{
              background: "var(--danger-bg)",
              color: "var(--danger)",
              padding: "8px 12px",
              borderRadius: "6px",
              fontSize: "13.5px",
              marginBottom: "14px"
            }}
          >
            {error}
          </p>
        )}

        <label className="field">
          <span>Email Address</span>
          <input
            type="email"
            id="login-email"
            required
            placeholder="john.doe@luxe.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="field">
          <span>Password</span>
          <div className="pass-wrap">
            <input
              type={showPass ? "text" : "password"}
              id="login-password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className="pass-toggle"
              id="toggle-login-pass"
              onClick={() => setShowPass((p) => !p)}
            >
              {showPass ? "Hide" : "Show"}
            </button>
          </div>
        </label>

        <div style={{ textAlign: "right", margin: "-4px 0 14px" }}>
          <button
            type="button"
            id="forgot-pass-btn"
            onClick={() => setResetOpen(true)}
            style={{
              border: "none",
              background: "transparent",
              fontSize: "13px",
              color: "var(--grey)",
              cursor: "pointer",
              textDecoration: "underline"
            }}
          >
            Forgot Password?
          </button>
        </div>

        <button type="submit" className="btn full">
          Login
        </button>

        <div className="divider">Or continue with</div>

        <div className="social-row">
          <button
            type="button"
            className="btn line"
            id="google-login"
            onClick={async () => onSuccess(await loginSocial("john.doe@gmail.com", "John Doe"))}
          >
            Google
          </button>
          <button
            type="button"
            className="btn line"
            id="apple-login"
            onClick={async () => onSuccess(await loginSocial("john.doe@icloud.com", "John Doe"))}
          >
            Apple
          </button>
        </div>

        <button
          type="button"
          className="btn secondary full sm"
          id="demo-login"
          style={{ marginBottom: "14px" }}
          onClick={async () => onSuccess(await loginDemo())}
        >
          Quick Demo Login (John Doe &middot; password123)
        </button>

        <p style={{ fontSize: "14px", color: "var(--grey)" }}>
          New to LUXE?{" "}
          <Link
            to={rawRedirect ? `/signup?redirect=${encodeURIComponent(redirectTo)}` : "/signup"}
            id="to-signup-link"
            style={{ color: "var(--black)", fontWeight: 600, textDecoration: "underline" }}
          >
            Create Account
          </Link>
        </p>
      </form>

      {resetOpen && (
        <div
          className="modal-backdrop open"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setResetOpen(false);
          }}
        >
          <div className="modal-dialog">
            <div className="modal-head">
              <h2 className="modal-title">Reset Password</h2>
              <button
                type="button"
                className="modal-close"
                aria-label="Close"
                onClick={() => setResetOpen(false)}
              >
                &times;
              </button>
            </div>
            <p className="modal-desc" style={{ marginBottom: "14px" }}>
              Enter your email address and we will send you a password reset link.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setResetOpen(false);
                setResetEmail("");
                showToast("Password reset link sent to your email.");
              }}
            >
              <label className="field">
                <span>Email Address</span>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="btn line" onClick={() => setResetOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn">
                  Send Reset Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
