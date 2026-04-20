"use client";

import { useState, useEffect, useMemo } from "react";
import { auth } from "@/lib/firebase";
import {
  ShieldCheck,
  BarChart3,
  ListTodo,
  CheckCircle,
  Clock,
  Users,
  TrendingUp,
  ClipboardList,
  Shield,
  FolderKanban,
  ChevronRight,
  ArrowLeft,
  Plus,
  X,
  Trash2,
  Edit3,
  AlertTriangle,
  Flame,
  Bot,
  Cpu,
  UserCheck,
  UserCog,
  Search,
  Settings,
  UserPlus,
  Check,
  XCircle,
  GraduationCap,
  Building,
  Bell,
  Send,
  Mail,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import {
  collection,
  onSnapshot,
  doc,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
  getDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { functions } from "@/lib/firebase";
import { emailTaskAssignment } from "@/lib/notifications";
import { seedChatUsers } from "@/lib/seed-data";

/* ── Roles & Teams config ── */
const ROLES = [
  {
    value: "admin",
    label: "Admin",
    color: "bg-red-500/10 text-red-500",
    icon: ShieldCheck,
  },
  {
    value: "facilitator",
    label: "Facilitator",
    color: "bg-purple-500/10 text-purple-500",
    icon: UserCog,
  },
  {
    value: "support",
    label: "Support",
    color: "bg-blue-500/10 text-blue-500",
    icon: UserCheck,
  },
  {
    value: "member",
    label: "Member",
    color: "bg-secondary/10 text-secondary",
    icon: Users,
  },
];

const TEAMS = [
  { value: "", label: "Unassigned", color: "bg-secondary/10 text-secondary" },
  {
    value: "robotics",
    label: "Robotics",
    color: "bg-brand-orange/10 text-brand-orange",
    icon: Cpu,
  },
  {
    value: "ai",
    label: "AI",
    color: "bg-brand-blue/10 text-brand-blue",
    icon: Bot,
  },
];

function getRoleConfig(role) {
  return ROLES.find((r) => r.value === role) || ROLES[3];
}
function getTeamConfig(team) {
  return TEAMS.find((t) => t.value === team) || TEAMS[0];
}

/* ── Stat Card ── */
function StatCard({ label, value, icon, color }) {
  return (
    <div className="bg-surface rounded-2xl border border-outline-variant/10 p-4 shadow-sm">
      <div
        className={`w-9 h-9 rounded-xl ${color} flex items-center justify-center mb-3`}
      >
        {icon}
      </div>
      <p className="font-headline text-xl sm:text-2xl font-bold text-on-surface">
        {value}
      </p>
      <p className="text-[11px] font-label text-secondary mt-0.5">{label}</p>
    </div>
  );
}

/* ── Progress Bar ── */
function ProgressBar({ label, value, total, color }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[12px] font-body font-semibold text-on-surface">
          {label}
        </span>
        <span className="text-[11px] font-label text-secondary">
          {value}/{total} ({pct}%)
        </span>
      </div>
      <div className="h-2 bg-surface-container-low rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   SUB-TAB: Users & Permissions
   ═══════════════════════════════════════ */
function UsersTab({ allUsers, user, db, tasks, chatMessages }) {
  const [search, setSearch] = useState("");
  const [filterTeam, setFilterTeam] = useState("all");
  const [filterRole, setFilterRole] = useState("all");
  const [editingUser, setEditingUser] = useState(null);

  const filtered = useMemo(() => {
    return allUsers.filter((u) => {
      const matchSearch =
        !search ||
        u.name?.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase());
      const matchTeam = filterTeam === "all" || (u.team || "") === filterTeam;
      const matchRole =
        filterRole === "all" || (u.role || "member") === filterRole;
      return matchSearch && matchTeam && matchRole;
    });
  }, [allUsers, search, filterTeam, filterRole]);

  const updateUserField = async (uid, field, value) => {
    if (!db) return;
    await setDoc(doc(db, "users", uid), { [field]: value }, { merge: true });
  };

  const getUserStreak = (uid) => {
    const userStandups = chatMessages.filter(
      (m) => m.uid === uid && m.postType === "standup" && m.ts?.toDate,
    );
    const dates = userStandups.map((s) => {
      const d = s.ts.toDate();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    });
    const uniqueDates = [...new Set(dates)].sort().reverse();
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    let streak = 0;
    const cd = new Date(today);
    if (!uniqueDates.includes(todayStr)) cd.setDate(cd.getDate() - 1);
    for (let i = 0; i < 365; i++) {
      const ds = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, "0")}-${String(cd.getDate()).padStart(2, "0")}`;
      if (uniqueDates.includes(ds)) {
        streak++;
        cd.setDate(cd.getDate() - 1);
      } else break;
    }
    return streak;
  };

  const getUserTaskCount = (userName) =>
    tasks.filter(
      (t) => t.assignedUsers?.includes(userName) && t.status !== "completed",
    ).length;

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary/50"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
              className="w-full pl-9 pr-4 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
            />
          </div>
          <select
            value={filterTeam}
            onChange={(e) => setFilterTeam(e.target.value)}
            className="px-3 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
          >
            <option value="all">All Teams</option>
            <option value="robotics">Robotics</option>
            <option value="ai">AI</option>
            <option value="">Unassigned</option>
          </select>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
          >
            <option value="all">All Roles</option>
            {ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <p className="text-[11px] font-label text-secondary mt-2">
          {filtered.length} user{filtered.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* User Cards */}
      <div className="space-y-2">
        {filtered.map((u) => {
          const roleConfig = getRoleConfig(u.role);
          const teamConfig = getTeamConfig(u.team);
          const isSelf = u.id === user?.id;
          const streak = getUserStreak(u.id);
          const openTasks = getUserTaskCount(u.name);
          const isEditing = editingUser === u.id;

          return (
            <div
              key={u.id}
              className="bg-surface rounded-xl border border-outline-variant/10 p-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center shrink-0 overflow-hidden">
                  {u.avatar ? (
                    <img
                      src={u.avatar}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[11px] font-headline font-bold text-primary">
                      {(u.name || "U").slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-[13px] font-body font-semibold text-on-surface">
                      {u.name}
                      {isSelf ? " (you)" : ""}
                    </p>
                    <span
                      className={`text-[9px] font-label font-bold px-2 py-0.5 rounded-full ${roleConfig.color}`}
                    >
                      {roleConfig.label}
                    </span>
                    {u.team && (
                      <span
                        className={`text-[9px] font-label font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${teamConfig.color}`}
                      >
                        {teamConfig.icon && <teamConfig.icon size={9} />}
                        {teamConfig.label}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-label text-secondary truncate">
                    {u.email}
                  </p>
                  <div className="flex items-center gap-3 mt-1.5 text-[10px] font-label text-secondary">
                    <span className="flex items-center gap-1">
                      <Flame
                        size={10}
                        className={streak > 0 ? "text-orange-500" : ""}
                      />{" "}
                      {streak} day streak
                    </span>
                    <span className="flex items-center gap-1">
                      <ListTodo size={10} /> {openTasks} tasks
                    </span>
                  </div>
                </div>
                {!isSelf && (
                  <button
                    onClick={() => setEditingUser(isEditing ? null : u.id)}
                    className="p-2 rounded-lg text-secondary hover:bg-surface-container-high transition-all shrink-0"
                  >
                    <Edit3 size={14} />
                  </button>
                )}
              </div>

              {isEditing && !isSelf && (
                <div className="mt-4 pt-4 border-t border-outline-variant/15 space-y-3">
                  <div>
                    <label className="block text-[10px] font-label font-bold text-secondary uppercase tracking-wider mb-2">
                      Role
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {ROLES.map((r) => (
                        <button
                          key={r.value}
                          onClick={() => {
                            if (
                              r.value === "admin" &&
                              !window.confirm(
                                `Make ${u.name} an Admin? They will have full admin access.`,
                              )
                            )
                              return;
                            updateUserField(u.id, "role", r.value);
                          }}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-label font-bold transition-all active:scale-95 ${
                            (u.role || "member") === r.value
                              ? `${r.color} ring-2 ring-offset-1 ring-offset-surface ring-current`
                              : "bg-surface-container-low text-secondary hover:bg-surface-container-high"
                          }`}
                        >
                          <r.icon size={12} />
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-label font-bold text-secondary uppercase tracking-wider mb-2">
                      Team / Track
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {TEAMS.map((t) => (
                        <button
                          key={t.value}
                          onClick={() => updateUserField(u.id, "team", t.value)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-label font-bold transition-all active:scale-95 ${
                            (u.team || "") === t.value
                              ? `${t.color} ring-2 ring-offset-1 ring-offset-surface ring-current`
                              : "bg-surface-container-low text-secondary hover:bg-surface-container-high"
                          }`}
                        >
                          {t.icon && <t.icon size={12} />}
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   SUB-TAB: Analytics
   ═══════════════════════════════════════ */
function AnalyticsTab({ allUsers, tasks, chatMessages, projects }) {
  const now = Date.now();
  const weekAgo = now - 7 * 86400000;

  const totalTasks = tasks.length;
  const pending = tasks.filter((t) => t.status === "pending").length;
  const inProgress = tasks.filter((t) => t.status === "in-progress").length;
  const completed = tasks.filter((t) => t.status === "completed").length;

  const standups = chatMessages.filter((m) => m.postType === "standup");
  const requests = chatMessages.filter((m) => m.postType === "request");
  const announcements = chatMessages.filter(
    (m) => m.postType === "announcement",
  );

  const recentStandups = standups.filter((s) => {
    const ts = s.ts?.toDate ? s.ts.toDate().getTime() : 0;
    return ts > weekAgo;
  });

  const recentTasks = tasks.filter((t) => {
    const ts = t.createdAt?.toDate ? t.createdAt.toDate().getTime() : 0;
    return ts > weekAgo;
  });

  const userStreaks = useMemo(() => {
    return allUsers
      .map((u) => {
        const userStandups = standups.filter(
          (m) => m.uid === u.id && m.ts?.toDate,
        );
        const dates = userStandups.map((s) => {
          const d = s.ts.toDate();
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        });
        const uniqueDates = [...new Set(dates)].sort().reverse();
        const today = new Date();
        const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
        const postedToday = uniqueDates.includes(todayStr);
        let streak = 0;
        const cd = new Date(today);
        if (!postedToday) cd.setDate(cd.getDate() - 1);
        for (let i = 0; i < 365; i++) {
          const ds = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, "0")}-${String(cd.getDate()).padStart(2, "0")}`;
          if (uniqueDates.includes(ds)) {
            streak++;
            cd.setDate(cd.getDate() - 1);
          } else break;
        }
        return { ...u, streak, postedToday, totalStandups: uniqueDates.length };
      })
      .sort((a, b) => b.streak - a.streak);
  }, [allUsers, standups]);

  const roboticsCount = allUsers.filter((u) => u.team === "robotics").length;
  const aiCount = allUsers.filter((u) => u.team === "ai").length;
  const unassignedCount = allUsers.filter((u) => !u.team).length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          label="Total Members"
          value={allUsers.length}
          icon={<Users size={18} className="text-white" />}
          color="bg-brand-blue"
        />
        <StatCard
          label="Total Tasks"
          value={totalTasks}
          icon={<ListTodo size={18} className="text-white" />}
          color="bg-brand-orange"
        />
        <StatCard
          label="Standups"
          value={standups.length}
          icon={<ClipboardList size={18} className="text-white" />}
          color="bg-purple-500"
        />
        <StatCard
          label="Requests"
          value={requests.length}
          icon={<AlertTriangle size={18} className="text-white" />}
          color="bg-red-500"
        />
      </div>

      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp size={16} className="text-brand-orange" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            This Week
          </h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 text-center">
          <div>
            <p className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              {recentTasks.length}
            </p>
            <p className="text-[10px] font-label text-secondary">New Tasks</p>
          </div>
          <div>
            <p className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              {recentStandups.length}
            </p>
            <p className="text-[10px] font-label text-secondary">Standups</p>
          </div>
          <div>
            <p className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              {projects.length}
            </p>
            <p className="text-[10px] font-label text-secondary">Projects</p>
          </div>
          <div>
            <p className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              {announcements.length}
            </p>
            <p className="text-[10px] font-label text-secondary">
              Announcements
            </p>
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-4 shadow-sm">
        <h3 className="font-headline text-sm font-bold text-on-surface mb-3">
          Team Breakdown
        </h3>
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="text-center p-3 bg-brand-orange/5 rounded-xl">
            <Cpu size={18} className="mx-auto mb-1 text-brand-orange" />
            <p className="font-headline text-base sm:text-lg font-bold text-on-surface">
              {roboticsCount}
            </p>
            <p className="text-[10px] font-label text-secondary">Robotics</p>
          </div>
          <div className="text-center p-3 bg-brand-blue/5 rounded-xl">
            <Bot size={18} className="mx-auto mb-1 text-brand-blue" />
            <p className="font-headline text-base sm:text-lg font-bold text-on-surface">
              {aiCount}
            </p>
            <p className="text-[10px] font-label text-secondary">AI</p>
          </div>
          <div className="text-center p-3 bg-secondary/5 rounded-xl">
            <Users size={18} className="mx-auto mb-1 text-secondary" />
            <p className="font-headline text-base sm:text-lg font-bold text-on-surface">
              {unassignedCount}
            </p>
            <p className="text-[10px] font-label text-secondary">Unassigned</p>
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 size={16} className="text-brand-blue" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Task Progress
          </h3>
        </div>
        <div className="space-y-3">
          <ProgressBar
            label="Completed"
            value={completed}
            total={totalTasks}
            color="bg-green-500"
          />
          <ProgressBar
            label="In Progress"
            value={inProgress}
            total={totalTasks}
            color="bg-brand-orange"
          />
          <ProgressBar
            label="Pending"
            value={pending}
            total={totalTasks}
            color="bg-blue-400"
          />
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Flame size={16} className="text-orange-500" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Streaks & Standup Attendance
          </h3>
        </div>
        <div className="space-y-2">
          {userStreaks.map((u, i) => {
            const teamCfg = getTeamConfig(u.team);
            return (
              <div
                key={u.id}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-surface-container-low/50"
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-headline font-bold text-white ${
                    i === 0
                      ? "bg-brand-orange"
                      : i === 1
                        ? "bg-brand-blue"
                        : i === 2
                          ? "bg-purple-500"
                          : "bg-secondary/40"
                  }`}
                >
                  {i + 1}
                </div>
                <div className="w-7 h-7 rounded-full bg-surface-container-highest flex items-center justify-center shrink-0 overflow-hidden">
                  {u.avatar ? (
                    <img
                      src={u.avatar}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-[9px] font-headline font-bold text-primary">
                      {(u.name || "U").slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] font-body font-semibold text-on-surface truncate">
                    {u.name}
                  </p>
                  {u.team && (
                    <span
                      className={`text-[8px] font-label font-bold px-1.5 py-0.5 rounded-full ${teamCfg.color}`}
                    >
                      {teamCfg.label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {u.postedToday && (
                    <span className="text-[8px] font-label font-bold px-1.5 py-0.5 rounded-full bg-green-500/10 text-green-500">
                      Today ✓
                    </span>
                  )}
                  <div className="text-right">
                    <p className="text-[12px] font-headline font-bold text-on-surface flex items-center gap-1">
                      <Flame
                        size={11}
                        className={
                          u.streak > 0 ? "text-orange-500" : "text-secondary/30"
                        }
                      />
                      {u.streak}
                    </p>
                    <p className="text-[9px] font-label text-secondary">
                      {u.totalStandups} total
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {requests.length > 0 && (
        <div className="bg-surface rounded-2xl border border-outline-variant/10 p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-red-500" />
            <h3 className="font-headline text-sm font-bold text-on-surface">
              Recent Requests & Complaints
            </h3>
          </div>
          <div className="space-y-2">
            {requests.slice(0, 10).map((r) => (
              <div
                key={r.id}
                className="px-3 py-2.5 rounded-xl bg-red-500/5 border border-red-500/10"
              >
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-[11px] font-label font-bold text-red-500">
                    {r.userName}
                  </p>
                  <span className="text-[9px] font-label text-secondary">
                    {r.ts?.toDate
                      ? r.ts.toDate().toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })
                      : ""}
                  </span>
                </div>
                {r.requestTitle && (
                  <p className="text-[12px] font-body font-semibold text-on-surface">
                    {r.requestTitle}
                  </p>
                )}
                <p className="text-[11px] font-body text-secondary">
                  {r.requestDescription || r.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════
   SUB-TAB: Projects & Tasks
   ═══════════════════════════════════════ */
function ProjectsTab({ projects, tasks, allUsers, user, db }) {
  const [selectedProject, setSelectedProject] = useState(null);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [newProject, setNewProject] = useState({ name: "", description: "" });
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    assignedUserNames: [],
  });
  const [editingTask, setEditingTask] = useState(null);
  const [editTaskData, setEditTaskData] = useState({
    title: "",
    description: "",
    assignedUserNames: [],
  });
  const currentUser = user?.name || "Admin";

  const getProjectStats = (projectId) => {
    const pt = tasks.filter((t) => t.projectId === projectId);
    return {
      total: pt.length,
      done: pt.filter((t) => t.status === "completed").length,
    };
  };

  const handleCreateProject = async () => {
    if (!newProject.name.trim() || !db) return;
    await addDoc(collection(db, "projects"), {
      name: newProject.name.trim(),
      description: newProject.description.trim(),
      createdBy: currentUser,
      uid: user?.id || "",
      createdAt: serverTimestamp(),
    });
    setNewProject({ name: "", description: "" });
    setShowCreateProject(false);
  };

  const handleUpdateProject = async () => {
    if (!editingProject || !db) return;
    await updateDoc(doc(db, "projects", editingProject.id), {
      name: editingProject.name,
      description: editingProject.description,
    });
    const projectTasks = tasks.filter((t) => t.projectId === editingProject.id);
    for (const t of projectTasks)
      await updateDoc(doc(db, "tasks", t.id), {
        projectName: editingProject.name,
      });
    setEditingProject(null);
  };

  const handleDeleteProject = async (projectId) => {
    if (!db || !window.confirm("Delete this project and all its tasks?"))
      return;
    const pt = tasks.filter((t) => t.projectId === projectId);
    for (const t of pt) await deleteDoc(doc(db, "tasks", t.id));
    await deleteDoc(doc(db, "projects", projectId));
    if (selectedProject?.id === projectId) setSelectedProject(null);
  };

  const handleCreateTask = async () => {
    if (!newTask.title.trim() || !db || !selectedProject) return;
    await addDoc(collection(db, "tasks"), {
      title: newTask.title.trim(),
      description: newTask.description.trim(),
      creator: currentUser,
      createdAt: serverTimestamp(),
      status: "pending",
      projectId: selectedProject.id,
      projectName: selectedProject.name,
      media: [],
      assignedUsers: newTask.assignedUserNames.filter(Boolean),
      assignedTo: "",
      assignType: newTask.assignedUserNames.length > 0 ? "user" : "none",
      progress: [],
      uid: user?.id || "",
    });
    // Send email notifications to assigned users
    const assignees = newTask.assignedUserNames.filter(Boolean);
    if (assignees.length > 0) {
      emailTaskAssignment({
        taskTitle: newTask.title.trim(),
        taskDescription: newTask.description.trim(),
        projectName: selectedProject.name,
        dueDate: "",
        creator: currentUser,
        assignedUsers: assignees,
        allUsers,
        functions,
      }).catch((err) => console.error("Task email failed:", err));
    }

    setNewTask({ title: "", description: "", assignedUserNames: [] });
    setShowCreateTask(false);
  };

  const handleUpdateTask = async () => {
    if (!editingTask || !db) return;
    await updateDoc(doc(db, "tasks", editingTask.id), {
      title: editTaskData.title,
      description: editTaskData.description,
      assignedUsers: editTaskData.assignedUserNames,
    });
    setEditingTask(null);
  };

  const handleDeleteTask = async (taskId) => {
    if (!db || !window.confirm("Delete this task?")) return;
    await deleteDoc(doc(db, "tasks", taskId));
  };

  const handleChangeTaskStatus = async (taskId, newStatus) => {
    if (!db) return;
    const updates = { status: newStatus };
    if (newStatus === "completed")
      updates.completedAt = new Date().toISOString();
    await updateDoc(doc(db, "tasks", taskId), updates);
  };

  if (!selectedProject) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-[13px] font-label text-secondary">
            {projects.length} project{projects.length !== 1 ? "s" : ""}
          </p>
          <button
            onClick={() => setShowCreateProject(true)}
            className="flex items-center gap-2 px-4 py-2 bg-brand-orange text-white rounded-xl text-sm font-headline font-bold hover:bg-brand-orange/90 active:scale-95 transition-all"
          >
            <Plus size={14} /> New Project
          </button>
        </div>

        {projects.map((p) => {
          const stats = getProjectStats(p.id);
          const isEditingThis = editingProject?.id === p.id;
          return (
            <div
              key={p.id}
              className="bg-surface rounded-xl border border-outline-variant/10 p-4 shadow-sm"
            >
              {isEditingThis ? (
                <div className="space-y-3">
                  <input
                    value={editingProject.name}
                    onChange={(e) =>
                      setEditingProject((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/20 rounded-lg text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                  />
                  <textarea
                    value={editingProject.description}
                    onChange={(e) =>
                      setEditingProject((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    rows={2}
                    className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/20 rounded-lg text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/30 resize-vertical"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleUpdateProject}
                      className="px-4 py-2 bg-brand-blue text-white rounded-lg text-xs font-headline font-bold"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingProject(null)}
                      className="px-4 py-2 bg-surface-container-high text-secondary rounded-lg text-xs font-headline font-bold"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => setSelectedProject(p)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="flex items-center gap-2">
                      <FolderKanban
                        size={16}
                        className="text-brand-blue shrink-0"
                      />
                      <h3 className="font-headline text-sm font-bold text-on-surface">
                        {p.name}
                      </h3>
                      <ChevronRight
                        size={14}
                        className="text-secondary/40 ml-auto shrink-0"
                      />
                    </div>
                    {p.description && (
                      <p className="text-[11px] font-body text-secondary mt-1">
                        {p.description}
                      </p>
                    )}
                    <div className="mt-2">
                      <ProgressBar
                        label=""
                        value={stats.done}
                        total={stats.total}
                        color="bg-green-500"
                      />
                    </div>
                    <p className="text-[10px] font-label text-secondary mt-1">
                      {stats.total} tasks · {stats.done} done
                    </p>
                  </button>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => setEditingProject({ ...p })}
                      className="p-2 rounded-lg text-secondary hover:bg-surface-container-high transition-all"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteProject(p.id)}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {showCreateProject && (
          <div
            className="fixed inset-0 z-[1000] bg-black/40 flex items-end md:items-center justify-center md:p-5"
            onClick={() => setShowCreateProject(false)}
          >
            <div
              className="bg-surface rounded-t-2xl md:rounded-2xl p-6 w-full md:max-w-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-5">
                <h2 className="font-headline text-lg font-bold text-on-surface">
                  New Project
                </h2>
                <button
                  onClick={() => setShowCreateProject(false)}
                  className="text-secondary hover:text-on-surface"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="space-y-4">
                <input
                  value={newProject.name}
                  onChange={(e) =>
                    setNewProject((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder="Project name..."
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
                />
                <textarea
                  value={newProject.description}
                  onChange={(e) =>
                    setNewProject((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Description (optional)"
                  rows={2}
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/40 resize-vertical"
                />
              </div>
              <button
                onClick={handleCreateProject}
                disabled={!newProject.name.trim()}
                className="w-full mt-4 py-3.5 bg-brand-blue text-white rounded-xl font-headline font-bold text-sm disabled:opacity-30 hover:bg-brand-blue/90 active:scale-[0.98] transition-all"
              >
                Create Project
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const projectTasks = tasks.filter((t) => t.projectId === selectedProject.id);
  const pendingTasks = projectTasks.filter((t) => t.status === "pending");
  const inProgressTasks = projectTasks.filter(
    (t) => t.status === "in-progress",
  );
  const completedTasks = projectTasks.filter((t) => t.status === "completed");

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSelectedProject(null)}
          className="text-secondary hover:text-on-surface transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <h3 className="font-headline text-base font-bold text-on-surface">
            {selectedProject.name}
          </h3>
          <p className="text-[11px] font-label text-secondary">
            {projectTasks.length} tasks
          </p>
        </div>
        <button
          onClick={() => setShowCreateTask(true)}
          className="flex items-center gap-1.5 px-3 py-2 bg-brand-orange text-white rounded-xl text-xs font-headline font-bold hover:bg-brand-orange/90 active:scale-95 transition-all"
        >
          <Plus size={14} /> Add Task
        </button>
      </div>

      {[
        {
          label: "To Do",
          tasks: pendingTasks,
          icon: <ListTodo size={14} />,
          accent: "text-blue-500",
        },
        {
          label: "In Progress",
          tasks: inProgressTasks,
          icon: <Clock size={14} />,
          accent: "text-brand-orange",
        },
        {
          label: "Completed",
          tasks: completedTasks,
          icon: <CheckCircle size={14} />,
          accent: "text-green-500",
        },
      ].map((group) => (
        <div key={group.label}>
          <div className="flex items-center gap-2 mb-2">
            <span className={group.accent}>{group.icon}</span>
            <h4 className="text-[12px] font-headline font-bold text-on-surface">
              {group.label}
            </h4>
            <span className="text-[10px] font-label font-bold text-secondary bg-surface-container-high px-2 py-0.5 rounded-full">
              {group.tasks.length}
            </span>
          </div>
          {group.tasks.length === 0 && (
            <p className="text-[11px] font-label text-secondary/50 pl-6 mb-2">
              None
            </p>
          )}
          <div className="space-y-2 mb-3">
            {group.tasks.map((t) => {
              const isEditingThisTask = editingTask?.id === t.id;
              return (
                <div
                  key={t.id}
                  className="bg-surface rounded-xl border border-outline-variant/10 p-3 shadow-sm"
                >
                  {isEditingThisTask ? (
                    <div className="space-y-3">
                      <input
                        value={editTaskData.title}
                        onChange={(e) =>
                          setEditTaskData((p) => ({
                            ...p,
                            title: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/20 rounded-lg text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
                      />
                      <textarea
                        value={editTaskData.description}
                        onChange={(e) =>
                          setEditTaskData((p) => ({
                            ...p,
                            description: e.target.value,
                          }))
                        }
                        rows={2}
                        className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/20 rounded-lg text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/30 resize-vertical"
                      />
                      <div>
                        <label className="block text-[10px] font-label font-bold text-secondary uppercase mb-1">
                          Assign To
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {allUsers.map((u) => {
                            const sel = editTaskData.assignedUserNames.includes(
                              u.name,
                            );
                            return (
                              <button
                                key={u.id}
                                onClick={() =>
                                  setEditTaskData((p) => ({
                                    ...p,
                                    assignedUserNames: sel
                                      ? p.assignedUserNames.filter(
                                          (n) => n !== u.name,
                                        )
                                      : [...p.assignedUserNames, u.name],
                                  }))
                                }
                                className={`px-2 py-1 rounded-full text-[10px] font-label font-bold transition-all ${sel ? "bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/30" : "bg-surface-container-low text-secondary"}`}
                              >
                                {u.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={handleUpdateTask}
                          className="px-4 py-2 bg-brand-blue text-white rounded-lg text-xs font-headline font-bold"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingTask(null)}
                          className="px-4 py-2 bg-surface-container-high text-secondary rounded-lg text-xs font-headline font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-body font-semibold text-on-surface">
                          {t.title}
                        </p>
                        {t.description && (
                          <p className="text-[11px] font-body text-secondary mt-0.5 line-clamp-2">
                            {t.description}
                          </p>
                        )}
                        {t.assignedUsers?.length > 0 && (
                          <div className="flex gap-1 mt-2 flex-wrap">
                            {t.assignedUsers.map((a, i) => (
                              <span
                                key={i}
                                className="text-[9px] font-label font-semibold text-brand-blue bg-brand-blue/10 px-2 py-0.5 rounded-full"
                              >
                                {a}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <select
                          value={t.status}
                          onChange={(e) =>
                            handleChangeTaskStatus(t.id, e.target.value)
                          }
                          className="text-[10px] font-label bg-surface-container-low border border-outline-variant/20 rounded-lg px-2 py-1 text-on-surface focus:outline-none"
                        >
                          <option value="pending">To Do</option>
                          <option value="in-progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                        <button
                          onClick={() => {
                            setEditingTask(t);
                            setEditTaskData({
                              title: t.title,
                              description: t.description || "",
                              assignedUserNames: t.assignedUsers || [],
                            });
                          }}
                          className="p-1.5 rounded-lg text-secondary hover:bg-surface-container-high transition-all"
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteTask(t.id)}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 transition-all"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {showCreateTask && (
        <div
          className="fixed inset-0 z-[1000] bg-black/40 flex items-end md:items-center justify-center md:p-5"
          onClick={() => setShowCreateTask(false)}
        >
          <div
            className="bg-surface rounded-t-2xl md:rounded-2xl p-6 w-full md:max-w-md max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-5">
              <h2 className="font-headline text-lg font-bold text-on-surface">
                New Task
              </h2>
              <button
                onClick={() => setShowCreateTask(false)}
                className="text-secondary hover:text-on-surface"
              >
                <X size={20} />
              </button>
            </div>
            <p className="text-[11px] font-label text-brand-blue font-semibold mb-4">
              Project: {selectedProject.name}
            </p>
            <div className="space-y-4">
              <input
                value={newTask.title}
                onChange={(e) =>
                  setNewTask((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Task title..."
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
              />
              <textarea
                value={newTask.description}
                onChange={(e) =>
                  setNewTask((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Description..."
                rows={3}
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/40 resize-vertical"
              />
              <div>
                <label className="block text-[10px] font-label font-bold text-secondary uppercase mb-2">
                  Assign To
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {allUsers.map((u) => {
                    const sel = newTask.assignedUserNames.includes(u.name);
                    return (
                      <button
                        key={u.id}
                        onClick={() =>
                          setNewTask((p) => ({
                            ...p,
                            assignedUserNames: sel
                              ? p.assignedUserNames.filter((n) => n !== u.name)
                              : [...p.assignedUserNames, u.name],
                          }))
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-label font-bold transition-all ${sel ? "bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/30" : "bg-surface-container-low text-secondary hover:bg-surface-container-high"}`}
                      >
                        {u.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <button
              onClick={handleCreateTask}
              disabled={!newTask.title.trim()}
              className="w-full mt-4 py-3.5 bg-brand-blue text-white rounded-xl font-headline font-bold text-sm disabled:opacity-30 hover:bg-brand-blue/90 active:scale-[0.98] transition-all"
            >
              Create Task
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════
   SUB-TAB: Settings (Institutions & Levels)
   ═══════════════════════════════════════ */
function SettingsTab({ db }) {
  const [institutions, setInstitutions] = useState([]);
  const [levels, setLevels] = useState([]);
  const [newInstitution, setNewInstitution] = useState("");
  const [newLevel, setNewLevel] = useState("");
  const [loading, setLoading] = useState(true);
  const [seedingLoading, setSeedingLoading] = useState(false);
  const [seedingMessage, setSeedingMessage] = useState("");

  useEffect(() => {
    if (!db) return;
    const unsub = onSnapshot(doc(db, "settings", "signup_options"), (snap) => {
      const data = snap.data() || {};
      setInstitutions(data.institutions || []);
      setLevels(data.levels || []);
      setLoading(false);
    });
    return unsub;
  }, [db]);

  const addItem = async (field, value, setter) => {
    if (!value.trim() || !db) return;
    const ref = doc(db, "settings", "signup_options");
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, { [field]: [value.trim()] });
    } else {
      await updateDoc(ref, { [field]: arrayUnion(value.trim()) });
    }
    setter("");
  };

  const removeItem = async (field, value) => {
    if (!db) return;
    await updateDoc(doc(db, "settings", "signup_options"), {
      [field]: arrayRemove(value),
    });
  };

  if (loading)
    return (
      <p className="text-center text-sm text-secondary py-10">
        Loading settings...
      </p>
    );

  return (
    <div className="space-y-5">
      {/* Institutions */}
      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Building size={16} className="text-brand-blue" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Institutions
          </h3>
          <span className="text-[10px] font-label text-secondary bg-surface-container-high px-2 py-0.5 rounded-full">
            {institutions.length}
          </span>
        </div>
        <p className="text-[11px] font-label text-secondary mb-3">
          These appear as dropdown options during signup.
        </p>
        <div className="flex gap-2 mb-3">
          <input
            value={newInstitution}
            onChange={(e) => setNewInstitution(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" &&
              addItem("institutions", newInstitution, setNewInstitution)
            }
            placeholder="Add institution..."
            className="flex-1 px-3 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
          />
          <button
            onClick={() =>
              addItem("institutions", newInstitution, setNewInstitution)
            }
            disabled={!newInstitution.trim()}
            className="px-4 py-2.5 bg-brand-blue text-white rounded-xl text-xs font-headline font-bold disabled:opacity-30 hover:bg-brand-blue/90 active:scale-95 transition-all"
          >
            <Plus size={14} />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {institutions.map((inst) => (
            <span
              key={inst}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-blue/10 text-brand-blue rounded-full text-[11px] font-label font-bold"
            >
              <Building size={10} /> {inst}
              <button
                onClick={() => removeItem("institutions", inst)}
                className="ml-0.5 hover:text-red-500 transition-colors"
              >
                <X size={11} />
              </button>
            </span>
          ))}
          {institutions.length === 0 && (
            <p className="text-[11px] text-secondary/50 font-label">
              No institutions added yet
            </p>
          )}
        </div>
      </div>

      {/* Education Levels */}
      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <GraduationCap size={16} className="text-purple-500" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Education Levels
          </h3>
          <span className="text-[10px] font-label text-secondary bg-surface-container-high px-2 py-0.5 rounded-full">
            {levels.length}
          </span>
        </div>
        <p className="text-[11px] font-label text-secondary mb-3">
          Supported education levels that users choose from during signup.
        </p>
        <div className="flex gap-2 mb-3">
          <input
            value={newLevel}
            onChange={(e) => setNewLevel(e.target.value)}
            onKeyDown={(e) =>
              e.key === "Enter" && addItem("levels", newLevel, setNewLevel)
            }
            placeholder="Add level (e.g. Year 1, Masters, PhD)..."
            className="flex-1 px-3 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/30"
          />
          <button
            onClick={() => addItem("levels", newLevel, setNewLevel)}
            disabled={!newLevel.trim()}
            className="px-4 py-2.5 bg-purple-500 text-white rounded-xl text-xs font-headline font-bold disabled:opacity-30 hover:bg-purple-500/90 active:scale-95 transition-all"
          >
            <Plus size={14} />
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {levels.map((lvl) => (
            <span
              key={lvl}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-500/10 text-purple-500 rounded-full text-[11px] font-label font-bold"
            >
              <GraduationCap size={10} /> {lvl}
              <button
                onClick={() => removeItem("levels", lvl)}
                className="ml-0.5 hover:text-red-500 transition-colors"
              >
                <X size={11} />
              </button>
            </span>
          ))}
          {levels.length === 0 && (
            <p className="text-[11px] text-secondary/50 font-label">
              No levels added yet
            </p>
          )}
        </div>
      </div>

      {/* Seed Chat Users */}
      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Users size={16} className="text-brand-orange" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Seed Chat Users
          </h3>
        </div>
        <p className="text-[11px] font-label text-secondary mb-4">
          Populate the chat with all Pearl Labs team members and their profile pictures.
        </p>
        {seedingMessage && (
          <div className={`mb-4 p-3 rounded-lg text-[11px] font-body ${seedingMessage.includes("✓") ? "bg-green-500/10 text-green-600" : "bg-blue-500/10 text-blue-600"}`}>
            {seedingMessage}
          </div>
        )}
        <button
          onClick={async () => {
            try {
              setSeedingLoading(true);
              setSeedingMessage("Seeding users...");
              const result = await seedChatUsers(db);
              setSeedingMessage(`✓ Seeded ${result.seededCount} new user(s). ${result.skippedCount} already existed.`);
              setTimeout(() => setSeedingMessage(""), 5000);
            } catch (err) {
              setSeedingMessage(`✗ Error: ${err.message}`);
              console.error("Seed failed:", err);
            } finally {
              setSeedingLoading(false);
            }
          }}
          disabled={seedingLoading || !db}
          className="w-full px-4 py-3 bg-brand-orange text-white rounded-xl text-sm font-headline font-bold disabled:opacity-30 hover:bg-orange-600 active:scale-95 transition-all flex items-center justify-center gap-2"
        >
          {seedingLoading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Seeding...
            </>
          ) : (
            <>
              <UserPlus size={14} />
              Seed All Team Members
            </>
          )}
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   SUB-TAB: Access Requests
   ═══════════════════════════════════════ */
function AccessRequestsTab({ allUsers, db }) {
  const pending = allUsers.filter((u) => u.status === "pending");
  const denied = allUsers.filter((u) => u.status === "denied");

  const handleApprove = async (uid) => {
    if (!db) return;
    await updateDoc(doc(db, "users", uid), { status: "approved" });
  };

  const handleDeny = async (uid) => {
    if (!db) return;
    await updateDoc(doc(db, "users", uid), { status: "denied" });
  };

  return (
    <div className="space-y-5">
      {/* Pending */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <UserPlus size={16} className="text-brand-orange" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Pending Requests
          </h3>
          <span className="text-[10px] font-label font-bold text-brand-orange bg-brand-orange/10 px-2 py-0.5 rounded-full">
            {pending.length}
          </span>
        </div>
        {pending.length === 0 ? (
          <p className="text-[12px] font-label text-secondary/50 bg-surface rounded-xl p-4 text-center">
            No pending requests
          </p>
        ) : (
          <div className="space-y-2">
            {pending.map((u) => (
              <div
                key={u.id}
                className="bg-surface rounded-xl border border-brand-orange/20 p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-brand-orange/10 flex items-center justify-center shrink-0">
                    <span className="text-[11px] font-headline font-bold text-brand-orange">
                      {(u.name || "U").slice(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-body font-semibold text-on-surface">
                      {u.name}
                    </p>
                    <p className="text-[11px] font-label text-secondary">
                      {u.email}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2 text-[10px] font-label text-secondary">
                      {u.institution && (
                        <span className="bg-surface-container-high px-2 py-0.5 rounded-full">
                          {u.institution}
                        </span>
                      )}
                      {u.year && (
                        <span className="bg-surface-container-high px-2 py-0.5 rounded-full">
                          {u.year}
                        </span>
                      )}
                      {u.department && (
                        <span className="bg-surface-container-high px-2 py-0.5 rounded-full">
                          {u.department}
                        </span>
                      )}
                      {u.contact && (
                        <span className="bg-surface-container-high px-2 py-0.5 rounded-full">
                          {u.contact}
                        </span>
                      )}
                      {u.requestedRole && (
                        <span className="bg-purple-500/10 text-purple-500 px-2 py-0.5 rounded-full">
                          Wants: {u.requestedRole}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => handleApprove(u.id)}
                      className="p-2 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-all active:scale-95"
                    >
                      <Check size={16} />
                    </button>
                    <button
                      onClick={() => handleDeny(u.id)}
                      className="p-2 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all active:scale-95"
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Denied */}
      {denied.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <XCircle size={16} className="text-red-500" />
            <h3 className="font-headline text-sm font-bold text-on-surface">
              Denied
            </h3>
            <span className="text-[10px] font-label font-bold text-red-500 bg-red-500/10 px-2 py-0.5 rounded-full">
              {denied.length}
            </span>
          </div>
          <div className="space-y-2">
            {denied.map((u) => (
              <div
                key={u.id}
                className="bg-surface rounded-xl border border-outline-variant/10 p-4 shadow-sm opacity-60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
                    <span className="text-[10px] font-headline font-bold text-red-500">
                      {(u.name || "U").slice(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-body font-semibold text-on-surface">
                      {u.name}
                    </p>
                    <p className="text-[10px] font-label text-secondary">
                      {u.email}
                    </p>
                  </div>
                  <button
                    onClick={() => handleApprove(u.id)}
                    className="text-[10px] font-label font-bold text-brand-blue hover:underline"
                  >
                    Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════
   SUB-TAB: Notifications
   ═══════════════════════════════════════ */
function NotificationsTab({ allUsers, db }) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sendTo, setSendTo] = useState("all"); // "all" | "single"
  const [notifType, setNotifType] = useState("announcement"); // "announcement" | "email"
  const [targetEmail, setTargetEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    if (!db) return;
    const unsubs = [];
    
    try {
      unsubs.push(
        onSnapshot(
          collection(db, "notifications"),
          (s) => {
            try {
              // Sort by sentAt in memory
              const data = s.docs.map((d) => ({ id: d.id, ...d.data() }));
              data.sort((a, b) => (b.sentAt?.seconds || 0) - (a.sentAt?.seconds || 0));
              setHistory(data);
            } catch (e) {
              console.error("Error processing notifications:", e);
            }
          },
          (error) => console.error("Notifications listener error:", error)
        ),
      );
    } catch (e) {
      console.error("Error setting up notifications listener:", e);
    }

    try {
      unsubs.push(
        onSnapshot(
          collection(db, "announcements"),
          (s) => {
            try {
              // Sort by createdAt in memory
              const data = s.docs.map((d) => ({ id: d.id, ...d.data() }));
              data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
              setAnnouncements(data);
            } catch (e) {
              console.error("Error processing announcements:", e);
            }
          },
          (error) => console.error("Announcements listener error:", error)
        ),
      );
    } catch (e) {
      console.error("Error setting up announcements listener:", e);
    }

    return () => {
      unsubs.forEach((u) => {
        try {
          u();
        } catch (e) {
          console.error("Error unsubscribing:", e);
        }
      });
    };
  }, [db]);

  const handleSend = async () => {
    if (!subject.trim() || !message.trim()) return;
    if (notifType === "email" && sendTo === "single" && !targetEmail.trim())
      return;

    setSending(true);
    setResult(null);
    try {
      if (notifType === "announcement") {
        // Save to announcements collection — shows in-app banner
        await addDoc(collection(db, "announcements"), {
          subject: subject.trim(),
          message: message.trim(),
          createdBy: auth.currentUser?.uid || "",
          createdAt: serverTimestamp(),
          seenBy: [],
          emailedTo: [],
          emailsSent: true,
        });

        // Also send one-time email to all users immediately
        const currentUser = auth.currentUser;
        if (currentUser) {
          const idToken = await currentUser.getIdToken();
          try {
            const res = await fetch("/api/send-notification", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                subject: subject.trim(),
                message: message.trim(),
                targetEmail: null, // all users
              }),
            });
            const data = await res.json();
            setResult({
              type: "success",
              text: `Announcement posted & emailed to ${data.sent || 0} users!`,
            });
          } catch {
            setResult({
              type: "success",
              text: "Announcement posted! Email delivery may be delayed.",
            });
          }
        } else {
          setResult({
            type: "success",
            text: "Announcement posted! (Email skipped — not authenticated)",
          });
        }
      } else {
        // Direct email send
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error("Not authenticated");
        const idToken = await currentUser.getIdToken();

        const res = await fetch("/api/send-notification", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            subject: subject.trim(),
            message: message.trim(),
            targetEmail: sendTo === "single" ? targetEmail.trim() : null,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to send notifications");
        }
        setResult({
          type: "success",
          text: `Sent ${data.sent}/${data.total} emails successfully${
            data.failed > 0 ? ` (${data.failed} failed)` : ""
          }`,
        });
      }
      setSubject("");
      setMessage("");
      setTargetEmail("");
    } catch (err) {
      setResult({
        type: "error",
        text: err.message || "Failed to send",
      });
    } finally {
      setSending(false);
    }
  };

  const emailSuggestions = useMemo(() => {
    if (sendTo !== "single" || !targetEmail) return [];
    return allUsers
      .filter(
        (u) =>
          u.email &&
          u.email.toLowerCase().includes(targetEmail.toLowerCase()) &&
          u.email !== targetEmail,
      )
      .slice(0, 5);
  }, [allUsers, targetEmail, sendTo]);

  return (
    <div className="space-y-5">
      {/* Compose Card */}
      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 mb-1">
          <Mail size={16} className="text-brand-orange" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Compose Notification
          </h3>
        </div>

        {/* Notification Type Toggle */}
        <div>
          <label className="text-[11px] font-label font-bold text-secondary mb-1.5 block">
            Type
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => setNotifType("announcement")}
              className={`flex-1 py-2.5 rounded-xl text-xs font-headline font-bold transition-all border ${
                notifType === "announcement"
                  ? "bg-brand-orange text-white border-brand-orange shadow-md"
                  : "bg-surface-container-low text-secondary border-outline-variant/20 hover:text-on-surface"
              }`}
            >
              <Bell size={14} className="inline mr-1.5" />
              Announcement
            </button>
            <button
              onClick={() => setNotifType("email")}
              className={`flex-1 py-2.5 rounded-xl text-xs font-headline font-bold transition-all border ${
                notifType === "email"
                  ? "bg-brand-orange text-white border-brand-orange shadow-md"
                  : "bg-surface-container-low text-secondary border-outline-variant/20 hover:text-on-surface"
              }`}
            >
              <Mail size={14} className="inline mr-1.5" />
              Email Only
            </button>
          </div>
          <p className="text-[10px] font-label text-secondary mt-1">
            {notifType === "announcement"
              ? "Shows in-app to all users. Emails sent to anyone who doesn't see it."
              : "Sends email directly — no in-app notification."}
          </p>
        </div>

        {/* Send To Toggle (email only) */}
        {notifType === "email" && (
          <>
            <div>
              <label className="text-[11px] font-label font-bold text-secondary mb-1.5 block">
                Send To
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setSendTo("all")}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-headline font-bold transition-all border ${
                    sendTo === "all"
                      ? "bg-brand-blue text-white border-brand-blue shadow-md"
                      : "bg-surface-container-low text-secondary border-outline-variant/20 hover:text-on-surface"
                  }`}
                >
                  <Users size={14} className="inline mr-1.5" />
                  All Users ({allUsers.filter((u) => u.email).length})
                </button>
                <button
                  onClick={() => setSendTo("single")}
                  className={`flex-1 py-2.5 rounded-xl text-xs font-headline font-bold transition-all border ${
                    sendTo === "single"
                      ? "bg-brand-blue text-white border-brand-blue shadow-md"
                      : "bg-surface-container-low text-secondary border-outline-variant/20 hover:text-on-surface"
                  }`}
                >
                  <Mail size={14} className="inline mr-1.5" />
                  Single User
                </button>
              </div>
            </div>

            {/* Target Email (single) */}
            {sendTo === "single" && (
              <div className="relative">
                <label className="text-[11px] font-label font-bold text-secondary mb-1.5 block">
                  Recipient Email
                </label>
                <input
                  type="email"
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue transition-all"
                />
                {emailSuggestions.length > 0 && (
                  <div className="absolute z-10 top-full mt-1 w-full bg-surface border border-outline-variant/20 rounded-xl shadow-lg overflow-hidden">
                    {emailSuggestions.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => setTargetEmail(u.email)}
                        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-surface-container-low transition-colors text-left"
                      >
                        <div className="w-6 h-6 rounded-full bg-brand-orange/10 flex items-center justify-center shrink-0">
                          <span className="text-[8px] font-headline font-bold text-brand-orange">
                            {(u.name || "U").slice(0, 2).toUpperCase()}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[11px] font-body font-semibold text-on-surface truncate">
                            {u.name}
                          </p>
                          <p className="text-[10px] font-label text-secondary truncate">
                            {u.email}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* Subject */}
        <div>
          <label className="text-[11px] font-label font-bold text-secondary mb-1.5 block">
            Subject
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Notification subject..."
            className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue transition-all"
          />
        </div>

        {/* Message */}
        <div>
          <label className="text-[11px] font-label font-bold text-secondary mb-1.5 block">
            Message
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write your notification message..."
            rows={5}
            className="w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue transition-all resize-none"
          />
        </div>

        {/* Result Banner */}
        {result && (
          <div
            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-body font-semibold ${
              result.type === "success"
                ? "bg-green-500/10 text-green-600"
                : "bg-red-500/10 text-red-500"
            }`}
          >
            {result.type === "success" ? (
              <CheckCircle2 size={14} />
            ) : (
              <AlertTriangle size={14} />
            )}
            {result.text}
          </div>
        )}

        {/* Send Button */}
        <button
          onClick={handleSend}
          disabled={
            sending ||
            !subject.trim() ||
            !message.trim() ||
            (notifType === "email" &&
              sendTo === "single" &&
              !targetEmail.trim())
          }
          className="w-full py-3 bg-brand-orange text-white rounded-xl text-sm font-headline font-bold flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed shadow-md"
        >
          {sending ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Sending...
            </>
          ) : (
            <>
              <Send size={16} />
              {notifType === "announcement"
                ? "Post Announcement"
                : "Send Email"}
            </>
          )}
        </button>
      </div>

      {/* Recent Notifications History */}
      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Bell size={16} className="text-brand-blue" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Sent Notifications
          </h3>
          <span className="text-[10px] font-label font-bold text-secondary bg-surface-container-low px-2 py-0.5 rounded-full">
            {history.length}
          </span>
        </div>

        {history.length === 0 ? (
          <p className="text-[12px] font-body text-secondary text-center py-6">
            No notifications sent yet
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {history.map((n) => (
              <div
                key={n.id}
                className="bg-surface-container-low rounded-xl p-3.5 border border-outline-variant/10"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[12px] font-body font-semibold text-on-surface truncate">
                      {n.subject}
                    </p>
                    <p className="text-[11px] font-body text-secondary line-clamp-2 mt-0.5">
                      {n.message}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-[9px] font-label font-bold px-2 py-0.5 rounded-full ${
                        n.targetEmail === "all"
                          ? "bg-brand-blue/10 text-brand-blue"
                          : "bg-brand-orange/10 text-brand-orange"
                      }`}
                    >
                      {n.targetEmail === "all"
                        ? `All (${n.recipientCount})`
                        : n.targetEmail}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-[10px] font-label text-secondary">
                    {n.sentAt?.toDate
                      ? n.sentAt.toDate().toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </span>
                  <span className="text-[10px] font-label font-bold text-green-600">
                    {n.sent} sent
                  </span>
                  {n.failed > 0 && (
                    <span className="text-[10px] font-label font-bold text-red-500">
                      {n.failed} failed
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Announcements History */}
      <div className="bg-surface rounded-2xl border border-outline-variant/10 p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <Bell size={16} className="text-brand-orange" />
          <h3 className="font-headline text-sm font-bold text-on-surface">
            Announcements
          </h3>
          <span className="text-[10px] font-label font-bold text-secondary bg-surface-container-low px-2 py-0.5 rounded-full">
            {announcements.length}
          </span>
        </div>

        {announcements.length === 0 ? (
          <p className="text-[12px] font-body text-secondary text-center py-6">
            No announcements yet
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="bg-surface-container-low rounded-xl p-3.5 border border-outline-variant/10"
              >
                <p className="text-[12px] font-body font-semibold text-on-surface truncate">
                  {a.subject}
                </p>
                <p className="text-[11px] font-body text-secondary line-clamp-2 mt-0.5">
                  {a.message}
                </p>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  <span className="text-[10px] font-label text-secondary">
                    {a.createdAt?.toDate
                      ? a.createdAt.toDate().toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "—"}
                  </span>
                  <span className="text-[10px] font-label font-bold text-brand-blue">
                    {(a.seenBy || []).length} seen
                  </span>
                  <span className="text-[10px] font-label font-bold text-brand-orange">
                    {(a.emailedTo || []).length} emailed
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   MAIN: Admin Panel
   ═══════════════════════════════════════ */
export default function AdminPanel({ user, db }) {
  const [subTab, setSubTab] = useState("users");
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);

  useEffect(() => {
    if (!db) return;
    const unsubs = [];
    
    try {
      unsubs.push(
        onSnapshot(
          collection(db, "tasks"),
          (s) => {
            try {
              setTasks(s.docs.map((d) => ({ id: d.id, ...d.data() })));
            } catch (e) {
              console.error("Error processing tasks:", e);
            }
          },
          (error) => console.error("Tasks listener error:", error)
        ),
      );
    } catch (e) {
      console.error("Error setting up tasks listener:", e);
    }

    try {
      unsubs.push(
        onSnapshot(
          collection(db, "projects"),
          (s) => {
            try {
              // Sort by createdAt in memory
              const data = s.docs.map((d) => ({ id: d.id, ...d.data() }));
              data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
              setProjects(data);
            } catch (e) {
              console.error("Error processing projects:", e);
            }
          },
          (error) => console.error("Projects listener error:", error)
        ),
      );
    } catch (e) {
      console.error("Error setting up projects listener:", e);
    }

    try {
      unsubs.push(
        onSnapshot(
          collection(db, "users"),
          (s) => {
            try {
              setAllUsers(s.docs.map((d) => ({ id: d.id, ...d.data() })));
            } catch (e) {
              console.error("Error processing users:", e);
            }
          },
          (error) => console.error("Users listener error:", error)
        ),
      );
    } catch (e) {
      console.error("Error setting up users listener:", e);
    }

    try {
      unsubs.push(
        onSnapshot(
          collection(db, "channels", "lab_chat", "messages"),
          (s) => {
            try {
              // Sort by ts in memory
              const data = s.docs.map((d) => ({ id: d.id, ...d.data() }));
              data.sort((a, b) => (b.ts || 0) - (a.ts || 0));
              setChatMessages(data);
            } catch (e) {
              console.error("Error processing messages:", e);
            }
          },
          (error) => console.error("Messages listener error:", error)
        ),
      );
    } catch (e) {
      console.error("Error setting up messages listener:", e);
    }

    return () => {
      unsubs.forEach((u) => {
        try {
          u();
        } catch (e) {
          console.error("Error unsubscribing:", e);
        }
      });
    };
  }, [db]);

  const SUB_TABS = [
    { key: "users", label: "Users", icon: Users },
    {
      key: "requests",
      label: "Requests",
      icon: UserPlus,
      badge: allUsers.filter((u) => u.status === "pending").length,
    },
    { key: "analytics", label: "Analytics", icon: BarChart3 },
    { key: "projects", label: "Projects", icon: FolderKanban },
    { key: "notifications", label: "Notify", icon: Bell },
    { key: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div className="h-full overflow-auto bg-background">
      <div className="px-3 sm:px-4 py-4 sm:py-5 max-w-4xl mx-auto space-y-4 sm:space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck size={18} className="text-brand-orange" />
            <h2 className="font-headline text-xl font-bold text-on-surface">
              Admin Panel
            </h2>
          </div>
          <p className="text-[11px] font-label text-secondary mt-0.5">
            Manage users, teams, projects & analytics
          </p>
        </div>

        <div className="flex gap-1 bg-surface-container-low rounded-xl p-1 overflow-x-auto">
          {SUB_TABS.map(({ key, label, icon: Icon, badge }) => (
            <button
              key={key}
              onClick={() => setSubTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-headline font-bold transition-all relative ${
                subTab === key
                  ? "bg-brand-blue text-white shadow-md"
                  : "text-secondary hover:text-on-surface hover:bg-surface-container-high"
              }`}
            >
              <Icon size={14} className="shrink-0" />
              <span className="hidden sm:inline truncate">{label}</span>
              {badge > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-brand-orange text-white text-[8px] font-bold rounded-full flex items-center justify-center">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {subTab === "users" && (
          <UsersTab
            allUsers={allUsers}
            user={user}
            db={db}
            tasks={tasks}
            chatMessages={chatMessages}
          />
        )}
        {subTab === "requests" && (
          <AccessRequestsTab allUsers={allUsers} db={db} />
        )}
        {subTab === "analytics" && (
          <AnalyticsTab
            allUsers={allUsers}
            tasks={tasks}
            chatMessages={chatMessages}
            projects={projects}
          />
        )}
        {subTab === "projects" && (
          <ProjectsTab
            projects={projects}
            tasks={tasks}
            allUsers={allUsers}
            user={user}
            db={db}
          />
        )}
        {subTab === "notifications" && (
          <NotificationsTab allUsers={allUsers} db={db} />
        )}
        {subTab === "settings" && <SettingsTab db={db} />}
      </div>
    </div>
  );
}
