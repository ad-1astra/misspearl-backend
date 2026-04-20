"use client";

import { useState, useEffect, useRef } from "react";
import { X, Megaphone } from "lucide-react";
import { notifyNewAnnouncement } from "@/lib/notifications";
import {
  collection,
  onSnapshot,
  query,
  orderBy,
  doc,
  updateDoc,
  arrayUnion,
} from "firebase/firestore";

export default function AnnouncementBanner({ user, db }) {
  const [announcements, setAnnouncements] = useState([]);
  const [dismissed, setDismissed] = useState(new Set());
  const initialLoadRef = useRef(true);

  useEffect(() => {
    if (!db || !user) return;
    initialLoadRef.current = true;
    try {
      const unsub = onSnapshot(
        collection(db, "announcements"),
        (snap) => {
          try {
            // Sort by createdAt in memory
            const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            docs.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setAnnouncements(docs);

            // Browser notification for new announcements (skip initial load)
            if (initialLoadRef.current) {
              initialLoadRef.current = false;
              return;
            }
            snap.docChanges().forEach((change) => {
              if (change.type === "added") {
                const ann = { id: change.doc.id, ...change.doc.data() };
                notifyNewAnnouncement(ann);
              }
            });
          } catch (e) {
            console.error("Error processing announcements snapshot:", e);
          }
        },
        (error) => console.error("Announcements listener error:", error)
      );
      return unsub;
    } catch (err) {
      console.error("Announcements listener failed:", err, { db });
      return () => {};
    }
  }, [db, user]);

  // Filter to announcements the user hasn't seen
  const unseen = announcements.filter((a) => {
    const seenBy = Array.isArray(a.seenBy) ? a.seenBy : [];
    return !seenBy.includes(user?.id) && !dismissed.has(a.id);
  });

  const markSeen = async (annId) => {
    setDismissed((prev) => new Set([...prev, annId]));
    if (!db || !user) return;
    try {
      const ref = doc(db, "announcements", annId);
      await updateDoc(ref, { seenBy: arrayUnion(user.id) });
    } catch (err) {
      console.error("Failed to mark announcement seen:", err);
    }
  };

  if (unseen.length === 0) return null;

  const latest = unseen[0];

  return (
    <div className="bg-brand-blue/10 border-b border-brand-blue/20 px-4 py-3 shrink-0">
      <div className="max-w-4xl mx-auto flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-brand-blue/20 flex items-center justify-center shrink-0 mt-0.5">
          <Megaphone size={14} className="text-brand-blue" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-label font-bold text-brand-blue uppercase tracking-wider">
              Announcement
            </span>
            {unseen.length > 1 && (
              <span className="text-[10px] font-label font-bold text-brand-orange bg-brand-orange/10 px-1.5 py-0.5 rounded-full">
                +{unseen.length - 1} more
              </span>
            )}
          </div>
          <p className="text-[13px] font-body font-semibold text-on-surface mt-0.5">
            {latest.subject}
          </p>
          <p className="text-[12px] font-body text-secondary line-clamp-2 mt-0.5">
            {latest.message}
          </p>
        </div>
        <button
          onClick={() => markSeen(latest.id)}
          className="p-1.5 rounded-lg hover:bg-surface-container-high transition-colors shrink-0"
          title="Dismiss"
        >
          <X size={14} className="text-secondary" />
        </button>
      </div>
    </div>
  );
}
