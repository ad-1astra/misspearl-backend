import {
  FileText,
  Download,
  ClipboardList,
  Megaphone,
  HelpCircle,
  CheckSquare,
  CalendarDays,
  ChevronDown,
  Play,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { useState } from "react";
import { TASK_STAGES } from "./constants";
import { getAvatarColor, getInitials } from "./utils";

export function MediaPreview({ msg, own }) {
  const type = msg.fileType;
  if (type === "image") {
    return (
      <a
        href={msg.fileURL}
        target="_blank"
        rel="noopener noreferrer"
        className="block mt-1 mb-1"
      >
        <img
          src={msg.fileURL}
          alt={msg.fileName || "image"}
          className="max-w-full max-h-60 rounded-lg object-contain"
          loading="lazy"
        />
      </a>
    );
  }
  if (type === "video") {
    return (
      <video
        controls
        className="max-w-full max-h-60 rounded-lg mt-1 mb-1"
        preload="metadata"
      >
        <source src={msg.fileURL} type={msg.fileMime} />
      </video>
    );
  }
  if (type === "audio") {
    return (
      <audio controls className="w-full mt-1 mb-1" preload="metadata">
        <source src={msg.fileURL} type={msg.fileMime} />
      </audio>
    );
  }
  return (
    <a
      href={msg.fileURL}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center gap-2 mt-1 mb-1 px-3 py-2 rounded-lg transition-colors ${own ? "bg-white/10 hover:bg-white/20" : "bg-surface-container-low hover:bg-surface-container"}`}
    >
      <FileText size={16} className="shrink-0" />
      <span className="text-[12px] font-body truncate flex-1">
        {msg.fileName || "File"}
      </span>
      <Download size={14} className="shrink-0 opacity-60" />
    </a>
  );
}

export function StandupBubble({ msg, own }) {
  return (
    <div
      className={`rounded-xl border ${own ? "bg-brand-blue/90 border-brand-blue/50 text-white" : "bg-surface border-outline-variant/20"} p-3 space-y-1.5 overflow-hidden`}
    >
      <div className="flex items-center gap-2 mb-1">
        <ClipboardList
          size={14}
          className={own ? "text-white/90" : "text-brand-orange"}
        />
        <span
          className={`text-[10px] font-label font-bold uppercase tracking-wider ${own ? "text-white/80" : "text-brand-orange"}`}
        >
          Daily Standup
        </span>
        <span
          className={`text-[9px] font-label font-bold px-2 py-0.5 rounded-full ${
            msg.standupLocation === "lab"
              ? own
                ? "bg-white/20 text-white"
                : "bg-blue-500/10 text-blue-500"
              : own
                ? "bg-white/20 text-white"
                : "bg-purple-500/10 text-purple-500"
          }`}
        >
          {msg.standupLocation === "lab" ? "🏢 At Lab" : "🏠 Remote"}
        </span>
      </div>
      {msg.standupYesterday && (
        <div
          className={`text-[12px] font-body ${own ? "text-white/90" : "text-on-surface/80"}`}
        >
          <span
            className={`font-semibold ${own ? "text-white" : "text-on-surface"}`}
          >
            Yesterday:
          </span>
          <div
            className="task-body ml-1 block"
            dangerouslySetInnerHTML={{ __html: msg.standupYesterday }}
          />
        </div>
      )}
      <div
        className={`text-[12px] font-body ${own ? "text-white/90" : "text-on-surface/80"}`}
      >
        <span
          className={`font-semibold ${own ? "text-white" : "text-on-surface"}`}
        >
          Today:
        </span>
        <div
          className="task-body ml-1 block"
          dangerouslySetInnerHTML={{ __html: msg.standupToday }}
        />
      </div>
      {msg.standupBlockers && (
        <div
          className={`text-[12px] font-body ${own ? "text-white/90" : "text-on-surface/80"}`}
        >
          <span
            className={`font-semibold ${own ? "text-white" : "text-on-surface"}`}
          >
            Blockers:
          </span>
          <div
            className="task-body ml-1 block"
            dangerouslySetInnerHTML={{ __html: msg.standupBlockers }}
          />
        </div>
      )}
      {msg.standupSkills && (
        <div
          className={`text-[12px] font-body ${own ? "text-white/90" : "text-on-surface/80"}`}
        >
          <span
            className={`font-semibold ${own ? "text-white" : "text-on-surface"}`}
          >
            Skills Learned:
          </span>
          <div
            className="task-body ml-1 block"
            dangerouslySetInnerHTML={{ __html: msg.standupSkills }}
          />
        </div>
      )}
    </div>
  );
}

export function AnnouncementBubble({ msg, own }) {
  return (
    <div
      className={`rounded-xl border-2 ${own ? "bg-brand-orange/90 border-brand-orange/50 text-white" : "bg-brand-orange/5 border-brand-orange/30"} p-3 overflow-hidden`}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <Megaphone
          size={14}
          className={own ? "text-white/80" : "text-brand-orange"}
        />
        <span
          className={`text-[10px] font-label font-bold uppercase tracking-wider ${own ? "text-white/80" : "text-brand-orange"}`}
        >
          Announcement
        </span>
      </div>
      <div
        className={`text-[13px] font-body leading-relaxed task-body ${own ? "text-white" : "text-on-surface"} font-semibold`}
        dangerouslySetInnerHTML={{ __html: msg.text }}
      />
    </div>
  );
}

export function RequestBubble({ msg, own }) {
  return (
    <div
      className={`rounded-xl border-2 ${own ? "bg-purple-600/90 border-purple-500/50 text-white" : "bg-purple-500/5 border-purple-500/30"} p-3 overflow-hidden`}
    >
      <div className="flex items-center gap-2 mb-1.5">
        <HelpCircle
          size={14}
          className={own ? "text-white/80" : "text-purple-500"}
        />
        <span
          className={`text-[10px] font-label font-bold uppercase tracking-wider ${own ? "text-white/80" : "text-purple-400"}`}
        >
          Request
        </span>
      </div>
      {msg.requestTitle && (
        <p
          className={`text-[13px] font-body font-bold leading-relaxed ${own ? "text-white" : "text-on-surface"}`}
        >
          {msg.requestTitle}
        </p>
      )}
      <div
        className={`text-[12px] font-body leading-relaxed task-body ${own ? "text-white/90" : "text-on-surface/80"}`}
        dangerouslySetInnerHTML={{ __html: msg.text }}
      />
    </div>
  );
}

function AssigneeAvatar({ name, avatarUrl }) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="w-6 h-6 rounded-full object-cover shrink-0 ring-2 ring-white/20"
        referrerPolicy="no-referrer"
        title={name}
      />
    );
  }
  const color = getAvatarColor(name);
  return (
    <div
      className={`w-6 h-6 rounded-full ${color} flex items-center justify-center shrink-0 ring-2 ring-white/20`}
      title={name}
    >
      <span className="text-[8px] font-bold text-white">
        {getInitials(name)}
      </span>
    </div>
  );
}

function stripHtml(html) {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
}

export function TaskBubble({
  msg,
  own,
  avatarMap = {},
  role,
  onUpdateTaskStage,
}) {
  const [expanded, setExpanded] = useState(false);
  const stage =
    TASK_STAGES.find((s) => s.key === msg.taskStage) || TASK_STAGES[0];
  const isAdmin = ["admin", "facilitator", "support"].includes(role);
  const hasHtmlBody = msg.text && msg.text.includes("<");
  const plainBody = stripHtml(msg.text);
  const dueDate = msg.taskDueDate;
  const assignees =
    msg.taskAssignees || (msg.taskAssignee ? msg.taskAssignee.split(", ") : []);

  // Stage-based color scheme
  const stageKey = msg.taskStage || "todo";
  const palette = {
    todo: {
      bg: "bg-blue-500/5",
      border: "border-blue-500/30",
      ownBg: "bg-blue-600/90",
      ownBorder: "border-blue-500/50",
      accent: "text-blue-500",
      accentOwn: "text-white/80",
      pill: "bg-blue-500/10 text-blue-500 dark:text-blue-400",
      divider: "border-blue-500/10",
      ownDivider: "border-white/10",
    },
    "in-progress": {
      bg: "bg-amber-500/5",
      border: "border-amber-500/30",
      ownBg: "bg-amber-600/90",
      ownBorder: "border-amber-500/50",
      accent: "text-amber-500",
      accentOwn: "text-white/80",
      pill: "bg-amber-500/10 text-amber-500 dark:text-amber-400",
      divider: "border-amber-500/10",
      ownDivider: "border-white/10",
    },
    completed: {
      bg: "bg-emerald-500/5",
      border: "border-emerald-500/30",
      ownBg: "bg-emerald-600/90",
      ownBorder: "border-emerald-500/50",
      accent: "text-emerald-500",
      accentOwn: "text-white/80",
      pill: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
      divider: "border-emerald-500/10",
      ownDivider: "border-white/10",
    },
    cancelled: {
      bg: "bg-gray-500/5",
      border: "border-gray-500/30",
      ownBg: "bg-gray-600/90",
      ownBorder: "border-gray-500/50",
      accent: "text-gray-400",
      accentOwn: "text-white/80",
      pill: "bg-gray-500/10 text-gray-400",
      divider: "border-gray-500/10",
      ownDivider: "border-white/10",
    },
    review: {
      bg: "bg-purple-500/5",
      border: "border-purple-500/30",
      ownBg: "bg-purple-600/90",
      ownBorder: "border-purple-500/50",
      accent: "text-purple-500",
      accentOwn: "text-white/80",
      pill: "bg-purple-500/10 text-purple-500 dark:text-purple-400",
      divider: "border-purple-500/10",
      ownDivider: "border-white/10",
    },
  }[stageKey] || {
    bg: "bg-emerald-500/5",
    border: "border-emerald-500/30",
    ownBg: "bg-emerald-600/90",
    ownBorder: "border-emerald-500/50",
    accent: "text-emerald-500",
    accentOwn: "text-white/80",
    pill: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    divider: "border-emerald-500/10",
    ownDivider: "border-white/10",
  };

  // Due date formatting
  const dueDateLabel = dueDate
    ? new Date(dueDate + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : null;

  const isOverdue =
    dueDate &&
    msg.taskStage !== "completed" &&
    new Date(dueDate + "T23:59:59") < new Date();

  return (
    <div
      className={`rounded-xl border-2 ${own ? `${palette.ownBg} ${palette.ownBorder} text-white` : `${palette.bg} ${palette.border}`} overflow-hidden`}
    >
      {/* Header — always visible, clickable */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full text-left p-3 pb-2"
      >
        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
          <CheckSquare
            size={14}
            className={own ? palette.accentOwn : palette.accent}
          />
          <span
            className={`text-[10px] font-label font-bold uppercase tracking-wider ${own ? palette.accentOwn : palette.accent}`}
          >
            Task
          </span>
          {msg.taskProject && (
            <span
              className={`text-[9px] font-label px-2 py-0.5 rounded-full ${own ? "bg-white/20 text-white" : palette.pill}`}
            >
              {msg.taskProject}
            </span>
          )}
          <span
            className={`text-[9px] font-label px-2 py-0.5 rounded-full text-white ${stage.color}`}
          >
            {stage.label}
          </span>
          <ChevronDown
            size={12}
            className={`ml-auto transition-transform ${own ? "text-white/60" : "text-secondary"} ${expanded ? "rotate-180" : ""}`}
          />
        </div>

        {/* Title */}
        <p
          className={`text-[13px] font-body font-bold leading-relaxed ${own ? "text-white" : "text-on-surface"}`}
        >
          {msg.taskTitle}
        </p>

        {/* Preview text when collapsed */}
        {!expanded && plainBody && (
          <p
            className={`text-[11px] font-body leading-relaxed mt-0.5 line-clamp-1 ${own ? "text-white/70" : "text-on-surface/60"}`}
          >
            {plainBody}
          </p>
        )}

        {/* Assignee avatars + due date row — always visible */}
        <div className="flex items-center gap-2 mt-2">
          {assignees.length > 0 && (
            <div className="flex -space-x-1.5">
              {assignees.slice(0, 5).map((name) => {
                const uid = Object.keys(avatarMap).find(
                  (k) => avatarMap[k]?.name === name,
                );
                return (
                  <AssigneeAvatar
                    key={name}
                    name={name}
                    avatarUrl={avatarMap[name]}
                  />
                );
              })}
              {assignees.length > 5 && (
                <div className="w-6 h-6 rounded-full bg-surface-container-high flex items-center justify-center ring-2 ring-white/20">
                  <span className="text-[8px] font-bold text-secondary">
                    +{assignees.length - 5}
                  </span>
                </div>
              )}
            </div>
          )}
          {dueDateLabel && (
            <span
              className={`ml-auto flex items-center gap-1 text-[10px] font-label font-semibold ${
                isOverdue
                  ? "text-red-400"
                  : own
                    ? "text-white/70"
                    : "text-secondary"
              }`}
            >
              <CalendarDays size={10} />
              {dueDateLabel}
              {isOverdue && " · Overdue"}
            </span>
          )}
        </div>
      </button>

      {/* Expanded body */}
      {expanded && (
        <div
          className={`px-3 pb-3 space-y-2 border-t ${own ? palette.ownDivider : palette.divider}`}
        >
          {/* Rich text description */}
          {msg.text && (
            <div
              className={`text-[12px] font-body leading-relaxed mt-2 prose-sm task-body ${own ? "text-white/90 [&_strong]:text-white" : "text-on-surface/80 [&_strong]:text-on-surface"}`}
              dangerouslySetInnerHTML={{ __html: msg.text }}
            />
          )}

          {/* Action buttons for admins/facilitators */}
          {isAdmin &&
            msg.taskStage !== "completed" &&
            msg.taskStage !== "cancelled" && (
              <div
                className={`flex flex-wrap gap-2 mt-2 pt-2 border-t ${own ? palette.ownDivider : palette.divider}`}
              >
                {msg.taskStage === "todo" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateTaskStage?.(msg.id, "in-progress");
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-label font-bold transition-colors ${own ? "bg-white/15 hover:bg-white/25 text-white" : "bg-blue-500/10 hover:bg-blue-500/20 text-blue-500"}`}
                  >
                    <Play size={11} /> Start Working
                  </button>
                )}
                {msg.taskStage === "in-progress" && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdateTaskStage?.(msg.id, "completed");
                    }}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-label font-bold transition-colors ${own ? "bg-white/15 hover:bg-white/25 text-white" : "bg-green-500/10 hover:bg-green-500/20 text-green-500"}`}
                  >
                    <CheckCircle2 size={11} /> Mark Complete
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateTaskStage?.(msg.id, "cancelled");
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-label font-bold transition-colors ${own ? "bg-white/15 hover:bg-white/25 text-white" : "bg-red-500/10 hover:bg-red-500/20 text-red-400"}`}
                >
                  <XCircle size={11} /> Cancel
                </button>
              </div>
            )}

          {/* Completed/cancelled status */}
          {msg.taskStage === "completed" && (
            <div
              className={`flex items-center gap-1.5 mt-1 text-[11px] font-label font-bold ${own ? "text-white/80" : "text-green-500"}`}
            >
              <CheckCircle2 size={12} /> Task Completed
            </div>
          )}
          {msg.taskStage === "cancelled" && (
            <div
              className={`flex items-center gap-1.5 mt-1 text-[11px] font-label font-bold ${own ? "text-white/80" : "text-red-400"}`}
            >
              <XCircle size={12} /> Task Cancelled
            </div>
          )}
        </div>
      )}
    </div>
  );
}
