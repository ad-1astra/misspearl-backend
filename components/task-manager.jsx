"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Plus,
  X,
  Send,
  CheckCircle,
  Clock,
  ListTodo,
  MessageCircle,
  User,
  Users,
  Trash2,
  Undo2,
  ArrowLeft,
  Crown,
  FolderKanban,
  ChevronRight,
  Upload,
  CalendarDays,
  Pencil,
} from "lucide-react";
import {
  collection,
  addDoc,
  query,
  onSnapshot,
  serverTimestamp,
  deleteDoc,
  doc,
  updateDoc,
  where,
} from "firebase/firestore";
import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";
import { notifyTaskAssigned, emailTaskAssignment } from "@/lib/notifications";
import { functions } from "@/lib/firebase";

const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });
const QUILL_MODULES = {
  toolbar: [
    ["bold", "italic"],
    [{ list: "ordered" }, { list: "bullet" }],
  ],
};
const QUILL_FORMATS = ["bold", "italic", "list"];

/* ── Avatar helpers ── */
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
function MiniAvatar({
  name,
  avatar,
  size = "w-6 h-6",
  textSize = "text-[9px]",
}) {
  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name}
        className={`${size} rounded-full object-cover shrink-0`}
        referrerPolicy="no-referrer"
      />
    );
  }
  return (
    <div
      className={`${size} rounded-full ${getAvatarColor(name)} flex items-center justify-center shrink-0`}
    >
      <span className={`${textSize} font-bold text-white`}>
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

function formatDate(dateInput) {
  if (!dateInput) return "";
  const date = dateInput?.toDate ? dateInput.toDate() : new Date(dateInput);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/* ── Progress bar ── */
function ProgressBar({ done, total }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 rounded-full bg-surface-container-high overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? "bg-green-500" : "bg-brand-orange"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[11px] font-label font-bold text-secondary min-w-[36px] text-right">
        {pct}%
      </span>
    </div>
  );
}

/* ── Task Card ── */
function TaskCard({
  task,
  onClick,
  isAdmin,
  currentUser,
  draggedTask,
  setDraggedTask,
  allUsers,
}) {
  const isAssigned = task.assignedUsers?.includes(currentUser);
  const canDrag = isAdmin || isAssigned;
  const commentCount = (task.comments || []).length;
  const plainDesc = stripHtml(task.description);
  const dueLabel = task.dueDate
    ? new Date(task.dueDate + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : null;
  const isOverdue =
    task.dueDate &&
    task.status !== "completed" &&
    new Date(task.dueDate + "T23:59:59") < new Date();

  return (
    <div
      draggable={canDrag}
      onDragStart={(e) => {
        if (!canDrag) return;
        e.dataTransfer.setData("taskId", task.id);
        e.dataTransfer.effectAllowed = "move";
        setDraggedTask(task.id);
      }}
      onDragEnd={() => setDraggedTask(null)}
      onClick={() => {
        if (draggedTask) return;
        onClick(task);
      }}
      className={`bg-surface p-4 rounded-xl border border-outline-variant/15 cursor-pointer hover:shadow-md hover:-translate-y-0.5 transition-all select-none ${
        draggedTask === task.id ? "opacity-40 scale-95" : ""
      } ${canDrag ? "cursor-grab active:cursor-grabbing" : ""}`}
    >
      <h4 className="font-headline text-sm font-bold text-on-surface mb-1">
        {task.title}
      </h4>
      {plainDesc && (
        <p className="text-xs font-body text-secondary line-clamp-2 mb-3">
          {plainDesc}
        </p>
      )}
      <div className="flex items-center justify-between text-[11px] font-label text-secondary">
        <span className="flex items-center gap-1">
          <User size={12} /> {task.creator}
        </span>
        <div className="flex items-center gap-2">
          {dueLabel && (
            <span
              className={`flex items-center gap-1 ${isOverdue ? "text-red-400 font-bold" : ""}`}
            >
              <CalendarDays size={10} /> {dueLabel}
            </span>
          )}
          {commentCount > 0 && (
            <span className="flex items-center gap-1 text-brand-blue">
              <MessageCircle size={12} />
              <span className="font-bold">{commentCount}</span>
            </span>
          )}
          <span>{formatDate(task.createdAt)}</span>
        </div>
      </div>
      {task.assignedUsers?.length > 0 && (
        <div className="flex items-center gap-1 mt-3">
          <div className="flex -space-x-1.5">
            {task.assignedUsers.slice(0, 5).map((name) => {
              const u = allUsers.find((u) => u.name === name);
              return (
                <MiniAvatar
                  key={name}
                  name={name}
                  avatar={u?.avatar}
                  size="w-6 h-6"
                  textSize="text-[8px]"
                />
              );
            })}
            {task.assignedUsers.length > 5 && (
              <div className="w-6 h-6 rounded-full bg-surface-container-high flex items-center justify-center ring-1 ring-surface">
                <span className="text-[8px] font-bold text-secondary">
                  +{task.assignedUsers.length - 5}
                </span>
              </div>
            )}
          </div>
          <span className="text-[10px] font-label text-secondary ml-1.5 truncate">
            {task.assignedUsers.slice(0, 2).join(", ")}
            {task.assignedUsers.length > 2 &&
              ` +${task.assignedUsers.length - 2}`}
          </span>
        </div>
      )}
    </div>
  );
}

/* ── Column ── */
function TaskColumn({
  title,
  icon,
  count,
  tasks,
  accent,
  status,
  onDropTask,
  draggedTask,
  setDraggedTask,
  children,
}) {
  const [dragOver, setDragOver] = useState(false);
  return (
    <div
      data-status={status}
      className={`flex flex-col min-w-0 rounded-xl transition-all duration-200 ${dragOver && draggedTask ? "ring-2 ring-brand-orange ring-offset-2 ring-offset-background bg-brand-orange/5" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (draggedTask) setDragOver(true);
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        if (draggedTask) setDragOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        const taskId = e.dataTransfer.getData("taskId");
        if (taskId && onDropTask) onDropTask(taskId, status);
      }}
    >
      <div className="flex items-center gap-2 mb-4">
        <span className={accent}>{icon}</span>
        <h3 className="font-headline text-sm font-bold text-on-surface">
          {title}
        </h3>
        <span className="ml-auto text-[11px] font-label font-bold text-secondary bg-surface-container-high px-2 py-0.5 rounded-full">
          {count}
        </span>
      </div>
      <div
        className={`space-y-3 min-h-[80px] rounded-xl p-1 transition-colors ${dragOver && draggedTask ? "bg-brand-orange/5" : ""}`}
      >
        {children}
        {count === 0 && (
          <div
            className={`text-center py-10 text-xs font-label rounded-xl border-2 border-dashed transition-colors ${
              dragOver && draggedTask
                ? "border-brand-orange/50 text-brand-orange bg-brand-orange/10"
                : "border-outline-variant/20 text-secondary/50"
            }`}
          >
            {dragOver && draggedTask ? "Drop here" : "No tasks yet"}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Task Detail Panel ── */
function TaskDetailPanel({
  task,
  onClose,
  currentUser,
  isAdmin,
  onDeleteTask,
  onUndoTask,
  onCompleteTask,
  db,
  allTasks,
  allUsers,
}) {
  const [comment, setComment] = useState("");
  const [comments, setComments] = useState(task.comments || []);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDescription, setEditDescription] = useState(
    task.description || "",
  );
  const [editAssignees, setEditAssignees] = useState(task.assignedUsers || []);
  const [editDueDate, setEditDueDate] = useState(task.dueDate || "");
  const commentsEndRef = useRef(null);

  useEffect(() => {
    const fresh = allTasks.find((t) => t.id === task.id);
    if (fresh) setComments(fresh.comments || []);
  }, [allTasks, task.id]);

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [comments.length]);

  const handlePostComment = async () => {
    if (!comment.trim() || !db) return;
    const newComment = {
      id: Date.now(),
      user: currentUser,
      text: comment.trim(),
      timestamp: new Date().toISOString(),
    };
    const updated = [...comments, newComment];
    await updateDoc(doc(db, "tasks", task.id), { comments: updated });
    setComment("");
  };

  const handleSaveEdit = async () => {
    if (!db || !editTitle.trim()) return;
    await updateDoc(doc(db, "tasks", task.id), {
      title: editTitle.trim(),
      description: editDescription,
      assignedUsers: editAssignees,
      dueDate: editDueDate,
    });
    setEditing(false);
  };

  const toggleEditAssignee = (name) => {
    setEditAssignees((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name],
    );
  };

  const statusLabel =
    task.status === "pending"
      ? "To Do"
      : task.status === "in-progress"
        ? "In Progress"
        : "Completed";
  const statusColor =
    task.status === "pending"
      ? "bg-blue-500/10 text-blue-500"
      : task.status === "in-progress"
        ? "bg-brand-orange/10 text-brand-orange"
        : "bg-green-500/10 text-green-500";

  const dueLabel = task.dueDate
    ? new Date(task.dueDate + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;
  const isOverdue =
    task.dueDate &&
    task.status !== "completed" &&
    new Date(task.dueDate + "T23:59:59") < new Date();

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/40 flex items-center justify-center p-2 sm:p-4 md:p-8"
      onClick={onClose}
    >
      <div
        className="bg-surface rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-outline-variant/20 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              {editing ? (
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full font-headline text-lg font-bold text-on-surface bg-surface-container-low border border-outline-variant/20 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              ) : (
                <h2 className="font-headline text-lg font-bold text-on-surface">
                  {task.title}
                </h2>
              )}
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span
                  className={`text-[10px] font-label font-bold px-2 py-0.5 rounded-full ${statusColor}`}
                >
                  {statusLabel}
                </span>
                <span className="text-[11px] font-label text-secondary flex items-center gap-1">
                  <Crown size={10} className="text-brand-orange" />{" "}
                  {task.creator}
                </span>
                <span className="text-[11px] font-label text-secondary">
                  {formatDate(task.createdAt)}
                </span>
                {dueLabel && (
                  <span
                    className={`text-[11px] font-label flex items-center gap-1 ${isOverdue ? "text-red-400 font-bold" : "text-secondary"}`}
                  >
                    <CalendarDays size={10} /> {dueLabel}
                    {isOverdue && " · Overdue"}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {isAdmin && !editing && (
                <button
                  onClick={() => setEditing(true)}
                  className="p-1.5 rounded-lg text-secondary hover:text-brand-blue hover:bg-brand-blue/10 transition-colors"
                  title="Edit task"
                >
                  <Pencil size={16} />
                </button>
              )}
              <button
                onClick={onClose}
                className="text-secondary hover:text-on-surface transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>
          </div>
        </div>

        {/* Details */}
        <div className="px-5 py-4 border-b border-outline-variant/10 shrink-0 space-y-3">
          {editing ? (
            <>
              <div>
                <label className="block text-[10px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <div className="quill-wrap rounded-xl border border-outline-variant/20 bg-surface-container-low overflow-hidden">
                  <ReactQuill
                    theme="snow"
                    value={editDescription}
                    onChange={setEditDescription}
                    placeholder="Task description..."
                    modules={QUILL_MODULES}
                    formats={QUILL_FORMATS}
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Due Date
                </label>
                <input
                  type="date"
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant/20 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
                />
              </div>
              <div>
                <label className="block text-[10px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Assign To
                </label>
                <div className="max-h-32 overflow-y-auto bg-surface-container-low border border-outline-variant/20 rounded-xl p-2 space-y-1">
                  {allUsers
                    .filter(
                      (u) => u.status !== "denied" && u.status !== "pending",
                    )
                    .map((u) => {
                      const selected = editAssignees.includes(u.name);
                      return (
                        <label
                          key={u.id}
                          className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg cursor-pointer transition-all ${selected ? "bg-brand-blue/10" : "hover:bg-surface-container-high"}`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleEditAssignee(u.name)}
                            className="accent-brand-blue w-3.5 h-3.5"
                          />
                          <MiniAvatar name={u.name} avatar={u.avatar} />
                          <span className="text-xs font-label text-on-surface">
                            {u.name}
                          </span>
                        </label>
                      );
                    })}
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={handleSaveEdit}
                  disabled={!editTitle.trim()}
                  className="flex items-center gap-1.5 px-4 py-2 bg-brand-blue text-white text-[11px] font-label font-bold rounded-lg hover:bg-brand-blue/90 active:scale-[0.98] transition-all disabled:opacity-30"
                >
                  <CheckCircle size={12} /> Save Changes
                </button>
                <button
                  onClick={() => {
                    setEditing(false);
                    setEditTitle(task.title);
                    setEditDescription(task.description || "");
                    setEditAssignees(task.assignedUsers || []);
                    setEditDueDate(task.dueDate || "");
                  }}
                  className="px-4 py-2 text-[11px] font-label font-bold text-secondary bg-surface-container-high rounded-lg hover:bg-surface-container-highest transition-all"
                >
                  Cancel
                </button>
              </div>
            </>
          ) : (
            <>
              {task.description && (
                <div
                  className="text-[13px] font-body text-on-surface/80 leading-relaxed task-body"
                  dangerouslySetInnerHTML={{ __html: task.description }}
                />
              )}
              {task.assignedUsers?.length > 0 && (
                <div>
                  <p className="text-[10px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                    Assigned to
                  </p>
                  <div className="flex gap-2 flex-wrap">
                    {task.assignedUsers.map((name) => {
                      const u = allUsers.find((u) => u.name === name);
                      return (
                        <span
                          key={name}
                          className="inline-flex items-center gap-1.5 text-[11px] font-label font-semibold text-on-surface bg-brand-blue/10 pl-1 pr-2.5 py-1 rounded-full"
                        >
                          <MiniAvatar
                            name={name}
                            avatar={u?.avatar}
                            size="w-5 h-5"
                            textSize="text-[8px]"
                          />
                          {name}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
              {task.media?.length > 0 && (
                <div className="flex gap-2 flex-wrap">
                  {task.media.map((item) => (
                    <div
                      key={item.id}
                      className="w-16 h-16 rounded-lg overflow-hidden border border-outline-variant/20"
                    >
                      {item.type === "image" ? (
                        <img
                          src={item.url}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <video
                          src={item.url}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}
              {/* Admin actions */}
              {isAdmin && (
                <div className="flex gap-2 pt-1">
                  {task.status !== "completed" && (
                    <button
                      onClick={() => {
                        onCompleteTask(task.id);
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white text-[11px] font-label font-bold rounded-lg hover:bg-green-600/90 active:scale-[0.98] transition-all"
                    >
                      <CheckCircle size={12} /> Complete
                    </button>
                  )}
                  {task.status !== "pending" && (
                    <button
                      onClick={() => {
                        onUndoTask(task.id);
                        onClose();
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-high text-secondary text-[11px] font-label font-bold rounded-lg hover:bg-surface-container-highest active:scale-[0.98] transition-all"
                    >
                      <Undo2 size={12} /> Move Back
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteTask(task.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 text-red-500 text-[11px] font-label font-bold rounded-lg hover:bg-red-500/20 active:scale-[0.98] transition-all ml-auto"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Comments */}
        <div className="flex-1 overflow-y-auto px-5 py-4 min-h-0">
          <p className="text-[10px] font-label font-bold text-secondary uppercase tracking-wider mb-3">
            Comments ({comments.length})
          </p>
          {comments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8">
              <MessageCircle
                size={32}
                className="text-outline-variant/30 mb-2"
              />
              <p className="text-xs font-body text-secondary/50">
                No comments yet
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="flex gap-2.5">
                  <div className="w-7 h-7 rounded-full bg-brand-blue/10 flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-[10px] font-label font-bold text-brand-blue">
                      {c.user?.charAt(0)?.toUpperCase() || "?"}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[12px] font-label font-bold text-on-surface">
                        {c.user}
                      </span>
                      <span className="text-[10px] font-label text-secondary/60">
                        {formatDate(c.timestamp)}
                      </span>
                    </div>
                    <p className="text-[13px] font-body text-secondary leading-relaxed mt-0.5">
                      {c.text}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={commentsEndRef} />
            </div>
          )}
        </div>

        {/* Comment input */}
        <div className="px-5 py-3 border-t border-outline-variant/20 shrink-0">
          <div className="flex gap-2 items-center">
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handlePostComment()}
              placeholder="Add a comment..."
              className="flex-1 px-4 py-2.5 bg-surface-container-low border border-outline-variant/20 rounded-full text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-blue/30"
            />
            <button
              onClick={handlePostComment}
              disabled={!comment.trim()}
              className="w-9 h-9 rounded-full bg-brand-blue text-white flex items-center justify-center disabled:opacity-30 hover:bg-brand-blue/90 active:scale-95 transition-all shrink-0"
            >
              <Send size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   Main TaskManager — Project-based
   ══════════════════════════════════════════════════════ */
export default function TaskManager({ user, db, role }) {
  const isAdmin = role === "admin";
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [showCreateTask, setShowCreateTask] = useState(false);
  const [currentUser] = useState(() => user?.name || "User");
  const [newProject, setNewProject] = useState({ name: "", description: "" });
  const defaultDue = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 2);
    return d.toISOString().split("T")[0];
  }, []);
  const [newTask, setNewTask] = useState({
    title: "",
    description: "",
    media: [],
    assignedUserNames: [],
    dueDate: defaultDue,
  });
  const [draggedTask, setDraggedTask] = useState(null);
  const initialTaskLoadRef = useRef(true);

  // Load projects & ensure "Lab Work" default project exists
  useEffect(() => {
    if (!db) return;
    try {
      const unsub = onSnapshot(
        collection(db, "projects"),
        async (snap) => {
          try {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            const hasLabWork = list.some((p) => p.name === "Lab Work" && p.isDefault);
            if (!hasLabWork) {
              try {
                await addDoc(collection(db, "projects"), {
                  name: "Lab Work",
                  description: "General tasks not assigned to a specific project",
                  isDefault: true,
                  createdBy: "System",
                  uid: "",
                  createdAt: serverTimestamp(),
                });
              } catch (e) {
                console.error("Error creating default project:", e);
              }
            } else {
              // Sort: regular projects first, "Lab Work" default last
              const sorted = list.sort((a, b) => {
                if (a.isDefault && !b.isDefault) return 1;
                if (!a.isDefault && b.isDefault) return -1;
                return 0;
              });
              setProjects(sorted);
            }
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
      console.error("Projects listener failed:", err);
      return () => {};
    }
  }, [db]);

  // Load all tasks
  useEffect(() => {
    if (!db) return;
    initialTaskLoadRef.current = true;
    try {
      const unsub = onSnapshot(
        collection(db, "tasks"),
        (snap) => {
          try {
            const data = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            data.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setTasks(data);

            // Browser notification for newly assigned tasks (skip initial load)
            if (initialTaskLoadRef.current) {
              initialTaskLoadRef.current = false;
              return;
            }
            snap.docChanges().forEach((change) => {
              if (change.type === "added") {
                const task = { id: change.doc.id, ...change.doc.data() };
                notifyTaskAssigned(task, user?.name);
              }
            });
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
      console.error("Tasks listener failed:", err);
      return () => {};
    }
  }, [db]);

  // Load users
  useEffect(() => {
    if (!db) return;
    return onSnapshot(collection(db, "users"), (snap) => {
      setAllUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
  }, [db]);

  // Project stats
  const getProjectStats = (projectId) => {
    const projectTasks = tasks.filter((t) => t.projectId === projectId);
    const total = projectTasks.length;
    const done = projectTasks.filter((t) => t.status === "completed").length;
    return { total, done };
  };

  const handleCreateProject = async () => {
    if (!newProject.name.trim() || !db || !isAdmin) return;
    try {
      await addDoc(collection(db, "projects"), {
        name: newProject.name.trim(),
        description: newProject.description.trim(),
        createdBy: currentUser,
        uid: user?.id || "",
        createdAt: serverTimestamp(),
      });
      setNewProject({ name: "", description: "" });
      setShowCreateProject(false);
    } catch (e) {
      console.error("Error creating project:", e);
    }
  };

  const handleMediaSelect = (e, isProgress = false) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const mediaItem = {
        id: Date.now(),
        type: file.type.startsWith("image/") ? "image" : "video",
        url: reader.result,
        name: file.name,
      };
      if (isProgress) setProgressMedia(mediaItem);
      else
        setNewTask((prev) => ({ ...prev, media: [...prev.media, mediaItem] }));
    };
    reader.readAsDataURL(file);
  };

  const handleCreateTask = async () => {
    if (!newTask.title.trim() || !db || !isAdmin || !selectedProject) return;
    try {
      await addDoc(collection(db, "tasks"), {
        title: newTask.title.trim(),
        description: newTask.description,
        creator: currentUser,
        createdAt: serverTimestamp(),
        status: "pending",
        projectId: selectedProject.id,
        projectName: selectedProject.name,
        media: newTask.media,
        assignedUsers: newTask.assignedUserNames.filter(Boolean),
        assignedTo: "",
        assignType: newTask.assignedUserNames.length > 0 ? "user" : "none",
        dueDate: newTask.dueDate || "",
        progress: [],
        uid: user?.id || "",
      });
      // Send email notifications to assigned users
      const assignees = newTask.assignedUserNames.filter(Boolean);
      if (assignees.length > 0) {
        emailTaskAssignment({
          taskTitle: newTask.title.trim(),
          taskDescription: newTask.description,
          projectName: selectedProject.name,
          dueDate: newTask.dueDate,
          creator: currentUser,
          assignedUsers: assignees,
          allUsers,
          functions,
        }).catch((err) => console.error("Task email failed:", err));
      }

      setNewTask({
        title: "",
        description: "",
        media: [],
        assignedUserNames: [],
        dueDate: defaultDue,
      });
      setShowCreateTask(false);
    } catch (e) {
      console.error("Error creating task:", e);
    }
  };

  const CHANNEL = "lab_chat";

  const handleDeleteTask = async (taskId) => {
    if (!db || !isAdmin) return;
    if (!window.confirm("Delete this task?")) return;
    try {
      const task = tasks.find((t) => t.id === taskId);
      // Also delete the linked chat message if it exists
      if (task?.chatMessageId) {
        await deleteDoc(
          doc(db, "channels", CHANNEL, "messages", task.chatMessageId),
        );
      }
      await deleteDoc(doc(db, "tasks", taskId));
      if (selectedTask?.id === taskId) setSelectedTask(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteProject = async (projectId) => {
    if (!db || !isAdmin) return;
    const project = projects.find((p) => p.id === projectId);
    if (project?.isDefault) return; // Cannot delete the default "Lab Work" project
    if (!window.confirm("Delete this project and all its tasks?")) return;
    try {
      // Delete all tasks in this project (and their linked chat messages)
      const projectTasks = tasks.filter((t) => t.projectId === projectId);
      for (const t of projectTasks) {
        if (t.chatMessageId) {
          await deleteDoc(
            doc(db, "channels", CHANNEL, "messages", t.chatMessageId),
          );
        }
        await deleteDoc(doc(db, "tasks", t.id));
      }
      await deleteDoc(doc(db, "projects", projectId));
      setSelectedProject(null);
    } catch (e) {
      console.error(e);
    }
  };

  const handleUndoTask = async (taskId) => {
    if (!db || !isAdmin) return;
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const newStatus = task.status === "completed" ? "in-progress" : "pending";
    const newProgress = [
      ...(task.progress || []),
      {
        id: Date.now(),
        user: currentUser,
        message: `Moved back to ${newStatus}`,
        timestamp: new Date().toISOString(),
        type: "update",
      },
    ];
    await updateDoc(doc(db, "tasks", taskId), {
      status: newStatus,
      progress: newProgress,
    });
  };

  const handleStartTask = async (taskId) => {
    const t = tasks.find((t) => t.id === taskId);
    if (!t || !db) return;
    const newAssigned = (t.assignedUsers || []).includes(currentUser)
      ? t.assignedUsers
      : [...(t.assignedUsers || []), currentUser];
    const newProgress = [
      ...(t.progress || []),
      {
        id: Date.now(),
        user: currentUser,
        message: "Started working on this task",
        timestamp: new Date().toISOString(),
        type: "start",
      },
    ];
    await updateDoc(doc(db, "tasks", taskId), {
      status: "in-progress",
      assignedUsers: newAssigned,
      progress: newProgress,
    });
  };

  const handlePostProgress = async () => {
    if ((!progressMessage.trim() && !progressMedia) || !db) return;
    const update = {
      id: Date.now(),
      user: currentUser,
      message: progressMessage,
      media: progressMedia,
      timestamp: new Date().toISOString(),
      type: "update",
    };
    const t = tasks.find((t) => t.id === selectedTask.id);
    const newProgress = [...(t?.progress || []), update];
    await updateDoc(doc(db, "tasks", selectedTask.id), {
      progress: newProgress,
    });
    setSelectedTask((prev) => ({ ...prev, progress: newProgress }));
    setProgressMessage("");
    setProgressMedia(null);
  };

  const handleCompleteTask = async (taskId) => {
    if (!db) return;
    const t = tasks.find((t) => t.id === taskId);
    const newProgress = [
      ...(t?.progress || []),
      {
        id: Date.now(),
        user: currentUser,
        message: "Marked task as completed",
        timestamp: new Date().toISOString(),
        type: "complete",
      },
    ];
    await updateDoc(doc(db, "tasks", taskId), {
      status: "completed",
      completedAt: new Date().toISOString(),
      progress: newProgress,
    });
    setSelectedTask(null);
  };

  const handleDropTask = useCallback(
    async (taskId, newStatus) => {
      const task = tasks.find((t) => t.id === taskId);
      if (!task || task.status === newStatus || !db) return;
      // Allow admin or assigned users to drag
      const isAssigned = task.assignedUsers?.includes(currentUser);
      if (!isAdmin && !isAssigned) return;
      const updates = { status: newStatus };
      if (newStatus === "completed") {
        updates.completedAt = new Date().toISOString();
        updates.progress = [
          ...(task.progress || []),
          {
            id: Date.now(),
            user: currentUser,
            message: "Completed via drag",
            timestamp: new Date().toISOString(),
            type: "complete",
          },
        ];
      }
      if (newStatus === "in-progress" && task.status === "pending") {
        updates.assignedUsers = (task.assignedUsers || []).includes(currentUser)
          ? task.assignedUsers
          : [...(task.assignedUsers || []), currentUser];
        updates.progress = [
          ...(task.progress || []),
          {
            id: Date.now(),
            user: currentUser,
            message: "Started via drag",
            timestamp: new Date().toISOString(),
            type: "start",
          },
        ];
      }
      if (newStatus === "pending") {
        updates.progress = [
          ...(task.progress || []),
          {
            id: Date.now(),
            user: currentUser,
            message: "Moved back to pending",
            timestamp: new Date().toISOString(),
            type: "update",
          },
        ];
      }
      await updateDoc(doc(db, "tasks", taskId), updates);
      setDraggedTask(null);
    },
    [tasks, db, currentUser],
  );

  // ── PROJECT LIST VIEW ──
  if (!selectedProject) {
    return (
      <div className="h-full flex flex-col bg-background">
        <div className="px-4 sm:px-6 py-4 sm:py-5 border-b border-outline-variant/20 bg-surface/50 shrink-0">
          <div className="flex justify-between items-center max-w-4xl mx-auto">
            <div>
              <h1 className="font-headline text-lg sm:text-xl font-bold text-on-surface">
                Projects
              </h1>
              <p className="text-[13px] font-label text-secondary mt-0.5">
                Your tasks organized by project
              </p>
            </div>
            {isAdmin && (
              <button
                onClick={() => setShowCreateProject(true)}
                className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-brand-orange text-white rounded-xl text-xs sm:text-sm font-headline font-bold hover:bg-brand-orange/90 active:scale-95 transition-all"
              >
                <Plus size={16} /> <span className="hidden sm:inline">New</span>{" "}
                Project
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-auto p-3 sm:p-5">
          <div className="max-w-4xl mx-auto space-y-3">
            {projects.length === 0 && (
              <div className="text-center py-20">
                <FolderKanban
                  size={48}
                  className="mx-auto text-secondary/30 mb-4"
                />
                <p className="font-headline text-lg font-bold text-on-surface">
                  No projects yet
                </p>
                <p className="text-sm font-body text-secondary mt-1">
                  {isAdmin
                    ? "Create a project to start tracking tasks"
                    : "Projects will appear here when created"}
                </p>
              </div>
            )}
            {projects.map((project) => {
              const stats = getProjectStats(project.id);
              return (
                <button
                  key={project.id}
                  onClick={() => setSelectedProject(project)}
                  className="w-full bg-surface rounded-xl border border-outline-variant/15 p-4 hover:shadow-md hover:-translate-y-0.5 transition-all text-left group"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-blue/10 flex items-center justify-center shrink-0">
                      <FolderKanban size={20} className="text-brand-blue" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-headline text-base font-bold text-on-surface">
                          {project.name}
                        </h3>
                        <ChevronRight
                          size={16}
                          className="text-secondary/40 group-hover:text-secondary transition-colors ml-auto shrink-0"
                        />
                      </div>
                      {project.description && (
                        <p className="text-xs font-body text-secondary mt-0.5 line-clamp-1">
                          {project.description}
                        </p>
                      )}
                      <div className="mt-3">
                        <ProgressBar done={stats.done} total={stats.total} />
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-[11px] font-label text-secondary">
                        <span>
                          {stats.total} task{stats.total !== 1 ? "s" : ""}
                        </span>
                        <span>·</span>
                        <span>{stats.done} completed</span>
                        {stats.total > 0 && stats.done === stats.total && (
                          <span className="text-green-500 font-bold flex items-center gap-1">
                            <CheckCircle size={11} /> Done
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Create Project Modal */}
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
                <div>
                  <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                    Project Name
                  </label>
                  <input
                    type="text"
                    value={newProject.name}
                    onChange={(e) =>
                      setNewProject((p) => ({ ...p, name: e.target.value }))
                    }
                    placeholder="e.g. Mobile App, Website Redesign..."
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                    Description (optional)
                  </label>
                  <textarea
                    value={newProject.description}
                    onChange={(e) =>
                      setNewProject((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Brief description..."
                    rows={2}
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/40 resize-vertical"
                  />
                </div>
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

  // ── PROJECT TASK VIEW (Kanban) ──
  const projectTasks = tasks.filter((t) => t.projectId === selectedProject.id);
  const pendingTasks = projectTasks.filter((t) => t.status === "pending");
  const inProgressTasks = projectTasks.filter(
    (t) => t.status === "in-progress",
  );
  const completedTasks = projectTasks.filter((t) => t.status === "completed");
  const projectStats = getProjectStats(selectedProject.id);

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Project Header */}
      <div className="px-6 py-4 border-b border-outline-variant/20 bg-surface/50 shrink-0">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <button
              onClick={() => setSelectedProject(null)}
              className="text-secondary hover:text-on-surface transition-colors shrink-0"
            >
              <ArrowLeft size={20} />
            </button>
            <div className="flex-1 min-w-0">
              <h1 className="font-headline text-lg sm:text-xl font-bold text-on-surface">
                {selectedProject.name}
              </h1>
              {selectedProject.description && (
                <p className="text-[13px] font-label text-secondary mt-0.5">
                  {selectedProject.description}
                </p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {isAdmin && (
                <>
                  <button
                    onClick={() => setShowCreateTask(true)}
                    className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 bg-brand-orange text-white rounded-xl text-xs sm:text-sm font-headline font-bold hover:bg-brand-orange/90 active:scale-95 transition-all"
                  >
                    <Plus size={16} />{" "}
                    <span className="hidden sm:inline">New</span> Task
                  </button>
                  <button
                    onClick={() => handleDeleteProject(selectedProject.id)}
                    className="p-2.5 text-red-400 hover:bg-red-500/10 rounded-xl transition-all"
                    title="Delete project"
                  >
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="ml-8">
            <ProgressBar done={projectStats.done} total={projectStats.total} />
          </div>
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex-1 overflow-auto p-3 sm:p-5">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-5">
          <TaskColumn
            title="To Do"
            icon={<ListTodo size={16} />}
            count={pendingTasks.length}
            tasks={pendingTasks}
            accent="text-blue-500"
            status="pending"
            onDropTask={handleDropTask}
            draggedTask={draggedTask}
            setDraggedTask={setDraggedTask}
          >
            {pendingTasks.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                onClick={setSelectedTask}
                isAdmin={isAdmin}
                currentUser={currentUser}
                allUsers={allUsers}
                draggedTask={draggedTask}
                setDraggedTask={setDraggedTask}
              />
            ))}
          </TaskColumn>
          <TaskColumn
            title="In Progress"
            icon={<Clock size={16} />}
            count={inProgressTasks.length}
            tasks={inProgressTasks}
            accent="text-brand-orange"
            status="in-progress"
            onDropTask={handleDropTask}
            draggedTask={draggedTask}
            setDraggedTask={setDraggedTask}
          >
            {inProgressTasks.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                onClick={setSelectedTask}
                isAdmin={isAdmin}
                currentUser={currentUser}
                allUsers={allUsers}
                draggedTask={draggedTask}
                setDraggedTask={setDraggedTask}
              />
            ))}
          </TaskColumn>
          <TaskColumn
            title="Completed"
            icon={<CheckCircle size={16} />}
            count={completedTasks.length}
            tasks={completedTasks}
            accent="text-green-500"
            status="completed"
            onDropTask={handleDropTask}
            draggedTask={draggedTask}
            setDraggedTask={setDraggedTask}
          >
            {completedTasks.map((t) => (
              <TaskCard
                key={t.id}
                task={t}
                onClick={setSelectedTask}
                isAdmin={isAdmin}
                currentUser={currentUser}
                allUsers={allUsers}
                draggedTask={draggedTask}
                setDraggedTask={setDraggedTask}
              />
            ))}
          </TaskColumn>
        </div>
      </div>

      {/* Create Task Modal */}
      {showCreateTask && (
        <div
          className="fixed inset-0 z-[1000] bg-black/40 flex items-end md:items-center justify-center md:p-5"
          onClick={() => setShowCreateTask(false)}
        >
          <div
            className="bg-surface rounded-t-2xl md:rounded-2xl p-4 sm:p-6 w-full md:max-w-md max-h-[90vh] overflow-y-auto shadow-2xl"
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
              <div>
                <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Title
                </label>
                <input
                  type="text"
                  value={newTask.title}
                  onChange={(e) =>
                    setNewTask((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder="Task title..."
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface placeholder:text-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
                />
              </div>
              <div>
                <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <div className="quill-wrap rounded-xl border border-outline-variant/20 bg-surface-container-low overflow-hidden">
                  <ReactQuill
                    theme="snow"
                    value={newTask.description}
                    onChange={(val) =>
                      setNewTask((p) => ({ ...p, description: val }))
                    }
                    placeholder="Describe the task..."
                    modules={QUILL_MODULES}
                    formats={QUILL_FORMATS}
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Due Date
                </label>
                <input
                  type="date"
                  value={newTask.dueDate}
                  onChange={(e) =>
                    setNewTask((p) => ({ ...p, dueDate: e.target.value }))
                  }
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant/30 rounded-xl text-sm font-body text-on-surface focus:outline-none focus:ring-2 focus:ring-brand-orange/40"
                />
              </div>
              <div>
                <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Attachments
                </label>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={(e) => handleMediaSelect(e, false)}
                  className="hidden"
                  id="task-media"
                />
                <label
                  htmlFor="task-media"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-surface-container-low rounded-xl cursor-pointer text-xs font-label text-secondary hover:bg-surface-container-high transition-colors"
                >
                  <Upload size={14} /> Add Files
                </label>
                {newTask.media.length > 0 && (
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {newTask.media.map((item) => (
                      <div key={item.id} className="relative">
                        <div className="w-16 h-16 rounded-lg overflow-hidden border border-outline-variant/20">
                          {item.type === "image" ? (
                            <img
                              src={item.url}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <video
                              src={item.url}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <button
                          onClick={() =>
                            setNewTask((p) => ({
                              ...p,
                              media: p.media.filter((m) => m.id !== item.id),
                            }))
                          }
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px]"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {/* Assign users */}
              <div>
                <label className="block text-[11px] font-label font-bold text-secondary uppercase tracking-wider mb-1.5">
                  Assign To
                </label>
                <div className="max-h-40 overflow-y-auto bg-surface-container-low border border-outline-variant/20 rounded-xl p-2 space-y-1">
                  {allUsers
                    .filter((u) => u.id !== user?.id && u.status === "approved")
                    .map((u) => {
                      const selected = newTask.assignedUserNames.includes(
                        u.name,
                      );
                      const teamLabel =
                        u.team === "ai"
                          ? "AI"
                          : u.team === "robotics"
                            ? "Robotics"
                            : "";
                      const teamColor =
                        u.team === "ai"
                          ? "bg-brand-blue/10 text-brand-blue"
                          : u.team === "robotics"
                            ? "bg-brand-orange/10 text-brand-orange"
                            : "";
                      return (
                        <label
                          key={u.id}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-all ${selected ? "bg-brand-blue/10" : "hover:bg-surface-container-high"}`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() =>
                              setNewTask((p) => ({
                                ...p,
                                assignedUserNames: selected
                                  ? p.assignedUserNames.filter(
                                      (n) => n !== u.name,
                                    )
                                  : [...p.assignedUserNames, u.name],
                              }))
                            }
                            className="accent-brand-blue w-3.5 h-3.5"
                          />
                          {u.avatar ? (
                            <img
                              src={u.avatar}
                              alt={u.name}
                              className="w-6 h-6 rounded-full object-cover shrink-0"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-brand-blue flex items-center justify-center shrink-0">
                              <span className="text-[9px] font-bold text-white">
                                {u.name
                                  ? u.name
                                      .split(/\s+/)
                                      .map((w) => w[0])
                                      .join("")
                                      .slice(0, 2)
                                      .toUpperCase()
                                  : "?"}
                              </span>
                            </div>
                          )}
                          <span className="text-xs font-label text-on-surface flex-1">
                            {u.name}
                          </span>
                          {teamLabel && (
                            <span
                              className={`text-[9px] font-label font-bold px-1.5 py-0.5 rounded ${teamColor}`}
                            >
                              {teamLabel}
                            </span>
                          )}
                        </label>
                      );
                    })}
                  {allUsers.filter((u) => u.id !== user?.id).length === 0 && (
                    <p className="text-[11px] font-label text-secondary/50 text-center py-3">
                      No other users yet
                    </p>
                  )}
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

      {/* Task Detail */}
      {selectedTask && (
        <TaskDetailPanel
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          currentUser={currentUser}
          isAdmin={isAdmin}
          onDeleteTask={handleDeleteTask}
          onUndoTask={handleUndoTask}
          onCompleteTask={handleCompleteTask}
          db={db}
          allTasks={tasks}
          allUsers={allUsers}
        />
      )}
    </div>
  );
}
