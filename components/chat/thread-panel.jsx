import { useEffect, useRef, useState } from "react";
import { X, Send } from "lucide-react";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { getAvatarColor, getInitials, getReplyPreviewText } from "./utils";
import { CHANNEL } from "./constants";

export default function ThreadPanel({
  db,
  user,
  avatarMap = {},
  threadMsg,
  onClose,
}) {
  const [replies, setReplies] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef();

  useEffect(() => {
    if (!db || !threadMsg) return;
    const colRef = collection(
      db,
      "channels",
      CHANNEL,
      "messages",
      threadMsg.id,
      "thread",
    );
    const q = query(colRef, orderBy("ts", "asc"));
    return onSnapshot(q, (snap) => {
      setReplies(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [db, threadMsg?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [replies]);

  const sendReply = async () => {
    if (!db || !threadMsg || !input.trim() || sending) return;
    setSending(true);
    try {
      const colRef = collection(
        db,
        "channels",
        CHANNEL,
        "messages",
        threadMsg.id,
        "thread",
      );
      await addDoc(colRef, {
        from: user.name,
        uid: user.id,
        text: input.trim(),
        time: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        ts: serverTimestamp(),
      });
      const parentRef = doc(db, "channels", CHANNEL, "messages", threadMsg.id);
      await updateDoc(parentRef, {
        threadCount: (threadMsg.threadCount || 0) + 1,
      });
    } catch (err) {
      console.error("Thread reply failed:", err);
    }
    setInput("");
    setSending(false);
  };

  if (!threadMsg) return null;

  const avatarColor = getAvatarColor(threadMsg.from);
  const initials = getInitials(threadMsg.from);
  const threadAvatarUrl = avatarMap[threadMsg.uid];

  return (
    <div className="w-full sm:w-80 md:w-96 border-l border-outline-variant/20 flex flex-col h-full bg-surface">
      {/* Thread header */}
      <div className="px-4 py-3 border-b border-outline-variant/20 flex items-center gap-3 shrink-0">
        <p className="text-sm font-headline font-bold text-on-surface flex-1">
          Thread
        </p>
        <button
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-surface-container text-secondary transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Original message */}
      <div className="px-4 py-3 border-b border-outline-variant/10 bg-surface-container-low/30">
        <div className="flex items-center gap-2 mb-1.5">
          {threadAvatarUrl ? (
            <img
              src={threadAvatarUrl}
              alt={threadMsg.from}
              className="w-6 h-6 rounded-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div
              className={`w-6 h-6 rounded-full ${avatarColor} flex items-center justify-center`}
            >
              <span className="text-[9px] font-bold text-white">
                {initials}
              </span>
            </div>
          )}
          <span className="text-[11px] font-label font-bold text-on-surface">
            {threadMsg.from}
          </span>
          <span className="text-[10px] font-label text-secondary">
            {threadMsg.time}
          </span>
        </div>
        <p className="text-[12px] font-body text-secondary line-clamp-3">
          {getReplyPreviewText(threadMsg)}
        </p>
      </div>

      {/* Thread replies */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {replies.length === 0 && (
          <p className="text-[12px] font-body text-secondary text-center py-4">
            No replies yet
          </p>
        )}
        {replies.map((r) => {
          const rOwn = r.uid === user.id;
          const rColor = getAvatarColor(r.from);
          const rInitials = getInitials(r.from);
          const rAvatarUrl = avatarMap[r.uid];
          return (
            <div key={r.id} className="flex gap-2 items-start">
              {rAvatarUrl ? (
                <img
                  src={rAvatarUrl}
                  alt={r.from}
                  className="w-6 h-6 rounded-full object-cover shrink-0 mt-0.5"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div
                  className={`w-6 h-6 rounded-full ${rColor} flex items-center justify-center shrink-0 mt-0.5`}
                >
                  <span className="text-[9px] font-bold text-white">
                    {rInitials}
                  </span>
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span
                    className={`text-[11px] font-label font-bold ${rOwn ? "text-brand-blue" : "text-on-surface"}`}
                  >
                    {r.from}
                  </span>
                  <span className="text-[10px] font-label text-secondary">
                    {r.time}
                  </span>
                </div>
                <p className="text-[12px] font-body text-on-surface mt-0.5">
                  {r.text}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Thread input */}
      <div className="px-4 py-3 border-t border-outline-variant/20 flex gap-2 items-center shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendReply()}
          placeholder="Reply in thread..."
          className="flex-1 px-3 py-2 bg-surface-container-low border border-outline-variant/20 rounded-full text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
        />
        <button
          onClick={sendReply}
          disabled={sending || !input.trim()}
          className="w-8 h-8 rounded-full bg-brand-orange text-white flex items-center justify-center hover:bg-brand-orange/90 active:scale-95 transition-all shrink-0 disabled:opacity-50"
        >
          <Send size={14} />
        </button>
      </div>
    </div>
  );
}
