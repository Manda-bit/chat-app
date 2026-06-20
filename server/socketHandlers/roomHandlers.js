// server/socketHandlers/roomHandlers.js
import { nanoid } from "nanoid";
import {
  listPublicRooms,
  getRoom,
  createRoom,
  checkRoomPassword,
  addRoomMessage,
  getRoomMessages,
  addReaction,
  upsertUser,
  setUserOffline,
  listUsers,
} from "../state/store.js";
import { sanitize } from "../utils/sanitize.js";
import { rateLimiter } from "../utils/rateLimiter.js";

// socketId -> { username, color, roomId }
const connections = new Map();
// roomId -> Set<socketId> currently typing
const typingByRoom = new Map();

function broadcastPresence(io) {
  io.of("/chat").emit("room_users_update", { users: listUsers() });
}

function broadcastRoomList(io) {
  io.of("/chat").emit("room_list", { rooms: listPublicRooms() });
}

function leaveCurrentRoom(io, socket) {
  const conn = connections.get(socket.id);
  if (!conn || !conn.roomId) return;
  const room = getRoom(conn.roomId);
  if (room) {
    room.members.delete(conn.username);
    const sysMsg = {
      id: nanoid(),
      type: "system",
      text: `${conn.username} left the room`,
      ts: Date.now(),
    };
    addRoomMessage(room.id, sysMsg);
    socket.to(room.id).emit("message_received", { roomId: room.id, message: sysMsg });
    socket.leave(room.id);
    io.of("/chat").to(room.id).emit("room_member_count", {
      roomId: room.id,
      memberCount: room.members.size,
    });
  }
  conn.roomId = null;
  broadcastRoomList(io);
}

export function registerRoomHandlers(io, socket) {
  socket.on("identify", ({ username, color }) => {
    upsertUser(username, color);
    connections.set(socket.id, { username, color, roomId: null });
    socket.emit("room_list", { rooms: listPublicRooms() });
    broadcastPresence(io);
  });

  socket.on("create_room", ({ name, password }, cb) => {
    if (!name || !name.trim()) {
      return cb?.({ ok: false, error: "Room name is required." });
    }
    const room = createRoom(sanitize(name.trim()), password?.trim() || null);
    broadcastRoomList(io);
    cb?.({ ok: true, room: { id: room.id, name: room.name, hasPassword: room.hasPassword } });
  });

  socket.on("join_room", ({ roomId, password }, cb) => {
    const conn = connections.get(socket.id);
    if (!conn) return cb?.({ ok: false, error: "Not identified yet." });

    const room = getRoom(roomId);
    if (!room) return cb?.({ ok: false, error: "Room not found." });
    if (!checkRoomPassword(room, password)) {
      return cb?.({ ok: false, error: "Incorrect password." });
    }

    leaveCurrentRoom(io, socket);

    socket.join(room.id);
    room.members.set(conn.username, {
      id: socket.id,
      username: conn.username,
      color: conn.color,
    });
    conn.roomId = room.id;

    const sysMsg = {
      id: nanoid(),
      type: "system",
      text: `${conn.username} joined the room`,
      ts: Date.now(),
    };
    addRoomMessage(room.id, sysMsg);
    socket.to(room.id).emit("message_received", { roomId: room.id, message: sysMsg });

    io.of("/chat").to(room.id).emit("room_member_count", {
      roomId: room.id,
      memberCount: room.members.size,
    });
    broadcastRoomList(io);

    cb?.({
      ok: true,
      room: { id: room.id, name: room.name, hasPassword: room.hasPassword },
      messages: getRoomMessages(room.id),
      memberCount: room.members.size,
    });
  });

  socket.on("leave_room", () => {
    leaveCurrentRoom(io, socket);
  });

  socket.on("send_message", ({ roomId, text, image, clientId }, cb) => {
    const conn = connections.get(socket.id);
    if (!conn || conn.roomId !== roomId) {
      return cb?.({ ok: false, clientId, error: "You are not in this room." });
    }
    if (!rateLimiter.allow(socket.id)) {
      return cb?.({ ok: false, clientId, error: "Slow down — you're sending messages too fast." });
    }
    const cleanText = text ? sanitize(text).slice(0, 4000) : "";
    if (!cleanText && !image) {
      return cb?.({ ok: false, clientId, error: "Message is empty." });
    }

    const message = {
      id: nanoid(),
      type: "message",
      username: conn.username,
      color: conn.color,
      text: cleanText,
      image: image || null, // data URL, demo-only (in-memory)
      ts: Date.now(),
    };
    addRoomMessage(roomId, message);
    io.of("/chat").to(roomId).emit("message_received", { roomId, message });
    cb?.({ ok: true, clientId, message });
  });

  socket.on("typing_start", ({ roomId }) => {
    const conn = connections.get(socket.id);
    if (!conn || conn.roomId !== roomId) return;
    const set = typingByRoom.get(roomId) || new Set();
    set.add(conn.username);
    typingByRoom.set(roomId, set);
    socket.to(roomId).emit("user_typing", { roomId, username: conn.username });
  });

  socket.on("typing_stop", ({ roomId }) => {
    const conn = connections.get(socket.id);
    if (!conn) return;
    const set = typingByRoom.get(roomId);
    if (set) set.delete(conn.username);
    socket.to(roomId).emit("typing_stopped", { roomId, username: conn.username });
  });

  socket.on("add_reaction", ({ roomId, messageId, emoji }) => {
    const conn = connections.get(socket.id);
    if (!conn) return;
    const msg = addReaction(roomId, messageId, emoji, conn.username);
    if (msg) {
      io.of("/chat").to(roomId).emit("reaction_updated", {
        roomId,
        messageId,
        reactions: msg.reactions,
      });
    }
  });

  socket.on("disconnect", () => {
    const conn = connections.get(socket.id);
    if (conn) {
      leaveCurrentRoom(io, socket);
      setUserOffline(conn.username);
      connections.delete(socket.id);
      broadcastPresence(io);
    }
    rateLimiter.clear(socket.id);
  });
}
