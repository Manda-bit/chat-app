// src/components/Message/MessageItem.jsx
import { useState } from "react";
import EmojiPicker from "./EmojiPicker.jsx";
import Reactions from "./Reactions.jsx";

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function MessageItem({
  message,
  isOwn,
  showHeader,
  onToggleReaction,
  onUsernameClick,
  currentUsername,
}) {
  const [showPicker, setShowPicker] = useState(false);

  if (message.type === "system") {
    return <div className="system-message">{message.text}</div>;
  }

  return (
    <div
      className={`message-row ${isOwn ? "own" : ""} ${
        showHeader ? "with-header" : "grouped"
      }`}
      onMouseLeave={() => setShowPicker(false)}
    >
      {showHeader && !isOwn && (
        <span className="avatar" style={{ background: message.color }}>
          {message.username[0].toUpperCase()}
        </span>
      )}
      {!showHeader && !isOwn && <span className="avatar-spacer" />}

      <div className="message-content">
        {showHeader && (
          <div className="message-meta">
            <button
              className="message-username"
              onClick={() => onUsernameClick?.(message.username)}
              disabled={!onUsernameClick}
            >
              {isOwn ? "You" : message.username}
            </button>
            <span className="message-time">{formatTime(message.ts)}</span>
          </div>
        )}

        <div className="bubble-stack">
          <div className={`bubble ${isOwn ? "sent" : "received"}`}>
            {message.image && (
              <img
                className="message-image"
                src={message.image}
                alt="shared attachment"
              />
            )}
            {message.text && <span>{message.text}</span>}
            {message.pending && <span className="pending-dot">●</span>}
            {!showHeader && (
              <span className="hover-time">{formatTime(message.ts)}</span>
            )}
          </div>

          {message.failed && (
            <span className="failed-note">⚠ {message.error || "Failed to send"}</span>
          )}

          {onToggleReaction && (
            <Reactions
              reactions={message.reactions}
              currentUsername={currentUsername}
              onToggle={(emoji) => onToggleReaction(message.id, emoji)}
            />
          )}
        </div>

        {onToggleReaction && (
          <button
            className="react-trigger"
            onClick={() => setShowPicker((s) => !s)}
            aria-label="Add reaction"
          >
            🙂
          </button>
        )}
        {showPicker && (
          <EmojiPicker
            onPick={(emoji) => {
              onToggleReaction(message.id, emoji);
              setShowPicker(false);
            }}
          />
        )}
      </div>
    </div>
  );
}
