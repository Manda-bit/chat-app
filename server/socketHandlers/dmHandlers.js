// server/socketHandlers/dmHandlers.js
import { nanoid } from "nanoid";
import {
  addDmMessage,
  getDmThread,
  clearUnreadDm,
  getUnreadDmCounts,
  getUser,
} from "../state/store.js";
import { sanitize } from "../utils/sanitize.js";
import { rateLimiter } from "../utils/rateLimiter.js";

// username -> Set<socketId> (a user may have multiple tabs open)
const dmSockets = new Map();
// socketId -> username
const socketToUser = new Map();

function socketsFor(username) {
  return dmSockets.get(username) || new Set();
}

export function registerDmHandlers(io, socket) {
  socket.on("identify", ({ username }) => {
    socketToUser.set(socket.id, username);
    const set = dmSockets.get(username) || new Set();
    set.add(socket.id);
    dmSockets.set(username, set);
    socket.emit("dm_unread_update", { counts: getUnreadDmCounts(username) });
  });

  socket.on("open_dm_thread", ({ withUsername }, cb) => {
    const username = socketToUser.get(socket.id);
    if (!username) return cb?.({ ok: false, error: "Not identified yet." });
    clearUnreadDm(username, withUsername);
    cb?.({
      ok: true,
      messages: getDmThread(username, withUsername),
      peer: getUser(withUsername),
    });
    socket.emit("dm_unread_update", { counts: getUnreadDmCounts(username) });
  });

  socket.on("send_dm", ({ to, text, image, clientId }, cb) => {
    const from = socketToUser.get(socket.id);
    if (!from) return cb?.({ ok: false, clientId, error: "Not identified yet." });
    if (!rateLimiter.allow(`dm:${socket.id}`)) {
      return cb?.({ ok: false, clientId, error: "Slow down — you're sending messages too fast." });
    }
    const cleanText = text ? sanitize(text).slice(0, 4000) : "";
    if (!cleanText && !image) {
      return cb?.({ ok: false, clientId, error: "Message is empty." });
    }

    const message = {
      id: nanoid(),
      from,
      to,
      text: cleanText,
      image: image || null,
      ts: Date.now(),
    };
    addDmMessage(from, to, message);

    // deliver to all of the recipient's open tabs, if online
    for (const sid of socketsFor(to)) {
      io.of("/dm").to(sid).emit("dm_received", { message });
      io.of("/dm").to(sid).emit("dm_unread_update", { counts: getUnreadDmCounts(to) });
    }
    cb?.({ ok: true, clientId, message });
  });

  socket.on("dm_typing_start", ({ to }) => {
    const from = socketToUser.get(socket.id);
    if (!from) return;
    for (const sid of socketsFor(to)) {
      io.of("/dm").to(sid).emit("user_typing", { username: from });
    }
  });

  socket.on("dm_typing_stop", ({ to }) => {
    const from = socketToUser.get(socket.id);
    if (!from) return;
    for (const sid of socketsFor(to)) {
      io.of("/dm").to(sid).emit("typing_stopped", { username: from });
    }
  });

  socket.on("disconnect", () => {
    const username = socketToUser.get(socket.id);
    if (username) {
      const set = dmSockets.get(username);
      if (set) {
        set.delete(socket.id);
        if (set.size === 0) dmSockets.delete(username);
      }
    }
    socketToUser.delete(socket.id);
    rateLimiter.clear(`dm:${socket.id}`);
  });
}
