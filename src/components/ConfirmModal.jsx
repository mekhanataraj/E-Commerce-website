import { useEffect } from "react";
import { useLuxe } from "../hooks/useLuxe";

export default function ConfirmModal() {
  const { confirmState, closeConfirm } = useLuxe();

  useEffect(() => {
    if (!confirmState) return undefined;
    function onKeyDown(e) {
      if (e.key === "Escape") closeConfirm();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmState, closeConfirm]);

  if (!confirmState) return null;

  const {
    title,
    message,
    confirmText = "Confirm",
    cancelText = "Cancel",
    danger = false,
    isLogout = false,
    onConfirm
  } = confirmState;

  return (
    <div
      id="luxe-modal-backdrop"
      className="modal-backdrop open"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeConfirm();
      }}
    >
      <div className="modal-dialog" id="luxe-modal-dialog">
        <div className="modal-head">
          <div className={`modal-icon ${danger ? "danger" : ""}`}>
            {isLogout ? (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            ) : (
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            )}
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Close dialog"
            onClick={closeConfirm}
          >
            &times;
          </button>
        </div>
        <h2 className="modal-title">{title}</h2>
        <p className="modal-desc">{message}</p>
        <div className="modal-actions">
          <button
            type="button"
            className="btn line"
            id="luxe-confirm-cancel"
            onClick={closeConfirm}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn ${danger ? "danger" : ""}`}
            id="luxe-confirm-ok"
            onClick={() => {
              closeConfirm();
              if (typeof onConfirm === "function") onConfirm();
            }}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
