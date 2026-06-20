// src/components/Message/Reactions.jsx
export default function Reactions({ reactions, currentUsername, onToggle }) {
  const entries = Object.entries(reactions || {});
  if (entries.length === 0) return null;

  return (
    <div className="reactions-row">
      {entries.map(([emoji, usernames]) => (
        <button
          key={emoji}
          className={`reaction-pill ${
            usernames.includes(currentUsername) ? "mine" : ""
          }`}
          onClick={() => onToggle(emoji)}
          title={usernames.join(", ")}
        >
          {emoji} {usernames.length}
        </button>
      ))}
    </div>
  );
}
