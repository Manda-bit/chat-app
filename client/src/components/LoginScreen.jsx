// src/components/LoginScreen.jsx
import { useState } from "react";
import { randomColor } from "../store/useChatStore.js";

const COLORS = [
  "#5865F2", "#EB459E", "#57F287", "#FEE75C",
  "#ED4245", "#9B59B6", "#1ABC9C", "#E67E22",
];

export default function LoginScreen({ onJoin }) {
  const [username, setUsername] = useState("");
  const [color, setColor] = useState(randomColor());
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) {
      setError("Pick a username to continue.");
      return;
    }
    if (trimmed.length > 20) {
      setError("Keep usernames under 20 characters.");
      return;
    }
    onJoin(trimmed, color);
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={handleSubmit}>
        <h1>Chatter</h1>
        <p className="login-subtitle">Pick a name and a color to join.</p>

        <label htmlFor="username">Username</label>
        <input
          id="username"
          autoFocus
          value={username}
          onChange={(e) => {
            setUsername(e.target.value);
            setError("");
          }}
          placeholder="e.g. Alice"
          maxLength={20}
        />

        <label>Avatar color</label>
        <div className="color-grid">
          {COLORS.map((c) => (
            <button
              type="button"
              key={c}
              className={`color-swatch ${color === c ? "selected" : ""}`}
              style={{ background: c }}
              aria-label={`Choose color ${c}`}
              onClick={() => setColor(c)}
            />
          ))}
        </div>

        <div className="login-preview">
          <span className="avatar" style={{ background: color }}>
            {username.trim() ? username.trim()[0].toUpperCase() : "?"}
          </span>
          <span>{username.trim() || "Your name"}</span>
        </div>

        {error && <p className="login-error">{error}</p>}

        <button type="submit" className="primary-btn">
          Join chat
        </button>
      </form>
    </div>
  );
}
