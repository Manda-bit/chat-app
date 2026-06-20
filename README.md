# Chatter — Real-Time Chat App

A Discord-inspired real-time chat application built with **Express + Socket.io**
on the backend and **React + Zustand** on the frontend. No database — all
state (rooms, messages, presence) lives in server memory for the lifetime of
the process.

> 🔗 **Live demo:** not deployed — this is a local-only sandbox build. See
> *Local setup* below to run it on your machine in under a minute.

## Features

- **Identity-light login** — pick a username and an avatar color, no password.
  Identity is stored in `sessionStorage` and auto-reconnects on refresh.
- **Public rooms** — General, Tech, Gaming, Random, pre-created on server boot.
- **Create your own room**, optionally password-protected.
- **Real-time messaging** with sender avatar, name, timestamp, and consecutive
  messages from the same sender grouped together.
- **System messages** for joins/leaves.
- **Typing indicator** — "Alice is typing…", clears after 2s of inactivity.
- **Emoji reactions** (👍 ❤️ 😂 😮 😢) — hover a message, react, see counts.
- **Image sharing** — paste, drag-drop, or pick a file; preview before send.
- **Direct messages** — click any username to open a 1:1 conversation, with
  unread badges in the sidebar.
- **Online presence** — green dot for online users, grayed out when offline.
- **Optimistic UI** — your own messages render instantly and reconcile (or
  roll back with an error) once the server responds.
- **"New messages ↓"** button appears when you've scrolled up and new
  messages arrive below the fold.
- **Responsive** — sidebar collapses behind a hamburger toggle on mobile.

## Architecture

```
┌─────────────┐        socket.io / "/chat"        ┌──────────────────┐
│             │ ───────────────────────────────►  │                  │
│   React     │   join_room, send_message,        │   Express +      │
│   client    │   typing_start, add_reaction       │   Socket.io      │
│             │ ◄───────────────────────────────   │   server         │
│  (Zustand   │   message_received, room_list,     │                  │
│   store)    │   user_typing, reaction_updated    │  In-memory state:│
│             │                                    │  rooms, users,   │
│             │        socket.io / "/dm"           │  dm threads      │
│             │ ───────────────────────────────►   │  (state/store.js)│
│             │   send_dm, open_dm_thread           │                  │
│             │ ◄───────────────────────────────   │                  │
└─────────────┘   dm_received, dm_unread_update    └──────────────────┘
```

- Two Socket.io **namespaces** keep room traffic and DM traffic logically
  separate: `/chat` and `/dm`.
- `server/state/store.js` is the single source of truth in memory — rooms,
  their last 50 messages, online users, and DM threads.
- The client never talks to a REST API for chat data; everything is
  socket-driven, with ack callbacks (`cb`) used where the client needs a
  direct response (e.g. "did my message send?").

Full event-by-event contract: see [`EVENTS.md`](./EVENTS.md).

## Local setup

Requires Node.js 18+.

```bash
# 1. Start the server (default: http://localhost:4000)
cd server
npm install
npm start

# 2. In a second terminal, start the client (default: http://localhost:5173)
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in two different browser tabs (or browsers) to
chat with yourself across two identities. By default the client expects the
server at `http://localhost:4000` — override with a `VITE_SERVER_URL` env var
if you run the server elsewhere, and `CLIENT_ORIGIN` on the server if your
client runs somewhere other than `http://localhost:5173`.

## Known limitations

- **No persistence across server restarts.** Rooms, messages, reactions, and
  DM history all live in a few JS Maps inside `server/state/store.js`. Restart
  the process and it's a clean slate. **This is an intentional tradeoff**:
  the brief calls for an in-memory, no-database demo, and a single Node
  process with `Map`s is the simplest thing that can possibly work for that
  scope. The data model in `store.js` is deliberately isolated behind small
  functions (`addRoomMessage`, `getDmThread`, etc.) so swapping in Redis or
  Postgres later only touches that one file.
- **Single-instance only.** Because presence and room membership live in
  process memory, this can't be horizontally scaled behind a load balancer
  without adding a shared store (e.g. the Socket.io Redis adapter) — out of
  scope for this demo.
- **Room passwords are plain-text in memory**, compared directly rather than
  hashed. Fine for a no-auth demo; not something to carry into production.
- **Images are sent as base64 data URLs** over the socket (capped at a few MB
  by `maxHttpBufferSize`). Good enough for sharing screenshots in a demo;
  a real app would upload to object storage and send a URL instead.
- **Last 50 messages per room** are retained server-side — older history
  simply isn't available, by design, to keep memory bounded.
