// src/components/DMWindow/DMWindow.jsx
import { useChatStore } from "../../store/useChatStore.js";
import { sendDirectMessage, dmTypingStart, dmTypingStop } from "../../lib/actions.js";
import { useAutoScroll } from "../../hooks/useAutoScroll.js";
import MessageList from "../Message/MessageList.jsx";
import MessageInput from "../ChatWindow/MessageInput.jsx";
import TypingIndicator from "../ChatWindow/TypingIndicator.jsx";

export default function DMWindow() {
  const {
    activeDmUser,
    dmMessages,
    currentUser,
    onlineUsers,
    dmTypingUser,
    toggleMobileSidebar,
  } = useChatStore();

  const messages = activeDmUser ? dmMessages[activeDmUser] || [] : [];
  const peer = onlineUsers.find((u) => u.username === activeDmUser);

  const { containerRef, handleScroll, showJumpToBottom, scrollToBottom } =
    useAutoScroll([messages.length, activeDmUser]);

  return (
    <div className="chat-window">
      <header className="chat-header">
        <button className="hamburger" onClick={toggleMobileSidebar}>☰</button>
        <span
          className="avatar small"
          style={{ background: peer?.color || "#5865F2" }}
        >
          {activeDmUser[0].toUpperCase()}
        </span>
        <h2>{activeDmUser}</h2>
        <span className={`presence-dot ${peer?.online ? "on" : "off"}`} />
      </header>

      <div className="message-list" ref={containerRef} onScroll={handleScroll}>
        <MessageList
          messages={messages}
          currentUsername={currentUser.username}
          getSender={(m) => m.from}
          getIsOwn={(m) => m.from === currentUser.username}
          getColor={(m) => (m.from === currentUser.username ? currentUser.color : peer?.color)}
        />
        {showJumpToBottom && (
          <button className="jump-to-bottom" onClick={() => scrollToBottom()}>
            New messages ↓
          </button>
        )}
      </div>

      <TypingIndicator usernames={dmTypingUser === activeDmUser ? [dmTypingUser] : []} />

      <MessageInput
        placeholder={`Message ${activeDmUser}`}
        onSend={({ text, image }) => sendDirectMessage(activeDmUser, { text, image })}
        onTypingStart={() => dmTypingStart(activeDmUser)}
        onTypingStop={() => dmTypingStop(activeDmUser)}
      />
    </div>
  );
}
