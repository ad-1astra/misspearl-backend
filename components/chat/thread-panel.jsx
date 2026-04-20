import { useEffect, useRef, useState } from "react";
import { X, Send } from "lucide-react";
import {
  collection,
  query,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";
import { getReplyPreviewText } from "./utils";
import { CHANNEL } from "./constants";

export default function ThreadPanel({
  db,
  user,
  threadMsg,
  onClose,
}) {
  const [replies, setReplies] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef();

  useEffect(() => {
    if (!db || !threadMsg) return;
    try {
      const colRef = collection(
        db,
        "channels",
        CHANNEL,
        "messages",
        threadMsg.id,
        "thread",
      );
      const unsub = onSnapshot(
        colRef,
        (snap) => {
          try {
            const replies = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            replies.sort((a, b) => (a.ts?.seconds || 0) - (b.ts?.seconds || 0));
            setReplies(replies);
          } catch (e) {
            console.error("Error processing thread snapshot:", e);
          }
        },
        (error) => console.error("Thread listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from thread:", e);
        }
      };
    } catch (err) {
      console.error("Thread listener failed:", err, { db });
      return () => {};
    }
  }, [db, threadMsg?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [replies]);

  const sendReply = async () => {
    if (!db) {
      console.error("Firestore not initialized");
      return;
    }
    if (!threadMsg || !input.trim() || sending) return;
    setSending(true);
    try {
      if (!db) throw new Error("Firestore db not available");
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
          return (
            <div key={r.id} className="flex gap-2 items-start">
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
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
