// server/index.js
import express from "express";
import http from "node:http";
import cors from "cors";
import { Server } from "socket.io";
import { registerRoomHandlers } from "./socketHandlers/roomHandlers.js";
import { registerDmHandlers } from "./socketHandlers/dmHandlers.js";

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

const app = express();
app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json({ limit: "2mb" })); // headroom for pasted images on REST routes, if added later

app.get("/health", (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

const httpServer = http.createServer(app);

const io = new Server(httpServer, {
  cors: { origin: CLIENT_ORIGIN, methods: ["GET", "POST"] },
  maxHttpBufferSize: 5 * 1024 * 1024, // allow pasted/dragged images over the socket
});

const chatNamespace = io.of("/chat");
const dmNamespace = io.of("/dm");

chatNamespace.on("connection", (socket) => {
  registerRoomHandlers(io, socket);
});

dmNamespace.on("connection", (socket) => {
  registerDmHandlers(io, socket);
});

httpServer.listen(PORT, () => {
  console.log(`Chat server listening on http://localhost:${PORT}`);
  console.log(`Allowing client origin: ${CLIENT_ORIGIN}`);
});
