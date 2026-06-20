// src/hooks/useSocket.js
import { useEffect } from "react";
import { chatSocket, dmSocket } from "../lib/socket.js";
import { useChatStore } from "../store/useChatStore.js";

/**
 * Registers every server -> client listener exactly once. Call this from
 * the top of App so the whole tree shares one subscription.
 */
export function useSocket() {
  const {
    setRooms,
    setRoomMemberCount,
    addRoomMessage,
    setRoomReactions,
    setUserTyping,
    setOnlineUsers,
    addDmMessage,
    setUnreadDmCounts,
    setDmTypingUser,
    setConnectionError,
  } = useChatStore();

  useEffect(() => {
    const onRoomList = ({ rooms }) => setRooms(rooms);
    const onMemberCount = ({ roomId, memberCount }) =>
      setRoomMemberCount(roomId, memberCount);
    const onMessage = ({ roomId, message }) => addRoomMessage(roomId, message);
    const onUsersUpdate = ({ users }) => setOnlineUsers(users);
    const onReaction = ({ roomId, messageId, reactions }) =>
      setRoomReactions(roomId, messageId, reactions);
    const onTyping = ({ roomId, username }) =>
      setUserTyping(roomId, username, true);
    const onTypingStopped = ({ roomId, username }) =>
      setUserTyping(roomId, username, false);
    const onConnectError = () =>
      setConnectionError(
        "Can't reach the chat server. Make sure the server is running."
      );
    const onConnect = () => setConnectionError(null);

    chatSocket.on("room_list", onRoomList);
    chatSocket.on("room_member_count", onMemberCount);
    chatSocket.on("message_received", onMessage);
    chatSocket.on("room_users_update", onUsersUpdate);
    chatSocket.on("reaction_updated", onReaction);
    chatSocket.on("user_typing", onTyping);
    chatSocket.on("typing_stopped", onTypingStopped);
    chatSocket.on("connect_error", onConnectError);
    chatSocket.on("connect", onConnect);

    return () => {
      chatSocket.off("room_list", onRoomList);
      chatSocket.off("room_member_count", onMemberCount);
      chatSocket.off("message_received", onMessage);
      chatSocket.off("room_users_update", onUsersUpdate);
      chatSocket.off("reaction_updated", onReaction);
      chatSocket.off("user_typing", onTyping);
      chatSocket.off("typing_stopped", onTypingStopped);
      chatSocket.off("connect_error", onConnectError);
      chatSocket.off("connect", onConnect);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onDmReceived = ({ message }) => {
      const { currentUser, activeDmUser } = useChatStore.getState();
      const peer =
        message.from === currentUser.username ? message.to : message.from;
      addDmMessage(peer, message);
    };
    const onUnreadUpdate = ({ counts }) => setUnreadDmCounts(counts);
    const onDmTyping = ({ username }) => setDmTypingUser(username);
    const onDmTypingStopped = () => setDmTypingUser(null);

    dmSocket.on("dm_received", onDmReceived);
    dmSocket.on("dm_unread_update", onUnreadUpdate);
    dmSocket.on("user_typing", onDmTyping);
    dmSocket.on("typing_stopped", onDmTypingStopped);

    return () => {
      dmSocket.off("dm_received", onDmReceived);
      dmSocket.off("dm_unread_update", onUnreadUpdate);
      dmSocket.off("user_typing", onDmTyping);
      dmSocket.off("typing_stopped", onDmTypingStopped);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
