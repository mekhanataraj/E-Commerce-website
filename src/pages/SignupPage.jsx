import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useLuxe } from "../hooks/useLuxe";

function normalizeRedirect(raw) {
  if (!raw) return "/account";
  if (raw === "checkout.html") return "/checkout";
  if (raw === "account.html") return "/account";
  return raw.startsWith("/") ? raw : `/${raw.replace(/\.html$/, "")}`;
}

export default function SignupPage() {
  const { signupUser, loginSocial, showToast } = useLuxe();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const rawRedirect = searchParams.get("redirect");
  const redirectTo = normalizeRedirect(rawRedirect);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "Create Account | LUXE.";
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await signupUser({ name: name.trim(), email: email.trim(), password });
      showToast("Account created! Welcome to LUXE.");
      navigate(redirectTo);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="box auth-card" id="signup-form" onSubmit={handleSubmit}>
      <h1>Create Account</h1>
      <p className="subtitle">Join LUXE today!</p>

      {error && (
        <p
          id="signup-error"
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
        <span>Full Name</span>
        <input
          type="text"
          id="signup-name"
          required
          placeholder="Jane Doe"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>

      <label className="field">
        <span>Email Address</span>
        <input
          type="email"
          id="signup-email"
          required
          placeholder="jane@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>

      <label className="field">
        <span>Password</span>
        <div className="pass-wrap">
          <input
            type={showPass ? "text" : "password"}
            id="signup-password"
            required
            minLength={6}
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            className="pass-toggle"
            id="toggle-signup-pass"
            onClick={() => setShowPass((p) => !p)}
          >
            {showPass ? "Hide" : "Show"}
          </button>
        </div>
      </label>

      <button type="submit" className="btn full" style={{ marginTop: "6px" }}>
        Sign Up
      </button>

      <div className="divider">Or continue with</div>

      <div className="social-row">
        <button
          type="button"
          className="btn line"
          id="google-signup"
          onClick={async () => {
            await loginSocial("john.doe@gmail.com", "John Doe");
            navigate(redirectTo);
          }}
        >
          Google
        </button>
        <button
          type="button"
          className="btn line"
          id="apple-signup"
          onClick={async () => {
            await loginSocial("john.doe@icloud.com", "John Doe");
            navigate(redirectTo);
          }}
        >
          Apple
        </button>
      </div>

      <p style={{ fontSize: "14px", color: "var(--grey)" }}>
        Have an account?{" "}
        <Link
          to={rawRedirect ? `/login?redirect=${encodeURIComponent(redirectTo)}` : "/login"}
          id="to-login-link"
          style={{ color: "var(--black)", fontWeight: 600, textDecoration: "underline" }}
        >
          Login
        </Link>
      </p>
    </form>
  );
}
