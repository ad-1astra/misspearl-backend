"use client";

/**
 * Browser Notification helpers for Pearl Labs Dashboard.
 * Uses the standard Notification API (no service-worker push needed).
 */

const ICON_PATH = "/pearl-labs-icon.png"; // falls back gracefully if missing

export function isNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getPermission() {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission; // "default" | "granted" | "denied"
}

export async function requestPermission() {
  if (!isNotificationSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  return Notification.requestPermission();
}

/**
 * Show a browser notification (only when the tab is not focused).
 * Returns the Notification instance so callers can attach onclick etc.
 */
export function showNotification(title, body, { tag, onClick } = {}) {
  if (!isNotificationSupported()) return null;
  if (Notification.permission !== "granted") return null;
  if (document.hasFocus()) return null; // don't notify if user is looking at the app

  const n = new Notification(title, {
    body: body?.length > 200 ? body.slice(0, 197) + "…" : body,
    icon: ICON_PATH,
    tag, // de-duplicates notifications with the same tag
  });

  if (onClick) {
    n.onclick = () => {
      window.focus();
      onClick();
      n.close();
    };
  }

  return n;
}

// ── Convenience helpers per post-type ──

export function notifyNewMessage(msg, currentUserId) {
  if (msg.uid === currentUserId) return; // don't notify yourself

  const title = formatTitle(msg);
  const body = formatBody(msg);

  showNotification(title, body, {
    tag: `msg-${msg.id}`,
    onClick: () => window.focus(),
  });
}

export function notifyNewAnnouncement(announcement) {
  showNotification(
    "📢 New Announcement",
    announcement.subject || announcement.message || "New announcement posted",
    {
      tag: `ann-${announcement.id}`,
      onClick: () => window.focus(),
    },
  );
}

export function notifyTaskAssigned(task, currentUserName) {
  if (!task.assignedUsers?.includes(currentUserName)) return;

  showNotification(
    "📋 Task Assigned to You",
    `${task.title || "New task"} — ${task.projectName || "Lab Work"}`,
    {
      tag: `task-${task.id}`,
      onClick: () => window.focus(),
    },
  );
}

// ── Formatting ──

function stripHtml(html) {
  if (!html) return "";
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function formatTitle(msg) {
  switch (msg.postType) {
    case "standup":
      return `📋 ${msg.from} posted a standup`;
    case "request":
      return `🙋 ${msg.from}: ${msg.requestTitle || "New request"}`;
    case "task":
      return `📌 ${msg.from} created a task`;
    case "announcement":
      return `📢 ${msg.from}: Announcement`;
    default:
      return `💬 ${msg.from}`;
  }
}

function formatBody(msg) {
  switch (msg.postType) {
    case "standup":
      return stripHtml(msg.standupToday) || "Standup update";
    case "request":
      return stripHtml(msg.text) || "New request";
    case "task":
      return `${msg.taskTitle || "New task"}${msg.taskAssignee ? ` → ${msg.taskAssignee}` : ""}`;
    case "announcement":
      return stripHtml(msg.text) || "New announcement";
    default:
      return stripHtml(msg.text) || "New message";
  }
}

// ── Email notification for task assignment ──

/**
 * Send email notifications to users assigned to a task.
 * Uses the existing sendNotification Cloud Function.
 *
 * @param {Object} params
 * @param {string} params.taskTitle - The task title
 * @param {string} params.taskDescription - HTML description (will be included in email)
 * @param {string} params.projectName - Project name
 * @param {string} params.dueDate - Due date string (YYYY-MM-DD)
 * @param {string} params.creator - Name of who created/assigned the task
 * @param {string[]} params.assignedUsers - Array of user names assigned
 * @param {Object[]} params.allUsers - Array of user objects with { name, email }
 * @param {Object} params.functions - Firebase functions instance
 */
export async function emailTaskAssignment({
  taskTitle,
  taskDescription,
  projectName,
  dueDate,
  creator,
  assignedUsers = [],
  allUsers = [],
  functions: fnInstance,
}) {
  if (!fnInstance || assignedUsers.length === 0) return;

  // Dynamically import httpsCallable to avoid issues in SSR
  const { httpsCallable } = await import("firebase/functions");
  const sendNotification = httpsCallable(fnInstance, "sendNotification");

  const descPlain = stripHtml(taskDescription);
  const dueLine = dueDate
    ? `\nDue: ${new Date(dueDate + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
    : "";

  const subject = `📋 New Task Assigned: ${taskTitle}`;
  const message = [
    `You've been assigned a new task by ${creator}.`,
    "",
    `Task: ${taskTitle}`,
    projectName ? `Project: ${projectName}` : "",
    descPlain ? `\nDetails:\n${descPlain}` : "",
    dueLine,
    "",
    "Open the Pearl Labs Dashboard to view and start working on it.",
  ]
    .filter(Boolean)
    .join("\n");

  // Send to each assigned user who has an email
  const promises = assignedUsers.map((name) => {
    const u = allUsers.find((u) => u.name === name);
    if (!u?.email) return null;
    return sendNotification({
      subject,
      message,
      targetEmail: u.email,
    }).catch((err) => {
      console.error(`Failed to email task to ${name}:`, err.message);
    });
  });

  await Promise.allSettled(promises.filter(Boolean));
}
