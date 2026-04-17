import {
  Building2,
  Home,
  X,
  ChevronDown,
  CalendarDays,
  CheckSquare,
} from "lucide-react";
import { useState, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

const QUILL_MODULES_MINI = {
  toolbar: [
    ["bold", "italic"],
    [{ list: "ordered" }, { list: "bullet" }],
  ],
};
const QUILL_FORMATS = ["bold", "italic", "list"];

function RichTextarea({ value, onChange, placeholder }) {
  return (
    <div className="quill-wrap rounded-xl border border-outline-variant/20 bg-surface overflow-hidden focus-within:ring-2 focus-within:ring-brand-orange/30">
      <ReactQuill
        theme="snow"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        modules={QUILL_MODULES_MINI}
        formats={QUILL_FORMATS}
      />
    </div>
  );
}

export function StandupForm({
  standupLocation,
  setStandupLocation,
  standupYesterday,
  setStandupYesterday,
  standupToday,
  setStandupToday,
  standupBlockers,
  setStandupBlockers,
  standupSkills,
  setStandupSkills,
  myTasks = [],
  onCancel,
}) {
  const [expandedTaskId, setExpandedTaskId] = useState(null);

  const stripHtml = (html) => {
    if (!html) return "";
    return html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();
  };

  const appendTask = (task, field, setter) => {
    const current = field || "";
    const desc = stripHtml(task.description);
    let mention = `<p>✅ <strong>${task.title}</strong>`;
    if (desc) mention += ` — ${desc}`;
    mention += `</p>`;
    setter(current + mention);
  };

  const statusLabel = (s) =>
    s === "pending" ? "To Do" : s === "in-progress" ? "In Progress" : s;
  const statusColor = (s) =>
    s === "pending"
      ? "bg-blue-500/10 text-blue-400"
      : s === "in-progress"
        ? "bg-brand-orange/10 text-brand-orange"
        : "bg-secondary/10 text-secondary";

  return (
    <div className="px-4 py-3 border-t border-outline-variant/10 bg-surface-container-low/50 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="standup-location"
              value="lab"
              checked={standupLocation === "lab"}
              onChange={() => setStandupLocation("lab")}
              className="w-4 h-4 accent-blue-500"
            />
            <Building2
              size={14}
              className={
                standupLocation === "lab" ? "text-blue-500" : "text-secondary"
              }
            />
            <span
              className={`text-xs font-label font-bold ${standupLocation === "lab" ? "text-blue-500" : "text-secondary"}`}
            >
              At Lab
            </span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              name="standup-location"
              value="remote"
              checked={standupLocation === "remote"}
              onChange={() => setStandupLocation("remote")}
              className="w-4 h-4 accent-purple-500"
            />
            <Home
              size={14}
              className={
                standupLocation === "remote"
                  ? "text-purple-500"
                  : "text-secondary"
              }
            />
            <span
              className={`text-xs font-label font-bold ${standupLocation === "remote" ? "text-purple-500" : "text-secondary"}`}
            >
              Remote
            </span>
          </label>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="p-1 rounded-lg hover:bg-surface-container text-secondary hover:text-on-surface transition-colors"
          title="Cancel"
        >
          <X size={16} />
        </button>
      </div>

      {/* Linked tasks - expandable cards */}
      {myTasks.length > 0 && (
        <div className="space-y-1">
          <p className="text-[10px] font-label font-bold uppercase tracking-wider text-secondary">
            Your tasks — tap to preview, use +Y / +T to add
          </p>
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {myTasks.map((t) => {
              const expanded = expandedTaskId === t.id;
              const desc = stripHtml(t.description);
              const dueLabel = t.dueDate
                ? new Date(t.dueDate + "T00:00:00").toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric" },
                  )
                : null;
              const isOverdue =
                t.dueDate && new Date(t.dueDate + "T23:59:59") < new Date();
              return (
                <div
                  key={t.id}
                  className="bg-surface border border-outline-variant/15 rounded-xl overflow-hidden transition-all"
                >
                  <div
                    className="flex items-center gap-2 px-2.5 py-1.5 cursor-pointer hover:bg-surface-container-high/50 transition-colors"
                    onClick={() => setExpandedTaskId(expanded ? null : t.id)}
                  >
                    <CheckSquare
                      size={12}
                      className="text-emerald-400 shrink-0"
                    />
                    <span className="text-[11px] font-label font-semibold text-on-surface flex-1 min-w-0 truncate">
                      {t.title}
                    </span>
                    <span
                      className={`text-[8px] font-label font-bold px-1.5 py-0.5 rounded-full shrink-0 ${statusColor(t.status)}`}
                    >
                      {statusLabel(t.status)}
                    </span>
                    {dueLabel && (
                      <span
                        className={`text-[9px] font-label shrink-0 flex items-center gap-0.5 ${isOverdue ? "text-red-400 font-bold" : "text-secondary"}`}
                      >
                        <CalendarDays size={8} /> {dueLabel}
                      </span>
                    )}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          appendTask(t, standupYesterday, setStandupYesterday);
                        }}
                        className="px-1.5 py-0.5 rounded text-[8px] font-label font-bold bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/25 active:scale-90 transition-all"
                        title="Add to yesterday"
                      >
                        +Y
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          appendTask(t, standupToday, setStandupToday);
                        }}
                        className="px-1.5 py-0.5 rounded text-[8px] font-label font-bold bg-brand-blue/10 text-brand-blue hover:bg-brand-blue/25 active:scale-90 transition-all"
                        title="Add to today"
                      >
                        +T
                      </button>
                    </div>
                    <ChevronDown
                      size={12}
                      className={`text-secondary/50 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`}
                    />
                  </div>
                  {expanded && (
                    <div className="px-3 pb-2 pt-0.5 border-t border-outline-variant/10 space-y-1">
                      {t.projectName && (
                        <span className="text-[9px] font-label text-secondary">
                          Project:{" "}
                          <span className="text-on-surface font-semibold">
                            {t.projectName}
                          </span>
                        </span>
                      )}
                      {desc && (
                        <p className="text-[11px] font-body text-on-surface/70 leading-relaxed line-clamp-3">
                          {desc}
                        </p>
                      )}
                      {!desc && (
                        <p className="text-[10px] font-body text-secondary/40 italic">
                          No description
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Yesterday */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-label font-bold text-secondary uppercase tracking-wider">
          Yesterday I worked on…
        </label>
        <RichTextarea
          value={standupYesterday}
          onChange={setStandupYesterday}
          placeholder="What did you work on yesterday?"
        />
      </div>

      {/* Today */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-label font-bold text-secondary uppercase tracking-wider">
          Today I&apos;m working on…{" "}
          <span className="text-brand-orange">*</span>
        </label>
        <RichTextarea
          value={standupToday}
          onChange={setStandupToday}
          placeholder="What will you work on today?"
        />
      </div>

      {/* Blockers */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-label font-bold text-secondary uppercase tracking-wider">
          Blockers{" "}
          <span className="text-secondary/40 normal-case font-normal">
            (optional)
          </span>
        </label>
        <RichTextarea
          value={standupBlockers}
          onChange={setStandupBlockers}
          placeholder="Anything blocking your progress?"
        />
      </div>

      {/* Skills */}
      <div className="space-y-1.5">
        <label className="text-[11px] font-label font-bold text-secondary uppercase tracking-wider">
          Skills learned{" "}
          <span className="text-secondary/40 normal-case font-normal">
            (optional)
          </span>
        </label>
        <RichTextarea
          value={standupSkills}
          onChange={setStandupSkills}
          placeholder="Any new skills or insights?"
        />
      </div>
    </div>
  );
}

export function RequestForm({
  requestTitle,
  setRequestTitle,
  requestBody,
  setRequestBody,
  onCancel,
}) {
  return (
    <div className="px-4 py-3 border-t border-outline-variant/10 bg-surface-container-low/50 space-y-3">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="p-1 rounded-lg hover:bg-surface-container text-secondary hover:text-on-surface transition-colors"
          title="Cancel"
        >
          <X size={16} />
        </button>
      </div>
      <input
        value={requestTitle}
        onChange={(e) => setRequestTitle(e.target.value)}
        placeholder="Request title (optional)"
        className="w-full px-3 py-2.5 bg-surface border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/40 focus:outline-none focus:ring-2 focus:ring-purple-500/30"
      />
      <RichTextarea
        value={requestBody}
        onChange={setRequestBody}
        placeholder="Describe your request... *"
      />
    </div>
  );
}

const TEAM_LABELS = {
  ai: { label: "AI", color: "bg-brand-blue/10 text-brand-blue" },
  robotics: {
    label: "Robotics",
    color: "bg-brand-orange/10 text-brand-orange",
  },
  "": { label: "General", color: "bg-secondary/10 text-secondary" },
};

function getTeamLabel(team) {
  return TEAM_LABELS[team] || TEAM_LABELS[""];
}

const AVATAR_COLORS = [
  "bg-brand-blue",
  "bg-brand-orange",
  "bg-emerald-500",
  "bg-purple-500",
  "bg-pink-500",
  "bg-cyan-500",
];

function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < (name || "").length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

function MemberAvatar({ member, size = "w-6 h-6", textSize = "text-[9px]" }) {
  if (member?.avatar) {
    return (
      <img
        src={member.avatar}
        alt={member.name}
        className={`${size} rounded-full object-cover shrink-0`}
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div
      className={`${size} rounded-full ${getAvatarColor(member?.name)} flex items-center justify-center shrink-0`}
    >
      <span className={`${textSize} font-bold text-white`}>
        {getInitials(member?.name)}
      </span>
    </div>
  );
}

function MultiAssigneeSelect({ assignees, setAssignees, membersList }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const ref = useRef(null);

  const toggle = (name) => {
    setAssignees((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
    );
  };

  // Group members by team
  const grouped = membersList.reduce((acc, m) => {
    const team = m.team || "";
    if (!acc[team]) acc[team] = [];
    acc[team].push(m);
    return acc;
  }, {});

  const teamOrder = ["ai", "robotics", ""];
  const availableTeams = teamOrder.filter((t) => grouped[t]?.length > 0);

  // Filtered members based on active filter
  const filteredMembers =
    filter === "all"
      ? membersList
      : membersList.filter((m) => (m.team || "") === filter);

  // Check if all members of a team are selected
  const isTeamFullySelected = (team) => {
    const members = grouped[team] || [];
    return (
      members.length > 0 && members.every((m) => assignees.includes(m.name))
    );
  };

  const toggleTeam = (team) => {
    const members = grouped[team] || [];
    const names = members.map((m) => m.name);
    if (isTeamFullySelected(team)) {
      setAssignees((prev) => prev.filter((n) => !names.includes(n)));
    } else {
      setAssignees((prev) => [...new Set([...prev, ...names])]);
    }
  };

  // Filter tab config
  const filterTabs = [
    { key: "all", label: "All", count: membersList.length },
    ...availableTeams.map((t) => ({
      key: t,
      label: getTeamLabel(t).label,
      count: grouped[t]?.length || 0,
    })),
  ];

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2.5 bg-surface border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-emerald-500/30 text-left min-h-[42px]"
      >
        <div className="flex-1 flex flex-wrap gap-1.5 min-w-0">
          {assignees.length === 0 ? (
            <span className="text-secondary/40">Assign to members...</span>
          ) : (
            assignees.map((name) => {
              const member = membersList.find((m) => m.name === name);
              return (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-label font-semibold pl-1 pr-2 py-0.5 rounded-full"
                >
                  <MemberAvatar
                    member={member}
                    size="w-4 h-4"
                    textSize="text-[7px]"
                  />
                  {name}
                  <X
                    size={10}
                    className="cursor-pointer hover:text-red-500"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(name);
                    }}
                  />
                </span>
              );
            })
          )}
        </div>
        <ChevronDown
          size={14}
          className={`shrink-0 text-secondary transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="absolute bottom-full left-0 right-0 mb-1 bg-surface border border-outline-variant/20 rounded-xl shadow-xl max-h-64 overflow-hidden z-30 flex flex-col">
          {/* Filter tabs */}
          <div className="flex items-center gap-1 px-2 py-1.5 border-b border-outline-variant/10 shrink-0 overflow-x-auto">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-label font-bold whitespace-nowrap transition-all ${
                  filter === tab.key
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "text-secondary hover:bg-surface-container-low"
                }`}
              >
                {tab.label} <span className="opacity-60">({tab.count})</span>
              </button>
            ))}
          </div>

          {/* Select all for filtered department */}
          {filter !== "all" && (
            <button
              type="button"
              onClick={() => toggleTeam(filter)}
              className={`flex items-center gap-2 px-3 py-2 text-[11px] font-label font-bold border-b border-outline-variant/10 transition-colors ${
                isTeamFullySelected(filter)
                  ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/5"
                  : "text-secondary hover:bg-surface-container-low"
              }`}
            >
              <span
                className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-[9px] ${
                  isTeamFullySelected(filter)
                    ? "bg-emerald-500 border-emerald-500 text-white"
                    : "border-outline-variant/30"
                }`}
              >
                {isTeamFullySelected(filter) && "✓"}
              </span>
              Select all {getTeamLabel(filter).label}
            </button>
          )}

          {/* Members list */}
          <div className="overflow-y-auto flex-1">
            {membersList.length === 0 ? (
              <p className="px-3 py-3 text-xs text-secondary text-center">
                No members found
              </p>
            ) : filter === "all" ? (
              // Grouped view when "All" is selected
              availableTeams.map((team) => {
                const teamCfg = getTeamLabel(team);
                return (
                  <div key={team}>
                    <div className="flex items-center gap-2 px-3 pt-2 pb-1 sticky top-0 bg-surface/95 backdrop-blur-sm">
                      <span
                        className={`text-[10px] font-label font-bold uppercase tracking-wider ${teamCfg.color} px-1.5 py-0.5 rounded`}
                      >
                        {teamCfg.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleTeam(team)}
                        className={`ml-auto text-[10px] font-label font-semibold px-2 py-0.5 rounded-md transition-colors ${
                          isTeamFullySelected(team)
                            ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10"
                            : "text-secondary hover:text-on-surface hover:bg-surface-container"
                        }`}
                      >
                        {isTeamFullySelected(team)
                          ? "Deselect all"
                          : "Select all"}
                      </button>
                    </div>
                    {grouped[team].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggle(m.name)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm font-body hover:bg-surface-container-low transition-colors ${
                          assignees.includes(m.name) ? "bg-emerald-500/5" : ""
                        }`}
                      >
                        <MemberAvatar member={m} />
                        <span
                          className={`flex-1 truncate ${
                            assignees.includes(m.name)
                              ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                              : "text-on-surface"
                          }`}
                        >
                          {m.name}
                        </span>
                        {assignees.includes(m.name) && (
                          <span className="text-emerald-500 text-sm">✓</span>
                        )}
                      </button>
                    ))}
                  </div>
                );
              })
            ) : (
              // Flat list when a specific team is filtered
              filteredMembers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggle(m.name)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm font-body hover:bg-surface-container-low transition-colors ${
                    assignees.includes(m.name) ? "bg-emerald-500/5" : ""
                  }`}
                >
                  <MemberAvatar member={m} />
                  <span
                    className={`flex-1 truncate ${
                      assignees.includes(m.name)
                        ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                        : "text-on-surface"
                    }`}
                  >
                    {m.name}
                  </span>
                  {assignees.includes(m.name) && (
                    <span className="text-emerald-500 text-sm">✓</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function TaskForm({
  taskTitle,
  setTaskTitle,
  taskDescription,
  setTaskDescription,
  taskProject,
  setTaskProject,
  taskAssignees,
  setTaskAssignees,
  taskDueDate,
  setTaskDueDate,
  projectsList,
  membersList,
  onCancel,
}) {
  // Default due date to 2 days from now if empty
  const defaultDueDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split("T")[0];
  }, []);

  const effectiveDueDate = taskDueDate || defaultDueDate;

  return (
    <div className="px-4 py-3 border-t border-outline-variant/10 bg-surface-container-low/50 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-label font-bold text-emerald-500 uppercase tracking-wider">
          New Task
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="p-1 rounded-lg hover:bg-surface-container text-secondary hover:text-on-surface transition-colors"
          title="Cancel"
        >
          <X size={16} />
        </button>
      </div>
      <input
        value={taskTitle}
        onChange={(e) => setTaskTitle(e.target.value)}
        placeholder="Task title *"
        className="w-full px-3 py-2.5 bg-surface border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/40 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
      />
      <RichTextarea
        value={taskDescription}
        onChange={setTaskDescription}
        placeholder="Task description (optional)"
      />
      <div className="flex gap-3">
        <select
          value={taskProject}
          onChange={(e) => setTaskProject(e.target.value)}
          className="flex-1 px-3 py-2.5 bg-surface border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-emerald-500/30 appearance-none"
        >
          <option value="">Lab Work (default)</option>
          {projectsList.map((p) => (
            <option key={p.id} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
        <div className="relative flex-1">
          <CalendarDays
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary pointer-events-none"
          />
          <input
            type="date"
            value={effectiveDueDate}
            onChange={(e) => setTaskDueDate(e.target.value)}
            className="w-full pl-9 pr-3 py-2.5 bg-surface border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
          />
        </div>
      </div>
      <MultiAssigneeSelect
        assignees={taskAssignees}
        setAssignees={setTaskAssignees}
        membersList={membersList}
      />
    </div>
  );
}

export function AnnouncementForm({ input, setInput, onCancel }) {
  return (
    <div className="px-4 py-3 border-t border-outline-variant/10 bg-surface-container-low/50 space-y-3">
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="p-1 rounded-lg hover:bg-surface-container text-secondary hover:text-on-surface transition-colors"
          title="Cancel"
        >
          <X size={16} />
        </button>
      </div>
      <RichTextarea
        value={input}
        onChange={setInput}
        placeholder="Write an announcement..."
      />
    </div>
  );
}
