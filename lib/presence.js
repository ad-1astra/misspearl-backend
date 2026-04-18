import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";

/**
 * Set user online status in Firestore
 */
export async function setUserOnline(db, userId, userName, avatar) {
  if (!db || !userId) return;
  try {
    await setDoc(doc(db, "presence", userId), {
      userId,
      userName,
      avatar,
      lastSeen: new Date().toISOString(),
      online: true,
    }, { merge: true });
  } catch (err) {
    console.error("Error setting user online:", err);
  }
}

/**
 * Set user offline
 */
export async function setUserOffline(db, userId) {
  if (!db || !userId) return;
  try {
    await deleteDoc(doc(db, "presence", userId));
  } catch (err) {
    console.error("Error setting user offline:", err);
  }
}

/**
 * Listen to online users
 */
export function listenToOnlineUsers(db, callback) {
  if (!db) return () => {};
  try {
    return onSnapshot(collection(db, "presence"), (snap) => {
      const users = {};
      snap.docs.forEach((d) => {
        users[d.id] = d.data();
      });
      callback(users);
    });
  } catch (err) {
    console.error("Error listening to online users:", err);
    return () => {};
  }
}

/**
 * Set typing status
 */
export async function setTyping(db, userId, userName, channelId, isTyping) {
  if (!db || !userId) return;
  try {
    if (isTyping) {
      await setDoc(
        doc(db, "typing", `${channelId}__${userId}`),
        {
          userId,
          userName,
          channelId,
          since: new Date().toISOString(),
        },
        { merge: true }
      );
    } else {
      await deleteDoc(doc(db, "typing", `${channelId}__${userId}`));
    }
  } catch (err) {
    console.error("Error setting typing status:", err);
  }
}

/**
 * Listen to typing indicators in a channel
 */
export function listenToTyping(db, channelId, callback) {
  if (!db) return () => {};
  try {
    const q = query(collection(db, "typing"), where("channelId", "==", channelId));
    return onSnapshot(q, (snap) => {
      const typingUsers = {};
      snap.docs.forEach((d) => {
        const data = d.data();
        typingUsers[data.userId] = data.userName;
      });
      callback(typingUsers);
    });
  } catch (err) {
    console.error("Error listening to typing:", err);
    return () => {};
  }
}

/**
 * Mark message as read
 */
export async function markMessageAsRead(db, messageId, userId) {
  if (!db || !messageId || !userId) return;
  try {
    await setDoc(
      doc(db, "message_reads", `${messageId}__${userId}`),
      {
        messageId,
        userId,
        readAt: new Date().toISOString(),
      }
    );
  } catch (err) {
    console.error("Error marking message as read:", err);
  }
}

/**
 * Get read count for a message
 */
export function listenToMessageReads(db, messageId, callback) {
  if (!db) return () => {};
  try {
    const q = query(collection(db, "message_reads"), where("messageId", "==", messageId));
    return onSnapshot(q, (snap) => {
      const reads = snap.docs.map((d) => d.data().userId);
      callback(reads);
    });
  } catch (err) {
    console.error("Error listening to message reads:", err);
    return () => {};
  }
}
