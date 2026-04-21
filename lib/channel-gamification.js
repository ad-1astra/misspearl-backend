"use client";

import {
  updateDoc,
  doc,
  serverTimestamp,
  arrayUnion,
  collection,
  getDoc,
  getDocs,
  setDoc,
} from "firebase/firestore";

// Achievement badges
export const ACHIEVEMENTS = {
  FIRST_MESSAGE: {
    id: "first_message",
    title: "First Chat",
    description: "Send your first message in a channel",
    icon: "💬",
    points: 10,
  },
  MESSAGE_STREAK_3: {
    id: "message_streak_3",
    title: "On Fire 🔥",
    description: "Send 3 messages in one day",
    icon: "🔥",
    points: 25,
  },
  MESSAGE_STREAK_7: {
    id: "message_streak_7",
    title: "Weekly Warrior",
    description: "Message for 7 consecutive days",
    icon: "⚔️",
    points: 100,
  },
  MEDIA_MASTER: {
    id: "media_master",
    title: "Media Master",
    description: "Share 10 photos or videos",
    icon: "📸",
    points: 50,
  },
  REACTION_ADDICT: {
    id: "reaction_addict",
    title: "Emoji Enthusiast",
    description: "React to 25 messages with emojis",
    icon: "😊",
    points: 40,
  },
  CHANNEL_CREATOR: {
    id: "channel_creator",
    title: "Channel Founder",
    description: "Create your first channel",
    icon: "🏗️",
    points: 75,
  },
  SOCIAL_BUTTERFLY: {
    id: "social_butterfly",
    title: "Social Butterfly",
    description: "Join 5 channels",
    icon: "🦋",
    points: 60,
  },
};

// Update user achievements
export async function awardAchievement(db, userId, achievementId) {
  try {
    const userRef = doc(db, "users", userId);
    await updateDoc(userRef, {
      achievements: arrayUnion(achievementId),
      totalPoints: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error awarding achievement:", error);
  }
}

// Track user engagement
export async function trackChannelEngagement(
  db,
  userId,
  channelId,
  engagementType
) {
  try {
    const engagementRef = doc(
      db,
      "users",
      userId,
      "channel_engagement",
      channelId
    );
    await updateDoc(engagementRef, {
      [engagementType]: serverTimestamp(),
      lastActivity: serverTimestamp(),
    });
  } catch (error) {
    // First time in this channel - create engagement record
    try {
      const engagementRef = doc(
        db,
        "users",
        userId,
        "channel_engagement",
        channelId
      );
      await setDoc(engagementRef, {
        [engagementType]: serverTimestamp(),
        lastActivity: serverTimestamp(),
        createdAt: serverTimestamp(),
      });
    } catch (e) {
      console.error("Error tracking engagement:", e);
    }
  }
}

// Generate surprise notifications
export const SURPRISE_NOTIFICATIONS = [
  {
    title: "🚀 Trending Alert!",
    message: "Your channel is trending! {channelName} has {count} new messages",
    icon: "🔥",
  },
  {
    title: "⭐ You're Popular!",
    message: "Your last message got {count} reactions!",
    icon: "⭐",
  },
  {
    title: "🎯 Daily Challenge!",
    message: "Send a photo in any channel to earn 25 points",
    icon: "📸",
  },
  {
    title: "🏆 Achievement Unlocked!",
    message: "You earned {achievement}!",
    icon: "🏆",
  },
  {
    title: "💬 Conversation Heating Up!",
    message: "{channelName} has 50+ new messages",
    icon: "🔥",
  },
  {
    title: "👥 Friends Joined!",
    message: "{count} people joined {channelName}",
    icon: "👥",
  },
];

// Get random surprise
export function getRandomSurprise() {
  return SURPRISE_NOTIFICATIONS[
    Math.floor(Math.random() * SURPRISE_NOTIFICATIONS.length)
  ];
}

// Channel analytics
export async function getChannelAnalytics(db, channelId) {
  try {
    const channelRef = doc(db, "channels_hub", channelId);
    const channelSnap = await getDoc(channelRef);

    if (!channelSnap.exists()) return null;

    const data = channelSnap.data();
    const messagesCol = collection(db, "channels_hub", channelId, "messages");
    const allMessages = await getDocs(messagesCol);

    const totalReactions = allMessages.docs.reduce((acc, doc) => {
      return (
        acc +
        Object.values(doc.data().reactions || {}).reduce(
          (sum, arr) => sum + (arr?.length || 0),
          0
        )
      );
    }, 0);

    return {
      name: data.name,
      members: data.memberCount || 0,
      messages: data.messageCount || 0,
      totalReactions,
      lastActive: data.updatedAt,
      trendingScore: (data.messageCount || 0) + (totalReactions || 0) * 2,
    };
  } catch (error) {
    console.error("Error getting channel analytics:", error);
    return null;
  }
}

// Gamification features
export const GAMIFICATION_FEATURES = {
  DAILY_CHALLENGE: {
    title: "Daily Challenge",
    challenges: [
      { task: "Share a photo in any channel", reward: 25 },
      { task: "React to 5 messages", reward: 15 },
      { task: "Send a message in 3 different channels", reward: 30 },
      { task: "Create a new channel", reward: 50 },
    ],
  },
  LEADERBOARD: {
    topChatters: "Most Active Users",
    topReactors: "Emoji Enthusiasts",
    topChannels: "Trending Channels",
  },
};
