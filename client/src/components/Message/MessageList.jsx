// src/components/Message/MessageList.jsx
import MessageItem from "./MessageItem.jsx";

const GROUP_WINDOW_MS = 5 * 60 * 1000;

export default function MessageList({
  messages,
  currentUsername,
  getSender,
  getIsOwn,
  getColor,
  onToggleReaction,
  onUsernameClick,
}) {
  return (
    <>
      {messages.map((message, i) => {
        if (message.type === "system") {
          return <MessageItem key={message.id} message={message} />;
        }
        const prev = messages[i - 1];
        const sameSender =
          prev &&
          prev.type !== "system" &&
          getSender(prev) === getSender(message) &&
          message.ts - prev.ts < GROUP_WINDOW_MS;

        return (
          <MessageItem
            key={message.id}
            message={{
              ...message,
              username: getSender(message),
              color: getColor ? getColor(message) : message.color,
            }}
            isOwn={getIsOwn(message)}
            showHeader={!sameSender}
            currentUsername={currentUsername}
            onToggleReaction={onToggleReaction}
            onUsernameClick={onUsernameClick}
          />
        );
      })}
    </>
  );
}
