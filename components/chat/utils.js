import { AVATAR_COLORS } from "./constants";

export function getAvatarColor(name) {
  let hash = 0;
  for (let i = 0; i < (name || "").length; i++)
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
}

export function getFileType(file) {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  return "file";
}

export function getReplyPreviewText(msg) {
  if (!msg) return "";
  if (msg.postType === "standup")
    return `📋 Standup: ${msg.standupToday || ""}`;
  if (msg.postType === "announcement") return `📢 ${msg.text || ""}`;
  if (msg.postType === "request")
    return `❓ ${msg.requestTitle || msg.text || ""}`;
  if (msg.postType === "task") return `✅ ${msg.taskTitle || ""}`;
  return msg.text || "";
}

const URL_REGEX = /(https?:\/\/[^\s<>"{}|\\^`[\]]+)/gi;

export function linkifyText(text) {
  if (!text) return null;
  const parts = text.split(URL_REGEX);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    URL_REGEX.test(part)
      ? { type: "link", url: part, key: i }
      : { type: "text", value: part, key: i },
  );
}
