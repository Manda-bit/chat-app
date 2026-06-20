// src/components/ChatWindow/TypingIndicator.jsx
export default function TypingIndicator({ usernames }) {
  if (!usernames || usernames.length === 0) return <div className="typing-indicator-slot" />;

  const text =
    usernames.length === 1
      ? `${usernames[0]} is typing…`
      : usernames.length === 2
      ? `${usernames[0]} and ${usernames[1]} are typing…`
      : `${usernames.length} people are typing…`;

  return <div className="typing-indicator-slot">{text}</div>;
}
