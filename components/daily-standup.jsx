"use client";

import { useState, useEffect } from "react";
import { Send, Trash2, Clock, MapPin, Home, Building2 } from "lucide-react";
import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  deleteDoc,
  doc,
} from "firebase/firestore";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function DailyStandup({ user, db }) {
  const [location, setLocation] = useState("lab");
  const [yesterday, setYesterday] = useState("");
  const [today, setToday] = useState("");
  const [blockers, setBlockers] = useState("");
  const [sending, setSending] = useState(false);
  const [todayStandup, setTodayStandup] = useState(null);
  const [recentStandups, setRecentStandups] = useState([]);
  const [todayTeam, setTodayTeam] = useState([]);

  const dateToday = todayKey();

  // Check if user already posted today
  useEffect(() => {
    if (!db || !user) return;
    try {
      const q = query(
        collection(db, "standups"),
        where("uid", "==", user.id),
        where("date", "==", dateToday),
        limit(1),
      );
      return onSnapshot(
        q,
        (snap) => {
          try {
            setTodayStandup(
              snap.empty ? null : { id: snap.docs[0].id, ...snap.docs[0].data() },
            );
          } catch (e) {
            console.error("Error processing today's standup:", e);
          }
        },
        (error) => console.error("Today's standup listener error:", error)
      );
    } catch (e) {
      console.error("Error setting up today's standup listener:", e);
      return () => {};
    }
  }, [db, user, dateToday]);

  // Load recent standups
  useEffect(() => {
    if (!db) return;
    try {
      const q = query(
        collection(db, "standups"),
        limit(20),
      );
      return onSnapshot(
        q,
        (snap) => {
          try {
            // Sort by createdAt in memory
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setRecentStandups(data);
          } catch (e) {
            console.error("Error processing standups:", e);
          }
        },
        (error) => console.error("Standups listener error:", error)
      );
    } catch (e) {
      console.error("Error setting up standups listener:", e);
      return () => {};
    }
  }, [db]);

  // Today's team presence
  useEffect(() => {
    if (!db) return;
    try {
      const q = query(collection(db, "standups"), where("date", "==", dateToday));
      return onSnapshot(
        q,
        (snap) => {
          try {
            setTodayTeam(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.error("Error processing today's team standups:", e);
          }
        },
        (error) => console.error("Today's team listener error:", error)
      );
    } catch (e) {
      console.error("Error setting up today's team listener:", e);
      return () => {};
    }
  }, [db, dateToday]);

  const canSend = today.trim() && !todayStandup;

  const handleSend = async () => {
    if (!canSend || sending) return;
    setSending(true);
    try {
      await addDoc(collection(db, "standups"), {
        yesterday: yesterday.trim(),
        today: today.trim(),
        blockers: blockers.trim(),
        location,
        date: dateToday,
        userName: user?.name || user?.email || "Unknown",
        userEmail: user?.email || "",
        userAvatar: user?.avatar || "",
        uid: user?.id || "",
        createdAt: serverTimestamp(),
      });
      setYesterday("");
      setToday("");
      setBlockers("");
    } catch (e) {
      console.error("Error posting standup:", e);
    }
    setSending(false);
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, "standups", id));
    } catch (e) {
      console.error("Error deleting standup:", e);
    }
  };

  const formatTime = (ts) => {
    if (!ts?.toDate) return "";
    const d = ts.toDate();
    return (
      d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
      " " +
      d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    );
  };

  const labCount = todayTeam.filter((s) => s.location === "lab").length;
  const remoteCount = todayTeam.filter((s) => s.location === "remote").length;

  const inputClass =
    "w-full bg-transparent text-sm font-body text-on-surface placeholder:text-secondary/40 outline-none resize-none leading-relaxed";

  return (
    <div className="h-full overflow-auto bg-background">
      <div className="max-w-2xl mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Header */}
        <div>
          <h2 className="font-headline text-xl md:text-2xl font-bold text-on-surface">
            Daily Standup
          </h2>
          <p className="text-sm font-body text-secondary mt-1">
            Post your update &amp; check in for today
          </p>
        </div>

        {/* Today's Roll Call Summary */}
        <div className="flex gap-3">
          <div className="flex-1 bg-surface rounded-xl p-3 border border-outline-variant/15 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
              <Building2 size={18} className="text-blue-500" />
            </div>
            <div>
              <p className="font-headline text-lg font-bold text-on-surface">
                {labCount}
              </p>
              <p className="text-[10px] font-label text-secondary uppercase tracking-wider">
                At Lab
              </p>
            </div>
          </div>
          <div className="flex-1 bg-surface rounded-xl p-3 border border-outline-variant/15 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-purple-500/10 flex items-center justify-center shrink-0">
              <Home size={18} className="text-purple-500" />
            </div>
            <div>
              <p className="font-headline text-lg font-bold text-on-surface">
                {remoteCount}
              </p>
              <p className="text-[10px] font-label text-secondary uppercase tracking-wider">
                Remote
              </p>
            </div>
          </div>
        </div>

        {/* Who's in today */}
        {todayTeam.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {todayTeam.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-1.5 bg-surface border border-outline-variant/15 rounded-full px-2.5 py-1"
              >
                <div className="w-5 h-5 rounded-full bg-brand-blue flex items-center justify-center shrink-0 overflow-hidden">
                  {s.userAvatar ? (
                    <img
                      src={s.userAvatar}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[8px] font-bold text-white">
                      {(s.userName || "?").slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-label font-semibold text-on-surface">
                  {s.userName?.split(" ")[0]}
                </span>
                <span
                  className={`text-[9px] font-label font-bold uppercase ${
                    s.location === "lab" ? "text-blue-500" : "text-purple-500"
                  }`}
                >
                  {s.location === "lab" ? "🏢" : "🏠"}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Post Standup Form or Already Posted */}
        {todayStandup ? (
          <div className="bg-green-500/5 border border-green-500/20 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
                <MapPin size={14} className="text-green-500" />
              </div>
              <span className="font-headline text-sm font-bold text-green-600 dark:text-green-400">
                You&apos;ve checked in today
              </span>
              <span
                className={`ml-auto text-[10px] font-label font-bold uppercase px-2 py-0.5 rounded-full ${
                  todayStandup.location === "lab"
                    ? "bg-blue-500/10 text-blue-500"
                    : "bg-purple-500/10 text-purple-500"
                }`}
              >
                {todayStandup.location === "lab" ? "🏢 At Lab" : "🏠 Remote"}
              </span>
            </div>
            <div className="space-y-2 text-[13px] font-body text-secondary">
              {todayStandup.yesterday && (
                <p>
                  <span className="font-semibold text-on-surface">
                    Yesterday:
                  </span>{" "}
                  {todayStandup.yesterday}
                </p>
              )}
              <p>
                <span className="font-semibold text-on-surface">Today:</span>{" "}
                {todayStandup.today}
              </p>
              {todayStandup.blockers && (
                <p>
                  <span className="font-semibold text-on-surface">
                    Blockers:
                  </span>{" "}
                  {todayStandup.blockers}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-surface rounded-2xl border border-outline-variant/10 shadow-sm overflow-hidden">
            {/* Location picker (rollcall) */}
            <div className="px-4 py-3 border-b border-outline-variant/10 bg-surface-container-low/50">
              <p className="text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-2">
                Where are you working from?
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setLocation("lab")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-body font-semibold transition-all ${
                    location === "lab"
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-surface-container-low text-secondary hover:text-on-surface"
                  }`}
                >
                  <Building2 size={16} />
                  At the Lab
                </button>
                <button
                  onClick={() => setLocation("remote")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-body font-semibold transition-all ${
                    location === "remote"
                      ? "bg-purple-500 text-white shadow-md"
                      : "bg-surface-container-low text-secondary hover:text-on-surface"
                  }`}
                >
                  <Home size={16} />
                  Remote
                </button>
              </div>
            </div>

            {/* Standup fields */}
            <div className="divide-y divide-outline-variant/10">
              {[
                {
                  key: "yesterday",
                  label: "Yesterday",
                  value: yesterday,
                  setter: setYesterday,
                  placeholder: "What did you accomplish yesterday?",
                },
                {
                  key: "today",
                  label: "Today",
                  value: today,
                  setter: setToday,
                  placeholder: "What are you working on today? *",
                },
                {
                  key: "blockers",
                  label: "Blockers",
                  value: blockers,
                  setter: setBlockers,
                  placeholder: "Any blockers or challenges? (optional)",
                },
              ].map(({ key, label, value, setter, placeholder }) => (
                <div key={key} className="flex flex-col sm:flex-row">
                  <div className="sm:w-28 shrink-0 px-4 py-2 sm:py-3 bg-surface-container-low/30 flex items-start">
                    <span className="text-[11px] font-label font-semibold text-secondary uppercase tracking-wider">
                      {label}
                    </span>
                  </div>
                  <div className="flex-1 px-3 py-2">
                    <textarea
                      value={value}
                      onChange={(e) => setter(e.target.value)}
                      placeholder={placeholder}
                      rows={2}
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Submit */}
            <div className="px-4 py-3 border-t border-outline-variant/10">
              <button
                onClick={handleSend}
                disabled={!canSend || sending}
                className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-body font-semibold text-sm transition-all active:scale-[0.98] ${
                  canSend && !sending
                    ? "bg-brand-orange text-white shadow-md shadow-brand-orange/20 hover:bg-brand-orange/90"
                    : "bg-surface-container-low text-secondary cursor-not-allowed"
                }`}
              >
                <Send size={16} />
                {sending ? "Posting..." : "Post Standup & Check In"}
              </button>
            </div>
          </div>
        )}

        {/* Recent Standups */}
        {recentStandups.length > 0 && (
          <div className="space-y-3 pt-2">
            <p className="text-[11px] font-label font-semibold text-secondary uppercase tracking-wider">
              Recent Standups
            </p>
            {recentStandups.map((s) => (
              <div
                key={s.id}
                className="bg-surface rounded-xl border border-outline-variant/10 shadow-sm overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-outline-variant/10 bg-surface-container-low/50">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-full bg-brand-blue flex items-center justify-center shrink-0 overflow-hidden">
                      {s.userAvatar ? (
                        <img
                          src={s.userAvatar}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-white text-[9px] font-headline font-bold">
                          {(s.userName || "U").slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <p className="text-[13px] font-body font-semibold text-on-surface truncate">
                      {s.userName}
                    </p>
                    {s.location && (
                      <span
                        className={`text-[9px] font-label font-bold uppercase px-1.5 py-0.5 rounded-full ${
                          s.location === "lab"
                            ? "bg-blue-500/10 text-blue-500"
                            : "bg-purple-500/10 text-purple-500"
                        }`}
                      >
                        {s.location === "lab" ? "🏢 Lab" : "🏠 Remote"}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 text-secondary">
                      <Clock size={11} />
                      <span className="text-[10px] font-label">
                        {formatTime(s.createdAt)}
                      </span>
                    </div>
                    {s.uid === user?.id && (
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="p-1 rounded-full hover:bg-red-500/10 text-secondary hover:text-red-500 transition-all"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-outline-variant/10">
                  {[
                    { label: "Yesterday", value: s.yesterday },
                    { label: "Today", value: s.today },
                    { label: "Blockers", value: s.blockers },
                  ]
                    .filter(({ value }) => value)
                    .map(({ label, value }) => (
                      <div key={label} className="flex">
                        <div className="w-24 shrink-0 px-3 py-2 bg-surface-container-low/30 flex items-start">
                          <span className="text-[10px] font-label font-semibold text-secondary uppercase tracking-wider">
                            {label}
                          </span>
                        </div>
                        <p className="flex-1 px-3 py-2 text-[13px] font-body text-on-surface leading-relaxed whitespace-pre-wrap">
                          {value}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
