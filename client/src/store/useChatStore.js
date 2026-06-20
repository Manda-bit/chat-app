// src/store/useChatStore.js
import { create } from "zustand";

const AVATAR_COLORS = [
  "#5865F2", "#EB459E", "#57F287", "#FEE75C",
  "#ED4245", "#9B59B6", "#1ABC9C", "#E67E22",
];

export function randomColor() {
  return AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
}

export const useChatStore = create((set, get) => ({
  // identity
  currentUser: null, // { username, color }

  // rooms
  rooms: [],
  currentRoom: null, // { id, name, hasPassword }
  messagesByRoom: {}, // roomId -> message[]
  typingByRoom: {}, // roomId -> Set<username>

  // presence
  onlineUsers: [], // [{ username, color, online, lastSeen }]

  // DMs
  dmPeers: [], // usernames with at least one message exchanged
  dmMessages: {}, // username -> message[]
  unreadDmCounts: {}, // username -> count
  activeDmUser: null,
  dmTypingUser: null,

  // UI
  view: "room", // "room" | "dm"
  mobileSidebarOpen: false,
  connectionError: null,

  setCurrentUser: (user) => set({ currentUser: user }),
  setConnectionError: (err) => set({ connectionError: err }),
  toggleMobileSidebar: () =>
    set((s) => ({ mobileSidebarOpen: !s.mobileSidebarOpen })),
  closeMobileSidebar: () => set({ mobileSidebarOpen: false }),

  setRooms: (rooms) => set({ rooms }),
  setRoomMemberCount: (roomId, memberCount) =>
    set((s) => ({
      rooms: s.rooms.map((r) =>
        r.id === roomId ? { ...r, memberCount } : r
      ),
    })),

  enterRoom: (room, messages) =>
    set({
      currentRoom: room,
      view: "room",
      activeDmUser: null,
      messagesByRoom: { ...get().messagesByRoom, [room.id]: messages },
      mobileSidebarOpen: false,
    }),

  leaveRoom: () => set({ currentRoom: null }),

  addRoomMessage: (roomId, message) =>
    set((s) => {
      const existing = s.messagesByRoom[roomId] || [];
      // reconcile optimistic message by clientId if present
      const idx = message.clientId
        ? existing.findIndex((m) => m.clientId === message.clientId)
        : -1;
      const next =
        idx !== -1
          ? existing.map((m, i) => (i === idx ? message : m))
          : [...existing, message];
      return { messagesByRoom: { ...s.messagesByRoom, [roomId]: next } };
    }),

  markRoomMessageFailed: (roomId, clientId, error) =>
    set((s) => ({
      messagesByRoom: {
        ...s.messagesByRoom,
        [roomId]: (s.messagesByRoom[roomId] || []).map((m) =>
          m.clientId === clientId ? { ...m, failed: true, error } : m
        ),
      },
    })),

  setRoomReactions: (roomId, messageId, reactions) =>
    set((s) => ({
      messagesByRoom: {
        ...s.messagesByRoom,
        [roomId]: (s.messagesByRoom[roomId] || []).map((m) =>
          m.id === messageId ? { ...m, reactions } : m
        ),
      },
    })),

  setUserTyping: (roomId, username, isTyping) =>
    set((s) => {
      const set_ = new Set(s.typingByRoom[roomId] || []);
      isTyping ? set_.add(username) : set_.delete(username);
      return { typingByRoom: { ...s.typingByRoom, [roomId]: set_ } };
    }),

  setOnlineUsers: (users) => set({ onlineUsers: users }),

  openDmWith: (username, messages) =>
    set((s) => ({
      view: "dm",
      currentRoom: null,
      activeDmUser: username,
      dmMessages: { ...s.dmMessages, [username]: messages },
      dmPeers: s.dmPeers.includes(username)
        ? s.dmPeers
        : [...s.dmPeers, username],
      mobileSidebarOpen: false,
    })),

  addDmMessage: (peerUsername, message) =>
    set((s) => {
      const existing = s.dmMessages[peerUsername] || [];
      const idx = message.clientId
        ? existing.findIndex((m) => m.clientId === message.clientId)
        : -1;
      const next =
        idx !== -1
          ? existing.map((m, i) => (i === idx ? message : m))
          : [...existing, message];
      return {
        dmMessages: { ...s.dmMessages, [peerUsername]: next },
        dmPeers: s.dmPeers.includes(peerUsername)
          ? s.dmPeers
          : [...s.dmPeers, peerUsername],
      };
    }),

  markDmMessageFailed: (peerUsername, clientId, error) =>
    set((s) => ({
      dmMessages: {
        ...s.dmMessages,
        [peerUsername]: (s.dmMessages[peerUsername] || []).map((m) =>
          m.clientId === clientId ? { ...m, failed: true, error } : m
        ),
      },
    })),

  setUnreadDmCounts: (counts) => set({ unreadDmCounts: counts }),
  setDmTypingUser: (username) => set({ dmTypingUser: username }),
}));
