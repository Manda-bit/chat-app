// src/components/Message/EmojiPicker.jsx
const EMOJIS = ["👍", "❤️", "😂", "😮", "😢"];

export default function EmojiPicker({ onPick }) {
  return (
    <div className="emoji-picker">
      {EMOJIS.map((emoji) => (
        <button
          key={emoji}
          className="emoji-option"
          onClick={() => onPick(emoji)}
          aria-label={`React with ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
