'use client';

import { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Send, Plus, Clock, UsersRound, MessageCircle, Reply, Trash2 } from 'lucide-react';
import {
  collection,
  query,
  orderBy,
  limitToLast,
  onSnapshot,
  addDoc,
  serverTimestamp,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
} from 'firebase/firestore';

function formatRequestMeta(ts) {
  if (!ts?.toDate) return { time: '', day: '' };
  const d = ts.toDate();
  return {
    time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    day: d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }),
  };
}

/* ─── Request Chat (replies) ─── */
function RequestChat({ user, db, request, onBack }) {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const bottomRef = useRef();

  const channel = `request_${request.id}`;

  useEffect(() => {
    if (!db) return;
    try {
      const colRef = collection(db, 'channels', channel, 'messages');
      const q = query(colRef, orderBy('ts', 'desc'), limitToLast(100));
      const unsub = onSnapshot(
        q,
        (snap) => {
          try {
            // Sort by ts in memory
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (a.ts?.seconds || 0) - (b.ts?.seconds || 0));
            setMsgs(data);
          } catch (e) {
            console.error('Error processing messages snapshot:', e);
          }
        },
        (error) => console.error('Messages listener error:', error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error('Error unsubscribing from messages:', e);
        }
      };
    } catch (e) {
      console.error('Error setting up messages listener:', e);
      return () => {};
    }
  }, [db, channel]);

  // Mark this request as seen when user opens it
  useEffect(() => {
    if (!db || !user) return;
    setDoc(doc(db, 'users', user.id), {
      [`lastSeenRequest_${request.id}`]: serverTimestamp(),
    }, { merge: true }).catch(() => {});
  }, [db, user, request.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs]);

  const send = async () => {
    if (!input.trim() || !db) return;
    const colRef = collection(db, 'channels', channel, 'messages');
    await addDoc(colRef, {
      from: user.name,
      uid: user.id,
      avatar: user.avatar || '',
      text: input.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ts: serverTimestamp(),
    });
    setInput('');
  };

  const { time: reqTime, day: reqDay } = formatRequestMeta(request.ts);

  return (
    <div className="flex-1 flex flex-col min-w-0 h-full">
      {/* Header */}
      <div className="px-4 sm:px-5 py-3 border-b border-outline-variant/20 flex items-center gap-3 bg-surface/50 backdrop-blur-sm shrink-0">
        <button onClick={onBack} className="text-secondary hover:text-on-surface transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="w-8 h-8 rounded-full bg-brand-orange/10 flex items-center justify-center shrink-0">
          <MessageCircle size={15} className="text-brand-orange" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-headline font-bold text-on-surface truncate">{request.subject}</p>
          <p className="text-[11px] font-label text-secondary truncate">
            by {request.fromName} {request.group ? `· ${request.group}` : ''}
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3">
        {/* Original request card */}
        <div className="flex justify-start">
          <div className="max-w-[85%] sm:max-w-[70%] bg-surface-container rounded-2xl rounded-bl-md px-4 py-3 text-on-surface">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-6 h-6 rounded-full bg-surface-container-highest flex items-center justify-center shrink-0 overflow-hidden">
                {request.fromAvatar ? (
                  <img src={request.fromAvatar} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[9px] font-headline font-bold text-primary">
                    {request.fromName?.slice(0, 2).toUpperCase()}
                  </span>
                )}
              </div>
              <p className="text-[10px] font-label font-bold text-brand-orange">{request.fromName}</p>
              {request.group && (
                <span className="text-[8px] font-label px-1.5 py-0.5 rounded-full bg-brand-blue/10 text-brand-blue">
                  {request.group}
                </span>
              )}
            </div>
            <p className="text-[13px] font-body leading-relaxed font-semibold">{request.subject}</p>
            {reqTime && (
              <p className="text-[10px] font-label text-secondary/60 mt-1">{reqDay} · {reqTime}</p>
            )}
          </div>
        </div>

        {/* Replies */}
        {msgs.map((m, idx) => {
          const own = m.uid === user.id;
          return (
            <div key={`msg-${m.id}-${idx}`} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] sm:max-w-[70%] px-4 py-2.5 ${
                  own
                    ? 'bg-brand-blue text-white rounded-2xl rounded-br-md'
                    : 'bg-surface-container rounded-2xl rounded-bl-md text-on-surface'
                }`}
              >
                {!own && <p className="text-[10px] font-label font-bold text-brand-orange mb-0.5">{m.from}</p>}
                <p className="text-[13px] font-body leading-relaxed">{m.text}</p>
                <p className={`text-[10px] font-label text-right mt-1 ${own ? 'text-white/50' : 'text-secondary/60'}`}>
                  {m.time}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input — prominent reply bar */}
      <div className="px-3 sm:px-4 py-3 border-t border-outline-variant/20 bg-surface-container-low/30 flex gap-2 shrink-0">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Reply to this request..."
          className="flex-1 px-4 py-2.5 bg-surface border border-outline-variant/20 rounded-full text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/30 transition-all"
        />
        <button
          onClick={send}
          disabled={!input.trim()}
          className="flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-brand-orange text-white font-label font-semibold text-sm hover:bg-brand-orange/90 active:scale-95 transition-all disabled:opacity-40 shrink-0 shadow-sm shadow-brand-orange/20"
        >
          <Send size={15} />
          <span className="hidden sm:inline">Reply</span>
        </button>
      </div>
    </div>
  );
}

/* ─── New Request Modal ─── */
function NewRequestModal({ user, db, groups, onClose }) {
  const [subject, setSubject] = useState('');
  const [group, setGroup] = useState('');
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!subject.trim() || !db || creating) return;
    setCreating(true);
    await addDoc(collection(db, 'requests'), {
      fromId: user.id,
      fromName: user.name,
      fromAvatar: user.avatar || '',
      subject: subject.trim(),
      group: group || 'General',
      ts: serverTimestamp(),
    });
    setCreating(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="bg-surface rounded-t-2xl sm:rounded-2xl w-full sm:max-w-sm p-5 space-y-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-headline font-bold text-on-surface">New Request</h3>

        {/* Subject */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-label text-secondary uppercase tracking-wider">What do you need?</p>
          <input
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Describe your request..."
            className="w-full px-4 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
            autoFocus
          />
        </div>

        {/* Group selector */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-label text-secondary uppercase tracking-wider">Group (optional)</p>
          <select
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            className="w-full px-4 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
          >
            <option value="">General</option>
            {groups.map((g) => (
              <option key={g.id} value={g.name}>{g.name}</option>
            ))}
          </select>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-label font-semibold text-secondary hover:bg-surface-container-low transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!subject.trim() || creating}
            className="flex-1 py-2.5 rounded-xl text-sm font-label font-semibold bg-brand-orange text-white hover:bg-brand-orange/90 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {creating ? 'Posting…' : 'Post Request'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Requests Tab ─── */
export default function RequestsTab({ user, db }) {
  const [requests, setRequests] = useState([]);
  const [groups, setGroups] = useState([]);
  const [activeRequest, setActiveRequest] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [replyCounts, setReplyCounts] = useState({});
  const [lastSeenTs, setLastSeenTs] = useState(null);     // when user last opened requests tab
  const [perRequestSeen, setPerRequestSeen] = useState({}); // per-request last seen timestamps

  // Mark requests tab as seen + load per-request timestamps
  useEffect(() => {
    if (!db || !user) return;
    const userRef = doc(db, 'users', user.id);
    getDoc(userRef).then((snap) => {
      const data = snap.data() || {};
      if (data.lastSeenRequests?.toDate) {
        setLastSeenTs(data.lastSeenRequests.toDate());
      }
      // Extract per-request seen timestamps
      const seen = {};
      Object.keys(data).forEach((key) => {
        if (key.startsWith('lastSeenRequest_') && data[key]?.toDate) {
          const reqId = key.replace('lastSeenRequest_', '');
          seen[reqId] = data[key].toDate();
        }
      });
      setPerRequestSeen(seen);
    }).catch(() => {});
    // Update lastSeenRequests on tab open
    setDoc(userRef, { lastSeenRequests: serverTimestamp() }, { merge: true }).catch(() => {});
  }, [db, user]);

  // Load ALL requests (global — everyone sees everything)
  useEffect(() => {
    if (!db) return;
    try {
      const unsub = onSnapshot(
        collection(db, 'requests'),
        (snap) => {
          try {
            // Sort by ts in memory
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (b.ts?.seconds || 0) - (a.ts?.seconds || 0));
            setRequests(data);
          } catch (e) {
            console.error('Error processing requests snapshot:', e);
          }
        },
        (error) => console.error('Requests listener error:', error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error('Error unsubscribing from requests:', e);
        }
      };
    } catch (e) {
      console.error('Error setting up requests listener:', e);
      return () => {};
    }
  }, [db]);

  // Load groups for the creation modal
  useEffect(() => {
    if (!db) return;
    try {
      const unsub = onSnapshot(
        collection(db, 'groups'),
        (snap) => {
          try {
            setGroups(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error('Error processing groups snapshot:', e);
          }
        },
        (error) => console.error('Groups listener error:', error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error('Error unsubscribing from groups:', e);
        }
      };
    } catch (e) {
      console.error('Error setting up groups listener:', e);
      return () => {};
    }
  }, [db]);

  // Track reply counts per request
  useEffect(() => {
    if (!db || requests.length === 0) return;
    try {
      const unsubs = requests.map((r) => {
        const colRef = collection(db, 'channels', `request_${r.id}`, 'messages');
        const q = query(colRef);
        return onSnapshot(
          q,
          (snap) => {
            try {
              setReplyCounts((prev) => ({ ...prev, [r.id]: snap.size }));
            } catch (e) {
              console.error('Error processing reply count snapshot:', e);
            }
          },
          (error) => console.error('Reply count listener error:', error)
        );
      });
      return () => {
        unsubs.forEach((u) => {
          try {
            u();
          } catch (e) {
            console.error('Error unsubscribing from reply count:', e);
          }
        });
      };
    } catch (e) {
      console.error('Error setting up reply count listeners:', e);
      return () => {};
    }
  }, [db, requests.length]);

  if (activeRequest) {
    return (
      <div className="h-full flex">
        <RequestChat user={user} db={db} request={activeRequest} onBack={() => setActiveRequest(null)} />
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto bg-background">
      {showNew && <NewRequestModal user={user} db={db} groups={groups} onClose={() => setShowNew(false)} />}

      <div className="px-4 sm:px-5 py-5 max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-headline text-xl font-bold text-on-surface">Requests</h2>
            <p className="text-[11px] font-label text-secondary mt-0.5">
              {requests.length} request{requests.length !== 1 ? 's' : ''} — visible to everyone
            </p>
          </div>
          <button
            onClick={() => setShowNew(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-orange text-white text-sm font-label font-semibold hover:bg-brand-orange/90 active:scale-[0.98] transition-all"
          >
            <Plus size={15} /> New
          </button>
        </div>

        {/* Request List */}
        {requests.length === 0 ? (
          <div className="text-center py-16">
            <MessageCircle size={40} className="mx-auto text-secondary/30 mb-3" />
            <p className="text-sm font-body text-secondary/60">No requests yet</p>
            <p className="text-[11px] font-label text-secondary/40 mt-1">Post one and the whole team can reply</p>
          </div>
        ) : (
          <div className="space-y-2">
            {requests.map((r) => {
              const { time, day } = formatRequestMeta(r.ts);
              const replies = replyCounts[r.id] || 0;
              const isOwn = r.fromId === user.id;
              const isNewRequest = lastSeenTs && r.ts?.toDate && r.ts.toDate() > lastSeenTs;
              const seenAt = perRequestSeen[r.id];
              const hasNewReplies = replies > 0 && (!seenAt || (r.ts?.toDate && seenAt < new Date()));
              return (
                <button
                  key={r.id}
                  onClick={() => setActiveRequest(r)}
                  className={`w-full flex items-start gap-3 px-4 py-3.5 rounded-xl transition-all text-left ${
                    isNewRequest ? 'bg-brand-orange/5 border border-brand-orange/20' : 'bg-surface hover:bg-surface-container-low'
                  }`}
                >
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center text-[12px] font-headline font-bold text-primary shrink-0 mt-0.5 overflow-hidden relative">
                    {r.fromAvatar ? (
                      <img src={r.fromAvatar} alt="" className="w-full h-full object-cover" />
                    ) : (
                      r.fromName?.slice(0, 2).toUpperCase()
                    )}
                    {isNewRequest && (
                      <div className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-brand-orange border-2 border-surface" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[13px] font-body font-semibold text-on-surface">
                        {r.fromName}
                        {isOwn && <span className="text-[10px] font-label text-secondary ml-1">(you)</span>}
                      </p>
                      {r.group && (
                        <span className="text-[9px] font-label px-2 py-0.5 rounded-full bg-brand-blue/10 text-brand-blue font-semibold flex items-center gap-1">
                          <UsersRound size={9} /> {r.group}
                        </span>
                      )}
                      {isNewRequest && (
                        <span className="text-[9px] font-label font-bold px-2 py-0.5 rounded-full bg-brand-orange text-white">NEW</span>
                      )}
                    </div>
                    <p className="text-[13px] font-body text-on-surface/80 mt-0.5 line-clamp-2">{r.subject}</p>
                    <div className="flex items-center gap-3 mt-1.5 flex-wrap">
                      {(time || day) && (
                        <span className="text-[10px] font-label text-secondary/60 flex items-center gap-1">
                          <Clock size={10} /> {day} · {time}
                        </span>
                      )}
                      <span className={`text-[10px] font-label flex items-center gap-1 ${
                        hasNewReplies ? 'text-brand-orange font-bold' : 'text-secondary/60'
                      }`}>
                        <MessageCircle size={10} /> {replies} {replies === 1 ? 'reply' : 'replies'}
                        {hasNewReplies && ' ●'}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="shrink-0 mt-2 flex items-center gap-1">
                    {isOwn && (
                      <div
                        role="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm('Delete this request? This cannot be undone.')) {
                            deleteDoc(doc(db, 'requests', r.id)).catch(console.error);
                          }
                        }}
                        className="p-1.5 rounded-full hover:bg-red-500/10 text-red-400 hover:text-red-500 transition-all"
                        title="Delete request"
                      >
                        <Trash2 size={14} />
                      </div>
                    )}
                    <Reply size={16} className="text-brand-orange/60" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
