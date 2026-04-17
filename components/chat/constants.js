import {
  MessageCircle,
  ClipboardList,
  Megaphone,
  HelpCircle,
  CheckSquare,
} from "lucide-react";

export const MAX_FILE_SIZE = 25 * 1024 * 1024;

export const CHANNEL = "lab_chat";

export const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "🔥", "👏"];

export const AVATAR_COLORS = [
  "bg-red-500",
  "bg-blue-500",
  "bg-green-500",
  "bg-purple-500",
  "bg-pink-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-orange-500",
  "bg-cyan-500",
  "bg-rose-500",
  "bg-violet-500",
  "bg-amber-500",
];

export const TASK_STAGES = [
  { key: "todo", label: "To Do", color: "bg-gray-500" },
  { key: "in-progress", label: "In Progress", color: "bg-blue-500" },
  { key: "review", label: "In Review", color: "bg-yellow-500" },
  { key: "completed", label: "Completed", color: "bg-green-500" },
  { key: "cancelled", label: "Cancelled", color: "bg-red-500" },
];

export const POST_TYPES = [
  {
    key: "message",
    label: "Message",
    Icon: MessageCircle,
    color: "text-brand-blue",
  },
  {
    key: "standup",
    label: "Standup",
    Icon: ClipboardList,
    color: "text-green-500",
  },
  {
    key: "announcement",
    label: "Announcement",
    Icon: Megaphone,
    color: "text-brand-orange",
  },
  {
    key: "request",
    label: "Request",
    Icon: HelpCircle,
    color: "text-purple-500",
  },
  { key: "task", label: "Task", Icon: CheckSquare, color: "text-emerald-500" },
];

export const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "standup", label: "Standups" },
  { key: "announcement", label: "Announcements" },
  { key: "request", label: "Requests" },
  { key: "task", label: "Tasks" },
];
