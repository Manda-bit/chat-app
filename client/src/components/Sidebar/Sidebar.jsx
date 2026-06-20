// src/components/Sidebar/Sidebar.jsx
import { useState } from "react";
import { useChatStore } from "../../store/useChatStore.js";
import {
  createRoom,
  joinRoom,
  leaveRoom,
  openDmThread,
} from "../../lib/actions.js";
import CreateRoomModal from "./CreateRoomModal.jsx";
import JoinPasswordModal from "./JoinPasswordModal.jsx";

export default function Sidebar() {
  const {
    rooms,
    currentRoom,
    onlineUsers,
    dmPeers,
    unreadDmCounts,
    activeDmUser,
    currentUser,
    mobileSidebarOpen,
    closeMobileSidebar,
  } = useChatStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [joinTarget, setJoinTarget] = useState(null); // room pending password

  async function handleRoomClick(room) {
    if (currentRoom?.id === room.id) return;
    if (room.hasPassword) {
      setJoinTarget(room);
      return;
    }
    const res = await joinRoom(room.id);
    if (!res.ok) alert(res.error);
  }

  async function handleCreateRoom(name, password) {
    const res = await createRoom(name, password);
    if (res.ok) {
      setShowCreateModal(false);
      const joined = await joinRoom(res.room.id, password);
      if (!joined.ok) alert(joined.error);
    } else {
      alert(res.error);
    }
  }

  async function handlePasswordSubmit(password) {
    const res = await joinRoom(joinTarget.id, password);
    if (res.ok) {
      setJoinTarget(null);
    } else {
      return res.error;
    }
  }

  return (
    <>
      <aside className={`sidebar ${mobileSidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <span className="avatar" style={{ background: currentUser.color }}>
            {currentUser.username[0].toUpperCase()}
          </span>
          <span className="sidebar-username">{currentUser.username}</span>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">
            <span>Rooms</span>
            <button
              className="icon-btn"
              title="Create room"
              onClick={() => setShowCreateModal(true)}
            >
              +
            </button>
          </div>
          <ul className="room-list">
            {rooms.map((room) => (
              <li key={room.id}>
                <button
                  className={`room-item ${
                    currentRoom?.id === room.id ? "active" : ""
                  }`}
                  onClick={() => handleRoomClick(room)}
                >
                  <span className="room-hash">{room.hasPassword ? "🔒" : "#"}</span>
                  <span className="room-name">{room.name}</span>
                  <span className="room-count">{room.memberCount}</span>
                </button>
              </li>
            ))}
          </ul>
          {currentRoom && (
            <button className="leave-room-btn" onClick={() => leaveRoom()}>
              Leave {currentRoom.name}
            </button>
          )}
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">
            <span>Direct Messages</span>
          </div>
          <ul className="room-list">
            {dmPeers.length === 0 && (
              <li className="empty-hint">Click a username to start a DM.</li>
            )}
            {dmPeers.map((peer) => (
              <li key={peer}>
                <button
                  className={`room-item ${
                    activeDmUser === peer ? "active" : ""
                  }`}
                  onClick={() => openDmThread(peer)}
                >
                  <span className="dm-dot" />
                  <span className="room-name">{peer}</span>
                  {unreadDmCounts[peer] > 0 && (
                    <span className="unread-badge">{unreadDmCounts[peer]}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="sidebar-section online-section">
          <div className="sidebar-section-title">
            <span>Online — {onlineUsers.filter((u) => u.online).length}</span>
          </div>
          <ul className="user-list">
            {onlineUsers
              .filter((u) => u.username !== currentUser.username)
              .sort((a, b) => Number(b.online) - Number(a.online))
              .map((u) => (
                <li key={u.username}>
                  <button
                    className="user-item"
                    onClick={() => openDmThread(u.username)}
                  >
                    <span
                      className="avatar small"
                      style={{ background: u.color }}
                    >
                      {u.username[0].toUpperCase()}
                    </span>
                    <span className={u.online ? "" : "offline-name"}>
                      {u.username}
                    </span>
                    <span className={`presence-dot ${u.online ? "on" : "off"}`} />
                  </button>
                </li>
              ))}
          </ul>
        </div>
      </aside>
      {mobileSidebarOpen && (
        <div className="sidebar-backdrop" onClick={closeMobileSidebar} />
      )}

      {showCreateModal && (
        <CreateRoomModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateRoom}
        />
      )}
      {joinTarget && (
        <JoinPasswordModal
          room={joinTarget}
          onClose={() => setJoinTarget(null)}
          onSubmit={handlePasswordSubmit}
        />
      )}
    </>
  );
}
