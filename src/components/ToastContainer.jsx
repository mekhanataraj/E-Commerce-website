import { Link } from "react-router-dom";
import { useLuxe } from "../hooks/useLuxe";

export default function ToastContainer() {
  const { toasts } = useLuxe();

  return (
    <div id="luxe-toasts" className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div className="toast" key={t.id}>
          <span>{t.message}</span>
          {t.action && t.action.linkText && t.action.linkHref && (
            <Link to={t.action.linkHref}>{t.action.linkText}</Link>
          )}
        </div>
      ))}
    </div>
  );
}
