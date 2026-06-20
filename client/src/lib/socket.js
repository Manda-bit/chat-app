// src/lib/socket.js
import { io } from "socket.io-client";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:4000";

// autoConnect is false — we connect explicitly once the user has picked a
// username/color, so we never open a socket for an unidentified visitor.
export const chatSocket = io(`${SERVER_URL}/chat`, { autoConnect: false });
export const dmSocket = io(`${SERVER_URL}/dm`, { autoConnect: false });
