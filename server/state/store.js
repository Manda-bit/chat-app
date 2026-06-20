// server/state/store.js
//
// Single source of truth for all in-memory state. No database — everything
// here lives only as long as the Node process. See README.md "Known
// Limitations" for why that's an acceptable tradeoff for this app.

import { nanoid } from "nanoid";

const MAX_MESSAGES_PER_ROOM = 50;

/** roomId -> { id, name, hasPassword, passwordHash, members: Map<username, ChatUser>, messages: [] } */
const rooms = new Map();

/** username -> { username, color, online, lastSeen } */
const users = new Map();

/** dmKey (sorted "userA::userB") -> [{ id, from, to, text, image, ts }] */
const dmThreads = new Map();

/** username -> Set of usernames they have unread DMs from */
const unreadDms = new Map();

function seedRooms() {
  const defaults = ["General", "Tech", "Gaming", "Random"];
  for (const name of defaults) {
    const id = name.toLowerCase();
    rooms.set(id, {
      id,
      name,
      hasPassword: false,
      passwordHash: null,
      members: new Map(),
      messages: [],
    });
  }
}
seedRooms();

export function listPublicRooms() {
  return Array.from(rooms.values()).map((r) => ({
    id: r.id,
    name: r.name,
    hasPassword: r.hasPassword,
    memberCount: r.members.size,
  }));
}

export function getRoom(roomId) {
  return rooms.get(roomId) || null;
}

export function createRoom(name, password) {
  const id = `${name.toLowerCase().replace(/\s+/g, "-")}-${nanoid(5)}`;
  const room = {
    id,
    name,
    hasPassword: Boolean(password),
    passwordHash: password || null, // demo app: plain compare, no real auth
    members: new Map(),
    messages: [],
  };
  rooms.set(id, room);
  return room;
}

export function checkRoomPassword(room, password) {
  if (!room.hasPassword) return true;
  return room.passwordHash === password;
}

export function addRoomMessage(roomId, message) {
  const room = rooms.get(roomId);
  if (!room) return;
  room.messages.push(message);
  if (room.messages.length > MAX_MESSAGES_PER_ROOM) {
    room.messages.shift();
  }
}

export function getRoomMessages(roomId) {
  const room = rooms.get(roomId);
  return room ? room.messages : [];
}

export function addReaction(roomId, messageId, emoji, username) {
  const room = rooms.get(roomId);
  if (!room) return null;
  const msg = room.messages.find((m) => m.id === messageId);
  if (!msg) return null;
  msg.reactions = msg.reactions || {};
  msg.reactions[emoji] = msg.reactions[emoji] || [];
  const idx = msg.reactions[emoji].indexOf(username);
  if (idx === -1) {
    msg.reactions[emoji].push(username);
  } else {
    // toggle off
    msg.reactions[emoji].splice(idx, 1);
    if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
  }
  return msg;
}

export function upsertUser(username, color) {
  const existing = users.get(username);
  if (existing) {
    existing.online = true;
    existing.color = color || existing.color;
    return existing;
  }
  const user = { username, color, online: true, lastSeen: Date.now() };
  users.set(username, user);
  return user;
}

export function setUserOffline(username) {
  const user = users.get(username);
  if (user) {
    user.online = false;
    user.lastSeen = Date.now();
  }
}

export function listUsers() {
  return Array.from(users.values());
}

export function getUser(username) {
  return users.get(username) || null;
}

function dmKey(a, b) {
  return [a, b].sort().join("::");
}

export function addDmMessage(from, to, message) {
  const key = dmKey(from, to);
  const thread = dmThreads.get(key) || [];
  thread.push(message);
  dmThreads.set(key, thread);

  const unread = unreadDms.get(to) || new Set();
  unread.add(from);
  unreadDms.set(to, unread);
}

export function getDmThread(a, b) {
  return dmThreads.get(dmKey(a, b)) || [];
}

export function clearUnreadDm(username, fromUsername) {
  const unread = unreadDms.get(username);
  if (unread) unread.delete(fromUsername);
}

export function getUnreadDmCounts(username) {
  const unread = unreadDms.get(username);
  if (!unread) return {};
  const counts = {};
  for (const fromUser of unread) {
    counts[fromUser] = getDmThread(username, fromUser).filter(
      (m) => m.from === fromUser
    ).length;
  }
  return counts;
}

export function listDmPeers(username) {
  const peers = new Set();
  for (const key of dmThreads.keys()) {
    const [a, b] = key.split("::");
    if (a === username) peers.add(b);
    if (b === username) peers.add(a);
  }
  return Array.from(peers);
}

export { rooms, users };
