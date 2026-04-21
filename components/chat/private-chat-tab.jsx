"use client";

import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";
import {
  collection,
  query,
  limitToLast,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  where,
  serverTimestamp,
} from "firebase/firestore";

// Helper to check if db is valid Firestore instance
const isValidDb = (database) => {
  return database && typeof database === 'object' && database !== null;
};

export default function PrivateChatTab({ user, db }) {
  // Return loading state if db is not ready
  if (!isValidDb(db) || typeof db !== "object") {
    return (
      <div className="flex-1 flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-slate-400">Loading private messages...</p>
        </div>
      </div>
    );
  }

  const [selectedUser, setSelectedUser] = useState(null);
  const [privateChats, setPrivateChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const messagesEndRef = useRef(null);

  // Load all users for selection
  useEffect(() => {
    if (!user?.id) return;
    if (!db) {
      console.error('Firestore db is not initialized');
      return;
    }
    try {
      const usersRef = collection(db, "users");
      const unsub = onSnapshot(
        query(usersRef, where("status", "!=", "denied")),
        (snap) => {
          try {
            const data = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .filter((u) => u.id !== user.id && u.status !== "pending" && u.status !== "denied")
              .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
            setAllUsers(data);
          } catch (e) {
            console.error("Error processing users snapshot:", e);
          }
        },
        (error) => console.error("Users listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from users:", e);
        }
      };
    } catch (error) {
      console.error("Error loading users:", error);
      return () => {};
    }
  }, [user?.id, db]);

  // Load private chats for current user
  useEffect(() => {
    if (!user?.id) return;
    if (!db) {
      console.error('Firestore db is not initialized');
      return;
    }
    try {
      const privateChatsRef = collection(db, "private_chats");
      const unsub = onSnapshot(
        query(
          privateChatsRef,
          where("participants", "array-contains", user.id)
        ),
        (snap) => {
          try {
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (b.lastMessageAt?.seconds || 0) - (a.lastMessageAt?.seconds || 0));
            setPrivateChats(data);
          } catch (e) {
            console.error("Error processing private chats snapshot:", e);
          }
        },
        (error) => console.error("Private chats listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from private chats:", e);
        }
      };
    } catch (error) {
      console.error("Error loading private chats:", error);
      return () => {};
    }
  }, [user?.id, db]);

  // Load messages for selected user
  useEffect(() => {
    if (!selectedUser || !user?.id) {
      setMessages([]);
      return;
    }
    if (!db) {
      console.error('Firestore db is not initialized');
      return;
    }

    try {
      const chatId = [user.id, selectedUser.id].sort().join("_");
      const messagesRef = collection(db, "private_messages", chatId, "messages");
      const unsub = onSnapshot(
        query(messagesRef, orderBy('ts', 'desc'), limitToLast(100)),
        (snap) => {
          try {
            const msgs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            msgs.sort((a, b) => (a.ts?.seconds || 0) - (b.ts?.seconds || 0));
            setMessages(msgs);
          } catch (e) {
            console.error("Error processing messages snapshot:", e);
          }
        },
        (error) => console.error("Messages listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from messages:", e);
        }
      };
    } catch (error) {
      console.error("Error loading messages:", error);
      return () => {};
    }
  }, [selectedUser, user?.id, db]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || !selectedUser || !user?.id) {
      return;
    }
    if (!db) {
      console.error('Firestore db is not initialized');
      return;
    }

    setSending(true);
    const chatId = [user.id, selectedUser.id].sort().join("_");

    try {
      if (!db) throw new Error("Firestore db not available");
      // Add message
      await addDoc(
        collection(db, "private_messages", chatId, "messages"),
        {
          from: user.name,
          uid: user.id,
          text: input.trim(),
          ts: serverTimestamp(),
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
        }
      );

      // Update or create chat metadata
      const chatDocRef = doc(db, "private_chats", chatId);
      await updateDoc(chatDocRef, {
        participants: [user.id, selectedUser.id],
        lastMessage: input.trim(),
        lastMessageFrom: user.name,
        lastMessageAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(async (err) => {
        if (err.code === "not-found") {
          await addDoc(collection(db, "private_chats"), {
            id: chatId,
            participants: [user.id, selectedUser.id],
            participantNames: [user.name, selectedUser.name],
            lastMessage: input.trim(),
            lastMessageFrom: user.name,
            lastMessageAt: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      setInput("");
    } catch (err) {
      console.error("Error sending message:", err);
    }
    setSending(false);
  };

  return (
    <div className="flex-1 overflow-hidden bg-slate-900 flex flex-col">
      {/* Header */}
      <div className="bg-slate-800 border-b border-slate-700/30 px-4 py-3 flex items-center justify-between">
        <h2 className="font-bold text-xl text-white">Messages</h2>
        {selectedUser && (
          <button
            onClick={() => setSelectedUser(null)}
            className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
          >
            <X size={20} className="text-slate-400 hover:text-white" />
          </button>
        )}
      </div>

      {!selectedUser ? (
        // User Selection View - Simplified
        <div className="flex-1 overflow-y-auto p-2">
          {allUsers.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-slate-400 text-sm">No users available</p>
            </div>
          ) : (
            allUsers.map((u) => (
              <button
                key={u.id}
                onClick={() => setSelectedUser(u)}
                className="w-full flex items-center gap-3 p-3 rounded hover:bg-slate-800 transition-colors text-left focus:outline-none"
              >
                <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {u.avatar ? (
                    <img
                      src={u.avatar}
                      alt={u.name}
                      className="w-full h-full object-cover rounded-full"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    u.name?.slice(0, 1).toUpperCase() || "U"
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-100 text-sm font-medium truncate">
                    {u.name || "User"}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        // Chat View - Simplified
        <>
          {/* Chat Header with Selected User */}
          <div className="px-4 py-3 border-b border-slate-700/30 bg-slate-900/50 flex items-center justify-between">
            <p className="text-slate-100 font-semibold text-sm">{selectedUser.name}</p>
            <button
              onClick={() => setSelectedUser(null)}
              className="p-2 hover:bg-slate-700/50 rounded-lg transition-colors"
            >
              <X size={20} className="text-slate-400 hover:text-white" />
            </button>
          </div>

          {/* Messages - Scrollable */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            {messages.length === 0 ? (
              <div className="text-slate-400 text-sm">No messages yet. Start the conversation!</div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.uid === user?.id ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`px-3 py-2 rounded-lg text-sm break-words max-w-xs ${
                      msg.uid === user?.id
                        ? "bg-blue-600 text-white"
                        : "bg-slate-700 text-slate-100"
                    }`}
                  >
                    {msg.uid !== user?.id && (
                      <p className="text-xs opacity-70 mb-1">{msg.from}</p>
                    )}
                    <p>{msg.text}</p>
                    <p className="text-xs opacity-60 mt-1">{msg.time}</p>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <div className="px-4 py-3 border-t border-slate-700/30 flex gap-2 items-center bg-slate-900/50 shrink-0">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) =>
                e.key === "Enter" && !e.shiftKey && sendMessage()
              }
              placeholder="Type a message..."
              className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700/50 rounded text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
            <button
              onClick={sendMessage}
              disabled={sending || !input.trim()}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm rounded transition-all"
            >
              Send
            </button>
          </div>
        </>
      )}
    </div>
  );
}
