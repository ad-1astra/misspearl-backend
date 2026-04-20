'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Bell,
  X,
  Send,
  FileText,
  CalendarDays,
  ClipboardList,
  ChevronDown,
} from 'lucide-react';
import {
  collection,
  query,
  onSnapshot,
  addDoc,
  serverTimestamp,
  limit,
  doc,
  setDoc,
  getDoc,
} from 'firebase/firestore';

/* ─── Notification FAB ─── */
export default function FloatingActionButton({ user, db, setTab }) {
  const [open, setOpen] = useState(false);          // bell expanded → 3 buttons
  const [showNotifs, setShowNotifs] = useState(false); // notification panel open
  const [notifications, setNotifications] = useState([]);
  const [requestCount, setRequestCount] = useState(0);
  const [standupCount, setStandupCount] = useState(0);
  const [standupNames, setStandupNames] = useState([]);
  const [showCompose, setShowCompose] = useState(false);
  const [composeMsg, setComposeMsg] = useState('');
  const [composeTarget, setComposeTarget] = useState('all');
  const [groups, setGroups] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [sending, setSending] = useState(false);
  const [lastSeen, setLastSeen] = useState(null);  // timestamp of last viewed
  const fabRef = useRef();

  // Only count unseen notifications for the badge
  const unseenNotifs = notifications.filter((n) => {
    if (!lastSeen || !n.createdAt?.toDate) return true;
    return n.createdAt.toDate() > lastSeen;
  });
  const totalBadge = unseenNotifs.length;

  // Close on outside click
  useEffect(() => {
    if (!open && !showNotifs) return;
    const handler = (e) => {
      if (fabRef.current && !fabRef.current.contains(e.target)) {
        setOpen(false);
        setShowNotifs(false);
        setShowCompose(false);
      }
    };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [open, showNotifs]);

  // Track requests
  useEffect(() => {
    if (!db) return;
    try {
      const unsub = onSnapshot(
        query(collection(db, 'requests'), limit(50)),
        (snap) => {
          try {
            setRequestCount(snap.size);
          } catch (e) {
            console.error("Error processing requests snapshot:", e);
          }
        },
        (error) => console.error("Requests listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from requests:", e);
        }
      };
    } catch (e) {
      console.error("Error setting up requests listener:", e);
      return () => {};
    }
  }, [db]);

  // Track today's standups
  useEffect(() => {
    if (!db) return;
    try {
      const unsub = onSnapshot(
        query(collection(db, 'standups'), limit(50)),
        (snap) => {
          try {
            const docs = snap.docs.map((d) => d.data());
            docs.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            const today = new Date().toDateString();
            const todayDocs = docs.filter((s) => s.createdAt?.toDate && s.createdAt.toDate().toDateString() === today);
            setStandupCount(todayDocs.length);
            setStandupNames([...new Set(todayDocs.map((s) => s.userName).filter(Boolean))]);
          } catch (e) {
            console.error("Error processing standups snapshot:", e);
          }
        },
        (error) => console.error("Standups listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from standups:", e);
        }
      };
    } catch (e) {
      console.error("Error setting up standups listener:", e);
      return () => {};
    }
  }, [db]);

  // Load lastSeen timestamp from Firestore
  useEffect(() => {
    if (!db || !user) return;
    getDoc(doc(db, 'users', user.id)).then((snap) => {
      const data = snap.data();
      if (data?.lastSeenNotifs?.toDate) {
        setLastSeen(data.lastSeenNotifs.toDate());
      }
    }).catch(() => {});
  }, [db, user]);

  // Track notifications for this user
  useEffect(() => {
    if (!db || !user) return;
    try {
      const unsub = onSnapshot(
        query(collection(db, 'notifications'), limit(30)),
        (snap) => {
          try {
            const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            all.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setNotifications(
              all.filter((n) => n.target === 'all' || n.targetUid === user.id || n.targetGroup)
            );
          } catch (e) {
            console.error("Error processing notifications snapshot:", e);
          }
        },
        (error) => console.error("Notifications listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from notifications:", e);
        }
      };
    } catch (e) {
      console.error("Error setting up notifications listener:", e);
      return () => {};
    }
  }, [db, user]);

  // Mark notifications as seen when panel is opened
  useEffect(() => {
    if (!showNotifs || !db || !user) return;
    const now = new Date();
    setLastSeen(now);
    setDoc(doc(db, 'users', user.id), { lastSeenNotifs: serverTimestamp() }, { merge: true }).catch(() => {});
  }, [showNotifs, db, user]);

  // Load groups
  useEffect(() => {
    if (!db) return;
    try {
      return onSnapshot(
        collection(db, 'groups'),
        (snap) => {
          try {
            setGroups(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error("Error processing groups snapshot:", e);
          }
        },
        (error) => console.error("Groups listener error:", error)
      );
    } catch (err) {
      console.error("Groups listener failed:", err, { db });
      return () => {};
    }
  }, [db]);

  // Load all users
  useEffect(() => {
    if (!db) return;
    try {
      return onSnapshot(
        collection(db, 'users'),
        (snap) => {
          try {
            setAllUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error("Error processing users snapshot:", e);
          }
        },
        (error) => console.error("Users listener error:", error)
      );
    } catch (err) {
      console.error("Users listener failed:", err, { db });
      return () => {};
    }
  }, [db]);

  const handleSendNotification = async () => {
    if (!composeMsg.trim() || !db || sending) return;
    setSending(true);
    try {
      const isUser = composeTarget.startsWith('user:');
      const isGroup = composeTarget.startsWith('group:');
      await addDoc(collection(db, 'notifications'), {
        message: composeMsg.trim(),
        fromName: user.name,
        fromUid: user.id,
        fromAvatar: user.avatar || '',
        target: isUser ? 'user' : isGroup ? 'group' : 'all',
        targetUid: isUser ? composeTarget.replace('user:', '') : '',
        targetGroup: isGroup ? composeTarget.replace('group:', '') : '',
        targetLabel:
          composeTarget === 'all'
            ? 'All Members'
            : isGroup
              ? composeTarget.replace('group:', '')
              : allUsers.find((u) => u.id === composeTarget.replace('user:', ''))?.name || 'User',
        createdAt: serverTimestamp(),
      });
      setComposeMsg('');
      setShowCompose(false);
    } catch (e) {
      console.error('Error sending notification:', e);
    }
    setSending(false);
  };

  const formatTime = (ts) => {
    if (!ts?.toDate) return '';
    const d = ts.toDate();
    const diffMin = Math.floor((new Date() - d) / 60000);
    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffMin < 1440) return `${Math.floor(diffMin / 60)}h ago`;
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div ref={fabRef} className="fixed bottom-36 right-4 z-[80] md:bottom-6 md:right-6 flex flex-col items-end gap-2.5">

      {/* ─── Notification Panel (above the 3 buttons) ─── */}
      {showNotifs && (
        <div className="w-[calc(100vw-2rem)] max-w-[340px] max-h-[65vh] bg-surface rounded-2xl shadow-2xl border border-outline-variant/20 overflow-hidden flex flex-col mb-1">
          {/* Panel Header */}
          <div className="px-4 py-3 border-b border-outline-variant/15 bg-surface-container-low/50 flex items-center justify-between shrink-0">
            <h3 className="text-sm font-headline font-bold text-on-surface">Notifications</h3>
            <button
              onClick={() => setShowCompose(!showCompose)}
              className="text-[11px] font-label font-semibold px-3 py-1.5 rounded-full bg-brand-orange text-white hover:bg-brand-orange/90 active:scale-95 transition-all"
            >
              {showCompose ? 'Cancel' : '+ Send'}
            </button>
          </div>

          {/* Compose Section */}
          {showCompose && (
            <div className="px-4 py-3 border-b border-outline-variant/15 bg-surface-container-low/30 space-y-2 shrink-0">
              <div className="relative">
                <select
                  value={composeTarget}
                  onChange={(e) => setComposeTarget(e.target.value)}
                  className="w-full text-[12px] font-label bg-surface border border-outline-variant/20 rounded-lg px-3 py-2 text-on-surface outline-none appearance-none pr-8"
                >
                  <option value="all">All Lab Members</option>
                  {groups.map((g) => (
                    <option key={g.id} value={`group:${g.name}`}>Group: {g.name}</option>
                  ))}
                  {allUsers.filter((u) => u.id !== user.id).map((u) => (
                    <option key={u.id} value={`user:${u.id}`}>User: {u.name}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary pointer-events-none" />
              </div>
              <div className="flex gap-2">
                <input
                  value={composeMsg}
                  onChange={(e) => setComposeMsg(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendNotification()}
                  placeholder="Type notification..."
                  className="flex-1 min-w-0 px-3 py-2 bg-surface border border-outline-variant/20 rounded-lg text-[12px] font-body text-on-surface placeholder:text-secondary/50 outline-none focus:ring-2 focus:ring-brand-orange/30"
                />
                <button
                  onClick={handleSendNotification}
                  disabled={!composeMsg.trim() || sending}
                  className="w-9 h-9 rounded-lg bg-brand-orange text-white flex items-center justify-center hover:bg-brand-orange/90 active:scale-95 transition-all disabled:opacity-50 shrink-0"
                >
                  <Send size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Summary chips */}
          <div className="px-3 py-2.5 flex gap-2 border-b border-outline-variant/10 shrink-0 overflow-x-auto">
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-blue/10 text-brand-blue text-[11px] font-label font-semibold whitespace-nowrap">
              <FileText size={12} /> {requestCount} Requests
            </span>
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 text-[11px] font-label font-semibold whitespace-nowrap">
              <ClipboardList size={12} /> {standupCount} Standups
            </span>
          </div>

          {/* Standup names today */}
          {standupNames.length > 0 && (
            <div className="px-4 py-2 border-b border-outline-variant/10 shrink-0">
              <p className="text-[10px] font-label text-secondary uppercase tracking-wider mb-1">Today&apos;s standups by</p>
              <div className="flex flex-wrap gap-1">
                {standupNames.map((name) => (
                  <span key={name} className="text-[10px] font-label px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 dark:text-green-400 font-semibold">
                    {name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Notification List — only unseen */}
          <div className="flex-1 overflow-y-auto">
            {unseenNotifs.length === 0 ? (
              <div className="py-10 text-center">
                <Bell size={28} className="mx-auto text-secondary/30 mb-2" />
                <p className="text-[12px] font-body text-secondary/50">All caught up!</p>
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/10">
                {unseenNotifs.map((n) => (
                  <div key={n.id} className="px-4 py-3 hover:bg-surface-container-low/50 transition-colors">
                    <div className="flex items-start gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-brand-orange/10 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
                        {n.fromAvatar ? (
                          <img src={n.fromAvatar} alt="" className="w-full h-full rounded-full object-cover" />
                        ) : (
                          <span className="text-[9px] font-headline font-bold text-brand-orange">
                            {n.fromName?.slice(0, 2).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-body font-bold text-on-surface">{n.fromName}</span>
                          <span className="text-[9px] font-label px-1.5 py-0.5 rounded-full bg-surface-container-highest text-secondary">
                            → {n.targetLabel || 'All'}
                          </span>
                        </div>
                        <p className="text-[12px] font-body text-on-surface/80 mt-0.5 leading-relaxed">{n.message}</p>
                        <p className="text-[10px] font-label text-secondary/50 mt-1">{formatTime(n.createdAt)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── 3 Expanded Action Buttons ─── */}
      <div
        className={`flex flex-col items-end gap-2 transition-all duration-200 ease-out ${
          open ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        {/* Notifications */}
        <button
          onClick={() => { setShowNotifs(!showNotifs); }}
          className="flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-surface shadow-lg border border-outline-variant/15 hover:shadow-xl active:scale-95 transition-all"
          style={{ transitionDelay: open ? '0ms' : '0ms' }}
        >
          <div className="w-9 h-9 rounded-full bg-brand-orange flex items-center justify-center shadow-sm relative">
            <Bell size={16} className="text-white" />
            {notifications.length > 0 && (
              <div className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center px-1">
                {notifications.length}
              </div>
            )}
          </div>
          <span className="text-[13px] font-body font-semibold text-on-surface whitespace-nowrap">Notifications</span>
        </button>

        {/* Requests */}
        <button
          onClick={() => { setTab('requests'); setOpen(false); setShowNotifs(false); }}
          className="flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-surface shadow-lg border border-outline-variant/15 hover:shadow-xl active:scale-95 transition-all"
          style={{ transitionDelay: open ? '50ms' : '0ms' }}
        >
          <div className="w-9 h-9 rounded-full bg-brand-blue flex items-center justify-center shadow-sm relative">
            <FileText size={16} className="text-white" />
            {requestCount > 0 && (
              <div className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center px-1">
                {requestCount}
              </div>
            )}
          </div>
          <span className="text-[13px] font-body font-semibold text-on-surface whitespace-nowrap">Requests</span>
        </button>

        {/* Calendar */}
        <button
          onClick={() => { setTab('calendar'); setOpen(false); setShowNotifs(false); }}
          className="flex items-center gap-2.5 pl-3 pr-4 py-2.5 rounded-full bg-surface shadow-lg border border-outline-variant/15 hover:shadow-xl active:scale-95 transition-all"
          style={{ transitionDelay: open ? '100ms' : '0ms' }}
        >
          <div className="w-9 h-9 rounded-full bg-green-500 flex items-center justify-center shadow-sm">
            <CalendarDays size={16} className="text-white" />
          </div>
          <span className="text-[13px] font-body font-semibold text-on-surface whitespace-nowrap">Calendar</span>
        </button>
      </div>

      {/* ─── Main FAB Bell ─── */}
      <button
        onClick={() => {
          if (showNotifs) { setShowNotifs(false); setShowCompose(false); }
          setOpen(!open);
        }}
        className={`w-12 h-12 rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-all duration-200 ${
          open
            ? 'bg-surface-container-high shadow-md'
            : 'bg-brand-orange hover:bg-brand-orange/90 shadow-brand-orange/30'
        }`}
      >
        {open ? (
          <X size={20} className="text-on-surface" />
        ) : (
          <Bell size={20} className="text-white" />
        )}
      </button>

      {/* Badge on FAB */}
      {!open && totalBadge > 0 && (
        <div className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center px-1 pointer-events-none">
          {totalBadge > 99 ? '99+' : totalBadge}
        </div>
      )}
    </div>
  );
}
