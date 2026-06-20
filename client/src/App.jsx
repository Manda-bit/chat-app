// src/App.jsx
import { useEffect, useState } from "react";
import { useChatStore } from "./store/useChatStore.js";
import { useSocket } from "./hooks/useSocket.js";
import { connectIdentity } from "./lib/actions.js";
import LoginScreen from "./components/LoginScreen.jsx";
import Sidebar from "./components/Sidebar/Sidebar.jsx";
import ChatWindow from "./components/ChatWindow/ChatWindow.jsx";
import DMWindow from "./components/DMWindow/DMWindow.jsx";

const SESSION_KEY = "chatter:identity";

export default function App() {
  const { currentUser, setCurrentUser, view, connectionError } = useChatStore();
  const [hydrated, setHydrated] = useState(false);

  useSocket();

  // Restore identity from sessionStorage on refresh, then reconnect.
  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) {
      const identity = JSON.parse(saved);
      setCurrentUser(identity);
      connectIdentity(identity.username, identity.color);
    }
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleJoin(username, color) {
    const identity = { username, color };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(identity));
    setCurrentUser(identity);
    connectIdentity(username, color);
  }

  if (!hydrated) return null;

  if (!currentUser) {
    return <LoginScreen onJoin={handleJoin} />;
  }

  return (
    <div className="app-layout">
      {connectionError && <div className="connection-banner">{connectionError}</div>}
      <Sidebar />
      {view === "dm" ? <DMWindow /> : <ChatWindow />}
    </div>
  );
}
