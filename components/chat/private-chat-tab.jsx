

import { useState, useEffect, useRef } from "react";
import {
  collection,
  query,
  orderBy,
  limitToLast,
  onSnapshot,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

export default function PrivateChatTab({ user, db }) {
  const [allUsers, setAllUsers] = useState([]);
  const [privateChatUser, setPrivateChatUser] = useState(null);
  const [privateMessages, setPrivateMessages] = useState([]);
  const [input, setInput] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [threadMsg, setThreadMsg] = useState(null);
  const [showReactionPicker, setShowReactionPicker] = useState(null);
  const bottomRef = useRef();

  // DEBUG: Log props and state
  useEffect(() => {
    console.log("[PrivateChatTab] user:", user);
    console.log("[PrivateChatTab] db:", db);
    console.log("[PrivateChatTab] allUsers:", allUsers);
  }, [user, db, allUsers]);
  // Load all users except self
  useEffect(() => {
    if (!db || !user?.id) return;
    const unsub = onSnapshot(
      collection(db, "users"),
      (snap) => {
        setAllUsers(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((u) => u.id !== user.id && u.status !== "denied" && u.status !== "pending")
            .sort((a, b) => (a.name || "").localeCompare(b.name || ""))
        );
      }
    );
    return () => unsub();
  }, [db, user?.id]);

  // Listen to private messages
  useEffect(() => {
    if (!db || !privateChatUser || !user?.id) return;
    const chatId = [user.id, privateChatUser.id].sort().join("_");
    const unsub = onSnapshot(
      query(collection(db, "private_chats", chatId, "messages"), orderBy("ts", "asc"), limitToLast(100)),
      (snap) => {
        setPrivateMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }
    );
    return () => unsub();
  }, [db, privateChatUser, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [privateMessages, threadMsg]);

  // Send message
  const sendPrivateMessage = async () => {
    if (!db || !privateChatUser || !user?.id || !input.trim()) return;
    const chatId = [user.id, privateChatUser.id].sort().join("_");
    const msgData = {
      from: user.name,
      uid: user.id,
      avatar: user.avatar || "",
      text: input.trim(),
      ts: serverTimestamp(),
      replyTo: replyTo ? { id: replyTo.id, from: replyTo.from, text: replyTo.text } : null,
      threadRoot: threadMsg ? threadMsg.id : null,
      reactions: {},
    };
    await addDoc(collection(db, "private_chats", chatId, "messages"), msgData);
    setInput("");
    setReplyTo(null);
    setThreadMsg(null);
  };

  // Delete message
  const deleteMessage = async (msg) => {
    if (!db || msg.uid !== user.id) return;
    const chatId = [user.id, privateChatUser.id].sort().join("_");
    await deleteDoc(doc(db, "private_chats", chatId, "messages", msg.id));
  };

  // Add or remove reaction
  const toggleReaction = async (msg, emoji) => {
    if (!db) return;
    const chatId = [user.id, privateChatUser.id].sort().join("_");
    const reactions = { ...(msg.reactions || {}) };
    const users = reactions[emoji] || [];
    if (users.includes(user.id)) {
      reactions[emoji] = users.filter((u) => u !== user.id);
      if (reactions[emoji].length === 0) delete reactions[emoji];
    } else {
      reactions[emoji] = [...users, user.id];
    }
    await updateDoc(doc(db, "private_chats", chatId, "messages", msg.id), { reactions });
    setShowReactionPicker(null);
  };

  // Render
  return (
    <div className="flex-1 flex flex-col h-full bg-slate-900">
      {!privateChatUser ? (
        <div className="flex-1 overflow-y-auto p-4">
          <h2 className="text-lg font-bold mb-4 text-white">Start a Private Chat</h2>
          {/* DEBUG OUTPUT */}
          <div className="mb-4 p-2 bg-slate-800 text-xs text-white rounded">
            <div><b>user:</b> {JSON.stringify(user)}</div>
            <div><b>db:</b> {db ? 'OK' : 'null'}</div>
            <div><b>allUsers:</b> {JSON.stringify(allUsers)}</div>
          </div>
          {allUsers.length === 0 && (
            <div className="text-red-400 mb-2">No users found. Check your Firestore 'users' collection and rules.</div>
          )}
          {allUsers.map((u) => (
            <button
              key={u.id}
              onClick={() => setPrivateChatUser(u)}
              className="flex items-center gap-3 p-3 rounded hover:bg-slate-800 transition-colors w-full text-left mb-2"
            >
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
                {u.avatar ? <img src={u.avatar} alt={u.name} className="w-full h-full object-cover rounded-full" /> : u.name?.slice(0, 1).toUpperCase() || "U"}
              </div>
              <span className="text-white font-medium">{u.name || "User"}</span>
            </button>
          ))}
        </div>
      ) : threadMsg ? (
        // Thread view
        <div className="flex-1 flex flex-col h-full">
          <div className="flex items-center gap-2 p-3 border-b border-slate-700 bg-slate-800">
            <button onClick={() => setThreadMsg(null)} className="text-white">Back</button>
            <span className="text-white font-semibold">Thread</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            <div className="bg-slate-700 rounded-lg p-3 mb-2">
              <div className="font-bold text-white">{threadMsg.from}</div>
              <div className="text-white">{threadMsg.text}</div>
            </div>
            {privateMessages.filter((m) => m.threadRoot === threadMsg.id).map((m) => (
              <div key={m.id} className={`flex gap-2 ${m.uid === user?.id ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-xs ${m.uid === user?.id ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-100"} rounded-lg px-3 py-2`}>
                  <div className="text-xs opacity-70 mb-1">{m.from}</div>
                  <div>{m.text}</div>
                  <div className="flex gap-2 mt-1">
                    <button onClick={() => setReplyTo(m)} className="text-xs text-blue-300">Reply</button>
                    {m.uid === user?.id && <button onClick={() => deleteMessage(m)} className="text-xs text-red-400">Delete</button>}
                    <button onClick={() => setShowReactionPicker(m.id)} className="text-xs text-yellow-400">😊</button>
                    {showReactionPicker === m.id && (
                      <div className="absolute bg-white rounded shadow p-1 flex gap-1 z-10">
                        {["👍","😂","😮","😢","❤️"].map((emoji) => (
                          <button key={emoji} onClick={() => toggleReaction(m, emoji)}>{emoji}</button>
                        ))}
                      </div>
                    )}
                  </div>
                  {m.reactions && Object.keys(m.reactions).length > 0 && (
                    <div className="flex gap-1 mt-1">
                      {Object.entries(m.reactions).map(([emoji, users]) => (
                        <span key={emoji} className="text-lg">
                          {emoji} <span className="text-xs">{users.length}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="p-3 border-t border-slate-700 bg-slate-800 flex gap-2">
            {replyTo && (
              <div className="bg-slate-600 text-white rounded px-2 py-1 mr-2 flex items-center">
                Replying to: {replyTo.text}
                <button onClick={() => setReplyTo(null)} className="ml-2 text-xs">✕</button>
              </div>
            )}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  sendPrivateMessage();
                }
              }}
              placeholder="Type a reply..."
              className="flex-1 px-3 py-2 rounded bg-slate-700 text-white"
            />
            <button onClick={sendPrivateMessage} className="bg-blue-600 text-white px-4 py-2 rounded">Send</button>
          </div>
        </div>
      ) : (
        // Main private chat view
        <div className="flex-1 flex flex-col h-full">
          <div className="flex items-center gap-2 p-3 border-b border-slate-700 bg-slate-800">
            <button onClick={() => setPrivateChatUser(null)} className="text-white">Back</button>
            <span className="text-white font-semibold">{privateChatUser.name}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {privateMessages.filter((m) => !m.threadRoot).map((m) => (
              <div key={m.id} className={`flex gap-2 ${m.uid === user?.id ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-xs ${m.uid === user?.id ? "bg-blue-600 text-white" : "bg-slate-700 text-slate-100"} rounded-lg px-3 py-2`}>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="text-xs opacity-70">{m.from}</div>
                    <div className="flex gap-1 ml-auto">
                      <button onClick={() => setReplyTo(m)} className="text-xs text-blue-300">Reply</button>
                      <button onClick={() => setThreadMsg(m)} className="text-xs text-green-400">Thread</button>
                      {m.uid === user?.id && <button onClick={() => deleteMessage(m)} className="text-xs text-red-400">Delete</button>}
                      <button onClick={() => setShowReactionPicker(m.id)} className="text-xs text-yellow-400">😊</button>
                    </div>
                  </div>
                  <div>{m.text}</div>
                  {m.replyTo && (
                    <div className="text-xs text-blue-200 mt-1 border-l-2 border-blue-400 pl-2">Replying to: {m.replyTo.text}</div>
                  )}
                  {m.reactions && Object.keys(m.reactions).length > 0 && (
                    <div className="flex gap-1 mt-1">
                      {Object.entries(m.reactions).map(([emoji, users]) => (
                        <span key={emoji} className="text-lg">
                          {emoji} <span className="text-xs">{users.length}</span>
                        </span>
                      ))}
                    </div>
                  )}
                  {showReactionPicker === m.id && (
                    <div className="absolute bg-white rounded shadow p-1 flex gap-1 z-10">
                      {["👍","😂","😮","😢","❤️"].map((emoji) => (
                        <button key={emoji} onClick={() => toggleReaction(m, emoji)}>{emoji}</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="p-3 border-t border-slate-700 bg-slate-800 flex gap-2">
            {replyTo && (
              <div className="bg-slate-600 text-white rounded px-2 py-1 mr-2 flex items-center">
                Replying to: {replyTo.text}
                <button onClick={() => setReplyTo(null)} className="ml-2 text-xs">✕</button>
              </div>
            )}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  sendPrivateMessage();
                }
              }}
              placeholder="Type a message..."
              className="flex-1 px-3 py-2 rounded bg-slate-700 text-white"
            />
            <button onClick={sendPrivateMessage} className="bg-blue-600 text-white px-4 py-2 rounded">Send</button>
          </div>
        </div>
      )}
    </div>
  );
}

