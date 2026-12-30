import { useEffect, useState } from "react";

export default function AddressModal({ open, existing, defaultUser, onClose, onSave }) {
  const [name, setName] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [zip, setZip] = useState("");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(existing ? existing.name : defaultUser?.name || "");
    setStreet(existing ? existing.street : "");
    setCity(existing ? existing.city : "");
    setZip(existing ? existing.zip : "");
    setPhone(existing ? existing.phone || "" : defaultUser?.phone || "");
  }, [open, existing, defaultUser]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        street: street.trim(),
        city: city.trim(),
        zip: zip.trim(),
        phone: phone.trim()
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop open"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-head">
          <h2 className="modal-title">{existing ? "Edit Address" : "Add New Address"}</h2>
          <button type="button" className="modal-close" aria-label="Close" onClick={onClose}>
            &times;
          </button>
        </div>
        <form onSubmit={handleSubmit} style={{ marginTop: "12px" }}>
          <label className="field">
            <span>Full Name</span>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            <span>Street Address</span>
            <input type="text" required value={street} onChange={(e) => setStreet(e.target.value)} />
          </label>
          <div className="form-grid">
            <label className="field">
              <span>City</span>
              <input type="text" required value={city} onChange={(e) => setCity(e.target.value)} />
            </label>
            <label className="field">
              <span>PIN / Postal Code</span>
              <input type="text" required value={zip} onChange={(e) => setZip(e.target.value)} />
            </label>
          </div>
          <label className="field">
            <span>Phone Number</span>
            <input type="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <div className="modal-actions">
            <button type="button" className="btn line" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn" disabled={saving}>
              {saving ? "Saving..." : "Save Address"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
