"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import {
  Sun,
  Moon,
  Camera,
  LogOut,
  Check,
  Loader2,
  Flame,
  FolderKanban,
  CheckCircle,
  ListTodo,
  Cpu,
  Bot,
  ShieldCheck,
  UserCog,
  UserCheck,
  Users,
  CalendarDays,
  MapPin,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Lightbulb,
} from "lucide-react";
import { useTheme } from "./theme-provider";
import { useAuth } from "@/lib/auth-context";
import {
  collection,
  query,
  where,
  onSnapshot,
} from "firebase/firestore";
import { db as firestoreDb } from "@/lib/firebase";

/* ── Mini Streak Calendar ── */
function StreakCalendar({ standupDates }) {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const postedSet = useMemo(() => new Set(standupDates), [standupDates]);
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(currentYear, currentMonth, 1).getDay();
  const monthName = new Date(currentYear, currentMonth).toLocaleDateString(
    "en-US",
    { month: "long", year: "numeric" },
  );
  const dayLabels = ["S", "M", "T", "W", "T", "F", "S"];

  const cells = [];
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(<div key={`e-${i}`} />);
  for (let d = 1; d <= daysInMonth; d++) {
    const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const isToday = d === today.getDate();
    const posted = postedSet.has(dateStr);
    const isPast = d < today.getDate();
    cells.push(
      <div
        key={d}
        className={`w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-md text-[10px] font-label font-bold transition-all ${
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
    <div className="bg-surface rounded-xl border border-outline-variant/15 p-3 sm:p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-headline font-bold text-on-surface">
          {monthName}
        </h3>
        <span className="text-[10px] font-label text-secondary">
          Standup days
        </span>
      </div>
      <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
        {dayLabels.map((l, i) => (
          <div
            key={`lbl-${i}`}
            className="w-6 h-6 sm:w-7 sm:h-5 flex items-center justify-center text-[9px] font-label font-bold text-secondary/60"
          >
            {l}
          </div>
        ))}
        {cells}
      </div>
    </div>
  );
}

/* ── Weekly Report ── */
function getWeekRange(offset = 0) {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day === 0 ? 7 : day) - 1) + offset * 7);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return { start: monday, end: sunday };
}

function formatDateShort(date) {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function WeeklyReport({ standups, userName }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const { start, end } = useMemo(() => getWeekRange(weekOffset), [weekOffset]);

  const weekStandups = useMemo(() => {
    return standups.filter((s) => {
      if (!s.ts?.toDate) return false;
      const d = s.ts.toDate();
      return d >= start && d <= end;
    });
  }, [standups, start, end]);

  const dayMap = useMemo(() => {
    const map = {};
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      map[key] = { label: DAY_NAMES[i], date: d, entries: [] };
    }
    weekStandups.forEach((s) => {
      const d = s.ts.toDate();
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      if (map[key]) map[key].entries.push(s);
    });
    return map;
  }, [weekStandups, start]);

  const isCurrentWeek = weekOffset === 0;
  const activeDays = Object.values(dayMap).filter(
    (d) => d.entries.length > 0,
  ).length;
  const totalStandups = weekStandups.length;
  const allBlockers = weekStandups
    .filter((s) => s.standupBlockers?.trim())
    .map((s) => ({ text: s.standupBlockers, date: s.ts.toDate() }));
  const allSkills = weekStandups
    .filter((s) => s.standupSkills?.trim())
    .map((s) => s.standupSkills.trim());

  const downloadReport = () => {
    const dateRange = `${formatDateShort(start)} – ${formatDateShort(end)}`;
    const daysHtml = Object.entries(dayMap)
      .filter(([, { entries }]) => entries.length > 0)
      .map(([, { label, date, entries }]) => {
        const entriesHtml = entries
          .map(
            (s) => `
          <div style="padding:8px 12px;border-left:3px solid #3B82F6;margin:6px 0;background:#f8fafc;border-radius:0 8px 8px 0;">
            ${s.standupLocation ? `<div style="font-size:11px;color:#6b7280;margin-bottom:4px;">📍 ${s.standupLocation === "lab" ? "In Lab" : "Remote"}</div>` : ""}
            ${s.standupYesterday ? `<div style="margin-bottom:3px;"><strong style="color:#374151;font-size:12px;">Yesterday:</strong> <span style="font-size:12px;color:#4b5563;">${escapeHtml(s.standupYesterday)}</span></div>` : ""}
            ${s.standupToday ? `<div style="margin-bottom:3px;"><strong style="color:#374151;font-size:12px;">Today:</strong> <span style="font-size:12px;color:#4b5563;">${escapeHtml(s.standupToday)}</span></div>` : ""}
            ${s.standupBlockers ? `<div style="margin-bottom:3px;"><strong style="color:#EF4444;font-size:12px;">⚠ Blockers:</strong> <span style="font-size:12px;color:#EF4444;">${escapeHtml(s.standupBlockers)}</span></div>` : ""}
            ${s.standupSkills ? `<div><strong style="color:#F59E0B;font-size:12px;">💡 Skills Learned:</strong> <span style="font-size:12px;color:#4b5563;">${escapeHtml(s.standupSkills)}</span></div>` : ""}
          </div>`,
          )
          .join("");
        return `
        <div style="margin-bottom:16px;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
            <span style="font-weight:700;color:#F97316;font-size:13px;">${label}</span>
            <span style="font-size:11px;color:#9ca3af;">${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
          </div>
          ${entriesHtml}
        </div>`;
      })
      .join("");

    const skillsList =
      allSkills.length > 0
        ? `<div style="margin-top:24px;padding:16px;background:#FFFBEB;border:1px solid #FDE68A;border-radius:12px;">
            <h3 style="margin:0 0 10px 0;font-size:14px;color:#F59E0B;font-weight:700;">💡 Skills Learned This Week</h3>
            <ul style="margin:0;padding-left:18px;">${allSkills.map((s) => `<li style="font-size:12px;color:#4b5563;margin-bottom:4px;">${escapeHtml(s)}</li>`).join("")}</ul>
          </div>`
        : "";

    const blockersList =
      allBlockers.length > 0
        ? `<div style="margin-top:16px;padding:16px;background:#FEF2F2;border:1px solid #FECACA;border-radius:12px;">
            <h3 style="margin:0 0 10px 0;font-size:14px;color:#EF4444;font-weight:700;">⚠ Blockers Encountered</h3>
            <ul style="margin:0;padding-left:18px;">${allBlockers.map((b) => `<li style="font-size:12px;color:#4b5563;margin-bottom:4px;">${escapeHtml(b.text)}</li>`).join("")}</ul>
          </div>`
        : "";

    const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Weekly Report - ${escapeHtml(userName)}</title>
<style>
  @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin:0; padding:40px; color:#1f2937; background:#fff; }
</style></head><body>
<div style="max-width:680px;margin:0 auto;">
  <!-- Header -->
  <div style="display:flex;align-items:center;gap:16px;padding-bottom:20px;border-bottom:2px solid #F97316;margin-bottom:24px;">
    <img src="/pearl-logo.png" alt="Pearl Labs" style="height:48px;width:48px;object-fit:contain;border-radius:8px;" />
    <div>
      <h1 style="margin:0;font-size:22px;color:#1e293b;font-weight:800;">Pearl Labs Uganda</h1>
      <p style="margin:2px 0 0;font-size:12px;color:#6b7280;">Weekly Activity Report</p>
    </div>
  </div>

  <!-- Member info -->
  <div style="background:#F0F6FF;border:1px solid #BFDBFE;border-radius:12px;padding:16px;margin-bottom:24px;">
    <h2 style="margin:0 0 4px 0;font-size:16px;color:#1e40af;font-weight:700;">${escapeHtml(userName)}</h2>
    <p style="margin:0;font-size:13px;color:#3b82f6;font-weight:600;">${dateRange}</p>
  </div>

  <!-- Summary -->
  <div style="display:flex;gap:12px;margin-bottom:24px;">
    <div style="flex:1;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:12px;text-align:center;">
      <div style="font-size:24px;font-weight:800;color:#16a34a;">${activeDays}</div>
      <div style="font-size:10px;color:#6b7280;font-weight:600;text-transform:uppercase;">Active Days</div>
    </div>
    <div style="flex:1;background:#eff6ff;border:1px solid #bfdbfe;border-radius:10px;padding:12px;text-align:center;">
      <div style="font-size:24px;font-weight:800;color:#2563eb;">${totalStandups}</div>
      <div style="font-size:10px;color:#6b7280;font-weight:600;text-transform:uppercase;">Standups</div>
    </div>
    <div style="flex:1;background:${allBlockers.length > 0 ? "#fef2f2;border:1px solid #fecaca" : "#f0fdf4;border:1px solid #bbf7d0"};border-radius:10px;padding:12px;text-align:center;">
      <div style="font-size:24px;font-weight:800;color:${allBlockers.length > 0 ? "#ef4444" : "#16a34a"};">${allBlockers.length}</div>
      <div style="font-size:10px;color:#6b7280;font-weight:600;text-transform:uppercase;">Blockers</div>
    </div>
  </div>

  <!-- Day breakdown -->
  <h3 style="font-size:14px;color:#1e293b;font-weight:700;margin-bottom:12px;">Daily Breakdown</h3>
  ${totalStandups === 0 ? '<p style="text-align:center;color:#9ca3af;font-size:13px;padding:20px 0;">No standups recorded this week</p>' : daysHtml}

  ${skillsList}
  ${blockersList}

  <!-- Footer -->
  <div style="margin-top:32px;padding-top:16px;border-top:1px solid #e5e7eb;text-align:center;">
    <p style="font-size:10px;color:#9ca3af;margin:0;">Generated by Pearl Labs Dashboard · ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</p>
  </div>
</div>
</body></html>`;

    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (win) {
      win.addEventListener("load", () => {
        setTimeout(() => {
          win.print();
          URL.revokeObjectURL(url);
        }, 300);
      });
    }
  };

  return (
    <div className="bg-surface rounded-xl border border-outline-variant/15 p-4 space-y-4">
      {/* Header with nav */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-brand-blue" />
            <h3 className="text-sm font-headline font-bold text-on-surface">
              Weekly Report
            </h3>
          </div>
          <p className="text-[11px] font-label text-secondary mt-0.5">
            {formatDateShort(start)} – {formatDateShort(end)}
            {isCurrentWeek && (
              <span className="ml-1.5 text-brand-orange font-semibold">
                This week
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setWeekOffset((o) => o - 1)}
            className="p-1.5 rounded-lg hover:bg-surface-container text-secondary hover:text-on-surface transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          {weekOffset !== 0 && (
            <button
              onClick={() => setWeekOffset(0)}
              className="px-2 py-1 rounded-lg text-[10px] font-label font-bold text-brand-orange hover:bg-brand-orange/10 transition-colors"
            >
              Today
            </button>
          )}
          <button
            onClick={() => setWeekOffset((o) => o + 1)}
            disabled={isCurrentWeek}
            className="p-1.5 rounded-lg hover:bg-surface-container text-secondary hover:text-on-surface transition-colors disabled:opacity-30"
          >
            <ChevronRight size={16} />
          </button>
          {totalStandups > 0 && (
            <button
              onClick={downloadReport}
              className="ml-1 p-1.5 rounded-lg hover:bg-brand-blue/10 text-brand-blue transition-colors"
              title="Download report"
            >
              <Download size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
        <div className="bg-surface-container-low rounded-lg p-2.5 text-center">
          <p className="font-headline text-lg font-bold text-on-surface">
            {activeDays}
          </p>
          <p className="text-[9px] font-label text-secondary">Active days</p>
        </div>
        <div className="bg-surface-container-low rounded-lg p-2.5 text-center">
          <p className="font-headline text-lg font-bold text-on-surface">
            {totalStandups}
          </p>
          <p className="text-[9px] font-label text-secondary">Standups</p>
        </div>
        <div className="bg-surface-container-low rounded-lg p-2.5 text-center">
          <p
            className={`font-headline text-lg font-bold ${allBlockers.length > 0 ? "text-red-400" : "text-green-500"}`}
          >
            {allBlockers.length}
          </p>
          <p className="text-[9px] font-label text-secondary">Blockers</p>
        </div>
      </div>

      {/* Day-by-day breakdown */}
      {totalStandups === 0 ? (
        <p className="text-[12px] font-body text-secondary/60 text-center py-4">
          No standups this week
        </p>
      ) : (
        <div className="space-y-2">
          {Object.entries(dayMap).map(([key, { label, date, entries }]) => {
            if (entries.length === 0) return null;
            return (
              <div
                key={key}
                className="bg-surface-container-low rounded-lg p-3 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-label font-bold text-brand-orange">
                    {label}
                  </span>
                  <span className="text-[10px] font-label text-secondary">
                    {date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                {entries.map((s, idx) => (
                  <div
                    key={s.id || idx}
                    className="space-y-1 pl-2 border-l-2 border-brand-blue/30"
                  >
                    {s.standupLocation && (
                      <div className="flex items-center gap-1 text-[10px] font-label text-secondary">
                        <MapPin size={10} />
                        {s.standupLocation === "lab" ? "In Lab" : "Remote"}
                      </div>
                    )}
                    {s.standupYesterday && (
                      <div>
                        <span className="text-[10px] font-label font-bold text-secondary">
                          Yesterday:{" "}
                        </span>
                        <span className="text-[11px] font-body text-on-surface">
                          {s.standupYesterday}
                        </span>
                      </div>
                    )}
                    {s.standupToday && (
                      <div>
                        <span className="text-[10px] font-label font-bold text-secondary">
                          Today:{" "}
                        </span>
                        <span className="text-[11px] font-body text-on-surface">
                          {s.standupToday}
                        </span>
                      </div>
                    )}
                    {s.standupBlockers && (
                      <div className="flex items-start gap-1">
                        <AlertTriangle
                          size={10}
                          className="text-red-400 mt-0.5 shrink-0"
                        />
                        <span className="text-[11px] font-body text-red-400">
                          {s.standupBlockers}
                        </span>
                      </div>
                    )}
                    {s.standupSkills && (
                      <div className="flex items-start gap-1">
                        <Lightbulb
                          size={10}
                          className="text-yellow-500 mt-0.5 shrink-0"
                        />
                        <span className="text-[11px] font-body text-on-surface">
                          {s.standupSkills}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Skills summary */}
      {allSkills.length > 0 && (
        <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <Lightbulb size={12} className="text-yellow-500" />
            <span className="text-[11px] font-label font-bold text-yellow-500">
              Skills Learned This Week
            </span>
          </div>
          <ul className="space-y-1 pl-4">
            {allSkills.map((skill, i) => (
              <li
                key={i}
                className="text-[11px] font-body text-on-surface list-disc"
              >
                {skill}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function ProfileTab({ user, onSignOut, db }) {
  const [name, setName] = useState(user.name);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef();
  const { theme, toggleTheme } = useTheme();
  const { updateUserName, role, team } = useAuth();

  const ROLE_CONFIG = {
    admin: {
      label: "Admin",
      color: "bg-red-500/10 text-red-500",
      icon: ShieldCheck,
    },
    facilitator: {
      label: "Facilitator",
      color: "bg-purple-500/10 text-purple-500",
      icon: UserCog,
    },
    support: {
      label: "Support",
      color: "bg-blue-500/10 text-blue-500",
      icon: UserCheck,
    },
    member: {
      label: "Member",
      color: "bg-secondary/10 text-secondary",
      icon: Users,
    },
  };
  const TEAM_CONFIG = {
    robotics: {
      label: "Robotics",
      color: "bg-brand-orange/10 text-brand-orange",
      icon: Cpu,
    },
    ai: { label: "AI", color: "bg-brand-blue/10 text-brand-blue", icon: Bot },
  };
  const roleInfo = ROLE_CONFIG[role] || ROLE_CONFIG.member;
  const teamInfo = team ? TEAM_CONFIG[team] : null;

  // Stats data
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [allStandups, setAllStandups] = useState([]);

  useEffect(() => {
    if (!firestoreDb) return;
    try {
      const unsub = onSnapshot(
        collection(firestoreDb, "tasks"),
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
      console.error("Tasks listener failed:", err, { firestoreDb });
      return () => {};
    }
  }, [firestoreDb]);

  useEffect(() => {
    if (!firestoreDb) return;
    try {
      const unsub = onSnapshot(
        collection(firestoreDb, "projects"),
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
      console.error("Projects listener failed:", err, { firestoreDb });
      return () => {};
    }
  }, [firestoreDb]);

  useEffect(() => {
    if (!firestoreDb || !user?.id) return;
    try {
      const unsub = onSnapshot(
        query(
          collection(firestoreDb, "channels", "lab_chat", "messages"),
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
      console.error("Standups listener failed:", err, { firestoreDb });
      return () => {};
    }
  }, [user?.id, firestoreDb]);

  const myTasks = tasks.filter(
    (t) => t.assignedUsers?.includes(user?.name) && t.status !== "completed",
  );
  const completedTasks = tasks.filter((t) => t.status === "completed").length;

  const { streak, standupDates, postedToday } = useMemo(() => {
    const dates = allStandups
      .filter((s) => s.ts?.toDate)
      .map((s) => {
        const d = s.ts.toDate();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      });
    const uniqueDates = [...new Set(dates)].sort().reverse();
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const pt = uniqueDates.includes(todayStr);
    let sc = 0;
    const cd = new Date(today);
    if (!pt) cd.setDate(cd.getDate() - 1);
    for (let i = 0; i < 365; i++) {
      const ds = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, "0")}-${String(cd.getDate()).padStart(2, "0")}`;
      if (uniqueDates.includes(ds)) {
        sc++;
        cd.setDate(cd.getDate() - 1);
      } else break;
    }
    return { streak: sc, standupDates: uniqueDates, postedToday: pt };
  }, [allStandups]);

  const saveProfile = async () => {
    if (!name.trim() || name.trim() === user.name) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      return;
    }
    setSaving(true);
    try {
      await updateUserName(name.trim());
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error("Failed to update name:", e);
    }
    setSaving(false);
  };

  const handleAvatar = (e) => {
    const file = e.target.files[0];
    if (!file) return;
  };

  const inputClass =
    "w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/40 transition-all";

  return (
    <div className="h-full overflow-auto bg-background">
      <div className="px-4 sm:px-6 py-6 sm:py-8 max-w-2xl mx-auto">
        {/* Page Header */}
        <div className="mb-8">
          <h2 className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
            Profile
          </h2>
          <p className="text-sm font-label text-secondary mt-1">
            Your stats &amp; account settings
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 sm:gap-8">
          {/* Left: Avatar */}
          <div className="flex flex-col items-center md:items-start">
            <button
              onClick={() => fileRef.current?.click()}
              className="relative w-24 h-24 rounded-2xl overflow-hidden group ring-2 ring-outline-variant/30"
            >
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-brand-blue flex items-center justify-center text-white font-headline font-bold text-2xl">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera size={20} className="text-white" />
              </div>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatar}
            />
            <p className="text-[11px] font-label text-secondary mt-3">
              Click to change photo
            </p>

            {/* Status */}
            <div className="flex items-center gap-2 mt-4 px-3 py-2 bg-surface rounded-xl border border-outline-variant/20">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-[12px] font-label text-secondary">
                Online
              </span>
            </div>

            {/* Role & Team badges */}
            <div className="flex flex-col gap-2 mt-3 w-full">
              <div
                className={`flex items-center gap-2 px-3 py-2 rounded-xl ${roleInfo.color}`}
              >
                <roleInfo.icon size={14} />
                <span className="text-[12px] font-label font-bold">
                  {roleInfo.label}
                </span>
              </div>
              {teamInfo && (
                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl ${teamInfo.color}`}
                >
                  <teamInfo.icon size={14} />
                  <span className="text-[12px] font-label font-bold">
                    {teamInfo.label} Team
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Stats + Form */}
          <div className="space-y-5">
            {/* Bio Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-surface rounded-xl p-3 border border-outline-variant/15 text-center">
                <Flame
                  size={16}
                  className={`mx-auto mb-1 ${streak > 0 ? "text-orange-500" : "text-secondary/40"}`}
                />
                <p className="font-headline text-lg font-bold text-on-surface">
                  {streak}
                </p>
                <p className="text-[10px] font-label text-secondary">
                  Day streak
                </p>
              </div>
              <div className="bg-surface rounded-xl p-3 border border-outline-variant/15 text-center">
                <FolderKanban
                  size={16}
                  className="mx-auto mb-1 text-brand-blue"
                />
                <p className="font-headline text-lg font-bold text-on-surface">
                  {projects.length}
                </p>
                <p className="text-[10px] font-label text-secondary">
                  Projects
                </p>
              </div>
              <div className="bg-surface rounded-xl p-3 border border-outline-variant/15 text-center">
                <ListTodo
                  size={16}
                  className="mx-auto mb-1 text-brand-orange"
                />
                <p className="font-headline text-lg font-bold text-on-surface">
                  {myTasks.length}
                </p>
                <p className="text-[10px] font-label text-secondary">
                  Open tasks
                </p>
              </div>
              <div className="bg-surface rounded-xl p-3 border border-outline-variant/15 text-center">
                <CheckCircle
                  size={16}
                  className="mx-auto mb-1 text-green-500"
                />
                <p className="font-headline text-lg font-bold text-on-surface">
                  {completedTasks}
                </p>
                <p className="text-[10px] font-label text-secondary">
                  Completed
                </p>
              </div>
            </div>

            {/* Streak Calendar */}
            <StreakCalendar standupDates={standupDates} />

            {/* Weekly Report */}
            <WeeklyReport standups={allStandups} userName={user.name} />

            {/* Account Settings */}
            <div className="bg-surface rounded-2xl p-4 sm:p-6 border border-outline-variant/15 space-y-4">
              <div>
                <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Display Name
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Email
                </label>
                <input
                  value={user.email}
                  readOnly
                  className={`${inputClass} text-secondary cursor-not-allowed`}
                />
              </div>
              <button
                onClick={saveProfile}
                disabled={saving}
                className={`w-full py-3 rounded-xl font-headline font-bold text-sm transition-all active:scale-[0.98] ${
                  saved
                    ? "bg-green-500 text-white"
                    : "bg-brand-blue text-white hover:bg-brand-blue/90"
                } disabled:opacity-60`}
              >
                {saving ? "Saving..." : saved ? "✓ Saved!" : "Save Changes"}
              </button>
            </div>

            {/* Appearance */}
            <div className="bg-surface rounded-2xl p-4 sm:p-6 border border-outline-variant/15">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {theme === "dark" ? (
                    <Moon size={18} className="text-brand-orange" />
                  ) : (
                    <Sun size={18} className="text-brand-orange" />
                  )}
                  <div>
                    <p className="text-sm font-body font-semibold text-on-surface">
                      Appearance
                    </p>
                    <p className="text-[11px] font-label text-secondary">
                      {theme === "dark" ? "Dark mode" : "Light mode"}
                    </p>
                  </div>
                </div>
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    toggleTheme();
                  }}
                  className={`relative w-14 h-8 rounded-full transition-colors duration-200 touch-manipulation select-none ${
                    theme === "dark" ? "bg-brand-orange" : "bg-secondary/30"
                  }`}
                >
                  <div
                    className={`absolute top-1 w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-200 ${
                      theme === "dark" ? "translate-x-7" : "translate-x-1"
                    }`}
                  >
                    <div className="w-full h-full flex items-center justify-center">
                      {theme === "dark" ? (
                        <Moon size={12} className="text-brand-orange" />
                      ) : (
                        <Sun size={12} className="text-secondary" />
                      )}
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Sign Out */}
            <button
              onClick={onSignOut}
              className="w-full py-3 rounded-xl font-headline font-bold text-sm border border-outline-variant/30 text-secondary hover:bg-surface-container-low transition-all flex items-center justify-center gap-2"
            >
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
