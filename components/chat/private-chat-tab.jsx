"use client";

import { useState, useEffect, useRef } from "react";
import { MessageCircle, Send } from "lucide-react";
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
  const messagesEndRef = useRef(null);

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
      <div className="bg-gradient-to-b from-slate-800 to-slate-900/80 border-b border-slate-700/30 px-4 py-3 flex items-center justify-between">
        <h2 className="font-bold text-xl text-white">Private Messages</h2>
      </div>

      {/* Messages - Scrollable */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <div className="bg-slate-800/50 rounded-full p-4 mb-3">
              <MessageCircle size={40} className="text-slate-600" />
            </div>
            <p className="text-slate-400 text-sm font-semibold">
              No messages yet
            </p>
            <p className="text-slate-500 text-xs mt-1">
              Start the conversation!
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.uid === user?.id ? "justify-end" : "justify-start"
              } animate-fade-in`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2.5 rounded-xl text-sm break-words shadow-md ${
                  msg.uid === user?.id
                    ? "bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-br-none"
                    : "bg-slate-700/60 text-slate-100 rounded-bl-none border border-slate-600/30"
                }`}
              >
                {msg.uid !== user?.id && (
                  <p className="text-xs font-semibold text-slate-300 mb-1 opacity-80">
                    {msg.from}
                  </p>
                )}
                <p className="leading-snug">{msg.text}</p>
                <p className={`text-xs mt-1 ${
                  msg.uid === user?.id
                    ? "opacity-70"
                    : "opacity-60"
                }`}>
                  {msg.time}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar - Chat Tab Style */}
      <div className="px-3 sm:px-4 py-2 sm:py-3 border-t border-slate-700/30 flex gap-2 items-center bg-slate-900/50 shrink-0">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) =>
            e.key === "Enter" && !e.shiftKey && sendMessage()
          }
          placeholder="Type a message..."
          className="flex-1 px-4 py-2.5 bg-slate-800 border border-slate-700/50 rounded-full text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
        />
        <button
          onClick={sendMessage}
          disabled={sending || !input.trim()}
          className="min-w-[36px] w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white flex items-center justify-center active:scale-95 transition-all shrink-0"
        >
          <Send size={15} />
        </button>
      </div>
    </div>
  );
}
