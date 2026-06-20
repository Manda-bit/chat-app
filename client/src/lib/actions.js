// src/lib/actions.js
import { nanoid } from "./nanoid.js";
import { chatSocket, dmSocket } from "./socket.js";
import { useChatStore } from "../store/useChatStore.js";

export function connectIdentity(username, color) {
  if (!chatSocket.connected) chatSocket.connect();
  if (!dmSocket.connected) dmSocket.connect();
  chatSocket.emit("identify", { username, color });
  dmSocket.emit("identify", { username });
}

export function createRoom(name, password) {
  return new Promise((resolve) => {
    chatSocket.emit("create_room", { name, password }, (res) => resolve(res));
  });
}

export function joinRoom(roomId, password) {
  return new Promise((resolve) => {
    chatSocket.emit("join_room", { roomId, password }, (res) => {
      if (res.ok) {
        useChatStore
          .getState()
          .enterRoom(res.room, res.messages, res.memberCount);
      }
      resolve(res);
    });
  });
}

export function leaveRoom() {
  chatSocket.emit("leave_room", {});
  useChatStore.getState().leaveRoom();
}

export function sendRoomMessage(roomId, { text, image }) {
  const clientId = nanoid();
  const { currentUser, addRoomMessage, markRoomMessageFailed } =
    useChatStore.getState();

  // optimistic UI: show immediately
  addRoomMessage(roomId, {
    id: clientId,
    clientId,
    type: "message",
    username: currentUser.username,
    color: currentUser.color,
    text,
    image: image || null,
    ts: Date.now(),
    pending: true,
  });

  chatSocket.emit(
    "send_message",
    { roomId, text, image, clientId },
    (res) => {
      if (res.ok) {
        addRoomMessage(roomId, { ...res.message, clientId });
      } else {
        markRoomMessageFailed(roomId, clientId, res.error);
      }
    }
  );
}

export function startTyping(roomId) {
  chatSocket.emit("typing_start", { roomId });
}

export function stopTyping(roomId) {
  chatSocket.emit("typing_stop", { roomId });
}

export function toggleReaction(roomId, messageId, emoji) {
  chatSocket.emit("add_reaction", { roomId, messageId, emoji });
}

export function openDmThread(username) {
  return new Promise((resolve) => {
    dmSocket.emit("open_dm_thread", { withUsername: username }, (res) => {
      if (res.ok) {
        useChatStore.getState().openDmWith(username, res.messages);
      }
      resolve(res);
    });
  });
}

export function sendDirectMessage(toUsername, { text, image }) {
  const clientId = nanoid();
  const { currentUser, addDmMessage, markDmMessageFailed } =
    useChatStore.getState();

  addDmMessage(toUsername, {
    id: clientId,
    clientId,
    from: currentUser.username,
    to: toUsername,
    text,
    image: image || null,
    ts: Date.now(),
    pending: true,
  });

  dmSocket.emit(
    "send_dm",
    { to: toUsername, text, image, clientId },
    (res) => {
      if (res.ok) {
        addDmMessage(toUsername, { ...res.message, clientId });
      } else {
        markDmMessageFailed(toUsername, clientId, res.error);
      }
    }
  );
}

export function dmTypingStart(toUsername) {
  dmSocket.emit("dm_typing_start", { to: toUsername });
}

export function dmTypingStop(toUsername) {
  dmSocket.emit("dm_typing_stop", { to: toUsername });
}
