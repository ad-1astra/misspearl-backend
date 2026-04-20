"use client";

import { useState, useEffect, useMemo } from "react";
import {
  collection,
  query,
  where,
  limit,
  onSnapshot,
} from "firebase/firestore";
import {
  LayoutDashboard,
  CheckCircle,
  Clock,
  ListTodo,
  FolderKanban,
  MessageCircle,
  ChevronRight,
  Megaphone,
  ClipboardList,
  Flame,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { seedDemoProject } from "@/lib/seed-data";

function formatRelative(ts) {
  if (!ts?.toDate) return "";
  const d = ts.toDate();
  const now = new Date();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(diff / 3600000);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/* ── Mini Streak Calendar ── */
function StreakCalendar({ standupDates }) {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  // Build set of date strings the user posted standups (YYYY-MM-DD)
  const postedSet = useMemo(() => new Set(standupDates), [standupDates]);

  // Days in current month
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay(); // 0=Sun
  const monthName = new Date(currentYear, currentMonth).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" },
  );

  const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

  const cells = [];
  // Empty cells for offset
  for (let i = 0; i < firstDayOfWeek; i++) {
    cells.push(<div key={`empty-${i}`} />);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const isToday = d === today.getDate();
    const posted = postedSet.has(dateStr);
    const isPast = d < today.getDate();

    cells.push(
      <div
        key={d}
        className={`w-7 h-7 flex items-center justify-center rounded-md text-[10px] font-label font-bold transition-all ${
          posted
            ? "bg-green-500 text-white"
            : isToday
              ? "ring-2 ring-brand-orange ring-offset-1 ring-offset-background text-on-surface"
              : isPast
                ? "text-secondary/30"
                : "text-secondary/50"
        }`}
      >
        {d}
      </div>,
    );
  }

  return (
    <div className="bg-surface rounded-xl border border-outline-variant/15 p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-headline font-bold text-on-surface">
          {monthName}
        </h3>
        <span className="text-[10px] font-label text-secondary">
          Standup days
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {dayLabels.map((l, i) => (
          <div
            key={`label-${i}`}
            className="w-7 h-5 flex items-center justify-center text-[9px] font-label font-bold text-secondary/60"
          >
            {l}
          </div>
        ))}
        {cells}
      </div>
    </div>
  );
}

export default function DashboardTab({ user, db, setTab }) {
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [recentMessages, setRecentMessages] = useState([]);
  const [allStandups, setAllStandups] = useState([]);
  const [seeding, setSeeding] = useState(false);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  // Load projects
  useEffect(() => {
    if (!db) return;
    try {
      const unsub = onSnapshot(
        query(collection(db, "projects"), limit(5)),
        (snap) => {
          try {
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setProjects(data);
          } catch (e) {
            console.error("Error processing projects snapshot:", e);
          }
        },
        (error) => console.error("Projects listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from projects:", e);
        }
      };
    } catch (err) {
      console.error("Projects listener failed:", err, { db });
      return () => {};
    }
  }, [db]);

  // Load all tasks (for stats)
  useEffect(() => {
    if (!db) return;
    try {
      const unsub = onSnapshot(
        collection(db, "tasks"),
        (snap) => {
          try {
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setTasks(data);
          } catch (e) {
            console.error("Error processing tasks snapshot:", e);
          }
        },
        (error) => console.error("Tasks listener error:", error)
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from tasks:", e);
        }
      };
    } catch (err) {
      console.error("Tasks listener failed:", err, { db });
      return () => {};
    }
  }, [db]);

  // Recent chat messages
  useEffect(() => {
    if (!db) return;
    try {
      const unsub = onSnapshot(
        query(collection(db, "channels", "lab_chat", "messages"), limit(5)),
        (snap) => {
          try {
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (b.ts?.seconds || 0) - (a.ts?.seconds || 0));
            setRecentMessages(data);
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
    } catch (err) {
      console.error("Messages listener failed:", err, { db });
      return () => {};
    }
  }, [db]);

  // Load user's standups (for streak calculation)
  useEffect(() => {
    if (!db || !user?.id) return;
    try {
      const unsub = onSnapshot(
        query(
          collection(db, "channels", "lab_chat", "messages"),
          where("uid", "==", user.id),
          where("postType", "==", "standup")
        ),
        (snap) => {
          try {
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (b.ts?.seconds || 0) - (a.ts?.seconds || 0));
            setAllStandups(data);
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
    } catch (err) {
      console.error("Standups listener failed:", err, { db });
      return () => {};
    }
  }, [db, user?.id]);

  const firstName = user?.name?.split(" ")[0] || "there";

  // Stats
  const myTasks = tasks.filter(
    (t) => t.assignedUsers?.includes(user?.name) && t.status !== "completed",
  );
  const totalProjects = projects.length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;

  // Streak calculation
  const { streak, standupDates, postedToday } = useMemo(() => {
    const dates = allStandups
      .filter((s) => s.ts?.toDate)
      .map((s) => {
        const d = s.ts.toDate();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      });
    // Unique dates sorted descending
    const uniqueDates = [...new Set(dates)].sort().reverse();

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const postedToday = uniqueDates.includes(todayStr);

    // Calculate streak: consecutive days ending at today or yesterday
    let streakCount = 0;
    const checkDate = new Date(today);
    // If not posted today, check from yesterday
    if (!postedToday) {
      checkDate.setDate(checkDate.getDate() - 1);
    }
    for (let i = 0; i < 365; i++) {
      const dateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, "0")}-${String(checkDate.getDate()).padStart(2, "0")}`;
      if (uniqueDates.includes(dateStr)) {
        streakCount++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return { streak: streakCount, standupDates: uniqueDates, postedToday };
  }, [allStandups]);

  // Per-project stats
  const getProjectStats = (projectId) => {
    const projectTasks = tasks.filter((t) => t.projectId === projectId);
    const total = projectTasks.length;
    const done = projectTasks.filter((t) => t.status === "completed").length;
    return { total, done };
  };

  return (
    <div className="h-full overflow-auto bg-background">
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-6 space-y-6">
        {/* Greeting */}
        <div>
          <h1 className="font-headline text-2xl md:text-3xl font-bold text-on-surface">
            {greeting()}, {firstName}
          </h1>
          <p className="text-sm font-body text-secondary mt-1">
            Here&apos;s your overview for today
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-surface rounded-xl p-4 border border-outline-variant/15">
            <div className="flex items-center gap-2 mb-2">
              <FolderKanban size={16} className="text-brand-blue" />
              <span className="text-[11px] font-label font-bold text-secondary uppercase tracking-wider">
                Projects
              </span>
            </div>
            <p className="font-headline text-2xl font-bold text-on-surface">
              {totalProjects}
            </p>
          </div>

          <div className="bg-surface rounded-xl p-4 border border-outline-variant/15">
            <div className="flex items-center gap-2 mb-2">
              <ListTodo size={16} className="text-brand-orange" />
              <span className="text-[11px] font-label font-bold text-secondary uppercase tracking-wider">
                My Tasks
              </span>
            </div>
            <p className="font-headline text-2xl font-bold text-on-surface">
              {myTasks.length}
            </p>
          </div>

          <div className="bg-surface rounded-xl p-4 border border-outline-variant/15">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle size={16} className="text-green-500" />
              <span className="text-[11px] font-label font-bold text-secondary uppercase tracking-wider">
                Done
              </span>
            </div>
            <p className="font-headline text-2xl font-bold text-on-surface">
              {completedTasks}
            </p>
          </div>
        </div>

        {/* Streak + Calendar */}
        <div className="space-y-3">
          <div className="bg-surface rounded-xl p-4 border border-outline-variant/15">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${streak > 0 ? "bg-orange-500/10" : "bg-surface-container-high"}`}
                >
                  <Flame
                    size={24}
                    className={
                      streak > 0 ? "text-orange-500" : "text-secondary/40"
                    }
                  />
                </div>
                <div>
                  <p className="font-headline text-2xl font-bold text-on-surface">
                    {streak} day{streak !== 1 ? "s" : ""}
                  </p>
                  <p className="text-[11px] font-label text-secondary">
                    Standup streak
                  </p>
                </div>
              </div>
              {postedToday ? (
                <span className="text-[10px] font-label font-bold bg-green-500/10 text-green-500 px-3 py-1 rounded-full flex items-center gap-1">
                  <CheckCircle size={10} /> Posted today
                </span>
              ) : (
                <button
                  onClick={() => setTab("chat")}
                  className="text-[10px] font-label font-bold bg-brand-orange/10 text-brand-orange px-3 py-1.5 rounded-full hover:bg-brand-orange/20 transition-colors"
                >
                  Post standup
                </button>
              )}
            </div>
          </div>
          <StreakCalendar standupDates={standupDates} />
        </div>

        {/* Projects */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline text-base font-bold text-on-surface">
              Projects
            </h2>
            <button
              onClick={() => setTab("tasks")}
              className="text-[12px] font-label font-semibold text-brand-orange hover:underline flex items-center gap-1"
            >
              View all <ChevronRight size={14} />
            </button>
          </div>
          {projects.length === 0 ? (
            <div className="bg-surface rounded-xl p-6 border border-outline-variant/15 text-center">
              <FolderKanban
                size={24}
                className="mx-auto text-secondary/40 mb-2"
              />
              <p className="text-sm font-body text-secondary mb-3">
                No projects yet
              </p>
              <button
                onClick={async () => {
                  setSeeding(true);
                  try {
                    await seedDemoProject(
                      db,
                      user?.name || "User",
                      user?.id || "",
                    );
                  } catch (e) {
                    console.error(e);
                  }
                  setSeeding(false);
                }}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2 bg-brand-blue text-white text-xs font-headline font-bold rounded-lg hover:bg-brand-blue/90 active:scale-95 transition-all disabled:opacity-50"
              >
                <Sparkles size={14} />{" "}
                {seeding ? "Creating..." : "Load Demo Project"}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {projects.slice(0, 4).map((project) => {
                const stats = getProjectStats(project.id);
                const pct =
                  stats.total === 0
                    ? 0
                    : Math.round((stats.done / stats.total) * 100);
                return (
                  <div
                    key={project.id}
                    className="bg-surface rounded-xl p-3 border border-outline-variant/15 hover:bg-surface-container-low transition-colors cursor-pointer"
                    onClick={() => setTab("tasks")}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-brand-blue/10 flex items-center justify-center shrink-0">
                        <FolderKanban size={16} className="text-brand-blue" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-body font-semibold text-on-surface truncate">
                          {project.name}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex-1 h-1.5 rounded-full bg-surface-container-high overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${pct === 100 ? "bg-green-500" : "bg-brand-orange"}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-label font-bold text-secondary">
                            {stats.done}/{stats.total}
                          </span>
                        </div>
                      </div>
                      {pct === 100 && stats.total > 0 && (
                        <CheckCircle
                          size={16}
                          className="text-green-500 shrink-0"
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Chat */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline text-base font-bold text-on-surface">
              Recent Chat
            </h2>
            <button
              onClick={() => setTab("chat")}
              className="text-[12px] font-label font-semibold text-brand-orange hover:underline flex items-center gap-1"
            >
              Open chat <ChevronRight size={14} />
            </button>
          </div>
          {recentMessages.length === 0 ? (
            <div className="bg-surface rounded-xl p-6 border border-outline-variant/15 text-center">
              <MessageCircle
                size={24}
                className="mx-auto text-secondary/40 mb-2"
              />
              <p className="text-sm font-body text-secondary">
                No messages yet
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentMessages.map((m) => (
                <div
                  key={m.id}
                  className="bg-surface rounded-xl p-3 border border-outline-variant/15 hover:bg-surface-container-low transition-colors cursor-pointer"
                  onClick={() => setTab("chat")}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-5 h-5 rounded-full bg-brand-blue flex items-center justify-center shrink-0">
                      <span className="text-[9px] font-bold text-white">
                        {m.from?.slice(0, 1).toUpperCase() || "?"}
                      </span>
                    </div>
                    <span className="text-[12px] font-label font-semibold text-on-surface">
                      {m.from || "Unknown"}
                    </span>
                    {m.postType === "standup" && (
                      <span className="text-[9px] font-label font-bold bg-green-500/10 text-green-500 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                        <ClipboardList size={9} /> Standup
                      </span>
                    )}
                    {m.postType === "announcement" && (
                      <span className="text-[9px] font-label font-bold bg-brand-orange/10 text-brand-orange px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                        <Megaphone size={9} /> Announcement
                      </span>
                    )}
                    {m.postType === "request" && (
                      <span className="text-[9px] font-label font-bold bg-purple-500/10 text-purple-500 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                        <HelpCircle size={9} /> Request
                      </span>
                    )}
                    <span className="text-[10px] font-label text-secondary ml-auto">
                      {formatRelative(m.ts)}
                    </span>
                  </div>
                  <p className="text-[13px] font-body text-secondary line-clamp-1">
                    {m.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
