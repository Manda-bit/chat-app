// src/components/Sidebar/JoinPasswordModal.jsx
import { useState } from "react";

export default function JoinPasswordModal({ room, onClose, onSubmit }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    const errMsg = await onSubmit(password);
    setSubmitting(false);
    if (errMsg) setError(errMsg);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2>Join {room.name}</h2>
        <p className="login-subtitle">This room is password-protected.</p>
        <label htmlFor="room-password">Password</label>
        <input
          id="room-password"
          type="password"
          autoFocus
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            setError("");
          }}
        />
        {error && <p className="login-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary-btn" disabled={submitting}>
            {submitting ? "Joining…" : "Join room"}
          </button>
        </div>
      </form>
    </div>
  );
}
