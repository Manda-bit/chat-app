// server/utils/rateLimiter.js
//
// Enforces "max 1 message per 500ms per user" by tracking the last accepted
// message timestamp per socket id.

const WINDOW_MS = 500;
const lastSentAt = new Map();

export const rateLimiter = {
  allow(socketId) {
    const now = Date.now();
    const last = lastSentAt.get(socketId) || 0;
    if (now - last < WINDOW_MS) return false;
    lastSentAt.set(socketId, now);
    return true;
  },
  clear(socketId) {
    lastSentAt.delete(socketId);
  },
};
