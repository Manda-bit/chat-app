// src/components/ChatWindow/MessageInput.jsx
import { useRef, useState } from "react";

const TYPING_STOP_DELAY = 2000;

export default function MessageInput({ onSend, onTypingStart, onTypingStop, placeholder }) {
  const [text, setText] = useState("");
  const [image, setImage] = useState(null); // data URL preview
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  function notifyTyping() {
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onTypingStart?.();
    }
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      onTypingStop?.();
    }, TYPING_STOP_DELAY);
  }

  function stopTypingNow() {
    clearTimeout(typingTimeoutRef.current);
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTypingStop?.();
    }
  }

  function readImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result);
    reader.readAsDataURL(file);
  }

  function handlePaste(e) {
    const file = Array.from(e.clipboardData.items)
      .find((item) => item.type.startsWith("image/"))
      ?.getAsFile();
    if (file) {
      e.preventDefault();
      readImageFile(file);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    readImageFile(e.dataTransfer.files?.[0]);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim() && !image) return;
    onSend({ text: text.trim(), image });
    setText("");
    setImage(null);
    stopTypingNow();
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      handleSubmit(e);
    }
  }

  return (
    <form
      className="message-input-bar"
      onSubmit={handleSubmit}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
    >
      {image && (
        <div className="image-preview">
          <img src={image} alt="upload preview" />
          <button type="button" onClick={() => setImage(null)}>
            ✕
          </button>
        </div>
      )}
      <div className="message-input-row">
        <textarea
          rows={1}
          value={text}
          placeholder={placeholder}
          onChange={(e) => {
            setText(e.target.value);
            notifyTyping();
          }}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          onBlur={stopTypingNow}
        />
        <button type="submit" className="send-btn" disabled={!text.trim() && !image}>
          Send
        </button>
      </div>
    </form>
  );
}
