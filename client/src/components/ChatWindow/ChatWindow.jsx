// src/components/ChatWindow/ChatWindow.jsx
import { useChatStore } from "../../store/useChatStore.js";
import {
  sendRoomMessage,
  startTyping,
  stopTyping,
  toggleReaction,
  openDmThread,
} from "../../lib/actions.js";
import { useAutoScroll } from "../../hooks/useAutoScroll.js";
import MessageList from "../Message/MessageList.jsx";
import MessageInput from "./MessageInput.jsx";
import TypingIndicator from "./TypingIndicator.jsx";

export default function ChatWindow() {
  const { currentRoom, messagesByRoom, typingByRoom, currentUser, toggleMobileSidebar } =
    useChatStore();

  const messages = currentRoom ? messagesByRoom[currentRoom.id] || [] : [];
  const typingUsers = currentRoom
    ? Array.from(typingByRoom[currentRoom.id] || []).filter(
        (u) => u !== currentUser.username
      )
    : [];

  const { containerRef, handleScroll, showJumpToBottom, scrollToBottom } =
    useAutoScroll([messages.length, currentRoom?.id]);

  if (!currentRoom) {
    return (
      <div className="chat-window empty-state">
        <button className="hamburger" onClick={toggleMobileSidebar}>☰</button>
        <div className="empty-state-content">
          <h2>Pick a room to start chatting</h2>
          <p>Or click a username in the sidebar to send a direct message.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-window">
      <header className="chat-header">
        <button className="hamburger" onClick={toggleMobileSidebar}>☰</button>
        <span className="room-hash">{currentRoom.hasPassword ? "🔒" : "#"}</span>
        <h2>{currentRoom.name}</h2>
      </header>

      <div className="message-list" ref={containerRef} onScroll={handleScroll}>
        <MessageList
          messages={messages}
          currentUsername={currentUser.username}
          getSender={(m) => m.username}
          getIsOwn={(m) => m.username === currentUser.username}
          onToggleReaction={(messageId, emoji) =>
            toggleReaction(currentRoom.id, messageId, emoji)
          }
          onUsernameClick={(username) => {
            if (username !== currentUser.username) openDmThread(username);
          }}
        />
        {showJumpToBottom && (
          <button className="jump-to-bottom" onClick={() => scrollToBottom()}>
            New messages ↓
          </button>
        )}
      </div>

      <TypingIndicator usernames={typingUsers} />

      <MessageInput
        placeholder={`Message #${currentRoom.name}`}
        onSend={({ text, image }) => sendRoomMessage(currentRoom.id, { text, image })}
        onTypingStart={() => startTyping(currentRoom.id)}
        onTypingStop={() => stopTyping(currentRoom.id)}
      />
    </div>
  );
}
