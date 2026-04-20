"use client";

import { useState, useEffect } from "react";
import { MessageCircle, Search, X } from "lucide-react";
import {
  collection,
  query,
  limitToLast,
  orderBy,
  onSnapshot,
  addDoc,
  deleteDoc,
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
  const [allUsers, setAllUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  const excludedUsernames = new Set([
    "Abdallah Ikoba",
    "abigabajoram3",
    "alex Jun",
    "burgains bilbo",
    "BUSINGYE ADRA",
    "cedric99",
    "ellyjazmine",
    "Gnarl",
    "Harrison Zoora",
    "Horace",
    "Hussein Ali",
    "Kaganzi Solomon",
    "Kaihura Elly Morris",
    "Kateeba David",
    "KEEDI ISAAC",
    "Kent Mitch",
    "Kitara Promise",
    "Mopi",
    "Mukisa Sammy",
    "musabiret",
    "MUWANGUZI PETER",
    "nabanoba isabella",
    "Newton",
    "Patricia Nabikolo",
    "Paul",
    "Peter",
    "Pius_Begotten",
    "R4MS3Y",
    "Ssemakula Stuart",
    "Tenywa Ibrahim",
    "tinobetty398",
    "Winter Rhyl",
  ]);

  // Load all users
  useEffect(() => {
    if (!user?.id) return;
    if (!db) {
      console.error('Firestore db is not initialized');
      return;
    }
    
    try {
      const usersRef = collection(db, "users");
      return onSnapshot(
        usersRef,
        (snap) => {
          try {
            const users = snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .filter(
                (u) =>
                  u.id !== user?.id && u.status !== "denied" && u.status !== "pending" && !excludedUsernames.has(u.name)
              )
              .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
            setAllUsers(users);
          } catch (e) {
            console.error("Error processing users snapshot:", e);
          }
        },
        (error) => console.error("Users listener error:", error)
      );
    } catch (error) {
      console.error("Error loading users:", error);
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
      const chatId = [user.id, selectedUser.id].sort().join("__");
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

  const filteredUsers = allUsers.filter((u) =>
    (u.name || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  const sendMessage = async () => {
    if (!input.trim() || !selectedUser || !user?.id) {
      return;
    }
    if (!db) {
      console.error('Firestore db is not initialized');
      return;
    }

    setSending(true);
    const chatId = [user.id, selectedUser.id].sort().join("__");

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
    <div className="flex-1 overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 flex flex-col">
      {/* Header */}
      <div className="bg-gradient-to-b from-slate-800 to-slate-900/80 border-b border-slate-700/30 p-4">
        <h2 className="font-bold text-xl text-white mb-4">Private Messages</h2>
        
        {/* Search Bar */}
        <div className="relative mb-4">
          <Search size={16} className="absolute left-3 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Users List - Horizontal Scrollable */}
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
          {filteredUsers.length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-4">
              No users found
            </p>
          ) : (
            filteredUsers.map((u) => (
              <button
                key={u.id}
                onClick={() => setSelectedUser(u)}
                className={`flex-shrink-0 flex flex-col items-center gap-2 p-3 rounded-lg transition-all border ${
                  selectedUser?.id === u.id
                    ? "bg-blue-500/30 border-blue-500/50"
                    : "bg-slate-800/50 border-slate-700/30 hover:bg-slate-800 hover:border-slate-600"
                }`}
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold shadow-lg">
                  {u.photoURL ? (
                    <img src={u.photoURL} alt={u.name} className="w-full h-full rounded-full object-cover" />
                  ) : (
                    u.name?.slice(0, 1).toUpperCase()
                  )}
                </div>
                <p className="font-semibold text-white text-xs text-center max-w-[60px] truncate">
                  {u.name}
                </p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat View */}
      {selectedUser ? (
        <div className="flex-1 flex flex-col">
          {/* Chat Header */}
          <div className="bg-gradient-to-b from-slate-800 to-slate-900/80 border-b border-slate-700/30 p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white font-bold shadow-lg">
                {selectedUser.photoURL ? (
                  <img src={selectedUser.photoURL} alt={selectedUser.name} className="w-full h-full rounded-full object-cover" />
                ) : (
                  selectedUser.name?.slice(0, 1).toUpperCase()
                )}
              </div>
              <div>
                <p className="font-bold text-white text-lg">
                  {selectedUser.name}
                </p>
                <p className="text-xs text-slate-400">Private Chat</p>
              </div>
            </div>
            <button
              onClick={() => setSelectedUser(null)}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <X size={20} className="text-slate-300" />
            </button>
          </div>

          {/* Messages - Both Users' Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full">
                <MessageCircle size={40} className="text-slate-600 mb-3" />
                <p className="text-slate-400 text-sm">
                  No messages yet. Start the conversation!
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${
                    msg.uid === user?.id ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-xs px-4 py-3 rounded-lg ${
                      msg.uid === user?.id
                        ? "bg-blue-600 text-white rounded-br-none shadow-md"
                        : "bg-slate-700 text-slate-100 rounded-bl-none shadow-md"
                    }`}
                  >
                    {msg.uid !== user?.id && (
                      <p className="text-xs font-semibold text-slate-300 mb-1">
                        {msg.from}
                      </p>
                    )}
                    <p className="text-sm break-words">{msg.text}</p>
                    <p className="text-xs opacity-70 mt-2">{msg.time}</p>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Input */}
          <div className="p-4 border-t border-slate-700/30 bg-slate-900/50">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) =>
                  e.key === "Enter" && !e.shiftKey && sendMessage()
                }
                placeholder="Type a message..."
                className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={sendMessage}
                disabled={sending || !input.trim()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg text-white font-semibold transition-colors"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center">
          <MessageCircle size={64} className="text-slate-600 mb-4" />
          <p className="text-slate-400 text-lg font-semibold">
            Select a user to start a private chat
          </p>
          <p className="text-slate-500 text-sm mt-2">
            Choose from the users above to begin messaging
          </p>
        </div>
      )}
    </div>
  );
}
