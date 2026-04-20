"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { MessageCircle, X } from "lucide-react";
import {
  collection,
  query,
  limitToLast,
  orderBy,
  onSnapshot,
  addDoc,
  deleteDoc,
  updateDoc,
  doc,
  where,
  serverTimestamp,
} from "firebase/firestore";

import { CHANNEL, POST_TYPES } from "./constants";
import { FilterTabs, ReplyPreview } from "./chat-header";
import MessageBubble from "./message-bubble";
import { StandupForm, RequestForm, TaskForm, AnnouncementForm } from "./forms";
import { InputBar } from "./input-bar";
import ThreadPanel from "./thread-panel";
import { TypingIndicator } from "./typing-indicator";
import { notifyNewMessage, emailTaskAssignment } from "@/lib/notifications";
import { setUserOnline, setUserOffline, listenToOnlineUsers, setTyping, listenToTyping } from "@/lib/presence";
import { functions } from "@/lib/firebase";

export default function ChatTab({ user, db, role = "member" }) {
  const canPostTasks = ["admin", "facilitator", "support"].includes(role);

  if (!db || typeof db !== "object") {
    return null;
  }

  // Lists
  const [projectsList, setProjectsList] = useState([]);
  const [membersList, setMembersList] = useState([]);
  const [avatarMap, setAvatarMap] = useState({});

  // Private chat
  const [privateChatUser, setPrivateChatUser] = useState(null);
  const [privateMessages, setPrivateMessages] = useState([]);

  // Messages
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [postType, setPostType] = useState("message");
  const [showTypeMenu, setShowTypeMenu] = useState(false);
  const [filter, setFilter] = useState("all");
  const isAdmin = ["admin", "facilitator", "support"].includes(role);
  const [scope, setScope] = useState(isAdmin ? "all" : "mine");
  const [sending, setSending] = useState(false);

  // Standup fields
  const [standupLocation, setStandupLocation] = useState("lab");
  const [standupYesterday, setStandupYesterday] = useState("");
  const [standupToday, setStandupToday] = useState("");
  const [standupBlockers, setStandupBlockers] = useState("");
  const [standupSkills, setStandupSkills] = useState("");

  // Request fields
  const [requestTitle, setRequestTitle] = useState("");
  const [requestBody, setRequestBody] = useState("");

  // Task fields
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [taskProject, setTaskProject] = useState("");
  const [taskAssignees, setTaskAssignees] = useState([]);
  const [taskDueDate, setTaskDueDate] = useState("");

  // Reply, reactions, thread
  const [replyTo, setReplyTo] = useState(null);
  const [showReactionPicker, setShowReactionPicker] = useState(null);
  const [threadMsg, setThreadMsg] = useState(null);

  // Streak
  const [allStandups, setAllStandups] = useState([]);

  // User's assigned tasks (for standup linking)
  const [myTasks, setMyTasks] = useState([]);

  // Real-time presence and typing
  const [onlineUsers, setOnlineUsers] = useState({});
  const [typingUsers, setTypingUsers] = useState({});
  const typingTimeoutRef = useRef(null);

  // Tabs
  const [selectedTab, setSelectedTab] = useState("games");

  const bottomRef = useRef();
  const typeMenuRef = useRef();
  const reactionRef = useRef();
  const initialLoadRef = useRef(true);

  const safeOnSnapshot = (ref, onNext, onError) => {
    try {
      return onSnapshot(ref, onNext, onError);
    } catch (err) {
      console.error("Firestore onSnapshot failed:", err, { ref, db });
      return () => {};
    }
  };

  // ── Listeners ──

  useEffect(() => {
    if (!db) return;
    initialLoadRef.current = true;
    try {
      const colRef = collection(db, "channels", CHANNEL, "messages");
      const unsub = onSnapshot(
        query(colRef, orderBy('ts', 'desc'), limitToLast(200)),
        (snap) => {
          try {
            const msgs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            msgs.sort((a, b) => (a.ts?.seconds || 0) - (b.ts?.seconds || 0));
            setMsgs(msgs);

            // Browser notifications for new messages (skip initial load)
            if (initialLoadRef.current) {
              initialLoadRef.current = false;
              return;
            }
            snap.docChanges().forEach((change) => {
              if (change.type === "added") {
                const msg = { id: change.doc.id, ...change.doc.data() };
                notifyNewMessage(msg, user?.id);
              }
            });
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
      console.error("Chat messages listener failed:", err, { db });
      return () => {};
    }
  }, [db]);

  useEffect(() => {
    if (!db || !canPostTasks) return;
    try {
      return safeOnSnapshot(collection(db, "projects"), (snap) => {
        setProjectsList(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      });
    } catch (err) {
      console.error("Projects listener failed:", err, { db });
      return () => {};
    }
  }, [db, canPostTasks]);

  useEffect(() => {
    if (!db || !canPostTasks) return;
    try {
      return safeOnSnapshot(
        collection(db, "users"),
        (snap) => {
          // Include all users except those explicitly denied
          setMembersList(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .filter((u) => u.status !== "denied" && u.status !== "pending"),
          );
        },
        (error) => console.error("Members listener error:", error)
      );
    } catch (err) {
      console.error("Members listener failed:", err, { db });
      return () => {};
    }
  }, [db, canPostTasks]);

  // Fetch all users for the scrollable list (not just members)
  const [allUsers, setAllUsers] = useState([]);
  
  const excludedUsernames = new Set([
    "Abdallah Ikoba",
    "abigabajoram3",
    "alex Jun",
    "burgains bilbo",
    "BUSINGYE ADRA",
    "cedric99",
    "ellyjazmine",
    "Gnarl",
    "Harrison Zoora",
    "Horace",
    "Hussein Ali",
    "Kaganzi Solomon",
    "Kaihura Elly Morris",
    "Kateeba David",
    "KEEDI ISAAC",
    "Kent Mitch",
    "Kitara Promise",
    "Mopi",
    "Mukisa Sammy",
    "musabiret",
    "MUWANGUZI PETER",
    "nabanoba isabella",
    "Newton",
    "Patricia Nabikolo",
    "Paul",
    "Peter",
    "Pius_Begotten",
    "R4MS3Y",
    "Ssemakula Stuart",
    "Tenywa Ibrahim",
    "tinobetty398",
    "Winter Rhyl",
  ]);

  useEffect(() => {
    if (!db) return;
    try {
      return safeOnSnapshot(
        collection(db, "users"),
        (snap) => {
          const users = snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .filter((u) => u.status !== "denied" && u.status !== "pending" && u.id !== user?.id && !excludedUsernames.has(u.name))
            .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
          setAllUsers(users);
        },
        (error) => console.error("All-users listener error:", error)
      );
    } catch (err) {
      console.error("All-users listener failed:", err, { db });
      return () => {};
    }
  }, [db, user?.id]);

  // Listen to private messages with selected user
  useEffect(() => {
    if (!db || !privateChatUser || !user?.id) return;
    
    try {
      const chatId = [user.id, privateChatUser.id].sort().join("_");
      const unsub = onSnapshot(
        query(collection(db, "privateChats", chatId, "messages")),
        (snap) => {
          try {
            const msgs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            msgs.sort((a, b) => (a.ts?.seconds || 0) - (b.ts?.seconds || 0));
            setPrivateMessages(msgs);
          } catch (e) {
            console.error("Error processing private messages snapshot:", e);
          }
        },
        (error) => {
          console.error("Error fetching private messages:", error);
        }
      );
      return () => {
        try {
          unsub();
        } catch (e) {
          console.error("Error unsubscribing from private messages:", e);
        }
      };
    } catch (err) {
      console.error("Private messages listener failed:", err, { db });
      return () => {};
    }
  }, [db, privateChatUser, user?.id]);

  useEffect(() => {
    if (!db) return;
    try {
      return safeOnSnapshot(
        collection(db, "users"),
        (snap) => {
          const map = {};
          snap.docs.forEach((d) => {
            const data = d.data();
            if (data.avatar) map[d.id] = data.avatar;
          });
          setAvatarMap(map);
        },
        (error) => console.error("Avatar map listener error:", error)
      );
    } catch (err) {
      console.error("Avatar map listener failed:", err, { db });
      return () => {};
    }
  }, [db]);

  // Derive standups from already-loaded messages (no extra query needed)
  useEffect(() => {
    if (!user?.id) return;
    setAllStandups(
      msgs
        .filter((m) => m.uid === user.id && m.postType === "standup")
        .sort((a, b) => {
          const aT = a.ts?.toMillis?.() || 0;
          const bT = b.ts?.toMillis?.() || 0;
          return bT - aT;
        }),
    );
  }, [msgs, user?.id]);

  // Load tasks assigned to current user (for standup linking)
  useEffect(() => {
    if (!db || !user?.name) return;
    try {
      const q = query(
        collection(db, "tasks"),
        where("assignedUsers", "array-contains", user.name),
      );
      return safeOnSnapshot(
        q,
        (snap) => {
          setMyTasks(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .filter((t) => t.status !== "completed" && t.status !== "cancelled"),
          );
        },
        (error) => console.error("My tasks listener error:", error)
      );
    } catch (err) {
      console.error("My tasks listener failed:", err, { db });
      return () => {};
    }
  }, [db, user?.name]);

  // ── Streak ──

  const { streak, postedToday } = useMemo(() => {
    const dates = allStandups
      .filter((s) => s.ts?.toDate)
      .map((s) => {
        const d = s.ts.toDate();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      });
    const uniqueDates = [...new Set(dates)].sort().reverse();
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const posted = uniqueDates.includes(todayStr);
    let count = 0;
    const checkDate = new Date(today);
    if (!posted) checkDate.setDate(checkDate.getDate() - 1);
    for (let i = 0; i < 365; i++) {
      const dateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, "0")}-${String(checkDate.getDate()).padStart(2, "0")}`;
      if (uniqueDates.includes(dateStr)) {
        count++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else break;
    }
    return { streak: count, postedToday: posted };
  }, [allStandups]);

  // ── Auto-scroll + outside click handlers ──

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  useEffect(() => {
    const handler = (e) => {
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target))
        setShowTypeMenu(false);
      if (reactionRef.current && !reactionRef.current.contains(e.target))
        setShowReactionPicker(null);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // ── Real-time Presence & Typing ──

  // Set user online on mount, offline on unmount
  useEffect(() => {
    if (!db || !user?.id || !user?.name) return;
    setUserOnline(db, user.id, user.name, avatarMap[user.id] || "");
    return () => setUserOffline(db, user.id);
  }, [db, user?.id, user?.name, avatarMap]);

  // Listen to online users
  useEffect(() => {
    if (!db) return;
    return listenToOnlineUsers(db, setOnlineUsers);
  }, [db]);

  // Listen to typing indicators in this channel
  useEffect(() => {
    if (!db) return;
    return listenToTyping(db, CHANNEL, setTypingUsers);
  }, [db]);

  // ── Typing handler ──

  const handleTyping = (isTyping) => {
    if (isTyping) {
      setTyping(db, user?.id, user?.name, CHANNEL, true);
      // Clear any existing timeout
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      // Set typing to false after 2 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        setTyping(db, user?.id, user?.name, CHANNEL, false);
      }, 2000);
    }
  };

  // Quill empty check: empty editor = "<p><br></p>" or just whitespace
  const isQuillEmpty = (html) =>
    !html ||
    html
      .replace(/<[^>]*>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim() === "";

  const send = async () => {
    if (sending) return;
    if (!db) {
      console.error("Firestore not initialized");
      return;
    }
    if (postType === "message" && !input.trim()) return;
    if (postType === "standup" && isQuillEmpty(standupToday)) return;
    if (postType === "announcement" && isQuillEmpty(input)) return;
    if (postType === "request" && isQuillEmpty(requestBody)) return;
    if (postType === "task" && !taskTitle.trim()) return;

    setSending(true);
    const msgData = {
      from: user.name,
      uid: user.id,
      postType,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      ts: serverTimestamp(),
    };

    if (replyTo) {
      msgData.replyTo = {
        id: replyTo.id,
        from: replyTo.from,
        uid: replyTo.uid,
        text: replyTo.text || "",
        postType: replyTo.postType || "message",
        standupToday: replyTo.standupToday || "",
        requestTitle: replyTo.requestTitle || "",
        taskTitle: replyTo.taskTitle || "",
      };
    }

    if (postType === "message" || postType === "announcement")
      msgData.text = input.trim();
    if (postType === "standup") {
      msgData.text = `📋 Standup: ${standupToday.trim()}`;
      msgData.standupLocation = standupLocation;
      msgData.standupYesterday = standupYesterday.trim();
      msgData.standupToday = standupToday.trim();
      msgData.standupBlockers = standupBlockers.trim();
      msgData.standupSkills = standupSkills.trim();
    }
    if (postType === "request") {
      msgData.text = requestBody.trim();
      msgData.requestTitle = requestTitle.trim();
    }
    if (postType === "task") {
      msgData.text = taskDescription.trim();
      msgData.taskTitle = taskTitle.trim();
      msgData.taskProject = taskProject.trim() || "Lab Work";
      msgData.taskAssignees = taskAssignees;
      msgData.taskAssignee = taskAssignees.join(", ");
      msgData.taskStage = "todo";
      // Default due date: 2 days from now
      const defaultDue = new Date();
      defaultDue.setDate(defaultDue.getDate() + 2);
      msgData.taskDueDate =
        taskDueDate || defaultDue.toISOString().split("T")[0];
    }

    try {
      if (!db) throw new Error("Firestore db not available");
      const msgRef = await addDoc(
        collection(db, "channels", CHANNEL, "messages"),
        msgData,
      );

      // Also create a Firestore task document for task posts
      if (postType === "task") {
        const projName = msgData.taskProject;
        const matchedProject = projectsList.find((p) => p.name === projName);
        const taskDoc = await addDoc(collection(db, "tasks"), {
          title: msgData.taskTitle,
          description: msgData.text,
          creator: user.name,
          createdAt: serverTimestamp(),
          status: "pending",
          projectId: matchedProject?.id || "",
          projectName: projName,
          media: [],
          assignedUsers: msgData.taskAssignees || [],
          assignedTo: "",
          assignType: msgData.taskAssignees?.length > 0 ? "user" : "none",
          progress: [],
          uid: user.id || "",
          dueDate: msgData.taskDueDate || "",
          chatMessageId: msgRef.id,
        });
        // Link the Firestore task back to the chat message
        await updateDoc(doc(db, "channels", CHANNEL, "messages", msgRef.id), {
          firestoreTaskId: taskDoc.id,
        });

        // Send email notifications to assigned users
        if (msgData.taskAssignees?.length > 0) {
          emailTaskAssignment({
            taskTitle: msgData.taskTitle,
            taskDescription: msgData.text,
            projectName: msgData.taskProject,
            dueDate: msgData.taskDueDate,
            creator: user.name,
            assignedUsers: msgData.taskAssignees,
            allUsers: membersList,
            functions,
          }).catch((err) => console.error("Task email failed:", err));
        }
      }
    } catch (err) {
      console.error("Send failed:", err);
    }

    setInput("");
    setReplyTo(null);
    if (postType === "standup") {
      setStandupYesterday("");
      setStandupToday("");
      setStandupBlockers("");
      setStandupSkills("");
    }
    if (postType === "request") {
      setRequestTitle("");
      setRequestBody("");
    }
    if (postType === "task") {
      setTaskTitle("");
      setTaskDescription("");
      setTaskProject("");
      setTaskAssignees([]);
      setTaskDueDate("");
    }
    setPostType("message");
    setSending(false);
    
    // Clear typing indicator
    setTyping(db, user?.id, user?.name, CHANNEL, false);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  // ── Actions ──

  const deleteMessage = async (msg) => {
    if (!db) {
      console.error("Firestore not initialized");
      return;
    }
    if (msg.uid !== user.id) return;
    try {
      // Also delete the linked task from the projects/tasks collection
      if (msg.firestoreTaskId) {
        await deleteDoc(doc(db, "tasks", msg.firestoreTaskId));
      }
      await deleteDoc(doc(db, "channels", CHANNEL, "messages", msg.id));
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  const sendPrivateMessage = async (text) => {
    if (!db) {
      console.error("Firestore not initialized");
      return;
    }
    if (!privateChatUser || !user?.id || !text.trim()) return;
    
    try {
      const chatId = [user.id, privateChatUser.id].sort().join("_");
      await addDoc(collection(db, "privateChats", chatId, "messages"), {
        from: user.name,
        uid: user.id,
        avatar: user.avatar || "",
        text: text.trim(),
        ts: serverTimestamp(),
      });
    } catch (err) {
      console.error("Private message send failed:", err);
    }
  };

  const toggleReaction = async (msgId, emoji) => {
    if (!db) {
      console.error("Firestore not initialized");
      return;
    }
    const msg = msgs.find((m) => m.id === msgId);
    if (!msg) return;
    const reactions = { ...(msg.reactions || {}) };
    const users = reactions[emoji] || [];
    if (users.includes(user.id)) {
      reactions[emoji] = users.filter((u) => u !== user.id);
      if (reactions[emoji].length === 0) delete reactions[emoji];
    } else {
      reactions[emoji] = [...users, user.id];
    }
    try {
      await updateDoc(doc(db, "channels", CHANNEL, "messages", msgId), {
        reactions,
      });
    } catch (err) {
      console.error("Reaction failed:", err);
    }
    setShowReactionPicker(null);
  };

  const updateTaskStage = async (msgId, newStage) => {
    if (!db) {
      console.error("Firestore not initialized");
      return;
    }
    try {
      await updateDoc(doc(db, "channels", CHANNEL, "messages", msgId), {
        taskStage: newStage,
      });
      // Also update the linked Firestore task if it exists
      const msg = msgs.find((m) => m.id === msgId);
      if (msg?.firestoreTaskId) {
        const statusMap = {
          "in-progress": "in-progress",
          completed: "completed",
          cancelled: "cancelled",
        };
        const updates = { status: statusMap[newStage] || newStage };
        if (newStage === "completed")
          updates.completedAt = new Date().toISOString();
        await updateDoc(doc(db, "tasks", msg.firestoreTaskId), updates);
      }
    } catch (err) {
      console.error("Task stage update failed:", err);
    }
  };

  // ── Derived ──

  const availablePostTypes = canPostTasks
    ? POST_TYPES
    : POST_TYPES.filter((t) => t.key !== "task");
  const currentType =
    availablePostTypes.find((t) => t.key === postType) || availablePostTypes[0];
  const filteredMsgs = useMemo(() => {
    let result =
      filter === "all" ? msgs : msgs.filter((m) => m.postType === filter);
    if (scope === "mine") {
      result = result.filter((m) => {
        // Always show own messages
        if (m.uid === user?.id) return true;
        // Standups: only show mine
        if (m.postType === "standup") return false;
        // Tasks: show if created by me OR assigned to me
        if (m.postType === "task") {
          const assignees = m.taskAssignees || m.assignedUsers || [];
          return assignees.includes(user?.name);
        }
        // Requests: show only mine
        if (m.postType === "request") return false;
        // Announcements & regular messages: always visible
        return true;
      });
    }
    return result;
  }, [msgs, filter, scope, user?.id, user?.name]);

  // ── Render ──

  return (
    <div className="flex-1 flex h-full bg-background">
      {/* Main chat column */}
      <div
        className={`flex-1 flex flex-col h-full min-w-0 ${threadMsg ? "hidden sm:flex" : "flex"}`}
      >
        {/* Users Header */}
        {allUsers.length > 0 && (
          <div className="px-4 md:px-5 py-4 border-b border-outline-variant/10 bg-surface/50 shrink-0">
            <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-4">
              {allUsers.map((u) => (
                <div key={u.id} className="flex flex-col items-center gap-2">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white font-bold text-sm ring-2 ring-outline-variant/30 overflow-hidden">
                    {u.avatar ? (
                      <img
                        src={u.avatar}
                        alt={u.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      u.name?.slice(0, 1).toUpperCase() || "U"
                    )}
                  </div>
                  <span className="text-[10px] font-label font-semibold text-on-surface text-center truncate max-w-[60px]">
                    {u.name || "User"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tabs Navigation */}
        <div className="px-4 md:px-5 py-2 border-b border-outline-variant/10 flex items-center gap-1 overflow-x-auto shrink-0 bg-surface/30 backdrop-blur-sm">
          {["games", "groups", "mystery-box", "friends"].map((tab) => (
            <button
              key={tab}
              onClick={() => setSelectedTab(tab)}
              className={`px-4 py-2 rounded-full text-[12px] font-label font-semibold whitespace-nowrap transition-all ${
                selectedTab === tab
                  ? "bg-brand-orange text-white shadow-sm"
                  : "bg-surface-container-low text-secondary hover:bg-surface-container hover:text-on-surface"
              }`}
            >
              {tab === "mystery-box" ? "Mystery Box" : tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <FilterTabs
          filter={filter}
          setFilter={setFilter}
          msgs={msgs}
          scope={scope}
          setScope={setScope}
          isAdmin={isAdmin}
        />

        {/* Scrollable Users List for Private Chat */}
        {!privateChatUser && allUsers.length > 0 && (
          <div className="px-4 md:px-5 py-4 border-b border-outline-variant/20 bg-surface/50">
            <p className="text-[11px] font-label font-semibold text-secondary mb-3">Start a conversation</p>
            <div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scrollbar-hide">
              {allUsers.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setPrivateChatUser(u)}
                  className="flex flex-col items-center gap-2 flex-shrink-0 hover:opacity-80 transition-opacity"
                >
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white font-bold text-sm ring-2 ring-outline-variant/30 overflow-hidden hover:ring-brand-orange transition-all">
                    {u.avatar ? (
                      <img
                        src={u.avatar}
                        alt={u.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      u.name?.slice(0, 1).toUpperCase() || "U"
                    )}
                  </div>
                  <span className="text-[10px] font-label font-semibold text-on-surface text-center truncate max-w-[64px]">
                    {u.name || "User"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Private Chat Interface */}
        {privateChatUser ? (
          <>
            {/* Private Chat Header Only */}
            <div className="px-4 md:px-5 py-3 border-b border-outline-variant/20 bg-background flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white font-bold text-sm overflow-hidden">
                  {privateChatUser.avatar ? (
                    <img
                      src={privateChatUser.avatar}
                      alt={privateChatUser.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    privateChatUser.name?.slice(0, 1).toUpperCase() || "U"
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-headline font-bold text-on-surface text-sm">{privateChatUser.name}</p>
                  <p className="text-[10px] text-secondary">{onlineUsers[privateChatUser.id] ? "🟢 Active" : "🔵 Away"}</p>
                </div>
              </div>
              <button
                onClick={() => setPrivateChatUser(null)}
                className="px-3 py-1 text-sm font-semibold text-secondary hover:text-on-surface transition-colors"
              >
                Close
              </button>
            </div>

            {/* Private Messages */}
            <div className="flex-1 overflow-y-auto px-4 md:px-5 py-4 space-y-3">
              {privateMessages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full">
                  <MessageCircle
                    size={40}
                    className="text-outline-variant/30 mb-3"
                  />
                  <p className="text-sm font-body text-secondary/50">
                    No messages yet
                  </p>
                  <p className="text-[11px] font-label text-secondary/40 mt-1">
                    Start the conversation
                  </p>
                </div>
              )}
              {privateMessages.map((m) => (
                <div key={m.id} className={`flex gap-2 ${m.uid === user?.id ? "justify-end" : "justify-start"}`}>
                  {m.uid !== user?.id && (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0 overflow-hidden">
                      {m.avatar ? (
                        <img
                          src={m.avatar}
                          alt={m.from}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        m.from?.slice(0, 1).toUpperCase() || "U"
                      )}
                    </div>
                  )}
                  <div className={`max-w-xs ${m.uid === user?.id ? "bg-brand-orange text-white" : "bg-surface-container text-on-surface"} rounded-lg px-3 py-2`}>
                    <p className="text-sm font-body break-words">{m.text}</p>
                    <p className="text-[10px] mt-1 opacity-70">{m.ts?.toDate?.().toLocaleTimeString?.() || ""}</p>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            {/* Private Chat Input */}
            <div className="px-4 md:px-5 py-3 border-t border-outline-variant/20 bg-surface/50">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (input.trim()) {
                        sendPrivateMessage(input);
                        setInput("");
                      }
                    }
                  }}
                  placeholder="Type a message..."
                  className="flex-1 px-3 py-2 rounded-lg bg-surface-container text-on-surface placeholder-secondary/50 focus:outline-none focus:ring-2 focus:ring-brand-orange text-sm"
                />
                <button
                  onClick={() => {
                    if (input.trim()) {
                      sendPrivateMessage(input);
                      setInput("");
                    }
                  }}
                  disabled={!input.trim()}
                  className="px-4 py-2 rounded-lg bg-brand-orange text-white font-semibold text-sm hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Send
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            <FilterTabs
              filter={filter}
              setFilter={setFilter}
              msgs={msgs}
              scope={scope}
              setScope={setScope}
              isAdmin={isAdmin}
            />

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 md:px-5 py-4 space-y-3">
          {filteredMsgs.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full">
              <MessageCircle
                size={40}
                className="text-outline-variant/30 mb-3"
              />
              <p className="text-sm font-body text-secondary/50">
                {filter === "all" ? "No messages yet" : `No ${filter}s yet`}
              </p>
              <p className="text-[11px] font-label text-secondary/40 mt-1">
                {filter === "all"
                  ? "Start the conversation"
                  : "Switch to All to see everything"}
              </p>
            </div>
          )}
          {filteredMsgs.map((m, idx) => (
            <MessageBubble
              key={`msg-${m.id}-${idx}`}
              m={m}
              user={user}
              avatarMap={avatarMap}
              role={role}
              onReply={setReplyTo}
              onDelete={deleteMessage}
              onReact={toggleReaction}
              onOpenThread={setThreadMsg}
              onUpdateTaskStage={updateTaskStage}
              showReactionPicker={showReactionPicker}
              setShowReactionPicker={setShowReactionPicker}
              reactionRef={reactionRef}
            />
          ))}
          <TypingIndicator typingUsers={typingUsers} onlineUsers={onlineUsers} />
          <div ref={bottomRef} />
        </div>

        {/* Reply preview */}
        {replyTo && (
          <ReplyPreview replyTo={replyTo} onClear={() => setReplyTo(null)} />
        )}

        {/* Post type forms */}
        {postType === "standup" && (
          <StandupForm
            {...{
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
              myTasks,
            }}
            onCancel={() => setPostType("message")}
          />
        )}
        {postType === "request" && (
          <RequestForm
            {...{ requestTitle, setRequestTitle, requestBody, setRequestBody }}
            onCancel={() => setPostType("message")}
          />
        )}
        {postType === "task" && (
          <TaskForm
            {...{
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
            }}
            onCancel={() => setPostType("message")}
          />
        )}
        {postType === "announcement" && (
          <AnnouncementForm
            input={input}
            setInput={setInput}
            onCancel={() => setPostType("message")}
          />
        )}

        {/* Input bar */}
        <InputBar
          {...{
            postType,
            setPostType,
            showTypeMenu,
            setShowTypeMenu,
            availablePostTypes,
            currentType,
            input,
            setInput,
            send,
            sending,
            typeMenuRef,
            onType: handleTyping,
          }}
        />
          </>
        )}
      </div>

      {/* Thread panel */}
      {threadMsg && (
        <ThreadPanel
          db={db}
          user={user}
          threadMsg={threadMsg}
          onClose={() => setThreadMsg(null)}
        />
      )}
    </div>
  );
}
