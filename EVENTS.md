# Socket Events Reference

Two Socket.io namespaces are used:

- `/chat` — rooms, messaging, typing, reactions, presence
- `/dm` — direct messages between two users

All payloads are plain JSON objects. Events with a callback (`cb`) use
Socket.io's ack pattern: `socket.emit("event", payload, (response) => {...})`.

## Namespace: `/chat`

### Client → Server

| Event | Payload | Ack response | Notes |
|---|---|---|---|
| `identify` | `{ username, color }` | — | Sent once right after connecting. Registers the user as online and triggers a `room_list` + presence broadcast. |
| `create_room` | `{ name, password? }` | `{ ok, room? , error? }` | Password is optional; omit for a public room. |
| `join_room` | `{ roomId, password? }` | `{ ok, room?, messages?, memberCount?, error? }` | Automatically leaves the previously joined room first. `messages` is the last 50 messages in the room. |
| `leave_room` | `{}` | — | Leaves the current room and broadcasts an updated member count. |
| `send_message` | `{ roomId, text?, image?, clientId }` | `{ ok, clientId, message? , error? }` | `clientId` lets the client reconcile its optimistic message. Rate-limited to 1 per 500ms per socket. `image` is a data URL. |
| `typing_start` | `{ roomId }` | — | Debounced client-side; server just relays. |
| `typing_stop` | `{ roomId }` | — | Sent after 2s of inactivity or on send. |
| `add_reaction` | `{ roomId, messageId, emoji }` | — | Toggles the emoji for the calling user (re-sending the same emoji removes it). |

### Server → Client

| Event | Payload | Notes |
|---|---|---|
| `room_list` | `{ rooms: [{ id, name, hasPassword, memberCount }] }` | Sent on identify and whenever rooms are created/joined/left. |
| `room_member_count` | `{ roomId, memberCount }` | |
| `message_received` | `{ roomId, message }` | `message.type` is `"message"` or `"system"`. |
| `room_users_update` | `{ users: [{ username, color, online, lastSeen }] }` | Global presence list. |
| `user_typing` | `{ roomId, username }` | |
| `typing_stopped` | `{ roomId, username }` | |
| `reaction_updated` | `{ roomId, messageId, reactions }` | `reactions` is `{ "👍": ["alice"], ... }`. |

## Namespace: `/dm`

### Client → Server

| Event | Payload | Ack response | Notes |
|---|---|---|---|
| `identify` | `{ username }` | — | Registers this socket for DM delivery; a user can have multiple tabs open. |
| `open_dm_thread` | `{ withUsername }` | `{ ok, messages, peer }` | Marks that thread's unread count as cleared. |
| `send_dm` | `{ to, text?, image?, clientId }` | `{ ok, clientId, message?, error? }` | Same optimistic-send pattern as room messages. |
| `dm_typing_start` | `{ to }` | — | |
| `dm_typing_stop` | `{ to }` | — | |

### Server → Client

| Event | Payload | Notes |
|---|---|---|
| `dm_received` | `{ message }` | Delivered to every open tab of the recipient. |
| `dm_unread_update` | `{ counts: { username: number } }` | Per-peer unread counts for the badge UI. |
| `user_typing` | `{ username }` | |
| `typing_stopped` | `{ username }` | |
