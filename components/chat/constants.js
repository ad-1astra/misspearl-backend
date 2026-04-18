import {
  MessageCircle,
  Gamepad2,
  Users,
  Gift,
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
    key: "games",
    label: "Games",
    Icon: Gamepad2,
    color: "text-green-500",
  },
  {
    key: "groups",
    label: "Groups",
    Icon: Users,
    color: "text-brand-orange",
  },
  {
    key: "mystery-box",
    label: "Mystery Box",
    Icon: Gift,
    color: "text-purple-500",
  },
];

export const FILTER_TABS = [
  { key: "all", label: "All" },
  { key: "games", label: "Games" },
  { key: "groups", label: "Groups" },
  { key: "mystery-box", label: "Mystery Box" },
];
